// particles.js — partículas com simulação CPU e renderização em um draw call GPU (WebGL1).
// Não usa compute shaders: compatível com WebGL1 / Chrome 85.
// Cada sistema é um THREE.Points, com atributos por partícula enviados à GPU.
import * as THREE from 'three';

const VERTEX = `
  attribute vec3 colorStart;
  attribute vec3 colorEnd;
  attribute float particleAge;
  attribute float particleLife;
  attribute float particleSize;
  attribute float particleSizeEnd;
  attribute float particleOpacity;
  attribute float particleOpacityEnd;
  attribute float particleAspect;
  attribute float particleAlive;
  uniform float pixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vAspect;
  void main() {
    float t = clamp(particleAge / max(particleLife, 0.0001), 0.0, 1.0);
    vColor = mix(colorStart, colorEnd, t);
    vAlpha = particleAlive * mix(particleOpacity, particleOpacityEnd, t);
    vAspect = particleAspect;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(mix(particleSize, particleSizeEnd, t) * pixelRatio * 180.0 / max(1.0, -mv.z), 1.0, 64.0);
  }
`;

const FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vAspect;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    p.x /= max(vAspect, 0.08);
    float d = length(p);
    float alpha = (1.0 - smoothstep(0.32, 0.5, d)) * vAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function range(v, fallback) {
  return Array.isArray(v) ? v : fallback;
}

