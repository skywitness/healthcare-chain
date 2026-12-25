// Left shoulder muscle (three parts of the deltoid) from BodyParts3D (© DBCLS, CC BY 4.0) → shapes/genebody.glb
// Needs the unzipped meshes of anatomy/build.mjs in research/evidence/anatomy/bp3d.
import { readFileSync } from 'node:fs';
import { write } from './sculpt.mjs';
import { merge } from './worldkit.mjs';
const D = 'research/evidence/anatomy/bp3d/isa/isa_BP3D_4.0_obj_99/';
const obj = (f) => {
  const P = [], I = [], at = new Map(), map = []; for (const l of readFileSync(D + f, 'latin1').split('\n')) { const q = l.trim().split(/\s+/); if (q[0] === 'v') { const k = q.slice(1, 4).join(); let i = at.get(k); if (i === undefined) { at.set(k, (i = P.length / 3)); P.push(+q[1], +q[3], -q[2]); } map.push(i); } else if (q[0] === 'f') { const v = q.slice(1).map((s) => map[parseInt(s) - 1]); for (let i = 2; i < v.length; i++) I.push(v[0], v[i - 1], v[i]); } }
  const N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += n[k]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; for (let k = 0; k < 3; k++) N[i + k] /= l; } return { P, N, I };
};
await write('genebody', { deltoid: merge(...['FJ1468M', 'FJ1467M', 'FJ1513M'].map((f) => obj(`${f}.obj`))) });
