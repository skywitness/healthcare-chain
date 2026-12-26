/**
 * Membrane: a patch of cell membrane at real scale (lipid heads about 0.9 nm apart, two layers), drawn cheaply. Every lipid head is one
 * quad that the shader turns into a perfect ball (2 triangles instead of 80); the tails show only along the cut edge, as bent ribbons.
 *
 *   const m = new Membrane(clay, { height: (x, z) => 0, down: -1, size: [40, 40], front: (x) => 3, heads: […], inner: […], tails: […], shade });
 *   scene.add(m.group);   m.grow = 0…1 lets the lipids shrink away from the middle outwards
 *
 * `gates` are places for proteins that come and go: a round hole that opens towards the cut. m.gate(i).w = 1 opens it, 0 closes it.
 */
import { BufferAttribute, Color, CustomBlending, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, ShaderMaterial, Sphere, Vector3, Vector4, ZeroFactor } from 'three';
import { CLAY_FRAGMENT, CLAY_VERTEX, type Clay, type Pair } from './clay';
import { seeded } from './shared';

export interface MembraneSpec {
  /** surface that faces the gap: y at (x, z) */
  height(x: number, z: number): number;
  /** where the inside of the cell lies: −1 below, +1 above */
  down: 1 | -1;
  /** half width of the patch (x) and how far it reaches back (z) */
  size: readonly [x: number, z: number];
  /** the cut that faces the reader: lipids stand only where z < front(x) */
  front(x: number): number;
  heads: Pair;
  inner: Pair;
  tails: Pair;
  /** baked soft shadow at a point of the surface, 0…1 */
  shade?(x: number, z: number): number;
  /** nm between lipids and between the two layers */
  gap?: number;
  thick?: number;
  /** the layer inside the cell is complete only this far from the cut; behind it, where only its underside shows, it is made of fewer, larger balls */
  lining?: number;
  /** no lipids here: a protein stands in this spot for good */
  taken?(x: number, z: number): boolean;
  /** up to 3 round holes [x, z, radius] with a way out to the cut; see gate() */
  gates?: readonly (readonly [x: number, z: number, r: number])[];
  seed?: number;
}

const GATE = /* glsl */ `
  uniform vec4 uGate[3];
  float gate(vec2 p) { float k = 1.; for (int i = 0; i < 3; i++) { vec2 d = p - uGate[i].xy; if (length(vec2(d.x, min(d.y, 0.))) < uGate[i].z) k *= 1. - uGate[i].w; } return k; }`;
const HEADS = /* glsl */ `
  attribute vec4 ball; attribute float dim; uniform float uGrow, uReach;
  #ifdef TINTED
    attribute float tint; varying float vM;
  #endif
  #ifdef CURVED
    attribute vec3 up;
    #define uUp up
  #else
    uniform vec3 uUp;
  #endif
  varying vec2 vQ; varying vec3 vE, vU; varying float vR, vD; varying vec2 vS;
  ${CLAY_VERTEX}${GATE}
  void main() {
    float r = ball.w * smoothstep(0., 1., uGrow * 1.6 - .6 * length(ball.xz) / uReach) * peel(ball.xyz) * gate(ball.xz); vQ = position.xy * 2.; vR = r; vD = dim;
    #ifdef TINTED
      vM = tint;
    #endif
    vec4 e = viewMatrix * vec4(ball.xyz, 1.); vS = soften(ball.xyz, uUp, vec2(0.)); vU = normalize(mat3(viewMatrix) * uUp);
    e.xy += position.xy * 2. * r; vE = e.xyz; gl_Position = projectionMatrix * e;
  }`;
const HEADS_F = /* glsl */ `
  uniform vec3 uC; varying vec2 vQ; varying vec3 vE, vU; varying float vR, vD; varying vec2 vS;
  #ifdef TINTED
    uniform vec3 uT; varying float vM;
    #define BASE mix(uC, uT, vM)
  #else
    #define BASE uC
  #endif
  ${CLAY_FRAGMENT}
  void main() {
    float d = dot(vQ, vQ), w = fwidth(d), a = 1. - smoothstep(1. - w, 1., d); if (a < .02 || vR < .01) discard;
    vec3 n = vec3(vQ, sqrt(max(1. - d, 0.)));
    float open = smoothstep(-.75, .7, dot(n, vU));                                // lower halves sit between their neighbours
    gl_FragColor = vec4(haze(clay(BASE, n, normalize(-vE), open * vD, vS), length(vE)), a);
  }`;
