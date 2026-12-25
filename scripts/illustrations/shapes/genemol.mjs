// Molecules of gene-delivery and rna-medicines as soft surfaces from PDB coordinates → shapes/genemol.glb (units: nm)
//   node scripts/illustrations/shapes/genemol.mjs
import { writeFileSync } from 'node:fs';
import { write } from './sculpt.mjs';
import { atoms, axes, blob, centre, move, turn } from './molsurf.mjs';
const out = {}, ends = {}; const end = (k, A) => { const r = A.filter((p) => p.a === "C1'").sort((a, b) => a.r - b.r); ends[k] = [r[0], r.at(-1)].map((p) => [p.x, p.y, p.z].map((v) => +v.toFixed(2))); }; const t0 = Date.now(); const log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
const group = (A, f) => { const g = {}; for (const p of A) (g[f(p)] ??= []).push(p); return g; };
{ // human Argonaute2 with guide and fully paired target, 9CMP
  const all = atoms('9CMP'); const ax = axes(all.filter((p) => p.c === 'A')); const A = group(turn(all, ax), (p) => p.c); end('ago-target', A.T); end('ago-guide', A.G);
  out['ago-protein'] = blob(A.A, { step: 0.11 }); out['ago-guide'] = blob(A.G, { step: 0.09 }); out['ago-target'] = blob(A.T, { step: 0.09 });
}
{ // human RNase H1 catalytic domain on a gapmer antisense–RNA duplex, 8SWB
  const all = atoms('8SWB', { het: true }).filter((p) => !['PEG', 'PO4', 'GOL', 'HOH'].includes(p.m)); const ax = axes(all.filter((p) => p.c !== 'A')); const A = group(turn(all, ax), (p) => p.c); end('rnaseh-rna', A.B); end('rnaseh-aso', A.D);
  out['rnaseh-protein'] = blob(A.A, { step: 0.09 }); out['rnaseh-aso'] = blob(A.D, { step: 0.08 }); out['rnaseh-rna'] = blob(A.B, { step: 0.08 });
}
{ // hnRNP A1, first RNA-binding domain on UUAGGUC, 5MPG
  const all = atoms('5MPG'); const A = group(move(all, centre(all)), (p) => p.c); out['hnrnp-protein'] = blob(A.A, { step: 0.09 }); out['hnrnp-rna'] = blob(A.B, { step: 0.08 });
}
{ // asialoglycoprotein receptor head with GalNAc, 9G76
  const all = atoms('9G76', { het: ['NGA', 'A2G'] }); const A = group(move(all, centre(all)), (p) => (p.m === 'NGA' || p.m === 'A2G' ? 'sugar' : 'A')); out['asgpr-protein'] = blob(A.A, { step: 0.09 }); out['asgpr-sugar'] = blob(A.sugar, { step: 0.07 });
}
{ // U1 snRNP on a 5' splice site, 4PJO: RNA core, proteins, the bound piece of pre-mRNA
  const all = atoms('4PJO', { chains: '1XABCDEFGKL' }); const A = group(turn(all, axes(all)), (p) => (p.c === '1' ? 'rna' : p.c === 'X' ? 'site' : 'protein')); for (const k in A) out[`u1-${k}`] = blob(A[k], { step: 0.15, r: 0.2 });
}
{ // nucleosome, 1KX5
  const all = atoms('1KX5'); const A = group(turn(all, axes(all)), (p) => ('IJ'.includes(p.c) ? 'dna' : 'core')); for (const k in A) out[`nuc-${k}`] = blob(A[k], { step: 0.42, r: 0.34, soft: 1.3 });
}
log('small');
{ // ribosome, 5LZS: large subunit, small subunit, tRNA
  const all = atoms('5LZS', { cif: true }); const small = new Set('AA CC DD HH KK LL NN OO QQ RR SS TT UU VV WW XX YY ZZ aa ee ff gg dd cc PP 9 BB EE FF GG II JJ MM bb'.split(' ')); const mid = new Set(['2', '3', 'hh', 'jj', 'ii', '4']);
  console.log(Object.entries(group(all, (p) => p.c)).map(([k, v]) => `${k}:${v.length}`).join(' '));
  const c = centre(all); const A = group(move(all, c), (p) => (mid.has(p.c) ? 'mid' : small.has(p.c) ? 'small' : 'large')); for (const k in A) out[`ribo-${k}`] = blob(A[k], { step: 0.42, r: 0.36, soft: 1.3 });
}
log('ribosome');
{ // human nuclear pore complex in the wide form seen in cells, 7R5J: one spoke turned eight times (axis z, +z = cytoplasm)
  const all = atoms('7R5J', { cif: true, ca: true }), X = 99.36, kind = (c) => ('0VW'.includes(c[0]) ? 'arms' : '1E'.includes(c[0]) ? 'belt' : 'KLMNOPQRST'.includes(c[0]) ? 'rings' : 'core'); const g = {};
  for (const p of all) for (let n = 0; n < 8; n++) { const a = (n * Math.PI) / 4, x = p.x - X, y = p.y - X; (g[kind(p.c)] ??= []).push({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a), z: p.z - 98.5 }); }
  for (const k in g) out[`npc-${k}`] = blob(g[k], { step: 1.05, r: 1, soft: 1.1 });
}
log('pore');
{ // AAV2 shell, 1LP3: sixty copies; coloured by height, whole and cut open
  const all = atoms('1LP3', { biomt: true }), H = [0, 11.3, 12.8, 99], q = (x, y, z) => Math.hypot(x, y, z);
  for (const [k, cut] of [['aav', () => -9], ['aavcut', (x, y, z) => z]]) [0, 1, 2].forEach((i) => (out[`${k}-${i}`] = blob(all, { step: 0.26, r: 0.24, soft: 1.2, clip: (x, y, z) => Math.max(cut(x, y, z), q(x, y, z) - H[i + 1], H[i] - 0.3 * (i > 0) - q(x, y, z)) })));
  [0, 1, 2].forEach((i) => (out[`aavs-${i}`] = blob(all, { step: 0.5, r: 0.32, soft: 1.1, clip: (x, y, z) => Math.max(q(x, y, z) - H[i + 1], H[i] - 0.4 * (i > 0) - q(x, y, z)) }))); // light version for scenes
}
log('aav');
{ // spike, 6VSB; RNA polymerase II, 5FLM; antibody, 5DK3; VSV-G envelope protein, 5I2S
  const one = (id, name, f, opt = {}, b = {}) => { const all = atoms(id, opt), A = group(turn(all, axes(all)), (p) => f(p.c)); for (const k in A) out[`${name}-${k}`] = blob(A[k], b); };
  one('6VSB', 'spike', (c) => c.toLowerCase(), {}, { step: 0.24, r: 0.24, soft: 1.3 }); one('5FLM', 'pol', (c) => (c === 'T' || c === 'N' ? 'dna' : c === 'P' ? 'rna' : c === 'A' ? 'a' : 'b'), {}, { step: 0.26, r: 0.24, soft: 1.3 });
  one('5DK3', 'antibody', (c) => ('AF'.includes(c) ? 'light' : 'heavy'), {}, { step: 0.24, r: 0.24, soft: 1.3 });
  const v = atoms('5I2S', { biomt: true }); const A = group(turn(v, axes(v)), (p) => p.n % 3); for (const k in A) out[`vsvg-${k}`] = blob(A[k], { step: 0.26, r: 0.24, soft: 1.3 });
}
log('others');
await write('genemol', out); writeFileSync('research/evidence/anatomy/shapes/genemol.json', JSON.stringify(ends)); // where strands enter and leave
 log('done');
