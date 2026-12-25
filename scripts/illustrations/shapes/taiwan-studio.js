/**
 * Offline studio for the relief map of Taiwan (taiwan-shots.mjs); never shipped to readers. Same clay-and-ink look as
 * ../anatomy/studio.js, plus a height field with a painted ground, cast shadows, and city lights on the dark theme.
 * window.relief(id, base) loads heights and paint made by taiwan-geo.mjs, window.load(url) the sculpted places,
 * window.shoot(view) → PNG data URL; view = { theme, w, h, az, el, box, relief, parts: [{ id, color, look, glow }], lines, sun }
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

THREE.ColorManagement.enabled = false;
const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.autoClear = false;
const parts = new Map(), lands = new Map(), INK = { light: '#3a1f4d', dark: '#05030c' };
window.load = async (url) => { const g = await new GLTFLoader().loadAsync(url); g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; let n = o; while (n && !n.userData?.organ && n.parent) n = n.parent; parts.set(n?.userData?.organ ?? o.name, o.geometry); }); return [...parts.keys()]; };
const tex = async (url) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
window.relief = async (id, base) => {
  const m = await (await fetch(`${base}/${id}.json`)).json(), F = new Float32Array(await (await fetch(`${base}/${id}.h.bin`)).arrayBuffer()), { w, h, win: [x0, x1, z0, z1] } = m, dx = (x1 - x0) / (w - 1), dz = (z1 - z0) / (h - 1);
  const need = new Int32Array(w * h).fill(-1), P = [], N = [], U = [], I = []; const v = (i, j) => { const o = j * w + i; if (need[o] >= 0) return need[o]; const X = x0 + i * dx, Z = z0 + j * dz; P.push(X, F[o], Z); const a = (F[j * w + Math.max(0, i - 1)] - F[j * w + Math.min(w - 1, i + 1)]) / (2 * dx), b = (F[Math.max(0, j - 1) * w + i] - F[Math.min(h - 1, j + 1) * w + i]) / (2 * dz), l = Math.hypot(a, 1, b); N.push(a / l, 1 / l, b / l); U.push((i + 0.5) / w, (j + 0.5) / h); return (need[o] = P.length / 3 - 1); };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const o = j * w + i; if (Math.max(F[o], F[o + 1], F[o + w], F[o + w + 1]) < -0.02) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  const s = new THREE.BufferGeometry(), q = 0.5 / w, r = 0.5 / h; s.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1]), 3)); s.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([q, r, 1 - q, r, q, 1 - r, 1 - q, 1 - r]), 2)); s.setIndex([0, 2, 1, 1, 2, 3]);
  for (const l of lands.values()) { l.land.dispose(); l.sea.dispose(); l.light.dispose(); l.dark.dispose(); l.glow.dispose(); } lands.clear();
  lands.set(id, { land: g, sea: s, light: await tex(`${base}/${id}-light.png`), dark: await tex(`${base}/${id}-dark.png`), glow: await tex(`${base}/${id}-glow.png`) }); return I.length / 3;
};
const NOISE = `float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const VERT = 'varying vec3 vN; varying vec3 vP; varying vec2 vU; void main(){ vN = normal; vP = position; vU = uv; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }';
/** kind 0 = sculpted thing, 1 = land, 2 = sea */
const paint = (o, U) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: o.look === 'glass', depthWrite: o.look !== 'glass', uniforms: { ...U, uC: { value: new THREE.Color(o.color ?? '#fff') }, uKind: { value: o.kind ?? 0 }, uGlow: { value: U.uDark.value && o.look === 'glow' ? (o.glow ?? 0.75) : 0 }, uEven: { value: o.look === 'glow' ? 1 : 0 }, uA: { value: o.look === 'glass' ? (o.opacity ?? 0.35) : 1 }, tM: { value: o.map ?? null }, tG: { value: o.gmap ?? null } }, vertexShader: VERT,
  fragmentShader: `${NOISE} varying vec3 vN,vP; varying vec2 vU; uniform vec3 uC,uL,uV; uniform float uKind,uGlow,uEven,uA,uDark,uSh,uPass,uCell; uniform mat4 uLM; uniform sampler2D tS,tM,tG;
    float sh(vec3 p, vec3 n){ vec4 q=uLM*vec4(p+n*uSh*1.8,1.); vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) return 1.; float r=0.,a0=h1(p*31.)*6.28; for(int i=0;i<14;i++){ float t=(float(i)+.5)/14.,a=a0+float(i)*2.4; vec2 o=vec2(cos(a),sin(a))*sqrt(t)*2.4/4096.; r+= texture2D(tS,s.xy+o).r > s.z-.0008 ? 1. : 0.; } return r/14.; }
    void main(){ vec3 n=normalize(vN); if(dot(n,uV)<0.) n=-n; vec3 base=uC, p=vP; float gloss=1., g=uGlow, wet=0.;
      if(uKind>.5){ base=texture2D(tM,vU).rgb; gloss=.0; g=0.; }
      if(uKind>.5&&uKind<1.5){ g=texture2D(tG,vU).r*uDark; float a=vn(p*vec3(1.,.2,1.)/uCell*.33), b=vn(p*vec3(1.,.2,1.)/uCell*.9); base*=.965+.045*a+.03*b; }
      if(uKind>1.5){ float a=vn(vec3(p.x*.5,0.,p.z)/uCell*.045), b=vn(vec3(p.x*.45,3.,p.z*1.2)/uCell*.16), c=vn(vec3(p.x*.45,7.,p.z*1.3)/uCell*.42); wet=.45*smoothstep(.64,.9,b*.5+c*.5)*smoothstep(.45,.85,a); n=normalize(vec3((b-.5)*.10,1.,(b-.5)*.10+(c-.5)*.08)); gloss=.35; }
      if(uPass>.5){ gl_FragColor=vec4(uKind>.5&&uKind<1.5 ? vec3(1.,.72,.36)*g*g*.55 : base*uGlow,1.); return; }
      float s=uA<1.?1.:sh(p,n), nl=dot(n,uL)*.5+.5, key=pow(max(nl,0.),uKind>.5&&uKind<1.5?1.75:1.25)*mix(uKind>1.5?.72:.40,1.,s); if(uEven>.5) key=mix(key,1.,.55);
      float fill=max(dot(n,normalize(vec3(.8,.25,.45)))*.5+.5,0.), rim=pow(1.-max(dot(n,uV),0.),2.6); vec3 h=normalize(uL+uV); float hd=max(dot(n,h),0.), spec=(pow(hd,38.)*.32+pow(hd,9.)*.10)*gloss*mix(.25,1.,s);
      vec3 lit=mix(base*(uKind>.5&&uKind<1.5?vec3(.54,.52,.72):vec3(.70,.64,.82)),base*1.06,min(key*1.2,1.06))*(.90+.20*fill)+spec*vec3(1.,.97,.95)+base*rim*.10+wet*.16*s;
      vec3 night=base*(uKind>.5?(.34+.95*key+.12*fill):(.56+.95*key+.18*fill))+base*rim*(uKind>.5?.55:.8)+spec*.55*mix(base,vec3(.75,.8,1.),.6)+wet*.05*vec3(.6,.75,1.);
      if(uKind>.5&&uKind<1.5) night+=vec3(1.,.70,.34)*g*(.16+.55*smoothstep(.62,.80,vn(p*vec3(1.,.0,1.)/uCell*.9))*g);
      night+=base*uGlow*1.1; vec3 col=mix(lit,night,uDark); float al=uA; if(uA<1.){ float e=pow(1.-abs(dot(n,uV)),1.5); al=uA+(1.-uA)*e*.8+spec*.7; } gl_FragColor=vec4(col,al); }` });
