// Fastest Nested JSON Flattener to Dotted CSV — make.fun entry (Node 22).
//
// Reads the single /input/<id>.in (a JSON array of row objects), flattens
// nested plain objects into dotted column names, keeps arrays as compact
// JSON.stringify text, writes null/missing as empty cells, sorts columns in
// JavaScript's default string order (UTF-16 code units), and writes
// /output/<id>.out as CSV with LF line ends (header first, LF after the
// last line), quoting a field exactly when it holds a comma, a double
// quote, an LF or a CR, with inner quotes doubled.
//
// Speed shape (v5, picked by local benchmark on the kit practice test,
// 0.8 MB / ~900 columns: median 239 ms whole-process vs 297 ms for a
// Map-per-row reference shape, Node start included):
// - JSON.parse does the decoding in native code; no hand scanner.
// - Column names intern in a null-prototype object (safe for __proto__ /
//   constructor keys, faster than a Map here) to a first-seen index.
// - Each row flattens with for-in recursion into a flat [index, cell, ...]
//   pair list, cell text formatted inline; the quote gate is four indexOf
//   scans instead of a regex test.
// - Output rows reuse one cells buffer, reset through the row's own pair
//   positions after each join, and the whole table accumulates as one
//   string (cons-string) written in a single writeFileSync.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));

const colIdx = Object.create(null);
const colNames = [];
const allPairs = new Array(rows.length);

function walk(obj, prefix, pairs) {
  for (const k in obj) {
    const v = obj[k];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, prefix + k + '.', pairs);
    } else {
      const name = prefix + k;
      let idx = colIdx[name];
      if (idx === undefined) {
        idx = colNames.length;
        colIdx[name] = idx;
        colNames.push(name);
      }
      let s;
      const t = typeof v;
      if (t === 'string') {
        s = (v.indexOf(',') < 0 && v.indexOf('"') < 0 &&
             v.indexOf('\n') < 0 && v.indexOf('\r') < 0)
          ? v
          : '"' + v.replace(/"/g, '""') + '"';
      } else if (v === null) {
        s = '';
      } else if (t === 'object') {
        s = JSON.stringify(v);
        if (!(s.indexOf(',') < 0 && s.indexOf('"') < 0 &&
              s.indexOf('\n') < 0 && s.indexOf('\r') < 0)) {
          s = '"' + s.replace(/"/g, '""') + '"';
        }
      } else {
        s = '' + v;
      }
      pairs.push(idx, s);
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const pairs = [];
  walk(rows[r], '', pairs);
  allPairs[r] = pairs;
}

const sorted = colNames.slice().sort();
const pos = new Int32Array(colNames.length);
for (let i = 0; i < sorted.length; i++) pos[colIdx[sorted[i]]] = i;

let out = '';
for (let i = 0; i < sorted.length; i++) {
  if (i) out += ',';
  const nm = sorted[i];
  out += (nm.indexOf(',') < 0 && nm.indexOf('"') < 0 &&
          nm.indexOf('\n') < 0 && nm.indexOf('\r') < 0)
    ? nm
    : '"' + nm.replace(/"/g, '""') + '"';
}
out += '\n';

const cells = new Array(sorted.length).fill('');
for (let r = 0; r < rows.length; r++) {
  const pairs = allPairs[r];
  for (let i = 0; i < pairs.length; i += 2) cells[pos[pairs[i]]] = pairs[i + 1];
  out += cells.join(',') + '\n';
  for (let i = 0; i < pairs.length; i += 2) cells[pos[pairs[i]]] = '';
}

writeFileSync(outDir + '/' + file.replace(/\.in$/, '.out'), out);
