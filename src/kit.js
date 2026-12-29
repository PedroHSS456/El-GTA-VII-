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

// sacada com laje, grade de balaústres e corrimão
function balcony(n, x, y, z, w) {
  n.box(x, y, z + 0.4, w, 0.14, 0.8, '#f6f2ea'); n.box(x, y + 1.02, z + 0.77, w, 0.06, 0.07, DARK);
  for (let i = 0; i <= w / 0.22; i++) n.box(x - w / 2 + 0.04 + i * 0.22, y + 0.14, z + 0.77, 0.03, 0.9, 0.03, DARK);
  for (const sx of [-w / 2 + 0.03, w / 2 - 0.03]) n.box(x + sx, y + 1.02, z + 0.4, 0.06, 0.06, 0.8, DARK);
  n.box(x + w / 2 - 0.3, y + 0.14, z + 0.35, 0.3, 0.26, 0.3, '#b05c42'); n.box(x + w / 2 - 0.3, y + 0.4, z + 0.35, 0.42, 0.3, 0.42, '#3f8a55');
}
// ar-condicionado de parede, voltado para +x
function aircon(n, x, y, z) {
  n.box(x + 0.17, y, z, 0.34, 0.5, 0.8, '#c8c6c0'); n.box(x + 0.35, y + 0.08, z - 0.12, 0.02, 0.34, 0.4, '#5d6167');
  for (let i = 0; i < 5; i++) n.box(x + 0.365, y + 0.09 + i * 0.07, z - 0.12, 0.01, 0.015, 0.4, '#c8c6c0');
  n.box(x + 0.1, y - 0.06, z, 0.2, 0.06, 0.6, '#6e6a64'); n.box(x + 0.03, y - 0.9, z + 0.3, 0.04, 0.9, 0.04, '#6e6a64');
}
// vitrine e porta de vidro com moldura
function entrance(n, z) {
  for (const x of [-0.72, 0, 0.72]) n.box(x, 0, z + 0.08, 0.07, 2.5, 0.1, '#dfe2e4');
  n.box(0, 2.45, z + 0.08, 1.5, 0.09, 0.12, '#dfe2e4'); n.box(0, 0.02, z + 0.35, 1.7, 0.08, 0.7, '#b4aea4');
  for (const x of [-0.1, 0.1]) n.box(x, 0.95, z + 0.16, 0.035, 0.45, 0.05, '#d8c27a');
  for (const x of [-1.25, 1.25]) { n.box(x, 0, z + 0.45, 0.5, 0.45, 0.5, '#b05c42'); n.cyl(x, 0.45, z + 0.45, 0.2, 0.34, 0.35, '#2f6b4a', 9); n.cyl(x, 0.8, z + 0.45, 0.34, 0.05, 0.45, '#3f8a55', 9); }
}

