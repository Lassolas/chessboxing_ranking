import { pWin, pWinNeutral, CHESS_MIN, CHESS_MAX, CHESS_STEP, BOX_MIN, BOX_MAX, BOX_STEP, eloOf, getActiveConfig, getWinBreakdown, MATCHMAKING_CONSTRAINTS } from './model.js';
import { getChessNamed, getBoxingNamed, i18n, currentLang } from './i18n.js';

export function buildLevels(min, max, step) {
  const out = [];
  const n = Math.round((max - min) / step) + 1;
  for (let k = 0; k < n; k++) out.push(+(min + k * step).toFixed(2));
  return out;
}
export const chessLevels = buildLevels(CHESS_MIN, CHESS_MAX, CHESS_STEP);
export const boxLevels   = buildLevels(BOX_MIN,   BOX_MAX,   BOX_STEP);
export const NX = chessLevels.length;
export const NY = boxLevels.length;
export const CELL = 16;
export const MARGIN = { top: 50, right: 34, bottom: 94, left: 178 };

// Estimated full chessboxing population (clipped to the 800–2400 × 0–5 grid).
// Tuned so ranked Worlds medalists land cleanly across the upper stars (Bronze
// ~3.5–3.7 ★, Silver ~4.2 ★, Gold median ~4.5 ★, top champions ~4.7 ★) while
// leaving headroom below 5.0 ★ and keeping club players (1500 / 2.0) around 1.7 ★.
export const POP_MODEL = { eloMean: 1500, eloSd: 500, boxMean: 2.6, boxSd: 1.55, rho: -0.15 };

const POP_WEIGHTS = (() => {
  const N = NX * NY;
  const w = new Float64Array(N);
  const denom = 2 * (1 - POP_MODEL.rho * POP_MODEL.rho);
  let sum = 0;
  for (let j = 0; j < NY; j++) {
    const zb = (boxLevels[j] - POP_MODEL.boxMean) / POP_MODEL.boxSd;
    for (let i = 0; i < NX; i++) {
      const elo = 800 + chessLevels[i] * (1600 / 7);
      const ze = (elo - POP_MODEL.eloMean) / POP_MODEL.eloSd;
      const v = Math.exp(-(ze * ze - 2 * POP_MODEL.rho * ze * zb + zb * zb) / denom);
      w[j * NX + i] = v;
      sum += v;
    }
  }
  for (let k = 0; k < N; k++) w[k] /= sum;
  return w;
})();

// Recomputed on format change.
export function invalidateGrid() { _rank = null; _sortedBeats = null; _cumWeight = null; }

export function rankOf(i, j)  {
  ensureRank();
  return _rank[j * NX + i];
}

// Population-weighted domination (Copeland) rating: measure what fraction of
// the estimated chessboxing population each profile beats with > 50 % (colour
// not drawn yet), then place it at its weighted percentile among the population
// (ties share the midpoint).
let _rank = null, _sortedBeats = null, _cumWeight = null;
function ensureRank() {
  if (_rank) return;
  const N = NX * NY;
  const beats = new Float64Array(N);
  const lv = k => [chessLevels[k % NX], boxLevels[Math.floor(k / NX)]];
  for (let a = 0; a < N; a++) {
    beats[a] += 0.5 * POP_WEIGHTS[a];
    const [c1, b1] = lv(a);
    for (let b = a + 1; b < N; b++) {
      const [c2, b2] = lv(b);
      const p = pWinNeutral(c1, b1, c2, b2);
      if (Math.abs(p - 0.5) <= 1e-12) {
        beats[a] += 0.5 * POP_WEIGHTS[b];
        beats[b] += 0.5 * POP_WEIGHTS[a];
      } else if (p > 0.5) {
        beats[a] += POP_WEIGHTS[b];
      } else {
        beats[b] += POP_WEIGHTS[a];
      }
    }
  }
  const order = [...beats.keys()].sort((a, b) => beats[a] - beats[b]);
  _sortedBeats = Float64Array.from(order, k => beats[k]);
  _cumWeight = new Float64Array(N + 1);
  for (let k = 0; k < N; k++) _cumWeight[k + 1] = _cumWeight[k] + POP_WEIGHTS[order[k]];
  _rank = new Float32Array(N);
  for (let s = 0; s < N; ) {
    let e = s;
    while (e + 1 < N && Math.abs(beats[order[e + 1]] - beats[order[s]]) <= 1e-12) e++;
    const r = (_cumWeight[s] + _cumWeight[e + 1]) / 2;
    for (let k = s; k <= e; k++) _rank[order[k]] = r;
    s = e + 1;
  }
}
export function starsOf(i, j) { return rankOf(i, j) * 5; }

