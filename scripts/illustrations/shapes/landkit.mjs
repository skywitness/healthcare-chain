/**
 * Landscape kit for trial-land.mjs, money-land.mjs and patent-land.mjs: ground with layers, water, trees, houses, people by the
 * thousand, coins, medicines, boats. Photographed with land-shots.mjs (landstudio.js).
 * World: x = drawing x; y = height; z towards the reader. A ground point is seen at drawing y = Y0 + z·sin(el) − height·cos(el).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, noise, place, seeded, tube, write } from './sculpt.mjs';
import { ball, box, circle, lathe, plate, prism, rod, turned } from './solid.mjs';
import { balls, merge } from './worldkit.mjs';
export { ball, balls, box, circle, join, lathe, merge, noise, place, plate, prism, rod, seeded, tube, turned };

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the colour a thing has at night: darker, bluer, a little more saturated */
export const night = (hex, k = 0.36) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), m = (c[0] + c[1] + c[2]) / 3; const o = c.map((v, i) => clamp((m + (v - m) * 1.5) * k + [0.02, 0.022, 0.07][i])); return `#${o.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`; };
const G = (light, o = {}) => ({ light, dark: o.dark ?? night(light, o.k), ...o });
export const MATS = {
  grass: G('#d3ebc2', { light2: '#a8d8a6', dark: '#1b3c40', dark2: '#132b36', tex: 'ground', group: 'land' }), meadow: G('#c0e3ac', { light2: '#93ce97', dark: '#1d4444', dark2: '#15323a', tex: 'ground', group: 'land' }),
  sand: G('#f4e3d3', { light2: '#ead1c0', dark: '#4a4058', dark2: '#3b3450', tex: 'ground', group: 'land' }), rock: G('#ead9da', { light2: '#cdb4c2', dark: '#453a5c', dark2: '#322b49', tex: 'rock', group: 'land' }),
  crop: G('#e4e2a6', { light2: '#b9cf8b', dark: '#3a4a3c', dark2: '#26383a', tex: 'rows', group: 'land' }), paddy: G('#c9e8d8', { light2: '#8fc7b4', dark: '#1c4b52', dark2: '#15363f', tex: 'rows', group: 'land' }),
  road: G('#efe7ef', { light2: '#e2d6e4', dark: '#4b4564', dark2: '#3f3a56', tex: 'ground', group: 'road' }), pave: G('#f3ebf3', { light2: '#dccfe0', dark: '#4c4668', dark2: '#383352', tex: 'tiles', group: 'pave' }), line: G('#ffffff', { dark: '#8f88ac', group: 'road' }),
  water: G('#a8d8f2', { light2: '#6db8e6', dark: '#0e4a74', dark2: '#0a2b4e', tex: 'water', cast: false }), foam: G('#ffffff', { dark: '#b9d9f2', ink: 0.4, cast: false }),
  leaf1: G('#8fcf9f', { dark: '#23635a' }), leaf2: G('#6fbd8e', { dark: '#1c544f' }), leaf3: G('#5aa887', { dark: '#184a4a' }), leaf4: G('#b7d98a', { dark: '#47663f' }), blossom: G('#f2a9c4', { dark: '#8a3f66' }), pine: G('#4f9c84', { dark: '#17464a' }), trunk: G('#a07c6a', { dark: '#4b3a48' }),
  wall: G('#fbf7fc', { dark: '#5b5480' }), wall2: G('#e9def2', { dark: '#4d4672' }), wall3: G('#d9cbe8', { dark: '#4a4270' }), brick: G('#e9a58c', { dark: '#7a4552' }), cream: G('#f9ead2', { dark: '#6f6070' }), stone: G('#efe7e2', { dark: '#6e6780' }), conc: G('#d5cbdc', { dark: '#4c4663' }), dark: G('#4a3d66', { dark: '#241d3a' }), steel: G('#b9adc9', { dark: '#5f587c' }),
  glass: G('#8fc4e6', { dark: '#c9a878', glow: 0.5, ink: 0.6 }), glassoff: G('#a9cfe8', { dark: '#2c3f66', ink: 0.6 }), pane: G('#bfe2f4', { dark: '#4a86b8', look: 'glass', opacity: 0.35 }),
  tileR: G('#e07a5f', { light2: '#c65a48', dark: '#8b3f4a', dark2: '#6b2f42', tex: 'roof' }), tileB: G('#6f8fd6', { light2: '#5474c0', dark: '#334a8a', dark2: '#283a70', tex: 'roof' }), tileV: G('#9a83d6', { light2: '#7f66c2', dark: '#4b3b86', dark2: '#3b2e6c', tex: 'roof' }), tileG: G('#7fc4a8', { light2: '#5fa98e', dark: '#2c6a62', dark2: '#235650', tex: 'roof' }), tileD: G('#2aa3d4', { light2: '#1f8fbf', dark: '#1b5f86', dark2: '#174f72', tex: 'roof' }), slate: G('#8c86a8', { light2: '#756e94', dark: '#3f3a5e', dark2: '#332e4e', tex: 'roof' }),
  gold: G('#ffd257', { light2: '#f0a526', dark: '#ffc53d', dark2: '#d98a1a', tex: 'gold', glow: 0.22 }), goldrim: G('#f7b733', { light2: '#d98f1c', dark: '#d9921f', dark2: '#8f5512', tex: 'gold', glow: 0.07, ink: 0.7 }), lit: G('#ffd257', { dark: '#ffcf55', glow: 0.8 }),
  drug: G('#1f9ccf', { dark: '#1f93c4', glow: 0.05 }), drug2: G('#7ecbea', { dark: '#6fd0f5', glow: 0.10 }), white: G('#ffffff', { dark: '#b9b3d0', glow: 0.03 }), grey: G('#cfc6d8', { dark: '#5c5676' }), grey2: G('#e6dfeb', { dark: '#77708f' }),
  mBlue: G('#3fb0ea', { dark: '#35b4ee', glow: 0.14, ink: 0.3 }), mSky: G('#86cdee', { dark: '#86d6f7', glow: 0.1, ink: 0.3 }), mVio: G('#9a78ee', { dark: '#9b7af0', glow: 0.14, ink: 0.3 }), mTeal: G('#3cc4c4', { dark: '#3bd0cf', glow: 0.12, ink: 0.3 }), mRed: G('#ee7a6b', { dark: '#f58474', glow: 0.1, ink: 0.3 }), mWhite: G('#ffffff', { dark: '#e6e2f4', glow: 0.06, ink: 0.3 }), mGrey: G('#bdb2cb', { dark: '#5f5a7c', ink: 0.3 }), mLit: G('#ffb81f', { dark: '#ffc53d', glow: 0.95, ink: 0.3 }), mLit2: G('#ffe08a', { dark: '#ffe6a0', glow: 0.8, ink: 0.3 }),
  red: G('#e0506a', { dark: '#d44a68' }), teal: G('#1fb0b4', { dark: '#22b8bd' }), violet: G('#8763e0', { dark: '#8a66e6' }), pink: G('#dc3f7d', { dark: '#e04a86' }), green: G('#14a47c', { dark: '#18b387' }), orange: G('#f0912d', { dark: '#ef9434' }), blue: G('#3d86e6', { dark: '#4a92f0' }), wood: G('#d3ae8b', { dark: '#7a6257' }), paper: G('#fffdf8', { dark: '#cfc9dd' }),
  skin1: G('#f3cba8', { dark: '#c79c84', ink: 0.4, group: 'skin' }), skin2: G('#dfa97f', { dark: '#a87a66', ink: 0.4, group: 'skin' }), skin3: G('#a8714c', { dark: '#7d5348', ink: 0.4, group: 'skin' }), hair1: G('#5b4354', { dark: '#17122a', ink: 0.4 }), hair2: G('#a87a5e', { dark: '#4a3440', ink: 0.4 }), hair3: G('#d8d2de', { dark: '#a49dba', ink: 0.4 }), legs1: G('#4d4a78', { dark: '#2b2850', ink: 0.4 }), legs2: G('#7d86ae', { dark: '#444c78', ink: 0.4 }),
  sh1: G('#e07ba3', { dark: '#b04c7c', ink: 0.4 }), sh2: G('#5f8fe0', { dark: '#3f66b4', ink: 0.4 }), sh3: G('#f2c14e', { dark: '#b98e42', ink: 0.4 }), sh4: G('#5cbf9a', { dark: '#3a8c78', ink: 0.4 }), sh5: G('#f6f1fa', { dark: '#a8a2c4', ink: 0.4 }), sh6: G('#b9a5e8', { dark: '#7565b4', ink: 0.4 }), shA: G('#54b6ea', { dark: '#3a9fd8', ink: 0.4 }), shB: G('#e9defa', { dark: '#9c90c8', ink: 0.4 }), coat: G('#ffffff', { dark: '#c9c4de', ink: 0.4 }),
};
/** copies of a mesh: list of [x, y, z, turn in degrees = 0, scale = 1, stretch in y = 1] */
export const stamp = (m, L) => {
  const n = m.P.length, k = m.I.length, v = n / 3, P = new Float32Array(L.length * n), N = new Float32Array(L.length * n), I = new Uint32Array(L.length * k);
  L.forEach(([x, y, z, a = 0, s = 1, q = 1], i) => { const c = Math.cos((a * Math.PI) / 180), d = Math.sin((a * Math.PI) / 180), o = i * n; for (let j = 0; j < n; j += 3) { const px = m.P[j], pz = m.P[j + 2], nx = m.N[j], nz = m.N[j + 2]; P[o + j] = x + (px * c + pz * d) * s; P[o + j + 1] = y + m.P[j + 1] * s * q; P[o + j + 2] = z + (pz * c - px * d) * s; N[o + j] = nx * c + nz * d; N[o + j + 1] = m.N[j + 1]; N[o + j + 2] = nz * c - nx * d; } for (let j = 0; j < k; j++) I[i * k + j] = m.I[j] + i * v; });
  return { P, N, I };
};
/** collects meshes by material; `land(…)` gives it a ground */
export function scene(name, el, Y0 = 337.5) {
  const s = Math.sin((el * Math.PI) / 180), c = Math.cos((el * Math.PI) / 180), B = new Map(), lamps = [], mats = {};
  const S = {
    name, el, s, c, lamps, H: () => 0, names: () => [...B.keys()],
    /** the same scene, but everything added gets a suffix, so a view can hide it: hide: S.off('lit1') */
    tag: (sfx) => ({ ...S, add: (m, ...ms) => S.add(`${m}.${sfx}`, ...ms) }), off: (...sfx) => [...B.keys()].filter((k) => sfx.includes(k.split('.')[1])),
    mat: (id, light, o = {}) => (mats[id] = { ...G(light, o), ...o }, S),
    add: (mat, ...ms) => { const L = ms.flat(9).filter((m) => m?.I?.length); if (L.length) (B.get(mat) ?? B.set(mat, []).get(mat)).push(...L); return S; },
    lamp: (x, y, z, r = 60, colour = '#b48c62') => (lamps.push([x, y, z, r, colour]), S),
    /** the place on the ground that is seen at drawing point dx, dy */
    at: (dx, dy, H = S.H) => { let z = (dy - Y0) / s; for (let i = 0; i < 30; i++) z += ((dy - Y0 + H(dx, z) * c) / s - z) * 0.7; return [dx, H(dx, z), z]; },
    /** drawing point of a world point */
    to: (x, y, z) => [x, Y0 + z * s - y * c],
    async write(views, base = {}) {
      const parts = Object.fromEntries([...B].map(([k, L]) => [k, merge(...L)])), D = 'research/evidence/anatomy/shapes/'; mkdirSync(D, { recursive: true }); const lost = [...B.keys()].filter((k) => !mats[k] && !MATS[k.split('.')[0]]); if (lost.length) throw new Error(`no material ${lost}`);
      const log = console.log; console.log = () => {}; await write(name, parts); console.log = log; console.log(name, Math.round(Object.values(parts).reduce((n, m) => n + m.I.length / 3, 0) / 1000), 'k triangles');
      writeFileSync(`${D}${name}.scene.json`, JSON.stringify({ base: { el, y0: Y0, ...base }, mats: Object.fromEntries([...B.keys()].map((k) => [k, mats[k] ?? MATS[k.split('.')[0]]])), lamps: lamps.map((l) => l.map((v) => (typeof v === 'number' ? +v.toFixed(1) : v))), views }));
    },
    /** ground surface H(x, z) over x0…x1, z0…z1, and layers on it: a layer lies on the ground where f(x, z) > 0 */
    land(H, [x0, x1, z0, z1], gap, layers) {
      S.H = H; const A = Math.round((x1 - x0) / gap), C = Math.round((z1 - z0) / gap), W = A + 1, h = new Float32Array(W * (C + 1)); for (let k = 0; k <= C; k++) for (let i = 0; i <= A; i++) h[k * W + i] = H(x0 + i * gap, z0 + k * gap);
      const mesh = (e) => { const id = new Int32Array(h.length).fill(-1), P = [], N = [], I = []; const y = (i, k) => { i = clamp(i, 0, A); k = clamp(k, 0, C); return h[k * W + i] + (e ? e[k * W + i] : 0); }; const put = (i, k) => { const q = k * W + i; if (id[q] < 0) { id[q] = P.length / 3; P.push(x0 + i * gap, y(i, k), z0 + k * gap); const a = (y(i - 1, k) - y(i + 1, k)) / (2 * gap), b = (y(i, k - 1) - y(i, k + 1)) / (2 * gap), l = Math.hypot(a, 1, b); N.push(a / l, 1 / l, b / l); } return id[q]; };
        for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) { const q = k * W + i; if (e && e[q] < -1.2 && e[q + 1] < -1.2 && e[q + W] < -1.2 && e[q + W + 1] < -1.2) continue; const a = put(i, k), b = put(i + 1, k), c2 = put(i, k + 1), d = put(i + 1, k + 1); I.push(a, c2, b, b, c2, d); } return { P, N, I }; };
      for (const [mat, f, lift = 0.5] of layers) S.add(mat, mesh(f ? Float32Array.from(h, (_, q) => clamp(f(x0 + (q % W) * gap, z0 + Math.floor(q / W) * gap) * 0.35, -2, lift)) : null)); return S;
    },
    /** a strip on the ground along [[x, z], …] */
    strip(mat, pts, width, lift = 0.7) {
      const L = curve(pts, 3), P = [], N = [], I = [], n = 6; L.forEach(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l, w = (b[0] - a[0]) / l; for (let j = 0; j <= n; j++) { const t = (j / n - 0.5) * width, X = x + u * t, Z = z + w * t; P.push(X, S.H(X, Z) + lift, Z); N.push(0, 1, 0); } });
      for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } return S.add(mat, { P, N, I });
    },
  };
  return S;
}
/** even points along a smooth curve through [[x, z], …] */
export const curve = (pts, gap = 4) => { const g = (i, k, u) => { const p = (j) => pts[clamp(j, 0, pts.length - 1)][k], a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); }; const Q = []; for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t < 40; t++) Q.push([g(i, 0, t / 40), g(i, 1, t / 40)]); Q.push(pts.at(-1).slice(0, 2)); const O = [Q[0]]; let l = 0; for (let i = 1; i < Q.length; i++) { l += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (l >= gap) { O.push(Q[i]); l = 0; } } O.push(Q.at(-1)); return O; };
/** distance from a point to a polyline [[x, z], …], and how far along it (0…1) */
export const distTo = (L) => (x, z) => { let d = 1e9, at = 0; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], bx = L[i + 1][0] - ax, bz = L[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)), e = Math.hypot(x - ax - bx * t, z - az - bz * t); if (e < d) { d = e; at = (i + t) / (L.length - 1); } } return [d, at]; };
/** points at least `gap` apart in a region: ok(x, z) → true */
export const spread = (n, [x0, x1, z0, z1], gap, ok, seed = 1) => { const r = seeded(seed * 7919 + 3), O = [], M = new Map(), key = (a, b) => a * 5000 + b; for (let t = 0; t < n * 60 && O.length < n; t++) { const x = mix(x0, x1, r()), z = mix(z0, z1, r()), a = Math.floor(x / gap), b = Math.floor(z / gap); if (!ok(x, z)) continue; let free = true; for (let i = -1; i < 2 && free; i++) for (let j = -1; j < 2 && free; j++) for (const p of M.get(key(a + i, b + j)) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < gap) { free = false; break; } if (!free) continue; const p = [x, z]; O.push(p); (M.get(key(a, b)) ?? M.set(key(a, b), []).get(key(a, b))).push(p); } return O; };

