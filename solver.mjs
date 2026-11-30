// A two-phase Rubik's Cube solver (Kociemba) for rubiks-cube-solver-01.
// Corners URF,UFL,ULB,UBR,DFR,DLF,DBL,DRB; edges UR,UF,UL,UB,DR,DF,DL,DB,FR,FL,BL,BR.
// Move number m = face*3 + power, power 0 = 90 clockwise (face order U,R,F,D,L,B).

const CM = [
  [3, 0, 1, 2, 4, 5, 6, 7],
  [4, 1, 2, 0, 7, 5, 6, 3],
  [1, 5, 2, 3, 0, 4, 6, 7],
  [0, 1, 2, 3, 5, 6, 7, 4],
  [0, 2, 6, 3, 4, 1, 5, 7],
  [0, 1, 3, 7, 4, 5, 2, 6],
];
const CO = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 1, 1, 0, 0, 2],
  [1, 2, 0, 0, 2, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 0, 0, 2, 1, 0],
  [0, 0, 1, 2, 0, 0, 2, 1],
];
const EM = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
];
const EO = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

const MOVES = [];
for (let f = 0; f < 6; f++) {
  for (let p = 0; p < 3; p++) {
    let cp = [0, 1, 2, 3, 4, 5, 6, 7], co = [0, 0, 0, 0, 0, 0, 0, 0];
    let ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k <= p; k++) {
      const ncp = new Array(8), nco = new Array(8), nep = new Array(12), neo = new Array(12);
      for (let i = 0; i < 8; i++) { const s = CM[f][i]; ncp[i] = cp[s]; nco[i] = (co[s] + CO[f][i]) % 3; }
      for (let i = 0; i < 12; i++) { const s = EM[f][i]; nep[i] = ep[s]; neo[i] = (eo[s] + EO[f][i]) & 1; }
      cp = ncp; co = nco; ep = nep; eo = neo;
    }
    MOVES.push({ cp: Int8Array.from(cp), co: Int8Array.from(co), ep: Int8Array.from(ep), eo: Int8Array.from(eo) });
  }
}
const INV = new Uint8Array([2, 1, 0, 5, 4, 3, 8, 7, 6, 11, 10, 9, 14, 13, 12, 17, 16, 15]);

const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_PERM = 40320, N_SP = 24;
// The slice coordinate is 494 - rank, so the solved slice (edges FR, FL, BL, BR in positions 8..11) is 0 and the
// pruning tables can be built by a breadth-first walk from index 0.
const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];

function Cnk(n, k) {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) { s *= i; s /= j; }
  return s;
}
const twistOf = (co) => { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + co[i]; return t; };
function twistSet(t, co) { let s = 0; for (let i = 6; i >= 0; i--) { co[i] = t % 3; s += co[i]; t = (t / 3) | 0; } co[7] = (3 - (s % 3)) % 3; }
const flipOf = (eo) => { let t = 0; for (let i = 0; i < 11; i++) t = t * 2 + eo[i]; return t; };
function flipSet(t, eo) { let s = 0; for (let i = 10; i >= 0; i--) { eo[i] = t & 1; s += eo[i]; t >>= 1; } eo[11] = s & 1; }

const SLICE_POS = new Int32Array(N_SLICE * 4);
for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) for (let d = c + 1; d < 12; d++) {
  const r = Cnk(a, 1) + Cnk(b, 2) + Cnk(c, 3) + Cnk(d, 4);
  SLICE_POS[r * 4] = a; SLICE_POS[r * 4 + 1] = b; SLICE_POS[r * 4 + 2] = c; SLICE_POS[r * 4 + 3] = d;
}
function sliceOf(ep) { let a = 0, x = 0; for (let j = 0; j < 12; j++) if (ep[j] >= 8) { a += Cnk(j, x + 1); x++; } return 494 - a; }

