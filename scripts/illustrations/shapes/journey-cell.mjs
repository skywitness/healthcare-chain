// A plate of liver cells between two blood channels, cut open at z = 0; 1 unit = 0.1 µm → shapes/journey-cell.glb
//   node scripts/illustrations/shapes/journey-cell.mjs
// Sizes: cell about 26 µm, sinusoid about 10 µm, red cell 7.5 µm, mitochondria 2 × 0.8 µm. Membranes are drawn thicker than
// they are, and there are fewer mitochondria than in a real liver cell. The nucleus of the middle cell is in journey-nucleus.mjs.
import { capsule, noise, place, smax, smin, sphere, surface, write } from './sculpt.mjs';
import { Mesh, TAU, blob, ico, pipe, rng, spline, unit } from './journey-kit.mjs';
const R = rng(41), I0 = ico(0), I1 = ico(1), I2 = ico(2), I3 = ico(3), part = {}; const M = (k) => (part[k] ??= new Mesh());
const sway = (x) => 15 * Math.sin(x / 190 + 0.5) - 7; // the plate is not a ruler-straight band
const rbox = (x, y, z, a, b, c, r) => { const X = Math.max(Math.abs(x) - a + r, 0), Y = Math.max(Math.abs(y) - b + r, 0), Z = Math.max(Math.abs(z) - c + r, 0); return Math.hypot(X, Y, Z) + Math.min(Math.max(Math.abs(x) - a + r, Math.abs(y) - b + r, Math.abs(z) - c + r), 0) - r; };
const BILE = [[-136, 6], [136, -4], [-405, 0], [405, 8]];
const outer = (cx, cy, seed) => (x, y, z) => {
  const v = y - cy - sway(x), u = x - cx - 7 * Math.sin(v / 60 + seed); let d = rbox(u, v, z + 4, 131, 112, 112, 40) - 5 * noise(x * 0.022 + seed, y * 0.022, z * 0.022);
  if (cy === 0) for (const [bx, by] of BILE) if (Math.abs(bx - cx) < 150) d = smax(d, 13 - Math.hypot(x - bx, y - by - sway(bx)), 6);
  return d;
};
const CELLS = [[0, 0, 0], [-270, 0, 3], [270, 0, 6], [-540, 0, 9], [540, 0, 12], [-410, 352, 15], [-138, 352, 18], [134, 352, 21], [406, 352, 24], [-404, -352, 27], [-132, -352, 30], [140, -352, 33], [410, -352, 36]];
const kind = (cx, cy) => (cx === 0 && cy === 0 ? 'cell-main' : cy === 0 ? 'cell-near' : 'cell-far');
for (const [cx, cy, seed] of CELLS) {
  const f = outer(cx, cy, seed), main = kind(cx, cy) === 'cell-main', T = 5.5, st = main ? 2.4 : 3.2;
  const lo = [Math.max(cx - 150, -580), Math.max(cy - 142, -335), -124], hi = [Math.min(cx + 150, 580), Math.min(cy + 142, 335), 8];
  M(kind(cx, cy)).add(surface((x, y, z) => { const d = f(x, y, z); if (d > 12) return d; return smax(smax(d, -d - T - (z < -60 ? 6 : 0), 1.5), z - 1.5 * noise(x * 0.03, y * 0.03, 7), 1.5); }, lo, hi, st));
  // microvilli on the two sides that face the blood
  const tip = M(kind(cx, cy)); for (const s of [-1, 1]) for (let i = 0; i < (main ? 1500 : 620); i++) { const x = cx + R.u(-122, 122), z = R.u(-92, -1); if (Math.abs(x) > 575) continue; let y = cy + sway(x) + s * 150; if (Math.abs(cy + s * 112) > 330) continue; let g = 0; while (f(x, y, z) > 0 && g++ < 60) y -= s * 1.4; if (g > 58) continue; const l = R.u(6, 10), a = 1.5 * R.n(), b = 1.5 * R.n(); pipe(tip, [[x, y - s * 2, z, 1.35], [x + a * 0.5, y + s * l * 0.6, z + b * 0.5, 1.25], [x + a, y + s * l, z + b, 0.7]], 5); }
}
// bile channels between neighbours: short microvilli around a green lumen
for (const [bx, by] of BILE) { const y0 = by + sway(bx); pipe(M('bile'), [[bx, y0, -100, 6.5], [bx, y0, -50, 6.5], [bx, y0, -9, 6.5], [bx, y0, -6, 5]], 22); for (let i = 0; i < 190; i++) { const a = R.r() * TAU, z = R.u(-60, -2), q = 13.5, l = 5.5; pipe(M('bile-wall'), [[bx + q * Math.cos(a), y0 + q * Math.sin(a), z, 1.1], [bx + (q - l) * Math.cos(a), y0 + (q - l) * Math.sin(a), z + 0.8 * R.n(), 0.7]], 5); } }
// lining of the blood channels, with its small windows (fenestrae)
for (const s of [-1, 1]) {
  const cy = (x) => s * 177 + sway(x) + 5 * Math.sin(x / 90 + s); const A = 47, B = 92;
  M('lining').add(surface((x, y, z) => { const v = y - cy(x), r = Math.hypot(v / A, z / B), g = Math.hypot(v / (A * A), z / (B * B)), k = (r * (r - 1)) / (g || 1e-3); if (Math.abs(k) > 7) return Math.abs(k) - 1.4; const phi = Math.atan2(z, v * 1.6) * 70, sieve = noise(x * 0.018 + 5 * s, phi * 0.018, 1) - 0.02; let d = Math.abs(k) - 2.1; if (sieve > 0) { const gy = Math.round(phi / 9), ox = (gy & 1) * 5, gx = Math.round((x - ox) / 10) * 10 + ox; d = smax(d, 3.1 - Math.hypot(x - gx, phi - gy * 9), 0.8); } return smax(d, z - 0.5, 0.8); }, [-572, s > 0 ? 100 : -250, -100], [572, s > 0 ? 250 : -100, 4], 2.3));
}
// red cells, one resident macrophage (Kupffer cell), platelets
const red = surface((x, y, z) => { const q = Math.min((x * x + z * z) / 1406, 1.2); const t = q < 1 ? 0.5 * Math.sqrt(1 - q) * (3.1 + 84 * q - 48 * q * q) * 0.56 : 0; return q < 1 ? (Math.abs(y) - t) * 0.6 : Math.hypot(Math.sqrt(x * x + z * z) - 37.5, y) * 0.8; }, [-42, -15, -42], [42, 15, 42], 1.5);
for (const [x, dy, z, a, b, c] of [[-455, 4, -30, 60, 0, 20], [-372, -8, -44, 20, 30, 70], [-300, 6, -26, 74, 10, -30], [-206, -4, -40, 40, 0, 60], [-112, 5, -30, 78, 20, 12], [-30, -6, -48, 25, 0, -60], [52, 6, -28, 66, -10, 40], [400, 2, -46, 35, 20, 65], [492, -4, -30, 75, 0, -20]]) M('red').add(place(red, [x, 177 + sway(x) + dy, z], [a, b, c]));
for (const [x, dy, z, a, b, c] of [[-500, 0, -30, 70, 0, 30], [-410, 6, -42, 20, 0, 58], [-318, -6, -28, 80, 0, -14], [-60, 4, -34, 62, 0, 34], [26, -6, -46, 28, 10, -62], [-232, 3, -44, 30, 0, 62], [-148, -5, -28, 74, 0, -20], [112, 5, -26, 76, 0, 18], [205, -3, -42, 36, 0, 66], [300, 5, -30, 70, 10, -24], [388, -5, -44, 18, 0, 60], [474, 4, -28, 78, 0, 26]]) M('red').add(place(red, [x, -177 + sway(x) + dy, z], [a, b, c]));
{ const c = [228, 186 + sway(228), -34], arm = [[-92, -26, -10], [-70, 22, -26], [86, 24, 0], [98, -18, -20], [20, -34, 14], [-30, 34, 8], [48, 32, -20], [-46, -34, -14]]; M('kupffer').add(surface((x, y, z) => { const X = x - c[0], Y = y - c[1], Z = z - c[2]; let d = Math.hypot(X / 1.7, Y, Z) - 24 - 5 * Math.abs(noise(x * 0.07, y * 0.07, z * 0.07)); for (const a of arm) d = smin(d, capsule(X, Y, Z, [a[0] * 0.3, a[1] * 0.3, a[2] * 0.3], a, 7, 2.2), 9); return d - 1.5 * noise(x * 0.16, y * 0.16, z * 0.16); }, [c[0] - 106, c[1] - 44, -84], [c[0] + 106, c[1] + 44, 6], 1.8)); }
for (const [x, y] of [[330, 168], [-250, 196], [-190, -160], [250, -196]]) blob(M('platelet'), I2, [x, y + sway(x), -14], [11, 5, 10], unit([1, 0.4 * R.n(), 0]), [0, 1, 0], 2, 1.6, x, 2);
// organelles: placed one by one without overlaps
const put = []; const free = (p, r) => put.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1], (q[2] - p[2]) * 0.8) > q[3] + r);
const room = (cx, cy, seed, m) => { const f = outer(cx, cy, seed); return (p) => f(...p) < -m; };
const mitoCut = [0, 1, 2].map((k) => { const L = 7 + k * 1.6, c = (x, y, z) => capsule(x, y, z, [-L, -0.4, 0], [L, 0.4 + k * 0.4, 0], 4.1); return surface((x, y, z) => { const d = c(x, y, z); if (d > 2) return d; const i = Math.round((x + 0.35 * Math.sin(y * 1.4)) / 1.75), side = i & 1 ? 1 : -1, w = Math.abs(x + 0.35 * Math.sin(y * 1.4) - i * 1.75) - 0.34; const plate = Math.max(w, side * y - 1.9, d + 0.7), shell = Math.max(d, -d - 0.55), inner = Math.max(d + 0.85, -d - 1.3); return smax(Math.min(shell, inner, plate), z - 0.4, 0.15); }, [-L - 5, -5.4, -5], [L + 5, 5.8, 1], 0.36); });
const mitoWhole = [0, 1].map((k) => { const L = 8 + k * 3; return surface((x, y, z) => capsule(x, y, z, [-L, 0, 0], [L, 1.2, 0], 4.1) - 0.14 * Math.sin(x * 1.5 + 0.8 * Math.sin(y)) - 0.7 * noise(x * 0.22 + k * 9, y * 0.22, z * 0.22), [-L - 6, -6, -6], [L + 6, 7, 6], 0.9); });
const fill = ([cx, cy, seed], n, detail) => {
  const inside = room(cx, cy, seed, 17); let k = 0;
  for (let g = 0; k < n && g < n * 90; g++) { const near = detail && k < 26, a = R.r() * TAU, q = near ? R.u(62, 98) : 0; const p = near ? [cx + 1.25 * q * Math.cos(a), cy + q * Math.sin(a), R.u(-16, -3)] : [cx + R.u(-122, 122), cy + sway(cx) + R.u(-104, 104), R.u(-62, -6)]; if (Math.abs(p[0]) > 560 || Math.abs(p[1]) > 325 || !inside(p) || !free(p, detail ? 7.2 : 9)) continue; const cut = p[2] > -17 && (detail || R.r() < 0.5); put.push([...p, detail ? 7.5 : 9]); M(cut ? 'mito-in' : 'mito').add(place(cut ? mitoCut[Math.floor(R.r() * 3)] : mitoWhole[Math.floor(R.r() * 2)], p, cut ? [0, 0, R.r() * 360] : [0, R.u(-40, 40), R.r() * 360], detail ? 1 : 1.15)); k++; }
};
const nucleus = (x, y, r, seed) => { // resting nucleus: loose chromatin and a nucleolus
  const z0 = -10; put.push([x, y, z0, r + 5]); M('nuc-shell').add(surface((X, Y, Z) => smax(smax(sphere(X, Y, Z, x, y, z0, r), -sphere(X, Y, Z, x, y, z0, r - 2.6), 0.4), Z - 2, 0.5), [x - r - 3, y - r - 3, z0 - r - 3], [x + r + 3, y + r + 3, 6], 1.5));
  M('nuc-chromatin').add(surface((X, Y, Z) => { const d = sphere(X, Y, Z, x, y, z0, r - 3); return d > 3 ? d : smax(smax(d, Z + 3 - 5 * noise(X * 0.11 + seed, Y * 0.11, 4), 1.5), -(0.02 + noise(X * 0.105 + seed, Y * 0.105, Z * 0.105)) * 13, 2); }, [x - r, y - r, z0 - r], [x + r, y + r, 8], 1.4)); M('nuc-nucleolus').add(surface((X, Y, Z) => sphere(X, Y, Z, x + 0.2 * r, y + 0.16 * r, -4, 0.24 * r) - 1.4 * noise(X * 0.24, Y * 0.24, Z * 0.24), [x - 0.2 * r, y - 0.25 * r, -18], [x + 0.6 * r, y + 0.55 * r, 10], 1.1));
};
put.push([0, 0, 0, 54], [136, -4, -10, 22], [-136, 6, -10, 22]);
nucleus(-316, -30, 34, 1); nucleus(-232, 26, 33, 5); nucleus(286, 6, 40, 9); nucleus(-524, 10, 38, 13); nucleus(528, 6, 38, 17);
for (const [x, y] of [[-410, 330], [-130, 324], [140, 330], [408, 330], [-398, -330], [-138, -326], [142, -332], [412, -330]]) nucleus(x, y, 37, x * 0.01 + y);
// rough ER: stacked sheets around the middle nucleus, dotted with ribosomes; Golgi stack towards the bile channel
const er = (a0, a1, r0, n, z0) => { for (let i = 0; i < n; i++) { const w = (a) => r0 + i * 4.6 + 1.6 * Math.sin(a * 6 + i * 0.6) + 1.1 * Math.sin(a * 11 + i); const lim = (a) => Math.max(a0 + 0.06 * i - a, a - a1 + 0.05 * i); const [cx, cy] = [0, 0]; const A = (x, y) => { let a = Math.atan2(y, x / 1.12); while (a < a0 - 1) a += TAU; return a; }; const e = r0 + n * 4.6 + 6;
  M('er').add(surface((x, y, z) => { const rr = Math.hypot(x / 1.12 - cx, y - cy); if (rr < r0 - 8 || rr > e + 4) return 5; const a = A(x, y), d = rr - w(a); if (Math.abs(d) > 5) return Math.abs(d) - 1; return smax(smax(Math.abs(d) - 1.05, Math.abs(z - z0) - 13, 0.8), lim(a) * rr, 1.5); }, [-e * 1.12, -e, z0 - 15], [e * 1.12, e, z0 + 15], 0.95));
  for (let k = 0; k < 520; k++) { const a = R.u(a0 + 0.06 * i + 0.03, a1 - 0.05 * i - 0.03), rr = w(a) + (R.r() < 0.5 ? 1.35 : -1.35), z = R.r() < 0.4 ? z0 + 13 - 0.3 : z0 + R.u(-4, 13); blob(M('ribosome'), I0, [rr * Math.cos(a) * 1.12, rr * Math.sin(a), z], [0.62, 0.62, 0.62]); } }
  for (let a = a0; a < a1; a += 0.1) put.push([(r0 + n * 2.3) * Math.cos(a) * 1.12, (r0 + n * 2.3) * Math.sin(a), z0, n * 2.6 + 3]); };
