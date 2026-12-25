/**
 * Molecules of the glp1-action drawing, true to scale (nanometres, outside of the cell = +y):
 *   glp1-dock: semaglutide on the GLP-1 receptor with its G protein (RCSB 7KI0, laid in the membrane by OPM), empty receptors (6LN2) around it
 *   glp1-last: left DPP-4 (1R9N, half cut open) with GLP-1 (6X18) in its mouth; right albumin (1E7I) holding semaglutide by its fatty acid
 *   glp1-new:  retatrutide on the receptors for GIP, GLP-1 and glucagon (8YW4, 8YW3, 8YW5); glp1-pill: orforglipron in the GLP-1 receptor (6XOX)
 *   node scripts/illustrations/shapes/glp1-mol.mjs [dock] [last] [new] [pill]
 * Not in the crystal: the fatty acid of semaglutide on the receptor and its link on albumin are drawn as loose chains of the right length.
 */
import { noise, place, seeded, tube, write } from './sculpt.mjs';
import { atoms, axes, blob } from './molsurf.mjs';
import { keep } from './tissue-kit.mjs';
import { balls, bands, merge } from './worldkit.mjs';
import { aim, apply, carry, fit, layers, mean, pane, unit, wall } from './onco-kit.mjs';
const want = (k) => process.argv.length < 3 || process.argv.includes(k), t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's'), xyz = (p) => [p.x, p.y, p.z], near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const bag = () => { const o = {}; return { o, add: (n, ...m) => (o[n] = o[n] ? merge(o[n], ...m) : merge(...m)) }; };
const yaw = (a) => { const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
/** OPM file: membrane normal z → y */
const opm = (id, o = {}) => atoms(`opm-${id}`, o).map((p) => ({ ...p, x: p.x, y: p.z, z: -p.y }));
/** membrane sheets of onco-kit lie in x = f(y, z); turned so that they lie flat */
const flat = (m) => { const P = new Float32Array(m.P.length), N = new Float32Array(m.N.length), I = new Uint32Array(m.I.length); for (let i = 0; i < m.P.length; i += 3) { P[i] = m.P[i + 1]; P[i + 1] = m.P[i]; P[i + 2] = m.P[i + 2]; N[i] = m.N[i + 1]; N[i + 1] = m.N[i]; N[i + 2] = m.N[i + 2]; } for (let i = 0; i < I.length; i += 3) { I[i] = m.I[i]; I[i + 1] = m.I[i + 2]; I[i + 2] = m.I[i + 1]; } return { P, N, I }; };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** ball chain along a smooth path: the link and the fatty acid */
const chain = (pts, gap, r) => { const T = tube(pts.map((p) => [...p, 0.01]), 3, 12).P, L = []; let last = null, l = 0; for (let i = 0; i < T.length; i += 9) { const p = [T[i], T[i + 1], T[i + 2]]; if (last) l += Math.hypot(...p.map((v, k) => v - last[k])); if (!last || l >= gap) { L.push(p); l = 0; } last = p; } return { balls: balls(L.map((p) => [...p, r]), 2), rod: tube(pts.map((p) => [...p, r * 0.55]), 8, 8), pts: L }; };
const REF = opm('7ki0', { het: ['AIB', 'WF1'] }), SEMA = REF.filter((p) => p.c === 'P');
const fine = { step: 0.1, r: 0.19, soft: 1.6 }, mid = { step: 0.17, r: 0.22, soft: 1.45 }, rough = { step: 0.26, r: 0.26, soft: 1.3 };

/** a mesh without the triangles that stand where `gone(x, z)` is true */
const without = (m, gone) => { const I = []; for (let i = 0; i < m.I.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => m.I[i + k] * 3); if (!gone((m.P[a] + m.P[b] + m.P[c]) / 3, (m.P[a + 2] + m.P[b + 2] + m.P[c + 2]) / 3)) I.push(m.I[i], m.I[i + 1], m.I[i + 2]); } return { ...m, I }; };
/** a membrane with holes for the proteins; places = [x, z, radius] */
function membrane(S, X, Z, cut, places, seed = 4, y0 = 1.75) {
  const f = (x, z) => y0 + 0.28 * noise(x * 0.09, z * 0.09, 3) - 0.0012 * Math.max(0, -z - 6) ** 2 * 0.4, keep = (_, x, z) => places.every(([a, b, r]) => Math.hypot(x - a, z - b) > r && !(b === 0 && z > 0 && Math.abs(x - a) < 2.05));
  const W = wall(X, Z, f, { thick: 3.5, r: 0.4, gap: 0.76, seed, keep }); layers(flat(W.a), cut).forEach((m, i) => S.add(`out${i}`, m)); S.add('in', layers(flat(W.b), cut)[0]); S.add('tails', without(flat(W.tails), (x, z) => places.some(([a, b, r]) => Math.hypot(x - a, z - b) < r - 0.05 || (b === 0 && z > 0 && Math.abs(x - a) < 1.9)))); layers(flat(pane(X, Z, (y, z) => f(y, z) - 0.6)), cut).forEach((m, i) => S.add(`out${i}`, m)); return f;
}
/** middle of the medicine at height y, smoothed, so that the window in the receptor gets even walls */
const way = (path) => (y) => { let w = 0, x = 0, z = 0; for (const p of path) { const k = Math.exp(-(((p.y - y) / 0.45) ** 2)) + 1e-6; w += k; x += k * p.x; z += k * p.z; } return { x: x / w, z: z / w }; };
/** pieces of G protein; Gs alpha, beta, gamma of the entry */
const gprotein = (S, A, tone, o) => { S.add(`ga${tone}`, blob(A.filter((p) => p.c === 'A'), o)); S.add(`gb${tone}`, blob(A.filter((p) => p.c === 'B'), o)); S.add(`gg${tone}`, blob(A.filter((p) => p.c === 'G'), o)); };
/** semaglutide with its link and fatty acid: A = atoms of chain P (placed), way = points the loose end follows after the last atom that was seen */
const sema = (S, A, way, { o = fine, pre = '', k = 1 } = {}) => { const pep = A.filter((p) => p.m !== 'WF1'), link = A.filter((p) => p.m === 'WF1'), end = xyz(link.find((p) => p.a === 'N25')), lys = pep.filter((p) => p.r === 26 && !['N', 'C', 'O'].includes(p.a)); S.add(`${pre}pep`, blob(pep, o)); S.add(`${pre}link`, balls([...link, ...lys].map((p) => [p.x, p.y, p.z, 0.105 * k]), 2)); const c = chain([end, ...way], 0.127 * 1.5, 0.12 * k); S.add(`${pre}fat`, c.balls, c.rod); return end; };

