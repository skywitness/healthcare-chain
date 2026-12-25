/**
 * Colours and cameras of the glp1-action pictures → anatomy/views/glp1-action.json. Photograph them with onco-pack.mjs (sizes in KB below):
 *   node scripts/illustrations/shapes/glp1-views.mjs && node scripts/illustrations/shapes/onco-pack.mjs gl-body --max 60
 */
import { writeFileSync } from 'node:fs';
import { camera } from './kidney-kit.mjs';

const V = [], C = {};
/** part → [day, night, look, opacity, opacity at night] */
const parts = (file, but = []) => Object.entries(C[file]).filter(([k]) => !but.includes(k)).map(([k, c]) => one(`${file}/${k}`, c));
const one = (id, [color, night = color, look, opacity, nightOpacity]) => ({ id, color, night, ...(look && { look }), ...(opacity !== undefined && { opacity }), ...(nightOpacity !== undefined && { nightOpacity }) });
const body = (o) => Object.entries(o).map(([k, c]) => one(k, c));
const view = (id, cam, rect, w, list, lines = 0.8) => V.push({ id, w, h: Math.round((w * (rect[3] - rect[1])) / (rect[2] - rect[0])), box: cam.box(rect), az: cam.az, el: cam.el, lines, parts: list });

C['glp1-stomach'] = { muscle: ['#d9705f', '#a8483f'], sub: ['#fbe0cf', '#d8a48f'], lining: ['#f29a86', '#d2655a'], meal: ['#e9c07a', '#a97f3c'], rice: ['#fffaf0', '#f0e4cb'], green: ['#5fae4a', '#5bb04a'], carrot: ['#f2802e', '#ef8436'], bean: ['#8a4a33', '#a25a3e'], drops: ['#e9c07a', '#d3a24f'] };
C['glp1-brain'] = { cortex: ['#e9b9cc', '#8f5f97'], callosum: ['#fdf1ec', '#d9c3dc'], white: ['#f7dfe2', '#b08db8'], thalamus: ['#d9a0bd', '#a3719f'], stem: ['#f0c3a4', '#b07a63'], cerebellum: ['#dfa1b9', '#86548c'], 'cere-white': ['#fbeae6', '#cdb0cf'], ventricle: ['#a9c3e8', '#46608f'], hypothalamus: ['#ffb92e', '#ffc23f', 'glow'], postrema: ['#ffb92e', '#ffc23f', 'glow'] };

{ const RED = ['#dc3b52', '#e8485f'], NUC = ['#6b3fa0', '#8d6bff'], GLP = ['#ffb41f', '#ffc53d', 'glow'];
  C['glp1-gut'] = { far: ['#f6cfcb', '#432a45', 'glow'], 'far-holes': ['#e3aeb2', '#2d1b31', 'glow'], mid: ['#fac9c2', '#6a3a55'], 'mid-holes': ['#d4888f', '#3a2036'], near: ['#f8b3aa', '#8f4a63'], 'near-holes': ['#b9606d', '#4a2238'], back: ['#f8b3aa', '#8f4a63'], brush: ['#fbd9a8', '#e0a86a', 'glow'], cells: ['#f7b9a6', '#b8697a'], goblets: ['#e8a6c8', '#9c5a8f'], cups: ['#fdeefa', '#d9b7e2', 'glow'], 'l-cells': ['#2f9fd0', '#3fb0e4', 'glow'], granules: GLP, core: ['#fbe0da', '#5d3450'], nuclei: NUC, 'l-nuclei': ['#1d4f86', '#1c4470'], mito: ['#d9705f', '#e08a72'], 'cap-out': ['#e8606f', '#c9485c'], 'cap-in': ['#f6b0ad', '#7d2f46'], 'cap-rim': ['#c93850', '#ff8a92'], red: RED, lacteal: ['#eadfb0', '#7c6c46'], sugar: ['#ffffff', '#ffffff', 'glow'], fat: ['#f3e58a', '#e8d977'], amino: ['#4fb39a', '#5fc9ae'], glp: GLP };
  C['glp1-islet'] = { beta: ['#9fd6d4', '#2f7f8a'], alpha: ['#f7b3a4', '#a85a5c'], acinar: ['#ecc3d6', '#5c3558'], nuclei: NUC, halo: ['#dff3f0', '#74bfc4', 'glow'], insulin: ['#0f8a93', '#dffcff', 'glow'], glucagon: ['#d8432f', '#ff8a6e', 'glow'], zymogen: ['#b85a90', '#b0669f'], mito: ['#c98a5c', '#d9a070'], 'insulin-out': ['#0f8a93', '#8ff0f4', 'glow'], 'glucagon-out': ['#d8432f', '#ff8a6e', 'glow'], floor: ['#d9929d', '#331c33', 'glow'], 'cap-in': ['#ec9a9a', '#6a2a42'], 'cap-rim': ['#d8475c', '#ff8a92'], endo: ['#8a3f8a', '#b37ad0'], red: RED, sugar: ['#ffffff', '#ffffff', 'glow'], glp: GLP };
}

