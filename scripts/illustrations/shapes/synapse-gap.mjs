/**
 * The gap between two nerve cells, 230 nanometres wide, cut open: end of the sending cell with its bubbles (above), the cleft, the receiving
 * cell (below), a helper cell at the right. Units: ångström, one scale for everything: bubbles 40 nm, cleft 20 nm, membranes 4 nm.
 * Proteins from real coordinates: calcium channel Cav2.2 7MIY, serotonin receptor 5-HT3A with serotonin 6DG8, serotonin transporter with
 * citalopram 5I71. Drawn too large: the messenger and the ions (about twice). Drawn from imagination: scaffold, threads, nubs on the bubbles.
 *   node scripts/illustrations/shapes/synapse-gap.mjs   → research/evidence/anatomy/shapes/synapse-gap.glb, synapse-lens.glb
 */
import { fbm, noise, seeded, smax, surface, tube, write } from './sculpt.mjs';
import { ball, keep, sheet, step01 } from './tissue-kit.mjs';
import { balls, merge, scatter } from './worldkit.mjs';
import { carry, field, het, inMembrane, move, pick, sect, skin, turn } from './synapse-mol.mjs';
const out = {}, put = (k, ...m) => { (out[k] ??= []).push(...m.flat(9)); }, g = seeded(77), T0 = Date.now(), log = (s) => console.log(s, ((Date.now() - T0) / 1000).toFixed(1), 's');
const rnd = (a, b) => a + (b - a) * g(), HALF = 17, HEAD = 6.6, GAP = 12.1;

/* ── the two cells and the helper: negative inside ── */
const swell = (x, z) => 7 * Math.sin(x * 0.0045 + z * 0.003) + 7 * noise(x * 0.004, z * 0.005, 2);
const CUP = [[-335, 268, -8, 186], [-1010, 300, -30, 188]]; // bubbles that have opened into the gap
const wallPre = (x, y, z) => (x < 260 ? 120 + swell(x, z) - y : y < 720 ? Math.hypot(x - 260, y - 720 - swell(x, z) * 0.6) - 600 : x - 860);
const pre = (x, y, z) => { let d = wallPre(x, y, z); for (const [a, b, c, r] of CUP) d = smax(d, r - Math.hypot(x - a, y - b, z - c), 34); return d; };
const post = (x, y, z) => (x < 380 ? y + 120 - swell(x + 300, z) * 0.6 : y > -820 ? Math.hypot(x - 380, y + 820 - swell(x + 300, z) * 0.6) - 700 : x - 1080);
const glia = (x, y, z) => 1075 + 46 * Math.sin(y * 0.0052 + 0.6) + 26 * noise(y * 0.004, z * 0.006, 8) - x;
/** a membrane: heads on the side that is seen (all the way back) and on the other side (near the cut), the greasy layer between them */
function membrane(name, d, lo, hi, far = 1, more) { // far = +1: the side d > 0 is seen, −1: the inside
  const f = (x, y, z) => far * d(x, y, z), seen = scatter((x, y, z) => f(x, y, z) - HALF, lo, hi, GAP, 3).filter((p) => p[2] < 0), back = scatter((x, y, z) => f(x, y, z) + HALF, [lo[0], lo[1], -44], hi, GAP, 4).filter((p) => p[2] < 0).concat(more ? more(f) : []), r = () => HEAD * (0.94 + 0.12 * g());
  put(`${name}-heads`, balls([...seen.filter((p) => p[2] > -330), ...back].map((p) => [p[0], p[1], p[2], r()]), 1), balls(seen.filter((p) => p[2] <= -330).map((p) => [p[0], p[1], p[2], r()]), 0));
  put(`${name}-fat`, surface((x, y, z) => Math.max(Math.abs(d(x, y, z)) - HALF + 5.5, z + 1), lo, [hi[0], hi[1], 4], 7));
}
membrane('pre', pre, [-1260, 84, -960], [900, 1000, 10], -1, (f) => CUP.flatMap(([a, b, c, r]) => scatter((x, y, z) => f(x, y, z) + HALF, [a - r - 20, 104, c - r - 20], [a + r + 20, b + r + 20, -44], GAP, 7).filter((p) => Math.hypot(p[0] - a, p[1] - b, p[2] - c) < r + 8 && p[1] > 118))); log('sending cell');
membrane('post', post, [-1260, -700, -960], [1090, -84, 10], 1, (f) => scatter((x, y, z) => f(x, y, z) + HALF, [700, -700, -420], [1090, -200, -44], GAP, 7)); log('receiving cell');
membrane('glia', glia, [990, -760, -700], [1160, 1000, 10], 1); log('helper');
{ // what lies behind
  const L = [[-1300, 1300], [-1180, 1180]], at = (z) => (x, y) => [x, y, z + 26 * fbm(x * 0.003, y * 0.003, 3, 2)], Z = -955; const s = (z) => sheet(at(z), (x, y) => [pre(x, y, Z), post(x, y, Z), glia(x, y, Z)], ...L, 12);
  put('back-pre', keep(s(Z), (q) => q(0) - 20)); put('back-post', keep(s(Z), (q) => q(1) - 20)); put('back-out', keep(s(Z - 60), (q) => -q(0) - 10, (q) => -q(1) - 10)); put('back-glia', keep(sheet((x, y) => [x, y, -20 + 14 * noise(x * 0.01, y * 0.01, 4)], (x, y) => [glia(x, y, 0)], [1060, 1320], [-760, 1180], 8), (q) => q(0) + 20));
}

