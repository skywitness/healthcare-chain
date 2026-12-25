// Photographs the relief map of Taiwan with taiwan-studio.js → src/assets/anatomy/tw-*-light.avif and -dark.avif
//   TW_DATA=<folder> node scripts/illustrations/shapes/taiwan-shots.mjs [view…] [--png dir] [--only light|dark] [--scale 0.5] [--kb 130] [--draft]
// Run taiwan.mjs first: it downloads the ground data into $TW_DATA, builds the places and writes ../anatomy/views/taiwan-map.json.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { slot } from '../slot.mjs';
import { DATA } from './taiwan-geo.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? undefined : argv.splice(i, 2)[1]; };
const di = argv.indexOf('--draft'), draft = di >= 0 && argv.splice(di, 1).length > 0, dir = opt('png'), only = opt('only'), scale = Number(opt('scale') ?? 1), kb = Number(opt('kb') ?? 0), file = opt('views') ?? 'scripts/illustrations/anatomy/views/taiwan-map.json', views = JSON.parse(readFileSync(file)).filter((v) => !v.id.endsWith('-night') && (!argv.length || argv.includes(v.id))), nights = Object.fromEntries(JSON.parse(readFileSync(file)).map((v) => [v.id, v]));
const G = 'research/evidence/anatomy/shapes/taiwan-map.glb', types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png' };
const html = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/shapes/taiwan-studio.js"></script>`;
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const root = p.startsWith('/relief/') ? resolve(DATA) : resolve('.'), f = resolve(root, '.' + p); if (!f.startsWith(root) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); await slot();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); p.setDefaultTimeout(400000); p.on('pageerror', (e) => console.log('✗', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('✗', m.text().slice(0, 700)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.studioReady); const names = existsSync(G) ? new Set(await p.evaluate((u) => window.load(u), `/${G}`)) : new Set(); if (dir) mkdirSync(dir, { recursive: true });
  for (const v of views) { let t0 = Date.now(); const n = await p.evaluate(([i]) => window.relief(i, '/relief'), [v.relief]); const lost = v.parts.filter((q) => !names.has(q.id.split('/')[1])); if (lost.length) console.log('✗ no part', lost.map((q) => q.id).join()); console.log(v.id, `${Math.round(n / 1000)}k triangles of land, ${Date.now() - t0} ms`);
    for (const theme of only ? [only] : ['light', 'dark']) { t0 = Date.now(); const src = theme === 'dark' ? (nights[`${v.id}-night`] ?? v) : v, w = Math.round(v.w * scale), h = Math.round(v.h * scale), url = await p.evaluate((x) => window.shoot(x), { ...v, w, h, theme, parts: src.parts.map((q) => ({ ...q, id: q.id.split('/')[1] })) }), shot = Buffer.from(url.split(',')[1], 'base64'), over = [];
      for (const q of v.insets ?? []) { await p.evaluate(([i]) => window.relief(i, '/relief'), [q.relief]); const u = await p.evaluate((x) => window.shoot(x), { ...v, w: Math.round(q.at[2] * w), h: Math.round(q.at[3] * h), theme, box: q.box, relief: q.relief, parts: [] }); over.push({ input: Buffer.from(u.split(',')[1], 'base64'), left: Math.round(q.at[0] * w), top: Math.round(q.at[1] * h) }); } if (over.length) await p.evaluate(([i]) => window.relief(i, '/relief'), [v.relief]);
      const png = over.length ? await sharp(shot).composite(over).png().toBuffer() : shot;
      if (dir) { await sharp(png).png().toFile(join(dir, `${v.id}-${theme}.png`)); console.log(v.id, theme, `${Date.now() - t0} ms`); continue; }
      const max = (kb || v.kb || 130) * 1024, at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let lo = 20, hi = draft ? 20 : 62; while (hi - lo > 2) { const q = Math.round((lo + hi) / 2); (await at(q, 3)).length <= max ? (lo = q) : (hi = q); } let q = draft ? 40 : lo, o; if (draft) o = await at(q, 0); else for (; (o = await at(q, 5)).length > max * 1.03; q -= 2); const f = `src/assets/anatomy/${v.id}-${theme}.avif`; writeFileSync(`${f}.tmp`, o); renameSync(`${f}.tmp`, f); console.log(`${v.id}-${theme} ${w}×${h} q${q} ${Math.round(o.length / 1024)} KB`); } }
} finally { await b.close(); srv.close(); }
