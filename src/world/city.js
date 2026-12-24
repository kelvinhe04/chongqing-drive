// Chongqing: edificios, avenidas, faroles y vegetacion urbana. Todo son piezas simples del constructor.
import { ROADS } from './layout.js'; import { roadAt, roads, padDist, groundY, riverSide, surfaceY } from './ground.js'; import { PADS } from './layout.js';
import { rng, lerp, clamp } from '../core/util.js'; import { shopSign, roadSign, put } from './signs.js';
export const solids = []; // cajas fijas para la fisica: [x, y, z, w, h, d, giro]
export const lamps = [], pools = []; // luces: [x, y, z, radio, color]
const R = rng(77), pick = a => a[Math.floor(R() * a.length)];
const WALL = ['#e7b7a0', '#d99a8f', '#c9a4c4', '#a9b7dc', '#e9cfa4', '#b8c9c0', '#d8b0b8', '#93a0cf', '#efc59a', '#c58f9e'], ROOF = ['#3f4a6b', '#5b3f58', '#46566f', '#6b4550'], NEON = ['#ff4d8d', '#ffb238', '#3fe0ff', '#ff6a3d', '#9d6bff', '#46f0b0'];
const SH = ['火锅', '小面', '串串香', '老茶馆', '江湖菜', '奶茶', '药房', '超市', '理发', '书店', '烧烤', '豆花饭', '面馆', '酒吧', '网吧', '花店', '旅馆', '麻辣烫', '冰粉', '酸辣粉', '抄手', '糖水铺', '照相馆', '修车', '宾馆', '重庆', '山城', '好吃街'];
const SC = [['#7a1420', '#ffd27a'], ['#0e2a5e', '#8fe6ff'], ['#3a0f4a', '#ff9ad5'], ['#0f3d33', '#9dffd0'], ['#5a2408', '#ffc06a'], ['#1a1430', '#ff6a8a'], ['#6a0f12', '#fff0c8']];
const sgn = (t, v, k) => { const [bg, fg] = pick(SC); return shopSign(t, { v, bg, fg, k: k ?? (R() < .3 ? 'br' : 'sc') }); };

