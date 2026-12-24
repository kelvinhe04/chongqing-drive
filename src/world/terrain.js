// Suelo, carreteras, explanadas y puentes. Devuelve ademas los triangulos para la fisica.
import * as THREE from 'three';
import { BOUNDS as BB, PADS, Y } from './layout.js';
import { GRID, HM, MASK, DIRT, SIDE, roads, roadAt, padDist, groundY, riverSide } from './ground.js';
import { noise, fbm, smooth, clamp, lerp } from '../core/util.js';
import { U } from '../core/engine.js';
const { nx, nz } = GRID, col = new THREE.Color(), G1 = new THREE.Color('#6fae3f'), G2 = new THREE.Color('#b3c94b'), G3 = new THREE.Color('#4f9a55'), G4 = new THREE.Color('#e0b94a');
export const GRASS = new Float32Array(nx * nz), HUE = new Float32Array(nx * nz);
export function grassColor(x, z, out) { const a = noise(x * .035, z * .035) * .5 + .5, b = noise(x * .09 + 40, z * .09) * .5 + .5, g = noise(x * .018 - 9, z * .018 + 30); out.copy(G1).lerp(G2, smooth(.35, .85, a)).lerp(G3, smooth(.55, .95, b) * .7); if (g > .25) out.lerp(G4, smooth(.25, .6, g) * .55); return out; }
export let dataTex; // R altura, G pasto, BA libre -> usado por el pasto y el agua
export const pave = new Float32Array(nx * nz), rockA = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const k = j * nx + i, x = BB.x0 + i * 2, z = BB.z0 + j * 2, s = SIDE[k], h = HM[k]; const hx = HM[Math.min(k + 1, nx * nz - 1)] - HM[Math.max(k - 1, 0)], hz = HM[Math.min(k + nx, nx * nz - 1)] - HM[Math.max(k - nx, 0)], sl = Math.hypot(hx, hz) / 4;
  const park = noise(x * .03 + 7, z * .03 - 3); const city = s > 64 ? 1 : 0; pave[k] = city && !(park > .12 && MASK[k] > 3.2) ? 1 : 0; rockA[k] = smooth(.75, 1.25, sl); if (s > 52 && s < 67 && h < 8.7 && h > 2.1) rockA[k] = 1;
  const edge = smooth(.0, 1.5, MASK[k]) * smooth(.9, 1.5, h) * (1 - rockA[k]) * (1 - DIRT[k]); GRASS[k] = edge * (1 - pave[k]) * (s > 24 && s < 64 ? smooth(-.35, .1, noise(x * .05, z * .05)) * .85 : 1); HUE[k] = h;
}
function groundMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tw; varying vec4 vT; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvT=tw; vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vT; varying vec3 vW; uniform float uNight,uTime;\nfloat h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
 float n=ns(vW.xz*.8)*.6+ns(vW.xz*2.7)*.4; vec3 g=diffuseColor.rgb*(.86+.26*n);
 vec3 soil=mix(vec3(.47,.42,.20),vec3(.62,.55,.28),n); vec3 sand=mix(vec3(.74,.70,.44),vec3(.88,.84,.58),n);
 float gr=smoothstep(.30,.42,vT.y+(n-.5)*.35); vec3 c=mix(soil,g,gr); c=mix(c,sand,smoothstep(1.55,1.0,vW.y+(n-.5)*.5)*(1.-vT.w)); c=mix(c,vec3(.22,.33,.38),smoothstep(.1,-2.2,vW.y));
 vec2 q=vW.xz/vec2(2.4,1.2); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float w=fwidth(q.x)+fwidth(q.y); vec3 pv=mix(vec3(.60,.57,.58),vec3(.70,.66,.64),h21(floor(q))); pv*=1.-.17*smoothstep(.46-w,.49,max(f.x,f.y))*smoothstep(1.2,.2,w); float pa=smoothstep(.42,.5,vT.x); c=mix(c,pv,pa); c=mix(c,vec3(.80,.76,.72),smoothstep(.36,.41,vT.x)*(1.-smoothstep(.49,.53,vT.x)));
 float ly=vW.y*.62+ns(vW.xz*.16)*1.6; vec3 rk=mix(vec3(.46,.42,.50),vec3(.66,.58,.58),h21(vec2(floor(ly),floor(ns(vW.xz*.11)*5.)))); rk*=.80+.2*smoothstep(.0,.16,fract(ly)); rk=mix(rk,g*.9,smoothstep(.55,.66,ns(vW.xz*.3+vW.y*.35)+(n-.5)*.35)*.85); c=mix(c,rk,smoothstep(.45,.6,vT.z+(n-.5)*.2)); diffuseColor.rgb=c;`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if(vT.z>.45){ normal=normalize(mix(normal,normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),.75)); }'); };
  return m;
}
export const surf = { P: [], I: [] }; const tri = q => { const b = surf.P.length / 3; for (const p of q) surf.P.push(...p); for (let i = 1; i < q.length - 1; i++) surf.I.push(b, b + i, b + i + 1); };
export function buildTerrain(scene, B) {
  const mat = groundMat(), T = 36, nrm = k => { const i = k % nx, j = k / nx | 0, a = HM[j * nx + Math.max(i - 1, 0)] - HM[j * nx + Math.min(i + 1, nx - 1)], b = HM[Math.max(j - 1, 0) * nx + i] - HM[Math.min(j + 1, nz - 1) * nx + i], l = Math.hypot(a, 4, b); return [a / l, 4 / l, b / l]; };
  for (let J = 0; J < nz - 1; J += T) for (let I = 0; I < nx - 1; I += T) {
    const w = Math.min(T, nx - 1 - I) + 1, d = Math.min(T, nz - 1 - J) + 1, P = [], N = [], C = [], W = [], X = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const k = (J + j) * nx + I + i, x = BB.x0 + (I + i) * 2, z = BB.z0 + (J + j) * 2; P.push(x, HM[k], z); N.push(...nrm(k)); grassColor(x, z, col); C.push(col.r, col.g, col.b); W.push(pave[k], GRASS[k] > .02 ? .35 + GRASS[k] * .65 : 0, rockA[k], SIDE[k] > 50 ? 1 : 0); }
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; X.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('tw', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(X); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.enable(1); scene.add(m);
  }
  // carreteras
  roads.forEach((r, ri) => {
    const L = r.L, br = r.k === 'bridge', hw = r.w / 2, dirt = r.k === 'dirt', yo = dirt ? .05 : .03 + ri * .006, n = L.length, S = []; let len = 0;
    for (let i = 0; i < n; i++) { const a = L[Math.max(i - 1, 0)], b = L[Math.min(i + 1, n - 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); if (i) len += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); S.push({ x: L[i][0], y: L[i][2] + yo, z: L[i][1], nx: -tz / l, nz: tx / l, v: len }); }
    for (let i = 0; i < n - 1; i++) {
      const a = S[i], b = S[i + 1], e = (s, t, h = 0) => [s.x + s.nx * t, s.y + h, s.z + s.nz * t]; const o = roadAt((a.x + b.x) / 2, (a.z + b.z) / 2, r), cross = o && o.d < o.r.w / 2 + 3.2 && o.r.k !== 'dirt' && !dirt;
      const uv = [[-hw, a.v], [hw, a.v], [hw, b.v], [-hw, b.v]]; B.at(0, 0, 0); if (r.k !== 'dirt') { B.poly([e(a, -hw), e(b, -hw), e(b, hw), e(a, hw)].reverse(), { c: '#62636e', p: cross ? 0 : 10, s: hw, uv: [uv[0], uv[3], uv[2], uv[1]].reverse() }, [0, 1, 0]); } else B.poly([e(a, -hw), e(b, -hw), e(b, hw), e(a, hw)].reverse(), { c: '#b98254', p: 11, uv: [uv[0], uv[3], uv[2], uv[1]].reverse() }, [0, 1, 0]);
      tri([e(a, -hw - 1), e(a, hw + 1), e(b, hw + 1), e(b, -hw - 1)]);
      if (!dirt && !br) for (const s of [-1, 1]) { const mx = (a.x + b.x) / 2 + a.nx * s * (hw + .3), mz = (a.z + b.z) / 2 + a.nz * s * (hw + .3), q = roadAt(mx, mz, r); if (q && q.d < q.r.w / 2 + .5) continue; let pd = 9; for (const p of PADS) pd = Math.min(pd, padDist(p, mx, mz)); if (pd < .4) continue; const A = [e(a, s * hw), e(b, s * hw), e(b, s * (hw + .5)), e(a, s * (hw + .5))], up = q => [q[0], q[1] + .11, q[2]], O = { c: '#cfc8c8' }; const top = A.map(up); B.poly(s > 0 ? top.reverse() : top, O, [0, 1, 0]); const w1 = [A[0], A[1], up(A[1]), up(A[0])]; B.poly(s > 0 ? w1.reverse() : w1, O); const w2 = [A[3], A[2], up(A[2]), up(A[3])]; B.poly(s > 0 ? w2 : w2.reverse(), O); }
      if (br) { for (const s of [-1, 1]) { const A = [e(a, s * hw, -.0), e(b, s * hw), e(b, s * (hw + 1.1)), e(a, s * (hw + 1.1))]; const up = (q, h) => [q[0], q[1] + h, q[2]]; const T1 = A.map(q => up(q, .18)); B.poly(s > 0 ? [...T1].reverse() : T1, { c: '#d9c9cf' }, [0, 1, 0]); const f = [up(A[3], -.9), up(A[2], -.9), up(A[2], .18), up(A[3], .18)]; B.poly(s > 0 ? f : f.reverse(), { c: r.id === 'puenteE' ? '#d7362b' : '#e8dcd4' }); const g = [A[0], A[1], up(A[1], .18), up(A[0], .18)]; B.poly(s > 0 ? g.reverse() : g, { c: '#bfaeb8' }); } B.poly([e(a, -hw - 1.1, -.9), e(b, -hw - 1.1, -.9), e(b, hw + 1.1, -.9), e(a, hw + 1.1, -.9)], { c: '#8a7486' }); }
    }
  });
  // explanadas
  for (const p of PADS) { const c = { plaza: ['#cbb09c', 2], loza: ['#a29cab', 13], tierra: ['#c08a5a', 11], pasto: ['#7fb548', 0] }[p.m], y = p.y + .02, O = { c: c[0], p: c[1] }; B.at(0, 0, 0); if (p.c) { const [cx, cz, r] = p.c, N = 56; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, q = [[cx, y, cz], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]]; B.poly(q, { ...O, p: 15, uv: q.map(v => [v[0] - cx, v[2] - cz]) }, [0, 1, 0]); tri([...q].reverse().reverse()); } } else { const [cx, cz, w, d, an = 0] = p.r, ca = Math.cos(an), sa = Math.sin(an), q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [cx + a * w / 2 * ca + b * d / 2 * sa, y, cz - a * w / 2 * sa + b * d / 2 * ca]); const o2 = p.m === 'tierra' ? { c: '#c08a5a' } : O; B.poly(q, { ...o2, uv: q.map(v => [v[0], v[2]]) }, [0, 1, 0]); tri(q); } }
  // textura con altura y pasto
  const D = new Float32Array(nx * nz * 4); for (let k = 0; k < nx * nz; k++) { const i = k % nx, j = k / nx | 0; grassColor(BB.x0 + i * 2, BB.z0 + j * 2, col); D[k * 4] = HM[k]; D[k * 4 + 1] = GRASS[k]; D[k * 4 + 2] = Math.floor(col.r * 255) + Math.floor(col.g * 255) * 256; D[k * 4 + 3] = col.b; }
  dataTex = new THREE.DataTexture(D, nx, nz, THREE.RGBAFormat, THREE.FloatType); dataTex.minFilter = dataTex.magFilter = THREE.NearestFilter; dataTex.needsUpdate = true;
}
