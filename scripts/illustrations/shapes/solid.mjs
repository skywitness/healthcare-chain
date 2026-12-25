/**
 * Hard-surface pieces for sculpt.mjs: rounded boxes, turned and extruded parts, rods, screens, and jointed clay people.
 * Everything returns a mesh { P, N, I }; units are free (the laboratory uses centimetres, y up, z towards the viewer).
 */
import { ShapeUtils, Vector2 } from 'three';
import { capsule, ellipsoid, join, place, smin, surface, tube } from './sculpt.mjs';

/** rounded box standing on (x, y, z) = middle of its underside; r = edge radius; turn = degrees about y */
export function box(x, y, z, w, h, d, r = 1, turn = 0) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H); const st = r > 0.01 ? [0, 0.3, 0.6, 0.85, 1] : [1];
  const line = (a) => [...st.map((t) => -H[a] + r * (1 - Math.cos((t * Math.PI) / 2)) * 1), ...st.map((t) => H[a] - r * (1 - Math.cos((t * Math.PI) / 2))).reverse()].filter((v, i, s) => !i || Math.abs(v - s[i - 1]) > 1e-5);
  const P = [], N = [], I = [];
  for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) {
    const U = line(a), V = line(b), o = P.length / 3;
    for (const v of V) for (const u of U) {
      const p = [0, 0, 0]; p[a] = u; p[b] = v; p[c] = s * H[c]; const q = p.map((t, i) => Math.max(-H[i] + r, Math.min(H[i] - r, t))); let n = p.map((t, i) => t - q[i]); let l = Math.hypot(...n);
      if (l < 1e-6) { n = [0, 0, 0]; n[c] = s; l = 1; } n = n.map((t) => t / l); P.push(...q.map((t, i) => t + n[i] * r)); N.push(...n);
    }
    const A = U.length; for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < A - 1; i++) { const e = o + j * A + i; s > 0 ? I.push(e, e + 1, e + A + 1, e, e + A + 1, e + A) : I.push(e, e + A + 1, e + 1, e, e + A, e + A + 1); }
  }
  return place({ P, N, I }, [x, y + h / 2, z], [0, turn, 0]);
}
/** turned part: profile [[radius, height], …] from bottom to top around the y axis; corners sharper than 35° stay sharp */
export function lathe(prof, seg = 40) {
  const n = prof.length - 1, nor = []; for (let i = 0; i < n; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; nor.push([dy / l, -dr / l]); }
  const P = [], N = [], I = []; const avg = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.82) return null; const s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; };
  for (let i = 0; i < n; i++) {
    const n0 = avg(nor[i - 1], nor[i]) ?? nor[i], n1 = avg(nor[i], nor[i + 1]) ?? nor[i], o = P.length / 3;
    for (let k = 0; k <= seg; k++) { const a = (k / seg) * 6.283185, c = Math.cos(a), s = Math.sin(a); for (const [p, m] of [[prof[i], n0], [prof[i + 1], n1]]) { P.push(p[0] * c, p[1], p[0] * s); N.push(m[0] * c, m[1], m[0] * s); } }
    for (let k = 0; k < seg; k++) { const e = o + k * 2; I.push(e, e + 1, e + 3, e, e + 3, e + 2); }
  }
  return { P, N, I };
}
/** solid of revolution from a filled outline: closes the ends on the axis */
export const turned = (prof, at = [0, 0, 0], rot = [0, 0, 0], seg = 40) => place(lathe([[0, prof[0][1]], ...prof, [0, prof.at(-1)[1]]], seg), at, rot);
/** straight rod with flat ends from a to b */
export function rod(a, b, r, r2 = r, seg = 20) {
  const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d), t = d.map((v) => v / L); const m = turned([[r, 0], [r2, L]], [0, 0, 0], [0, 0, 0], seg);
  const u = Math.abs(t[1]) < 0.95 ? [t[2], 0, -t[0]] : [1, 0, 0]; let lu = Math.hypot(...u); const U = u.map((v) => v / lu); const W = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]];
  // local x → W, y → t, z → U (right-handed)
  const X = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]]; void W; const f = (A, i, o) => [0, 1, 2].map((k) => X[k] * A[i] + t[k] * A[i + 1] + U[k] * A[i + 2] + o[k]);
  const P = [], N = []; for (let i = 0; i < m.P.length; i += 3) { P.push(...f(m.P, i, a)); N.push(...f(m.N, i, [0, 0, 0])); } return { P, N, I: m.I };
}
/** extruded outline [[x, y], …] (counter-clockwise), thickness d centred on z = 0; holes = more outlines */
export function prism(poly, d, holes = []) {
  const v = (q) => q.map(([x, y]) => new Vector2(x, y)); let o = v(poly); if (ShapeUtils.isClockWise(o)) o = o.reverse(); const hs = holes.map((h) => { const q = v(h); return ShapeUtils.isClockWise(q) ? q : q.reverse(); });
  const T = ShapeUtils.triangulateShape(o, hs), all = [...o, ...hs.flat()]; const P = [], N = [], I = [];
  for (const s of [1, -1]) { const k = P.length / 3; for (const p of all) { P.push(p.x, p.y, (s * d) / 2); N.push(0, 0, s); } for (const [a, b, c] of T) s > 0 ? I.push(k + a, k + b, k + c) : I.push(k + a, k + c, k + b); }
  for (const L of [o, ...hs]) for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, k = P.length / 3; for (const [p, z] of [[a, d / 2], [b, d / 2], [b, -d / 2], [a, -d / 2]]) { P.push(p.x, p.y, z); N.push(dy / l, -dx / l, 0); } I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  return { P, N, I };
}
export const circle = (r, n = 40, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 6.283185), cy + r * Math.sin((i / n) * 6.283185)]);
/** rounded outline of a rectangle, for prism */
export const plate = (w, h, r, n = 6) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: n + 1 }, (_, i) => { const a = ((q + i / n) * Math.PI) / 2; return [sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]; }));

