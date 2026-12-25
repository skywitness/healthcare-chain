// A factory for antibody medicines with its roof taken off (biologics-plant). One batch follows the yellow line:
// cell bank → seed train → bioreactors → harvest → chromatography → virus removal → filling → testing → cold truck.
//   node scripts/illustrations/shapes/plant.mjs   → shapes/plant.glb and views/plant.json, then scenepack.mjs plant-all plant-1 …
import { ball, balls, bench, bottle, box, block, bush, camera, car, circle, conifer, egg, flake, flask, lathe, merge, microscope, opened, pipe, place, plate, prism, rod, screen, seeded, shade, someone, stool, tank, tree, truck, tube, turned, vessel, W, wheel, world } from './placekit.mjs';

export const CAM = camera({ W: 1200, H: 675, az: 28, el: 32, k: 0.2655, c: [-30, 60, 90] });
const w = world('plant'), r = seeded(5), G = -30, YEL = '#ffc53d';
const AMB = '#ffd892', CELL = '#2bb0a6', LIQ = '#ffcf87';

/* ── grounds ── */
w.flat('#d9efd6', box(0, G - 40, 0, 13000, 40, 13000, 0));
w.flat('#e6e1ef', box(-1505, G, 3630, 560, 2, 4800, 0), box(-600, G, 2080, 9000, 2.2, 400, 0)); // roads
w.flat('#fffdf6', ...Array.from({ length: 30 }, (_, i) => box(-4600 + i * 300, G + 2, 2080, 130, 1, 12, 0)));
w.flat('#f1ecf7', box(0, G, 0, 4060, 8, 2460, 6), box(2130, G, 700, 240, 3, 2500, 0)); w.flat('#cfc6e4', box(0, G + 6, 0, 3900, 24, 2300, 4)); // slab, side path
for (const [x, z, s, k] of [[-2500, -1250, 1.5, 0], [-2230, -1480, 1.25, 1], [-2380, -860, 1.0, 3], [-2550, -250, 1.2, 1], [-1750, -1480, 1.3, 3], [-1100, -1420, 1.2, 2], [-620, -1480, 1.35, 0], [-150, -1400, 1.1, 1], [2380, 950, 1.3, 1], [2080, 1330, 1.15, 2], [1700, 1500, 1.3, 3], [1290, 1420, 0.95, 0], [2460, 300, 1.2, 2], [250, 1500, 1.05, 1], [-240, 1470, 1.2, 0], [-2280, 1250, 1.25, 2], [-2600, 700, 1.3, 0], [-2240, 420, 1.05, 3], [-900, 1530, 1.0, 2], [650, 1560, 1.15, 3], [-1000, 2500, 1.2, 0], [-500, 2560, 1.05, 2], [2350, -250, 1.15, 0], [2480, -800, 1.3, 3], [2300, -1250, 1.2, 1], [-2150, 2560, 1.2, 3], [-3050, 1500, 1.3, 1]]) tree(w, x, z, s, k, G);
for (const [x, z, s, k] of [[-2050, -1300, 1.3, 0], [-1400, -1500, 1.15, 1], [-880, -1560, 1.3, 0], [-380, -1520, 1.1, 1], [2350, 1330, 1.25, 0], [-2450, 180, 1.2, 0], [980, 1640, 1.1, 1], [2560, -500, 1.35, 0], [-2900, 1100, 1.3, 0], [90, 2600, 1.25, 1], [2050, -1500, 1.4, 1]]) conifer(w, x, z, s, k, G);
for (let i = 0; i < 24; i++) bush(w, 1975 + 14 * r(), -980 + i * 86, 0.62 + 0.25 * r(), i, G, i % 3 ? '#7cc79a' : '#96d5a4');
for (let i = 0; i < 26; i++) bush(w, -1000 + i * 112, 1290 + 14 * r(), 0.62 + 0.25 * r(), i, G, i % 4 ? '#7cc79a' : '#f2a9c0');
w.in([-2980, G, -900], 0, 1, () => { block(w, 700, 560, 3, { lit: 0.35 }); w.add('#7ab6e8', box(0, 402, 30, 300, 40, 220, 3)); }); // offices
{ // car park and a pond
  w.flat('#e6e1ef', box(1450, G, 2620, 1750, 2, 560, 0)); w.flat('#fffdf6', ...Array.from({ length: 8 }, (_, i) => box(700 + i * 215, G + 2, 2560, 8, 1, 400, 0))); for (const [i, c] of [[0, '#e07ba3'], [1, '#5f8fe0'], [3, '#f3c25a'], [4, '#f3f0fb'], [6, '#35b3a4']]) w.in([807 + i * 215, G + 2, 2570], 90, 0.9, () => car(w, c));
  w.in([1500, G, -2750], 0, 1, () => { block(w, 1500, 620, 2, { lit: 0.3, c: '#f3f0fb' }); }); w.in([-150, G, -2650], 0, 1, () => { block(w, 800, 460, 4, { lit: 0.4, c: '#fbeef3', roof: '#e3b9cf' }); });
  for (let i = 0; i < 26; i++) { const x = -1700 + i * 190 + 80 * r(), z = -1850 - 320 * r(); i % 3 ? tree(w, x, z, 1.15 + 0.4 * r(), i, G) : conifer(w, x, z, 1.2 + 0.4 * r(), i, G); }
  w.in([-560, G + 2, 2170], 0, 1, () => car(w, '#e9654f')); w.in([1500, G + 2, 1985], 180, 1, () => car(w, '#8763e0'));
}

