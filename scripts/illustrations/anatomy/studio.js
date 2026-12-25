/**
 * Offline studio for anatomy pictures. Runs inside headless Chromium (render.mjs); never shipped to readers.
 *
 * window.shoot(view) → PNG data URL with a transparent background.
 * view = {
 *   theme: 'light' | 'dark', w, h,
 *   parts: [{ id, color, look?: 'solid' | 'ghost' | 'glass' | 'glow', opacity?, cut?: [nx,ny,nz,d], cutColor? }],
 *   az, el      camera azimuth / elevation in degrees (0,0 = from the front; az 90 = from the body's left side)
 *   frame       part ids the picture is framed on (default: all solid parts); margin (default 1.08)
 *   parts[].plain  true: one even tone (a silhouette)
 *   flat        true: poster style. Two or three even tones per part, no gloss, no creases, outlines in a deeper tone of the part itself
 *   box         instead of frame: [x0, y0, x1, y1] in millimetres, for front views that must line up
 *   roll?, shift?: [x, y] in fractions of the frame
 * }
 * Light theme: matte clay with soft shadows in the creases and an ink outline, like a specimen drawing.
 * Dark theme: the same organs lit from inside, with a glowing rim, like a fluorescence image.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SS = 2; // supersampling
const ink = { light: new THREE.Color('#3a1f4d'), dark: new THREE.Color('#05030c') };
const parts = new Map();

window.load = async (files) => {
  const loader = new GLTFLoader();
  for (const [prefix, url] of Object.entries(files)) {
    const g = await loader.loadAsync(url);
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      let n = o;
      while (n && !n.userData?.organ && n.parent) n = n.parent;
      const id = prefix + (n?.userData?.organ ?? o.name);
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      (parts.get(id) ?? parts.set(id, []).get(id)).push(geo);
    });
  }
  return [...parts.keys()];
};

/** soft three-light clay with wrap lighting, a cool fill, and a rim that turns into glow on dark */
const material = (p, dark, planes) => {
  const c = new THREE.Color(p.color);
  const look = p.look ?? 'solid';
  return new THREE.ShaderMaterial({
    side: planes.length ? THREE.DoubleSide : THREE.FrontSide,
    transparent: look !== 'solid' && look !== 'glow',
    depthWrite: look === 'solid' || look === 'glow',
    clipping: planes.length > 0,
    clippingPlanes: planes,
    uniforms: {
      uC: { value: c },
      uIn: { value: new THREE.Color(p.cutColor ?? p.color) },
      uDark: { value: dark ? 1 : 0 },
      uLook: { value: { solid: 0, ghost: 1, glass: 2, glow: 3 }[look] },
      uFlat: { value: p.plain ? 2 : p.flat ? 1 : 0 },
      uA: { value: p.opacity ?? (look === 'ghost' ? 0.5 : look === 'glass' ? 0.35 : 1) },
    },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec4 mvPosition = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mvPosition.xyz); vP = position;
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix*mvPosition; }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 uC; uniform vec3 uIn; uniform float uDark; uniform int uLook; uniform float uA; uniform float uFlat;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        #include <clipping_planes_fragment>
        vec3 n = normalize(vN); bool back = !gl_FrontFacing; if(back) n = -n;
        vec3 base = back ? uIn : uC;
        float key = pow(max(dot(n, normalize(vec3(-.45,.75,.62)))*.5+.5, 0.), 1.7);
        float fill = max(dot(n, normalize(vec3(.8,-.1,.4)))*.5+.5, 0.);
        float rim = pow(1.-max(dot(n, vec3(0.,0.,1.)),0.), 2.6);
        vec3 h = normalize(normalize(vec3(-.45,.75,.62))+vec3(0.,0.,1.));
        float spec = pow(max(dot(n,h),0.), 38.)*.32 + pow(max(dot(n,h),0.), 9.)*.10;
        vec3 shade = mix(base*vec3(.52,.44,.62), base, key);
        vec3 lit = shade*(.86+.22*fill) + spec*vec3(1.,.97,.95) + base*rim*.10;
        vec3 glow = base*(.30+.62*key) + base*rim*1.35 + spec*.7*mix(base,vec3(1.),.6);
        vec3 col = mix(lit, glow, uDark); float a = 1.;
        if(uLook==1){ float e = pow(1.-abs(dot(n, vec3(0.,0.,1.))), 1.9); col = mix(uC*.72, uC*1.25+.12, uDark); a = uA*(.05+.95*e); }
        if(uLook==2){ float e = pow(1.-abs(dot(n, vec3(0.,0.,1.))), 1.5); a = uA + (1.-uA)*e*.85 + spec*.6; }
        if(uLook==3){ col = base*(.75+.5*key)+spec; col = mix(col, base*(1.05+rim)+spec, uDark); }
        if(uFlat>1.5){ col = base; a = 1.; } else if(uFlat>.5){ float t = dot(n, normalize(vec3(-.5,.62,.6)));
          vec3 lo = mix(base*vec3(.84,.79,.90), base*vec3(.70,.66,.82), uDark), hi = mix(base, vec3(1.), mix(.22,.10,uDark));
          col = mix(lo, base, smoothstep(.10,.16,t)); col = mix(col, hi, smoothstep(.80,.86,t)); a = uLook==0 ? 1. : uA; }
        gl_FragColor = vec4(col, a);
      }`,
  });
};

const normalMat = (planes) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    clipping: planes.length > 0,
    clippingPlanes: planes,
    uniforms: { uId: { value: 0 } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vN; void main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal);
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix*mvPosition; }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform float uId; varying vec3 vN; void main(){
        #include <clipping_planes_fragment>
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, uId); }`,
  });

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
renderer.localClippingEnabled = true;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
THREE.ColorManagement.enabled = false;

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const quadScene = new THREE.Scene().add(quad);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

