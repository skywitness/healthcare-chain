/**
 * A coronary artery cut open along its length, lying in fat on the heart muscle (artery-plaque). One world for every step:
 * healthy on the left, a fatty streak, then a plaque that is whole (`ok`; `well` is the same vessel without any of it), torn and closed by a clot (`torn`), or pressed
 * aside by a stent (`stent`). Units are drawing units; `s` runs along the vessel from its left end. Cells are drawn far too
 * large next to the wall (a real coronary artery is 3–4 mm wide, a red cell 7–8 µm).
 *   node scripts/illustrations/shapes/artery-wall.mjs [base|well|ok|torn|stent|block …]  → shapes/artery-<name>.glb
 *   node scripts/illustrations/shapes/artery-wall.mjs pack [ap-whole ap-clot …]      → photographs the views in views/artery-plaque.json,
 *     closes hairline cracks between the layers and saves src/assets/anatomy/<id>-light.avif, <id>-dark.avif at the sizes in PACK
 *     (--png: reuse the pictures already in $SCENEPACK_TMP, default .astro/scenepack)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tube, write } from './sculpt.mjs';
import { balls, merge } from './worldkit.mjs';
import { place } from './sculpt.mjs';
import { ball, bump, clamp, fbm, keep as cutAlong, lumpyCell, noise, nucleus, seeded, sheet, step01, voronoi } from './tissue-kit.mjs';

const keep = (m, ...f) => cutAlong({ ...m, S: m.S ?? [] }, ...f), PI = Math.PI;
export const X0 = -590, LONG = 1560, OPEN = 150, BLOCK = 235; // left end, length, where the window and the tissue block begin
/** plaque amount 0…1 and fatty streak */
const G = (s) => step01(590, 780, s) * (1 - step01(930, 1110, s)), F = (s) => step01(385, 470, s) * (1 - step01(600, 740, s));
const PRESS = { well: 0, ok: 1, torn: 1, stent: 0.2, base: 1 };
/** the wall at s: lumen, inner elastic layer, muscle layer, outer layer → circles [centre y, radius] */
const wall = (s, st) => { const well = st === 'well' ? 0 : 1, g = G(s) * well, q = g * PRESS[st], f = F(s) * (1 - g) * well; const rl = 118 - 78 * q - 31 * f - (st === 'stent' ? 4 * g : 0), b = st === 'stent' ? 26 * g : 14 * g; return { g, f, L: [118 - 6 * q - rl, rl], I: [-b, 124 + b], M: [-b * 0.6, 164 + b * 0.6], A: [-b * 0.5, 190 + b * 0.5] }; };
/** roughness of the outside of the vessel at angle f */
const rough = (s, f) => 3.6 * fbm(s * 0.012, f * 9, 3, 3) + 1.5 * Math.sin(f * 60 + 5 * noise(s * 0.012, f * 5, 7));
const capT = (s) => 16 - 8 * bump(s, 742, 30), TEAR = 742, tear = (s, y = 0) => Math.abs(s - TEAR - 3 * noise(y * 0.1, 2, 5)) - 21 - 4 * noise(s * 0.05, y * 0.12, 9);
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + (h * h * k) / 4; };
const rnd0 = seeded(4711);
/* seeds of the round-cut muscle cells: [s, depth × 2.2], bottom wall at s + 9000 */
const smc = []; for (const o of [0, 9000]) for (let r = 0; r < 5; r++) for (let s = -20; s < LONG + 30; s += 22) smc.push([o + s + (r % 2) * 11 + 5 * (rnd0() - 0.5), (4 + r * 9.6 + 2 * (rnd0() - 0.5)) * 2.2]); const vs = voronoi(smc, 26);
const lining = []; for (let x = -80; x < LONG + 80; x += 58) for (let k = -14; k < 15; k++) lining.push([x + (k % 2) * 29 + 14 * (rnd0() - 0.5), (k * 21 + 5 * (rnd0() - 0.5)) * 2.4]); const vl = voronoi(lining, 60);
/** relief of the cobbled lining at arc length a */
const cobble = (s, a) => { const c = vl(s + 5 * noise(a * 0.1, s * 0.04, 1), (a + 3 * noise(s * 0.08, a * 0.07, 4)) * 2.4); return 1.6 * (1 - Math.exp(-Math.max(c.e, 0) / 2.4)) + 4.2 * Math.exp(-((c.d / 15) ** 2)); };
const disc = (R) => ball((x, y, z) => { const q = Math.hypot(x, z), k = 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.16 + 1.3 * q * q - 0.55 * q ** 4) * 1.9; return [x * R, Math.sign(y) * Math.max(k, 0.02) * R, z * R]; }, 4);
const RBC = disc(15), W = (s) => X0 + s;
const spindle = (l, w, t = w) => ball((u, v, q) => { const k = 1 - 0.8 * Math.abs(u) ** 1.3; return [u * l, v * w * k, q * t * k]; }, 4);
/** foam cell: a macrophage stuffed with fat droplets */
const foam = (R, seed) => { const r = seeded(seed * 97 + 5), D = Array.from({ length: 64 }, () => { const u = 2 * r() - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u); return [q * Math.cos(a), u, q * Math.sin(a), 0.05 + 0.06 * r()]; }); return ball((x, y, z) => { let b = 0; for (const [a, c, d, w] of D) { const t = (1 - (x * a + y * c + z * d)) / w; if (t < 1) b = Math.max(b, Math.sqrt(1 - t) * Math.sqrt(w)); } return R * (0.86 + 0.62 * b) * (1 + 0.08 * noise(x * 1.4 + seed, y * 1.4, z * 1.4)); }, 5); };
/** spiky activated platelet */
const platelet = (R, seed) => { const r = seeded(seed * 31 + 3), D = Array.from({ length: 7 }, () => { const a = r() * 6.283, u = 0.9 * (r() - 0.5), q = Math.sqrt(1 - u * u); return [q * Math.cos(a), u, q * Math.sin(a), 0.5 + 0.7 * r()]; }); return ball((x, y, z) => { let b = 1 + 0.12 * noise(x * 2.5 + seed, y * 2.5, z * 2.5); for (const [a, c, d, l] of D) b += l * Math.exp(-(1 - (x * a + y * c + z * d)) / 0.02); return [x * R * b, y * R * 0.55 * b, z * R * b]; }, 4); };
/** LDL: a fat ball with a protein belt */
const LDL = { core: ball((x, y, z) => 1 + 0.045 * noise(x * 9, y * 9, z * 9), 3), belt: tube(Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 2 * PI * 1.6, u = 0.55 * Math.sin(a * 1.25 + 0.4), q = Math.sqrt(1 - u * u); return [q * Math.cos(a), u, q * Math.sin(a), 0.15]; }), 6, 2) };
const ldl = (L, R = 6) => [merge(...L.map(([x, y, z], i) => place(LDL.core, [x, y, z], [i * 47, i * 71, 0], R))), merge(...L.map(([x, y, z], i) => place(LDL.belt, [x, y, z], [i * 47, i * 71, i * 23], R)))];

