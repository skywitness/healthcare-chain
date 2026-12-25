// Ground, colours and camera for the relief map of Taiwan (taiwan-map). World units: kilometres, x east, y up, z south, origin at
// 121°E 23.7°N; heights are drawn EX times too tall. Data (downloaded once into $TW_DATA, default research/evidence/taiwan):
//   heights and sea floor: terrarium tiles of the AWS open data set elevation-tiles-prod (SRTM, GMTED2010 of the USGS; ETOPO1 of NOAA)
//   land cover: ESA WorldCover 10 m 2021 v200 (CC BY 4.0) · county borders: Ministry of the Interior, via taiwan-atlas (MIT)
//   rivers: © OpenStreetMap contributors (ODbL), file rivers.json = the answer of an Overpass server to
//   relation[waterway=river][name~"^(淡水河|大漢溪|新店溪|基隆河|頭前溪|後龍溪|大安溪|大甲溪|烏溪|濁水溪|北港溪|曾文溪|高屏溪|蘭陽溪|花蓮溪|秀姑巒溪|卑南溪…)$"](21.8,119.9,25.4,122.1);way(r);out geom;
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
sharp.cache(false);
export const DATA = process.env.TW_DATA ?? 'research/evidence/taiwan', EX = 5, KX = 101.93, KZ = 110.8, SHORE = 0.5;
export const km = (lon, lat) => [(lon - 121) * KX, -(lat - 23.7) * KZ], deg = (x, z) => [121 + x / KX, 23.7 - z / KZ];
/** the drawing: W × H units, camera from the south, K units per kilometre, C = the point in the middle */
export const W = 1200, H = 840, AZ = 0, EL = 52, K = 2.5, C = [-4, 0, 4];
const rad = Math.PI / 180, ca = Math.cos(AZ * rad), sa = Math.sin(AZ * rad), ce = Math.cos(EL * rad), se = Math.sin(EL * rad);
const cam = (x, y, z) => [x * ca - z * sa, -x * sa * se + y * ce - z * ca * se], O = cam(...C);
export const to = (x, y, z) => { const [X, Y] = cam(x, y, z); return [W / 2 + (X - O[0]) * K, H / 2 - (Y - O[1]) * K]; };
export const ground = (u, v, y = 0) => { const X = O[0] + (u - W / 2) / K, Y = O[1] - (v - H / 2) / K - y * ce, z = -(Y / se + X * (sa / ca)) / (ca + (sa * sa) / ca); return [(X + z * sa) / ca, y, z]; };
/** `box` of a studio view (x and y at z = 0) for a drawing rectangle */
export const boxOf = ([u, v, w, h]) => { const X = O[0] + (u + w / 2 - W / 2) / K, Y = O[1] - (v + h / 2 - H / 2) / K, a = X / ca, b = (Y + a * sa * se) / ce; return [a - w / 2 / K, b - h / 2 / K, a + w / 2 / K, b + h / 2 / K]; };
/** the ground a rectangle shows, with room for high mountains in front of it */
export const windowOf = ([u, v, w, h], pad = 0.03, top = 20) => { const P = [[u, v], [u + w, v], [u, v + h], [u + w, v + h]].flatMap(([a, b]) => [ground(a, b), ground(a, b, top)]), xs = P.map((p) => p[0]), zs = P.map((p) => p[2]), s = (Math.max(...xs) - Math.min(...xs)) * pad; return [Math.min(...xs) - s, Math.max(...xs) + s, Math.min(...zs) - s, Math.max(...zs) + s]; };

