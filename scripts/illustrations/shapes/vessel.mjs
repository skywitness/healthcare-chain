/**
 * A long cut-open vessel (1 unit = 0.5 µm; x to the right = with the blood): a tumour pushes in at the upper left, liver tissue
 * lies at the lower right with one cancer cell squeezing out and a young colony. Also free cells: a clump of travelling cancer
 * cells with platelets, a single one, and a dying one. → research/evidence/anatomy/shapes/vessel.glb   node scripts/illustrations/shapes/vessel.mjs
 */
import { join, place, smax, smin, surface, tube, write } from './sculpt.mjs';
import { ball, bump, clamp, classes, fbm, keep, lumpyCell, noise, nucleus, seeded, sheet, step01, voronoi } from './tissue-kit.mjs';

const X0 = -24, X1 = 386, R = 28, WALL = 4.6, parts = {}, rnd = seeded(515);
const CY = (x) => -13 + 25 * step01(95, 270, x) + 1.6 * Math.sin(x * 0.045);
const IN = [58, 11], OUT = [240, 9.5]; // where cells pass the wall: [x, half width], above and below

/* ── front cells: tumour (class 1), liver (class 0) ── */
const seeds = [], put = (test, gap, k, n = 26000, box = [X0 - 20, X1 + 20, -178, 178]) => { const own = []; for (let i = 0; i < n; i++) { const x = box[0] + (box[1] - box[0]) * rnd(), y = box[2] + (box[3] - box[2]) * rnd(); if (test(x, y) && own.every((q) => Math.hypot(q[0] - x, q[1] - y) > gap) && seeds.every((q) => Math.hypot(q[0] - x, q[1] - y) > gap * 0.8)) own.push([x, y, k]); } seeds.push(...own); };
const top = (x) => CY(x) + R + WALL, low = (x) => CY(x) - R - WALL;
// the way in and the way out, cell by cell: [x, y, radius]
const ENTRY = [[58, top(58) + 9, 13], [60, top(58) - 12, 14.5]];
const EXIT = [[238, low(238) + 12.5, 13], [242, low(238) - 11, 12.5], [214, -98, 11.5]]; // the last one: a single cell that stays quiet
const COLONY = [[312, -64, 12.5], [329, -72, 12], [299, -77, 12.5], [316, -84, 13], [333, -90, 12], [303, -98, 12], [320, -104, 12.5]];
for (const [x, y] of [...ENTRY, ...EXIT, ...COLONY]) seeds.push([x, y, 1]);
const tumourEdge = (x, y) => { const e = 94 + 17 * Math.sin(y * 0.05 + 1) + (y - 40) * 0.25; return Math.max(x - e, top(x) + 3 + 2.5 * Math.sin(x * 0.12) - y); };
const liverEdge = (x, y) => Math.max(186 + 11 * Math.sin(y * 0.05 + 0.6) - x - (y + 40) * 0.3, y - low(x) + 5.5);
// sinusoids: thin blood channels between the liver plates
const SIN = [[[206, -30], [212, -56], [234, -72], [238, -98], [230, -126], [236, -180]], [[268, -24], [274, -50], [270, -76], [280, -104], [272, -132], [280, -180]], [[366, -20], [358, -50], [362, -84], [350, -114], [356, -180]], [[272, -132], [300, -130], [326, -134], [354, -128]]];
const chan = (x, y) => { let d = 99; for (const c of SIN) for (let i = 0; i < c.length - 1; i++) { const [a, b] = c[i], [p, q] = c[i + 1], t = clamp(((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) ** 2 + (q - b) ** 2), 0, 1); d = Math.min(d, Math.hypot(x - a - (p - a) * t, y - b - (q - b) * t)); } return d - 5.8 - 1 * noise(x * 0.09, y * 0.09, 3); };
put((x, y) => tumourEdge(x, y) < -9, 21, 1);
put((x, y) => liverEdge(x, y) < -13 && chan(x, y) > 8.5 && COLONY.every((c) => Math.hypot(c[0] - x, c[1] - y) > 27) && EXIT.every((c) => Math.hypot(c[0] - x, c[1] - y) > 22), 31, 0);
const vf = voronoi(seeds, 36), cls = classes(seeds, 2, 2, 36);
const blob = (L, k) => (x, y) => { let d = 99; for (const [a, b, r] of L) d = smin(d, Math.hypot(x - a, y - b) - r - 1.1 * noise(x * 0.12, y * 0.12, a), k); return d; };
const entry = blob(ENTRY, 5), exit = blob(EXIT, 5), colony = blob(COLONY, 6);
const dom = (x, y) => { const c = vf(x, y), e = Math.max(c.e, 0); const rim = 3.2 * (1 - Math.exp(-e / 4)); const t = tumourEdge(x, y) - rim - 1; const l = Math.max(liverEdge(x, y), -chan(x, y)) - 0.5 * rim; return Math.min(smin(t, entry(x, y), 5), Math.min(l, colony(x, y)), exit(x, y)); };
{
  const memo = new Map(), at = (x, y) => { const k = Math.round(x * 8) * 65536 + Math.round(y * 8) + 32768; let r = memo.get(k); if (!r) { const d = dom(x, y), c = vf(x, y), k1 = seeds[c.i][2]; memo.set(k, (r = [d, smax((k1 ? 1.35 : 1.1) - c.e, d + 2.2, 6), k1])); } return r; };
  const z = (x, y) => { const [d, i, k] = at(x, y); const bowl = -(k ? 15 : 13) * step01(0.9, -7, i) - 0.8 * noise(x * 0.24, y * 0.24, 7) * step01(-1, -6, i); return Math.max(-20, bowl + (d > -1.8 ? -0.95 * (d + 1.8) ** 2 : 0)); };
  const S = sheet((x, y) => [x, y, z(x, y)], (x, y) => { const f = at(x, y); return [f[0] - 2, f[1] + 0.5, ...cls(x, y)]; }, [X0, X1], [-172, 172], 0.78);
  ['liver', 'tumour'].forEach((n, q) => { parts[`wall-${n}`] = keep(S, (s) => s(0), (s) => s(2 + q), (s) => -s(1)); parts[`cell-${n}`] = keep(S, (s) => s(0), (s) => s(2 + q), (s) => s(1)); });
  const nl = [], nt = [], nd = [], mi = [], ve = []; const M = ball((a, b, c) => [a * 3.6 * (1 - 0.1 * Math.cos(a * 14)), b * 1.45 * (1 + 0.12 * Math.sin(a * 14)), c * 1.45 * (1 + 0.12 * Math.sin(a * 14))], 3), V = ball(() => 1, 3);
  seeds.forEach(([x, y, k], n) => {
    if (x < X0 - 6 || x > X1 + 6 || Math.abs(y) > 176) return; const own = [];
    if (!k) { const two = n % 5 === 2; for (const s of two ? [-1, 1] : [0]) { nl.push(place(nucleus(6.4, 6.4, 6, n + s, 0.04), [x + s * 7, y + s * 2, -7.5])); own.push([x + s * 7, y + s * 2, 9]); } }
    else { own.push([x, y, 10]); if (n % 8 === 5) nd.push(...[-1, 1].map((q) => place(join(...[-1, 0, 1].map((w) => place(nucleus(1.8, 3.2, 2, n + w + q, 0.4, 3), [q * 3.4, w * 3.3, 0]))), [x, y, -6], [0, 0, 36 * (n % 5)]))); else nt.push(place(nucleus(6.6 + 2 * rnd(), 6 + 1.8 * rnd(), 6.4, n, 0.34), [x, y, -7.4], [0, 0, 180 * rnd()])); }
    const want = k ? 9 : 20; for (let i = 0; i < 170 && own.length < want; i++) { const px = x + 40 * (rnd() - 0.5), py = y + 40 * (rnd() - 0.5), f = at(px, py); if (f[1] > -3.4 || seeds[vf(px, py).i][0] !== x || own.some((o) => Math.hypot(o[0] - px, o[1] - py) < (o[2] ?? 4.4))) continue; own.push([px, py]); (own.length % 3 ? mi : ve).push(own.length % 3 ? place(M, [px, py, -11], [0, 0, 180 * rnd()]) : place(V, [px, py, -11], [0, 0, 0], 1.1 + (k ? 0.8 : 1.6) * rnd())); }
  });
  parts['nuclei-liver'] = join(...nl); parts['nuclei-tumour'] = join(...nt, ...nd); parts.mitochondria = join(...mi); parts.vesicles = join(...ve);
}
/* ── the vessel ── */
{
  const r = seeded(31), cells = []; for (let x = -90; x < 440; x += 46) for (let k = -1; k < 14; k++) cells.push([x + (k % 2) * 23 + 10 * (r() - 0.5), (k * 16 + 4 * (r() - 0.5)) * 2.1]); const vv = voronoi(cells, 46);
  const shell = (x, y, z) => { const cy = CY(x), q = Math.hypot(y - cy, z); if (q > R + 9 || q < R - 8) return Math.max(q - R - WALL, R - q); const a = (Math.atan2(y - cy, -z) + 3.1416) * R, c = vv(x + 5 * noise(a * 0.12, x * 0.04, 1), (a + 3 * noise(x * 0.09, a * 0.08, 4)) * 2.1), inner = R + 0.8 - 1.2 * (1 - Math.exp(-Math.max(c.e, 0) / 1.8)) - 3.8 * Math.exp(-((c.d / 11) ** 2)), outer = R + WALL + 0.5 * fbm(x * 0.3, y * 0.6, z * 0.6, 2) + 0.4 * Math.sin(x * 0.7 + noise(x * 0.1, y * 0.1, z * 0.1)); const h1 = y > cy ? 0.6 * (IN[1] - Math.hypot(x - IN[0], z * 0.9)) : -9, h2 = y < cy ? 0.6 * (OUT[1] - Math.hypot(x - OUT[0], z * 0.9)) : -9; return smax(smax(q - outer, inner - q, 0.7), Math.max(h1, h2), 2.4); };
  const m = { ...surface((x, y, z) => smax(shell(x, y, z), z - 0.5, 1), [X0, -52, -37], [X1, 52, 3], 0.92), S: [] }; const rad = (x, y, z) => Math.hypot(y - CY(x), z);
  parts['vessel-in'] = keep(m, (_, x, y, z) => rad(x, y, z) - R - 1.7); parts['vessel-out'] = keep(m, (_, x, y, z) => -(rad(x, y, z) - R - 1.7));
  // new thin vessels growing to the tumour and to the colony
  const cap = (pts, rr) => tube(pts.map((p) => [...p, rr + 0.7 * noise(p[0], p[1], 3)]), 18, 12);
parts.sprouts = join(cap([[132, top(132) - 3, -12], [137, 40, -16], [126, 58, -20], [134, 80, -24], [120, 100, -28], [128, 132, -30], [112, 190, -32]], 5.2), cap([[137, 40, -16], [156, 54, -24], [180, 52, -26], [206, 66, -30], [236, 62, -30], [270, 78, -34], [310, 72, -34], [400, 96, -36]], 4.4), cap([[338, low(338) + 3, 1], [343, -30, 1.5], [334, -40, 2], [341, -50, 2], [331, -58, 1.5], [334, -66, 0]], 3.2));
}
/* ── connective tissue ── */
{
  parts.stroma = sheet((x, y) => [x, y, -66 + 11 * fbm(x * 0.018, y * 0.04, 2, 3) + 1.4 * noise(x * 0.06, y * 0.16, 5)], null, [X0, X1], [-215, 215], 1.8);
  const r = seeded(77), A = [], B = [], C = [];
  for (let i = 0; i < 560; i++) { const x0 = X0 - 40 + (X1 - X0 + 60) * r(), y0 = 200 * (2 * r() - 1), z0 = -58 + 50 * r(), L = 70 + 150 * r(), tilt = 1.1 * (r() - 0.5), am = 2 + 8 * r(), f = 0.02 + 0.045 * r(), ph = r() * 6, w = 0.7 + 1.9 * r() ** 2, n = Math.ceil(L / 8), p = []; let ok = true;
    for (let k = 0; k <= n; k++) { const s = (k / n) * L, x = x0 + s * Math.cos(tilt), y = y0 + s * Math.sin(tilt) + am * Math.sin(s * f * 2 + ph), z = Math.min(-2, z0 + 4 * Math.sin(s * f + ph * 2)), cy = CY(x); if (Math.hypot(y - cy, z) < R + WALL + w + 1 || Math.abs(y - cy) < R + 5 || (z > -24 && dom(x, y) < 5)) { ok = false; break; } p.push([x, y, z, w]); }
    if (ok) (z0 > -24 && i % 2 ? C : i % 3 ? A : B).push(tube(p, w > 1.4 ? 10 : 8, 3)); }
  parts['fibres-a'] = join(...A); parts['fibres-b'] = join(...B); parts['fibres-c'] = join(...C);
  const F = [], FN = []; [[168, 44, -10, 12], [228, 82, -14, 10], [300, 58, -10, -6], [346, 96, -14, 14], [150, 108, -14, 24], [262, 118, -12, -14], [30, -76, -10, 7], [104, -66, -14, -9], [146, -98, -10, 12], [60, -112, -14, -12], [168, -58, -14, 14], [2, -128, -12, 10], [196, 140, -14, 8], [110, -146, -14, 6], [330, 150, -14, -8]].forEach(([x, y, z, a], i) => { F.push(place(ball((u, v, w) => { const t = Math.abs(u), k = 1 - 0.74 * t; return [u * 33, v * 6.4 * k + 2.8 * Math.sin(u * 3 + i), w * 5 * k]; }, 5), [x, y, z], [0, 0, a])); FN.push(place(nucleus(8.4, 3.7, 4, i + 60, 0.05), [x, y + 0.4, z + 2.6], [0, 0, a])); });
  parts.fibroblasts = join(...F); parts['fibroblast-nuclei'] = join(...FN);
}
{
  const T = (R0, s) => ball((x, y, z) => R0 * (1 + 0.05 * noise(x * 13 + s, y * 13, z * 13) + 0.09 * fbm(x * 2 + s, y * 2, z * 2, 2)), 5);
  parts['t-cells'] = join(...[[130, 56, -10], [150, 76, -14], [128, 100, -12], [178, 92, -18], [112, 30, -14], [146, -70, -16], [178, -112, -14]].map(([x, y, z], i) => place(T(7.6, i), [x, y, z])));
  parts.sinusoid = keep(sheet((x, y) => [x, y, -19 + 5 * step01(-3, 1.5, chan(x, y)) - 1.4 * noise(x * 0.08, y * 0.08, 9)], (x, y) => [Math.max(chan(x, y) - 5, liverEdge(x, y) + 1)], [X0, X1], [-172, -10], 1), (s) => s(0));
  const disc = ball((x, y, z) => { const q = Math.hypot(x, z), k = 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.16 + 1.3 * q * q - 0.55 * q ** 4) * 1.9; return [x * 7.4, Math.sign(y) * Math.max(k, 0.02) * 7.4, z * 7.4]; }, 5), r = seeded(12), D = [];
  for (const c of SIN) for (let i = 0; i < c.length - 1; i++) for (const t of [0.3, 0.8]) { const x = c[i][0] + (c[i + 1][0] - c[i][0]) * t, y = c[i][1] + (c[i + 1][1] - c[i][1]) * t; if (y > low(x) - 9 || y < -170) continue; D.push(place(disc, [x + r() - 0.5, y, -11], [50 + 60 * r(), 40 * r(), 140 * r() - 70], 0.8)); }
  parts['sinus-red'] = join(...D);
}
/* ── free cells ── */
{
  const stuck = (list, n, seed) => { const r = seeded(seed), out = []; for (let i = 0; i < 400 && out.length < n; i++) { const [cx, cy, cz, R0] = list[Math.floor(r() * list.length)], u = 2 * r() - 1, a = r() * 6.28, s = Math.sqrt(1 - u * u), d = [s * Math.cos(a), u, Math.abs(s * Math.sin(a))], p = [cx + d[0] * R0 * 1.05, cy + d[1] * R0 * 1.05, cz + d[2] * R0 * 1.05]; if (list.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < q[3] * 0.97) || out.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < 5.4)) continue; out.push([...p, d]); } return join(...out.map(([x, y, z, d], i) => { const e = Math.hypot(d[0], d[1]) || 1; return place(ball((u, v, w) => { const s = 1 + 0.2 * noise(u * 3 + i, v * 3, w * 3), sp = Math.max(0, noise(u * 2.8 + i * 3, v * 2.8, w * 2.8) - 0.3) * 0.9; return [u * 3.2 * (s + sp), v * 1.5 * s, w * 3.2 * (s + sp)]; }, 4), [x, y, z], [Math.asin(clamp(d[2], -1, 1)) * 57.3, 0, (Math.atan2(d[1], d[0]) * 57.3 - 90) * Math.min(1, e)]); })); };
  const cl = [[0, 0, 0, 18.5], [27, 9, -4, 17], [14, -23, -3, 17.5], [-24, -14, -7, 16]]; parts.clump = join(...cl.map(([x, y, z, R0], i) => place(lumpyCell(R0 * 0.86, 5 + i, 6, 3, 0.05), [x, y, z]))); parts['clump-platelets'] = stuck(cl, 26, 4);
  parts.single = lumpyCell(16.5, 23, 6, 12, 0.05); parts['single-platelets'] = stuck([[0, 0, 0, 18.5]], 10, 8);
  const r = seeded(6); parts.dying = join(ball((x, y, z) => 13.5 * (1 + 0.1 * fbm(x * 2, y * 2, z * 2, 2) + 0.2 * Math.abs(noise(x * 3.4, y * 3.4, z * 3.4))), 6), ...Array.from({ length: 24 }, (_, i) => { const u = 2 * r() - 1, a = r() * 6.28, s = Math.sqrt(1 - u * u), q = i < 15 ? 13.5 + 2 * r() : 19 + 9 * r(), R0 = i < 15 ? 3 + 3.4 * r() : 1.4 + 2 * r(); return place(ball((x, y, z) => R0 * (1 + 0.08 * noise(x * 3 + i, y * 3, z * 3)), 4), [s * Math.cos(a) * q, u * q, s * Math.sin(a) * q]); }));
}
if (process.argv[1].endsWith('vessel.mjs')) await write('vessel', parts);
