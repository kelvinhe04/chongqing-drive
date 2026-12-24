// Chongqing: barrios armados con edificios ya modelados, faroles, letreros de neon y mobiliario
import { roadAt, roads, padDist, riverSide, surfaceY, groundY } from './ground.js'; import { PADS } from './layout.js';
import { rng, lerp, clamp } from '../core/util.js'; import { shopSign, roadSign, put } from './signs.js'; import { solids, lamps, round } from './solid.js'; import { place, sizeOf } from './kit.js';
export { solids, lamps };
const R = rng(77), pick = a => a[Math.floor(R() * a.length)];
const SH = ['火锅', '小面', '串串香', '老茶馆', '江湖菜', '奶茶', '药房', '书店', '烧烤', '豆花饭', '面馆', '花店', '旅馆', '麻辣烫', '冰粉', '酸辣粉', '抄手', '照相馆', '宾馆', '山城'];
const SC = [['#8a1420', '#ffd27a'], ['#0e2a5e', '#8fe6ff'], ['#4a0f5a', '#ff9ad5'], ['#0f4a3d', '#9dffd0'], ['#7a2a08', '#ffc06a']];
export function lantern(B, x, y, z, r = .4, c = '#ff4632') { B.cyl(x, y - r * .8, z, r * .55, r, r * .5, { c, g: 1.35, noTop: 1 }, 10); B.cyl(x, y - r * .3, z, r, r, r * .6, { c, g: 1.35, noTop: 1 }, 10); B.cyl(x, y + r * .3, z, r, r * .55, r * .5, { c, g: 1.35 }, 10); B.cyl(x, y + r * .8, z, r * .4, r * .4, r * .2, { c: '#ffc24a', g: .8 }, 8); B.cyl(x, y - r * 1.5, z, .03, .1, r * .7, { c: '#ffb238', g: .5 }, 5); }
// farol (modelo de folio-2025); se dibujan todos juntos en props.js
export const POLES = []; export function lamp(x, z, o = {}) { const y = o.y ?? surfaceY(x, z) - .05, s = o.s ?? 1.3; POLES.push([x, y, z, R() * .5, s]); lamps.push([x, y, z, o.r ?? 8, o.c ?? '#ffa04a']); round.push([x, y, z, .32, 4]); }
// letrero de neon grueso en un poste
export function neon(B, x, z, t, ry = 0, o = {}) { const y = surfaceY(x, z) - .1, [bg, fg] = o.c ?? pick(SC), s = shopSign(t, { v: 1, bg, fg, k: R() < .4 ? 'br' : 'sc' }), H = o.h ?? 1.05 * [...t].length + .5, w = H * s.a, y0 = o.y0 ?? 2.1; B.at(x, y, z, ry); B.box(-w / 2 - .22, 0, 0, .3, y0 + H + .7, .3, { c: '#5a3a5c' }); B.box(-w / 2 - .22, 0, 0, .62, .5, .62, { c: '#7a5272' }); B.box(.02, y0 - .16, 0, w + .34, H + .32, .5, { c: fg, g: .75, b: .1 }); for (const k of [.2, .8]) B.box(-w / 4, y0 + H * k, 0, w / 2, .12, .16, { c: '#5a3a5c' }); const c = Math.cos(ry), n = Math.sin(ry); for (const f of [1, -1]) put(s, x + .02 * c + f * .27 * n, y + y0 + H / 2, z - .02 * n + f * .27 * c, w, H, ry + (f < 0 ? Math.PI : 0), { g: 1.25 }); lamps.push([x, y, z, 7, fg]); solids.push([x - (w / 2 + .22) * c, y, z + (w / 2 + .22) * n, .5, 5, .5, ry]); }
export const free = (x, z, m) => { const r = roadAt(x, z); if (r && r.d < r.r.w / 2 + m) return false; for (const p of PADS) if (padDist(p, x, z) < m) return false; return true; };
const taken = []; // [x, z, radio]
export const reserve = (x, z, r) => taken.push([x, z, r]);
// intenta poner un edificio sin pisar calles, plazas, el barranco ni otros edificios
export function build(id, x, z, ry = 0, s = 1, o = {}) {
  const [w, , d] = sizeOf(id), a = w * s / 2, b = d * s / 2, c = Math.cos(ry), n = Math.sin(ry); if (!o.force) for (const [p, q] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + (p * a * .92) * c + (q * b * .92) * n, Z = z - (p * a * .92) * n + (q * b * .92) * c; if (!free(X, Z, o.m ?? 1.6)) return false; if (o.city !== false && riverSide(X, Z) < 67) return false; }
  const rad = Math.min(a, b) + Math.abs(a - b) * .35; if (!o.force) for (const [X, Z, q] of taken) if (Math.hypot(x - X, z - Z) < rad + q + .6) return false; taken.push([x, z, rad]); const y = o.y ?? Math.min(groundY(x, z), groundY(x + a * .6, z), groundY(x - a * .6, z), groundY(x, z + b * .6), groundY(x, z - b * .6)); place(id, x, y, z, { ry, s, ...o }); lamps.push([x + n * b * .75, y, z + c * b * .75, Math.max(6, a * 1.05), '#ff9a4a']); return true;
}
const GRAND = ['jade', 'licoreria', 'abanicos', 'banco', 'pergaminos', 'ceramica', 'pintor'], ALTO = ['casita', 'oriental', 'banco', 'abanicos', 'pagoda'], BAJO = ['fuegos', 'casita', 'pergaminos', 'pintor', 'licoreria'];
export function buildCity(B) {
  // fila norte de cada avenida: miran a la calle por detras de las vallas
  const row = (ids, x0, x1, z, ry, gap = 3, jit = 1.5) => { let x = x0, i = Math.floor(R() * ids.length); while (x < x1) { let hit = 0; for (let t = 0; t < ids.length && !hit; t++) { const id = ids[(i + t) % ids.length], s = .94 + R() * .14, w = sizeOf(id)[0] * s, d = sizeOf(id)[2] * s; if (x + w > x1 + 1) continue; if (build(id, x + w / 2, z + (R() - .5) * jit, ry + (R() - .5) * .16, s)) { x += w + gap + R() * 2; i += t + 1; hit = 1; } } if (!hit) x += 2; } };
  // horizonte: bloques altos en el borde norte y oeste
  const stack = (x, z, ry, n, s) => { const h = sizeOf('arcada')[1] * s; for (let k = 0; k < n; k++) place('arcada', x, 8.6 + k * h * .985, z, { ry, s, solid: k ? false : undefined }); reserve(x, z, 9 * s); };
  build('hongkong', -150, -202, 0, .72, { m: 1 }); build('hongkong', -28, -203, 0, .7, { m: 1 }); build('hongkong', -100, -203, .02, .7, { m: 1 }); stack(-66, -207, 0, 3, .72); stack(-184, -209, .06, 3, .7); stack(-2, -210, 0, 2, .66); stack(-124, -212, 0, 4, .6);
  stack(-226, -104, Math.PI / 2, 2, .8); stack(-227, -140, Math.PI / 2, 3, .82); stack(-226, -176, Math.PI / 2, 2, .8);
  row(['pagoda', ...GRAND], -196, -101, -154, 0); row(GRAND, -88, 6, -154, 0); row(['casita', 'fuegos', 'oriental', 'pergaminos'], -196, 6, -198, 0, 2);
  row(GRAND, -196, -101, -101.5, 0); row(BAJO, -196, -101, -115.5, Math.PI, 5); row(BAJO, -88, 6, -165, Math.PI, 7);
  // barrio viejo entre la avenida 1 y el barranco
  row(['fuegos', 'casita', 'pergaminos'], -196, -20, -64, Math.PI, 6); row(['jade', 'pintor', 'ceramica', 'licoreria', 'pagoda', 'abanicos'], -196, -30, -44, .1, 4, 3); row(['oriental', 'casita', 'fuegos', 'abanicos'], -196, -64, -24, 0, 4, 3); row(['casita', 'oriental', 'fuegos'], -196, -110, -8, 0, 4, 2);
  build('ceramica', 33, -64, -.3, .9); build('casita', 34, -198, .4, 1); build('fuegos', 52, -186, -.3, 1, { m: 1 }); build('pergaminos', 66, -190, -.6, 1, { m: .6 });
  // faroles a los dos lados de cada calle
  for (const r of roads) { if (r.k === 'dirt') continue; const br = r.k === 'bridge', st = br ? 9 : 8; for (let i = 6, c = 0; i < r.L.length - 5; i += st, c++) { const p = r.L[i], q = r.L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, s = c % 2 ? 1 : -1, off = r.w / 2 + (br ? .55 : 1.5), x = p[0] + nx * off * s, z = p[1] + nz * off * s, o = roadAt(x, z, r); if (o && o.d < o.r.w / 2 + 1.5) continue; if (PADS.some(pd => padDist(pd, x, z) < 0)) continue; lamp(x, z, { y: br ? p[2] + .2 : undefined }); } }
  // neones en las aceras
  let k = 0; for (const [z, x0, x1] of [[-69.6, -190, 40], [-119.6, -190, 50], [-167.6, -190, 0], [-86, -112, -100]]) for (let x = x0; x < x1; x += 23) { const X = x + R() * 4; if (free(X, z, .9)) neon(B, X, z, SH[k++ % SH.length], (R() - .5) * .3); }
  for (const [x, z, t] of [[-107.5, -84.5, '重庆'], [-21, -120, '江湖菜'], [20, -84.6, '火锅'], [-150, 11.6, '山城'], [-52, 0.4, '洪崖洞'], [-88, 1.5, '小面']]) neon(B, x, z, t, .1);
  // senales azules
  const RS = [['解放碑', 'Jiefangbei', -72, -85.6, 0], ['洪崖洞', 'Hongyadong', -62, 16.4, 0], ['全栈大道', 'Avenida Full Stack', -87.5, -120.4, 0], ['智能大道', 'Avenida IA y apps', -87.5, -168.4, 0], ['三维大道', 'Avenida 3D', -103, -85.8, 0], ['桂林', 'Guilin', -140.5, 13, 0], ['朝天门', 'Chaotianmen', 78, -112, -.5], ['特技公园', 'Parque de acrobacias', -112, 117, 0], ['熊猫谷', 'Valle de los pandas', 84, 126, 0], ['月亮山', 'Cerro de la Luna', 171, -5, 0], ['龙脊梯田', 'Terrazas de arroz', 141.5, 109, 0]];
  for (const [zh, la, x, z, ry] of RS) { const y = surfaceY(x, z) - .1; B.at(x, y, z, ry); for (const s of [-1, 1]) { B.box(s * 1.75, 0, 0, .26, 4.7, .26, { c: '#8a5a48' }); B.box(s * 1.75, 0, 0, .56, .4, .56, { c: '#c99a86' }); } B.box(0, 2.3, 0, 4.95, 2.25, .34, { c: '#f0dcd0' }); put(roadSign(zh, la), x + Math.sin(ry) * .18, y + 3.42, z + Math.cos(ry) * .18, 4.55, 2.03, ry, { g: .75 }); solids.push([x, y, z, 4.7, 4.4, .5, ry]); }
}
// barranco: muro de bloques grandes de piedra en tres hileras, siguiendo el borde de la meseta
export const BLOCKS = []; // [x, y, z, giro, ancho, alto, fondo, tono]
export function cliff() {
  const g = (x, z) => { const e = 1.6, a = (groundY(x + e, z) - groundY(x - e, z)) / (2 * e), b = (groundY(x, z + e) - groundY(x, z - e)) / (2 * e), l = Math.hypot(a, b); return [a / (l || 1), b / (l || 1), l]; }, seen = [];
  // sigue la curva de nivel a media altura del barranco
  let x = -236, z = -20; while (groundY(x, z) > 5.4 && z < 30) z += .5; const fix = () => { for (let k = 0; k < 5; k++) { const [a, b, l] = g(x, z), d = clamp((groundY(x, z) - 5.4) / Math.max(l, .35), -1.2, 1.2); x -= a * d; z -= b * d; } }; fix();
  for (let i = 0; i < 520 && z > -212; i++) { const [a, b, l] = g(x, z), tx = -b, tz = a; const s = 1; if (l > .55) for (const [off, y0, h] of [[2.3, 1.2, 3], [.1, 3.9, 2.9], [-2, 6.5, 2.75]]) { const w = 3 * (.98 + R() * .42), cx = x - a * off + tx * s * (R() - .5), cz = z - b * off + tz * s * (R() - .5), r = roadAt(cx, cz); if (r && r.d < r.r.w / 2 + 1.9) continue; if (PADS.some(p => padDist(p, cx, cz) < .8)) continue; if (cx < -238 || Math.abs(groundY(cx, cz) - y0 - h / 2) > 2.6) continue; const an = Math.atan2(-tz * s, tx * s); BLOCKS.push([cx, y0 + h / 2 + (R() - .5) * .3, cz, an + (R() - .5) * .22, w, h * (.92 + R() * .22), 2.9 + R() * .8, R()]); if (off > 2) solids.push([cx, 1, cz, w, 3, 2.6, an]); }
    x += tx * s * 3; z += tz * s * 3; fix(); if (seen.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.4)) break; seen.push([x, z]); }
}
