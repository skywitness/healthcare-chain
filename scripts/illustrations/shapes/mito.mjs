// The mitochondrial genome, an opened mitochondrion and the inside of a dividing cell → shapes/mito.glb     node scripts/illustrations/shapes/mito.mjs
// Ring: NC_012920.1, 16,569 letters, position 1 at the top, clockwise; gene borders from NCBI / Ensembl. Its thickness and number of turns are schematic.
import { capsule, ellipsoid, fbm, join, noise, place, seeded, smax, smin, sphere, surface, tube, write } from './sculpt.mjs';
const parts = {}, L = 16569, TAU = Math.PI * 2;
const G = { rrna: [[648, 1601], [1671, 3229]], cx1: [[3307, 4262], [4470, 5511], [10059, 10404], [10470, 10759], [10760, 12137], [12337, 14148], [14149, 14673]], cx3: [[14747, 15887]], cx4: [[5904, 7445], [7586, 8269], [9207, 9990]], atp: [[8366, 9206]],
  trna: [[577, 647], [1602, 1670], [3230, 3304], [4263, 4331], [4332, 4400], [4402, 4469], [5512, 5579], [5587, 5655], [5657, 5729], [5761, 5825], [5826, 5891], [7446, 7514], [7518, 7585], [8295, 8364], [9991, 10058], [10405, 10469], [12138, 12206], [12207, 12265], [12266, 12336], [14674, 14742], [15888, 15953], [15956, 16023]], control: [[16030, L + 570]] };
{
  const R = 80, at = (bp, q = R, z = 0) => { const a = (bp / L) * TAU; return [q * Math.sin(a), q * Math.cos(a), z]; };
  const arc = (a, b, rad) => { const n = Math.max(3, Math.ceil((b - a) / 90)); return tube(Array.from({ length: n + 1 }, (_, i) => [...at(a + ((b - a) * i) / n), i === 0 || i === n ? rad * 0.8 : rad]), 20, 3); };
  for (const [k, v] of Object.entries(G)) parts[`ring-${k}`] = join(...v.map(([a, b]) => arc(a + 14, b - 14, k === 'trna' ? 9.4 : k === 'control' ? 5.4 : 8)));
  parts['ring-core'] = tube(Array.from({ length: 181 }, (_, i) => [...at((i / 180) * L), 3.4]), 12, 2);
  const turns = 46, n = turns * 14, bb = (o) => tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * turns * TAU + o; return [...at((i / n) * L, R + 8.9 * Math.cos(a), 8.9 * Math.sin(a)), 0.95]; }), 9, 2); parts['ring-strand1'] = bb(0); parts['ring-strand2'] = bb(2.5);
}
{ // opened mitochondrion, 150 × 72, cut at z = 0; the folds (cristae) reach in from both sides
  const bend = (x) => 7 * Math.cos(x * 0.022), cap = (x, y, z, r) => capsule(x, y - bend(x), z, [-44, 0, 0], [44, 0, 0], r) - 0.7 * noise(x * 0.07, y * 0.07, z * 0.07);
  const lo = [-84, -36, -38], hi = [84, 50, 3];
  parts['mito-outer'] = surface((x, y, z) => smax(Math.abs(cap(x, y, z, 34)) - 1.25, z, 0.5), lo, hi, 0.62);
  const r = seeded(9), slots = Array.from({ length: 11 }, (_, i) => ({ x: -60 + i * 12, up: i % 2 ? 1 : -1, len: 38 + 10 * r(), k: 0.1 * (r() - 0.5), w: 1.1 + 0.5 * r() }));
  const cr = (x, y, z) => { let d = 99; for (const s of slots) { const yy = (y - bend(x)) * s.up + 32, xx = x - s.x - s.k * yy - 1.2 * Math.sin(yy * 0.16 + s.x) - 0.6 * Math.sin(z * 0.3); if (Math.abs(xx) > 7) continue; d = smin(d, smax(Math.abs(xx) - s.w - 0.9 * Math.exp(-((yy - s.len + 2.5) ** 2) / 8), yy - s.len, 2.4), 1.2); } return d; };
  const matrix = (x, y, z) => smax(cap(x, y, z, 30.2), -cr(x, y, z), 1.2);
  parts['mito-inner'] = surface((x, y, z) => smax(Math.abs(matrix(x, y, z)) - 0.8, z + 0.6, 0.4), lo, hi, 0.5);
  parts['mito-matrix'] = surface((x, y, z) => smax(matrix(x, y, z) + 0.7, z + 1.9 - 0.25 * noise(x * 0.12, y * 0.12, 1), 0.5), lo, hi, 0.6);
  const ring = (x, y, s, t) => { const n = 90; const bb = (o) => tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU, h = a * 12 + o, q = s + 0.75 * Math.cos(h); return [q * Math.sin(a) * 1.05, q * Math.cos(a) * 0.86, 0.75 * Math.sin(h), 0.42]; }), 7, 2); return place(join(bb(0), bb(3.1)), [x, y, -0.4], [14, t, 0]); };
