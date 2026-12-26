// The molecules of the 3D scene glp1-receptor → public/models/glp1-receptor.glb
//   node scripts/illustrations/scenes/glp1-receptor.mjs
// Units: nanometres. The membrane lies flat round y = 0 (OPM database), outside of the cell = up, the receptor stands on the y axis.
// Atoms: RCSB PDB (CC0). 7KI0 (semaglutide + receptor + Gs), 6LN2 (receptor without a peptide), 6EG8 (Gs at rest), 6X18 (own GLP-1),
// 1R9N (DPP-4 with a peptide), 1E7I (albumin with fatty acids), 7FIY and 7FIM (tirzepatide), 6XOX (orforglipron), CMP (cAMP).
// Organs of the last step: BodyParts3D, © The Database Center for Life Science, CC BY 4.0.
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { atoms, blob } from '../shapes/molsurf.mjs';
import { join, tube } from '../shapes/sculpt.mjs';
import { aim, apply, carry, fit, mean, rigid, unit } from '../shapes/onco-kit.mjs';
import { balls, bend, finder, lighten, near, pack, paint, twin } from './scene-kit.mjs';
const t0 = Date.now(), log = (s) => console.log(`— ${s}`, ((Date.now() - t0) / 1000).toFixed(1), 's'), out = {}, r2 = (p) => p.map((v) => +v.toFixed(3));
const v = (p) => [p.x, p.y, p.z], add = (a, b, k = 1) => a.map((q, i) => q + b[i] * k), sub = (a, b) => add(a, b, -1), lerp = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a);
const of = (A, c, a = -1e9, b = 1e9) => A.filter((p) => c.includes(p.c) && p.r >= a && p.r <= b), CA = (A) => new Map(A.filter((p) => p.a === 'CA').map((p) => [p.r, v(p)]));
const from0 = (A, c) => A.map((p) => ({ ...p, x: p.x - c[0], y: p.y - c[1], z: p.z - c[2] })), soft = { step: 0.1, r: 0.19, soft: 1.7 }, skin = (A, tris, o = {}, e) => lighten(blob(A, { ...soft, ...o }), tris, e);
/** rotation matrix (rows) → quaternion [x, y, z, w] */
const quat = (R) => { const [[a, b, c], [d, e, f], [g, h, i]] = R, t = a + e + i; if (t > 0) { const s = 2 * Math.sqrt(t + 1); return r2([(h - f) / s, (c - g) / s, (d - b) / s, s / 4]); } if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); return r2([s / 4, (b + d) / s, (c + g) / s, (h - f) / s]); } if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); return r2([(b + d) / s, s / 4, (f + h) / s, (c - g) / s]); } const s = 2 * Math.sqrt(1 + i - a - e); return r2([(c + g) / s, (f + h) / s, s / 4, (d - b) / s]); };

/* ── one frame: the receptor with semaglutide, turned so that the pocket opens towards the reader and helix 6 swings out to the left ── */
const TURN = (Number(process.env['TURN'] ?? 315) * Math.PI) / 180, opm = (id, o = {}) => atoms(`opm-${id}`, o).map((p) => ({ ...p, y: p.z, z: -p.y })), A0 = opm('7ki0', { chains: 'ABGPR', het: ['AIB', 'WF1'] }).filter((p) => p.m !== 'HOH');
const c0 = mean(of(A0, 'R', 137, 423)), T0 = { R: [[Math.cos(TURN), 0, Math.sin(TURN)], [0, 1, 0], [-Math.sin(TURN), 0, Math.cos(TURN)]], a: [c0[0], 0, c0[2]], b: [0, 0, 0] }, ON = carry(A0, T0), R1 = of(ON, 'R'), ca1 = CA(R1);
// the receptor without a peptide, laid over it by the helices that hardly move (found by leaving out what does not fit)
const E0 = opm('6ln2', { chains: 'A' }).filter((p) => p.r < 500), e0 = CA(E0); let S = [...ca1.keys()].filter((r) => r > 139 && r < 400 && e0.has(r)), TE;
for (let i = 0; i < 12; i++) { TE = rigid(S.map((r) => e0.get(r)), S.map((r) => ca1.get(r))); S = S.filter((r) => len(sub(apply(TE, e0.get(r)), ca1.get(r))) < Math.max(0.25, 2 * TE.rms)); }
const OFF = carry(E0, TE), ca0 = CA(OFF), way = (r) => sub(ca0.get(r), ca1.get(r)); console.log(`6LN2 on 7KI0: ${S.length} residues, rms ${TE.rms.toFixed(3)} nm; inner end of helix 6 moves ${len(way(346)).toFixed(2)} nm`);

