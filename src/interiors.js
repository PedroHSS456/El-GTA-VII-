// Térreos ocos: fachada própria, sala com luz quente e sombra assada, móveis com forma,
// arte desenhada (shopart.js), atendente e horário.
import * as THREE from 'three';
import { Buffer } from './builder.js';
import { rng } from './rng.js';
import { JP } from './signs.js';
import { ART } from './shopart.js';

const DARK = '#2b2a33', METAL = '#9aa3a8', WHITE = '#f4f4f2', SKIN = '#e3b08c', WOOD = '#8a5a3a', WOOD2 = '#b07d4f', PAPER = '#efe4cc';
const GOODS = ['#c4332b', '#e5a92d', '#2f8f5b', '#2f6f9f', '#e86aa6', '#f4f1e8', '#f06a3a'];
export const HOURS = { konbini: 'all', police: 'all', lobby: 'all', office: 'day', cafe: 'day', books: 'day', clothes: 'day', pharmacy: 'day', arcade: 'day', homeopen: 'all', ramen: 'night', izakaya: 'night', bar: 'night', home: 'home' };
export const isOpen = (sched, h) => sched === 'all' || (sched === 'day' ? h >= 8 && h < 20 : sched === 'night' ? h >= 17 || h < 5 : h >= 17 && h < 23);

// wall: parede; low: lambril; floor: dois tons; deck: piso em tábuas ou ladrilho; frame: esquadria; light: cor da luz
const S = {
  konbini: { wall: '#f4f4f2', low: '#cfd8dc', floor: ['#e8ecee', '#cfd6da'], frame: '#c8d0d4', light: [1.02, 1.04, 1.06], amb: 0.78 },
  lobby: { wall: '#e8dcc4', low: '#6e4b37', floor: ['#b9b0a2', '#8d8478'], frame: '#4c3a30', light: [1.12, 1, 0.84] },
  office: { wall: '#e2e0da', low: '#5c6b73', floor: ['#6c7880', '#616d75'], frame: '#44484f', light: [1.04, 1.02, 0.98] },
  cafe: { wall: '#e3cfae', low: '#7a4b32', floor: ['#8a5a3a', '#754a30'], deck: true, frame: '#2f5a48', light: [1.18, 0.98, 0.72] },
  books: { wall: '#d9c3a0', low: '#6e4b37', floor: ['#8a6a4c', '#7a5a40'], deck: true, frame: '#5a3e2e', light: [1.16, 1, 0.76] },
  clothes: { wall: '#f1e9e2', low: '#d8c3b4', floor: ['#c8a47e', '#b8946e'], deck: true, frame: '#2b2a33', light: [1.1, 1.01, 0.92] },
  pharmacy: { wall: '#eef6f0', low: '#8fc7a0', floor: ['#e6ebe8', '#d2dad6'], frame: '#2f8f5b', light: [1, 1.05, 1.02], amb: 0.74 },
  arcade: { wall: '#2e2450', low: '#1c1830', floor: ['#3a3058', '#241e3a'], frame: '#ff4fa3', light: [0.9, 0.86, 1.2], amb: 0.62 },
  ramen: { wall: '#a9744a', low: '#5a3522', floor: ['#4c3a30', '#3f302a'], frame: '#4a2c1c', light: [1.22, 0.96, 0.66] },
  izakaya: { wall: '#8a5c3c', low: '#3f271a', floor: ['#5a3e2e', '#4a3428'], deck: true, frame: '#3a2416', light: [1.24, 0.92, 0.6] },
  bar: { wall: '#3c2242', low: '#1d1526', floor: ['#2a2230', '#1f1a26'], frame: '#1d1526', light: [1.05, 0.72, 1.06], amb: 0.52 },
  police: { wall: '#e2e0da', low: '#7d8a80', floor: ['#8a9096', '#7d838a'], frame: '#44484f', light: [1.04, 1.02, 0.98] },
  home: { wall: '#e8dcc4', low: '#b7996f', floor: ['#b9a66e', '#a9975f'], frame: '#5a3e2e', light: [1.2, 0.98, 0.72] },
};

