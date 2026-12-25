// DNA sequencers of three generations, no brand → shapes/sequencers.glb   (centimetres, y up, front = +z)
//   node scripts/illustrations/shapes/sequencers.mjs
import { join, place, tube, write } from './sculpt.mjs';
import { ball, box, circle, plate, prism, rod, turned } from './solid.mjs';
const o = {}; const panel = (x, y, z, w, h, r, d = 1.2) => place(prism(plate(w, h, r), d), [x, y, z]);
{ // capillary sequencer (Sanger chemistry), oven door open: 48 capillaries run from the samples to the laser window
  o['cap-body'] = join(box(0, 0, 0, 104, 20, 66, 4), box(0, 78, 0, 104, 14, 66, 4), box(-48, 16, 0, 8, 66, 66, 2), box(30, 16, 0, 44, 66, 66, 2), box(-18, 16, -26, 60, 66, 14, 2));
  o['cap-bay'] = join(box(-18, 19.500, -17.500, 53, 59, 2, 0.5)); o['cap-door'] = join(place(prism(plate(54, 60, 4), 3, [plate(42, 48, 3)]), [-70, 49, 33 + 12], [0, -152, 0]));
  o['cap-window'] = place(prism(plate(43, 49, 3), 1), [-70.2, 49, 33 + 12], [0, -152, 0]);
  const c = []; for (let i = 0; i < 30; i++) { const t = i / 29, x0 = -40 + t * 26, x1 = 2 + t * 3.4; c.push(tube([[x0, 27, -6 + t * 3, 0.62], [x0 + 1, 40, -5, 0.62], [-30 + t * 12, 66 - t * 5, -7, 0.62], [-10 + t * 6, 72 - t * 8, -9, 0.62], [x1 - 1, 58 - t * 3, -10, 0.62], [x1, 46, -11, 0.62], [x1, 36, -11, 0.62]], 5, 5)); } o['cap-lines'] = join(...c);
  o['cap-block'] = join(box(3.500, 24, -8, 15, 22, 12, 2)); o['cap-laser'] = join(box(3.500, 38, -1.8, 9, 5, 1.5, 0.6)); o['cap-tray'] = join(box(-27, 20, -4, 32, 3, 20, 1)); o['cap-wells'] = join(...Array.from({ length: 48 }, (_, i) => turned([[1, 0], [1.1, 2.6]], [-40.500 + (i % 12) * 2.45, 22.500, -10 + Math.floor(i / 12) * 4.4], [0, 0, 0], 10)));
  o['cap-trim'] = join(box(30, 62, 33, 34, 12, 1.4, 1.5), box(30, 24, 33, 34, 30, 1.2, 1.5)); o['cap-screen'] = join(box(30, 64, 33.8, 30, 8, 1, 0.8)); o['cap-led'] = join(ball([19, 57.500, 33.500], 1.3), ball([24, 57.500, 33.500], 1.3)); o['cap-stack'] = join(...[0, 1, 2, 3, 4].map((i) => box(30, 26 + i * 5.2, 33.9, 28, 3.6, 1.6, 0.8)));
}
{ // short-read sequencer on its cabinet: flow cell drawer open, touch screen
  o['sbs-body'] = join(box(0, 0, 0, 92, 70, 72, 5), box(0, 71, 0, 92, 74, 72, 9)); o['sbs-dark'] = join(box(-13, 82, 36, 52, 26, 1.6, 2.5), box(0, 69.500, 0, 88, 3, 68, 1));
  o['sbs-stage'] = join(box(-13, 84, 44, 44, 3.4, 22, 1.2), box(-13, 87.400, 45, 30, 1.2, 14, 0.5)); o['sbs-cell'] = box(-13, 88.500, 45, 26, 1.4, 11, 0.6); o['sbs-lanes'] = join(...[-3.6, -1.2, 1.2, 3.6].map((z) => box(-13, 89.600, 45 + z, 22, 0.7, 1.5, 0.3)));
  const scr = (d, w, h, r) => place(prism(plate(w, h, r), 2.2), [22, 126, 37 + d], [-12, 0, 0]); o['sbs-frame'] = join(scr(0, 40, 28, 3)); o['sbs-screen'] = scr(1.2, 35, 23, 1.6); o['sbs-bar'] = join(box(-30, 134, 36.2, 28, 2.4, 1.4, 0.7), box(0, 63, 36.2, 84, 2, 1, 0.5));
  o['sbs-doors'] = join(box(-22.500, 6, 36, 41, 54, 1.4, 2), box(22.500, 6, 36, 41, 54, 1.4, 2)); o['sbs-knobs'] = join(box(-5, 28, 37, 2, 14, 2, 0.8), box(5, 28, 37, 2, 14, 2, 0.8));
}
{ // nanopore device, drawn five times larger than the laptop it is plugged into
  o['ont-body'] = join(box(0, 0, 0, 58, 9, 20, 3.4)); o['ont-top'] = join(box(-7, 8.600, 0, 38, 2.4, 15, 1)); o['ont-chip'] = join(box(-13, 10.8, 0, 14, 0.9, 10, 0.3)); o['ont-port'] = join(turned([[1.6, 0], [1.6, 1.4], [0.8, 1.4], [0.8, 0.8]], [1, 10.8, 0], [0, 0, 0], 18), turned([[1, 0], [1, 1.2]], [6, 10.8, 3], [0, 0, 0], 14)); o['ont-lid'] = place(join(box(0, 0, 0, 58, 3, 20, 1.4)), [0, 9.500, -10], [-104, 0, 0]); o['ont-led'] = join(ball([22, 9.2, 5], 1.2), ball([22, 9.2, 0], 1.2));
  o['ont-cable'] = tube([[29, 4.500, 0, 1.3], [38, 4, 2, 1.3], [48, 2, 12, 1.3], [62, 1.5, 14, 1.3], [74, 2.200, 4, 1.3], [80, 3, -2, 1.3]], 10, 8);
  o['pc-body'] = join(box(112, 0, 0, 62, 3, 42, 1.4)); o['pc-keys'] = join(...Array.from({ length: 48 }, (_, i) => box(87.500 + (i % 12) * 4.5, 2.800, -12 + Math.floor(i / 12) * 4.8, 3.6, 0.8, 3.7, 0.3)), box(112, 2.800, 12, 16, 0.5, 9, 0.3)); o['pc-lid'] = place(box(0, 0, 0, 62, 41, 2, 0.9), [112, 2, -21], [-14, 0, 0]); o['pc-screen'] = place(box(0, 2.500, 1.1, 57, 35.500, 0.4, 0.2), [112, 2, -21], [-14, 0, 0]);
}
{ // single-molecule sequencer: tall cabinet, sliding front, tray with four chips
  o['smrt-body'] = join(box(0, 0, 0, 92, 16, 86, 4), box(0, 15, -4, 92, 128, 78, 10)); o['smrt-front'] = join(place(prism(plate(80, 60, 6), 4), [0, 108, 35.500])); o['smrt-dark'] = join(box(0, 44, 35, 78, 30, 1.6, 3)); o['smrt-deck'] = join(box(0, 44, 42, 72, 4, 26, 1.4)); o['smrt-low'] = place(prism(plate(80, 24, 4), 3), [0, 29, 35.500]);
  o['smrt-chips'] = join(...[0, 1, 2, 3].map((i) => box(-26 + i * 17.4, 48, 43, 13, 2, 17, 0.7))); o['smrt-dies'] = join(...[0, 1, 2, 3].map((i) => box(-26 + i * 17.4, 49.900, 43, 7.500, 0.8, 7.500, 0.2))); o['smrt-screen'] = place(prism(plate(26, 18, 1.6), 1.6), [22, 122, 38]); o['smrt-bar'] = join(box(-24, 121, 37.2, 24, 2, 1.2, 0.6)); void circle; void rod;
}
await write('sequencers', o);
