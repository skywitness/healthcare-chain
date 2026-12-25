/**
 * Colours and cameras of the neuron-synapse pictures → anatomy/views/neuron-synapse.json, and the packed pictures.
 *   node scripts/illustrations/shapes/synapse-views.mjs                    → the views
 *   node scripts/illustrations/shapes/synapse-views.mjs pack [--png] [id…]  → photographs them and saves src/assets/anatomy/<id>-<theme>.avif,
 *     each below its size in PACK (--png: use the pictures that are already in $SCENEPACK_TMP, default .astro/scenepack; --draft: fast and rough)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { camera } from './kidney-kit.mjs';
import { stage } from './worldkit.mjs';
const NERVE = ['#a87ad6', '#a77be6'], NEXT = ['#5b9fd6', '#3c80c4'], DRUG = ['#1f9ccf', '#2fb4ee'], MSG = ['#f28a1e', '#ffb03a', 'glow'], PINK = ['#f3b3cd', '#c66b98'];
/** part → [light, dark, look, opacity] */
const C = {
  'synapse-gap': { 'back-pre': ['#efdcf1', '#2f2048', 'glow'], 'back-post': ['#cfe3f3', '#16293f', 'glow'], 'back-out': ['#fbf0ea', '#1a1626', 'glow'], 'back-glia': ['#f6cf9c', '#5b3c22', 'glow'], 'pre-heads': ['#b78be0', '#9a70dc'], 'pre-fat': ['#fdf3dc', '#b39d6c'], 'post-heads': ['#6fb0e2', '#4a8fd2'], 'post-fat': ['#fdf3dc', '#b39d6c'], 'glia-heads': ['#eeaa5c', '#c07f3c'], 'glia-fat': ['#fdf3dc', '#b39d6c'], bubble: ['#f2aecb', '#b65f8e'], 'bubble-heads': ['#ee9fc2', '#d06c9e'], 'bubble-fat': ['#fdf3dc', '#b39d6c'], 'nub-a': ['#d884ae', '#e08fb8'], 'nub-b': ['#c76aa0', '#a84f86'], messenger: MSG, 'messenger-late': MSG, gate: ['#2fa7a2', '#33b3b0'], 'gate-out': ['#7ccfc4', '#1f8a8c'], 'gate-in': ['#218a88', '#5fd0c8'], 'receiver-a': ['#3f6fc4', '#6f9cf2'], 'receiver-b': ['#5f8fdc', '#4f7ad6'], 'receiver-face': ['#c3d6f6', '#26407c', 'glow'], ion: ['#ffffff', '#ffffff', 'glow'], calcium: ['#19c08a', '#3df0b0', 'glow'], pump: ['#4fa64a', '#63bd55'], drug: DRUG, thread: ['#c9a0d8', '#7a58a0'], snare: ['#7a3f96', '#d9a8f0'], bridge: ['#b9a7c4', '#6f6488'], scaffold: ['#7fa3c8', '#40689a'], 'scaffold-b': ['#5f86b4', '#5a86bd'], fibre: ['#a9cbe6', '#2f5480'] },
};
C['neuron-net'] = { vessel: ['#d8344c'], 'vessel-cell': ['#8f2036'], hero: NERVE, 'hero-in': ['#f3e0f4', '#4d346c'], nucleus: ['#6b3fa0', '#8d6bff'], chromatin: ['#8f6bc0', '#6b4fc0'], nucleolus: ['#4a2478', '#c9b0ff'], grains: ['#7d5bb0', '#cdb5ff'], mito: ['#e0574a', '#e56d5c'], brake: ['#3fa66a', '#4fc080'] };
C['synapse-scene'] = { ground: ['#f0cfdd', '#161024', 'glow'], 'felt-0': ['#ecc4d5', '#221940', 'plain'], 'felt-1': ['#f5dbe6', '#2a1f48', 'plain'], 'felt-2': ['#e4b8cc', '#1d1536', 'plain'], far: ['#e2bcd8', '#3d2c58'], mid: ['#d2a3cf', '#6a4b90'], star: ['#f2bd86', '#a56c38'], 'bubble-deep': ['#e3a4c4', '#8a4a72'], string: ['#f2b3a2', '#a8604e'], ending: ['#ef9a86', '#e88a70'], cable: NERVE, myelin: ['#f6dc9e', '#d9b56c'], 'myelin-open': ['#f6dc9e', '#d9b56c'], channel: ['#2fa7a2', '#38b5b5'], wrapper: ['#eeb04c', '#c98a34'], button: NERVE, 'button-in': ['#f6e6f5', '#38254f'], next: NEXT, 'next-in': ['#dfeef8', '#1b334d'], helper: ['#eeaa5c', '#c07f3c'], bubble: PINK, cup: NERVE, messenger: MSG, gate: ['#2fa7a2', '#33b3b0'], calcium: ['#19c08a', '#3df0b0', 'glow'], receiver: ['#3f6fc4', '#6f9cf2'], scaffold: ['#5f86b4', '#5a86bd'], pump: ['#4fa64a', '#63bd55'], 'mito-shell': ['#e8806f', '#d9605a'], 'mito-gap': ['#fbd9cf', '#4a1f2a'], 'mito-fold': ['#d8574a', '#f08a7a'], track: ['#8a6ab8', '#b79bff'], skeleton: ['#9cc0dd', '#3a6a96'], stack: ['#f1c88b', '#a8814c'], grain: ['#c9a9d8', '#6a4c8c'] };
C['synapse-sick'] = { hero: ['#b49bc4', '#8f7aa8'], ending: ['#ef9a86', '#e88a70'], tangle: ['#d9541e', '#ff8a4a', 'glow'], 'plaque-core': ['#b92f63', '#c93a72'], plaque: ['#e0588c', '#ec6c9e'], swollen: ['#b49bc4', '#8f7aa8'], cleaner: ['#c062cf', '#b152cf'] };
C['synapse-nigra'] = { ground: ['#f0cfdd', '#161024', 'glow'], 'felt-0': ['#ecc4d5', '#221940', 'plain'], 'felt-1': ['#f5dbe6', '#2a1f48', 'plain'], 'felt-2': ['#e4b8cc', '#1d1536', 'plain'], small: ['#a487c4', '#5a4690'], vessel: ['#dc4a60', '#a83248'], body: ['#c98f6e', '#b5734f'], plasm: ['#f3d6bd', '#6b3f2c'], 'body-sick': ['#cdb5ae', '#8d7772'], 'plasm-sick': ['#ecdcd6', '#54423f'], kernel: ['#dcc0d6', '#9a7aa8'], 'kernel-dot': ['#a57cb4', '#7a5a90'], loose: ['#4a2417', '#8a5638'], pigment: ['#4a2417', '#2a120c'], lewy: ['#dc3f7d', '#f0558f'], 'lewy-halo': ['#fbdbe6', '#8a3a5c'], cleaner: ['#c062cf', '#b152cf'] };
C['synapse-lens'] = { 'sert-body': ['#4fa64a', '#4fa64a'], 'sert-face': ['#c9e8bd', '#1f4a26', 'glow'], 'sert-heads': ['#b78be0', '#9a70dc'], 'sert-tails': ['#f7e6b8', '#b39a5e'], drug: DRUG, serotonin: MSG, 'gaba-alpha': ['#d9689b', '#c9578c'], 'gaba-beta': ['#8f7be0', '#7d6be0'], 'gaba-gamma': ['#e2b04c', '#cf9a3a'], 'gaba-alpha-face': ['#f8cfe0', '#5a2140', 'glow'], 'gaba-beta-face': ['#d9d2fa', '#33287a', 'glow'], 'gaba-gamma-face': ['#fae6b8', '#5e4313', 'glow'], gaba: ['#3fa66a', '#4fc080', 'glow'], 'drug-gaba': DRUG, 'gaba-heads': ['#b78be0', '#9a70dc'], 'gaba-tails': ['#f7e6b8', '#b39a5e'], chloride: ['#ffffff', '#ffffff', 'glow'], 'tau-a': ['#d9541e', '#ff8a4a'], 'tau-b': ['#f0925c', '#d9632a'], 'abeta-a': ['#d8437c', '#ec5c94'], 'abeta-b': ['#f08fb4', '#b93a6c'] };
const all = (file, but = []) => Object.entries(C[file]).filter(([k]) => !but.includes(k)).map(([k, [color, dark, look, opacity]]) => ({ id: `${file}/${k}`, color, ...(dark && { dark }), ...(look && (look === 'plain' ? { plain: true } : { look })), ...(opacity && { opacity }) }));
const V = [], RECTS = {}, view = (id, cam, rect, w, parts, lines = 0.8) => { RECTS[id] = rect; V.push({ id, w, h: Math.round((w * (rect[3] - rect[1])) / (rect[2] - rect[0])), box: cam.box(rect), az: cam.az, el: cam.el, lines, parts }); };
/** the gap: drawn on the contact at 1 unit = 25 Å */
export const GAPCAM = camera(-10, 17);
view('ns-gap', GAPCAM, [-1130, -600, 1130, 671], 1600, all('synapse-gap', ['drug', 'messenger-late']), 0.7);
view('ns-block', GAPCAM, [-560, -400, 1130, 551], 1500, all('synapse-gap', ['calcium']), 0.7);
/** head and brain */
export const HEAD = camera(-72, 8);
const SKIN = { id: 'skin', color: '#c7a3d0', look: 'ghost', opacity: 0.9 }, GLASS = (o) => [{ id: 'synapse-brain/cortex-l', color: '#d3a9e4', look: 'glass', opacity: o }, { id: 'synapse-brain/cerebellum', color: '#b98fd6', look: 'glass', opacity: 0.3 }];
view('ns-head', HEAD, [-62, 1372, 208, 1642], 760, [SKIN, { id: 'synapse-brain/stem', color: '#d98f6c' }, { id: 'synapse-brain/cortex-r', color: '#d3a9e4', dark: '#b98be0' }, ...GLASS(0.34)]);
view('ns-deep', HEAD, [-62, 1372, 208, 1642], 900, [SKIN, { id: 'synapse-brain/stem', color: '#d9a98c', dark: '#8a6a7a', look: 'glass', opacity: 0.16 }, { id: 'synapse-brain/striatum', color: '#2fa7a2', dark: '#33b3b0' }, { id: 'synapse-brain/nigra', color: '#6b2510', dark: '#ff9a3a', look: 'glow' }, ...GLASS(0.08)]);
{ const N = stage(640, 600, 14); V.push({ id: 'ns-nigra', w: 1280, h: 1200, box: N.box(0, 0, 640, 600), el: 14, lines: 0.7, parts: all('synapse-nigra') }); }
/** round windows */
const FRONT = camera(-10, 14), SIDE = camera(0, 0), only = (re) => all('synapse-lens').filter((p) => re.test(p.id));
view('ns-sert', FRONT, [-100, -112, 100, 88], 640, only(/sert|\/drug$|serotonin/));
view('ns-gaba', FRONT, [-108, -88, 108, 128], 640, only(/gaba|chloride/));
view('ns-tau', SIDE, [-280, -280, 280, 280], 520, only(/tau/), 0.6);
view('ns-abeta', SIDE, [-280, -280, 280, 280], 520, only(/abeta/), 0.6);
/** the tissue: every tile is cut from the same stage and lies exactly on the drawing */
const K = stage(1200, 675, 14), tissue = (id, [x, y, w, h], px, parts, lines = 0.8) => V.push({ id, w: px, h: Math.round((px * h) / w), box: K.box(x, y, w, h), el: 14, lines, parts });
const nn = (more = []) => all('neuron-net', more), NET = [...nn(), ...all('synapse-scene')], SICK = [...nn(['hero', 'grains', 'mito', 'brake']), ...all('synapse-scene', ['ending', 'string', 'wrapper']), ...all('synapse-sick')];
tissue('ns-net', [0, 0, 1200, 675], 1600, NET);
tissue('ns-cell', [250, 14, 560, 315], 1600, NET, 0.7);
tissue('ns-axon', [490, 176, 450, 253.1], 1500, NET, 0.7);
tissue('ns-end', [752, 312, 440, 247.5], 1600, NET, 0.7);
tissue('ns-sick', [250, 14, 560, 315], 1600, SICK, 0.7);
{ const lit = /\/(far|mid|hero|hero-in|ending|string|cable|nucleus|chromatin|nucleolus)$/, near = /\/(myelin|myelin-open|channel|wrapper|brake|star|button|button-in)$/, pale = /far|string|chromatin/, deep = /nucleus|nucleolus|hero-in/; tissue('ns-storm', [200, 0, 800, 450], 1100, NET.flatMap((p) => (near.test(p.id) ? [p] : lit.test(p.id) ? [{ id: p.id, color: pale.test(p.id) ? '#f2b04a' : deep.test(p.id) ? '#d9730d' : '#ef9010', dark: pale.test(p.id) ? '#d99a2c' : deep.test(p.id) ? '#ff8a2a' : '#ffc233', look: 'glow' }] : [])), 0.7); }

