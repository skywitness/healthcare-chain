// The parts of the central-dogma drawing, from real coordinates → research/evidence/anatomy/shapes/cd-*.glb
//   node scripts/illustrations/shapes/central-dogma.mjs [polymerase|splice|pore|ribosome|folding|back]…   (no name = all, one after another)
import { V, atoms, axes, axisOf, beads, centre, dna, field, mid, move, need, open, persp, pos, rna, rotM, skin, spin, strandSkin, SUGAR, turnTo } from './dogma-kit.mjs';
import { join, seeded, surface, tube, write } from './sculpt.mjs';

const want = process.argv.slice(2), on = (k) => !want.length || want.includes(k);
// the first letters of the human β-globin gene, HBB (NM_000518.5, coding strand)
export const HBB = 'ACATTTGCTTCTGACACAACTGTGTTCACTAGCAACCTCAAACAGACACCATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAG';
/** three shades for the beads of a protein chain */
const tint = (i) => [0, 1, 0, 2, 1, 0, 2, 0, 1, 2][(i * 7 + ((i / 3) | 0)) % 10];
const fine = { h: 0.08, k: 0.035 };
const letter = (a) => a.n.replace('D', '').replace('T', 'U'), back = (S) => S.filter((a) => SUGAR.has(a.a)), bases = (S, L) => S.filter((a) => !SUGAR.has(a.a) && letter(a) === L);

