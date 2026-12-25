/**
 * A real heart (Human Reference Atlas, HuBMAP, CC BY 4.0) with its coronary arteries laid on the surface: the chamber walls are
 * turned into one distance field, softened, and the arteries, veins and the fat around them follow that surface.
 * Units: millimetres, x = the body's left, y up, z to the front.   node scripts/illustrations/shapes/coronary-heart.mjs
 * → research/evidence/anatomy/shapes/coronary-heart.glb (used by artery-plaque)
 */
import { NodeIO } from '@gltf-transform/core';
import { capsule, fbm, join, noise, smin, surface, tube, write } from './sculpt.mjs';
import { keep as cutAlong, seeded, step01 } from './tissue-kit.mjs';
const keep = (m, ...f) => cutAlong({ ...m, S: [] }, ...f);

const doc = await new NodeIO().read('research/evidence/anatomy/hra/3d-vh-m-heart.glb'), S = 0.9; // grid cell, mm
const LO = [-54, 412, -28], HI = [94, 548, 102], n = [0, 1, 2].map((i) => Math.ceil((HI[i] - LO[i]) / S) + 1), [A, B, C] = n;
const mul = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]].map((v) => v * 1000);
/** triangles of the nodes whose name matches */
const tris = (re) => doc.getRoot().listNodes().filter((q) => q.getMesh() && re.test(q.getName())).flatMap((q) => q.getMesh().listPrimitives().flatMap((p) => { const a = p.getAttribute('POSITION'), I = p.getIndices().getArray(), v = [], V = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); V.push(mul(q.getWorldMatrix(), ...v)); } const T = []; for (let i = 0; i < I.length; i += 3) T.push([V[I[i]], V[I[i + 1]], V[I[i + 2]]]); return T; }));
const at = (i, j, k) => i + A * (j + B * k), STEPS = []; for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (z < 0 || y < 0 || (y === 0 && x < 0)) STEPS.push([x, y, z, Math.hypot(x, y, z) * S]);
/** spread distances over the whole grid (two chamfer sweeps) */
const spread = (G) => { for (const s of [1, -1]) for (let kk = 0; kk < C; kk++) for (let jj = 0; jj < B; jj++) for (let ii = 0; ii < A; ii++) { const i = s > 0 ? ii : A - 1 - ii, j = s > 0 ? jj : B - 1 - jj, k = s > 0 ? kk : C - 1 - kk, o = at(i, j, k); let v = G[o]; for (const [x, y, z, d] of STEPS) { const p = i + s * x, q = j + s * y, r = k + s * z; if (p < 0 || q < 0 || r < 0 || p >= A || q >= B || r >= C) continue; const w = G[at(p, q, r)] + d; if (w < v) v = w; } G[o] = v; } return G; };
/** distance to the walls */
const walls = (T) => { const D = new Float32Array(A * B * C).fill(999); for (const [a, b, c] of T) { const e = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])), m = Math.max(1, Math.ceil(e / (S * 0.6))); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const p = [0, 1, 2].map((q) => (a[q] + ((b[q] - a[q]) * u) / m + ((c[q] - a[q]) * v) / m - LO[q]) / S), g = p.map(Math.round); for (let k = g[2] - 1; k <= g[2] + 1; k++) for (let j = g[1] - 1; j <= g[1] + 1; j++) for (let i = g[0] - 1; i <= g[0] + 1; i++) { if (i < 0 || j < 0 || k < 0 || i >= A || j >= B || k >= C) continue; const d = Math.hypot(i - p[0], j - p[1], k - p[2]) * S, o = at(i, j, k); if (d < D[o]) D[o] = d; } } } return spread(D); };
const read = (R, miss) => (x, y, z) => { const p = [(x - LO[0]) / S, (y - LO[1]) / S, (z - LO[2]) / S]; if (p[0] < 0 || p[1] < 0 || p[2] < 0 || p[0] >= A - 1 || p[1] >= B - 1 || p[2] >= C - 1) return miss; const i = Math.floor(p[0]), j = Math.floor(p[1]), k = Math.floor(p[2]), u = p[0] - i, v = p[1] - j, w = p[2] - k; const g = (a, b, c) => R[at(i + a, j + b, k + c)]; const l = (a, b, t) => a + (b - a) * t; return l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v), l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), w); };
/** the closed body around walls D: gaps narrower than 2c (valve openings, holes between the beams) are bridged; then softened */
function closed(D, c, soft = 3) {
  const out = new Uint8Array(D.length), Q = [0]; out[0] = 1; while (Q.length) { const o = Q.pop(), i = o % A, j = Math.floor(o / A) % B, k = Math.floor(o / A / B); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const p = i + x, q = j + y, r = k + z; if (p < 0 || q < 0 || r < 0 || p >= A || q >= B || r >= C) continue; const w = at(p, q, r); if (!out[w] && D[w] > c) { out[w] = 1; Q.push(w); } } }
  const E = spread(Float32Array.from(out, (v) => (v ? 0 : 999))), F = spread(Float32Array.from(out, (v) => (v ? 999 : 0))); let R = Float32Array.from(out, (v, i) => (v ? c + F[i] : c - E[i]));
  for (let pass = 0; pass < soft; pass++) for (const [st, len] of [[1, A], [A, B], [A * B, C]]) { const W = new Float32Array(R.length); for (let o = 0; o < R.length; o++) { const q = st === 1 ? o % A : st === A ? Math.floor(o / A) % B : Math.floor(o / A / B); W[o] = (R[q > 0 ? o - st : o] + 2 * R[o] + R[q < len - 1 ? o + st : o]) / 4; } R = W; }
  return R;
}
const wV = walls(tris(/ventricle|septum/)), wA = walls(tris(/cardiac_atrium/)), wR = walls(tris(/right_ventricle/)), wL = walls(tris(/left_ventricle|septum/));
export const heart = read(closed(wV.map((v, i) => Math.min(v, wA[i])), 5.5, 4), 14), dV = read(wV, 20), dA = read(wA, 20), dR = read(wR, 20), dL = read(wL, 20);

