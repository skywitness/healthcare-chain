// Photographs whole-scene views of the medicine drawings and packs them as AVIF (at most about 175 KB a picture).
//   node scripts/illustrations/shapes/medpack.mjs <view id…> [--draft] [--theme light|dark]
// Same studio as anatomy/render.mjs; a part may carry "night", its colour in the dark picture, so every view is shot only twice.
// Output: src/assets/anatomy/<id>-light.avif and <id>-dark.avif.
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { slot } from '../slot.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const args = process.argv.slice(2), draft = args.includes('--draft'), ti = args.indexOf('--theme'), themes = ti >= 0 ? [args.splice(ti, 2)[1]] : ['light', 'dark'], ids = args.filter((a) => !a.startsWith('--')), VD = 'scripts/illustrations/anatomy/views/', D = 'research/evidence/anatomy/';
const views = readdirSync(VD).flatMap((f) => JSON.parse(readFileSync(VD + f))).filter((v) => ids.includes(v.id)); if (!views.length) throw new Error('usage: medpack.mjs <view id…>');
const HUE = Object.fromEntries([...readFileSync('src/styles/tokens.css', 'utf8').matchAll(/--hue-([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const types = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' }, html = '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/anatomy/studio.js"></script>';
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = resolve('.' + p); if (!f.startsWith(resolve('.')) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const port = srv.address().port, MAX = 172 * 1024;
const need = new Set(views.flatMap((v) => v.parts.map((p) => (p.id.includes('/') ? p.id.split('/')[0] : 'body')))), urls = Object.fromEntries([...need].map((n) => [n === 'body' ? '' : `${n}/`, n === 'body' ? `/${D}body.glb` : `/${D}${existsSync(`${D}shapes/${n}.glb`) ? 'shapes' : 'hra'}/${n}.glb`]));
const free = await slot(), shots = []; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('✗', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('✗', m.text().slice(0, 300)));
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.studioReady); const names = new Set(await p.evaluate((u) => window.load(u), urls));
  for (const v of views) for (const theme of themes) {
    const parts = v.parts.map(({ night, ...q }) => { const c = theme === 'dark' ? (night ?? q.color) : q.color; return { ...q, color: HUE[c] ?? c, cutColor: HUE[q.cutColor] ?? q.cutColor }; }); const lost = parts.filter((q) => !names.has(q.id)).map((q) => q.id); if (lost.length) console.log(`✗ ${v.id}: no part ${lost}`);
    const k = draft ? 0.7 : 1, { url } = await p.evaluate((x) => window.shoot(x), { ...v, w: Math.round(v.w * k), h: Math.round(v.h * k), parts, theme }); shots.push([v.id, theme, Buffer.from(url.split(',')[1], 'base64')]);
  }
} finally { await b.close(); srv.close(); free(); }
for (const [id, theme, png] of shots) {
  const at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let q = 44, o;
  if (draft) o = await at(q, 0); else { let lo = 26, hi = 64; while (hi - lo > 3) { q = Math.round((lo + hi) / 2); (await at(q, 3)).length <= MAX ? (lo = q) : (hi = q); } for (q = lo; (o = await at(q, 4)).length > MAX + 6000; q -= 2); }
  const f = `src/assets/anatomy/${id}-${theme}.avif`; writeFileSync(`${f}.${process.pid}`, o); renameSync(`${f}.${process.pid}`, f); console.log(`${id}-${theme} q${q} ${Math.round(o.length / 1024)} KB`);
}
process.exit(0);
