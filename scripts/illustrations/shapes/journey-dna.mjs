// Chromatin, one nucleosome with its linker, the double helix and one base pair, from atomic coordinates.
//   node scripts/illustrations/shapes/journey-dna.mjs  → shapes/journey-fibre.glb (1 unit = 1 nm), journey-dna.glb and journey-pair.glb (1 unit = 1 Å)
// Coordinates: nucleosome RCSB PDB 1KX5; DNA between nucleosomes built with the nucleotides of 1BNA on a standard B-DNA helix
// (3.36 Å and 34.6° a step). Its sequence is the human genome around rs671 in ALDH2 (GRCh38 chr12:111,803,962, Ensembl).
import { readFileSync } from 'node:fs';
import { surface, write } from './sculpt.mjs';
import { Mesh, TAU, add, blob, cross, ico, lerp, pipe, rng, spline, unit } from './journey-kit.mjs';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), D2R = Math.PI / 180;
const turnBy = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v), x = cross(k, v); return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d * (1 - c)); };
const RAD = { C: 1.7, N: 1.55, O: 1.52, P: 1.8, S: 1.8 };
const pdb = (id) => readFileSync(`research/evidence/pdb/${id}.pdb`, 'utf8').split('\n').filter((l) => l.startsWith('ATOM')).map((l) => ({ n: l.slice(12, 16).trim(), res: l.slice(17, 20).trim(), ch: l[21], i: +l.slice(22, 26), p: [+l.slice(30, 38), +l.slice(38, 46), +l.slice(46, 54)], e: l.slice(76, 78).trim() || l.slice(12, 16).trim()[0] })).filter((a) => a.e !== 'H');
/** smooth molecular surface of a set of atoms */
const skin = (atoms, step, grow = 1, B = 2.2) => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const a of atoms) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.p[k] - 5); hi[k] = Math.max(hi[k], a.p[k] + 5); }
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 2), G = new Float32Array(n[0] * n[1] * n[2]);
  for (const a of atoms) { const r = (RAD[a.e] ?? 1.7) * grow, R = r * 2.05, c = a.p.map((v, k) => (v - lo[k]) / step), q = R / step; for (let z = Math.max(0, Math.ceil(c[2] - q)); z <= Math.min(n[2] - 1, c[2] + q); z++) for (let y = Math.max(0, Math.ceil(c[1] - q)); y <= Math.min(n[1] - 1, c[1] + q); y++) for (let x = Math.max(0, Math.ceil(c[0] - q)); x <= Math.min(n[0] - 1, c[0] + q); x++) { const d = ((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) * step * step; G[x + n[0] * (y + n[1] * z)] += Math.exp(-B * (d / (r * r) - 1)); } }
  const f = (x, y, z) => { const X = (x - lo[0]) / step, Y = (y - lo[1]) / step, Z = (z - lo[2]) / step, i = Math.floor(X + 1e-4), j = Math.floor(Y + 1e-4), k = Math.floor(Z + 1e-4), u = X - i, v = Y - j, w = Z - k; const g = (a, b, c) => (a < 0 || b < 0 || c < 0 || a >= n[0] || b >= n[1] || c >= n[2] ? 0 : G[a + n[0] * (b + n[1] * c)]); const m = (a, b, t) => a + (b - a) * t; return m(m(m(g(i, j, k), g(i + 1, j, k), u), m(g(i, j + 1, k), g(i + 1, j + 1, k), u), v), m(m(g(i, j, k + 1), g(i + 1, j, k + 1), u), m(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), u), v), w); };
  return surface((x, y, z) => -Math.log(f(x, y, z) + 1e-4), lo, lo.map((v, k) => v + (n[k] - 1) * step), step);
};
// ───── base pairs of 1BNA in the standard frame: x to the major groove, y along the pair, z along strand 1
const bna = pdb('1BNA'), COMP = { A: 'T', T: 'A', G: 'C', C: 'G' }, BACK = new Set(['P', 'OP1', 'OP2', 'O1P', 'O2P', "O5'", "C5'", "C4'", "O4'", "C3'", "O3'", "C2'", "C1'"]);
const bpFrame = (a, b, up) => { const at = (r, n) => r.find((x) => x.n === n).p, y = unit(sub(at(a, "C1'"), at(b, "C1'"))); const pur = a.some((x) => x.n === 'N9') ? a : b; let z = unit(cross(sub(at(pur, 'C2'), at(pur, 'C4')), sub(at(pur, 'C6'), at(pur, 'C4')))); if (dot(z, up) < 0) z = z.map((v) => -v); z = unit(sub(z, y.map((v) => v * dot(z, y)))); const x = cross(y, z), mid = lerp(at(a, "C1'"), at(b, "C1'"), 0.5); return { x, y, z, o: add(mid, x, 2.48) }; };
const TPL = {}; for (const [L, i] of [['A', 6], ['T', 7], ['G', 10], ['C', 9]]) { const a = bna.filter((q) => q.ch === 'A' && q.i === i), b = bna.filter((q) => q.ch === 'B' && q.i === 25 - i); const c = (k) => { const s = bna.filter((q) => q.ch === 'A' && q.i === k && !BACK.has(q.n)); return s.reduce((o, q) => add(o, q.p, 1 / s.length), [0, 0, 0]); }; const F = bpFrame(a, b, sub(c(i + 1), c(i - 1))); const loc = (r, s) => r.map((q) => { const d = sub(q.p, F.o); return { n: q.n, e: q.e, s, base: !BACK.has(q.n), p: [dot(d, F.x), dot(d, F.y), dot(d, F.z)] }; }); TPL[L] = [...loc(a, 1), ...loc(b, 2)]; }
for (const L in TPL) { const m = TPL[L].find((q) => q.n === "C1'" && q.s === 1).p, o6 = TPL[L].find((q) => ['O6', 'N6'].includes(q.n)).p; if (m[1] < 4.5 || o6[0] < 0) throw new Error('frame of ' + L); }
const RISE = 3.36, TWIST = 34.6 * D2R;
const SEQ = 'CAACTGCTATGATGTGTTTGGAGCCCAGTCACCCTTTGGTGGCTACAAGATGTCGGGGAGTGGCCGGGAGTTGGGCGAGTACGGGCTGCAGGCATACACTGAAGTGAAAACTGTGAGTGTGGGACCTGCTGGGGGCTCAGGGCCTGTTGGGGCTTGAGGGTCTGCTGGTGGCTCGGAGCCTGCTGGGGGATTGGGGTCTGT', HIT = 100; // chr12:111,803,862–111,804,062, the letter is number 100 (from 0)
const put = (L, f) => TPL[L].map((q) => ({ ...q, L: q.s === 1 ? L : COMP[L], p: add(add(add(f.o, f.x, q.p[0]), f.y, q.p[1]), f.z, q.p[2]) }));
// ───── nucleosome 1KX5: disc axis tilted from the viewer, both ends of its DNA to the right
const kx = pdb('1KX5'), ctr = kx.reduce((o, a) => add(o, a.p, 1 / kx.length), [0, 0, 0]);
const dna = kx.filter((a) => 'IJ'.includes(a.ch)), P = dna.filter((a) => a.n === 'P');
let ax = [0, 0, 1]; { const M3 = [0, 1, 2].map((i) => [0, 1, 2].map((j) => P.reduce((s, a) => s + (a.p[i] - ctr[i]) * (a.p[j] - ctr[j]), 0))); const tr = M3[0][0] + M3[1][1] + M3[2][2]; for (let k = 0; k < 200; k++) ax = unit([0, 1, 2].map((i) => tr * ax[i] - dot(M3[i], ax))); }
const dyad = unit((() => { const a = kx.find((q) => q.ch === 'I' && q.i === 0 && q.n === "C1'").p, b = kx.find((q) => q.ch === 'J' && q.i === 0 && q.n === "C1'").p; const d = sub(lerp(a, b, 0.5), ctr); return sub(d, ax.map((v) => v * dot(d, ax))); })());
const NC = [-34, 14, -8]; // where the nucleosome sits in the picture
const base = [dyad, cross(ax, dyad), ax]; const tilt = (v) => turnBy(turnBy(turnBy(v, [0, 0, 1], -6 * D2R), [0, 1, 0], -33 * D2R), [1, 0, 0], 24 * D2R);
const seat = (p) => { const d = sub(p, ctr); return add(NC, tilt([dot(d, base[0]), dot(d, base[1]), dot(d, base[2])])); };
const nuc = kx.map((a) => ({ ...a, p: seat(a.p) })); const part = {}; const M = (k) => (part[k] ??= new Mesh());
const NAME = { A: 'h3', E: 'h3', B: 'h4', F: 'h4', C: 'h2a', G: 'h2a', D: 'h2b', H: 'h2b', I: 'strand-1', J: 'strand-2' }, low = new Map();
for (const ch of 'ABCDEFGHIJ') { const at = nuc.filter((a) => a.ch === ch); M(NAME[ch]).add(skin(at, 1.0, 1.05)); low.set(ch, skin(at, 1.9, 1.15)); }
// ───── linker DNA: leaves one end of the nucleosome, passes the letter we are looking for, and goes on to the next one
const pairC = (i) => { const a = nuc.filter((q) => q.ch === 'I' && q.i === i), b = nuc.filter((q) => q.ch === 'J' && q.i === -i); return { a, b }; };
const endFrame = (i, s) => { const c = (k) => { const { a, b } = pairC(k); return lerp(a.find((q) => q.n === "C1'").p, b.find((q) => q.n === "C1'").p, 0.5); }; const { a, b } = pairC(i); return bpFrame(a, b, sub(c(i), c(i - s * 6)).map((v) => v * s)); };
const track = (pts, F0, dir, n0, letters, twist0 = 0) => { // frames every RISE along a curve, starting from frame F0
  const S = spline(pts, 40), L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + len(sub(S[i], S[i - 1]))); const out = []; let x = F0.x, z = null; for (let k = 1; k * RISE < L.at(-1) - 1; k++) { const d = k * RISE, j = L.findIndex((l) => l > d), u = (d - L[j - 1]) / (L[j] - L[j - 1]), o = lerp(S[j - 1], S[j], u), t = unit(sub(S[Math.min(S.length - 1, j + 3)], S[Math.max(0, j - 4)])); z = t; x = unit(sub(x, z.map((v) => v * dot(x, z)))); x = turnBy(x, z, TWIST + twist0); const Z = z.map((v) => v * dir), y = cross(Z, x); out.push({ o, x, y, z: Z, k, L: letters[n0 + dir * k] }); } return out; };
