/**
 * cell-cutaway — a cell cut open, and where medicines act in it. The organelles are sculpted, the molecules come from real structures
 * (public/models/cell-cutaway.glb, built by scripts/illustrations/scenes/cell-cutaway.mjs). 1 unit = 0.25 micrometres; x right, y up, z towards the
 * reader. Everything stands in its place in one cell and each step flies to a part of it; molecules are enlarged, each group by its own factor.
 * Crowds of small things (lipids, ribosomes, chromatin, microtubules) are balls of two triangles each (kit/membrane.ts, Heads).
 * A step is described completely by SHOTS, ON and TAGS, so any jump between steps lands in the same picture.
 */
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three';
import json from './meta.json';
import { defineScene, type CameraPose } from '../../core/types';
import { Callouts, type Tag } from '../../kit/callouts';
import { Cast, pivot, type V3 } from '../../kit/cast';
import { Clay, type Pair, type Skin } from '../../kit/clay';
import { Heads, Tails } from '../../kit/membrane';
import { Strands } from '../../kit/strands';

/** [light theme, dark theme]; the same colours as the 2D drawings rna-medicines, gene-delivery and scale-journey */
const COLOR = {
  head: ['#ffb3ca', '#d2708f'], inner: ['#ffc3d4', '#a04c70'], deep: ['#d99ad0', '#4a2458'], lining: ['#f0a9c2', '#6e3352'], tail: ['#fff0dc', '#9a7a70'],
  env: ['#a795ea', '#8a72dc'], envIn: ['#cfc3fa', '#4f3f98'], ring: ['#7d66cf', '#b09cf5'], dna: ['#8763e0', '#9a78f0'], dna2: ['#5f78ee', '#6f8cff'], nucleolus: ['#5a3aa8', '#7a55d0'], nucleolus2: ['#7d57c8', '#a583f0'],
  er: ['#7fc6cc', '#4c9aa4'], erIn: ['#dff3f1', '#1f4c55'], ribo: ['#8f74dc', '#a98cf2'], riboLow: ['#c9b6f6', '#d3c2ff'], golgi: ['#f0b843', '#dca63a'], golgi2: ['#ffd98a', '#f5cf80'],
  mito: ['#de5f2c', '#e06a36'], fold: ['#ffb184', '#ffa878'], room: ['#a83d22', '#5c2416'], knob: ['#ffe2bf', '#ffdcb0'], lyso: ['#a9cf72', '#83ab54'], lysoIn: ['#e8f5cf', '#33451f'], scrap: ['#c79ad6', '#93649f'], bubble: ['#8fd0b8', '#5f9f8a'],
  tube: ['#d8c7dc', '#7d6490'], tube2: ['#efe4f0', '#a48bb8'], barrel: ['#7fd6b4', '#6cc9a6'], actin: ['#e58aa2', '#8f4a68'],
  drug: ['#1f9ccf', '#2fb0ea'], drug2: ['#9be0fa', '#8fdcf8'], her2: ['#ee6f9d', '#e8649a'], glp1r: ['#b04a86', '#cc62a4'], egfr: ['#f09a5e', '#e8955a'], abl: ['#e8b45a', '#d9a64e'], glow: ['#ffb81f', '#ffc93f'],
  cas: ['#eee6ff', '#cfc0f7'], rna: ['#ff8a2e', '#ff9f3f'], grey: ['#a896bc', '#8f80a6'], aav: ['#1c9a7a', '#17906f'], aav2: ['#b4f0d6', '#93e2c8'], gift: ['#17b384', '#3fd8a6'], parp: ['#ffd9b4', '#e2a878'], ago: ['#f7a9b8', '#c9788a'], chain: ['#f0709c', '#ff86ad'], lipid: ['#ffd27a', '#e8b45a'], endo: ['#ffc4ae', '#dd9480'], cftr: ['#fff1d8', '#ecd6b0'], sugar: ['#fff0d8', '#e8d2ae'],
  low: ['#fbdfe8', '#260d26'], mid: ['#fcfafc', '#0b0b1c'], high: ['#dcebf6', '#0c2338'],
} satisfies Record<string, Pair>;

type Shot = readonly [eye: V3, at: V3];
const FOV = 30;
/** camera for wide stages and for tall ones (phones, distances as they are); fog: where the picture starts to dissolve and where it is gone, in camera distances */
const SHOTS: readonly { wide: Shot; tall: Shot; fog: readonly [number, number] }[] = [
  { wide: [[-34, 45, 118], [0, 3, 0]], tall: [[-38, 50, 150], [0, 0, 0]], fog: [1.02, 1.9] },
  { wide: [[-2, 45, 31], [6, 29.6, -1]], tall: [[2, 50, 42], [7, 28, 0]], fog: [1.1, 2] },
  { wide: [[-27, 28, 40], [-8.4, 6.4, 1]], tall: [[-30, 28, 52], [-7, 5, 0]], fog: [1.1, 2] },
  { wide: [[-3, 28, 50], [7.6, 9, 3]], tall: [[-6, 32, 78], [8.6, 9, 3]], fog: [1.1, 2] },
  { wide: [[13, 2, 50], [17, -10.4, 1]], tall: [[12, 4, 72], [16.4, -9.6, 1]], fog: [1.1, 2] },
  { wide: [[-28, -2, 27], [-20.4, -13, 3]], tall: [[-28, -2, 32], [-21, -13, 3]], fog: [1.2, 2.4] },
  { wide: [[3, -10, 38], [3.4, -21, 5]], tall: [[2, -8, 60], [3.6, -20.4, 5]], fog: [1.1, 2] },
  { wide: [[-17, 31, 42], [-12.4, 20.4, 2]], tall: [[-19, 34, 59], [-11.4, 19.6, 2]], fog: [1.1, 2] },
  { wide: [[-35, 48, 125], [0, 5.4, 0]], tall: [[-38, 52, 152], [0, 2, 0]], fog: [1.02, 1.9] },
];
const shot = (i: number, tall: boolean): Shot => SHOTS[i]![tall ? 'tall' : 'wide'];
const pose = (i: number, tall: boolean): CameraPose => ({ position: shot(i, tall)[0], target: shot(i, tall)[1], fov: FOV });
const far = (i: number, tall: boolean): number => { const [p, t] = shot(i, tall); return Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z), of = (p: V3) => v(...p), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const at = (p: Vector3, q = new Quaternion(), s = 1) => new Matrix4().compose(p, q, v(s, s, s));
/** evenly spread directions on a ball */
const fib = (n: number, out: (d: Vector3, i: number) => void) => { const d = v(0, 0, 0); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; out(d.set(r * Math.cos(a), y, r * Math.sin(a)), i); } };

/* ── the shape of the cell, as in the build script ── */
const HALF = v(34, 30.5, 30), THICK = 1.75;
const wall = (d: Vector3) => (1 + 0.022 * Math.sin(4.3 * d.x + 1) * Math.sin(3.7 * d.y + 2.1) * Math.cos(3.1 * d.z)) / Math.hypot(d.x / HALF.x, d.y / HALF.y, d.z / HALF.z);
/** the cut: everything nearer to the reader is taken away; the lower wall is left a little higher, like the rim of a bowl */
const front = (_x: number, y: number) => 1 + 0.28 * Math.max(0, -y - 4);
const out = (p: Vector3) => v(p.x / HALF.x ** 2, p.y / HALF.y ** 2, p.z / HALF.z ** 2).normalize();
/** point of the membrane in the direction `a` (radians, seen from the front) at the depth z */
const rim = (a: number, z?: number) => { const p = v(30 * Math.cos(a), 30 * Math.sin(a), 0); for (let i = 0; i < 7; i++) { const Z = z ?? front(p.x, p.y), r = Math.hypot(p.x, p.y), R = wall(v(p.x, p.y, Z).normalize()); p.multiplyScalar(Math.sqrt(Math.max(1, R * R - Z * Z)) / r); p.z = Z; if (i < 6) p.z = 0; } return p; };

