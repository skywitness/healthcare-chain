// The cut-open cell of the 3D scene cell-cutaway → public/models/cell-cutaway.glb
//   node scripts/illustrations/scenes/cell-cutaway.mjs [organelles|molecules]      (no word = both, then pack)
// Organelles are sculpted (sculpt.mjs) and stand where the scene shows them: 1 unit = 0.25 micrometres, cell 17 × 15 micrometres, x right,
// y up, z towards the reader, who looks at the cut. Molecules come from RCSB PDB atoms (CC0) in nanometres; the scene enlarges them.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { atoms, blob } from '../shapes/molsurf.mjs';
import { capsule, directions, fbm, join, noise, place, seeded, smax, smin, surface, tube } from '../shapes/sculpt.mjs';
import { apply, carry, cross, helix, mean, unit } from '../shapes/onco-kit.mjs';
import { dock } from '../shapes/molkit.mjs';
import { balls, lighten, pack, paint } from './scene-kit.mjs';
const t0 = Date.now(), log = (s) => console.log(`— ${s}`, ((Date.now() - t0) / 1000).toFixed(1), 's'), only = process.argv[2], out = {}, info = {};
const add = (a, b, k = 1) => a.map((q, i) => q + b[i] * k), sub = (a, b) => add(a, b, -1), lerp = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), v = (p) => [p.x, p.y, p.z], r2 = (p) => p.map((q) => +q.toFixed(2)), clamp = (x) => Math.max(0, Math.min(1, x));

/* ── the plan of the cell; the scene repeats HALF, wall() and front() for the membrane ── */
export const HALF = [34, 30.5, 30], N = [-7, 4, -3], RN = 12, NCUT = unit([-0.42, 0.6, 0.68]), NOFF = 3.4;
const wall = (x, y, z) => { const [a, b, c] = unit([x, y, z]); return (1 / Math.hypot(a / HALF[0], b / HALF[1], c / HALF[2])) * (1 + 0.022 * Math.sin(4.3 * a + 1) * Math.sin(3.7 * b + 2.1) * Math.cos(3.1 * c)); };
const cached = async (name, make) => { // sculpting takes a while: keep each part between runs
  const D = 'research/evidence/anatomy/shapes/cutaway/', f = `${D}${name}.json`; mkdirSync(D, { recursive: true });
  if (existsSync(f) && !(process.env.AGAIN ?? '').split(',').includes(name)) return JSON.parse(readFileSync(f, 'utf8'));
  const m = await make(), n = (A) => Array.from(A, (q) => +q.toFixed(3)); writeFileSync(f, JSON.stringify({ P: n(m.P), N: n(m.N), I: Array.from(m.I) })); log(`${name}: ${m.I.length / 3} raw`); return JSON.parse(readFileSync(f, 'utf8'));
};
const cloud = (m, every = 3) => { const o = []; for (let i = 0; i < m.P.length; i += 3 * every) o.push([m.P[i], m.P[i + 1], m.P[i + 2]]); return o; };
const big = { cell: 0.42, r: 0.42, reach: 6 };

