// Shoulder muscle (deltoid) taken out of the BodyParts3D muscles → shapes/genebody.glb. Needs research/evidence/anatomy/body.glb.
import { NodeIO } from '@gltf-transform/core';
import { write } from './sculpt.mjs';
const doc = await new NodeIO().read('research/evidence/anatomy/body.glb'), mesh = doc.getRoot().listNodes().find((n) => (n.getExtras().organ ?? n.getName()) === 'muscles').getMesh().listPrimitives()[0];
const P = mesh.getAttribute('POSITION').getArray(), N = mesh.getAttribute('NORMAL')?.getArray(), I = mesh.getIndices().getArray(), id = new Map(), v = new Int32Array(P.length / 3);
for (let i = 0; i < v.length; i++) { const k = `${P[i * 3].toFixed(1)},${P[i * 3 + 1].toFixed(1)},${P[i * 3 + 2].toFixed(1)}`; let q = id.get(k); if (q === undefined) id.set(k, (q = id.size)); v[i] = q; }
const up = Int32Array.from({ length: id.size }, (_, i) => i), f = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }; for (let i = 0; i < I.length; i += 3) { const a = f(v[I[i]]); up[f(v[I[i + 1]])] = a; up[f(v[I[i + 2]])] = a; }
const box = new Map(); for (let i = 0; i < v.length; i++) { const k = f(v[i]), q = box.get(k) ?? box.set(k, { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }).get(k); for (let j = 0; j < 3; j++) { q.lo[j] = Math.min(q.lo[j], P[i * 3 + j]); q.hi[j] = Math.max(q.hi[j], P[i * 3 + j]); } }
// the three parts of the left deltoid: they end on the outside of the upper arm (x 185–195 mm) between y 1165 and 1335 mm
const want = new Set([...box].filter(([, b]) => b.hi[0] > 185 && b.hi[0] < 196 && b.lo[1] > 1160 && b.lo[1] < 1230 && b.hi[1] < 1335 && b.hi[1] > 1310).map(([k]) => k)); console.log(want.size, 'muscle parts');
const map = new Map(), o = { P: [], N: [], I: [] }; for (let i = 0; i < I.length; i++) { const a = I[i]; if (!want.has(f(v[a]))) continue; if (!map.has(a)) { map.set(a, map.size); o.P.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]); if (N) o.N.push(N[a * 3], N[a * 3 + 1], N[a * 3 + 2]); } o.I.push(map.get(a)); }
await write('genebody', { deltoid: o });
