// Motor: render, luz con ciclo de dia, posproceso y material compartido del mundo
import * as THREE from 'three';
import { Effect, EffectAttribute, EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, VignetteEffect, TiltShiftEffect, ToneMappingEffect, ToneMappingMode, KernelSize } from 'postprocessing';
import { lerp, clamp, smooth } from './util.js';

export const touch = matchMedia('(pointer: coarse)').matches;
const saved = localStorage.getItem('cq-quality');
export const Q = { level: saved ?? (touch ? 'media' : 'alta') };
export const PRE = { baja: { dpr: 1, shadow: 1024, grass: 16000, refl: 0, bloom: true, smaa: false, far: 260, traffic: 3 }, media: { dpr: 1.35, shadow: 1536, grass: 38000, refl: 0, bloom: true, smaa: false, far: 330, traffic: 5 }, alta: { dpr: 1.75, shadow: 3072, grass: 84000, tilt: 1, refl: .5, bloom: true, smaa: true, far: 400, traffic: 8 } };
export const P = () => PRE[Q.level] ?? PRE.alta;

export const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
export const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#e88f7d', 110, 380);
export const camera = new THREE.PerspectiveCamera(28, 1, .5, 700);

// uniformes compartidos por todos los materiales propios
const V3 = () => ({ value: new THREE.Vector3() }), CL = () => ({ value: new THREE.Color() });
export const U = { uTime: { value: 0 }, uNight: { value: 1 }, uCar: V3(), uCarV: { value: new THREE.Vector4(0, 0, 1, 0) }, uAspect: { value: 1 }, uHole: { value: 1 }, uWind: { value: new THREE.Vector2(.8, .5) }, uSunC: CL(), uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSkyT: CL(), uSkyH: CL(), uShC: CL(), uFogA: CL(), uFogB: CL(), uFogR: { value: new THREE.Vector2(50, 170) }, uRes: { value: new THREE.Vector2(1, 1) }, tGround: { value: null }, tLamp: { value: null }, uMap: { value: new THREE.Vector4(0, 0, 1, 1) }, tNoise: { value: null } };
{ // ruido suave repetible, compartido por el piso, el agua y el viento
  const N = 256, d = new Uint8Array(N * N * 4), h = (x, y, s, w) => { x = ((x % w) + w) % w; y = ((y % w) + w) % w; let n = Math.imul(x + s * 57, 374761393) + Math.imul(y + s * 131, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, ns = (x, y, s, w) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); return lerp(lerp(h(i, j, s, w), h(i + 1, j, s, w), u), lerp(h(i, j + 1, s, w), h(i + 1, j + 1, s, w), u), v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; for (let c = 0; c < 4; c++) { let a = 0, w = .5; for (let o = 0, f = [4, 8, 16, 32][c]; o < 4 && f <= 128; o++, f *= 2, w *= .5) a += w * ns(x / N * f, y / N * f, c * 9 + o, f); d[k + c] = clamp((a - .22) / .52) * 255; } }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.tNoise.value = t; }

export const sun = new THREE.DirectionalLight('#ffd0a0', 2.4), hemi = new THREE.HemisphereLight('#8a7bff', '#ff8a70', 1.4);
sun.castShadow = true; sun.shadow.camera.near = 1; sun.shadow.camera.far = 220; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; const SH = 44; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH }); scene.add(sun, sun.target, hemi);

