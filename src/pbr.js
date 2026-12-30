import { env } from './env.js';
// Texturas PBR geradas no aparelho: relevo (normal), rugosidade e variação de cor.
// O tipo de cada superfície vem da própria cor da peça; a projeção é pela posição no mundo.
import { wetInject } from './wet.js';
import * as THREE from 'three';
import { noise } from './rng.js';

const SIZE = 256, PX = 256;
const list = (s) => s.split(' ');
// 0 liso, 1 asfalto, 2 concreto, 3 reboco, 4 madeira, 5 telha, 6 terra/mato, 7 metal/chapa, 8 pedra
const BY_LAYER = {
  1: '#4a4a53 #8f8b86', 2: '#b4aea4 #98928a #b9b3a8 #77716b #aaa59c #6f6a66 #8a8d91 #cfc2a5',
  3: '#aee0f2 #ffb9a0 #f6f2ea #cfc3f0 #ffe2b8 #bfe8e0 #f7c6cf #e8dcc4 #c9b79c #b7c4c2 #d8b4a0 #9fa8b5 #e6e1d8 #8d7b6c #a7b59a #cfa38a #efece4',
  4: '#7a5c46 #9a6b47 #6e4b37 #8a6a4c #7d6a55 #6b4a3a #4c3a30 #c4452f #8c3b2e #3a2a25 #5d5a55 #3c2e28', 5: '#3d4a5c #5a3e3a #2f4f4f #6b5b73 #44484f #7a4b3a #34404c',
  6: '#5a6b45 #d9c08c #e8d3a2 #9a9c80 #87a362 #6d8a58 #83a466 #7c5c43 #8d7355 #5c7f3e #6f8f45 #4d7040',
  7: '#7d8a80 #8b6f57 #6f7f8a #8a5a3c #6e6a64 #8a4f32 #4f6f73 #9a7a3a #6f7a72 #9aa3a8',
  8: '#a5a199 #98948c #8a867f #94918a #a19d93',
  9: '#54a060 #3f8a55 #2f6b4a #6f9a63 #83ab6c #f2b7c6 #f7cdd6 #d8794f #e39a55 #3f6b55 #5f8a5a #769c5e #4f7a58 #8aa35a #6f9250 #8fb06a #7a9d5c #a5bd75 #b5c46a #5f8f4f #7aa857 #3f6b42 #557f45 #6d9450',
  10: '#f4f4f2 #d9534f #f2efe6 #4a7a96 #e5b25d #5c6b73 #88a47c #2f3440 #c98bb9 #3d6fb4 #3f8f6b #2b2a33 #1d1c22 #b9bcc2 #3b4048 #4c4742 #d7d5cf #c8c6c0 #c4332b #a82a24 #8f969c #dfe2e4',
  11: '#33465a #4a4650',
  12: '#3f7d84 #7ea3a8 #7fb0bd',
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
  (x, y) => { const g = n(x, y, 80, 12), p = n(x, y, 10, 13); return [g * 0.6, 0.7 + p * 0.2, 0.9 + g * 0.14 + p * 0.06]; },
  (x, y) => { const g = n(x, y, 96, 1), p = n(x, y, 6, 2); return [g, 0.62 + p * 0.3, 0.8 + g * 0.3 + p * 0.1]; },
  (x, y) => { const j = line(x % 128, 3) * line(y % 128, 3), g = n(x, y, 40, 3); return [j * (0.7 + g * 0.3), 0.85, (0.88 + g * 0.2) * (0.8 + j * 0.2)]; },
  (x, y) => { const g = n(x, y, 48, 4), s = n(x, y, 5, 5); return [g * 0.6, 0.9, 0.9 + g * 0.1 + s * 0.12]; },
  (x, y) => { const j = line(x % 42, 2), g = noise(7, x / 3 + n(x, y, 8, 6) * 6, y / 40, 7); return [j * (0.6 + g * 0.4), 0.55 + g * 0.3, (0.8 + g * 0.35) * (0.7 + j * 0.3)]; },
  (x, y) => { const c = Math.abs(Math.sin((x / 32) * Math.PI)), r = (y % 42) / 42; return [c * 0.6 + r * 0.4, 0.42, 0.72 + c * 0.2 + r * 0.15]; },
  (x, y) => { const g = n(x, y, 64, 8), p = n(x, y, 7, 9); return [g, 0.95, 0.72 + g * 0.35 + p * 0.2]; },
  (x, y) => { const c = 0.5 + 0.5 * Math.sin((x / 21.34) * Math.PI * 2), rust = Math.max(0, n(x, y, 9, 10) - 0.5) * 2; return [c, 0.34 + rust, 1 - rust * 0.45 + c * 0.08]; },
  (x, y) => { const row = (y / 64) | 0, j = line(y % 64, 4) * line((x + row * 48) % 96, 4), g = n(x, y, 30, 11); return [j * (0.6 + g * 0.4), 0.8, (0.85 + g * 0.3) * (0.7 + j * 0.3)]; },
  (x, y) => { const a = n(x, y, 22, 14), b = n(x, y, 52, 15), h = Math.abs(a - b) * 1.8; return [h, 0.75, 0.82 + h * 0.3 + b * 0.1]; }, // folhas
  (x, y) => { const g = n(x, y, 90, 16), p = n(x, y, 4, 17); return [g * 0.25, 0.3 + p * 0.2, 0.94 + g * 0.06 + p * 0.07]; }, // pintura
  (x, y) => { const p = n(x, y, 3, 18); return [p * 0.3, 0.12, 0.9 + p * 0.2]; }, // vidro
  (x, y) => { const h = 0.5 + 0.25 * (Math.sin((x + n(x, y, 8, 19) * 90) / 256 * Math.PI * 12) + n(x, y, 24, 20) - 0.5); return [h, 0.15, 0.9 + h * 0.18]; }, // água
];

