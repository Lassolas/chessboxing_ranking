// Validation of the official weights against real results.
//
//   npm run validate          recompute every event in the private data folder
//                             and write its report.md + reference.json
//   npm run validate -- --check   (used by npm test) recompute and fail if the
//                             weights, the report or the reference disagree.
//
// The data is private (it holds fighter evaluations): it lives in the private
// chessboxing_scores repo next to this one, ../chessboxing_scores/validation/,
// or in $CBX_VALIDATION_DIR. Without it, --check skips (as in CI) and the
// report and reference are not written.
//
// An event is a folder <data>/<event>/ with fights.csv and fighters.csv
// (format: validation/README.md). Only fights where both fighters are rated
// count in the scores. Colours are not known, so every fight uses side = 0.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { setActiveConfig, getMatchupProbs, getActiveConfig, levelOfElo, MODEL_VERSION } from '../src/model.js';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const CHECK = process.argv.includes('--check');
const DATA = process.env.CBX_VALIDATION_DIR
  ? pathToFileURL(process.env.CBX_VALIDATION_DIR.replace(/\/?$/, '/'))
  : new URL('../chessboxing_scores/validation/', root);
if (!existsSync(DATA)) {
  const msg = `validation data not found (${decodeURIComponent(DATA.pathname)}): it is private, in the chessboxing_scores repo`;
  if (CHECK) { console.log(`validation: skipped, ${msg}`); process.exit(0); }
  console.error(`validation: not written, ${msg}`); process.exit(1);
}
const readData = p => readFileSync(new URL(p, DATA), 'utf8');

// ── Weights fingerprint ────────────────────────────────────────────────────
const weights = JSON.parse(read('model/weights.json'));
const { scales, level, population, formats } = weights;
export const weightsHash = createHash('sha256')
  .update(JSON.stringify({ scales, level, population, formats })).digest('hex').slice(0, 16);

