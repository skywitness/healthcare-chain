/**
 * Building kit for places seen from above: rooms, machines, vehicles, trees and people, in centimetres (y up).
 * Used by plant.mjs, hospital.mjs and landscape.mjs.
 *   const w = world('plant'); w.in([x, y, z], turn, scale, () => { w.add('#colour', mesh…); w.glass('#colour', 0.3, mesh…); });
 *   w.tag('robot', () => …)      parts drawn inside carry a tag, so a view can show, hide or single them out
 *   camera({...})                maps the 3D place to drawing units, so labels and SVG land exactly on the picture
 */
import { writeFileSync } from 'node:fs';
import { capsule, ellipsoid, place, seeded, smin, surface, tube, write } from './sculpt.mjs';
import { ball, box, circle, egg, lathe, person, plate, prism, rod, turned } from './solid.mjs';
import { balls, merge } from './worldkit.mjs';
export { ball, balls, box, capsule, circle, egg, ellipsoid, lathe, merge, place, plate, prism, rod, seeded, smin, surface, tube, turned };

const rad = (a) => (a * Math.PI) / 180;
/** orthographic camera: az/el in degrees, k = drawing units per centimetre, c = the point of the place in the middle of the W × H drawing */
export const camera = ({ W, H, az, el, k, c = [0, 0, 0] }) => {
  const A = rad(az), E = rad(el), ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(E), se = Math.sin(E);
  const cam = (x, y, z) => [x * ca - z * sa, -x * sa * se + y * ce - z * ca * se], [ox, oy] = cam(...c);
  const to = (x, y = 0, z = 0) => { const [X, Y] = cam(x, y, z); return [W / 2 + (X - ox) * k, H / 2 - (Y - oy) * k]; };
  /** drawing → the point on the ground (or at height y) */
  const ground = (u, v, y = 0) => { const X = ox + (u - W / 2) / k, Y = oy - (v - H / 2) / k - y * ce; const z = -(Y / se + X * (sa / ca)) / (ca + (sa * sa) / ca); return [(X + z * sa) / ca, y, z]; };
  const view = ([u, v, w, h]) => { const X = ox + (u + w / 2 - W / 2) / k, Y = oy - (v + h / 2 - H / 2) / k, a = X / ca, b = (Y + a * sa * se) / ce; return [a - w / 2 / k, b - h / 2 / k, a + w / 2 / k, b + h / 2 / k].map((n) => +n.toFixed(2)); };
  return { to, ground, view, az, el, k, W, H };
};

/* ── colour for the dark picture: whites turn into dusk, strong colours stay ── */
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const oklab = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const hexOf = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(255 * Math.max(0, Math.min(1, gam(Math.max(0, v))))).toString(16).padStart(2, '0')).join(''); };
export const night = (hex, table = {}) => {
  if (table[hex]) return table[hex]; const [L, a, b] = oklab(hex), C = Math.hypot(a, b);
  const t = Math.min(1, C / 0.11), pale = L > 0.62 ? 0.62 + (L - 0.62) * 0.1 : L; const L2 = (1 - t) * (0.17 + pale * 0.5) + t * Math.min(L, 0.74) * 0.94; const s = t > 0.9 ? 1 : 1 + (1 - t) * 0.35;
  return hexOf([L2, a * s + (1 - t) * 0.012, b * s - (1 - t) * 0.03]);
};

/** pale and grey parts of a machine in amber, for the pictures that single out one kind of equipment */
const gold = (hex) => { const [l, a, b] = oklab(hex); return Math.hypot(a, b) < 0.075 && l > 0.6 ? hexOf([0.6 + (l - 0.6) * 0.72, 0.028 - (l - 0.6) * 0.05, 0.128]) : null; };

