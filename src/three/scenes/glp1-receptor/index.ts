/**
 * glp1-receptor — how a GLP-1 medicine opens its receptor. Real molecules (public/models/glp1-receptor.glb, built by
 * scripts/illustrations/scenes/glp1-receptor.mjs) at one scale: 1 unit = 1 nanometre, the membrane lies round y = 0, up = outside.
 * The receptor has two real shapes, without a peptide (6LN2) and with semaglutide and the G protein (7KI0); `morph` moves its threads
 * and its skin from one to the other, `lid` turns as one piece. A step is described completely by SHOTS, LOOKS and TAGS, so any jump
 * between steps lands in the same picture.
 */
import { Group, Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import json from './meta.json';
import { defineScene, type CameraPose } from '../../core/types';
import { Callouts, type Tag } from '../../kit/callouts';
import { Cast, pivot, type V3 } from '../../kit/cast';
import { Clay, type Pair } from '../../kit/clay';
import { Membrane } from '../../kit/membrane';

/** [light theme, dark theme]; the same colours as the 2D drawing glp1-action */
const COLOR = {
  rec: ['#b04a86', '#cc62a4'], odd: ['#d673ad', '#e58cc4'], lid: ['#ee9fcb', '#f2b3d8'], pep: ['#1f7ae0', '#4a9bff'], link: ['#6db4f2', '#8fc9ff'], fat: ['#0d4fa8', '#c4e2ff'], swap: ['#17b386', '#4fe0b0'], own: ['#ffb41f', '#ffc53d'], bit: ['#e8501f', '#ff7a45'],
  ga: ['#7dbb5e', '#74bd5c'], gb: ['#cfe6b0', '#a8cf8f'], glow: ['#ffb81f', '#ffc93f'], dpp: ['#8d82c9', '#7f74c8'], face: ['#ddd6f5', '#4b4280'], blade: ['#e6335f', '#ff5f86'], alb: ['#eebd8c', '#b98d66'], albIn: ['#fbe3cb', '#5f4736'],
  gip: ['#2f9f8f', '#37b3a0'], gipLid: ['#8fd3c5', '#9be3d6'], brain: ['#e79cc0', '#e39bcb'], stomach: ['#ee8f7d', '#e98a7b'], pancreas: ['#ffb41f', '#ffc53d'], gut: ['#f0b79c', '#c98a78'], body: ['#b58cc4', '#b79ad0'],
  head: ['#a9dcd8', '#3f8791'], inner: ['#8ccfca', '#3a7f8a'], tail: ['#fbeccb', '#917a5c'], low: ['#cdebe8', '#0c2730'], mid: ['#fcf7fa', '#0c0e20'], high: ['#ffdde4', '#38152a'],
} satisfies Record<string, Pair>;

type Shot = readonly [eye: V3, at: V3];
const FOV = 30;
/** camera for wide stages and for tall ones (phones, distances as they are: `portrait` below names no position, so the host does not scale them); fog: where the picture starts to dissolve and where it is gone, in camera distances */
const SHOTS: readonly { wide: Shot; tall: Shot; fog: readonly [number, number] }[] = [
  { wide: [[-7, 7, 36], [0.6, 0.5, 0]], tall: [[-7, 8, 41], [1.2, 0.4, 0]], fog: [1.02, 1.8] },
  { wide: [[-4, 4, 21], [0, 1.4, 0]], tall: [[-4, 4, 22], [0, 1.6, 0]], fog: [1.1, 2] },
  { wide: [[-3, 6, 18.5], [-0.6, 3.3, 0]], tall: [[-3, 6, 21], [-0.6, 2.8, 0]], fog: [1.1, 2] },
  { wide: [[-5.5, -2.6, 26], [0, -2.3, 0]], tall: [[-5.5, -2.6, 30], [0, -1.9, 0]], fog: [1.1, 2] },
  { wide: [[0, 12.7, 61], [0, 11.7, 44]], tall: [[0, 12.7, 71.5], [-0.5, 11.8, 44]], fog: [1.15, 4] },
  { wide: [[0, 13, 62], [-0.6, 12, 44]], tall: [[0, 13, 67], [-0.2, 11.7, 44]], fog: [1.15, 3] },
  { wide: [[-2, 6.5, 27], [-0.8, 2.1, 0]], tall: [[-2, 8, 39], [-0.4, 1.8, 0]], fog: [1.1, 2.2] },
  { wide: [[-14, 6, 58], [0, 1, 0]], tall: [[-12, 5, 58], [0, 1, 0]], fog: [1.4, 3] },
];
const shot = (i: number, tall: boolean): Shot => SHOTS[i]![tall ? 'tall' : 'wide'];
const pose = (i: number, tall: boolean): CameraPose => ({ position: shot(i, tall)[0], target: shot(i, tall)[1], fov: FOV });
const fogOf = (i: number, tall: boolean): number[] => { const [p, t] = shot(i, tall), d = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]); return SHOTS[i]!.fog.map((k) => k * d); };

