// Letreiros japoneses desenhados num único atlas 512x512 (uma textura só para o mundo inteiro).
import * as THREE from 'three';

const V = ['ラーメン', '居酒屋', '喫茶店', '薬局', '古本屋', '寿司', '銭湯', 'カラオケ'];
const H = ['さくら商店', '中華そば', 'たばこ', '駅前通り', 'ゆうひ食堂', '写真館', '止まれ', '郵便'];
const BG = ['#b8342c', '#1f3a5f', '#f2ead8', '#2d6a55', '#d8862f', '#f2ead8', '#3b3a6b', '#9b2d55'];

export function signAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const paint = (x, y, w, h, bg) => {
    if (!bg) return '#ffffff';
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    const ink = bg === '#f2ead8' ? '#2a2530' : '#fff3da';
    g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, w - 10, h - 10);
    return ink;
  };
  V.forEach((text, i) => {
    g.fillStyle = paint(i * 64, 0, 64, 256, BG[i]);
    const chars = [...text], step = Math.min(56, 230 / chars.length);
    g.font = `bold ${Math.min(42, step)}px sans-serif`;
    chars.forEach((c, k) => g.fillText(c === 'ー' ? '｜' : c, i * 64 + 32, 128 + (k - (chars.length - 1) / 2) * step));
  });
  H.forEach((text, i) => {
    const x = (i % 2) * 256, y = 256 + (i >> 1) * 64;
    g.fillStyle = paint(x, y, 256, 64, text === '止まれ' ? null : BG[(i + 1) % 8]);
    g.font = `bold ${text === '止まれ' ? 56 : 36}px sans-serif`;
    g.fillText(text, x + 128, y + 34);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// [u0, v0, u1, v1] de cada letreiro
export const vertical = (i) => [(i % 8) / 8, 0.5, (i % 8) / 8 + 0.125, 1];
export const horizontal = (i) => { const u = (i % 2) / 2, top = 0.5 - ((i % 8) >> 1) / 8; return [u, top - 0.125, u + 0.5, top]; };
export const STOP = horizontal(6);
export const POST = horizontal(7);
