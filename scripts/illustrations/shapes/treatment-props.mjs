/**
 * Things around the patient in cancer-treatments. Parts "bed-…" and "spot" are in the millimetres of body.glb (y towards the
 * head, z towards the front of the body), so they can be photographed together with it; the other props are in centimetres.
 * → research/evidence/anatomy/shapes/treatment-props.glb   node scripts/illustrations/shapes/treatment-props.mjs
 */
import { join, place, smax, smin, surface, tube, write } from './sculpt.mjs';
import { box, circle, lathe, plate, prism, rod, turned } from './solid.mjs';
import { ball, fbm, lumpyCell, noise } from './tissue-kit.mjs';

const parts = {};
/* ── in the body's millimetres ── */
parts['bed-top'] = join(box(0, -190, -92, 520, 1960, 22, 10));
parts['bed-pad'] = join(box(0, -170, -68, 470, 1920, 26, 13));
parts['bed-pillow'] = surface((x, y, z) => { const q = (a, b, r) => Math.max(Math.abs(a) - b + r, 0); return Math.hypot(q(x, 190, 40), q(y - 1590, 105, 40), q(z + 38, 24, 22) * 1.3) - 34 - 5 * noise(x * 0.016, y * 0.016, 2) + 10 * Math.exp(-((x / 80) ** 2 + ((y - 1580) / 80) ** 2)) * (z > -40 ? 1 : 0); }, [-250, 1440, -90], [250, 1740, 20], 7);
parts['bed-rail'] = join(rod([-268, -140, -80], [-268, 1730, -80], 9), rod([268, -140, -80], [268, 1730, -80], 9));
export const SPOT = [-74, 1268, 128];
parts.spot = join(...[[0, 0, 0, 17], [13, 8, 5, 11], [-11, -9, 7, 12], [-6, 14, 2, 10], [10, -13, 3, 9], [-2, 2, 14, 11]].map(([x, y, z, r], i) => place(ball((a, b, c) => r * (1 + 0.16 * fbm(a * 2 + i, b * 2, c * 2, 2)), 4), [SPOT[0] + x, SPOT[1] + y, SPOT[2] + z])));

/* ── the head of a treatment machine: housing on an arm, collimator pointing down; beam axis x = 0, opening at y = 0 ── */
parts['linac-shell'] = join(box(0, 17, 0, 50, 30, 42, 8), box(3, 40, -16, 34, 74, 26, 8));
parts['linac-neck'] = join(turned([[19, 8], [19, 17.5]], [0, 0, 0], [0, 0, 0], 44), turned([[13.5, 0], [16.5, 8.4]], [0, 0, 0], [0, 0, 0], 44));
parts['linac-ring'] = join(turned([[19.8, 10], [19.8, 12.2]], [0, 0, 0], [0, 0, 0], 44));
parts['linac-jaw'] = join(box(-6.4, -2.6, 0, 9, 3, 17, 0.8), box(6.4, -2.6, 0, 9, 3, 17, 0.8));
parts['linac-screen'] = place(prism(plate(26, 8, 2), 0.8), [0, 22.4, 21.2]);
parts['linac-light'] = join(...[-1.5, -0.5, 0.5, 1.5].map((k) => place(ball(() => 0.85, 2), [k * 3.6, 14.4, 21.2])));

/* ── the ring the machine turns on; the patient lies in front of its middle ── */
parts['ring-shell'] = place(lathe([[126, -20], [126, 16], [129, 20], [157, 20], [162, 15], [162, -20], [126, -20]], 120), [0, 0, 0], [90, 0, 0]);
parts['ring-inner'] = place(lathe([[125.4, 15], [125.4, -20]], 120), [0, 0, 0], [90, 0, 0]);
parts['ring-line'] = place(lathe([[155.5, 20.4], [152.6, 20.6]].reverse(), 120), [0, 0, 0], [90, 0, 0]);
parts['ring-marks'] = join(...Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 6.28319, l = i % 6 ? 3.4 : 7.4; return place(box(0, 0, 0, i % 6 ? 0.8 : 1.7, l, 1, 0.3), [Math.cos(a) * (133 + l), Math.sin(a) * (133 + l), 20.4], [0, 0, (a * 180) / Math.PI + 90]); }));