/* ── utilities behind the plant: water and buffer tanks, cooling tower ── */
w.add('#e4deef', box(1050, G, -1560, 1900, 10, 620, 4));
for (const [x, c] of [[420, '#cfe0f4'], [700, '#cfe0f4'], [980, '#d9d3ea']]) { tank(w, x, -1560, 105, 330, 30, c, { motor: false, ring: '#9fb4d6' }); w.add('#8a83aa', rod([x + 112, G, -1500], [x + 112, 470, -1500], 3), rod([x + 112, G, -1465], [x + 112, 470, -1465], 3), ...Array.from({ length: 12 }, (_, i) => rod([x + 112, i * 38 + 10, -1500], [x + 112, i * 38 + 10, -1465], 2))); }
for (const x of [1330, 1650]) { w.add('#a9c8f2', box(x, G, -1560, 260, 190, 260, 8)); w.add('#7f9fd8', ...Array.from({ length: 6 }, (_, i) => box(x, G + 26 + i * 24, -1428, 230, 9, 6, 2))); w.add('#f3f0fb', turned([[118, 0], [108, 40], [112, 74]], [x, 158, -1560], [0, 0, 0], 32)); w.add('#5b5480', turned([[104, 0], [104, 2]], [x, 232, -1560], [0, 0, 0], 30)); w.add('#bcd4f5', ...[0, 60, 120].map((a) => box(x, 233, -1560, 196, 5, 26, 1, a))); }
pipe(w, '#5fa8e8', [[1330, 60, -1430], [1330, 60, -1290], [420, 60, -1290], [420, 60, -1400]], 9); pipe(w, '#5fa8e8', [[900, 60, -1290], [900, 60, -1180], [900, 480, -1180], [900, 480, -1090]], 9);

/* ── building: floors by zone, walls ── */
const floor = (x0, x1, z0, z1, c) => w.flat(c, box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 1.5, z1 - z0, 0));
floor(-1880, -650, -1080, -60, '#d8f1ec'); floor(-650, 1000, -1080, -60, '#d3e7fa'); floor(1000, 1880, -1080, -60, '#dfe0fa');
floor(800, 1880, 60, 1080, '#e9dcfa'); floor(50, 800, 60, 1080, '#fadbe7'); floor(-1150, 50, 60, 1080, '#dcf5e8'); floor(-1880, -1150, 60, 1080, '#fdeccd'); floor(-1880, 1880, -60, 60, '#f6f2fd');
w.flat('#d9cdec', ...Array.from({ length: 31 }, (_, i) => box(-1830 + i * 122, 1.5, 0, 60, 0.6, 6, 0)));
const wall = (x0, z0, x1, z1, h, c = '#fbf6f4', cap = '#b9addb', t = 16) => { const a = Math.abs(x1 - x0) + t, b = Math.abs(z1 - z0) + t; w.add(c, box((x0 + x1) / 2, 0, (z0 + z1) / 2, a, h, b, 0)); w.add(cap, box((x0 + x1) / 2, h, (z0 + z1) / 2, a + 2, 7, b + 2, 0)); };
wall(-1890, -1090, 1890, -1090, 430); wall(-1890, -1090, -1890, 1090, 430); // back and left walls in full height
wall(1890, -1090, 1890, 1090, 46); wall(-1330, 1090, 1890, 1090, 46); wall(-1890, 1090, -1690, 1090, 46);
const part = (x0, z0, x1, z1) => { wall(x0, z0, x1, z1, 96, '#fdf9f7', '#b9addb', 9); const a = Math.abs(x1 - x0) + 3, b = Math.abs(z1 - z0) + 3; w.glass('#bfe0f2', 0.13, box((x0 + x1) / 2, 103, (z0 + z1) / 2, a, 92, b, 0)); };
part(-650, -1080, -650, -190); part(1000, -1080, 1000, -190); part(-1880, -60, -1500, -60); part(-1370, -60, -800, -60); part(-420, -60, 700, -60); part(1000, -60, 1420, -60); part(1600, -60, 1880, -60);
part(800, 200, 800, 1080); part(50, 200, 50, 1080); part(-1150, 200, -1150, 1080); part(-1880, 60, -1330, 60); part(-1000, 60, -300, 60); part(150, 60, 620, 60); part(960, 60, 1880, 60);
// windows, wall panels, air ducts on the back wall
for (let i = 0; i < 5; i++) { w.add('#a9d3ee', box(-1880, 170, -900 + i * 440, 6, 150, 230, 0)); w.add('#fbf9ff', box(-1878, 170, -900 + i * 440, 5, 150, 8, 0), box(-1878, 240, -900 + i * 440, 5, 8, 230, 0)); }
for (const x of [-1700, -1450, -1200, -950, 1200, 1450, 1700]) { w.add('#a9d3ee', box(x, 196, -1081, 190, 128, 6, 0)); w.add('#fbf9ff', box(x, 190, -1079, 206, 8, 9, 0), box(x, 322, -1079, 206, 8, 9, 0), box(x - 99, 194, -1079, 8, 130, 9, 0), box(x + 99, 194, -1079, 8, 130, 9, 0), box(x, 194, -1079, 6, 130, 8, 0)); }
w.add('#cfd9ee', box(0, 350, -1052, 3640, 46, 46, 10), ...[-1500, -900, -300, 300, 900, 1500].map((x) => box(x, 338, -1030, 90, 14, 60, 3)));

