/**
 * Colours and cameras of the kidney-filter pictures → anatomy/views/kidney-filter.json. The drawing uses the same picture plane:
 * a picture's `rect` [left, bottom, right, top] is where it lies in the plane of its camera.
 *   node scripts/illustrations/shapes/kidney-views.mjs                    → the views
 *   node scripts/illustrations/shapes/kidney-views.mjs pack [--png] [id…]  → photographs them and saves src/assets/anatomy/<id>-<theme>.avif,
 *     each below its size in PACK (--png: use the pictures that are already in $SCENEPACK_TMP, default .astro/scenepack; --draft: fast and rough)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { camera } from './kidney-kit.mjs';

const RED = ['#dc3b52'], NUC = ['#6b3fa0', '#8d6bff'], POD = ['#3aaaa5', '#38b5b5'], POD2 = ['#6fc8bb', '#1f8f98'];
/** part → [light, dark, look, opacity] */
const C = {
  'nephron-block': { 'tissue-a': ['#ecc1b8', '#4b2c40', 'glow'], 'tissue-b': ['#e6b5be', '#432a45', 'glow'], 'tissue-hole': ['#f6dfd6', '#241527', 'glow'], 'tissue-gap': ['#d99aa2', '#331b2f', 'glow'], 'rays-a': ['#e8b6b1', '#4c2c41', 'glow'], 'rays-b': ['#dea4ac', '#43283f', 'glow'], 'rays-gap': ['#c98593', '#321a2e', 'glow'], 'tissue-nuclei': ['#b795c6', '#55448a'], top: ['#b5434f', '#8f3345'], 'side-a': ['#d58a90', '#5c3148'], 'side-b': ['#c97c8c', '#4f2b45'] },
  'nephron-tubes': { 'pct-first': ['#f3a35f', '#e08a4c'], pct: ['#f3a35f', '#e08a4c'], thin: ['#ffd45e', '#eab63a'], thick: ['#e5a84f', '#c98a34'], dct: ['#eebc4e', '#d59d35'], cd: ['#ffcf52', '#e6ac34'], 'dct-more': ['#eebc4e', '#d59d35'], 'pct-more': ['#f3a35f', '#e08a4c'], 'loops-more': ['#efbd8a', '#a8713f'], 'open-gut': ['#fff0c4', '#8a6a3a'], 'open-brush': ['#d9763f', '#c4622f'], 'open-cells': ['#f9bd84', '#c87f4a'], 'open-nuclei': NUC, 'open-mito': ['#c9554a', '#a43c3c'], 'open-ends': ['#f9bd84', '#c87f4a'], 'side-cap': RED, 'side-cap-in': ['#f7b3a6', '#a86268'], 'side-cap-rim': ['#f3827e', '#d9606a'], 'side-red': RED, 'sol-water': ['#4aa8e8', '#5fb7f0', 'glow'], 'sol-salt': ['#ffffff', '#f2f0ff', 'glow'], 'sol-sugar': ['#ffd42e', '#ffe04a', 'glow'], 'sol-urea': ['#a8c93a', '#c4e04f', 'glow'], artery: ['#d8344c'], vein: ['#5f7fd0', '#4f6fc8'], afferent: ['#d8344c'], efferent: ['#c9405e'], 'net-red': ['#d8344c'], 'net-mid': ['#a44d8c', '#a04c94'], 'net-blue': ['#5f7fd0', '#4f6fc8'], 'capsule-in': ['#fdeee2', '#5d4668'], 'capsule-out': ['#f3a68f', '#a86a62'], 'capsule-rim': ['#f6ab95', '#c98a7a'], 'capsule-nuclei': NUC },
  'nephron-tuft': { loops: ['#e8566a', '#d8445c'], 'loops-in': ['#f7b3a6', '#a86268'], 'feet-a': POD, 'feet-b': POD2, podocytes: POD, 'podocyte-nuclei': NUC, 'cut-wall': ['#f9c9ba', '#e08a86'], 'cut-feet': POD, 'cut-mesh': ['#cfa7cf', '#7a5a94'], 'mesh-nuclei': NUC, red: RED },
};
C['kidney-cut'] = { rind: ['#f3c9c0', '#b06a78'], cortex: ['#cf6a5f', '#a4484e'], 'pyramid-a': ['#9c3450', '#7c2a4c'], 'pyramid-b': ['#b8475f', '#94375a'], sinus: ['#f0c98a', '#5b3a22'], back: ['#a83f4c', '#8a3046'], glomeruli: ['#8f2036', '#ff8a7a'], pelvis: ['#f9e6b2', '#d9b67e'], 'pelvis-in': ['#ffd76a', '#c08a2e'], ureter: ['#f7dc9a', '#d9b066'], fat: ['#ffdf8e', '#b97f3e'], artery: RED, vein: ['#5f7fd0', '#4f6fc8'], 'artery-twigs': RED, 'vein-twigs': ['#5f7fd0', '#4f6fc8'] };
C['kidney-wall'] = { endo: ['#f39aa0', '#c9586e'], fuzz: ['#fbb9b4', '#dc7f90', 'glow'], gbm: ['#e3b884', '#8d7040', 'glow'], web: ['#fff1cc', '#d9bd80', 'glow'], 'feet-a': ['#339a97', '#2a9a9c', 'glow'], 'feet-b': ['#5fb3a8', '#1d7f88', 'glow'], zip: ['#ffe9a8', '#ffe08a', 'glow'], red: RED, water: ['#4aa8e8', '#5fb7f0', 'glow'], salt: ['#ffffff', '#f2f0ff', 'glow'], sugar: ['#ffd42e', '#ffe04a', 'glow'], urea: ['#a8c93a', '#c4e04f', 'glow'] };
C['kidney-sick'] = C['kidney-wall'];
C['kidney-fibre'] = { wall: ['#fbefdc', '#cdb594', 'glow'], hole: ['#d9bf9c', '#7d664c'], inside: ['#f9d3cc', '#6a3f50', 'glow'], outside: ['#f3e4cd', '#a58f72'], red: RED, urea: ['#a8c93a', '#c4e04f', 'glow'], salt: ['#ffffff', '#f2f0ff', 'glow'], water: ['#4aa8e8', '#5fb7f0', 'glow'] };
C['nephron-wide'] = C['nephron-block'];
{ // the neighbour, a little paler
  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join(''), F = { ...C['nephron-tubes'], ...C['nephron-tuft'], arc: C['nephron-tubes'].artery, 'arc-vein': C['nephron-tubes'].vein }; for (const k of ['artery', 'vein', 'dct-more', 'pct-more']) delete F[k];
  C['nephron-far'] = Object.fromEntries(Object.entries(F).map(([k, [l, d = l, look]]) => [k, k.startsWith('arc') ? [l, d] : [mix(l, '#f3cdc4', 0.4), mix(d, '#4a2c44', 0.4), look]]));
}
C['nephron-scar'] = { ...C['nephron-tuft'], scar: ['#d9c6dc', '#8d7aa6'], 'scar-rings': ['#a78abf', '#6d58a8'], leak: ['#f0a92e', '#ffc53d', 'glow'] };
const all = (file, but = []) => Object.entries(C[file]).filter(([k]) => !but.includes(k)).map(([k, [color, dark, look, opacity]]) => ({ id: `${file}/${k}`, color, ...(dark && { dark }), ...(look && { look }), ...(opacity && { opacity }) }));