// textura "grande" (repete a cada 17 m): R rachaduras, G remendos, B manchas largas, A variação miúda
const MS = 512;
function buildMacro() {
  const data = new Uint8Array(MS * MS * 4);
  const tile = (u, v, f, salt) => { // ruído sem emenda, u e v em 0..1
    const x = u * f, y = v * f;
    return (noise(11, x, y, salt) * (1 - u) + noise(11, x - f, y, salt) * u) * (1 - v) + (noise(11, x, y - f, salt) * (1 - u) + noise(11, x - f, y - f, salt) * u) * v;
  };
  const rnd = (i, j, s) => { const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  const edge = (u, v, cells, s) => { // distância até a borda da célula de Voronoi: desenha as trincas
    const x = u * cells, y = v * cells, ix = Math.floor(x), iy = Math.floor(y);
    let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = (ix + i + cells) % cells, cy = (iy + j + cells) % cells;
      const d = Math.hypot(ix + i + rnd(cx, cy, s) - x, iy + j + rnd(cx, cy, s + 1) - y);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return (b - a) / cells;
  };
  const patches = Array.from({ length: 9 }, (_, i) => [rnd(i, 1, 5), rnd(i, 2, 5), 0.03 + rnd(i, 3, 5) * 0.09, 0.02 + rnd(i, 4, 5) * 0.06]);
  for (let y = 0; y < MS; y++) for (let x = 0; x < MS; x++) {
    const u = x / MS, v = y / MS, o = (y * MS + x) * 4;
    const wu = u + (tile(u, v, 14, 1) - 0.5) * 0.05 + (tile(u, v, 60, 2) - 0.5) * 0.012, wv = v + (tile(u, v, 14, 3) - 0.5) * 0.05 + (tile(u, v, 60, 4) - 0.5) * 0.012;
    const big = 1 - Math.min(1, edge((wu + 1) % 1, (wv + 1) % 1, 5, 7) / 0.0042), fine = 1 - Math.min(1, edge((wu + 1) % 1, (wv + 1) % 1, 19, 9) / 0.0026);
    const zone = tile(u, v, 4, 5);
    const crack = Math.max(big * Math.min(1, Math.max(0, zone - 0.3) * 4), fine * Math.min(1, Math.max(0, tile(u, v, 6, 6) - 0.55) * 6));
    let patch = 0;
    for (const [px, py, hw, hh] of patches) {
      const dx = Math.abs(((wu * 0.3 + u * 0.7 - px + 1.5) % 1) - 0.5) - hw, dy = Math.abs(((wv * 0.3 + v * 0.7 - py + 1.5) % 1) - 0.5) - hh, d = Math.max(dx, dy);
      if (d < 0.004) patch = Math.max(patch, d > -0.003 ? 1 : 0.55); // borda de piche mais escura que o miolo
    }
    data[o] = crack * 255; data[o + 1] = patch * 255;
    data[o + 2] = Math.max(0, Math.min(1, (tile(u, v, 3, 8) * 0.6 + tile(u, v, 9, 9) * 0.3 + tile(u, v, 37, 10) * 0.1 - 0.5) * 2 + 0.5)) * 255;
    data[o + 3] = (tile(u, v, 48, 11) * 0.65 + tile(u, v, 170, 12) * 0.35) * 255;
  }
  const t = new THREE.DataTexture(data, MS, MS, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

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
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    macro = buildMacro();
    done(t);
  };
  setTimeout(step, 500);
}

let texture = null, macro = null, building = false;
const waiting = [];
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
    s.uniforms.surf = { value: texture }; s.uniforms.macro = { value: macro }; s.uniforms.skyTop = env.top; s.uniforms.skyLow = env.low;
    s.vertexShader = 'attribute float layer; flat varying float vLayer; varying vec3 vW, vN;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer = layer; vW = position; vN = normal;');
    s.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray surf; uniform sampler2D macro; float mH, mRough; uniform vec3 skyTop, skyLow; flat varying float vLayer; varying vec3 vW, vN; vec4 sf; vec3 tA, bA;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(vN); vec2 uv;
        if (an.y > an.x && an.y > an.z) { uv = vW.xz; tA = vec3(1,0,0); bA = vec3(0,0,1); }
        else if (an.x > an.z) { uv = vW.zy; tA = vec3(0,0,1); bA = vec3(0,1,0); }
        else { uv = vW.xy; tA = vec3(1,0,0); bA = vec3(0,1,0); }
        sf = texture(surf, vec3(uv * 0.5, floor(vLayer + 0.5)));
        diffuseColor.rgb *= max(0.25, 1.0 + (sf.a * 1.5 - 1.0) * 2.1);
        // desgaste em escala grande: trincas, remendos, manchas, peças de tons diferentes
        int L = int(vLayer + 0.5);
        vec4 mc = texture2D(macro, uv / 17.0), mf = texture2D(macro, uv.yx / 61.0 + 0.37);
        float wall = step(an.y, 0.5), crack = 0.0, patchW = 0.0, stain = 0.18, piece = 0.0;
        mH = 0.0; mRough = 0.0;
        if (L == 1) { crack = 1.0; patchW = 1.0; stain = 0.35; }
        else if (L == 2) { crack = 0.75; patchW = 0.25; stain = 0.3; piece = 0.16; }
        else if (L == 3) { crack = 0.45; stain = 0.28; }
        else if (L == 4) { stain = 0.3; piece = 0.3; }
        else if (L == 8) { crack = 0.5; stain = 0.35; piece = 0.26; }
        else if (L == 11 || L == 12) stain = 0.0;
        diffuseColor.rgb *= 1.0 + (mf.b - 0.5) * stain * 1.6 + (mc.b - 0.5) * stain + (mc.a - 0.5) * stain * 0.7;
        if (piece > 0.0) {
          vec2 cell = L == 4 ? vec2(floor(uv.x * 0.45), floor(uv.y * 6.1)) : L == 8 ? floor(uv * vec2(1.33, 2.0)) : floor(uv);
          float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
          diffuseColor.rgb *= 1.0 + (h - 0.5) * piece;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.04, 1.0, 0.94), step(0.7, fract(h * 7.3)));
        }
        if (patchW > 0.0) { float p = mc.g * patchW; diffuseColor.rgb *= 1.0 - p * 0.45; mRough -= p * 0.16; mH += p * 0.25; }
        if (crack > 0.0) { float c = mc.r * crack; diffuseColor.rgb *= 1.0 - c * 0.8; mH -= c * 1.4;
          if (L == 1) diffuseColor.rgb += vec3(0.035) * smoothstep(0.02, 0.35, c) * (1.0 - smoothstep(0.35, 0.8, c)); } // borda gasta, mais clara
        if (wall > 0.5 && (L == 2 || L == 3 || L == 8)) { // escorrido de chuva e sujeira no pé da parede
          float drip = smoothstep(0.52, 0.85, texture2D(macro, vec2(uv.x / 2.6, uv.y / 29.0)).a);
          diffuseColor.rgb *= (1.0 - drip * 0.2) * mix(0.8, 1.0, smoothstep(0.0, 0.9, vW.y + (mc.b - 0.5)));
        }
        if (L == 6 || L == 9) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.3, 1.05, 0.6), smoothstep(0.55, 0.85, mf.b) * 0.8);
        if (L == 7) { float r = smoothstep(0.6, 0.78, mc.b + (mc.a - 0.5) * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.07, 0.025), r * 0.75); mRough += r * 0.4; }
        if (L == 5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.11, 0.035), smoothstep(0.66, 0.85, mf.b) * 0.55);
        if (L == 1) { float oil = smoothstep(0.7, 0.86, mf.a * 0.3 + mc.b * 0.7); diffuseColor.rgb *= 1.0 - oil * 0.28; mRough -= oil * 0.3; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(sf.b + mRough, 0.3, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 bump = (sf.rg * 2.0 - 1.0) * 1.3;
        normal = normalize(normal + mat3(viewMatrix) * (tA * bump.x + bA * bump.y));
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
        float det = dot(px, r1);
        normal = normalize(abs(det) * normal - 0.012 * sign(det) * (dFdx(mH) * r1 + dFdy(mH) * r2));`)
      .replace('#include <opaque_fragment>', `
        // superfícies lisas (vidro, água, pintura) refletem as cores do céu
        float gloss = max(0.0, 0.72 - sf.b);
        if (gloss > 0.0) {
          vec3 rv = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
          float fres = 0.12 + 0.88 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
          outgoingLight += mix(skyLow, skyTop, saturate(rv.y)) * gloss * fres;
        }
        #include <opaque_fragment>`);
    wetInject(s);
  };
  return m;
}
