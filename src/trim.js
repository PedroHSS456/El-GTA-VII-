// Trim sheet: uma única textura com faixas de fachada. Os prédios são montados repetindo as faixas.
import * as THREE from 'three';
import { wet } from './wet.js';
import { NOISE_GLSL } from './noise.js';
import { env } from './env.js';
import { rng } from './rng.js';

// 0 loja, 1 art déco, 2 varanda, 3 vidro, 4 escritório, 5 coroamento, 6 casa, 7 chapa
export const STRIP = { shop: 0, deco: 1, balcony: 2, glass: 3, office: 4, crown: 5, home: 6, metal: 7 };

export function trimMaterial() {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; return c; };
  const color = make(), light = make(), g = color.getContext('2d'), e = light.getContext('2d'), r = rng(12345);
  g.fillStyle = '#e9e6e2'; g.fillRect(0, 0, 1024, 1024); e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 1024);
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const pane = (x, y, w, h, chance = 0.34, power = 1) => {
    const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
    gr.addColorStop(0, '#48607e'); gr.addColorStop(0.55, '#26364e'); gr.addColorStop(1, '#1b2638');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (r() < chance) { e.fillStyle = r.pick(['#ffcf8a', '#ffe2b0', '#ffb35c', '#9fd8ff', '#ff8fd0']); e.globalAlpha = r.range(0.45, 0.95) * power; e.fillRect(x + 2, y + 2, w - 4, h - 4); e.globalAlpha = 1; }
  };
  for (let x = 0; x < 1024; x += 256) { // loja
    rect('#35303a', x + 6, 18, 244, 110); rect('#d8d3cc', x, 0, 256, 16);
    pane(x + 14, 30, 150, 94, 1, 0.45); pane(x + 178, 30, 64, 98, 1, 0.45);
    rect('#2a2630', x + 88, 30, 4, 94); rect('#f4f1ea', x + 6, 16, 244, 8);
  }
  for (let x = 0; x < 1024; x += 128) { rect('#cfc9c0', x, 128, 14, 128); rect('#f7f4ee', x + 14, 150, 100, 12); pane(x + 26, 166, 76, 68); rect('#bdb6ac', x + 26, 198, 76, 4); }
  for (let x = 0; x < 1024; x += 204.8) { pane(x + 18, 268, 168, 84); rect('#d8d3cc', x + 100, 268, 5, 84); g.globalAlpha = 0.55; rect('#9fd0d8', x + 8, 334, 188, 36); g.globalAlpha = 1; rect('#f4f1ea', x + 4, 330, 196, 6); rect('#a9a39a', x, 370, 205, 14); }
  for (let x = 0; x < 1024; x += 64) { pane(x + 2, 386, 60, 124, 0.22); }
  rect('#8d97a8', 0, 446, 1024, 3);
  for (let x = 0; x < 1024; x += 85.33) pane(x + 8, 536, 70, 76, 0.28);
  rect('#cfc9c0', 0, 620, 1024, 8);
  rect('#f4f1ea', 0, 640, 1024, 22); rect('#b9b2a8', 0, 662, 1024, 8); for (let x = 0; x < 1024; x += 64) rect('#d5cfc6', x + 16, 678, 32, 76);
  for (let x = 0; x < 1024; x += 256) for (const o of [30, 150]) { rect('#f7f4ee', x + o - 6, 790, 84, 76); pane(x + o, 796, 72, 64); rect('#f7f4ee', x + o + 34, 796, 4, 64); }
  for (let x = 0; x < 1024; x += 16) { rect('#c9c4bd', x, 896, 7, 128); rect('#f1eee8', x + 7, 896, 5, 128); }
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05; rect('#4a4038', r() * 1024, r() * 1024, r.range(2, 14), r.range(2, 40)); }
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // normal map tirado do próprio desenho: claro = saliente, vidro = fundo
  const bumps = make(), bg = bumps.getContext('2d'), src = g.getImageData(0, 0, 1024, 1024).data, out = bg.createImageData(1024, 1024);
  const hgt = (x, y) => { const i = (((y + 1024) % 1024) * 1024 + ((x + 1024) % 1024)) * 4; return (src[i] * 0.3 + src[i + 1] * 0.6 + src[i + 2] * 0.1) / 255; };
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
    const dx = (hgt(x - 2, y) - hgt(x + 2, y)) * 2.2, dy = (hgt(x, y + 2) - hgt(x, y - 2)) * 2.2, l = Math.hypot(dx, dy, 1), i = (y * 1024 + x) * 4;
    out.data[i] = 127.5 + (dx / l) * 127; out.data[i + 1] = 127.5 + (dy / l) * 127; out.data[i + 2] = 127.5 + 127 / l; out.data[i + 3] = 255;
  }
  bg.putImageData(out, 0, 0);
  const normal = tex(bumps); normal.colorSpace = THREE.NoColorSpace;
  const opts = { vertexColors: true, map: tex(color), emissive: 0xffffff, emissiveMap: tex(light), normalMap: normal, normalScale: new THREE.Vector2(2.6, 2.6) };
  // roughness map: vidro liso e brilhante, reboco fosco com variação
  const rough = make(), rg = rough.getContext('2d'), img = rg.createImageData(1024, 1024);
  for (let i = 0; i < src.length; i += 4) {
    const glass = src[i + 2] > src[i] * 1.25 && src[i + 2] < 120, p = i / 4, x = p % 1024, y = (p / 1024) | 0;
    const v = glass ? 34 : 190 + ((Math.sin(x * 0.11) + Math.sin(y * 0.07 + x * 0.013)) * 22) + ((x * 7 + y * 13) % 17);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  rg.putImageData(img, 0, 0);
  const roughness = tex(rough); roughness.colorSpace = THREE.NoColorSpace;
  const m = new THREE.MeshLambertMaterial(opts);
  const std = new THREE.MeshStandardMaterial({ ...opts, roughnessMap: roughness, roughness: 1, metalness: 0 });
  m.userData.std = std;
  std.onBeforeCompile = m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lamps: wet.lamps, skyTop: env.top, skyLow: env.low });
    s.vertexShader = 'varying vec3 tW, tN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntW = position; tN = normal;');
    s.fragmentShader = `uniform float lamps; uniform vec3 skyTop, skyLow; varying vec3 tW, tN;
      ${NOISE_GLSL}
    ` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= gGrime(tW); // manchas e granulado')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lamps * 1.5;')
      .replace('#include <opaque_fragment>', `
        vec4 tex = texture2D(map, vMapUv); // vidro (azul escuro) reflete o céu
        if (tex.b > tex.r * 1.25 && tex.b < .3) {
          vec3 v = normalize(cameraPosition - tW), rv = reflect(-v, normalize(tN));
          float f = .18 + .82 * pow(1. - abs(dot(v, normalize(tN))), 3.);
          outgoingLight += mix(skyLow, skyTop, clamp(rv.y * 1.6, 0., 1.)) * f * .7;
        }
        #include <opaque_fragment>`);
  };
  return m;
}
