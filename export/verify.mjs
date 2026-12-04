// Vérifie que export/chessboxing_model.js donne exactement les mêmes résultats
// que le site (src/model.js + src/grid.js). Lancer : node export/verify.mjs
import * as site from '../src/model.js';
import * as grid from '../src/grid.js';
import * as cb from './chessboxing_model.js';

let seed = 42;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const cases = [];
for (let k = 0; k < 400; k++) cases.push([rnd() * 7, rnd() * 5, rnd() * 7, rnd() * 5]);
cases.push([3, 0, 3, 0], [0, 0, 7, 5], [7, 5, 0, 0], [3.06, 2, 2.5, 3], [5, 0.4, 2, 4.6]);

let maxP = 0, maxBd = 0, maxStars = 0, n = 0;
for (const format of ['5', '7', '9', '11']) {
  site.setActiveConfig(format);
  grid.invalidateGrid();
  for (const side of [0, 1, -1]) {
    for (const [a, b, c, d] of cases) {
      maxP = Math.max(maxP, Math.abs(site.pWin(a, b, c, d, side) - cb.pWin(a, b, c, d, { format, side })));
      const s = site.getWinBreakdown(a, b, c, d, side), e = cb.winBreakdown(a, b, c, d, { format, side });
      for (const key of ['chessWin', 'boxWin', 'chessLoss', 'boxLoss', 'expectedRounds'])
        maxBd = Math.max(maxBd, Math.abs(s[key] - e[key]));
      n++;
    }
  }
  for (const [a, b] of cases.slice(0, 60)) {
    maxStars = Math.max(maxStars, Math.abs(grid.starsAt(a, b) - cb.stars(a, b, { format })));
  }
  for (const [elo, box] of [[1500, 2], [1200, 1], [2000, 3.5], [2400, 5], [800, 0]])
    maxStars = Math.max(maxStars, Math.abs(grid.starsAt(site.levelOfElo(elo), box) - cb.starsFromElo(elo, box, { format })));
}
console.log(`${n} combats testés — écart max pWin ${maxP}, breakdown ${maxBd}, étoiles ${maxStars}`);
site.setActiveConfig('7'); grid.invalidateGrid();
for (const [elo, box] of [[1500, 2], [1200, 1], [1800, 3], [2000, 3.5], [2400, 5]])
  console.log(`  ${elo} ELO / boxe ${box} : ${cb.starsFromElo(elo, box).toFixed(1)} ★`);
if (maxP || maxBd || maxStars) { console.error('ÉCART détecté'); process.exit(1); }
console.log('OK : résultats identiques au site.');
