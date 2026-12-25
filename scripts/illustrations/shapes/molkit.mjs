/**
 * Real molecules as clay models, and long DNA that follows any path. Units: 1 = 1 ångström (10 = 1 nm), so everything
 * built with this kit is at the same scale. Used by gene-editing.mjs and chromatin.mjs together with sculpt.mjs.
 *
 *   const a = atoms('5F9R')                        coordinates from RCSB PDB (cached in research/evidence/pdb)
 *   const M = turn(rx, ry, rz, [x, y, z], origin)  a placement; move(a, M) applies it to atoms
 *   skin(pick(a, 'B'), 1.3)                        smooth surface of a protein chain
 *   chain(a, 'C')                                  nucleotides [{ p, tip, base }] of a DNA or RNA chain
 *   strand(list) / rungs(list)                     backbone tube and base rods of such a list
 *   helix(path, { from, to })                      a double helix along a path, joined to the ends of a real duplex
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { surface, tube } from './sculpt.mjs';

const D = 'research/evidence/pdb/';
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mean = (L) => L.reduce((s, p) => add(s, p, 1 / L.length), [0, 0, 0]);

/** heavy atoms of the first model: { p: [x, y, z], e: element, n: atom name, r: residue name, i: residue number, c: chain, h: hetero } */
export function atoms(id) {
  mkdirSync(D, { recursive: true });
  const f = `${D}${id}.pdb`;
  if (!existsSync(f)) execFileSync('curl', ['-sf', '-o', f, `https://files.rcsb.org/download/${id}.pdb`]);
  const out = [];
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    if (l.startsWith('ENDMDL')) break;
    const h = l.startsWith('HETATM'); if (!h && !l.startsWith('ATOM')) continue;
    const e = l.slice(76, 78).trim() || l.slice(12, 16).trim()[0]; if (e === 'H') continue;
    if (l[16] !== ' ' && l[16] !== 'A') continue;
    out.push({ p: [+l.slice(30, 38), +l.slice(38, 46), +l.slice(46, 54)], e, n: l.slice(12, 16).trim(), r: l.slice(17, 20).trim(), i: +l.slice(22, 26), c: l[21], h });
  }
  return out;
}
export const pick = (a, chains, from = -1e9, to = 1e9) => a.filter((q) => chains.includes(q.c) && !q.h && q.i >= from && q.i <= to);