/* ── the receptor: seven helices as threads that can move, a glass skin that moves with them, and the lid (its outer domain) ── */
{
  const HX = [[138, 168], [174, 204], [223, 256], [263, 291], [306, 337], [345, 370], [376, 403], [406, 421]], wide = (r) => { const d = Math.min(...HX.map(([a, b]) => Math.max(a - r, r - b, 0))); return d ? 0.12 : 0.205; };
  // residues that one of the structures does not show follow their neighbours
  const D = new Map(); for (let r = 137; r <= 421; r++) if (ca0.has(r) && ca1.has(r)) D.set(r, way(r)); const known = [...D.keys()], shift = (r) => { if (D.has(r)) return D.get(r); const a = known.filter((q) => q < r).at(-1) ?? known[0], b = known.find((q) => q > r) ?? a; if (a === b) return D.get(a); return lerp(D.get(a), D.get(b), (r - a) / (b - a)); };
  const open = [], shut = []; for (let r = 137; r <= 421; r++) { const p = ca1.get(r) ?? sub(ca0.get(r), shift(r)); open.push([...p, wide(r)]); shut.push([...add(p, shift(r)), wide(r)]); }
  // the short piece between lid and helix 1 is not seen in either structure
  const neck = (C, side) => { const a = C.get(128), b = C.get(137); return [0, 0.25, 0.5, 0.75].map((t) => [...add(lerp(a, b, t), side, Math.sin(Math.PI * t) * 0.45), 0.12]); };
  const m = twin([...neck(ca1, [-0.5, 0, 0.9]), ...open], [...neck(ca0, [-0.5, 0, 0.9]), ...shut], 6, 3), who = finder(R1.filter((p) => p.a === 'CA'), 1.2), TM = of(R1, 'R', 137);
  out.helices = { mesh: paint(m, { solid: TM.filter((p) => ['N', 'CA', 'C'].includes(p.a)), r: 0.1, reach: 2, tint: (p) => HX.findIndex(([a, b]) => { const n = who(...p)[1]?.r ?? 0; return n >= a - 3 && n <= b + 3; }) % 2, mark: (p) => +((who(...p)[1]?.r ?? 0) >= 339 && who(...p)[1].r <= 362) }) };
  const g = lighten(blob(TM, { ...soft, step: 0.12, r: 0.22, soft: 1.4 }), 6000), W = TM.map((p) => [...v(p), D.has(p.r) ? D.get(p.r) : shift(p.r)]);
  out.shell = { mesh: paint(bend(g, (x, y, z) => { let w = 0; const d = [0, 0, 0]; for (const [a, b, c, s] of W) { const q = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2; if (q > 0.6) continue; const k = Math.exp(-q / 0.05); w += k; for (let i = 0; i < 3; i++) d[i] += k * s[i]; } return d.map((q) => q / (w || 1)); }), { solid: TM }), balls: balls(TM, 3) };
  // the lid turns as one stiff piece
  const L = of(R1, 'R', 1, 129), l0 = [...CA(L).keys()].filter((r) => ca0.has(r)), T = rigid(l0.map((r) => ca1.get(r)), l0.map((r) => ca0.get(r))), at = mean(L), M = from0(L, at), turn = (Math.acos((T.R[0][0] + T.R[1][1] + T.R[2][2] - 1) / 2) * 180) / Math.PI; console.log(`lid turns ${turn.toFixed(0)}°, rms ${T.rms.toFixed(3)} nm, sinks ${(at[1] - apply(T, at)[1]).toFixed(2)} nm`);
  out.lid = { mesh: paint(skin(M, 6000), { solid: M, mark: near(from0(of(ON, 'P'), at), 0.3) }), at: r2(at), shut: r2(apply(T, at)), turn: quat(T.R), balls: balls(M, 2) };
  const TIP = [346, 347, 348].map((r) => ca1.get(r)), BEF = [346, 347, 348].map((r) => ca0.get(r)); out.helices.tip = r2(lerp(TIP[0], TIP[2], 0.5)); out.helices.before = r2(lerp(BEF[0], BEF[2], 0.5));
  // where the inner half of helix 6 lay before: a pale thread that stays behind
  out.trace = { mesh: paint(tube(shut.slice(339 - 137, 361 - 137), 7, 3), { r: 0.1 }) };
  for (const [k, B, n] of [['shut-lo', OFF, 2600], ['open-lo', R1, 2600]]) out[k] = { mesh: paint(lighten(blob(B, { step: 0.17, r: 0.26, soft: 1.15 }), n, 0.06), { solid: B, tint: (_, a) => +(!!a && a.r < 130) }), balls: balls(B, 2) };
} log('receptor');

