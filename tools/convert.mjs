// Convierte los GLB originales (modelos/originales) en carros listos para la pagina:
//  - frente hacia +z, metros reales, piso en y=0, centro entre ejes en el origen
//  - carroceria, rueda delantera, rueda trasera y calipers por separado (la derecha es el espejo de la izquierda)
//  - menos triangulos, texturas WebP y compresion meshopt
//  - version ligera de un solo material (color por vertice) para trafico y vitrinas
// uso: node tools/convert.mjs [id ...]
import fs from 'fs'; import path from 'path'; import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMaterialsSpecular, KHRMaterialsClearcoat, KHRTextureTransform } from '@gltf-transform/extensions';
import { quantize, reorder, dedup, prune } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { CARS } from './cars.config.mjs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const IO = () => new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const OUT = 'public/cars', META = 'src/car/meta.json'; fs.mkdirSync(OUT + '/lite', { recursive: true });
const meta = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META)) : {};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CARS);
const lin = v => v; // los factores de glTF ya vienen en lineal

const xf = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
const det3 = m => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
const inv3T = m => { const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10], D = det3(m) || 1e-20; return [(e * i - f * h) / D, (f * g - d * i) / D, (d * h - e * g) / D, (c * h - b * i) / D, (a * i - c * g) / D, (b * g - a * h) / D, (b * f - c * e) / D, (c * d - a * f) / D, (a * e - b * d) / D]; };

class Soup { constructor(mat) { this.mat = mat; this.P = []; this.N = []; this.U = []; this.C = null; this.I = []; } }

function gather(doc, cfg) { // triangulos en mundo, por material y por parte
  const S = new Map(); const pathOf = n => { let s = ''; while (n) { s += '/' + n.getName(); n = n.getParentNode(); } return s; };
  for (const n of doc.getRoot().listNodes()) {
    const mesh = n.getMesh(); if (!mesh) continue; const M = n.getWorldMatrix(), NM = inv3T(M), flip = det3(M) < 0, pn = pathOf(n) + '|' + mesh.getName();
    if (cfg.drop?.test(pn)) continue;
    for (const pr of mesh.listPrimitives()) {
      if (pr.getMode() !== 4) continue; const mat = pr.getMaterial(), mn = mat?.getName() ?? '-'; if (cfg.dropMat?.test(mn)) continue;
      const cal = (cfg.caliper ?? /calli?per/i).test(mn) || (cfg.caliperNode?.test(pn)), wh = !cal && ((cfg.wheelMat ?? /wheel1a|tire|tyre|hub|rim|disk|disc/i).test(mn) || cfg.wheelNode?.test(pn)), part = cal ? 'cal' : wh ? 'wheel' : 'body';
      const k = part + '|' + mn; let s = S.get(k); if (!s) S.set(k, s = new Soup(mat)), s.part = part, s.name = mn;
      const p = pr.getAttribute('POSITION'), nn = pr.getAttribute('NORMAL'), uv = pr.getAttribute('TEXCOORD_0'), ix = pr.getIndices(), base = s.P.length / 3, e = [];
      for (let i = 0; i < p.getCount(); i++) {
        p.getElement(i, e); const w = xf(M, e[0], e[1], e[2], 1); s.P.push(...w);
        if (nn) { nn.getElement(i, e); const x = NM[0] * e[0] + NM[1] * e[1] + NM[2] * e[2], y = NM[3] * e[0] + NM[4] * e[1] + NM[5] * e[2], z = NM[6] * e[0] + NM[7] * e[1] + NM[8] * e[2]; const l = Math.hypot(x, y, z) || 1; s.N.push(x / l, y / l, z / l); } else s.N.push(0, 1, 0);
        if (uv) { uv.getElement(i, e); s.U.push(e[0], e[1]); } else s.U.push(0, 0);
      }
      const c = ix ? ix.getCount() : p.getCount(); for (let i = 0; i < c; i += 3) { const a = base + (ix ? ix.getScalar(i) : i), b = base + (ix ? ix.getScalar(i + 1) : i + 1), d = base + (ix ? ix.getScalar(i + 2) : i + 2); flip ? s.I.push(a, d, b) : s.I.push(a, b, d); }
    }
  }
  return [...S.values()];
}
const each = (S, f) => { for (const s of S) for (let i = 0; i < s.P.length; i += 3) f(s, i); };
const bbox = (S, sel = () => true) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; each(S, (s, i) => { if (!sel(s, i)) return; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], s.P[i + k]); hi[k] = Math.max(hi[k], s.P[i + k]); } }); return { lo, hi }; };

