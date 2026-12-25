// DNA that bends: a double helix along a curve → research/evidence/anatomy/shapes/helix-curve.glb
//   node scripts/illustrations/shapes/helix-curve.mjs
// Turn and rise per base pair are those of real B-DNA (about 10 pairs a turn); the bend is drawn, as DNA in a cell is never a straight rod.
import { join, seeded, tube, write } from './sculpt.mjs';
const PAIRS = ['a', 't', 'c', 'g'];
/** path(t) for t in 0…1 gives [x, y, z] in units of 1/3.4 nm × 10; n = number of base pairs */
function helix(path, n, seed, w = 1.9) {
  const R = 10, turn = (36 * Math.PI) / 180, gap = 2.45, r = seeded(seed), f = 1e-3;
  // equal steps along the curve
  const M = 2000, len = [0]; for (let i = 1; i <= M; i++) { const a = path((i - 1) / M), b = path(i / M); len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const at = (s) => { const L = s * len[M]; let i = 1; while (i < M && len[i] < L) i++; return (i - 1 + (L - len[i - 1]) / (len[i] - len[i - 1])) / M; };
  const frame = (s) => { const t = at(s), c = path(t), a = path(Math.max(0, t - f)), b = path(Math.min(1, t + f)); let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T); T = T.map((x) => x / l); const h = Math.hypot(T[0], T[1]) || 1, N = [-T[1] / h, T[0] / h, 0], B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]]; return { c, N, B }; };
  const on = (k, off, rad = R) => { const { c, N, B } = frame(k / (n - 1)), a = k * turn + off; return [0, 1, 2].map((q) => c[q] + rad * (Math.cos(a) * N[q] + Math.sin(a) * B[q])); };
  const bb = (off) => tube(Array.from({ length: n }, (_, k) => [...on(k, off), w]), 14, 5), p = { a: [], t: [], c: [], g: [] };
  for (let k = 0; k < n; k++) { const a = on(k, 0), b = on(k, gap), m = a.map((v, q) => (v + b[q]) / 2), i = Math.floor(r() * 4); p[PAIRS[i]].push(tube([[...a, w * 0.66], [...m, w * 0.66]], 8, 2)); p[PAIRS[i ^ 1]].push(tube([[...m, w * 0.66], [...b, w * 0.66]], 8, 2)); }
  return { a: bb(0), b: bb(gap), ...Object.fromEntries(PAIRS.map((q) => [`base-${q}`, join(...p[q])])) };
}
const out = {}, add = (name, h) => { for (const [k, m] of Object.entries(h)) out[`${name}-${k}`] = m; };
// a long, lazy wave for page headers
add('wave', helix((t) => [(t - 0.5) * 230, 17 * Math.sin(t * Math.PI * 2.15 + 0.35) + 7 * Math.sin(t * Math.PI * 4.6), 14 * Math.sin(t * Math.PI * 1.7)], 72, 4));
// an S that fills a round frame
add('bend', helix((t) => { const u = (t - 0.5) * 2; return [27 * Math.sin(u * 2.75), 40 * u, 8 * Math.cos(u * 2.4)]; }, 39, 11, 2.5));
await write('helix-curve', out);
