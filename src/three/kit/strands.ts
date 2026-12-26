/**
 * Strands: DNA and RNA as soft backbones with flat letters, built in the browser from a few numbers per letter, so that strands can
 * open, bend and break while the reader watches. Painted with Clay; grooves are shaded from the shape itself.
 *
 *   const dna = new Strands(clay, [{ seq: 'ACGT…' }, { seq: 'TGCA…', tint: 1 }], { line, at, cg }, { seg: 8, sub: 3 });
 *   dna.set(0, points);          // per letter: backbone x y z, end of the letter x y z; call again whenever they move
 *   grow(joint, 0, 40, 1, out)   // closed DNA (a perfect double helix) along any path, letter by letter
 *
 * Skins: `line` colours the backbones (tint = second strand), `at` and `cg` the letters (first letter = colour, second = tint; U counts
 * as T). Small letters are drawn in the colour of their backbone, '.' is a backbone point without a letter. `hot` letters carry mark g.
 */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import type { Clay, Skin } from './clay';

export interface Line {
  seq: string;
  tint?: 0 | 1;
  hot?(i: number): boolean;
  /** 1 = the first point handed to set() is not drawn: it only tells where the strand comes from. Points after the last letter work the same way */
  lead?: 0 | 1;
}
export interface StrandSkins { line: Skin; at: Skin; cg: Skin }
interface Slot { g: BufferGeometry; at: number }

/** rings of a letter: how far along it, how wide */
const LETTER = [[0.1, 0.7], [0.45, 1], [0.93, 1], [1, 0.62]] as const, PLAIN = [[0.1, 1], [1, 0.85]] as const;
const TAU = Math.PI * 2, a = new Vector3(), b = new Vector3(), t = new Vector3(), u = new Vector3(), w = new Vector3(), n = new Vector3(), o = new Vector3();

export class Strands {
  /** the meshes to put on stage, with their skins */
  readonly meshes: (readonly [Mesh, Skin])[] = [];
  private readonly parts: readonly (readonly [BufferGeometry, Skin])[];
  private rows: { line: Line; tube: number; rods: (Slot | null)[] }[] = [];

  constructor(clay: Clay, lines: readonly Line[], skins: StrandSkins, private readonly o: { seg: number; sub: number; r?: number; rim?: number; wide?: number; plain?: boolean }) {
    const { seg, sub, rim = 6 } = o, shape = o.plain ? PLAIN : LETTER, g = [0, 1, 2].map(() => clay.own(new BufferGeometry())), index: number[][] = [[], [], []], size = [0, 0, 0];
    const rings = (k: number, from: number, count: number, m: number) => { for (let i = 0; i < count - 1; i++) for (let j = 0; j < m; j++) { const p = from + i * m + j, q = from + i * m + ((j + 1) % m); index[k]!.push(p, q, q + m, p, q + m, p + m); } };
    for (const line of lines) {
      const M = (line.seq.length - 1) * sub + 5, tube = size[0]!; rings(0, tube, M, seg); size[0]! += M * seg;
      const rods = [...line.seq].map((c) => {
        if (c === '.') return null; const k = 'ATU'.includes(c) ? 1 : 'CG'.includes(c) ? 2 : 0, at = size[k]!; rings(k, at, shape.length, rim);
        for (let j = 1; j < rim - 1; j++) { const e = at + (shape.length - 1) * rim; index[k]!.push(e, e + j, e + j + 1); } size[k]! += shape.length * rim; return { g: g[k]!, at };
      });
      this.rows.push({ line, tube, rods });
    }
    g.forEach((q, k) => { q.setAttribute('position', new BufferAttribute(new Float32Array(size[k]! * 3), 3)); q.setAttribute('normal', new BufferAttribute(new Float32Array(size[k]! * 3), 3)); q.setAttribute('color', new BufferAttribute(new Uint8Array(size[k]! * 4), 4, true)); q.setIndex(index[k]!); });
    this.parts = [[g[0]!, skins.line], [g[1]!, skins.at], [g[2]!, skins.cg]];
    for (const [q, s] of this.parts) if (q.index!.count) { const m = new Mesh(q, s); m.frustumCulled = false; this.meshes.push([m, s]); }
  }

