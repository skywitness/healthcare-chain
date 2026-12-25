/**
 * Five gene editing machines on one DNA → research/evidence/anatomy/shapes/gene-editing.glb, and the same machines in three
 * short rows for phones → gene-editing-tall.glb   (node scripts/illustrations/shapes/gene-editing.mjs)
 * Everything comes from atomic coordinates and is at the same scale (1 unit = 1 Å); only the DNA between the machines, the
 * peptide linker and the missing pieces of the opened strand are modelled. World frame: x to the right, y up, z to the viewer.
 *   find   5F9R  Cas9 with guide RNA on DNA        cut   1JEY  Ku rings on the two broken ends
 *   base   6VPC  base editor ABE8e                 prime 8WUV  prime editor while it writes
 *   epi    5F9R + 5YX2  dead Cas9 and DNMT3A–3L    off   7QQX  Cas9 on a wrong site, 3 of 20 letters differ
 */
import { add, apply, atoms, basis, chain, compose, cross, curve, dock, dot, duplexEnd, extent, helix, lerp, mean, move, nucleosome, pick, run, rungs, skin, strand, sub, turn, unit } from './molkit.mjs';
import { join, seeded, tube, write } from './sculpt.mjs';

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
  base() { const nick = [run(beT, 1, 13), run(beT, 14, 40)], g = [beN.find((q) => q.i === 30), beN.find((q) => q.i === 39)]; return { prot: { cas: pick(BE, 'B'), tad: pick(BE, 'EF') }, ts: nick, nts: [[...run(beN, 11, 30), ...loop(g[0], g[1], 8, [4, 12, 20]), ...run(beN, 39, 50)]], rna: [chain(BE, 'A')], pam: pairsPam(beT, beN), far: pairsFar(beT, beN), edit: run(beN, 26, 26), nick: [beT.find((q) => q.i === 13), beT.find((q) => q.i === 14)] }; },
  prime() { const A = into('8WUV', 'A'), T = chain(A, 'C'), N = chain(A, 'D'), F = chain(A, 'F'), R = chain(A, 'B'); const f1 = run(F, -22, -18), f2 = run(F, -12, 15), r1 = run(R, 1, 97), r2 = run(R, 109, 137); return { prot: { cas: pick(A, 'A'), rt: pick(A, 'E') }, ts: [T], nts: [[...f1, ...loop(f1.at(-1), f2[0], 5, [-6, 14, 10]), ...f2], N], rna: [[...r1, ...loop(r1.at(-1), r2[0], 11, [10, 18, 10], 'ACAU'), ...r2]], pam: duplexEnd(run(T, -6, -12), run(N, 6, 12)), far: duplexEnd(run(T, 21, 25), run(F, -18, -22)), fresh: run(F, 1, 15) }; },
  off() { const A = into('7QQX', 'B'), T = chain(A, 'C'), N = chain(A, 'D'), G = chain(A, 'A'); const far = run(beN, 11, 20); const wc = { A: 'U', T: 'A', C: 'G', G: 'C' }; const bad = run(T, 1, 20).filter((q) => G.find((g) => g.i === 21 - q.i)?.base !== wc[q.base]); console.log('off-target: letters that do not match', bad.map((q) => `${q.i}${q.base}·${G.find((g) => g.i === 21 - q.i)?.base}`)); return { prot: { cas: pick(A, 'B') }, ts: [[...T, ...run(beT, 31, 40)]], nts: [[...far, ...loop(far.at(-1), N[0], 17, [6, 28, 14]), ...N]], rna: [G], pam: duplexEnd(run(T, -1, -7), run(N, 1, 7)), far: pairsFar(beT, beN), bad: [...bad, ...bad.map((q) => G.find((g) => g.i === 21 - q.i)).filter(Boolean)] }; },
};

