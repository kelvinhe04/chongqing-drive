// Alturas del terreno: rio, meseta de la ciudad, colinas de Guilin, carreteras y explanadas aplanadas
import { BOUNDS as B, RIVER, Y, ROADS, PADS } from './layout.js';
import { smooth, lerp, clamp, fbm, noise, sampleSpline, nearest } from '../core/util.js';
export const river = sampleSpline(RIVER.pts, 8);
export const roads = ROADS.map(r => { const L = sampleSpline(r.pts, 2), x = L.map(p => p[0]), z = L.map(p => p[1]); return { ...r, L, box: [Math.min(...x) - 20, Math.max(...x) + 20, Math.min(...z) - 20, Math.max(...z) + 20] }; });
export function riverSide(x, z) { const n = nearest(river, x, z); return n.d * -n.side; } // >0 ciudad (norte), <0 Guilin
export function roadAt(x, z, skip) { let best = null, bd = 1e9; for (const r of roads) { if (r === skip || x < r.box[0] || x > r.box[1] || z < r.box[2] || z > r.box[3]) continue; const n = nearest(r.L, x, z); if (n.d - r.w / 2 < bd) { bd = n.d - r.w / 2; best = { r, d: n.d, y: lerp(r.L[n.i][2], r.L[n.i + 1][2], n.t) }; } } return best; }
export const padDist = (p, x, z) => p.c ? Math.hypot(x - p.c[0], z - p.c[1]) - p.c[2] : (() => { const an = p.r[4] ?? 0, ca = Math.cos(an), sa = Math.sin(an), dx = x - p.r[0], dz = z - p.r[1], u = Math.abs(dx * ca - dz * sa) - p.r[2] / 2, v = Math.abs(dx * sa + dz * ca) - p.r[3] / 2; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); })();
function raw(x, z) {
  const s = riverSide(x, z), H = RIVER.half; let h;
  if (s > 0) { h = lerp(-5.5, Y.bank, smooth(H - 9, H + 2, s)); h = lerp(h, Y.city, smooth(59, 65.5, s)); if (s > 72) h += Math.max(0, fbm(x * .02, z * .02)) * .35; }
  else { const q = -s; h = lerp(-5.5, Y.south, smooth(H - 9, H + 4, q)); const hill = smooth(34, 70, q); h += hill * (fbm(x * .017 + 4, z * .017, 3) * 5 + 1.2); h += Math.exp(-(((x - 190) / 34) ** 2 + ((z + 104) / 46) ** 2)) * 7; h = Math.max(h, q > H + 4 ? 1.7 : -9); }
  const e = Math.min(x - B.x0, B.x1 - x, z - B.z0, B.z1 - z) + noise(x * .05, z * .05) * 3; return lerp(-5.5, h, smooth(3, 17, e));
}
export function shape(x, z) {
  let h = raw(x, z), kind = 0, m = 1e9; // m: distancia al borde de carretera/explanada
  for (const p of PADS) { const d = padDist(p, x, z); if (d < 12) { h = lerp(p.y, h, smooth(1.2, 9, d)); } if (d < m) { m = d; } }
  let num = 0, den = 0, near = 1e9;
  for (const r of roads) { if (r.k === 'bridge' || x < r.box[0] || x > r.box[1] || z < r.box[2] || z > r.box[3]) continue; const n = nearest(r.L, x, z), d = n.d - r.w / 2; if (d > 12) continue; const y = lerp(r.L[n.i][2], r.L[n.i + 1][2], n.t), w = 1 / (Math.max(d, 0) + .15) ** 2; num += y * w; den += w; if (d < near) near = d; if (r.k === 'dirt') kind = Math.max(kind, 1 - smooth(-1, .8, d)); }
  if (den) { const y = num / den; h = lerp(y, h, smooth(1.4, 10, near)); }
  return { h, m: Math.min(m, near), dirt: kind, near };
}
export const GRID = { s: 2, nx: Math.round((B.x1 - B.x0) / 2) + 1, nz: Math.round((B.z1 - B.z0) / 2) + 1 };
const N = GRID.nx * GRID.nz; export const HM = new Float32Array(N), MASK = new Float32Array(N), DIRT = new Float32Array(N), SIDE = new Float32Array(N);
for (let j = 0; j < GRID.nz; j++) for (let i = 0; i < GRID.nx; i++) { const x = B.x0 + i * 2, z = B.z0 + j * 2, q = shape(x, z), k = j * GRID.nx + i; HM[k] = q.h; MASK[k] = q.m; DIRT[k] = q.dirt; SIDE[k] = riverSide(x, z); }
export function groundY(x, z) { const u = clamp((x - B.x0) / 2, 0, GRID.nx - 1.001), v = clamp((z - B.z0) / 2, 0, GRID.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GRID.nx + i; const h00 = HM[k], h10 = HM[k + 1], h01 = HM[k + GRID.nx], h11 = HM[k + GRID.nx + 1]; return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b); }
export const maskAt = (x, z) => { const i = clamp(Math.round((x - B.x0) / 2), 0, GRID.nx - 1), j = clamp(Math.round((z - B.z0) / 2), 0, GRID.nz - 1); return MASK[j * GRID.nx + i]; };
// altura real de manejo (incluye carretera)
export function surfaceY(x, z) { let y = groundY(x, z); const r = roadAt(x, z); if (r && r.d < r.r.w / 2) y = Math.max(y, r.y); for (const p of PADS) if (padDist(p, x, z) < 0) y = Math.max(y, p.y); return y; }
// indices donde el puente ya no pisa otra calle
export const span = (() => { const M = new Map(); return r => { if (!M.has(r)) { const n = r.L.length, bad = i => { const o = roadAt(r.L[i][0], r.L[i][1], r); return o && o.d < o.r.w / 2 + r.w / 2 + .4; }; let a = 0, b = n - 1; while (a < n / 3 && bad(a)) a++; while (b > n * .66 && bad(b)) b--; M.set(r, [a, b]); } return M.get(r); }; })();
