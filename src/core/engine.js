// Motor: render, luz con ciclo de dia, posproceso y material compartido del mundo
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, VignetteEffect, ToneMappingEffect, ToneMappingMode, KernelSize } from 'postprocessing';
import { lerp, clamp, smooth } from './util.js';

export const touch = matchMedia('(pointer: coarse)').matches;
const saved = localStorage.getItem('cq-quality');
export const Q = { level: saved ?? (touch ? 'media' : 'alta') };
export const PRE = { baja: { dpr: 1, shadow: 1024, grass: 9000, refl: 0, bloom: true, smaa: false, far: 260, traffic: 3 }, media: { dpr: 1.35, shadow: 1536, grass: 20000, refl: 0, bloom: true, smaa: false, far: 330, traffic: 5 }, alta: { dpr: 1.75, shadow: 2048, grass: 46000, refl: .5, bloom: true, smaa: true, far: 400, traffic: 8 } };
export const P = () => PRE[Q.level] ?? PRE.alta;

export const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
export const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#e88f7d', 110, 380);
export const camera = new THREE.PerspectiveCamera(28, 1, .5, 700);

// uniformes compartidos por todos los materiales propios
export const U = { uTime: { value: 0 }, uNight: { value: 1 }, uCar: { value: new THREE.Vector3() }, uCarV: { value: new THREE.Vector4(0, 0, 1, 0) }, uAspect: { value: 1 }, uHole: { value: 1 }, uWind: { value: new THREE.Vector2(.8, .5) }, uHemi: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSkyT: { value: new THREE.Color() }, uSkyH: { value: new THREE.Color() } };

export const sun = new THREE.DirectionalLight('#ffd0a0', 2.4), hemi = new THREE.HemisphereLight('#8a7bff', '#ff8a70', 1.4);
sun.castShadow = true; sun.shadow.camera.near = 1; sun.shadow.camera.far = 220; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; const SH = 46; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH }); scene.add(sun, sun.target, hemi);

