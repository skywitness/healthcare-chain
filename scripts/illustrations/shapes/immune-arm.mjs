// The upper arm: muscle fibres, a needle, lipid nanoparticles and the messenger cell that takes them to the node → shapes/immune-arm.glb
//   node scripts/illustrations/shapes/immune-arm.mjs
import { write } from './sculpt.mjs';
import { nucleus, sheet } from './tissue-kit.mjs';
import { at, ball, balls, clock, dendritic, noise, place, seeded, smax, step01, store, surface, tube, virus } from './immune-kit.mjs';
import { scatter } from './worldkit.mjs';
const { add, done } = store(), log = clock(), g = seeded(9);
/* ── muscle: long striped fibres, cut across at their near end ── */
const AX = (() => { const v = [0.74, -0.1, -0.66], l = Math.hypot(...v); return v.map((q) => q / l); })(), UP = [0.134, 0.991, 0], SI = [AX[1] * UP[2] - AX[2] * UP[1], AX[2] * UP[0] - AX[0] * UP[2], AX[0] * UP[1] - AX[1] * UP[0]];
const fibre = (o, r, len, seed) => { // o = centre of the cut end
  const p = (u, a) => { const wob = 1 + 0.05 * noise(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4, u * 0.008) + 0.09 * Math.cos(a * 5 + seed), rr = (r * wob + 0.55 * Math.max(0, Math.sin(u * 1.05)) ) * (1 - 0.05 * step01(8, 0, u)), bend = 9 * Math.sin(u * 0.006 + seed * 0.2); return [0, 1, 2].map((k) => o[k] + AX[k] * u + UP[k] * (Math.sin(a) * rr + bend) + SI[k] * Math.cos(a) * rr); };
  add('fibre', sheet((u, a) => p(u, a), null, [0, len], [0, 6.4], 1.5, 0.16, true));
  add('fibre-cut', sheet((q, a) => p(0, a).map((v, k) => o[k] + (v - o[k]) * q - AX[k] * 1.2 * (1 - q)), null, [0.02, 1], [0, 6.4], 0.14, 0.16)); add('fibre-cut', sheet((q, a) => p(0, a).map((v, k) => o[k] + (v - o[k]) * q - AX[k] * 1.2 * (1 - q)), null, [0.02, 1], [0, 6.4], 0.14, 0.16, true));
  const D = []; for (let i = 0; i < 900 && D.length < 74; i++) { const a = g() * 6.28, q = Math.sqrt(g()) * 0.88, v = p(0, a).map((w, k) => o[k] + (w - o[k]) * q - AX[k] * 1.6); if (D.every((e) => Math.hypot(e[0] - v[0], e[1] - v[1], e[2] - v[2]) > r * 0.19)) D.push([...v, r * 0.07]); } add('dots', balls(D, 1));
  for (let u = 40 + 60 * g(); u < len; u += 90 + 70 * g()) { const a = 0.6 + 1.7 * g(), v = p(u, a); add('fibre-nuclei', place(nucleus(9, 3, 4, Math.round(u), 0.05, 3), v, [0, 0, 12])); }
};
{ const R = 23, L = []; for (let j = -5; j < 14; j++) for (let i = -1; i < 8; i++) L.push([(i - 3) * R * 2.02 + (Math.abs(j) % 2) * R, (j - 4.5) * R * 1.76]); const c = at(1676, 396, -70); L.filter(([a, b]) => Math.hypot(a / 176, b / 340) < 1).forEach(([a, b], i) => fibre([0, 1, 2].map((k) => c[k] + SI[k] * -a + UP[k] * b + AX[k] * (16 * noise(a * 0.05, b * 0.05, 3) + 0.22 * b)), R * (0.94 + 0.1 * g()), 300, i)); log('fibres');
}
/* ── the needle: comes from the upper right, bevelled tip ── */
{ const tip = at(1548, 262, 60), end = at(1960, -70, 190), d = end.map((v, i) => v - tip[i]), l = Math.hypot(...d), t = d.map((v) => v / l), R = 10.5, dist = (x, y, z) => { const v = [x - tip[0], y - tip[1], z - tip[2]], u = v[0] * t[0] + v[1] * t[1] + v[2] * t[2]; return [u, Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - u * u))]; };
  const bev = (x, y, z) => { const [u] = dist(x, y, z); return 26 - u - 1.5 * (y - tip[1] - t[1] * u) * -1 - 0.4 * (z - tip[2] - t[2] * u); }; const lo = tip.map((v, i) => Math.min(v, v + t[i] * 150) - 16), hi = tip.map((v, i) => Math.max(v, v + t[i] * 150) + 16);
  add('steel', surface((x, y, z) => { const [u, r] = dist(x, y, z); return smax(Math.max(r - R, 6.6 - r), Math.max(bev(x, y, z), u - 140), 0.5); }, lo, hi, 1.2)); add('steel-in', surface((x, y, z) => { const [u, r] = dist(x, y, z); return Math.max(Math.abs(r - 6.2) - 0.5, bev(x, y, z) + 1.5, u - 140); }, lo, hi, 1.1)); add('steel', tube([0, 1, 2, 3].map((i) => [...tip.map((v, k) => v + t[k] * (136 + i * 140)), R]), 24, 3)); log('needle');
  /* ── nanoparticles: lipid balls, one opened so that the RNA inside shows ── */
  const lnp = (p, r, open, seed) => { const f = (x, y, z) => Math.hypot(x - p[0], y - p[1], z - p[2]) - r, H = scatter(f, p.map((v) => v - r - 3), p.map((v) => v + r + 3), r * 0.23, seed).filter((q) => !open || q[2] - p[2] < 0.12 * r + 2 * noise(q[0], q[1], 2)); add('lnp', balls(H.map((q) => [q[0], q[1], q[2], r * 0.125]), 2)); add('lnp-in', surface((x, y, z) => Math.max(f(x, y, z) + r * 0.05, open ? z - p[2] - 0.04 * r - 0.03 * r * noise(x * 0.4, y * 0.4, 1) : -99), p.map((v) => v - r - 2), p.map((v) => v + r + 2), r / 11)); if (open) { const h = seeded(seed + 4); let a = h() * 6, q = [0, 0]; const L = []; for (let i = 0; i < 40; i++) { a += (h() - 0.5) * 2.1; let n = [q[0] + 0.24 * r * Math.cos(a), q[1] + 0.24 * r * Math.sin(a)]; if (Math.hypot(...n) > r * 0.76) { a += 2.4; n = [q[0] + 0.24 * r * Math.cos(a), q[1] + 0.24 * r * Math.sin(a)]; } q = n; L.push([p[0] + q[0], p[1] + q[1], p[2] + r * (0.12 + 0.05 * Math.sin(i * 1.9)), r * 0.06]); } add('lnp-rna', tube(L, 8, 5)); } };
  const LN = [[1508, 296, 60, 21, 1], [1466, 246, 40, 13], [1474, 340, 40, 15, 1], [1532, 324, 50, 11], [1440, 292, 30, 12], [1556, 300, 64, 9], [1478, 196, 20, 11], [1426, 352, 30, 12, 1], [1510, 372, 40, 10], [1420, 214, 20, 10], [1536, 222, 30, 9], [1448, 392, 30, 10]]; LN.forEach(([x, y, z, r, o], i) => lnp(at(x, y, z), r, o, i + 3)); log('particles');
}
/* ── messenger cells: one picking up particles, one on its way through the lymph vessel ── */
{ const P = [[1356, 250, 20, 24, 15], [1322, 354, -14, 9.5, 40]]; P.forEach(([x, y, z, u, a], i) => { const p = at(x, y, z); add('messenger', place(dendritic(i ? 14 : 22, [], 0.07, 15), p, [0, 0, a], u)); const v = virus(p, u * 1.02, 40 + i, 'lo', i ? 12 : 16); add('piece', v.spikes); }); }
/* ── single pieces for the moving pictures: far away from the scene ── */
{ const v = virus([0, 3000, 0], 40, 5, 'hi', 28); add('solo-body', v.body); add('solo-spikes', v.spikes); const p = [400, 3000, 0]; add('solo-dc', place(dendritic(14, [], 0.05, 15), p, [0, 0, 30], 40)); add('solo-piece', virus(p, 41, 77, 'hi', 14).spikes); }
void ball; await write('immune-arm', done()); log('written');
