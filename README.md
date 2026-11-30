# Rubik's Cube solver — two-phase (Kociemba) in plain JavaScript

[![make.fun bounty](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/badge/competition.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/badge/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/badge/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

An entry for make.fun's **Build the best Rubik's Cube solver, 29 November 2026**
bounty ($175 in USDC). One program answers every instance of a 10-cube set, each
scored `200 + 800 × (par/moves)²` against a par two moves under the scramble.

## What it is

A Kociemba **two-phase** solver, written from scratch on typed arrays with Node's
built-in modules only — no dependencies, no lookup tables on disk.

* **Phase 1** drives the cube into the subgroup G1 (corner orientation, edge
  orientation, the four slice edges home) by an exact-depth walk of the phase-1
  tree, cut by two 8-bit pruning tables (twist × slice, flip × slice).
* **Phase 2** closes every G1 leaf with a restricted-move search over four
  coordinates (corner permutation, the 8 U/D edges, the 4 slice edges' positions,
  and the slice-edge permutation), cut by two 8-bit pruning tables and kept inside
  a heuristic bound of the G1 subproblem.
* Every phase-1 tree is walked once, and each leaf is closed against a bound of
  *best so far − 1*, so every solution found is strictly shorter than the last —
  Kociemba's improve loop, node-budgeted rather than clock-budgeted.

Coordinates are ranked by Cnk (for the slice) and Lehmer code (for permutations);
the move and pruning tables are built at start-up in about a second, then reused
across all ten instances.

## Determinism and budget

The search counts **nodes, never the clock**: a cut-off is a fixed node budget, so
two executions write byte-identical output. A whole 10-cube set is answered in
about 13 s of the 60 s wall budget on one core.

Every instance is answered unconditionally: a cheap pass first gives a floor
solution, a larger budgeted pass then attempts to shorten it, and both are
replayed on the cubie model before an answer is written.

## Running it

```bash
# read /input/<id>/cube.txt, write /output/<id>/solution.txt
node main.ts

# on this machine, against the kit's practice set
MAKEFUN_INPUT_DIR=path/to/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or newer runs `main.ts` as it is (native type stripping); the file is
plain JavaScript, so any Node 22.18+ runs it unchanged.

## Files

| file | what it is |
| --- | --- |
| `main.ts` | the entry point: reads the set, solves, writes the answers |
| `solver.mjs` | the two-phase engine, coordinates, tables and search |
| `LICENSE` | MIT |

## Licence

MIT. The cubie model, the facelet order and the move definitions follow Kociemba's
conventions as the competition kit states them; the solver itself is written here.