/** everything of the cut wall between s0 and s1 in state st */
function slice(st, s0, s1, parts) {
  const at = (x, y) => { const s = x - X0, w = wall(s, st), a = Math.abs(y - w.L[0]) - w.L[1], i = Math.abs(y - w.I[0]) - w.I[1], m = Math.abs(y - w.M[0]) - w.M[1], o = Math.abs(y - w.A[0]) - w.A[1] - rough(s, y < w.L[0] ? -PI / 2 : PI / 2) - 1, low = y < w.L[0]; const e = cobble(s, (low ? -PI / 2 : PI / 2) * Math.max(w.L[1], 60)); return { s, w, a, i, m, o, low, e }; };
  // the soft core of the plaque: under the cap, above the elastic layer
  const core = (q, y) => { if (!q.low || q.w.g < 0.12) return 40; const k = PRESS[st] < 1 ? 0.45 : 1, n = 5 * noise(q.s * 0.03, y * 0.03, 8) + 2.4 * noise(q.s * 0.09, y * 0.09, 4); return smax(smax(capT(q.s) * (0.4 + 0.6 * k) - q.a, 15 * k + q.i, 8), smax(676 - q.s, q.s - 1000, 8), 12) + n * k; };
  const gone = (q, y) => (st === 'torn' && q.low ? Math.max(tear(q.s, y), q.a - capT(q.s) - 5) : 9);
  const Z = (x, y) => {
    const q = at(x, y); let z = 0;
    if (q.a < 4) z = 1.8 - 0.12 * (q.a + q.e / 2 - 2) ** 2;
    else if (q.i < -5) { const wave = Math.sin(q.a * 0.75 + 5 * noise(q.s * 0.012, y * 0.02, 2)); z = -3 + 1.1 * wave + 1.2 * noise(x * 0.05, y * 0.12, 6); const c = core(q, y); if (c < 0) z = -3 - 5 * step01(0, -9, c) + 3.4 * fbm(x * 0.07, y * 0.07, 5, 3) + 1.6 * noise(x * 0.3, y * 0.3, 2); if (st === 'torn' && q.low) z -= 16 * step01(8, -10, tear(q.s, y)) * step01(30, -8, c); }
    else if (q.i < 1) z = 2.6 - 0.5 * (q.i + 2) ** 2;
    else if (q.m < 0) { const c = vs(q.s + (q.low ? 9000 : 0), (q.i * 40 * 2.2) / Math.max(20, q.i - q.m)); z = 0.5 - 6 * (Math.exp(-Math.max(c.e, 0) / 2.2) - 0.25) - 1; }
    else if (q.m < 3) z = 1.6;
    else z = -3 + 2.6 * fbm(x * 0.016 + 3, (q.m + 40 * (q.low ? 1 : 0)) * 0.2, 3, 3) - 0.05 * Math.max(0, q.m) + 0.9 * Math.sin(q.m * 0.9 + 4 * noise(x * 0.01, y * 0.04, 1));
    return z;
  };
  const S = sheet((x, y) => { const s = x - X0, w = wall(s, st), ny = 3 * Math.sin(s * 0.23); void ny; void w; return [x, y, Z(x, y)]; }, (x, y) => { const q = at(x, y), wv = 1.6 * Math.sin(q.s * 0.34) * (q.low ? 1 : -1); return [q.a + q.e, q.i + wv + 4, q.i + wv - 1.2, q.m, q.o, core(q, y), gone(q, y), q.a - 4 - 9 * (1 - step01(9, 17, q.a - q.i))]; }, [W(s0), W(s1)], [-222, 200], 1.15);
  const k = (...f) => cutAlong(S, ...f), here = (s) => -s(6);
  parts['cut-lining'] = k((s) => -s(0), (s) => s(7), (s) => s(1), here); parts['cut-intima'] = k((s) => -s(7), (s) => s(1), (s) => -s(5), here); parts['cut-core'] = k((s) => s(5), (s) => s(1));
  parts['cut-elastic'] = k((s) => -s(1), (s) => s(2)); parts['cut-media'] = k((s) => -s(2), (s) => s(3)); parts['cut-outer'] = k((s) => -s(3), (s) => s(4));
  // nuclei of the round-cut muscle cells and of the lining
  const N = [], E = [], small = nucleus(5.2, 2.9, 3.4, 3, 0.05, 2), flat = nucleus(9.5, 2.7, 5, 4, 0.04, 3);
  smc.forEach(([o, t], i) => { const low = o > 8000, s = o - (low ? 9000 : 0); if (s < s0 || s >= s1 || t / 2.2 > 38) return; const w = wall(s, st), a = low ? w.I[0] - w.I[1] : w.I[0] + w.I[1], b = low ? w.M[0] - w.M[1] : w.M[0] + w.M[1]; N.push(place(small, [W(s), a + ((b - a) * t) / 88, -1.5], [0, 0, 20 * noise(i, 1, 2)])); });
  for (let s = 24; s < LONG; s += 47) for (const low of [0, 1]) { if (s < s0 || s >= s1 || (st === 'torn' && low && tear(s) < 10)) continue; const y = (q) => { const w = wall(q, st); return low ? w.L[0] - w.L[1] + 1.6 : w.L[0] + w.L[1] - 1.6; }; E.push(place(flat, [W(s), y(s), 0.8], [0, 0, (Math.atan2(y(s + 4) - y(s - 4), 8) * 180) / PI])); }
  parts['nuclei-media'] = merge(...N); parts['nuclei-lining'] = merge(...E);
  // the lining of the back half
  const L = sheet((s, f) => { const w = wall(s, st), [c, r] = w.L, lift = st === 'torn' && f < 0.2 ? 7 * Math.exp(-((tear(s, f * 60) - 2) ** 2) / 90) * step01(0.2, -0.5, f) : 0, q = r - cobble(s, f * Math.max(r, 60)) - lift; return [W(s), c + q * Math.sin(f), -q * Math.cos(f)]; }, (s, f) => [st === 'torn' ? Math.max(tear(s, f * 60), (f + 0.55 + 0.2 * noise(s * 0.05, f * 3, 7)) * 40) : 9], [s0, s1], [-PI / 2, PI / 2], 1.7, PI / 210);
  parts.lining = cutAlong(L, (s) => -s(0));
  if (st === 'torn') parts.hollow = sheet((s, f) => { const [c, r] = wall(s, st).L, q = r + 15 + 3 * fbm(s * 0.06, f * 5, 2, 3); return [W(s), c + q * Math.sin(f), -q * Math.cos(f)]; }, null, [705, 780], [-PI / 2, -0.1], 1.6, PI / 160);
}
const tilt = (s, st, low = 1) => { const y = (q) => { const w = wall(q, st); return low ? w.L[0] - w.L[1] : w.L[0] + w.L[1]; }; return (Math.atan2(y(s + 6) - y(s - 6), 12) * 180) / PI; };