if (want('dock')) {
  const S = bag(), EMPTY = opm('6ln2', { chains: 'A' }).filter((p) => p.r > 20 && p.r < 430), R0 = REF.filter((p) => p.c === 'R');
  /* turn round the upright axis until the least of the receptor stands in front of the medicine */
  const pc = SEMA.filter((p) => p.a === 'CA'), ang = Array.from({ length: 72 }, (_, i) => i * 5).map((a) => { const T = { R: yaw(a), a: [0, 0, 0], b: [0, 0, 0] }, P = carry(pc, T), Q = carry(R0.filter((p) => p.y > 2), T); let n = 0; for (const p of P) n += Math.min(6, Q.filter((q) => q.z > p.z + 0.25 && Math.hypot(q.x - p.x, q.y - p.y) < 0.33).length); return { a, n }; }).sort((a, b) => a.n - b.n); console.log('best turns', ang.slice(0, 8).map((q) => `${q.a}:${q.n}`).join(' '));
  const turn = Number(process.env['TURN'] ?? ang[0].a), T = { R: yaw(turn), a: [0, 0, 0], b: [0, 0, 0] }, A = carry(REF, T), P = A.filter((p) => p.c === 'P'), R = A.filter((p) => p.c === 'R');
  // a window in the front of the receptor where the medicine dips into it
  const path = P.filter((p) => p.a === 'CA').sort((a, b) => a.y - b.y), at = way(path), q = (x, y, z) => { const p = at(Math.max(0.6, Math.min(4.6, y))); return Math.max(Math.abs(x - p.x) - 0.95, p.z + 0.12 - z, y - 4.1, 0.15 - y); };
  const m = blob(R, { ...fine, clip: (x, y, z) => -q(x, y, z) }), [a, b] = bands(m, (x, y, z) => (Math.abs(q(x, y, z)) < 0.07 ? 1 : 0), 2); S.add('rec', a); S.add('face', b);
  const end = P.find((p) => p.a === 'N25'), e = xyz(end), dir = e[0] > 0 ? 1 : -1; console.log('turn', turn, 'link ends at', e.map((v) => v.toFixed(2)), 'N-end at', xyz(path[0]).map((v) => v.toFixed(2)), 'box', ['x', 'y', 'z'].map((k) => [Math.min(...R.map((p) => p[k])), Math.max(...R.map((p) => p[k]))].map((v) => v.toFixed(1)).join('…')));
  sema(S, P, [[e[0] + 0.5 * dir, e[1] - 0.2, e[2] + 0.5], [e[0] + 1.1 * dir, e[1] + 0.3, e[2] + 0.9], [e[0] + 1.8 * dir, e[1] + 0.1, e[2] + 1], [e[0] + 2.6 * dir, e[1] + 0.5, e[2] + 1.1], [e[0] + 3.3 * dir, e[1] + 0.4, e[2] + 1]]);
  gprotein(S, A, '', { ...mid, step: 0.14 });
  const place2 = (B, x, z, t, f) => carry(B, { R: yaw(t), a: [0, 0, 0], b: [x, f, z] }), others = [[-9.6, -3.4, 40, 0], [10.4, -2.6, 200, 0], [-4.6, -10, 130, 1], [5.4, -11, 300, 0], [15.6, -10.4, 80, 1], [-14.8, -11, 250, 0], [0.4, -19, 10, 0], [-10, -20, 60, 1], [10.6, -20, 160, 0]];
  const cut = [-6.5, -15], F = membrane(S, [-20, 21], [-26, 1.2], cut, [[0, 0, 1.75], ...others.map(([x, z]) => [x, z, 1.75])]);
  for (const [x, z, t, on] of others) { const far = z < -15 ? '2' : z < -6 ? '1' : '0', dy = F(x, z) - 1.75, o = z < -15 ? { ...rough, step: 0.34 } : z < -6 ? rough : { ...mid, step: 0.2 }; if (on) { const B = place2(REF, x, z, t, dy); S.add(`rec${far}`, blob(B.filter((p) => p.c === 'R'), o)); S.add(`pep${far}`, blob(B.filter((p) => p.c === 'P'), { ...o, step: 0.18 })); } else S.add(`rec${far}`, blob(place2(EMPTY, x, z, t, dy), o)); }
  // on their way down: one just above the empty receptor on the left, others further off
  const c = mean(SEMA), g = seeded(9), fly = (x, y, z, d, s, far) => { const B = carry(SEMA, aim([0, 1, 0], d, c, [x, y, z], s)), n = xyz(B.find((p) => p.a === 'N25')), v = unit(n.map((w, i) => w - [x, y, z][i])); sema(S, B, [1, 2, 3, 4].map((k) => n.map((w, i) => w + v[i] * k * 0.62 + (g() - 0.5) * 0.7)), far ? { o: mid, pre: 'far-' } : {}); };
  fly(-8.2, 9.2, 0.4, [0.5, 1, 0.2], 40); fly(6.4, 11.6, -3, [-1, 0.6, 0.1], 200, 1); fly(12.4, 7.4, -1, [0.3, 0.9, -0.3], 120, 1); fly(-13.4, 12.6, -6, [1, 0.3, 0.2], 300, 1); fly(-1.4, 14, -8, [-0.8, 0.5, 0], 20, 1);
  { const alb = atoms('1AO6', { chains: 'A' }), s = mean(alb), k = place(blob(alb, rough), s.map((v) => -v)); for (const [x, y, z, t] of [[-15, 9.6, -12, 20], [15.4, 13.4, -14, 90], [5.4, 9.4, -24, 140], [-6, 11.6, -26, 200], [18, 8.6, -26, 10], [-19, 13.6, -24, 260]]) S.add('alb', place(k, [x, y, z], [t, t * 1.7, t * 0.4])); }
  // the message inside the cell: many small molecules let go below the G protein
  const spots = []; for (let i = 0; i < 90; i++) { const u = g(), an = (g() - 0.5) * 2.6; spots.push([-1.6 + Math.sin(an) * (1.4 + 8 * u), -4.2 - Math.cos(an) * (0.8 + 5 * u) * 0.8, 1.6 + 2.2 * g(), 0.17]); } S.add('camp', balls(spots, 2));
  await write('glp1-dock', S.o); log('dock');
}