const nid = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uId: { value: 1 }, uV: { value: new THREE.Vector3() } }, vertexShader: VERT, fragmentShader: 'varying vec3 vN,vP; varying vec2 vU; uniform float uId; uniform vec3 uV; void main(){ vec3 n=normalize(vN); if(dot(n,uV)<0.) n=-n; gl_FragColor=vec4(n*.5+.5,uId); }' });
const flat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene().add(quad), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const target = (w, h, depth) => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType, ...(depth ? { depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) } : {}) });
let sunRT;
window.shoot = (v) => {
  const dark = v.theme === 'dark', SS = v.ss ?? 2, W = Math.round(v.w * SS), H = Math.round(v.h * SS), rd = Math.PI / 180, az = v.az * rd, el = v.el * rd, V = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), L = new THREE.Vector3(...(v.sun ?? [-0.66, 0.62, 0.12])).normalize();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200); cam.position.copy(V).multiplyScalar(600); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
  const [bx, by, bX, bY] = v.box, c = new THREE.Vector3((bx + bX) / 2, (by + bY) / 2, 0).applyMatrix4(cam.matrixWorldInverse), bw = bX - bx, bh = bY - by; Object.assign(cam, { left: c.x - bw / 2, right: c.x + bw / 2, top: c.y + bh / 2, bottom: c.y - bh / 2 }); cam.updateProjectionMatrix();
  // the sun: an orthographic camera around the ground in view
  const e = Math.sin(el), Y = c.y, mid = new THREE.Vector3(); { const A = Math.cos(az), S = Math.sin(az), z = -(Y / e + c.x * (S / A)) / (A + (S * S) / A); mid.set((c.x + z * S) / A, 0, z); } const rad = Math.hypot(bw / 2, bh / 2 / e) * 1.08 + 4, sun = new THREE.OrthographicCamera(-rad, rad, rad, -rad, 1, 1600); sun.position.copy(mid).addScaledVector(L, 800); sun.up.set(0, 0, -1); sun.lookAt(mid); sun.updateMatrixWorld(true);
  const land = lands.get(v.relief), list = v.parts.filter((p) => parts.has(p.id)), solid = (p) => p.look !== 'glass'; sunRT ??= target(4096, 4096, true);
  const scene = (fn, items, extra = []) => { const S = new THREE.Scene(); for (const [g, m] of extra) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; S.add(q); } for (const p of items) { const q = new THREE.Mesh(parts.get(p.id), fn(p)); q.frustumCulled = false; if (!solid(p)) q.renderOrder = 9; S.add(q); } return S; };
  R.setClearColor(0, 0); R.setRenderTarget(sunRT); R.clear(); R.render(scene(() => flat, list.filter(solid), [[land.land, flat]]), sun);
  const U = { uL: { value: L }, uV: { value: V }, uDark: { value: dark ? 1 : 0 }, uSh: { value: rad / 2048 }, uLM: { value: new THREE.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse) }, tS: { value: sunRT.depthTexture }, uPass: { value: 0 }, uCell: { value: (bw / v.w) * 2 } };
  const mats = new Map(list.map((p) => [p, paint(p, U)])), map = land[v.theme], mLand = paint({ kind: 1, map, gmap: land.glow }, U), mSea = paint({ kind: 2, map }, U), all = scene((p) => mats.get(p), list, [[land.sea, mSea], [land.land, mLand]]), rtC = target(W, H, false), rtN = target(W, H, true); rtC.depthBuffer = true;
  R.setRenderTarget(rtC); R.clear(); R.render(all, cam);
  const idm = (n) => { const m = nid.clone(); m.uniforms.uId.value = n; m.uniforms.uV.value = V; return m; }; let k = 3; const S = scene(() => idm(k++), list.filter(solid), [[land.sea, idm(1)], [land.land, idm(2)]]); R.setRenderTarget(rtN); R.clear(); R.render(S, cam);
  const out = document.createElement('canvas'); out.width = v.w; out.height = v.h; const x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; R.setSize(W, H, false);
  const vm = cam.matrixWorldInverse;
  quad.material = new THREE.ShaderMaterial({ uniforms: { tC: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, unit: { value: bw / W }, uInk: { value: new THREE.Color(INK[v.theme]) }, uDark: { value: dark ? 1 : 0 }, lines: { value: v.lines ?? 1 }, uB: { value: new THREE.Vector2(bw * 0.02, bw * 0.006) }, uVM: { value: new THREE.Matrix3().setFromMatrix4(vm) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC,tN,tD; uniform vec2 px,uB; uniform float unit,uDark,lines; uniform vec3 uInk; uniform mat3 uVM; float D(vec2 p){ return texture2D(tD,p).r*1199.; } float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec4 c=texture2D(tC,u), n=texture2D(tN,u); float d=D(u), ao=0.; bool sea=n.a<1.5, land=n.a>1.5&&n.a<2.5; vec3 N=uVM*(n.xyz*2.-1.); float a0=hash(gl_FragCoord.xy)*6.2832;
        for(int k=0;k<36;k++){ float t=(float(k)+.5)/36., a=a0+float(k)*2.39996, r=(k%2==0?uB.x:uB.y)*sqrt(t); vec2 o=vec2(cos(a),sin(a))*r, q=u+o/unit*px; float dz=d-D(q); vec3 dv=vec3(o,dz); ao+=max(dot(N,dv/max(length(dv),1e-5))-.10,0.)*smoothstep(3.*r+.4*unit,0.,abs(dz)); }
        ao=clamp(ao/36.*1.7,0.,1.); c.rgb=mix(c.rgb,c.rgb*mix(vec3(.46,.36,.60),vec3(.14,.10,.26),uDark),ao);
        float e=0., wd=max(1.,1.5*lines); for(int k=0;k<8;k++){ float a=float(k)*.7854; vec2 q=u+vec2(cos(a),sin(a))*px*wd; vec4 m=texture2D(tN,q); float dq=D(q)-d; bool ms=m.a<1.5, ml=m.a>1.5&&m.a<2.5;
          if(land&&ms&&dq>=-.02) e=max(e,.62); else if(!sea&&!land&&abs(m.a-n.a)>.5&&dq>=0.) e=max(e,.85); if(land) e=max(e,.42*smoothstep(unit*6.,unit*26.,dq)); else if(!sea){ e=max(e,.7*smoothstep(unit*7.,unit*16.,dq)); e=max(e,.28*smoothstep(.75,1.25,distance(m.xyz,n.xyz)*2.)); } }
        c.rgb=mix(c.rgb,uInk,e*mix(.66,.50,uDark)); gl_FragColor=vec4(c.rgb,1.); }` });
  R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(qs, qc); x.drawImage(R.domElement, 0, 0, v.w, v.h);
  if (dark) { U.uPass.value = 1; R.setClearColor(0, 1); R.clear(); R.render(all, cam); x.globalCompositeOperation = 'lighter'; for (const [r, a] of [[0.0012, 0.3], [0.004, 0.34], [0.011, 0.26]]) { x.filter = `blur(${(r * v.w).toFixed(1)}px)`; x.globalAlpha = a * (v.bloom ?? 1); x.drawImage(R.domElement, 0, 0, v.w, v.h); } x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  rtC.dispose(); rtN.depthTexture.dispose(); rtN.dispose(); mats.forEach((m) => m.dispose()); mLand.dispose(); mSea.dispose(); return out.toDataURL('image/png');
};
window.studioReady = true;
