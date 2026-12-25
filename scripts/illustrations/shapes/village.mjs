// A Taiwanese village for family scenes: trees, a three-sided courtyard house, town houses; and three everyday things that shape health
// → research/evidence/anatomy/shapes/village.glb    node scripts/illustrations/shapes/village.mjs    Units are free (a house is about 100 wide).
import { capsule, ellipsoid, fbm, join, noise, place, seeded, smax, smin, sphere, surface, tube, write } from './sculpt.mjs';
const parts = {};
const box = (x, y, z, cx, cy, cz, a, b, c, r = 0.6) => { const q = [Math.abs(x - cx) - a + r, Math.abs(y - cy) - b + r, Math.abs(z - cz) - c + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r; };
const block = (c, h, r, st = 0.7) => surface((x, y, z) => box(x, y, z, ...c, ...h, r), c.map((v, i) => v - h[i] - 1.6), c.map((v, i) => v + h[i] + 1.6), st);
const tree = (name, seed, puffs, H) => {
  const r = seeded(seed), P = puffs.map(([x, y, z, s]) => [x + 3 * (r() - 0.5), y, z, s]);
  parts[`${name}-trunk`] = join(tube([[0, 0, 0, 5.4], [0.6, 6, 0, 3.6], [-0.4, H * 0.45, 0, 2.7], [0, H * 0.72, 0, 1.8]], 12, 6), ...[[-1, 0.42], [1, 0.5]].map(([s, t]) => tube([[0, H * t, 0, 1.8], [s * 6, H * (t + 0.12), 2, 1.3], [s * 11, H * (t + 0.22), 2, 0.8]], 8, 5)));
  parts[`${name}-leaves`] = surface((x, y, z) => { let d = 99; for (const p of P) d = smin(d, sphere(x, y, z, ...p), 3.4); return d - 1.5 * noise(x * 0.34 + seed, y * 0.34, z * 0.34) - 0.7 * noise(x * 0.8, y * 0.8, z * 0.8 + seed); }, [-42, H * 0.36, -26], [42, H * 1.5, 28], 0.95);
};
tree('tree-a', 5, [[0, 62, 0, 17], [-16, 52, 3, 13], [16, 51, 2, 14], [-6, 47, 11, 12], [9, 58, 9, 12], [-10, 68, 2, 11], [10, 71, -2, 11]], 56);
tree('tree-b', 9, [[0, 88, 0, 13], [-7, 74, 4, 13], [8, 72, 3, 14], [0, 60, 8, 13], [-9, 58, -2, 12], [10, 58, -2, 11], [1, 100, 0, 8]], 74);
parts.bush = surface((x, y, z) => { let d = 99; for (const p of [[0, 7, 0, 9], [-11, 5, 2, 7], [11, 5.5, 1, 7.5], [4, 6, 7, 7]]) d = smin(d, sphere(x, y, z, ...p), 2.6); return Math.max(d - 1.1 * noise(x * 0.45, y * 0.45, z * 0.45), -y); }, [-22, -1, -12], [22, 19, 17], 0.7);
{ // courtyard house: hall at the back, a wing on each side, red tiles, ridges with raised ends
  const roof = (L, D, y0, h) => surface((x, y, z) => { const t = Math.abs(z) / D, top = y0 + h * (1 - t) - 1.2 * Math.sin(Math.min(t, 1) * 3.1416) + 0.42 * Math.cos(x * 1.9) + 0.05 * (Math.abs(x) / L) ** 4 * 30; return smax(smax((y - top) * 0.75, y0 - 0.6 + h * (1 - t) - 2.4 - y, 0.5), smax(Math.abs(x) - L, Math.abs(z) - D, 0.4), 0.5); }, [-L - 2, y0 - 4, -D - 2], [L + 2, y0 + h + 6, D + 2], 0.55);
  const ridge = (L, y) => tube([[-L - 5, y + 6.5, 0, 0.5], [-L, y + 2.6, 0, 1.1], [-L * 0.6, y + 0.7, 0, 1.4], [0, y, 0, 1.4], [L * 0.6, y + 0.7, 0, 1.4], [L, y + 2.6, 0, 1.1], [L + 5, y + 6.5, 0, 0.5]], 10, 6);
  const wing = (m, s) => place(m, [s * 41, 0, 24], [0, 90, 0]);
  parts['court-roof'] = join(place(roof(33, 13.5, 21, 9), [0, 0, 0]), wing(roof(20, 9.5, 15, 6.5), -1), wing(roof(20, 9.5, 15, 6.5), 1));
  parts['court-ridge'] = join(ridge(32, 30.6), wing(ridge(19, 22), -1), wing(ridge(19, 22), 1));
  parts['court-walls'] = join(block([0, 11, 0], [30, 11, 10], 0.6), ...[-1, 1].map((s) => block([s * 41, 8, 24], [7, 8, 18], 0.6)));
  parts['court-doors'] = join(block([0, 8, 9.9], [4.6, 8, 0.9], 0.4, 0.5), ...[-1, 1].flatMap((s) => [block([s * 17, 12, 9.9], [5, 3.6, 0.8], 0.4, 0.5), ...[14, 32].map((z) => block([s * 41 - s * 6.9, 8.4, z], [0.8, 4.6, 3], 0.3, 0.45)), block([s * 41, 9.4, 41.9], [3, 3, 0.8], 0.3, 0.45)]));
  parts['court-yard'] = block([0, -1.5, 20], [54, 1.5, 32], 0.8, 0.9);
}
{ // town houses: three storeys, tiled balconies, steel water tanks on the roof
  const W = [], G = [], B = [], T = []; [[-24, 62, 21], [21, 74, 21]].forEach(([cx, h, a], k) => {
    W.push(block([cx, h / 2, 0], [a, h / 2, 15], 0.8, 0.9)); T.push(tube([[cx + 7, h + 5, -3, 0.2], [cx + 7, h + 5, -3, 5], [cx + 7, h + 14, -3, 5], [cx + 7, h + 17, -3, 0.6]].map(([x, y, z, r]) => [x, y, z, r]), 16, 4));
    for (let f = 0; f < (k ? 3 : 2); f++) { const y = 26 + f * 18; G.push(...[-1, 1].map((s) => block([cx + s * a * 0.46, y + 4, 15], [5.4, 5, 0.8], 0.3, 0.6))); B.push(block([cx, y - 4.4, 18.4], [a - 1.5, 2.8, 3.4], 0.7, 0.7)); }
    G.push(block([cx - 6, 8, 15], [9, 7.6, 0.8], 0.3, 0.6)); W.push(block([cx - 9, h + 4, 2], [8, 4, 8], 0.6, 0.8));
  });
  parts['town-walls'] = join(...W); parts['town-glass'] = join(...G); parts['town-balcony'] = join(...B); parts['town-tank'] = join(...T);
}
{ // rice bowl with greens and chopsticks
  parts['bowl'] = surface((x, y, z) => { const r = Math.hypot(x, z), R = 8 + 17 * Math.sqrt(Math.max(0, Math.min(1, y / 21))); return smin(smax(smax((r - R) * 0.8, -(r - R + 1.6) * 0.8, 0.4), smax(y - 21, 1.5 - y, 0.4), 0.6), smax(Math.abs(r - 8) - 1.4, Math.abs(y - 0.5) - 2.2, 0.4), 0.8); }, [-28, -3, -28], [28, 24, 28], 0.8);
  parts['bowl-rice'] = surface((x, y, z) => ellipsoid(x, y, z, 0, 18, 0, 22.4, 11, 22.4) - 0.9 * noise(x * 0.9, y * 0.9, z * 0.9), [-25, 14, -25], [25, 32, 25], 0.8);
  parts['bowl-greens'] = join(...[[-7, 27, 9, 0], [1, 28.5, 10, 1], [-3, 30, 3, 2]].map(([x0, y0, z0, i]) => surface((x, y, z) => { const a = 0.6 + i * 1.1, u = (x - x0) * Math.cos(a) + (z - z0) * Math.sin(a), v = -(x - x0) * Math.sin(a) + (z - z0) * Math.cos(a); return (Math.hypot(u / 9, v / 4.4, (y - y0 - 0.05 * u * u + 0.4 * Math.sin(u * 1.1)) / 1.3) - 1) * 1.2; }, [x0 - 11, y0 - 4, z0 - 11], [x0 + 11, y0 + 8, z0 + 11], 0.6)));
  parts['bowl-sticks'] = join(tube([[2, 27, -4, 1], [46, 44, 6, 1.5]], 9, 6), tube([[4, 26, 1, 1], [47, 40, 12, 1.5]], 9, 6));
}
{ // running shoe, seen from the side
  parts['shoe-sole'] = surface((x, y, z) => smax(Math.abs(y - 3 - 0.0022 * Math.max(0, x - 10) ** 2 * 1.4) - 3, Math.hypot(x / 36, z / (11 + 2 * Math.sin(x * 0.05))) * 11 - 11, 1.2) - 0.35 * Math.max(0, Math.sin(x * 1.2)), [-39, -2, -15], [39, 12, 15], 0.8);
  parts['shoe-upper'] = surface((x, y, z) => { let d = ellipsoid(x, y, z, 17, 6, 0, 19, 10.5, 10.6); d = smin(d, ellipsoid(x, y, z, -20, 13, 0, 14, 15.5, 9.6), 6); d = smin(d, capsule(x, y, z, [-9, 21, 0], [18, 9, 0], 7.2, 6), 7); d = smin(d, capsule(x, y, z, [-11, 24, 0], [-7, 31, 0], 3.4, 2.4), 3); return smax(smax(d, 4.6 - y, 0.8), -ellipsoid(x, y, z, -20, 31, 0, 10.5, 12, 5.6), 1.6); }, [-38, 3, -13], [39, 36, 13], 0.7);
  parts['shoe-laces'] = join(...[0, 1, 2, 3].map((i) => { const x = -4 + i * 5.4, y = 27 - i * 2.8; return tube([[x - 1.6, y - 5, 6.6, 1], [x, y - 0.6, 4.4, 1.15], [x + 0.8, y + 0.9, 0, 1.15], [x, y - 0.6, -4.4, 1]], 9, 6); }), ...[0, 1].map((i) => tube([[-29 + i * 5, 21, 8.6, 1.3], [-27 + i * 5, 14, 9.8, 1.3], [-24 + i * 5, 7, 9.9, 1.3]], 9, 6)));
}
{ // alarm clock
  parts['clock-body'] = join(surface((x, y, z) => smax(Math.hypot(x, y - 24) - 22, Math.abs(z) - 7, 2.4), [-24, 0, -9], [24, 48, 9], 0.9), ...[-1, 1].flatMap((s) => [surface((x, y, z) => smax(sphere(x, y, z, s * 14, 45, 0, 9), -(s * (x - s * 14) * 0.5 + (y - 45) * 0.86) - 1, 1), [s * 14 - 11, 34, -10], [s * 14 + 11, 56, 10], 0.7), tube([[s * 12, 6, 0, 2], [s * 18, -4, 0, 1.6]], 8, 3)]));
  parts['clock-face'] = surface((x, y, z) => smax(Math.hypot(x, y - 24) - 18, Math.abs(z - 7.2) - 0.8, 0.4), [-20, 4, 5], [20, 44, 10], 0.7);
  parts['clock-hands'] = join(tube([[0, 24, 8.6, 1.3], [0, 37, 8.6, 1]], 8, 3), tube([[0, 24, 8.6, 1.3], [8.5, 28, 8.6, 1]], 8, 3), ...Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return tube([[15 * Math.sin(a), 24 + 15 * Math.cos(a), 8.2, 0.7], [16.6 * Math.sin(a), 24 + 16.6 * Math.cos(a), 8.2, 0.7]], 6, 2); }));
}
void fbm; void capsule;
await write('village', parts);