// ───────── trees ─────────
const lump = (L, seed, k = 0.16) => { const m = balls(L, 2); for (let i = 0; i < m.P.length; i += 3) { const [x, y, z] = [m.P[i], m.P[i + 1], m.P[i + 2]], d = k * (noise(x * 0.6 + seed, y * 0.6, z * 0.6) * 1.3 + noise(x * 1.5, y * 1.5 + seed, z * 1.5) * 0.8); m.P[i] += m.N[i] * d * 3; m.P[i + 1] += m.N[i + 1] * d * 3; m.P[i + 2] += m.N[i + 2] * d * 3; const g = [0.55 * noise(x * 1.1, y * 1.1, z * 1.1 + seed), 0.4 * noise(x * 1.1 + 9, y * 1.1, z * 1.1), 0.55 * noise(x * 1.1, y * 1.1 + 5, z * 1.1)]; const n = [0, 1, 2].map((q) => m.N[i + q] + g[q]), l = Math.hypot(...n); for (let q = 0; q < 3; q++) m.N[i + q] = n[q] / l; } return m; };
const TREES = { // about 20 high
  round: { trunk: join(tube([[0, -1, 0, 1.3], [0.2, 5, 0, 0.9], [0, 11, 0, 0.6]], 7, 3)), leaf: lump([[0, 14.5, 0, 5.6], [-4.2, 12, 1, 4], [4.4, 12.4, 0.6, 4.2], [0.6, 11.4, 3.6, 4], [-1.6, 17.6, 0.4, 3.8], [2.4, 17, -1, 3.6]], 3) },
  tall: { trunk: join(tube([[0, -1, 0, 1.2], [0, 8, 0, 0.7]], 7, 2)), leaf: lump([[0, 18, 0, 4.4], [-1.8, 13.4, 1, 4.6], [2, 13.8, 0.4, 4.6], [0, 9.8, 1.4, 4.2], [0.4, 22.4, 0, 3]], 8) },
  pine: { trunk: join(tube([[0, -1, 0, 1], [0, 6, 0, 0.7]], 7, 2)), leaf: join(...[[6.4, 4, 10], [5.2, 9.5, 9], [3.8, 14.5, 9]].map(([r, y, h]) => lathe([[r * 0.2, y + 0.8], [r, y], [r * 0.55, y + h * 0.42], [0.1, y + h]], 14))) },
  bush: { trunk: null, leaf: lump([[0, 1.8, 0, 2.9], [-2.8, 1.2, 0.6, 2.2], [2.8, 1.4, 0.4, 2.4]], 5, 0.12) },
};
/** L: [[x, z, kind, leaf material, scale], …] on the ground of S */
export function trees(S, L, seed = 4) { const r = seeded(seed), M = new Map(); for (const [x, z, kind = 'round', leaf = 'leaf1', k = 1] of L) { const id = `${kind}|${leaf}`; (M.get(id) ?? M.set(id, []).get(id)).push([x, S.H(x, z), z, r() * 360, k * (0.85 + 0.3 * r()), 0.92 + 0.2 * r()]); } for (const [id, P] of M) { const [kind, leaf] = id.split('|'), t = TREES[kind]; S.add(leaf, stamp(t.leaf, P)); if (t.trunk) S.add('trunk', stamp(t.trunk, P)); } }

