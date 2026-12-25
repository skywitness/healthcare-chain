/**
 * The surface of a liver cell, cut open: LDL is caught by its receptor, swallowed and digested, while the receptor goes back to
 * the surface, unless PCSK9 holds on to it. Antibodies take PCSK9 away; a statin sits in the enzyme that makes cholesterol.
 * Units: ångström, all molecules at one scale and from real coordinates (RCSB PDB): apoB-100 on LDL with LDL receptor 9BDT,
 * receptor with PCSK9 3M0C, PCSK9 with antibody Fab 3H42, whole IgG outline 1HZH, HMG-CoA reductase with atorvastatin 1HWK.
 * The membrane-spanning rods, the coat (clathrin) lattice, vesicles and enzymes in the lysosome are schematic.
 *   node scripts/illustrations/shapes/ldl-receptor.mjs   → research/evidence/anatomy/shapes/ldl-receptor.glb
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fbm, noise, seeded, smin, surface, tube, write } from './sculpt.mjs';
import { balls, bilayer, merge } from './worldkit.mjs';
import { apply, atoms, basis, carry, compose, dock, mean, move, pick, skin, sub, turn, unit } from './molkit.mjs';

/** the LDL entry only exists as mmCIF */
const cif = (id) => { const f = `research/evidence/pdb/${id}.cif`; if (!existsSync(f)) execFileSync('curl', ['-sf', '-o', f, `https://files.rcsb.org/download/${id}.cif`]); const L = readFileSync(f, 'utf8').split('\n'), cols = L.filter((l) => l.startsWith('_atom_site.')).map((l) => l.trim().slice(11)), [X, Y, Z, E, N, R, C, I, G] = ['Cartn_x', 'Cartn_y', 'Cartn_z', 'type_symbol', 'label_atom_id', 'label_comp_id', 'auth_asym_id', 'auth_seq_id', 'group_PDB'].map((n) => cols.indexOf(n)); return L.filter((l) => /^(ATOM|HETATM)/.test(l)).map((l) => l.trim().split(/\s+/)).map((v) => ({ p: [+v[X], +v[Y], +v[Z]], e: v[E], n: v[N].replace(/"/g, ''), r: v[R], i: +v[I], c: v[C], h: v[G] === 'HETATM' })); };
const rnd = seeded(2027), P = {}, put = (k, ...m) => { (P[k] ??= []).push(...m); };

/* ── membranes ── */
const top = (x, z) => 62 + 9 * Math.sin(x * 0.0062 + 1) + 7 * Math.sin(z * 0.011 + x * 0.004) + 5 * noise(x * 0.012, z * 0.012, 1);
const PIT = [-292, -78, -66, 152], END = [44, -276, -60, 146], LYS = [-622, -300, -40, 166], VES = [322, -112, -46, 80];
const outside = (x, y, z) => smin(top(x, z) - y, Math.hypot(x - PIT[0], y - PIT[1], z - PIT[2]) - PIT[3], 70);
{ const m = bilayer((x, y, z) => -outside(x, y, z), [-860, -290, -760], [860, 112, 8], { thick: 40, r: 5.2, inner: 34, slabStep: 5, seed: 3 }); put('heads', m.outer, m.inner); put('slab', m.slab); }
for (const [k, [a, b, c, R], cutZ] of [['endosome', END, 0], ['lysosome', LYS, 0], ['carrier', VES, 0]]) { const m = bilayer((x, y, z) => Math.hypot(x - a, (y - b) * (1 + 0.05 * Math.sin(x * 0.02)), z - c) - R - 5 * noise(x * 0.012, y * 0.012, z * 0.012 + a), [a - R - 40, b - R - 40, c - R - 40], [a + R + 40, b + R + 40, 6], { thick: 38, r: 5.4, cut: (x, y, z) => z - cutZ, inner: 400, slabStep: 4, seed: 9 }); put(`${k}-heads`, m.outer, m.inner); put(`${k}-slab`, m.slab); }
// the inner sack where cholesterol is made: a flat, folded membrane at the lower right
const ER = (x, y, z) => { const s = -352 + 13 * Math.sin(x * 0.009) + 9 * Math.sin(z * 0.013 + 1); return Math.max(Math.abs(y - s + 42) - 42, 256 - x - 26 * Math.sin(z * 0.02)); };
{ const m = bilayer(ER, [190, -480, -420], [880, -312, 8], { thick: 38, r: 5.2, inner: 34, slabStep: 4.5, seed: 21 }); put('er-heads', m.outer, m.inner); put('er-slab', m.slab); }

/* ── LDL: fat ball with a coat of lipid heads, apoB-100 around it ── */
const L9 = cif('9BDT'), C0 = [264.6, 272, 267.7]; // centre of a sphere fitted to apoB-100
const down = unit([0.33, -0.89, -1.13]), pose = (at, spin = 0, tip = 0) => compose(turn(tip, spin, 0, at), basis(unit([1, 0.2, 0.13]), [0, 1, 0], [0, 0, 0], C0));
const faceDown = (() => { const z = [-down[0], -down[1], -down[2]]; const x = unit(sub([1, 0, 0], z.map((v) => v * z[0]))), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return { R: [x, z, y.map((v) => -v)], t: [0, 0, 0] }; })();
const APO = carry(skin(pick(L9, 'A').map((q) => ({ ...q, p: sub(q.p, C0) })), 2.3, 1.3), faceDown), RR = carry(skin(pick(L9, 'R').map((q) => ({ ...q, p: sub(q.p, C0) })), 1.9, 1.2), faceDown), RI = carry(skin(pick(L9, 'I').map((q) => ({ ...q, p: sub(q.p, C0) })), 1.9, 1.2), faceDown);
const headsOn = (R, gap) => { const n = Math.round((4 * Math.PI * R * R) / (gap * gap * 0.92)); return Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.399963; return [q * Math.cos(a) * R, y * R, q * Math.sin(a) * R, 5.3]; }); };
const COAT = balls(headsOn(97, 9.6), 2);
const ldl = (at, M, cut) => { const T = { R: M.R, t: at }; put('apo', carry(APO, T)); put('coat', carry(COAT, T)); void cut; return T; };
/** receptor pieces that sit on this LDL, and the rod through the membrane from the lower end */
const I0 = apply(faceDown, sub(mean(pick(L9, 'I').map((q) => q.p)), C0)), R0 = apply(faceDown, sub(mean(pick(L9, 'R').map((q) => q.p)), C0));
const link = (a, b, r = 5.5, w = 8, n = 9) => tube(Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + (i && i < n - 1 ? w * (rnd() - 0.5) : 0)).concat(r); }), 10, 4);
const span = (p, n, long = 58) => { const a = p, b = p.map((v, k) => v - n[k] * long); return tube([[...a, 7], [...a.map((v, k) => v + (b[k] - v) * 0.5), 7], [...b, 7], [b[0] + 9, b[1] - 16, b[2] + 6, 5], [b[0] - 4, b[1] - 34, b[2] + 9, 4]], 12, 5); };
const caught = (at, M, foot, n) => { const T = ldl(at, M); put('receptor', carry(RR, T), carry(RI, T), link(apply(T, R0), apply(T, I0), 6, 26, 12), link(apply(T, I0), foot, 5.5, 12), span(foot, n)); };

