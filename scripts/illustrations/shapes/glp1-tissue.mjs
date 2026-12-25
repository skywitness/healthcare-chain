/**
 * Tissue of the glp1-action drawing (1 unit = 1 µm):
 *   glp1-gut:   villi of the small intestine, the one in front cut lengthwise: lining cells, goblet cells, two L cells, the capillary under them
 *   glp1-islet: cells of an islet in the pancreas along one capillary; on the left the blood is full of sugar, on the right it is not
 *   node scripts/illustrations/shapes/glp1-tissue.mjs [gut] [islet]
 */
import { ball, clamp, classes, fbm, keep, noise, nucleus, seeded, sheet, step01, voronoi } from './tissue-kit.mjs';
import { place, tube, write } from './sculpt.mjs';
import { balls, merge } from './worldkit.mjs';
import { curve, disc, skin } from './kidney-kit.mjs';
const want = (k) => process.argv.length < 3 || process.argv.includes(k), t0 = Date.now(), log = (s) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1), 's');
/** six-sided tile, the sign for sugar */
const tile = (r, h) => { const P = [], N = [], I = [], a = (i) => ((i + 0.5) * Math.PI) / 3, pt = (i, s) => [Math.cos(a(i)) * r, Math.sin(a(i)) * r, s * h]; for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i < 6; i++) { P.push(...pt(i, s)); N.push(0, 0, s); } for (let i = 1; i < 5; i++) s > 0 ? I.push(o, o + i, o + i + 1) : I.push(o, o + i + 1, o + i); } for (let i = 0; i < 6; i++) { const o = P.length / 3, m = a(i + 0.5), n = [Math.cos(m), Math.sin(m), 0]; for (const [j, s] of [[i, -1], [i + 1, -1], [i + 1, 1], [i, 1]]) { P.push(...pt(j, s)); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } return { P, N, I }; };
/** the hormone: a short coil, as GLP-1 is one helix */
const coil = (L = 3.4, R = 0.55, r = 0.42) => tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = t * 6.2832 * 2.6; return [Math.cos(a) * R, (t - 0.5) * L, Math.sin(a) * R, r]; }), 8, 3);
const spin = (r) => [360 * r(), 360 * r(), 360 * r()];

