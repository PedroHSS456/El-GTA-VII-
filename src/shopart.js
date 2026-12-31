// Arte desenhada das lojas: cardápios, pôsteres, noren, geladeiras, prateleiras, telas. Atlas 1024x1536.
import * as THREE from 'three';

const R = {
  menu: [0, 0, 512, 256], chalk: [512, 0, 384, 256], clock: [896, 0, 128, 128], glass: [896, 128, 128, 128],
  fuji: [0, 256, 256, 384], sakura: [256, 256, 256, 384], ramen: [512, 256, 256, 384], scroll: [768, 256, 128, 384], map: [896, 256, 128, 192],
  noren: [0, 640, 512, 160], noren2: [512, 640, 512, 160], fridge: [0, 800, 512, 384], snacks: [512, 800, 512, 192], books: [512, 992, 512, 192],
  bank: [0, 1536, 512, 64], rates: [512, 1536, 256, 85], bottles: [0, 1184, 512, 160], mags: [512, 1184, 512, 160], game: [0, 1344, 256, 192], game2: [256, 1344, 256, 192], tv: [512, 1344, 256, 144], meds: [768, 1344, 256, 192],
};
export const ART = Object.fromEntries(Object.entries(R).map(([k, [x, y, w, h]]) => [k, [x / 1024, 1 - (y + h) / 1664, (x + w) / 1024, 1 - y / 1664]]));

