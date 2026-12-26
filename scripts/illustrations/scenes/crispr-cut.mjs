// The molecules of the 3D scene crispr-cut → public/models/crispr-cut.glb
//   node scripts/illustrations/scenes/crispr-cut.mjs
// Units: nanometres. DNA runs from the entrance mark (PAM, left) to the right; Cas9 sits round the origin. Atoms: RCSB PDB (CC0).
// Every step of the opening is a real structure, laid over 7Z4J by the half of Cas9 that hardly moves:
//   4ZT0 (Cas9 + guide RNA)  7S36 (DNA still closed)  7S38, 7Z4C, 7Z4E, 7Z4K, 7Z4G, 7Z4H (3 to 14 letters paired)  7Z4L (18, waiting)
//   7Z4J (18, both blades in place)  6O0Y (the DNA behind the opened stretch)  5F9R (the strand that is pushed aside)
// 7QQX (wrong site), 4UN3 (arginines on the two G), 1JEY + 7LSY (Ku and ligase on broken ends), 1KX5 (nucleosome), 4MQJ (fetal haemoglobin).
import { atoms, blob } from '../shapes/molsurf.mjs';
import { apply, carry, fit, mean, rigid, tail, unit } from '../shapes/onco-kit.mjs';
import { directions, fbm, noise, seeded, smax, smin, surface } from '../shapes/sculpt.mjs';
import { balls, lighten, near, pack, paint } from './scene-kit.mjs';
const t0 = Date.now(), log = (s) => console.log(`— ${s}`, ((Date.now() - t0) / 1000).toFixed(1), 's'), out = {}, r2 = (p) => p.map((v) => +v.toFixed(3));
const v = (p) => [p.x, p.y, p.z], add = (a, b, k = 1) => a.map((q, i) => q + b[i] * k), sub = (a, b) => add(a, b, -1), lerp = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const from0 = (A, c) => A.map((p) => ({ ...p, x: p.x - c[0], y: p.y - c[1], z: p.z - c[2] })), inn = (r, R) => R.some(([a, b]) => r >= a && r <= b);
/** rotation matrix (rows) → quaternion [x, y, z, w] */
const quat = (R) => { const [[a, b, c], [d, e, f], [g, h, i]] = R, t = a + e + i; if (t > 0) { const s = 2 * Math.sqrt(t + 1); return r2([(h - f) / s, (c - g) / s, (d - b) / s, s / 4]); } if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); return r2([s / 4, (b + d) / s, (c + g) / s, (h - f) / s]); } if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); return r2([(b + d) / s, s / 4, (f + h) / s, (c - g) / s]); } const s = 2 * Math.sqrt(1 + i - a - e); return r2([(c + g) / s, (f + h) / s, s / 4, (d - b) / s]); };