// ---------- ciclo de dia ----------
// l: luz (color, fuerza), s: color de la sombra, a/b: degradado de la niebla. Los tonos del dia, atardecer, noche y alba siguen a folio-2025 de Bruno Simon (MIT)
const C = c => new THREE.Color(c);
const K = (h, l, li, s, a, b, top, hor, sun, si, sky, gr, hi, n, el, az) => ({ h, l: C(l).multiplyScalar(li), s: C(s), a: C(a), b: C(b), top: C(top), hor: C(hor), sun: C(sun), si, sky: C(sky), gr: C(gr), hi, n, el, az });
const noche = h => K(h, '#5a6cff', 1.5, '#2410a8', '#142a78', '#4a1250', '#0c1340', '#453a86', '#a0b4ff', 1.5, '#6a72dc', '#6e5078', 1.7, 1, .78, -.75);
const KEYS = [
  noche(0), noche(4.6),
  K(6.2, '#ffa882', 1.2, '#b0145c', '#f0a0ff', '#ff8a3a', '#5b78cf', '#ffc3a0', '#ffbf8a', 2.3, '#9a90ff', '#ff9a86', 1.6, .45, .5, 1.0),
  K(8.6, '#ffdcc4', 1.22, '#5a46f0', '#7fe6ff', '#a99cff', '#4a9fe6', '#cdeeee', '#fff0cf', 2.9, '#a9c4ff', '#e0a07c', 1.6, 0, .82, .85),
  K(14, '#ffd8c4', 1.22, '#5f42f2', '#74ecff', '#a294ff', '#4a9ae0', '#ffe6c2', '#ffe9b8', 2.9, '#a5b8ff', '#e89a72', 1.6, 0, .86, -.62),
  K(16.8, '#ffc6a2', 1.24, '#5a2ee0', '#8fa6ff', '#ffa6c8', '#5a7ed6', '#ffc79c', '#ffd49a', 2.8, '#b0b4ff', '#e09a78', 1.45, .25, .68, -.82),
  K(18.3, '#ff9a86', 1.2, '#4a10a8', '#5a62ff', '#ff62d8', '#4a4cc0', '#ff9a8c', '#ffb98c', 2.4, '#b4a4ff', '#cf9a80', 1.35, .72, .6, -.92),
  K(19.8, '#8a6cf0', 1.3, '#2c10b0', '#24349a', '#7a1c78', '#1c2068', '#8a4a98', '#c0a8ff', 1.6, '#8088e8', '#8a6480', 1.6, 1, .7, -.88),
  noche(21.2), noche(24),
];
export const day = { h: 16.9, speed: 24 / 900, auto: true, dir: new THREE.Vector3(), night: .3, fog: new THREE.Color() };
const mix = (a, b, t) => a.clone().lerp(b, t);
export function applyDay() {
  const h = ((day.h % 24) + 24) % 24; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++; const a = KEYS[i], b = KEYS[i + 1], t = clamp((h - a.h) / (b.h - a.h)); const el = lerp(a.el, b.el, t), az = lerp(a.az, b.az, t);
  day.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .75 + .1).normalize(); sun.color.copy(mix(a.sun, b.sun, t)); sun.intensity = lerp(a.si, b.si, t); hemi.color.copy(mix(a.sky, b.sky, t)); hemi.groundColor.copy(mix(a.gr, b.gr, t)); hemi.intensity = lerp(a.hi, b.hi, t);
  day.night = lerp(a.n, b.n, t); U.uNight.value = day.night; U.uSkyT.value.copy(mix(a.top, b.top, t)); U.uSkyH.value.copy(mix(a.hor, b.hor, t)); U.uSunC.value.copy(mix(a.l, b.l, t)); U.uShC.value.copy(mix(a.s, b.s, t)); U.uFogA.value.copy(mix(a.a, b.a, t)); U.uFogB.value.copy(mix(a.b, b.b, t)); U.uSunD.value.copy(day.dir); day.fog.copy(U.uFogA.value).lerp(U.uFogB.value, .5); scene.fog.color.copy(day.fog);
}
// la niebla empieza segun que tan lejos esta la camara de lo que mira
export function fogFor(d) { const n = Math.max(44, d * 1.42), f = Math.max(150, d * 4.4); U.uFogR.value.set(n, f); scene.fog.near = n; scene.fog.far = f; }
export function followSun(p) { const s = sun.shadow.camera, tx = (s.right - s.left) / sun.shadow.mapSize.x; const x = Math.round(p.x / tx) * tx, z = Math.round(p.z / tx) * tx; sun.target.position.set(x, p.y, z); sun.position.set(x, p.y, z).addScaledVector(day.dir, 110); sun.target.updateMatrixWorld(); }

