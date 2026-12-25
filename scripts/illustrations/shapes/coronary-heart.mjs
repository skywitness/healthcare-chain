/**
 * A real heart (Human Reference Atlas, HuBMAP, CC BY 4.0) with its coronary arteries laid on the surface: the chamber walls are
 * turned into one distance field, softened, and the arteries, veins and the fat around them follow that surface.
 * Units: millimetres, x = the body's left, y up, z to the front.   node scripts/illustrations/shapes/coronary-heart.mjs
 * → research/evidence/anatomy/shapes/coronary-heart.glb (used by artery-plaque)
 */
import { NodeIO } from '@gltf-transform/core';
import { fbm, join, noise, smin, surface, tube, write } from './sculpt.mjs';
import { keep, seeded, step01 } from './tissue-kit.mjs';

const doc = await new NodeIO().read('research/evidence/anatomy/hra/3d-vh-m-heart.glb'), S = 0.9; // grid cell, mm
const LO = [-52, 414, -24], HI = [92, 545, 100], n = [0, 1, 2].map((i) => Math.ceil((HI[i] - LO[i]) / S) + 1), [A, B, C] = n;
const mul = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]].map((v) => v * 1000);
/** triangles of the nodes whose name matches */
const tris = (re) => doc.getRoot().listNodes().filter((q) => q.getMesh() && re.test(q.getName())).flatMap((q) => q.getMesh().listPrimitives().flatMap((p) => { const a = p.getAttribute('POSITION'), I = p.getIndices().getArray(), v = [], V = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); V.push(mul(q.getWorldMatrix(), ...v)); } const T = []; for (let i = 0; i < I.length; i += 3) T.push([V[I[i]], V[I[i + 1]], V[I[i + 2]]]); return T; }));
/** signed distance grid: the wall is splatted, everything the outside cannot reach counts as inside */
function field(T, close = 1.4) {
  const D = new Float32Array(A * B * C).fill(9), at = (i, j, k) => i + A * (j + B * k);
  for (const [a, b, c] of T) { const e = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])), m = Math.max(1, Math.ceil(e / (S * 0.6)));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const p = [0, 1, 2].map((q) => (a[q] + ((b[q] - a[q]) * u) / m + ((c[q] - a[q]) * v) / m - LO[q]) / S), g = p.map(Math.round); for (let k = g[2] - 2; k <= g[2] + 2; k++) for (let j = g[1] - 2; j <= g[1] + 2; j++) for (let i = g[0] - 2; i <= g[0] + 2; i++) { if (i < 0 || j < 0 || k < 0 || i >= A || j >= B || k >= C) continue; const d = Math.hypot(i - p[0], j - p[1], k - p[2]) * S, o = at(i, j, k); if (d < D[o]) D[o] = d; } } }
  const out = new Uint8Array(D.length), Q = [0]; out[0] = 1; while (Q.length) { const o = Q.pop(), i = o % A, j = Math.floor(o / A) % B, k = Math.floor(o / A / B); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const p = i + x, q = j + y, r = k + z; if (p < 0 || q < 0 || r < 0 || p >= A || q >= B || r >= C) continue; const w = at(p, q, r); if (!out[w] && D[w] > close) { out[w] = 1; Q.push(w); } } }
  // distance to the outside region, by a few sweeps of a chamfer transform
  const E = new Float32Array(D.length); for (let i = 0; i < E.length; i++) E[i] = out[i] ? 0 : 1e3; const F = new Float32Array(D.length); for (let i = 0; i < F.length; i++) F[i] = out[i] ? 1e3 : 0;
  const N1 = []; for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (z < 0 || y < 0 || (y === 0 && x < 0)) N1.push([x, y, z, Math.hypot(x, y, z) * S]);
  for (const G of [E, F]) for (const s of [1, -1]) for (let kk = 0; kk < C; kk++) for (let jj = 0; jj < B; jj++) for (let ii = 0; ii < A; ii++) { const i = s > 0 ? ii : A - 1 - ii, j = s > 0 ? jj : B - 1 - jj, k = s > 0 ? kk : C - 1 - kk, o = at(i, j, k); let v = G[o]; for (const [x, y, z, d] of N1) { const p = i + s * x, q = j + s * y, r = k + s * z; if (p < 0 || q < 0 || r < 0 || p >= A || q >= B || r >= C) continue; const w = G[at(p, q, r)] + d; if (w < v) v = w; } G[o] = v; }
  let R = new Float32Array(D.length); for (let i = 0; i < R.length; i++) R[i] = out[i] ? Math.min(F[i], 14) + close - S / 2 : -Math.min(E[i], 14) + close + S / 2;
  // soften: three box blurs along each axis
  for (let pass = 0; pass < 2; pass++) for (const [st, len] of [[1, A], [A, B], [A * B, C]]) { const W = new Float32Array(R.length); for (let o = 0; o < R.length; o++) { const c = st === 1 ? o % A : st === A ? Math.floor(o / A) % B : Math.floor(o / A / B); W[o] = (R[c > 0 ? o - st : o] + 2 * R[o] + R[c < len - 1 ? o + st : o]) / 4; } R = W; }
  return (x, y, z) => { const p = [(x - LO[0]) / S, (y - LO[1]) / S, (z - LO[2]) / S]; if (p[0] < 0 || p[1] < 0 || p[2] < 0 || p[0] >= A - 1 || p[1] >= B - 1 || p[2] >= C - 1) return 12; const i = Math.floor(p[0]), j = Math.floor(p[1]), k = Math.floor(p[2]), u = p[0] - i, v = p[1] - j, w = p[2] - k; const g = (a, b, c) => R[at(i + a, j + b, k + c)]; const l = (a, b, t) => a + (b - a) * t; return l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v), l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), w); };
}
export const RV = field(tris(/right_ventricle/)), LV = field(tris(/left_ventricle|septum/)), RA = field(tris(/right_cardiac_atrium/)), LA = field(tris(/left_cardiac_atrium/));
export const V = (x, y, z) => smin(RV(x, y, z), LV(x, y, z), 9), AT = (x, y, z) => smin(RA(x, y, z), LA(x, y, z), 4);
if (process.argv[1].endsWith('coronary-heart.mjs')) {
  const parts = {}, box = [[-50, 416, -22], [90, 543, 98]];
  parts.rv = surface(RV, ...box, 1.4); parts.lv = surface(LV, ...box, 1.4); parts.v = surface(V, ...box, 1.4); parts.ra = surface(RA, ...box, 1.4); parts.la = surface(LA, ...box, 1.4);
  await write('coronary-heart', parts);
}
