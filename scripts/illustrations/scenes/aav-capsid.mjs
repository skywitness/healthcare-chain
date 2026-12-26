// The molecules of the 3D scene aav-capsid → public/models/aav-capsid.glb
//   node scripts/illustrations/scenes/aav-capsid.mjs
// Units: nanometres. The middle of the shell is the origin, its twofold axes are x, y and z (frame of 6NZ0). A shell is one protein, stored
// once, and 60 turns (`turns`). Atoms: RCSB PDB (CC0).
//   1LP3 (AAV2 shell)  3UX1 (AAV9 shell)  6NZ0 (AAV2 with the second domain of its receptor AAVR)  37YG (AAV2 with a human antibody, only its tips)
//   5DK3 (a whole antibody, laid over that tip)  1HPN (heparin, for the sugar chains)  7R5J (nuclear pore, one eighth)  1KX5 (nucleosome)  5LZS (ribosome)
// Organs of the last step: BodyParts3D, © The Database Center for Life Science, CC BY 4.0.
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { atoms, blob } from '../shapes/molsurf.mjs';
import { dock } from '../shapes/molkit.mjs';
import { join, noise, tube } from '../shapes/sculpt.mjs';
import { apply, carry, cross, fit, mean, rigid, unit } from '../shapes/onco-kit.mjs';
import { balls, lighten, pack, paint } from './scene-kit.mjs';
const t0 = Date.now(), log = (s) => console.log(`— ${s}`, ((Date.now() - t0) / 1000).toFixed(1), 's'), out = {}, r2 = (p) => p.map((v) => +v.toFixed(3));
const v = (p) => [p.x, p.y, p.z], add = (a, b, k = 1) => a.map((q, i) => q + b[i] * k), sub = (a, b) => add(a, b, -1), lerp = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), O = [0, 0, 0];
const from0 = (A, c) => A.map((p) => ({ ...p, x: p.x - c[0], y: p.y - c[1], z: p.z - c[2] })), clamp = (x) => Math.max(0, Math.min(1, x)), byX = (A, R) => carry(A, { R, a: O, b: O }), inv = (R) => [0, 1, 2].map((i) => R.map((r) => r[i]));
/** rotation matrix (rows) → quaternion [x, y, z, w] */
const quat = (R) => { const [[a, b, c], [d, e, f], [g, h, i]] = R, t = a + e + i; if (t > 0) { const s = 2 * Math.sqrt(t + 1); return r2([(h - f) / s, (c - g) / s, (d - b) / s, s / 4]); } if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); return r2([s / 4, (b + d) / s, (c + g) / s, (h - f) / s]); } if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); return r2([(b + d) / s, s / 4, (f + h) / s, (c - g) / s]); } const s = 2 * Math.sqrt(1 + i - a - e); return r2([(c + g) / s, (f + h) / s, s / 4, (d - b) / s]); };
/** lay chain ca of A over chain cb of B by their sequences → { R, a, b } as in onco-kit */
const lay = (A, ca, B, cb) => { const k = (L) => L.map((p) => ({ p: v(p), n: p.a, r: p.m, i: p.r, c: p.c })), M = dock(k(A), ca, k(B), cb); return { R: M.R, a: O, b: M.t, off: M.off }; };

/** better fit of A on B: pair every Cα with the nearest one, again and again */
const nearer = (A, B, T) => { const a = A.filter((p) => p.a === 'CA').map(v), b = B.filter((p) => p.a === 'CA').map(v); for (let k = 0; k < 12; k++) { const P = [], Q = []; for (const p of a) { const q = apply(T, p); let d = 0.35, w; for (const x of b) { const e = len(sub(x, q)); if (e < d) { d = e; w = x; } } if (w) { P.push(p); Q.push(w); } } T = rigid(P, Q); T.n = P.length; } return T; };

