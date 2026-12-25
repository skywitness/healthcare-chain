// The cell scene of rna-medicines → shapes/rnaworld.glb and views/rnaworld.json     node scripts/illustrations/shapes/rnaworld.mjs
// Order: genemol.mjs, genecargo.mjs, rnaworld.mjs, then anatomy/render.mjs rna-…
// Positions are the drawing's own units (1200 × 675, y down); not to scale: pores, ribosomes and the nanoparticle are drawn
// smaller than the RNA strands, membranes thicker.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { capsule, directions, fbm, join, noise, place, seeded, smax, smin, surface, tube, write } from './sculpt.mjs';
import { load } from './molsurf.mjs';
import { along, balls, bilayer, duplex, merge, stage, strand } from './worldkit.mjs';
const W = 1200, H = 675, EL = 20, K = stage(W, H, EL), at = K.at, out = {}, t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
const M = await load('genemol'), C = await load('genecargo');
const add = (name, ...m) => (out[name] = out[name] ? merge(out[name], ...m) : merge(...m));
/** put a molecule: file map, name prefix → parts called `as-…`, at drawing x, y, depth z, turned, u units per nm */
const mol = (src, pre, as, [x, y, z], rot, u, only) => { for (const k in src) if (k.startsWith(`${pre}-`) && (!only || only.includes(k.slice(pre.length + 1)))) add(`${as}-${k.slice(pre.length + 1)}`, place(src[k], at(x, y, z), rot, u)); };
/** where a strand enters or leaves a molecule placed with mol(), in world units */
const ENDS = JSON.parse(readFileSync('research/evidence/anatomy/shapes/genemol.json')); const end = (k, i, [x, y, z], rot, u) => place({ P: ENDS[k][i], N: [0, 0, 1], I: [] }, at(x, y, z), rot, u).P;
const toDraw = (p) => { const [x, y] = K.to(...p); return [x, y, p[2]]; };
const curve = (L) => L.map(([x, y, z = 0]) => at(x, y, z)); const sph = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;

