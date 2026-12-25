/**
 * Kit for the neuron-synapse scene: branching cells made of thousands of tapered segments, meshed only where there is something
 * (sparse blocks), on one stage of 1200 × 675 drawing units with the camera 14° up.
 */
import { capsule, directions, fbm, noise, place, seeded, smax, smin, surface, tube } from './sculpt.mjs';
import { ball, clamp, nucleus, sheet, step01 } from './tissue-kit.mjs';
import { along, balls, merge, stage } from './worldkit.mjs';
export const W = 1200, H = 675, EL = 14, K = stage(W, H, EL), at = K.at;
export const curve = (L) => L.map(([x, y, z = 0]) => at(x, y, z));
export const store = () => { const out = {}; return { out, add: (n, ...m) => { (out[n] ??= []).push(...m.flat(9)); }, done: () => Object.fromEntries(Object.entries(out).map(([k, v]) => [k, merge(v)])) }; };
export const clock = () => { const t = Date.now(); return (s) => console.log(s, ((Date.now() - t) / 1000).toFixed(1), 's'); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
/**
 * Mesh a heap of segments [a, b, ra, rb] (plus optional `extra(x, y, z)` with its box) melted together with blend k.
 * Only blocks near a segment are filled, on one common grid, so that the seams do not show.
 */
export function flesh(S, { step = 1.4, k = 3, n = 14, extra, box, cut, skin = 0, grain = 0.05 } = {}) {
  const B = n * step, G = new Map(), key = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + c + 512, pad = k + step * 2 + skin + 1;
  S.forEach((s, i) => { const l = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1], s[1][2] - s[0][2]), m = Math.ceil(l / (B * 0.35)) + 1, seen = new Set(); for (let j = 0; j <= m; j++) { const t = j / m, p = s[0].map((v, q) => v + (s[1][q] - v) * t), r = Math.max(s[2], s[3]) + pad; for (let a = Math.floor((p[0] - r) / B); a <= Math.floor((p[0] + r) / B); a++) for (let b = Math.floor((p[1] - r) / B); b <= Math.floor((p[1] + r) / B); b++) for (let c = Math.floor((p[2] - r) / B); c <= Math.floor((p[2] + r) / B); c++) seen.add(key(a, b, c)); } for (const q of seen) (G.get(q) ?? G.set(q, []).get(q)).push(i); });
  if (extra) for (let a = Math.floor(box[0][0] / B); a <= Math.floor(box[1][0] / B); a++) for (let b = Math.floor(box[0][1] / B); b <= Math.floor(box[1][1] / B); b++) for (let c = Math.floor(box[0][2] / B); c <= Math.floor(box[1][2] / B); c++) if (!G.has(key(a, b, c))) G.set(key(a, b, c), []);
  const out = []; for (const [q, L] of G) {
    const c = (q % 1024) - 512, b = (Math.floor(q / 1024) % 1024) - 512, a = Math.floor(q / 1048576) - 512, lo = [a * B - step, b * B - step, c * B - step], hi = lo.map((v) => v + (n + 1 - 1e-5) * step), T = L.map((i) => S[i]);
    if (cut && !T.length && !extra) continue;
    const f = (x, y, z) => { let d = extra ? extra(x, y, z) : 99; for (const s of T) { const e = capsule(x, y, z, s[0], s[1], s[2], s[3]); if (e < d + k) d = smin(d, e, k); } d -= grain * noise(x * 0.3, y * 0.3, z * 0.3) * 4; return cut ? cut(x, y, z, d) : d; };
    const m = surface(f, lo, hi, step); if (m.I.length) out.push(m);
  }
  return merge(out);
}
/** grow a branch as segments: from p along d, `len` per piece, `n` generations; bend = how much it wanders */
export function branch(S, g, p, d, { len = 40, r = 5, n = 4, fork = 0.62, bend = 0.5, shrink = 0.8, thin = 0.7, flat = 0.5, pieces = 4, tips, min = 0.5 } = {}) {
  let q = p, e = unit(d), rr = r; const bias = [g() - 0.5, g() - 0.5, (g() - 0.5) * flat];
  for (let i = 0; i < pieces; i++) { e = unit(e.map((v, k) => v + bias[k] * bend * 0.6 + (g() - 0.5) * bend * (k === 2 ? flat : 1))); const nx = q.map((v, k) => v + (e[k] * len) / pieces), r2 = Math.max(min, rr * (1 - (1 - thin) / pieces)); S.push([q, nx, rr, r2]); q = nx; rr = r2; }
  if (n <= 0) { tips?.push([...q, ...e]); return; }
  const side = unit([-e[1], e[0], (g() - 0.5) * flat]); for (const s of [-1, 1]) { if (g() < 0.1) continue; const w = fork * (0.55 + 0.7 * g()); branch(S, g, q, e.map((v, k) => v + side[k] * s * w), { len: len * (shrink * (0.8 + 0.4 * g())), r: rr * (0.72 + 0.16 * g()), n: n - 1, fork, bend, shrink, thin, flat, pieces, tips, min }); }
}
/** small mushrooms along the segments thinner than rmax */
export function spines(S, g, { gap = 9, rmax = 3.4, size = 1 } = {}) {
  const out = []; for (const s of S) { const l = Math.hypot(...s[1].map((v, k) => v - s[0][k])), r = (s[2] + s[3]) / 2; if (r > rmax || r < 0.7) continue; for (let u = g() * gap; u < l; u += gap * (0.7 + 0.6 * g())) { const p = s[0].map((v, k) => v + ((s[1][k] - v) * u) / l), t = unit(s[1].map((v, k) => v - s[0][k])), a = g() * 6.283, w = unit([-t[1] + 0.001, t[0], 0]), v = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]], d = w.map((q, k) => q * Math.cos(a) + v[k] * Math.sin(a)), h = (2.6 + 2.2 * g()) * size, q = p.map((c, k) => c + d[k] * (r + h)); out.push([p, q, 0.5 * size, 0.5 * size], [q, q.map((c, k) => c + d[k] * 0.4), 1.25 * size, 1.25 * size]); } }
  return out;
}
export { along, ball, balls, capsule, clamp, directions, fbm, merge, noise, nucleus, place, seeded, sheet, smax, smin, step01, surface, tube, unit };