/* ── 1 cell bank and seed train ── */
for (const [i, x] of [-1790, -1665, -1540].entries()) { shade(w, x, -960, 100, 100); w.add('#c3cbe6', turned([[46, 0], [50, 6], [50, 104], [42, 116]], [x, 0, -970], [0, 0, 0], 36)); w.add('#7f8fd0', turned([[51, 0], [51, 9]], [x, 70, -970], [0, 0, 0], 36)); if (i !== 1) w.add('#eef0fb', turned([[34, 0], [36, 12], [20, 18]], [x, 116, -970], [0, 0, 0], 28)); }
w.add('#3f3a68', turned([[34, 0], [34, 1.5]], [-1665, 115.5, -970], [0, 0, 0], 30)); w.glass('#ffffff', 0.5, ...[[0, 0, 17], [22, 8, 15], [-20, 6, 15], [8, 20, 12], [-8, 26, 10], [30, -6, 13], [-32, -8, 13], [44, -26, 11], [-45, -28, 11]].map(([a, b, q]) => ball([-1665 + a, 126 + b, -950], q, 12))); // open store with cold vapour
w.add('#7f8fd0', box(-1665, 150, -975, 26, 46, 26, 2)); w.add('#eef0fb', ...[0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => box(-1673 + i * 8, 156 + j * 13, -961, 5, 9, 3, 1)))); w.add('#e0567c', ...[0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => box(-1673 + i * 8, 165 + j * 13, -961, 5, 2.4, 3.4, 0.5))));
someone(w, [-1600, 0, -850], 215, { kind: 'suit', hold: 'work', c: { glove: '#3d86e6' } });
{ // safety cabinet with a worker
  const x = -1390, z = -1010; shade(w, x, z, 160, 90); w.add(W.white, box(x, 0, z, 160, 78, 80, 3), box(x, 158, z, 160, 62, 80, 4), box(x - 77, 78, z, 6, 80, 80, 1), box(x + 77, 78, z, 6, 80, 80, 1)); w.add('#c9d6ee', box(x, 78, z - 34, 150, 80, 4, 0), box(x, 78, z, 150, 2, 76, 0)); w.glass('#bfe0f2', 0.2, box(x, 112, z + 37, 148, 46, 2, 0)); w.glow('#e9fbff', box(x, 150, z, 130, 5, 20, 1)); w.glow('#4fd0d6', box(x + 48, 182, z + 40, 34, 13, 2, 1));
  flask(w, x - 42, 80, z + 6, LIQ, 1.5); flask(w, x - 14, 80, z - 8, LIQ, 1.5); bottle(w, x + 38, 80, z - 4, '#e0567c', 1.2); bottle(w, x + 54, 80, z - 10, '#5f8fe0', 1.2); someone(w, [x + 6, 0, z + 82], 180, { kind: 'suit', hold: 'work', i: 1 });
}
{ // shaking incubator
  const x = -1160, z = -1015; shade(w, x, z, 150, 90); w.add('#e3def1', box(x, 0, z, 150, 200, 84, 5)); for (const y of [22, 108]) { w.add('#4a4478', box(x, y, z + 41, 128, 74, 3, 1)); w.glow('#ffe9b8', box(x, y + 68, z + 43, 116, 3, 2, 0)); for (let i = 0; i < 5; i++) flask(w, x - 48 + i * 24, y + 4, z + 50, LIQ, 1.5); w.add(W.steel, box(x, y, z + 50, 124, 3, 22, 0)); w.glass('#bfe0f2', 0.16, box(x, y, z + 63, 128, 74, 2, 0)); }
}
{ // rocking bag
  const x = -850, z = -985; shade(w, x, z, 190, 110); w.add(W.white, box(x, 0, z, 190, 66, 100, 4)); w.add('#a49bc0', place(box(0, 0, 0, 176, 8, 92, 3), [x, 76, z], [0, 0, -7])); w.add(AMB, place(egg([0, 0, 0], [76, 17, 38]), [x, 98, z], [0, 0, -7])); w.glass('#ffffff', 0.22, place(egg([0, 0, 0], [84, 21, 43]), [x, 99, z], [0, 0, -7])); w.add('#5f8fe0', ...[-30, 0, 30].map((q) => rod([x + q, 112, z], [x + q, 132, z], 4))); screen(w, x + 60, 20, z + 52, 46, 32, 0, 0, '#4fd0d6', 1);
}
const seeds = [[-1640, 20, 40, 78], [-1440, 32, 74, 66], [-1200, 48, 120, 56], [-900, 70, 190, 50]], SZ = -400; // four sizes, each about four times the last
w.add('#c9c0e2', box(-1640, 0, SZ, 90, 74, 70, 4)); w.add(W.steel, box(-1440, 0, SZ, 110, 60, 100, 4));
const cells = (R, y, h, n, q0, size, deep = false) => { const q = seeded(q0); return balls(Array.from({ length: n }, () => { const t = q() * 6.283, d = deep ? R * Math.sqrt(q()) : R; return [Math.cos(t) * d, y + q() * h, Math.sin(t) * d, size * (0.8 + 0.4 * q())]; }), 1); };
for (const [i, [x, R, h, y]] of seeds.entries()) {
  shade(w, x, SZ, R * 2.4, R * 2.4); if (i > 1) { tank(w, x, SZ, R, h, y); continue; }
  w.in([x, 0, SZ], 0, 1, () => { w.add(LIQ, lathe(vessel(R * 0.93, y + 3, h * 0.66), 32)); w.glass('#cfe8f8', 0.3, lathe(vessel(R, y, h), 36)); w.add(CELL, cells(R * 0.95, y + R * 0.4, h * 0.62, 34 + i * 44, 40 + i, 2.7)); w.add('#a49bc0', turned([[R + 3, 0], [R + 3, 6]], [0, y + R * 0.6 + h, 0], [0, 0, 0], 32)); w.add('#5f8fe0', turned([[R * 0.3, 0], [R * 0.3, R * 0.8]], [0, y + R * 0.84 + h, 0], [0, 0, 0], 16)); });
}
someone(w, [-1330, 0, -640], 160, { kind: 'suit', hold: 'tablet', i: 2 }); someone(w, [-1050, 0, -280], -60, { kind: 'suit', hold: 'point', i: 3 });