function layer(b, key) {
  const l = (b.layers[key] ||= { solid: new Buffer(), sign: new Buffer() }), c = Object.create(b);
  c.solid = l.solid; c.sign = l.sign; return c;
}
// ---------- formas ----------
const ball = (b, x, y, z, r, color, sx = 1, sy = 1, sz = 1, glow) => { const g = new THREE.IcosahedronGeometry(r, r > 0.11 && sy > 0.7 ? 1 : 0); g.scale(sx, sy, sz); g.translate(x, y, z); b.shape(g, color, { glow }); };
const tube = (b, x, y, z, r0, r1, h, color, n = 10, rz = 0, rx = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, Math.max(4, Math.min(n, Math.ceil(Math.max(r0, r1) * 25) + 4)), 1, Math.max(r0, r1) < 0.045); if (!rz && !rx && g.groups.length > 2) g.setIndex(Array.from(g.index.array.slice(0, g.groups[2].start))); g.translate(0, h / 2, 0); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z); b.shape(g, color); };
const bottle = (b, x, y, z, color, s = 1) => { tube(b, x, y, z, 0.045 * s, 0.045 * s, 0.17 * s, color, 5); tube(b, x, y + 0.17 * s, z, 0.045 * s, 0.014 * s, 0.11 * s, color, 5); };
const bowl = (b, x, y, z) => { tube(b, x, y, z, 0.07, 0.15, 0.1, '#c4332b', 12); tube(b, x, y + 0.092, z, 0.135, 0.135, 0.012, '#d98a2b', 12); ball(b, x - 0.04, y + 0.11, z, 0.04, '#fdfbf2', 1, 0.5); ball(b, x - 0.04, y + 0.128, z, 0.017, '#f2a21d'); b.box(x + 0.05, y + 0.1, z - 0.03, 0.05, 0.08, 0.008, '#1d3b30'); b.box(x, y + 0.13, z + 0.11, 0.3, 0.012, 0.016, WOOD2); };
function stool(b, x, z, seat = '#c4332b') { tube(b, x, 0, z, 0.17, 0.15, 0.03, METAL, 12); tube(b, x, 0.03, z, 0.035, 0.035, 0.52, METAL, 8); tube(b, x, 0.2, z, 0.13, 0.13, 0.025, METAL, 12); tube(b, x, 0.55, z, 0.18, 0.2, 0.06, seat, 14); ball(b, x, 0.61, z, 0.18, seat, 1, 0.22, 1); }
function chair(b, x, z, s, color) { b.box(x, 0.44, z, 0.42, 0.06, 0.42, color); for (const i of [-0.17, 0.17]) for (const j of [-0.17, 0.17]) tube(b, x + i, 0, z + j, 0.018, 0.024, 0.45, DARK, 6); for (const j of [-0.16, 0.16]) tube(b, x + s * 0.2, 0.46, z + j, 0.02, 0.02, 0.44, DARK, 6); b.box(x + s * 0.2, 0.7, z, 0.04, 0.2, 0.42, color); }
function plant(b, x, z, s = 1) { tube(b, x, 0, z, 0.15 * s, 0.22 * s, 0.36 * s, '#a86b50', 12); tube(b, x, 0.35 * s, z, 0.23 * s, 0.23 * s, 0.04 * s, '#8a5540', 12); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.05 + (i % 4) * 0.055; ball(b, x + Math.cos(a) * q * s * 1.3, (0.52 + (i % 5) * 0.11) * s, z + Math.sin(a) * q * s * 1.3, 0.12 * s, i % 2 ? '#3f8f4f' : '#2f7a46', 1, 0.62, 1); } }
function pendant(b, x, y, z, H, shade) { tube(b, x, y, z, 0.006, 0.006, H - y, DARK, 4); tube(b, x, y - 0.14, z, 0.2, 0.05, 0.15, shade, 14); ball(b, x, y - 0.14, z, 0.07, '#fff3c4'); }
function paperLamp(b, x, y, z, color = '#ff6a3a') { ball(b, x, y, z, 0.17, color, 1, 1.25, 1); for (const k of [-0.12, -0.04, 0.04, 0.12]) tube(b, x, y + k, z, 0.168 - Math.abs(k) * 0.35, 0.168 - Math.abs(k) * 0.35, 0.008, '#ffd98a', 12); for (const k of [-0.23, 0.2]) tube(b, x, y + k, z, 0.08, 0.08, 0.035, DARK, 10); }
function person(b, x, z, shirt, o = {}) {
  const pants = o.pants || '#3a3f55', y = o.down ? -0.5 : o.y || 0, skin = o.skin || SKIN, hair = o.hair || DARK;
  for (const s of [-0.1, 0.1]) { tube(b, x + s, y + 0.07, z, 0.065, 0.085, 0.76, pants, 9); ball(b, x + s, y + 0.06, z + 0.04, 0.085, '#1c1a20', 1, 0.7, 1.5); }
  tube(b, x, y + 0.8, z, 0.17, 0.2, 0.3, shirt, 12); tube(b, x, y + 1.1, z, 0.2, 0.24, 0.24, shirt, 12); ball(b, x, y + 1.34, z, 0.24, shirt, 1, 0.45, 0.75);
  if (o.down) for (const s of [-1, 1]) { tube(b, x + s * 0.24, y + 1.3, z, 0.055, 0.045, 0.34, shirt, 8, s * -0.55); tube(b, x + s * 0.42, y + 1.58, z, 0.04, 0.035, 0.3, skin, 8); ball(b, x + s * 0.42, y + 1.9, z, 0.05, skin); }
  else for (const s of [-1, 1]) { tube(b, x + s * 0.24, y + 1.36, z, 0.065, 0.05, 0.3, shirt, 8, s * -2.9); tube(b, x + s * 0.31, y + 1.07, z, 0.045, 0.035, 0.28, skin, 8, 0, 1.9); ball(b, x + s * 0.31, y + 0.98, z + 0.26, 0.045, skin); }
  tube(b, x, y + 1.38, z, 0.06, 0.055, 0.12, skin, 8); ball(b, x, y + 1.62, z, 0.145, skin, 0.95, 1.08, 0.95);
  ball(b, x, y + 1.69, z - 0.025, 0.155, hair, 1.02, 0.82, 1.02); ball(b, x, y + 1.6, z - 0.08, 0.11, hair);
  for (const s of [-0.05, 0.05]) { b.box(x + s, y + 1.615, z + 0.134, 0.028, 0.028, 0.012, DARK); b.box(x + s, y + 1.66, z + 0.132, 0.05, 0.01, 0.012, hair); ball(b, x + s * 3, y + 1.61, z, 0.028, skin); }
  b.box(x, y + 1.545, z + 0.134, 0.05, 0.012, 0.01, '#a8605a');
  if (o.apron) { b.box(x, y + 0.55, z + 0.19, 0.34, 0.62, 0.015, o.apron); b.box(x, y + 1.17, z + 0.225, 0.22, 0.2, 0.012, o.apron); }
  if (o.band) tube(b, x, y + 1.7, z, 0.152, 0.148, 0.045, o.band, 14);
  if (o.cap) { ball(b, x, y + 1.74, z, 0.15, o.cap, 1.05, 0.55, 1.05); b.box(x, y + 1.72, z + 0.15, 0.18, 0.025, 0.12, o.cap); }
}
// painel subdividido: dá piso com tábuas/ladrilho e permite a luz variar pela parede
function grid(b, nu, nv, at, color) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) b.solid.quad(at(i / nu, j / nv), at((i + 1) / nu, j / nv), at((i + 1) / nu, (j + 1) / nv), at(i / nu, (j + 1) / nv), color(i, j)); }
function shell(n, st, w, H, z0, z1, r) {
  const x0 = -w / 2 + 0.18, x1 = w / 2 - 0.18, W = x1 - x0, D = z1 - z0, nu = Math.ceil(W / (st.deck ? 0.3 : 0.75)), nv = Math.ceil(D / (st.deck ? 1.3 : 0.75));
  grid(n, nu, nv, (u, v) => n.p(x0 + u * W, 0.022, z1 - v * D), (i, j) => (st.deck ? st.floor[(i + ((j + (i % 3)) >> 1)) & 1] : st.floor[(i + j) & 1]));
  const walls = [[(u, v) => n.p(x0 + u * W, v * H, z0 + 0.04), W], [(u, v) => n.p(x0 + 0.02, v * H, z1 - 0.2 - u * (D - 0.24)), D], [(u, v) => n.p(x1 - 0.02, v * H, z0 + u * (D - 0.2)), D]];
  for (const [at, len] of walls) {
    const cols = Math.ceil(len / 0.8);
    grid(n, cols, 2, (u, v) => at(u, v * (0.95 / H)), (i) => (i % 2 ? st.low : st.wall === st.low ? st.wall : st.low));
    grid(n, Math.ceil(len / 1.5), 3, (u, v) => at(u, 0.95 / H + v * (1 - 0.95 / H)), () => st.wall);
    for (let i = 0; i < cols; i++) { const p = at((i + 0.5) / cols, 0.95 / H); n.solid.quad(at(i / cols, 0.93 / H), at((i + 1) / cols, 0.93 / H), at((i + 1) / cols, 1.0 / H), at(i / cols, 1.0 / H), WOOD2); void p; }
  }
  grid(n, Math.ceil(W / 1.6), Math.ceil(D / 1.6), (u, v) => n.p(x0 + u * W, H - 0.03, z0 + 0.1 + v * (D - 0.3)), () => '#efece4');
}
// ---------- cada tipo de loja ----------
function furnish(n, base, r, kind, w, H, zb, z1, dx, st) {
  const L = -w / 2 + 0.22, E = w / 2 - 0.22, free = dx - 0.95 - L, wide = E - L;
  const art = (x, y, z, aw, ah, name) => n.art.plate(x, y, z, aw, ah, ART[name]);
  const sideArt = (side, z, y, aw, ah, name) => n.art.at(side * (w / 2 - 0.23), z, side < 0 ? 1 : 3).plate(0, y, 0, aw, ah, ART[name]);
  const solid = (x, z, cw, cd, h = 1.05) => base.collide(x, 0, z, cw, h, cd);
  const counter = (x, z, len, front = WOOD, top = WOOD2) => { // balcão ripado com rodapé
    n.box(x, 0.08, z, len, 0.92, 0.5, front); n.box(x, 0, z - 0.04, len - 0.06, 0.08, 0.42, DARK); n.box(x, 1, z + 0.04, len + 0.1, 0.06, 0.68, top);
    for (let s = -len / 2 + 0.08; s < len / 2; s += 0.14) n.box(x + s, 0.1, z + 0.265, 0.07, 0.86, 0.025, top);
    solid(x, z, len, 0.6);
  };
  const register = (x, z) => { n.box(x, 1.06, z, 0.34, 0.09, 0.28, DARK); n.box(x, 1.15, z - 0.05, 0.28, 0.18, 0.04, '#44484f'); n.box(x, 1.17, z - 0.028, 0.23, 0.13, 0.006, '#9fe8c0'); for (let i = 0; i < 9; i++) n.box(x - 0.08 + (i % 3) * 0.08, 1.15, z + 0.04 + ((i / 3) | 0) * 0.04, 0.05, 0.012, 0.025, PAPER); };
  const cw = Math.max(1.2, Math.min(3, free)), cx = L + cw / 2;

  if (kind === 'konbini') {
    art((L + E) / 2 - 0.5, 0.05, zb + 0.1, Math.min(4.6, wide - 1.1), 2.15, 'fridge'); n.box((L + E) / 2 - 0.5, 2.2, zb + 0.14, Math.min(4.7, wide - 1), 0.16, 0.16, '#2f8f5b');
    if (free > 1.3) for (const z of [zb + 1.6, zb + 2.95]) { // gôndolas cheias dos dois lados
      const len = free - 0.25, x = L + len / 2;
      n.box(x, 0, z, len, 0.12, 0.5, '#5c6b73'); n.box(x, 0.12, z, len, 1.25, 0.05, METAL); for (const y of [0.45, 0.83, 1.21]) n.box(x, y, z, len, 0.025, 0.5, WHITE);
      for (const f of [-1, 1]) art(x, 0.13, z + f * 0.245, len, 1.2, 'snacks');
      for (let s = -len / 2 + 0.1; s < len / 2; s += 0.19) { bottle(n, x + s, 1.24, z, r.pick(GOODS), 0.9); }
      for (const s of [-len / 2, len / 2]) n.box(x + s, 0, z, 0.05, 1.4, 0.54, '#2f8f5b');
      solid(x, z, len, 0.55, 1.4);
    }
    const rx = E - 0.55; counter(rx, zb + 1.45, 0.95, '#dfe2e4', WHITE); register(rx - 0.15, zb + 1.45);
    n.box(rx + 0.28, 1.06, zb + 1.5, 0.3, 0.42, 0.3, '#c8d0d4'); for (let k = 0; k < 3; k++) n.box(rx + 0.28, 1.12 + k * 0.12, zb + 1.66, 0.24, 0.08, 0.01, '#e5a92d'); // estufa de salgados
    sideArt(1, zb + 3.2, 0.25, 1.7, 0.75, 'mags'); sideArt(1, zb + 3.2, 1.05, 1.7, 0.75, 'mags'); art(rx, 1.75, zb + 0.1, 0.9, 0.55, 'tv');
    return [rx, zb + 0.82, { shirt: '#2f8f5b', apron: '#f4f4f2', cap: '#2f8f5b' }];
  }
  if (kind === 'ramen' || kind === 'izakaya') {
    const len = Math.max(1.4, wide - 1.9), x = L + len / 2, z = zb + 1.55;
    counter(x, z, len);
    art(x, 1.72, zb + 0.08, Math.min(3.4, len), Math.min(3.4, len) * 0.5 > 0.85 ? 0.85 : Math.min(3.4, len) * 0.5, 'menu');
    for (let s = -len / 2 + 0.35; s < len / 2 - 0.1; s += 0.72) { stool(n, x + s, z + 0.72); if (kind === 'ramen') bowl(n, x + s, 1.06, z + 0.17); else { tube(n, x + s - 0.08, 1.06, z + 0.2, 0.05, 0.06, 0.16, '#e5a92d', 10); tube(n, x + s - 0.08, 1.22, z + 0.2, 0.062, 0.062, 0.03, WHITE, 10); n.box(x + s + 0.13, 1.06, z + 0.17, 0.2, 0.02, 0.14, DARK); for (let k = 0; k < 3; k++) { n.box(x + s + 0.13, 1.09, z + 0.13 + k * 0.04, 0.22, 0.008, 0.008, PAPER); ball(n, x + s + 0.1, 1.095, z + 0.13 + k * 0.04, 0.022, '#a5563c'); ball(n, x + s + 0.16, 1.095, z + 0.13 + k * 0.04, 0.02, '#8a3f2a'); } } tube(n, x + s + 0.28, 1.06, z - 0.08, 0.03, 0.03, 0.11, '#4c3a30', 8); }
    // cozinha: bancada de inox, panelões com vapor, coifa e pilhas de tigelas
    n.box(x, 0, zb + 0.3, len, 0.85, 0.4, '#c8d0d4');
    for (const s of [-len / 2 + 0.35, -len / 2 + 0.95]) { tube(n, x + s, 0.85, zb + 0.32, 0.2, 0.22, 0.36, METAL, 16); tube(n, x + s, 1.21, zb + 0.32, 0.23, 0.23, 0.03, '#c8d0d4', 16); ball(n, x + s, 1.26, zb + 0.32, 0.03, DARK); for (let k = 0; k < 3; k++) ball(n, x + s + (k - 1) * 0.07, 1.36 + k * 0.1, zb + 0.34, 0.06 - k * 0.01, '#dfe4e8'); }
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) tube(n, x + len / 2 - 0.25 - i * 0.34, 0.85 + k * 0.05, zb + 0.32, 0.07, 0.14, 0.055, k % 2 ? '#c4332b' : WHITE, 10);
    tube(n, x - len / 2 + 0.65, H - 0.5, zb + 0.35, 0.5, 0.3, 0.28, METAL, 4);
    for (let s = L + 0.5; s < L + len; s += 1.15) pendant(n, s, 2.2, z + 0.2, H, kind === 'ramen' ? '#c4332b' : '#3f2a1c');
    sideArt(-1, zb + 3.3, 0.95, 0.85, 1.25, kind === 'ramen' ? 'ramen' : 'fuji'); sideArt(1, zb + 2.6, 1.0, 0.8, 1.2, 'sakura'); sideArt(-1, zb + 4.4, 1.3, 0.4, 1.15, 'scroll');
    if (kind === 'izakaya') for (let s = 0; s < 3; s++) { tube(n, E - 0.32, s * 0.44, zb + 0.4, 0.22, 0.22, 0.42, PAPER, 16); for (const y of [0.06, 0.34]) tube(n, E - 0.32, s * 0.44 + y, zb + 0.4, 0.228, 0.228, 0.035, '#8a5a3a', 16); n.box(E - 0.32, s * 0.44 + 0.12, zb + 0.625, 0.2, 0.2, 0.008, '#c4332b'); }
    else { n.box(E - 0.45, 0, zb + 0.35, 0.6, 1.5, 0.45, '#c4332b'); art(E - 0.45, 0.85, zb + 0.6, 0.5, 0.55, 'ramen'); for (let k = 0; k < 8; k++) n.box(E - 0.62 + (k % 4) * 0.11, 0.5 + ((k / 4) | 0) * 0.14, zb + 0.585, 0.08, 0.08, 0.02, k % 3 ? PAPER : '#e5a92d'); solid(E - 0.45, zb + 0.35, 0.6, 0.45, 1.5); } // máquina de tíquetes
    return [x + 0.2, zb + 0.85, { shirt: kind === 'ramen' ? '#f4f4f2' : '#23355c', apron: DARK, band: kind === 'ramen' ? '#c4332b' : '#f4f4f2' }];
  }
  if (kind === 'bar') {
    const len = Math.max(1.4, wide - 1.9), x = L + len / 2, z = zb + 1.45;
    counter(x, z, len, '#2a1a2e', '#4a2c1c');
    art(x, 1.15, zb + 0.08, len, 1.1, 'bottles'); n.box(x, 2.3, zb + 0.1, len, 0.05, 0.05, '#ff4fa3'); n.box(x, 1.1, zb + 0.14, len, 0.04, 0.16, '#4a2c1c'); n.box(x, 0.1, z + 0.31, len, 0.04, 0.02, '#3fe0ff');
    for (let s = -len / 2 + 0.3; s < len / 2; s += 0.62) { stool(n, x + s, z + 0.7, '#5b2a6e'); tube(n, x + s, 1.06, z + 0.18, 0.04, 0.008, 0.01, '#cfe4ea', 10); tube(n, x + s, 1.07, z + 0.18, 0.008, 0.008, 0.09, '#cfe4ea', 6); tube(n, x + s, 1.16, z + 0.18, 0.012, 0.075, 0.08, r.pick(['#ff8ad8', '#62ffb0', '#ffb24a']), 12); }
    for (let k = 0; k < 7; k++) bottle(n, x - len / 2 + 0.2 + k * 0.14, 1.06, z - 0.12, r.pick(['#5a8f4a', '#b8762a', '#3d5a8c', '#7a3b2e']), 1.2);
    for (let s = L + 0.6; s < L + len; s += 1.2) pendant(n, s, 2.15, z + 0.1, H, '#1d1526');
    sideArt(1, zb + 2.8, 1.05, 0.8, 1.2, 'sakura'); sideArt(-1, zb + 3.2, 1.2, 1.2, 0.75, 'tv');
    n.box(E - 0.45, 0, zb + 0.4, 0.55, 1.35, 0.45, '#c98a2d'); ball(n, E - 0.45, 1.35, zb + 0.4, 0.27, '#c98a2d', 1, 0.9, 0.8); n.box(E - 0.45, 0.85, zb + 0.63, 0.4, 0.3, 0.02, '#ff4fa3'); // jukebox
    return [x, zb + 0.75, { shirt: '#f4f4f2', apron: '#1d1526' }];
  }
  if (kind === 'books' || kind === 'pharmacy') {
    const what = kind === 'books' ? 'books' : 'meds', wood = kind === 'books' ? WOOD : WHITE;
    for (let x = L + 0.05; x + 1.3 <= E; x += 1.36) { n.box(x + 0.65, 0, zb + 0.18, 1.34, 2.05, 0.2, wood); art(x + 0.65, 0.5, zb + 0.285, 1.22, 1.45, what); n.box(x + 0.65, 2.05, zb + 0.22, 1.36, 0.08, 0.3, WOOD2); n.box(x + 0.65, 0.42, zb + 0.34, 1.34, 0.05, 0.12, WOOD2); if (kind === 'books') for (let k = 0; k < 4; k++) tube(n, x + 0.2 + k * 0.3, 0.1, zb + 0.29, 0.05, 0.05, 0.26, r.pick(GOODS), 4); }
    for (const [z, len] of [[zb + 2.5, free - 0.5], [zb + 3.7, free - 0.5]]) if (len > 0.8) { // mesas com pilhas
      const x = L + len / 2 + 0.1; n.box(x, 0.62, z, len, 0.07, 0.65, WOOD2); for (const s of [-len / 2 + 0.08, len / 2 - 0.08]) n.box(x + s, 0, z, 0.07, 0.62, 0.55, WOOD);
      for (let s = -len / 2 + 0.2; s < len / 2 - 0.1; s += 0.3) { if (kind === 'books') for (let k = 0, m = r.int(2, 6); k < m; k++) n.box(x + s + (k % 2) * 0.012, 0.69 + k * 0.045, z + ((k * 7) % 3 - 1) * 0.012, 0.21, 0.042, 0.29, r.pick(GOODS)); else { bottle(n, x + s, 0.69, z, r.pick(['#2f8f5b', '#f4f4f2', '#2f6f9f']), 1.1); n.box(x + s + 0.11, 0.69, z + 0.12, 0.09, 0.14, 0.09, r.pick(GOODS)); } }
      solid(x, z, len, 0.65, 0.9);
    }
    counter(E - 0.55, zb + 1.3, 0.95, wood); register(E - 0.55, zb + 1.3);
    sideArt(-1, zb + 3.1, 1.2, 0.8, 1.2, kind === 'books' ? 'fuji' : 'sakura'); sideArt(1, zb + 3.0, 1.45, 0.55, 0.55, 'clock'); if (kind === 'books') plant(n, E - 0.35, zb + 3.9); else { n.box(0, H - 0.45, zb + 0.4, 0.14, 0.42, 0.03, '#2f8f5b'); n.box(0, H - 0.31, zb + 0.4, 0.42, 0.14, 0.03, '#2f8f5b'); }
    return [E - 0.55, zb + 0.7, { shirt: kind === 'books' ? '#4a5a78' : '#f4f4f2', apron: kind === 'books' ? '#8c3b2e' : null }];
  }
  if (kind === 'clothes') {
    for (const z of [zb + 0.5, zb + 2.7]) { // araras com cabide e peça com ombro e manga
      const len = Math.max(1, free - 0.35), x = L + len / 2 + 0.05;
      tube(n, x - len / 2, 1.62, z, 0.018, 0.018, len, METAL, 8, -Math.PI / 2); for (const s of [-len / 2, len / 2]) { tube(n, x + s, 0, z, 0.02, 0.02, 1.62, METAL, 8); n.box(x + s, 0, z, 0.08, 0.03, 0.5, METAL); }
      for (let s = -len / 2 + 0.13; s < len / 2 - 0.08; s += 0.17) { const c = r.pick(['#c4332b', '#2f4f6f', '#efe4cc', '#3f6b55', '#2b2a33', '#d98aa0', '#e5a92d']), long = r.chance(0.3) ? 0.95 : 0.62; tube(n, x + s, 1.55, z, 0.006, 0.006, 0.09, METAL, 4); tube(n, x + s, 1.42, z, 0.19, 0.03, 0.13, c, 4); n.box(x + s, 1.42 - long, z, 0.07, long, 0.4, c); for (const f of [-1, 1]) n.box(x + s, 1.05, z + f * 0.23, 0.05, 0.4, 0.07, c); }
      solid(x, z, len, 0.5, 1.6);
    }
    const tx = L + 0.6; n.box(tx, 0.55, zb + 1.6, 1, 0.07, 0.6, WOOD2); n.box(tx, 0, zb + 1.6, 0.9, 0.55, 0.5, WOOD); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) n.box(tx - 0.3 + i * 0.3, 0.62 + k * 0.045, zb + 1.6, 0.25, 0.04, 0.34, GOODS[(i * 2 + k) % 7]); solid(tx, zb + 1.6, 1, 0.6, 0.8);
    for (const [mx, c] of [[dx - 1.35, '#c4332b'], [L + 0.35, '#2f4f6f']]) { tube(n, mx, 0, z1 - 0.55, 0.2, 0.2, 0.04, DARK, 14); person(n, mx, z1 - 0.55, c, { skin: '#d8d2c8', hair: '#d8d2c8', y: 0.04 }); }
    counter(E - 0.55, zb + 1.35, 0.95, WHITE); register(E - 0.6, zb + 1.35); n.box(E - 0.05, 0.15, zb + 2.9, 0.04, 1.85, 0.75, '#4c3a30'); n.box(E - 0.08, 0.2, zb + 2.9, 0.02, 1.75, 0.65, '#cfe4ea'); sideArt(-1, zb + 1.6, 1.55, 0.6, 0.9, 'sakura'); plant(n, E - 0.35, zb + 3.8);
    return [E - 0.55, zb + 0.75, { shirt: '#2b2a33' }];
  }
  if (kind === 'arcade') {
    for (const z of [zb + 0.42, zb + 2.6]) for (let x = L + 0.45, i = 0; x < (z > zb + 1 ? dx - 1.1 : E - 0.4); x += 0.92, i++) {
      const c = r.pick(['#c4332b', '#23355c', '#5b2a6e', '#1d5b50']), s = i % 2 ? 'game2' : 'game';
      n.box(x, 0, z, 0.72, 0.95, 0.62, c); n.box(x, 0.95, z - 0.1, 0.72, 0.75, 0.42, c); n.box(x, 1.7, z, 0.74, 0.26, 0.6, c); n.box(x, 1.74, z + 0.305, 0.66, 0.18, 0.01, '#fff06a');
      art(x, 1.08, z + 0.13, 0.6, 0.55, s); n.box(x, 0.95, z + 0.34, 0.7, 0.07, 0.24, DARK); tube(n, x - 0.18, 1.02, z + 0.34, 0.012, 0.012, 0.09, METAL, 6); ball(n, x - 0.18, 1.12, z + 0.34, 0.03, '#ff3b30'); for (let k = 0; k < 3; k++) tube(n, x + 0.02 + k * 0.1, 1.02, z + 0.34, 0.028, 0.028, 0.022, GOODS[k], 10);
      for (const f of [-0.37, 0.37]) n.box(x + f, 0.1, z, 0.012, 1.7, 0.08, '#3fe0ff'); n.box(x, 0.35, z + 0.315, 0.2, 0.22, 0.01, METAL); stool(n, x, z + 0.75, '#23355c'); solid(x, z, 0.75, 0.62, 1.9);
    }
    // gancho de pelúcia
    const gx = E - 0.55, gz = zb + 2.2; n.box(gx, 0, gz, 0.8, 0.75, 0.8, '#e86aa6'); for (const i of [-0.38, 0.38]) for (const j of [-0.38, 0.38]) n.box(gx + i, 0.75, gz + j, 0.05, 1.05, 0.05, METAL); n.box(gx, 1.8, gz, 0.86, 0.25, 0.86, '#e86aa6');
    for (let i = 0; i < 14; i++) { const px = gx + r.range(-0.27, 0.27), pz = gz + r.range(-0.27, 0.27), c = r.pick(GOODS), y = 0.86 + (i > 8 ? 0.16 : 0); ball(n, px, y, pz, 0.1, c); ball(n, px, y + 0.13, pz, 0.07, c); for (const s of [-1, 1]) ball(n, px + s * 0.05, y + 0.19, pz, 0.028, c); }
    tube(n, gx, 1.42, gz, 0.008, 0.008, 0.4, METAL, 4); for (const s of [-1, 1]) tube(n, gx, 1.42, gz, 0.012, 0.006, 0.18, METAL, 5, s * 2.55); solid(gx, gz, 0.85, 0.85, 1.9);
    for (let x = L + 0.4; x < E; x += 1.3) { n.box(x, H - 0.3, zb + 0.08, 0.9, 0.05, 0.03, '#ff4fa3'); n.box(x + 0.3, H - 0.42, zb + 0.08, 0.6, 0.05, 0.03, '#3fe0ff'); }
    return [E - 0.45, zb + 1.3, { shirt: '#e5a92d', cap: '#23355c' }];
  }
  if (kind === 'cafe') {
    counter(cx, zb + 1.2, cw); art(cx, 1.35, zb + 0.08, Math.min(1.9, cw), Math.min(1.9, cw) * 0.66, 'chalk');
    const mx = cx - cw / 2 + 0.35; n.box(mx, 1.06, zb + 1.15, 0.45, 0.34, 0.34, METAL); n.box(mx, 1.4, zb + 1.15, 0.5, 0.05, 0.38, '#c4332b'); for (const s of [-0.1, 0.1]) { tube(n, mx + s, 1.12, zb + 1.36, 0.018, 0.018, 0.14, DARK, 6); tube(n, mx + s, 1.06, zb + 1.38, 0.032, 0.04, 0.06, WHITE, 10); }
    const vx = cx + cw / 2 - 0.45; n.box(vx, 1.06, zb + 1.2, 0.75, 0.04, 0.42, WOOD2); for (let i = 0; i < 3; i++) for (const z of [-0.09, 0.09]) { tube(n, vx - 0.24 + i * 0.24, 1.1, zb + 1.2 + z, 0.07, 0.07, 0.07, ['#f2d3a0', '#c98a6a', '#e86a7a'][i], 12); ball(n, vx - 0.24 + i * 0.24, 1.185, zb + 1.2 + z, 0.022, '#c4332b'); }
    for (const [x, z] of [[L + 0.75, zb + 2.6], [L + 0.75, zb + 3.9], [L + 2.35, zb + 3.3]]) if (x + 0.6 < dx - 0.9) {
      tube(n, x, 0, z, 0.24, 0.2, 0.04, DARK, 12); tube(n, x, 0.04, z, 0.035, 0.035, 0.68, DARK, 8); tube(n, x, 0.72, z, 0.36, 0.36, 0.035, WOOD2, 20);
      chair(n, x - 0.55, z, -1, '#2f5a48'); chair(n, x + 0.55, z, 1, '#2f5a48');
      for (const s of [-0.13, 0.13]) { tube(n, x + s, 0.755, z, 0.075, 0.075, 0.008, WHITE, 12); tube(n, x + s, 0.763, z, 0.032, 0.045, 0.07, WHITE, 10); tube(n, x + s, 0.827, z, 0.038, 0.038, 0.005, '#6e4b37', 10); }
      solid(x, z, 0.75, 0.75, 0.75);
    }
    for (let s = L + 0.7; s < dx - 0.6; s += 1.4) pendant(n, s, 2.15, zb + 2.9, H, '#2f5a48');
    sideArt(-1, zb + 3.2, 1.15, 0.8, 1.2, 'fuji'); sideArt(1, zb + 2.6, 1.25, 1.2, 0.95, 'sakura'); plant(n, E - 0.35, zb + 0.5, 1.2); plant(n, E - 0.35, zb + 3.9);
    return [cx + 0.1, zb + 0.6, { shirt: '#f4f4f2', apron: '#2f5a48' }];
  }
  if (kind === 'home') {
    n.box(0, 0.025, zb + 2.4, 2.8, 0.008, 2.4, '#a5563c'); n.box(0, 0, zb + 2.4, 1.1, 0.32, 0.8, WOOD); n.box(0, 0.32, zb + 2.4, 1.6, 0.14, 1.25, '#c4332b'); n.box(0, 0.46, zb + 2.4, 1.3, 0.05, 0.95, WOOD2);
    for (const [x, z] of [[-0.3, -0.1], [0.3, 0.2]]) { tube(n, x, 0.51, zb + 2.4 + z, 0.07, 0.09, 0.08, '#3d5a8c', 10); } for (let i = 0; i < 5; i++) ball(n, 0.05 + (i % 3) * 0.08, 0.56 + (i > 2 ? 0.07 : 0), zb + 2.25, 0.05, '#f09a2a');
    for (const s of [-1.05, 1.05]) n.box(s, 0.03, zb + 2.4, 0.5, 0.11, 0.5, '#3d5a8c');
    const tx = L + 0.9; n.box(tx, 0, zb + 0.3, 1.5, 0.45, 0.4, WOOD); n.box(tx, 0.55, zb + 0.28, 1.15, 0.7, 0.07, DARK); art(tx, 0.58, zb + 0.322, 1.06, 0.62, 'tv');
    n.box(E - 0.8, 0, zb + 0.2, 1.2, 1.7, 0.24, WOOD); art(E - 0.8, 0.1, zb + 0.325, 1.08, 1.45, 'books'); sideArt(-1, zb + 2.6, 0.9, 0.45, 1.3, 'scroll'); sideArt(1, zb + 2.2, 1.45, 0.45, 0.45, 'clock'); plant(n, E - 0.35, zb + 3.6); pendant(n, 0, 2.15, zb + 2.4, H, PAPER);
    return [-1.05, zb + 2.35, { shirt: r.pick(['#4a5a78', '#8c3b2e', '#3f6b55']), y: -0.45 }];
  }
  // recepção de prédio, escritório e koban
  const police = kind === 'police';
  counter(cx, zb + 1.35, cw, police ? '#5c6b73' : WOOD, police ? '#c8d0d4' : '#d9d0c0');
  n.box(cx + 0.35, 1.06, zb + 1.2, 0.12, 0.14, 0.1, DARK); n.box(cx + 0.35, 1.2, zb + 1.2, 0.48, 0.32, 0.04, DARK);
  ball(n, cx - 0.35, 1.09, zb + 1.5, 0.045, '#d8c27a'); n.box(cx, 1.065, zb + 1.5, 0.3, 0.008, 0.21, PAPER);
  if (police) { art(cx, 1.15, zb + 0.08, 0.85, 1.25, 'map'); art(cx - 0.75, 1.7, zb + 0.08, 0.45, 0.45, 'clock'); n.box(E - 0.4, 0, zb + 0.3, 0.6, 1.9, 0.45, METAL); for (let y = 0.4; y < 1.8; y += 0.45) { n.box(E - 0.4, y, zb + 0.53, 0.56, 0.015, 0.01, DARK); n.box(E - 0.4, y - 0.1, zb + 0.54, 0.14, 0.03, 0.02, DARK); } return [cx, zb + 0.7, { shirt: '#23355c', cap: '#23355c' }]; }
  const ex = E - 0.95; n.box(ex, 0, zb + 0.07, 1.5, 2.35, 0.05, '#5c5048'); for (const s of [-0.34, 0.34]) { n.box(ex + s, 0.02, zb + 0.11, 0.64, 2.2, 0.03, '#c9ccd0'); n.box(ex + s, 0.02, zb + 0.13, 0.02, 2.2, 0.01, '#eef0f2'); } n.box(ex, 2.4, zb + 0.1, 0.4, 0.14, 0.03, DARK); n.box(ex, 2.44, zb + 0.12, 0.12, 0.07, 0.01, '#ff6a4a'); n.box(ex + 0.84, 1.05, zb + 0.1, 0.07, 0.14, 0.02, METAL);
  art(cx, 1.3, zb + 0.08, Math.min(1.5, cw), Math.min(1.5, cw) * 0.62, 'fuji');
  if (w > 9) {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { n.box(L + 0.35 + i * 0.34, 0.55 + j * 0.26, zb + 0.09, 0.31, 0.23, 0.05, METAL); n.box(L + 0.35 + i * 0.34, 0.66 + j * 0.26, zb + 0.12, 0.12, 0.018, 0.006, DARK); }
    const sx = L + 1.7; n.box(sx, 0.12, zb + 3.3, 2.1, 0.3, 0.85, '#3d5a7a'); n.box(sx, 0.42, zb + 2.95, 2.1, 0.5, 0.2, '#3d5a7a'); for (const s of [-0.5, 0.5]) n.box(sx + s, 0.42, zb + 3.4, 0.95, 0.12, 0.62, '#4a6c90'); for (const s of [-1.1, 1.1]) n.box(sx + s, 0.12, zb + 3.3, 0.16, 0.52, 0.85, '#2f4762'); n.box(sx, 0.34, zb + 4.3, 1.1, 0.05, 0.55, WOOD2); solid(sx, zb + 3.3, 2.3, 0.9, 0.9);
    sideArt(1, zb + 3, 1.1, 0.85, 1.25, 'sakura');
  }
  plant(n, E - 0.35, zb + 2.6, 1.3); plant(n, L + 0.35, zb + 4.3, 1.1); sideArt(-1, zb + 2.4, 1.3, 0.8, 1.2, 'sakura');
  return [cx, zb + 0.75, { shirt: '#23355c' }];
}

