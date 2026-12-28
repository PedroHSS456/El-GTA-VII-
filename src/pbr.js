// Texturas PBR geradas no aparelho: relevo (normal), rugosidade e variação de cor.
// O tipo de cada superfície vem da própria cor da peça; a projeção é pela posição no mundo.
import * as THREE from 'three';
import { noise } from './rng.js';

const SIZE = 256, PX = 256;
const list = (s) => s.split(' ');
// 0 liso, 1 asfalto, 2 concreto, 3 reboco, 4 madeira, 5 telha, 6 terra/mato, 7 metal/chapa, 8 pedra
const BY_LAYER = {
  1: '#4a4a53 #8f8b86', 2: '#b4aea4 #98928a #b9b3a8 #77716b #aaa59c #6f6a66 #8a8d91 #cfc2a5',
  3: '#e8dcc4 #c9b79c #b7c4c2 #d8b4a0 #9fa8b5 #e6e1d8 #8d7b6c #a7b59a #cfa38a #efece4 #8c3b2e',
  4: '#9a6b47 #6e4b37 #8a6a4c #7d6a55 #6b4a3a #4c3a30', 5: '#3d4a5c #5a3e3a #2f4f4f #6b5b73 #44484f #7a4b3a #34404c',
  6: '#9a9c80 #87a362 #6d8a58 #83a466 #7c5c43 #8d7355 #5c7f3e #6f8f45 #4d7040',
  7: '#7d8a80 #8b6f57 #6f7f8a #8a5a3c #6e6a64 #8a4f32 #4f6f73 #9a7a3a #6f7a72 #9aa3a8',
  8: '#a5a199 #98948c #8a867f #94918a #a19d93',
};
export const LAYER_OF = new Map();
for (const [k, v] of Object.entries(BY_LAYER)) for (const c of list(v)) LAYER_OF.set(c, +k);

const n = (x, y, f, salt) => { // ruído que se repete sem emenda
  const u = (x / SIZE) * f, v = (y / SIZE) * f, a = x / SIZE, b = y / SIZE;
  return (noise(7, u, v, salt) * (1 - a) + noise(7, u - f, v, salt) * a) * (1 - b) + (noise(7, u, v - f, salt) * (1 - a) + noise(7, u - f, v - f, salt) * a) * b;
};
const line = (p, w) => (p < w ? 0 : 1);
// cada camada devolve [altura 0..1, rugosidade, cor]
const LAYERS = [
  () => [0.5, 0.75, 1],
  (x, y) => { const g = n(x, y, 96, 1), p = n(x, y, 6, 2); return [g, 0.62 + p * 0.3, 0.8 + g * 0.3 + p * 0.1]; },
  (x, y) => { const j = line(x % 128, 3) * line(y % 128, 3), g = n(x, y, 40, 3); return [j * (0.7 + g * 0.3), 0.85, (0.88 + g * 0.2) * (0.8 + j * 0.2)]; },
  (x, y) => { const g = n(x, y, 48, 4), s = n(x, y, 5, 5); return [g * 0.6, 0.9, 0.9 + g * 0.1 + s * 0.12]; },
  (x, y) => { const j = line(x % 42, 2), g = noise(7, x / 3 + n(x, y, 8, 6) * 6, y / 40, 7); return [j * (0.6 + g * 0.4), 0.55 + g * 0.3, (0.8 + g * 0.35) * (0.7 + j * 0.3)]; },
  (x, y) => { const c = Math.abs(Math.sin((x / 32) * Math.PI)), r = (y % 42) / 42; return [c * 0.6 + r * 0.4, 0.42, 0.72 + c * 0.2 + r * 0.15]; },
  (x, y) => { const g = n(x, y, 64, 8), p = n(x, y, 7, 9); return [g, 0.95, 0.72 + g * 0.35 + p * 0.2]; },
  (x, y) => { const c = 0.5 + 0.5 * Math.sin((x / 21.34) * Math.PI * 2), rust = Math.max(0, n(x, y, 9, 10) - 0.5) * 2; return [c, 0.34 + rust, 1 - rust * 0.45 + c * 0.08]; },
  (x, y) => { const row = (y / 64) | 0, j = line(y % 64, 4) * line((x + row * 48) % 96, 4), g = n(x, y, 30, 11); return [j * (0.6 + g * 0.4), 0.8, (0.85 + g * 0.3) * (0.7 + j * 0.3)]; },
];

function buildTexture(done) {
  const data = new Uint8Array(PX * PX * 4 * LAYERS.length), h = new Float32Array(PX * PX);
  const make = (fn, layer) => {
    const base = layer * PX * PX * 4;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const [height, rough, shade] = fn((x * SIZE) / PX, (y * SIZE) / PX), o = base + (y * PX + x) * 4;
      h[y * PX + x] = height;
      data[o + 2] = Math.min(1, rough) * 255; data[o + 3] = Math.min(1.5, shade) * 170;
    }
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const at = (i, j) => h[((j + PX) % PX) * PX + ((i + PX) % PX)], o = base + (y * PX + x) * 4;
      data[o] = 128 + Math.max(-127, Math.min(127, (at(x - 1, y) - at(x + 1, y)) * 150));
      data[o + 1] = 128 + Math.max(-127, Math.min(127, (at(x, y - 1) - at(x, y + 1)) * 150));
    }
  };
  let next = 0;
  const step = () => {
    make(LAYERS[next], next);
    if (++next < LAYERS.length) return setTimeout(step, 30);
  const t = new THREE.DataArrayTexture(data, PX, PX, LAYERS.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    done(t);
  };
  setTimeout(step, 500);
}

let texture = null, building = false;
const waiting = [];
export const black = { value: 0 }; // passagem de brilho: apaga também o reflexo

// chama `ready` quando as texturas estiverem prontas
export function prepare(ready) {
  if (texture) return ready();
  waiting.push(ready);
  if (building) return;
  building = true;
  buildTexture((t) => { texture = t; waiting.splice(0).forEach((f) => f()); });
}
export const isReady = () => !!texture;

export function pbrMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.surf = { value: texture }; s.uniforms.black = black;
    s.vertexShader = 'attribute float layer; flat varying float vLayer; varying vec3 vW, vN;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer = layer; vW = position; vN = normal;');
    s.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray surf; uniform float black; flat varying float vLayer; varying vec3 vW, vN; vec4 sf; vec3 tA, bA;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(vN); vec2 uv;
        if (an.y > an.x && an.y > an.z) { uv = vW.xz; tA = vec3(1,0,0); bA = vec3(0,0,1); }
        else if (an.x > an.z) { uv = vW.zy; tA = vec3(0,0,1); bA = vec3(0,1,0); }
        else { uv = vW.xy; tA = vec3(1,0,0); bA = vec3(0,1,0); }
        sf = texture(surf, vec3(uv * 0.5, floor(vLayer + 0.5)));
        diffuseColor.rgb *= sf.a * 1.5;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sf.b;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 bump = sf.rg * 2.0 - 1.0;
        normal = normalize(normal + mat3(viewMatrix) * (tA * bump.x + bA * bump.y));`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb *= 1.0 - black;\n#include <fog_fragment>');
  };
  return m;
}