  /** put strand k in place */
  set(k: number, P: ArrayLike<number>): void {
    const { line, tube, rods } = this.rows[k]!, { seg, sub, r = 0.19, rim = 6, wide = 0.17 } = this.o, N = line.seq.length, line0 = this.parts[0]![0], lead = line.lead ?? 0, idx = (i: number) => 6 * Math.max(0, Math.min(P.length / 6 - 1, i + lead));
    const at = (i: number, off: number, v: Vector3) => { const j = idx(i) + off; return v.set(P[j]!, P[j + 1]!, P[j + 2]!); };
    const cr = (i: number, x: number, off: number, v: Vector3) => { const e = (d: number) => { const h = (q: number) => P[idx(i + q) + off + d]!; return 0.5 * (2 * h(0) + (h(1) - h(-1)) * x + (2 * h(-1) - 5 * h(0) + 4 * h(1) - h(2)) * x * x + (3 * h(0) - h(-1) - 3 * h(1) + h(2)) * x * x * x); }; return v.set(e(0), e(1), e(2)); };
    const put = (g: BufferGeometry, i: number, p: Vector3, m: Vector3, sky: number, mark: number, tint: number) => { (g.getAttribute('position') as BufferAttribute).setXYZ(i, p.x, p.y, p.z); (g.getAttribute('normal') as BufferAttribute).setXYZ(i, m.x, m.y, m.z); const c = g.getAttribute('color').array as Uint8Array; i *= 4; c[i] = 255 * Math.min(1, Math.max(0.1, sky)); c[i + 1] = 255 * mark; c[i + 2] = 255 * tint; };
    // backbone: rings along a smooth curve, rounded at both ends
    const M = (N - 1) * sub + 1, tint = line.tint ?? 0; u.set(0, 0, 0); let ring = tube;
    const loop = (off: number, k2: number, tilt: number) => { for (let j = 0; j < seg; j++) { const h = (j / seg) * TAU; n.copy(u).multiplyScalar(Math.cos(h)).addScaledVector(w, Math.sin(h)); o.copy(a).addScaledVector(t, off * r).addScaledVector(n, r * k2); const s = 0.62 + 0.38 * n.dot(b); n.multiplyScalar(k2).addScaledVector(t, tilt).normalize(); put(line0, ring++, o, n, s, 0, tint); } };
    for (let i = 0; i < M; i++) {
      const s = Math.min(N - 2, Math.floor(i / sub)), x = i / sub - s; cr(s, x, 0, a); const e = 0.02; cr(s, Math.min(1, x + e), 0, t).sub(cr(s, Math.max(0, x - e), 0, n)).normalize();
      cr(s, x, 3, b).sub(a).negate().normalize(); // away from the letters = open sky
      if (!i) u.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u);
      if (!i) { loop(-0.95, 0.3, -1); loop(-0.6, 0.8, -0.6); } loop(0, 1, 0); if (i === M - 1) { loop(0.6, 0.8, 0.6); loop(0.95, 0.3, 1); }
    }
    // letters: flat bars in the plane of the base
    rods.forEach((q, i) => {
      if (!q) return; at(i, 0, a); if (i < N - 1) a.add(at(i + 1, 0, b)).multiplyScalar(0.5); at(i, 3, b); t.subVectors(b, a); const L = t.length(); t.divideScalar(L);
      at(i + 1, 3, n).sub(at(i - 1, 3, o)); n.addScaledVector(t, -n.dot(t)).normalize(); u.crossVectors(n, t); const hot = +(line.hot?.(i) ?? false), fat = 1 + 0.25 * hot; let v = q.at;
      for (const [x, k2] of this.o.plain ? PLAIN : LETTER) for (let j = 0; j < rim; j++) { const h = ((j + 0.5) / rim) * TAU, c = Math.cos(h), s = Math.sin(h), A = wide * fat * k2, B = wide * 0.55 * fat * k2; o.copy(a).addScaledVector(t, x * L).addScaledVector(u, A * c).addScaledVector(n, B * s); w.copy(u).multiplyScalar(c / A).addScaledVector(n, s / B).normalize(); if (x === 1) w.lerp(t, 0.7).normalize(); put(q.g, v++, o, w, 0.9 - 0.35 * x * (1 - hot), hot, q.g === line0 ? tint : +'TUG'.includes(line.seq[i]!)); }
    });
    for (const [g] of this.parts) for (const k2 of ['position', 'normal', 'color']) g.getAttribute(k2).needsUpdate = true;
  }
}