// fachada de cada tipo (parte sempre visível)
function facade(b, r, kind, w, H, z1, dx, st) {
  const spans = [[-w / 2, dx - 0.75], [dx + 0.75, w / 2]], n = b.fine();
  b.box(0, 2.45, z1 - 0.08, w, H - 2.45, 0.16, st.frame, { bottom: true }); b.box(0, H - 0.09, z1 + 0.01, w + 0.06, 0.09, 0.14, DARK);
  for (const [a, c] of spans) {
    const len = c - a, mid = (a + c) / 2;
    if (len < 0.15) continue;
    b.box(mid, 0, z1 - 0.07, len, 0.36, 0.16, kind === 'ramen' || kind === 'izakaya' ? '#4a2c1c' : '#6e6a64'); b.box(mid, 0.36, z1 - 0.04, len, 0.05, 0.14, st.frame);
    b.collide(mid, 0, z1 - 0.07, len, 2.45, 0.14);
    const cols = Math.ceil(len / 1.3); for (let i = 0; i <= cols; i++) b.box(a + 0.04 + (i / cols) * (len - 0.08), 0.36, z1 - 0.05, 0.08, 2.1, 0.1, st.frame);
    b.box(mid, 2.0, z1 - 0.06, len, 0.05, 0.06, st.frame);
    const gl = layer(b, 'all.glass'); gl.plate(mid, 0.41, z1 - 0.04, len, 2.04, ART.glass);
  }
  for (const s of [-0.75, 0.75]) b.box(dx + s, 0, z1 - 0.05, 0.11, 2.45, 0.13, st.frame);
  b.box(dx, 0, z1 + 0.06, 1.4, 0.025, 0.35, '#3a3f55'); // capacho
  const big = w / 2 - (dx + 0.75) < dx - 0.75 + w / 2, wx = big ? (-w / 2 + dx - 0.75) / 2 : (dx + 0.75 + w / 2) / 2; // meio da vitrine maior
  const noren = (name) => layer(b, 'all.deco').plate(dx, 1.95, z1 + 0.1, 1.55, 0.52, ART[name]);
  if (kind === 'ramen' || kind === 'izakaya') {
    for (const s of [-0.98, 0.98]) { paperLamp(b, dx + s, 2.05, z1 + 0.22, kind === 'ramen' ? '#ff5a3c' : '#e8402c'); }
    b.box(dx, 2.46, z1 + 0.09, 1.7, 0.05, 0.05, WOOD);
    n.box(wx, 0, z1 + 0.28, 0.95, 0.62, 0.34, '#4a2c1c'); for (let i = 0; i < 3; i++) bowl(n, wx - 0.3 + i * 0.3, 0.62, z1 + 0.27); // vitrine de pratos
    for (const s of [-0.66, 0.66]) n.box(wx + s, 0, z1 + 0.2, 0.05, 0.75, 0.05, WOOD);
  } else if (kind === 'cafe' || kind === 'clothes' || kind === 'books' || kind === 'pharmacy') {
    const c = { cafe: '#2f5a48', clothes: '#2b2a33', books: '#8c3b2e', pharmacy: '#2f8f5b' }[kind];
    for (let x = -w / 2 + 0.05, k = 0; x < w / 2 - 0.2; x += 0.3, k++) { const col = k % 2 ? PAPER : c, q = [b.p(x, 2.3, z1 + 0.72), b.p(x + 0.3, 2.3, z1 + 0.72), b.p(x + 0.3, 2.66, z1 + 0.02), b.p(x, 2.66, z1 + 0.02)]; b.solid.quad(q[0], q[1], q[2], q[3], col); b.solid.quad(q[3], q[2], q[1], q[0], col); tube(n, x + 0.15, 2.3, z1 + 0.72, 0.15, 0.15, 0.015, col, 8, 0, Math.PI / 2); }
    plant(n, dx - 1.05, z1 + 0.28, 0.75);
    n.box(dx + 0.95, 0, z1 + 0.42, 0.5, 0.85, 0.05, WOOD); layer(b, 'all.deco').plate(dx + 0.95, 0.12, z1 + 0.452, 0.42, 0.66, ART[kind === 'cafe' ? 'chalk' : kind === 'books' ? 'fuji' : 'sakura']);
  } else if (kind === 'bar' || kind === 'arcade') {
    const a = kind === 'bar' ? '#ff4fa3' : '#3fe0ff', c = kind === 'bar' ? '#3fe0ff' : '#fff06a';
    for (const [y, col, t] of [[2.5, a, 0.035], [2.42, c, 0.02]]) b.box(0, y, z1 + 0.03, w - 0.2, t, t, col, { glow: true });
    for (const s of [-0.84, 0.84]) b.box(dx + s, 0.05, z1 + 0.04, 0.035, 2.4, 0.035, a, { glow: true });
  } else if (kind === 'konbini' || kind === 'lobby' || kind === 'office') {
    b.box(0, 2.36, z1 + 0.35, w - 0.2, 0.09, 0.75, kind === 'konbini' ? '#2f8f5b' : '#44484f', { bottom: true });
    for (const s of [-1.05, 1.05]) plant(n, dx + s, z1 + 0.3, kind === 'konbini' ? 0.001 : 0.85);
  }
  if (kind === 'ramen') noren('noren'); else if (kind === 'izakaya') noren('noren2');
}