// ───────── people, about 10 high, facing +z ─────────
const PERSON = (() => { const legs = join(tube([[-1.05, 0.3, 0, 0.62], [-0.95, 4.6, 0, 0.86]], 6, 1), tube([[1.05, 0.3, 0, 0.62], [0.95, 4.6, 0, 0.86]], 6, 1)), top = join(lathe([[0.4, 4], [1.75, 4.1], [1.6, 5.6], [2.05, 7.3], [1.2, 8], [0.5, 8.2]], 9), tube([[-2, 7.3, 0, 0.62], [-2.55, 5.7, 0.2, 0.55], [-2.3, 4.4, 0.9, 0.5]], 5, 2), tube([[2, 7.3, 0, 0.62], [2.55, 5.7, 0.2, 0.55], [2.3, 4.4, 0.9, 0.5]], 5, 2)), skin = balls([[0, 9.5, 0.1, 1.55], [-2.25, 4.1, 1, 0.55], [2.25, 4.1, 1, 0.55]], 1), hair = balls([[0, 9.95, -0.32, 1.6]], 1), bob = balls([[0, 9.95, -0.32, 1.66], [0, 8.9, -0.85, 1.35]], 1), robe = lathe([[1.9, 2.4], [1.85, 5.6], [2.12, 7.3], [1.2, 8], [0.5, 8.15]], 9), skirt = lathe([[2.3, 2.6], [1.5, 5.4], [0.2, 5.6]], 9), kid = 0.72; return { legs, top, skin, hair, bob, robe, skirt, kid }; })();
const SK = ['skin1', 'skin1', 'skin1', 'skin2', 'skin2', 'skin3'], HR = ['hair1', 'hair1', 'hair1', 'hair2', 'hair3'], TOPS = ['sh1', 'sh2', 'sh3', 'sh4', 'sh5', 'sh6'];
/** L: [[x, y, z, turn, { top?, coat?, scale?, skin?, hair? }], …]; everything else varies by itself */
export function people(S, L, seed = 9, sfx = '') { const r = seeded(seed), M = new Map(), put = (mat, part, p) => { const id = `${mat}|${part}`; (M.get(id) ?? M.set(id, []).get(id)).push(p); }; for (const [x, y, z, a = 0, o = {}] of L) { const s = (o.scale ?? 1) * (0.93 + 0.14 * r()), p = [x, y, z, a, s], bob = r() < 0.5; put(o.legs ?? (r() < 0.65 ? 'legs1' : 'legs2'), 'legs', p); if (bob && !o.coat && r() < 0.5) put(o.legs ?? 'legs2', 'skirt', p); put(o.top ?? TOPS[Math.floor(r() * 6)], 'top', p); if (o.coat) put('coat', 'robe', p); put(o.skin ?? SK[Math.floor(r() * 6)], 'skin', p); put(o.hair ?? HR[Math.floor(r() * 5)], bob ? 'bob' : 'hair', p); } for (const [id, P] of M) { const [mat, part] = id.split('|'); S.add(mat + sfx, stamp(PERSON[part], P)); } }