/* ── semaglutide: the peptide, and its link with the fatty acid. Only the first part of the link was seen on the receptor; the rest hangs loose ── */
const P1 = of(ON, 'P'), PEP = P1.filter((p) => p.m !== 'WF1'), LINK = P1.filter((p) => p.m === 'WF1'), LYS = PEP.filter((p) => p.r === 26 && !['N', 'C', 'O'].includes(p.a)), c1 = mean(PEP), end1 = v(LINK.find((p) => p.a === 'N25'));
/** thread of small beads, one per carbon atom */
const beads = (pts, r = 0.135) => { const T = tube(pts.map((p) => [...p, 0.01]), 3, 12).P, L = []; let last = null, l = 0; for (let i = 0; i < T.length - 3; i += 9) { const p = [T[i], T[i + 1], T[i + 2]]; if (last) l += len(sub(p, last)); if (!last || l >= 0.127) { L.push(p); l = 0; } last = p; } return L.map((p, i) => ({ x: p[0] + (i % 2 ? 0.03 : -0.03), y: p[1] + (i % 2 ? 0.03 : -0.03), z: p[2], r: 900 + i, a: 'C', big: r })); };
const chain = (link, tail, tris = 2000) => { const all = [...link, ...tail], fat = (p) => p.r >= 905; return paint(lighten(blob(all, { step: 0.055, r: 0.115, soft: 1.9 }), tris), { solid: all, r: 0.08, reach: 1, cell: 0.08, tint: (_, a) => +(!!a && fat(a)) }); };
{
  const M = from0(PEP, c1), way1 = [[0, 0, 0], [-0.45, 0.2, 0.45], [-1.05, 0.65, 0.75], [-1.75, 0.6, 0.95], [-2.45, 1.0, 0.9], [-3.1, 0.85, 0.75]].map((p) => sub(add(end1, p), c1)), loose = beads(way1), K = from0([...LINK, ...LYS], c1);
  out.sema = { mesh: paint(skin(M, 4600), { solid: M, mark: (_, a) => +(!!a && [8, 34].includes(a.r)), mark2: (_, a) => +(!!a && a.r === 26) }), at: r2(c1), balls: balls(M, 2), p8: r2(mean(M.filter((p) => p.r === 8))), p26: r2(mean(M.filter((p) => p.r === 26))), p34: r2(mean(M.filter((p) => p.r === 34))), head: r2(mean(M.filter((p) => p.r === 7))), tail: r2(mean(M.filter((p) => p.r > 33))) };
  out.acyl = { mesh: chain(K, loose, 1500), fat: r2(v(loose.at(-8))), link: r2(mean(K)) };
  { const h = mean(M.filter((p) => p.r < 11)), e = mean(M.filter((p) => p.r > 32)), a = unit(sub(e, h)), f = sub(v(loose.at(-1)), mean(M.filter((p) => p.r === 26))), b = unit(sub(f, a.map((q) => q * dot(f, a)))), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], A = unit([0.97, -0.16, 0.1]), B0 = [0.35, -0.5, 0.8], B = unit(sub(B0, A.map((q) => q * dot(B0, A)))), C = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; out.sema.lie = quat([0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i] * a[j] + B[i] * b[j] + C[i] * c[j]))); }
  const all = [...M, ...K, ...loose]; out['sema-lo'] = { mesh: paint(lighten(blob(all, { step: 0.13, r: 0.2, soft: 1.5 }), 900, 0.08), { solid: all }) };
} log('semaglutide');

