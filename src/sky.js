import * as THREE from 'three';
import { wet } from './wet.js';
import { env } from './env.js';
import { noise } from './rng.js';

// hora, céu no alto, horizonte, cor do sol, força do sol, força ambiente, brilho das luzes
const KEYS = [
  [0, '#0a0a2a', '#2b1c52', '#9aa0ff', 0.25, 0.55, 1],
  [5, '#1c1a50', '#6a3f74', '#b9a0e8', 0.3, 0.65, 1],
  [6.5, '#5a78c8', '#ffab91', '#ffbe8f', 1.2, 1.0, 0.75],
  [9, '#4f9de8', '#cfe9ef', '#fff1da', 2.1, 1.35, 0.55],
  [15, '#3f8fe0', '#d4ecec', '#ffedc8', 2.1, 1.35, 0.55],
  [17.6, '#5a4fb0', '#ff8a6a', '#ff9a58', 1.7, 1.05, 0.8],
  [19, '#2a2070', '#e0569c', '#e07ad0', 0.7, 0.85, 1],
  [21, '#10103c', '#4a2670', '#9aa0ff', 0.3, 0.65, 1],
  [24, '#0a0a2a', '#2b1c52', '#9aa0ff', 0.25, 0.55, 1],
];
const DROPS = 2200;