const TAILS = /* glsl */ `
  attribute vec4 root; attribute vec2 bend; uniform float uGrow, uReach, uLen; varying float vX, vT; varying vec3 vE;
  #ifdef CURVED
    attribute vec3 up;
    #define AXIS up
  #else
    #define AXIS vec3(0., root.w, 0.)
  #endif
  ${CLAY_VERTEX}${GATE}
  void main() {
    float t = position.y + .5; vec3 p = root.xyz + AXIS * uLen * t + vec3(sin(t * 4.2 + bend.x * 6.3) * .14, 0., cos(t * 3.6 + bend.y * 6.3) * .1);
    vec4 e = viewMatrix * vec4(p, 1.); float g = smoothstep(0., 1., uGrow * 1.6 - .6 * length(root.xz) / uReach) * peel(root.xyz) * gate(root.xz); vec3 ax = normalize(mat3(viewMatrix) * AXIS);
    e.xyz += normalize(cross(ax, normalize(e.xyz))) * position.x * .3 * g; vX = position.x * 2.; vT = t; vE = e.xyz; gl_Position = projectionMatrix * e;
  }`;
const TAILS_F = /* glsl */ `
  uniform vec3 uC; varying float vX, vT; varying vec3 vE;
  ${CLAY_FRAGMENT}
  void main() { vec3 n = normalize(vec3(vX, .25, sqrt(max(1. - vX * vX, 0.)))); gl_FragColor = vec4(haze(clay(uC, n, normalize(-vE), mix(.75, .45, vT), vec2(1.)), length(vE)), 1.); }`;

/** an upright strip, x and y from −0.5 to 0.5, cut into rows */
function strip(g: InstancedBufferGeometry, rows: number): InstancedBufferGeometry {
  const P: number[] = [], I: number[] = [];
  for (let i = 0; i <= rows; i++) { P.push(-0.5, i / rows - 0.5, 0, 0.5, i / rows - 0.5, 0); if (i < rows) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); return g;
}

/** geometry and materials belong to the Clay, which disposes of them */
export class Membrane {
  readonly group = new Group();
  private readonly uGrow = { value: 1 };
  private readonly gates = [0, 1, 2].map(() => new Vector4(0, 0, 0, 0));

  constructor(clay: Clay, s: MembraneSpec) {
    const gap = s.gap ?? 0.9, thick = s.thick ?? 4, rnd = seeded(s.seed ?? 1), outer: number[] = [], inner: number[] = [], dO: number[] = [], dI: number[] = [], tails: number[] = [], bend: number[] = [], [RX, RZ] = s.size, r0 = gap * 0.535;
    s.gates?.forEach(([x, z, r], i) => this.gates[i]!.set(x, z, r, 1));
    const near = (x: number, z: number) => this.gates.some((g) => { const d = Math.hypot(x - g.x, Math.min(z - g.y, 0)) - g.z; return g.z > 0 && d > -0.2 && d < gap * 1.2; });
    let row = 0;
    for (let z = -RZ; z < RZ; z += gap * 0.866, row++) for (let x = -RX + (row % 2 ? gap / 2 : 0); x < RX; x += gap) {
      const X = x + (rnd() - 0.5) * gap * 0.4, Z = z + (rnd() - 0.5) * gap * 0.4, f = s.front(X), out = Math.hypot(X / RX, Z / RZ); if (out > 1 || Z > f || s.taken?.(X, Z)) continue;
      const y = s.height(X, Z), edge = f - Z < gap * 1.9 || out > 1 - gap / RX || near(X, Z), k = s.shade?.(X, Z) ?? 1, up = (rnd() - 0.5) * 0.34;
      outer.push(X, y + s.down * (r0 + 0.17 + up), Z, r0 * (0.86 + 0.28 * rnd())); dO.push(k);
      const k2 = f - Z < (s.lining ?? 1e9) ? 1 : (row % 2 || Math.round((x + RX) / gap) % 2) ? 0 : 1.75; if (k2) { inner.push(X, y + s.down * (thick - r0 * (1.5 - k2 / 2) - up), Z, r0 * k2 * (0.86 + 0.28 * rnd())); dI.push(1); }
      if (edge) for (const [y0, dir] of [[y + s.down * r0 * 2.1, s.down], [y + s.down * (thick - r0 * 2.1), -s.down]] as const) for (const o of [-0.2, 0.2]) { tails.push(X + o, y0, Z + (rnd() - 0.5) * 0.2, dir); bend.push(rnd(), rnd()); }
    }
    const shared = { ...clay.shared, uGrow: this.uGrow, uGate: { value: this.gates }, uReach: { value: RX } };
    const add = (verts: number[], extra: number[], n: 1 | 2, names: [string, string], vertexShader: string, fragmentShader: string, pair: Pair, uniforms: Record<string, { value: unknown }>, rows = 1) => {
      const g = strip(clay.own(new InstancedBufferGeometry()), rows);
      g.setAttribute(names[0], new InstancedBufferAttribute(new Float32Array(verts), 4)); g.setAttribute(names[1], new InstancedBufferAttribute(new Float32Array(extra), n)); g.instanceCount = verts.length / 4; g.boundingSphere = new Sphere(new Vector3(), RX * 1.3);
      // round edges through MSAA coverage; the canvas itself stays opaque there
      const m = clay.own(new ShaderMaterial({ vertexShader, fragmentShader, side: DoubleSide, alphaToCoverage: names[0] === 'ball', blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, uniforms: { ...shared, uC: { value: clay.bind(new Color(), pair) }, ...uniforms } }));
      const mesh = new Mesh(g, m); mesh.raycast = () => {}; this.group.add(mesh);
    };
    add(outer, dO, 1, ['ball', 'dim'], HEADS, HEADS_F, s.heads, { uUp: { value: new Vector3(0, -s.down, 0) } });
    add(inner, dI, 1, ['ball', 'dim'], HEADS, HEADS_F, s.inner, { uUp: { value: new Vector3(0, s.down, 0) } });
    add(tails, bend, 2, ['root', 'bend'], TAILS, TAILS_F, s.tails, { uLen: { value: thick / 2 - r0 * 2 } }, 6);
  }
  /** [x, z, radius, open 0…1] of a hole */
  gate(i: number): Vector4 { return this.gates[i]!; }
  get grow(): number { return this.uGrow.value; }
  set grow(v: number) { this.uGrow.value = v; this.group.visible = v > 0.01; }
}
/**
 * Lipid heads on any curved wall (a vesicle, the envelope of the nucleus), or any other crowd of small balls: balls = x y z radius, ups = the way
 * each one looks (away from what shades it). The same cheap balls as above, in world space. `second` = [colour, how much of it 0…1 per ball].
 * Fades like any other part: `grow` 0…1.
 */
