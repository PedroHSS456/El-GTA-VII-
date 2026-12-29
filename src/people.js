// Pessoas articuladas: joelhos e cotovelos dobram; cada parte é uma única malha lisa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const material = new THREE.MeshLambertMaterial({ vertexColors: true });
const cache = new Map();

function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 20) => new THREE.SphereGeometry(r, seg, Math.max(8, seg - 6)).scale(sx, sy, sz).translate(x, y, z);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// perfil torneado: [raio, altura] de baixo para cima
const lathe = (pts, flat = 1, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).scale(1, 1, flat);

function build([shirt, pants, skin, hair], style, woman) {
  const merge = (list) => mergeGeometries(list.map(([g, c]) => paint(g, c)));
  const dark = '#2b2a33', lip = '#a9605a', shoe = style % 2 ? '#f4f4f2' : '#2b2a33';
  const sleeve = style % 3 === 0 ? shirt : skin; // manga longa ou curta

  const torso = [
    [lathe(woman ? [[0.155, 0.9], [0.128, 1.03], [0.155, 1.17], [0.19, 1.29], [0.19, 1.38], [0.172, 1.43], [0.115, 1.47], [0.055, 1.495]] : [[0.16, 0.9], [0.156, 1.03], [0.188, 1.19], [0.224, 1.32], [0.234, 1.385], [0.212, 1.43], [0.14, 1.475], [0.06, 1.505]], 0.64), shirt],
    [lathe([[0.001, 0.84], [0.12, 0.855], [woman ? 0.185 : 0.168, 0.9], [woman ? 0.163 : 0.162, 0.99], [0.001, 0.99]], 0.7), pants],
    [lathe([[0.164, 0.955], [0.166, 1.0]], 0.72), dark], // cinto
    [box(0.045, 0.035, 0.02, 0, 0.977, 0.118), '#d8c27a'],
    [lathe([[0.058, 1.45], [0.052, 1.57]], 1), skin],
    [new THREE.TorusGeometry(0.066, 0.016, 5, 14).rotateX(Math.PI / 2).translate(0, 1.485, 0), style % 3 === 1 ? '#f4f4f2' : shirt],
    // cabeça e rosto
    [ball(0.125, 0, 1.69, 0, 0.94, 1.1, 1, 18), skin],
    [ball(0.07, 0, 1.62, 0.04, 1.15, 0.75, 1), skin], // queixo
    [new THREE.ConeGeometry(0.02, 0.065, 6).rotateX(-0.25).translate(0, 1.678, 0.128), skin],
    [ball(0.028, 0, 1.63, 0.108, 1.2, 0.34, 0.5, 8), lip],
  ];
  for (const s of [-1, 1]) {
    torso.push([ball(0.021, s * 0.045, 1.71, 0.109, 1.2, 0.75, 0.6, 8), '#f4f4f2'], [ball(0.01, s * 0.045, 1.71, 0.123, 1, 1, 0.7, 8), '#2a1d18']);
    torso.push([box(0.05, 0.011, 0.018, s * 0.046, 1.737, 0.117), hair], [ball(0.03, s * 0.117, 1.69, -0.005, 0.45, 1, 0.75, 8), skin]);
  }
  if (style % 3 === 1) for (let i = 0; i < 4; i++) torso.push([ball(0.009, 0, 1.4 - i * 0.09, (woman ? 0.12 : 0.148) - i * 0.011, 1, 1, 1, 6), '#f4f4f2']);
  if (style % 3 === 2 && !woman) { const dk = '#' + new THREE.Color(shirt).multiplyScalar(0.72).getHexString(); torso.push([box(0.085, 0.008, 0.01, 0.085, 1.33, 0.13), dk], [box(0.008, 0.08, 0.01, 0.045, 1.29, 0.133), dk], [box(0.008, 0.08, 0.01, 0.125, 1.29, 0.122), dk], [box(0.085, 0.008, 0.01, 0.085, 1.25, 0.128), dk]); }
  // cabelo
  const cap = () => new THREE.SphereGeometry(0.134, 30, 16, 0, 6.29, 0, 1.55).scale(0.96, 1.08, 1.04).rotateX(-0.42).translate(0, 1.705, -0.008);
  const hat = style % 7 === 3;
  torso.push([cap(), hat ? shirt : hair]);
  if (hat) torso.push([box(0.17, 0.018, 0.11, 0, 1.768, 0.15), shirt]);
  if (woman) {
    torso.push([ball(0.125, 0, 1.64, -0.055, 1.08, 1.25, 0.7), hair]);
    if (style % 2) torso.push([ball(0.065, 0, 1.55, -0.14, 0.8, 1.7, 0.8), hair]);
    for (const s of [-1, 1]) torso.push([ball(0.008, s * 0.128, 1.655, 0.01, 1, 1, 1, 6), '#d8c27a']);
  } else if (style % 5 === 2) torso.push([ball(0.075, 0, 1.615, 0.048, 1.15, 0.7, 0.9), hair]);
  else if (style % 5 === 4) torso.push([ball(0.075, 0, 1.815, 0.01, 1.15, 0.6, 1.2), hair]);

  for (const s of [-1, 1]) { // pálpebras, narinas e sulco do pescoço
    torso.push([ball(0.023, s * 0.045, 1.725, 0.104, 1.2, 0.34, 0.7, 12), skin], [ball(0.012, s * 0.013, 1.655, 0.128, 1, 0.8, 0.9, 10), skin]);
  }

  const dk = (c, k = 0.7) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  for (const s of [-1, 1]) { // gola, bolsos da calça, passantes e cílios
    if (style % 3 === 1) torso.push([box(0.07, 0.018, 0.045, s * 0.043, 1.472, 0.082).rotateZ(0), shirt]);
    torso.push([box(0.008, 0.09, 0.012, s * 0.1, 0.9, woman ? 0.108 : 0.1), dk(pants)], [box(0.075, 0.008, 0.012, s * 0.065, 0.93, -0.12), dk(pants)], [box(0.018, 0.055, 0.012, s * 0.09, 0.978, 0.108), pants]);
    torso.push([box(0.042, 0.005, 0.01, s * 0.045, 1.723, 0.121), '#1d1c22']);
  }
  torso.push([box(0.006, 0.12, 0.012, 0, 0.89, 0.12), dk(pants)], [box(0.008, woman ? 0.4 : 0.44, 0.008, 0, 1.22, woman ? 0.108 : 0.128), dk(shirt, 0.86)]);
  for (let i = 0; i < 26; i++) { // mechas
    const a = i * 2.4, k = (i + 0.5) / 26, r = Math.sqrt(k) * 0.105;
    if (style % 7 !== 3) torso.push([ball(0.026, Math.cos(a) * r, 1.705 + Math.sqrt(Math.max(0, 0.02 - r * r)) * 1.02, -0.02 + Math.sin(a) * r * 0.95, 0.95, 0.34, 2.1, 10), i % 4 ? hair : dk(hair, 1.25)]);
  }
  if (style % 6 === 1) for (const s of [-1, 1]) { torso.push([new THREE.TorusGeometry(0.027, 0.004, 6, 20).translate(s * 0.045, 1.71, 0.133), dark], [box(0.006, 0.006, 0.13, s * 0.1, 1.715, 0.07), dark]); }
  if (style % 6 === 1) torso.push([box(0.035, 0.006, 0.006, 0, 1.718, 0.133), dark]);
  if (style % 8 === 5) torso.push([box(0.25, 0.32, 0.11, 0, 1.22, -0.2), '#4f6f73'], [box(0.18, 0.13, 0.03, 0, 1.15, -0.265), '#43615f'], [box(0.035, 0.33, 0.02, -0.13, 1.3, 0.12), '#43615f'], [box(0.035, 0.33, 0.02, 0.13, 1.3, 0.12), '#43615f']);

  const thigh = [[lathe([[0.062, -0.45], [0.072, -0.3], [0.095, -0.06], [0.08, 0.03]]), pants], [ball(0.064, 0, -0.43, 0), pants]];
  const short = woman && style % 4 === 0;
  const shin = [
    [lathe([[0.042, -0.42], [0.05, -0.34], [0.068, -0.14], [0.06, 0.01]]), short ? skin : pants],
    [ball(0.062, 0, -0.415, 0.035, 0.95, 0.72, 1.75), shoe], [new THREE.CylinderGeometry(0.061, 0.061, 0.026, 14).scale(1, 1, 1.78).translate(0, -0.452, 0.035), shoe === dark ? '#17161b' : '#b9b3a8'],
  ];
  for (let i = 0; i < 3; i++) shin.push([box(0.06, 0.008, 0.012, 0, -0.372 - i * 0.008, 0.08 + i * 0.025), shoe === dark ? '#8a8d91' : dark]);
  shin.push([lathe([[0.047, -0.385], [0.05, -0.355]]), short ? '#f4f4f2' : dk(pants)]); // barra da calça
  const upper = [[lathe([[0.042, -0.3], [0.05, -0.18], [0.056, -0.08], [0.05, -0.03], [0.038, 0.005], [0.02, 0.022], [0.001, 0.028]]), shirt], [ball(0.043, 0, -0.29, 0), sleeve]];
  const lower = [[lathe([[0.028, -0.27], [0.036, -0.18], [0.043, 0]]), sleeve], [ball(0.036, 0, -0.32, 0.005, 0.75, 1.3, 1), skin]];
  lower.push([lathe(sleeve === skin ? [[0.033, -0.26], [0.033, -0.245]] : [[0.033, -0.265], [0.035, -0.235]]), sleeve === skin ? skin : dk(shirt, 0.75)]);
  const thumb = [ball(0.016, 0, -0.3, 0.034, 1, 1.7, 1, 6), skin];
  lower.push(thumb);
  for (let i = 0; i < 4; i++) lower.push([ball(0.006, 0, -0.392, -0.022 + i * 0.015, 1, 1, 1, 6), '#e8b9a6']); // unhas
  for (let i = 0; i < 4; i++) lower.push([ball(0.011, 0, -0.372, -0.022 + i * 0.015, 1.1, 1.9, 0.9, 6), skin]);
  if (style % 4 === 1) lower.push([lathe([[0.033, -0.25], [0.033, -0.22]]), dark]); // relógio

  return { torso: merge(torso), thigh: merge(thigh), shin: merge(shin), upper: merge(upper), lower: merge(lower) };
}

