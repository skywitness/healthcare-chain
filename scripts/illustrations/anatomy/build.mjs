// BodyParts3D meshes → one GLB with a node per organ (y up, z to the front, x to the body's left, millimetres).
//   node scripts/illustrations/anatomy/build.mjs            research/evidence/anatomy/body.glb (full detail, for pictures)
// Source: BodyParts3D, © The Database Center for Life Science, CC BY 4.0 (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/).
// Female organs, lungs and heart walls: Human Reference Atlas 3D Reference Objects, HuBMAP / Indiana University, CC BY 4.0
// (https://humanatlas.io/3d-reference-library), moved into the same body by matching bounding boxes (`fit`, `via`).
// `model` parts (thyroid, lymph nodes) are our own simplified shapes.
// Unzip isa_BP3D_4.0_obj_99.zip and partof_BP3D_4.0_obj_99.zip into research/evidence/anatomy/bp3d first.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
const D = 'research/evidence/anatomy/';
const def = JSON.parse(readFileSync(new URL('./organs.json', import.meta.url)));
const files = new Map();
const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.obj') && files.set(e.name.slice(0, -4), join(d, e.name)); };
walk(D + 'bp3d');
const byName = new Map(), size = new Map(), label = new Map();
for (const t of ['isa', 'partof'])
  for (const l of readFileSync(`${D}${t}_element_parts.txt`, 'utf8').split('\n').slice(1)) {
    const [f, n, e] = l.trim().split('\t'); if (!e) continue;
    (byName.get(n) ?? byName.set(n, new Set()).get(n)).add(e); size.set(t + f, (size.get(t + f) ?? 0) + 1);
    const cur = label.get(e); (cur ?? label.set(e, []).get(e)).push([t + f, n]);
  }
