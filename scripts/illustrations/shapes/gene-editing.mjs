/**
 * Five gene editing machines on one DNA → research/evidence/anatomy/shapes/gene-editing.glb   (node scripts/illustrations/shapes/gene-editing.mjs)
 * Everything comes from atomic coordinates and is at the same scale (1 unit = 1 Å); only the DNA between the machines, the
 * peptide linker and the missing pieces of the opened strand are modelled. World frame: x to the right, y up, z to the viewer.
 *   find   5F9R  Cas9 with guide RNA on DNA        cut   1JEY  Ku rings on the two broken ends
 *   base   6VPC  base editor ABE8e                 prime 8WUV  prime editor while it writes
 *   epi    5F9R + 5YX2  dead Cas9 and DNMT3A–3L    off   7QQX  Cas9 on a wrong site, 3 of 20 letters differ
 */
import { add, apply, atoms, basis, chain, compose, cross, curve, dock, dot, duplexEnd, extent, helix, len, lerp, mean, move, nucleosome, pick, run, rungs, skin, strand, sub, turn, unit } from './molkit.mjs';
import { directions, join, seeded, tube, write } from './sculpt.mjs';

// ── the shared frame: 6VPC with its DNA running left (far end of the opened stretch) to right (PAM side)
const raw = atoms('6VPC'), pairsPam = (t, n) => duplexEnd(run(t, 9, 1), run(n, 42, 50)), pairsFar = (t, n) => duplexEnd(run(t, 31, 40), run(n, 20, 11));
const t0 = chain(raw, 'C'), n0 = chain(raw, 'D'), p0 = pairsPam(t0, n0), f0 = pairsFar(t0, n0);
const FR = basis(sub(p0.o, f0.o), cross(p0.d, f0.d), [0, 0, 0], extent(pick(raw, 'B')).c);
const BE = move(raw, FR), beT = chain(BE, 'C'), beN = chain(BE, 'D');
const into = (id, c) => { const A = atoms(id); return move(A, dock(A, c, BE, 'B')); };
/** n nucleotides on a loose arc from a to b, bulging towards `up`, bases pointing outwards */
const loop = (a, b, n, up, letters = 'ATCG') => Array.from({ length: n }, (_, i) => { const u = (i + 1) / (n + 1), s = Math.sin(Math.PI * u), p = add(lerp(a.p, b.p, u), up, s); const w = unit(add(up, [Math.sin(i * 1.9) * 9, 0, Math.cos(i * 1.9) * 9])); return { p, tip: add(p, w, 7.5), base: letters[(i * 5 + (i >> 1)) % 4] }; });

/** every machine: { prot: {name: mesh}, ts, nts, rna (nucleotide lists 5′ → 3′ in pieces), pam, far (ends of the duplex) } in the shared frame */
export const machines = {
  find() { const A = into('5F9R', 'B'), T = chain(A, 'C'), N = chain(A, 'D'); const far = run(beN, 11, 20); return { prot: { cas: pick(A, 'B') }, ts: [[...T, ...run(beT, 31, 40)]], nts: [[...far, ...loop(far.at(-1), N[0], 11, [6, 26, 14]), ...N]], rna: [chain(A, 'A')], pam: duplexEnd(run(T, 7, 1), run(N, 24, 30)), far: pairsFar(beT, beN), pamN: run(N, 21, 23), hyb: run(T, 11, 30) }; },
  base() { const g = [beN.find((q) => q.i === 30), beN.find((q) => q.i === 39)]; return { prot: { cas: pick(BE, 'B'), tad: pick(BE, 'EF') }, ts: [beT.filter((q) => q.i <= 40)], nts: [[...run(beN, 11, 30), ...loop(g[0], g[1], 8, [4, 12, 20]), ...run(beN, 39, 50)]], rna: [chain(BE, 'A')], pam: pairsPam(beT, beN), far: pairsFar(beT, beN), edit: run(beN, 26, 26) }; },
  prime() { const A = into('8WUV', 'A'), T = chain(A, 'C'), N = chain(A, 'D'), F = chain(A, 'F'), R = chain(A, 'B'); const f1 = run(F, -22, -18), f2 = run(F, -12, 15), r1 = run(R, 1, 97), r2 = run(R, 109, 137); return { prot: { cas: pick(A, 'A'), rt: pick(A, 'E') }, ts: [T], nts: [[...f1, ...loop(f1.at(-1), f2[0], 5, [-6, 14, 10]), ...f2], N], rna: [[...r1, ...loop(r1.at(-1), r2[0], 11, [10, 18, 10], 'ACAU'), ...r2]], pam: duplexEnd(run(T, -6, -12), run(N, 6, 12)), far: duplexEnd(run(T, 21, 25), run(F, -18, -22)), fresh: run(F, 1, 15) }; },
  off() { const A = into('7QQX', 'B'), T = chain(A, 'C'), N = chain(A, 'D'), G = chain(A, 'A'); const far = run(beN, 11, 20); const wc = { A: 'U', T: 'A', C: 'G', G: 'C' }; const bad = run(T, 1, 20).filter((q) => G.find((g) => g.i === 21 - q.i)?.base !== wc[q.base]); console.log('off-target: letters that do not match', bad.map((q) => `${q.i}${q.base}·${G.find((g) => g.i === 21 - q.i)?.base}`)); return { prot: { cas: pick(A, 'B') }, ts: [[...T, ...run(beT, 31, 40)]], nts: [[...far, ...loop(far.at(-1), N[0], 17, [6, 28, 14]), ...N]], rna: [G], pam: duplexEnd(run(T, -1, -7), run(N, 1, 7)), far: pairsFar(beT, beN), bad: [...bad, ...bad.map((q) => G.find((g) => g.i === 21 - q.i)).filter(Boolean)] }; },
};

