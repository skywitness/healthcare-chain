/**
 * A block of living tissue, cut open at z = 0 (1 unit = 0.5 µm): one layer of epithelium on its basement membrane, connective
 * tissue with collagen, a small vessel. From left to right a first changed cell, a clone, carcinoma in situ, and a tumour that
 * breaks through the membrane and reaches the vessel. → research/evidence/anatomy/shapes/tissue.glb   node scripts/illustrations/shapes/tissue.mjs
 */
import { join, place, smax, smin, surface, tube, write } from './sculpt.mjs';
import { ball, bump, clamp, classes, fbm, keep, lumpyCell, noise, nucleus, seeded, sheet, step01, voronoi } from './tissue-kit.mjs';

const X0 = -40, X1 = 560, HT = 38, parts = {};
const rnd = seeded(20261);
/** height of the basement membrane */
const base = (x, z) => 5 * Math.sin(x * 0.0165 + 0.6) + 2.4 * Math.sin(x * 0.041 + z * 0.02) + 30 * step01(-60, -300, z) * (0.5 + 0.5 * Math.sin(x * 0.012 + 2.2)) + 13 * step01(-40, -120, z) * Math.sin(z * 0.042 + x * 0.013 + 1.4);
// tumour footprints: [x, z, radius x, radius z, height, stage]
const MOUNDS = [[213, -12, 31, 26, 13, 1], [303, -26, 47, 52, 52, 2], [416, -34, 60, 66, 60, 3]];
const mound = (x, z) => { let h = 0; for (const [a, b, p, q, H] of MOUNDS) { const r = Math.hypot((x - a) / p, (z - b) / q); h = Math.max(h, H * (1 - step01(0.25, 1.12, r))); } return h - 15 * bump(x, 424, 15) * bump(z, -4, 26); };
const CORE = 0.62;
const stage = (x, z) => { for (let k = 2; k >= 0; k--) { const [a, b, p, q, , s] = MOUNDS[k]; if (Math.hypot((x - a) / p, (z - b) / q) < 1) return s; } return Math.hypot(x - 128, z + 8) < 9 ? 1 : 0; };

/* ── landscape of cell tops ── */
const tops = []; // [x, z, stage, lift]
for (let x = X0 - 30; x < X1 + 30; x += 19.5) tops.push([x + 2.4 * (rnd() - 0.5), -8, 0, 0]);
for (let j = 1; j < 23; j++) for (let x = X0 - 30 + (j % 2) * 9.8; x < X1 + 30; x += 19.5) tops.push([x + 4.5 * (rnd() - 0.5), -8 - j * 16.6 + 4 * (rnd() - 0.5), 0, 0]);
for (const t of tops) { t[2] = stage(t[0], t[1]); if (t[2] > 1) { t[0] += 9 * (rnd() - 0.5); t[1] += 7 * (rnd() - 0.5); } t[3] = [0.8, 2.4, 7, 10][t[2]] * (rnd() - 0.4); }
const vt = voronoi(tops, 22);
const top = (x, z) => { const c = vt(x, z), s = tops[c.i], k = s[2], A = [5.5, 7, 10.5, 12][k]; const e = Math.max(c.e, 0); return base(x, z) + HT + CORE * mound(x, z) + (k > 1 ? 0.3 : 1) * s[3] * (1 - Math.exp(-e / 2.4)) + A * (1 - Math.exp(-e / [2.6, 3, 3.8, 4][k])) + (k > 1 ? 1.5 * fbm(x * 0.22, z * 0.22, k, 3) : 0.55 * noise(x * 0.95, z * 0.95, 1) * step01(-1, -9, z)) - 11 * step01(4, 20, mound(x, z)) * step01(-26, -9, z); };
const topClass = classes(tops, 2, 4);
{
  const S = sheet((x, z) => [x, top(x, z), z], (x, z) => [...topClass(x, z), x < 150 ? -1 : z + 8.5, Math.min(mound(x, z) - 0.8, z + 8.5)], [X0, X1], [-330, 0], 0.75, 0.9, true);
  ['normal', 'clone', 'insitu', 'tumour'].forEach((n, q) => (parts[`top-${n}`] = keep(S, (s) => s(q), (s) => s(q ? 4 : 5))));
}

