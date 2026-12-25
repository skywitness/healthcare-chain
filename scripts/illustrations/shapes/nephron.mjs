/**
 * A block of kidney tissue with one nephron in front of it (kidney-filter): cortex on top, medulla below, a glomerulus cut open, its tubule,
 * collecting duct and vessels. One world for every step; `scar` is the same glomerulus after years of high sugar or high blood pressure.
 * 1 unit ≈ 1 µm for the round parts (glomerulus 200 µm across, tubules 50 µm, red cells 8–10 µm); the loop is drawn far too short.
 *   node scripts/illustrations/shapes/nephron.mjs [block|tubes|tuft|scar …]   → shapes/nephron-<name>.glb
 */
import { write } from './sculpt.mjs';
import { add, ball, balls, curve, disc, dot, fbm, keep, len, merge, noise, nucleus, openTube, place, seeded, sheet, skin, step01, sub, tube, unit, voronoi, windowed } from './kidney-kit.mjs';
import { pathToFileURL } from 'node:url';

export const W0 = -50, W1 = 720, H1 = 1090, JOIN = 486; // block: left, right, bottom, where cortex meets medulla. Below: y goes down
const P = (x, y, z = 0, r) => (r === undefined ? [x, -y, z] : [x, -y, z, r]), pts = (L) => L.map(([x, y, z, r]) => P(x, y, z, r)), PI = Math.PI;
export const G = [200, 240], GR = 97, GZ = 8; // glomerulus: centre, inner radius of the capsule, depth
const V = [182, 146], U = [276, 302]; // where the vessels enter and where the tubule leaves
/* ── paths: [x, y, z, radius] ── */
export const PCT = curve(pts([[268, 293, 8, 15], [286, 306, 8, 20], [316, 326, 10, 25], [350, 336, 10, 26], [400, 339, 10, 26], [450, 335, 11, 26], [490, 312, 14, 25], [508, 268, 20, 25], [488, 226, 30, 25], [444, 224, 40, 25], [398, 234, 42, 25], [356, 224, 34, 25], [334, 192, 26, 25], [346, 158, 24, 25], [384, 146, 28, 25], [424, 164, 38, 25], [462, 178, 40, 25], [502, 160, 34, 25], [540, 170, 30, 25], [556, 210, 30, 25], [552, 262, 30, 25], [550, 318, 30, 25], [542, 378, 30, 25], [504, 414, 34, 25], [456, 404, 38, 25], [412, 404, 36, 25], [376, 424, 32, 25], [360, 458, 28, 24], [357, 488, 24, 22], [355, 518, 20, 18], [354, 540, 18, 9], [352, 562, 16, 7.5], [350, 610, 14, 7.5], [345, 640, 14, 7.5], [326, 660, 14, 8], [307, 640, 14, 8], [303, 612, 14, 8], [301, 584, 16, 8.5], [299, 564, 18, 14], [297, 542, 20, 17], [291, 506, 26, 17], [277, 462, 32, 17], [248, 410, 36, 17], [200, 376, 34, 17], [130, 358, 32, 17], [82, 318, 34, 17], [68, 254, 36, 17], [76, 186, 36, 17], [110, 136, 34, 17], [158, 116, 32, 17], [196, 105, 32, 18], [236, 98, 30, 19], [274, 108, 28, 20], [302, 82, 30, 20], [340, 62, 30, 20], [378, 80, 34, 20], [414, 102, 34, 20], [444, 78, 32, 20], [480, 58, 28, 20], [520, 72, 24, 20], [548, 104, 18, 20], [580, 118, 8, 20]]), 1);
const CD = curve(pts([[602, 30, 6, 25], [602, 200, 6, 26], [602, 500, 6, 27], [600, 800, 6, 30], [598, 1120, 6, 33]]), 2);
export const OPEN = [40, 214]; // the window in the first stretch of the tubule
const ART = curve(pts([[-70, 520, 6, 17], [0, 512, 8, 17], [30, 486, 10, 16], [36, 420, 12, 15], [36, 300, 12, 14], [34, 160, 10, 12], [30, 40, 6, 9]]), 2);
const VEIN = curve(pts([[-70, 556, 0, 20], [-20, 546, 2, 20], [-6, 510, 4, 19], [-6, 380, 4, 17], [-8, 200, 4, 15], [-10, 40, 2, 11]]), 2);
const ARCA = curve(pts([[-60, 518, 6, 17], [60, 502, 6, 17], [200, 496, 6, 16], [400, 500, 6, 15], [560, 510, 6, 14], [760, 526, 6, 13]]), 2), ARCV = curve(pts([[-60, 556, 0, 20], [80, 542, 0, 19], [260, 536, 0, 18], [460, 542, 0, 17], [760, 566, 0, 16]]), 2);
const AFF = curve(pts([[36, 334, 14, 10], [52, 316, 34, 10], [64, 268, 60, 10], [74, 202, 62, 10], [102, 154, 56, 10], [140, 130, 42, 10], [168, 134, 24, 10], [182, 156, 12, 9], [187, 186, 8, 7]]), 1);
const EFF = curve(pts([[194, 184, 8, 5.5], [200, 156, 8, 6.5], [222, 138, 8, 7], [262, 146, 10, 7], [298, 134, 14, 6.6], [318, 116, 16, 6]]), 1);

