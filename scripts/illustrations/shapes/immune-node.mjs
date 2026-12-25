// Below the lining: loose tissue, fat, a blood vessel, the lymph vessels and a lymph node cut open → shapes/immune-node.glb
//   node scripts/illustrations/shapes/immune-node.mjs
import { write } from './sculpt.mjs';
import { keep, nucleus, sheet } from './tissue-kit.mjs';
import { LEN, THICK as T, along, antibody, at, ball, balls, clock, curve, dendritic, fbm, inside, library, lymphocyte, merge, neutrophil, noise, place, seeded, smax, smin, step01, store, surface, tube, vessel, virus } from './immune-kit.mjs';
const { add, done } = store(), log = clock(), L = await library(), X1 = 2080;
/** depth of a world point under the airway surface */
const SAMPLE = []; for (let s = -30; s <= LEN + 30; s += 9) { const a = inside(s, 0), b = inside(s, 1); SAMPLE.push([a[0], a[1], b[0] - a[0], b[1] - a[1]]); }
const under = (x, y) => { let d = 1e9, k = 0; for (let i = 0; i < SAMPLE.length; i++) { const e = (SAMPLE[i][0] - x) ** 2 + (SAMPLE[i][1] - y) ** 2; if (e < d) { d = e; k = i; } } const q = SAMPLE[k]; return (x - q[0]) * q[2] + (y - q[1]) * q[3]; };

