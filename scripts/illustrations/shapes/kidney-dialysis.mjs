/**
 * Dialysis (kidney-filter, last step): a patient in a treatment chair next to the machine, and in front of them the machine's filter drawn
 * large: a clear tube packed with thousands of hollow fibres. Also two of those fibres cut open, for the round close-up.
 *   node scripts/illustrations/shapes/kidney-dialysis.mjs   → shapes/kidney-dialysis.glb, shapes/kidney-fibre.glb, views/kidney-dialysis.json
 * then: node scripts/illustrations/shapes/scenepack.mjs kf-dialysis
 */
import { box, camera, merge, place, rod, seeded, someone, tube, turned, world } from './placekit.mjs';
import { dialysisMachine, recliner } from './medkit.mjs';
import { write } from './sculpt.mjs';
import { balls, disc, fbm, keep, noise, sheet } from './kidney-kit.mjs';

const CAM = camera({ W: 1200, H: 675, az: 16, el: 9, k: 3.3, c: [6.8, 88, 0] }), w = world('kidney-dialysis'), RED = '#d9364f', BLUE = '#3f6fd6', DIA = '#7cc4ea';
/* room */
w.flat('#d3e4f1', box(0, -4, 160, 1400, 4, 740, 0)); w.add('#f6f3fb', box(0, 0, -152, 1400, 420, 8, 0)); w.add('#8fb8e0', box(0, 62, -146, 1400, 5, 4, 0)); w.add('#cfc6e4', box(0, 0, -146, 1400, 12, 5, 0));
for (const x of [-96, 80, 256]) { w.add('#ffffff', box(x, 104, -146, 118, 84, 5, 1)); w.glow('#a9d3ef', box(x - 28, 109, -143, 50, 74, 1, 0), box(x + 28, 109, -143, 50, 74, 1, 0)); w.glow('#c9e8f7', box(x - 28, 128, -142.4, 50, 24, 0.6, 0), box(x + 28, 136, -142.4, 50, 18, 0.6, 0)); }
/* the patient, the machine */
const seat = (x, z, turn, c, i, top, hair) => w.in([x, 0, z], turn, 1, () => { recliner(w, c); someone(w, [0, 1.6, -2], 0, { kind: 'plain', sit: true, hold: 'lap', i, lean: -5, hair: 'short', c: { top, hair }, detail: 0.6 }); });
seat(-140, -40, 14, '#7fa9e6', 2, '#f3b7c9', '#c9c3cf'); w.in([-76, 0, -84], -6, 1.2, () => dialysisMachine(w));
{ const q = (o, c) => w.add(c, tube([[-124 + o, 66, 0, 1.9], [-108 + o * 2, 50 - o * 2, 12, 1.9], [-96 + o * 2, 62 + o * 3, 0, 1.9], [-87 + o, 94, -56, 1.9]], 10, 10)); q(0, RED); q(3, BLUE); }
/* the filter, about ten times too large next to the patient */
{
  const X = 28, Z = 70, R = 31, Y0 = 6, Y1 = 172, at = (y) => [X, y, Z];
  const F = []; for (let ring = 0; ring < 11; ring++) { const n = ring ? Math.round(ring * 6.2) : 1, q = ring * 2.72; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + ring; if (ring > 7 || Math.sin(a) > -0.3) F.push(tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8, b = 1 + 0.03 * Math.sin(t * 3.1416) * Math.sin(i * 2.4 + ring); return [X + Math.cos(a) * q * b + 0.5 * noise(t * 5, i, ring), Y0 + 22 + (Y1 - Y0 - 44) * t, Z + Math.sin(a) * q * b + 0.5 * noise(t * 5, i, ring + 9), 1.22]; }), 7, 2)); } } w.add('#e4596b', F);
  w.add('#e9d9c4', turned([[R - 0.6, Y0 + 14], [R - 0.6, Y0 + 24]], at(0), [0, 0, 0], 48), turned([[R - 0.6, Y1 - 24], [R - 0.6, Y1 - 14]], at(0), [0, 0, 0], 48)); // resin that holds the fibres
  w.glass('#cfe6f5', 0.16, turned([[R + 1.4, Y0 + 12], [R + 1.4, Y1 - 12]], at(0), [0, 0, 0], 60)); w.add('#e3e9f6', ...[Y0 + 26, Y1 - 30].map((y) => turned([[R + 2.6, y], [R + 2.6, y + 4]], at(0), [0, 0, 0], 60)));
  w.add(RED, turned([[R + 3, Y1 - 14], [R + 3, Y1 - 4], [R - 3, Y1 + 5], [6, Y1 + 10], [5, Y1 + 20], [4.4, Y1 + 20]], at(0), [0, 0, 0], 60)); w.add(BLUE, turned([[4.4, Y0 - 20], [5, Y0 - 20], [6, Y0 - 10], [R - 3, Y0 - 5], [R + 3, Y0 + 4], [R + 3, Y0 + 14]], at(0), [0, 0, 0], 60)); w.add('#ffffff', ...Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.2832; return rod([X + Math.cos(a) * (R + 3), Y1 - 13, Z + Math.sin(a) * (R + 3)], [X + Math.cos(a) * (R + 3), Y1 - 5, Z + Math.sin(a) * (R + 3)], 0.8, 0.8, 6); }));
  for (const [y, s] of [[Y0 + 38, 1], [Y1 - 40, -1]]) { w.add('#e3e9f6', rod([X + s * (R - 2), y, Z], [X + s * (R + 13), y, Z], 5, 5, 20)); w.add(DIA, tube([[X + s * (R + 11), y, Z, 4], [X + s * (R + 24), y - 2, Z + 2, 4], [X + s * (R + 34), y - s * 14, Z + 4, 4], [X + s * (R + 40), y - s * 60, Z + 4, 4], [X + s * (R + 44), y - s * 160, Z, 4]], 14, 10)); }
  w.add(RED, tube([[X, Y1 + 18, Z, 4.6], [X + 1, Y1 + 34, Z, 4.6], [X - 10, Y1 + 60, Z - 4, 4.6]], 14, 10)); w.add(BLUE, tube([[X, Y0 - 18, Z, 4.6], [X, Y0 - 40, Z, 4.6]], 14, 8));
}
const RECT = [0, 0, 1200, 675]; await w.save([w.view('kf-dialysis', CAM, RECT, 1600, { lines: 0.8 })]);

