/**
 * Capsid: a virus shell made of 60 copies of one protein, drawn as instances. Copies on the far side are left out while the shell is closed
 * (nobody sees them), so it costs about 40 copies. The shell can open towards the reader and give away one copy.
 *
 *   const shell = new Capsid(ctx, cast, skin, 'vp2', turns, { front: [0, 0, 1], pick: 7 });   // part and turns (x y z w …) from the build script
 *   shell.group.position.set(…);   shell.open = 0…1;   shell.hole = 1;   shell.tone = 0.3;    update: () => shell.frame(ctx.camera)
 */
import { Group, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, type InstancedMesh, type PerspectiveCamera } from 'three';
import type { SceneContext } from '../core/types';
import type { Cast, V3 } from './cast';
import type { Skin } from './clay';

const ONE = new Vector3(1, 1, 1);
export const turnsOf = (a: readonly number[]): Quaternion[] => Array.from({ length: a.length / 4 }, (_, i) => new Quaternion(a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]).normalize());

export class Capsid {
  readonly group = new Group();
  readonly mesh: InstancedMesh;
  /** 0 = closed, 1 = the copies towards `front` have flown off */
  open = 0;
  /** 1 = the copy `pick` is missing: something else stands in for it */
  hole = 0;
  /** how different neighbouring copies look, 0…1 */
  tone = 0;
  /** only these copies show the baked marks of the skin; all of them when left out */
  marked: ReadonlySet<number> | null = null;
  /** middle of every copy, as a direction */
  readonly dirs: Vector3[];
  private drawn = '';
  private readonly own = new Matrix4();
  private readonly shades: number[] = [];

  constructor(ctx: SceneContext, cast: Cast, skin: Skin, part: string, private readonly turns: readonly Quaternion[], private readonly o: { front?: V3; wide?: number; pick?: number } = {}) {
    const at = cast.point(part, 'at'), M = turns.map((q) => new Matrix4().makeRotationFromQuaternion(q));
    this.mesh = cast.copies(skin, part, M); this.mesh.removeFromParent(); this.group.add(this.mesh); ctx.scene.add(this.group); skin.stay = 1;
    this.mesh.getMatrixAt(0, this.own); this.own.premultiply(M[0]!.clone().invert());
    this.dirs = turns.map((q) => at.clone().normalize().applyQuaternion(q));
    // four shades so that neighbours differ
    this.dirs.forEach((d) => { const taken = this.shades.filter((_, j) => this.dirs[j]!.distanceTo(d) < 0.72); let s = 0; while (s < 3 && taken.includes(s)) s++; this.shades.push(s); });
    this.mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(turns.length * 3), 3);
  }
  /** call once per frame */
  frame(camera: PerspectiveCamera): void {
    if (!this.mesh.visible) return;
    const { front = [0, 0, 1], wide = 0.35, pick = -1 } = this.o, eye = this.group.worldToLocal(camera.position.clone()).normalize(), f = new Vector3(...front).normalize(), M = new Matrix4(), p = new Vector3(), s = new Vector3(), list: number[] = [], out: number[] = [];
    this.dirs.forEach((d, i) => {
      if (i === pick && this.hole > 0.5) return;
      const x = d.dot(f) - wide, k = x > 0 ? Math.min(1, Math.max(0, this.open * 1.8 - 0.8 * (1 - x / (1 - wide)))) : 0; // the copy right in front leaves first
      if (k < 1 && (this.open > 0 || d.dot(eye) > -0.34)) { list.push(i); out.push(k); }
    });
    const now = `${list.join()}|${out.map((k) => k.toFixed(3)).join()}|${this.tone.toFixed(3)}`; if (now === this.drawn) return; this.drawn = now;
    list.forEach((i, n) => { const k = out[n]!; M.compose(p.copy(this.dirs[i]!).multiplyScalar(k * 13), this.turns[i]!, k ? s.setScalar(1 - k * k) : ONE); this.mesh.setMatrixAt(n, M.multiply(this.own)); this.mesh.instanceColor!.setXY(n, (this.shades[i]! / 3 - 0.5) * this.tone, !this.marked || this.marked.has(i) ? 1 : 0); });
    this.mesh.count = list.length; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true;
  }
}
/** the turn that brings direction `z` of a model to the reader and `y` as near to upright as it goes */
export function facing(z: V3, y: V3): Quaternion {
  const Z = new Vector3(...z).normalize(), Y = new Vector3(...y), X = Y.clone().cross(Z).normalize(); Y.crossVectors(Z, X);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, Z)).invert();
}
