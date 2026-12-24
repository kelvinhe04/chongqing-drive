// Ajustes por edificio. w = lado mayor en metros, ry = giro para que el frente mire a +z, base = tamano (de 10) desde el que una pieza baja se considera isla y se quita
const flat = (e, m) => !(e.y < .95 && Math.min(e.x, e.z) > 1.1 && m.y < .9);
export const WORLD = {
  fuegos: { w: 9.5, dropMat: /Environment/ },
  abanicos: { w: 13.5, part: flat },
  ceramica: { w: 15, y0: .3, dropMat: /Grass/ },
  pintor: { w: 15, dropMat: /water/ },
  pergaminos: { w: 13 },
  banco: { w: 13 },
  licoreria: { w: 18 },
  barcotienda: { w: 20, dropMat: /sky/ },
  jade: { w: 17, base: 99, y0: .55 },
  oriental: { w: 13, bake: true },
  casita: { w: 10.5 },
  pagoda: { h: 24 },
  hongkong: { w: 38, tris: 36000, dropMat: /omnidirectional/, bake: s => s.I.length < 9000 },
  arcada: { src: 'hongkong', w: 30, tris: 15000, dropMat: /omnidirectional/, cut: (x, y, z) => z > 1.22, bake: s => s.I.length < 9000, tex: 768 },
};
