/**
 * aav-capsid — how the shell of AAV works as a delivery van. Real molecules (public/models/aav-capsid.glb, built by
 * scripts/illustrations/scenes/aav-capsid.mjs) at one scale: 1 unit = 1 nanometre. Outside the cell the membrane lies at y = 0, up = outside;
 * the inside of the cell (step 4) is a second place far below, INNER. A shell is 60 copies of one protein (kit/capsid.ts).
 * A step is described completely by SHOTS, LOOKS and TAGS, so any jump between steps lands in the same picture.
 */
import { CapsuleGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three';
import json from './meta.json';
import { defineScene, type CameraPose } from '../../core/types';
import { Callouts, type Tag } from '../../kit/callouts';
import { Capsid, facing, turnsOf } from '../../kit/capsid';
import { Cast, pivot, type V3 } from '../../kit/cast';
import { Clay, type Pair } from '../../kit/clay';
import { Heads, Membrane } from '../../kit/membrane';
import { grow, Strands } from '../../kit/strands';

/** [light theme, dark theme]; the same colours as the 2D drawing gene-delivery */
const COLOR = {
  cap: ['#1c9a7a', '#17906f'], capTop: ['#b4f0d6', '#93e2c8'], nine: ['#5f9a2e', '#5b9a35'], nineTop: ['#d3ec9c', '#b9dc84'], glow: ['#ffb81f', '#ffc93f'], tip: ['#f0567f', '#ff7d9f'],
  rec: ['#f59a3c', '#f0983c'], sugar: ['#4fb4de', '#57bfe8'], dna: ['#8763e0', '#9a78f0'], dna2: ['#5f6ce8', '#6f8cff'], itr: ['#ffb01a', '#ffc53d'], A: ['#56ad48', '#5fc050'], T: ['#ef6a5c', '#ff7566'], C: ['#3d86e6', '#4f98ff'], G: ['#f3c0d0', '#f0b6cc'],
  ab: ['#b152cf', '#b65fd4'], abLight: ['#e0b0ec', '#dba6ea'], over: ['#e2304f', '#ff5c70'], room: ['#1c9a7a', '#4fcfa9'],
  pore: ['#d9ccfb', '#a08ce0'], ring: ['#b39bf0', '#8468d0'], arch: ['#f7b3cb', '#c878a0'], wall: ['#c8b8f0', '#7a68c0'], bubble: ['#ffc4ae', '#dd9480'], core: ['#f7c9a6', '#b87f58'], host: ['#8f9ae6', '#5563b8'], rna: ['#ff9a3d', '#ff9f3f'], ribo: ['#bda8f2', '#9478e0'], riboLow: ['#e6dbfc', '#c5b4ee'], chain: ['#3fd8a6', '#4fe8b6'],
  head: ['#ffc2d4', '#d9799c'], inner: ['#f79fb9', '#a8557a'], tail: ['#fff0dc', '#8d6f6a'], low: ['#ffe3ea', '#2b0f22'], mid: ['#fdfaf7', '#0c0d1c'], high: ['#dcebf5', '#0d2233'],
  body: ['#b58cc4', '#b79ad0'], brain: ['#dba0c8', '#d995c6'], liver: ['#d8694e', '#e0705a'], cord: ['#ffb01a', '#ffc53d'], eye: ['#3d86e6', '#6fb0ff'],
} satisfies Record<string, Pair>;

type Shot = readonly [eye: V3, at: V3];
const FOV = 30, INNER = new Vector3(0, -900, 0);
/** camera for wide stages and for tall ones (phones, distances as they are); fog: where the picture starts to dissolve and where it is gone, in camera distances */
const SHOTS: readonly { wide: Shot; tall: Shot; fog: readonly [number, number] }[] = [
  { wide: [[-18, 40, 122], [3, 18, 0]], tall: [[-16, 40, 134], [-2, 18, 0]], fog: [1.02, 1.9] },
  { wide: [[0, 60, 72], [-2, 54, 6]], tall: [[1, 60, 93], [-0.5, 54, 6]], fog: [1.2, 2.4] },
  { wide: [[-12, 58, 62], [-9, 54, 6]], tall: [[-10, 58, 72], [-9, 54, 6]], fog: [1.2, 2.4] },
  { wide: [[-2, 30, 112], [4, 20, 0]], tall: [[-3, 32, 143], [5, 21, 0]], fog: [1.05, 2] },
  { wide: [[10, -820, 424], [2, -890, 0]], tall: [[4, -800, 446], [0, -890, 0]], fog: [1.08, 1.7] },
  { wide: [[4, 10, 119], [4, 0.5, 0]], tall: [[0, 14, 160], [0, 4, 0]], fog: [1.3, 2.6] },
  { wide: [[-6, 48, 132], [1, 39, 0]], tall: [[-6, 48, 138], [0, 40, 0]], fog: [1.05, 2] },
  { wide: [[-10, 6, 58], [0, 2, 0]], tall: [[-9, 5, 58], [0, 2, 0]], fog: [1.4, 3] },
];
const shot = (i: number, tall: boolean): Shot => SHOTS[i]![tall ? 'tall' : 'wide'];
const pose = (i: number, tall: boolean): CameraPose => ({ position: shot(i, tall)[0], target: shot(i, tall)[1], fov: FOV });
const far = (i: number, tall: boolean): number => { const [p, t] = shot(i, tall); return Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z), one = v(1, 1, 1), UP = v(0, 1, 0), mix = (a: number, b: number, k: number) => a + (b - a) * k, smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const to = (p: Vector3, q = new Quaternion(), s = 1) => new Matrix4().compose(p, q, v(s, s, s));

/** a threefold spike looks at the reader · a fivefold corner looks down at the cell */
const FRONT = facing([0.16, -0.5, 0.88], [0, 0.93, 0.36]), DOWN = facing([0, -0.357, 0.934], [0, 0.851, 0.526]);
const AXIS = v(0, -0.357, 0.934), HOME = v(-9, 29, 6), HIGH = v(-9, 54, 6), LANDED = v(-13, 26, -1);
/** the sixty places where AAVR can hold the shell: these four look down at the membrane */
const LEGS = [52, 20, 43, 16] as const;
const CROWD: readonly [x: number, z: number][] = [[22, 4], [36, -8], [14, -16], [50, 3], [-42, -4], [-52, -20], [-30, -30], [2, -34], [30, -32], [62, -22], [-68, -8]];
/** feet of the sugar chains, and where on the shell they catch hold (seen from its middle) */
const SUGARS: readonly [x: number, z: number, catches?: V3][] = [[-15, 13, [-1.5, -11.2, 8.4]], [-1, 9, [8.6, -9, 7]], [12, 3], [30, 7], [44, -14], [-38, 6], [-58, -8], [-14, -26], [20, -28], [70, -4]];
const ADRIFT: readonly [x: number, y: number, z: number, a: number, b: number][] = [[31, 40, -26, 0.4, 2], [-50, 50, -44, 2, 1], [58, 62, -62, 1.2, 4], [6, 66, -70, 2.6, 0.5], [-78, 34, -52, 0.2, 3]];

export default defineScene({
  json,
  meta: {
    camera: { ...pose(0, false), near: 1, far: 1600, minDistance: 8, maxDistance: 1000, minPolar: 0.15, maxPolar: 2.8, portrait: { target: SHOTS[0]!.tall[1] } },
    controls: 'orbit',
    loop: 'demand',
    budget: { calls: 60, tris: 220_000 },
  },

  async create(ctx) {
    const clay = new Clay(COLOR), cast = await Cast.load(ctx, '/models/aav-capsid.glb', clay), low = ctx.quality === 'low', high = ctx.quality === 'high', turns = turnsOf(cast.info<number[]>('turns')), rnd = ctx.rng;
    const off = { opacity: 0 }, shell = { color: COLOR.cap, tint: COLOR.capTop, spot: COLOR.glow }, nine = { color: COLOR.nine, tint: COLOR.nineTop, spot: COLOR.glow }, at = { color: COLOR.A, tint: COLOR.T, spot: COLOR.glow }, cg = { color: COLOR.C, tint: COLOR.G, spot: COLOR.glow };
    const S = {
      cap: clay.skin({ ...shell, spot: COLOR.tip }), piece: clay.skin({ color: COLOR.itr, tint: COLOR.glow, ...off }), nine: clay.skin({ ...nine, ...off }), drift: clay.skin(shell), rule: clay.skin({ color: COLOR.dna2 }),
      rec: clay.skin({ color: COLOR.rec }), sugar: clay.skin({ color: COLOR.sugar }), ab: clay.skin({ color: COLOR.ab, tint: COLOR.abLight, ...off }), stray: clay.skin({ color: COLOR.ab, tint: COLOR.abLight }),
      dna: clay.skin({ color: COLOR.dna, tint: COLOR.dna2, ...off }), at: clay.skin({ ...at, ...off }), cg: clay.skin({ ...cg, ...off }), itr: clay.skin({ color: COLOR.itr, ...off }),
      rope: clay.skin({ color: COLOR.dna, tint: COLOR.dna2, ...off }), over: clay.skin({ color: COLOR.over, ...off }), rat: clay.skin({ ...at, ...off }), rcg: clay.skin({ ...cg, ...off }), room: clay.skin({ color: COLOR.room, ...off }),
      pore: clay.skin({ color: COLOR.pore, tint: COLOR.ring, spot: COLOR.arch, ...off }), inCap: clay.skin({ ...shell, ...off }), half: clay.skin({ ...shell, ...off }), core: clay.skin({ color: COLOR.core, tint: COLOR.host, ...off }), link: clay.skin({ color: COLOR.host, ...off }), ring: clay.skin({ color: COLOR.dna, tint: COLOR.dna2, ...off }), rAt: clay.skin({ ...at, ...off }), rCg: clay.skin({ ...cg, ...off }),
      rna: clay.skin({ color: COLOR.rna, ...off }), ribo: clay.skin({ color: COLOR.ribo, tint: COLOR.riboLow, ...off }), chain: clay.skin({ color: COLOR.chain, ...off }),
      body: clay.skin({ color: COLOR.body, ...off }), brain: clay.skin({ color: COLOR.brain, ...off }), spot: clay.skin({ color: COLOR.itr, ...off }), cord: clay.skin({ color: COLOR.cord, ...off }), eye: clay.skin({ color: COLOR.eye, ...off }), liver: clay.skin({ color: COLOR.liver, ...off }), sign2: clay.skin({ ...shell, ...off }), sign9: clay.skin({ ...nine, ...off }),
    };
    S.body.glass = S.room.glass = 1; S.brain.glass = 0.72; S.pore.mark.x = 1; for (const s of [S.ab, S.sugar, S.rec, S.inCap, S.half, S.rule]) s.stay = 1;
    const inside = <O extends Object3D>(o: O, x = 0, y = 0, z = 0, q?: Quaternion): O => { o.position.set(x, y, z).add(INNER); if (q) o.quaternion.copy(q); return o; };

    /* ── the shell, its DNA and the one protein that is taken out ── */
    const seen = v(0.05, 0.08, 1).applyQuaternion(FRONT.clone().invert()), out = v(0.86, 0.2, 0.48).applyQuaternion(FRONT.clone().invert()), mid = cast.point('vp2', 'at'), pick = turns.map((q, i) => [mid.clone().normalize().applyQuaternion(q).dot(out), i] as const).sort((a, b) => b[0] - a[0])[0]![1];
    const cap = new Capsid(ctx, cast, S.cap, low ? 'vp2-lo' : 'vp2', turns, { front: [seen.x, seen.y, seen.z], wide: 0.3, pick }), hero = cap.group;
    cap.marked = new Set(cap.dirs.map((d, i) => [d.dot(AXIS), i] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]));
    const cap9 = new Capsid(ctx, cast, S.nine, low ? 'vp9-lo' : 'vp9', turns); cap9.group.position.set(27, 33, -3); cap9.group.quaternion.copy(FRONT); S.nine.mark.x = 1;
    const piece = cast.actor(S.piece, [low ? 'vp2' : 'vp2-hi'], false); hero.add(piece); piece.quaternion.copy(turns[pick]!); const pull = cap.dirs[pick]!;
    clay.shadow(hero, [[0, 0, 0, 11.4]], S.cap, S.piece, S.ab, S.dna, S.at, S.cg, S.itr); clay.shadow(cap9.group, [[0, 0, 0, 11.4]], S.nine);
    const inner = new Group(), folds = new Group(); ctx.scene.add(inner, folds);
    {
      const P = cast.info<number[]>('dna', 'pkd').map((x) => x / 20), n = P.length / 3, seq = Array.from({ length: n }, () => 'ACGT'[rnd.int(4)]).join(''), X = new Float32Array(n * 6), p = v(0, 0, 0), t = v(0, 0, 0), side = v(0, 0, 0);
      for (let i = 0; i < n; i++) { p.fromArray(P, i * 3); t.fromArray(P, Math.min(n - 1, i + 1) * 3).sub(side.fromArray(P, Math.max(0, i - 1) * 3)).normalize(); side.copy(p).normalize().cross(t).normalize().applyAxisAngle(t, 0.5 * Math.sin(i * 0.7) + (i % 2 ? 0.25 : -0.25)); X.set([p.x, p.y, p.z, p.x + side.x * 1.25, p.y + side.y * 1.25, p.z + side.z * 1.25], i * 6); }
      const s = new Strands(clay, [{ seq }], { line: S.dna, at: S.at, cg: S.cg }, { seg: low ? 5 : 7, sub: low ? 1 : 2, rim: 4, r: 0.4, wide: 0.3 }); s.set(0, X); for (const [m, k] of s.meshes) inner.add(cast.add(m, k));
      for (const [i, w] of [[0, v(-0.55, 0.62, 0.56)], [n - 1, v(0.62, -0.5, 0.6)]] as const) { const o = cast.actor(S.itr, ['itr'], false); o.position.fromArray(P, i * 3); o.quaternion.setFromUnitVectors(UP, w.normalize()); o.scale.setScalar(0.92); folds.add(o); }
    }

    /* ── the membrane, cut open towards the reader, with what stands on it ── */
    const wave = (x: number, z: number) => 0.9 * Math.sin(x * 0.075 + 1) * Math.cos(z * 0.06 - 1) - 0.0016 * Math.max(0, Math.hypot(x, z) - 30) ** 2;
    // AAVR: five similar domains in a row, each about 5 nm. The fourth from the membrane holds the shell; its foot stands where the chain just reaches
    const SITE = cast.point('pkd', 'at'), HOLD = new Quaternion(...cast.info<[number, number, number, number]>('turn', 'pkd')), REACH = 4.7;
    type Leg = { rest: Vector3[]; held?: Vector3[]; q?: Quaternion };
    const held = LEGS.map((n) => {
      const turn = DOWN.clone().multiply(turns[n]!), c = SITE.clone().applyQuaternion(turn), away = c.clone().normalize(), q = turn.multiply(HOLD), y = UP.clone().applyQuaternion(q); c.add(LANDED); const foot = c.clone().addScaledVector(y, -REACH / 2), tip = c.clone().addScaledVector(y, REACH / 2), side = Math.sqrt(Math.max(1, (3 * REACH) ** 2 - foot.y ** 2)), flat = Math.hypot(away.x, away.z);
      return { q, foot, tip, end: tip.clone().addScaledVector(y.clone().multiplyScalar(0.55).addScaledVector(away, 0.85).normalize(), REACH), x: foot.x + (away.x / flat) * side, z: foot.z + (away.z / flat) * side };
    });
    const feet = [...held.map((h) => [h.x, h.z] as const), ...CROWD], sheet = new Membrane(clay, {
      size: low ? [72, 48] : [92, 74], gap: low ? 2.3 : high ? 1.2 : 1.35, thick: 4.2, lining: low ? 6 : 14, height: wave, down: -1, front: (x) => 17 + 1.4 * Math.sin(x * 0.11), heads: COLOR.head, inner: COLOR.inner, tails: COLOR.tail, seed: 5, taken: (x, z) => feet.some(([a, b]) => Math.hypot(x - a, z - b) < 1.3),
      shade: (x, z) => feet.reduce((k, [a, b]) => k * (1 - 0.5 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 9)), 1),
    }); ctx.scene.add(sheet.group);

    const legs: Leg[] = feet.map(([x, z], i) => {
      const lean = v(rnd.range(-1, 1), 0, rnd.range(-1, 1)).multiplyScalar(0.5), base = v(x, wave(x, z) - 0.6, z), rest = [0, 1, 2, 3, 4, 5].map((n) => base.clone().add(v(lean.x * n * n * 0.35 + 0.5 * Math.sin(n * 1.9 + i), REACH * n * 0.96, lean.z * n * n * 0.35 + 0.5 * Math.cos(n * 1.7 + i)))), h = held[i];
      if (!h) return { rest }; const bow = v(0.9 * Math.cos(i * 2), 0, 0.9), at3 = (t: number) => base.clone().lerp(h.foot, t).add(bow);
      return { rest, held: [base, at3(0.34), at3(0.67), h.foot, h.tip, h.end], q: h.q };
    });
    const near = legs.slice(0, LEGS.length), idle = low ? legs.slice(LEGS.length, LEGS.length + 5) : legs.slice(LEGS.length), blank = (n: number) => Array.from({ length: n }, () => new Matrix4()), arms = cast.copies(S.rec, low ? 'pkd-lo' : 'pkd', blank(near.length * 5)), rests = cast.copies(S.rec, 'pkd-lo', blank(idle.length * 5));
    const size = [arms, rests].map((m) => { const M = new Matrix4(); m.getMatrixAt(0, M); return M; });
    const stand = (L: readonly Leg[], m: InstancedMesh, own: Matrix4, k: number) => { const a = v(0, 0, 0), b = v(0, 0, 0), M = new Matrix4(); L.forEach((l, i) => { for (let n = 0; n < 5; n++) { const J = (j: number, o: Vector3) => (l.held ? o.lerpVectors(l.rest[j]!, l.held[j]!, k) : o.copy(l.rest[j]!)); J(n, a); J(n + 1, b); const d = b.clone().sub(a), q = new Quaternion().setFromUnitVectors(UP, d.normalize()).multiply(pivot(0, n * 2.1 + i, 0)); if (n === 3 && l.q) q.slerp(l.q, k); m.setMatrixAt(i * 5 + n, M.compose(a.add(b).multiplyScalar(0.5), q, one).multiply(own)); } }); m.instanceMatrix.needsUpdate = true; };
    // heparan sulfate: long chains of sugars, two at a time
    const N = low ? 22 : 36, UNIT = low ? 1.45 : 0.89, chains = SUGARS.slice(0, low ? 5 : high ? 10 : 7), sweet = cast.copies(S.sugar, 'sugar', blank(chains.length * N)), own = new Matrix4(); sweet.getMatrixAt(0, own); if (low) own.premultiply(new Matrix4().makeScale(1.6, 1.6, 1.6));
    const links: Vector3[][] = [];
    const sway = (k: number) => {
      const M = new Matrix4(); chains.forEach(([x, z, c], i) => {
        const L = N * UNIT * 0.8, rest = (t: number, o: Vector3) => o.set(x + 3.4 * t * Math.sin(t * 5 + i * 2.1) + 2 * t * Math.cos(i), wave(x, z) + L * t, z + 3 * t * Math.cos(t * 4.4 + i * 1.3)), P: Vector3[] = [], miss = c ? v(...c).add(LANDED).sub(rest(0.62, v(0, 0, 0))).multiplyScalar(k) : v(0, 0, 0);
        for (let n = 0; n <= N; n++) { const t = n / N; P.push(rest(t, v(0, 0, 0)).addScaledVector(miss, smooth(t / 0.62))); } if (links.length < 2 * chains.length) links.push(P);
        for (let n = 0; n < N; n++) sweet.setMatrixAt(i * N + n, M.compose(P[n]!.clone().lerp(P[n + 1]!, 0.5), new Quaternion().setFromUnitVectors(UP, P[n + 1]!.clone().sub(P[n]!).normalize()).multiply(pivot(0, n * 2.9, 0)), one).multiply(own));
      }); sweet.instanceMatrix.needsUpdate = true;
    };
    cast.copies(S.drift, 'cap2-lo', ADRIFT.slice(0, low ? 2 : high ? 5 : 4).map(([x, y, z, a, b]) => to(v(x, y, z), pivot(a, b, 0.4))));
    cast.copies(S.stray, 'igg-lo', ([[34, 66, -22, 1, 2], [-34, 34, -30, 2, 0.4], [52, 36, -34, 0.3, 4], [-62, 60, -30, 3, 1]] as const).slice(0, low ? 2 : 4).map(([x, y, z, a, b]) => to(v(x, y, z), pivot(a, b, a))));
    { const g = clay.plain(new CylinderGeometry(0.2, 0.2, 1, 8)), m = ctx.track(new InstancedMesh(g, S.rule, 3)), y = HOME.y - 15.2; m.setMatrixAt(0, new Matrix4().compose(v(HOME.x, y, HOME.z), pivot(0, 0, Math.PI / 2), v(1, 25, 1))); for (const i of [1, 2]) m.setMatrixAt(i, new Matrix4().compose(v(HOME.x + (i * 2 - 3) * 12.5, y, HOME.z), new Quaternion(), v(1, 2.4, 1))); m.frustumCulled = false; cast.add(m, S.rule); }

    /* ── antibodies on the shell ── */
    const IGG = cast.point('igg', 'at'), sites = cast.info<number[]>('sites', 'igg').map((s) => [IGG.clone().applyQuaternion(turns[s]!).applyQuaternion(FRONT).normalize().dot(v(0.05, 0.2, 1)), s] as const).sort((a, b) => b[0] - a[0]).slice(0, low ? 10 : 18).map((x) => x[1]), abs = cast.copies(S.ab, low ? 'igg-lo' : 'igg', blank(sites.length)), abOwn = new Matrix4(); abs.getMatrixAt(0, abOwn); hero.add(abs);
    const swarm = (k: number) => { const M = new Matrix4(); sites.forEach((s, i) => { const x = smooth(k * 1.6 - (0.6 * i) / sites.length), q = turns[s]!, p = IGG.clone().applyQuaternion(q); abs.setMatrixAt(i, M.compose(p.multiplyScalar(1 + (1 - x) * 1.7), q.clone().multiply(pivot(0, 0, (1 - x) * 1.4)), one).multiply(abOwn)); }); abs.instanceMatrix.needsUpdate = true; };

    /* ── inside the cell (step 4) ── */
    let gate!: InstancedMesh, rib!: Group; const nuclear: Heads[] = [], W = ctx.size.portrait ? 1 : 1.5; // wide pictures have more room between the stations
    {
      const eighth = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => pivot(0, (i * Math.PI) / 4, 0)), centre = cast.point('pore', 'at'), rows = eighth.map((q) => [centre.clone().applyQuaternion(q).z, q] as const).sort((a, b) => a[0] - b[0]), SIDE = v(150 * W, 0, -110);
      gate = cast.copies(S.pore, low ? 'pore-lo' : 'pore', rows.slice(0, 5).map(([, q]) => to(INNER.clone(), q))); if (!low) cast.copies(S.pore, 'pore-lo', eighth.map((q) => to(INNER.clone().add(SIDE), q)));
      const balls: number[] = [], ups: number[] = [], gap = low ? 5.4 : 3.5, r = gap * 0.56, front = (x: number) => 3 + 2 * Math.sin(x * 0.05), put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, B = balls, U = ups, R = r) => { B.push(x + INNER.x, y + INNER.y, z + INNER.z, R * rnd.range(0.88, 1.12)); U.push(nx, ny, nz); };
      let row = 0; for (let z = -140; z < 6; z += gap * 0.866, row++) for (let x = -170 * W + (row % 2 ? gap / 2 : 0); x < 170 * W; x += gap) { const X = x + rnd.range(-0.2, 0.2) * gap, Z = z + rnd.range(-0.2, 0.2) * gap; if (Z > front(X) || Math.hypot(X, Z) < 64 || Math.hypot(X - SIDE.x, Z - SIDE.z) < 64) continue; for (const s of [1, -1]) { put(X, s * 15, Z, 0, s, 0); if (Z > front(X) - 12) put(X, s * 11, Z, 0, -s, 0); } }
      for (const [cx, cz] of [[0, 0], [SIDE.x, SIDE.z]] as const) for (let a = -7; a <= 7; a++) { const h = (a / 7) * Math.PI * 0.5, R = 64 - 15 * Math.cos(h), y = 15 * Math.sin(h), n = Math.round((2 * Math.PI * R) / gap); for (let i = 0; i < n; i++) { const t = ((i + (a & 1) / 2) / n) * 2 * Math.PI, X = cx + R * Math.cos(t), Z = cz + R * Math.sin(t); if (Z < front(X)) put(X, y, Z, -Math.cos(t) * Math.cos(h), Math.sin(h), -Math.sin(t) * Math.cos(h)); } }
      nuclear.push(new Heads(clay, balls, ups, COLOR.wall));
      const V = v(-66 * W, 80, -8), hole = v(0.5, -0.3, 0.81).normalize(), B2: number[] = [], U2: number[] = []; for (const [R, s] of [[33, 1], [29.4, -1]] as const) { const n = Math.round((4 * Math.PI * R * R) / ((gap * 0.86) ** 2 * 0.866)); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.399963, d = v(q * Math.cos(a), y, q * Math.sin(a)); if (d.dot(hole) < 0.5 + 0.06 * Math.sin(a * 3)) put(V.x + d.x * R, V.y + d.y * R, V.z + d.z * R, d.x * s, d.y * s, d.z * s, B2, U2, r * 0.86); } }
      nuclear.push(new Heads(clay, B2, U2, COLOR.bubble)); for (const h of nuclear) ctx.scene.add(h.mesh);
      ([['nuc', 0, -88, -52], ['nuc-lo', 1, -70, -100], ['nuc-lo', 2, -104, -112]] as const).slice(0, low ? 1 : 3).forEach(([part, j, y, z]) => {
        const A = low ? 12 : 21, path = Array.from({ length: A }, (_, i) => { const t = i / (A - 1); return v(mix(-150, 150, t) * W, y - 9 * Math.sin(t * 9 + j * 2) + (i % 2 ? 7 : -7), z - 16 * Math.sin(t * 7 + 1 + j)); });
        cast.copies(S.core, low ? 'nuc-lo' : part, path.map((p, i) => to(p.clone().add(INNER), pivot(i * 1.3 + j, i * 2.2, i), 1.15)));
        const link = new Strands(clay, [{ seq: '.'.repeat(A) }], { line: S.link, at: S.link, cg: S.link }, { seg: 5, sub: 4, r: 1.1 }); link.set(0, path.flatMap((p) => [p.x, p.y, p.z, p.x, p.y + 1, p.z])); for (const [m, k] of link.meshes) inside(cast.add(m, k));
      });
    }
    const TRAIL = [v(-67 * W, 81, 0), v(-24 * W, 56, 14), v(0, 6, -2)], riders = cast.copies(S.inCap, 'cap2-lo', blank(3)), riderOwn = new Matrix4(); riders.getMatrixAt(0, riderOwn);
    const ride = (k: number) => { TRAIL.forEach((p, i) => riders.setMatrixAt(i, to((i ? TRAIL[i - 1]!.clone().lerp(p, k) : p.clone()).add(INNER), pivot(0.4 + i, 0.3 * i + k, i)).multiply(riderOwn))); riders.instanceMatrix.needsUpdate = true; };
    const half = new Capsid(ctx, cast, S.half, 'vp2-lo', turns, { front: [seen.x, seen.y, seen.z], wide: 0.1 }); inside(half.group, 14 * W, -64, 12, pivot(0.05, 0.55, -0.3).multiply(FRONT)); half.open = 1;
    const coil = inside(new Group(), 74 * W - 5, -62, 22); ctx.scene.add(coil);
    { // the freed DNA as a closed ring; thicker and far shorter than the real one
      const n = low ? 84 : 168, X = [0, 0].map(() => new Float32Array((n + 1) * 6)), seq = Array.from({ length: n + 1 }, (_, i) => 'ACGT'[(i * i * 7 + i) % 4]).join(''), R = 9.6, c = v(0, 0, 0), e = v(0, 0, 0), f = v(0, 0, 0);
      for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI, h = (i / n) * 2 * Math.PI * (low ? 8 : 16), w = 1 + 0.08 * Math.sin(3 * a); c.set(Math.cos(a) * R * w, Math.sin(a) * R * 0.86 * w, 1.2 * Math.sin(2 * a)); e.set(Math.cos(a), Math.sin(a), 0); f.set(0, 0, 1); for (const [k, o] of [[0, 0], [1, 2.6]] as const) { const p = c.clone().addScaledVector(e, 0.93 * Math.cos(h + o)).addScaledVector(f, 0.93 * Math.sin(h + o)), t = c.clone().lerp(p, 0.12); X[k]!.set([p.x, p.y, p.z, t.x, t.y, t.z], i * 6); } }
      const s = new Strands(clay, [{ seq, hot: (i) => i > n - 14 }, { seq, tint: 1, hot: (i) => i > n - 14 }], { line: S.ring, at: S.rAt, cg: S.rCg }, { seg: 5, sub: 1, rim: 4, r: 0.24, plain: true }); X.forEach((P, k) => s.set(k, P)); for (const [m, k] of s.meshes) coil.add(cast.add(m, k)); coil.scale.setScalar(2.7); coil.rotation.set(-0.5, 0.35, 0.1);
      // the single strand on its way out of the opened shell
      const a = 14 * W, b = 74 * W - 26, L: number[] = [], m = low ? 24 : 46; for (let i = 0; i < m; i++) { const t = i / (m - 1), x = mix(a + 2, b, t), y = -64 + 7 * Math.sin(t * 7) * (1 - 0.6 * t) + 5 * Math.cos(t * 17) * (1 - t) ** 2, z = 14 + 8 * t + 6 * Math.sin(t * 11) * (1 - t); L.push(x, y, z, x + 1.2 * Math.sin(i * 0.9), y + 2.4 * (i % 2 ? 1 : -1), z + 1.6); }
      const one = new Strands(clay, [{ seq: seq.slice(0, m) }], { line: S.ring, at: S.rAt, cg: S.rCg }, { seg: 5, sub: 2, rim: 4, r: 0.75, wide: 0.6 }); one.set(0, L); for (const [q, k] of one.meshes) inside(cast.add(q, k));
    }
    const made: number[] = []; // the protein that comes out, point by point
    { // messenger RNA leaves through the next pore and is read by a ribosome
      rib = inside(cast.actor(S.ribo, ['ribo'], false), 72 * W, 78, 0, pivot(0.1, -0.35, 0.08)); const rna = cast.info<V3[]>('rna', 'ribo').map((p) => v(...p).applyQuaternion(rib.quaternion).add(v(72 * W, 78, 0))), A = rna[0]!, B = rna.at(-1)!, key = [v(150 * W, -30, -108), v(148 * W, 20, -106), v(136 * W, 54, -80), v(112 * W, 72, -34), B.clone().add(v(12, 1, 0)), B, A, A.clone().add(v(-12, -2, 2)), v(72 * W - 26, 64, 12), v(72 * W - 31, 74, 14)], P: number[] = [], n = low ? 40 : 84;
      const line = (t: number, o: Vector3) => { const s = Math.min(key.length - 2, Math.floor(t)), x = t - s, g = (j: number) => key[Math.max(0, Math.min(key.length - 1, j))]!; return o.set(0, 0, 0).addScaledVector(g(s - 1), 0.5 * (-x + 2 * x * x - x ** 3)).addScaledVector(g(s), 0.5 * (2 - 5 * x * x + 3 * x ** 3)).addScaledVector(g(s + 1), 0.5 * (x + 4 * x * x - 3 * x ** 3)).addScaledVector(g(s + 2), 0.5 * (x ** 3 - x * x)); };
      for (let i = 0; i < n; i++) { const p = line((i / (n - 1)) * (key.length - 1), v(0, 0, 0)); P.push(p.x, p.y, p.z, p.x + 1.8 * Math.sin(i * 0.8), p.y + 2.6, p.z + 1.8 * Math.cos(i * 0.8)); }
      const s = new Strands(clay, [{ seq: 'a'.repeat(n) }], { line: S.rna, at: S.rna, cg: S.rna }, { seg: 6, sub: 2, rim: 4, r: 0.8, wide: 0.5, plain: true }); s.set(0, P); for (const [m, k] of s.meshes) inside(cast.add(m, k));
      const Q = made, q = v(72 * W + 3, 91, 4), d = v(0.4, 1, 0.5); for (let i = 0; i < 26; i++) { Q.push(q.x, q.y, q.z, q.x, q.y, q.z + 1); d.add(v(rnd.range(-1, 1), rnd.range(-0.9, 0.7), rnd.range(-0.7, 0.9))).normalize(); q.addScaledVector(d, 2.3); if (q.y > 116) d.y = -0.6; } const c = new Strands(clay, [{ seq: '.'.repeat(26) }], { line: S.chain, at: S.chain, cg: S.chain }, { seg: 6, sub: 3, r: 1.15 }); c.set(0, Q); for (const [m, k] of c.meshes) inside(cast.add(m, k));
    }

    /* ── three pieces of DNA next to what fits into a shell; 1 kb = 6.4 units, so one drawn pair of letters stands for about 53 ── */
    const KB = 6.4, ropes = new Group(), FAT = 1.55; ctx.scene.add(ropes); ropes.scale.set(1, FAT, FAT); // drawn thicker than it is, so that phones show it too
    const rope = (y: number, from: number, kb: number, line: typeof S.rope) => {
      const g = new Group(); ropes.add(g); const n = Math.round((kb * KB) / 0.338), P: number[][] = [[], []]; grow({ p: v(from * KB, y, 0), q: new Quaternion() }, 0, n, 1, (_, k, p, t) => { P[k]!.push(p.x, p.y, p.z, t.x, t.y, t.z); });
      const seq = Array.from({ length: n }, () => 'ACGT'[rnd.int(4)]).join(''), s = new Strands(clay, [{ seq }, { seq: [...seq].map((c) => 'TGCA'['ACGT'.indexOf(c)]).join(''), tint: 1 }], { line, at: S.rat, cg: S.rcg }, { seg: low ? 4 : 6, sub: low ? 1 : 2, rim: 4, r: 0.24, plain: low }); P.forEach((p, k) => s.set(k, p)); for (const [m, k] of s.meshes) g.add(cast.add(m, k)); return g;
    };
    const ROW = [17 / FAT, 0, -17 / FAT] as const; const smn = rope(ROW[0], 0, 0.9, S.rope); rope(ROW[1], 0, 4.7, S.rope); const over = rope(ROW[1], 4.7, 6.5, S.over); rope(ROW[2], 0, 4, S.rope);
    { const g = clay.plain(new CapsuleGeometry(1.9, 4.7 * KB - 1.6, 6, 20)); for (const y of ROW) { const m = new Mesh(g, S.room); m.position.set((4.7 * KB) / 2, y, 0); m.rotation.z = Math.PI / 2; ropes.add(cast.add(m, S.room)); } }

    /* ── the body, for the last step ── */
    const body = new Group(); body.position.set(0, -1.6, 0); ctx.scene.add(body); const organs = {} as Record<'spot' | 'cord' | 'eye' | 'liver' | 'brain' | 'body', Group>; for (const [k, n] of [['spot', 'putamen'], ['cord', 'cord'], ['eye', 'eyes'], ['liver', 'liver'], ['brain', 'brain'], ['body', 'body']] as const) { const o = organs[k] = cast.actor(S[k], [n]); if (k === 'brain') o.children.forEach((m, i) => { m.renderOrder = 0.6 - 0.1 * i; }); body.add(o); } // the brain is drawn before the skin of the body closes over it
    // a large shell next to the body and a few small ones on their way: AAV2 to the brain, AAV9 through the blood to the spinal cord
    const trail = (a: Vector3, b: Vector3, via: Vector3) => [to(a, FRONT, 0.3), ...[0.32, 0.5, 0.66, 0.8, 0.93].map((t, i) => to(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(via, 2 * t * (1 - t)).addScaledVector(b, t * t), pivot(i, i * 2, 0), 0.055 - 0.006 * i))];
    body.add(cast.copies(S.sign2, 'cap2-lo', trail(v(-12.8, 10.6, 3), v(-0.9, 11.9, 1), v(-6, 13.5, 3))), cast.copies(S.sign9, 'cap9-lo', trail(v(12.8, 6.4, 3), v(0.4, 1.5, 0), v(6, 3, 5)))); S.sign2.stay = S.sign9.stay = 1;

    /* ── state that moves ── */
    const st = { open: 0, pull: 0, tone: 0, tips: 0, grab: 0, swarm: 0, grow: 1, room: 2.4, deep: 0 }; type State = typeof st; const drawn: Partial<State> = {};
    const draw = () => {
      cap.open = st.open; cap.tone = st.tone; S.cap.mark.x = st.tips; cap.hole = st.pull > 0 ? 1 : 0; piece.position.copy(pull).multiplyScalar(st.pull * 13); sheet.grow = st.grow; clay.room = st.room; for (const h of nuclear) h.grow = st.deep;
      if (drawn.grab !== st.grab) { stand(near, arms, size[0]!, st.grab); sway(st.grab); } if (drawn.swarm !== st.swarm) swarm(st.swarm); if (drawn.deep !== st.deep) ride(st.deep); Object.assign(drawn, st);
    };
    stand(idle, rests, size[1]!, 0); st.grab = 1; draw(); st.grab = 0; draw(); // both poses once, for the names below
    const link = (i: number, bound: boolean, t: number) => links[i + (bound ? 0 : chains.length)]![Math.round(t * N)]!;

    /* ── what stands where in each step ── */
    interface Look extends State { p: Vector3; tall?: Vector3; q: Quaternion; on: Partial<Record<keyof typeof S, number>> }
    const scenery: Look['on'] = { drift: 1, rec: 1, sugar: 1, stray: 1 }, load: Look['on'] = { cap: 1, dna: 1, at: 1, cg: 1, itr: 1 };
    const base: Look = { open: 0, pull: 0, tone: 0, tips: 0, grab: 0, swarm: 0, grow: 1, room: 2.4, deep: 0, p: HOME, q: FRONT, on: { ...scenery, cap: 1 } };
    const LOOKS: Look[] = [
      { ...base, on: { ...base.on, rule: 1 } },
      { ...base, p: HIGH, tone: 1.3, tips: 1, pull: 1, on: { ...base.on, piece: 1 } },
      { ...base, p: HIGH, open: 1, grow: 0, on: { drift: 1, stray: 1, ...load } },
      { ...base, grab: 1, p: LANDED, q: DOWN, on: { ...base.on, nine: 1, drift: 0 } },
      { ...base, deep: 1, room: 16, grow: 0, on: { pore: 1, inCap: 1, half: 1, core: 1, link: 1, ring: 1, rAt: 1, rCg: 1, rna: 1, ribo: 1, chain: 1 } },
      { ...base, open: 1, grow: 0, p: v(-36, 0, 0), tall: v(-20, 30, 0), on: { ...load, rope: 1, over: 1, rat: 1, rcg: 1, room: 1 } },
      { ...base, swarm: 1, p: v(0, 44, 4), on: { ...base.on, ab: 1 } },
      { ...base, grow: 0, on: { body: 1, brain: 1, spot: 1, cord: 1, eye: 1, liver: 1, sign2: 1, sign9: 1 } },
    ];

    /* ── names and clickable parts ── */
    const zero = v(0, 0, 0), IN = (x: number, y: number, z: number) => v(x, y, z).add(INNER), face = (x: number, y: number, z: number, q = FRONT) => v(x, y, z).normalize().multiplyScalar(12.6).applyQuaternion(q.clone().invert());
    const AAV = { on: hero, id: 'aav', color: COLOR.cap }, AAVR = { id: 'aavr', color: COLOR.rec }, DNA = { on: inner, id: 'dna', color: COLOR.dna }, ITR = { on: folds, id: 'itr', color: COLOR.itr }, AB = { on: abs, id: 'antibody', color: COLOR.ab }, end = cast.info<number[]>('dna', 'pkd').map((x) => x / 20), abAt = (i: number) => IGG.clone().applyQuaternion(turns[sites[i]!]!);
    const LEFT = sites.map((_, i) => [abAt(i).applyQuaternion(FRONT).normalize().dot(v(-0.75, 0.55, 0.35)), i] as const).sort((a, b) => b[0] - a[0])[0]![1];
    const TAGS: Tag[] = [
      { step: 0, text: 'AAV', sub: '寬約 25 奈米', ...AAV, at: face(-0.5, 0.6, 0.7), go: [-0.3, -0.12], tall: [-0.1, -0.22] },
      { step: 0, text: 'AAVR', sub: '帶 AAV 進細胞的受體', ...AAVR, at: legs[4]!.rest[3]!, go: [0.22, -0.18], tall: [0.12, -0.2] },
      { step: 0, text: '長串的醣', id: 'glycan', color: COLOR.sugar, at: link(0, false, 0.4), go: [-0.24, 0.24], tall: [-0.14, 0.3] },
      { step: 0, text: '細胞膜', at: v(24, -2, 18), go: [0.14, 0.14], tall: [0.06, 0.14] },
      { step: 1, text: '一塊蛋白', sub: '同樣的有 60 塊', on: piece, id: 'aav', color: COLOR.glow, at: mid, go: [0.1, -0.24], tall: [-0.04, -0.28] },
      { step: 1, text: '三個一組的尖角', ...AAV, color: COLOR.tip, at: AXIS.clone().multiplyScalar(13.6).add(v(-1.9, -0.6, 0)), go: [-0.5, 0.3], tall: [-0.16, 0.42] },
      { step: 1, text: '空出來的位置', at: pull.clone().multiplyScalar(10.4), on: hero, go: [0.3, 0.24], tall: [0.16, 0.36] },
      { step: 2, text: '單股 DNA', sub: '約 4,700 個字', ...DNA, at: v(-1, -4, 7.4), go: [-0.42, 0.24], tall: [-0.16, 0.42] },
      { step: 2, text: 'ITR', sub: '兩端摺起來的記號', ...ITR, at: v(end.at(-3)! + 3.2, end.at(-2)! - 2.6, end.at(-1)! + 2.9), go: [0.3, 0.06], tall: [0.1, 0.2] },
      { step: 2, text: 'ITR', ...ITR, at: v(end[0]! - 2, end[1]! + 2.4, end[2]! + 2.2), go: [-0.3, -0.1], tall: [-0.12, -0.24] },
      { step: 2, text: '外殼', ...AAV, at: v(8.4, 7.4, -2).applyQuaternion(FRONT.clone().invert()), go: [0.26, -0.14], tall: [0.1, -0.2] },
      { step: 3, text: 'AAV2', ...AAV, at: face(-0.6, 0.55, 0.6, DOWN), go: [-0.24, -0.12], tall: [-0.02, -0.26] },
      { step: 3, text: 'AAV9', sub: '黃色處形狀不同', on: cap9.group, id: 'aav9', color: COLOR.nine, at: face(0.5, 0.6, 0.6), go: [0.26, 0.02], tall: [0.02, -0.24] },
      { step: 3, text: '受體 AAVR', sub: '第二節抓住外殼', ...AAVR, at: held[1]!.foot.clone().lerp(held[1]!.tip, 0.5), go: [0.08, 0.36], tall: [0.16, 0.4] },
      { step: 3, text: '長串的醣', id: 'glycan', color: COLOR.sugar, at: link(0, true, 0.3), go: [-0.4, 0.1], tall: [-0.2, 0.28] },
      { step: 4, text: '包進小泡', id: 'route', color: COLOR.bubble, at: IN(-66 * W - 24, 58, 0), go: [-0.12, 0.14], tall: [0.02, 0.18] },
      { step: 4, text: '離開小泡', id: 'route', color: COLOR.cap, at: IN(-24 * W + 6, 62, 22), go: [0.12, -0.2], tall: [0.06, -0.2] },
      { step: 4, text: '核孔', sub: '進細胞核的門', id: 'pore', color: COLOR.ring, at: IN(38, 30, 0), go: [0.2, -0.1], tall: [0.18, -0.08] },
      { step: 4, text: 'DNA 圍成一圈', id: 'dna', color: COLOR.dna, at: IN(74 * W + 9, -42, 24), go: [0.12, -0.16], tall: [0, -0.18] },
      { step: 4, text: '做出蛋白質', sub: '紫色是核糖體', id: 'ribosome', color: COLOR.chain, at: IN(made[84]!, made[85]!, made[86]!), go: [0.16, 0.02], tall: [-0.02, -0.12] },
      { step: 4, text: '染色體的 DNA', at: IN(-74 * W, -86, -50), go: [0.04, 0.16], tall: false, color: COLOR.host },
      { step: 5, text: '一個殼的容量', sub: '約 4.7 kb', on: ropes, id: 'aav', color: COLOR.cap, at: v(26, ROW[0] + 1.4, 1.2), go: [0.16, -0.12], tall: [0.24, -0.14] },
      { step: 5, text: 'SMN 蛋白的基因', sub: '約 0.9 kb', on: ropes, id: 'smn1', color: COLOR.dna, at: v(3, ROW[0], 1.4), go: [-0.02, -0.2], tall: [0.05, -0.13] },
      { step: 5, text: 'dystrophin 完整版', sub: '11.2 kb，紅色放不下', on: ropes, id: 'dmd', color: COLOR.over, at: v(52, ROW[1], 1.4), go: [0.02, -0.16], tall: [-0.06, 0.12] },
      { step: 5, text: 'dystrophin 縮短版', sub: '約 4 kb', on: ropes, id: 'dmd', color: COLOR.dna, at: v(22, ROW[2], 1.4), go: [0.24, 0.1], tall: [0.26, 0.05] },
      { step: 6, text: '抗體', sub: '免疫系統做的', ...AB, at: abAt(LEFT), go: [-0.26, -0.1], tall: [-0.02, -0.2] },
      { step: 6, text: 'AAV2 的外殼', ...AAV, at: face(-0.08, -0.3, 1), go: [-0.5, 0.2], tall: [-0.3, 0.4] },
      { step: 6, text: '受體碰不到', ...AAVR, at: legs[4]!.rest[5]!, go: [0.18, 0.12], tall: [0.02, 0.2] },
      { step: 7, text: '大腦深處的殼核', sub: 'Upstaza，AAV2', on: body, id: 'upstaza', color: COLOR.itr, at: cast.point('putamen', 'mid').add(v(-1, 0, 0.6)), go: [-0.2, 0.3], tall: [-0.2, 0.22] },
      { step: 7, text: '眼睛', sub: 'Luxturna，AAV2', on: body, id: 'luxturna', color: COLOR.eye, at: cast.point('eyes', 'mid').add(v(1.3, 0, 0.4)), go: [0.2, -0.14], tall: [0.16, -0.14] },
      { step: 7, text: '脊髓的運動神經', sub: 'Zolgensma，AAV9', on: body, id: 'zolgensma', color: COLOR.cord, at: cast.point('cord', 'mid').add(v(0, 3.4, 0.4)), go: [0.34, 0.1], tall: [0.2, 0.12] },
      { step: 7, text: '肝臟', sub: '可能嚴重受傷', on: body, id: 'zolgensma', color: COLOR.liver, at: cast.point('liver', 'mid').add(v(-2, 0, 2.4)), go: [-0.3, 0.02], tall: [-0.2, -0.12] },
    ];
    const callouts = new Callouts(ctx, TAGS, {
      aav: { on: hero, at: zero, parts: [[hero, S.cap]], color: COLOR.cap, link: '看 AAV 主題頁 →' },
      aav9: { on: cap9.group, at: zero, parts: [[cap9.group, S.nine]], color: COLOR.nine },
      aavr: { on: arms, at: legs[0]!.held![3]!, parts: [[arms, S.rec], [rests, S.rec]], color: COLOR.rec },
      glycan: { on: sweet, at: v(SUGARS[0]![0], 14, SUGARS[0]![1]), parts: [[sweet, S.sugar]], color: COLOR.sugar },
      dna: { on: inner, at: zero, parts: [[inner, S.dna], [coil, S.ring]], color: COLOR.dna },
      itr: { on: folds, at: v(end[0]!, end[1]!, end[2]!), parts: [[folds, S.itr]], color: COLOR.itr },
      pore: { on: gate, at: IN(0, 20, 0), parts: [[gate, S.pore]], color: COLOR.ring },
      ribosome: { on: rib, at: zero, parts: [[rib, S.ribo]], color: COLOR.ribo },
      smn1: { on: ropes, at: v(3, ROW[0], 0), parts: [[smn, S.rope]], color: COLOR.dna, link: '看基因頁 →' },
      dmd: { on: ropes, at: v(40, ROW[1], 0), parts: [[over, S.over]], color: COLOR.over, link: '看基因頁 →' },
      antibody: { on: abs, at: abAt(LEFT), parts: [[abs, S.ab]], color: COLOR.ab },
      zolgensma: { on: body, at: cast.point('cord', 'mid'), parts: [[organs.cord, S.cord], [organs.liver, S.liver]], color: COLOR.cord, link: '看藥物頁 →' },
      upstaza: { on: body, at: cast.point('putamen', 'mid'), parts: [[organs.brain, S.brain], [organs.spot, S.spot]], color: COLOR.itr, link: '看藥物頁 →' },
      luxturna: { on: body, at: cast.point('eyes', 'mid'), parts: [[organs.eye, S.eye]], color: COLOR.eye, link: '看基因頁 →' },
    });

    let step = ctx.step, first = true;
    return {
      update: () => { inner.position.copy(hero.position); folds.position.copy(hero.position); cap.frame(ctx.camera); cap9.frame(ctx.camera); half.frame(ctx.camera); return cast.frame(); },
      setStep: (i) => {
        const L = LOOKS[i]!, fog = clay.shared.uFog.value, f = fog.toArray(), tall = ctx.size.portrait, d = far(i, tall), cut = first ? { duration: 0 } : {}, was = { ...st };
        step = i; first = false; ctx.tween.cancelAll();
        ctx.tween.run((k) => { fog.set(mix(f[0], SHOTS[i]!.fog[0] * d, k), mix(f[1], SHOTS[i]!.fog[1] * d, k)); for (const n of Object.keys(st) as (keyof State)[]) st[n] = mix(was[n], L[n], k); draw(); }, { duration: 1500, ...cut });
        cast.move(hero, (tall && L.tall) || L.p, L.q, 1400); if (i === 5) ropes.position.set(tall ? -36 : -14, tall ? -13 : 0, 0);
        for (const k of Object.keys(S) as (keyof typeof S)[]) cast.fade(S[k], L.on[k] ?? 0, 0);
        void ctx.setPose(pose(i, tall), { duration: 1300, ...cut });
        callouts.show(i, cut.duration === 0 ? 0 : 1100);
      },
      onPalette: (p) => { clay.apply(p.theme); callouts.apply(p.theme); },
      home: () => pose(step, ctx.size.portrait),
    };
  },
});
