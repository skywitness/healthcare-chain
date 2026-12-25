/**
 * Real molecules as sculpted parts for central-dogma.mjs and mutation-types.mjs: atoms from RCSB PDB files
 * (research/evidence/pdb) → a smooth clay skin that render.mjs can photograph next to cells and organs. Lengths are nanometres.
 *   atoms('1A3N', { chains: 'AB', het: ['HEM'], ca: true })   → [{ x, y, z, e, c, n, r, a }] (element, chain, residue name, number, atom)
 *   skin(atoms, { h: 0.12, k: 0.08, grow: 0 })                → mesh (h = voxel, k = blur between atoms)
 *   dna(path, 'GATC…', { twist0 })                            → { a, b, base: { A, C, G, T } } atoms of a B-DNA double helix that follows a path
 *   rna(path, 'AUG…')                                         → { back, base }
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, surface } from './sculpt.mjs';

const D = 'research/evidence/pdb/';
const VDW = { C: 0.17, N: 0.155, O: 0.152, S: 0.18, P: 0.18, FE: 0.2, MG: 0.15, ZN: 0.15 };
/** fetch once from RCSB (coordinates are CC0): need('1A3N', '6Y0G.cif') */
export function need(...ids) {
  mkdirSync(D, { recursive: true });
  for (const id of ids) { const [code, ext = 'pdb'] = id.split('.'), f = `${D}${code}.${ext}`; if (!existsSync(f)) writeFileSync(f, gunzipSync(execFileSync('curl', ['-sfL', '-m', '300', `https://files.rcsb.org/download/${code}.${ext}.gz`], { maxBuffer: 1 << 28 }))); }
}
export function atoms(code, { chains, het = [], ca = false, keep } = {}) {
  const out = [], cs = chains && new Set(Array.isArray(chains) ? chains : [...chains]); const isCif = !existsSync(`${D}${code}.pdb`);
  const T = readFileSync(`${D}${code}.${isCif ? 'cif' : 'pdb'}`, 'latin1');
  const add = (q) => { if (cs && !cs.has(q.c) && !het.includes(q.n)) return; if (ca && q.a !== 'CA' && q.a !== 'P') return; if (!keep || keep(q)) out.push(q); };
  let K = null, keys = [], p = 0;
  while (p < T.length) {
    let e = T.indexOf('\n', p); if (e < 0) e = T.length; const s4 = T.slice(p, p + 4);
    if (isCif) {
      if (s4 === '_ato' && T.startsWith('_atom_site.', p)) keys.push(T.slice(p + 11, e).trim());
      else if ((s4 === 'ATOM' || s4 === 'HETA') && keys.length) {
        K ??= Object.fromEntries(keys.map((k, i) => [k, i])); const v = T.slice(p, e).trim().split(/\s+/); const lig = s4 === 'HETA', n = v[K.label_comp_id], el = v[K.type_symbol].toUpperCase();
        if (!(lig && !het.includes(n)) && el !== 'H' && v[K.pdbx_PDB_model_num] === '1') add({ x: +v[K.Cartn_x] / 10, y: +v[K.Cartn_y] / 10, z: +v[K.Cartn_z] / 10, e: el, c: v[K.auth_asym_id], n, r: +v[K.auth_seq_id], a: v[K.label_atom_id].replaceAll('"', ''), lig });
      }
    } else {
      if (s4 === 'ENDM') break;
      if (s4 === 'ATOM' || s4 === 'HETA') { const l = T.slice(p, e), lig = s4 === 'HETA', n = l.slice(17, 20).trim(), el = (l.slice(76, 78).trim() || l[13]).toUpperCase(); if (!(lig && !het.includes(n)) && el !== 'H' && ' A1'.includes(l[16])) add({ x: +l.slice(30, 38) / 10, y: +l.slice(38, 46) / 10, z: +l.slice(46, 54) / 10, e: el, c: l[21], n, r: +l.slice(22, 26), a: l.slice(12, 16).trim(), lig }); }
    }
    p = e + 1;
  }
  return out;
}
/** Distance field of a set of atoms: smooth union with blur k. Returns { d, lo, hi, h }; d is trilinear on the grid. */
export function field(A, { h = 0.12, k = 0.08, grow = 0, r } = {}) {
  const R = A.map((a) => (r ?? a.R ?? VDW[a.e] ?? 0.17) + grow); let mr = 0; for (const v of R) mr = Math.max(mr, v); const pad = mr + 4 * k + 2 * h; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const a of A) { lo[0] = Math.min(lo[0], a.x); lo[1] = Math.min(lo[1], a.y); lo[2] = Math.min(lo[2], a.z); hi[0] = Math.max(hi[0], a.x); hi[1] = Math.max(hi[1], a.y); hi[2] = Math.max(hi[2], a.z); }
  for (let i = 0; i < 3; i++) { lo[i] = Math.floor((lo[i] - pad) / h) * h; hi[i] += pad; }
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 2), V = new Float32Array(nx * ny * nz);
  A.forEach((a, q) => {
    const m = R[q] + 4 * k, X = (a.x - lo[0]) / h, Y = (a.y - lo[1]) / h, Z = (a.z - lo[2]) / h, M = m / h;
    for (let c = Math.max(0, Math.ceil(Z - M)); c <= Math.min(nz - 1, Z + M); c++) for (let b = Math.max(0, Math.ceil(Y - M)); b <= Math.min(ny - 1, Y + M); b++) { const o = nx * (b + ny * c), s = ((b - Y) ** 2 + (c - Z) ** 2) * h * h; if (s > m * m) continue; const w = Math.sqrt(m * m - s) / h; for (let i = Math.max(0, Math.ceil(X - w)); i <= Math.min(nx - 1, X + w); i++) V[o + i] += Math.exp(Math.min(50, (R[q] - Math.sqrt(s + (i - X) ** 2 * h * h)) / k)); }
  });
  const far = 4 * k; for (let i = 0; i < V.length; i++) V[i] = V[i] > 0 ? Math.min(far, -k * Math.log(V[i])) : far;
  const n = nx * ny, d = (x, y, z) => {
    const X = (x - lo[0]) / h, Y = (y - lo[1]) / h, Z = (z - lo[2]) / h, i = Math.floor(X + 1e-6), j = Math.floor(Y + 1e-6), l = Math.floor(Z + 1e-6); if (i < 0 || j < 0 || l < 0 || i >= nx - 1 || j >= ny - 1 || l >= nz - 1) return far;
    const u = X - i, v = Y - j, w = Z - l, o = i + nx * (j + ny * l); const a = V[o] + (V[o + 1] - V[o]) * u, b = V[o + nx] + (V[o + nx + 1] - V[o + nx]) * u, c = V[o + n] + (V[o + n + 1] - V[o + n]) * u, e = V[o + n + nx] + (V[o + n + nx + 1] - V[o + n + nx]) * u; const f = a + (b - a) * v; return f + (c + (e - c) * v - f) * w;
  };
  return { d, lo, hi, h };
}
/** `cut(x, y, z)` optional: another distance function, the part where it is negative is taken away */
export const skin = (A, o = {}) => { if (!A.length) return { P: [], N: [], I: [] }; const f = field(A, o), c = o.cut; return surface(c ? (x, y, z) => Math.max(f.d(x, y, z), -c(x, y, z)) : f.d, f.lo, f.hi, f.h); };