parts['mito-dna'] = join(...[-54, -30, -18, 6, 30, 54].map((x, i) => ring(x + 0.4, bend(x) + [6, -9, 10, -4, 9, -5][i], 3, [20, -25, 15, -10, 18, -20][i])));
  parts['mito-ribosomes'] = join(...Array.from({ length: 90 }, () => { const x = -66 + 132 * r(), y = bend(x) + (r() - 0.5) * 50; return cap(x, y, 0, 27) < 0 && cr(x, y, 0) > 1.6 ? place(surface((a, b, c) => sphere(a, b, c, 0, 0, 0, 1), [-1.4, -1.4, -1.4], [1.4, 1.4, 1.4], 0.35), [x, y, -1.6]) : { P: [], N: [], I: [] }; }));
}
{ // inside of a dividing cell, seen from above, 120 × 67.5: membrane, floor, spindle poles with microtubules, organelles
  const se = (x, y, z, g) => (Math.pow(Math.pow(Math.abs(x) / (57.6 + g), 5) + Math.pow(Math.abs(y) / (31.6 + g), 5), 1 / 5) - 1) * 30; const deep = (x, y, z) => { const e = se(x, y, z, 0); return Math.max(e, -99) ; };
  const bowl = (x, y, z) => { const e = deep(x, y, z) + 0.7 * fbm(x * 0.12, y * 0.12, 3, 3); const k = Math.max(0, e + 9); return smax(e, -z - 11 + (k * k) / 9 + 0.8 * fbm(x * 0.1, y * 0.1, 7, 3), 2); };
  const lo = [-61, -35, -14], hi = [61, 35, 1];
  parts['room-membrane'] = surface((x, y, z) => { const d = bowl(x, y, z); return smax(smax(d - 1.5, -d, 0.4), z, 0.4); }, lo, hi, 0.42);
  const r = seeded(31), mito = (x, y, a, s, b) => place(surface((X, Y, Z) => capsule(X, Y - b * 0.05 * X * X, Z, [-6, 0, 0], [6, 0, 0], 2.9) - 0.32 * Math.sin(X * 3.1 + Y * 0.6), [-10, -7, -4], [10, 9, 4], 0.3), [x, y, -7], [0, 0, a], s);
  parts['room-mitochondria'] = join(mito(-49, -18, 78, 0.8, 1), mito(-44, 23.5, -18, 0.85, -1), mito(-24, -26.6, 6, 0.8, 1), mito(4, 27.6, 4, 0.8, -1), mito(30, -26.2, -10, 0.85, 1), mito(49.5, -21, 112, 0.6, -1), mito(-54, 5, 95, 0.65, 1), mito(52.6, 9, 80, 0.75, 1), mito(14, -27.8, 4, 0.55, -1), mito(-10, 28.4, -8, 0.6, 1));
  const mt = (p, a, l, w, s) => tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [p[0] + Math.cos(a + w * t) * l * t, p[1] + Math.sin(a + w * t) * l * t, p[2] - 1.5 * t + Math.sin(t * 5 + s), 0.17]; }), 6, 4), poles = [[-50, 14, -6.5], [50.5, -13, -6.5]];
  parts['room-microtubules'] = join(...poles.flatMap((p, k) => Array.from({ length: 44 }, (_, i) => { const a = (k ? Math.PI : 0) + (i / 43 - 0.5) * 2.5 + 0.06 * r(); let l = 20 + 46 * r(); const w = (k ? -1 : 1) * 0.22 * Math.sign(Math.sin(a)) * (r() + 0.2); while (l > 6 && deep(p[0] + Math.cos(a + w) * l, p[1] + Math.sin(a + w) * l, 0) > -7) l *= 0.9; return mt(p, a, l, w, i); })));
  const rod = (p, q) => tube([[...p, 0.9], [...q, 0.9]], 10, 2); parts['room-centrosomes'] = join(...poles.map((p) => join(rod([p[0] - 1.6, p[1], p[2]], [p[0] + 1.6, p[1] + 0.6, p[2]]), rod([p[0] + 0.4, p[1] - 2.8, p[2] + 0.6], [p[0] + 0.4, p[1] - 1.2, p[2] + 2.4]))));
  parts['room-vesicles'] = join(...Array.from({ length: 120 }, () => { let x = 0, y = 0, e = 0; do { x = (r() - 0.5) * 112; y = (r() - 0.5) * 62; e = deep(x, y, 0); } while (e > -2.5 || (e < -11 && r() > 0.12)); const s = 0.45 + 0.9 * r() * r(); return place(surface((a, b, c) => sphere(a, b, c, 0, 0, 0, 1), [-1.3, -1.3, -1.3], [1.3, 1.3, 1.3], 0.34), [x, y, -7.6], [0, 0, 0], s); }));
  parts['room-er'] = join(...[[-34, 27.2, 26, 3], [22, 28, 24, 5], [-40, -27.6, 20, 7], [44, 25.6, 18, 9]].map(([x, y, w, s]) => surface((X, Y, Z) => { const d = Math.abs(((Y + 0.5 * Math.sin(X * 0.5 + s) + 20) % 1.5) - 0.75) - 0.3; return smax(smax(d, ellipsoid(X, Y, 0, x, y, 0, w / 2, 2.6, 9), 0.3), Math.abs(Z + 7) - 1.2, 0.4); }, [x - w / 2 - 1, y - 3.4, -9], [x + w / 2 + 1, y + 3.4, -5], 0.26)));
}
await write('mito', parts);
