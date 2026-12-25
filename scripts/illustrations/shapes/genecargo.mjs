// Delivery vehicles for genes and RNA, whole and cut open → shapes/genecargo.glb (units: nm; lipid heads are drawn thicker)
//   node scripts/illustrations/shapes/genecargo.mjs      (genemol.mjs first)
import { directions, fbm, join, noise, place, seeded, surface, tube, write } from './sculpt.mjs';
import { atoms, blob, load } from './molsurf.mjs';
import { along, balls, bilayer, merge, scatter, strand } from './worldkit.mjs';
const out = {}, t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's'); const B = (r) => [[-r, -r, -r], [r, r, r]];

/** a line that wanders inside a disc without crossing itself; keep = distance to itself */
export function meander(R, n, { step = 2, keep = 8, seed = 1, z = 3, start = [0, 0] } = {}) {
  const r = seeded(seed), P = [start], cost = (x, y) => { let c = 0; const h = Math.hypot(x, y); if (h > R) c += 4 + (h - R); for (let i = 0; i < P.length - Math.ceil(keep / step) - 1; i++) { const d = Math.hypot(P[i][0] - x, P[i][1] - y); if (d < keep * 1.7) c += Math.exp(-((d / keep) ** 2) * 3) * 6; } return c; };
  let a = r() * 6.28; for (let i = 0; i < n; i++) { let best = 1e9, ba = a; for (let k = -6; k <= 6; k++) { const b = a + k * 0.11; let c = 0, x = P.at(-1)[0], y = P.at(-1)[1]; for (let s = 1; s <= 4; s++) { x += Math.cos(b) * step * 1.3; y += Math.sin(b) * step * 1.3; c += cost(x, y) / s; } c += Math.abs(k) * 0.05 + r() * 0.25; if (c < best) { best = c; ba = b; } } if (best > 14) break; a = ba; P.push([P.at(-1)[0] + Math.cos(a) * step, P.at(-1)[1] + Math.sin(a) * step]); }
  return P.map(([x, y], i) => [x, y, z * Math.sin(i * 0.19 + seed) + z * 0.4 * Math.sin(i * 0.071)]);
}
/** one line winding inwards through rings with U-turns, slightly wobbly */
export function labyrinth(rings, seed = 1) {
  const P = []; let dir = 1, a0 = 0.5; rings.forEach((R, k) => { const span = 5.35 - k * 0.15, n = Math.ceil((R * span) / 2.4); for (let i = 0; i <= n; i++) { const a = a0 + dir * span * (i / n), w = 1.5 * Math.sin(a * 5.1 + k * 2 + seed) + 0.8 * Math.sin(a * 9.7 + k + seed); P.push([(R + w) * Math.cos(a), (R + w) * Math.sin(a), 0.9 * Math.sin(a * 6 + k)]); } a0 += dir * (span + 0.02); dir = -dir; });
  return P;
}
/** wander inside a ball */
export function tangle(R, n, { step = 1.2, keep = 2.4, seed = 1, cut = 99 } = {}) {
  const r = seeded(seed), P = [[0, 0, 0]]; let d = [1, 0, 0]; const cost = ([x, y, z]) => { let c = 0; const h = Math.hypot(x, y, z); if (h > R) c += 5 + (h - R) * 3; if (z > cut) c += 5 + (z - cut) * 3; for (let i = 0; i < P.length - Math.ceil(keep / step) - 1; i++) { const q = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2 + (P[i][2] - z) ** 2; if (q < keep * keep * 2.5) c += Math.exp((-q / keep / keep) * 2.5) * 6; } return c; };
  for (let i = 0; i < n; i++) { let best = 1e9, bd = d; for (let k = 0; k < 16; k++) { let e = d.map((v) => v + (r() - 0.5) * (k < 4 ? 0.35 : 1.1)); const l = Math.hypot(...e); e = e.map((v) => v / l); const p = P.at(-1); let c = 0; for (let s = 1; s < 4; s++) c += cost(p.map((v, q) => v + e[q] * step * s * 1.2)) / s; if (c < best) { best = c; bd = e; } } d = bd; P.push(P.at(-1).map((v, q) => v + d[q] * step)); }
  return P;
}
{ // lipid nanoparticle, 90 nm across; the open one shows RNA running through watery channels lined with lipids
  const R = 45, bump = (x, y, z) => 1.3 * fbm(x * 0.07 + 3, y * 0.07, z * 0.07, 2), ball = (x, y, z) => Math.hypot(x, y, z) - R - bump(x, y, z), r = seeded(9);
  const heads = scatter(ball, ...B(50), 3.6, 4), peg = (L) => join(...L.map((p) => { const a = r() * 6.28; return tube([0, 1, 2, 3, 4].map((i) => [0, 1, 2].map((k) => p[k] + p[k + 3] * i * 1.7 + (i ? 1.1 * Math.sin(a + i * 1.9 + k * 2) : 0)).concat(0.62 - i * 0.06)), 6, 3); }));
  out['lnp-heads'] = balls(heads.map((p) => [p[0], p[1], p[2], 1.95]), 1); out['lnp-peg'] = peg(heads.filter(() => r() < 0.085)); out['lnp-under'] = surface((x, y, z) => ball(x, y, z) + 0.6, ...B(48), 1.4);
  const cut = 3, path = labyrinth([35, 23.6, 12.4], 3).map(([x, y, z]) => [x, y, cut - 1.5 + z]); const S = along(path, 1); const G = new Map(); for (const { p } of S) { const k = `${Math.floor(p[0] / 6)},${Math.floor(p[1] / 6)}`; (G.get(k) ?? G.set(k, []).get(k)).push(p); }
  const line = (x, y, z) => { let d = 36; const i = Math.floor(x / 6), j = Math.floor(y / 6); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of G.get(`${i + a},${j + b}`) ?? []) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2); return Math.sqrt(d); };
  const tun = (x, y, z) => line(x, y, z) - 4, core = (x, y, z) => Math.max(ball(x, y, z) + 2.6, z - cut - 0.75 * noise(x * 0.42, y * 0.42, 3) - 0.4 * noise(x * 0.9, y * 0.9, 8), -tun(x, y, z));
  out['lnpcut-core'] = surface(core, [-47, -47, -14], [47, 47, 6], 0.6); out['lnpcut-heads'] = balls(heads.filter((p) => p[2] < cut + 0.5).map((p) => [p[0], p[1], p[2], 1.95]), 1); out['lnpcut-peg'] = peg(heads.filter((p) => p[2] < cut && r() < 0.085));
  const rim = scatter((x, y, z) => ball(x, y, z) + 5.2, [-48, -48, cut - 5], [48, 48, cut + 4], 3.3, 6).filter((p) => p[2] < cut + 0.4 && p[2] > cut - 4 && tun(...p) > 0.8); const lin = scatter(tun, [-46, -46, -9], [46, 46, 5], 2.7, 8).filter((p) => p[2] < cut + 0.6 && ball(p[0], p[1], p[2]) < -4);
  out['lnpcut-line'] = balls([...lin.map((p) => [p[0], p[1], p[2], 1.3])], 1); out['lnpcut-rim'] = balls(rim.map((p) => [p[0], p[1], p[2], 1.6]), 1);
  const s = strand(path, { r: 0.95, gap: 1.75, len: 2.9, base: 0.5, twist: 22, seed: 5 }); out['lnpcut-rna'] = s.backbone; out['lnpcut-bases'] = merge(s.bases);
}
{ // the same nanoparticle for scenes where it is small: fewer, larger heads and one thick RNA line
  const R = 45, r = seeded(19), ball = (x, y, z) => Math.hypot(x, y, z) - R, H = scatter(ball, ...B(50), 6.2, 4), peg = (L) => join(...L.map((p) => { const a = r() * 6.28; return tube([0, 1, 2, 3].map((i) => [0, 1, 2].map((k) => p[k] + p[k + 3] * i * 2.6 + (i ? 1.4 * Math.sin(a + i * 1.9 + k * 2) : 0)).concat(0.9)), 6, 3); }));
  out['lnps-heads'] = balls(H.map((p) => [p[0], p[1], p[2], 3.4]), 2); out['lnps-under'] = surface((x, y, z) => ball(x, y, z) + 0.8, ...B(48), 1.6); out['lnps-peg'] = peg(H.filter(() => r() < 0.12));
  const cut = 3, path = labyrinth([31, 14], 3).map(([x, y, z]) => [x, y, cut - 1 + z]), S = along(path, 2).map((q) => q.p), tun = (x, y, z) => { let d = 1e9; for (const p of S) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2); return Math.sqrt(d) - 6; };
  out['lnpso-core'] = surface((x, y, z) => Math.max(ball(x, y, z) + 3, z - cut - 0.8 * noise(x * 0.3, y * 0.3, 3), -tun(x, y, z)), [-46, -46, -12], [46, 46, 6], 0.9); out['lnpso-heads'] = balls(H.filter((p) => p[2] < cut + 1).map((p) => [p[0], p[1], p[2], 3.4]), 2); out['lnpso-peg'] = peg(H.filter((p) => p[2] < cut && r() < 0.12));
  out['lnpso-line'] = balls(scatter(tun, [-46, -46, -8], [46, 46, 5], 4.6, 8).filter((p) => p[2] < cut + 0.8 && ball(p[0], p[1], p[2]) < -5).map((p) => [p[0], p[1], p[2], 2.1]), 2); const q = strand(path, { r: 1.9, gap: 3, len: 4.6, base: 0.95, twist: 22, seed: 5 }); out['lnpso-rna'] = q.backbone; out['lnpso-bases'] = merge(q.bases);
}
log('lnp');
{ // lentivirus, 120 nm across: envelope with VSV-G, matrix, cone-shaped capsid (hexamers on a 60° sector), two RNA copies, enzymes
  const R = 58, d = (x, y, z) => Math.hypot(x, y, z) - R - 1.2 * fbm(x * 0.05, y * 0.05, z * 0.05, 2), cut = (x, y, z) => z - 2;
  const whole = scatter((x, y, z) => d(x, y, z) - 2.6, ...B(66), 3.7, 7); out['lv-heads'] = balls(whole.map((p) => [p[0], p[1], p[2], 2]), 1); out['lv-under'] = surface((x, y, z) => d(x, y, z) - 1.6, ...B(64), 1.8);
  const m = bilayer(d, ...B(66), { thick: 5.6, r: 1.85, cut, inner: 14, level: 1, seed: 3, slabStep: 1 }); out['lvcut-outer'] = m.outer; out['lvcut-inner'] = m.inner; out['lvcut-slab'] = m.slab;
  // VSV-G: threefold axis along z of the crystal, fusion loops (residues 70–77, 113–122) towards the virus
  const at = atoms('5I2S', { biomt: true }), loop = at.filter((p) => (p.r > 69 && p.r < 78) || (p.r > 112 && p.r < 123)), mz = (A) => A.reduce((s, p) => s + p.z, 0) / A.length, up = mz(loop) < mz(at) ? 1 : -1, mx = at.reduce((s, p) => s + p.x, 0) / at.length, my = at.reduce((s, p) => s + p.y, 0) / at.length; console.log('VSV-G axis', mx.toFixed(2), my.toFixed(2), 'loops', mz(loop).toFixed(1), 'all', mz(at).toFixed(1));
  const z0 = Math.min(...at.map((p) => p.z * up)), G = [0, 1, 2].map((n) => blob(at.filter((p) => p.n % 3 === n).map((p) => ({ ...p, x: (p.x - mx) * up, y: p.y - my, z: p.z * up - z0 })), { step: 0.42, r: 0.3, soft: 1.3 }));
  const D = directions(64), put = (L) => [0, 1, 2].map((n) => merge(L.map((v, i) => { const th = (Math.acos(v[2]) * 180) / Math.PI, ph = (Math.atan2(v[1], v[0]) * 180) / Math.PI; return place(place(place(G[n], [0, 0, 0], [0, 0, i * 47]), [0, 0, 0], [0, th, 0]), v.map((q) => q * (R + 2.4)), [0, 0, ph]); })));
  const w = merge(put(D)); out['lv-spikes'] = w; out['lvcut-spikes'] = merge(put(D.filter((v) => v[2] < 0.06)));
  out['lvcut-matrix'] = balls(scatter((x, y, z) => d(x, y, z) + 8, ...B(62), 5.6, 4).filter((p) => cut(...p) < -1 && p[2] > -60).map((p) => [p[0], p[1], p[2], 2.7]), 1);
  // capsid cone: radius = slant / 6, so a hexagonal lattice closes on itself
  const s0 = 48, s1 = 118, ch = Math.cos(Math.asin(1 / 6)), sl = (y) => y / ch, cx = (s) => (s - (s0 + s1) / 2) * ch - 6; const cone = (x, y, z) => { const s = Math.max(s0, Math.min(s1, (s0 + s1) / 2 + x * ch + Math.hypot(y, z) / 6)); return Math.hypot(x - cx(s), Math.hypot(y, z) - s / 6 * ch) * Math.sign(1) * 1; }; void sl; void cone;
  const prof = (x, rho) => { const k = (x - cx(s0)) / (cx(s1) - cx(s0)), t = Math.max(0, Math.min(1, k)), rr = 7.9 + 11.5 * t; return Math.hypot(x - (cx(s0) + (cx(s1) - cx(s0)) * t), rho) - rr; }; const shell = (x, y, z) => prof(x, Math.hypot(y, z)); const open = (x, y, z) => z - 3;
  out['lvcut-cone'] = surface((x, y, z) => Math.max(Math.abs(shell(x, y, z)) - 1.5, open(x, y, z)), [-66, -34, -34], [82, 34, 8], 0.8);
  const hex = scatter((x, y, z) => shell(x, y, z) - 1.4, [-66, -34, -34], [82, 34, 34], 8.4, 12); const btn = (L) => balls(L.flatMap((p) => { const n = [p[3], p[4], p[5]], u0 = Math.abs(n[0]) < 0.8 ? [0, n[2], -n[1]] : [-n[2], 0, n[0]], l = Math.hypot(...u0), u = u0.map((q) => q / l), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return [0, 1, 2, 3, 4, 5].map((k) => { const a = (k * Math.PI) / 3; return [0, 1, 2].map((q) => p[q] + (u[q] * Math.cos(a) + v[q] * Math.sin(a)) * 2.5 + n[q] * 0.2).concat(1.75); }); }), 1);
  out['lvcut-hexamers'] = btn(hex.filter((p) => p[2] < 1.5)); out['lv-cone'] = merge(surface((x, y, z) => shell(x, y, z), [-66, -34, -34], [82, 34, 34], 1), btn(hex));
  for (const [i, seed] of [[0, 4], [1, 15]]) { const P = tangle(1, 150, { step: 0.09, keep: 0.24, seed, cut: 0.25 }).map(([x, y, z]) => { const X = cx(s0) + (x * 0.5 + 0.5) * (cx(s1) - cx(s0)) + 3, k = (X - cx(s0)) / (cx(s1) - cx(s0)), rr = 4.6 + 10.6 * Math.max(0, Math.min(1, k)); return [X, y * rr, z * rr - 2.5]; }); const s = strand(P, { r: 0.95, gap: 1.7, len: 2.6, base: 0.5, twist: 22, seed }); out[`lvcut-rna${i}`] = merge(s.backbone, ...s.bases); }
  const r = seeded(31); out['lvcut-enzymes'] = merge(...Array.from({ length: 9 }, (_, i) => { const X = -34 + i * 8, k = (X - cx(s0)) / (cx(s1) - cx(s0)), q = (3 + 11 * k) * (r() - 0.5) * 1.6; const p = [X, q, -1 - r() * 5]; return surface((x, y, z) => Math.hypot(x - p[0], (y - p[1]) * 1.25, z - p[2]) - 2.1 - 0.9 * fbm(x * 0.4, y * 0.4, z * 0.4, 2), p.map((v) => v - 5), p.map((v) => v + 5), 0.6); }));
}
log('lentivirus');
{ // the single DNA strand packed inside an AAV shell (about 4.7 kb in life, shortened here)
  const P = tangle(8.6, 330, { step: 1, keep: 2.3, seed: 6, cut: 1.2 }), s = strand(P, { r: 0.5, gap: 0.95, len: 1.35, base: 0.26, twist: 24, seed: 8 }); out['aavcut-dna'] = s.backbone; out['aavcut-bases'] = merge(s.bases);
}
{ // small lentivirus: smooth skin and larger, fewer envelope proteins
  const g = await load('genemol'), R = 56; void g; out['lvs-skin'] = surface((x, y, z) => Math.hypot(x, y, z) - R - 1.6 * fbm(x * 0.09, y * 0.09, z * 0.09, 2), ...B(62), 2); out['lvs-spikes'] = balls(directions(34).flatMap((v) => { const u = Math.abs(v[1]) < 0.9 ? [v[2], 0, -v[0]] : [0, -v[2], v[1]], l = Math.hypot(...u), w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; return [[...v.map((q) => q * (R + 4)), 3.4], ...[0, 1, 2].map((i) => { const a = i * 2.0944; return [...v.map((q, k) => q * (R + 10) + ((u[k] * Math.cos(a) + w[k] * Math.sin(a)) / l) * 3.6), 4.6]; })]; }), 1);
}
await write('genecargo', out); log('done'); void load;
