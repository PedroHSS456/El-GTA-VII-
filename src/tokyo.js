// Detalhes da Tóquio de verdade: mão inglesa, guarda-corpos, espelhos, bicicletas,
// prédios zakkyo cheios de placas, konbini, koban, mansions e o trem elevado.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { JP } from './signs.js';
import { room } from './interiors.js';

const WHITE = '#f4f4f2', LINE = '#e6e1d8', DARK = '#2b2a33', GLASS = '#45627a', WARM = '#ffcf8a', METAL = '#9aa3a8', ORANGE = '#d8794f';

export function bar(b, p, q, r, color, sides = 5) { // barra entre dois pontos quaisquer
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), g = new THREE.CylinderGeometry(r, r, d.length(), sides, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  b.shape(g, color);
}
function ring(b, x, y, z, r, t, color) { const g = new THREE.TorusGeometry(r, t, 4, 12); g.translate(x, y, z); b.shape(g, color); }
export function bicycle(b, color) { // mamachari com cestinha
  const n = b.fine();
  for (const x of [-0.55, 0.55]) ring(n, x, 0.33, 0, 0.3, 0.03, DARK);
  for (const [p, q] of [[[-0.55, 0.33], [-0.05, 0.3]], [[-0.05, 0.3], [-0.25, 0.8]], [[-0.05, 0.3], [0.4, 0.72]], [[0.55, 0.33], [0.36, 0.95]], [[-0.55, 0.33], [-0.2, 0.68]]]) bar(n, [...p, 0], [...q, 0], 0.022, color);
  n.box(-0.26, 0.8, 0, 0.24, 0.06, 0.1, DARK); n.box(0.33, 0.95, 0, 0.05, 0.05, 0.5, DARK); n.box(0.62, 0.7, 0, 0.3, 0.24, 0.32, METAL);
}
function mirror(b) { // カーブミラー laranja
  b.cyl(0, 0, 0, 0.05, 0.05, 2.7, ORANGE, 8, { solid: true });
  for (const [r, z, c] of [[0.46, 0, ORANGE], [0.38, 0.04, '#aee0f2']]) { const g = new THREE.CylinderGeometry(r, r, 0.06, 14); g.rotateX(Math.PI / 2); g.translate(0, 2.95, z); b.shape(g, c); }
}

// pintura do asfalto, mobiliário de calçada; s: eixo local x ao longo da rua
// o que se vê nas paredes de Tóquio: ar-condicionado com tubo torto, relógio de luz e gás, calhas, cartaz descolando
export function wallDetail(b, r, w, d, h, front = true) {
  const n = b.fine(), pipe = '#c8c6c0', dirty = '#9a9488';
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.19);
    for (let y = r.range(0.5, 1), k = 0; y < h - 0.8 && k < 3; y += 2.7, k++) if (r.chance(0.75)) {
      const z = r.range(-d / 3, d / 3);
      n.box(x, y, z, 0.34, 0.52, 0.78, r.chance(0.3) ? '#d7d5cf' : '#efece4'); n.box(x + s * 0.175, y + 0.07, z - 0.08, 0.012, 0.38, 0.42, DARK);
      for (let i = 0; i < 4; i++) n.box(x + s * 0.185, y + 0.1 + i * 0.09, z - 0.08, 0.008, 0.012, 0.42, pipe);
      for (const q of [-0.3, 0.3]) n.box(x, y - 0.06, z + q, 0.36, 0.06, 0.05, '#6e6a64');
      n.line(x, y + 0.3, z + 0.4, x, y - 0.35, z + 0.55, pipe, 0.028); n.line(x, y - 0.35, z + 0.55, x - s * 0.12, y - 0.4, z + 0.62, pipe, 0.028);
      n.box(s * (w / 2 + 0.006), y - r.range(0.4, 0.8), z + 0.1, 0.008, 0.45, 0.09, dirty); // marca de água que escorre
    }
    const zp = s * (d / 2 - 0.18); n.cyl(s * (w / 2 + 0.07), 0, zp, 0.045, 0.045, h, pipe, 6); for (let y = 0.5; y < h; y += 1.3) n.box(s * (w / 2 + 0.05), y, zp, 0.09, 0.05, 0.13, '#6e6a64');
    n.box(s * (w / 2 + 0.07), 1.15, zp - s * 0.55, 0.13, 0.36, 0.3, '#b9bcc2'); n.box(s * (w / 2 + 0.14), 1.27, zp - s * 0.55, 0.012, 0.13, 0.17, '#cfe4ea'); n.line(s * (w / 2 + 0.07), 1.5, zp - s * 0.55, s * (w / 2 + 0.07), 3, zp - s * 0.3, DARK, 0.012);
    n.box(s * (w / 2 + 0.09), 0.25, zp - s * 1.05, 0.17, 0.42, 0.34, '#d7d5cf'); n.cyl(s * (w / 2 + 0.09), 0, zp - s * 1.05, 0.02, 0.02, 0.25, '#e5b25d', 5);
  }
  if (front && r.chance(0.5)) { // cartaz com o canto descolado
    const x = r.pick([-1, 1]) * (w / 2 - 0.42), y = 2.82, z = d / 2 + 0.012;
    n.box(x, y, z, 0.56, 0.74, 0.008, r.pick(['#efe4cc', '#f7c6cf', '#aee0f2', '#e5b25d'])); n.box(x, y + 0.5, z + 0.008, 0.42, 0.12, 0.004, '#a82a24');
    for (let i = 0; i < 3; i++) n.box(x - 0.03, y + 0.12 + i * 0.11, z + 0.008, 0.36, 0.028, 0.004, DARK);
    n.line(x + 0.28, y + 0.74, z + 0.01, x + 0.17, y + 0.6, z + 0.07, '#d9d0c0', 0.03);
  }
}