// ---------- disco de luz: la portada y las fichas dejan ver solo un circulo de ciudad; lo demas queda a oscuras ----------
export const VACIO = '#2a0f55'; const RU = { inv: { value: new THREE.Matrix4() }, cen: { value: new THREE.Vector2() }, rad: { value: 0 }, vac: { value: new THREE.Color(VACIO) }, luzc: { value: new THREE.Color('#ffb052') } };
class Disco extends Effect { constructor() { super('Disco', `uniform mat4 inv; uniform vec2 cen; uniform float rad; uniform vec3 vac,luzc;
void mainImage(const in vec4 c, const in vec2 uv, const in float depth, out vec4 o){ if(rad>9e4){ o=c; return; } vec4 w=inv*vec4(vec3(uv,depth)*2.-1.,1.); w/=w.w; float d=depth>.99999?1e5:length(w.xz-cen); d+=(sin(w.x*.83+w.z*.31)+sin(w.z*1.07-w.x*.45))*.22*smoothstep(20.,40.,rad); float an=.35+rad*.035, e=rad-d, on=smoothstep(0.,1.5,rad);
 vec3 q=mix(c.rgb,luzc,exp(-max(e,0.)/an*1.7)*.92); vec3 f=vac+luzc*exp(min(e,0.)/an*.55)*.34*on; o=vec4(mix(f,q,smoothstep(0.,.08+rad*.004,e)*on),1.); }`, { attributes: EffectAttribute.DEPTH, uniforms: new Map(Object.entries(RU)) }); }
  update() { RU.inv.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); } }
export function nitido(k) { if (tilt) { const v = .62 + k * 1.6; if (Math.abs(tilt.focusArea - v) > .01) tilt.focusArea = v; } }
export function disco(r, x, z) { RU.rad.value = r; if (x !== undefined) RU.cen.value.set(x, z); }