/* ── the shell: one protein and sixty turns; AAV2 and AAV9 in the same frame ── */
const REF = atoms('6NZ0', { chains: 'AZ' }), TURNS = Object.values(readFileSync('research/evidence/pdb/6NZ0.pdb', 'utf8').split('\n').filter((l) => l.startsWith('REMARK 350   BIOMT')).reduce((m, l) => ((m[+l.slice(19, 23)] ??= []).push(l.slice(23).trim().split(/\s+/).slice(0, 3).map(Number)), m), {}));
const A2raw = atoms('1LP3').map((p) => ({ ...p, r: p.r + 137 })), T2 = fit(A2raw, 'A', REF, 'A'), V2 = byX(A2raw, T2.R), A9raw = atoms('3UX1'), T9 = lay(A9raw, 'A', V2, 'A'), V9 = carry(A9raw, T9);
console.log(`1LP3 on 6NZ0 rms ${T2.rms.toFixed(3)} nm; AAV9 on AAV2 median ${T9.off.toFixed(3)} nm; ${TURNS.length} turns`);
const whole = (A) => TURNS.flatMap((R, n) => byX(A, R).map((p) => ({ ...p, n }))), W2 = whole(V2), W9 = whole(V9), close = (W, c, r) => W.filter((p) => len(sub(v(p), c)) < r), high = ([x, y, z]) => clamp((Math.hypot(x, y, z) - 10.6) / 2.7);
/** residues of AAV9 where the outer surface runs differently from AAV2 (the thread lies more than 0.15 nm away), with their neighbours */
const odd = new Set(); { const c2 = V2.filter((p) => p.a === 'CA').map(v), c9 = V9.filter((p) => p.a === 'CA'), far = c9.filter((p) => len(v(p)) > 11 && Math.min(...c2.map((q) => len(sub(q, v(p))))) > 0.15).map((p) => p.r); for (const r of far) for (const k of [-1, 0, 1]) odd.add(r + k); console.log('AAV9 runs differently at', far.join(' ')); }
for (const [name, V, W, tris] of [['vp2', V2, W2, 1800], ['vp2-lo', V2, W2, 500], ['vp2-hi', V2, W2, 5200], ['vp9', V9, W9, 1000], ['vp9-lo', V9, W9, 440]]) {
  const lo = name.endsWith('lo'), m = lighten(blob(V, { step: lo ? 0.2 : 0.13, r: lo ? 0.3 : name.endsWith('hi') ? 0.22 : 0.25, soft: lo ? 1.1 : 1.3 }), tris, 0.05), c = mean(V);
  out[name] = { mesh: paint(m, { solid: close(W, c, 6.5), tint: high, mark: (p, a) => (V === V9 ? +(!!a && a.n === 0 && odd.has(a.r)) : clamp((Math.hypot(...p) - 12.9) / 0.5)), reach: 3.4 }), at: r2(c) };
}
for (const [name, W] of [['cap2-lo', W2], ['cap9-lo', W9]]) out[name] = { mesh: paint(lighten(blob(W.filter((p) => len(v(p)) > 9.4), { step: 0.45, r: 0.5, soft: 1 }), 3400, 0.03), { solid: W.filter((_, i) => i % 3 === 0), tint: high, r: 0.3, cell: 0.24 }) };
log('shells');

/* ── AAVR: its second domain on the shell. Local frame: middle at the origin, y runs from the end that leads to the cell to the far end ── */
{
  const Z = REF.filter((p) => p.c === 'Z'), ca = Z.filter((p) => p.a === 'CA').map(v), c = mean(Z), Y = unit(sub(ca[0], ca.at(-1))), X = unit(cross(Y, c)), R = [X, Y, cross(X, Y)], L = carry(Z, { R, a: c, b: O });
  out.pkd = { mesh: paint(lighten(blob(L, { step: 0.12, r: 0.2, soft: 1.6 }), 620, 0.06), { solid: L }), at: r2(c), turn: quat(inv(R)), long: +len(sub(ca[0], ca.at(-1))).toFixed(2) }; console.log('AAVR domain', out.pkd.at, 'length', out.pkd.long);
  out['pkd-lo'] = { mesh: paint(lighten(blob(L, { step: 0.22, r: 0.3, soft: 1.2 }), 170, 0.1), { solid: L }) };
  // one pair of sugars of the long chains on the cell surface, y along the chain
  const H = atoms('1HPN', { het: true }).filter((p) => p.r === 5 || p.r === 6), o4 = (r) => v(atoms('1HPN', { het: true }).find((p) => p.r === r && p.a === 'C1')), y = unit(sub(o4(9), o4(3))), x = unit(cross(y, [0.3, 0.2, 1])), S = carry(H, { R: [x, y, cross(x, y)], a: mean(H), b: O }); console.log('two sugars take', (len(sub(o4(9), o4(3))) / 3).toFixed(2), 'nm');
  out.sugar = { mesh: paint(lighten(blob(S, { step: 0.1, r: 0.19, soft: 1.5 }), 48, 0.5), { solid: S, r: 0.12, reach: 1 }) };
} log('receptor');

