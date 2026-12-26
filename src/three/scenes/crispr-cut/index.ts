/**
 * crispr-cut — how CRISPR finds a place in DNA and cuts it. Real molecules (public/models/crispr-cut.glb, built by
 * scripts/illustrations/scenes/crispr-cut.mjs) at one scale: 1 unit = 1 nanometre. DNA runs from the entrance mark (left) to the right, Cas9
 * sits round the origin in six pieces. The opening of the DNA is a film made of real structures: `z` = how many letters have paired, `fire` = the
 * blades in place, `cut` = both strands broken. A step is described completely by SHOTS, LOOKS and TAGS, so any jump lands in the same picture.
 */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3, type Object3D } from 'three';
import json from './meta.json';
import { defineScene, type CameraPose } from '../../core/types';
import { Callouts, type Tag } from '../../kit/callouts';
import { Cast, pivot, type V3 } from '../../kit/cast';
import { Clay, type Pair, type Skin } from '../../kit/clay';
import { between, grow, joint, matrix, meet, nudge, Strands, type Joint, type StrandSkins } from '../../kit/strands';

/** [light theme, dark theme]; the same colours as the 2D drawing gene-editing-tools */
const COLOR = {
  rec: ['#d8cdf3', '#a796dd'], nuc: ['#bfaee8', '#8b75cb'], hnh: ['#a17cd8', '#a37ce6'], edge: ['#e6335f', '#ff5f86'],
  ts: ['#8763e0', '#9a78f0'], nts: ['#5f6ce8', '#6f8cff'], rna: ['#f0912d', '#ff9f3f'], seed: ['#ffb81f', '#ffc93f'],
  A: ['#56ad48', '#5fc050'], T: ['#ef6a5c', '#ff7566'], C: ['#3d86e6', '#4f98ff'], G: ['#f3c0d0', '#f0b6cc'], glow: ['#ffb81f', '#ffc93f'], bad: ['#dc3f7d', '#ff5c9a'], pale: ['#ffcf5a', '#ffd873'], touch: ['#ffffff', '#ffffff'],
  h3: ['#f0a45c', '#d98f4c'], h2: ['#ef8a7c', '#d8766a'], ku70: ['#e8b45a', '#e8b45a'], ku80: ['#f3d79c', '#c9a765'], mend: ['#cfd9dc', '#4d6470'], lig: ['#7fc4c0', '#4fa9a6'],
  stem: ['#ff9fb4', '#e87f9c'], bone: ['#f2dfc4', '#6b5a4c'], core: ['#c9b2f2', '#8f78cf'], red: ['#d4354f', '#d4354f'], alpha: ['#dc3f7d', '#e8568f'], gamma: ['#ffb81f', '#ffc93f'],
  low: ['#dfeaf2', '#0b1a2b'], mid: ['#fdf9f4', '#0b0c1c'], high: ['#fbe6d8', '#2a1530'],
} satisfies Record<string, Pair>;
/** the switch in front of BCL11A that the approved therapy cuts: 96 letters on both sides of the 20 that the guide RNA reads (GRCh38, chromosome 2, minus strand) */
const GENE = 'TACAGGTAATAACATAGGCCAGAAAAGAGATATGGCATCTACTCTTAGACATAACACACCAGGGTCAATACAACTTTGAAGCTAGTCTAGTGCAAGCTAACAGTTGCTTTTATCACAGGCTCCAGGAAGGGTTTGGCCTCTGATTAGGGTGGGGGCGTGGGTGGGGTAGAAGAGGACTGGCAGACCTCTCCATCGGTGGCCGTTTGCCCAGG', SITE = 'CTAACAGTTGCTTTTATCAC';
const WC: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };

type Shot = readonly [eye: V3, at: V3];
const FOV = 30;
/** camera for wide stages and for tall ones (phones, distances as they are); fog: where the picture starts to dissolve and where it is gone, in camera distances */
const SHOTS: readonly { wide: Shot; tall: Shot; fog: readonly [number, number] }[] = [
  { wide: [[-14, 9, 40], [1.4, 3, 0]], tall: [[-10, 9, 46], [0.6, 3.2, 0]], fog: [1.02, 1.9] },
  { wide: [[2, 13.4, 28], [1.6, 13, 6]], tall: [[2, 13.4, 34], [1.6, 13, 6]], fog: [1.1, 2] },
  { wide: [[-3.6, 2.7, 6.4], [-2.55, 0.35, 0.1]], tall: [[-3.7, 2.7, 7.6], [-2.8, 0.35, 0.1]], fog: [1.6, 3.4] },
  { wide: [[2.6, 2.6, 21], [0.6, 0.9, 0]], tall: [[2.6, 2.6, 26], [0.6, 0.9, 0]], fog: [1.1, 2] },
  { wide: [[-1.6, 2.6, 15.4], [0, 0.7, 0]], tall: [[-1.6, 2.6, 20], [0, 0.7, 0]], fog: [1.1, 2] },
  { wide: [[-4, 5, 32], [0, 1.4, 0]], tall: [[-4, 5, 47], [0, 1.4, 0]], fog: [1.1, 2] },
  { wide: [[3.4, 3, 13.4], [1.1, 1.3, 0]], tall: [[3.4, 3, 17], [1.1, 1.3, 0]], fog: [1.2, 2.2] },
  { wide: [[-2, 5, 38], [1, -0.4, 0]], tall: [[-2, 5, 59], [-0.6, 0, 0]], fog: [1.12, 2.4] },
];
const shot = (i: number, tall: boolean): Shot => SHOTS[i]![tall ? 'tall' : 'wide'];
const pose = (i: number, tall: boolean): CameraPose => ({ position: shot(i, tall)[0], target: shot(i, tall)[1], fov: FOV });
const fogOf = (i: number, tall: boolean): number[] => { const [p, t] = shot(i, tall), d = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]); return SHOTS[i]!.fog.map((k) => k * d); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z), one = v(1, 1, 1), mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const range = (a: number, b: number) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + Math.sign(b - a) * i);

