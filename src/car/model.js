// Carga los carros convertidos y arma la jerarquia: carroceria + 4 ruedas (la derecha es espejo de la izquierda)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import META from './meta.json';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map(), lites = new Map();
export const metaOf = id => META[id];
const get = (map, url, id) => { if (!map.has(id)) map.set(id, loader.loadAsync(url + id + '.glb').catch(e => { map.delete(id); throw e; })); return map.get(id); };
export const preload = id => get(cache, './cars/', id);

export async function loadCar(id) {
  const g = await get(cache, './cars/', id), m = META[id], src = {}; g.scene.traverse(o => { if (/^(body|wheel_[fr]|cal_[fr])$/.test(o.name)) src[o.name] = o; });
  const root = new THREE.Group(), mats = new Map(), paints = [], glass = [], lights = [];
  const mat = a => { if (!mats.has(a)) { const n = a.clone(); mats.set(a, n); n.name = a.name; if (a.name === 'paint') { n.userData.base = a.color.clone(); paints.push(n); } if (/glass/.test(a.name)) { glass.push(n); n.depthWrite = false; } if (/light/i.test(a.name)) lights.push(n); n.envMapIntensity = a.name === 'paint' ? 1.15 : 1; } return mats.get(a); };
  const dup = (o, sx = 1) => { const c = o.clone(true), w = new THREE.Group(); w.add(c); c.traverse(k => { if (k.isMesh) { k.material = mat(k.material); k.castShadow = !/glass/.test(k.material.name); k.receiveShadow = true; if (/glass/.test(k.material.name)) k.renderOrder = 3; } }); w.scale.x = sx; return w; };
  const body = new THREE.Group(); body.add(dup(src.body)); root.add(body);
  const wheels = [['f', 1], ['f', -1], ['r', 1], ['r', -1]].map(([ax, s]) => { const [x, y, z, r] = m[ax], piv = new THREE.Group(), steer = new THREE.Group(), spin = new THREE.Group(); piv.position.set(x * s, y, z); if (src['wheel_' + ax]) spin.add(dup(src['wheel_' + ax], s)); steer.add(spin); if (src['cal_' + ax]) steer.add(dup(src['cal_' + ax], s)); piv.add(steer); root.add(piv); return { piv, steer, spin, r, x: x * s, y, z, front: ax === 'f' }; });
  return { id, root, body, wheels, meta: m, paints, glass, lights, mats: [...mats.values()], setPaint(c) { for (const p of paints) { if (!c) p.color.copy(p.userData.base); else p.color.set(c); } } };
}
export async function loadLite(id) { const g = await get(lites, './cars/lite/', id), o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh) { const c = m.clone(); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); o[m.material.name] = c; } }); return o; }
