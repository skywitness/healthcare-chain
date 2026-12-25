/**
 * A nerve cell and a small group of liver cells with a window cut into them, so that the nucleus shows
 * → research/evidence/anatomy/shapes/two-cells.glb   (node scripts/illustrations/shapes/two-cells.mjs)
 * Units: about 1 = 1 µm for the liver cells (20–30 µm wide) and for the body of the nerve cell; the axon is shortened.
 */
import { capsule, ellipsoid, fbm, join, noise, seeded, smax, smin, sphere, surface, tube, write } from './sculpt.mjs';
const parts = {};
/** nucleus with a shell cut open, clumped chromatin inside and a nucleolus */
const nucleus = (name, [cx, cy, cz], r, s) => {
  const lo = [cx - r - 1, cy - r - 1, cz - r - 1], hi = [cx + r + 1, cy + r + 1, cz + r + 1];
  parts[`${name}-envelope`] = surface((x, y, z) => smax(smax(sphere(x, y, z, cx, cy, cz, r), -sphere(x, y, z, cx, cy, cz, r * 0.92), 0.15), z - cz - r * 0.3, 0.2), lo, hi, r / 26);
  parts[`${name}-chromatin`] = surface((x, y, z) => smax(smax(sphere(x, y, z, cx, cy, cz, r * 0.9), z - cz - r * (0.2 + 0.14 * noise(x * 6 / r, y * 6 / r, s)), 0.3), -(0.1 + noise((x / r) * 3.4 + s, (y / r) * 3.4, (z / r) * 3.4)) * r * 0.28, 0.4), lo, hi, r / 34);
  parts[`${name}-nucleolus`] = surface((x, y, z) => sphere(x, y, z, cx + r * 0.2, cy - r * 0.12, cz + r * 0.16, r * 0.27) - r * 0.03 * noise(x * 9 / r, y * 9 / r, z * 9 / r), lo, hi, r / 26);
};
{ // nerve cell: body with branching dendrites, window in front, axon leaving to the lower right
  const r = seeded(33), seg = [], grow = (p, a, b, l, w, n) => { const q = [p[0] + Math.cos(a) * Math.cos(b) * l, p[1] + Math.sin(a) * Math.cos(b) * l, p[2] + Math.sin(b) * l], m = [(p[0] + q[0]) / 2 + 5 * (r() - 0.5), (p[1] + q[1]) / 2 + 5 * (r() - 0.5), (p[2] + q[2]) / 2]; seg.push([p, m, w, w * 0.84], [m, q, w * 0.84, w * 0.68]); if (n > 0) for (const s of [-1, 1]) grow(q, a + s * (0.28 + 0.34 * r()), b + 0.4 * (r() - 0.5), l * (0.66 + 0.22 * r()), w * 0.64, n - 1); };
  for (const [a, b] of [[1.15, 0.1], [1.85, -0.25], [2.55, 0.15], [3.25, -0.1], [3.95, 0.2], [4.75, -0.2], [0.45, -0.3]]) grow([Math.cos(a) * 17, Math.sin(a) * 17, 0], a, b, 30, 5.2, 3);
  const open = (x, y, z) => ellipsoid(x, y, z, 0, 0, 25, 18.5, 18.5, 24);
  // only the branches near a point count: they are sorted into 12-unit boxes first
  const Q = 12, box = new Map(), key = (i, j, k) => (i + 40) * 6400 + (j + 40) * 80 + k + 40; for (const s of seg) { const lo = [0, 1, 2].map((k) => Math.floor((Math.min(s[0][k], s[1][k]) - 11) / Q)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(s[0][k], s[1][k]) + 11) / Q)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) (box.get(key(i, j, k)) ?? box.set(key(i, j, k), []).get(key(i, j, k))).push(s); }
  parts['nerve-body'] = surface((x, y, z) => { let d = sphere(x, y, z, 0, 0, 0, 23) - 1.8 * noise(x * 0.08, y * 0.08, z * 0.08); d = smin(d, capsule(x, y, z, [17, -9, 0], [40, -18, 0], 7.5, 3.6), 8); const L = box.get(key(Math.floor(x / Q), Math.floor(y / Q), Math.floor(z / Q))); if (L) for (const s of L) d = smin(d, capsule(x, y, z, ...s), 4); else if (d > 9) return 9; return smax(d, -open(x, y, z), 1.6); }, [-124, -124, -46], [112, 122, 46], 1.25);
  nucleus('nerve', [0, 0, 5], 13.5, 3);
  const ax = (t) => [40 + t * 140, -18 - 20 * t + 8 * Math.sin(t * 5), 6 * Math.sin(t * 6)]; parts['nerve-axon'] = tube(Array.from({ length: 24 }, (_, i) => [...ax(i / 23), 3.2]), 12, 5);
  parts['nerve-myelin'] = join(...[0.05, 0.37, 0.69].map((s) => tube([0, 0.04, 0.09, 0.18, 0.24, 0.28].map((q, i) => [...ax(s + q), [2.7, 7.2, 8.2, 8.2, 7.2, 2.7][i]]), 16, 6)));
}
{ // liver cells: many-sided blocks packed side by side, a bile canal between them; the front one is open
  const r = seeded(12), block = (cx, cy, cz, R, rot, s) => { const n = Array.from({ length: 6 }, (_, i) => rot + (i * Math.PI) / 3 + 0.16 * (r() - 0.5)), q = n.map(() => R * (0.93 + 0.14 * r())); return (x, y, z) => { let d = Math.abs(z - cz) - R * 0.72; for (let i = 0; i < 6; i++) d = smax(d, (x - cx) * Math.cos(n[i]) + (y - cy) * Math.sin(n[i]) - q[i], 5); return d - 3.4 * fbm(x * 0.06 + s, y * 0.06, z * 0.06, 3); }; };
  const A = block(0, 0, 0, 30, 0.52, 1), C = [[-48, 27, -7, 28.5, 0.46, 5], [50, 24, -4, 29, 0.58, 9], [2, 55, -12, 27.5, 0.5, 13], [-49, -29, -10, 28, 0.56, 21], [48, -31, -9, 28, 0.44, 27], [-1, -57, -5, 28.5, 0.5, 31], [-96, -2, -15, 27, 0.5, 35], [98, -4, -14, 27.5, 0.52, 39]];
  parts['liver-cells'] = join(...C.map((c) => surface(block(...c), [c[0] - 38, c[1] - 38, -42], [c[0] + 38, c[1] + 38, 24], 1.6)));
  const open = (x, y, z) => ellipsoid(x, y, z, 0, 0, 27, 25, 25, 25);
  parts['liver-open'] = surface((x, y, z) => smax(A(x, y, z), -open(x, y, z), 1.6), [-40, -40, -28], [40, 40, 28], 0.95);
  nucleus('liver', [-3, 2, 6], 10, 8);
  const mito = []; for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 13.5 + 9.5 * r(), x = -1 + Math.cos(a) * d, y = 1 + Math.sin(a) * d, z = 27 - 25 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 625)) + 0.6, b = r() * 3.14; if (Math.hypot(x + 3, y - 2) < 12.4) continue; mito.push(tube([[-2.3, 0.4], [-1.9, 1.05], [0, 1.25], [1.9, 1.05], [2.3, 0.4]].map(([t, w]) => [x + Math.cos(b) * t, y + Math.sin(b) * t, z, w]), 10, 3)); }
  parts['liver-mito'] = join(...mito);
  const gly = []; for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 12.6 + 11 * r(), x = Math.cos(a) * d, y = Math.sin(a) * d, z = 27 - 25 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 625)) + 0.3, s = 0.5 + 0.35 * r(); gly.push(tube([[x, y - s, z, 0.1], [x, y - s * 0.5, z, s * 0.87], [x, y, z, s], [x, y + s * 0.5, z, s * 0.87], [x, y + s, z, 0.1]], 8, 2)); }
  parts['liver-glycogen'] = join(...gly);
}
await write('two-cells', parts);