/** receptors further back: empty, or at work (with the medicine and a G protein) */
const CROWD: readonly [x: number, z: number, turn: number, busy: boolean][] = [
  [-15, -17, 0.7, true], [11.5, -11, 3.2, false], [1.5, -17, 1.6, false], [-21, -15, 4.4, false], [21, -16, 2.4, true], [-8, -23, 5.2, true], [10, -25, 0.2, false], [-24, -4.5, 2, false], [23, -5.5, 5, false],
];
/** medicines on their way */
const ADRIFT: readonly [x: number, y: number, z: number, a: number, b: number][] = [[7, 9.5, -3, 0.4, 2], [14, 8, -7, 2, 1], [-13, 12, -8, 1.2, 4], [1.5, 12.5, -10, 2.6, 0.5], [-20, 8.5, -6, 0.2, 3]];
const BLOOD = new Vector3(0, 12, 44), SIDE = 6.5;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export default defineScene({
  json,
  meta: {
    camera: { ...pose(0, false), near: 0.5, far: 400, minDistance: 6, maxDistance: 130, minPolar: 0.2, maxPolar: 2.8, portrait: { target: SHOTS[0]!.tall[1] } },
    controls: 'orbit',
    loop: 'demand',
    budget: { calls: 60, tris: 200_000 },
  },

  async create(ctx) {
    const clay = new Clay(COLOR), cast = await Cast.load(ctx, '/models/glp1-receptor.glb', clay), low = ctx.quality === 'low';
    const turn = (part: string, key = 'turn') => new Quaternion(...cast.info<[number, number, number, number]>(key, part)), still = new Quaternion();

    /* ── molecules ── */
    const off = { opacity: 0 }, glp = { color: COLOR.rec, tint: COLOR.lid, spot: COLOR.glow };
    const S = {
      shell: clay.skin(glp), helices: clay.skin({ ...glp, tint: COLOR.odd, ...off }), lid: clay.skin({ color: COLOR.lid }), trace: clay.skin({ color: COLOR.glow, ...off }),
      sema: clay.skin({ color: COLOR.pep, spot: COLOR.swap }), acyl: clay.skin({ color: COLOR.link, tint: COLOR.fat }), held: clay.skin({ color: COLOR.link, tint: COLOR.fat, ...off }),
      rest: clay.skin({ color: COLOR.ga, tint: COLOR.gb }), gs: clay.skin({ color: COLOR.ga, tint: COLOR.gb, ...off }), camp: clay.skin({ color: COLOR.glow, ...off }),
      idle: clay.skin(glp), busy: clay.skin(glp), farPep: clay.skin({ color: COLOR.pep }), sign: clay.skin({ ...glp, ...off }), signPep: clay.skin({ color: COLOR.pep, ...off }), farGs: clay.skin({ color: COLOR.ga, tint: COLOR.gb }),
      dpp: clay.skin({ color: COLOR.dpp, tint: COLOR.face, ...off }), blade: clay.skin({ color: COLOR.blade, ...off }), own: clay.skin({ color: COLOR.own, ...off }), bit: clay.skin({ color: COLOR.bit, ...off }), alb: clay.skin({ color: COLOR.alb, tint: COLOR.albIn, ...off }), farAlb: clay.skin({ color: COLOR.alb, ...off }),
      gipr: clay.skin({ color: COLOR.gip, tint: COLOR.gipLid, ...off }), giprShell: clay.skin({ color: COLOR.gip, ...off }), oral: clay.skin({ ...glp, ...off }), oralShell: clay.skin({ color: COLOR.rec, ...off }), tirz: clay.skin({ color: COLOR.pep, ...off }), tirzAcyl: clay.skin({ color: COLOR.link, tint: COLOR.fat, ...off }), orfo: clay.skin({ color: COLOR.pep, tint: COLOR.fat, ...off }),
      brain: clay.skin({ color: COLOR.brain, ...off }), stomach: clay.skin({ color: COLOR.stomach, ...off }), pancreas: clay.skin({ color: COLOR.pancreas, ...off }), gut: clay.skin({ color: COLOR.gut, ...off }), body: clay.skin({ color: COLOR.body, ...off }),
    };
    S.shell.glass = S.giprShell.glass = S.oralShell.glass = S.body.glass = S.trace.glass = 1; S.stomach.glass = 0.5; S.trace.depthTest = false;
    S.shell.morph.set(1, 1, cast.info<number>('shift', 'shell')); S.helices.morph.set(1, 1, cast.info<number>('shift', 'helices')); S.camp.hot = 0.5; S.blade.hot = 0.6;
    const at = (o: Object3D, p: Vector3, q?: Quaternion) => { o.position.copy(p); if (q) o.quaternion.copy(q); return o; }, one = (skin: keyof typeof S, ...names: string[]) => cast.actor(S[skin], names, !low);
    const shell = one('shell', 'shell'), helices = one('helices', 'helices'), lid = one('lid', 'lid'), sema = one('sema', 'sema'), acyl = one('acyl', 'acyl'), rest = one('rest', 'gs-rest'), gs = one('gs', 'gs'); cast.actor(S.trace, ['trace'], false).renderOrder = 5;
    const blood = new Group(); blood.position.copy(BLOOD); ctx.scene.add(blood); const inBlood = <O extends Object3D>(o: O): O => { blood.add(o); return o; };
    const dpp = inBlood(one('dpp', 'dpp4')), blade = inBlood(one('blade', 'blade')), own = inBlood(one('own', 'glp1')), bit = inBlood(one('bit', 'bit')), alb = inBlood(one('alb', 'albumin')), held = inBlood(one('held', 'acyl-held'));
    const GS = cast.point('gs', 'at'), REST = GS.clone().add(v(7, -2, -2)), CUT = v(-2.4, 1.7, 0), BIT = cast.point('bit', 'at').add(CUT), LOOSE = BIT.clone().add(v(-0.3, -0.42, 0.5)), ALB = v(2, -0.4, -1);
    gs.position.copy(GS); for (const o of [dpp, blade, own]) o.position.copy(CUT); bit.position.copy(LOOSE); for (const o of [alb, held]) o.position.copy(ALB);
    const gipr = one('gipr', 'gipr'), giprShell = one('giprShell', 'gipr-shell'), oral = one('oral', 'oral'), oralShell = one('oralShell', 'oral-shell'), orfo = one('orfo', 'orfo'), left = v(-SIDE, 0, 0), right = v(SIDE, 0, 0);
    for (const o of [gipr, giprShell]) o.position.copy(left); for (const o of [oral, oralShell]) o.position.copy(right); at(orfo, cast.point('orfo', 'at').add(right));
    const tirz = [0, 1].map((i) => ['tirz', 'tirz-acyl'].map((n, k) => at(one(k ? 'tirzAcyl' : 'tirz', n), i ? cast.point('tirz', 'other') : cast.point('tirz', 'at').add(left), i ? turn('tirz') : still)));
    cast.shadow(lid, 'lid', S.lid); cast.shadow(sema, 'sema', S.sema); cast.shadow(gs, 'gs', S.gs); cast.shadow(rest, 'gs-rest', S.rest); cast.shadow(shell, 'shell', S.shell, S.helices); cast.shadow(alb, 'albumin', S.alb, S.held); cast.shadow(dpp, 'dpp4', S.dpp);

    /* ── the membrane, cut open towards the reader ── */
    const wave = (x: number, z: number) => 2.25 + 0.3 * Math.sin(x * 0.2 + 1) * Math.cos(z * 0.17 - 1) * Math.min(1, Math.hypot(x, z) / 12) - 0.004 * Math.max(0, Math.hypot(x, z) - 9) ** 2;
    const crowd = CROWD.slice(0, low ? 3 : 9), y0 = (x: number, z: number) => wave(x, z) - 2.25;
    const sheet = new Membrane(clay, {
      size: low ? [27, 17] : [36, 36], gap: low ? 1.12 : 0.9, thick: cast.info<number>('wall'), height: wave, down: -1, front: (x) => 1.3 + 0.25 * Math.sin(x * 0.7), heads: COLOR.head, inner: COLOR.inner, tails: COLOR.tail, seed: 5,
      taken: (x, z) => crowd.some(([a, b]) => Math.hypot(x - a, z - b) < 1.7), gates: [[-0.2, 0, 2.6], [-SIDE, 0, 2.35], [SIDE, 0, 2.35]],
      shade: (x, z) => crowd.reduce((k, [a, b]) => k * (1 - 0.6 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 12)), 1 - 0.5 * Math.exp(-(x * x + z * z) / 14)),
    }); ctx.scene.add(sheet.group);
    const spots = (busy: boolean, up = v(0, 0, 0)) => crowd.filter((c) => c[3] === busy).map(([x, z, a]) => new Matrix4().makeRotationY(a).setPosition(x, y0(x, z), z).multiply(new Matrix4().makeTranslation(up)));
    const SEMA = cast.point('sema', 'at'); cast.copies(S.idle, 'shut-lo', spots(false)); cast.copies(S.busy, 'open-lo', spots(true)); cast.copies(S.farGs, 'gs-lo', spots(true, GS));
    cast.copies(S.farPep, 'sema-lo', [...spots(true, SEMA), ...ADRIFT.slice(0, low ? 2 : 5).map(([x, y, z, a, b]) => new Matrix4().compose(v(x, y, z), pivot(a, b, 0.4), v(1, 1, 1)))]);
    if (!low) inBlood(cast.copies(S.farAlb, 'albumin-lo', ([[-13, 5, -20, 1], [15, 7, -26, 2.4], [-17, -6, -27, 4], [3, 12, -32, 5.5], [16, -7, -20, 0.3], [-3, -12, -28, 3]] as const).map(([x, y, z, a]) => new Matrix4().compose(v(x, y, z), pivot(a, a * 1.7, a), v(1, 1, 1)))));

    /* ── cyclic AMP: many small molecules spread from the G protein; spray(0…1) ── */
    const flights = Array.from({ length: low ? 16 : 26 }, (_, i) => { const s = i % 3 ? -1 : 1, x = s * ctx.rng.range(4.8, 12), z = ctx.rng.range(-5, 3); return { from: v(s * 5, -2.9, z * 0.3), to: v(x, ctx.rng.range(-8.5, -3.6), z), q: pivot(ctx.rng.range(0, 6), ctx.rng.range(0, 6), 0) }; });
    const camp = cast.copies(S.camp, 'camp', flights.map(() => new Matrix4())), size = new Matrix4(); camp.getMatrixAt(0, size); const spray = (k: number) => { const M = new Matrix4(), p = v(0, 0, 0), s = v(1, 1, 1); flights.forEach((f, i) => camp.setMatrixAt(i, M.compose(p.lerpVectors(f.from, f.to, k), f.q, s).multiply(size))); camp.instanceMatrix.needsUpdate = true; };
    spray(1);

    /* ── the body, for the last step ── */
    const body = new Group(); body.position.set(0, -1.6, 0); ctx.scene.add(body); const parts = (['brain', 'stomach', 'pancreas', 'gut', 'body'] as const).map((n) => { const o = cast.actor(S[n], [n], n === 'body' && !low); body.add(o); return o; }); parts[1]!.children[0]!.renderOrder = 0.5; // the stomach is drawn before the skin of the body closes over it
    const signs = ([[10.2, 8.6, 3, 0.2], [12.4, -7, 5, -0.3], [-12.6, -6.4, 5, 0.5]] as const).map(([x, y, z, a]) => new Matrix4().compose(v(x, y, z), pivot(0, a, 0), v(1, 1, 1))), up = new Matrix4().makeTranslation(SEMA);
    body.add(cast.copies(S.sign, 'open-lo', signs), cast.copies(S.signPep, 'sema-lo', signs.map((m) => m.clone().multiply(up))));

    /* ── what stands where in each step ── */
    interface Place { p: Vector3; q: Quaternion }
    interface Look { sema: Place; shut: boolean; morph: readonly [outer: number, inner: number]; rest: Place; on: Partial<Record<keyof typeof S, number>>; glass: number; grow: number; gates: readonly [number, number]; mark: readonly [swap: number, helix: number] }
    const LID = { shut: { p: cast.point('lid', 'shut'), q: turn('lid') }, open: { p: cast.point('lid', 'at'), q: still } }, DOCK: Place = { p: SEMA, q: still }, AFLOAT: Place = { p: v(-5, 7.9, 3), q: turn('sema', 'lie') }, ABOVE: Place = { p: v(-2.5, 13.5, 8), q: turn('sema', 'lie') }, WAIT: Place = { p: REST, q: pivot(0.1, 0.5, 0) };
    const far: Look['on'] = { idle: 1, busy: 1, farPep: 1, farGs: 1 }, main: Look['on'] = { ...far, shell: 1, lid: 1, helices: 1, sema: 1, acyl: 1, rest: 1 };
    const base: Look = { sema: AFLOAT, shut: true, morph: [1, 1], rest: WAIT, on: main, glass: 0, grow: 1, gates: [0, 0], mark: [0, 0] };
    const bloodAt = (x: number, y: number, z: number) => v(x, y, z).add(BLOOD);
    const LOOKS: Look[] = [
      { ...base, on: { ...main, helices: low ? 0 : 1 } },
      { ...base, glass: 1, sema: ABOVE, on: { ...main, rest: 0 } },
      { ...base, glass: 1, sema: DOCK, shut: false, morph: [0, 1], on: { ...main, rest: 0 } },
      { ...base, glass: 1, sema: DOCK, shut: false, morph: [0, 0], rest: { p: GS, q: still }, on: { ...main, rest: 0, gs: 1, trace: 1, camp: 1 }, mark: [0, 1] },
      { ...base, sema: { p: bloodAt(2.6, -1.5, 2), q: turn('sema', 'lie') }, on: { ...main, helices: 0, dpp: 1, own: 1, bit: 1, blade: 1 }, mark: [1, 0] },
      { ...base, sema: { p: cast.point('albumin', 'peptide').add(ALB).add(BLOOD), q: turn('albumin') }, on: { ...main, helices: 0, acyl: 0, held: 1, alb: 1, farAlb: 1, farPep: 0 } },
      { ...base, glass: 1, shut: false, morph: [0, 0], on: { shell: 1, lid: 1, helices: 1, gipr: 1, giprShell: 1, oral: 1, oralShell: 1, tirz: 1, tirzAcyl: 1, orfo: 1 }, gates: [1, 1] },
      { ...base, on: { brain: 1, stomach: 1, pancreas: 1, gut: 1, body: 1, sign: 1, signPep: 1 }, grow: 0 },
    ];
    /** some things appear only after others have arrived (ms) */
    const LATE: Partial<Record<keyof typeof S, number>> = { gs: 1150, camp: 1300, trace: 700, held: 900, dpp: 300, own: 500, bit: 500, blade: 300, alb: 300 };

    /* ── names and clickable parts ── */
    const REC = { on: shell, id: 'receptor', color: COLOR.rec }, SEM = { on: sema, id: 'semaglutide', color: COLOR.pep }, zero = v(0, 0, 0), HERE = v(-6, -6, 2);
    const TAGS: Tag[] = [
      { step: 0, text: '司美格魯肽', sub: 'GLP-1 藥的一種', ...SEM, at: zero, go: [-0.3, -0.04], tall: [0.16, -0.13] },
      { step: 0, text: 'GLP-1 受體', ...REC, at: v(0, 0.5, 2), go: [-0.32, 0.12] },
      { step: 0, text: 'G 蛋白', sub: '在細胞裡等著', on: rest, id: 'g-protein', color: COLOR.ga, at: zero, go: [0.3, 0.06], tall: [-0.32, 0.16] },
      { step: 0, text: '細胞膜', at: v(8, 0, 1.4), go: [0.24, -0.24], tall: [0.1, -0.2] },
      { step: 1, text: '蓋子', sub: '在膜外', on: lid, id: 'receptor', color: COLOR.lid, at: zero, go: [-0.36, -0.1] },
      { step: 1, text: '七條螺旋', sub: '來回穿過膜', ...REC, at: v(0.6, -0.4, 1.8), go: [0.44, 0.16] },
      { step: 1, text: '細胞膜', at: v(-4.4, 0, 1.4), go: [-0.24, 0.26], tall: [-0.02, 0.3] },
      { step: 2, text: '司美格魯肽', ...SEM, at: zero, go: [-0.4, -0.12], tall: [-0.36, -0.2] },
      { step: 2, text: '蓋子掀開', on: lid, id: 'receptor', color: COLOR.lid, at: zero, go: [0.36, -0.1] },
      { step: 2, text: '口袋', sub: '頭端插到底', ...SEM, color: COLOR.rec, at: cast.point('sema', 'head'), go: [0.36, 0.16] },
      { step: 2, text: '脂肪酸', on: acyl, id: 'semaglutide', color: COLOR.link, at: cast.point('acyl', 'fat'), go: [-0.2, 0.2] },
      { step: 3, text: '第六條螺旋往外擺', on: helices, id: 'receptor', color: COLOR.glow, at: cast.point('helices', 'tip'), go: [-0.42, -0.1] },
      { step: 3, text: 'G 蛋白', sub: '接上來', on: gs, id: 'g-protein', color: COLOR.ga, at: zero, go: [0.34, 0.2], tall: [0.4, 0.1] },
      { step: 3, text: '原來在這裡', on: helices, at: cast.point('helices', 'before'), go: [0.3, 0] },
      { step: 3, text: 'cAMP', sub: '細胞裡的傳話分子', at: flights.reduce((a, f) => (f.to.distanceTo(HERE) < a.distanceTo(HERE) ? f.to : a), flights[0]!.to), go: [-0.12, 0.1], tall: [0, 0.1], color: COLOR.glow },
      { step: 4, text: 'DPP-4', sub: '剪胜肽的酵素', on: dpp, id: 'dpp4', color: COLOR.dpp, at: cast.point('dpp4', 'at').add(v(-1.6, -1.5, 2)), go: [-0.24, 0.12] },
      { step: 4, text: '從這裡剪斷', on: own, id: 'dpp4', color: COLOR.blade, at: cast.point('glp1', 'cut'), go: [-0.36, -0.18], tall: [-0.24, -0.26] },
      { step: 4, text: '天然的 GLP-1', on: own, color: COLOR.own, at: cast.point('glp1', 'body'), go: [0.24, -0.16] },
      { step: 4, text: '第 8 位換掉', sub: 'DPP-4 很難剪', ...SEM, color: COLOR.swap, at: cast.point('sema', 'p8'), go: [-0.12, 0.16] },
      { step: 4, text: '第 26 位接脂肪酸', ...SEM, color: COLOR.link, at: cast.point('acyl', 'link'), go: [0.1, 0.16] },
      { step: 4, text: '司美格魯肽', sub: '綠色是改過的地方', ...SEM, at: zero, go: [0.26, -0.12] },
      { step: 5, text: '白蛋白', sub: '血液裡的搬運工', on: alb, id: 'albumin', color: COLOR.alb, at: v(1.5, 2.4, 1), go: [0.34, -0.1] },
      { step: 5, text: '脂肪酸', sub: '卡進白蛋白', on: held, id: 'semaglutide', color: COLOR.fat, at: cast.point('acyl-held', 'fat'), go: [0.34, 0.16] },
      { step: 5, text: '司美格魯肽', ...SEM, at: zero, go: [-0.26, 0.12] },
      { step: 6, text: 'GIP 受體', on: gipr, id: 'gipr', color: COLOR.gip, at: cast.point('gipr', 'lid'), go: [-0.24, -0.12], tall: [-0.06, -0.2] },
      { step: 6, text: 'tirzepatide', sub: '兩種受體都接', on: tirz[1]![0]!, id: 'tirzepatide', color: COLOR.pep, at: zero, go: [-0.2, -0.38], tall: [-0.02, -0.34] },
      { step: 6, text: 'GLP-1 受體', ...REC, at: v(0.3, -1, 1.8), go: [0.12, 0.26], tall: [-0.16, 0.26] },
      { step: 6, text: 'GLP-1 受體', on: oral, id: 'receptor', color: COLOR.rec, at: v(0.6, -1, 1.8), go: [0.12, 0.26], tall: [-0.02, 0.26] },
      { step: 6, text: 'orforglipron', sub: '小分子', on: orfo, id: 'orforglipron', color: COLOR.pep, at: zero, go: [0.12, -0.36], tall: [0, -0.46] },
      { step: 7, text: '大腦', sub: '比較早覺得飽', on: body, at: cast.point('brain', 'mid'), go: [-0.3, -0.04], color: COLOR.brain },
      { step: 7, text: '胃', sub: '排空變慢', on: body, at: cast.point('stomach', 'mid'), go: [0.24, -0.2], color: COLOR.stomach },
      { step: 7, text: '胰臟', sub: '血糖高時放胰島素', on: body, at: cast.point('pancreas', 'mid'), go: [-0.2, -0.27], tall: [-0.26, -0.12], color: COLOR.pancreas },
      { step: 7, text: '噁心、嘔吐', sub: '常見的副作用', on: body, at: cast.point('gut', 'mid').add(v(1, 3, 1.4)), go: [0.28, 0.06], color: COLOR.gut },
      { step: 7, text: '同一種受體', ...REC, on: body, at: v(10.4, 10, 4), go: [0.2, -0.16], tall: [0, -0.24] },
    ];
    const callouts = new Callouts(ctx, TAGS, {
      receptor: { on: shell, at: v(0, 2, 0), parts: [[shell, S.shell], [helices, S.helices], [lid, S.lid], [oral, S.oral]], color: COLOR.rec, link: '看基因頁 →' },
      semaglutide: { on: sema, at: zero, parts: [[sema, S.sema], [acyl, S.acyl], [held, S.held]], color: COLOR.pep, link: '看藥物頁 →' },
      'g-protein': { on: gs, at: zero, parts: [[gs, S.gs], [rest, S.rest]], color: COLOR.ga },
      dpp4: { on: dpp, at: cast.point('dpp4', 'at'), parts: [[dpp, S.dpp]], color: COLOR.dpp },
      albumin: { on: alb, at: zero, parts: [[alb, S.alb]], color: COLOR.alb },
      gipr: { on: gipr, at: v(0, 3, 0), parts: [[gipr, S.gipr]], color: COLOR.gip },
      tirzepatide: { on: tirz[1]![0]!, at: zero, parts: tirz.flat().map((o, i) => [o, i % 2 ? S.tirzAcyl : S.tirz] as const), color: COLOR.pep, link: '看藥物頁 →' },
      orforglipron: { on: orfo, at: zero, parts: [[orfo, S.orfo]], color: COLOR.pep, link: '看藥物頁 →' },
    });

    let step = ctx.step, first = true;
    return {
      update: () => { acyl.position.copy(sema.position); acyl.quaternion.copy(sema.quaternion); return cast.frame(); },
      setStep: (i) => {
        const L = LOOKS[i]!, fog = clay.shared.uFog.value, f = fog.toArray(), to = fogOf(i, ctx.size.portrait), cut = first ? { duration: 0 } : {};
        const was = { grow: sheet.grow, glass: S.shell.glass, m: S.helices.morph.toArray(), g: [sheet.gate(1).w, sheet.gate(2).w], swap: S.sema.mark.x, helix: S.helices.mark.x }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
        step = i; first = false; ctx.tween.cancelAll();
        ctx.tween.run((k) => {
          fog.set(mix(f[0], to[0]!, k), mix(f[1], to[1]!, k)); sheet.grow = mix(was.grow, L.grow, k); S.shell.glass = mix(was.glass, L.glass, k); S.sema.mark.setScalar(mix(was.swap, L.mark[0], k)); S.helices.mark.x = mix(was.helix, L.mark[1], k);
          for (const n of [0, 1] as const) sheet.gate(n + 1).w = mix(was.g[n]!, L.gates[n], k);
        }, { duration: 1100, ...cut });
        ctx.tween.run((k) => { for (const s of [S.shell, S.helices]) { s.morph.x = mix(was.m[0], L.morph[0], k); s.morph.y = mix(was.m[1], L.morph[1], k); } }, { duration: 1300, delay: 200, ...cut });
        if (i === 3) S.rest.fade = 1; // it stands ready outside the picture
        const l = L.shut ? LID.shut : LID.open; cast.move(lid, l.p, l.q, 1300); cast.move(sema, L.sema.p, L.sema.q, 1700); cast.move(rest, L.rest.p, L.rest.q, 1300);
        for (const k of Object.keys(S) as (keyof typeof S)[]) cast.fade(S[k], L.on[k] ?? 0, L.on[k] ? LATE[k] : i === 3 && k === 'rest' ? 1300 : 0);
        if (i === 4) { bit.position.copy(BIT); ctx.tween.run((k) => { bit.position.lerpVectors(BIT, LOOSE, k); }, { duration: 900, delay: 1700 }); } // DPP-4 cuts
        if (i === 3) ctx.tween.run(spray, { duration: 2400, delay: 1300 });
        void ctx.setPose(pose(i, ctx.size.portrait), { duration: 1200, ...cut });
        callouts.show(i, cut.duration === 0 ? 0 : i === 2 || i === 3 ? 1600 : 800);
      },
      onPalette: (p) => { clay.apply(p.theme); callouts.apply(p.theme); },
      home: () => pose(step, ctx.size.portrait),
    };
  },
});