const nameOf = (e) => label.get(e).map(([k, n]) => [size.get(k), n]).sort((a, b) => a[0] - b[0])[0][1];
const obj = (f) => {
  const P = [], I = []; const at = new Map(), map = [];
  for (const l of readFileSync(f, 'latin1').split('\n')) {
    if (l[0] === 'v' && l[1] === ' ') {
      const [, x, y, z] = l.trim().split(/\s+/).map(Number); const k = `${x},${y},${z}`; let i = at.get(k);
      if (i === undefined) { i = P.length / 3; at.set(k, i); P.push(x, z, -y); } map.push(i);
    } else if (l[0] === 'f') { const q = l.trim().split(/\s+/).slice(1).map((s) => map[parseInt(s) - 1]); for (let i = 2; i < q.length; i++) if (q[0] !== q[i - 1] && q[i - 1] !== q[i] && q[0] !== q[i]) I.push(q[0], q[i - 1], q[i]); }
  }
  return [P, I];
};
const io = new NodeIO(); const hraDocs = new Map(), boxes = {};
const hra = async (f) => hraDocs.get(f) ?? hraDocs.set(f, await io.read(`${D}hra/${f}.glb`)).get(f);
const mul = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const box = (P) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } return [lo, hi]; };
/** triangles of the matching nodes of HuBMAP models, millimetres */
const hraMesh = async (fs, re) => {
  const P = [], I = []; let n = 0;
  for (const f of [fs].flat()) for (const node of (await hra(f)).getRoot().listNodes()) {
    if (!node.getMesh() || !new RegExp(re).test(node.getName())) continue; n++; const m = node.getWorldMatrix();
    for (const pr of node.getMesh().listPrimitives()) { const at = new Map(), map = []; const a = pr.getAttribute('POSITION'), v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const q = mul(m, ...v).map((x) => x * 1000); const k = q.map((x) => x.toFixed(2)).join(); let j = at.get(k); if (j === undefined) { j = P.length / 3; at.set(k, j); P.push(...q); } map.push(j); } for (const x of pr.getIndices().getArray()) I.push(map[x]); }
  }
  return [P, I, n];
};
const refit = (P, [a, b], [c, d]) => { for (let i = 0; i < P.length; i++) { const k = i % 3; P[i] = c[k] + ((P[i] - a[k]) / (b[k] - a[k])) * (d[k] - c[k]); } };
/** a tube of varying radius along points [x, y, z, rx, rz]; rounded ends */
const tube = (pts, P, I, seg = 28) => {
  const rings = []; const N = (pts.length - 1) * 14;
  for (let s = 0; s <= N; s++) { const t = (s / N) * (pts.length - 1), i = Math.min(Math.floor(t), pts.length - 2), u = t - i; const g = (k) => { const p0 = pts[Math.max(i - 1, 0)][k], p1 = pts[i][k], p2 = pts[i + 1][k], p3 = pts[Math.min(i + 2, pts.length - 1)][k]; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3); }; rings.push([g(0), g(1), g(2), Math.max(g(3), 0.05), Math.max(g(4), 0.05)]); }
  const o = P.length / 3;
  rings.forEach((r, i) => { const a = rings[Math.max(i - 1, 0)], b = rings[Math.min(i + 1, N)]; let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T) || 1; T = T.map((x) => x / l); const F = [0, 0, 1]; let U = [T[1] * F[2] - T[2] * F[1], T[2] * F[0] - T[0] * F[2], T[0] * F[1] - T[1] * F[0]]; const lu = Math.hypot(...U) || 1; U = U.map((x) => x / lu); const V = [U[1] * T[2] - U[2] * T[1], U[2] * T[0] - U[0] * T[2], U[0] * T[1] - U[1] * T[0]]; for (let k = 0; k < seg; k++) { const c = Math.cos((k / seg) * 2 * Math.PI) * r[3], q = Math.sin((k / seg) * 2 * Math.PI) * r[4]; P.push(r[0] + U[0] * c + V[0] * q, r[1] + U[1] * c + V[1] * q, r[2] + U[2] * c + V[2] * q); } });
  for (let i = 0; i < N; i++) for (let k = 0; k < seg; k++) { const a = o + i * seg + k, b = o + i * seg + ((k + 1) % seg), c = a + seg, d = b + seg; I.push(a, b, d, a, d, c); }
};
/** split every triangle in four, then relax (Taubin) so that coarse organs get round outlines */
const refine = (P, I, times) => {
  for (let t = 0; t < times; t++) {
    const mid = new Map(), J = []; const m = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let i = mid.get(k); if (i === undefined) { i = P.length / 3; mid.set(k, i); for (let q = 0; q < 3; q++) P.push((P[a * 3 + q] + P[b * 3 + q]) / 2); } return i; };
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = m(a, b), y = m(b, c), z = m(c, a); J.push(a, x, z, x, b, y, z, y, c, x, y, z); }
    I = J;
  }
  const near = Array.from({ length: P.length / 3 }, () => new Set()); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { near[I[i + a]].add(I[i + b]); near[I[i + b]].add(I[i + a]); }
  for (let r = 0; r < 16; r++) { const k = r % 2 ? -0.53 : 0.5, Q = P.slice(); near.forEach((s, i) => { if (!s.size) return; for (let q = 0; q < 3; q++) { let u = 0; for (const j of s) u += Q[j * 3 + q]; P[i * 3 + q] += k * (u / s.size - Q[i * 3 + q]); } }); }
  return I;
};
const MODEL = {
  // follows the canal behind the vertebral bodies, from the brainstem to the first lumbar vertebra
  'spinal-cord': (P, I) => { const S = (byName.get('vertebral column')); const V = []; for (const e of S) if (files.has(e)) V.push(...obj(files.get(e))[0]); const pts = []; for (let y = 1462; y >= 925; y -= 24) { const z = []; for (let i = 0; i < V.length; i += 3) if (Math.abs(V[i]) < 5 && Math.abs(V[i + 1] - y) < 9) z.push(V[i + 2]); z.sort((a, b) => a - b); let g = 0, c = 0; for (let i = 1; i < z.length; i++) if (z[i] - z[i - 1] > g) { g = z[i] - z[i - 1]; c = (z[i] + z[i - 1]) / 2; } if (g > 6) pts.push([0, y, c, 5.5, 4.5]); } const sm = pts.map((p, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)]; return [0, p[1], (a[2] + p[2] + b[2]) / 3, p[3], p[4]]; }); const l = sm.at(-1); tube([...sm, [0, l[1] - 26, l[2], 0.8, 0.8]], P, I, 20); },
  // main limb and chest nerves; the course follows the limb arteries, so it is a guide and not a dissection
  nerves: (P, I) => {
    const A = []; for (const e of byName.get('systemic arterial system')) if (files.has(e)) A.push(...obj(files.get(e))[0]);
    const at = (y, x0, x1) => { let x = 0, z = 0, n = 0; for (let i = 0; i < A.length; i += 3) if (A[i] > x0 && A[i] < x1 && Math.abs(A[i + 1] - y) < 12) { x += A[i]; z += A[i + 2]; n++; } return n > 4 ? [x / n, z / n] : null; };
    const line = (head, ys, x0, x1, r) => { const p = [...head]; for (const y of ys) { const q = at(y, x0(y), x1(y)); if (q) p.push([q[0] + 3, y, q[1] - 5, 0, 0]); } return p.map((q, i) => { const k = r * (1 - (0.72 * i) / p.length); return [q[0], q[1], q[2], k, k]; }); };
    const range = (a, b, s) => { const o = []; for (let y = a; y >= b; y -= s) o.push(y); return o; };
    const cord = [0, 0]; MODEL['spinal-cord'](cord[0] = [], cord[1] = []); const zc = (y) => { let z = 0, n = 0; for (let i = 0; i < cord[0].length; i += 3) if (Math.abs(cord[0][i + 1] - y) < 14) { z += cord[0][i + 2]; n++; } return n ? z / n : 45; };
    const arm = line([[3, 1404, zc(1404)], [48, 1385, zc(1404) + 8], [100, 1348, 62]], range(1300, 800, 36), (y) => 120 + (1300 - y) * 0.12, () => 330, 3.6);
    const leg = line([[4, 960, 48], [34, 905, 40], [62, 850, 52]], range(790, 20, 44), () => 20, () => 160, 5);
    for (const p of [arm, leg]) for (const s of [1, -1]) tube(p.map((q) => [q[0] * s, ...q.slice(1)]), P, I, 12);
    for (let y = 1330; y > 1000; y -= 27) for (const s of [1, -1]) tube([[s * 3, y, zc(y), 1.6, 1.6], [s * 38, y - 2, zc(y) - 10, 1.5, 1.5], [s * 82, y - 12, zc(y) + 14, 1.3, 1.3], [s * 108, y - 26, zc(y) + 52, 0.9, 0.9]], P, I, 10);
  },
  // two lobes beside the windpipe joined by an isthmus, just below the larynx
  thyroid: (P, I) => tube([[-19, 1428, 96, 0.1, 0.1], [-19.5, 1420, 99, 3.6, 5], [-19, 1404, 103, 6.8, 8.2], [-15.5, 1391, 108, 6.6, 7.4], [-7, 1389, 113, 4, 4.5], [0, 1389.5, 114.5, 3.4, 3.6], [7, 1389, 113, 4, 4.5], [15.5, 1391, 108, 6.6, 7.4], [19, 1404, 103, 6.8, 8.2], [19.5, 1420, 99, 3.6, 5], [19, 1428, 96, 0.1, 0.1]], P, I),
  // groups in the neck, armpits, chest, abdomen and groin
  'lymph-nodes': (P, I) => {
    const G = [[46, 1408, 88, 5], [42, 1388, 92, 5], [48, 1430, 80, 4], [36, 1372, 98, 4], [50, 1448, 84, 3.5], [138, 1282, 62, 6], [146, 1264, 66, 5.5], [130, 1262, 74, 5.5], [150, 1296, 54, 5], [126, 1300, 70, 4.5], [22, 1268, 84, 5.5], [30, 1250, 78, 5], [18, 1235, 82, 4.500], [16, 1000, 78, 5], [18, 975, 80, 5], [15, 948, 82, 5], [34, 915, 78, 5], [52, 888, 84, 5], [82, 826, 122, 6.5], [94, 812, 118, 6], [76, 804, 126, 6], [100, 830, 112, 5]];
    for (const [x, y, z, r] of G) for (const s of [1, -1]) tube([[s * x, y - r * 1.35, z, 0.1, 0.1], [s * x, y - r * 0.8, z, r * 0.72, r * 0.72], [s * (x + r * 0.15), y, z, r * 0.95, r * 0.95], [s * x, y + r * 0.8, z, r * 0.72, r * 0.72], [s * x, y + r * 1.35, z, 0.1, 0.1]], P, I, 18);
  },
};
const doc = new Document(); const buf = doc.createBuffer(); const scene = doc.createScene('body');
for (const [id, d] of Object.entries(def)) {
  if (id === '//') continue;
  let P = [], I = [], n = 0, miss = 0;
  if (d.model) { MODEL[d.model](P, I); n = 1; }
  else if (d.hra) {
    [P, I, n] = await hraMesh(d.hra, d.nodes);
    const fit = d.as ? def[d.as] : d;
    if (fit.fit) refit(P, box((await hraMesh(fit.hra, fit.nodes))[0]), fit.fit);
    if (d.via) refit(P, box((await hraMesh(d.via[0], '.'))[0]), boxes[d.via[1]] ?? (() => { throw new Error(`${id}: list ${d.via[1]} first`); })());
    if (d.shift) for (let i = 0; i < P.length; i++) P[i] += d.shift[i % 3];
  } else {
    const els = new Set(d.is.flatMap((c) => { if (!byName.has(c)) console.log(`✗ ${id}: no concept "${c}"`); return [...(byName.get(c) ?? [])]; }));
    const no = d.not && new RegExp(d.not), only = d.only && new RegExp(d.only);
    for (const e of els) { const nm = nameOf(e); if (no?.test(nm) || (only && !only.test(nm))) continue; if (!files.has(e)) { miss++; continue; } const [p, i] = obj(files.get(e)); const o = P.length / 3; for (const x of p) P.push(x); for (const x of i) I.push(x + o); n++; }
  }
  if (d.refine) I = refine(P, I, d.refine);
  if (!n) { console.log(`✗ ${id}: nothing (${miss} without a file)`); continue; }
  const N = new Float32Array(P.length); // area-weighted smooth normals
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  const acc = (arr, type) => doc.createAccessor().setArray(arr).setType(type).setBuffer(buf);
  const prim = doc.createPrimitive().setAttribute('POSITION', acc(new Float32Array(P), 'VEC3')).setAttribute('NORMAL', acc(N, 'VEC3')).setIndices(acc(new Uint32Array(I), 'SCALAR'));
  const [lo, hi] = (boxes[id] = box(P));
  scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)).setExtras({ organ: id }));
  console.log(id.padEnd(17), String(n).padStart(4), 'parts', String(I.length / 3).padStart(7), 'triangles', lo.map(Math.round).join(), '→', hi.map(Math.round).join(), miss ? `(${miss} without a file)` : '');
}
await io.write(D + 'body.glb', doc);
console.log(existsSync(D + 'body.glb') && 'written');