/* ── 2 bioreactors: three tall tanks, the middle one cut open ── */
const BZ = -640, BR = 132, BH = 420, BY = 74, TX = [-370, 120, 610], TOP = BY + BH + 2 * BR * 0.42;
for (const x of TX) shade(w, x, BZ, 300, 300, 0, 0.12);
for (const x of TX) w.in([x, 0, BZ], 0, 1, () => {
  if (x !== TX[1]) { w.add('#d3d6ea', lathe(vessel(BR, BY, BH), 56)); w.add('#aebbe0', turned([[BR + 9, 0], [BR + 9, 210]], [0, BY + 100, 0], [0, 0, 0], 56)); w.add('#a49bc0', ...[0, 96, 206].map((q) => turned([[BR + 11, 0], [BR + 11, 7]], [0, BY + 100 + q, 0], [0, 0, 0], 56)), turned([[BR + 2.5, 0], [BR + 2.5, 8]], [0, BY + BH + 40, 0], [0, 0, 0], 56)); w.add('#5b5480', place(turned([[26, 0], [26, 7], [20, 9]], [0, 0, 0], [0, 0, 0], 26), [Math.cos(1.05) * (BR - 2), BY + 372, Math.sin(1.05) * (BR - 2)], [90, 28, 0])); }
  else {
    const v = opened(vessel(BR, BY, BH), 124, 360, 9, 60); w.add('#d3d6ea', v.wall); w.add('#e9e4f6', v.inside); w.add('#8a7fae', v.rim);
    const l = vessel(BR - 11, BY + 11, BH - 96, (BR - 11) * 0.42).slice(0, 8); w.glass('#ffd487', 0.2, lathe([...l, [0, l.at(-1)[1]]], 56)); w.add('#ffe3a8', turned([[BR - 13, 0], [BR - 13, 1.5]], [0, l.at(-1)[1] - 3, 0], [0, 0, 0], 50));
    w.glow(CELL, cells(BR - 26, BY + 46, BH - 110, 210, 77, 9, true)); w.glow('#ffffff', cells(BR - 40, BY + 50, BH - 110, 90, 13, 3.4, true));
    w.add('#8a83aa', rod([0, BY + 34, 0], [0, TOP, 0], 6)); for (const q of [70, 200, 320]) w.add('#a49bc0', turned([[13, 0], [13, 14]], [0, BY + q, 0], [0, 0, 0], 18), ...[0, 60, 120].map((t) => place(box(0, 0, 0, 132, 24, 4, 1), [0, BY + q - 5, 0], [28, t, 0]))); w.add('#8a83aa', place(tube(Array.from({ length: 33 }, (_, i) => [Math.cos(i * 0.196) * 62, 0, Math.sin(i * 0.196) * 62, 4]), 8, 2), [0, BY + 44, 0]));
  }
  for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283 + 0.3; w.add('#a49bc0', rod([Math.cos(t) * BR * 0.86, 0, Math.sin(t) * BR * 0.86], [Math.cos(t) * BR * 0.86, BY + 50, Math.sin(t) * BR * 0.86], 8, undefined, 12)); }
  w.add('#5f8fe0', turned([[24, 0], [24, 58], [18, 66]], [0, TOP - 4, 0], [0, 0, 0], 24)); w.add('#a49bc0', turned([[40, 0], [40, 7]], [0, TOP - 9, 0], [0, 0, 0], 30), rod([-62, TOP - 30, -34], [-62, TOP + 44, -34], 7), rod([56, TOP - 30, 42], [56, TOP + 34, 42], 7), rod([74, TOP - 34, -20], [74, TOP + 26, -20], 5));
});
{ // platform behind the tanks, stairs at its right end
  const y = 330, z = -955; w.add('#b9b1d2', box(120, y, z, 1280, 9, 210, 0)); w.add('#efeaf8', box(120, y - 14, z + 104, 1280, 22, 5, 0)); for (const x of [-500, -120, 360, 740]) w.add('#a49bc0', rod([x, 0, z + 90], [x, y, z + 90], 7));
  w.add('#ffb547', ...[52, 96].map((q) => rod([-515, y + q, z + 103], [690, y + q, z + 103], 2.6)), ...Array.from({ length: 11 }, (_, i) => rod([-515 + i * 120.5, y, z + 103], [-515 + i * 120.5, y + 96, z + 103], 2.6)));
  for (let i = 0; i < 15; i++) w.add('#b9b1d2', box(860, y - 14 - i * 22, -838 + i * 30, 110, 5, 32, 0)); w.add('#efeaf8', ...[803, 917].map((x) => place(box(0, 0, 0, 5, 18, 560, 0), [x, y - 176, -620], [36.3, 0, 0]))); w.add('#b9b1d2', box(790, y, z, 262, 9, 210, 0)); w.add('#ffb547', ...[803, 917].flatMap((x) => [rod([x, y + 92, -846], [x, 92, -398], 2.6), rod([x, 6, -398], [x, 92, -398], 2.6), rod([x, y, -846], [x, y + 92, -846], 2.6)]), rod([917, y + 92, -1050], [917, y + 92, -846], 2.6));
  someone(w, [-125, y + 9, -900], 40, { kind: 'suit', hold: 'point', i: 4 }); someone(w, [372, y + 9, -905], -20, { kind: 'suit', hold: 'tablet', i: 5 });
}
for (const x of TX) { pipe(w, '#7ab6e8', [[x - 62, TOP + 40, BZ - 34], [x - 62, TOP + 90, BZ - 34], [x - 62, TOP + 90, -1040], [x - 62, 380, -1040]], 6); pipe(w, '#f2a48c', [[x + 74, TOP + 24, BZ - 20], [x + 74, TOP + 62, BZ - 20], [x + 74, TOP + 62, -1050], [x + 74, 380, -1050]], 5); }
w.add(W.white, box(-130, 0, -250, 110, 96, 44, 5)); screen(w, -130, 96, -246, 100, 62, 0, -14, '#4fd0d6', 0); someone(w, [-130, 0, -160], 180, { kind: 'suit', hold: 'work', i: 6 });
w.add(W.white, box(355, 0, -250, 90, 96, 44, 5)); screen(w, 355, 96, -246, 82, 56, 0, -14, '#4fd0d6', 1);

