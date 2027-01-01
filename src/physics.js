// Física de corpo rígido dos objetos soltos da rua (cone, lixeira, caixote): gravidade, quique,
// atrito, giro por impulso nos cantos, empurrão do jogador e dos carros, batida nas paredes.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { rng } from './rng.js';

const TYPES = {
  cone: { h: [0.22, 0.36, 0.22], m: 2, draw(b) { b.box(0, 0, 0, 0.44, 0.05, 0.44, '#26252b', { bottom: true }); b.cyl(0, 0.05, 0, 0.17, 0.11, 0.25, '#ff6a2a', 12); b.cyl(0, 0.3, 0, 0.11, 0.08, 0.16, '#f4f4f2', 12); b.cyl(0, 0.46, 0, 0.08, 0.04, 0.26, '#ff6a2a', 12); } },
  lixeira: { h: [0.27, 0.42, 0.27], m: 8, draw(b) { b.cyl(0, 0, 0, 0.24, 0.27, 0.72, '#3f6f8f', 14); for (const y of [0.16, 0.54]) b.cyl(0, y, 0, 0.275, 0.275, 0.035, '#2c516b', 14); b.cyl(0, 0.72, 0, 0.29, 0.27, 0.07, '#b9bcc2', 14); b.box(0, 0.79, 0, 0.16, 0.05, 0.05, '#5d6167'); } },
  caixote: { h: [0.28, 0.2, 0.2], m: 4, draw(b) { b.box(0, 0, 0, 0.52, 0.4, 0.36, '#a9743f', { bottom: true }); for (const y of [0.04, 0.3]) b.box(0, y, 0, 0.56, 0.06, 0.4, '#7c5230', { bottom: true }); for (const x of [-0.25, 0.25]) b.box(x, 0, 0, 0.06, 0.41, 0.41, '#8a5a34', { bottom: true }); } },
};
const MAX = 20; // de cada tipo
const v3 = () => new THREE.Vector3();
const a = v3(), c = v3(), d = v3(), e = v3(), r = v3(), n = v3(), up = new THREE.Vector3(0, 1, 0), dq = new THREE.Quaternion(), inv = new THREE.Quaternion();