er(2.35, 3.95, 58, 4, -15); er(5.0, 6.15, 58, 4, -15); er(0.75, 1.75, 58, 3, -17);
{ const g = [98, 26]; for (let i = 0; i < 6; i++) M('golgi').add(surface((x, y, z) => { const c = Math.cos(0.5), s = Math.sin(0.5), u = (x - g[0]) * c + (y - g[1]) * s, v = -(x - g[0]) * s + (y - g[1]) * c + 8 - i * 3.3 - 0.013 * u * u; const L = 19 - Math.abs(i - 2) * 1.6; return smax(Math.abs(v) - 0.95 - 1.0 * Math.max(0, Math.min(1, (Math.abs(u) - L + 5) / 5)), Math.hypot(u, (z + 12) * 1.6) - L, 1.4); }, [g[0] - 27, g[1] - 24, -28], [g[0] + 27, g[1] + 28, 3], 0.8)); for (let i = 0; i < 26; i++) { const a = R.r() * TAU, q = R.u(20, 27); blob(M('golgi'), I1, [g[0] + q * Math.cos(a), g[1] + q * 0.85 * Math.sin(a), R.u(-18, -4)], [1.5, 1.5, 1.5]); } put.push([...g, -12, 27]); }
// fat droplets, lysosomes and peroxisomes, smooth ER tubes, glycogen grains
const sprinkle = (k, n, r0, r1, box, detail, geo) => { for (let i = 0, g = 0; i < n && g < n * 60; g++) { const r = R.u(r0, r1), p = [R.u(-126, 126), R.u(-108, 108), R.u(-50, -r - 1)]; if (!box(p) || !free(p, r + 1)) continue; put.push([...p, r]); blob(M(k), geo, p, [r, r, r], [1, 0, 0], [0, 1, 0], 2, detail, p[0], 1.6); i++; } };
const inMain = room(0, 0, 0, 16);
sprinkle('fat', 6, 7, 11, inMain, 0, I3); fill(CELLS[0], 92, true); sprinkle('lysosome', 60, 2.2, 4.2, inMain, 0.25, I2);
for (const i of [1, 2]) fill(CELLS[i], 34, false); for (const i of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) fill(CELLS[i], 12, false);
for (let i = 0; i < 60; i++) { let p = [R.u(-120, 120), R.u(-104, 104), R.u(-46, -20)]; if (!inMain(p) || Math.hypot(p[0], p[1]) < 84) continue; const w = [p]; let d = unit([R.n(), R.n(), 0.3 * R.n()]); for (let k = 0; k < 13; k++) { d = unit([d[0] + 0.8 * R.n(), d[1] + 0.8 * R.n(), 0.3 * R.n()]); const q = [p[0] + d[0] * 7, p[1] + d[1] * 7, p[2] + d[2] * 4]; if (!inMain(q) || Math.hypot(q[0], q[1]) < 76) break; w.push((p = q)); } if (w.length > 2) pipe(M('ser'), spline(w, 4).map((q) => [...q, 1.15]), 7); }
for (let i = 0; i < 900; i++) { const c = [R.u(-122, 122), R.u(-106, 106), R.u(-30, -3)]; if (!inMain(c) || Math.hypot(c[0], c[1]) < 53) continue; for (let k = 0; k < 6; k++) blob(M('glycogen'), I0, [c[0] + 1.6 * R.n(), c[1] + 1.6 * R.n(), c[2] + R.n()], [0.62, 0.62, 0.62]); }
for (const c of [CELLS[1], CELLS[2]]) { const ok = room(...c, 14); for (let i = 0, g = 0; i < 26 && g < 900; g++) { const r = R.u(2.6, 7), p = [c[0] + R.u(-120, 120), R.u(-104, 104), R.u(-40, -r)]; if (!ok(p) || !free(p, r + 1)) continue; put.push([...p, r]); blob(M(r > 5.6 ? 'fat' : 'lysosome'), I2, p, [r, r, r]); i++; } }
// more cells behind the plate
for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) blob(M('behind'), I3, [i * 262 + (j & 1) * 130, j * 176 + 90, -330], [136, 92, 90], [1, 0, 0], [0, 1, 0], 4, 6, i * 3 + j, 1.2);
{ const b = M('behind'), k = b.P.length / 3; b.P.push(-620, -360, -400, 620, -360, -400, 620, 360, -400, -620, 360, -400); for (let i = 0; i < 4; i++) b.N.push(0, 0, 1); b.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
await write('journey-cell', part);
