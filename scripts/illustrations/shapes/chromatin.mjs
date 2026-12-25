/**
 * The same stretch of DNA in a nerve cell (upper row) and in a liver cell (lower row), and a third stretch in a cancer cell
 * (far below) → research/evidence/anatomy/shapes/chromatin.glb   (node scripts/illustrations/shapes/chromatin.mjs)
 * and chromatin-tall.glb, a square arrangement of the first two rows for phones. 1 unit = 1 Å, everything at one scale. Proteins and the DNA they hold come from atomic coordinates:
 *   1KX5  nucleosome with its tails       6HKT  compact fibre of 6 nucleosomes, repeated by its own symmetry
 *   5FLM  RNA polymerase II at work       7W9V  p300 putting acetyl marks on a nucleosome
 *   6PA7  DNMT3A–3B on a nucleosome       4LXZ  HDAC2 with vorinostat       4DA4  DNMT1 stuck on DNA with a false letter
 *   1AO6  albumin                         1AUV  synapsin
 * Modelled: the linker DNA, the path of the RNA, the positions of the marks on the DNA.
 */
import { add, apply, atoms, basis, carry, chain, compose, cross, curve, dock, dot, duplexEnd, extent, fit, helix, len, lerp, mean, move, nucleosome, pick, run, rungs, skin, strand, sub, turn, unit } from './molkit.mjs';
import { join, tube, write } from './sculpt.mjs';

let bag = {}; const put = (k, ...m) => (bag[k] ??= []).push(...m.flat());
const ball = (p, r) => tube([[p[0], p[1] - r, p[2], 0.2], [p[0], p[1] - r * 0.86, p[2], r * 0.52], [p[0], p[1] - r * 0.5, p[2], r * 0.87], [p[0], p[1], p[2], r], [p[0], p[1] + r * 0.5, p[2], r * 0.87], [p[0], p[1] + r * 0.86, p[2], r * 0.52], [p[0], p[1] + r, p[2], 0.2]], 14, 3);
const U = (p) => [600 + p[0] * 0.8, 337.5 - p[1] * 0.8].map(Math.round).join(','); // drawing units of the plate
const line = (k, L) => put(k, strand(L, 1.9, 9, 4));
const rods = (L) => { for (const [k, m] of Object.entries(rungs(L, 1.25, 6))) if (m.length) put(k === 'U' ? 'T' : k, ...m); };
const pairs = (a, b) => a.map((q, i) => [q, b[b.length - 1 - i]]); // a 5′ → 3′ and its partner strand, also 5′ → 3′

const N = nucleosome(1.5, 1.1);
// acetyl marks sit on the real lysines of the histone tails (H3 K9 K14 K18 K23 K27, H4 K5 K8 K12 K16)
const LYS = N.atoms.filter((q) => q.n === 'NZ' && ((['A', 'E'].includes(q.c) && [9, 14, 18, 23, 27].includes(q.i)) || (['B', 'F'].includes(q.c) && [5, 8, 12, 16].includes(q.i)))).map((q) => q.p);
const bead = (M, acetyl = true) => { const b = N.place(M); for (const [k, m] of Object.entries(b.core)) put(k, m); line('a', b.a); line('b', b.b); rods([...b.a, ...b.b]); if (acetyl) for (const p of LYS) put('acetyl', ball(apply(M, p), 6)); return b; };
const link = (from, to, via = [], o = {}) => { const h = helix(via, { from, to, via: 26, ...o }), c = (L) => L.slice(1, -1); line('a', [{ p: from.a }, ...c(h.a), { p: to.a }]); line('b', [{ p: from.b }, ...c(h.b), { p: to.b }]); rods([...c(h.a), ...c(h.b)]); console.log('link', h.a.length, 'bp,', (h.twist * 57.3).toFixed(1), '° per bp'); return h; };
const loose = (from, to, via, o = {}) => { const h = helix(via, { ...(from ? { from } : { to }), via: 26, ...o }); line('a', from ? [{ p: from.a }, ...h.a.slice(1)] : [...h.a.slice(0, -1), { p: to.a }]); line('b', from ? [{ p: from.b }, ...h.b.slice(1)] : [...h.b.slice(0, -1), { p: to.b }]); rods([...h.a, ...h.b]); return h; };
/** methyl marks: two knobs in the wide groove of a pair and the next one */
const methyl = (P, step, from = 6) => { for (let i = from; i < P.length - 2; i += step) { const [q, w] = P[i], ax = lerp(q.tip, w.tip, 0.5), t = unit(sub(lerp(P[i + 1][0].tip, P[i + 1][1].tip, 0.5), ax)); let g = sub(ax, lerp(q.p, w.p, 0.5)); g = unit(add(g, t, -dot(g, t))); const s = unit(cross(g, t)); for (const k of [-1, 1]) put('methyl', ball(add(add(ax, g, 8.5), s, 5.4 * k), 4.8)); } };

