// Suelo continuo: caminos, aceras, tierra, pasto, roca y orilla pintados en una sola textura, con bordes suaves como en el mundo de Bruno Simon
import * as THREE from 'three';
import { BOUNDS as BB, PADS, PATHS } from './layout.js';
import { GRID, HM, MASK, DIRT, SIDE, roads, roadAt, padDist, groundY, span } from './ground.js';
import { noise, fbm, smooth, clamp, lerp, rng } from '../core/util.js';
import { U, renderer, conLuz, LUZ_P, worldMaterial, P as PQ } from '../core/engine.js'; import { TEX, builds } from './kit.js'; import { solids, round, lamps } from './solid.js'; import { Builder } from './builder.js';
const { nx, nz } = GRID, WX = BB.x1 - BB.x0, WZ = BB.z1 - BB.z0; U.uMap.value.set(BB.x0, BB.z0, 1 / WX, 1 / WZ);
export const GRASS = new Float32Array(nx * nz), pave = new Float32Array(nx * nz), rockA = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const k = j * nx + i, s = SIDE[k], h = HM[k], hx = HM[Math.min(k + 1, nx * nz - 1)] - HM[Math.max(k - 1, 0)], hz = HM[Math.min(k + nx, nx * nz - 1)] - HM[Math.max(k - nx, 0)], sl = Math.hypot(hx, hz) / 4;
  rockA[k] = smooth(.7, 1.15, sl); if (s > 52 && s < 67 && h < 8.7 && h > 2.1) rockA[k] = 1; pave[k] = s > 60 && MASK[k] < 3 ? 1 : 0; GRASS[k] = smooth(0, 1.5, MASK[k]) * smooth(.9, 1.5, h) * (1 - rockA[k]) * (1 - DIRT[k]) * (1 - pave[k]);
}
export let dataTex, heightTex; // alturas: exactas para pasto y agua, suaves para el piso
export const surf = { P: [], I: [] }; const tri = q => { const b = surf.P.length / 3; for (const p of q) surf.P.push(...p); for (let i = 1; i < q.length - 1; i++) surf.I.push(b, b + i, b + i + 1); };
const NS = `uniform sampler2D tNoise; vec4 nz(vec2 p){ return texture2D(tNoise,p); }`;
function groundMat() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => { s.uniforms.tLosas = { value: TEX.losas }; s.uniforms.tMask = { value: maskTex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uNight,uTime; uniform vec2 uRes; uniform vec3 uCar; uniform sampler2D tLosas,tMask; ${NS}`).replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + LUZ_P).replace('#include <color_fragment>', `
 vec2 gq=(vW.xz-uMap.xy)*uMap.zw; vec4 G=texture2D(tGround,gq); vec3 c=G.rgb*G.rgb; vec4 K=texture2D(tMask,gq); float gr=G.a;
 float pv=smoothstep(.35,.75,K.g)*(1.-smoothstep(.2,.6,K.r)); float sl=texture2D(tLosas,vW.xz*.175).r; c=mix(c,c*mix(.56,1.42,sl),pv*(.45+.55*nz(vW.xz*.013).g)*(1.-gr)*.85);
 float rd=smoothstep(.5,.8,K.r); float gn=nz(vW.xz*.19).a; c*=mix(1.,.96+.08*gn,rd); c*=1.+.10*(nz(vW.xz*.045).b-.5)*(1.-rd);
 float far=smoothstep(24.,44.,length(vW.xz-uCar.xz)); float ex=gr*mix(.86,.30,far)*(1.-smoothstep(1.,.3,vW.y)); diffuseColor.rgb=c;`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
 { vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); normal=normalize(mix(normal,fn,.12)); }`); conLuz(s, { extra: 'ex', rebote: '0.' }); };
  m.customProgramCacheKey = () => 'piso'; return m;
}
export function buildTerrain(scene, B) {
  const D = new Float32Array(nx * nz * 4), H = new Uint16Array(nx * nz * 4), hf = THREE.DataUtils.toHalfFloat; for (let k = 0; k < nx * nz; k++) { D[k * 4] = HM[k]; D[k * 4 + 1] = GRASS[k]; H[k * 4] = hf(HM[k]); H[k * 4 + 1] = hf(rockA[k]); H[k * 4 + 2] = hf(clamp(SIDE[k] / 100, -4, 4)); H[k * 4 + 3] = hf(1); }
  dataTex = new THREE.DataTexture(D, nx, nz, THREE.RGBAFormat, THREE.FloatType); dataTex.minFilter = dataTex.magFilter = THREE.NearestFilter; dataTex.needsUpdate = true; heightTex = new THREE.DataTexture(H, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType); heightTex.minFilter = heightTex.magFilter = THREE.LinearFilter; heightTex.needsUpdate = true;
  maskTex = new THREE.DataTexture(new Uint8Array(4), 1, 1); maskTex.needsUpdate = true; const mat = groundMat(), T = 36, nrm = k => { const i = k % nx, j = k / nx | 0, a = HM[j * nx + Math.max(i - 1, 0)] - HM[j * nx + Math.min(i + 1, nx - 1)], b = HM[Math.max(j - 1, 0) * nx + i] - HM[Math.min(j + 1, nz - 1) * nx + i], l = Math.hypot(a, 4, b); return [a / l, 4 / l, b / l]; };
  for (let J = 0; J < nz - 1; J += T) for (let I = 0; I < nx - 1; I += T) {
    const w = Math.min(T, nx - 1 - I) + 1, d = Math.min(T, nz - 1 - J) + 1, P = [], N = [], X = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const k = (J + j) * nx + I + i; P.push(BB.x0 + (I + i) * 2, HM[k], BB.z0 + (J + j) * 2); N.push(...nrm(k)); }
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; X.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(X); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.enable(1); scene.add(m);
  }
  const R = rng(414), BM = new Builder(), WHITE = '#fff0d8', AMBER = '#ffc060'; const mark = (a, b, w0, w1, c) => BM.at(0, 0, 0).poly([[a.x + a.nx * w0, a.y + .035, a.z + a.nz * w0], [b.x + b.nx * w0, b.y + .035, b.z + b.nz * w0], [b.x + b.nx * w1, b.y + .035, b.z + b.nz * w1], [a.x + a.nx * w1, a.y + .035, a.z + a.nz * w1]].reverse(), { c, p: 16 }, [0, 1, 0]);
  roads.forEach(r => {
    const L = r.L, br = r.k === 'bridge', hw = r.w / 2, dirt = r.k === 'dirt', n = L.length, S = [], yo = br ? .03 : 0; let len = 0;
    for (let i = 0; i < n; i++) { const a = L[Math.max(i - 1, 0)], b = L[Math.min(i + 1, n - 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); if (i) len += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); S.push({ x: L[i][0], y: L[i][2] + yo, z: L[i][1], nx: -tz / l, nz: tx / l, v: len }); }
    let cs = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = S[i], b = S[i + 1], e = (s, t, h = 0) => [s.x + s.nx * t, s.y + h, s.z + s.nz * t], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, o = roadAt(mx, mz, r), cross = o && o.d < o.r.w / 2 + 2.6 && !dirt; tri([e(a, -hw - 1), e(a, hw + 1), e(b, hw + 1), e(b, -hw - 1)]);
      if (br) { const [i0, i1] = span(r), full = i >= i0 && i < i1; if (full || Math.max(a.y, b.y) > groundY(mx, mz) + .12) B.at(0, 0, 0).poly([e(a, -hw), e(b, -hw), e(b, hw), e(a, hw)].reverse(), { c: '#8a7390', p: 17 }, [0, 1, 0]); if (full) for (const s of [-1, 1]) { const A = [e(a, s * hw), e(b, s * hw), e(b, s * (hw + 1.1)), e(a, s * (hw + 1.1))], up = (q, h) => [q[0], q[1] + h, q[2]], T1 = A.map(q => up(q, .22)); B.poly(s > 0 ? [...T1].reverse() : T1, { c: '#e2bfb6' }, [0, 1, 0]); const f = [up(A[3], -.9), up(A[2], -.9), up(A[2], .22), up(A[3], .22)]; B.poly(s > 0 ? f : f.reverse(), { c: r.id === 'puenteE' ? '#d7362b' : '#e8cdbd' }); const g = [A[0], A[1], up(A[1], .22), up(A[0], .22)]; B.poly(s > 0 ? g.reverse() : g, { c: '#a98a9a' }); } if (full) B.poly([e(a, -hw - 1.1, -.9), e(b, -hw - 1.1, -.9), e(b, hw + 1.1, -.9), e(a, hw + 1.1, -.9)], { c: '#7c5f80' }); }
      if (dirt) continue; if (!cross) { if (i % 4 < 2) mark(a, b, -.13, .13, AMBER); for (const s of [-1, 1]) mark(a, b, s * (hw - .75) - .07, s * (hw - .75) + .07, WHITE); }
      // cordon de piedras gruesas en las calles de la ciudad
      if (!br && r.id !== 'guilin' && r.id !== 'parque') for (const s of [-1, 1]) { const px = mx + a.nx * s * (hw + .22), pz = mz + a.nz * s * (hw + .22), q = roadAt(px, pz, r); if (q && q.d < q.r.w / 2 + 1.1) continue; let pd = 9; for (const p of PADS) pd = Math.min(pd, padDist(p, px, pz)); if (pd < .3 && r.id !== 'rio') continue; const l = Math.hypot(b.x - a.x, b.z - a.z); CURB.push([px, (a.y + b.y) / 2 - .16, pz, Math.atan2(b.x - a.x, b.z - a.z), l - .1 - R() * .14, .34 + R() * .08, .36 + R() * .1, R()]); }
    }
  });
  // pasos de cebra en los cruces de la ciudad
  const has = (x, z) => { const r = roadAt(x, z); return r && r.d < 1.5 && r.r.k === 'city'; }; for (const x of [-202, -95, 12]) for (const z of [-176, -128, -78]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = dx ? 8.6 : 9.6, cx = x + dx * d, cz = z + dz * d; if (!has(cx, cz) || !has(cx + dx * 3, cz + dz * 3)) continue; const w = dx ? 12 : 10; for (let k = -w / 2 + 1.1; k < w / 2 - .6; k += 1.25) { const [ax, az, ww, dd] = dx ? [cx, cz + k, 2.6, .66] : [cx + k, cz, .66, 2.6]; BM.at(0, 0, 0).poly([[ax - ww / 2, 9.04, az + dd / 2], [ax + ww / 2, 9.04, az + dd / 2], [ax + ww / 2, 9.04, az - dd / 2], [ax - ww / 2, 9.04, az - dd / 2]], { c: WHITE, p: 16 }, [0, 1, 0]); } }
  for (const p of PADS) { const y = p.y; if (p.c) { const [cx, cz, r] = p.c, N = 40; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2; tri([[cx, y, cz], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]]); } } else { const [cx, cz, w, d, an = 0] = p.r, ca = Math.cos(an), sa = Math.sin(an), q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [cx + a * w / 2 * ca + b * d / 2 * sa, y, cz - a * w / 2 * sa + b * d / 2 * ca]); tri(q); if (p.m === 'pasto') BM.at(0, 0, 0).poly(q.map(v => [v[0], v[1] + .02, v[2]]), { c: '#a8bf3c', p: 18, uv: q.map(v => [v[0], v[2]]) }, [0, 1, 0]); } }
  BM.finish(scene, { cast: false, mat: Object.assign(worldMaterial({ noHole: true }), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }) });
}
export const CURB = []; // piedras del cordon, las arma el constructor de la ciudad
export function buildCurbs(B) { const c = ['#e3b6a8', '#d6a3a4', '#ecc4ae', '#cf9fae']; for (const [x, y, z, a, l, w, h, r] of CURB) B.at(x, y, z, a + (r - .5) * .05).box(0, 0, 0, w, h, l, { c: c[r * 4 | 0], b: .09 }); }

