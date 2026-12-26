/**
 * Clay: one look for every molecular scene. Light theme: matte clay under a soft key light, shaded grooves, a thin ink edge.
 * Dark theme: the same shapes lit from inside with a glowing rim. Matches the 2D pictures (scripts/illustrations/anatomy/studio.js),
 * so colours are worked out in sRGB, as there. No textures, no shadow maps:
 *  - grooves are baked into the vertex colours (scripts/illustrations/scenes/scene-kit.mjs: r = open sky, g / a = marks, b = tint);
 *  - neighbours throw soft shadows on each other through a few spheres per molecule (`balls`), live while things move;
 *  - scenery (instanced copies, membranes) that would stand between the reader and the subject shrinks away, from any side (`peel`);
 *  - everything dissolves into the backdrop with distance (`fog`), which works like depth of field.
 *
 *   const clay = new Clay({ low: ['#e9dcfb', '#1a1038'], mid: […], high: […] });  ctx.scene.add(clay.backdrop);
 *   mesh.material = clay.skin({ color: ['#7d2cc4', '#a24ee0'] });                 // [light theme, dark theme]
 *   clay.shadow(group, [[x, y, z, r], …], material);                              // this group shades the others
 *   update: () => { clay.frame(ctx); }      onPalette: (p) => clay.apply(p.theme)
 */
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, ShaderMaterial, Vector2, Vector3, Vector4, type Object3D, type PerspectiveCamera, type WebGLRenderer } from 'three';
import type { ThemeName } from '../core/types';

/** a colour for the light theme and one for the dark theme */
export type Pair = readonly [day: string, night: string];
export type Ball = readonly [x: number, y: number, z: number, r: number];
const MAX = 20;
/** where the key light stands, seen from the reader: upper left, in front */
const KEY = new Vector3(-0.45, 0.75, 0.62).normalize();
/** plain sRGB numbers, as in the 2D studio */
export const srgb = (hex: string, out = new Color()): Color => out.set(hex).convertLinearToSRGB();

/** soft(p, n, own): x = how much sky the neighbours leave open, y = how much key light gets past them. World space. */
export const CLAY_VERTEX = /* glsl */ `
  uniform vec4 uBall[${MAX}], uPeel; uniform vec3 uKey;
  /** 1 behind the peel plane, 0 in front of it: scenery between the reader and the subject steps aside */
  float peel(vec3 p) { return 1. - smoothstep(uPeel.w - 2.5, uPeel.w, dot(uPeel.xyz, p)); }
  vec2 soften(vec3 p, vec3 n, vec2 own) {
    float sky = 1., sun = 1.;
    for (int i = 0; i < ${MAX}; i++) {
      vec4 b = uBall[i]; if (b.w <= 0. || (float(i) >= own.x && float(i) < own.y)) continue;
      vec3 d = b.xyz - p; float l = length(d), t = dot(d, uKey);
      sky *= 1. - .8 * clamp(dot(n, d) / l * .6 + .4, 0., 1.) * min(1., b.w * b.w / (l * l));
      if (t > 0.) sun *= 1. - .62 * smoothstep(b.w * 1.2 + t * .08, b.w * .4, sqrt(max(l * l - t * t, 0.))) * smoothstep(0., b.w, t);
    }
    return vec2(sky, sun);
  }`;

/** clay(colour, normal and view direction in view space, baked sky, soften()) and haze(colour) for a fragment */
export const CLAY_FRAGMENT = /* glsl */ `
  uniform float uDark; uniform vec2 uFog; uniform vec2 uRes; uniform vec3 uLow, uMid, uHigh;
  vec3 backdrop(vec2 p) {
    vec3 c = mix(mix(uLow, uMid, smoothstep(-.05, .5, p.y)), uHigh, smoothstep(.5, 1.05, p.y));
    vec2 q = (p - vec2(.42, .56)) * vec2(1.1, 1.25); float r = dot(q, q);
    c = mix(c + (uMid - c) * .6 * exp(-r * 6.), c * mix(vec3(.93, .89, .95), vec3(.62), uDark), smoothstep(.12, .75, r));
    return c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  }
  vec3 haze(vec3 c, float depth) { return mix(c, backdrop(gl_FragCoord.xy / uRes), smoothstep(uFog.x, uFog.y, depth)); }
  vec3 clay(vec3 c, vec3 n, vec3 v, float sky, vec2 soft) {
    const vec3 L = vec3(${KEY.toArray().map((x) => x.toFixed(4)).join()});
    float f = max(dot(n, v), 0.), key = pow(dot(n, L) * .5 + .5, 1.7) * mix(.3, 1., soft.y), fill = dot(n, vec3(.889, -.111, .444)) * .5 + .5, rim = pow(1. - f, 2.6);
    float s = max(dot(n, normalize(L + v)), 0.), spec = (pow(s, 34.) * .2 + pow(s, 8.) * .08) * soft.y, ao = smoothstep(.12, .86, sky) * soft.x;
    vec3 deep = c * c * vec3(.62, .5, .72);                                       // grooves turn rich, not grey
    vec3 lit = mix(c * vec3(.55, .47, .66), c, key) * (.88 + .22 * fill);
    lit = mix(deep, lit, .22 + .78 * ao) + spec * ao + c * rim * .1;
    lit = mix(lit * .52 + vec3(.05, .01, .08), lit, smoothstep(.02, .4, f));      // ink edge
    vec3 glow = c * (.2 + .72 * key) * (.3 + .7 * ao) + c * rim * (.55 + .85 * soft.x) + spec * .7 * mix(c, vec3(1.), .5) * ao;
    return mix(lit, glow, uDark);
  }`;

