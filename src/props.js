// Catálogo de peças do mundo. Convenção: a "frente" de cada peça olha para +z.
const DARK = '#2b2a33', GLASS = '#33465a', LIT = '#ffd58a', COOL = '#bfe6ff';
const WALLS = ['#e8dcc4', '#c9b79c', '#b7c4c2', '#d8b4a0', '#9fa8b5', '#e6e1d8', '#8d7b6c', '#a7b59a', '#cfa38a'];
const ROOFS = ['#3d4a5c', '#5a3e3a', '#2f4f4f', '#6b5b73', '#44484f', '#7a4b3a'];
const SIGNS = ['#ff6f61', '#ffcf56', '#5ad1c4', '#ff8fc7', '#8fb8ff', '#f4f1e8'];
const CARS = ['#d9534f', '#f2efe6', '#4a7a96', '#e5b25d', '#5c6b73', '#88a47c', '#2f3440', '#c98bb9'];

function windowPane(b, r, x, y, z, w, h) {
  const lit = r.chance(0.28);
  b.box(x, y, z, w + 0.12, h + 0.12, 0.06, '#4a4650');
  b.box(x, y + 0.06, z + 0.04, w, h, 0.04, lit ? (r.chance(0.8) ? LIT : COOL) : GLASS, { glow: lit });
}

export function house(b, r, w, d) {
  const floors = r.chance(0.6) ? 2 : 1, h = floors * 2.7;
  const wall = r.pick(WALLS), roofColor = r.pick(ROOFS);
  b.box(0, 0, 0, w, h, d, wall, { solid: true });
  b.box(0, 0, 0, w + 0.08, 0.35, d + 0.08, '#77716b');
  b.roof(0, h, 0, w + 0.9, r.range(1.3, 2.1), d + 0.9, roofColor, wall);
  b.collide(0, h, 0, w, 0.7, d * 0.7);
  const door = -w / 2 + 1.2;
  b.box(door, 0, d / 2, 1.1, 2.1, 0.12, '#6e4b37');
  b.box(door + 0.3, 1.0, d / 2 + 0.08, 0.08, 0.08, 0.05, '#e9d9a6');
  b.box(door, 2.3, d / 2 + 0.45, 1.8, 0.12, 0.9, roofColor, { solid: true });
  for (let f = 0; f < floors; f++)
    for (let x = f ? -w / 2 + 1.3 : -w / 2 + 3; x < w / 2 - 0.8; x += 2.1) windowPane(b, r, x, f * 2.7 + 1.0, d / 2, 1.3, 1.0);
  if (floors === 2 && r.chance(0.5)) {
    b.box(0.5, 2.7, d / 2 + 0.5, w - 2, 0.16, 1.0, '#8d8a84', { solid: true });
    b.box(0.5, 3.5, d / 2 + 0.96, w - 2, 0.08, 0.08, DARK);
    for (let x = -w / 2 + 1.6; x < w / 2 - 0.5; x += 0.45) b.box(x, 2.86, d / 2 + 0.96, 0.05, 0.66, 0.05, DARK);
    if (r.chance(0.6)) for (let i = 0; i < 3; i++) b.box(-0.4 + i * 0.7, 2.95, d / 2 + 0.9, 0.55, 0.6, 0.05, r.pick(SIGNS));
  }
  b.box(w / 2 + 0.2, 0.5, -d / 4, 0.4, 0.6, 0.9, '#d7d5cf', { solid: true });
}

export function apartment(b, r, w, d, floors) {
  const wall = r.pick(WALLS), h = floors * 3;
  b.box(0, 0, 0, w, h, d, wall, { solid: true });
  b.box(0, h, 0, w + 0.3, 0.3, d + 0.3, '#6f6a66', { solid: true });
  for (let f = 0; f < floors; f++) {
    for (let x = -w / 2 + 1.4; x < w / 2 - 0.8; x += 2.2) {
      if (f) windowPane(b, r, x, f * 3 + 1, d / 2, 1.3, 1.3);
      windowPane(b, r, x, f * 3 + 1, -d / 2 - 0.02, 1.0, 1.0);
    }
    if (f) { b.box(0, f * 3 + 0.1, d / 2 + 0.45, w, 0.14, 0.9, '#aaa59c'); b.box(0, f * 3 + 0.9, d / 2 + 0.88, w, 0.1, 0.06, DARK); }
    b.at(w / 2, 0, 1).box(0, f * 3 + 1, 0, d * 0.5, 1.1, 0.06, GLASS);
    b.at(-w / 2, 0, 3).box(0, f * 3 + 1, 0, d * 0.5, 1.1, 0.06, GLASS);
  }
  shopFront(b, r, w, d);
  b.box(-w / 4, h + 0.3, -d / 5, 1.6, 0.9, 1.2, '#c8c6c0', { solid: true });
  b.cyl(w / 4, h + 0.3, 0, 0.9, 0.9, 1.4, '#9aa3a8', 8, { solid: true });
  b.box(w / 2 - 0.4, h + 0.3, d / 2 - 0.4, 0.08, 2.4, 0.08, DARK);
  const sx = r.chance(0.5) ? w / 2 - 0.3 : -w / 2 + 0.3, color = r.pick(SIGNS);
  b.box(sx, 3.6, d / 2 + 1.15, 0.25, Math.min(h - 4, 4.5), 0.8, color, { glow: true });
  for (let y = 4; y < Math.min(h - 1, 7.6); y += 0.75) {
    b.box(sx, y, d / 2 + 1.15, 0.29, 0.14, r.range(0.3, 0.6), DARK);
    b.box(sx, y + 0.22, d / 2 + 1.15, 0.29, 0.2, 0.1, DARK);
  }
}

