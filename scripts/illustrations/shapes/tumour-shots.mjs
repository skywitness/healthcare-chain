/**
 * Photographs of the tumour (shapes/tumour.mjs → tumor-*.webp) and of the treatment scene (shapes/treatments.mjs, treatment-props.mjs → tx-*.webp).
 *   node scripts/illustrations/shapes/tumour-shots.mjs [id…]
 * Works like anatomy/render.mjs (same studio, same views file format) with these extras in views/tumour.json and views/treatments.json:
 *   dark   { partId: colour } other colours for the dark theme
 *   tile   the picture is rendered with a margin and cropped, so neighbouring pictures join without a seam
 *   alpha  quality of the transparency (default 88)
 *   veil   [part ids] the picture is a sheet of page colour with holes where these parts are visible, to light one group
 * If somebody re-renders these ids with render.mjs, run this script again afterwards.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const ids = process.argv.slice(2), OUT = 'src/assets/anatomy/', css = readFileSync('src/styles/tokens.css', 'utf8'), D = 'research/evidence/anatomy/';
const HUE = Object.fromEntries([...css.matchAll(/--hue-([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]])), BG = [...css.matchAll(/--plate-bg: (#[0-9a-f]{6});/g)].map((m) => m[1]);
const views = ['tumour', 'treatments'].flatMap((n) => JSON.parse(readFileSync(`scripts/illustrations/anatomy/views/${n}.json`))).filter((v) => !ids.length || ids.includes(v.id));
const types = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' }, html = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/anatomy/studio.js"></script>`;
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = resolve('.' + p); if (!f.startsWith(resolve('.')) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const need = [...new Set(views.flatMap((v) => [...v.parts, ...(v.with ?? [])].map((p) => (p.id.includes('/') ? p.id.split('/')[0] : ''))))];
const urls = Object.fromEntries(need.map((n) => (n ? [`${n}/`, `/${D}${existsSync(`${D}shapes/${n}.glb`) ? 'shapes' : 'hra'}/${n}.glb`] : ['', `/${D}body.glb`])));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), index = {};
const p = await b.newPage(); p.on('pageerror', (e) => console.log('✗', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('✗', m.text().slice(0, 300)));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.studioReady); const names = new Set(await p.evaluate((u) => window.load(u), urls));
const shoot = async (v) => { const { url, mm } = await p.evaluate((x) => window.shoot(x), v); return { png: Buffer.from(url.split(',')[1], 'base64'), mm }; };
const save = async (im, f, alpha = 88) => { for (const q of [88, 82, 76, 70, 64, 58, 50]) { writeFileSync(f, await im.clone().webp({ quality: q, alphaQuality: alpha, effort: 5 }).toBuffer()); if (statSync(f).size <= 172 * 1024) return q; } return 0; };
for (const v of views) for (const theme of ['light', 'dark']) {
  const colour = (q) => { const c = (theme === 'dark' && v.dark?.[q.id]) || q.color; return { ...q, color: HUE[c] ?? c }; }, list = (v.veil ? v.with : v.parts).map(colour); const lost = list.filter((q) => !names.has(q.id)).map((q) => q.id); if (lost.length) console.log(`✗ ${v.id}: no part ${lost}`);
  const f = `${OUT}${v.id}-${theme}.webp`; let view = { ...v, parts: list, theme }, im, mm;
  if (v.veil) {
    const flat = list.map((q) => (v.veil.includes(q.id) ? { ...q, color: q.color === '#00ff40' ? '#ff00c0' : '#00ff40' } : q)); const [a, c] = [await shoot(view), await shoot({ ...view, parts: flat })]; mm = a.mm;
    const [A, B] = await Promise.all([a, c].map((x) => sharp(x.png).ensureAlpha().raw().toBuffer())), n = v.w * v.h, m = Buffer.alloc(n); for (let i = 0; i < n; i++) { const d = Math.abs(A[i * 4] - B[i * 4]) + Math.abs(A[i * 4 + 1] - B[i * 4 + 1]) + Math.abs(A[i * 4 + 2] - B[i * 4 + 2]); m[i] = Math.min(255, d * 9); }
    const hole = await sharp(m, { raw: { width: v.w, height: v.h, channels: 1 } }).blur(1.6).linear(1.5, -20).extractChannel(0).raw().toBuffer(), bg = [1, 3, 5].map((k) => parseInt(BG[theme === 'dark' ? 1 : 0].slice(k, k + 2), 16)), o = Buffer.alloc(n * 4);
    for (let i = 0; i < n; i++) { o[i * 4] = bg[0]; o[i * 4 + 1] = bg[1]; o[i * 4 + 2] = bg[2]; o[i * 4 + 3] = Math.round((255 - hole[i]) * (v.strength ?? 0.62)); }
    im = sharp(o, { raw: { width: v.w, height: v.h, channels: 4 } });
  } else if (v.tile) {
    const M = 48, k = (v.box[2] - v.box[0]) / v.w; view = { ...view, w: v.w + 2 * M, h: v.h + 2 * M, box: [v.box[0] - M * k, v.box[1] - M * k, v.box[2] + M * k, v.box[3] + M * k] }; const a = await shoot(view); mm = v.box[2] - v.box[0]; im = sharp(await sharp(a.png).extract({ left: M, top: M, width: v.w, height: v.h }).toBuffer());
  } else { const a = await shoot(view); mm = a.mm; im = sharp(a.png); }
  const q = await save(im, f, v.alpha); if (theme === 'light') index[v.id] = { w: v.w, h: v.h, mm: Math.round(mm) }; console.log(`${v.id} ${theme} ${Math.round(statSync(f).size / 1024)} KB (q${q})`);
}
await b.close(); srv.close();
const file = `${OUT}index.json`, old = JSON.parse(readFileSync(file)); writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries({ ...old, ...index }).sort()), null, 1) + '\n');
