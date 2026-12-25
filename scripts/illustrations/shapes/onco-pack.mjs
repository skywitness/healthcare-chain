// Whole-scene pictures of immune-brake, car-t-journey and radioligand → src/assets/anatomy/<id>-light.avif, <id>-dark.avif
//   node scripts/illustrations/shapes/onco-pack.mjs <view id…> [--draft] [--max 172] [--png dir]
// Like scenepack.mjs, but one view holds both sets of colours (part.color by day, part.night by night), so only the two
// pictures that are used get photographed. Models: research/evidence/anatomy/{shapes,hra}/<file>.glb and body.glb.
import { createServer } from 'node:http';
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { slot } from '../slot.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv.splice(i, 2)[1]; }, MAX = Number(opt('max', 172)) * 1024, pngDir = opt('png'), themes = opt('themes', 'light,dark').split(','), draft = argv.includes('--draft'), ids = argv.filter((a) => !a.startsWith('--'));
const VD = 'scripts/illustrations/anatomy/views/', HUE = Object.fromEntries([...readFileSync('src/styles/tokens.css', 'utf8').matchAll(/--hue-([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const all = readdirSync(VD).flatMap((f) => JSON.parse(readFileSync(VD + f))), views = ids.map((i) => all.find((v) => v.id === i) ?? (() => { throw new Error(`no view "${i}"`); })());
const D = 'research/evidence/anatomy/', need = [...new Set(views.flatMap((v) => v.parts.map((p) => (p.id.includes('/') ? p.id.split('/')[0] : ''))))], urls = Object.fromEntries(need.map((n) => [n && `${n}/`, n ? `/${D}${existsSync(`${D}shapes/${n}.glb`) ? 'shapes' : 'hra'}/${n}.glb` : `/${D}body.glb`]));
const html = '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/anatomy/studio.js"></script>', types = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = resolve('.' + p); if (!f.startsWith(resolve('.')) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const free = await slot(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('✗', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.studioReady);
const names = new Set(await p.evaluate((u) => window.load(u), urls)), shots = [];
for (const v of views) for (const theme of themes) {
  const parts = v.parts.map((q) => { const c = theme === 'dark' ? (q.night ?? q.color) : q.color; return { ...q, color: HUE[c] ?? c, cutColor: undefined, opacity: theme === 'dark' ? (q.nightOpacity ?? q.opacity) : q.opacity }; }), lost = parts.filter((q) => !names.has(q.id)).map((q) => q.id); if (lost.length) console.log(`✗ ${v.id}: no part ${lost}`);
  const { url } = await p.evaluate((x) => window.shoot(x), { w: 1000, h: 1000, ...v, parts, theme }); shots.push([v.id, theme, Buffer.from(url.split(',')[1], 'base64')]);
}
await b.close(); srv.close(); free(); void renameSync;
for (const [id, theme, png] of shots) {
  if (pngDir) writeFileSync(`${pngDir}/${id}-${theme}.png`, png); const at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let out, q = 44;
  if (draft) out = await at(q, 0); else { let lo = 26, hi = 64; while (hi - lo > 3) { q = Math.round((lo + hi) / 2); (await at(q, 2)).length <= MAX ? (lo = q) : (hi = q); } for (q = lo; (out = await at(q, 4)).length > MAX + 6000; q -= 2); }
  const f = `src/assets/anatomy/${id}-${theme}.avif`; writeFileSync(`${f}.tmp`, out); renameSync(`${f}.tmp`, f); console.log(`${id}-${theme} q${q} ${Math.round(out.length / 1024)} KB`);
}