/* ── receptor standing on its own, with or without PCSK9 ── */
const X = atoms('3M0C'), Cs = pick(X, 'C').filter((q) => q.n === 'CA').sort((a, b) => a.i - b.i), low = mean(Cs.slice(-60).map((q) => q.p)), high = mean(Cs.slice(0, 40).map((q) => q.p));
const FREE = skin(pick(X, 'C'), 1.9, 1.2), PC = skin(pick(X, 'AB'), 1.9, 1.2);
/** stand it up: C-terminal end at `foot`, spin about the upright axis, lean (degrees) */
const stand = (foot, spin, lean = 0) => { const u = unit(sub(high, low)), x = unit(sub([1, 0, 0], u.map((v) => v * u[0]))), z = [x[1] * u[2] - x[2] * u[1], x[2] * u[0] - x[0] * u[2], x[0] * u[1] - x[1] * u[0]]; return compose(turn(0, spin, lean, foot), { R: [x, u, z], t: apply({ R: [x, u, z], t: [0, 0, 0] }, low).map((v) => -v) }); };
const single = (foot, n, spin, lean, held) => { const T = stand(foot.map((v, k) => v + n[k] * 26), spin, lean); put(held ? 'receptor-held' : 'receptor', carry(FREE, T), link(apply(T, low), foot, 5.5, 6, 6), span(foot, n)); if (held) put('pcsk9', carry(PC, T)); return T; };
const UP = [0, 1, 0], on = (x, z) => [x, top(x, z) + 20, z];

