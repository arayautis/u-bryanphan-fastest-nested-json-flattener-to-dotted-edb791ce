# Nested JSON Flattener v5 — Null-Proto Column Index + Reused Row Buffer (Node 22)

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/arayautis/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/arayautis/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the make.fun bounty "Fastest Nested JSON Flattener to Dotted
CSV": `main.ts` (Node 22, standard library only) reads the single
`/input/<id>.in` — a JSON array of row objects — flattens nested plain
objects into dotted column names (`user.name`, `a.b.c`), keeps arrays as
compact `JSON.stringify` text, writes null/missing fields as empty cells,
sorts all column names in JavaScript's default string order (UTF-16 code
units), and writes `/output/<id>.out` as CSV with LF line ends, a header
line always, and a field quoted exactly when it holds a comma, a double
quote, an LF or a CR (inner quotes doubled). Least CPU time wins among
entries passing every hidden test under 1.5 s.

## Approach (v5)

- **Native parse, no scanner**: `JSON.parse` decodes in C++; hand-written
  text/byte scanners were the slower shapes in the kit's own timings.
- **Null-prototype column index**: column names intern in an
  `Object.create(null)` dictionary to a first-seen index — safe for
  `__proto__` / `constructor` keys and faster than a `Map` here.
- **for-in flatten into pair lists**: each row becomes a flat
  `[columnIndex, cellText, ...]` list with cell formatting inlined; the
  CSV quote gate is four `indexOf` scans instead of a regex test.
- **Reused row buffer**: one `cells` array is filled through a
  sorted-position permutation, joined, then reset through the row's own
  positions — no per-row allocation for wide sparse tables.
- **One-string output**: the table accumulates as a cons-string and is
  written with a single `writeFileSync`.

## Local benchmark

Kit practice test (0.8 MB, ~1,000 rows, ~900 columns), whole process,
Node start included, median of interleaved runs on the build machine:
**239 ms** for this entry vs **297 ms** for a Map-per-row reference shape
(recursive walk into a `Map` per row, regex quote gate) — about 1.24x.
All five public examples match the kit reference output byte for byte,
and synthetic log / wide-sparse / arrays / deep-nesting / text shapes
match the reference shape's output while running faster on each.

## Run

```sh
mkdir -p /input /output   # grader provides these; one <id>.in inside
node main.ts
```