// edificio residencial o de vidrio, con tiendas abajo
export function tower(B, x, z, w, d, h, o = {}) {
  const y = (o.y ?? 9) - .3, s = Math.floor(R() * 90) + 1, glass = o.glass ?? R() < .25, wall = o.c ?? pick(WALL), base = Math.min(4.2, h * .4); B.at(x, y, z, o.ry ?? 0); solids.push([x, y, z, w, h, d, o.ry ?? 0]);
  // planta baja con vitrinas
  B.box(0, 0, 0, w, base, d, { c: '#6a5468', p: 0 }); const n = Math.max(1, Math.round(w / 4.4)); for (const f of [1, -1]) for (let i = 0; i < n; i++) { const cx = -w / 2 + (i + .5) * w / n, cw = w / n - .7, lit = pick(['#ffcf8a', '#ffd9a0', '#ff9fc0', '#9fe8ff', '#ffc07a']); const q = [[cx - cw / 2, .25, f * (d / 2 + .04)], [cx + cw / 2, .25, f * (d / 2 + .04)], [cx + cw / 2, base - 1.25, f * (d / 2 + .04)], [cx - cw / 2, base - 1.25, f * (d / 2 + .04)]]; B.poly(f > 0 ? q : q.reverse(), { c: lit, g: .85 }); if (R() < .75) { const a = [[cx - cw / 2, base - 1.1, f * (d / 2)], [cx + cw / 2, base - 1.1, f * (d / 2)], [cx + cw / 2, base - 1.75, f * (d / 2 + 1.3)], [cx - cw / 2, base - 1.75, f * (d / 2 + 1.3)]]; const ac = pick(['#d7362b', '#1f8a7a', '#ffb238', '#3d6fd0']); B.poly(f > 0 ? a.reverse() : a, { c: ac }); B.poly(f > 0 ? [...a].reverse() : [...a].reverse(), { c: ac }); } }
  const T = glass ? 14 : 1; const hh = h - base; const setb = h > 26 && R() < .5; const h1 = setb ? hh * lerp(.55, .75, R()) : hh; B.box(0, base, 0, w, h1, d, { c: glass ? pick(['#5f74b8', '#6d63b0', '#4f8aa8']) : wall, p: T, s, top: '#75647c', topP: 13 });
  if (setb) B.box(0, base + h1, 0, w * .72, hh - h1, d * .72, { c: glass ? '#6d63b0' : wall, p: T, s: s + 3, top: '#75647c', topP: 13 });
  const top = h, tw = setb ? w * .72 : w, td = setb ? d * .72 : d;
  // pretil, tanque y antena
  for (const [a, b, c, e] of [[0, td / 2 - .15, tw, .3], [0, -td / 2 + .15, tw, .3], [tw / 2 - .15, 0, .3, td], [-tw / 2 + .15, 0, .3, td]]) B.box(a, top, b, c, .7, e, { c: glass ? '#c7d2f2' : '#8d6f86' });
  if (R() < .6) { const cx = (R() - .5) * tw * .5, cz = (R() - .5) * td * .4; B.cyl(cx, top, cz, 1.1, 1.1, 1.9, { c: '#c9b7c9' }, 9); B.cyl(cx, top + 1.9, cz, 1.25, .1, .6, { c: '#7a647c' }, 9); } if (h > 20 && R() < .6) { B.cyl(tw * .28, top, 0, .12, .05, 5, { c: '#d9c9d9' }, 5); B.box(tw * .28, top + 5, 0, .4, .4, .4, { c: '#ff3b3b', g: 2.4 }); }
  // aristas de neon
  if (h > 14 && R() < .62) { const c = pick(NEON); for (const [a, b] of pick([[[1, 1], [-1, 1]], [[1, 1], [-1, 1], [1, -1], [-1, -1]], [[1, 1]]])) B.box(a * w / 2, base, b * d / 2, .22, h1, .22, { c, g: 1.5 }); B.box(0, base + h1 - .1, d / 2 + .06, w + .3, .24, .24, { c, g: 1.5 }); }
  // aires acondicionados y balcones
  if (!glass) for (let i = 0; i < Math.min(12, h / 3); i++) { const f = R() < .7 ? 1 : -1, ax = (Math.floor(R() * (w / 2.3)) + .5) * 2.3 - w / 2 + 1.1, ay = base + Math.floor(R() * (h1 / 3.1)) * 3.1 + .35; if (Math.abs(ax) < w / 2 - .5) B.box(ax, ay, f * (d / 2 + .3), .95, .62, .6, { c: '#e9dfe6' }); }
  // letreros
  const ry = o.ry ?? 0, wp = (a, b, c) => [x + a * Math.cos(ry) + c * Math.sin(ry), y + b, z - a * Math.sin(ry) + c * Math.cos(ry)];
  for (const f of [1, -1]) for (let i = 0; i < n; i++) if (R() < .82) { const s = sgn(pick(SH)), hh = .95, ww = Math.min(w / n - .5, hh * s.a), p = wp(-w / 2 + (i + .5) * w / n, base - .52, f * (d / 2 + .1)); put(s, ...p, ww, hh, ry + (f < 0 ? Math.PI : 0)); }
  if (h > 11) for (const e of [1, -1]) if (R() < .7) { const s = sgn(pick(SH) + (R() < .4 ? pick(['店', '王', '城']) : ''), true), H = Math.min(6.4, h - base - 2), ww = H * s.a, p = wp(e * (w / 2 - .3), base + 1 + H / 2 + R() * Math.max(0, Math.min(h1 - H - 2, 8)), d / 2 + ww / 2 + .25); put(s, ...p, ww, H, ry + Math.PI / 2, { dos: 1, g: 1.1 }); }
  if (h > 24 && R() < .5) { const s = sgn(pick(['重庆', '山城', '渝中', '江北', '解放碑', '洪崖洞', '南山']), false), H = 3.4, p = wp(0, base + h1 + 2.1, d / 2 - .4); if (!setb) put(s, ...p, Math.min(w * .9, H * s.a), H, ry, { dos: 1, g: 1.3 }); }
}
// casa antigua de tejas y madera
export function house(B, x, z, w, d, fl = 2, o = {}) {
  const y = (o.y ?? 9) - .25, h = fl * 3.1; B.at(x, y, z, o.ry ?? 0); solids.push([x, y, z, w, h + 2, d, o.ry ?? 0]); B.box(0, 0, 0, w, h, d, { c: pick(['#8a4a3a', '#a3563f', '#c98a5f', '#7a4550']), p: 4 });
  for (let f = 0; f < fl; f++) { const n = Math.max(2, Math.round(w / 2.6)); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const cx = -w / 2 + (i + .5) * w / n, q = [[cx - .8, f * 3.1 + .8, s * (d / 2 + .05)], [cx + .8, f * 3.1 + .8, s * (d / 2 + .05)], [cx + .8, f * 3.1 + 2.5, s * (d / 2 + .05)], [cx - .8, f * 3.1 + 2.5, s * (d / 2 + .05)]]; B.poly(s > 0 ? q : q.reverse(), { c: R() < .75 ? '#ffc470' : '#4a3a55', g: R() < .75 ? .95 : 0 }); } B.box(0, f * 3.1 + 2.9, 0, w + .5, .26, d + .5, { c: '#5a2f30' }); }
  B.roof(0, h, 0, w + 2.2, d + 2.2, 2.4, { c: pick(ROOF), up: .8 }); for (const s of [-1, 1]) lantern(B, s * (w / 2 - .4), h - .5, d / 2 + .9, .34); const ry = o.ry ?? 0, s = sgn(pick(SH), false, 'br'); put(s, x + Math.sin(ry) * (d / 2 + .3), y + 2.95, z + Math.cos(ry) * (d / 2 + .3), Math.min(w * .6, 1.2 * s.a), 1.2, ry);
}
export function lantern(B, x, y, z, r = .4, c = '#ff4632') { B.cyl(x, y - r * .8, z, r * .55, r, r * .5, { c, g: 1.35, noTop: 1 }, 8); B.cyl(x, y - r * .3, z, r, r, r * .6, { c, g: 1.35, noTop: 1 }, 8); B.cyl(x, y + r * .3, z, r, r * .55, r * .5, { c, g: 1.35 }, 8); B.cyl(x, y + r * .8, z, r * .35, r * .35, r * .16, { c: '#ffc24a', g: .8 }, 6); B.cyl(x, y - r * 1.5, z, .02, .08, r * .7, { c: '#ffb238', g: .5 }, 4); }
export function lamp(B, x, z, ry, o = {}) { const y = o.y ?? surfaceY(x, z) - .1; B.at(x, y, z, ry); if (o.old) { B.cyl(0, 0, 0, .16, .1, 4.2, { c: '#3a2a44' }, 6); B.box(0, 4.1, 0, 1.7, .1, .1, { c: '#3a2a44' }); for (const s of [-1, 1]) lantern(B, s * .75, 3.6, 0, .36); lamps.push([x, y + 3.6, z, 7, '#ff7a45']); } else { B.cyl(0, 0, 0, .14, .09, 6, { c: '#4a3d5c' }, 6); B.box(0, 5.9, 1.0, .12, .12, 2.1, { c: '#4a3d5c' }); B.box(0, 5.74, 1.8, .42, .16, .95, { c: '#ffdba0', g: 2.6 }); lamps.push([x + Math.sin(ry) * 1.8, y + 5.7, z + Math.cos(ry) * 1.8, 8.5, '#ffb866']); } solids.push([x, y, z, .3, 4, .3, 0]); }