/* ── the G protein: at rest (with GDP, its helical half closed) and on the receptor; tint = beta and gamma ── */
{
  const G1 = of(ON, 'ABG'), E = atoms('6EG8', { chains: 'IAC' }).filter((p) => p.m !== 'HOH'), G0 = carry(E, fit(E.map((p) => ({ ...p, c: p.c === 'A' ? 'B' : p.c === 'B' ? '-' : p.c })), 'B', ON, 'B')), at = mean(G1), bg0 = (_, a) => +(!!a && a.c !== 'I');
  const c5 = of(G1, 'A', 372, 394); console.log('6EG8 beta on 7KI0', fit(E.map((p) => ({ ...p, c: p.c === 'A' ? 'B' : p.c })), 'B', ON, 'B').rms.toFixed(3));
  const M1 = from0(G1, at), M0 = from0(G0, at), sheets = (M, s, k = 1.5) => join(...s.map((c) => blob(of(M, c), { step: 0.12, r: 0.215, soft: k })));
  out.gs = { mesh: paint(lighten(sheets(M1, ['A', 'B', 'G']), 11500), { solid: M1, tint: (_, a) => +(!!a && a.c !== 'A'), mark: (_, a) => +(!!a && a.c === 'A' && a.r >= 372) }), at: r2(at), balls: balls(M1, 3), hook: r2(mean(from0(c5, at))), alpha: r2(mean(of(M1, 'A'))), beta: r2(mean(of(M1, 'B'))) };
  out['gs-rest'] = { mesh: paint(lighten(sheets(M0, ['I', 'A', 'C'], 1.25), 8000, 0.03), { solid: M0, tint: bg0 }), balls: balls(M0, 3), alpha: r2(mean(of(M0, 'I'))) };
  out['gs-lo'] = { mesh: paint(lighten(blob(M1, { step: 0.19, r: 0.28, soft: 1.1 }), 2400, 0.06), { solid: M1, tint: (_, a) => +(!!a && a.c !== 'A') }), balls: balls(M1, 2) };
  // cyclic AMP, atom by atom
  const L = readFileSync('research/evidence/pdb/CMP.sdf', 'utf8').split('\n').slice(4, 38).map((l) => l.trim().split(/\s+/)).filter((q) => q[3] !== 'H').map((q) => ({ x: +q[0] / 10, y: +q[1] / 10, z: +q[2] / 10 }));
  out.camp = { mesh: paint(lighten(blob(from0(L, mean(L)), { step: 0.06, r: 0.13, soft: 1.8 }), 700, 0.05), { r: 0.08, reach: 0.6, cell: 0.08 }) };
} log('G protein');

/* ── DPP-4, cut open at its active site, with our own GLP-1 in its mouth. Origin = the serine that cuts ── */
{
  const D = atoms('1R9N', { chains: 'ABEF' }), c = v(D.find((p) => p.c === 'A' && p.r === 630 && p.a === 'OG')), n0 = D.filter((p) => p.c === 'E' && p.a === 'CA').sort((a, b) => a.r - b.r).map(v), X = unit(sub(n0.at(-1), n0[0])), ab = sub(mean(of(D, 'B')), mean(of(D, 'A'))), Y = unit(sub(ab, X.map((q) => q * dot(ab, X)))), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  const Q = carry(D, { R: [X, Y, Z], a: c, b: [0, 0, 0] }), one = of(Q, 'A'), cut = -0.08, half = one.filter((p) => p.z < cut), site = one.filter((p) => [630, 708, 740].includes(p.r) && !['N', 'C', 'O'].includes(p.a));
  out.dpp4 = { mesh: paint(lighten(blob(half, { step: 0.11, r: 0.21, soft: 1.5 }), 9500), { solid: half, tint: ([, , z], a) => +(z > cut - 0.16 || (!!a && a.z > cut - 0.3 && z > a.z)) }), balls: balls(half, 3), at: r2(mean(half)) };
  // the first eight residues lie where a peptide lies in 1R9N, the coil after them is that of 6X18
  const pep = of(Q, 'E'), n = pep.filter((p) => p.a === 'CA').sort((a, b) => a.r - b.r).map(v), first = pep, w = atoms('6X18', { chains: 'P' }).filter((p) => p.m !== 'HOH'), hx = w.filter((p) => p.r >= 15), foot = mean(hx.filter((p) => p.r < 18)), axis = sub(mean(hx.filter((p) => p.r > 32)), foot), last = n.at(-1);
  const H = carry(hx, aim(axis, [0.95, -0.2, 0.3], foot, add(last, [0.3 * (9 - n.length), 0.1, 0.35]), 30)), rest = first.filter((p) => p.r > pep[0].r + 1), all = [...rest.map((p) => ({ ...p, r: p.r - pep[0].r + 7 })), ...H], ha = v(H.find((p) => p.a === 'CA')), gap = tube([lerp(n[2], last, 0.5), last, add(lerp(last, ha, 0.5), [0, -0.1, 0.1]), ha].map((p) => [...p, 0.2]), 8, 4);
  out.glp1 = { mesh: paint(lighten(join(blob(all, soft), gap), 3600), { solid: all, mark: (_, a) => +(!!a && [26, 34].includes(a.r)) }), balls: balls(all, 2), cut: r2(lerp(n[1], n[2], 0.45)), body: r2(mean(H)), p26: r2(mean(H.filter((p) => p.r === 26))) };
  out.blade = { mesh: paint(lighten(blob(site, { step: 0.06, r: 0.2, soft: 1.7 }), 1000), { solid: site, r: 0.1, reach: 1, cell: 0.1 }) };
  // the two residues that come off
  const bit = first.filter((p) => p.r <= pep[0].r + 1), bc = mean(bit); out.bit = { mesh: paint(lighten(blob(from0(bit, bc), { ...soft, step: 0.07 }), 600), { solid: from0(bit, bc) }), at: r2(bc) };
  console.log('DPP-4 box', ['x', 'y', 'z'].map((k) => [Math.min(...half.map((p) => p[k])), Math.max(...half.map((p) => p[k]))].map((q) => q.toFixed(1)).join('…')).join('  '));
} log('DPP-4');