function permRank(p, n) {
  let r = 0;
  for (let i = 0; i < n; i++) { let c = 0; const v = p[i]; for (let j = i + 1; j < n; j++) if (p[j] < v) c++; r = r * (n - i) + c; }
  return r;
}
function permUnrank(r, n, out) {
  const avail = new Array(n);
  for (let i = 0; i < n; i++) avail[i] = i;
  const dig = new Array(n);
  let rem = r;
  for (let i = n - 1; i >= 0; i--) { const f = FACT[i]; dig[i] = (rem / f) | 0; rem -= dig[i] * f; }
  for (let i = 0; i < n; i++) out[i] = avail.splice(dig[n - 1 - i], 1)[0];
  return out;
}

let twistMove, flipMove, sliceMove, cpMove, epMove, spMove, prTS, prFS, prCS, prES, ready = false;
const M10 = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16];

function build() {
  if (ready) return;
  twistMove = new Uint16Array(N_TWIST * 18);
  flipMove = new Uint16Array(N_FLIP * 18);
  sliceMove = new Uint16Array(N_SLICE * 18);
  cpMove = new Uint16Array(N_PERM * 18);
  epMove = new Uint16Array(N_PERM * 18);
  spMove = new Uint8Array(N_SP * 18);
  const co = new Array(8), eo = new Array(12), arr = new Array(12), p8 = new Array(8);

  for (let t = 0; t < N_TWIST; t++) {
    twistSet(t, co);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m], n = new Array(8);
      for (let i = 0; i < 8; i++) n[i] = (co[mv.cp[i]] + mv.co[i]) % 3;
      twistMove[t * 18 + m] = twistOf(n);
    }
  }
  for (let t = 0; t < N_FLIP; t++) {
    flipSet(t, eo);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m], n = new Array(12);
      for (let i = 0; i < 12; i++) n[i] = (eo[mv.ep[i]] + mv.eo[i]) & 1;
      flipMove[t * 18 + m] = flipOf(n);
    }
  }
  for (let s = 0; s < N_SLICE; s++) {
    arr.fill(0);
    const sr = (494 - s) * 4;
    arr[SLICE_POS[sr]] = 1; arr[SLICE_POS[sr + 1]] = 1; arr[SLICE_POS[sr + 2]] = 1; arr[SLICE_POS[sr + 3]] = 1;
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m], n = new Array(12);
      for (let i = 0; i < 12; i++) n[i] = arr[mv.ep[i]];
      let a = 0, x = 0;
      for (let j = 0; j < 12; j++) if (n[j] === 1) { a += Cnk(j, x + 1); x++; }
      sliceMove[s * 18 + m] = 494 - a;
    }
  }
  for (let r = 0; r < N_PERM; r++) {
    permUnrank(r, 8, p8);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m], n = new Array(8);
      for (let i = 0; i < 8; i++) n[i] = p8[mv.cp[i]];
      cpMove[r * 18 + m] = permRank(n, 8);
    }
  }
  const full = new Array(12);
  for (let r = 0; r < N_PERM; r++) {
    permUnrank(r, 8, p8);
    for (let i = 0; i < 8; i++) full[i] = p8[i];
    for (let i = 8; i < 12; i++) full[i] = i;
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m], n = new Array(12);
      for (let i = 0; i < 12; i++) n[i] = full[mv.ep[i]];
      let ok = true;
      for (let i = 0; i < 8; i++) if (n[i] >= 8) { ok = false; break; }
      let rr = 0;
      if (ok) { const sub = n.slice(0, 8); rr = permRank(sub, 8); }
      epMove[r * 18 + m] = ok ? rr : 65535;
    }
  }
  for (let r = 0; r < N_SP; r++) {
    const p4 = permUnrank(r, 4, new Array(4));
    for (let i = 0; i < 8; i++) full[i] = i;
    for (let i = 0; i < 4; i++) full[8 + i] = 8 + p4[i];
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m], n = new Array(12);
      for (let i = 0; i < 12; i++) n[i] = full[mv.ep[i]];
      let ok = true;
      for (let i = 8; i < 12; i++) if (n[i] < 8) { ok = false; break; }
      spMove[r * 18 + m] = ok ? permRank([n[8] - 8, n[9] - 8, n[10] - 8, n[11] - 8], 4) : 255;
    }
  }
  prTS = buildPrun(N_TWIST, N_SLICE, twistMove, sliceMove, 18);
  prFS = buildPrun(N_FLIP, N_SLICE, flipMove, sliceMove, 18);
  prCS = buildPrun(N_PERM, N_SP, cpMove, spMove, 10);
  prES = buildPrun(N_PERM, N_SP, epMove, spMove, 10);
  ready = true;
}

