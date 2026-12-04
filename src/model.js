// ── Official weights ────────────────────────────────────────────────────────
// Every tunable number of the model lives in model/weights.json (versioned,
// validated by `npm test`). Do not hard-code weights here: change that file,
// bump its version and follow model/README.md.
import WEIGHTS from '../model/weights.json' with { type: 'json' };

export const MODEL_VERSION = WEIGHTS.version;
export const { min: CHESS_MIN, max: CHESS_MAX, step: CHESS_STEP } = WEIGHTS.scales.chess;
export const { min: BOX_MIN, max: BOX_MAX, step: BOX_STEP } = WEIGHTS.scales.box;

export const MATCHMAKING_CONSTRAINTS = {
  strict: {
    boxDiffMax: 1.5,
    minWinProb: 0.25,
    maxWinProb: 0.75,
    minExpectedRounds: 4.0
  }
};

// Round formats (5 / 7 / 9 / 11 fighting rounds): rounds alternate chess and
// boxing, start and end with chess, plus one boxing DECISION round (k = 0).
// Each round: a = weight of the level gap, k = "fight goes on" rate.
// See docs/probability-model.md sections 2–3.
export const ROUND_CONFIGS = Object.fromEntries(Object.entries(WEIGHTS.formats).map(([key, f]) => [key, {
  label: key,
  minExpectedRounds: f.minExpectedRounds,
  params: f.rounds.map(([type, a, k]) => ({ type, a, k })),
}]));

// Level adjustments (m = average chess level 0–7, n = average boxing level 0–5):
//   chessLength  chess k × e^(chessLength·(m − 3)): higher-level games last longer.
//   boxStoppage  boxing k × e^(−boxStoppage·(n − 2)): better boxers stop each other more.
//   boxPace/Gap  boxing k also × boxPace × e^(−boxGap·|Δbox|): close boxers go long.
//   chessGap     chess k also × e^(−chessGap·|Δchess|), not in round 1.
//   noviceGap    below boxing 1, a fighter counts as b − noviceGap·(1 − b) in the ring.
//   whiteEdge    white's edge per chess round at Expert level (m ≥ 5), a fifth for beginners.
// See docs/probability-model.md section 4.
export const LEVEL = { ...WEIGHTS.level };
export const POPULATION = { ...WEIGHTS.population };

let _activeKey = '7';
// Your pieces: +1 white, -1 black, 0 not drawn yet (average of both).
let _side = 0;
const matchupProbCache = new Map();

export const getActiveConfig = () => ROUND_CONFIGS[_activeKey];
export const getActiveKey = () => _activeKey;
export const getSide = () => _side;
export const setSide = side => { _side = side; };

export function setActiveConfig(key) {
  _activeKey = key;
  matchupProbCache.clear();
}

export const whiteEdgeAt = m => LEVEL.whiteEdge * Math.min(1, 0.2 + 0.8 * m / 5);

// Multipliers on the fitted k for a fight with average levels m (chess), n (boxing).
export const kChessFactor = m => Math.exp(LEVEL.chessLength * (m - 3));
export const kGapFactor = dChess => Math.exp(-LEVEL.chessGap * Math.abs(dChess));
// Below boxing level 1 (never really sparred) a fighter is much easier to
// knock out than the even scale says: in the ring they count as
// b − noviceGap × (1 − b), e.g. level 0 fights like −noviceGap.
export const ringLevel = b => b < 1 ? b - LEVEL.noviceGap * (1 - b) : b;
export const kBoxFactor = n => Math.exp(-LEVEL.boxStoppage * (n - 2));
export const kBoxGapFactor = dBox => LEVEL.boxPace * Math.exp(-LEVEL.boxGap * Math.abs(dBox));