/* ── bubbles ── */
const DOT = 9.5, R = 196, inside = (c, r, n, z = 0) => { const B = []; for (let i = 0; i < n * 60 && B.length < n; i++) { const a = g() * 6.283, q = r * Math.sqrt(g()), p = [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a), z - 8 - 60 * g()]; if (B.every((o) => (o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2 > 23 ** 2)) B.push([...p, DOT * (0.92 + 0.16 * g())]); } return balls(B, 2); };
const nubs = (c, r, n, front = 99) => { for (let i = 0; i < n; i++) { const u = 2 * g() - 1, a = g() * 6.283, s = Math.sqrt(1 - u * u), d = [s * Math.cos(a), u, s * Math.sin(a)]; if (c[2] + d[2] * r > front || d[2] < -0.5) continue; const big = g() < 0.3, p = (k) => c.map((v, q) => v + d[q] * k), j = [rnd(-10, 10), rnd(-10, 10), rnd(-10, 10)], h = big ? 46 : 26, w = big ? 15 : 9; put(big ? 'nub-b' : 'nub-a', tube([[...p(r + 8), w * 0.7], [...p(r + h * 0.6), w * 0.75], [...p(r + h).map((v, q) => v + j[q]), w]], 8, 3), balls([[...p(r + h).map((v, q) => v + j[q]), w * 1.25]], 2)); } };
const opened = [[128, 356, -12], [-640, 742, -20], [-60, 800, -26], [470, 742, -30]], whole = [[-648, 372, -330], [-90, 372, -455], [360, 470, -480], [-930, 640, -300], [-360, 640, -560], [180, 860, -330], [-1160, 420, -640], [-690, 470, -800], [-300, 420, -860], [130, 470, -870], [650, 850, -520], [-960, 930, -560], [-420, 1010, -420], [-660, 900, -760], [-100, 760, -860], [420, 880, -820]];
for (const c of opened) {
  const d = (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - R, box = [c.map((v) => v - R - 40), [c[0] + R + 40, c[1] + R + 40, 10]]; const cut = (p) => p[2] < 0;
  const a = scatter((x, y, z) => d(x, y, z) + HALF, ...box, GAP, 5).filter(cut), b = scatter((x, y, z) => d(x, y, z) - HALF, ...box, GAP, 6).filter((p) => cut(p) && p[2] > -46); put('bubble-heads', balls([...a, ...b].map((p) => [p[0], p[1], p[2], HEAD]), 1)); put('bubble-fat', surface((x, y, z) => Math.max(Math.abs(d(x, y, z)) - HALF + 5.5, z + 1), box[0], [box[1][0], box[1][1], 4], 7)); put('messenger', inside(c, R - 42, 95)); nubs(c, R + 18, 60, -10);
}
for (const [i, c] of whole.entries()) { put('bubble', ball((x, y, z) => R + 20 + 5 * noise(x * 22 + i, y * 22, z * 22) + 3 * noise(x * 9, y * 9 + i, z * 9), 6)); const m = out.bubble.pop(); put('bubble', { ...m, P: m.P.map((v, k) => v + c[k % 3]) }); nubs(c, R + 14, 90); }
// the opened cup pours out
put('messenger', inside([CUP[0][0], CUP[0][1] + 12], 128, 40), inside([CUP[1][0], CUP[1][1]], 136, 60)); log('bubbles');

/* ── proteins ── */
const UPRIGHT = (spin, at) => turn(0, spin, 0, at), DOWN = (spin, at) => turn(0, spin, 180, at);
{ const a = inMembrane('7miy'), A = skin(pick(a, 'A'), 3.2, 2.2), X = skin(pick(a, 'D'), 3.2, 2.2), B = skin(pick(a, 'C'), 3.2, 2.2);
  for (const [x, z, s] of [[-92, -26, 20], [-560, -120, 200], [-230, -330, 110], [330, -160, 300], [-820, -430, 60], [60, -640, 10]]) { const M = DOWN(s, [x, 120 + swell(x, z), z]); put('gate', carry(A, M)); put('gate-out', carry(X, M)); put('gate-in', carry(B, M)); } log('calcium channels'); }
{ const a = inMembrane('6dg8'), S = het(a, 'SRO'), low = ['ACE', 'BD'].map((c) => skin(pick(a, c), 3, 2)), bound = balls(S.filter((q) => q.e === 'C').filter((_, i) => i % 10 === 4).map((q) => [...q.p, DOT]), 2);
  const spots = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const x = -1120 + i * 138 + (j % 2) * 66 + rnd(-14, 14), z = -26 - j * 118 + rnd(-10, 10); if (x > 470 || (j === 0 && Math.abs(x + 330) < 100)) continue; if (g() < 0.12 && j) continue; spots.push([x, z]); }
  for (const [x, z] of spots) { const M = UPRIGHT(g() * 360, [x, -120 + swell(x + 300, z) * 0.6, z]); put('receiver-a', carry(low[0], M)); put('receiver-b', carry(low[1], M)); put('messenger', carry(bound, M)); }
  // one receiver cut in half: its channel is open
  const [x, z] = [-330, -14], M = UPRIGHT(18, [0, 0, 0]), b = move(a, M), at = turn(0, 0, 0, [x, -120 + swell(x + 300, z) * 0.6, z]), h = sect(pick(b, 'ABCDE'), () => 1, 1.6, 1.3); put('receiver-a', carry(h.body, at)); put('receiver-face', carry(h.face, at)); put('messenger', carry(balls(het(b, 'SRO').filter((q) => q.e === 'C' && q.p[2] < 12).filter((_, i) => i % 10 === 4).map((q) => [q.p[0], q.p[1], Math.max(q.p[2], 2), DOT]), 2), at));
  put('ion', balls([[0, 108], [4, 84], [-5, 58], [1, 34], [0, 6], [1, -22], [-6, -52], [8, -84]].map(([p, q]) => [x + p, q - 120 + swell(x + 300, z) * 0.6, z + 12, 7]), 2)); log(`receivers ${spots.length}`); }
{ const a = inMembrane('5i71'), S = skin(pick(a, 'A'), 2, 1.5), drug = skin(het(a, '68P'), 1.4, 2.4); const spot = (th, z) => { const q = (th * Math.PI) / 180, n = [Math.sin(q), -Math.cos(q)]; return { at: [260 + 600 * n[0], 720 + 600 * n[1] + swell(300, z) * 0.6, z], rz: 180 + th }; };
  for (const [th, z] of [[14, -14], [29, -20], [45, -14], [62, -20], [20, -190], [38, -230], [54, -180], [30, -420], [48, -430], [12, -330]]) { const p = spot(th, z), M = turn(0, 0, p.rz, p.at); put('pump', carry(S, M)); put('drug', carry(drug, M)); const n = [Math.sin((th * Math.PI) / 180), -Math.cos((th * Math.PI) / 180)]; if (z > -60) put('drug', carry(drug, turn(0, 0, p.rz, [p.at[0] + n[0] * 20, p.at[1] + n[1] * 20, 24]))); }
  log('transporters'); }