/* ── a whole antibody (5DK3) whose tip lies where the tip of a human antibody lies on AAV2 (37YG). `sites`: turns whose antibodies do not collide ── */
{
  const Y = atoms('37YG', { cif: true, chains: ['A', 'jh', 'jl'] }), T = fit(Y, 'A', REF, 'A'), F = carry(Y, T), G = atoms('5DK3', { chains: 'ABFG' }), shell = W2.filter((p, i) => i % 5 === 0), room = (M) => M.reduce((s, p, i) => (i % 7 ? s : Math.min(s, ...shell.map((q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)))), 9);
  // either arm may hold on; take the one that keeps the rest of the antibody away from the shell
  const best = ['BA', 'GF'].map(([h, l]) => { const v1 = [...G.filter((p) => p.c === h && p.r < 118), ...G.filter((p) => p.c === l && p.r < 108)], U = nearer(v1, F.filter((p) => p.c !== 'A'), lay(v1, h, F, 'jh')), M = carry(G, U), arm = new Set([h, l]); return { M, off: U.rms, light: len(sub(mean(M.filter((p) => p.c === l && p.r < 108)), mean(F.filter((p) => p.c === 'jl')))), room: room(M.filter((p) => !(arm.has(p.c) && p.r < 118))) }; }).sort((a, b) => b.room - a.room);
  for (const b of best) console.log(`antibody: tip rms ${b.off.toFixed(3)} nm, light half off by ${b.light.toFixed(2)}, rest is ${b.room.toFixed(2)} nm from the shell`);
  const M = best[0].M, c = mean(M), cloud = M.filter((p) => p.a === 'CA'), light = 'AF', L = from0(M, c), K = TURNS.map((R) => byX(cloud, R).map(v)), hit = (a, b) => a.some((p, i) => i % 3 === 0 && b.some((q) => Math.abs(p[0] - q[0]) < 0.7 && len(sub(p, q)) < 0.7)), sites = [];
  const order = TURNS.map((R, i) => [i, mean(byX(cloud, R))]).sort((a, b) => b[1][2] + 0.6 * b[1][1] - a[1][2] - 0.6 * a[1][1]).map((q) => q[0]); for (const i of order) if (sites.every((j) => !hit(K[i], K[j]))) sites.push(i);
  const tone = (_, a) => +(!!a && light.includes(a.c)); console.log('antibodies that fit at once:', sites.length, 'middle', r2(c), 'reaches out to', Math.max(...cloud.map((p) => len(v(p)))).toFixed(1));
  out.igg = { mesh: paint(lighten(blob(L, { step: 0.15, r: 0.27, soft: 1.2 }), 1600, 0.08), { solid: L, tint: tone }), at: r2(c), sites, balls: balls(L, 2) }; out['igg-lo'] = { mesh: paint(lighten(blob(L, { step: 0.24, r: 0.34, soft: 1.1 }), 900, 0.07), { solid: L, tint: tone }) };
} log('antibody');

