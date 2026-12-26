/**
 * Cast: the parts of one GLB (scripts/illustrations/scenes/scene-kit.mjs) on stage, painted with Clay, and the few moves a guided
 * scene needs. Every move starts from where things are now, so a reader may jump between steps at any moment.
 *
 *   const cast = await Cast.load(ctx, '/models/antibody-pd1.glb', clay);
 *   const pd1 = cast.actor(clay.skin({ color: […] }), 'pd1', 'pd1-stalk');      // one group, one skin
 *   cast.copies(skin, 'pd1-lo', [matrix, …]);                                   // instanced scenery
 *   cast.move(pd1, place, turn, 1100);   cast.fade(skin, 1, 700);               // target, then duration / delay in ms
 *   update: () => cast.frame()
 */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { SceneContext } from '../core/types';
import type { Ball, Clay, Skin } from './clay';

export type V3 = readonly [number, number, number];

export class Cast {
  private shown: [Object3D, Skin][] = [];
  private constructor(private readonly ctx: SceneContext, private readonly clay: Clay, private readonly root: Object3D) {}

  static async load(ctx: SceneContext, url: string, clay: Clay): Promise<Cast> {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(ctx.href(url));
    gltf.scene.traverse((o) => { if ((o as Mesh).isMesh) ctx.track((o as Mesh).geometry); });
    clay.apply(ctx.theme); ctx.track(clay); ctx.scene.add(clay.backdrop);
    return new Cast(ctx, clay, gltf.scene);
  }
  /** what the build script wrote next to a part (extras); without a name: next to the whole model */
  info<T = V3>(key: string, part?: string): T { return (part ? this.node(part) : this.root).userData[key] as T; }
  point(part: string, key: string): Vector3 { return new Vector3(...this.info(key, part)); }
  /** middle of the spheres that stand for a part */
  middle(part: string): Vector3 { const b = this.info<Ball[]>('balls', part); return b.reduce((v, [x, y, z]) => v.add(new Vector3(x, y, z).divideScalar(b.length)), new Vector3()); }
  private node(n: string): Mesh { const m = this.root.getObjectByName(n); if (!m) throw new Error(`no part "${n}"`); return m as Mesh; }

  /** parts that share one skin and move together; glass parts are drawn as one clean shell unless `veil` is false */
  actor(skin: Skin, names: readonly string[], veil = true): Group {
    const g = new Group(); g.name = names.join();
    for (const n of names) { const m = this.node(n).clone(); m.material = skin; g.add(m); if (skin.glass && veil) g.add(this.clay.veil(m)); }
    return this.add(g, skin);
  }
  /** anything else that shows and hides with its skin */
  add<O extends Object3D>(o: O, skin: Skin): O { this.ctx.scene.add(o); this.shown.push([o, skin]); return o; }
  copies(skin: Skin, name: string, places: readonly Matrix4[]): InstancedMesh {
    const src = this.node(name), m = this.ctx.track(new InstancedMesh(src.geometry, skin, places.length)), M = new Matrix4(); src.updateMatrix();
    places.forEach((p, i) => m.setMatrixAt(i, M.copy(p).multiply(src.matrix))); m.frustumCulled = false;
    return this.add(m, skin);
  }
  /** soft shadow on the others, from the spheres of a part */
  shadow(at: Object3D, part: string, ...skins: Skin[]): void { this.clay.shadow(at, this.info<Ball[]>('balls', part), ...skins); }

  fade(skin: Skin, to: number, delay = 0, duration = 550): void {
    const from = skin.fade; if (from !== to) this.ctx.tween.run((k) => { skin.fade = from + (to - from) * k; }, { delay, duration, fade: true });
  }
  move(o: Object3D, to: Vector3, turn?: Quaternion, duration = 1100): void {
    const p = o.position.clone(), q = o.quaternion.clone(); if (!turn && p.equals(to)) return;
    this.ctx.tween.run((k) => { o.position.lerpVectors(p, to, k); if (turn) o.quaternion.slerpQuaternions(q, turn, k); }, { duration });
  }
  /** call from the scene's update() */
  frame(): boolean { for (const [o, s] of this.shown) o.visible = s.fade > 0.01; this.clay.frame(this.ctx); return false; }
}
/** a turn in radians: tilt about x, roll about z, then turn about y */
export const pivot = (x: number, y: number, z: number): Quaternion => {
  const q = new Quaternion(); for (const [axis, a] of [[[1, 0, 0], x], [[0, 0, 1], z], [[0, 1, 0], y]] as const) q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(...axis), a)); return q;
};