// ---------- posproceso ----------
export let composer, bloom; export let tilt; let fxPass;
export function setupPost() {
  composer?.dispose(); composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); composer.addPass(new RenderPass(scene, camera));
  bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.0, luminanceSmoothing: .35, intensity: .8, radius: .74, levels: 7 }); const tm = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), vig = new VignetteEffect({ darkness: .34, offset: .3 });
  for (const e of [bloom, tm, vig]) e.setAttributes(EffectAttribute.DEPTH); // mismo atributo: asi el disco queda de ultimo y su color es exacto
  fxPass = new EffectPass(camera, bloom, tm, vig, new Disco()); composer.addPass(fxPass); if (P().smaa) composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH }))); tilt = null; if (P().tilt) { tilt = new TiltShiftEffect({ offset: 0, rotation: 0, focusArea: .62, feather: .34, kernelSize: KernelSize.SMALL, resolutionScale: .5 }); composer.addPass(new EffectPass(camera, tilt)); }
}
export function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, P().dpr)); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); composer?.setSize(w, h); U.uAspect.value = w / h; }
export function setQuality(l, keep = true) { Q.level = l; if (keep) localStorage.setItem('cq-quality', l); sun.shadow.mapSize.set(P().shadow, P().shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; camera.far = P().far * 1.9; setupPost(); resize(); }

// ---------- entorno para la pintura de los carros ----------
const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); let envH = -9, envRT;
const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...U }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uSkyT,uSkyH,uSunC,uSunD; uniform float uNight; void main(){ float h=d.y; vec3 c = h>0. ? mix(uSkyH,uSkyT,pow(h,.55)) : mix(uSkyH*.55, vec3(.05,.04,.08), min(1.,-h*2.5)); float s=max(dot(d,uSunD),0.); c += uSunC*(pow(s,60.)*9.+pow(s,6.)*.5); float a=atan(d.x,d.z); float strip = smoothstep(.02,.05,h)*smoothstep(.34,.12,h); float k=step(.55,fract(a*2.6))*step(.35,fract(h*22.)); vec3 neon = mix(vec3(1.,.62,.2),mix(vec3(1.,.25,.55),vec3(.2,.8,1.),step(.5,fract(a*1.3+.2))),step(.4,fract(a*.9))); c += neon*strip*k*uNight*1.6; float soft=smoothstep(.55,.95,h)*smoothstep(.25,.0,abs(d.x*.6)); c += vec3(1.,.95,.9)*soft*mix(1.1,.55,uNight); gl_FragColor=vec4(c,1.); }` })); es.add(dome);
export function updateEnv(force) { if (!force && Math.abs(day.h - envH) < .35) return; envH = day.h; const n = pm.fromScene(es, .015); const old = envRT; envRT = n; scene.environment = n.texture; old?.dispose(); scene.environmentIntensity = lerp(1.0, 1.75, day.night); }

// ---------- luz comun del mundo (formula de folio-2025 de Bruno Simon, MIT, llevada a GLSL) ----------
// color plano; la sombra propia, la proyectada y la de contacto cambian el color hacia un tono saturado, el piso rebota en lo de abajo y la niebla es un degradado
export const LUZ_P = `
uniform vec3 uSunC,uSunD,uShC,uFogA,uFogB; uniform vec2 uFogR; uniform sampler2D tGround,tLamp; uniform vec4 uMap;
#include <shadowmask_pars_fragment>
vec3 luz(vec3 base, vec3 N, vec3 w, float extra, float bk, float wrap){
  vec2 q=(w.xz-uMap.xy)*uMap.zw; vec4 lp=texture2D(tLamp,q); float hg=max(w.y-(lp.a*32.-7.),0.);
  float bo=smoothstep(-1.,1.,-N.y)*pow(max(1.-hg/2.2,0.),2.)*bk; vec3 gr=texture2D(tGround,q).rgb; vec3 b=mix(base,gr*gr,bo*.85);
  float core=smoothstep(1.,-.25,mix(dot(N,uSunD),1.,wrap)); float sm=1.;
  #ifdef USE_SHADOWMAP
   sm=getShadowMask();
  #endif
  float k=max(max(core,1.-sm),extra); vec3 sh=b*uShC*.85+uShC*dot(b,vec3(.3,.5,.2))*.34+b*uSunC*.085; vec3 c=mix(b*uSunC,sh,k);
  float lh=exp(-hg*.34)*(.45+.55*max(N.y,0.)+.25*(1.-abs(N.y))); c+=b*lp.rgb*lp.rgb*lh*uNight*2.6; return c; }