// placements: { R: 3 × 3 rows, t }
export const apply = (M, p) => [dot(M.R[0], p) + M.t[0], dot(M.R[1], p) + M.t[1], dot(M.R[2], p) + M.t[2]];
export const move = (a, M) => a.map((q) => ({ ...q, p: apply(M, q.p) }));
export const compose = (A, B) => { const c = [0, 1, 2].map((j) => [B.R[0][j], B.R[1][j], B.R[2][j]]); return { R: A.R.map((r) => c.map((k) => dot(r, k))), t: apply(A, B.t) }; };
/** turn by degrees about x, then y, then z round `origin`, and put the origin at `at` */
export function turn(rx, ry, rz, at = [0, 0, 0], origin = [0, 0, 0]) {
  const [a, b, c] = [rx, ry, rz].map((v) => Math.cos((v * Math.PI) / 180)), [d, e, f] = [rx, ry, rz].map((v) => Math.sin((v * Math.PI) / 180));
  const R = [[b * c, d * e * c - a * f, a * e * c + d * f], [b * f, d * e * f + a * c, a * e * f - d * c], [-e, d * b, a * b]];
  const o = apply({ R, t: [0, 0, 0] }, origin); return { R, t: sub(at, o) };
}
/** rows of R are the new axes: x along `x`, z as close as possible to `z` */
export const basis = (x, z, at, origin) => { const X = unit(x), Y = unit(cross(z, X)), Z = cross(X, Y); const R = [X, Y, Z]; return { R, t: sub(at, apply({ R, t: [0, 0, 0] }, origin)) }; };
/** best rigid fit of points A onto points B (Horn's quaternion method, power iteration) */
export function fit(A, B) {
  const a = mean(A), b = mean(B); const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  A.forEach((p, n) => { const u = sub(p, a), v = sub(B[n], b); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S[i][j] += u[i] * v[j]; });
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S;
  const N = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, -xx + yy - zz, yz + zy], [xy - yx, zx + xz, yz + zy, -xx - yy + zz]];
  const s = N.flat().reduce((m, v) => m + Math.abs(v), 0); let q = [1, 0.1, 0.2, 0.3];
  for (let k = 0; k < 3000; k++) { const r = N.map((row, i) => row.reduce((m, v, j) => m + v * q[j], 0) + s * q[i]); const l = Math.hypot(...r); q = r.map((v) => v / l); }
  const [w, x, y, z] = q;
  const R = [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  return { R, t: sub(b, apply({ R, t: [0, 0, 0] }, a)) };
}
/** fit structure A onto B by the Cα atoms of one chain each: sequences are aligned first, then parts that moved are left out */
export function dock(A, ca, B, cb) {
  const a = A.filter((q) => q.c === ca && q.n === 'CA'), b = B.filter((q) => q.c === cb && q.n === 'CA'), W = b.length + 1; const D = new Float32Array((a.length + 1) * W);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) D[i * W + j] = Math.max(D[(i + 1) * W + j + 1] + (a[i].r === b[j].r ? 1 : -1), D[(i + 1) * W + j] - 0.5, D[i * W + j + 1] - 0.5);
  let pairs = []; for (let i = 0, j = 0; i < a.length && j < b.length; ) { const v = D[i * W + j]; if (v === D[(i + 1) * W + j + 1] + (a[i].r === b[j].r ? 1 : -1)) { if (a[i].r === b[j].r) pairs.push([a[i].p, b[j].p]); i++; j++; } else if (v === D[(i + 1) * W + j] - 0.5) i++; else j++; }
  let M; for (let k = 0; k < 6; k++) { M = fit(pairs.map((q) => q[0]), pairs.map((q) => q[1])); const e = pairs.map((q) => [len(sub(apply(M, q[0]), q[1])), q]).sort((x, y) => x[0] - y[0]); M.off = e[e.length >> 1][0]; if (k < 5) pairs = e.slice(0, Math.max(200, Math.ceil(e.length * 0.82))).map((x) => x[1]); }
  return M;
}

/** Smooth surface round atoms. step = mesh size in Å, soft = how much detail melts away (1 = crisp, 2 = pebble). */
export function skin(a, step = 1.4, soft = 1) {
  const P = a.map((q) => q.p), pad = 7 + 2 * soft; const lo = [0, 1, 2].map((k) => P.reduce((m, p) => Math.min(m, p[k]), 1e9) - pad), hi = [0, 1, 2].map((k) => P.reduce((m, p) => Math.max(m, p[k]), -1e9) + pad);
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 3), [A, B, C] = n, F = new Float32Array(A * B * C);
  const r = 2.35 * Math.sqrt(soft), k = 1 / (r * r), cut = r * 2.7;
  for (const p of P) {
    const g = [0, 1, 2].map((q) => (p[q] - lo[q]) / step), w = cut / step;
    for (let z = Math.max(0, Math.ceil(g[2] - w)); z <= Math.min(C - 1, g[2] + w); z++) for (let y = Math.max(0, Math.ceil(g[1] - w)); y <= Math.min(B - 1, g[1] + w); y++) for (let x = Math.max(0, Math.ceil(g[0] - w)); x <= Math.min(A - 1, g[0] + w); x++) {
      const q = ((x - g[0]) ** 2 + (y - g[1]) ** 2 + (z - g[2]) ** 2) * step * step; if (q < cut * cut) F[x + A * (y + B * z)] += Math.exp(1 - q * k);
    }
  }
  const G = new Float32Array(F.length); for (let i = 0; i < F.length; i++) G[i] = -Math.log(Math.max(F[i], 1e-4)) * r * 0.5;
  const val = (V, x, y, z) => { const i = Math.min(A - 2, Math.max(0, Math.floor(x))), j = Math.min(B - 2, Math.max(0, Math.floor(y))), l = Math.min(C - 2, Math.max(0, Math.floor(z))), u = x - i, v = y - j, w = z - l, o = i + A * (j + B * l); return ((V[o] * (1 - u) + V[o + 1] * u) * (1 - v) + (V[o + A] * (1 - u) + V[o + A + 1] * u) * v) * (1 - w) + ((V[o + A * B] * (1 - u) + V[o + A * B + 1] * u) * (1 - v) + (V[o + A * B + A] * (1 - u) + V[o + A * B + A + 1] * u) * v) * w; };
  const m = surface((x, y, z) => val(G, (x - lo[0]) / step, (y - lo[1]) / step, (z - lo[2]) / step), lo, add(hi, [step, step, step]), step);
  // smooth normals from the field itself (one mesh step apart)
  for (let i = 0; i < m.P.length; i += 3) { const x = (m.P[i] - lo[0]) / step, y = (m.P[i + 1] - lo[1]) / step, z = (m.P[i + 2] - lo[2]) / step; const v = [val(G, x + 1, y, z) - val(G, x - 1, y, z), val(G, x, y + 1, z) - val(G, x, y - 1, z), val(G, x, y, z + 1) - val(G, x, y, z - 1)], l = len(v) || 1; for (let q = 0; q < 3; q++) m.N[i + q] = v[q] / l; }
  return m;
}