const MFACE = new Int8Array(18);
for (let m = 0; m < 18; m++) MFACE[m] = (m / 3) | 0;
const ALLOW = [], ALLOWN = new Int8Array(7);
for (let last = -1; last < 6; last++) {
  const a = new Int8Array(18).fill(-1);
  let n = 0;
  for (let f = 0; f < 6; f++) { if (f === last || f === last - 3) continue; for (let p = 0; p < 3; p++) a[n++] = f * 3 + p; }
  ALLOW.push(a); ALLOWN[last + 1] = n;
}
const ALLOW10 = [], ALLOWN10 = new Int8Array(7);
for (let last = -1; last < 6; last++) {
  const a = new Int8Array(12).fill(-1);
  let n = 0;
  for (let k = 0; k < 10; k++) { const m = M10[k], f = (m / 3) | 0; if (f === last || f === last - 3) continue; a[n++] = m; }
  ALLOW10.push(a); ALLOWN10[last + 1] = n;
}

const ALL18 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
function buildPrun(nA, nB, aMove, bMove, nMove) {
  const size = nA * nB;
  const pr = new Uint8Array(size).fill(15);
  pr[0] = 0;
  let cur = new Int32Array(size), nxt = new Int32Array(size), curLen = 1, depth = 0;
  cur[0] = 0;
  const ml = nMove === 10 ? M10 : ALL18;
  while (curLen > 0 && depth < 14) {
    depth++;
    let nxtLen = 0;
    for (let i = 0; i < curLen; i++) {
      const idx = cur[i], a = (idx / nB) | 0, b = idx - a * nB;
      const ab = a * 18, bb = b * 18;
      for (let k = 0; k < ml.length; k++) {
        const m = ml[k];
        const ni = aMove[ab + m] * nB + bMove[bb + m];
        if (pr[ni] === 15) { pr[ni] = depth; nxt[nxtLen++] = ni; }
      }
    }
    const t = cur; cur = nxt; nxt = t; curLen = nxtLen;
  }
  return pr;
}

// ---------------------------------------------------------------- search
// Phase 1 walks a stack of cube states (one buffer per depth, written forward, never undone), so a node costs eight
// typed-array writes and no allocation.
const SCP = [], SCO = [], SEP = [], SEO = [];
for (let d = 0; d <= 48; d++) { SCP.push(new Int8Array(8)); SCO.push(new Int8Array(8)); SEP.push(new Int8Array(12)); SEO.push(new Int8Array(12)); }

const path1 = new Int8Array(16);
const path2 = new Int8Array(24);
let nodes = 0, sliceUsed = 0, sliceCap = 0, globalCap = 0, aborted = false, nP1 = 0, nP2 = 0, nLeaf = 0;
let rootT = 0, rootF = 0, rootS = 0;
let bestPath = null;
let bestLen = 99;
let p2Used = 0;

function outOfBudget() {
  if (sliceUsed >= sliceCap || nodes >= globalCap) { aborted = true; return true; }
  return false;
}

