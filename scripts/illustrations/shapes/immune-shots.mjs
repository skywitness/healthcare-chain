// Colours and picture list of immune-response → views/immune-response.json     then: scenepack.mjs ir-…
import { existsSync, renameSync, writeFileSync } from 'node:fs';
import { K } from './immune-kit.mjs';
const P = (file) => (id, color, night, more = {}) => ({ id: `${file}/${id}`, color, night: night ?? color, ...more }), a = P('immune-airway');
const airway = {
  tissue: [a('wall', '#f2a892', '#c0664f'), a('cyto-c', '#ffe6d8', '#5b2f3a'), a('cyto-g', '#dff3ee', '#2d4f58'), a('cyto-b', '#ffd9c6', '#6a3a40'), a('basement', '#b99be0', '#7d62b8'), a('top-c', '#ffcdb8', '#8a4a4a'), a('top-g', '#bfe6dc', '#3f7c78'), a('cilia', '#ffb79f', '#e08a78'), a('cilia-far', '#ffd9cb', '#7c4650'), a('nuclei', '#8f7bd6', '#8f7bd6'), a('mito', '#ee8558', '#d8703f'), a('vesicles', '#8fd0b8', '#5fae94'), a('mucin', '#8fd8cf', '#4fb0aa'), a('mucus', '#c9efe8', '#6cc0ba')],
  sick: [a('wall-bad', '#e2688f', '#d84a7a'), a('cyto-A', '#ffd3dc', '#5e2440'), a('cyto-B', '#c98a9c', '#35152a'), a('receptor', '#f0a42f', '#f0b54a'), a('sac-heads', '#f7b3cb', '#d884ac'), a('sac-slab', '#fff0f4', '#8a4a68'), a('inner-body', '#8d5ab0', '#a878cf'), a('inner-spikes', '#dc2f63', '#ff5a86'), a('rna', '#ff7a1a', '#ff9a3d'), a('rna-base', '#ffc08a', '#e8ab72'), a('ribo-large', '#a98ff0', '#9478e0'), a('ribo-small', '#d9ccff', '#b9a5e8'), a('ribo-mid', 'cdmo'), a('chain', '#dc2f63', '#ff5a86'), a('dmv-heads', '#8fc6e8', '#5f9cc8'), a('dmv-slab', '#eaf6ff', '#33526e'), a('nuclei-bad', '#7a62c8', '#8468d0'), a('golgi', '#f7cf7c', '#d9a548'), a('mito-bad', '#ee8558', '#d8703f'), a('dying', '#c9587e', '#c04a74'), a('killer', 'biotech', '#a95fe0'), a('poison', '#f6b21b', '#ffcf4a')],
  well: [a('wall-bad', '#f2a892', '#c0664f'), a('cyto-A', '#ffe6d8', '#5b2f3a'), a('cyto-B', '#ffe6d8', '#5b2f3a'), a('well-nuclei', '#8f7bd6'), a('well-mito', '#ee8558', '#d8703f')],
  virus: [a('virus-body', '#8d5ab0', '#a878cf'), a('virus-spikes', '#dc2f63', '#ff5a86')],
  caught: [a('caught-body', '#8d5ab0', '#a878cf'), a('caught-spikes', '#dc2f63', '#ff5a86'), a('ab-light', '#e3b3f2', '#e3b3f2'), a('ab-heavy', '#a63fd0', '#c275ec')],
  below: [a('messenger', '#2fb5b0', '#3fc4c0'), a('messenger-core', '#1b7f86', '#1f8f96'), a('eater', '#eda759', '#e09a4c'), a('hunter-skin', '#f3e3b4', '#cdb67a'), a('hunter-lining', '#fff6dc', '#6f6040'), a('hunter-lobes', '#8468c8', '#9a80e0'), a('hunter-grains', '#f0b98a', '#d89a68')],
};
const view = (id, [x, y, w, h], px, parts, lines = 1) => ['color', 'night'].map((c) => ({ id: c === 'night' ? `${id}-night` : id, w: px, h: Math.round((px * h) / w), el: K.el, box: K.box(x, y, w, h), lines, parts: parts.map(({ night, ...q }) => ({ ...q, color: c === 'night' ? night : q.color })) }));
const A = airway, all = [...A.tissue, ...A.sick, ...A.virus, ...A.caught, ...A.below];
const views = [view('ir-draft', [0, 0, 1200, 675], 1600, all, 0.8), view('ir-draft-a', [40, 40, 400, 300], 1400, all)].flat();
const f = 'scripts/illustrations/anatomy/views/immune-response.json'; void existsSync; writeFileSync(`${f}.tmp`, `[\n${views.map((v) => ` ${JSON.stringify(v)}`).join(',\n')}\n]\n`); renameSync(`${f}.tmp`, f);
