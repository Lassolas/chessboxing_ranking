// ═══════════════════════════════════════════════════════════════════════════
//  chessboxing_model.js — modèle de probabilité + étoiles, en un seul fichier
// ═══════════════════════════════════════════════════════════════════════════
//
//  Copie autonome (aucune dépendance, aucun DOM) du calcul utilisé par le site
//  https://lassolas.github.io/chessboxing_ranking/ :
//    • src/model.js  → probabilité de victoire round par round
//    • src/grid.js   → étoiles (0 à 5) pondérées par la population
//  Mêmes paramètres (recalibrage Istanbul 2026), mêmes formules : les sorties
//  sont identiques au site (vérifié par export/verify.mjs).
//
//  ÉCHELLES
//    Échecs : niveau 0–7  ↔  ELO 800–2400 (1 niveau ≈ 229 ELO).
//             levelOfElo(1500) = 3.06 ; eloOf(3) = 1486.
//    Boxe   : niveau 0–5 (0 = jamais boxé … 5 = élite / pro).
//    Formats : '5', '7' (défaut du site), '9', '11' rounds.
//    side   : +1 vous avez les blancs, -1 les noirs, 0 couleurs non tirées
//             (moyenne des deux, c'est le défaut du site et des étoiles).
//
//  UTILISATION (Node ≥ 14 ou navigateur, module ES)
//    import { pWin, stars, starsFromElo, levelOfElo } from './chessboxing_model.js';
//
//    pWin(3.06, 2, 2.5, 3)                    // P(A gagne), A = 1500 ELO / boxe 2
//    pWin(3.06, 2, 2.5, 3, { format: '5', side: 1 })
//    winBreakdown(3.06, 2, 2.5, 3)            // { chessWin, boxWin, chessLoss, boxLoss, expectedRounds, probs }
//    stars(3.06, 2)                           // étoiles 0–5 d'un profil (niveau échecs, niveau boxe)
//    starsFromElo(1500, 2)                    // idem à partir de l'ELO
//
//  Les étoiles : chaque profil de la grille (36 paliers échecs × 26 boxe)
//  affronte tous les autres (couleurs non tirées). Score = part de la
//  population estimée (POP_MODEL) qu'il bat à plus de 50 %. Ce score est
//  placé à son percentile pondéré dans la population, × 5. La table est
//  calculée une fois par format au premier appel (~0,5 s), puis mise en cache.
//  Le site affiche les étoiles arrondies à 0,1 (stars(...).toFixed(1)).
// ═══════════════════════════════════════════════════════════════════════════

export const CHESS_MIN = 0, CHESS_MAX = 7, CHESS_STEP = 0.2;
export const BOX_MIN = 0, BOX_MAX = 5, BOX_STEP = 0.2;

// Paramètres par round : type, a (poids de l'écart de niveau), k (taux de
// "round qui continue"). Le dernier round boxe (k = 0) = décision aux points.
export const ROUND_CONFIGS = {
  '5': [
    { type: 'chess', a: 0.159, k: 91 },
    { type: 'box', a: 2.1378, k: 8.077 },
    { type: 'chess', a: 0.63, k: 3 },
    { type: 'box', a: 2.339, k: 15.236 },
    { type: 'chess', a: 0.98, k: 0.072 },
    { type: 'box', a: 5.08, k: 0 },
  ],
  '7': [
    { type: 'chess', a: 0.12, k: 80.207 },
    { type: 'box', a: 2.1378, k: 8.077 },
    { type: 'chess', a: 0.399, k: 24 },
    { type: 'box', a: 2.339, k: 15.236 },
    { type: 'chess', a: 0.567, k: 3.852 },
    { type: 'box', a: 2.7468, k: 15 },
    { type: 'chess', a: 0.819, k: 0.25676 },
    { type: 'box', a: 3.4, k: 0 },
  ],
  '9': [
    { type: 'chess', a: 0.075, k: 320 },
    { type: 'box', a: 2.1378, k: 8.077 },
    { type: 'chess', a: 0.252, k: 32 },
    { type: 'box', a: 2.339, k: 15.236 },
    { type: 'chess', a: 0.357, k: 5.12 },
    { type: 'box', a: 2.7468, k: 15 },
    { type: 'chess', a: 0.511, k: 1.024 },
    { type: 'box', a: 3.2, k: 45 },
    { type: 'chess', a: 0.728, k: 0.208 },
    { type: 'box', a: 3.8, k: 0 },
  ],
  '11': [
    { type: 'chess', a: 0.06, k: 1280 },
    { type: 'box', a: 2.1378, k: 8.077 },
    { type: 'chess', a: 0.203, k: 102.4 },
    { type: 'box', a: 2.339, k: 15.236 },
    { type: 'chess', a: 0.35, k: 20.64 },
    { type: 'box', a: 2.7468, k: 15 },
    { type: 'chess', a: 0.406, k: 4 },
    { type: 'box', a: 3.2, k: 45 },
    { type: 'chess', a: 0.581, k: 0.8 },
    { type: 'box', a: 3.8, k: 55 },
    { type: 'chess', a: 0.833, k: 0.2 },
    { type: 'box', a: 4.4, k: 0 },
  ],
};