/* ── tissue behind: cross-cut tubules in the cortex, long ones in the medulla ── */
function block(O, W0, wide) {
  const r = seeded(91), seeds = []; for (let row = 0, y = 26; y < JOIN + 30; row++, y += 41) for (let x = W0 - 30 + (row % 2) * 24; x < W1 + 40; x += 48) seeds.push([x + 17 * (r() - 0.5), y + 14 * (r() - 0.5)]);
  const SZ = seeds.map(() => 20.5 + 3.6 * r()), v = voronoi(seeds, 60), kind = seeds.map(() => (r() < 0.7 ? 0 : 1)), info = (x, y) => { const c = v(x, y); const a = Math.atan2(y - seeds[c.i][1], x - seeds[c.i][0]); return { i: c.i, d: c.d, e: Math.min(c.e, SZ[c.i] + 0.8 * Math.sin(a * 3 + c.i) - c.d + 1.7), k: kind[c.i], a }; };
  const lum = (q) => (q.k ? 9.5 : 6.5) + 1.3 * Math.sin(q.a * 7 + q.i) , mix = (y, x) => step01(JOIN - 26, JOIN + 24, y + 12 * noise(x * 0.02, 3, 1));
  const ray = (x) => { const u = (x + 6 * noise(x * 0.01, 4, 2)) / 25, i = Math.floor(u), f = u - i; return { i, f, e: Math.min(f, 1 - f) * 25 }; };
  const M = sheet((x, y) => { const m = mix(y, x), q = info(x, y), l = lum(q); const c = q.d < l ? -7 : -4.6 * Math.exp(-Math.max(q.e, 0) / 2) + 1.4 * Math.sin(q.a * (q.k ? 9 : 8) + q.i) * step01(l, l + 6, q.d) - 0.05 * (q.d - 15) ** 2 * 0.5; const X = x + 5 * noise(y * 0.012, x * 0.01, 8), g = ray(X), s = 4.6 * Math.sqrt(Math.max(0, 1 - ((g.f - 0.5) * 2) ** 2)) - 5 + 0.7 * noise(x * 0.2, y * 0.06, g.i); return P(x, y, c * (1 - m) + s * m - 6); }, (x, y) => { const m = mix(y, x) - 0.5, q = info(x, y), g = ray(x + 5 * noise(y * 0.012, x * 0.01, 8)); return [m, q.d - lum(q), q.k - 0.5, 1.7 - q.e, ((g.i * 7) % 3 + 3) % 3 - 0.5, 1.6 - g.e, GR + 5 - Math.hypot(x - G[0], y - G[1]), wide ? (GR + 5) * 0.96 - Math.hypot(x - 24 + G[0] * 0.96, y - 26 - G[1] * 0.96) : -9]; }, [W0, W1], [8, H1], 1.9, 1.9, true);
  O['tissue-a'] = keep(M, (q) => q(7), (q) => q(6), (q) => q(0), (q) => -q(1), (q) => q(2), (q) => q(3)); O['tissue-b'] = keep(M, (q) => q(7), (q) => q(6), (q) => q(0), (q) => -q(1), (q) => -q(2), (q) => q(3)); O['tissue-hole'] = keep(M, (q) => q(7), (q) => q(6), (q) => q(0), (q) => q(1), (q) => q(3)); O['tissue-gap'] = keep(M, (q) => q(7), (q) => q(6), (q) => q(0), (q) => -q(3));
  O['rays-a'] = keep(M, (q) => -q(0), (q) => q(4), (q) => q(5)); O['rays-b'] = keep(M, (q) => -q(0), (q) => -q(4), (q) => q(5)); O['rays-gap'] = keep(M, (q) => -q(0), (q) => -q(5));
  const N = []; seeds.forEach(([x, y], i) => { if (y > JOIN - 14 || x < W0 + 14) return; const n = kind[i] ? 9 : 7; for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI + i, d = 14.6 + 1.6 * r(); if ((!wide || Math.hypot(x + d * Math.cos(a) - 24 + G[0] * 0.96, y + d * Math.sin(a) - 26 - G[1] * 0.96) > GR + 6) && Math.hypot(x + d * Math.cos(a) - G[0], y + d * Math.sin(a) - G[1]) > GR + 9) N.push(place(nucleus(2.5, 2.5, 1.9, k + i, 0.04, 2), P(x + d * Math.cos(a), y + d * Math.sin(a), -5))); } });
  for (let x = W0; x < W1; x += 6.25) { for (let y = JOIN + 40 + 26 * r(); y < H1; y += 34 + 18 * r()) { const g = ray(x + 5 * noise(y * 0.012, x * 0.01, 8)); if (g.e < 4) continue; N.push(place(nucleus(2.2, 3.5, 2.2, x + y, 0.04, 2), P(x, y, -6.2 + 3 * (1 - Math.abs(g.f - 0.5) * 2)))); } } O['tissue-nuclei'] = merge(N);
  // sides of the block, and the smooth skin of the kidney on top
  const Dp = 190, topY = (x, z) => 8 - 7 * Math.cos(((x - 300) / 360) * 1.2) + 0.0002 * z * z + 1.4 * fbm(x * 0.02, z * 0.02, 4, 2);
  O.top = merge(sheet((x, z) => P(x, topY(x, z), z), null, [W0 - 5, W1], [-Dp, 6], 5, 5, true), tube(Array.from({ length: 70 }, (_, i) => { const x = W0 - 5 + ((W1 - W0 + 5) * i) / 69; return [...P(x, topY(x, 0) + 4.4, 1), 6]; }), 14, 3), tube(Array.from({ length: 30 }, (_, i) => { const z = 1 - (Dp * i) / 29; return [...P(W0 - 4, topY(W0, z) + 4.4, z), 6]; }), 14, 3));
  O['side-a'] = sheet((z, y) => { const a = noise(z * 0.05, y * 0.05, 6), h = Math.cos(z * 0.13 + 2 * noise(y * 0.02, z * 0.02, 1)) * Math.cos(y * 0.15 + 2 * noise(z * 0.02, y * 0.03, 5)); return P(W0 - 2.5 * h - 1.5 * a, y, z); }, null, [-Dp, 0], [8, JOIN + 4], 2.6, 2.6, true);
  O['side-b'] = sheet((z, y) => P(W0 - 2.6 * Math.abs(Math.sin(z * 0.125 + 0.6 * noise(y * 0.01, z * 0.02, 5))) + 2, y, z), null, [-Dp, 0], [JOIN + 2, H1], 1.6, 6, true);
}
const mirror = (m) => { const P = Float32Array.from(m.P), N = Float32Array.from(m.N), I = Uint32Array.from(m.I); for (let i = 0; i < P.length; i += 3) { P[i] = 24 - P[i] * 0.96; P[i + 1] = P[i + 1] * 0.96 - 26; P[i + 2] = P[i + 2] * 0.96 - 3; N[i] = -N[i]; } for (let i = 0; i < I.length; i += 3) { const a = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = a; } return { P, N, I }; };
/** small vessels that wind round a tubule: s0 → s1 along the path, colour by how far the blood has come */
function winding(C, list, O) {
  list.forEach(([s0, s1, a0, turn, r0, col], n) => { const p = []; for (let s = s0; s <= s1; s += 7) { const q = C.at(s), a = a0 + turn * ((s - s0) / 100) + 0.7 * noise(s * 0.02, n * 7, 2), R = q.r + r0 * 0.75 + 0.6 * noise(s * 0.05, n, 9); const z = Math.sin(a); p.push([...add(add(q.c.slice(0, 3), q.n, Math.cos(a) * R), q.b, z * R), r0 * (1 + 0.1 * noise(s * 0.08, n, 4))]); } (O[`net-${col}`] ??= []).push(tube(p, 12, 4)); });
}
function tubes(O) {
  const cells = (k, h = 0.9) => (s, f) => h * (Math.cos(s * 0.38 + 1.2 * noise(f, s * 0.05, k)) * Math.cos(f * 4 + Math.floor(s / 16.5) * 1.6)) + 0.5 * noise(s * 0.12, f * 3, k);
  const seg = (L) => { for (const [id, s0, s1] of L) O[id] = skin(PCT, { s0, s1, relief: cells(1), cut: id === 'pct-first' ? windowed(...OPEN) : undefined, ds: 2, seg: 44 }); };
  // where the tubule changes its name, by height on the page
  const find = (test, from = 0) => { for (let s = from; s < PCT.total; s += 1) if (test(PCT.at(s).c, s)) return s; return PCT.total; };
  const a = find((c) => c[3] < 9.2 && c[1] < -500), b = find((c) => c[3] > 10, a + 60), md = find((c) => c[0] > 188 && c[1] > -130, b);
  seg([['pct-first', 2, OPEN[1] + 26], ['pct', OPEN[1] + 26, a], ['thin', a, b], ['thick', b, md], ['dct', md, PCT.total - 1]]); O.cd = skin(CD, { relief: cells(5), ds: 3, seg: 48 });
  { const S = curve(pts([[680, 246, 0, 18], [640, 262, 4, 18], [606, 286, 8, 18]]), 2), T = curve(pts([[690, 420, 0, 18], [640, 428, 4, 18], [606, 452, 8, 18]]), 2); O['dct-more'] = merge(skin(S, { relief: cells(7) }), skin(T, { relief: cells(8) })); }
  { const S = curve(pts([[676, 96, 20, 24], [650, 130, 28, 24], [654, 176, 30, 24], [690, 196, 24, 24]]), 2), T = curve(pts([[700, 330, 20, 24], [656, 344, 22, 24], [652, 388, 20, 24], [700, 402, 14, 24]]), 2); O['pct-more'] = merge(skin(S, { relief: cells(9) }), skin(T, { relief: cells(3) })); }
  const T = openTube(PCT, { s0: OPEN[0], s1: OPEN[1], h: 0.6, w: 15, seed: 3 }); for (const k of ['gut', 'brush', 'cells', 'nuclei', 'mito', 'ends']) O[`open-${k}`] = T[k];
  // the capillary beside it, cut open too
  const Cap = curve(Array.from({ length: 22 }, (_, i) => { const s = OPEN[0] - 26 + i * 11.5, q = PCT.at(s), side = add(q.c.slice(0, 3), q.n, q.n[1] > 0 ? q.r + 9.5 : -(q.r + 9.5)); return [side[0], side[1] + 1.6 * noise(i * 0.7, 2, 3), side[2] - 1, 8]; }), 1), c0 = 18, c1 = Cap.total - 16; O['side-cap'] = skin(Cap, { ds: 1.4, seg: 30, cut: windowed(c0, c1) }); O['side-cap-in'] = skin(Cap, { grow: -1.3, ds: 1.4, seg: 30, inside: true, cut: windowed(c0, c1) });
  O['side-cap-rim'] = merge([-1, 1].map((k) => sheet((s, t) => { const p = Cap.at(s), q = k * (p.r - 1.3 * t); return add(add(p.c.slice(0, 3), p.n, q), p.b, 0.3); }, null, [c0, c1], [0, 1], 1.5, 0.5, k > 0)));
  const D = disc(4.4, 3), r = seeded(12), R = []; for (let s = c0 - 2; s < c1 + 2; s += 7.4) { const p = Cap.at(s); R.push(place(D, add(add(p.c.slice(0, 3), p.n, 3 * (r() - 0.5)), p.b, -1), [70 * r(), 0, 360 * r()])); } O['side-red'] = merge(R);
  { const B = { water: [], salt: [], sugar: [], urea: [] }, q0 = seeded(64); const put = (k, s, q, z, R) => B[k].push([...T.put(s, q, z), R]);
    for (let i = 0; i < 520; i++) { const s = OPEN[0] + (OPEN[1] - OPEN[0]) * q0(), t = (s - OPEN[0]) / (OPEN[1] - OPEN[0]), u = q0(), k = u < 0.45 ? 'water' : u < 0.7 ? 'salt' : u < 0.86 ? 'sugar' : 'urea', left = { water: 1 - 0.67 * t, salt: 1 - 0.67 * t, sugar: 1 - 1.02 * t, urea: 1 - 0.45 * t }[k]; if (q0() > left) continue; const l = T.rl(s, 1) - 1.6, q = l * (2 * q0() - 1); put(k, s, q, -Math.sqrt(Math.max(0, l * l - q * q)) * q0() * 0.7 + 1.2, k === 'sugar' ? 1.25 : 0.95); }
    for (let i = 0; i < 70; i++) { const s = OPEN[0] + 8 + (OPEN[1] - OPEN[0] - 16) * q0(), u = q0(), k = u < 0.45 ? 'water' : u < 0.75 ? 'salt' : u < 0.96 ? 'sugar' : 'urea'; put(k, s, (PCT.at(s).n[1] > 0 ? 1 : -1) * (12 + 15 * q0()), 2.6, k === 'sugar' ? 1.25 : 0.95); }
    for (const [k, m] of Object.entries(B)) O[`sol-${k}`] = balls(m, 2); }
  // vessels
  const band = (s, f) => 0.7 * Math.sin(s * 0.9 + 0.5 * Math.sin(f)); const ring = (C, k = 1) => skin(C, { relief: (s, f) => k * band(s, f), ds: 1.2, seg: 32 }); O.artery = merge(ring(ART, 1.2), ring(ARCA, 1.2)); O.vein = merge(skin(VEIN), skin(ARCV)); O.afferent = ring(AFF); O.efferent = ring(EFF, 0.7);
  const L = {}; winding(PCT, [[250, 470, 1.2, 1.5, 5, 'red'], [300, 520, 3.4, -1.6, 4.6, 'red'], [410, 640, 0.2, 1.9, 4.8, 'red'], [520, 760, 2.6, 1.3, 4.6, 'red'], [600, 800, 0.4, -1.7, 4.8, 'mid'], [700, 960, 1.6, 1.6, 4.8, 'mid'], [820, 1060, 3.2, -1.4, 4.6, 'mid'], [900, 1130, 0.6, 1.4, 4.8, 'blue'], [1010, 1230, 2.4, 1.2, 4.8, 'blue']], L);
  const dct = md; winding(PCT, [[dct + 30, dct + 210, 0.9, 1.7, 4.4, 'red'], [dct + 90, dct + 330, 3.1, -1.5, 4.4, 'mid'], [dct + 200, PCT.total - 20, 0.7, 1.4, 4.4, 'mid']], L);
  winding(PCT, [[b + 40, b + 330, 2.6, 1.0, 4.4, 'mid'], [b + 170, b + 470, 0.8, -1.2, 4.4, 'blue']], L);
  // straight vessels that dive down with the loop and come back
  const vr = (x, y0, y1, w, z, c0, c1) => { const d = (t, k) => P(x + (k ? w : 0) + 2.4 * noise(t * 6, x * 0.3, k), y0 + (y1 - y0) * t, z, 4.6), a = Array.from({ length: 14 }, (_, i) => d(i / 13, 0)), e = Array.from({ length: 14 }, (_, i) => d(1 - i / 13, 1)); (L[`net-${c0}`] ??= []).push(tube([...a, P(x + w * 0.2, y1 + 9, z, 4.6), P(x + w * 0.5, y1 + 13, z, 4.6)], 12, 4)); (L[`net-${c1}`] ??= []).push(tube([P(x + w * 0.5, y1 + 13, z, 4.6), P(x + w * 0.8, y1 + 9, z, 4.6), ...e], 12, 4)); };
  vr(376, 500, 870, 16, 14, 'red', 'blue'); vr(414, 505, 760, 15, 10, 'red', 'blue'); vr(258, 500, 800, -15, 14, 'red', 'blue'); vr(324, 520, 744, 6, 8, 'mid', 'blue'); vr(452, 506, 940, 15, 8, 'red', 'blue'); vr(206, 500, 900, -15, 8, 'red', 'blue'); vr(150, 506, 720, -14, 6, 'mid', 'blue'); vr(520, 510, 820, 14, 8, 'red', 'blue'); vr(96, 510, 860, -14, 6, 'red', 'blue');
  for (const [k, m] of Object.entries(L)) O[k] = merge(m);
  // other loops, paler, behind
  const more = []; for (const [x, y1, z] of [[180, 980, 4], [480, 900, 4], [70, 760, 4], [548, 720, 4], [120, 1010, 2], [420, 1000, 2]]) more.push(skin(curve(pts([[x, JOIN + 10, z, 9], [x, 620, z, 7.5], [x, y1 - 20, z, 7.5], [x + 10, y1, z, 8], [x + 20, y1 - 20, z, 8], [x + 21, 700, z, 12], [x + 21, JOIN + 10, z, 13]]), 2), { ds: 3, seg: 24 })); O['loops-more'] = merge(more);
}