export const world = (file) => {
  const L = new Map(), T = []; let tags = [];
  const tf = (m) => { for (let i = T.length - 1; i >= 0; i--) m = place(m, T[i][0], T[i][1], T[i][2]); return m; };
  const put = (look, color, opacity, ms) => { const key = [tags.join('.'), look, color, opacity ?? ''].join('|'); if (!L.has(key)) L.set(key, { id: `p${L.size}`, tags: [...tags], look, color, opacity, ms: [] }); L.get(key).ms.push(...ms.flat(9).filter(Boolean).map(tf)); return w; };
  const w = {
    add: (color, ...ms) => put('solid', color, undefined, ms),
    /** ground and floors: seen from above they keep their colour without the even light */
    flat: (color, ...ms) => put('flat', color, undefined, ms),
    /** hills: evenly lit by day, so that slopes stay green instead of turning violet */
    land: (color, ...ms) => put('land', color, undefined, ms),
    glass: (color, opacity, ...ms) => put('glass', color, opacity, ms),
    glow: (color, ...ms) => put('glow', color, undefined, ms),
    in: (at, turn, s, fn) => { T.push([at, typeof turn === 'number' ? [0, turn, 0] : turn, s]); fn(); T.pop(); return w; },
    tag: (t, fn) => { tags.push(t); fn(); tags.pop(); return w; },
    /** entries for views/<file>.json: a light picture and its "-night" twin; rect = the part of the drawing it covers, width = pixels.
     *  show(tags) decides which parts take part, dark = { '#light colour': '#night colour' }. In the light picture pale surfaces are lit
     *  evenly (look "glow"), so that white rooms stay white instead of turning violet in the shade. */
    view: (id, cam, rect, width, { show = () => true, lines = 1, dark = {}, look, pad = 0.06, plain, accent } = {}) => {
      // plain(tags): these parts turn into an uncoloured plaster model, so that the others stand out
      const parts = [...L.values()].filter((p) => show(p.tags)).map((p) => (plain?.(p.tags) ? { ...p, look: p.look === 'glow' ? 'solid' : p.look, plaster: true } : accent && p.look === 'solid' && gold(p.color) ? { ...p, gold: true } : p)), px = Math.round(width * pad), q = (px * rect[2]) / width, big = [rect[0] - q, rect[1] - q, rect[2] + 2 * q, rect[3] + 2 * q], base = { w: width + 2 * px, h: Math.round(((width + 2 * px) * big[3]) / big[2]), pad: px, az: cam.az, el: cam.el, box: cam.view(big), lines };
      const row = (p, c, lk = p.look) => ({ id: `${file}/${p.id}`, color: c, ...(lk === 'solid' || lk === 'flat' || lk === 'land' ? {} : { look: lk }), ...(p.opacity === undefined ? {} : { opacity: p.opacity }), ...(look?.(p.tags) ?? {}) });
      const day = (p) => { if (p.gold) return row(p, gold(p.color)); if (p.plaster) { const [l] = oklab(p.color), c = hexOf([0.72 + 0.2 * l, 0.008, -0.014]); return row(p, c, p.look === 'solid' && l > 0.6 ? 'glow' : p.look); } if (p.look === 'land') { const [l, A, B] = oklab(p.color); return row(p, hexOf([l * 0.885, A * 1.12, B * 1.12]), 'glow'); } if (p.look !== 'solid') return row(p, p.color); const [l, A, B] = oklab(p.color); return l > 0.885 && Math.hypot(A, B) < 0.085 ? row(p, hexOf([l * 0.945, A * 1.05, B * 1.05]), 'glow') : row(p, p.color); };
      return [{ id, ...base, parts: parts.map(day) }, { id: `${id}-night`, ...base, parts: parts.map((p) => (p.gold ? row(p, gold(p.color)) : p.plaster ? row(p, hexOf([0.2 + 0.16 * oklab(p.color)[0], 0.012, -0.045])) : row(p, p.look === 'glow' ? (dark[p.color] ?? p.color) : night(p.color, dark)))) }];
    },
    save: async (views) => { const parts = Object.fromEntries([...L.values()].map((p) => [p.id, merge(...p.ms)])); let n = 0; for (const m of Object.values(parts)) n += m.I.length / 3; const log = console.log; console.log = () => {}; await write(file, parts); console.log = log; console.log(`${file}: ${L.size} parts, ${Math.round(n / 1000)}k triangles`); writeFileSync(`scripts/illustrations/anatomy/views/${file}.json`, '[\n' + views.flat().map((v) => ' ' + JSON.stringify(v)).join(',\n') + '\n]\n'); },
  };
  return w;
};