export default defineScene({
  json,
  meta: {
    camera: { ...pose(0, false), near: 1, far: 900, minDistance: 14, maxDistance: 320, minPolar: 0.05, maxPolar: 3, portrait: { target: SHOTS[0]!.tall[1] } },
    controls: 'orbit',
    loop: 'demand',
    budget: { calls: 100, tris: 260_000 },
  },

  async create(ctx) {
    const clay = new Clay(COLOR), cast = await Cast.load(ctx, '/models/cell-cutaway.glb', clay), low = ctx.quality === 'low', high = ctx.quality === 'high', rnd = ctx.rng;
    clay.room = 40;
    const S = {
      env: clay.skin({ color: COLOR.env, tint: COLOR.envIn }), nucleolus: clay.skin({ color: COLOR.nucleolus, tint: COLOR.nucleolus2 }), er: clay.skin({ color: COLOR.er, tint: COLOR.erIn }), golgi: clay.skin({ color: COLOR.golgi, tint: COLOR.golgi2 }),
      mito: clay.skin({ color: COLOR.mito, tint: COLOR.fold, spot: COLOR.room }), mitos: clay.skin({ color: COLOR.mito, tint: COLOR.fold, spot: COLOR.room }), beans: clay.skin({ color: COLOR.mito }), lyso: clay.skin({ color: COLOR.lyso, tint: COLOR.lysoIn }), scraps: clay.skin({ color: COLOR.scrap }), sacs: clay.skin({ color: COLOR.lyso }),
      barrel: clay.skin({ color: COLOR.barrel }), actin: clay.skin({ color: COLOR.actin }),
    };
    S.mito.mark.x = S.mitos.mark.x = 1; for (const s of Object.values(S)) s.stay = 1;
    const lod = (n: string) => (low ? `${n}-lo` : n);

    /* ── the membrane: two layers of lipids, the tails show where it is cut. It is laid in patches, because the reader sees either their outside or their inside ── */
    interface Leaf { balls: number[]; ups: number[]; deep: number[] }
    const gap = low ? 1.7 : high ? 0.72 : 0.92, leaf = (): Leaf => ({ balls: [], ups: [], deep: [] }), sides: { d: Vector3; faces: readonly [Leaf, Leaf]; h?: Heads[] }[] = []; fib(low ? 14 : 22, (d) => { if (d.z < 0.45) sides.push({ d: d.clone(), faces: [leaf(), leaf()] }); });
    const lipid = ([a, b]: readonly [Leaf, Leaf], p: Vector3, n: Vector3) => { const r = gap * 0.6 * rnd.range(0.88, 1.12), k = rnd.range(-0.12, 0.12); for (const [L, h, s] of [[a, k, 1], [b, -THICK - k, -1]] as const) { L.balls.push(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h, s > 0 ? r : r * 0.94); L.ups.push(n.x * s, n.y * s, n.z * s); L.deep.push(Math.min(1, Math.max(0, (2 - p.z) / 26))); } };
    fib(Math.round((4 * Math.PI * 31.4 ** 2) / (gap * gap * 0.9)), (d) => { const p = d.clone().multiplyScalar(wall(d)); if (p.z < front(p.x, p.y) - gap * 0.55) lipid(sides.reduce((a, b) => (b.d.dot(d) > a.d.dot(d) ? b : a)).faces, p, out(p)); });
    const edge = [leaf(), leaf()] as const, roots: number[] = [], runs: number[] = [];
    for (let a = 0, i = 0; a < 2 * Math.PI; i++) {
      const p = rim(a), n = out(p); if (i % (high ? 2 : low ? 1 : 3) === 0) lipid(edge, p, n);
      for (const z of [0, -0.45]) { const q = p.clone().addScaledVector(n, -0.12); q.z += z - 0.1 * rnd(); roots.push(q.x, q.y, q.z); runs.push(-n.x, -n.y, -n.z); q.addScaledVector(n, 0.24 - THICK); roots.push(q.x, q.y, q.z); runs.push(n.x, n.y, n.z); }
      a += (low ? 0.9 : 0.4) / Math.hypot(p.x, p.y);
    }
    const lay = ([a, b]: readonly [Leaf, Leaf]) => [new Heads(clay, a.balls, a.ups, COLOR.head), new Heads(clay, b.balls, b.ups, COLOR.inner, [COLOR.deep, b.deep])].map((h) => { ctx.scene.add(h.mesh); return h; });
    lay(edge); for (const s of sides) s.h = lay(s.faces); ctx.scene.add(new Tails(clay, roots, runs, COLOR.tail, THICK / 2 - 0.1, 2).mesh);
    // a thin lining between the two layers: without it the inside shines through between the lipids
    const lining = new Mesh(new BufferGeometry(), clay.skin({ color: COLOR.lining })); { const P: number[] = [], U: number[] = [], I: number[] = [], A = low ? 24 : 40, R = low ? 8 : 12, d = v(0, 0, 0); for (let i = 0; i <= A; i++) { const a = (i / A) * 2 * Math.PI, e = rim(a), top = Math.acos(-(e.z - 0.8) / e.length()); for (let j = 0; j <= R; j++) { const t = (top * j) / R; d.set(Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), -Math.cos(t)); d.multiplyScalar(wall(d)); const n = out(d); d.addScaledVector(n, -THICK / 2); P.push(d.x, d.y, d.z); U.push(n.x, n.y, n.z); if (i && j) { const k = i * (R + 1) + j, l = k - R - 1; I.push(k, l, k - 1, k - 1, l, l - 1); } } } const g = lining.geometry; g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(U, 3)); g.setIndex(I); clay.plain(g); (lining.material as Skin).side = DoubleSide; lining.raycast = () => {}; ctx.scene.add(lining); }
    const look = v(0, 0, 0), turnMembrane = () => { lining.visible = clay.room > 10; for (const { d, h } of sides) { const f = look.copy(ctx.camera.position).addScaledVector(d, -28).normalize().dot(d); h![0]!.mesh.visible = f > -0.5; h![1]!.mesh.visible = f < 0.5; } };

    /* ── the nucleus ── */
    const NUC = of(cast.info('nucleus')), CUT = v(-0.42, 0.6, 0.68).normalize(), nucleus = cast.actor(S.env, [lod('envelope')]), nucleolus = cast.actor(S.nucleolus, ['nucleolus']);
    clay.shadow(nucleus, [[NUC.x, NUC.y, NUC.z, 11]], S.env, S.nucleolus);
    { // chromatin: beads on threads, one winding thread per chromosome; every pore is a ring of eight
      const B: number[] = [], U: number[] = [], M: number[] = [], big = low ? 0.62 : 0.47, step = big * 1.32, each = low ? 20 : high ? 120 : 72, p = v(0, 0, 0), d = v(0, 0, 0), c = v(0, 0, 0);
      fib(98, (dir, k) => {
        c.copy(dir).multiplyScalar(9.4 * Math.cbrt((k * 0.618) % 1)); if (c.dot(CUT) > 2.6) return; p.copy(c); d.set(rnd.range(-1, 1), rnd.range(-1, 1), rnd.range(-1, 1)).normalize(); const tint = (k * 0.382) % 1;
        for (let i = 0; i < each; i++) {
          d.x += rnd.range(-0.7, 0.7); d.y += rnd.range(-0.7, 0.7); d.z += rnd.range(-0.7, 0.7); if (p.distanceTo(c) > 2.6) d.addScaledVector(c.clone().sub(p), 0.12); d.normalize(); p.addScaledVector(d, step);
          const r = p.length(), h = p.dot(CUT); if (r > 10.2) p.multiplyScalar(10.2 / r); if (h > 3.1) p.addScaledVector(CUT, 3.1 - h); B.push(NUC.x + p.x, NUC.y + p.y, NUC.z + p.z, big * rnd.range(0.9, 1.1)); const n = p.clone().addScaledVector(c, -1).normalize().addScaledVector(CUT, 0.9).normalize(); U.push(n.x, n.y, n.z); M.push(tint);
        }
      });
      ctx.scene.add(new Heads(clay, B, U, COLOR.dna, [COLOR.dna2, M]).mesh);
      const P: number[] = [], Q: number[] = [], a = v(0, 0, 0), b = v(0, 0, 0); for (const w of cast.info<V3[]>('pores')) { const n = of(w); a.set(-n.z, 0, n.x).normalize(); b.crossVectors(n, a); for (let i = 0; i < 8; i++) { const q = NUC.clone().addScaledVector(n, 12.2).addScaledVector(a, 0.82 * Math.cos((i * Math.PI) / 4)).addScaledVector(b, 0.82 * Math.sin((i * Math.PI) / 4)); P.push(q.x, q.y, q.z, 0.27); Q.push(n.x, n.y, n.z); } } ctx.scene.add(new Heads(clay, P, Q, COLOR.ring).mesh);
    }

    /* ── endoplasmic reticulum with its ribosomes, Golgi apparatus ── */
    const er = cast.actor(S.er, [lod('er')]), golgi = cast.actor(S.golgi, [lod('golgi')]), GOLGI = v(18.6, -10, 0.8);
    golgi.position.copy(GOLGI); golgi.quaternion.setFromUnitVectors(v(0, 1, 0), v(0.8, -0.42, 0.2).normalize()); golgi.scale.setScalar(0.94);
    clay.shadow(golgi, [[0, 0, 0, 5.4]], S.golgi);
    const dots: number[] = [], dotUp: number[] = [], dotTint: number[] = [], ribosome = (p: Vector3, n: Vector3) => { for (const [h, r, t] of [[0.1, 0.36, 0], [0.46, 0.27, 1]] as const) { dots.push(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h, r); dotUp.push(n.x, n.y, n.z); dotTint.push(t); } };
    { const L = cast.info<number[]>('ribosomes'); for (let i = 0; i < L.length; i += low ? 18 : 6) ribosome(v(L[i]!, L[i + 1]!, L[i + 2]!).divideScalar(20), v(L[i + 3]!, L[i + 4]!, L[i + 5]!).divideScalar(20)); }
    const bubbles: number[] = [], bubbleUp: number[] = [], bubble = (p: Vector3, r: number) => { bubbles.push(p.x, p.y, p.z, r); bubbleUp.push(0, 0.6, 0.8); };
    { // free ribosomes and small vesicles between the organelles
      const p = v(0, 0, 0), free = (q: Vector3, r: number) => q.distanceTo(NUC) > 13.4 + r && q.length() < wall(q.clone().normalize()) - 2.4 - r && q.distanceTo(GOLGI) > 8.5 && q.distanceTo(MITO) > 8 && !(q.distanceTo(NUC) < 22.4 && q.y < NUC.y - 2 && Math.abs(q.x + 2) < 20);
      const MITO = v(-21, -13, 3); for (let i = 0, n = 0, m = 0; i < 6000 && (n < (low ? 60 : 260) || m < (low ? 14 : 34)); i++) { p.set(rnd.range(-32, 32), rnd.range(-29, 29), rnd.range(-17, 5)); if (p.z > front(p.x, p.y)) continue; if (n < (low ? 60 : 260) && free(p, 0.4)) { ribosome(p, v(rnd.range(-1, 1), rnd.range(-1, 1), rnd.range(-1, 1)).normalize()); n++; } else if (free(p, 1.2)) { bubble(p, rnd.range(0.5, 1.15)); m++; } }
    }
    bubble(v(27.4, -13.4, 3.4), 1.05); ctx.scene.add(new Heads(clay, dots, dotUp, COLOR.ribo, [COLOR.riboLow, dotTint]).mesh, new Heads(clay, bubbles, bubbleUp, COLOR.bubble).mesh);

    /* ── mitochondria: one large and open, others smaller; lysosomes ── */
    const mito = cast.actor(S.mito, [lod('mito')]); mito.position.set(-21, -13, 3); mito.quaternion.copy(pivot(-0.22, 0.12, -0.92)); mito.scale.setScalar(1.02);
    clay.shadow(mito, [[-3.4, 0, -1, 2.8], [0, 0, -1, 2.8], [3.4, 0, -1, 2.8]], S.mito);
    { const K = cast.info<number[]>('knobs'), B: number[] = [], U: number[] = [], p = v(0, 0, 0); mito.updateMatrix(); for (let i = 0; i < K.length; i += 3) { p.set(K[i]!, K[i + 1]!, K[i + 2]!).divideScalar(50).applyMatrix4(mito.matrix); B.push(p.x, p.y, p.z, 0.13); U.push(-0.3, 0.4, 0.85); } if (!low) ctx.scene.add(new Heads(clay, B, U, COLOR.knob).mesh); }
    const place = ([x, y, z, turn, tip, s]: readonly number[]) => at(v(x!, y!, z!), pivot(0, tip!, turn!), s!);
    cast.copies(low ? S.beans : S.mitos, low ? 'bean' : 'mito-lo', ([[12, 22, -3.5, -0.4, -0.1, 0.52], [28, 3.5, -1.5, 1.35, -0.3, 0.5], [-27.5, 6, -1, 1.35, 0.3, 0.5], [-13.5, -22, 1.5, -0.25, 0, 0.5], [21, 18.5, -5, -0.7, -0.2, 0.46]] as const).slice(0, low ? 3 : 5).map(place));
    cast.copies(S.beans, 'bean', ([[-20, 17, -13, 0.8, 0.4, 0.5], [2, 24, -12, 0.1, 0.5, 0.5], [22, 10, -15, 1.1, -0.4, 0.55], [24, -8, -12, 1.9, 0.2, 0.5], [12, -22, -9, 0.4, 0.3, 0.5], [-12, -22, -10, -0.4, -0.4, 0.5], [-27, -6, -11, 1.3, 0.6, 0.48], [14, 2, -20, 0.2, 0.9, 0.5], [-4, 20, -18, -0.5, 0.2, 0.5], [28, -4, -5, 1.6, -0.2, 0.42]] as const).slice(0, low ? 4 : 10).map(place));
    const lyso = cast.actor(S.lyso, [lod('lysosome')]), scraps = cast.actor(S.scraps, ['scraps']), LYSO = v(1.4, -22.6, 5); for (const o of [lyso, scraps]) o.position.copy(LYSO);
    cast.copies(S.sacs, 'bubble', ([[-17, -23, 2, 1.3], [24, -20, 2, 1.5], [-30.5, -3, 0, 1.2], [17.5, 7, -3, 1.4], [-20, 21, -4, 1.3], [30, 11, -4, 1.1]] as const).slice(0, low ? 2 : 6).map(([x, y, z, s]) => at(v(x, y, z), pivot(x, y, z), s)));

    /* ── centrosome, microtubules, filaments under the membrane ── */
    const hub = v(5.2, 17.5, -1), centre = cast.actor(S.barrel, ['centrosome']); centre.position.copy(hub); if (!low) cast.actor(S.actin, ['actin']);
    { const B: number[] = [], U: number[] = [], M: number[] = [], seg = low ? 5 : 7, thick = 0.3, a = v(0, 0, 0), b = v(0, 0, 0), t = v(0, 0, 0), p = v(0, 0, 0), n = v(0, 0, 0);
      for (const [x, y, z, bend] of ([[-27, 12, -4, 7], [-13, 26, -7, 2], [16, 26, -8, 0], [29, 12, -7, -2], [31, -5, -9, -4], [18, -23, -13, -9], [-31, -3, -8, 12]] as const).slice(0, low ? 4 : 7)) {
        const e = v(x, y, z), m = hub.clone().lerp(e, 0.5), w = e.clone().sub(hub), side = v(-w.y, w.x, 0).normalize(), L = w.length() * 1.04, N = Math.round(L / (low ? 0.9 : 0.5)); m.addScaledVector(side, -bend);
        const q = (k: number, o: Vector3) => { o.copy(hub).multiplyScalar((1 - k) ** 2).addScaledVector(m, 2 * k * (1 - k)).addScaledVector(e, k * k).sub(NUC); return o.setLength(Math.max(13.2, o.length())).add(NUC); }; // round the nucleus, not through it
        for (let i = 2; i < N; i++) { q(i / N, p); q((i + 1) / N, t).sub(p).normalize(); a.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); b.crossVectors(t, a); for (let j = 0; j < seg; j++) { const h = (j / seg) * 2 * Math.PI + i * 0.16; n.copy(a).multiplyScalar(Math.cos(h)).addScaledVector(b, Math.sin(h)); B.push(p.x + n.x * thick, p.y + n.y * thick, p.z + n.z * thick, low ? 0.42 : 0.24); U.push(n.x, n.y, n.z); M.push(i % 2); } }
      }
      ctx.scene.add(new Heads(clay, B, U, COLOR.tube, [COLOR.tube2, M]).mesh);
    }

    /* ── where molecules stand ── */
    /** on the outer side of the membrane, upright; `sink` moves it into the cell */
    const perch = (deg: number, z: number | undefined, s: number, sink = 0, spin = 0) => { const p = rim((deg * Math.PI) / 180, z), n = out(p), x = v(n.y, -n.x, 0).normalize(), q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, n, x.clone().cross(n))); return { p: p.addScaledVector(n, -sink), q: q.multiply(pivot(0, spin, 0)), s }; };
    type Spot3 = ReturnType<typeof perch>; const M4 = (o: Spot3) => at(o.p, o.q, o.s), from = (o: Spot3, x: number, y: number, z: number) => v(x, y, z).multiplyScalar(o.s).applyQuaternion(o.q).add(o.p);
    const FACE = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(v(0.68, 0, 0.42).normalize(), CUT.clone().cross(v(0.68, 0, 0.42)).normalize(), CUT)), face = (x: number, y: number, z: number) => v(x, y, 3.4 + z).applyQuaternion(FACE).add(NUC); // on the cut of the nucleus
    const put = <O extends Object3D>(o: O, p: Vector3, q?: Quaternion, s = 1): O => { o.position.copy(p); if (q) o.quaternion.copy(q); o.scale.setScalar(s); return o; };
    const off = { opacity: 0 }, D = { color: COLOR.drug, tint: COLOR.drug2, spot: COLOR.glow, ...off };
    /** everything that belongs to a medicine shows only in its own step and in the last one; `play` brings it from where it comes from (0) to its place (1) */
    const acts: { on: string; skins: Skin[]; crowds: Heads[]; play?: (k: number) => void; k: number; ms: number }[] = [], act = (on: string, ms = 1500) => { const a = { on, skins: [] as Skin[], crowds: [] as Heads[], k: 1, ms } as (typeof acts)[number]; acts.push(a); return { a, skin: (c: { color: Pair; tint?: Pair; spot?: Pair }) => { const k = clay.skin({ ...c, ...off }); k.stay = 1; a.skins.push(k); return k; }, crowd: (h: Heads) => { h.grow = 0; a.crowds.push(h); ctx.scene.add(h.mesh); return h; } }; };
    const slide = (o: Object3D, a: Vector3, b: Vector3) => (k: number) => { o.position.lerpVectors(a, b, k); };
    /** a string of balls along points */
    const beads = (P: readonly Vector3[], r: number, B: number[], U: number[]) => { for (const p of P) { B.push(p.x, p.y, p.z, r); U.push(0, 0.5, 0.86); } };
    const curve = (K: readonly Vector3[], n: number) => Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * (K.length - 1), j = Math.min(K.length - 2, Math.floor(t)), x = t - j, g = (q: number) => K[Math.max(0, Math.min(K.length - 1, q))]!; return v(0, 0, 0).addScaledVector(g(j - 1), 0.5 * (-x + 2 * x * x - x ** 3)).addScaledVector(g(j), 0.5 * (2 - 5 * x * x + 3 * x ** 3)).addScaledVector(g(j + 1), 0.5 * (x + 4 * x * x - 3 * x ** 3)).addScaledVector(g(j + 2), 0.5 * (x ** 3 - x * x)); });
    /** single-stranded RNA or DNA along points, its letters standing off to one side */
    const thread = (P: readonly Vector3[], skin: Skin, r = 0.17, long = 0.62, up = v(0, 1, 0.3)) => { const s = new Strands(clay, [{ seq: 'a'.repeat(P.length) }], { line: skin, at: skin, cg: skin }, { seg: low ? 4 : 5, sub: low ? 1 : 2, rim: 4, r, wide: 0.13, plain: true }); s.set(0, P.flatMap((p, i) => { const t = p.clone().addScaledVector(up, long * (0.85 + 0.15 * Math.sin(i * 1.7))); return [p.x, p.y, p.z, t.x, t.y, t.z + 0.12 * Math.sin(i * 2.3)]; })); return cast.add(s.meshes[0]![0], skin); };
    /** a small bubble of lipids, opened towards the reader */
    const shell = (c: Vector3, R: number, open: number, B: number[], U: number[], size = 0.34) => fib(Math.round((4 * Math.PI * R * R) / (size * size * 2.3)), (d) => { if (d.x * -0.15 + d.y * 0.35 + d.z * 0.92 < open) { B.push(c.x + d.x * R, c.y + d.y * R, c.z + d.z * R, size); U.push(d.x, d.y, d.z); } });

    /* ── step 1: receptors in the membrane, an antibody and a peptide on them ── */
    const HER = perch(88, 0.2, 0.52), HER_B = perch(100, -5, 0.52, 0, 0.5), GLP = perch(66, 0.4, 0.58, THICK / 2), GLP_B = perch(54, -4, 0.58, THICK / 2, 1.4), herSkin = clay.skin({ color: COLOR.her2 }), glpSkin = clay.skin({ color: COLOR.glp1r });
    cast.copies(herSkin, lod('her2'), [HER, HER_B].map(M4)); cast.copies(glpSkin, lod('glp1r'), [GLP, GLP_B].map(M4));
    if (!low) { const crowd = ([[118, -9, 0], [70, -9, 1], [100, -14, 1], [82, -17, 0], [56, -14, 0], [38, -9, 1], [132, -16, 1], [20, -6, 0], [158, -7, 1], [174, -13, 0], [205, -5, 0], [232, -8, 1], [300, -7, 0], [330, -12, 1], [-8, -14, 0], [146, -4, 0]] as const).map(([a, z, k], i) => [k, M4(perch(a, z, 0.4, k ? THICK / 2 : 0, i * 1.9))] as const); for (const [k, n, s] of [[0, 'her2-lo', herSkin], [1, 'glp1r-lo', glpSkin]] as const) cast.copies(s, n, crowd.filter((c) => c[0] === k).map((c) => c[1])); }
    const one = act('18', 1700), abSkin = one.skin(D), pepSkin = one.skin(D), IGG = cast.point('igg', 'at'), SEMA = cast.point('sema', 'at'), igg = cast.copies(abSkin, lod('igg'), [HER, HER_B].map(M4)), sema = cast.copies(pepSkin, 'sema', [GLP, GLP_B].map(M4)), igg0 = new Matrix4(), sema0 = new Matrix4(), T = new Matrix4();
    igg.getMatrixAt(0, igg0); igg0.premultiply(M4(HER).invert()); sema.getMatrixAt(0, sema0); sema0.premultiply(M4(GLP).invert());
    one.a.play = (k) => { // the second of each stays afloat
      igg.setMatrixAt(0, T.compose(from(HER, IGG.x + 3 * (1 - k), IGG.y + 10 * (1 - k), 0), HER.q.clone().multiply(pivot(0, 0.5 * (1 - k), -0.7 * (1 - k))), v(HER.s, HER.s, HER.s)).multiply(igg0)); igg.setMatrixAt(1, T.compose(from(HER_B, -9, 17 + 3 * (1 - k), 6), HER.q.clone().multiply(pivot(0.5, 1.2, 0.9)), v(HER.s, HER.s, HER.s)).multiply(igg0));
      sema.setMatrixAt(0, T.compose(from(GLP, SEMA.x, SEMA.y + 7 * (1 - k), SEMA.z), GLP.q, v(GLP.s, GLP.s, GLP.s)).multiply(sema0)); sema.setMatrixAt(1, T.compose(from(GLP_B, 3, 12 + 3 * (1 - k), 4), GLP.q.clone().multiply(pivot(0.6, 2, 0.8)), v(GLP.s, GLP.s, GLP.s)).multiply(sema0)); igg.instanceMatrix.needsUpdate = sema.instanceMatrix.needsUpdate = true;
    };

    /* ── step 2: Cas9 at work, a gene brought by AAV, olaparib on PARP-1 ── */
    const two = act('28', 1700), CAS = { p: face(3.8, 4, 2.2), s: 0.56 }, PARP = { p: face(2.4, -4.8, 2.2), s: 0.7 }, casSkin = two.skin({ color: COLOR.cas }), cas = put(cast.actor(casSkin, [lod('cas9')]), CAS.p, FACE, CAS.s); put(cast.actor(two.skin({ color: COLOR.rna }), ['cas9-rna']), CAS.p, FACE, CAS.s); put(cast.actor(two.skin({ color: COLOR.dna, tint: COLOR.dna2 }), ['cas9-dna']), CAS.p, FACE, CAS.s);
    const parpSkin = two.skin({ color: COLOR.parp }), parp = put(cast.actor(parpSkin, [lod('parp')]), PARP.p, FACE, PARP.s); put(cast.actor(two.skin({ color: COLOR.dna, tint: COLOR.dna2 }), ['parp-dna']), PARP.p, FACE, PARP.s); const olaSkin = two.skin(D), OLA = cast.point('olaparib', 'at').multiplyScalar(PARP.s).applyQuaternion(FACE).add(PARP.p), ola = put(cast.actor(olaSkin, ['olaparib']), OLA, FACE, PARP.s * 1.35);
    const capSkin = two.skin({ color: COLOR.aav, tint: COLOR.aav2 }), TRAIL = [v(-31.5, 27, 8), v(-24.5, 19.5, 6), v(-18.6, 13.2, 3.6)], caps = cast.copies(capSkin, lod('aav'), TRAIL.map((p) => at(p))), cap0 = new Matrix4(); caps.getMatrixAt(0, cap0); cap0.premultiply(at(TRAIL[0]!).invert());
    const RING = face(-5.2, 0.6, 1.7); { const B: number[] = [], U: number[] = [], n = 96; for (let i = 0; i < n; i++) for (const o of [0, 2.6]) { const a = (i / n) * 2 * Math.PI, h = a * 11 + o, R = 2.7 + 0.42 * Math.cos(h) + 0.2 * Math.sin(3 * a), p = v(R * Math.cos(a), R * Math.sin(a), 0.42 * Math.sin(h)).applyQuaternion(FACE).add(RING); B.push(p.x, p.y, p.z, 0.2); U.push(-0.4, 0.6, 0.7); } two.crowd(new Heads(clay, B, U, COLOR.gift)); }
    clay.shadow(cas, [[0, 0, 0, 3]], casSkin); clay.shadow(parp, [[0, 0, 0, 2.6]], parpSkin, olaSkin);
    two.a.play = (k) => { TRAIL.forEach((p, i) => caps.setMatrixAt(i, at((i ? TRAIL[i - 1]! : v(-37, 33, 10)).clone().lerp(p, k), pivot(0.4 + i, k + i, i), 0.15).multiply(cap0))); caps.instanceMatrix.needsUpdate = true; ola.position.copy(OLA).addScaledVector(CUT, 5 * (1 - k)); };

    /* ── step 3: a vaccine's messenger RNA is read, another one is cut, a third is spliced ── */
    const three = act('38', 1500), rnaSkin = three.skin({ color: COLOR.rna }), LNP = v(23.5, 15.5, 2.5), key = [LNP.clone().add(v(-0.6, 0.2, 1.4)), v(20.4, 13.2, 5), v(17, 13.4, 5.2), v(13.4, 12.4, 5.2), v(9.8, 12, 5), v(6.6, 11, 5.4)];
    thread(curve(key, 46), rnaSkin, 0.18, -0.6); const riboSkin = three.skin({ color: COLOR.ribo, tint: COLOR.riboLow }), READ = [0.34, 0.56, 0.78].map((t) => curve(key, 101)[Math.round(t * 100)]!), readers = cast.copies(riboSkin, high ? 'ribo' : 'ribo-lo', READ.map((p, i) => at(p, pivot(0.15, Math.PI - 0.25, 0.08 * i), 0.14)));
    { const B: number[] = [], U: number[] = []; READ.forEach((p, i) => { const q = p.clone().add(v(0.2, 1.5, 0.5)), d = v(0.2, 1, 0.3), L: Vector3[] = []; for (let j = 0; j < 9 + i * 9; j++) { L.push(q.clone()); d.add(v(rnd.range(-0.9, 0.9), rnd.range(-0.8, 0.8), rnd.range(-0.5, 0.7))).normalize(); if (q.y > p.y + 3.6) d.y -= 0.7; q.addScaledVector(d, 0.34); } beads(L, 0.25, B, U); }); three.crowd(new Heads(clay, B, U, COLOR.chain)); }
    { const B: number[] = [], U: number[] = [], E: number[] = [], F: number[] = []; for (const [c, R] of [[LNP, 2], [v(35, 23, 5), 2]] as const) shell(c, R, c === LNP ? 0.55 : 2, B, U, 0.26); shell(LNP, 3.1, 0.42, E, F, 0.36); three.crowd(new Heads(clay, B, U, COLOR.lipid)); three.crowd(new Heads(clay, E, F, COLOR.endo)); thread(curve([[0.8, -0.6, 0.4], [-0.7, 0.9, 0.5], [0.9, 0.6, 1], [-0.9, -0.5, 1], [0.3, -0.9, 1.4], [-0.6, 0.2, 1.5]].map(([x, y, z]) => LNP.clone().add(v(x!, y!, z!))), 26), rnaSkin, 0.18, 0.3); }
    // Argonaute with the guide from inclisiran: the messenger RNA parts in the middle
    const AGO = v(14.5, 4.6, 6), agoQ = pivot(0.1, -0.5, 0.05), agoSkin = three.skin({ color: COLOR.ago }), ago = put(cast.actor(agoSkin, [lod('ago')]), AGO, agoQ, 0.6), cutL = thread(curve([v(4.9, 6.4, 4.6), v(7.6, 6.9, 5.6), v(10.2, 5.6, 6.2), v(13.4, 5.2, 7.4)], 24), rnaSkin, 0.18, 0.5), cutR = thread(curve([v(15.4, 4.9, 7.4), v(18.6, 4.4, 6.4), v(21.4, 5.6, 5.6), v(24, 5, 5)], 24), rnaSkin, 0.18, 0.5);
    const asoSkin = three.skin(D); let aso!: Object3D; { const L = curve([[-5.4, 1.2, 1.5], [-2.4, 2.4, 1.9], [1.2, 1.3, 1.9], [5, 2.4, 1.9], [8.6, 1.4, 1.5]].map(([x, y, z]) => face(x!, y!, z!)), 61), grey = three.skin({ color: COLOR.grey }); thread(L.slice(0, 15), rnaSkin, 0.24, 0.8, CUT); thread(L.slice(14, 29), grey, 0.18, 0.7, CUT); thread(L.slice(28, 36), rnaSkin, 0.24, 0.8, CUT); thread(L.slice(35, 50), grey, 0.18, 0.7, CUT); thread(L.slice(49), rnaSkin, 0.24, 0.8, CUT); aso = thread(L.slice(36, 48).map((p) => p.clone().addScaledVector(CUT, 1.5)), asoSkin, 0.27, -0.7, CUT); }
    put(cast.actor(three.skin(D), ['guide']), AGO, agoQ, 0.6);
    three.a.play = (k) => { cutL.position.x = -0.9 * k; cutR.position.x = 0.9 * k; cutR.position.y = -0.4 * k; };

    /* ── step 4: CFTR on its way from the endoplasmic reticulum to the membrane, with the three drugs on it ── */
    const four = act('48', 1900), cfSkin = four.skin({ color: COLOR.cftr }), cfDrug = four.skin({ color: COLOR.drug }), HOME = perch(-31, undefined, 0.62, THICK / 2), WAY = [v(6.6, -15.4, 6), v(12, -16.4, 6), v(26.4, -9.8, 4.4)], rider = (p: Vector3, a: number) => ({ p: p.clone().add(v(Math.cos(a), Math.sin(a), 0.35).multiplyScalar(1.6)), q: pivot(0.25, 0, a - Math.PI / 2), s: 0.42 }), RIDE = [rider(WAY[1]!, 2), rider(WAY[2]!, 1.2)], cf = cast.copies(cfSkin, lod('cftr'), [HOME, ...RIDE].map(M4)), cfd = cast.copies(cfDrug, 'cftr-drug', [HOME, ...RIDE].map(M4)), vesSkin = four.skin({ color: COLOR.bubble }), ves = cast.copies(vesSkin, 'bubble', WAY.map((p) => at(p)));
    const own = [cf, cfd, ves].map((m, i) => { const A = new Matrix4(); m.getMatrixAt(0, A); return A.premultiply((i < 2 ? M4(HOME) : at(WAY[0]!)).invert()); });
    four.a.play = (k) => { const back = [v(4.4, -12.6, 4.4), v(6.6, -15.4, 6), v(22.6, -8.6, 4)]; WAY.forEach((p, i) => { const q = back[i]!.clone().lerp(p, k); ves.setMatrixAt(i, at(q, pivot(i, i, 0), i ? 1.9 : 1.5).multiply(own[2]!)); if (i) for (const [m, o] of [[cf, own[0]!], [cfd, own[1]!]] as const) { const r = RIDE[i - 1]!; m.setMatrixAt(i, M4({ ...r, p: r.p.clone().add(q).sub(p) }).multiply(o)); } }); for (const m of [cf, cfd, ves]) m.instanceMatrix.needsUpdate = true; };

    /* ── step 5: the mitochondrion's own DNA ── */
    { const B: number[] = [], U: number[] = []; for (const [x, y] of [[-3.5, 0.9], [0, -0.7], [3.6, 0.6]] as const) for (let i = 0; i < 44; i++) { const a = (i / 44) * 2 * Math.PI, h = a * 9, p = v(x + (0.62 + 0.11 * Math.cos(h)) * Math.cos(a), y + (0.62 + 0.11 * Math.cos(h)) * Math.sin(a), 0.2 + 0.11 * Math.sin(h)).applyMatrix4(mito.matrix); B.push(p.x, p.y, p.z, 0.1); U.push(-0.3, 0.4, 0.85); } ctx.scene.add(new Heads(clay, B, U, COLOR.dna).mesh); }

    /* ── step 6: the enzyme that was missing arrives; next door a drug leaves its antibody ── */
    const six = act('68', 1800), gaaSkin = six.skin(D), KETTLE = v(12.6, -22, 5.8), BRING = v(-7.6, -23.8, 7.6), GAA: readonly V3[] = [[-1.5, 1.5, 0.9], [1.3, 1.1, 1.1], [0.2, -1.2, 1.5]], enzymes = cast.copies(gaaSkin, lod('gaa'), [...GAA, 0, 0].map(() => at(LYSO))), e0 = new Matrix4(); enzymes.getMatrixAt(0, e0); e0.premultiply(at(LYSO).invert());
    { const B: number[] = [], U: number[] = []; shell(BRING, 1.9, 0.45, B, U, 0.32); six.crowd(new Heads(clay, B, U, COLOR.endo)); const G: number[] = [], H: number[] = []; for (const [x, y, z] of [[1.4, -1.7, -0.6], [-1.6, -1.2, -0.4], [-0.2, 0.6, -0.8]] as const) fib(26, (d, i) => { const r = 0.95 * Math.cbrt((i * 0.618) % 1); G.push(LYSO.x + x + d.x * r, LYSO.y + y + d.y * r, LYSO.z + z + d.z * r, 0.24); H.push(d.x, d.y, d.z); }); ctx.scene.add(new Heads(clay, G, H, COLOR.sugar).mesh); }
    put(cast.actor(S.lyso, [lod('lysosome')]), KETTLE, pivot(0, 0.5, 0.3), 0.86);
    const adcSkin = six.skin(D), adc = cast.copies(adcSkin, 'igg-lo', [[-0.9, 0.3, 0.6, 0.5], [1, -0.9, 0.4, 2.6]].slice(0, low ? 1 : 2).map(([x, y, z, a]) => at(KETTLE.clone().add(v(x!, y!, z!)), pivot(0.3, 0.2, a!), 0.24))), paySkin = six.skin({ color: COLOR.glow }), SPRAY = Array.from({ length: low ? 13 : 22 }, (_, i) => [KETTLE.clone().add(v(rnd.range(-1.7, 1.7), rnd.range(-1.7, 1.7), rnd.range(0.4, 1.4))), i < 7 ? v(0, 0, 0) : v(rnd.range(-3.4, 3.4), rnd.range(-1.6, 6), rnd.range(0.5, 2.4)), pivot(i, i * 2, i * 3)] as const), pay = cast.copies(paySkin, 'payload', SPRAY.map(([p]) => at(p))), y0 = new Matrix4(); pay.getMatrixAt(0, y0); y0.premultiply(at(SPRAY[0]![0]).invert());
    six.a.play = (k) => { [...GAA.map((g) => [of(g).add(LYSO), BRING] as const), [BRING.clone().add(v(-0.6, 0.3, 0.6)), BRING.clone().add(v(-0.6, 0.3, 0.6))], [BRING.clone().add(v(0.7, -0.5, 0.7)), BRING.clone().add(v(0.7, -0.5, 0.7))]].forEach(([b, a], i) => enzymes.setMatrixAt(i, at(a!.clone().lerp(b!, k), pivot(i, i * 2, i), 0.27).multiply(e0))); SPRAY.forEach(([p, w, q], i) => pay.setMatrixAt(i, at(p.clone().addScaledVector(w, k), q, 0.62).multiply(y0))); enzymes.instanceMatrix.needsUpdate = pay.instanceMatrix.needsUpdate = true; };

    /* ── step 7: kinases with their drugs, a microtubule held stiff by paclitaxel ── */
    const seven = act('78', 1800), KEY = perch(110, 0.2, 0.6), INNER = { p: from(KEY, 0.4, -7.4, 1.4), q: KEY.q.clone().multiply(pivot(0.1, 0.1, 0)), s: 0.95 }, ABL = { p: v(-2.6, 20.6, 5.4), q: pivot(0.2, -0.2, 0.2), s: 0.95 }, egfSkin = clay.skin({ color: COLOR.egfr }), kinSkin = seven.skin({ color: COLOR.egfr, spot: COLOR.glow }), ablSkin = seven.skin({ color: COLOR.abl, spot: COLOR.glow }), drugSkin = seven.skin(D);
    cast.copies(egfSkin, 'egfr', [M4(KEY), M4(perch(126, -4, 0.6, 0, 1))].slice(0, low ? 1 : 2)); const kinase = put(cast.actor(kinSkin, [lod('kinase')]), INNER.p, INNER.q, INNER.s), abl = put(cast.actor(ablSkin, [lod('abl')]), ABL.p, ABL.q, ABL.s), pills = ([['kinase-drug', INNER, 9], ['abl-drug', ABL, 11]] as const).map(([n, o, far]) => { const d = cast.point(n, 'at'), p = from(o, d.x, d.y, d.z), m = put(cast.actor(drugSkin, [n]), p, o.q, o.s * 1.4); return [m, slide(m, p.clone().addScaledVector(out(p), far), p)] as const; });
    const DRIFT = Array.from({ length: 9 }, (_, i) => [rim((105 - i * 2.4) * (Math.PI / 180), (i % 3) * 1.5 - 3), [-5, 6, -3, 3, -5, 7, -2, 1, -6][i]!, pivot(i, i * 2, i)] as const), drift = cast.copies(drugSkin, 'pill', DRIFT.map(([p]) => at(p))), d0 = new Matrix4(); drift.getMatrixAt(0, d0); d0.premultiply(at(DRIFT[0]![0]).invert());
    kinSkin.mark.x = ablSkin.mark.x = 0.8;
    seven.a.play = (k) => { for (const [, f] of pills) f(k); DRIFT.forEach(([p, h, q], i) => drift.setMatrixAt(i, at(p.clone().addScaledVector(out(p), 7 - (7 - h) * k), q, 1.1).multiply(d0))); drift.instanceMatrix.needsUpdate = true; };
    const TUBE = v(-20.4, 14.2, 6), ALONG = v(0.66, 0.75, 0.05).normalize(), tubeSkin = seven.skin({ color: COLOR.tube, tint: COLOR.tube2 }); let tubes!: Object3D;
    { // thirteen rows of tubulin pairs; the near side is left open at one end, because the drug sits on the inside
      const A = v(-0.1, 0.35, 0.93); A.addScaledVector(ALONG, -A.dot(ALONG)).normalize(); const B = v(0, 0, 0).crossVectors(ALONG, A), K = 0.2, rows = low ? 5 : 8, tax = cast.point('taxol', 'at'), P: Matrix4[] = [], X: Matrix4[] = []; for (let j = 0; j < 13; j++) for (let i = 0; i < rows; i++) {
        const h = (j / 13) * 2 * Math.PI, u = A.clone().multiplyScalar(Math.cos(h)).addScaledVector(B, Math.sin(h)), w = v(0, 0, 0).crossVectors(u, ALONG), open = Math.cos(h) > -0.15 && i > (rows - 1) * 0.4; if (open) continue;
        const m = new Matrix4().makeBasis(u, ALONG, w), p = TUBE.clone().addScaledVector(ALONG, ((i - rows / 2) * 8 + j * 0.92) * K).addScaledVector(u, 11.2 * K), q = new Quaternion().setFromRotationMatrix(m); P.push(at(p, q, K)); if (Math.cos(h) < -0.3 && i > (rows - 1) * 0.4 && !(low && j % 2)) X.push(at(p.clone().add(tax.clone().multiplyScalar(K).applyQuaternion(q)), q, K * 3.4));
      } tubes = cast.copies(tubeSkin, lod('tubulin'), P); cast.copies(drugSkin, 'taxol', X); }

    /* ── names and clickable parts ── */
    const deg = (a: number, z?: number, sink = 0) => { const p = rim((a * Math.PI) / 180, z); return p.addScaledVector(out(p), -sink); }, C = COLOR, AB = { id: 'trastuzumab', color: C.drug }, SEM = { id: 'semaglutide', color: C.drug };
    const TAGS: Tag[] = [
      { step: 0, text: '細胞核', sub: '保管 DNA', id: 'nucleus', color: C.env, at: face(-7, 6, 0), go: [-0.52, -0.16], tall: [-0.02, -0.3] },
      { step: 0, text: '細胞膜', id: 'membrane', color: C.head, at: deg(168), go: [-0.18, 0], tall: false },
      { step: 0, text: '粒線體', sub: '供應能量', id: 'mitochondria', color: C.mito, at: v(-22, -13, 4), go: [-0.34, 0.2], tall: [-0.02, 0.24] },
      { step: 0, text: '內質網', sub: '摺蛋白質', id: 'er', color: C.er, at: v(-15, -10.6, 3), go: [-0.5, 0.06], tall: [0.02, 0.36] },
      { step: 0, text: '微管', sub: '細胞骨架的一種', id: 'paclitaxel', color: C.tube, at: v(18, 16.2, -4), go: [0.4, -0.16], tall: false },
      { step: 0, text: '小泡', sub: '運送用', color: C.bubble, at: v(27.4, -13.4, 4.3), go: [0.2, -0.24], tall: false },
      { step: 0, text: '高基氏體', sub: '加工、打包', id: 'golgi', color: C.golgi, at: GOLGI.clone().add(v(2, 2, 4)), go: [0.42, -0.03], tall: [0.06, -0.24] },
      { step: 0, text: '核糖體', sub: '做蛋白質', id: 'ribosome', color: C.ribo, at: v(8.6, -9.6, 3.2), go: [0.62, 0.14], tall: false },
      { step: 0, text: '溶小體', sub: '回收站', id: 'lysosome', color: C.lyso, at: KETTLE.clone().add(v(2.4, -1, 0)), go: [0.3, 0.07], tall: [0.04, 0.16] },
      { step: 1, text: 'trastuzumab', sub: '抗體', ...AB, at: from(HER, IGG.x + 2, IGG.y + 3, 0), go: [0.12, -0.14], tall: [0.02, -0.18] },
      { step: 1, text: 'HER2', color: C.her2, at: from(HER, 0, 6, 1), go: [-0.12, -0.24], tall: [-0.14, -0.2] },
      { step: 1, text: '司美格魯肽', sub: '胜肽', ...SEM, at: from(GLP, SEMA.x, SEMA.y, SEMA.z), go: [0.2, -0.2], tall: [0.06, -0.26] },
      { step: 1, text: 'GLP-1 受體', color: C.glp1r, at: from(GLP, 0, -1, 1.6), go: [0.12, 0.24], tall: [0, 0.24] },
      { step: 1, text: '細胞膜', sub: '兩層脂質', id: 'membrane', color: C.head, at: deg(97, undefined, 0.9), go: [-0.1, 0.24], tall: [-0.02, 0.26] },
      { step: 2, text: 'AAV', sub: '送基因的外殼', id: 'aav', color: C.aav, at: TRAIL[2]!.clone().add(v(-1.6, 1, 1)), go: [-0.24, 0.12], tall: [-0.02, -0.24] },
      { step: 2, text: '送來的基因', id: 'aav', color: C.gift, at: face(-7.6, 0, 1.9), go: [-0.36, 0.16], tall: [-0.2, 0.16] },
      { step: 2, text: 'Cas9', sub: '剪 DNA', id: 'crispr', color: C.cas, at: CAS.p.clone().add(v(1, 1.4, 1)), go: [0.26, -0.18], tall: [0.08, -0.22] },
      { step: 2, text: 'olaparib', sub: '卡住 PARP', id: 'olaparib', color: C.drug, at: OLA.clone().addScaledVector(CUT, 0.6), go: [0.44, 0.22], tall: [0.12, 0.3] },
      { step: 2, text: '細胞核的 DNA', id: 'nucleus', color: C.dna, at: face(-7.6, -4, 0.3), go: [-0.26, 0.24], tall: [-0.06, 0.3] },
      { step: 3, text: 'mRNA 疫苗', sub: '包在油脂小球裡', id: 'mrna-vaccine', color: C.lipid, at: LNP.clone().add(v(1.4, 1, 1)), go: [0.12, -0.2], tall: [-0.04, -0.2] },
      { step: 3, text: '核糖體', sub: '照著 mRNA 做蛋白質', id: 'ribosome', color: C.ribo, at: READ[2]!.clone().add(v(-0.4, 1.2, 1.4)), go: [-0.12, -0.26], tall: [-0.12, -0.3] },
      { step: 3, text: 'inclisiran', sub: 'siRNA，把 mRNA 剪斷', id: 'inclisiran', color: C.drug, at: AGO.clone().add(v(0, 0.2, 1.4)), go: [0.24, 0.24], tall: [-0.02, 0.28] },
      { step: 3, text: 'nusinersen', sub: '在細胞核裡改變剪接', id: 'nusinersen', color: C.drug, at: face(2.2, 2, 3), go: [-0.3, -0.34], tall: [-0.02, 0.36] },
      { step: 4, text: '內質網', sub: '蛋白質在裡面摺好', id: 'er', color: C.er, at: v(7.4, -9.4, 2.4), go: [-0.2, -0.3], tall: [-0.02, -0.34] },
      { step: 4, text: '高基氏體', sub: '加工、打包', id: 'golgi', color: C.golgi, at: GOLGI.clone().add(v(-1, 5, 3)), go: [0, -0.24], tall: [0.04, -0.24] },
      { step: 4, text: '小泡', sub: '載著 CFTR', color: C.bubble, at: WAY[1]!.clone().add(v(-0.8, -0.6, 1.6)), go: [-0.24, 0.12], tall: [-0.14, 0.18] },
      { step: 4, text: 'CFTR 通道', sub: '站到細胞膜上', id: 'cftr', color: C.cftr, at: from(HOME, 0.6, -1, 2), go: [0.2, 0.2], tall: [0, 0.24] },
      { step: 4, text: '三合一藥', sub: '台灣未核准', id: 'cftr', color: C.drug, at: from(HOME, 0, 0.6, 2.2), go: [0.24, -0.06], tall: [0, -0.2] },
      { step: 5, text: '自己的 DNA', on: mito, id: 'mitochondria', color: C.dna, at: v(0.6, -0.7, 0.3), go: [0.42, -0.02], tall: [0.2, 0.3] },
      { step: 5, text: '內膜', sub: '摺成一片片', id: 'mitochondria', on: mito, color: C.fold, at: v(-2.3, 1.7, 0), go: [-0.4, -0.16], tall: [-0.1, -0.26] },
      { step: 5, text: '外膜', id: 'mitochondria', on: mito, color: C.mito, at: v(-0.5, -3.1, 0), go: [-0.34, 0.1], tall: [-0.1, 0.24] },
      { step: 6, text: '補進來的酵素', sub: '拆肝醣用', id: 'lysosome', color: C.drug, at: LYSO.clone().add(v(-1.5, 1.6, 2)), go: [-0.2, -0.26], tall: [-0.08, -0.28] },
      { step: 6, text: '肝醣', id: 'lysosome', color: C.sugar, at: LYSO.clone().add(v(-1.4, -1.3, 0.8)), go: [-0.16, 0.24], tall: [-0.02, 0.26] },
      { step: 6, text: '小泡', sub: '把酵素送過來', color: C.endo, at: BRING.clone().add(v(-1.2, -0.6, 1)), go: [-0.24, -0.16], tall: [-0.02, 0.3] },
      { step: 6, text: 'ADC', sub: '抗體帶著藥', id: 'adc', color: C.drug, at: KETTLE.clone().add(v(-0.8, 0.4, 2)), go: [0.1, -0.3], tall: [-0.04, -0.3] },
      { step: 6, text: '放出來的藥', id: 'adc', color: C.glow, at: SPRAY.slice(7).map(([p, w]) => p.clone().add(w)).sort((a, b) => b.x - a.x)[0]!, go: [0.2, 0.1], tall: [-0.02, 0.36] },
      { step: 7, text: 'osimertinib', sub: '卡住 EGFR 的激酶', id: 'osimertinib', color: C.drug, at: pills[0]![0].position.clone().add(v(0, 0, 0.8)), go: [0.3, -0.08], tall: [-0.02, -0.3] },
      { step: 7, text: 'imatinib', sub: '卡住 BCR-ABL', id: 'imatinib', color: C.drug, at: pills[1]![0].position.clone().add(v(0, 0, 0.8)), go: [0.3, 0.16], tall: [0.02, 0.24] },
      { step: 7, text: 'paclitaxel', sub: '黏在微管內側', id: 'paclitaxel', color: C.drug, at: TUBE.clone().addScaledVector(ALONG, 2.6).add(v(0.2, 0, 0.6)), go: [-0.32, -0.3], tall: [-0.02, -0.34] },
      { step: 7, text: '小分子藥', sub: '自己穿過膜', color: C.drug, at: DRIFT[8]![0].clone().addScaledVector(out(DRIFT[8]![0]), -6), go: [0.14, 0.14], tall: false },
      { step: 8, text: '抗體、胜肽', sub: '停在膜外', ...AB, at: from(HER, IGG.x, IGG.y + 3, 0), go: [0.26, -0.04], tall: [0.2, -0.06] },
      { step: 8, text: 'mRNA 疫苗、siRNA', sub: '細胞質', id: 'mrna-vaccine', color: C.rna, at: v(17, 13, 6), go: [0.6, -0.06], tall: [0.06, -0.12] },
      { step: 8, text: 'CFTR 的藥', sub: '內質網到細胞膜', id: 'cftr', color: C.cftr, at: from(HOME, 0, 0, 2), go: [0.3, -0.04], tall: false },
      { step: 8, text: '酵素、ADC', sub: '溶小體', id: 'adc', color: C.lyso, at: KETTLE.clone().add(v(2, -2, 0)), go: [0.34, 0.06], tall: [0.1, 0.16] },
      { step: 8, text: '基因、基因編輯、ASO', sub: '細胞核，還有 PARP 抑制劑', id: 'nucleus', color: C.env, at: face(-7, -4, 0), go: [-0.38, 0.3], tall: [-0.02, 0.44] },
      { step: 8, text: 'paclitaxel', sub: '微管', id: 'paclitaxel', color: C.tube, at: TUBE, go: [-0.34, -0.02], tall: false },
      { step: 8, text: '標靶小分子', sub: '細胞質裡的激酶', id: 'osimertinib', color: C.egfr, at: INNER.p, go: [-0.44, -0.1], tall: [-0.02, -0.26] },
    ];
    const zero = v(0, 0, 0), callouts = new Callouts(ctx, TAGS, {
      membrane: { on: ctx.scene, at: deg(97), parts: [], color: C.head },
      trastuzumab: { on: ctx.scene, at: from(HER, IGG.x, IGG.y + 3, 0), parts: [[igg, abSkin]], color: C.drug, link: '看藥物頁 →' },
      semaglutide: { on: ctx.scene, at: from(GLP, SEMA.x, SEMA.y, 0), parts: [[sema, pepSkin]], color: C.drug, link: '看藥物頁 →' },
      nucleus: { on: ctx.scene, at: face(0, 0, 0), parts: [[nucleus, S.env], [nucleolus, S.nucleolus]], color: C.env, link: '看基因主題 →' },
      crispr: { on: cas, at: zero, parts: [[cas, casSkin]], color: C.cas, link: '看基因主題 →' },
      aav: { on: ctx.scene, at: TRAIL[2]!, parts: [[caps, capSkin]], color: C.aav, link: '看基因主題 →' },
      olaparib: { on: parp, at: zero, parts: [[parp, parpSkin], [ola, olaSkin]], color: C.drug, link: '看藥物頁 →' },
      'mrna-vaccine': { on: ctx.scene, at: LNP, parts: [], color: C.lipid, link: '看藥物頁 →' },
      ribosome: { on: ctx.scene, at: READ[1]!, parts: [[readers, riboSkin]], color: C.ribo },
      inclisiran: { on: ago, at: zero, parts: [[ago, agoSkin]], color: C.drug, link: '看藥物頁 →' },
      nusinersen: { on: ctx.scene, at: face(2.4, 1.6, 2.6), parts: [[aso, asoSkin]], color: C.drug, link: '看藥物頁 →' },
      er: { on: ctx.scene, at: v(6, -10, 3), parts: [[er, S.er]], color: C.er },
      golgi: { on: golgi, at: zero, parts: [[golgi, S.golgi]], color: C.golgi },
      cftr: { on: ctx.scene, at: HOME.p, parts: [[cf, cfSkin], [cfd, cfDrug]], color: C.cftr, link: '看藥物頁 →' },
      mitochondria: { on: mito, at: zero, parts: [[mito, S.mito]], color: C.mito, link: '看疾病頁 →' },
      lysosome: { on: lyso, at: zero, parts: [[lyso, S.lyso], [scraps, S.scraps], [enzymes, gaaSkin]], color: C.lyso, link: '看龐貝氏症 →' },
      adc: { on: ctx.scene, at: KETTLE, parts: [[adc, adcSkin], [pay, paySkin]], color: C.glow, link: '看藥物頁 →' },
      osimertinib: { on: kinase, at: zero, parts: [[kinase, kinSkin], [pills[0]![0], drugSkin]], color: C.egfr, link: '看藥物頁 →' },
      imatinib: { on: abl, at: zero, parts: [[abl, ablSkin], [pills[1]![0], drugSkin]], color: C.abl, link: '看藥物頁 →' },
      paclitaxel: { on: ctx.scene, at: TUBE, parts: [[tubes, tubeSkin]], color: C.tube, link: '看癌症治療對照 →' },
    });
    for (const a of acts) a.play?.(1);
    let step = ctx.step, first = true;
    return {
      update: () => { turnMembrane(); return cast.frame(); },
      setStep: (i) => {
        const fog = clay.shared.uFog.value, f = fog.toArray(), tall = ctx.size.portrait, d = far(i, tall), cut = first ? { duration: 0 } : {}, room = clay.room;
        step = i; first = false; ctx.tween.cancelAll();
        ctx.tween.run((k) => { fog.set(mix(f[0], SHOTS[i]!.fog[0] * d, k), mix(f[1], SHOTS[i]!.fog[1] * d, k)); clay.room = mix(room, i < 2 || i > 7 ? 40 : 1.5, k); }, { duration: 1500, ...cut });
        for (const a of acts) {
          const show = a.on.includes(String(i)), from = a.skins[0]!.fade; for (const k of a.skins) cast.fade(k, +show, show && !cut.duration ? 200 : 0); for (const h of a.crowds) { const g = h.grow; ctx.tween.run((k) => { h.grow = mix(g, +show, k); }, { duration: 600, fade: true }); }
          if (show) { if (from < 0.05) a.k = 0; const k0 = a.k; if (k0 < 1) ctx.tween.run((k) => { a.k = mix(k0, 1, k); a.play?.(a.k); }, { duration: a.ms, delay: 500, ...cut }); }
        }
        void ctx.setPose(pose(i, tall), { duration: 1300, ...cut });
        callouts.show(i, cut.duration === 0 ? 0 : 1100);
      },
      onPalette: (p) => { clay.apply(p.theme); callouts.apply(p.theme); },
      home: () => pose(step, ctx.size.portrait),
    };
  },
});