/* ── the structures, all in one frame ── */
// how many letters are paired → [entry, Cas9, guide RNA, target strand and its number for letter 0, other strand and the same, stretch of closed DNA behind the opening]
const SET = {
  '-1': ['4ZT0', 'A', 'B'], 0: ['7S36', 'P', 'R', 'T', 10, 'N', 21, 3, 12], 3: ['7S38', 'P', 'R', 'T', 10, 'N', 21, 6, 16], 6: ['7Z4C', 'B', 'A', 'C', 0, 'D', 0, 9, 19], 8: ['7Z4E', 'B', 'A', 'C', 0, 'D', 0, 11, 19], 10: ['7Z4K', 'B', 'A', 'C', 0, 'D', 0, 12, 19],
  12: ['7Z4G', 'B', 'A', 'C', 0, 'D', 0, 14, 21], 14: ['7Z4H', 'B', 'A', 'C', 0, 'D', 0, 15, 21], 18: ['7Z4L', 'B', 'A', 'C', 0, 'D', 0], 20: ['7Z4J', 'B', 'A', 'cC', 0, 'D', 0], end: ['6O0Y', 'A', 'B', 'cC', 10, 'D', 31, 22, 26], side: ['5F9R', 'B', 'A', 'C', 10, 'D', 21], off: ['7QQX', 'B', 'A', 'C', 0, 'D', 0], pam: ['4UN3', 'B', 'A'],
};
const DOM = { rec1: [[60, 179], [308, 496]], rec2: [[180, 307]], rec3: [[497, 717]], hnh: [[776, 907]], ruvc: [[1, 59], [718, 775], [908, 1098]], pi: [[1099, 1400]] }, still = [[1, 59], [718, 765], [925, 1010], [1035, 1050], [1057, 1364]];
const CA = (A, c) => new Map(A.filter((p) => p.c === c && p.a === 'CA' && p.r < 1400).map((p) => [p.r, v(p)])), RAW = {}; for (const [k, [id]] of Object.entries(SET)) RAW[k] = atoms(id, { het: ['2YR', 'GTP', 'MSE'] });
const ref = CA(RAW[20], 'B'), onRef = (k) => { const m = CA(RAW[k], SET[k][1]); let S = [...m.keys()].filter((r) => ref.has(r) && inn(r, still)), T; for (let i = 0; i < 8; i++) { T = rigid(S.map((r) => m.get(r)), S.map((r) => ref.get(r))); S = S.filter((r) => len(sub(apply(T, m.get(r)), ref.get(r))) < Math.max(0.2, 2.2 * T.rms)); } return T; };
for (const k of Object.keys(SET)) RAW[k] = carry(RAW[k], onRef(k));
// world: x runs along the DNA that holds the entrance mark, the reader looks into the groove
const PUR = new Set(['A', 'G', 'DA', 'DG', 'GTP']), nt = (k, c, r) => { const M = RAW[k].filter((p) => c.includes(p.c) && p.r === r); if (!M.length) return null; const g = (n) => M.find((p) => p.a === n), p = g('P') ?? g("O5'") ?? g("C5'"), t = PUR.has(M[0].m) ? g('N1') : g('N3'); return p && t && { p: v(p), tip: v(t) }; };
const ts = (k, i) => SET[k][3] && nt(k, SET[k][3], i + SET[k][4]), ns = (k, i) => SET[k][5] && nt(k, SET[k][5], -i + SET[k][6]), rna = (k, i) => nt(k, SET[k][2], i);
{
  const mid = [-8, -7, -6, -5, -4, -3, -2].map((i) => lerp(ts(20, i).tip, ns(20, i).tip, 0.5)), X = unit(sub(mid.at(-1), mid[0])), a = (Number(process.env.TURN ?? 205) * Math.PI) / 180, e = unit(cross(X, [0, 0, 1])), f = cross(X, e), Z = add(e.map((q) => q * Math.cos(a)), f, Math.sin(a)), Y = cross(Z, X), c = mean(RAW[20].filter((p) => p.c === 'B'));
  for (const k of Object.keys(SET)) RAW[k] = carry(RAW[k], { R: [X, Y, Z], a: c, b: [0, 0, 0] });
}

/* ── Cas9 in six pieces; `way` = where each piece stands in every structure ── */
const CAS = RAW[20].filter((p) => p.c === 'B' && p.r < 1400), soft = { step: 0.1, r: 0.2, soft: 1.6 }, TRIS = { rec1: 10200, rec2: 4200, rec3: 7400, hnh: 6600, ruvc: 10800, pi: 9000 };
const ARG = [1333, 1335], KEYS = [-1, 0, 3, 6, 8, 10, 12, 14, 18, 20, 'off'], cMain = CA(CAS, 'B');
for (const [d, R] of Object.entries(DOM)) {
  const A = CAS.filter((p) => inn(p.r, R) && !(ARG.includes(p.r) && !['N', 'CA', 'C', 'O'].includes(p.a))), at = mean(A), way = KEYS.map((k) => { const m = CA(RAW[k], SET[k][1]), S = [...m.keys()].filter((r) => cMain.has(r) && inn(r, R)); if (S.length < 40) return null; const T = rigid(S.map((r) => cMain.get(r)), S.map((r) => m.get(r))); return [...r2(apply(T, at)), ...quat(T.R)]; });
  out[d] = { mesh: paint(lighten(blob(from0(A, at), soft), TRIS[d]), { solid: from0(CAS, at) }), at: r2(at), way: way.map((w, i) => w ?? way[i - 1]), balls: balls(from0(A, at), d === 'rec1' || d === 'ruvc' ? 2 : 1) };
} log('Cas9');

