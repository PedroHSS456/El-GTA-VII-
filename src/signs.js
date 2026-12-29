// Letreiros neon (nomes inventados) num único atlas 512x512.
import * as THREE from 'three';

const V = ['MOTEL', 'HOTEL', 'BAR', 'PIZZA', 'SURF', 'CLUB', 'TACOS', 'PAWN'];
const H = ['OCEAN PALMS', 'SUNSET DINER', '24/7 MART', 'NEXUS RADIO', 'BAHIA LOUNGE', 'MARINA GYM', 'STOP', 'PALMA VISTA'];
const NEON = ['#ff4fa3', '#3fe0ff', '#ffb24a', '#b98bff', '#62ffb0', '#ff6b6b', '#fff06a', '#ff8ad8'];

export function signAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const frame = (x, y, w, h, c) => { g.fillStyle = '#17101f'; g.fillRect(x, y, w, h); g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.fillStyle = c; };
  V.forEach((t, i) => {
    frame(i * 64, 0, 64, 256, NEON[i]);
    const step = Math.min(46, 220 / t.length);
    g.font = `italic 900 ${step}px sans-serif`;
    [...t].forEach((c, k) => g.fillText(c, i * 64 + 32, 128 + (k - (t.length - 1) / 2) * step));
  });
  H.forEach((t, i) => {
    const x = (i % 2) * 256, y = 256 + (i >> 1) * 64;
    if (t === 'STOP') g.fillStyle = '#f4f1e8'; else frame(x, y, 256, 64, NEON[(i + 1) % 8]);
    g.font = `italic 900 ${t === 'STOP' ? 58 : 29}px sans-serif`;
    g.fillText(t, x + 128, y + 34, 236);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

export const vertical = (i) => [(i % 8) / 8, 0.5, (i % 8) / 8 + 0.125, 1];
export const horizontal = (i) => { const u = (i % 2) / 2, top = 0.5 - ((i % 8) >> 1) / 8; return [u, top - 0.125, u + 0.5, top]; };
export const STOP = horizontal(6);