function cloudTexture() {
  const n = 256, data = new Uint8Array(n * n * 4);
  const tile = (x, y, f) => noise(3, (x / n) * f, (y / n) * f, f) * (1 - x / n) * (1 - y / n) + noise(3, (x / n - 1) * f, (y / n) * f, f) * (x / n) * (1 - y / n)
    + noise(3, (x / n) * f, (y / n - 1) * f, f) * (1 - x / n) * (y / n) + noise(3, (x / n - 1) * f, (y / n - 1) * f, f) * (x / n) * (y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = tile(x, y, 6) * 0.55 + tile(x, y, 14) * 0.3 + tile(x, y, 34) * 0.15;
    data.fill(Math.max(0, Math.min(255, ((v - 0.5) * 1.7 + 0.5) * 255)), (y * n + x) * 4, (y * n + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export class Sky {
  constructor(scene) {
    this.top = new THREE.Color(); this.low = new THREE.Color(); this.tmp = new THREE.Color();
    this.night = 0; this.rain = 0; this.dropScale = 1; this.wet = null; this.lamps = 0; this.golden = 0; this.shaft = 0; this.sunDir = new THREE.Vector3(0, 1, 0); this.scene = scene;
    scene.background = this.low;
    scene.fog = new THREE.FogExp2(0xffffff, 0.01);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a70, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    env.top.value = this.top; env.low.value = this.low;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: this.top }, low: { value: this.low }, sunDir: { value: this.sunDir }, sunColor: { value: new THREE.Color() },
        clouds: { value: cloudTexture() }, time: { value: 0 }, cover: { value: 0 }, night: { value: 0 },
      },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, low, sunDir, sunColor; uniform sampler2D clouds; uniform float time, cover, night; varying vec3 d;
        void main(){
          vec3 v = normalize(d); float h = max(v.y, 0.);
          vec3 c = mix(low, top, pow(smoothstep(0.0, 0.7, h), 0.7));
          float s = max(dot(v, sunDir), 0.);
          // halo e disco do sol em alto alcance (estouram o bloom)
          c += sunColor * (pow(s, 8.) * .22 + pow(s, 90.) * .7) * (1. - night * .8) * (1. - cover);
          vec2 p = v.xz / (h + .18);
          float n = texture2D(clouds, p * .16 + time * .0016).r * .65 + texture2D(clouds, p * .47 - time * .0028).r * .35;
          float a = smoothstep(.54 - cover * .3, .8 - cover * .25, n) * smoothstep(.02, .22, h);
          vec3 cc = mix(low * 1.08, vec3(1.), .42 * (1. - night)) + sunColor * pow(s, 5.) * .5;
          cc *= 1. - smoothstep(.62, .95, n) * .28 - cover * .25;
          c = mix(c, mix(cc, low * 1.25, night * .8), a * .85);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = 1; // depois do cenário: pinta só o que sobrou
    this.sun.shadow.mapSize.set(1536, 1536);
    Object.assign(this.sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220 });
    Object.assign(this.sun.shadow, { bias: -0.0004, normalBias: 0.06, radius: 3.5 });
    scene.add(this.sun.target);
    this.shadowKey = '';
    this.orb = new THREE.Mesh(new THREE.CircleGeometry(14, 20), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false }));
    this.orb.renderOrder = 2;
    // prédios distantes no horizonte
    this.mountains = new THREE.Group();
    this.farMat = new THREE.MeshBasicMaterial({ fog: false });
    const block = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    for (let i = 0; i < 90; i++) {
      const ang = i * 0.0698 + Math.sin(i * 7) * 0.02, tall = 6 + ((i * 53) % 17) + (i % 23 < 7 ? (i * 31) % 34 : 0);
      if (ang > 3.9 && ang < 5.5) continue; // lado do mar
      const m = new THREE.Mesh(block, this.farMat);
      m.scale.set(8 + ((i * 29) % 11), tall, 8);
      m.position.set(Math.sin(ang) * 370, -6, -Math.cos(ang) * 370); m.lookAt(0, -6, 0); this.mountains.add(m);
    }
    // Monte Fuji, com neve no topo
    const fuji = (r0, r1, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 40, 1, true), mat); m.position.set(Math.sin(5.75) * 372, y + h / 2, -Math.cos(5.75) * 372); this.mountains.add(m); };
    this.snow = new THREE.MeshBasicMaterial({ fog: false });
    fuji(150, 27, 74, -8, this.farMat); fuji(46, 12, 25, 57.5, this.snow);
    // Tokyo Skytree ao longe
    for (const [r0, r1, h, y] of [[9, 3.4, 110, -6], [7, 7, 6, 74], [4.6, 4.6, 5, 98], [1.2, 0.6, 34, 104]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), this.farMat); m.position.set(Math.sin(0.95) * 360, y + h / 2, -Math.cos(0.95) * 360); this.mountains.add(m); }
    const stars = new Float32Array(900);
    for (let i = 0; i < 300; i++) {
      const a = Math.random() * 6.283, y = 0.15 + Math.random() * 0.85, q = Math.sqrt(1 - y * y);
      stars.set([Math.cos(a) * q * 390, y * 390, Math.sin(a) * q * 390], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(stars, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true }));
    this.drops = new Float32Array(DROPS * 6);
    for (let i = 0; i < DROPS; i++) this.resetDrop(i, Math.random() * 18 - 3);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(this.drops, 3));
    const fade = new Float32Array(DROPS * 8); // cada risco some na ponta de cima
    for (let i = 0; i < DROPS; i++) { const a = 0.25 + Math.random() * 0.75; fade.set([1, 1, 1, a, 1, 1, 1, 0], i * 8); }
    rg.setAttribute('color', new THREE.BufferAttribute(fade, 4));
    this.rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }));
    this.rainMesh.frustumCulled = false;
    this.follow = new THREE.Group();
    this.follow.add(this.dome, this.orb, this.stars, this.mountains);
    scene.add(this.hemi, this.sun, this.follow, this.rainMesh);
  }

  // o mundo é parado: o mapa de sombras só é refeito quando você anda ou o sol muda
  shadows(renderer, on, camera, world, size) {
    this.sun.castShadow = on;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.shadowKey = '';
    }
    const cx = Math.round(camera.position.x / 5) * 5, cz = Math.round(camera.position.z / 5) * 5, d = this.sunDir;
    const key = `${on},${cx},${cz},${Math.round(d.x * 60)},${Math.round(d.y * 60)},${world.chunks.size},${world.seed}`;
    if (key === this.shadowKey) return;
    this.shadowKey = key;
    this.sun.target.position.set(cx, 0, cz);
    this.sun.position.set(cx + d.x * 100, Math.max(0.25, d.y) * 100, cz + d.z * 100);
    renderer.shadowMap.needsUpdate = on;
  }

  resetDrop(i, y) {
    const x = Math.random() * 36 - 18, z = Math.random() * 36 - 18;
    this.drops.set([x, y, z, x + 0.09, y + 0.5 + Math.random() * 0.7, z + 0.03], i * 6);
  }

  update(dt, hour, rainAmount, camera, world, viewDist) {
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hour) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (hour - a[0]) / (b[0] - a[0]);
    const mix = (k) => a[k] + (b[k] - a[k]) * t;
    this.rain += (rainAmount - this.rain) * Math.min(1, dt);
    const gray = this.rain * 0.6;
    this.top.set(a[1]).lerp(this.tmp.set(b[1]), t);
    this.low.set(a[2]).lerp(this.tmp.set(b[2]), t);
    const lum = this.low.r * 0.3 + this.low.g * 0.5 + this.low.b * 0.2;
    this.tmp.setRGB(lum * 0.75, lum * 0.8, lum * 0.9);
    this.top.lerp(this.tmp, gray); this.low.lerp(this.tmp, gray);
    const fog = world.scene.fog;
    fog.color.copy(this.low);
    fog.density = (1.6 + this.rain * 0.8) / viewDist; // mais densa na chuva; some com a borda do mundo
    this.sun.color.set(a[3]).lerp(this.tmp.set(b[3]), t);
    this.sun.intensity = mix(4) * (1 - this.rain * 0.55);
    this.hemi.intensity = mix(5) * (1 - this.rain * 0.15);
    this.hemi.color.copy(this.top).lerp(this.tmp.set('#ffffff'), 0.65);
    this.night = Math.max(0, Math.min(1, (mix(6) - 0.55) / 0.45));
    // as luzes acendem no fim da tarde e apagam ao amanhecer
    const step = (e0, e1) => { const k = Math.max(0, Math.min(1, (hour - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
    const lamps = this.lamps = Math.max(step(17.4, 18.4), 1 - step(5.6, 6.6));
    wet.lamps.value = lamps; wet.time.value = (wet.time.value + dt) % 1000;
    // o chão molha rápido e seca devagar
    this.wet ??= rainAmount > 0 ? 1 : 0;
    this.wet = Math.max(0, Math.min(1, this.wet + dt * (this.rain > 0.1 ? this.rain / 10 : -1 / 60)));
    wet.amount.value = this.wet;
    world.glow.color.setScalar(1.05);
    world.sign.color.setScalar(0.6 + lamps * 0.4);
    world.beams.opacity = lamps * (0.16 + this.rain * 0.06);
    world.beams.visible = lamps > 0.02;
    this.golden = Math.max(0, 1 - Math.min(Math.abs(hour - 6.8), Math.abs(hour - 17.4)) / 2);
    this.farMat.color.copy(this.low).lerp(this.top, 0.55).multiplyScalar(0.82);
    this.snow.color.copy(this.farMat.color).lerp(this.tmp.setRGB(1, 1, 1), 0.6);

    const day = hour > 6 && hour < 18.5;
    const ang = (((day ? hour - 6 : hour - 18.5 + 24) % 24) / (day ? 12.5 : 11.5)) * Math.PI;
    const dir = this.orb.position.set(Math.cos(ang), Math.max(0.08, Math.sin(ang)) * 0.8, -0.45).normalize();
    this.sunDir.copy(dir);
    const u = this.dome.material.uniforms;
    u.sunColor.value.copy(this.sun.color); u.time.value = (u.time.value + dt) % 3600; u.cover.value = this.rain; u.night.value = this.night;
    this.shaft = (day ? 0.3 + this.golden * 0.75 : 0.12) * (1 - this.rain * 0.9);
    this.orb.position.multiplyScalar(380); this.orb.lookAt(0, 0, 0);
    this.orb.material.color.set(day ? '#fff0c4' : '#e8ecff');
    this.orb.visible = !day && this.rain < 0.3; // de dia o sol vem do próprio céu
    this.stars.material.opacity = this.night * (1 - this.rain);
    this.follow.position.copy(camera.position);

    this.rainMesh.visible = this.rain > 0.02;
    if (this.rainMesh.visible) {
      const n = Math.floor(DROPS * Math.min(1, this.rain) * this.dropScale);
      for (let k = 0; k < n; k++) {
        const o = k * 6, fall = dt * 22;
        this.drops[o] -= fall * 0.09; this.drops[o + 3] -= fall * 0.09;
        this.drops[o + 1] -= fall; this.drops[o + 4] -= fall;
        if (this.drops[o + 1] < -3) this.resetDrop(k, 15);
      }
      this.rainMesh.geometry.setDrawRange(0, n * 2);
      this.rainMesh.geometry.attributes.position.needsUpdate = true;
      this.rainMesh.material.color.copy(this.low).lerp(this.tmp.set('#ffffff'), 0.35);
      this.rainMesh.position.copy(camera.position);
    }
  }
}