const add = (a, b) => a.map((v, i) => v + b[i]), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const POSE = {
  stand: { hip: 92, knee: [[-9, 50, 2], [9, 50, 2]], foot: [[-10, 5, 0], [10, 5, 0]] },
  sit: { hip: 50, knee: [[-10, 50, 42], [10, 50, 42]], foot: [[-10, 5, 40], [10, 5, 40]] },
};
/**
 * Clay person, about 170 high, facing +z. hands = [left on screen (x < 0), right] as [x, y, z] relative to the feet point.
 * Returns parts: skin, hands (with bare forearms), hair, eyes, top, legs, shoes (+ coat). hair: 'short' | 'bob' | 'bun' | 'long' | 'cap' | 'none'
 */
export function person({ pose = 'stand', hands = [[-27, 82, 6], [27, 82, 6]], elbows, lean = 0, look = 0, hair = 'short', coat = false, size = 1, at = [0, 0, 0], turn = 0, step = 1.15, skirt = false, bare = [false, false], fine = 1 } = {}) {
  const o = POSE[pose], H = [0, o.hip, 0], C = [0, o.hip + 44, lean], S = [[-17.5, o.hip + 49, lean], [17.5, o.hip + 49, lean]], hd = [0, o.hip + 74, lean * 1.25 + 2];
  const E = elbows ?? hands.map((h, i) => { const m = lerp(S[i], h, 0.5); const L = Math.hypot(...h.map((v, k) => v - S[i][k])); const sag = Math.sqrt(Math.max(0, 27 ** 2 - (L / 2) ** 2)); return [m[0] + (i ? 1 : -1) * sag * 0.55, m[1] - sag * 0.8, m[2] - sag * 0.25]; });
  const B = (lo, hi, f, st = step) => surface(f, lo, hi, st); const reach = [...hands, ...E, ...S]; const lo = [0, 1, 2].map((k) => Math.min(...reach.map((p) => p[k])) - 12), hi = [0, 1, 2].map((k) => Math.max(...reach.map((p) => p[k])) + 12);
  const r = (a) => (a * Math.PI) / 180, cl = Math.cos(r(look)), sl = Math.sin(r(look)); const hl = (x, y, z) => { const X = x - hd[0], Z = z - hd[2]; return [X * cl - Z * sl, y - hd[1], X * sl + Z * cl]; };
  const parts = {};
  const headBox = [[-17, hd[1] - 32, hd[2] - 17], [17, hd[1] + 20, hd[2] + 18]];
  parts.skin = join(B(...headBox, (x, y, z) => { const [X, Y, Z] = hl(x, y, z); let d = ellipsoid(X, Y, Z, 0, 1, 0, 9.6, 12.2, 10.8); d = smin(d, ellipsoid(X, Y, Z, 0, -6, 2.4, 7, 6.6, 7.6), 4); d = smin(d, capsule(X, Y, Z, [0, 0.5, 9.5], [0, -2.4, 12], 1, 1.5), 1.8); for (const s of [-1, 1]) d = smin(d, ellipsoid(X, Y, Z, s * 9.8, -0.5, -0.5, 1.5, 3, 2.2), 1); return smin(d, capsule(x, y, z, [0, o.hip + 50, lean], [hd[0], hd[1] - 6, hd[2] - 1.5], 5.2, 4.8), 2.5); }, 0.8 * fine));
  parts.hands = join(
    ...hands.map((h, i) => { const dir = h.map((v, k) => v - E[i][k]), l = Math.hypot(...dir) || 1, t = dir.map((v) => v / l), tip = add(h, t.map((v) => v * 7.5)), th = add(h, [(i ? -1 : 1) * 3.6, 1.5, 3.2]); return B(h.map((v) => v - 14), h.map((v) => v + 14), (x, y, z) => smin(smin(capsule(x, y, z, add(h, t.map((v) => -v * 5)), h, 3, 3.6), capsule(x, y, z, h, tip, 3.7, 2.5), 1.5), capsule(x, y, z, h, th, 1.9, 1.4), 1.2), 0.8 * fine); }),
    ...hands.flatMap((h, i) => (bare[i] ? [tube([[...E[i], 4.7], [...lerp(E[i], h, 0.3), 4.9], [...lerp(E[i], h, 0.75), 3.7], [...h, 3.2]], 16, 5)] : [])),
  );
  const hairF = {
    short: (X, Y, Z) => Math.max(ellipsoid(X, Y, Z, 0, 2.6, -0.9, 10.7, 12.6, 11.6), -(Y - 4.2 + 0.62 * Math.max(-3, -Z) * -1 + (Z < -2 ? 9 : 0) + Math.min(0, Z - 4) * 0.55)),
    bob: (X, Y, Z) => Math.max(smin(ellipsoid(X, Y, Z, 0, 2.6, -1, 11.4, 13, 12), ellipsoid(X, Y, Z, 0, -6, -4.6, 11.4, 10.5, 8), 3), -Math.max(-(Z - 3.5 - Math.max(0, Y - 4) * 0.9), Y - 6.5, Math.abs(X) - 8.6)),
    long: (X, Y, Z) => Math.max(smin(ellipsoid(X, Y, Z, 0, 2.6, -1, 11.4, 13, 12), ellipsoid(X, Y, Z, 0, -13, -6.4, 11.6, 18, 6.6), 3), -Math.max(-(Z - 3.5 - Math.max(0, Y - 4) * 0.9), Y - 6.5, Math.abs(X) - 8.6)),
    bun: (X, Y, Z) => smin(Math.max(ellipsoid(X, Y, Z, 0, 2.4, -0.9, 10.7, 12.6, 11.6), -(Y - 4 + (Z < -2 ? 10 : 0) + Math.min(0, Z - 4) * 0.7)), ellipsoid(X, Y, Z, 0, 10.6, -10.5, 5.4, 5, 5), 1.5),
    cap: (X, Y, Z) => Math.max(ellipsoid(X, Y, Z, 0, 3, -0.6, 11.6, 13, 12.4), -(Y - 3.6 + Math.min(0, Z - 6) * 0.3)),
  }[hair];
  if (hairF) parts.hair = B([hd[0] - 18, hd[1] - 36, hd[2] - 19], [hd[0] + 18, hd[1] + 20, hd[2] + 18], (x, y, z) => hairF(...hl(x, y, z)), 0.6 * fine);
  parts.eyes = join(...[-1, 1].map((s) => { const X = s * 3.7, Z = 9.6; return ball([hd[0] + X * cl + Z * sl, hd[1] + 1.2, hd[2] - X * sl + Z * cl], 1.05, 10); }));
  const arm = (x, y, z, w) => { let d = 99; for (const i of [0, 1]) { const c = add(hands[i], lerp([0, 0, 0], E[i].map((v, k) => v - hands[i][k]), 0.16)); const up = capsule(x, y, z, S[i], bare[i] ? lerp(S[i], E[i], 0.72) : E[i], 6.2 + w, 5 + w); d = Math.min(d, bare[i] ? up : smin(up, capsule(x, y, z, E[i], c, 5 + w, 3.9 + w), 2)); } return d; };
  const torso = (x, y, z, w) => { let d = smin(ellipsoid(x, y, z, C[0], C[1] - 5, C[2], 19 + w, 19 + w, 11.5 + w), ellipsoid(x, y, z, 0, o.hip + 7, 0, 15.4 + w, 17 + w, 11 + w), 12); d = smin(d, capsule(x, y, z, S[0], S[1], 6.4 + w), 6); return d; };
  const LO = [Math.min(lo[0], -26), o.hip - 14, Math.min(lo[2], -20)], HI = [Math.max(hi[0], 26), Math.max(hi[1], o.hip + 60), Math.max(hi[2], 22)];
  if (coat) {
    const hem = pose === 'sit' ? 0 : 46; LO[1] = Math.min(LO[1], hem ? hem - 3 : LO[1]);
    parts.coat = B(LO, HI, (x, y, z) => { let d = smin(torso(x, y, z, 1.4), arm(x, y, z, 0.8), 3.2); if (hem) d = smin(d, Math.max(ellipsoid(x, y, z, 0, o.hip - 4, 0, 18.5, 60, 13.6) * 0.8, hem - y, y - o.hip - 8), 5); const v = Math.max(0, y - (o.hip + 16)) * 0.22; const cut = Math.max(Math.abs(x) - Math.max(0.5, v), 4 - z, y - (o.hip + 70)); return Math.max(d, -cut); });
    parts.top = B([-13, o.hip - 4, -6], [13, o.hip + 58, 20], (x, y, z) => torso(x, y, z, -0.6));
  } else parts.top = B(LO, HI, (x, y, z) => Math.max(smin(torso(x, y, z, 0), arm(x, y, z, 0), 3.2), o.hip - 3 - y));
  parts.legs = B([-24, 4, -16], [24, o.hip + 12, Math.max(18, ...o.knee.map((k) => k[2] + 12))], (x, y, z) => { let d = ellipsoid(x, y, z, 0, o.hip + 2, 0, 15.6, 12, 11); if (skirt && pose === 'stand') d = smin(d, Math.max(ellipsoid(x, y, z, 0, o.hip - 8, 0, 18, 46, 13), 52 - y), 3); for (const i of [0, 1]) { const h = [(i ? 1 : -1) * 8, o.hip, 0]; d = smin(d, smin(capsule(x, y, z, h, o.knee[i], 8.6, 6.4), capsule(x, y, z, o.knee[i], add(o.foot[i], [0, 4, 0]), 6.3, 4.8), 2), 3); } return d; });
  parts.shoes = join(...o.foot.map((f) => B([f[0] - 8, -1, f[2] - 10], [f[0] + 8, 14, f[2] + 20], (x, y, z) => Math.max(smin(ellipsoid(x, y, z, f[0], 3.5, f[2] + 5, 5.4, 5, 11.5), capsule(x, y, z, [f[0], 3, f[2] - 1], [f[0], 9, f[2] - 1], 5.2, 4.6), 2.5), -y), 0.9)));
  return Object.fromEntries(Object.entries(parts).map(([k, m]) => [k, place(m, at, [0, turn, 0], size)]));
}
/** where a point given in a person's (or any turned object's) own frame ends up */
export const local = ([x, y, z], at = [0, 0, 0], turn = 0, s = 1) => { const a = (turn * Math.PI) / 180, c = Math.cos(a), q = Math.sin(a); return [at[0] + (x * c + z * q) * s, at[1] + y * s, at[2] + (z * c - x * q) * s]; };
/**
 * Collects meshes by colour: k.add('#colour', mesh, …), k.look('glass', '#colour', opacity, mesh, …), k.person(options, colours).
 * k.parts goes to write(); k.view(file, {…}) is the entry for views/<file>.json.
 */