/** Phase 2 from G1 coordinates: a solution of at most hi moves (deepest last), in path2; returns its depth or -1. */
function p2dfs(a, b, c, d, last) {
  if (sliceUsed >= sliceCap) { aborted = true; return false; }
  if (nodes >= globalCap) { aborted = true; return false; }
  sliceUsed++; nodes++; nP2++;
  const a24 = (a << 4) + (a << 3), b24 = (b << 4) + (b << 3);
  const hc = prCS[a24 + c], he = prES[b24 + c];
  if ((hc > he ? hc : he) > d) return false;
  if (d === 0) return a === 0 && b === 0 && c === 0;
  const ab = a * 18, bb = b * 18, cb = c * 18;
  const al = ALLOW10[last + 1], an = ALLOWN10[last + 1];
  for (let k = 0; k < an; k++) {
    const m = al[k];
    const na = cpMove[ab + m], nb = epMove[bb + m], nc = spMove[cb + m];
    path2[p2Used++] = m;
    if (p2dfs(na, nb, nc, d - 1, MFACE[m])) return true;
    p2Used--;
    if (aborted) return false;
  }
  return false;
}
function phase2(cpV, epV, spV, lo, hi) {
  for (let d = lo; d <= hi; d++) {
    p2Used = 0;
    if (p2dfs(cpV, epV, spV, d, -1)) return d;
    if (aborted) return -1;
  }
  return -1;
}
function atG1(depth) {
  nLeaf++;
  for (let d = 0; d < depth; d++) step(d, path1[d]);
  const cp = SCP[depth], ep = SEP[depth];
  const cpV = permRank(cp, 8);
  const epV = permRank([ep[0], ep[1], ep[2], ep[3], ep[4], ep[5], ep[6], ep[7]], 8);
  const spV = permRank([ep[8] - 8, ep[9] - 8, ep[10] - 8, ep[11] - 8], 4);
  const hc = prCS[cpV * 24 + spV], he = prES[epV * 24 + spV];
  const lo = hc > he ? hc : he;
  const hi = Math.min(18, bestLen - 1 - depth);
  if (lo > hi) return;
  const d2 = phase2(cpV, epV, spV, lo, hi);
  if (d2 < 0) return;
  bestLen = depth + d2;
  bestPath = Array.from(path1.subarray(0, depth)).concat(Array.from(path2.slice(0, d2)));
}

function step(depth, m) {
  const mv = MOVES[m];
  const c0 = SCP[depth], e0 = SEP[depth];
  const c1 = SCP[depth + 1], e1 = SEP[depth + 1];
  const mcp = mv.cp, mep = mv.ep;
  for (let i = 0; i < 8; i++) c1[i] = c0[mcp[i]];
  for (let i = 0; i < 12; i++) e1[i] = e0[mep[i]];
}
function p1(tw, fl, sl, depth, togo, last) {
  if (nodes >= globalCap) { aborted = true; return; }
  nodes++; nP1++;
  if (togo === 0) {
    if (tw === 0 && fl === 0 && sl === 0) atG1(depth);
    return;
  }
  if (depth + 1 >= bestLen) return;
  const ht = prTS[tw * 495 + sl], hf = prFS[fl * 495 + sl];
  if ((ht > hf ? ht : hf) > togo) return;
  const ab = tw * 18, bb = fl * 18, cb = sl * 18;
  const al = ALLOW[last + 1], an = ALLOWN[last + 1];
  for (let k = 0; k < an; k++) {
    const m = al[k];
    path1[depth] = m;
    p1(twistMove[ab + m], flipMove[bb + m], sliceMove[cb + m], depth + 1, togo - 1, MFACE[m]);
    if (aborted) return;
  }
}
/**
 * Kociemba's improve loop: walk the phase-1 tree once per depth, and every G1 leaf is closed with a phase-2 search
 * bounded by (best so far - 1), so each solution found is strictly shorter than the last. Node-budgeted, never timed.
 */
