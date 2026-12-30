// O mapa de Porto Palma: fixo e finito, desenhado quadra a quadra, inspirado em Tóquio e Nova York.
// Colunas = blocos de x 1..15, linhas = blocos de z -10..10. A oeste: orla (0), praia (-1) e mar.
import * as K from './kit.js';
import { horizontal, vertical, JP } from './signs.js';

const MAP = `
FFFFRRRFFFFFFFF
FFTTFRRRRFFFFFF
RRTTRRRRRRFFTTF
RRRRRRRRNNNFTTF
NNNNNNNNNNNNFFF
NNNMMNNNPPPNNRR
CCCNMNNNPPPPNNR
CCCCCCCCPPPPUUR
CCCCCCCCPPPPUUU
SSSCCCCCPPPPUUU
SSSSCCCCPPPPVVU
SSSSMMMMCCCPVVU
MSSLLMMBBBBBUUU
LLLLBBBBBBBBUUU
LLLBBBBBBBNNNNU
BBHHHBBBNNNNNNR
IIHHHWWWWNNNNRR
IIIIIWWWWWNRRRR
IIIIWWWWWRRRRRR
WWWWWWWRRRRTRRF
WWWWFFFFFFFFFFF`.trim().split('\n');
const KIND = { F: 'bosque', R: 'campo', T: 'santuario', N: 'nihon', M: 'comercio', P: 'parque', C: 'centro', S: 'shibuya', U: 'suburbio', V: 'mansoes', L: 'latino', B: 'brooklyn', H: 'porto', I: 'industrial', W: 'pantano' };
export const BOUNDS = { west: -1, east: 15, north: -10, south: 10 };
export const NAMES = { mar: 'Mar', praia: 'Praia', orla: 'Orla', centro: 'Midtown', shibuya: 'Cruzamento Neon', brooklyn: 'Brooklin Velho', nihon: 'Vila Sakura', comercio: 'Galeria Hanami', parque: 'Parque Central', santuario: 'Santuário', campo: 'Arrozais', bosque: 'Bosque', suburbio: 'Subúrbio', mansoes: 'Colina das Palmas', latino: 'La Palmita', porto: 'Porto Brandt', industrial: 'Distrito Industrial', pantano: 'Pântano', fora: 'Serra' };
export const GROUND = { praia: '#e8d3a2', orla: '#b4aea4', centro: '#8f8b86', shibuya: '#8f8b86', brooklyn: '#98948c', nihon: '#a19d93', comercio: '#b9b3a8', parque: '#87a362', santuario: '#6f8f45', campo: '#8d7355', bosque: '#4d7040', suburbio: '#87a362', mansoes: '#83a466', latino: '#b4aea4', porto: '#8f8b86', industrial: '#8a8d91', pantano: '#5a6b45', fora: '#557f45' };
const URBAN = new Set(['orla', 'centro', 'shibuya', 'brooklyn', 'nihon', 'comercio', 'suburbio', 'mansoes', 'latino', 'porto', 'industrial']);
export const JAPAN = new Set(['shibuya', 'nihon', 'comercio', 'santuario', 'campo']);

export function district(cx, cz) {
  if (cx < BOUNDS.west) return 'mar';
  if (cz < BOUNDS.north || cz > BOUNDS.south) return cx <= 0 ? 'mar' : 'fora';
  if (cx > BOUNDS.east) return 'fora';
  return cx === -1 ? 'praia' : cx === 0 ? 'orla' : KIND[MAP[cz + 10][cx - 1]];
}
export function hasRoad(cx, cz, side) {
  const here = district(cx, cz), there = side === 'w' ? district(cx - 1, cz) : district(cx, cz - 1);
  if (cx < 0 || (side === 'w' ? cz < BOUNDS.north || cz > BOUNDS.south || cx > BOUNDS.east + 1 : cx > BOUNDS.east || cz < BOUNDS.north || cz > BOUNDS.south + 1)) return false;
  if ((side === 'w' ? cx : cz) % 4 === 0) return true;
  return URBAN.has(here) || URBAN.has(there);
}

