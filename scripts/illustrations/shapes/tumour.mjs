/**
 * A whole tumour, opened like a fruit with one slice taken out, in its neighbourhood (1 unit = 0.5 µm; cells are drawn a little
 * large for the size of the lump). Two cut faces meet at an upright axis: living cancer cells near the vessels (two families),
 * starved cells further in, a dead core. Around it: vessels that wander and leak, fibroblasts and collagen wrapped around the
 * outside, T cells held up in the collagen, macrophages, and fat cells and a normal gland as neighbours.
 * Used by tumor-ecosystem and cancer-treatments. → research/evidence/anatomy/shapes/tumour.glb
 *   node scripts/illustrations/shapes/tumour.mjs   then   node scripts/illustrations/shapes/tumour-shots.mjs
 */
import { join, place, smin, surface, tube, write } from './sculpt.mjs';
import { ball, bump, classes, clamp, fbm, keep, lumpyCell, noise, nucleus, seeded, sheet, step01 } from './tissue-kit.mjs';

const parts = {}, rnd = seeded(90210), D = Math.PI / 180;
export const EL = 20, AX = [30, -66], GA = 27, GB = 42;
const [CA, SA, CB, SB] = [GA, GB].flatMap((a) => [Math.cos(a * D), Math.sin(a * D)]);
const A3 = [318, 236, 268];
/** < 0 inside the tumour, roughly in units */
export const F = (x, y, z) => { const k = Math.hypot(x / A3[0], y / A3[1], z / A3[2]) || 1e-6; const n = 0.085 * fbm((x / k) * 0.0062 + 3, (y / k) * 0.0062, (z / k) * 0.0062 + 1, 2) + 0.03 * noise((x / k) * 0.02, (y / k) * 0.02, (z / k) * 0.02 + 5); return (k - 1 - n) * 255; };
/** a point on the opened book: u < 0 left page, u > 0 right page, w = height above the page; side forces a page */
export const page = (u, v, w = 0, side = u < 0 ? 'l' : 'r') => (side === 'l' ? [AX[0] + u * CA + w * SA, v, AX[1] - u * SA + w * CA] : [AX[0] + u * CB - w * SB, v, AX[1] + u * SB + w * CB]);
const inNotch = (x, z) => (x < AX[0] ? (z - AX[1] - (AX[0] - x) * (SA / CA)) * CA : (z - AX[1] - (x - AX[0]) * (SB / CB)) * CB); // > 0 = taken out
const Fp = (u, v) => { const p = page(u, v); return F(p[0], p[1], p[2]); };
/** depth of the front of the tumour at x, y (crust or page), or null beside it */
const front = (x, y) => { for (let z = 290; z > -120; z -= 4) if (F(x, y, z) < 0) return inNotch(x, z) > 0 ? (x < AX[0] ? AX[1] + (AX[0] - x) * (SA / CA) : AX[1] + (x - AX[0]) * (SB / CB)) : z; return null; };