export function shopFront(b, r, w, d) {
  const color = r.pick(SIGNS);
  b.box(0, 0.1, d / 2 + 0.02, w - 1.4, 2.2, 0.08, r.chance(0.7) ? LIT : COOL, { glow: true });
  for (let x = -w / 2 + 0.7; x <= w / 2 - 0.6; x += 1.5) b.box(x, 0.1, d / 2 + 0.09, 0.08, 2.2, 0.06, DARK);
  b.box(0, 2.55, d / 2 + 0.55, w - 0.8, 0.14, 1.1, color, { solid: true });
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.7; x += 1.1) b.box(x, 2.05, d / 2 + 1.05, 0.95, 0.5, 0.05, r.pick(['#2f4a6d', '#8c2f39', '#f4f1e8']));
  b.box(0, 2.8, d / 2 + 0.08, w * 0.6, 0.6, 0.1, '#f4f1e8', { glow: true });
  for (let x = -w * 0.22; x <= w * 0.22; x += 0.7) b.box(x, 2.92, d / 2 + 0.16, r.range(0.25, 0.45), r.range(0.2, 0.36), 0.04, DARK);
}

export function konbini(b, r) {
  b.box(0, 0, -1, 11, 3.6, 7, '#efece4', { solid: true });
  b.box(0, 3.6, -1, 11.4, 0.3, 7.4, '#8a8d91', { solid: true });
  b.box(0, 0.1, 2.52, 9.6, 2.4, 0.08, '#e8f7ff', { glow: true });
  for (let x = -4.8; x <= 4.8; x += 1.6) b.box(x, 0.1, 2.6, 0.08, 2.4, 0.05, '#5d6a70');
  ['#2e9e6b', '#f4f1e8', '#e8743b'].forEach((c, i) => b.box(0, 2.7 + i * 0.25, 2.55, 11.1, 0.25, 0.12, c, { glow: true }));
  for (let x = -3; x <= 3; x += 2) vending(b.at(x * 1.5, 3.1), r);
}

export function vending(b, r) {
  const c = r.pick(['#d9534f', '#f2efe6', '#3d6fb4', '#3f8f6b']);
  b.box(0, 0, 0, 1.0, 1.85, 0.75, c, { solid: true });
  b.box(0, 0.9, 0.39, 0.84, 0.8, 0.03, '#dff3ff', { glow: true });
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) b.box(-0.3 + i * 0.2, 0.98 + row * 0.38, 0.42, 0.1, 0.24, 0.03, r.pick(SIGNS));
  b.box(0, 0.25, 0.39, 0.6, 0.22, 0.03, DARK);
}

export function car(b, r) {
  const c = r.pick(CARS), kind = r.int(0, 2); // hatch, sedã, kei van
  const len = [3.4, 4.2, 3.3][kind], cab = [2.0, 2.0, 2.7][kind], off = [-0.45, -0.25, -0.25][kind];
  b.box(0, 0.32, 0, 1.7, 0.6, len, c, { solid: true });
  b.box(0, 0.92, off, 1.56, kind === 2 ? 0.95 : 0.68, cab, c, { solid: true });
  b.box(0, 1.02, off, 1.6, 0.45, cab - 0.3, GLASS);
  b.box(0, 1.02, off, 1.6, 0.45, 0.12, c);
  for (const sx of [-0.82, 0.82]) for (const sz of [-len / 2 + 0.65, len / 2 - 0.65]) {
    b.box(sx, 0, sz, 0.24, 0.62, 0.62, '#1d1c22'); b.box(sx * 1.03, 0.19, sz, 0.22, 0.24, 0.24, '#b9bcc2');
  }
  for (const sx of [-0.55, 0.55]) { b.box(sx, 0.62, len / 2, 0.34, 0.16, 0.05, '#fff3c9'); b.box(sx, 0.62, -len / 2, 0.34, 0.16, 0.05, '#c2413b'); }
  b.box(0, 0.4, len / 2, 0.55, 0.2, 0.05, '#f4f1e8');
}

export function pole(b) {
  b.cyl(0, 0, 0, 0.16, 0.12, 8.2, '#6d6660', 6, { solid: true });
  b.box(0, 7.4, 0, 1.6, 0.12, 0.12, '#4c4742'); b.box(0, 6.8, 0, 1.1, 0.1, 0.1, '#4c4742');
  b.box(0.3, 5.9, 0, 0.45, 0.6, 0.45, '#8d9294');
}

