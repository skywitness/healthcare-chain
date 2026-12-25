// The nucleus of the middle cell just before division: envelope with pores and all 46 chromosomes, already condensed;
// 1 unit = 0.1 µm, same coordinates as journey-cell → shapes/journey-nucleus.glb    node scripts/illustrations/shapes/journey-nucleus.mjs
// Chromosome lengths and the narrow point (centromere) follow GRCh38; the surface is drawn as loops of chromatin fibre.
// The camera ends on chromosome 12, 83.9 % of the way down: the ALDH2 gene, variant rs671 (chr12:111,803,962).
import { fbm, noise, smax, surface, write } from './sculpt.mjs';
import { Mesh, TAU, add, cross, pipe, rng, spline, unit } from './journey-kit.mjs';
const R = rng(77), part = {}; const M = (k) => (part[k] ??= new Mesh());
const C = [0, 0, -14], RN = 50, TOP = 6;
{ // double membrane with pores
  const F = Array.from({ length: 1500 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 1500, r = Math.sqrt(1 - y * y), a = i * 2.399963 + 0.25 * R.n(); return [r * Math.cos(a), y, r * Math.sin(a)]; }).filter((d) => d[2] * RN + C[2] < TOP + 3);
  const H = new Map(), key = (x, y, z) => `${Math.floor(x * 8)},${Math.floor(y * 8)},${Math.floor(z * 8)}`; F.forEach((d) => { const k = key(...d); (H.get(k) ?? H.set(k, []).get(k)).push(d); });
  const pore = (x, y, z) => { let b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const d of H.get(key(x + i / 8, y + j / 8, z + k / 8)) ?? []) b = Math.min(b, Math.hypot(d[0] - x, d[1] - y, d[2] - z)); return b * RN; };
  M('env').add(surface((x, y, z) => { const X = x - C[0], Y = y - C[1], Z = z - C[2], r0 = Math.hypot(X, Y, Z); if (Math.abs(r0 - 48) > 6 || z > TOP + 3) return 3; const w = 1.2 * noise(x * 0.05, y * 0.05, z * 0.05), r = r0 - w; let d = Math.min(Math.abs(r - 49.3) - 0.62, Math.abs(r - 46.6) - 0.62); const p = pore(X / r0, Y / r0, Z / r0); if (p < 3) { d = Math.min(d, Math.max(Math.abs(r - 47.95) - 1.9, p - 1.9)); d = smax(d, 1.0 - p, 0.3); } return smax(d, z - TOP - 0.7 * noise(x * 0.06, y * 0.06, 3), 0.3); }, [-53, -53, -66], [53, 53, 9], 0.62));
  for (const d of F) { const w = 1.2 * noise((C[0] + d[0] * 47) * 0.05, (C[1] + d[1] * 47) * 0.05, (C[2] + d[2] * 47) * 0.05), c = add(C, d, 45.7 + w); if (c[2] > TOP - 0.6) continue; const u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(d, u); pipe(M('pores'), Array.from({ length: 13 }, (_, i) => [...add(add(c, u, 1.35 * Math.cos((i / 12) * TAU)), v, 1.35 * Math.sin((i / 12) * TAU)), 0.42]), 6, null, false); }
}
const LEN = { 1: 248.96, 2: 242.19, 3: 198.3, 4: 190.21, 5: 181.54, 6: 170.81, 7: 159.35, 8: 145.14, 9: 138.39, 10: 133.8, 11: 135.09, 12: 133.28, 13: 114.36, 14: 107.04, 15: 101.99, 16: 90.34, 17: 83.26, 18: 80.37, 19: 58.62, 20: 64.44, 21: 46.71, 22: 50.82, X: 156.04, Y: 57.23 };
const CEN = { 1: 123.4, 2: 93.9, 3: 90.9, 4: 50, 5: 48.8, 6: 59.8, 7: 60.1, 8: 45.2, 9: 43, 10: 39.8, 11: 53.4, 12: 35.5, 13: 17.7, 14: 17.2, 15: 19, 16: 36.8, 17: 25.1, 18: 18.5, 19: 26.2, 20: 28.1, 21: 12, 22: 15, X: 61, Y: 10.4 };
const K = 36 / 133.28; // chromosome 12 is 3.6 µm long here
/** one chromosome along a path of points; side = direction from one sister rod to the other; splay = how far the arms open */
const chromosome = (mesh, path, side, cen, r, seed, splay = 0.3, loops = null) => {
  const S = spline(path, Math.max(4, Math.round(120 / path.length))), n = S.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(...S[i].map((v, k) => v - S[i - 1][k]))); const T = L[n - 1]; const at = [];
  for (const s of [-1, 1]) {
    const pts = S.map((p, i) => { const t = L[i] / T, dc = (t - cen) * T, pin = Math.exp(-((dc / (0.95 * r)) ** 2)), end = Math.min(L[i], T - L[i]); const cap = end < r ? Math.sqrt(Math.max(0, 1 - ((r - end) / r) ** 2)) : 1; const tan = unit(S[Math.min(n - 1, i + 1)].map((v, k) => v - S[Math.max(0, i - 1)][k])); let N = side; const q = N[0] * tan[0] + N[1] * tan[1] + N[2] * tan[2]; N = unit(N.map((v, k) => v - tan[k] * q)); const B = cross(tan, N); const off = r * (0.96 - 0.42 * pin + splay * Math.min(1, Math.abs(dc) / (0.5 * T)) ** 1.3), o = add(add(p, N, s * off), B, s * 0.35 * r * noise(dc * 0.12 + seed, s, seed)); return [...o, Math.max(0.05, r * (1 - 0.36 * pin) * cap)]; });
    pipe(mesh, pts, 26, (t, a, p) => (loops ? -0.6 : 1) * (0.42 * fbm(p[0] * 0.8 + Math.cos(a) * 1.9 + seed, p[1] * 0.8 + Math.sin(a) * 1.9, p[2] * 0.8 + s * 3, 2) + 0.2 * Math.sin(t * T * 2.4 + a * 2 + seed)) * Math.min(1, p[3] / r + 0.2) - (loops ? 0.5 : 0)); at.push(pts);
    if (!loops) continue;
    // chromatin loops standing on a spiral around the rod
    let turn = R.r() * TAU, d = 0.03; const step = loops.step, pitch = loops.pitch; while (d < T - 0.03) {
      const j = Math.min(n - 2, L.findIndex((l) => l > d) - 1), f = (d - L[j]) / (L[j + 1] - L[j]), p = pts[j].map((v, k) => v + (pts[j + 1][k] - v) * f), rad = Math.max(0.35, p[3]), e = Math.min(d, T - d); d += ((pitch * step) / (TAU * rad)) * Math.min(1, e < r ? rad / r : 1); turn += step / rad;
      if (Math.abs(p[0]) > 45 || Math.abs(p[1]) > 27) continue; const tan = unit([0, 1, 2].map((k) => pts[Math.min(n - 1, j + 2)][k] - pts[Math.max(0, j - 1)][k])), u = unit(cross(tan, Math.abs(tan[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(tan, u); const a = turn + 0.25 * R.n(), out = unit([0, 1, 2].map((k) => u[k] * Math.cos(a) + v[k] * Math.sin(a))); if (out[2] < -0.35) continue;
      const o2 = unit(add(out, tan, e < r ? (d < r ? -1 : 1) * (1 - e / r) * 1.6 : 0.25 * R.n())), lat = unit(add(add(cross(tan, out), tan, 0.75 * R.n()), out, 0.1 * R.n())), tw = cross(o2, lat), h = loops.h * R.u(0.7, 1.35), w = loops.h * R.u(0.42, 0.7), q0 = add(add(p, out, p[3] * 0.86 - 0.25), o2, -0.2), rr = loops.r;
      pipe(mesh, spline([[...add(q0, lat, -w * 0.45), rr], [...add(add(q0, lat, -w), o2, h * 0.55), rr], [...add(add(q0, tw, w * 0.5 * R.n()), o2, h), rr], [...add(add(q0, lat, w), o2, h * 0.5), rr], [...add(q0, lat, w * 0.45), rr]], 2), loops.seg, null, false);
    }
  }
  return { at, L, T };
};
// chromosome 12, seen flat on, short arm at the upper left
const ang = (-42 * Math.PI) / 180, U = [Math.cos(ang), Math.sin(ang), 0], V = [-U[1], U[0], 0], r12 = 3.35;
const path12 = [-18, -9, 0, 9, 18].map((s) => add(add([0, 0, 3], U, s), V, 0.9 * Math.cos(s / 8) - 0.4));
const c12 = chromosome(M('chr12'), path12, V, 35.5 / 133.28, r12, 1, 0.62);
chromosome(M('loops12'), path12, V, 35.5 / 133.28, r12, 1, 0.62, { step: 0.42, pitch: 1.05, h: 1.25, r: 0.2, seg: 6 });
{ const j = c12.L.findIndex((l) => l / c12.T >= 111.803962 / 133.275309); console.log('ALDH2 on the two sister rods (x, y, z, r):', c12.at.map((p) => p[j].map((v) => +v.toFixed(2)).join(' ')).join(' | ')); }
// the other 45: chains of beads pushed apart until they fit
const list = []; for (const k of Object.keys(LEN)) for (let c = 0; c < (k === 'X' || k === 'Y' ? 1 : 2); c++) if (!(k === '12' && c === 0)) list.push(k);
const B = [], fixed = Array.from({ length: 13 }, (_, i) => add([0, 0, 3], U, -19 + i * 3.2)); const chains = list.map((k) => { const l = LEN[k] * K * 0.93, n = Math.max(3, Math.round(l / 6) + 1), d = R.dir(), q = R.dir(), rad = 40 * R.r() ** 0.4; const c = add(C, q, rad); return Array.from({ length: n }, (_, i) => { const b = { p: add(c, d, (i - (n - 1) / 2) * (l / (n - 1))), k: B.length }; B.push(b); b.step = l / (n - 1); return b; }); });
for (let it = 0; it < 420; it++) {
  for (let i = 0; i < B.length; i++) { const a = B[i].p; for (let j = i + 1; j < B.length; j++) { const b = B[j].p, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], q = dx * dx + dy * dy + dz * dz; if (q > 100 || q < 1e-6) continue; const same = chains.some((c) => c.includes(B[i]) && c.includes(B[j])); if (same) continue; const l = Math.sqrt(q), f = ((10 - l) / l) * 0.22; a[0] += dx * f; a[1] += dy * f; a[2] += dz * f; b[0] -= dx * f; b[1] -= dy * f; b[2] -= dz * f; } for (const f of fixed) { const dx = a[0] - f[0], dy = a[1] - f[1], dz = a[2] - f[2] + (a[2] > -8 ? 2 : 0), l = Math.hypot(dx, dy, dz); if (l < 14) { const g = ((14 - l) / l) * 0.35; a[0] += dx * g; a[1] += dy * g; a[2] += dz * g - 0.25; } } const X = a.map((v, k) => v - C[k]), l = Math.hypot(...X); if (l > 39.5) for (let k = 0; k < 3; k++) a[k] = C[k] + (X[k] / l) * 39.5; if (a[2] > 0) a[2] -= 0.5 * a[2]; }
  for (const c of chains) { for (let i = 1; i < c.length; i++) { const a = c[i - 1].p, b = c[i].p, D = b.map((v, k) => v - a[k]), l = Math.hypot(...D) || 1, f = ((l - c[i].step) / l) * 0.5; for (let k = 0; k < 3; k++) { a[k] += D[k] * f; b[k] -= D[k] * f; } } for (let i = 1; i < c.length - 1; i++) for (let k = 0; k < 3; k++) c[i].p[k] += 0.16 * ((c[i - 1].p[k] + c[i + 1].p[k]) / 2 - c[i].p[k]); }
}
chains.forEach((c, i) => { const k = list[i], pts = c.map((b) => b.p), a = pts[0], b = pts.at(-1), ax = unit(b.map((v, q) => v - a[q])); let side = cross(ax, [0.25 * R.n(), 0.25 * R.n(), 1]); side = unit(side); const close = pts.some((p) => Math.abs(p[0]) < 46 && Math.abs(p[1]) < 28 && p[2] > -26); const name = k === '12' ? 'chr12b' : ['chr-a', 'chr-b', 'chr-c', 'chr-d'][i % 4]; chromosome(M(name), pts, side, CEN[k] / LEN[k], 2.75, i * 1.7); if (close) chromosome(M(`loops-${name.slice(4)}`), pts, side, CEN[k] / LEN[k], 2.75, i * 1.7, 0.3, { step: 0.62, pitch: 1.35, h: 1.25, r: 0.24, seg: 4 }); });
await write('journey-nucleus', part);
