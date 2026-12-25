// Things that changed Taiwan's cancer curves → research/evidence/anatomy/shapes/screening.glb    node scripts/illustrations/shapes/screening.mjs
// vaccine vial and syringe, cervical brush and stained slide, stool test tube, CT scanner, ultrasound probe, betel nuts. Units are free.
import { capsule, ellipsoid, join, noise, place, seeded, smax, smin, surface, tube, write } from './sculpt.mjs';
const parts = {};
const box = (x, y, z, cx, cy, cz, a, b, c, r = 0.6) => { const q = [Math.abs(x - cx) - a + r, Math.abs(y - cy) - b + r, Math.abs(z - cz) - c + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r; };
const block = (c, h, r, st = 0.7) => surface((x, y, z) => box(x, y, z, ...c, ...h, r), c.map((v, i) => v - h[i] - 1.6), c.map((v, i) => v + h[i] + 1.6), st);
/** upright solid of revolution: profile [y, radius] */
const lathe = (pts, x = 0, z = 0, seg = 40) => tube(pts.flatMap(([y, r], i) => (i && pts[i - 1][0] === y ? [[x, y + 0.02, z, r]] : [[x, y, z, r]])), seg, 1);
{ // vial with rubber stopper and metal collar, and a syringe leaning on it
  parts['vial-glass'] = lathe([[0, 0.1], [0, 11], [1, 12], [30, 12], [34, 9], [36, 6.4], [40, 6.4]]);
  parts['vial-liquid'] = lathe([[1.4, 0.1], [1.4, 10.6], [20, 10.6], [20, 0.1]]);
  parts['vial-collar'] = lathe([[38, 0.1], [38, 7.6], [45, 7.6], [46, 6.8], [46, 0.1]]);
  parts['vial-cap'] = lathe([[46, 0.1], [46, 8.4], [49.6, 8.4], [50.4, 7.6], [50.4, 0.1]]);
  parts['vial-label'] = surface((x, y, z) => smax(Math.abs(Math.hypot(x, z) - 12.3) - 0.5, Math.max(Math.abs(y - 14) - 8, -z - 2), 0.3), [-14, 4, -3], [14, 24, 14], 0.5);
  const S = (m) => place(m, [31, 4, 6], [0, 0, 24]);
  parts['syringe-barrel'] = S(join(lathe([[10, 0.1], [10, 5], [11, 5.4], [46, 5.4], [46, 8], [47.6, 8], [47.6, 0.1]])));
  parts['syringe-liquid'] = S(lathe([[11, 0.1], [11, 4.6], [31, 4.6], [31, 0.1]]));
  parts['syringe-plunger'] = S(join(lathe([[31, 0.1], [31, 4.7], [34.6, 4.7], [34.6, 1.4], [62, 1.4], [62, 6.6], [64, 6.6], [64, 0.1]]), ...[16, 21, 26, 31, 36].map((y) => tube([[-5.6, y, 0, 0.35], [-3.9, y, 4, 0.35], [0, y, 5.6, 0.35]], 6, 3))));
  parts['syringe-needle'] = S(lathe([[-9, 0.1], [-9, 0.35], [4, 0.6], [4, 2.6], [10, 3], [10, 0.1]]));
}
{ // glass slide with stained cells, and the brush that collects them
  parts['slide-glass'] = block([0, 0, 0], [46, 1.1, 16], 0.5, 0.6); parts['slide-end'] = block([-37, 0.2, 0], [9, 1.2, 16], 0.5, 0.6);
  const r = seeded(31), pink = [], blue = [], nuc = [], bad = []; const put = [];
  for (let k = 0; put.length < 44 && k < 4000; k++) { const x = -22 + 62 * r(), z = -12.5 + 25 * r(); if (put.some((p) => Math.hypot(p[0] - x, p[1] - z) < 5.6)) continue; put.push([x, z]); }
  put.forEach(([x0, z0], i) => { const s = i % 9 === 4 ? 2.4 : 3.1 + 1.1 * r(), n = r() * 50; const cell = surface((x, y, z) => { const a = Math.atan2(z - z0, x - x0), R = s * (1 + 0.16 * Math.sin(a * 5 + n) + 0.1 * Math.sin(a * 3 + n * 2)); return smax((Math.hypot(x - x0, z - z0) - R) * 0.8, Math.abs(y - 1.5) - 0.5, 0.4); }, [x0 - 6, 0.4, z0 - 6], [x0 + 6, 2.8, z0 + 6], 0.4); (i % 9 === 4 ? bad : i % 2 ? pink : blue).push(cell); const q = i % 9 === 4 ? 1.7 : 0.85; nuc.push(surface((x, y, z) => ellipsoid(x, y, z, x0 + 0.4, 2, z0, q, 0.7, q * 0.9), [x0 - 2.8, 0.8, z0 - 2.8], [x0 + 3.2, 3.2, z0 + 2.8], 0.3)); });
  parts['slide-pink'] = join(...pink); parts['slide-blue'] = join(...blue); parts['slide-bad'] = join(...bad); parts['slide-nuclei'] = join(...nuc);
  parts['brush-stick'] = tube([[-34, 6, 26, 1.3], [-4, 7, 25, 1.3], [16, 7.6, 24.4, 1.1]], 12, 4);
  parts['brush-hair'] = join(...Array.from({ length: 13 }, (_, i) => { const t = (i - 6) / 6, L = 17 - 5 * Math.abs(t); return tube([[15, 7.6, 24.4 + t * 2, 0.9], [15 + L * 0.5, 7.7, 24.4 + t * 5, 0.8], [15 + L, 7.9, 24.4 + t * 8.4, 0.6]], 7, 4); }));
}
{ // stool test: sample bottle with green cap and grooved stick
  parts['fit-tube'] = lathe([[0, 0.1], [0, 4], [2, 6.4], [44, 7], [44, 0.1]], 0, 0); parts['fit-liquid'] = lathe([[2.4, 0.1], [2.4, 5.4], [26, 6], [26, 0.1]], 0, 0);
  parts['fit-cap'] = surface((x, y, z) => { const R = Math.hypot(x, z), a = Math.atan2(z, x); return smax(R - 8.4 - 0.35 * Math.sin(a * 18), Math.abs(y - 51) - 7, 1); }, [-11, 42, -11], [11, 60, 11], 0.5);
  parts['fit-stick'] = join(tube([[0, 44, 0, 1.4], [0, 14, 0, 1.2], [0, 7, 0, 0.8]], 10, 3), ...[10, 14, 18, 22].map((y) => tube(Array.from({ length: 13 }, (_, i) => [1.9 * Math.cos(i * 0.5236), y + i * 0.1, 1.9 * Math.sin(i * 0.5236), 0.5]), 6, 2)));
  parts['fit-label'] = surface((x, y, z) => smax(Math.abs(Math.hypot(x, z) - 6.95) - 0.5, Math.max(Math.abs(y - 34) - 6, -z - 1), 0.3), [-9, 26, -2], [9, 42, 9], 0.45);
}
{ // CT scanner: ring, tunnel light, table
  parts['ct-body'] = surface((x, y, z) => { const R = Math.hypot(x, y - 46); let d = smax(box(x, y, z, 0, 46, 0, 47, 44, 15, 16), -(R - 25 - 0.22 * Math.max(0, Math.abs(z) - 5) ** 1.4), 2.4); d = Math.min(d, box(x, y, z, 0, 2, 0, 38, 3, 17, 1.4)); return d; }, [-50, -3, -18], [50, 93, 18], 1);
  parts['ct-ring'] = surface((x, y, z) => smax(Math.abs(Math.hypot(x, y - 46) - 25.4) - 1.2, Math.abs(z) - 6, 0.5), [-29, 17, -8], [29, 75, 8], 0.8);
  parts['ct-table'] = join(surface((x, y, z) => smax(box(x, y, z, 0, 32, 42, 13.5, 2.6, 62, 1.4), -(Math.hypot(x, (y - 44) * 1) - 12), 0.8), [-16, 27, -22], [16, 37, 106], 0.9), block([0, 15, 66], [9, 14.5, 26], 2, 1), block([0, 1.5, 66], [13, 1.8, 32], 1, 1));
  parts['ct-panel'] = join(block([33, 66, 15.2], [7, 5, 0.8], 0.4, 0.6), block([-33, 66, 15.2], [7, 5, 0.8], 0.4, 0.6));
  parts['ct-pillow'] = surface((x, y, z) => ellipsoid(x, y, z, 0, 36.4, -4, 9, 3, 8), [-11, 32, -14], [11, 41, 6], 0.7);
}
{ // ultrasound probe held at an angle, tip towards -x -y
  const S = (m) => place(m, [0, 0, 0], [0, 0, -38]);
  parts['probe-body'] = S(surface((x, y, z) => { let d = capsule(x, y, z, [0, 10, 0], [0, 40, 0], 6.4, 5); d = smin(d, box(x, y, z, 0, 3, 0, 13, 5.4, 6, 2.6), 6); return d; }, [-17, -5, -9], [17, 48, 9], 0.7));
  parts['probe-tip'] = S(surface((x, y, z) => box(x, y, z, 0, -3.6, 0, 12.4, 2.2, 5.4, 1.8), [-15, -8, -8], [15, 1, 8], 0.5));
  parts['probe-cable'] = S(tube([[0, 45, 0, 2.6], [0.6, 52, 0, 1.9], [7, 66, 2, 1.7], [22, 74, 4, 1.7], [36, 66, 4, 1.7], [50, 70, 2, 1.7]], 10, 8));
}
{ // betel nuts: a quid wrapped in leaf, a whole nut, a nut cut in half
  const nut = (p, rot) => place(surface((x, y, z) => ellipsoid(x, y, z, 0, 0, 0, 10, 14.5, 10) - 0.35 * Math.sin(Math.atan2(z, x) * 9), [-12, -17, -12], [12, 17, 12], 0.6), p, rot);
  const cap = (p, rot) => place(surface((x, y, z) => { const a = Math.atan2(z, x); return smax(ellipsoid(x, y, z, 0, 0.6, 0, 10.6, 14.9, 10.6), 8.4 + 1.6 * Math.sin(a * 3) - y, 0.6); }, [-12, 5, -12], [12, 17, 12], 0.5), p, rot);
  parts['betel-nut'] = join(nut([-23, 10, 4], [0, 20, 74]), smax && place(surface((x, y, z) => smax(ellipsoid(x, y, z, 0, 0, 0, 10, 14.5, 10), z, 0.4), [-12, -17, -12], [12, 17, 2], 0.6), [4, 11, 17], [-24, 14, 60]));
  parts['betel-cap'] = join(cap([-23, 10, 4], [0, 20, 74]));
  parts['betel-core'] = place(join(surface((x, y, z) => smax(ellipsoid(x, y, z, 0, 0, 0, 7.6, 11.4, 7), Math.abs(z) - 0.8, 0.3), [-9, -13, -2], [9, 13, 2], 0.5)), [4, 11, 17], [-24, 14, 60]);
  parts['betel-seed'] = place(surface((x, y, z) => smax(ellipsoid(x, y, z, 0, 1, 0.6, 4.4, 5.6, 4), Math.abs(z - 0.7) - 0.8, 0.3) - 0.3 * noise(x, y, z), [-6, -6, -2], [6, 8, 3], 0.4), [4, 11, 17], [-24, 14, 60]);
  parts['betel-leaf'] = surface((x, y, z) => { const X = x - 25, Y = y - 11, Z = z - 2, a = Math.atan2(Z, Y), R = Math.hypot(Y, Z), w = 10.4 - 0.016 * X * X; return smax(Math.abs(R - w - 0.42 * a) - 0.9, Math.abs(X) - 13.5 - 1.6 * Math.sin(a * 2), 0.6); }, [6, -2, -13], [44, 26, 17], 0.6);
  parts['betel-paste'] = surface((x, y, z) => ellipsoid(x, y, z, 38, 11.4, 2, 3, 8, 8) - 0.6 * noise(x * 0.5, y * 0.5, z * 0.5), [33, 1, -8], [43, 22, 12], 0.6);
}
await write('screening', parts);