/* ── 3 harvest: centrifuge cut open, depth filter, clear liquid tank ── */
{
  const x = 1190, z = -640; shade(w, x, z, 230, 230); w.in([x, 0, z], 0, 1, () => {
    w.add('#8a83aa', box(0, 0, 0, 200, 26, 170, 6)); w.add('#c3cbe6', turned([[74, 26], [66, 90], [82, 96], [82, 112]], [0, 0, 0], [0, 0, 0], 40)); const o = opened([[92, 112], [96, 122], [96, 170], [62, 214], [28, 226], [26, 250]], 124, 360, 7, 46); w.add('#d3d6ea', o.wall); w.add('#e9e4f6', o.inside); w.add('#8a7fae', o.rim);
    for (let i = 0; i < 9; i++) w.add(i % 2 ? '#8fb1e6' : '#b3c9ef', lathe([[20, 206 - i * 9], [70, 160 - i * 5.200], [70, 157.500 - i * 5.200], [20, 203 - i * 9]], 44)); w.add('#a49bc0', rod([0, 60, 0], [0, 262, 0], 9)); w.add(CELL, balls(Array.from({ length: 90 }, (_, i) => [Math.cos(i * 0.3) * (80 + r() * 7), 122 + r() * 44, Math.sin(i * 0.3) * (80 + r() * 7), 4.5]), 1)); w.add('#5f8fe0', place(turned([[26, 0], [26, 84], [20, 90]], [0, 0, 0], [0, 0, 0], 22), [-70, 66, 0], [0, 0, 90])); w.add('#a49bc0', turned([[34, 250], [34, 258]], [0, 0, 0], [0, 0, 0], 24));
  });
  const f = 1500; shade(w, f, -640, 250, 130); w.add('#8a83aa', box(f, 0, -640, 240, 14, 110, 4), box(f - 112, 14, -640, 14, 150, 104, 3), box(f + 112, 14, -640, 14, 150, 104, 3)); w.add('#a49bc0', rod([f - 112, 150, -596], [f + 112, 150, -596], 5), rod([f - 112, 150, -684], [f + 112, 150, -684], 5)); w.add('#ffffff', ...Array.from({ length: 9 }, (_, i) => box(f - 88 + i * 22, 30, -640, 9, 112, 84, 4))); w.add('#e9c98f', ...Array.from({ length: 9 }, (_, i) => box(f - 77 + i * 22, 34, -640, 8, 104, 78, 2)));
  shade(w, 1755, -640, 190, 190); tank(w, 1755, -640, 74, 170, 58, '#d3d6ea'); someone(w, [1400, 0, -400], 200, { kind: 'suit', hold: 'tablet', i: 7 });
  w.add('#e9c98f', turned([[34, 0], [38, 84]], [1030 + 40, 0, -420], [0, 0, 0], 26)); w.add('#8a83aa', turned([[40, 84], [40, 92]], [1070, 0, -420], [0, 0, 0], 26));
}

/* ── 4 chromatography: two glass columns, pumps, buffer totes ── */
const column = (x, z, R, bed, liq, res) => w.in([x, 0, z], 0, 1, () => {
  shade(w, 0, 0, R * 2.7, R * 2.7); const y = 74, h = 150; w.add('#a49bc0', turned([[R + 20, 0], [R + 20, 13]], [0, y, 0], [0, 0, 0], 48), turned([[R + 20, 0], [R + 20, 13]], [0, y + h + 13, 0], [0, 0, 0], 48)); w.add('#d3d6ea', turned([[R + 6, 0], [R * 0.5, 26], [R * 0.3, 30]], [0, y + h + 26, 0], [0, 0, 0], 44), turned([[R * 0.4, 0], [R + 6, 24]], [0, y - 24, 0], [0, 0, 0], 40));
  for (let i = 0; i < 6; i++) { const t = i * 1.0472 + 0.2; w.add('#8a83aa', rod([Math.cos(t) * (R + 13), y, Math.sin(t) * (R + 13)], [Math.cos(t) * (R + 13), y + h + 34, Math.sin(t) * (R + 13)], 4, undefined, 10)); if (i % 2) w.add('#8a83aa', rod([Math.cos(t) * (R + 6), 0, Math.sin(t) * (R + 6)], [Math.cos(t) * (R + 6), y, Math.sin(t) * (R + 6)], 8)); }
  w.add(res, turned([[R - 5, 0], [R - 5, bed]], [0, y + 14, 0], [0, 0, 0], 48)); w.add(YEL, turned([[R - 4.4, 0], [R - 4.4, bed * 0.3]], [0, y + 14 + bed * 0.62, 0], [0, 0, 0], 48)); w.add(liq, turned([[R - 5, 0], [R - 5, 2]], [0, y + 14 + bed, 0], [0, 0, 0], 40)); w.glass('#cfe8f8', 0.18, turned([[R, 0], [R, h]], [0, y + 13, 0], [0, 0, 0], 56));
  w.add('#a49bc0', rod([0, y + h + 50, 0], [0, y + h + 96, 0], 8), rod([0, 20, 0], [0, y - 20, 0], 8));
});
column(1560, 480, 92, 96, '#f3e6c4', '#f6f2ff'); column(1090, 470, 62, 96, '#f3e6c4', '#cdb6f5');
{ const x = 1330, z = 250; shade(w, x, z, 200, 90); w.add('#8a83aa', box(x, 0, z, 190, 16, 80, 3)); w.add(W.white, box(x - 40, 16, z - 12, 96, 118, 46, 4)); screen(w, x - 40, 134, z - 10, 78, 50, 0, -10, '#4fd0d6', 0); for (const q of [30, 72]) { w.add('#5f8fe0', rod([x + q, 40, z - 26], [x + q, 40, z + 14], 15)); w.add('#a49bc0', rod([x + q, 40, z + 14], [x + q, 40, z + 30], 19)); } pipe(w, '#c9a7f2', [[x + 30, 58, z + 24], [x + 30, 100, z + 24], [x + 72, 100, z + 24], [x + 72, 58, z + 24]], 4); }
for (const [x, z, c] of [[1770, 920, '#8fc7f2'], [1630, 930, '#c9a7f2'], [1770, 770, '#f7b6cd'], [1490, 940, '#a5e0c8']]) { shade(w, x, z, 118, 118); w.add('#8a83aa', box(x, 0, z, 116, 14, 116, 2)); w.add(c, box(x, 15, z, 98, 74, 98, 8)); w.glass('#ffffff', 0.25, box(x, 14, z, 106, 104, 106, 8)); w.add('#a49bc0', ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod([x + a * 55, 14, z + b * 55], [x + a * 55, 122, z + b * 55], 2.6))), ...[60, 121].flatMap((y) => [-1, 1].flatMap((a) => [rod([x + a * 55, y, z - 55], [x + a * 55, y, z + 55], 2), rod([x - 55, y, z + a * 55], [x + 55, y, z + a * 55], 2)]))); }
someone(w, [1330, 0, 690], 150, { kind: 'suit', hold: 'point', i: 8 }); someone(w, [960, 0, 860], 40, { kind: 'suit', hold: 'push', i: 9 });
{ const x = 1010, z = 925; w.add('#a49bc0', box(x, 30, z, 62, 5, 100, 1), box(x, 74, z, 62, 4, 100, 1)); for (const a of [-1, 1]) for (const b of [-1, 1]) { w.add('#a49bc0', rod([x + a * 28, 8, z + b * 46], [x + a * 28, 94, z + b * 46], 2.2)); w.add('#3a3352', ball([x + a * 28, 6, z + b * 46], 6, 10)); } for (const [a, b, c] of [[-14, -28, '#8fc7f2'], [14, -26, '#ffcf87'], [-12, 6, '#ffcf87'], [14, 8, '#f7b6cd'], [0, 34, '#8fc7f2']]) bottle(w, x + a, 78, z + b, c, 1.5); }

