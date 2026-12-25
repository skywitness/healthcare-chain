/**
 * Helpers for the kidney-filter models (kidney-cut, nephron, kidney-wall, kidney-dialyser): paths, tubes with a relief, tubes cut open along
 * their length with a layer of cells, red blood cells, and the camera arithmetic that lays pictures exactly on the drawing.
 */
import { place, tube } from './sculpt.mjs';
import { ball, fbm, keep, noise, nucleus, seeded, sheet, step01, voronoi } from './tissue-kit.mjs';
import { balls, merge } from './worldkit.mjs';
export { ball, balls, fbm, keep, merge, noise, nucleus, place, seeded, sheet, step01, tube, voronoi };

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** smooth curve through points [x, y, z, radius], sampled every `ds`; at(s) → { c, T, r, n (in the picture plane), b (towards the reader) } */
export function curve(pts, ds = 1) {
  const g = (i, k, u) => { const p = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][k], a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); };
  const D = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 24; s++) D.push([0, 1, 2, 3].map((k) => g(i, k, s / 24))); D.push(pts.at(-1).slice(0, 4));
  const L = [0]; for (let i = 1; i < D.length; i++) L.push(L[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1], D[i][2] - D[i - 1][2]));
  const total = L.at(-1), n = Math.max(2, Math.round(total / ds)), Q = []; let j = 0; for (let i = 0; i <= n; i++) { const s = (total * i) / n; while (j < L.length - 2 && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j] || 1); Q.push([0, 1, 2, 3].map((k) => D[j][k] + (D[j + 1][k] - D[j][k]) * t)); }
  const at = (s) => { const u = Math.max(0, Math.min(n, (s / total) * n)), i = Math.min(n - 1, Math.floor(u)), t = u - i, p = Q[i], q = Q[i + 1], c = [0, 1, 2, 3].map((k) => p[k] + (q[k] - p[k]) * t); const a = Q[Math.max(0, Math.round(u) - 2)], b = Q[Math.min(n, Math.round(u) + 2)], T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let N = cross([0, 0, 1], T); N = len(N) < 0.05 ? [1, 0, 0] : unit(N); return { c, T, r: c[3], n: N, b: cross(T, N) }; };
  return { total, at, Q };
}
/** surface of a tube: relief(s, angle) is added to the radius; cut(s, angle, r) > 0 is taken away. angle 0 = +n, 90° = towards the reader */
export function skin(C, { relief = () => 0, cut, s0 = 0, s1 = C.total, ds = 2, seg = 36, grow = 0, inside = false } = {}) {
  const at = (s, f) => { const q = C.at(s), r = q.r + grow + relief(s, f), a = Math.cos(f) * r, b = Math.sin(f) * r; return [0, 1, 2].map((k) => q.c[k] + q.n[k] * a + q.b[k] * b); };
  const m = sheet(at, cut ? (s, f) => [cut(s, f, C.at(s).r + grow)] : null, [s0, s1], [0, 2 * Math.PI], ds, (2 * Math.PI) / seg, !inside); return cut ? keep(m, (q) => q(0)) : m;
}
/**
 * Tube cut open along its length between s0 and s1 (the half towards the reader is gone). Returns the parts of the cut: cells, brush (fringe on
 * the inside), gut (the channel), nuclei, mito. R(s) outside, h = height of the cells, w = their width.
 */