/* ── inside the nucleus and next to it ── */
{ // nuclear pore: one of eight parts, y = axis, + = outside of the nucleus; tint = the outer rings, g = the arch in the gap between the two membranes
  const P = atoms('7R5J', { cif: true, ca: true }).map((p) => ({ ...p, x: p.x - 99.36, y: p.z - 98.5, z: -(p.y - 99.36) })), ring = (p) => +'KLMNOPQRST'.includes(p.c[0]);
  for (const [k, n] of [['pore', 6000], ['pore-lo', 1500]]) out[k] = { mesh: paint(lighten(blob(P, { step: k === 'pore' ? 0.95 : 1.4, r: k === 'pore' ? 0.95 : 1.3, soft: 1.15 }), n, 0.05), { solid: P, r: 1, cell: 0.9, reach: 14, tint: (_, a) => (a ? ring(a) : 0), mark: (_, a) => +(a?.c[0] === '1') }), at: r2(mean(P)) };
} log('pore');
{ // nucleosome, seen down its axis along z; tint = DNA. Ribosome: messenger RNA runs along x, the small half lies below; tint = small half
  const N = atoms('1KX5').filter((p) => p.m.length === 3 || 'IJ'.includes(p.c)), D = N.filter((p) => 'IJ'.includes(p.c)), c = mean(D), p = (r) => v(D.find((q) => q.c === 'I' && q.r === r && q.a === 'P')), ax = unit(cross(sub(p(-60), c), sub(p(-40), c))), dy = sub(p(0), c), Y = unit(add(dy, ax, -dot(dy, ax))), M = carry(N, { R: [cross(Y, ax), Y, ax], a: c, b: O });
  for (const [k, n] of [['nuc', 1500], ['nuc-lo', 420]]) out[k] = { mesh: paint(lighten(blob(M, { step: 0.26, r: 0.3, soft: 1.3 }), n, k === 'nuc' ? 0.06 : 0.2), { solid: M, tint: (_, a) => +(!!a && 'IJ'.includes(a.c)), reach: 4 }) };
  const small = new Set('AA CC DD HH KK LL NN OO QQ RR SS TT UU VV WW XX YY ZZ aa ee ff gg dd cc PP 9 BB EE FF GG II JJ MM bb'.split(' ')), R0 = atoms('5LZS', { cif: true }), m = R0.filter((q) => q.c === 'hh' && q.a === 'P').sort((a, b) => a.r - b.r).map(v), body = R0.filter((q) => !['hh', 'jj', 'ii', '4', '2', '3'].includes(q.c)), cb = mean(body), X = unit(sub(m.at(-1), m[0])), up = sub(mean(body.filter((q) => !small.has(q.c))), mean(body.filter((q) => small.has(q.c)))), U = unit(add(up, X, -dot(up, X))), B = { R: [X, U, cross(X, U)], a: cb, b: O }, S = carry(body, B);
  out.ribo = { mesh: paint(lighten(blob(S, { step: 0.55, r: 0.45, soft: 1.25 }), 3600, 0.05), { solid: S.filter((_, i) => i % 3 === 0), r: 0.4, cell: 0.35, reach: 7, tint: (_, a) => +(!!a && small.has(a.c)) }), rna: m.map((q) => r2(apply(B, q))) }; console.log('ribosome: messenger RNA', out.ribo.rna.length, out.ribo.rna[0], out.ribo.rna.at(-1));
} log('nucleosome, ribosome');

/* ── the DNA in the shell: one thread wound up in three layers (sketch: about 560 letters stand for 4,700). z = towards the reader ── */
{
  const pole = (a, b) => unit([Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]), GAP = 2.75, exit = pole(0.62, -0.42), P = [];
  /** a spiral on a ball from one pole to the other, a little wobbly; keeps away from the way out */
  const wind = (R, A, from, to, hole) => { const X = unit(cross(A, [0.2, 1, 0.1])), Y = cross(A, X), n = Math.PI * R / GAP, L = []; for (let t = from; t <= to; t += 0.0009) { const th = Math.PI * t, ph = 2 * Math.PI * n * t; let q = add(add(A.map((k) => k * Math.cos(th)), X, Math.sin(th) * Math.cos(ph)), Y, Math.sin(th) * Math.sin(ph)); q = unit(add(q, [noise(q[0] * 2.3 + R, q[1] * 2.3, q[2] * 2.3), noise(q[0] * 2.3, q[1] * 2.3 + 7, q[2] * 2.3 + R), noise(q[0] * 2.3 + 3, q[1] * 2.3 + R, q[2] * 2.3)], 0.17)); if (hole) { const d = Math.acos(Math.min(1, dot(q, exit))), k = 0.42; if (d < 2 * k) q = unit(add(q, unit(add(q, exit, -dot(q, exit))), (2 * k - d) * 0.55)); } L.push(q.map((k) => k * (R + 0.25 * noise(t * 60, R, 2)))); } return L; };
  P.push(...wind(8.1, pole(-0.62, 0.5), 0.03, 0.97, true)); P.push(...wind(5.3, pole(-0.62, 0.5).map((k) => -k), 0.06, 0.93, false)); for (let i = 0; i <= 40; i++) P.push(lerp(P.at(-1), exit.map((k) => k * 9), i / 40 / 3 + (i > 38 ? 0.6 : 0)));
  // smooth, then one point per letter
  for (let k = 0; k < 160; k++) for (let i = 1; i < P.length - 1; i++) P[i] = lerp(P[i], lerp(P[i - 1], P[i + 1], 0.5), 0.6);
  const Q = [P[0]], step = 0.94; for (const p of P) while (len(sub(p, Q.at(-1))) >= step) Q.push(lerp(Q.at(-1), p, step / len(sub(p, Q.at(-1))))); console.log('DNA', Q.length, 'letters, ends', r2(Q[0]), r2(Q.at(-1))); out.pkd.dna = Q.flatMap((p) => p.map((k) => Math.round(k * 20)));
  // the folded end (ITR): a stem and two short arms, drawn at real width. y = away from the thread
  const w = 0.85, T = [[-w, 0], [-w, 3.4], [-w - 2.4, 3.7], [-w - 2.9, 4.55], [-w - 2.4, 5.4], [0, 5.55], [w + 2.4, 5.4], [w + 2.9, 4.55], [w + 2.4, 3.7], [w, 3.4], [w, 0]], twist = (y) => y * 0.5, bone = tube(T.map(([x, y]) => [x * Math.cos(twist(Math.min(y, 3.4))), y, x * Math.sin(twist(Math.min(y, 3.4))), 0.36]), 7, 5), rung = (a, b) => tube([[...a, 0.22], [...b, 0.22]], 5, 1), rungs = [0.5, 1.3, 2.1, 2.9].map((y) => { const c = Math.cos(twist(y)), s = Math.sin(twist(y)); return rung([-w * c, y, -w * s], [w * c, y, w * s]); }), sp = Math.sin(twist(3.4)), cp = Math.cos(twist(3.4));
  for (const s of [-1, 1]) for (const x of [1.3, 2.1, 2.9]) rungs.push(rung([s * x * cp, 3.7, s * x * sp], [s * x * cp, 5.4, s * x * sp]));
  out.itr = { mesh: paint(join(bone, ...rungs), { r: 0.2, reach: 1.4 }) };
} log('DNA');

