// What happens inside three kinds of DNA sequencers → shapes/sequencing-molecules.glb
//   node scripts/illustrations/shapes/sequencing-molecules.mjs [group…]     (groups: sanger lawn copy pore membrane well blocks crowd)
// Real proteins (RCSB PDB): Taq polymerase 3KTQ, 9°N polymerase 5OMV, CsgG pore 4UV3, Dda helicase 3UPU, phi29 polymerase 2PYL.
import { join, place, seeded, smax, surface, tube, write } from './sculpt.mjs';
import { ball, box, circle, duplex, lathe, plate, prism, rod, strand, turned, LETTERS } from './solid.mjs';
import { atoms, axes, blob, centre, move, turn } from './molsurf.mjs';
const want = process.argv.slice(2), on = (g) => !want.length || want.includes(g), t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
const put = (o, pre, m) => { for (const [k, v] of Object.entries(m)) if (v.P.length) o[`${pre}-${k}`] = o[`${pre}-${k}`] ? join(o[`${pre}-${k}`], v) : v; };
const by = (A, f) => { const g = {}; for (const p of A) (g[f(p)] ??= []).push(p); return g; };
// residues → one mesh per letter for real DNA
const LET = { DA: 'A', DT: 'T', DC: 'C', DG: 'G', DOC: 'C', '2DA': 'A' };

