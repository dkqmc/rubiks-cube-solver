// rubiks-cube-solver-01: a two-phase (Kociemba) solver. Every instance is answered: a quick two-phase solution is
// found first as a floor, then a node-budgeted improvement pass replaces it with a shorter one. Work is bounded by
// node counts, never by the clock, so two executions write the same bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFacelets, searchOne, solveAny, simplify, moveName, applyToCube, isSolved } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BUDGET = 26000000;

for (const id of readdirSync(I).sort()) {
  const text = readFileSync(join(I, id, 'cube.txt'), 'utf8');
  const cube = parseFacelets(text);
  let moves = null;
  if (cube !== null) {
    const floor = solveAny(cube);
    const better = searchOne(cube, BUDGET, 13);
    const pick = better !== null && better.length < (floor === null ? 99 : floor.length) ? better : floor;
    if (pick !== null) {
      const sol = simplify(pick);
      if (isSolved(applyToCube(cube, sol))) moves = sol;
      else {
        const fl = floor === null ? null : simplify(floor);
        if (fl !== null && isSolved(applyToCube(cube, fl))) moves = fl;
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
