// The molecules of the 3D scene antibody-pd1 → public/models/antibody-pd1.glb
//   node scripts/illustrations/scenes/antibody-pd1.mjs
// Units: nanometres, y = from the T cell up to the cancer cell. Every molecule is written in one frame: origin = the end of the
// PD-1 head (residue 146), turned so that both partners fit between the membranes. Atoms: RCSB PDB (CC0).
// 4ZQK (PD-1 on PD-L1) + 5JDR (whole outer part of PD-L1), 5DK3 (whole pembrolizumab), 5GGS (its arm on PD-1), 2SHP (SHP2).
import { atoms, blob } from '../shapes/molsurf.mjs';
import { capsule, directions, fbm, join, noise, seeded, smin, sphere, surface, tube } from '../shapes/sculpt.mjs';
import { aim, apply, carry, fit, helix, mean, tail } from '../shapes/onco-kit.mjs';
import { balls, finder, lighten, near, pack, paint } from './scene-kit.mjs';
export const HEAD = 1.4, GAP = 15.2, WALL = 4.4; // height of the PD-1 head over its membrane, distance between the membranes, their thickness
const t0 = Date.now(), log = (s) => console.log(`— ${s}`, ((Date.now() - t0) / 1000).toFixed(1), 's'), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const v = (p) => [p.x, p.y, p.z], of = (A, c, a = -1e9, b = 1e9) => A.filter((p) => c.includes(p.c) && p.r >= a && p.r <= b), ca = (A, c, r) => v(A.find((p) => p.c === c && p.a === 'CA' && p.r === r));

/* ── lay the structures over one another ── */
const S4 = atoms('4ZQK'), S5 = atoms('5JDR', { chains: 'A' }), GG = of(atoms('5GGS'), 'ABZ'), IG = atoms('5DK3');
const PD0 = of(S4, 'B'), PL0 = carry(S5, fit(S5, 'A', S4, 'A')), FV0 = carry(GG, fit(GG, 'Z', S4, 'B')), AB0 = carry(IG, fit(of(IG, 'B', 1, 115), 'B', FV0, 'A'));
const foot = ca(PD0, 'B', 146), top0 = v(PL0.filter((p) => p.a === 'CA').at(-1));
// "up": of all directions near the PD-1–PD-L1 axis, the one in which the antibody is lowest and shows its flat side
const line = [...AB0, ...PD0].filter((p) => p.a === 'CA').map(v), span = (n) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < line.length; i += 3) { const d = dot(line[i], n); lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi - lo; };
const ring = Array.from({ length: 24000 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 24000, r = Math.sqrt(1 - y * y), a = i * 2.399963, n = [r * Math.cos(a), y, r * Math.sin(a)]; return { n, w: span(n) }; }), flat = ring.reduce((a, b) => (b.w < a.w ? b : a)).n, axis = top0.map((q, i) => (q - foot[i]) / Math.hypot(...top0.map((s, k) => s - foot[k])));
const up = ring.reduce((a, q) => { q.c = q.w + 2.9 * Math.acos(dot(q.n, axis)) + 6 * Math.abs(dot(q.n, flat)); return q.c < a.c ? q : a; }, { c: 1e9 }), face = (s) => aim(up.n, [0, 1, 0], foot, [0, 0, 0], s), front = Array.from({ length: 360 }, (_, i) => face(i)).reduce((a, T) => (dot(T.R[2], flat) > dot(a.R[2], flat) ? T : a));
const back = apply(front, top0)[2] < 0 ? aim([0, 0, 1], [0, 0, -1], [0, 0, 0], [0, 0, 0]) : null, to = (A) => { const B = carry(A, front); return back ? B.map((p) => ({ ...p, x: -p.x, z: -p.z })) : B; }; // PD-L1 leans towards the reader
const PD = to(PD0), PL = to(PL0), FV = to(FV0), AB = to(AB0), top = v(PL.filter((p) => p.a === 'CA').at(-1)); console.log('antibody height', up.w.toFixed(1), 'nm; PD-L1 ends at', top.map((q) => q.toFixed(1)).join(' '));
const Fv = [...of(FV, 'A', 1, 117), ...of(FV, 'B', 1, 109)], out = {};

