// Photographs the places made with placekit.mjs and saves them as AVIF (a whole scene in under about 175 KB).
//   node scripts/illustrations/shapes/placepack.mjs plant-all plant-1 …      → src/assets/anatomy/<id>-light.avif, <id>-dark.avif
//   … --png <dir> [--only light|dark] [--scale 0.5]                          → previews only, on the page colour
// Each view needs a "<id>-night" twin with the colours of the dark picture. A view with "pad" was framed that many pixels
// too wide on every side (soft shadows are wrong at the very edge of a photograph); the margin is cut off here.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { slot } from '../slot.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? undefined : argv.splice(i, 2)[1]; };
const dir = opt('png'), only = opt('only'), scale = Number(opt('scale') ?? 1), max = Number(opt('kb') ?? 172) * 1024, ids = argv, VD = 'scripts/illustrations/anatomy/views/', D = 'research/evidence/anatomy/';
const all = Object.fromEntries(readdirSync(VD).flatMap((f) => JSON.parse(readFileSync(VD + f))).map((v) => [v.id, v])); if (!ids.length) throw new Error('usage: placepack.mjs <view id…>');
const HUE = Object.fromEntries([...readFileSync('src/styles/tokens.css', 'utf8').matchAll(/--hue-([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const jobs = ids.flatMap((id) => [['light', all[id]], ['dark', all[`${id}-night`] ?? all[id]]].filter(([t]) => !only || only === t).map(([theme, v]) => { if (!v) throw new Error(`no view ${id}`); return { id, theme, v }; }));
const html = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/illustrations/anatomy/studio.js"></script>`, types = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = resolve('.' + p); if (!f.startsWith(resolve('.')) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const need = new Set(jobs.flatMap(({ v }) => v.parts.map((p) => (p.id.includes('/') ? p.id.split('/')[0] : 'body')))), urls = Object.fromEntries([...need].map((n) => [n === 'body' ? '' : `${n}/`, n === 'body' ? `/${D}body.glb` : `/${D}${existsSync(`${D}shapes/${n}.glb`) ? 'shapes' : 'hra'}/${n}.glb`]));
await slot();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('✗', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.studioReady); const names = new Set(await p.evaluate((u) => window.load(u), urls));
  if (dir) mkdirSync(dir, { recursive: true });
  for (const { id, theme, v } of jobs) {
    const s = (n) => Math.round(n * scale), pad = s(v.pad ?? 0), parts = v.parts.map((q) => ({ ...q, color: HUE[q.color] ?? q.color, cutColor: HUE[q.cutColor] ?? q.cutColor })), lost = parts.filter((q) => !names.has(q.id)).map((q) => q.id); if (lost.length) console.log(`✗ ${id}: no part ${lost}`);
    const url = await p.evaluate((x) => window.shoot(x).url, { ...v, w: s(v.w), h: s(v.h), parts, theme });
    const im = await sharp(Buffer.from(url.split(',')[1], 'base64')).extract({ left: pad, top: pad, width: s(v.w) - 2 * pad, height: s(v.h) - 2 * pad }).png().toBuffer();
    if (dir) { await sharp(im).flatten({ background: theme === 'light' ? '#f8edf3' : '#12131f' }).png().toFile(join(dir, `${id}-${theme}.png`)); console.log(id, theme); continue; }
    const at = (quality, effort) => sharp(im).avif({ quality, effort }).toBuffer(); let lo = 24, hi = 64, o; while (hi - lo > 3) { const q = Math.round((lo + hi) / 2); (await at(q, 2)).length <= max ? (lo = q) : (hi = q); } for (; (o = await at(lo, 4)).length > max + 6000 && lo > 12; lo -= 2);
    const f = `src/assets/anatomy/${id}-${theme}.avif`; writeFileSync(`${f}.tmp`, o); renameSync(`${f}.tmp`, f); console.log(`${id}-${theme} q${lo} ${Math.round(o.length / 1024)} KB ${s(v.w) - 2 * pad}×${s(v.h) - 2 * pad}`);
  }
} finally { await b.close(); srv.close(); }