/* ── front face: cells cut open ── */
const GAP = [405, 437]; // where the membrane is broken
const seeds = []; // [x, y, stage]
const front = (x) => top(x, -0.5);
const env = (x) => base(x, 0) + HT + mound(x, 0);
for (const t of tops.filter((q) => q[1] === -8 && q[2] === 0 || (q[1] === -8 && Math.abs(q[0] - 128) < 11))) seeds.push([t[0], base(t[0], 0) + 22, t[2]]);
for (const [a, , p, , , s] of MOUNDS) { // piled-up cells: rejection sampling, spacing by stage
  const own = [], gap = [0, 14.5, 17, 18.5][s], lo = a - p * 0.98, hi = a + p * 0.98;
  for (let n = 0; n < 9000; n++) { const x = lo + (hi - lo) * rnd(), y0 = base(x, 0) + 7, y1 = env(x) - 5, y = y0 + (y1 - y0) * rnd(); if (own.every((q) => Math.hypot((q[0] - x) * (s === 1 ? 1.15 : 1), (q[1] - y) * (s === 1 ? 0.72 : 1)) > gap) && seeds.every((q) => Math.abs(q[0] - x) > 9 || q[2] > 0)) own.push([x, y, s, 1]); }
  seeds.push(...own);
}
// invading nest and single cells below the membrane: [x, y, radius]
export const NEST = [[421, -2, 13], [414, -17, 11], [430, -20, 12], [443, -33, 10.5], [420, -35, 12], [405, -38, 11], [396, -52, 10.5], [413, -54, 10], [400, -74, 11.8]];
export const LONE = [[467, -25, 8.8], [377, -28, 8.6]];
const ARMS = [[468, -27, 478, -38, 5.2, 2.2], [477, -37, 486, -39, 2, 0.9], [477, -37, 480, -45, 1.8, 0.8], [465, -23, 455, -14, 4, 1], [377, -31, 384, -47, 5.4, 2.2], [384, -46, 391, -51, 2, 0.9], [383, -46, 381, -56, 2, 0.9], [376, -26, 366, -15, 4, 1]]; // feelers of the single cells: a broad front, a thin tail
for (const [x, y] of [...NEST.slice(1), ...LONE]) seeds.push([x, y, 3]);
const vf = voronoi(seeds, 20), frontClass = classes(seeds, 2, 4, 20);
const VES = (x) => { const t = clamp(x, -60, 600); return [-84 + 9 * Math.sin(t * 0.0135 + 0.4) + 6 * step01(300, 420, t), -44 + 45 * step01(120, 330, t)]; }; // centre [y, z]
const RV = 21, WALL = 4.2;
const nest = (x, y) => { let d = 99; for (const [a, b, r] of [...NEST, ...LONE]) d = smin(d, Math.hypot(x - a, (y - b) * 0.96) - r - 0.9 * noise(x * 0.16, y * 0.16, a), 3.5); for (const [a, b, c, e, p, q] of ARMS) { const t = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = smin(d, Math.hypot(x - a - (c - a) * t, y - b - (e - b) * t) - p - (q - p) * t, 5); } return d; };
const RAD = [0, 10.4, 11.4, 12.4];
const low = (x) => { const w = step01(0, 7, mound(x, 0)); return front(x) * (1 - w) + (env(x) - 11) * w; };
const discs = (x, y) => { let d = 9; for (const s of seeds) if (s[2] > 0 && s[3] && Math.abs(s[0] - x) < 24) d = smin(d, Math.hypot(s[0] - x, s[1] - y) - RAD[s[2]] - 0.8 * noise(x * 0.14 + s[0], y * 0.14, 3), 2.4); return d; };
const epi = (x, y) => Math.max(smin(y - low(x), discs(x, y), 2), base(x, 0) + 0.6 - y);
const inGap = (x) => Math.max(GAP[0] - x, x - GAP[1]);
const field = (x, y) => { // [domain, interior, stage]
  const c = vf(x, y); const dom = smin(epi(x, y), nest(x, y), y < base(x, 0) + 8 && inGap(x) < 4 ? 7 : 0.01); const wt = [0.95, 1.05, 1.15, 1.25][seeds[c.i][2]];
  return [dom, smax(wt - c.e, dom + 1.9, 5), seeds[c.i][2], c.e, c.j < 0 ? 0 : seeds[c.j][2]];
};
{
  const memo = new Map(); const at = (x, y) => { const k = Math.round(x * 8) * 65536 + Math.round(y * 8) + 32768; let r = memo.get(k); if (!r) memo.set(k, (r = field(x, y))); return r; };
  const relief = (x, y) => { const [dom, int] = at(x, y); const bowl = -11.5 * step01(0.9, -4.6, int) - 0.7 * noise(x * 0.3, y * 0.3, 7) * step01(-1, -5, int); const lip = dom > -1.4 && (at(x, y)[2] > 0 || y < base(x, 0)) ? -1.1 * (dom + 1.4) ** 2 - 0.2 : 0; return Math.max(-15, bowl + lip); };
  const S = sheet((x, y) => [x, y, relief(x, y)], (x, y) => { const f = at(x, y); return [f[0] - 1.6, f[1] + 0.5, ...frontClass(x, y)]; }, [X0, X1], [-92, 126], 0.62);
  ['normal', 'clone', 'insitu', 'tumour'].forEach((n, q) => { parts[`wall-${n}`] = keep(S, (s) => s(0), (s) => s(2 + q), (s) => -s(1)); parts[`cell-${n}`] = keep(S, (s) => s(0), (s) => s(2 + q), (s) => s(1)); });
}
{ // nuclei, mitochondria, vesicles in the front cells
  const nn = [], nc = [], nd = [], mito = [], ves = []; let n = 0;
  const M = ball((x, y, z) => [x * 3.1 * (1 - 0.1 * Math.cos(x * 14)), y * 1.25 * (1 + 0.12 * Math.sin(x * 14)), z * 1.25 * (1 + 0.12 * Math.sin(x * 14))], 3), V = ball(() => 1, 2);
  for (const [x, y, s] of seeds) { if (x < X0 || x > X1) continue; n++;
    const yy = s === 0 ? base(x, 0) + 14 + 1.5 * (rnd() - 0.5) : y, own = [];
    if (s === 1 && Math.abs(x - 222) < 9 && y > base(x, 0) + 26 && !nd.length) nd.push(...[-1, 1].map((q) => place(join(...[-1, 0, 1].map((w) => place(nucleus(1.5, 2.6, 1.6, w + q + 9, 0.4, 3), [q * 3.4, w * 2.6, 0]))), [x, y, -4.6], [0, 0, 8])));
    else if (s < 2) (s === 0 ? nn : nc).push(place(nucleus(s ? 5.6 : 5, s ? 7.4 : 7.2, 5, n, s ? 0.12 : 0.05), [x, s === 1 && Math.abs(x - 128) < 11 ? base(x, 0) + 15 : yy, -6.4], [0, 0, 10 * (rnd() - 0.5)]));
    else if (n % 9 === 4) { nd.push(...[-1, 1].map((q) => place(join(...[-1, 0, 1].map((w) => place(nucleus(1.5, 2.6, 1.6, n + w + q, 0.4, 3), [q * 2.7, w * 2.7, 0]))), [x, y, -4.6], [0, 0, 180 * (n % 5) / 5]))); }
    else { nc.push(place(nucleus(5.4 + 2.2 * rnd(), 5 + 2 * rnd(), 5.2, n, 0.34), [x + rnd() - 0.5, y + rnd() - 0.5, -6], [0, 0, 180 * rnd()])); }
    for (let k = 0; k < 26 && own.length < (s ? 5 : 7); k++) { const a = rnd() * 6.28, q = s ? 6 + 5 * rnd() : 0, px = s ? x + q * Math.cos(a) : x + 13 * (rnd() - 0.5), py = s ? y + q * Math.sin(a) : base(x, 0) + 5 + 33 * rnd(), f = field(px, py), dn = Math.hypot((px - x) / 6.8, (py - yy) / 9); if (f[1] > -2.4 || dn < 1.05 || seeds[vf(px, py).i][0] !== x || own.some((o) => Math.hypot(o[0] - px, o[1] - py) < 4)) continue; own.push([px, py]); (k % 3 ? mito : ves).push(k % 3 ? place(M, [px, py, -8.6], [0, 0, 180 * rnd()]) : place(V, [px, py, -8.4], [0, 0, 0], 0.9 + 0.8 * rnd())); }
  }
  parts['nuclei-normal'] = join(...nn); parts['nuclei-changed'] = join(...nc); parts.mitosis = join(...nd); parts.mitochondria = join(...mito); parts.vesicles = join(...ves);
  // brush border: short hairs along the upper edge of the normal cells
  const hair = []; for (let row = 0; row < 5; row++) for (let x = X0 + row * 0.37; x < X1; x += 0.98) { const z = -0.4 - row * 1.5, c = vt(x, z); if (tops[c.i][2] > 0 || c.e < 0.9 || mound(x, 0) > 1.5) continue; const y = top(x, z), h = 2.7 + 0.5 * noise(x, row, 3); hair.push(tube([[x, y - 0.6, z, 0.66], [x + 0.25 * noise(x * 2, row, 1), y + h, z, 0.6]], 6, 1)); }
  parts.brush = join(...hair);
}
{ // the tumours seen from outside: a pile of rounded cells
  const r = seeded(77); MOUNDS.forEach(([a, b, p, q, H, st], m) => {
    const gap = [0, 13.5, 13.5, 14.5][st], own = [], out = []; for (let n = 0; n < 26000; n++) { const t = r() * 6.2832, w = 1.03 * Math.sqrt(r()), x = a + p * w * Math.cos(t), z = b + q * w * Math.sin(t), R = [0, 9.6, 9, 9][st] + [0, 1, 2, 3][st] * (r() - 0.3); if (z > -R - 0.6 || mound(x, z) < 1.5) continue; const y = base(x, z) + HT + mound(x, z) - [0, 5, 4, 4][st]; if (own.every((o) => Math.hypot(o[0] - x, (o[1] - y) * 0.95, o[2] - z) > gap)) own.push([x, y, z, R]); }
    own.forEach(([x, y, z, R], i) => out.push(place(st === 3 ? lumpyCell(R, i + 3, 4, i % 3 ? 1 : 4) : ball((u, v, w) => R * (1 + [0, 0.1, 0.2][st] * fbm(u * 1.4 + i, v * 1.4, w * 1.4, 2) + 0.012 * noise(u * 9 + i, v * 9, w * 9)), 4), [x, y, z]))); parts[`pile-${['', 'clone', 'insitu', 'tumour'][m + 1]}`] = join(...out);
  });
}
/* ── basement membrane: a sheet with a torn gap ── */
{
  const holes = (x, z) => { const w = 0.5 * (GAP[1] - GAP[0]), c = (GAP[0] + GAP[1]) / 2; return w + 2.2 * noise(x * 0.3, z * 0.3, 2) - Math.hypot(x - c, z * 0.8); };
  const T = 1.75; parts.membrane = surface((x, y, z) => { const b = base(x, Math.min(z, 0)) - T - 0.6; const near = Math.max(0, 1 - Math.abs(inGap(x)) / 13), curl = 5 * near * near; const weave = 0.32 * Math.sin(x * 1.25 + z * 0.6) * Math.sin(z * 1.6 - x * 0.5); return smax(Math.max(Math.abs(y - b + curl) - T - weave, z - 6 - 0.7 * noise(x * 0.25, 1, 1), -z - 20), holes(x, z), 1.6); }, [X0, -18, -21], [X1, 14, 8], 0.75);
  const r = seeded(9); parts['membrane-bits'] = join(...[[402, -9], [398, -15], [407, -15], [441, -10], [447, -16], [439, -18], [451, -24], [395, -22]].map(([x, y]) => place(ball((u, v, w) => [u * 2.6, v * 1.05, w * 1.6], 3), [x + r(), y + r(), 1 + 2 * r()], [0, 0, 180 * r()])));
}
/* ── small vessel, cut open where it reaches the front ── */
{
  const HOLE = [399, 9.5]; const cells = []; const r = seeded(31); for (let x = -80; x < 620; x += 40) for (let k = -1; k < 11; k++) cells.push([x + (k % 2) * 20 + 9 * (r() - 0.5), (k * 14 + 4 * (r() - 0.5)) * 2.1]); const vv = voronoi(cells, 40);
  const rad = (x, y, z) => { const [cy, cz] = VES(x); return Math.hypot(y - cy, z - cz) * 0.985; }; const ang = (x, y, z) => { const [cy, cz] = VES(x); return Math.atan2(y - cy, -(z - cz)) + 3.1416; };
  const shell = (x, y, z) => { const q = rad(x, y, z); if (q > RV + 9 || q < RV - 8) return Math.max(q - RV - WALL, RV - q); const a = ang(x, y, z) * RV, c = vv(x + 4 * noise(a * 0.16, x * 0.05, 1), (a + 2.4 * noise(x * 0.11, a * 0.1, 4)) * 2.1), inner = RV + 0.7 - 1.1 * (1 - Math.exp(-Math.max(c.e, 0) / 1.6)) - 3.2 * Math.exp(-((c.d / 9.5) ** 2)), outer = RV + WALL + 0.5 * fbm(x * 0.35, y * 0.7, z * 0.7, 2) + 0.35 * Math.sin(x * 0.9 + 1.5 * noise(x * 0.1, y * 0.1, z * 0.1)); const cy = VES(x)[0]; const hole = 0.55 * (HOLE[1] - Math.hypot(x - HOLE[0], y > cy ? z * 0.9 : 99)); return smax(smax(q - outer, inner - q, 0.7), hole, 2); };
  const full = surface((x, y, z) => smax(shell(x, y, z), z, 0.8), [X0, -122, -72], [X1, -42, 2], 0.72);
  const m = { ...full, S: [] }; parts['vessel-in'] = keep(m, (_, x, y, z) => rad(x, y, z) - RV - 1.5); parts['vessel-out'] = keep(m, (_, x, y, z) => -(rad(x, y, z) - RV - 1.5));
  // pericytes: a flat body with arms wrapping around the vessel
  parts.pericytes = join(...[36, 118, 196].flatMap((x0, i) => { const P = (x, a, w) => { const [cy, cz] = VES(x); return [x, cy + (RV + WALL + 0.4) * Math.sin(a), cz + (RV + WALL + 0.4) * Math.cos(a), w]; }; const arm = (dx, a0, a1, w) => tube(Array.from({ length: 12 }, (_, t) => P(x0 + dx * Math.sin(t / 11 * 1.57), a0 + (a1 - a0) * t / 11, w * 0.7 * (1 - 0.75 * t / 11))), 9, 4); const c = 0.55 + 0.25 * (i % 2); return [tube(Array.from({ length: 13 }, (_, t) => P(x0 - 21 + t * 3.5, c + 0.05 * Math.sin(t), 0.5 + 3.6 * bump(t, 6, 3.4))), 12, 4), arm(-13, c, c + 1.5, 1.9), arm(-9, c, c - 1.5, 1.9), arm(10, c, c + 1.4, 1.9), arm(14, c, c - 1.6, 1.9)]; }));
  // capillary loops
  const cap = (pts, rr = 5) => tube(pts.map((p) => [...p, rr + 0.5 * noise(p[0], p[1], 3)]), 18, 12);
  parts.capillaries = join(cap([[60, VES(60)[0] + 16, -44], [52, -44, -36], [40, -26, -28], [46, -13, -24], [70, -12, -22], [92, -16, -24], [104, -34, -30], [100, VES(100)[0] + 16, -42]]), cap([[222, VES(222)[0] + 15, -28], [232, -44, -26], [226, -26, -24], [240, -13, -22], [266, -10, -22], [286, -20, -24], [292, -44, -26], [282, VES(282)[0] + 15, -20]]), cap([[486, VES(486)[0] + 18, -12], [492, -48, -16], [498, -34, -18], [496, -20, -20], [472, -14, -24], [462, -22, -28]], 4.2), cap([[505, VES(505)[0] + 18, -14], [516, -46, -18], [528, -30, -20], [518, -14, -22], [500, -8, -24]], 4.4));
}
/* ── connective tissue ── */
{
  parts.stroma = sheet((x, y) => [x, y, -58 + 9 * fbm(x * 0.02, y * 0.045, 2, 3) + 1.2 * noise(x * 0.07, y * 0.2, 5)], null, [X0, X1], [-240, 20], 1.6);
  const r = seeded(404), A = [], B = [], C = [];
  for (let i = 0; i < 330; i++) {
    const x0 = X0 - 40 + (X1 - X0 + 60) * r(), y0 = -14 - 215 * r(), z0 = -52 + 47 * r(), L = 60 + 130 * r(), tilt = 0.9 * (r() - 0.5) * (r() > 0.75 ? 2 : 1), am = 2 + 6 * r(), f = 0.03 + 0.05 * r(), ph = r() * 6, w = 0.55 + 1.5 * r() ** 2; const n = Math.ceil(L / 7), p = [];
    let ok = true; for (let k = 0; k <= n; k++) { const s = (k / n) * L, x = x0 + s * Math.cos(tilt), y = y0 + s * Math.sin(tilt) + am * Math.sin(s * f * 2 + ph), z = Math.min(-3, z0 + 3 * Math.sin(s * f + ph * 2)); const [cy, cz] = VES(x); if (y > base(x, z) - 6 || Math.hypot(y - cy, z - cz) < RV + WALL + w + 1 || (Math.abs(y - cy) < RV + 3 && z > cz) || (z > -17 && nest(x, y) < 4)) { ok = false; break; } p.push([x, y, z, w]); }
    if (!ok) continue; (z0 > -20 && i % 2 ? C : i % 3 ? A : B).push(tube(p, w > 1.2 ? 9 : 7, 3));
  }
  parts['fibres-a'] = join(...A); parts['fibres-b'] = join(...B); parts['fibres-c'] = join(...C);
  // fibroblasts: thin spindles with a nucleus
  const F = [], FN = []; [[150, -34, -14, 8], [334, -34, -16, -14], [300, -118, -14, 6], [22, -112, -14, -8], [196, -116, -16, 10], [500, -118, -14, -6], [470, -10 - 6, -12, 20], [90, -146, -16, 5], [290, -150, -14, -7], [430, -152, -16, 9]].forEach(([x, y, z, a], i) => { F.push(place(ball((u, v, w) => { const t = Math.abs(u), k = 1 - 0.72 * t; return [u * 27, v * 5.4 * k + 2.4 * Math.sin(u * 3 + i), w * 4.2 * k]; }, 4), [x, y, z], [0, 0, a])); FN.push(place(nucleus(7, 3.1, 3.4, i + 60, 0.05), [x, y + 0.3, z + 2.2], [0, 0, a])); });
  parts.fibroblasts = join(...F); parts['fibroblast-nuclei'] = join(...FN);
  const T = (R, s) => ball((x, y, z) => R * (1 + 0.05 * noise(x * 13 + s, y * 13, z * 13) + 0.09 * fbm(x * 2 + s, y * 2, z * 2, 2)), 5);
  parts['t-cells'] = join(...[[352, -56, -10], [366, -66, -14], [356, -40, -24], [342, -26, -20], [196, -24, -14], [470, -34, -20]].map(([x, y, z], i) => place(T(7.2, i), [x, y, z])));
  parts.macrophage = place(ball((x, y, z) => 13 * (1 + 0.3 * Math.abs(noise(x * 2.6, y * 2.6, z * 2.6)) + 0.13 * noise(x * 7, y * 7, z * 7)), 5), [330, -62, -16], [0, 0, 20], 0.92);
}
parts.drifter = place(lumpyCell(10, 41, 6, 9), [452, VES(452)[0] - 2, -5]); // one cell already in the blood
if (process.argv[1].endsWith('tissue.mjs')) await write('tissue', parts);