export function lamp(b) {
  b.cyl(0, 0, 0, 0.09, 0.07, 4.4, '#3b4048', 5, { solid: true });
  b.box(0, 4.35, 0.35, 0.1, 0.1, 0.8, '#3b4048');
  b.box(0, 4.18, 0.72, 0.38, 0.18, 0.38, '#ffe3a3', { glow: true });
}

export function tree(b, r, kind = r.pick(['green', 'green', 'sakura', 'maple', 'pine'])) {
  const h = r.range(1.6, 2.6);
  b.cyl(0, 0, 0, 0.22, 0.15, h, '#6b4a3a', 5, { solid: true });
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) b.cyl(0, h - 0.4 + i * 1.0, 0, 1.7 - i * 0.4, 0.05, 1.6, '#3f6b55', 7);
    return;
  }
  const c = { green: ['#6f9a63', '#83ab6c'], sakura: ['#f2b7c6', '#f7cdd6'], maple: ['#d8794f', '#e39a55'] }[kind];
  b.cyl(0, h - 0.2, 0, 1.1, 1.7, 0.9, c[0], 7); b.cyl(0, h + 0.7, 0, 1.7, 0.6, 1.1, c[1], 7);
  b.cyl(r.range(-0.8, 0.8), h + 1.2, r.range(-0.8, 0.8), 0.8, 0.3, 0.9, c[0], 6);
}

export function bamboo(b, r) {
  for (let i = 0; i < 7; i++) {
    const x = r.range(-1.2, 1.2), z = r.range(-1.2, 1.2), h = r.range(3.5, 6);
    b.cyl(x, 0, z, 0.07, 0.05, h, '#8aa35a', 4);
    b.cyl(x, h - 1.2, z, 0.5, 0.05, 1.6, '#6f9250', 4);
  }
}

export function bush(b, r) { b.cyl(0, 0, 0, r.range(0.4, 0.7), 0.2, r.range(0.4, 0.8), r.pick(['#5f8a5a', '#769c5e', '#4f7a58']), 6); }

export function grass(b, r) {
  const c = r.pick(['#8fb06a', '#7a9d5c', '#a5bd75']);
  for (let i = 0; i < 4; i++) b.cyl(r.range(-0.3, 0.3), 0, r.range(-0.3, 0.3), 0.07, 0, r.range(0.18, 0.45), c, 3);
  if (r.chance(0.12)) b.box(r.range(-0.3, 0.3), 0.22, r.range(-0.3, 0.3), 0.1, 0.08, 0.1, r.pick(['#fff1f4', '#ffd56b', '#b9a7e8']));
}

export function bench(b) {
  b.box(0, 0.4, 0, 1.8, 0.1, 0.5, '#9a6b47', { solid: true });
  b.box(0, 0.65, -0.24, 1.8, 0.35, 0.07, '#9a6b47');
  for (const x of [-0.75, 0.75]) b.box(x, 0, 0, 0.1, 0.4, 0.45, DARK);
}

export function wall(b, len, color = '#b9b3a8') {
  b.box(0, 0, 0, len, 1.2, 0.22, color, { solid: true });
  b.box(0, 1.2, 0, len, 0.1, 0.34, '#77716b', { solid: true });
}

export function torii(b) {
  for (const x of [-2, 2]) b.cyl(x, 0, 0, 0.24, 0.2, 4.2, '#c4452f', 8, { solid: true });
  b.box(0, 3.3, 0, 4.6, 0.25, 0.25, '#c4452f');
  b.box(0, 4.15, 0, 5.6, 0.3, 0.45, '#c4452f', { solid: true });
  b.box(0, 4.45, 0, 5.9, 0.18, 0.55, DARK, { solid: true });
  b.box(0, 3.55, 0, 0.6, 0.6, 0.3, DARK);
}

export function stoneLantern(b) {
  b.box(0, 0, 0, 0.6, 0.2, 0.6, '#98948c', { solid: true });
  b.box(0, 0.2, 0, 0.22, 0.8, 0.22, '#a5a199');
  b.box(0, 1.0, 0, 0.5, 0.35, 0.5, '#ffdc9a', { glow: true });
  b.cyl(0, 1.35, 0, 0.55, 0.05, 0.35, '#8a867f', 4);
}

export function shrine(b, r) {
  b.box(0, 0, 0, 8, 0.5, 6, '#a5a199', { solid: true });
  b.box(0, 0.5, -0.8, 5.5, 2.8, 3.4, '#8c3b2e', { solid: true });
  b.box(0, 0.5, 0.95, 1.8, 2.0, 0.1, '#3a2a25');
  for (const x of [-3, 3]) b.cyl(x, 0.5, 2, 0.18, 0.18, 2.9, '#c4452f', 8, { solid: true });
  b.roof(0, 3.3, 0, 8.4, 2.2, 7, '#34404c', '#8c3b2e');
  b.collide(0, 3.3, 0, 8, 1.0, 4.4);
  b.box(0, 2.4, 2.1, 0.7, 0.7, 0.7, '#ffcf8a', { glow: true });
}
