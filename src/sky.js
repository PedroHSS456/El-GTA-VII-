import * as THREE from 'three';
import { black } from './pbr.js';

// hora, céu no alto, horizonte, cor do sol, força do sol, força ambiente, brilho das luzes
const KEYS = [
  [0, '#0b1030', '#232a52', '#8ea2ff', 0.25, 0.55, 1],
  [5, '#1b2250', '#5a4a72', '#b0a0e0', 0.3, 0.65, 1],
  [6.5, '#6f86c0', '#f4b7a0', '#ffc59a', 1.1, 1.0, 0.75],
  [9, '#79aee0', '#d9e8ea', '#fff1da', 1.9, 1.35, 0.55],
  [15, '#6fa6dd', '#dbe6e4', '#fff0d0', 1.9, 1.35, 0.55],
  [17.6, '#6a6fb0', '#ffab7a', '#ffa466', 1.4, 1.05, 0.8],
  [19, '#2c2f66', '#a8608a', '#c78bd0', 0.55, 0.8, 1],
  [21, '#0e1438', '#2c3262', '#8ea2ff', 0.28, 0.6, 1],
  [24, '#0b1030', '#232a52', '#8ea2ff', 0.25, 0.55, 1],
];
const DROPS = 1400;

export class Sky {
  constructor(scene) {
    this.top = new THREE.Color(); this.low = new THREE.Color(); this.tmp = new THREE.Color();
    this.night = 0; this.rain = 0; this.golden = 0; this.shaft = 0; this.sunDir = new THREE.Vector3(0, 1, 0); this.scene = scene;
    scene.background = this.low;
    scene.fog = new THREE.Fog(0xffffff, 40, 150);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a70, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 16, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: this.top }, low: { value: this.low } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 low; varying float h; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 0.55, h)),1.); \n#include <colorspace_fragment>\n }',
    }));
    this.dome.renderOrder = -1;
    this.orb = new THREE.Mesh(new THREE.CircleGeometry(14, 20), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false }));
    // montanhas no horizonte e o Fuji ao norte
    this.mountains = new THREE.Group();
    this.farMat = new THREE.MeshBasicMaterial({ fog: false }); this.fujiMat = this.farMat.clone(); this.snowMat = this.farMat.clone();
    const peak = (mat, ang, r, h, dist, top = 0, y = -6, seg = 24) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, seg, 1, true), mat);
      m.position.set(Math.sin(ang) * dist, y + h / 2, -Math.cos(ang) * dist); this.mountains.add(m);
    };
    for (let i = 0; i < 26; i++) peak(this.farMat, i * 0.2417, 45 + ((i * 37) % 30), 16 + ((i * 53) % 22), 370, 0, -6, 7);
    peak(this.fujiMat, -0.12, 150, 84, 355, 20);
    peak(this.snowMat, -0.12, 51.4, 27, 354.4, 19.8, 51);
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
    this.rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xbfd4ee, transparent: true, opacity: 0.45 }));
    this.rainMesh.frustumCulled = false;
    this.follow = new THREE.Group();
    this.follow.add(this.dome, this.orb, this.stars, this.mountains);
    scene.add(this.hemi, this.sun, this.follow, this.rainMesh);
  }

  // na passagem de brilho só o que emite luz aparece; o resto vira preto e continua escondendo
  lightPass(world, on) {
    if (on) {
      this.saved = { bg: this.scene.background, fog: this.scene.fog.color.clone(), rain: this.rainMesh.visible, beams: world.beams.visible };
      this.scene.background = null; this.scene.fog.color.setScalar(0);
    } else { this.scene.background = this.saved.bg; this.scene.fog.color.copy(this.saved.fog); }
    black.value = on ? 1 : 0; world.solid.color.setScalar(on ? 0 : 1); world.paint.color.setScalar(on ? 0 : 1);
    this.dome.visible = this.stars.visible = this.mountains.visible = !on;
    this.rainMesh.visible = on ? false : this.saved.rain;
    world.beams.visible = on ? false : this.saved.beams;
  }

  resetDrop(i, y) {
    const x = Math.random() * 36 - 18, z = Math.random() * 36 - 18;
    this.drops.set([x, y, z, x + 0.03, y + 0.55, z], i * 6);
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
    fog.near = viewDist * (0.45 - this.rain * 0.25); fog.far = viewDist * (1 - this.rain * 0.15);
    this.sun.color.set(a[3]).lerp(this.tmp.set(b[3]), t);
    this.sun.intensity = mix(4) * (1 - this.rain * 0.55);
    this.hemi.intensity = mix(5) * (1 - this.rain * 0.15);
    this.hemi.color.copy(this.top).lerp(this.tmp.set('#ffffff'), 0.65);
    this.night = Math.max(0, Math.min(1, (mix(6) - 0.55) / 0.45));
    world.glow.color.setScalar(0.6 + this.night * 0.55 + mix(6) * 0.25);
    world.sign.color.setScalar(0.55 + mix(6) * 0.35 + this.night * 0.3);
    world.beams.opacity = this.night * (0.5 + this.rain * 0.3);
    world.beams.visible = this.night > 0.02;
    this.golden = Math.max(0, 1 - Math.min(Math.abs(hour - 6.8), Math.abs(hour - 17.4)) / 2);
    this.farMat.color.copy(this.low).lerp(this.top, 0.55).multiplyScalar(0.82);
    this.fujiMat.color.copy(this.low).lerp(this.top, 0.75).multiplyScalar(0.8);
    this.snowMat.color.copy(this.low).lerp(this.tmp.set('#ffffff'), 0.55 * (1 - this.night * 0.7));

    const day = hour > 6 && hour < 18.5;
    const ang = (((day ? hour - 6 : hour - 18.5 + 24) % 24) / (day ? 12.5 : 11.5)) * Math.PI;
    const dir = this.orb.position.set(Math.cos(ang), Math.max(0.08, Math.sin(ang)) * 0.8, -0.45).normalize();
    this.sun.position.copy(dir); this.sunDir.copy(dir);
    this.shaft = (day ? 0.3 + this.golden * 0.75 : 0.12) * (1 - this.rain * 0.9);
    this.orb.position.multiplyScalar(380); this.orb.lookAt(0, 0, 0);
    this.orb.material.color.set(day ? '#fff0c4' : '#e8ecff');
    this.orb.visible = this.rain < 0.3;
    this.stars.material.opacity = this.night * (1 - this.rain);
    this.follow.position.copy(camera.position);

    this.rainMesh.visible = this.rain > 0.02;
    if (this.rainMesh.visible) {
      const n = Math.floor(DROPS * Math.min(1, this.rain));
      for (let k = 0; k < n; k++) {
        const o = k * 6, fall = dt * 17;
        this.drops[o + 1] -= fall; this.drops[o + 4] -= fall;
        if (this.drops[o + 1] < -3) this.resetDrop(k, 15);
      }
      this.rainMesh.geometry.setDrawRange(0, n * 2);
      this.rainMesh.geometry.attributes.position.needsUpdate = true;
      this.rainMesh.position.copy(camera.position);
    }
  }
}