const PUR = new Set(['A', 'G', 'DA', 'DG', '8AZ', 'I', 'DI', 'GTP']);
/** nucleotides of a chain, 5′ → 3′: backbone point p, end of the base (where it pairs) tip, letter */
export function chain(a, c, from = -1e9, to = 1e9) {
  const by = new Map(); for (const q of a) if (q.c === c && q.i >= from && q.i <= to) (by.get(q.i) ?? by.set(q.i, {}).get(q.i))[q.n] = q;
  const L = []; for (const [i, m] of [...by].sort((x, y) => x[0] - y[0])) {
    const back = m.P ?? m["O5'"] ?? m["C5'"], c4 = m["C4'"], any = m["C1'"]; if (!any || !back) continue; const tip = (PUR.has(any.r) ? m.N1 : m.N3) ?? m.N3 ?? m.N1; if (!tip) continue;
    L.push({ p: back.p, s: (c4 ?? any).p, c1: any.p, tip: tip.p, base: any.r === '8AZ' ? 'A' : any.r.replace(/^D/, '')[0], i });
  }
  return L;
}
const flat = (m) => m;
/** backbone as one tube */
export const strand = (L, r = 1.9, seg = 12, sb = 4) => flat(tube(L.map((q) => [...q.p, r]), seg, sb));
/** base rods, one mesh list per letter; `keep` filters nucleotides */
export function rungs(L, r = 1.25, seg = 8) {
  const o = { A: [], T: [], C: [], G: [], U: [] };
  for (const q of L) (o[q.base] ?? o.A).push(tube([[...(q.s ? lerp(q.p, q.s, 0.5) : q.p), r], [...q.tip, r]], seg, 1));
  return o;
}

/** where a duplex ends: axis point, outward direction and both backbones. a, b are paired nucleotide lists with the end pair LAST. */
export function duplexEnd(a, b, n = 7) {
  const A = a.slice(-n), B = b.slice(-n), mid = A.map((q, i) => lerp(q.tip, B[i].tip, 0.5)); const o = mean(mid), k = (mid.length - 1) / 2; let d = [0, 0, 0]; mid.forEach((m, i) => { d = add(d, sub(m, o), i - k); });
  return { o: add(o, unit(d), 3.38 * k), d: unit(d), a: a.at(-1).p, b: b.at(-1).p };
}
const TW = (2 * Math.PI) / 10.5, RISE = 3.38, R0 = 9.6;
/** Catmull–Rom through way points, resampled at even steps */
export function curve(W, step) {
  const g = (i, k, u) => { const p = (j) => W[Math.max(0, Math.min(W.length - 1, j))][k]; const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); };
  const Q = []; for (let i = 0; i < W.length - 1; i++) for (let s = 0; s < 60; s++) Q.push([0, 1, 2].map((k) => g(i, k, s / 60))); Q.push(W.at(-1).slice(0, 3));
  const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + len(sub(Q[i], Q[i - 1]))); const L = S.at(-1), n = Math.max(2, Math.round(L / step)), out = []; let j = 0;
  for (let i = 0; i <= n; i++) { const t = (L * i) / n; while (j < S.length - 2 && S[j + 1] < t) j++; out.push(lerp(Q[j], Q[j + 1], (t - S[j]) / (S[j + 1] - S[j] || 1))); }
  return out;
}
/** smooth path that leaves p0 along d0 and reaches p1 along d1, through optional way points */
export function bridge(p0, d0, p1, d1, via = [], reach = 30) { return curve([add(p0, d0, -reach), p0, add(p0, d0, reach), ...via, add(p1, d1, -reach), p1, add(p1, d1, reach)], 1).filter(Boolean); }
/**
 * Double helix along way points. from / to: duplexEnd() of a real duplex to continue from or run into (then the path starts
 * and ends there). seq: letters of strand a; sense: +1 when strand a runs 5′ → 3′ along the path. Returns { a, b } nucleotide lists, b already paired index by index with a.
 */