vec3 niebla(vec3 c, float z){ vec2 s=gl_FragCoord.xy/uRes; vec3 f=mix(uFogA,uFogB,smoothstep(0.,1.15,length(s-vec2(0.,1.)))); return mix(c,f,smoothstep(uFogR.x,uFogR.y,z)); }`;
// reemplaza la luz de un MeshLambertMaterial. o: normal, extra (sombra 0..1), rebote, wrap
export function conLuz(s, o = {}) { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `vec3 Nw=${o.normal ?? 'inverseTransformDirection(normal,viewMatrix)'}; vec3 outgoingLight=niebla(luz(diffuseColor.rgb,Nw,vW,${o.extra ?? '0.'},${o.rebote ?? '1.'},${o.wrap ?? '0.'})+totalEmissiveRadiance,vViewPosition.z);`).replace('#include <fog_fragment>', ''); }

// ---------- material del mundo: color por vertice, patrones y brillo ----------
const PARS = `
varying vec4 vAux; varying vec2 vUvm; varying vec3 vW; uniform float uTime,uNight,uAspect,uHole; uniform vec3 uCar; uniform vec4 uCarV; uniform vec2 uRes; uniform sampler2D tNoise;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bay(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int k=i.x+i.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[k])+.5)/16.; }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`;
// uCarV = (ndc.x, ndc.y, profundidad, radio)
const SEE = `if (uHole>.01 && vViewPosition.z < uCarV.z-1.6 && vW.y > uCar.y+.55) { vec2 s=(gl_FragCoord.xy/uRes)*2.-1.-uCarV.xy; s.x*=uAspect; float d=length(s*vec2(1.,.92)); float k=max(smoothstep(uCarV.w,uCarV.w*.62,d),smoothstep(.56,.42,vViewPosition.z/uCarV.z))*uHole; if (k>bay(gl_FragCoord.xy)) discard; }`; // tambien desvanece lo que queda pegado a la camara
const PAT = `
 float glow = vAux.x; int pat = int(vAux.y+.5); vec2 m = vUvm; vec3 em = vec3(0.); vec3 base = diffuseColor.rgb; float sd=floor(vAux.z+.5);
 if (pat==1||pat==6) { vec2 cs = pat==1 ? vec2(2.3,3.1) : vec2(1.5,3.1); vec2 id=floor(m/cs), f=(fract(m/cs)-.5)*cs; vec2 hs = pat==1 ? vec2(.62,.86) : vec2(.6,1.22); float w=fwidth(m.x)+fwidth(m.y); float a=1.-smoothstep(0.,max(w,.03),box(f,hs,.08)); float r=h21(id+sd*17.31), r2=h21(id*1.7+sd*3.1+4.); float on=step(1.-mix(.12,.62,uNight),r)*step(.06,uNight); vec3 lc = r2<.55?vec3(1.,.72,.34):r2<.75?vec3(1.,.55,.26):r2<.87?vec3(1.,.38,.62):vec3(.42,.84,1.); vec3 gl = mix(vec3(.12,.16,.32),vec3(.32,.42,.62),clamp(f.y/hs.y*.5+.5,0.,1.)); float fr=1.-smoothstep(0.,max(w,.03),box(f,hs+.12,.12)); base=mix(base,base*.78,fr*.8); base=mix(base,gl,a); float cur=.75+.25*step(0.,sin(f.x*9.+r*40.)); em += a*on*lc*cur*(.55+.9*uNight)*(.55+r2*.6)*smoothstep(4.,1.2,w); em += lc*.10*on*uNight*smoothstep(1.2,4.,w); }
 else if (pat==2) { vec2 q=m/vec2(1.6,.8); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q), f=fract(q)-.5; float w=fwidth(q.x)+fwidth(q.y); float l=smoothstep(.5-.035-w,.5-.01,max(abs(f.x),abs(f.y))); base*=mix(1.,.8,l*smoothstep(1.4,.3,w)); base*=.95+.1*h21(id); }
 else if (pat==3) { float q=m.x/.42, w=fwidth(q); float s=sin(q*6.2831)*.5+.5; base*=mix(.62+.5*s,.86,smoothstep(.3,1.2,w)); float r=fract(m.y/.7); base*=1.-.18*smoothstep(.8,1.,r)*smoothstep(1.2,.3,fwidth(m.y/.7)); }
 else if (pat==4) { float q=m.x/.34; base*=.9+.18*h21(vec2(floor(q),3.)); base*=1.-.3*smoothstep(.42,.5,abs(fract(q)-.5))*smoothstep(1.,.2,fwidth(q)); }
 else if (pat==5) { vec2 q=m/vec2(1.3,.55); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; base*=.9+.16*h21(floor(q)); base*=1.-.24*smoothstep(.42,.5,max(abs(f.x),abs(f.y)))*smoothstep(1.4,.3,fwidth(q.x)+fwidth(q.y)); }
 else if (pat==16) { if(texture2D(tNoise,vW.xz*.11).a<.30) discard; }
 else if (pat==17) { base*=.93+.14*texture2D(tNoise,vW.xz*.19).a; }
 else if (pat==18) { base*=mix(.86,1.08,step(.5,fract(m.x/4.6)))*(.92+.16*texture2D(tNoise,vW.xz*.1).b); }
 else if (pat==19) { float up=base.r, hf=base.g, sd2=base.b*7.; vec2 v2=vec2((vW.x+vW.z)*.034+sd2,vW.y*.010); float a1=texture2D(tNoise,v2).a, a2=texture2D(tNoise,vW.xz*.035+vW.y*.006).g, a3=texture2D(tNoise,vec2((vW.x-vW.z)*.022,vW.y*.016)).g; vec3 rk=mix(vec3(.36,.20,.27),vec3(.72,.43,.36),smoothstep(.36,.62,a1)); rk*=mix(.84,1.10,smoothstep(.42,.58,a3)); float gm=up*1.15+(a2-.5)*1.1+(a1-.5)*.35+smoothstep(.16,.0,hf)*.4+smoothstep(.78,1.,hf)*.35; vec3 gc=mix(vec3(.10,.27,.07),vec3(.40,.46,.05),smoothstep(.35,.7,a3*.6+a2*.4)); base=mix(rk,gc,smoothstep(.47,.53,gm)); }
 else if (pat==12) { float s=step(.5,fract((m.x+m.y)/1.6)); base=mix(base,vec3(.12,.1,.16),s); }
 else if (pat==13) { vec2 q=m/vec2(3.,3.); vec2 f=abs(fract(q)-.5); float l=smoothstep(.44,.48,max(f.x,f.y)); base*=1.-.12*l; }
 else if (pat==14) { float p=fract(m.y/3.1); float a=step(.2,p)*step(p,.86); base=mix(base,vec3(.16,.2,.36)+vec3(.08,.1,.14)*p,a*.92); float r=h21(floor(vec2(m.x/3.4,m.y/3.1))+sd*9.); em+=a*step(1.-.5*uNight,r)*mix(vec3(1.,.7,.35),vec3(.5,.8,1.),step(.7,fract(r*7.)))*.75*uNight; }
 else if (pat==15) { float r=length(m); base*=1.-.14*step(.5,fract(r/2.4)); float a=abs(fract(atan(m.y,m.x)/6.2831*16.)-.5); base*=1.-.1*smoothstep(.04,.0,a*r*.4); }
 em += base*glow*(glow>0.? mix(.35,1.,uNight):0.); diffuseColor.rgb=base*(1.-min(glow*.35*uNight,.6));`;
export function worldMaterial(opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: opts.side ?? THREE.FrontSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; attribute vec2 uvm; varying vec4 vAux; varying vec2 vUvm; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvAux=aux; vUvm=uvm; vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + LUZ_P).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (opts.noHole ? '' : SEE)).replace('#include <color_fragment>', '#include <color_fragment>\n' + PAT).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += em;'); conLuz(s, { extra: 'vAux.w' }); };
  m.customProgramCacheKey = () => 'mundo' + (opts.noHole ? 1 : 0) + (opts.side ?? 0); return m;
}
// aplica el recorte "ver a traves" y la luz comun a un MeshLambertMaterial con textura o color propio
export function seeThrough(m, key = 'x', o = {}) { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec2 uRes; uniform float uAspect,uHole,uNight,uTime; uniform vec3 uCar; uniform vec4 uCarV;\nfloat bay(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int k=i.x+i.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[k])+.5)/16.; }').replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + LUZ_P).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (o.solo ? '' : SEE)); conLuz(s, o); }; m.customProgramCacheKey = () => 'ver' + key; return m; }
const _v = new THREE.Vector3();
export function updateHole(p, on = 1) { U.uCar.value.copy(p); _v.copy(p); _v.y += .7; const d = _v.distanceTo(camera.position); _v.applyMatrix4(camera.matrixWorldInverse); const z = -_v.z; _v.copy(p); _v.y += .7; _v.project(camera); U.uCarV.value.set(_v.x, _v.y, z, clamp(12.5 / d, .24, .8)); U.uHole.value = on; renderer.getDrawingBufferSize(U.uRes.value); }