function normalize(S, cfg) {
  if (cfg.up === 'z') each(S, (s, i) => { for (const A of [s.P, s.N]) { const y = A[i + 1]; A[i + 1] = A[i + 2]; A[i + 2] = -y; } });
  let b = bbox(S); if (b.hi[0] - b.lo[0] > b.hi[2] - b.lo[2]) each(S, (s, i) => { for (const A of [s.P, s.N]) { const x = A[i]; A[i] = -A[i + 2]; A[i + 2] = x; } });
  if (cfg.flip) each(S, (s, i) => { for (const A of [s.P, s.N]) { A[i] *= -1; A[i + 2] *= -1; } });
  b = bbox(S); const k = cfg.len / (b.hi[2] - b.lo[2]), cx = (b.hi[0] + b.lo[0]) / 2, cz = (b.hi[2] + b.lo[2]) / 2;
  each(S, (s, i) => { s.P[i] = (s.P[i] - cx) * k; s.P[i + 1] = (s.P[i + 1] - b.lo[1]) * k; s.P[i + 2] = (s.P[i + 2] - cz) * k; });
}
const sub = (s, keep) => { const o = new Soup(s.mat); o.part = s.part; o.name = s.name; const map = new Map(); for (let i = 0; i < s.I.length; i += 3) { if (!keep(s, i)) continue; for (let k = 0; k < 3; k++) { const v = s.I[i + k]; let j = map.get(v); if (j === undefined) { map.set(v, j = o.P.length / 3); o.P.push(s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2]); o.N.push(s.N[v * 3], s.N[v * 3 + 1], s.N[v * 3 + 2]); o.U.push(s.U[v * 2], s.U[v * 2 + 1]); } o.I.push(j); } } return o; };
const cen = (s, i, k) => (s.P[s.I[i] * 3 + k] + s.P[s.I[i + 1] * 3 + k] + s.P[s.I[i + 2] * 3 + k]) / 3;