export function shopArt() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1664;
  const g = cv.getContext('2d');
  let seed = 7; const rnd = (n) => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000 * n;
  const pick = (l) => l[rnd(l.length) | 0];
  const COL = ['#c4332b', '#e5a92d', '#2f8f5b', '#2f6f9f', '#e86aa6', '#f4f1e8', '#f06a3a', '#6b4fa3'];
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const text = (t, x, y, size, c, max) => { g.fillStyle = c; g.font = `900 ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, max); };
  const down = (t, x, y, size, c) => [...t].forEach((ch, i) => text(ch, x, y + i * size * 1.05, size, c));
  const at = (name, draw) => { const [x, y, w, h] = R[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); };

  at('menu', (w, h) => { // plaquinhas de madeira com o nome e o preço
    box(0, 0, w, h, '#3a261b');
    ['醤油ラーメン', '味噌ラーメン', '塩ラーメン', '豚骨', 'つけ麺', '餃子', '炒飯', '唐揚げ', '生ビール', '緑茶'].forEach((t, i) => {
      const x = 6 + i * 50; box(x, 10, 45, h - 20, i % 2 ? '#d9b98a' : '#e3c69a'); box(x, 10, 45, 4, '#8a5a3c');
      down(t, x + 22, 34, Math.min(27, 150 / t.length), '#2a1a10'); text(`${380 + i * 70 % 600}円`, x + 22, h - 30, 14, '#8c2b22', 42);
    });
  });
  at('chalk', (w, h) => {
    box(0, 0, w, h, '#22302a'); box(0, 0, w, 6, '#8a5a3c'); box(0, h - 6, w, 6, '#8a5a3c');
    text('☕ MENU', w / 2, 30, 30, '#f4f1e8');
    [['コーヒー', 420], ['カフェラテ', 520], ['抹茶ラテ', 580], ['チーズケーキ', 480], ['サンドイッチ', 650]].forEach(([t, p], i) => { text(t, 120, 74 + i * 36, 22, '#e8e4d8'); text(`¥${p}`, 310, 74 + i * 36, 22, '#ffd98a'); });
  });
  at('clock', () => { disc(64, 64, 62, '#2b2a33'); disc(64, 64, 55, '#f4f1e8'); for (let i = 0; i < 12; i++) disc(64 + Math.sin(i * 0.5236) * 45, 64 - Math.cos(i * 0.5236) * 45, 3, '#2b2a33'); g.strokeStyle = '#2b2a33'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(88, 48); g.moveTo(64, 64); g.lineTo(52, 24); g.stroke(); });
  at('glass', () => { g.strokeStyle = 'rgba(255,255,255,0.5)'; for (const [x, t] of [[10, 16], [42, 6], [84, 10]]) { g.lineWidth = t; g.beginPath(); g.moveTo(x - 40, 128); g.lineTo(x + 60, 0); g.stroke(); } });
  at('fuji', (w, h) => {
    box(0, 0, w, h, '#f1e3c8'); disc(178, 92, 46, '#c4332b');
    g.fillStyle = '#2f5f8f'; g.beginPath(); g.moveTo(0, 290); g.lineTo(96, 140); g.lineTo(160, 140); g.lineTo(256, 290); g.fill();
    g.fillStyle = '#f7f7f2'; g.beginPath(); g.moveTo(68, 184); g.lineTo(96, 140); g.lineTo(160, 140); g.lineTo(190, 186); g.lineTo(158, 170); g.lineTo(140, 196); g.lineTo(118, 172); g.lineTo(98, 192); g.fill();
    for (let y = 290; y < h; y += 14) for (let x = (y % 28) - 14; x < w + 20; x += 40) { disc(x, y + 14, 22, '#1f4d78'); disc(x, y + 17, 16, '#3f7fae'); }
    down('富士山', 34, 40, 28, '#2a1a10');
  });
  at('sakura', (w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2b2250'); s.addColorStop(1, '#d9798f'); box(0, 0, w, h, s); disc(190, 80, 34, '#fdf1d6');
    g.strokeStyle = '#2a1a18'; g.lineWidth = 9; g.beginPath(); g.moveTo(-10, 330); g.quadraticCurveTo(90, 250, 120, 130); g.moveTo(80, 240); g.lineTo(210, 190); g.stroke();
    for (let i = 0; i < 260; i++) { const [cx, cy] = pick([[120, 130], [210, 190], [70, 200], [160, 230], [60, 110]]); disc(cx + rnd(90) - 45, cy + rnd(70) - 35, 3 + rnd(6), pick(['#ffd3e0', '#ff9fbc', '#fbe6ee'])); }
    down('春の祭', 228, 250, 30, '#fff6ea');
  });
  at('ramen', (w, h) => {
    box(0, 0, w, h, '#c4332b'); disc(128, 190, 112, '#f4f1e8'); disc(128, 190, 94, '#d98a2b');
    g.strokeStyle = '#f6e08a'; g.lineWidth = 4; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(60 + i * 8, 150); g.bezierCurveTo(100 + i * 6, 190, 50 + i * 7, 220, 80 + i * 8, 250); g.stroke(); }
    disc(90, 160, 30, '#a5563c'); disc(90, 160, 18, '#d99a7a'); disc(170, 165, 26, '#fdfbf2'); disc(170, 165, 13, '#f2a21d'); box(150, 210, 56, 40, '#1d3b30'); for (let i = 0; i < 26; i++) disc(90 + rnd(80), 200 + rnd(50), 4, '#4f9a45');
    text('特製ラーメン', 128, 46, 40, '#fff6ea', 236); text('一杯 ¥780', 128, 348, 34, '#ffe08a');
  });
  at('scroll', (w, h) => { box(0, 0, w, h, '#4c3a30'); box(14, 24, w - 28, h - 48, '#efe4cc'); down('一期一会', 64, 84, 54, '#1c1410'); box(76, 320, 22, 22, '#b8332b'); });
  at('map', (w, h) => { box(0, 0, w, h, '#eef0e6'); g.strokeStyle = '#8b96a0'; g.lineWidth = 3; for (let i = 8; i < h; i += 22) { g.beginPath(); g.moveTo(0, i + rnd(8)); g.lineTo(w, i + rnd(8)); g.stroke(); } for (let i = 10; i < w; i += 26) box(i, 0, 3, h, '#8b96a0'); g.strokeStyle = '#2f8f5b'; g.lineWidth = 8; g.beginPath(); g.ellipse(64, 96, 42, 62, 0, 0, 7); g.stroke(); for (let i = 0; i < 7; i++) disc(rnd(w), rnd(h), 5, '#c4332b'); });
  for (const [name, base, ink, t] of [['noren', '#23355c', '#f4f1e8', 'ら ー め ん'], ['noren2', '#8c2b22', '#fdf1d6', '居 酒 屋']]) at(name, (w, h) => {
    box(0, 0, w, h, base); for (let i = 1; i < 5; i++) g.clearRect((i * w) / 5 - 3, 40, 6, h); box(0, 0, w, 12, '#1c1410'); text(t, w / 2, h / 2 + 12, 76, ink, w - 30); box(0, h - 10, w, 3, ink);
  });
  at('fridge', (w, h) => { // geladeira de bebidas
    box(0, 0, w, h, '#dfe9ee');
    for (let row = 0; row < 4; row++) {
      const y = row * 96; let x = 6;
      for (let door = 0; door < 8; door++) { const c = pick(COL), c2 = pick(COL); for (let k = 0; k < 2; k++, x += 31) { box(x + 6, y + 14, 12, 14, c); box(x + 8, y + 9, 8, 7, '#333'); g.fillStyle = c; g.beginPath(); g.moveTo(x + 6, y + 26); g.lineTo(x, y + 40); g.lineTo(x, y + 86); g.lineTo(x + 24, y + 86); g.lineTo(x + 24, y + 40); g.lineTo(x + 18, y + 26); g.fill(); box(x, y + 48, 24, 22, c2); disc(x + 12, y + 59, 6, '#f4f1e8'); box(x + 3, y + 38, 3, 46, 'rgba(255,255,255,0.55)'); } }
      box(0, y + 86, w, 10, '#98a4aa'); for (let t = 10; t < w; t += 62) box(t, y + 88, 34, 6, '#fdf6c0');
    }
    for (let x = 0; x <= w; x += 128) box(x - 4, 0, 8, h, '#6e7a80'); for (let x = 112; x < w; x += 128) box(x, 150, 7, 90, '#c8d0d4');
  });
  at('snacks', (w, h) => {
    box(0, 0, w, h, '#c9ced1');
    for (let row = 0; row < 3; row++) { let x = 4; while (x < w - 20) { const bw = 26 + rnd(26), c = pick(COL), n = 2 + (rnd(2) | 0); for (let k = 0; k < n && x < w - 20; k++, x += bw + 2) { box(x, row * 64 + 6, bw, 46, c); box(x, row * 64 + 6, bw, 6, 'rgba(255,255,255,0.45)'); disc(x + bw / 2, row * 64 + 30, bw / 3.2, '#f4f1e8'); box(x + 4, row * 64 + 40, bw - 8, 5, '#2b2a33'); } x += 5; } box(0, row * 64 + 52, w, 12, '#eef0f0'); for (let t = 8; t < w; t += 58) { box(t, row * 64 + 54, 30, 9, '#ffe45c'); text('¥128', t + 15, row * 64 + 59, 9, '#8c2b22'); } }
  });
  at('books', (w, h) => { box(0, 0, w, h, '#4c3a30'); for (let row = 0; row < 3; row++) { for (let x = 3; x < w - 8;) { const bw = 9 + rnd(13), bh = 42 + rnd(14), y = row * 64 + 60 - bh, c = pick(['#8c3b2e', '#2f4f6f', '#3f6b55', '#d9b98a', '#efe4cc', '#6b4f7a', '#2b2a33', '#c98a2d']); box(x, y, bw, bh, c); box(x + 1, y + 7, bw - 2, 3, '#e8d27a'); box(x + 1, y + bh - 10, bw - 2, 2, 'rgba(0,0,0,0.35)'); box(x + bw / 2 - 1, y + 15, 2, bh - 30, 'rgba(255,255,255,0.6)'); x += bw + 1; } box(0, row * 64 + 60, w, 4, '#a5784f'); } });
  at('bottles', (w, h) => { box(0, 0, w, h, '#1c1420'); for (let row = 0; row < 2; row++) { for (let x = 8; x < w - 24; x += 27) { const c = pick(['#5a8f4a', '#b8762a', '#7a3b2e', '#cfe4ea', '#3d5a8c', '#e8d27a']), y = row * 80; box(x + 7, y + 8, 7, 18, c); box(x + 6, y + 6, 9, 6, '#d8c27a'); box(x + 1, y + 24, 19, 46, c); box(x + 1, y + 40, 19, 18, '#efe4cc'); box(x + 4, y + 46, 13, 4, '#8c2b22'); box(x + 3, y + 26, 3, 42, 'rgba(255,255,255,0.4)'); } box(0, row * 80 + 70, w, 8, '#7a5a3a'); box(0, row * 80 + 68, w, 2, '#ffd98a'); } });
  at('mags', (w, h) => { box(0, 0, w, h, '#eef0f0'); for (let row = 0; row < 2; row++) for (let x = 6; x < w - 60; x += 63) { const c = pick(COL), y = row * 80 + 6; box(x, y, 56, 68, c); box(x + 4, y + 4, 48, 14, '#fff'); text(pick(['週刊', 'まんが', 'CITY', 'ゲーム', '旅']), x + 28, y + 12, 12, '#222'); disc(x + 28, y + 40, 14, '#f2c9a8'); box(x + 14, y + 50, 28, 18, pick(COL)); disc(x + 28, y + 30, 11, '#2b2a33'); } });
  for (const [name, sky, t] of [['game', '#101040', 'FIGHT!'], ['game2', '#062a2a', 'レース']]) at(name, (w, h) => { box(0, 0, w, h, sky); for (let i = 0; i < 60; i++) box(rnd(w), rnd(h), 3, 3, '#fff'); for (let x = 0; x < w; x += 24) box(x, 150 - rnd(50), 22, 60, pick(['#ff4fa3', '#3fe0ff', '#62ffb0'])); box(60, 90, 24, 60, '#ffb24a'); disc(72, 80, 14, '#f2c9a8'); box(170, 90, 24, 60, '#b98bff'); disc(182, 80, 14, '#f2c9a8'); box(16, 12, 90, 10, '#62ffb0'); box(150, 12, 90, 10, '#ff6b6b'); text(t, w / 2, 46, 34, '#fff06a'); });
  at('tv', (w, h) => { box(0, 0, w, h, '#3f7fae'); box(0, 100, w, 44, '#f4f1e8'); box(0, 100, 72, 44, '#c4332b'); text('NEWS', 36, 122, 20, '#fff'); text('今日の天気', 160, 122, 20, '#222'); disc(64, 56, 26, '#f2c9a8'); box(34, 78, 60, 22, '#2b2a33'); disc(180, 46, 22, '#ffd24a'); text('24°', 214, 76, 28, '#fff'); });
  at('meds', (w, h) => { box(0, 0, w, h, '#f4f6f4'); for (let row = 0; row < 4; row++) { for (let x = 4; x < w - 20; x += 24) { const c = pick(['#2f8f5b', '#2f6f9f', '#f06a3a', '#e86aa6', '#8fc7a0']), y = row * 48 + 6; box(x, y + 6, 20, 32, '#fff'); box(x, y + 6, 20, 10, c); box(x + 8, y + 22, 4, 12, c); box(x + 4, y + 26, 12, 4, c); } box(0, row * 48 + 44, w, 4, '#9aa3a8'); } });
  at('bank', (w, h) => { box(0, 0, w, h, '#1d2a44'); box(4, 4, w - 8, h - 8, '#d8b45a'); box(7, 7, w - 14, h - 14, '#1d2a44'); text('BANCO BRANDT  銀行', w / 2, h / 2 + 2, 38, '#f4e3b0', w - 24); });
  at('rates', (w, h) => { box(0, 0, w, h, '#101418'); [['USD', '156.2'], ['EUR', '169.8'], ['BRL', '28.4']].forEach(([c, v], i) => { text(c, 60, 16 + i * 26, 22, '#ffd98a'); text(v, 180, 16 + i * 26, 22, '#62ffb0'); }); });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
