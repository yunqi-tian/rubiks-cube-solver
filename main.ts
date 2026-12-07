// A Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206:
// Herbert Kociemba's two-phase algorithm (cube.mjs / twophase.mjs, derived
// from cubejs 1.3.2, MIT, see NOTICE), driven with a deep, fixed node budget
// instead of the house baseline's first solution of at most 22 moves.
//
// The search counts nodes, never the clock, so two executions of this program
// on the same set write the same bytes. Every solution is checked against the
// scrambled cube before it is written; a cube the deep search somehow misses
// falls back to the baseline's first-solution search, and then to an empty
// answer, so every instance is always answered in the stated format.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fixed work per cube: 20M search nodes, solutions of at most 21 moves.
// (Practice set: mean 19.7 moves, ~11 s for the whole set on this machine,
// against the house baseline's 22-move first solutions at 585,405 points.)
const NODES_PER_CUBE = 20_000_000;
const MAX_LENGTH = 21;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_CUBE });
  if (moves === null || !cube.clone().apply(moves).isSolved()) {
    // Fallback: the house baseline's first-solution search (at most 22 moves).
    ({ moves } = solve(cube, { maxLength: 22, first: true, nodes: 50_000_000 }));
  }
  mkdirSync(join(O, id), { recursive: true });
  const text = moves !== null && cube.clone().apply(moves).isSolved()
    ? moves.map(moveName).join(' ') + '\n'
    : '\n';
  writeFileSync(join(O, id, 'solution.txt'), text);
}