function weld(s) { // une vertices identicos
  const m = new Map(), re = [], P = [], N = [], U = [], C = s.C ? [] : null, q = v => Math.round(v * 2e4), qn = v => Math.round(v * 60), qu = v => Math.round(v * 4096);
  for (let i = 0; i < s.P.length / 3; i++) { const k = q(s.P[i * 3]) + ',' + q(s.P[i * 3 + 1]) + ',' + q(s.P[i * 3 + 2]) + ',' + qn(s.N[i * 3]) + ',' + qn(s.N[i * 3 + 1]) + ',' + qn(s.N[i * 3 + 2]) + ',' + qu(s.U[i * 2]) + ',' + qu(s.U[i * 2 + 1]) + (s.C ? ',' + s.C[i * 3] + s.C[i * 3 + 1] + s.C[i * 3 + 2] : ''); let j = m.get(k); if (j === undefined) { m.set(k, j = P.length / 3); P.push(s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]); N.push(s.N[i * 3], s.N[i * 3 + 1], s.N[i * 3 + 2]); U.push(s.U[i * 2], s.U[i * 2 + 1]); if (C) C.push(s.C[i * 3], s.C[i * 3 + 1], s.C[i * 3 + 2]); } re.push(j); }
  const I = []; for (let i = 0; i < s.I.length; i += 3) { const a = re[s.I[i]], b = re[s.I[i + 1]], c = re[s.I[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } Object.assign(s, { P, N, U, C, I }); return s;
}
function simplify(s, ratio, err, sloppy) {
  weld(s); if (ratio >= .98 || s.I.length < 300) return s; const n = s.P.length / 3, P = new Float32Array(s.P), I = new Uint32Array(s.I), target = Math.max(36, Math.floor(s.I.length * ratio / 3) * 3);
  const st = s.C ? 6 : 5, A = new Float32Array(n * st); for (let i = 0; i < n; i++) { A.set([s.N[i * 3], s.N[i * 3 + 1], s.N[i * 3 + 2]], i * st); if (s.C) A.set([s.C[i * 3], s.C[i * 3 + 1], s.C[i * 3 + 2]], i * st + 3); else A.set([s.U[i * 2], s.U[i * 2 + 1]], i * st + 3); }
  let [r] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, st, s.C ? [.4, .4, .4, .8, .8, .8] : [.5, .5, .5, .25, .25], null, target, err, ['ErrorAbsolute']);
  if (sloppy && r.length > target * 1.6) { const [q] = MeshoptSimplifier.simplifySloppy(I, P, 3, null, target, .05); if (q.length > 30) r = q; }
  s.I = Array.from(r); return sub(s, () => true).I.length ? Object.assign(s, (({ P, N, U, I }) => ({ P, N, U, I }))(compact(s))) : s;
}
function compact(s) { const map = new Map(), P = [], N = [], U = [], C = s.C ? [] : null, I = s.I.map(v => { let j = map.get(v); if (j === undefined) { map.set(v, j = P.length / 3); P.push(s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2]); N.push(s.N[v * 3], s.N[v * 3 + 1], s.N[v * 3 + 2]); U.push(s.U[v * 2], s.U[v * 2 + 1]); if (C) C.push(s.C[v * 3], s.C[v * 3 + 1], s.C[v * 3 + 2]); } return j; }); if (C) s.C = C; return { P, N, U, I }; }
const merge = (list, mat) => { const o = new Soup(mat); o.C = list[0].C ? [] : null; for (const s of list) { const b = o.P.length / 3; for (const v of s.P) o.P.push(v); for (const v of s.N) o.N.push(v); for (const v of s.U) o.U.push(v); if (o.C) for (const v of s.C) o.C.push(v); for (const v of s.I) o.I.push(v + b); } return o; };
const tint = (s, c) => { s.C = []; for (let i = 0; i < s.P.length / 3; i++) s.C.push(...c); return s; };

