// Mundo infinito em blocos de 48 m. Ruas passam nas bordas oeste e norte de cada bloco.
import * as THREE from 'three';
import { Builder } from './builder.js';
import * as P from './props.js';
import { wetInject, lampInject } from './wet.js';
import { pbrMaterial, prepare, isReady } from './pbr.js';
import { signAtlas, STOP } from './signs.js';
import { hash, hashSeed, noise, rng } from './rng.js';

export const SIZE = 48;
const ROAD = 8, WALK = 2, LOT0 = ROAD / 2 + WALK;

export const DISTRICT_NAMES = { centro: 'Centro', bairro: 'Bairro', campo: 'Campo', bosque: 'Bosque' };

export class World {
  constructor(scene, seedText) {
    this.scene = scene; this.seedText = seedText; this.seed = hashSeed(seedText);
    this.chunks = new Map(); this.queue = []; this.radius = 3; this.center = null;
    this.lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.lambert.onBeforeCompile = wetInject;
    this.pbr = null; this.solid = this.lambert;
    this.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.glow.onBeforeCompile = lampInject;
    this.atlas = signAtlas();
    this.sign = new THREE.MeshBasicMaterial({ map: this.atlas });
    this.paint = new THREE.MeshLambertMaterial({ map: this.atlas, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    this.beams = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.spawn = this.findSpawn();
  }

  // qualidade "Baixa" usa o material simples; média e alta usam PBR
  setPbr(on) {
    this.wantPbr = on;
    if (on && !isReady()) return prepare(() => !this.dead && this.wantPbr && this.setPbr(true));
    const next = on ? (this.pbr ||= pbrMaterial()) : this.lambert;
    if (next === this.solid) return;
    for (const c of this.chunks.values()) for (const m of c.group.children) if (m.material === this.solid) m.material = next;
    this.solid = next;
  }

  district(cx, cz) {
    const urban = noise(this.seed, cx / 5, cz / 5, 1) * 0.75 + noise(this.seed, cx / 2.3, cz / 2.3, 2) * 0.25;
    if (urban > 0.6) return 'centro';
    if (urban > 0.43) return 'bairro';
    return noise(this.seed, cx / 3, cz / 3, 3) > 0.56 ? 'bosque' : 'campo';
  }

  // lado 'w' = borda oeste (corre em z), 'n' = borda norte (corre em x). Avenidas a cada 4 blocos ligam tudo.
  hasRoad(cx, cz, side) {
    const line = side === 'w' ? cx : cz;
    if (((line % 4) + 4) % 4 === 0) return true;
    const a = this.district(cx, cz), b = side === 'w' ? this.district(cx - 1, cz) : this.district(cx, cz - 1);
    const town = (d) => d === 'centro' || d === 'bairro';
    if (town(a) || town(b)) return hash(this.seed, cx, cz, side === 'w' ? 10 : 11) % 100 < 82;
    return false;
  }

  findSpawn() {
    // procura o bairro mais próximo da origem, sobre uma avenida
    for (let ring = 0; ring < 6; ring++)
      for (let i = -ring; i <= ring; i++)
        for (let j = -ring; j <= ring; j++)
          if (this.district(i * 4, j) === 'bairro') return { x: i * 4 * SIZE + 5, z: j * SIZE + SIZE / 2 };
    return { x: 5, z: SIZE / 2 };
  }

  build(cx, cz) {
    const b = new Builder(), r = rng(hash(this.seed, cx, cz, 99));
    const x0 = cx * SIZE, z0 = cz * SIZE, kind = this.district(cx, cz);
    const roadW = this.hasRoad(cx, cz, 'w'), roadN = this.hasRoad(cx, cz, 'n');
    const paved = kind === 'centro', local = b.at(x0, z0);
    const ground = { centro: '#8f8b86', bairro: '#9a9c80', campo: '#87a362', bosque: '#6d8a58' }[kind];
    local.box(SIZE / 2, -1, SIZE / 2, SIZE, 1, SIZE, ground);

    if (roadW) this.street(local.at(0, 0, 3), r, kind, roadN);
    if (roadN) this.streetNorth(local, r, kind, roadW);
    if (roadW || roadN) local.box(0, 0, 0, ROAD, 0.022, ROAD, '#4a4a53');
    if (roadW && roadN) for (let i = -3; i <= 3; i++) {
      local.box(i, 0.03, 5, 0.5, 0.012, 2, '#e9e6dc');
      local.box(5, 0.03, i, 2, 0.012, 0.5, '#e9e6dc');
    }

    if (roadW && roadN && (kind === 'centro' || kind === 'bairro')) {
      P.signal(local.at(5.4, -5.4));
      local.decal(9, 0.035, -2, 3.4, 1.4, STOP);
    }
    if (kind === 'bairro' && roadN && r.chance(0.25)) P.postbox(local.at(14, 5.3, 2));

    const area = local.at(LOT0 + 1, LOT0 + 1), span = SIZE - LOT0 * 2 - 2; // 34 m úteis
    if (paved) this.downtown(area, r, span);
    else if (kind === 'bairro') this.residential(area, r, span);
    else if (kind === 'campo') this.countryside(area, r, span);
    else this.woods(area, r, span);

    const group = new THREE.Group();
    for (const k of ['solid', 'detail', 'glow', 'sign', 'paint', 'beams']) {
      const m = b[k].mesh(this[k === 'detail' ? 'solid' : k]);
      if (!m) continue;
      m.receiveShadow = k === 'solid' || k === 'detail' || k === 'paint'; m.castShadow = k === 'solid';
      if (k === 'detail') group.userData.detail = m;
      if (k === 'solid' || k === 'detail') (group.userData.lit ||= []).push(m);
      group.add(m);
    }
    return { group, colliders: b.colliders, kind };
  }

  // rua vertical (borda oeste). Em coordenadas locais giradas (dir 3): local x -> mundo z, local z -> mundo -x
  street(s, r, kind, corner) { this.roadStrip(s, r, kind, corner); }
  streetNorth(local, r, kind, corner) { this.roadStrip(local, r, kind, corner); }

  // faixa de rua correndo no eixo x local, centrada em z = 0, de x = 4 a 44
  roadStrip(s, r, kind, corner) {
    const mid = SIZE / 2;
    s.box(mid, 0, 0, SIZE - ROAD, 0.02, ROAD, '#4a4a53');
    if (!corner) s.box(0, 0, 0, ROAD, 0.018, ROAD, '#4a4a53');
    for (let x = 8; x < SIZE - 6; x += 4) s.box(x, 0.02, 0, 2, 0.012, 0.16, '#e8d27a');
    const town = kind === 'centro' || kind === 'bairro';
    for (const side of [-1, 1]) {
      const z = side * (ROAD / 2 + WALK / 2);
      if (town) {
        s.box(mid, 0, z, SIZE - LOT0 * 2 + WALK * 2, 0.16, WALK, '#b4aea4', { solid: true });
        for (let x = 6; x < SIZE - 4; x += 3) s.box(x, 0.161, z, 0.05, 0.004, WALK, '#98928a');
      } else {
        for (let x = 6; x < SIZE - 4; x += 1.4) P.grass(s.at(x, z + r.range(-0.5, 0.5)), r);
      }
    }
    // postes e fios (só de um lado, como nas ruas japonesas)
    for (const x of [8, 24, 40]) P.pole(s.at(x, 5.4));
    for (const [a, c] of [[-8, 8], [8, 24], [24, 40]])
      for (const [dz, y] of [[-0.7, 7.5], [0.7, 7.5], [0.4, 6.9]]) {
        s.line(a, y, 5.4 + dz, (a + c) / 2, y - 0.28, 5.4 + dz, '#25242b', 0.02);
        s.line((a + c) / 2, y - 0.28, 5.4 + dz, c, y, 5.4 + dz, '#25242b', 0.02);
      }
    if (town) for (const x of [16, 33]) P.lamp(s.at(x, -5.3));
    else P.lamp(s.at(24, -5.3));
    const chance = { centro: 0.5, bairro: 0.3, campo: 0.08, bosque: 0.04 }[kind];
    for (let x = 11; x < SIZE - 9; x += 7)
      for (const side of [-1, 1]) if (r.chance(chance)) P.car(s.at(x + r.range(-0.6, 0.6), side * 2.8, side > 0 ? 3 : 1), r);
  }

  downtown(a, r, span) {
    if (r.chance(0.12)) return this.park(a, r, span);
    if (r.chance(0.14)) {
      P.konbini(a.at(span / 2, span - 6), r);
      for (let x = 5; x < span - 3; x += 3.2) {
        a.box(x, 0.01, 8, 0.12, 0.012, 5, '#e9e6dc');
        if (r.chance(0.55)) P.car(a.at(x + 1.6, 8), r);
      }
      return;
    }
    // quatro prédios, cada um com a frente virada para uma rua; sobra um beco em cruz
    const half = span / 2;
    for (let i = 0; i < 4; i++) {
      const w = r.range(10, 13), d = r.range(9, 12);
      const px = i % 2 ? span - w / 2 : w / 2, north = i < 2;
      P.apartment(a.at(px, north ? d / 2 + 0.6 : span - d / 2 - 0.6, north ? 2 : 0), r, w, d, r.int(2, 6));
    }
    for (let x = 3; x < span - 2; x += r.range(3, 7)) {
      if (r.chance(0.4)) P.vending(a.at(x, half - 1.4), r);
      else if (r.chance(0.5)) a.box(x, 0, half + 1.2, 0.8, 0.8, 0.8, '#7d6a55', { solid: true });
      else P.bush(a.at(x, half + 1), r);
    }
  }

  residential(a, r, span) {
    if (r.chance(0.1)) return this.park(a, r, span);
    for (let i = 0; i < 4; i++) {
      const col = i % 2, north = i < 2;
      const lot = a.at(col ? span * 0.75 : span * 0.25, north ? span * 0.25 : span * 0.75, north ? 2 : 0);
      const w = r.range(7, 9.5), d = r.range(6, 7.5);
      P.house(lot.at(r.range(-1, 1), -1.5), r, w, d);
      // muro com vão de entrada
      P.wall(lot.at(-5, 7.6), 6); P.wall(lot.at(5, 7.6), 6);
      for (const side of [-1, 1]) P.wall(lot.at(side * 8, 1.6, 1), 12);
      for (let k = r.int(1, 3); k > 0; k--) P.bush(lot.at(r.range(-7, 7), r.range(4, 6.6)), r);
      if (r.chance(0.45)) P.tree(lot.at(r.pick([-6.4, 6.4]), r.range(-4, 3)), r);
      if (r.chance(0.3)) P.car(lot.at(5.6, 2.6), r);
      for (let k = 0; k < 14; k++) P.grass(lot.at(r.range(-7.4, 7.4), r.range(2.6, 7)), r);
    }
    for (let x = 2; x < span; x += r.range(4, 8)) if (r.chance(0.5)) P.bush(a.at(x, span / 2), r);
  }

  countryside(a, r, span) {
    for (let i = 0; i < 4; i++) {
      const plot = a.at((i % 2) * (span / 2) + span / 4, (i < 2 ? 0 : span / 2) + span / 4);
      const roll = r();
      if (roll < 0.22) { // vila tomada pelo mato
        const spot = plot.at(0, 0, r.int(0, 3));
        P.shack(spot.at(-3, -3), r); P.shack(spot.at(4, 1, 3), r);
        P.lanternLine(spot.at(-1, 3.5), 9);
        for (let k = r.int(3, 6); k > 0; k--) P.drum(spot.at(r.range(-7, 7), r.range(-7, 7)), r);
        P.pipes(spot.at(-1, 6.8), 11);
        for (let k = 0; k < 12; k++) P.moss(spot, r, r.range(-7, 7), r.range(-7, 7), r.range(0.4, 1.4));
        for (let k = 0; k < 40; k++) P.grass(spot.at(r.range(-7, 7), r.range(-7, 7)), r);
        P.fireflies(spot.at(-6, -6), r, 14, 12);
      } else if (roll < 0.42) { // arrozal
        plot.box(0, 0, 0, 14.5, 0.03, 14.5, '#7ea3a8');
        for (const [x, z, w, d] of [[0, -7.4, 15, 0.5], [0, 7.4, 15, 0.5], [-7.4, 0, 0.5, 15], [7.4, 0, 0.5, 15]]) plot.box(x, 0, z, w, 0.28, d, '#8d7355', { solid: true });
        for (let x = -6; x <= 6; x += 1.5) for (let z = -6; z <= 6; z += 1.1) plot.cyl(x + r.range(-0.2, 0.2), 0, z, 0.12, 0, r.range(0.25, 0.45), '#b5c46a', 3);
      } else if (roll < 0.62) { // casa de fazenda
        const dir = r.int(0, 3), farm = plot.at(0, 0, dir);
        P.house(farm.at(0, -1), r, r.range(8, 10), r.range(6, 7));
        P.tree(farm.at(6, 4), r); P.grass(farm.at(-3, 5), r);
        for (let k = 0; k < 6; k++) farm.box(-6 + k * 1.2, 0, 6.5, 0.12, 0.9, 0.12, '#8a6a4c', { solid: true });
        farm.box(-3, 0.65, 6.5, 6.2, 0.08, 0.06, '#8a6a4c');
      } else if (roll < 0.74) { // horta
        for (let z = -5; z <= 5; z += 2) {
          plot.box(0, 0, z, 12, 0.14, 1, '#7c5c43', { solid: true });
          for (let x = -5.5; x <= 5.5; x += 1) plot.cyl(x, 0.14, z, 0.3, 0.05, r.range(0.25, 0.5), r.pick(['#5f8f4f', '#7aa857']), 5);
        }
      } else { // pasto com flores, pedras e árvores
        for (let k = 0; k < 70; k++) P.grass(plot.at(r.range(-7, 7), r.range(-7, 7)), r);
        for (let k = r.int(0, 3); k > 0; k--) P.tree(plot.at(r.range(-6, 6), r.range(-6, 6)), r);
        if (r.chance(0.3)) plot.cyl(r.range(-5, 5), 0, r.range(-5, 5), 1.1, 0.6, 0.8, '#94918a', 6, { solid: true });
      }
    }
  }

  woods(a, r, span) {
    if (r.chance(0.22)) { // santuário escondido
      const mid = span / 2;
      for (let z = span; z > 14; z -= 1.3) a.box(mid + r.range(-0.3, 0.3), 0, z, 1.6, 0.05, 1, '#a19d93');
      P.shrine(a.at(mid, 10), r);
      P.torii(a.at(mid, span - 3)); P.torii(a.at(mid, 23));
      for (const z of [18, 27]) for (const x of [-3, 3]) P.stoneLantern(a.at(mid + x, z));
      for (let k = 0; k < 26; k++) {
        const x = r.pick([r.range(-2, 9), r.range(25, 36)]);
        P.tree(a.at(x, r.range(-2, 36)), r, r.pick(['pine', 'pine', 'sakura', 'maple']));
      }
      return;
    }
    const grove = r.chance(0.3);
    for (let k = 0; k < 22; k++) P.moss(a, r, r.range(-3, 37), r.range(-3, 37), r.range(0.6, 2.4));
    P.fireflies(a, r, 30, span);
    if (r.chance(0.35)) P.pipes(a.at(r.range(8, 26), r.range(8, 26), r.int(0, 3)), r.range(8, 14));
    if (r.chance(0.3)) { const c = a.at(r.range(6, 28), r.range(6, 28), r.int(0, 3)); P.car(c, r); P.vines(c, r, 0, 1.6, 1.0, 1.6); for (let k = 0; k < 14; k++) P.grass(c.at(r.range(-1.6, 1.6), r.range(-2.4, 2.4)), r); }
    for (let x = 0; x <= span; x += 6) for (let z = 0; z <= span; z += 6) {
      if (r.chance(0.28)) continue;
      const spot = a.at(x + r.range(-2, 2), z + r.range(-2, 2));
      if (grove) P.bamboo(spot, r); else P.tree(spot, r);
    }
    for (let k = 0; k < 90; k++) P.grass(a.at(r.range(-3, 37), r.range(-3, 37)), r);
  }

  park(a, r, span) {
    const m = span / 2;
    a.box(m, 0, m, span, 0.05, span, '#83a466');
    a.box(m, 0.05, m, 3, 0.02, span, '#cfc2a5'); a.box(m, 0.05, m, span, 0.02, 3, '#cfc2a5');
    a.cyl(m, 0.05, m, 5, 5, 0.25, '#a5a199', 12, { solid: true });
    a.cyl(m, 0.3, m, 4.4, 4.4, 0.04, '#7fb0bd', 12);
    for (let i = 0; i < 4; i++) {
      const s = a.at(m, m, i);
      P.bench(s.at(0, -7.5)); P.stoneLantern(s.at(2.4, -10));
      for (let k = 0; k < 4; k++) P.tree(s.at(r.range(4, 15), r.range(-15, -4)), r, r.pick(['sakura', 'sakura', 'green']));
      for (let k = 0; k < 20; k++) P.grass(s.at(r.range(2.5, 15), r.range(-15, -2.5)), r);
    }
  }

  // carrega em volta do jogador, um bloco por quadro (todos de uma vez se `all`)
  update(x, z, all = false) {
    const cx = Math.floor(x / SIZE), cz = Math.floor(z / SIZE), key = `${cx},${cz},${this.radius}`;
    if (key !== this.center) {
      this.center = key; this.queue = [];
      for (let i = cx - this.radius; i <= cx + this.radius; i++)
        for (let j = cz - this.radius; j <= cz + this.radius; j++)
          if (!this.chunks.has(`${i},${j}`)) this.queue.push([i, j]);
      this.queue.sort((a, b) => (a[0] - cx) ** 2 + (a[1] - cz) ** 2 - (b[0] - cx) ** 2 - (b[1] - cz) ** 2);
      for (const [k, c] of this.chunks) {
        const [i, j] = k.split(',').map(Number);
        if (Math.abs(i - cx) > this.radius + 1 || Math.abs(j - cz) > this.radius + 1) this.drop(k, c);
      }
    }
    do {
      const next = this.queue.shift();
      if (!next) break;
      const k = `${next[0]},${next[1]}`;
      if (this.chunks.has(k)) continue;
      const c = this.build(next[0], next[1]);
      this.chunks.set(k, c); this.scene.add(c.group);
    } while (all);
  }

  // grama e musgo só perto do jogador
  // `grass`: até onde desenhar miudezas; `rich`: até onde usar o material PBR (longe não dá para notar)
  cull(x, z, grass, rich) {
    for (const c of this.chunks.values()) {
      const { detail, lit } = c.group.userData;
      if (detail) { const s = detail.geometry.boundingSphere; detail.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < grass; }
      if (lit) {
        const s = lit[0].geometry.boundingSphere, m = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < rich ? this.solid : this.lambert;
        for (const mesh of lit) mesh.material = m;
      }
    }
  }

  near(x, z) {
    const out = [], cx = Math.floor(x / SIZE), cz = Math.floor(z / SIZE);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const c = this.chunks.get(`${i},${j}`);
      if (c) for (const box of c.colliders)
        if (box[0] < x + 2 && box[3] > x - 2 && box[2] < z + 2 && box[5] > z - 2) out.push(box);
    }
    return out;
  }

  drop(key, c) { this.scene.remove(c.group); c.group.children.forEach((m) => m.geometry.dispose()); this.chunks.delete(key); }
  dispose() { for (const [k, c] of this.chunks) this.drop(k, c); this.dead = true; this.lambert.dispose(); this.pbr?.dispose(); for (const k of ['glow', 'sign', 'paint', 'beams', 'atlas']) this[k].dispose(); }
}