/* ── PD-1 and PD-L1 ── */
const soft = { step: 0.1, r: 0.19, soft: 1.7 };
const head = (A, o) => blob(A, { ...soft, ...o }), fine = (A, tris, o) => paint(lighten(head(A), tris), { solid: A, ...o });
out.pd1 = { mesh: fine(PD, 9000), balls: balls(PD, 2) };
// with the antibody on it, PD-1 holds one loop still (residues 84–90) that is not even visible in 4ZQK: mark = footprint of the antibody, mark2 = that loop
const PA = [...of(FV, 'Z'), ...of(PD, 'B', 144, 146)]; out['pd1-ab'] = { mesh: fine(PA, 9000, { mark: near(Fv, 0.36), mark2: (_, a) => +(!!a && a.c === 'Z' && a.r >= 84 && a.r <= 90) }), loop: mean(of(PA, 'Z', 84, 90)).map((q) => +q.toFixed(2)) };
out.pdl1 = { mesh: fine(PL, 10000, { mark: near(PD, 0.36) }), balls: balls(PL, 4) };
{ // stalk, membrane helix and tail inside the cell
  const m0 = -HEAD, f = tail([0, 0, 0], [0, -1, 0], 3, 4, { to: [0, m0 - 0.1, 0], wild: 0.5, r: 0.26 }), h = helix([0, m0, 0], [0.4, m0 - WALL, 0.1], 0.42, 0.4), t = tail([0.4, m0 - WALL, 0.1], [-0.35, -1, 0.35], 24, 12, { wild: 1.15, r: 0.26 });
  out['pd1-stalk'] = { mesh: paint(lighten(join(f.mesh, h, t.mesh), 2000), { r: 0.12 }), tail: [t.pts[8], t.pts[17]].map((p) => p.map((q) => +q.toFixed(2))) };
  const y1 = GAP - HEAD, g = tail(top, [0, 1, 0], 12, 8, { to: [top[0] + 0.3, y1 + 0.1, top[2] - 0.4], wild: 0.8, r: 0.26 }), k = [top[0] + 0.3, y1, top[2] - 0.4], h2 = helix(k, [k[0] + 0.3, k[1] + WALL, k[2]], 0.42, 0.4), t2 = tail([k[0] + 0.3, k[1] + WALL, k[2]], [0.3, 1, 0], 10, 6, { r: 0.26 });
  out['pdl1-stalk'] = { mesh: paint(lighten(join(g.mesh, h2, t2.mesh), 2000), { r: 0.12 }) };
} log('PD-1, PD-L1');