// ---------- prédios modulares: base + andares repetidos + coroamento ----------
export function tower(b, r, w, d, floors, style, color, cell) {
  b.band(0, 0, 0, w, 3.8, d, STRIP.shop, r.pick(PASTEL), cell);
  b.box(0, 3.8, 0, w + 1, 0.22, d + 1, '#f6f2ea');
  const fh = 3.2, neon = r.pick(NEON);
  let y = 4, cw = w, cd = d;
  for (let f = 0; f < floors; f++) {
    if (style !== 'deco' && f && f === Math.floor(floors * 0.7) && r.chance(0.6)) { b.box(0, y, 0, cw + 0.3, 0.25, cd + 0.3, '#f6f2ea'); cw -= 2; cd -= 2; }
    b.band(0, y, 0, cw, fh, cd, STRIP[style], color, cell);
    const near = b.fine(); // relevo que só é desenhado de perto
    near.box(0, y + fh - 0.14, 0, cw + 0.34, 0.14, cd + 0.34, '#e6e1d8');
    for (const x of [-cw / 2, cw / 2]) for (const z of [-cd / 2, cd / 2]) near.box(x, y, z, 0.34, fh - 0.14, 0.34, '#f6f2ea');
    if (style !== 'glass') for (let x = -cw / 2 + 2; x < cw / 2 - 1; x += 2.67) if (r.chance(0.16)) { near.box(x, y + 0.45, cd / 2 + 0.22, 0.7, 0.42, 0.44, '#c8c6c0'); near.box(x, y + 0.53, cd / 2 + 0.45, 0.5, 0.26, 0.02, '#4a4b52'); }
    if (style === 'balcony') { near.box(0, y + 1.1, cd / 2 + 0.87, cw, 0.07, 0.07, '#8a8d91'); for (let x = -cw / 2; x <= cw / 2; x += 0.8) near.box(x, y + 0.16, cd / 2 + 0.87, 0.05, 0.96, 0.05, '#8a8d91'); }
    if (style === 'balcony' || style === 'deco') b.box(0, y, cd / 2 + 0.45, style === 'deco' ? cw * 0.5 : cw, 0.16, 0.9, '#f6f2ea');
    y += fh;
  }
  b.band(0, y, 0, cw + 0.4, 1.4, cd + 0.4, STRIP.crown, color, cell);
  b.box(0, y + 1.4, 0, cw + 0.4, 0.1, cd + 0.4, '#8a8d91');
  b.collide(0, 0, 0, w, 4, d); b.collide(0, 4, 0, cw, y - 2.6, cd);
  b.box(-cw / 4, y + 1.5, -cd / 6, 1.8, 0.9, 1.4, '#c8c6c0');
  // caixa d'água e cano de descida
  b.cyl(cw / 4, y + 2.3, cd / 5, 1, 1, 1.5, '#8b6f57', 12); b.cyl(cw / 4, y + 3.8, cd / 5, 1.08, 0.08, 0.6, '#5a3e3a', 12);
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.box(cw / 4 + x, y + 1.4, cd / 5 + z, 0.1, 0.9, 0.1, DARK);
  const n = b.fine();
  n.box(w / 2 + 0.12, 0, -d / 2 + 0.5, 0.16, 3.8, 0.16, '#6e6a64');
  entrance(n, d / 2);
  const low = Math.min(floors, Math.floor(floors * 0.7) || 1); // andares antes do recuo
  for (let f = 0; f < low; f++) {
    const fy = 4 + f * fh;
    n.box(0, fy - 0.08, 0, w + 0.24, 0.16, d + 0.24, '#f6f2ea'); // cornija
    if (style !== 'glass' && f % 2 === 0) for (const x of [-w / 4, w / 4]) if (style !== 'deco' || Math.abs(x) > 1.6) balcony(n, x, fy + 0.05, d / 2, Math.min(2.4, w / 3));
    if ((f * 7 + Math.round(w)) % 3 === 0) aircon(n, w / 2, fy + 0.7, ((f % 3) - 1) * d * 0.22);
  }
  // relevo da fachada: peitoris por andar e pilares entre os vãos
  let top = 4 + low * fh;
  for (let f = 0; f < low; f++) { const fy = 4 + f * fh; for (const [z, len] of [[d / 2 + 0.07, w], [-d / 2 - 0.07, w]]) n.box(0, fy + 0.66, z, len, 0.09, 0.16, '#e6e1d8'); for (const x of [-w / 2 - 0.07, w / 2 + 0.07]) n.box(x, fy + 0.66, 0, 0.16, 0.09, d, '#e6e1d8'); }
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.max(2, Math.round(w / 4))) { n.box(x, 4, d / 2 + 0.06, 0.22, top - 4, 0.14, '#f6f2ea'); n.box(x, 0, d / 2 + 0.09, 0.34, 3.8, 0.2, '#d7d5cf'); n.box(x, 0, d / 2 + 0.1, 0.42, 0.4, 0.24, '#8a867f'); }
  for (const x of [-1.05, 1.05]) { n.box(x, 2.15, d / 2 + 0.16, 0.14, 0.26, 0.14, DARK); n.box(x, 2.19, d / 2 + 0.25, 0.09, 0.17, 0.05, '#ffcf8a', { glow: true }); }
  n.box(1.65, 1.3, d / 2 + 0.12, 0.2, 0.32, 0.05, '#9aa3a8'); for (let i = 0; i < 4; i++) n.box(1.65, 1.36 + i * 0.06, d / 2 + 0.15, 0.1, 0.025, 0.012, DARK);
  n.cyl(w / 2 - 0.7, 0, d / 2 + 0.5, 0.25, 0.3, 0.8, '#4f6f73', 14); n.cyl(w / 2 - 0.7, 0.8, d / 2 + 0.5, 0.32, 0.12, 0.14, DARK, 14);
  // telhado: ventiladores, dutos e antena
  for (const x of [-0.45, 0.45]) n.cyl(-cw / 4 + x, y + 2.4, -cd / 6, 0.34, 0.34, 0.1, '#5d6167', 12);
  n.box(0, y + 1.5, cd / 4, cw * 0.5, 0.22, 0.22, '#9aa3a8'); n.box(cw * 0.25, y + 1.5, cd / 4 - 0.6, 0.22, 0.22, 1.3, '#9aa3a8');
  n.box(-cw / 3, y + 1.4, cd / 4, 0.05, 2, 0.05, DARK); for (let i = 0; i < 3; i++) n.box(-cw / 3, y + 2.6 + i * 0.3, cd / 4, 0.8 - i * 0.18, 0.03, 0.03, DARK);
  if (style === 'deco') {
    b.box(0, 3.8, d / 2 + 0.2, 0.8, y - 1.2, 0.45, '#f6f2ea');
    for (const x of [-0.46, 0.46]) b.box(x, 4, d / 2 + 0.42, 0.08, y - 1.6, 0.06, neon, { glow: true });
    for (const s of [-1, 1]) b.box(0, y + 1.3, (s * (cd + 0.4)) / 2, cw + 0.4, 0.09, 0.09, neon, { glow: true });
    b.at(0, d / 2 + 0.5).plate(0, y + 1.6, 0, Math.min(w * 0.8, 6), 1.3, horizontal(r.pick([0, 4, 7])));
  } else if (floors > 6) { b.box(0, y + 1.5, 0, 0.14, 5, 0.14, DARK); b.box(0, y + 6.5, 0, 0.22, 0.22, 0.22, '#ff2a2a', { glow: true }); }
  // toldo e letreiro da loja
  b.box(0, 3.0, d / 2 + 0.55, w * 0.6, 0.14, 1.1, r.pick(PAINT));
  b.plate(0, 3.2, d / 2 + 1.12, Math.min(w * 0.55, 5), 0.85, horizontal(r.pick([1, 2, 3, 5])));
  if (r.chance(0.5)) { const x = r.pick([-1, 1]) * (w / 2 - 0.2); b.box(x, 4.4, d / 2 + 0.7, 0.14, 4, 1.1, DARK); const id = r.int(0, 7); for (const [dx, dir] of [[0.09, 1], [-0.09, 3]]) b.at(x + dx, d / 2 + 0.7, dir).plate(0, 4.45, 0, 1, 3.9, vertical(id)); }
}

