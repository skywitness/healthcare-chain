// The airway lining with an infected cell and a dying one, viruses, and the tissue below → shapes/immune-airway.glb
//   node scripts/illustrations/shapes/genemol.mjs first (antibody, ribosome), then this, immune-node.mjs, immune-arm.mjs, immune-shots.mjs
import { write } from './sculpt.mjs';
import { keep, nucleus, sheet, voronoi } from './tissue-kit.mjs';
import { LEN, THICK as T, along, antibody, at, ball, balls, capsule, clock, curve, dendritic, fbm, frame, inside, lean, library, lymphocyte, merge, molecules, neutrophil, noise, place, seeded, smax, smin, step01, store, surface, tube, vessel, virus } from './immune-kit.mjs';
import { bilayer, strand } from './worldkit.mjs';
const { add, done } = store(), log = clock(), M = await molecules(), L = await library(); log('loaded');

/* ── cells in the cut: [width, kind]  c ciliated, g goblet, A infected, B dying ── */
const ROW = [[66, 'c'], [58, 'g'], [70, 'c'], [72, 'c'], [140, 'A'], [68, 'c'], [56, 'g'], [68, 'c'], [64, 'c'], [104, 'B'], [70, 'c'], [64, 'c'], [58, 'g'], [70, 'c'], [66, 'c'], [72, 'c'], [60, 'g'], [70, 'c'], [70, 'c'], [70, 'c'], [70, 'c']];
let q = 8; const CELLS = ROW.map(([w, k]) => { const a = q; q += w; return { a, b: q, c: a + w / 2, w, k }; }).filter((c) => c.a < LEN);
export const cellOf = (k) => CELLS.find((c) => c.k === k);
const BASAL = CELLS.flatMap((c, i) => (i % 3 === 1 && !'AB'.includes(c.k) && !'AB'.includes(CELLS[i + 1]?.k) ? [{ s: c.b + 4, w: 27, h: 46 }] : []));
const wob = (i, t) => 4.5 * Math.sin(t * 0.03 + i * 2.1) * step01(0, 40, t) + 2.5 * noise(t * 0.05, i * 7.3, 2);
/** which cell, and how far from its border */
const look = (s, t) => {
  let i = CELLS.findIndex((c, n) => s < c.b + wob(n + 1, t)); if (i < 0) i = CELLS.length - 1; const c = CELLS[i]; let e = Math.min(s - c.a - wob(i, t), c.b + wob(i + 1, t) - s), k = c.k, id = i;
  for (const b of BASAL) { const u = (s - b.s) / b.w; if (Math.abs(u) > 1.4) continue; const top = T - b.h * (1 - u * u), d = (t - top) * 0.8; if (d > 0 && Math.abs(u) < 1) { e = Math.min(d, (1 - Math.abs(u)) * b.w * 0.9 + 1); k = 'b'; id = 100 + b.s; } else e = Math.min(e, Math.max(-d, 0) + Math.max(0, Math.abs(u) - 1) * 9); }
  return { e: Math.min(e, t, T - t), k, id };
};
const RIM = 2.6;
{
  const kinds = ['c', 'g', 'A', 'B', 'b'];
  const relief = (s, t) => { const l = look(s, t), deep = l.k === 'B' ? 40 : l.k === 'A' ? 26 : 19; return -deep * step01(RIM * 0.5, l.k === 'A' ? 17 : 12, l.e) - 1.1 * noise(s * 0.09, t * 0.09, 3) * step01(4, 10, l.e); };
  const S = sheet((s, t) => inside(s, t, t > T ? -0.8 * (t - T) : relief(s, t)), (s, t) => { const l = look(s, t); return [t - T, l.e - RIM, ...kinds.map((k) => (l.k === k ? -Math.max(l.e, 0.01) : Math.max(l.e, 0.01)))]; }, [0, 1150], [0, T], 0.9, 0.9, true);
  add('wall', keep(S, (v) => v(1), (v) => -Math.min(v(4), v(5)))); add('wall-A', keep(S, (v) => v(1), (v) => v(4))); add('wall-B', keep(S, (v) => v(1), (v) => v(5)));
  kinds.forEach((k, i) => add(`cyto-${k}`, keep(S, (v) => -v(1), (v) => v(2 + i))));
  log('cut face');
  // basement membrane, a ribbon that goes back a little
  add('basement', sheet((s, a) => inside(s, T + 6 * Math.sin(a) + 3 + 0.8 * noise(s * 0.05, 1, 1), -3 + 6 * Math.cos(a)), null, [0, 1150], [-1.57, 1.8], 3, 0.3, true));
}
/* ── the surface: rises behind like the inside of a pipe ── */
const g0 = seeded(4), seeds = CELLS.map((c) => [c.c, -14, c.k]);
for (let z = -62, r = 0; z > -330; z -= 50, r++) for (let s = -20 + (r % 2) * 30; s < 1150; s += 58) seeds.push([s + 18 * (g0() - 0.5), z + 14 * (g0() - 0.5), g0() < 0.17 ? 'g' : 'c']);
const vor = voronoi(seeds, 60), rise = (z) => 116 * (Math.max(0, -z - 20) / 200) ** 2.1;
const top = (s, z) => { const c = vor(s, z), k = seeds[c.i][2], e = Math.max(0, c.e); return { h: rise(z) + (k === 'g' ? 7.5 : 3.6) * (1 - Math.exp(-e / 7)) - 1 + 0.6 * noise(s * 0.12, z * 0.12, 5), k, e, i: c.i }; };
const above = (s, h, z) => inside(s, -h, z);
{
  const S = sheet((s, z) => above(s, top(s, z).h * step01(3, -7, z), z), (s, z) => { const c = top(s, z); return [c.k === 'g' ? -c.e : c.e]; }, [0, 1150], [-292, 0], 2.2, 2.2, true);
  add('top-g', keep(S, (v) => v(0))); add('top-c', keep(S, (v) => -v(0))); log('surface');
  const g = seeded(12), hairs = { near: [], far: [] };
  for (let z = -5; z > -262; z -= z > -80 ? 7.6 : 14) for (let s = 2 + 4 * g(); s < 1140; s += z > -80 ? 6.4 : 12.5) {
    const a = s + 3 * (g() - 0.5), b = z + 3 * (g() - 0.5), c = top(a, b); if (c.k === 'g' || c.e < 4) continue; if (c.k === 'A' && (g() < 0.62 || a > cellOf('A').c + 24)) continue; if (c.k === 'B') continue;
    const len = (31 + 7 * g()) * (z > -80 ? 1 : 0.86) * (c.k === 'A' ? 0.6 : 1), w = Math.sin(a * 0.05 + b * 0.02), lx = 9 + 9 * w, lz = 5 * Math.cos(a * 0.06), P = [0, 0.35, 0.7, 1].map((u) => [...above(a + lx * u * u, c.h - 1 + len * u * (1 - 0.1 * Math.abs(w) * u), b + lz * u * u), (z > -80 ? 1.5 : 2.1) - 0.65 * u]);
    hairs[z > -80 ? 'near' : 'far'].push(tube(P, 5, 2));
  }
  add('cilia', ...hairs.near); add('cilia-far', ...hairs.far); log(`cilia ${hairs.near.length + hairs.far.length}`);
}
/* ── what is inside the healthy cells ── */
const mitoB = ball((a, b, c) => [a * 7.4 * (1 - 0.07 * Math.cos(a * 15)), b * 3 * (1 + 0.13 * Math.sin(a * 15)), c * 3 * (1 + 0.13 * Math.sin(a * 15))], 3);
const nucA = [0, 1, 2].map((i) => nucleus(16, 24, 13, i * 5 + 2, 0.05)), nucR = [0, 1].map((i) => nucleus(14, 12, 10, i + 8, 0.05)), folds = (c, set) => { const tilt = lean(c.c), g = seeded(Math.round(c.c * 7)); return { tilt, g, set }; };
function healthy(c, i, pre = '') {
  const { tilt, g } = folds(c); const nt = 92 + 14 * ((i * 5) % 3) - 8; const w = c.w / 2;
  if (c.k === 'g') {
    add('nuclei', place(nucR[i % 2], inside(c.c, 132, -13), [0, 0, tilt])); const B = [];
    for (let n = 0; n < 900 && B.length < 60; n++) { const t = 6 + 96 * g(), m = (w - 8) * (1 - 0.35 * step01(55, 104, t)), s = c.c + (2 * g() - 1) * m, r = 5 + 3 * g(), p = inside(s, t, -14 + 5 * g()); if (B.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > (o[3] + r) * 0.8)) B.push([...p, r]); } add('mucin', balls(B, 3));
    add('mucus', surface((x, y, z) => { let d = 99; for (const [a, h, r] of [[-3, 9, 17], [6, 20, 12], [-2, 30, 8]]) { const p = above(c.c + a, h, -14); d = smin(d, Math.hypot(x - p[0], y - p[1], (z - p[2]) * 0.8) - r - 1.6 * noise(x * 0.1, y * 0.1, z * 0.1), 7); } return d; }, above(c.c, 16, -14).map((v) => v - 40), above(c.c, 16, -14).map((v) => v + 40), 1.5));
    return;
  }
  add(`${pre}nuclei`, place(nucA[i % 3], inside(c.c + 3 * (g() - 0.5), nt, -14), [0, 0, tilt + 6 * (g() - 0.5)]));
  const own = [[c.c, nt, 23]]; for (let n = 0; n < 200 && own.length < (c.w > 90 ? 16 : 10); n++) { const t = 14 + 128 * g() ** 1.25, s = c.c + (2 * g() - 1) * (w - 13), at0 = look(s, t); if (at0.k !== c.k || at0.e < 8) continue; if (own.some((o) => Math.hypot(o[0] - s, (o[1] - t) * (o[2] > 12 ? 0.75 : 1)) < o[2] + 5)) continue; own.push([s, t, 8]); if (own.length % 4 === 0) add(`${pre}vesicles`, balls([[...inside(s, t, -15), 2.6 + 1.6 * g()]], 2)); else add(`${pre}mito`, place(mitoB, inside(s, t, -15), [0, 0, tilt + 90 + 60 * (g() - 0.5)], 0.95)); }
}
CELLS.forEach((c, i) => { if (!'AB'.includes(c.k)) healthy(c, i); }); BASAL.forEach((b, i) => add('nuclei', place(nucR[i % 2], inside(b.s, T - 18, -12), [0, 0, lean(b.s)], 0.92)));
healthy(cellOf('A'), 1, 'wellA-'); healthy(cellOf('B'), 2, 'wellB-'); log('healthy cells');

