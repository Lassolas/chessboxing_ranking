// PUBLIC fighters list: committed and deployed on the website.
// Real evaluations live only in the private chessboxing_scores repo
// (data/manual_evaluations.json); `npm run dev` uses them instead of this file
// when that repo is cloned next to this one. Builds always use this file.
// The Fighters section stays hidden while the list is empty.
//
//   name:  display name
//   elo:   chess ELO (800–2400)
//   box:   boxing level 0–5 (0 Never boxed … 5 Elite / Pro), e.g. 2.3
//   weight: optional weight category, any text (e.g. 'Lightweight', '-75 kg').
//           People can filter the list by it to find opponents their size.
//   note:  optional short text, e.g. the source of the evaluation.
//
// Example:
//   { name: 'Jane Doe', elo: 1520, box: 2.3, weight: 'Middleweight', note: 'Official evaluation 2026' },

export const FIGHTERS = [
  { name: 'Dogukan Cinar', elo: 1520, box: 4, weight: '-85kg' ,note: 'Test' },
  { name: 'Paul Sergent', elo: 1950, box: 3.4, weight: '-65kg' ,note: 'Test' },
  { name: 'Carl Strugnell', elo: 2200, box: 2.8, weight: '-92kg', note: 'Test' },
];