/* ── letters: backbone point (5′ phosphate) and the end of the letter, x y z x y z in 0.01 nm ── */
const RISE = 0.338, TW = (2 * Math.PI) / 10.5, num = (L) => L.flatMap((q) => [...q.p, ...q.tip].map((x) => Math.round(x * 100))), seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// closed DNA as a perfect double helix along local x (measured on 1BNA): letter i of the target strand at angle i · TW. The scene uses the same numbers (kit/strands.ts)
const ideal = (i, other) => { const a = i * TW + (other ? 2.9 : 0); return [i * RISE + (other ? 0.15 : -0.15), 0.93 * Math.cos(a), 0.93 * Math.sin(a)]; };
/** place of the closed DNA in a structure: the point of its axis at letter `at`, and its turn */
const closed = (k, a, b, at) => { const P = [], Q = []; for (const i of seq(a, b)) for (const o of [0, 1]) { const q = (o ? ns : ts)(k, i); if (q) { P.push(ideal(i, o)); Q.push(q.p); } } const T = rigid(P, Q); console.log(`closed DNA in ${SET[k][0]}: rms ${T.rms.toFixed(2)} nm, axis`, T.R.map((r) => r[0].toFixed(2)).join(' ')); return { p: apply(T, [at * RISE, 0, 0]), T }; };
const FAR = 20, STAGE = [0, 3, 6, 8, 10, 12, 14, 'end'], far = STAGE.map((k) => closed(k, SET[k][7], SET[k][8], FAR)), pam = closed(20, -9, -1, -4), free = { p: apply(pam.T, [FAR * RISE, 0, 0]), T: pam.T };
const dna = { m: [-1, 0, 3, 6, 8, 10, 12, 14, 20], way: [free, ...far].map((f) => [...r2(f.p), ...quat(f.T.R)]), pam: [...r2(pam.p), ...quat(pam.T.R)] };
// the opened stretch, letters 1–20, for every number of paired letters. Letters that a structure does not show are sketched: an arc for the strand that is pushed aside
const OPEN = [3, 6, 8, 10, 12, 14, 18, 20], open = {};
/** n letters on a smooth curve from a to b that leaves and arrives in the direction of the strand; a0 and b1 are the letters before and after */
const arc = (a0, a, b, b1, n) => { const L = Math.max(0.24 * n, 0.4 * len(sub(a.p, b.p))), p1 = add(a.p, unit(sub(a.p, a0.p)), L), p2 = add(b.p, unit(sub(b.p, b1.p)), L), m = lerp(a.p, b.p, 0.5); return seq(1, n).map((i) => { const u = i / (n + 1), w = 1 - u, p = [0, 1, 2].map((k) => w ** 3 * a.p[k] + 3 * w * w * u * p1[k] + 3 * w * u * u * p2[k] + u ** 3 * b.p[k]), o = unit(sub(p, m)); return { p, tip: add(p, unit(add(o, [Math.sin(i * 1.9), 0.6 * Math.cos(i * 2.3), Math.cos(i * 1.9)], 0.7)), 0.62) }; }); };
for (const m of OPEN) {
  const D = m > 14 ? far.at(-1) : far[STAGE.indexOf(m)], shut = (i, o) => { const p = apply(D.T, ideal(i, o)), x = apply(D.T, [i * RISE, 0, 0]); return { p, tip: lerp(x, p, 0.2) }; }, T = [], N = [], G = [];
  for (const i of seq(1, 20)) { T[i] = ts(m, i) ?? (i > m ? null : shut(i, 0)); N[i] = i > m ? null : (ns(m, i) ?? (m > 14 && i < 10 ? ns('side', i) : null)); G[i] = rna(m, 21 - i); }
  N[0] = ns(20, 0); N[-1] = ns(20, -1); N[m + 1] = shut(m + 1, 1); N[m + 2] = shut(m + 2, 1); for (let i = 1; i <= m; i++) if (!N[i]) { let j = i; while (!N[j]) j++; arc(N[i - 2], N[i - 1], N[j], N[j + 1] ?? N[m + 2], j - i).forEach((q, k) => { N[i + k] = q; }); }
  open[m] = { T, N, G };
}
for (const s of ['T', 'N', 'G']) for (let n = OPEN.length - 1; n >= 0; n--) for (const i of seq(1, 20)) if (n < OPEN.length - 1 && (i > OPEN[n] || !open[OPEN[n]][s][i])) open[OPEN[n]][s][i] = open[OPEN[n + 1]][s][i];
for (const m of OPEN) open[m].G[20] ??= { p: add(open[m].G[19].p, sub(open[m].G[19].p, open[m].G[18].p)), tip: add(open[m].G[19].tip, sub(open[m].G[19].tip, open[m].G[18].tip)) }; // the very first letter
Object.assign(dna, { open: OPEN, t: OPEN.map((m) => num(open[m].T.slice(1, 21))), n: OPEN.map((m) => num(open[m].N.slice(1, 21))), g: OPEN.map((m) => num(open[m].G.slice(1, 21))), side: num(seq(-9, 0).map((i) => ts(20, i))), other: num(seq(-9, 0).map((i) => ns(20, i))), hinge: [num(seq(1, 3).map((i) => ts(0, i))), num(seq(1, 3).map((i) => ns(0, i)))] }); // hinge: the first letters while the DNA is only bent
// guide RNA: letters 21–98 hold on to Cas9; 1–20 before they pair: 11–20 as in 4ZT0, the first ten hang loose (sketch)
{ const ready = seq(11, 20).map((i) => rna('-1', i)), a = ready[0], T = tail(a.p, [0.2, 0.3, 1], 11, 5, { step: 0.55, wild: 0.9 }).pts.slice(1, 11).reverse(); dna.loose = num([...T.map((p, i) => ({ p, tip: add(p, unit([Math.sin(i * 2), Math.cos(i * 2), 0.4]), 0.6) })), ...ready]); dna.hold = num(seq(21, 98).map((i) => rna(20, i))); dna.rna = seq(1, 98).map((i) => RAW[20].find((p) => p.c === 'A' && p.r === i).m).join(''); }
log('letters');

