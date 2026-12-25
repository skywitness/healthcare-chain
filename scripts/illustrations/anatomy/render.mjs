// Pictures of the human body and its organs → src/assets/anatomy/<id>-light.webp and <id>-dark.webp (transparent).
//   node scripts/illustrations/anatomy/render.mjs [id…] [--out dir] [--png]
// Views: scripts/illustrations/anatomy/views.json and views/*.json (format: see studio.js; colours may be --hue-<segment> names).
// Models: build.mjs (BodyParts3D, CC BY 4.0) as "<organ>", and the Human Reference Atlas (HuBMAP, CC BY 4.0) as "<file>/<node>";
// sculpted shapes (scripts/illustrations/shapes) also as "<file>/<node>".
import { createServer } from 'node:http';
import { mkdirSync, readdirSync, renameSync, readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { slot } from '../slot.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); const sharp = require('sharp');
const argv = process.argv.slice(2); const oi = argv.indexOf('--out'); const out = oi >= 0 ? argv.splice(oi, 2)[1] : 'src/assets/anatomy';
const png = argv.includes('--png'); const ids = argv.filter((a) => !a.startsWith('--')); mkdirSync(out, { recursive: true });
const HUE = Object.fromEntries([...readFileSync('src/styles/tokens.css', 'utf8').matchAll(/--hue-([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const VD = 'scripts/illustrations/anatomy/views/';
const all = [...JSON.parse(readFileSync('scripts/illustrations/anatomy/views.json')), ...readdirSync(VD).flatMap((f) => JSON.parse(readFileSync(VD + f)))];
const views = all.filter((v) => !ids.length || ids.includes(v.id));
const types = { '.js': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary' };
const html = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/anatomy/studio.js"></script>`;
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = resolve('.' + p); if (!f.startsWith(resolve('.')) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const port = srv.address().port;
const D = 'research/evidence/anatomy/';
const need = new Set(views.flatMap((v) => v.parts.map((p) => (p.id.includes('/') ? p.id.split('/')[0] : 'body'))));
const urls = Object.fromEntries([...need].map((n) => [n === 'body' ? '' : `${n}/`, n === 'body' ? `/${D}body.glb` : `/${D}${existsSync(`${D}shapes/${n}.glb`) ? 'shapes' : 'hra'}/${n}.glb`]));
await slot();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const index = {};
const queue = views.flatMap((v) => ['light', 'dark'].map((theme) => ({ v, theme })));
const work = async () => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('✗', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('✗', m.text().slice(0, 300)));
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.studioReady); const names = new Set(await p.evaluate((u) => window.load(u), urls));
  for (let j; (j = queue.shift());) {
    const { v, theme } = j; const parts = v.parts.map((q) => ({ ...q, color: (theme === 'dark' && q.dark) || (HUE[q.color] ?? q.color), cutColor: HUE[q.cutColor] ?? q.cutColor }));
    const lost = parts.filter((q) => !names.has(q.id)).map((q) => q.id); if (lost.length) console.log(`✗ ${v.id}: no part ${lost}`);
    const { url, mm } = await p.evaluate((x) => window.shoot(x), { w: 1000, h: 1000, ...v, parts, theme });
    let im = sharp(Buffer.from(url.split(',')[1], 'base64')), at;
    if (v.over) { const t = await im.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).toBuffer({ resolveWithObject: true }); const W = v.w ?? 1000, H = v.h ?? 1000; at = { over: v.over, x: -t.info.trimOffsetLeft / W, y: -t.info.trimOffsetTop / H, fw: t.info.width / W, fh: t.info.height / H }; im = sharp(t.data); } const f = join(out, `${v.id}-${theme}.${png ? 'png' : 'webp'}`);
    if (png) await im.png().toFile(f); else for (const q of [88, 80, 72, 62, 52]) { writeFileSync(f, await im.webp({ quality: q, alphaQuality: 90, effort: 5 }).toBuffer()); if (statSync(f).size <= 170 * 1024) break; }
    if (theme === 'light') index[v.id] = at ? { over: at.over, x: +at.x.toFixed(4), y: +at.y.toFixed(4), w: +at.fw.toFixed(4), h: +at.fh.toFixed(4) } : { w: v.w ?? 1000, h: v.h ?? 1000, mm: Math.round(mm) }; console.log(`${v.id} ${theme} ${Math.round(statSync(f).size / 1024)} KB, ${Math.round(mm)} mm wide`);
  }
};
await Promise.all([work(), ...(queue.length > 3 ? [work()] : [])]);
await b.close(); srv.close();
// read again just before writing: several people may be rendering, and adding views, at the same time
const now = [...JSON.parse(readFileSync('scripts/illustrations/anatomy/views.json')), ...readdirSync(VD).flatMap((f) => JSON.parse(readFileSync(VD + f)))];
const known = new Set(now.map((v) => v.id)), file = join(out, 'index.json'), old = existsSync(file) ? JSON.parse(readFileSync(file)) : {};
const kept = Object.fromEntries(Object.entries({ ...old, ...index }).filter(([k]) => known.has(k)).sort());
writeFileSync(`${file}.${process.pid}`, JSON.stringify(kept, null, 1) + '\n');
renameSync(`${file}.${process.pid}`, file);
