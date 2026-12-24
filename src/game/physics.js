// Mundo fisico: terreno, carreteras, edificios y objetos sueltos
import RAPIER from '@dimforge/rapier3d-compat';
import { GRID, HM, roads, span } from '../world/ground.js'; import { BOUNDS as BB } from '../world/layout.js'; import { surf } from '../world/terrain.js'; import { solids } from '../world/solid.js'; import { round, extraTri } from '../world/solid.js';
export { RAPIER }; export let W, eq; export const DT = 1 / 60;
export const bodies = []; // objetos dinamicos: {b, o, i, m, ...}
const qy = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
export const G_STATIC = 0x0001000f, G_CAR = 0x0002000f, G_PROP = 0x0004000f, G_RAY = 0x00080001;
export async function initWorld() { await RAPIER.init(); W = new RAPIER.World({ x: 0, y: -17.5, z: 0 }); W.timestep = DT; W.numSolverIterations = 6; eq = new RAPIER.EventQueue(true); }
export function initStatics() {
  const { nx, nz } = GRID, h = new Float32Array(nx * nz); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) h[i * nz + j] = HM[j * nx + i];
  const cx = (BB.x0 + BB.x1) / 2, cz = (BB.z0 + BB.z1) / 2; st(RAPIER.ColliderDesc.heightfield(nz - 1, nx - 1, h, { x: BB.x1 - BB.x0, y: 1, z: BB.z1 - BB.z0 }).setTranslation(cx, 0, cz).setFriction(.8));
  st(RAPIER.ColliderDesc.trimesh(new Float32Array(surf.P), new Uint32Array(surf.I), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.8)); if (extraTri.I.length) st(RAPIER.ColliderDesc.trimesh(new Float32Array(extraTri.P), new Uint32Array(extraTri.I)).setFriction(.8));
  for (const [x, y, z, w, hh, d, r] of solids) st(RAPIER.ColliderDesc.cuboid(w / 2, hh / 2, d / 2).setTranslation(x, y + hh / 2, z).setRotation(qy(r)).setFriction(.25).setRestitution(.15));
  for (const [x, y, z, r, hh] of round) st(RAPIER.ColliderDesc.cylinder(hh / 2, r).setTranslation(x, y + hh / 2, z).setFriction(.25).setRestitution(.15));
  // barandas de los puentes
  for (const r of roads) if (r.k === 'bridge') for (let i = 0; i < r.L.length - 1; i += 1) { const a = r.L[i], b = r.L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx2 = -(b[1] - a[1]) / l, nz2 = (b[0] - a[0]) / l; if (i < span(r)[0] || i >= span(r)[1]) continue; for (const s of [-1, 1]) st(RAPIER.ColliderDesc.cuboid(.25, 1.1, l / 2 + .15).setTranslation((a[0] + b[0]) / 2 + nx2 * s * (r.w / 2 + .75), (a[2] + b[2]) / 2 + 1, (a[1] + b[1]) / 2 + nz2 * s * (r.w / 2 + .75)).setRotation(qy(Math.atan2(b[0] - a[0], b[1] - a[1]))).setFriction(.1)); }
  // limites invisibles
  for (const [x, z, w, d] of [[BB.x0 + 4, cz, 1, 430], [BB.x1 - 4, cz, 1, 430], [cx, BB.z0 + 3, 480, 1], [cx, BB.z1 - 4, 480, 1]]) st(RAPIER.ColliderDesc.cuboid(w / 2, 40, d / 2).setTranslation(x, 20, z).setFriction(0));
}
const st = d => W.createCollider(d.setCollisionGroups(G_STATIC));