/** plaque content: foam cells, crystals, droplets, chalk, cells and fibres of the cap */
function filling(st, parts) {
  const r = seeded(st === 'stent' ? 77 : 55), F0 = [], FN = [], C = [], D = [], K = [], S = [], SN = [], own = [], flat = PRESS[st] < 1;
  const y0 = (s) => { const w = wall(s, st); return [w.I[0] - w.I[1], w.L[0] - w.L[1]]; };
  const free = (x, y, d) => own.every((o) => Math.hypot(o[0] - x, o[1] - y) > d + o[2]);
  // foam cells crowd at the shoulders and around the core
  for (let i = 0; i < 1500 && F0.length < (flat ? 26 : 52); i++) { const s = 612 + 470 * r(), [a, b] = y0(s), R = (flat ? 10 : 12.5) + 4.5 * r(), y = a + 8 + R + (b - a - capT(s) - 8 - 2 * R) * r(); if (b - a - capT(s) - 8 < 2 * R || (s > 706 && s < 965 && y > a + 26 + 12 * r() && y < b - capT(s) - 24 && !flat)) continue; if (st === 'torn' && Math.abs(s - TEAR) < 34 && y > a + 60) continue; if (!free(s, y, R * 0.92)) continue; own.push([s, y, R * 0.92]); F0.push(place(foam(R, i), [W(s), y, -3 + 3 * r()], [0, 0, 360 * r()])); if (F0.length % 2) FN.push(place(nucleus(R * 0.42, R * 0.3, R * 0.3, i, 0.08, 3), [W(s) + R * 0.35 * (r() - 0.5), y + R * 0.3 * (r() - 0.5), R * 0.82], [0, 0, 180 * r()])); }
  // cholesterol crystals: thin needles and plates in the core
  for (let i = 0; i < 900 && C.length < (flat ? 26 : 44); i++) { const s = 705 + 270 * r(), [a, b] = y0(s), y = a + 24 + (b - a - capT(s) - 44) * r(), l = (flat ? 9 : 14) + 16 * r(), an = 180 * r(); if (b - a < 60 || y > b - capT(s) - 14 || !free(s, y, 6) || (st === 'torn' && Math.abs(s - TEAR) < 30 && y > a + 66)) continue; C.push(place(ball((x, u, z) => { const k = 1 - 0.9 * Math.abs(x) ** 3; return [x * l, Math.sign(u) * Math.min(Math.abs(u), 0.5) * 3.2 * k, Math.sign(z) * Math.min(Math.abs(z), 0.5) * 12 * k]; }, 3), [W(s), y, -3 + 5 * r()], [50 * (r() - 0.5), 60 * (r() - 0.5), an])); }
  for (let i = 0; i < 2600 && D.length < (flat ? 220 : 430); i++) { const s = 690 + 300 * r(), [a, b] = y0(s), R = 1.6 + 3.8 * r() ** 2, y = a + 18 + (b - a - capT(s) - 24) * r(); if (y > b - capT(s) - 4 || b - a < 44) continue; D.push([W(s), y, -8 + 6 * r(), R]); }
  for (let i = 0; i < 26; i++) { const s = 850 + 95 * r(), [a] = y0(s), y = a + 15 + 16 * r(); K.push(place(ball((x, u, z) => 4 + 5 * Math.abs(fbm(x * 1.8 + i, u * 1.8, z * 1.8, 3)) + 3.4 * r() * 0, 4), [W(s), y, -3 + 5 * r()], [0, 0, 90 * r()])); }
  // cap: muscle cells that moved in, lying along the surface
  for (let s = 640; s < 1090; s += 23) { const [a, b] = y0(s), t = capT(s); if (b - a < 24 || (st === 'torn' && tear(s) < 16)) continue; for (const d of t > 13 ? [6.6, 12.6] : [6]) { const x = s + (d > 8 ? 11 : 0), q = y0(x)[1]; S.push(place(spindle(14, 2.7, 3.6), [W(x), q - d, -0.4], [0, 0, tilt(x, st)])); SN.push(place(nucleus(4.6, 1.7, 2.2, x, 0.03, 3), [W(x), q - d, 1.8], [0, 0, tilt(x, st)])); } }
  parts.foam = merge(...F0); parts['foam-nuclei'] = merge(...FN); parts.crystals = merge(...C); parts.droplets = balls(D, 2); parts.chalk = merge(...K); parts['cap-cells'] = merge(...S); parts['cap-nuclei'] = merge(...SN);
}
/** red cells drifting between s0 and s1 */
function stream(s0, s1, n, st, seed, deep = 0.92) { const r = seeded(seed), O = [], own = []; for (let i = 0; i < 6000 && O.length < n; i++) { const s = s0 + (s1 - s0) * r(), [c, R] = wall(s, st).L, a = 2 * PI * r(), q = (R - 19) * Math.sqrt(r()), y = c + q * Math.sin(a), z = Math.min(6, q * Math.cos(a)) * deep; if (R < 24 || own.some((o) => Math.hypot(o[0] - s, o[1] - y, (o[2] - z) * 0.8) < 25)) continue; own.push([s, y, z]); O.push(place(RBC, [W(s), y, z], [360 * r(), 0, 360 * r()])); } return merge(...O); }

