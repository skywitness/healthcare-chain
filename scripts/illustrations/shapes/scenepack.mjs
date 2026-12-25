// Whole-scene pictures (rna-medicines, gene-delivery): photographs the views with anatomy/render.mjs and packs them as AVIF,
// which keeps a scene with thousands of edges under 175 KB. A view "<id>-night" holds the colours of the dark picture.
//   node scripts/illustrations/shapes/scenepack.mjs rna-cell rna-sirna …   → src/assets/anatomy/<id>-light.avif, <id>-dark.avif
//   add --draft to keep only the PNGs (in $SCENEPACK_TMP, default .astro/scenepack)
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const sharp = createRequire(import.meta.url)('sharp'); const args = process.argv.slice(2), draft = args.includes('--draft'), ids = args.filter((a) => !a.startsWith('--')), tmp = process.env.SCENEPACK_TMP ?? '.astro/scenepack'; mkdirSync(tmp, { recursive: true });
if (!ids.length) throw new Error('usage: scenepack.mjs <view id…>');
execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...ids.flatMap((i) => [i, `${i}-night`]), '--png', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
if (!draft) for (const id of ids) for (const [theme, src] of [['light', `${id}-light`], ['dark', `${id}-night-dark`]]) {
  let b, q; for (q of [58, 54, 50, 46, 42, 38, 34]) { b = await sharp(join(tmp, `${src}.png`)).avif({ quality: q, effort: 5 }).toBuffer(); if (b.length <= 172 * 1024) break; }
  const f = `src/assets/anatomy/${id}-${theme}.avif`; writeFileSync(`${f}.tmp`, b); renameSync(`${f}.tmp`, f); console.log(`${id}-${theme} q${q} ${Math.round(b.length / 1024)} KB`);
}