/** picture plane of each camera, in the units of its world */
export const NEPHRON = camera(-20, 16);
/** a rect round a point of the world */
const around = (cam, p, w, h, dx = 0, dy = 0) => { const [x, y] = cam.screen(p); return [x - w / 2 + dx, y - h / 2 + dy, x + w / 2 + dx, y + h / 2 + dy].map((v) => +v.toFixed(1)); };
const V = [], RECTS = {}; const view = (id, cam, rect, w, parts, lines = 0.8) => { RECTS[id] = rect; V.push({ id, w, h: Math.round((w * (rect[3] - rect[1])) / (rect[2] - rect[0])), box: cam.box(rect), az: cam.az, el: cam.el, lines, parts }); };

const N = (tuft) => [...all('nephron-block'), ...all('nephron-tubes'), ...all(tuft)];
view('kf-block', NEPHRON, [-120, -1010, 640, 115], 1250, N('nephron-tuft'));
view('kf-wide', NEPHRON, [-600, -690, 640, 7.5], 1600, [...all('nephron-wide'), ...all('nephron-tubes'), ...all('nephron-tuft'), ...all('nephron-far')]);
view('kf-tuft', NEPHRON, [0, -335, 420, -85], 1600, N('nephron-tuft'), 0.7);
view('kf-scar', NEPHRON, [70, -330, 312, -98], 1000, N('nephron-scar'), 0.7);
view('kf-tubule', NEPHRON, around(NEPHRON, [392, -328, 10], 236, 148), 1500, N('nephron-tuft'), 0.7);