function matchupProbsForSide(params, dChess, dBox, m, n, side) {
  const w = side * whiteEdgeAt(m);
  const kChess = kChessFactor(m), kGap = kGapFactor(dChess);
  const kBox = kBoxFactor(n) * kBoxGapFactor(dBox);
  let cont = 1, cumA = 0, cumB = 0;
  const out = [];
  params.forEach(({ type, a, k: k0 }, r) => {
    const chess = type === 'chess';
    const s = chess ? a * dChess + w : a * dBox;
    const k = k0 * (chess ? kChess * (r === 0 ? 1 : kGap) : kBox);
    const eA = Math.exp(s), eB = Math.exp(-s);
    const Z = eA + eB + k;
    cumA += cont * eA / Z;
    cumB += cont * eB / Z;
    cont *= k / Z;
    out.push({ pA: cumA, pB: cumB, pCont: cont });
  });
  return out;
}

// Cumulative per-round probabilities for fighter A (you) vs B (opponent).
export function getMatchupProbs(myC, myB, oppC, oppB, side = _side) {
  const params = getActiveConfig().params;
  const key = `${_activeKey}|${side}|${myC.toFixed(4)}|${myB.toFixed(2)}|${oppC.toFixed(4)}|${oppB.toFixed(2)}`;
  const cached = matchupProbCache.get(key);
  if (cached) return cached;

  const dChess = myC - oppC, dBox = ringLevel(myB) - ringLevel(oppB);
  const m = (myC + oppC) / 2, n = (myB + oppB) / 2;
  let out;
  if (side) {
    out = matchupProbsForSide(params, dChess, dBox, m, n, side);
  } else {
    const w = matchupProbsForSide(params, dChess, dBox, m, n, 1);
    const b = matchupProbsForSide(params, dChess, dBox, m, n, -1);
    out = w.map((p, r) => ({
      pA: (p.pA + b[r].pA) / 2, pB: (p.pB + b[r].pB) / 2, pCont: (p.pCont + b[r].pCont) / 2
    }));
  }

  if (matchupProbCache.size > 50000) matchupProbCache.clear();
  matchupProbCache.set(key, out);
  return out;
}

export function getWinBreakdown(myC, myB, oppC, oppB, side = _side) {
  const params = getActiveConfig().params;
  const probs = getMatchupProbs(myC, myB, oppC, oppB, side);
  let prevA = 0, prevB = 0;
  let chessWin = 0, boxWin = 0, chessLoss = 0, boxLoss = 0, expectedRounds = 0;

  for (let r = 1; r <= params.length; r++) {
    const deltaA = Math.max(0, probs[r - 1].pA - prevA);
    const deltaB = Math.max(0, probs[r - 1].pB - prevB);
    expectedRounds += r * (deltaA + deltaB);
    if (params[r - 1].type === 'chess') {
      chessWin += deltaA;
      chessLoss += deltaB;
    } else {
      boxWin += deltaA;
      boxLoss += deltaB;
    }
    prevA = probs[r - 1].pA;
    prevB = probs[r - 1].pB;
  }

  return { chessWin, boxWin, chessLoss, boxLoss, expectedRounds, probs };
}

// Uncached win chance with colours not drawn yet, for bulk work (star ranking).
export function pWinNeutral(myC, myB, oppC, oppB) {
  const params = getActiveConfig().params;
  const dChess = myC - oppC, dBox = ringLevel(myB) - ringLevel(oppB);
  const m = (myC + oppC) / 2, n = (myB + oppB) / 2;
  const w = matchupProbsForSide(params, dChess, dBox, m, n, 1);
  const b = matchupProbsForSide(params, dChess, dBox, m, n, -1);
  return (w[w.length - 1].pA + b[b.length - 1].pA) / 2;
}

export function pWin(myC, myB, oppC, oppB, side = _side) {
  const probs = getMatchupProbs(myC, myB, oppC, oppB, side);
  return probs[probs.length - 1].pA;
}

export const eloOf = c => Math.round(800 + c * (1600 / 7));
export const levelOfElo = elo => (elo - 800) * 7 / 1600;