const flip = (e) => ({ ...e, a: e.b, b: e.a });
/** look at a machine from azimuth az and elevation el, lean it by roll, and put it at (x, y, z) */
const pose = (az, el, roll, at) => compose(turn(el, 0, roll, at), turn(0, -az, 0));
const onEnd = (e, M) => ({ o: apply(M, e.o), d: sub(apply(M, e.d), M.t), a: apply(M, e.a), b: apply(M, e.b) });
const onList = (L, M) => L.map((q) => ({ ...q, p: apply(M, q.p), tip: apply(M, q.tip), ...(q.s ? { s: apply(M, q.s) } : {}) }));
const LET = 'ATCGU'.split('');
const ball = (p, r) => tube([[p[0], p[1] - r, p[2], 0.2], [p[0], p[1] - r * 0.86, p[2], r * 0.52], [p[0], p[1] - r * 0.5, p[2], r * 0.87], [p[0], p[1], p[2], r], [p[0], p[1] + r * 0.5, p[2], r * 0.87], [p[0], p[1] + r * 0.86, p[2], r * 0.52], [p[0], p[1] + r, p[2], 0.2]], 16, 3);
const KU = atoms('1JEY'), kC = chain(KU, 'C'), kD = chain(KU, 'D'), kIn = duplexEnd(run(kC, 1, 14), run(kD, 34, 21)), kOut = duplexEnd(run(kC, 14, 1), run(kD, 21, 34)), kM = lerp(kIn.o, kOut.o, 0.5);
const DN = atoms('5YX2'), dE = chain(DN, 'E'), dF = chain(DN, 'F'), e1 = duplexEnd(run(dE, 429, 422), run(dF, 439, 446)), e2 = duplexEnd(run(dE, 439, 446), run(dF, 429, 422));
const N = nucleosome(1.7, 1.15);
/** drawing units of the plate: 1.5 per Å, x + 400, 225 − y */
const U = (p) => [(p[0] + 400) * 1.5, (225 - p[1]) * 1.5].map(Math.round).join(',');

/**
 * Everything on one DNA. tall = false: two rows, 800 × 450 Å. tall = true: three rows in a square of 560 Å.
 * The strand called a runs 5′ → 3′ along the way from the first nucleosome to the last.
 */