// ── cell membrane: a sheet that falls away to the back, with a pocket swallowing a nanoparticle ──
const PIT = at(108, 268, -34), front = (X) => { const x = X + W / 2; return 196 - 40 * Math.exp(-(((x - 690) / 430) ** 2)) + 52 * Math.max(0, (110 - x) / 230) ** 2 + 30 * Math.max(0, (x - 980) / 260) ** 2; };
const sheet = (x, y, z) => (y - (H / 2 - front(x)) / K.c - 0.0001 * z * z - 5 * noise(x * 0.012, z * 0.014, 3) + 5 * noise(x * 0.012, 0, 3)) * 0.92;
const cellBody = (x, y, z) => smax(sheet(x, y, z), -(Math.hypot(x - PIT[0], y - PIT[1], z - PIT[2]) - 80), 46);
const m = bilayer(cellBody, [-720, -60, -235], [720, 330, 14], { thick: 16, r: 5.3, inner: 30, level: 1, seed: 2, slabStep: 3.4 }); add('mem-outer', m.outer); add('mem-inner', m.inner); add('mem-slab', m.slab); log('membrane');
// endosome that has opened, and its nanoparticle falling apart
const E = at(276, 352, -42), gate = [0.76, -0.65, 0], en = bilayer(sph(E, 78), E.map((v) => v - 98), E.map((v) => v + 98), { thick: 13, r: 4.3, inner: 40, level: 1, seed: 5, slabStep: 2.6, cut: (x, y, z) => { const v = [x - E[0], y - E[1], z - E[2]], l = Math.hypot(...v); return Math.max(z, ((v[0] * gate[0] + v[1] * gate[1] + v[2] * gate[2]) / l - 0.9) * 80); } }); add('endo-outer', en.outer); add('endo-inner', en.inner); add('endo-slab', en.slab);
// nanoparticles: one floating whole, one in the pocket, one open in the endosome (90 nm = 116 units)
mol(C, 'lnps', 'lnp', [196, 74, 0], [0, 20, 0], 1.12); mol(C, 'lnps', 'lnp', [330, -70, -60], [40, 20, 0], 1.0); mol(C, 'lnps', 'lnp', [66, -40, -120], [40, 80, 0], 0.9); mol(C, 'lnps', 'lnp', [108, 268, -52], [30, 0, 0], 1.12); mol(C, 'lnpso', 'lnpo', [262, 348, -26], [-14, 14, 0], 1.1); log('nanoparticles');
// ── rough ER: stacked curved sheets; ribosomes sit on top ──
const er = (cx, cy, rx, dz, th) => (x, y, z) => { const bend = 0.0009 * (x - cx) ** 2 + 5 * noise(x * 0.02, z * 0.02, cy); const q = Math.hypot((x - cx) / rx, (z - dz) / 74) - 1; return smax(Math.abs(y - cy + bend) - th, q * 60, 9); };
for (const [x, y, rx] of [[428, 552, 160], [420, 590, 182], [432, 630, 196]]) { const c = at(x, y, 0), f = er(c[0], c[1], rx, -72, 8.5), g = er(c[0], c[1], rx - 9, -72, 3.4); add('er', surface((X, Y, Z) => Math.max(f(X, Y, Z), -g(X, Y, Z), Z + 6), [c[0] - rx - 12, c[1] - 60, -152], [c[0] + rx + 12, c[1] + 22, 2], 2.6)); const r = seeded(x + y), L = []; while (L.length < 64) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.93, X = c[0] + Math.cos(a) * q * rx, Z = -72 + Math.sin(a) * q * 70; if (Z > -12) continue; L.push([X, c[1] - 0.0009 * (X - c[0]) ** 2 - 5 * noise(X * 0.02, Z * 0.02, c[1]) + 10, Z, 5.6]); } add('er-ribo', balls(L, 2)); }
log('er');
// ── messenger RNA from the vaccine, out of the endosome and through four ribosomes ──
const vac = [[286, 510, 6], [306, 502, 2], [330, 498, 0], [380, 494, 2], [430, 492, 2], [480, 492, 4], [530, 494, 8], [566, 500, 12], [592, 516, 14], [612, 534, 14]]; { const v = { r: 3, gap: 6.4, len: 10, base: 1.6, seed: 3 }, s = strand(curve(vac), v); add('vac-rna', s.backbone); add('vac-bases', ...s.bases); add('vac-cap', balls([[...at(283, 511, 6), 6.4]], 3)); const q = strand(curve([[284, 366, 4], [304, 384, 14], [326, 402, 16], [342, 424, 14], [332, 446, 10], [306, 450, 8], [280, 456, 12], [268, 474, 14], [280, 486, 14]]), v); add('vac-rna', q.backbone); add('vac-bases', ...q.bases); }
const ribo = [[334, 504, -4, 0.2], [402, 499, -2, 0.4], [470, 497, 0, 0.5], [538, 500, 6, 0.6]]; for (const [x, y, z] of ribo) mol(M, 'ribo', 'ribo', [x, y, z - 6], [0, 0, 128], 2.35);
{ // the growing protein chains, longer further along
  const r = seeded(12); for (const [x, y, z, n] of ribo) { const L = []; let p = at(x + 8, y - 34, z + 14), a = 1.9; for (let i = 0; i < 12 + n * 34; i++) { L.push([...p, 3.5]); a += (r() - 0.5) * 1.5; const b = (r() - 0.5) * 1.2; p = [p[0] + 5.2 * Math.cos(a) * Math.cos(b), p[1] + 5.2 * Math.max(-0.4, Math.sin(a)) * Math.cos(b) * (i < 8 ? 1 : 0.55), p[2] + 5.2 * Math.sin(b)]; if (i > 8 && r() > 0.7) a += 2; } add('chain', balls(L, 1)); }
}
// finished spikes on the cell surface (5 units per nm would hide everything; 4.6 here)
for (const [x, y, z, t] of [[372, 106, -30, 4], [430, 72, -130, -5], [304, 90, -90, 6]]) mol(M, 'spike', 'spike', [x, y, z], [0, t * 6, 90 + t], 4.4);
{ const s = place(M['spike-a'], at(0, 0, 0), [0, 0, 0], 1); void s; for (const [x, y, z] of [[372, 106, -30], [430, 72, -130], [304, 90, -90]]) add('spike-stem', tube([[...at(x, y + 30, z), 5], [...at(x + 2, y + 48, z), 4.4], [...at(x + 1, y + 66, z), 4]], 10, 4)); }
log('vaccine');
// ── siRNA: sugar-tipped strands on the liver receptor, one inside a small endosome, RISC on an mRNA ──
const S = 9; // units per nm for everything the RNA drugs touch
const siRNA = (as, [x, y, z], a, len = 88) => { const c = Math.cos(a) * len * 0.5, s = Math.sin(a) * len * 0.5, d = duplex(curve([[x - c, y - s, z], [x - c * 0.3, y - s * 0.3 - 1, z], [x + c * 0.3, y + s * 0.3 + 1, z], [x + c, y + s, z]]), { R: 8.6, r: 2.7, gap: 4, pitch: 46, base: 1.3, seg: 9, seed: 3 }); add(`${as}-a`, d.a); add(`${as}-b`, d.b); add(`${as}-base`, ...d.bases); const e = [x + c, y + s, z]; const tip = [0, 1, 2].map((i) => [e[0] + 26 * Math.cos(a + (i - 1) * 0.75), e[1] + 26 * Math.sin(a + (i - 1) * 0.75), z + (i - 1) * 5]); add(`${as}-link`, ...tip.map((t) => tube(curve([e, [(e[0] + t[0]) / 2 + 2, (e[1] + t[1]) / 2 + 3, z], t]).map((p) => [...p, 1.3]), 7, 5))); add(`${as}-sugar`, balls(tip.map((t) => [...at(...t), 5.4]), 2)); return tip; };
siRNA('si', [560, 52, -30], 1.15); siRNA('si', [676, 34, -110], 0.8, 78); siRNA('si', [482, 0, -60], 2.3, 78); siRNA('si', [610, -70, -40], 0.4, 78); siRNA('si', [470, -110, -90], 2.0, 70);
for (const [x, y, z, r] of [[588, 122, -34, 20], [560, 128, -40, -40], [616, 128, -44, 80], [712, 96, -150, 0], [520, 92, -170, 120], [744, 116, -90, 60], [664, 126, -56, 10]]) { add('asgpr', place(M['asgpr-protein'], at(x, y, z), [r, r * 1.7, 0], 7.2)); add('asgpr', tube([[...at(x, y + 12, z), 4], [...at(x + 3, y + 30, z), 3], [...at(x + 1, y + 56, z), 3]], 9, 4)); }
{ const c = at(556, 262, -36); const e2 = bilayer(sph(c, 48), c.map((v) => v - 62), c.map((v) => v + 62), { thick: 12, r: 4.1, inner: 34, level: 1, seed: 8, slabStep: 2.6 }); add('endo-outer', e2.outer); add('endo-inner', e2.inner); add('endo-slab', e2.slab); siRNA('si', [548, 258, -30], 0.5, 58); }
siRNA('si', [648, 300, 6], 0.5, 78);
// RISC
const RISC = [622, 394, 10], RR = [-20, 0, 8], SR = 10.5; mol(M, 'ago', 'ago', RISC, RR, SR); console.log('ago ends', [0, 1].map((i) => toDraw(end('ago-target', i, RISC, RR, SR)).map(Math.round).join()));
{ const free = (x, y, z, a, n = 98) => { const c = Math.cos(a) * n * 0.5, q = Math.sin(a) * n * 0.5; const s = strand(curve([[x - c, y - q, z], [x - c * 0.3, y - q * 0.3 + 5, z], [x + c * 0.3, y + q * 0.3 - 4, z + 4], [x + c, y + q, z]]), { r: 3.6, gap: 5.6, len: 9, base: 1.7, start: 20, twist: 14 }); add('aso', s.backbone); add('aso-b', ...s.bases); }; free(880, 44, -30, 0.5); free(1010, 66, -60, -0.35); free(1110, 30, -20, 0.8); free(940, -50, -40, -0.7); free(1060, -96, -30, 0.2); free(800, -30, -60, 1.2); free(842, 206, -40, -0.35, 80); }
log('siRNA');
// ── nucleus: double membrane fused at the pores, cut in front ──
const NC = at(985, 520, -14), R = 288, TH = 13; const PORES = [[-0.985, 0.17, 0.0], [-0.62, 0.62, -0.48], [-0.12, 0.72, -0.68], [0.42, 0.6, -0.68], [-0.72, 0.1, -0.69], [0.02, 0.24, -0.97], [-0.3, -0.42, -0.86], [0.55, 0.05, -0.83], [-0.75, -0.5, -0.43], [0.28, -0.6, -0.75], [0.8, 0.42, -0.42]].map((v) => { const l = Math.hypot(...v); return v.map((q) => q / l); });
const pr = 42, lumen = (x, y, z) => { const v = [x - NC[0], y - NC[1], z - NC[2]], l = Math.hypot(...v); let d = Math.abs(l - R + TH) - TH + 2 * noise(x * 0.035, y * 0.035, z * 0.035) + 0.7 * noise(x * 0.09, y * 0.09, z * 0.09); if (Math.abs(l - R) < 60) for (const p of PORES) { const c = v[0] * p[0] + v[1] * p[1] + v[2] * p[2]; if (c > R * 0.75) d = smax(d, pr - Math.sqrt(Math.max(0, l * l - c * c)), 12); } return d; };
const nl = [NC[0] - R - 16, NC[1] - R - 16, NC[2] - R - 16], nh = [NC[0] + R + 16, NC[1] + R + 16, 6]; out['nuc-wall'] = surface((x, y, z) => smax(Math.abs(lumen(x, y, z)) - 4.6, z, 1), nl, nh, 3.8); log('nucleus');
for (const p of PORES) { const th = (Math.acos(p[2]) * 180) / Math.PI, ph = (Math.atan2(p[1], p[0]) * 180) / Math.PI; for (const k of ['core', 'rings', 'belt', 'arms']) add(p === PORES[0] ? `gate-${k}` : `pore-${k}`, place(place(M[`npc-${k}`], [0, 0, 0], [0, th, 0], 0.66), p.map((q, i) => NC[i] + q * (R - TH)), [0, 0, ph], 1)); }
{ // lamina: a net on the inner wall
  const r = seeded(6), D = directions(260), near = (a) => D.map((b, i) => [b[0] * a[0] + b[1] * a[1] + b[2] * a[2], i]).sort((u, v) => v[0] - u[0]).slice(1, 4).map((q) => q[1]), L = []; D.forEach((a, i) => { if (a[2] > -0.1) return; for (const j of near(a)) if (j > i && D[j][2] < -0.05) { const c = [0, 1, 2].map((k) => a[k] + D[j][k]), l = Math.hypot(...c), g = (v) => v.map((q, k) => NC[k] + q * (R - TH * 2 - 9)); L.push(tube([[...g(a), 1.5], [...g(c.map((q) => q / l + (r() - 0.5) * 0.02)), 1.5], [...g(D[j]), 1.5]], 5, 3)); } }); add('lamina', ...L); }
{ // chromatin along the wall: real nucleosomes on a string
  const r = seeded(14), seg = (pts, u = 2.5) => { const Q = along(curve(pts), 27); Q.forEach((s, i) => { const rot = [r() * 180, r() * 180, r() * 180], p = s.p.map((v, k) => v + (i % 2 ? 1 : -1) * 7 * s.u[k]); add('nucl-core', place(M['nuc-core'], p, rot, u)); add('nucl-dna', place(M['nuc-dna'], p, rot, u)); }); add('nucl-dna', tube(Q.map((s, i) => [...s.p.map((v, k) => v + (i % 2 ? 1 : -1) * 13 * s.w[k]), 2.7]), 7, 5)); };
  seg([[1110, 300, -120], [1160, 330, -90], [1205, 372, -70], [1190, 420, -120], [1140, 400, -170], [1090, 360, -190], [1050, 330, -190], [1010, 352, -200], [960, 330, -200]]); seg([[1215, 430, -60], [1240, 480, -40], [1225, 540, -70], [1190, 510, -130], [1160, 470, -160], [1200, 600, -90], [1150, 660, -110], [1090, 690, -120], [1180, 700, -60]]); seg([[770, 600, -110], [800, 650, -90], [850, 690, -90], [910, 700, -110], [960, 730, -100], [1030, 740, -80], [1100, 745, -60]]); seg([[830, 330, -110], [800, 370, -120], [790, 420, -150], [820, 400, -190], [870, 370, -210]]);
}
log('chromatin');
{ // the gene being read: a stretch of DNA through RNA polymerase II, with the RNA coming out
  const g = duplex(curve([[780, 372, -60], [830, 352, -40], [890, 344, -24], [950, 346, -14], [1010, 352, -14], [1070, 346, -22], [1130, 326, -44], [1180, 310, -80]]), { R: 9.6, r: 3.1, gap: 4.3, pitch: 50, base: 1.45, seg: 9, seed: 5 }); add('gene-a', g.a); add('gene-b', g.b); g.bases.forEach((b, i) => add(`gene-n${i}`, b)); mol(M, 'pol', 'pol', [1010, 348, -8], [20, 84, 0], 4.9, ['a', 'b']);
}
// ── SMN2 pre-mRNA in its two fates. exon 6 · intron · exon 7 · intron 7 with the brake site · exon 8 ──
const Y = 470, pre = { // drawing positions along the strand
  tail: [[1010, 384, 14], [1050, 402, 22], [1110, 402, 24], [1160, 416, 20], [1184, 440, 16], [1174, 464, 16], [1160, 469, 16]], e8: [[1160, 469, 16], [1136, 473, 16], [1112, 469, 16], [1090, Y, 16]], i7: [[1090, Y, 16], [1078, 460, 16], [1070, 438, 14], [1054, 432, 12], [1042, 446, 14], [1038, 468, 16]], site: [[1038, 468, 16], [1010, Y, 18], [980, Y, 18], [950, Y, 18]], e7: [[950, Y, 18], [926, Y - 1, 18], [902, Y + 1, 18], [880, Y, 18]], i6: [[880, Y, 18], [872, 458, 14], [866, 436, 10], [852, 428, 8], [840, 440, 10], [836, 462, 14], [830, 470, 16]], e6: [[830, 470, 16], [812, 473, 16], [790, 470, 18], [768, 472, 18]] };
