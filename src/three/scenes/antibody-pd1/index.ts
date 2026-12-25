/**
 * antibody-pd1 — how an antibody lets go of the brake of a T cell. Real molecules (public/models/antibody-pd1.glb, built by
 * scripts/illustrations/scenes/antibody-pd1.mjs) stand at one scale between two membranes; 1 unit = 1 nanometre, y runs from the
 * T cell up to the cancer cell. A step is described completely by its camera (SHOTS), what stands where (LOOKS) and its names
 * (TAGS), so any jump between steps lands in the same picture.
 */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3, type Object3D } from 'three';
import json from './meta.json';
import { defineScene, type CameraPose } from '../../core/types';
import { Callouts, type Tag } from '../../kit/callouts';
import { Cast, pivot, type V3 } from '../../kit/cast';
import { Clay, type Pair } from '../../kit/clay';
import { Membrane, type MembraneSpec } from '../../kit/membrane';

/** [light theme, dark theme]; the same colours as the 2D drawing immune-brake */
const COLOR = {
  pd1: ['#7d2cc4', '#a24ee0'], pdl1: ['#e01f6e', '#f0427f'], heavy: ['#1f9ccf', '#2fb0ea'], light: ['#9be0fa', '#8fdcf8'], shp2: ['#ff6f3f', '#ff7a4c'],
  glow: ['#ffb81f', '#ffc93f'], stop: ['#ff2f2f', '#ff5a48'], idle: ['#e4d9f0', '#8a7da0'], tCell: ['#b95fda', '#9a48c4'], cancer: ['#e0437f', '#c8366f'], tissue: ['#efcfa8', '#a9825e'], sore: ['#f26b4a', '#f26b4a'],
  tHead: ['#d9b0fb', '#7f4cc0'], tInner: ['#e6cdfd', '#5d3893'], cHead: ['#ff9dbd', '#b23a70'], cInner: ['#ffc6d8', '#83294f'], tail: ['#fbeccb', '#917a5c'],
  low: ['#e6d6fb', '#22134c'], mid: ['#fcf5fb', '#100b22'], high: ['#ffdbe7', '#3b1426'],
} satisfies Record<string, Pair>;

type Shot = readonly [eye: V3, at: V3];
const FOV = 30;
/** camera for wide stages and for tall ones (phones); fog: where the picture starts to dissolve and where it is gone, in camera distances */
const SHOTS: readonly { wide: Shot; tall: Shot; fog: readonly [number, number] }[] = [
  { wide: [[-13, 12, 55], [0, 7, 0]], tall: [[-19, 15, 66], [-2.6, 6.8, 0]], fog: [1, 1.85] },
  { wide: [[-8, 1.5, 31], [0, -2.4, 0]], tall: [[-8, 1.5, 33], [0.6, -2.4, 0]], fog: [1.08, 1.95] },
  { wide: [[-9, 0, 45], [0.6, -1.7, 0]], tall: [[-9, 1, 45], [-0.4, -1.4, 0]], fog: [1.08, 1.8] },
  { wide: [[0, 9, 60], [0, 8.4, 32]], tall: [[0, 9, 70], [0, 8, 32]], fog: [1.2, 2.9] },
  { wide: [[-8, 11, 38], [1.5, 7.4, 0]], tall: [[-11, 12, 49], [1.2, 7.4, 0]], fog: [1.05, 1.9] },
  { wide: [[-7.4, 4, -11.2], [-1.8, 3.9, 0]], tall: [[-9, 4.4, -14.2], [-1.9, 4.1, 0]], fog: [1.1, 2.6] },
  { wide: [[6, 20, 92], [-4, 4.4, 0]], tall: [[8, 22, 114], [-5, 4.4, 0]], fog: [1.1, 2.2] },
];
const shot = (i: number, tall: boolean): Shot => SHOTS[i]![tall ? 'tall' : 'wide'];
const pose = (i: number, tall: boolean): CameraPose => ({ position: shot(i, tall)[0], target: shot(i, tall)[1], fov: FOV });
const fogOf = (i: number, tall: boolean): number[] => { const [p, t] = shot(i, tall), d = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]); return SHOTS[i]!.fog.map((k) => k * d); };