export const KIDNEY = camera(28, 8);
view('kf-kidney', KIDNEY, [-330, -330, 230, 330], 1200, all('kidney-cut'));

export const WALL = camera(-20, 30);
view('kf-wall', WALL, [-640, -350, 640, 370], 1600, all('kidney-wall'));
view('kf-pass', WALL, [-480, -300, 160, 110], 1500, all('kidney-wall'));
const SICK = camera(-14, 22); view('kf-sick', SICK, [-330, -440, 330, 220], 900, all('kidney-sick', ['red', 'water', 'salt', 'sugar', 'urea']));
const FIBRE = camera(-10, 8); view('kf-fibre', FIBRE, [-190, -190, 190, 190], 800, all('kidney-fibre'));

view('kf-body', camera(0, 0), [-150, 770, 150, 1370], 520, [{ id: 'skin', color: '#c7a3d0', look: 'ghost', opacity: 0.9 }, { id: 'bones', color: '#cdb9d6', look: 'ghost', opacity: 0.6 }, { id: 'aorta', color: '#dc3b52' }, { id: 'arteries', color: '#dc3b52', look: 'glass', opacity: 0.3 },  { id: 'bladder', color: '#f2b13d' }, { id: 'ureters', color: '#f7d98a', dark: '#e8b85a' }, { id: 'kidneys', color: '#b8405a', dark: '#c94862' }], 0.7);

writeFileSync('scripts/illustrations/anatomy/views/kidney-filter.json', '[\n' + V.map((v) => JSON.stringify(v)).join(',\n') + '\n]\n');
for (const [k, r] of Object.entries(RECTS)) console.log(k, JSON.stringify(r));

if (process.argv[2] === 'pack') {
  const PACK = { 'kf-body': 42, 'kf-kidney': 68, 'kf-block': 96, 'kf-wide': 96, 'kf-tuft': 84, 'kf-scar': 54, 'kf-tubule': 74, 'kf-wall': 78, 'kf-pass': 74, 'kf-sick': 40, 'kf-dialysis': 38, 'kf-fibre': 40 }; // KB
  const args = process.argv.slice(3), ids = args.filter((a) => !a.startsWith('--')), list = ids.length ? ids : Object.keys(PACK), tmp = process.env.SCENEPACK_TMP ?? '.astro/scenepack', sharp = createRequire(import.meta.url)('sharp'); mkdirSync(tmp, { recursive: true });
  if (!args.includes('--png')) execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...list.flatMap((i) => (i === 'kf-dialysis' ? [i, `${i}-night`] : [i])), '--png', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
  const pad = JSON.parse(readFileSync('scripts/illustrations/anatomy/views/kidney-dialysis.json', 'utf8'))[0].pad; let sum = 0;
  for (const id of list) for (const theme of ['light', 'dark']) {
    let im = sharp(`${tmp}/${id === 'kf-dialysis' && theme === 'dark' ? `${id}-night` : id}-${theme}.png`); if (id === 'kf-dialysis') { const { width, height } = await im.metadata(); im = im.extract({ left: pad, top: pad, width: width - 2 * pad, height: height - 2 * pad }); }
    const png = await im.png().toBuffer(), at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let lo = 24, hi = 66; if (args.includes('--draft')) lo = 38; else while (hi - lo > 3) { const q = Math.round((lo + hi) / 2); (await at(q, 2)).length <= PACK[id] * 1080 ? (lo = q) : (hi = q); }
    const b = await at(lo, args.includes('--draft') ? 0 : 5); writeFileSync(`src/assets/anatomy/${id}-${theme}.avif`, b); sum += b.length; console.log(`${id}-${theme} q${lo} ${Math.round(b.length / 1024)} KB`);
  }
  console.log(`${Math.round(sum / 1024)} KB together`);
}
