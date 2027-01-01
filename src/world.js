// Mundo infinito em blocos de 48 m: mar a oeste, praia, orla, centro, subúrbio e pântano.
import * as THREE from 'three';
import { Builder } from './builder.js';
import * as K from './kit.js';
import * as City from './city.js';
import { isOpen } from './interiors.js';
import { shopArt } from './shopart.js';
import { makeTrain } from './tokyo.js';
import { PROP_MATERIAL_PRESETS } from './props.js';
import { wetInject, lampInject, waterMaterial } from './wet.js';
import { pbrMaterial, prepare, isReady } from './pbr.js';
import { noiseInject } from './noise.js';
import { trimMaterial } from './trim.js';
import { signAtlas, STOP, horizontal } from './signs.js';
import { hash, hashSeed, noise, rng } from './rng.js';
import { HydraulicErosion, ErosionPresets } from './hydraulic-erosion.js';

export const SIZE = 48;
const ROAD = 8, WALK = 2.4;
export const DISTRICT_NAMES = City.NAMES;
const CAP = { palm: 900, tree: 500, mangrove: 500, bush: 800, grass: 2600, lamp: 400, hydrant: 150, bench: 150, dumpster: 120, umbrella: 200, sedan: 140, sport: 100, truck: 80 };
// quantos usam o modelo detalhado e até que distância
const NEAR = { palm: [4, 16], tree: [6, 18], mangrove: [8, 18], bush: [24, 15], grass: [200, 14], lamp: [20, 30], hydrant: [12, 22], bench: [12, 22], dumpster: [10, 24], umbrella: [24, 28], sedan: [3, 18], sport: [3, 18], truck: [3, 18] };
// até onde cada peça aparece quando o nível de detalhe está ligado
const REACH = { grass: 34, hydrant: 60, bench: 70, dumpster: 70, bush: 90, umbrella: 110 };
const IMPOSTOR = { palm: [6.6, 9.6], tree: [4.8, 4.6], mangrove: [4.4, 4] };

function impostorTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.strokeStyle = '#4a3a30'; g.lineWidth = kind === 'palm' ? 7 : 10; g.beginPath(); g.moveTo(64, 128); g.quadraticCurveTo(68, 80, 74, kind === 'palm' ? 34 : 64); g.stroke();
  if (kind === 'palm') {
    g.strokeStyle = '#3f7a50'; g.lineWidth = 8; g.lineCap = 'round';
    for (const [x, y] of [[8, 46], [20, 14], [62, 4], [112, 8], [124, 46], [34, 62], [108, 64]]) { g.beginPath(); g.moveTo(74, 34); g.quadraticCurveTo((74 + x) / 2, Math.min(34, y) - 16, x, y); g.stroke(); }
  } else {
    g.fillStyle = kind === 'tree' ? '#3f7a50' : '#4f6345';
    for (const [x, y, r] of [[64, 52, 36], [38, 62, 24], [92, 60, 24], [62, 28, 24]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function billboard(map) {
  const m = new THREE.MeshBasicMaterial({ map, alphaTest: 0.4 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
      vec3 base = instanceMatrix[3].xyz; float sc = length(instanceMatrix[0].xyz);
      vec3 to = cameraPosition - base; vec3 side = normalize(vec3(to.z, 0., -to.x));
      vec4 mvPosition = viewMatrix * vec4(base + side * position.x * sc + vec3(0., position.y * sc, 0.), 1.);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return m;
}

function glowDisc() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#666'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class World {
  constructor(scene, seedText, opts) {
    this.scene = scene; this.seedText = seedText; this.seed = hashSeed(seedText); this.opts = { ...opts };
    this.coast = -1; // mapa fixo: praia na coluna -1
    this.chunks = new Map(); this.queue = []; this.radius = 3; this.center = null; this.dirty = true; this.tick = 0;
    this.lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.lambert.onBeforeCompile = (s) => { noiseInject(s); wetInject(s); };
    this.pbr = null; this.solid = this.lambert;
    this.plain = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.plain.onBeforeCompile = noiseInject;
    this.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.glow.onBeforeCompile = lampInject;
    this.facade = this.facadeLambert = trimMaterial();
    this.water = waterMaterial();
    this.atlas = signAtlas();
    this.sign = new THREE.MeshBasicMaterial({ map: this.atlas });
    this.indoor = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xcfcac2 }); // sala com a luz assada
    const paintings = shopArt();
    this.art = new THREE.MeshBasicMaterial({ map: paintings, color: 0xd6d0c6, alphaTest: 0.5 }); this.artDim = new THREE.MeshBasicMaterial({ map: paintings, color: 0x3c3c48, alphaTest: 0.5 });
    this.glass = new THREE.MeshBasicMaterial({ map: paintings, transparent: true, opacity: 0.13, depthWrite: false });
    this.paint = new THREE.MeshLambertMaterial({ map: this.atlas, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    this.beams = new THREE.MeshBasicMaterial({ color: 0xffb060, map: glowDisc(), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    this.buildPools();
    this.terrainData = null; this.terrainJob = null; this.startTerrainGeneration();
    this.spawn = { x: (this.coast + 1) * SIZE + 5.2, z: SIZE / 2 };
    this.frustum = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.sphere = new THREE.Sphere(); this.seen = new THREE.Matrix4();
  }

  startTerrainGeneration() {
    // Mapa pequeno e assíncrono: a cidade não espera a erosão para abrir.
    const erosion = new HydraulicErosion(128, 128, { seed: this.seed, useWorker: true });
    this.terrainJob = erosion;
    erosion.initFractal({ scale: 0.035, amplitude: 1, octaves: 5 });
    erosion.erode({ ...ErosionPresets.fast, batchSize: 700, thermalIterations: 1 }).then((data) => {
      if (this.dead || this.terrainJob !== erosion) return;
      this.terrainData = data;
      // Reconstrói os blocos existentes usando o novo height/flow map.
      for (const [key, chunk] of this.chunks) this.drop(key, chunk);
      this.center = null; this.dirty = true;
      erosion.dispose(); this.terrainJob = null;
    }).catch((error) => {
      console.warn('[World] Erosão procedural indisponível; mantendo terreno-base:', error);
      erosion.dispose(); if (this.terrainJob === erosion) this.terrainJob = null;
    });
  }

  terrainHeight(x, z) {
    // sobe a partir da borda do mapa; a erosão dá os vales e as cristas
    const B = City.BOUNDS, out = Math.max(x - (B.east + 1) * SIZE, B.north * SIZE - z, z - (B.south + 1) * SIZE, 0);
    const data = this.terrainData;
    if (!data || out <= 0) return 0;
    const n = data.width, gx = x / 6, gz = z / 6, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const h = (i, j) => data.heightmap[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
    const v = (h(ix, iz) * (1 - fx) + h(ix + 1, iz) * fx) * (1 - fz) + (h(ix, iz + 1) * (1 - fx) + h(ix + 1, iz + 1) * fx) * fz;
    return Math.min(1, out / 90) * (6 + v * 34);
  }

  terrainMesh(cx, cz) {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, 24, 24);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
    const data = this.terrainData, w = data.width, h = data.height;
    let maxFlow = 0, maxSediment = 0;
    for (let i = 0; i < data.flow.length; i++) { maxFlow = Math.max(maxFlow, data.flow[i]); maxSediment = Math.max(maxSediment, data.sediment[i]); }
    for (let i = 0; i < pos.count; i++) {
      const wx = cx * SIZE + pos.getX(i) + SIZE / 2;
      const wz = cz * SIZE + pos.getZ(i) + SIZE / 2;
      pos.setY(i, this.terrainHeight(wx, wz));
      const gx = ((Math.floor(wx * 0.7) % w) + w) % w, gy = ((Math.floor(wz * 0.7) % h) + h) % h;
      const k = gy * w + gx, wet = maxFlow > 0 ? Math.min(1, data.flow[k] / maxFlow * 3) : 0;
      const sediment = maxSediment > 0 ? Math.min(1, data.sediment[k] / maxSediment * 2) : 0;
      colors[i * 3] = 0.51 + sediment * 0.12 - wet * 0.17;
      colors[i * 3 + 1] = 0.57 + wet * 0.04 - sediment * 0.12;
      colors[i * 3 + 2] = 0.40 + wet * 0.22 - sediment * 0.08;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    const material = this.terrainMaterial || (this.terrainMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(cx * SIZE + SIZE / 2, 0, cz * SIZE + SIZE / 2);
    mesh.receiveShadow = true; mesh.frustumCulled = true;
    return mesh;
  }

  // object pooling: um InstancedMesh por tipo de peça, com vagas fixas e reaproveitadas
  buildPools() {
    this.pools = {}; this.group = new THREE.Group(); this.scene.add(this.group);
    const pool = (name, geo, mat, cap, shadow) => {
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.baseMaterial = mat; this.group.add(m);
      return (this.pools[name] = m);
    };
    for (const [name, cap] of Object.entries(CAP)) {
      const b = K.buildProto(name, false), solid = b.solid.geometry(this.opts.quant), glow = b.glow.geometry(this.opts.quant);
      pool(name, solid, this.plain, cap, name !== 'grass');
      if (glow) pool(name + '*', glow, this.glow, cap, false);
      // versão detalhada, só para o que está perto
      const hi = K.buildProto(name), [n, ] = NEAR[name];
      pool(name + '^', hi.solid.geometry(this.opts.quant), this.plain, n, name !== 'grass');
      const hiGlow = hi.glow.geometry(this.opts.quant);
      if (hiGlow) pool(name + '^*', hiGlow, this.glow, n, false);
      if (name in IMPOSTOR) {
        const [w, h] = IMPOSTOR[name], quad = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
        pool(name + '~', quad, billboard(impostorTexture(name)), cap, false);
      }
    }
    pool('light', new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), this.beams, CAP.lamp, false);
    this.applyMaterialPresets();
    const white = new THREE.Color(1, 1, 1);
    for (const n of ['sedan', 'sport', 'truck', 'sedan^', 'sport^', 'truck^']) for (let i = 0; i < this.pools[n].instanceMatrix.count; i++) this.pools[n].setColorAt(i, white);
  }

  setMaterialSystem(system) {
    this.materialSystem = system;
    const presets = { ...PROP_MATERIAL_PRESETS, ...K.VEHICLE_MATERIAL_PRESETS };
    this.materialPresets = {};
    this.materialSystemReady = Promise.all(Object.entries(presets).map(async ([kind, presetName]) => {
      const preset = system.constructor.Presets[presetName];
      if (!preset) return;
      const cfg = preset(0xffffff);
      cfg.name = 'world_' + kind;
      cfg.color = 0xffffff;
      cfg.vertexColors = true;
      if (presetName === 'foliage') cfg.side = THREE.DoubleSide;
      const material = await system.create(cfg);
      this.materialPresets[kind] = material;
    })).then(() => this.applyMaterialPresets()).catch((error) => {
      console.warn('[World] Não foi possível preparar materiais PBR:', error);
    });
    return this.materialSystemReady;
  }

  applyMaterialPresets() {
    if (!this.materialPresets) return;
    for (const [poolName, pool] of Object.entries(this.pools)) {
      if (poolName.endsWith('*') || poolName.endsWith('~') || poolName === 'light') continue;
      const kind = poolName.replace('^', '');
      const material = this.opts.pbr ? this.materialPresets[kind] : null;
      pool.material = material || pool.userData.baseMaterial;
    }
  }

  setPbr(on) {
    this.wantPbr = on;
    const facade = on ? this.facadeLambert.userData.std : this.facadeLambert; // com PBR a fachada usa o roughness map
    if (facade !== this.facade) { for (const c of this.chunks.values()) for (const m of c.group.children) if (m.material === this.facade) m.material = facade; this.facade = facade; }
    this.applyMaterialPresets();
    if (on && !isReady()) return prepare(() => !this.dead && this.wantPbr && this.setPbr(true));
    const next = on ? (this.pbr ||= pbrMaterial()) : this.lambert;
    if (next === this.solid) return;
    for (const c of this.chunks.values()) for (const m of c.group.children) if (m.material === this.solid) m.material = next;
    this.solid = next;
  }

  setOptions(o) {
    if (o.quant !== this.opts.quant || o.bake !== this.opts.bake) { // muda a geometria: reconstrói
      this.opts = { ...o };
      for (const [k, c] of this.chunks) this.drop(k, c);
      this.dropPools(); this.buildPools(); this.center = null;
    }
    this.opts = { ...o }; this.dirty = true; this.seenFrom = null;
    this.applyMaterialPresets();
    for (const c of this.chunks.values()) for (const m of c.group.children) { m.frustumCulled = o.frustum; m.visible = true; }
  }

  district(cx, cz) { return City.district(cx, cz); }

  // lado 'w' = borda oeste (corre em z), 'n' = borda norte (corre em x)
  hasRoad(cx, cz, side) { return City.hasRoad(cx, cz, side); }

  build(cx, cz) {
    const b = new Builder(), r = rng(hash(this.seed, cx, cz, 99));
    const g = new Builder(); // chão, separado dos objetos
    const x0 = cx * SIZE, z0 = cz * SIZE, kind = this.district(cx, cz), at = b.at(x0, z0), ground = g.at(x0, z0);
    b.water = new g.solid.constructor();
    const water = (x, z, w, d, y = 0.012) => {
      const p = [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2]].map(([px, pz]) => at.p(px, y, pz));
      b.water.quad(p[0], p[1], p[2], p[3], '#3f7d84');
    };
    this.taxi = kind === 'centro' || kind === 'kabukicho' ? 0.6 : 0.08;
    const roadW = this.hasRoad(cx, cz, 'w'), roadN = this.hasRoad(cx, cz, 'n');
    if (kind === 'mar') water(SIZE / 2, SIZE / 2, SIZE, SIZE, -0.05);
    else {
      const color = City.GROUND[kind];
      const natural = kind === 'fora';
      if (!natural || !this.terrainData) ground.box(SIZE / 2, -1, SIZE / 2, SIZE, 1, SIZE, color);
    }
    if (roadW) this.road(at.at(0, 0, 3), ground.at(0, 0, 3), r, kind, roadN);
    if (roadN) this.road(at, ground, r, kind, roadW);
    if (roadW || roadN) ground.box(0, 0, 0, ROAD, 0.022, ROAD, '#4a4a53');
    if (roadW && roadN) {
      for (let i = -3; i <= 3; i++) { ground.box(i, 0.022, 5.4, 0.5, 0.012, 2.2, '#e6e1d8'); ground.box(5.4, 0.022, i, 2.2, 0.012, 0.5, '#e6e1d8'); }
      const big = cx % 4 === 0 && cz % 4 === 0;
      if (kind === 'shibuya') { City.scramble(ground); City.signal(at.at(5.6, -5.6), true); City.signal(at.at(-5.6, 5.6, 2), true); }
      else if (kind === 'centro' || kind === 'orla' || kind === 'kabukicho' || (big && kind !== 'fora')) City.signal(at.at(5.6, -5.6), City.JAPAN.has(kind));
    }
    const mark = City.landmark(cx, cz);
    if (mark) mark(at, r, ground, water, cz);
    else if (kind === 'fora') City.fora(at, r, (x, z) => this.terrainHeight(x, z));
    else if (City[kind] || kind === 'comercio') (City[kind] || City.galeria)(at, r, ground, water);
    else this[kind]?.(at, r, ground, water);

    const group = new THREE.Group(), o = this.opts;
    const put = (buf, mat, opt = {}) => {
      const big = opt.far ? buf.farFirst() : 0;
      const m = buf.mesh(mat, o.quant, opt.ao && o.bake);
      if (!m) return null;
      if (opt.far) m.userData.big = big;
      m.frustumCulled = o.frustum; m.castShadow = !!opt.cast; m.receiveShadow = !!opt.receive; group.add(m);
      return m;
    };
    const lit = [put(g.solid, this.solid, { receive: true, far: true }), put(b.solid, this.solid, { cast: true, receive: true, ao: true, far: true })].filter(Boolean);
    const detail = put(b.detail, this.solid, { receive: true });
    if (detail) lit.push(detail);
    const facades = b.facades.map((f) => put(f, this.facade, { cast: true, receive: true, ao: true, far: true })).filter(Boolean);
    const small = [put(b.glow, this.glow), put(g.glow, this.glow), put(b.sign, this.sign)].filter(Boolean), paint = put(g.paint, this.paint, { receive: true });
    const wet = put(b.water, this.water);
    const natural = kind === 'fora';
    if (natural && this.terrainData) group.add(this.terrainMesh(cx, cz));
    const rooms = [];
    this.addRooms(group, rooms, b.layers);
    // as listas cruas já viraram malha: solta a memória (o montador de interiores ainda segura o Builder)
    for (const buf of [b.solid, b.glow, b.sign, b.paint, b.beams, b.detail, b.water, g.solid, g.glow, g.paint, ...b.facades, ...Object.values(b.layers).flatMap((l) => [l.solid, l.sign])]) if (buf) buf.pos = buf.nor = buf.col = buf.uv = buf.layer = null;
    b.layers = null;
    const center = [(cx + 0.5) * SIZE, (cz + 0.5) * SIZE];
    group.userData = { detail, lit, facades, small, paint, rooms, center, later: b.later, colliders: b.colliders, inside: null };
    for (const m of group.children) this.boxed(m);
    for (const m of group.children) m.matrixAutoUpdate = false; // nada aqui se mexe
    return { group, indoors: b.indoors, colliders: b.colliders, occluders: b.occluders, items: b.items, kind, water: !!wet };
  }

  boxed(m) { // caixa de cada malha, para o teste de oclusão
    const bb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox), p = m.position;
    m.userData.box = [bb.min.x + p.x, bb.min.y + p.y, bb.min.z + p.z, bb.max.x + p.x, bb.max.y + p.y, bb.max.z + p.z];
    m.userData.on = true;
  }

  addRooms(group, rooms, layers) {
    const o = this.opts, made = [];
    const put = (buf, mat) => {
      const m = buf.mesh(mat, o.quant);
      if (!m) return null;
      m.frustumCulled = o.frustum; m.matrixAutoUpdate = false; group.add(m); made.push(m);
      return m;
    };
    for (const [key, l] of Object.entries(layers)) {
      const [sched, part] = key.split('.');
      for (let i = 0; i < l.solid.nor.length; i += 3) { // sombreado fixo, para a sala não ficar chapada
        const k = l.solid.nor[i + 1] > 0.5 ? 1 : l.solid.nor[i + 1] < -0.5 ? 0.85 : Math.abs(l.solid.nor[i]) > 0.5 ? 0.72 : 0.9;
        if (part !== 'shut') { l.solid.col[i] *= k; l.solid.col[i + 1] *= k; l.solid.col[i + 2] *= k; }
      }
      const drawn = part === 'art' || part === 'deco' || part === 'glass';
      const solid = put(l.solid, this.lambert), sign = put(l.sign, part === 'glass' ? this.glass : drawn ? this.art : this.sign);
      rooms.push({ sched, part, meshes: [solid, sign].filter(Boolean), solid, sign });
    }
    return made;
  }

  // monta os interiores de um bloco quando chega perto e joga fora quando fica longe (memória do celular)
  interiors(c, far, budget) {
    const u = c.group.userData;
    if (!u.later.length) return budget;
    if (!u.inside && far < 24 && budget) {
      const layers = {}, before = u.colliders.length;
      for (const make of u.later) make(layers);
      if (u.solidified) u.colliders.length = before; else u.solidified = true; // os móveis só entram na colisão uma vez
      const first = u.rooms.length, meshes = this.addRooms(c.group, u.rooms, layers);
      for (const m of meshes) this.boxed(m);
      u.inside = { meshes, first, count: u.rooms.length - first };
      return budget - 1;
    }
    if (u.inside && far > 45) {
      for (const m of u.inside.meshes) { c.group.remove(m); m.geometry.dispose(); }
      u.rooms.splice(u.inside.first, u.inside.count); u.inside = null;
    }
    return budget;
  }

  road(s, g, r, kind, corner) {
    const mid = SIZE / 2, town = !['pantano', 'campo', 'bosque', 'santuario', 'parque', 'fora'].includes(kind);
    g.box(mid, 0, 0, SIZE - ROAD, 0.02, ROAD, '#4a4a53');
    if (!corner) g.box(0, 0, 0, ROAD, 0.018, ROAD, '#4a4a53');
    for (const z of [-0.14, 0.14]) g.box(mid, 0.02, z, SIZE - 13, 0.008, 0.11, '#e8d27a');
    for (const z of [-3.6, 3.6]) g.box(mid, 0.02, z, SIZE - 13, 0.008, 0.1, '#e6e1d8');
    if (town) for (const side of [-1, 1]) {
      const z = side * (ROAD / 2 + WALK / 2);
      g.box(mid, 0, z, SIZE - ROAD - WALK * 2, 0.14, WALK, '#b4aea4', { solid: true });
      for (let x = 8; x < SIZE - 6; x += 2.4) g.box(x, 0.141, z, 0.05, 0.004, WALK, '#98928a');
    }
    for (const x of [14, 34]) { s.item('lamp', x, -5.1); const [wx, wz] = s.map(x, -3.7); s.items.push({ type: 'light', x: wx, y: 0.04, z: wz, a: 0, s: 1 }); }
    if (['orla', 'praia', 'mansoes', 'latino'].includes(kind)) for (const x of [9, 21, 29, 40]) s.item(kind === 'orla' || kind === 'praia' ? 'palm' : 'tree', x + r.range(-1, 1), 5.6, r.range(0.85, 1.25), null, r.int(0, 3));
    City.street(s, g, r, kind, corner);
    if (r.chance(0.3)) s.item('hydrant', r.range(10, 38), -5.6);
    const chance = { centro: 0.45, orla: 0.45, suburbio: 0.22, pantano: 0.07, porto: 0.2, latino: 0.4, comercio: 0.3, mansoes: 0.15, industrial: 0.2, parque: 0.1 }[kind] || 0;
    for (let x = 11; x < SIZE - 9; x += 7)
      for (const side of [-1, 1]) if (r.chance(chance)) this.car(s, r, x + r.range(-0.6, 0.6), side * 2.4, side > 0 ? 3 : 1);
  }

  car(s, r, x, z, dir) {
    const type = r.pick(['sedan', 'sedan', 'sport', 'truck']);
    s.item(type, x, z, 1, type === 'sedan' && r.chance(this.taxi || 0) ? '#ffc20e' : r.pick(K.PAINT), dir); // táxis amarelos no centro
    s.collide(x, 0, z, dir % 2 ? 4.4 : 2, 1.2, dir % 2 ? 2 : 4.4);
  }

  porto(a, r, ground) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (r.chance(0.8)) {
      const s = a.at(12 + i * 9, 12 + j * 12, r.chance(0.5) ? 1 : 0), n = r.int(1, 3);
      for (let k = 0; k < n; k++) { const c = r.pick(['#d9534f', '#4a7a96', '#e5b25d', '#3f8f6b', '#8a5a3c']); s.box(0, k * 2.6, 0, 6, 2.55, 2.5, c, { solid: true }); for (let x = -2.6; x < 2.8; x += 0.75) s.box(x, k * 2.6 + 0.15, 1.27, 0.1, 2.25, 0.05, '#44484f'); }
    }
    const g = a.at(40, 10);
    for (const x of [-3, 3]) for (const z of [-3, 3]) g.box(x, 0, z, 0.6, 16, 0.6, '#e5b25d', { solid: true });
    g.box(0, 16, 0, 8, 1, 8, '#e5b25d'); g.box(-12, 17, 0, 30, 0.7, 1.2, '#e5b25d'); g.box(-22, 9, 0, 0.12, 8, 0.12, '#2b2a33'); g.box(-22, 8, 0, 3, 1.2, 1.6, '#d9534f'); g.box(0, 17, 0, 2.4, 2, 2.4, '#f4f4f2');
  }

  latino(a, r) {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { // sobrados coloridos colados
      const north = i < 2, s = a.at(13 + k * 9.5 + (i % 2) * 18, north ? 12 : 41, north ? 2 : 0);
      K.tower(s, r, 8.6, r.range(7, 9), r.int(1, 2), r.pick(['balcony', 'deco']), r.pick(['#ff9d6b', '#ffd24a', '#5fd1b8', '#ff7aa2', '#8fb8ff', '#c99bff']), i);
    }
    for (let x = 12; x < 44; x += 4) { a.box(x, 3.6, 26, 0.04, 0.04, 14, '#2b2a33'); for (let z = 20; z < 33; z += 2) a.box(x, 3.3, z, 0.18, 0.24, 0.18, r.pick(['#ff5a3c', '#ffd24a', '#3fe0ff']), { glow: true }); }
    for (let i = 0; i < 6; i++) a.item(r.pick(['umbrella', 'bench', 'palm', 'bush']), r.range(10, 42), r.range(23, 30), 1, null, r.int(0, 3));
  }

  comercio(a, r, ground) {
    K.tower(a.at(27, 40), r, 30, 11, 1, 'glass', r.pick(K.GLASSY), 0); // galeria de lojas
    for (let x = 12; x < 44; x += 3.4) { ground.box(x, 0.012, 24, 0.12, 0.012, 5, '#e9e6dc'); if (r.chance(0.6)) this.car(a, r, x + 1.7, 24, r.chance(0.5) ? 0 : 2); }
    const p = a.at(27, 13); // posto
    for (const x of [-6, 6]) p.box(x, 0, 0, 0.4, 4.4, 0.4, '#f4f4f2', { solid: true });
    p.box(0, 4.4, 0, 16, 0.6, 8, '#f4f4f2'); p.box(0, 4.55, 4.05, 16, 0.25, 0.1, '#ff4d6d', { glow: true });
    for (const x of [-3, 3]) { p.box(x, 0, 0, 0.8, 1.5, 0.5, '#d9534f', { solid: true }); p.box(x, 1.05, 0.27, 0.45, 0.3, 0.03, '#aee0f2', { glow: true }); }
    a.item('dumpster', 43, 34, 1, null, 1); a.item('hydrant', 11, 30);
  }

  mansoes(a, r, ground) {
    const lot = a.at(27, 27, r.int(0, 3));
    for (const [x, y, w, h, d] of [[-4, 0, 12, 3.6, 9], [5, 0, 8, 3.6, 7], [-3, 3.6, 9, 3.2, 8]]) { K.tower(lot.at(x, -6), r, w, d, 0, 'deco', '#f6f2ea', 0); lot.box(x, y + 3.8, -6, w + 1.2, 0.3, d + 1.2, '#f6f2ea'); }
    lot.box(0, 0, 6, 14, 0.3, 7, '#e6e1d8', { solid: true }); lot.box(0, 0.3, 6, 11, 0.03, 5, '#7fb0bd');
    for (const z of [-17, 17]) for (let x = -16; x <= 16; x += 4) lot.item('bush', x, z, 1.4);
    for (const x of [-17, 17]) for (let z = -12; z <= 12; z += 8) lot.item('palm', x, z, r.range(1, 1.3));
    for (const x of [-4, 4]) lot.item('umbrella', x, 12, 0.9);
    this.car(lot, r, 12, -5, 0);
    for (let k = 0; k < 60; k++) lot.item('grass', r.range(-18, 18), r.range(10, 16), r.range(0.6, 1));
  }

  industrial(a, r) {
    for (let i = 0; i < 2; i++) { const s = a.at(18, 16 + i * 20); s.band(0, 0, 0, 16, 5, 12, 7, r.pick(['#9aa3a8', '#8b6f57', '#7d8a80']), i); s.collide(0, 0, 0, 16, 5, 12); s.roof(0, 5, 0, 17, 2, 13, '#6e6a64', '#9aa3a8'); s.box(-3, 0, 6.05, 4, 3.6, 0.1, '#44484f'); }
    for (let i = 0; i < 3; i++) { const t = a.at(37, 12 + i * 11); t.cyl(0, 0, 0, 3.4, 3.4, 7, '#dfe2e4', 14, { solid: true }); t.cyl(0, 7, 0, 3.4, 0.6, 1.2, '#9aa3a8', 14); t.box(3.4, 0, 0, 0.2, 7, 0.5, '#4c4742'); }
    const c = a.at(30, 42); c.cyl(0, 0, 0, 1, 0.7, 18, '#b9b3a8', 10, { solid: true }); c.cyl(0, 16, 0, 0.78, 0.74, 1, '#c4332b', 10); c.box(0, 18.1, 0, 0.3, 0.3, 0.3, '#ff2a2a', { glow: true });
    for (let i = 0; i < 4; i++) a.item('dumpster', r.range(10, 26), r.range(26, 28), 1, null, r.int(0, 3));
  }

  parque(a, r, ground) { this.park(a, r, ground); }

  praia(a, r, ground, water) {
    water(4, SIZE / 2, 8, SIZE);
    ground.box(9, 0, SIZE / 2, 2, 0.008, SIZE, '#d9c08c');
    a.collide(3, 0, SIZE / 2, 1, 3, SIZE); // não dá para entrar no mar
    for (let i = 0; i < 9; i++) a.item('umbrella', r.range(13, 34), r.range(2, 46), r.range(0.85, 1.1), null, r.int(0, 3));
    for (let i = 0; i < 16; i++) a.item('palm', r.range(34, 45), r.range(1, 47), r.range(0.8, 1.35), null, r.int(0, 3));
    for (let i = 0; i < 40; i++) a.item('grass', r.range(35, 46), r.range(1, 47), r.range(0.8, 1.6));
    if (r.chance(0.55)) { // torre do salva-vidas
      const t = a.at(17, r.range(10, 38), 3), c = r.pick(K.PASTEL);
      for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) t.box(x, 0, z, 0.2, 1.8, 0.2, '#f6f2ea');
      t.box(0, 1.8, 0.3, 3.4, 0.2, 4, '#f6f2ea', { solid: true }); t.box(0, 2, -0.2, 2.6, 2, 2.4, c, { solid: true });
      t.box(0, 4, 0, 3.4, 0.2, 3.4, '#d9534f'); t.box(0, 2.6, 1.02, 1.8, 0.9, 0.05, '#33465a');
    }
  }

  orla(a, r) {
    // hotéis art déco de frente para o mar
    for (let i = 0; i < 3; i++) {
      const lot = a.at(20, 12.5 + i * 13, 3); // frente para oeste
      K.tower(lot, r, r.range(10, 11.6), r.range(10, 12), r.int(2, 4), 'deco', r.pick(K.PASTEL), i % 4);
    }
    for (let z = 8; z < 46; z += 6) { a.item('palm', 8.6, z, r.range(1, 1.3), null, r.int(0, 3)); if (r.chance(0.4)) a.item('bench', 10, z + 3, 1, null, 3); }
    for (let z = 10; z < 40; z += 14) { const t = a.at(36, z + r.range(-2, 2), r.int(0, 3)); K.tower(t, r, 10, 10, r.int(3, 8), r.pick(['balcony', 'glass']), r.pick(K.GLASSY), 3); }
  }

  centro(a, r, ground) {
    if (r.chance(0.12)) return this.park(a, r, ground);
    for (let i = 0; i < 4; i++) {
      const col = i % 2, north = i < 2, w = r.range(12, 15), d = r.range(11, 14);
      const lot = a.at(col ? 37.5 : 16, north ? 16 : 37.5, north ? 2 : 0);
      const style = r.pick(['glass', 'glass', 'office', 'balcony']);
      K.tower(lot, r, w, d, r.int(4, 16), style, style === 'glass' ? r.pick(K.GLASSY) : r.pick(K.PASTEL), i);
    }
    for (let x = 10; x < 44; x += r.range(4, 8)) a.item(r.pick(['dumpster', 'bush', 'palm', 'bench']), x, 26.6 + r.range(-0.8, 0.8));
  }

  suburbio(a, r, ground) {
    if (r.chance(0.1)) return this.park(a, r, ground);
    for (let i = 0; i < 4; i++) {
      const col = i % 2, north = i < 2;
      const lot = a.at(col ? 36 : 17, north ? 17 : 36, north ? 2 : 0);
      K.house(lot.at(r.range(-1, 0), -1.5), r, r.range(7, 8.5), r.range(6, 7), i);
      for (const x of [-5.4, 5.4]) { lot.box(x, 0, 8, 6, 0.8, 0.2, '#f6f2ea', { solid: true }); for (let k = -2; k <= 2; k++) lot.item('bush', x + k * 1.2, 7.3, r.range(0.6, 0.9)); }
      if (r.chance(0.35)) { const p = lot.at(-4.5, -6.5); p.box(0, 0, 0, 4.6, 0.3, 3.2, '#f6f2ea', { solid: true }); p.box(0, 0.3, 0, 4, 0.02, 2.6, '#7fb0bd'); }
      if (r.chance(0.55)) this.car(lot, r, 6, 3, 0);
      lot.item(r.pick(['palm', 'palm', 'tree']), r.pick([-7, 7]), r.range(-4, 3), r.range(0.8, 1.2), null, r.int(0, 3));
      for (let k = 0; k < 16; k++) lot.item('grass', r.range(-7.5, 7.5), r.range(2.6, 6.8), r.range(0.7, 1.2));
    }
  }

  pantano(a, r, ground, water) {
    for (let i = 0; i < 6; i++) water(r.range(10, 38), 8 + i * 6.4, r.range(10, 20), r.range(4, 6), 0.008 + i * 0.001);
    for (let i = 0; i < 26; i++) a.item(r.pick(['mangrove', 'mangrove', 'tree', 'palm']), r.range(7, 46), r.range(7, 46), r.range(0.8, 1.5), null, r.int(0, 3));
    for (let i = 0; i < 260; i++) a.item('grass', r.range(6, 47), r.range(6, 47), r.range(1, 2.4));
    if (r.chance(0.4)) {
      const s = a.at(r.range(18, 30), r.range(18, 30), r.int(0, 3));
      K.shack(s, r, 0);
      this.car(s, r, 5, 2, 0);
      for (let x = 0; x < 5; x++) s.box(0, 0.3, 3.6 + x * 1.3, 1.6, 0.12, 1.15, '#8a6a4c', { solid: true });
    }
    if (r.chance(0.12)) { const s = a.at(24, 40); s.box(0, 0, 0, 0.4, 6, 0.4, '#8a6a4c', { solid: true }); s.box(0, 6, 0, 7, 2.2, 0.2, '#f6f2ea'); s.plate(0, 6.2, 0.13, 6.6, 1.8, horizontal(r.pick([1, 3, 7]))); }
  }

  park(a, r, ground) {
    ground.box(25, 0, 25, 36, 0.05, 36, '#83a466');
    ground.box(25, 0.05, 25, 3.4, 0.02, 36, '#e6e1d8'); ground.box(25, 0.05, 25, 36, 0.02, 3.4, '#e6e1d8');
    a.cyl(25, 0.05, 25, 4.6, 4.6, 0.4, '#f6f2ea', 16, { solid: true }); a.cyl(25, 0.45, 25, 4, 4, 0.04, '#7fb0bd', 16); a.cyl(25, 0.4, 25, 0.6, 0.2, 2.2, '#f6f2ea', 8);
    for (let i = 0; i < 4; i++) {
      const s = a.at(25, 25, i);
      s.item('bench', 0, -7.5); s.item('palm', 3, -11, 1.2); s.item('palm', -3, -11, 1);
      for (let k = 0; k < 3; k++) s.item('tree', r.range(5, 15), r.range(-15, -5), r.range(0.8, 1.2));
      for (let k = 0; k < 30; k++) s.item('grass', r.range(2.5, 16), r.range(-16, -2.5));
    }
  }

  update(x, z, all = false) {
    if (!this.train) this.group.add(this.train = makeTrain(this.lambert, this.glow));
    this.train.position.x = ((performance.now() / 1000 * 17) % 900) - 80; // o trem passa
    const cx = Math.floor(x / SIZE), cz = Math.floor(z / SIZE), key = `${cx},${cz},${this.radius}`;
    if (key !== this.center) {
      this.center = key; this.queue = [];
      for (let i = cx - this.radius; i <= cx + this.radius; i++)
        for (let j = cz - this.radius; j <= cz + this.radius; j++)
          if (i <= City.BOUNDS.east + 3 && j >= City.BOUNDS.north - 3 && j <= City.BOUNDS.south + 3 && !this.chunks.has(`${i},${j}`)) this.queue.push([i, j]);
      this.queue.sort((a, b) => (a[0] - cx) ** 2 + (a[1] - cz) ** 2 - (b[0] - cx) ** 2 - (b[1] - cz) ** 2);
      for (const [k, c] of this.chunks) {
        const [i, j] = k.split(',').map(Number);
        if (Math.abs(i - cx) > this.radius + 1 || Math.abs(j - cz) > this.radius + 1) this.drop(k, c);
      }
      this.dirty = true;
    }
    do {
      const next = this.queue.shift();
      if (!next) break;
      const k = `${next[0]},${next[1]}`;
      if (this.chunks.has(k)) continue;
      const c = this.build(next[0], next[1]);
      this.chunks.set(k, c); this.scene.add(c.group); this.dirty = true;
    } while (all);
  }

  // preenche as vagas com o que dá para ver: distância, ângulo de visão e nível de detalhe
  fill(camera) {
    this.horizon(camera.position);
    camera.updateMatrixWorld();
    this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const e = this.m.elements, o = this.seen.elements;
    let moved = this.dirty;
    for (let i = 0; i < 16 && !moved; i++) moved = Math.abs(e[i] - o[i]) > 0.08;
    if (!moved) return;
    this.dirty = false; this.seen.copy(this.m);
    this.frustum.setFromProjectionMatrix(this.m);
    const { lod, impostor, frustum, bake } = this.opts, k = [1, 1.5, 1, 0.65][lod], swap = [1e9, 90, 62, 40][impostor], px = camera.position.x, pz = camera.position.z;
    const count = {}, mat = new THREE.Matrix4(), color = new THREE.Color(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const chunk of this.chunks.values()) for (const it of chunk.items) {
      if (it.type === 'light' && !bake) continue;
      const d = Math.hypot(it.x - px, it.z - pz);
      if (lod && d > (REACH[it.type] ?? Infinity) * k) continue;
      if (frustum && d > 30) { this.sphere.center.set(it.x, it.y + 3, it.z); this.sphere.radius = 6; if (!this.frustum.intersectsSphere(this.sphere)) continue; }
      if (this.opts.occlusion && (d > 8 || this.inRoom) && this.hidden(it.x - 2.5, it.z - 2.5, it.x + 2.5, it.y + 9, it.z + 2.5, true)) continue; // de dentro da sala, peça de rua atrás da parede some
      let name = it.type;
      const far = d > swap && name in IMPOSTOR;
      if (far) name += '~';
      else if (NEAR[name] && d < NEAR[name][1] * k && (count[name + '^'] || 0) < NEAR[name][0]) name += '^';
      const pool = this.pools[name], n = count[name] || 0;
      if (n >= pool.instanceMatrix.count) continue;
      mat.compose(pos.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.a), sc.setScalar(it.s));
      pool.setMatrixAt(n, mat);
      if (it.color) pool.setColorAt(n, color.set(it.color));
      const glow = this.pools[name + '*'];
      if (glow && (!lod || d < 90 * k)) { glow.setMatrixAt(count[name + '*'] || 0, mat); count[name + '*'] = (count[name + '*'] || 0) + 1; }
      count[name] = n + 1;
    }
    for (const [name, pool] of Object.entries(this.pools)) {
      pool.count = count[name] || 0; pool.instanceMatrix.needsUpdate = true;
      if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
    }
  }

  // nível de detalhe e occlusion culling
  cull(camera) {
    this.horizon(camera.position);
    let budget = 1; // um bloco de interiores por quadro, para não engasgar
    for (const c of this.chunks.values()) { const at = c.group.userData.center; budget = this.interiors(c, Math.max(0, Math.hypot(at[0] - camera.position.x, at[1] - camera.position.z) - 34), budget); }
    const x = camera.position.x, z = camera.position.z, { lod, occlusion, pbr } = this.opts, k = [1, 1.5, 1, 0.65][lod], reach = [0, 24, 44, 80][pbr];
    for (const c of this.chunks.values()) {
      const { detail, lit, small, paint } = c.group.userData;
      for (const m of c.group.children) m.visible = true;
      let near = true, mid = true;
      if (lit.length) {
        const s = lit[0].geometry.boundingSphere, d = Math.hypot(s.center.x - x, s.center.z - z) - s.radius;
        if (lod) near = d < 27 * k;
        mid = d < Math.min(reach, lod ? 70 * k : 1e9);
      }
      if (detail) detail.visible = near;
      const { rooms, center } = c.group.userData, far = Math.max(0, Math.hypot(center[0] - x, center[1] - z) - 34);
      for (const room of rooms) {
        const open = isOpen(room.sched, this.hour ?? 12), part = room.part;
        const reach = part === 'staff' ? 26 : part === 'room' || part === 'art' ? 34 : part === 'glass' || part === 'deco' ? 45 : 70;
        const show = part === 'calm' || part === 'scared' ? far < 26 * k && (part === 'scared') === !!this.heist : far < reach * k && (part === 'staff' ? open : part === 'shut' || part === 'shutart' ? !open : true);
        for (const m of room.meshes) m.visible = show;
        if (part === 'room' && room.solid) room.solid.material = open ? this.indoor : this.lambert;
        if (part === 'art' && room.sign) room.sign.material = open ? this.art : this.artDim;
      }
      if (lit.length) { // luzes, letreiros e pintura somem ao longe
        const s = lit[0].geometry.boundingSphere, d = Math.hypot(s.center.x - x, s.center.z - z) - s.radius;
        for (const m of small) m.visible = !lod || d < 100 * k;
        if (paint) paint.visible = !lod || d < 55 * k;
      }
      const m = mid ? this.solid : this.lambert;
      const simple = lod && far > 12 * k; // bloco distante: sem as peças miúdas
      for (const mesh of lit) { mesh.material = m; if (mesh.userData.big !== undefined) mesh.geometry.setDrawRange(0, simple ? mesh.userData.big : Infinity); }
      for (const mesh of c.group.children) { mesh.userData.on = mesh.visible; if (mesh.userData.hidden) mesh.visible = false; }
    }
  }

  // um prédio esconde um conjunto se todas as retas até os 8 cantos passam por dentro dele
  // Occlusion culling por horizonte: para cada grau em volta, até que altura os prédios tapam e a que distância.
  // Várias fachadas somam (rua fechada), e só muda quando a câmera sai do lugar.
  horizon(eye) {
    const on = this.opts.occlusion, key = on ? `${Math.round(eye.x * 3)},${Math.round(eye.y * 3)},${Math.round(eye.z * 3)},${this.chunks.size}` : 'off';
    if (key === this.seenFrom) return;
    this.seenFrom = key; this.dirty = true;
    const bins = this.bins || (this.bins = Array.from({ length: 360 }, () => []));
    for (const list of bins) list.length = 0;
    this.eye = { x: eye.x, y: eye.y, z: eye.z };
    this.inRoom = null; // dentro de uma sala, tudo atrás das paredes some
    if (on && eye.y < 5) for (const c of this.chunks.values()) for (const q of c.indoors || []) if (eye.x > q[0] && eye.x < q[2] && eye.z > q[1] && eye.z < q[3]) this.inRoom = q;
    if (on) {
      const STEP = Math.PI / 180;
      for (const c of this.chunks.values()) for (const b of c.occluders) {
        if (b[1] > 5 || b[4] - eye.y < 2) continue; // só o que sai do chão e passa da cabeça
        if (eye.x > b[0] - 0.3 && eye.x < b[3] + 0.3 && eye.z > b[2] - 0.3 && eye.z < b[5] + 0.3) continue;
        const mid = Math.atan2((b[2] + b[5]) / 2 - eye.z, (b[0] + b[3]) / 2 - eye.x);
        if (Math.hypot((b[0] + b[3]) / 2 - eye.x, (b[2] + b[5]) / 2 - eye.z) > 90) continue;
        let lo = 0, hi = 0;
        for (let k = 0; k < 4; k++) {
          let a = Math.atan2(b[k & 2 ? 5 : 2] - eye.z, b[k & 1 ? 3 : 0] - eye.x) - mid;
          a = Math.atan2(Math.sin(a), Math.cos(a)); lo = Math.min(lo, a); hi = Math.max(hi, a);
        }
        const enter = (a) => { // distância até o raio encostar no prédio
          const dx = Math.cos(a) || 1e-6, dz = Math.sin(a) || 1e-6, x0 = (b[0] - eye.x) / dx, x1 = (b[3] - eye.x) / dx, z0 = (b[2] - eye.z) / dz, z1 = (b[5] - eye.z) / dz;
          const t0 = Math.max(Math.min(x0, x1), Math.min(z0, z1)), t1 = Math.min(Math.max(x0, x1), Math.max(z0, z1));
          return t0 <= t1 && t0 > 0 ? t0 : Infinity;
        };
        for (let i = Math.ceil((mid + lo) / STEP); (i + 1) * STEP <= mid + hi; i++) { // só graus totalmente cobertos
          const d = Math.max(enter(i * STEP + 1e-4), enter((i + 1) * STEP - 1e-4));
          if (d < Infinity) bins[((i % 360) + 360) % 360].push(d, (b[4] - 0.3 - eye.y) / d);
        }
      }
    }
    for (const c of this.chunks.values()) for (const m of c.group.children) {
      const b = m.userData.box, hidden = on && this.hidden(b[0], b[2], b[3], b[4], b[5]);
      m.userData.hidden = hidden; m.visible = m.userData.on && !hidden;
    }
  }

  // a caixa (retângulo no chão + altura do topo) está toda atrás de prédios?
  hidden(x0, z0, x1, top, z1, item) {
    if (this.inRoom) { // só passa o que está à frente da fachada e no leque que ela deixa ver
      const [rx0, rz0, rx1, rz1] = this.inRoom; // móveis e gente da própria sala ficam atrás da fachada: nunca somem
      if (!item && x1 > rx0 && x0 < rx1 && z1 > rz0 && z0 < rz1) return false;
      const [, , , , ax, az, bx, bz, nx, nz] = this.inRoom, e = this.eye;
      const all = (f) => f(x0, z0) && f(x1, z0) && f(x0, z1) && f(x1, z1);
      if (all((px, pz) => (px - ax) * nx + (pz - az) * nz < -0.5)) return true;
      for (const [px1, pz1, px2, pz2] of [[ax, az, bx, bz], [bx, bz, ax, az]]) {
        const dx = px1 - e.x, dz = pz1 - e.z, side = Math.sign(dx * (pz2 - e.z) - dz * (px2 - e.x));
        if (side && all((px, pz) => (dx * (pz - e.z) - dz * (px - e.x)) * side < -0.5)) return true;
      }
    }
    const { x, y, z } = this.eye, near = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
    if (near < 2) return false;
    const far = Math.hypot(Math.max(x - x0, x1 - x), Math.max(z - z0, z1 - z)), slope = (top - y) / (top > y ? near : far);
    const mid = Math.atan2((z0 + z1) / 2 - z, (x0 + x1) / 2 - x);
    let lo = 0, hi = 0;
    for (let k = 0; k < 4; k++) {
      let a = Math.atan2((k & 2 ? z1 : z0) - z, (k & 1 ? x1 : x0) - x) - mid;
      a = Math.atan2(Math.sin(a), Math.cos(a)); lo = Math.min(lo, a); hi = Math.max(hi, a);
    }
    const STEP = Math.PI / 180;
    for (let i = Math.floor((mid + lo) / STEP), end = Math.floor((mid + hi) / STEP); i <= end; i++) {
      const list = this.bins[((i % 360) + 360) % 360];
      let covered = false;
      for (let j = 0; j < list.length && !covered; j += 2) covered = list[j] < near && list[j + 1] >= slope;
      if (!covered) return false;
    }
    return true;
  }

  // o mapa de sombras precisa de tudo: devolve o que a oclusão escondeu
  showAll() { for (const c of this.chunks.values()) for (const m of c.group.children) if (m.userData.hidden) m.visible = m.userData.on; }

  get hasWater() { for (const c of this.chunks.values()) if (c.water) return true; return false; }

  near(x, z) {
    const out = [], cx = Math.floor(x / SIZE), cz = Math.floor(z / SIZE);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const c = this.chunks.get(`${i},${j}`);
      if (c) for (const box of c.colliders)
        if (box[6] && (isOpen(box[6], this.hour ?? 12) || (x - (box[0] + box[3]) / 2) * box[7][0] + (z - (box[2] + box[5]) / 2) * box[7][1] < 0)) continue; // porta aberta, ou já estou dentro
        else if (box[0] < x + 2 && box[3] > x - 2 && box[2] < z + 2 && box[5] > z - 2) out.push(box);
    }
    return out;
  }

  drop(key, c) { this.scene.remove(c.group); c.group.children.forEach((m) => m.geometry.dispose()); this.chunks.delete(key); this.dirty = true; }
  dropPools() {
    for (const p of Object.values(this.pools)) { p.geometry.dispose(); if (!p.material.userData?.materialSystem && p.material.map && p.material !== this.beams) { p.material.map.dispose(); p.material.dispose(); } p.dispose(); }
    this.scene.remove(this.group);
  }
  dispose() {
    this.terrainJob?.dispose(); this.terrainJob = null; this.terrainMaterial?.dispose();
    for (const [k, c] of this.chunks) this.drop(k, c);
    this.dropPools(); this.dead = true; this.beams.map.dispose();
    this.facade.map.dispose(); this.facade.emissiveMap.dispose();
    this.facade.normalMap.dispose(); this.facadeLambert.userData.std.roughnessMap.dispose(); this.facadeLambert.userData.std.dispose(); this.facadeLambert.dispose();
    for (const k of ['art', 'artDim', 'glass', 'indoor', 'lambert', 'plain', 'glow', 'sign', 'paint', 'beams', 'atlas', 'facade', 'water']) this[k].dispose();
    this.pbr?.dispose();
  }
}