export const kit = (name) => {
  const L = new Map(); const put = (key, spec, ms) => { if (!L.has(key)) L.set(key, { ...spec, ms: [] }); L.get(key).ms.push(...ms.flat()); };
  const k = {
    add: (color, ...ms) => (put(color, { color }, ms), k), part: (key, color, ...ms) => (put(`${key}|${color}`, { color }, ms), k), look: (look, color, opacity, ...ms) => (put(`${look}|${color}|${opacity}`, { color, look, ...(look === 'glow' ? {} : { opacity }) }, ms), k),
    person: (opt, c) => { const p = person(opt), hue = { skin: '#f0c4a0', hands: c.skin ?? '#f0c4a0', hair: '#3d2b3d', eyes: '#2c2036', coat: '#ece7f5', top: '#1fb0b4', legs: '#575a86', shoes: '#3b3158', ...c }; for (const [q, m] of Object.entries(p)) put(`${q}|${hue[q]}`, { color: hue[q] }, [m]); return k; },
    get parts() { return Object.fromEntries([...L.values()].map((v, i) => [`${name}-${i}`, join(...v.ms)])); },
    view: (file, v) => ({ id: name, ...v, parts: [...L.values()].map(({ ms, ...q }, i) => ({ id: `${file}/${name}-${i}`, ...q })) }),
  }; return k;
};
/** put several people (or any { part: mesh } sets) into one set, joining parts with the same name */
export const crowd = (...sets) => { const o = {}; for (const s of sets) for (const [k, m] of Object.entries(s)) (o[k] ??= []).push(m); return Object.fromEntries(Object.entries(o).map(([k, a]) => [k, join(...a)])); };
/** small smooth ball */
export function ball([x, y, z], r, seg = 14) {
  const P = [], N = [], I = [], m = Math.max(4, seg >> 1); for (let j = 0; j <= m; j++) for (let i = 0; i <= seg; i++) { const b = (j / m) * Math.PI, a = (i / seg) * 6.283185, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; N.push(...n); P.push(x + n[0] * r, y + n[1] * r, z + n[2] * r); }
  const w = seg + 1; for (let j = 0; j < m; j++) for (let i = 0; i < seg; i++) { const e = j * w + i; I.push(e, e + 1, e + w + 1, e, e + w + 1, e + w); } return { P, N, I };
}
/** points every `gap` along a smooth curve through pts, with a frame that does not twist: [{ p, t, u, w, s }] */
export function rail(pts, gap) {
  const g = (i, k, u) => { const p = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))][k]; const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3); };
  const Q = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 40; s++) Q.push([0, 1, 2].map((k) => g(i, k, s / 40))); Q.push(pts.at(-1).slice(0, 3));
  const out = []; let s = 0, next = 0; for (let i = 0; i < Q.length - 1; i++) { const d = Q[i + 1].map((v, k) => v - Q[i][k]), L = Math.hypot(...d) || 1e-9; while (next <= s + L) { const t = (next - s) / L; out.push({ p: Q[i].map((v, k) => v + d[k] * t), t: d.map((v) => v / L), s: next }); next += gap; } s += L; }
  let U = null; for (const q of out) { const T = q.t; U ??= Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const dt = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = U.map((x, k) => x - T[k] * dt); const l = Math.hypot(...U) || 1; U = U.map((x) => x / l); q.u = U; q.w = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]]; }
  return out;
}
const tubeOf = (L, r, seg) => { const P = [], N = [], I = []; L.forEach((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; let T = b.map((v, k) => v - a[k]); const l = Math.hypot(...T) || 1; T = T.map((v) => v / l); tubeOf.U = i && tubeOf.U ? tubeOf.U : Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let U = tubeOf.U; const dt = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = U.map((x, k) => x - T[k] * dt); const lu = Math.hypot(...U) || 1; U = U.map((x) => x / lu); tubeOf.U = U; const W = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]]; for (let k = 0; k < seg; k++) { const c = Math.cos((k / seg) * 6.283185), s = Math.sin((k / seg) * 6.283185), n = [0, 1, 2].map((e) => U[e] * c + W[e] * s); N.push(...n); P.push(...q.map((v, e) => v + n[e] * r)); } });
  for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + ((k + 1) % seg); I.push(a, b, b + seg, a, b + seg, a + seg); } return { P, N, I }; };
