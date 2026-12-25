/**
 * Real proteins of a nerve contact, standing in their membrane (used by synapse-gap.mjs and synapse-lens.mjs). Units: 1 = 1 ångström.
 * Coordinates: Orientations of Proteins in Membranes database (OPM), made from RCSB PDB entries: the membrane is the plane y = 0, the outside
 * of the cell is up. `sect()` cuts a protein open and closes the cut, so that a pocket with a medicine in it can be seen.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { keep, sheet } from './tissue-kit.mjs';
import { surface } from './sculpt.mjs';
import { atoms, carry, move, pick, skin, turn } from './molkit.mjs';
export { atoms, carry, move, pick, skin, turn };
const D = 'research/evidence/pdb/';
/** atoms of an OPM entry with the outside of the cell up; `flip` when the file has it the other way */
export function inMembrane(id, flip = false) {
  mkdirSync(D, { recursive: true }); const n = `opm-${id}`; if (!existsSync(`${D}${n}.pdb`)) execFileSync('curl', ['-sf', '-o', `${D}${n}.pdb`, `https://opm-assets.storage.googleapis.com/pdb/${id}.pdb`]);
  return atoms(n).filter((q) => q.r !== 'DUM').map((q) => ({ ...q, p: flip ? [q.p[0], -q.p[2], q.p[1]] : [q.p[0], q.p[2], -q.p[1]] }));
}
export const het = (a, code, chains) => a.filter((q) => q.h && q.r === code && (!chains || chains.includes(q.c)));
/** smooth field round atoms (negative inside), as in molkit's skin() */
export function field(a, step = 1.2, soft = 1) {
  const pad = 9, P = a.map((q) => q.p), lo = [0, 1, 2].map((k) => P.reduce((m, p) => Math.min(m, p[k]), 1e9) - pad), hi = [0, 1, 2].map((k) => P.reduce((m, p) => Math.max(m, p[k]), -1e9) + pad), n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 3), [A, B, C] = n, F = new Float32Array(A * B * C), r = 2.35 * Math.sqrt(soft), k = 1 / (r * r), cut = r * 2.7;
  for (const p of P) { const g = [0, 1, 2].map((q) => (p[q] - lo[q]) / step), w = cut / step; for (let z = Math.max(0, Math.ceil(g[2] - w)); z <= Math.min(C - 1, g[2] + w); z++) for (let y = Math.max(0, Math.ceil(g[1] - w)); y <= Math.min(B - 1, g[1] + w); y++) for (let x = Math.max(0, Math.ceil(g[0] - w)); x <= Math.min(A - 1, g[0] + w); x++) { const q = ((x - g[0]) ** 2 + (y - g[1]) ** 2 + (z - g[2]) ** 2) * step * step; if (q < cut * cut) F[x + A * (y + B * z)] += Math.exp(1 - q * k); } }
  for (let i = 0; i < F.length; i++) F[i] = -Math.log(Math.max(F[i], 1e-4)) * r * 0.5;
  const f = (X, Y, Z) => { const x = (X - lo[0]) / step, y = (Y - lo[1]) / step, z = (Z - lo[2]) / step, i = Math.min(A - 2, Math.max(0, Math.floor(x))), j = Math.min(B - 2, Math.max(0, Math.floor(y))), l = Math.min(C - 2, Math.max(0, Math.floor(z))), u = x - i, v = y - j, w = z - l, o = i + A * (j + B * l), a1 = F[o] * (1 - u) + F[o + 1] * u, a2 = F[o + A] * (1 - u) + F[o + A + 1] * u, b1 = F[o + A * B] * (1 - u) + F[o + A * B + 1] * u, b2 = F[o + A * B + A] * (1 - u) + F[o + A * B + A + 1] * u; return (a1 * (1 - v) + a2 * v) * (1 - w) + (b1 * (1 - v) + b2 * v) * w; };
  return { f, lo, hi };
}
/** a protein cut at z = z0(x, y): { body: what lies behind the cut, face: the closed cut } */
export function sect(a, z0 = () => 0, step = 1.2, soft = 1) {
  const { f, lo, hi } = field(a, step, soft); const body = surface((x, y, z) => Math.max(f(x, y, z), z - z0(x, y)), lo, hi, step);
  const face = keep(sheet((x, y) => [x, y, z0(x, y) + 0.25], (x, y) => [f(x, y, z0(x, y))], [lo[0], hi[0]], [lo[1], hi[1]], step * 0.5), (q) => q(0) + 0.05); return { body, face };
}