/* ── 5 virus removal: acid hold, fine polishing, 20 nm filter, exchange of liquid ── */
for (const [x, c] of [[655, '#d3d6ea'], [470, '#d3d6ea']]) { shade(w, x, 380, 150, 150); tank(w, x, 380, 58, 108, 62, c, { ring: '#e07ba3' }); }
{ const x = 215, z = 390; shade(w, x, z, 230, 90); w.add('#8a83aa', box(x, 0, z, 226, 14, 78, 3)); w.add('#a49bc0', box(x - 108, 14, z, 7, 190, 60, 2), box(x + 108, 14, z, 7, 190, 60, 2), rod([x - 108, 190, z], [x + 108, 190, z], 6), rod([x - 108, 44, z], [x + 108, 44, z], 6)); for (let i = 0; i < 5; i++) { const X = x - 80 + i * 40; w.add('#ffffff', turned([[14, 0], [14, 104]], [X, 64, z], [0, 0, 0], 22)); w.add('#e07ba3', turned([[16, 0], [16, 12]], [X, 58, z], [0, 0, 0], 22), turned([[16, 0], [16, 12]], [X, 162, z], [0, 0, 0], 22)); w.add('#a49bc0', rod([X, 44, z], [X, 60, z], 4), rod([X, 172, z], [X, 190, z], 4)); } w.add('#ffffff', place(turned([[13, 0], [13, 5]], [0, 0, 0], [0, 0, 0], 20), [x + 58, 208, z + 6], [90, 0, 0])); }
{ const x = 230, z = 830; shade(w, x, z, 220, 110); w.add('#8a83aa', box(x, 0, z, 210, 14, 96, 3)); w.add(W.white, box(x - 56, 14, z - 14, 78, 112, 50, 4)); screen(w, x - 56, 126, z - 10, 66, 44, 0, -10, '#4fd0d6', 1); w.add('#7f8fd0', box(x + 48, 24, z, 88, 12, 62, 2), box(x + 48, 118, z, 88, 12, 62, 2)); w.add('#f3f0fb', ...Array.from({ length: 5 }, (_, i) => box(x + 48, 38 + i * 16, z, 80, 11, 56, 1))); }
someone(w, [480, 0, 640], 190, { kind: 'suit', hold: 'tablet', i: 10 }); shade(w, 640, 830, 120, 120); tank(w, 640, 830, 46, 84, 56, '#d3d6ea', { ring: '#7f8fd0' });

/* ── 6 filling line in a glass isolator ── */
export const VIALS = { z: 430, y: 92, x0: 0, x1: -1010 };
{
  const z = 430, x0 = -20, x1 = -900, m = (x0 + x1) / 2, L = x0 - x1; shade(w, m, z, L, 130); w.add('#e3def1', box(m, 0, z, L, 84, 118, 4)); w.add('#b9b1d2', ...Array.from({ length: 7 }, (_, i) => box(x1 + 64 + i * 126, 12, z + 59, 112, 60, 2, 1))); w.add('#cfd9ee', box(m, 84, z, L, 4, 118, 1)); w.add('#a49bc0', box(m, 88, z, L + 110, 3, 26, 0));
  w.add('#a49bc0', ...[x0, x1, m, x0 - L * 0.25, x0 - L * 0.75].flatMap((x) => [rod([x, 88, z + 55], [x, 214, z + 55], 3.4), rod([x, 88, z - 55], [x, 214, z - 55], 3.4)])); w.add('#8d86b4', ...[-55, 55].map((q) => rod([x0, 214, z + q], [x1, 214, z + q], 4)), ...[x0, x1, m, x0 - L * 0.25, x0 - L * 0.75].map((x) => rod([x, 214, z - 55], [x, 214, z + 55], 3.4))); w.glow('#eafcff', box(m, 200, z - 50, L - 40, 9, 9, 2)); w.glass('#bfe0f2', 0.07, box(m, 214, z, L, 2, 112, 0)); w.glass('#bfe0f2', 0.1, box(m, 90, z + 56, L, 122, 2, 0)); w.add('#c9d6ee', box(m, 90, z - 56, L, 122, 3, 0));
  for (let i = 0; i < 6; i++) { const X = x1 + 88 + i * 141; w.add('#5b5480', place(turned([[15, 0], [15, 5], [10, 6]], [0, 0, 0], [0, 0, 0], 22), [X, 128, z + 56], [90, 0, 0]), place(turned([[15, 0], [15, 5], [10, 6]], [0, 0, 0], [0, 0, 0], 22), [X + 42, 128, z + 56], [90, 0, 0])); }
  w.add('#5f8fe0', box(-230, 186, z - 10, 150, 22, 50, 3)); w.add('#a49bc0', ...Array.from({ length: 6 }, (_, i) => rod([-292 + i * 24.5, 186, z], [-292 + i * 24.5, 130, z], 3.6, 1.8, 10))); w.add('#e07ba3', turned([[22, 0], [38, 34], [38, 48]], [-480, 150, z - 6], [0, 0, 0], 30)); w.add('#a49bc0', rod([-480, 132, z], [-480, 152, z], 6)); w.add('#7f8fd0', turned([[42, 0], [42, 20]], [-690, 150, z - 4], [0, 0, 0], 32), ...Array.from({ length: 6 }, (_, i) => rod([-690 + Math.cos(i * 1.047) * 32, 134, z - 4 + Math.sin(i * 1.047) * 32], [-690 + Math.cos(i * 1.047) * 32, 150, z - 4 + Math.sin(i * 1.047) * 32], 4)));
  // turntable that collects the finished vials
  const t = -1010; shade(w, t, z, 170, 170); w.add('#e3def1', turned([[60, 0], [70, 84]], [t, 0, z], [0, 0, 0], 36)); w.add('#cfd9ee', turned([[84, 84], [84, 90]], [t, 0, z], [0, 0, 0], 44)); w.add('#a49bc0', place(tube(Array.from({ length: 41 }, (_, i) => [Math.cos(i * 0.157) * 84, 0, Math.sin(i * 0.157) * 84, 2]), 8, 2), [t, 98, z]));
  const V = (x, zz, s = 1.9) => { w.glass('#d6eefc', 0.45, turned([[5 * s, 0], [5 * s, 11 * s], [2.6 * s, 14 * s], [2.6 * s, 16 * s]], [x, 91, zz], [0, 0, 0], 14)); w.add('#fff3cf', turned([[4.4 * s, 0.5], [4.4 * s, 7 * s]], [x, 91, zz], [0, 0, 0], 12)); if (x < -690) w.add('#5f8fe0', turned([[3.4 * s, 15 * s], [3.4 * s, 18.5 * s]], [x, 91, zz], [0, 0, 0], 12)); else if (x < -480) w.add('#c8607f', turned([[2.8 * s, 15 * s], [2.8 * s, 17.5 * s]], [x, 91, zz], [0, 0, 0], 12)); };
  for (let i = 0; i < 38; i++) V(20 - i * 24.5, z); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = 15.5 * Math.sqrt(i + 0.4); if (q < 74) V(t + Math.cos(a) * q, z + Math.sin(a) * q, 1.8); }
  someone(w, [-560, 0, z + 112], 180, { kind: 'suit', hold: 'work', i: 11 }); someone(w, [-760, 0, z + 330], 150, { kind: 'suit', hold: 'tablet', i: 12 }); 
  shade(w, -140, 850, 200, 120); w.add('#e3def1', box(-140, 0, 850, 190, 150, 110, 6)); w.add('#4a4478', box(-140, 40, 906, 120, 80, 3, 2)); w.glow('#ffb98a', box(-140, 50, 908, 104, 46, 2, 1)); w.add('#7f8fd0', box(-140, 150, 850, 150, 16, 80, 4)); // hot tunnel for empty vials
}