export function helix(W, { from, to, seq, phase = 0, via = 34, sense = 1 } = {}) {
  const GAP = sense > 0 ? 2.55 : 2 * Math.PI - 2.55; // minor groove side depends on which way strand a runs
  let P = W.map((w) => w.slice(0, 3));
  if (from) P = [from.o, add(from.o, from.d, via), ...P]; if (to) P = [...P, add(to.o, to.d, via), to.o];
  // keep the real axis directions at both ends
  if (from) P = [add(from.o, from.d, -via), ...P]; if (to) P = [...P, add(to.o, to.d, -via)];
  let Q = curve(P, 0.5); if (from) { let k = 0, m = 1e9; Q.slice(0, 200 + via * 4).forEach((q, i) => { const e = len(sub(q, from.o)); if (e < m) { m = e; k = i; } }); Q = Q.slice(k); }
  if (to) { let k = Q.length - 1, m = 1e9; for (let i = Math.max(0, Q.length - 200 - via * 4); i < Q.length; i++) { const e = len(sub(Q[i], to.o)); if (e < m) { m = e; k = i; } } Q = Q.slice(0, k + 1); }
  Q = curve(Q.filter((_, i) => i % 6 === 0 || i === Q.length - 1), RISE); const n = Q.length;
  const T = Q.map((_, i) => unit(sub(Q[Math.min(n - 1, i + 1)], Q[Math.max(0, i - 1)]))); let U = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const F = T.map((t) => { U = unit(add(U, t, -dot(U, t))); return [U, cross(t, U)]; });
  const ang = (p, i) => { const v = sub(p, Q[i]); return Math.atan2(dot(v, F[i][1]), dot(v, F[i][0])); }, rad = (p, i) => { const v = add(sub(p, Q[i]), T[i], -dot(sub(p, Q[i]), T[i])); return len(v); }, ax = (p, i) => dot(sub(p, Q[i]), T[i]);
  const wrap = (x) => { x = (x + Math.PI) % (2 * Math.PI); if (x < 0) x += 2 * Math.PI; return x - Math.PI; };
  const E = (q, i) => ({ a: ang(q.a, i), g: ((ang(q.b, i) - ang(q.a, i)) + 4 * Math.PI) % (2 * Math.PI), ra: rad(q.a, i), rb: rad(q.b, i), za: ax(q.a, i), zb: ax(q.b, i) });
  const s = from && E(from, 0), e = to && E(to, n - 1); const ph = s ? s.a : phase, res = e ? wrap(e.a - (ph + (n - 1) * TW)) / (n - 1) : 0, twist = TW + res;
  // B-DNA is right-handed: with U, T × U the angle grows along the path
  const a = [], b = []; for (let i = 0; i < n; i++) {
    const f = s ? Math.max(0, 1 - i / 7) : 0, h = e ? Math.max(0, 1 - (n - 1 - i) / 7) : 0, k = Math.max(0, 1 - f - h); const m = (x, key) => x * k + (s ? s[key] * f : 0) + (e ? e[key] * h : 0);
    const an = ph + i * twist, gp = m(GAP, 'g'), pt = (w, r, z) => add(add(add(Q[i], F[i][0], Math.cos(w) * r), F[i][1], Math.sin(w) * r), T[i], z);
    const pa = pt(an, m(R0, 'ra'), m(0, 'za')), pb = pt(an + gp, m(R0, 'rb'), m(0, 'zb')), mid = lerp(pa, pb, 0.5); const c = seq ? seq[i % seq.length] : 'ATCG'[(i * 7 + (i >> 2) * 3 + (i >> 4)) % 4];
    a.push({ p: pa, tip: lerp(mid, pa, 0.04), base: c }); b.push({ p: pb, tip: lerp(mid, pb, 0.04), base: { A: 'T', T: 'A', C: 'G', G: 'C' }[c] });
  }
  return { a, b, axis: Q, T, F, twist };
}
/** a mesh, moved with a placement */
export const carry = (m, M) => { const P = new Array(m.P.length), N = new Array(m.N.length); for (let i = 0; i < m.P.length; i += 3) { const p = apply(M, [m.P[i], m.P[i + 1], m.P[i + 2]]), n = M.R.map((r) => dot(r, [m.N[i], m.N[i + 1], m.N[i + 2]])); for (let q = 0; q < 3; q++) { P[i + q] = p[q]; N[i + q] = n[q]; } } return { P, N, I: m.I }; };
/** nucleotide list, moved */
export const shift = (L, M) => L.map((q) => ({ ...q, p: apply(M, q.p), tip: apply(M, q.tip), ...(q.s ? { s: apply(M, q.s) } : {}) }));
/** nucleotides i = from … to in that order (either direction) */
export const run = (L, from, to) => { const m = new Map(L.map((q) => [q.i, q])), o = []; for (let i = from; ; i += from < to ? 1 : -1) { if (m.has(i)) o.push(m.get(i)); if (i === to) break; } return o; };