/** RNA polymerase II copying DNA (5FLM), seen with the DNA coming in from the left; the front is taken off along the DNA and RNA */
if (on('polymerase')) {
  await need('5FLM', '1BNA'); console.time('polymerase');
  let A = atoms('5FLM', { het: ['MG'] }); const p = (c1, r1, c2, r2) => axisOf(A, c1, r1, c2, r2).p;
  A = turnTo(A, axes(V.sub(p('N', 33, 'T', 9), p('N', 38, 'T', 4)), V.sub(p('T', 37, 'N', 5), p('T', 32, 'N', 10))), centre(A.filter((a) => a.n === 'MG')));
  const nuc = A.filter((a) => 'TNP'.includes(a.c)), prot = A.filter((a) => !'TNP'.includes(a.c) && !a.lig), [T, N, P] = [...'TNP'].map((c) => nuc.filter((a) => a.c === c)), at = (S, r) => centre(S.filter((a) => a.r === r));
  // the open bubble: letters 14–25 of the non-template strand are not in the structure, a loop stands in for them
  const n13 = at(N, 13), n26 = at(N, 26), loop = rna([n13, V.add(V.mix(n13, n26, 0.25), [0, 1.3, 0.9]), V.add(V.mix(n13, n26, 0.6), [0, 1.6, 1.1]), n26], 'UCUGACACAACU', { rise: 0.5, up: [0, 0, 1] });
  // more DNA on both sides, joined to the last real base pairs
  const dn = axisOf(A, 'N', 38, 'T', 4), upx = axisOf(A, 'T', 37, 'N', 5), go = (f, ...rest) => [f.p, V.add(f.p, f.t, 2.2), ...rest];
  const D1 = dna(go(dn, [-13, 1.2, 1.5], [-18, 4.5, 2.5], [-24, 5.5, 2], [-31, 2, 0]), HBB.slice(40), { up: dn.u, from: 1 }), D2 = dna(go(upx, [4.2, 13, -0.5], [6.4, 18, -1.5], [6, 24, -3], [2.6, 30, -5], [1, 37, -7]), HBB, { up: upx.u, from: 1 });
  // the new RNA leaves on the right
  const p7 = at(P, 7), R = rna([p7, V.add(p7, V.unit(V.sub(p7, at(P, 9))), 1.6), [7.4, -0.6, 5.5], [11, -2.8, 5], [11.4, -7.4, 4.5], [8.6, -11.4, 4]], 'GUUUGUCUUCACAACACAGUCUUCGUUUACA', { from: 1 });
  const real = (S) => S.map((a) => ({ ...a, i: a.r })), j = (...L) => join(...L.map((x) => strandSkin(x, fine))); const DN = { A: 'A', C: 'C', G: 'G', U: 'T' };
  const parts = { 'dna-a': j(real(back(T)), D1.b, D2.a), 'dna-b': j(real(back(N)), loop.back, D1.a, D2.b), rna: j(real(back(P)), R.back) };
  for (const L of 'ACGU') { parts[`base-${DN[L]}`] = j(real(bases(T, L)), real(bases(N, L)), loop.base[L], D1.base[DN[L]], D2.base[DN[L]]); parts[`rbase-${L}`] = j(real(bases(P, L)), R.base[L]); }
  const [keep, gone] = open(prot, nuc.concat(loop.back)); const o = { h: 0.13, k: 0.08 };
  parts.body = skin(keep.filter((a) => !'AB'.includes(a.c)), o); parts['body-a'] = skin(keep.filter((a) => a.c === 'A'), o); parts['body-b'] = skin(keep.filter((a) => a.c === 'B'), o); parts.front = skin(gone, { h: 0.18, k: 0.14 });
  await write('cd-polymerase', parts); console.timeEnd('polymerase');
}
/** Human ribosome reading mRNA (6Y0G): mRNA runs left to right, the large subunit is below, the new chain leaves through its tunnel */
if (on('ribosome')) {
  await need('6Y0G.cif'); console.time('ribosome');
  let A = atoms('6Y0G'); const by = (c) => A.filter((a) => a.c === c), at = (c, r) => centre(by(c).filter((a) => a.r === r)); const exit0 = mid(['LX', 'LY', 'Lh'].map((c) => centre(by(c)))), ptc0 = at('C4', 24);
  const large0 = centre(A.filter((a) => a.c[0] === 'L')), small0 = centre(A.filter((a) => a.c[0] === 'S')); const M = axes(V.sub(at('A4', 51), at('A4', 45)), V.add(V.unit(V.sub(small0, large0)), V.unit(V.sub(ptc0, exit0)), 0.25)), tilt = rotM(0, 0, 16); A = turnTo(turnTo(A, M, at('A4', 48)), tilt); const at2 = (c, r) => centre(A.filter((a) => a.c === c && a.r === r));
  const L = A.filter((a) => a.c[0] === 'L'), S = A.filter((a) => a.c[0] === 'S'), tP = A.filter((a) => a.c === 'B4'), tA = A.filter((a) => a.c === 'D4'), m = A.filter((a) => a.c === 'A4');
  // the exit tunnel: the roomiest way from the active site to the rim formed by uL23, uL24 and uL29
  const from = at2('D4', 76), to = mid(['LX', 'LY', 'Lh'].map((c) => centre(A.filter((a) => a.c === c)))), dir = V.unit(V.sub(to, from)), long = V.len(V.sub(to, from)); const near = L.filter((a) => { const q = V.sub(pos(a), from), t = V.dot(q, dir); return t > -2 && t < long + 5 && V.len(V.add(q, dir, -t)) < 4; });
  const F = field(near, { h: 0.2, k: 0.12 }), h = 0.25, B = 3, n = Math.ceil((long + 3) / h), W = 2 * Math.ceil(B / h) + 1, e1 = V.unit(V.cross(dir, [0, 0, 1])), e2 = V.cross(dir, e1), P3 = (i, a, b) => V.add(V.add(V.add(from, dir, i * h), e1, (a - (W - 1) / 2) * h), e2, (b - (W - 1) / 2) * h);
  const N = n * W * W, cost = new Float32Array(N), dist = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N); for (let q = 0; q < N; q++) { const i = Math.floor(q / W / W), a = Math.floor(q / W) % W, b = q % W, d = F.d(...P3(i, a, b)); cost[q] = 1 / Math.max(0.02, d + 0.12) ** 2 + (Math.hypot(a - (W - 1) / 2, b - (W - 1) / 2) * h > B ? 1e4 : 0); }
  const heap = [[0, ((W - 1) / 2) * W + (W - 1) / 2]]; dist[heap[0][1]] = 0; const push = (x) => { heap.push(x); let i = heap.length - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]; i = (i - 1) >> 1; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  let end = -1; while (heap.length) { const [, q] = pop(); if (done[q]) continue; done[q] = 1; const i = Math.floor(q / W / W), a = Math.floor(q / W) % W, b = q % W; if (i === n - 1) { end = q; break; } for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const I = i + x, a2 = a + y, b2 = b + z; if (I < 0 || I >= n || a2 < 0 || b2 < 0 || a2 >= W || b2 >= W) continue; const k = b2 + W * (a2 + W * I), d = dist[q] + cost[k] * Math.hypot(x, y, z); if (d < dist[k]) { dist[k] = d; prev[k] = q; push([d, k]); } } }
  const way = []; for (let q = end; q >= 0; q = prev[q]) way.unshift(P3(Math.floor(q / W / W), Math.floor(q / W) % W, q % W)); const path = way.filter((_, i) => i % 4 === 0).map((_, i, x) => mid([x[Math.max(0, i - 1)], x[i], x[Math.min(x.length - 1, i + 1)]])); console.log('tunnel', way.length, 'narrowest', Math.min(...way.slice(6).map((q) => F.d(...q))).toFixed(2), 'exit', path.at(-1).map((v) => v.toFixed(1)));
  const e = path.at(-1), chain = beads([...path, V.add(e, [-1, -2.4, 1]), V.add(e, [0.4, -4.8, 1.6]), V.add(e, [3.6, -4.8, 1.8]), V.add(e, [5, -7.4, 1.6]), V.add(e, [2.4, -9.2, 1.2]), V.add(e, [-1, -8.6, 1])], 0.62, 0.42);
  // mRNA: real letters at the reading site (coloured as …CCU GAG…, codons 5 and 6 of β-globin), a modelled strand on both sides
  const word = { 43: 'G', 44: 'A', 45: 'C', 46: 'C', 47: 'C', 48: 'U', 49: 'G', 50: 'A', 51: 'G', 52: 'G', 53: 'A' }, anti = { B4: { 34: 'A', 35: 'G', 36: 'G' }, D4: { 34: 'C', 35: 'U', 36: 'C' } }; const pm = (r) => at2('A4', r); const mid0 = m.filter((a) => a.r >= 43 && a.r <= 53).map((a) => ({ ...a, i: a.r }));
  const l3 = pm(43), r3 = pm(53), lf = V.unit(V.sub(pm(43), pm(46))), rt = V.unit(V.sub(pm(53), pm(50)));
  const ML = rna([V.add(l3, [-17.5, 15.5, 2]), V.add(l3, [-12.5, 14, 4]), V.add(l3, [-11.4, 8, 7]), V.add(l3, [-7.4, 1.6, 7]), V.add(l3, lf, 2.4), l3], HBB.slice(28).replaceAll('T', 'U')), MR = rna([r3, V.add(r3, rt, 2.2), V.add(r3, [7, 4, 4]), V.add(r3, [13, 5, 5]), V.add(r3, [19, 3.4, 4]), V.add(r3, [27, 6, 3])], HBB.slice(74).replaceAll('T', 'U'), { from: 1 });
  const j = (...X) => join(...X.map((x) => strandSkin(x, fine))); const c5 = V.add(l3, [-18.3, 15.6, 2]); const parts = { cap: surface((x, y, z) => Math.hypot(x - c5[0], y - c5[1], z - c5[2]) - 0.95, c5.map((v) => v - 1.4), c5.map((v) => v + 1.4), 0.12), mrna: j(back(mid0), ML.back, MR.back), 'trna-p': skin(tP.filter((a) => SUGAR.has(a.a) || !anti.B4[a.r]), { h: 0.1, k: 0.06 }), 'trna-a': skin(tA.filter((a) => SUGAR.has(a.a) || !anti.D4[a.r]), { h: 0.1, k: 0.06 }), ...Object.fromEntries([0, 1, 2].map((q) => [`chain-${q}`, skin(chain.filter((a) => tint(a.i) === q), { h: 0.09, k: 0.02 })])) };
  const col = (S1, map, X) => S1.filter((a) => !SUGAR.has(a.a) && map[a.r] === X); for (const X of 'ACGU') parts[`base-${X}`] = j(col(mid0, word, X), ML.base[X], MR.base[X], col(tP, anti.B4, X).map((a) => ({ ...a, i: a.r })), col(tA, anti.D4, X).map((a) => ({ ...a, i: a.r })));
  const eyes = [...m.filter((a) => a.r >= 42 && a.r <= 55), ...tP, ...tA, ...chain.slice(0, 22)], o = { h: 0.2, k: 0.1 }; const [Lk, Lg] = open(L, eyes, { r: 1.2, slope: 1.6, lift: -0.4 }), [Sk, Sg] = open(S, eyes, { r: 0.9, slope: 2.6, lift: -0.3 }); const rr = (X) => X.filter((a) => a.n.length === 1 || !/^[A-Z]{3}$/.test(a.n)), pp = (X) => X.filter((a) => a.n.length === 3 && /^[A-Z]{3}$/.test(a.n));
  Object.assign(parts, { 'large-rna': skin(rr(Lk), o), 'large-protein': skin(pp(Lk), o), 'small-rna': skin(rr(Sk), o), 'small-protein': skin(pp(Sk), o) }); const o2 = { h: 0.32, k: 0.16 }; Object.assign(parts, { 'front-large': skin(Lg, o2), 'front-small': skin(Sg, o2) });
  await write('cd-ribosome', parts); console.timeEnd('ribosome');
}
/** Human spliceosome just after joining two exons (6QDV): the intron hangs below as a loop */
if (on('splice')) {
  await need('6QDV.cif', '2J0S'); console.time('splice');
  let A = atoms('6QDV'); const c0 = centre(A.filter((a) => a.c === 'E')); A = turnTo(A, axes([1, 0, 0.12], [0.1, 0, 1]), c0); const at = (c, r) => centre(A.filter((a) => a.c === c && a.r === r)); const real = (S) => S.map((a) => ({ ...a, i: a.r + 20 }));
  const E = A.filter((a) => a.c === 'E'), I = A.filter((a) => a.c === 'I' && a.r <= 20), J = A.filter((a) => a.c === 'I' && a.r > 80), sn = A.filter((a) => '256'.includes(a.c)), prot = A.filter((a) => !'EI256'.includes(a.c));
  const e5 = at('E', -12), e3 = at('E', 2); console.log('exon 5′', e5.map((v) => v.toFixed(1)), '3′', e3.map((v) => v.toFixed(1)), 'I20', at('I', 20).map((v) => v.toFixed(1)), 'I83', at('I', 83).map((v) => v.toFixed(1)));
  const R5 = rna([[18.6, 4.4, 4], [17.4, 8.6, 3.5], [12.6, 11, 3], [7, 9, 3.5], V.add(e5, [1.3, 3, 1]), e5], 'ACAUUUGCUUCUGACACAACUGUGUUCACUAGCAACCUCAAACAGACACCAUGGUGCAUCUGACUCCUGAGGAGAAG'), R3 = rna([e3, V.add(e3, [-1.4, 1, 2]), [-6, 3.4, 5], [-9.6, 7.6, 5], [-8.4, 12.2, 4.5], [-5.4, 15.6, 4]], 'GCUGCUGGUGGUCUACCCUUGGACCCAGAGG', { from: 1 });
  const i20 = at('I', 20), i83 = at('I', 83), loop = rna([i20, V.add(i20, [2.6, -1.2, 1.5]), [11, -11, 4], [9.5, -15.5, 5], [5, -16, 5], [5.6, -20.4, 5], [12, -20.8, 4], [17.6, -16, 3], [18, -9.6, 2], [12, -6.6, 1], V.add(i83, [2.2, 0.2, 0]), i83], 'GUUGGUAUCAAGGUUACAAGACAGGUUUAAGGAGACCAAUAGAAACUGGGCAUGUGGAGACAGAGAAGACUC', { from: 1 });
  const j = (...X) => join(...X.map((x) => strandSkin(x, fine))); const parts = { rna: j(real(back(E)), R5.back, R3.back), intron: j(real(back(I)), real(back(J)), loop.back), ibase: j(...'ACGU'.split('').map((L) => [...real(bases(I, L)), ...real(bases(J, L)), ...loop.base[L]])) }; for (const L of 'ACGU') parts[`base-${L}`] = j(real(bases(E, L)), R5.base[L], R3.base[L]);
  parts.cap = surface((x, y, z) => Math.hypot(x - 18.7, y - 3.7, z - 4) - 0.95, [17.4, 2.4, 2.7], [20, 5, 5.3], 0.12);
  const o = { h: 0.2, k: 0.1 }, eyes = [...E, ...I, ...J, ...loop.back.filter((a) => a.y > -9)]; const [Pk, Pg] = open(prot, eyes, { r: 0.8, slope: 1.7, lift: -0.3 }), [Sk] = open(sn, eyes, { r: 0.8, slope: 1.7, lift: -0.3 }); console.log('kept', Pk.length, 'gone', Pg.length); const big = new Map(); for (const a of Pk) big.set(a.c, (big.get(a.c) ?? 0) + 1); const order = [...big].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  for (let q = 0; q < 3; q++) parts[`body-${q}`] = skin(Pk.filter((a) => order.indexOf(a.c) % 3 === q), o); parts.snrna = skin(Sk, { h: 0.13, k: 0.07 });
  await write('cd-splice', parts); console.timeEnd('splice');
}
/** Nuclear pore from 7R5K (Cα atoms, eight copies around the axis) in a sculpted double membrane; x = towards the cytoplasm */
if (on('pore')) {
  await need('7R5K.cif', '6Y0G.cif'); console.time('pore');
  const one = atoms('7R5K', { ca: true }).map((a) => ({ x: a.z - 98.3, y: a.x - 97.056, z: a.y - 97.056, c: a.c, k: '0' === a.c[0] || 'VW'.includes(a.c[0]) ? 'arm' : '14E'.includes(a.c[0]) ? 'lumen' : 'KLMNOPQRST'.includes(a.c[0]) ? 'ring' : 'inner' })); // x = pore axis; cytoplasm at +x
  const all = Array.from({ length: 8 }, (_, q) => { const t = (q * Math.PI) / 4 + 0.2, c = Math.cos(t), s = Math.sin(t); return one.map((a) => ({ ...a, y: a.y * c - a.z * s, z: a.y * s + a.z * c })); }).flat();
  const az = (37 * Math.PI) / 180, C = Math.cos(az), S = Math.sin(az), F = 900, view = (m, o = [0, 0, 0]) => { const P = new Array(m.P.length), N = new Array(m.N.length); for (let i = 0; i < m.P.length; i += 3) { let [x, y, z] = [m.P[i] + o[0], m.P[i + 1] + o[1], m.P[i + 2] + o[2]]; x -= (y * y) / 1300 + (z * z) / 5200; P[i] = x * C - z * S; P[i + 1] = y; P[i + 2] = x * S + z * C; N[i] = m.N[i] * C - m.N[i + 2] * S; N[i + 1] = m.N[i + 1]; N[i + 2] = m.N[i] * S + m.N[i + 2] * C; } return persp({ P, N, I: m.I }, F); };
  const parts = {}, half = all.filter((a) => a.z < 1.5); for (const k of ['ring', 'inner', 'arm', 'lumen']) parts[k] = view(skin(half.filter((a) => a.k === k), { h: 0.85, k: 0.42, r: 0.62 }));
  const spots = [[0, 0], [176, -120], [-168, -150], [24, -235], [-250, -40], [262, -30]]; // y, z of the pores on the wall
  const wall = (x, y, z) => { let d = Math.abs(x) - 17; for (const [a, b] of spots) { const r = Math.hypot(y - a, z - b); if (r < 61) d = r < 1 ? 60 : Math.hypot(61 - r, x) - 17; } return d; };
  parts.membrane = view(surface((x, y, z) => Math.max(Math.abs(wall(x, y, z)) - 2.5, z), [-22.4, -300, -330], [22.4, 300, 2], 1.4));
  const far = skin(all.filter((a) => a.x > -4 && a.k !== 'lumen'), { h: 1.7, k: 0.7, r: 0.8 }); parts.pores = join(...spots.slice(1).map(([y, z]) => view(far, [0, y, z])));
  // ribosomes sit on the outer membrane, large subunit down
  const Rb = atoms('6Y0G', { ca: true }), lc = centre(Rb.filter((a) => a.c[0] === 'L')), sc = centre(Rb.filter((a) => a.c[0] === 'S')), Q = turnTo(Rb, axes(V.sub(sc, lc), [0, 1, 0]), lc); const lg = skin(Q.filter((a) => a.c[0] === 'L'), { h: 0.9, k: 0.4, r: 0.55 }), sm = skin(Q.filter((a) => a.c[0] === 'S'), { h: 0.9, k: 0.4, r: 0.55 });
  const sit = [[92, -40], [-84, -58], [78, -150], [-46, -118], [118, -226], [-80, -236], [-190, -262], [214, -226], [-140, -22], [140, -14], [6, -128]]; parts['ribo-l'] = join(...sit.map(([y, z]) => view(lg, [30, y, z]))); parts['ribo-s'] = join(...sit.map(([y, z]) => view(sm, [30, y, z])));
  // floppy threads that fill the channel, and the basket on the inside
  const r = seeded(41), th = []; for (let i = 0; i < 46; i++) { const a = Math.PI + (i / 46) * Math.PI + 0.1 * r(), x0 = (r() - 0.5) * 34; let p = [x0, Math.cos(a) * 27, Math.sin(a) * 27]; const L = [[...p, 0.5]]; for (let k = 0; k < 9; k++) { const rr = Math.hypot(p[1], p[2]); p = [p[0] + 11 * (r() - 0.5), p[1] - (p[1] / rr) * 3.4 * r() + 11 * (r() - 0.5), Math.min(-1, p[2] - (p[2] / rr) * 3.4 * r() + 11 * (r() - 0.5))]; L.push([...p, 0.5]); } th.push(tube(L, 6, 5)); } parts.threads = view(join(...th));
  const bask = []; for (let i = 0; i < 5; i++) { const a = Math.PI + ((i + 0.5) / 5) * Math.PI * 0.98 + 0.02; bask.push(tube([[-28, Math.cos(a) * 50, Math.sin(a) * 50, 1.7], [-50, Math.cos(a) * 47, Math.sin(a) * 47, 1.5], [-72, Math.cos(a) * 34, Math.sin(a) * 34, 1.5], [-88, Math.cos(a) * 24, Math.sin(a) * 24, 1.6]], 10, 8)); } bask.push(tube(Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI; return [-88, Math.cos(a) * 24, Math.sin(a) * 24, 2.6]; }), 12, 3)); parts.basket = view(join(...bask));
  await write('cd-pore', parts); console.timeEnd('pore');
}
/** The finished mRNA on its way out: cap first, a tail of A's last; protein passengers are real exon junction complexes (2J0S) */
if (on('cargo')) {
  await need('2J0S'); const tail = 26, mk = rna([[-30, -5, 0], [-25, -1, 1], [-20, -4.5, 2], [-14.5, -1, 1], [-9, 1.6, 2], [-4, -1.2, 2], [1, 1.4, 2], [6, -0.8, 2], [11, 1.2, 2], [16, -0.6, 2], [21, 3, 2], [27, 1.6, 2]], (i) => (i < tail ? 'A' : HBB.slice(20).replaceAll('T', 'U')[(i * 5) % 90]));
  const j = (x) => strandSkin(x, fine), parts = { rna: j(mk.back), cap: surface((x, y, z) => Math.hypot(x - 27.3, y - 1.4, z - 2) - 0.95, [26, 0, 0.6], [28.6, 2.8, 3.4], 0.12) }; for (const L of 'ACGU') parts[`base-${L}`] = j(mk.base[L]);
  const X = atoms('2J0S'), put = [[-7.5, 1.4, 0.2, 20], [4, 0, 0, 160], [15.5, 0.5, 0.2, 250]]; for (const [k, cs] of [['a', 'A'], ['b', 'CDT']]) parts[`load-${k}`] = join(...put.map(([x, y, z, a]) => skin(spin(X.filter((q) => cs.includes(q.c)), [20, a, a / 3], [x, y, z - 1], centre(X)), { h: 0.13, k: 0.08 })));
  await write('cd-cargo', parts);
}
/** β-globin (1A3N, chain B) folding: helices first, then the closed shape with its heme, then four chains together */
if (on('folding')) {
  await need('1A3N'); const G = atoms('1A3N', { het: ['HEM'] }), ca = atoms('1A3N', { chains: 'B', ca: true }); const parts = {}; const bd = { h: 0.085, k: 0.02 };
  const put = (k, L) => { for (let q = 0; q < 3; q++) parts[`${k}-${q}`] = skin(L.filter((a) => tint(a.i) === q), bd); };
  // helices A–H of β-globin (residue numbers), laid out along a loose curve
  const H = [[4, 18], [19, 34], [36, 42], [50, 56], [57, 77], [85, 94], [99, 118], [123, 143]], ang = [-38, 34, -30, 58, -22, 40, -44, 22]; const seq = new Map(); let cur = [0, 0, 0], last = 3;
  H.forEach(([a, b], k) => {
    const X = ca.filter((q) => q.r >= a && q.r <= b), t = (ang[k] * Math.PI) / 180, dir = [Math.cos(t), Math.sin(t), 0.25 * Math.sin(k * 2)], M = axes(V.sub(centre(X.slice(-4)), centre(X.slice(0, 4))), [0.3, 1, 0.2]); const back0 = axes([Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0]);
    const n = a - last - 1, bend = ((k % 2 ? 1 : -1) * Math.PI) / 5; const start = k ? V.add(cur, V.unit([Math.cos(t + bend), Math.sin(t + bend), 0.1]), 0.36 * (n + 1)) : [0, 0, 0];
    const Y = turnTo(turnTo(X, M, pos(X[0])), back0); for (let q = 1; q <= n; q++) { const w = Math.sin((q / (n + 1)) * Math.PI) * 0.09 * n; const p = V.mix(cur, start, q / (n + 1)); seq.set(last + q, [p[0], p[1] + (k % 2 ? -w : w), p[2] + 0.3 * w]); }
    for (const q of Y) seq.set(q.r, V.add(start, pos(q))); cur = seq.get(b); last = b; void dir;
  });
  for (let q = 1; q <= 3; q++) { seq.set(4 - q, V.add(seq.get(4), [-0.3 * q, 0.22 * q, 0])); seq.set(143 + q, V.add(seq.get(143), [0.32 * q, -0.16 * q, 0])); } console.log('chain spans', cur.map((v) => v.toFixed(1)));
  put('half', [...seq].map(([r, q]) => ({ x: q[0], y: q[1], z: q[2], i: r, R: 0.27 })));
  const T0 = turnTo(G, axes([1, 0, 0], [0, 1, 0]), centre(G)); const face = rotM(0, 0, 0); const T = turnTo(T0, face), one = T.filter((a) => (a.c === 'B')), c1 = centre(one), hem = one.filter((a) => a.n === 'HEM'), look = V.unit(V.sub(centre(hem), c1)); // the lone chain is turned so its heme faces us
  const M1 = (() => { const z = V.unit([look[0] * 0.2 + look[0], look[1], look[2]]), x = V.unit(V.cross([0, 1, 0.1], z)); return [x, V.cross(z, x), z]; })(), lone = turnTo(one, M1, c1); const s = { h: 0.09, k: 0.06 };
  parts['one-body'] = skin(lone.filter((a) => a.n !== 'HEM'), s); parts['one-heme'] = skin(lone.filter((a) => a.n === 'HEM'), s);
  const four = T; for (const c of 'ABCD') parts[`four-${c}`] = skin(four.filter((a) => a.c === c && a.n !== 'HEM'), s); parts['four-heme'] = skin(four.filter((a) => a.n === 'HEM'), s);
  await write('cd-folding', parts);
}
/** Things that fill the cell: chromatin far away, a whole ribosome, transfer RNA with its amino acid, loose letters */
if (on('back')) {
  await need('1KX5', '1EHZ', '6Y0G.cif'); console.time('back'); const r = seeded(77), N0 = atoms('1KX5'), nd = N0.filter((a) => 'IJ'.includes(a.c)), nh = N0.filter((a) => !'IJ'.includes(a.c)); const c0 = centre(nd);
  // superhelix axis = direction in which the DNA coil is thinnest
  const P = nd.filter((a) => a.a === 'P').map(pos); let best = [9e9]; for (let i = 0; i < 400; i++) { const y = 1 - (i + 0.5) / 400, q = Math.sqrt(1 - y * y), t = i * 2.4, v = [q * Math.cos(t), y, q * Math.sin(t)]; const e = P.reduce((s1, p) => s1 + V.dot(V.sub(p, c0), v) ** 2, 0); if (e < best[0]) best = [e, v]; } const ax = best[1], e1 = P.reduce((m, p) => (V.len(V.sub(p, c0)) > V.len(m) ? V.sub(p, c0) : m), [0, 0, 0]);
  const M = axes(e1, V.cross(ax, e1)), D0 = turnTo(nd, M, c0), H0 = turnTo(nh, M, c0).filter((a) => Math.hypot(a.x, a.y, a.z) < 5.6); const o = { h: 0.34, k: 0.16 }; const ends = [D0.filter((a) => a.c === 'I').sort((a, b) => a.r - b.r)]; const E = ends[0], first = centre(E.slice(0, 40)), last = centre(E.slice(-40)); console.log('nucleosome', D0.length, H0.length, first.map((v) => v.toFixed(1)), last.map((v) => v.toFixed(1)));
  const dm = skin(D0, o), hm = skin(H0, o); const { place } = await import('./sculpt.mjs'); const ds = [], hs = [], ls = []; const F = 160;
  const fibre = (p, d, n, z) => { let prev = null; for (let i = 0; i < n; i++) { const rot = [r() * 70 - 35, r() * 80 - 40, r() * 360], q = [p[0], p[1], z + 8 * Math.sin(i * 1.3)]; ds.push(persp(place(dm, q, rot), F)); hs.push(persp(place(hm, q, rot), F)); const w = (v) => { const m = place({ P: [...v], N: [0, 0, 1], I: [] }, q, rot); return m.P; }; const a = w(first), b = w(last), out = (e) => V.unit(V.sub(e, q)); if (prev) ls.push(persp(strandSkin(((k) => [...k.a, ...k.b, ...Object.values(k.base).flat()])(dna([prev[0], V.add(prev[0], prev[1], 4), V.add(V.mix(prev[0], a, 0.5), [0, 0, 3]), V.add(a, out(a), 4), a], HBB)), { h: 0.34, k: 0.16 }, 60), F)); prev = [b, out(b)]; d += (r() - 0.5) * 0.9; p = [p[0] + Math.cos(d) * 16.5, p[1] + Math.sin(d) * 16.5]; } };
  fibre([-60, 78], -0.5, 9, -30); fibre([-66, 26], -0.9, 8, -52); fibre([-58, -34], -0.2, 9, -34); fibre([-20, 60], -1.2, 7, -70); fibre([-70, -78], 0.25, 9, -58);
  await write('cd-chromatin', { dna: join(...ds), histone: join(...hs), link: join(...ls) });
  // the whole ribosome, turned like the opened one
  let A = atoms('6Y0G'); const by = (c) => A.filter((a) => a.c === c), at = (c, q) => centre(by(c).filter((a) => a.r === q)), L0 = centre(A.filter((a) => a.c[0] === 'L')), S0 = centre(A.filter((a) => a.c[0] === 'S')), exit0 = mid(['LX', 'LY', 'Lh'].map((c) => centre(by(c))));
  A = turnTo(turnTo(A, axes(V.sub(at('A4', 51), at('A4', 45)), V.add(V.unit(V.sub(S0, L0)), V.unit(V.sub(at('C4', 24), exit0)), 0.25)), at('A4', 48)), rotM(0, 0, 16)); const w = { h: 0.3, k: 0.15 }, isR = (a) => a.n.length === 1; const g = (c, f) => A.filter((a) => a.c[0] === c && isR(a) === f);
  await write('cd-whole', { 'large-rna': skin(g('L', true), w), 'large-protein': skin(g('L', false), w), 'small-rna': skin(g('S', true), w), 'small-protein': skin(g('S', false), w) });
  // tRNA with an amino acid on its end; the four letters that wait near the polymerase
  const T = atoms('1EHZ'), cT = centre(T), x1 = V.sub(centre(T.filter((a) => a.r === 76)), centre(T.filter((a) => a.r === 35))), t2 = turnTo(T, axes([1, 0, 0], [0, 1, 0]), cT); void x1; const M2 = axes(V.sub(centre(T.filter((a) => a.r === 56)), centre(T.filter((a) => a.r === 76))), V.sub(centre(T.filter((a) => a.r === 76)), centre(T.filter((a) => a.r === 35)))); const t3 = turnTo(T, [M2[0].map((v) => -v), M2[1], M2[2].map((v) => -v)], cT); void t2; const cca = centre(t3.filter((a) => a.r === 76)), up = V.unit(V.sub(cca, centre(t3.filter((a) => a.r === 73))));
  const an = t3.filter((a) => a.r >= 34 && a.r <= 36 && !SUGAR.has(a.a)); await write('cd-bits', { trna: skin(t3.filter((a) => !an.includes(a)), { h: 0.1, k: 0.06 }), ...Object.fromEntries([34, 35, 36].map((q) => [`anti-${q}`, skin(an.filter((a) => a.r === q), fine)])), amino: skin([0].map(() => { const q = V.add(cca, up, 0.75); return { x: q[0], y: q[1], z: q[2], R: 0.55 }; }), { h: 0.09, k: 0.02 }), ...Object.assign({}, ...'ACGU'.split('').map((L) => { const k = rna([[0, 0, 0], [2.5, 0, 0]], L, { rise: 1, turnBy: 0, wob: 0 }); return { [`nt-${L}`]: skin(k.back.filter((a) => a.i === 0), { h: 0.05, k: 0.035 }), [`ntb-${L}`]: skin(k.base[L].filter((a) => a.i === 0), { h: 0.05, k: 0.035 }) }; })) });
  console.timeEnd('back');
}