const TURN = TAU / 10.5, RISE = 0.338, X = new Vector3(1, 0, 0);
/** a place on the axis of closed DNA: local x runs along it, the target strand has its backbone at y when the letter number is 0 */
export interface Joint { p: Vector3; q: Quaternion }
/** numbers of the build script → Joint, turned back to letter 0 */
export const joint = (a: readonly number[]): Joint => ({ p: new Vector3(a[0], a[1], a[2]), q: new Quaternion(a[3], a[4], a[5], a[6]) });
export const matrix = (j: Joint): Matrix4 => new Matrix4().compose(j.p, j.q, new Vector3(1, 1, 1));
/** k letter pairs further along the axis */
export const nudge = (j: Joint, k: number): Joint => ({ p: new Vector3(RISE * k, 0, 0).applyQuaternion(j.q).add(j.p), q: j.q.clone().multiply(new Quaternion().setFromAxisAngle(X, k * TURN)) });
/** where a molecule stands when its own joint `on` meets the DNA at j */
export const meet = (j: Joint, on: Joint): Matrix4 => matrix(j).multiply(matrix(on).invert());
/** between joints that belong to the numbers `at` (rising) */
export function between(list: readonly Joint[], at: readonly number[], x: number): Joint {
  let i = 0; while (i < at.length - 2 && at[i + 1]! <= x) i++; const a = list[i]!, b = list[i + 1]!, k = Math.min(1, Math.max(0, (x - at[i]!) / (at[i + 1]! - at[i]!)));
  return { p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, k) };
}
/**
 * Closed DNA from the joint `j` (letter pair `from`), `n` pairs, step = 1 or −1 along local x. `toward(i)` bends the axis a little at every pair
 * (`give` = how willingly). out(i, strand 0 | 1, backbone, tip) receives the letters; big(i): is the letter of strand 0 an A or a G? Returns the
 * joint at the last pair, with its letter number turned in, so that the next piece starts there with letter 0.
 */
export function grow(j: Joint, from: number, n: number, step: 1 | -1, out: (i: number, k: 0 | 1, p: Vector3, tip: Vector3) => void, big: (i: number) => boolean = () => true, toward?: (i: number) => Vector3, give = 0.05): Joint {
  const c = j.p.clone(), r = j.q.clone(), d = new Vector3(), bend = new Quaternion(), e = new Vector3(), f = new Vector3(); let i = from;
  const spot = (x: number, R: number, h: number, v: Vector3) => v.set(x, R * Math.cos(i * TURN + h), R * Math.sin(i * TURN + h)).applyQuaternion(r).add(c);
  for (let k = 0; k < n; k++) {
    if (k) { i += step; d.set(step, 0, 0).applyQuaternion(r); if (toward) { r.premultiply(bend.setFromUnitVectors(d, e.copy(toward(i)).normalize().multiplyScalar(give).add(d).normalize())); d.applyQuaternion(bend); } c.addScaledVector(d, RISE); }
    const g = big(i); out(i, 0, spot(-0.15, 0.93, 0, e), g ? spot(0, 0.18, 0.95, f) : spot(0, 0.25, 0.42, f)); out(i, 1, spot(0.15, 0.93, 2.9, e), g ? spot(0, 0.22, 2.46, f) : spot(0, 0.16, 1.84, f));
  }
  return { p: c, q: r.multiply(new Quaternion().setFromAxisAngle(X, i * TURN)) };
}