/** plasma cell of radius 1, opened: skin, inside, nucleus pushed to one side, and the stacked sheets where antibodies are made */
const plasma = (seed) => {
  const f = (x, y, z) => Math.hypot(x * 0.88, y * 1.06, z) - 1 - 0.07 * fbm(x * 3 + seed * 5, y * 3, z * 3, 2), n = [-0.5, 0.05, 0.1], g = seeded(seed + 5);
  const er = []; for (const r of [0.72, 0.9, 1.08]) for (const [a, b] of [[-0.75, 0.1], [0.2, 0.85]]) { const P = []; for (let i = 0; i <= 8; i++) { const t = a + ((b - a) * i) / 8, w = 0.03 * Math.sin(i * 1.7 + r * 9); P.push([n[0] + (r + w) * Math.cos(t), n[1] + (r + w) * Math.sin(t), 0.2, 0.05]); } if (Math.max(...P.map((p) => Math.hypot(p[0] * 0.88, p[1] * 1.06))) < 0.88) er.push(tube(P, 6, 2)); } void g;
  return { skin: surface((x, y, z) => smax(smax(f(x, y, z), -f(x, y, z) - 0.15, 0.04), z - 0.4, 0.05), [-1.4, -1.2, -0.3], [1.4, 1.2, 0.6], 0.09), in: surface((x, y, z) => Math.max(f(x, y, z) + 0.1, Math.abs(z - 0.06) - 0.06), [-1.3, -1.1, -0.2], [1.3, 1.1, 0.3], 0.1), nucleus: place(nucleus(0.46, 0.44, 0.3, seed + 3, 0.1, 3), n), sheets: er.length ? merge(er) : tube([[0, 0, 0, 0.01], [0.01, 0, 0, 0.01]], 4, 1) };
};
/* ── lymph node: a bean cut open, seen from the front ── */
const NC = at(985, 412, 0), RX = 192, RY = 158, HI = [NC[0], NC[1] - RY - 6]; // hilum below
const bean = (x, y) => { const a = x - NC[0], b = y - NC[1], k = Math.hypot(a / RX, b / RY); return smax((k - 1) * (k > 0.4 ? Math.hypot(a, b) / k : 160), 34 - Math.hypot(x - HI[0], y - HI[1] + 10), 26) + 2.2 * noise(x * 0.03, y * 0.03, 4); };
const FOL = [[-140, 2, 33], [-102, 74, 36], [-30, 106, 34], [48, 106, 36], [114, 66, 37], [146, -14, 32]].map(([a, b, r]) => [NC[0] + a, NC[1] + b, r]);
const SIN = [[[-172, -30], [-120, -66], [-60, -96], [0, -168]], [[-84, 10], [-62, -44], [-26, -92], [0, -168]], [[-6, -30], [6, -76], [-2, -120], [0, -168]], [[82, 6], [64, -46], [28, -92], [0, -168]], [[176, -38], [124, -72], [62, -98], [0, -168]]].map((c) => along(c.map(([a, b]) => [NC[0] + a, NC[1] + b, 0]), 5).map((q) => q.p));
const sinus = (x, y) => { let d = 99; for (const c of SIN) for (const p of c) { const e = Math.hypot(p[0] - x, p[1] - y); if (e < d) d = e; } return d - 7 - 2.5 * noise(x * 0.06, y * 0.06, 1) - 7 * Math.exp(-(((y - HI[1]) / 34) ** 2)); };
const zone = (x, y) => { const d = bean(x, y); if (d > -17) return 'edge'; for (const [a, b, r] of FOL) { const e = Math.hypot(x - a, y - b); if (e < r) return e < r * 0.6 ? 'germ' : 'b'; } if (y < NC[1] - 14 && sinus(x, y) < 1) return 'sinus'; return y < NC[1] - 22 - 0.0012 * (x - NC[0]) ** 2 ? 'cord' : 't'; };
{
  const relief = (x, y) => { const d = bean(x, y), rim = -9 * step01(-5, -11, d) - 7 * step01(-16, -10, d) * 0; const s = y < NC[1] - 14 ? Math.max(-6 * step01(5, -3, sinus(x, y)), -6) : 0; return (d > -5.5 ? 1.6 - 0.35 * (d + 3) ** 2 : -1 + rim) + s - 14 * step01(-10, -90, d) * (0.6 + 0.4 * step01(HI[1], NC[1], y)) - 0.8 * noise(x * 0.15, y * 0.15, 2); };
  const S = sheet((x, y) => [x, y, relief(x, y)], (x, y) => { const d = bean(x, y); return [d, y < NC[1] - 14 ? sinus(x, y) : 9]; }, [NC[0] - 204, NC[0] + 204], [NC[1] - 172, NC[1] + 172], 1.15);
  add('capsule', keep(S, (v) => v(0), (v) => -7 - v(0))); add('sinus', keep(S, (v) => v(0) + 7, (v) => -17 - v(0))); add('sinus', keep(S, (v) => v(0) + 17, (v) => v(1))); add('pulp', keep(S, (v) => v(0) + 17, (v) => -v(1)));
  // the back half of the shell, visible above the cut edge
  add('capsule', surface((x, y, z) => { const a = x - NC[0], b = y - NC[1], k = Math.hypot(a / RX, b / RY, z / 104), d = smax((k - 1) * 120, 30 - Math.hypot(x - HI[0], y - HI[1] + 10, z * 0.7), 24) + 2 * noise(x * 0.03, y * 0.03, z * 0.03); return smax(Math.max(d, -d - 7), z + 1, 2); }, [NC[0] - 204, NC[1] - 172, -112], [NC[0] + 204, NC[1] + 172, 3], 3.2));
  // thin threads across the sinus, and beams from the capsule
  const g = seeded(6); for (let i = 0; i < 150; i++) { const a = g() * 6.283, u = [Math.cos(a), Math.sin(a)]; let r = 220; while (r > 0 && bean(NC[0] + u[0] * r, NC[1] + u[1] * r) > -6) r -= 1; const p = [NC[0] + u[0] * r, NC[1] + u[1] * r, -4], q = [NC[0] + u[0] * (r - 13) + 7 * (g() - 0.5), NC[1] + u[1] * (r - 13) + 7 * (g() - 0.5), -9]; add('threads', tube([[...p, 0.7], [...q, 0.55]], 5, 2)); }
  log('node body');
  const own = [], hero = [[NC[0] - 6, NC[1] + 22, 38], [NC[0] - 72, NC[1] + 12, 22], [NC[0] + 78, NC[1] + 18, 22]], kind = {}; const balls3 = (n, rough) => Array.from({ length: 6 }, (_, i) => lymphocyte(i * 3.7 + n, rough, 3)), SK = { b: balls3(1, 0.17), germ: balls3(20, 0.13), t: balls3(40, 0.16) }, PC = [0, 1, 2].map(plasma);
  for (let i = 0; i < 60000; i++) { const x = NC[0] + (2 * g() - 1) * RX, y = NC[1] + (2 * g() - 1) * RY, k = zone(x, y); if (k === 'edge' || k === 'sinus') continue; const r = k === 'germ' ? 8.6 : k === 'cord' ? 8.8 : 7.6; if (hero.some((h) => Math.hypot(h[0] - x, (h[1] - y) * 1.1) < h[2] + r * 0.7) || own.some((o) => Math.hypot(o[0] - x, o[1] - y) < (o[2] + r) * 0.9)) continue; own.push([x, y, r, k]); }
  own.forEach(([x, y, r, k], i) => { const z = relief(x, y) + r * 0.62; if (k === 'cord') { const q = PC[i % 3], rot = [6, -8, i * 77]; for (const w in q) add(`n-cord-${w}`, place(q[w], [x, y, z], rot, r * 1.06)); return; } (kind[k] ??= []).push(place(SK[k][i % 6], [x, y, z], [i * 50, i * 90, i * 20], r)); if (k === 'germ' && i % 3 === 0) kind.germ.push(place(SK.germ[(i + 1) % 6], [x + r * 0.85, y + 3, z + 3], [i * 20, 0, 0], r * 0.86)); });
  for (const k in kind) add(`n-${k}`, ...kind[k]); log(`node cells ${own.length}`);
  // messengers showing what they found, with T cells pressing on them
  const D = [dendritic(8, [], 0.08, 15), dendritic(14, [], 0.09, 13)]; hero.forEach(([x, y], i) => { const u = i ? 9.5 : 15.5, z = relief(x, y) + (i ? 10 : 15); add('n-messenger', place(D[i ? 1 : 0], [x, y, z], [0, 0, i * 70], u)); const n = i ? 4 : 7; for (let j = 0; j < n; j++) { const a = (j / n) * 6.28 + 0.4 + i, R = u * (i ? 2.2 : 2.3); add(j % 3 === 1 && !i ? 'n-chosen' : 'n-t', place(SK.t[j % 6], [x + R * Math.cos(a), y + R * Math.sin(a) * 0.95, z + 2], [a * 60, j * 70, 0], i ? 8 : 10.5)); } const F = virus([x, y, z], u * 0.92, i + 3, 'lo', 15); add('n-piece', F.spikes); });
  // antibodies made in the cords run out through the sinuses
  for (const c of SIN) for (let i = 3; i < c.length; i += 3) { const p = c[i]; for (let j = 0; j < 1; j++) { const b = antibody([p[0] + 9 * (g() - 0.5), p[1] + 7 * (g() - 0.5), -4 + 12 * g()], [g() * 360, g() * 360, g() * 360], 0.72); add('ab-light', b.light); add('ab-heavy', b.heavy); } }
  log('node heroes');
}
/* ── vessels ── */
const BP = [[-160, 484, -46], [0, 464, -46], [170, 454, -46], [330, 474, -46], [490, 532, -46], [650, 602, -46], [800, 638, -46], [900, 628, -46], [968, 596, -46], [992, 566, -60]];
const B = vessel(BP, 32, 5.5, { step: 2.9, bumps: 1, open: 4, seed: 2, cell: 34 }); add('blood', B.mesh); log('blood vessel');
const LP = [[424, 398, -34], [474, 402, -34], [548, 384, -34], [626, 336, -34], [700, 294, -34], [768, 280, -34], [826, 296, -30], [850, 312, -22]], V1 = vessel(LP, 21, 4.4, { step: 2.1, bumps: 0.5, open: 4, seed: 5, cell: 26 });
const RP = [[1470, 452, -34], [1420, 428, -34], [1370, 386, -34], [1316, 344, -34], [1256, 316, -34], [1196, 310, -30], [1150, 324, -22]], V2 = vessel(RP, 21, 4.4, { step: 2.1, bumps: 0.5, open: 4, seed: 8, cell: 26 }); add('lymph', V1.mesh, V2.mesh);
for (const [ex, ey, sx, sy] of [[422, 398, -1, 0], [1473, 453.5, 0.87, -0.5]]) { const e = at(ex, ey, -34); add('lymph', surface((x, y, z) => smax(Math.abs(Math.hypot(x - e[0], y - e[1], z - e[2]) - 23.2) - 2.2, Math.max(-(x - e[0]) * sx - (y - e[1]) * sy - 3, z + 30), 1), e.map((v) => v - 28), e.map((v) => v + 28), 1.4)); }
// one-way valves
for (const S of [V1.S, V2.S]) for (const f of [0.3, 0.55, 0.8]) { const i = Math.round(S.length * f), p = S[i], q = S[i + 3], d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), t = [d[0] / l, d[1] / l], n = [-t[1], t[0]]; for (const k of [-1, 1]) add('valve', sheet((u, v) => { const w = 21 * Math.cos(v), a = u * 22, h = k * (21 - 17.5 * u ** 0.8) * Math.max(0.15, Math.cos(v)); return [p[0] + t[0] * a + n[0] * h, p[1] + t[1] * a + n[1] * h, p[2] - Math.abs(21 * Math.sin(v)) * (1 - 0.2 * u) + 0 * w]; }, null, [0, 1], [-1.5, 0], 0.1, 0.15), sheet((u, v) => { const a = u * 22, h = k * (21 - 17.5 * u ** 0.8) * Math.max(0.15, Math.cos(v)); return [p[0] + t[0] * a + n[0] * h, p[1] + t[1] * a + n[1] * h, p[2] - Math.abs(21 * Math.sin(v)) * (1 - 0.2 * u) - 0.8]; }, null, [0, 1], [-1.5, 0], 0.1, 0.15, true)); }
log('lymph vessels');
/* ── what travels in the blood ── */
{
  const g = seeded(31), S = B.S, own = [], put = (f, off, r) => { const i = Math.round(f * (S.length - 1)), p = S[i], q = S[Math.min(S.length - 1, i + 3)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] - ((q[1] - p[1]) / l) * off, p[1] + ((q[0] - p[0]) / l) * off, p[2] + 6 - r * 0.2]; };
  for (let i = 0; i < 26; i++) { const f = 0.03 + 0.92 * ((i + 0.5 * g()) / 26), off = 40 * (g() - 0.5), p = put(f, off, 10); if (i % 4 === 1) { add('b-t', place(L['t-cell'], [p[0], p[1], p[2] - 4], [i * 40, i * 70, 0], 0.27)); own.push(p); } else { add('red', place(L['red-cell'], [p[0], p[1], p[2] - 14], [g() * 180, g() * 180, g() * 180], 0.27)); } }
  for (let i = 0; i < 74; i++) { const b = antibody(put(0.02 + 0.96 * g(), 50 * (g() - 0.5), -10), [g() * 360, g() * 360, g() * 360], 0.72); add('ab-light', b.light); add('ab-heavy', b.heavy); }
  const N = neutrophil(6); for (const [f, off] of [[0.19, 8], [0.43, -6]]) for (const k of ['skin', 'lining', 'lobes', 'grains']) add(`b-hunter-${k}`, place(N[k], put(f, off, 6), [0, 0, 40], 17));
  log('blood');
}
/* ── loose tissue and fat ── */
{
  add('ground', keep(sheet((x, y) => [x, y, -190 + 12 * fbm(x * 0.013, y * 0.03, 2, 3) + 2 * noise(x * 0.05, y * 0.12, 5)], (x, y) => [40 - under(x, y)], [-780, X1 - 600], [-640, 560], 4.2), (v) => v(0)));
  const g = seeded(77), A = [], C = []; for (let i = 0; i < 760; i++) { const x0 = -800 + 2080 * g(), y0 = -600 + 1060 * g(), front = i % 4 === 0, z0 = front ? -84 - 20 * g() : -170 + 70 * g(), l = 90 + 190 * g(), tilt = 1.2 * (g() - 0.5) + 0.25, am = 3 + 10 * g(), f = 0.012 + 0.03 * g(), ph = g() * 6, w = 0.9 + 2.5 * g() ** 2, n = Math.ceil(l / 11), P = []; let ok = true; for (let k = 0; k <= n; k++) { const s = (k / n) * l, x = x0 + s * Math.cos(tilt), y = y0 + s * Math.sin(tilt) + am * Math.sin(s * f * 2 + ph); if (under(x, y) < T - 60 + 0.34 * -z0) { ok = false; break; } P.push([x, y, z0 + 4 * Math.sin(s * f + ph * 2), w]); } if (ok) (i % 3 ? A : C).push(tube(P, w > 1.8 ? 9 : 7, 3)); } add('fibre-a', ...A); add('fibre-b', ...C); log(`fibres ${A.length + C.length}`);
  // fat cells: big, smooth, pressed together, around the node and at the lower edge
  const own = []; const far = (x, y) => Math.min(...[NC].map((c) => Math.hypot((x - c[0]) / 1.2, y - c[1]))); for (let i = 0; i < 60000 && own.length < 380; i++) { const dx = 640 + 900 * g(), dy = -90 + 960 * g(), r = 24 + 14 * g(), z = -116 - 30 * g(), p = at(dx, dy, z); if (under(p[0], p[1]) < T + r + 0.4 * -z - 14 || far(p[0], p[1]) < 118) continue; if (dx > 1440 - 60 * step01(300, 420, dy)) continue; if (dx < 720 + 60 * Math.sin(dy * 0.02) && dy > 330) continue; if (own.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < (o[3] + r) * 0.76)) continue; own.push([...p, r]); }
  own.forEach(([x, y, z, r], i) => { add('fat', place(ball((a, b, c) => 1 + 0.05 * noise(a * 1.6 + i, b * 1.6, c * 1.6), 3), [x, y, z], [0, 0, 0], r)); if (i % 2 === 0) { const a = i * 1.7, q = [x + r * 0.8 * Math.cos(a), y + r * 0.8 * Math.sin(a), z + r * 0.6]; add('fat-nuclei', place(nucleus(5.6, 2, 3.2, i, 0.05, 2), q, [0, 0, (a * 180) / Math.PI + 90])); } }); log(`fat ${own.length}`);
  // spindle cells that spin the fibres
  [[60, 536, 6], [560, 486, 36], [660, 420, 48], [452, 470, 30], [620, 560, 28], [560, 640, 20]].forEach(([x, y, r], i) => { const p = at(x, y, -70); if (under(p[0], p[1]) < T + 30) return; add('spindle', place(ball((u, v, w) => { const t = Math.abs(u), k = 1 - 0.76 * t; return [u * 46, v * 8.6 * k + 4 * Math.sin(u * 3 + i), w * 6 * k]; }, 5), p, [0, 0, r])); add('spindle-nuclei', place(nucleus(12, 5, 5, i + 60, 0.05), [p[0], p[1], p[2] + 3], [0, 0, r])); });
}
/* ── a band of smooth muscle along the lower edge ── */
{
  const g = seeded(19), rows = 12; for (let r = 0; r < rows; r++) for (let i = -2; i < 9; i++) { const u = i * 104 + (r % 2) * 52 + 12 * g(), y = 566 + r * 21 + 0.00016 * Math.min(u - 60, 560) ** 2 * (u > 60 ? 1 : 0.2) + 3 * g(), p = at(u, y, -70 + r * 5), rot = -2 - 0.00032 * (u - 60) * 57 * (u > 60 ? 1 : 0); if (u > 640 - r * 26 + (r > 3 ? 130 + 26 * r : 0) || (u > 420 && y < 560 + (u - 420) * 0.42)) continue; add('smooth', place(ball((a, b, c) => { const t = Math.abs(a), k = (1 - t ** 2.4) ** 0.8 * 0.92 + 0.08; return [a * 66, b * 11.5 * k + 2.4 * Math.sin(a * 4 + r + i), c * 9 * k]; }, 4), p, [0, 0, rot])); add('smooth-nuclei', place(nucleus(15, 3.8, 4, r * 9 + i, 0.05, 3), [p[0], p[1] + 1.5, p[2] + 6.4], [0, 0, rot])); }
}
void balls; void smin; void curve;
await write('immune-node', done()); log('written');
