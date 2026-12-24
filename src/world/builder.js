// Constructor de geometria: junta miles de piezas simples en bloques de 52 m con un solo material
import * as THREE from 'three';
import { worldMaterial } from '../core/engine.js';
const CH = 52, _c = new THREE.Color(), cc = new Map();
const rgb = c => { if (Array.isArray(c)) return c; let r = cc.get(c); if (!r) { _c.set(c); cc.set(c, r = [_c.r, _c.g, _c.b]); } return r; };
export class Builder {
  constructor() { this.ch = new Map(); this.M = [1, 0, 0, 0]; }
  at(x, y, z, ry = 0, s = 1) { this.o = [x, y, z, Math.cos(ry) * s, Math.sin(ry) * s, s]; return this; }
  _t(p) { const o = this.o; if (!o) return p; return [o[0] + p[0] * o[3] + p[2] * o[4], o[1] + p[1] * o[5], o[2] - p[0] * o[4] + p[2] * o[3]]; }
  _n(p) { const o = this.o; if (!o) return p; const s = o[5]; return [(p[0] * o[3] + p[2] * o[4]) / s, p[1], (-p[0] * o[4] + p[2] * o[3]) / s]; }
  chunk(p) { const k = Math.floor(p[0] / CH) + ',' + Math.floor(p[2] / CH); let c = this.ch.get(k); if (!c) this.ch.set(k, c = { P: [], N: [], C: [], A: [], U: [], I: [] }); return c; }
  // poligono convexo; o: {c, g: brillo, p: patron, s: semilla, uv}
  poly(pts, o, n) {
    const q = pts.map(p => this._t(p)), c = this.chunk(q[0]), b = c.P.length / 3, col = rgb(o.c); if (!n) { const [a, d, e] = q, u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); } else if (!Array.isArray(n[0])) n = this._n(n);
    q.forEach((p, i) => { c.P.push(...p); c.N.push(...(Array.isArray(n[0]) ? this._n(n[i]) : n)); const cl = o.cs ? rgb(o.cs[i]) : col; c.C.push(...cl); c.A.push(o.g ?? 0, o.p ?? 0, o.s ?? 0, o.sh ?? 0); c.U.push(...(o.uv ? o.uv[i] : [0, 0])); }); for (let i = 1; i < q.length - 1; i++) c.I.push(b, b + i, b + i + 1); return this;
  }
  // caja con base en y, cantos redondeados (b = ancho del canto) y tapa con color opcional
  box(x, y, z, w, h, d, o) {
    const t = o.taper ?? 1, mn = Math.min(w, h * 1.6, d), b = o.b ?? (mn < .16 ? 0 : Math.min(.14, mn * .16)), s = o.s ?? 0, off = s * 13.7, X = w / 2, Z = d / 2, tp = { c: o.top ?? o.c, g: o.topG ?? (o.p ? 0 : o.g), p: o.topP ?? 0 }, Q = (px, py, pz) => { const k = 1 - (1 - t) * py / h; return [x + px * k, y + py, z + pz * k]; };
    const D = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // caras laterales: normal en x,z
    for (let i = 0; i < 4; i++) { const [nx, nz] = D[i], hw = i % 2 ? Z : X, hd = i % 2 ? X : Z, L = hw * 2, n = [nx, 0, nz], m = [D[(i + 1) % 4][0], 0, D[(i + 1) % 4][1]], up = [0, 1, 0]; const pt = (u, v, dd) => Q(nz * u + nx * dd, v, -nx * u + nz * dd);
      this.poly([pt(-hw + b, 0, hd), pt(hw - b, 0, hd), pt(hw - b, h - b, hd), pt(-hw + b, h - b, hd)], { ...o, uv: [[off + b, 0], [off + L - b, 0], [off + L - b, h - b], [off + b, h - b]] }, t === 1 ? n : undefined); if (!b) continue; const e = { c: o.c, g: o.p ? 0 : o.g };
      this.poly([pt(hw - b, 0, hd), pt(hw, 0, hd - b), pt(hw, h - b, hd - b), pt(hw - b, h - b, hd)], e, [n, m, m, n]); if (o.noTop) continue;
      this.poly([pt(-hw + b, h - b, hd), pt(hw - b, h - b, hd), pt(hw - b, h, hd - b), pt(-hw + b, h, hd - b)], { c: tp.c, g: tp.g }, [n, n, up, up]); this.poly([pt(hw - b, h - b, hd), pt(hw, h - b, hd - b), pt(hw - b, h, hd - b)], { c: tp.c, g: tp.g }, [n, m, up]); }
    if (!o.noTop) this.poly([Q(-X + b, h, Z - b), Q(X - b, h, Z - b), Q(X - b, h, -Z + b), Q(-X + b, h, -Z + b)], { ...tp, uv: [[0, 0], [w, 0], [w, d], [0, d]] }, [0, 1, 0]);
    if (o.bottom) this.poly([Q(-X, 0, -Z), Q(X, 0, -Z), Q(X, 0, Z), Q(-X, 0, Z)], { c: o.c, g: o.g }); return this;
  }
  // cilindro o cono (r0 abajo, r1 arriba)
  cyl(x, y, z, r0, r1, h, o, n = 10) {
    const A = [], sl = (r0 - r1) / h; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 + (o.a ?? 0); A.push([Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i < n; i++) { const [c0, s0] = A[i], [c1, s1] = A[i + 1], l = Math.hypot(1, sl), k = Math.PI * 2 * Math.max(r0, r1) / n; const nn = o.flat ? null : [[c0 / l, sl / l, s0 / l], [c1 / l, sl / l, s1 / l], [c1 / l, sl / l, s1 / l], [c0 / l, sl / l, s0 / l]]; const q = [[x + c0 * r0, y, z + s0 * r0], [x + c1 * r0, y, z + s1 * r0], [x + c1 * r1, y + h, z + s1 * r1], [x + c0 * r1, y + h, z + s0 * r1]]; const uv = [[i * k, 0], [(i + 1) * k, 0], [(i + 1) * k, h], [i * k, h]]; this.poly([q[1], q[0], q[3], q[2]], { ...o, uv: [uv[1], uv[0], uv[3], uv[2]] }, nn ? [nn[1], nn[0], nn[3], nn[2]] : undefined); }
    if (r1 > .01 && !o.noTop) this.poly(A.slice(0, n).map(([c, s]) => [x + c * r1, y + h, z + s * r1]).reverse(), { c: o.top ?? o.c, g: o.p ? 0 : o.g }); return this;
  }
  // techo chino curvo a cuatro aguas; w,d = alero; h = alto; r = fraccion de cumbrera; up = esquinas levantadas
  roof(x, y, z, w, d, h, o = {}) {
    const N = o.n ?? 8, T = o.t ?? 5, rl = o.ridge ?? Math.max(0, (w - d) / w), up = o.up ?? h * .3, th = o.th ?? .22, col = o.c ?? '#3d4a63', X = w / 2, Z = d / 2, rx = X * rl;
    const pt = (u, t, side) => { const k = 1 - t, y1 = h * Math.pow(t, 1.55) + up * Math.pow(Math.abs(u), 4) * k * k; if (side < 2) { const s = side ? -1 : 1; const ex = X * k + rx * t; return [x + s * u * ex, y + y1, z + s * Z * k]; } const s = side === 2 ? 1 : -1; const xx = X * k + rx * t; return [x + s * xx, y + y1, z - s * u * Z * k]; };
    for (let sd = 0; sd < 4; sd++) for (let j = 0; j < T; j++) for (let i = 0; i < N; i++) { const u0 = i / N * 2 - 1, u1 = (i + 1) / N * 2 - 1, t0 = j / T, t1 = (j + 1) / T, L = sd < 2 ? w : d; this.poly([pt(u0, t0, sd), pt(u1, t0, sd), pt(u1, t1, sd), pt(u0, t1, sd)], { c: col, p: 3, g: o.g, uv: [[u0 * L / 2, t0 * Z * 1.2], [u1 * L / 2, t0 * Z * 1.2], [u1 * L / 2, t1 * Z * 1.2], [u0 * L / 2, t1 * Z * 1.2]] }); if (!j) { const a = pt(u0, 0, sd), b = pt(u1, 0, sd), dn = p => [p[0], p[1] - th, p[2]]; this.poly([dn(a), dn(b), b, a], { c: o.edge ?? '#ffb238', g: o.eg ?? 1.3 }); const ins = p => [x + (p[0] - x) * .86, p[1] - th - .04, z + (p[2] - z) * .86]; this.poly([ins(a), ins(b), dn(b), dn(a)], { c: o.under ?? '#7a2f2a', g: o.ug ?? .35 }); } }
    if (rl > 0) this.box(x, y + h - .05, z, rx * 2 + .3, .28, .28, { c: o.rc ?? '#2b3348' }); for (const s of [-1, 1]) if (rl > 0) this.box(x + s * (rx + .1), y + h, z, .3, .6, .3, { c: o.rc ?? '#2b3348' }); return this;
  }
  // tubo por puntos
  tube(pts, r, o, n = 6) { for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a).normalize(), u = Math.abs(d.y) > .95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s = d.clone().cross(u).normalize(), t = s.clone().cross(d); const ring = p => Array.from({ length: n + 1 }, (_, k) => { const g = k / n * Math.PI * 2, nx = s.clone().multiplyScalar(Math.cos(g)).addScaledVector(t, Math.sin(g)); return [p.clone().addScaledVector(nx, r).toArray(), nx.toArray()]; }); const A = ring(a), B = ring(b); for (let k = 0; k < n; k++) this.poly([A[k][0], A[k + 1][0], B[k + 1][0], B[k][0]], o, [A[k][1], A[k + 1][1], B[k + 1][1], B[k][1]]); } return this; }
  geo(g, o, m) { const p = g.attributes.position, nr = g.attributes.normal, ix = g.index, get = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)], cnt = ix ? ix.count : p.count; const v = new THREE.Vector3(), nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null; const P = i => { v.fromArray(get(p, i)); if (m) v.applyMatrix4(m); return v.toArray(); }, Nn = i => { v.fromArray(get(nr, i)); if (nm) v.applyMatrix3(nm).normalize(); return v.toArray(); }; for (let i = 0; i < cnt; i += 3) { const a = [0, 1, 2].map(k => ix ? ix.getX(i + k) : i + k); this.poly(a.map(P), { ...o, cs: o.vc ? a.map(k => o.vc(P(k), Nn(k))) : undefined, uv: a.map(k => { const q = P(k); return [q[0] + q[2], q[1]]; }) }, a.map(Nn)); } return this; }
  // convierte los bloques en mallas
  finish(scene, opts = {}) {
    const mat = opts.mat ?? worldMaterial(opts), out = []; for (const c of this.ch.values()) { if (!c.I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(c.N.map(v => Math.round(v * 127))), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.C), 3)); g.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(c.A), 4)); g.setAttribute('uvm', new THREE.BufferAttribute(new Float32Array(c.U), 2)); g.setIndex(c.P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(c.I), 1) : new THREE.BufferAttribute(new Uint16Array(c.I), 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = opts.cast ?? true; m.receiveShadow = true; m.matrixAutoUpdate = false; if (opts.refl !== false) m.layers.enable(1); scene.add(m); out.push(m); } this.ch.clear(); return out;
  }
}