// ── the scene
const flip = (e) => ({ ...e, a: e.b, b: e.a });
/** look at a machine from azimuth az and elevation el, lean it by roll, and put it at (x, y, z) */
const pose = (az, el, roll, at) => compose(turn(el, 0, roll, at), turn(0, -az, 0));
const onEnd = (e, M) => ({ o: apply(M, e.o), d: sub(apply(M, e.d), M.t), a: apply(M, e.a), b: apply(M, e.b) });
const onList = (L, M) => L.map((q) => ({ ...q, p: apply(M, q.p), tip: apply(M, q.tip), ...(q.s ? { s: apply(M, q.s) } : {}) }));
const parts = {}, bag = {}; const put = (k, ...m) => (bag[k] ??= []).push(...m.flat());
const surfaceBall = (p, r) => tube([[p[0], p[1] - r, p[2], 0.2], [p[0], p[1] - r * 0.86, p[2], r * 0.52], [p[0], p[1] - r * 0.5, p[2], r * 0.87], [p[0], p[1], p[2], r], [p[0], p[1] + r * 0.5, p[2], r * 0.87], [p[0], p[1] + r * 0.86, p[2], r * 0.52], [p[0], p[1] + r, p[2], 0.2]], 16, 3);
const LET = 'ATCGU'.split(''); const rods = (L, hot = new Set(), tag = '') => { const o = rungs(L.filter((q) => !hot.has(q))); for (const k of LET) if (o[k].length) put(tag + (k === 'U' ? 'T' : k), ...o[k]); };
/** hot nucleotides become thick amber (or pink) rods */
const glow = (L, k = 'hot') => put(k, ...Object.values(rungs(L, 2.3, 10)).flat());
/** add a machine; swap = its target strand is strand b of the rope */
function stand(name, m, M, swap = false) {
  for (const [k, a] of Object.entries(m.prot)) put(`${name}-${k}`, skin(move(a, M), 1.25, 1.12));
  const ts = m.ts.map((L) => onList(L, M)), nts = m.nts.map((L) => onList(L, M)), rna = m.rna.map((L) => onList(L, M)); const [a, b] = swap ? [nts, ts] : [ts, nts];
  const src = [...m.ts, ...m.nts, ...m.rna].flat(), dst = [...ts, ...nts, ...rna].flat(), find = (L = []) => { const k = new Set(L.map((q) => q.p.join())); return dst.filter((_, i) => k.has(src[i].p.join())); };
  const marks = Object.fromEntries(['pamN', 'edit', 'fresh', 'bad'].map((k) => [k, find(m[k])])); const hot = new Set(Object.values(marks).flat());
  put('a', ...a.map((L) => strand(L, 1.9, 12, 5))); put('b', ...b.map((L) => strand(L, 1.9, 12, 5))); put('rna', ...rna.map((L) => strand(L, 1.9, 12, 5)));
  rods([...a.flat(), ...b.flat(), ...rna.flat()], hot); glow([...marks.pamN, ...marks.edit, ...marks.fresh]); glow(marks.bad, 'bad'); const E = { pam: onEnd(m.pam, M), far: onEnd(m.far, M) };
  return { ...E, marks, at: M.t };
}
/** rope between two joints; returns the helix */
const rope = (from, to, via = [], o = {}) => { const h = helix(via, { from, to, ...o }); const c = (L) => L.slice(from ? 1 : 0, to ? -1 : undefined); put('a', strand([{ p: from?.a ?? h.a[0].p }, ...c(h.a), { p: to?.a ?? h.a.at(-1).p }], 1.9, 12, 5)); put('b', strand([{ p: from?.b ?? h.b[0].p }, ...c(h.b), { p: to?.b ?? h.b.at(-1).p }], 1.9, 12, 5)); rods([...c(h.a), ...c(h.b)]); console.log('rope', h.a.length, 'bp, turn', (h.twist * 57.3).toFixed(1)); return h; };

