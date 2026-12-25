/**
 * The brain of neuron-synapse with its deep parts: the Allen human brain model (Human Reference Atlas, HuBMAP, CC BY 4.0) gathered into a few
 * parts and moved into the BodyParts3D head by matching bounding boxes (millimetres, y up, z to the front, x to the body's left).
 *   node scripts/illustrations/shapes/synapse-brain.mjs   → research/evidence/anatomy/shapes/synapse-brain.glb
 */
import { NodeIO } from '@gltf-transform/core';
import { skin } from './molkit.mjs';
import { write } from './sculpt.mjs';
import { merge } from './worldkit.mjs';
const D = 'research/evidence/anatomy/', io = new NodeIO();
const read = async (f, re) => { const doc = await io.read(D + f), out = []; for (const n of doc.getRoot().listNodes()) { if (!n.getMesh() || !re.test(n.getName())) continue; const m = n.getWorldMatrix(), det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]); for (const p of n.getMesh().listPrimitives()) { const a = p.getAttribute('POSITION').getArray(), P = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) P[i + k] = m[k] * a[i] + m[4 + k] * a[i + 1] + m[8 + k] * a[i + 2] + m[12 + k]; const I = Uint32Array.from(p.getIndices().getArray()); if (det < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; out.push({ name: n.getName(), P, I }); } } return out; };
const box = (L) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of L) for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } return [lo, hi]; };
/** smooth normals over welded points */
const shade = ({ P, I }) => { const id = new Map(), w = new Uint32Array(P.length / 3); for (let i = 0; i < w.length; i++) { const k = `${P[i * 3].toFixed(2)},${P[i * 3 + 1].toFixed(2)},${P[i * 3 + 2].toFixed(2)}`; w[i] = id.get(k) ?? (id.set(k, id.size), id.size - 1); } const S = new Float64Array(id.size * 3), N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], e = [0, 1, 2].map((k) => P[b + k] - P[a + k]), f = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) S[w[q / 3] * 3 + k] += n[k]; } for (let i = 0; i < w.length; i++) { const o = w[i] * 3, l = Math.hypot(S[o], S[o + 1], S[o + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] = S[o + k] / l; } return { P, N, I }; };
const allen = await read('hra/3d-allen-m-brain.glb', /./), body = await read('body.glb', /^brain$/);
const cortex = /gyrus|gyri|lobule|cuneus|_pole|cortex|operculum|planum|insula|piriform|limen/, not = /hippocamp|nucleus|cortical_nucleus|amygdal/, cort = allen.filter((q) => cortex.test(q.name) && !not.test(q.name));
const [a0, a1] = box(cort), [b0, b1] = box(body.filter((q) => q.name === 'brain')); // the body's brain has the stem in its box: width and length are matched, the height follows, tops together
const s = [0, 1, 2].map((k) => (b1[k] - b0[k]) / (a1[k] - a0[k])); s[1] = (s[0] + s[2]) / 2; const off = [b0[0] - a0[0] * s[0], b1[1] - a1[1] * s[1], b0[2] - a0[2] * s[2]], fit = (q) => ({ I: q.I, P: q.P.map((v, i) => off[i % 3] + v * s[i % 3]) });
const part = (re, no) => merge(allen.filter((q) => re.test(q.name) && !(no && no.test(q.name))).map((q) => shade(fit(q))));
/** a small, coarse part made smooth: points all over its triangles, melted together */
const soft = (re, r = 0.45) => { const A = []; for (const q of allen.filter((o) => re.test(o.name)).map(fit)) for (let t = 0; t < q.I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => q.P.slice(q.I[t + k] * 3, q.I[t + k] * 3 + 3)), n = 5; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) A.push({ p: [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n + ((c[k] - a[k]) * j) / n) }); } return skin(A, 0.5, r); };
const side = (e) => merge(cort.filter((q) => q.name.endsWith(e)).map((q) => shade(fit(q))));
const out = { nigra: soft(/substantia_nigra/), striatum: part(/caudate|putamen|accumbens/, /posteroventral/) /* that node of the model holds a piece of cortex, not putamen */, thalamus: part(/^Allen_thalamus_|pulvinar|mediodorsal|ventral_lateral_nucleus/), hippocampus: part(/(head|body|tail)_of_hippocampus/), stem: part(/pons|medulla|midbrain|colliculus|peduncle_crus|pretectal/), cerebellum: part(/cerebell/, /peduncle|nuclei/), 'cortex-l': side('_L'), 'cortex-r': side('_R') };
await write('synapse-brain', out);