// ───────── houses ─────────
/** put meshes made around the origin at a place */
export const move = (o, at, turn = 0, k = 1) => Object.fromEntries(Object.entries(o).map(([m, L]) => [m, [L].flat(9).filter(Boolean).map((q) => place(q, at, [0, turn, 0], k))]));
export const addAll = (S, o) => { for (const [m, L] of Object.entries(o)) S.add(m, L); return S; };
const r01 = seeded(77);
/** a box building with windows; origin = middle of its base, front = +z. roof: flat | gable | hip | none */
export function building({ w = 40, d = 26, h = 40, wall = 'wall', trim = 'wall3', roof = 'flat', tile = 'tileR', floors = 3, cols = 4, side = Math.max(1, Math.round((cols * d) / w)), lit = 0.7, door = true, base = 0, winH = 0.52, winW = 0.56, rh = d * 0.42, ribbon = false }) {
  const o = { [wall]: [box(0, 0, 0, w, h, d, 0.5)], glass: [], glassoff: [], [trim]: [] }, put = (m) => o[r01() < lit ? 'glass' : 'glassoff'].push(m), fh = (h - base) / floors, T = (m, L) => (o[m] ??= []).push(...L);
  for (let f = 0; f < floors; f++) { const y = base + fh * (f + 0.5) - (fh * winH) / 2; if (ribbon) { put(box(0, y, d / 2, w * 0.88, fh * winH, 0.7, 0.1)); for (const s of [-1, 1]) put(box((s * w) / 2, y, 0, 0.7, fh * winH, d * 0.84, 0.1)); continue; }
    for (let i = 0; i < cols; i++) { const x = ((i + 0.5) / cols - 0.5) * w * 0.94, ww = ((w * 0.94) / cols) * winW; if (!(door && f === 0 && Math.abs(x) < w * 0.12)) put(box(x, y, d / 2, ww, fh * winH, 0.7, 0.1)); } for (let i = 0; i < side; i++) { const z = ((i + 0.5) / side - 0.5) * d * 0.94, ww = ((d * 0.94) / side) * winW; for (const s of [-1, 1]) put(box((s * w) / 2, y, z, 0.7, fh * winH, ww, 0.1)); }
    if (f) T(trim, [box(0, base + fh * f - 0.35, 0, w + 0.9, 0.7, d + 0.9, 0.2)]); }
  if (door) { T('dark', [box(0, 0, d / 2, w * 0.13, fh * 0.66, 0.9, 0.1)]); T(trim, [box(0, fh * 0.7, d / 2 + 1.4, w * 0.24, 0.8, 3.4, 0.2)]); }
  if (roof === 'flat') T(trim, [box(0, h, 0, w + 1.6, 1.5, d + 1.6, 0.3), box(-w * 0.18, h + 1.5, -d * 0.12, w * 0.26, h * 0.06 + 2.4, d * 0.34, 0.3)]), T('steel', [box(w * 0.2, h + 1.5, 0, w * 0.18, 2.2, d * 0.24, 0.3), turned([[1.7, 0], [1.7, 1]], [w * 0.2, h + 3.7, 0], [0, 0, 0], 14)]);
  if (roof === 'gable' || roof === 'hip') { const e = 1.8, q = roof === 'hip' ? w * 0.24 : 0, y = h - 0.2, a = w / 2 + e, b = d / 2 + e; const face = (p, tx) => { const u = p[1].map((v, i) => v - p[0][i]), v = p[2].map((t, i) => t - p[0][i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n); n = n.map((t) => t / l); void tx; return { P: p.flat(), N: p.flatMap(() => n), I: p.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2] }; };
    T(tile, [face([[-a, y, b], [a, y, b], [a - q, y + rh, 0], [-a + q, y + rh, 0]]), face([[a, y, -b], [-a, y, -b], [-a + q, y + rh, 0], [a - q, y + rh, 0]])]); T(roof === 'hip' ? tile : wall, [face([[a - (q ? 0 : e), y, b], [a - (q ? 0 : e), y, -b], [a - q - (q ? 0 : e), y + rh, 0]]), face([[-a + (q ? 0 : e), y, -b], [-a + (q ? 0 : e), y, b], [-a + q + (q ? 0 : e), y + rh, 0]])]); T(trim, [rod([-a + q, y + rh, 0], [a - q, y + rh, 0], 0.7, 0.7, 8), box(0, y - 0.6, b, 2 * a, 1, 0.8, 0.2), box(0, y - 0.6, -b, 2 * a, 1, 0.8, 0.2)]); }
  return o;
}
/** the letter H on a white disc, standing up, middle at y */
export const signH = (y = 0, r = 6, z = 0) => ({ white: [place(prism(circle(r, 32), 1.4), [0, y, z])], pink: [place(prism([[-0.52, -0.6], [-0.22, -0.6], [-0.22, -0.13], [0.22, -0.13], [0.22, -0.6], [0.52, -0.6], [0.52, 0.6], [0.22, 0.6], [0.22, 0.14], [-0.22, 0.14], [-0.22, 0.6], [-0.52, 0.6]].map((p) => p.map((v) => v * r)), 1.2), [0, y, z + 0.9]), place(prism(circle(r * 1.12, 32), 1.2, [circle(r * 0.98, 32)]), [0, y, z + 0.1])] });
/** temple front: steps, columns, pediment, optional dome */
export function hall({ w = 70, d = 40, h = 26, cols = 6, dome = false, wall = 'stone', roof = 'tileB' } = {}) {
  const o = { [wall]: [box(0, 0, 0, w + 10, 2, d + 14, 0.4), box(0, 2, 0, w + 6, 2, d + 10, 0.4), box(0, 4, -2, w - 6, h, d - 8, 0.5), box(0, 4 + h, 0, w + 3, 3.4, d + 3, 0.4), ...Array.from({ length: cols }, (_, i) => turned([[2.3, 0], [2.3, 1.2], [1.75, 1.8], [1.5, h - 2.2], [2.3, h - 1.2], [2.3, h]], [((i + 0.5) / cols - 0.5) * (w - 2), 4, d / 2 - 1], [0, 0, 0], 14))], dark: [box(0, 4, d / 2 - 6.4, w * 0.12, h * 0.62, 1, 0.2)], glass: [-0.36, -0.2, 0.2, 0.36].map((t) => box(t * (w - 6), 11, d / 2 - 6.2, 5, h * 0.42, 0.8, 0.2)) };
  const tri = prism([[-w / 2 - 2, 0], [w / 2 + 2, 0], [0, h * 0.42]], d + 3); if (!dome) o[roof] = [place(tri, [0, 7.4 + h, 0])], o[wall].push(place(prism([[-w / 2 + 3, 1], [w / 2 - 3, 1], [0, h * 0.42 - 2]], 0.8), [0, 7.4 + h, d / 2 + 1.6]));
  if (dome) { const y = h + 7.4; o[wall].push(place(prism([[-w * 0.24, 0], [w * 0.24, 0], [0, h * 0.24]], 6), [0, y, d / 2 - 1]), turned([[w * 0.2, 0], [w * 0.2, 5], [w * 0.17, 5.4], [w * 0.17, 14], [w * 0.185, 14.6], [w * 0.185, 16]], [0, y, -4], [0, 0, 0], 36), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283; return rod([w * 0.18 * Math.cos(a), y + 5.4, -4 + w * 0.18 * Math.sin(a)], [w * 0.18 * Math.cos(a), y + 14, -4 + w * 0.18 * Math.sin(a)], 0.8, 0.8, 8); }), turned([[w * 0.03, 0], [w * 0.03, 5], [0.6, 7], [0.4, 11]], [0, y + 16 + w * 0.17, -4], [0, 0, 0], 14)); o[roof] = [turned(Array.from({ length: 12 }, (_, i) => [w * 0.175 * Math.cos((i / 11) * 1.5), w * 0.19 * Math.sin((i / 11) * 1.5)]), [0, y + 16, -4], [0, 0, 0], 36)]; }
  return o;
}