export function house(b, r, w, d, cell) {
  const floors = r.chance(0.4) ? 2 : 1, h = floors * 2.9, color = r.pick(PASTEL);
  for (let f = 0; f < floors; f++) b.band(0, f * 2.9, 0, w, 2.9, d, STRIP.home, color, cell);
  b.collide(0, 0, 0, w, h, d);
  const rise = r.range(1, 1.7), tile = r.pick(['#7a4b3a', '#5a3e3a', '#44484f', '#3d4a5c']), half = (d + 0.9) / 2;
  b.roof(0, h, 0, w + 0.9, rise, d + 0.9, tile, color);
  const top = b.fine(); // fiadas de telha, cumeeira, calha e cano
  for (const s of [-1, 1]) { // telhas-canal descendo a água
    const len = Math.hypot(rise, half), cols = Math.round((w + 0.9) / 0.3);
    for (let i = 0; i <= cols; i++) {
      const x = -(w + 0.9) / 2 + (i / cols) * (w + 0.9);
      top.shape(new THREE.CylinderGeometry(0.062, 0.072, len, 8, 1, true, -1.6, 3.2).rotateX(Math.PI / 2).rotateX(s * Math.atan2(rise, half)).translate(x, h + rise / 2 + 0.012, (s * half) / 2), tile, { two: true });
    }
    for (let i = 1; i < 8; i++) top.box(0, h + rise * (1 - i / 8) + 0.02, s * half * (i / 8), w + 0.94, 0.045, 0.05, tile);
  }
  top.box(0, h + rise - 0.03, 0, w + 1, 0.12, 0.24, '#4c3a30');
  for (const s of [-1, 1]) top.box(0, h - 0.1, s * (half + 0.04), w + 1, 0.11, 0.13, '#dfe2e4');
  top.box(w / 2 + 0.1, 0, -d / 2 + 0.2, 0.1, h, 0.1, '#dfe2e4');
  aircon(top, w / 2, 0.9, d / 6);
  b.box(-w / 2 + 1.3, 0, d / 2 + 0.02, 1.2, 2.2, 0.1, '#6e4b37');
  const near = b.fine();
  near.box(-w / 2 + 1.72, 1.05, d / 2 + 0.1, 0.08, 0.08, 0.08, '#ffd24a'); near.box(-w / 2 + 1.3, 0, d / 2 + 0.55, 1.8, 0.16, 0.9, '#b4aea4');
  for (const x of [-w / 2 + 0.4, -w / 2 + 2.2]) near.box(x, 0, d / 2 + 1.1, 0.12, 2.35, 0.12, '#f6f2ea');
  for (let f = 0; f < floors; f++) for (let x = 0.2; x < w / 2; x += 2) { const y = f * 2.9 + 0.75; near.box(x, y, d / 2 + 0.1, 1.3, 0.09, 0.22, '#f6f2ea'); near.box(x, y + 1.45, d / 2 + 0.08, 1.3, 0.1, 0.18, '#f6f2ea'); for (const sx of [-0.74, 0.74]) near.box(x + sx, y + 0.09, d / 2 + 0.05, 0.18, 1.36, 0.08, '#3d4a5c'); }
  for (let f = 0; f < floors; f++) for (let x = 0.2; x < w / 2; x += 2) { // floreiras
    near.box(x, f * 2.9 + 0.5, d / 2 + 0.22, 1.2, 0.2, 0.24, '#6e4b37');
    for (let i = 0; i < 5; i++) { near.box(x - 0.48 + i * 0.24, f * 2.9 + 0.7, d / 2 + 0.22, 0.2, 0.12, 0.18, '#3f8a55'); near.box(x - 0.48 + i * 0.24, f * 2.9 + 0.82, d / 2 + 0.24, 0.07, 0.07, 0.07, ['#ff5c8a', '#ffd24a', '#f4f4f2'][i % 3]); }
  }
  for (let f = 0; f < floors; f++) for (let x = 0.2; x < w / 2; x += 2) { // vidraça com caixilho e cortinas
    const y = f * 2.9 + 0.84;
    near.box(x, y, d / 2 + 0.035, 1.24, 1.34, 0.02, '#45627a');
    for (const dx of [-0.6, 0, 0.6]) near.box(x + dx, y, d / 2 + 0.06, 0.05, 1.34, 0.03, '#f6f2ea'); for (const dy of [0, 0.66, 1.29]) near.box(x, y + dy, d / 2 + 0.065, 1.24, 0.05, 0.03, '#f6f2ea');
    for (const dx of [-0.46, 0.46]) near.box(x + dx, y + 0.05, d / 2 + 0.05, 0.22, 1.22, 0.012, '#ffe2b8');
  }
  near.box(-w / 2 + 0.5, 1.75, d / 2 + 0.1, 0.13, 0.22, 0.12, DARK); near.box(-w / 2 + 0.5, 1.78, d / 2 + 0.17, 0.08, 0.14, 0.04, '#ffcf8a', { glow: true });
  near.box(-w / 2 + 2.05, 1.25, d / 2 + 0.06, 0.07, 0.12, 0.04, '#dfe2e4');
  for (let x = -w / 2 + 3; x <= w / 2 + 0.3; x += 0.26) { near.box(x, 0, d / 2 + 1.6, 0.09, 0.72, 0.04, '#f6f2ea'); near.roof(x, 0.72, d / 2 + 1.6, 0.09, 0.09, 0.04, '#f6f2ea', '#f6f2ea'); }
  for (const y of [0.2, 0.54]) near.box((-w / 2 + 3 + w / 2 + 0.3) / 2, y, d / 2 + 1.57, w - 2.7, 0.06, 0.03, '#f6f2ea');
  for (let i = 0; i < 4; i++) near.cyl(-w / 2 + 1.3 + (i % 2) * 0.12, 0, d / 2 + 1.3 + i * 0.5, 0.24, 0.22, 0.04, '#a5a199', 14);
  for (const y of [0.35, 1.25]) near.box(-w / 2 + 1.3, y, d / 2 + 0.085, 0.85, 0.65, 0.02, '#5a3e3a'); // almofadas da porta
  near.box(-w / 2 + 2.6, 0, d / 2 + 1.5, 0.08, 0.95, 0.08, DARK); near.box(-w / 2 + 2.6, 0.95, d / 2 + 1.5, 0.34, 0.26, 0.44, '#3d4a5c'); near.box(-w / 2 + 2.79, 1.08, d / 2 + 1.5, 0.03, 0.24, 0.06, '#d9534f');
  near.box(w / 4, h, -d / 5, 0.6, 1.9, 0.6, '#8b5a48'); near.box(w / 4, h + 1.9, -d / 5, 0.76, 0.14, 0.76, '#4c3a30');
  for (const x of [-w / 2, w / 2]) near.box(x, h - 0.1, d / 2 + 0.45, 0.12, 0.12, 0.9, '#6e6a64');
  b.box(-w / 2 + 1.3, 2.35, d / 2 + 0.6, 2, 0.12, 1.2, '#f6f2ea');
  b.box(w / 2 + 1.6, 0, 0, 3, 0.05, 4.6, '#b4aea4');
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