/** the same for long strands: letters are meshed a dozen at a time, so the grid never spans the whole picture. rel: h and k grow with the size of the letters */
export function strandSkin(A, o = {}, n = 12) { const g = new Map(); for (const a of A) { const q = Math.floor((a.i ?? 0) / n); (g.get(q) ?? g.set(q, []).get(q)).push(a); const m = (a.i ?? 0) % n; if (m === 0 && a.a && a.a.includes("'")) (g.get(q - 1) ?? g.set(q - 1, []).get(q - 1)).push(a); } return join(...[...g.values()].map((x) => { const f = o.rel ? (x[0].R ?? 0.17) / (VDW[x[0].e] ?? 0.17) : 1; return skin(x, f === 1 ? o : { ...o, h: o.h * f, k: o.k * f }); })); }
/** take away whole amino acids or letters in front of the points `eyes`, in a widening cone → [kept, gone] */
export function open(A, eyes, { r = 0.85, slope = 1.3, lift = -0.2 } = {}) {
  const c = 1, G = new Map(); for (const e of eyes) { const k = `${Math.floor(e.x / c)},${Math.floor(e.y / c)}`; const o = G.get(k); if (!o || o.z > e.z) G.set(k, e); } const E = [...G.values()]; const R = new Map(); for (const a of A) { const k = `${a.c}|${a.r}`; (R.get(k) ?? R.set(k, []).get(k)).push(a); }
  const keep = [], gone = []; for (const L of R.values()) { const q = centre(L); let h = false; for (const e of E) if (q[2] > e.z + lift + slope * Math.max(0, Math.hypot(q[0] - e.x, q[1] - e.y) - r)) { h = true; break; } const t = h ? gone : keep; for (const a of L) t.push(a); } return [keep, gone];
}

