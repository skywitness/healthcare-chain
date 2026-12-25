/**
 * Tissue helpers on top of sculpt.mjs: packed cells cut open (Voronoi relief), landscapes of cell tops, cut vessels,
 * nuclei and lumpy cells. Units: 1 = half a micrometre. Used by tissue.mjs (cancer-origin) and vessel.mjs (metastasis).
 */
import { fbm, noise, seeded } from './sculpt.mjs';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const step01 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

/** Voronoi over seeds [x, y, …]: q(x, y) → { i: nearest seed, e: distance to the cell border, d: distance to the seed } */
export function voronoi(seeds, size = 24) {
  const H = new Map(), key = (a, b) => a * 4096 + b;
  seeds.forEach((s, i) => { const k = key(Math.floor(s[0] / size) + 2048, Math.floor(s[1] / size) + 2048); (H.get(k) ?? H.set(k, []).get(k)).push(i); });
  const near = [], out = { i: -1, e: 0, d: 0, j: -1 };
  return (x, y) => {
    const a = Math.floor(x / size) + 2048, b = Math.floor(y / size) + 2048; near.length = 0;
    for (let n = 1; n < 9 && near.length < 4; n++) { near.length = 0; for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) { const h = H.get(key(a + p, b + q)); if (h) for (const i of h) near.push(i); } }
    if (!near.length) for (let i = 0; i < seeds.length; i++) near.push(i);
    let bi = -1, bd = 1e9; for (const i of near) { const d = (seeds[i][0] - x) ** 2 + (seeds[i][1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
    let e = 1e9, bj = -1; const s = seeds[bi]; if (s) for (const j of near) { if (j === bi) continue; const t = seeds[j], dx = t[0] - s[0], dy = t[1] - s[1], l = Math.hypot(dx, dy) || 1; const v = ((s[0] + t[0]) / 2 - x) * (dx / l) + ((s[1] + t[1]) / 2 - y) * (dy / l); if (v < e) { e = v; bj = j; } }
    out.i = bi; out.e = e; out.d = Math.sqrt(bd); out.j = bj; return out;
  };
}
/** signed border between classes of seeds: mask(k)(x, y) < 0 where the nearest seed has class k (class = seed[c]) */
export function classes(seeds, c, n, size = 24) {
  const own = Array.from({ length: n }, (_, k) => { const s = seeds.filter((q) => q[c] === k); return s.length ? { s, v: voronoi(s, size) } : null; }), d = new Float64Array(n);
  return (x, y) => { let a = 1e9, b = 1e9, ka = -1; for (let k = 0; k < n; k++) { d[k] = own[k] ? own[k].v(x, y).d : 1e4; if (d[k] < a) { b = a; a = d[k]; ka = k; } else if (d[k] < b) b = d[k]; } return Array.from(d, (v, k) => (k === ka ? a - b : v - a)); };
}
/** Sheet over a grid: at(u, v) → [x, y, z] ; extra scalars from tag(u, v) are kept per vertex for split() */
export function sheet(at, tag, [u0, u1], [v0, v1], du, dv = du, flip = false) {
  const A = Math.round((u1 - u0) / du) + 1, B = Math.round((v1 - v0) / dv) + 1, P = new Float32Array(A * B * 3), S = [];
  for (let j = 0, k = 0; j < B; j++) for (let i = 0; i < A; i++, k++) { const u = u0 + i * du, v = v0 + j * dv, p = at(u, v); P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2]; if (tag) { const t = tag(u, v); for (let q = 0; q < t.length; q++) (S[q] ??= new Float32Array(A * B))[k] = t[q]; } }
  const N = new Float32Array(A * B * 3), g = (i, j, c) => P[(clamp(i, 0, A - 1) + A * clamp(j, 0, B - 1)) * 3 + c], s = flip ? -1 : 1;
  for (let j = 0, k = 0; j < B; j++) for (let i = 0; i < A; i++, k++) { const a = [0, 1, 2].map((c) => g(i + 1, j, c) - g(i - 1, j, c)), b = [0, 1, 2].map((c) => g(i, j + 1, c) - g(i, j - 1, c)); const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = (Math.hypot(...n) || 1) * s; N[k * 3] = n[0] / l; N[k * 3 + 1] = n[1] / l; N[k * 3 + 2] = n[2] / l; }
  const I = []; for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) { const a = i + A * j, b = a + 1, c = a + A, d = c + 1; flip ? I.push(a, d, b, a, c, d) : I.push(a, b, d, a, d, c); }
  return { P, N, I, S };
}
/** keep the part of a sheet where every f(vertex) < 0; cuts triangles exactly along the border */
export function keep(m, ...fs) {
  let cur = m;
  for (const f of fs) {
    const n = cur.P.length / 3, val = new Float32Array(n); for (let i = 0; i < n; i++) val[i] = f((q) => cur.S[q][i], cur.P[i * 3], cur.P[i * 3 + 1], cur.P[i * 3 + 2]);
    const P = Array.from(cur.P), N = Array.from(cur.N), S = cur.S.map((s) => Array.from(s)), I = [], edge = new Map();
    const mid = (a, b) => { const k = a < b ? a * 16777216 + b : b * 16777216 + a; let r = edge.get(k); if (r !== undefined) return r; const t = val[a] / (val[a] - val[b]); r = P.length / 3; for (let c = 0; c < 3; c++) { P.push(P[a * 3 + c] + (P[b * 3 + c] - P[a * 3 + c]) * t); N.push(N[a * 3 + c] + (N[b * 3 + c] - N[a * 3 + c]) * t); } for (const s of S) s.push(s[a] + (s[b] - s[a]) * t); edge.set(k, r); return r; };
    for (let t = 0; t < cur.I.length; t += 3) {
      const v = [cur.I[t], cur.I[t + 1], cur.I[t + 2]], out = [];
      for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (val[a] < 0) out.push(a); if (val[a] < 0 !== val[b] < 0) out.push(mid(a, b)); }
      for (let k = 2; k < out.length; k++) I.push(out[0], out[k - 1], out[k]);
    }
    cur = { P, N, I, S };
  }
  // drop unused vertices
  const map = new Map(), P = [], N = [], I = cur.I.map((i) => { let r = map.get(i); if (r === undefined) { r = map.size; map.set(i, r); for (let c = 0; c < 3; c++) { P.push(cur.P[i * 3 + c]); N.push(cur.N[i * 3 + c]); } } return r; });
  return { P, N, I };
}
/** closed ball displaced by r(dx, dy, dz) → radius; k = subdivisions */
const BALLS = new Map();
const unit = (k) => {
  if (BALLS.has(k)) return BALLS.get(k);
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < k; s++) { const M = new Map(), mid = (a, b) => { const q = a < b ? a * 1e6 + b : b * 1e6 + a; if (M.has(q)) return M.get(q); const v = V[a].map((x, i) => x + V[b][i]), l = Math.hypot(...v); V.push(v.map((x) => x / l)); M.set(q, V.length - 1); return V.length - 1; }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  BALLS.set(k, { V, F }); return BALLS.get(k);
};
export function ball(r, k = 4) {
  const { V, F } = unit(k), P = [], N = new Float64Array(V.length * 3), I = [];
  for (const v of V) { const p = r(...v); typeof p === 'number' ? P.push(v[0] * p, v[1] * p, v[2] * p) : P.push(...p); }
  for (const [a, b, c] of F) { I.push(a, b, c); const e = [0, 1, 2].map((q) => P[b * 3 + q] - P[a * 3 + q]), f = [0, 1, 2].map((q) => P[c * 3 + q] - P[a * 3 + q]); const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const i of [a, b, c]) for (let q = 0; q < 3; q++) N[i * 3 + q] += n[q]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return { P, N: Array.from(N), I };
}
/** nucleus: smooth ellipsoid with a grainy surface; lumpy > 0 gives the irregular outline of cancer nuclei */
export const nucleus = (a, b, c, seed, lumpy = 0, k = 4) => ball((x, y, z) => { const s = 1 + 0.035 * noise(x * 6 + seed, y * 6, z * 6) + lumpy * fbm(x * 1.5 + seed * 3.1, y * 1.5, z * 1.5, 2); return [x * a * s, y * b * s, z * c * s]; }, k);
/** lumpy free cell with blebs and a few feelers, radius about R */
export const lumpyCell = (R, seed, k = 5, feelers = 7, fine = 0) => {
  const r = seeded(seed * 7919 + 13), dir = () => { const u = 2 * r() - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; };
  const B = Array.from({ length: fine ? 90 : 34 }, () => [dir(), (fine ? 0.1 : 0.16) + 0.2 * r(), (fine ? 0.04 : 0.07) + 0.1 * r()]), F = Array.from({ length: feelers }, () => [dir(), 0.09 + 0.05 * r(), 0.28 + 0.35 * r()]);
  return ball((x, y, z) => { let s = 1 + 0.16 * fbm(x * 1.3 + seed, y * 1.3, z * 1.3, 2); for (const [d, w, h] of B) { const q = 1 - (x * d[0] + y * d[1] + z * d[2]); s += h * Math.exp(-q / (w * w * 0.5)); } for (const [d, w, h] of F) { const q = 1 - (x * d[0] + y * d[1] + z * d[2]); s += h * Math.exp(-q / (w * w * 0.32)); } return (s + fine * (Math.abs(noise(x * 5 + seed, y * 5, z * 5)) + 0.5 * noise(x * 12, y * 12, z * 12 + seed))) * R; }, k);
};
export { fbm, noise, seeded };
