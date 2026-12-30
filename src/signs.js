// Letreiros neon (nomes inventados) num único atlas 512x512.
import * as THREE from 'three';

const V = ['MOTEL', 'HOTEL', 'BAR', 'PIZZA', 'SURF', 'CLUB', 'TACOS', 'PAWN'];
const H = ['OCEAN PALMS', 'SUNSET DINER', '24/7 MART', 'NEXUS RADIO', 'BAHIA LOUNGE', 'MARINA GYM', 'STOP', 'PALMA VISTA'];
const JV = ['カラオケ', 'ラーメン', '居酒屋', 'ホテル', '寿司', '書店', '電器', '喫茶店'];
const JH = ['らーめん 一番', 'コンビニ 24', 'たこ焼き', 'さくら薬局', '寿司 まる', '本と文具', '酒の田中', 'お茶 はなみ'];
const NEON = ['#ff4fa3', '#3fe0ff', '#ffb24a', '#b98bff', '#62ffb0', '#ff6b6b', '#fff06a', '#ff8ad8'];

export function signAtlas() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1024;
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
  // metade de baixo: letreiros japoneses, placas e nomes de rua
  JV.forEach((t, i) => {
    frame(i * 64, 512, 64, 256, NEON[(i + 3) % 8]);
    const step = Math.min(50, 220 / t.length); g.font = `900 ${step * 0.9}px sans-serif`;
    [...t].forEach((c, k) => g.fillText(c, i * 64 + 32, 640 + (k - (t.length - 1) / 2) * step));
  });
  JH.forEach((t, i) => {
    const x = (i % 2) * 256, y = 768 + (i >> 1) * 48;
    g.fillStyle = ['#f4f1e8', '#23355c', '#8c2b22', '#1d3b30'][i % 4]; g.fillRect(x, y, 256, 48);
    g.fillStyle = i % 4 ? '#f4f1e8' : '#8c2b22'; g.font = '900 30px sans-serif'; g.fillText(t, x + 128, y + 26, 230);
  });
  g.fillStyle = '#c4332b'; g.fillRect(0, 960, 256, 64); g.fillStyle = '#f4f1e8'; g.font = '900 46px sans-serif'; g.fillText('止まれ', 128, 993);
  g.fillStyle = '#c4332b'; g.fillRect(256, 960, 128, 64); g.fillStyle = '#f4f1e8'; g.fillText('STOP', 320, 993, 118);
  g.fillStyle = '#1f6b45'; g.fillRect(384, 960, 128, 64); g.fillStyle = '#f4f1e8'; g.font = '700 26px sans-serif'; g.fillText('PALM AV', 448, 993, 118);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

const uv = (x, y, w, h) => [x / 512, 1 - (y + h) / 1024, (x + w) / 512, 1 - y / 1024]; // recorte em pixels do canvas
export const vertical = (i) => uv((i % 8) * 64, 0, 64, 256);
export const horizontal = (i) => uv((i % 2) * 256, 256 + ((i % 8) >> 1) * 64, 256, 64);
export const STOP = horizontal(6);
export const JP = { vertical: (i) => uv((i % 8) * 64, 512, 64, 256), shop: (i) => uv((i % 2) * 256, 768 + ((i % 8) >> 1) * 48, 256, 48), tomare: uv(0, 960, 256, 64), stop: uv(256, 960, 128, 64), street: uv(384, 960, 128, 64) };
