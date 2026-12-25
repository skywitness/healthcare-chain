/**
 * Real molecules standing on real-scale membranes, for the treatment drawings (immune-brake, car-t-journey, radioligand).
 * Units: nanometres. Atoms come from molsurf.mjs (RCSB PDB); `fit()` lays one structure over another by their shared residues,
 * `dock()` gives a mesh for one chain set, `wall()` a patch of lipid membrane whose sheet is x = f(y, z).
 */
import { capsule, fbm, noise, seeded, smax, surface, tube } from './sculpt.mjs';
import { blob } from './molsurf.mjs';
import { balls, merge } from './worldkit.mjs';

const xyz = (p) => [p.x, p.y, p.z], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
export const mean = (A) => { const s = [0, 0, 0]; for (const p of A) { s[0] += p.x; s[1] += p.y; s[2] += p.z; } return s.map((v) => v / A.length); };
/** rigid move { R, a, b }: p → R (p − a) + b */
export const apply = ({ R, a, b }, p) => { const v = sub(p, a); return [0, 1, 2].map((i) => dot(R[i], v) + b[i]); };
export const carry = (A, T) => A.map((p) => { const [x, y, z] = apply(T, xyz(p)); return { ...p, x, y, z }; });
/** best rigid fit of points P on Q (Horn's quaternions) */
export function rigid(P, Q) {
  const n = P.length, a = [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / n), b = [0, 1, 2].map((k) => Q.reduce((s, p) => s + p[k], 0) / n), S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  P.forEach((p, i) => { const u = sub(p, a), v = sub(Q[i], b); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[r][c] += u[r] * v[c]; });
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S, M = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, -xx + yy - zz, yz + zy], [xy - yx, zx + xz, yz + zy, -xx - yy + zz]];
  const sh = Math.max(...M.map((r) => r.reduce((s, v) => s + Math.abs(v), 0))); let q = [1, 0.31, 0.17, 0.23]; for (let k = 0; k < 4000; k++) { const w = M.map((r, i) => r.reduce((s, v, j) => s + v * q[j], 0) + sh * q[i]), l = Math.hypot(...w); q = w.map((v) => v / l); }
  const [w, x, y, z] = q, R = [[w * w + x * x - y * y - z * z, 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), w * w - x * x + y * y - z * z, 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), w * w - x * x - y * y + z * z]];
  const T = { R, a, b }; T.rms = Math.sqrt(P.reduce((s, p, i) => s + sub(apply(T, p), Q[i]).reduce((t, v) => t + v * v, 0), 0) / n); return T;
}
/** lay `mob` (chain cm) over `ref` (chain cr): transform found on shared CA atoms; shift = residue number offset */
export function fit(mob, cm, ref, cr, shift = 0) {
  const Q = new Map(ref.filter((p) => p.c === cr && p.a === 'CA').map((p) => [p.r, xyz(p)])), P = [], q = []; for (const p of mob) if (p.c === cm && p.a === 'CA' && Q.has(p.r + shift)) { P.push(xyz(p)); q.push(Q.get(p.r + shift)); }
  return rigid(P, q);
}
/** turn so that direction `from` points along `to`, about point a, then put a at b; spin = degrees about `to` */
export function aim(from, to, a, b, spin = 0) {
  const f = unit(from), t = unit(to); let v = cross(f, t); const c = dot(f, t), s = Math.hypot(...v); let R;
  if (s < 1e-6) R = c > 0 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]; else { v = v.map((q) => q / s); R = turn3(v, Math.atan2(s, c)); }
  const S = turn3(t, (spin * Math.PI) / 180); return { R: mul(S, R), a, b };
}
export const turn3 = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
export const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
/** move a finished mesh by a transform */
export const shift = (m, T) => { const P = new Float32Array(m.P.length), N = new Float32Array(m.N.length); for (let i = 0; i < m.P.length; i += 3) { const p = apply(T, [m.P[i], m.P[i + 1], m.P[i + 2]]); for (let k = 0; k < 3; k++) { P[i + k] = p[k]; N[i + k] = T.R[k][0] * m.N[i] + T.R[k][1] * m.N[i + 1] + T.R[k][2] * m.N[i + 2]; } } return { P, N, I: m.I }; };
/** soft surface of the atoms that belong to the chains */
export const skin = (A, chains, o = {}) => blob(chains ? A.filter((p) => chains.includes(p.c)) : A, { step: 0.13, r: 0.2, soft: 1.5, ...o });
/** alpha helix as a thick coil from a to b */
export function helix(a, b, r = 0.42, coil = 0.36) {
  const d = sub(b, a), L = Math.hypot(...d), t = unit(d), u = unit(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(t, u), n = Math.max(8, Math.round(L / 0.075));
  return tube(Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * L, g = (q / 0.54) * 2 * Math.PI; return [...a.map((v, k) => v + t[k] * q + (u[k] * Math.cos(g) + w[k] * Math.sin(g)) * r), coil * 0.72]; }), 8, 2);
}
/** loose chain (stalk, tail) from a, drifting along dir; returns { mesh, end, pts } */
export function tail(a, dir, n, seed = 1, { r = 0.24, step = 0.42, wild = 0.9, to } = {}) {
  const g = seeded(seed * 97 + 5), P = [a]; let d = unit(dir); for (let i = 0; i < n; i++) { const pull = to ? unit(sub(to, P.at(-1))) : unit(dir), k = to ? 0.25 + (0.9 * i) / n : 0.35; d = unit(d.map((v, q) => v * 0.55 + pull[q] * k + (g() - 0.5) * wild)); P.push(P.at(-1).map((v, q) => v + d[q] * step)); } if (to) P.push(to);
  return { mesh: tube(P.map((p) => [...p, r]), 8, 4), end: P.at(-1), pts: P };
}
/**
 * Patch of membrane between x = 0 and x = −thick (plus f(y, z)), y0…y1, z0…z1. gap = distance of lipid heads.
 * keep(x, y, z) false → no head there. Returns { a: heads at x ≈ 0, b: heads at x ≈ −thick, tails }
 */
