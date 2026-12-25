/**
 * A tumour that grew out of a lining, seen close up and cut open at z = 0 (1 unit = 0.5 µm): normal cells left and right, a hill
 * of cancer cells in the middle that has broken through the membrane, a vessel below. Every cell on the crest is one stop of the
 * cancer-treatments drawing: one divides, two have an open nucleus. → research/evidence/anatomy/shapes/treatments.glb
 *   node scripts/illustrations/shapes/treatments.mjs   then   node scripts/illustrations/shapes/tumour-shots.mjs tx-hill-a …
 */
import { join, place, smin, tube, write } from './sculpt.mjs';
import { ball, bump, clamp, fbm, keep, lumpyCell, noise, nucleus, seeded, sheet, step01 } from './tissue-kit.mjs';

const parts = {}, rnd = seeded(77001), D = Math.PI / 180, X0 = -216, X1 = 216;
export const base = (x) => -36 + 2.6 * Math.sin(x * 0.03 + 0.6) + 1.4 * Math.sin(x * 0.071);
export const STOPS = [-80, -53, -26.5, 0, 26.5, 53, 80];
/** < 0 inside the tumour (front face) */
const T = (x, y) => { const up = y > -10, q = up ? 2.7 : 2.15, k = (Math.abs(x / (up ? 117 : 110)) ** q + Math.abs((y + 10) / 66) ** q) ** (1 / q); return (k - 1) * 66 - 5.5 * noise(x * 0.024, y * 0.03, 3) - 1.6 * noise(x * 0.07, y * 0.07, 9); };
export const crest = (x) => { let y = 80; while (T(x, y) > 0 && y > -80) y -= 0.5; return y; };
const vor = (seeds, size = 34, W = 1.5) => {
  const H = new Map(), key = (a, b) => a * 4096 + b; seeds.forEach((s, i) => { const k = key(Math.floor(s[0] / size) + 2048, Math.floor(s[1] / size) + 2048); (H.get(k) ?? H.set(k, []).get(k)).push(i); });
  return (x, y) => {
    const a = Math.floor(x / size) + 2048, b = Math.floor(y / size) + 2048, near = []; for (let n = 1; n < 6 && near.length < 5; n++) { near.length = 0; for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) { const h = H.get(key(a + p, b + q)); if (h) near.push(...h); } }
    if (!near.length) return { i: 0, e: 0 }; let bi = -1, bd = 1e9; for (const i of near) { const d = (seeds[i][0] - x) ** 2 + (seeds[i][1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
    let sum = 0; const s = seeds[bi]; for (const j of near) { if (j === bi) continue; const t = seeds[j], dx = t[0] - s[0], dy = t[1] - s[1], l = Math.hypot(dx, dy) || 1, v = ((s[0] + t[0]) / 2 - x) * (dx / l) + ((s[1] + t[1]) / 2 - y) * (dy / l); if (v < 14) sum += Math.exp(-v / W); }
    return { i: bi, e: sum ? -W * Math.log(sum) : 14 };
  };
};

/* ── cancer cells, cut open ── */
const seeds = STOPS.map((x, i) => [x, crest(x) - 15.5, i + 1]);
for (let n = 0; n < 40000; n++) { const x = -125 + 250 * rnd(), y = -85 + 150 * rnd(); if (T(x, y) > -9 || seeds.some((s) => Math.hypot(s[0] - x, s[1] - y) < (s[2] ? 25 : 23))) continue; seeds.push([x, y, 0]); }
const vt = vor(seeds), warp = (x, y) => vt(x + 2 * noise(x * 0.09, y * 0.09, 21), y + 2 * noise(x * 0.09, y * 0.09, 22));
{
  const relief = (d, w, x, y) => Math.max(-15 * step01(0.4, -7.5, w) - 0.7 * noise(x * 0.24, y * 0.24, 7) * step01(-1, -5, w) - 0.28 * noise(x * 0.9, y * 0.9, 2) * step01(-2, -6, w), -16) - (d > -3 ? 0.4 * (d + 3) ** 2 : 0);
  const at = (x, y) => { const c = warp(x, y), d = T(x, y); return [d, Math.max(1.35 - c.e, d + 2.9)]; };
  const S = sheet((x, y) => { const [d, w] = at(x, y); return [x, y, relief(d, w, x, y)]; }, at, [-130, 130], [-84, 66], 0.42);
  parts['wall-t'] = keep(S, (s) => s(0) - 1.8, (s) => -s(1) - 0.4); parts['cell-t'] = keep(S, (s) => s(0) - 1.8, (s) => s(1) + 0.4);
}
{
  const nu = [], mt = [], vs = [], er = [], go = [], M = ball((x, y, z) => [x * 3.5 * (1 - 0.1 * Math.cos(x * 14)), y * 1.45 * (1 + 0.13 * Math.sin(x * 15)), z * 1.45 * (1 + 0.13 * Math.sin(x * 15))], 4), V = ball(() => 1, 3);
  seeds.forEach(([x, y, stop], n) => {
    const own = [[x, y, 9.5]];
    if (stop === 1) return; // the dividing cell is made below
    if (stop !== 2 && stop !== 3) nu.push(place(nucleus(7.4 + 1.6 * rnd(), 7 + 1.4 * rnd(), 6, n, 0.26, 5), [x, y, -9], [0, 0, 180 * rnd()]));
    if (stop || y > 0) { // folded membranes hugging the nucleus, and a stack
      const a0 = 6.28 * rnd(); for (let k = 0; k < 3; k++) { const R = 10.2 + k * 1.5, L = 1.5 - 0.25 * k; er.push(tube(Array.from({ length: 16 }, (_, i) => { const a = a0 + (i / 15 - 0.5) * 2 * L; return [x + Math.cos(a) * (R + 0.35 * Math.sin(i * 1.3 + k)), y + Math.sin(a) * (R + 0.35 * Math.sin(i * 1.3 + k)) * 0.97, -11.2, 0.62]; }), 8, 3)); }
      const b = a0 + 2.9; for (let k = 0; k < 4; k++) go.push(tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8 - 0.5, r = 10 + k * 1.15; return [x + Math.cos(b + t * 0.62) * r, y + Math.sin(b + t * 0.62) * r, -11.2, 0.46 + (i === 0 || i === 8 ? 0.22 : 0)]; }), 8, 3)); for (let k = -4; k < 5; k++) { own.push([x + Math.cos(b + k * 0.09) * 11.5, y + Math.sin(b + k * 0.09) * 11.5, 2.2]); }
    }
    for (let k = 0, c = 0; k < 120 && c < (stop ? 12 : 8); k++) { const a = rnd() * 6.28, q = 9.8 + 5.4 * rnd(), px = x + q * Math.cos(a), py = y + q * Math.sin(a), w = warp(px, py); if (seeds[w.i][0] !== x || w.e < 3.6 || T(px, py) > -6 || own.some((o) => Math.hypot(o[0] - px, o[1] - py) < o[2] + 2.3)) continue; own.push([px, py, 2.2]); c++; k % 3 ? mt.push(place(M, [px, py, -12], [0, 0, 180 * rnd()], 0.92)) : vs.push(place(V, [px, py, -12], [0, 0, 0], 0.9 + 0.7 * rnd())); }
  });
  parts['nuclei-t'] = join(...nu); parts['mito'] = join(...mt); parts['vesicles'] = join(...vs); parts['er'] = join(...er); parts['golgi'] = join(...go);
}
{ // the first stop: a cell in the middle of dividing — chromosomes lined up, held by spindle fibres
  const [x, y] = seeds[0], a = 24 * D, ax = [Math.cos(a), Math.sin(a)], px = [-ax[1], ax[0]], chr = [], sp = [], P = (u, v, z) => [x + ax[0] * u + px[0] * v, y + ax[1] * u + px[1] * v, z];
  for (let k = 0; k < 7; k++) { const v = (k - 3) * 2.75, z = -8.6 + 1.6 * (k % 2); for (const s of [-1, 1]) chr.push(tube([-2.1, -1, 0, 1, 2.1].map((t) => [...P(s * (0.75 + 0.34 * Math.abs(t)), v + t * 0.5, z), 0.95 - 0.2 * Math.abs(t / 2.1) ** 3]), 14, 8)); }
  for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) { const v = (k - 5) * 1.9; sp.push(tube([0, 0.33, 0.66, 1].map((t) => [...P(s * (11.4 * (1 - t) + 1.2 * t), v * t * (1 + 0.35 * (1 - t)), -10.4 + 0.7 * t), 0.22]), 6, 4)); } for (let k = 0; k < 8; k++) { const b = (k / 7 - 0.5) * 3.4; sp.push(tube([[...P(s * 11.4, 0, -10.4), 0.2], [...P(s * (11.4 + 3.6 * Math.cos(b)), 3.6 * Math.sin(b), -11), 0.16]], 6, 1)); } sp.push(place(ball(() => 1.1, 2), P(s * 11.4, 0, -10.2))); }
  parts['chromosomes'] = join(...chr); parts.spindle = join(...sp);
}
{ // stops 2 and 3: an open nucleus with a stretch of DNA inside
  const rim = [], bowl = [], a = [], b = [], pr = [];
  for (const i of [1, 2]) {
    const [x, y] = seeds[i], R = 9.4, tw = 0.62; rim.push(tube(Array.from({ length: 41 }, (_, k) => { const t = (k / 40) * 6.2832; return [x + R * Math.cos(t) * 1.04, y + R * Math.sin(t) * 0.96, -5.2, 0.85 + 0.12 * Math.sin(t * 9)]; }), 10, 3));
    bowl.push(sheet((u, v) => { const q = Math.max(v, 0.001) * R; return [x + q * Math.cos(u) * 1.04, y + q * Math.sin(u) * 0.96, -5.4 - 7 * Math.sqrt(Math.max(0, 1 - v * v)) - 0.35 * noise(q * Math.cos(u) * 0.5, q * Math.sin(u) * 0.5, i)]; }, null, [0, 6.2833], [0, 1], 0.12, 0.05, true));
    const n = 26, at = (k, o, r = 1.75) => { const s = (k / (n - 1) - 0.5) * 15, w = 1.4 * Math.sin(s * 0.32); return [x + s, y + w + r * Math.cos(k * tw + o), -6.6 + r * Math.sin(k * tw + o)]; };
    a.push(tube(Array.from({ length: n }, (_, k) => [...at(k, 0), 0.42]), 8, 3)); b.push(tube(Array.from({ length: n }, (_, k) => [...at(k, 2.6), 0.42]), 8, 3)); for (let k = 1; k < n; k++) pr.push(tube([[...at(k, 0), 0.24], [...at(k, 2.6), 0.24]], 6, 1));
  }
  parts['nucleus-rim'] = join(...rim); parts['nucleus-in'] = join(...bowl); parts['dna-a'] = join(...a); parts['dna-b'] = join(...b); parts['dna-pairs'] = join(...pr);
}

