// Human chromosomes at their true relative lengths with their real G-bands → research/evidence/anatomy/shapes/karyotype.glb
//   node scripts/illustrations/shapes/karyotype.mjs
// Bands: UCSC hg38 cytoBand (https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/cytoBand.txt.gz), kept at research/evidence/cytoBand.txt.
// 1 unit = 1 Mb along the chromosome; the thickness is not to scale. Parts: <chr>-pale, <chr>-dark (bands), <chr>-gene (one highlighted place).
// `forest-pale-a|b`, `forest-dark-a|b`: all 23 pairs standing in a grove (a = one copy of every pair, b = the other).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { join, noise, place, seeded, surface, write } from './sculpt.mjs';
const F = 'research/evidence/cytoBand.txt';
if (!existsSync(F)) writeFileSync(F, gunzipSync(execFileSync('curl', ['-sL', '-m', '60', 'https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/cytoBand.txt.gz'], { maxBuffer: 1e8 })));
const bands = {}; for (const l of readFileSync(F, 'utf8').split('\n')) { const [c, a, b, , g] = l.split('\t'); if (/^chr(\d+|X|Y)$/.test(c)) (bands[c.slice(3)] ??= []).push([+a / 1e6, +b / 1e6, g]); }

/** one chromosome (one chromatid): ribbed rod, pinched at the centromere, p arm up, centred on 0; triangles sorted into parts by band */
function rod(chr, { r = 9.6, rib = 0.8, pitch = 2.5, bend = 0, step = 0.75, gene, seed = 1, scale = 1 } = {}) {
  const B = bands[chr], L = B.at(-1)[1] * scale, cen = B.filter((b) => b[2] === 'acen').map((b) => ((b[0] + b[1]) / 2) * scale).reduce((s, v, _, a) => s + v / a.length, 0), H = L / 2;
  const cx = (y) => bend * Math.sin(((y + H) / L) * Math.PI * 1.15 + 0.3);
  const d = (x, y, z) => {
    const X = x - cx(y), R = Math.hypot(X, z), a = Math.atan2(z, X), end = Math.max(Math.abs(y) - (H - r), 0);
    const w = r - 4.6 * Math.exp(-(((H - y - cen) / 4.4) ** 2)) + (gene && Math.abs(H - y - (gene[0] + gene[1]) / 2) < (gene[1] - gene[0]) / 2 ? 1.5 : 0);
    return (Math.hypot(R, end) - w - rib * Math.sin((y * 6.283) / pitch / 1.9 + a * 2 + seed) - 0.7 * noise(x * 0.3 + seed, y * 0.3, z * 0.3)) * 0.72;
  };
  const m = surface(d, [-r - 3 - Math.abs(bend), -H - 3, -r - 3], [r + 3 + Math.abs(bend), H + 3, r + 3], step);
  const cuts = [...B.map((b) => b[1] * scale), ...(gene ?? [])].map((v) => H - v);
  for (let i = 1; i < m.P.length; i += 3) for (const c of cuts) if (Math.abs(m.P[i] - c) < step * 0.52) m.P[i] = c;
  const part = (y) => { const mb = H - y; if (gene && mb > gene[0] && mb < gene[1]) return 'gene'; const g = B.find((b) => mb >= b[0] * scale && mb < b[1] * scale)?.[2] ?? 'gneg'; return /gpos(50|75|100)|gvar/.test(g) ? 'dark' : 'pale'; };
  const out = { pale: [], dark: [], gene: [] };
  for (let i = 0; i < m.I.length; i += 3) out[part((m.P[m.I[i] * 3 + 1] + m.P[m.I[i + 1] * 3 + 1] + m.P[m.I[i + 2] * 3 + 1]) / 3)].push(m.I[i], m.I[i + 1], m.I[i + 2]);
  return { L, ...Object.fromEntries(Object.entries(out).map(([k, I]) => [k, compact(m, I)])) };
}
function compact(m, I) { const id = new Map(), P = [], N = []; const J = I.map((v) => { let k = id.get(v); if (k === undefined) { k = id.size; id.set(v, k); P.push(...m.P.slice(v * 3, v * 3 + 3)); N.push(...m.N.slice(v * 3, v * 3 + 3)); } return k; }); return { P, N, I: J }; }

const parts = {};
// the gene is marked with a band wide enough to be seen (12–14 Mb) around its real place (hg38): HTT 3.1 Mb, HBB 5.2 Mb, F8 154.9 Mb
for (const [chr, o] of Object.entries({ 4: { gene: [0, 13], bend: 2.2 }, 11: { gene: [0, 12], bend: -1.8 }, X: { gene: [142.5, 156.1], bend: 2 }, Y: { bend: 1, r: 9 } })) { const c = rod(chr, o); for (const k of ['pale', 'dark', 'gene']) if (c[k].I.length) parts[`chr${chr}-${k}`] = c[k]; }
{ // a grove: 23 pairs in staggered rows, tallest at the back
  const r = seeded(29), pale = [[], []], dark = [[], []]; const ids = [...Array.from({ length: 22 }, (_, i) => String(i + 1)), 'X'];
  const order = [9, 3, 14, 1, 19, 6, 11, 21, 4, 16, 2, 8, 20, 5, 13, 'X', 22, 7, 17, 10, 15, 12, 18].map(String); if (new Set(order).size !== ids.length) throw new Error('order');
  order.forEach((chr, i) => { const row = [0, 2, 1][i % 3], x = (i - 11) * 40 + 6 * (r() - 0.5), z = row * -52 + 8 * (r() - 0.5); for (const s of [0, 1]) { const c = rod(chr, { r: 7.4, rib: 1, pitch: 2.2, step: 1.5, bend: (r() - 0.5) * 6, seed: i * 2 + s }); const at = [x + (s ? 9.5 : -9.5), c.L / 2 + 4 * r(), z + (s ? 3 : -3)], tilt = [0, r() * 360, (s ? -1 : 1) * (1 + 2.5 * r())]; pale[s].push(place(c.pale, at, tilt)); dark[s].push(place(c.dark, at, tilt)); } });
  for (const s of [0, 1]) { parts[`forest-pale-${'ab'[s]}`] = join(...pale[s]); parts[`forest-dark-${'ab'[s]}`] = join(...dark[s]); }
}
await write('karyotype', parts);