/* ── the antibody: IgG outline fitted on the Fab that holds PCSK9 ── */
const F = atoms('3H42'), G = atoms('1HZH'), M1 = dock(G, 'H', F, 'H'), M2 = dock(G, 'K', F, 'H'); const IG = skin(pick(G, 'HKLM'), 2.1, 1.3), PF = skin(pick(F, 'AB'), 1.9, 1.2), inv = (M) => { const R = [0, 1, 2].map((i) => [0, 1, 2].map((j) => M.R[j][i])); return { R, t: apply({ R, t: [0, 0, 0] }, M.t).map((v) => -v) }; }, gc = mean(pick(G, 'HK').map((q) => q.p));
const igg = (at, rx, ry, rz) => { const T = turn(rx, ry, rz, at, gc); put('antibody', carry(IG, T)); put('pcsk9', carry(PF, compose(T, inv(M1))), carry(PF, compose(T, inv(M2)))); };

/* the cast */
const y0 = PIT[1] - PIT[3];
caught([PIT[0] + 6, PIT[1] + 4, -26], { R: turn(0, 16, 0).R, t: [0, 0, 0] }, [PIT[0] - 66, y0 + 44, -64], unit([0.35, 1, 0]));
single([PIT[0] + 132, PIT[1] - 82, -90], unit([-0.75, 0.6, 0.1]), 60, 44);
ldl([150, 236, -70], { R: turn(0, 200, 8).R, t: [0, 0, 0] }); caughtOn([150, 236, -70], turn(0, 200, 8).R, on(196, -92));
function caughtOn(at, R, foot) { const T = { R, t: at }; put('receptor', carry(RR, T), carry(RI, T), link(apply(T, R0), apply(T, I0), 6, 26, 12), link(apply(T, I0), foot, 5.5, 14, 11), span(foot, UP)); }
for (const [x, z, s, l] of [[18, -40, 30, 5], [286, -34, 200, -6], [330, -190, 120, 4], [60, -260, 250, -5], [420, -330, 80, 6], [-90, -420, 10, 0], [250, -470, 160, 5], [560, -150, 300, -7]]) single(on(x, z), UP, s, l);
for (const [x, z, s, l] of [[-580, -44, 20, 4], [-700, -210, 160, -5], [-505, -330, 80, 6]]) single(on(x, z), UP, s, l, true);
for (const [x, y, z, s] of [[-430, 250, -250, 40], [-655, 250, -430, 150]]) ldl([x, y, z], { R: turn(20, s, 30).R, t: [0, 0, 0] });
igg([566, 232, -30], 6, 24, 196); igg([742, 214, -300], 20, 130, 160); igg([402, 262, -470], -20, 250, 210);
// loose PCSK9 drifting in
for (const [x, y, z, a] of [[-560, 306, -60, 40], [-742, 236, -40, 200]]) put('pcsk9', carry(PC, turn(20, a, 60, [x, y, z], mean(pick(X, 'B').map((q) => q.p)))));
// endosome: LDL has let go, two receptors wait on the wall
ldl([END[0] + 22, END[1] + 26, -34], { R: turn(30, 120, 60).R, t: [0, 0, 0] });
single([END[0] - 112, END[1] - 70, -52], unit([0.8, 0.55, 0.1]), 30, -56); 
// lysosome: a receptor that PCSK9 kept, being cut to pieces; crumbs of protein and fat; cutting enzymes
single([LYS[0] - 118, LYS[1] - 72, -46], unit([0.8, 0.55, 0.1]), 10, -58, true);
{ const E = [], L = []; for (let i = 0; i < 400 && E.length < 46; i++) { const a = rnd() * 6.283, q = 140 * Math.sqrt(rnd()), p = [LYS[0] + q * Math.cos(a), LYS[1] + q * Math.sin(a), -50 + 60 * rnd()]; if (p[0] < LYS[0] + 10 && p[1] < LYS[1] + 66 && p[1] > LYS[1] - 100) continue; E.push(p); } E.forEach((p, i) => (i % 3 ? L.push([...p, 5 + 7 * rnd()]) : put('crumbs', link(p, [p[0] + 34 * (rnd() - 0.5) * 2, p[1] + 26 * (rnd() - 0.5) * 2, p[2] + 10], 4.2, 24, 8)))); put('fat-bits', balls(L, 2)); }
{ const lump = (s) => surface((x, y, z) => Math.hypot(x, y, z) - 21 - 7 * fbm(x * 0.06 + s, y * 0.06, z * 0.06, 3) + (x > 0 ? 11 * Math.exp(-(y * y + z * z) / 60) : 0), [-36, -36, -36], [36, 36, 36], 2.2); const K = [lump(1), lump(5)]; for (const [i, [x, y, z, a]] of [[LYS[0] + 78, LYS[1] + 40, 0, 200], [LYS[0] + 32, LYS[1] - 96, 4, 120], [LYS[0] - 26, LYS[1] + 116, 0, 300], [LYS[0] + 118, LYS[1] - 44, -20, 30]].entries()) put('cutters', carry(K[i % 2], turn(0, 0, a, [x, y, z]))); }
// carrier vesicle: new receptors on their way to the surface
for (const [a, s] of [[210, 40], [330, 200]]) { const r = (a * Math.PI) / 180, n = [-Math.cos(r), -Math.sin(r), 0]; void s; put('receptor', span([VES[0] + Math.cos(r) * (VES[3] - 20), VES[1] + Math.sin(r) * (VES[3] - 20), -20], n, 52)); }
{ const T1 = stand([VES[0] - 44, VES[1] - 40, -30], 30, -24); put('receptor', carry(FREE, { R: T1.R, t: T1.t })); }
// clathrin coat below the pit
{ const g = (1 + Math.sqrt(5)) / 2, V = []; const even = (a, b, c) => { for (const s of [1, -1]) for (const t of [1, -1]) for (const u of [1, -1]) { const q = [a * s, b * t, c * u]; V.push([q[0], q[1], q[2]], [q[1], q[2], q[0]], [q[2], q[0], q[1]]); } }; even(0, 1, 3 * g); even(1, 2 + g, 2 * g); even(g, 2, 2 * g + 1); const U = []; for (const v of V) if (!U.some((u) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) < 0.1)) U.push(v); const R = PIT[3] + 54, l = Math.hypot(...U[0]); for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) if (Math.hypot(U[i][0] - U[j][0], U[i][1] - U[j][1], U[i][2] - U[j][2]) < 2.1) { const a = apply(turn(12, 25, 8), U[i]).map((v, k) => (v / l) * R + PIT[k]), b = apply(turn(12, 25, 8), U[j]).map((v, k) => (v / l) * R + PIT[k]); if (Math.max(a[1], b[1]) > -84 || Math.max(a[2], b[2]) > 40) continue; const m = a.map((v, k) => (v + b[k]) / 2), q = Math.hypot(...sub(m, PIT)); const mm = m.map((v, k) => PIT[k] + ((v - PIT[k]) * R) / q); put('coat-cage', tube([[...a, 8], [...mm, 6.5], [...b, 8]], 10, 6)); } }
// the cholesterol-making enzyme (four copies form one block) with a statin in each pocket, anchored in the inner membrane
{ const A = atoms('1HWK'), B = pick(A, 'ABCD'), c = mean(B.map((q) => q.p)); for (const [x, z, ry, rx] of [[470, -44, 20, 80], [702, -70, 200, 80], [590, -300, 90, 70]]) { const y = -352 + 13 * Math.sin(x * 0.009) + 9 * Math.sin(z * 0.013 + 1) + 92, T = turn(rx, ry, 0, [x, y, z], c); put('enzyme', carry(skin(pick(A, 'AB'), 1.9, 1.2), T)); put('enzyme-b', carry(skin(pick(A, 'CD'), 1.9, 1.2), T)); const st = move(A.filter((q) => q.r === '117'), T); put('statin', balls(st.map((q) => [...q.p, q.e === 'C' ? 3 : 2.8]), 2)); for (const [dx, dz] of [[-28, 10], [26, 14], [-20, -30], [30, -26]]) put('enzyme-leg', link([x + dx, y - 40, z + dz], [x + dx * 1.2, y - 78, z + dz], 5, 8, 5), span([x + dx * 1.2, y - 78, z + dz], UP, 34)); } }
// free statin molecules, drawn at the same scale
{ const s = atoms('1HWK').filter((q) => q.r === '117' && q.c === 'A'), c = mean(s.map((q) => q.p)); for (let i = 0; i < 26; i++) { const T = turn(360 * rnd(), 360 * rnd(), 0, [400 + 390 * rnd(), -120 - 130 * rnd(), 20 - 60 * rnd()], c); put('statin', balls(move(s, T).map((q) => [...q.p, 3]), 2)); } }
await write('ldl-receptor', Object.fromEntries(Object.entries(P).map(([k, m]) => [k, merge(...m)])));