function bake(b, inn, from, lamps, zc, hw, hd, st) {
  const P = inn.solid.pos, N = inn.solid.nor, C = inn.solid.col, amb = st.amb || 0.58, c0 = b.p(0, 0, zc), ax = b.p(1, 0, zc);
  const ux = ax[0] - c0[0], uz = ax[2] - c0[2];
  for (let i = from; i < C.length; i += 3) {
    let lit = 0;
    for (const l of lamps) { const vx = l[0] - P[i], vy = l[1] - P[i + 1], vz = l[2] - P[i + 2], q = vx * vx + vy * vy + vz * vz, len = Math.sqrt(q) || 1; lit += (0.62 + 0.38 * Math.max(0, (vx * N[i] + vy * N[i + 1] + vz * N[i + 2]) / len)) / (1 + q * 0.34); }
    const rx = P[i] - c0[0], rz = P[i + 2] - c0[2], lx = Math.abs(rx * ux + rz * uz), lz = Math.abs(rx * uz - rz * ux);
    const edge = Math.max(0, Math.min(1, (hw - lx) / 0.55)) * 0.5 + Math.max(0, Math.min(1, (hd - lz) / 0.55)) * 0.5;
    const k = Math.min(1.3, amb + lit * 0.62) * (0.7 + 0.3 * edge) * (0.78 + 0.22 * Math.min(1, P[i + 1] / 0.9)) * (N[i + 1] < -0.5 ? 0.9 : 1);
    for (let j = 0; j < 3; j++) C[i + j] = Math.min(1, C[i + j] * k * st.light[j]);
  }
}

