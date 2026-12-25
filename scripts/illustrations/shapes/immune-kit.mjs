/**
 * Shared pieces of the immune-response scene: one stage (1200 × 675 drawing units, camera 20° up), the curved airway lining,
 * viruses built from real spike proteins, antibodies, free immune cells and cut-open vessels.
 * Used by immune-airway.mjs, immune-node.mjs and immune-arm.mjs.
 */
import { capsule, directions, fbm, noise, place, seeded, smax, smin, surface, tube } from './sculpt.mjs';
import { ball, clamp, step01 } from './tissue-kit.mjs';
import { atoms, axes, blob, load, turn } from './molsurf.mjs';
import { along, balls, merge, stage } from './worldkit.mjs';

export const W = 1200, H = 675, EL = 20, K = stage(W, H, EL), at = K.at;
export const curve = (L) => L.map(([x, y, z = 0]) => at(x, y, z));
export const store = () => { const out = {}; return { out, add: (n, ...m) => { (out[n] ??= []).push(...m.flat(9)); }, done: () => Object.fromEntries(Object.entries(out).map(([k, v]) => [k, merge(v)])) }; };
export const clock = () => { const t = Date.now(); return (s) => console.log(s, ((Date.now() - t) / 1000).toFixed(1), 's'); };

/* ── the airway lining: s runs along the surface, t goes down into the tissue ── */
export const THICK = 158;
const SKY = along(curve([[-160, 150], [0, 142], [190, 130], [340, 112], [470, 74], [580, 8], [680, -84], [780, -200], [900, -330]]), 1).map((q) => q.p);
export const LEN = SKY.length - 1;
export const frame = (s) => { const c = clamp(s, 0, LEN - 1.001), i = Math.floor(c), f = c - i, a = SKY[i], b = SKY[i + 1], p = SKY[Math.max(0, i - 24)], q = SKY[Math.min(LEN, i + 24)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x: a[0] + (b[0] - a[0]) * f + (s - c) * ((q[0] - p[0]) / l), y: a[1] + (b[1] - a[1]) * f + (s - c) * ((q[1] - p[1]) / l), nx: -(q[1] - p[1]) / l, ny: (q[0] - p[0]) / l }; };
/** world position of a point s along, t below the surface, z in depth */
export const inside = (s, t, z = 0) => { const f = frame(s); return [f.x - f.nx * t, f.y - f.ny * t, z]; };
/** turn of the lining at s, in degrees (0 = level) */
export const lean = (s) => { const f = frame(s); return (Math.atan2(-f.nx, f.ny) * 180) / Math.PI; };

/* ── viruses: a real spike (6VSB) on every bump ── */
const spike = (step) => { const all = atoms('6VSB'), A = turn(all, axes(all)); const w = (s) => { const P = A.filter((p) => p.x * s > 3); return P.reduce((q, p) => q + Math.hypot(p.y, p.z), 0) / P.length; }, flip = w(1) > w(-1) ? 1 : -1; const B = A.map((p) => ({ ...p, x: p.x * flip, y: p.y * flip })), lo = Math.min(...B.map((p) => p.x)); return blob(B.map((p) => ({ ...p, x: p.x - lo })), { step, r: 0.2 + step * 0.55, soft: 1.3 }); };
const SP = { hi: spike(0.62), lo: spike(1.15) };
const toward = (v) => [0, (Math.asin(-v[2]) * 180) / Math.PI, (Math.atan2(v[1], v[0]) * 180) / Math.PI];
const shell = { hi: ball((x, y, z) => 1 + 0.018 * fbm(x * 5, y * 5, z * 5, 3), 4), lo: ball((x, y, z) => 1 + 0.02 * noise(x * 4, y * 4, z * 4), 3) };
/** virus with body radius r at world point p; returns { body, spikes } */
export function virus(p, r, seed = 1, lod = 'hi', n = 26) {
  const g = seeded(seed * 131 + 7), rot = [g() * 360, g() * 360, g() * 360], u = (r / 45) * 1.45;
  const S = directions(n).map((d) => place(place(SP[lod], [0, 0, 0], [g() * 360, 0, 0], u), d.map((v) => v * r * 0.97), toward(d)));
  return { body: place(shell[lod], p, rot, r), spikes: place(merge(S), p, rot, 1) };
}
let MOL; export const molecules = async () => (MOL ??= await load('genemol'));
/** antibody (a real whole IgG, 5DK3) at p, u drawing units per nanometre; the Fc end points along −x */
const IGG = (() => { const all = atoms('5DK3'), A = turn(all, axes(all)); return { light: blob(A.filter((p) => 'AF'.includes(p.c)), { step: 0.42, r: 0.4, soft: 1.4 }), heavy: blob(A.filter((p) => !'AF'.includes(p.c)), { step: 0.42, r: 0.4, soft: 1.4 }) }; })();
export const antibody = (p, rot, u) => ({ light: place(IGG.light, p, rot, u), heavy: place(IGG.heavy, p, rot, u) });