if (want('last')) {
  const S = bag(), g = seeded(17);
  { /* DPP-4 with GLP-1: the first residues lie where a peptide lies in 1R9N, the rest is the coil of 6X18 */
    const D = atoms('1R9N', { chains: 'ABEF' }), E = D.filter((p) => p.c === 'E'), CA = E.filter((p) => p.a === 'CA').sort((a, b) => a.r - b.r), ser = D.find((p) => p.c === 'A' && p.r === 630 && p.a === 'OG'); console.log('peptide in DPP-4', CA.map((p) => p.m).join(' '), 'Ser630 to residue 2:', near(ser, E.find((p) => p.r === CA[1].r && p.a === 'C')).toFixed(2), 'nm');
    const c = xyz(ser), Xd = unit(xyz(CA.at(-1)).map((v, i) => v - xyz(CA[0])[i])), cb = mean(D.filter((p) => p.c === 'B')), ca = mean(D.filter((p) => p.c === 'A')); // way out of the pocket → right; the partner → away from it
    let Yd = ca.map((v, i) => cb[i] - v); const k = Yd.reduce((s, v, i) => s + v * Xd[i], 0); Yd = unit(Yd.map((v, i) => v - k * Xd[i])); const Zd = [Xd[1] * Yd[2] - Xd[2] * Yd[1], Xd[2] * Yd[0] - Xd[0] * Yd[2], Xd[0] * Yd[1] - Xd[1] * Yd[0]], sg = Number(process.env['FLIP'] ?? 1), B = { R: [Xd, Yd.map((v) => v * sg), Zd.map((v) => v * sg)], a: c, b: [-5.6, 0.2, 0] }, A = carry(D, B);
    const zc = -0.08, one = blob(A.filter((p) => p.c === 'A'), { ...fine, step: 0.13, clip: (x, y, z) => z - zc }), [a, b] = bands(one, (x, y, z) => (z > zc - 0.08 ? 1 : 0), 2); S.add('dpp', a); S.add('dpp-face', b); S.add('dpp2', blob(A.filter((p) => p.c === 'B'), mid)); console.log('DPP-4 box', ['x', 'y', 'z'].map((q) => [Math.min(...A.map((p) => p[q])), Math.max(...A.map((p) => p[q]))].map((v) => v.toFixed(1)).join('…')));
    const N = A.filter((p) => p.c === 'E'), n = N.filter((p) => p.a === 'CA').sort((p, q) => p.r - q.r).map(xyz), w = atoms('6X18', { chains: 'P' }), hx = w.filter((p) => p.r >= 15), from = mean(hx.filter((p) => p.r < 18)), to = mean(hx.filter((p) => p.r > 32)), last = n.at(-1), out = unit(last.map((v, i) => v - n.at(-4)[i])), H = carry(hx, aim(to.map((v, i) => v - from[i]), [0.93, -0.3, 0.2], from, last.map((v, i) => v + [0.5, 0.15, 0.3][i]), 30));
    S.add('cutoff', tube([lerp(n[0], n[1], -0.4), n[0], n[1], lerp(n[1], n[2], 0.3)].map((p) => [...p, 0.24]), 10, 6)); S.add('glp', tube([lerp(n[1], n[2], 0.62), ...n.slice(2), xyz(H.find((p) => p.a === 'CA'))].map((p) => [...p, 0.23]), 10, 6), blob(H, fine)); S.add('blade', balls([[...apply(B, xyz(ser)), 0.3]], 3)); console.log('cut at', lerp(n[1], n[2], 0.45).map((v) => v.toFixed(2)), 'coil', mean(H).map((v) => v.toFixed(1)));
    // a GLP-1 already cut, and the two residues that came off
    const W = w.filter((p) => p.r >= 9), cw = mean(W); for (const [x, y, z, d, t] of [[0.6, 4.6, 0.4, [0.5, 1, 0], 10], [-1.2, -4.4, 1, [1, 0.4, 0.2], 80]]) S.add('glp-cut', blob(carry(W, aim([0, 1, 0], d, cw, [x, y, z], t)), fine)); for (const [x, y] of [[-8.6, -3.9], [-2.6, -1.9]]) S.add('cutoff', tube([[x, y, 1.6, 0.22], [x + 0.35, y + 0.22, 1.7, 0.26], [x + 0.75, y + 0.1, 1.6, 0.22]], 10, 6));
    for (const [x, y, z, d, t] of [[-9.4, 4.2, 4.4, [0.6, 1, 0], 30]]) S.add('glp', blob(carry(w, aim([0, 1, 0], d, mean(w), [x, y, z], t)), fine));
  }
  { /* albumin, a window where the fatty acid lies in it */
    const L = atoms('1E7I', { het: ['STE'] }), P = L.filter((p) => p.m !== 'STE'), site = Number(process.env['SITE'] ?? 1005), st = L.filter((p) => p.m === 'STE' && p.r === site), c = mean(P), out = unit(mean(st).map((v, i) => v - c[i])), head = xyz(st.find((p) => p.a === 'C1')), tailEnd = xyz(st.find((p) => p.a === 'C18') ?? st.at(-1));
    // the fatty acid towards the reader, its mouth up and to the left
    let Y = unit(head.map((v, i) => v - tailEnd[i])); const k = Y.reduce((s, v, i) => s + v * out[i], 0); Y = unit(Y.map((v, i) => v - k * out[i])); const X = [Y[1] * out[2] - Y[2] * out[1], Y[2] * out[0] - Y[0] * out[2], Y[0] * out[1] - Y[1] * out[0]], B = { R: [X, Y, out], a: c, b: [6.6, -1, -1.6] }, r1 = aim([0, 1, 0], [-0.55, 0.85, 0], [6.6, -1, 0], [6.6, -1, 0], 0), all = carry(carry(L, B), r1), F = all.filter((p) => p.m === 'STE' && p.r === site), pr = all.filter((p) => p.m !== 'STE'), fz = mean(F)[2], line = F.map(xyz);
    const q = (x, y, z) => { let d = 9; for (const p of line) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); return Math.max(d - 0.62, fz + 0.05 - z); }, [a, b] = bands(blob(pr, { ...fine, step: 0.12, clip: (x, y, z) => -q(x, y, z) }), (x, y, z) => (Math.abs(q(x, y, z)) < 0.08 ? 1 : 0), 2); S.add('hsa', a); S.add('hsa-face', b); console.log('fatty acid at', mean(F).map((v) => v.toFixed(1)), 'albumin z', Math.max(...pr.map((p) => p.z)).toFixed(1), 'carbons', F.length);
    const cs = F.filter((p) => p.a[0] === 'C').sort((p, z) => +p.a.slice(1) - +z.a.slice(1)).map(xyz), h = cs[0], dir = unit(h.map((v, i) => v - cs[4][i])); S.add('fat', balls(cs.map((p) => [...p, 0.15]), 3), tube(cs.map((p) => [...p, 0.09]), 8, 3));
    // semaglutide stands beside the mouth of the pocket; its coil points up and to the left
    const W = SEMA, e = xyz(W.find((p) => p.a === 'N25')), cw = mean(W), n = h.map((v, i) => v + dir[i] * 1.5 + [-0.5, 0.5, 0.5][i]), axis = mean(W.filter((p) => p.r > 30 && p.r < 37)).map((v, i) => v - mean(W.filter((p) => p.r < 13))[i]), M = Array.from({ length: 24 }, (_, k) => carry(W, aim(axis, [-0.3, -0.92, 0.12], e, n, k * 15))).sort((a, b) => mean(a)[0] - mean(b)[0] + 0.5 * (mean(b)[2] - mean(a)[2]))[0], at8 = M.filter((p) => p.m === 'AIB' || p.r === 8);
    S.add('pep', blob(M.filter((p) => p.m !== 'WF1'), fine)); S.add('link', balls([...M.filter((p) => p.m === 'WF1'), ...M.filter((p) => p.r === 26 && !['N', 'C', 'O'].includes(p.a))].map((p) => [p.x, p.y, p.z, 0.11]), 2)); const ln = chain([n, n.map((v, i) => v + [0.45, 0.1, 0.4][i]), h.map((v, i) => v + dir[i] * 0.8 + [0.25, 0.1, 0.35][i]), h], 0.19, 0.115); S.add('link', ln.balls, ln.rod);
    S.add('guard', balls(at8.map((p) => [p.x, p.y, p.z, 0.21]), 2)); console.log('mouth', h.map((v) => v.toFixed(1)), 'link end', n.map((v) => v.toFixed(1)), 'position 8 at', mean(at8).map((v) => v.toFixed(1)), 'coil', mean(M).map((v) => v.toFixed(1)));
  }
  { /* the crowd in the blood behind them: albumin, antibodies */
    const f = (id, o, m) => { const a = atoms(id, o), s = mean(a); return place(blob(a, m), s.map((v) => -v)); }, al = f('1AO6', { chains: 'A' }, rough), ig = f('1HZH', { biomt: false }, rough); for (const [x, y, z, t, k] of [[-13, -7.6, -9, 20, 'a'], [-1.6, 9.4, -12, 90, 'a'], [14.4, 8.4, -9, 140, 'a'], [1.4, -9.4, -10, 200, 'a'], [13.4, -8.8, -11, 50, 'a'], [-15, 7.6, -14, 260, 'g'], [3.4, 1.6, -16, 30, 'g'], [8, -12.4, -14, 110, 'g'], [-7, 12.4, -15, 310, 'g'], [17.4, 0.6, -16, 80, 'a'], [-17, -1.4, -15, 180, 'a'], [-6, -11.6, -16, 230, 'g']]) S.add(z < -11.5 ? 'crowd2' : 'crowd1', place(k === 'a' ? al : ig, [x, y, z], [t, t * 1.7, t * 0.4])); void g; }
  await write('glp1-last', S.o); log('last');
}

