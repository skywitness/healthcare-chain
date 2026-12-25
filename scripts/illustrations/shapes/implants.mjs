// Devices inside the body (hospital-devices): a stent in the left anterior descending artery, a pacemaker with its lead,
// and an artificial hip. They are fitted to the BodyParts3D model (body.glb, millimetres), so they sit where they belong.
//   node scripts/illustrations/shapes/implants.mjs   → shapes/implants.glb and views/implants.json, then placepack.mjs hosp-heart hosp-hip
import { writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { join, place, tube, write } from './sculpt.mjs';
import { ball, box, lathe, plate, prism, rod, turned } from './solid.mjs';
const doc = await new NodeIO().read('research/evidence/anatomy/body.glb'), node = (id) => doc.getRoot().listNodes().find((n) => n.getExtras().organ === id).getMesh().listPrimitives()[0].getAttribute('POSITION').getArray();
/** centre of the vertices that pass a test */
const centre = (P, f) => { let n = 0; const s = [0, 0, 0]; for (let i = 0; i < P.length; i += 3) if (f(P[i], P[i + 1], P[i + 2])) { n++; for (let k = 0; k < 3; k++) s[k] += P[i + k]; } return n ? s.map((v) => v / n) : null; };
const parts = {};
{ // stent: follow the middle of the artery down the front of the heart
  const P = node('coronaries'); let p = [48, 1236, 158]; const line = []; for (let y = 1236; y > 1196; y -= 2) { const c = centre(P, (a, b, d) => Math.abs(b - y) < 2 && Math.hypot(a - p[0], d - p[2]) < 5); if (c) { p = c; line.push([c[0], y, c[2]]); } } console.log('artery', line.map((q) => q.map(Math.round).join(',')).join(' '));
  const sm = line.map((_, i) => [0, 1, 2].map((k) => (line[Math.max(0, i - 1)][k] + line[i][k] + line[Math.min(line.length - 1, i + 1)][k]) / 3)).slice(2, 15); const R = 3.4, n = 9, wires = []; const at = (t) => { const f = t * (sm.length - 1), i = Math.min(sm.length - 2, Math.floor(f)); return sm[i].map((v, k) => v + (sm[i + 1][k] - v) * (f - i)); };
  for (let j = 0; j < n; j++) wires.push(tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 6.2832, c = at((j + 0.5 + 0.34 * [0, 1, 0, -1][i % 4]) / n); return [c[0] + R * Math.cos(a), c[1], c[2] + R * Math.sin(a), 0.42]; }), 7, 3)); for (let j = 0; j < n - 1; j++) for (let k = 0; k < 4; k++) { const a = k * 1.5708 + (j % 2) * 0.785, c = at((j + 0.6) / n), d = at((j + 1.4) / n); wires.push(rod([c[0] + R * Math.cos(a), c[1], c[2] + R * Math.sin(a)], [d[0] + R * Math.cos(a), d[1], d[2] + R * Math.sin(a)], 0.36, 0.36, 7)); }
  parts.stent = join(...wires);
}
{ // pacemaker under the collar bone; the lead runs through the great vein into the right side of the heart
  const c = [70, 1322, 150]; parts.can = place(prism(plate(46, 42, 14), 7), c, [-14, 16, -12]); parts.header = place(box(0, 0, 0, 30, 9, 6.4, 2.6), [66, 1341, 146], [-14, 16, -12]); parts.lead = tube([[56, 1346, 145, 1.1], [40, 1354, 136, 1.1], [14, 1346, 118, 1.1], [-12, 1322, 104, 1.1], [-20, 1290, 104, 1.1], [-20, 1256, 112, 1.1], [-10, 1226, 132, 1.1], [10, 1204, 146, 1.1], [28, 1192, 150, 1.1]], 10, 10); parts.tip = join(ball([28, 1192, 150], 2, 14), ball([20, 1197, 149], 1.7, 12));
}
{ // artificial hip in the viewer's right thigh
  const F = node('femur'), c = (y) => centre(F, (a, b) => a > 0 && Math.abs(b - y) < 9), top = centre(F, (a, b) => a > 0 && b > 812); console.log('head', top.map(Math.round), 'shaft', [745, 700, 650, 620].map((y) => c(y).map(Math.round).join(',')).join(' ')); const h = [84, 808, 78]; // the shaft runs from about (112, 745) to (104, 615)
  parts.hipstem = tube([[h[0] + 3, h[1] - 2, h[2], 6], [h[0] + 13, h[1] - 14, h[2], 6.4], [h[0] + 23, h[1] - 32, 76, 9], [112, 752, 77, 10.5], [111, 722, 80, 8.8], [109, 694, 83, 7.2], [107, 670, 86, 5.6], [106, 656, 87, 4], [106, 652, 87, 2]], 26, 10); parts.hipball = ball(h, 14.5, 40);
  const shell = (q, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 0.5; return [q * Math.cos(t), q * Math.sin(t)]; }); parts.hipcup = place(lathe([...shell(25), ...shell(19).reverse(), [25, 0]], 56), h, [0, 0, 42]);
}
await write('implants', parts);
const V = (id, o, L, D) => [{ id, ...o, parts: L }, { id: `${id}-night`, ...o, parts: D ?? L }];
const heart = (g) => [{ id: 'veins', color: '#7f93e8', look: 'ghost', opacity: 0.35 }, { id: 'bones', color: '#cdb9d6', look: 'ghost', opacity: 0.55 }, { id: 'aorta', color: '#d4556a', look: 'glass', opacity: 0.4 }, { id: 'heart', color: g, look: 'glass', opacity: 0.62 }, { id: 'coronaries', color: '#d4354f' }, { id: 'implants/stent', color: '#4a7fe0' }, { id: 'implants/can', color: '#c9cfe6' }, { id: 'implants/header', color: '#8fb1f0' }, { id: 'implants/lead', color: '#2f6fd8', look: 'glow' }, { id: 'implants/tip', color: '#ffc53d', look: 'glow' }];
const hip = [{ id: 'pelvis', color: '#ead9c2', look: 'glass', opacity: 0.6 }, { id: 'femur', color: '#ead9c2', look: 'glass', opacity: 0.45 }, { id: 'implants/hipcup', color: '#7f93c8' }, { id: 'implants/hipball', color: '#f7b6cd' }, { id: 'implants/hipstem', color: '#b9c3e0' }];
writeFileSync('scripts/illustrations/anatomy/views/implants.json', '[\n' + [...V('hosp-heart', { w: 1000, h: 1000, az: 0, el: 0, box: [-82, 1164, 118, 1364], pad: 20 }, heart('#e58a98'), heart('#c0405a')), ...V('hosp-hip', { w: 1000, h: 1000, az: 0, el: 0, box: [-8, 640, 212, 860], pad: 20 }, hip)].map((v) => ' ' + JSON.stringify(v)).join(',\n') + '\n]\n');