const s1 = stand('find', machines.find(), pose(180, -40, 0, [-262, 98, 0]));
// the break: a Ku ring (1JEY) sits on each broken end, a few letters of DNA stick out of it
const KU = atoms('1JEY'), kC = chain(KU, 'C'), kD = chain(KU, 'D'), kIn = duplexEnd(run(kC, 1, 14), run(kD, 34, 21)), kOut = duplexEnd(run(kC, 14, 1), run(kD, 21, 34)), kM = lerp(kIn.o, kOut.o, 0.5);
const ku = (M, left) => {
  const A = move(KU, M); put('ku70', skin(pick(A, 'A'), 1.4, 1.12)); put('ku80', skin(pick(A, 'B'), 1.4, 1.12)); const c = run(chain(A, 'C'), 1, 14), d = run(chain(A, 'D'), 21, 34), tip = duplexEnd(run(c, 14, 1), run(d, 21, 34));
  const h = helix([add(tip.o, tip.d, 27)], { from: tip, sense: -1, via: 12 }), hc = h.a.slice(1), hd = h.b.slice(1); put(left ? 'b' : 'a', strand([...[...hc].reverse(), ...c], 1.9, 12, 5)); put(left ? 'a' : 'b', strand([...d, ...hd], 1.9, 12, 5));
  const last = new Set([hc.at(-1), hd.at(-1)]); rods([...c, ...d, ...hc, ...hd], last); glow([...last]); const e = duplexEnd(run(c, 1, 14), run(d, 34, 21)); return left ? flip(e) : e;
};
const kuAt = (rz, lean, at) => compose(turn(0, 0, rz, at), compose(turn(0, lean, 0), compose(turn(218, 0, 0), basis(kOut.d, [0, 0, 1], [0, 0, 0], kM))));
const kuL = ku(kuAt(0, 40, [-80, 128, 0]), true), kuR = ku(kuAt(186, 38, [82, 118, 0]), false);
const s3 = stand('base', machines.base(), pose(0, 40, 0, [268, 92, 0]), true);
const s4 = stand('prime', machines.prime(), pose(0, 40, 0, [255, -104, 0]));
// the silencer: dead Cas9, peptide linker, DNMT3A–3L (5YX2) with its own piece of DNA
const s5 = stand('epi', machines.find(), pose(0, 40, 0, [58, -108, 0]));
const DN = atoms('5YX2'), dE = chain(DN, 'E'), dF = chain(DN, 'F'); const e1 = duplexEnd(run(dE, 429, 422), run(dF, 439, 446)), e2 = duplexEnd(run(dE, 439, 446), run(dF, 429, 422));
const MD = compose(turn(228, 0, -13, [-112, -98, 0]), basis(sub(e1.o, e2.o), [0, 0, 1], [0, 0, 0], lerp(e1.o, e2.o, 0.5))), DM = move(DN, MD); put('dnmt3a', skin(pick(DM, 'AD'), 1.4, 1.12)); put('dnmt3l', skin(pick(DM, 'BC'), 1.4, 1.12));
const mE = chain(DM, 'E'), mF = chain(DM, 'F'); const right = onEnd(e1, MD), left = onEnd(e2, MD); put('a', strand(mE, 1.9, 12, 5)); put('b', strand(mF, 1.9, 12, 5)); rods([...mE, ...mF]);
const s6 = stand('off', machines.off(), pose(180, -40, 0, [-290, -104, 0]), true);

const N = nucleosome(1.7, 1.15); const bead = (M) => { const b = N.place(M); for (const [k, m] of Object.entries(b.core)) put(k, m); put('a', strand(b.a, 1.9, 12, 5)); put('b', strand(b.b, 1.9, 12, 5)); rods([...b.a, ...b.b]); return b; };
const n0b = bead(turn(70, 20, 60, [-446, 168, -20])), n9 = bead(turn(70, 20, 60, [-470, -190, -20]));
rope(n0b.end, s1.pam); rope(s1.far, kuL); rope(kuR, flip(s3.far)); rope(flip(s3.pam), s4.pam, [[382, 50, -10], [394, 0, 0], [380, -56, 10]]);
const r1 = rope(s4.far, s5.pam), r2 = rope(s5.far, right, [], { via: 20 }), r3 = rope(left, flip(s6.far), [], { via: 22 }); rope(flip(s6.pam), n9.start);

