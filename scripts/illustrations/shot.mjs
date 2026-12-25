// Photograph a drawing on the bench (dev server must run: npm run dev -- --port 4400).
//   node scripts/illustrations/shot.mjs plate glp1-action <outDir> [--steps 0,1,2] [--only d-light,m-dark] [--port 4400] [--quality high]
// Writes <outDir>/<id>-<frame>-<step>.png and one contact sheet per frame: <id>-<frame>.png.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { slot } from './slot.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const [kind, id, out, ...rest] = process.argv.slice(2);
const opt = (n, d) => { const i = rest.indexOf(`--${n}`); return i < 0 ? d : rest[i + 1]; };
if (!kind || !id || !out) throw new Error('usage: shot.mjs plate|scene <id> <outDir>');
mkdirSync(out, { recursive: true });
const FRAMES = { 'd-light': [1120, 'light'], 'd-dark': [1120, 'dark'], 'm-light': [390, 'light'], 'm-dark': [390, 'dark'] };
const frames = opt('only', Object.keys(FRAMES).join()).split(',');
const url = `http://127.0.0.1:${opt('port', '4400')}/lab/${kind}/${id}/${kind === 'scene' ? `?quality=${opt('quality', 'high')}` : ''}`; // the software renderer here would pick the low tier
await slot();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(frames.map(async (f) => {
  const [width, colorScheme] = FRAMES[f];
  const p = await b.newPage({ viewport: { width, height: 1000 }, colorScheme, deviceScaleFactor: width < 500 ? 2 : 1 });
  // no hot reload: other people may be editing other drawings on the same dev server
  await p.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(400);
  const el = p.locator(kind === 'plate' ? '[data-lab] .plate__stage' : '[data-lab] .scene-stage').first();
  const n = await p.locator('[data-lab] :is(.plate__step, .scene-step)').count();
  const steps = opt('steps', [...Array(Math.max(1, n)).keys()].join()).split(',').map(Number); const shots = [];
  for (const s of steps) {
    if (n > 1) await p.locator('[data-lab] :is(.plate__step, .scene-step)').nth(s).evaluate((x) => x.click());
    await p.waitForTimeout(kind === 'scene' ? 2500 : 1150);
    const bad = await el.evaluate((root) => { const R = root.getBoundingClientRect(); const L = [...root.querySelectorAll('.stage__lab, .scene-label[data-on]')].filter((x) => x.offsetParent && getComputedStyle(x).opacity > 0.5).map((x) => [x.textContent.slice(0, 14), x.getBoundingClientRect()]).filter(([, r]) => r.right > R.left && r.left < R.right && r.bottom > R.top && r.top < R.bottom); const cut = L.filter(([, r]) => r.left < R.left - 1 || r.right > R.right + 1 || r.top < R.top - 1 || r.bottom > R.bottom + 1).map(([t]) => t); const hit = []; L.forEach(([t, r], i) => L.slice(i + 1).forEach(([u, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3) hit.push(`${t} × ${u}`); })); return { cut, hit }; });
    if (bad.cut.length || bad.hit.length) console.log(`⚠ ${f} step ${s}: cut off [${bad.cut}] overlapping [${bad.hit}]`);
    const file = join(out, `${id}-${f}-${s}.png`); await el.screenshot({ path: file }); shots.push(file);
  }
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) console.log(`⚠ ${f}: page is ${over}px too wide`);
  if (errs.length) console.log(`⚠ ${f}:`, errs.slice(0, 3));
  const cols = width < 500 ? 4 : 2, w = width < 500 ? 380 : 900; const im = await Promise.all(shots.map(async (s) => { const r = await sharp(s).resize(w).toBuffer({ resolveWithObject: true }); return { data: r.data, h: r.info.height }; }));
  const rows = []; for (let i = 0; i < im.length; i += cols) rows.push(im.slice(i, i + cols)); let y = 0; const comp = [];
  for (const r of rows) { r.forEach((x, i) => comp.push({ input: x.data, left: i * (w + 10), top: y })); y += Math.max(...r.map((x) => x.h)) + 10; }
  await sharp({ create: { width: cols * (w + 10), height: y, channels: 3, background: '#777' } }).composite(comp).png().toFile(join(out, `${id}-${f}.png`));
}));
await b.close(); console.log(`${id}: ${frames.join(', ')} → ${out}`);