/* ── normal lining: tall cells side by side, and their tops running back to the horizon ── */
const HT = 35, tops = [], edge = (x, z) => Math.hypot(x / 122, z / 96) - 1; // where the tumour stands on the ground plan
for (let j = 0; j < 17; j++) for (let x = X0 - 40 + (j % 2) * 8.7; x < X1 + 40; x += 17.4) tops.push([x + (j ? 4 : 1.6) * (rnd() - 0.5), -7 - j * 15 + (j ? 3.4 * (rnd() - 0.5) : 0)]);
const vn = vor(tops, 24, 1.1), ground = (x, z) => base(x) + HT + 7 * step01(-30, -200, z) * Math.sin(x * 0.017 + 1.2) - 24 * step01(-120, -260, z);
const topN = (x, z) => { const c = vn(x, z); return ground(x, z) + 5.6 * (1 - Math.exp(-Math.max(c.e, 0) / 2.5)) + 0.4 * noise(x * 0.95, z * 0.95, 1) * step01(-1, -9, z) - 9 * step01(0.12, -0.02, edge(x, z)); };
parts['top-n'] = keep(sheet((x, z) => [x, topN(x, z), z], (x, z) => [-edge(x, z) * 100 - 2], [X0, X1], [-250, 0], 0.85, 0.95, true), (s) => s(0));
{
  const cs = tops.filter((t) => t[1] > -9).map((t) => [t[0], base(t[0]) + 18, 0]), vf = vor(cs, 26, 1.2);
  const at = (x, y) => { const e = vf(x, y).e, d = Math.max(base(x) + 0.8 - y, y - topN(x, -0.4), 1.5 - T(x, y)); return [d, Math.max(1.15 - e, d + 2.6)]; };
  const S = sheet((x, y) => { const [d, w] = at(x, y); return [x, y, -11 * step01(0.4, -5.4, w) - 0.5 * noise(x * 0.3, y * 0.3, 7) - (d > -2 ? 0.4 * (d + 2) ** 2 : 0)]; }, at, [X0, X1], [-46, 14], 0.5);
  parts['wall-n'] = keep(S, (s) => s(0) - 1.2, (s) => -s(1) - 0.2); parts['cell-n'] = keep(S, (s) => s(0) - 1.2, (s) => s(1) + 0.2);
  const nn = [], hair = [], M = ball((x, y, z) => [x * 2.9, y * 1.15 * (1 + 0.12 * Math.sin(x * 14)), z * 1.15], 3), mi = [];
  cs.forEach(([x], i) => { const y = base(x) + 13 + 1.4 * (rnd() - 0.5); if (T(x, y) < 8 || x < X0 || x > X1) return; nn.push(place(nucleus(5, 7.2, 5, i, 0.05, 4), [x, y, -6.6])); for (let k = 0; k < 6; k++) { const px = x + 9 * (rnd() - 0.5), py = base(x) + 23 + 8 * rnd(); if (T(px, py) > 5) mi.push(place(M, [px, py, -8], [0, 0, 60 + 60 * rnd()], 0.85)); } });
  for (let r = 0; r < 5; r++) for (let x = X0 + r * 0.37; x < X1; x += 1) { const z = -0.4 - r * 1.5; if (vn(x, z).e < 0.9 || T(x, base(x) + HT) < 6) continue; const y = topN(x, z); hair.push(tube([[x, y - 0.6, z, 0.64], [x + 0.25 * noise(x * 2, r, 1), y + 2.7 + 0.5 * noise(x, r, 3), z, 0.58]], 6, 1)); }
  parts['nuclei-n'] = join(...nn); parts.brush = join(...hair); parts['mito-n'] = join(...mi);
}
{ // the hill seen from outside: rounded cells behind the cut
  const own = [], out = []; for (let n = 0; n < 40000; n++) { const t = Math.PI + rnd() * Math.PI, w = 1.0 * Math.sqrt(rnd()), x = 119 * w * Math.cos(t), z = 92 * w * Math.sin(t), h = Math.sqrt(Math.max(0, 1 - w * w)); if (z > -36) continue; const y = -12 + 67 * h ** 0.8 + 5 * noise(x * 0.024, z * 0.03, 3); if (own.every((o) => Math.hypot(o[0] - x, o[1] - y, o[2] - z) > 20)) own.push([x, y, z]); }
  own.forEach((p, i) => out.push(place(lumpyCell(12.6 + 3 * rnd(), i + 5, 4, i % 3 ? 0 : 2), p))); parts.pile = join(...out);
}