if (only !== 'molecules') {
  /* nucleus: two membranes that meet at the pores, cut by a plane that looks up to the left */
  const PORES = directions(150).map((d, i) => unit(add(d, [0.05 * Math.sin(i * 2.1), 0.05 * Math.cos(i * 1.3), 0.05 * Math.sin(i)]))), HOLE = 0.62;
  const inN = (x, y, z) => [x - N[0], y - N[1], z - N[2]], cutN = (q) => dot(q, NCUT) - NOFF - 0.35 * noise(q[0] * 0.35, q[1] * 0.35, q[2] * 0.35);
  const env = await cached('envelope', () => surface((x, y, z) => {
    const q = inN(x, y, z), r0 = len(q); if (r0 < 9.6 || r0 > 13.2) return 1.5; const c = cutN(q); if (c > 1) return c; const r = r0 - 0.25 * noise(x * 0.2, y * 0.2, z * 0.2), u = q.map((k) => k / r0);
    let d = Math.min(Math.abs(r - RN) - 0.27, Math.abs(r - RN + 1.15) - 0.27), p = 9; for (const e of PORES) { const s = e[0] * u[0] + e[1] * u[1] + e[2] * u[2]; if (s > 0.99) p = Math.min(p, Math.acos(Math.min(1, s)) * RN); }
    if (p < 1.6) { d = smin(d, Math.max(Math.abs(r - RN + 0.57) - 0.84, p - HOLE - 0.34), 0.25); d = smax(d, HOLE - p, 0.2); } return smax(d, c, 0.2);
  }, [N[0] - 13, N[1] - 13, N[2] - 13], [N[0] + 13, N[1] + 13, N[2] + 13], 0.2));
  const inside = (p) => clamp((RN - 0.55 - len(sub(p, N))) / 0.1); for (const [k, n] of [['envelope', 9000], ['envelope-lo', 3200]]) out[k] = { mesh: paint(lighten(env, n, k === 'envelope' ? 0.02 : 0.06), { ...big, solid: cloud(env, 6), tint: inside, reach: 4 }) };
  info.pores = PORES.filter((d) => dot(d, NCUT) * RN < NOFF - 1.4).map((d) => r2(d)); info.nucleus = N;
  { const c = add(N, [-4.7, -3.2, 1.9]), m = surface((x, y, z) => Math.hypot(x - c[0], (y - c[1]) * 1.08, z - c[2]) - 3.1 - 1.1 * fbm(x * 0.7, y * 0.7, z * 0.7, 3), add(c, [-4.4, -4.4, -4.4]), add(c, [4.4, 4.4, 4.4]), 0.22); out.nucleolus = { mesh: paint(lighten(m, 900, 0.06), { ...big, cell: 0.25, r: 0.25, reach: 2.4, tint: (p) => clamp(0.5 + 1.6 * fbm(p[0] * 0.9, p[1] * 0.9 + 4, p[2] * 0.9, 2)) }), at: r2(c) }; }
  log('nucleus');

  /* rough endoplasmic reticulum: flat sacs in shells round the nucleus, cut open at the front; tubes at the far end; the first sac runs into the outer nuclear membrane */
  const SAC = [[-150, -8, 4.6], [-140, -4, 3.6], [-126, -14, 2.8], [-112, -22, 1.8]], rad = Math.PI / 180;
  const sacs = (x, y, z) => { // distance to the middle layer of the nearest sac, flattened ends included, and the front cut of that sac
    const [a, b, c] = inN(x, y, z), r = Math.hypot(a, b, c), h = Math.atan2(b, a); let best = [9, 9];
    SAC.forEach(([h0, h1, f], i) => {
      const R = 14.35 + i * 2.25, w = 0.42 * Math.sin(5 * h + i * 1.7 + 0.22 * z) + 0.3 * Math.sin(9 * h - 0.4 * z + i), side = Math.max(h0 * rad - h, h - h1 * rad) * R + 0.9 * Math.sin(z * 0.45 + i * 2), deep = -11.5 + i * 1.6 + 1.2 * Math.sin(6 * h + i) - z, off = Math.hypot(Math.max(0, side + 0.8), Math.max(0, deep + 0.8)), rr = Math.abs(r - R - w);
      const s = Math.hypot(rr * (1 - 0.18 * clamp(off)), off); if (s < best[0]) best = [s, z - f - 0.7 * Math.sin(4.5 * h + i * 2.2)];
    }); return best;
  };
  const TUBES = (() => { const r = seeded(23), L = []; const grow = (p, d, n) => { const q = add(p, d, 3.4 + 1.2 * r()); L.push([p, q]); if (n) { grow(q, unit(add(d, [r() - 0.5, r() - 0.5, r() - 0.6], 1.3)), n - 1); if (r() > 0.45) grow(q, unit(add(d, [r() - 0.5, r() - 0.5, r() - 0.6], 1.9)), n - 1); } }; grow([10.5, -1.6, -4], unit([0.6, 0.5, -0.62]), 3); grow([-19, -9, -6], unit([-0.6, -0.1, -0.5]), 2); return L; })();
  const neck = [add(N, unit([0.3, -0.9, -0.1]).map((q) => q * 11.6)), add(N, unit([0.45, -0.85, -0.1]).map((q) => q * 14.4))];
  const er = await cached('er', () => surface((x, y, z) => {
    if (z > 6.5) return 1; const [s, cut] = sacs(x, y, z); let o = s - 0.66, i = s - 0.33; for (const [a, b] of TUBES) { const c = capsule(x, y, z, a, b, 0); if (c < 2) { o = smin(o, c - 0.62, 0.7); i = smin(i, c - 0.32, 0.5); } } const c = capsule(x, y, z, ...neck, 0); if (c < 2) { o = smin(o, c - 0.8, 0.9); i = smin(i, c - 0.44, 0.7); }
    return smax(smax(o, -i, 0.1), cut, 0.16);
  }, [-31, -20, -17], [24, 12, 7], 0.22));
  const lumen = (p) => { const s = sacs(...p)[0]; let i = s; for (const [a, b] of TUBES) i = Math.min(i, capsule(...p, a, b, 0)); return +(i < 0.5); };
  for (const [k, n] of [['er', 13200], ['er-lo', 4600]]) out[k] = { mesh: paint(lighten(er, n, k === 'er' ? 0.03 : 0.08), { ...big, solid: [...cloud(er, 7), ...cloud(env, 14)], tint: lumen }) };
  { // ribosomes sit on the outside of the sacs, on their flat faces and near the cut
    const r = seeded(77), T = er.I.length / 3, P = [], seat = (k) => [0, 1, 2].map((j) => er.P[k * 3 + j]), up = (k) => [0, 1, 2].map((j) => er.N[k * 3 + j]);
    for (let t = 0; t < 60000 && P.length < 760; t++) { const k = er.I[3 * Math.floor(r() * T)], p = seat(k), n = up(k); if (lumen(p) || sacs(...p)[0] > 0.9 || sacs(...p)[1] > -0.3 || p[2] < -6 || Math.abs(dot(unit(inN(...p)), n)) < 0.8) continue; const q = add(p, n, 0.3); if (P.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > 0.95)) P.push([...q, ...n]); }
    info.ribosomes = P.flatMap((p) => [...p.slice(0, 3).map((q) => Math.round(q * 20)), ...p.slice(3).map((q) => Math.round(q * 20))]); console.log('ribosomes on the ER', P.length);
  } log('endoplasmic reticulum');

  /* Golgi apparatus: a stack of bent, slightly ragged plates with swollen rims. Local frame: y runs from the side near the ER to the side near the membrane */
  const golgi = await cached('golgi', () => surface((x, y, z) => {
    const h = Math.atan2(z, x), p = Math.hypot(x * 0.86, z * 1.62); let d = 9; for (let i = 0; i < 6; i++) {
      const R = [5.2, 6.4, 7, 7, 6.3, 5.1][i] + 0.5 * Math.sin(3 * h + i * 1.9) + 0.35 * Math.sin(7 * h + i), y0 = (i - 2.5) * 1.62 + 0.034 * p * p + 0.14 * Math.sin(2 * h + i), rim = Math.exp(-(((p - R + 0.5) / 0.7) ** 2)), t = 0.27 + 0.34 * rim; let q = Math.hypot(Math.max(0, p - R + 0.6), 1) - 1; q = smax(Math.abs(y - y0) - t, p - R, 0.7) + q * 0; d = Math.min(d, q);
      for (let k = 0; k < 4; k++) { const a = i * 2.3 + k * 1.57 + 0.4 * Math.sin(i * k), c = [Math.cos(a) * (R + 0.5) / 0.86, 0, Math.sin(a) * (R + 0.5) / 1.62]; if ((i + k) % 2 === 0) d = smin(d, Math.hypot(x - c[0], y - y0, z - c[2]) - 0.72, 0.6); }
    } return d;
  }, [-10, -5.6, -6.4], [10, 8, 6.4], 0.19));
  for (const [k, n] of [['golgi', 6900], ['golgi-lo', 2200]]) out[k] = { mesh: paint(lighten(golgi, n, 0.05), { ...big, cell: 0.32, r: 0.32, solid: cloud(golgi, 5), reach: 4, tint: (p) => clamp((p[1] - 0.034 * Math.hypot(p[0], p[2]) ** 2 + 4.8) / 9.6) }) };
  log('Golgi');

  /* a mitochondrion cut lengthwise: outer membrane, folded inner membrane, the room inside. Local frame: long axis x, cut at z = 0 */
  const bow = (x) => 0.55 * Math.cos(x * 0.24) - 0.3, body = (x, y, z, r) => capsule(x, y - bow(x), z, [-4.6, 0, 0], [4.6, 0, 0], r) - 0.09 * noise(x * 0.6, y * 0.6, z * 0.6), folds = (() => { const r = seeded(9); return Array.from({ length: 13 }, (_, i) => ({ x: -6.9 + i * 1.15, up: i % 2 ? 1 : -1, len: 4.1 + 1.1 * r(), k: 0.16 * (r() - 0.5), w: 0.13 + 0.05 * r() })); })();
  const crista = (x, y, z) => { let d = 9; for (const s of folds) { const t = (y - bow(x)) * s.up + 3.2, u = x - s.x - s.k * t - 0.16 * Math.sin(t * 1.5 + s.x) - 0.12 * Math.sin(z * 1.4 + s.x * 2); if (Math.abs(u) < 1.2) d = Math.min(d, smax(Math.abs(u) - s.w - 0.13 * Math.exp(-((t - s.len + 0.3) ** 2) / 0.12), t - s.len, 0.3)); } return d; };
  const mito = await cached('mito', () => surface((x, y, z) => {
    const o = body(x, y, z, 3.5); if (o > 0.6) return o; const skin = smax(o, -body(x, y, z, 3.12), 0.1), inner = smax(body(x, y, z, 2.95), -body(x, y, z, 2.66), 0.1), room = smax(body(x, y, z, 2.8), z + 1.15 + 0.12 * noise(x * 1.1, y * 1.1, 2), 0.2), fold = smax(crista(x, y, z), body(x, y, z, 2.8), 0.1);
    return Math.min(smax(skin, z - 0.05, 0.12), smax(smin(inner, fold, 0.35), z + 0.12, 0.12), room, smax(body(x, y, z, 3.3), z + 1.45, 0.1)); // nothing hollow behind the part that shows
  }, [-8.6, -4.4, -3.9], [8.6, 4.4, 0.6], 0.125));
  { const kind = (p) => (body(...p, 3.12) > -0.06 ? 0 : p[2] < -0.7 && crista(...p) > 0.12 && body(...p, 2.66) < -0.08 ? 2 : 1), o = { ...big, cell: 0.2, r: 0.2, solid: cloud(mito, 5), reach: 2.6, tint: (p) => +(kind(p) === 1), mark: (p) => +(kind(p) === 2) };
    for (const [k, n] of [['mito', 8200], ['mito-lo', 1400]]) out[k] = { mesh: paint(lighten(mito, n, k === 'mito' ? 0.02 : 0.08), o) };
    const knobs = [], r = seeded(5); for (let t = 0; t < 30000 && knobs.length < 230; t++) { const s = folds[Math.floor(r() * 13)], q = 0.5 + (s.len - 0.7) * r(), z = -0.25 - 0.8 * r(), e = r() < 0.5 ? 1 : -1, y = (q - 3.2) * s.up, X = s.x + s.k * q + 0.16 * Math.sin(q * 1.5 + s.x) + 0.12 * Math.sin(z * 1.4 + s.x * 2) + e * (s.w + 0.13), Y = y + bow(X); if (body(X, Y, z, 2.6) > -0.1) continue; if (knobs.every((k) => Math.hypot(k[0] - X, k[1] - Y, k[2] - z) > 0.3)) knobs.push([X, Y, z]); } info.knobs = knobs.flatMap((k) => k.map((q) => Math.round(q * 50))); }
  { const m = surface((x, y, z) => body(x, y, z, 3.1) - 0.16 * Math.sin(x * 2.3 + 0.4 * Math.sin(y)), [-8.6, -4.4, -3.9], [8.6, 4.4, 3.9], 0.3); out.bean = { mesh: paint(lighten(m, 320, 0.1), { ...big }) }; }
  log('mitochondria');

  /* lysosome: one membrane, opened towards the reader; scraps and granules of glycogen that wait to be taken apart. Local frame, radius 4 */
  const LC = unit([-0.25, 0.5, 0.83]);
  const lyso = await cached('lysosome', () => surface((x, y, z) => { const r = Math.hypot(x, y, z) - 0.22 * noise(x * 0.5, y * 0.5, z * 0.5), c = dot([x, y, z], LC) - 0.7 - 0.25 * noise(x * 0.8, y * 0.8, 3); return smax(Math.abs(r - 3.85) - 0.3, c, 0.16); }, [-4.6, -4.6, -4.6], [4.6, 4.6, 4.6], 0.16));
  for (const [k, n] of [['lysosome', 2400], ['lysosome-lo', 900]]) out[k] = { mesh: paint(lighten(lyso, n, 0.06), { ...big, cell: 0.25, r: 0.25, reach: 3, solid: cloud(lyso, 4), tint: (p) => clamp((3.85 - len(p)) / 0.1) }) };
  { const r = seeded(31), L = []; for (let t = 0; t < 4000 && L.length < 7; t++) { const p = [6 * (r() - 0.5), 6 * (r() - 0.5), 6 * (r() - 0.5)]; if (len(p) < 2.7 && dot(p, LC) < -0.2 && L.every((q) => len(sub(p, q)) > 1.9)) L.push(p); }
    const m = join(...L.map((p, i) => surface((x, y, z) => { const q = [x - p[0], y - p[1], z - p[2]]; return (i % 2 ? Math.hypot(q[0], q[1] * 1.5, q[2]) : Math.hypot(q[0] * 1.4, q[1], q[2])) - 0.75 - 0.6 * fbm(x * 1.3 + i, y * 1.3, z * 1.3, 2); }, add(p, [-1.4, -1.4, -1.4]), add(p, [1.4, 1.4, 1.4]), 0.18))); out.scraps = { mesh: paint(lighten(m, 900, 0.1), { ...big, cell: 0.2, r: 0.2, reach: 1.6 }) }; }
  { const m = surface((x, y, z) => Math.hypot(x, y, z) - 1 - 0.14 * fbm(x * 1.9, y * 1.9, z * 1.9, 2), [-1.3, -1.3, -1.3], [1.3, 1.3, 1.3], 0.16); out.bubble = { mesh: paint(lighten(m, 260, 0.1), { cell: 0.2, r: 0.2, reach: 0.6 }) }; }
  log('lysosome');

  /* centrosome: two short barrels of nine triplets, at right angles; thin filaments (actin) under the membrane */
  { const barrel = (at, rot) => place(join(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * Math.PI; return join(...[0, 1, 2].map((k) => { const R = 0.8 + 0.2 * k, b = a + 0.22 * k; return tube([[R * Math.cos(b), -1.25, R * Math.sin(b), 0.13], [R * Math.cos(b), 1.25, R * Math.sin(b), 0.13]], 5, 1); })); })), at, rot); out.centrosome = { mesh: paint(join(barrel([0, 0, 0], [20, 0, 25]), barrel([1.9, -1.4, 0.6], [80, 20, 0])), { ...big, cell: 0.15, r: 0.15, reach: 1.2 }) }; }
  { const r = seeded(8), T = []; for (let i = 0; i < 74; i++) { const h = r() * 2 * Math.PI, z0 = -9 * r() ** 1.5, d = unit([Math.cos(h), Math.sin(h), 0]), k = r() < 0.5 ? 1 : -1, L = 0.1 + 0.16 * r(), P = [0, 0.5, 1].map((t) => { const a = h + k * L * t, q = [Math.cos(a), Math.sin(a), 0], z = z0 + 3 * (r() - 0.5) * t, R = wall(q[0] * 30, q[1] * 30, z) - 2.2 - 1.3 * r(); const e = unit([q[0] * R, q[1] * R, z]); return [...e.map((x) => x * R), 0.09]; }); if (d[1] < -0.2 || z0 < 0.5) T.push(tube(P, 3, 2)); } out.actin = { mesh: paint(join(...T), { cell: 0.3, r: 0.1, reach: 0.8 }) }; }
  log('fibres');
}

