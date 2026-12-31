// Junta milhares de formas simples em poucas malhas (poucas draw calls = leve no celular).
import * as THREE from 'three';
import { LAYER_OF } from './pbr.js';

const colorCache = new Map();
function rgb(hex) {
  let c = colorCache.get(hex);
  if (!c) { const t = new THREE.Color(hex); c = [t.r, t.g, t.b]; colorCache.set(hex, c); }
  return c;
}

// acabamento dos modelos: sombreamento liso (respeitando quinas) e oclusão de ambiente gravada nas cores
export function finish(buf, crease = 48) {
  const { pos, nor, col } = buf, n = pos.length / 3;
  if (!n) return;
  const key = (i) => `${Math.round(pos[i * 3] * 500)},${Math.round(pos[i * 3 + 1] * 500)},${Math.round(pos[i * 3 + 2] * 500)}`;
  const groups = new Map(), old = nor.slice(), limit = Math.cos((crease * Math.PI) / 180);
  for (let i = 0; i < n; i++) { const k = key(i); (groups.get(k) || groups.set(k, []).get(k)).push(i); }
  for (const list of groups.values()) for (const i of list) {
    let x = 0, y = 0, z = 0;
    for (const j of list) if (old[i * 3] * old[j * 3] + old[i * 3 + 1] * old[j * 3 + 1] + old[i * 3 + 2] * old[j * 3 + 2] > limit) { x += old[j * 3]; y += old[j * 3 + 1]; z += old[j * 3 + 2]; }
    const l = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l;
  }
  // voxels ocupados pela superfície; cada vértice olha em volta para saber o quanto está encoberto
  const V = 0.09, solid = new Set(), id = (x, y, z) => (Math.floor(x / V) + 512) * 1048576 + (Math.floor(y / V) + 512) * 1024 + Math.floor(z / V) + 512;
  for (let t = 0; t < n; t += 3) {
    const a = t * 3, b = a + 3, c = a + 6;
    const len = Math.max(Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]));
    const s = Math.min(40, Math.ceil(len / V) + 1);
    for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
      const u = i / s, v = j / s, w = 1 - u - v;
      solid.add(id(pos[a] * w + pos[b] * u + pos[c] * v, pos[a + 1] * w + pos[b + 1] * u + pos[c + 1] * v, pos[a + 2] * w + pos[b + 2] * u + pos[c + 2] * v));
    }
  }
  const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]], cache = new Map();
  for (let i = 0; i < n; i++) {
    const nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2], k = `${key(i)}|${Math.round(nx * 4)},${Math.round(ny * 4)},${Math.round(nz * 4)}`;
    let light = cache.get(k);
    if (light === undefined) {
      let tx = -nz, ty = 0, tz = nx; if (Math.abs(ny) > 0.9) { tx = 1; tz = 0; }
      const tl = Math.hypot(tx, ty, tz); tx /= tl; tz /= tl;
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      let occ = 0;
      for (const [u, v] of DIRS) {
        let dx = nx + tx * u + bx * v, dy = ny + ty * u + by * v, dz = nz + tz * u + bz * v; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
        for (let s = 2; s <= 5; s++) if (solid.has(id(pos[i * 3] + dx * V * s, pos[i * 3 + 1] + dy * V * s, pos[i * 3 + 2] + dz * V * s))) { occ += (6 - s) / 4; break; }
      }
      const ground = ny > 0.7 ? 1 : 0.72 + 0.28 * Math.min(1, Math.max(0, pos[i * 3 + 1] / 0.6));
      light = (1 - 0.5 * (occ / DIRS.length)) * ground;
      cache.set(k, light);
    }
    col[i * 3] *= light; col[i * 3 + 1] *= light; col[i * 3 + 2] *= light;
  }
}