// ---------- mobiliário urbano ----------
const POLE = '#6e6a64', DARK = '#2b2a33', WHITE = '#f4f4f2', RED = '#c4332b', TRIM = '#f6f2ea', WOOD = '#7a5c46';
const both = (b, pts, c) => { const q = pts.map((p) => b.p(...p)); if (q.length === 3) { b.solid.tri(q[0], q[1], q[2], c); b.solid.tri(q[2], q[1], q[0], c); } else { b.solid.quad(q[0], q[1], q[2], q[3], c); b.solid.quad(q[3], q[2], q[1], q[0], c); } };
function octagon(b, x, y, z, r, c) {
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.7854, n = (i + 1.5) * 0.7854; both(b, [[x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(n) * r, y + Math.sin(n) * r, z]], c); }
}
export function stopSign(b, jp) {
  b.cyl(0, 0, 0, 0.05, 0.05, 2.5, '#9aa3a8', 10, { solid: true });
  if (jp) { both(b, [[-0.5, 3.2, 0.02], [0, 2.35, 0.02], [0.5, 3.2, 0.02]], WHITE); both(b, [[-0.45, 3.17, 0.03], [0, 2.42, 0.03], [0.45, 3.17, 0.03]], RED); b.plate(0, 2.82, 0.04, 0.5, 0.25, JP.tomare); }
  else { octagon(b, 0, 2.8, 0.02, 0.45, WHITE); octagon(b, 0, 2.8, 0.03, 0.4, RED); b.plate(0, 2.66, 0.045, 0.66, 0.28, JP.stop); }
}
export function signal(b, jp) {
  b.cyl(0, 0, 0, 0.16, 0.12, 6.2, jp ? '#9aa3a8' : '#3b4048', 14, { solid: true });
  b.line(0, 5.9, 0, -3.8, 6.0, 3.8, jp ? '#9aa3a8' : '#3b4048', 0.08);
  const h = b.at(-3.6, 3.6, 0);
  if (jp) { // semáforo japonês deitado
    h.box(0, 5.5, 0, 1.3, 0.42, 0.26, '#dfe2e4');
    ['#2fd6b0', '#5a4a1c', '#5c2320'].forEach((c, i) => { h.cyl(-0.4 + i * 0.4, 5.62, 0.1, 0.14, 0.14, 0.18, c, 14, { glow: i === 0 }); h.box(-0.4 + i * 0.4, 5.86, 0.22, 0.32, 0.04, 0.2, '#9aa3a8'); });
  } else { // caixa amarela de Nova York
    h.box(0, 4.75, 0, 0.44, 1.3, 0.34, '#e5b25d', { bottom: true });
    ['#ff3b30', '#5a4a1c', '#2fd6b0'].forEach((c, i) => { h.box(0, 5.65 - i * 0.4, 0.19, 0.24, 0.24, 0.04, c, { glow: i !== 1 && i === 2 }); h.box(0, 5.9 - i * 0.4, 0.26, 0.34, 0.05, 0.18, '#e5b25d'); });
    b.box(0.22, 2.6, 0, 0.2, 0.34, 0.2, DARK); b.box(0.33, 2.66, 0, 0.02, 0.22, 0.14, '#ff8c2a', { glow: true });
    b.plate(-0.55, 5.0, 0.16, 1.0, 0.26, JP.street);
  }
}
// poste japonês com cruzetas, transformador e fios até o próximo
export function utilityPole(b, span) {
  b.cyl(0, 0, 0, 0.2, 0.13, 9, '#8d8a83', 14, { solid: true });
  const n = b.fine();
  for (const [y, w] of [[8.6, 1.7], [7.9, 1.3]]) { b.box(0, y, 0, 0.1, 0.1, w, POLE); for (const z of [-w / 2 + 0.1, -w / 4, w / 4, w / 2 - 0.1]) n.cyl(0, y + 0.1, z, 0.04, 0.03, 0.12, WHITE, 8); }
  b.cyl(0.3, 6.7, 0, 0.26, 0.26, 0.75, '#9aa3a8', 14); n.box(0.14, 6.9, 0, 0.3, 0.08, 0.08, POLE);
  for (let i = 0; i < 4; i++) n.box(0, 2.2 + i * 0.5, 0.2, 0.3, 0.03, 0.05, DARK);
  n.box(0, 1.1, 0.2, 0.3, 0.55, 0.04, '#ffd24a');
  for (const [z, y] of [[-0.75, 8.68], [0.75, 8.68], [0.55, 7.98], [-0.2, 7.3]]) for (let i = 0; i < 4; i++) {
    const sag = (t) => y - Math.sin(t * Math.PI) * 0.35;
    b.line((span * i) / 4, sag(i / 4), z, (span * (i + 1)) / 4, sag((i + 1) / 4), z, DARK, 0.012);
  }
}
export function vending(b, color) {
  b.box(0, 0, 0, 1.1, 1.9, 0.7, color, { solid: true });
  b.box(0, 0.8, 0.36, 0.92, 0.95, 0.02, '#e8f4ff', { glow: true });
  const n = b.fine();
  for (let row = 0; row < 3; row++) { for (let i = 0; i < 6; i++) { const x = -0.37 + i * 0.148; n.box(x, 0.9 + row * 0.3, 0.385, 0.08, 0.17, 0.03, ['#c4332b', '#4a7a96', '#e5b25d', '#3f8f6b', '#f4f4f2', '#8a5a3c'][(i + row * 2) % 6]); n.box(x, 0.84 + row * 0.3, 0.39, 0.06, 0.03, 0.02, '#4f8dff', { glow: true }); } n.box(0, 0.8 + row * 0.3, 0.385, 0.92, 0.02, 0.05, '#9aa3a8'); }
  n.box(0, 0.25, 0.36, 0.7, 0.2, 0.03, DARK); n.box(0.4, 0.55, 0.37, 0.14, 0.18, 0.03, '#dfe2e4');
}
export function mailbox(b, jp) {
  if (jp) { b.cyl(0, 0, 0, 0.09, 0.09, 0.6, '#a82a24', 12); b.box(0, 0.6, 0, 0.46, 0.66, 0.38, RED, { solid: true }); b.box(0, 1.26, 0, 0.52, 0.07, 0.44, '#a82a24'); b.box(0, 1.05, 0.2, 0.28, 0.04, 0.02, DARK); b.box(0, 0.8, 0.2, 0.3, 0.14, 0.02, WHITE); return; }
  for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) b.box(x, 0, z, 0.05, 0.3, 0.05, '#2c4f86');
  b.box(0, 0.3, 0, 0.56, 0.75, 0.5, '#3d6fb4', { solid: true }); b.cyl(0, 1.05, 0, 0.32, 0.12, 0.2, '#3d6fb4', 14); b.box(0, 0.92, 0.26, 0.34, 0.05, 0.03, DARK); b.box(0, 0.6, 0.26, 0.3, 0.16, 0.02, WHITE);
}