// monta a sala com a frente em z = d/2; quem chama desenha os andares de cima
// guarda o retângulo da sala: de dentro dela, só se vê a rua pela frente
function indoor(b, hw, zb, z1) {
  const a = b.p(-hw, 0, zb), c = b.p(hw, 0, z1), l = b.p(-hw, 0, z1), q = b.p(hw, 0, z1), o = b.p(0, 0, 0), n = b.p(0, 0, 1);
  b.indoors.push([Math.min(a[0], c[0]), Math.min(a[2], c[2]), Math.max(a[0], c[0]), Math.max(a[2], c[2]), l[0], l[2], q[0], q[2], n[0] - o[0], n[2] - o[2]]);
}
export function room(b, r, { w, d, H, kind, color, dx = w / 2 - 1.15, locked = kind === 'home' }) {
  const sched = HOURS[kind], home = kind === 'home' || kind === 'homeopen';
  if (kind === 'homeopen') kind = 'home';
  const z1 = d / 2, depth = Math.min(d, 5.4), zb = z1 - depth, zc = zb + depth / 2, st = S[kind];
  if (d > depth + 0.05) { const back = zb + d / 2, z = -d / 2 + back / 2; b.box(0, 0, z, w, H, back, color); b.collide(0, 0, z, w, H, back); }
  for (const s of [-1, 1]) { b.box(s * (w / 2 - 0.09), 0, zc, 0.18, H, depth, color); b.collide(s * (w / 2 - 0.09), 0, zc, 0.18, H, depth); }
  facade(b, r, kind, w, H, z1, dx, st);
  if (locked) { b.box(dx, 0, z1 - 0.07, 1.42, 2.45, 0.08, '#6e4b37'); for (const y of [0.25, 1.35]) b.box(dx, y, z1 - 0.02, 1.1, 0.85, 0.03, '#5a3e2e'); ball(b, dx + 0.52, 1.15, z1 + 0.02, 0.05, '#d8c27a'); b.collide(dx, 0, z1 - 0.07, 1.5, 2.45, 0.14); }
  else if (sched === 'all' && home) b.box(dx - 0.66, 0, z1 - 0.55, 0.07, 2.4, 1.0, '#6e4b37'); // porta aberta
  else if (sched !== 'all') {
    b.collide(dx, 0, z1 - 0.07, 1.5, 2.45, 0.14);
    const box = b.colliders[b.colliders.length - 1], o = b.p(0, 0, 0), n = b.p(0, 0, 1); box[6] = sched; box[7] = [n[0] - o[0], n[2] - o[2]];
  }
  if (!locked) indoor(b, w / 2, zb, z1);
  const seed = r.int(1, 1e9);
  b.later.push((layers) => {
    const t = Object.create(b); t.layers = layers;
    const r = rng(seed);
  const inn = layer(t, `${sched}.room`); inn.art = layer(t, `${sched}.art`);
  const from = inn.solid.col.length;
  shell(inn, st, w, H, zb, z1, r);
  const [px, pz, look] = furnish(inn, t, r, kind, w, H, zb, z1, dx, st);
  // luz assada: lâmpadas no teto, cantos e rodapés mais escuros
  const lamps = [];
  for (const x of w > 5 ? [-w / 4, w / 4] : [0]) for (const z of [zb + 1.4, zb + 3.8]) { if (z > z1) continue; lamps.push(b.p(x, H - 0.25, z)); inn.box(x, H - 0.075, z, 0.95, 0.03, 0.32, '#c8ccd0', { bottom: true }); inn.box(x, H - 0.09, z, 0.85, 0.02, 0.24, '#fffdf0', { bottom: true }); }
  bake(t, inn, from, lamps, zc, w / 2 - 0.2, depth / 2, st);
  const staff = layer(t, `${sched}.staff`), from2 = staff.solid.col.length;
  person(staff, px, pz, look.shirt, look);
  if (!home) {
    staff.plate(dx, 2.54, z1 + 0.03, 0.8, 0.27, JP.open);
    if (kind !== 'police' && w > 5.5 && r.chance(0.7)) person(staff, Math.max(-w / 2 + 0.9, dx - 2), z1 - 1.3, r.pick(GOODS), { pants: r.pick(['#3a3f55', '#4a4038', '#2b2a33']), hair: r.pick([DARK, '#4a3020', '#7a5a3a']) });
  }
  for (let i = from2; i < staff.solid.col.length; i += 3) { const k = 0.82 + 0.18 * Math.max(0, staff.solid.nor[i + 1] * 0.5 + 0.7); for (let j = 0; j < 3; j++) staff.solid.col[i + j] = Math.min(1, staff.solid.col[i + j] * k * st.light[j]); }
  });
  if (sched === 'all') return;
  const shut = layer(b, `${sched}.shut`), style = kind === 'home' ? 1 : r.int(0, 2);
  if (style === 0) { // porta de aço com caixa e frisos
    shut.box(0, 0, z1 + 0.02, w - 0.12, 2.42, 0.04, '#aab2b8'); for (let y = 0.08; y < 2.4; y += 0.12) shut.box(0, y, z1 + 0.048, w - 0.12, 0.035, 0.018, '#868f96');
    shut.box(0, 2.42, z1 + 0.09, w - 0.05, 0.22, 0.16, '#8a9298'); shut.box(0, 0.05, z1 + 0.07, w - 0.12, 0.09, 0.03, '#5c6368'); for (const s of [-w / 4, w / 4]) shut.box(s, 0.16, z1 + 0.075, 0.2, 0.04, 0.03, DARK);
    layer(b, `${sched}.shutart`).plate(-w / 5, 0.75, z1 + 0.07, 1.5, 0.55, JP.shop(r.int(0, 7)));
  } else if (style === 1) { // cortinas em pregas, com varão
    const cloth = r.pick([['#c4332b', '#9a2a22'], ['#e8dcc4', '#c4b294'], ['#3d4a5c', '#2b3644'], ['#3f6b55', '#2f5342']]);
    shut.box(0, 2.38, z1 - 0.2, w - 0.3, 0.04, 0.04, '#d8c27a');
    for (let x = -w / 2 + 0.22, k = 0; x < w / 2 - 0.22; x += 0.13, k++) if (!locked || Math.abs(x - dx) > 0.85) tube(shut, x, 0.3, z1 - 0.2, 0.085, 0.07, 2.08, cloth[k % 2], 6);
  }
  if (kind !== 'home') { shut.box(dx, 1.72, z1 + 0.06, 0.012, 0.22, 0.012, DARK); shut.plate(dx, 1.32, z1 + 0.09, 1.0, 0.4, JP.closed); }
}