// ───────── moving atoms ─────────
export const V = { sub: (a, b) => a.map((v, i) => v - b[i]), add: (a, b, s = 1) => a.map((v, i) => v + b[i] * s), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(...a), unit: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };
export const pos = (a) => [a.x, a.y, a.z];
export const mid = (L) => { const s = [0, 0, 0]; for (const p of L) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map((v) => v / L.length); };
export const centre = (A) => mid(A.map(pos));
export const move = (A, t, s = 1) => A.map((a) => ({ ...a, x: a.x * s + t[0], y: a.y * s + t[1], z: a.z * s + t[2], R: s === 1 ? a.R : (a.R ?? VDW[a.e] ?? 0.17) * s }));
/** rows of M are the new axes: p' = M·(p − o) */
export const turnTo = (A, M, o = [0, 0, 0]) => A.map((a) => { const p = [a.x - o[0], a.y - o[1], a.z - o[2]]; return { ...a, x: V.dot(M[0], p), y: V.dot(M[1], p), z: V.dot(M[2], p) }; });
/** rotation matrix, degrees, x then y then z */
export const rotM = (rx, ry, rz) => { const r = [rx, ry, rz].map((v) => (v * Math.PI) / 180), [a, b, c] = r.map(Math.cos), [d, e, f] = r.map(Math.sin); return [[b * c, d * e * c - a * f, a * e * c + d * f], [b * f, d * e * f + a * c, a * e * f - d * c], [-e, d * b, a * b]]; };
/** turn around o (default: own centre), which lands on `to` */
export const spin = (A, [rx, ry, rz], to = [0, 0, 0], o) => move(turnTo(A, rotM(rx, ry, rz), o ?? centre(A)), to);
/** right-handed frame whose x axis is ex and whose y axis is as close to ey as possible */
export const axes = (ex, ey) => { const x = V.unit(ex), z = V.unit(V.cross(x, ey)), y = V.cross(z, x); return [x, y, z]; };
/** rigid fit (Horn's quaternion, power iteration): transform that lays points P on Q → { M (rows), t } with q = M·p + t */
export function fit(P, Q) {
  const cp = mid(P), cq = mid(Q); const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; P.forEach((p, i) => { const a = V.sub(p, cp), b = V.sub(Q[i], cq); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[r][c] += a[r] * b[c]; });
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S; const N = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, -xx + yy - zz, yz + zy], [xy - yx, zx + xz, yz + zy, -xx - yy + zz]]; const sh = Math.max(...N.map((r) => r.reduce((s, v) => s + Math.abs(v), 0))); let q = [1, 0.3, 0.2, 0.1];
  for (let i = 0; i < 6000; i++) { const n = N.map((r, j) => r.reduce((s, v, k) => s + v * q[k], 0) + sh * q[j]), l = Math.hypot(...n); q = n.map((v) => v / l); }
  const [w, x, y, z] = q; const M = [[w * w + x * x - y * y - z * z, 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), w * w - x * x + y * y - z * z, 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), w * w - x * x - y * y + z * z]]; const t = V.sub(cq, M.map((r) => V.dot(r, cp)));
  return { M, t, rms: Math.sqrt(P.reduce((s, p, i) => s + V.len(V.sub(V.add(M.map((r) => V.dot(r, p)), t), Q[i])) ** 2, 0) / P.length) };
}
export const apply = (A, { M, t }) => A.map((a) => { const p = pos(a); return { ...a, x: V.dot(M[0], p) + t[0], y: V.dot(M[1], p) + t[1], z: V.dot(M[2], p) + t[2] }; });

