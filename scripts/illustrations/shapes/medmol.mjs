// Real molecules for the medicine drawings (drug-sizes, adc-structure, glp1-action) → shapes/medmol.glb and medmol.json (units: nm)
//   node scripts/illustrations/shapes/medmol.mjs [group…]     groups: blood glp adc small
// Coordinates: RCSB PDB (CC0). Laboratory helpers that are not in the body (nanobody 35 in 7KI0) are left out.
// deruxtecan.json: a 3D conformer of the linker and payload of trastuzumab deruxtecan, made with RDKit (MMFF) from its published formula.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { write } from './sculpt.mjs';
import { atoms, axes, blob, centre, load, move, turn } from './molsurf.mjs';
import { dock } from './molkit.mjs';
import { balls } from './worldkit.mjs';
const F = 'research/evidence/anatomy/shapes/medmol', want = process.argv.slice(2), go = (g) => !want.length || want.includes(g);
const out = existsSync(`${F}.glb`) ? await load('medmol') : {}, info = existsSync(`${F}.json`) ? JSON.parse(readFileSync(`${F}.json`)) : {}; const t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
const pick = (A, c) => A.filter((p) => c.includes(p.c)), VDW = { C: 0.17, N: 0.155, O: 0.152, S: 0.18, F: 0.147 };
const ball = (A) => balls(A.map((p) => [p.x, p.y, p.z, VDW[p.e] ?? 0.17]), 3);
/** same turn for several chains: long axis along x, flipped with `flip` */
const lay = (A, flip = [1, 1]) => { const f = axes(A); f.R = [f.R[0].map((v) => v * flip[0]), f.R[1].map((v) => v * flip[1]), f.R[2].map((v) => v * flip[0] * flip[1])]; return f; };
const cen = (L) => { const c = centre(L); return [c[0], c[1], c[2]]; };
if (go('small')) { // aspirin, element by element; the medicine half and the linker half of deruxtecan
  const L = readFileSync('research/evidence/pdb/AIN.sdf', 'utf8').split('\n').slice(4, 25).map((l) => l.trim().split(/\s+/)).filter((v) => v[3] !== 'H').map((v) => ({ x: +v[0] / 10, y: +v[1] / 10, z: +v[2] / 10, e: v[3] })), c = cen(L), A = move(L, c);
  out['aspirin-c'] = ball(A.filter((p) => p.e === 'C')); out['aspirin-o'] = ball(A.filter((p) => p.e === 'O'));
  const D = JSON.parse(readFileSync('research/evidence/pdb/deruxtecan.json')), an = D.anchor, B = D.atoms.map((a) => ({ x: a.p[0] - an[0], y: a.p[1] - an[1], z: a.p[2] - an[2], e: a.e, k: a.k })); const dr = B.filter((p) => p.k === 'drug'), e = cen(dr), l = Math.hypot(...e); // tail (maleimide) at 0, the medicine along +x
  const X = e.map((v) => v / l), u = Math.abs(X[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d = u[0] * X[0] + u[1] * X[1] + u[2] * X[2]; let Y = u.map((v, i) => v - X[i] * d); const m = Math.hypot(...Y); Y = Y.map((v) => v / m); const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  const T = turn(B, { c: [0, 0, 0], R: [X, Y, Z] }); out['dxd-link'] = ball(T.filter((p) => p.k === 'link')); const M = T.filter((p) => p.k === 'drug'), low = (A) => balls(A.map((p) => [p.x, p.y, p.z, VDW[p.e] ?? 0.17]), 1); out['dxd-drug'] = ball(M); out['dxdc-drug'] = low(M); out['dxdc-link'] = low(T.filter((p) => p.k === 'link')); info.dxd = cen(M);
  const f = lay(M), S = turn(M, f); for (const [n, q] of [['c', 'C'], ['n', 'N'], ['o', 'O'], ['f', 'F']]) out[`payload-${n}`] = ball(S.filter((p) => p.e === q)); log('small');
}
if (go('blood')) { // plasma proteins and the antibody medicine
  const a = atoms('1E7I', { chains: 'A', het: ['STE'] }), f = lay(a), t = turn(a, f); out['alb-protein'] = blob(t.filter((p) => p.m !== 'STE'), { step: 0.13 }); out['alb-fat'] = ball(t.filter((p) => p.m === 'STE')); out['alb-coarse'] = blob(t.filter((p) => p.m !== 'STE'), { step: 0.3, r: 0.24 }); info.alb = t.filter((p) => p.m === 'STE' && p.a === 'C18').map((p) => [p.x, p.y, p.z]);
  const g = atoms('3GHG', { chains: 'ABCDEF' }), h = lay(g); out.fibrinogen = blob(turn(g, h), { step: 0.3, r: 0.28 });
  const b = atoms('5DK3'), k = axes(b), v = turn(b, { c: k.c, R: [k.R[1].map((q) => -q), k.R[0], k.R[2]] }); out['ab-light'] = blob(pick(v, 'AF'), { step: 0.13 }); out['ab-heavy'] = blob(pick(v, 'BG'), { step: 0.13 }); out['ab-coarse'] = blob(v, { step: 0.3, r: 0.24 }); info.ab = { fc: cen(v.filter((p) => 'BG'.includes(p.c) && p.r > 240)) };
  const q = atoms('4ZQK', { chains: 'B' }); out.pd1 = blob(turn(q, lay(q)), { step: 0.12 }); log('blood');
}
if (go('glp')) { // the receptor with semaglutide (membrane normal along y, outside up), the natural hormone, and the enzyme that cuts it
  const a = atoms('7KI0', { chains: 'RPABG', het: ['WF1'] }), R = pick(a, 'R'), f = axes(R); const pep = centre(pick(a, 'P')), s = (pep[0] - f.c[0]) * f.R[0][0] + (pep[1] - f.c[1]) * f.R[0][1] + (pep[2] - f.c[2]) * f.R[0][2] > 0 ? 1 : -1;
  const Y = f.R[0].map((v) => v * s), X = f.R[1], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], t = turn(a, { c: f.c, R: [X, Y, Z] });
  out['glpr-receptor'] = blob(pick(t, 'R'), { step: 0.12 }); out['glpr-sema'] = blob(pick(t, 'P'), { step: 0.08, r: 0.17 }); for (const [c, n] of [['A', 'ga'], ['B', 'gb'], ['G', 'gg']]) out[`glpr-${n}`] = blob(pick(t, c), { step: 0.14 });
  const tm = t.filter((p) => p.c === 'R' && p.r > 140 && p.r < 405 && p.a === 'CA'); info.glpr = { sema: cen(pick(t, 'P')), tm: cen(tm), lys: cen(t.filter((p) => p.m === 'WF1')) };
  const m = pick(t, 'P'), g = lay(m), u = turn(m, g); out['sema-peptide'] = blob(u, { step: 0.05, r: 0.17, soft: 2 }); info.sema = { lys: cen(u.filter((p) => p.m === 'WF1')), n: cen(u.filter((p) => p.r === 7)) };
  const n = atoms('6X18', { chains: 'P' }), h = lay(n), w = turn(n, h); out['glp1-peptide'] = blob(w, { step: 0.05, r: 0.17, soft: 2 }); info.glp1 = { n: cen(w.filter((p) => p.r === 7)), cut: cen(w.filter((p) => p.r === 8 || p.r === 9)), c: cen(w.filter((p) => p.r > 32)) };
  out['glp1-head'] = blob(w.filter((p) => p.r <= 8), { step: 0.05, r: 0.17, soft: 2 }); out['glp1-rest'] = blob(w.filter((p) => p.r > 8), { step: 0.05, r: 0.17, soft: 2 });
  const d = atoms('1X70', { chains: 'AB' }), e = lay(d); const q = turn(d, e); out['dpp4-a'] = blob(pick(q, 'A'), { step: 0.17 }); out['dpp4-b'] = blob(pick(q, 'B'), { step: 0.17 }); info.dpp4 = ['A', 'B'].map((c) => cen(q.filter((p) => p.c === c && p.r === 630))); log('glp');
}
if (go('adc')) { // trastuzumab: a whole human IgG1 (1HZH) whose arm lies on the real trastuzumab arm on HER2 (1N8Z)
  const raw = (id) => atoms(id).map((p) => ({ ...p, p: [p.x, p.y, p.z], n: p.a, r2: p.r, i: p.r })); void raw;
  const kit = (A) => A.map((p) => ({ p: [p.x, p.y, p.z], n: p.a, r: p.m, i: p.r, c: p.c })), g = atoms('1HZH'), h = atoms('1N8Z'); const Fv = (A, c) => A.filter((p) => p.c === c && p.r < 118);
  const M = dock(kit(Fv(g, 'H')), 'H', kit(Fv(h, 'B')), 'B'); console.log('arm fits within', M.off.toFixed(3), 'nm'); const on = (A) => A.map((p) => { const q = [p.x, p.y, p.z], r = M.R.map((w, i) => w[0] * q[0] + w[1] * q[1] + w[2] * q[2] + M.t[i]); return { ...p, x: r[0], y: r[1], z: r[2] }; });
  const G = on(g), ec = pick(h, 'C'), f = axes(ec); // HER2: long axis up, its foot (domain IV, residues 489–607) down
  const foot = cen(ec.filter((p) => p.r > 560)), s = [0, 1, 2].reduce((v, i) => v + (foot[i] - f.c[i]) * f.R[0][i], 0) > 0 ? -1 : 1; const Y = f.R[0].map((v) => v * s), ig = cen(G); let X = [0, 1, 2].map((i) => ig[i] - f.c[i]); const k = X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2]; X = X.map((v, i) => v - Y[i] * k); const l = Math.hypot(...X); X = X.map((v) => v / l); const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], T = (A) => turn(A, { c: f.c, R: [X, Y, Z] });
  const her = T(ec), I = T(G); out['her2-ecto'] = blob(her, { step: 0.14 }); out['her2-heavy'] = blob(pick(I, 'HK'), { step: 0.14 }); out['her2-light'] = blob(pick(I, 'LM'), { step: 0.14 });
  const C = { step: 0.24, r: 0.2 }; out['her2c-ecto'] = blob(her, C); out['her2c-heavy'] = blob(pick(I, 'HK'), C); out['her2c-light'] = blob(pick(I, 'LM'), C);
  const cys = [['H', 230], ['L', 214], ['K', 230], ['M', 214], ['H', 239], ['K', 239], ['H', 242], ['K', 242]], sg = (A) => cys.map(([c, r]) => { const p = A.find((q) => q.c === c && q.r === r && q.a === 'SG') ?? A.find((q) => q.c === c && q.r === r); if (!p) return console.log('no cysteine', c, r) ?? null; return [p.x, p.y, p.z]; });
  info.her2 = { foot: cen(her.filter((p) => p.r > 590)), top: Math.max(...her.map((p) => p.y)), cys: sg(I), ig: cen(I) };
  const w = axes(G), fc = cen(G.filter((p) => 'HK'.includes(p.c) && p.r > 260)), up = [0, 1, 2].reduce((v, i) => v + (fc[i] - w.c[i]) * w.R[0][i], 0) > 0 ? -1 : 1, Yy = w.R[0].map((v) => v * up), Xx = w.R[1], Zz = [Xx[1] * Yy[2] - Xx[2] * Yy[1], Xx[2] * Yy[0] - Xx[0] * Yy[2], Xx[0] * Yy[1] - Xx[1] * Yy[0]], H = turn(G, { c: w.c, R: [Xx, Yy, Zz] }); // on its own: arms up
  out['igg-heavy'] = blob(pick(H, 'HK'), { step: 0.11 }); out['igg-light'] = blob(pick(H, 'LM'), { step: 0.11 }); out['iggc-heavy'] = blob(pick(H, 'HK'), C); out['iggc-light'] = blob(pick(H, 'LM'), C); info.igg = { cys: sg(H), tips: ['H', 'K'].map((c) => cen(H.filter((p) => p.c === c && [31, 52, 99, 100].includes(p.r)))), fc: cen(H.filter((p) => 'HK'.includes(p.c) && p.r > 260)) }; info.sizes = { ...(info.sizes ?? {}), igg: ['x', 'y', 'z'].map((k) => Math.max(...H.map((p) => p[k])) - Math.min(...H.map((p) => p[k]))) };
  const t = atoms('1K4T', { het: ['TTC'] }), ax = lay(t.filter((p) => p.c === 'D')), q = turn(t, ax); out['top1-protein'] = blob(q.filter((p) => p.c === 'A' && p.m !== 'TTC'), { step: 0.14 }); out['top1-a'] = blob(q.filter((p) => 'BC'.includes(p.c) && p.m !== 'TTC'), { step: 0.09, r: 0.17 }); out['top1-b'] = blob(q.filter((p) => p.c === 'D' && p.m !== 'TTC'), { step: 0.09, r: 0.17 }); const dg = q.filter((p) => p.m === 'TTC'); out['top1-drug'] = ball(dg); info.top1 = { drug: cen(dg), ends: [Math.min(...pick(q, 'D').map((p) => p.x)), Math.max(...pick(q, 'D').map((p) => p.x))] };
  { const kd = atoms('3PP0', { chains: 'A' }), kx = lay(kd); out['her2-kinase'] = blob(turn(kd, kx), { step: 0.3, r: 0.22 }); }
  const cb = atoms('3AI8', { chains: 'A' }); const cx = lay(cb), cq = turn(cb, cx); out['catb'] = blob(cq, { step: 0.16 }); info.catb = cen(cq.filter((p) => p.r === 29)); log('adc');
}
writeFileSync(`${F}.json`, JSON.stringify(info, null, 1)); await write('medmol', out); log('done');
