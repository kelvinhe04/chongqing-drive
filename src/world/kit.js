// Piezas 3D ya hechas: edificios (autores en CREDITS) y objetos de folio-2025 de Bruno Simon (MIT)
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { scene, seeThrough } from '../core/engine.js'; import { solids } from './solid.js'; import META from './meta.json';
export const KIT = {}, PROP = {}, TEX = {}, builds = []; // builds: huellas [x, z, w, d, giro] para quitar pasto y dibujar el mapa
const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), base = import.meta.env.BASE_URL + 'world/', V = new THREE.Vector3();
const DIF = 'vec4 kc=vColor; diffuseColor.rgb*=kc.rgb; float ao=smoothstep(.66,.08,kc.a)*.72;';
function mat(m) {
  const n = new THREE.MeshLambertMaterial({ map: m.map, vertexColors: true, alphaTest: m.name === 'hoja' ? .45 : 0, side: m.name === 'hoja' ? THREE.DoubleSide : THREE.FrontSide }); if (n.map) { n.map.anisotropy = 4; }
  n.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', DIF).replace('#include <emissivemap_fragment>', 'float rj=smoothstep(.30,.62,diffuseColor.r-max(diffuseColor.g,diffuseColor.b)*1.05); totalEmissiveRadiance+=diffuseColor.rgb*rj*uNight*.7; float hl=smoothstep(.50,.10,kc.a); totalEmissiveRadiance+=(sqrt(diffuseColor.rgb)*.6+.12)*vec3(1.,.44,.13)*hl*smoothstep(.45,1.,uNight)*1.15;'); };
  return seeThrough(n, 'kit' + (n.map ? 1 : 0) + (m.name === 'hoja' ? 1 : 0), { extra: 'ao' });
}
export async function loadKit(on = () => { }) {
  const ids = Object.keys(META); let n = 0; const tick = () => on(++n / (ids.length + 3));
  const tex = (k, f, srgb) => new THREE.TextureLoader().loadAsync(base + f).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; TEX[k] = t; tick(); });
  await Promise.all([tex('hoja', 'hoja.png'), tex('losas', 'losas.png'), L.loadAsync(base + 'props.glb').then(g => { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) PROP[o.name] = flat(o); }); tick(); }),
    ...ids.map(id => L.loadAsync(base + id + '.glb').then(g => { g.scene.updateMatrixWorld(true); const P = []; g.scene.traverse(o => { if (o.isMesh) P.push({ g: o.geometry, m: mat(o.material), x: o.matrixWorld.clone() }); }); KIT[id] = P; tick(); }))]);
}
// objeto simple -> formato del constructor (color, brillo, sombra de contacto)
function flat(o, glow = /Light$/.test(o.name) ? 1.9 : 0) { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, N = p.count, P = [], Nn = [], C = [], A = []; for (let i = 0; i < N; i++) { V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).transformDirection(o.matrixWorld); Nn.push(V.x, V.y, V.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); const a = c.itemSize > 3 ? c.getW(i) : 1; A.push(glow, 0, 0, glow ? 0 : Math.min(.8, Math.max(0, (.72 - a) / .6) * .8)); } return { P, N: Nn, C, A, I: [...g.index.array] }; }
// junta varias piezas (con posicion opcional) en una geometria lista para InstancedMesh
export function propGeo(list) { const P = [], N = [], C = [], A = [], U = [], I = []; for (const [k, x = 0, y = 0, z = 0, s = 1] of list) { const q = PROP[k], b = P.length / 3; q.P.forEach((v, i) => P.push(v * s + [x, y, z][i % 3])); N.push(...q.N); C.push(...q.C); A.push(...q.A); for (let i = 0; i < q.P.length / 3; i++) U.push(0, 0); q.I.forEach(i => I.push(b + i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('uvm', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3();
// pone un edificio; o: ry giro, s escala, solid false = sin choque, h alto del choque
export function place(id, x, y, z, o = {}) {
  const ry = o.ry ?? 0, s = o.s ?? 1, me = META[id]; M.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, ry), S.set(s, s, s)); const out = [];
  for (const p of KIT[id]) { const m = new THREE.Mesh(p.g, p.m); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(M, p.x); m.matrixWorld.copy(m.matrix); m.castShadow = m.receiveShadow = true; m.layers.enable(1); scene.add(m); out.push(m); }
  const c = Math.cos(ry), n = Math.sin(ry); if (o.solid !== false) for (const [a, b, w, d] of me.c) { const u = a * s, v = b * s; solids.push([x + u * c + v * n, y - .3, z - u * n + v * c, w * s, (o.h ?? Math.min(7, me.s[1] * .8)) * s, d * s, ry, 1]); }
  builds.push({ id, x, y, z, w: me.s[0] * s, d: me.s[2] * s, ry, c: me.c.map(q => q.map(v => v * s)) }); return out;
}
export const sizeOf = id => META[id].s;