/* ── two fibres cut open: units 1 = 1 µm across the wall; the cells are drawn 2.5 times too large ── */
{
  const O = {}, RL = 64, RW = 19, L = 260, g = seeded(99), D = disc(9.5, 3), red = [], put = { urea: [], salt: [], water: [] };
  const wallAt = (x, y) => { const v = noise(x * 0.16, y * 0.1, 3) + 0.6 * noise(x * 0.4, y * 0.3, 8); return v; };
  const faces = [], holes = [], ins = [], outs = [];
  for (const cx of [-104, 104]) {
    const S = sheet((x, y) => { const q = Math.abs(x) - RL, v = wallAt(x + cx, y); return [cx + x, y, q < 0 ? -Math.sqrt(Math.max(0, RL * RL - x * x)) : -5.5 * Math.max(0, Math.min(1, (v - 0.12) * 5)) + 0.4 * v]; }, (x, y) => [RL - Math.abs(x), wallAt(x + cx, y) - 0.2], [-RL - RW, RL + RW], [-L, L], 1.3);
    faces.push(keep(S, (q) => q(0), (q) => q(1))); holes.push(keep(S, (q) => q(0), (q) => -q(1))); ins.push(keep(S, (q) => -q(0)));
    outs.push(sheet((a, y) => { const q = RL + RW + 0.5 * fbm(a * 9, y * 0.1, 2, 2); return [cx + Math.cos(a) * q, y, Math.sin(a) * q]; }, null, [Math.PI, 2 * Math.PI], [-L, L], Math.PI / 60, 4, true));
    const own = []; for (let i = 0; i < 9000 && own.length < 120; i++) { const x = (RL - 11) * (2 * g() - 1), y = L * (2 * g() - 1), z = -Math.sqrt(Math.max(0, (RL - 9) ** 2 - x * x)) * g() ** 1.6; if (own.some((o) => Math.hypot(o[0] - x, o[1] - y, (o[2] - z) * 1.3) < 15.5)) continue; own.push([x, y, z]); red.push(place(D, [cx + x, y, z], [360 * g(), 0, 360 * g()])); }
    for (let i = 0; i < 60; i++) { const s = g() < 0.5 ? -1 : 1, k = g(); (k < 0.55 ? put.urea : k < 0.8 ? put.salt : put.water).push([cx + s * (RL - 6 + (RW + 12) * g()), L * (2 * g() - 1), 5 + 3 * g(), k < 0.55 ? 3.6 : 3]); }
    for (let i = 0; i < 40; i++) put.urea.push([cx + (RL - 8) * (2 * g() - 1), L * (2 * g() - 1), 9 * g(), 3.6]);
  }
  for (let i = 0; i < 90; i++) { const x = g() < 0.5 ? (2 * g() - 1) * 20 : (g() < 0.5 ? -1 : 1) * (190 + 40 * g()), k = g(); (k < 0.5 ? put.urea : k < 0.7 ? put.salt : put.water).push([x, L * (2 * g() - 1), -30 + 34 * g(), k < 0.5 ? 3.6 : 3]); }
  O.wall = merge(faces); O.hole = merge(holes); O.inside = merge(ins); O.outside = merge(outs); O.red = merge(red); for (const [k, l] of Object.entries(put)) O[k] = balls(l, 2); await write('kidney-fibre', O);
}
