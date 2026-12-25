// Finishing for the scale-journey pictures: photographs the views (render.mjs), puts sharp subjects on softened
// backgrounds, grades both themes, and saves opaque files (the body on pure white or black, for multiply / screen blending) of at most 180 KB to src/assets/anatomy.
//   node scripts/illustrations/shapes/journey-finish.mjs [--raw] <temp folder> [picture…]      (--raw: reuse the photographs)
// First build the models: journey-lobule.mjs, journey-cell.mjs, journey-nucleus.mjs, journey-dna.mjs (body.glb: anatomy/build.mjs).
// Running render.mjs alone on these ids also works, but gives larger, plainer pictures.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
const args = process.argv.slice(2), raw = args[0] === '--raw' && !!args.shift(), [tmp, ...only] = args; if (!tmp) throw new Error('usage: journey-finish.mjs [--raw] <temp folder> [picture…]');
const css = readFileSync('src/styles/tokens.css', 'utf8'), hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const [paper, night] = [...css.matchAll(/--plate-bg: (#[0-9a-f]{6});/g)].map((m) => hex(m[1])), dna = hex(css.match(/--hue-research-tools: (#[0-9a-f]{6});/)[1]);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = ([r, g, b]) => ({ r, g, b });
const FOG = { light: mix(paper, dna, 0.1), dark: mix(night, dna, 0.09) }, PLAIN = { light: paper, dark: night };
// w: finished width; back: softened background view, blur in px, veil = how far it fades into the fog (light, dark)
const PICTURES = {
  'journey-body': { w: 600, bg: { light: [255, 255, 255], dark: [0, 0, 0] } }, 'journey-liver': { w: 1500, bg: PLAIN, grade: [0.84, 1.05] }, 'journey-lobule': { w: 1200, soften: 0.6, lift: [1.16, 1.08], grade: [0.86, 1.2] }, 'journey-cell': { w: 1500, lift: [1.08, 1.06], grade: [0.8, 1.22] }, 'journey-nucleus': { w: 1500, lift: [1.05, 1.03], grade: [0.82, 1.2] },
  'journey-chromosome': { w: 1500, back: 'journey-chromosome-back', blur: 2.2, veil: [0.62, 0.66], shadow: 14 }, 'journey-fibre': { w: 900, soften: 0.6, bg: { light: mix(paper, dna, 0.55), dark: mix(night, dna, 0.22) } },
  'journey-nucleosome': { w: 1500, back: 'journey-nucleosome-back', blur: 3.2, veil: [0.6, 0.62], shadow: 12 }, 'journey-helix': { w: 1500, back: 'journey-helix-back', blur: 9, veil: [0.66, 0.66], shadow: 14 }, 'journey-pair': { w: 1500, back: 'journey-pair-back', blur: 3, veil: [0.7, 0.7], shadow: 12 },
};
const todo = Object.keys(PICTURES).filter((k) => !only.length || only.includes(k));
if (!raw) execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...todo.flatMap((k) => [k, PICTURES[k].back ?? []].flat()), '--png', '--out', tmp], { stdio: 'inherit' });
const F = 'src/assets/anatomy/', made = {};
for (const id of todo) for (const t of ['light', 'dark']) {
  const p = PICTURES[id], dark = t === 'dark', src = `${tmp}/${id}-${t}.png`, m = await sharp(src).metadata(), W = p.w, H = Math.round((W * m.height) / m.width), size = (f) => sharp(f).resize(W, H, { fit: 'fill' });
  let im; const fog = (p.bg ?? FOG)[t];
  if (p.back) {
    const v = p.veil[dark ? 1 : 0], back = await size(`${tmp}/${p.back}-${t}.png`).flatten({ background: rgb(fog) }).blur(p.blur).linear([1 - v, 1 - v, 1 - v], fog.map((c) => c * v)).removeAlpha().png().toBuffer(), front = await size(src).png().toBuffer();
    const layers = [{ input: front }]; if (p.shadow) { const a = await sharp(front).extractChannel(3).blur(p.shadow).linear(dark ? 0.75 : 0.42, 0).raw().toBuffer(); const s = await sharp({ create: { width: W, height: H, channels: 3, background: rgb(dark ? night : mix(dna, [30, 10, 60], 0.6)) } }).joinChannel(a, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer(); layers.unshift({ input: s, left: 0, top: 0 }); }
    im = sharp(back).composite(layers);
  } else im = size(src).flatten({ background: rgb(fog) });
  let buf = await im.png().toBuffer(); if (p.soften) buf = await sharp(buf).blur(p.soften).png().toBuffer(); const g = dark ? p.grade : p.lift; if (g) buf = await sharp(buf).modulate({ brightness: g[0], saturation: g[1] }).png().toBuffer();
  const out = `${F}${id}-${t}.webp`; for (const q of [86, 80, 74, 68, 62, 56, 50, 45, 40]) { writeFileSync(out, await sharp(buf).webp({ quality: q, effort: 6 }).toBuffer()); if (statSync(out).size <= 176 * 1024) { console.log(id, t, `${W} × ${H}`, `q${q}`, `${Math.round(statSync(out).size / 1024)} KB`); break; } if (q === 40) console.log('✗ too big', id, t, statSync(out).size); }
  const view = JSON.parse(readFileSync('scripts/illustrations/anatomy/views/journey.json')).find((x) => x.id === id); made[id] = { w: W, h: H, mm: Math.round(view.box[2] - view.box[0]) };
}
const ix = `${F}index.json`, old = existsSync(ix) ? JSON.parse(readFileSync(ix)) : {}; writeFileSync(ix, JSON.stringify(Object.fromEntries(Object.entries({ ...old, ...made }).sort()), null, 1) + '\n');