/* ── below the membrane ── */
parts.membrane = (() => { const g = (x) => T(x, base(x)) - 1, b = sheet((u, a) => { const y0 = base(u) - 2; return [u, y0 + 1.9 * Math.sin(a) + 0.25 * Math.sin(u * 1.2 + a * 3), -8 + 13 * Math.cos(a) ]; }, (u) => [-g(u)], [X0, X1], [0, 6.2832], 0.7, 0.22, true); return keep(b, (s) => s(0)); })();
parts.stroma = sheet((x, y) => [x, y, -62 + 9 * fbm(x * 0.02, y * 0.045, 2, 3) + 1.2 * noise(x * 0.07, y * 0.2, 5)], null, [X0, X1], [-150, -30], 1.6);
const cat = (P, t) => { const n = P.length - 1, x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), u = x - i, p = (j) => P[clamp(j, 0, n)]; return P[0].map((_, k) => { const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], e = p(i + 2)[k]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); }); };
const PATH = [[-240, -64, -14, 13], [-196, -62, -14, 13.5], [-150, -68, -12, 13], [-108, -82, -8, 13], [-60, -92, -6, 13.5], [0, -94, -6, 13], [60, -92, -6, 13], [112, -80, -10, 13], [158, -66, -14, 13], [200, -64, -14, 13], [244, -66, -14, 13]];
{
  const N = 760, fr = []; for (let i = 0; i <= N; i++) { const t = i / N, p = cat(PATH, t), q = cat(PATH, t + 0.004), o = cat(PATH, t - 0.004); let Q = [0, 1, 2].map((k) => q[k] - o[k]); const l = Math.hypot(...Q); Q = Q.map((x) => x / l); const vd = [0, 0.2, 0.98], dt = Q[0] * vd[0] + Q[1] * vd[1] + Q[2] * vd[2]; let U = vd.map((x, k) => x - Q[k] * dt); const lu = Math.hypot(...U); U = U.map((x) => x / lu); fr.push({ p, U, W: [Q[1] * U[2] - Q[2] * U[1], Q[2] * U[0] - Q[0] * U[2], Q[0] * U[1] - Q[1] * U[0]] }); }
  const sv = [], r = seeded(31); for (let s = -20; s < 520; s += 30) for (let k = -1; k < 7; k++) sv.push([s + (k % 2) * 15 + 8 * (r() - 0.5), (k * 14 + 4 * (r() - 0.5)) * 2]); const vv = vor(sv, 34, 1.2);
  const pt = (i, a, d) => { const f = fr[clamp(Math.round(i), 0, N)], c = Math.cos(a), s = Math.sin(a), q = f.p[3] + d; return [0, 1, 2].map((k) => f.p[k] + (f.U[k] * c + f.W[k] * s) * q); }, win = (i) => 1.42 + 0.04 * noise(i * 0.09, 1, 1), wrap = (a) => (a > Math.PI ? a - 2 * Math.PI : a);
  const mk = (d, flip) => sheet((i, a) => pt(i, a, d === 0 ? -1.2 * (1 - Math.exp(-Math.max(vv((i / N) * 480, (a + Math.PI) * 13 * 2).e, 0) / 2.2)) : d + 0.5 * noise(i * 0.05, Math.cos(a) * 3, Math.sin(a) * 3)), (i, a) => [win(i) - Math.abs(wrap(a))], [0, N], [-Math.PI, Math.PI + 0.001], 1, 0.06, flip);
  parts['vessel-out'] = keep(mk(2.6, true), (s) => s(0)); parts['vessel-in'] = keep(mk(0, false), (s) => s(0)); parts['vessel-rim'] = join(...[-1, 1].map((q) => sheet((i, k) => pt(i, q * win(i), k), null, [0, N], [-1, 3.4], 1, 0.7, q > 0)));
  const rc = ball((x, y, z) => { const q = Math.min(x * x + z * z, 1), t = 0.5 * Math.sqrt(1 - q) * (0.21 + 2.2 * q - 1.3 * q * q) * 0.95; return [x * 7.6, Math.sign(y) * t * 7.6, z * 7.6]; }, 4), red = [];
  for (let n = 0, P = []; n < 1500 && P.length < 42; n++) { const i = Math.round(N * r()), f = fr[i], a = 6.283 * r(), q = 5.5 * Math.sqrt(r()), p = [0, 1, 2].map((k) => f.p[k] + (f.U[k] * Math.cos(a) + f.W[k] * Math.sin(a)) * q); if (P.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 12)) continue; P.push(p); red.push(place(rc, p, [180 * r(), 90 * r(), 180 * r()], 0.94)); }
  parts['red-cells'] = join(...red);
}
{
  const r = seeded(404), A = [], B = [];
  for (let i = 0; i < 420; i++) { const x0 = X0 - 40 + 440 * r(), y0 = -44 - 70 * r(), z0 = -50 + 44 * r(), L = 50 + 110 * r(), tilt = 0.7 * (r() - 0.5), am = 2 + 5 * r(), q = 0.03 + 0.05 * r(), ph = r() * 6, w = 0.5 + 1.3 * r() ** 2, n = Math.ceil(L / 7), p = []; let ok = true; for (let k = 0; k <= n; k++) { const s = (k / n) * L, x = x0 + s * Math.cos(tilt), y = y0 + s * Math.sin(tilt) + am * Math.sin(s * q * 2 + ph), z = Math.min(-3, z0 + 3 * Math.sin(s * q + ph * 2)); const v = PATH.findIndex((e) => e[0] > x), c = PATH[Math.max(1, v)] ?? PATH.at(-1), o = PATH[Math.max(0, v - 1)] ?? c, t = clamp((x - o[0]) / (c[0] - o[0] || 1), 0, 1), cy = o[1] + (c[1] - o[1]) * t; if (y > base(x) - 7 || (Math.abs(y - cy) < 16 && z > -30) || (z > -18 && T(x, y) < 4)) { ok = false; break; } p.push([x, y, z, w]); } if (ok) (i % 3 ? A : B).push(tube(p, w > 1.2 ? 9 : 7, 3)); }
  parts['fibres-a'] = join(...A); parts['fibres-b'] = join(...B);
  const Fb = [], FN = []; [[-172, -47, -12, 6], [-196, -88, -12, -6], [-140, -96, -14, -12], [168, -48, -12, -8], [140, -98, -14, 14], [196, -90, -12, 4], [-20, -118, -12, 3], [70, -120, -12, -4]].forEach(([x, y, z, a], i) => { Fb.push(place(ball((u, v, w) => { const t = Math.abs(u), k = 1 - 0.72 * t; return [u * 27, v * 4.8 * k + 2.2 * Math.sin(u * 3 + i), w * 4 * k]; }, 5), [x, y, z], [0, 0, a])); FN.push(place(nucleus(7, 2.9, 3.2, i + 60, 0.05), [x, y + 0.3, z + 2.2], [0, 0, a])); });
  parts.fibroblasts = join(...Fb); parts['fibroblast-nuclei'] = join(...FN); void bump;
}
if (process.argv[1].endsWith('treatments.mjs')) { await write('treatments', parts); console.log('stops', STOPS.map((x, i) => [x, +seeds[i][1].toFixed(1), +crest(x).toFixed(1)].join(' '))); }