const E1 = endFrame(73, 1), E0 = endFrame(-73, -1), T1 = E1.z, T0 = E0.z.map((v) => -v);
const TARGET = [58, -16, 34], along = unit([0.5, -0.86, 0.12]); // the helix runs down to the right, nearly in the plane of the picture
const pts1 = [E1.o, add(E1.o, T1, 18), add(TARGET, along, -62), add(TARGET, along, -30), TARGET, add(TARGET, along, 32), add(add(TARGET, along, 74), [1, 0, -0.6], 16), add(add(TARGET, along, 110), [1, 0, -1], 48)];
let run = track(pts1, E1, 1, 0, SEQ); const near = run.reduce((b, f) => (len(sub(f.o, TARGET)) < len(sub(b.o, TARGET)) ? f : b));
{ // spread a small extra twist over the linker so that the pair at the target lies flat across the picture
  const f = near, want = unit(cross([0, 0, 1], f.z)), a = Math.atan2(dot(cross(f.y, want), f.z), dot(f.y, want)), alt = a > 0 ? a - Math.PI : a + Math.PI; const e = Math.abs(a) < Math.abs(alt) ? a : alt; run = track(pts1, E1, 1, HIT - near.k, SEQ, e / near.k); console.log('extra twist per step', ((e / near.k) / D2R).toFixed(2)); }