export class ParticleSystem {
  constructor(opts = {}) {
    this.count = Math.max(1, Math.min(12000, Math.floor(opts.count || 500)));
    this.spawnRate = Math.max(0, opts.spawnRate == null ? this.count : opts.spawnRate);
    this.lifeRange = range(opts.life, [1, 3]);
    this.sizeRange = range(opts.size, [0.1, 0.3]);
    this.opacityRange = range(opts.opacity, [0.5, 1]);
    this.spinRange = range(opts.spin, [0, 0]);
    this.colorStart = (opts.color && opts.color[0]) || new THREE.Color(0xffffff);
    this.colorEnd = (opts.color && opts.color[1]) || this.colorStart;
    this.gravity = (opts.gravity || new THREE.Vector3(0, -9.8, 0)).clone();
    this.wind = (opts.wind || new THREE.Vector3()).clone();
    this.turbulence = Math.max(0, opts.turbulence || 0);
    this.spawnBox = opts.spawnBox || null;
    this.spawnSphere = opts.spawnSphere || null;
    this.followCamera = !!opts.followCamera;
    this.velocityRange = range(opts.velocity, [1, 3]);
    this.velocityDir = (opts.velocityDir || new THREE.Vector3(0, -1, 0)).clone().normalize();
    this.velocitySpread = Math.max(0, opts.velocitySpread || 0);
    this.rotate = opts.rotate !== false;
    this.time = 0;
    this._spawnAccum = 0;
    this._camera = null;
    this._position = new Float32Array(this.count * 3);
    this._velocity = new Float32Array(this.count * 3);
    this._age = new Float32Array(this.count);
    this._life = new Float32Array(this.count);
    this._size = new Float32Array(this.count);
    this._sizeEnd = new Float32Array(this.count);
    this._opacity = new Float32Array(this.count);
    this._opacityEnd = new Float32Array(this.count);
    this._aspect = new Float32Array(this.count);
    this._alive = new Float32Array(this.count);
    this._rotation = new Float32Array(this.count);
    this._spin = new Float32Array(this.count);
    this._colorStart = new Float32Array(this.count * 3);
    this._colorEnd = new Float32Array(this.count * 3);
    this._tmp = new THREE.Vector3();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this._position, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('colorStart', new THREE.BufferAttribute(this._colorStart, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('colorEnd', new THREE.BufferAttribute(this._colorEnd, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleAge', new THREE.BufferAttribute(this._age, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleLife', new THREE.BufferAttribute(this._life, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleSize', new THREE.BufferAttribute(this._size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleSizeEnd', new THREE.BufferAttribute(this._sizeEnd, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleOpacity', new THREE.BufferAttribute(this._opacity, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleOpacityEnd', new THREE.BufferAttribute(this._opacityEnd, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleAspect', new THREE.BufferAttribute(this._aspect, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('particleAlive', new THREE.BufferAttribute(this._alive, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, this.count);

    const material = opts.material || new THREE.ShaderMaterial({
      uniforms: { pixelRatio: { value: 1 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: opts.transparent !== false,
      depthWrite: opts.depthWrite === true,
      depthTest: opts.depthTest !== false,
      blending: opts.blending == null ? THREE.NormalBlending : opts.blending,
    });
    if (material.uniforms && material.uniforms.pixelRatio) material.uniforms.pixelRatio.value = 1;
    this.mesh = new THREE.Points(geo, material);
    // Partículas mudam de posição continuamente; bounds estáticos fariam o sistema sumir.
    this.mesh.frustumCulled = opts.frustumCulled === true;
    this.mesh.renderOrder = opts.renderOrder || 0;
    this.mesh.userData.particleSystem = this;
  }

  _spawn(i) {
    const p = this._tmp;
    if (this.spawnBox) {
      p.set(
        THREE.MathUtils.lerp(this.spawnBox.min.x, this.spawnBox.max.x, Math.random()),
        THREE.MathUtils.lerp(this.spawnBox.min.y, this.spawnBox.max.y, Math.random()),
        THREE.MathUtils.lerp(this.spawnBox.min.z, this.spawnBox.max.z, Math.random())
      );
      if (this.followCamera && this._camera) p.add(this._camera.position);
    } else if (this.spawnSphere) {
      const r = Math.cbrt(Math.random()) * this.spawnSphere.radius;
      const theta = Math.random() * Math.PI * 2;
      const z = Math.random() * 2 - 1;
      const q = Math.sqrt(1 - z * z);
      p.set(
        this.spawnSphere.center.x + r * q * Math.cos(theta),
        this.spawnSphere.center.y + r * z,
        this.spawnSphere.center.z + r * q * Math.sin(theta)
      );
    } else p.set(0, 0, 0);

    const o = i * 3;
    this._position[o] = p.x; this._position[o + 1] = p.y; this._position[o + 2] = p.z;
    const speed = THREE.MathUtils.lerp(this.velocityRange[0], this.velocityRange[1], Math.random());
    p.copy(this.velocityDir);
    if (this.velocitySpread > 0) {
      const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      p.applyAxisAngle(axis, (Math.random() * 2 - 1) * this.velocitySpread);
    }
    p.multiplyScalar(speed);
    this._velocity[o] = p.x; this._velocity[o + 1] = p.y; this._velocity[o + 2] = p.z;
    this._age[i] = 0;
    this._life[i] = THREE.MathUtils.lerp(this.lifeRange[0], this.lifeRange[1], Math.random());
    this._size[i] = this.sizeRange[0];
    this._sizeEnd[i] = this.sizeRange[1];
    this._opacity[i] = this.opacityRange[0];
    this._opacityEnd[i] = this.opacityRange[1];
    this._aspect[i] = this.aspect || 1;
    this._rotation[i] = Math.random() * Math.PI * 2;
    this._spin[i] = THREE.MathUtils.lerp(this.spinRange[0], this.spinRange[1], Math.random());
    this._colorStart[o] = this.colorStart.r; this._colorStart[o + 1] = this.colorStart.g; this._colorStart[o + 2] = this.colorStart.b;
    this._colorEnd[o] = this.colorEnd.r; this._colorEnd[o + 1] = this.colorEnd.g; this._colorEnd[o + 2] = this.colorEnd.b;
    this._alive[i] = 1;
  }

  update(dt, camera) {
    dt = Math.max(0, Math.min(0.05, dt || 0));
    this.time += dt;
    this._camera = camera || this._camera;
    if (this.mesh.material.uniforms && this.mesh.material.uniforms.pixelRatio) {
      this.mesh.material.uniforms.pixelRatio.value = Math.min(2, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
    }
    this._spawnAccum += this.spawnRate * dt;
    const wanted = Math.min(this.count, Math.floor(this._spawnAccum));
    let spawned = 0;
    for (let i = 0; i < this.count && spawned < wanted; i++) {
      if (this._alive[i] === 0) { this._spawn(i); spawned++; }
    }
    this._spawnAccum -= spawned;
    if (this._spawnAccum > this.count) this._spawnAccum = this.count;

    let alive = 0;
    for (let i = 0; i < this.count; i++) {
      if (this._alive[i] === 0) continue;
      this._age[i] += dt;
      if (this._age[i] >= this._life[i]) { this._alive[i] = 0; continue; }
      const o = i * 3;
      this._velocity[o] += (this.gravity.x + this.wind.x) * dt;
      this._velocity[o + 1] += (this.gravity.y + this.wind.y) * dt;
      this._velocity[o + 2] += (this.gravity.z + this.wind.z) * dt;
      if (this.turbulence > 0) {
        const t = this.turbulence * dt;
        this._velocity[o] += (Math.random() - 0.5) * t;
        this._velocity[o + 1] += (Math.random() - 0.5) * t;
        this._velocity[o + 2] += (Math.random() - 0.5) * t;
      }
      this._position[o] += this._velocity[o] * dt;
      this._position[o + 1] += this._velocity[o + 1] * dt;
      this._position[o + 2] += this._velocity[o + 2] * dt;
      this._rotation[i] += this._spin[i] * dt;
      alive++;
    }
    const a = this.mesh.geometry.attributes;
    a.position.needsUpdate = true; a.particleAge.needsUpdate = true; a.particleAlive.needsUpdate = true;
    a.colorStart.needsUpdate = true; a.colorEnd.needsUpdate = true;
    a.particleLife.needsUpdate = true; a.particleSize.needsUpdate = true; a.particleSizeEnd.needsUpdate = true;
    a.particleOpacity.needsUpdate = true; a.particleOpacityEnd.needsUpdate = true; a.particleAspect.needsUpdate = true;
    this.aliveCount = alive;
  }

  setSpawnRate(rate) { this.spawnRate = Math.max(0, rate || 0); }
  setWind(v) { this.wind.copy(v); }
  setGravity(v) { this.gravity.copy(v); }
  setTurbulence(v) { this.turbulence = Math.max(0, v || 0); }
  setSpawnBox(v) { this.spawnBox = v; }
  setSpawnSphere(v) { this.spawnSphere = v; }
  setEmitterPosition(v) { if (this.spawnSphere) this.spawnSphere.center.copy(v); }
  getAliveCount() { return this.aliveCount || 0; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

const color = (hex) => new THREE.Color(hex);
const box = (x, y0, y1, z) => new THREE.Box3(new THREE.Vector3(-x, y0, -z), new THREE.Vector3(x, y1, z));

export const ParticlePresets = {
  rain: (count = 1400, area = 24) => {
    const p = new ParticleSystem({
      count, spawnRate: count * 1.2, life: [0.45, 0.9], size: [0.7, 1.15],
      color: [color(0x9bbde8), color(0xc5d9f5)], opacity: [0.3, 0.55],
      gravity: new THREE.Vector3(0, -8, 0), wind: new THREE.Vector3(0.5, 0, 0.2),
      turbulence: 0.12, spawnBox: box(area, 10, 18, area), followCamera: true,
      velocity: [18, 23], velocityDir: new THREE.Vector3(0, -1, 0),
      velocitySpread: 0.035, rotate: false, blending: THREE.NormalBlending,
      depthWrite: false, frustumCulled: false, renderOrder: 8,
    });
    p.aspect = 0.12;
    return p;
  },
  fog: (count = 180, area = 35) => new ParticleSystem({
    count, spawnRate: 8, life: [12, 24], size: [5, 9], opacity: [0.025, 0.06],
    color: [color(0xc9d8e8), color(0x9eacc2)], gravity: new THREE.Vector3(),
    wind: new THREE.Vector3(0.25, 0, 0.12), turbulence: 0.035,
    spawnBox: box(area, 0, 4, area), velocity: [0.08, 0.2],
    velocityDir: new THREE.Vector3(1, 0, 0), velocitySpread: 2.2,
    blending: THREE.NormalBlending, depthWrite: false, renderOrder: 4,
  }),
  smoke: (count = 120, source = new THREE.Vector3()) => new ParticleSystem({
    count, spawnRate: 24, life: [1.5, 3.5], size: [0.8, 2.2], opacity: [0.24, 0],
    color: [color(0x55545a), color(0x24242a)], gravity: new THREE.Vector3(0, 1.4, 0),
    turbulence: 0.45, spawnSphere: { center: source.clone(), radius: 0.28 },
    velocity: [0.6, 1.8], velocityDir: new THREE.Vector3(0, 1, 0),
    velocitySpread: 0.55, blending: THREE.NormalBlending, depthWrite: false, renderOrder: 15,
  }),
  sparks: (count = 80, source = new THREE.Vector3()) => new ParticleSystem({
    count, spawnRate: 38, life: [0.25, 0.65], size: [0.12, 0.22], opacity: [1, 0],
    color: [color(0xffef9a), color(0xff4a16)], gravity: new THREE.Vector3(0, -9.8, 0),
    turbulence: 1.2, spawnSphere: { center: source.clone(), radius: 0.1 },
    velocity: [4, 10], velocityDir: new THREE.Vector3(0, 1, 0),
    velocitySpread: 1.25, blending: THREE.AdditiveBlending, depthWrite: false, renderOrder: 20,
  }),
  dust: (count = 110, source = new THREE.Vector3()) => new ParticleSystem({
    count, spawnRate: 24, life: [0.4, 1.2], size: [0.25, 0.8], opacity: [0.32, 0],
    color: [color(0xcbb99a), color(0x8e806d)], gravity: new THREE.Vector3(0, -1.2, 0),
    turbulence: 0.55, spawnSphere: { center: source.clone(), radius: 0.4 },
    velocity: [0.5, 2.4], velocityDir: new THREE.Vector3(0, 1, 0),
    velocitySpread: 1.4, depthWrite: false, renderOrder: 12,
  }),
  debris: (count = 90, source = new THREE.Vector3()) => new ParticleSystem({
    count, spawnRate: 18, life: [0.35, 1.1], size: [0.08, 0.22], opacity: [1, 0.65],
    color: [color(0x8b7967), color(0x55483d)], gravity: new THREE.Vector3(0, -12, 0),
    turbulence: 0.3, spawnSphere: { center: source.clone(), radius: 0.18 },
    velocity: [2, 7], velocityDir: new THREE.Vector3(0, 1, 0),
    velocitySpread: 1.7, blending: THREE.NormalBlending, depthWrite: true, renderOrder: 10,
  }),
  leaves: (count = 220, area = 35) => new ParticleSystem({
    count, spawnRate: 4, life: [12, 24], size: [0.18, 0.35], opacity: [0.75, 0.5],
    color: [color(0x4f873d), color(0x91a94b)], gravity: new THREE.Vector3(0, -0.45, 0),
    wind: new THREE.Vector3(1.1, 0, 0.5), turbulence: 0.25,
    spawnBox: box(area, 7, 14, area), velocity: [0.3, 1],
    velocityDir: new THREE.Vector3(0, -0.2, 0), velocitySpread: 2.4,
    blending: THREE.NormalBlending, depthWrite: false, renderOrder: 9,
  }),
};