let bead0;
/** The real nucleosome (1KX5: 147 base pairs round eight histones, with tails), its axis along y. place(M) → { a, b, start, end }: DNA strands and joints. */
export function nucleosome(step = 1.7, soft = 1.15) {
  bead0 ??= (() => {
    const A = atoms('1KX5'), I = chain(A, 'I'), J = chain(A, 'J'); const mid = I.map((q, k) => lerp(q.tip, J[J.length - 1 - k].tip, 0.5)), o = mean(mid); // superhelix axis: normal of the best plane through the DNA
    let n = [0, 0, 0]; for (let k = 0; k + 20 < mid.length; k++) n = add(n, cross(sub(mid[k], o), sub(mid[k + 20], o))); const y = unit(n), dy = sub(mid[73], o), x0 = unit(add(dy, y, -dot(dy, y))); const R = [x0, y, cross(x0, y)], M = { R, t: sub([0, 0, 0], apply({ R, t: [0, 0, 0] }, o)) };
    const B = move(A, M); return { I: chain(B, 'I'), J: chain(B, 'J'), atoms: B };
  })();
  const { I, J, atoms: B } = bead0; const core = Object.fromEntries([['h3', 'AE'], ['h4', 'BF'], ['h2a', 'CG'], ['h2b', 'DH']].map(([k, c]) => [k, skin(pick(B, c), step, soft)]));
  return { core, atoms: B, place: (M) => { const a = shift(I, M), b = shift(J, M); return { a, b, start: duplexEnd(run(a, -67, -73), run(b, 67, 73)), end: duplexEnd(run(a, 67, 73), run(b, -67, -73)), core: Object.fromEntries(Object.entries(core).map(([k, m]) => [k, carry(m, M)])) }; } };
}

/** Beads on a string: nucleosomes at the given placements, joined by linker DNA. Returns { a, b: DNA strands 5′ → 3′ along the string, cores, links, beads }. `head` / `tail`: way points of loose DNA at both ends. */
export function string(N, poses, { head, tail, via = 34 } = {}) {
  const beads = poses.map((M) => N.place(M)), a = [], b = [], links = []; const more = (h, s, e) => { const k = h.a.length, u = h.a.slice(s, k - e), v = h.b.slice(s, k - e); a.push(...u); b.push(...v); links.push(h); };
  if (head) more(helix(head, { to: beads[0].start, via }), 0, 1);
  beads.forEach((q, i) => { a.push(...q.a); b.push(...[...q.b].reverse()); const nx = beads[i + 1]; if (nx) more(helix(poses[i + 1].via ?? [], { from: q.end, to: nx.start, via }), 1, 1); });
  if (tail) more(helix(tail, { from: beads.at(-1).end, via }), 1, 0);
  return { a, b, beads, links };
}

/** centre and size of the box round some atoms */
export const extent = (a) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of a) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q.p[k]); hi[k] = Math.max(hi[k], q.p[k]); } return { lo, hi, c: lerp(lo, hi, 0.5) }; };