export const LETTERS = 'ATCG';
/**
 * Right-handed double helix along pts. unit = length of one base pair (all other sizes follow B-DNA: 10.5 pairs a turn,
 * about 2 nm wide, 0.34 nm a step). seq = letters of strand a. Returns { a, b, A, T, C, G }: two backbones and the bases by letter.
 */
export function duplex(pts, { unit = 3.4, seq = '', wide = 1, seg = 9, thick = 1, from = 0, to = 1e9, phase = 0 } = {}) {
  const R = unit * 2.75 * wide, r = unit * 0.62 * thick, L = rail(pts, unit).slice(from, to), ang = (q) => phase + (q.s / unit) * (6.283185 / 10.5); const pt = (q, a, k = R) => q.p.map((v, i) => v + (q.u[i] * Math.cos(a) + q.w[i] * Math.sin(a)) * k);
  const fine = rail(pts, unit / 2).slice(from * 2, to * 2); const out = { a: tubeOf(fine.map((q) => pt(q, ang(q))), r, seg), b: tubeOf(fine.map((q) => pt(q, ang(q) + 2.45)), r, seg), A: [], T: [], C: [], G: [] }; const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
  L.forEach((q, i) => { const s = seq[i % (seq.length || 1)] ?? LETTERS[(i * 7 + (i >> 2) * 3 + (i >> 4)) % 4], a = pt(q, ang(q)), b = pt(q, ang(q) + 2.45), m = a.map((v, k) => (v + b[k]) / 2); out[s].push(rod(a, m, r * 0.72, r * 0.72, 7)); out[PAIR[s]].push(rod(m, b, r * 0.72, r * 0.72, 7)); });
  for (const k of LETTERS) out[k] = join(...out[k]); return out;
}
/** single strand along pts with its bases sticking out: { a, A, T, C, G } */
export function strand(pts, { unit = 3.4, seq = '', seg = 9, thick = 1, twist = 0.35, base = 1.9, from = 0, to = 1e9, phase = 0 } = {}) {
  const r = unit * 0.62 * thick, L = rail(pts, unit).slice(from, to), out = { a: tubeOf(rail(pts, unit / 2).slice(from * 2, to * 2).map((q) => q.p), r, seg), A: [], T: [], C: [], G: [] };
  L.forEach((q, i) => { const s = seq[i % (seq.length || 1)] ?? LETTERS[(i * 7 + (i >> 2) * 3 + (i >> 4)) % 4], a = phase + i * twist, e = q.p.map((v, k) => v + (q.u[k] * Math.cos(a) + q.w[k] * Math.sin(a)) * unit * base); out[s].push(rod(q.p, e, r * 0.75, r * 0.75, 7), ball(e, r * 0.75, 8)); });
  for (const k of LETTERS) out[k] = join(...out[k]); return out;
}
/** smooth ellipsoid: centre, half axes, turn in degrees */
export const egg = (c, [a, b, d], rot = [0, 0, 0], seg = 20) => { const m = ball([0, 0, 0], 1, seg), P = [], N = []; for (let i = 0; i < m.P.length; i += 3) { P.push(m.P[i] * a, m.P[i + 1] * b, m.P[i + 2] * d); const n = [m.N[i] / a, m.N[i + 1] / b, m.N[i + 2] / d], l = Math.hypot(...n) || 1; N.push(...n.map((v) => v / l)); } return place({ P, N, I: m.I }, c, rot); };
/** flat ring segment between two radii, angles in degrees clockwise from the top, thickness d */
export const arc = (r0, r1, a0, a1, d) => { const n = Math.max(2, Math.ceil((a1 - a0) / 6)), p = (r, a) => [r * Math.sin((a * Math.PI) / 180), r * Math.cos((a * Math.PI) / 180)], o = []; for (let i = 0; i <= n; i++) o.push(p(r1, a1 + ((a0 - a1) * i) / n)); for (let i = 0; i <= n; i++) o.push(p(r0, a0 + ((a1 - a0) * i) / n)); return prism(o, d); };
