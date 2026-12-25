/**
 * Photographs a landscape (trial-land, money-land, patent-land) with landstudio.js → src/assets/anatomy/<view>-light.avif, -dark.avif
 *   node scripts/illustrations/shapes/land-shots.mjs <scene> [view…] [--draft outDir] [--theme light|dark]
 * Run scripts/illustrations/shapes/<scene>.mjs first: it writes <scene>.glb and <scene>.scene.json (materials, lamps, views).
 * --draft: small PNGs in another folder instead of the AVIF files.
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { slot } from '../slot.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const args = process.argv.slice(2), take = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args.splice(i, 2)[1]; }, draft = take('draft'), only = take('theme'), size = Number(take('size') ?? (draft ? 1200 : 0)), [scene, ...ids] = args;
const D = 'research/evidence/anatomy/shapes/', S = JSON.parse(readFileSync(`${D}${scene}.scene.json`)), OUT = draft ?? 'src/assets/anatomy'; mkdirSync(OUT, { recursive: true });
const html = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/shapes/landstudio.js"></script>`, types = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = resolve('.' + p); if (!f.startsWith(resolve('.')) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); await slot();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('pageerror', (e) => console.log('✗', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('✗', m.text().slice(0, 900))); p.setDefaultTimeout(180000);
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.studioReady); const names = await p.evaluate((u) => window.load(u), `/${D}${scene}.glb`); const lost = names.filter((n) => !S.mats[n]); if (lost.length) console.log('✗ no material:', lost.join());
const MAX = 168 * 1024;
for (const v of S.views.filter((q) => !ids.length || ids.includes(q.id))) for (const theme of only ? [only] : ['light', 'dark']) {
  const t0 = Date.now(), w = size || v.w, h = Math.round((w * v.box[3]) / v.box[2]), url = await p.evaluate((x) => window.shoot(x), { ...S.base, ...v, w, h, theme, mats: S.mats, lamps: S.lamps, ...(draft ? { ss: 1.5 } : {}) }), png = Buffer.from(url.split(',')[1], 'base64');
  if (draft) { await sharp(png).flatten({ background: theme === 'dark' ? '#12131f' : '#f8edf3' }).png().toFile(join(OUT, `${v.id}-${theme}.png`)); console.log(v.id, theme, `${Date.now() - t0} ms`); continue; }
  const at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let lo = 26, hi = 64; while (hi - lo > 3) { const q = Math.round((lo + hi) / 2); (await at(q, 2)).length <= MAX ? (lo = q) : (hi = q); }
  let q = lo, buf; for (; (buf = await at(q, 4)).length > MAX + 6000; q -= 2); const f = join(OUT, `${v.id}-${theme}.avif`); writeFileSync(`${f}.tmp`, buf); renameSync(`${f}.tmp`, f); console.log(`${v.id} ${theme} ${w}×${h} q${q} ${Math.round(buf.length / 1024)} KB, ${Math.round((Date.now() - t0) / 1000)} s`);
}
await b.close(); srv.close();
