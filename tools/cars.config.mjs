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
export const CARS = {
  '765lt': { len: 4.60 }, revuelto: { len: 4.947 }, su7: { len: 5.115, caliper: /^caliper$/i, wheelMat: /^(tire|RIM_1|Color_rim|Break_Disk)$/, paint: /^CarPaint$/, big: /CarPaint/, glass: /^(Windows|Roof_Glass|D_Glass)$/, texFix: su7 },
  u9: { len: 4.966, caliper: /tire_brake/i, wheelMat: /tire_hub|tire_disk|_Whee/i, paint: /carpaint$/i, glass: /mat_glass/i },
  u8: { len: 5.319, r: .42, caliper: /tire_brake/i, wheelMat: /tire_hub|tire_disk|tyre/i, paint: /carpaint1$/i, glass: /glass/i },
  sf90: { len: 4.85 }, gt3rs: { len: 4.572 }, chiron: { len: 4.80, paint: /paint_material/i },
};