export function searchOne(cube, budget, maxD1, bound) {
  build();
  SCP[0].set(cube.cp); SCO[0].set(cube.co); SEP[0].set(cube.ep); SEO[0].set(cube.eo);
  rootT = twistOf(cube.co); rootF = flipOf(cube.eo); rootS = sliceOf(cube.ep);
  nodes = 0; nP1 = 0; nP2 = 0; nLeaf = 0; aborted = false; bestPath = null; bestLen = (bound === undefined ? 99 : bound + 1);
  globalCap = budget === undefined ? 3000000 : budget;
  sliceCap = 1e15;
  const D1 = maxD1 === undefined ? 13 : maxD1;
  const h0 = Math.max(prTS[rootT * 495 + rootS], prFS[rootF * 495 + rootS]);
  for (let d1 = Math.max(2, h0); d1 <= D1; d1++) {
    if (d1 + 1 >= bestLen) break;
    p1(rootT, rootF, rootS, 0, d1, -1);
    if (aborted) break;
  }
  return bestPath;
}

/** A guaranteed answer: a small budget first, then a greedy walk to G1 closed by phase 2, which always terminates. */
export function solveAny(cube) {
  const quick = searchOne(cube, 400000, 12);
  if (quick !== null) return quick;
  build();
  SCP[0].set(cube.cp); SCO[0].set(cube.co); SEP[0].set(cube.ep); SEO[0].set(cube.eo);
  rootT = twistOf(cube.co); rootF = flipOf(cube.eo); rootS = sliceOf(cube.ep);
  nodes = 0; aborted = false; sliceUsed = 0; globalCap = 1e15;
  const walk = [];
  let tw = rootT, fl = rootF, sl = rootS, depth = 0, last = -1, guard = 0;
  while (!(tw === 0 && fl === 0 && sl === 0) && guard++ < 40) {
    let bestM = -1, bestH = 99;
    for (let f = 0; f < 6; f++) {
      if (f === last || f === last - 3) continue;
      for (let pp = 0; pp < 3; pp++) {
        const m = f * 3 + pp;
        const nsl = sliceMove[sl * 18 + m];
        const h = Math.max(prTS[twistMove[tw * 18 + m] * 495 + nsl], prFS[flipMove[fl * 18 + m] * 495 + nsl]);
        if (h < bestH) { bestH = h; bestM = m; }
      }
    }
    if (bestM < 0) return null;
    walk.push(bestM); step(depth, bestM);
    tw = twistMove[tw * 18 + bestM]; fl = flipMove[fl * 18 + bestM]; sl = sliceMove[sl * 18 + bestM];
    depth++; last = (bestM / 3) | 0;
  }
  if (!(tw === 0 && fl === 0 && sl === 0)) return null;
  const cp = SCP[depth], ep = SEP[depth];
  const cpV = permRank(cp, 8);
  const epV = permRank([ep[0], ep[1], ep[2], ep[3], ep[4], ep[5], ep[6], ep[7]], 8);
  const spV = permRank([ep[8] - 8, ep[9] - 8, ep[10] - 8, ep[11] - 8], 4);
  const lo = Math.max(prCS[cpV * 24 + spV], prES[epV * 24 + spV]);
  for (let d2 = lo; d2 <= 18; d2++) {
    if (phase2(cpV, epV, spV, d2, d2) >= 0) return walk.concat(Array.from(path2.slice(0, d2)));
  }
  return null;
}

export function simplify(moves) {
  const out = [];
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i], f = (m / 3) | 0, pwr = m % 3;
    if (out.length && (((out[out.length - 1] / 3) | 0) === f)) {
      const lp = out.pop() % 3;
      const q = (lp + pwr + 2) % 4;
      if (q !== 0) out.push(f * 3 + (q - 1));
    } else out.push(m);
  }
  return out;
}