/** Voronoi with rounded cell corners: { i, e } */
const vor = (seeds, size = 32, T = 1.5) => {
  const H = new Map(), key = (a, b) => a * 4096 + b; seeds.forEach((s, i) => { const k = key(Math.floor(s[0] / size) + 2048, Math.floor(s[1] / size) + 2048); (H.get(k) ?? H.set(k, []).get(k)).push(i); });
  return (x, y) => {
    const a = Math.floor(x / size) + 2048, b = Math.floor(y / size) + 2048, near = []; for (let n = 1; n < 6 && near.length < 5; n++) { near.length = 0; for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) { const h = H.get(key(a + p, b + q)); if (h) near.push(...h); } }
    if (!near.length) return { i: 0, e: 0 }; let bi = -1, bd = 1e9; for (const i of near) { const d = (seeds[i][0] - x) ** 2 + (seeds[i][1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
    let sum = 0; const s = seeds[bi]; for (const j of near) { if (j === bi) continue; const t = seeds[j], dx = t[0] - s[0], dy = t[1] - s[1], l = Math.hypot(dx, dy) || 1, v = ((s[0] + t[0]) / 2 - x) * (dx / l) + ((s[1] + t[1]) / 2 - y) * (dy / l); if (v < 14) sum += Math.exp(-v / T); }
    return { i: bi, e: sum ? -T * Math.log(sum) : 14 };
  };
};

/* ── zones on the pages ── */
const seg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t) - (a[2] + (b[2] - a[2]) * t); };
const core = (u, v) => { let d = Math.hypot((u + 22) / 1.45, (v + 24) / 0.9) - 70; d = smin(d, Math.hypot(u - 72, (v + 46) * 1.15) - 42, 30); d = smin(d, Math.hypot(u + 104, (v - 4) * 1.2) - 34, 30); return d + 13 * noise(u * 0.022, v * 0.022, 3) + 5 * noise(u * 0.06, v * 0.06, 8); };
// vessels lying in the cut: polylines [u, v, radius]
const VES = [[[-372, 62, 15], [-330, 84, 16], [-300, 58, 19], [-268, 62, 18], [-246, 92, 15], [-216, 88, 16], [-196, 112, 13], [-172, 108, 10]], [[-284, 60, 11], [-276, 30, 9], [-290, 6, 9], [-276, -14, 7]], [[330, 70, 15], [296, 92, 17], [262, 78, 15], [240, 96, 11]], [[-232, -120, 16], [-220, -114, 14]], [[62, 168, 17], [78, 162, 14]], [[232, -98, 16], [220, -112, 12]], [[-96, 178, 12], [-88, 182, 10]], [[-60, -170, 11], [-50, -172, 10]]];
const ves = (u, v) => { let d = 99; for (const p of VES) for (let i = 0; i < p.length - 1; i++) d = smin(d, seg(u, v, p[i], p[i + 1]), 5); return d + 1.4 * noise(u * 0.09, v * 0.09, 2); };
const clone = (u, v) => v < 48 - 0.3 * u + 46 * noise(u * 0.012, v * 0.012, 6) && u > 100; // second family, lower right
const seeds = [];
{ // cells, closer together where they starve
  const G = new Map(), k = (x, y) => Math.floor(x / 34) * 1000 + Math.floor(y / 34);
  for (let n = 0; n < 60000; n++) { const u = -430 + 860 * rnd(), v = -270 + 540 * rnd(); if (Fp(u, v) > -7 || ves(u, v) < 10) continue; const c = core(u, v); if (c < 3) continue; const hyp = c < 44 + 12 * noise(u * 0.03, v * 0.03, 1); const gap = hyp ? 21.5 : 23 + 8 * Math.abs(noise(u * 0.045, v * 0.045, 12)) + 4 * rnd(); let ok = true; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (const s of G.get(k(u + a * 34, v + b * 34)) ?? []) if (Math.hypot(s[0] - u, s[1] - v) < Math.min(gap, s[3])) { ok = false; break; } if (!ok) continue; const s = [u, v, hyp ? 2 : clone(u, v) ? 1 : 0, gap]; seeds.push(s); (G.get(k(u, v)) ?? G.set(k(u, v), []).get(k(u, v))).push(s); }
  console.log(seeds.length, 'cells in the cut');
}
const vraw = vor(seeds), vf = (u, v) => vraw(u + 2.2 * noise(u * 0.09, v * 0.09, 21), v + 2.2 * noise(u * 0.09, v * 0.09, 22)), cls = classes(seeds, 2, 3, 34);
const crumble = (u, v, k) => -15 - 46 * step01(0, -52, k) + 13 * fbm(u * 0.04, v * 0.04, 2, 3) + 6 * Math.abs(noise(u * 0.13, v * 0.13, 4)) + 1.6 * noise(u * 0.5, v * 0.5, 9);
{ // the two pages
  const at = (u, v) => { const c = vf(u, v), d = Fp(u, v), k = core(u, v), q = ves(u, v), s = seeds[c.i]; return [d, Math.max((s[2] === 2 ? 1.3 : 1.7) - c.e, d + 3.4), k, q, s[2]]; };
  const memo = new Map(), get = (u, v) => { const k = Math.round(u * 8) * 65536 + Math.round(v * 8) + 32768; let r = memo.get(k); if (!r) memo.set(k, (r = at(u, v))); return r; };
  const relief = (u, v) => {
    const [d, w, k, q, s] = get(u, v);
    let h = -(s === 2 ? 10 : 15) * step01(0.4, -7, Math.max(w, -(q - 3), -k)) - 0.8 * noise(u * 0.22, v * 0.22, 7) * step01(-1, -5, w);
    if (k < 9) { const c = step01(9, -3, k); h = h * (1 - c) + c * crumble(u, v, k); }
    if (q < 4) h = q > -3.4 ? 2.6 - 0.22 * (q - 0.2) ** 2 : Math.max(2.9 - 5.7 * Math.sqrt(Math.max(0, -(q + 3.4)) + 0.3) + 0.7 * noise(u * 0.16, v * 0.16, 5) * step01(-3.4, -6, q), -34);
    if (d > -3) h -= 0.35 * (d + 3) ** 2;
    return Math.max(h, -78);
  };
  const st = 0.95;
  for (const [n, r] of [['l', [-430, 62]], ['r', [-62, 430]]]) {
    const S = sheet((u, v) => page(u, v, relief(u, v), n), (u, v) => { const g = get(u, v); return [g[0] - 1.5, g[1] + 0.4, g[2], g[3], ...cls(u, v)]; }, r, [-272, 272], st);
    const own = (_, x) => (n === 'l' ? x - AX[0] : AX[0] - x), cell = [own, (s) => s(0), (s) => 3 - s(2), (s) => 1.4 - s(3)];
    ['a', 'b', 'starved'].forEach((c, q) => { parts[`wall-${c}-${n}`] = keep(S, ...cell, (s) => s(4 + q), (s) => -s(1)); parts[`cell-${c}-${n}`] = keep(S, ...cell, (s) => s(4 + q), (s) => s(1)); });
    parts[`core-${n}`] = keep(S, own, (s) => s(0), (s) => s(2) - 3); parts[`vwall-${n}`] = keep(S, own, (s) => s(0), (s) => s(3) - 1.4, (s) => -s(3) - 3.2); parts[`vlumen-${n}`] = keep(S, own, (s) => s(0), (s) => s(3) + 3.2);
  }
  for (const c of ['wall-a', 'cell-a', 'wall-b', 'cell-b', 'wall-starved', 'cell-starved', 'core', 'vwall', 'vlumen']) { const m = join(...['l', 'r'].map((s) => parts[`${c}-${s}`]).filter((x) => x?.I.length)); delete parts[`${c}-l`]; delete parts[`${c}-r`]; parts[c] = m; }
}
const turn = (u) => [0, u < 0 ? GA : -GB, 0];
{ // inside the cells
  const nu = [], ns = [], mi = [], mt = [], M = ball((x, y, z) => [x * 3.6 * (1 - 0.1 * Math.cos(x * 14)), y * 1.45 * (1 + 0.12 * Math.sin(x * 14)), z * 1.45 * (1 + 0.12 * Math.sin(x * 14))], 2), V = ball(() => 1, 2), dead = [], deb = [], vs = [];
  seeds.forEach(([u, v, s], n) => {
    const t = turn(u);
    if (s < 2 && n % 11 === 5) { const a = 180 * rnd(); mi.push(place(place(join(...[-1, 1].map((q) => place(join(...[-1, 0, 1].map((w) => place(nucleus(1.9, 3.3, 2, n + w + q, 0.4, 3), [q * 3.9, w * 3.4, 0]))), [0, 0, 0]))), [0, 0, 0], [0, 0, a]), page(u, v, -7), t)); }
    else (s === 2 ? ns : nu).push(place(place(nucleus(s === 2 ? 5 + rnd() : 6.8 + 2.4 * rnd(), s === 2 ? 4.6 + rnd() : 6.4 + 2.2 * rnd(), 6, n, s === 2 ? 0.25 : 0.32, 3), [0, 0, 0], [0, 0, 180 * rnd()]), page(u + rnd() - 0.5, v + rnd() - 0.5, s === 2 ? -7 : -9), t));
    const own = []; for (let k = 0; k < 20 && own.length < (s === 2 ? 1 : 5); k++) { const a = rnd() * 6.28, q = 8.8 + 3.6 * rnd(), pu = u + q * Math.cos(a), pv = v + q * Math.sin(a); const c = vf(pu, pv); if (seeds[c.i][0] !== u || c.e < 4 || pu * u < 0 || own.some((o) => Math.hypot(o[0] - pu, o[1] - pv) < 5)) continue; own.push([pu, pv]); k % 3 ? mt.push(place(place(M, [0, 0, 0], [0, 0, 180 * rnd()]), page(pu, pv, -13), t)) : vs.push(place(V, page(pu, pv, -13), t, 1 + 0.9 * rnd())); }
  });
  // the dead core: shrunken nuclei, fragments, a few pale shells of cells
  for (let n = 0; n < 5200 && deb.length < 800; n++) { const side = rnd() < 0.55 ? 'l' : 'r', u = side === 'l' ? -230 + 290 * rnd() : -62 + 240 * rnd(), v = -140 + 200 * rnd(), k = core(u, v); if (k > -3) continue; const p = page(u, v, crumble(u, v, k) + 1, side), r = rnd(); if ((side === 'l') !== p[0] < AX[0]) continue; if (r < 0.36) dead.push(place(nucleus(3.4, 2.7, 2.7, n, 0.5, 2), p, [0, 0, 180 * rnd()])); else if (r < 0.86) deb.push(place(nucleus(1.4 + 2 * rnd(), 1.2 + rnd(), 1.4, n, 0.6, 2), p, [90 * rnd(), 0, 180 * rnd()])); else deb.push(place(lumpyCell(6 + 6 * rnd(), n, 3, 0), p)); }
  parts.nuclei = join(...nu); parts['nuclei-starved'] = join(...ns); parts.mitosis = join(...mi); parts.mitochondria = join(...mt); parts.vesicles = join(...vs); parts['dead-nuclei'] = join(...dead); parts.debris = join(...deb);
}
const rc = ball((x, y, z) => { const q = Math.min(x * x + z * z, 1), t = 0.5 * Math.sqrt(1 - q) * (0.21 + 2.2 * q - 1.3 * q * q) * 0.95; return [x * 7.6, Math.sign(y) * t * 7.6, z * 7.6]; }, 4), red = [];
for (let n = 0, P = []; n < 9000 && P.length < 52; n++) { const u = -400 + 760 * rnd(), v = -190 + 390 * rnd(); if (ves(u, v) > -7.4 || Fp(u, v) > 2 || P.some((p) => Math.hypot(p[0] - u, p[1] - v) < 12.5)) continue; P.push([u, v]); red.push(place(place(rc, [0, 0, 0], [30 + 100 * rnd(), 40 * rnd(), 180 * rnd()]), page(u, v, -3.5), turn(u), 0.94)); }
{ // the outside: a crust of rounded cancer cells
  const own = [], G = new Map(), cell = (p) => p.map((q) => Math.floor(q / 26)).join(), ca = Math.cos(EL * D), sa = Math.sin(EL * D), a = [], b = [];
  for (let n = 0; n < 110000; n++) { const y = 2 * rnd() - 1, t = rnd() * 6.2832, s = Math.sqrt(1 - y * y); let p = [s * Math.cos(t) * A3[0], y * A3[1], s * Math.sin(t) * A3[2]]; const f = 1 - (F(...p) + 8) / 262; p = p.map((q) => q * f); if (y * sa + s * Math.sin(t) * ca < -0.24 || inNotch(p[0], p[2]) > -5) continue; let ok = true; const c = p.map((q) => Math.floor(q / 26)); for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2 && ok; j++) for (let k = -1; k < 2 && ok; k++) for (const o of G.get(`${c[0] + i},${c[1] + j},${c[2] + k}`) ?? []) if (Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < 20.5) { ok = false; break; } if (!ok) continue; own.push(p); (G.get(cell(p)) ?? G.set(cell(p), []).get(cell(p))).push(p); }
  own.forEach((p, i) => (p[0] > 120 && p[1] < 36 + 40 * noise(p[1] * 0.02, p[2] * 0.02, 3) ? b : a).push(place(lumpyCell(13 + 3.4 * rnd(), i + 3, 3, i % 4 ? 0 : 2), p)));
  console.log(own.length, 'cells outside'); parts['crust-a'] = join(...a); parts['crust-b'] = join(...b);
}

