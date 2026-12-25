/**
 * From atoms (or a sculpted shape) to a small GLB for the browser. Shared by the build scripts of the 3D scenes in this folder.
 *
 *   const m = lighten(blob(atoms('4ZQK', { chains: 'B' })), 9000);        // smooth surface, at most 9,000 triangles
 *   paint(m, { solid: A, mark: near(B, 0.45), tint: (p, a) => +(a.c === 'L') });   // baked shade and two masks
 *   await pack('antibody-pd1', { pd1: { mesh: m, balls: balls(A, 1) } });  // → public/models/antibody-pd1.glb (meshopt)
 *
 * Vertex colour as the browser reads it (src/three/kit/clay.ts): r = open sky (1 = nothing nearby, 0 = deep in a groove),
 * g = mark (the spot a step wants to light up), b = tint (0 = first colour, 1 = second colour), a = second mark.
 * `balls` travel in the node's extras: a few spheres that stand for the part when it throws a soft shadow on its neighbours.
 */
import { mkdirSync, statSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { directions } from '../shapes/sculpt.mjs';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;

const xyz = (p) => (Array.isArray(p) ? p : [p.x, p.y, p.z]);
/** nearest point of a set within `reach`: (x, y, z) → [distance, point], or [reach, null] */
export function finder(A, reach = 0.6) {
  const H = new Map(), key = (i, j, k) => (i + 512) * 1048576 + (j + 512) * 1024 + k + 512, c = (v) => Math.floor(v / reach);
  for (const a of A) { const [x, y, z] = xyz(a), k = key(c(x), c(y), c(z)); (H.get(k) ?? H.set(k, []).get(k)).push([x, y, z, a]); }
  return (x, y, z) => { let best = reach, who = null; for (let i = c(x) - 1; i <= c(x) + 1; i++) for (let j = c(y) - 1; j <= c(y) + 1; j++) for (let k = c(z) - 1; k <= c(z) + 1; k++) for (const p of H.get(key(i, j, k)) ?? []) { const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z); if (d < best) { best = d; who = p[3]; } } return [best, who]; };
}
/** mask: 1 where the surface touches the atoms B, fading out between `r` and `r + soft` (nm, measured from the surface) */
export const near = (B, r = 0.3, soft = 0.12) => { const f = finder(B, r + soft); return ([x, y, z]) => Math.max(0, Math.min(1, (r + soft - f(x, y, z)[0]) / soft)); };

/** fewer triangles, same silhouette; keeps the smooth normals */
export function lighten(m, triangles, error = 0.02) {
  const P = new Float32Array(m.P), N = new Float32Array(m.N), I = new Uint32Array(m.I); if (I.length / 3 <= triangles) return { P, N, I };
  const [J] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [0.4, 0.4, 0.4], null, triangles * 3, error, []);
  const M = new Map(), p = [], n = []; const K = J.map((v) => { let k = M.get(v); if (k === undefined) { M.set(v, (k = M.size)); for (let q = 0; q < 3; q++) { p.push(P[v * 3 + q]); n.push(N[v * 3 + q]); } } return k; });
  return { P: new Float32Array(p), N: new Float32Array(n), I: K };
}

const SKY = directions(72);
/** Bake the masks. solid = points that block light (atoms, or the vertices of the mesh itself); reach = how far a neighbour still darkens. */
export function paint(m, { solid, mark = () => 0, mark2 = () => 0, tint = () => 0, reach = 3, cell = 0.16, r = 0.2 } = {}) {
  const S = solid ?? Array.from({ length: m.P.length / 3 }, (_, i) => [...m.P.slice(i * 3, i * 3 + 3)]), who = finder(S, Math.max(0.6, r * 3));
  // voxels that hold matter
  const full = new Set(), key = (x, y, z) => (Math.round(x / cell) + 2048) * 16777216 + (Math.round(y / cell) + 2048) * 4096 + Math.round(z / cell) + 2048, w = Math.ceil(r / cell);
  for (const a of S) { const [x, y, z] = xyz(a); for (let i = -w; i <= w; i++) for (let j = -w; j <= w; j++) for (let k = -w; k <= w; k++) if (Math.hypot(i, j, k) * cell <= r) full.add(key(x + i * cell, y + j * cell, z + k * cell)); }
  m.C = new Uint8Array((m.P.length / 3) * 4); const byte = (v) => Math.round(255 * Math.max(0, Math.min(1, v)));
  for (let i = 0; i < m.P.length; i += 3) {
    const p = [m.P[i], m.P[i + 1], m.P[i + 2]], n = [m.N[i], m.N[i + 1], m.N[i + 2]]; let open = 0, all = 0;
    for (const d of SKY) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < 0.08) continue; all += c; let q = 1; for (let t = r + cell * 1.6; t < reach; t += cell * 1.1) if (full.has(key(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t))) { q = (t / reach) ** 0.7; break; } open += c * q; }
    const a = who(...p)[1]; m.C.set([byte(open / all), byte(mark(p, a)), byte(tint(p, a)), byte(mark2(p, a))], (i / 3) * 4);
  }
  return m;
}
/** the part as a few spheres [x, y, z, r] (k-means), for soft contact shadows */
export function balls(A, k) {
  const P = A.map(xyz), C = [P[0]]; while (C.length < k) C.push(P.reduce((b, p) => { const d = Math.min(...C.map((c) => Math.hypot(...p.map((v, i) => v - c[i])))); return d > b[0] ? [d, p] : b; }, [-1, P[0]])[1]);
  let G; for (let t = 0; t < 30; t++) { G = C.map(() => []); for (const p of P) { let b = 0, bd = 1e9; C.forEach((c, i) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (d < bd) { bd = d; b = i; } }); G[b].push(p); } G.forEach((g, i) => { if (g.length) C[i] = [0, 1, 2].map((q) => g.reduce((s, p) => s + p[q], 0) / g.length); }); }
  return C.map((c, i) => [...c, 1.2 * Math.sqrt(G[i].reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) ** 2, 0) / G[i].length)].map((v) => +v.toFixed(2)));
}
/** { name: { mesh, ...extras } } → public/models/<file>.glb */
export async function pack(file, parts, extras = {}) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene().setExtras(extras); let total = 0;
  for (const [name, { mesh: m, ...rest }] of Object.entries(parts)) {
    const acc = (a, t, norm = false) => doc.createAccessor().setArray(a).setType(t).setNormalized(norm).setBuffer(buf), n = m.I.length / 3; total += n;
    const prim = doc.createPrimitive().setAttribute('POSITION', acc(new Float32Array(m.P), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(m.N), 'VEC3')).setIndices(acc(m.P.length / 3 < 65535 ? new Uint16Array(m.I) : new Uint32Array(m.I), 'SCALAR')); if (m.C) prim.setAttribute('COLOR_0', acc(m.C, 'VEC4', true));
    scene.addChild(doc.createNode(name).setExtras(rest).setMesh(doc.createMesh(name).addPrimitive(prim))); console.log(name.padEnd(12), n, 'triangles');
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 12, quantizeNormal: 8, quantizeColor: 8 }));
  mkdirSync('public/models', { recursive: true }); const f = `public/models/${file}.glb`; await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(f, doc);
  console.log(`${f}: ${Math.round(total)} triangles, ${Math.round(statSync(f).size / 1024)} KB`);
}
