// Letreros: un atlas dibujado en canvas y una sola malla luminosa
import * as THREE from 'three';
import { U, seeThrough } from '../core/engine.js';
const S = 4096; const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
let X = 4, Yy = 4, RH = 0; const cache = new Map(); const P = [], N = [], UV = [], G = [], I = [];
export const FONT = { sc: '900 {}px "SC", "Noto Sans SC", sans-serif', br: '400 {}px "Pincel", "SC", serif', la: '800 {}px "Overpass", sans-serif', bu: '400 {}px "Bungee", sans-serif' };
export const font = (k, s) => FONT[k].replace('{}', s);
function alloc(w, h) { w = Math.ceil(w); h = Math.ceil(h); if (X + w + 4 > S) { X = 4; Yy += RH + 4; RH = 0; } if (Yy + h > S) { console.warn('atlas de letreros lleno'); return [4, 4]; } const r = [X, Yy]; X += w + 4; RH = Math.max(RH, h); return r; }
export function draw(key, w, h, fn) { if (cache.has(key)) return cache.get(key); const [x, y] = alloc(w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(g, w, h); g.restore(); const r = [(x + .5) / S, 1 - (y + h - .5) / S, (x + w - .5) / S, 1 - (y + .5) / S]; cache.set(key, r); return r; }
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export function fit(g, t, k, max, size) { let s = size; g.font = font(k, s); const w = g.measureText(t).width; if (w > max) { s = Math.floor(s * max / w); g.font = font(k, s); } return s; }
// letrero de tienda; v = vertical
export function shopSign(t, o = {}) {
  const v = o.v, n = [...t].length, u = o.u ?? 58, w = v ? u * 1.25 : u * (o.lat ? .62 : 1.02) * n + 26, h = v ? u * 1.04 * n + 24 : u * 1.35; const key = 'sh' + t + (o.bg ?? '') + (o.fg ?? '') + (v ? 'v' : '') + (o.k ?? '') + u;
  const r = draw(key, w, h, (g, w, h) => { g.fillStyle = o.bg ?? '#7a1420'; g.fillRect(0, 0, w, h); g.strokeStyle = o.br ?? o.fg ?? '#ffd27a'; g.lineWidth = 3.5; rr(g, 5, 5, w - 10, h - 10, 7); g.stroke(); g.fillStyle = o.fg ?? '#ffd27a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(o.k ?? 'sc', u * .82); if (v) [...t].forEach((c, i) => g.fillText(c, w / 2, 12 + u * 1.04 * (i + .5) + 3)); else { fit(g, t, o.k ?? 'sc', w - 24, u * .86); g.fillText(t, w / 2, h / 2 + 3); } }); return { r, a: w / h };
}
// senal azul de carretera bilingue
export function roadSign(zh, la, o = {}) { const W = o.w ?? 560, H = o.h ?? 250; const r = draw('rd' + zh + la, W, H, (g, w, h) => { g.fillStyle = o.bg ?? '#1452b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 7; rr(g, 11, 11, w - 22, h - 22, 18); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, zh, 'sc', w - 60, 98); g.fillText(zh, w / 2, h * .39); fit(g, la, 'la', w - 60, 52); g.fillText(la, w / 2, h * .74); }); return { r, a: W / H }; }
// agrega un cuadro: centro, ancho, alto, giro en Y; dos = doble cara
export function put(s, x, y, z, w, h, ry = 0, o = {}) { const r = s.r ?? s, c = Math.cos(ry), n = Math.sin(ry); const face = (sg) => { const b = P.length / 3, hw = w / 2 * sg; for (const [a, d] of [[-hw, -h / 2], [hw, -h / 2], [hw, h / 2], [-hw, h / 2]]) P.push(x + a * c + n * .02 * sg, y + d, z - a * n + c * .02 * sg); for (let i = 0; i < 4; i++) { N.push(n * sg, 0, c * sg); G.push(o.g ?? 1); } UV.push(r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }; face(1); if (o.dos) face(-1); }
export function finishSigns(scene) {
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gl; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=gl;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG; uniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*vG*mix(.25,1.25,uNight); diffuseColor.rgb*=1.-min(vG*.5,.5)*uNight;'); }; seeThrough(m, 'letrero');
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); q.setAttribute('gl', new THREE.Float32BufferAttribute(G, 1)); q.setIndex(I); const o = new THREE.Mesh(q, m); o.receiveShadow = true; o.frustumCulled = false; o.layers.enable(1); scene.add(o); return o;
}