{ // the flexible peptide between DNMT3L and dead Cas9 (its course is a sketch)
  const A = move(DN, MD).filter((q) => q.c === 'C' && q.n === 'CA').at(-1).p, M5 = pose(0, 40, 0, [58, -108, 0]), B = apply(M5, machines.find().prot.cas.find((q) => q.n === 'CA').p); const R = seeded(5), W = [A]; for (let i = 1; i < 8; i++) W.push(add(add(lerp(A, B, i / 8), [0, 20 * Math.sin(i * 1.5) + 8 * Math.sin((Math.PI * i) / 8), 30 * Math.sin((Math.PI * i) / 8)]), [8 * (R() - 0.5), 6 * (R() - 0.5), 0])); W.push(B); put('linker', tube(W.map((q) => [...q, 1.5]), 10, 10)); console.log('linker', A, B);
}
{ // where labels can point (drawing units of the plate: 1.5 per Å, x + 400, 225 − y)
  const U = (p) => p.map((v, i) => (i === 0 ? Math.round((v + 400) * 1.5) : i === 1 ? Math.round((225 - v) * 1.5) : Math.round(v))).slice(0, 2).join(','); const mid = (L) => U(mean(L.map((q) => q.tip)));
  console.log('PAM', mid(s1.marks.pamN), 'edit', mid(s3.marks.edit), 'fresh', mid(s4.marks.fresh), 'fresh end', U(s4.marks.fresh.at(-1).p), 'bad', s6.marks.bad.map((q) => U(q.tip)).join(' | '));
}
// only for close-ups: two ways to mend the break, as separate parts
{
  const wave = (y, h, ph) => Array.from({ length: 9 }, (_, i) => [-300 + i * 75, y + h * Math.sin(i * 0.9 + ph), 14 * Math.cos(i * 0.8 + ph)]);
  const lay = (h, tag, mark = []) => { put(`${tag}-a`, strand(h.a, 1.9, 12, 5)); put(`${tag}-b`, strand(h.b, 1.9, 12, 5)); const m = new Set(mark.flatMap((i) => [h.a[i], h.b[i]])); for (const [k, v] of Object.entries(rungs([...h.a, ...h.b].filter((q) => !m.has(q))))) if (v.length) put(`${tag}-${k === 'U' ? 'T' : k}`, ...v); if (m.size) put(`${tag}-hot`, ...Object.values(rungs([...m], 2.3, 10)).flat()); };
  const near = (h, x) => h.axis.reduce((b, p, i) => (Math.abs(p[0] - x) < Math.abs(h.axis[b][0] - x) ? i : b), 0); const span = (i, n) => Array.from({ length: n }, (_, k) => i - (n >> 1) + k);
  const h1 = helix(wave(44, 5, 0.4)); lay(h1, 'glue', span(near(h1, 0), 4)); const h2 = helix(wave(4, 4, 2.2)); lay(h2, 'copy', span(near(h2, 0), 3));
  const h3 = helix(wave(-22, 4, 2.2).slice(2, 7)); lay(h3, 'donor', span(near(h3, 0), 3));
}
// methyl marks: a pair of small knobs in the wide groove at CG letter pairs near the silencer
{
  const knob = (p) => put('methyl', ...directions(1).map(() => surfaceBall(p, 3.1))); const both = (h, i) => { const u = h.F[i], an = Math.atan2(dot(sub(h.a[i].p, h.axis[i]), u[1]), dot(sub(h.a[i].p, h.axis[i]), u[0])) + 1.275 + Math.PI; const g = add([0, 0, 0], u[0], Math.cos(an)), G = add(g, u[1], Math.sin(an)), s = unit(cross(G, h.T[i])); for (const k of [-1, 1]) knob(add(add(h.axis[i], G, 7.6), s, 4.2 * k)); };
  for (const [h, L] of [[r1, [8, 20, 32]], [r2, [6, 14]], [r3, [7, 15, 24, 33, 42]]]) for (const i of L) if (i < h.a.length - 2) both(h, i);
}
for (const [k, m] of Object.entries(bag)) parts[k] = join(m);
await write('gene-editing', parts);
