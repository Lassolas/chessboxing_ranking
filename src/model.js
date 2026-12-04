export const CHESS_MIN = 0, CHESS_MAX = 7, CHESS_STEP = 0.2;
export const BOX_MIN = 0, BOX_MAX = 5, BOX_STEP = 0.2;

export const MATCHMAKING_CONSTRAINTS = {
  strict: {
    boxDiffMax: 1.5,
    minWinProb: 0.25,
    maxWinProb: 0.75,
    minExpectedRounds: 4.0
  }
};

// ── Round format configurations ─────────────────────────────────────────────
// Formats: 5 / 7 / 9 / 11 fighting rounds.
//   - Rounds always alternate chess / boxing, starting AND ending with chess.
//   - One extra boxing DECISION round is appended (k = 0) — it is NOT a
//     fighting round; it models the boxing-points tiebreak if the fight is
//     still tied after all chess/boxing rounds.
//   - Total params = fighting rounds + 1  →  6 / 8 / 10 / 12 entries.
//
// Anchor formats: 7-round (fitted from data) and 11-round (user-provided).
// Derived formats: 9-round (linear interpolation, t = 0.5) and
//                  5-round (linear extrapolation, t = −0.5).
//
// Interpolation formula: param(n) = param_7 + t × (param_11 − param_7)
//   where t = (n − 7) / (11 − 7).
//
// Role-based positions (not at the same index in every format):
//   • "last chess fighting round" : R7 in 7R, R9 in 9R, R5 in 5R, R11 in 11R
//   • "boxing decision round"     : R8 in 7R, R10 in 9R, R6 in 5R, R12 in 11R
// These are interpolated/extrapolated using the 7R and 11R anchor values for
// those roles, not the absolute-position values.
//
// Edit a / k values here to tune any format.

export const ROUND_CONFIGS = {

  // ── 5-round format (6 params: 5 fighting C B C B C + boxing decision) ──
  // Recalibrated from WCBO Worlds Istanbul 2026 (see docs/istanbul-2026/modele_final_istanbul.md).
  '5': {
    label: '5',
    minExpectedRounds: 3.0,
    params: [
      { type: 'chess', a: 0.159, k: 91 }, // R1  poids ×0.3, k0 ×0.35
      { type: 'box', a: 2.1378, k: 8.077 }, // R2  poids ×2
      { type: 'chess', a: 0.63, k: 3 }, // R3  poids ×0.7, k0 ×0.15
      { type: 'box', a: 2.339, k: 15.236 }, // R4  poids ×2
      { type: 'chess', a: 0.98, k: 0.072 }, // R5* poids ×0.7, k0 ×0.15
      { type: 'box', a: 5.08, k: 0 }, // R6  poids ×2 (decision)
    ],
  },

  // ── 7-round format (8 params: 7 fighting C B C B C B C + boxing decision) ──
  // Recalibrated from WCBO Worlds Istanbul 2026 (see docs/istanbul-2026/modele_final_istanbul.md).
  '7': {
    label: '7',
    minExpectedRounds: 4.0,
    params: [
      { type: 'chess', a: 0.12, k: 80.207 }, // R1  poids ×0.3, k0 ×1
      { type: 'box', a: 2.1378, k: 8.077 }, // R2  poids ×2
      { type: 'chess', a: 0.399, k: 24 }, // R3  poids ×0.7, k0 ×0.4
      { type: 'box', a: 2.339, k: 15.236 }, // R4  poids ×2
      { type: 'chess', a: 0.567, k: 3.852 }, // R5  poids ×0.7, k0 ×0.4
      { type: 'box', a: 2.7468, k: 15 }, // R6  poids ×2
      { type: 'chess', a: 0.819, k: 0.25676 }, // R7* poids ×0.7, k0 ×0.4
      { type: 'box', a: 3.4, k: 0 }, // R8  poids ×2 (decision)
    ],
  },

  // ── 9-round format (10 params: 9 fighting C B C B C B C B C + boxing decision) ──
  // Extrapolated with the 7-round Istanbul 2026 rule (see docs/istanbul-2026/modele_final_istanbul.md).
  '9': {
    label: '9',
    minExpectedRounds: 5,
    params: [
      { type: 'chess', a: 0.075, k: 320 }, // R1
      { type: 'box', a: 2.1378, k: 8.077 }, // R2
      { type: 'chess', a: 0.252, k: 32 }, // R3
      { type: 'box', a: 2.339, k: 15.236 }, // R4
      { type: 'chess', a: 0.357, k: 5.12 }, // R5
      { type: 'box', a: 2.7468, k: 15 }, // R6
      { type: 'chess', a: 0.511, k: 1.024 }, // R7
      { type: 'box', a: 3.2, k: 45 }, // R8
      { type: 'chess', a: 0.728, k: 0.208 }, // R9*
      { type: 'box', a: 3.8, k: 0 }, // R10 decision
    ],
  },

  // ── 11-round format (12 params: 11 fighting C B C B C B C B C B C + boxing decision) ──
  // Extrapolated with the 7-round Istanbul 2026 rule (see docs/istanbul-2026/modele_final_istanbul.md).
  '11': {
    label: '11',
    minExpectedRounds: 6,
    params: [
      { type: 'chess', a: 0.06, k: 1280 }, // R1
      { type: 'box', a: 2.1378, k: 8.077 }, // R2
      { type: 'chess', a: 0.203, k: 102.4 }, // R3
      { type: 'box', a: 2.339, k: 15.236 }, // R4
      { type: 'chess', a: 0.35, k: 20.64 }, // R5
      { type: 'box', a: 2.7468, k: 15 }, // R6
      { type: 'chess', a: 0.406, k: 4 }, // R7
      { type: 'box', a: 3.2, k: 45 }, // R8
      { type: 'chess', a: 0.581, k: 0.8 }, // R9
      { type: 'box', a: 3.8, k: 55 }, // R10
      { type: 'chess', a: 0.833, k: 0.2 }, // R11*
      { type: 'box', a: 4.4, k: 0 }, // R12 decision
    ],
  },
};

// ── Level adjustments ───────────────────────────────────────────────────────
// The fitted round parameters describe a club-level fight (chess ≈ 1486 ELO,
// boxing ≈ Amateur). These values bend them with the fighters' average level
// (m = average chess level 0–7, n = average boxing level 0–5):
//   chessLength  chess round end rate k × e^(chessLength·(m − 3)):
//                higher-level chess games last longer and go to decision more.
//   boxStoppage  boxing round end rate k × e^(−boxStoppage·(n − 2)):
//                higher-level boxers stop each other more often.
//   boxPace      boxing round end rate also × boxPace × e^(−boxGap·|Δbox|):
//   boxGap       close boxers rarely stop each other early (fights go long),
//                a big boxing mismatch ends in a quick knockout. Tuned on a
//                test set of expert-judged matchups.
//   chessGap     chess round end rate also × e^(−chessGap·|Δchess|): a big
//                chess mismatch collapses fast, whatever the level. Not in
//                round 1: players stall in the opening, mates there are rare.
//   whiteEdge    edge for white in each chess round at Expert level and up
//                (m ≥ 5), shrinking to a fifth of it for total beginners.
//                0.1 ≈ white wins 55 % of equal fights decided at the board.
// With chessLength = boxStoppage = 0 the model is the fitted club-level one.
export const LEVEL = { chessLength: 0.2, chessGap: 0.5, boxStoppage: 0.4, boxPace: 8, boxGap: 0.9, noviceGap: 1.5, whiteEdge: 0.1 };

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