/* ── vessels outside ── */
const cat = (P, t) => { const n = P.length - 1, x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), u = x - i, p = (j) => P[clamp(j, 0, n)]; return P[0].map((_, k) => { const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], e = p(i + 2)[k]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); }); };
const E0 = page(-352, 70, 0); // where the feeding vessel goes into the cut
export const TRUNK = [[-560, -196, 40, 25], [-500, -160, 60, 27], [-452, -166, 84, 25], [-414, -130, 96, 29], [-412, -82, 104, 25], [-394, -40, 112, 28], [-362, -6, 122, 26], [-344, 30, 128, 26], [-330, 58, 126, 22], [E0[0] + 4, E0[1] + 4, E0[2] + 6, 18], [E0[0] + 26, E0[1] + 8, E0[2] - 6, 14]];
{
  const N = 560, WALL = 4, fr = []; for (let i = 0; i <= N; i++) { const t = i / N, p = cat(TRUNK, t), q = cat(TRUNK, t + 0.004), o = cat(TRUNK, t - 0.004); let T = [0, 1, 2].map((k) => q[k] - o[k]); const l = Math.hypot(...T); T = T.map((x) => x / l); const vd = [0, Math.sin(EL * D), Math.cos(EL * D)], dt = T[0] * vd[0] + T[1] * vd[1] + T[2] * vd[2]; let U = vd.map((x, k) => x - T[k] * dt); const lu = Math.hypot(...U); U = U.map((x) => x / lu); fr.push({ p, U, W: [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]] }); }
  const LEN = 620, sv = []; const r = seeded(31); for (let s = -20; s < LEN + 20; s += 30) for (let k = -1; k < 9; k++) sv.push([s + (k % 2) * 15 + 8 * (r() - 0.5), (k * 20 + 5 * (r() - 0.5)) * 1.5]); const vv = vor(sv, 34, 1.2);
  const pt = (i, a, d) => { const f = fr[clamp(Math.round(i), 0, N)], c = Math.cos(a), s = Math.sin(a), q = f.p[3] * (1 + 0.1 * noise(i * 0.03, Math.cos(a) * 1.2, Math.sin(a) * 1.2)) + d; return [0, 1, 2].map((k) => f.p[k] + (f.U[k] * c + f.W[k] * s) * q); };
  const win = (i) => 1.5 * step01(118, 176, i) + 0.05 * noise(i * 0.09, 1, 1); // half width of the window, in radians
  const wrap = (a) => (a > Math.PI ? a - 2 * Math.PI : a), GAPS = [[196, 2.5], [232, -2.2], [282, 2.9], [330, -2.4], [372, 2.35], [430, -2.7]];
  const holes = (i, a) => { let h = -9; for (const [s, b] of GAPS) { const da = Math.atan2(Math.sin(a - b), Math.cos(a - b)); h = Math.max(h, 1 - Math.hypot((i - s) * 1.1 / 7, (da * 26) / 5.5) + 0.25 * noise(i * 0.3, a * 6, 1)); } return h; };
  const endo = (i, a) => { const c = vv((i / N) * LEN, (a + Math.PI) * 26 * 1.5); return 1.5 * (1 - Math.exp(-Math.max(c.e, 0) / 2.2)); };
  const mk = (d, flip, sg) => sheet((i, a) => pt(i, a, d + (sg > 0 ? 0.9 * noise(i * 0.05, Math.cos(a) * 3, Math.sin(a) * 3) + 0.45 * Math.sin(i * 0.7 + 2 * noise(i * 0.05, a, 2)) : -endo(i, a))), (i, a) => [win(i) - Math.abs(wrap(a)), holes(i, a)], [0, N], [-Math.PI, Math.PI + 0.001], 1, 0.045, flip);
  const inT = (_, x, y, z) => (inNotch(x, z) > 0 ? -1 : -F(x, y, z) - 6);
  parts['trunk-out'] = keep(mk(WALL, true, 1), (s) => s(0), (s) => s(1), inT); parts['trunk-in'] = keep(mk(0, false, -1), (s) => s(0), (s) => s(1), inT);
  parts['trunk-rim'] = join(...[-1, 1].map((q) => { const m = sheet((i, k) => pt(i, q * win(i), k), (i) => [0.06 - win(i)], [0, N], [-1.4, WALL + 1.4], 1, 0.7, q > 0); return keep(m, (s) => s(0)); }));
  for (let n = 0, P = []; n < 900 && P.length < 58; n++) { const i = 6 + 420 * rnd(), a = 6.283 * rnd(), q = (fr[Math.round(i)].p[3] - 8) * Math.sqrt(rnd()), f = fr[Math.round(i)], p = [0, 1, 2].map((k) => f.p[k] + (f.U[k] * Math.cos(a) + f.W[k] * Math.sin(a)) * q); if (P.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1], (o[2] - p[2]) * 0.6) < 13.5)) continue; P.push(p); red.push(place(rc, p, [180 * rnd(), 90 * rnd(), 180 * rnd()], 0.98)); }
  // red cells that slipped out through the gaps
  for (const p of [[-466, -112, 92], [-372, -84, 128], [-300, -14, 140], [-440, -214, 90]]) red.push(place(rc, p, [180 * rnd(), 60, 180 * rnd()], 0.98));
  // small twisted branches: on the crust, through the collagen, and blind ends
  const cap = (P, r0, r1, wob = 5) => { const n = P.length * 7, o = []; for (let i = 0; i <= n; i++) { const t = i / n, q = cat(P, t); o.push([q[0] + wob * noise(t * 9, r0, 1), q[1] + wob * noise(t * 9, r0, 7), q[2], (r0 + (r1 - r0) * t) * (1 + 0.34 * noise(t * 15, r0, 4)) * (r1 < 6 ? Math.sqrt(1.001 - t ** 10) : 1)]); } return tube(o, 16, 4); };
  const drape = (P, up) => P.map(([x, y]) => { const z = front(x, y); return [x, y, z === null ? up : z + up]; });
  const S = [cap([[-412, -82, 104], [-452, -52, 96], [-444, -14, 84], [-470, 16, 70], [-456, 58, 60], [-490, 92, 40], [-560, 110, 20]], 12, 13, 8), cap([[-456, 58, 60], [-430, 84, 64], [-440, 116, 50], [-410, 130, 44]], 9, 5), cap([[-414, -130, 96], [-372, -158, 110], [-376, -196, 104], [-334, -206, 112], [-318, -240, 100], [-270, -246, 96], [-240, -290, 80]], 12, 10, 8),
    cap(drape([[-300, 104], [-262, 138], [-236, 132], [-204, 172], [-168, 168], [-130, 204], [-84, 206], [-40, 222]], 5), 9, 7), cap(drape([[-204, 172], [-214, 196], [-190, 214]], 4), 6, 3), cap(drape([[-130, 204], [-116, 186], [-92, 190]], 4), 6, 3),
    cap([[560, 210, 0], [500, 196, 30], [456, 210, 50], [420, 180, 66], [388, 186, 80], [352, 150, 96], [334, 116, 112], [318, 96, 122]], 15, 12, 9), cap([[420, 180, 66], [424, 146, 80], [398, 124, 90], [408, 96, 96], [388, 82, 100]], 9, 4, 8), cap(drape([[334, 116], [292, 142], [262, 136], [232, 166], [196, 164], [160, 194], [118, 196]], 5), 9, 5), cap(drape([[232, 166], [240, 188], [214, 204]], 4), 6, 3)];
  parts.branches = join(...S);
}
parts['red-cells'] = join(...red);