/* ── 7 testing, packing, cold store ── */
bench(w, -1560, 135, 420, 74); screen(w, -1690, 91, 118, 62, 44, 0, -6, '#4fd0d6', 1); microscope(w, -1590, 91, 140, 0, 1.25); w.add(W.white, box(-1470, 91, 118, 66, 62, 50, 3)); w.add('#4a4478', box(-1470, 100, 144, 50, 26, 2, 1)); w.glow('#8fe3a8', box(-1470, 136, 144, 44, 8, 2, 1)); for (const [i, c] of ['#e0567c', '#5f8fe0', '#ffcf87', '#2bb0a6'].entries()) bottle(w, -1405 + i * 14, 91, 122 + (i % 2) * 14, c, 1.1);
someone(w, [-1595, 0, 215], 180, { kind: 'coat', hold: 'work', i: 1, hair: 'bun' }); someone(w, [-1420, 0, 240], 165, { kind: 'coat', hold: 'tablet', i: 0 });
const carton = (x, y, z, a, h, d, t = 0) => w.in([x, y, z], t, 1, () => { w.add('#f4e3c8', box(0, 0, 0, a, h, d, 1.2)); w.add('#7ab6e8', box(0, h * 0.42, 0, a + 0.6, h * 0.2, d + 0.6, 0.6)); });
for (const y of [14, 104, 194]) { w.add('#7f8fd0', box(-1835, y, 700, 80, 6, 620, 0)); for (let i = 0; i < 7; i++) if ((i + y) % 5) carton(-1835, y + 6, 430 + i * 88, 62, 52 + ((i * 7 + y) % 3) * 9, 66); } w.add('#a49bc0', ...[400, 700, 1000].flatMap((z) => [rod([-1797, 0, z], [-1797, 270, z], 4), rod([-1873, 0, z], [-1873, 270, z], 4)]));
{ const x = -1560, z = 760; shade(w, x, z, 170, 150); w.add('#d9b48f', box(x, 0, z, 160, 14, 130, 1)); for (const [a, b] of [[-38, -32], [38, -32], [-38, 32], [38, 32]]) for (const y of [14, 60]) carton(x + a, y, z + b, 70, 44, 58); carton(x - 36, 106, z - 30, 70, 44, 58); carton(x + 34, 106, z - 26, 70, 44, 58, 8); }
w.add('#e0567c', box(-1330, 5, 830, 60, 8, 130, 2), box(-1330, 13, 762, 58, 34, 22, 4), rod([-1330, 40, 758], [-1330, 116, 726], 3)); w.add('#d9b48f', box(-1330, 14, 850, 110, 10, 90, 1)); carton(-1356, 24, 850, 50, 44, 70); carton(-1302, 24, 850, 50, 44, 70); someone(w, [-1330, 0, 690], 0, { kind: 'plain', hold: 'work', i: 3, hair: 'short', c: { top: '#ffb547', legs: '#4f5486' } });
w.add('#ffb547', box(-1509, 0, 1092, 300, 3, 40, 0)); w.add('#d8d2e8', place(box(0, 0, 0, 260, 6, 120, 0), [-1505, -16, 1150], [10, 0, 0]));

