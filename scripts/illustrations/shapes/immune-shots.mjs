// Colours and picture list of immune-response → views/immune-response.json     then: scenepack.mjs ir-…
import { existsSync, renameSync, writeFileSync } from 'node:fs';
import { K } from './immune-kit.mjs';
const P = (file) => (id, color, night, more = {}) => ({ id: `${file}/${id}`, color, night: night ?? color, ...more }), a = P('immune-airway'), n = P('immune-node'), r = P('immune-arm'), lit = { look: 'glow' };
const airway = {
  tissue: [a('wall', '#f2a892', '#c0664f'), a('cyto-c', '#ffd9c4', '#5b2f3a', lit), a('cyto-g', '#cdeee6', '#2d4f58', lit), a('cyto-b', '#ffc9b0', '#6a3a40', lit), a('basement', '#b99be0', '#7d62b8'), a('top-c', '#ffcdb8', '#8a4a4a'), a('top-g', '#bfe6dc', '#3f7c78'), a('cilia', '#ffb79f', '#e08a78'), a('cilia-far', '#ffd9cb', '#7c4650'), a('nuclei', '#8f7bd6', '#8f7bd6'), a('mito', '#ee8558', '#d8703f'), a('vesicles', '#8fd0b8', '#5fae94'), a('mucin', '#8fd8cf', '#4fb0aa'), a('mucus', '#c9efe8', '#6cc0ba')],
  sickA: [a('wall-A', '#e2688f', '#d84a7a'), a('cyto-A', '#ffc3d0', '#5e2440', lit), a('receptor', '#f0a42f', '#f0b54a'), a('sac-heads', '#f7b3cb', '#d884ac'), a('sac-slab', '#fff0f4', '#8a4a68'), a('inner-body', '#f0809f', '#d85a80'), a('inner-spikes', '#b81f4c', '#ff6b93'), a('rna', '#ff7a1a', '#ff9a3d'), a('rna-base', '#ffc08a', '#e8ab72'), a('ribo-large', '#a98ff0', '#9478e0'), a('ribo-small', '#d9ccff', '#b9a5e8'), a('ribo-mid', 'cdmo'), a('chain', '#dc2f63', '#ff5a86'), a('dmv-heads', '#8fc6e8', '#5f9cc8'), a('dmv-slab', '#eaf6ff', '#33526e'), a('nuclei-bad', '#7a62c8', '#8468d0'), a('golgi', '#f7cf7c', '#d9a548'), a('mito-bad', '#ee8558', '#d8703f')],
  sickB: [a('wall-B', '#e2688f', '#d84a7a'), a('cyto-B', '#b86a86', '#35152a', lit), a('dying', '#c9587e', '#c04a74'), a('killer', 'biotech', '#a95fe0'), a('poison', '#f6b21b', '#ffcf4a')],
  wellA: [a('wall-A', '#f2a892', '#c0664f'), a('cyto-A', '#ffd9c4', '#5b2f3a', lit), a('wellA-nuclei', '#8f7bd6'), a('wellA-mito', '#ee8558', '#d8703f'), a('wellA-vesicles', '#8fd0b8', '#5fae94')],
  wellB: [a('wall-B', '#f2a892', '#c0664f'), a('cyto-B', '#ffd9c4', '#5b2f3a', lit), a('wellB-nuclei', '#8f7bd6'), a('wellB-mito', '#ee8558', '#d8703f'), a('wellB-vesicles', '#8fd0b8', '#5fae94')],
  virus: [a('virus-body', '#f0809f', '#d85a80'), a('virus-spikes', '#b81f4c', '#ff6b93')],
  caught: [a('caught-body', '#f0809f', '#d85a80'), a('caught-spikes', '#b81f4c', '#ff6b93'), a('ab-light', '#e3b3f2', '#e3b3f2'), a('ab-heavy', '#a63fd0', '#c275ec')],
  prey: [a('prey-body', '#f0809f', '#d85a80'), a('prey-spikes', '#b81f4c', '#ff6b93')], signal: [a('signal', '#f6b21b', '#ffcf4a', lit)],
  after: [a('m-t', 'biotech', '#a95fe0'), a('m-b', '#5f8fe8'), a('late-body', '#f0809f', '#d85a80'), a('late-spikes', '#b81f4c', '#ff6b93'), a('late-light', '#e3b3f2'), a('late-heavy', '#a63fd0', '#c275ec')],
  below: [a('messenger', '#2fb5b0', '#3fc4c0'), a('messenger-core', '#1b7f86', '#1f8f96'), a('eater', '#eda759', '#e09a4c'), a('hunter-skin', '#f3e3b4', '#cdb67a'), a('hunter-lining', '#fff6dc', '#6f6040'), a('hunter-lobes', '#8468c8', '#9a80e0'), a('hunter-grains', '#f0b98a', '#d89a68')],
};
const land = [n('ground', '#eadff2', '#2a1f3d', lit), n('fibre-a', '#f3ecf6', '#6a5a80'), n('fibre-b', '#d9c6e8', '#8a74a8'), n('fat', '#ffefc6', '#7d6438', lit), n('fat-nuclei', '#8f7bd6', '#8f7bd6'), n('spindle', '#9cc3ee', '#5f8cc4'), n('spindle-nuclei', '#4f74b8', '#7d8af8'), n('smooth', '#f3a7a0', '#9a4a50'), n('smooth-nuclei', '#9a6fc0', '#a884d8'), n('blood', '#f79a94', '#b04a48'), n('lymph', '#8fd9b6', '#3f9a78'), n('valve', '#c4f0dc', '#6cc7a4'),
  n('red', '#e0455c', '#d4354f'), n('b-t', 'biotech', '#a95fe0'), n('b-hunter-skin', '#f3e3b4', '#cdb67a'), n('b-hunter-lining', '#fff6dc', '#6f6040'), n('b-hunter-lobes', '#8468c8', '#9a80e0'), n('b-hunter-grains', '#f0b98a', '#d89a68')];