writeFileSync('scripts/illustrations/anatomy/views/neuron-synapse.json', '[\n' + V.map((v) => JSON.stringify(v)).join(',\n') + '\n]\n');
for (const [k, r] of Object.entries(RECTS)) console.log(k, JSON.stringify(r));

if (process.argv[2] === 'pack') {
  const PACK = { 'ns-head': 26, 'ns-deep': 34, 'ns-net': 84, 'ns-cell': 74, 'ns-axon': 56, 'ns-end': 74, 'ns-gap': 80, 'ns-block': 64, 'ns-sert': 32, 'ns-gaba': 34, 'ns-tau': 26, 'ns-abeta': 24, 'ns-sick': 72, 'ns-nigra': 74, 'ns-storm': 40 }; // KB
  const args = process.argv.slice(3), ids = args.filter((a) => !a.startsWith('--')), list = ids.length ? ids : Object.keys(PACK), tmp = process.env.SCENEPACK_TMP ?? '.astro/scenepack', sharp = createRequire(import.meta.url)('sharp'); mkdirSync(tmp, { recursive: true });
  if (!args.includes('--png')) execFileSync('node', ['scripts/illustrations/anatomy/render.mjs', ...list, '--png', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
  let sum = 0;
  for (const id of list) for (const theme of ['light', 'dark']) {
    const png = readFileSync(`${tmp}/${id}-${theme}.png`), at = (quality, effort) => sharp(png).avif({ quality, effort }).toBuffer(); let lo = 24, hi = 66; if (args.includes('--draft')) lo = 38; else while (hi - lo > 3) { const q = Math.round((lo + hi) / 2); (await at(q, 2)).length <= PACK[id] * 1080 ? (lo = q) : (hi = q); }
    const b = await at(lo, args.includes('--draft') ? 0 : 5); writeFileSync(`src/assets/anatomy/${id}-${theme}.avif`, b); sum += b.length; console.log(`${id}-${theme} q${lo} ${Math.round(b.length / 1024)} KB`);
  }
  console.log(`${Math.round(sum / 1024)} KB together`);
}