/* ── pictures: [KB per file, what is see-through: 'none' (the scene fills the frame), 'around' (only from the edge inwards) or 'keep', width, crop] ── */
const PACK = { 'ap-whole': [104, 'around'], 'ap-healthy': [76, 'around'], 'ap-streak': [116, 'none'], 'ap-plaque': [80, 'none'], 'ap-clot': [90, 'none'], 'ap-stent': [80, 'none'], 'ap-muscle': [42, 'none'], 'ap-liver': [98, 'keep'], 'ap-heart': [48, 'keep'], 'ap-heart-pale': [20, 'keep', 0, [330, 780, 550, 510]], 'ap-chest': [26, 'keep', 800] };
/** cracks of a pixel or two between the layers show the page behind: fill them with the colour of tissue */
function seal({ data: D, info: { width: w, height: h } }, mode, flesh) { const out = new Uint8Array(w * h); if (mode === 'around') { const Q = [], ask = (i) => { if (!out[i] && D[i * 4 + 3] < 12) { out[i] = 1; Q.push(i); } }; for (let x = 0; x < w; x++) { ask(x); ask((h - 1) * w + x); } for (let y = 0; y < h; y++) { ask(y * w); ask(y * w + w - 1); } while (Q.length) { const i = Q.pop(), x = i % w; if (x) ask(i - 1); if (x < w - 1) ask(i + 1); if (i >= w) ask(i - w); if (i < w * (h - 1)) ask(i + w); } } for (let i = 0; i < w * h; i++) { const a = D[i * 4 + 3]; if (a === 255 || out[i]) continue; const x = i % w; if (mode === 'around' && [-2, -1, 1, 2].some((d) => (x + d >= 0 && x + d < w && out[i + d]) || out[i + d * w])) continue; for (let k = 0; k < 3; k++) D[i * 4 + k] = (D[i * 4 + k] * a + flesh[k] * (255 - a)) / 255; D[i * 4 + 3] = 255; } return D; }
async function pack(args) {
  const sharp = createRequire(import.meta.url)('sharp'), ids = args.filter((a) => !a.startsWith('--')), list = ids.length ? ids : Object.keys(PACK), tmp = process.env.SCENEPACK_TMP ?? '.astro/scenepack'; mkdirSync(tmp, { recursive: true });
  if (!args.includes('--png')) execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...list, '--png', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
  for (const id of list) for (const theme of ['light', 'dark']) {
    const [kb, mode, width, crop] = PACK[id]; let raw = await sharp(`${tmp}/${id}-${theme}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); if (mode !== 'keep') seal(raw, mode, theme === 'light' ? [226, 158, 148] : [128, 78, 84]);
    let im = sharp(raw.data, { raw: raw.info }); if (crop) im = im.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] }); if (width) im = im.resize(width); if (mode === 'none') im = im.removeAlpha(); const png = await im.png({ compressionLevel: 1 }).toBuffer(), file = `src/assets/anatomy/${id}-${theme}.avif`;
    let lo = 18, hi = 66; while (hi - lo > 2) { const q = Math.round((lo + hi) / 2); (await sharp(png).avif({ quality: q, effort: 2 }).toBuffer()).length <= kb * 1024 ? (lo = q) : (hi = q); } await sharp(png).avif({ quality: lo, effort: 5 }).toFile(file); console.log(`${id}-${theme} q${lo} ${Math.round(statSync(file).size / 1024)} KB`);
  }
}

const want = process.argv.slice(2), go = (n) => !want.length || want.includes(n);
if (process.argv[1].endsWith('artery-wall.mjs') && want[0] === 'pack') await pack(want.slice(1));
else if (process.argv[1].endsWith('artery-wall.mjs')) {
if (go('base')) {
  const P = {};
  // the closed front of the first piece, its outside, and the cut end
  const outer = (s, f) => 190 + 7 * G(s) * step01(0, -1, Math.sin(f)) + rough(s, f);
  P.outside = merge(sheet((s, f) => { const R = outer(s, f); return [W(s), R * Math.sin(f), R * Math.cos(f)]; }, null, [0, OPEN], [-PI / 2 - 0.05, PI / 2 + 0.05], 1.6, PI / 260), sheet((s, f) => { const R = outer(s, f); return [W(s), R * Math.sin(f), R * Math.cos(f)]; }, null, [0, LONG], [PI / 2, (3 * PI) / 2], 2.6, PI / 130));
  P['lining-front'] = sheet((s, f) => { const q = 118 - cobble(s, f * 118); return [W(s), q * Math.sin(f), -q * Math.cos(f)]; }, null, [0, OPEN], [PI / 2, (3 * PI) / 2], 1.8, PI / 200);
  const ring = sheet((f, q) => { let z = 0; const i = q - 124; if (i < 0) z = 1; else if (i < 4) z = 3; else if (i < 40) { z = 1.6 * Math.sin(i * 0.68 + 1.4 * noise(f * 9, i * 0.05, 3)) + 2 * noise(f * 26, i * 0.4, 5); } else z = 2.8 * fbm(f * 6, i * 0.2, 4, 3) + 0.8 * Math.sin(i * 0.9 + 3 * noise(f * 8, i * 0.05, 1)); return [W(0) - z, q * Math.sin(f), q * Math.cos(f)]; }, (f, q) => [q - 124, q - 128.5 - 1.5 * Math.sin(f * 90), q - 164, q - outer(0, f)], [0, 2 * PI], [111, 200], PI / 420, 1.1, true);
  P['end-intima'] = cutAlong(ring, (s) => s(0)); P['end-elastic'] = cutAlong(ring, (s) => -s(0), (s) => s(1)); P['end-media'] = cutAlong(ring, (s) => -s(1), (s) => s(2)); P['end-outer'] = cutAlong(ring, (s) => -s(2), (s) => s(3));
  { const N = [], n = nucleus(1.6, 1.9, 7, 5, 0.03, 2); for (let r = 0; r < 4; r++) for (let k = 0; k < 40 + 4 * r; k++) { const f = ((k + (r % 2) / 2) / (40 + 4 * r)) * 2 * PI, q = 133 + 9 * r; N.push(place(n, [W(0) - 2.6, q * Math.sin(f), q * Math.cos(f)], [(-f * 180) / PI, 0, 0])); } P['end-nuclei'] = merge(...N); }
  // little vessels that feed the wall itself
  { const V = [], on = (s, f, r) => { const R = outer(s, f) + r * 0.5; return [W(s), R * Math.sin(f), R * Math.cos(f), r]; }; const run = (a, b, r0, r1, w) => tube(Array.from({ length: 22 }, (_, i) => { const t = i / 21; return on(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + w * Math.sin(t * 9 + a[0]) * 0.05, r0 + (r1 - r0) * t); }), 10, 3); V.push(run([4, 0.62], [160, 0.95], 4.6, 3.4, 1), run([52, 0.72], [150, 0.28], 3, 1.8, 1.4), run([88, 0.5], [156, 0.05], 2.2, 1.2, 1), run([4, -0.5], [156, -0.24], 3.6, 2.6, 1.6), run([70, -0.36], [152, -0.85], 2.4, 1.3, 1)); P.vasa = merge(...V); P['vasa-blue'] = merge(run([4, 0.5], [158, 0.8], 5, 4, 1.2), run([4, -0.66], [150, -0.5], 4, 3, 1.4)); }
  // the streak: LDL gets in, monocytes follow, foam cells form
  const y = (s, d) => { const w = wall(s, 'base'); return w.L[0] - w.L[1] - d; };
  const r = seeded(21), fr = [], ox = []; for (let i = 0; i < 900 && fr.length < 46; i++) { const s = 235 + 330 * r(), z = -70 * r() ** 1.6 + 4, d = -(12 + 70 * r() ** 1.5), p = [W(s), y(s, d) + 0.3 * -z * 0.6, z]; if (fr.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > 17)) fr.push(p); }
  fr.push([W(418), y(418, 2), 4], [W(424), y(424, -9), 5], [W(414), y(414, 13), 3]); for (const [s, d] of [[433, 13], [446, 24], [455, 10], [476, 32], [480, 12], [519, 29], [523, 11], [552, 12], [566, 31], [592, 30], [609, 13]]) ox.push([W(s), y(s, d), 2]);
  [P.ldl, P['ldl-belt']] = ldl(fr, 5.6); [P['ldl-ox'], P['ldl-ox-belt']] = ldl(ox, 5.6);
  P.monocyte = merge(place(lumpyCell(20, 12, 6, 5, 0.06), [W(330), y(330, -26), -14]), place(lumpyCell(19, 19, 6, 6, 0.06), [W(392), y(392, -23), -30]), place(lumpyCell(20, 25, 6, 8, 0.05), [W(300), y(300, -104), -40]));
  { // one squeezes through the lining, one is already inside with arms out
    const s = 498, a = y(s, 0), m = ball((x, u, z) => { const w = 1 - 0.52 * Math.exp(-((u + 0.02) ** 2) / 0.05), n = 1 + 0.12 * noise(x * 2.2, u * 2.2, z * 2.2); return [x * 17 * w * n, u * 31 * n, z * 14 * w * n]; }, 6); P.through = place(m, [W(s), a - 1, 3], [0, 0, -14]); P['through-nucleus'] = place(ball((x, u, z) => { const w = 1 - 0.5 * Math.exp(-((u + 0.12) ** 2) / 0.06), n = 1 + 0.1 * noise(x * 2 + 4, u * 2.4, z * 2); return [x * 7.6 * w * n, u * 16 * n, z * 6 * w * n]; }, 5), [W(s) - 1.6, a - 2, 10.6], [0, 0, -14]); }
  const M = [], MN = []; for (const [s, d, R, k] of [[463, 22, 10.5, 3], [539, 22, 12.5, 7]]) { M.push(place(lumpyCell(R, k, 6, 9, 0.07), [W(s), y(s, d), 0])); MN.push(place(nucleus(5, 4, 3.4, k, 0.1, 3), [W(s), y(s, d), R * 0.95])); } P.macrophage = merge(...M); P['macrophage-nuclei'] = merge(...MN);
  const Fo = [], Fn = []; [[566, 15, 11], [584, 27, 11.5], [591, 9, 8.5], [560, 33, 7.5]].forEach(([s, d, R], i) => { Fo.push(place(foam(R, i + 3), [W(s), y(s, d), -1], [0, 0, 80 * i])); Fn.push(place(nucleus(R * 0.4, R * 0.3, R * 0.3, i, 0.08, 3), [W(s) - 1, y(s, d) + 1, R * 0.86], [0, 0, 50 * i])); }); P.foam = merge(...Fo); P['foam-nuclei'] = merge(...Fn);
  P.red = stream(-10, 640, 74, 'base', 33); P['red-far'] = stream(1010, LONG, 58, 'ok', 91);
  await write('artery-base', P);
}
if (go('block')) { // the ground the vessel lies in: fat under the outer skin of the heart, muscle below, with the branches that feed it
  const P = {}, B0 = BLOCK, TOP = -250, LOW = -900, r = seeded(303), rows = 17, yk = (k, s) => TOP - 20 - 40 * k + 8 * Math.sin(0.006 * s + k * 1.7) + 4 * Math.sin(0.017 * s + k * 2.9);
  const links = Array.from({ length: 60 }, () => { const k = Math.floor(r() * (rows - 1)), s = B0 + (LONG - B0) * r(), d = r() < 0.5 ? 1 : -1; return [s, k, s + d * (90 + 60 * r()), k + 1]; });
  const discs = Array.from({ length: rows }, () => { const L = []; for (let s = B0 + 200 * r(); s < LONG; s += 170 + 130 * r()) L.push(s); return L; });
  const fib = (s, y) => { let h = -1, k0 = 0; const k = Math.round((TOP - 20 - y) / 40); for (let q = k - 1; q <= k + 1; q++) if (q >= 0 && q < rows) { const t = (y - yk(q, s)) / 21.5; const v = 1 - t * t; if (v > h) { h = v; k0 = q; } } for (const [a, ka, b, kb] of links) { if (s < Math.min(a, b) - 24 || s > Math.max(a, b) + 24 || Math.abs((ka + 0.5) - (TOP - 20 - y) / 40) > 1.2) continue; const ya = yk(ka, a), yb = yk(kb, b), dx = b - a, dy = yb - ya, t = clamp(((s - a) * dx + (y - ya) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(s - a - dx * t, y - ya - dy * t) / 17, v = (1 - d * d) * 0.9; if (v > h) h = v; } return [h, k0]; };
  const dead = (s, y) => s - 905 - 55 * noise(s * 0.006, y * 0.006, 4) - 14 * noise(s * 0.03, y * 0.03, 6) - 0.25 * (TOP - y);
  const S = sheet((x, y) => { const s = x - X0, [h, k] = fib(s, y), d = Math.min(...discs[k].map((q) => Math.abs(q + 2.4 * Math.sign(Math.sin(y * 0.8)) - s))); const z = h > 0 ? 15 * Math.sqrt(h) + 0.75 * Math.sin(s * 0.97 + 2.2 * noise(s * 0.01, y * 0.05, k)) * step01(0, 0.25, h) + (d < 3 ? 1.4 : 0) : -2; return [x, y, z - 16]; }, (x, y) => { const s = x - X0, [h, k] = fib(s, y), d = Math.min(...discs[k].map((q) => Math.abs(q + 2.4 * Math.sign(Math.sin(y * 0.8)) - s))); return [h > 0.12 ? d - 2.2 : 3, dead(s, y)]; }, [W(B0 - 6), W(LONG)], [LOW, TOP], 1.7);
  P.muscle = cutAlong(S, (s) => -s(0), (s) => s(1)); P['muscle-far'] = cutAlong(S, (s) => -s(0), (s) => -s(1)); P.discs = cutAlong(S, (s) => s(0));
  const n = nucleus(10, 4.6, 4, 8, 0.04, 3), N = [], NF = []; for (let k = 0; k < rows; k++) for (let i = 0; i < discs[k].length; i++) { const s = discs[k][i] + 95; if (s > LONG) continue; (dead(s, yk(k, s)) > 0 ? NF : N).push(place(n, [W(s), yk(k, s) + 2, -1.6])); } P.nuclei = merge(...N); P['nuclei-far'] = merge(...NF);
  // the cut end of the muscle: fibres seen from the front
  { const seeds = []; for (let j = 0; j < 20; j++) for (let i = -1; i < 8; i++) seeds.push([-236 + 36 * i + (j % 2) * 18 + 8 * (r() - 0.5), LOW + 34 * j + 8 * (r() - 0.5)]); const v = voronoi(seeds, 40); P['muscle-end'] = sheet((z, y) => { const c = v(z, y); return [W(B0) - 6 * (1 - Math.exp(-Math.max(c.e, 0) / 3)) - 0.7 * noise(z * 0.5, y * 0.5, 2), y, z]; }, null, [-240, 2], [LOW, TOP], 1.6, 1.6); P['end-dots'] = merge(...seeds.filter((q) => q[0] > -238 && q[0] < -6 && q[1] < TOP - 6).map(([z, y], i) => place(nucleus(3, 5, 5.6, i, 0.06, 2), [W(B0) - 6, y, z]))); }
  // branches: one leaves before the narrow place, one after it
  const br = (L) => merge(...L.map((p) => tube(p.map(([s, y, z, q]) => [W(s), y, z, q]), 18, 8)));
  P['branch-near'] = br([[[330, -184, -36, 22], [334, -199, -10, 24], [338, -224, 2, 24], [352, -290, 16, 21], [400, -380, 14, 17], [470, -470, 11, 13], [560, -560, 8, 9], [640, -680, 6, 6]], [[352, -300, 14, 14], [330, -390, 11, 11], [345, -500, 9, 8], [320, -640, 6, 6]], [[405, -390, 12, 11], [500, -400, 9, 9], [610, -430, 8, 6.5], [720, -420, 6, 5]], [[480, -480, 9, 8], [470, -580, 7, 6.5], [500, -720, 5, 5]]]);
  P['branch-far'] = br([[[1150, -186, -36, 22], [1154, -201, -10, 24], [1158, -228, 2, 24], [1168, -300, 16, 21], [1130, -390, 14, 17], [1070, -480, 11, 13], [1010, -590, 8, 9], [980, -720, 6, 6]], [[1160, -320, 14, 14], [1230, -400, 11, 11], [1320, -450, 9, 8], [1440, -520, 6, 6]], [[1130, -390, 12, 11], [1040, -400, 9, 9], [960, -440, 7, 6], [900, -520, 5, 4.5]], [[1230, -400, 10, 9], [1250, -520, 8, 7], [1300, -640, 6, 5.5], [1290, -800, 5, 4.5]]]);
  const near = [], farC = []; for (let i = 0; i < 74; i++) { const k = Math.floor(r() * (rows - 1)), s = B0 + 10 + (LONG - B0 - 260) * r(), l = 130 + 170 * r(), m = Math.ceil(l / 26), p = []; for (let j = 0; j <= m; j++) { const q = s + (l * j) / m; p.push([W(q), (yk(k, q) + yk(k + 1, q)) / 2 + 2.4 * Math.sin(q * 0.05 + i), -3 + 1.5 * Math.sin(q * 0.04 + i), 4.2 + 0.5 * Math.sin(q * 0.05)]); } (dead(s + l / 2, yk(k, s)) > 0 ? farC : near).push(tube(p, 10, 4)); } P.capillaries = merge(...near); P['capillaries-far'] = merge(...farC);
  // fat: packed round cells, in front of the muscle and over the vessel
  const F = [], FN = [], own = []; const put = (n, y0, y1, z0, z1, front) => { for (let i = 0; i < n; i++) { const s = B0 - 4 + (LONG - B0) * r(), y = y0 + (y1 - y0) * r(), z = z0 + (z1 - z0) * r(), R = 17 + 9 * r(); if (Math.hypot(y, z) < 190 + R * 0.72 && !(front && z > -8 && Math.abs(y) > 186 + R * 0.6)) continue; if (Math.hypot(s - (y < 0 ? (s < 700 ? 336 : 1156) : -999), (z - 10) * 0.2) < 30 + R * 0.7 && y < 0) continue; if (own.some((o) => Math.hypot(o[0] - s, o[1] - y, o[2] - z) < 0.84 * (o[3] + R))) continue; own.push([s, y, z, R]); F.push(place(ball((a, b, c) => R * (1 + 0.05 * noise(a * 1.7 + i, b * 1.7, c * 1.7)), 4), [W(s), y, z])); if (i % 3 === 0) FN.push(place(nucleus(5, 2.4, 3, i, 0.04, 2), [W(s) + R * 0.5, y + R * 0.62, z + R * 0.6], [0, 0, -38])); } };
  put(9000, 200, 322, -30, 2, 1); put(5200, 210, 324, -236, -30, 0); put(7000, TOP + 4, -206, -26, 4, 1); P.fat = merge(...F); P['fat-back'] = merge(sheet((x, y) => [x, y, -30 + 4 * noise(x * 0.05, y * 0.05, 2)], null, [W(B0), W(LONG)], [186, 330], 5), sheet((x, y) => [x, y, -26 + 4 * noise(x * 0.05, y * 0.05, 2)], null, [W(B0), W(LONG)], [TOP - 10, -180], 5)); P['fat-nuclei'] = merge(...FN);
  { const V = [], thin = (s, y, n, dy, w) => { const p = []; for (let j = 0; j < n; j++) p.push([W(s + j * 24), y + dy * j + 10 * noise(j * 0.45 + s, y * 0.1, 3), 17 + 3 * Math.sin(j * 0.8 + s), w * (1 - (0.5 * j) / n)]); V.push(tube(p, 9, 4)); }; for (const [s, y, n, dy, w] of [[300, 292, 12, -2, 4.4], [396, 282, 7, -6, 3], [470, 286, 8, 3, 2.8], [640, 246, 13, 3, 4.4], [760, 262, 7, 7, 3], [850, 276, 7, -6, 2.8], [1010, 300, 14, -3.5, 4.4], [1100, 288, 7, 3, 3], [1190, 262, 8, 5, 2.8], [500, -228, 9, 0.5, 3], [800, -230, 9, -0.5, 3], [1290, -226, 8, 0, 3]]) thin(s, y, n, dy, w); P['fat-vessels'] = merge(...V); }
  P.skin = merge(sheet((x, z) => { const s = x - X0; return [x, 349 + 5 * fbm(s * 0.02, z * 0.02, 7, 3) + 2 * noise(s * 0.05, z * 0.05, 2) - 0.0006 * z * z * 0.4, z]; }, null, [W(B0 - 14), W(LONG)], [-250, 14], 3, 3, true), tube(Array.from({ length: 60 }, (_, i) => { const s = B0 - 14 + ((LONG - B0 + 14) * i) / 59; return [W(s), 347 + 5 * fbm(s * 0.02, 0.28, 7, 3) + 2 * noise(s * 0.05, 0.7, 2), 13, 4.4]; }), 12, 4));
  await write('artery-block', P);
}
if (go('well')) { const P = {}; slice('well', 0, 700, P); delete P['cut-core']; await write('artery-well', P); }
for (const st of ['ok', 'torn', 'stent']) if (go(st)) {
  const P = {}; slice(st, 0, LONG, P); filling(st, P);
  if (st === 'ok') P.red = stream(640, 1010, 13, st, 5, 0.6);
  if (st === 'stent') P.red = stream(640, 1010, 40, st, 8);
  if (st === 'torn') {
    const r = seeded(808), inside = (s, y, z, m) => { const [c, R] = wall(s, st).L; return Math.hypot(y - c, z) < R - m; }, S0 = 690, S1 = 985;
    P['red-thin'] = stream(1100, LONG, 9, st, 14);
    P.mass = sheet((s, f) => { const [c, R] = wall(s, st).L, e = step01(S0 - 4, S0 + 74, s + 16 * noise(f * 2.4, s * 0.02, 4)) * (1 - step01(S1 - 70, S1 + 10, s)), q = (R - 3) * f; return [W(s), c + q, -Math.sqrt(Math.max(0, (R - 3) ** 2 - q * q)) * (1 - 0.86 * e) + 3 * fbm(s * 0.06, q * 0.06, 2, 3) * e]; }, null, [S0, S1], [-1, 1], 1.6, 0.03);
    const B = [], O = []; for (let i = 0; i < 9000 && B.length < 125; i++) { const s = S0 - 4 + (S1 - S0 + 8) * r(), [c, R] = wall(s, st).L, y = c + (R - 9) * (2 * r() - 1), z = -26 + 40 * r(); if (!inside(s, y, z * 0.5, 9) || O.some((o) => Math.hypot(o[0] - s, o[1] - y, (o[2] - z) * 1.2) < 16.5)) continue; O.push([s, y, z]); B.push(place(RBC, [W(s), y, z], [360 * r(), 0, 360 * r()], 0.88)); }
    P['clot-red'] = merge(...B);
    const Pl = [], po = []; for (let i = 0; i < 5000 && Pl.length < 74; i++) { const n = r() < 0.72, s = n ? TEAR + 46 * (r() + r() - 1) : S0 + 20 + 240 * r(), w = wall(s, st), low = w.L[0] - w.L[1], y = n ? low - 34 * step01(24, 0, Math.abs(s - TEAR)) + 62 * r() ** 1.3 : w.L[0] + (w.L[1] - 8) * (2 * r() - 1), z = 4 + 16 * r(); if (po.some((o) => Math.hypot(o[0] - s, o[1] - y, o[2] - z) < 9.5)) continue; po.push([s, y, z]); Pl.push(place(platelet(6.2 + 1.8 * r(), i), [W(s), y, z], [90 * r(), 360 * r(), 360 * r()])); }
    P.platelets = merge(...Pl);
    const Fb = [], node = Array.from({ length: 84 }, () => { const s = S0 + 2 + (S1 - S0 + 4) * r(), [c, R] = wall(s, st).L; return [s, c + (R - 1) * (2 * r() - 1), 9 + 16 * r()]; }); node.forEach((a, i) => { for (const b of node.map((q, j) => [Math.hypot(q[0] - a[0], q[1] - a[1]), j]).filter((q) => q[1] > i).sort((p, q) => p[0] - q[0]).slice(0, 3)) { const q = node[b[1]]; if (b[0] > 66) continue; const mid = (t, k) => [W(a[0] + (q[0] - a[0]) * t), a[1] + (q[1] - a[1]) * t, a[2] + (q[2] - a[2]) * t].map((v, j) => v + (j === 2 ? 4 : 13 * (r() - 0.5)) * k); Fb.push(tube([[W(a[0]), a[1], a[2], 1.7], [...mid(0.3, 1), 1.35], [...mid(0.68, 1), 1.35], [W(q[0]), q[1], q[2], 1.7]], 6, 5)); } }); P.fibrin = merge(...Fb);
  }
  if (st === 'stent') { // rings of zigzag struts joined by short links, lying against the lining
    const T = [], n = 10, amp = 13, on = (s, f, d = 3) => { const [c, R] = wall(s, st).L, q = R - d; return [W(s), c + q * Math.sin(f), q * Math.cos(f), 2.7]; }; const S0 = 668, step = 34; for (let k = 0; k < 11; k++) { const s = S0 + k * step, L = []; for (let i = 0; i <= n * 12; i++) { const f = (i / (n * 12)) * 2 * PI, w = Math.sin(f * n + (k % 2) * PI); L.push(on(s + amp * Math.sign(w) * Math.abs(w) ** 0.8, f)); } T.push(tube(L, 10, 1)); if (k < 10) for (let j = 0; j < 5; j++) { const f = ((j * 2 + (k % 2 ? 1 : 0) + 0.25 + (k % 2 ? 0.5 : 0)) / n) * 2 * PI, a = on(s + amp * 0.9, f), b = on(s + step - amp * 0.9, f); T.push(tube([a, on(s + step / 2, f + 0.04), b], 10, 6)); } }
    const all = { ...merge(...T), S: [] }; P.stent = cutAlong(all, (_, x, y, z) => z - 1.5); P['stent-front'] = cutAlong(all, (_, x, y, z) => -z + 1.5);
  }
  await write(`artery-${st}`, P);
}
}