// ---------------------------------------------------------------- facelets
export const FACES = 'URFDLB';
const CORNER_FACELET = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export function parseFacelets(s) {
  if (typeof s !== 'string') return null;
  s = s.trim();
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const cp = new Int8Array(8), co = new Int8Array(8), ep = new Int8Array(12), eo = new Int8Array(12);
  const seenC = new Set();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const c1 = s[CORNER_FACELET[i][(ori + 1) % 3]], c2 = s[CORNER_FACELET[i][(ori + 2) % 3]], col = s[CORNER_FACELET[i][ori]];
    const j = CORNER_COLOR.findIndex((cc) => cc[0] === col && cc[1] === c1 && cc[2] === c2);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j); cp[i] = j; co[i] = ori;
  }
  const seenE = new Set();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]], b = s[EDGE_FACELET[i][1]];
    let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b), o = 0;
    if (j < 0) { j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a); o = 1; }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j); ep[i] = j; eo[i] = o;
  }
  return { cp, co, ep, eo };
}

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

/** Applies a move list to a facelet string through cubies (used by self-checks). */
export function applyToCube(cube, moves) {
  const c = { cp: Array.from(cube.cp), co: Array.from(cube.co), ep: Array.from(cube.ep), eo: Array.from(cube.eo) };
  for (const m of moves) {
    const mv = MOVES[m];
    const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 8; i++) { const s = mv.cp[i]; cp[i] = c.cp[s]; co[i] = (c.co[s] + mv.co[i]) % 3; }
    for (let i = 0; i < 12; i++) { const s = mv.ep[i]; ep[i] = c.ep[s]; eo[i] = (c.eo[s] + mv.eo[i]) & 1; }
    c.cp = cp; c.co = co; c.ep = ep; c.eo = eo;
  }
  return c;
}
export const isSolved = (c) => {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
};
// ---------------------------------------------------------------- inverse view
/** The inverse cube: the cube whose solution, reversed and inverted, solves this one. */
export function invertCube(cube) {
  const cp = new Int8Array(8), co = new Int8Array(8), ep = new Int8Array(12), eo = new Int8Array(12);
  for (let i = 0; i < 8; i++) { cp[cube.cp[i]] = i; co[cube.cp[i]] = (3 - cube.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[cube.ep[i]] = i; eo[cube.ep[i]] = cube.eo[i]; }
  return { cp, co, ep, eo };
}

/** A solution of the inverse cube, as a solution of the cube: reversed, each move inverted. */
export function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) out[moves.length - 1 - i] = INV[moves[i]];
  return out;
}

/** The facelet string of a cubie state, in the convention cube.txt uses. */
export function faceletString(cube) {
  const out = new Array(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + cube.co[i]) % 3]] = CORNER_COLOR[cube.cp[i]][n];
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + cube.eo[i]) % 2]] = EDGE_COLOR[cube.ep[i]][n];
  return out.join('');
}

/**
 * Two views of one cube: the cube itself and its inverse (a solution of the inverse, reversed and inverted, solves the
 * cube). The first view sets a floor; the second is bounded just under that floor, so it searches for something
 * strictly shorter. Every candidate is replayed on the cube, so a view only ever contributes a real solution.
 */
export function solveViews(cube, budget, views) {
  let best = null;
  const n = Math.max(1, Math.min(views | 0, 2));
  const share = budget;
  for (let v = 0; v < n; v++) {
    const target = v === 0 ? cube : invertCube(cube);
    const bound = best === null ? 99 : best.length - 1;
    const raw = searchOne(target, share, 13, bound);
    if (raw === null) continue;
    const sol = simplify(v === 0 ? raw : invertMoves(raw));
    if (!isSolved(applyToCube(cube, sol))) continue;
    if (best === null || sol.length < best.length) best = sol;
  }
  return best;
}

export function initTables() { build(); }
export const stats = () => ({ nodes, nP1, nP2, nLeaf });
export const setBudgetClean = () => { };