/**
 * Membrane: a patch of cell membrane at real scale (lipid heads about 0.9 nm apart, two layers), drawn cheaply. Every lipid head is one
 * quad that the shader turns into a perfect ball (2 triangles instead of 80); the tails show only along the cut edge, as bent ribbons.
 *
 *   const m = new Membrane(clay, { height: (x, z) => 0, down: -1, size: [40, 40], front: (x) => 3, heads: […], inner: […], tails: […], shade });
 *   scene.add(m.group);   m.grow = 0…1 lets the lipids shrink away from the middle outwards
 */
import { BufferAttribute, Color, CustomBlending, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, ShaderMaterial, Sphere, Vector3, ZeroFactor } from 'three';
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
  seed?: number;
}

const HEADS = /* glsl */ `
  attribute vec4 ball; attribute float dim; uniform vec3 uUp; uniform float uGrow, uReach; varying vec2 vQ; varying vec3 vE, vU; varying float vR, vD; varying vec2 vS;
  ${CLAY_VERTEX}
  void main() {
    float r = ball.w * smoothstep(0., 1., uGrow * 1.6 - .6 * length(ball.xz) / uReach) * peel(ball.xyz); vQ = position.xy * 2.; vR = r; vD = dim;
    vec4 e = viewMatrix * vec4(ball.xyz, 1.); vS = soften(ball.xyz, uUp, vec2(0.)); vU = normalize(mat3(viewMatrix) * uUp);
    e.xy += position.xy * 2. * r; vE = e.xyz; gl_Position = projectionMatrix * e;
  }`;
const HEADS_F = /* glsl */ `
  uniform vec3 uC; varying vec2 vQ; varying vec3 vE, vU; varying float vR, vD; varying vec2 vS;
  ${CLAY_FRAGMENT}
  void main() {
    float d = dot(vQ, vQ), w = fwidth(d), a = 1. - smoothstep(1. - w, 1., d); if (a < .02 || vR < .01) discard;
    vec3 n = vec3(vQ, sqrt(max(1. - d, 0.)));
    float open = smoothstep(-.75, .7, dot(n, vU));                                // lower halves sit between their neighbours
    gl_FragColor = vec4(haze(clay(uC, n, normalize(-vE), open * vD, vS), length(vE)), a);
  }`;
const TAILS = /* glsl */ `
  attribute vec4 root; attribute vec2 bend; uniform float uGrow, uReach, uLen; varying float vX, vT; varying vec3 vE;
  ${CLAY_VERTEX}
  void main() {
    float t = position.y + .5; vec3 p = root.xyz + vec3(sin(t * 4.2 + bend.x * 6.3) * .14, uLen * t * root.w, cos(t * 3.6 + bend.y * 6.3) * .1);
    vec4 e = viewMatrix * vec4(p, 1.); float g = smoothstep(0., 1., uGrow * 1.6 - .6 * length(root.xz) / uReach) * peel(root.xyz); vec3 ax = normalize(mat3(viewMatrix) * vec3(0., 1., 0.));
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

  constructor(clay: Clay, s: MembraneSpec) {
    const gap = s.gap ?? 0.9, thick = s.thick ?? 4, rnd = seeded(s.seed ?? 1), outer: number[] = [], inner: number[] = [], dO: number[] = [], dI: number[] = [], tails: number[] = [], bend: number[] = [], [RX, RZ] = s.size, r0 = gap * 0.535;
    let row = 0;
    for (let z = -RZ; z < RZ; z += gap * 0.866, row++) for (let x = -RX + (row % 2 ? gap / 2 : 0); x < RX; x += gap) {
      const X = x + (rnd() - 0.5) * gap * 0.4, Z = z + (rnd() - 0.5) * gap * 0.4, f = s.front(X), out = Math.hypot(X / RX, Z / RZ); if (out > 1 || Z > f) continue;
      const y = s.height(X, Z), edge = f - Z < gap * 1.9 || out > 1 - gap / RX, k = s.shade?.(X, Z) ?? 1, up = (rnd() - 0.5) * 0.34;
      outer.push(X, y + s.down * (r0 + 0.17 + up), Z, r0 * (0.86 + 0.28 * rnd())); dO.push(k);
      inner.push(X, y + s.down * (thick - r0 - up), Z, r0 * (0.86 + 0.28 * rnd())); dI.push(1);
      if (edge) for (const [y0, dir] of [[y + s.down * r0 * 2.1, s.down], [y + s.down * (thick - r0 * 2.1), -s.down]] as const) for (const o of [-0.2, 0.2]) { tails.push(X + o, y0, Z + (rnd() - 0.5) * 0.2, dir); bend.push(rnd(), rnd()); }
    }
    const shared = { ...clay.shared, uGrow: this.uGrow, uReach: { value: RX } };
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
  get grow(): number { return this.uGrow.value; }
  set grow(v: number) { this.uGrow.value = v; this.group.visible = v > 0.01; }
}