// ---------- ciclo de dia ----------
const C = c => new THREE.Color(c);
const KEYS = [
  { h: 0, top: C('#0c1340'), hor: C('#453a86'), sun: C('#a0b4ff'), si: 1.2, sky: C('#6a72dc'), gr: C('#6e5078'), hi: 1.6, fog: C('#343470'), n: 1, el: .9, az: -.6 },
  { h: 4.6, top: C('#141a55'), hor: C('#6a4a9c'), sun: C('#8ea6ff'), si: 1.1, sky: C('#7078e0'), gr: C('#7a5478'), hi: 1.6, fog: C('#454080'), n: 1, el: .7, az: -.4 },
  { h: 6.4, top: C('#5b78cf'), hor: C('#ffc3a0'), sun: C('#ffbf8a'), si: 2.3, sky: C('#9a90ff'), gr: C('#ff9a86'), hi: 1.6, fog: C('#f3b9a6'), n: .45, el: .42, az: 1.0 },
  { h: 9, top: C('#4a9fe6'), hor: C('#cdeeee'), sun: C('#fff0cf'), si: 2.9, sky: C('#a9c4ff'), gr: C('#e0a07c'), hi: 1.6, fog: C('#c3e3ea'), n: 0, el: .85, az: .7 },
  { h: 15.5, top: C('#4a9ae0'), hor: C('#ffe6c2'), sun: C('#ffe9b8'), si: 2.9, sky: C('#a5b8ff'), gr: C('#e89a72'), hi: 1.6, fog: C('#e3ddd2'), n: 0, el: .8, az: -.7 },
  { h: 18.2, top: C('#5a5cc0'), hor: C('#ffb184'), sun: C('#ffcb8c'), si: 2.7, sky: C('#b4b4ff'), gr: C('#cf9a80'), hi: 1.32, fog: C('#eba58f'), n: .72, el: .56, az: -.95 },
  { h: 19.6, top: C('#2a2c78'), hor: C('#d9759a'), sun: C('#ffb79c'), si: 1.55, sky: C('#9698f0'), gr: C('#a27a86'), hi: 1.45, fog: C('#80608f'), n: 1, el: .55, az: -.9 },
  { h: 21, top: C('#10184a'), hor: C('#54408f'), sun: C('#a4b6ff'), si: 1.25, sky: C('#7078e0'), gr: C('#7a5478'), hi: 1.6, fog: C('#3d3a78'), n: 1, el: .85, az: -.7 },
  { h: 24, top: C('#0c1340'), hor: C('#453a86'), sun: C('#a0b4ff'), si: 1.2, sky: C('#6a72dc'), gr: C('#6e5078'), hi: 1.6, fog: C('#343470'), n: 1, el: .9, az: -.6 },
];
export const day = { h: 18.35, speed: 24 / 900, auto: true, dir: new THREE.Vector3(), night: .8, fog: new THREE.Color() };
const mix = (a, b, t) => a.clone().lerp(b, t);
export function applyDay() {
  const h = ((day.h % 24) + 24) % 24; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++; const a = KEYS[i], b = KEYS[i + 1], t = clamp((h - a.h) / (b.h - a.h)); const el = lerp(a.el, b.el, t), az = lerp(a.az, b.az, t);
  day.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .75 + .1).normalize(); sun.color.copy(mix(a.sun, b.sun, t)); sun.intensity = lerp(a.si, b.si, t); hemi.color.copy(mix(a.sky, b.sky, t)); hemi.groundColor.copy(mix(a.gr, b.gr, t)); hemi.intensity = lerp(a.hi, b.hi, t);
  day.night = lerp(a.n, b.n, t); U.uNight.value = day.night; U.uSkyT.value.copy(mix(a.top, b.top, t)); U.uSkyH.value.copy(mix(a.hor, b.hor, t)); day.fog.copy(mix(a.fog, b.fog, t)); scene.fog.color.copy(day.fog); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity / 3); U.uSunD.value.copy(day.dir); U.uHemi.value.copy(hemi.color).multiplyScalar(hemi.intensity / 3);
}
export function followSun(p) { const s = sun.shadow.camera, tx = (s.right - s.left) / sun.shadow.mapSize.x; const x = Math.round(p.x / tx) * tx, z = Math.round(p.z / tx) * tx; sun.target.position.set(x, p.y, z); sun.position.set(x, p.y, z).addScaledVector(day.dir, 110); sun.target.updateMatrixWorld(); }