export function streetDetail(s, g, r, kind, minor) {
  viaduct(s);
  const town = !['campo', 'bosque', 'santuario', 'parque', 'pantano', 'fora'].includes(kind);
  if (minor) { // parada antes do cruzamento, na mão inglesa
    g.box(7.5, 0.022, 2, 0.45, 0.012, 3.6, LINE);
    s.at(11.4, 1.9, 2).decal(0, 0.038, 0, 4.4, 2.6, JP.paint);
  } else { g.box(7.5, 0.022, 2.1, 0.4, 0.012, 3.4, LINE); }
  for (const x of [17, 20]) { // losango: faixa de pedestre à frente
    for (const [dx, dz, w, d] of [[-0.6, 0, 0.14, 0.5], [0.6, 0, 0.14, 0.5], [-0.3, 0.4, 0.5, 0.14], [0.3, 0.4, 0.5, 0.14], [-0.3, -0.4, 0.5, 0.14], [0.3, -0.4, 0.5, 0.14]]) g.box(x + dx, 0.022, 1.9 + dz, w, 0.01, d, LINE);
  }
  for (const [x, z] of [[r.range(12, 22), -1.8], [r.range(26, 40), 1.6]]) { g.cyl(x, 0.02, z, 0.42, 0.42, 0.008, '#6e6a64', 14); g.cyl(x, 0.028, z, 0.3, 0.3, 0.006, '#4c4742', 14); }
  if (!town) return;
  const n = s.fine(), flat = g;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) { const x = r.range(9, 39), z = side * 4.12; for (let k = 0; k < 6; k++) flat.box(x + k * 0.11, 0.021, z, 0.05, 0.006, 0.34, '#34353c'); } // bocas de lobo
    for (let i = 0; i < 5; i++) flat.box(Math.round(r.range(9, 39) / 0.6) * 0.6, 0.141, side * (4.55 + r.int(0, 3) * 0.5), 0.58, 0.004, 0.48, r.pick(['#aaa59c', '#b9b3a8', '#8a8d91'])); // lajotas trocadas
    for (let i = 0; i < 4; i++) { const x = r.range(8, 40); for (let k = 0; k < 5; k++) n.line(x + k * 0.04, 0.14, side * 6.3, x + k * 0.04 + r.range(-0.09, 0.09), 0.14 + r.range(0.07, 0.2), side * 6.3 + r.range(-0.07, 0.07), '#6f8f45', 0.012); } // mato na fresta
  }
  if (r.chance(0.35)) { const x = r.range(10, 38); for (let i = 0; i < 3; i++) { const q = i * 0.34; n.cyl(x + q, 0.14, -6.05, 0.2, 0.09, 0.34, i % 2 ? '#e8e4da' : '#cfd8dc', 8); n.box(x + q, 0.47, -6.05, 0.07, 0.07, 0.07, '#c8c6c0'); } for (let i = 0; i <= 5; i++) n.line(x - 0.2 + i * 0.22, 0.14, -5.78, x - 0.2 + i * 0.22, 0.55, -6.15, '#3f6fb4', 0.008); n.line(x - 0.2, 0.4, -5.95, x + 0.9, 0.4, -5.95, '#3f6fb4', 0.008); } // lixo sob a rede
  if (r.chance(0.3)) { const c = s.at(r.range(10, 38), -4.3).fine(); c.box(0, 0.14, 0, 0.38, 0.04, 0.38, DARK); c.cyl(0, 0.18, 0, 0.14, 0.035, 0.55, '#f06a3a', 10); c.cyl(0, 0.38, 0, 0.1, 0.078, 0.1, '#f4f4f2', 10); }
  if (['nihon', 'suburbio', 'latino', 'mansoes'].includes(kind)) g.box(24, 0.021, -3.95, 34, 0.008, 0.62, '#3f8a55'); // faixa verde escolar
  for (const z of [-5.55, 5.55]) g.box(24, 0.142, z, 33, 0.006, 0.3, '#e5b25d'); // piso tátil
  if (['centro', 'shibuya', 'orla', 'porto', 'kabukicho'].includes(kind)) for (const z of [-4.25, 4.25]) for (const [a, b] of [[9, 21], [27, 39]]) {
    for (let x = a; x <= b; x += 2) s.box(x, 0.14, z, 0.08, 0.74, 0.08, WHITE);
    s.box((a + b) / 2, 0.8, z, b - a, 0.07, 0.07, WHITE); s.fine().box((a + b) / 2, 0.48, z, b - a, 0.05, 0.05, WHITE);
  }
  if (minor) mirror(s.at(6.8, -5.9));
  if (r.chance(0.5)) { const x = r.range(12, 36); for (let i = 0; i < 3; i++) bicycle(s.at(x + i * 0.62, 6.05, 1), r.pick(['#4a7a96', '#c4332b', '#dfe2e4', '#2b2a33'])); }
  if (r.chance(0.4)) { const c = s.at(r.range(10, 40), -5.9); c.fine().box(0, 0.14, 0, 0.55, 0.85, 0.06, DARK); c.fine().box(0, 0.3, 0.04, 0.45, 0.6, 0.02, WARM, { glow: true }); }
}

