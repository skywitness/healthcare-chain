// The scan that comes first (radioligand): the glass body on the table of a PET scanner, in centimetres, y up, head towards −x.
//   node scripts/illustrations/shapes/radioligand-scan.mjs   → shapes/radioligand-scan.glb and views/radioligand-scan.json, then placepack.mjs rl-scan
import { NodeIO } from '@gltf-transform/core';
import { box, camera, lathe, place, rod, screen, shade, surface, tube, world } from './placekit.mjs';
import { drip } from './medkit.mjs';
import { lumpyCell, noise } from './tissue-kit.mjs';

export const CAM = camera({ W: 1200, H: 675, az: -40, el: 23, k: 4.35, c: [0, 112, 0] });
const w = world('radioligand-scan'), body = await new NodeIO().read('research/evidence/anatomy/body.glb');
/** a part of the body in the room: millimetres lying down → centimetres; keep(x, y, z) in body millimetres */
const TOP = 90.5, at = (x, y, z) => [100 - y / 10, TOP + z / 10, -x / 10], organ = (id, keep) => body.getRoot().listNodes().filter((n) => n.getExtras().organ === id).flatMap((n) => (n.getMesh()?.listPrimitives() ?? []).map((p) => { const A = p.getAttribute('POSITION').getArray(), B = p.getAttribute('NORMAL').getArray(), J = p.getIndices().getArray(), P = new Float32Array(A.length), N = new Float32Array(A.length), I = []; for (let i = 0; i < A.length; i += 3) { const q = at(A[i], A[i + 1], A[i + 2]); P.set(q, i); N[i] = -B[i + 1]; N[i + 1] = B[i + 2]; N[i + 2] = -B[i]; } for (let i = 0; i < J.length; i += 3) if (!keep || [0, 1, 2].every((k) => keep(A[J[i + k] * 3], A[J[i + k] * 3 + 1], A[J[i + k] * 3 + 2]))) I.push(J[i], J[i + 1], J[i + 2]); return { P, N, I }; }));

