/**
 * Small sculpting kit for cells, viruses and other things without a scanned model. A shape is a signed distance function
 * d(x, y, z) (negative inside); `surface()` turns it into a mesh, `tube()` sweeps a tube, `write()` saves parts to a GLB
 * that render.mjs and studio.js can photograph. Units are free (a cell of radius 50 is a good size).
 */
import { mkdirSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';

export const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
/** smooth noise, -1…1 */
export const noise = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = fade(x - i), v = fade(y - j), w = fade(z - k);
  const c = (a, b, d) => h3(i + a, j + b, k + d);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
};
export const fbm = (x, y, z, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };
/** smooth union / subtraction, k = blend width */
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const sphere = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const ellipsoid = (x, y, z, cx, cy, cz, a, b, c) => { const k0 = Math.hypot((x - cx) / a, (y - cy) / b, (z - cz) / c), k1 = Math.hypot((x - cx) / (a * a), (y - cy) / (b * b), (z - cz) / (c * c)); return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, b, c); };
/** capsule from a to b, radius ra → rb */
export const capsule = (x, y, z, a, b, ra, rb = ra) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t); };
/** evenly spread directions on a sphere */
export const directions = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });

/** Mesh a distance function inside the box lo…hi with cells of `step` (surface nets, smooth normals from the field). */
export function surface(d, lo, hi, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1), [A, B, C] = n; const V = new Float32Array(A * B * C);
  for (let k = 0, q = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) V[q++] = d(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const P = [], N = [], I = [], id = new Int32Array(A * B * C).fill(-1); const at = (i, j, k) => i + A * (j + B * k);
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => V[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]); let m = 0; for (let c = 0; c < 8; c++) if (v[c] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, e = 0; for (const [a, b] of E) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; e++; }
    const X = lo[0] + (i + x / e) * step, Y = lo[1] + (j + y / e) * step, Z = lo[2] + (k + z / e) * step; id[at(i, j, k)] = P.length / 3; P.push(X, Y, Z);
    const h = step * 0.6, nx = d(X + h, Y, Z) - d(X - h, Y, Z), ny = d(X, Y + h, Z) - d(X, Y - h, Z), nz = d(X, Y, Z + h) - d(X, Y, Z - h), l = Math.hypot(nx, ny, nz) || 1; N.push(nx / l, ny / l, nz / l);
  }
  const quad = (a, b, c, e, f) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; f ? I.push(a, b, c, a, c, e) : I.push(a, c, b, a, e, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  return { P, N, I };
}
/** Tube through points [x, y, z, radius]; Catmull–Rom, parallel transport, closed ends. */
export function tube(pts, seg = 14, sub = 8) {
  const g = (i, k, u) => { const p = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][k]; const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); };
  const R = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < sub; s++) R.push([0, 1, 2, 3].map((k) => g(i, k, s / sub))); R.push(pts.at(-1).slice(0, 4));
  const P = [], N = [], I = []; let U = null;
  R.forEach((r, i) => {
    const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)]; let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T) || 1; T = T.map((x) => x / l);
    U ??= Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const dt = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = U.map((x, k) => x - T[k] * dt); const lu = Math.hypot(...U) || 1; U = U.map((x) => x / lu);
    const W = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]];
    for (let k = 0; k < seg; k++) { const c = Math.cos((k / seg) * 6.283185), s = Math.sin((k / seg) * 6.283185); const n = [0, 1, 2].map((q) => U[q] * c + W[q] * s); N.push(...n); P.push(r[0] + n[0] * Math.max(r[3], 0.01), r[1] + n[1] * Math.max(r[3], 0.01), r[2] + n[2] * Math.max(r[3], 0.01)); }
  });
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + ((k + 1) % seg), c = a + seg, d = b + seg; I.push(a, b, d, a, d, c); }
  for (const [q, f] of [[0, 1], [R.length - 1, 0]]) { const o = P.length / 3; P.push(...R[q].slice(0, 3)); N.push(0, 0, 1); for (let k = 0; k < seg; k++) { const a = q * seg + k, b = q * seg + ((k + 1) % seg); f ? I.push(o, b, a) : I.push(o, a, b); } }
  return { P, N, I };
}
export const join = (...ms) => { const o = { P: [], N: [], I: [] }; for (const m of ms.flat()) { const k = o.P.length / 3; for (const x of m.P) o.P.push(x); for (const x of m.N) o.N.push(x); for (const x of m.I) o.I.push(x + k); } return o; };
/** move, turn (degrees, x then y then z) and scale a mesh */
export const place = (m, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = 1) => {
  const r = [rx, ry, rz].map((a) => (a * Math.PI) / 180), [a, b, c] = r.map(Math.cos), [d, e, f] = r.map(Math.sin);
  const R = [[b * c, d * e * c - a * f, a * e * c + d * f], [b * f, d * e * f + a * c, a * e * f - d * c], [-e, d * b, a * b]]; const P = new Array(m.P.length), N = new Array(m.N.length);
  for (let i = 0; i < m.P.length; i += 3) for (let q = 0; q < 3; q++) { P[i + q] = (R[q][0] * m.P[i] + R[q][1] * m.P[i + 1] + R[q][2] * m.P[i + 2]) * s + [x, y, z][q]; N[i + q] = R[q][0] * m.N[i] + R[q][1] * m.N[i + 1] + R[q][2] * m.N[i + 2]; }
  return { P, N, I: m.I };
};
/** Save { partName: mesh } as research/evidence/anatomy/shapes/<file>.glb; use the parts in views as "<file>/<partName>". */
export async function write(file, parts) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(); const D = 'research/evidence/anatomy/shapes/'; mkdirSync(D, { recursive: true });
  for (const [id, m] of Object.entries(parts)) {
    const acc = (a, t) => doc.createAccessor().setArray(a).setType(t).setBuffer(buf);
    scene.addChild(doc.createNode(id).setExtras({ organ: id }).setMesh(doc.createMesh(id).addPrimitive(doc.createPrimitive().setAttribute('POSITION', acc(new Float32Array(m.P), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(m.N), 'VEC3')).setIndices(acc(new Uint32Array(m.I), 'SCALAR')))));
    console.log(`${file}/${id}`, m.I.length / 3, 'triangles');
  }
  await new NodeIO().write(`${D}${file}.glb`, doc);
}