// trem elevado sobre a rua z = 96, como a linha Yamanote
export const RAIL_Z = 96;
function viaduct(s) {
  const [ax, az] = s.map(0, 0), [bx, bz] = s.map(48, 0);
  if (Math.abs(az - RAIL_Z) > 0.1 || Math.abs(bz - az) > 0.1) return;
  for (const x of [12, 36]) {
    for (const z of [-6.7, 6.7]) s.box(x, 0, z, 0.7, 8, 0.55, '#98948c', { solid: true });
    s.box(x, 7.4, 0, 0.9, 0.7, 14, '#98948c', { bottom: true });
  }
  s.box(24, 8.1, 0, 48, 0.7, 8.4, '#8a8d91', { bottom: true });
  for (const z of [-4.2, 4.2]) s.box(24, 8.8, z, 48, 0.9, 0.2, '#b4aea4', { bottom: true });
  for (const z of [-2.6, -1.2, 1.2, 2.6]) s.fine().box(24, 8.8, z, 48, 0.14, 0.09, '#6e6a64');
  for (let x = 2; x < 48; x += 4) s.fine().box(x, 7.95, 0, 0.3, 0.2, 8.4, '#6e6a64', { bottom: true });
}
export function makeTrain(solidMat, glowMat) {
  const b = new Builder(), group = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const c = b.at(i * 10.3, 0);
    c.box(0, 0.35, 0, 10, 2.7, 2.7, '#dfe2e4', { bottom: true }); c.box(0, 3.05, 0, 9.6, 0.25, 2.3, METAL);
    for (const z of [-1.36, 1.36]) {
      c.box(0, 0.75, z, 10.02, 0.42, 0.02, '#7aa857'); c.box(0, 2.72, z, 10.02, 0.16, 0.02, '#7aa857');
      for (let x = -3.6; x <= 3.7; x += 2.4) { c.box(x, 1.55, z, 1.3, 0.95, 0.04, WARM, { glow: true }); c.box(x + 1.2, 0.45, z, 0.7, 2.1, 0.03, METAL); }
    }
    for (const x of [-3.4, 3.4]) c.box(x, 0, 0, 1.8, 0.4, 2, DARK);
  }
  for (const [buf, mat] of [[b.solid, solidMat], [b.glow, glowMat]]) { const m = buf.mesh(mat); if (m) group.add(m); }
  group.position.set(0, 8.85, RAIL_Z - 1.9);
  return group;
}