export const free = (x, z, m) => { const r = roadAt(x, z); if (r && r.d < r.r.w / 2 + m) return false; for (const p of PADS) if (padDist(p, x, z) < m) return false; return true; };
export function buildCity(B, BO) {
  // manzanas: [x0, x1, z0, z1, alto min, alto max, tipo]
  const rows = [[-196, -101, -103, -92, 16, 27], [-196, -101, -117, -107, 6, 9, 'h'], [-196, -101, -155, -143, 18, 30], [-196, -101, -169, -159, 6, 10, 'h'], [-88, 6, -155, -143, 17, 28], [-88, 6, -169, -159, 6, 10, 'h'], [-243, -209, -212, -88, 22, 44, 'g'], [-196, 6, -214, -192, 26, 58, 'n'], [26, 60, -214, -209, 20, 30],
    [-196, -8, -68, -60, 5, 8, 'h'], [-196, -20, -55, -44, 12, 19], [-196, -30, -40, -27, 17, 30], [-196, -72, -23, -11, 15, 27]];
  for (const [x0, x1, z0, z1, a, b, k] of rows) {
    if (k === 'g') { for (let x = x0 + 8; x < x1; x += 18) for (let z = z0 + 8; z < z1; z += 19) if (free(x, z, 9)) tower(B, x + R() * 2, z + R() * 2, 12 + R() * 3, 12 + R() * 3, lerp(a, b, R())); continue; }
    let x = x0; const d = z1 - z0; while (x < x1 - 7) { const w = Math.min(k === 'h' ? 8 + R() * 5 : 10 + R() * 6, x1 - x), cx = x + w / 2, cz = (z0 + z1) / 2; x += w + (k === 'h' ? 1.6 : 2.6) + (R() < .2 ? 5 : 0); if (w < 7) break; if (!free(cx, cz, Math.max(w, d) / 2 + (k === 'h' ? 0 : .5)) && !free(cx, cz, d / 2 + 1.5)) continue; if (![[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([p, q]) => free(cx + p * w / 2, cz + q * d / 2, 1.2) && riverSide(cx + p * w / 2, cz + q * d / 2) > 67)) continue; if (k === 'n' && cx > -66 && cx < 16) continue; if (k === 'h') house(B, cx, cz, w, d - .8, R() < .5 ? 2 : 3 - (b < 9 ? 1 : 0)); else tower(B, cx, cz, w, d - (k === 'n' ? R() * 7 : 0), lerp(a, b, k === 'n' ? Math.pow(R(), 1.2) : R())); }
  }
  // faroles a los dos lados de cada calle
  for (const r of roads) { if (r.k === 'dirt') continue; const gl = r.id === 'guilin' || r.id === 'parque', st = r.k === 'bridge' ? 9 : 12; for (let i = 6, c = 0; i < r.L.length - 5; i += st, c++) { const p = r.L[i], q = r.L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, s = c % 2 ? 1 : -1, off = r.w / 2 + (r.k === 'bridge' ? .55 : 1.0), x = p[0] + nx * off * s, z = p[1] + nz * off * s; const o = roadAt(x, z, r); if (o && o.d < o.r.w / 2 + 1.5) continue; let bad = 0; for (const pd of PADS) if (padDist(pd, x, z) < 0) bad = 1; if (bad) continue; lamp(B, x, z, Math.atan2(-nx * s, -nz * s), { old: gl, y: r.k === 'bridge' ? p[2] + .15 : undefined }); } }
  // senales azules
  const RS = [['解放碑', 'Jiefangbei', -72, -85.2, 0], ['洪崖洞', 'Hongyadong', -62, 15.8, 0], ['全栈大道', 'Avenida Full Stack', -87.5, -121, 0], ['智能大道', 'Avenida IA y apps', -87.5, -169, 0], ['三维大道', 'Avenida 3D', -102, -85.4, 0], ['桂林', 'Guilin', -140.5, 13, 0], ['朝天门', 'Chaotianmen', 78, -112, -.5], ['特技公园', 'Parque de acrobacias', -112, 118, 0], ['熊猫谷', 'Valle de los pandas', 84, 127, 0], ['月亮山', 'Cerro de la Luna', 167, -4, 0], ['龙脊梯田', 'Terrazas de arroz', 145, 110, 0]];
  for (const [zh, la, x, z, ry] of RS) { const y = surfaceY(x, z) - .1; B.at(x, y, z, ry); for (const s of [-1, 1]) B.cyl(s * 1.7, 0, 0, .09, .09, 4.2, { c: '#8d86a0' }, 6); B.box(0, 2.35, -.08, 4.7, 2.15, .12, { c: '#dfe6f5' }); put(roadSign(zh, la), x + Math.sin(ry) * .02, y + 3.42, z + Math.cos(ry) * .02, 4.6, 2.05, ry, { g: .75 }); solids.push([x, y, z, 4.7, 4.4, .3, ry]); }
}