/* ── data ── */
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const get = async (url, file) => { const f = `${DATA}/${file}`; if (!existsSync(f)) { mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true }); const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); writeFileSync(f, Buffer.from(await r.arrayBuffer())); } return f; };
/** heights in metres at zoom z for a window in km → (x, z) => m, bilinear */
async function dem([x0, x1, z0, z1], z) {
  const n = 2 ** z, px = (lon) => ((lon + 180) / 360) * n * 256, py = (lat) => ((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2) * n * 256, [l0, t0] = deg(x0, z0), [l1, t1] = deg(x1, z1);
  const a = Math.floor(px(l0) / 256), b = Math.floor(px(l1) / 256), c = Math.floor(py(t0) / 256), d = Math.floor(py(t1) / 256), w = (b - a + 1) * 256, h = (d - c + 1) * 256, D = new Float32Array(w * h), jobs = [];
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) jobs.push([i, j]);
  await Promise.all(Array.from({ length: 8 }, async () => { for (let q; (q = jobs.pop()); ) { const [i, j] = q, p = await sharp(await get(`https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${z}/${i}/${j}.png`, `dem/${z}-${i}-${j}.png`)).removeAlpha().raw().toBuffer(); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const o = (y * 256 + x) * 3; D[((j - c) * 256 + y) * w + (i - a) * 256 + x] = p[o] * 256 + p[o + 1] + p[o + 2] / 256 - 32768; } } }));
  return (x, zz) => { const [lon, lat] = deg(x, zz), u = clamp(px(lon) - a * 256 - 0.5, 0, w - 1.001), v = clamp(py(lat) - c * 256 - 0.5, 0, h - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = j * w + i; return mix(mix(D[o], D[o + 1], f), mix(D[o + w], D[o + w + 1], f), g); };
}
/** land cover class (WorldCover code) at a window: fraction maps are made by averaging */
const WC = new Map([[0x006400, 10], [0xffbb22, 20], [0xffff4c, 30], [0xf096ff, 40], [0xfa0000, 50], [0xb4b4b4, 60], [0xf0f0f0, 70], [0x0064c8, 80], [0x0096a0, 90], [0x00cf75, 95]]);
const covers = new Map();
async function cover(page = 2) {
  if (covers.has(page)) return covers.get(page); const T = {};
  for (const [name, lon, lat] of [['N24E120', 120, 27], ['N21E120', 120, 24], ['N21E117', 117, 24], ['N24E117', 117, 27]]) {
    const f = await get(`https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${name}_Map.tif`, `wc-${name}.tif`);
    const { data, info } = await sharp(f, { limitInputPixels: false, page }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), o = new Uint8Array(info.width * info.height); for (let i = 0; i < o.length; i++) o[i] = WC.get((data[i * 3] << 16) | (data[i * 3 + 1] << 8) | data[i * 3 + 2]) ?? 0; T[name] = { lon, lat, n: info.width, o };
  }
  const at = (x, z) => { const [lon, lat] = deg(x, z), t = T[`N${lat >= 24 ? 24 : 21}E${lon >= 120 ? 120 : 117}`], i = Math.floor(((lon - t.lon) / 3) * t.n), j = Math.floor(((t.lat - lat) / 3) * t.n); return i < 0 || j < 0 || i >= t.n || j >= t.n ? 0 : t.o[j * t.n + i]; }; covers.set(page, at); return at;
}
/** county polygons in km: [{ name, polys: [[ring…]…] }] and the borders between them */
let topo; export async function counties() {
  if (topo) return topo; const t = JSON.parse(readFileSync(await get('https://cdn.jsdelivr.net/npm/taiwan-atlas/counties-10t.json', 'counties.json'))), { scale: [sx, sy], translate: [tx, ty] } = t.transform;
  const arcs = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return km(x * sx + tx, y * sy + ty); }); }), use = new Map(); const ring = (r) => r.flatMap((i, k) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return k ? a.slice(1) : a; });
  const list = t.objects.counties.geometries.map((g) => { const P = g.type === 'Polygon' ? [g.arcs] : g.arcs; for (const i of P.flat(2)) { const k = i < 0 ? ~i : i; (use.get(k) ?? use.set(k, new Set()).get(k)).add(g.properties.COUNTYNAME); } return { name: g.properties.COUNTYNAME, polys: P.map((p) => p.map(ring)) }; });
  return (topo = { list, borders: [...use].filter(([, s]) => s.size > 1).map(([k]) => arcs[k]) });
}
const f2 = (n) => +n.toFixed(1);
/** draw vector shapes on the window grid: body(px, u) → SVG, u = pixels per km */
async function raster([x0, x1, z0, z1], n, m, body, gray = true) { const u = n / (x1 - x0), px = ([x, z]) => `${f2((x - x0) * u)} ${f2((z - z0) * u)}`; const s = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${m}">${body(px, u)}</svg>`), { limitInputPixels: false, unlimited: true }).flatten({ background: '#000' }); return gray ? s.extractChannel(0).raw().toBuffer() : s.raw().toBuffer(); }
const blur = async (F, w, h, sigma) => { let lo = 1e9, hi = -1e9; for (const v of F) { if (v < lo) lo = v; if (v > hi) hi = v; } void lo; const r = Math.max(1, Math.round(sigma * 0.85)); let A = Float32Array.from(F), B = new Float32Array(F.length); for (let k = 0; k < 3; k++) { for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += A[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { B[o + x] = s / (2 * r + 1); s += A[o + Math.min(w - 1, x + r + 1)] - A[o + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += B[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { A[y * w + x] = s / (2 * r + 1); s += B[Math.min(h - 1, y + r + 1) * w + x] - B[Math.max(0, y - r) * w + x]; } } } return A; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), lerp = (S, v) => { let i = 0; while (i < S.length - 2 && v > S[i + 1][0]) i++; const [a, p] = S[i], [b, q] = S[i + 1], t = clamp((v - a) / (b - a)); return p.map((c, k) => c + (q[k] - c) * t); };
const ramp = (L) => L.map(([v, c]) => [v, hex(c)]);
const PAINT = {
  light: { high: ramp([[0, '#d9ecc0'], [60, '#cfe8b8'], [250, '#b4dcae'], [700, '#a0d4a8'], [1400, '#8ac79f'], [2200, '#84bca2'], [2700, '#a8c4b2'], [3100, '#dcd3dc'], [3600, '#fdf9fd']]), sea: ramp([[0, '#d6f1f1'], [12, '#c6eaf3'], [40, '#b0def3'], [75, '#9dd3f0'], [130, '#90caed'], [220, '#84c1e9'], [1000, '#74b2e3'], [2500, '#619fd8'], [4500, '#508bcb'], [6000, '#467dbd']]), city: hex('#eadfe9'), crop: hex('#e6ecab'), tree: hex('#8fcb9b'), bare: hex('#e8dcc8'), water: hex('#a9d9f0'), river: hex('#9fd3ee'), sand: hex('#f6e8cf'), line: hex('#6b4a86') },
  dark: { high: ramp([[0, '#17453f'], [60, '#174640'], [250, '#164641'], [700, '#174c47'], [1400, '#1d5650'], [2300, '#2a6460'], [2900, '#46757c'], [3300, '#8389a8'], [3900, '#c9c4e2']]), sea: ramp([[0, '#1d5a74'], [12, '#184d69'], [40, '#13415f'], [75, '#113a58'], [130, '#0f3452'], [220, '#0d2f4e'], [1000, '#0b2643'], [2500, '#091e38'], [4500, '#07172c'], [6000, '#061226']]), city: hex('#3a3452'), crop: hex('#2b5140'), tree: hex('#124238'), bare: hex('#4a4a56'), water: hex('#195a7c'), river: hex('#1f6b92'), sand: hex('#4d5560'), line: hex('#a99ad0') },
};
const mixc = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

/** one relief: heights on a grid of `cell` km and pictures for day and night; cached in $TW_DATA/relief/<id>.* */
export async function relief(id, win, { cell, zoom, tex = 2, page = 2, only, pads = [] } = {}) {
  const dir = `${DATA}/relief`; mkdirSync(dir, { recursive: true }); const [x0, x1, z0, z1] = win, w = Math.round((x1 - x0) / cell) + 1, h = Math.round((z1 - z0) / cell) + 1, cx = (x1 - x0) / (w - 1), cz = (z1 - z0) / (h - 1);
  const key = JSON.stringify([win, cell, zoom, tex, page, EX, only, pads, PAINT, 10]), mf = `${dir}/${id}.json`; if (existsSync(mf) && JSON.parse(readFileSync(mf)).key === key) return open(id);
  const T0 = Date.now(), { list, borders } = await counties(), keep = only ? list.filter((c) => only.includes(c.name)) : list, dHi = await dem(win, zoom), dLo = await dem(win, Math.min(zoom, 8)), at = await cover(page), g = [x0 - cx / 2, x1 + cx / 2, z0 - cz / 2, z1 + cz / 2];
  const path = (px) => keep.map((c) => `<path d="${c.polys.map((p) => p.map((r) => `M${r.map(px).join('L')}z`).join('')).join('')}" fill="#fff" fill-rule="evenodd"/>`).join('');
  const mask = await raster(g, w, h, path), M = await blur(Float32Array.from(mask, (v) => v / 255), w, h, 1), R = new Float32Array(w * h), F = new Float32Array(w * h), built = new Float32Array(w * h), crop = new Float32Array(w * h), tree = new Float32Array(w * h), wet = new Float32Array(w * h), bare = new Float32Array(w * h);
  const sub = Math.max(1, Math.round(cell / 0.045));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i, x = x0 + i * cx, z = z0 + j * cz; if (M[o] < 0.02) { R[o] = Math.min(-2, dLo(x, z)); continue; } R[o] = Math.max(2, dHi(x, z)); let n = 0; for (let a = 0; a < sub; a++) for (let b = 0; b < sub; b++) { const c = at(x + ((a + 0.5) / sub - 0.5) * cx, z + ((b + 0.5) / sub - 0.5) * cz); n++; if (c === 50) built[o]++; else if (c === 40) crop[o]++; else if (c === 10 || c === 95) tree[o]++; else if (c === 80 || c === 0) wet[o]++; else if (c === 60 || c === 30) bare[o]++; } for (const L of [built, crop, tree, wet, bare]) L[o] /= n; }
  // lagoons and tidal flats more than about 3 km wide are sea, not land; then a clean shore without crumbs
  const lake = await blur(wet, w, h, 1.1 / cell); for (let o = 0; o < M.length; o++) if (R[o] < 6 && lake[o] > 0.6) M[o] *= 1 - step(0.66, 0.84, lake[o]);
  if (only === undefined) { const wide = await blur(M, w, h, 0.32 / cell), near = await blur(lake, w, h, 1.5 / cell); for (let o = 0; o < M.length; o++) { if (near[o] > 0.25) M[o] = step(0.42, 0.62, wide[o]); if (M[o] < 0.02) R[o] = Math.min(-2, R[o]); }
    // mud banks off the coast that are mostly water in the land cover are no islands
    const seen = new Uint8Array(w * h); for (let s = 0; s < M.length; s++) { if (seen[s] || M[s] < 0.3) continue; const Q = [s]; seen[s] = 1; let n = 0; for (let k = 0; k < Q.length; k++) { const o = Q[k], i = o % w; n += wet[o]; for (const q of [i ? o - 1 : -1, i < w - 1 ? o + 1 : -1, o - w, o + w]) if (q >= 0 && q < M.length && !seen[q] && M[q] >= 0.3) { seen[q] = 1; Q.push(q); } } if (n / Q.length > 0.3 && Q.length * cell * cell < 60) for (const o of Q) { M[o] = 0; R[o] = -2; } } }
  const land = Float32Array.from(R, (v, o) => (M[o] < 0.02 ? 0 : v)), soft = await blur(land, w, h, 0.55 / cell), fine = await blur(land, w, h, Math.max(0.6, 0.07 / cell));
  for (let o = 0; o < F.length; o++) { const m = M[o]; if (m < 0.02) { F[o] = -SHORE; R[o] = Math.min(-2, R[o]); continue; } const t = step(25, 260, soft[o]), v = mix(soft[o] * 0.8, fine[o], t); R[o] = v; F[o] = m < 0.98 ? Math.min((m - 0.5) * 2 * SHORE, SHORE) + (v / 1000) * EX * step(0.5, 1, m) : SHORE + (v / 1000) * EX; }
  // level ground under the sculpted places: [x, z, half width, half depth, turn]
  for (const [px, pz, a, b, turn] of pads) { const c = Math.cos(turn * rad), s = Math.sin(turn * rad), In = [], r = Math.hypot(a, b) * 1.25; for (let j = Math.max(0, Math.floor((pz - r - z0) / cz)); j < Math.min(h, (pz + r - z0) / cz); j++) for (let i = Math.max(0, Math.floor((px - r - x0) / cx)); i < Math.min(w, (px + r - x0) / cx); i++) { const X = x0 + i * cx - px, Z = z0 + j * cz - pz, d = Math.max(Math.abs(X * c - Z * s) / a, Math.abs(X * s + Z * c) / b); if (d < 1.22 && F[j * w + i] > 0.2) In.push([j * w + i, d]); } const L = In.filter((q) => q[1] < 1).map((q) => F[q[0]]).sort((p, q) => p - q), v = L[Math.floor(L.length * 0.42)] ?? 0.6; for (const [o, d] of In) F[o] = mix(v, F[o], step(1.03, 1.22, d)); }
  const city = await blur(built, w, h, Math.max(0.6, 0.12 / cell)), farm = await blur(crop, w, h, Math.max(0.6, 0.15 / cell)), wood = await blur(tree, w, h, Math.max(0.6, 0.1 / cell)), water = await blur(wet, w, h, 0.7);
  // pictures at `tex` times the grid
  const tw = w * tex, th = h * tex, rivers = existsSync(`${DATA}/rivers.json`) ? JSON.parse(readFileSync(`${DATA}/rivers.json`, 'utf8')).elements.filter((e) => e.geometry).map((e) => e.geometry.map((p) => km(p.lon, p.lat))) : [];
  const lines = await raster(g, tw, th, (px) => `<g fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="${f2(Math.max(1.1, 0.0009 * tw))}">${borders.map((b) => `<path d="M${b.map(px).join('L')}"/>`).join('')}</g>`), flow = await raster(g, tw, th, (px, u) => `<g fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="${f2(Math.max(1.3, u * 0.16))}">${rivers.map((b) => `<path d="M${b.map(px).join('L')}"/>`).join('')}</g>`);
  const S = (A, fx, fy) => { const x = clamp(fx, 0, w - 1.001), y = clamp(fy, 0, h - 1.001), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = j * w + i; return mix(mix(A[o], A[o + 1], a), mix(A[o + w], A[o + w + 1], a), b); };
  const out = { light: Buffer.alloc(tw * th * 3), dark: Buffer.alloc(tw * th * 3) }, glow = Buffer.alloc(tw * th), sunk = Float32Array.from(R, (v, o) => (M[o] > 0.5 ? 0 : v)), deep = await blur(sunk, w, h, 1.1 / cell);
  for (let q = 0; q < th; q++) for (let p = 0; p < tw; p++) {
    const fx = (p + 0.5) / tex - 0.5, fy = (q + 0.5) / tex - 0.5, o = q * tw + p, m = S(M, fx, fy), sea = m < 0.5; let shade = 0, d = 0;
    if (sea) { d = -S(deep, fx, fy); const e = 1.6 / cell, sx = (S(deep, fx + e, fy) - S(deep, fx - e, fy)) / 3.2, sz = (S(deep, fx, fy + e) - S(deep, fx, fy - e)) / 3.2; shade = clamp((sx * 0.85 + sz * 0.35) / mix(26, 260, step(30, 400, d)), -1, 1); }
    for (const t of ['light', 'dark']) { const P = PAINT[t]; let c;
      if (sea) { c = lerp(P.sea, d); const k = t === 'light' ? 26 : 13; c = c.map((v) => v + shade * k); for (const iso of [200, 1000, 2000, 3000, 4000]) { const g0 = Math.abs(d - iso) / Math.max(6, Math.hypot(S(deep, fx + 1, fy) - S(deep, fx - 1, fy), S(deep, fx, fy + 1) - S(deep, fx, fy - 1)) * 0.5); if (g0 < 0.9) c = c.map((v) => v + (t === 'light' ? 9 : 7) * (1 - g0)); } }
      else { const hh = S(R, fx, fy), cy = S(city, fx, fy), cr = S(farm, fx, fy), wo = S(wood, fx, fy), wa = S(water, fx, fy); c = lerp(P.high, hh); const low = 1 - step(500, 1500, hh); c = mixc(c, P.crop, clamp(cr * 1.1) * 0.75 * low); c = mixc(c, P.tree, clamp(wo) * 0.35 * (1 - step(1200, 2600, hh))); c = mixc(c, P.city, step(0.15, 0.62, cy) * 0.92); if (hh < 14) c = mixc(c, P.sand, 1 - step(0.5, 0.97, m)); c = mixc(c, P.river, (flow[o] / 255) * 0.85); c = mixc(c, P.water, step(0.35, 0.65, wa)); c = mixc(c, P.line, (lines[o] / 255) * (t === 'light' ? 0.6 : 0.5)); if (t === 'dark') glow[o] = 255 * step(0.12, 0.85, cy); }
      const b = o * 3; out[t][b] = clamp(c[0], 0, 255); out[t][b + 1] = clamp(c[1], 0, 255); out[t][b + 2] = clamp(c[2], 0, 255); }
  }
  for (const t of ['light', 'dark']) await sharp(out[t], { raw: { width: tw, height: th, channels: 3 } }).png({ compressionLevel: 3 }).toFile(`${dir}/${id}-${t}.png`); await sharp(glow, { raw: { width: tw, height: th, channels: 1 } }).png({ compressionLevel: 3 }).toFile(`${dir}/${id}-glow.png`);
  writeFileSync(`${dir}/${id}.h.bin`, Buffer.from(F.buffer)); writeFileSync(`${dir}/${id}.city.bin`, Buffer.from(city.buffer)); writeFileSync(`${dir}/${id}.tree.bin`, Buffer.from(wood.buffer));
  writeFileSync(mf, JSON.stringify({ key, win, w, h })); console.log(`relief ${id}: ${w}×${h}, ${Math.round((Date.now() - T0) / 1000)} s`); return open(id);
}
/** height, built-up share and tree cover at a point of a relief */
export function open(id) {
  const dir = `${DATA}/relief`, m = JSON.parse(readFileSync(`${dir}/${id}.json`)), load = (n) => { const b = readFileSync(`${dir}/${id}.${n}.bin`); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); }, H0 = load('h'), Ci = load('city'), Tr = load('tree'), [x0, x1, z0, z1] = m.win;
  const S = (A) => (x, z) => { const u = clamp(((x - x0) / (x1 - x0)) * (m.w - 1), 0, m.w - 1.001), v = clamp(((z - z0) / (z1 - z0)) * (m.h - 1), 0, m.h - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * m.w + i; return mix(mix(A[o], A[o + 1], a), mix(A[o + m.w], A[o + m.w + 1], a), b); };
  return { id, win: m.win, w: m.w, h: m.h, at: S(H0), city: S(Ci), tree: S(Tr) };
}