// Ajustements selon le niveau moyen (m = échecs 0–7, n = boxe 0–5) :
//   chessLength : parties plus longues à haut niveau      k × e^(0.2·(m−3))
//   chessGap    : gros écart aux échecs = fin rapide      k × e^(−0.5·|Δéchecs|) (sauf round 1)
//   boxStoppage : arrêts plus fréquents à haut niveau     k × e^(−0.4·(n−2))
//   boxPace/Gap : boxeurs proches vont au bout            k × 8·e^(−0.9·|Δboxe|)
//   noviceGap   : sous le niveau 1 de boxe, on compte b − 1.5·(1 − b)
//   whiteEdge   : avantage des blancs (expert+), réduit à 1/5 pour débutants
export const LEVEL = { chessLength: 0.2, chessGap: 0.5, boxStoppage: 0.4, boxPace: 8, boxGap: 0.9, noviceGap: 1.5, whiteEdge: 0.1 };

// Population estimée (pondère les étoiles).
export const POP_MODEL = { eloMean: 1500, eloSd: 500, boxMean: 2.6, boxSd: 1.55, rho: -0.15 };

export const eloOf = c => Math.round(800 + c * (1600 / 7));
export const levelOfElo = elo => (elo - 800) * 7 / 1600;

const whiteEdgeAt = m => LEVEL.whiteEdge * Math.min(1, 0.2 + 0.8 * m / 5);
const ringLevel = b => b < 1 ? b - LEVEL.noviceGap * (1 - b) : b;

function paramsOf(format) {
  const p = ROUND_CONFIGS[String(format)];
  if (!p) throw new Error(`Format inconnu : ${format} (attendu '5', '7', '9' ou '11')`);
  return p;
}

