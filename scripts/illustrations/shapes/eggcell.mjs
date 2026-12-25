// A human egg cut open, sperm at the same scale, and one mitochondrion cut open → research/evidence/anatomy/shapes/eggcell.glb
//   node scripts/illustrations/shapes/eggcell.mjs
// Egg: 1 unit = 1 µm (egg 110 µm across, zona 15 µm thick, sperm head 5 × 3 µm with a 50 µm tail). Mitochondria inside are enlarged and far too few
// (a real egg has more than 100,000). `mito-*`: free units, cut plane towards the viewer.
import { capsule, directions, fbm, join, noise, seeded, smax, smin, sphere, surface, tube, write } from './sculpt.mjs';
const parts = {}; const r = seeded(77);
const R = 55, B = (q) => [[-q, -q, -q], [q, q, 14]];
parts.ooplasm = surface((x, y, z) => smax(Math.hypot(x, y, z) - R - 0.9 * fbm(x * 0.09, y * 0.09, z * 0.09, 2), z - 1.2 * noise(x * 0.07, y * 0.07, 2) - 0.5 * noise(x * 0.24, y * 0.24, 7), 1.6), ...B(R + 3), 1);
parts.membrane = surface((x, y, z) => { const h = Math.hypot(x, y, z); return smax(Math.abs(h - R - 1.6) - 1.5, z - 2.2, 0.8); }, ...B(R + 5), 0.9);
parts.zona = surface((x, y, z) => { const h = Math.hypot(x, y, z); return smax(Math.abs(h - R - 13) - 7 - 0.5 * noise(x * 0.2, y * 0.2, z * 0.2), z - 3, 1); }, ...B(R + 24), 1.3);
// cells of the corona, a loose crown outside the zona
parts.corona = join(...directions(230).filter((d) => d[2] < 0.12).map((d) => { const q = R + 27 + 9 * r(), s = 4.4 + 2 * r(), p = d.map((v) => v * q + 3 * (r() - 0.5)); const n = r() * 9; return surface((x, y, z) => smin(sphere(x, y, z, ...p, s), capsule(x, y, z, p, d.map((v) => v * (R + 19)), 1.6, 0.8), 3) - 0.5 * noise(x * 0.4 + n, y * 0.4, z * 0.4), p.map((v, i) => Math.min(v, d[i] * (R + 18)) - s - 1.5), p.map((v, i) => Math.max(v, d[i] * (R + 18)) + s + 1.5), 1); }));
// spindle side: the egg's own chromosomes as a small knot
parts['egg-dna'] = join(...Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, q = 5.4 * Math.sqrt(i / 15); const c = [19 + q * Math.cos(a) * 1.3, 24 + q * Math.sin(a), 2.4], t = r() * 3; return tube([[c[0] - 1.8 * Math.cos(t), c[1] - 1.8 * Math.sin(t), c[2] + 1.6, 0.9], [c[0], c[1], c[2] + 2, 0.7], [c[0] + 1.8 * Math.cos(t), c[1] + 1.8 * Math.sin(t), c[2], 0.9]], 8, 3); }));
parts['egg-spindle'] = surface((x, y, z) => { const X = (x - 19) / 11.5, Y = (y - 24) / 9, Z = (z - 1) / 3.4; return (Math.hypot(X, Y, Z) - 1) * 3.2 - 0.25 * Math.sin(x * 2.6 + 0.12 * (y - 24) ** 2); }, [5, 12, -4], [33, 36, 7], 0.6);
// mitochondria on the cut face: evenly spread, every third pair altered (part b)
{ const a = [], b = []; const put = []; for (let k = 0; put.length < 130 && k < 9000; k++) { const q = 50 * Math.sqrt(r()), t = r() * 6.283, p = [q * Math.cos(t), q * Math.sin(t)]; if (Math.hypot((p[0] - 19) / 14, (p[1] - 24) / 11) < 1 || put.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 7.4)) continue; put.push(p); }
  put.forEach(([x0, y0], i) => { const t = r() * 3.14, l = 1.6 + 1.3 * r(), z0 = 1.2; const m = surface((x, y, z) => capsule(x, y, z, [x0 - l * Math.cos(t), y0 - l * Math.sin(t), z0], [x0 + l * Math.cos(t), y0 + l * Math.sin(t), z0], 1.75) - 0.2 * Math.sin(((x - x0) * Math.cos(t) + (y - y0) * Math.sin(t)) * 4), [x0 - 5.4, y0 - 5.4, -1.4], [x0 + 5.4, y0 + 5.4, 3.8], 0.4); (i % 5 < 3 ? b : a).push(m); });
  parts['egg-mito-a'] = join(...a); parts['egg-mito-b'] = join(...b); }
{ // sperm lying along +x: head, neck with mitochondria wound round it, tail
  const head = surface((x, y, z) => { const t = (x + 2.6) / 5.2; const w = 1.5 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1 - 0.22 * (t - 0.5)); return Math.max((Math.hypot(y, z * 1.5) - w) * 0.7, Math.abs(x) - 2.7); }, [-3.2, -2.4, -2], [3.2, 2.4, 2], 0.16);
  parts['sperm-head'] = head; parts['sperm-mid'] = join(tube([[-2.4, 0, 0, 0.55], [-4, 0.05, 0, 0.6], [-7, 0.2, 0, 0.5]], 10, 4), tube(Array.from({ length: 40 }, (_, i) => [-2.7 - i * 0.11, 0.05 + 0.62 * Math.cos(i * 1.1), 0.62 * Math.sin(i * 1.1), 0.3]), 7, 3));
  parts['sperm-tail'] = tube(Array.from({ length: 34 }, (_, i) => [-6.6 - i * 1.32, 0.2 + (0.6 + i * 0.075) * Math.sin(i * 0.42), 0, 0.42 - i * 0.008]), 8, 4);
}
{ // one mitochondrion, 40 units long, front half removed: outer membrane, folded inner membrane, two DNA rings
  const o = (x, y, z) => capsule(x, y, z, [-15, 0, 0], [15, 0, 0], 12) + 0.5 * noise(x * 0.12, y * 0.12, z * 0.12);
  parts['mito-outer'] = surface((x, y, z) => { const d = o(x, y, z); return smax(smax(d, -(d + 1.3), 0.5), z - 4, 0.8); }, [-29, -14, -14], [29, 14, 7], 0.5);
  const wave = (x, y) => { const k = Math.round(x / 4.6), s = k % 2 ? 1 : -1, dx = Math.abs(x + 0.7 * Math.sin(y * 0.5 + k) - k * 4.6), end = s * y - 4.4; return Math.hypot(dx, Math.max(end, 0)) - 0.95; };
  parts['mito-inner'] = surface((x, y, z) => { const d = o(x, y, z) + 2.4; return smax(smin(smax(d, z + 2.2, 0.6), smax(d, smax(wave(x, y), z - 3.4, 0.7), 0.6), 0.8), -(z + 9), 0.6); }, [-27, -12, -10], [27, 12, 6], 0.45);
  parts['mito-dna'] = join(...[[-9.2 + 2.3, 3.2], [4.6 + 2.3, -3.2 + 1.2]].map(([cx, cy]) => tube(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * 6.2832; return [cx + (1.15 + 0.2 * Math.sin(3 * t)) * Math.cos(t), cy + 2.9 * Math.sin(t), 1.4 + 0.5 * Math.sin(2 * t), 0.55]; }), 8, 4)));
}
await write('eggcell', parts);