const vir = (as, p, r, seed, lod = 'hi') => { const v = virus(p, r, seed, lod); add(`${as}-body`, v.body); add(`${as}-spikes`, v.spikes); };
/* ── the infected cell as a virus factory; u = 0…140 across, t down ── */
{
  const A = cellOf('A'), I = (u, t, z = -14) => inside(A.a + u, t, z), vesicle = (as, p, r, thick, head, cut = (x, y, z) => z - p[2] - 1.5) => { const m = bilayer((x, y, z) => Math.hypot(x - p[0], y - p[1], z - p[2]) - r, p.map((v) => v - r - 6), p.map((v) => v + r + 6), { thick, r: head, inner: 40, level: 1, seed: Math.round(p[0] + 700), slabStep: 1.1, cut }); add(`${as}-heads`, m.outer, m.inner); add(`${as}-slab`, m.slab); };
  // on the surface: receptors, one virus held, one being swallowed
  for (const [u, z] of [[12, -2], [22, -12], [33, -4], [50, -14], [62, -3], [74, -12], [90, -4], [128, -6]]) { const p = above(A.a + u, 1, z), a = above(A.a + u, 7, z); add('receptor', tube([[...p, 1.7], [...a, 1.5]], 8, 2), balls([[...above(A.a + u - 1.8, 9, z), 2.5], [...above(A.a + u + 1.8, 9.6, z), 2.5]], 2)); }
  vir('virus', above(A.a + 27, 19.5, -2), 10, 3);
  vesicle('sac', I(30, 34, -10), 16, 3.2, 1.15); vir('inner', I(30, 34, -8), 7.4, 5);
  // its RNA slips out and is read by ribosomes
  const rna = strand([I(38, 40, -4), I(48, 50, -3), I(42, 62, -5), I(28, 66, -6), I(22, 76, -6), I(34, 84, -5), I(52, 80, -5), I(70, 84, -5), I(88, 80, -6)], { r: 1.05, gap: 2.1, len: 3.5, base: 0.5, seed: 4, twist: 18 }); add('rna', rna.backbone); add('rna-base', ...rna.bases);
  for (const [u, t, n] of [[37, 84.5, 7], [58, 80.5, 12], [80, 82.5, 18]]) { for (const k of ['large', 'small', 'mid']) add(`ribo-${k}`, place(M[`ribo-${k}`], I(u, t, -3), [0, 0, 128 + n * 3], 0.6)); let p = I(u + 2, t - 9, 1), a = 1.5; const g = seeded(n), C = []; for (let i = 0; i < n; i++) { C.push([...p, 1.3]); a += (g() - 0.5) * 1.5; p = [p[0] + 2 * Math.cos(a), p[1] + 2 * Math.max(-0.1, Math.sin(a)), p[2]]; } add('chain', balls(C, 2)); }
  // copying rooms: double-walled bubbles with RNA inside
  for (const [u, t, r] of [[25, 112, 15], [54, 108, 12.5], [44, 138, 14], [17, 142, 8.5]]) { const p = I(u, t, -9); vesicle('dmv', p, r, 2.2, 0.85); vesicle('dmv', p, r - 3.4, 2, 0.8); const g = seeded(u), n = 11, L2 = Array.from({ length: n }, (_, i) => { const a = i * 1.9 + g(), q = (r - 6.5) * (0.35 + 0.6 * g()); return [p[0] + q * Math.cos(a), p[1] + q * Math.sin(a), p[2] - 2 + 2 * g()]; }); add('rna', tube(L2.map((v) => [...v, 0.75]), 7, 6)); }
  { const s = strand([I(66, 114, -5), I(74, 104, -4), I(86, 100, -4), I(96, 90, -4)], { r: 1, gap: 2.1, len: 3.2, base: 0.45, seed: 8, twist: 18 }); add('rna', s.backbone); add('rna-base', ...s.bases); }
  add('nuclei-bad', place(nucleus(25, 20, 14, 31, 0.07), I(99, 131, -15), [0, 0, 8]));
  // assembly line: stacked membranes where new particles bud, then a carrier, then out
  for (let i = 0; i < 5; i++) { const c = I(104, 54 + i * 6.4, -14), rx = 27 - Math.abs(i - 1.5) * 2.4; add('golgi', surface((x, y, z) => { const a = x - c[0], b = y - c[1] + 0.011 * a * a + 0.6 * noise(x * 0.1, z * 0.1, i); return smax(Math.abs(b) - 1.35 - 1.5 * step01(0.72, 1, Math.abs(a) / rx), (Math.hypot(a / rx, (z - c[2]) / 11) - 1) * 9, 1.4); }, [c[0] - 32, c[1] - 16, c[2] - 13], [c[0] + 32, c[1] + 6, c[2] + 13], 0.7)); }
  for (const [u, t, s] of [[76, 66, 1], [84, 78, 2], [132, 70, 3], [126, 88, 4]]) { vesicle('sac', I(u, t, -10), 8.4, 2.2, 0.85); vir('inner', I(u, t, -8), 4.6, s + 20, 'lo'); }
  vesicle('sac', I(110, 26, -10), 14, 3, 1.1); vir('inner', I(105, 28, -8), 5.6, 31); vir('inner', I(116, 22, -7), 5.4, 32);
  for (const [u, h, r, s, z] of [[108, 15, 8, 41, 0], [126, 24, 8.6, 42, -4], [97, 34, 8.4, 43, 2], [116, 45, 9, 44, -8], [140, 50, 9, 45, 2]]) vir('virus', above(A.a + u, h, z), r, s);
  for (const [u, t, r] of [[64, 28, 0], [66, 50, 60], [14, 58, 80], [128, 110, 20]]) add('mito-bad', place(mitoB, I(u, t, -15), [0, 0, r], 0.95));
  log('factory');
}
/* ── viruses in the airway ── */
{
  const V = [[-24, 40, 13, 10], [-60, 92, 11, 0], [142, 82, 9, -40], [66, 98, 9, -30], [268, 84, 9.5, 0], [30, -40, 13, 0], [150, -60, 14, 0], [300, -70, 13, 0], [410, -84, 12, 0]]; V.forEach(([x, y, r, z], i) => vir('virus', at(x, y, z), r, i + 60, 'lo'));
}
/* ── alarm: small signals that spread from the infected cell to its neighbours and into the tissue ── */
{
  const g = seeded(53), A = cellOf('A'), B = []; for (let i = 0; i < 9000 && B.length < 210; i++) { const s = A.c + 330 * (g() - 0.5), t = 14 + 262 * g(), d = Math.hypot((s - A.c) / 78, Math.max(0, t - 120) / 96); if ((Math.abs(s - A.c) < 74 && t < T - 4) || d > 1.9 || g() > 1.25 - 0.55 * d) continue; const p = inside(s, t, 6 + 14 * g()); if (B.every((q2) => Math.hypot(q2[0] - p[0], q2[1] - p[1]) > 7)) B.push([...p, 1.5 + 1.1 * g()]); } add('signal', balls(B, 2));
}
/* ── the dying cell and the killer T cell on it ── */
{
  const B = cellOf('B'), c = inside(B.c, 78, -2), g = seeded(17), bl = Array.from({ length: 46 }, () => { const a = g() * 6.28, h = 2 * g() - 1, r = Math.sqrt(1 - h * h); return [c[0] + 33 * r * Math.cos(a), c[1] + 60 * h, c[2] - 6 + 20 * r * Math.abs(Math.sin(a)), 6 + 9 * g() ** 1.6]; });
  const tilt = (lean(B.c) * Math.PI) / 180, turnIn = (x, y) => { const a = x - c[0], b = y - c[1]; return [a * Math.cos(tilt) + b * Math.sin(tilt), -a * Math.sin(tilt) + b * Math.cos(tilt)]; };
  const raw = surface((x, y, z) => { const a = x - c[0], b = y - c[1], d0 = Math.hypot(a / 33, b / 60, (z - c[2] + 6) / 22), n = 3.2 * fbm(x * 0.05, y * 0.05, z * 0.05, 3); let d = (d0 - 1) * 22 - n; for (const k of bl) { const e = Math.hypot(x - k[0], y - k[1], z - k[2]) - k[3]; if (e < 14) d = smin(d, e, 3); } return d; }, [c[0] - 56, c[1] - 84, c[2] - 44], [c[0] + 56, c[1] + 84, c[2] + 36], 1.5); void turnIn;
  const turned = place({ ...raw, P: Array.from(raw.P, (v, i) => v - c[i % 3]) }, c, [0, 0, lean(B.c)]); add('dying', turned);
  const bits = Array.from({ length: 13 }, (_, i) => [...inside(B.c + (g() - 0.5) * 84, -22 + 170 * g(), 8 + 14 * g()), 2.4 + 3.6 * g()]); add('dying', balls(bits, 3));
  const TK = inside(B.a - 6, 118, 16); add('killer', place(L['t-cell'], TK, [20, 30, 0], 0.7)); add('killer', place(L['t-cell'], inside(B.b + 24, 196, 4), [80, 10, 0], 0.66));
  const dir = [c[0] - TK[0], c[1] - TK[1]], l = Math.hypot(...dir); add('poison', balls(Array.from({ length: 34 }, () => { const a = 33 + 13 * g(), w = 34 * (g() - 0.5); return [TK[0] + (dir[0] / l) * a - (dir[1] / l) * w, TK[1] + (dir[1] / l) * a + (dir[0] / l) * w, TK[2] + 4 + 12 * g(), 1.3 + 1.2 * g()]; }), 2)); log('dying cell');
}
/* ── antibodies: on viruses above the dying cell, and on their way ── */
{
  const S = [[448, 34, 10, 13], [508, 22, 14, 12], [476, -18, -6, 14], [552, -34, 4, 12]]; const g = seeded(88);
  S.forEach(([x, y, z, r], i) => { const p = at(x, y, z); vir('caught', p, r, 90 + i); for (let n = 0; n < 11; n++) { const a = n * 2.4 + i, h = -0.65 + 1.3 * ((n + 0.5) / 11), q = Math.sqrt(1 - h * h), d = [q * Math.cos(a), h, Math.abs(q * Math.sin(a)) * 0.8 + 0.1], b = antibody(p.map((v, k) => v + d[k] * (r * 1.5 + 6)), [g() * 60, g() * 60, (Math.atan2(d[1], d[0]) * 180) / Math.PI + 180], 0.8); add('ab-light', b.light); add('ab-heavy', b.heavy); } });
  const F = []; for (let i = 0; i < 60; i++) { const s = 560 + 190 * g(), t = 176 + 130 * g(); F.push(inside(s, t, -10 + 24 * g())); } for (const [x, y, z] of [[424, 74, 20], [530, 56, 20], [580, -8, 16], [410, 18, 10], [516, -8, 20]]) F.push(at(x, y, z)); F.forEach((p, i) => { if (i % 3 && i < 60) return; const b = antibody(p, [g() * 360, g() * 360, g() * 360], 0.72); add('ab-light', b.light); add('ab-heavy', b.heavy); }); log('antibodies');
}
/* ── below: the messenger cell with an arm between the lining cells, the cleaner, and cells called out of the blood ── */
{
  const s = CELLS[7].a, p = inside(s + 6, T + 44, 6), tip = inside(s, 26, 8), mid = inside(s + 2, T - 30, 8), u = 21; const rel = (v) => v.map((q2, k) => (q2 - p[k]) / u);
  const D = dendritic(3, [], 0.07, 17), g = seeded(41); add('messenger', place(D, p, [0, 0, 20], u)); void rel;
  // the long arm: uneven, with short side twigs, so that it reads as living
  const arm = [[...p, 8], [...inside(s + 9, T + 16, 9), 6], [...mid, 4.4], [...inside(s - 3, 108, 10), 5], [...inside(s + 3, 84, 9), 3.3], [...inside(s - 2, 58, 9), 3.8], [...tip, 2.4], [...inside(s + 3, 8, 7), 2.6], [...inside(s + 6, -6, 6), 1.2]]; add('messenger', tube(arm, 14, 10));
  for (const [i, dx, dy] of [[1, 15, -9], [1, -17, -7], [2, -13, 6], [3, 10, 5], [5, -8, 6], [7, 9, 7], [7, -8, 8]]) { const o = arm[i]; add('messenger', tube([[o[0], o[1], o[2], o[3] * 0.7], [o[0] + dx * 0.55, o[1] + dy * 0.5 + 2 * g(), o[2] + 2, o[3] * 0.45], [o[0] + dx, o[1] + dy, o[2] + 3, 0.7]], 9, 5)); }
  add('messenger-core', place(nucleus(0.52, 0.42, 0.36, 5, 0.12), [p[0] - 2, p[1], p[2] + 12], [0, 0, 20], u)); vir('caught', inside(s + 7, -12, 6), 7, 120, 'lo');
}
{ const p = at(226, 346, 8); add('eater', place(L.macrophage, p, [28, 20, -8], 0.6)); for (const [x, y, z, r, i] of [[190, 318, 44, 8, 1], [246, 326, 52, 8.6, 2], [288, 366, 40, 8, 3], [214, 374, 54, 7.6, 4], [146, 334, 24, 8, 5]]) vir('prey', at(x, y, z), r, 130 + i, 'lo'); }
{ const N = [0, 1].map((i) => neutrophil(i * 4 + 2)); for (const [x, y, z, r, i, a] of [[86, 372, 12, 25, 0, 20], [330, 404, 14, 24, 1, 200], [34, 340, -6, 22, 1, 90], [386, 452, 2, 23, 0, -40], [150, 424, 0, 22, 1, 10]]) for (const k of ['skin', 'lining', 'lobes', 'grains']) add(`hunter-${k}`, place(N[i][k], at(x, y, z), [-12, 8, a], r)); }
/* ── afterwards: memory cells that stay under the healed lining, and new viruses covered at once ── */
{
  [[318, 262, 'm-t', 25], [516, 206, 'm-t', 27], [610, 184, 'm-b', 23], [250, 330, 'm-t', 25], [664, 86, 'm-t', 24], [520, 296, 'm-b', 24], [330, 356, 'm-b', 22]].forEach(([x, y, k, r], i) => add(k, place(k === 'm-t' ? L['t-cell'] : L['b-cell'], at(x, y, 12), [i * 40, i * 70, 0], r / 48)));
  const g = seeded(99); [[356, 40, 14], [272, 30, 12], [322, -20, 13], [404, -14, 12], [196, 52, 13]].forEach(([x, y, r], i) => { const p = at(x, y, 6), v = virus(p, r, 150 + i, 'lo'); add('late-body', v.body); add('late-spikes', v.spikes); for (let n = 0; n < 11; n++) { const a = n * 2.4 + i, h = -0.65 + 1.3 * ((n + 0.5) / 11), e = Math.sqrt(1 - h * h), d = [e * Math.cos(a), h, Math.abs(e * Math.sin(a)) * 0.8 + 0.1], b = antibody(p.map((w, k) => w + d[k] * (r * 1.5 + 6)), [g() * 60, g() * 60, (Math.atan2(d[1], d[0]) * 180) / Math.PI + 180], 0.8); add('late-light', b.light); add('late-heavy', b.heavy); } });
}
log('cells below');
const parts = done();  await write('immune-airway', parts); log('written'); void capsule; void lymphocyte; void curve; void vessel; void along; void merge;