/* ── people ── */
const SKIN = ['#f2c7a2', '#e0a97c', '#c98a5e', '#f0c0a0'], HAIR = ['#3b2a33', '#4a3027', '#2c2430', '#6b4a34'];
const cache = new Map();
const body = (o) => { const key = JSON.stringify(o); if (!cache.has(key)) cache.set(key, person(o)); return cache.get(key); };
const HOLD = { rest: [[-25, 84, 6], [25, 84, 6]], work: [[-13, 104, 32], [13, 104, 32]], up: [[-14, 128, 34], [24, 86, 8]], tablet: [[-9, 112, 24], [9, 114, 24]], point: [[-24, 86, 6], [22, 132, 40]], lap: [[-12, 62, 34], [12, 62, 34]], desk: [[-14, 74, 36], [14, 74, 36]], push: [[-17, 98, 38], [17, 98, 38]] };
/** someone at `at` looking towards +z before `turn`; c = colours; kind: 'coat' | 'scrubs' | 'suit' (clean room) | 'plain' */
export function someone(w, at, turn = 0, { hold = 'work', kind = 'coat', c = {}, i = 0, hair, sit = false, look = 0, lean = 4, detail = 1, size = 1 } = {}) {
  const hs = ['short', 'bob', 'bun', 'short', 'long']; hair ??= hs[i % 5]; const hands = HOLD[hold], q = { pose: sit ? 'sit' : 'stand', hands, lean, look, step: 2.1 * detail, fine: 1.9 * detail };
  const skin = c.skin ?? SKIN[(i * 3 + 1) % 4], hc = c.hair ?? HAIR[i % 4];
  w.in(at, turn, size, () => {
    if (kind === 'suit') {
      const p = body({ ...q, hair: 'none' }), hip = sit ? 50 : 92, hd = [0, hip + 74, lean * 1.25 + 2], col = c.suit ?? '#e4eefb';
      const hood = cached(`hood${sit}${lean}${detail}`, () => surface((x, y, z) => { const X = x, Y = y - hd[1], Z = z - hd[2]; let d = smin(ellipsoid(X, Y, Z, 0, 1.6, -0.6, 11.4, 13.6, 12.4), capsule(x, y, z, [0, hip + 48, lean], [0, hip + 62, hd[2] - 1], 14, 9), 5); return Math.max(d, -Math.max(Math.abs(X) - 8, Math.abs(Y - 1.6) - 4.2, 3 - Z)); }, [-20, hip + 32, -22], [20, hip + 92, 30], 1.5 * detail));
      const mask = cached(`mask${sit}${lean}${detail}`, () => surface((x, y, z) => Math.max(ellipsoid(x, y - hd[1], z - hd[2], 0, -5, 2.2, 8.8, 6.6, 10.2), -(z - hd[2] - 2), y - hd[1] + 1.5), [-12, hd[1] - 14, hd[2]], [12, hd[1] + 1, hd[2] + 16], 1.2 * detail));
      w.add(skin, p.skin).add('#2c2036', p.eyes).add(col, p.top, p.legs, hood).add(c.mask ?? '#8ec5ea', mask).add(c.glove ?? '#6fa8e8', p.hands, p.shoes);
    } else {
      const p = body({ ...q, hair, coat: kind === 'coat' });
      w.add(skin, p.skin, p.hands).add('#2c2036', p.eyes).add(hc, p.hair).add(c.top ?? (kind === 'scrubs' ? '#35b3a4' : '#5f8fe0'), p.top).add(c.legs ?? (kind === 'scrubs' ? '#35b3a4' : '#4f5486'), p.legs).add(c.shoes ?? '#3b3158', p.shoes); if (p.coat) w.add('#f6f3fc', p.coat);
      if (kind === 'scrubs' && c.cap) w.add(c.cap, cached(`cap${sit}${lean}${look}`, () => { const o = body({ ...q, hair: 'cap' }); return o.hair; }));
    }
  });
}
const store = new Map(); export const cached = (key, make) => { if (!store.has(key)) store.set(key, make()); return store.get(key); };
/** lying on a bed: head towards −x, blanket over the body; y = top of the mattress */
export function patient(w, { blanket = '#a9c8f2', skin = '#f0c4a0', hair = '#4a3027', gown = '#d8ecf5', open = false, len = 1 } = {}) {
  w.add(skin, egg([-72, 11, 0], [11, 10, 9.6]), egg([-61, 6.5, 0], [6, 4.5, 5])); w.add(hair, cached('lyinghair', () => surface((x, y, z) => Math.max(ellipsoid(x, y, z, -74, 11.5, 0, 12.2, 11, 10.8), x + 72 + (y - 11) * 0.55), [-90, -2, -14], [-58, 26, 14], 1)));
  w.add(gown, egg([-38, 8, 0], [26, 10, 21])); w.add(skin, tube([[-52, 10, 20, 4.6], [-36, 7, 27, 4.2], [-12, 6, 26, 3.4], [-4, 6, 25, 3.6]], 10, 5), tube([[-52, 10, -20, 4.6], [-36, 7, -27, 4.2], [-12, 6, -26, 3.4], [-4, 6, -25, 3.6]], 10, 5));
  if (!open) w.add(blanket, cached('blanket', () => surface((x, y, z) => { let d = smin(ellipsoid(x, y, z, 0, 4, 0, 34, 13, 21), ellipsoid(x, y, z, 52, 3, 0, 44, 10, 18), 14); d = smin(d, ellipsoid(x, y, z, 88, 8, 0, 9, 13, 14), 8); return Math.max(d, -y, -(x + 26)); }, [-34, -2, -30], [104, 26, 30], 1.8)));
  void len;
}

