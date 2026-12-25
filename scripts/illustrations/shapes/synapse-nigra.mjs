/**
 * Black substance (substantia nigra) of the midbrain, a slice about 0.35 mm wide: a healthy half with many dopamine cells full of dark pigment,
 * and the same place in Parkinson's disease with few of them, loose pigment, cleaning cells and a Lewy body. One stage of 640 × 600 units, camera 14° up,
 * 1 unit = about 0.55 micrometres. Shape and number of the cells are schematic; the share that is gone (about 7 of 10) follows the text.
 *   node scripts/illustrations/shapes/synapse-nigra.mjs   → research/evidence/anatomy/shapes/synapse-nigra.glb
 */
import { balls, branch, clock, fbm, flesh, noise, nucleus, place, seeded, sheet, smax, store, surface, tube } from './neuron-kit.mjs';
import { ball } from './tissue-kit.mjs';
import { stage } from './worldkit.mjs';
import { write } from './sculpt.mjs';
export const NW = 640, NH = 600; const K = stage(NW, NH, 14), at = K.at, { add, done } = store(), log = clock();
/** a pigmented cell, cut open: long body, thick arms, dark grains, a round pale nucleus */
function cell(x, y, z, s, lean, seed, { sick = false, lewy = false } = {}) {
  const h = seeded(seed * 131 + 7), c = at(x, y, z), A = 27 * s, B = 17.5 * s, ca = Math.cos(lean), sa = Math.sin(lean), S = [], loc = (X, Y, Z) => [(X - c[0]) * ca + (Y - c[1]) * sa, -(X - c[0]) * sa + (Y - c[1]) * ca, Z - c[2]];
  const n = sick ? 4 : 5; for (let i = 0; i < n; i++) { const a = lean + (i < 2 ? i * 3.1416 + 0.5 * (h() - 0.5) : (i % 2 ? 1 : -1) * (0.9 + 0.7 * h()) + (i > 3 ? 3.1416 : 0)), d = [Math.cos(a), Math.sin(a), (h() - 0.5) * 0.6], r0 = i < 2 ? A * 0.7 : B * 0.7; S.push([c.map((v, k) => v + d[k] * r0 * 0.4), c.map((v, k) => v + d[k] * (r0 + 11 * s)), 9 * s, 5.4 * s]); branch(S, h, c.map((v, k) => v + d[k] * (r0 + 11 * s)), d, { len: (sick ? 26 : 40) * s * (i < 2 ? 1.25 : 0.9), r: 5 * s, n: sick ? 1 : 2, fork: 0.5, bend: 0.5, shrink: 0.85, thin: 0.66, min: 1.05, pieces: 5 }); }
  const body = (X, Y, Z) => { const [a, b, w] = loc(X, Y, Z); return (Math.hypot(a / A, b / B, w / B) - 1) * B - 1.8 * noise(a * 0.09 + seed, b * 0.09, w * 0.09); }, front = (X, Y, Z) => Z - c[2] - 3 * s;
  add(sick ? 'body-sick' : 'body', flesh(S, { step: 1.15, k: 4, grain: 0.03, extra: body, box: [c.map((v) => v - A - 6), c.map((v) => v + A + 6)], cut: (X, Y, Z, d0) => { const w = body(X, Y, Z), d = Math.max(d0, sick ? 3 - X : X + 3); return w < 6 ? smax(smax(d, -(w + 3), 0.8), Math.min(front(X, Y, Z), w + 9 > 0 ? front(X, Y, Z) : 9), 0.6) : d; } }));
  add(sick ? 'plasm-sick' : 'plasm', surface((X, Y, Z) => Math.max(body(X, Y, Z) + 2.4, front(X, Y, Z) + 5 * s), c.map((v) => v - A - 4), c.map((v) => v + A + 4), 1.2));
  const nx = (lewy ? -10 : -3) * s, NP = [c[0] + nx * ca, c[1] + nx * sa, c[2] - 1.5 * s]; add('kernel', place(nucleus(8 * s, 7.4 * s, 7 * s, seed, 0.03, 4), NP)); add('kernel-dot', place(nucleus(1.9 * s, 1.9 * s, 1.7 * s, seed, 0, 3), [NP[0] + 2.4 * s, NP[1] - 1.8 * s, NP[2] + 5.9 * s]));
  const G = [], hole = lewy ? [c[0] + 11.5 * s * ca, c[1] + 11.5 * s * sa, 8.6 * s] : null; for (let i = 0; i < 9000 && G.length < (sick ? 90 : 230) * s; i++) { const a = (h() * 2 - 1) * (A - 4), b = (h() * 2 - 1) * (B - 4), X = c[0] + a * ca - b * sa, Y = c[1] + a * sa + b * ca, r = (1 + 1.1 * h()) * s; if ((a / (A - 4)) ** 2 + (b / (B - 4)) ** 2 > 1 || Math.hypot(X - NP[0], Y - NP[1]) < 9.6 * s || (hole && Math.hypot(X - hole[0], Y - hole[1]) < hole[2] + 1.5) || h() > 0.35 + 0.65 * Math.max(0, 0.5 + 1.2 * noise(X * 0.06 + seed, Y * 0.06, 3)) || G.some((o) => Math.hypot(o[0] - X, o[1] - Y) < (o[3] + r) * 0.82)) continue; G.push([X, Y, c[2] - 1.6 * s + 1.5 * h(), r]); } add('pigment', balls(G, 2));
  if (lewy) { const p = [hole[0], hole[1], c[2] - 1.5 * s]; add('lewy-halo', place(ball(() => 8.4 * s, 4), p)); add('lewy', place(nucleus(5.8 * s, 5.8 * s, 5.6 * s, 9, 0.02, 4), [p[0], p[1], p[2] + 4.6 * s])); }
}
// healthy half: x 0 … 316, sick half: 324 … 640
[[62, 92, 0, 1, 0.5, 1], [170, 60, -20, 0.92, -0.4, 2], [256, 116, -4, 1, 0.9, 3], [118, 178, 6, 1.08, -0.2, 4], [220, 214, -14, 1, 0.35, 5], [44, 262, -10, 0.96, 1.1, 6], [146, 290, 4, 1.04, 0.1, 7], [268, 312, 0, 1, -0.7, 8], [70, 372, 2, 1, -0.35, 9], [186, 392, -12, 0.98, 0.7, 10], [280, 432, 2, 1.02, 0.2, 11], [104, 470, -2, 1.05, 0.5, 12], [206, 500, 4, 1, -0.3, 13], [40, 556, -8, 0.95, -0.8, 14], [150, 572, -4, 0.98, 0.15, 15], [274, 560, -12, 0.95, 0.9, 16]].forEach(([x, y, z, s, a, q]) => cell(x, y, z, s, a, q)); log('healthy');
[[404, 118, 0, 0.98, 0.5, 21], [548, 208, 2, 1.12, -0.25, 22, { lewy: true }], [420, 352, -2, 0.92, 0.9, 23], [574, 420, -6, 0.94, 0.3, 24], [462, 536, 0, 0.98, -0.4, 25]].forEach(([x, y, z, s, a, q, o]) => cell(x, y, z, s, a, q, { sick: true, ...o })); log('sick');
{ // loose pigment where cells have died, each heap with a cleaning cell
  const h = seeded(5); for (const [x, y, n] of [[486, 74, 40], [600, 110, 26], [372, 224, 44], [470, 262, 30], [512, 330, 40], [364, 452, 30], [520, 468, 26], [606, 540, 38], [390, 560, 22], [612, 300, 24]]) { const c = at(x, y, 0), G = []; for (let i = 0; i < n * 30 && G.length < n; i++) { const a = h() * 6.283, r = 17 * Math.sqrt(h()) * (0.6 + 0.6 * h()), p = [c[0] + r * Math.cos(a) * 1.25, c[1] + r * Math.sin(a), 1 + 4 * h(), 0.9 + 0.9 * h()]; if (G.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 2)) G.push(p); } add('loose', balls(G, 2)); }
  for (const [x, y, sd] of [[500, 92, 1], [356, 240, 2], [528, 346, 3], [590, 526, 4], [374, 468, 5]]) { const c = at(x, y, -6), S = [], q = seeded(sd * 57); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.6 * q(); branch(S, q, c, [Math.cos(a), Math.sin(a), 0.3 * (q() - 0.3)], { len: 15 + 7 * q(), r: 2.6, n: 2, fork: 0.8, bend: 0.9, shrink: 0.75, thin: 0.7, min: 0.8, pieces: 3 }); } add('cleaner', flesh(S, { step: 1.05, k: 2.2, extra: (X, Y, Z) => Math.hypot((X - c[0]) * 0.75, Y - c[1], Z - c[2]) - 6, box: [c.map((v) => v - 11), c.map((v) => v + 11)] })); }
}
{ // felt of thin cables, small round cells, thin vessels
  const h = seeded(66); for (let i = 0; i < 560; i++) { let w = h() * 6.283, q = at(-70 + 780 * h(), -70 + 740 * h(), -92 - 30 * h()); const r = 0.7 + 1.3 * h() ** 2, P = [[...q, r]]; for (let k = 0; k < 8; k++) { w += (h() - 0.5) * 0.9; q = [q[0] + 18 * Math.cos(w), q[1] + 18 * Math.sin(w), q[2] + 3 * (h() - 0.5)]; P.push([...q, r * (k % 3 === 1 ? 1.6 : 1)]); } add(`felt-${i % 3}`, tube(P, 6, 5)); }
  for (let i = 0; i < 64; i++) { const p = at(640 * h(), 600 * h(), -70 - 14 * h()); add('small', place(nucleus(5.4 + 1.5 * h(), 5, 4.6, i, 0.03, 3), p)); }
  const v = (L) => add('vessel', tube(L.map(([x, y, r]) => [...at(x, y, -62), r]), 18, 10)); v([[-20, 330, 7], [90, 326, 7], [180, 346, 6.5], [250, 372, 6], [330, 392, 6], [440, 420, 6.4], [520, 396, 6.4], [660, 366, 7]]); v([[250, 372, 5], [236, 300, 4.6], [252, 230, 4.4], [214, 150, 4.6], [226, 60, 5], [212, -20, 5]]); v([[440, 420, 5], [452, 480, 4.6], [430, 560, 4.6], [440, 630, 5]]);
  add('ground', sheet((x, y) => [x, y, -140 + 6 * fbm(x * 0.008, y * 0.009, 2, 2)], null, [-460, 460], [-430, 430], 10));
}
await write('synapse-nigra', done()); log('written');