if (want('gut')) {
  const O = {}, r = seeded(31), W = 50, H = 27, YT = 26, Y0 = -170;
  /* cells along the outline: s = way along the surface from the tip, t = depth below it */
  const S = [-300]; while (S.at(-1) < 300) S.push(S.at(-1) + 9.4 * (0.86 + 0.28 * r())); const idx = (s) => { let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? (a = m) : (b = m); } return a; };
  const Ls = [idx(99), idx(-128)], kind = S.map((_, i) => (Ls.includes(i) ? 'L' : Ls.some((l) => Math.abs(l - i) < 2) ? 'e' : (i * 7 + 3) % 11 < 2 ? 'g' : 'e'));
  // an L cell is slim at the top and wide at the foot, a goblet cell the other way round
  const push = (i, t) => { const u = clamp(t / H, 0, 1), g = (k) => (kind[k] === 'L' ? -0.31 + 0.95 * u : kind[k] === 'g' ? 0.24 - 0.62 * u : 0) * 9.4 * 0.5; return -(g(i) ?? 0) + (g(i - 1) ?? 0); };
  const polar = (x, y) => { if (y > YT) { const q = Math.hypot(x, y - YT), f = Math.atan2(x, y - YT); return [f * W, W - q]; } return [Math.sign(x || 1) * (W * Math.PI * 0.5 + YT - y), W - Math.abs(x)]; };
  const wob = (x, y) => [x + 1.5 * noise(x * 0.03, y * 0.03, 4), y];
  const back = (s, t) => { const a = Math.abs(s), e = W * Math.PI * 0.5, sg = Math.sign(s) || 1; if (a < e) { const f = s / W; return [Math.sin(f) * (W - t), YT + Math.cos(f) * (W - t), (-f * 180) / Math.PI]; } return [sg * (W - t), YT - (a - e), -90 * sg]; };
  const cellAt = (s, t) => { let i = idx(s); if (s < S[i] + push(i, t)) i--; else if (s > S[i + 1] + push(i + 1, t)) i++; return { i, e: Math.min(s - S[i] - push(i, t), S[i + 1] + push(i + 1, t) - s) }; };
  const face = sheet((x, y) => {
    const [X, Y] = wob(x, y), [s, t] = polar(X, Y), c = cellAt(s, t); let z = 0;
    if (t < 1.9) z = 0.7 * Math.sin(s * 5.2) - 0.2; else if (t < H) { z = 1.1 - 2.3 * Math.exp(-Math.max(c.e, 0) / 0.62) - 1.5 * Math.exp(-Math.abs(H - t) / 0.7) + 0.4 * noise(x * 0.5, y * 0.5, 1); if (kind[c.i] === 'L') z += 0.8; if (kind[c.i] === 'g') { const q = Math.hypot(c.e < 0 ? 9 : (3.6 - c.e) / 3.6, (t - 8) / 7.2); if (q < 1) z += 1.4 * Math.sqrt(1 - q * q) + 0.5 * noise(x * 1.3, y * 1.3, 2); } }
    else z = -1.6 + 1.5 * fbm(x * 0.12, y * 0.09, 3, 3) + 0.7 * Math.abs(noise(x * 0.35 + 0.6 * noise(x * 0.1, y * 0.1, 1), y * 0.16, 7)); return [x, y, z];
  }, (x, y) => { const [X, Y] = wob(x, y), [s, t] = polar(X, Y), c = cellAt(s, t), k = kind[c.i], e = Math.max(c.e, 0.001); const cup = k === 'g' ? Math.hypot((3.7 - Math.min(c.e, 3.7)) / 3.7, (t - 8) / 7.4) - 1 : 1; return [-t, t - 1.9, H - t, k === 'L' ? -e : e, k === 'g' ? -e : e, cup]; }, [-W - 6, W + 6], [Y0, YT + W + 4], 0.36);
  const sel = (...f) => keep(face, (q) => q(0), ...f);
  O.brush = sel((q) => q(1)); O.cells = sel((q) => -q(1), (q) => -q(2), (q) => -q(3), (q) => -q(4)); O['l-cells'] = sel((q) => -q(1), (q) => -q(2), (q) => q(3)); O.goblets = sel((q) => -q(1), (q) => -q(2), (q) => q(4), (q) => -q(5)); O.cups = sel((q) => -q(1), (q) => -q(2), (q) => q(4), (q) => q(5)); O.core = sel((q) => q(2)); log('face');
  const nuc = [], lnuc = [], mito = [], gran = [];
  for (let i = 1; i < S.length - 1; i++) { const m = (S[i] + S[i + 1]) / 2, k = kind[i]; if (Math.abs(m) > W * 1.57 + 190) continue; const put = (t, ds = 0, z = 1.4) => { const [x, y, a] = back(m + ds, t); return [[x, y, z], a]; }; const t = k === 'g' ? 21.5 : k === 'L' ? 13.5 : 17.6 + 1.8 * (r() - 0.5), [p, a] = put(t); (k === 'L' ? lnuc : nuc).push(place(nucleus(k === 'g' ? 2.4 : 2.9, k === 'g' ? 2.6 : k === 'L' ? 4 : 4.4, 2.2, i, 0.02, 3), p, [0, 0, a])); if (k === 'e') for (let q = 0; q < 7; q++) { const [b, c] = put(5 + 8 * (q / 7) + 1.4 * r(), (r() - 0.5) * 5, 1.4); mito.push(place(ball((x, y, z) => [x * 0.55, y * 1.5, z * 0.5], 2), b, [0, 0, c + 40 * (r() - 0.5)])); } }
  const flow = [], near = []; for (const l of Ls) { const m = (S[l] + S[l + 1]) / 2; for (let q = 0; q < 1500; q++) { const u = r(), t = 17.5 + 8.6 * Math.sqrt(u), w = 4.2 * (0.45 + 0.9 * (t / H)), ds = (r() * 2 - 1) * w; if (gran.some((g) => Math.hypot(g[4] - t, g[5] - ds) < 1.72 && g[6] === l)) continue; const [x, y] = back(m + ds, t); gran.push([x, y, 1.9 + 0.5 * r(), 0.74, t, ds, l]); } }
  O.nuclei = merge(nuc); O['l-nuclei'] = merge(lnuc); O.mito = merge(mito); O.granules = balls(gran, 2);
  /* capillary: up one side, over under the tip and down the other side, its front half open */
  const cx = W - H - 6.6, cap = curve([[cx + 0.5, Y0 - 10, -1.5, 4.6], [cx + 0.6, -120, -1.5, 4.5], [cx - 0.8, -86, -1.5, 4.7], [cx + 0.8, -52, -1.2, 4.6], [cx + 0.4, -16, -1.4, 4.5], [cx - 1.4, 16, -1.5, 4.4], [cx - 9, 32, -1.6, 4.4], [0, 36.5, -1.6, 4.3], [-cx + 9, 32, -1.6, 4.4], [-cx + 1.4, 16, -1.5, 4.4], [-cx - 0.4, -16, -1.4, 4.6], [-cx - 0.8, -52, -1.2, 4.5], [-cx + 0.8, -86, -1.5, 4.7], [-cx - 0.6, -120, -1.5, 4.5], [-cx - 0.5, Y0 - 10, -1.5, 4.6]], 1);
  const open = (s, f, q) => Math.sin(f) * q - 2.6; O['cap-out'] = skin(cap, { grow: 0.9, cut: open, ds: 1, relief: (s, f) => 0.5 * Math.exp(-(((s % 21) - 10) ** 2) / 14) * Math.max(0, Math.cos(f)) }); O['cap-in'] = skin(cap, { cut: open, ds: 1, inside: true }); O['cap-rim'] = merge([0, 1].map((k) => sheet((s, u) => { const q = cap.at(s), R = q.r + u * 0.9, a = Math.asin(clamp(2.6 / R, -1, 1)), f = k ? Math.PI - a : a; return [0, 1, 2].map((c) => q.c[c] + q.n[c] * Math.cos(f) * R + q.b[c] * Math.sin(f) * R); }, null, [0, cap.total], [0, 1], 1, 0.5, !k)));
  const red = []; for (let s = 6; s < cap.total; s += 6.3 + 3.4 * r()) { const q = cap.at(s), ang = (Math.atan2(q.T[1], q.T[0]) * 180) / Math.PI; if (Math.abs(q.c[1] - 0) > 175) continue; red.push(place(disc(3.5, 4), [q.c[0], q.c[1], q.c[2] + 0.4], [18 * r() - 9 + 60, 24 * r() - 12, ang + 90 * (r() < 0.8 ? 1 : 0.7)])); } O.red = merge(red);
  O.lacteal = skin(curve([[0, Y0 - 10, -2.5, 5.4], [0.8, -100, -2.5, 5.8], [-0.8, -40, -2.6, 5.4], [0.4, 8, -2.8, 4.4], [0, 20, -3, 0.6]], 1), { cut: (s, f, q) => Math.sin(f) * q - 2.4, inside: true, ds: 1.2 }); log('inside');
  /* whole villi behind and beside: a skin of small domes with the mouths of goblet cells */
  const whole = (x0, z0, yt, w, flatten, seed, lean = 0) => { const g = seeded(seed * 131 + 7), len = yt - Y0 + 40, per = 2 * Math.PI * w, seeds = []; for (let v = -w; v < len; v += 7.2) for (let u = -10; u < per + 10; u += 8.3) seeds.push([u + (Math.round(v / 7.2) % 2 ? 4.1 : 0) + 3 * (g() - 0.5), v + 2.6 * (g() - 0.5), g()]); const V = voronoi(seeds, 12);
    const m = sheet((u, v) => { const q = V(u, v), e = Math.max(q.e, 0), hole = seeds[q.i]?.[2] < 0.13; let h = 1.5 * (1 - Math.exp(-e / 1.1)); if (hole) h -= 2.6 * step01(3.2, 1.2, q.d); const f = u / w, a = clamp((v + w) / w, 0, 1), rr = v < 0 ? Math.sin((a * Math.PI) / 2) : 1, y = v < 0 ? yt - w + w * Math.cos((a * Math.PI) / 2) : yt - w - v, R = (w * (1 + 0.05 * Math.sin(v * 0.06 + seed)) + h) * rr, b = lean * Math.max(0, y - Y0) ** 1.4 * 0.01; return [x0 + b + Math.cos(f) * R + 1.6 * noise(y * 0.05, seed, 1), y + (v < 0 ? h * Math.cos((a * Math.PI) / 2) : 0), z0 + Math.sin(f) * R * flatten]; }, (u, v) => { const q = V(u, v); return [seeds[q.i]?.[2] < 0.13 ? q.d - 1.7 : 1]; }, [0, per], [-w + 0.2, len], 0.9, 0.9, true); return [keep(m, (q) => -q(0)), keep(m, (q) => q(0))]; };
  // the cut one's own back
  const own = whole(0, 0, YT + W, W, 0.8, 3); O.back = keep({ ...own[0], S: [own[0].P.filter((_, i) => i % 3 === 2)] }, (q) => q(0) + 1.2);
  for (const [name, list] of [['near', [[118, -26, 60, 44, 0.8, 5, 0.012], [-122, -20, 46, 46, 0.8, 7, -0.01]]], ['mid', [[58, -132, 82, 45, 0.8, 11, 0], [-66, -138, 92, 47, 0.8, 13, -0.01], [178, -110, 74, 42, 0.8, 15, 0.01], [-196, -104, 70, 42, 0.8, 17, 0]]], ['far', [[-2, -250, 112, 48, 0.8, 19, 0], [122, -240, 106, 45, 0.8, 21, 0], [-138, -246, 116, 46, 0.8, 23, 0], [246, -230, 92, 44, 0.8, 25, 0], [-262, -228, 96, 44, 0.8, 27, 0]]]]) { const M = list.map((a) => whole(...a)); O[name] = merge(M.map((m) => m[0])); O[`${name}-holes`] = merge(M.map((m) => m[1])); } log('villi');
  /* what is left of the meal, small enough for the cells to take up */
  const free = (x, y) => { const [, t] = polar(x, y); return -t; }, sugar = [], fat = [], amino = [], spots = [];
  for (let k = 0; k < 9000 && spots.length < 190; k++) { const x = -150 + 300 * r(), y = -120 + 235 * r(), z = 2 + 26 * r(), side = x > 0 ? 1 : -1; if (free(x, y) < 5 || (Math.abs(x) > 68 && y < 66 - (Math.abs(x) - 68) * 0.1 && z < 20) || r() > 0.2 + Math.exp(-((x - 62 * side) ** 2) / 900)) continue; if (spots.some((q) => Math.hypot(q[0] - x, q[1] - y) < 6)) continue; spots.push([x, y]); const c = r(), o = [x, y, z]; if (c < 0.5) sugar.push(place(tile(2.1, 0.62), o, [70 * r() - 35, 70 * r() - 35, 60 * r()])); else if (c < 0.74) fat.push([x, y, z, 1.7 + 1.6 * r()]); else amino.push(place(tube(Array.from({ length: 6 }, (_, i) => [(i - 2.5) * 1.5, 1.3 * Math.sin(i * 1.7 + k), 0.9 * Math.cos(i * 2.1 + k), 0.75]), 8, 4), o, spin(r))); }
  O.sugar = merge(sugar); O.fat = balls(fat, 3); O.amino = merge(amino);
  /* GLP-1: out of the foot of the L cell, through the gap, into the capillary and down with the blood */
  const glp = []; for (const l of Ls) { const m = (S[l] + S[l + 1]) / 2, sg = Math.sign(m); for (let q = 0; q < 7; q++) { const [x, y] = back(m + (r() - 0.5) * 11, H + 0.6 + 3.4 * r()); glp.push(place(coil(3, 0.5, 0.4), [x, y, 2.6 + r()], spin(r))); } const [, y] = back(m, H); for (let q = 0; q < 16; q++) glp.push(place(coil(3, 0.5, 0.4), [sg * (cx + 6 * (r() - 0.5)), y + 5 - 74 * (q / 16) - 4 * r(), 3.4 + 1.4 * r()], spin(r))); } O.glp = merge(glp);
  await write('glp1-gut', O); log('gut');
}