const node = [n('capsule', '#d98fb8', '#a85c8c'), n('sinus', '#c9f0dc', '#2f6a5a', lit), n('pulp', '#e2d3f2', '#3a2a55', lit), n('threads', '#8fd9b6', '#5fb594'), n('n-b', '#5f8fe8', '#5f8fe8'), n('n-germ', '#9cc0fb', '#a5c6ff'), n('n-t', '#b164d8', '#a95fe0'), n('n-chosen', '#f0a42f', '#ffcf4a'), n('n-cord-skin', '#4470dc', '#6f92f5'), n('n-cord-in', '#cfe0ff', '#2c3f78', lit), n('n-cord-nucleus', '#7a5fd0', '#a58cf0'), n('n-cord-sheets', '#5cb8c9', '#5cb8c9'), n('n-messenger', '#2fb5b0', '#3fc4c0'), n('n-piece', '#dc2f63', '#ff5a86')];
const arm = [r('fibre', '#e0705f', '#b04a44'), r('fibre-cut', '#f6b3a2', '#7c3436', lit), r('dots', '#c9574a', '#d8705f'), r('fibre-nuclei', '#8f7bd6', '#a08ce0'), r('steel', '#c3cbdb', '#8d96ad'), r('steel-in', '#6b7390', '#3a3f55', lit), r('lnp', '#ffd98c', '#d9a548'), r('lnp-in', '#fff1cf', '#7d6238', lit), r('lnp-rna', '#ff7a1a', '#ff9a3d'), r('messenger', '#2fb5b0', '#3fc4c0'), r('piece', '#b81f4c', '#ff6b93')];
const abs = [n('ab-light', '#e3b3f2', '#e3b3f2'), n('ab-heavy', '#a63fd0', '#c275ec')];
const view = (id, [x, y, w, h], px, parts, lines = 1) => ['color', 'night'].map((c) => ({ id: c === 'night' ? `${id}-night` : id, w: px, h: Math.round((px * h) / w), el: K.el, box: K.box(x, y, w, h), lines, parts: parts.map(({ night, ...q }) => ({ ...q, color: c === 'night' ? night : q.color })) }));
const A = airway, quiet = node.filter((q) => !/piece/.test(q.id)), all = [...A.tissue, ...A.sickA, ...A.sickB, ...A.virus, ...A.caught, ...A.prey, ...A.below, ...land, ...node, ...abs];
const messenger = P('immune-arm');
const views = [
  view('ir-all', [-20, -125, 1240, 930], 1800, all, 0.8),
  view('ir-enter', [20, 24, 460, 340], 1600, [...A.tissue, ...A.sickA, ...A.wellB, ...A.virus, ...A.prey, ...A.below, ...land]),
  view('ir-alarm', [-20, 60, 690, 480], 1700, [...A.tissue, ...A.sickA, ...A.wellB, ...A.virus, ...A.prey, ...A.signal, ...A.below, ...land]),
  view('ir-node', [735, 215, 540, 420], 1700, all),
  view('ir-clear', [370, -90, 420, 360], 1600, all),
  view('ir-memory', [290, -40, 910, 700], 1800, [...A.tissue, ...A.wellA, ...A.wellB, ...A.after, ...A.caught, ...A.below.filter((q) => /messenger/.test(q.id)), ...land.filter((q) => !/hunter/.test(q.id)), ...quiet, ...abs], 0.9),
  view('ir-vaccine', [740, -60, 1080, 760], 1800, [...A.tissue, ...land, ...node, ...abs, ...arm], 0.9),
].flat();
// two moving pictures: a virus, and the messenger cell with its find
for (const [id, parts, w, h] of [['ir-virus', [messenger('solo-body', '#f0809f', '#d85a80'), messenger('solo-spikes', '#b81f4c', '#ff6b93')], 220, 220], ['ir-messenger', [messenger('solo-dc', '#2fb5b0', '#3fc4c0'), messenger('solo-piece', '#b81f4c', '#ff6b93')], 300, 300]]) for (const c of ['color', 'night']) views.push({ id: c === 'night' ? `${id}-night` : id, w, h, el: 0, margin: 1.02, parts: parts.map(({ night, ...q }) => ({ ...q, color: c === 'night' ? night : q.color })) });
const f = 'scripts/illustrations/anatomy/views/immune-response.json'; void existsSync; writeFileSync(`${f}.tmp`, `[\n${views.map((v) => ` ${JSON.stringify(v)}`).join(',\n')}\n]\n`); renameSync(`${f}.tmp`, f);