/* ── albumin with a window where a fatty acid lies in it, and semaglutide hanging from that fatty acid. Origin = middle of albumin ── */
{
  const L = atoms('1E7I', { het: ['STE'] }), P = L.filter((p) => p.m !== 'STE'), st = L.filter((p) => p.m === 'STE' && p.r === 1005), c = mean(P), o = unit(sub(mean(st), c)), head = v(st.find((p) => p.a === 'C1')), tailEnd = v(st.find((p) => p.a === 'C18') ?? st.at(-1)), y0 = sub(head, tailEnd), Y = unit(sub(y0, o.map((q) => q * dot(y0, o)))), X = [Y[1] * o[2] - Y[2] * o[1], Y[2] * o[0] - Y[0] * o[2], Y[0] * o[1] - Y[1] * o[0]];
  const all = carry(carry(L, { R: [X, Y, o], a: c, b: [0, 0, 0] }), aim([0, 1, 0], [-0.75, 0.66, 0], [0, 0, 0], [0, 0, 0])), F = all.filter((p) => p.m === 'STE' && p.r === 1005), pr = all.filter((p) => p.m !== 'STE'), fz = mean(F)[2], line = F.map(v);
  const q = (x, y, z) => { let d = 9; for (const p of line) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); return Math.max(d - 0.62, fz + 0.05 - z); }, left = pr.filter((p) => q(p.x, p.y, p.z) > 0);
  out.albumin = { mesh: paint(lighten(blob(left, { step: 0.12, r: 0.225, soft: 1.35 }), 11000), { solid: left, tint: (_, a) => +(!!a && q(a.x, a.y, a.z) < 0.22) }), balls: balls(pr, 3) };
  const cs = F.filter((p) => p.a[0] === 'C').sort((a, b) => +a.a.slice(1) - +b.a.slice(1)).map(v), h = cs[0], dir = unit(sub(h, cs[4])), n = add(add(h, dir, 1.5), [-0.5, 0.5, 0.6]), W = P1, axis = sub(mean(W.filter((p) => p.r > 30 && p.r < 37)), mean(W.filter((p) => p.r < 13)));
  const skinOf = pr.filter((_, i) => i % 4 === 0), room = (M) => M.reduce((s, p, i) => (i % 3 ? s : Math.min(s, ...skinOf.map((q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)))), 9);
  const [T, M] = Array.from({ length: 36 }, (_, k) => { const T = aim(axis, unit([-0.35, 0.9, 0.1]), end1, n, k * 10), M = carry(W, T); return { T, M, s: Math.min(room(M.filter((p) => p.m !== 'WF1')), 0.7) * 3 - mean(M)[0] - 0.8 * Math.abs(mean(M)[2]) }; }).sort((a, b) => b.s - a.s).map((q) => [q.T, q.M])[0];
  const link = M.filter((p) => p.m === 'WF1' || (p.r === 26 && !['N', 'C', 'O'].includes(p.a))), join2 = beads([n, add(n, [0.4, 0.05, 0.35]), add(add(h, dir, 0.75), [0.25, 0.1, 0.35]), add(h, dir, 0.15)]).slice(0, -1).map((p) => ({ ...p, r: 900 })), fat = cs.map((p, i) => ({ x: p[0], y: p[1], z: p[2], a: 'C', r: 910 + i }));
  out['acyl-held'] = { mesh: chain(link, [...join2, ...fat], 1500), fat: r2(cs[8]) }; Object.assign(out.albumin, { peptide: r2(apply(T, c1)), turn: quat(T.R), fat: r2(cs[8]) });
  out['albumin-lo'] = { mesh: paint(lighten(blob(pr, { step: 0.22, r: 0.32, soft: 1 }), 1800, 0.06), { solid: pr }) };
  console.log('albumin box', ['x', 'y', 'z'].map((k) => [Math.min(...pr.map((p) => p[k])), Math.max(...pr.map((p) => p[k]))].map((q) => q.toFixed(1)).join('…')).join('  '), 'peptide at', apply(T, c1).map((q) => q.toFixed(1)).join(' '));
} log('albumin');

