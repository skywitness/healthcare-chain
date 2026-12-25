// Pictures for artery-plaque, kidney-filter and taiwan-map: photographs the views with anatomy/render.mjs and packs them as AVIF
// (≤ 172 KB each). Like scenepack.mjs, but a view needs no "-night" twin: the colour for the dark picture is `dark` on its parts.
//   node scripts/illustrations/shapes/avifpack.mjs ap-whole ap-clot …   → src/assets/anatomy/<id>-light.avif, <id>-dark.avif
//   --draft: fast, rough encoding; --pack: reuse the PNGs in $SCENEPACK_TMP (default .astro/scenepack)
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const sharp = createRequire(import.meta.url)('sharp'), args = process.argv.slice(2), draft = args.includes('--draft'), ids = args.filter((a) => !a.startsWith('--')), tmp = process.env.SCENEPACK_TMP ?? '.astro/scenepack', MAX = 172 * 1024;
if (!ids.length) throw new Error('usage: avifpack.mjs <view id…>');
mkdirSync(tmp, { recursive: true });
if (!args.includes('--pack')) execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...ids, '--png', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const id of ids) for (const theme of ['light', 'dark']) {
  const png = await sharp(join(tmp, `${id}-${theme}.png`)).toBuffer(), at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let q = 45, b;
  if (draft) b = await at(q, 0);
  else { let lo = 26, hi = 64; while (hi - lo > 3) { q = Math.round((lo + hi) / 2); (await at(q, 3)).length <= MAX ? (lo = q) : (hi = q); } for (q = lo; (b = await at(q, 5)).length > MAX + 6000; q -= 2); }
  const f = `src/assets/anatomy/${id}-${theme}.avif`; writeFileSync(`${f}.${process.pid}`, b); renameSync(`${f}.${process.pid}`, f); console.log(`${id}-${theme} q${q} ${Math.round(b.length / 1024)} KB`);
}
