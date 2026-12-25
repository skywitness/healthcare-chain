// The gap between a T cell (left) and a cancer cell (right) for immune-brake → shapes/immune-synapse.glb, views/immune-synapse.json
//   node scripts/illustrations/shapes/immune-synapse.mjs     then scenepack.mjs ib-recognise ib-brake ib-antibody
// Units: nanometres. T cell membrane x = −4…0, gap 13.2 nm, cancer membrane x = 13.2…17.2; the cut is z = 0. Real structures:
// 7PHR (TCR–CD3 on a peptide–HLA), 4ZQK + 5JDR (PD-1 on PD-L1), 5GGS + 5DK3 (pembrolizumab on PD-1), 2SHP, 2OZO, 3LCK.
import { place, seeded, write } from './sculpt.mjs';
import { atoms } from './molsurf.mjs';
import { balls, merge } from './worldkit.mjs';
import { actin, aim, apply, carry, fit, helix, layers, mean, noise, pane, skin, tail, turn3, unit, wall } from './onco-kit.mjs';
const G = 13.2, M = 4, out = {}, t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
const add = (n, ...m) => (out[n] = out[n] ? merge(out[n], ...m) : merge(...m));
const v = (p) => [p.x, p.y, p.z], ca = (S, c, a = -99, b = 9999) => S.filter((p) => p.c === c && p.a === 'CA' && p.r >= a && p.r <= b), at = (S, c, r) => v(ca(S, c, r, r)[0]);
const spin = (y, z, deg) => ({ R: turn3([1, 0, 0], (deg * Math.PI) / 180), a: [0, 0, 0], b: [0, y, z] });

// ── 1. T cell receptor on its target ──
const T = atoms('7PHR').filter((p) => !(p.c === 'D' && p.r > 108)), z1 = mean(ca(T, 'Z', 1, 8)), z2 = mean(ca(T, 'Z', 26, 34));
const Tx = carry(T, aim(z1.map((q, i) => q - z2[i]), [1, 0, 0], z1, [0.1, 0, 0], 0));
const EYE = [-0.396, 0.225, 0.89]; // towards the reader
function tcr(y, z, deg) {
  const S = carry(Tx, spin(y, z, deg)); add('tcr-a', skin(S, ['A'])); add('tcr-b', skin(S, ['B'])); add('cd3', skin(S, ['C', 'D'])); add('cd3e', skin(S, ['E', 'e'])); add('zeta', skin(S, ['Z', 'z']));
  // a window in the front of the HLA molecule, so that the peptide in its groove can be seen
  const pc = mean(S.filter((p) => p.c === 'P')), w = EYE.map((q, i) => pc[i] + q * 1.5), clip = (X, Y, Z) => 1.6 - Math.hypot(X - w[0], Y - w[1], Z - w[2]);
  add('hla', skin(S, ['H'], { clip })); add('b2m', skin(S, ['L'])); add('peptide', skin(S, ['P'], { step: 0.08, r: 0.24 }));
  const e = at(S, 'H', 275), s = tail(e, [1, 0, 0], 2, 3, { to: [G + 0.2, e[1], e[2]] }); add('hla', s.mesh, helix([G - 0.2, e[1], e[2]], [G + M + 0.5, e[1] + 0.6, e[2]])); add('hla', tail([G + M + 0.5, e[1] + 0.6, e[2]], [1, -0.4, 0.2], 9, 8).mesh);
  const ends = ['Z', 'z', 'E', 'e', 'C', 'D'].map((c) => { const L = ca(S, c), p = L.reduce((m, q) => (q.x < m.x ? q : m)); return v(p); }); return { S, ends, y, z };
}
const R1 = tcr(9.6, -3.4, 200); log('receptor');
// tails with their switches; in the working state the kinase sits on them
R1.ends.forEach((e, i) => { const L = i < 2 ? 34 : 15, t = tail(e, [-1, i % 2 ? 0.55 : -0.5, 0.35 - 0.1 * i], L, 20 + i, { wild: 1.5 }); add('zeta', t.mesh); R1[`t${i}`] = t.pts; });
const itam = [R1.t0[12], R1.t0[22], R1.t0[31], R1.t1[12], R1.t1[22], R1.t1[31], R1.t2[10], R1.t3[10]]; add('switch-on', balls(itam.map((p) => [...p, 0.46]), 2));