/* ── the glomerulus ── */
const T0 = P(G[0] - 3, G[1] + 3, GZ), TR = 80, root = P(V[0] + 6, V[1] + 30, GZ), C0 = P(...G, GZ);
export function loops(scar) {
  const dirs = [[0.95, 0.25, 0.25], [0.62, -0.75, 0.25], [-0.12, -0.98, 0.2], [-0.8, -0.55, 0.25], [-0.96, 0.24, 0.2], [0.5, 0.05, 0.86], [-0.3, -0.42, 0.86], [-0.42, 0.42, 0.8], [0.45, 0.62, 0.64], [0.5, -0.2, -0.8], [-0.4, -0.3, -0.86]].map(unit), L = [];
  dirs.forEach((d, i) => {
    const dead = scar && [0, 1, 5].includes(i), n = dead ? 2 : 6, e = unit(Math.abs(d[2]) < 0.8 ? [-d[1], d[0], 0.01] : [0, -d[2], d[1]]), e1 = unit(sub(e, d.map((v) => v * dot(e, d)))), e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]], c = add(T0, d, 46), rho = 32;
    for (let j = 0; j < n; j++) { const f0 = ((j + 0.5 * (i % 2)) / n) * 2 * PI, D = (2 * PI) / n, p = []; for (let k = 0; k <= 22; k++) { const t = k / 22, a = PI * (0.12 + 0.8 * Math.sin(PI * t) ** 0.8), f = f0 + D * 0.62 * (t - 0.5) * (1 + 0.4 * Math.sin(PI * t)) + 0.3 * Math.sin(t * 6 * PI + j) * Math.sin(PI * t), R = rho * (1 + 0.1 * noise(k * 0.4, i * 5 + j, 2)); const q = add(add(add(c, d, -R * Math.cos(a)), e1, R * Math.sin(a) * Math.cos(f)), e2, R * Math.sin(a) * Math.sin(f)); const o = sub(q, T0), l = len(o), m = l > TR ? TR + 0.25 * (l - TR) : l; p.push([...add(T0, o, m / l), (scar ? 6.2 : 6.9) * (1 + 0.12 * noise(k * 0.5, j * 3, i))]); }
      const near = (q) => add(root, sub(q, root), 0.45); L.push({ i, d, C: curve([[...near(p[0]), 6], ...p, [...near(p.at(-1)), 6]], 1.4) }); }
  });
  return L;
}
const NOTCH = { z: T0[2] + 26, side: ([x, y]) => (x - T0[0]) * 0.86 - (y - T0[1]) * 0.5 - 6 }; // the front right piece of the tuft that is taken away
const off = (p) => Math.min(p[2] - NOTCH.z, NOTCH.side(p)); // > 0: gone
function tuft(O, scar) {
  const L = loops(scar), r = seeded(scar ? 77 : 41), at = (o, s) => o.C.at(s); const ex = (m) => keep({ ...m, S: [] }, (_, x, y, z) => off([x, y, z]));
  const mk = (grow, inside, o) => { const m = sheet((s, f) => { const q = o.C.at(s), R = q.r + grow; return add(add(q.c.slice(0, 3), q.n, Math.cos(f) * R), q.b, Math.sin(f) * R); }, null, [0, o.C.total], [0, 2 * PI], 2.2, PI / 13, !inside); return ex(m); };
  O.loops = merge(L.map((o) => mk(0, false, o))); O['loops-in'] = merge(L.map((o) => mk(-1.5, true, o)));
  // the podocytes' feet: ribs that hug the outside of the loops, from two neighbours in turn
  const ribs = [[], []]; const others = L.flatMap((o, i) => Array.from({ length: Math.floor(o.C.total / 5) }, (_, k) => [...at(o, k * 5).c, i, k * 5]));
  L.forEach((o, i) => { for (let s = 6, k = 0; s < o.C.total - 6; s += 2.3, k++) { const q = at(o, s), c = q.c.slice(0, 3), out = unit(sub(c, T0)); if (noise(c[0] * 0.05, c[1] * 0.05, c[2] * 0.05 + (scar ? 5 : 0)) > (scar ? -0.12 : 0.42)) continue; const e1 = unit(sub(out, q.T.map((v) => v * dot(out, q.T)))), e2 = [q.T[1] * e1[2] - q.T[2] * e1[1], q.T[2] * e1[0] - q.T[0] * e1[2], q.T[0] * e1[1] - q.T[1] * e1[0]], w = 1.75 + 0.35 * noise(s, i, 1), R = q.r + 0.5, p = []; for (let m = 0; m <= 7; m++) { const f = -w + (2 * w * m) / 7; p.push([...add(add(c, e1, Math.cos(f) * R), e2, Math.sin(f) * R), m === 0 || m === 7 ? 0.5 : 0.92]); } if (p.some((v) => off(v) > 0)) continue; ribs[k % 2].push(tube(p, 5, 1)); } });
  O['feet-a'] = merge(ribs[0]); O['feet-b'] = merge(ribs[1]);
  // podocyte bodies with arms that reach over to the next loops
  const body = [], arms = [], nuc = [], own = []; const cand = others.map((q) => { const o = unit(sub(q, T0)); return [...add(q.slice(0, 3), o, q[3] + 3), ...o, q[4]]; }).filter((q) => len(sub(q, T0)) > 66); for (let t = 0; t < 4000 && own.length < (scar ? 17 : 46); t++) { const q = cand[Math.floor(r() * cand.length)]; if (q[5] < -0.3 || off(q) > -7 || own.some((o) => len(sub(o, q)) < 19) || (scar && noise(q[0] * 0.03, q[1] * 0.03, 8) > 0.1)) continue; own.push(q); }
  own.forEach((q, i) => { const o = q.slice(3, 6), c = q.slice(0, 3); body.push(place(ball((x, y, z) => 1 + 0.12 * noise(x * 1.6 + i, y * 1.6, z * 1.6), 4), c, [0, 0, 0], 1)); const m = body.at(-1), R = 7.2 + 1.4 * r(); for (let k = 0; k < m.P.length; k += 3) { const v = [m.P[k] - c[0], m.P[k + 1] - c[1], m.P[k + 2] - c[2]], h = dot(v, o); for (let j = 0; j < 3; j++) m.P[k + j] = c[j] + (v[j] + o[j] * h * (h > 0 ? -0.1 : -0.45)) * R; }
    nuc.push(place(nucleus(4.6, 4.2, 4, i, 0.05, 3), add(c, o, 3.6))); const near = others.filter((p) => { const d = len(sub(p, c)); return d > 11 && d < 30 && len(sub(p, T0)) > 58 && off(p) < -5; }).sort(() => r() - 0.5).slice(0, 6); for (const p of near) { const e = add(p.slice(0, 3), unit(sub(p, T0)), p[3] + 0.6), mid = add(add(c, sub(e, c), 0.5), o, 2.2); arms.push(tube([[...add(c, o, -0.5), 3.4], [...mid, 2.1], [...e, 1.2]], 9, 6)); } });
  O.podocytes = merge(body, arms); O['podocyte-nuclei'] = merge(nuc);
  // the flat cut: walls of the loops, the cells that hold them together
  const near = (x, y) => { let d = 1e9; for (const o of close) { const a = Math.hypot(o[0] - x, o[1] - y, o[2] - NOTCH.z) - o[3]; if (a < d) d = a; } return d; }, close = L.flatMap((o) => Array.from({ length: Math.floor(o.C.total) }, (_, k) => at(o, k).c)).filter((c) => Math.abs(c[2] - NOTCH.z) < 9 && NOTCH.side(c) > -12);
  const F = sheet((x, y) => [x, y, NOTCH.z + 0.3 * noise(x * 0.3, y * 0.3, 2)], (x, y) => { const d = near(x, y), s = -NOTCH.side([x, y]), R = Math.hypot(x - T0[0], y - T0[1]) - Math.sqrt(Math.max(0, (TR + 6) ** 2 - 26 ** 2)); return [d, Math.max(s, R)]; }, [T0[0] - 50, T0[0] + 90], [T0[1] - 90, T0[1] + 90], 0.6);
  O['cut-wall'] = keep(F, (q) => q(1), (q) => q(0), (q) => -q(0) - 1.5); O['cut-feet'] = keep(F, (q) => q(1), (q) => -q(0), (q) => q(0) - 1.5); O['cut-mesh'] = keep(F, (q) => q(1), (q) => 1.5 - q(0), (q) => q(0) - (scar ? 9 : 4.2));
  { const N = []; for (let i = 0; i < 900 && N.length < (scar ? 26 : 16); i++) { const x = T0[0] - 30 + 105 * r(), y = T0[1] - 78 + 150 * r(), d = near(x, y); if (d < 2.6 || d > 6 || NOTCH.side([x, y]) < 6 || Math.hypot(x - T0[0], y - T0[1]) > 66 || N.some((n) => Math.hypot(n.x - x, n.y - y) < 12)) continue; N.push({ x, y }); } O['mesh-nuclei'] = merge(N.map((n, i) => place(nucleus(3.4, 2.5, 2, i, 0.05, 3), [n.x, n.y, NOTCH.z + 0.4], [0, 0, i * 50]))); }
  const D = disc(4.5, 3), red = []; for (const o of L) for (let s = 4; s < o.C.total; s += 6.6 + 3 * r()) { const q = at(o, s), k = off(q.c); if (k < -9 || k > 2.5) continue; red.push(place(D, add(q.c.slice(0, 3), [0, 0, 1], -2.4), [90 * r(), 0, 360 * r()])); } O.red = merge(red);
  if (scar) {
    const S = []; for (const [d, R, k] of [[[0.86, 0.12, 0.42], 23, 1], [[0.5, -0.62, 0.5], 24, 2], [[0.5, 0.02, 0.86], 19, 3], [[0.92, -0.32, 0.1], 20, 4], [[0.3, -0.3, 0.7], 17, 5]]) S.push(place(ball((x, y, z) => R * (1 + 0.1 * fbm(x * 1.8 + k, y * 1.8, z * 1.8, 3)), 5), add(T0, unit(d), 74 - R))); O.scar = merge(S);
    O['scar-rings'] = merge(S.map((m, k) => { const Q = []; for (let i = 0; i < 26; i++) { const j = Math.floor(r() * (m.P.length / 3)) * 3; Q.push(place(nucleus(3, 2.2, 1.6, i + k, 0.06, 2), [m.P[j], m.P[j + 1], m.P[j + 2]], [0, 0, 180 * r()])); } return merge(Q); }));
    O['leak'] = balls(Array.from({ length: 150 }, () => { const a = -0.9 + 2.2 * r(), R = 80 + 13 * r(); return [T0[0] + R * Math.cos(-a) + 3, T0[1] + R * Math.sin(-a), T0[2] + 6 + 26 * r(), 1.5]; }), 2);
  }
}
/* the capsule: a double-walled cup, open towards the reader */
function capsule(O) {
  const m = unit([-0.1, 0.12, 1]), LIP = 30, f = (p) => dot(sub(p, C0), m) - LIP; const A = PCT.at(0), hole = (p) => { const v = sub(p, A.c); return 13.5 - len(sub(v, A.T.map((t) => t * dot(v, A.T)))) - (dot(sub(p, C0), A.T) < 0 ? 99 : 0); };
  const r = seeded(5), seeds = []; for (let i = 0; i < 120; i++) { const y = 1 - (2 * (i + 0.5)) / 120, q = Math.sqrt(1 - y * y), a = i * 2.399963; seeds.push([q * Math.cos(a), y, q * Math.sin(a)]); }
  const tile = (x, y, z) => { let a = 9, b = 9; for (const s of seeds) { const d = 1 - (s[0] * x + s[1] * y + s[2] * z); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; };
  const shell = (R, bump) => { const b = ball((x, y, z) => R + bump(x, y, z), 7); return { ...b, S: [] }; };
  const inn = shell(GR, (x, y, z) => { const [a, e] = tile(x, y, z); return 1.2 * Math.exp(-e / 0.006) - 3 * Math.exp(-a / 0.0035); }); inn.N = Array.from(inn.N, (v) => -v); { const I = inn.I; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
  O['capsule-in'] = keep(inn, (_, x, y, z) => f([x + C0[0], y + C0[1], z + C0[2]]), (_, x, y, z) => hole([x + C0[0], y + C0[1], z + C0[2]])); O['capsule-out'] = keep(shell(GR + 8, (x, y, z) => 0.8 * noise(x * 9, y * 9, z * 9)), (_, x, y, z) => f([x + C0[0], y + C0[1], z + C0[2]]), (_, x, y, z) => hole([x + C0[0], y + C0[1], z + C0[2]]));
  for (const k of ['capsule-in', 'capsule-out']) O[k] = place(O[k], C0);
  const e1 = unit([m[2], 0, -m[0]]), e2 = [m[1] * e1[2] - m[2] * e1[1], m[2] * e1[0] - m[0] * e1[2], m[0] * e1[1] - m[1] * e1[0]], c = add(C0, m, LIP), q0 = Math.sqrt(GR ** 2 - LIP ** 2), q1 = Math.sqrt((GR + 8) ** 2 - LIP ** 2); O['capsule-rim'] = sheet((a, q) => add(add(add(c, e1, Math.cos(a) * q), e2, Math.sin(a) * q), m, 0.9 * Math.sin(((q - q0) / (q1 - q0)) * PI)), null, [0, 2 * PI], [q0 - 0.4, q1], PI / 90, 0.8); O['capsule-nuclei'] = merge(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 2 * PI + 0.1 * r(), q = (q0 + q1) / 2 - 1; return place(nucleus(5, 1.9, 2, i, 0.03, 3), add(add(add(c, e1, Math.cos(a) * q), e2, Math.sin(a) * q), m, 1), [0, 0, (a * 180) / PI + 90]); }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const want = process.argv.slice(2), go = (k) => !want.length || want.includes(k);
  if (go('block')) { const O = {}; block(O, W0); await write('nephron-block', O); }
  if (go('wide')) { // the same tissue, wider, with a second nephron on the other side of the artery
    const O = {}; block(O, -680, true); const T = {}, F = {}; tubes(T); capsule(T); tuft(T, false); for (const k of ['artery', 'vein', 'dct-more', 'pct-more']) delete T[k]; for (const [k, m] of Object.entries(T)) if (m.I.length) F[k] = mirror(m);
    F.arc = merge(skin(curve(pts([[40, 503, 6, 17], [-60, 518, 6, 17], [-300, 530, 6, 16], [-700, 522, 6, 14]]), 2), { relief: (s, f) => 0.85 * Math.sin(s * 0.9 + 0.5 * Math.sin(f)), ds: 1.2 }), tube(pts([[36, 338, 8, 10], [10, 344, 0, 10], [-14, 342, 8, 9.6]]), 20, 6)); F['arc-vein'] = skin(curve(pts([[40, 546, 0, 20], [-60, 556, 0, 20], [-300, 570, 0, 18], [-700, 560, 0, 16]]), 2)); await write('nephron-wide', O); await write('nephron-far', F);
  }
  if (go('tubes')) { const O = {}; tubes(O); capsule(O); await write('nephron-tubes', O); }
  if (go('tuft')) { const O = {}; tuft(O, false); await write('nephron-tuft', O); }
  if (go('scar')) { const O = {}; tuft(O, true); await write('nephron-scar', O); }
}
