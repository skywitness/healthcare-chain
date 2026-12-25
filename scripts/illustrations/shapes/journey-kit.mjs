// Helpers for the scale-journey sculptures (journey-*.mjs): growable meshes, instanced blobs, lathes, displaced tubes.
import { noise, seeded } from './sculpt.mjs';
export const TAU = Math.PI * 2;
export class Mesh {
  constructor() { this.P = []; this.N = []; this.I = []; }
  add(m) { const k = this.P.length / 3; for (let i = 0; i < m.P.length; i++) { this.P.push(m.P[i]); this.N.push(m.N[i]); } for (let i = 0; i < m.I.length; i++) this.I.push(m.I[i] + k); return this; }
}
/** icosphere, `sub` times subdivided: 20 · 4^sub triangles */
export function ico(sub = 1) {
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub; s++) { const M = new Map(), G = []; const mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!M.has(k)) { const m = V[a].map((x, i) => x + V[b][i]), l = Math.hypot(...m); M.set(k, V.push(m.map((x) => x / l)) - 1); } return M.get(k); }; for (const [a, b, c] of F) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); G.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } F = G; }
  return { V, F };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export { cross };
/**
 * Superellipsoid blob: centre c, half sizes along the axes ax, ay (az = ax × ay), squareness q (2 = ellipsoid, 4 = rounded box),
 * lumps: height of noise on the surface.
 */
export function blob(mesh, geo, c, [a, b, d], ax = [1, 0, 0], ay = [0, 1, 0], q = 2, lump = 0, seed = 0, freq = 1) {
  const az = cross(ax, ay), k = mesh.P.length / 3, { V, F } = geo;
  for (const v of V) {
    const [x, y, z] = v; let s = q === 2 ? 1 : (Math.abs(x) ** q + Math.abs(y) ** q + Math.abs(z) ** q) ** (-1 / q);
    const nx0 = q === 2 ? x : Math.sign(x) * Math.abs(x * s) ** (q - 1), ny0 = q === 2 ? y : Math.sign(y) * Math.abs(y * s) ** (q - 1), nz0 = q === 2 ? z : Math.sign(z) * Math.abs(z * s) ** (q - 1);
    let n = unit([nx0 / a, ny0 / b, nz0 / d]); let e = 0;
    if (lump) { const f = (u, w, t) => noise(u * freq + seed, w * freq, t * freq); e = lump * f(x, y, z); const h = 0.08; const g = [f(x + h, y, z) * lump - e, f(x, y + h, z) * lump - e, f(x, y, z + h) * lump - e].map((t, i) => t / (h * [a, b, d][i])); const dn = g[0] * n[0] + g[1] * n[1] + g[2] * n[2]; n = unit([n[0] - g[0] + dn * n[0], n[1] - g[1] + dn * n[1], n[2] - g[2] + dn * n[2]]); }
    const px = x * s * a + n[0] * e, py = y * s * b + n[1] * e, pz = z * s * d + n[2] * e;
    for (let i = 0; i < 3; i++) { mesh.P.push(c[i] + ax[i] * px + ay[i] * py + az[i] * pz); mesh.N.push(ax[i] * n[0] + ay[i] * n[1] + az[i] * n[2]); }
  }
  for (const [x, y, z] of F) mesh.I.push(x + k, y + k, z + k);
}
/** closed or open profile [[radius, height], …] turned around the axis `up` through c */
export function lathe(mesh, c, prof, seg = 40, up = [0, 1, 0], wob = 0, seed = 0) {
  const u = unit(Math.abs(up[1]) < 0.9 ? cross(up, [0, 1, 0]) : cross(up, [1, 0, 0])), w = cross(up, u), k = mesh.P.length / 3, n = prof.length;
  prof.forEach(([r, h], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)]; let nr = b[1] - a[1], nh = -(b[0] - a[0]); const l = Math.hypot(nr, nh) || 1; nr /= l; nh /= l; for (let s = 0; s < seg; s++) { const t = (s / seg) * TAU, C = Math.cos(t), S = Math.sin(t), R = r * (1 + wob * noise(C * 1.3 + seed, S * 1.3, seed)); for (let q = 0; q < 3; q++) { const d = u[q] * C + w[q] * S; mesh.P.push(c[q] + d * R + up[q] * h); mesh.N.push(d * nr + up[q] * nh); } } });
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < seg; s++) { const a = k + i * seg + s, b = k + i * seg + ((s + 1) % seg); mesh.I.push(a, b, a + seg, b, b + seg, a + seg); }
}
/** tube along points [x, y, z, r]; `bump(t, angle, p)` moves the skin in or out (normals follow the bumps) */
export function pipe(mesh, pts, seg = 10, bump = null, caps = true) {
  const n = pts.length, k = mesh.P.length / 3; let U = null; const ring = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); U ??= Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const d = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = unit([U[0] - T[0] * d, U[1] - T[1] * d, U[2] - T[2] * d]); const W = cross(T, U), row = [];
    for (let s = 0; s < seg; s++) { const t = (s / seg) * TAU, c = Math.cos(t), e = Math.sin(t), D = [U[0] * c + W[0] * e, U[1] * c + W[1] * e, U[2] * c + W[2] * e]; const r = Math.max(0.001, pts[i][3] + (bump ? bump(i / (n - 1), t, pts[i], D) : 0)); row.push([pts[i][0] + D[0] * r, pts[i][1] + D[1] * r, pts[i][2] + D[2] * r, D]); }
    ring.push(row);
  }
  for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const p = ring[i][s]; let N = p[3]; if (bump) { const a = ring[Math.max(0, i - 1)][s], b = ring[Math.min(n - 1, i + 1)][s], c = ring[i][(s + seg - 1) % seg], d = ring[i][(s + 1) % seg]; N = unit(cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])); if (N[0] * p[3][0] + N[1] * p[3][1] + N[2] * p[3][2] < 0) N = N.map((x) => -x); } mesh.P.push(p[0], p[1], p[2]); mesh.N.push(...N); }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < seg; s++) { const a = k + i * seg + s, b = k + i * seg + ((s + 1) % seg); mesh.I.push(a, b, b + seg, a, b + seg, a + seg); }
  if (caps) for (const e of [0, n - 1]) { const o = mesh.P.length / 3, q = pts[e], r = pts[e ? n - 2 : 1], T = unit([q[0] - r[0], q[1] - r[1], q[2] - r[2]]); mesh.P.push(q[0], q[1], q[2]); mesh.N.push(...T); for (let s = 0; s < seg; s++) { const a = k + e * seg + s, b = k + e * seg + ((s + 1) % seg); e ? mesh.I.push(o, a, b) : mesh.I.push(o, b, a); } }
}
/** smooth curve through points */
export function spline(P, sub = 6) { const o = [], n = P.length, g = (i, k, u) => { const p = (j) => P[Math.max(0, Math.min(n - 1, j))][k], a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); }; for (let i = 0; i < n - 1; i++) for (let s = 0; s < sub; s++) o.push(P[0].map((_, k) => g(i, k, s / sub))); o.push([...P[n - 1]]); return o; }
export const rng = (s) => { const r = seeded(s); r(); r(); return { r, u: (a, b) => a + (b - a) * r(), n: () => (r() + r() + r() - 1.5) / 1.5, dir: () => { const y = 2 * r() - 1, a = r() * TAU, q = Math.sqrt(1 - y * y); return [q * Math.cos(a), y, q * Math.sin(a)]; } }; };