// ── 2. the brake: PD-1 held by PD-L1 ──
const S4 = atoms('4ZQK'), L5 = atoms('5JDR', { chains: 'A' }), PL = carry(L5, fit(L5, 'A', S4, 'A')), PD = S4.filter((p) => p.c === 'B');
const c1 = at(S4, 'B', 146), c2 = v(ca(PL, 'A').at(-1)); console.log('PD-1 to PD-L1 ends', Math.hypot(...c1.map((q, i) => q - c2[i])).toFixed(1), 'nm');
const lock = aim(c2.map((q, i) => q - c1[i]), [1, 0.1, 0], c1.map((q, i) => (q + c2[i]) / 2), [G / 2, 0, 0], 30);
const foot = (name, e, side, seed, y2 = e[1], z2 = e[2]) => { const x = side < 0 ? 0 : G, n = tail(e, [side, 0, 0], 4, seed, { to: [x + side * 0.1, y2, z2], wild: 0.8 }); add(name, n.mesh, helix([x, y2, z2], [x + side * (M + 0.4), y2 + 0.5, z2])); return [x + side * (M + 0.4), y2 + 0.5, z2]; };
const pair = (y, z, deg, set, seed) => { const P = carry(PD, lock), Q = carry(PL, lock), m = spin(y, z, deg), A = carry(P, m), B = carry(Q, m); add(`${set}pd1`, skin(A, null, { step: 0.11 })); add(`${set}pdl1`, skin(B, null, { step: 0.11 })); const f = foot(`${set}pd1`, at(A, 'B', 146), -1, seed); const h = foot(`${set}pdl1`, v(ca(B, 'A').at(-1)), 1, seed + 1); add(`${set}pdl1`, tail(h, [1, 0.3, 0], 10, seed + 2).mesh); const t = tail(f, [-1, 0.25, 0.5], 24, seed + 3, { wild: 1.3 }); add(`${set}pd1`, t.mesh); return { A, B, tail: t.pts }; };
const p1 = pair(-6.2, -2.2, 0, 'a-', 40), p2 = pair(-15.6, -7, 150, 'a-', 50); log('brake');
const shp = atoms('2SHP', { chains: 'A' }), SH = skin(shp, null, { step: 0.16 }), centre = (m) => { let s = [0, 0, 0]; for (let i = 0; i < m.P.length; i += 3) s = s.map((q, k) => q + m.P[i + k]); return s.map((q) => q / (m.P.length / 3)); };
const pin = (name, mesh, p, rot) => { const c = centre(mesh); add(name, place(place(mesh, c.map((q) => -q)), p, rot)); };
pin('stop', SH, [p1.tail[13][0] - 2.6, p1.tail[13][1] - 1.2, p1.tail[13][2] + 0.6], [30, 60, 10]); pin('stop', SH, [p2.tail[13][0] - 2.6, p2.tail[13][1] - 1, p2.tail[13][2] + 0.4], [130, 20, 70]);
add('switch-stop', balls([p1.tail[8], p1.tail[16], p2.tail[8], p2.tail[16]].map((p) => [...p, 0.46]), 2));

// ── 3. the antibody takes the place of PD-L1 ──
const GG = atoms('5GGS'), Fab = GG.filter((p) => 'ABZ'.includes(p.c)), IG = atoms('5DK3'), onPD = fit(Fab, 'Z', S4, 'B'); // Fab + its PD-1, laid on PD-1 of the pair
const FabP = carry(Fab, onPD), VH = IG.filter((p) => p.c === 'G' && p.r <= 115), IgP = carry(IG, fit(VH, 'G', FabP, 'A')); // the whole antibody, one arm on PD-1
// PD-1 leans on its stalk: of all the directions in which the antibody fits between the two membranes, take the one that shows its Y best
const cas = [...IgP.filter((p) => p.a === 'CA'), ...PD.filter((p) => p.a === 'CA')].map(v), P0 = at(PD, 'B', 146); let flat = null, best = null;
{ const r = seeded(77), N = [], span = (n) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < cas.length; i += 7) { const d = cas[i][0] * n[0] + cas[i][1] * n[1] + cas[i][2] * n[2]; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; };
  for (let k = 0; k < 40000; k++) { const u = 2 * r() - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u), n = [s * Math.cos(a), u, s * Math.sin(a)], [lo, hi] = span(n), e = P0[0] * n[0] + P0[1] * n[1] + P0[2] * n[2] - lo; N.push({ n, w: hi - lo, lo, e }); if (!flat || hi - lo < flat.w) flat = N.at(-1); }
  for (const q of N) { q.c = 3 * Math.abs(q.n[0] * flat.n[0] + q.n[1] * flat.n[1] + q.n[2] * flat.n[2]) + 2 * Math.max(0, q.w - 11.6) + 0.8 * Math.max(0, q.e - 1.5); if (!best || q.c < best.c) best = q; } console.log('antibody: thinnest', flat.w.toFixed(1), 'nm; chosen', best.w.toFixed(1), 'nm across the gap, PD-1 foot', best.e.toFixed(1), 'nm up, cost', best.c.toFixed(2)); }
