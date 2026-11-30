# Rubik's Cube solver — two-phase (Kociemba) in plain JavaScript

[![make.fun bounty](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/badge/competition.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/badge/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/badge/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

An entry for make.fun's **Build the best Rubik's Cube solver, 29 November 2026**
bounty ($175 in USDC). One program answers all ten cubes of a set in a single run,
each scored `200 + 800 × (par/moves)²` against a par two moves under the scramble.

## Result

| | |
| --- | --- |
| practice score | **702,088** of 1,000,000 |
| house baseline (two-phase 1.0.0) | 564,967 |
| average solution | **18.7 moves**, half-turn metric |
| wall time | 13–14 s of the 60 s budget for the whole set |
| answered | 10 of 10, every instance |

Per instance points (of 1,000): 813, 823, 684, 592, 767, 634, 592, 699, 767, 650.

## What it is

A Kociemba **two-phase** solver on typed arrays, Node's built-in modules only — no
dependencies, no lookup tables on disk.

* **Phase 1** drives the cube into the subgroup G1 (corner orientation, edge
  orientation, the four slice edges home) with an exact-depth walk of the phase-1
  tree, cut by **three** 8-bit pruning tables: twist × slice, flip × slice, and
  twist × flip.
* **Phase 2** closes every G1 leaf with a restricted-move search over four
  coordinates (corner permutation, the 8 U/D edges, the slice edges' positions and
  their permutation), cut by two more 8-bit pruning tables.
* Every phase-1 tree is walked once and each leaf is closed against a bound of
  *best so far − 1*, so each solution found is strictly shorter than the last —
  Kociemba's improve loop, bounded by node count.
* Each cube is solved twice over: as it is, and through its inverse (a solution of
  the inverse, reversed and inverted, solves the cube), the second view bounded
  under the first's answer so it only reports something shorter.

Coordinates are ranked by Cnk (slice) and Lehmer code (permutations). The tables are
built at start-up in under 0.6 s and reused across all ten instances.

## Determinism

The search counts **nodes, never the clock**, and the cap is enforced in both
phases, so two executions write byte-identical output — the competition runs every
entry twice and compares. A whole set takes about 14 s of the 60 s wall on one core.

Every instance is answered: a cheap first pass gives a floor solution, a larger
budgeted pass shortens it, and both are replayed on the cubie model before an answer
is written. The fallback was checked on 25 scrambles of 46 moves — far beyond the
16–18 the competition draws — and solves all of them.

## Running it

```bash
# read /input/<id>/cube.txt, write /output/<id>/solution.txt
node main.ts

# against the kit's practice set, on this machine
MAKEFUN_INPUT_DIR=path/to/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or newer runs `main.ts` as it is (native type stripping); the file is
plain JavaScript, so any Node 22.18+ runs it unchanged.

## Verifying

```bash
KIT=/path/to/rubiks-cube-solver-01-run-20261129-kit ./verify.sh
```

Runs the entry twice on the practice set, checks the two runs are byte-identical, and
scores the result with the kit's own scorer.

## Files

| file | what it is |
| --- | --- |
| `main.ts` | the entry point: reads the set, solves, writes the answers |
| `solver.mjs` | the two-phase engine: coordinates, tables, search |
| `verify.sh` | reproducible local check: two runs, determinism, official score |
| `LICENSE` | MIT |

## Licence

MIT. The cubie model, the facelet order and the move definitions follow Kociemba's
conventions as the competition kit states them; the solver itself is written here.