{ const REC = ['#b04a86', '#cc62a4'], FACE = ['#e9a9cf', '#7d3564'], PEP = ['#1f7ae0', '#4a9bff'], OUT = { out0: ['#c4e8e4', '#3a7d86'], out1: ['#d6efec', '#2c5f69'], out2: ['#e6f5f3', '#1f424c'], in: ['#a9dbd7', '#46909a'], tails: ['#fbeccb', '#a58a5a'] }, G = { ga: ['#8cc56f', '#6fb458'], gb: ['#cfe3b4', '#4f7a48'], gg: ['#a9d38c', '#3f6a3c'] };
  C['glp1-dock'] = { rec: REC, face: FACE, pep: PEP, link: ['#6db4f2', '#8fc9ff'], fat: ['#0d4fa8', '#a9d3ff'], ...G, rec0: ['#c97fab', '#a04c80'], rec1: ['#dba9c6', '#75375f'], rec2: ['#ecd0e0', '#48223d'], pep1: ['#7fb6ee', '#3a78c0'], pep2: ['#b5d3f3', '#2a4f80'], 'far-pep': ['#5b9fe8', '#3f86dc'], 'far-link': ['#8cc4f4', '#6fb0ea'], 'far-fat': ['#3a72bd', '#7fb4ec'], alb: ['#fbe6d2', '#4a3c46'], ...OUT, camp: ['#ffb41f', '#ffc53d', 'glow'] };
  C['glp1-last'] = { dpp: ['#8d82c9', '#7f74c8'], 'dpp-face': ['#dcd5f3', '#3b3368'], dpp2: ['#b9b1e0', '#544a8c'], blade: ['#e6335f', '#ff5f86', 'glow'], glp: ['#ffb41f', '#ffc53d'], 'glp-cut': ['#f3cf86', '#a8842f'], cutoff: ['#e8641f', '#ff8a4a'], hsa: ['#f2c79c', '#b08660'], 'hsa-face': ['#f9dcc0', '#5a4434'], fat: ['#0d4fa8', '#a9d3ff'], link: ['#6db4f2', '#8fc9ff'], pep: PEP, guard: ['#19a37a', '#4fe0b0'], crowd1: ['#f8dfd6', '#4a3148'], crowd2: ['#fbece6', '#33233a'] };
  C['glp1-new'] = { gip: ['#2f9f8f', '#37b3a0'], 'gip-face': ['#97d6c8', '#1f6a60'], glp1r: REC, 'glp1r-face': FACE, gcg: ['#e0703f', '#e87f4e'], 'gcg-face': ['#f7b697', '#8a4526'], pep: PEP, ga: ['#cfe3c0', '#4a6b45'], gb: ['#e0ecd6', '#38533a'], gg: ['#d6e6c8', '#304a30'], gip1: ['#a5d6cd', '#1f5f57'], glp1r1: ['#dba9c6', '#75375f'], gcg1: ['#f1bfa6', '#7a3f28'], ...OUT };
  C['glp1-pill'] = { rec: REC, face: FACE, drug: ['#1f7ae0', '#4a9bff'], 'drug-o': ['#0d4fa8', '#a9d3ff'] };
}

