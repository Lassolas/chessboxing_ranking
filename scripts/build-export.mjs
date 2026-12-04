// Inlines model/weights.json into export/chessboxing_model.js so the export
// stays a single self-contained file.   npm run export   (--check: no write,
// exit 1 if the export is out of date)
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const weights = JSON.parse(readFileSync(new URL('model/weights.json', root), 'utf8'));
const file = new URL('export/chessboxing_model.js', root);
const src = readFileSync(file, 'utf8');
const re = /\/\/ <weights>\n[\s\S]*?\n\/\/ <\/weights>/;
if (!re.test(src)) throw new Error('weights block not found in export/chessboxing_model.js');
const out = src.replace(re, `// <weights>\nexport const WEIGHTS = ${JSON.stringify(weights, null, 2)};\n// </weights>`);

if (process.argv.includes('--check')) {
  if (out !== src) {
    console.error('export/chessboxing_model.js is out of date with model/weights.json: run `npm run export`.');
    process.exit(1);
  }
  console.log(`export: in sync with model/weights.json (${weights.version})`);
} else {
  writeFileSync(file, out);
  console.log(`export/chessboxing_model.js updated to ${weights.version}`);
}