/* ── greenery, vehicles ── */
const leafy = (k) => cached(`leaf${k}`, () => { const r = seeded(31 + k * 7), n = 7, B = Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r(), q = i ? 34 + 14 * r() : 0; return [Math.cos(a) * q, 8 + 26 * r() * (i ? 1 : 0) + (i ? 0 : 26), Math.sin(a) * q, i ? 32 + 14 * r() : 52]; }); return surface((x, y, z) => { let d = 99; for (const b of B) d = smin(d, Math.hypot(x - b[0], y - b[1], z - b[2]) - b[3], 9); return d; }, [-96, -44, -96], [96, 96, 96], 5); });
export const tree = (w, x, z, s = 1, k = 0, y = 0, c = ['#69b98a', '#7cc79a', '#5aa87e', '#8fcf9c'][k % 4]) => w.in([x, y, z], k * 77, s, () => { w.add('#b48a74', rod([0, 0, 0], [0, 120, 0], 9, 6, 10)); w.add(c, place(leafy(k % 4), [0, 150, 0])); });
export const conifer = (w, x, z, s = 1, k = 0, y = 0, c = ['#4f9f86', '#3f8f7c'][k % 2]) => w.in([x, y, z], k * 50, s, () => { w.add('#a57f6c', rod([0, 0, 0], [0, 50, 0], 9, 8, 8)); w.add(c, turned([[62, 36], [58, 44], [30, 110], [40, 108], [36, 116], [16, 172], [24, 170], [20, 178], [2, 236]], [0, 0, 0], [0, 0, 0], 18)); });
export const bush = (w, x, z, s = 1, k = 0, y = 0, c = '#7cc79a') => w.in([x, y, z], k * 40, s, () => w.add(c, place(leafy(k % 4), [0, 34, 0], [0, 0, 0], 0.55)));
export const wheel = (w, x, y, z, r, t, ax = 'z') => { const rot = ax === 'z' ? [90, 0, 0] : [0, 0, 90]; w.add('#3a3352', turned([[r * 0.9, -t / 2], [r, -t / 2 + t * 0.12], [r, t / 2 - t * 0.12], [r * 0.9, t / 2]], [x, y, z], rot, 24)); w.add('#cfc8e0', turned([[r * 0.5, -t / 2 - 0.8], [r * 0.5, t / 2 + 0.8]], [x, y, z], rot, 18)); };
/** car along +x, about 420 long */
export const car = (w, c = '#5f8fe0') => { w.add(c, box(0, 26, 0, 420, 52, 172, 16)); w.add(c, place(prism([[-150, 0], [120, 0], [70, 56], [-104, 56]], 150), [0, 76, 0])); w.add('#3f4a78', place(prism([[-128, 6], [96, 6], [60, 48], [-94, 48]], 153), [0, 76, 0]), place(prism([[112, 6], [122, 6], [80, 48], [70, 48]], 138), [0, 76, 0])); w.glow('#ffe9a8', box(208, 48, 58, 5, 12, 28, 2), box(208, 48, -58, 5, 12, 28, 2)); w.glow('#ff8a8a', box(-208, 48, 58, 5, 12, 28, 2), box(-208, 48, -58, 5, 12, 28, 2)); for (const x of [130, -128]) for (const z of [-78, 78]) wheel(w, x, 34, z, 34, 24); };
/** office block with rows of windows: a × d footprint, n floors */
export const block = (w, a, d, n, { c = '#f6f1fb', win = '#8fc4ea', roof = '#cfc4e6', f = 130, lit = 0, sun = '#ffe3a0' } = {}) => { const h = n * f + 30; w.add(c, box(0, 0, 0, a, h, d, 2)); w.add(roof, box(0, h, 0, a + 14, 12, d + 14, 2)); const r = seeded(9 + n + Math.round(a)); for (let i = 0; i < n; i++) for (const [L, turn, off] of [[a, 0, d / 2], [d, 90, a / 2]]) { const m = Math.max(2, Math.round(L / 95)), g = (L - 40) / m; for (let k = 0; k < m; k++) { const on = r() < lit; w.in([turn ? off : -L / 2 + 20 + g * (k + 0.5), 30 + i * f + 18, turn ? L / 2 - 20 - g * (k + 0.5) : off], turn, 1, () => (on ? w.glow(sun, box(0, 0, 0, g * 0.68, f * 0.58, 4, 0)) : w.add(win, box(0, 0, 0, g * 0.68, f * 0.58, 4, 0)))); } } return h; };
/** box truck along +x (cab in front at +x), 640 long, 240 wide; side = colour of the band */
export function truck(w, { side = '#1fb0b4', cab = '#f7f4fd', fridge = true } = {}) {
  w.add('#565078', box(0, 34, 0, 640, 22, 200, 4)); w.add('#f4f1fb', box(-88, 56, 0, 440, 236, 238, 10)); w.add(side, box(-88, 96, 0, 441.5, 34, 239.5, 3), box(-88, 138, 0, 441.5, 10, 239.5, 3));
  w.add(cab, place(prism([[0, 0], [150, 0], [158, 20], [154, 92], [118, 186], [104, 196], [0, 196]], 222), [150, 48, 0]));
  w.add('#5c86b8', place(prism([[122, 98], [146, 98], [116, 180], [98, 180]], 200), [150, 48, 0]), place(prism([[52, 100], [104, 100], [92, 176], [52, 176]], 225), [150, 48, 0])); w.add('#565078', box(300, 36, 0, 14, 26, 224, 5)); w.glow('#ffd86b', box(304, 66, 84, 6, 16, 26, 3), box(304, 66, -84, 6, 16, 26, 3));
  if (fridge) { w.add('#d9d3ea', box(146, 232, 0, 60, 62, 170, 8)); w.add('#8a83aa', turned([[24, 0], [24, 4]], [177, 262, 0], [0, 0, -90], 20)); }
  for (const x of [220, -150, -235]) for (const z of [-96, 96]) wheel(w, x, 44, z, 44, 40);
}
/** snowflake for refrigerated things, flat in the xy plane, radius r */
export const flake = (r, t = 2) => merge(...[0, 60, 120].map((a) => place(merge(box(0, -r, 0, r * 0.16, r * 2, t, 0), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => place(box(0, 0, 0, r * 0.13, r * 0.42, t, 0), [0, s * r * 0.5, 0], [0, 0, s > 0 ? q * 50 : 180 + q * 50])))), [0, 0, 0], [0, 0, a])));
/** part of a turned shape between two angles (degrees, 0 = +x, 90 = +z), with its inside: a vessel cut open. t = wall thickness */
export function opened(prof, a0, a1, t = 5, seg = 40) {
  const side = (pr, flip) => { const P = [], N = [], I = []; for (let i = 0; i < pr.length - 1; i++) { const [p, q] = [pr[i], pr[i + 1]], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy) || 1, n = [dy / l, -dr / l], o = P.length / 3, f = flip ? -1 : 1; for (let k = 0; k <= seg; k++) { const a = rad(a0 + ((a1 - a0) * k) / seg), c = Math.cos(a), s = Math.sin(a); for (const m of [p, q]) { P.push(m[0] * c, m[1], m[0] * s); N.push(n[0] * c * f, n[1] * f, n[0] * s * f); } } for (let k = 0; k < seg; k++) { const e = o + k * 2; flip ? I.push(e, e + 3, e + 1, e, e + 2, e + 3) : I.push(e, e + 1, e + 3, e, e + 3, e + 2); } } return { P, N, I }; };
  const inner = prof.map(([r, y], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [Math.max(0, r - (dy / l) * t), y + (dr / l) * t]; });
  const edge = (deg, f) => { const a = rad(deg), c = Math.cos(a), s = Math.sin(a), n = [-s * f, 0, c * f], P = [], N = [], I = []; prof.forEach((p, i) => { for (const m of [p, inner[i]]) { P.push(m[0] * c, m[1], m[0] * s); N.push(...n); } }); for (let i = 0; i < prof.length - 1; i++) { const e = i * 2; f > 0 ? I.push(e, e + 1, e + 3, e, e + 3, e + 2, e, e + 3, e + 1, e, e + 2, e + 3) : I.push(e, e + 1, e + 3, e, e + 3, e + 2, e, e + 3, e + 1, e, e + 2, e + 3); } return { P, N, I }; };
  return { wall: side(prof, false), inside: side(inner, true), rim: merge(edge(a0, -1), edge(a1, 1)) };
}
/** round vessel outline with domed ends, for lathe() and opened() */
export const vessel = (r, y, h, d = r * 0.42, n = 7) => { const f = (s, y0) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI * 0.5; return [r * Math.cos(a), y0 + s * d * Math.sin(a)]; }); return [...f(-1, y + d).reverse(), ...f(1, y + d + h)]; };
/** the letter H of a hospital sign, r = half height */
export const H = (r, t = 3) => merge(box(-r * 0.62, -r, 0, r * 0.42, r * 2, t, r * 0.06), box(r * 0.62, -r, 0, r * 0.42, r * 2, t, r * 0.06), box(0, -r * 0.21, 0, r * 1.1, r * 0.42, t, r * 0.04));