window.shoot = (view) => {
  const { w, h, theme } = view;
  const dark = theme === 'dark';
  const W = w * SS, H = h * SS;
  renderer.setSize(W, H, false);
  const az = THREE.MathUtils.degToRad(view.az ?? 0), el = THREE.MathUtils.degToRad(view.el ?? 0);
  // body axes after build.mjs: +y up, +z towards the viewer when seen from the front, +x = the body's left (viewer's right)
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20000);
  const up = new THREE.Vector3(0, 1, 0);
  if (view.roll) up.applyAxisAngle(dir, THREE.MathUtils.degToRad(view.roll));
  cam.up.copy(up);
  cam.position.copy(dir).multiplyScalar(8000);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld(true);
  const frame = view.frame ?? view.parts.filter((p) => !p.look || p.look === 'solid' || p.look === 'glow').map((p) => p.id);
  const inv = cam.matrixWorldInverse, v = new THREE.Vector3(), lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (const id of frame)
    for (const g of parts.get(id) ?? []) {
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i += 3) {
        v.fromBufferAttribute(P, i).applyMatrix4(inv);
        if (v.x < lo[0]) lo[0] = v.x; if (v.x > hi[0]) hi[0] = v.x; if (v.y < lo[1]) lo[1] = v.y; if (v.y > hi[1]) hi[1] = v.y;
      }
    }
  if (view.box) { lo[0] = view.box[0]; lo[1] = view.box[1]; hi[0] = view.box[2]; hi[1] = view.box[3]; v.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0).applyMatrix4(inv); const dx = v.x - (lo[0] + hi[0]) / 2, dy = v.y - (lo[1] + hi[1]) / 2; lo[0] += dx; hi[0] += dx; lo[1] += dy; hi[1] += dy; }
  const m = view.box ? 1 : (view.margin ?? 1.08);
  let fw = (hi[0] - lo[0]) * m, fh = (hi[1] - lo[1]) * m;
  if (fw / fh > W / H) fh = (fw * H) / W; else fw = (fh * W) / H;
  const cx = (lo[0] + hi[0]) / 2 + (view.shift?.[0] ?? 0) * fw, cy = (lo[1] + hi[1]) / 2 + (view.shift?.[1] ?? 0) * fh;
  Object.assign(cam, { left: cx - fw / 2, right: cx + fw / 2, top: cy + fh / 2, bottom: cy - fh / 2 });
  cam.updateProjectionMatrix();

  const color = new THREE.Scene(), normals = new THREE.Scene();
  view.parts.forEach((p, i) => {
    const planes = p.cut ? [new THREE.Plane(new THREE.Vector3(p.cut[0], p.cut[1], p.cut[2]).normalize(), p.cut[3])] : [];
    const mat = material(view.flat ? { ...p, flat: true } : p, dark, planes);
    const solid = !p.look || p.look === 'solid' || p.look === 'glow';
    const nm = normalMat(planes);
    nm.uniforms.uId.value = (i + 1) / 64;
    for (const g of parts.get(p.id) ?? []) {
      const mesh = new THREE.Mesh(g, mat);
      mesh.renderOrder = solid ? 0 : 1 + i;
      color.add(mesh);
      if (solid) normals.add(new THREE.Mesh(g, nm));
    }
  });
  const opt = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType };
  const rtC = new THREE.WebGLRenderTarget(W, H, { ...opt, samples: 0 });
  const rtN = new THREE.WebGLRenderTarget(W, H, { ...opt, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(color, cam);
  renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(normals, cam);
  renderer.setRenderTarget(null);
  quad.material = new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      tC: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) },
      range: { value: 20000 }, unit: { value: fw / W }, uInk: { value: ink[theme] }, uDark: { value: dark ? 1 : 0 }, size: { value: fw }, lines: { value: view.lines ?? 1 }, flat_: { value: view.flat ? 1 : 0 },
    },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC,tN,tD; uniform vec2 px; uniform float range,unit,uDark,size,lines,flat_; uniform vec3 uInk;
      float D(vec2 p){ return texture2D(tD,p).r*range; }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec4 c = texture2D(tC,u); vec4 n = texture2D(tN,u); float d = D(u); float solid = n.a>0. ? 1. : 0.;
        // creases: how much of the neighbourhood is in front of this point, at two radii
        float ao = 0.;
        if(solid>.5){
          vec3 N = n.xyz*2.-1.;
          float a0 = hash(gl_FragCoord.xy)*6.2832;
          for(int k=0;k<44;k++){
            float t = (float(k)+.5)/44.; float a = a0 + float(k)*2.39996; float r = (k%2==0 ? .055 : .018)*size*sqrt(t);
            vec2 o = vec2(cos(a),sin(a))*r; vec2 q = u + o/unit*px; vec4 m = texture2D(tN,q); if(m.a<=0.) continue;
            float dz = d - D(q); vec3 dv = vec3(o, dz); float L = length(dv);
            ao += max(dot(N, dv/max(L,1e-4))-.12, 0.) * smoothstep(3.2*r+1., .0, abs(dz));
          }
          ao = clamp(ao/44.*2.3, 0., 1.);
        }
        if(flat_>.5) ao = 0.;
        c.rgb = mix(c.rgb, c.rgb*mix(vec3(.50,.36,.60), vec3(.16,.10,.26), uDark), ao);
        // ink: a change of part, a jump in depth, or a sharp fold
        float e = 0.; float wd = max(1., 1.6*lines);
        for(int k=0;k<8;k++){ float a = float(k)*.7854; vec2 q = u + vec2(cos(a),sin(a))*px*wd; vec4 m = texture2D(tN,q);
          if(solid>.5 && m.a<=0.) e = max(e,1.);
          if(solid>.5 && m.a>0.){ if(abs(m.a-n.a)>.004 && D(q)>=d) e = max(e,.9); e = max(e, .8*smoothstep(.012,.035,(D(q)-d)/size)); e = max(e, .35*smoothstep(.75,1.25,distance(m.xyz,n.xyz)*2.)); } }
        if(lines<.01) e = 0.;
        vec3 ink = flat_>.5 ? c.rgb*mix(vec3(.55,.45,.62), vec3(.42,.36,.52), uDark) : uInk;
        c.rgb = mix(c.rgb, ink, e*(flat_>.5 ? .95 : mix(.78,.55,uDark)));
        gl_FragColor = c;
      }`,
  });
  renderer.setRenderTarget(null);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(quadScene, quadCam);
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const cx2 = out.getContext('2d');
  cx2.imageSmoothingQuality = 'high';
  cx2.drawImage(renderer.domElement, 0, 0, w, h);
  rtC.dispose(); rtN.depthTexture.dispose(); rtN.dispose();
  color.traverse((o) => o.material?.dispose?.());
  return { url: out.toDataURL('image/png'), mm: fw };
};
window.studioReady = true;