/* ── molecules, in nanometres ── */
if (only !== 'organelles') {
  const O = [0, 0, 0], from0 = (A, c) => A.map((p) => ({ ...p, x: p.x - c[0], y: p.y - c[1], z: p.z - c[2] })), of = (A, c, a = -1e9, b = 1e9) => A.filter((p) => c.includes(p.c) && p.r >= a && p.r <= b), ca = (A, c) => A.filter((p) => p.c === c && p.a === 'CA');
  /** turn A so that `y` points up and `z` as far as possible to the reader; c becomes the origin */
  const stand = (A, y, z, c) => { const Y = unit(y), X = unit(cross(Y, z)); return carry(A, { R: [X, Y, cross(X, Y)], a: c, b: O }); };
  /** lay chain ca of A over chain cb of B by their sequences */
  const lay = (A, c1, B, c2) => { const k = (L) => L.map((p) => ({ p: v(p), n: p.a, r: p.m, i: p.r, c: p.c })), M = dock(k(A), c1, k(B), c2); return { R: M.R, a: O, b: M.t, off: M.off }; };
  const part = (A, tris, o = {}, p = {}) => paint(lighten(blob(A, { step: 0.16, r: 0.24, soft: 1.3, ...o }), tris, 0.06), { solid: A, ...p }), drug = (A, tris = 260, r = 0.17) => paint(lighten(blob(A, { step: 0.05, r, soft: 2.2 }), tris, 0.1), { solid: A, r: 0.12, cell: 0.08, reach: 0.7 });

  /** the part and a light copy for weak machines */
  const both = (name, A, tris, lo, o, p) => { out[name] = { mesh: part(A, tris, o, p) }; out[`${name}-lo`] = { mesh: part(A, lo, { step: 0.28, r: 0.36, ...o }, p) }; };
  /** of the directions D the one from which most of the drug L can be seen past the protein K → [atoms seen, direction] */
  const view = (L, K, D) => { let best = [-1]; for (const d of D) { let s = 0; for (const q of L) if (!K.some((p) => { const w = sub(v(p), v(q)), t = dot(w, d); return t > 0 && len(w) ** 2 - t * t < 0.045; })) s++; if (s > best[0]) best = [s, d]; } return best; };
  /** without the few atoms of K that stand between the reader (direction d) and the drug L: a window into the pocket */
  const window = (L, K, d, r = 0.34) => K.filter((p) => !L.some((q) => { const w = sub(v(p), v(q)), t = dot(w, d); return t > 0.1 && Math.sqrt(Math.max(0, len(w) ** 2 - t * t)) < r + 0.22 * t; }));
  const around = (axis) => { const a = unit(axis), u = unit(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(a, u); return Array.from({ length: 90 }, (_, i) => add(u.map((q) => q * Math.cos(i * 0.0698)), w, Math.sin(i * 0.0698))); };
  const stem = paint(lighten(helix([0, 0.3, 0], [0.2, -4.6, 0], 0.42, 0.44), 260, 0.1), { r: 0.15 }); // the stretch that crosses the membrane
  { // HER2 (outer part) with trastuzumab: 1N8Z; the rest of the antibody from a whole human IgG1, 1HZH. Origin = where HER2 enters the membrane, y = away from the cell
    const S = atoms('1N8Z'), H2 = of(S, 'C'), G = carry(atoms('1HZH'), lay(atoms('1HZH'), 'H', S, 'B')), foot = v(ca(S, 'C').at(-1)), up0 = unit(sub(mean(H2), foot)), AB = of(G, 'HLKM');
    let best = [-1e9]; for (const d of directions(900)) { if (dot(d, up0) < 0.72) continue; const low = Math.min(...AB.filter((_, i) => i % 9 === 0).map((p) => dot(sub(v(p), foot), d))), s = Math.min(low, 2) + 2.2 * dot(d, up0); if (s > best[0]) best = [s, d, low]; } console.log('antibody stands', best[2].toFixed(1), 'nm above the membrane');
    const side = sub(mean(AB), foot), z = unit(cross(side, best[1])), put = (A) => stand(A, best[1], z, foot), h = put(H2), a = put(AB), c = mean(a);
    out.her2 = { mesh: join2(part(h, 1500), stem) }; out.igg = { mesh: part(from0(a, c), 2100, {}, { tint: (_, p) => +(!!p && 'LM'.includes(p.c)) }), at: r2(c) }; console.log('antibody', out.igg.at);
    out['igg-lo'] = { mesh: part(from0(a, c), 800, { step: 0.26, r: 0.34 }, { tint: (_, p) => +(!!p && 'LM'.includes(p.c)) }) }; out['her2-lo'] = { mesh: part(h, 420, { step: 0.3, r: 0.36 }) };
  }
  { // GLP-1 receptor with semaglutide, 7KI0 as laid into a membrane by OPM (z = away from the cell)
    const S0 = atoms('opm-7ki0').map((p) => ({ ...p, y: p.z, z: -p.y })), S = stand(S0, [0, 1, 0], view(of(S0, 'P'), of(S0, 'R'), around([0, 1, 0]))[1], O), R = of(S, 'R'), P = of(S, 'P'); out.glp1r = { mesh: part(R, 1300) }; out['glp1r-lo'] = { mesh: part(R, 380, { step: 0.3, r: 0.36 }) }; out.sema = { mesh: part(P, 420, { step: 0.12 }), at: r2(mean(P)) }; console.log('semaglutide at', out.sema.at);
  }
  { // EGFR: outer part (3NJP) over its kinase (4ZAU) with osimertinib; ABL kinase with imatinib (1IEP). The drug looks at the reader
    const E = of(atoms('3NJP'), 'A'), f = v(ca(E, 'A').at(-1)), e = stand(E, sub(mean(E), f), [0.3, 0.2, 1], f); out.egfr = { mesh: join2(part(e, 900, { step: 0.22, r: 0.3 }), stem) };
    for (const [k, id, lig, n] of [['kinase', '4ZAU', 'YY3', 1700], ['abl', '1IEP', 'STI', 1700]]) {
      const A = atoms(id, { chains: 'A', het: [lig] }), L = A.filter((p) => p.m === lig), K = A.filter((p) => p.m !== lig), c = mean(K), best = view(L, K, directions(700));
      const lobe = sub(mean(K.filter((p) => p.r < (k === 'kinase' ? 790 : 315))), c), M = stand(A, lobe, best[1], c); console.log(k, 'shows', best[0], 'of', L.length, 'atoms of its drug'); both(k, window(M.filter((p) => p.m === lig), M.filter((p) => p.m !== lig), [0, 0, 1], 0.26), n, 650, { step: 0.13, r: 0.21 }, { mark: ([x, y, z], a) => { const q = M.filter((p) => p.m === lig); let d = 9; for (const p of q) d = Math.min(d, Math.hypot(p.x - x, p.y - y, p.z - z)); return clamp((0.62 - d) / 0.2); } }); const D = M.filter((p) => p.m === lig), at = mean(D); out[`${k}-drug`] = { mesh: drug(from0(D, at), 420), at: r2(at) }; if (k === 'kinase') out.pill = { mesh: drug(from0(D, at), 130) };
    }
  }
  { // tubulin pair with taxol, 1JFF. x = away from the axis of the microtubule, y = along it; the drug sits on the inside
    const S = atoms('1JFF', { het: ['TA1'] }), T = S.filter((p) => p.m === 'TA1'), P = S.filter((p) => p.m !== 'TA1' && p.m.length === 3), A = mean(of(P, 'A')), B = mean(of(P, 'B')), c = mean(P), Y = unit(sub(B, A)), t = sub(mean(T), B), X = unit(add(t, Y, -dot(t, Y))).map((q) => -q), R = [X, Y, cross(X, Y)], M = carry(S, { R, a: c, b: O }), D = M.filter((p) => p.m === 'TA1');
    for (const [k, n] of [['tubulin', 130], ['tubulin-lo', 64]]) out[k] = { mesh: part(M.filter((p) => p.m.length === 3 && p.m !== 'TA1'), n, { step: n > 99 ? 0.4 : 0.7, r: n > 99 ? 0.48 : 0.7, soft: 1.1 }, { tint: (_, p) => +(!!p && p.c === 'B') }) }; out.taxol = { mesh: drug(from0(D, mean(D)), 80), at: r2(mean(D)) }; console.log('pair', (2 * len(sub(B, A))).toFixed(1), 'nm long; taxol at', out.taxol.at);
  }
  { // Argonaute2 with guide and target, 9CMP
    const S = atoms('9CMP'), P = of(S, 'A'), G = of(S, 'G'), T = of(S, 'T'), p = (c) => S.filter((q) => q.c === c && q.a === 'P').sort((a, b) => a.r - b.r).map(v), t = p('T'), X = unit(sub(t.at(-1), t[0])), c = mean([...G, ...T]), z = sub(c, mean(P)), Y = unit(cross(z, X)), M = (A) => stand(A, Y, z, mean(P));
    both('ago', M(P), 1900, 650); out.guide = { mesh: part(M(G), 620, { step: 0.12, r: 0.2 }) }; out.target = { mesh: part(M(T), 480, { step: 0.12, r: 0.2 }), ends: [M(T).filter((q) => q.a === 'P').sort((a, b) => a.r - b.r)].flatMap((L) => [r2(v(L[0])), r2(v(L.at(-1)))]) }; console.log('target RNA ends', out.target.ends);
  }
  { // PARP-1 on a broken end of DNA, 4DQY, with olaparib from 5DS3 laid into its catalytic part
    const S = atoms('4DQY').filter((p) => 'ABCMN'.includes(p.c)), D = atoms('5DS3', { chains: 'A', het: ['09L'] }), T = lay(D, 'A', S, 'C'), L = carry(D, T).filter((p) => p.m === '09L'), dna = of(S, 'MN'), P = of(S, 'ABC'), ps = dna.filter((p) => p.a === 'P'), c = mean(P), far = ps.reduce((m, p) => (len(sub(v(p), c)) > len(sub(v(m), c)) ? p : m)), X = unit(sub(v(far), mean(ps))), [seen, Z] = view(L, P, around(X)); console.log('olaparib fit', T.off.toFixed(2), 'nm, seen', seen, 'of', L.length);
    const Y = cross(Z, X), M = (A) => carry(A, { R: [X, Y, Z], a: c, b: O }); both('parp', window(M(L), M(P), [0, 0, 1]), 1900, 800, { step: 0.18, r: 0.25 }); out['parp-dna'] = { mesh: part(M(dna), 560, { step: 0.14, r: 0.22 }, { tint: (_, p) => +(!!p && p.c === 'N') }), end: r2(v(M([far])[0])) }; const d = M(L); out.olaparib = { mesh: drug(from0(d, mean(d))), at: r2(mean(d)) };
  }
  { // Cas9 with guide RNA and DNA, 4UN3; the DNA groove faces the reader
    const S = atoms('4UN3'), P = of(S, 'B'), G = of(S, 'A'), D = of(S, 'CD'), c = mean(P), z = sub(mean([...G, ...D]), c), y = sub(mean(G), mean(D)), M = (A) => stand(A, y, z, c); both('cas9', M(P), 2200, 700, { step: 0.2, r: 0.28 }); out['cas9-rna'] = { mesh: part(M(G), 560, { step: 0.17, r: 0.27 }) }; out['cas9-dna'] = { mesh: part(M(D), 620, { step: 0.14, r: 0.22 }, { tint: (_, p) => +(!!p && p.c === 'D') }) };
  }
  { // the shell of AAV2, 1LP3
    const W = atoms('1LP3', { biomt: true }), c = mean(W), A = from0(W, c).filter((p) => len(v(p)) > 9.4); console.log('AAV proteins', new Set(W.map((p) => p.n)).size, 'middle', r2(c)); for (const [k, n] of [['aav', 1200], ['aav-lo', 560]]) out[k] = { mesh: paint(lighten(blob(A, { step: 0.45, r: 0.5, soft: 1 }), n, 0.08), { solid: A.filter((_, i) => i % 3 === 0), tint: (p) => clamp((len(p) - 10.6) / 2.7), r: 0.3, cell: 0.24 }) };
  }
  { const S = atoms('5NN8', { chains: 'A' }), c = mean(S); both('gaa', from0(S, c), 900, 300, { step: 0.22, r: 0.3 }); } // acid alpha-glucosidase, the enzyme that is missing in Pompe disease
  { // CFTR with the three drugs of Trikafta, 8EIQ; y = away from the cell, origin in the middle of the membrane (between its lipids)
    const L = ['VX7', 'WJX', 'CV6'], S = atoms('8EIQ', { chains: 'A', het: [...L, 'CLR', 'D12'] }), P = S.filter((p) => ![...L, 'CLR', 'D12'].includes(p.m)), tm = mean(P.filter((p) => (p.r > 76 && p.r < 370) || (p.r > 855 && p.r < 1165))), nb = mean(P.filter((p) => (p.r > 390 && p.r < 640) || (p.r > 1205 && p.r < 1430))), Y = unit(sub(tm, nb)), h = P.filter((p) => p.a === 'CA').map((p) => dot(v(p), Y)), top = Math.max(...h), D = S.filter((p) => L.includes(p.m)), [seen, z] = view(D, P, around(Y)), c = add(mean(P), Y, top - 3.1 - dot(mean(P), Y)); // the outer loops of CFTR hardly leave the membrane
    const M = stand(S, Y, z, c), Q = M.filter((p) => !L.includes(p.m) && p.m !== 'CLR' && p.m !== 'D12'); both('cftr', window(M.filter((p) => L.includes(p.m)), Q, [0, 0, 1], 0.24), 1400, 550, { step: 0.2, r: 0.28 }); out['cftr-drug'] = { mesh: join2(...L.map((k) => drug(M.filter((p) => p.m === k), 200, 0.27))) }; console.log('CFTR drugs seen', seen, 'of', D.length, 'from', Math.min(...Q.map((p) => p.y)).toFixed(1), 'to', Math.max(...Q.map((p) => p.y)).toFixed(1));
  }
  { // ribosome, 5LZS: messenger RNA runs along x, the small half lies below; tint = small half (as in aav-capsid.mjs)
    const small = new Set('AA CC DD HH KK LL NN OO QQ RR SS TT UU VV WW XX YY ZZ aa ee ff gg dd cc PP 9 BB EE FF GG II JJ MM bb'.split(' ')), R0 = atoms('5LZS', { cif: true }), m = R0.filter((q) => q.c === 'hh' && q.a === 'P').sort((a, b) => a.r - b.r).map(v), body = R0.filter((q) => !['hh', 'jj', 'ii', '4', '2', '3'].includes(q.c)), cb = mean(body), X = unit(sub(m.at(-1), m[0])), up = sub(mean(body.filter((q) => !small.has(q.c))), mean(body.filter((q) => small.has(q.c)))), U = unit(add(up, X, -dot(up, X))), B = { R: [X, U, cross(X, U)], a: cb, b: O }, S = carry(body, B);
    for (const [k, n] of [['ribo', 2000], ['ribo-lo', 900]]) out[k] = { mesh: paint(lighten(blob(S, { step: 0.7, r: 0.6, soft: 1.15 }), n, 0.06), { solid: S.filter((_, i) => i % 3 === 0), r: 0.4, cell: 0.35, reach: 7, tint: (_, a) => +(!!a && small.has(a.c)) }) }; out.ribo.rna = [m[0], m.at(-1)].map((q) => r2(apply(B, q)));
  }
  { const D = JSON.parse(readFileSync('research/evidence/pdb/deruxtecan.json')).atoms.filter((a) => a.k === 'drug').map((a) => ({ x: a.p[0], y: a.p[1], z: a.p[2], e: a.e })), c = mean(D); out.payload = { mesh: drug(from0(D, c), 90) }; } // the drug that trastuzumab deruxtecan lets go
  log('molecules');
}
/** painted meshes in one part */
function join2(...ms) { const m = join(...ms); m.C = new Uint8Array(ms.flatMap((q) => [...q.C])); return m; }
if (!only) await pack('cell-cutaway', out, info, 11); else for (const k in out) console.log(k, out[k].mesh.I.length / 3);
log('done');