/* ── more of everyday work ── */
someone(w, [-560, 0, 5], 90, { kind: 'suit', hold: 'tablet', i: 2 }); someone(w, [890, 0, 0], -90, { kind: 'suit', hold: 'rest', i: 4 }); someone(w, [980, 0, 28], -95, { kind: 'suit', hold: 'rest', i: 7 });
const rack = (x, z, turn, c) => w.in([x, 0, z], turn, 1, () => { shade(w, 0, 0, 120, 60); w.add('#a49bc0', ...[-54, 54].flatMap((a) => [-26, 26].map((b) => rod([a, 8, b], [a, 158, b], 2.4)))); for (let j = 0; j < 5; j++) { w.add('#cfd9ee', box(0, 24 + j * 30, 0, 108, 2.4, 52, 0)); w.glass('#d6eefc', 0.5, ...Array.from({ length: 24 }, (_, i) => turned([[4, 0], [4, 10], [2, 13]], [-46 + (i % 12) * 8.4, 26 + j * 30, i < 12 ? -10 : 10], [0, 0, 0], 8))); } for (const a of [-54, 54]) w.add('#3a3352', ball([a, 5, 26], 5, 8), ball([a, 5, -26], 5, 8)); });
rack(-930, 960, 0, 0); rack(-760, 985, 12, 0); someone(w, [-560, 0, 930], -80, { kind: 'suit', hold: 'push', i: 5 }); rack(-665, 945, 88, 0);
w.in([1230, 0, -230], 0, 1, () => { shade(w, 0, 0, 200, 90); w.add('#d9b48f', box(0, 0, 0, 180, 12, 90, 1)); w.add('#f3f0fb', ...[-56, 0, 56].map((q) => box(q, 12, 0, 48, 62, 70, 3))); w.add('#7ab6e8', ...[-56, 0, 56].map((q) => box(q, 34, 0, 48.6, 14, 70.6, 1))); });
someone(w, [1660, 0, -330], -30, { kind: 'suit', hold: 'point', i: 3 }); { const x = 960, z = -960; w.add('#e07ba3', turned([[17, 0], [17, 92], [8, 104], [8, 112]], [x - 70, 0, z], [0, 0, 0], 20)); w.add('#7ab6e8', turned([[17, 0], [17, 92], [8, 104], [8, 112]], [x - 28, 0, z], [0, 0, 0], 20)); }
bench(w, 420, 1035, 420, 60, 180); for (const [i, c] of ['#8fc7f2', '#f7b6cd', '#ffcf87', '#a5e0c8', '#c9a7f2'].entries()) bottle(w, 270 + i * 34, 91, 1036, c, 1.4);

/* ── the yellow line of the batch ── */
export const LINE = [[-1640, 26, -330], [-1440, 26, -290], [-1200, 26, -300], [-900, 26, -290], [-700, 26, -290], [-700, 26, -420], [-370, 26, -420], [120, 26, -430], [610, 26, -430], [960, 26, -430], [960, 26, -520], [1190, 26, -520], [1500, 26, -540], [1755, 26, -540], [1840, 26, -540], [1840, 26, 330], [1560, 26, 340], [1240, 26, 340], [1090, 26, 350], [740, 26, 350], [655, 26, 470], [470, 26, 480], [320, 26, 480], [215, 26, 470], [80, 26, 480], [20, 26, 480]];
pipe(w, YEL, LINE, 7);
for (const [x, z, z2] of [[-1640, SZ, -330], [-1440, SZ, -290], [-1200, SZ, -300], [-900, SZ, -290], [-370, BZ, -420], [120, BZ, -430], [610, BZ, -430], [1190, -640, -520], [1755, -640, -540], [1560, 480, 340], [1090, 470, 350], [655, 380, 470], [470, 380, 480]]) w.add(YEL, rod([x, 26, z], [x, 26, z2], 7), rod([x, 26, z], [x, 60, z], 7));

/* ── people outside, the truck (its own picture, it drives away) ── */
someone(w, [900, G, 1830], 80, { kind: 'plain', hold: 'rest', i: 2, c: { top: '#e07ba3' } }); someone(w, [1010, G, 1870], -100, { kind: 'plain', hold: 'rest', i: 5, hair: 'bob', c: { top: '#8763e0' } });
w.tag('truck', () => { w.in([-1505, G, 1530], -90, 1, () => { truck(w, { side: '#38a3f5' }); w.add('#38a3f5', place(flake(46, 4), [-90, 226, 120]), place(flake(46, 4), [-90, 226, -120], [0, 180, 0])); w.add('#5b5480', box(-309, 60, 0, 3, 224, 6, 0)); w.glass('#3a1f4d', 0.16, box(20, 1, 40, 700, 0.5, 300, 0)); }); });

const no = (...t) => (tags) => !tags.some((x) => t.includes(x)), only = (...t) => (tags) => tags.some((x) => t.includes(x));
const dark = { '#d9efd6': '#1c2c2f', '#e6e1ef': '#34304f', '#fffdf6': '#8f86b8', '#f1ecf7': '#3a3557', '#cfc6e4': '#4a4470', '#d8f1ec': '#2f6a6e', '#d3e7fa': '#31598c', '#dfe0fa': '#454a8f', '#e9dcfa': '#5a4390', '#fadbe7': '#7a3f63', '#dcf5e8': '#2f6f63', '#fdeccd': '#7a5a3c', '#f6f2fd': '#4d4775', '#fbf6f4': '#57507f', '#fdf9f7': '#625a8c', '#b9addb': '#8d7fc0', '#e4eefb': '#b9cdf2' };
export const RECT = { all: [-20, -130, 1240, 960], 1: [250, 38, 345, 265], 2: [525, 55, 430, 300], 3: [715, 235, 480, 345], 4: [535, 305, 370, 290], 5: [285, 245, 380, 280], 6: [-30, 175, 500, 345] };
await w.save([w.view('plant-all', CAM, RECT.all, 2200, { show: no('truck'), lines: 0.8, dark }), w.view('plant-truck', CAM, [-60, 330, 260, 210], 900, { show: only('truck'), dark }), ...[1, 2, 3, 4, 5, 6].map((i) => w.view(`plant-${i}`, CAM, RECT[i], 1700, { show: no('truck'), dark }))]);
for (const [n, p] of Object.entries({ truck: [-1505, 0, 1530], vials0: [0, 92, 430], vials1: [-930, 92, 430], cut: [120, 300, -640], centrifuge: [1190, 150, -640], pA: [1560, 150, 480], ix: [1090, 150, 470], acid: [560, 150, 380], nano: [215, 120, 390], fill: [-230, 150, 430], qc: [-1560, 100, 135], cryo: [-1665, 120, -970], seed: [-1200, 120, -400], hood: [-1390, 120, -1010] })) console.log(n, CAM.to(...p).map(Math.round));
console.log('line', LINE.map((p) => CAM.to(...p).map((v) => v.toFixed(0)).join(' ')).join('L'));