// ── the compact fibre: 6HKT continued with the step that carries nucleosomes 1–4 onto 3–6
const F = atoms('6HKT'), ca = (s) => s.split('').flatMap((c) => F.filter((q) => q.c === c && q.n === 'CA').map((q) => q.p)), mid = (s) => mean(ca(s));
const step3 = (() => { const M = fit(ca('AEaeKOko'), ca('KOkoUYuy')); return compose(M, compose(M, M)); })();
const FX = unit(sub(mid('UY'), mid('AE'))), FY = sub(mid('AE'), mid('ae')), F0 = basis(FX, cross(FX, FY), [0, 0, 0], mean([mid('AE'), mid('UY'), mid('ae'), mid('uy')]));
const FG = { h3: 'AEKOUYaekouy', h4: 'BFLPVZbflpvz', h2a: '02CGMQWcgmqw', h2b: '13DHNRXdhnrx' }, core6 = Object.entries(FG).map(([k, c]) => [k, skin(pick(F, c), 2, 1.35)]), I6 = chain(F, 'I'), J6 = chain(F, 'J');
const onList = (L, M) => L.map((q) => ({ ...q, p: apply(M, q.p), tip: apply(M, q.tip), ...(q.s ? { s: apply(M, q.s) } : {}) }));
/** n × 6 nucleosomes packed together; M places the middle of the first six, which stack towards +x. Returns its two DNA ends. */
const fibre = (M, n) => {
  const cut = 12, all = [], W = compose(M, F0); let K = W, a = [], b = [];
  for (let k = 0; k < n; k++) { for (const [h, m] of core6) put(h, carry(m, K)); const i = onList(I6, K), j = onList(J6, K); all.push([i.slice(k ? cut : 0, k < n - 1 ? -cut : undefined), j.slice(k < n - 1 ? cut : 0, k ? -cut : undefined)]); K = compose(K, step3); }
  all.forEach(([i, j], k) => { if (k) { const [p, q] = all[k - 1], h = helix([], { from: duplexEnd(p.slice(-7), q.slice(0, 7).reverse()), to: duplexEnd(i.slice(0, 7).reverse(), j.slice(-7)), via: 30 }); console.log('inside the fibre', h.a.length, 'bp,', (h.twist * 57.3).toFixed(1), '° per bp'); a.push(...h.a.slice(1, -1)); b.unshift(...h.b.slice(1, -1).reverse()); } a = [...a, ...i]; b = [...j, ...b]; });
  line('a', a); line('b', b); rods([...a, ...b]); methyl(pairs(a, b), 31, 9); return { start: duplexEnd(a.slice(0, 7).reverse(), b.slice(-7)), end: duplexEnd(a.slice(-7), b.slice(0, 7).reverse()) };
};

// ── RNA polymerase II, moving towards +x, and its RNA
const P = atoms('5FLM'), Pn = chain(P, 'N'), Pt = chain(P, 'T'), up = duplexEnd(run(Pn, 8, 1), run(Pt, 32, 39)), dn = duplexEnd(run(Pn, 32, 39), run(Pt, 8, 1)), PO = extent(pick(P, 'AB')).c;
const polymerase = (at, tail, rz = 0) => {
  const M = compose(turn(300, 0, rz, at), basis(sub(dn.o, up.o), [0, 0, 1], [0, 0, 0], PO)), A = move(P, M); put('pol-a', skin(pick(A, 'A'), 1.8, 1.15)); put('pol-b', skin(pick(A, 'B'), 1.8, 1.15)); put('pol-c', skin(pick(A, 'CDEFGHIJKL'), 1.8, 1.15));
  const n = chain(A, 'N'), t = chain(A, 'T'), r = chain(A, 'P'), g = [n.find((q) => q.i === 13), n.find((q) => q.i === 26)]; const gap = Array.from({ length: 12 }, (_, i) => { const u = (i + 1) / 13, p = add(lerp(g[0].p, g[1].p, u), [0, 10, 14], Math.sin(Math.PI * u)); return { p, tip: add(p, [0, 5, 5]), base: 'ATCG'[i % 4] }; });
  line('a', [...run(n, 1, 13), ...gap, ...run(n, 26, 39)]); line('b', t); rods([...n, ...gap, ...t]);
  // the RNA leaves through the back and trails away; `tail` = way points relative to the polymerase
  const w = curve([r[0].p, ...tail.map((q) => add(at, q))], 6.2).slice(1).map((p, i, L) => { const d = unit(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])), s = unit(cross(d, [Math.sin(i * 0.7), Math.cos(i * 0.7), 0.6])); return { p, tip: add(p, s, 7), base: 'AUCGGAUC'[(i * 5) % 8] }; });
  const R = [...w.reverse(), ...r]; line('rna', R); rods(R); const e = (q) => ({ o: apply(M, q.o), d: sub(apply(M, q.d), M.t), a: apply(M, q.a), b: apply(M, q.b) }); return { start: e(up), end: e(dn), at };
};

