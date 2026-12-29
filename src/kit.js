// Peças da cidade: peças repetidas (instanciadas) e prédios modulares. A frente olha para +z.
import { Builder } from './builder.js';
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

function wheels(b, w, l) {
  for (const x of [-w / 2, w / 2]) for (const z of [-l / 2, l / 2]) {
    const side = (r, t, c) => { // roda deitada no eixo x
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283, n = ((i + 1) / 10) * 6.283, p = (ang, xx) => b.p(x + xx, 0.34 + Math.sin(ang) * r, z + Math.cos(ang) * r);
        b.solid.quad(p(a, -t), p(n, -t), p(n, t), p(a, t), c);
        b.solid.tri(b.p(x + t, 0.34, z), p(a, t), p(n, t), c); b.solid.tri(b.p(x - t, 0.34, z), p(n, -t), p(a, -t), c);
      }
    };
    side(0.34, 0.13, '#1d1c22'); side(0.23, 0.14, '#b9bcc2'); side(0.18, 0.145, '#4a4b52'); side(0.06, 0.16, '#dfe2e4');
    const face = x + Math.sign(x) * 0.152;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.line(face, 0.34, z, face, 0.34 + Math.sin(a) * 0.19, z + Math.cos(a) * 0.19, '#dfe2e4', 0.022); }
    for (let i = 0; i < 6; i++) { // arco do para-lama
      const a = (i / 6) * Math.PI, n = ((i + 1) / 6) * Math.PI, p = (ang, r, xx) => b.p(x + xx, 0.34 + Math.sin(ang) * r, z + Math.cos(ang) * r), o = Math.sign(x) * 0.16;
      b.solid.quad(p(a, 0.46, o), p(n, 0.46, o), p(n, 0.37, o), p(a, 0.37, o), DARK); b.solid.quad(p(a, 0.37, o), p(n, 0.37, o), p(n, 0.46, o), p(a, 0.46, o), DARK);
    }
  }
}

// carroceria: perfil [z, y] extrudado na largura
function hull(b, pts, w, color) {
  const L = (p) => b.p(-w / 2, p[1], p[0]), R = (p) => b.p(w / 2, p[1], p[0]);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    b.solid.quad(L(a), L(c), R(c), R(a), color);
  }
  for (let i = 1; i < pts.length - 1; i++) { b.solid.tri(R(pts[0]), R(pts[i]), R(pts[i + 1]), color); b.solid.tri(L(pts[0]), L(pts[i + 1]), L(pts[i]), color); }
}

function car(b, kind) {
  const sport = kind === 'sport', truck = kind === 'truck', low = sport ? -0.12 : 0;
  hull(b, [[-2.15, 0.35], [2.15, 0.35], [2.25, 0.72 + low], [1.1, 0.95 + low], [-1.7, 1.0 + low], [-2.2, 0.85 + low]], 1.9, WHITE);
  const cab = truck ? [[-0.2, 1], [1.0, 0.95], [0.55, 1.75], [-0.2, 1.75]] : [[-1.35, 1 + low], [0.95, 0.96 + low], [0.2, 1.52 + low], [-0.75, 1.52 + low]];
  hull(b, cab, 1.66, '#33465a');
  const [, , c, d] = cab;
  b.box(0, c[1] - 0.02, (c[0] + d[0]) / 2, 1.7, 0.1, Math.abs(c[0] - d[0]) + 0.1, WHITE);
  if (truck) for (const x of [-0.92, 0.92]) b.box(x, 0.95, -1.2, 0.1, 0.4, 1.9, WHITE);
  if (sport) { b.box(0, 1.1, -2.05, 1.8, 0.06, 0.3, DARK); for (const x of [-0.7, 0.7]) b.box(x, 0.9, -2.05, 0.06, 0.22, 0.1, DARK); }
  b.box(0, 0.3, 2.18, 1.94, 0.22, 0.12, DARK); b.box(0, 0.3, -2.18, 1.94, 0.25, 0.12, DARK);
  for (const x of [-0.65, 0.65]) { b.box(x, 0.58 + low / 2, 2.22, 0.4, 0.14, 0.04, '#fff3c4', { glow: true }); b.box(x, 0.7 + low / 2, -2.22, 0.45, 0.12, 0.04, '#ff2a2a', { glow: true }); }
  for (const x of [-1.02, 1.02]) b.box(x, 1.02 + low, 0.75, 0.16, 0.12, 0.2, DARK);
  wheels(b, 1.8, 2.8);
  for (const x of [-0.96, 0.96]) { b.box(x, 0.62, 0.05, 0.02, 0.36 + low, 0.035, DARK); b.box(x, 0.82 + low, -0.3, 0.05, 0.05, 0.24, '#b9bcc2'); b.box(x, 0.36, 0, 0.04, 0.12, 2.2, DARK); }
  for (let i = 0; i < 3; i++) b.box(0, 0.5 + i * 0.07, 2.26, 0.7, 0.025, 0.02, DARK);
  b.box(0, 0.36, 2.26, 0.5, 0.13, 0.02, '#f4f4f2'); b.box(0, 0.62, -2.26, 0.5, 0.16, 0.02, '#f4f4f2');
  b.cyl(-0.55, 0.3, -2.22, 0.07, 0.07, 0.08, '#8a8d91', 8);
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
  sedan: (b) => car(b, 'sedan'), sport: (b) => car(b, 'sport'), truck: (b) => car(b, 'truck'),
};

export function buildProto(name) { const b = new Builder(); PROTOS[name](b); return b; }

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
  b.fine().box(w / 2 + 0.12, 0, -d / 2 + 0.5, 0.16, 3.8, 0.16, '#6e6a64');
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
  b.roof(0, h, 0, w + 0.9, r.range(1, 1.7), d + 0.9, r.pick(['#7a4b3a', '#5a3e3a', '#44484f', '#3d4a5c']), color);
  b.box(-w / 2 + 1.3, 0, d / 2 + 0.02, 1.2, 2.2, 0.1, '#6e4b37');
  const near = b.fine();
  near.box(-w / 2 + 1.72, 1.05, d / 2 + 0.1, 0.08, 0.08, 0.08, '#ffd24a'); near.box(-w / 2 + 1.3, 0, d / 2 + 0.55, 1.8, 0.16, 0.9, '#b4aea4');
  for (const x of [-w / 2 + 0.4, -w / 2 + 2.2]) near.box(x, 0, d / 2 + 1.1, 0.12, 2.35, 0.12, '#f6f2ea');
  for (let f = 0; f < floors; f++) for (let x = 0.2; x < w / 2; x += 2) { const y = f * 2.9 + 0.75; near.box(x, y, d / 2 + 0.1, 1.3, 0.09, 0.22, '#f6f2ea'); near.box(x, y + 1.45, d / 2 + 0.08, 1.3, 0.1, 0.18, '#f6f2ea'); for (const sx of [-0.74, 0.74]) near.box(x + sx, y + 0.09, d / 2 + 0.05, 0.18, 1.36, 0.08, '#3d4a5c'); }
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
}
