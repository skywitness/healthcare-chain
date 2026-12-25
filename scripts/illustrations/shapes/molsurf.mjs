/**
 * Soft 3D surfaces from real atomic coordinates (RCSB PDB, CC0), so molecules can stand inside a sculpted scene with the
 * same light as the cells.   const a = await atoms('9CMP', { chains: 'A' });   const mesh = blob(a, { step: 0.12 });
 * Coordinates come back in nanometres. `load()` reads parts back from a GLB made earlier by write().
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { surface } from './sculpt.mjs';

const DIR = 'research/evidence/pdb/';
function file(id, ext) {
  mkdirSync(DIR, { recursive: true });
  const f = `${DIR}${id}.${ext}`;
  if (!existsSync(f)) execFileSync('curl', ['-sSfL', '-o', f, `https://files.rcsb.org/download/${id}.${ext}`]);
  const b = readFileSync(f);
  return (ext.endsWith('.gz') ? gunzipSync(b) : b).toString('latin1');
}
/** atoms of an entry: { x, y, z (nm), c chain, r residue number, a atom name, e element, m residue name } */
export function atoms(id, { chains, ca = false, het = [], cif = false, biomt = false } = {}) {
  const keep = chains && new Set(Array.isArray(chains) ? chains : [...chains]), out = [], mats = {};
  const want = (a) => !ca || a === 'CA' || a === 'P' || a === "C4'";
  if (!cif) {
    for (const l of file(id, 'pdb').split('\n')) {
      if (l.startsWith('REMARK 350   BIOMT')) (mats[+l.slice(19, 23)] ??= []).push(l.slice(23).trim().split(/\s+/).map(Number));
      if (l.startsWith('ENDMDL')) break;
      const h = l.startsWith('HETATM'); if (!h && !l.startsWith('ATOM')) continue;
      const m = l.slice(17, 20).trim(), c = l[21], a = l.slice(12, 16).trim(), e = l.slice(76, 78).trim() || a[0];
      if (h && het !== true && !het.includes(m)) continue; if (e === 'H' || (keep && !keep.has(c)) || !want(a)) continue;
      out.push({ x: +l.slice(30, 38) / 10, y: +l.slice(38, 46) / 10, z: +l.slice(46, 54) / 10, c, r: +l.slice(22, 26), a, e, m });
    }
  } else {
    const keys = []; const ops = []; let opk = [], inOp = false, K;
    for (const l of file(id, existsSync(`${DIR}${id}.cif`) ? 'cif' : 'cif.gz').split('\n')) {
      if (l.startsWith('_pdbx_struct_oper_list.')) { opk.push(l.trim().split(/\s+/)[0].split('.')[1]); inOp = true; continue; }
      if (inOp) { if (l.startsWith('#')) inOp = false; else { const v = l.trim().split(/\s+/); const t = v.slice(-12).map(Number); if (t.length === 12) ops.push(t); } }
      if (l.startsWith('_atom_site.')) { keys.push(l.trim().split('.')[1]); continue; }
      const h = l.startsWith('HETATM'); if (!h && !l.startsWith('ATOM ')) continue;
      K ??= Object.fromEntries(keys.map((k, i) => [k, i])); const v = l.split(/\s+/); const a = v[K.label_atom_id].replaceAll('"', ''), c = v[K.auth_asym_id], e = v[K.type_symbol], m = v[K.label_comp_id];
      if (h && het !== true && !het.includes(m)) continue; if (e === 'H' || (keep && !keep.has(c)) || !want(a) || v[K.pdbx_PDB_model_num] !== '1') continue;
      out.push({ x: +v[K.Cartn_x] / 10, y: +v[K.Cartn_y] / 10, z: +v[K.Cartn_z] / 10, c, r: +v[K.auth_seq_id], a, e, m });
    }
    out.ops = ops;
  }
  if (biomt) return Object.values(mats).flatMap((M, n) => out.map((p) => ({ ...p, n, x: M[0][0] * p.x + M[0][1] * p.y + M[0][2] * p.z + M[0][3] / 10, y: M[1][0] * p.x + M[1][1] * p.y + M[1][2] * p.z + M[1][3] / 10, z: M[2][0] * p.x + M[2][1] * p.y + M[2][2] * p.z + M[2][3] / 10 })));
  return out;
}
export const centre = (A) => { const s = [0, 0, 0]; for (const p of A) { s[0] += p.x; s[1] += p.y; s[2] += p.z; } return s.map((v) => v / A.length); };
export const move = (A, [x, y, z]) => A.map((p) => ({ ...p, x: p.x - x, y: p.y - y, z: p.z - z }));
/** principal axes: longest along x, then y */
export function axes(A) {
  const c = centre(A); const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const p of A) { const v = [p.x - c[0], p.y - c[1], p.z - c[2]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] += v[i] * v[j]; }
  const pow = (M) => { let v = [0.6, 0.5, 0.62]; for (let k = 0; k < 200; k++) { const w = M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), l = Math.hypot(...w); v = w.map((q) => q / l); } return v; };
  const a = pow(M), la = M.map((r) => r[0] * a[0] + r[1] * a[1] + r[2] * a[2]).reduce((s, v, i) => s + v * a[i], 0); const M2 = M.map((r, i) => r.map((v, j) => v - la * a[i] * a[j])); const b = pow(M2); const d = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return { c, R: [a, b, d] };
}
export const turn = (A, { c, R }) => A.map((p) => { const v = [p.x - c[0], p.y - c[1], p.z - c[2]]; return { ...p, x: R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], y: R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], z: R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2] }; });
/** soft surface around atoms; r = radius per atom in nm, soft = how far neighbours melt together, step = mesh size in nm */
export function blob(A, { step = 0.12, r = 0.19, soft = 1.6, clip } = {}) {
  const R = r * Math.sqrt(1 + 5 / soft), pad = R + step * 2; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of A) ['x', 'y', 'z'].forEach((k, i) => { lo[i] = Math.min(lo[i], p[k] - pad); hi[i] = Math.max(hi[i], p[k] + pad); });
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 2), F = new Float32Array(n[0] * n[1] * n[2]);
  for (const p of A) { const i0 = Math.max(0, Math.floor((p.x - R - lo[0]) / step)), i1 = Math.ceil((p.x + R - lo[0]) / step), j0 = Math.floor((p.y - R - lo[1]) / step), j1 = Math.ceil((p.y + R - lo[1]) / step), k0 = Math.floor((p.z - R - lo[2]) / step), k1 = Math.ceil((p.z + R - lo[2]) / step);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = ((lo[0] + i * step - p.x) ** 2 + (lo[1] + j * step - p.y) ** 2 + (lo[2] + k * step - p.z) ** 2) / (r * r); if (q < 1 + 5 / soft) F[i + n[0] * (j + n[1] * k)] += Math.exp(soft * (1 - q)); } }
  const D = (x, y, z) => { const a = (x - lo[0]) / step, b = (y - lo[1]) / step, c = (z - lo[2]) / step; let i = Math.floor(a + 1e-6), j = Math.floor(b + 1e-6), k = Math.floor(c + 1e-6); if (i < 0 || j < 0 || k < 0 || i > n[0] - 2 || j > n[1] - 2 || k > n[2] - 2) return 3; const u = a - i, v = b - j, w = c - k, q = i + n[0] * (j + n[1] * k), s = n[0], t = n[0] * n[1];
    const g = (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) * (1 - w) + (F[q + s] * (1 - u) + F[q + s + 1] * u) * v * (1 - w) + (F[q + t] * (1 - u) + F[q + t + 1] * u) * (1 - v) * w + (F[q + t + s] * (1 - u) + F[q + t + s + 1] * u) * v * w; return -Math.log(Math.max(g, 0.02)) * r * 0.4; };
  const d = clip ? (x, y, z) => Math.max(D(x, y, z), clip(x, y, z)) : D;
  return surface(d, lo, hi.map((v, i) => Math.min(v, lo[i] + (n[i] - 2) * step)), step);
}
/** read meshes back from research/evidence/anatomy/shapes/<name>.glb */
export async function load(name) {
  const doc = await new NodeIO().read(`research/evidence/anatomy/shapes/${name}.glb`); const o = {};
  for (const n of doc.getRoot().listNodes()) { const p = n.getMesh()?.listPrimitives()[0]; if (p) o[n.getName()] = { P: p.getAttribute('POSITION').getArray(), N: p.getAttribute('NORMAL').getArray(), I: p.getIndices().getArray() }; }
  return o;
}
