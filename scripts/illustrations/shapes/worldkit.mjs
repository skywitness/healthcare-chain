/**
 * Building kit for cell landscapes: lipid membranes made of thousands of heads, RNA and DNA strands along a curve,
 * clusters of balls. Everything returns { P, N, I } meshes for sculpt.mjs write().
 * `stage(el)` maps drawing units (x to the right, y down, as in the SVG) and a depth z (towards the reader) to the 3D world,
 * so a picture taken with `view(...)` lands exactly on the drawing.
 */
import { seeded, surface, tube } from './sculpt.mjs';

/** W = width, H = height of the drawing; el = camera height in degrees */
export const stage = (W, H, el) => {
  const c = Math.cos((el * Math.PI) / 180), s = Math.sin((el * Math.PI) / 180);
  const at = (x, y, z = 0) => [x - W / 2, (H / 2 - y + z * s) / c, z];
  /** world → drawing */
  const to = (X, Y, Z) => [X + W / 2, H / 2 - (Y * c - Z * s)];
  /** the `box` of a view that shows drawing rectangle x, y, w, h */
  const box = (x, y, w, h) => { const cx = x + w / 2 - W / 2, cy = (H / 2 - (y + h / 2)) / c; return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2].map((v) => +v.toFixed(3)); };
  return { at, to, box, el, c, s };
};
/** typed-array join, for big scenes */
export const merge = (...ms) => {
  const L = ms.flat(9).filter((m) => m && m.I.length); let p = 0, q = 0; for (const m of L) { p += m.P.length; q += m.I.length; }
  const P = new Float32Array(p), N = new Float32Array(p), I = new Uint32Array(q); p = q = 0;
  for (const m of L) { P.set(m.P, p); N.set(m.N, p); const k = p / 3; for (let i = 0; i < m.I.length; i++) I[q + i] = m.I[i] + k; p += m.P.length; q += m.I.length; }
  return { P, N, I };
};
const ICO = (() => { // unit spheres, level 0–3
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((q) => q / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; const out = [{ V, F }];
  for (let k = 0; k < 3; k++) { const m = new Map(); V = V.slice(); const mid = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (m.has(key)) return m.get(key); const v = V[a].map((q, i) => q + V[b][i]), l = Math.hypot(...v); V.push(v.map((q) => q / l)); m.set(key, V.length - 1); return V.length - 1; }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); out.push({ V, F }); }
  return out;
})();
/** many balls [x, y, z, r] as one mesh */
export function balls(L, level = 1) {
  const { V, F } = ICO[level], P = new Float32Array(L.length * V.length * 3), N = new Float32Array(P.length), I = new Uint32Array(L.length * F.length * 3); let p = 0, q = 0;
  L.forEach(([x, y, z, r], k) => { const o = k * V.length; for (const v of V) { P[p] = x + v[0] * r; N[p++] = v[0]; P[p] = y + v[1] * r; N[p++] = v[1]; P[p] = z + v[2] * r; N[p++] = v[2]; } for (const f of F) { I[q++] = f[0] + o; I[q++] = f[1] + o; I[q++] = f[2] + o; } });
  return { P, N, I };
}
/** nearly even points on the surface d = 0 inside a box, about `gap` apart, with their outward normals */
export function scatter(d, lo, hi, gap, seed = 1) {
  const m = surface(d, lo, hi, gap * 0.45), r = seeded(seed + 11), n = m.P.length / 3, order = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const cell = new Map(), key = (a, b, c) => `${a},${b},${c}`, out = [], g2 = (gap * 0.86) ** 2;
  for (const i of order) { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], a = Math.floor(x / gap), b = Math.floor(y / gap), c = Math.floor(z / gap); let ok = true; for (let u = -1; u < 2 && ok; u++) for (let v = -1; v < 2 && ok; v++) for (let w = -1; w < 2 && ok; w++) for (const o of cell.get(key(a + u, b + v, c + w)) ?? []) if ((o[0] - x) ** 2 + (o[1] - y) ** 2 + (o[2] - z) ** 2 < g2) { ok = false; break; } if (!ok) continue; const o = [x, y, z, m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]; (cell.get(key(a, b, c)) ?? cell.set(key(a, b, c), []).get(key(a, b, c))).push(o); out.push(o); }
  return out;
}
/** membrane from its middle surface d = 0: heads on both sides, a slab between them. `cut(x, y, z)` > 0 is taken away.
 *  thick = distance between the two layers of heads, r = head radius; inner: how far behind the cut the inner heads go */
