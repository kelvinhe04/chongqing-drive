// Medidas reales (m) y reglas para separar cada modelo
// SU7 Ultra con la decoracion de carreras: franjas negras y el 01 en las puertas
async function su7(t, p, sharp) {
  if (!/carpaint|base|color|yellow|ultra|image|texture|\d/i.test(t.getName() || 'x') && 0) return p; const { data, info } = await sharp(t.getImage()).resize(2048, 2048, { fit: 'fill', kernel: 'cubic' }).flatten({ background: '#000' }).raw().toBuffer({ resolveWithObject: true });
  let y = 0; for (let i = 0; i < 3000; i++) { const k = Math.floor(i / 3000 * data.length / 3) * 3; if (data[k] > 200 && data[k + 1] > 170 && data[k + 2] < 60) y++; } if (y < 1500) return p; // solo la textura amarilla
  for (let i = 0; i < data.length; i += 3) { const r = data[i], g = data[i + 1], b = data[i + 2]; if (b > 90 && Math.abs(r - g) < 40) { data[i] = 9; data[i + 1] = 9; data[i + 2] = 11; } }
  const num = (x, yy, rot) => `<g transform="translate(${x} ${yy}) rotate(${rot})"><text text-anchor="middle" dominant-baseline="central" font-family="Arial Black, Arial" font-weight="900" font-style="italic" font-size="250" letter-spacing="-14" fill="#0a0a0c">01</text></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048">${num(SU7N[0], SU7N[1], SU7N[2])}${num(2048 - SU7N[0], SU7N[1], -SU7N[2])}</svg>`;
  return sharp(data, { raw: { width: 2048, height: 2048, channels: info.channels } }).composite([{ input: Buffer.from(svg) }]);
}
const SU7N = [250, 800, 90];
// Modelos de SketchUp: caras repetidas por los dos lados y sin suavizar. Quita repetidas y recalcula normales con angulo limite
const limpia = (deg = 38) => S => { const cl = Math.cos(deg * Math.PI / 180); for (const s of S) { const pid = new Map(), id = [], q = v => Math.round(v * 5e3); for (let i = 0; i < s.P.length; i += 3) { const k = q(s.P[i]) + ',' + q(s.P[i + 1]) + ',' + q(s.P[i + 2]); let j = pid.get(k); if (j === undefined) pid.set(k, j = pid.size); id.push(j); }
  const seen = new Set(), F = []; for (let i = 0; i < s.I.length; i += 3) { const v = [s.I[i], s.I[i + 1], s.I[i + 2]], a = v.map(x => id[x]); if (a[0] === a[1] || a[1] === a[2] || a[0] === a[2]) continue; const k = [...a].sort((x, y) => x - y).join(','); if (seen.has(k)) continue; seen.add(k); const p = v.map(x => [s.P[x * 3], s.P[x * 3 + 1], s.P[x * 3 + 2]]), e = p[1].map((x, j) => x - p[0][j]), f = p[2].map((x, j) => x - p[0][j]); const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1e-12; F.push({ v, a, n: n.map(x => x / l), w: l }); }
  const at = new Map(); F.forEach((f, i) => f.a.forEach(x => { let l = at.get(x); if (!l) at.set(x, l = []); l.push(i); })); const P = [], N = [], U = [], I = []; for (const f of F) for (let c = 0; c < 3; c++) { const m = [0, 0, 0]; for (const g of at.get(f.a[c])) { const G = F[g], d = G.n[0] * f.n[0] + G.n[1] * f.n[1] + G.n[2] * f.n[2]; const sg = d < 0 ? -1 : 1; if (d * sg > cl) for (let k = 0; k < 3; k++) m[k] += G.n[k] * G.w * sg; } const l = Math.hypot(...m) || 1; I.push(P.length / 3); const x = f.v[c]; P.push(s.P[x * 3], s.P[x * 3 + 1], s.P[x * 3 + 2]); N.push(m[0] / l, m[1] / l, m[2] / l); U.push(s.U[x * 2], s.U[x * 2 + 1]); } Object.assign(s, { P, N, U, I }); s.mat?.setDoubleSided(true); } return S; };
export const CARS = {
  '765lt': { len: 4.60 }, revuelto: { len: 4.947 }, su7: { len: 5.115, caliper: /^caliper$/i, wheelMat: /^(tire|RIM_1|Color_rim|Break_Disk)$/, paint: /^CarPaint$/, big: /CarPaint/, glass: /^(Windows|Roof_Glass|D_Glass)$/, texFix: su7 },
  u9: { len: 4.966, caliper: /tire_brake/i, wheelMat: /tire_hub|tire_disk|_Whee/i, paint: /carpaint$/i, glass: /mat_glass/i },
  u8: { len: 5.319, r: .42, caliper: /tire_brake/i, wheelMat: /tire_hub|tire_disk|tyre/i, paint: /carpaint1$/i, glass: /glass/i },
  sf90: { len: 4.85 }, gt3rs: { len: 4.572 }, chiron: { len: 4.80, paint: /paint_material/i },
  r34: { len: 4.60, wheelMat: /^Material\.01[02]$/, paint: /^Material\.001$/, glass: /^Material\.006$/ }, ae86: { len: 4.205, wheelMat: /^Material\.0(03|04|20)$/, paint: /^Material\.001$/, glass: /^Material\.011$/ },
  lc200: { len: 4.95, wheelNode: /instance_0/, dropMat: /^(material_0|tinted_window)$/, wheelMat: /^$/, tune: limpia(), sloppy: 1, paint: /^body$/, glass: /^windows$/ }, hilux: { len: 5.26, wheelMat: /006_(15|22|23|25|27)$/, tune: limpia(), sloppy: 1, paint: /carpaint/, glass: /006_13$/ },
};