// enfeita uma rua (s: eixo local x); chamada para cada trecho
export function street(s, g, r, kind, minor) {
  const jp = JAPAN.has(kind), busy = URBAN.has(kind);
  if (jp) { for (const x of [12, 36]) utilityPole(s.at(x, -6), 24); if (kind !== 'campo' && r.chance(0.55)) vending(s.at(r.range(16, 30), 6.1, 2), r.pick([RED, '#3d6fb4', WHITE])); }
  if (!busy && !jp) return;
  if (minor) stopSign(s.at(7.2, 5.5, 1), jp); // de frente para quem chega
  if (r.chance(0.3)) mailbox(s.at(r.range(18, 40), jp ? 5.8 : -5.9, jp ? 2 : 0), jp);
  if (!minor) { s.plate(7.4, 2.9, -5.45, 1.5, 0.36, JP.street); s.box(7.4, 0, -5.5, 0.08, 2.9, 0.08, POLE); }
  if (kind === 'brooklyn' || kind === 'centro') { for (const x of [20, 38]) if (r.chance(0.5)) { const t = s.at(x, -6.1); t.cyl(0, 0, 0, 0.3, 0.34, 0.9, '#4f6f73', 14); t.cyl(0, 0.9, 0, 0.36, 0.1, 0.12, DARK, 14); } }
  if (kind === 'centro' && r.chance(0.35)) { const c = s.at(30, 6, 2); c.box(0, 0.4, 0, 1.4, 0.8, 0.7, '#dfe2e4', { solid: true }); for (const x of [-0.55, 0.55]) c.cyl(x, 0, 0.3, 0.22, 0.22, 0.4, DARK, 14); c.cyl(0, 1.2, 0, 0.03, 0.03, 1.1, POLE, 8); c.cyl(0, 2.3, 0, 0.95, 0.05, 0.4, '#e5b25d', 16); c.plate(0, 0.62, 0.37, 1.2, 0.3, horizontal(1)); }
}
// faixas diagonais do cruzamento de Shibuya
export function scramble(g) {
  for (let i = -5; i <= 5; i++) for (const s of [1, -1]) { const x = i * 0.62, z = i * 0.62 * s; const u = 0.55, w = 0.16; const q = [[x - u + w, 0.036, z + u * s + w * s], [x + u + w, 0.036, z - u * s + w * s], [x + u - w, 0.036, z - u * s - w * s], [x - u - w, 0.036, z + u * s - w * s]].map((p) => g.p(...p)); if (s > 0) g.solid.quad(q[0], q[1], q[2], q[3], '#e6e1d8'); else g.solid.quad(q[3], q[2], q[1], q[0], '#e6e1d8'); }
}

