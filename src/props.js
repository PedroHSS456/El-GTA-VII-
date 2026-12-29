// Modelos detalhados (vistos de perto). A versão simples de cada um continua valendo ao longe.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DARK = '#2b2a33', TRUNK = '#7a5c46', BARK = '#8a6a4c', IRON = '#8a8d91', STEEL = '#5d6167', RED = '#c4332b', DEEPRED = '#a82a24', WOOD = '#9a6b47', HEAD = '#c9ad74';
const LEAF = ['#2f6b4a', '#3f8a55', '#54a060'];

// ruído fixo por índice (o mesmo modelo sempre sai igual)
const rnd = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

const at = (g, x, y, z) => g.translate(x, y, z);
const ball = (b, x, y, z, r, color, opt, seg = 14) => b.shape(at(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 3)), x, y, z), color, opt);
const lathe = (b, x, y, z, profile, color, seg = 28, opt) => b.shape(at(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), x, y, z), color, opt);
const rbar = (b, a, c, r0, r1, color, seg = 12) => { // cilindro entre dois pontos
  const d = V(...c).sub(V(...a)), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1);
  g.translate(0, d.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...a);
  b.shape(g, color);
};
const ring = (b, x, y, z, r, t, color, seg = 24) => b.shape(at(new THREE.TorusGeometry(r, t, 8, seg).rotateX(Math.PI / 2), x, y, z), color);

// triângulos soltos com os dois lados (folhas, lâminas)
function blades(b, pts, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  b.shape(g, color, { two: true });
}

// uma folha em losango, com a ponta caída
function leaflet(out, p, dir, side, len, wid, droop) {
  const tip = p.clone().addScaledVector(dir, len).add(V(0, -droop, 0));
  const mid = p.clone().addScaledVector(dir, len * 0.45).add(V(0, -droop * 0.25, 0));
  const a = p.clone().lerp(mid, 0.5), c = mid.clone().lerp(tip, 0.5); c.y += droop * 0.08;
  const edge = (v, w, s) => v.clone().addScaledVector(side, w * s).add(V(0, wid * 0.45, 0));
  for (const s of [1, -1]) {
    const e1 = edge(a, wid * 0.85, s), e2 = edge(mid, wid, s), e3 = edge(c, wid * 0.6, s);
    const tris = [p, e1, a, a, e1, e2, a, e2, mid, mid, e2, e3, mid, e3, c, c, e3, tip];
    for (let i = 0; i < tris.length; i += 3) for (const k of s > 0 ? [0, 1, 2] : [0, 2, 1]) { const v = tris[i + k]; out.push(v.x, v.y, v.z); }
  }
}

// copa: miolo escuro e centenas de folhas em volta
function crown(b, cx, cy, cz, rx, ry, seed, count = 90, size = 0.3) {
  const n = Math.round(count * 1.15);
  const core = new THREE.IcosahedronGeometry(1, 2).scale(rx * 0.62, ry * 0.62, rx * 0.62).translate(cx, cy, cz);
  b.shape(core, LEAF[0]);
  const lists = [[], [], []];
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + seed, s = Math.sqrt(1 - h * h), k = 0.78 + rnd(i + seed) * 0.34;
    const normal = V(Math.cos(a) * s, h, Math.sin(a) * s);
    const p = V(cx + normal.x * rx * k, cy + normal.y * ry * k, cz + normal.z * rx * k);
    const dir = V(-normal.z + rnd(i + 3) - 0.5, rnd(i + 7) - 0.4, normal.x + rnd(i + 11) - 0.5).normalize();
    const side = dir.clone().cross(normal).normalize();
    leaflet(lists[h > 0.3 ? 2 : h > -0.3 ? 1 : 0], p, dir, side, size * (0.8 + rnd(i + 5) * 0.6), size * 0.34, size * 0.3);
  }
  lists.forEach((l, i) => blades(b, l, LEAF[i]));
}