export interface SkinSpec {
  color: Pair;
  /** second colour, where the baked tint is 1 */
  tint?: Pair;
  /** colour of the baked marks; light them with `mark` */
  spot?: Pair;
  opacity?: number;
}
const VERTEX = /* glsl */ `
  attribute vec4 color; attribute vec3 _shift, _turn; uniform vec2 uOwn; uniform vec3 uMorph; uniform float uStay; varying vec3 vN, vV; varying vec4 vC; varying vec2 vS;
  ${CLAY_VERTEX}
  void main() {
    vec4 p = vec4(position, 1.); vec3 n = normal; vC = color;
    #ifdef USE_INSTANCING
      p.xyz *= max(uStay, peel((modelMatrix * instanceMatrix[3]).xyz)); p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #ifdef USE_INSTANCING_COLOR
        vC.b += instanceColor.r; vC.g *= instanceColor.g; // a little more or less of the second colour, so that neighbours can be told apart; g = 0: this copy hides its marks
      #endif
    #else
      float k = mix(uMorph.y, uMorph.x, smoothstep(-.8, .8, (modelMatrix * p).y)); p.xyz += _shift * k * uMorph.z / length(modelMatrix[0].xyz); n = mix(n, _turn, k);
    #endif
    vec4 w = modelMatrix * p, e = viewMatrix * w; vN = normalize(normalMatrix * n); vV = -e.xyz;
    vS = soften(w.xyz, normalize(mat3(modelMatrix) * n), uOwn); gl_Position = projectionMatrix * e;
  }`;
const FRAGMENT = /* glsl */ `
  uniform vec3 uC, uT, uSpot; uniform vec2 uMark; uniform float uA, uGlass, uHot; varying vec3 vN, vV; varying vec4 vC; varying vec2 vS;
  ${CLAY_FRAGMENT}
  void main() {
    vec3 n = normalize(vN), v = normalize(vV); if (!gl_FrontFacing) n = -n;
    float m = clamp(vC.g * uMark.x + vC.a * uMark.y, 0., 1.);
    vec3 base = mix(mix(uC, uT, smoothstep(.3, .7, vC.b)), uSpot, m * .88), col = clay(base, n, v, vC.r, vS);
    float rim = pow(1. - max(dot(n, v), 0.), 1.7);
    col += base * m * mix(.12, .34, uDark) + base * uHot * (.12 + .4 * rim);
    // glass: only the outline and a breath of colour stay
    vec3 shell = mix(base * mix(.82, .55, rim), base * (.7 + .7 * rim), uDark); float a = mix(1., mix(.13, .08, uDark) + .8 * rim, uGlass);
    gl_FragColor = vec4(haze(mix(col, shell, uGlass), length(vV)), uA * a);
  }`;

/** a Clay material; the setters keep blending and depth in step */
export class Skin extends ShaderMaterial {
  /** baked marks g and a, 0…1 */
  readonly mark = new Vector2();
  /** for parts with a second shape (scene-kit: twin, bend): how far they have moved there, 0…1, above and below y = 0; z = `shift` of the part */
  readonly morph = new Vector3();
  own = new Vector2();
  constructor(shared: Record<string, { value: unknown }>, opacity = 1) {
    super({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true });
    this.uniforms = { ...shared, uC: { value: new Color() }, uT: { value: new Color() }, uSpot: { value: new Color() }, uMark: { value: this.mark }, uMorph: { value: this.morph }, uOwn: { value: this.own }, uA: { value: opacity }, uGlass: { value: 0 }, uHot: { value: 0 }, uStay: { value: 0 } };
    this.opacity = opacity; this.sync();
  }
  private get(k: string): number { return this.uniforms[k]!.value as number; }
  get fade(): number { return this.get('uA'); }
  set fade(v: number) { this.uniforms['uA']!.value = v; this.sync(); }
  get glass(): number { return this.get('uGlass'); }
  set glass(v: number) { this.uniforms['uGlass']!.value = v; this.sync(); }
  set hot(v: number) { this.uniforms['uHot']!.value = v; }
  /** 1 = copies of a part never step aside: they are the subject, not scenery */
  set stay(v: number) { this.uniforms['uStay']!.value = v; }
  private sync(): void { this.transparent = this.fade < 1 || this.glass > 0; this.depthWrite = this.glass < 0.5; }
}