export function openTube(C, { s0, s1, h = 0.6, w = 15, seed = 1, brush = 3, ds = 0.6, mito = true, ends = true }) {
  const r = seeded(seed * 977 + 5), O = {}, edges = [-1, 1].map(() => { const L = [s0 - 20 * r()]; while (L.at(-1) < s1 + 20) L.push(L.at(-1) + w * (0.82 + 0.36 * r())); return L; });
  const cell = (s, side) => { const L = edges[side < 0 ? 0 : 1]; let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; return { e: Math.min(s - L[i], L[i + 1] - s), i, m: (L[i] + L[i + 1]) / 2 }; };
  const rl = (s, side) => { const q = C.at(s), c = cell(s, side); return q.r * (1 - h) - 1.5 * Math.exp(-((s - c.m) ** 2) / 40) + 0.5 * noise(s * 0.15, side * 9, seed); };
  const put = (s, q, z) => { const p = C.at(s); return [p.c[0] + p.n[0] * q + p.b[0] * z, p.c[1] + p.n[1] * q + p.b[1] * z, p.c[2] + p.n[2] * q + p.b[2] * z]; };
  const wob = (s, q) => s + 1.6 * noise(q * 0.2, s * 0.02, seed);
  const S = sheet((s, u) => { const R = C.at(s).r, q = u * R, side = Math.sign(q) || 1, a = Math.abs(q), l = rl(s, side), c = cell(wob(s, q), side); let z = 0.4 - 2.6 * Math.exp(-Math.max(c.e, 0) / 0.9) - 1.6 * step01(R - 2.2, R, a) + 0.5 * noise(s * 0.35, q * 0.35, 3); if (a < l + brush) z = 0.9 * Math.sin(s * 4.2 + Math.sin(q)) - 0.6; if (a < l) z = -Math.sqrt(Math.max(0, l * l - a * a)) * 0.98 - 0.4; return put(s, q, z); }, (s, u) => { const R = C.at(s).r, a = Math.abs(u * R), l = rl(s, Math.sign(u) || 1); return [l - a, l + brush - a]; }, [s0, s1], [-1, 1], ds, 0.02);
  O.gut = keep(S, (q) => -q(0)); O.brush = keep(S, (q) => q(0), (q) => -q(1)); O.cells = keep(S, (q) => q(1));
  const N = [], M = []; for (const side of [-1, 1]) { const L = edges[side < 0 ? 0 : 1]; for (let i = 0; i < L.length - 1; i++) { const m = (L[i] + L[i + 1]) / 2; if (m < s0 + 3 || m > s1 - 3) continue; const p = C.at(m), ang = (Math.atan2(p.n[1], p.n[0]) * 180) / Math.PI, R = p.r, l = rl(m, side), mid = l + brush + (R - l - brush) * 0.46; N.push(place(nucleus(3.1, 3.5, 2.6, i + seed, 0.03, 3), put(m, side * mid, 0.6), [0, 0, ang])); if (mito) for (let k = 0; k < 7; k++) { const u = (k - 3) / 3.4, sx = m + u * (L[i + 1] - L[i]) * 0.42, qq = R - 4.4 - 1.6 * r(); if (Math.abs(u) < 0.36 && R - l < 14) continue; M.push(place(ball((x, y, z) => [x * 3, y * 0.95, z * 0.9], 2), put(sx, side * (qq - 0.5 * Math.abs(u)), 0.5), [0, 0, ang + 14 * (r() - 0.5)])); } } }
  O.nuclei = merge(N); O.mito = merge(M);
  if (ends) O.ends = merge([s0, s1].map((s, k) => sheet((f, t) => { const p = C.at(s), l = rl(s, 1), q = l + (p.r - l) * t; return add(p.c.slice(0, 3), add(p.n.map((v) => v * Math.cos(f) * q), p.b, Math.sin(f) * q)); }, null, [0, Math.PI], [0, 1], Math.PI / 24, 0.25, !!k)));
  O.rl = rl; O.put = put; return O;
}
/** the window of an open tube, for skin({ cut }) */
export const windowed = (s0, s1) => (s, f, r) => Math.min(Math.sin(f) * r, s - s0, s1 - s);
/** red blood cell, radius R, flat side up (y) */
export const disc = (R, k = 4) => ball((x, y, z) => { const q = Math.hypot(x, z), h = 0.95 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.16 + 1.3 * q * q - 0.55 * q ** 4); return [x * R, Math.sign(y) * Math.max(h, 0.02) * R, z * R]; }, k);
/** camera: screen(p) → picture plane (y up); box([x0, y0, x1, y1]) → `box` of a view that shows this part of the plane */
export const camera = (az, el) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e); const f = (v) => +v.toFixed(3); return { az, el, screen: ([x, y, z = 0]) => [x * ca - z * sa, y * ce - x * sa * se - z * ca * se], box: ([x0, y0, x1, y1]) => { const sx = (x0 + x1) / 2, sy = (y0 + y1) / 2, cx = sx / ca, cy = (sy + cx * sa * se) / ce, w = (x1 - x0) / 2, h = (y1 - y0) / 2; return [f(cx - w), f(cy - h), f(cx + w), f(cy + h)]; } }; };
