/**
 * Organs of the glp1-action drawing, in the millimetres of the body model (y up, z to the front, x to the body's left):
 *   glp1-stomach: the real stomach, gullet and duodenum (BodyParts3D) as a wall of three layers, opened lengthwise, with a meal inside
 *   glp1-brain:   one half of the Allen brain (Human Reference Atlas), seen from the midline, with the two places where the signal arrives
 *   node scripts/illustrations/shapes/glp1-organs.mjs [stomach] [brain] [tablet]
 */
import { NodeIO } from '@gltf-transform/core';
import { capsule, ellipsoid, fbm, noise, seeded, smax, smin, surface, tube, write } from './sculpt.mjs';
import { ball, keep } from './tissue-kit.mjs';
import { place } from './sculpt.mjs';
import { skin } from './molkit.mjs';
import { balls, merge } from './worldkit.mjs';
const want = (k) => process.argv.length < 3 || process.argv.includes(k), t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
const D = 'research/evidence/anatomy/', io = new NodeIO();
const read = async (f, re) => { const doc = await io.read(D + f), out = []; for (const n of doc.getRoot().listNodes()) { const name = n.getExtras()?.organ ?? n.getName(); if (!n.getMesh() || !re.test(name)) continue; const m = n.getWorldMatrix(), det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]); for (const p of n.getMesh().listPrimitives()) { const a = p.getAttribute('POSITION').getArray(), P = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) P[i + k] = m[k] * a[i] + m[4 + k] * a[i + 1] + m[8 + k] * a[i + 2] + m[12 + k]; const I = Uint32Array.from(p.getIndices().getArray()); if (det < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; out.push({ name, P, I }); } } return out; };

