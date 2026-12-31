import { room } from './interiors.js';
import * as THREE from 'three';
// Peças da cidade: peças repetidas (instanciadas) e prédios modulares. A frente olha para +z.
import { Builder, finish } from './builder.js';
import { DETAILED } from './props.js';
import { STRIP } from './trim.js';
import { vertical, horizontal } from './signs.js';

const DARK = '#2b2a33', TRUNK = '#7a5c46', WHITE = '#f4f4f2', HEAD = '#c9ad74';
export const PASTEL = ['#f7c6cf', '#bfe8e0', '#ffe2b8', '#cfc3f0', '#f6f2ea', '#ffb9a0', '#aee0f2'];
export const GLASSY = ['#aee0f2', '#f6f2ea', '#bfe8e0', '#cfc3f0', '#9fa8b5'];
export const PAINT = ['#ff4d6d', '#f4f4f2', '#27b4c9', '#ffb52e', '#2f3440', '#8d5cf0', '#3fae6a', '#d9534f'];
const NEON = ['#ff4fa3', '#3fe0ff', '#ffb24a', '#b98bff', '#62ffb0'];

function leaf(b, y, ang, len, color) {
  const fc = Math.cos(ang), fs = Math.sin(ang), q = (d, h, side) => b.p(fc * d - fs * side, y + h, fs * d + fc * side);
  for (let i = 1; i < 9; i++) { // folíolos dos dois lados da nervura
    const t = i / 9, d = len * t, h = Math.sin(t * 2.6) * 0.62 - t * t * 0.7, w = 0.85 * (1 - t) + 0.22;
    for (const side of [-1, 1]) { const a = q(d - 0.12, h, 0), c = q(d + 0.14, h, 0), e = q(d + 0.42, h - 0.34, side * w); b.solid.tri(a, c, e, color); b.solid.tri(e, c, a, color); }
  }
  const c = Math.cos(ang), s = Math.sin(ang), at = (d, h, side) => b.p(c * d - s * side, y + h, s * d + c * side);
  const pts = [[0, 0, 0.07], [len * 0.35, 0.55, 0.12], [len * 0.72, 0.35, 0.08], [len, -0.55, 0.02]];
  for (let i = 0; i < 3; i++) {
    const [d0, h0, w0] = pts[i], [d1, h1, w1] = pts[i + 1];
    const a = at(d0, h0, -w0), e = at(d1, h1, -w1), f = at(d1, h1, w1), g = at(d0, h0, w0);
    b.solid.quad(a, e, f, g, color); b.solid.quad(g, f, e, a, color);
  }
}

// face sempre virada para fora (o vetor `out` diz para que lado é "fora")
function face(b, pts, color, out, glow) {
  const [p, q, r] = pts, u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const dot = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2];
  const list = (dot < 0 ? [...pts].reverse() : pts).map((x) => b.p(...x)), buf = glow ? b.glow : b.solid;
  for (let i = 1; i < list.length - 1; i++) buf.tri(list[0], list[i], list[i + 1], color);
}

function wheel(b, x, z, low) {
  const side = Math.sign(x), N = low ? 9 : 32;
  const at = (a, r, dx) => [x + dx * side, 0.36 + Math.sin(a) * r, z + Math.cos(a) * r];
  const ring = (r0, x0, r1, x1, color, out) => { // anel entre dois raios/profundidades
    for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, n = ((i + 1) / N) * 6.2832, m = (a + n) / 2; face(b, [at(a, r0, x0), at(n, r0, x0), at(n, r1, x1), at(a, r1, x1)], color, out(m)); }
  };
  const radial = (m) => [0, Math.sin(m), Math.cos(m)], lateral = () => [side, 0, 0];
  if (low) { ring(0.36, -0.12, 0.36, 0.14, '#17161b', radial); ring(0.36, 0.14, 0.23, 0.14, '#1f1e24', lateral); ring(0.23, 0.14, 0.001, 0.15, '#dfe2e4', lateral); return; }
  ring(0.335, -0.14, 0.36, -0.11, '#1f1e24', radial); ring(0.36, -0.11, 0.36, -0.045, '#17161b', radial); ring(0.343, -0.045, 0.343, -0.025, '#0d0c10', radial);
  ring(0.36, -0.025, 0.36, 0.035, '#17161b', radial); ring(0.343, 0.035, 0.343, 0.055, '#0d0c10', radial); ring(0.36, 0.055, 0.36, 0.1, '#17161b', radial);
  ring(0.36, 0.1, 0.338, 0.14, '#1f1e24', lateral); ring(0.338, 0.14, 0.3, 0.152, '#1f1e24', lateral); ring(0.3, 0.15, 0.24, 0.14, '#17161b', lateral);
  ring(0.24, 0.14, 0.21, 0.155, '#dfe2e4', lateral); ring(0.21, 0.155, 0.19, 0.08, '#8a8d91', lateral);
  ring(0.19, 0.08, 0.001, 0.08, '#34353c', lateral); ring(0.36, -0.13, 0.001, -0.13, '#17161b', () => [-side, 0, 0]);
  for (let i = 0; i < 5; i++) for (const d of [-0.17, 0.17]) { // cinco raios duplos, com espessura
    const a = i * 1.2566, q = [at(a + d * 0.6 - 0.12, 0.05, 0.16), at(a + d - 0.05, 0.212, 0.148), at(a + d + 0.05, 0.212, 0.148), at(a + d * 0.6 + 0.12, 0.05, 0.16)];
    face(b, q, '#e8eaee', [side, 0, 0]);
    face(b, [q[0], q[1], at(a + d - 0.05, 0.212, 0.09), at(a + d * 0.6 - 0.12, 0.05, 0.09)], '#8a8d91', [0, -Math.sin(a - 0.3), -Math.cos(a - 0.3)]);
    face(b, [q[3], q[2], at(a + d + 0.05, 0.212, 0.09), at(a + d * 0.6 + 0.12, 0.05, 0.09)], '#8a8d91', [0, Math.sin(a + 0.3), Math.cos(a + 0.3)]);
  }
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.63, p = at(a, 0.04, 0.178); b.box(p[0], p[1] - 0.009, p[2], 0.02, 0.018, 0.018, '#5d6167'); }
  ring(0.065, 0.165, 0.001, 0.175, '#dfe2e4', lateral);
}

const lerp = (table, z) => { // valor ao longo do comprimento
  let i = 1; while (i < table.length - 1 && table[i][0] < z) i++;
  const [z0, v0] = table[i - 1], [z1, v1] = table[i];
  const t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0))), slope = (j) => { const a = table[Math.max(0, j - 1)], c = table[Math.min(table.length - 1, j + 1)]; return (c[1] - a[1]) / (c[0] - a[0] || 1); };
  const h = z1 - z0, m0 = slope(i - 1) * h, m1 = slope(i) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * m1;
};

