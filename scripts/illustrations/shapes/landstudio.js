/**
 * Offline studio for landscapes (land-shots.mjs). Same clay-and-ink look as ../anatomy/studio.js, plus what a landscape
 * needs: cast shadows, haze with distance, ground, water and rock textures, lit windows and lamps on the dark theme.
 *
 * window.load(url) loads <scene>.glb; window.shoot(view) → PNG data URL. view = {
 *   theme, w, h, box: [x, y, width, height] in drawing units, el (camera height in degrees), y0 (drawing y of the ground at z = 0),
 *   mats: { part: { light, dark, light2?, dark2?, tex?, glow?, look?, ink?, group?, cast? } }, lamps: [[x, y, z, radius, '#colour']…],
 *   hide?: [parts], haze?: [z near, z far, strength], lines? }
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const parts = new Map(), NL = 40, BG = { light: '#f8edf3', dark: '#12131f' }, INK = { light: '#3a1f4d', dark: '#05030c' };
const TEX = { plain: 0, ground: 1, water: 2, rock: 3, tiles: 4, roof: 5, gold: 6, rows: 7 };
window.load = async (url) => {
  const g = await new GLTFLoader().loadAsync(url); g.scene.updateMatrixWorld(true); parts.clear();
  g.scene.traverse((o) => { if (!o.isMesh) return; let n = o; while (n && !n.userData?.organ && n.parent) n = n.parent; const id = n?.userData?.organ ?? o.name; (parts.get(id) ?? parts.set(id, []).get(id)).push(o.geometry); });
  return [...parts.keys()];
};
THREE.ColorManagement.enabled = false;
const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.autoClear = false;
const NOISE = `float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return vn(p)*.5+vn(p*2.03)*.27+vn(p*4.1)*.15+vn(p*8.3)*.08; }`;
const VERT = 'varying vec3 vN; varying vec3 vP; void main(){ vN = normal; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }';
const shade = (m, dark, U) => new THREE.ShaderMaterial({
  transparent: m.look === 'glass', depthWrite: m.look !== 'glass', side: THREE.DoubleSide,
  uniforms: { ...U, uC: { value: new THREE.Color(dark ? m.dark : m.light) }, uD: { value: new THREE.Color(dark ? (m.dark2 ?? m.dark) : (m.light2 ?? m.light)) }, uTex: { value: TEX[m.tex ?? 'plain'] }, uGlow: { value: dark ? (m.glow ?? 0) : 0 }, uA: { value: m.look === 'glass' ? (m.opacity ?? 0.35) : 1 }, uS: { value: m.scale ?? 1 } },
  vertexShader: VERT,
  fragmentShader: `${NOISE}
    varying vec3 vN,vP; uniform vec3 uC,uD,uL,uV,uFog; uniform float uTex,uGlow,uA,uS,uDark,uSh; uniform vec3 uHaze; uniform mat4 uLM; uniform sampler2D tS; uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; uniform int uLN; uniform float uPass;
    float sh(vec3 p, vec3 n){ vec4 q = uLM*vec4(p+n*uSh*1.6,1.); vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) return 1.; float r=0.,a0=h1(p*3.1)*6.28; for(int i=0;i<14;i++){ float t=(float(i)+.5)/14.,a=a0+float(i)*2.4; vec2 o=vec2(cos(a),sin(a))*sqrt(t)*2.6/4096.; r+= texture2D(tS,s.xy+o).r > s.z-.0006 ? 1. : 0.; } return r/14.; }
    void main(){
      vec3 n = normalize(vN); if(dot(n,uV)<0.) n=-n; vec3 base=uC; vec3 p=vP; float gloss=1., wet=0.;
      if(uTex==1.){ float a=fbm(vec3(p.x,p.y*.5,p.z)*.016*uS), b=vn(p*.42*uS), c=vn(p*1.3*uS); base=mix(uC,uD,smoothstep(.32,.68,a)); base*= .94+.09*b+.05*c; n=normalize(n+.10*vec3(b-.5,0.,c-.5)); gloss=.12; }
      if(uTex==2.){ float a=vn(vec3(p.x*.055,0.,p.z*.10)*uS+3.), b=vn(vec3(p.x*.17,1.,p.z*.34)*uS), c=vn(vec3(p.x*.5,2.,p.z*1.1)*uS); base=mix(uC,uD,smoothstep(.25,.8,a*.62+b*.38)); float g=smoothstep(.70,.86,b*.55+c*.45); wet=g; n=normalize(vec3((b-.5)*.30+(c-.5)*.16,1.,(c-.5)*.30)); gloss=1.6; }
      if(uTex==3.){ float y=p.y*.060*uS+1.5*fbm(vec3(p.x*.007,p.y*.004,p.z*.007))+.35*vn(vec3(p.x*.035,p.y*.02,p.z*.035)); float k=floor(y),f=fract(y),a=vn(vec3(k*7.31,1.,2.)),d=vn(vec3((k+1.)*7.31,1.,2.)); base=mix(uC,uD,mix(a,d,smoothstep(.90,1.,f))*.9); base*=1.-.10*smoothstep(.16,.0,abs(f-.95)); base*=.965+.07*vn(vec3(p.x*.9,p.y*1.6,p.z*.9)*uS); gloss=.10; }
      if(uTex==4.){ vec2 g=abs(fract(p.xz*.09*uS)-.5); float l=smoothstep(.44,.485,max(g.x,g.y)); vec2 id=floor(p.xz*.09*uS); base=mix(uC,uD,.35*h1(vec3(id,3.))+.45*l); gloss=.25; }
      if(uTex==5.){ float l=sin(p.x*2.1*uS)*.5+.5; base=mix(uC,uD,l*.55); n=normalize(n+vec3(cos(p.x*2.1*uS)*.35,0.,0.)); gloss=.5; }
      if(uTex==6.){ gloss=2.6; base=mix(uC,uD,smoothstep(.55,.1,dot(n,uL)*.5+.5)); }
      if(uTex==7.){ float l=smoothstep(.30,.62,abs(fract(p.z*.115*uS+.12*vn(p*.05))-.5)*2.); base=mix(uC,uD,l); base*=.93+.13*vn(p*.6*uS); gloss=.08; }
      if(uPass>.5){ gl_FragColor=vec4(base*uGlow*(.55+.45*max(dot(n,uV),0.)),1.); return; }
      float s = uA<1. ? 1. : sh(p,n); float nl=dot(n,uL)*.5+.5; float key=pow(max(nl,0.),1.25)*mix(.34,1.,s);
      float fill=max(dot(n,normalize(vec3(.8,.25,.45)))*.5+.5,0.), rim=pow(1.-max(dot(n,uV),0.),2.6); vec3 h=normalize(uL+uV); float hd=max(dot(n,h),0.);
      float spec=(pow(hd,38.)*.32+pow(hd,9.)*.10)*gloss*mix(.25,1.,s);
      vec3 lit=mix(base*vec3(.60,.53,.73),base*1.04,key)*(.90+.22*fill)+spec*vec3(1.,.97,.95)+base*rim*.10+wet*.20*s;
      vec3 night=base*(.26+.60*key+.12*fill)+base*rim*.95+spec*.55*mix(base,vec3(.75,.8,1.),.6)+wet*.10*vec3(.6,.75,1.);
      vec3 lamp=vec3(0.); for(int i=0;i<${NL};i++){ if(i>=uLN) break; vec3 d=uLP[i].xyz-p; float r=length(d)/uLP[i].w; if(r<1.) lamp+=uLC[i]*pow(1.-r,1.6)*1.5*(.35+.65*max(dot(n,normalize(d)),0.)); }
      night+=(base*1.9+.05)*lamp+base*uGlow*1.1;
      vec3 col=mix(lit,night,uDark); float f=uHaze.z*smoothstep(uHaze.x,uHaze.y,p.z); col=mix(col,uFog,f);
      float al=uA; if(uA<1.){ float e=pow(1.-abs(dot(n,uV)),1.5); al=uA+(1.-uA)*e*.8+spec*.7; } gl_FragColor=vec4(col,al);
    }`,
});
const nid = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uId: { value: 1 }, uV: { value: new THREE.Vector3() } }, vertexShader: VERT, fragmentShader: 'varying vec3 vN,vP; uniform float uId; uniform vec3 uV; void main(){ vec3 n=normalize(vN); if(dot(n,uV)<0.) n=-n; gl_FragColor=vec4(n*.5+.5,uId); }' });
const flat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene().add(quad), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const target = (w, h, depth) => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType, ...(depth ? { depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) } : {}) });
let shadowRT;

window.shoot = (v) => {
  const dark = v.theme === 'dark', SS = v.ss ?? 2, W = Math.round(v.w * SS), H = Math.round(v.h * SS), el = (v.el * Math.PI) / 180, c = Math.cos(el), s = Math.sin(el), V = new THREE.Vector3(0, s, c), L = new THREE.Vector3(-0.56, 0.74, 0.37).normalize();
  const [bx, by, bw, bh] = v.box, y0 = v.y0 ?? 337.5, cam = new THREE.OrthographicCamera(bx, bx + bw, y0 - by, y0 - by - bh, 1, 9000); cam.position.copy(V).multiplyScalar(4500); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
  const ids = [...parts.keys()].filter((id) => v.mats[id] && !(v.hide ?? []).includes(id)), solid = (id) => v.mats[id].look !== 'glass';
  // the sun: an orthographic camera around the part of the ground in view
  const zc = (by + bh / 2 - y0) / s, mid = new THREE.Vector3(bx + bw / 2, 0, zc), rad = Math.hypot(bw / 2, bh / 2 / s) + 120, sun = new THREE.OrthographicCamera(-rad, rad, rad, -rad, 1, 6000); sun.position.copy(mid).addScaledVector(L, 2500); sun.up.set(0, 0, -1); sun.lookAt(mid); sun.updateMatrixWorld(true);
  shadowRT ??= target(4096, 4096, true); const draw = (mat, list, camera) => { const S = new THREE.Scene(); for (const id of list) for (const g of parts.get(id)) { const m = new THREE.Mesh(g, typeof mat === 'function' ? mat(id) : mat); m.frustumCulled = false; if (!solid(id)) m.renderOrder = 9; S.add(m); } R.render(S, camera); };
  R.setClearColor(0, 0); R.setRenderTarget(shadowRT); R.clear(); draw(flat, ids.filter((id) => solid(id) && v.mats[id].cast !== false), sun);
  const haze = v.haze ?? [0, -1000, 0], lamps = (dark ? (v.lamps ?? []) : []).filter((q) => q[0] > bx - q[3] && q[0] < bx + bw + q[3]).slice(0, NL), pad = (n, f) => Array.from({ length: NL }, (_, i) => (i < n ? f(i) : null));
  const U = { uL: { value: L }, uV: { value: V }, uFog: { value: new THREE.Color(BG[v.theme]) }, uDark: { value: dark ? 1 : 0 }, uHaze: { value: new THREE.Vector3(...haze) }, uSh: { value: rad / 2048 }, uLM: { value: new THREE.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse) }, tS: { value: shadowRT.depthTexture }, uLN: { value: lamps.length }, uLP: { value: pad(lamps.length, (i) => new THREE.Vector4(...lamps[i].slice(0, 4))).map((x) => x ?? new THREE.Vector4()) }, uLC: { value: pad(lamps.length, (i) => new THREE.Color(lamps[i][4])).map((x) => x ?? new THREE.Color(0)) }, uPass: { value: 0 } };
  const rtC = target(W, H, false), rtN = target(W, H, true); rtC.depthBuffer = true; const mats = new Map(ids.map((id) => [id, shade(v.mats[id], dark, U)]));
  R.setRenderTarget(rtC); R.clear(); draw((id) => mats.get(id), ids, cam);
  R.setRenderTarget(rtN); R.clear(); const groups = new Map(); { const S = new THREE.Scene(); for (const id of ids.filter(solid)) { const g = v.mats[id].group ?? id; if (!groups.has(g)) groups.set(g, groups.size + 1); const m = nid.clone(); m.uniforms.uId.value = groups.get(g) + ((v.mats[id].ink ?? 1) < 1 ? 1000 : 0); m.uniforms.uV.value = V; for (const geo of parts.get(id)) { const q = new THREE.Mesh(geo, m); q.frustumCulled = false; S.add(q); } } R.render(S, cam); }
  const out = document.createElement('canvas'); out.width = v.w; out.height = v.h; const x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; R.setSize(W, H, false);
  quad.material = new THREE.ShaderMaterial({
    uniforms: { tC: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, unit: { value: bw / W }, uInk: { value: new THREE.Color(INK[v.theme]) }, uDark: { value: dark ? 1 : 0 }, lines: { value: v.lines ?? 1 }, softInk: { value: Math.min(0.5, (0.16 * v.w) / bw / 1.7) }, uAO: { value: new THREE.Vector2(...(v.ao ?? [46, 12])) } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC,tN,tD; uniform vec2 px,uAO; uniform float unit,uDark,lines,softInk; uniform vec3 uInk;
      float D(vec2 p){ return texture2D(tD,p).r*8999.; } float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec4 c=texture2D(tC,u), n=texture2D(tN,u); float d=D(u), solid=n.a>.5?1.:0., ao=0.;
        if(solid>.5){ vec3 N=n.xyz*2.-1.; N=vec3(N.x, N.y*${c.toFixed(5)}-N.z*${s.toFixed(5)}, N.y*${s.toFixed(5)}+N.z*${c.toFixed(5)}); float a0=hash(gl_FragCoord.xy)*6.2832;
          for(int k=0;k<36;k++){ float t=(float(k)+.5)/36., a=a0+float(k)*2.39996, r=(k%2==0?uAO.x:uAO.y)*sqrt(t); vec2 o=vec2(cos(a),sin(a))*r, q=u+o/unit*px; vec4 m=texture2D(tN,q); if(m.a<=.5) continue; float dz=d-D(q); vec3 dv=vec3(o,dz); ao+=max(dot(N,dv/max(length(dv),1e-4))-.14,0.)*smoothstep(3.*r+1.,0.,abs(dz)); }
          ao=clamp(ao/36.*1.65,0.,1.)*(n.a>999.?.45:1.); }
        c.rgb=mix(c.rgb,c.rgb*mix(vec3(.50,.36,.60),vec3(.16,.10,.26),uDark),ao);
        float e=0., wd=max(1.,1.5*lines); float soft=n.a>999.?softInk:1.;
        for(int k=0;k<8;k++){ float a=float(k)*.7854; vec2 q=u+vec2(cos(a),sin(a))*px*wd; vec4 m=texture2D(tN,q); if(solid<.5) continue; if(m.a<.5){ e=max(e,.9); continue; } float dq=D(q)-d; if(abs(m.a-n.a)>.5&&dq>=0.) e=max(e,.9); e=max(e,.8*smoothstep(5.,13.,dq)); e=max(e,.30*smoothstep(.75,1.25,distance(m.xyz,n.xyz)*2.)); }
        c.rgb=mix(c.rgb,uInk,e*soft*mix(.66,.50,uDark)); gl_FragColor=c; }`,
  });
  R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(qs, qc); x.drawImage(R.domElement, 0, 0, v.w, v.h);
  if (dark && v.bloom !== 0) { // light spills around lamps, windows and coins
    U.uPass.value = 1; R.setRenderTarget(null); R.setClearColor(0, 1); R.clear(); draw((id) => mats.get(id), ids, cam); x.globalCompositeOperation = 'lighter'; const k = v.w / bw;
    for (const [r, a] of [[3, 0.35], [10, 0.32], [28, 0.22]]) { x.filter = `blur(${(r * k).toFixed(1)}px)`; x.globalAlpha = a * (v.bloom ?? 1); x.drawImage(R.domElement, 0, 0, v.w, v.h); } x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }
  rtC.dispose(); rtN.depthTexture.dispose(); rtN.dispose(); mats.forEach((m) => m.dispose()); return out.toDataURL('image/png');
};
window.studioReady = true;