async function scene(file, tall) {
  const bag = {}, fine = tall ? 1.8 : 1.25; const put = (k, ...m) => (bag[k] ??= []).push(...m.flat());
  const line = (k, L) => put(k, strand(L, 1.9, 12, 5));
  const rods = (L, hot = new Set(), tag = '') => { const o = rungs(L.filter((q) => !hot.has(q))); for (const k of LET) if (o[k].length) put(tag + (k === 'U' ? 'T' : k), ...o[k]); };
  const glow = (L, k = 'hot') => put(k, ...Object.values(rungs(L, 2.3, 10)).flat()); // thick rods: amber = look here, pink = wrong letter
  /** add a machine; swap = its target strand is strand b of the rope */
  const stand = (name, m, M, swap = false) => {
    for (const [k, a] of Object.entries(m.prot)) put(`${name}-${k}`, skin(move(a, M), fine, 1.12));
    const ts = m.ts.map((L) => onList(L, M)), nts = m.nts.map((L) => onList(L, M)), rna = m.rna.map((L) => onList(L, M)), [a, b] = swap ? [nts, ts] : [ts, nts];
    const src = [...m.ts, ...m.nts, ...m.rna].flat(), dst = [...ts, ...nts, ...rna].flat(), find = (L = []) => { const k = new Set(L.map((q) => q.p.join())); return dst.filter((_, i) => k.has(src[i].p.join())); };
    const marks = Object.fromEntries(['pamN', 'edit', 'fresh', 'bad', 'nick', 'hyb'].map((k) => [k, find(m[k])])), hot = new Set([...marks.pamN, ...marks.edit, ...marks.fresh, ...marks.bad]);
    for (const L of a) line('a', L); for (const L of b) line('b', L); for (const L of rna) line('rna', L);
    rods([...a.flat(), ...b.flat(), ...rna.flat()], hot); glow([...marks.pamN, ...marks.edit, ...marks.fresh]); glow(marks.bad, 'bad'); return { pam: onEnd(m.pam, M), far: onEnd(m.far, M), marks, M };
  };
  /** rope between two joints; returns the helix */
  const rope = (from, to, via = [], o = {}) => { const h = helix(via, { from, to, ...o }), c = (L) => L.slice(1, -1); line('a', [{ p: from.a }, ...c(h.a), { p: to.a }]); line('b', [{ p: from.b }, ...c(h.b), { p: to.b }]); rods([...c(h.a), ...c(h.b)]); console.log(file, 'rope', h.a.length, 'bp,', (h.twist * 57.3).toFixed(1), '° per bp'); return h; };
  /** a Ku ring on a broken end; the last few letters stick out of it */
  const ku = (rz, lean, at, left) => {
    const M = compose(turn(0, 0, rz, at), compose(turn(0, lean, 0), compose(turn(218, 0, 0), basis(kOut.d, [0, 0, 1], [0, 0, 0], kM)))), A = move(KU, M); put('ku70', skin(pick(A, 'A'), 1.4, 1.12)); put('ku80', skin(pick(A, 'B'), 1.4, 1.12));
    const c = run(chain(A, 'C'), 1, 14), d = run(chain(A, 'D'), 21, 34), tip = duplexEnd(run(c, 14, 1), run(d, 21, 34)), h = helix([add(tip.o, tip.d, 27)], { from: tip, sense: -1, via: 12 }), hc = h.a.slice(1), hd = h.b.slice(1);
    line(left ? 'b' : 'a', [...[...hc].reverse(), ...c]); line(left ? 'a' : 'b', [...d, ...hd]); const last = new Set([hc.at(-1), hd.at(-1)]); rods([...c, ...d, ...hc, ...hd], last); glow([...last]); const e = duplexEnd(run(c, 1, 14), run(d, 34, 21)); return left ? flip(e) : e;
  };
  /** the enzyme pair DNMT3A–3L on its own piece of DNA; back = the rope runs from right to left */
  const silencer = (rx, rz, at, back) => {
    const M = compose(turn(rx, 0, rz, at), basis(sub(e1.o, e2.o), [0, 0, 1], [0, 0, 0], lerp(e1.o, e2.o, 0.5))), A = move(DN, M); put('dnmt3a', skin(pick(A, 'AD'), 1.4, 1.12)); put('dnmt3l', skin(pick(A, 'BC'), 1.4, 1.12));
    const E = chain(A, 'E'), F = chain(A, 'F'), f = back ? (e) => e : flip; line(back ? 'a' : 'b', E); line(back ? 'b' : 'a', F); rods([...E, ...F]); return { right: f(onEnd(e1, M)), left: f(onEnd(e2, M)), A };
  };
  /** the flexible peptide between DNMT3L and dead Cas9; its course is a sketch */
  const leash = (sil, c, dead) => { const A = sil.A.filter((q) => q.c === c && q.n === 'CA').at(-1).p, B = apply(dead.M, machines.find().prot.cas.find((q) => q.n === 'CA').p), R = seeded(9), W = [A]; for (let i = 1; i < 9; i++) W.push(add(lerp(A, B, i / 9), [7 * (R() - 0.5), 15 * Math.sin(i * 1.75) - 10 * Math.sin((Math.PI * i) / 9), 14 * Math.cos(i * 1.75) - 26 * Math.sin((Math.PI * i) / 9)])); W.push(B); for (const p of curve(W, 4.4)) put('linker', ball(p, 2.5)); };
  const bead = (M) => { const b = N.place(M); for (const [k, m] of Object.entries(b.core)) put(k, m); line('a', b.a); line('b', b.b); rods([...b.a, ...b.b]); return b; };
  /** methyl marks: a pair of small knobs in the wide groove */
  const methyl = (h, L) => { for (const i of L) if (i < h.a.length - 2) { const u = h.F[i], v = sub(h.a[i].p, h.axis[i]), an = Math.atan2(dot(v, u[1]), dot(v, u[0])) + 1.275 + Math.PI, G = add(add([0, 0, 0], u[0], Math.cos(an)), u[1], Math.sin(an)), s = unit(cross(G, h.T[i])); for (const k of [-1, 1]) put('methyl', ball(add(add(h.axis[i], G, 7.6), s, 4.2 * k), 3.1)); } };

  if (tall) {
    const s1 = stand('find', machines.find(), pose(180, -40, 0, [-150, 178, 0])), kL = ku(0, 40, [44, 196, 0], true), kR = ku(186, 38, [186, 176, 0], false), s3 = stand('base', machines.base(), pose(0, 40, 0, [132, -8, 0])), s4 = stand('prime', machines.prime(), pose(0, 40, 0, [-116, -14, 0]));
    const s5 = stand('epi', machines.find(), pose(180, -40, 0, [-168, -186, 0])), sil = silencer(228, -10, [14, -188, 0], false), s6 = stand('off', machines.off(), pose(180, -40, 0, [186, -190, 0]));
    rope(bead(turn(70, 20, 60, [-292, 246, -20])).end, s1.pam); rope(s1.far, kL); rope(kR, s3.pam, [[282, 120, -10], [276, 40, 0]], { via: 20 }); rope(s3.far, s4.pam); rope(s4.far, s5.pam, [[-262, -52, -10], [-284, -112, 0]], { via: 24 });
    methyl(rope(s5.far, sil.left, [], { via: 16 }), [5, 13]); methyl(rope(sil.right, s6.pam, [], { via: 16 }), [5, 14]); rope(s6.far, bead(turn(70, 20, -120, [330, -262, -20])).start, [], { via: 20 }); leash(sil, 'C', s5);
  } else {
    const s1 = stand('find', machines.find(), pose(180, -40, 0, [-262, 98, 0])), kL = ku(0, 40, [-80, 128, 0], true), kR = ku(186, 38, [82, 118, 0], false), s3 = stand('base', machines.base(), pose(0, 40, 0, [268, 92, 0]), true), s4 = stand('prime', machines.prime(), pose(0, 40, 0, [255, -104, 0]));
    const s5 = stand('epi', machines.find(), pose(0, 40, 0, [58, -108, 0])), sil = silencer(228, -13, [-112, -98, 0], true), s6 = stand('off', machines.off(), pose(180, -40, 0, [-290, -104, 0]), true);
    rope(bead(turn(70, 20, 60, [-412, 176, -20])).end, s1.pam); rope(s1.far, kL); rope(kR, flip(s3.far)); rope(flip(s3.pam), s4.pam, [[382, 50, -10], [394, 0, 0], [380, -56, 10]]);
    methyl(rope(s4.far, s5.pam), [8, 20, 32]); methyl(rope(s5.far, sil.right, [], { via: 20 }), [6, 14]); methyl(rope(sil.left, flip(s6.far), [], { via: 22 }), [7, 15, 24, 33, 42]); rope(flip(s6.pam), bead(turn(78, -24, 10, [-404, -196, -20])).start); leash(sil, 'C', s5);
    // only for the close-up: two ways to mend the break
    const wave = (y, h, ph) => Array.from({ length: 9 }, (_, i) => [-300 + i * 75, y + h * Math.sin(i * 0.9 + ph), 14 * Math.cos(i * 0.8 + ph)]);
    const lay = (h, tag, n, x = 0) => { const at = h.axis.reduce((b, p, i) => (Math.abs(p[0] - x) < Math.abs(h.axis[b][0] - x) ? i : b), 0), m = new Set(Array.from({ length: n }, (_, k) => at - (n >> 1) + k).flatMap((i) => [h.a[i], h.b[i]])); line(`${tag}-a`, h.a); line(`${tag}-b`, h.b); rods([...h.a, ...h.b], m, `${tag}-`); glow([...m], `${tag}-hot`); };
    lay(helix(wave(50, 4, 0.4)), 'glue', 4); lay(helix(wave(16, 4, 2.2)), 'copy', 3); lay(helix(wave(-9, 4, 2.2).slice(2, 7)), 'donor', 3);
    const mid = (L) => U(mean(L.map((q) => q.tip))); console.log('labels: PAM', mid(s1.marks.pamN), '| letter to change', mid(s3.marks.edit), '| nick', s3.marks.nick.map((q) => U(q.p)).join(' '), '| new letters', s4.marks.fresh.map((q) => U(q.p)).join(' '), '| wrong letters', s6.marks.bad.map((q) => U(q.tip)).join(' '), '| pairing', s1.marks.hyb.map((q) => U(q.tip)).join(' '));
  }
  await write(file, Object.fromEntries(Object.entries(bag).map(([k, m]) => [k, join(m)])));
}
await scene('gene-editing', false);
await scene('gene-editing-tall', true);