/* ── newer medicines: tirzepatide on the GIP receptor (7FIY) and on the GLP-1 receptor (7FIM), orforglipron in the GLP-1 receptor (6XOX) ── */
{
  const YG = atoms('7FIY', { chains: 'BPR', het: ['AIB'] }), GIP = carry(YG, fit(YG, 'B', ON, 'B')), MG = atoms('7FIM', { chains: 'PR', het: ['AIB'] }), GLP = carry(MG, fit(of(MG, 'R', 138), 'R', ON, 'R')), X0 = opm('6xox', { chains: 'R', het: ['V6G'] }), SPIN = (Number(process.env['SPIN'] ?? 145) * Math.PI) / 180, ORAL = carry(carry(X0, fit(X0.filter((p) => p.m !== 'V6G' && p.r > 137), 'R', ON, 'R')), { R: [[Math.cos(SPIN), 0, Math.sin(SPIN)], [0, 1, 0], [-Math.sin(SPIN), 0, Math.cos(SPIN)]], a: [0, 0, 0], b: [0, 0, 0] }), drug = ORAL.filter((p) => p.m === 'V6G');
  console.log('7FIM receptor on 7KI0', fit(of(MG, 'R', 138), 'R', ON, 'R').rms.toFixed(3), ' orforglipron at', mean(drug).map((q) => q.toFixed(2)).join(' '));
  const recep = (R, split, name, HX) => {
    const C = CA(R), rs = [...C.keys()].filter((r) => r > split), wide = (r) => (HX.some(([a, b]) => r >= a && r <= b) ? 0.205 : 0.12), lid = R.filter((p) => p.r <= split - 8), tm = R.filter((p) => p.r > split), lo = C.get([...C.keys()].filter((r) => r <= split - 8).at(-1)), up1 = C.get(rs[0]);
    const thread = tube([...[0, 0.33, 0.66].map((t) => [...add(lerp(lo, up1, t), [-0.5, 0, 0.9], Math.sin(Math.PI * t) * 0.4), 0.12]), ...rs.map((r) => [...C.get(r), wide(r)])], 5, 2), solid = [...lid, ...tm.filter((p) => ['N', 'CA', 'C'].includes(p.a))];
    out[name] = { mesh: paint(join(lighten(blob(lid, soft), 2900), thread), { solid, r: 0.12, reach: 2.4, tint: (_, a) => +(!!a && a.r <= split - 8) }), balls: balls(R, 3), lid: r2(mean(lid)) }; out[`${name}-shell`] = { mesh: paint(lighten(blob(tm, { ...soft, step: 0.13, r: 0.22, soft: 1.4 }), 3000, 0.03), { solid: tm }) };
  };
  recep(of(GIP, 'R'), 127, 'gipr', [[131, 160], [167, 197], [216, 248], [256, 284], [299, 328], [336, 362], [368, 395], [398, 414]]);
  recep(ORAL.filter((p) => p.m !== 'V6G'), 136, 'oral', [[138, 168], [174, 204], [223, 256], [263, 291], [306, 337], [345, 370], [376, 403], [406, 421]]);
  // tirzepatide: the fatty acid was not seen; it hangs from residue 20 and ends in a loose chain
  const tirz = (A, name, tris) => { const P = of(A, 'P'), c = mean(P), M = from0(P, c), k = v(M.find((p) => p.r === 20 && p.a === 'NZ')), side = unit([k[0], 0, k[2]]), pts = [0, 0.5, 1.1, 1.7, 2.3, 2.9, 3.5].map((t, i) => [k[0] + side[0] * t * 0.8 - 0.3 * t, k[1] + 0.25 * t + (i % 2 ? 0.18 : 0), k[2] + side[2] * t * 0.5 + 0.35 * t]), L = beads(pts); return { M, c, k, side, L, tris, name }; };
  const a = tirz(GIP, 'tirz', 3600), T = fit(of(GIP, 'P'), 'P', of(GLP, 'P'), 'P'); console.log('tirzepatide on both receptors', T.rms.toFixed(3), 'Lys20 towards', a.side.map((q) => q.toFixed(2)).join(' '));
  out.tirz = { mesh: paint(skin(a.M, 3000), { solid: a.M }), at: r2(a.c), other: r2(apply(T, a.c)), turn: quat(T.R), balls: balls(a.M, 2) }; out['tirz-acyl'] = { mesh: chain(a.M.filter((p) => p.r === 20 && !['N', 'C', 'O'].includes(p.a)), a.L, 1100), fat: r2(v(a.L.at(-6))) };
  const o = mean(drug); out.oral.drug = r2(o); out.orfo = { mesh: paint(lighten(blob(from0(drug, o), { step: 0.055, r: 0.135, soft: 1.8 }), 1700), { solid: from0(drug, o), r: 0.08, reach: 0.8, cell: 0.08, tint: (_, a) => +(!!a && a.e !== 'C') }), at: r2(o) };
} log('newer medicines');

