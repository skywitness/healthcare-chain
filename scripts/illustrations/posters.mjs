// Preview pictures of the 3D scenes, shown until three.js has loaded → src/assets/scene-posters/<id>-light.webp, <id>-dark.webp
//   npx astro dev --port 4400 --host 127.0.0.1      then: node scripts/illustrations/posters.mjs [scene id…]
import { mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), sharp = require('sharp');
const ids = process.argv.length > 2 ? process.argv.slice(2) : readdirSync('src/three/scenes');
mkdirSync('src/assets/scene-posters', { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) for (const colorScheme of ['light', 'dark']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 1000 }, colorScheme, reducedMotion: 'reduce' });
  await p.goto(`http://127.0.0.1:4400/lab/scene/${id}/`, { waitUntil: 'load' });
  await p.locator('ai-scene').first().scrollIntoViewIfNeeded();
  await p.waitForFunction(() => ['running', 'paused'].includes(document.querySelector('ai-scene').dataset.state), null, { timeout: 45000 });
  await p.waitForTimeout(3500);
  const box = await p.locator('ai-scene .scene-stage canvas').first().screenshot();
  const out = `src/assets/scene-posters/${id}-${colorScheme}.webp`, r = await sharp(box).webp({ quality: 80 }).toFile(out);
  console.log(out, `${r.width}×${r.height}`, `${Math.round(r.size / 1024)} KB`); await p.close();
}
await b.close();