const X = (as, pts, o = {}) => { const s = strand(curve(pts), { r: 3.1, gap: 5.6, len: 9.5, base: 1.5, start: 200, twist: 5, ...o }); add(`${as}`, s.backbone); add(`${as}-b`, ...s.bases); };
const thin = { r: 2, len: 6.5, base: 1.1 }, thick = { r: 4.3, len: 11, base: 1.8 };
X('pre-intron', pre.tail, thin); X('pre-exon', pre.e8, thick); X('pre-intron', pre.i7, thin); X('pre-site', pre.site, { ...thin, r: 2.6 }); X('pre-seven', pre.e7, thick); X('pre-intron', pre.i6, thin); X('pre-exon', pre.e6, thick);
// brake proteins hnRNP A1: on the site without the drug (A), pushed away with it (B)
mol(M, 'hnrnp', 'brakeA', [972, 486, 24], [40, 0, 200], 9.4, ['protein']); mol(M, 'hnrnp', 'brakeA', [1016, 486, 26], [20, 70, 30], 9.4, ['protein']); mol(M, 'hnrnp', 'brakeB', [1092, 560, 30], [40, 0, 200], 9.4, ['protein']); mol(M, 'hnrnp', 'brakeB', [1140, 530, 10], [20, 70, 30], 9.4, ['protein']);
mol(M, 'u1', 'u1A', [900, 556, -30], [0, 30, 60], 7.4, ['protein', 'rna']); mol(M, 'u1', 'u1B', [956, 440, -6], [0, 200, -30], 7.4, ['protein', 'rna']);
{ const s = strand(curve([[1038, 479, 24], [1010, 481, 26], [980, 481, 26], [952, 481, 26]]), { r: 4.4, gap: 5.6, len: 7, base: 1.7, start: 20, twist: -5 }); add('nus', s.backbone); add('nus-b', ...s.bases); }
// what comes out: exons joined, 7 skipped (A) or kept (B)
const PY = 612, run = (x0, x1) => [0, 1, 2, 3].map((i) => [x0 + ((x1 - x0) * i) / 3, PY + [0, -2, 2, 0][i], 24]); X('outA-exon', run(866, 946), thick); X('outA-exon', run(949, 1029), thick);
X('outB-exon', run(822, 902), thick); X('outB-seven', run(905, 983), thick); X('outB-exon', run(986, 1066), thick);
log('splicing');
// ── finished mRNAs leave through the gate: one meets RISC, one meets RNase H1 ──
const o = { r: 3.1, gap: 6, len: 10, base: 1.6 };
const A0 = toDraw(end('ago-target', 0, RISC, RR, SR)), A1 = toDraw(end('ago-target', 1, RISC, RR, SR));
X('mrna', [[812, 560, -6], [790, 536, -4], [764, 508, -4], [736, 486, -8], [702, 473, -12], [678, 456, -4], [668, 426, 6], [660, 398, 14], [648, 382, 20], A1], o); // through the pore to RISC
X('mrnaW', [A0, [A0[0] - 16, A0[1] + 4, 4], [572, 412, 12], [552, 392, 14], [524, 374, 10], [492, 370, 6], [456, 368, 6], [434, 376, 8]], o); mol(M, 'ribo', 'riboW', [492, 377, -6], [0, 0, 128], 2.35); add('chainW', balls(Array.from({ length: 26 }, (_, i) => [...at(497 - i * 3.6 + 4 * Math.sin(i * 1.3), 340 - 10 * Math.sin(i * 0.33) - i * 0.4, 12 + 5 * Math.cos(i * 1.7)), 3.5]), 1)); // whole: runs on to a ribosome
X('mrnaC', [[566, 432, 18], [544, 446, 18], [516, 440, 14], [490, 452, 10]], o); { const L = [500, 344, -20], Q = [448, 384, -20]; add('riboC-large', place(M['ribo-large'], at(...L), [0, 0, 150], 2.35)); add('riboC-small', place(M['ribo-small'], at(...Q), [0, 0, 96], 2.35)); } // cut: the piece falls away
const RH = [636, 596, 20], RQ = [62, 0, 0], S2 = 13; mol(M, 'rnaseh', 'rnh', RH, RQ, S2); const H0 = toDraw(end('rnaseh-rna', 0, RH, RQ, S2)), H1 = toDraw(end('rnaseh-rna', 1, RH, RQ, S2));
X('sod', [[800, 690, -4], [772, 656, 0], [744, 628, 6], [712, 608, 12], H1], o); X('sodW', [H0, [H0[0] - 22, H0[1] + 8, 18], [546, 634, 20], [516, 656, 20], [474, 660, 16]], o); X('sodC', [[578, 640, 26], [552, 660, 24], [524, 662, 22], [494, 678, 18]], o);
log('messengers');
// ── background: mitochondria, microtubules, vesicles ──
const mito = (x, y, z, rot, u) => { const o = surface((a, b, c) => capsule(a, b, c, [-15, 0, 0], [15, 1.5, 0], 11) - 0.8 * Math.sin(a * 0.9) * Math.cos(c * 0.3), [-29, -14, -14], [29, 14, 2], 0.8); const shell = surface((a, b, c) => Math.max(Math.abs(capsule(a, b, c, [-15, 0, 0], [15, 1.5, 0], 11)) - 0.7, c - 1), [-29, -14, -14], [29, 14, 3], 0.7), cr = surface((a, b, c) => { const i = capsule(a, b, c, [-15, 0, 0], [15, 1.5, 0], 9.6), w = Math.abs((((a + 60 + 0.9 * Math.sin(b * 0.8)) % 4.4) + 4.4) % 4.4 - 2.2) - 0.75, side = Math.floor((a + 60) / 4.4) % 2 ? b - 5 : -b - 5; return smax(smax(i, w, 0.4), Math.max(side, c - 0.4), 0.4); }, [-29, -14, -12], [29, 14, 3], 0.55); void o; add('mito-shell', place(shell, at(x, y, z), rot, u)); add('mito-crista', place(cr, at(x, y, z), rot, u)); };
mito(412, 268, -90, [0, 0, 24], 2.1); mito(706, 250, -130, [0, 0, -14], 1.7); mito(108, 470, -60, [0, 0, 58], 2.3); mito(640, 742, -50, [0, 0, 14], 2.3); mito(150, 700, -90, [0, 0, -20], 2.2);
{ const mt = (pts) => { const Q = along(curve(pts), 4.4), L = []; Q.forEach((s, i) => { for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283 + i * 0.16; L.push([...s.p.map((v, q) => v + (s.u[q] * Math.cos(a) + s.w[q] * Math.sin(a)) * 6), 2.4]); } }); add('microtubule', balls(L, 1)); }; mt([[-80, 650, -230], [120, 560, -230], [330, 440, -230], [560, 310, -230], [790, 210, -230]]); mt([[-80, 880, -200], [200, 800, -210], [480, 790, -220], [760, 850, -230]]); }
{ const r = seeded(19), L = [], p = [[330, 236], [350, 250], [486, 306], [60, 600], [84, 620], [196, 480], [706, 640], [690, 330], [30, 380], [560, 720], [270, 740], [180, 610], [660, 548]]; for (const [x, y] of p) L.push([...at(x, y, -90 - 60 * r()), 9 + 8 * r()]); add('vesicle', balls(L, 3)); }
{ // actin under the membrane
  const r = seeded(33), L = []; for (let i = 0; i < 60; i++) { const x = -40 + r() * 1280, z = -40 - r() * 60, y = front(x - W / 2) + 26 + r() * 26, a = (r() - 0.5) * 0.7; L.push(tube([[...at(x - 36 * Math.cos(a), y - 36 * Math.sin(a), z), 1.7], [...at(x, y + 2, z), 1.7], [...at(x + 36 * Math.cos(a), y + 36 * Math.sin(a), z), 1.7]], 6, 4)); } add('actin', ...L); }
{ // a crowd of ordinary proteins far behind, almost the colour of the ground
  const r = seeded(77), kinds = [['hnrnp-protein', 6.5], ['rnaseh-protein', 5.6], ['asgpr-protein', 6.4], ['u1-protein', 3.6], ['ago-protein', 3.4]]; for (let i = 0; i < 95; i++) { const [k, u] = kinds[Math.floor(r() * kinds.length)], x = -20 + r() * 1180, y = front(x - W / 2) + 50 + r() * (760 - front(x - W / 2)); if ((x - 985) ** 2 + (y - 520) ** 2 < 300 ** 2) continue; add('crowd', place(M[k], at(x, y, -240 - r() * 40), [r() * 360, r() * 360, r() * 360], u * (0.8 + r() * 0.5))); }
}
log('background'); await write('rnaworld', out); log('done');
void join; void smin; void fbm;