// Banco Brandt: salão com caixas, mesa do gerente, armário do segurança e o cofre redondo.
// Frente em z = +9; o jogador anda por dentro (as pistas da missão ficam em x = -6, -3 e 6, z = 2.6).
export function bankHall(b) {
  indoor(b, 10, -9, 9);
  const W = 20, D = 18, H = 4.6, z0 = -D / 2, z1 = D / 2, STONE = '#d9d0c0', DEEP = '#8a8170', BRASS = '#d8b45a';
  const st = { wall: '#e8dfcc', low: '#4c3a30', floor: ['#d8d2c4', '#8d877c'], light: [1.1, 1.02, 0.9], amb: 0.6 };
  const solid = (x, z, w, d, h = 1.1) => b.collide(x, 0, z, w, h, d);
  // casca: paredes, andar de cima e fachada de pedra
  for (const s of [-1, 1]) { b.box(s * (W / 2 - 0.06), 0, 0, 0.12, H, D, STONE); b.collide(s * (W / 2 - 0.06), 0, 0, 0.12, H, D); }
  b.box(0, 0, z0 + 0.05, W, H, 0.1, STONE); b.collide(0, 0, z0 + 0.05, W, H, 0.1);
  b.box(0, H, 0, W, 8.4, D, STONE, { bottom: true }); b.collide(0, H, 0, W, 8.4, D);
  b.box(0, H - 0.1, z1 + 0.15, W + 0.6, 0.5, 0.5, DEEP, { bottom: true }); b.box(0, 13, 0, W + 0.8, 0.45, D + 0.8, DEEP, { bottom: true }); b.box(0, 13.45, 0, W - 2, 0.9, D - 2, STONE);
  for (let x = -8; x <= 8; x += 3.2) for (const y of [6.1, 9.4]) { b.box(x, y, z1 + 0.03, 1.5, 2.2, 0.04, '#45627a'); b.box(x, y - 0.14, z1 + 0.1, 1.8, 0.14, 0.2, DEEP); b.box(x, y + 2.2, z1 + 0.1, 1.8, 0.18, 0.2, DEEP); b.fine().box(x, y, z1 + 0.07, 0.06, 2.2, 0.04, STONE); }
  for (const x of [-9.7, -6.4, -3.2, 3.2, 6.4, 9.7]) { b.cyl(x, 0, z1 + 0.25, 0.3, 0.26, H - 0.3, STONE, 14); b.box(x, 0, z1 + 0.25, 0.75, 0.3, 0.6, DEEP); b.box(x, H - 0.4, z1 + 0.25, 0.75, 0.3, 0.6, DEEP); }
  for (const s of [-1, 1]) {
    for (const x of [-9.4, -6.4, -3.2, -1.3]) b.box(s * -x, 0.3, z1 - 0.05, 0.09, H - 0.5, 0.1, BRASS);
    b.box(s * 5.6, 0, z1 - 0.08, 8.6, 0.3, 0.2, DEEP); b.collide(s * 5.6, 0, z1 - 0.08, 8.6, 3, 0.16);
    b.box(s * 5.6, 3.3, z1 - 0.06, 8.6, 0.08, 0.1, BRASS);
    layer(b, 'all.glass').plate(s * 5.6, 0.35, z1 - 0.05, 8.5, 3.9, ART.glass);
  }
  layer(b, 'all.deco').plate(0, H + 0.45, z1 + 0.06, 8, 1, ART.bank);
  b.later.push((layers) => {
    const t = Object.create(b); t.layers = layers;
  const inn = layer(t, 'all.room'), art = layer(t, 'all.art'), from = inn.solid.col.length;
  shell(inn, st, W, H, z0 + 0.1, z1, null);
  const n = inn;
  // caixas: balcão de mármore com vidro e separadores
  const TILLS = [-6.4, -3.5, 3.5, 6.4]; // o vão do meio deixa ver o cofre
  for (const x of TILLS) {
    n.box(x, 0, -3.4, 2.8, 1.05, 0.55, '#6e4b37'); n.box(x, 0.12, -3.11, 2.7, 0.8, 0.03, '#8a5a3a'); n.box(x, 1.05, -3.35, 2.9, 0.07, 0.75, '#c9c4ba');
    n.box(x - 1.4, 1.12, -3.4, 0.07, 1.25, 0.5, BRASS); n.box(x, 2.3, -3.4, 2.8, 0.06, 0.06, BRASS); for (const s of [-0.95, 0.95]) n.box(x + s, 1.45, -3.4, 1.05, 0.85, 0.02, '#a9c4cc');
    n.box(x + 0.6, 1.12, -3.55, 0.45, 0.32, 0.05, DARK); n.box(x - 0.5, 1.12, -3.25, 0.3, 0.02, 0.22, PAPER); art.plate(x, 2.45, -3.38, 0.9, 0.3, ART.rates);
  }
  for (const s of [-4.95, 4.95]) solid(s, -3.4, 5.8, 0.7, 2.3);
  // cofre
  const door = (r0, h, z, color, seg = 32) => { const g = new THREE.CylinderGeometry(r0, r0, h, seg); g.rotateX(Math.PI / 2); g.translate(0, 1.9, z); n.shape(g, color); };
  door(1.85, 0.12, z0 + 0.24, '#6c747a'); door(1.55, 0.2, z0 + 0.36, '#b4bcc2'); door(1.2, 0.08, z0 + 0.48, '#9aa3a8'); door(0.22, 0.25, z0 + 0.55, BRASS, 16);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; tube(n, 0, 1.9, z0 + 0.64, 0.03, 0.03, 0.62, BRASS, 8, a); ball(n, -Math.sin(a) * 0.62, 1.9 + Math.cos(a) * 0.62, z0 + 0.64, 0.07, BRASS); }
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ball(n, Math.cos(a) * 1.38, 1.9 + Math.sin(a) * 1.38, z0 + 0.48, 0.07, '#dfe4e8'); }
  n.box(2.3, 1.2, z0 + 0.26, 0.45, 0.65, 0.08, DARK); for (let i = 0; i < 9; i++) n.box(2.18 + (i % 3) * 0.12, 1.3 + ((i / 3) | 0) * 0.12, z0 + 0.31, 0.08, 0.08, 0.02, '#9fe8c0');
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const x = s * (3.4 + i * 0.55); n.box(x, 0.45 + j * 0.42, z0 + 0.26, 0.5, 0.37, 0.1, '#9aa3a8'); n.box(x, 0.6 + j * 0.42, z0 + 0.33, 0.1, 0.05, 0.02, BRASS); }
  // mesa do gerente, armário do segurança e balcão lateral
  n.box(-6, 0.72, 1.4, 1.9, 0.08, 0.9, '#5a3e2e'); for (const s of [-0.75, 0.75]) n.box(-6 + s, 0, 1.4, 0.35, 0.72, 0.8, '#4c3a30'); n.box(-6.35, 0.8, 1.3, 0.6, 0.4, 0.05, DARK); art.plate(-6.35, 0.83, 1.33, 0.54, 0.33, ART.tv); n.box(-5.6, 0.81, 1.45, 0.42, 0.015, 0.3, PAPER); tube(n, -5.25, 0.8, 1.2, 0.09, 0.02, 0.3, BRASS, 10); chair(n, -6, 0.5, -1, '#2b2a33'); solid(-6, 1.4, 1.9, 0.9, 0.85);
  n.box(-3, 0, 1.4, 0.9, 1.9, 0.5, '#7d8a80'); for (const s of [-0.22, 0.22]) { n.box(-3 + s, 0.08, 1.66, 0.4, 1.74, 0.02, '#8f9c92'); n.box(-3 + s * 0.3, 1, 1.69, 0.04, 0.16, 0.03, DARK); } solid(-3, 1.4, 0.9, 0.5, 1.9);
  n.box(6, 0, 1.4, 1.8, 1.05, 0.6, '#6e4b37'); n.box(6, 1.05, 1.42, 1.9, 0.07, 0.75, '#c9c4ba'); n.box(6.3, 1.12, 1.35, 0.4, 0.28, 0.05, DARK); n.box(5.6, 1.12, 1.5, 0.34, 0.1, 0.26, DARK); solid(6, 1.4, 1.8, 0.65);
  // fila com postes e corda, pilares, caixas eletrônicos, sofá, plantas, relógio
  for (const x of [-1.6, 1.6]) for (const z of [2.2, 3.8, 5.4]) { tube(n, x, 0, z, 0.2, 0.18, 0.05, BRASS, 14); tube(n, x, 0.05, z, 0.035, 0.035, 0.92, BRASS, 10); ball(n, x, 1, z, 0.065, BRASS); if (z < 5) n.box(x, 0.86, z + 0.8, 0.05, 0.06, 1.5, '#a5322c'); }
  for (const x of [-7.4, 7.4]) for (const z of [-0.8, 5.4]) { tube(n, x, 0, z, 0.42, 0.42, 0.3, DEEP, 16); tube(n, x, 0.3, z, 0.3, 0.27, H - 0.6, STONE, 16); tube(n, x, H - 0.3, z, 0.42, 0.42, 0.26, DEEP, 16); b.collide(x, 0, z, 0.7, H, 0.7); }
  for (const z of [1.2, 2.7, 4.2]) { n.box(W / 2 - 0.55, 0, z, 0.6, 1.7, 1.1, '#2f4f6f'); n.box(W / 2 - 0.87, 1.05, z, 0.03, 0.4, 0.55, '#9fe8c0'); n.box(W / 2 - 0.88, 0.85, z, 0.08, 0.1, 0.5, METAL); solid(W / 2 - 0.55, z, 0.6, 1.1, 1.7); }
  n.box(-8.9, 0.12, 6.4, 0.9, 0.32, 3, '#3d5a48'); n.box(-9.25, 0.44, 6.4, 0.22, 0.55, 3, '#3d5a48'); for (const z of [4.85, 7.95]) n.box(-8.9, 0.12, z, 0.9, 0.55, 0.16, '#2f4738'); solid(-8.95, 6.4, 0.9, 3, 0.9);
  for (const [x, z] of [[-9, -2], [9, -2], [-8.9, 8.3], [8.9, 8.3], [3.1, 8.3], [-3.1, 8.3]]) plant(n, x, z, 1.4);
  art.plate(0, 3.55, z0 + 0.22, 0.75, 0.75, ART.clock);
  for (const s of [-1, 1]) { const side = art.at(s * (W / 2 - 0.22), 3, s < 0 ? 1 : 3); side.plate(0, 1.4, 0, 1.3, 1.95, ART[s < 0 ? 'fuji' : 'sakura']); }
  const lamps = [];
  for (const x of [-6, 0, 6]) for (const z of [-5.5, 0, 5.5]) { lamps.push(b.p(x, H - 0.3, z)); inn.box(x, H - 0.09, z, 1.3, 0.05, 1.3, BRASS, { bottom: true }); inn.box(x, H - 0.12, z, 1.05, 0.03, 1.05, '#fffdf0', { bottom: true }); }
  bake(t, inn, from, lamps, 0, W / 2 - 0.2, D / 2, st);
  // gente: atendentes e segurança sempre; clientes de pé ou, no assalto, agachados de mãos para cima
  const lit = (l, make) => { const from = l.solid.col.length; make(l); for (let i = from; i < l.solid.col.length; i += 3) for (let j = 0; j < 3; j++) l.solid.col[i + j] *= 0.95 * st.light[j] > 1 ? 1 : 0.95 * st.light[j]; };
  lit(layer(t, 'all.staff'), (l) => { for (const x of TILLS) person(l, x, -4.3, '#23355c'); person(l, 8.2, 7.3, '#2b2a33', { cap: '#2b2a33' }); });
  const clients = [[0, 3, '#c4332b'], [0.3, 4.6, '#3f6b55'], [-0.2, 6.2, '#e5a92d'], [-7.9, 4.6, '#6b4fa3'], [5, 5.6, '#efe4cc']];
  lit(layer(t, 'all.calm'), (l) => { for (const [x, z, c] of clients) person(l, x, z, c); });
  lit(layer(t, 'all.scared'), (l) => { for (const [x, z, c] of clients) person(l, x < -2 ? x : x + (x > 2 ? 0 : 3.4), z, c, { down: true }); });
  });
}