if (want('new')) {
  const S = bag(), B0 = REF, X = [-8.2, 0, 8.2], T0 = { R: yaw(Number(process.env['TURN'] ?? 0)), a: [0, 0, 0], b: [0, 0, 0] }, list = [['8YW4', 'gip'], ['8YW3', 'glp1r'], ['8YW5', 'gcg']];
  const cut = [-6, -14]; const F = membrane(S, [-21, 24], [-22, 1.4], cut, [...X.map((x) => [x, 0, 1.75]), [-4.2, -8.4, 1.7], [4, -9, 1.7], [12, -8.6, 1.7], [-12, -9.4, 1.7], [16.4, -2.4, 1.75]]); void F;
  list.forEach(([id, k], i) => { const L = atoms(id, { chains: 'ABGPR', het: true }).filter((p) => p.m !== 'HOH' && p.m !== 'CLR'), fitB = id === '8YW3' ? fit(L, 'R', B0, 'R') : fit(L, 'B', B0, 'B'); console.log(id, 'rms', fitB.rms.toFixed(3)); const A = carry(carry(carry(L, fitB), T0), { R: yaw(0), a: [0, 0, 0], b: [X[i], 0, 0] }); const pc = A.filter((p) => p.c === 'P' && p.a === 'CA'), rc = A.filter((p) => p.c === 'R'), path = pc.sort((a, b) => a.y - b.y), at = way(path), q = (x, y, z) => { const p = at(Math.max(0.6, Math.min(4.6, y))); return Math.max(Math.abs(x - p.x) - 0.85, p.z + 0.12 - z, y - 3.9, 0.15 - y); }; const [a, b] = bands(blob(rc.filter((p) => p.m !== 'UNK'), { ...fine, step: 0.13, clip: (x, y, z) => -q(x, y, z) }), (x, y, z) => (Math.abs(q(x, y, z)) < 0.08 ? 1 : 0), 2); S.add(k, a); S.add(`${k}-face`, b); S.add('pep', blob(A.filter((p) => p.c === 'P'), fine)); gprotein(S, A, '', { ...mid, step: 0.2 }); console.log(k, 'peptide', pc.length, 'top', Math.max(...rc.map((p) => p.y)).toFixed(1)); });
  // others further back
  for (const [x, z, k, t] of [[-4.2, -8.4, 1, 60], [4, -9, 0, 140], [12, -8.6, 2, 20], [-12, -9.4, 2, 200], [16.4, -2.4, 0, 90]]) { const [id, n] = list[k], L = atoms(id, { chains: 'ABR' }), A = carry(carry(L, id === '8YW3' ? fit(L, 'R', B0, 'R') : fit(L, 'B', B0, 'B')), { R: yaw(t), a: [0, 0, 0], b: [x, 0, z] }); S.add(`${n}1`, blob(A.filter((p) => p.c === 'R'), rough)); }
  // the same medicine, floating above
  { const L = atoms('8YW3', { chains: 'P', het: true }).filter((p) => p.m !== 'HOH'), c = mean(L); for (const [x, y, z, d, t] of [[-4.9, 9.6, 1, [0.9, 0.6, 0], 20], [5.2, 10.6, -1, [-0.6, 1, 0.1], 120], [-14.6, 9.4, -2, [0.4, 1, 0], 200], [15.6, 8.8, -3, [-1, 0.5, 0], 60]]) S.add('pep', blob(carry(L, aim([0, 1, 0], d, c, [x, y, z], t)), fine)); }
  await write('glp1-new', S.o); log('new');
}