// ── views ──
const col = { orange: '#ff9a3d', blue: '#2fb0e6' };
/** a part with its colour in the light and in the dark picture */
const P = (id, color, night, more = {}) => ({ id: `rnaworld/${id}`, color, night: night ?? color, ...more }), CUT = { cut: [0, 0, -1, 0] };
const base = [P('mem-outer', '#ffcbdc', '#e889ab'), P('mem-inner', '#ffcbdc', '#e889ab'), P('mem-slab', '#ffe6ee', '#8d5a78'), P('endo-outer', '#ffc9b8', '#dd9480'), P('endo-inner', '#ffc9b8', '#dd9480'), P('endo-slab', '#fff0ea', '#8a5a58'),
  P('lnp-heads', '#ffdf9a', '#e8b95c'), P('lnp-under', '#e9b45a', '#a8762c'), P('lnp-peg', '#cdbfe0', '#a08fc0'), P('lnpo-core', '#fff0d2', '#9a7a4a'), P('lnpo-heads', '#ffdf9a', '#e8b95c'), P('lnpo-peg', '#cdbfe0', '#a08fc0'), P('lnpo-line', '#f7cf7c', '#d9a548'), P('lnpo-rna', '#ff7f1f'), P('lnpo-bases', '#ffc793', '#e89a5c'),
  P('er', '#d3e4ea', '#4f7a86'), P('er-ribo', '#c9b8f2', '#8f78d6'), P('vac-rna', '#ff7f1f'), P('vac-bases', '#ffc793', '#f0a666'), P('vac-cap', '#e2566f'), P('aso', col.blue), P('aso-b', '#a5e2f8', '#6cbfe0'), P('ribo-large', '#bda8f2', '#9478e0'), P('ribo-small', '#e6dbfc', '#b9a5e8'), P('ribo-mid', 'cdmo'), P('chain', '#f0709c', '#f0709c'), P('spike-a', 'pharma'), P('spike-b', '#ffa9c6', '#e888aa'), P('spike-c', '#f58a7c'), P('spike-stem', 'pharma'),
  P('si-a', col.blue), P('si-b', '#8fdcf7', '#74c4e4'), P('si-base', '#d9f3fd', '#8fb8cc'), P('si-link', '#7f93a8', '#8aa0b8'), P('si-sugar', '#ffc53d'), P('asgpr', '#5cc79d', '#3fae84'),
  P('ago-protein', '#f7a9b8', '#dc7a92'), P('ago-guide', col.blue), P('ago-target', col.orange), P('mrna', col.orange), P('mrna-b', '#ffd2a3', '#e8ab72'),
  P('nuc-wall', '#c9baf8', '#5b4a9e'), P('pore-core', '#d5c8fa', '#a08ce0'), P('pore-rings', '#bba6f3', '#8468d0'), P('pore-belt', '#f7b3cb', '#c878a0'), P('gate-core', '#e0d6fc', '#b09cf0', CUT), P('gate-rings', '#bba6f3', '#8f74dc', CUT), P('gate-belt', '#f7b3cb', '#d884ac', CUT), P('gate-arms', '#6cc9d6', '#48a8b8', CUT), P('lamina', '#a596e2', '#7a68c4'),
  P('nucl-core', '#f7bf94', '#d9935f'), P('nucl-dna', '#7f6cf0'), P('gene-a', 'research-tools', '#a184f5'), P('gene-b', '#5f6ce8', '#7d8af8'), P('gene-n0', '#ef6a5c'), P('gene-n1', 'payers'), P('gene-n2', 'cdmo'), P('gene-n3', 'generics-biosimilars'), P('pol-a', '#7cd3b2', '#4fb08c'), P('pol-b', '#c9efdf', '#86c9ae'),
  P('pre-intron', '#a896bc', '#b7a8c6'), P('pre-intron-b', '#ddd3e6', '#8f82a0'), P('pre-site', '#a896bc', '#b7a8c6'), P('pre-site-b', '#ddd3e6', '#8f82a0'), P('pre-exon', '#ff7f3a'), P('pre-exon-b', '#ffc4a0', '#e89a70'), P('pre-seven', '#ffc53d'), P('pre-seven-b', '#ffe9ab', '#d9b45c'),
  P('rnh-protein', '#f59fb0', '#d86f88'), P('rnh-aso', col.blue), P('rnh-rna', col.orange), P('sod', col.orange), P('sod-b', '#ffd2a3', '#e8ab72'),
  P('mito-shell', '#f28a5a', '#d06a3c'), P('mito-crista', '#ffc0a0', '#e89068'), P('microtubule', '#ecdfe9', '#5f5070'), P('vesicle', '#d5ece4', '#5f9484'), P('actin', '#f7d5e1', '#7a4a62'), P('crowd', '#fff0f4', '#4a3350')];
