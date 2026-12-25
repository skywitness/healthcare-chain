// Clay figures for family scenes → research/evidence/anatomy/shapes/family.glb    node scripts/illustrations/shapes/family.mjs
// Parts per person: <name>-skin, -hair, -face, -top, -trim, -bottom, -shoes. Units are centimetres, feet on y = 0, +z towards the viewer.
// The plinths follow pedigree notation: square = male, circle = female (views/family.json fills them: affected, carrier, unaffected).
import { capsule, ellipsoid, join, smax, smin, sphere, surface, tube, write } from './sculpt.mjs';
const parts = {};
const mirror = (p) => [-p[0], p[1], p[2]];
const limb = (x, y, z, pts, r) => { let d = 99; for (let i = 0; i < pts.length - 1; i++) d = smin(d, capsule(x, y, z, pts[i], pts[i + 1], r[i], r[i + 1]), 2); return d; };
const box = (x, y, z, cx, cy, cz, a, b, c, r) => { const q = [Math.abs(x - cx) - a + r, Math.abs(y - cy) - b + r, Math.abs(z - cz) - c + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r; };

/**
 * o.kid: child proportions; o.wide: half shoulder width; o.arms: [viewer's left arm, viewer's right arm], each shoulder → elbow → wrist;
 * o.hair: (x, y, z, head) => distance; o.skirt; o.shorts; o.glasses; o.extra: more parts
 */
function person(name, o) {
  const K = o.kid ? { hy: 101, hr: [14.4, 15.4, 14.6], sh: 81, hip: 51, waist: 62, leg: 6.2, foot: [5.6, 4, 10] } : { hy: 150, hr: [15, 17.2, 15.6], sh: 124, hip: 84, waist: 98, leg: 8, foot: [6.6, 4.6, 12.5] };
  const [a, b, c] = K.hr, hy = K.hy, w = o.wide ?? (o.kid ? 11 : 17), st = 0.9, deep = o.kid ? 8.6 : 11.5;
  const head = (x, y, z) => smin(ellipsoid(x, y, z, 0, hy + 1.5, 0, a, b, c), ellipsoid(x, y, z, 0, hy - b * 0.45, 2, a * 0.8, b * 0.58, c * 0.82), 7);
  const hands = o.arms.map((q) => { const [e, h] = q.slice(-2), l = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]), u = [0, 1, 2].map((i) => (h[i] - e[i]) / l), s = o.kid ? 3.5 : 4.6; const m = [0, 1, 2].map((i) => h[i] + u[i] * s * 1.05); return { h, m, tip: [0, 1, 2].map((i) => m[i] + u[i] * s * 1.05), th: [m[0] - Math.sign(q[0][0]) * s * 0.95 * (Math.abs(u[1]) + 0.2), m[1] + s * 0.35 * (u[1] > 0 ? 1 : 0.2), m[2] + s * 0.7], s }; });
  const box3 = (m) => [[-52, -1, -26], [52, m, 26]];
  parts[`${name}-skin`] = join(
    surface((x, y, z) => { let d = head(x, y, z); d = smin(d, capsule(x, y, z, [0, K.sh - 4, -1], [0, hy - b, 0], o.kid ? 5 : 6.2), 3); for (const s of [-1, 1]) d = smin(d, ellipsoid(x, y, z, s * a * 0.985, hy - 1.5, -1, 2.6, 4.3, 3.2), 1.4); d = smin(d, ellipsoid(x, y, z, 0, hy - 3.2, c * 0.98, 2, 1.9, 2.2), 1.6); return d; }, [-20, K.sh - 8, -20], [20, hy + b + 5, 22], 0.75),
    ...hands.map(({ h, m, tip, th, s }) => { const lo = [0, 1, 2].map((i) => Math.min(h[i], m[i], tip[i], th[i]) - s - 2), hi = [0, 1, 2].map((i) => Math.max(h[i], m[i], tip[i], th[i]) + s + 2); return surface((x, y, z) => smin(smin(capsule(x, y, z, h, m, s * 0.62, s * 0.86), capsule(x, y, z, m, tip, s * 0.86, s * 0.62), 2), capsule(x, y, z, m, th, s * 0.42, s * 0.36), 1.2), lo, hi, 0.6); }),
    ...(o.short ? o.arms.map((q) => { const e = [0, 1, 2].map((i) => q[0][i] + (q[1][i] - q[0][i]) * 0.4); return tube([[...e, 3.1], [...q[1], 3], [...q[2], 2.5]], 12, 6); }) : []),
    ...(o.skirt || o.shorts ? [surface((x, y, z) => { const s = x < 0 ? -1 : 1; return capsule(x, y, z, [s * (o.kid ? 5.8 : 7), 6, 0], [s * (o.kid ? 5.8 : 7), K.hip, 0], o.kid ? 3.6 : 4.6, o.kid ? 5 : 6.4); }, [-18, 2, -12], [18, K.hip + 4, 12], 0.8)] : []),
  );
  parts[`${name}-hair`] = surface((x, y, z) => o.hair(x, y, z, { a, b, c, y: hy }), [-26, hy - 46, -30], [26, hy + b + 18, 22], 0.8);
  const ex = a * 0.36, ey = hy - 0.5, ez = (x, y) => { let z = c + 3; while (head(x, y, z) > 0 && z > 0) z -= 0.05; return z; };
  const line = (pts, r) => tube(pts.map(([x, y]) => [x, y, ez(x, y) + 0.05, r]), 8, 5);
  parts[`${name}-face`] = join(
    ...[-1, 1].map((s) => surface((x, y, z) => ellipsoid(x, y, z, s * ex, ey, ez(ex, ey) - 0.35, 1.45, 2.15, 1.1), [s * ex - 3, ey - 4, 5], [s * ex + 3, ey + 4, 22], 0.35)),
    ...[-1, 1].map((s) => line([[s * (ex - 2.5), ey + 6.3], [s * (ex + 0.2), ey + 6.8], [s * (ex + 2.8), ey + 5.6]], 0.5)),
    line([[-3.2, hy - 8.2], [-1.6, hy - 9.4], [0, hy - 9.8], [1.6, hy - 9.4], [3.2, hy - 8.2]], 0.55),
    ...(o.glasses ? [...[-1, 1].map((s) => tube(Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * 6.2832; return [s * ex + 4.3 * Math.cos(t), ey + 0.2 + 3.9 * Math.sin(t), c + 1.1, 0.42]; }), 8, 3)), tube([[-1.3, ey + 0.8, c + 1.4, 0.4], [1.3, ey + 0.8, c + 1.4, 0.4]], 8, 2), ...[-1, 1].map((s) => tube([[s * (ex + 4.2), ey + 0.8, c + 0.8, 0.4], [s * (a + 0.8), ey + 1, 3, 0.4], [s * (a + 0.9), ey, -2, 0.4]], 8, 4))] : []),
  );
  const slv = o.short ? 0.55 : 1, arms = o.arms.map((q) => (o.short ? [q[0], [0, 1, 2].map((i) => q[0][i] + (q[1][i] - q[0][i]) * slv)] : [q[0], q[1], [0, 1, 2].map((i) => q[1][i] + (q[2][i] - q[1][i]) * 0.94)]));
  const ar = o.kid ? [5, 4.4, 3.7] : [6.6, 5.6, 4.7];
  const hem = K.hip - (o.kid ? 1 : 3);
  parts[`${name}-top`] = surface((x, y, z) => {
    let d = smin(ellipsoid(x, y, z, 0, K.sh - (o.kid ? 9 : 14), 0, w * 1.02, o.kid ? 15 : 22, deep), ellipsoid(x, y, z, 0, K.waist - 4, 0, w * (o.skirt ? 0.8 : 0.93), o.kid ? 13 : 18, deep * 0.98), 8);
    d = smin(d, capsule(x, y, z, [-w * 0.72, K.sh - 3, -0.5], [w * 0.72, K.sh - 3, -0.5], o.kid ? 5.2 : 7), 5);
    d = smax(d, hem - y, 1.6);
    for (const q of arms) d = smin(d, limb(x, y, z, q, ar), 2.6);
    return smax(d, -(sphere(x, y, z, 0, K.sh + 5, 1, o.kid ? 6 : 7.4)), 0.8);
  }, ...box3(K.sh + (o.reach ?? 14)), st);
  parts[`${name}-trim`] = join(
    tube(Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * 6.2832, r = o.kid ? 6.2 : 7.4; return [r * Math.cos(t), K.sh + (o.kid ? 2.6 : 3.3) - 1.7 * Math.sin(t), r * 0.92 * Math.sin(t), 1.35]; }), 10, 3),
    ...(o.short ? [] : o.arms.map((q) => { const p = (t) => [0, 1, 2].map((i) => q[1][i] + (q[2][i] - q[1][i]) * t); return tube([[...p(0.9), ar[2] * 0.98], [...p(0.93), ar[2] * 1.12], [...p(1), ar[2] * 1.12], [...p(1.03), ar[2] * 0.9]], 14, 4); })),
    ...(o.trim ?? []),
  );
  const lx = o.kid ? 5.8 : w * 0.5, lt = o.shorts ? K.hip - 19 : 7;
  parts[`${name}-bottom`] = o.skirt
    ? surface((x, y, z) => { const t = (K.waist - y) / (K.waist - o.skirt), an = Math.atan2(z, x), R = (o.kid ? 9.5 : 13) + (o.kid ? 9.5 : 11) * t + 0.75 * t * Math.sin(an * 11); return smax(smax((Math.hypot(x, z * 1.16) - R) * 0.86, o.skirt - y, 1.2), y - K.waist, 1); }, [-28, o.skirt - 2, -26], [28, K.waist + 3, 26], st)
    : surface((x, y, z) => { const s = x < 0 ? -1 : 1; let d = capsule(x, y, z, [s * lx, lt + K.leg * 0.6, 0], [s * lx * 0.96, K.hip, 0], K.leg * 0.84 + (o.shorts ? 1.2 : 0), K.leg * 1.12); d = smin(d, ellipsoid(x, y, z, 0, K.hip + 1, 0, w * 0.93, o.kid ? 9 : 12, deep * 0.94), 4); return smax(d, lt - y, 0.8); }, [-26, lt - 2, -16], [26, K.hip + 14, 16], st);
  parts[`${name}-shoes`] = surface((x, y, z) => { const s = x < 0 ? -1 : 1, [p, q, r] = K.foot; return smax(smin(ellipsoid(x, y, z, s * (lx + 0.6), q * 0.8, 4, p, q, r), capsule(x, y, z, [s * lx, 3, -2], [s * lx, o.kid ? 6 : 8, -2], p * 0.78), 3), -y, 0.6); }, [-24, -1, -14], [24, 14, 20], 0.7);
}

