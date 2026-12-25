/**
 * The far background inside a cell nucleus: strings of nucleosomes (1KX5) and two compact fibres (6HKT), all from atomic
 * coordinates → research/evidence/anatomy/shapes/nucleus-back.glb   (node scripts/illustrations/shapes/nucleus-back.mjs)
 */
import { apply, atoms, chain, extent, move, nucleosome, pick, rungs, skin, strand, string, sub, turn, carry } from './molkit.mjs';
import { join, seeded, write } from './sculpt.mjs';

const N = nucleosome(3, 1.5), r = seeded(77), bag = {}; const put = (k, ...m) => (bag[k] ??= []).push(...m);
const lay = (a, b, beads) => { put('a', strand(a, 2.2, 7, 2)); put('b', strand(b, 2.2, 7, 2)); put('rods', ...Object.values(rungs([...a, ...b], 1.3, 4)).flat()); for (const q of beads) for (const [k, m] of Object.entries(q.core)) put(k, m); };
// each string: way points of the walk (Å), a bead every ~175 Å with its own lean
const walk = (P) => { const out = []; let k = 0; for (let i = 0; i < P.length - 1; i++) { const d = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(d / 172)), dir = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]); for (let j = 0; j < n; j++, k++) { const t = j / n, s = (k % 2 ? 1 : -1) * 52, x = P[i][0] + (P[i + 1][0] - P[i][0]) * t - Math.sin(dir) * s, y = P[i][1] + (P[i + 1][1] - P[i][1]) * t + Math.cos(dir) * s; out.push(turn(360 * r(), 160 * (r() - 0.5), (dir * 180) / Math.PI + 200 * (r() - 0.5), [x, y, 120 * (r() - 0.5)])); } } return out; };
for (const P of [
  [[-900, 760], [-520, 620], [-240, 820], [120, 640], [420, 780], [900, 600]],
  [[-900, 330], [-560, 180], [-150, 300], [240, 200], [560, 360], [920, 250]],
  [[-930, -120], [-600, -260], [-260, -120], [100, -260], [420, -110], [900, -260]],
  [[-900, -560], [-540, -700], [-180, -560], [160, -720], [520, -560], [900, -700]],
  [[-820, 940], [-700, 480], [-420, 420], [-330, 60], [-420, -420], [-300, -900]],
  [[840, 900], [560, 560], [700, 120], [330, -20], [360, -480], [640, -900]],
  [[-60, 930], [-20, 560], [60, 60], [-60, -330], [60, -920]],
]) { const s = string(N, walk(P), { via: 26 }); lay(s.a, s.b, s.beads); }
const F = atoms('6HKT'), c = extent(F).c; const G = { h3: 'AEKOUYaekouy', h4: 'BFLPVZbflpvz', h2a: '02CGMQWcgmqw', h2b: '13DHNRXdhnrx' }; const f0 = move(F, { R: turn(0, 0, 0).R, t: sub([0, 0, 0], c) }); const core = Object.entries(G).map(([k, ch]) => [k, skin(pick(f0, ch), 4, 1.9)]);
for (const M of [turn(10, 45, 20, [-690, 40, -160]), turn(0, 90, -30, [690, 30, -160]), turn(60, 20, 70, [20, 480, -160]), turn(20, 100, 10, [-60, -430, -160])]) { for (const [k, m] of core) put(k, carry(m, M)); const m = move(f0, M), I = chain(m, 'I'), J = chain(m, 'J'); lay(I, J, []); } void apply;
await write('nucleus-back', Object.fromEntries(Object.entries(bag).map(([k, m]) => [k, join(m)])));