/* ── last step: where the receptors sit in the body; 1 unit = 2.5 cm ── */
{
  const doc = await new NodeIO().read('research/evidence/anatomy/body.glb'), K = 0.04, up = 1265, node = (n) => { const p = doc.getRoot().listNodes().find((q) => q.getName() === n).getMesh().listPrimitives()[0]; return { P: Float32Array.from(p.getAttribute('POSITION').getArray(), (q, i) => (i % 3 === 1 ? q - up : i % 3 === 2 ? q - 90 : q) * K), N: p.getAttribute('NORMAL').getArray(), I: p.getIndices().getArray() }; };
  const from = (m, y) => { const I = []; for (let i = 0; i < m.I.length; i += 3) if ([0, 1, 2].some((k) => m.P[m.I[i + k] * 3 + 1] > y)) I.push(m.I[i], m.I[i + 1], m.I[i + 2]); return { ...m, I: new Uint32Array(I) }; }, wide = { reach: 1.6, cell: 0.16, r: 0.16 };
  const part = (n, tris, e = 0.15) => { const m = lighten(node(n), tris, e); return paint(m, { ...wide }); }, mid = (m) => { const s = [0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let i = k; i < m.P.length; i += 3) { lo = Math.min(lo, m.P[i]); hi = Math.max(hi, m.P[i]); } return (lo + hi) / 2; }); return r2(s); };
  for (const [n, k, t] of [['brain', ['brain', 'cerebellum', 'brainstem'], [4600, 600, 300]], ['stomach', ['stomach'], [1500]], ['pancreas', ['pancreas'], [1300]], ['gut', ['duodenum', 'small-intestine'], [350, 1500]]]) { const m = join(...k.map((q, i) => { const x = part(q, t[i]); return { ...x, C: x.C }; })); m.C = new Uint8Array(k.length ? (m.P.length / 3) * 4 : 0); paint(m, wide); out[n] = { mesh: m, mid: mid(m) }; }
  const s = lighten(from(node('skin'), (820 - up) * K), 5200, 0.03); out.body = { mesh: paint(s, { reach: 0.5, cell: 0.3, r: 0.1 }) };
} log('body');
await pack('glp1-receptor', out, { wall: 4.4 }, 11); log('done');
