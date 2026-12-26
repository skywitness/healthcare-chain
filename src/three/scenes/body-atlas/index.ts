/**
 * body-atlas — a rotatable human body (public/models/body.glb, built by scripts/illustrations/anatomy). Light theme: clay
 * organs inside a pale glass skin. Dark theme: the same organs glowing inside an X-ray outline. Guided steps light one
 * body system at a time; clicking an organ opens a card with the site's pages about it (page data: AtlasData).
 */
import { Box3, Color, DoubleSide, FrontSide, Group, Mesh, ShaderMaterial, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import json from './meta.json';
import { defineScene, type CameraPose } from '../../core/types';

export interface AtlasOrgan {
  /** node name(s) in body.glb */
  parts: string[];
  id: string;
  label: string;
  items: { label: string; href: string }[];
  /** page with the whole list */
  href?: string;
}
export interface AtlasData {
  organs: AtlasOrgan[];
}

const COLOR: Record<string, string> = {
  skin: '#c7a3d0', bones: '#efe1e6', brain: '#d3a9e4', 'spinal-cord': '#f3c33c', 'nerve-tree': '#f3c33c', pituitary: '#ff7a52', eyes: '#8fb8f0', nose: '#a8d9dc', tongue: '#e5738a', teeth: '#fffaf0', 'salivary-glands': '#f0b95c', larynx: '#7fd0d2', thyroid: '#e2553f',
  trachea: '#35b0b8', bronchi: '#35b0b8', lungs: '#f0a3b6', heart: '#d4354f', aorta: '#c8313f', arteries: '#c8313f', thymus: '#e9b8cf', esophagus: '#d98f6c', stomach: '#e9a765', liver: '#a9482f', gallbladder: '#5aa345', pancreas: '#eebd55', spleen: '#87417f',
  duodenum: '#f1b59b', 'small-intestine': '#f1b59b', 'large-intestine': '#d5825f', kidneys: '#a83f55', adrenals: '#f0a42f', ureters: '#f7d98a', bladder: '#f2b13d', prostate: '#c77ad8', testes: '#e6a6c4', uterus: '#df5c86', ovaries: '#f6c85f', 'fallopian-tubes': '#ea93ad', 'lymph-nodes': '#2fae7b',
};
const FEMALE = ['uterus', 'ovaries', 'fallopian-tubes'];
const MALE = ['prostate', 'testes'];
const CORE = ['brain', 'lungs', 'heart', 'aorta', 'trachea', 'larynx', 'thyroid', 'thymus', 'liver', 'gallbladder', 'stomach', 'esophagus', 'pancreas', 'spleen', 'duodenum', 'small-intestine', 'large-intestine', 'kidneys', 'adrenals', 'ureters', 'bladder', 'eyes', 'prostate'];
/** organs lit in each step; everything else fades or leaves */
const LIT: string[][] = [
  CORE,
  ['brain', 'spinal-cord', 'nerve-tree', 'pituitary', 'eyes', 'nose', 'tongue'],
  ['lungs', 'heart', 'aorta', 'arteries', 'trachea', 'bronchi', 'larynx'],
  ['tongue', 'teeth', 'salivary-glands', 'esophagus', 'stomach', 'liver', 'gallbladder', 'pancreas', 'duodenum', 'small-intestine', 'large-intestine'],
  ['kidneys', 'ureters', 'bladder', ...MALE],
  [...FEMALE, 'bladder', 'ureters'],
  ['pituitary', 'thyroid', 'adrenals', 'pancreas', 'testes', 'ovaries', 'thymus'],
  ['lymph-nodes', 'spleen', 'thymus', 'bones'],
  ['bones', 'teeth'],
];
const P = (position: [number, number, number], target: [number, number, number]): CameraPose => ({ position, target });
const POSES: CameraPose[] = [
  P([6.5, 12.5, 17.5], [0, 11.1, 1]), P([7.5, 16.5, 10], [0, 14.3, 1]), P([5, 13, 13], [0, 11.8, 1]), P([4.5, 11.4, 13], [0, 10.6, 1.2]), P([4.5, 9.4, 9], [0, 8.9, 1]),
  P([3.6, 10.2, 5.6], [0, 8.5, 0.9]), P([7, 13.5, 16], [0, 11.6, 1]), P([7.500, 12.5, 17], [0, 11, 1]), P([9, 10, 24], [0, 8.2, 1]),
];

export default defineScene<AtlasData>({
  json,
  meta: {
    camera: { ...POSES[0]!, fov: 38, near: 0.1, far: 120, minDistance: 3, maxDistance: 38, minPolar: 0.25, maxPolar: 2.4, portrait: { position: [8.5, 12.5, 23] } },
    controls: 'orbit',
    loop: 'demand',
    budget: { calls: 60, tris: 130_000 },
  },
  guard: (d): d is AtlasData => !!d && typeof d === 'object' && Array.isArray((d as AtlasData).organs),

  async create(ctx) {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(ctx.href('/models/body.glb'));
    const dark = { value: ctx.theme === 'dark' ? 1 : 0 };
    const mats = new Map<string, ShaderMaterial>(), nodes = new Map<string, Object3D>();
    const root = new Group();
    root.add(gltf.scene);
    ctx.scene.add(root);
    const make = (id: string) => {
      const skin = id === 'skin';
      const m = new ShaderMaterial({
        transparent: true, depthWrite: !skin, side: skin ? FrontSide : DoubleSide,
        uniforms: { c: { value: new Color(COLOR[id] ?? '#c9b6d6') }, dark, a: { value: 1 }, hot: { value: 0 }, skin: { value: skin ? 1 : 0 } },
        vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; vec4 p = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
        // the skin fades out at the groin, so that no outline shows there
        // a: 0 = gone, 1 = solid; in between the organ turns into a glass outline
        fragmentShader: `uniform vec3 c; uniform float dark,a,hot,skin; varying vec3 n; varying vec3 v; varying vec3 w;
          void main(){ vec3 N = normalize(n); float f = dot(N, normalize(v)); if(f<0.){ N=-N; f=-f; }
            float key = pow(dot(N, normalize(vec3(-.45,.75,.62)))*.5+.5, 1.7), rim = pow(1.-f, 2.6);
            vec3 h = normalize(normalize(vec3(-.45,.75,.62))+vec3(0.,0.,1.)); float spec = pow(max(dot(N,h),0.),34.)*.3;
            vec3 lit = mix(c*vec3(.52,.44,.62), c, key)*1.06 + spec; vec3 glow = c*(.32+.62*key) + c*rim*1.3 + spec*.6;
            vec3 col = mix(lit, glow, dark) + hot*(.16+.35*rim);
            float e = pow(1.-f, mix(1.8, 1.4, dark)); float ghost = (.03+.75*e);
            if(skin>.5){ gl_FragColor = vec4(mix(c*.78, c*1.2, dark), a*(.02+.62*pow(1.-f,2.1))*smoothstep(.75, 1.2, length((w-vec3(0.,7.2,1.7))/vec3(.62,.8,.75)))); }
            else { float k = smoothstep(.35, 1., a); gl_FragColor = vec4(mix(c*mix(.75,1.15,dark), col, k), mix(ghost*min(a*2.2,1.), 1., k)); }
            #include <colorspace_fragment>
          }`,
      });
      return ctx.track(m);
    };
    gltf.scene.updateMatrixWorld(true);
    for (const n of [...gltf.scene.children]) {
      const id = n.name; const m = make(id);
      n.traverse((o) => { if ((o as Mesh).isMesh) { (o as Mesh).material = m; o.renderOrder = id === 'skin' ? 5 : id === 'bones' ? 1 : 2; ctx.track((o as Mesh).geometry); } });
      mats.set(id, m); nodes.set(id, n);
    }
    // organs → hotspots with a card of links
    for (const o of ctx.data?.organs ?? []) {
      const own = o.parts.map((p) => nodes.get(p)).filter((x): x is Object3D => !!x);
      if (!own.length) continue;
      const box = new Box3(); own.forEach((x) => box.expandByObject(x));
      const card = () => ({ title: o.label, swatch: COLOR[o.parts[0]!] ?? '#888888', items: o.items.slice(0, 7), ...(o.href ? { href: o.href, linkLabel: o.items.length > 7 ? `看全部 ${o.items.length} 項` : '看清單' } : {}) });
      ctx.hotspots.register(o.id, {
        object: own[0]!, pickable: false, anchor: box.getCenter(new Vector3()), label: o.label, card,
        onHighlight: (on) => { for (const p of o.parts) { const m = mats.get(p); if (m) m.uniforms['hot']!.value = on ? 1 : 0; } ctx.invalidate(); },
        onSelect: () => { ctx.card.show(card(), box.getCenter(new Vector3()), { interactive: true }); return true; },
      });
      own.forEach((x) => ctx.picker.add(x, { id: () => ((mats.get(x.name)?.uniforms['a']!.value ?? 0) > 0.6 ? o.id : null) }));
    }
    const apply = (step: number, cut = false) => {
      const lit = new Set(LIT[step] ?? CORE);
      for (const [id, m] of mats) {
        const u = m.uniforms['a']!; const from = u.value as number;
        const hidden = (FEMALE.includes(id) && step !== 5 && step !== 6) || (MALE.includes(id) && step === 5);
        const to = id === 'skin' ? (step === 5 ? 0 : 1) : hidden ? 0 : lit.has(id) ? 1 : id === 'bones' ? (step === 0 ? 0.3 : 0.22) : step === 0 ? 0 : CORE.includes(id) ? 0.14 : 0;
        const node = nodes.get(id)!;
        if (to > 0) node.visible = true;
        m.depthWrite = id !== 'skin' && to > 0.6;
        if (cut || from === to) { u.value = to; node.visible = to > 0; continue; }
        ctx.tween.run((k) => { u.value = from + (to - from) * k; ctx.invalidate(); }, { duration: 600, fade: true, onComplete: () => { node.visible = to > 0; } });
      }
      ctx.invalidate();
    };
    apply(ctx.step, true);
    return {
      update: () => false,
      setStep: (i) => { ctx.card.hide(); apply(i); void ctx.setPose(i === 0 ? ctx.homePose : (POSES[i] ?? ctx.homePose), { duration: 1000 }); },
      onPalette: (p) => { dark.value = p.theme === 'dark' ? 1 : 0; ctx.invalidate(); },
    };
  },
});