const fateA = [P('brakeA-protein', '#e2566f'), P('u1A-protein', '#9fd8c0', '#6cb898'), P('u1A-rna', 'cdmo'), P('outA-exon', '#ff7f3a'), P('outA-exon-b', '#ffc4a0', '#e89a70')], fateB = [P('brakeB-protein', '#e2566f'), P('u1B-protein', '#9fd8c0', '#6cb898'), P('u1B-rna', 'cdmo'), P('nus', col.blue), P('nus-b', '#a5e2f8', '#6cbfe0'), P('outB-exon', '#ff7f3a'), P('outB-exon-b', '#ffc4a0', '#e89a70'), P('outB-seven', '#ffc53d'), P('outB-seven-b', '#ffe9ab', '#d9b45c')];
const line = (k) => [P(k, col.orange), P(`${k}-b`, '#ffd2a3', '#e8ab72')], grey = (k) => [P(k, '#c9a188', '#a07a62'), P(`${k}-b`, '#ecd8ca', '#7c6456')], rib = (k) => [P(`${k}-large`, '#bda8f2', '#9478e0'), P(`${k}-small`, '#e6dbfc', '#b9a5e8')];
const mw = [...line('mrnaW'), ...rib('riboW'), P('riboW-mid', 'cdmo'), P('chainW', '#f0709c')], mc = [...grey('mrnaC'), ...rib('riboC')], sw = line('sodW'), sc = grey('sodC');
const view = (id, [x, y, w, h], px, parts, lines) => ['color', 'night'].map((c) => ({ id: c === 'night' ? `${id}-night` : id, w: px, h: Math.round((px * h) / w), el: EL, box: K.box(x, y, w, h), lines, parts: parts.map(({ night, ...q }) => ({ ...q, color: c === 'night' ? night : q.color })) }));
/** the pictures: name, drawing rectangle, width in pixels, parts */
const views = [view('rna-cell', [-40, -170, 1280, 1015], 1800, [...base, ...fateB, ...mw, ...sw], 0.8), view('rna-vaccine', [-25, 65, 870, 500], 1640, [...base, ...fateB, ...mw, ...sw], 1), view('rna-sirna', [322, 10, 696, 450], 1500, [...base, ...mc, ...sw, ...fateB], 1), view('rna-smn2-a', [728, 290, 482, 440], 1400, [...base, ...fateA], 1), view('rna-smn2-b', [728, 290, 482, 440], 1400, [...base, ...fateB], 1), view('rna-tofersen', [478, 480, 330, 260], 1200, [...base, ...mw, ...sc, ...fateB], 1)].flat();
// the body: BodyParts3D and the HuBMAP spinal cord, front view
for (const n of ['', '-night']) views.push({ id: `rna-body${n}`, w: 900, h: 1296, box: [-290, 815, 290, 1650], lines: 0.8, parts: [{ id: 'skin', color: '#c7a3d0', look: 'ghost', opacity: 0.9 }, { id: 'bones', color: '#efe1e6', look: 'ghost', opacity: n ? 0.45 : 0.7 }, { id: 'liver', color: '#c9573a', look: 'glow' }, { id: 'spinal-cord', color: '#f3c33c', look: 'glow' }, { id: 'brain', color: '#d3a9e4', look: 'glass', opacity: n ? 0.14 : 0.25 }, { id: 'genebody/deltoid', color: '#f2776b', look: 'glow' }] });
const f = 'scripts/illustrations/anatomy/views/rnaworld.json'; writeFileSync(`${f}.tmp`, `[\n${views.map((v) => ` ${JSON.stringify(v)}`).join(',\n')}\n]\n`); renameSync(`${f}.tmp`, f);