/** seat the antibody: foot at y, z; deg turns it about the axis across the gap (0 = its flat side faces the reader) */
const dock = (y, z, deg) => { const s0 = aim(best.n, [1, 0, 0], P0, [0, 0, 0], 0), p = [0, 1, 2].map((i) => s0.R[i][0] * flat.n[0] + s0.R[i][1] * flat.n[1] + s0.R[i][2] * flat.n[2]), t = aim(best.n, [1, 0, 0], P0, [0, 0, 0], (Math.atan2(p[1], p[2]) * 180) / Math.PI + deg), lo = Math.min(...cas.map((q) => apply(t, q)[0])); return { ...t, b: [0.9 - lo, y, z] }; };
const ab = (S, set) => { add(`${set}ab-heavy`, skin(S, ['B', 'G'], { step: 0.14 })); add(`${set}ab-light`, skin(S, ['A', 'F'], { step: 0.14 })); };
const DEG = Number(process.env.DEG ?? 0);
const seat = dock(-6.2, -2.2, DEG), A1 = carry(PD, seat), I1 = carry(IgP, seat); add('b-pd1', skin(A1, null, { step: 0.11 })); ab(I1, 'b-');
{ const e = at(A1, 'B', 146), f = foot('b-pd1', e, -1, 60, -6.2, -2.2); const t = tail(f, [-1, 0.25, 0.5], 24, 43, { wild: 1.3 }); add('b-pd1', t.mesh); add('switch-idle', balls([t.pts[8], t.pts[16]].map((p) => [...p, 0.46]), 2)); console.log('antibody centre', mean(I1).map((q) => q.toFixed(1))); }
// PD-L1 left with nothing to hold; and a second antibody arriving
const free = (y, z, set, seed, lean = 0) => { const B = carry(PL, aim(v(ca(PL, 'A').at(-1)).map((q, i) => q - v(ca(PL, 'A')[0])[i]), unit([1, lean, 0.1]), v(ca(PL, 'A').at(-1)), [G - 1.2, y, z], seed * 40)); add(`${set}pdl1`, skin(B, null, { step: 0.11 })); const h = foot(`${set}pdl1`, v(ca(B, 'A').at(-1)), 1, seed); add(`${set}pdl1`, tail(h, [1, 0.3, 0], 10, seed + 2).mesh); };
free(-1.6, -4.4, 'b-', 71, 0.12); free(-21, -6, 'b-', 72, -0.25);
log('antibody');
// the working T cell: kinases on the receptor tails
const zap = skin(atoms('2OZO'), null, { step: 0.17 }), lck = skin(atoms('3LCK'), null, { step: 0.17 });
const tp = (t, i) => R1[t][i]; pin('go', zap, [tp('t0', 22)[0] - 3, tp('t0', 22)[1] + 1.2, tp('t0', 22)[2] + 1], [20, 40, 80]); pin('go', zap, [tp('t1', 24)[0] - 3.2, tp('t1', 24)[1] - 1, tp('t1', 24)[2] + 2], [120, 70, 10]); pin('go2', lck, [-7.2, 15.6, -1.5], [0, 40, 0]);