// ───────── nucleic acid along a path ─────────
const catmull = (pts, i, u, k) => { const p = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][k]; const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); };
/** Even samples along a Catmull–Rom curve, `step` apart: [{ p, t, u, w }] with a frame that does not twist */
export function rail(pts, step, up = [0, 1, 0]) {
  const F = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 60; s++) F.push([0, 1, 2].map((k) => catmull(pts, i, s / 60, k))); F.push(pts.at(-1).slice(0, 3));
  const O = [F[0]]; let carry = 0; for (let i = 1; i < F.length; i++) { let a = F[i - 1]; const b = F[i]; let l = V.len(V.sub(b, a)); while (carry + l >= step) { const q = V.add(a, V.sub(b, a), (step - carry) / l); O.push(q); a = q; l = V.len(V.sub(b, a)); carry = 0; } carry += l; }
  const t0 = V.unit(V.sub(O[1], O[0])); let U = V.unit(V.cross(V.cross(t0, up), t0));
  return O.map((p, i) => { const t = V.unit(V.sub(O[Math.min(O.length - 1, i + 1)], O[Math.max(0, i - 1)])); U = V.unit(V.sub(U, t.map((v) => v * V.dot(U, t)))); return { p, t, u: U, w: V.cross(t, U) }; });
}
/** the same for a path whose points carry a scale: [x, y, z, s]; the step is 0.34 × s, so the strand can shrink into the distance */
export function taper(pts, up = [0, 0, 1], step = 0.34) {
  const F = []; for (let i = 0; i < pts.length - 1; i++) for (let q = 0; q < 80; q++) F.push([0, 1, 2, 3].map((k) => catmull(pts, i, q / 80, k))); F.push(pts.at(-1).slice(0, 4));
  const O = [F[0]]; let need1 = step * F[0][3]; for (let i = 1; i < F.length; i++) { let a = F[i - 1]; const b = F[i]; let l = V.len(V.sub(b.slice(0, 3), a.slice(0, 3))); while (l >= need1) { const q = V.mix(a, b, need1 / l); O.push(q); a = q; l = V.len(V.sub(b.slice(0, 3), a.slice(0, 3))); need1 = step * q[3]; } need1 -= l; }
  const P = O.map((q) => q.slice(0, 3)), t0 = V.unit(V.sub(P[1], P[0])); let U = V.unit(V.cross(V.cross(t0, up), t0)); return P.map((p, i) => { const t = V.unit(V.sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); U = V.unit(V.sub(U, t.map((v) => v * V.dot(U, t)))); return { p, t, u: U, w: V.cross(t, U), s: O[i][3] }; });
}
let BP;
export const SUGAR = new Set(['P', 'OP1', 'OP2', "O5'", "C5'", "C4'", "C3'", "O3'", "C1'", "O4'", "C2'", "O2'"]);
/** base pairs of the real B-DNA dodecamer 1BNA, expressed around its helix axis (u, w across, t along) */
export function template() {
  if (BP) return BP; const A = atoms('1BNA'); const at = (c, r) => A.filter((a) => a.c === c && a.r === r); const pair = (i) => [at('A', i), at('B', 25 - i)];
  const pts = (i) => pair(i).flatMap((s) => s.filter((a) => SUGAR.has(a.a) && a.a.includes("'")).sort((a, b) => (a.a < b.a ? -1 : 1)).map(pos));
  const P = [], Q = []; for (let i = 4; i <= 8; i++) { P.push(...pts(i)); Q.push(...pts(i + 1)); } const { M, t } = fit(P, Q);
  let ax = V.unit([M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]]); const rise = V.dot(t, ax), ang = Math.acos((M[0][0] + M[1][1] + M[2][2] - 1) / 2); if (rise < 0) ax = ax.map((v) => -v);
  let c = mid(P); for (let i = 0; i < 20000; i++) { const n = V.add(M.map((r) => V.dot(r, c)), t), dlt = V.sub(n, c), e = V.sub(dlt, ax.map((v) => v * V.dot(dlt, ax))); c = V.add(c, V.add(e.map((v) => v * 0.5), V.cross(ax, e), 0.5 / Math.tan(ang / 2)), 0.5); if (V.len(e) < 1e-9) break; }
  const m6 = mid(pts(6)), z6 = V.dot(V.sub(m6, c), ax), e1 = V.unit(V.sub(V.sub(m6, c), ax.map((v) => v * z6))), e2 = V.cross(ax, e1);
  const loc = (S1, i) => S1.map((a) => { const p = V.sub(pos(a), c), x = V.dot(p, e1), y = V.dot(p, e2), f = -(i - 6) * ang; return { ...a, u: x * Math.cos(f) - y * Math.sin(f), w: x * Math.sin(f) + y * Math.cos(f), t: V.dot(p, ax) - z6 - (i - 6) * Math.abs(rise) }; });
  const take = (i) => pair(i).map((s) => loc(s, i)); // [strand 1 (5'→3' along the axis), strand 2]
  BP = { A: take(6), G: take(4), T: take(8), C: take(9), twist: Math.abs(ang), rise: Math.abs(rise) }; return BP;
}
const other = { A: 'T', T: 'A', G: 'C', C: 'G' };
/** B-DNA along a path (points in nm). seq = letters of strand 1 (repeated), or a function of the index. s shrinks or grows the molecule. */
export function dna(path, seq, { twist0 = 0, up, s: s0 = 1, from = 0, to = 1e9, frames } = {}) {
  const T = template(), R = frames ?? rail(path, 0.34 * s0, up), out = { a: [], b: [], base: { A: [], C: [], G: [], T: [] }, rail: R };
  R.forEach((f, i) => { if (i < from || i >= to) return; const s = f.s ?? s0, L = typeof seq === 'function' ? seq(i) : seq[i % seq.length], q = twist0 + i * T.twist, co = Math.cos(q), si = Math.sin(q); T[L].forEach((st, k) => { for (const a of st) { const u = (a.u * co - a.w * si) * s, w = (a.u * si + a.w * co) * s, o = { x: f.p[0] + f.t[0] * a.t * s + f.u[0] * u + f.w[0] * w, y: f.p[1] + f.t[1] * a.t * s + f.u[1] * u + f.w[1] * w, z: f.p[2] + f.t[2] * a.t * s + f.u[2] * u + f.w[2] * w, e: a.e, a: a.a, i, k, L: k ? other[L] : L, R: s === 1 ? undefined : (VDW[a.e] ?? 0.17) * s }; (SUGAR.has(a.a) ? (k ? out.b : out.a) : out.base[o.L]).push(o); } }); });
  return out;
}
/** single-stranded RNA: backbone follows the path, bases stick out to the side and turn slowly (radians per letter) */
export function rna(path, seq = 'AUGC', { rise = 0.56, turnBy = 0.45, twist0 = 0, up, wob = 0.5, s = 1, from = 0, to = 1e9 } = {}) {
  const T = template(), R = rail(path, rise * s, up), out = { back: [], base: { A: [], C: [], G: [], U: [] }, rail: R }; const P0 = T.A[0].filter((a) => SUGAR.has(a.a)), c = [P0.reduce((q, a) => q + a.u, 0), P0.reduce((q, a) => q + a.w, 0)].map((v) => v / P0.length), ph = Math.atan2(c[1], c[0]);
  R.forEach((f, i) => { if (i < from || i >= to) return; const L = typeof seq === 'function' ? seq(i) : seq[i % seq.length], st = T[L === 'U' ? 'T' : L][0], q = twist0 + i * turnBy + wob * Math.sin(i * 1.9) - ph + Math.PI, co = Math.cos(q), si = Math.sin(q); for (const a of st) { if (a.a === 'C7') continue; const du = a.u - c[0], dw = a.w - c[1], u = (du * co - dw * si) * s, w = (du * si + dw * co) * s, o = { x: f.p[0] + f.t[0] * a.t * s + f.u[0] * u + f.w[0] * w, y: f.p[1] + f.t[1] * a.t * s + f.u[1] * u + f.w[1] * w, z: f.p[2] + f.t[2] * a.t * s + f.u[2] * u + f.w[2] * w, e: a.e, a: a.a, i, L, R: s === 1 ? undefined : (VDW[a.e] ?? 0.17) * s }; (SUGAR.has(a.a) ? out.back : out.base[L]).push(o); } });
  return out;
}
/** where the helix axis of a real base pair runs: { p, u, w, t } (chains c1 5'→3' residue r1, c2 residue r2) */
export function axisOf(A, c1, r1, c2, r2) {
  const T = template(), P = [], Q = []; const g = (c, r) => new Map(A.filter((a) => a.c === c && a.r === r && a.a.includes("'")).map((a) => [a.a, a]));
  [[c1, r1], [c2, r2]].forEach(([c, r], k) => { const m = g(c, r); for (const a of T.A[k]) if (m.has(a.a) && a.a.includes("'")) { P.push([a.u, a.w, a.t]); Q.push(pos(m.get(a.a))); } });
  const { M, t, rms } = fit(P, Q); return { p: t, u: M.map((r) => r[0]), w: M.map((r) => r[1]), t: M.map((r) => r[2]), rms };
}
/** beads along a path, `gap` apart (one bead = one amino acid) */
export const beads = (path, gap = 0.36, r = 0.23, n = 1e9) => rail(path, gap).slice(0, n).map(({ p }, i) => ({ x: p[0], y: p[1], z: p[2], R: r, i }));
/** bake a perspective view into a mesh: the eye stands F in front of z = 0 */
export const persp = (m, F) => { const P = new Array(m.P.length); for (let i = 0; i < m.P.length; i += 3) { const s = F / (F - m.P[i + 2]); P[i] = m.P[i] * s; P[i + 1] = m.P[i + 1] * s; P[i + 2] = m.P[i + 2] * s; } return { P, N: m.N, I: m.I }; };