/* ── what the tumour sits in ── */
const ring = (a, f, z = 0) => [A3[0] * f * Math.cos(a), A3[1] * f * Math.sin(a) * 1.02, z];
const clear = (x, y, z, m) => { for (let i = 0; i <= 44; i++) { const p = cat(TRUNK, i / 44); if (Math.hypot(p[0] - x, p[1] - y) < p[3] + m && z > p[2] - p[3] - 10) return false; } return true; };
{
  const r = seeded(404), A = [], B = [], C = [];
  parts.stroma = sheet((x, y) => [x, y, -330 + 26 * fbm(x * 0.006, y * 0.013, 2, 3) + 3 * noise(x * 0.05, y * 0.12, 5)], null, [-560, 560], [-420, 300], 2.6);
  for (let i = 0; i < 620; i++) { // collagen: swirls around the lump, tighter close to it
    const a0 = 6.283 * r(), f0 = 1.01 + 0.95 * r() ** 1.5, L = (90 + 190 * r()) / (280 * f0), dir = 0.16 * (r() - 0.5), am = 0.008 + 0.022 * r(), ph = 6 * r(), w = 0.8 + 2.3 * r() ** 2.2, z0 = -170 + 220 * r(), n = 16, p = []; let ok = true;
    for (let k = 0; k <= n; k++) { const t = k / n, [x, y] = ring(a0 + L * t, f0 + dir * t + am * Math.sin(t * 9 * (0.6 + L) + ph)); const z = z0 + 14 * Math.sin(t * 5 + ph), q = front(x, y); if ((q !== null && z < q + 3) || (q !== null && inNotch(x, z) > -14) || !clear(x, y, z, w + 3)) { ok = false; break; } p.push([x, y, z, w * (1 - 0.5 * Math.abs(2 * t - 1) ** 3)]); }
    if (ok) (z0 < -70 ? A : i % 2 ? B : C).push(tube(p, w > 1.6 ? 9 : 7, 2));
  }
  for (let i = 0; i < 150; i++) { // a few drawn across the crust itself, holding it tight
    const side = i % 3, a0 = side === 0 ? 2.5 + 1.5 * r() : side === 1 ? -0.75 + 1.3 * r() : 3.7 + 1.9 * r(), f0 = 0.86 + 0.17 * r(), L = 0.25 + 0.35 * r(), dr = 0.1 * (r() - 0.5), ph = 6 * r(), w = 0.9 + 1.8 * r() ** 2, p = []; let ok = true;
    for (let k = 0; k <= 16; k++) { const t = k / 16, [x, y] = ring(a0 + L * t, f0 + dr * t + 0.012 * Math.sin(t * 7 + ph)); const q = front(x, y), z = (q ?? 40) + 15 + 3 * Math.sin(t * 6 + ph); if (q !== null && inNotch(x, q) > -12) { ok = false; break; } if (!clear(x, y, z, w + 2)) { ok = false; break; } p.push([x, y, z, w]); }
    if (ok) C.push(tube(p, 8, 2));
  }
  parts['fibres-back'] = join(...A); parts['fibres-a'] = join(...B); parts['fibres-b'] = join(...C);
}
{ // fibroblasts: long thin cells lying along the curve of the tumour, forked at the ends
  const B = [], N = []; const r = seeded(77);
  const cell = (a0, f0, len, z0, w = 7.4, tilt = 0) => {
    const L = len / 280, P = (t, o = 0) => { const [x, y] = ring(a0 + L * t, f0 + tilt * t + o + 0.012 * Math.sin(t * 6 + a0 * 5)); const q = front(x, y); return [x, y, q === null ? z0 : Math.max(z0, q + 17)]; };
    const main = [], n = 22; for (let k = 0; k <= n; k++) { const t = k / n, b = bump(t, 0.5, 0.16), e = Math.sin(Math.PI * t) ** 0.8; main.push([...P(t), 0.7 + w * (0.72 * b + 0.3 * e)]); }
    const fork = [[0.16, -0.06, 0.05], [0.84, 1.07, -0.055], [0.3, 0.12, -0.05], [0.7, 0.9, 0.05]].slice(0, 2 + Math.floor(3 * r())).map(([s, e, o]) => tube([[...P(s), 2.4], [...P((s + e) / 2, o * 0.35), 1.7], [...P(e, o), 0.5]], 9, 6));
    B.push(tube(main, 16, 3), ...fork); const m = P(0.5), q = P(0.52), an = Math.atan2(q[1] - m[1], q[0] - m[0]) / D; N.push(place(nucleus(11.5, 4.2, 4, a0 * 9, 0.05, 4), [m[0], m[1], m[2] + 5.2], [0, 0, an]));
  };
  for (const c of [[2.62, 1.12, 170, 30], [2.9, 1.3, 150, 20], [3.42, 1.42, 150, 40], [3.98, 1.1, 180, 70], [4.32, 1.0, 170, 90], [4.72, 1.12, 190, 60], [5.05, 0.99, 160, 90], [5.32, 1.16, 190, 50], [5.7, 1.05, 170, 70, 7.4, 0.04], [5.95, 1.26, 170, 40], [6.2, 1.1, 150, 50], [6.45, 1.36, 160, 10], [0.42, 1.14, 150, 20], [0.75, 1.28, 160, 0], [1.05, 1.13, 150, -40], [1.9, 1.16, 170, -40], [2.25, 1.24, 150, -20], [4.5, 1.3, 180, 40], [5.55, 1.36, 170, 20]]) cell(...c);
  parts.fibroblasts = join(...B); parts['fibroblast-nuclei'] = join(...N);
}
{ // T cells: most of them wait in the collagen on the right; a few got in
  const T = (R, s) => ball((x, y, z) => R * (1 + 0.085 * Math.max(0, noise(x * 11 + s, y * 11, z * 11)) + 0.035 * noise(x * 19, y * 19 + s, z * 19) + 0.09 * fbm(x * 2 + s, y * 2, z * 2, 2)), 5);
  const spots = [[321, -4, 122], [-430, 150, 30], [-452, 30, 96], [-498, -90, 80]], q = seeded(5150); // the first one touches a cancer cell
  for (let n = 0; n < 4000 && spots.length < 36; n++) { const x = 328 + 180 * q() ** 1.3, y = -138 + 236 * q(), clump = noise(x * 0.021, y * 0.021, 5); if (clump < -0.12 - 0.2 * q() || (y > 60 && x > 400) || spots.some((o) => Math.hypot(o[0] - x, o[1] - y) < 18.6)) continue; spots.push([x, y, Math.max(20, 112 - (x - 328) * 0.62)]); }
  const inside = [[-300, -40], [286, 26], [176, 128], [-150, 150]];
  parts['t-cells'] = join(...spots.map(([x, y, z], i) => place(T(9.6 + (i % 4) * 0.7, i), [x, y, z])), ...inside.map(([u, v], i) => place(T(10.4, i + 40), page(u, v, 3))));
}
{ // macrophages: big, ruffled, with arms; two of them on the cut, near the starved cells
  const mac = (R, s) => { // a ruffled bag: thin folds of membrane, two or three broad feet on one side, fine feelers
    const r = seeded(s * 991 + 7), lead = 6.283 * r(), feet = Array.from({ length: 3 }, (_, i) => [lead + (i - 1) * (0.62 + 0.2 * r()), 0.3 + 0.1 * r(), 0.34 + 0.4 * r()]), fine = Array.from({ length: 15 }, () => [lead + 1 + 4.3 * r(), 0.055 + 0.03 * r(), 0.25 + 0.5 * r(), 0.5 * (r() - 0.5)]);
    return ball((x, y, z) => {
      const q = Math.hypot(x, y) || 1e-6, a = Math.atan2(y, x), near = (b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)); let k = 1 + 0.26 * fbm(x * 1.1 + s, y * 1.1, z * 1.1, 2), h = 1;
      for (const [b, w, l] of feet) { const g = Math.exp(-((near(b) / w) ** 2)) * q * q; k += l * g; h -= 0.42 * g; }
      for (const [b, w, l, e] of fine) k += l * Math.exp(-((near(b) / w) ** 2) - ((z - e) / 0.13) ** 2);
      const fold = 0.2 * (1 - Math.abs(noise(x * 2.7 + s, y * 2.7, z * 2.7))) ** 7 + 0.13 * (1 - Math.abs(noise(x * 5.6, y * 5.6 + s, z * 5.6))) ** 6 + 0.02 * noise(x * 15, y * 15, z * 15); k += fold;
      return [x * k * R, y * k * R, z * (k - 0.35 * (k - 1)) * h * R * 0.74];
    }, 6);
  };
  const sit = [[page(-178, 40, 8), turn(-1), 21, 1], [page(148, 8, 8), turn(1), 21, 2], [page(-120, -128, 8), turn(-1), 19, 3], [[-356, 138, 60], [0, 0, 20], 22, 4], [[326, -150, 100], [0, 0, -20], 22, 5], [[-196, -226, 116], [0, 0, 5], 20, 6]];
  parts.macrophages = join(...sit.map(([p, t, R, s]) => place(place(mac(R, s), [0, 0, 0], [0, 0, s * 47]), p, t)));
}
{ // neighbours: fat cells, and a normal gland cut across
  const fat = [], fn = [], spots = [[-458, 232, -70, 56], [-366, 268, -96, 52], [-552, 196, -80, 54], [-286, 300, -120, 50], [-520, 300, -100, 58], [-414, 338, -120, 54], [-388, 176, -60, 40], [-574, 100, -90, 48], [496, -214, -50, 54], [414, -262, -60, 50], [588, -170, -80, 54], [560, -290, -70, 58], [330, -306, -70, 46], [474, -336, -90, 50], [-548, -300, -60, 56], [-452, -318, -60, 48]];
  spots.forEach(([x, y, z, R], i) => { fat.push(place(ball((a, b, c) => { let q = R * (1 + 0.045 * fbm(a * 1.3 + i, b * 1.3, c * 1.3, 2) + 0.003 * noise(a * 14, b * 14, c * 14)); for (const [X, Y, Z, S] of spots) { const dx = X - x, dy = Y - y, dz = Z - z, l = Math.hypot(dx, dy, dz); if (l < 1 || l > R + S) continue; const c1 = (a * dx + b * dy + c * dz) / l, wall = (l * l + R * R - S * S) / (2 * l) - 0.8; if (c1 > 0.05) q = smin(q, wall / c1, 7); } return [a * q, b * q, c * q]; }, 5), [x, y, z])); const t = 2.2 + i * 1.7; fn.push(place(nucleus(9, 3.4, 5, i, 0.05, 3), [x + R * 0.72 * Math.cos(t), y + R * 0.72 * Math.sin(t), z + R * 0.62], [0, 0, t / D + 90])); });
  parts.fat = join(...fat); parts['fat-nuclei'] = join(...fn);
  const GX = 446, GY = 292, GZ = -60, n = 21, IN = 30, OUT = 74, ga = (x, y) => { const q = Math.hypot(x, y * 1.12), t = Math.atan2(y * 1.12, x) / 6.2832 + 0.5 + 0.004 * noise(x * 0.05, y * 0.05, 1), k = t * n, e = Math.min(k - Math.floor(k), 1 - (k - Math.floor(k))) * (6.2832 * q) / n; return { q: q + 2.4 * noise(x * 0.03, y * 0.03, 4), e }; };
  const S = sheet((x, y) => { const g = ga(x, y), w = Math.max(1.5 - g.e, g.q - OUT + 2.4, IN + 2.6 - g.q); const h = g.q < IN ? -26 * step01(IN, IN - 8, g.q) : -10 * step01(0.3, -5, w); return [GX + x, GY + y, GZ + h]; }, (x, y) => { const g = ga(x, y); return [g.q - OUT, Math.max(1.5 - g.e, g.q - OUT + 2.4, IN + 2.6 - g.q) + 0.3, g.q - IN]; }, [-84, 84], [-80, 80], 0.8);
  parts['gland-wall'] = keep(S, (s) => s(0), (s) => -s(1), (s) => -s(2)); parts['gland-cell'] = keep(S, (s) => s(0), (s) => s(1), (s) => -s(2)); parts['gland-lumen'] = keep(S, (s) => s(2));
  parts['gland-nuclei'] = join(...Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n - 0.5) * 6.2832; return place(nucleus(7.4, 5, 5, i, 0.05, 3), [GX + 60 * Math.cos(a), GY + (60 * Math.sin(a)) / 1.12, GZ - 5], [0, 0, a / D]); }));
}
if (process.argv[1].endsWith('tumour.mjs')) await write('tumour', parts);
