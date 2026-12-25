// Liver tissue: lobules as columns, 1 unit = 10 µm → shapes/journey-lobule.glb    node scripts/illustrations/shapes/journey-lobule.mjs
// Layout after the classic lobule (portal triads at the corners, central vein in the middle, cords of cells between
// blood-filled sinusoids). True to scale: lobule 1.2 mm, cells 25 µm, sinusoids about 10 µm. Column heights are schematic.
import { noise, write } from './sculpt.mjs';
import { Mesh, TAU, blob, ico, lathe, rng } from './journey-kit.mjs';
const S = 118, R = rng(29), I0 = ico(0), I1 = ico(1), I2 = ico(2);
const part = {}; const M = (k) => (part[k] ??= new Mesh());
const sites = []; for (let j = -4; j <= 3; j++) for (let i = -4; i <= 4; i++) { const main = i === 0 && j === 0; const x = (i + (j & 1 ? 0.5 : 0)) * S + (main ? 0 : 17 * R.n()), z = j * S * 0.866 + (main ? 0 : 17 * R.n()); sites.push({ x, z, main, h: main ? 0 : -7 - 19 * R.r() }); }
const near = (x, z, not) => { let b = 1e9, w = null; for (const s of sites) if (s !== not) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < b) { b = d; w = s; } } return [w, Math.sqrt(b)]; };
// distance to the border of the Voronoi cell of s (positive inside)
const edge = (s, x, z) => { let d = 1e9; for (const o of sites) if (o !== s) { const dx = o.x - s.x, dz = o.z - s.z, l = Math.hypot(dx, dz); if (l > 2.4 * S) continue; d = Math.min(d, l / 2 - ((x - s.x) * dx + (z - s.z) * dz) / l); } return d; };
const inView = (x, z) => Math.abs(x - 0.19 * z) < 232 && z > -200 && z < 200;
const reach = (s, a) => { let lo = 5, hi = 110; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; edge(s, s.x + m * Math.cos(a), s.z + m * Math.sin(a)) > 1.9 ? (lo = m) : (hi = m); } return lo; };
const cell = (s, x, y, z, a, k = 1) => { const c = Math.cos(a), e = Math.sin(a), hue = s.main ? 'cells-main' : R.r() < 0.5 ? 'cells-a' : 'cells-b'; blob(M(hue), I2, [x, y - 1.2, z], [1.5 * k, 1.5, 1.42 * k], [c, 0, e], [0, 1, 0], 2.9, 0.16, x * 3 + z, 1.6); blob(M('nuclei'), I1, [x + 0.3 * R.n(), y + 0.12, z + 0.3 * R.n()], [0.52, 0.26, 0.52]); };
const target = [];
for (const s of sites) {
  if (!inView(s.x - Math.sign(s.x) * 62, s.z - Math.sign(s.z) * 62)) continue;
  // cords: rays that branch when the gap to the next one gets wide enough for another cord
  let rays = Array.from({ length: 11 }, (_, i) => ({ t: (i / 11) * TAU + 0.1 * R.n(), d: R.u(0, 2.5) })); const w = 3.45;
  for (let r = 6.8; r < 84; r += 0.5) {
    const n = rays.length, T = rays.map((q) => q.t); rays.forEach((q, i) => { const a = T[(i + n - 1) % n] - (i === 0 ? TAU : 0), b = T[(i + 1) % n] + (i === n - 1 ? TAU : 0); q.t += 0.2 * ((a + b) / 2 - q.t) + (0.24 * noise(r * 0.075 + i * 7, s.x * 0.1, i)) / Math.max(r, 12); });
    for (let i = rays.length - 1; i >= 0; i--) { const a = rays[i], b = rays[(i + 1) % rays.length], g = (b.t + (i === rays.length - 1 ? TAU : 0) - a.t) * r; if (g > 1.72 * w * (0.86 + 0.3 * Math.abs(noise(i * 3.3, r, s.z)))) { const left = R.r() < 0.5, G = g / r; rays.splice(i + 1, 0, { t: a.t + G * (left ? 0.36 : 0.64), d: 1.2 }); } }
    for (const q of rays) {
      q.d += 0.5; if (q.d < 2.62) continue; q.d = 0.16 * R.n(); const x = s.x + r * Math.cos(q.t), z = s.z + r * Math.sin(q.t); if (!inView(x, z) || edge(s, x, z) < 2.3) continue;
      const y = s.h + 0.35 * R.n() + 1.4 * noise(x * 0.05, z * 0.05, 3); cell(s, x, y, z, q.t); if (s.main) target.push([x, y, z, q.t]);
      if (R.r() < 0.12) { const g = q.t + 1.85 / r; cell(s, s.x + r * Math.cos(g), y - 0.5, s.z + r * Math.sin(g), q.t, 0.8); }
      else if (R.r() < 0.5) { const g = q.t + 1.87 / r; blob(M('blood'), I0, [s.x + r * Math.cos(g), y - 0.7 - 0.4 * R.r(), s.z + r * Math.sin(g)], [0.46, 0.2, 0.46], [1, 0, 0], [0.4 * R.n(), 0.9, 0.4 * R.n()]); }
    }
  }
  // sinusoid floor (blood) and the sides of the column
  const N = 150, top = s.h - 2.1, f = M(s.main ? 'floor-main' : 'floor'), k = f.P.length / 3; f.P.push(s.x, top, s.z); f.N.push(0, 1, 0);
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, q = reach(s, a) - 1.4, x = s.x + q * Math.cos(a), z = s.z + q * Math.sin(a); f.P.push(x, top, z, x, top, z, x, top - 44, z); f.N.push(0, 1, 0, Math.cos(a), 0, Math.sin(a), Math.cos(a), 0, Math.sin(a)); const p = k + 1 + i * 3, n = k + 1 + ((i + 1) % N) * 3; f.I.push(k, n, p, p + 1, n + 1, n + 2, p + 1, n + 2, p + 2); }
  let a = 0; while (a < TAU) { const q = reach(s, a) - 0.5, x = s.x + q * Math.cos(a), z = s.z + q * Math.sin(a); if (Math.sin(a) > -0.35 && inView(x, z)) for (let y = s.h - 2.3; y > s.h - 34; y -= 2.7) cell(s, x + 0.2 * R.n(), y + 1.2, z + 0.2 * R.n(), a + 1.57, 0.98); a += 3.55 / q / Math.max(0.62, Math.abs(Math.cos(((a / TAU) * 6 - Math.round((a / TAU) * 6)) * 1.0472))); }
  // central vein: a thin wall, open lumen
  if (inView(s.x, s.z)) { const v = 5.4 + (s.main ? 0.6 : R.n()); lathe(M('vein'), [s.x, s.h, s.z], [[v - 0.2, -8], [v + 0.55, -3], [v + 0.6, 0.6], [v + 0.35, 1.15], [v - 0.25, 1.15], [v - 0.5, 0.6], [v - 0.55, -9]], 56, [0, 1, 0], 0.12, s.x); lathe(M('lumen'), [s.x, s.h - 8.6, s.z], [[v, 0], [0.01, 0]], 40); for (let i = 0; i < 26; i++) { const t = R.r() * TAU, q = (v - 1.3) * Math.sqrt(R.r()); blob(M('blood'), I1, [s.x + q * Math.cos(t), s.h - 6 - 2.6 * R.r(), s.z + q * Math.sin(t)], [0.8, 0.3, 0.8], [1, 0, 0], [0.5 * R.n(), 0.85, 0.5 * R.n()]); } }
}
// portal triads where three lobules meet: vein, artery, bile duct in a pad of connective tissue
const seen = [], triad = []; for (const a of sites) for (const b of sites) for (const c of sites) { if (!(a.x < b.x || (a.x === b.x && a.z < b.z)) || !(b.x < c.x || (b.x === c.x && b.z < c.z))) continue; const D = 2 * (a.x * (b.z - c.z) + b.x * (c.z - a.z) + c.x * (a.z - b.z)); if (Math.abs(D) < 1) continue; const A = a.x ** 2 + a.z ** 2, B = b.x ** 2 + b.z ** 2, C = c.x ** 2 + c.z ** 2, x = (A * (b.z - c.z) + B * (c.z - a.z) + C * (a.z - b.z)) / D, z = (A * (c.x - b.x) + B * (a.x - c.x) + C * (b.x - a.x)) / D; const d = Math.hypot(a.x - x, a.z - z); if (near(x, z)[1] < d - 0.5 || d > 95 || !inView(x, z)) continue; if (seen.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4)) continue; seen.push([x, z]); triad.push({ x, z, h: Math.max(a.h, b.h, c.h) }); }
for (const { x, z, h } of triad) {
  const t = R.r() * TAU, y = h + 1.5, tube = (k, a, q, r, wall, up) => lathe(M(k), [x + q * Math.cos(a), y, z + q * Math.sin(a)], [[r, -2], [r, up - 0.6], [r - 0.15, up - 0.1], [r - wall * 0.5, up + 0.1], [r - wall, up - 0.1], [r - wall - 0.1, up - 0.8], [r - wall - 0.15, -10]], 40, [0, 1, 0], 0.07, x + a);
  lathe(M('stroma'), [x, h, z], [[10.5, -46], [9, -14], [8.8, -3], [8.3, -0.6], [6.5, 0.5], [0.01, 0.7]], 48, [0, 1, 0], 0.22, x);
  tube('portal', t, 3.1, 4.4, 0.7, 1.6); tube('artery', t + 2.5, 5, 1.95, 0.85, 2.4); tube('duct', t - 2.4, 4.9, 1.75, 0.8, 2); lathe(M('lumen'), [x + 3.1 * Math.cos(t), y - 0.2, z + 3.1 * Math.sin(t)], [[3.9, 0], [0.01, 0]], 30); for (let i = 0; i < 16; i++) { const e = R.r() * TAU, q = 3 * Math.sqrt(R.r()); blob(M('blood'), I1, [x + 3.1 * Math.cos(t) + q * Math.cos(e), y + 0.1 + 0.5 * R.r(), z + 3.1 * Math.sin(t) + q * Math.sin(e)], [0.75, 0.28, 0.75], [1, 0, 0], [0.5 * R.n(), 0.85, 0.5 * R.n()]); }
}
{ const f = M('deep'); f.P.push(-260, -40, -260, 260, -40, -260, 260, -40, 260, -260, -40, 260); for (let i = 0; i < 4; i++) f.N.push(0, 1, 0); f.I.push(0, 2, 1, 0, 3, 2); }
console.log('triads of the middle lobule', triad.filter((t) => Math.hypot(t.x, t.z) < 90).map((t) => [t.x, t.h, t.z].map((v) => +v.toFixed(1)).join(' ')).join(' | '));
console.log('cells right of the vein', target.filter(([x, , z]) => x > 22 && x < 40 && Math.abs(z) < 5).map((v) => v.map((q) => +q.toFixed(2)).join(' ')).join(' | '));
await write('journey-lobule', part);