/* the glass body, head to hips */
const FRONT = camera(0, 0), guts = { stomach: ['#ee8f7d', '#e98a7b', 'glass', 0.72], pancreas: ['#f4c35a', '#eebb55', 'glow'], 'small-intestine': ['#f0b79c', '#d08a72'], 'large-intestine': ['#d98a66', '#b0644a', 'glass', 0.5] };
view('gl-body', FRONT, [-310, 806, 310, 1662], 940, body({ skin: ['#c7a3d0', '#c7a3d0', 'ghost', 0.95], bones: ['#cdb9d6', '#b7a2c8', 'ghost', 0.55], skull: ['#cdb9d6', '#b7a2c8', 'ghost', 0.4], aorta: ['#d8344a', '#ff5a6e'], arteries: ['#d8344a', '#ff5a6e', 'glass', 0.35], heart: ['#d4354f', '#e8425e', 'glass', 0.55], liver: ['#b5604f', '#a5503f', 'glass', 0.16], esophagus: ['#d99a86', '#b06f60'], brain: ['#e3a9c4', '#c987b8', 'glow'], ...guts }), 0.8);
/* the opened stomach with its neighbours */
view('gl-stomach', camera(-6, 6), [-100, 966, 140, 1146], 1500, [...parts('glp1-stomach'), ...body({ esophagus: ['#d99a86', '#b06f60'], pancreas: ['#f4c35a', '#c9973f'], liver: ['#c98a78', '#8f4a3c', 'glass', 0.05, 0.05], spleen: ['#9a5a94', '#87417f', 'glass', 0.2], 'large-intestine': ['#d98a66', '#9c553f', 'glass', 0.2] })], 0.8);
/* half a brain, seen from the midline, in a glass head: the face looks to the left */
view('gl-brain', camera(76, 0), [-206, 1452, 34, 1632], 1500, [...parts('glp1-brain'), ...body({ skin: ['#c7a3d0', '#c7a3d0', 'ghost', 0.9], skull: ['#cdb9d6', '#b7a2c8', 'ghost', 0.5] })], 0.8);

/* tissue: 250 µm of gut, 140 µm of pancreas across the frame */
view('gl-gut', camera(-14, 12), [-68, -46, 118, 93.5], 1600, parts('glp1-gut'), 0.7);
view('gl-islet', camera(-6, 14), [-52, -39, 52, 39], 1600, parts('glp1-islet'), 0.7);

/* molecules: 26 nm of a cell membrane, 27 nm of blood, 30 nm of membrane, the pocket of the receptor */
view('gl-dock', camera(0, 9), [-11.4, -6.6, 9.6, 9.15], 1600, parts('glp1-dock'), 0.7);
view('gl-last', camera(0, 0), [-10.6, -11, 10.4, 10], 1500, parts('glp1-last'), 0.7);
view('gl-new', camera(0, 9), [-11.6, -14, 17.2, 14.8], 1500, parts('glp1-new'), 0.7);
view('gl-pill', camera(0, 0), [-2.7, -0.9, 3, 4.8], 640, parts('glp1-pill'), 0.7);

/* organs that can suffer, and a tablet */
view('gl-thyroid', camera(0, 4), [-42, 1352, 42, 1436], 520, body({ thyroid: ['#ffb12e', '#ffc04a', 'glow'], larynx: ['#dfe6ee', '#8a97b5'], trachea: ['#c9d6e6', '#7485a8'], arteries: ['#d8344a', '#ff5a6e'], veins: ['#6f8fd6', '#5877c4', 'glass', 0.5], spine: ['#efe1e6', '#6a5a74'], muscles: ['#d98a86', '#8a4450', 'ghost', 0.35], skin: ['#c7a3d0', '#c7a3d0', 'ghost', 0.8] }));
view('gl-bile', camera(-6, 6), [-86, 940, 62, 1088], 620, body({ gallbladder: ['#5aa345', '#6fc056'], pancreas: ['#f4c35a', '#eebb55'], duodenum: ['#eeb196', '#a8604e'], liver: ['#b5604f', '#a5503f', 'glass', 0.2], spleen: ['#9a5a94', '#87417f', 'glass', 0.3], kidneys: ['#c9556a', '#7a2f42', 'glass', 0.25] }));
view('gl-tablet', camera(-24, 40), [-11, -8, 11, 8], 260, [one('glp1-tablet/tablet', ['#ffffff', '#e8e4f4'])], 1);

writeFileSync('scripts/illustrations/anatomy/views/glp1-action.json', '[\n' + V.map((v) => ' ' + JSON.stringify(v)).join(',\n') + '\n]\n');