if (want('pill')) {
  const S = bag(), A0 = opm('6xox', { het: ['V6G'] }), T = { R: yaw(Number(process.env['TURN2'] ?? 0)), a: [0, 0, 0], b: [0, 0, 0] }, A = carry(A0, T), D = A.filter((p) => p.m === 'V6G'), R = A.filter((p) => p.c === 'R' && p.m !== 'V6G'), c = mean(D), q = (x, y, z) => Math.max(c[2] - 0.32 - z, Math.hypot(x - c[0], (y - c[1]) * 1.05) - 1.05); console.log('orforglipron at', c.map((v) => v.toFixed(2)), D.length, 'atoms');
  // the window: the skin of the receptor cut exactly along its edge, and the cut faces from a second surface that ends there
  const whole = blob(R, { ...fine, step: 0.09 }), S0 = new Float32Array(whole.P.length / 3).map((_, i) => q(whole.P[i * 3], whole.P[i * 3 + 1], whole.P[i * 3 + 2])); S.add('rec', keep({ ...whole, S: [S0] }, (v) => -v(0))); S.add('face', bands(blob(R, { ...fine, step: 0.07, clip: (x, y, z) => -q(x, y, z) }), (x, y, z) => (Math.abs(q(x, y, z)) < 0.03 ? 1 : 0), 2)[1]);
  const by = (e) => D.filter((p) => p.e === e); S.add('drug', balls(D.filter((p) => p.e === 'C').map((p) => [p.x, p.y, p.z, 0.085]), 3)); S.add('drug-o', balls([...by('O'), ...by('N'), ...by('F')].map((p) => [p.x, p.y, p.z, 0.095]), 3)); const rods = []; for (let i = 0; i < D.length; i++) for (let j = 0; j < i; j++) if (near(D[i], D[j]) < 0.165) rods.push(tube([[...xyz(D[i]), 0.045], [...xyz(D[j]), 0.045]], 8, 1)); S.add('drug', ...rods);
  await write('glp1-pill', S.o); log('pill');
}