// ---------- quadras ----------
const sakura = (b, x, z, s) => { b.cyl(x, 0, z, 0.22 * s, 0.14 * s, 1.7 * s, '#4c3a30', 12, { solid: true }); for (const [dx, y, dz, rad, c] of [[0, 1.6, 0, 1.5, '#f2b7c6'], [0.9, 2.1, 0.3, 1, '#f7cdd6'], [-0.8, 2.2, -0.4, 1.1, '#f2b7c6'], [0.1, 2.7, 0.1, 0.9, '#f7cdd6']]) { b.cyl(x + dx * s, y * s, z + dz * s, rad * 0.6 * s, rad * s, rad * 0.45 * s, c, 14); b.cyl(x + dx * s, (y + rad * 0.45) * s, z + dz * s, rad * s, rad * 0.3 * s, rad * 0.55 * s, c, 14); } };
const lantern = (b, x, y, z) => { b.cyl(x, y, z, 0.12, 0.2, 0.14, DARK, 10); b.cyl(x, y + 0.14, z, 0.2, 0.2, 0.24, '#ff6a4a', 12, { glow: true }); b.cyl(x, y + 0.38, z, 0.2, 0.1, 0.12, DARK, 10); };

// casa japonesa estreita: dois andares, telhado de telhas escuras, sacada com roupa e muro de blocos
function jpHouse(b, r, w, d) {
  const color = r.pick(['#efece4', '#e6e1d8', '#d7d5cf', '#e8dcc4', '#b7c4c2', '#c9b79c']), tile = r.pick(['#3d4a5c', '#44484f', '#34404c']), wood = r.pick(['#6e4b37', '#4c3a30', '#8a6a4c']);
  b.box(0, 0, 0, w, 5.6, d, color); b.collide(0, 0, 0, w, 5.6, d);
  b.box(0, 2.7, d / 2 + 0.45, w + 0.3, 0.14, 1.1, tile, { bottom: true }); b.box(0, 2.84, d / 2 + 0.2, w + 0.1, 0.12, 0.6, tile); // beiral do térreo
  b.roof(0, 5.6, 0, w + 0.8, 1.3, d + 1, tile, color);
  const n = b.fine();
  for (let i = 1; i < 7; i++) for (const s of [-1, 1]) n.box(0, 5.6 + 1.3 * (1 - i / 7), s * (d / 2 + 0.5) * (i / 7), w + 0.82, 0.05, 0.08, tile);
  b.box(0, 6.86, 0, w + 0.9, 0.16, 0.3, DARK);
  // porta de correr e janela com grade de madeira
  b.box(-w / 4, 0, d / 2 + 0.03, 1.5, 2.3, 0.06, wood); for (const x of [-0.36, 0.36]) b.box(-w / 4 + x, 0.9, d / 2 + 0.07, 0.6, 1.2, 0.02, '#aee0f2');
  for (let i = -3; i <= 3; i++) n.box(-w / 4 + i * 0.2, 0.9, d / 2 + 0.09, 0.03, 1.2, 0.02, wood);
  b.box(w / 4, 0.95, d / 2 + 0.03, w / 2 - 0.7, 1.25, 0.06, r.chance(0.4) ? '#ffcf8a' : '#45627a', r.chance(0.3) ? { glow: true } : {});
  for (let x = w / 4 - (w / 2 - 0.9) / 2; x <= w / 4 + (w / 2 - 0.9) / 2; x += 0.16) n.box(x, 0.9, d / 2 + 0.12, 0.045, 1.35, 0.05, wood);
  // janelas de cima e sacada com varal
  for (const x of [-w / 4, w / 4]) { b.box(x, 3.6, d / 2 + 0.02, 1.4, 1.1, 0.04, '#45627a'); n.box(x, 3.6, d / 2 + 0.06, 0.05, 1.1, 0.04, WHITE); n.box(x, 4.7, d / 2 + 0.1, 1.55, 0.09, 0.16, wood); n.box(x, 3.52, d / 2 + 0.1, 1.55, 0.09, 0.16, wood); }
  b.box(0, 3.0, d / 2 + 0.5, w - 0.3, 0.1, 1, '#9aa3a8', { bottom: true }); b.box(0, 3.95, d / 2 + 0.96, w - 0.3, 0.07, 0.07, '#9aa3a8'); b.box(0, 3.1, d / 2 + 0.96, w - 0.3, 0.45, 0.05, color);
  if (r.chance(0.6)) for (let i = 0; i < 5; i++) n.box(-w / 3 + i * 0.5, 4.0 - (i % 2) * 0.1, d / 2 + 0.75, 0.38, 0.5 + (i % 3) * 0.12, 0.03, r.pick([WHITE, '#aee0f2', '#f7c6cf', '#4a7a96']));
  n.box(w / 2 + 0.2, 0.9, 0, 0.36, 0.55, 0.8, '#c8c6c0'); n.box(w / 2 + 0.1, 0, -d / 3, 0.09, 5.6, 0.09, DARK);
}
export function nihon(a, r) {
  for (const [z, dir] of [[12.5, 2], [35.5, 0]]) for (let i = 0; i < 3; i++) {
    const lot = a.at(13 + i * 11.3, z, dir), w = r.range(6.6, 8), d = r.range(7, 8);
    jpHouse(lot, r, w, d);
    for (let x = -5.4; x <= 5.4; x += 0.9) if (Math.abs(x + w / 4) > 1.3) lot.box(x, 0, d / 2 + 1.7, 0.86, 1.1, 0.16, '#b4aea4', { solid: true }); // muro de blocos
    lot.fine().box(-w / 4 + 1.5, 0.7, d / 2 + 1.8, 0.45, 0.22, 0.04, DARK);
    lot.item('bush', w / 4, d / 2 + 1, 0.8); if (r.chance(0.35)) sakura(lot, w / 2 + 1, d / 2 - 1, 0.65);
  }
  utilityPole(a.at(8, 24), 33);
  for (let x = 12; x < 40; x += 2.6) a.item('grass', x, 23.5 + r.range(-1.5, 1.5), 1.1);
}
// rua de compras coberta por lanternas
export function galeria(a, r) {
  for (const [z, dir] of [[12, 0], [36, 2]]) for (let i = 0; i < 4; i++) {
    const s = a.at(11.6 + i * 8.3, z, dir), c = r.pick([TRIM, '#e8dcc4', '#c9b79c', '#b7c4c2', '#d8b4a0']), cloth = r.pick(['#3d6fb4', '#c4332b', '#2f3440', '#3f8f6b']);
    s.box(0, 0, 0, 7.9, 6.2, 8, c); s.collide(0, 0, 0, 7.9, 6.2, 8);
    s.box(0, 0, 4.03, 6.8, 2.7, 0.06, '#45627a'); s.box(0, 0.2, 4.07, 2, 2.2, 0.03, '#ffcf8a', { glow: true });
    for (const x of [-3.4, -1.1, 1.1, 3.4]) s.box(x, 0, 4.12, 0.14, 2.8, 0.14, WOOD);
    s.box(0, 2.85, 4.55, 7.4, 0.16, 1.2, r.pick(['#44484f', '#3d4a5c', '#7a4b3a']), { bottom: true });
    s.plate(0, 3.1, 4.08, 5, 0.85, JP.shop(r.int(0, 7)));
    const n = s.fine();
    for (let k = 0; k < 5; k++) { n.box(-1 + k * 0.5, 1.85, 4.25, 0.46, 0.75, 0.03, cloth); n.box(-1 + k * 0.5, 2.05, 4.27, 0.14, 0.14, 0.01, WHITE); }
    for (const x of [-2.4, 0, 2.4]) { s.box(x, 4.2, 4.04, 1.6, 1.3, 0.06, '#45627a'); n.box(x, 4.2, 4.09, 0.05, 1.3, 0.03, TRIM); n.box(x, 4.1, 4.12, 1.8, 0.1, 0.2, TRIM); }
    for (const x of [-3, 3]) lantern(s, x, 2.2, 4.85);
    s.box(0, 6.2, 0, 8.1, 0.35, 8.2, '#8a8d91');
    if (i % 2 === 0) { s.box(3.6, 3.2, 4.45, 0.16, 3.4, 0.85, DARK); const id = r.int(0, 7); s.at(3.69, 4.45, 1).plate(0, 3.25, 0, 0.75, 3.3, JP.vertical(id)); s.at(3.51, 4.45, 3).plate(0, 3.25, 0, 0.75, 3.3, JP.vertical(id)); }
    for (let k = 0; k < 3; k++) n.box(-2.6 + k * 0.55, 0, 4.6, 0.45, 0.4 + (k % 2) * 0.2, 0.45, k % 2 ? '#9a6b47' : '#e5b25d');
  }
  for (let x = 12; x <= 40; x += 7) { a.line(x, 4.6, 16.2, x, 4.6, 31.8, DARK, 0.012); for (let z = 18; z <= 30; z += 2) lantern(a, x, 4.05, z); }
}
// cruzamento de neon: prédios encostados na calçada, telões e letreiros empilhados
export function shibuya(a, r) {
  for (let i = 0; i < 4; i++) {
    const col = i % 2, north = i < 2, lot = a.at(col ? 34.5 : 13.8, north ? 14 : 34.5, north ? 2 : 0), w = r.range(12.5, 13.8), d = r.range(11.5, 13);
    K.tower(lot, r, w, d, r.int(5, 10), r.pick(['office', 'glass']), r.pick(['#d7d5cf', '#9fa8b5', '#e6e1d8', '#b7c4c2']), i);
    for (let k = 0; k < 4; k++) { const x = -w / 2 + 0.6 + k * (w - 1.2) / 3, h = 4.6 + r.int(0, 2) * 3.4, id = r.int(0, 7); lot.box(x, h, d / 2 + 0.55, 0.16, 3.8, 0.95, DARK, { bottom: true }); lot.at(x + 0.09, d / 2 + 0.55, 1).plate(0, h + 0.05, 0, 0.88, 3.7, JP.vertical(id)); lot.at(x - 0.09, d / 2 + 0.55, 3).plate(0, h + 0.05, 0, 0.88, 3.7, JP.vertical(id)); }
    if (r.chance(0.7)) { const y = 14 + r.range(0, 3); lot.box(0, y - 0.15, d / 2 + 0.4, 8.3, 4.9, 0.3, DARK, { bottom: true }); const c = r.pick(['#ff4fa3', '#3fe0ff', '#ffb24a', '#b98bff']); lot.box(0, y, d / 2 + 0.57, 8, 4.6, 0.04, c, { glow: true }); lot.plate(0, y + 1.5, d / 2 + 0.62, 6.5, 1.3, JP.shop(r.int(0, 7))); for (let k = 0; k < 6; k++) lot.box(-3 + k * 1.2, y + 0.4, d / 2 + 0.6, 0.7, 0.3 + r.range(0, 0.8), 0.02, WHITE, { glow: true }); }
  }
}
// Brooklin: sobrados de tijolo com escada na porta e escada de incêndio
function brownstone(b, r, w, floors) {
  const brick = r.pick(['#8c3b2e', '#7a4b3a', '#8b5a48', '#a86b50', '#6e4b37', '#cfa38a']), h = 1.2 + floors * 3.1, d = 9;
  b.box(0, 0, 0, w, h, d, brick); b.collide(0, 0, 0, w, h, d);
  b.box(0, 1.1, 0.05, w + 0.04, 0.16, d + 0.12, '#cfc2a5');
  b.box(0, h, 0, w + 0.3, 0.45, d + 0.7, '#4c3a30', { bottom: true }); b.box(0, h + 0.45, 0, w + 0.45, 0.14, d + 0.95, '#cfc2a5', { bottom: true });
  const n = b.fine(), z = d / 2;
  for (let x = -w / 2 + 0.25; x < w / 2; x += 0.45) n.box(x, h - 0.2, z + 0.25, 0.16, 0.2, 0.3, '#cfc2a5');
  for (let f = 0; f < floors; f++) for (let i = 0; i < 3; i++) {
    const x = -w / 3 + i * (w / 3), y = 1.2 + f * 3.1 + 0.75;
    if (f === 0 && i === 0) continue;
    b.box(x, y, z + 0.02, 1.05, 1.7, 0.04, '#45627a'); if (r.chance(0.2)) b.box(x, y + 0.05, z + 0.045, 0.95, 1.6, 0.01, '#ffcf8a', { glow: true });
    b.box(x, y + 1.7, z + 0.1, 1.35, 0.22, 0.2, '#cfc2a5', { bottom: true }); b.box(x, y - 0.14, z + 0.12, 1.3, 0.14, 0.24, '#cfc2a5', { bottom: true });
    n.box(x, y + 0.82, z + 0.06, 1.05, 0.08, 0.05, TRIM); n.box(x, y, z + 0.06, 0.05, 1.7, 0.04, TRIM); for (const s of [-1, 1]) n.box(x + s * 0.56, y, z + 0.06, 0.08, 1.7, 0.08, TRIM);
  }
  const door = -w / 3; // porta alta com escadaria
  for (let k = 0; k < 6; k++) b.box(door, 0, z + 1.75 - k * 0.3, 1.7, 0.2 * (k + 1), 0.3, '#cfc2a5', { solid: k < 2 });
  b.box(door, 1.2, z + 0.04, 1.2, 2.4, 0.08, '#3a2a25'); for (const s of [-0.7, 0.7]) b.box(door + s, 1.2, z + 0.12, 0.18, 2.5, 0.24, '#cfc2a5'); b.box(door, 3.62, z + 0.18, 1.7, 0.24, 0.36, '#cfc2a5', { bottom: true });
  for (const s of [-0.85, 0.85]) { n.line(door + s, 0.9, z + 1.85, door + s, 2.1, z + 0.2, DARK, 0.03); for (let k = 0; k < 6; k++) n.box(door + s, 0.2 * (k + 1), z + 1.75 - k * 0.3, 0.03, 0.75, 0.03, DARK); }
  for (let f = 1; f < floors; f++) { // escada de incêndio
    const y = 1.2 + f * 3.1 + 0.45;
    b.box(w / 6, y, z + 0.62, w * 0.62, 0.08, 1.05, DARK, { bottom: true }); b.box(w / 6, y + 1, z + 1.13, w * 0.62, 0.05, 0.05, DARK);
    for (let x = w / 6 - w * 0.31; x <= w / 6 + w * 0.31; x += 0.24) n.box(x, y, z + 1.13, 0.025, 1, 0.025, DARK);
    if (f > 1) for (const s of [0.95, 0.35]) b.line(w / 6 - 1.1, y - 3.1, z + s, w / 6 + 0.9, y, z + s, DARK, 0.035);
    if (f > 1) for (let k = 1; k < 10; k++) n.box(w / 6 - 1.1 + k * 0.2, y - 3.1 + k * 0.31, z + 0.65, 0.22, 0.03, 0.6, DARK);
  }
  if (r.chance(0.45)) { const t = b.at(w / 5, -1.5); for (const [x, q] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) t.box(x, h + 0.45, q, 0.12, 1.5, 0.12, DARK); t.cyl(0, h + 1.9, 0, 1, 1, 1.7, '#8b6f57', 16); t.cyl(0, h + 3.6, 0, 1.14, 0.06, 0.7, '#5a3e3a', 16); }
  n.box(-w / 5, h + 0.45, -2, 0.7, 0.8, 0.7, '#8b5a48');
}
export function brooklyn(a, r) {
  for (const [z, dir] of [[13, 2], [35, 0]]) for (let i = 0; i < 4; i++) { const lot = a.at(11.4 + i * 8.45, z, dir); brownstone(lot, r, 8.4, r.int(3, 4)); }
  for (let x = 10; x < 42; x += 8) { a.item('tree', x, 24 + r.range(-1, 1), r.range(0.8, 1.05)); if (r.chance(0.4)) a.item('dumpster', x + 4, 22, 1); }
}
// santuário xintoísta
function torii(b, s) {
  for (const x of [-2.2, 2.2]) { b.cyl(x * s, 0, 0, 0.26 * s, 0.22 * s, 4.6 * s, RED, 16, { solid: true }); b.cyl(x * s, 0, 0, 0.36 * s, 0.36 * s, 0.35 * s, DARK, 16); }
  b.box(0, 3.55 * s, 0, 5.2 * s, 0.3 * s, 0.24 * s, RED, { bottom: true }); b.box(0, 3.85 * s, 0, 0.3 * s, 0.75 * s, 0.2 * s, RED);
  b.box(0, 4.55 * s, 0, 6 * s, 0.34 * s, 0.4 * s, RED, { bottom: true }); b.box(0, 4.89 * s, 0, 6.3 * s, 0.22 * s, 0.52 * s, DARK, { bottom: true });
  for (const x of [-3.15, 3.15]) b.box(x * s, 5 * s, 0, 0.5 * s, 0.22 * s, 0.52 * s, DARK);
}
const stoneLamp = (b) => { b.cyl(0, 0, 0, 0.3, 0.2, 0.25, '#98948c', 10, { solid: true }); b.cyl(0, 0.25, 0, 0.13, 0.13, 0.8, '#a5a199', 10); b.box(0, 1.05, 0, 0.55, 0.12, 0.55, '#98948c', { bottom: true }); b.box(0, 1.17, 0, 0.32, 0.3, 0.32, '#ffcf8a', { glow: true }); for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) b.box(x, 1.17, z, 0.08, 0.3, 0.08, '#a5a199'); b.cyl(0, 1.47, 0, 0.5, 0.08, 0.32, '#8a867f', 6); b.cyl(0, 1.79, 0, 0.09, 0.02, 0.16, '#8a867f', 8); };
export function santuario(a, r, ground) {
  ground.box(24, 0, 25, 4, 0.06, 38, '#a5a199');
  torii(a.at(24, 42), 1); torii(a.at(24, 30), 0.82);
  for (const z of [20, 25.5, 36]) for (const x of [20.6, 27.4]) stoneLamp(a.at(x, z));
  const s = a.at(24, 13);
  s.box(0, 0, 0, 14, 0.9, 10, '#8a867f', { solid: true }); for (let k = 0; k < 4; k++) s.box(0, 0, 5.9 - k * 0.3, 4, 0.22 * (k + 1), 0.3, '#a5a199', { solid: k < 2 });
  s.box(0, 0.9, -1, 9, 3.2, 6, TRIM); s.collide(0, 0.9, -1, 9, 3.2, 6);
  for (const x of [-5.4, -2, 2, 5.4]) for (const z of [-4, 3.4]) s.cyl(x, 0.9, z, 0.2, 0.2, 3.3, RED, 14);
  s.box(0, 0.9, 2.05, 3, 2.4, 0.06, '#4c3a30'); const n = s.fine(); for (let x = -1.35; x <= 1.4; x += 0.27) n.box(x, 0.9, 2.11, 0.05, 2.4, 0.04, '#d8c27a');
  s.box(0, 4.2, -0.3, 13, 0.3, 10, RED, { bottom: true }); s.roof(0, 4.5, -0.3, 14.4, 2.8, 11.4, '#2f4f4f', TRIM); s.box(0, 7.2, -0.3, 14.8, 0.35, 0.6, '#d8c27a');
  for (let i = 1; i < 10; i++) for (const k of [-1, 1]) n.box(0, 4.5 + 2.8 * (1 - i / 10), -0.3 + k * 5.7 * (i / 10), 14.42, 0.08, 0.12, '#2f3440');
  s.line(-1.6, 3.9, 4.3, 1.6, 3.9, 4.3, '#c9b79c', 0.12); for (const x of [-1, 0, 1]) n.box(x, 3.35, 4.3, 0.2, 0.55, 0.04, WHITE);
  for (let k = 0; k < 26; k++) { const x = r.chance(0.5) ? r.range(7, 15) : r.range(33, 41), z = r.range(7, 41); if (r.chance(0.3)) sakura(a, x, z, r.range(0.7, 1.1)); else a.item('tree', x, z, r.range(0.9, 1.4)); }
  for (let k = 0; k < 60; k++) a.item('grass', r.chance(0.5) ? r.range(6, 20) : r.range(28, 42), r.range(20, 44), r.range(0.6, 1));
}
// arrozais com casas de fazenda
export function campo(a, r, ground, water) {
  for (const x of [15.5, 33]) for (const z of [15.5, 33]) {
    if (x > 30 && z < 20 && r.chance(0.65)) continue;
    ground.box(x, 0, z, 15, 0.05, 15, '#6f8f45'); water(x, z, 14, 14, 0.062);
    for (let i = -6; i <= 6; i += 1.5) for (let k = -6; k <= 6; k += 1.7) a.item('grass', x + i, z + k, 0.75);
  }
  if (r.chance(0.55)) { // casa de fazenda de telhado alto
    const s = a.at(33, 14, 0);
    s.box(0, 0, 0, 9, 0.4, 7, '#8a867f'); s.box(0, 0.4, 0, 8.4, 2.6, 6.4, '#e8dcc4'); s.collide(0, 0, 0, 9, 3, 7);
    s.roof(0, 3, 0, 10.4, 3.2, 9, '#5a4a36', '#c9b79c'); s.box(0, 6.1, 0, 10.8, 0.3, 0.7, '#3a2a25');
    const n = s.fine(); for (let i = 1; i < 12; i++) for (const k of [-1, 1]) n.box(0, 3 + 3.2 * (1 - i / 12), k * 4.5 * (i / 12), 10.42, 0.09, 0.2, '#6b5a3e');
    for (const x of [-4.2, -1.4, 1.4, 4.2]) s.box(x, 0.4, 3.22, 0.18, 2.6, 0.1, '#4c3a30'); for (const x of [-2.8, 2.8]) { s.box(x, 1, 3.21, 2, 1.4, 0.04, r.chance(0.4) ? '#ffcf8a' : '#45627a'); n.box(x, 1.68, 3.26, 2, 0.06, 0.04, '#4c3a30'); for (let k = -0.8; k <= 0.8; k += 0.4) n.box(x + k, 1, 3.26, 0.05, 1.4, 0.04, '#4c3a30'); }
    s.box(0, 0.4, 3.22, 1.8, 2.1, 0.06, '#6e4b37');
  }
  for (let k = 0; k < 6; k++) a.item(r.chance(0.3) ? 'tree' : 'bush', r.range(6.5, 42), 24.3 + r.range(-0.6, 0.6), r.range(0.7, 1.1));
  utilityPole(a.at(24, 6), 24);
}
export function bosque(a, r) {
  for (let k = 0; k < 34; k++) a.item(r.chance(0.8) ? 'tree' : 'palm', r.range(5, 44), r.range(5, 44), r.range(0.8, 1.6));
  for (let k = 0; k < 24; k++) a.item('bush', r.range(5, 44), r.range(5, 44), r.range(0.8, 1.6));
  for (let k = 0; k < 90; k++) a.item('grass', r.range(5, 44), r.range(5, 44), r.range(0.8, 1.5));
  if (r.chance(0.15)) { torii(a.at(24, 30), 0.7); stoneLamp(a.at(21, 26)); }
}
// além da borda do mapa: serra coberta de mata, fechada
export function fora(a, r, height) {
  a.collide(24, -5, 24, 48, 60, 48);
  for (let k = 0; k < 22; k++) { const x = r.range(1, 47), z = r.range(1, 47), [wx, wz] = a.map(x, z); a.item('tree', x, z, r.range(1.2, 2.2), null, 0, height(wx, wz) - 0.3); }
}
