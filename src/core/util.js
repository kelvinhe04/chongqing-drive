export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1; }
export const fbm = (x, y, o = 3) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
// spline Catmull-Rom centripeta muestreada cada `step`
export function sampleSpline(p, step = 2) {
  const o = [], n = p.length, g = i => p[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), L = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(1, Math.round(L / step)), L0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || L, L2 = Math.hypot(d[0] - c[0], d[1] - c[1]) || L;
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, r = []; for (let q = 0; q < b.length; q++) { const m1 = (c[q] - a[q]) / (L0 + L) * L, m2 = (d[q] - b[q]) / (L + L2) * L; r[q] = (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m2; } o.push(r); } }
  o.push([...p[n - 1]]); return o;
}
export function nearest(L, x, z) { let bd = 1e9, bi = 0, bt = 0, side = 1; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; bt = t; side = ex * dz - ez * dx > 0 ? 1 : -1; } } return { d: Math.sqrt(bd), i: bi, t: bt, side }; }