/* ── infusion: pole with a bag, a drip chamber, a small pump; tubing is drawn later ── */
parts['drip-pole'] = join(rod([0, -10, -3], [0, 78, -3], 0.9), rod([-9, 78, -3], [9, 78, -3], 0.75), rod([-9, 77.4, -3], [-9, 80.4, -3], 0.75), rod([9, 77.4, -3], [9, 80.4, -3], 0.75));
const bag = (o) => (x, y, z) => { const t = (y - 56) / 15, w = 9.2 - 1.2 * Math.max(0, t) ** 2 - 2.6 * Math.max(0, -t) ** 3, d = 2.6 * (1 - 0.72 * Math.abs(t) ** 2.4) * Math.sqrt(Math.max(0.02, 1 - (x / (w + 1)) ** 4)); return smax(Math.max(Math.abs(y - 56) - 14.5 + o, Math.abs(x) - w + o) * 0.8, Math.abs(z) - d + o * 0.7, 1.1); };
parts['drip-bag'] = join(surface(bag(0), [-12, 39, -5], [12, 73, 5], 0.4), place(prism(plate(17, 5, 1.6), 1.1, [circle(1.3, 20)]), [0, 72.5, 0]));
parts['drip-fluid'] = surface((x, y, z) => smax(bag(0.8)(x, y, z), y - 63 - 0.3 * noise(x * 0.4, 1, z), 0.4), [-11, 40, -4], [11, 65, 4], 0.4);
parts['drip-hook'] = join(rod([0, 74, 0], [0, 78.5, -2.6], 0.5));
parts['drip-chamber'] = join(turned([[0.9, 31.5], [2.1, 33], [2.1, 39.4], [1.1, 41.2]], [0, 0, 0], [0, 0, 0], 24));
parts['drip-cap'] = join(turned([[1.5, 40.6], [1.5, 42.4]], [0, 0, 0], [0, 0, 0], 20), turned([[0.7, 28.5], [1.4, 31.6]], [0, 0, 0], [0, 0, 0], 20));
parts['drip-pump'] = join(box(0, 6, 1, 17, 17, 9, 2.2)); parts['drip-screen'] = place(prism(plate(12, 6, 1), 0.7), [0, 17, 5.7]); parts['drip-keys'] = join(...[0, 1, 2, 3].map((k) => place(box(-4.8 + k * 3.2, 9, 5.4, 2.1, 2.1, 0.9, 0.4), [0, 0, 0])));

/* ── surgeon's tools: long thin instruments that go in through small openings; tips at the origin ── */
const shaft = (r, a, b) => rod([0, a, 0], [0, b, 0], r, r, 18);
parts['grasper-steel'] = join(shaft(0.62, 4.6, 58), place(tube([[0, 0, 0, 0.42], [-1, 1.4, 0, 0.55], [-1.05, 3, 0, 0.62], [0, 4.8, 0, 0.7]], 10, 5), [0, 0, 0]), place(tube([[0, 0, 0, 0.42], [1, 1.4, 0, 0.55], [1.05, 3, 0, 0.62], [0, 4.8, 0, 0.7]], 10, 5), [0, 0, 0]));
parts['grasper-grip'] = join(turned([[1.5, 57], [2, 58.4], [2, 64], [1.4, 66]], [0, 0, 0], [0, 0, 0], 24), tube([[1, 64, 0, 1.4], [6, 70, 0, 1.4], [8.4, 78, 0, 1.3]], 14, 6), place(prism(circle(4, 34), 1.7, [circle(2.7, 30)]), [9.4, 81.4, 0]), tube([[-0.6, 64.5, 0, 1.4], [-3, 71, 0, 1.4], [-1.6, 79, 0, 1.3]], 14, 6), place(prism(circle(4, 34), 1.7, [circle(2.7, 30)]), [-1.2, 82.6, 0]));
parts['scalpel-blade'] = prism([[0, 0], [2.1, 3.2], [2.5, 6.8], [1.7, 11.4], [-0.4, 11.4], [-0.5, 6], [-0.2, 2]], 0.34);
parts['scalpel-steel'] = join(prism([[-0.9, 10.6], [2, 10.6], [1.7, 14], [1.9, 18], [1.5, 44], [0.6, 46.4], [-0.5, 46], [-1.1, 40], [-1, 16]], 1.1));
parts['scalpel-grip'] = join(...Array.from({ length: 9 }, (_, i) => box(0.35, 17 + i * 1.7, 0, 3.4, 0.8, 1.8, 0.35)));

/* ── what comes out: a wedge of lung, cut across, with the tumour in the middle and a rim of normal tissue ── */
{
  const S = (x, y, z) => { const a = Math.hypot(x / 19, y / 15, z / 13); return (a - 1) * 13 - 1.6 * fbm(x * 0.1 + 3, y * 0.1, z * 0.1, 3) - 0.5 * Math.abs(noise(x * 0.35, y * 0.35, z * 0.35)); };
  parts['piece-out'] = surface((x, y, z) => smax(S(x, y, z), z - 0.6 * noise(x * 0.4, y * 0.4, 1), 1), [-24, -20, -18], [24, 20, 3], 0.55);
  const pores = (x, y) => 1.1 * Math.max(0, noise(x * 0.42, y * 0.42, 4)) + 0.7 * Math.max(0, noise(x * 0.9, y * 0.9, 8));
  parts['piece-in'] = surface((x, y, z) => smax(smax(S(x, y, 0) + 1.7, z - 1.1 + pores(x, y), 0.4), -z - 0.7, 0.3), [-24, -20, -2], [24, 20, 3], 0.36);
  parts['piece-tumour'] = join(...[[0, 0, 0, 5.4], [4, 2.4, 0.6, 3.4], [-3.6, -2.6, 0.8, 3.6], [-2.2, 4, 0.2, 3.2], [3.4, -3.8, 0.4, 3.1], [-0.4, 0.6, 2.4, 3.6]].map(([x, y, z, r], i) => place(lumpyCell(r, i + 60, 4, 0), [x - 0.6, y, z + 1])));
}
void lathe; void smin;
if (process.argv[1].endsWith('treatment-props.mjs')) await write('treatment-props', parts);