function probsForSide(params, dChess, dBox, m, n, side) {
  const w = side * whiteEdgeAt(m);
  const kChess = Math.exp(LEVEL.chessLength * (m - 3));
  const kGap = Math.exp(-LEVEL.chessGap * Math.abs(dChess));
  const kBox = Math.exp(-LEVEL.boxStoppage * (n - 2)) * LEVEL.boxPace * Math.exp(-LEVEL.boxGap * Math.abs(dBox));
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

/** Probabilités cumulées round par round : [{ pA, pB, pCont }, …]. */
export function matchupProbs(myC, myB, oppC, oppB, { format = '7', side = 0 } = {}) {
  const params = paramsOf(format);
  const dChess = myC - oppC, dBox = ringLevel(myB) - ringLevel(oppB);
  const m = (myC + oppC) / 2, n = (myB + oppB) / 2;
  if (side) return probsForSide(params, dChess, dBox, m, n, side);
  const w = probsForSide(params, dChess, dBox, m, n, 1);
  const b = probsForSide(params, dChess, dBox, m, n, -1);
  return w.map((p, r) => ({ pA: (p.pA + b[r].pA) / 2, pB: (p.pB + b[r].pB) / 2, pCont: (p.pCont + b[r].pCont) / 2 }));
}

/** P(A gagne). Niveaux : échecs 0–7, boxe 0–5. */
export function pWin(myC, myB, oppC, oppB, opts = {}) {
  const probs = matchupProbs(myC, myB, oppC, oppB, opts);
  return probs[probs.length - 1].pA;
}

/** Même chose avec l'ELO au lieu du niveau d'échecs. */
export const pWinElo = (myElo, myB, oppElo, oppB, opts) =>
  pWin(levelOfElo(myElo), myB, levelOfElo(oppElo), oppB, opts);

/** Répartition : victoire/défaite aux échecs ou à la boxe, nombre de rounds attendu. */
export function winBreakdown(myC, myB, oppC, oppB, opts = {}) {
  const params = paramsOf(opts.format ?? '7');
  const probs = matchupProbs(myC, myB, oppC, oppB, opts);
  let prevA = 0, prevB = 0, chessWin = 0, boxWin = 0, chessLoss = 0, boxLoss = 0, expectedRounds = 0;
  for (let r = 1; r <= params.length; r++) {
    const dA = Math.max(0, probs[r - 1].pA - prevA);
    const dB = Math.max(0, probs[r - 1].pB - prevB);
    expectedRounds += r * (dA + dB);
    if (params[r - 1].type === 'chess') { chessWin += dA; chessLoss += dB; }
    else { boxWin += dA; boxLoss += dB; }
    prevA = probs[r - 1].pA; prevB = probs[r - 1].pB;
  }
  return { chessWin, boxWin, chessLoss, boxLoss, expectedRounds, probs };
}

// ── Étoiles ────────────────────────────────────────────────────────────────
function buildLevels(min, max, step) {
  const out = [], n = Math.round((max - min) / step) + 1;
  for (let k = 0; k < n; k++) out.push(+(min + k * step).toFixed(2));
  return out;
}
const chessLevels = buildLevels(CHESS_MIN, CHESS_MAX, CHESS_STEP);
const boxLevels = buildLevels(BOX_MIN, BOX_MAX, BOX_STEP);
const NX = chessLevels.length, NY = boxLevels.length;

const POP_WEIGHTS = (() => {
  const w = new Float64Array(NX * NY);
  const denom = 2 * (1 - POP_MODEL.rho * POP_MODEL.rho);
  let sum = 0;
  for (let j = 0; j < NY; j++) {
    const zb = (boxLevels[j] - POP_MODEL.boxMean) / POP_MODEL.boxSd;
    for (let i = 0; i < NX; i++) {
      const ze = (800 + chessLevels[i] * (1600 / 7) - POP_MODEL.eloMean) / POP_MODEL.eloSd;
      const v = Math.exp(-(ze * ze - 2 * POP_MODEL.rho * ze * zb + zb * zb) / denom);
      w[j * NX + i] = v; sum += v;
    }
  }
  for (let k = 0; k < w.length; k++) w[k] /= sum;
  return w;
})();

const neutral = (c1, b1, c2, b2, format) => pWin(c1, b1, c2, b2, { format, side: 0 });

const rankTables = new Map();
function rankTable(format) {
  const key = String(format);
  if (rankTables.has(key)) return rankTables.get(key);
  paramsOf(key);
  const N = NX * NY, beats = new Float64Array(N);
  const lv = k => [chessLevels[k % NX], boxLevels[Math.floor(k / NX)]];
  for (let a = 0; a < N; a++) {
    beats[a] += 0.5 * POP_WEIGHTS[a];
    const [c1, b1] = lv(a);
    for (let b = a + 1; b < N; b++) {
      const [c2, b2] = lv(b);
      const p = neutral(c1, b1, c2, b2, key);
      if (Math.abs(p - 0.5) <= 1e-12) { beats[a] += 0.5 * POP_WEIGHTS[b]; beats[b] += 0.5 * POP_WEIGHTS[a]; }
      else if (p > 0.5) beats[a] += POP_WEIGHTS[b];
      else beats[b] += POP_WEIGHTS[a];
    }
  }
  const order = [...beats.keys()].sort((a, b) => beats[a] - beats[b]);
  const sortedBeats = Float64Array.from(order, k => beats[k]);
  const cumWeight = new Float64Array(N + 1);
  for (let k = 0; k < N; k++) cumWeight[k + 1] = cumWeight[k] + POP_WEIGHTS[order[k]];
  const t = { sortedBeats, cumWeight };
  rankTables.set(key, t);
  return t;
}

function lowerBound(arr, v) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < v) lo = mid + 1; else hi = mid; }
  return lo;
}

/** Rang 0–1 d'un profil (niveau échecs 0–7, boxe 0–5) dans la population. */
export function rank(c, b, { format = '7' } = {}) {
  const { sortedBeats, cumWeight } = rankTable(format);
  let s = 0;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const p = neutral(c, b, chessLevels[i], boxLevels[j], String(format));
      const w = POP_WEIGHTS[j * NX + i];
      if (Math.abs(p - 0.5) <= 1e-12) s += 0.5 * w;
      else if (p > 0.5) s += w;
    }
  }
  const lo = lowerBound(sortedBeats, s - 1e-9), hi = lowerBound(sortedBeats, s + 1e-9);
  return Math.max(0, Math.min(1, (cumWeight[lo] + cumWeight[hi]) / 2));
}

/** Étoiles 0–5 (non arrondies). */
export const stars = (c, b, opts) => rank(c, b, opts) * 5;

/** Étoiles 0–5 à partir de l'ELO et du niveau de boxe. */
export const starsFromElo = (elo, b, opts) => stars(levelOfElo(elo), b, opts);