// ── nucleosomes held by an enzyme; docked on 1KX5, so they are placed like the others
const held = (id, groups, i, j) => { const A = move(atoms(id), dock(atoms(id), 'A', N.atoms, 'A')), H = [['h3', 'AE'], ['h4', 'BF'], ['h2a', 'CG'], ['h2b', 'DH']]; const skins = [...H, ...groups].map(([k, c]) => [k, skin(pick(A, c), 1.6, 1.12)]); const I = run(chain(A, 'I'), ...i), J = run(chain(A, 'J'), ...j); return (M) => { for (const [k, m] of skins) put(k, carry(m, M)); const a = onList(I, M), b = onList(J, M); line('a', a); line('b', b); rods([...a, ...b]); const n = a.length; return { start: duplexEnd(a.slice(0, 7).reverse(), b.slice(-7)), end: duplexEnd(a.slice(n - 7), b.slice(0, 7).reverse()), a, b }; }; };
const p300 = held('7W9V', [['p300', 'K']], [-72, 72], [-72, 72]), writer = held('6PA7', [['dnmt', 'KP'], ['dnmt-b', 'NS']], [2, 166], [2, 166]);
// HDAC2 cut open along the pocket that holds vorinostat (pocket opens to the left)
const HD = atoms('4LXZ'), saha = HD.filter((q) => q.r === 'SHH' && q.c === 'A'), zn = HD.find((q) => q.r === 'ZN' && q.c === 'A').p, cap = saha.map((q) => q.p).sort((x, y) => len(sub(y, zn)) - len(sub(x, zn)))[0];
const hdac = (at, key, drug, rot = [0, 0, 0]) => { const M = compose(turn(...rot, at), basis(sub(zn, cap), [0, 0, 1], [0, 0, 0], extent(saha).c)), A = move(HD, M); put(key, skin(pick(A, 'A'), 1.3, 1.05)); if (drug) put('drug', skin(A.filter((q) => q.r === 'SHH' && q.c === 'A'), 0.7, 0.62)); };
// DNMT1 caught on DNA (covalent complex)
const D1 = atoms('4DA4'), dC = chain(D1, 'C'), dD = chain(D1, 'D'), d1 = duplexEnd(run(dC, 7, 1), run(dD, 18, 24)), d2 = duplexEnd(run(dC, 6, 12), run(dD, 19, 13));
const caught = (at, rx, rz) => { const M = compose(turn(rx, 0, rz, at), basis(sub(d2.o, d1.o), [0, 0, 1], [0, 0, 0], lerp(d1.o, d2.o, 0.5))), A = move(D1, M); put('dnmt1', skin(pick(A, 'A'), 1.5, 1.12)); const c = chain(A, 'C'), d = chain(A, 'D'), bad = d.find((q) => q.i === 18); line('a', c); line('b', d); rods([...c, ...d.filter((q) => q !== bad)]); put('false', ...Object.values(rungs([bad], 2.6, 10)).flat(), ball(bad.tip, 4.5)); const e = (q) => ({ o: apply(M, q.o), d: sub(apply(M, q.d), M.t), a: apply(M, q.a), b: apply(M, q.b) }); return { start: e(d1), end: e(d2), bad: bad.tip }; };