// ---------- posproceso ----------
export let composer, bloom; let smaa, fxPass;
export function setupPost() {
  composer?.dispose(); composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); composer.addPass(new RenderPass(scene, camera));
  bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.02, luminanceSmoothing: .25, intensity: 1.15, radius: .72, levels: 7 }); const tm = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), vig = new VignetteEffect({ darkness: .38, offset: .28 });
  fxPass = new EffectPass(camera, bloom, tm, vig); composer.addPass(fxPass); if (P().smaa) composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH })));
}
export function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, P().dpr)); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); composer?.setSize(w, h); U.uAspect.value = w / h; }
export function setQuality(l, keep = true) { Q.level = l; if (keep) localStorage.setItem('cq-quality', l); sun.shadow.mapSize.set(P().shadow, P().shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; camera.far = P().far * 1.9; scene.fog.far = P().far; setupPost(); resize(); }

// ---------- entorno para la pintura de los carros ----------
const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); let envH = -9, envRT;
const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...U }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uSkyT,uSkyH,uSunC,uSunD; uniform float uNight; void main(){ float h=d.y; vec3 c = h>0. ? mix(uSkyH,uSkyT,pow(h,.55)) : mix(uSkyH*.55, vec3(.05,.04,.08), min(1.,-h*2.5)); float s=max(dot(d,uSunD),0.); c += uSunC*(pow(s,60.)*9.+pow(s,6.)*.5); float a=atan(d.x,d.z); float strip = smoothstep(.02,.05,h)*smoothstep(.34,.12,h); float k=step(.55,fract(a*2.6))*step(.35,fract(h*22.)); vec3 neon = mix(vec3(1.,.62,.2),mix(vec3(1.,.25,.55),vec3(.2,.8,1.),step(.5,fract(a*1.3+.2))),step(.4,fract(a*.9))); c += neon*strip*k*uNight*1.6; float soft=smoothstep(.55,.95,h)*smoothstep(.25,.0,abs(d.x*.6)); c += vec3(1.,.95,.9)*soft*mix(1.1,.55,uNight); gl_FragColor=vec4(c,1.); }` })); es.add(dome);
export function updateEnv(force) { if (!force && Math.abs(day.h - envH) < .35) return; envH = day.h; const n = pm.fromScene(es, .015); const old = envRT; envRT = n; scene.environment = n.texture; old?.dispose(); scene.environmentIntensity = lerp(1.0, 1.75, day.night); }

// ---------- material del mundo: mate, color por vertice, patrones y brillo ----------
const PARS = `
varying vec4 vAux; varying vec2 vUvm; varying vec3 vW; uniform float uTime,uNight,uAspect,uHole; uniform vec3 uCar; uniform vec4 uCarV;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bay(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int k=i.x+i.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[k])+.5)/16.; }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`;
// uCarV = (ndc.x, ndc.y, profundidad, radio)
const SEE = `if (uHole>.01 && vViewPosition.z < uCarV.z-1.6 && vW.y > uCar.y+.55) { vec2 s=(gl_FragCoord.xy/uRes)*2.-1.-uCarV.xy; s.x*=uAspect; float d=length(s*vec2(1.,.92)); float k=smoothstep(uCarV.w,uCarV.w*.62,d)*uHole; if (k>bay(gl_FragCoord.xy)) discard; }`;
U.uRes = { value: new THREE.Vector2(1, 1) };
const PAT = `
 float glow = vAux.x; int pat = int(vAux.y+.5); vec2 m = vUvm; vec3 em = vec3(0.); vec3 base = diffuseColor.rgb; float sd=floor(vAux.z+.5);
 if (pat==1||pat==6) { vec2 cs = pat==1 ? vec2(2.3,3.1) : vec2(1.5,3.1); vec2 id=floor(m/cs), f=(fract(m/cs)-.5)*cs; vec2 hs = pat==1 ? vec2(.62,.86) : vec2(.6,1.22); float w=fwidth(m.x)+fwidth(m.y); float a=1.-smoothstep(0.,max(w,.03),box(f,hs,.08)); float r=h21(id+sd*17.31), r2=h21(id*1.7+sd*3.1+4.); float on=step(1.-mix(.12,.62,uNight),r)*step(.06,uNight); vec3 lc = r2<.55?vec3(1.,.72,.34):r2<.75?vec3(1.,.55,.26):r2<.87?vec3(1.,.38,.62):vec3(.42,.84,1.); vec3 gl = mix(vec3(.12,.16,.32),vec3(.32,.42,.62),clamp(f.y/hs.y*.5+.5,0.,1.)); float fr=1.-smoothstep(0.,max(w,.03),box(f,hs+.12,.12)); base=mix(base,base*.78,fr*.8); base=mix(base,gl,a); float cur=.75+.25*step(0.,sin(f.x*9.+r*40.)); em += a*on*lc*cur*(.55+.9*uNight)*(.55+r2*.6)*smoothstep(4.,1.2,w); em += lc*.10*on*uNight*smoothstep(1.2,4.,w); }
 else if (pat==2) { vec2 q=m/vec2(1.6,.8); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q), f=fract(q)-.5; float w=fwidth(q.x)+fwidth(q.y); float l=smoothstep(.5-.035-w,.5-.01,max(abs(f.x),abs(f.y))); base*=mix(1.,.8,l*smoothstep(1.4,.3,w)); base*=.95+.1*h21(id); }
 else if (pat==3) { float q=m.x/.42, w=fwidth(q); float s=sin(q*6.2831)*.5+.5; base*=mix(.62+.5*s,.86,smoothstep(.3,1.2,w)); float r=fract(m.y/.7); base*=1.-.18*smoothstep(.8,1.,r)*smoothstep(1.2,.3,fwidth(m.y/.7)); }
 else if (pat==4) { float q=m.x/.34; base*=.9+.18*h21(vec2(floor(q),3.)); base*=1.-.3*smoothstep(.42,.5,abs(fract(q)-.5))*smoothstep(1.,.2,fwidth(q)); }
 else if (pat==5) { vec2 q=m/vec2(1.3,.55); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; base*=.9+.16*h21(floor(q)); base*=1.-.24*smoothstep(.42,.5,max(abs(f.x),abs(f.y)))*smoothstep(1.4,.3,fwidth(q.x)+fwidth(q.y)); }
 else if (pat==10) { float hw=vAux.z, w=fwidth(m.x)+.01; float e=1.-smoothstep(.07,.07+w,abs(abs(m.x)-(hw-.55))); float c=(1.-smoothstep(.08,.08+w,abs(m.x)))*step(.42,fract(m.y/6.)); base*=.95+.09*h21(floor(m*1.3)); base=mix(base,vec3(.93,.9,.96),e*.85); base=mix(base,vec3(1.,.72,.2),c); em+=vec3(1.,.6,.15)*c*.35*uNight; }
 else if (pat==11) { float r=smoothstep(.75,.2,abs(abs(m.x)-.95)); base*=1.-.13*r; base*=.95+.1*h21(floor(m*2.2)); }
 else if (pat==12) { float s=step(.5,fract((m.x+m.y)/1.6)); base=mix(base,vec3(.12,.1,.16),s); }
 else if (pat==13) { vec2 q=m/vec2(3.,3.); vec2 f=abs(fract(q)-.5); float l=smoothstep(.44,.48,max(f.x,f.y)); base*=1.-.12*l; }
 else if (pat==14) { float p=fract(m.y/3.1); float a=step(.2,p)*step(p,.86); base=mix(base,vec3(.16,.2,.36)+vec3(.08,.1,.14)*p,a*.92); float r=h21(floor(vec2(m.x/3.4,m.y/3.1))+sd*9.); em+=a*step(1.-.5*uNight,r)*mix(vec3(1.,.7,.35),vec3(.5,.8,1.),step(.7,fract(r*7.)))*.75*uNight; }
 else if (pat==15) { float r=length(m); base*=1.-.14*step(.5,fract(r/2.4)); float a=abs(fract(atan(m.y,m.x)/6.2831*16.)-.5); base*=1.-.1*smoothstep(.04,.0,a*r*.4); }
 em += base*glow*(glow>0.? mix(.35,1.,uNight):0.); diffuseColor.rgb=base*(1.-min(glow*.35*uNight,.6));`;
export function worldMaterial(opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: opts.side ?? THREE.FrontSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; attribute vec2 uvm; varying vec4 vAux; varying vec2 vUvm; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvAux=aux; vUvm=uvm; vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uRes;' + PARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (opts.noHole ? '' : SEE)).replace('#include <color_fragment>', '#include <color_fragment>\n' + PAT).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += em;'); };
  m.customProgramCacheKey = () => 'mundo' + (opts.noHole ? 1 : 0) + (opts.side ?? 0); return m;
}
// aplica el recorte "ver a traves" a cualquier material estandar
export function seeThrough(m, key = 'x') { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;'); if (!/varying vec3 vViewPosition/.test(s.fragmentShader) && !/lights|normal_pars/.test(s.fragmentShader)) { s.vertexShader = s.vertexShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec3 vViewPosition;').replace('#include <project_vertex>', '#include <project_vertex>\n vViewPosition=-mvPosition.xyz;'); s.fragmentShader = 'varying vec3 vViewPosition;\n' + s.fragmentShader; } s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec2 uRes; uniform float uAspect,uHole; uniform vec3 uCar; uniform vec4 uCarV;\nfloat bay(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int k=i.x+i.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[k])+.5)/16.; }').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + SEE); }; m.customProgramCacheKey = () => 'ver' + key; return m; }
const _v = new THREE.Vector3();
export function updateHole(p, on = 1) { U.uCar.value.copy(p); _v.copy(p); _v.y += .7; const d = _v.distanceTo(camera.position); _v.applyMatrix4(camera.matrixWorldInverse); const z = -_v.z; _v.copy(p); _v.y += .7; _v.project(camera); U.uCarV.value.set(_v.x, _v.y, z, clamp(12.5 / d, .24, .8)); U.uHole.value = on; renderer.getDrawingBufferSize(U.uRes.value); }