const SHAPES = {
  sedan: { deck: [[-2.25, 0.84], [-2.1, 0.97], [-1.3, 1.02], [0.95, 0.98], [1.7, 0.9], [2.15, 0.78], [2.28, 0.62]], cab: [[-1.55, 1.01], [-0.85, 1.5], [0.2, 1.52], [1.0, 0.98]] },
  sport: { deck: [[-2.25, 0.86], [-2.0, 0.95], [-1.3, 0.93], [0.8, 0.84], [1.7, 0.72], [2.15, 0.6], [2.3, 0.45]], cab: [[-1.3, 0.93], [-0.6, 1.3], [0.05, 1.32], [1.05, 0.82]] },
  truck: { deck: [[-2.25, 0.98], [-0.3, 1.02], [1.05, 1.08], [1.8, 1.02], [2.2, 0.9], [2.28, 0.75]], cab: [[-0.3, 1.02], [-0.22, 1.85], [0.6, 1.85], [1.15, 1.07]] },
};
const WIDTH = [[-2.25, 0.8], [-2.0, 0.93], [-1.4, 0.98], [-0.6, 0.93], [0.6, 0.93], [1.4, 0.98], [1.9, 0.92], [2.15, 0.83], [2.28, 0.68]];

function car(b, kind, low) {
  const { deck, cab } = SHAPES[kind], AXLE = 1.42, ARCH = 0.45;
  const zs = [-2.25, -2.1, 2.1, 2.2, 2.28];
  for (const c of [-AXLE, AXLE]) for (let i = 0; i <= (low ? 4 : 18); i++) zs.push(c - Math.cos((i / (low ? 4 : 18)) * Math.PI) * ARCH);
  for (let z = -2; z <= 2; z += low ? 0.8 : 0.1) zs.push(z);
  zs.sort((x, y) => x - y);
  // seção transversal de cada fatia: fundo (abre o vão da roda), saia, cintura e ombro
  const section = (z) => {
    const w = lerp(WIDTH, z), top = lerp(deck, z);
    let low = 0.3;
    for (const c of [-AXLE, AXLE]) if (Math.abs(z - c) < ARCH) low = Math.max(low, 0.36 + Math.sqrt(ARCH * ARCH - (z - c) ** 2));
    low = Math.min(low, top - 0.1);
    const mid = Math.max(low + 0.05, top - 0.2);
    const sk = Math.max(low + 0.02, 0.55), m = Math.max(sk + 0.01, mid);
    return [[w * 0.91, low, z], [w * 0.975, low + (sk - low) * 0.45, z], [w, sk, z], [w * 1.005, (sk + m) / 2, z], [w * 0.99, m, z], [w * 0.962, m + (top - m) * 0.5, z], [w * 0.915, m + (top - m) * 0.84, z], [w * 0.8, top, z], [w * 0.45, top + 0.022, z], [0, top + 0.035, z]];
  };
  const mir = (p) => [-p[0], p[1], p[2]];
  for (let i = 0; i < zs.length - 1; i++) {
    if (zs[i + 1] - zs[i] < 0.001) continue;
    const a = section(zs[i]), c = section(zs[i + 1]);
    for (let k = 0; k < a.length - 1; k++) {
      const color = k < 2 && Math.abs((zs[i] + zs[i + 1]) / 2) < AXLE - ARCH ? DARK : WHITE, up = [0.15, 0.2, 0.25, 0.3, 0.5, 0.8, 1.4, 4, 9][k];
      face(b, [a[k], c[k], c[k + 1], a[k + 1]], color, [1, up, 0]);
      face(b, [mir(a[k]), mir(c[k]), mir(c[k + 1]), mir(a[k + 1])], color, [-1, up, 0]);
    }
    face(b, [a[0], c[0], mir(c[0]), mir(a[0])], '#17161b', [0, -1, 0]);
  }
  for (const [z, dir] of [[-2.25, -1], [2.28, 1]]) { const p = section(z); face(b, [...p, ...[...p].reverse().map(mir)], WHITE, [0, 0, dir]); }
  // cabine: vidros inclinados, teto e colunas
  const half = (y) => 0.86 - Math.max(0, y - 1) * 0.32, pt = ([z, y], s) => [s * half(y), y, z];
  const [r0, r1, f1, f0] = cab, GLASS = '#45627a';
  face(b, [pt(r0, 1), pt(r1, 1), pt(r1, -1), pt(r0, -1)], GLASS, [0, 0.6, -1]);
  face(b, [pt(f1, 1), pt(f0, 1), pt(f0, -1), pt(f1, -1)], GLASS, [0, 0.6, 1]);
  const N = low ? 2 : 10; // teto abaulado
  const roof = (i, j) => { const u = i / N, v = (j / N) * 2 - 1, z = r1[0] + (f1[0] - r1[0]) * u, y = r1[1] + (f1[1] - r1[1]) * u; return [v * half(y), y + (1 - v * v) * 0.075 * (0.35 + 0.65 * Math.sin(Math.PI * u)), z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) face(b, [roof(i, j), roof(i + 1, j), roof(i + 1, j + 1), roof(i, j + 1)], WHITE, [0, 1, 0]);
  for (const s of [-1, 1]) {
    face(b, [pt(r0, s), pt(r1, s), pt(f1, s), pt(f0, s)], GLASS, [s, 0.25, 0]);
    const o = (p) => { const q = pt(p, s); q[0] += s * 0.012; return q; };
    const pillar = (a, c, t) => face(b, [o([a[0] - t, a[1]]), o([c[0] - t, c[1]]), o([c[0] + t, c[1]]), o([a[0] + t, a[1]])], WHITE, [s, 0.25, 0]);
    if (low) { wheel(b, s * 0.83, -AXLE, true); wheel(b, s * 0.83, AXLE, true); continue; }
    pillar(r0, r1, 0.07); pillar(f0, f1, 0.06); if (kind === 'sedan') pillar([-0.3, 1], [-0.3, 1.5], 0.06);
    pillar([r1[0], r1[1] - 0.05], [f1[0], f1[1] - 0.05], 0.03);
    face(b, [o([r1[0], r1[1] - 0.06]), o([f1[0], f1[1] - 0.06]), o(f1), o(r1)], WHITE, [s, 0.25, 0]);
    b.box(s * 1.04, lerp(deck, 0.8) - 0.02, 0.82, 0.2, 0.13, 0.12, WHITE); // retrovisor
    b.box(s * 0.945, 0.82, -0.35, 0.02, 0.04, 0.18, '#dfe2e4'); // maçaneta
    for (const z of [-0.85, 0.75]) b.box(s * 0.938, 0.45, z, 0.012, 0.45, 0.018, DARK); // recorte da porta
    wheel(b, s * 0.83, -AXLE); wheel(b, s * 0.83, AXLE);
  }
  if (kind === 'truck') { for (const x of [-0.86, 0.86]) b.box(x, 0.98, -1.28, 0.12, 0.28, 1.9, WHITE); b.box(0, 0.98, -2.19, 1.7, 0.28, 0.1, WHITE); }
  if (kind === 'sport') { b.box(0, 1.1, -2.05, 1.7, 0.05, 0.28, DARK); for (const x of [-0.6, 0.6]) b.box(x, 0.94, -2.05, 0.06, 0.18, 0.1, DARK); }
  const nose = lerp(deck, 2.2) - 0.2, tail = lerp(deck, -2.2) - 0.2;
  if (!low) { // limpadores, frisos, antena, retrovisor com espelho, escapamento duplo e setas
    for (const x of [-0.35, 0.3]) b.line(x, f0[1] + 0.03, f0[0] - 0.02, x + 0.45, f0[1] + 0.1, f0[0] - 0.12, DARK, 0.012);
    for (const s of [-1, 1]) {
      b.box(s * 0.975, 0.56, 0, 0.025, 0.05, 1.9, DARK); b.box(s * 1.04, lerp(deck, 0.8), 0.755, 0.17, 0.09, 0.012, '#aee0f2');
      b.box(s * 0.74, lerp(deck, 2.15) - 0.18, 2.24, 0.14, 0.07, 0.05, '#ffb52e', { glow: true });
      for (const c of [-AXLE, AXLE]) for (let i = 0; i < 10; i++) { const q = (k) => [s * (lerp(WIDTH, c - Math.cos((k / 10) * Math.PI) * ARCH) + 0.012), 0.36 + Math.sin((k / 10) * Math.PI) * ARCH, c - Math.cos((k / 10) * Math.PI) * ARCH]; const o = (p) => [p[0], p[1] + 0.05, p[2]]; face(b, [q(i), q(i + 1), o(q(i + 1)), o(q(i))], DARK, [s, 0, 0]); }
    }
    for (const s of [-1, 1]) {
      for (const c of [-AXLE, AXLE]) { b.box(s * 0.925, 0.4, c - 0.14, 0.02, 0.13, 0.07, '#d9302a'); } // pinças de freio
      b.box(s * 0.935, 0.27, 0, 0.09, 0.07, 1.82, '#17161b'); b.box(s * 0.985, 0.27, 0, 0.012, 0.018, 1.8, '#dfe2e4'); // saia com friso
      b.box(s * 0.5, nose + 0.02, 2.33, 0.09, 0.07, 0.01, '#ffffff', { glow: true }); b.box(s * 0.37, nose + 0.035, 2.325, 0.08, 0.04, 0.012, '#8a8d91'); // lente do farol
      b.box(s * 0.5, tail + 0.03, -2.292, 0.34, 0.025, 0.012, '#ffb0a0', { glow: true }); b.box(s * 0.25, tail + 0.01, -2.285, 0.07, 0.06, 0.012, '#f4f4f2', { glow: true }); // lanterna e ré
      b.box(s * 0.6, 0.3, 2.3, 0.2, 0.05, 0.012, '#0d0c10'); // entradas de ar
      b.line(s * 0.42, lerp(deck, 1.05) + 0.045, 1.05, s * 0.34, lerp(deck, 2.1) + 0.035, 2.1, '#b9bcc2', 0.006); // vinco do capô
    }
    b.box(0.958, 0.78, -1.05, 0.015, 0.13, 0.15, '#d9dbdf'); // tampa do tanque
    b.box(0, nose + 0.045, 2.33, 0.09, 0.055, 0.01, '#dfe2e4'); // emblema
    b.box(0, tail + 0.02, -2.29, 0.08, 0.07, 0.01, '#dfe2e4');
    if (kind !== 'truck') b.box(0, r1[1] - 0.1, r1[0] - 0.06, 0.3, 0.03, 0.02, '#ff2a2a', { glow: true }); // terceira luz de freio
    if (kind === 'sedan') b.roof(0, r1[1] + 0.06, r1[0] + 0.22, 0.05, 0.11, 0.24, DARK, DARK);
    if (kind === 'truck') { for (let i = -3; i <= 3; i++) b.box(i * 0.22, lerp(deck, -1.3) + 0.04, -1.28, 0.06, 0.02, 1.7, '#8a8d91'); b.box(0, 0.3, -2.33, 0.12, 0.09, 0.16, '#34353c'); for (const x of [-0.7, 0.7]) b.box(x, 1.87, 0.2, 0.06, 0.07, 0.85, DARK); }
    b.line(0.5, lerp(deck, -1.9), -1.9, 0.5, lerp(deck, -1.9) + 0.55, -2.0, DARK, 0.008);
    b.cyl(0.5, 0.26, -2.24, 0.06, 0.06, 0.07, '#8a8d91', 10);
  }
  b.box(0, nose - 0.04, 2.29, 0.62, 0.17, 0.03, '#17161b'); for (let i = 0; i < 3; i++) b.box(0, nose - 0.01 + i * 0.05, 2.31, 0.56, 0.012, 0.01, '#8a8d91');
  for (const x of [-0.5, 0.5]) { b.box(x, nose, 2.28, 0.3, 0.11, 0.05, '#fff3c4', { glow: true }); b.box(x, tail, -2.26, 0.42, 0.1, 0.05, '#ff2a2a', { glow: true }); }
  b.box(0, 0.28, 2.21, 1.44, 0.13, 0.16, DARK); b.box(0, 0.32, -2.19, 1.6, 0.18, 0.14, DARK);
  b.box(0, 0.34, 2.29, 0.46, 0.11, 0.015, '#f4f4f2'); b.box(0, tail - 0.18, -2.27, 0.46, 0.14, 0.015, '#f4f4f2');
  b.cyl(-0.5, 0.26, -2.24, 0.06, 0.06, 0.07, '#8a8d91', 10);
}

export const PROTOS = {
  palm(b) {
    let x = 0, y = 0;
    for (let i = 0; i < 7; i++) { const nx = x + 0.035 * i; for (let k = 0; k < 3; k++) b.cyl(x + ((nx - x) * k) / 3, y + k / 3, 0, 0.29 - i * 0.02 - k * 0.012, 0.23 - i * 0.02, 0.34, (i * 3 + k) % 2 ? TRUNK : '#8a6a4c', 9); x = nx; y += 1; }
    for (let i = 0; i < 9; i++) leaf(b, y, i * 0.7, 3.2 - (i % 3) * 0.35, ['#2f6b4a', '#3f8a55', '#54a060'][i % 3]);
    for (let i = 0; i < 3; i++) b.box(x + Math.cos(i * 2.1) * 0.22, y - 0.3, Math.sin(i * 2.1) * 0.22, 0.24, 0.26, 0.24, '#7c5c43');
  },
  tree(b) {
    b.cyl(0, 0, 0, 0.24, 0.16, 2.2, TRUNK, 6);
    for (const [x, y, z, r, c] of [[0, 1.9, 0, 1.6, '#3f8a55'], [0.9, 2.6, 0.3, 1.1, '#54a060'], [-0.8, 2.7, -0.4, 1.2, '#2f6b4a'], [0.1, 3.3, 0.1, 1.0, '#54a060']]) {
      b.cyl(x, y, z, r * 0.55, r, r * 0.5, c, 8); b.cyl(x, y + r * 0.5, z, r, r * 0.35, r * 0.6, c, 8);
    }
  },
  mangrove(b) {
    for (let i = 0; i < 5; i++) b.line(Math.cos(i * 1.26) * 1.1, 0, Math.sin(i * 1.26) * 1.1, 0, 1.6, 0, TRUNK, 0.07);
    b.cyl(0, 1.4, 0, 0.16, 0.1, 1.4, TRUNK, 5); b.cyl(0, 2.4, 0, 1.0, 1.9, 0.6, '#5a6b45', 8); b.cyl(0, 3.0, 0, 1.9, 0.4, 0.9, '#2f6b4a', 8);
  },
  bush(b) { b.cyl(0, 0, 0, 0.35, 0.65, 0.35, '#2f6b4a', 8); b.cyl(0, 0.35, 0, 0.65, 0.2, 0.4, '#3f8a55', 8); },
  grass(b) { for (let i = 0; i < 6; i++) b.cyl(Math.cos(i * 2.4) * 0.22, 0, Math.sin(i * 2.4) * 0.22, 0.06, 0, 0.3 + (i % 3) * 0.14, ['#54a060', '#87a362', '#a5bd75'][i % 3], 3); },
  lamp(b) {
    b.cyl(0, 0, 0, 0.14, 0.09, 6.2, '#8a8d91', 6);
    b.line(0, 6.1, 0, 0, 6.45, 1.2, '#8a8d91', 0.06);
    b.box(0, 6.3, 1.35, 0.34, 0.14, 0.62, '#8a8d91'); b.box(0, 6.24, 1.4, 0.24, 0.06, 0.4, HEAD, { glow: true });
  },
  hydrant(b) { b.cyl(0, 0, 0, 0.17, 0.15, 0.55, '#c4332b', 8); b.cyl(0, 0.55, 0, 0.19, 0.02, 0.2, '#c4332b', 8); b.box(0, 0.3, 0, 0.46, 0.12, 0.12, '#a82a24'); },
  bench(b) { b.box(0, 0.4, 0, 1.8, 0.1, 0.5, '#9a6b47'); b.box(0, 0.65, -0.24, 1.8, 0.35, 0.07, '#9a6b47'); for (const x of [-0.75, 0.75]) b.box(x, 0, 0, 0.1, 0.4, 0.45, DARK); },
  dumpster(b) { b.box(0, 0.15, 0, 1.8, 1.1, 1.0, '#4f6f73'); b.box(0, 1.25, 0, 1.9, 0.1, 1.1, DARK); },
  umbrella(b) {
    b.cyl(0, 0, 0, 0.04, 0.04, 2.1, WHITE, 4);
    for (let i = 0; i < 8; i++) { const p = (a, r, y) => b.p(Math.cos(a) * r, y, Math.sin(a) * r), a = i * 0.785; b.solid.tri(p(a + 0.785, 1.4, 1.75), p(a, 1.4, 1.75), p(0, 0, 2.35), i % 2 ? '#f4f4f2' : '#d9534f'); b.solid.tri(p(a, 1.4, 1.75), p(a + 0.785, 1.4, 1.75), p(0, 0, 2.3), '#c4332b'); }
    b.box(0.9, 0.12, 0.5, 0.7, 0.1, 1.8, '#27b4c9');
  },
  sedan: (b) => car(b, 'sedan', true), sport: (b) => car(b, 'sport', true), truck: (b) => car(b, 'truck', true),
};

const CARS = { sedan: (b) => car(b, 'sedan'), sport: (b) => car(b, 'sport'), truck: (b) => car(b, 'truck') };
export function buildProto(name, near = true) { const b = new Builder(); ((near && (DETAILED[name] || CARS[name])) || PROTOS[name])(b); if (near) finish(b.solid); return b; }

// ar-condicionado de parede, voltado para +x
function aircon(n, x, y, z) {
  n.box(x + 0.17, y, z, 0.34, 0.5, 0.8, '#c8c6c0'); n.box(x + 0.35, y + 0.08, z - 0.12, 0.02, 0.34, 0.4, '#5d6167');
  for (let i = 0; i < 5; i++) n.box(x + 0.365, y + 0.09 + i * 0.07, z - 0.12, 0.01, 0.015, 0.4, '#c8c6c0');
  n.box(x + 0.1, y - 0.06, z, 0.2, 0.06, 0.6, '#6e6a64'); n.box(x + 0.03, y - 0.9, z + 0.3, 0.04, 0.9, 0.04, '#6e6a64');
}
// ---------- prédios modulares: base + andares repetidos + coroamento ----------
const TRIM = '#f6f2ea', GLASS = '#45627a', STONE = '#8a867f', LIT = ['#ffcf8a', '#ffe2b8', '#aee0f2'];
const slab = (b, x, y, z, w, h, d, c) => b.box(x, y, z, w, h, d, c, { bottom: true });
// retângulo vertical voltado para +z
const pane = (b, x, y, z, w, h, color, glow) => (glow ? b.glow : b.solid).quad(b.p(x - w / 2, y, z), b.p(x + w / 2, y, z), b.p(x + w / 2, y + h, z), b.p(x - w / 2, y + h, z), color);
const faces = (b, w, d, fn) => [0, 1, 2, 3].forEach((dir) => fn(b.at(0, 0, dir), dir & 1 ? d : w, (dir & 1 ? w : d) / 2, dir));

// térreo: loja recuada atrás de colunas, vitrines com caixilho e toldo listrado
function shopFront(b, r, w, d, color) {
  room(b, r, { w: w - 1, d: d - 1, H: 3.8, color, kind: r.pick(['lobby', 'lobby', 'office', 'cafe', 'clothes', 'books', 'pharmacy', 'ramen', 'bar']) });
  const awning = r.pick(PAINT);
  faces(b, w, d, (f, len, half, dir) => {
    const cols = Math.max(2, Math.round(len / 3.4)), step = len / cols, z = half - 0.5;
    for (let i = 0; i <= cols; i++) { if (dir === 0 && i > 0 && i < cols) continue; const x = -len / 2 + 0.2 + (i / cols) * (len - 0.4); f.box(x, 0, half - 0.2, 0.4, 3.8, 0.4, TRIM); f.box(x, 0, half - 0.2, 0.52, 0.55, 0.52, STONE); f.box(x, 3.45, half - 0.2, 0.54, 0.16, 0.54, TRIM); }
    for (let i = 0; i < cols; i++) {
      const x = -len / 2 + (i + 0.5) * step, door = dir === 0 && i === Math.floor(cols / 2);
      if (dir !== 0) pane(f, x, door ? 0.05 : 0.55, z + 0.02, step - 0.6, door ? 2.95 : 2.45, GLASS);
      if (dir !== 0) {
      f.box(x, 0, z + 0.06, step - 0.5, 0.55, 0.12, STONE);
      f.box(x, 3.0, z + 0.07, step - 0.45, 0.12, 0.14, DARK);
      const n = f.fine();
      for (const dx of door ? [-0.02] : [-(step - 0.6) / 4, (step - 0.6) / 4]) n.box(x + dx, 0.55, z + 0.06, 0.07, 2.45, 0.08, DARK);
      }
      if (dir === 0 || (i + dir) % 3 === 0) { // toldo inclinado, listrado
        const stripes = 8, sw = (step - 0.5) / stripes;
        for (let k = 0; k < stripes; k++) {
          const x0 = x - (step - 0.5) / 2 + k * sw, c = k % 2 ? TRIM : awning, q = [f.p(x0, 2.7, half + 0.75), f.p(x0 + sw, 2.7, half + 0.75), f.p(x0 + sw, 3.35, z + 0.15), f.p(x0, 3.35, z + 0.15)];
          f.solid.quad(q[0], q[1], q[2], q[3], c); f.solid.quad(q[3], q[2], q[1], q[0], c);
          f.box(x0 + sw / 2, 2.5, half + 0.75, sw * 0.96, 0.2, 0.03, c);
        }
      }
    }
  });
  slab(b, 0, 3.8, 0, w + 0.7, 0.28, d + 0.7, TRIM); slab(b, 0, 4.08, 0, w + 0.3, 0.14, d + 0.3, STONE);
}

export function tower(b, r, w, d, floors, style, color, cell) {
  const fh = 3.2, neon = r.pick(NEON);
  shopFront(b, r, w, d, color);
  let y = 4.22, cw = w, cd = d;
  const wall = style === 'glass' ? '#c8c6c0' : color, glassy = style === 'glass';
  const step2 = style !== 'deco' && Math.floor(floors * 0.7) && r.chance(0.7) ? Math.floor(floors * 0.7) : -1; // andar do recuo
  for (let f = 0; f < floors; f++) {
    if (f === step2) { // recuo com terraço
      cw -= 2.4; cd -= 2.4;
      faces(b, cw + 2.2, cd + 2.2, (s, len, half) => { s.box(0, y + 1, half - 0.08, len, 0.09, 0.09, DARK); for (let x = -len / 2; x <= len / 2; x += 1.1) s.box(x, y, half - 0.08, 0.06, 1, 0.06, DARK); });
      for (const sx of [-1, 1]) b.item('bush', (sx * cw) / 2 + sx * 0.6, 0, 0.8, null, 0, y);
    }
    b.box(0, y, 0, cw - 0.5, fh, cd - 0.5, GLASS); // miolo de vidro, recuado
    faces(b, cw, cd, (s, len, half, dir) => {
      const cols = Math.max(2, Math.round(len / (glassy ? 1.8 : style === 'office' ? 2.4 : 3.2))), step = len / cols, pier = glassy ? 0.09 : style === 'office' ? 0.75 : 0.95;
      // pilar inteiro de uma vez e peitoril unido à verga do andar de baixo: mesma fachada, muito menos triângulo
      if (f === 0 || f === step2) for (let i = 0; i <= cols; i++) s.box(-len / 2 + (pier / 2) + (i / cols) * (len - pier), y, half - 0.14, pier, fh * ((f === 0 && step2 > 0 ? step2 : floors) - f), 0.3, glassy ? '#dfe2e4' : wall);
      const sill = glassy ? 0.3 : 0.95, head = glassy ? 0.06 : 0.55;
      const joined = f && f !== step2 ? head : 0;
      slab(s, 0, y - joined, half - 0.17, len - 0.1, sill + joined, 0.28, wall);
      if (!glassy) { if (f === floors - 1 || f === step2 - 1) slab(s, 0, y + fh - head, half - 0.17, len - 0.1, head, 0.28, wall); slab(s, 0, y + sill, half - 0.02, len, 0.09, 0.22, TRIM); }
      for (let i = 0; i < cols; i++) {
        const x = -len / 2 + (i + 0.5) * step, gw = step - pier, gh = fh - sill - head;
        if (r.chance(0.24)) pane(s, x, y + sill + 0.09, half - 0.24, gw - 0.08, gh - 0.14, r.pick(LIT), true);
        const n = s.fine(); // caixilho, cortina e ar-condicionado
        pane(n, x, y + sill, half - 0.2, 0.05, gh, glassy ? '#9aa3a8' : TRIM); if (!glassy) pane(n, x, y + sill + gh * 0.62, half - 0.2, gw, 0.05, TRIM);
        if (!glassy && (i * 7 + f * 3 + dir) % 5 === 1) pane(n, x - gw * 0.28, y + sill + 0.1, half - 0.23, gw * 0.3, gh - 0.16, '#ffe2b8');
        if (style === 'office' && (i + f * 5 + dir) % 9 === 2) { n.box(x, y + 0.3, half + 0.16, 0.75, 0.45, 0.34, '#c8c6c0'); n.box(x - 0.1, y + 0.37, half + 0.34, 0.4, 0.31, 0.02, '#5d6167'); }
        if (style === 'deco') { slab(s, x, y + sill + gh, half + 0.2, gw + 0.45, 0.1, 0.55, TRIM); if (dir === 0 && (i === 0 || i === cols - 1)) n.box(x, y + 0.45, half + 0.02, gw * 0.7, 0.07, 0.04, neon); }
      }
      if (style === 'balcony' && !(dir & 1) && f % 1 === 0) { // sacadas corridas com guarda-corpo
        slab(s, 0, y, half + 0.5, len - 0.6, 0.16, 1.1, TRIM);
        s.box(0, y + 1.1, half + 1.01, len - 0.6, 0.07, 0.07, DARK);
        for (let x = -len / 2 + 0.35; x <= len / 2 - 0.3; x += 1.5) s.box(x, y + 0.16, half + 1.01, 0.06, 0.95, 0.06, DARK);
        const n = s.fine(); for (let x = -len / 2 + 0.5; x <= len / 2 - 0.4; x += 0.3) pane(n, x, y + 0.16, half + 1.01, 0.03, 0.95, '#5d6167');
        for (let i = 0; i < cols; i++) if ((i + f * 2) % 3 === 0) { const x = -len / 2 + (i + 0.5) * step; n.box(x, y + 0.16, half + 0.6, 0.36, 0.3, 0.36, '#b05c42'); n.cyl(x, y + 0.46, half + 0.6, 0.24, 0.3, 0.3, '#3f8a55', 9); n.cyl(x, y + 0.76, half + 0.6, 0.3, 0.04, 0.3, '#54a060', 9); }
      }
    });
    slab(b, 0, y + fh - (glassy ? 0.14 : 0), 0, cw + (glassy ? 0.14 : 0.24), 0.14, cd + (glassy ? 0.14 : 0.24), glassy ? '#dfe2e4' : TRIM);
    y += fh;
  }
  // coroamento: cornija em degraus e platibanda
  slab(b, 0, y, 0, cw + 0.5, 0.3, cd + 0.5, TRIM); slab(b, 0, y + 0.3, 0, cw + 0.9, 0.18, cd + 0.9, TRIM);
  b.box(0, y + 0.48, 0, cw + 0.2, 0.12, cd + 0.2, STONE);
  faces(b, cw + 0.4, cd + 0.4, (s, len, half) => { s.box(0, y + 0.48, half - 0.12, len, 0.9, 0.24, wall); s.box(0, y + 1.38, half - 0.12, len + 0.08, 0.12, 0.36, TRIM); const n = s.fine(); for (let x = -len / 2 + 0.4; x < len / 2; x += 0.8) n.box(x, y - 0.22, half - 0.05, 0.22, 0.22, 0.34, TRIM); });
  y += 0.6;
  b.collide(0, 4, 0, cw, y - 3.2, cd);
  const n = b.fine();
  b.box(-cw / 4, y, -cd / 6, 2.4, 1.6, 2, '#c8c6c0'); slab(b, -cw / 4, y + 1.6, -cd / 6, 2.7, 0.15, 2.3, STONE); // casa de máquinas
  if (glassy) { b.box(0, y, 0, cw * 0.55, 2.4, cd * 0.55, '#9aa3a8'); b.box(0, y + 2.4, 0, cw * 0.3, 1.4, cd * 0.3, '#dfe2e4'); b.cyl(0, y + 3.8, 0, 0.22, 0.05, 7, '#8a8d91', 8); b.box(0, y + 10.8, 0, 0.3, 0.3, 0.3, '#ff2a2a', { glow: true }); }
  else { // caixa-d'água de madeira sobre pés
    b.cyl(cw / 4, y + 1.6, cd / 5, 1.15, 1.15, 1.8, '#8b6f57', 16); b.cyl(cw / 4, y + 3.4, cd / 5, 1.3, 0.08, 0.8, '#5a3e3a', 16);
    for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) b.box(cw / 4 + x, y, cd / 5 + z, 0.14, 1.6, 0.14, DARK);
    for (const h of [1.85, 2.5, 3.1]) n.cyl(cw / 4, y + h, cd / 5, 1.18, 1.18, 0.07, DARK, 16);
  }
  n.box(0, y, cd / 4, cw * 0.45, 0.3, 0.3, '#9aa3a8'); for (const x of [-0.9, 0.9]) { n.box(x, y, cd / 4 - 1, 0.9, 0.6, 0.9, '#c8c6c0'); n.cyl(x, y + 0.6, cd / 4 - 1, 0.32, 0.32, 0.12, '#5d6167', 14); }
  if (style === 'deco') { // aleta central em degraus, com neon e letreiro
    slab(b, 0, 4.22, d / 2 + 0.3, 1.1, y - 3, 0.6, TRIM); slab(b, 0, y + 1.22, d / 2 + 0.2, 0.7, 1.2, 0.45, TRIM); slab(b, 0, y + 2.42, d / 2 + 0.1, 0.3, 1, 0.3, neon);
    for (const x of [-0.6, 0.6]) b.box(x, 4.3, d / 2 + 0.58, 0.09, y - 3.4, 0.07, neon, { glow: true });
    for (const s of [-1, 1]) b.box(0, y + 0.9, (s * (cd + 0.66)) / 2, cw + 0.5, 0.1, 0.1, neon, { glow: true });
    for (let k = 0; k < 3; k++) for (const x of [-w / 2 + 1, w / 2 - 1]) b.box(x, y + 0.55 + k * 0.22, d / 2 + 0.22, 1.2, 0.09, 0.08, neon);
    b.at(0, d / 2 + 0.7).plate(0, y + 0.2, 0, Math.min(w * 0.7, 6), 1.2, horizontal(r.pick([0, 4, 7])));
  }
  b.plate(0, 3.35, d / 2 + 0.42, Math.min(w * 0.55, 5), 0.8, horizontal(r.pick([1, 2, 3, 5])));
  if (r.chance(0.5)) { const x = r.pick([-1, 1]) * (w / 2 - 0.2); b.box(x, 4.6, d / 2 + 0.9, 0.14, 4, 1.1, DARK, { bottom: true }); const id = r.int(0, 7); for (const [dx, dir] of [[0.09, 1], [-0.09, 3]]) b.at(x + dx, d / 2 + 0.9, dir).plate(0, 4.65, 0, 1, 3.9, vertical(id)); n.box(x, 8.4, d / 2 + 0.3, 0.08, 0.08, 0.7, DARK); n.box(x, 4.8, d / 2 + 0.3, 0.08, 0.08, 0.7, DARK); }
}