/* ── furniture and machines used in several places ── */
export const W = { white: '#f3f0fb', pale: '#e3def1', steel: '#b6aecb', dark: '#5b5480', ink: '#3b3158', screen: '#2c2550', glass: '#bfe0f2', wood: '#d9b48f' };
/** cut a mesh along the lines f(x, y, z) = each level: returns the bands from low to high, with smooth edges */
export function strata(m, f, levels) {
  const out = Array.from({ length: levels.length + 1 }, () => ({ P: [], N: [], I: [] })); const V = m.P.length / 3, F = new Float32Array(V); for (let i = 0; i < V; i++) F[i] = f(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]);
  const vert = (i) => [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2], m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2], F[i]], cut = (poly, lv, up) => { const o = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], ia = up ? a[6] >= lv : a[6] < lv, ib = up ? b[6] >= lv : b[6] < lv; if (ia) o.push(a); if (ia !== ib) { const t = (lv - a[6]) / (b[6] - a[6]); o.push(a.map((v, k) => v + (b[k] - v) * t)); } }); return o; };
  for (let i = 0; i < m.I.length; i += 3) { let poly = [vert(m.I[i]), vert(m.I[i + 1]), vert(m.I[i + 2])]; for (let b = 0; b <= levels.length && poly.length > 2; b++) { const part = b < levels.length ? cut(poly, levels[b], false) : poly; if (b < levels.length) poly = cut(poly, levels[b], true); if (part.length > 2) { const o = out[b], k = o.P.length / 3; for (const v of part) { o.P.push(v[0], v[1], v[2]); o.N.push(v[3], v[4], v[5]); } for (let q = 1; q < part.length - 1; q++) o.I.push(k, k + q, k + q + 1); } } }
  return out;
}
/** soft shadow on the floor under a w × d footprint */
export const shade = (w, x, z, a, b, turn = 0, o = 0.1) => w.in([x, 0.6, z], turn, 1, () => w.glass('#3a1f4d', o, box(a * 0.05, 0, b * 0.05, a * 1.08, 0.4, b * 1.08, 0.2)));
export const screen = (w, x, y, z, a, b, turn = 0, tilt = -8, c = '#4fd0d6', kind = 0) => w.in([x, y, z], [tilt, turn, 0], 1, () => {
  w.add(W.ink, box(0, 0, 0, a, b, 4, 1.5)); w.add(W.screen, box(0, b * 0.07, 2, a * 0.9, b * 0.86, 0.8, 0)); const r = seeded(7 + kind * 13), Z = 2.8;
  if (kind % 3 === 0) w.glow(c, tube(Array.from({ length: 12 }, (_, i) => [a * (-0.4 + (0.8 * i) / 11), b * (0.55 + (i % 4 === 2 ? 0.24 : i % 4 === 3 ? -0.14 : 0)), Z, a * 0.012 + 0.25]), 5, 2)), w.glow('#ffd86b', box(-a * 0.25, b * 0.18, Z - 0.5, a * 0.3, b * 0.09, 0.8, 0));
  else if (kind % 3 === 1) for (let i = 0; i < 6; i++) w.glow(i % 2 ? c : '#ff9db8', box(-a * 0.33 + i * a * 0.13, b * 0.16, Z - 0.5, a * 0.075, b * (0.2 + 0.5 * r()), 0.8, 0));
  else for (let i = 0; i < 5; i++) w.glow(i % 3 ? c : '#ffd86b', box(-a * 0.1 - a * 0.1 * (i % 2), b * (0.78 - i * 0.14), Z - 0.5, a * (0.6 - 0.18 * (i % 2)), b * 0.055, 0.8, 0));
});
/** laboratory bench, back against −z; length a along x */
export const bench = (w, x, z, a, d = 70, turn = 0, c = '#d8d0ea') => w.in([x, 0, z], turn, 1, () => { w.add(W.white, box(0, 86, 0, a, 5, d, 1.5)); w.add(c, box(0, 8, -3, a - 8, 78, d - 14, 1.5)); const n = Math.max(1, Math.round(a / 60)); for (let i = 1; i < n; i++) w.add(W.steel, box(-a / 2 + (a * i) / n, 12, (d - 14) / 2 - 3, 1.6, 70, 1, 0)); w.add(W.dark, box(0, 0, -4, a - 14, 8, d - 24, 0)); });
export const flask = (w, x, y, z, c, s = 1) => { w.glass(W.glass, 0.35, turned([[8 * s, 0], [8.4 * s, 1.5 * s], [2.6 * s, 13 * s], [2.6 * s, 18 * s]], [x, y, z], [0, 0, 0], 16)); w.add(c, turned([[7 * s, 0.8 * s], [7.2 * s, 2 * s], [4.4 * s, 8 * s]], [x, y, z], [0, 0, 0], 16)); };
export const bottle = (w, x, y, z, c, s = 1) => { w.add(c, turned([[5.5 * s, 0], [5.5 * s, 14 * s], [2.4 * s, 19 * s], [2.4 * s, 21 * s]], [x, y, z], [0, 0, 0], 16)); w.add(W.ink, turned([[3 * s, 21 * s], [3 * s, 24 * s]], [x, y, z], [0, 0, 0], 14)); };
export const microscope = (w, x, y, z, turn = 0, s = 1) => w.in([x, y, z], turn, s, () => { w.add(W.white, box(0, 0, 0, 22, 5, 30, 2), box(0, 4, -10, 9, 34, 8, 3), place(box(0, 0, 0, 11, 9, 28, 3), [0, 36, -2], [0, 0, 0])); w.add(W.ink, box(0, 17, 3, 20, 2.4, 18, 1), rod([0, 34, 7], [0, 22, 7], 3.4, 2.2, 12), rod([-3.4, 44, -6], [-3.4, 53, -14], 2.6), rod([3.4, 44, -6], [3.4, 53, -14], 2.6)); w.glow('#ffd86b', turned([[4, 0], [4, 2]], [0, 5, 7], [0, 0, 0], 12)); });
export const stool = (w, x, z, c = '#5f8fe0') => { w.add(c, turned([[17, 48], [18, 50], [18, 54], [16, 56]], [x, 0, z], [0, 0, 0], 20)); w.add(W.steel, rod([x, 6, z], [x, 50, z], 3, 3, 10), turned([[20, 0], [19, 5]], [x, 0, z], [0, 0, 0], 16)); };
/** stainless tank on legs: r, h of the straight wall, y of the lower rim; returns nothing; jacket = ring colour */
export const tank = (w, x, z, r, h, y = 60, c = '#c9c3dc', { ring = '#a49bc0', motor = true, legs = 4 } = {}) => w.in([x, 0, z], 0, 1, () => {
  const d = r * 0.42, dome = (s, y0) => Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * Math.PI * 0.5; return [r * Math.cos(a), y0 + s * d * Math.sin(a)]; }); w.add(c, lathe([...dome(-1, y + d).reverse(), ...dome(1, y + d + h)], 44)); w.add(ring, turned([[r + 1.6, 0], [r + 1.6, h * 0.05 + 3]], [0, y + d + h * 0.96, 0], [0, 0, 0], 44), turned([[r + 1.6, 0], [r + 1.6, h * 0.05 + 3]], [0, y + d + h * 0.2, 0], [0, 0, 0], 44));
  for (let i = 0; i < legs; i++) { const a = (i / legs) * 6.283 + 0.78; w.add(ring, rod([Math.cos(a) * r * 0.86, 0, Math.sin(a) * r * 0.86], [Math.cos(a) * r * 0.86, y + d + 8, Math.sin(a) * r * 0.86], Math.max(3, r * 0.05), undefined, 10)); }
  if (motor) w.add('#5f8fe0', turned([[r * 0.17, 0], [r * 0.17, r * 0.5], [r * 0.12, r * 0.56]], [0, y + 2 * d + h - 3, 0], [0, 0, 0], 18)); w.add(ring, turned([[r * 0.28, 0], [r * 0.28, 4]], [0, y + 2 * d + h - 5, 0], [0, 0, 0], 20));
});
export const pipe = (w, c, pts, r = 6, bend = 1) => { void bend; w.add(c, tube(sharp(pts, r * 2.6).map((p) => [...p, r]), 10, 3)); };
/** rounded corners for a polyline so that a tube through it stays straight between bends */
const sharp = (pts, q) => pts.flatMap((p, i) => { if (!i || i === pts.length - 1) return [p]; const a = pts[i - 1], b = pts[i + 1], to = (s, k) => { const d = s.map((v, j) => v - p[j]), l = Math.hypot(...d) || 1, t = Math.min(k, l * 0.45); return p.map((v, j) => v + (d[j] / l) * t); }; const m0 = to(a, q * 0.3), m1 = to(b, q * 0.3); return [to(a, q * 1.3), to(a, q), m0.map((v, j) => (v + m1[j]) / 2), to(b, q), to(b, q * 1.3)]; }).flatMap((p) => [p]);