// ───────── money and medicines ─────────
const COIN = (() => { const R = 1, T = 0.26; return { face: join(turned([[0.82, 0], [0.82, T * 0.9]], [0, 0.01, 0], [0, 0, 0], 20)), rim: lathe([[0.8, 0], [R, 0.02], [R, T - 0.02], [0.8, T]], 24) }; })();
/** a stack of n coins of radius r on the ground point [x, y, z] */
export function coins(S, [x, y, z], n, r = 8, seed = 1, t = 0.26, sfx = '') { const g = seeded(seed * 31 + 5), L = Array.from({ length: Math.round(n) }, (_, i) => [x + (g() - 0.5) * r * 0.09, y + i * r * t, z + (g() - 0.5) * r * 0.09, g() * 360, r, t / 0.26]); S.add(`gold${sfx}`, stamp(COIN.face, L)); S.add(`goldrim${sfx}`, stamp(COIN.rim, L)); return y + n * r * t; }
/** capsule lying along x (or standing), length L; two halves */
export function capsule2(a, b, len = 16, rot = [0, 0, 0], at = [0, 0, 0]) { const r = len * 0.19, k = len / 2 - r, arcP = Array.from({ length: 8 }, (_, i) => [r * Math.cos((i / 7) * 1.5708), k + r * Math.sin((i / 7) * 1.5708)]), up = turned([[r, 0], ...arcP], [0, 0, 0], [0, 0, 0], 22), cap = turned([[r * 1.06, -k * 0.12], [r * 1.06, 0], ...arcP.map(([q, y]) => [q * 1.06, y + 0.03 * r])], [0, 0, 0], [0, 0, 0], 22), lay = (m, z) => place(place(m, [0, 0, 0], [0, 0, z]), at, rot); return { [a]: [lay(cap, 90)], [b]: [lay(up, -90)] }; }
/** small ball-and-stick molecules: atoms [x, y, z, r, kind], ring systems with side groups; flat, about 1 wide */
export const MOLS = (() => { const ring = (cx, cy, n = 6, r = 0.2, a0 = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(a0 + (i / n) * 6.283), cy + r * Math.sin(a0 + (i / n) * 6.283)]), M = (C, X) => ({ C, X }); return [M([...ring(-0.12, 0), [0.27, 0.1]], [[0.42, 0.24, 'r'], [0.4, -0.08, 'w']]), M([...ring(-0.2, -0.05, 6, 0.19), ...ring(0.17, 0.05, 5, 0.17, 0.5)], [[0.42, 0.1, 'v'], [-0.46, -0.1, 'w']]), M([...ring(0.18, 0, 6, 0.19), [-0.12, 0.08], [-0.28, -0.05]], [[-0.44, 0.06, 'r'], [0.44, 0.02, 'v']]), M([...ring(0, 0.18, 6, 0.18), [0, -0.12]], [[0.12, -0.3, 'v'], [-0.14, -0.28, 'w'], [0.3, 0.36, 'r']]), M([...ring(-0.26, 0, 5, 0.17), ...ring(0.22, 0.02, 6, 0.18, 0.5)], [[0, -0.02, 'w'], [0.46, -0.1, 'r']])]; })();
/** L: [[x, y, z, turn, size, tilt], …]; level = roundness of the atoms. main: material of the carbon atoms */
export function molecules(S, L, { level = 0, main = ['mBlue', 'mSky'], side = { r: 'mRed', v: 'mVio', w: 'mWhite' }, seed = 3, r = 0.125, bonds = false } = {}) { const g = seeded(seed), B = new Map(); const put = (m, b) => (B.get(m) ?? B.set(m, []).get(m)).push(b), K = []; for (const [x, y, z, a = 0, k = 4, tilt = 0] of L) { const m = MOLS[Math.floor(g() * MOLS.length)], c = Math.cos(a), s = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt), P = ([u, v]) => [x + (u * c - v * s * ct) * k, y + v * st * k, z + (u * s + v * c * ct) * k], col = main[Math.floor(g() * main.length)]; for (const q of m.C) put(col, [...P(q), k * r]); for (const q of m.X) put(side[q[2]], [...P(q), k * r * 0.86]); if (bonds) { const A = [...m.C, ...m.X]; A.forEach((p, i) => A.slice(i + 1).forEach((q) => { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.29) K.push(rod(P(p), P(q), k * 0.042, k * 0.042, 6)); })); } } for (const [m, b] of B) S.add(m, balls(b, level)); if (K.length) S.add('mGrey', merge(...K)); }