export class Buffer {
  pos = []; nor = []; col = []; uv = []; layer = [];
  vert(p, n, k, t) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(k[0], k[1], k[2]); if (t) this.uv.push(t[0], t[1]); }
  tri(a, b, c, color) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = rgb(color);
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz); this.col.push(k[0], k[1], k[2]); this.layer.push(LAYER_OF.get(color) || 0); }
  }
  quad(a, b, c, d, color) { this.tri(a, b, c, color); this.tri(a, c, d, color); }
  // LOD sem malha extra: triângulos miúdos (frisos, grades, caixilhos) vão para o fim da lista.
  // Longe, o desenho para antes deles. Devolve quantos vértices são "grandes".
  farFirst() {
    const P = this.pos, n = P.length / 3, big = [], tiny = [];
    for (let i = 0; i < n; i += 3) {
      const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2];
      const area2 = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      const edge = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(vx - ux, vy - uy, vz - uz));
      (area2 < 0.16 || area2 / edge < 0.11 ? tiny : big).push(i);
    }
    const order = big.concat(tiny);
    for (const [key, size] of [['pos', 3], ['nor', 3], ['col', 3], ['uv', 2], ['layer', 1]]) {
      const src = this[key];
      if (src.length !== n * size) continue;
      const out = new Array(src.length);
      let w = 0;
      for (const i of order) for (let j = i * size, e = j + 3 * size; j < e; j++) out[w++] = src[j];
      this[key] = out;
    }
    return big.length * 3;
  }
  // quant: normais e cores em 1 byte (mesh quantization). ao: escurece o pé das paredes (light baking)
  mesh(material, quant, ao) { const g = this.geometry(quant, ao); return g && new THREE.Mesh(g, material); }
  geometry(quant, ao) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    const col = ao ? this.col.slice() : this.col;
    if (ao) for (let i = 0; i < n; i++) if (Math.abs(this.nor[i * 3 + 1]) < 0.5) {
      const k = 0.66 + 0.34 * Math.min(1, Math.max(0, this.pos[i * 3 + 1] / 3));
      col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k;
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', quant ? new THREE.BufferAttribute(Int8Array.from(this.nor, (v) => v * 127), 3, true) : new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', quant ? new THREE.BufferAttribute(Uint8Array.from(col, (v) => Math.min(255, v * 255 + 0.5)), 3, true) : new THREE.Float32BufferAttribute(col, 3));
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const layer = this.layer.length === n ? this.layer : new Array(n).fill(0);
    g.setAttribute('layer', quant ? new THREE.BufferAttribute(Uint8Array.from(layer), 1) : new THREE.Float32BufferAttribute(layer, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Um Builder é um pedaço do mundo. `at()` cria um sub-sistema girado em 90° (dir 0..3).
export class Builder {
  constructor() { this.solid = new Buffer(); this.glow = new Buffer(); this.sign = new Buffer(); this.paint = new Buffer(); this.beams = new Buffer(); this.indoors = []; this.detail = new Buffer(); this.facades = [new Buffer(), new Buffer(), new Buffer(), new Buffer()]; this.layers = {}; this.later = []; this.items = []; this.colliders = []; this.occluders = []; this.ox = 0; this.oz = 0; this.dir = 0; }
  fine() { const b = Object.create(this); b.solid = this.detail; return b; }
  at(x, z, dir = 0) {
    const b = Object.create(this);
    const [wx, wz] = this.map(x, z);
    b.ox = wx; b.oz = wz; b.dir = (this.dir + dir) & 3;
    return b;
  }
  map(x, z) {
    switch (this.dir) {
      case 1: return [this.ox + z, this.oz - x];
      case 2: return [this.ox - x, this.oz - z];
      case 3: return [this.ox - z, this.oz + x];
      default: return [this.ox + x, this.oz + z];
    }
  }
  p(x, y, z) { const [wx, wz] = this.map(x, z); return [wx, y, wz]; }
  // peça repetida (desenhada por instancing)
  item(type, x, z, s = 1, color = null, rot = 0, y = 0) {
    const [wx, wz] = this.map(x, z);
    this.items.push({ type, x: wx, y, z: wz, a: ((this.dir + rot) * Math.PI) / 2, s, color });
  }
  // faixa do trim sheet nas quatro paredes de um bloco; u repete a cada 8 m
  band(x, y, z, w, h, d, strip, color, cell) {
    const c = [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
    const v0 = 1 - (strip + 1) / 8 + 0.002, v1 = 1 - strip / 8 - 0.002, k = rgb(color), buf = this.facades[cell];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4], len = i % 2 ? d : w, u = Math.max(1, Math.round(len / 4)) / 2;
      const p = [this.p(ax, y, az), this.p(bx, y, bz), this.p(bx, y + h, bz), this.p(ax, y + h, az)];
      const t = [[0, v0], [u, v0], [u, v1], [0, v1]];
      const dx = p[1][0] - p[0][0], dz = p[1][2] - p[0][2], l = Math.hypot(dx, dz);
      for (const j of [0, 1, 2, 0, 2, 3]) buf.vert(p[j], [-dz / l, 0, dx / l], k, t[j]);
    }
  }
  collide(x, y, z, w, h, d) {
    const [cx, cz] = this.map(x, z);
    const sw = this.dir & 1 ? d : w, sd = this.dir & 1 ? w : d;
    const box = [cx - sw / 2, y, cz - sd / 2, cx + sw / 2, y + h, cz + sd / 2];
    this.colliders.push(box);
    if (h >= 6 && sw >= 6 && sd >= 6) this.occluders.push(box);
  }
  // letreiro em pé, virado para +z; uv = recorte do atlas
  plate(x, y, z, w, h, uv) {
    const p = [this.p(x - w / 2, y, z), this.p(x + w / 2, y, z), this.p(x + w / 2, y + h, z), this.p(x - w / 2, y + h, z)];
    const t = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    const n = this.p(0, 0, 1), o = this.p(0, 0, 0), dir = [n[0] - o[0], 0, n[2] - o[2]];
    for (const i of [0, 1, 2, 0, 2, 3]) this.sign.vert(p[i], dir, [1, 1, 1], t[i]);
  }
  // pintura no chão (lida por quem anda no sentido +x local)
  decal(x, y, z, len, wid, uv) {
    const p = [this.p(x - len / 2, y, z - wid / 2), this.p(x - len / 2, y, z + wid / 2), this.p(x + len / 2, y, z + wid / 2), this.p(x + len / 2, y, z - wid / 2)];
    const t = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (const i of [0, 1, 2, 0, 2, 3]) this.paint.vert(p[i], [0, 1, 0], [1, 1, 1], t[i]);
  }
  // cone de luz: claro no topo, apagado embaixo (somado sobre a cena)
  beam(x, y, z, rBottom, rTop, h, color, sides = 10) {
    const k = rgb(color), off = [0, 0, 0], n = [0, 1, 0];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
      const q = (ang, r, yy) => this.p(x + Math.cos(ang) * r, yy, z + Math.sin(ang) * r);
      const v = [[q(a, rBottom, y), off], [q(b, rBottom, y), off], [q(b, rTop, y + h), k], [q(a, rTop, y + h), k]];
      for (const j of [0, 1, 2, 0, 2, 3]) this.beams.vert(v[j][0], n, v[j][1]);
    }
  }
  // qualquer geometria do three (normais suaves); `two` desenha os dois lados
  shape(g, color, options) {
    const opt = options || {};
    const buf = opt.glow ? this.glow : this.solid, k = rgb(color), layer = LAYER_OF.get(color) || 0, o = this.p(0, 0, 0);
    const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count;
    const put = (i, s) => {
      const j = I ? I.getX(i) : i, p = this.p(P.getX(j), P.getY(j), P.getZ(j)), m = this.p(N.getX(j), N.getY(j), N.getZ(j));
      buf.pos.push(p[0], p[1], p[2]); buf.nor.push((m[0] - o[0]) * s, (m[1] - o[1]) * s, (m[2] - o[2]) * s);
      buf.col.push(k[0], k[1], k[2]); buf.layer.push(layer);
    };
    for (let i = 0; i < n; i += 3) {
      put(i, 1); put(i + 1, 1); put(i + 2, 1);
      if (opt.two) { put(i + 2, -1); put(i + 1, -1); put(i, -1); }
    }
    g.dispose();
  }
  // x,z = centro; y = base
  box(x, y, z, w, h, d, color, opt = {}) {
    const buf = opt.glow ? this.glow : this.solid;
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    const a = this.p(x0, y, z0), b = this.p(x1, y, z0), c = this.p(x1, y, z1), e = this.p(x0, y, z1);
    const A = this.p(x0, y1, z0), B = this.p(x1, y1, z0), C = this.p(x1, y1, z1), E = this.p(x0, y1, z1);
    // peça chapada: só as faces que aparecem (2 ou 4 triângulos em vez de 10)
    if (h <= 0.02) { buf.quad(A, E, C, B, color); if (opt.bottom) buf.quad(a, b, c, e, color); if (opt.solid) this.collide(x, y, z, w, h, d); return; }
    if (d <= 0.015 || w <= 0.015) { if (d <= 0.015) { buf.quad(e, c, C, E, color); buf.quad(b, a, A, B, color); } else { buf.quad(c, b, B, C, color); buf.quad(a, e, E, A, color); } if (opt.solid) this.collide(x, y, z, w, h, d); return; }
    buf.quad(A, E, C, B, color);
    buf.quad(e, c, C, E, color);
    buf.quad(b, a, A, B, color);
    buf.quad(c, b, B, C, color);
    buf.quad(a, e, E, A, color);
    if (opt.bottom) buf.quad(a, b, c, e, color); // visto de baixo (marquises e beirais)
    if (opt.solid) this.collide(x, y, z, w, h, d);
  }
  // telhado de duas águas, cumeeira ao longo de x
  roof(x, y, z, w, h, d, color, gable) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
    const a = this.p(x0, y, z0), b = this.p(x1, y, z0), c = this.p(x1, y, z1), e = this.p(x0, y, z1);
    const r0 = this.p(x0, y + h, z), r1 = this.p(x1, y + h, z);
    this.solid.quad(e, c, r1, r0, color);
    this.solid.quad(b, a, r0, r1, color);
    this.solid.quad(a, b, c, e, gable); // forro
    this.solid.tri(a, e, r0, gable);
    this.solid.tri(c, b, r1, gable);
  }
  // cilindro / cone de poucos lados (copa de árvore, poste, roda)
  cyl(x, y, z, r0, r1, h, color, sides = 6, opt = {}) {
    if (sides >= 5) { const m = Math.max(r0, r1); sides = Math.min(Math.max(10, sides), m < 0.06 ? 5 : m < 0.16 ? 6 : m < 0.5 ? 9 : 14); } // fino não precisa de tantos lados
    const buf = opt.glow ? this.glow : this.solid;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
      const p0 = this.p(x + Math.cos(a) * r0, y, z + Math.sin(a) * r0), p1 = this.p(x + Math.cos(b) * r0, y, z + Math.sin(b) * r0);
      const q0 = this.p(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1), q1 = this.p(x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1);
      const start = buf.nor.length;
      buf.quad(p1, p0, q0, q1, color);
      if (sides >= 5) { // lateral lisa: a normal gira junto com o cilindro
        const o = this.p(0, 0, 0), ny = (r0 - r1) / (h || 1), nb = this.p(Math.cos(b), 0, Math.sin(b)), na = this.p(Math.cos(a), 0, Math.sin(a));
        [nb, na, na, nb, na, nb].forEach((m, k) => { const l = Math.hypot(1, ny); buf.nor[start + k * 3] = (m[0] - o[0]) / l; buf.nor[start + k * 3 + 1] = ny / l; buf.nor[start + k * 3 + 2] = (m[2] - o[2]) / l; });
      }
      if (r1 >= 0.045) buf.tri(q1, q0, this.p(x, y + h, z), color); // tampa de peça fina não se vê
    }
    if (opt.solid) this.collide(x, y, z, r0 * 1.6, h, r0 * 1.6);
  }
  line(x0, y0, z0, x1, y1, z1, color, t = 0.03) {
    const a = this.p(x0, y0, z0), b = this.p(x1, y1, z1);
    this.solid.quad([a[0], a[1] - t, a[2]], [b[0], b[1] - t, b[2]], [b[0], b[1] + t, b[2]], [a[0], a[1] + t, a[2]], color);
    this.solid.quad([b[0], b[1] - t, b[2]], [a[0], a[1] - t, a[2]], [a[0], a[1] + t, a[2]], [b[0], b[1] + t, b[2]], color);
  }
}