export function bilayer(d, lo, hi, { thick = 14, r = 4.6, cut = (x, y, z) => z, inner = 26, level = 1, seed = 1, slabStep = 3, outerOnly = false } = {}) {
  const gap = r * 1.95, t = thick / 2, out = scatter((x, y, z) => d(x, y, z) - t, lo, hi, gap, seed).filter((p) => cut(...p) < 0), inn = outerOnly ? [] : scatter((x, y, z) => d(x, y, z) + t, lo, hi, gap, seed + 1).filter((p) => { const c = cut(...p); return c < 0 && c > -inner; });
  const g = seeded(seed + 5), B = (L) => balls(L.map((p) => [p[0], p[1], p[2], r * (0.93 + 0.14 * g())]), level);
  return { outer: B(out), inner: B(inn), slab: surface((x, y, z) => Math.max(Math.abs(d(x, y, z)) - t + r * 0.25, cut(x, y, z)), lo, hi, slabStep) };
}
/** even samples along a Catmull–Rom curve with a frame that does not twist: [{ p, t, u, w }] */
export function along(pts, gap) {
  const g = (i, k, u) => { const q = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][k]; const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); };
  const fine = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 40; s++) fine.push([0, 1, 2].map((k) => g(i, k, s / 40))); fine.push(pts.at(-1).slice(0, 3));
  const Q = [fine[0]]; let left = gap; for (let i = 1; i < fine.length; i++) { let a = fine[i - 1]; const b = fine[i]; let l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (l >= left) { const f = left / l; a = a.map((v, k) => v + (b[k] - v) * f); Q.push(a); l -= left; left = gap; } left -= l; }
  let U = null; return Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)]; let t = [0, 1, 2].map((k) => b[k] - a[k]); const l = Math.hypot(...t) || 1; t = t.map((v) => v / l); U ??= Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const dt = U[0] * t[0] + U[1] * t[1] + U[2] * t[2]; U = U.map((v, k) => v - t[k] * dt); const lu = Math.hypot(...U) || 1; U = U.map((v) => v / lu); return { p, t, u: U, w: [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]] }; });
}
const dir = (s, a) => s.u.map((v, k) => v * Math.cos(a) + s.w[k] * Math.sin(a));
/** single strand (RNA or one DNA strand): a backbone and little bases. turn = degrees the bases rotate per step */
export function strand(pts, { r = 3, gap = 7, len = 10, base = 1.7, start = 0, twist = 14, seg = 8, seed = 1, caps = true } = {}) {
  const S = along(pts, gap), g = seeded(seed + 3), B = [[], [], [], []]; void caps;
  S.forEach((s, i) => { const a = ((start + i * twist) * Math.PI) / 180, v = dir(s, a), q = Math.floor(g() * 4), e = s.p.map((c, k) => c + v[k] * (len * (0.92 + 0.16 * g()))); B[q].push(tube([[...s.p, base], [...e, base]], 7, 1), balls([[...e, base * 1.12]], 1)); });
  return { backbone: tube(S.map((s) => [...s.p, r]), seg, 2), bases: B.map((b) => merge(b)), S };
}
/** double strand along a curve; pitch in units per turn */
export function duplex(pts, { R = 11, r = 3, gap = 4.2, pitch = 44, base = 1.5, seg = 8, seed = 1, groove = 2.45 } = {}) {
  const S = along(pts, gap), g = seeded(seed + 7), B = [[], [], [], []], A = [], C = [];
  S.forEach((s, i) => { const a = ((i * gap) / pitch) * 2 * Math.PI, p = s.p.map((c, k) => c + dir(s, a)[k] * R), q = s.p.map((c, k) => c + dir(s, a + groove)[k] * R); A.push([...p, r]); C.push([...q, r]); const m = p.map((v, k) => (v + q[k]) / 2), t = Math.floor(g() * 4); B[t].push(tube([[...p, base], [...m, base]], 6, 1)); B[t ^ 1].push(tube([[...m, base], [...q, base]], 6, 1)); });
  return { a: tube(A, seg, 2), b: tube(C, seg, 2), bases: B.map((b) => merge(b)), S };
}
/** split a mesh into bands by a value per triangle centre: f(x, y, z) → band number */
export function bands(m, f, n) {
  const I = Array.from({ length: n }, () => []); for (let i = 0; i < m.I.length; i += 3) { const [a, b, c] = [m.I[i] * 3, m.I[i + 1] * 3, m.I[i + 2] * 3]; I[f((m.P[a] + m.P[b] + m.P[c]) / 3, (m.P[a + 1] + m.P[b + 1] + m.P[c + 1]) / 3, (m.P[a + 2] + m.P[b + 2] + m.P[c + 2]) / 3)]?.push(m.I[i], m.I[i + 1], m.I[i + 2]); }
  return I.map((J) => { const id = new Map(), P = [], N = [], K = J.map((v) => { let k = id.get(v); if (k === undefined) { k = id.size; id.set(v, k); P.push(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]); N.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]); } return k; }); return { P, N, I: K }; });
}