// ───────── things ─────────
export const lampPost = (S, [x, y, z], h = 17, r = 46, on = true) => { S.add('dark', rod([x, y, z], [x, y + h, z], 0.5, 0.35, 8), turned([[1.3, 0], [0.9, 1.6]], [x, y, z], [0, 0, 0], 10)); S.add(on ? 'lit' : 'white', ball([x, y + h + 1.2, z], 1.7, 12)); if (on) S.lamp(x, y + h, z, r); };
export const crate = (w = 7, h = 6, d = 6) => ({ wood: [box(0, 0, 0, w, h, d, 0.4)], drug: [box(0, h * 0.34, 0, w + 0.3, h * 0.28, d + 0.3, 0.2)] });
export const pillBox = (w = 7, h = 4.4, d = 4.4, c = 'drug') => ({ white: [box(0, 0, 0, w, h, d, 0.3)], [c]: [box(-w * 0.3, -0.05, 0, w * 0.34, h + 0.12, d + 0.14, 0.3)] });
export function truck(c = 'drug') { const wheel = (x, z) => place(turned([[1.9, 0], [1.9, 1.2]], [0, 0, 0], [0, 0, 0], 16), [x, 1.9, z], [90, 0, 0]); return { white: [box(-3, 2.4, 0, 17, 9.6, 8, 0.6)], [c]: [box(9.2, 2.4, 0, 6.4, 7, 7.6, 1), box(-3, 5.6, 0, 17.2, 2.4, 8.2, 0.3)], glassoff: [box(11, 5.6, 0, 3, 2.8, 7.8, 0.4)], dark: [box(0, 1.6, 0, 25, 1.2, 6.4, 0.3), ...[[-8, 3.4], [-8, -4.4], [8, 3.4], [8, -4.4]].map(([x, z]) => wheel(x, z))] }; }
/** cargo boat, bow towards +x */
export function boat({ L = 46, W = 16, hull = 'drug', load = 'crate' } = {}) { const deck = (k) => [[-L / 2, -W / 2], [L * 0.2, -W / 2], [L * 0.38, -W * 0.34], [L / 2, 0], [L * 0.38, W * 0.34], [L * 0.2, W / 2], [-L / 2, W / 2]].map(([x, z]) => [x * k, -z * k]); const slab = (k, y, h) => place(prism(deck(k), h), [0, y + h / 2, 0], [-90, 0, 0]); const o = { [hull]: [slab(0.92, -1.5, 4), slab(1, 2.5, 3.6)], white: [slab(1.03, 5.4, 1)], wood: [slab(0.92, 6.2, 0.5)] }; const put = (q) => { for (const [m, l] of Object.entries(q)) (o[m] ??= []).push(...l); }; put(move(building({ w: 9, d: W * 0.66, h: 11, floors: 2, cols: 2, side: 2, door: false, roof: 'none', winH: 0.4 }), [-L * 0.36, 6.4, 0])); o[hull].push(turned([[1.7, 0], [1.7, 5]], [-L * 0.36, 17, 0], [0, 0, 0], 14)); if (load) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (let q = 0; q < (i === 1 ? 2 : 1); q++) put(move(load === 'crate' ? crate(L * 0.13, W * 0.28, W * 0.3) : pillBox(L * 0.14, W * 0.3, W * 0.3, hull), [-L * 0.14 + i * L * 0.16, 6.7 + q * W * 0.29, s * W * 0.2])); return o; }
/** sheets of paper in a pile */
export const papers = (n, w = 12, d = 9, seed = 2) => { const g = seeded(seed); return { paper: Array.from({ length: n }, (_, i) => box((g() - 0.5) * 1.1, i * 1.3, (g() - 0.5) * 1.1, w, 1.1, d, 0.1, (g() - 0.5) * 12)), blue: Array.from({ length: Math.ceil(n / 5) }, (_, i) => box((g() - 0.5) * 0.8, i * 6.5 + 1.2, 0, w + 0.8, 0.9, d + 0.8, 0.1, (g() - 0.5) * 8)) }; };
