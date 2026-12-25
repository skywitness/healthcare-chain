/**
 * The filter in the wall of a glomerular capillary, cut out as a block (kidney-filter): blood on top, then the lining with its pores, the
 * basement membrane, and the feet of the podocytes with slits between them. From left to right one layer after the other is taken away.
 * 1 unit = 2 nm, drawn to scale: pores 70 nm, membrane 320 nm, slits 40 nm, a red cell 7.5 µm. `sick` is the wall after years of diabetes.
 *   node scripts/illustrations/shapes/kidney-wall.mjs [well|sick]   → shapes/kidney-wall.glb, shapes/kidney-sick.glb
 */
import { smax, smin, surface, write } from './sculpt.mjs';
import { ball, balls, disc, fbm, keep, merge, noise, nucleus, place, seeded, sheet, step01, tube } from './kidney-kit.mjs';

function wall({ x0, x1, depth, endoTo, gbmTo, T, feet, H, gapPore = 62, poreR = 17.5, seed = 7, red, mols }) {
  const O = {}, r = seeded(seed * 131 + 9), torn = (z, k, a = 26) => a * noise(z * 0.012, k, 3) + 8 * noise(z * 0.05, k, 8);
  /* lining with pores */
  const holes = []; for (let j = 0, z = 14; z > -depth - 40; j++, z -= gapPore * 0.87) for (let x = x0 - 40; x < endoTo + 60; x += gapPore) holes.push([x + (j % 2) * gapPore * 0.5 + 9 * (r() - 0.5), z + 9 * (r() - 0.5), poreR * (0.88 + 0.26 * r())]);
  const cell = 70, map = new Map(); holes.forEach((h) => { const k = `${Math.floor(h[0] / cell)},${Math.floor(h[1] / cell)}`; (map.get(k) ?? map.set(k, []).get(k)).push(h); });
  const pore = (x, z) => { let d = 99; const a = Math.floor(x / cell), b = Math.floor(z / cell); for (let i = a - 1; i < a + 2; i++) for (let j = b - 1; j < b + 2; j++) for (const h of map.get(`${i},${j}`) ?? []) d = Math.min(d, Math.hypot(x - h[0], z - h[1]) - h[2]); return d; };
  const lift = (x, z) => 5 * noise(x * 0.006, z * 0.008, 4) + 3 * noise(x * 0.02, z * 0.02, 1);
  O.endo = surface((x, y, z) => { const m = 20 + lift(x, z), e = Math.abs(y - m) - 14, p = -pore(x, z); return smax(smax(smax(e, p, 12), z, 4), x - endoTo - torn(z, 1), 8); }, [x0, -6, -depth], [endoTo + 50, 48, 6], 3.1);
  { const L = []; for (let i = 0; i < ((endoTo - x0) * depth) / 700; i++) { const x = x0 + (endoTo - x0 - 10) * r(), z = -depth * r(); if (pore(x, z) < 3) continue; const y = 33 + lift(x, z), h = 9 + 9 * r(), a = 10 * (r() - 0.5), b = 10 * (r() - 0.5); L.push(tube([[x, y, z, 1.5], [x + a * 0.6, y + h * 0.5, z + b, 1.2], [x + a * 1.6, y + h, z + b * 1.5, 0.9]], 5, 3)); } O.fuzz = merge(L); }
  /* basement membrane: a slab with a web of fibres on its open sides */
  const top = (x, z) => 0 + 3.2 * fbm(x * 0.03, z * 0.03, 2, 3), edge = (z) => gbmTo + torn(z, 5), foldy = (x) => 5 * noise(x * 0.01, 2, seed);
  O.gbm = surface((x, y, z) => smax(smax(smax(y - top(x, z) - 1, -(y + T - foldy(x)), 5), z - 2 * fbm(x * 0.04, y * 0.04, 5, 3), 4), x - edge(z) - 6 * noise(y * 0.03, z * 0.03, 2), 6), [x0, -T - 14, -depth], [Math.min(gbmTo + 50, x1), 14, 8], 5);
  { const L = [], web = (n, put, flat) => { for (let i = 0; i < n; i++) { let u = r(), v = r(), a = r() * 6.283; const p = []; for (let k = 0; k < 7; k++) { p.push(put(u, v, k)); a += 1.1 * (r() - 0.5); u += (Math.cos(a) * 15) / flat[0]; v += (Math.sin(a) * 15) / flat[1]; } if (p.some((q) => !q)) continue; L.push(tube(p, 5, 2)); } }, W = Math.min(gbmTo, x1) - x0;
    web(W * 0.95 * (T / 160), (u, v, k) => (v < 0.02 || v > 0.98 || u < 0 || u > 0.985 ? null : [x0 + W * u, -T * v, 2.4 + 1.6 * (k % 2), 1.5 + 0.5 * ((k * 7) % 3) * 0.5]), [W, T]);
    if (gbmTo < x1) web(620, (u, v, k) => { const x = endoTo + 30 + (gbmTo - endoTo - 40) * u, z = -depth * v; return u < 0 || u > 1 || v < 0 || v > 1 ? null : [x, top(x, z) + 2.6 + 1.4 * (k % 2), z, 1.6]; }, [gbmTo - endoTo, depth]);
    O.web = merge(L); }
  /* podocyte feet: soles side by side under the membrane, in turn from two neighbours */
  const Y = -T - 4, wave = (z, k) => 7 * Math.sin(z * 0.011 + k * 0.8) + 4 * noise(z * 0.02, k, 3), F = feet;
  const foot = (f, i, x, y, z) => { const c = (f.a + f.b) / 2 + wave(z, (i >> 1) * 0.6) * (f.calm ?? 1), w = (f.b - f.a) / 2, h = (f.h ?? H) * (1 + 0.1 * noise(z * 0.01, i, 2)), dy = Math.max(0, Y - y); const q = (Math.abs(x - c) / w) ** 2.8 + (dy / h) ** 2.3; return Math.max((q ** (1 / 2.5) - 1) * Math.min(w, h) * 0.8, y - Y - foldy(x) * 0.8); };
  for (const k of [0, 1]) {
    const mine = F.map((f, i) => [f, i]).filter(([f]) => f.k === k); if (!mine.length) continue; const zc = k ? -depth * 0.94 : -depth * 0.52, yc = Y - H - 84, R = k ? 46 : 52;
    const stem = (x, y, z) => Math.hypot(y - yc - 14 * noise(x * 0.006, k, 4), z - zc) - R * (1 + 0.12 * noise(x * 0.01, k, 1));
    O[`feet-${k ? 'b' : 'a'}`] = surface((x, y, z) => { let d = stem(x, y, z); for (const [f, i] of mine) { if (Math.abs(x - (f.a + f.b) / 2) > (f.b - f.a) / 2 + 60) continue; const c = (f.a + f.b) / 2, w = Math.min((f.b - f.a) * 0.24, 30); const leg = Math.max(Math.hypot((x - c) / 1, (z - zc) / 1.6) - w * (1 + 0.5 * step01(-40, 40, y - yc - 40)), y - Y + H * 0.5, yc - y); d = smin(d, smin(foot(f, i, x, y, z), leg, 26), 24); } return smax(d, z - 0.5, 5); }, [x0, yc - 90, -depth], [x1, Y + 12, 4], 5.2);
  }
  /* zips: thin bridges across every slit */
  { const L = []; for (let i = 0; i < F.length - 1; i++) { const a = F[i], b = F[i + 1], g = b.a - a.b; if (g > 60) continue; for (let z = -3; z > -depth; z -= 7) { const xa = a.b + wave(z, (i >> 1) * 0.6) * (a.calm ?? 1) - 4, xb = b.a + wave(z, ((i + 1) >> 1) * 0.6) * (b.calm ?? 1) + 4, y = Y - 16; if (xb - xa < 3) continue; const m = (xa + xb) / 2; L.push(tube([[xa, y - 1, z, 1.5], [m, y - 4, z + 2.4 * (i % 2 ? 1 : -1), 1.5], [xb, y - 1, z, 1.5]], 5, 3)); if (z < -9) L.push(tube([[m, y - 4, z + 2, 1.7], [m + 1, y - 4, z + 9, 1.7]], 5, 1)); } } O.zip = merge(L); }
 
  if (red) { const D = disc(3750 / 2, 5), P = []; for (const [p, a] of red) P.push(place(D, p, a)); O.red = merge(P); }
  if (mols) {
    const B = { water: [], salt: [], sugar: [], urea: [] }, KIND = ['water', 'water', 'water', 'water', 'salt', 'salt', 'sugar', 'urea'], S = { water: 3.1, salt: 3.4, sugar: 4.8, urea: 4 }; const add = (x, y, z) => { const k = KIND[Math.floor(r() * 8)]; B[k].push([x, y, z, S[k]]); };
    for (let i = 0; i < 620; i++) add(x0 + 20 + (endoTo - x0 + 60) * r(), 62 + 250 * r() ** 1.3, -depth * r()); // in the blood
    for (let i = 0; i < 150; i++) { const h = holes[Math.floor(r() * holes.length)]; if (h[0] < x0 || h[0] > endoTo - 20 || h[1] > -4) continue; add(h[0] + 14 * (r() - 0.5), 4 + 50 * r(), h[1] + 14 * (r() - 0.5)); }
    for (let i = 0; i < 230; i++) add(x0 + 12 + (gbmTo - x0 - 30) * r(), -8 - (T - 14) * r(), 5 + 3 * r()); // on their way through the membrane
    for (let i = 0; i < F.length - 1; i++) { const m = (F[i].b + F[i + 1].a) / 2; for (let j = 0; j < 13; j++) { const y = Y - 4 - (H + 30) * r(); add(m + wave(0, (i >> 1) * 0.6) + 9 * (r() - 0.5), y, 3 + 5 * r()); } }
    for (let i = 0; i < 260; i++) add(x0 + 20 + (x1 - x0 - 40) * r(), Y - H - 40 - 260 * r(), 30 + 60 * r()); // urine side
    for (const [k, L] of Object.entries(B)) O[k] = balls(L, 2);
  }
  return O;
}
/** feet between a and b: widths and slits in turn */
const row = (a, b, w, g, seed) => { const r = seeded(seed), F = []; for (let x = a, i = 0; x < b; i++) { const q = w * (0.86 + 0.3 * r()); F.push({ a: x, b: x + q, k: i % 2 }); x += q + g; } return F; };
const want = process.argv.slice(2), go = (k) => !want.length || want.includes(k);
if (go('well')) await write('kidney-wall', wall({ x0: -740, x1: 800, depth: 560, endoTo: -90, gbmTo: 300, T: 160, H: 120, feet: row(-730, 760, 136, 20, 5), red: [[[-527, 2215, -600], [44, 0, 8]]], mols: true }));
if (go('sick')) await write('kidney-sick', wall({ x0: -430, x1: 430, depth: 420, endoTo: 900, gbmTo: 900, T: 290, H: 74, gapPore: 96, poreR: 16, seed: 3, feet: [{ a: -470, b: -60, k: 0, h: 62, calm: 0.3 }, { a: 96, b: 480, k: 1, h: 66, calm: 0.3 }], mols: false }));
