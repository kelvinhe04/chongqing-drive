// Listas compartidas del mundo fijo
export const solids = []; // cajas fijas para la fisica: [x, y, z, w, h, d, giro]
export const round = []; // cilindros fijos: [x, y, z, r, h]
export const lamps = []; // luces en el piso: [x, y, z, radio, color]
export const extraTri = { P: [], I: [] }; // superficies extra para la fisica
export const quadTri = q => { const b = extraTri.P.length / 3; q.forEach(p => extraTri.P.push(...p)); for (let i = 1; i < q.length - 1; i++) extraTri.I.push(b, b + i, b + i + 1); };
