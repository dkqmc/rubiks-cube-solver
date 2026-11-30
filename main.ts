// rubiks-cube-solver-01: a two-phase (Kociemba) solver.
//
// Every cube is solved twice over: once as it is, and once through its inverse (a solution of the inverse, reversed
// and inverted, solves the cube), with the second view bounded just under the first view's answer so it only reports
// something strictly shorter. Both candidates are replayed on the cubie model before either can be written, and a
// cheap fallback pass guarantees an answer even if both views come up empty.
//
// The work is counted in search nodes, never by the clock, so the two executions write the same bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFacelets, solveViews, solveAny, simplify, moveName, applyToCube, isSolved } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Node budget of each view, per instance. */
const VIEW_BUDGET = 36000000;

for (const id of readdirSync(I).sort()) {
  const cube = parseFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8'));
  let moves = null;
  if (cube !== null) {
    const best = solveViews(cube, VIEW_BUDGET, 2);
    if (best !== null && isSolved(applyToCube(cube, best))) moves = best;
    else {
      const floor = solveAny(cube);
      if (floor !== null) {
        const f = simplify(floor);
        if (isSolved(applyToCube(cube, f))) moves = f;
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