// Rank of any profile (not only grid steps): measure the population weight it
// beats with > 50 %, then place that score at its population percentile.
export function rankAt(c, b) {
  ensureRank();
  let s = 0;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const p = pWinNeutral(c, b, chessLevels[i], boxLevels[j]);
      const w = POP_WEIGHTS[j * NX + i];
      if (Math.abs(p - 0.5) <= 1e-12) s += 0.5 * w;
      else if (p > 0.5) s += w;
    }
  }
  const eps = 1e-9;
  const lo = lowerBound(_sortedBeats, s - eps);
  const hi = lowerBound(_sortedBeats, s + eps);
  return Math.max(0, Math.min(1, (_cumWeight[lo] + _cumWeight[hi]) / 2));
}
export const starsAt = (c, b) => rankAt(c, b) * 5;

function lowerBound(arr, v) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < v) lo = mid + 1; else hi = mid; }
  return lo;
}

export function color(p) {
  const cLow  = [26,  10,  46];
  const cMid  = [42,  92, 138];
  const cHigh = [245, 200,  66];
  let a, b, t;
  if (p < 0.5) { a = cLow; b = cMid;  t = p / 0.5; }
  else         { a = cMid; b = cHigh; t = (p - 0.5) / 0.5; }
  return `rgb(${Math.round(a[0]+(b[0]-a[0])*t)},${Math.round(a[1]+(b[1]-a[1])*t)},${Math.round(a[2]+(b[2]-a[2])*t)})`;
}

export function cell2px(i, j) {
  return { x: MARGIN.left + i * CELL, y: MARGIN.top + (NY - 1 - j) * CELL };
}
export function px2cell(px, py) {
  const i = Math.floor((px - MARGIN.left) / CELL);
  const j = NY - 1 - Math.floor((py - MARGIN.top) / CELL);
  if (i < 0 || i >= NX || j < 0 || j >= NY) return null;
  return { i, j };
}

export function getIsoline(threshold, myChess, myBox) {
  const pts = [];
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NY - 1; j++) {
      const p1 = pWin(myChess, myBox, chessLevels[i], boxLevels[j]);
      const p2 = pWin(myChess, myBox, chessLevels[i], boxLevels[j + 1]);
      if ((p1 - threshold) * (p2 - threshold) <= 0) {
        const t = Math.abs(p2 - p1) < 1e-9 ? 0.5 : (threshold - p1) / (p2 - p1);
        const yJ  = MARGIN.top + (NY - 1 - j)     * CELL + CELL / 2;
        const yJ1 = MARGIN.top + (NY - 1 - j - 1) * CELL + CELL / 2;
        pts.push({
          x: MARGIN.left + i * CELL + CELL / 2,
          y: yJ + t * (yJ1 - yJ),
        });
        break;
      }
    }
  }
  return pts;
}

export function strokeLine(ctx, pts, col, width, dash) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = width;
  ctx.setLineDash(dash || []);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
  ctx.stroke();
  ctx.restore();
}