for (const id of ids) {
  const cfg = CARS[id], src = `modelos/originales/${id}.glb`; if (!cfg) { console.log(id, 'sin configuracion'); continue; } if (!fs.existsSync(src)) { console.log(id, 'falta el archivo'); continue; }
  const t0 = Date.now(), doc = await IO().read(src); let S = gather(doc, cfg); normalize(S, cfg); if (cfg.tune) S = cfg.tune(S, { sub, cen, Soup, bbox }) ?? S;
  const total = S.reduce((a, s) => a + s.I.length / 3, 0);
  // ruedas: centros por lado y eje
  const W = S.filter(s => s.part === 'wheel'), b = bbox(S), half = (b.hi[0] - b.lo[0]) / 2; const R0 = cfg.r ?? .36;
  const near = (s, i, sg, front) => { const x = s.P[i] * sg, z = s.P[i + 2]; return x > half * .45 && s.P[i + 1] < R0 * 2.3 && (front ? z > 0 : z < 0) && (cfg.zlim ? Math.abs(z) < cfg.zlim : true); };
  const ax = {}; for (const f of [1, 0]) { const q = bbox(W, (s, i) => near(s, i, 1, f)); ax[f ? 'f' : 'r'] = { x: (q.lo[0] + q.hi[0]) / 2, y: (q.lo[1] + q.hi[1]) / 2, z: (q.lo[2] + q.hi[2]) / 2, r: Math.max(q.hi[1] - q.lo[1], q.hi[2] - q.lo[2]) / 2, w: q.hi[0] - q.lo[0] }; }
  const zc = (ax.f.z + ax.r.z) / 2; each(S, (s, i) => { s.P[i + 2] -= zc; }); ax.f.z -= zc; ax.r.z -= zc;
  const inWheel = (s, i, a) => cen(s, i, 0) > half * .4 && Math.hypot(cen(s, i, 1) - a.y, cen(s, i, 2) - a.z) < a.r * 1.12;
  const parts = { body: [], wheel_f: [], wheel_r: [], cal_f: [], cal_r: [] };
  for (const s of S) {
    if (s.part === 'body') { parts.body.push(s); continue; }
    for (const f of ['f', 'r']) { const o = sub(s, (q, i) => inWheel(q, i, ax[f])); if (o.I.length) { for (let i = 0; i < o.P.length; i += 3) { o.P[i] -= ax[f].x; o.P[i + 1] -= ax[f].y; o.P[i + 2] -= ax[f].z; } parts[(s.part === 'cal' ? 'cal_' : 'wheel_') + f].push(o); } }
    const rest = sub(s, (q, i) => { const mx = Math.abs(cen(q, i, 0)) > half * .4; return !(mx && (Math.hypot(cen(q, i, 1) - ax.f.y, cen(q, i, 2) - ax.f.z) < ax.f.r * 1.12 || Math.hypot(cen(q, i, 1) - ax.r.y, cen(q, i, 2) - ax.r.z) < ax.r.r * 1.12)); }); if (rest.I.length > 60) { rest.part = 'body'; parts.body.push(rest); }
  }
  // materiales
  const info = new Map(), kind = s => { const m = s.mat, n = s.name; if (!info.has(s.name)) { const c = m ? m.getBaseColorFactor() : [.5, .5, .5, 1], blend = m?.getAlphaMode() === 'BLEND', tex = m?.getBaseColorTexture() ?? null; const paint = (cfg.paint ?? /(^|[^_])paint|carpaint/i).test(n); info.set(n, { n, c, tex, paint, glass: (cfg.glass ?? /window|glass/i).test(n), red: /red_?glass/i.test(n), blend, m }); } return info.get(n); };
  const lite = [], samp = new Map(); const sampler = async t => { if (!samp.has(t)) { const { data, info: f } = await sharp(t.getImage()).resize(128, 128, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); samp.set(t, (u, v) => { const x = Math.floor(((u % 1) + 1) % 1 * 127.99), y = Math.floor(((v % 1) + 1) % 1 * 127.99), i = (y * 128 + x) * 4; return [data[i], data[i + 1], data[i + 2]].map(q => Math.pow(q / 255, 2.2)); }); } return samp.get(t); };
  const out = new Document(), buf = out.createBuffer(), scene = out.createScene(id), texCache = new Map(); out.createExtension(EXTTextureWebP).setRequired(true);
  const texOut = async (t, size, q, kindT) => { const k = t; if (texCache.has(k)) return texCache.get(k); const im = sharp(t.getImage()), md = await im.metadata(); let p = im.resize({ width: Math.min(size, md.width), height: Math.min(size, md.height), fit: 'fill' }); if (cfg.texFix && kindT === 'c') p = (await cfg.texFix(t, p, sharp, Math.min(size, md.width))) ?? p; const o = out.createTexture(t.getName() || 't').setMimeType('image/webp').setImage(new Uint8Array(await p.webp({ quality: q, alphaQuality: 80 }).toBuffer())); texCache.set(k, o); return o; };
  const spX = out.createExtension(KHRMaterialsSpecular), ccX = out.createExtension(KHRMaterialsClearcoat), ttX = out.createExtension(KHRTextureTransform);
  const infoCopy = (from, to) => { if (!from || !to) return; to.setWrapS(from.getWrapS()).setWrapT(from.getWrapT()); const t = from.getExtension('KHR_texture_transform'); if (t) to.setExtension('KHR_texture_transform', ttX.createTransform().setOffset(t.getOffset()).setScale(t.getScale()).setRotation(t.getRotation())); };
  const extras = (m, o) => { const sp = m.getExtension('KHR_materials_specular'); if (sp) o.setExtension('KHR_materials_specular', spX.createSpecular().setSpecularFactor(sp.getSpecularFactor())); const cc = m.getExtension('KHR_materials_clearcoat'); if (cc && cc.getClearcoatFactor() > 0) o.setExtension('KHR_materials_clearcoat', ccX.createClearcoat().setClearcoatFactor(cc.getClearcoatFactor()).setClearcoatRoughnessFactor(cc.getClearcoatRoughnessFactor())); infoCopy(m.getBaseColorTextureInfo(), o.getBaseColorTextureInfo()); infoCopy(m.getNormalTextureInfo(), o.getNormalTextureInfo()); infoCopy(m.getMetallicRoughnessTextureInfo(), o.getMetallicRoughnessTextureInfo()); infoCopy(m.getEmissiveTextureInfo(), o.getEmissiveTextureInfo()); return o; };
  const matCache = new Map(), matOut = async (key, s, k) => {
    if (matCache.has(key)) return matCache.get(key); const o = out.createMaterial(k.paint ? 'paint' : k.red ? 'redglass' : k.glass ? 'glass' : key); const m = k.m; matCache.set(key, o);
    if (key === 'gloss' || key === 'matte') return o.setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(key === 'gloss' ? .45 : .15).setRoughnessFactor(key === 'gloss' ? .16 : .55);
    const c = [...k.c]; if (k.glass && !k.tex) { o.setBaseColorFactor([c[0], c[1], c[2], Math.max(.25, c[3])]).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(.04); return o; }
    o.setBaseColorFactor(c).setMetallicFactor(m.getMetallicFactor()).setRoughnessFactor(m.getRoughnessFactor()).setEmissiveFactor(m.getEmissiveFactor()).setDoubleSided(m.getDoubleSided()); const am = m.getAlphaMode(); if (am !== 'OPAQUE') { o.setAlphaMode(cfg.mask?.test(k.n) || /grille|interior|badge/i.test(k.n) ? 'MASK' : am).setAlphaCutoff(.4); }
    const big = cfg.big?.test(k.n) ? 1024 : (k.paint ? 1024 : /tire|wheel|light|interior|badge/i.test(k.n) ? 512 : 384);
    if (k.tex) o.setBaseColorTexture(await texOut(k.tex, big, 82, 'c')); if (m.getNormalTexture()) { o.setNormalTexture(await texOut(m.getNormalTexture(), Math.min(big, 384), 78, 'n')).setNormalScale(m.getNormalScale()); } if (m.getMetallicRoughnessTexture()) o.setMetallicRoughnessTexture(await texOut(m.getMetallicRoughnessTexture(), 256, 72, 'm')); if (m.getEmissiveTexture()) o.setEmissiveTexture(await texOut(m.getEmissiveTexture(), 384, 78, 'e')); return extras(m, o); };
  const budget = cfg.tris ?? 105000, ratio = Math.min(1, budget / total); let tri = 0, calls = 0; const wc = {};
  for (const [pn, list] of Object.entries(parts)) {
    const groups = new Map();
    for (const s of list) {
      const k = kind(s), isP = k.paint, int = /interior|seat|dash|door_|console|engine|sw_texture|phong21|cuero/i.test(s.name), rr = Math.min(1, ratio * (isP ? 1.7 : int ? .55 : pn !== 'body' ? 1.0 : k.glass ? 1.3 : 1)); const lt = sub(s, () => true); lt.k = k;
      simplify(s, rr, isP ? .0022 : int ? .012 : pn !== 'body' ? .0035 : .005, false); if (!s.I.length) continue;
      const key = k.paint ? 'paint:' + s.name : k.tex || k.glass || k.blend ? s.name : k.m && k.m.getRoughnessFactor() < .27 ? 'gloss' : 'matte'; if (key === 'gloss' || key === 'matte') tint(s, k.c.slice(0, 3)); if (!groups.has(key)) groups.set(key, { k, list: [] }); groups.get(key).list.push(s);
      if (!int) lite.push([pn, lt]);
    }
    const mesh = out.createMesh(pn); for (const [key, g] of groups) {
      const s = g.list.length > 1 ? merge(g.list) : g.list[0], pr = out.createPrimitive().setMaterial(await matOut(key, s, g.k)); weld(s); tri += s.I.length / 3 * (pn === 'body' ? 1 : 2); calls += pn === 'body' ? 1 : 2;
      pr.setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(s.I)).setBuffer(buf)).setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(new Float32Array(s.P)).setBuffer(buf)).setAttribute('NORMAL', out.createAccessor().setType('VEC3').setArray(new Float32Array(s.N)).setBuffer(buf));
      if (pr.getMaterial().getBaseColorTexture() || pr.getMaterial().getNormalTexture() || pr.getMaterial().getMetallicRoughnessTexture()) pr.setAttribute('TEXCOORD_0', out.createAccessor().setType('VEC2').setArray(new Float32Array(s.U)).setBuffer(buf)); if (s.C) pr.setAttribute('COLOR_0', out.createAccessor().setType('VEC3').setArray(new Float32Array(s.C)).setBuffer(buf)); mesh.addPrimitive(pr);
    }
    if (mesh.listPrimitives().length) { const nd = out.createNode(pn).setMesh(mesh); scene.addChild(nd); }
  }
  await out.transform(dedup(), prune({ keepAttributes: true, keepSolidTextures: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeColor: 8 }));
  out.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await IO().write(`${OUT}/${id}.glb`, out);
  // version ligera: sin interior ni piezas diminutas, cristales oscuros y ruedas de cilindro
  const L = []; const big = s => { weld(s); const n = s.P.length / 3, pm = new Map(), id2 = new Int32Array(n), par = []; for (let i = 0; i < n; i++) { const k = Math.round(s.P[i * 3] * 2e3) + ',' + Math.round(s.P[i * 3 + 1] * 2e3) + ',' + Math.round(s.P[i * 3 + 2] * 2e3); let j = pm.get(k); if (j === undefined) { pm.set(k, j = par.length); par.push(j); } id2[i] = j; } const root = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let i = 0; i < s.I.length; i += 3) { const a = root(id2[s.I[i]]); par[root(id2[s.I[i + 1]])] = a; par[root(id2[s.I[i + 2]])] = a; } const bx = new Map(); for (let i = 0; i < n; i++) { const r = root(id2[i]); let q = bx.get(r); if (!q) bx.set(r, q = [9, 9, 9, -9, -9, -9]); for (let k = 0; k < 3; k++) { q[k] = Math.min(q[k], s.P[i * 3 + k]); q[k + 3] = Math.max(q[k + 3], s.P[i * 3 + k]); } } const ok = new Map(); for (const [r, q] of bx) ok.set(r, Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) > .16 && q[4] > .16); const C = s.C; s.C = null; return sub(s, (o, i) => ok.get(root(id2[o.I[i]]))); };
  const lb = cfg.lite ?? 8000; let cand = lite.filter(([pn, s]) => pn === 'body' && !/base_mat|belt|chass|engine|trunk|windowinside|plate/i.test(s.name)).map(([, s]) => { const k = s.k, o = big(s); o.k = k; return o; }).filter(s => s.I.length); const lt0 = cand.reduce((a, s) => a + s.I.length / 3, 0), lr = lb / lt0;
  for (const s of cand) { const k = s.k; simplify(s, Math.min(1, lr * (k.paint ? 1.5 : k.glass ? 1.2 : .8)), k.paint ? .012 : .02, cfg.sloppy); const f = k.tex ? await sampler(k.tex) : null; s.C = []; for (let i = 0; i < s.P.length / 3; i++) { const q = f ? f(s.U[i * 2], s.U[i * 2 + 1]) : [1, 1, 1]; let c = k.c.slice(0, 3).map((v, j) => v * q[j]); if (k.red) c = [.5, .02, .02]; else if (k.glass) c = [.012, .02, .03]; s.C.push(...c); } s.U = s.U.map(() => 0); s.paint = k.paint; L.push(s); }
  for (const a of [ax.f, ax.r]) for (const sg of [1, -1]) { const o = new Soup(null); o.C = []; const N = 22, w = Math.max(.1, a.w * .46), ring = (x, r, nx, c) => { const b = o.P.length / 3; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2; o.P.push(sg * (a.x + x), a.y + Math.sin(t) * r, a.z + Math.cos(t) * r); const l = Math.hypot(nx, 1 - Math.abs(nx)); o.N.push(sg * nx / l, Math.sin(t) * (1 - Math.abs(nx)) / l, Math.cos(t) * (1 - Math.abs(nx)) / l); o.U.push(0, 0); o.C.push(...c); } return b; }; const join = (p, q) => { for (let i = 0; i < N; i++) { const t = [p + i, q + i, q + i + 1, p + i, q + i + 1, p + i + 1]; if (sg < 0) t.reverse(); o.I.push(...t); } }; const T = [.012, .012, .014], M = cfg.rim ?? [.07, .07, .08]; join(ring(-w, a.r * .97, 0, T), ring(w * .85, a.r * .97, 0, T)); join(ring(w * .85, a.r * .97, .6, T), ring(w, a.r * .9, 1, T)); join(ring(w, a.r * .9, 1, T), ring(w, a.r * .74, 1, T)); join(ring(w, a.r * .74, 1, M), ring(w * .8, a.r * .7, 1, M)); join(ring(w * .8, a.r * .7, 1, M), ring(w * .55, a.r * .2, 1, M.map(v => v * .35))); join(ring(w * .55, a.r * .2, 1, M), ring(w * .6, .001, 1, M)); L.push(o); }
  const LD = new Document(), lbuf = LD.createBuffer(), ls = LD.createScene(id), lm = LD.createMesh('lite'); let ltri = 0;
  for (const [nm, sel] of [['paint', s => s.paint], ['rest', s => !s.paint]]) { const g = L.filter(sel); if (!g.length) continue; const s = weld(merge(g)); ltri += s.I.length / 3; lm.addPrimitive(LD.createPrimitive().setMaterial(LD.createMaterial(nm).setMetallicFactor(.1).setRoughnessFactor(.4)).setIndices(LD.createAccessor().setType('SCALAR').setArray(new Uint32Array(s.I)).setBuffer(lbuf)).setAttribute('POSITION', LD.createAccessor().setType('VEC3').setArray(new Float32Array(s.P)).setBuffer(lbuf)).setAttribute('NORMAL', LD.createAccessor().setType('VEC3').setArray(new Float32Array(s.N)).setBuffer(lbuf)).setAttribute('COLOR_0', LD.createAccessor().setType('VEC3').setArray(new Float32Array(s.C)).setBuffer(lbuf))); }
  ls.addChild(LD.createNode('lite').setMesh(lm)); await LD.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 13, quantizeNormal: 8, quantizeColor: 8 })); LD.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await IO().write(`${OUT}/lite/${id}.glb`, LD);
  const bb = bbox(parts.body), r3 = v => +v.toFixed(3); meta[id] = { f: [r3(ax.f.x), r3(ax.f.y), r3(ax.f.z), r3(ax.f.r)], r: [r3(ax.r.x), r3(ax.r.y), r3(ax.r.z), r3(ax.r.r)], w: r3(ax.r.w), min: bb.lo.map(r3), max: bb.hi.map(r3) };
  console.log(id.padEnd(9), Math.round(total / 1000) + 'k ->', Math.round(tri / 1000) + 'k tris', calls, 'llamadas', (fs.statSync(`${OUT}/${id}.glb`).size / 1e6).toFixed(2) + ' MB | ligera', Math.round(ltri), 'tris', Math.round(fs.statSync(`${OUT}/lite/${id}.glb`).size / 1000) + ' KB |', ((Date.now() - t0) / 1000).toFixed(1) + ' s', '| ejes', JSON.stringify(meta[id].f), JSON.stringify(meta[id].r));
}
fs.writeFileSync(META, JSON.stringify(meta, null, 1));