/* ── last step: brain, eyes, spinal cord and liver in the body; 1 unit = 2.5 cm ── */
{
  const doc = await new NodeIO().read('research/evidence/anatomy/body.glb'), K = 0.04, up = 1265, wide = { reach: 1.6, cell: 0.16, r: 0.16 }, put = (p, i) => (i % 3 === 1 ? p - up : i % 3 === 2 ? p - 90 : p) * K;
  const node = (n) => { const p = doc.getRoot().listNodes().find((q) => q.getName() === n).getMesh().listPrimitives()[0]; return { P: Float32Array.from(p.getAttribute('POSITION').getArray(), put), N: p.getAttribute('NORMAL').getArray(), I: p.getIndices().getArray() }; };
  const from = (m, y) => { const I = []; for (let i = 0; i < m.I.length; i += 3) if ([0, 1, 2].some((k) => m.P[m.I[i + k] * 3 + 1] > y)) I.push(m.I[i], m.I[i + 1], m.I[i + 2]); return { ...m, I: new Uint32Array(I) }; }, mid = (m) => r2([0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let i = k; i < m.P.length; i += 3) { lo = Math.min(lo, m.P[i]); hi = Math.max(hi, m.P[i]); } return (lo + hi) / 2; }));
  /** a part of the atlas that body.glb does not hold */
  const raw = (f) => { const P = [], I = [], id = new Map(), map = []; for (const l of readFileSync(`research/evidence/anatomy/bp3d/isa/isa_BP3D_4.0_obj_99/${f}.obj`, 'latin1').split('\n')) { const q = l.trim().split(/\s+/); if (q[0] === 'v') { const k = q.slice(1, 4).join(); let i = id.get(k); if (i === undefined) { id.set(k, (i = P.length / 3)); P.push(+q[1], +q[3], -q[2]); } map.push(i); } else if (q[0] === 'f') { const w = q.slice(1).map((s) => map[parseInt(s) - 1]); for (let i = 2; i < w.length; i++) I.push(w[0], w[i - 1], w[i]); } } const N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => I[t + k] * 3), e = (p, q) => [0, 1, 2].map((k) => P[q + k] - P[p + k]), n = cross(e(a, b), e(a, c)); for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += n[k]; } for (let i = 0; i < N.length; i += 3) N.set(unit([N[i], N[i + 1], N[i + 2]]), i); return { P: P.map(put), N, I }; };
  for (const [n, k, t] of [['brain', ['brain', 'cerebellum', 'brainstem'], [4600, 600, 300]], ['cord', ['spinal-cord'], [900]], ['eyes', ['eyes'], [700]], ['liver', ['liver'], [1700]]]) { const m = join(...k.map((q, i) => lighten(node(q), t[i], 0.15))); out[n] = { mesh: paint(m, wide), mid: mid(m) }; }
  { const m = join(...['FJ1776', 'FJ1823'].map((f) => lighten(raw(f), 450, 0.1))); out.putamen = { mesh: paint(m, wide), mid: mid(m) }; console.log('putamen', out.putamen.mid, 'brain', out.brain.mid); }
  out.body = { mesh: paint(lighten(from(node('skin'), (820 - up) * K), 5200, 0.03), { reach: 0.5, cell: 0.3, r: 0.1 }) };
} log('body');
await pack('aav-capsid', out, { turns: TURNS.flatMap(quat) }, 11); log('done');