const hit = run[near.k - 1]; const C3 = (v) => v.map((q) => +q.toFixed(2)).join(' ');
console.log('letter', hit.L, 'at', C3(hit.o), '| pair direction', C3(hit.y), '| helix', C3(hit.z), '| nucleosome', C3(NC));
const pts0 = [E0.o, add(E0.o, T0, 20), add(add(E0.o, T0, 46), [0.2, 1, -0.3], 14), add(add(E0.o, T0, 66), [0.3, 1, -0.5], 52), add(add(E0.o, T0, 70), [0.5, 1, -0.6], 104)];
const run0 = track(pts0, E0, -1, 60, SEQ); let gap = 0, gn = 0; for (let i = 1; i < run.length; i++) { const a = put(run[i - 1].L, run[i - 1]).find((q) => q.s === 1 && q.n === "O3'").p, b = put(run[i].L, run[i]).find((q) => q.s === 1 && q.n === 'P')?.p; if (b) { gap += len(sub(a, b)); gn++; } } console.log("mean O3'–P distance", (gap / gn).toFixed(2), 'Å');
const linker = [...run, ...run0].flatMap((f) => put(f.L, f)); for (const s of [1, 2]) M(`strand-${s}`).add(skin(linker.filter((a) => a.s === s), 1.0, 1.05));
// more nucleosomes around it
const others = [[[166, 34, -46], [20, 50, 70]], [[-168, -58, -70], [70, 10, 20]], [[148, -112, -20], [-50, 30, 10]], [[-150, 84, -96], [10, -60, 40]], [[-52, -118, -84], [60, 60, 0]], [[36, 124, -92], [-30, 20, 90]], [[-18, 30, -190], [40, 80, 10]], [[88, -40, -170], [80, 20, 40]], [[-110, 10, -210], [20, 20, 60]], [[190, 120, -130], [0, 60, 30]]];
others.forEach(([c, [a, b, g]]) => { for (const [ch, m] of low) { const R = (v) => turnBy(turnBy(turnBy(v, [1, 0, 0], a * D2R), [0, 1, 0], b * D2R), [0, 0, 1], g * D2R); const o = { P: [], N: [], I: m.I }; for (let i = 0; i < m.P.length; i += 3) { o.P.push(...add(c, R(sub([m.P[i], m.P[i + 1], m.P[i + 2]], NC)))); o.N.push(...R([m.N[i], m.N[i + 1], m.N[i + 2]])); } M(`far-${NAME[ch]}`).add(o); } });
{ const c = others.map((o) => o[0]); for (const [i, j, b] of [[0, 2, [40, 10, 20]], [1, 4, [0, -50, 10]], [3, 5, [0, 40, -20]], [4, 7, [10, -30, -10]], [6, 8, [0, 30, 0]], [5, 9, [10, 30, 10]], [1, 3, [-50, 0, 0]], [6, 5, [20, 20, 20]]]) { const p = c[i], q = c[j], m = add(lerp(p, q, 0.5), b), S = spline([p, m, q], 60), T = [...S.keys()]; for (const s of [0, 2.35]) pipe(M(s ? 'far-strand-2' : 'far-strand-1'), T.map((k) => { const t = unit(sub(S[Math.min(S.length - 1, k + 1)], S[Math.max(0, k - 1)])), u = unit(cross(t, [0.1, 0.2, 1])), v = cross(t, u), g = k * 0.19 * (len(sub(p, q)) / 130) * 1.6 + s; return [...add(add(S[k], u, 8.2 * Math.cos(g)), v, 8.2 * Math.sin(g)), 3.4]; }), 8); } }
// ───── helix close-up: every atom of the linker near the letter
const I3 = ico(3), close = run.filter((f) => Math.abs(f.k - near.k) <= 16);
for (const f of close) for (const a of put(f.L, f)) { const main = f.k === near.k; const k = a.base ? `${main ? 'pick' : 'base'}-${a.L}` : `chain-${a.s}`; blob(M(k), I3, a.p, Array(3).fill(RAD[a.e] * (a.base ? 0.93 : 0.9))); }
await write('journey-dna', part);
// ───── one base pair seen from above, the rest of the staircase below it
{
  const Q = {}, K = (k) => (Q[k] ??= new Mesh()), I4 = ico(4), I2 = ico(2);
  const bond = (a, b) => len(sub(a.p, b.p)) < (a.e === 'P' || b.e === 'P' ? 1.9 : 1.75);
  const pair = (L, step, main) => { const t = -step * TWIST, x = [-Math.sin(t), Math.cos(t), 0], f = { o: [0, 0, -step * RISE], x, y: cross([0, 0, 1], x), z: [0, 0, 1] }; const A = put(L, f); const el = (a) => (main ? (a.e === 'C' ? (a.base ? `c-${a.L}` : `sugar-${a.s}`) : a.e.toLowerCase()) : a.base ? `back-${a.L}` : `back-chain-${a.s}`);
    for (const a of A) blob(K(el(a)), main ? I4 : I2, a.p, Array(3).fill(main ? { C: 0.5, N: 0.52, O: 0.52, P: 0.66 }[a.e] : a.e === 'P' ? 0.8 : 0.52));
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (A[i].s === A[j].s && bond(A[i], A[j])) { const m = lerp(A[i].p, A[j].p, 0.5), r = main ? 0.19 : 0.26; pipe(K(el(A[i])), [[...A[i].p, r], [...m, r]], main ? 18 : 8, null, false); pipe(K(el(A[j])), [[...m, r], [...A[j].p, r]], main ? 18 : 8, null, false); }
    return A; };
  for (const [L, name] of [['G', ''], ['A', 'alt-']]) { const save = { ...Q }; for (const k in Q) delete Q[k]; const A = pair(L, 0, true), g = (s, n) => A.find((a) => a.s === s && a.n === n); const links = L === 'G' ? [[g(2, 'N4'), g(1, 'O6')], [g(1, 'N1'), g(2, 'N3')], [g(1, 'N2'), g(2, 'O2')]] : [[g(1, 'N6'), g(2, 'O4')], [g(2, 'N3'), g(1, 'N1')]]; for (const [d, a] of links) { const u = unit(sub(a.p, d.p)), h = add(d.p, u, 1.01); blob(K('h'), I4, h, [0.3, 0.3, 0.3]); pipe(K('h'), [[...d.p, 0.14], [...h, 0.14]], 14, null, false); const l = len(sub(a.p, h)); for (let i = 0; i < 5; i++) blob(K('hbond'), I2, add(h, u, 0.42 + ((l - 0.95) * i) / 4), [0.1, 0.1, 0.1]); } console.log(L, 'hydrogen bonds', links.map(([d, a]) => len(sub(d.p, a.p)).toFixed(2)).join(' '), '| N9/N1', C3(g(1, 'N9').p), C3(g(2, 'N1').p), '| ring', C3(g(1, 'C6').p), C3(g(2, 'C4').p)); const mine = { ...Q }; for (const k in Q) delete Q[k]; Object.assign(Q, save); for (const k in mine) Q[name + k] = mine[k]; }
  for (let i = 1; i <= 11; i++) pair(SEQ[HIT - i], i, false);
  await write('journey-pair', Q);
}
// ───── chromatin: many nucleosomes in a loose tangle (1 unit = 1 nm)
{
  const R = rng(63), F = {}, K = (k) => (F[k] ??= new Mesh()), I1 = ico(1), pts = [[-3.4, 1.4, -0.8]]; let miss = 0; while (miss < 5000) { const p = [R.u(-315, 315), R.u(-182, 182), R.u(-95, 6) + 16 * Math.sin(pts.length)]; if (p[2] > 0 && Math.hypot(p[0], p[1]) < 26) { miss++; continue; } let ok = true; for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 < 15.5 ** 2) { ok = false; break; } } ok ? (pts.push(p), (miss = 0)) : miss++; }
  const left = new Set(pts.keys()), chains = []; let cur = 0; while (left.size) { if (!left.has(cur)) cur = left.values().next().value; const c = [cur]; left.delete(cur); for (;;) { let b = 30, w = -1; for (const j of left) { const d = len(sub(pts[j], pts[cur])); if (d < b) { b = d; w = j; } } if (w < 0) break; left.delete(w); c.push(w); cur = w; } chains.push(c); }
  chains.forEach((c, ci) => c.forEach((i, k) => { const p = pts[i], a = i === 0 ? unit(tilt([0, 0, 1])) : R.dir(), u = unit(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(a, u); blob(K('beads'), I1, p, [3.3, 3.3, 2.7], u, v, 2.4); const ph = R.r() * TAU; const path = Array.from({ length: 27 }, (_, t) => { const g = ph + (t / 26) * 1.65 * TAU, h = (t / 26 - 0.5) * 2.9; return [...add(add(add(p, u, 4.25 * Math.cos(g)), v, 4.25 * Math.sin(g)), a, h), 1.0]; }); pipe(K(ci & 1 ? 'thread-2' : 'thread-1'), path, 6); if (k < c.length - 1) { const q = pts[c[k + 1]], s = path.at(-1).slice(0, 3), t = unit(sub(path.at(-1), path.at(-2))), e = add(q, unit(sub(q, s)), -4.2); pipe(K(ci & 1 ? 'thread-2' : 'thread-1'), spline([[...s], add(s, t, 3.4), lerp(add(s, t, 5), e, 0.6), e], 5).map((w) => [...w, 1.0]), 6); } }));
  console.log(pts.length, 'nucleosomes in', chains.length, 'threads'); await write('journey-fibre', F);
}