// Canvas position of any profile (centre of where its cell would be).
export function levelToPx(c, b) {
  return {
    x: MARGIN.left + ((c - CHESS_MIN) / CHESS_STEP) * CELL + CELL / 2,
    y: MARGIN.top + (NY - 1 - (b - BOX_MIN) / BOX_STEP) * CELL + CELL / 2
  };
}

// markers: known fighters to show on the map, [{ chess, box, label }].
export function draw(canvas, ctx, myChess, myBox, strictMatchmaking, currentOppIdx, showEarlyStoppageZone, markers = []) {
  const t = i18n[currentLang];
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const { x, y } = cell2px(i, j);
      ctx.fillStyle = color(pWin(myChess, myBox, chessLevels[i], boxLevels[j]));
      ctx.fillRect(x, y, CELL, CELL);
    }
  }

  // The matchmaking filter dims bad matchups on top of the early stoppage
  // zone, so both read together.
  const minRnds = getActiveConfig().minExpectedRounds;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const boxDiff = Math.abs(myBox - boxLevels[j]);
      const { expectedRounds, chessWin, boxWin } = getWinBreakdown(myChess, myBox, chessLevels[i], boxLevels[j]);
      const winProb = chessWin + boxWin;
      const { x, y } = cell2px(i, j);

      if (showEarlyStoppageZone && expectedRounds < minRnds) {
        ctx.fillStyle = winProb >= 0.5
          ? 'rgba(40, 200, 40, 0.4)'  // Domination
          : 'rgba(200, 40, 40, 0.4)'; // Danger
        ctx.fillRect(x, y, CELL, CELL);
      }

      if (strictMatchmaking) {
        const c = MATCHMAKING_CONSTRAINTS.strict;
        const isInvalid = boxDiff > c.boxDiffMax || winProb > c.maxWinProb || winProb < c.minWinProb || expectedRounds < minRnds;
        if (isInvalid) {
          ctx.fillStyle = 'rgba(12, 12, 20, 0.6)';
          ctx.fillRect(x, y, CELL, CELL);
        }
      }
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= NX; i++) {
    const x = MARGIN.left + i * CELL + 0.5;
    ctx.beginPath(); ctx.moveTo(x, MARGIN.top); ctx.lineTo(x, MARGIN.top + NY * CELL); ctx.stroke();
  }
  for (let j = 0; j <= NY; j++) {
    const y = MARGIN.top + j * CELL + 0.5;
    ctx.beginPath(); ctx.moveTo(MARGIN.left, y); ctx.lineTo(MARGIN.left + NX * CELL, y); ctx.stroke();
  }

  strokeLine(ctx, getIsoline(0.10, myChess, myBox), 'rgba(255,255,255,0.34)', 1.1, [2, 2]);
  strokeLine(ctx, getIsoline(0.25, myChess, myBox), 'rgba(255,255,255,0.48)', 1.6, [4, 2]);
  strokeLine(ctx, getIsoline(0.45, myChess, myBox), 'rgba(255,255,255,0.76)', 2.8, [7, 2]);
  strokeLine(ctx, getIsoline(0.55, myChess, myBox), 'rgba(255,255,255,0.76)', 2.8, [7, 2]);
  strokeLine(ctx, getIsoline(0.75, myChess, myBox), 'rgba(255,255,255,0.48)', 1.6, [4, 2]);
  strokeLine(ctx, getIsoline(0.90, myChess, myBox), 'rgba(255,255,255,0.34)', 1.1, [2, 2]);
  strokeLine(ctx, getIsoline(0.50, myChess, myBox), 'rgba(245,200,66,0.98)', 3.5);

  if (markers.length) {
    ctx.save();
    const labels = markers.length <= 20;
    ctx.font = 'bold 11px system-ui';
    ctx.textBaseline = 'middle';
    for (const m of markers) {
      const { x, y } = levelToPx(m.chess, m.box);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1b2a44';
      ctx.stroke();
      if (labels) {
        ctx.textAlign = x > MARGIN.left + NX * CELL - 70 ? 'right' : 'left';
        const tx = ctx.textAlign === 'right' ? x - 8 : x + 8;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(10,10,15,0.85)';
        ctx.strokeText(m.label, tx, y);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(m.label, tx, y);
      }
    }
    ctx.restore();
  }

  if (currentOppIdx) {
    const { x: ox, y: oy } = cell2px(currentOppIdx.i, currentOppIdx.j);
    const ocx = ox + CELL / 2, ocy = oy + CELL / 2;
    const ods = CELL / 2 + 3;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ocx, ocy - ods);
    ctx.lineTo(ocx + ods, ocy);
    ctx.lineTo(ocx, ocy + ods);
    ctx.lineTo(ocx - ods, ocy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(74,158,255,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  const myI = Math.round((myChess - CHESS_MIN) / CHESS_STEP);
  const myJ = Math.round((myBox   - BOX_MIN)   / BOX_STEP);
  const sel = cell2px(myI, myJ);
  const cx = sel.x + CELL / 2, cy = sel.y + CELL / 2;
  const ds = CELL / 2 + 3;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - ds);
  ctx.lineTo(cx + ds, cy);
  ctx.lineTo(cx, cy + ds);
  ctx.lineTo(cx - ds, cy);
  ctx.closePath();
  ctx.fillStyle = 'rgba(245,200,66,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.lineWidth = 1; ctx.strokeStyle = '#3a3a4a';
  ctx.strokeRect(MARGIN.left + 0.5, MARGIN.top + 0.5, NX * CELL, NY * CELL);

  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const cArr = getChessNamed();
  for (let v = CHESS_MIN; v <= CHESS_MAX; v++) {
    const i = Math.round((v - CHESS_MIN) / CHESS_STEP);
    const x = MARGIN.left + i * CELL + CELL / 2;
    const yTop = MARGIN.top + NY * CELL;
    ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, yTop + 5);
    ctx.strokeStyle = '#5a5a6a'; ctx.lineWidth = 1; ctx.stroke();
    ctx.font = '14px system-ui'; ctx.fillStyle = '#c8b880';
    const cNamed = cArr.find(n => n.value === v);
    ctx.fillText(cNamed ? cNamed.short.split(' ')[0] : v, x, yTop + 7);
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = '#7a6a40';
    ctx.fillText(eloOf(v), x, yTop + 24);
  }
  ctx.font = 'bold 15px system-ui'; ctx.fillStyle = '#8888a0';
  ctx.fillText(t.chess_axis, MARGIN.left + NX * CELL / 2, MARGIN.top + NY * CELL + 54);

  ctx.font = '13px system-ui'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  const bArr = getBoxingNamed();
  for (let v = BOX_MIN; v <= BOX_MAX; v++) {
    const j = Math.round((v - BOX_MIN) / BOX_STEP);
    const { y } = cell2px(0, j);
    ctx.beginPath(); ctx.moveTo(MARGIN.left - 5, y + CELL/2); ctx.lineTo(MARGIN.left, y + CELL/2);
    ctx.strokeStyle = '#5a5a6a'; ctx.lineWidth = 1; ctx.stroke();
    ctx.font = '13px system-ui';
    ctx.fillStyle = '#c8b880';
    const bNamed = bArr.find(n => n.value === v);
    ctx.fillText(bNamed ? bNamed.short : v, MARGIN.left - 10, y + CELL/2 - 8);
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = '#7a6a40';
    ctx.fillText('Lv ' + v.toFixed(1), MARGIN.left - 10, y + CELL/2 + 10);
  }
  ctx.save();
  ctx.translate(22, MARGIN.top + NY * CELL / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px system-ui'; ctx.fillStyle = '#8888a0';
  ctx.fillText(t.box_axis, 0, 0);
  ctx.restore();

  ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#6a6a80';
  ctx.fillText(t.color_legend, MARGIN.left, 14);
}