// ---------- mapas del piso ----------
let maskTex; export let groundRT;
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return g; };
export function finishGround() {
  const W = PQ().grass > 20000 ? 2048 : 1024, H = Math.round(W * WZ / WX), k = W / WX, X = x => (x - BB.x0) * k, Z = z => (z - BB.z0) * k; // cada capa se dibuja nitida por grupos y se difumina una sola vez
  const LY = {}, on = (l, bl) => { const k = l + bl; if (!LY[k]) { const c = document.createElement('canvas'); c.width = W; c.height = H; LY[k] = { l, bl, g: c.getContext('2d') }; LY[k].g.fillStyle = LY[k].g.strokeStyle = '#fff'; LY[k].g.lineCap = LY[k].g.lineJoin = 'round'; } return LY[k].g; };
  const line = (l, L, w, bl) => { const g = on(l, bl); g.lineWidth = w * k; g.beginPath(); L.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); }, rect = (l, x, z, w, d, a, bl) => { const g = on(l, bl); g.save(); g.translate(X(x), Z(z)); g.rotate(-a); g.fillRect(-w / 2 * k, -d / 2 * k, w * k, d * k); g.restore(); }, disc = (l, x, z, r, bl) => { const g = on(l, bl); g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); };
  for (const r of roads) { if (r.k === 'bridge') { line('dirt', r.L.slice(0, 5), r.w, 1); line('dirt', r.L.slice(-5), r.w, 1); continue; } if (r.k === 'dirt') { line('dirt', r.L, r.w + .6, 1); continue; } const g = r.id === 'guilin' || r.id === 'parque'; line('road', r.L, r.w, .2); if (!g) line('pav', r.L, r.w + 5.4, .5); if (g) line('dirt', r.L, r.w + 3, 1); }
  for (const [a, b, c, d, w] of PATHS) line('dirt', [[a, b], [c + .01, d]], w, .8);
  for (const p of PADS) { if (p.m === 'parque') continue; const l = p.m === 'tierra' ? 'dirt' : p.m === 'pasto' ? 'clr' : 'pav'; if (p.c) disc(l, p.c[0], p.c[1], p.c[2], .5); else rect(l, p.r[0], p.r[1], p.r[2], p.r[3], p.r[4] ?? 0, .5); }
  for (const s of solids) rect('clr', s[0], s[2], s[3] + .5, s[5] + .5, s[6], .3); for (const c of round) if (c[3] < 7) disc('clr', c[0], c[2], c[3] + .15, .3);
  for (const q of builds) rect('dirt', q.x, q.z, q.w * .84 + 1, q.d * .84 + 1, q.ry, 1.3);
  const [road, pav, dirt, clr] = ['road', 'pav', 'dirt', 'clr'].map(l => { const g = cvs(W, H); g.globalCompositeOperation = 'lighten'; for (const q of Object.values(LY)) if (q.l === l) { g.filter = `blur(${q.bl * k}px)`; g.drawImage(q.g.canvas, 0, 0); } g.filter = 'none'; return g; });
  const out = new Uint8Array(W * H * 4); [road, pav, dirt, clr].forEach((g, c) => { const d = g.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) out[i * 4 + c] = d[i * 4]; }); maskTex.dispose(); maskTex.image = { data: out, width: W, height: H }; maskTex.minFilter = THREE.LinearMipmapLinearFilter; maskTex.magFilter = THREE.LinearFilter; maskTex.generateMipmaps = true; maskTex.needsUpdate = true;
  // color final, una sola vez en la tarjeta de video
  groundRT = new THREE.WebGLRenderTarget(W, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); groundRT.texture.anisotropy = 4;
  const sm = new THREE.ShaderMaterial({ uniforms: { tM: { value: maskTex }, tH: { value: heightTex }, tNoise: U.tNoise, uB: { value: new THREE.Vector4(BB.x0, BB.z0, WX, WZ) } }, depthTest: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 u; uniform sampler2D tM,tH; ${NS} uniform vec4 uB; vec3 L(vec3 c){ return pow(c,vec3(2.2)); }
 void main(){ vec2 w=uB.xy+u*uB.zw; vec4 n1=nz(w*.0075), n2=nz(w*.031), n3=nz(w*.11), n4=nz(w*.37); vec2 wob=(vec2(n3.b,n3.a)-.5)*.9+(vec2(n4.r,n4.g)-.5)*.35; vec4 K=texture2D(tM,u+wob/uB.zw), K0=texture2D(tM,u); vec4 h=texture2D(tH,(u*(vec2(${nx - 1}.,${nz - 1}.))+.5)/vec2(${nx}.,${nz}.)); float y=h.r+(n3.g-.5)*.35, sd=h.b*100.; float ci=smoothstep(40.,70.,sd);
  vec3 earth=mix(L(vec3(1.,.66,.33)),L(vec3(.93,.50,.30)),n2.g); earth=mix(earth,L(vec3(.96,.62,.42)),ci*.6); vec3 pave=mix(L(vec3(.95,.70,.50)),L(vec3(.80,.52,.45)),n2.r); vec3 asf=mix(L(vec3(.50,.41,.56)),L(vec3(.60,.48,.60)),n2.b*.7+n4.b*.3);
  vec3 g=mix(L(vec3(.80,.70,.17)),L(vec3(.66,.68,.19)),smoothstep(.35,.75,n1.g)); g=mix(g,L(vec3(.86,.74,.20)),smoothstep(.55,.85,n2.b)*.8); vec3 gs=mix(L(vec3(.60,.72,.22)),L(vec3(.44,.64,.24)),smoothstep(.3,.7,n1.g)); gs=mix(gs,L(vec3(.80,.78,.24)),smoothstep(.5,.85,n2.b)); g=mix(gs,g,ci);
  float rd=smoothstep(.42,.58,K0.r), pv=smoothstep(.35,.65,K.g), di=smoothstep(.35,.7,K.b); float free=(1.-smoothstep(.12,.4,K0.r))*(1.-smoothstep(.3,.62,K.g))*(1.-smoothstep(.25,.62,K.b))*(1.-smoothstep(.2,.6,K0.a)); float rk=smoothstep(.45,.62,h.g+(n3.r-.5)*.25); float patchy=smoothstep(.20,.30,n1.b*.72+n2.a*.28); float ga=free*(1.-rk)*patchy*smoothstep(1.15,1.6,y);
  vec3 c=earth; c=mix(c,pave,pv); c=mix(c,asf,rd); vec3 rock=mix(L(vec3(.62,.50,.66)),L(vec3(.84,.64,.66)),n3.r); rock=mix(rock,g,smoothstep(.62,.8,n3.g)*.6); c=mix(c,rock,rk*(1.-rd)); c=mix(c,g,smoothstep(.05,.5,ga));
  vec3 sand=L(vec3(1.,.74,.42)); c=mix(c,sand,smoothstep(1.5,.9,y)*(1.-rd)*(1.-pv)); c=mix(c,L(vec3(.36,.76,.72)),smoothstep(.25,-.5,y)); c=mix(c,L(vec3(.08,.22,.38)),smoothstep(-.6,-3.2,y)); gl_FragColor=vec4(sqrt(c),ga); }` });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sm); q.frustumCulled = false; sc.add(q); const old = renderer.getRenderTarget(); renderer.setRenderTarget(groundRT); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(old); U.tGround.value = groundRT.texture; sm.dispose();
  // luces cerca del piso: rgb = luz, a = altura del piso
  const w = 1024, hh = Math.round(w * WZ / WX), g = cvs(w, hh), kk = w / WX; g.globalCompositeOperation = 'lighter'; for (const [x, , z, r, c] of lamps) { const px = (x - BB.x0) * kk, pz = (z - BB.z0) * kk, R = r * 1.25 * kk, gr = g.createRadialGradient(px, pz, 0, px, pz, R), col = new THREE.Color(c), s = a => `rgba(${[col.r, col.g, col.b].map(v => Math.sqrt(v) * 255 | 0)},${a})`; gr.addColorStop(0, s(.85)); gr.addColorStop(.3, s(.5)); gr.addColorStop(.65, s(.16)); gr.addColorStop(1, s(0)); g.fillStyle = gr; g.fillRect(px - R, pz - R, R * 2, R * 2); }
  const im = g.getImageData(0, 0, w, hh).data, ld = new Uint8Array(im); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const a = Math.min(nx - 1, Math.round(i / w * (nx - 1))), b = Math.min(nz - 1, Math.round(j / hh * (nz - 1))); ld[(j * w + i) * 4 + 3] = clamp((HM[b * nx + a] + 7) / 32) * 255; } const lt = new THREE.DataTexture(ld, w, hh); lt.minFilter = lt.magFilter = THREE.LinearFilter; lt.needsUpdate = true; U.tLamp.value = lt;
}