export function wall([y0, y1], [z0, z1], f = () => 0, { thick = 4, r = 0.46, gap = 0.86, seed = 1, keep = () => true, tails = true, level = 1 } = {}) {
  const g = seeded(seed * 31 + 7), A = [], B = [], T = []; let row = 0;
  for (let z = z1; z >= z0; z -= gap * 0.866, row++) for (let y = y0 + (row % 2 ? gap / 2 : 0); y <= y1; y += gap) {
    const Y = y + (g() - 0.5) * gap * 0.46, Z = z + (row ? (g() - 0.5) * gap * 0.46 : 0), x = f(Y, Z); if (keep(x, Y, Z)) A.push([x - r + (g() - 0.5) * 0.44, Y, Z, r * (0.84 + 0.3 * g())]); if (keep(x - thick, Y, Z)) B.push([x - thick + r + (g() - 0.5) * 0.44, Y, Z, r * (0.84 + 0.3 * g())]);
    if (tails && row < 4) for (const [x0, s] of [[x - r * 1.6, -1], [x - thick + r * 1.6, 1]]) for (const o of [-1, 1]) { const m = thick / 2 - r * 1.75; T.push(tube([0, 1, 2, 3].map((i) => [x0 + (s * m * i) / 3, Y + o * 0.17 + (i ? (g() - 0.5) * 0.24 : 0), Z + (i ? (g() - 0.5) * 0.2 : 0), 0.105]), 5, 2)); }
  }
  return { a: balls(A, level), b: balls(B, level), tails: merge(T) };
}
/** actin filament from a to b: real subunits (a small mesh, centred) wound around each other, 2.75 nm and 166.6° a step */
export function actin(sub1, a, b, seed = 1) {
  const d = sub(b, a), L = Math.hypot(...d), t = unit(d), u = unit(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(t, u), out = [], f0 = seeded(seed + 3)() * 6;
  for (let i = 0; i * 2.75 < L; i++) { const q = i * 2.75, an = f0 + (i * 166.6 * Math.PI) / 180, e = u.map((v, k) => v * Math.cos(an) + w[k] * Math.sin(an)), g = cross(t, e); out.push(shift(sub1, { R: [0, 1, 2].map((k) => [e[k], g[k], t[k]]), a: [0, 0, 0], b: a.map((v, k) => v + t[k] * q + e[k] * 1.7) })); }
  return merge(out);
}
/** cut a heap of balls or a wall into layers by depth, so that far layers can be painted paler: limits from front to back */
export const layers = (m, limits) => { const B = limits.length + 1, I = Array.from({ length: B }, () => []); for (let i = 0; i < m.I.length; i += 3) { const z = m.P[m.I[i] * 3 + 2]; let k = 0; while (k < limits.length && z < limits[k]) k++; I[k].push(m.I[i], m.I[i + 1], m.I[i + 2]); } return I.map((J) => { const M = new Map(), P = [], N = []; const K = J.map((v) => { let k = M.get(v); if (k === undefined) { k = M.size; M.set(v, k); for (let q = 0; q < 3; q++) { P.push(m.P[v * 3 + q]); N.push(m.N[v * 3 + q]); } } return k; }); return { P, N, I: K }; }); };
/** thin curved sheet x = f(y, z) that closes the view between lipid heads */
export function pane([y0, y1], [z0, z1], f, st = 1) {
  const A = Math.round((y1 - y0) / st) + 1, B = Math.round((z1 - z0) / st) + 1, P = [], N = [], I = []; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const y = y0 + i * st, z = z0 + j * st; P.push(f(y, z), y, z); N.push(...unit([-1, (f(y + 0.5, z) - f(y - 0.5, z)), f(y, z + 0.5) - f(y, z - 0.5)])); }
  for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) { const a = j * A + i; I.push(a, a + A, a + 1, a + 1, a + A, a + A + 1); } return { P, N, I };
}
/** mitochondrion cut open lengthwise (half length 24, facing +z): { shell, folds } */
export function mitochondrion(st = 1) {
  const o = (a, b, c) => capsule(a, b, c, [-15, 0, 0], [15, 2, 0], 10.5) - 0.5 * noise(a * 0.2, b * 0.2, c * 0.2), lo = [-29, -14, -14], hi = [29, 16, 4];
  return { shell: surface((a, b, c) => smax(Math.abs(o(a, b, c)) - 0.9, c - 1, 0.5), lo, hi, st * 0.85), folds: surface((a, b, c) => { const w = Math.abs((((a + 60 + 1.1 * Math.sin(b * 0.7)) % 5) + 5) % 5 - 2.5) - 0.95, side = Math.floor((a + 60) / 5) % 2 ? b - 6 : -b - 4; return smax(smax(o(a, b, c) + 1.4, w, 0.5), Math.max(side, c - 0.4), 0.5); }, lo, hi, st * 0.7) };
}
/** nucleus cut open (plane z = c[2] + front): { wall, chromatin, core }; r = three half axes */
export function openNucleus(c, r, seed, { st = 2, front = 20, lump = 0.12, th = 4, core = [[-0.2, 0.1, 0.26]] } = {}) {
  const m = Math.min(...r), q = (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], e = (z - c[2]) / r[2]; return (Math.hypot(a, b, e) - 1 - lump * fbm(a * 1.5 + seed, b * 1.5, e * 1.5, 2)) * m; }, B = [c.map((v, i) => v - r[i] * 1.25), [c[0] + r[0] * 1.25, c[1] + r[1] * 1.25, c[2] + front + 6]], f = 11 / m, grain = (a, b, e) => { const u = 0.8 * a + 0.6 * b, v = 0.5 * b - 0.4 * a + 0.77 * e, w = 0.62 * e - 0.45 * b + 0.6 * a, k = 0.9 * noise(u * 0.7, v * 0.7, w * 0.7 + 3); return fbm(u + k, v - k, w + k, 2) * 1.5; };
  return { wall: surface((x, y, z) => { const d = q(x, y, z); return smax(Math.abs(d + th / 2) - th / 2, z - c[2] - front, 1.5); }, ...B, st), chromatin: surface((x, y, z) => { const d = q(x, y, z); if (d > 4) return d; const edge = 0.42 * Math.max(0, 1 + (d + th) / 22); return smax(smax(d + th, z - c[2] - front + 5 + 5 * noise(x * f * 0.4, y * f * 0.4, seed), 2), -(grain(x * f, y * f, z * f + seed) + 0.1 + edge) * m * 0.2, 3); }, ...B, st), core: surface((x, y, z) => { let d = 99; for (const [a, b, s] of core) d = Math.min(d, Math.hypot(x - c[0] - a * r[0], y - c[1] - b * r[1], z - c[2] - front + 9) - s * m); return smax(d + 0.06 * m * noise(x * 0.1, y * 0.1, z * 0.1), z - c[2] - front + 1, 2); }, ...B, st) };
}
export { noise, surface };