// ── Data ───────────────────────────────────────────────────────────────────
function parseCsv(text) {
  const [head, ...rows] = text.trim().split(/\r?\n/).map(l => l.split(','));
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

const events = readdirSync(DATA, { withFileTypes: true })
  .filter(d => d.isDirectory() && existsSync(new URL(`${d.name}/fights.csv`, DATA)))
  .map(d => d.name).sort();

const pct = x => `${(100 * x).toFixed(0)} %`;
const f3 = x => x.toFixed(3);
const round6 = x => Math.round(x * 1e6) / 1e6;

function analyseFight(f, A, B) {
  setActiveConfig(String(f.format));
  const params = getActiveConfig().params;
  const probs = getMatchupProbs(levelOfElo(+A.elo), +A.box, levelOfElo(+B.elo), +B.box, 0);
  const n = probs.length;
  const p = probs[n - 1].pA;
  // Probability the fight ends in round r (1-based; r = n is the decision), and how.
  let prevA = 0, prevB = 0, chess = 0, boxing = 0;
  const end = probs.map((q, r) => {
    const d = (q.pA - prevA) + (q.pB - prevB);
    const best = q.pA - prevA >= q.pB - prevB ? 'A' : 'B';
    prevA = q.pA; prevB = q.pB;
    if (r === n - 1) return { r: r + 1, d, best, kind: 'decision' };
    if (params[r].type === 'chess') chess += d; else boxing += d;
    return { r: r + 1, d, best, kind: params[r].type === 'chess' ? 'chess' : 'boxing' };
  });
  const decision = end[n - 1].d;
  const likely = end.reduce((m, e) => e.d > m.d ? e : m);
  const won = f.winner === 'A' ? 1 : 0;
  return { p, won, chess, boxing, decision, end, likely, rounds: n - 1 };
}

function analyseEvent(name) {
  const fighters = new Map(parseCsv(readData(`${name}/fighters.csv`)).map(x => [x.fighter_id, x]));
  const fights = parseCsv(readData(`${name}/fights.csv`));
  const rated = [];
  for (const f of fights) {
    const A = fighters.get(f.a), B = fighters.get(f.b);
    if (!A || !B) throw new Error(`${name} ${f.fight_id}: unknown fighter`);
    if (A.elo && A.box && B.elo && B.box) rated.push({ f, A, B, ...analyseFight(f, A, B) });
  }
  const N = rated.length;
  const sum = fn => rated.reduce((s, x) => s + fn(x), 0);
  const fav = x => x.p >= 0.5 ? x.won : 1 - x.won;
  const favP = x => Math.max(x.p, 1 - x.p);
  const bucket = (lo, hi) => {
    const b = rated.filter(x => favP(x) >= lo && favP(x) < hi);
    return { n: b.length, won: b.reduce((s, x) => s + fav(x), 0), expected: round6(b.reduce((s, x) => s + favP(x), 0)) };
  };
  const better = (key) => {
    const b = rated.filter(x => +x.A[key] !== +x.B[key]);
    const aBetter = x => +x.A[key] > +x.B[key];
    return {
      n: b.length,
      won: b.reduce((s, x) => s + (aBetter(x) ? x.won : 1 - x.won), 0),
      expected: round6(b.reduce((s, x) => s + (aBetter(x) ? x.p : 1 - x.p), 0)),
    };
  };
  const known = rated.filter(x => x.f.ended_by);
  const endMix = {
    n: known.length,
    chess: { model: round6(known.reduce((s, x) => s + x.chess, 0)), real: known.filter(x => x.f.ended_by === 'chess').length },
    boxing: { model: round6(known.reduce((s, x) => s + x.boxing, 0)), real: known.filter(x => x.f.ended_by === 'boxing').length },
    decision: { model: round6(known.reduce((s, x) => s + x.decision, 0)), real: known.filter(x => x.f.ended_by === 'decision').length },
  };
  const byRound = {};
  for (const fmt of [...new Set(known.map(x => x.f.format))].sort()) {
    const xs = known.filter(x => x.f.format === fmt && x.f.end_round);
    const rows = xs[0].end.map((_, r) => ({
      round: r + 1,
      model: round6(xs.reduce((s, x) => s + x.end[r].d, 0)),
      real: xs.filter(x => +x.f.end_round === r + 1).length,
    }));
    byRound[fmt] = { n: xs.length, rows };
  }
  const metrics = {
    fights: fights.length,
    rated: N,
    brier: round6(sum(x => (x.p - x.won) ** 2) / N),
    logLoss: round6(-sum(x => Math.log(x.won ? x.p : 1 - x.p)) / N),
    favouriteWins: { won: sum(fav), expected: round6(sum(favP)) },
    upsets: rated.filter(x => !fav(x)).length,
    calibration: { '50-65': bucket(0.5, 0.65), '65-80': bucket(0.65, 0.8), '80-100': bucket(0.8, 1.01) },
    betterBoxerWins: better('box'),
    higherEloWins: better('elo'),
    endings: endMix,
    endRound: byRound,
  };
  return { name, metrics, rated, fights };
}

// ── Report ─────────────────────────────────────────────────────────────────
const KIND = { chess: 'échecs', boxing: 'boxe', decision: 'décision' };
function explain(x) {
  const dElo = +x.A.elo - +x.B.elo, dBox = +x.A.box - +x.B.box;
  const fav = x.p >= 0.5 ? 'A' : 'B';
  const why = [];
  if (Math.abs(dBox) >= 0.3) why.push(`boxe ${dBox > 0 ? 'A' : 'B'} +${Math.abs(dBox).toFixed(1)}`);
  if (Math.abs(dElo) >= 50) why.push(`échecs ${dElo > 0 ? 'A' : 'B'} +${Math.abs(dElo)}`);
  if (!why.length) why.push('niveaux proches');
  const real = x.f.ended_by
    ? `${x.f.winner}, ${KIND[x.f.ended_by]}${x.f.end_round ? ` R${x.f.end_round}` : ''}`
    : `${x.f.winner}, fin inconnue`;
  const l = x.likely;
  const likely = l.kind === 'decision' ? `décision (${pct(l.d)})` : `${l.best} ${KIND[l.kind]} R${l.r} (${pct(l.d)})`;
  const surprise = (fav === 'A') !== (x.won === 1);
  return `| ${x.f.fight_id} | ${x.f.category} | ${x.f.stage} | ${x.f.format} | ${x.f.a} · ${x.A.elo} / ${x.A.box} | ${x.f.b} · ${x.B.elo} / ${x.B.box} | ${why.join(', ')} | **${pct(x.p)}** | ${pct(x.chess)} / ${pct(x.boxing)} / ${pct(x.decision)} | ${likely} | ${real} | ${surprise ? '⚠️ surprise' : 'ok'} |`;
}

function eventSection({ name, metrics: m, rated, fights }) {
  const cal = Object.entries(m.calibration)
    .map(([k, b]) => `| Favori à ${k} % | ${b.n} | ${b.won} | ${b.expected.toFixed(1)} |`).join('\n');
  const endRows = Object.entries(m.endRound).map(([fmt, { n, rows }]) =>
    `\n**${fmt} rounds** (${n} combats notés, fin connue)\n\n| Round | Modèle | Réel |\n|---|---|---|\n` +
    rows.map(r => `| ${r.round === rows.length ? 'Décision' : 'R' + r.round} | ${(100 * r.model / n).toFixed(0)} % | ${(100 * r.real / n).toFixed(0)} % (${r.real}) |`).join('\n')).join('\n');
  return `## ${name}

${fights.length} combats, dont **${m.rated} où les deux combattants sont notés** (seuls ceux-là comptent).

### Scores

| Mesure | Valeur |
|---|---|
| Brier par combat (pile ou face = 0,250 ; plus bas = mieux) | ${f3(m.brier)} |
| Log-loss par combat (pile ou face = 0,693) | ${f3(m.logLoss)} |
| Favori vainqueur | ${m.favouriteWins.won} sur ${m.rated} (attendu ${m.favouriteWins.expected.toFixed(1)}) |
| Surprises | ${m.upsets} |
| Meilleur boxeur vainqueur | ${m.betterBoxerWins.won} sur ${m.betterBoxerWins.n} (attendu ${m.betterBoxerWins.expected.toFixed(1)}) |
| Plus fort Elo vainqueur | ${m.higherEloWins.won} sur ${m.higherEloWins.n} (attendu ${m.higherEloWins.expected.toFixed(1)}) |

### Calibration

| Tranche | Combats | Favori gagne | Attendu |
|---|---|---|---|
${cal}

### Comment les combats se terminent

| Fin | Modèle | Réel |
|---|---|---|
| Échecs | ${m.endings.chess.model.toFixed(1)} | ${m.endings.chess.real} |
| Boxe (arrêt) | ${m.endings.boxing.model.toFixed(1)} | ${m.endings.boxing.real} |
| Décision aux points | ${m.endings.decision.model.toFixed(1)} | ${m.endings.decision.real} |
${endRows}

### Combat par combat

A et B : identifiant, Elo / boxe. « Pourquoi » donne les écarts qui font le favori. P(fin) = probabilité que le combat se termine aux échecs / en boxe / à la décision. Les noms ne sont pas publiés (identifiants dans \`fighters.csv\`).

| Combat | Catégorie | Tour | Rounds | A | B | Pourquoi | P(A gagne) | P(fin) échecs / boxe / déc. | Fin la plus probable | Réel | |
|---|---|---|---|---|---|---|---|---|---|---|---|
${rated.map(explain).join('\n')}
`;
}

const results = events.map(analyseEvent);
const reference = {
  version: weights.version,
  weightsHash,
  events: Object.fromEntries(results.map(r => [r.name, r.metrics])),
};
const report = `# Validation des poids officiels

<!-- Fichier généré par \`npm run validate\` : ne pas modifier à la main. -->

- **Version des poids :** \`${weights.version}\` (${weights.date}), empreinte \`${weightsHash}\`
- **Résumé :** ${weights.summary}
- **Calibrage :** [${weights.calibration}](../${weights.calibration})
- **Poids :** [model/weights.json](../model/weights.json), historique dans [model/CHANGELOG.md](../model/CHANGELOG.md)

Le modèle du site (\`src/model.js\`) est rejoué sur chaque résultat réel de \`validation/\`, couleurs non tirées.

${results.map(eventSection).join('\n')}`;

// ── Write or check ─────────────────────────────────────────────────────────
const refUrl = new URL('reference.json', DATA);
const repUrl = new URL('report.md', DATA);
const old = existsSync(refUrl) ? JSON.parse(readFileSync(refUrl, 'utf8')) : null;
const changelog = read('model/CHANGELOG.md');
const errors = [];
if (MODEL_VERSION !== weights.version) errors.push('src/model.js does not read model/weights.json');
if (!changelog.includes(`## ${weights.version}`)) errors.push(`model/CHANGELOG.md has no "## ${weights.version}" entry`);
if (old && old.weightsHash !== weightsHash && old.version === weights.version)
  errors.push(`the weights changed but the version is still ${weights.version}: give model/weights.json a new "version"`);

if (CHECK) {
  if (!old) errors.push('reference.json is missing: run `npm run validate`');
  else {
    if (old.version !== weights.version || old.weightsHash !== weightsHash)
      errors.push(`reference.json was made for ${old.version} (${old.weightsHash}), weights are ${weights.version} (${weightsHash}): run \`npm run validate\``);
    else if (JSON.stringify(old) !== JSON.stringify(reference))
      errors.push('validation results changed (new data?): run `npm run validate` and commit the report');
  }
  if (!existsSync(repUrl) || readFileSync(repUrl, 'utf8') !== report) errors.push('report.md is out of date: run `npm run validate`');
  if (errors.length) { console.error('validation: FAIL\n  - ' + errors.join('\n  - ')); process.exit(1); }
  const summary = results.map(r => `${r.name} Brier ${f3(r.metrics.brier)} on ${r.metrics.rated} rated fights`).join(', ');
  console.log(`validation: ok, weights ${weights.version} (${weightsHash}); ${summary}`);
} else {
  if (errors.length) { console.error('validation: not written\n  - ' + errors.join('\n  - ')); process.exit(1); }
  writeFileSync(refUrl, JSON.stringify(reference, null, 2) + '\n');
  writeFileSync(repUrl, report);
  for (const r of results) {
    const was = old?.events?.[r.name];
    console.log(`${r.name}: Brier ${f3(r.metrics.brier)}${was ? ` (before ${f3(was.brier)})` : ''}, log-loss ${f3(r.metrics.logLoss)}, favourite ${r.metrics.favouriteWins.won}/${r.metrics.rated}`);
  }
  console.log(`report.md and reference.json written in ${decodeURIComponent(DATA.pathname)}`);
}