/* ── messengers in the gap, ions, threads ── */
const cloud = (n, x0, x1, thin, seed, z0 = -640) => { const h = seeded(seed), B = []; for (let i = 0; i < 40000 && B.length < n; i++) { const x = x0 + (x1 - x0) * h(), z = z0 * h(), y = -92 + 184 * h(); if ((y < -20 && z > -90 && Math.abs(x + 330) < 85) || h() > Math.exp(-(((x + 335) / thin) ** 2)) || B.some((o) => (o[0] - x) ** 2 + (o[1] - y) ** 2 + (o[2] - z) ** 2 < 900)) continue; B.push([x, y, z, DOT]); } return balls(B, 2); };
put('messenger', cloud(150, -900, 500, 300, 5)); // the short burst
put('messenger-late', cloud(170, -1150, 640, 1400, 9)); // what stays when the pumps are blocked
{ const h = seeded(31), B = []; for (let i = 0; i < 3000 && B.length < 46; i++) { const th = (8 + 74 * h()) * 0.01745, k = 634 + 190 * h(), p = [260 + k * Math.sin(th), 720 - k * Math.cos(th), -20 - 260 * h()]; if (glia(...p) > 40 && post(...p) > 40 && B.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 34)) B.push([...p, DOT]); } put('messenger-late', balls(B, 2)); put('messenger-few', balls(B.filter((_, i) => i % 5 === 0), 2)); }
{ const h = seeded(13), B = []; for (const [x0, y0, n, sp] of [[-92, 190, 26, 70], [-92, 70, 14, 34], [-560, 200, 16, 70]]) for (let i = 0; i < n; i++) B.push([x0 + (h() + h() - 1) * sp * 1.6, y0 + (h() + h() - 1) * sp, -8 - 60 * h(), 7.5]); put('calcium', balls(B, 2)); const N = []; for (let i = 0; i < 90; i++) { const x = -950 + 1250 * h(); N.push([x, -205 - 190 * h() * h(), -10 - 260 * h(), 7]); } put('ion', balls(N, 2)); }
{ // threads that hold bubbles and membrane, bridges through the gap, the scaffold under the receivers, fibres of the cell skeleton
  const h = seeded(5), str = (a, b, r, w = 16, n = 6) => tube(Array.from({ length: n }, (_, i) => { const t = i / (n - 1), e = i && i < n - 1 ? w : 0; return [...a.map((v, k) => v + (b[k] - v) * t + e * (h() - 0.5) * 2), r]; }), 7, 4);
  for (const c of [...opened, ...whole]) for (let i = 0; i < 5; i++) { const o = [...opened, ...whole].filter((q) => q !== c && Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 620); const e = o[Math.floor(h() * o.length)]; if (e) put('thread', str(c.map((v, k) => v + ((e[k] - v) * 0.4)), e.map((v, k) => v + ((c[k] - v) * 0.4)), 5, 26)); }
  for (const c of [...opened.slice(0, 1), ...whole.slice(0, 2), whole[6], whole[8], whole[9]]) for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, q = [c[0] + 110 * Math.cos(a), c[1] - 172, c[2] + 100 * Math.sin(a)]; if (q[2] < -4) put('snare', str(q, [c[0] + 190 * Math.cos(a), 140, c[2] + 170 * Math.sin(a)].map((v, k) => (k === 2 ? Math.min(v, -6) : v)), 9, 10, 5)); }
  for (let i = 0; i < 44; i++) { const x = -1150 + 1620 * h(), z = -90 - 560 * h(); put('bridge', str([x, 108, z], [x + 40 * (h() - 0.5), -106, z + 20 * (h() - 0.5)], 6.5, 12, 7), balls([[x + 8 * (h() - 0.5), 10 * (h() - 0.5), z, 15]], 2)); }
  for (let i = 0; i < 260; i++) { const x = -1240 + 1700 * h(), z = -8 - 560 * h(), y = -176 - 210 * h() * h(); if (post(x, y, z) > -40) continue; put(i % 3 ? 'scaffold' : 'scaffold-b', ball((a, b, c) => 1, 2)); const m = out[i % 3 ? 'scaffold' : 'scaffold-b'].pop(), s = [16 + 22 * h(), 13 + 14 * h(), 16 + 16 * h()]; put(i % 3 ? 'scaffold' : 'scaffold-b', { ...m, P: m.P.map((v, k) => v * s[k % 3] + [x, y, z][k % 3]) }, str([x, y, z], [x + 90 * (h() - 0.5), y - 60 * h(), Math.min(-6, z + 60 * (h() - 0.5))], 7, 10, 5)); }
  for (const [a, b] of [[[-1260, -560, -240], [-120, -330, -300]], [[-1100, -700, -420], [240, -420, -330]], [[-500, -760, -120], [560, -470, -160]], [[-260, -520, -520], [900, -640, -420]], [[-1260, -420, -640], [-300, -640, -600]], [[200, -760, -260], [860, -420, -380]], [[-980, -470, -90], [-420, -760, -70]]]) { const n = 34, P = Array.from({ length: n }, (_, i) => a.map((v, k) => v + ((b[k] - v) * i) / (n - 1))); for (const s of [0, 1]) put('fibre', balls(P.flatMap((p, i) => [0, 0.5].map((e) => { const t = (i + e) * 0.62 + s * 3.1416; return [p[0] + ((b[0] - a[0]) * e) / (n - 1), p[1] + 20 * Math.sin(t), p[2] + 20 * Math.cos(t), 21]; })), 2)); }
  log('threads'); }
void fbm; void step01; void field;
await write('synapse-gap', Object.fromEntries(Object.entries(out).map(([k, v]) => [k, merge(v)]))); log('gap written');
