// The nerve tissue of neuron-synapse: one large nerve cell with its insulated cable, a giant contact point cut open, the next
// cell, helpers, a blood vessel and a forest of cells behind → shapes/neuron-net.glb     node scripts/illustrations/shapes/neuron-net.mjs
import { write } from './sculpt.mjs';
import { along, at, balls, branch, capsule, clamp, clock, curve, directions, fbm, flesh, merge, noise, nucleus, place, seeded, sheet, smax, smin, spines, step01, store, surface, tube, unit } from './neuron-kit.mjs';
const { add, done } = store(), log = clock();

/* ── the nerve cell ── */
const S0 = at(470, 196, 0), R0 = 34;
{
  const g = seeded(23), S = [], arms = [[100, 7.5], [62, 6.5], [138, 7], [176, 7], [214, 6.5], [252, 6], [22, 5.6]];
  for (const [deg, r] of arms) { const a = (deg * Math.PI) / 180, d = [Math.cos(a), Math.sin(a), (g() - 0.5) * 0.5]; S.push([S0.map((v, k) => v + d[k] * 14), S0.map((v, k) => v + d[k] * 40), 13, r]); branch(S, g, S0.map((v, k) => v + d[k] * 40), d, { len: deg > 200 ? 34 : 46, r, n: deg > 200 ? 3 : 4, fork: 0.62, bend: 0.5, shrink: 0.78, thin: 0.72, min: 0.9, pieces: 5 }); }
  S.push([S0, [S0[0] + 26, S0[1] - 24, 0], 16, 9], [[S0[0] + 26, S0[1] - 24, 0], [S0[0] + 46, S0[1] - 43, 2], 9, 5.4]);
  const thorn = spines(S.filter((s) => Math.hypot(s[0][0] - S0[0], s[0][1] - S0[1]) > 58), seeded(5), { gap: 8.5, rmax: 3.6, size: 1 });
  const body = (x, y, z) => Math.hypot((x - S0[0]) * 1.02, (y - S0[1]) * 0.94, z - S0[2]) - R0 - 3 * fbm(x * 0.03, y * 0.03, z * 0.03, 2);
  // the cell body is opened in front, like a bowl
  const cut = (x, y, z, d) => { const r = Math.hypot(x - S0[0], y - S0[1]); if (r > 62) return d; const w = body(x, y, z); return smax(smax(d, -(w + 5.2), 1.4), Math.min(z - 9 + (r > 40 ? (r - 40) * -2 : 0), 40 - r + 0) > 0 ? z - 9 : -99, 1); };
  add('hero', flesh([...S, ...thorn], { step: 1.15, k: 3.2, extra: body, box: [S0.map((v) => v - R0 - 14), S0.map((v) => v + R0 + 14)], cut }));
  add('hero-in', surface((x, y, z) => Math.max(body(x, y, z) + 4.6, z - 2 - 1.2 * noise(x * 0.08, y * 0.08, 3)), S0.map((v) => v - 46), [S0[0] + 46, S0[1] + 46, 8], 1.3));
  add('nucleus', surface((x, y, z) => { const d = Math.hypot(x - S0[0] + 2, y - S0[1] - 1, z - 2) - 17 - 0.6 * noise(x * 0.2, y * 0.2, z * 0.2); return smax(Math.abs(d) - 1.1, z - 9, 0.5); }, [S0[0] - 24, S0[1] - 22, -20], [S0[0] + 20, S0[1] + 24, 12], 0.7));
  add('chromatin', surface((x, y, z) => { const d = Math.hypot(x - S0[0] + 2, y - S0[1] - 1, z - 2) - 15.6; return smax(smax(d, z - 5 - 1.6 * noise(x * 0.25, y * 0.25, 4), 0.8), -(0.02 + noise(x * 0.22, y * 0.22, z * 0.22)) * 6, 1); }, [S0[0] - 22, S0[1] - 20, -18], [S0[0] + 18, S0[1] + 22, 9], 0.6));
  add('nucleolus', place(nucleus(5.4, 5.2, 5, 3, 0.05), [S0[0] - 5, S0[1] + 4, 8]));
  const h = seeded(8), rough = []; for (let i = 0; i < 700 && rough.length < 70; i++) { const a = h() * 6.283, r = 21 + 10 * h(), p = [S0[0] + r * Math.cos(a), S0[1] + r * Math.sin(a), 3 + 2 * h()]; if (rough.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 3)) rough.push([...p, 0.9 + 0.5 * h()]); } add('grains', balls(rough, 2));
  for (const [a, r, t] of [[40, 26, 120], [100, 27, 190], [165, 26, 80], [215, 26, 130], [300, 25, 40]]) { const q = (a * Math.PI) / 180; add('mito', place(tube([[-4, 0, 0, 1], [-3, 0.4, 0, 2], [0, 0, 0, 2.1], [3, -0.3, 0, 2], [4, 0, 0, 1]], 10, 4), [S0[0] + r * Math.cos(q), S0[1] + r * Math.sin(q), 5], [0, 0, t])); }
  log('nerve cell');
}
/* ── the cable and its insulation ── */
export const CABLE = [[512, 243, 2], [560, 278, 6], [622, 308, 8], [690, 328, 8], [758, 336, 6], [822, 338, 3], [868, 344, 0], [902, 362, 0]];
{
  const C = along(curve(CABLE), 2), n = C.length, rad = (i) => 4.6 + 1.2 * step01(0.82, 1, i / n) * 6; add('cable', tube(C.filter((_, i) => i % 3 === 0 || i === n - 1).map((s, i, L) => [...s.p, i / (L.length - 1) < 0.08 ? 5.6 : rad((i / (L.length - 1)) * n)]), 18, 2));
  const G = [[0.09, 0.27], [0.305, 0.485], [0.52, 0.7], [0.735, 0.885]].map(([a, b]) => [Math.round(a * n), Math.round(b * n)]);
  G.forEach(([a, b], q) => {
    const P = C.slice(a, b + 1), m = P.length, layer = (i) => 4.8 + 8.6 * Math.min(1, Math.sin((Math.min(i, m - 1 - i) / 7) * 1.2)) ** 0.7 * (Math.min(i, m - 1 - i) < 9 ? 1 : 1), full = (i) => (Math.min(i, m - 1 - i) >= 9 ? 13.4 : Math.min(13.4, layer(i)));
    if (q !== 1) { add('myelin', tube(P.map((s, i) => [...s.p, full(i) + 0.35 * Math.sin(i * 0.8)]), 26, 1)); return; }
    // one piece opened to show that it is a sheet wound round and round
    const lo = [0, 1, 2].map((k) => Math.min(...P.map((s) => s.p[k])) - 16), hi = [0, 1, 2].map((k) => Math.max(...P.map((s) => s.p[k])) + 16);
    const f = (skin) => (x, y, z) => { let d = 1e9, k = 0; for (let i = 0; i < m; i++) { const e = (P[i].p[0] - x) ** 2 + (P[i].p[1] - y) ** 2 + (P[i].p[2] - z) ** 2; if (e < d) { d = e; k = i; } } d = Math.sqrt(d); if (k === 0 || k === m - 1) { const t = P[k].t, u = (x - P[k].p[0]) * t[0] + (y - P[k].p[1]) * t[1] + (z - P[k].p[2]) * t[2]; if (Math.abs(u) > 2) return 3; } const R = full(k), w = step01(14, 22, k) * step01(m - 14, m - 22, k), a = Math.atan2(y - P[k].p[1], z - P[k].p[2]); const open = w > 0.02 ? (d > 5 ? (z - P[k].p[2]) - 13 * (1 - w) - (d - 6) * 0.95 : -9) : -9; let v = d - R; if (skin) { const g2 = ((d - 5 + (a / 6.283) * 1.75 + 17.5) % 1.75) - 0.875; v = Math.max(d - R, Math.abs(g2) - 0.52, 5 - d); } return smax(v, open, 0.3); };
    add('myelin', surface(f(false), lo, hi, 1)); void f;
    // the wound layers, seen on the cut
    for (let j = 0; j < 5; j++) { const r = 5.9 + j * 1.75; add('wraps', tube(P.slice(15, m - 15).map((s) => [s.p[0] + s.u[0] * 0, s.p[1] + r * 0.96, s.p[2] + Math.sqrt(Math.max(0, 1)) * (r - 6) * 0.95 + 0.9, 0.5]), 6, 1), tube(P.slice(15, m - 15).map((s) => [s.p[0], s.p[1] - r * 0.96, s.p[2] + (r - 6) * 0.95 + 0.9, 0.5]), 6, 1)); }
  });
  // channels that crowd in the bare gaps
  const gap = [[G[0][1], G[1][0]], [G[1][1], G[2][0]], [G[2][1], G[3][0]]]; for (const [a, b] of gap) for (let i = a + 1; i < b; i += 1) for (let j = 0; j < 9; j++) { const s = C[i], q = (j / 9) * 6.283 + (i % 2) * 0.35, d = s.u.map((v, k) => v * Math.cos(q) + s.w[k] * Math.sin(q)), p = s.p.map((v, k) => v + d[k] * 5); add('channel', tube([[...p, 0.95], [...p.map((v, k) => v + d[k] * 1.5), 1.05]], 8, 1)); }
  // the cell that wraps the cable, with an arm to every piece
  const O = at(688, 236, 10), S = [], g = seeded(31); G.forEach(([a, b]) => { const e = C[Math.round((a + b) / 2)].p, q = [e[0], e[1] + 12, e[2]], m1 = [O[0] + (q[0] - O[0]) * 0.4 + 6 * (g() - 0.5), O[1] + (q[1] - O[1]) * 0.18, 8], m2 = [O[0] + (q[0] - O[0]) * 0.82, O[1] + (q[1] - O[1]) * 0.5, 10]; S.push([O, m1, 6, 3], [m1, m2, 3, 2.2], [m2, [q[0], q[1], q[2] + 3], 2.2, 3.4], [[q[0] - 7, q[1] - 0.4, q[2] + 2], [q[0] + 7, q[1] - 0.4, q[2] + 2], 2, 2]); });
  for (const d of [[-0.8, 0.7, 0.1], [0.2, 1, 0], [0.9, 0.6, -0.1]]) branch(S, g, O, d, { len: 20, r: 4, n: 2, min: 0.7 });
  add('wrapper', flesh(S, { step: 1.1, k: 3, extra: (x, y, z) => Math.hypot(x - O[0], (y - O[1]) * 1.15, z - O[2]) - 13 - 1.4 * noise(x * 0.1, y * 0.1, z * 0.1), box: [O.map((v) => v - 18), O.map((v) => v + 18)] })); log('cable');
}
/* ── the contact point: end of the cable (above) and the next cell (below), both cut open ── */
export const B0 = at(960, 420, -20), D0 = at(962, 590, -20);
{
  const flat = (x) => B0[1] - 84 / 1.0 + 3 * Math.sin(x * 0.03), bou = (x, y, z) => { let d = (Math.hypot((x - B0[0]) / 116, (y - B0[1]) / 98, (z - B0[2]) / 96) - 1) * 96 - 4.5 * fbm(x * 0.014, y * 0.014, z * 0.014, 2); d = smin(d, capsule(x, y, z, at(902, 362, 0), [B0[0] - 34, B0[1] + 40, -10], 10, 30), 26); return smax(d, flat(x) - y, 12); };
  const spi = (x, y, z) => { let d = (Math.hypot((x - D0[0]) / 112, (y - D0[1]) / 84, (z - D0[2]) / 92) - 1) * 84 - 4 * fbm(x * 0.015 + 9, y * 0.015, z * 0.015, 2); d = smax(d, y - (flat(x) - 15 - 0.0009 * (x - D0[0]) ** 2 * 0), 9); d = smin(d, capsule(x, y, z, D0, at(1010, 700, -20), 34, 26), 24); return smin(d, capsule(x, y, z, at(820, 742, -24), at(1320, 700, -30), 38, 36), 26); };
  const TH = 5.4, wall = (f, lo, hi, st) => surface((x, y, z) => { const d = f(x, y, z); return smax(smax(d, -(d + TH), 0.8), z - 0, 0.8); }, lo, hi, st), lining = (f, lo, hi, st) => surface((x, y, z) => Math.max(f(x, y, z) + TH + 0.6, z + 16 + 5 * noise(x * 0.02, y * 0.02, 3) - 11 * step01(-26, -6, f(x, y, z))), lo, hi, st);
  const bb = [[B0[0] - 132, B0[1] - 104, -124], [B0[0] + 132, B0[1] + 118, 4]], db = [[D0[0] - 170, D0[1] - 176, -122], [D0[0] + 290, D0[1] + 90, 4]];
  add('button', wall(bou, ...bb, 1.8)); add('button-in', lining(bou, ...bb, 2.2)); add('next', wall(spi, ...db, 2)); add('next-in', lining(spi, ...db, 2.6)); log('membranes');
  // bubbles with messengers: some opened; a few already touch the membrane
  const g = seeded(12), V = [], R = 8.2, okay = (x, y) => bou(x, y, -9) < -TH - R - 1, busy = [[B0[0] + 58, B0[1] + 22, 38], [B0[0] - 56, B0[1] + 8, 30]]; const fy = (x) => flat(x) + TH + R + 0.8;
  for (const x of [-66, -45, -23, 20, 42, 64]) V.push([B0[0] + x, fy(B0[0] + x), -8, R]);
  for (let i = 0; i < 9000 && V.length < 88; i++) { const x = B0[0] + 220 * (g() - 0.5), y = B0[1] + 190 * (g() - 0.5), z = -10 - 10 * g(); if (!okay(x, y) || busy.some((b) => Math.hypot(b[0] - x, (b[1] - y) * 1.5) < b[2]) || V.some((v) => Math.hypot(v[0] - x, v[1] - y) < 2 * R + 0.6) || g() < 0.35 * step01(0, 70, y - B0[1])) continue; V.push([x, y, z, R]); }
  V.forEach(([x, y, z, r], i) => bubble([x, y, z], r, i % 3 !== 1, i)); log(`bubbles ${V.length}`);
  // three are letting go: an open cup in the membrane, the messengers falling out
  const drops = []; for (const [dx, n] of [[-2, 26]]) { const x0 = B0[0] + dx, y0 = flat(x0) + TH * 0.5 + 5; add('release', surface((x, y, z) => { const d = Math.hypot(x - x0, y - y0 - 1, z + 6) - R; return smax(smax(Math.abs(d) - 1.1, z + 3, 0.4), y0 - 4 - y, 0.6); }, [x0 - 12, y0 - 12, -18], [x0 + 12, y0 + 14, 0], 0.7)); for (let i = 0; i < n; i++) drops.push([x0 + 11 * (g() - 0.5), y0 + 5 - 7 * g(), 1 + 3 * g(), 1.15]); }
  for (let i = 0; i < 120; i++) { const a = (g() + g() + g() - 1.5) * 1.1, x = B0[0] + a * 92; drops.push([x, flat(x) - 2.5 - 11 * g(), -2 - 26 * g(), 1.15 + 0.2 * g()]); } add('messenger', balls(drops, 2));
  // calcium gates in the upper membrane, receivers in the lower one with their dense plate, pumps at the rim
  for (let j = 0; j < 3; j++) for (const x of [-56, -34, -12, 12, 31, 53]) { const X = B0[0] + x, z = -3 - j * 24, y = flat(X); add('gate', tube([[X - 2, y - 1.5, z, 1.7], [X - 2, y + TH + 2, z, 2.1]], 9, 2), tube([[X + 2, y - 1.5, z, 1.7], [X + 2, y + TH + 2, z, 2.1]], 9, 2)); }
  for (let j = 0; j < 5; j++) for (let i = -5; i < 6; i++) { const X = D0[0] + i * 13.4 + (j % 2) * 6, z = -4 - j * 15, y = flat(X) - 15.5; const k = (i + j * 2 + 20) % 4 === 0 ? 'receiver-b' : 'receiver'; add(k, balls([[X - 2.6, y + 5.4, z, 2.9], [X + 2.6, y + 5.4, z, 2.9], [X, y + 8.4, z - 1, 2.7]], 2), tube([[X - 1.7, y - TH, z, 1.6], [X - 1.7, y + 4, z, 1.6]], 8, 1), tube([[X + 1.7, y - TH, z, 1.6], [X + 1.7, y + 4, z, 1.6]], 8, 1)); }
  add('plate', surface((x, y, z) => { const t = flat(x) - 15 - TH - y; return smax(Math.abs(t - 5) - 4 - 1.6 * noise(x * 0.2, y * 0.2, z * 0.2), smax(Math.abs(x - D0[0]) - 80, z + 6, 3), 3); }, [D0[0] - 92, flat(0) - 44, -80], [D0[0] + 92, flat(0) - 8, 0], 1.3));
  for (const x of [-96, -84, 84, 96]) for (const z of [-6, -26]) { const X = B0[0] + x, y = flat(X) + 9 + Math.abs(Math.abs(x) - 84) * 0.9; add('pump', balls([[X, y - 3, z, 4], [X + 1, y + 3, z, 3.6]], 2)); }
  // power stations, tracks
  mito([B0[0] + 58, B0[1] + 22, -15], 24, [0, 0, 14]); mito([B0[0] - 56, B0[1] + 8, -15], 19, [0, 0, 68]); mito([D0[0] - 48, D0[1] - 34, -18], 20, [0, 0, -20]);
  for (const o of [-6, 1, 8]) add('track', tube(curve([[868, 344 + o * 0.6, -2], [900, 358 + o, -6], [922, 376 + o * 1.3, -10], [942, 402 + o * 1.6, -14]]).map((p) => [...p, 1.3]), 8, 6));
  { const h = seeded(44), A = []; for (let i = 0; i < 46; i++) { const x = D0[0] + 150 * (h() - 0.5), y = D0[1] - 18 + 70 * (h() - 0.5), a = h() * 3.14, l = 16 + 20 * h(), p = [x, y, -15 - 6 * h()], q = [x + l * Math.cos(a), y + l * Math.sin(a), p[2]]; if (spi(...p) < -12 && spi(...q) < -12) A.push(tube([[...p, 0.75], [...q, 0.75]], 6, 1)); } add('scaffold', ...A); }
  log('contact');
}
function bubble(p, r, open, i) {
  const g = seeded(i * 71 + 3); add('bubble', open ? surface((x, y, z) => { const d = Math.hypot(x - p[0], y - p[1], z - p[2]) - r; return smax(Math.abs(d + 0.9) - 0.9, z - p[2] - 2.2, 0.4); }, p.map((v) => v - r - 1), [p[0] + r + 1, p[1] + r + 1, p[2] + 4], 0.85) : place(nucleus(r, r, r, i, 0, 3), p));
  if (open) { const B = []; for (let k = 0; k < 400 && B.length < 13; k++) { const a = g() * 6.283, q = (r - 3.2) * Math.sqrt(g()), b = [p[0] + q * Math.cos(a), p[1] + q * Math.sin(a), p[2] + 1.2 * g()]; if (B.every((o) => Math.hypot(o[0] - b[0], o[1] - b[1]) > 2)) B.push([...b, 1.15]); } add('messenger', balls(B, 2)); }
}
function mito(p, L, rot) {
  const r = L * 0.52, e = (x, y, z) => capsule(x, y, z, [-L + r, 0, 0], [L - r, 0.06 * L, 0], r), sh = surface((x, y, z) => smax(Math.abs(e(x, y, z) + 0.8) - 0.8, z - 1, 0.4), [-L - 3, -r - 4, -r - 3], [L + 3, r + 5, 3], 0.9), cr = surface((x, y, z) => { const w = Math.abs((((x + 200 + Math.sin(y * 0.5)) % 5.2) + 5.2) % 5.2 - 2.6) - 0.85, side = Math.floor((x + 200) / 5.2) % 2 ? y - r * 0.45 : -y - r * 0.45; return smax(smax(e(x, y, z) + 2, w, 0.5), Math.max(side, z - 0.2), 0.5); }, [-L - 3, -r - 4, -r - 3], [L + 3, r + 5, 3], 0.75); add('mito-shell', place(sh, p, rot)); add('mito-fold', place(cr, p, rot));
}
/* ── the forest: other nerve cells, near to far, star-shaped helpers and a blood vessel ── */
{
  const g = seeded(61), cell = (part, x, y, z, s, n, seed, turnBy = 0) => { const h = seeded(seed * 97 + 11), c = at(x, y, z), S = [], N = 6 + Math.floor(h() * 2); for (let i = 0; i < N; i++) { const a = ((i + 0.6 * h()) / N) * 6.283 + turnBy, d = [Math.cos(a), Math.sin(a), (h() - 0.5) * 0.7]; branch(S, h, c.map((v, k) => v + d[k] * 11 * s), d, { len: (34 + 22 * h()) * s, r: 5.6 * s, n, fork: 0.6, bend: 0.55, shrink: 0.78, thin: 0.7, min: 0.8, pieces: 4 }); }
    const a = h() * 6.283, P = [[...c]]; let q = c, w = a; for (let i = 0; i < 12; i++) { w += (h() - 0.5) * 0.7; q = [q[0] + 38 * s * Math.cos(w), q[1] + 38 * s * Math.sin(w), q[2] + 6 * (h() - 0.5)]; P.push(q); } for (let i = 0; i < 12; i++) S.push([P[i], P[i + 1], i ? 2.1 * s : 4 * s, 2 * s]);
    add(part, flesh(S, { step: s > 0.75 ? 1.7 : 2.2, k: 3, extra: (X, Y, Z) => Math.hypot(X - c[0], (Y - c[1]) * 0.94, Z - c[2]) - 20 * s - 2 * noise(X * 0.06, Y * 0.06, Z * 0.06), box: [c.map((v) => v - 24 * s), c.map((v) => v + 24 * s)] })); };
  [[372, 470, -130, 0.95, 21], [560, 560, -90, 1, 22], [1120, 250, -150, 0.95, 24], [806, 180, -160, 0.85, 25], [330, 60, -150, 0.8, 26], [760, 610, -130, 0.85, 34], [1180, 80, -170, 0.9, 35]].forEach(([x, y, z, s, q], i) => cell('mid', x, y, z, s, 3, q, i));
  [[640, 90, -260, 0.75, 27], [930, 110, -280, 0.72, 28], [470, 420, -270, 0.72, 29], [690, 460, -280, 0.72, 30], [1060, 400, -270, 0.75, 31], [300, 270, -270, 0.7, 32], [420, 620, -260, 0.7, 33], [1240, 330, -270, 0.75, 36], [880, 640, -260, 0.7, 37], [230, 520, -270, 0.7, 38], [560, 300, -290, 0.7, 39], [1050, 60, -290, 0.65, 40]].forEach(([x, y, z, s, q], i) => cell('far', x, y, z, s, 3, q, i * 2)); log('forest');
  // star-shaped helpers whose feet sit on the vessel
  const VS = [[1230, -40, -120], [1190, 60, -120], [1150, 160, -124], [1160, 270, -128], [1200, 370, -124], [1190, 480, -120], [1150, 580, -120], [1160, 720, -120]]; const V = along(curve(VS), 6); add('vessel', tube(V.map((s, i) => [...s.p, 25 + 1.2 * Math.sin(i * 0.5)]), 30, 1)); { const h = seeded(3); for (let i = 3; i < V.length - 2; i += 9) { const s = V[i], q = 0.6 + 1.6 * h(), d = s.u.map((v, k) => v * Math.cos(q) + s.w[k] * Math.sin(q)); void d; add('vessel-cell', place(nucleus(4.2, 11, 3.4, i, 0.04), [s.p[0] - 8 + 12 * h(), s.p[1], s.p[2] + 24])); } }
  for (const [x, y, z, foot, seed] of [[1078, 300, -60, [1140, 268, -100], 51], [1096, 620, -40, [1150, 580, -90], 52], [610, 440, -110, null, 53], [360, 330, -110, null, 54], [850, 60, -120, null, 55]]) { const h = seeded(seed), c = at(x, y, z), S = []; for (let i = 0; i < 9; i++) { const a = ((i + 0.5 * h()) / 9) * 6.283; branch(S, h, c, [Math.cos(a), Math.sin(a), (h() - 0.5) * 0.8], { len: 26 + 10 * h(), r: 4, n: 3, fork: 0.7, bend: 0.7, shrink: 0.7, thin: 0.66, min: 0.55, pieces: 4 }); } if (foot) { const f = at(...foot); S.push([c, f, 4, 3], [f, [f[0] + 3, f[1] + 12, f[2]], 5, 3], [f, [f[0] + 3, f[1] - 12, f[2]], 5, 3]); } add('star', flesh(S, { step: 1.5, k: 3, extra: (X, Y, Z) => Math.hypot(X - c[0], Y - c[1], Z - c[2]) - 10, box: [c.map((v) => v - 14), c.map((v) => v + 14)] })); }
  add('ground', sheet((x, y) => [x, y, -400 + 16 * fbm(x * 0.012, y * 0.014, 2, 3) + 3 * noise(x * 0.05, y * 0.05, 5)], null, [-760, 780], [-520, 470], 5)); log('helpers and vessel');
  void g; void clamp; void directions; void unit; void merge;
}
/* ── the brake: a small cell whose endings sit on the big cell body ── */
{ const h = seeded(9), c = at(610, 118, 14), S = []; for (const a of [0.6, 1.5, 2.4, -0.4]) branch(S, h, c, [Math.cos(a), Math.sin(a), 0.1], { len: 24, r: 3.6, n: 3, min: 0.8, bend: 0.6 }); add('brake', flesh(S, { step: 1.2, k: 3, extra: (X, Y, Z) => Math.hypot(X - c[0], Y - c[1], Z - c[2]) - 13 - noise(X * 0.1, Y * 0.1, Z * 0.1), box: [c.map((v) => v - 17), c.map((v) => v + 17)] }));
  const ends = [[497, 163, 14], [506, 178, 16], [508, 196, 16], [486, 154, 12]], hub = at(556, 146, 18); add('brake', tube([[...c, 5], [c[0] - 26, c[1] - 14, 18, 2.6], [...hub, 2.4]], 12, 8)); ends.forEach((e, i) => { const p = at(...e); add('brake', tube([[...hub, 2.2], [(hub[0] + p[0]) / 2 + 3, (hub[1] + p[1]) / 2 + (i - 1.5) * 5, 20, 1.8], [p[0] + 5, p[1] + 2, p[2] + 2, 2], [...p, 4.4], [p[0] - 2.4, p[1] - 1, p[2] - 1, 3.4]], 12, 8)); }); log('brake cell'); }
await write('neuron-net', done()); log('written');