// ---------- prédios (frente em +z) ----------
const TILE = ['#efece4', '#d7d5cf', '#c9b79c', '#8d7b6c', '#b7c4c2', '#e8dcc4', '#a86b50', '#5c6b73'];
// zakkyo: um comércio por andar, placas empilhadas, telhado cheio de coisas
export function zakkyo(b, r, w, d, floors) {
  wallDetail(b, r, w, d, floors * 3, false);
  const color = r.pick(TILE), fh = 3, h = 3.3 + (floors - 1) * fh, z = d / 2;
  b.box(0, 3.2, 0, w, h - 3.2, d, color, { bottom: true }); b.collide(0, 3.2, 0, w, h - 3.2, d);
  room(b, r, { w, d, H: 3.2, color, kind: r.pick(['ramen', 'ramen', 'izakaya', 'bar', 'cafe', 'books', 'clothes', 'pharmacy', 'arcade', 'office']) });
  const n = b.fine();
  b.box(0, 2.6, z + 0.4, w - 0.1, 0.12, 0.8, r.pick(['#c4332b', '#23355c', '#3f6b55', DARK]), { bottom: true });
  b.plate(-0.5, 2.75, z + 0.05, w - 2.2, 0.55, JP.shop(r.int(0, 7)));
  for (let f = 1; f < floors; f++) {
    const y = 3.3 + (f - 1) * fh, lit = r.chance(0.45);
    b.box(-0.55, y + 0.85, z + 0.03, w - 1.7, 1.55, 0.05, lit ? WARM : GLASS, lit ? { glow: true } : {});
    b.box(0, y, z + 0.08, w + 0.05, 0.16, 0.16, '#98948c', { bottom: true });
    for (const x of [-w / 2 - 0.02, w / 2 + 0.02]) b.box(x, y + 0.9, -0.8, 0.04, 1.2, d - 3.4, GLASS);
    b.box(0, y + 0.9, -z - 0.02, w - 1.4, 1.2, 0.04, GLASS);
    for (let x = -w / 2 + 0.5; x < w / 2 - 1.3; x += 1.1) n.box(x, y + 0.85, z + 0.08, 0.06, 1.55, 0.04, METAL);
    if (r.chance(0.5)) b.plate(-0.55, y + 0.22, z + 0.1, Math.min(4.6, w - 2), 0.55, JP.shop(r.int(0, 7)));
    n.box(w / 2 + 0.18, y + 0.4, r.range(-d / 3, d / 3), 0.34, 0.6, 0.85, '#c8c6c0', { bottom: true });
  }
  b.box(w / 2 - 0.45, 3.2, z + 0.5, 0.16, h - 3.4, 0.9, DARK, { bottom: true });
  for (let y = 3.3; y + 2.6 <= h; y += 2.75) { const id = r.int(0, 7); b.at(w / 2 - 0.36, z + 0.5, 1).plate(0, y, 0, 0.82, 2.65, JP.vertical(id)); b.at(w / 2 - 0.54, z + 0.5, 3).plate(0, y, 0, 0.82, 2.65, JP.vertical(id)); }
  for (let y = 3; y < h; y += fh) { bar(n, [-w / 2 - 0.45, y - 3, -d / 4], [-w / 2 - 0.45, y, d / 4], 0.04, DARK); n.box(-w / 2 - 0.45, y, d / 4 + 0.4, 0.9, 0.07, 1, DARK, { bottom: true }); n.box(-w / 2 - 0.85, y, d / 4 + 0.4, 0.04, 1, 1, DARK); }
  n.box(w / 2 + 0.07, 0, -d / 2 + 0.5, 0.11, h, 0.11, METAL);
  b.box(0, h, 0, w + 0.15, 0.4, d + 0.15, '#8a8d91');
  b.box(-w / 4, h + 0.4, -d / 4, 1.6, 0.9, 1.2, '#c8c6c0'); b.cyl(w / 4, h + 0.4, -d / 4, 0.8, 0.8, 1.3, METAL, 10);
  if (r.chance(0.45)) { for (const x of [-w / 3, w / 3]) b.box(x, h + 0.4, z - 0.5, 0.12, 1, 0.12, DARK); b.box(0, h + 1.4, z - 0.5, w - 0.8, 1.7, 0.16, DARK, { bottom: true }); b.plate(0, h + 1.5, z - 0.4, w - 1, 1.5, JP.shop(r.int(0, 7))); }
}
// loja de conveniência 24h (marca inventada)
export function konbini(b, r, w, d) {
  b.box(0, 2.75, 0, w, 0.85, d, WHITE, { bottom: true }); b.collide(0, 2.75, 0, w, 0.85, d);
  room(b, r, { w, d, H: 2.75, color: WHITE, kind: 'konbini' });
  const z = d / 2, n = b.fine();
  ['#3f8f6b', '#f4f4f2', '#ff6a4a'].forEach((c, i) => b.box(0, 2.75 + i * 0.14, z + 0.09, w + 0.02, 0.14, 0.14, c, { glow: true, bottom: true }));
  b.plate(0, 3.2, z + 0.12, 4.4, 0.75, JP.konbini);
  for (let i = 0; i < 3; i++) { n.box(w / 2 - 0.5 - i * 0.5, 0, z + 0.45, 0.42, 0.9, 0.42, ['#4a7a96', '#3f8f6b', '#c8c6c0'][i]); n.box(w / 2 - 0.5 - i * 0.5, 0.65, z + 0.67, 0.22, 0.12, 0.02, DARK); }
  for (let i = 0; i < 2; i++) bicycle(b.at(-w / 2 + 0.8 + i * 0.65, z + 0.9, 1), '#dfe2e4');
}
// posto policial de esquina
export function koban(b) {
  b.box(0, 2.6, 0, 4.2, 0.8, 3.6, '#d7d5cf', { bottom: true }); b.box(0, 3.4, 0.2, 4.8, 0.3, 4.4, '#44484f', { bottom: true });
  room(b, { int: (a) => a, chance: () => false, pick: (l) => l[0], range: (a) => a }, { w: 4.2, d: 3.6, H: 2.6, color: '#d7d5cf', kind: 'police' });
  b.plate(0, 2.65, 1.84, 2.4, 0.6, JP.koban); b.cyl(0, 3.7, 1.6, 0.18, 0.18, 0.3, '#ff3b30', 10, { glow: true });
}
// mansion: apartamentos com sacada corrida, ar-condicionado e varal
export function mansion(b, r, w, d, floors) {
  wallDetail(b, r, w, d, floors * 2.9, false);
  const color = r.pick(['#efece4', '#d8b4a0', '#c9b79c', '#b7c4c2', '#a86b50', '#e6e1d8']), h = floors * 2.9, z = d / 2;
  b.box(0, 2.9, 0, w, h - 2.9, d, color, { bottom: true }); b.collide(0, 2.9, 0, w, h - 2.5, d);
  room(b, r, { w, d, H: 2.9, color, kind: 'lobby', dx: 0 });
  const n = b.fine();
  for (let f = 1; f < floors; f++) {
    const y = f * 2.9;
    for (const x of [-w / 4, w / 4]) { const lit = r.chance(0.3); b.box(x, y + 0.2, z + 0.02, w / 2 - 1.1, 2.1, 0.04, lit ? WARM : GLASS, lit ? { glow: true } : {}); n.box(x, y + 0.2, z + 0.05, 0.06, 2.1, 0.03, METAL); }
    b.box(0, y, z + 0.55, w, 0.14, 1.1, '#b4aea4', { bottom: true }); b.box(0, y + 0.14, z + 1.06, w, 0.9, 0.09, color);
    n.box(0, y + 1.08, z + 1.06, w, 0.05, 0.11, METAL); n.box(0, y + 0.14, z + 0.55, 0.08, 2.7, 1.05, '#dfe2e4');
    for (const x of [-w / 2 + 0.7, w / 2 - 0.7]) n.box(x, y + 0.14, z + 0.45, 0.75, 0.55, 0.32, '#c8c6c0');
    if (r.chance(0.5)) for (let i = 0; i < 4; i++) n.box(-w / 4 - 0.6 + i * 0.42, y + 1.5 - (i % 2) * 0.1, z + 0.85, 0.34, 0.5, 0.03, r.pick([WHITE, '#aee0f2', '#f7c6cf', '#4a7a96']));
  }
  b.box(0, h, 0, w + 0.2, 0.4, d + 0.2, '#8a8d91'); b.cyl(w / 4, h + 0.4, 0, 0.9, 0.9, 1.2, METAL, 10);
}
// estacionamento por moeda
export function parking(a, r) {
  for (let x = 12; x <= 38; x += 3.2) a.box(x, 0.012, 14, 0.1, 0.008, 5, LINE);
  for (let x = 13.6; x < 37; x += 3.2) if (r.chance(0.65)) a.item('sedan', x, 14, 1, r.pick([WHITE, '#2f3440', '#b9bcc2', '#c4332b']), 0);
  a.box(10.5, 0, 10, 0.14, 4.2, 0.14, DARK, { solid: true }); a.box(10.5, 3.6, 10, 1.7, 1, 0.18, DARK, { bottom: true }); a.plate(10.5, 3.68, 10.11, 1.55, 0.85, JP.park);
  a.box(11.8, 0, 10, 0.6, 1.4, 0.45, '#e5b25d', { solid: true }); a.fine().box(11.8, 0.9, 10.24, 0.4, 0.3, 0.02, '#aee0f2', { glow: true });
}