export function person(look) {
  let h = 0; for (const ch of look.join('')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const woman = h % 2 === 1, key = look.join();
  const parts = cache.get(key) || cache.set(key, build(look, h >>> 3, woman)).get(key);
  const g = new THREE.Group();
  const add = (parent, geometry, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m; };
  add(g, parts.torso);
  const limb = (first, second, x, y, len) => {
    const top = add(g, first, x, y), joint = add(top, second, 0, len, 0);
    return [top, joint];
  };
  const legs = [-0.095, 0.095].map((x) => limb(parts.thigh, parts.shin, x, 0.9, -0.43));
  const shoulder = woman ? 0.19 : 0.228;
  const arms = [-shoulder, shoulder].map((x) => limb(parts.upper, parts.lower, x, 1.385, -0.29));
  arms.forEach(([a], i) => { a.rotation.z = (i ? 1 : -1) * 0.1; });
  g.scale.setScalar(woman ? 0.965 : 1.0 + ((h >>> 9) % 5) * 0.008);
  g.userData.walk = (phase, amount) => {
    const s = Math.sin(phase), c = Math.cos(phase);
    legs.forEach(([hip, knee], i) => { const d = i ? -1 : 1; hip.rotation.x = s * d * 0.55 * amount; knee.rotation.x = Math.max(0, c * d) * 0.9 * amount; });
    arms.forEach(([sh, el], i) => { const d = i ? 1 : -1; sh.rotation.x = s * d * 0.45 * amount; el.rotation.x = -0.12 - (0.25 + s * d * -0.2) * amount; });
  };
  g.userData.walk(0, 0);
  return g;
}

export const randomLook = (r) => [r.pick(['#ff4d6d', '#27b4c9', '#ffb52e', '#f4f4f2', '#3fae6a', '#8d5cf0', '#d9534f', '#2f3440']), r.pick(['#2f4a6d', '#2b2a33', '#7a5c46', '#b9b3a8', '#44484f']), r.pick(['#f0c7a4', '#d5a07a', '#b97f5e', '#8d5a3f', '#5e3b29']), r.pick(['#2a1d18', '#1d1c22', '#6b4a3a', '#c9a14a', '#b9bcc2', '#8a3b2a'])];
