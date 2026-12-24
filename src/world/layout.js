// Plano del mundo. x = este, z = sur, metros. La camara mira hacia el norte: rio adelante, ciudad arriba, Guilin al sur.
export const BOUNDS = { x0: -246, x1: 226, z0: -218, z1: 208 };
export const RIVER = { pts: [[-290, 72], [-160, 62], [-60, 50], [20, 30], [80, -10], [120, -70], [136, -140], [150, -240]], half: 24 };
export const Y = { bank: 1.8, city: 9, south: 2.6 };
// k: city | dirt | bridge ;  pts: [x, z, y]
export const ROADS = [
  { id: 'rio', k: 'city', w: 12, pts: [[-216, 23, 1.8], [-160, 20, 1.8], [-110, 15, 1.8], [-60, 8, 1.8], [-20, -3, 1.8], [18, -20, 1.8], [50, -44, 1.8], [72, -80, 1.8], [84, -118, 1.8], [92, -160, 1.8], [94, -182, 2.2]] },
  { id: 'av1', k: 'city', w: 12, pts: [[-202, -78, 9], [-95, -78, 9], [50, -78, 9]] },
  { id: 'av2', k: 'city', w: 12, pts: [[-202, -128, 9], [-95, -128, 9], [58, -128, 9]] },
  { id: 'av3', k: 'city', w: 12, pts: [[-202, -176, 9], [-95, -176, 9], [12, -176, 9]] },
  { id: 'c1', k: 'city', w: 10, pts: [[-202, -176, 9], [-202, -128, 9], [-202, -78, 9]] },
  { id: 'c2', k: 'city', w: 10, pts: [[-95, -176, 9], [-95, -128, 9], [-95, -78, 9]] },
  { id: 'c3', k: 'city', w: 10, pts: [[12, -176, 9], [12, -128, 9], [12, -78, 9], [12, -52, 9]] },
  { id: 'rampaO', k: 'city', w: 10, pts: [[-202, -78, 9], [-213, -58, 8.2], [-219, -30, 5.6], [-220, -4, 2.8], [-216, 23, 1.8]] },
  { id: 'rampaE', k: 'city', w: 10, pts: [[94, -182, 2.2], [88, -198, 3.4], [68, -204, 5.4], [42, -198, 7.6], [22, -184, 8.8], [12, -176, 9]] },
  { id: 'puenteO', k: 'bridge', w: 11, pts: [[-132, 17, 1.8], [-131, 32, 3.6], [-130, 58, 6.2], [-130, 84, 4.6], [-130, 104, 2.6]] },
  { id: 'puenteE', k: 'bridge', w: 11, pts: [[64, -66, 1.8], [80, -55, 3.8], [101, -41, 6.2], [122, -27, 4.6], [138, -16, 2.6]] },
  { id: 'guilin', k: 'city', w: 10, pts: [[138, -16, 2.6], [160, 4, 3], [174, 40, 3.4], [168, 84, 3.4], [138, 118, 3], [92, 134, 2.8], [40, 140, 2.8], [-14, 138, 2.8], [-66, 132, 2.6], [-104, 124, 2.6], [-130, 104, 2.6]] },
  { id: 'parque', k: 'city', w: 9, pts: [[-104, 124, 2.6], [-136, 136, 2.6], [-168, 144, 2.6]] },
  { id: 'luna', k: 'dirt', w: 8, pts: [[160, 4, 3], [184, -22, 4], [192, -62, 6.5], [180, -104, 9], [186, -146, 7], [176, -180, 4.5]] },
  { id: 'arroz', k: 'dirt', w: 7, pts: [[138, 118, 3], [160, 142, 4], [196, 132, 6], [206, 96, 7], [196, 60, 5], [174, 40, 3.4]] },
  { id: 'panda', k: 'dirt', w: 7, pts: [[92, 134, 2.8], [96, 160, 3], [70, 180, 3], [30, 176, 3], [6, 160, 2.8], [-14, 138, 2.8]] },
];
// explanadas planas: rectangulo [cx, cz, ancho, fondo] o circulo [cx, cz, r]
export const PADS = [
  { id: 'plaza', c: [-46, -103, 22], y: 9, m: 'plaza' },
  { id: 'garaje', r: [-6, -99, 27, 28], y: 9, m: 'loza' },
  { id: 'te', r: [-80, -100, 18, 30], y: 9, m: 'plaza' },
  { id: 'honor', r: [38, -102, 38, 34], y: 9, m: 'plaza' },
  { id: 'utp', r: [38, -152, 36, 34], y: 9, m: 'plaza' },
  { id: 'hongya', r: [-37, -10.2, 58, 9.5, .268], y: 1.8, m: 'plaza' },
  { id: 'muelle', r: [108, -150, 26, 44], y: 1.8, m: 'loza' },
  { id: 'parque', r: [-192, 150, 78, 82], y: 2.6, m: 'parque' },
  { id: 'muro', r: [-62, 168, 50, 34], y: 2.8, m: 'tierra' },
  { id: 'cancha', r: [44, 158, 26, 20], y: 3, m: 'pasto' },
];
// senderos del parque: [x0, z0, x1, z1, ancho]; lo demas es pasto
export const PATHS = [[-168, 144, -186, 148, 13], [-196, 150, -196, 150, 34], [-206, 100, -206, 140, 12], [-206, 134, -200, 146, 12], [-152, 122, -192, 122, 14], [-192, 122, -206, 112, 11], [-153, 172, -198, 172, 12], [-198, 172, -198, 160, 11], [-226, 164, -206, 154, 11], [-224, 186, -196, 184, 9], [-162, 146, -160, 172, 10], [-168, 144, -160, 124, 10]];
export const onPath = (x, z) => { let m = 1e9; for (const [a, b, c, d, w] of PATHS) { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)) : 0; m = Math.min(m, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) - w / 2); } return m; };
// zonas: at = donde se activa; r = radio; cam = giro opcional
export const ZONES = [
  { id: 'about', at: [-80, -89], r: 6, zh: '茶馆', py: 'cháguǎn', es: 'Casa de té', en: 'Tea house', sub: { es: 'Sobre mí e idiomas', en: 'About me and languages' } },
  { id: 'garage', at: [-6, -89], r: 6.5, zh: '车库', py: 'chēkù', es: 'Garaje', en: 'Garage', sub: { es: 'Cambia de carro', en: 'Switch cars' } },
  { id: 'honors', at: [38, -90], r: 6, zh: '大礼堂', py: 'dàlǐtáng', es: 'Gran Salón', en: 'Great Hall', sub: { es: 'Honores', en: 'Honors' } },
  { id: 'edu', at: [38, -140], r: 6, zh: '大学', py: 'dàxué', es: 'Universidad', en: 'University', sub: { es: 'Educación', en: 'Education' } },
  { id: 'certs', at: [-37, -8.2], r: 6, zh: '洪崖洞', py: 'Hóngyá Dòng', es: 'Hongyadong', en: 'Hongyadong', sub: { es: 'Certificados', en: 'Certificates' } },
  { id: 'contact', at: [103, -146], r: 6.5, zh: '朝天门', py: 'Cháotiānmén', es: 'Muelle Chaotianmen', en: 'Chaotianmen dock', sub: { es: 'Contacto', en: 'Contact' } },
  { id: 'skills', at: [-62, 153], r: 6, zh: '技术墙', py: 'jìshù qiáng', es: 'Muro de tecnologías', en: 'Tech wall', sub: { es: 'Chócalo', en: 'Crash into it' } },
];
export const JOB_AT = [[-200, 13], [-170, 11.5], [-106, 5], [-78, 1]]; // estaciones de la linea 2
export const SPAWN = { pos: [-42.5, -83.5], yaw: 1.5708 };
export const CIRCUIT = [[-100, 14], [-20, -3], [50, -44], [101, -41], [160, 4], [168, 84], [92, 134], [-14, 138], [-104, 124], [-130, 58]];