/** letters and joints from the build script, 0.01 nm: see there */
interface Dna { m: number[]; way: number[][]; pam: number[]; open: number[]; t: number[][]; n: number[][]; g: number[][]; side: number[]; other: number[]; hinge: number[][]; loose: number[]; hold: number[]; rna: string; off: { t: number[]; g: number[]; ts: string; rna: string } }
const PIECES = ['rec1', 'rec2', 'rec3', 'hnh', 'ruvc', 'pi'] as const;
export default defineScene({
  json,
  meta: {
    camera: { ...pose(0, false), near: 0.5, far: 400, minDistance: 5, maxDistance: 130, minPolar: 0.15, maxPolar: 2.9, portrait: { target: SHOTS[0]!.tall[1] } },
    controls: 'orbit',
    loop: 'demand',
    budget: { calls: 60, tris: 200_000 },
  },

  async create(ctx) {
    const clay = new Clay(COLOR), cast = await Cast.load(ctx, '/models/crispr-cut.glb', clay), low = ctx.quality === 'low';
    const D = cast.info<Dna>('dna'), stages = cast.info<number[]>('stages'), off = { opacity: 0 };
    const letters = (spot: Pair, o = {}) => [clay.skin({ color: COLOR.A, tint: COLOR.T, spot, ...o }), clay.skin({ color: COLOR.C, tint: COLOR.G, spot, ...o })] as const;
    const [at, cg] = letters(COLOR.glow), [at2, cg2] = letters(COLOR.bad, off), [at3, cg3] = letters(COLOR.glow, off), [at4, cg4] = letters(COLOR.glow), strands = { color: COLOR.ts, tint: COLOR.nts }, guide = { color: COLOR.rna, tint: COLOR.seed };
    const S = {
      rec: clay.skin({ color: COLOR.rec }), nuc: clay.skin({ color: COLOR.nuc }), ruvc: clay.skin({ color: COLOR.nuc }), hnh: clay.skin({ color: COLOR.hnh }), edge: clay.skin({ color: COLOR.edge, ...off }),
      dna: clay.skin(strands), at, cg, rna: clay.skin(guide), rat: at4, rcg: cg4, bead: clay.skin({ color: COLOR.h3, tint: COLOR.h2 }), far: clay.skin(strands), farBead: clay.skin({ color: COLOR.h3, tint: COLOR.h2 }), farCas: clay.skin({ color: COLOR.rec, tint: COLOR.rna }),
      arg: clay.skin({ color: COLOR.hnh, tint: COLOR.C, ...off }), gg: clay.skin({ color: COLOR.glow, tint: COLOR.pale, ...off }), touch: clay.skin({ color: COLOR.touch, ...off }),
      miss: clay.skin({ ...strands, ...off }), at2, cg2, missRna: clay.skin({ ...guide, ...off }),
      fix: clay.skin({ ...strands, ...off }), at3, cg3, ku: clay.skin({ color: COLOR.ku70, tint: COLOR.ku80, ...off }), mend: clay.skin({ color: COLOR.mend, tint: COLOR.lig, ...off }),
      stem: clay.skin({ color: COLOR.stem, ...off }), core: clay.skin({ color: COLOR.core, ...off }), spot: clay.skin({ color: COLOR.glow, ...off }), red: clay.skin({ color: COLOR.red, ...off }), bone: clay.skin({ color: COLOR.bone, ...off }), hbf: clay.skin({ color: COLOR.alpha, tint: COLOR.gamma, ...off }),
    };
    const fine = low ? { seg: 6, sub: 2, rim: 4 } : { seg: 8, sub: 3, rim: 6 }, coarse = { seg: low ? 5 : 6, sub: 2, rim: 4, plain: true };

    /* ── Cas9 and its guide RNA ── */
    const cas = new Group(); ctx.scene.add(cas); const inCas = <O extends Object3D>(o: O): O => { cas.add(o); return o; };
    for (const s of [S.rec, S.nuc, S.ruvc, S.hnh]) s.glass = 1; // drawn as one clean shell whenever they are glass
    const pieces = PIECES.map((n) => { const s = n.startsWith('rec') ? S.rec : n === 'pi' ? S.nuc : S[n as 'hnh' | 'ruvc'], o = inCas(cast.actor(s, [n], !low)); cast.shadow(o, n, s); return { o, way: cast.info<number[][]>('way', n).map(joint) }; });
    const [hnh, ruvc] = [pieces[3]!.o, pieces[4]!.o]; const edges = ([[hnh, 'hnh-edge'], [ruvc, 'ruvc-edge']] as const).map(([o, n]) => { const e = cast.actor(S.edge, [n], false); o.add(e); return e; });

    /* ── one place in the DNA: both strands (each in two halves, so that it can break) and the guide RNA that reads it ── */
    const N1 = low ? 44 : 52, N2 = low ? 44 : 50, all = N1 + 21 + N2, T1 = range(-N1, 3), T2 = range(4, 20 + N2), O1 = range(20 + N2, 4), O2 = range(3, -N1), entry = joint(cast.info<number[]>('in', 'nuc')), exit = joint(cast.info<number[]>('out', 'nuc')), way = D.way.map(joint), pam = joint(D.pam);
    type Strand = 'target' | 'other' | 'guide';
    /** other(i) = letter i of the strand that is pushed aside, counted from the entrance mark (its letters are 0, −1, −2) */
    const place = (other: (i: number) => string, spacer: string, dnaSkins: StrandSkins, rnaSkins: StrandSkins, hot: (s: Strand, i: number) => boolean) => {
      const target = (i: number) => WC[other(i)]!, big = (i: number) => 'AG'.includes(target(i));
      const line = (I: readonly number[], end: boolean, s: Strand) => ({ seq: (end ? '' : '.') + I.map(s === 'other' ? other : target).join('') + (end ? '.' : ''), tint: s === 'other' ? 1 : 0, lead: end ? 0 : 1, hot: (k: number) => hot(s, I[k - +!end] ?? 99) }) as const;
      const dna = new Strands(clay, [line(T1, true, 'target'), line(T2, false, 'target'), line(O1, true, 'other'), line(O2, false, 'other')], dnaSkins, fine), rna = new Strands(clay, [{ seq: `${spacer}.`, tint: 1, hot: (k) => hot('guide', 20 - k) }, { seq: `.${D.rna.slice(20).toLowerCase()}` }], rnaSkins, fine);
      for (const [m, k] of dna.meshes) cast.add(m, k); for (const [m, k] of rna.meshes) inCas(cast.add(m, k));
      const P = [new Float32Array(all * 6), new Float32Array(all * 6)], put = (i: number, k: 0 | 1, p: Vector3, t: Vector3) => { P[k]!.set([p.x, p.y, p.z, t.x, t.y, t.z], (i + N1) * 6); };
      const blend = (k: 0 | 1, i: number, L: readonly number[], n: number, w: number) => { const j = (i + N1) * 6, A = P[k]!; for (let d = 0; d < 6; d++) A[j + d] = mix(A[j + d]!, L[n * 6 + d]! / 100, w); };
      const wave = v(0, 0, 0), bend = (d: Vector3) => (i: number) => wave.set(d.x, d.y + 0.22 * Math.sin(i * 0.11 + d.x), d.z + 0.2 * Math.cos(i * 0.09)), west = bend(v(-1, 0.02, -0.16)), east = bend(v(1, 0.1, -0.2));
      const left = grow(pam, -4, N1 - 3, -1, put, big, west); grow(pam, -4, 5, 1, put, big); for (const i of range(-9, 0)) { const w = clamp((i + 9.5) / 3); blend(0, i, D.side, i + 9, w); blend(1, i, D.other, i + 9, w); }
      /** letters I, and where the strand can break a point half way to letter `next`; behind it a hidden one, so that both halves meet smoothly */
      const row = (k: 0 | 1, I: readonly number[], end: boolean, own: number, next: number, cut: number) => {
        const X = new Float32Array((I.length + 2) * 6), A = P[k]!, half = (end ? I.length : 1) * 6, hidden = (end ? I.length + 1 : 0) * 6; I.forEach((i, n) => X.set(A.subarray((i + N1) * 6, (i + N1 + 1) * 6), (n + (end ? 0 : 2)) * 6));
        for (let d = 0; d < 6; d++) { const a = A[(own + N1) * 6 + d]!, b = A[(next + N1) * 6 + d]!; X[half + d] = mix(a, b, 0.5 - 0.42 * cut); X[hidden + d] = mix(b, X[half + d]!, cut); } return X;
      };
      const R = new Float32Array(21 * 6), H = new Float32Array(D.hold.length + 6); H.set(D.hold.map((x) => x / 100), 6);
      return {
        left, right: pam, guide: rna.meshes[0]![0],
        /** z = letters paired so far (runs a little past 20, so that the last one closes), cut = 0…1; wrong = letters of a structure to use instead of the film */
        draw(z: number, cut: number, wrong?: { t: number[]; g: number[] }) {
          const m = Math.min(z, 20), f = between(way, D.m, m); grow(f, 20, 20, -1, put, big); this.right = grow(f, 20, N2 + 1, 1, put, big, east);
          const bent = clamp(m < 0 ? 1 + m : 1 - m / 3); for (const i of [1, 2, 3]) for (const k of [0, 1] as const) blend(k, i, D.hinge[k]!, i - 1, bent * (i === 3 ? 0.5 : 1));
          let a = 0; while (a < D.open.length - 2 && D.open[a + 1]! <= m) a++; const k = clamp((m - D.open[a]!) / (D.open[a + 1]! - D.open[a]!)), now = (A: number[][]) => A[a]!.map((x, i) => mix(x, A[a + 1]![i]!, k)), t = wrong?.t ?? now(D.t), n = now(D.n), g = wrong?.g ?? now(D.g);
          for (const i of range(1, 20)) { const w = smooth((z - i + 0.5) / 2.5), j = (20 - i) * 6; blend(0, i, t, i - 1, w); blend(1, i, n, i - 1, w); for (let d = 0; d < 6; d++) R[j + d] = mix(D.loose[j + d]!, g[(i - 1) * 6 + d]!, w) / 100; }
          for (let d = 0; d < 6; d++) R[120 + d] = H[d] = (R[114 + d]! + H[6 + d]!) / 2; rna.set(0, R); rna.set(1, H);
          dna.set(0, row(0, T1, true, 3, 4, cut)); dna.set(1, row(0, T2, false, 4, 3, cut)); dna.set(2, row(1, O1, true, 4, 3, cut)); dna.set(3, row(1, O2, false, 3, 4, cut));
        },
      };
    };
    const k0 = GENE.indexOf(SITE), here = place((i) => GENE[k0 + 20 - i]!, SITE.replaceAll('T', 'U'), { line: S.dna, at, cg }, { line: S.rna, at: at4, cg: cg4 }, (s, i) => s === 'other' && (i === -1 || i === -2));
    const wrong = { line: S.miss, at: at2, cg: cg2 }, there = place((i) => (i > 0 && i < 21 ? WC[D.off.ts[i - 1]!]! : i === -1 || i === -2 ? 'G' : GENE[k0 - i + 2]!), [...D.off.rna].reverse().join(''), wrong, { ...wrong, line: S.missRna }, (s, i) => s !== 'other' && [8, 12, 20].includes(i)); there.draw(23, 0, D.off);

    /* ── nucleosomes: one at each end of the DNA, and strings of them far behind ── */
    const coils = (['a', 'b'] as const).map((k) => cast.info<number[]>(k, 'nuc').map((x) => x / 100)), coil = new Strands(clay, cast.info<string[]>('seq', 'nuc').map((seq, i) => ({ seq: low ? '.'.repeat(seq.length) : seq, tint: i as 0 | 1 })), { line: S.dna, at, cg }, coarse); coils.forEach((P, k) => coil.set(k, P));
    const beads = [0, 1].map(() => { const g = new Group(); g.matrixAutoUpdate = false; g.add(cast.actor(S.bead, [low ? 'nuc-lo' : 'nuc'], false)); for (const [m, k] of coil.meshes) { const c = cast.add(m.clone(), k); c.frustumCulled = true; g.add(c); } ctx.scene.add(g); return g; });
    const settle = () => { beads[0]!.matrix.copy(meet(nudge(here.left, -1), exit)); beads[1]!.matrix.copy(meet(nudge(here.right, 1), entry)); for (const g of beads) g.matrixWorldNeedsUpdate = true; };

    if (!low) { // a string of nucleosomes, drawn once and repeated
      const L: number[][] = [[], []], cores: Matrix4[] = [], w = v(0, 0, 0), add = (_: number, k: 0 | 1, p: Vector3, t: Vector3) => { L[k]!.push(p.x, p.y, p.z, t.x, t.y, t.z); }; let j: Joint = { p: v(-26, 0, 0), q: new Quaternion() };
      ([[26, 0.5, 0.2], [34, -0.7, 0.5], [30, 0.6, -0.6], [40, -0.2, 0.2]] as const).forEach(([n, y, z], i) => {
        j = nudge(grow(j, 0, n, 1, add, undefined, () => v(1, y, z)), 1); if (i === 3) return; const M = meet(j, entry); cores.push(M);
        coils.forEach((A, k) => { for (let d = 0; d < A.length; d += 3) L[k]!.push(...w.fromArray(A, d).applyMatrix4(M).toArray()); });
        const p = v(0, 0, 0), q = new Quaternion(); M.clone().multiply(matrix(exit)).decompose(p, q, w); j = nudge({ p, q }, 1);
      });
      const far = new Strands(clay, L.map((A, k) => ({ seq: 'a.'.repeat(A.length / 12), tint: k as 0 | 1 })), { line: S.far, at, cg }, { seg: 5, sub: 1, rim: 4, r: 0.24, plain: true }); L.forEach((A, k) => far.set(k, A));
      const spots = ([[6, 15, -26, 0.2, -0.2], [-4, -14, -24, 0.5, 0.15]] as const).map(([x, y, z, a, b]) => new Matrix4().compose(v(x, y, z), pivot(a * 2, a, b), one)), m = ctx.track(new InstancedMesh(far.meshes[0]![0].geometry, S.far, spots.length)); spots.forEach((M, i) => m.setMatrixAt(i, M)); m.frustumCulled = false; cast.add(m, S.far);
      cast.copies(S.farBead, 'nuc-lo', spots.flatMap((M) => cores.map((c) => M.clone().multiply(c))));
      cast.copies(S.farCas, 'cas-lo', ([[-15, 15, -34, 1], [17, -11, -30, 3.4], [30, 15, -34, 5]] as const).map(([x, y, z, a]) => new Matrix4().compose(v(x, y, z), pivot(a, a * 1.3, 0.4), one)));
    }

    /* ── the entrance mark, atom by atom ── */
    inCas(cast.actor(S.arg, ['arg'])); const gg = inCas(cast.actor(S.gg, ['gg'])), ball = clay.plain(new SphereGeometry(1, 14, 10));
    { const dots = cast.info<V3[]>('dots', 'arg'), m = new InstancedMesh(ball, S.touch, dots.length); dots.forEach((d, i) => m.setMatrixAt(i, new Matrix4().compose(v(...d), new Quaternion(), v(0.045, 0.045, 0.045)))); inCas(cast.add(ctx.track(m), S.touch)); }

    /* ── repair: two halves that come together, each with its Ku ── */
    const fix = new Group(); ctx.scene.add(fix);
    const halves = [0, 1].map((h) => {
      const g = new Group(), n = low ? 30 : 44, seqs = cast.info<string[]>('seq', 'ku'), pts = (['a', 'b'] as const).map((k) => cast.info<number[]>(k, 'ku').map((x) => x / 100)), end = joint(cast.info<number[][]>('ends', 'ku')[h]!), rope: number[][][] = [[], []]; fix.add(g);
      const flow = h ? v(1, -0.25, -0.35) : v(-1, 0.1, -0.35); grow(end, 0, n, h ? 1 : -1, (i, k, p, t) => { if (i) rope[k]!.push([p.x, p.y, p.z, t.x, t.y, t.z]); }, undefined, () => flow, 0.03);
      const s = new Strands(clay, seqs.map((q, k) => { const own = h ? q.slice(26) : q.slice(0, 26), r = 'AGCTTGACCATGGTCATTCAGTACGATCAGGCATCGATTACAGC'.slice(0, n - 1), R = k ? [...r].map((c) => WC[c]).join('') : r; return { seq: h ? `.${own}${R}` : `${[...R].reverse().join('')}${own}.`, tint: k as 0 | 1, hot: (i: number) => (h ? i < 3 : i > n + 22) }; }), { line: S.fix, at: S.at3, cg: S.cg3 }, fine);
      pts.forEach((P, k) => { const own = h ? P.slice(156) : P.slice(0, 156), mid = [0, 1, 2, 3, 4, 5].map((d) => (P[150 + d]! + P[156 + d]!) / 2), r = rope[k]!; s.set(k, h ? [...mid, ...own, ...r.flat()] : [...[...r].reverse().flat(), ...own, ...mid]); });
      for (const [m, k] of s.meshes) g.add(cast.add(m, k)); const ku = cast.actor(S.ku, ['ku']), w = joint(cast.info<number[][]>('way', 'ku')[h]!); ku.position.copy(w.p); ku.quaternion.copy(w.q); g.add(ku); cast.shadow(ku, 'ku', S.ku); return g;
    });
    S.mend.glass = 1; const mend = cast.actor(S.mend, ['mend'], !low); fix.add(mend);
    const APART = [{ p: v(-6.4, -1, 1), q: pivot(0.3, 0.12, 0.1) }, { p: v(6.4, 0.6, -1), q: pivot(-0.3, 0.1, -0.12) }], close = (k: number) => halves.forEach((g, h) => { g.position.copy(APART[h]!.p).multiplyScalar(1 - k); g.quaternion.copy(APART[h]!.q).slerp(new Quaternion(), k); }); close(1);

    /* ── a blood stem cell, red blood cells and fetal haemoglobin ── */
    const body = new Group(); ctx.scene.add(body); S.stem.glass = 1; const inBody = <O extends Object3D>(o: O, x: number, y: number, z: number, q?: Quaternion): O => { o.position.set(x, y, z); if (q) o.quaternion.copy(q); body.add(o); return o; };
    const core = inBody(cast.actor(S.core, ['core']), -9, 0.5, 0), stem = inBody(cast.actor(S.stem, ['stem']), -9, 0.5, 0), spot = inBody(cast.add(new Mesh(ball, S.spot), S.spot), -8.2, 1.7, 2.7); spot.scale.setScalar(0.34);
    body.add(cast.copies(S.red, 'red', ([[2, -4.5, -3, 0.9, 0.3], [6.5, 2.5, -4, 0.5, 1.4], [12.5, -2, -5, 1.2, 2.2], [0, 5.5, -7, 1.4, 0.7], [14, 6, -9, 0.7, 3], [8, -8, -8, 0.3, 4], [19, 0, -11, 1.1, 5]] as const).map(([x, y, z, a, b]) => new Matrix4().compose(v(x, y, z), pivot(a, b, 0.3), one)))); const hbf = inBody(cast.actor(S.hbf, ['hbf']), 7.5, -1.4, 6, pivot(0.4, 0.5, 0));
    inBody(cast.actor(S.bone, ['bone']), 2, 0, -17);

    /* ── state of the film ── */
    const film = { z: -1, fire: 0, cut: 0, wrong: 0 }; let drawn = '';
    const play = () => {
      // the pieces of Cas9: z letters paired (−1 = no DNA yet), then the blades in place, or the pose on a wrong site
      for (const { o, way: w } of pieces) { const a = between(w, stages, Math.min(film.z, 18)); o.position.copy(a.p).lerp(w[9]!.p, film.fire).lerp(w[10]!.p, film.wrong); o.quaternion.copy(a.q).slerp(w[9]!.q, film.fire).slerp(w[10]!.q, film.wrong); }
      const now = `${film.z} ${film.cut}`; if (now !== drawn) { here.draw(film.z, film.cut); settle(); drawn = now; }
    };
    play();

    /* ── what stands where in each step ── */
    interface Look { z: number; fire: number; cut: number; wrong: number; cas: Joint; on: Partial<Record<keyof typeof S, number>>; glass: Partial<Record<'rec' | 'nuc' | 'ruvc' | 'hnh', number>> }
    const HERE: Joint = { p: v(0, 0, 0), q: new Quaternion() }, HOVER: Joint = { p: v(1.5, 7.2, 4), q: pivot(0.1, 0.25, -0.1) }, ALONE: Joint = { p: v(1.5, 13, 6), q: pivot(0.1, 0.1, -0.1) }, clear = { rec: 1, nuc: 1, ruvc: 1, hnh: 1 };
    const near: Look['on'] = { rec: 1, nuc: 1, ruvc: 1, hnh: 1, dna: 1, at: 1, cg: 1, rna: 1, rat: 1, rcg: 1, bead: 1, farCas: 1 }, site: Look['on'] = { ...near, far: 1, farBead: 1 };
    const base: Look = { z: -1, fire: 0, cut: 0, wrong: 0, cas: HERE, on: site, glass: {} }, done = { z: 23, fire: 1, cut: 1 };
    const LOOKS: Look[] = [
      { ...base, cas: HOVER },
      { ...base, cas: ALONE, glass: { rec: 0.86, hnh: 0.86 } },
      { ...base, z: 0, on: { ...site, arg: 1, gg: 1, touch: 1 }, glass: { rec: 0.9, nuc: 1, ruvc: 0.9, hnh: 0.9 } },
      { ...base, z: 23, glass: clear, on: near },
      { ...base, ...done, glass: { rec: 1, nuc: 1, ruvc: 0.55, hnh: 0.55 }, on: { ...near, edge: 1 } },
      { ...base, ...done, on: { fix: 1, at3: 1, cg3: 1, ku: 1, mend: 1, far: 1, farBead: 1 } },
      { ...base, z: 23, wrong: 1, glass: clear, on: { rec: 1, nuc: 1, ruvc: 1, hnh: 1, miss: 1, at2: 1, cg2: 1, missRna: 1, farCas: 1 } },
      { ...base, ...done, on: { stem: 1, core: 1, spot: 1, red: 1, hbf: 1, bone: 1 } },
    ];
    /** some things appear only after others have arrived (ms) */
    const LATE: Partial<Record<keyof typeof S, number>> = { gg: 700, touch: 1500, edge: 900, mend: 2300, hbf: 700 };

    /* ── names and clickable parts ── */
    const letter = (L: readonly number[], i: number, d = 0) => v(L[i * 6 + d]! / 100, L[i * 6 + d + 1]! / 100, L[i * 6 + d + 2]! / 100), end = D.t.length - 1, held = (i: number) => letter(D.hold, i - 21), T = (i: number) => letter(D.t[end]!, i - 1), O = (i: number) => letter(D.n[end]!, i - 1), zero = v(0, 0, 0), kuAt = [0, 1].map((h) => halves[h]!.children.at(-1)!);
    const CAS = { on: cas, id: 'cas9', color: COLOR.nuc }, RNA = { on: cas, id: 'guide', color: COLOR.rna }, PAM = { id: 'pam', color: COLOR.glow };
    const TAGS: Tag[] = [
      { step: 0, text: 'Cas9', sub: '會剪 DNA 的蛋白', ...CAS, at: v(-2, 3, 2), go: [-0.3, -0.08] },
      { step: 0, text: '嚮導 RNA', sub: '帶路的', ...RNA, at: held(33), go: [-0.3, 0.02] },
      { step: 0, text: 'DNA', at: v(-9, 0, 0.6), go: [-0.02, 0.18], color: COLOR.ts },
      { step: 0, text: '核小體', sub: 'DNA 繞在蛋白上', on: beads[1]!, id: 'nucleosome', color: COLOR.h3, at: v(0, 0, 2), go: [0.04, 0.32] },
      { step: 1, text: '找位置的 20 個字', ...RNA, color: COLOR.seed, at: letter(D.loose, 14), go: [0.34, 0.02] },
      { step: 1, text: '抓住 Cas9 的部分', ...RNA, at: held(33), go: [-0.3, 0.02] },
      { step: 1, text: '剪的那半邊', ...CAS, at: v(-3, 3, 1.6), go: [-0.34, -0.1] },
      { step: 1, text: '辨識的那半邊', ...CAS, color: COLOR.rec, at: v(3.4, -1.4, 1.4), go: [0.3, 0.12] },
      { step: 2, text: '入口記號', sub: '兩個相連的 G', ...PAM, at: cast.point('gg', 'at'), go: [-0.1, 0.3] },
      { step: 2, text: 'Cas9 的兩個胺基酸', sub: '伸進去碰 G', on: cas, id: 'cas9', color: COLOR.hnh, at: cast.point('arg', 'at'), go: [-0.34, -0.22] },
      { step: 3, text: '逐字配對', sub: 'RNA 對 DNA', ...RNA, color: COLOR.seed, at: T(9), go: [0.34, 0.06] },
      { step: 3, text: '被推開的那股', at: O(8), go: [-0.32, -0.2], color: COLOR.nts },
      { step: 3, text: '入口記號', ...PAM, at: letter(D.other, 8, 3), go: [-0.3, 0.2] },
      { step: 3, text: 'Cas9', sub: '畫成透明', ...CAS, at: v(3.6, -2, 2), go: [0.28, 0.16] },
      { step: 4, text: 'HNH', sub: '剪和 RNA 配對的那股', on: hnh, id: 'blades', color: COLOR.hnh, at: cast.point('hnh-edge', 'at'), go: [0.36, 0.14] },
      { step: 4, text: 'RuvC', sub: '剪另一股', on: ruvc, id: 'blades', color: COLOR.nuc, at: cast.point('ruvc-edge', 'at'), go: [-0.34, -0.12] },
      { step: 4, text: '切口', sub: '離入口記號 3 個字', at: T(3), go: [-0.14, 0.3], color: COLOR.edge },
      { step: 5, text: 'Ku', sub: '套住斷掉的兩端', on: kuAt[0]!, id: 'ku', color: COLOR.ku70, at: zero, go: [-0.2, -0.32] },
      { step: 5, text: '這幾個字常會變', sub: '多了或少了', on: halves[0]!, at: letter(cast.info('a', 'ku'), 25), go: [-0.24, 0.3], tall: [-0.16, 0.32], color: COLOR.glow },
      { step: 5, text: 'DNA 連接酶', sub: '把兩端黏起來', on: mend, id: 'ligase', color: COLOR.lig, at: cast.point('mend', 'lig').add(v(1.2, -3, 1)), go: [0.24, 0.12], tall: [0.24, 0.14] },
      { step: 6, text: '第 8 個字', sub: '對不上', on: cas, id: 'off-target', color: COLOR.bad, at: letter(D.off.t, 7, 3), go: [0.32, 0.12] },
      { step: 6, text: '第 12 個字', sub: '對不上', on: cas, id: 'off-target', color: COLOR.bad, at: letter(D.off.t, 11, 3), go: [0.32, -0.04] },
      { step: 6, text: '第 20 個字', sub: '對不上', on: cas, id: 'off-target', color: COLOR.bad, at: letter(D.off.t, 19, 3), go: [0.24, -0.2] },
      { step: 6, text: 'Cas9 還是抓住了', ...CAS, at: v(-3, 2, 2), go: [-0.24, -0.2] },
      { step: 7, text: '造血幹細胞', sub: '從病人身上取出來剪', on: stem, id: 'stem', color: COLOR.stem, at: v(-3, 3, 2), go: [-0.02, -0.2] },
      { step: 7, text: 'BCL11A 的開關', sub: '剪在這裡', on: spot, id: 'bcl11a', color: COLOR.glow, at: zero, go: [0.1, 0.34] },
      { step: 7, text: '紅血球', on: body, at: v(5, 4, -3), go: [0, -0.22], color: COLOR.red },
      { step: 7, text: '胎兒型血紅素', sub: '重新做出來', on: hbf, id: 'hbf', color: COLOR.gamma, at: v(0, -1, 2), go: [0.16, 0.22] },
    ];
    const callouts = new Callouts(ctx, TAGS, {
      cas9: { on: cas, at: zero, parts: pieces.map(({ o }, i) => [o, [S.rec, S.rec, S.rec, S.hnh, S.ruvc, S.nuc][i]!] as const), color: COLOR.nuc, link: '看 CRISPR 主題頁 →' },
      guide: { on: cas, at: held(33), parts: [[here.guide, S.rna], [there.guide, S.missRna]], color: COLOR.rna },
      pam: { on: cas, at: cast.point('gg', 'at'), parts: [[gg, S.gg]], color: COLOR.glow },
      blades: { on: hnh, at: cast.point('hnh-edge', 'at'), parts: edges.map((o) => [o, S.edge] as const), color: COLOR.edge, link: '看換字的工具 →' },
      'off-target': { on: cas, at: letter(D.off.t, 11, 3), parts: [], color: COLOR.bad },
      ku: { on: kuAt[0]!, at: zero, parts: kuAt.map((o) => [o, S.ku] as const), color: COLOR.ku70 },
      ligase: { on: mend, at: cast.point('mend', 'lig'), parts: [[mend, S.mend]], color: COLOR.lig },
      nucleosome: { on: beads[1]!, at: zero, parts: beads.map((o) => [o, S.bead] as const), color: COLOR.h3 },
      stem: { on: stem, at: zero, parts: [[stem, S.stem]], color: COLOR.stem, link: '看藥物頁 →' },
      bcl11a: { on: spot, at: zero, parts: [[core, S.core], [spot, S.spot]], color: COLOR.glow, link: '看基因頁 →' },
      hbf: { on: hbf, at: zero, parts: [[hbf, S.hbf]], color: COLOR.gamma },
    });
    for (const s of [S.at, S.cg, S.at2, S.cg2, S.at3, S.cg3, S.hbf]) s.mark.x = 1;

    let step = ctx.step, first = true;
    return {
      update: () => { for (const { o } of pieces) if (o.children[1]) o.children[1].visible = ((o.children[0] as Mesh).material as Skin).glass > 0; return cast.frame(); },
      setStep: (i) => {
        const L = LOOKS[i]!, fog = clay.shared.uFog.value, f = fog.toArray(), to = fogOf(i, ctx.size.portrait), cut = first ? { duration: 0 } : {}, was = { ...film }, glass = { rec: S.rec.glass, nuc: S.nuc.glass, ruvc: S.ruvc.glass, hnh: S.hnh.glass };
        step = i; first = false; ctx.tween.cancelAll();
        ctx.tween.run((k) => { fog.set(mix(f[0]!, to[0]!, k), mix(f[1]!, to[1]!, k)); for (const n of ['rec', 'nuc', 'ruvc', 'hnh'] as const) S[n].glass = mix(glass[n], L.glass[n] ?? 0, k); }, { duration: 1100, ...cut });
        const slow = i === 3 && L.z > was.z; // the opening is shown letter by letter; on the way elsewhere it goes fast
        ctx.tween.run((k) => { film.z = mix(was.z, L.z, k); film.wrong = mix(was.wrong, L.wrong, k); play(); }, { duration: slow ? 4400 : 1000, delay: slow ? 300 : 0, ease: 'quadInOut', ...cut });
        ctx.tween.run((k) => { film.fire = mix(was.fire, L.fire, k); film.cut = mix(was.cut, L.cut, smooth(L.cut > was.cut ? k * 4 - 3 : k * 3)); play(); }, { duration: i === 4 ? 2600 : 900, delay: i === 4 ? 300 : 0, ...cut }); // the blade swings in, then both strands break
        cast.move(cas, L.cas.p, L.cas.q, cut.duration ?? 1500);
        for (const k of Object.keys(S) as (keyof typeof S)[]) cast.fade(S[k], L.on[k] ?? 0, L.on[k] ? LATE[k] : 0);
        if (i === 5) { close(0); ctx.tween.run(close, { duration: 2300, delay: 600, ...cut }); } // the two ends meet
        void ctx.setPose(pose(i, ctx.size.portrait), { duration: 1200, ...cut });
        callouts.show(i, cut.duration === 0 ? 0 : slow ? 4000 : i === 4 || i === 5 ? 2400 : 900);
      },
      onPalette: (p) => { clay.apply(p.theme); callouts.apply(p.theme); },
      home: () => pose(step, ctx.size.portrait),
    };
  },
});