/* ── the whole antibody: tint = light chain, mark = the six loops that recognise PD-1 ── */
const LOOP = { H: [[26, 35], [50, 60], [98, 109]], L: [[24, 38], [52, 60], [92, 101]] }, inLoop = (heavy, r) => LOOP[heavy ? 'H' : 'L'].some(([a, b]) => r >= a && r <= b);
{
  const H = of(AB, 'BG'), L = of(AB, 'AF'), c = mean(AB.filter((p) => p.a === 'CA')), mid = (A) => A.map((p) => ({ ...p, x: p.x - c[0], y: p.y - c[1], z: p.z - c[2] })), A = mid(AB), o = { step: 0.13 };
  const m = join(head(mid(H), o), head(mid(L), o)), isL = (_, a) => +!!a && +'AF'.includes(a.c), tips = (_, a) => +(!!a && inLoop('BG'.includes(a.c), a.r));
  const dom = [[of(A, 'B', 1, 115), of(A, 'A', 1, 109)], [of(A, 'B', 118, 214), of(A, 'A', 112, 218)], [of(A, 'G', 1, 115), of(A, 'F', 1, 109)], [of(A, 'G', 118, 214), of(A, 'F', 112, 218)], [of(A, 'B', 235, 338)], [of(A, 'G', 235, 338)], [of(A, 'BG', 341, 444)]].map((d) => d.flat());
  const info = { at: c.map((q) => +q.toFixed(3)), balls: dom.map((d) => balls(d, 1)[0]), arm: [0, 2].map((i) => mean(dom[i]).map((q) => +q.toFixed(2))), tip: ['BA', 'GF'].map((s) => mean(of(A, s).filter((p) => inLoop('BG'.includes(p.c), p.r))).map((q) => +q.toFixed(2))), fc: mean(dom[6]).map((q) => +q.toFixed(2)), light: mean(of(A, 'F', 112, 218)).map((q) => +q.toFixed(2)), heavy: mean(of(A, 'B', 118, 214)).map((q) => +q.toFixed(2)) };
  out.ab = { mesh: paint(lighten(m, 30000), { solid: A, tint: isL, mark: tips }), ...info };
  out['ab-lo'] = { mesh: paint(lighten(m, 13000, 0.04), { solid: A, tint: isL, mark: tips }) };
} log('antibody');

/* ── close-up: the variable half of one arm as glass, its six loops as thick threads, and the volume it would share with PD-L1 ── */
{
  const isL = (_, a) => +!!a && +(a.c === 'B'), trace = (c, a, b) => { const P = Fv.filter((p) => p.c === c && p.a === 'CA' && p.r >= a - 2 && p.r <= b + 2).map(v); return P.slice(1, -1).map((p, i) => [...p.map((q, k) => (P[i][k] + 2 * q + P[i + 2][k]) / 4), i && i < P.length - 3 ? 0.23 : 0.12]); };
  out.fv = { mesh: paint(lighten(head(Fv), 9000), { solid: Fv, tint: isL }) };
  const L = Object.entries(LOOP).flatMap(([k, R]) => R.map(([a, b]) => trace(k === 'H' ? 'A' : 'B', a, b))), far = (P) => P.reduce((m, p) => (g0(...p)[0] < g0(...m)[0] ? p : m)).slice(0, 3).map((q) => +q.toFixed(2)), g0 = finder(PA, 3);
  out.loops = { mesh: paint(join(...L.map((P) => tube(P, 10, 4))), { solid: Fv.filter((p) => p.a === 'CA'), tint: isL, r: 0.12 }), at: L.map(far) };
  const f = finder(Fv, 0.7), g = finder(PL, 0.7), lo = [0, 1, 2].map((i) => Math.min(...Fv.map((p) => v(p)[i])) - 0.5), hi = [0, 1, 2].map((i) => Math.max(...Fv.map((p) => v(p)[i])) + 0.5);
  out.clash = { mesh: paint(lighten(surface((x, y, z) => Math.max(f(x, y, z)[0], g(x, y, z)[0]) - 0.3, lo, hi, 0.12), 3000), { r: 0.1 }) };
  out.clash.at = [0, 1, 2].map((q) => { let s = 0; const P = out.clash.mesh.P; for (let i = q; i < P.length; i += 3) s += P[i]; return +(s / (P.length / 3)).toFixed(2); });
} log('close-up');

/* ── SHP2, centred ── */
{ const A = atoms('2SHP', { chains: 'A' }), c = mean(A), B = A.map((p) => ({ ...p, x: p.x - c[0], y: p.y - c[1], z: p.z - c[2] })); out.shp2 = { mesh: paint(lighten(head(B, { step: 0.14 }), 6000), { solid: B }), balls: balls(B, 2) }; }