/* hair styles: a shell a little larger than the skull, minus the face */
const cap = (x, y, z, h, t, face, low) => { const d = ellipsoid(x, y, z, 0, h.y + 2.2, -0.6, h.a + t, h.b + t, h.c + t); return smax(smax(d, -ellipsoid(x, y, z, face[0], h.y + face[1], h.c + 1.5, face[2], face[3], 15), 1.6), h.y + low - y + Math.max(0, z) * 0.55, 1.6); };
const lock = (x, z, k) => 0.55 * Math.sin(x * k + z * 0.35);
person('man', { arms: [[[-18.5, 120, 0], [-25.5, 101, 1], [-26, 83, 7]], [[18.5, 120, 0], [27, 102, 5], [35, 116, 14]]], hair: (x, y, z, h) => smin(cap(x, y, z, h, 2.3, [3, -3.5, 13.2, 14.5], -5), ellipsoid(x, y, z, -4, h.y + h.b + 0.4, 6.5, 12, 5, 9), 4) + lock(x + y * 0.3, z, 0.8) * 0.8 });
person('woman', { wide: 14.2, skirt: 44, arms: [[[-15.5, 120, 0], [-24, 103, 4], [-31, 117, 13]], [[15.5, 120, 0], [22.5, 102, 1], [21, 84, 8]]], hair: (x, y, z, h) => { let d = cap(x, y, z, h, 2.6, [-3.5, -5, 12.6, 16.5], -8); const s = x < 0 ? -1 : 1; d = smin(d, limb(x, y, z, [[s * 13.4, h.y + 4, -3], [s * 15.6, h.y - 14, -3.5], [s * 13.6, h.y - 27, 0]], [6, 6.6, 3.2]), 5); d = smin(d, ellipsoid(x, y, z, 0, h.y - 11, -9, 15, 20, 8), 5); return d + lock(x * 1.2, z, 0.9) * 0.7; } });
person('boy', { kid: true, short: true, shorts: true, reach: 34, arms: [[[-12, 78, 0], [-22, 84, 3], [-26.5, 99, 6]], [[12, 78, 0], [17.5, 65, 1], [17, 52, 6]]], hair: (x, y, z, h) => { let d = cap(x, y, z, h, 2.1, [0, -5, 12.8, 14.2], -3); for (const [u, v, q] of [[-7, 2, 9], [0, 3.6, 10], [7, 2, 8]]) d = smin(d, capsule(x, y, z, [u * 0.7, h.y + h.b - 1, 4], [u * 1.5, h.y + h.b + v, q], 4.2, 1.6), 3); return d; } });
person('girl', { kid: true, skirt: 33, arms: [[[-11.5, 78, 0], [-18.5, 66, 2], [-19.5, 53, 8]], [[11.5, 78, 0], [18.5, 66, 3], [22, 75, 12]]], hair: (x, y, z, h) => { let d = cap(x, y, z, h, 2.2, [0, -5.6, 12.6, 13.6], -5); const s = x < 0 ? -1 : 1; d = smin(d, limb(x, y, z, [[s * 13, h.y + 5, -4], [s * 20.5, h.y - 1, -4], [s * 21, h.y - 15, -2]], [4, 5.4, 1.8]), 2.5); return d; } });
person('grandma', { wide: 14.6, skirt: 30, glasses: true, arms: [[[-16, 119, 0], [-23, 102, 4], [-9, 95, 13]], [[16, 119, 0], [23, 102, 4], [9, 95, 14]]], trim: [tube([[0, 124, 7.4, 1.1], [0, 112, 11.4, 1.1], [0, 98, 11.8, 1.1], [0, 84, 11, 1.1]], 8, 6)], hair: (x, y, z, h) => { let d = cap(x, y, z, h, 2.4, [0, -5, 13, 15.4], -4); d = smin(d, sphere(x, y, z, 0, h.y + h.b + 6, -7, 8), 3); return d + lock(x, z, 1.1) * 0.8; } });
person('grandpa', { glasses: true, arms: [[[-18.5, 119, 0], [-26, 101, 3], [-24, 86, 12]], [[18.5, 119, 0], [26, 101, 1], [26, 83, 7]]], trim: [join(...[0, 1, 2, 3].map((i) => surface((x, y, z) => ellipsoid(x, y, z, 0, 115 - i * 9, 11.6 + (i === 0 ? -1 : 0), 1.3, 1.3, 1), [-3, 112 - i * 9, 7], [3, 118 - i * 9, 14], 0.4)))], hair: (x, y, z, h) => smin(smax(cap(x, y, z, h, 2.2, [0, 1, 13.6, 19], -5), y - h.y - 9.5 - Math.max(0, -z) * 0.5, 2), ellipsoid(x, y, z, 0, h.y - 7.4, h.c + 0.8, 5.4, 1.6, 1.6), 0.8) });

parts['plinth-m'] = surface((x, y, z) => box(x, y, z, 0, -5, 0, 29, 5, 25, 1.6), [-32, -12, -28], [32, 2, 28], 0.8);
parts['plinth-f'] = surface((x, y, z) => { const q = [Math.hypot(x, z * 1.12) - 28.4, Math.abs(y + 5) - 3.4]; return (Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0)) + Math.min(Math.max(...q), 0) - 1.6) * 0.92; }, [-32, -12, -30], [32, 2, 30], 0.8);
// a knee joint swollen with blood (haemophilia): millimetres, lines up with the left knee of body.glb
parts['knee-blood'] = surface((x, y, z) => { let d = ellipsoid(x, y, z, 74, 376, 88, 50, 32, 50); d = smin(d, ellipsoid(x, y, z, 79, 420, 98, 32, 36, 32), 16); return d - 1.6 * Math.sin(x * 0.11) * Math.sin(y * 0.13); }, [18, 336, 40], [130, 462, 146], 1.4);
await write('family', parts);
