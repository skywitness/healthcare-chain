/**
 * Close-ups for the round windows of neuron-synapse, from real coordinates. Units: ångström.
 *   sert-…   serotonin transporter with citalopram in its middle (5I71), cut open; the gap is below, serotonin waits there
 *   gaba-…   GABA-A receptor α1β2γ2 with GABA and diazepam (6X3X), cut through one GABA site, the channel and the diazepam site
 *   tau-…    paired helical filaments of tau from the brain of a patient (5O3L), abeta-… amyloid-β 42 type I filaments (7Q4B): the layers in
 *            the file are repeated with the turn and rise measured between them
 *   node scripts/illustrations/shapes/synapse-lens.mjs   → research/evidence/anatomy/shapes/synapse-lens.glb
 */
import { noise, seeded, tube, write } from './sculpt.mjs';
import { balls, merge } from './worldkit.mjs';
import { atoms, carry, field, het, inMembrane, move, pick, sect, skin, turn } from './synapse-mol.mjs';
import { apply, compose, fit, mean } from './molkit.mjs';
const out = {}, put = (k, ...m) => { (out[k] ??= []).push(...m.flat(9)); }, g = seeded(31);
const dir = () => { const u = 2 * g() - 1, a = g() * 6.283, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; };
/** greasy layer: heads with two wavy tails, both sides, except where the protein stands; the front row is cut away over the protein's width */
function sheetOf(name, prot, half, wide, deep = 110) {
  const { f, lo, hi } = field(prot, 2, 1.2), free = (x, y, z, r) => x < lo[0] + 4 || x > hi[0] - 4 || y < lo[1] + 4 || y > hi[1] - 4 || z < lo[2] + 4 || z > hi[2] - 4 || f(x, y, z) > r, H = [], T = [];
  for (const s of [1, -1]) for (let z = -4; z > -deep; z -= 7.6) for (let x = -wide; x < wide; x += 8.6) { const X = x + (Math.round(-z / 7.6) % 2) * 4.3 + 1.8 * (g() - 0.5), Z = z + 1.6 * (g() - 0.5), y = s * (half + 2.5 + 1.4 * (g() - 0.5)); if (![0.95, 0.6, 0.25].every((k) => free(X, y * k, Z, 3))) continue; H.push([X, y, Z, 4.5]); if (z > -28) for (const o of [-1.7, 1.7]) T.push(tube([0, 1, 2, 3, 4].map((k) => [X + o + 1.5 * noise(X + k * 3, s * 9, k), s * (half - 1 - ((half - 1.6) * k) / 4), Z + 1.2 * noise(k * 4, X, s), 1.25]), 7, 3)); }
  put(`${name}-heads`, balls(H, 2)); put(`${name}-tails`, ...T);
}
const SRO = het(inMembrane('6dg8'), 'SRO', 'A'), S0 = mean(SRO.map((q) => q.p)), SERO = skin(SRO.map((q) => ({ ...q, p: q.p.map((v, k) => v - S0[k]) })), 0.7, 0.85);
{ // the transporter: outside down, as in the gap
  const a0 = move(inMembrane('5i71'), turn(0, 0, 180)); let best = [0, -1]; // turn it so that the cut runs along the way in, from the gap to the medicine
  for (let t = 0; t < 360; t += 10) { const { f } = field(move(pick(a0, 'A'), turn(0, t, 0)), 1.6, 0.8); let n = 0; for (let y = -34; y < -7; y += 1.5) for (let x = -9; x <= 9; x += 1.5) if (f(x, y, -1.5) > 0.4) n++; if (n > best[1]) best = [t, n]; } console.log('turn', best);
  const a = move(a0, turn(0, best[0], 0)), p = pick(a, 'A'), h = sect(p, (x, y) => -1.5 + 1.2 * noise(x * 0.05, y * 0.05, 1), 0.8, 1.05); put('sert-body', h.body); put('sert-face', h.face); put('drug', skin(het(a, '68P'), 0.6, 1)); sheetOf('sert', p, 15.8, 120);
  for (const [x, y, z] of [[-6, -50, 8], [14, -58, 2], [-26, -46, -4], [34, -47, 6], [-46, -62, 2], [52, -66, -6], [2, -76, 6], [-68, -44, 4], [72, -42, 2], [-24, -84, -2], [30, -88, 4], [90, -70, 0], [-88, -78, 6], [66, -94, 2], [-58, -98, 0], [6, -104, 0]]) put('serotonin', carry(SERO, turn(g() * 360, g() * 360, g() * 360, [x, y, z])));
}
{ // the brake: receptor for GABA, outside up
  const a = inMembrane('6x3x'), Z = -7; for (const [c, part] of [['B', 'alpha'], ['D', 'alpha'], ['A', 'beta'], ['C', 'beta'], ['E', 'gamma']]) { const h = sect(pick(a, c), () => Z, 0.95, 1.35), up = { A: 0.5, B: 1, C: 0, D: 1.5, E: 2 }[c]; put(`gaba-${part}`, h.body); put(`gaba-${part}-face`, carry(h.face, turn(0, 0, 0, [0, 0, up]))); }
  put('gaba', carry(skin(het(a, 'ABU', 'A'), 0.6, 1.3), turn(0, 0, 0, [0, 0, 4]))); put('drug-gaba', carry(skin(het(a, 'DZP', 'D'), 0.6, 1.05), turn(0, 0, 0, [0, 0, 3]))); sheetOf('gaba', pick(a, 'ABCDE'), 15.5, 160, 120);
  put('chloride', balls([[0, 92, -6], [2, 70, -6], [-1, 47, -6], [1, 24, -5], [0, 3, -4], [-3, -30, -4], [9, -46, -4], [-13, -56, -2], [24, -66, -6], [-34, -74, 0], [4, -72, -8], [-24, 100, -4], [30, 104, -10], [46, -84, 0], [-58, -60, -8]].map((p) => [...p, 3.2]), 3)); const B = []; for (let i = 0; i < 26; i++) B.push([-100 + 200 * g(), 78 + 46 * g(), -40 * g()]); for (const p of B) put('gaba', carry(skin(het(a, 'ABU', 'A').map((q) => ({ ...q, p: q.p.map((v, k) => v - mean(het(a, 'ABU', 'A').map((o) => o.p))[k]) })), 0.8, 1.3), turn(...dir().map((v) => v * 180), p)));
}
/** a long filament from one entry: chains [[protofilament 1], [protofilament 2]] each sorted along the axis */
function filament(id, n) {
  const a = atoms(id), ids = [...new Set(a.filter((q) => !q.h).map((q) => q.c))], C = ids.map((c) => ({ c, L: a.filter((q) => q.c === c && !q.h && (q.n === 'CA' || q.n === 'CB')), m: null })); for (const q of C) q.m = mean(q.L.map((o) => o.p)); C.sort((p, q) => p.m[2] - q.m[2]);
  const [p1, p2] = [C[0], C.slice(1).sort((p, q) => Math.hypot(q.m[0] - C[0].m[0], q.m[1] - C[0].m[1]) - Math.hypot(p.m[0] - C[0].m[0], p.m[1] - C[0].m[1]))[0]].map((s) => C.filter((q) => Math.hypot(q.m[0] - s.m[0], q.m[1] - s.m[1]) < 12)), M = fit(p1[0].L.map((q) => q.p), p1[1].L.map((q) => q.p)); const tw = (Math.atan2(M.R[1][0], M.R[0][0]) * 180) / Math.PI, rise = p1[1].m[2] - p1[0].m[2]; console.log(id, ids.length, 'chains; turn', tw.toFixed(2), '° per layer; rise', rise.toFixed(2), 'Å;', p1[0].L.length, 'points per molecule');
  const ax = mean([p1[0].m, p2[0].m]), H = (i) => turn(0, 0, tw * i, [0, 0, (i - n / 2) * rise], [ax[0], ax[1], p1[0].m[2]]); return [p1[0], p2[0]].map((p) => Array.from({ length: n }, (_, i) => p.L.map((q) => apply(H(i), q.p))).flat());
}
const lay = (name, F, L, r) => { for (const [x, y, z, a, tip, roll] of L) F.forEach((P, k) => { const M = compose(turn(0, tip, a, [x, y, z]), compose(turn(0, 90, 0), turn(0, 0, roll))); put(`${name}-${'ab'[k]}`, balls(P.map((p) => [...apply(M, p), r]), 0)); }); };
lay('tau', filament('5O3L', 190), [[0, 40, 0, 24, 0, 0], [-40, -130, -110, 33, 4, 60], [60, 190, -130, 8, -5, 130], [-150, 0, -240, 72, 0, 20], [170, -60, -260, -48, 0, 80]], 3.1);
lay('abeta', filament('7Q4B', 180), [[10, 10, 0, -22, 0, 0], [30, -150, -90, 14, 3, 50], [-30, 170, -100, -6, -4, 100], [170, 0, -190, 64, 0, 10], [-160, -40, -200, -70, 0, 70], [0, 60, -270, 38, 0, 40]], 3.1);
await write('synapse-lens', Object.fromEntries(Object.entries(out).map(([k, v]) => [k, merge(v)])));