/* ── the last step: whole cells, 1 unit = about 0.5 micrometres; sculpted ── */
{
  const wide = { reach: 5, cell: 0.35, r: 0.35 }, hairs = (R, n) => directions(n).map((d, i) => [d.map((q) => q * (R - 1)), d.map((q, k) => q * (R + 0.8 + 0.4 * noise(i, k, 7)) + 0.5 * noise(i * 3, k, 2))]), r1 = seeded(11);
  const T = hairs(11.6, 520), B = directions(110).map((d) => [...d.map((q) => q * (13.3 + 0.9 * r1()) + 0.8 * r1()), 0.7 + 2.1 * r1() ** 2]);
  const ball = (R, amp, f, o) => (x, y, z) => Math.hypot(x, y, z) - R - amp * fbm(x * f + o, y * f, z * f, 3), t0 = ball(11.6, 1.7, 0.2, 3), c0 = ball(13.4, 2.6, 0.13, 8);
  const tCell = (x, y, z) => { let d = t0(x, y, z); if (Math.abs(d) < 2.6) for (const [a, b] of T) if (Math.abs(x - b[0]) < 2.6 && Math.abs(y - b[1]) < 2.6 && Math.abs(z - b[2]) < 2.6) d = smin(d, capsule(x, y, z, a, b, 0.46, 0.34), 0.5); return d; };
  const cancer = (x, y, z) => { let d = c0(x, y, z); for (const b of B) { const k = sphere(x, y, z, ...b); if (k < 2.5) d = smin(d, k, 1.1); } return d; };
  const box = (q) => [[-q, -q, -q], [q, q, q]]; out['cell-t'] = { mesh: paint(lighten(surface(tCell, ...box(14.6), 0.27), 13000, 0.03), wide) }; out['cell-cancer'] = { mesh: paint(lighten(surface(cancer, ...box(18.5), 0.4), 8000, 0.03), wide) };
  // healthy tissue: a sheet of close-packed cells; the ones under the T cell carry a mark (inflamed)
  const r = seeded(4), C = []; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j & 1) / 2) * 6.6 + (r() - 0.5) * 1.1, z = j * 5.7 + (r() - 0.5) * 1.1; if (Math.hypot(x / 27, z / 19) < 1) C.push([x, -0.006 * (x * x + z * z) + (r() - 0.5) * 0.7, z, 0.95 + 0.12 * r()]); }
  const d = (x, y, z) => { let q = 9; for (const [a, b, c, k] of C) { if (Math.abs(x - a) > 7 || Math.abs(z - c) > 7) continue; q = smin(q, (Math.cbrt((Math.hypot((x - a) / 3.5, (z - c) / 3.3) / k) ** 3 + Math.abs((y - b) / 3.6) ** 3) - 1) * 3.2, 0.7); } return q - 0.18 * noise(x * 0.8, y * 0.8, z * 0.8); };
  out.tissue = { mesh: paint(lighten(surface(d, [-31, -10, -23], [31, 5, 23], 0.42), 8000, 0.03), { ...wide, mark: ([x, , z]) => { const [, i] = C.reduce((m, [a, , c], n) => { const e = Math.hypot(a - x, c - z); return e < m[0] ? [e, n] : m; }, [99, 0]); return Math.hypot(C[i][0] + 4, C[i][2] - 5) < 5.4 ? 1 : 0; } }) };
} log('cells');

/* ── light copies for the background ── */
out['pd1-lo'] = { mesh: paint(lighten(join(head(PD, { step: 0.16 }), tail([0, 0, 0], [0, -1, 0], 3, 4, { to: [0, -HEAD - 0.4, 0], r: 0.3 }).mesh), 2200, 0.05), { solid: PD }), balls: balls(PD, 1) };
out['pdl1-lo'] = { mesh: paint(lighten(join(head(PL, { step: 0.16 }), tail(top, [0, 1, 0], 12, 8, { to: [top[0] + 0.3, GAP - HEAD + 0.4, top[2] - 0.4], wild: 0.8, r: 0.3 }).mesh), 3000, 0.05), { solid: PL }), balls: balls(PL, 2) };
await pack('antibody-pd1', out, { head: HEAD, gap: GAP, wall: WALL }); log('done');