if (want('islet')) {
  const O = {}, r = seeded(12), X = 92, Y = 62, yc = (x) => 2.6 * Math.sin(x * 0.055 + 0.6) + 1.2 * Math.sin(x * 0.13), RC = 8.2;
  const rim = (x, y) => Math.hypot(x / 82, (y + 2) / 58) + 0.05 * noise(x * 0.05, y * 0.05, 3); // 1 = the edge of the islet
  const seeds = []; for (let k = 0; k < 60000; k++) { const x = -X + 2 * X * r(), y = -Y + 2 * Y * r(), d = Math.abs(y - yc(x)); if (d < RC + 5.4) continue; if (seeds.some((q) => Math.hypot(q[0] - x, q[1] - y) < 11.2)) continue; seeds.push([x, y, 0]); }
  // two rows right at the capillary carry the story: beta cells with an alpha cell on each side of the middle
  seeds.forEach((s) => { s[2] = rim(s[0], s[1]) > 1 ? 2 : Math.abs(s[1] - yc(s[0])) > 22 && r() < 0.34 ? 1 : 0; });
  const star = [[-44, 1, 1], [-14, -1, 1], [12, 1, 1], [40, -1, 1]]; for (const [x, sd, c] of star) { let b, bd = 1e9; for (const s of seeds) { if (Math.sign(s[1] - yc(s[0])) !== sd) continue; const d = Math.hypot(s[0] - x, (s[1] - yc(x)) - sd * 14); if (d < bd) { bd = d; b = s; } } b[2] = c; }
  const V = voronoi(seeds, 14), K = classes(seeds, 2, 3, 14), gap = (x, y) => Math.abs(y - yc(x)) - RC - 1.6 - 0.8 * noise(x * 0.16, y > yc(x) ? 1 : 9, 2); // > 0: tissue
  const m = sheet((x, y) => { const q = V(x, y), e = Math.min(Math.max(q.e, 0), Math.max(gap(x, y), 0)); return [x, y, 1.2 - 2.8 * Math.exp(-e / 0.7) + 0.7 * noise(x * 0.35, y * 0.35, 2) + 0.35 * noise(x * 1.1, y * 1.1, 5)]; }, (x, y) => [...K(x, y), -gap(x, y)], [-X, X], [-Y, Y], 0.34);
  ['beta', 'alpha', 'acinar'].forEach((n, c) => { O[n] = keep(m, (q) => q(c), (q) => q(3)); }); log('cells');
  const nuc = [], ins = [], halo = [], glu = [], zym = [], mito = [], out = [], outA = [], hex = [], glp = [];
  for (const [i, s] of seeds.entries()) {
    const sd = Math.sign(s[1] - yc(s[0])), first = Math.abs(s[1] - yc(s[0])) < 22, ang = r() * 6.28, rel = s[2] === 2 ? 0 : 1.6, np = [s[0] + Math.cos(ang) * rel, s[1] + (first ? sd * 1.9 : Math.sin(ang) * rel)]; nuc.push(place(nucleus(3.3, 3, 2.4, i, 0.03, 4), [np[0], np[1], 1.6], [0, 0, 360 * r()])); const G = [];
    for (let k = 0; k < 900 && G.length < (s[2] === 2 ? 26 : 52); k++) { const x = s[0] + 16 * (r() - 0.5), y = s[1] + 16 * (r() - 0.5), q = V(x, y); if (q.i !== i || q.e < 1.25 || gap(x, y) < 1.3 || Math.hypot(x - np[0], y - np[1]) < 4.2 || G.some((g) => Math.hypot(g[0] - x, g[1] - y) < 1.62)) continue; G.push([x, y]); if (s[2] === 0) { ins.push([x, y, 2.25, 0.52]); halo.push([x, y, 1.45, 0.86]); } else if (s[2] === 1) glu.push([x, y, 1.9, 0.68]); else zym.push([x, y, 1.8, 0.8]); }
    for (let k = 0; k < 5; k++) { const x = s[0] + 11 * (r() - 0.5), y = s[1] + 11 * (r() - 0.5), q = V(x, y); if (q.i === i && q.e > 2 && gap(x, y) > 2 && Math.hypot(x - np[0], y - np[1]) > 4.4) mito.push(place(ball((a, b, c) => [a * 1.7, b * 0.62, c * 0.5], 2), [x, y, 1.6], [0, 0, 360 * r()])); }
    if (!first || Math.abs(s[0]) > 78) continue; const edge = (x) => yc(x) + sd * (RC + 1.2);
    if (s[2] === 0 && s[0] < -5) for (let k = 0; k < 17; k++) { const x = s[0] + 10 * (r() - 0.5), u = r(); out.push([x + 2.5 * u, edge(x) - sd * (0.4 + 6.2 * u), 3.6 + 2 * r(), 0.62]); } // sugar is high: insulin leaves
    if (s[2] === 1 && s[0] > 5) for (let k = 0; k < 9; k++) { const x = s[0] + 9 * (r() - 0.5), u = r(); outA.push([x + 2 * u, edge(x) - sd * (0.4 + 5 * u), 3.6 + 2 * r(), 0.72]); } // sugar is not high: glucagon leaves
    for (let k = 0; k < 3; k++) { const x = s[0] + 9 * (r() - 0.5); glp.push(place(coil(2.6, 0.44, 0.36), [x, edge(x) - sd * 0.5, 3.4 + r()], spin(r))); }
  }
  O.nuclei = merge(nuc); O.halo = balls(halo, 2); O.insulin = balls(ins, 2); O.glucagon = balls(glu, 2); O.zymogen = balls(zym, 2); O.mito = merge(mito); O['insulin-out'] = balls(out, 2); O['glucagon-out'] = balls(outA, 2);
  O.floor = sheet((x, y) => [x, y, -2.4 + 0.5 * noise(x * 0.4, y * 0.4, 3)], null, [-X, X], [-Y, Y], 1.5);
  /* the capillary, its front half open */
  const C = curve(Array.from({ length: 24 }, (_, i) => { const x = -X - 6 + (i * (2 * X + 12)) / 23; return [x, yc(x), -2.2, RC]; }), 1), open = (s, f, q) => Math.sin(f) * q - 3.2; O['cap-in'] = skin(C, { cut: open, inside: true, ds: 1 }); O['cap-rim'] = merge([0, 1].map((k) => sheet((s, u) => { const q = C.at(s), R = q.r + u * 1.5, a = Math.asin(clamp(3.2 / R, -1, 1)), f = k ? Math.PI - a : a; return [0, 1, 2].map((c) => q.c[c] + q.n[c] * Math.cos(f) * R + q.b[c] * Math.sin(f) * R + (c === 2 ? 0.4 * noise(s * 0.2, k * 9, u) : 0)); }, null, [0, C.total], [0, 1], 0.8, 0.25, !k)));
  const endo = []; for (let s = 14; s < C.total; s += 30 + 6 * r()) for (const k of [0, 1]) { const q = C.at(s + 14 * k), f = k ? Math.PI - 0.42 : 0.42, R = q.r + 0.4; endo.push(place(nucleus(4.2, 1.15, 1.5, s, 0.02, 3), [0, 1, 2].map((c) => q.c[c] + q.n[c] * Math.cos(f) * R + q.b[c] * Math.sin(f) * R), [0, 0, (Math.atan2(q.T[1], q.T[0]) * 180) / Math.PI])); } O.endo = merge(endo);
  const red = [], R0 = [[-80, -1], [-62, 2.5], [-43, -2.6], [-25, 2.2], [-7, -2], [11, 2.4], [28, -2.4], [46, 2], [63, -2.4], [81, 1.5]]; for (const [x, d] of R0) red.push(place(disc(3.75, 5), [x, yc(x) + d, -1.6], [50 + 40 * r(), 40 * r() - 20, 180 * r()])); O.red = merge(red);
  const full = []; for (let k = 0; k < 6000 && full.length < 190; k++) { const x = -X + 2 * X * r(), y = yc(x) + (2 * r() - 1) * (RC - 1.7), p = x < -2 ? 1 : x < 2 ? 0.2 : 0.035; if (r() > p || (x > 0 && full.filter((q) => q[0] > 0).length > 11) || full.some((q) => Math.hypot(q[0] - x, q[1] - y) < 2.7)) continue; full.push([x, y]); hex.push(place(tile(1.12, 0.36), [x, y, 3 + 2.6 * r()], [60 * r() - 30, 60 * r() - 30, 60 * r()])); }
  for (let k = 0; k < 44; k++) { const x = -X + 2 * X * ((k + r()) / 44); glp.push(place(coil(2.6, 0.44, 0.36), [x, yc(x) + (2 * r() - 1) * (RC - 2.4), 4 + 2 * r()], spin(r))); }
  O.sugar = merge(hex); O.glp = merge(glp); await write('glp1-islet', O); log('islet');
}