export const DETAILED = {
  palm(b) {
    // tronco curvo, com as cicatrizes das folhas em anéis
    const bend = (y) => 0.035 * (y * (y - 1)) / 2;
    for (let i = 0; i < 28; i++) {
      const y = (i / 28) * 7, h = 7 / 28, r = 0.27 - y * 0.02 + (i === 0 ? 0.08 : 0);
      const g = new THREE.CylinderGeometry(r * 0.9, r * 1.1, h * 1.04, 22, 1, true);
      g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, (bend(y + h) - bend(y)) / h, 0, 0, 0)).translate(bend(y + h / 2), y + h / 2, 0);
      b.shape(g, i % 2 ? TRUNK : BARK);
    }
    const tx = bend(7), top = V(tx, 7, 0);
    ball(b, tx, 7.05, 0, 0.3, '#5a7a3a', null, 12);
    for (let i = 0; i < 6; i++) ball(b, tx + Math.cos(i * 1.05) * 0.24, 6.72 - (i % 2) * 0.16, Math.sin(i * 1.05) * 0.24, 0.14, i % 3 ? '#7c5c43' : '#6b8f3a', null, 9);
    for (let f = 0; f < 13; f++) { // palmas: nervura arqueada e folíolos
      const ang = f * 2.39996, young = f < 4, len = young ? 2.3 : 3.3 - rnd(f) * 0.5, out = V(Math.cos(ang), 0, Math.sin(ang)), side = V(-out.z, 0, out.x);
      const curve = new THREE.QuadraticBezierCurve3(top, top.clone().addScaledVector(out, len * 0.45).add(V(0, young ? 1.7 : 0.9, 0)), top.clone().addScaledVector(out, len).add(V(0, young ? 0.5 : -0.9 - rnd(f + 2) * 0.5, 0)));
      b.shape(new THREE.TubeGeometry(curve, 16, 0.03, 7), '#6b8f3a');
      const list = [];
      for (let i = 1; i < 24; i++) {
        const t = i / 24, p = curve.getPoint(t), tan = curve.getTangent(t), l = 0.85 * Math.sin(Math.PI * (t * 0.8 + 0.12));
        for (const s of [-1, 1]) leaflet(list, p, side.clone().multiplyScalar(s).addScaledVector(tan, 0.75).normalize(), tan, l, 0.055, l * 0.45);
      }
      blades(b, list, LEAF[young ? 2 : f % 2]);
    }
  },
  tree(b) {
    rbar(b, [0, 0, 0], [0.06, 1.7, 0], 0.27, 0.16, TRUNK, 12);
    for (let i = 0; i < 6; i++) rbar(b, [Math.cos(i * 1.05) * 0.45, 0, Math.sin(i * 1.05) * 0.45], [0, 0.45, 0], 0.03, 0.14, TRUNK, 6);
    const tips = [[0, 3.55, 0.1, 1.05], [1.05, 2.75, 0.35, 0.95], [-0.95, 2.85, -0.4, 1.0], [0.25, 2.6, -1.0, 0.85], [-0.4, 2.5, 0.95, 0.85]];
    tips.forEach(([x, y, z, r], i) => { rbar(b, [0.06, 1.6, 0], [x * 0.8, y - 0.3, z * 0.8], 0.13, 0.05, TRUNK, 8); crown(b, x, y, z, r, r * 0.75, i * 9, 120, 0.3); });
  },
  mangrove(b) {
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.9 + rnd(i) * 0.6; b.shape(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(Math.cos(a) * r, 0, Math.sin(a) * r), V(Math.cos(a) * r * 0.8, 1.5, Math.sin(a) * r * 0.8), V(0, 1.45, 0)), 8, 0.05, 6), TRUNK); }
    rbar(b, [0, 1.35, 0], [0.1, 2.8, 0], 0.17, 0.09, TRUNK, 9);
    [[0, 3.3, 0], [1.0, 2.9, 0.3], [-1.0, 2.95, -0.2], [0.1, 2.85, -1.0], [-0.2, 2.9, 1.0]].forEach(([x, y, z], i) => crown(b, x, y, z, 0.95, 0.55, i * 5 + 3, 80, 0.27));
  },
  bush(b) {
    crown(b, 0, 0.38, 0, 0.55, 0.42, 2, 110, 0.17);
    crown(b, 0.32, 0.25, 0.2, 0.3, 0.26, 8, 40, 0.14);
    for (let i = 0; i < 9; i++) ball(b, Math.cos(i * 2.4) * 0.45, 0.45 + rnd(i) * 0.3, Math.sin(i * 2.4) * 0.45, 0.035, i % 2 ? '#ff5c8a' : '#ffd24a', null, 6);
  },
  grass(b) {
    const lists = [[], [], []];
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996, r = 0.05 + rnd(i) * 0.24, h = 0.2 + rnd(i + 9) * 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r, l = lists[i % 3];
      const sx = -Math.sin(a) * 0.022, sz = Math.cos(a) * 0.022, mx = x * 1.25, mz = z * 1.25, tx = x * 1.9, tz = z * 1.9;
      l.push(x - sx, 0, z - sz, x + sx, 0, z + sz, mx, h * 0.7, mz, mx, h * 0.7, mz, x + sx, 0, z + sz, tx, h, tz);
    }
    lists.forEach((l, i) => blades(b, l, ['#54a060', '#87a362', '#a5bd75'][i]));
  },
  lamp(b) {
    lathe(b, 0, 0, 0, [[0.27, 0], [0.27, 0.1], [0.2, 0.16], [0.18, 0.55], [0.13, 0.68], [0.115, 0.75], [0.08, 5.9], [0.11, 5.98], [0.08, 6.06], [0.001, 6.14]], IRON, 14);
    b.shape(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 5.95, 0), V(0, 6.65, 0.35), V(0, 6.42, 1.2)), 14, 0.055, 8), IRON);
    b.shape(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 5.45, 0.07), V(0, 6.05, 0.15), V(0, 6.45, 0.6)), 10, 0.022, 6), STEEL);
    b.shape(new THREE.SphereGeometry(0.2, 14, 8, 0, 6.29, 0, 1.6).scale(1, 0.65, 1.65).translate(0, 6.33, 1.4), IRON);
    b.shape(new THREE.SphereGeometry(0.15, 12, 6, 0, 6.29, 1.57, 1.57).scale(1, 0.6, 1.6).translate(0, 6.32, 1.42), HEAD, { glow: true });
    for (const y of [0.8, 2.1]) ring(b, 0, y, 0, 0.115, 0.018, STEEL);
    b.box(0, 0.9, 0.12, 0.09, 0.26, 0.02, STEEL);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; ball(b, Math.cos(a) * 0.23, 0.11, Math.sin(a) * 0.23, 0.022, STEEL, null, 8); }
    for (const y of [3.55, 4.95]) rbar(b, [0, y, 0], [0.62, y, 0], 0.02, 0.02, STEEL, 8);
    b.box(0.35, 3.57, 0, 0.46, 1.36, 0.02, '#ff4d6d'); for (const [y, h, c] of [[3.75, 0.1, '#ffb52e'], [3.95, 0.06, '#f4f4f2'], [4.55, 0.22, '#f4f4f2']]) b.box(0.35, y, 0, 0.34, h, 0.032, c);
  },
  hydrant(b) {
    lathe(b, 0, 0, 0, [[0.001, 0], [0.24, 0], [0.24, 0.07], [0.17, 0.09], [0.155, 0.47], [0.2, 0.49], [0.2, 0.55], [0.165, 0.57], [0.15, 0.65], [0.1, 0.72], [0.05, 0.745], [0.001, 0.75]], RED, 18);
    b.cyl(0, 0.74, 0, 0.045, 0.045, 0.08, DEEPRED, 6);
    for (const [dx, dz, r] of [[1, 0, 0.075], [-1, 0, 0.075], [0, 1, 0.1]]) {
      rbar(b, [dx * 0.13, 0.33, dz * 0.13], [dx * 0.25, 0.33, dz * 0.25], r, r, DEEPRED, 12);
      rbar(b, [dx * 0.25, 0.33, dz * 0.25], [dx * 0.29, 0.33, dz * 0.29], r * 0.55, r * 0.55, IRON, 6);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t = i / 8; b.shape(new THREE.TorusGeometry(0.018, 0.005, 6, 10).rotateY(i % 2 ? 1.57 : 0).translate(s * (0.29 - t * 0.21), 0.33 - Math.sin(t * Math.PI) * 0.14, 0.02 + t * 0.19), IRON); } // correntes
    for (let i = 0; i < 8; i++) { const c = Math.cos(i * 0.785), s = Math.sin(i * 0.785); ball(b, c * 0.21, 0.08, s * 0.21, 0.018, IRON, null, 6); ball(b, c * 0.2, 0.52, s * 0.2, 0.016, IRON, null, 6); }
  },
  bench(b) {
    for (let i = 0; i < 4; i++) b.box(0, 0.44, -0.19 + i * 0.13, 1.84, 0.045, 0.105, WOOD);
    for (let i = 0; i < 3; i++) b.box(0, 0.58 + i * 0.14, -0.27 - i * 0.025, 1.84, 0.11, 0.04, WOOD);
    for (const x of [-0.78, 0, 0.78]) {
      rbar(b, [x, 0, 0.18], [x, 0.46, 0.16], 0.028, 0.028, DARK); rbar(b, [x, 0, -0.28], [x, 0.46, -0.2], 0.028, 0.028, DARK);
      rbar(b, [x, 0.42, -0.22], [x, 0.98, -0.33], 0.028, 0.024, DARK); rbar(b, [x, 0.42, -0.2], [x, 0.42, 0.22], 0.025, 0.025, DARK);
      for (const z of [-0.19, 0.2]) ball(b, x, 0.488, z, 0.014, IRON, null, 6);
    }
    b.box(0, 0.72, -0.285, 0.26, 0.07, 0.012, '#d8c27a');
    for (const x of [-0.9, 0.9]) b.shape(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x, 0.42, 0.22), V(x, 0.66, 0.24), V(x, 0.68, -0.08), V(x, 0.66, -0.27)]), 12, 0.028, 7), DARK);
  },
  dumpster(b) {
    const side = new THREE.Shape([[-0.45, 0.18], [0.45, 0.18], [0.52, 1.25], [-0.52, 1.25]].map((p) => new THREE.Vector2(...p)));
    b.shape(new THREE.ExtrudeGeometry(side, { depth: 1.74, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1 }).rotateY(Math.PI / 2).translate(-0.87, 0, 0), '#4f6f73');
    for (const x of [-0.45, 0.45]) { b.box(x, 1.29, 0, 0.86, 0.06, 1.08, DARK); for (let i = -2; i <= 2; i++) b.box(x + i * 0.16, 1.35, 0, 0.04, 0.025, 1.0, '#34353c'); b.box(x, 1.3, 0.56, 0.3, 0.035, 0.05, IRON); }
    for (const x of [-0.6, -0.2, 0.2, 0.6]) b.box(x, 0.3, 0.515, 0.06, 0.85, 0.04, '#43615f');
    for (const x of [-0.95, 0.95]) b.box(x, 0.85, 0, 0.09, 0.09, 0.8, STEEL);
    for (const x of [-0.72, 0.72]) for (const z of [-0.36, 0.36]) { rbar(b, [x - 0.04, 0.09, z], [x + 0.04, 0.09, z], 0.09, 0.09, '#17161b', 12); b.box(x, 0.12, z, 0.11, 0.08, 0.06, STEEL); }
    for (const [x, z, r] of [[1.12, 0.2, 0.24], [1.2, -0.22, 0.2], [-1.15, 0.05, 0.22]]) { const g = new THREE.IcosahedronGeometry(r, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + Math.sin(P.getX(i) * 37 + P.getY(i) * 23 + P.getZ(i) * 31) * 0.09; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.85, P.getZ(i) * k); } g.computeVertexNormals(); b.shape(g.translate(x, r * 0.75, z), '#2b2a33'); ball(b, x, r * 1.6, z, 0.05, '#2b2a33', null, 8); }
    b.box(-0.45, 0.72, 0.54, 0.34, 0.2, 0.01, '#f4f4f2'); b.box(0.5, 0.6, 0.54, 0.22, 0.3, 0.01, '#ffb52e');
  },
  umbrella(b) {
    rbar(b, [0, 0, 0], [0, 2.36, 0], 0.028, 0.028, '#f4f4f2', 8); ball(b, 0, 2.4, 0, 0.05, RED, null, 8);
    for (let i = 0; i < 10; i++) {
      const g = new THREE.SphereGeometry(1.5, 4, 4, (i / 10) * 6.2832, 0.6283, 0, 1.22).scale(1, 0.66, 1).translate(0, 1.36, 0);
      b.shape(g, i % 2 ? '#f4f4f2' : '#d9534f', { two: true });
      const a = (i / 10) * 6.2832, x = -Math.cos(a) * 1.409, z = Math.sin(a) * 1.409;
      rbar(b, [0, 2.25, 0], [x, 1.7, z], 0.012, 0.01, IRON, 4); ball(b, x, 1.69, z, 0.025, '#f4f4f2', null, 6);
    }
    // toalha listrada, travesseiro, caixa térmica e bola
    for (let i = 0; i < 9; i++) b.box(0.9, 0.02, -0.25 + i * 0.19, 0.78, 0.025, 0.19, i % 2 ? '#f4f4f2' : '#27b4c9');
    b.shape(new THREE.SphereGeometry(0.2, 12, 8).scale(1.5, 0.45, 0.8).translate(0.9, 0.11, -0.2), '#ffb52e');
    b.box(-0.6, 0, 0.55, 0.45, 0.28, 0.32, '#3fae6a'); b.box(-0.6, 0.28, 0.55, 0.47, 0.07, 0.34, '#f4f4f2');
    for (let i = 0; i < 6; i++) b.shape(new THREE.SphereGeometry(0.17, 3, 10, (i / 6) * 6.2832, 1.0472).translate(-0.3, 0.17, 1.25), ['#d9534f', '#f4f4f2', '#ffb52e'][i % 3]);
  },
};


// Presets PBR para as peças instanciadas do mundo.
export const PROP_MATERIAL_PRESETS = Object.freeze({ palm: 'foliage', tree: 'foliage', mangrove: 'foliage', bush: 'foliage', grass: 'foliage', lamp: 'brushedMetal', hydrant: 'rustedMetal', bench: 'plasticInterior', dumpster: 'rustedMetal', umbrella: 'fabric' });