/* ── tracing: points are read off a picture taken from AZ, EL (1000 px = 140 mm, centred on world point 20, 480, 0) and dropped on the surface ── */
const AZ = 24, EL = 6, rad = Math.PI / 180, dir = [Math.sin(AZ * rad) * Math.cos(EL * rad), Math.sin(EL * rad), Math.cos(AZ * rad) * Math.cos(EL * rad)], right = [Math.cos(AZ * rad), 0, -Math.sin(AZ * rad)], up = [-Math.sin(AZ * rad) * Math.sin(EL * rad), Math.cos(EL * rad), -Math.cos(AZ * rad) * Math.sin(EL * rad)];
const drop = ([px, py], lift = 0) => { const u = (px - 500) * 0.14, v = (500 - py) * 0.14; let t = 130; const q = (t) => [0, 1, 2].map((k) => [20, 480, 0][k] + right[k] * u + up[k] * v + dir[k] * t); for (let i = 0; i < 400; i++) { const p = q(t), d = heart(...p) - lift; if (d < 0.05) return p; t -= Math.max(0.15, Math.min(d, 6) * 0.8); if (t < -60) break; } return null; };
/** a vessel along picture points, radius r0 → r1, lying on the surface */
const lay = (pts, r0, r1, lift = 0.55) => { const fine = []; for (let i = 0; i < pts.length - 1; i++) { const g = (k, u) => { const q = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][k], a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); }; for (let s = 0; s < 8; s++) fine.push([g(0, s / 8), g(1, s / 8)]); } fine.push(pts.at(-1)); const n = fine.length - 1; const L = fine.map((p, i) => { const r = r0 + (r1 - r0) * (i / n), w = drop([p[0] + 2.2 * Math.sin(i * 0.9 + pts[0][0]), p[1]], r * lift); return w && [...w, r]; }).filter(Boolean); for (let k = 0; k < 2; k++) for (let i = 1; i < L.length - 1; i++) for (let q = 0; q < 3; q++) L[i][q] = (L[i - 1][q] + 2 * L[i][q] + L[i + 1][q]) / 4; return L; };
export const LAD = [[522, 330], [494, 368], [476, 440], [471, 520], [460, 600], [452, 680], [459, 760], [478, 840], [498, 905], [512, 950]];
const ART = [
  [LAD, 2.5, 1],
  [[[474, 446], [520, 468], [574, 518], [624, 600], [658, 690], [672, 780]], 1.7, 0.6], [[[574, 518], [622, 524], [672, 562], [712, 630], [734, 700]], 1.2, 0.5], [[[624, 600], [628, 660], [612, 720], [606, 780]], 0.9, 0.4],
  [[[463, 585], [506, 640], [546, 718], [574, 800], [586, 872]], 1.5, 0.5], [[[532, 690], [580, 716], [622, 770], [642, 830]], 0.9, 0.4],
  [[[452, 700], [488, 758], [518, 826], [540, 886]], 1.2, 0.4],
  [[[472, 500], [432, 522], [396, 560], [376, 606]], 1, 0.4], [[[456, 630], [416, 660], [384, 710], [366, 768]], 1, 0.4], [[[462, 780], [424, 800], [392, 842]], 0.8, 0.35], [[[432, 522], [404, 516], [372, 528]], 0.7, 0.3], [[[416, 660], [380, 658], [344, 682]], 0.7, 0.3],
  [[[522, 330], [556, 356], [598, 384], [632, 418], [668, 462]], 2.2, 1.6], [[[632, 418], [684, 486], [722, 566], [742, 650]], 1.4, 0.5],
  [[[262, 292], [226, 318], [188, 372], [140, 440], [94, 510], [58, 584], [38, 656], [40, 726], [72, 786], [122, 836]], 2.4, 1.5],
  [[[206, 340], [244, 372], [290, 402], [330, 446]], 1.1, 0.4], [[[70, 556], [122, 612], [184, 664], [250, 702], [316, 732]], 1.4, 0.5], [[[184, 664], [214, 712], [262, 756], [300, 806]], 0.9, 0.4], [[[44, 738], [104, 776], [186, 830], [276, 878], [366, 918]], 1.5, 0.5], [[[186, 830], [240, 836], [300, 852]], 0.8, 0.35], [[[122, 612], [172, 604], [220, 620]], 0.7, 0.3],
];
const VEIN = [[[[512, 912], [496, 850], [476, 772], [468, 690], [478, 604], [490, 526], [494, 446], [512, 386], [548, 372], [596, 402], [640, 446]], 1, 2.3], [[[640, 880], [606, 826], [592, 744], [566, 664], [520, 606], [486, 560]], 0.6, 1.4], [[[700, 760], [690, 690], [662, 620], [612, 548], [548, 496], [494, 460]], 0.6, 1.3], [[[340, 860], [282, 812], [216, 762], [146, 706], [86, 650], [52, 606]], 0.6, 1.3], [[[330, 640], [270, 640], [200, 600], [130, 560], [84, 536]], 0.5, 1.2]];
/* the great vessels: hollow pipes, cut off at the top */
const chain = (P, dr = 0) => (x, y, z) => { let d = 99; for (let i = 0; i < P.length - 1; i++) d = smin(d, capsule(x, y, z, P[i], P[i + 1], P[i][3] + dr, P[i + 1][3] + dr), 2); return d; };
const PIPES = {
  aorta: { P: [[[5, 500, 26, 12], [-3, 517, 29, 12.6], [-8, 534, 27, 12.8], [-6, 551, 19, 12.4], [3, 563, 8, 12], [14, 565, -5, 11.6], [23, 556, -17, 11.2], [27, 540, -24, 11], [28, 500, -30, 10.6]], [[-5, 560, 16, 6], [-10, 580, 18, 5.8], [-15, 604, 20, 5.6]], [[3, 565, 6, 4.6], [3, 585, 6, 4.3], [5, 606, 6, 4.2]], [[12, 566, -5, 5], [19, 585, -8, 4.7], [28, 606, -10, 4.6]]] },
  pulmonary: { P: [[[18, 500, 44, 12.8], [20, 515, 39, 13], [24, 529, 28, 12.8], [28, 538, 12, 11.6]], [[28, 538, 12, 9.5], [44, 541, 0, 8.6], [60, 538, -8, 8]], [[28, 538, 12, 9.5], [8, 541, 2, 9], [-20, 540, -6, 8.6], [-42, 536, -10, 8]]] },
  cava: { P: [[[-27, 508, 14, 9.6], [-26, 530, 13, 9.4], [-25, 560, 12, 9.2], [-24, 606, 14, 9.2]]] },
};
if (process.argv[1].endsWith('coronary-heart.mjs')) {
  const parts = {}, box = [[-50, 416, -22], [90, 543, 98]];
  // which wall lies nearest: ventricles, atria (auricles)
  const all = surface((x, y, z) => { const h = heart(x, y, z); return Math.abs(h) > 3 ? h : h + 0.3 * fbm((x + y * 0.8) * 0.1, (y - x * 0.8) * 0.42, z * 0.3, 3); }, ...box, 1), atria = (x, y, z) => dA(x, y, z) - dV(x, y, z) + 0.6;
  // the ground the front artery feeds: everything near its course below the blockage, fading outwards
  const path = ART.slice(0, 12).map(([p, a, b]) => lay(p, a, b)), BLOCK = 545, low = (P) => P.filter((q) => (q[1] - 480) * up[1] + (q[0] - 20) * up[0] + q[2] * up[2] < (500 - BLOCK) * 0.14);
  const fed = [low(path[0]), low(path[1]).slice(8), path[4], path[5], path[6], path[8], path[9], path[11]].flat(); const need = (x, y, z) => { let s = 1e9; for (const q of fed) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < s) s = d; } return Math.sqrt(s) + 1.5 * fbm(x * 0.12, y * 0.12, z * 0.12, 3); };
  const wall = keep(all, (_, x, y, z) => -atria(x, y, z)); parts.atria = keep(all, (_, x, y, z) => atria(x, y, z));
  parts['wall-fed'] = keep(wall, (_, x, y, z) => 13.5 - need(x, y, z)); parts['wall-edge'] = keep(wall, (_, x, y, z) => need(x, y, z) - 13.5, (_, x, y, z) => 9.5 - need(x, y, z)); parts['wall-starved'] = keep(wall, (_, x, y, z) => need(x, y, z) - 9.5);
  parts.lad = tube(path[0], 16, 1); parts.arteries = join(...ART.slice(1).map(([p, a, b]) => tube(lay(p, a, b), 12, 1))); parts.veins = join(...VEIN.map(([p, a, b]) => tube(lay(p, a, b, 0.3), 12, 1)));
  // fat fills the grooves
  const course = [...path[0], ...lay(ART[12][0], 2, 2), ...lay(ART[14][0], 2, 2), ...lay(ART[18][0], 1, 1), ...lay(ART[1][0].slice(0, 3), 1, 1)], g = seeded(9), lob = Array.from({ length: 900 }, () => { const c = course[Math.floor(g() * course.length)], a = 15 * (g() - 0.5), b = 15 * (g() - 0.5); return [c[0] + right[0] * a + up[0] * b, c[1] + up[1] * b, c[2] + right[2] * a + up[2] * b]; });
  const cells = new Map(), key = (a, b, c) => `${a},${b},${c}`; for (const p of lob) { const k = key(...p.map((v) => Math.floor(v / 5))); (cells.get(k) ?? cells.set(k, []).get(k)).push(p); } const lobe = (x, y, z) => { const [a, b, c] = [x, y, z].map((v) => Math.floor(v / 5)); let d1 = 9, d2 = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const p of cells.get(key(a + i, b + j, c + k)) ?? []) { const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return Math.min(1, (d2 - d1) / 1.4); };
  const near = (x, y, z) => { let s = 1e9; for (const q of course) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < s) s = d; } return Math.sqrt(s); };
  parts.fat = surface((x, y, z) => { const h = heart(x, y, z); if (Math.abs(h) > 5) return h; const w = 1 - step01(3.5, 9.5, near(x, y, z) + 2.6 * noise(x * 0.16, y * 0.16, z * 0.16)); return h - (w > 0.02 ? 1.5 * w + 0.9 * w * lobe(x, y, z) : 0) + 0.7; }, ...box, 0.8);
  for (const [k, { P }] of Object.entries(PIPES)) { const o = P.map((p) => chain(p)), i = P.map((p) => chain(p, -1.7)), mn = (L, p) => { let d = 99; for (const f of L) d = smin(d, f(...p), 3); return d; }; parts[k] = surface((x, y, z) => { const p = [x, y, z]; let d = Math.max(mn(o, p), -mn(i, p), y - 592, Math.abs(x - 5) - 53, 484 - y); return d; }, [-52, 484, -44], [66, 600, 60], 1); }
  await write('coronary-heart', parts);
}