/** copies in the background: a bound pair, or one of the two alone */
const CROWD: readonly [x: number, z: number, turn: number, what: 'pair' | 'pd1' | 'pdl1'][] = [
  [-17, -13, 0.6, 'pair'], [16, -13, 3.6, 'pair'], [-9, -20, 2.2, 'pd1'], [23, -4, 1, 'pd1'], [-25, -13, 4, 'pd1'], [8, -25, 5, 'pd1'], [-22, 1, 2.6, 'pdl1'], [24, -17, 4.4, 'pdl1'], [-13, -27, 5.4, 'pdl1'], [13, -29, 0.4, 'pdl1'],
];
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export default defineScene({
  json,
  meta: {
    camera: { ...pose(0, false), near: 0.5, far: 400, minDistance: 7, maxDistance: 160, minPolar: 0.2, maxPolar: 2.8, portrait: pose(0, true) },
    controls: 'orbit',
    loop: 'demand',
    budget: { calls: 40, tris: 200_000 },
  },

  async create(ctx) {
    const clay = new Clay(COLOR), cast = await Cast.load(ctx, '/models/antibody-pd1.glb', clay), low = ctx.quality === 'low';
    const head = cast.info<number>('head'), gap = cast.info<number>('gap'), base = v(0, head, 0); // the PD-1 head stands `head` nm over its membrane

    /* ── molecules ── */
    const chains = { color: COLOR.heavy, tint: COLOR.light, spot: COLOR.glow }, off = { opacity: 0 };
    const S = {
      pd1: clay.skin({ color: COLOR.pd1 }), stalk: clay.skin({ color: COLOR.pd1 }), pdl1: clay.skin({ color: COLOR.pdl1 }), ab: clay.skin(chains), shp2: clay.skin({ color: COLOR.shp2, ...off }),
      held: clay.skin({ color: COLOR.pd1, spot: COLOR.glow, ...off }), // PD-1 as it is with the antibody on it
      idle: clay.skin({ color: COLOR.idle }), stop: clay.skin({ color: COLOR.stop, ...off }), // the switches on its tail
      ghost: clay.skin({ color: COLOR.pdl1, ...off }), clash: clay.skin({ color: COLOR.glow, ...off }), shell: clay.skin({ ...chains, ...off }), loops: clay.skin({ ...chains, ...off }),
      far1: clay.skin({ color: COLOR.pd1 }), far2: clay.skin({ color: COLOR.pdl1 }),
      tCell: clay.skin({ color: COLOR.tCell, ...off }), cancer: clay.skin({ color: COLOR.cancer, ...off }), tissue: clay.skin({ color: COLOR.tissue, spot: COLOR.sore, ...off }), grain: clay.skin({ color: COLOR.glow, ...off }),
    };
    S.ghost.glass = S.shell.glass = 1;
    const pd1 = cast.actor(S.pd1, ['pd1']), held = cast.actor(S.held, ['pd1-ab']), stalk = cast.actor(S.stalk, ['pd1-stalk']), pdl1 = cast.actor(S.pdl1, ['pdl1', 'pdl1-stalk']), ab = cast.actor(S.ab, [low ? 'ab-lo' : 'ab']), shp2 = cast.actor(S.shp2, ['shp2']);
    const ghost = cast.actor(S.ghost, ['pdl1'], !low), clash = cast.actor(S.clash, ['clash']), shell = cast.actor(S.shell, ['fv']), loops = cast.actor(S.loops, ['loops']);
    cast.shadow(pd1, 'pd1', S.pd1, S.held, S.stalk); cast.shadow(pdl1, 'pdl1', S.pdl1); cast.shadow(ab, 'ab', S.ab); cast.shadow(shp2, 'shp2', S.shp2);
    const tail = cast.info<V3[]>('tail', 'pd1-stalk'), bead = clay.plain(new SphereGeometry(0.5, 20, 14));
    const beads = [S.idle, S.stop].map((s) => { const g = cast.add(new Group(), s); for (const p of tail) { const m = new Mesh(bead, s); m.position.set(...p); m.scale.setScalar(s === S.stop ? 1.06 : 1); g.add(m); } return g; });
    for (const o of [pd1, held, stalk, ghost, clash, shell, loops, ...beads]) o.position.copy(base);
    shp2.position.set(-4.6, -9.4, 1.4);

    /* ── two membranes, round like cells that touch, cut open towards the reader ── */
    const wave = (x: number, z: number, s: number) => 0.35 * Math.sin(x * 0.21 + s) * Math.cos(z * 0.17 - s) * Math.min(1, Math.hypot(x, z) / 9), round = (x: number, z: number) => 0.0052 * Math.max(0, Math.hypot(x, z) - 8) ** 2;
    const yT = (x: number, z: number) => wave(x, z, 1) - round(x, z), yC = (x: number, z: number) => gap + wave(x, z, 4) + round(x, z);
    const shade = (what: string) => (x: number, z: number) => CROWD.reduce((k, [a, b, , w]) => (w === 'pair' || w === what ? k * (1 - 0.6 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 5)) : k), 1);
    // a notch in the cut shows the part of the protein that crosses the membrane
    const front = (at: number, deep: number, wide: number) => (x: number) => 3.6 - deep * Math.exp(-(((x - at) / wide) ** 2));
    const sheet = (o: Omit<MembraneSpec, 'size' | 'tails'>) => { const m = new Membrane(clay, { size: low ? [35, 19] : [42, 42], gap: low ? 1.16 : 0.92, thick: cast.info<number>('wall'), tails: COLOR.tail, ...o }); ctx.scene.add(m.group); return m; };
    const sheets = [
      sheet({ height: yT, down: -1, front: front(0.2, 3.7, 2.6), heads: COLOR.tHead, inner: COLOR.tInner, shade: shade('pd1'), seed: 3 }),
      sheet({ height: yC, down: 1, front: front(2.9, 1.5, 2.2), heads: COLOR.cHead, inner: COLOR.cInner, shade: shade('pdl1'), seed: 8 }),
    ];
    const places = (what: string, y: (x: number, z: number) => number) => CROWD.filter((c) => c[3] === 'pair' || c[3] === what).slice(0, low ? 2 : 9).map(([x, z, a]) => new Matrix4().makeRotationY(a).setPosition(x, y(x, z), z));
    const far1 = cast.copies(S.far1, 'pd1-lo', places('pd1', (x, z) => yT(x, z) + head)), far2 = cast.copies(S.far2, 'pdl1-lo', places('pdl1', (x, z) => yC(x, z) - gap + head));

    /* ── whole cells, for the last step ── */
    const cells = new Group(); cells.position.y = 6; ctx.scene.add(cells);
    const cell = (o: Object3D, x: number, y: number, z: number) => { o.position.set(x, y, z); cells.add(o); return o; };
    const tCell = cell(cast.actor(S.tCell, ['cell-t']), 0, 0, 2), cancer = cell(cast.actor(S.cancer, ['cell-cancer']), -22, 8, -5), tissue = cell(cast.actor(S.tissue, ['tissue']), 6, -19, 2);
    clay.shadow(tCell, [[0, 0, 0, 11]], S.tCell); clay.shadow(cancer, [[0, 0, 0, 13]], S.cancer); S.tissue.mark.x = 1; S.grain.hot = 0.8;
    // toxic grains fly from the T cell to the cancer cell, and some to the healthy tissue; spray(0…1)
    const flights = Array.from({ length: 30 }, () => { const hit = ctx.rng() < 0.6, r = () => ctx.rng.range(-3, 3); return { from: hit ? v(-8, 4, 6) : v(2, -8, 6), to: (hit ? v(-15, 7, 7) : v(6, -14, 7)).add(v(r(), r(), r())), t: ctx.rng.range(0.15, 0.95) }; });
    const grains = cast.add(ctx.track(new InstancedMesh(clay.plain(new SphereGeometry(0.5, 14, 10)), S.grain, flights.length)), S.grain); grains.frustumCulled = false; cells.add(grains);
    const spray = (k: number) => { const M = new Matrix4(), p = v(0, 0, 0); flights.forEach((f, i) => grains.setMatrixAt(i, M.makeTranslation(p.lerpVectors(f.from, f.to, k * f.t)))); grains.instanceMatrix.needsUpdate = true; };
    spray(0);

    /* ── what stands where in each step ── */
    interface Look { pdl1: Vector3; ab: { p: Vector3; q: Quaternion }; on: Partial<Record<keyof typeof S, number>>; grow: number; mark: number }
    const near: Look['on'] = { pd1: 1, stalk: 1, pdl1: 1, ab: 1, idle: 1, far1: 1, far2: 1 };
    const rest: Look = { pdl1: v(11, head, -3), ab: { p: v(-15, 9, 6), q: pivot(0.2, 0.5, 1.4) }, on: near, grow: 1, mark: 0 };
    const LOOKS: Look[] = [
      rest,
      { ...rest, on: { ...near, ab: 0 } },
      { ...rest, pdl1: base, on: { ...near, ab: 0, shp2: 1, stop: 1 } },
      { ...rest, ab: { p: v(0, 8, 32), q: pivot(0, 0.25, 2.06) }, mark: 1 },
      { ...rest, ab: { p: cast.point('ab', 'at').add(base), q: pivot(0, 0, 0) }, on: { ...near, pd1: 0, held: 1, ghost: 1, clash: 1, ...(low && { far1: 0, far2: 0 }) } },
      { ...rest, on: { held: 1, stalk: 1, shell: 1, loops: 1 }, mark: 1 },
      { ...rest, on: { tCell: 1, cancer: 1, tissue: 1, grain: 1 }, grow: 0 },
    ];
    /** some things appear only after others have arrived (ms) */
    const LATE: Partial<Record<keyof typeof S, number>> = { held: 1100, ghost: 1300, clash: 1500, shp2: 700, stop: 900, shell: 300, loops: 300 };

    /* ── names and clickable parts ── */
    const P1 = cast.middle('pd1'), L1 = cast.middle('pdl1'), tips = cast.info<V3[]>('tip', 'ab'), hooks = cast.info<V3[]>('at', 'loops');
    const PD1 = { id: 'pd1', color: COLOR.pd1 }, PDL1 = { on: pdl1, at: L1, id: 'pdl1', color: COLOR.pdl1 }, AB = { on: ab, id: 'antibody', color: COLOR.heavy };
    const TAGS: Tag[] = [
      { step: 0, text: '抗體', ...AB, at: v(3, 4, 2), go: [0.2, -0.05] },
      { step: 0, text: 'PD-1', sub: 'T 細胞的煞車', ...PD1, on: pd1, at: P1, go: [-0.24, 0.04], tall: [0.03, -0.17] },
      { step: 0, text: 'PD-L1', sub: '癌細胞伸出來的', ...PDL1, go: [0.3, 0.02], tall: [0.07, -0.15] },
      { step: 0, text: 'T 細胞的膜', at: v(12, -2, 3.4), go: [0.14, 0.12] },
      { step: 0, text: '癌細胞的膜', at: v(7, gap + 2, 3.4), go: [0.1, -0.14] },
      { step: 1, text: 'PD-1', sub: 'T 細胞的煞車', ...PD1, on: pd1, at: P1, go: [-0.36, -0.06] },
      { step: 1, text: 'T 細胞的膜', at: v(8, -1.9, 3.4), go: [0.14, -0.3] },
      { step: 1, text: '尾巴', sub: '在細胞裡，負責傳話', on: stalk, at: v(...tail[0]!), go: [0.34, 0.1], id: 'pd1' },
      { step: 2, text: 'PD-L1', sub: '癌細胞用它踩煞車', ...PDL1, go: [0.4, -0.08] },
      { step: 2, text: 'PD-1', ...PD1, on: pd1, at: P1, go: [-0.3, -0.02] },
      { step: 2, text: 'SHP2', sub: '把活化訊號關小', on: shp2, at: v(0, 0, 0), go: [-0.36, 0.04], id: 'shp2', color: COLOR.shp2 },
      { step: 3, text: '手臂頂端', sub: '認目標的地方', ...AB, color: COLOR.glow, at: v(...tips[1]!), go: [-0.4, -0.02] },
      { step: 3, text: '重鏈', ...AB, at: cast.point('ab', 'heavy'), go: [0.18, -0.24] },
      { step: 3, text: '輕鏈', ...AB, color: COLOR.light, at: cast.point('ab', 'light'), go: [-0.4, 0.16] },
      { step: 3, text: '尾巴（Fc）', on: ab, id: 'antibody', at: cast.point('ab', 'fc'), go: [0.42, 0.04] },
      { step: 4, text: '抗體', sub: '先占住 PD-1', ...AB, at: v(0, 2, 2), go: [-0.42, -0.02] },
      { step: 4, text: '這裡會相撞', sub: '兩個擠不下', on: clash, at: cast.point('clash', 'at'), go: [-0.36, 0.06], color: COLOR.glow },
      { step: 4, text: 'PD-L1', sub: '接不上了', ...PDL1, go: [0.3, 0.12] },
      { step: 4, text: 'PD-1', ...PD1, on: held, at: P1, go: [0.24, 0.14] },
      { step: 5, text: '重鏈的三個環', ...AB, on: loops, at: v(...hooks[0]!), go: [-0.42, -0.1] },
      { step: 5, text: '輕鏈的三個環', ...AB, color: COLOR.light, on: loops, at: v(...hooks[4]!), go: [0.44, -0.12] },
      { step: 5, text: 'PD-1 突出的一段', ...PD1, color: COLOR.glow, on: held, at: cast.point('pd1-ab', 'loop'), go: [-0.44, 0.2] },
      { step: 6, text: 'T 細胞', sub: '重新動起來', on: tCell, at: v(5, 5, 9), go: [0.3, -0.2], color: COLOR.tCell },
      { step: 6, text: '癌細胞', on: cancer, at: v(-6, 5, 10), go: [-0.3, -0.06], color: COLOR.cancer },
      { step: 6, text: '正常器官的細胞', sub: '也可能被攻擊而發炎', on: tissue, at: v(-2, 3, 7), go: [0.5, -0.12], id: 'tissue', color: COLOR.tissue },
    ];
    const callouts = new Callouts(ctx, TAGS, {
      pd1: { on: stalk, at: P1, parts: [[pd1, S.pd1], [held, S.held], [stalk, S.stalk], [far1, S.far1]], color: COLOR.pd1, link: '看基因頁 →' },
      pdl1: { on: pdl1, at: L1, parts: [[pdl1, S.pdl1], [far2, S.far2]], color: COLOR.pdl1, link: '看基因頁 →' },
      antibody: { on: ab, at: v(0, 0, 0), parts: [[ab, S.ab], [shell, S.shell], [loops, S.loops]], color: COLOR.heavy, link: '看藥物頁 →' },
      shp2: { on: shp2, at: v(0, 0, 0), parts: [[shp2, S.shp2]], color: COLOR.shp2 },
      tissue: { on: tissue, at: v(0, 4, 6), parts: [[tissue, S.tissue]], color: COLOR.tissue },
    });

    let step = ctx.step, first = true;
    return {
      update: () => cast.frame(),
      setStep: (i) => {
        const L = LOOKS[i]!, fog = clay.shared.uFog.value, f = fog.toArray(), to = fogOf(i, ctx.size.portrait), grow = sheets[0]!.grow, mark = S.ab.mark.x, cut = first ? { duration: 0 } : {};
        step = i; first = false; ctx.tween.cancelAll();
        ctx.tween.run((k) => { const mix = (a: number, b: number) => a + (b - a) * k; fog.set(mix(f[0], to[0]!), mix(f[1], to[1]!)); for (const m of sheets) m.grow = mix(grow, L.grow); S.ab.mark.x = mix(mark, L.mark); }, { duration: 1100, ...cut });
        S.held.mark.set(i === 5 ? 0.3 : 0, i === 5 ? 1 : 0); // the footprint of the antibody, and the loop it holds
        cast.move(pdl1, L.pdl1); cast.move(ab, L.ab.p, L.ab.q, 1500);
        for (const k of Object.keys(S) as (keyof typeof S)[]) cast.fade(S[k], L.on[k] ?? 0, L.on[k] ? LATE[k] : 0);
        if (i === 6) ctx.tween.run(spray, { duration: 2400, delay: 700 });
        void ctx.setPose(pose(i, ctx.size.portrait), { duration: 1200, ...cut });
        callouts.show(i, cut.duration === 0 ? 0 : 750);
      },
      onPalette: (p) => { clay.apply(p.theme); callouts.apply(p.theme); },
      home: () => pose(step, ctx.size.portrait),
    };
  },
});