// janela de casa com profundidade: vidro, moldura saliente, peitoril, travessas e venezianas
function sash(b, r, x, y, z, w, h, shutter) {
  pane(b, x, y, z + 0.02, w, h, GLASS);
  if (r.chance(0.3)) pane(b, x, y + 0.04, z + 0.03, w - 0.1, h - 0.08, '#ffcf8a', true);
  for (const s of [-1, 1]) b.box(x + s * (w / 2 + 0.06), y - 0.04, z + 0.08, 0.12, h + 0.1, 0.16, TRIM);
  slab(b, x, y + h, z + 0.11, w + 0.34, 0.14, 0.24, TRIM); slab(b, x, y - 0.14, z + 0.13, w + 0.36, 0.11, 0.28, TRIM);
  const n = b.fine();
  n.box(x, y, z + 0.06, 0.05, h, 0.05, TRIM); n.box(x, y + h * 0.55, z + 0.065, w, 0.05, 0.05, TRIM);
  if (shutter) for (const s of [-1, 1]) { const sx = x + s * (w / 2 + 0.38); b.box(sx, y, z + 0.06, 0.44, h, 0.08, shutter); for (let k = 1; k < 8; k++) n.box(sx, y + (k * h) / 8, z + 0.11, 0.36, 0.035, 0.03, DARK); }
}
// telhado de quatro águas com beiral e cumeeira
function hip(b, y, w, rise, d, color) {
  const hw = w / 2, hd = d / 2, ridge = Math.max(0.2, hw - hd), p = (x, h, z) => b.p(x, y + h, z);
  const a = p(-hw, 0, -hd), c = p(hw, 0, -hd), e = p(hw, 0, hd), g = p(-hw, 0, hd), r0 = p(-ridge, rise, 0), r1 = p(ridge, rise, 0);
  b.solid.quad(g, e, r1, r0, color); b.solid.quad(c, a, r0, r1, color); b.solid.tri(e, c, r1, color); b.solid.tri(a, g, r0, color);
  b.solid.quad(a, c, e, g, TRIM);
  for (const [s, u] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.line(s * hw, y + 0.02, u * hd, s * ridge, y + rise + 0.02, 0, '#4c3a30', 0.07);
  b.box(0, y + rise - 0.04, 0, ridge * 2 + 0.2, 0.13, 0.22, '#4c3a30');
  const n = b.fine(); for (let i = 1; i < 7; i++) { const t = i / 7, x = hw - (hw - ridge) * t, z = hd * (1 - t); for (const s of [-1, 1]) { n.box(0, y + rise * t, s * z, x * 2, 0.05, 0.07, color); n.box(s * x, y + rise * t, 0, 0.07, 0.05, z * 2, color); } }
}

export function house(b, r, w, d, cell) {
  const kind = r.int(0, 3), floors = kind === 0 || kind === 3 ? 2 : 1, h = floors * 2.9 + 0.35, color = r.pick(PASTEL);
  const tile = r.pick(['#7a4b3a', '#5a3e3a', '#44484f', '#3d4a5c']), shutter = r.pick(['#3d4a5c', '#2f4f4f', '#8c3b2e', '#6b5b73']);
  slab(b, 0, 0, 0, w + 0.2, 0.35, d + 0.2, STONE);
  b.box(0, 0.35, 0, w, h - 0.35, d, color);
  b.collide(0, 0, 0, w, h, d);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box(x, 0.35, z, 0.24, h - 0.35, 0.24, TRIM); // cunhais
  for (let f = 1; f < floors; f++) slab(b, 0, f * 2.9 + 0.2, 0, w + 0.22, 0.2, d + 0.22, TRIM);
  const door = -w / 2 + 1.3;
  faces(b, w, d, (s, len, half, dir) => {
    for (let f = 0; f < floors; f++) {
      const cols = Math.max(1, Math.floor((len - (dir === 0 && !f ? 2.2 : 0.4)) / 2.2)), from = -len / 2 + (dir === 0 && !f ? 2.2 : 0.2), step = (len / 2 - 0.2 - from) / cols;
      for (let i = 0; i < cols; i++) sash(s, r, from + (i + 0.5) * step, f * 2.9 + 1.15, half, kind === 2 ? 1.6 : 1.05, 1.35, kind !== 2 && dir === 0 ? shutter : null);
    }
  });
  // porta com moldura, degraus e maçaneta
  b.box(door, 0.35, d / 2 + 0.04, 1.15, 2.2, 0.1, '#6e4b37'); for (const s of [-1, 1]) b.box(door + s * 0.66, 0.35, d / 2 + 0.09, 0.14, 2.35, 0.18, TRIM);
  slab(b, door, 2.6, d / 2 + 0.12, 1.55, 0.16, 0.26, TRIM);
  const near = b.fine();
  for (const y of [0.55, 1.5]) for (const x of [-0.25, 0.25]) near.box(door + x, y, d / 2 + 0.095, 0.36, 0.75, 0.03, '#5a3e3a');
  near.box(door + 0.42, 1.35, d / 2 + 0.13, 0.08, 0.08, 0.08, '#ffd24a'); near.box(door + 0.95, 2.0, d / 2 + 0.1, 0.13, 0.22, 0.12, DARK); near.box(door + 0.95, 2.03, d / 2 + 0.17, 0.08, 0.14, 0.04, '#ffcf8a', { glow: true });
  b.box(door, 0, d / 2 + 0.75, 1.7, 0.18, 0.55, STONE); b.box(door, 0, d / 2 + 0.35, 1.9, 0.34, 0.5, STONE);
  if (kind === 1) { // bangalô: varanda na frente toda, com colunas e guarda-corpo
    slab(b, 0, 0.1, d / 2 + 0.95, w + 0.3, 0.25, 1.9, '#9a6b47');
    for (const x of [-w / 2, -w / 2 + 2.3, w / 6, w / 2]) { b.cyl(x, 0.35, d / 2 + 1.75, 0.13, 0.1, 2.4, TRIM, 14); b.box(x, 0.35, d / 2 + 1.75, 0.32, 0.18, 0.32, TRIM); b.box(x, 2.6, d / 2 + 1.75, 0.3, 0.15, 0.3, TRIM); }
    slab(b, 0, 2.75, d / 2 + 0.98, w + 0.5, 0.16, 2.1, tile); b.box(0, 2.91, d / 2 + 0.7, w + 0.2, 0.14, 1.4, tile);
    b.box((-w / 2 + 2.3 + w / 2) / 2, 1.2, d / 2 + 1.75, w - 2.3, 0.08, 0.1, TRIM); for (let x = -w / 2 + 2.6; x < w / 2; x += 0.3) near.box(x, 0.35, d / 2 + 1.75, 0.06, 0.86, 0.06, TRIM);
  } else { slab(b, door, 2.85, d / 2 + 0.65, 2, 0.14, 1.3, tile); for (const x of [-0.85, 0.85]) b.box(door + x, 0.35, d / 2 + 1.2, 0.13, 2.5, 0.13, TRIM); }
  if (kind === 3) { // sacada sobre a entrada da sala
    slab(b, w / 5, 2.95, d / 2 + 0.6, w / 2, 0.18, 1.2, TRIM); b.box(w / 5, 4.1, d / 2 + 1.18, w / 2, 0.08, 0.08, DARK);
    for (let x = 0; x <= w / 2; x += 0.22) near.box(w / 5 - w / 4 + x, 3.13, d / 2 + 1.18, 0.035, 0.98, 0.035, DARK);
  }
  if (kind === 2) { // moderna: laje reta, faixa de madeira e pergolado
    slab(b, 0, h, 0, w + 0.8, 0.26, d + 0.8, TRIM); b.box(0, h + 0.26, 0, w + 0.4, 0.3, d + 0.4, color); b.box(0, h + 0.56, 0, w + 0.55, 0.08, d + 0.55, STONE);
    for (let i = 0; i < 9; i++) b.box(w / 2 - 0.25 - i * 0.2, 0.35, d / 2 + 0.07, 0.11, h - 0.35, 0.12, '#9a6b47');
    b.box(-w / 4, h + 0.56, -d / 5, 1.6, 0.8, 1.4, '#c8c6c0');
    for (let i = 0; i < 7; i++) slab(b, w / 2 + 1.6, 2.75, -2.2 + i * 0.7, 3.2, 0.1, 0.14, '#9a6b47'); for (const z of [-2.2, 2]) b.box(w / 2 + 3.1, 0, z, 0.14, 2.75, 0.14, '#9a6b47');
  } else {
    const rise = r.range(1.4, 2.2);
    if (kind === 0) { b.roof(0, h, 0, w + 0.9, rise, d + 0.9, tile, color); for (const s of [-1, 1]) { b.line(s * (w / 2 + 0.46), h, -d / 2 - 0.45, s * (w / 2 + 0.46), h + rise, 0, TRIM, 0.09); b.line(s * (w / 2 + 0.46), h + rise, 0, s * (w / 2 + 0.46), h, d / 2 + 0.45, TRIM, 0.09); }
      slab(b, w / 5, h + rise * 0.3, d / 4, 1.4, 0.9, 1.1, color); b.at(w / 5, d / 4).roof(0, h + rise * 0.3 + 0.9, 0, 1.7, 0.55, 1.4, tile, color); pane(b, w / 5, h + rise * 0.3 + 0.2, d / 4 + 0.57, 0.8, 0.6, GLASS); // água-furtada
    } else hip(b, h, w + 0.9, rise, d + 0.9, tile);
    b.box(-w / 4, h, -d / 5, 0.65, rise + 0.5, 0.65, '#8b5a48'); b.box(-w / 4, h + rise + 0.5, -d / 5, 0.85, 0.16, 0.85, '#4c3a30'); b.box(-w / 4, h + rise + 0.66, -d / 5, 0.3, 0.3, 0.3, DARK);
    for (const s of [-1, 1]) b.box(0, h - 0.12, s * (d / 2 + 0.48), w + 1, 0.12, 0.13, '#dfe2e4');
  }
  near.box(w / 2 + 0.1, 0, -d / 2 + 0.2, 0.1, h, 0.1, '#dfe2e4');
  aircon(near, w / 2 + 0.05, 1.0, d / 4);
  // garagem lateral, cerca e jardim
  if (kind === 0 || kind === 3) { b.box(w / 2 + 1.65, 0, -0.4, 3.1, 2.6, d - 0.8, color, { solid: true }); slab(b, w / 2 + 1.65, 2.6, -0.3, 3.4, 0.22, d - 0.4, TRIM); const z = d / 2 - 0.77; for (let k = 0; k < 6; k++) b.box(w / 2 + 1.65, 0.05 + k * 0.37, z, 2.5, 0.33, 0.06, '#dfe2e4'); }
  b.box(w / 2 + 1.6, 0, d / 2 + 1, 3, 0.05, 2.8, '#b4aea4');
  for (let x = -w / 2 + 2.4; x <= w / 2; x += 0.3) { near.box(x, 0, d / 2 + 2.4, 0.1, 0.75, 0.05, TRIM); }
  for (const y of [0.2, 0.55]) b.box(1.2, y, d / 2 + 2.37, w - 2.4, 0.07, 0.04, TRIM);
  for (let x = -w / 2 + 2.9; x < w / 2; x += 1.3) b.item('bush', x, d / 2 + 0.55, 0.6);
}

export function shack(b, r, cell) {
  const w = r.range(4, 5.5), d = r.range(3, 4), color = r.pick(['#8b6f57', '#6f7f8a', '#9aa3a8', '#7d8a80']);
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) b.box(x, 0, z, 0.22, 0.7, 0.22, TRUNK);
  b.box(0, 0.6, 0.5, w + 0.4, 0.16, d + 1.4, '#8a6a4c', { solid: true });
  b.band(0, 0.76, 0, w, 2.3, d, STRIP.metal, color, cell);
  b.collide(0, 0.76, 0, w, 2.3, d);
  b.roof(0, 3.06, 0, w + 0.7, 0.8, d + 0.9, '#8a4f32', color);
  b.box(0, 0.76, d / 2 + 0.02, 1, 1.9, 0.08, '#4c3a30');
  b.box(1.4, 1.6, d / 2 + 0.04, 0.9, 0.7, 0.05, '#ffcf8a', { glow: true });
  const n = b.fine(); // chapa ondulada, moldura, guarda-corpo, tambor e balde
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.3) if (Math.abs(x) > 0.55 && Math.abs(x - 1.4) > 0.55) n.box(x, 0.78, d / 2 + 0.03, 0.09, 2.26, 0.05, color);
  for (let z = -d / 2 + 0.15; z < d / 2; z += 0.3) for (const s of [-1, 1]) n.box(s * (w / 2 + 0.02), 0.78, z, 0.05, 2.26, 0.09, color);
  for (const y of [1.55, 1.95, 2.3]) n.box(1.4, y, d / 2 + 0.08, 1.02, 0.06, 0.06, TRUNK); for (const x of [0.92, 1.4, 1.88]) n.box(x, 1.55, d / 2 + 0.08, 0.06, 0.81, 0.06, TRUNK);
  for (let x = 0.9; x <= w / 2; x += 0.55) n.box(x, 0.76, d / 2 + 1.1, 0.08, 0.9, 0.08, TRUNK); n.box((0.9 + w / 2) / 2, 1.66, d / 2 + 1.1, w / 2 - 0.8, 0.08, 0.1, TRUNK);
  n.cyl(-w / 2 + 0.5, 0.76, d / 2 + 0.6, 0.32, 0.32, 0.9, '#4f6f73', 14); for (const y of [1.0, 1.4]) n.cyl(-w / 2 + 0.5, y, d / 2 + 0.6, 0.34, 0.34, 0.05, '#34353c', 14);
  n.cyl(-0.85, 0.76, d / 2 + 0.35, 0.15, 0.2, 0.32, '#9aa3a8', 12);
  n.line(0.75, 3.0, d / 2 + 0.55, 0.75, 2.5, d / 2 + 0.55, DARK, 0.012); n.cyl(0.75, 2.24, d / 2 + 0.55, 0.11, 0.11, 0.04, DARK, 12); n.box(0.75, 2.28, d / 2 + 0.55, 0.13, 0.17, 0.13, '#ffcf8a', { glow: true }); n.cyl(0.75, 2.45, d / 2 + 0.55, 0.13, 0.02, 0.09, DARK, 12);
  for (const [x, y, s] of [[w / 2 - 0.45, 0.76, 0.5], [w / 2 - 0.4, 1.26, 0.36]]) { n.box(x, y, d / 2 + 0.4, s, s, s, '#9a6b47'); for (const dy of [0.03, s - 0.07]) n.box(x, y + dy, d / 2 + 0.4, s + 0.03, 0.04, s + 0.03, '#6e4b37'); }
  n.line(-w / 2 - 0.1, 0.8, -0.3, -w / 2 - 0.1, 2.7, 0.5, '#8a6a4c', 0.035); n.box(-w / 2 - 0.1, 2.65, 0.52, 0.05, 0.5, 0.24, '#d9534f');
  for (let i = 0; i < 12; i++) n.cyl(-0.95 + Math.cos(i) * 0.04, 0.76 + i * 0.012, d / 2 + 0.95, 0.22 - (i % 3) * 0.03, 0.2 - (i % 3) * 0.03, 0.014, '#c9b79c', 14);
  for (let i = 0; i < 4; i++) n.box(0, 0.45 - i * 0.14, d / 2 + 1.35 + i * 0.22, 1.1, 0.1, 0.24, '#8a6a4c');
}


// Materiais usados pelos pools de veículos (as cores individuais vêm do instanceColor).
export const VEHICLE_MATERIAL_PRESETS = Object.freeze({ sedan: 'carPaint', sport: 'carPearl', truck: 'carPaint' });
