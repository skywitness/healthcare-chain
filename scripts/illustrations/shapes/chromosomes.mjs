// The 24 human chromosomes with their real G-bands → shapes/chromosomes.glb     node scripts/illustrations/shapes/chromosomes.mjs [cytoBand.txt]
// Bands: UCSC hg38 cytoBand (public). 1 unit = 1 million bases along the chromosome; the thickness is not to scale.
// Every chromosome stands upright, short arm up, in a slot SLOT units wide; three sheets: 1–6, 7–12 with X and Y, 13–22.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, noise, seeded, smin, surface, write } from './sculpt.mjs';
const src = process.argv[2] ?? 'research/evidence/genome/cytoBand.txt';
if (!existsSync(src)) { const r = await fetch('https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/cytoBand.txt.gz'); const { gunzipSync } = await import('node:zlib'); mkdirSync('research/evidence/genome', { recursive: true }); writeFileSync(src, gunzipSync(Buffer.from(await r.arrayBuffer()))); }
export const SLOT = 28, SHEETS = [['1', '2', '3', '4', '5', '6'], ['7', '8', '9', '10', '11', '12', 'X', 'Y'], ['13', '14', '15', '16', '17', '18', '19', '20', '21', '22']];
const bands = {};
for (const l of readFileSync(src, 'utf8').trim().split('\n')) { const [c, s, e, n, st] = l.split('\t'); if (/_|chrM/.test(c)) continue; (bands[c.slice(3)] ??= []).push({ s: s / 1e6, e: e / 1e6, n, st }); }
const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
/** chromatin loops: rounded knobs of about one unit, 0…1 */
const knobs = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const p = i + a, q = j + b, r = k + c, u = p + h(p, q, r) - x, v = q + h(q, r, p) - y, w = r + h(r, p, q) - z, d = u * u + v * v + w * w; if (d < m) m = d; } return Math.sqrt(Math.max(0, 1 - m)); };
/** cut the triangles of a mesh along horizontal planes, so that every band gets its own exact slice */
const slice = (m, cuts, kind) => {
  const out = {}; const P = [...m.P], N = [...m.N];
  const mid = (a, b, y) => { const t = (y - P[a * 3 + 1]) / (P[b * 3 + 1] - P[a * 3 + 1]); for (let q = 0; q < 3; q++) { P.push(P[a * 3 + q] + (P[b * 3 + q] - P[a * 3 + q]) * t); N.push(N[a * 3 + q] + (N[b * 3 + q] - N[a * 3 + q]) * t); } return P.length / 3 - 1; };
  const Y = (a) => P[a * 3 + 1];
  const put = (tri, i) => { // cuts are sorted from high to low; band i lies between cuts[i] and cuts[i + 1]
    const lo = Math.min(...tri.map(Y)); if (i >= kind.length - 1 || lo >= cuts[i + 1] - 1e-6) return (out[kind[Math.min(i, kind.length - 1)]] ??= []).push(...tri);
    const c = cuts[i + 1], up = [], dn = []; for (let q = 0; q < 3; q++) { const a = tri[q], b = tri[(q + 1) % 3], A = Y(a) >= c, B = Y(b) >= c; (A ? up : dn).push(a); if (A !== B) { const n = mid(a, b, c); up.push(n); dn.push(n); } }
    for (let q = 1; q + 1 < up.length; q++) (out[kind[i]] ??= []).push(up[0], up[q], up[q + 1]);
    for (let q = 1; q + 1 < dn.length; q++) put([dn[0], dn[q], dn[q + 1]], i + 1);
  };
  for (let t = 0; t < m.I.length; t += 3) { const tri = m.I.slice(t, t + 3), hi = Math.max(...tri.map(Y)); let i = 0; while (i < kind.length - 1 && hi <= cuts[i + 1]) i++; put(tri, i); }
  return Object.fromEntries(Object.entries(out).map(([k, I]) => [k, { P, N, I }]));
};
const compact = ({ P, N, I }) => { const id = new Map(), p = [], n = [], i = I.map((v) => { if (!id.has(v)) { id.set(v, p.length / 3); p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); } return id.get(v); }); return { P: p, N: n, I: i }; };
const RAD = 5.1;
function chromosome(id, cx, seed) {
  const B = bands[id], L = B.at(-1).e, cen = B.filter((b) => b.st === 'acen' && b.n[0] === 'p').at(-1).e, r = seeded(seed * 7919 + 13); const ph = [r() * 6, r() * 6, r() * 6];
  const stalk = B.find((b) => b.st === 'stalk'), at = (y) => cen - y; // y up: position in the sequence
  const sway = (p) => 0.9 * Math.sin(p * 0.035 + ph[0]) + 0.5 * Math.sin(p * 0.09 + ph[1]);
  const width = (p) => { let w = RAD + 0.35 * Math.sin(p * 0.21 + ph[2]) - 2.3 * Math.exp(-((p - cen) ** 2) / 5); if (stalk) { const a = Math.min(p - stalk.s, stalk.e - p); w -= 3.1 / (1 + Math.exp(-(a - 0.2) * 2.4)); if (p < stalk.s) w -= 1.1; } return w; };
  const gap = (p) => (3.2 + 2.3 * (1 - Math.exp(-((p - cen) ** 2) / 30)) + 0.5 * Math.min(1, Math.abs(p - cen) / 60)) * (stalk && p < stalk.e + 2 ? 0.86 : 1);
  const rod = (side) => { const s = ph[1] * 9 + side * 31; return (x, y, z) => {
    const p = at(y), w0 = width(p < L / 2 ? Math.max(p, 1.5) : Math.min(p, L - 1.5)), c = Math.min(w0 * 0.85, stalk && p < stalk.s ? 2.2 : 9), q = Math.max(c, Math.min(L - c, p)), w = width(q);
    const X = x - cx - sway(q) - side * gap(q), Z = z - side * 0.8 * Math.sin(q * 0.05 + ph[0]), k = Math.hypot(X, Z, ((p - q) * w) / c) - w; // rounded tips
    if (k > 2.5 || k < -3) return k * 0.8;
    const a = Math.atan2(Z, X); const coil = 0.42 * Math.sin(p * 1.25 - a * side + s), kn = knobs(x * 0.8 + s, y * 0.95, z * 0.8), big = noise(x * 0.23 + s, y * 0.2, z * 0.23);
    return (k - coil - 1.25 * kn - 0.6 * big + 0.7) * 0.7; }; };
  const ya = cen + 1.6, yb = cen - L - 1.6, lim = (s) => [[cx + (s < 0 ? -15 : -3), yb, -8], [cx + (s < 0 ? 3 : 15), ya, 8]]; const kind = B.map((b) => b.st), cuts = B.map((b) => at(b.s));
  return [-1, 1].map((s) => slice(surface(rod(s), ...lim(s), 0.42), cuts, kind));
}
const parts = {}, box = {};
for (const [i, ids] of SHEETS.entries()) {
  const lists = {}; let top = 0, bottom = 0;
  ids.forEach((id, k) => { for (const o of chromosome(id, (k + 0.5) * SLOT, i * 20 + k + 1)) for (const [st, m] of Object.entries(o)) (lists[st] ??= []).push(compact(m)); const B = bands[id], cen = B.filter((b) => b.st === 'acen' && b.n[0] === 'p').at(-1).e; top = Math.max(top, cen); bottom = Math.min(bottom, cen - B.at(-1).e); });
  for (const [st, m] of Object.entries(lists)) parts[`${'abc'[i]}-${st}`] = join(m); box['abc'[i]] = [0, Math.floor(bottom) - 3, ids.length * SLOT, Math.ceil(top) + 3];
}
console.log(JSON.stringify(box)); void smin;
await write('chromosomes', parts);