export class Clay {
  /** uniforms shared by every material of the scene */
  readonly shared = {
    uDark: { value: 0 }, uFog: { value: new Vector2(60, 120) }, uRes: { value: new Vector2(1, 1) }, uKey: { value: KEY.clone() }, uPeel: { value: new Vector4(0, 0, 1, 1e4) },
    uLow: { value: new Color() }, uMid: { value: new Color() }, uHigh: { value: new Color() }, uBall: { value: Array.from({ length: MAX }, () => new Vector4()) },
  };
  /** scenery steps aside when it stands nearer than 14 units (from above 4.5) times this to the reader's side of the subject */
  room = 1;
  /** the studio wall; add it to the scene */
  readonly backdrop: Mesh;
  private theme: ThemeName = 'light';
  private pairs: [Color, Pair][] = [];
  private casters: { at: Object3D; balls: readonly Ball[]; skins: Skin[] }[] = [];
  private owned: { dispose(): void }[] = [];
  private p = new Vector3();
  private depth: MeshBasicMaterial | undefined;

  constructor(back: { low: Pair; mid: Pair; high: Pair }) {
    this.bind(this.shared.uLow.value, back.low); this.bind(this.shared.uMid.value, back.mid); this.bind(this.shared.uHigh.value, back.high);
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = new ShaderMaterial({ uniforms: this.shared, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `${CLAY_FRAGMENT} void main(){ gl_FragColor = vec4(backdrop(gl_FragCoord.xy / uRes), 1.); }` });
    this.backdrop = new Mesh(g, m); this.backdrop.frustumCulled = false; this.backdrop.renderOrder = -100; this.backdrop.raycast = () => {};
    this.owned.push(g, m);
  }
  /** keep a colour in step with the theme */
  bind(c: Color, pair: Pair): Color { this.pairs.push([c, pair]); return srgb(pair[this.theme === 'dark' ? 1 : 0], c); }
  own<T extends { dispose(): void }>(o: T): T { this.owned.push(o); return o; }
  skin(s: SkinSpec): Skin {
    const m = this.own(new Skin(this.shared, s.opacity ?? 1));
    this.bind(m.uniforms['uC']!.value as Color, s.color); this.bind(m.uniforms['uT']!.value as Color, s.tint ?? s.color); this.bind(m.uniforms['uSpot']!.value as Color, s.spot ?? s.color);
    return m;
  }
  /** draw a glass part as one clean shell: a copy that only fills the depth buffer, drawn just before it */
  veil(m: Mesh): Mesh {
    this.depth ??= this.own(new MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }));
    const d = new Mesh(m.geometry, this.depth); d.position.copy(m.position); d.quaternion.copy(m.quaternion); d.scale.copy(m.scale); d.renderOrder = 1; d.raycast = () => {}; m.renderOrder = 2;
    return d;
  }
  /** unpainted geometry (a sphere, a tube): open sky, no marks */
  plain<G extends BufferGeometry>(g: G): G {
    const c = new Uint8Array(g.getAttribute('position').count * 4); for (let i = 0; i < c.length; i += 4) c[i] = 255;
    g.setAttribute('color', new BufferAttribute(c, 4, true)); return this.own(g);
  }
  /** `at` throws soft shadows on everything except the skins that belong to it */
  shadow(at: Object3D, balls: readonly Ball[], ...skins: Skin[]): void { this.casters.push({ at, balls, skins }); }
  apply(theme: ThemeName): void {
    this.theme = theme; this.shared.uDark.value = theme === 'dark' ? 1 : 0;
    for (const [c, pair] of this.pairs) srgb(pair[theme === 'dark' ? 1 : 0], c);
  }
  /** once per frame, before drawing */
  frame({ renderer, camera, controls }: { renderer: WebGLRenderer; camera: PerspectiveCamera; controls: { target: Vector3 } | null }): void {
    renderer.getDrawingBufferSize(this.shared.uRes.value);
    if (controls) { // seen from the side everything up to 14 units in front of the subject may stay, seen from above or below only 4.5
      const n = this.p.copy(camera.position).sub(controls.target).normalize(), k = Math.min(1, Math.max(0, (Math.abs(n.y) - 0.25) / 0.45));
      this.shared.uPeel.value.set(n.x, n.y, n.z, n.dot(controls.target) + (14 - 9.5 * k * k * (3 - 2 * k)) * this.room);
    }
    this.shared.uKey.value.copy(KEY).transformDirection(camera.matrixWorld);
    const out = this.shared.uBall.value; let i = 0;
    for (const { at, balls, skins } of this.casters) {
      const k = at.visible ? Math.max(0, ...skins.map((s) => s.fade * (1 - s.glass))) : 0, from = i; at.updateWorldMatrix(true, false);
      for (const [x, y, z, r] of balls) if (k > 0.02 && i < MAX) { this.p.set(x, y, z).applyMatrix4(at.matrixWorld); out[i++]!.set(this.p.x, this.p.y, this.p.z, r * k); }
      for (const s of skins) s.own.set(from, i);
    }
    while (i < MAX) out[i++]!.w = 0;
  }
  dispose(): void { for (const o of this.owned) o.dispose(); }
}