// ── upper row, nerve cell: the first gene is open and being read, the second is packed away
const Y = 209, Z = -209;
{
  const n1 = bead(turn(74, 24, 24, [-452, Y - 30, 0])), e1 = p300(turn(64, -30, -30, [-318, Y + 62, -10])), pol = polymerase([-176, Y - 14, 0], [[-26, 84, 34], [-4, 128, 40], [38, 120, 44], [62, 150, 40], [108, 138, 40], [138, 172, 36]]), n2 = bead(turn(66, 20, -18, [-14, Y - 52, 10]));
  const f = fibre(turn(-36, 0, 0, [170, Y, 0]), 2), n3 = bead(turn(78, -16, 40, [512, Y + 40, 0]), false), n4 = bead(turn(60, 30, -30, [664, Y - 34, 0]), false);
  loose(null, n1.start, [[-612, Y + 52, -30], [-552, Y + 34, -20]]); link(n1.end, e1.start); link(e1.end, pol.start); link(pol.end, n2.start); link(n2.end, f.start); link(f.end, n3.start); link(n3.end, n4.start); loose(n4.end, null, [[790, Y + 30, 0], [900, Y - 10, 0]]); console.log('upper: nucleosome', U([-14, Y - 52]), 'polymerase', U(pol.at));
}
// ── lower row, liver cell: the other way round
{
  const n1 = bead(turn(70, 26, 20, [-752, Z + 34, 0])), w = writer(compose(turn(22, 0, 6, [-516, Z - 14, 0]), turn(0, -180, 0))), f = fibre(turn(-36, 0, 0, [-292, Z, 0]), 2), n2 = bead(turn(70, 18, 30, [62, Z + 46, 0])), pol = polymerase([222, Z - 8, 0], [[-30, 80, 34], [-14, 122, 40], [28, 118, 44], [56, 146, 40], [100, 132, 40]]), n3 = bead(turn(70, -20, -24, [400, Z - 34, 0]));
  loose(null, n1.start, [[-960, Z - 20, 0], [-870, Z - 34, 0]]); link(n1.end, w.start); link(w.end, f.start); link(f.end, n2.start); link(n2.end, pol.start); link(pol.end, n3.start); loose(n3.end, null, [[500, Z - 14, -20], [590, Z - 36, -30], [650, Z - 84, -30]]); hdac([-640, Z + 134, 26], 'hdac', false, [0, 0, 0]); console.log('lower: writer', U([-516, Z - 14]), 'polymerase', U(pol.at));
}
// ── far below, cancer cell: a brake gene packed away by mistake, and two drugs at work
{
  const C = -640; const f = fibre(turn(-36, 0, 0, [-404, C, 0]), 2), k = caught([26, C - 6, 0], 0, 4), n1 = bead(turn(70, 20, 24, [190, C + 34, 0])), pol = polymerase([352, C - 10, 0], [[-30, 80, 34], [-14, 122, 40], [28, 118, 44], [60, 146, 40], [110, 130, 40]]), n2 = bead(turn(66, 24, -20, [520, C - 40, 0]));
  loose(null, f.start, [[-760, C + 60, 0], [-640, C + 30, 0]]); methyl(((h) => h.a.map((q, i) => [q, h.b[i]]))(link(f.end, k.start)), 12); link(k.end, n1.start); link(n1.end, pol.start); link(pol.end, n2.start); loose(n2.end, null, [[640, C - 10, 0], [780, C + 20, 0]]); hdac([276, C + 150, 24], 'hdac-drug', true, [0, 0, 0]); console.log('cancer: false letter', U(k.bad), 'z', k.bad[2].toFixed(0), 'drugged HDAC', U([276, C + 150]), 'polymerase', U(pol.at));
}
// ── what the two genes are for: albumin in the blood, synapsin in the nerve endings
for (const [id, k, c, list] of [['1AO6', 'albumin', 'A', [[372, -78, 0, 20], [452, -128, 0, 140], [420, -40, -20, 250]]], ['1AUV', 'synapsin', 'AB', [[18, 372, 0, 30], [96, 330, 0, 120]]]]) { const A = pick(atoms(id), c), o = extent(A).c, m = skin(A.map((q) => ({ ...q, p: sub(q.p, o) })), 1.6, 1.12); for (const [x, y, z, r] of list) put(k, carry(m, turn(30, r, r * 0.6, [x, y, z]))); }
const save = (file) => write(file, Object.fromEntries(Object.entries(bag).map(([k, m]) => [k, join(m)]))); await save('chromatin');

// ── the same two rows in a square of 680 Å for phones
bag = {}; {
  const n1 = bead(turn(74, 24, 24, [-292, 92, 0])), pol = polymerase([-136, 116, 0], [[-26, 84, 34], [-4, 124, 40], [38, 118, 44], [70, 150, 40], [96, 172, 40]]), f = fibre(turn(-36, 0, 0, [128, 168, 0]), 1);
  loose(null, n1.start, [[-250, 262, -40], [-330, 190, -20]]); link(n1.end, pol.start); link(pol.end, f.start); loose(f.end, null, [[270, 176, 0], [380, 150, 0]]);
  const g = fibre(turn(-36, 0, 0, [-128, -158, 0]), 1), p2 = polymerase([146, -140, 0], [[-26, 84, 34], [-4, 124, 40], [38, 118, 44], [72, 132, 40], [104, 116, 40]]), n2 = bead(turn(70, -20, -24, [300, -166, 0]));
  loose(null, g.start, [[-400, -120, 0], [-300, -150, 0]]); link(g.end, p2.start); link(p2.end, n2.start); loose(n2.end, null, [[330, -250, -20], [262, -290, -30]]);
}
await save('chromatin-tall');
