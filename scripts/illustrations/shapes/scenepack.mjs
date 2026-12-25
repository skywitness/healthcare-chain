// Whole-scene pictures (rna-medicines, gene-delivery): photographs the views with anatomy/render.mjs and packs them as AVIF,
// which keeps a scene with thousands of edges under 175 KB. A view "<id>-night" holds the colours of the dark picture.
//   node scripts/illustrations/shapes/scenepack.mjs rna-cell rna-sirna …   → src/assets/anatomy/<id>-light.avif, <id>-dark.avif
//   --q=44: one quality for all (lighter pages when a drawing has many pictures); --draft: fast, rough encoding; --pack: use the PNGs that are already in $SCENEPACK_TMP (default .astro/scenepack)
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const sharp = createRequire(import.meta.url)('sharp'); const args = process.argv.slice(2), draft = args.includes('--draft'), pack = args.includes('--pack'), fixed = Number(args.find((x) => x.startsWith('--q='))?.slice(4) ?? 0), ids = args.filter((a) => !a.startsWith('--')), tmp = process.env.SCENEPACK_TMP ?? '.astro/scenepack'; mkdirSync(tmp, { recursive: true });
if (!ids.length) throw new Error('usage: scenepack.mjs <view id…>');
if (!pack) execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...ids.flatMap((i) => [i, `${i}-night`]), '--png', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
const MAX = 172 * 1024;
for (const id of ids) for (const [theme, src] of [['light', `${id}-light`], ['dark', `${id}-night-dark`]]) {
  const png = await sharp(join(tmp, `${src}.png`)).toBuffer(), at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let q = 40, b;
  if (draft) b = await at(q, 0);
  else if (fixed) b = await at((q = fixed), 4);
  else { let lo = 28, hi = 62; while (hi - lo > 3) { q = Math.round((lo + hi) / 2); (await at(q, 3)).length <= MAX ? (lo = q) : (hi = q); } for (q = lo; (b = await at(q, 4)).length > MAX + 6000; q -= 2); }
  const f = `src/assets/anatomy/${id}-${theme}.avif`; writeFileSync(`${f}.tmp`, b); renameSync(`${f}.tmp`, f); console.log(`${id}-${theme} q${q} ${Math.round(b.length / 1024)} KB`);
}