export class Heads {
  readonly mesh: Mesh;
  private readonly uGrow = { value: 1 };
  constructor(clay: Clay, balls: number[], ups: number[], pair: Pair, second?: readonly [Pair, number[]]) {
    const n = balls.length / 4;
    this.mesh = curved(clay, n, 1, { ball: [balls, 4], up: [ups, 3], dim: [new Array(n).fill(1), 1], ...(second && { tint: [second[1], 1] }) }, HEADS, HEADS_F, pair, this.uGrow, second ? { uT: { value: clay.bind(new Color(), second[0]) } } : {}, !!second);
  }
  get grow(): number { return this.uGrow.value; }
  set grow(v: number) { this.uGrow.value = v; this.mesh.visible = v > 0.01; }
}
/** the oily tails where a curved wall is cut open: roots = x y z of the head they hang on, ups = the way they run, `long` = how far */
export class Tails {
  readonly mesh: Mesh;
  constructor(clay: Clay, roots: number[], ups: number[], pair: Pair, long: number, rows = 4) {
    const n = roots.length / 3; this.mesh = curved(clay, n, rows, { root: [Array.from({ length: n * 4 }, (_, i) => (i % 4 < 3 ? roots[(i >> 2) * 3 + (i % 4)]! : 1)), 4], up: [ups, 3], bend: [Array.from({ length: n * 2 }, (_, i) => Math.abs(Math.sin(i * 127.1) * 43758.5) % 1), 2] }, TAILS, TAILS_F, pair, { value: 1 }, { uLen: { value: long } });
  }
}
function curved(clay: Clay, n: number, rows: number, data: Record<string, [number[], number]>, vertexShader: string, fragmentShader: string, pair: Pair, uGrow: { value: number }, uniforms: Record<string, { value: unknown }>, tinted = false): Mesh {
  const g = strip(clay.own(new InstancedBufferGeometry()), rows); for (const k in data) g.setAttribute(k, new InstancedBufferAttribute(new Float32Array(data[k]![0]), data[k]![1])); g.instanceCount = n;
  const m = clay.own(new ShaderMaterial({ defines: { CURVED: 1, ...(tinted && { TINTED: 1 }) }, vertexShader, fragmentShader, side: DoubleSide, alphaToCoverage: 'ball' in data, blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, uniforms: { ...clay.shared, uC: { value: clay.bind(new Color(), pair) }, uGrow, uReach: { value: 1e6 }, uGate: { value: [0, 1, 2].map(() => new Vector4()) }, ...uniforms } }));
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.raycast = () => {}; return mesh;
}