// ── surroundings ──
for (const [y, z, d] of [[19.6, -9, 40], [1.5, -16, 250], [-23, -3, 110], [3.8, -25, 10], [16, -24, 300], [-9, -26, 20], [-20, -19, 80]]) { // more targets on the cancer cell, no receptor on them
  const S = carry(Tx, spin(y, z, d)).filter((p) => 'HLP'.includes(p.c)); add('hla', skin(S, ['H'], { step: 0.17 })); add('b2m', skin(S, ['L'], { step: 0.17 })); add('peptide-self', skin(S, ['P'], { step: 0.14 })); const e = at(S, 'H', 275); add('hla', tail(e, [1, 0, 0], 2, 3, { to: [G + 0.2, e[1], e[2]] }).mesh);
}
for (const [y, z, s] of [[12, -15, 3], [-4, -21, 4], [22, -19, 5], [9, -33, 6], [-16, -30, 7]]) free(y, z, 'x-', 80 + s, 0.1 * (s - 5));
const LONG = [-30, 30], Z = [-44, 0], f1 = (y, z) => 0.5 * noise(y * 0.09, z * 0.09, 1) - 0.004 * (z < -20 ? (z + 20) ** 2 : 0) * 0, f2 = (y, z) => G + M + 0.5 * noise(y * 0.09, z * 0.09, 7);
{ const a = wall(LONG, Z, f1, { seed: 2 }), b = wall(LONG, Z, f2, { seed: 3 }); const cut = [-9, -20, -31]; layers(a.a, cut).slice(0, 1).forEach((m) => (out['t-out'] = m)); layers(a.b, cut).forEach((m, i) => (out[`t-in${i}`] = m)); out['t-tails'] = a.tails;  out['c-in'] = layers(b.a, cut)[0]; layers(b.b, cut).forEach((m, i) => (out[`c-out${i}`] = m)); out['c-tails'] = b.tails; layers(pane(LONG, Z, (y, z) => f1(y, z) - M + 0.75), cut).forEach((m, i) => add(`t-in${i}`, m)); layers(pane(LONG, Z, (y, z) => f2(y, z) - M + 0.75), cut).forEach((m, i) => add(`c-out${i}`, m)); } log('membranes');
{ // cortex: actin under both membranes
  const r = seeded(9), T1 = [], C1 = [], unit1 = skin(atoms('1ATN', { ca: true, chains: 'A' }), null, { step: 0.36, r: 0.34, soft: 1.2 }), sub1 = place(unit1, centre(unit1).map((q) => -q)); for (let i = 0; i < 12; i++) { const x = -11 - 26 * r() * r(), y = -30 + 60 * ((i + r()) / 12), z = -6 - 30 * r(), a = (r() - 0.5) * 1.5, L = 34 + 20 * r(); T1.push(actin(sub1, [x + 0.25 * Math.sin(a) * L, y - Math.cos(a) * L / 2, z], [x - 0.25 * Math.sin(a) * L, y + Math.cos(a) * L / 2, z - 6 * r()], i)); }
  for (let i = 0; i < 11; i++) { const x = G + 11 + 22 * r() * r(), y = -30 + 60 * ((i + r()) / 11), z = -6 - 30 * r(), a = (r() - 0.5) * 1.5, L = 34 + 20 * r(); C1.push(actin(sub1, [x + 0.25 * Math.sin(a) * L, y - Math.cos(a) * L / 2, z], [x - 0.25 * Math.sin(a) * L, y + Math.cos(a) * L / 2, z - 6 * r()], 40 + i)); } add('t-actin', ...T1); add('c-actin', ...C1);
}
{ // other proteins in the cytoplasm
  const r = seeded(31), K = [skin(atoms('3LCK', { ca: true }), null, { step: 0.34, r: 0.34, soft: 1.2 }), skin(atoms('1ATN', { ca: true }), null, { step: 0.34, r: 0.34, soft: 1.2 }), skin(atoms('1FQ3', { ca: true, chains: 'A' }), null, { step: 0.34, r: 0.34, soft: 1.2 })];
  for (let i = 0; i < 110; i++) { const s = i % 2, x = s ? -9 - 34 * r() : G + 9 + 34 * r(), y = -28 + 56 * r(), z = -12 - 34 * r(); pin(s ? 't-crowd' : 'c-crowd', K[i % 3], [x, y, z], [r() * 360, r() * 360, r() * 360]); }
  const D = []; for (let i = 0; i < 240; i++) { const s = i % 2; D.push([s ? -7 - 36 * r() : G + 8 + 36 * r(), -28 + 56 * r(), -4 - 40 * r(), 0.25 + 0.35 * r()]); } add('grains', balls(D, 1));
}
log('cytoplasm'); await write('immune-synapse', out);