/* ── room ── */
w.flat('#e3ddf2', box(0, -2, 0, 900, 2, 700, 0)); for (let i = -5; i < 6; i++) w.flat('#d5cdea', box(i * 80, 0, 0, 1.6, 0.3, 700, 0)); for (let i = -4; i < 5; i++) w.flat('#d5cdea', box(0, 0, i * 80, 900, 0.3, 1.6, 0));
// wall with a window: the staff sit in the room behind, away from the radiation
const WZ = -150, WX = [-236, 66], wallC = '#f4eff9'; w.add(wallC, box((-600 + WX[0]) / 2, 0, WZ, WX[0] + 600, 340, 14, 0), box((600 + WX[1]) / 2, 0, WZ, 600 - WX[1], 340, 14, 0), box((WX[0] + WX[1]) / 2, 0, WZ, WX[1] - WX[0], 96, 14, 0), box((WX[0] + WX[1]) / 2, 212, WZ, WX[1] - WX[0], 128, 14, 0)); w.add('#7fcfc6', box(0, 70, WZ + 8, 1200, 8, 2, 0)); w.add('#c9bfe2', box(0, 0, WZ + 9, 1200, 9, 4, 0));
w.add('#b3a7cf', box((WX[0] + WX[1]) / 2, 92, WZ + 6, WX[1] - WX[0] + 14, 7, 12, 2), box((WX[0] + WX[1]) / 2, 209, WZ + 6, WX[1] - WX[0] + 14, 7, 12, 2), box(WX[0] - 4, 92, WZ + 6, 8, 122, 12, 2), box(WX[1] + 4, 92, WZ + 6, 8, 122, 12, 2)); w.glass('#bfe0f2', 0.16, box((WX[0] + WX[1]) / 2, 98, WZ, WX[1] - WX[0], 112, 3, 0));
w.flat('#dcebf5', box(-40, 0, WZ - 190, 640, 330, 8, 0)); w.add('#d8d0ea', box(-100, 80, WZ - 48, 380, 5, 60, 1)); screen(w, -196, 86, WZ - 52, 46, 32, 180, 0, '#59d3e8', 1); screen(w, 40, 86, WZ - 50, 44, 30, 180, 0, '#59d3e8', 0);
/* ── scanner: ring, base, table ── */
const RX = 56, donut = (pr) => place(lathe([...pr, pr[0]], 96), [0, 0, 0], [0, 0, 90]); shade(w, RX, 0, 130, 250);
w.add('#d9d1ec', box(RX, 0, 0, 78, 34, 214, 8)); w.in([RX, 113, 0], 0, 1, () => { w.add('#f7f4fd', donut([[43, -34], [50, -44], [94, -48], [110, -36], [113, 0], [110, 36], [94, 48], [50, 44], [43, 34]])); w.add('#c3b8de', donut([[42.6, -33], [43.4, -33], [43.4, 33], [42.6, 33]])); const loop = (r, x, t) => tube(Array.from({ length: 97 }, (_, i) => [x, Math.cos((i / 96) * 6.28319) * r, Math.sin((i / 96) * 6.28319) * r, t]), 8, 1); w.add('#8763e0', loop(100, -46, 1.6)); w.glow('#59d3e8', loop(52, -43.4, 1.5)); w.in([-49, 0, 0], [0, -90, 0], 1, () => { w.add('#3b3158', box(0, 66, 0, 44, 16, 2.6, 1)); w.glow('#59e0a4', box(-7, 71, 1.4, 22, 3, 0.8, 0)); w.glow('#ffd86b', box(12, 71, 1.4, 8, 3, 0.8, 0)); }); });
w.add('#cbc1e4', box(-56, 0, 0, 78, 70, 44, 8)); w.add('#efeaf9', box(-10, 70, 0, 262, 7, 48, 3)); w.add('#8f84b8', box(-10, 77, 0, 256, 7, 46, 3)); w.add('#ffffff', surface((x, y, z) => { const q = (a, b, r) => Math.max(Math.abs(a) - b + r, 0); return Math.hypot(q(x + 60, 13, 5), q(y - 88, 6, 4), q(z, 20, 6)) - 5 - 0.6 * noise(x * 0.1, z * 0.1, 2) + 2 * Math.exp(-((x + 60) ** 2 + z * z) / 90) * (y > 88 ? 1 : 0); }, [-80, 78, -26], [-40, 98, 26], 0.8));
/* ── the patient: glass, covered from the waist down ── */
w.tag('skin', () => w.add('#a878bc', ...organ('skin', (x, y) => y > 868))); w.tag('thin', () => w.add('#efe1e6', ...organ('bones', (x, y) => y > 880))); w.add('#f3d3dc', ...organ('spine')); w.tag('soft', () => w.add('#f0a3b6', ...organ('lungs'))); w.add('#d4354f', ...organ('heart')); w.add('#d8344a', ...organ('aorta', (x, y) => y > 900));
w.glow('#ffb52e', ...organ('kidneys'), ...organ('salivary-glands')); w.glow('#ffc94f', ...organ('duodenum'));
{ const doc = await new NodeIO().read('research/evidence/anatomy/shapes/car-t-cover.glb'), p = doc.getRoot().listNodes().map((n) => n.getMesh()?.listPrimitives()[0]).find(Boolean), A = p.getAttribute('POSITION').getArray(), B = p.getAttribute('NORMAL').getArray(), P = [], N = []; for (let i = 0; i < A.length; i += 3) { P.push(...at(A[i] * 0.86, A[i + 1], A[i + 2])); N.push(-B[i + 1], B[i + 2], -B[i]); } w.add('#8fb8ee', { P, N, I: Array.from(p.getIndices().getArray()) }); }
export const LESIONS = [[-10, 1112, 20, 17], [106, 1262, 96, 13], [-152, 1326, 40, 14], [46, 1372, 60, 9], [-4, 1392, 30, 12], [-112, 1150, 88, 12]];
w.tag('hot', () => w.glow('#ffe26a', ...LESIONS.map(([x, y, z, r], i) => place(lumpyCell(r / 10, i + 3, 4, 0, 0.03), at(x, y, z)))));
/* ── around ── */
w.in([-60, 0, -92], 0, 1, () => drip(w, 0, 0, { pump: true })); w.add('#4aa7ea', tube([[-60, 118, -80, 0.8], [-54, 100, -64, 0.8], [-34, 94, -48, 0.8], [-18, 92, -36, 0.8], [-9, 95, -26, 0.8]], 8, 10));
const look = (t) => (t.includes('skin') ? { look: 'ghost', opacity: 0.95 } : t.includes('thin') ? { look: 'ghost', opacity: 0.6 } : t.includes('soft') ? { look: 'glass', opacity: 0.3 } : {}), dark = { '#ffb52e': '#ffb52e', '#ffc94f': '#ffc94f', '#ffe26a': '#fff0a0', '#e3ddf2': '#302c4e', '#d5cdea': '#3d3862', '#f4eff9': '#46406c', '#dcebf5': '#31506f', '#a878bc': '#c7a3d0', '#efe1e6': '#efe1e6', '#8fb8ee': '#48659f' };
await w.save(w.view('rl-scan', CAM, [0, -170, 1200, 1000], 1800, { look, dark, lines: 0.9 }));
for (const [n, p] of Object.entries({ ring: [RX, 113, 0], ringTop: [RX, 226, 0], kidney: at(-60, 1080, 0), kidneyL: at(60, 1090, 0), gland: at(-45, 1490, 20), head: at(0, 1640, 60), L0: at(...LESIONS[0]), L1: at(...LESIONS[1]), L2: at(...LESIONS[2]), L3: at(...LESIONS[3]), bag: [-147, 170, -96] })) console.log(n, CAM.to(...p).map(Math.round).join());