if (want('stomach')) {
  /* a distance field of the real organs on a grid: walls painted into cells, the outside filled from a corner, then nearest wall point */
  const L = await read('body.glb', /^(stomach|duodenum|esophagus)$/), h = 1.5, lo = [-78, 972, 52], hi = [122, 1236, 210], n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [A, B, C] = n, at = (i, j, k) => i + A * (j + B * k);
  const field = (Q) => {
    const wall = new Uint8Array(A * B * C), pts = [];
    for (const { P, I } of Q) for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]), l = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])), m = Math.ceil(l / (h * 0.45)) || 1; for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const p = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / m + ((c[k] - a[k]) * j) / m), q = p.map((v, k) => Math.round((v - lo[k]) / h)); if (q.some((v, k) => v < 1 || v > n[k] - 2)) continue; pts.push(p); wall[at(...q)] = 1; } }
    const out = new Uint8Array(A * B * C), S = [0]; out[0] = 1; while (S.length) { const q = S.pop(), i = q % A, j = Math.floor(q / A) % B, k = Math.floor(q / A / B); for (const [a, b, c] of [[i - 1, j, k], [i + 1, j, k], [i, j - 1, k], [i, j + 1, k], [i, j, k - 1], [i, j, k + 1]]) if (a >= 0 && b >= 0 && c >= 0 && a < A && b < B && c < C) { const r = at(a, b, c); if (!out[r] && !wall[r]) { out[r] = 1; S.push(r); } } }
    // exact distance by spreading the nearest wall point from cell to cell
    const near = new Int32Array(A * B * C).fill(-1), dist = new Float32Array(A * B * C).fill(1e9); let F = []; pts.forEach((p, t) => { const q = at(...p.map((v, k) => Math.round((v - lo[k]) / h))), i = q % A, j = Math.floor(q / A) % B, k = Math.floor(q / A / B), d = Math.hypot(lo[0] + i * h - p[0], lo[1] + j * h - p[1], lo[2] + k * h - p[2]); if (d < dist[q]) { if (near[q] < 0) F.push(q); dist[q] = d; near[q] = t; } });
    for (let s = 0; s < 60 && F.length; s++) { const G = []; for (const q of F) { const i = q % A, j = Math.floor(q / A) % B, k = Math.floor(q / A / B), p = pts[near[q]]; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + b, z = k + c; if (x < 0 || y < 0 || z < 0 || x >= A || y >= B || z >= C) continue; const r = at(x, y, z), d = Math.hypot(lo[0] + x * h - p[0], lo[1] + y * h - p[1], lo[2] + z * h - p[2]); if (d < dist[r] - 1e-4) { dist[r] = d; near[r] = near[q]; G.push(r); } } } F = G; }
    for (let q = 0; q < dist.length; q++) if (!out[q]) dist[q] = wall[q] ? -0.2 : -dist[q]; return dist;
  };
  const G = Object.fromEntries(['stomach', 'duodenum', 'esophagus'].map((k) => [k, field(L.filter((q) => q.name === k))])); log('fields');
  const sample = (F) => (x, y, z) => { const a = Math.max(0, Math.min(A - 1.001, (x - lo[0]) / h)), b = Math.max(0, Math.min(B - 1.001, (y - lo[1]) / h)), c = Math.max(0, Math.min(C - 1.001, (z - lo[2]) / h)), i = Math.floor(a), j = Math.floor(b), k = Math.floor(c), u = a - i, v = b - j, w = c - k, q = at(i, j, k), s = A, t = A * B; return ((F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + s] * (1 - u) + F[q + s + 1] * u) * v) * (1 - w) + ((F[q + t] * (1 - u) + F[q + t + 1] * u) * (1 - v) + (F[q + t + s] * (1 - u) + F[q + t + s + 1] * u) * v) * w; };
  for (const [k, F] of Object.entries(G)) { let c = 0, m = 0; for (const v of F) { if (v < 0) c++; m = Math.min(m, v); } console.log(k, 'inside', ((c * h ** 3) / 1000).toFixed(0), 'ml, deepest', m.toFixed(1)); }
  const U = new Float32Array(A * B * C); for (let q = 0; q < U.length; q++) U[q] = smin(G.stomach[q], G.duodenum[q], 6);
  // the opening follows the middle of the organs: depth of the middle of the inside, smoothed
  let M = new Float32Array(A * B), W = new Float32Array(A * B); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { let a = -1, b = -1; for (let k = 0; k < C; k++) if (U[at(i, j, k)] < -1) { if (a < 0) a = k; b = k; } if (a >= 0) { W[i + A * j] = Math.min(b - a + 1, 12); M[i + A * j] = (lo[2] + ((a + b) / 2) * h) * W[i + A * j]; } }
  for (let s = 0; s < 40; s++) { const m = new Float32Array(A * B), w = new Float32Array(A * B); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { let a = 0, b = 0, c = 0; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + x, q = j + y; if (p < 0 || q < 0 || p >= A || q >= B) continue; a += M[p + A * q]; b += W[p + A * q]; c++; } m[i + A * j] = a / c; w[i + A * j] = b / c; } M = m; W = w; }
  const mid = (x, y) => { const a = Math.max(0, Math.min(A - 1.001, (x - lo[0]) / h)), b = Math.max(0, Math.min(B - 1.001, (y - lo[1]) / h)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, g = (p, q) => { const o = p + A * q; return W[o] > 1e-6 ? M[o] / W[o] : 130; }; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const d = sample(U), only = (k) => sample(G[k]); const dS = only('stomach'), dD = only('duodenum');
  const cut = (x, y, z) => z - mid(x, y) - 3;
  /** folds of the stomach lining run from the gullet to the outlet; the duodenum has ring folds; the outlet is a thick ring of muscle */
  const PY = [-24, 1068, 128]; // set after looking at the meshes
  const folds = (x, y, z) => { const s = dS(x, y, z), du = dD(x, y, z), inS = Math.max(0, Math.min(1, (du - s) / 10 + 0.5)), t = x * 0.62 + y * 0.42, w = z * 0.55 + (y - x) * 0.18 + 3 * noise(x * 0.05, y * 0.05, z * 0.05); const r = Math.abs(Math.sin(w * 0.42 + 0.8 * noise(t * 0.06, w * 0.05, 2))); const ring = 0.5 + 0.5 * Math.sin((y + 0.5 * x) * 1.35); return inS * (4.6 * Math.pow(1 - r, 1.4) + 0.8 * noise(x * 0.25, y * 0.25, z * 0.25)) + (1 - inS) * 2.4 * ring; };
  const gate = (x, y, z) => 7 * Math.exp(-(((x - PY[0]) ** 2 + (y - PY[1]) ** 2 + (z - PY[2]) ** 2) / 90));
  const T = { muscle: 3.4, sub: 4.6, lin: 6.2 };
  const thick = (x, y, z) => (dD(x, y, z) < dS(x, y, z) ? 0.62 : 1);
  const shell = (a, b, st, far) => surface((x, y, z) => { const v = d(x, y, z); if (v > 4 || v < -16) return Math.max(1, Math.abs(v) - 6); const k = thick(x, y, z), g = gate(x, y, z); return smax(smax(v + a * k, -(v + b * k + (b > 5 ? folds(x, y, z) * k : 0) + g), 0.3), cut(x, y, z), 0.6); }, [-76, 976, 56], [118, far ?? 1214, 206], st);
  const O = {}; O.muscle = shell(0, T.muscle, 1.15); log('muscle'); O.sub = shell(T.muscle, T.sub, 1); log('sub'); O.lining = shell(T.sub, T.lin, 1); log('lining');
  /* the meal: a soup with a wavy surface, cut a little deeper than the wall, and pieces in it */
  const inside = (x, y, z) => { const k = thick(x, y, z); return d(x, y, z) + (T.lin + 0.4) * k + folds(x, y, z) * k + gate(x, y, z); }, level = (x) => 1121 + 0.03 * x;
  const meal = (x, y, z) => smax(smax(inside(x, y, z), y - level(x) - 1.1 * noise(x * 0.12, 1, z * 0.12), 1.5), cut(x, y, z) + 3.2 + 0.7 * noise(x * 0.22, y * 0.22, 5), 0.8), stomachOnly = (x, y, z) => (dS(x, y, z) < 0 ? 0 : 6);
  O.meal = surface((x, y, z) => { if (dS(x, y, z) > 1) return 3; return meal(x, y, z); }, [-40, 1030, 74], [110, 1130, 200], 1); log('meal');
  const r = seeded(77), P = { rice: [], green: [], carrot: [], bean: [] }, spots = [];
  for (const [kind, R, many] of [['green', 3.4, 34], ['carrot', 2.9, 26], ['bean', 2.8, 22], ['rice', 1.5, 330]]) for (let t = 0, n = 0; t < 30000 && n < many; t++) { const x = -26 + 128 * r(), y = 1040 + 86 * r(), top = r() < 0.25, z = mid(x, y) - 0.6 - 2.2 * r(); if (inside(x, y, z - 1) > -R * 0.9 || y > level(x) + (top ? 1.2 : -0.6) || spots.some((q) => Math.hypot(q[0] - x, q[1] - y) < (q[2] + R) * 0.98)) continue; spots.push([x, y, R]); n++; const o = [x, y, z], a = [360 * r(), 360 * r(), 360 * r()];
    P[kind].push(kind === 'rice' ? place(ball((u, v, w) => [u * 1.15, v * 2.9, w * 1.1], 2), o, a) : kind === 'green' ? place(ball((u, v, w) => { const s = 1 + 0.3 * noise(u * 2.2 + t, v * 2.2, w * 2.2); return [u * 4.2 * s, v * 3.1 * s, w * 0.7 + 1.1 * noise(u * 1.8, v * 1.8, t)]; }, 3), o, [50 * r() - 25, 50 * r() - 25, a[2]]) : kind === 'carrot' ? place(ball((u, v, w) => { const m = Math.max(Math.abs(u), Math.abs(v), Math.abs(w)) ** 0.72; return [(u / m) * 2.7, (v / m) * 2.7, (w / m) * 2.4]; }, 3), o, a) : place(ball((u, v, w) => [u * 3.1, v * 2.1 - 0.6 * u * u, w * 1.9], 2), o, a)); }
  // what has already gone through: a few drops in the duodenum
  const drops = []; for (let t = 0; t < 4000 && drops.length < 16; t++) { const x = -62 + 40 * r(), y = 1040 + 34 * r(), z = mid(x, y) - 1.5; if (dD(x, y, z) < -5.6 && !drops.some((q) => Math.hypot(q[0] - x, q[1] - y) < 4.4)) drops.push([x, y, z, 1.3 + 1.3 * r()]); }
  O.drops = balls(drops, 2); for (const [k, m] of Object.entries(P)) if (m.length) O[k] = merge(m);
  console.log(Object.fromEntries(Object.entries(P).map(([k, m]) => [k, m.length])), drops.length);
  await write('glp1-stomach', O); log('stomach');
}

if (want('brain')) {
  const box = (Q) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of Q) for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } return [lo, hi]; };
  const shade = ({ P, I }) => { const id = new Map(), w = new Uint32Array(P.length / 3); for (let i = 0; i < w.length; i++) { const k = `${P[i * 3].toFixed(2)},${P[i * 3 + 1].toFixed(2)},${P[i * 3 + 2].toFixed(2)}`; w[i] = id.get(k) ?? (id.set(k, id.size), id.size - 1); } const S = new Float64Array(id.size * 3), N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], e = [0, 1, 2].map((k) => P[b + k] - P[a + k]), f = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) S[w[q / 3] * 3 + k] += n[k]; } for (let i = 0; i < w.length; i++) { const o = w[i] * 3, l = Math.hypot(S[o], S[o + 1], S[o + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] = S[o + k] / l; } return { P, N, I }; };
  const allen = await read('hra/3d-allen-m-brain.glb', /./), body = await read('body.glb', /^brain$/);
  const cortex = /gyrus|gyri|lobule|cuneus|_pole|cortex|operculum|planum|insula|piriform|limen/, not = /hippocamp|nucleus|cortical_nucleus|amygdal/, cort = allen.filter((q) => cortex.test(q.name) && !not.test(q.name));
  const [a0, a1] = box(cort), [b0, b1] = box(body), s = [0, 1, 2].map((k) => (b1[k] - b0[k]) / (a1[k] - a0[k])); s[1] = (s[0] + s[2]) / 2; const off = [b0[0] - a0[0] * s[0], b1[1] - a1[1] * s[1], b0[2] - a0[2] * s[2]], fit = (q) => ({ name: q.name, I: q.I, P: q.P.map((v, i) => off[i % 3] + v * s[i % 3]) });
  const half = allen.filter((q) => q.name.endsWith('_L')).map(fit), part = (re, no) => merge(half.filter((q) => re.test(q.name) && !(no && no.test(q.name))).map(shade));
  const soft = (re, r = 0.9, st = 0.7) => { const Q = []; for (const q of half.filter((o) => re.test(o.name))) for (let t = 0; t < q.I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => q.P.slice(q.I[t + k] * 3, q.I[t + k] * 3 + 3)), n = 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) Q.push({ p: [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n + ((c[k] - a[k]) * j) / n) }); } return skin(Q, st, r); };
  const O = { cortex: part(cortex, not), callosum: part(/corpus_callosum|fornix|anterior_commissure/), white: part(/white_matter_of_forebrain|septal|basal_forebrain/), thalamus: part(/_thalamus_|thalamus_L|pulvinar|habenular|pineal/), hypothalamus: soft(/hypothalamus|_HTH/, 0.75, 0.6), stem: part(/pons|medulla|midbrain|colliculus|peduncle|pretectal|aqueduct|central_canal/, /cerebell/), cerebellum: part(/cerebell/, /peduncle|nuclei/), 'cere-white': part(/white_matter_of_hindbrain|cerebellar_deep|fourth_ventricle/), ventricle: part(/third_ventricle|fourth_ventricle/) };
  const q = half.find((p) => p.name.startsWith('Allen_central_canal_of_medulla')), [c0, c1] = box([q]), v4 = box([half.find((p) => p.name.startsWith('Allen_fourth_ventricle'))]), hy = box(half.filter((p) => /hypothalamus|_HTH/.test(p.name)));
  console.log('central canal', c0, c1, 'fourth ventricle', v4, 'hypothalamus', hy);
  // area postrema and the nucleus beside it: at the back of the medulla, where the fourth ventricle narrows into the central canal
  const o = [(c0[0] + c1[0]) / 2, c1[1] + 1.5, c0[2] - 0.6]; O.postrema = place(ball((x, y, z) => [x * 3, y * 5.2 , z * 2.3], 4), o, [-16, 0, 0]); console.log('area postrema at', o);
  await write('glp1-brain', O); log('brain');
}
if (want('tablet')) { // a plain tablet without any mark
  const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e; await write('glp1-tablet', { tablet: ball((x, y, z) => { const q = Math.hypot(x, z) || 1, e = Math.min(1, q ** 0.35); return [(x / q) * e * 9.4, pow(y, 0.8) * 3.1 + Math.sign(y) * 0.6, (z / q) * e * 5.6]; }, 5) });
}
void [capsule, ellipsoid, fbm, tube, keep];