/* ── close-ups ── */
// two arginines of Cas9 on the two G of the entrance mark (4UN3), atom by atom, with the contacts between them
{
  const A = RAW.pam.filter((p) => 'BD'.includes(p.c)), fine = { step: 0.05, r: 0.125, soft: 1.9 }, small = { r: 0.08, reach: 0.9, cell: 0.08 };
  const arg = A.filter((p) => p.c === 'B' && ARG.includes(p.r) && !['N', 'C', 'O'].includes(p.a)), gg = A.filter((p) => p.c === 'D' && [6, 7].includes(p.r) && !/P|'/.test(p.a)), dots = [];
  for (const a of arg) for (const g of gg) { const d = len(sub(v(a), v(g))); if (d < 0.36 && /^N[EH]/.test(a.a) && /^(O6|N7)$/.test(g.a)) { console.log(`Arg${a.r} ${a.a} – G${g.r} ${g.a}: ${d.toFixed(2)} nm`); dots.push(...[0.3, 0.42, 0.54, 0.66].map((t) => r2(lerp(v(a), v(g), t)))); } }
  out.arg = { mesh: paint(lighten(blob(arg, fine), 1800), { ...small, solid: arg, tint: (_, a) => +(a?.e === 'N') }), dots, at: r2(mean(arg)) }; out.gg = { mesh: paint(lighten(blob(gg, fine), 1800), { ...small, solid: gg, tint: (_, a) => +(!!a && a.e !== 'C') }), at: r2(mean(gg)) };
}
// the residues that cut, in the frame of their half of the scissors
for (const [d, R] of [['hnh', [839, 840, 863]], ['ruvc', [10, 762, 983, 986]]]) { const M = from0(CAS.filter((p) => R.includes(p.r) && !['N', 'C', 'O'].includes(p.a)), out[d].at); out[`${d}-edge`] = { mesh: paint(lighten(blob(M, { step: 0.06, r: 0.2, soft: 1.7 }), 900), { solid: M, r: 0.1, reach: 1, cell: 0.1 }), at: r2(mean(M)) }; }
log('close-ups');

/* ── a nucleosome: eight histones, and its 147 letter pairs; `in` / `out` = its first and last pair as closed DNA ── */
{
  const A = atoms('1KX5').filter((p) => p.m.length === 3 || 'IJ'.includes(p.c)), H = A.filter((p) => 'ABCDEFGH'.includes(p.c) && p.m.length === 3), c = mean(A.filter((p) => 'IJ'.includes(p.c))), pt = (ch, r) => { const M = A.filter((p) => p.c === ch && p.r === r), g = (n) => M.find((p) => p.a === n), p = g('P') ?? g("O5'"), t = g(PUR.has(M[0].m) ? 'N1' : 'N3'); return { p: sub(v(p), c), tip: sub(v(t), c), m: M[0].m[1] }; };
  const I = seq(-73, 73).map((r) => pt('I', r)), J = seq(-73, 73).map((r) => pt('J', -r)), end = (rs, at) => { const T = rigid(rs.flatMap((i) => [ideal(i - at, 0), ideal(i - at, 1)]), rs.flatMap((i) => [I[i].p, J[i].p])); return [...r2(T.b.map((_, k) => apply(T, [0, 0, 0])[k])), ...quat(T.R)]; };
  const M = from0(H, c); out.nuc = { mesh: paint(lighten(blob(M, { step: 0.15, r: 0.22, soft: 1.5 }), 5200, 0.04), { solid: M, tint: (_, a) => +(!!a && 'CDGH'.includes(a.c)) }), balls: balls(M, 1), a: num(I), b: num([...J].reverse()), seq: [I.map((q) => q.m).join(''), [...J].reverse().map((q) => q.m).join('')], in: end(seq(0, 7), 0), out: end(seq(139, 146), 146) };
  out['nuc-lo'] = { mesh: paint(lighten(blob(M, { step: 0.24, r: 0.36, soft: 1 }), 1100, 0.08), { solid: M, tint: (_, a) => +(!!a && 'CDGH'.includes(a.c)) }) };
} log('nucleosome');

/* ── repair: Ku on both broken ends, and the ligase with its helpers that holds them together (7LSY). x runs along the DNA ── */
{
  const A0 = atoms('7LSY', { cif: true }), P0 = (c, r) => v(A0.find((p) => p.c === c && p.r === r && p.a === 'P') ?? A0.find((p) => p.c === c && p.r === r && p.a === "O5'")), X = unit(sub(P0('N', 24), P0('D', 3))), up = mean(A0.filter((p) => 'FGOPHI'.includes(p.c))), o = mean(A0.filter((p) => 'DN'.includes(p.c))), u0 = sub(up, o), Y = unit(sub(u0, X.map((q) => q * dot(u0, X)))), A = carry(A0, { R: [X, Y, cross(X, Y)], a: o, b: [0, 0, 0] }), P = (c, r) => { const M = A.filter((p) => p.c === c && p.r === r), p = M.find((q) => q.a === 'P') ?? M.find((q) => q.a === "O5'"); return v(p); };
  // letters as in the structure: strand a from end to end, and whatever lies opposite ('.' = not seen there)
  const pt = ([c, r]) => { const M = A.filter((p) => p.c === c && p.r === r); if (!M.length) return null; const p = M.find((q) => q.a === 'P') ?? M.find((q) => q.a === "O5'"), t = M.find((q) => q.a === (PUR.has(M[0].m) ? 'N1' : 'N3')); return { p: v(p), tip: v(t), m: M[0].m[1] }; };
  const a = [...seq(1, 26).map((r) => pt(['D', r])), ...seq(1, 26).map((r) => pt(['N', r]))], b = [...seq(1, 26).map((r) => (r < 15 ? pt(['E', 15 - r]) : r > 16 ? pt(['V', 37 - r]) : null)), ...seq(1, 26).map((r) => (r < 11 ? pt(['V', 11 - r]) : r > 12 ? pt(['M', 27 - r]) : null))];
  b.forEach((q, i) => { if (q) return; let j = i, k = i; while (!b[j] || b[j].gap) j--; while (!b[k]) k++; const u = (i - j) / (k - j); b[i] = { p: lerp(b[j].p, b[k].p, u), tip: lerp(b[j].tip, b[k].tip, u), m: '.', gap: true }; });
  const end = (from, to, i0) => { const rs = seq(from, to).filter((i) => !b[i].gap), T = rigid(rs.flatMap((i) => [ideal(i - i0, 0), ideal(i - i0, 1)]), rs.flatMap((i) => [a[i].p, b[i].p])); console.log('DNA in Ku: rms', T.rms.toFixed(2), 'nm'); return [...r2(apply(T, [0, 0, 0])), ...quat(T.R)]; };
  const K = atoms('1JEY', { chains: 'AB' }), kc = mean(K), M = from0(K, kc), put = (a) => { const T = fit(K, 'A', A, a); return [...r2(apply(T, kc)), ...quat(T.R)]; };
  out.ku = { mesh: paint(lighten(blob(M, { step: 0.13, r: 0.21, soft: 1.5 }), 12000), { solid: M, tint: (_, a) => +(a?.c === 'B') }), way: [put('A'), put('J')], a: num(a), b: num(b), seq: [a.map((q) => q.m).join(''), b.map((q) => q.m).join('')], ends: [end(0, 9, 0), end(42, 51, 51)], balls: balls(M, 2) };
  const G = A.filter((p) => 'FGOPHIXY'.includes(p.c)); out.mend = { mesh: paint(lighten(blob(G, { step: 0.17, r: 0.25, soft: 1.35 }), 9000, 0.03), { solid: G, tint: (_, a) => +(!!a && 'XY'.includes(a.c)) }), lig: r2(mean(G.filter((p) => p.c === 'Y'))), help: r2(mean(G.filter((p) => 'HI'.includes(p.c)))) };
} log('repair');

/* ── a wrong site: 3 of 20 letters do not match (7QQX) ── */
dna.off = { t: num(seq(1, 20).map((i) => ts('off', i))), g: num(seq(1, 20).map((i) => rna('off', 21 - i) ?? open[20].G[i])), ts: seq(1, 20).map((i) => RAW.off.find((p) => p.c === 'C' && p.r === i).m[1]).join(''), rna: seq(1, 20).map((i) => RAW.off.find((p) => p.c === 'A' && p.r === 21 - i).m).join('') };

/* ── light copies for the background ── */
{ const M = [...CAS, ...RAW[20].filter((p) => p.c === 'A')]; out['cas-lo'] = { mesh: paint(lighten(blob(M, { step: 0.2, r: 0.3, soft: 1.1 }), 3000, 0.06), { solid: M, tint: (_, a) => +(a?.c === 'A') }) }; }

/* ── last step: a blood stem cell in the bone, red blood cells (1 unit = 1 micrometre) and fetal haemoglobin; the cells are sculpted ── */
{
  const wide = { reach: 3, cell: 0.24, r: 0.24 }, D = directions(300).map((d, i) => [d, 4.55 + 0.45 * noise(i, 3, 7)]), ball = (x, y, z) => Math.hypot(x, y, z) - 4.5 - 0.5 * fbm(x * 0.35 + 2, y * 0.35, z * 0.35, 3);
  const cell = (x, y, z) => { let d = ball(x, y, z); if (Math.abs(d) < 1) { const r = Math.hypot(x, y, z); let b = -2, k = 0; D.forEach(([q], i) => { const c = (q[0] * x + q[1] * y + q[2] * z) / r; if (c > b) { b = c; k = i; } }); const [q, L] = D[k]; d = smin(d, Math.hypot(x - q[0] * L, y - q[1] * L, z - q[2] * L) - 0.24, 0.35); } return d; };
  const core = (x, y, z) => { const r = Math.hypot(x + 0.3, y, z), n = r - 3.05 - 0.35 * fbm(x * 0.5, y * 0.5 + 4, z * 0.5, 2); return smax(n, -(0.12 + noise(x * 1.25, y * 1.25, z * 1.25)) * 0.5 - (r < 2.5 ? 1 : 0), 0.25); }, box = (q) => [[-q, -q, -q], [q, q, q]];
  out.stem = { mesh: paint(lighten(surface(cell, ...box(6.4), 0.16), 9000, 0.03), wide) }; out.core = { mesh: paint(lighten(surface(core, ...box(4.2), 0.13), 9000, 0.03), { ...wide, reach: 1.6 }) };
  const red = (x, y, z) => { const q = (x * x + z * z) / 15.2, t = q < 1 ? 0.5 * Math.sqrt(1 - q) * (0.81 + 7.83 * q - 4.39 * q * q) : 0; return q < 1 ? (Math.abs(y) - t) * 0.6 : Math.hypot(Math.hypot(x, z) - 3.9, y) * 0.8; }; out.red = { mesh: paint(lighten(surface(red, [-4.4, -1.8, -4.4], [4.4, 1.8, 4.4], 0.14), 2200, 0.03), { ...wide, reach: 2 }) };
  // spongy bone: a slab full of round holes; crumbs that hang in the air are left out
  const whole = (m) => { const up = Array.from({ length: m.P.length / 3 }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, n = new Map(); for (let i = 0; i < m.I.length; i += 3) for (const k of [1, 2]) up[top(m.I[i])] = top(m.I[i + k]); up.forEach((_, i) => n.set(top(i), (n.get(top(i)) ?? 0) + 1)); return { ...m, I: m.I.filter((_, i) => n.get(top(m.I[i - (i % 3)])) > 800) }; };
  const g = seeded(5), holes = []; for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) holes.push([(i + (j & 1) / 2) * 7.6 + 2.6 * (g() - 0.5), j * 6.6 + 2.6 * (g() - 0.5), 2.5 * (g() - 0.5), 2.9 + 1.1 * g(), 2.5 + 0.9 * g()]);
  const bone = (x, y, z) => { let d = Math.abs(z + 0.6 * noise(x * 0.12, y * 0.12, 3)) - 1.9 - 0.4 * noise(x * 0.4, y * 0.4, z * 0.4); for (const [a, b, c, p, q] of holes) { if (Math.abs(x - a) > 7 || Math.abs(y - b) > 7) continue; d = smax(d, -(Math.hypot((x - a) / p, (y - b) / q, (z - c) / 6) - 1) * 3, 1.1); } return smax(d, Math.hypot(x / 40, y / 23) * 30 - 30 + 3 * noise(x * 0.2, y * 0.2, 1), 2); };
  out.bone = { mesh: paint(lighten(whole(surface(bone, [-44, -26, -4], [44, 26, 4], 0.5)), 9000, 0.05), { ...wide, reach: 5, cell: 0.45, r: 0.45 }) };
  const H = atoms('4MQJ', { chains: 'ABGH', het: ['HEM'] }).filter((p) => p.m !== 'HOH'), M = from0(H, mean(H)); out.hbf = { mesh: paint(lighten(blob(M, { step: 0.12, r: 0.2, soft: 1.6 }), 9000), { solid: M, tint: (_, a) => +(!!a && 'BH'.includes(a.c)), mark: (_, a) => +(a?.m === 'HEM') }), g: r2(mean(M.filter((p) => p.c === 'B' && p.m !== 'HEM'))) };
} log('cells');
await pack('crispr-cut', out, { stages: KEYS.slice(0, 9), dna }, 11); log('done');