if (on('sanger')) {
  const o = {}, r = seeded(12), SEQ = 'GATTACAGCTTG';
  // capillary: a long glass tube with bands of fragments, short ones first (bottom)
  o.glass = lathe([[50, -250], [50, 250], [43, 250], [43, -250], [50, -250]], 48); o.coat = join(lathe([[55, 196], [55, 250], [50.200, 250], [50.200, 196], [55, 196]], 48), lathe([[55, -250], [55, -222], [50.200, -222], [50.200, -250], [55, -250]], 48));
  for (const k of LETTERS) o[`end-${k}`] = []; o.frag = [];
  for (let n = 0; n < 12; n++) {
    const y = -196 + n * 35, len = 16 + n * 5; for (let c = 0; c < 3; c++) {
      const a = c * 2.09 + n * 0.9, R = 6 + 12 * r(), cx = Math.cos(a) * R, cz = Math.sin(a) * R, yy = y + (c - 1) * 9 + 4 * (r() - 0.5), ph = r() * 6; const p = Array.from({ length: 9 }, (_, i) => { const t = i / 8 - 0.5; return [cx * 0.5 + t * Math.min(len, 70), yy + (2.4 + len * 0.09) * Math.sin(ph + t * 9), cz + (2 + len * 0.06) * Math.cos(ph + t * 11)]; });
      o.frag.push(tube(p.map((q) => [...q, 2.6]), 8, 3)); o[`end-${SEQ[n]}`].push(ball(p.at(-1), 7, 16));
    }
  }
  o.frag = join(...o.frag); for (const k of LETTERS) o[`end-${k}`] = join(...o[`end-${k}`]);
  // staircase of copies: each stops one letter later than the one below
  const st = { a: [], b: [] }, SEQ2 = 'GATTACAG'; for (let n = 0; n < 8; n++) {
    const y = n * 27, L = 9 + n, s = strand([[0, y, 0], [60, y, 0], [L * 9.2, y, 0]], { unit: 9.2, seq: 'CCTGACTG' + SEQ2, thick: 0.62, twist: 0, base: 0.95, phase: Math.PI }); put(o, 'ladder', s); const e = [L * 9.2 + 6, y - 4, 0]; (o[`stop-${SEQ2[n]}`] ??= []).push(ball(e, 8.2, 20)); } void st;
  for (const k of LETTERS) if (o[`stop-${k}`]) o[`stop-${k}`] = join(...o[`stop-${k}`]);
  // Taq polymerase, 3KTQ: template C, primer B (ends in a dideoxy C), incoming ddCTP
  const A = atoms('3KTQ', { het: ['DCT', 'DOC'] }); const dna = A.filter((p) => 'BC'.includes(p.c)); const ax = axes(dna); const R = turn(A, ax), g = by(R, (p) => (p.m === 'DCT' ? 'dntp' : p.c)); o['taq-protein'] = blob(g.A, { step: 0.11 }); o['taq-template'] = blob(g.C, { step: 0.09, r: 0.17 }); o['taq-primer'] = blob(g.B, { step: 0.09, r: 0.17 }); o['taq-dntp'] = blob(g.dntp, { step: 0.07, r: 0.2 });
  await write('seqmol-sanger', o); log('sanger');
}
if (on('lawn')) {
  const o = {}, r = seeded(5); const W = 440, D = 260, gap = 46; // flow cell surface with a honeycomb of wells
  const cen = []; for (let j = 0; j * gap * 0.866 < D + gap; j++) for (let i = 0; i * gap < W + gap; i++) { const x = -W / 2 + i * gap + (j % 2) * gap * 0.5, z = -D / 2 + j * gap * 0.866; if (Math.abs(x) < W / 2 - 14 && Math.abs(z) < D / 2 - 14) cen.push([x, z]); }
  const holes = cen.map(([x, z]) => circle(16, 26, x, -z)); o.plate = place(prism(plate(W, D, 14), 12, holes), [0, -6, 0], [-90, 0, 0]); o.base = place(prism(plate(W, D, 14), 10), [0, -17, 0], [-90, 0, 0]); o.floor = join(...cen.map(([x, z]) => turned([[15.8, -11], [15.8, -10]], [x, 0, z], [0, 0, 0], 22)));
  for (const k of LETTERS) o[`dot-${k}`] = []; o.stalk = [];
  cen.forEach(([x, z], i) => { const k = LETTERS[Math.floor(r() * 4)]; if (r() < 0.13) return; for (let c = 0; c < 7; c++) { const a = (c / 6) * 6.283, R = c === 6 ? 0 : 9.5, X = x + R * Math.cos(a), Z = z + R * Math.sin(a), h = 22 + 5 * r(); o.stalk.push(tube([[X, -10, Z, 1.5], [X + 2 * (r() - 0.5), 4, Z, 1.5], [X + 3 * (r() - 0.5), h, Z, 1.5]], 6, 3)); o[`dot-${k}`].push(ball([X, h + 2, Z], 4, 10)); } void i; });
  o.stalk = join(...o.stalk); for (const k of LETTERS) o[`dot-${k}`] = join(...o[`dot-${k}`]);
  await write('seqmol-lawn', o); log('lawn');
}
/** turn a polymerase complex so that the finished double strand points up (primer grows downwards); returns groups and useful points */
const dock = (id, tpl, pri, ntp) => {
  const A = atoms(id, { het: [ntp] }), dna = A.filter((p) => p.c === tpl || p.c === pri); let R = turn(A, axes(dna.filter((p) => p.c === pri || p.a !== 'x')));
  const P = () => R.filter((p) => p.c === pri && p.a === 'P').sort((x, y) => x.r - y.r); if (P().at(-1).x > P()[0].x) R = R.map((p) => ({ ...p, x: -p.x, z: -p.z })); R = R.map((p) => ({ ...p, x: -p.y, y: p.x }));
  // now the 3′ end of the primer is at the bottom
  const g = by(R, (p) => (p.m === ntp ? 'dntp' : p.c)), T = g[tpl].filter((p) => p.a === 'P').sort((x, y) => x.r - y.r), Q = P(); const v = (p) => [p.x, p.y, p.z];
  const mid = (i) => [T.at(-1 - i), Q[i]].map(v).reduce((s, q) => s.map((w, k) => w + q[k] / 2), [0, 0, 0]);
  return { g, top: mid(0), top2: mid(3), free: v(T[0]), free2: v(T[1] ?? T[0]), dntp: centre(g.dntp), box: [Math.min(...g.A.map((p) => p.x)), Math.max(...g.A.map((p) => p.x)), Math.min(...g.A.map((p) => p.y)), Math.max(...g.A.map((p) => p.y))] };
};
if (on('copy')) {
  // sequencing by synthesis: the template hangs on the glass, the finished part points up, 9°N polymerase (5OMV) works its way down
  const o = {}, d = dock('5OMV', 'T', 'P', 'DTP'); console.log(d.top, d.top2, d.free, d.dntp, d.box);
  o.protein = blob(d.g.A, { step: 0.11 }); o.template = blob(d.g.T, { step: 0.09, r: 0.17 }); o.primer = blob(d.g.P, { step: 0.09, r: 0.17 }); o.dntp = blob(d.g.dntp, { step: 0.07, r: 0.22 });
  const u = d.top.map((v, i) => v - d.top2[i]), l = Math.hypot(...u), k = u.map((v) => v / l), at = (q, t) => q.map((v, i) => v + k[i] * t); put(o, 'up', duplex([d.top, at(d.top, 2), [d.top[0] + 1.6, d.top[1] + 4.6, 0], [d.top[0] + 1.2, d.top[1] + 8, 0]], { unit: 0.34, thick: 1.05 }));
  const e = d.free, G = -9.5; put(o, 'down', strand([d.free2, e, [e[0] - 0.4, e[1] - 1.4, e[2]], [-0.6, (e[1] + G) / 2 - 0.6, 0.4], [0, G, 0]], { unit: 0.5, base: 1.1, thick: 0.75, twist: 0.45 })); o.foot = join(turned([[0.7, G - 0.1], [0.7, G + 0.25], [0.35, G + 0.6]], [0, 0, 0], [0, 0, 0], 20)); o.slab = box(0, G - 1, 0, 17, 1, 11, 0.4);
  const n = seeded(3); for (const c of LETTERS) o[`free-${c}`] = []; o.link = []; for (const [i, [x, y, z]] of [[-9.5, 1.5, 2], [-7.2, 5.8, -1], [8.6, 0.4, 2], [9.4, 5.2, -2], [-8.4, -4.8, 3], [7.4, -4.9, 2.4], [5.6, 8.4, 1], [-3.8, 8.8, 0]].entries()) { const c = LETTERS[i % 4], a = n() * 6; o[`free-${c}`].push(ball([x, y, z], 0.62, 18)); o.link.push(rod([x, y, z], [x + 1.3 * Math.cos(a), y + 1.3 * Math.sin(a), z], 0.14, 0.14, 8), box(x + 1.5 * Math.cos(a), y + 1.5 * Math.sin(a) - 0.25, z, 0.9, 0.5, 0.5, 0.2)); } for (const c of LETTERS) o[`free-${c}`] = join(...o[`free-${c}`]); o.link = join(...o.link);
  await write('seqmol-copy', o); log('copy');
}
if (on('pore')) {
  // CsgG nonamer (one of the two in 4UV3), pore axis upright, barrel down through a lipid bilayer, front half cut away
  const o = {}; const ca = atoms('4UV3', { ca: true }); const cs = by(ca, (p) => p.c); const ids = Object.keys(cs), first = centre(cs[ids[0]]); const near = ids.map((c) => { const q = centre(cs[c]); return [c, Math.hypot(...q.map((v, i) => v - first[i]))]; }).sort((a, b) => a[1] - b[1]); void near;
  const nine = 'ABCDEFGHI'; let A = atoms('4UV3', { chains: nine }); const one = by(A, (p) => p.c); const C = Object.values(one).map(centre); const c0 = centre(A); // axis = normal of the ring of chain centres
  const n = [0, 0, 0]; for (let i = 0; i < 9; i++) { const a = C[i].map((v, k) => v - c0[k]), b = C[(i + 1) % 9].map((v, k) => v - c0[k]); n[0] += a[1] * b[2] - a[2] * b[1]; n[1] += a[2] * b[0] - a[0] * b[2]; n[2] += a[0] * b[1] - a[1] * b[0]; } const l = Math.hypot(...n), Y = n.map((v) => v / l), X0 = [Y[1], -Y[0], 0], lx = Math.hypot(...X0), X = X0.map((v) => v / lx), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; A = turn(A, { c: c0, R: [X, Y, Z] });
  const wid = (s) => { const q = A.filter((p) => (s > 0 ? p.y > 2.4 : p.y < -2.4)); return q.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.z)), 0); }; if (wid(1) < wid(-1)) A = A.map((p) => ({ ...p, x: -p.x, y: -p.y })); // wide cap up
  const ys = A.map((p) => p.y); console.log('pore height', Math.min(...ys), Math.max(...ys), 'radius', Math.max(...A.map((p) => Math.hypot(p.x, p.z)))); for (let y = -5; y <= 5; y += 0.5) { const s = A.filter((p) => Math.abs(p.y - y) < 0.25); if (s.length) console.log(y, 'in', Math.min(...s.map((p) => Math.hypot(p.x, p.z))).toFixed(2), 'out', Math.max(...s.map((p) => Math.hypot(p.x, p.z))).toFixed(2)); }
  o.pore = blob(A, { step: 0.12, clip: (x, y, z) => z - 0.02 }); o['pore-front'] = blob(A, { step: 0.12, clip: (x, y, z) => 0.02 - z }); log('pore surface');
  put(o, 'thread', strand([[0.1, 10.4, 0.2], [0.1, 7, 0.2], [0, 3.500, 0.1], [0.1, 0, 0], [-0.1, -3, 0], [0.2, -6.500, 0.2], [1.2, -9.500, 0.4], [3.6, -11.800, 0.6]], { unit: 0.56, base: 1.15, thick: 0.75, twist: 0.5 }));
  const H = by(atoms('3UPU', { chains: 'AD' }), (p) => p.c), hx = axes(H.D), T = (L) => turn(L, hx).map((p) => ({ ...p, x: -p.y, y: p.x + 6.9 })); o['motor-protein'] = blob(T(H.A), { step: 0.11 });
  put(o, 'in', duplex([[-15.500, 20, -1], [-9.500, 17.4, 0], [-4.500, 17.6, 0], [-1, 14.4, 0], [0, 10.6, 0]], { unit: 0.34, thick: 1.1 })); put(o, 'off', strand([[0.8, 10.8, 0.6], [3.4, 12.2, 1], [6, 11.2, 1], [8.4, 12.8, 0.6], [10.8, 12, 0.4]], { unit: 0.5, base: 1.1, thick: 0.8, twist: 0.5 }));
  await write('seqmol-pore', o); log('pore');
}
if (on('membrane')) {
  const o = {}, r = seeded(9), heads = [], tails = []; const TOP = -1.6, TH = 3.9, HOLE = 3.75; // nm, lined up with the barrel
  for (let j = 0; j < 17; j++) for (let i = -34; i <= 34; i++) { const x = i * 0.8 + (j % 2) * 0.4, z = -j * 0.72 - 0.35; if (Math.hypot(x, z) < HOLE) continue; const w = 0.18 * Math.sin(x * 0.35 + z * 0.3) + 0.1 * (r() - 0.5); for (const s of [0, 1]) { const y = s ? TOP + w : TOP - TH + w; heads.push(ball([x, y, z], 0.42, 9)); if (j < 3 || Math.hypot(x, z) < HOLE + 0.9) for (const q of [-0.16, 0.16]) { const d = s ? -1 : 1; tails.push(tube([[x + q, y + d * 0.35, z, 0.1], [x + q + 0.12 * (r() - 0.5), y + d * 1.1, z, 0.1], [x + q * 1.4 + 0.2 * (r() - 0.5), y + d * 1.95, z, 0.09]], 5, 2)); } } }
  o.heads = join(...heads); o.tails = join(...tails); await write('seqmol-membrane', o); log('membrane');
}
if (on('well')) {
  // zero-mode waveguides: a thin metal film on glass with tiny wells; phi29 polymerase 2PYL sits on the glass (drawn larger than it is)
  const o = {}; const S = 100, cen = []; for (const [i, j] of [[0, 0], [-1, 0], [1, 0], [-0.5, -1], [0.5, -1], [0, -2], [-1, -2], [1, -2], [-1.5, -1], [1.5, -1]].slice(0, 8)) cen.push([i * S, j * S * 0.866]);
  const film = (x, y, z) => { let d = Math.max(Math.abs(x) - 150, -62 - y, y - 0, z - 0, -215 - z); for (const [a, b] of cen) d = smax(d, 34 - Math.hypot(x - a, z - b), 5); return d; }; o.film = surface(film, [-155, -66, -220], [155, 5, 5], 2.1); o.glass = box(0, -96, -107.5, 300, 33.500, 215, 2); o.spot = join(...cen.map(([x, z]) => turned([[30, -62], [30, -61], [13, -26], [12.500, -26]], [x, 0, z], [0, 0, 0], 40)));
  const d = dock('2PYL', 'Y', 'X', 'TTP'); o['phi-protein'] = blob(d.g.A, { step: 0.11 }); o['phi-template'] = blob(d.g.Y, { step: 0.09, r: 0.17 }); o['phi-primer'] = blob(d.g.X, { step: 0.09, r: 0.17 }); o['phi-dntp'] = blob(d.g.dntp, { step: 0.07, r: 0.22 });
  // the insert is closed at both ends (hairpins), so the enzyme can run round and round
  const T = d.top, arc = [T, [T[0] + 0.5, T[1] + 2, 0], [T[0] + 4.6, T[1] + 6, 0], [T[0] + 3, T[1] + 12.500, 0], [T[0] - 5, T[1] + 13.500, 0], [T[0] - 9, T[1] + 8.500, 0], [T[0] - 7.4, T[1] + 3.6, 0]]; put(o, 'bell', duplex(arc, { unit: 0.34, thick: 1.05 })); const e = arc.at(-1); put(o, 'loop', strand([[e[0] - 0.7, e[1], 0], [e[0] - 0.9, e[1] - 1.2, 0.2], [e[0] + 0.1, e[1] - 2.500, 0.3], [e[0] + 1.1, e[1] - 1.2, 0.2], [e[0] + 0.8, e[1], 0]], { unit: 0.45, base: 1, thick: 0.75 }));
  await write('seqmol-well', o); log('well');
}
if (on('blocks')) {
  // a stretch of genome as toy blocks: different ones on both sides, the same block nine times in the middle
  const o = {}, S = 24, N = 24, REP = [8, 17]; const brick = (x, y, z, k) => { const m = [box(x, y, z, S - 1.2, 17, 22, 2.6)]; for (const s of [-5, 5]) m.push(turned([[3.3, 0], [3.3, 2.6], [2.7, 3.2]], [x + s, y + 17, z], [0, 0, 0], 18)); void k; return m; };
  const kind = (i) => (i >= REP[0] && i < REP[1] ? 'r' : `u${i < REP[0] ? i : i - 9}`); const add = (pre, i, x, y, z) => (o[`${pre}-${kind(i)}`] ??= []).push(...brick(x, y, z)); const X = (i) => (i - N / 2 + 0.5) * S;
  for (let i = 0; i < N; i++) add('ref', i, X(i), 0, 0);
  for (const [i, n] of [[0, 2], [3, 2], [6, 2], [17, 2], [20, 3]]) for (let k = 0; k < n; k++) add('short', i + k, X(i + k), 0, 0);
  for (let i = 5; i < 21; i++) add('long', i, X(i), 0, 0);
  for (const k of Object.keys(o)) o[k] = join(...o[k]); o['one-r'] = join(...brick(-S / 2, 0, 0), ...brick(S / 2, 0, 0)); await write('seqmol-blocks', o);
}
if (on('crowd')) {
  // 181 clay figures (each stands for 1,000 people) and one alone
  const o = {}, r = seeded(77), one = (x, z, s = 1) => [turned([[7.5, 0], [8.4, 3], [6.6, 16], [8.2, 27], [7.4, 33], [3, 36], [2.6, 39]].map(([a, b]) => [a * s, b * s]), [x, 0, z], [0, 0, 0], 14), ball([x, 46 * s, z], 7.6 * s, 14)];
  let n = 0; for (let j = 0; n < 181; j++) for (let i = 0; i < 24 && n < 181; i++, n++) { const [b, h] = one((i - 11.5) * 24 + (j % 2) * 12 + 5 * (r() - 0.5), -j * 27 + 6 * (r() - 0.5), 0.92 + 0.16 * r()); (o[`body-${Math.floor(r() * 5)}`] ??= []).push(b); (o[`head-${Math.floor(r() * 3)}`] ??= []).push(h); }
  for (const k of Object.keys(o)) o[k] = join(...o[k]); const [b, h] = one(0, 0); o['solo-body'] = b; o['solo-head'] = h; await write('seqmol-crowd', o);
}