/* ── cells ── */
let LIB; export const library = async () => (LIB ??= await load('cells'));
/** small round white blood cell of radius 1 with a pebbled skin */
export const lymphocyte = (seed, rough = 0.09, k = 4) => ball((x, y, z) => 1 + 0.07 * fbm(x * 1.8 + seed, y * 1.8, z * 1.8, 2) + rough * (Math.abs(noise(x * 6 + seed, y * 6, z * 6)) - 0.2) + rough * 0.5 * noise(x * 14, y * 14 + seed, z * 14), k);
/** dendritic cell, radius about 1 with arms to about 3; `reach` = list of extra arms [x, y, z] */
export function dendritic(seed, reach = [], step = 0.075, arms = 15) {
  const g = seeded(seed * 57 + 3), S = [];
  const grow = (p, d, len, r, n) => { const q = p.map((v, i) => v + d[i] * len + (g() - 0.5) * 0.22 * len); S.push([p, q, r, r * 0.72]); if (n > 0) for (const s of [-1, 1]) { if (g() < 0.16) continue; const e = d.map((v) => v + (g() - 0.5) * 1.05 + 0 * s), l = Math.hypot(...e); grow(q, e.map((v) => v / l), len * (0.62 + 0.22 * g()), r * 0.7, n - 1); } };
  for (const d of directions(arms)) { if (Math.abs(d[2]) > 0.86) continue; const e = [d[0], d[1], d[2] * 0.55], l = Math.hypot(...e); grow(e.map((v) => (v / l) * 0.55), e.map((v) => v / l), 0.72 + 0.35 * g(), 0.27, 2); }
  for (const e of reach) { let p = [0, 0, 0]; const n = 4; for (let i = 1; i <= n; i++) { const q = e.map((v, k) => (v * i) / n + (i < n ? (g() - 0.5) * 0.3 * (k < 2 ? 1 : 0.4) : 0)); S.push([p, q, 0.36 - 0.06 * i, 0.32 - 0.06 * i]); p = q; } }
  const lo = [0, 1, 2].map((k) => Math.min(...S.map((s) => Math.min(s[0][k], s[1][k]))) - 0.4), hi = [0, 1, 2].map((k) => Math.max(...S.map((s) => Math.max(s[0][k], s[1][k]))) + 0.4);
  // coarse grid of nearby segments keeps this quick
  const G = new Map(), key = (a, b, c) => `${a},${b},${c}`, C = 0.7; S.forEach((s, i) => { const l = Math.ceil(Math.hypot(...s[0].map((v, k) => s[1][k] - v)) / 0.3) + 1; const seen = new Set(); for (let j = 0; j <= l; j++) { const p = s[0].map((v, k) => v + ((s[1][k] - v) * j) / l).map((v) => Math.floor(v / C)); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) seen.add(key(p[0] + a, p[1] + b, p[2] + c)); } for (const k of seen) (G.get(k) ?? G.set(k, []).get(k)).push(i); });
  return surface((x, y, z) => { let d = Math.hypot(x, y * 1.08, z * 1.15) - 0.8 - 0.22 * fbm(x * 2.4 + seed, y * 2.4, z * 2.4, 3); for (const i of G.get(key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C))) ?? []) d = smin(d, capsule(x, y, z, ...S[i]), 0.22); return d - 0.035 * noise(x * 5, y * 5, z * 5); }, lo, hi, step);
}
/** neutrophil of radius 1, cut open in front: { skin, lining, lobes, grains } */
export function neutrophil(seed) {
  const f = (x, y, z) => Math.hypot(x, y, z) - 1 - 0.09 * fbm(x * 2 + seed, y * 2, z * 2, 3) - 0.03 * noise(x * 9, y * 9, z * 9 + seed), cut = (z) => z - 0.42;
  const L = [[-0.42, 0.28, 0.12, 0.34], [-0.02, 0.44, 0.1, 0.33], [0.36, 0.16, 0.12, 0.35], [0.2, -0.34, 0.12, 0.31]], g = seeded(seed + 9), B = []; while (B.length < 46) { const p = [2 * g() - 1, 2 * g() - 1, 0.1 + 0.3 * g()]; if (Math.hypot(...p) < 0.84 && L.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > q[3] + 0.05)) B.push([...p, 0.05 + 0.03 * g()]); }
  return { skin: surface((x, y, z) => smax(smax(f(x, y, z), -f(x, y, z) - 0.13, 0.04), cut(z), 0.05), [-1.25, -1.25, -1.25], [1.25, 1.25, 0.6], 0.06), lining: surface((x, y, z) => Math.max(f(x, y, z) + 0.12, z - 0.02), [-1.1, -1.1, -1.1], [1.1, 1.1, 0.2], 0.08), lobes: surface((x, y, z) => { let d = 9; for (let i = 0; i < 4; i++) { d = smin(d, Math.hypot(x - L[i][0], y - L[i][1], z - L[i][2]) - L[i][3] - 0.03 * noise(x * 7, y * 7, z * 7), 0.12); if (i) d = smin(d, capsule(x, y, z, L[i - 1].slice(0, 3), L[i].slice(0, 3), 0.09), 0.06); } return d; }, [-0.9, -0.8, -0.4], [0.9, 0.95, 0.6], 0.05), grains: balls(B, 1) };
}
/** vessel along drawing points [x, y, z], opened towards the reader. bumps = height of the wall cells */
export function vessel(pts, R, th, { open = 2, step = 3, bumps = 1, holes = [], seed = 1, cell = 30 } = {}) {
  const S = along(curve(pts), 3).map((q) => q.p); const n = S.length, lo = [0, 1, 2].map((k) => Math.min(...S.map((p) => p[k])) - R - th - 4), hi = [0, 1, 2].map((k) => Math.max(...S.map((p) => p[k])) + R + th + 4); hi[2] = Math.max(...S.map((p) => p[2])) + open + 6;
  const Q = S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], v = b.map((q, k) => q - a[k]), l = Math.hypot(...v); return v.map((q) => q / l); });
  // nearest point on the middle line, with its place along the vessel (smooth, so that the wall has no steps)
  let U = 0, CX = 0, CY = 0, CZ = 0;
  const near = (x, y, z) => { let b = 1e12, k = 0; const d2 = (i) => (S[i][0] - x) ** 2 + (S[i][1] - y) ** 2 + (S[i][2] - z) ** 2; for (let i = 0; i < n; i += 6) { const d = d2(i); if (d < b) { b = d; k = i; } } for (let i = Math.max(0, k - 6); i < Math.min(n, k + 7); i++) { const d = d2(i); if (d < b) { b = d; k = i; } } const p = S[k], t = Q[k], e = clamp((x - p[0]) * t[0] + (y - p[1]) * t[1] + (z - p[2]) * t[2], -3, 3); CX = p[0] + t[0] * e; CY = p[1] + t[1] * e; CZ = p[2] + t[2] * e; U = k * 3 + e; return Math.hypot(x - CX, y - CY, z - CZ); };
  const f = (x, y, z) => { const d = near(x, y, z); if (d > R + th + 10 || d < R - 9) return Math.max(d - R - th, R - d); const a = Math.atan2(y - CY, -(z - CZ)) * R, q = bumps * (1.9 * Math.max(0, Math.cos((U / cell) * 6.283 + 1.6 * Math.sin((a / cell) * 3 + seed)) * Math.cos((a / cell) * 4.2 + seed)) + 0.9 * noise(x * 0.05, y * 0.05, z * 0.05 + seed)); let v = smax(d - R - th - 0.8 * noise(x * 0.09, y * 0.09, z * 0.09), R - q - d, 1.4); for (const h of holes) v = smax(v, h[2] - Math.hypot(x - h[0][0], y - h[0][1], (z - h[0][2]) * 0.8), 4); return smax(v, (z - CZ - open) * 0.92, 1.6); };
  return { mesh: surface(f, lo, hi, step), S };
}
export { along, ball, balls, capsule, clamp, directions, fbm, merge, noise, place, seeded, smax, smin, step01, surface, tube };
