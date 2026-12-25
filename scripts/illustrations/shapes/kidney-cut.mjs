/**
 * The left kidney cut open from the front (kidney-filter). The outline is that of the HuBMAP reference kidney seen from the front; pyramids,
 * calyces, pelvis and vessels are sculpted inside it. Units: 5.1 = 1 mm, zero in the middle, y up, hilum on the left (towards the spine).
 *   node scripts/illustrations/shapes/kidney-cut.mjs   → shapes/kidney-cut.glb
 */
import { NodeIO } from '@gltf-transform/core';
import { smax, smin, surface, write } from './sculpt.mjs';
import { ball, balls, curve, fbm, keep, merge, noise, place, seeded, sheet, skin, step01, tube } from './kidney-kit.mjs';

const K = 5.1, PI = Math.PI, D2 = PI / 180, r = seeded(2024), O = {};
/* ── outline: the farthest point of the scanned capsule in each direction, smoothed ── */
const doc = await new NodeIO().read('research/evidence/anatomy/hra/3d-vh-m-kidney-l.glb'), A = doc.getRoot().listNodes().find((n) => /capsule/.test(n.getName())).getMesh().listPrimitives()[0].getAttribute('POSITION').getArray();
const NA = 180, raw = new Float64Array(NA); for (let i = 0; i < A.length; i += 3) { const x = (A[i] - 0.074) * 1000, y = (A[i + 1] - 0.303) * 1000, k = ((Math.round((Math.atan2(y, x) / (2 * PI)) * NA) % NA) + NA) % NA; for (let d = -1; d < 2; d++) raw[(k + d + NA) % NA] = Math.max(raw[(k + d + NA) % NA], Math.hypot(x, y)); }
let R = Array.from(raw); for (let t = 0; t < 14; t++) R = R.map((v, i) => (R[(i + NA - 1) % NA] + 2 * v + R[(i + 1) % NA]) / 4); const rad = (a) => { const u = ((a / (2 * PI)) * NA + NA * 4) % NA, i = Math.floor(u), t = u - i; return (R[i] * (1 - t) + R[(i + 1) % NA] * t) * K; };
const poly = Array.from({ length: 360 }, (_, i) => { const a = i * D2; return [Math.cos(a) * rad(a), Math.sin(a) * rad(a)]; });
/** depth below the surface of the kidney, > 0 inside */
const deep = (x, y) => { let d = 1e9; for (let i = 0; i < 360; i++) { const a = poly[i], b = poly[(i + 1) % 360], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t)); } return Math.hypot(x, y) < rad(Math.atan2(y, x)) ? d : -d; };
/* ── pyramids: tip [mm] and direction ── */
const PY = [[-19, 21, 150], [-15, 30, 112], [-4, 29, 72], [5.5, 18, 36], [8.5, 3, 4], [7, -12, -26], [1, -25, -60], [-9, -29, -104]].map(([x, y, a]) => ({ x: x * K, y: y * K, u: [Math.cos(a * D2), Math.sin(a * D2)], a }));
const CT = 8.2 * K, one = (p, x, y, dp) => { const dx = x - p.x, dy = y - p.y, t = dx * p.u[0] + dy * p.u[1], q = Math.abs(-dx * p.u[1] + dy * p.u[0]); return smax(smax((q - 11 - 0.6 * t) * 0.86, -t - 2, 10), CT - dp + 2.4 * noise(x * 0.05, y * 0.05, 3), 16); };
const pyr = (x, y, dp) => { let a = 1e9, b = 1e9, i = -1; PY.forEach((p, k) => { const f = one(p, x, y, dp); if (f < a) { b = a; a = f; i = k; } else if (f < b) b = f; }); return { f: Math.max(a, 6 - (b - a) * 0.5), i }; };
const cap = (x, y, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - (ra + (rb - ra) * t); };
const mm = (L) => L.map((v) => v * K), sinus = (x, y) => { let d = cap(x, y, mm([-34, -7]), mm([-12, -2]), 9 * K, 9.5 * K); d = smin(d, cap(x, y, mm([-10, 19]), mm([-3, 2]), 7 * K, 9 * K), 20); d = smin(d, cap(x, y, mm([-3, 2]), mm([-6, -18]), 9 * K, 7.4 * K), 20); return d + 4 * noise(x * 0.04, y * 0.04, 6); };
/* ── the cut face ── */
{
  const M = sheet((x, y) => {
    const dp = deep(x, y), p = pyr(x, y, dp), s = sinus(x, y); let z = 0; if (dp < 5) z = 1.6 * Math.sqrt(Math.max(0, dp / 5)) - 1;
    else if (p.f < 0) { const q = PY[p.i], a = Math.atan2(-(x - q.x + q.u[0] * 34) * q.u[1] + (y - q.y + q.u[1] * 34) * q.u[0], (x - q.x + q.u[0] * 34) * q.u[0] + (y - q.y + q.u[1] * 34) * q.u[1]); z = 1.3 * Math.sin(a * 120 + 2 * noise(x * 0.03, y * 0.03, 4)) + 2.6 * (1 - Math.exp(p.f / 6)) + 0.6; if (s < 4) z += 3; }
    else { const a = Math.atan2(y, x); z = -0.6 + 1.5 * fbm(x * 0.14, y * 0.14, 2, 3) + 0.9 * Math.sin(a * 170 + 3 * noise(x * 0.03, y * 0.03, 9)) * step01(CT + 8, CT - 14, dp) * step01(8, 18, dp); }
    if (s < 6 && p.f > -2) z -= 34 * step01(6, -12, s); return [x, y, z];
  }, (x, y) => { const dp = deep(x, y), p = pyr(x, y, dp), s = sinus(x, y), q = PY[p.i], a = Math.atan2(-(x - q.x + q.u[0] * 34) * q.u[1] + (y - q.y + q.u[1] * 34) * q.u[0], (x - q.x + q.u[0] * 34) * q.u[0] + (y - q.y + q.u[1] * 34) * q.u[1]); return [-dp, dp - 5, p.f, Math.max(-s, 0) > 0 && p.f > -2 ? s : Math.max(s, 0.01), Math.sin(a * 40 + 2.4 * noise(x * 0.02, y * 0.02, 4)) - 0.35]; }, [-62 * K, 40 * K], [-56 * K, 60 * K], 1.35);
  O.rind = keep(M, (q) => q(0), (q) => q(1), (q) => -q(3)); O.cortex = keep(M, (q) => q(0), (q) => -q(1), (q) => -q(2), (q) => -q(3)); O['pyramid-a'] = keep(M, (q) => -q(1), (q) => q(2), (q) => -q(4)); O['pyramid-b'] = keep(M, (q) => -q(1), (q) => q(2), (q) => q(4)); O.sinus = keep(M, (q) => q(0), (q) => q(3), (q) => -q(2));
  // the back half, round and smooth
  O.back = sheet((a, t) => { const q = rad(a), c = Math.cos(t), k = 1 + 0.004 * fbm(Math.cos(a) * 3, Math.sin(a) * 3, t * 2, 3); return [Math.cos(a) * q * c * k, Math.sin(a) * q * c * k, -Math.sin(t) * 25 * K]; }, null, [0, 2 * PI], [0, PI / 2 - 0.02], PI / 120, PI / 60, true);
  // glomeruli: a fifth of a millimetre each, only in the cortex
  const G = []; for (let i = 0; i < 9000 && G.length < 1500; i++) { const a = 2 * PI * r(), q = rad(a) * Math.sqrt(r()), x = Math.cos(a) * q, y = Math.sin(a) * q, dp = deep(x, y); if (dp < 9 || pyr(x, y, dp).f < 5 || sinus(x, y) < 12 || dp > CT + 40) continue; G.push([x, y, 0.4, 1.25 + 0.3 * r()]); } O.glomeruli = balls(G, 1);
}
/* ── calyces and pelvis, cut open like the kidney ── */
let BODY; const HUB = [mm([-10, 15]), mm([-5, -1]), mm([-8, -17])]; // where the cups join
{
  const seg = []; PY.forEach((p, i) => { const h = HUB[i < 3 ? 0 : i < 6 ? 1 : 2], t = [p.x + p.u[0] * 9, p.y + p.u[1] * 9], n = [p.x - p.u[0] * 15, p.y - p.u[1] * 15]; seg.push([t, [p.x - p.u[0] * 4, p.y - p.u[1] * 4], 19.5, 16], [[p.x - p.u[0] * 4, p.y - p.u[1] * 4], n, 15, 10], [n, h, 9.5, 12]); });
  seg.push([HUB[0], mm([-15, -4]), 13, 20], [HUB[1], mm([-15, -6]), 16, 24], [HUB[2], mm([-15, -8]), 13, 21], [mm([-15, -6.5]), mm([-23, -10]), 25, 20], [mm([-23, -10]), mm([-31, -13.5]), 20, 11]);
  const c3 = (x, y, z, [a, b, ra, rb]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z + 3) - (ra + (rb - ra) * t); };
  const body = (x, y, z) => { let d = 1e9; for (const s of seg) d = smin(d, c3(x, y, z, s), 7); return d; }; BODY = body; const lip = (x) => 6 + 26 * step01(-19 * K, -30 * K, x);
  const papilla = (x, y) => { let f = 1e9; for (const p of PY) f = Math.min(f, one(p, x, y, 400)); return f; };
  const wall = (x, y, z) => { const d = body(x, y, z); return smax(smax(Math.abs(d + 1.8) - 1.8, z - lip(x), 1.6), 1.5 - papilla(x, y) - 900 * (z < -40 ? 1 : 0), 1.5); };
  const m = { ...surface(wall, [-33 * K, -36 * K, -30], [16 * K, 39 * K, 31], 1.3), S: [] }; O.pelvis = keep(m, (_, x, y, z) => body(x, y, z) + 1.5 > 0 ? -1 : 1); O['pelvis-in'] = keep(m, (_, x, y, z) => -(body(x, y, z) + 1.5));
  O.ureter = skin(curve([[-29 * K, -12.4 * K, -3, 12.4], [-34 * K, -16.5 * K, -3, 11.5], [-37.5 * K, -25 * K, -3, 10], [-38.5 * K, -40 * K, -3, 10], [-38 * K, -75 * K, -3, 10], [-36 * K, -120 * K, -3, 10]], 2), { relief: (s, f) => 0.7 * Math.sin(f * 7 + 0.02 * s), ds: 3 });
}
/* ── fat in the hollow ── */
{ const F = [], own = []; for (let i = 0; i < 20000 && F.length < 420; i++) { const x = (-40 + 52 * r()) * K, y = (-28 + 60 * r()) * K, s = sinus(x, y), dp = deep(x, y); if (s > -1 || dp < -30 || pyr(x, y, dp).f < 3) continue; const q = 5 + 4 * r(), z = -20 + 13 * r(); if (BODY(x, y, 0) < q + 1) continue; if (own.some((o) => Math.hypot(o[0] - x, o[1] - y, o[2] - z) < 0.8 * (o[3] + q))) continue; own.push([x, y, z, q]); F.push(place(ball((a, b, c) => q * (1 + 0.07 * noise(a * 1.7 + i, b * 1.7, c * 1.7)), 3), [x, y, z])); } O.fat = merge(F); }
/* ── vessels: main stem, branches through the columns, arcs over the pyramids, twigs in the cortex ── */
{
  const T = { artery: [], vein: [] }, tw = { artery: [], vein: [] }; const go = (k, p, thin) => (thin ? tw : T)[k].push(thin ? tube(p, 7, 4) : tube(p, 16, 8));
  const between = [[-34, 32, 150, 0], ...PY.slice(0, -1).map((p, i) => { const q = PY[i + 1]; return [(p.x + q.x) / 2 / K, (p.y + q.y) / 2 / K, (p.a + q.a) / 2, 1]; })].filter((b) => b[3]);
  const base = (x, y, a) => { let t = 0; const u = [Math.cos(a), Math.sin(a)]; while (t < 400 && deep(x + u[0] * t, y + u[1] * t) > CT + 1) t += 1; return [x + u[0] * t, y + u[1] * t]; };
  for (const [k, dy, z0, w] of [['artery', 11, 25, 0.8], ['vein', 4, 34, 0.98]]) {
    const off = k === 'artery' ? 4.5 : -4.5, hub = [[-14, 13 + dy * 0.5], [-7, 4 + dy * 0.5], [-14, -8 + dy * 0.5]], stem = [mm([-25, -1 + dy])[0], mm([-25, -1 + dy])[1]];
    go(k, [[-90 * K, (5 + dy) * K, z0 - 14, 13 * w], [-60 * K, (3 + dy) * K, z0 - 6, 13 * w], [-40 * K, (0.6 + dy) * K, z0, 13 * w], [...stem, z0, 12.5 * w], [stem[0] + 14, stem[1] + 1, z0, 11 * w]]);
    hub.forEach((h) => go(k, [[stem[0] - 20, stem[1], z0, 9 * w], [...stem, z0, 9 * w], [h[0] * K, h[1] * K, z0 - 5, 7.6 * w], [h[0] * K + 12, h[1] * K + (h[1] > 5 ? 10 : h[1] < -5 ? -10 : 0), z0 - 10, 6.4 * w]]));
    between.forEach(([x, y, a], i) => {
      const u = [Math.cos(a * D2), Math.sin(a * D2)], v = [-u[1], u[0]], h = hub[i < 3 ? 0 : i < 6 ? 1 : 2], p = [x * K + v[0] * off, y * K + v[1] * off], e = base(p[0], p[1], a * D2), at = (t) => [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t];
      go(k, [[h[0] * K, h[1] * K, z0 - 5, 6.4 * w], [(h[0] * K + p[0]) / 2, (h[1] * K + p[1]) / 2, z0 - 9, 5.6 * w], [...p, 7, 5 * w], [...at(0.5), 3, 4.4 * w], [...at(1), 2, 3.8 * w]]);
      for (const s of [-1, 1]) { // arcs over the two neighbours
        const n = 9, L = [], A0 = a * D2, q = PY[s > 0 ? i : i + 1], step = Math.abs((q.a - a) * D2) * 0.95 / n; for (let j = 0; j <= n; j++) { const c = [q.x - q.u[0] * 10, q.y - q.u[1] * 10], a1 = Math.atan2(e[1] - c[1], e[0] - c[0]), a2 = q.a * D2, t = j / n; let d = a2 - a1; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; const b = base(c[0], c[1], a1 + d * t), g = Math.hypot(b[0] - c[0], b[1] - c[1]) + (k === 'vein' ? -5.5 : 1); const X = [c[0] + ((b[0] - c[0]) / Math.hypot(b[0] - c[0], b[1] - c[1])) * g, c[1] + ((b[1] - c[1]) / Math.hypot(b[0] - c[0], b[1] - c[1])) * g]; L.push(j ? [...X, 2, (3.6 - 1.7 * t) * w] : [...e, 2, 3.8 * w]); } void A0; void step; go(k, L);
        L.forEach((m, j) => { if (j < 1 || (k === 'vein' && j % 2)) return; const dx = m[0] - q.x, dy2 = m[1] - q.y, l = Math.hypot(dx, dy2), U = [dx / l, dy2 / l], len = CT * (0.55 + 0.25 * r()); go(k, [0, 0.35, 0.7, 1].map((t) => [m[0] + U[0] * len * t + 3 * noise(t * 2, j + i, 2), m[1] + U[1] * len * t + 3 * noise(t * 2, j + i, 7), 1.6, 1.5 * (1 - 0.6 * t)]), 1); });
      }
    });
  }
  for (const k of ['artery', 'vein']) { O[k] = merge(T[k]); O[`${k}-twigs`] = merge(tw[k]); }
}
await write('kidney-cut', O);