export class Physics {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.bodies = []; this.spawned = new Map(); this.last = new Map(); this.meshes = {}; this.dirty = true;
    for (const [name, t] of Object.entries(TYPES)) {
      const b = new Builder(); t.draw(b);
      const g = b.solid.geometry(world.opts.quant); g.translate(0, -t.h[1], 0);
      const m = new THREE.InstancedMesh(g, world.plain, MAX);
      m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); this.meshes[name] = m;
    }
  }

  // objetos nascem ao pé de postes, bancos e caçambas: é sempre calçada
  populate(px, pz) {
    const near = new Set();
    for (const [key, ch] of this.world.chunks) {
      const [i, j] = key.split(',').map(Number);
      if (Math.abs(i - Math.floor(px / 48)) > 1 || Math.abs(j - Math.floor(pz / 48)) > 1) continue;
      near.add(key);
      if (this.spawned.has(key)) continue;
      const rand = rng(((i * 73856093) ^ (j * 19349663)) >>> 0), list = [];
      const spots = ch.items.filter((it) => it.type === 'lamp' || it.type === 'bench' || it.type === 'dumpster');
      for (const it of spots) {
        if (list.length >= 6 || !rand.chance(0.6)) continue;
        const type = rand.pick(Object.keys(TYPES)), t = TYPES[type], howMany = type === 'cone' ? 3 : rand.int(1, 2);
        for (let k = 0; k < howMany; k++) {
          const x = it.x + Math.cos(it.a) * (0.9 + k * 0.75), z = it.z - Math.sin(it.a) * (0.9 + k * 0.75);
          if (this.world.near(x, z).some((q) => x > q[0] - 0.3 && x < q[3] + 0.3 && z > q[2] - 0.3 && z < q[5] + 0.3 && q[1] < it.y + 1)) continue;
          list.push({ key, type, t, floor: it.y, p: new THREE.Vector3(x, it.y + t.h[1], z), q: new THREE.Quaternion().setFromAxisAngle(up, rand() * 6.28), v: v3(), w: v3(), sleep: true, still: 0 });
        }
      }
      this.spawned.set(key, list); this.dirty = true;
    }
    for (const key of [...this.spawned.keys()]) if (!near.has(key)) { this.spawned.delete(key); this.dirty = true; }
    if (this.dirty) this.bodies = [...this.spawned.values()].flat();
  }

  // impulso j no ponto r (relativo ao centro)
  impulse(o, j, at) {
    o.v.addScaledVector(j, 1 / o.t.m);
    d.crossVectors(at, j); this.spin(o, d); o.w.add(d);
  }
  spin(o, t) { // I⁻¹·t no referencial do corpo (caixa maciça)
    const [x, y, z] = o.t.h, k = 3 / o.t.m;
    t.applyQuaternion(inv.copy(o.q).invert());
    t.x *= k / (y * y + z * z); t.y *= k / (x * x + z * z); t.z *= k / (x * x + y * y);
    t.applyQuaternion(o.q);
  }
  // massa efetiva no ponto, na direção dir
  mass(o, at, dir) { e.crossVectors(at, dir); this.spin(o, e); return 1 / (1 / o.t.m + e.cross(at).dot(dir)); }

  ground(o) {
    let deep = 0;
    const [hx, hy, hz] = o.t.h;
    for (let k = 0; k < 8; k++) {
      r.set(k & 1 ? hx : -hx, k & 2 ? hy : -hy, k & 4 ? hz : -hz).applyQuaternion(o.q);
      const pen = o.floor - (o.p.y + r.y);
      if (pen <= 0) continue;
      deep = Math.max(deep, pen);
      a.crossVectors(o.w, r).add(o.v); // velocidade do canto
      if (a.y >= 0) continue;
      const jn = -(1 + (a.y < -1.5 ? 0.3 : 0)) * a.y * this.mass(o, r, up) * 0.6;
      this.impulse(o, n.set(0, jn, 0), r);
      a.crossVectors(o.w, r).add(o.v); a.y = 0;
      const vt = a.length();
      if (vt > 0.001) { a.multiplyScalar(-1 / vt); const jt = Math.min(0.7 * jn, vt * this.mass(o, r, a)); this.impulse(o, n.copy(a).multiplyScalar(jt), r); }
    }
    o.p.y += deep;
    return deep > 0;
  }

  // empurra o corpo para fora de um obstáculo cujo ponto mais próximo é (cx, cz); vx/vz é a velocidade dele
  shove(o, cx, cz, reach, vx, vz, lift) {
    const dx = o.p.x - cx, dz = o.p.z - cz, dist = Math.hypot(dx, dz), rad = Math.max(o.t.h[0], o.t.h[2]) + reach;
    if (dist >= rad || dist < 0.0001) return;
    n.set(dx / dist, 0, dz / dist);
    o.p.x += n.x * (rad - dist); o.p.z += n.z * (rad - dist);
    const rel = (vx - o.v.x) * n.x + (vz - o.v.z) * n.z;
    if (rel <= 0.05) return;
    o.sleep = false; o.still = 0;
    r.set(-n.x * o.t.h[0], (Math.random() - 0.7) * o.t.h[1], -n.z * o.t.h[2]);
    c.copy(n).multiplyScalar(rel * o.t.m * 1.2); c.y = rel * o.t.m * lift;
    this.impulse(o, c, r);
  }

  update(dt, px, pz, py, car, others) {
    if (dt <= 0) return;
    this.populate(px, pz);
    const speed = (key, x, z) => { const l = this.last.get(key); this.last.set(key, [x, z]); return l && Math.hypot(x - l[0], z - l[1]) < 3 ? [(x - l[0]) / dt, (z - l[1]) / dt] : [0, 0]; };
    const me = speed('me', px, pz), cars = (car ? [car, ...others] : others).map((k) => [k, ...speed(k, k.x, k.z)]);
    for (const o of this.bodies) {
      const dx = o.p.x - px, dz = o.p.z - pz;
      if (!car && dx * dx + dz * dz < 2 && py < o.floor + 1) this.shove(o, px, pz, 0.35, me[0], me[1], 0.15);
      for (const [k, vx, vz] of cars) {
        if (Math.abs(o.p.x - k.x) > 3 || Math.abs(o.p.z - k.z) > 3) continue;
        const h = k.h ?? k.a ?? 0, fx = Math.sin(h), fz = Math.cos(h); // ponto mais próximo no eixo do carro
        const along = Math.max(-1.5, Math.min(1.5, (o.p.x - k.x) * fx + (o.p.z - k.z) * fz));
        this.shove(o, k.x + fx * along, k.z + fz * along, 0.95, vx, vz, 0.3);
      }
    }
    const steps = Math.min(4, Math.ceil(dt * 90)), h = dt / steps;
    for (const o of this.bodies) {
      if (o.sleep) continue;
      for (let s = 0; s < steps; s++) {
        o.v.y -= 9.8 * h; o.p.addScaledVector(o.v, h);
        const w = o.w.length();
        if (w > 0.001) o.q.premultiply(dq.setFromAxisAngle(a.copy(o.w).divideScalar(w), w * h)).normalize();
        const touching = this.ground(o);
        o.w.multiplyScalar(touching ? 0.985 : 0.999);
      }
      for (const q of this.world.near(o.p.x, o.p.z)) { // paredes e postes
        if (q[4] < o.p.y - o.t.h[1] || q[1] > o.p.y + o.t.h[1]) continue;
        const cx = Math.max(q[0], Math.min(q[3], o.p.x)), cz = Math.max(q[2], Math.min(q[5], o.p.z));
        const dx = o.p.x - cx, dz = o.p.z - cz, dist = Math.hypot(dx, dz), rad = Math.min(o.t.h[0], o.t.h[2]);
        if (dist >= rad || dist < 0.0001) continue;
        const nx = dx / dist, nz = dz / dist, vn = o.v.x * nx + o.v.z * nz;
        o.p.x += nx * (rad - dist); o.p.z += nz * (rad - dist);
        if (vn < 0) { o.v.x -= 1.4 * vn * nx; o.v.z -= 1.4 * vn * nz; }
      }
      o.still = o.v.lengthSq() < 0.03 && o.w.lengthSq() < 0.2 ? o.still + dt : 0;
      if (o.still > 0.5) { o.sleep = true; o.v.set(0, 0, 0); o.w.set(0, 0, 0); }
      this.dirty = true;
    }
    for (let i = 0; i < this.bodies.length; i++) { // um empurra o outro
      const o = this.bodies[i];
      if (o.sleep) continue;
      for (const p of this.bodies) if (p !== o) this.shove(p, o.p.x, o.p.z, Math.max(o.t.h[0], o.t.h[2]), o.v.x * 0.7, o.v.z * 0.7, 0.05);
    }
    this.draw();
  }

  draw() {
    if (!this.dirty) return;
    this.dirty = false;
    const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), count = {};
    for (const o of this.bodies) {
      const i = count[o.type] || 0;
      if (i >= MAX) continue;
      this.meshes[o.type].setMatrixAt(i, m.compose(o.p, o.q, one)); count[o.type] = i + 1;
    }
    for (const [name, mesh] of Object.entries(this.meshes)) { mesh.count = count[name] || 0; mesh.instanceMatrix.needsUpdate = true; }
  }

  dispose() { for (const m of Object.values(this.meshes)) { this.scene.remove(m); m.geometry.dispose(); m.dispose(); } }
}
