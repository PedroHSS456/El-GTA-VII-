// O jogo em si: missões, cenas, direção, pedestres, trânsito, polícia, trabalhos e interações.
import * as THREE from 'three';
import { PLACES, MISSIONS, ENDINGS, NAMES, LOOKS, CHATTER } from './story.js';
import { person, randomLook } from './people.js';
import { SIZE } from './world.js';
import { rng } from './rng.js';
import { ACOES, PASSOS } from './acao.js';

const $ = (id) => document.getElementById(id);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rand = (a, b) => a + Math.random() * (b - a);
const CARS = ['sedan', 'sport', 'truck'];
export const newSave = () => ({ story: 2, money: 50, health: 100, mission: 0, stock: 0, done: false, hour: 17.7, pos: null });

export class Game {
  constructor(app, save) {
    this.app = app; this.world = app.world; this.save = save;
    this.group = new THREE.Group(); app.scene.add(this.group);
    const X = (this.world.coast + 1) * SIZE, avenues = [X, 4 * SIZE, 8 * SIZE];
    this.avenues = avenues;
    this.places = Object.fromEntries(Object.entries(PLACES).map(([k, [a, dx, z, name, color]]) => [k, { key: k, x: avenues[a] + dx, z, y: 0, name, color }]));
    this.cars = []; this.peds = []; this.traffic = []; this.police = []; this.actors = [];
    this.stars = 0; this.lost = 0; this.busting = 0; this.car = null; this.cut = null; this.job = null; this.prompt = null; this.act = null;
    this.step = 0; this.active = false; this.timer = null; this.hold = 0; this.earnBase = 0; this.sold = 0; this.phase = 0; this.mapT = 0; this.say = null;
    this.markers = new Map();
    this.tmp = new THREE.Vector3();
    this.leo = this.spawnPerson(LOOKS.L); this.leo.visible = false; this.walkPhase = 0;
    const r = rng(777);
    for (let i = 0; i < 18; i++) this.peds.push({ m: this.spawnPerson(randomLook(r)), t: rand(0, 9), speed: rand(1, 1.6), line: null, flee: 0 });
    // músico de rua e rádios: fontes de som posicionadas no mundo
    this.busker = this.spawnPerson(['#3fae6a', '#44484f', '#8d5a3f', '#1d1c22']);
    this.busker.position.set(X + 7.2, 0.14, 46); this.busker.rotation.y = -Math.PI / 2;
    const guitar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.1), new THREE.MeshLambertMaterial({ color: '#b5651d' }));
    guitar.position.set(0.05, 1.08, 0.22); guitar.rotation.z = 0.5; this.busker.add(guitar);
    this.sources = [{ x: X + 7.2, z: 46, style: 'guitar' }, { ...this.places.clube, style: 'club' }, { ...this.places.diner, style: 'bossa' }, { ...this.places.oficina, style: 'rock' }];
    this.initStory(save);
    this.hud(true);
  }

  dispose() { this.app.scene.remove(this.group); this.hud(false); this.cine(null); this.app.audio.setScore(null); this.app.audio.sources = []; }
  hud(on) { $('hud').hidden = !on; if (!on) { $('action-hint').hidden = true; $('objective').textContent = ''; } }

  spawnPerson(look) { const m = person(look); this.group.add(m); return m; }

  spawnCar(type, color, x, z, h, police = false) {
    const g = new THREE.Group(), body = new THREE.Mesh(this.world.pools[type + '^'].geometry, new THREE.MeshLambertMaterial({ vertexColors: true, color }));
    body.castShadow = false; g.add(body);
    const lights = this.world.pools[type + '^*'];
    if (lights) g.add(new THREE.Mesh(lights.geometry, this.world.glow));
    if (police) {
      g.userData.bar = [['#ff2a2a', -0.35], ['#2a6bff', 0.35]].map(([c, dx]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: c })); b.position.set(dx, type === 'sedan' ? 1.58 : 1.7, -0.3); g.add(b); return b; });
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.3), new THREE.MeshLambertMaterial({ color: '#f4f4f2' })); stripe.position.set(0, 0.66, -0.2); g.add(stripe);
    }
    g.position.set(x, 0, z); g.rotation.y = h; this.group.add(g);
    return { m: g, type, color, x, z, h, v: 0, stuck: 0 };
  }

  removeCar(c) { this.group.remove(c.m); }

  marker(key, at, color, big) {
    let m = this.markers.get(key);
    if (!at) { if (m) { this.group.remove(m); this.markers.delete(key); } return; }
    if (!m) {
      m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      this.group.add(m); this.markers.set(key, m);
    }
    const h = big ? 26 : 2.4, r = big ? 1.3 : 0.75;
    m.material.color.set(color); m.scale.set(r, h, r); m.position.set(at.x, h / 2, at.z);
  }

  // ---------- missões ----------
  get mission() { return MISSIONS[this.save.mission]; }
  // durante o assalto os clientes do banco ficam agachados
  get heist() { return !!(this.active && this.mission?.steps.some((s) => s[0] === 'fight' && s[1] === 'bancoin')); }

  startMission() {
    const m = this.mission;
    this.active = true; this.step = -1; this.app.toast(m.name, m.act);
    this.next();
  }

  next() {
    this.step++; this.hold = 0;
    const s = this.mission.steps[this.step];
    if (!s) return this.complete();
    const [type, a] = s;
    if (type === 'cut') this.playCut(this.places[a], s[2], s[3], () => this.next());
    else if (type === 'stars') { this.wanted(a); this.next(); }
    else if (type === 'money') { this.pay(a); this.next(); }
    else if (type === 'stock') { this.save.stock += a; this.next(); }
    else if (type === 'timer') { this.timer = a; this.next(); }
    else if (type === 'endtimer') { this.timer = null; this.next(); }
    else if (type === 'earn') this.earnBase = 0;
    else if (type === 'sell') this.sold = 0;
    else if (PASSOS.includes(type)) this.actionStart(s);
    else if (type === 'choice') this.app.ui.show('dialog', { title: 'O que você faz?', sub: 'a escolha muda o final', options: ENDINGS.map((e, i) => [e[0], () => this.ending(i)]) });
    if (type === 'choice') this.app.input.lock(false);
    this.app.save();
  }

  ending(i) {
    const [, lines, money] = ENDINGS[i];
    this.app.resume();
    this.playCut(this.places.alvo, lines, 'epic', () => { this.pay(money); this.next(); });
  }

  complete() {
    this.actionClear();
    this.active = false; this.save.mission++; this.marker('goal', null); this.glory = 22;
    this.app.audio.sting();
    if (this.save.mission >= MISSIONS.length) { this.save.done = true; this.app.toast('Dinheiro Sujo', 'história concluída — cidade livre'); } else this.app.toast('Missão concluída', MISSIONS[this.save.mission - 1].name);
    this.app.save();
  }

  fail(why) {
    if (!this.active) return;
    this.actionClear();
    this.active = false; this.timer = null; this.marker('goal', null);
    this.app.toast('Missão falhou', why);
  }

  // ---------- cenas ----------
  playCut(at, lines, mood, done) {
    this.leaveCar(true);
    const cast = [...new Set(lines.map((l) => l[0]).filter(Boolean))];
    if (!cast.includes('L')) cast.unshift('L');
    cast.sort((a, b) => (b === 'L') - (a === 'L'));
    const cx = at.x + 0.4;
    for (const [i, who] of cast.entries()) {
      const m = this.spawnPerson(LOOKS[who]);
      m.position.set(cx + (i > 1 ? 0.9 : 0), 0.14, at.z + (i === 0 ? -0.85 : i === 1 ? 0.85 : (i % 2 ? -1 : 1) * (0.7 + Math.floor(i / 2) * 0.9)));
      m.rotation.y = i === 0 ? 0 : i === 1 ? Math.PI : -Math.PI / 2;
      this.actors.push({ who, m });
    }
    Object.assign(this.app.player, { x: at.x - 1.6, z: at.z, y: 0.14 });
    this.leo.visible = false;
    this.cut = { at: { x: cx, z: at.z }, lines, i: -1, done, t: 0, wait: 0 };
    this.app.input.lock(false);
    this.app.audio.setScore(mood);
    this.advance();
  }

  advance() {
    const c = this.cut; if (!c) return;
    if (c.t > 0 && c.wait < 0.35) return;
    if (++c.i >= c.lines.length) return this.endCut();
    c.t = 1e-3; c.wait = 0;
    const [who, text] = c.lines[c.i];
    this.cine([NAMES[who], text]);
  }

  endCut() {
    const c = this.cut; if (!c) return;
    this.cut = null; this.cine(null);
    this.leo.visible = !!this.app.settings.thirdPerson && !this.car;
    for (const a of this.actors) this.group.remove(a.m);
    this.actors = [];
    const p = this.app.player;
    p.yaw = -Math.PI / 2; p.pitch = 0;
    this.app.audio.setScore(null);
    if (this.app.input.device === 'kbm') this.app.input.lock(true);
    c.done?.();
  }

  cine(line) {
    const el = $('cine');
    el.hidden = !line;
    document.body.classList.toggle('cine', !!line);
    if (!line) return;
    el.querySelector('b').textContent = line[0];
    const p = el.querySelector('p'); p.textContent = line[1];
    p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
  }

  // ---------- dinheiro, lei e saúde ----------
  pay(v) {
    this.save.money = Math.max(0, this.save.money + v);
    if (v > 0 && this.active && this.mission.steps[this.step]?.[0] === 'earn') this.earnBase += v;
    if (v) { this.flash(`${v > 0 ? '+' : '−'}$${Math.abs(v)}`); this.app.audio.cash(); }
  }

  flash(text) { const f = $('flash'); f.textContent = text; f.classList.remove('show'); void f.offsetWidth; f.classList.add('show'); }

  wanted(n) { if (n > this.stars) { this.stars = Math.min(3, n); this.lost = 0; this.app.audio.sting(true); } }

  arrest() {
    const fine = Math.min(this.save.money, 100 + Math.round(this.save.money * 0.1));
    this.respawn('delegacia', 'Preso', `multa de $${fine}`); this.save.money -= fine; this.save.stock = 0;
  }

  hurt(v) {
    this.save.health -= v;
    $('hurt').classList.remove('show'); void $('hurt').offsetWidth; $('hurt').classList.add('show');
    if (this.save.health <= 0) this.respawn('hospital', 'Você apagou', 'acordou no hospital');
  }

  respawn(key, title, sub) {
    this.fail(title); this.leaveCar(true);
    const at = this.places[key];
    Object.assign(this.app.player, { x: at.x, z: at.z + 2, y: 0.14, vy: 0 });
    this.world.update(at.x, at.z, true);
    this.stars = 0; this.job = null; this.save.health = 100; this.clearPolice();
    this.app.toast(title, sub);
  }

  clearPolice() { for (const c of this.police) this.removeCar(c); this.police = []; this.busting = 0; }

  // ---------- carros ----------
  enterCar(c) {
    this.car = c; this.leo.visible = false; c.v = 0; this.camYaw = 0; this.app.input.crouch = false;
    this.cars = this.cars.filter((o) => o !== c);
    this.app.audio.door(); this.app.audio.engine(true);
  }

  takeParked(chunk, it) { // um carro estacionado do mundo vira um carro de verdade
    chunk.items.splice(chunk.items.indexOf(it), 1);
    const k = chunk.colliders.findIndex((b) => Math.abs((b[0] + b[3]) / 2 - it.x) < 0.5 && Math.abs((b[2] + b[5]) / 2 - it.z) < 0.5);
    if (k >= 0) chunk.colliders.splice(k, 1);
    this.world.dirty = true;
    this.enterCar(this.spawnCar(it.type, it.color, it.x, it.z, it.a));
  }

  leaveCar(silent) {
    const c = this.car; if (!c) return;
    this.car = null; this.leo.visible = !!this.app.settings.thirdPerson && !this.cut; this.app.audio.engine(false);
    const p = this.app.player, sx = Math.cos(c.h) * 1.9, sz = -Math.sin(c.h) * 1.9;
    const free = !this.world.near(c.x + sx, c.z + sz).some((b) => b[4] > 0.6 && b[0] < c.x + sx + 0.3 && b[3] > c.x + sx - 0.3 && b[2] < c.z + sz + 0.3 && b[5] > c.z + sz - 0.3);
    Object.assign(p, { x: c.x + (free ? sx : -sx), z: c.z + (free ? sz : -sz), y: 0.14, yaw: c.h + Math.PI, vy: 0 });
    c.v = 0; this.cars.push(c);
    while (this.cars.length > 4) this.removeCar(this.cars.shift());
    if (!silent) this.app.audio.door();
  }

  blocked(c, x, z) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h), boxes = this.world.near(x, z);
    return [-1.4, 0, 1.4].some((o) => {
      const px = x + fx * o, pz = z + fz * o;
      return boxes.some((b) => b[4] > 0.6 && b[1] < 1.5 && b[0] < px + 0.95 && b[3] > px - 0.95 && b[2] < pz + 0.95 && b[5] > pz - 0.95);
    });
  }

  drive(dt, input) {
    const c = this.car, gas = input.moveY, boost = input.run ? 1.35 : 1;
    c.v += gas * (gas * c.v < 0 ? 30 : c.type === 'sport' ? 17 : 12) * boost * dt;
    c.v *= Math.exp(-(input.jumpPressed || input.crouch ? 4 : Math.abs(gas) < 0.1 ? 0.8 : 0.25) * dt);
    c.v = Math.max(-9, Math.min((c.type === 'sport' ? 30 : 23) * boost, c.v));
    c.h -= input.moveX * (c.v / (Math.abs(c.v) + 7)) * 2.3 * dt;
    const nx = c.x + Math.sin(c.h) * c.v * dt, nz = c.z + Math.cos(c.h) * c.v * dt;
    if (this.blocked(c, nx, nz)) {
      if (Math.abs(c.v) > 8) { this.app.audio.crash(); this.app.input.vibrate(60); if (Math.abs(c.v) > 16) this.hurt(Math.round(Math.abs(c.v) / 2)); }
      c.v *= -0.25;
    } else { c.x = nx; c.z = nz; }
    for (const t of this.traffic) if (dist(t, c) < 3) { if (Math.abs(c.v) > 6) this.app.audio.crash(); c.v *= -0.4; t.v = 0; c.x += (c.x - t.x) * 0.15; c.z += (c.z - t.z) * 0.15; }
    c.m.position.set(c.x, 0, c.z); c.m.rotation.y = c.h;
    if (this.car) Object.assign(this.app.player, { x: c.x, z: c.z, y: 0, yaw: c.h + Math.PI });
    this.camYaw = (this.camYaw - input.lookX) * Math.exp(-dt * (Math.abs(c.v) > 2 ? 1.6 : 0.2));
    this.app.audio.rev(Math.abs(c.v) / 30);
  }

  // ---------- gente e trânsito ----------
  walkers(dt, px, pz) {
    for (const p of this.peds) {
      if (!p.line || Math.hypot(p.x - px, p.z - pz) > 80) { // reaparece numa calçada próxima
        const a = this.avenues.reduce((best, v) => (Math.abs(v - px) < Math.abs(best - px) ? v : best));
        p.line = a + (Math.random() < 0.5 ? -5.2 : 5.2);
        p.x = p.line + rand(-0.6, 0.6); p.z = pz + rand(-60, 60); p.dir = Math.random() < 0.5 ? 1 : -1;
        if (a === this.avenues[0] && p.line < a) p.x = a - rand(6, 30);
      }
      p.flee = Math.max(0, p.flee - dt);
      const near = Math.hypot(p.x - px, p.z - pz) < 1.6 && !p.flee && !this.car;
      const speed = near ? 0 : p.flee ? 5 : p.speed;
      p.z += p.dir * speed * dt; p.t += speed * dt * 4.2;
      p.m.position.set(p.x, 0.14, p.z);
      p.m.rotation.y = near ? Math.atan2(px - p.x, pz - p.z) : p.dir > 0 ? 0 : Math.PI;
      p.m.userData.walk(p.t, speed ? 1 : 0);
      if (this.car && Math.abs(this.car.v) > 4 && dist(this.car, p) < 1.8) { p.flee = 4; p.x += (p.x - this.car.x) * 2; this.wanted(1); this.app.audio.crash(); }
    }
  }

  roadTraffic(dt, px, pz) {
    const near = this.avenues.filter((a) => Math.abs(a - px) < 110), zline = Math.round(pz / (4 * SIZE)) * 4 * SIZE;
    while (this.traffic.length < 9) {
      const along = near.length && Math.random() < 0.7, dir = Math.random() < 0.5 ? 1 : -1, type = CARS[(Math.random() * 3) | 0];
      let x, z, h;
      if (along) { const a = near[(Math.random() * near.length) | 0]; x = a + dir * 2.3; z = pz - dir * rand(30, 100); h = dir > 0 ? 0 : Math.PI; }
      else { x = px - dir * rand(30, 100); z = zline - dir * 2.3; h = (dir * Math.PI) / 2; if (x < this.avenues[0]) break; }
      const c = this.spawnCar(type, ['#ff4d6d', '#f4f4f2', '#27b4c9', '#ffb52e', '#2f3440', '#8d5cf0', '#3fae6a'][(Math.random() * 7) | 0], x, z, h);
      c.max = rand(7, 11); this.traffic.push(c);
    }
    // high poly só de perto; longe, o carro simples
    for (const c of [...this.traffic, ...this.police, ...(this.car ? [this.car] : [])]) {
      const pool = this.world.pools[c.type + (c === this.car || dist(c, { x: px, z: pz }) < 22 ? '^' : '')];
      if (pool) c.m.children[0].geometry = pool.geometry;
    }
    this.traffic = this.traffic.filter((c) => {
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      const ahead = (o) => { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz; return f > 0 && f < 9 && Math.abs(dx * fz - dz * fx) < 2; };
      const body = this.car || this.app.player;
      const stop = ahead(body) || this.traffic.some((t) => t !== c && ahead(t));
      c.v += ((stop ? 0 : c.max) - c.v) * Math.min(1, dt * (stop ? 6 : 1));
      c.x += fx * c.v * dt; c.z += fz * c.v * dt; c.m.position.set(c.x, 0, c.z);
      if (!this.car && c.v > 3 && dist(c, this.app.player) < 1.7) { this.hurt(25); this.app.audio.crash(); c.v = 0; }
      if (dist(c, { x: px, z: pz }) > 120 || (fx && c.x < this.avenues[0])) { this.removeCar(c); return false; }
      return true;
    });
  }

  cops(dt, px, pz) {
    if (!this.stars) { if (this.police.length) this.clearPolice(); return; }
    const me = { x: px, z: pz };
    while (this.police.length < this.stars) {
      const a = rand(0, 6.28), road = this.avenues.reduce((best, v) => (Math.abs(v - px) < Math.abs(best - px) ? v : best));
      const x = Math.abs(road - px) < 40 ? road : px + Math.cos(a) * 60, z = pz + (Math.sin(a) < 0 ? -65 : 65);
      this.police.push(this.spawnCar('sedan', '#1f2a4a', x, z, 0, true));
    }
    let closest = 1e9;
    this.police.forEach((c, i) => {
      const d = dist(c, me); closest = Math.min(closest, d);
      let want = Math.atan2(px - c.x, pz - c.z);
      if (c.stuck > 0) { c.stuck -= dt; want += 1.7 * (i % 2 ? 1 : -1); }
      c.h += Math.max(-2.6 * dt, Math.min(2.6 * dt, Math.atan2(Math.sin(want - c.h), Math.cos(want - c.h))));
      c.v += ((d < 5 ? 0 : 13 + this.stars * 3) - c.v) * Math.min(1, dt * 1.4);
      const nx = c.x + Math.sin(c.h) * c.v * dt, nz = c.z + Math.cos(c.h) * c.v * dt;
      if (this.blocked(c, nx, nz)) { c.v = -4; c.stuck = 1; c.jam = (c.jam || 0) + 1; } else { c.x = nx; c.z = nz; }
      if (c.jam > 6 || d > 130) { c.jam = 0; c.x = px + rand(-1, 1); c.z = pz + (i % 2 ? 70 : -70); c.x = this.avenues.reduce((best, v) => (Math.abs(v - px) < Math.abs(best - px) ? v : best)); }
      c.m.position.set(c.x, 0, c.z); c.m.rotation.y = c.h;
      c.m.userData.bar.forEach((b, k) => (b.visible = Math.floor(this.phase * 6) % 2 === k));
    });
    this.app.audio.siren(Math.max(0, 1 - closest / 90));
    const slow = !this.car || Math.abs(this.car.v) < 3;
    this.busting = closest < 5 && slow ? this.busting + dt : Math.max(0, this.busting - dt);
    if (this.busting > 2.2) return this.arrest();
    this.lost = closest > 55 ? this.lost + dt : 0;
    if (this.lost > 9) { this.stars = 0; this.clearPolice(); this.app.toast('Você despistou a polícia', ''); }
  }

  // ---------- trabalhos e lugares ----------
  startJob(kind) {
    const around = (min, max) => {
      const list = Object.values(this.places).filter((p) => { const d = dist(p, this.app.player); return d > min && d < max && p.key !== 'pier' && p.key !== 'bancoin'; });
      return list[(Math.random() * list.length) | 0] || this.places.casa;
    };
    const spot = () => { const p = around(60, 260); return { x: p.x, z: p.z + rand(-12, 12) }; };
    this.job = { kind, count: 0, around: spot };
    this.job.to = spot(); this.job.t = kind === 'coleta' ? 90 : 75; this.job.leg = 0;
    this.app.toast({ taxi: 'Táxi', entrega: 'Entregas', coleta: 'Coleta' }[kind], 'siga a marca amarela');
  }

  jobTick(dt, me) {
    const j = this.job;
    if (!j) return;
    j.t -= dt;
    if (j.t <= 0 || (j.kind === 'taxi' && !this.car)) { this.app.toast('Trabalho encerrado', `${j.count} concluído(s)`); this.job = null; return; }
    if (dist(j.to, me) < (this.car ? 6 : 3) && (!this.car || Math.abs(this.car.v) < 5)) {
      if (j.kind === 'taxi' && !j.leg) { j.leg = 1; j.from = { ...me }; j.to = j.around(); j.t = 80; this.flash('Passageiro a bordo'); }
      else {
        const gain = j.kind === 'taxi' ? Math.round(40 + dist(j.from, me) * 0.4) : j.kind === 'entrega' ? 90 : 45;
        this.pay(gain); j.count++; j.leg = 0; j.to = j.around(); j.t = 80;
      }
    }
  }

  shop(title, sub, options) {
    this.app.input.lock(false);
    this.app.ui.show('dialog', { title, sub, options: [...options.map(([t, fn]) => [t, () => { this.app.resume(); fn(); }]), ['Sair', () => this.app.resume()]] });
    this.app.input.release(); this.app.refreshHud();
  }

  spend(cost, fn) { if (this.save.money < cost) return this.app.toast('Sem dinheiro', `precisa de $${cost}`); this.pay(-cost); fn(); }

  rob(secs, place, gain, stars, text) { this.robbing = { place, t: 0, secs, gain, stars, text }; }

  visit(p) {
    const s = this.save, heal = (v) => (s.health = Math.min(100, s.health + v));
    const k = p.key.replace(/\d/, '');
    if (k === 'casa') this.shop('Apê da Nina', 'seu canto', [['Dormir (8 horas)', () => { this.app.hour = (this.app.hour + 8) % 24; s.health = 100; this.app.save(); this.app.toast('Descansado', 'jogo salvo'); }]]);
    else if (k === 'diner') this.shop('Lanchonete da Célia', 'o pastel salva', [['Comer — $15', () => this.spend(15, () => heal(40))], ['Trabalhar: entregas', () => this.startJob('entrega')]]);
    else if (k === 'taxi') this.car ? this.shop('Ponto de táxi', 'o carro serve', [['Começar corridas', () => this.startJob('taxi')]]) : this.app.toast('Ponto de táxi', 'chegue de carro');
    else if (k === 'coleta') this.shop('Coleta municipal', '$45 por ponto', [['Começar turno', () => this.startJob('coleta')]]);
    else if (k === 'mercado') this.shop(p.name, 'aberto a noite toda', [['Lanche — $20', () => this.spend(20, () => heal(30))], ['Assaltar o caixa', () => this.rob(8, p, [180, 520], 2, 'Segure firme')]]);
    else if (k === 'caixa') this.shop('Caixa eletrônico', 'câmera ligada', [['Arrombar', () => this.rob(5, p, [90, 260], 1, 'Arrombando')]]);
    else if (k === 'rato') this.shop('Barraco do Rato', `você leva ${s.stock} pacote(s) de Brisa`, [['Comprar 1 — $50', () => this.spend(50, () => s.stock++)], ['Comprar 5 — $230', () => this.spend(230, () => (s.stock += 5))]]);
    else if (k === 'cli') {
      if (!s.stock) return this.app.toast('Cliente', 'volte com mercadoria');
      s.stock--; this.pay(Math.round(rand(75, 140)));
      if (this.active && this.mission.steps[this.step]?.[0] === 'sell') this.sold++;
      else if (Math.random() < 0.18) this.wanted(1);
    } else if (k === 'oficina') this.shop('Oficina do Zé', 'rodas e gambiarra', [['Pegar um esportivo — $150', () => this.spend(150, () => { this.cars.push(this.spawnCar('sport', '#ff4d6d', p.x - 3.2, p.z + 3, 0)); })]]);
    else if (k === 'penhor') this.shop('Penhores do Tito', 'compra tudo', [['Vender achados', () => { if (!this.loot) return this.app.toast('Tito', 'revire umas lixeiras primeiro'); this.pay(this.loot * 25); this.loot = 0; }]]);
    else if (k === 'clube') this.shop('Clube Maré', 'som alto, conversa baixa', [['Suco — $10', () => this.spend(10, () => heal(15))], ['Dançar um pouco', () => { this.app.hour = (this.app.hour + 1) % 24; this.app.toast('Noite boa', ''); }]]);
    else if (k === 'hospital') this.shop('Hospital', `saúde ${Math.round(s.health)}%`, [['Tratamento — $60', () => this.spend(60, () => (s.health = 100))]]);
    else if (k === 'pier') { this.fishing = { t: rand(3, 8), bite: 0 }; this.app.toast('Linha na água', 'espere a fisgada'); }
    else if (k === 'delegacia') this.shop('Delegacia', 'cafezinho duvidoso', [['Pagar fiança da ficha — $200', () => this.spend(200, () => { this.stars = 0; this.clearPolice(); })]]);
    else this.app.toast(p.name, 'fechado por enquanto');
  }

  // o que dá para fazer aqui e agora
  findAction(me) {
    const story = this.actionFind(me);
    if (story) return story;
    const step = this.active ? this.mission.steps[this.step] : null;
    if (this.fishing) return this.fishing.bite > 0 ? ['Puxar!', () => { this.fishing = null; this.pay(Math.round(rand(15, 90))); }] : ['Recolher a linha', () => (this.fishing = null)];
    if (step?.[0] === 'act' && dist(this.places[step[1]], me) < 4 && !this.car) return [step[2], () => this.next()];
    if (!this.active && !this.save.done) { const at = this.places[this.mission.at]; if (dist(at, me) < 4 && !this.car) return [`Começar: ${this.mission.name}`, () => this.startMission()]; }
    const place = Object.values(this.places).find((p) => p.key !== 'bancoin' && dist(p, me) < (this.car ? 6 : 3.2));
    if (this.car) {
      if (place?.key === 'taxi' && !this.job) return ['Trabalhar de táxi', () => this.visit(place)];
      return Math.abs(this.car.v) < 4 ? ['Sair do carro', () => this.leaveCar()] : null;
    }
    const own = this.cars.find((c) => dist(c, me) < 3.4);
    if (own) return ['Entrar no carro', () => this.enterCar(own)];
    if (place) return [place.name, () => this.visit(place)];
    const ped = this.peds.find((p) => !p.flee && Math.hypot(p.x - me.x, p.z - me.z) < 2.2);
    if (ped) return this.app.input.crouch
      ? ['Assaltar', () => { ped.flee = 6; ped.dir = ped.z > me.z ? 1 : -1; this.pay(Math.round(rand(15, 80))); if (Math.random() < 0.6) this.wanted(1); }]
      : ['Conversar (agachado: assaltar)', () => { this.app.toast('Morador', CHATTER[(Math.random() * CHATTER.length) | 0]); }];
    if (dist(me, this.busker.position) < 3) return ['Dar $5 ao músico', () => this.spend(5, () => this.app.toast('Músico', 'valeu! essa é para você'))];
    for (const chunk of this.world.chunks.values()) for (const it of chunk.items) {
      const d = Math.abs(it.x - me.x) + Math.abs(it.z - me.z);
      if (d > 4.5) continue;
      if (CARS.includes(it.type)) return ['Entrar no carro', () => { this.takeParked(chunk, it); if (Math.random() < 0.25) this.wanted(1); }];
      if (it.type === 'bench' && d < 2.4) return ['Sentar e descansar', () => { this.app.hour = (this.app.hour + 1) % 24; this.save.health = Math.min(100, this.save.health + 15); this.app.toast('Uma hora depois', ''); }];
      if (it.type === 'dumpster' && d < 3 && !it.used) return ['Revirar lixeira', () => { it.used = true; if (Math.random() < 0.55) { this.loot = (this.loot || 0) + 1; this.flash('Achou algo para o Tito'); } else this.flash('Só casca de banana'); }];
      if (it.type === 'hydrant' && d < 2 && !it.used) return ['Abrir o hidrante', () => { it.used = true; this.app.audio.splash(); this.app.toast('Refrescante', 'a calçada agradece'); }];
    }
    return null;
  }

  interact() { if (this.cut) return this.advance(); this.act?.[1](); }

  // ---------- quadro a quadro ----------
  update(dt, input) {
    const app = this.app, p = app.player;
    this.phase += dt;
    if (this.cut) {
      this.cut.t += dt; this.cut.wait += dt;
      if (input.cutSkipPressed) this.endCut(); else if (input.jumpPressed || input.interactPressed) this.advance();
      for (const a of this.actors) a.m.userData.walk(0, 0);
      return;
    }
    if (this.car) this.drive(dt, input);
    else {
      p.look(input.lookX * this.k, input.lookY * this.k * (app.settings.invertY ? -1 : 1));
      if (input.levelPressed) p.pitch = 0;
      p.update(dt, this.world, input, { jump: () => app.audio.footstep(0.6), land: () => app.audio.footstep(1.2), step: (v) => app.audio.footstep(v) });
    }
    this.leo.visible = !!this.app.settings.thirdPerson && !this.car && !this.cut;
    if (this.leo.visible) {
      this.leo.position.set(p.x, p.y + 0.14, p.z);
      this.leo.rotation.y = p.yaw + Math.PI;
      const moving = Math.min(1, Math.hypot(input.moveX, input.moveY));
      this.walkPhase += dt * (input.run ? 10 : 6) * moving;
      this.leo.userData.walk(this.walkPhase, moving);
    }
    const me = { x: p.x, z: p.z };
    this.walkers(dt, me.x, me.z); this.roadTraffic(dt, me.x, me.z); this.cops(dt, me.x, me.z); this.jobTick(dt, me);
    this.busker.userData.walk(0, 0);

    if (this.fishing) {
      const f = this.fishing;
      if (dist(me, this.places.pier) > 6) this.fishing = null;
      else if ((f.t -= dt) <= 0) {
        if (f.bite) { this.fishing = null; this.flash('Escapou...'); }
        else { f.bite = 1; f.t = 1.6; app.audio.splash(); app.input.vibrate(80); }
      }
    }
    if (this.robbing) {
      const r = this.robbing;
      if (dist(me, r.place) > 6) { this.robbing = null; this.wanted(1); this.flash('Assalto abortado'); }
      else if ((r.t += dt) >= r.secs) { this.robbing = null; this.pay(Math.round(rand(...r.gain))); this.wanted(r.stars); }
    }

    // passo atual da missão
    let goal = null, text = '';
    const step = this.active ? this.mission.steps[this.step] : null;
    if (step) {
      const [type, a, b] = step, near = (r) => dist(this.places[a], me) < r;
      if (type === 'go') { goal = this.places[a]; text = b; if (near(this.car ? 7 : 3.5)) this.next(); }
      else if (type === 'drive') { goal = this.places[a]; text = b; if (this.car && near(8)) { this.car.v = 0; this.next(); } else if (!this.car) text = `${b} — pegue um carro`; }
      else if (type === 'act') { goal = this.places[a]; text = step[3]; }
      else if (type === 'car') { text = a; if (this.car) this.next(); }
      else if (type === 'escape') { text = a; if (!this.stars) this.next(); }
      else if (type === 'hold') {
        goal = this.places[a]; text = step[3];
        if (near(6.5)) { this.hold += dt; text = `${step[3]} — ${Math.min(99, Math.round((this.hold / b) * 100))}%`; if (this.hold >= b) this.next(); }
      } else if (type === 'earn') { text = `${b} — $${this.earnBase}/$${a}`; if (this.earnBase >= a) this.next(); }
      else if (type === 'sell') {
        text = `${b} — ${this.sold}/${a}`;
        goal = ['cli1', 'cli2', 'cli3', 'cli4', 'cli5'].map((k) => this.places[k]).sort((x, y) => dist(x, me) - dist(y, me))[this.sold % 2];
        if (!this.save.stock && this.sold < a) { goal = this.places.rato; text = 'Sem mercadoria: compre com o Rato'; }
        if (this.sold >= a) this.next();
      } else if (PASSOS.includes(type)) ({ goal = null, text } = this.actionStep(step, me, dt));
      if (this.timer != null && this.active) { if ((this.timer -= dt) <= 0) this.fail('o tempo acabou'); else text += `  ·  ${Math.ceil(this.timer)}s`; }
    } else if (this.job) { goal = this.job.to; text = `${this.job.kind === 'taxi' ? (this.job.leg ? 'Leve o passageiro ao destino' : 'Busque o passageiro') : this.job.kind === 'entrega' ? 'Faça a entrega' : 'Recolha o lixo'}  ·  ${Math.ceil(this.job.t)}s`; }
    else if (!this.save.done && !this.cut) { goal = this.places[this.mission.at]; text = `Vá até ${goal.name} para começar "${this.mission.name}"`; }
    else text = 'Cidade livre: trabalhe, explore e aproveite Tóquio';
    if (this.cut) return;
    if (this.robbing) text = `${this.robbing.text} — ${Math.round((this.robbing.t / this.robbing.secs) * 100)}%`;
    this.goal = goal;
    // trilha só nos momentos grandes: assalto, fuga e missão concluída
    this.glory = Math.max(0, (this.glory || 0) - dt);
    const mood = this.stars >= 3 || (this.active && this.stars >= 2) || this.glory ? 'epic' : this.stars || this.robbing || step?.[0] === 'hold' && this.hold ? 'tense' : null;
    if (mood !== app.audio.score) app.audio.setScore(mood);
    this.marker('goal', goal && dist(goal, me) > 6 ? { x: goal.x, z: goal.z } : null, '#ffd24a', true);
    for (const q of Object.values(this.places)) if (q.key !== 'bancoin') this.marker(q.key, dist(q, me) < 70 && dist(q, me) > 4.5 ? q : null, q.color, false);

    this.act = this.findAction(me);
    if (input.interactPressed) this.act?.[1]();
    this.draw(dt, me, text);
    app.audio.listen(me.x, me.z, app.camera.rotation.y, this.sources);
  }

  get k() { const s = this.app.settings; return (s.sens / 5) * (this.app.input.zoomed ? 0.45 : 1); }

  draw(dt, me, text) {
    const o = $('objective'); if (o.textContent !== text) o.textContent = text;
    const b = $('action-hint'); b.hidden = !this.act || this.app.ui.open;
    if (this.act) { const dev = this.app.input.device; const label = `${dev === 'kbm' ? 'E  ' : dev === 'pad' ? 'Y  ' : 'Y  '}${this.act[0]}`; if (b.textContent !== label) b.textContent = label; }
    if ((this.mapT -= dt) > 0) return;
    this.mapT = 0.1;
    $('money').textContent = `$${this.save.money}`;
    $('stars').textContent = this.stars ? '★'.repeat(this.stars) + '☆'.repeat(3 - this.stars) : '';
    $('health').style.width = `${Math.max(0, this.save.health)}%`;
    $('stock').textContent = this.save.stock ? `Brisa ×${this.save.stock}` : '';
    // minimapa
    const c = $('map'), g = c.getContext('2d'), S = c.width, k = S / 220, at = (x, z) => [S / 2 + (x - me.x) * k, S / 2 + (z - me.z) * k];
    g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.clip();
    g.fillStyle = 'rgba(20,12,34,.82)'; g.fillRect(0, 0, S, S);
    const cx = Math.floor(me.x / SIZE), cz = Math.floor(me.z / SIZE);
    g.strokeStyle = '#8d84a8'; g.lineWidth = 8 * k; g.beginPath();
    for (let i = cx - 3; i <= cx + 3; i++) for (let j = cz - 3; j <= cz + 3; j++) {
      if (i < this.world.coast) { g.fillStyle = '#1d5a66'; g.fillRect(...at(i * SIZE, j * SIZE), SIZE * k + 1, SIZE * k + 1); continue; }
      if (this.world.hasRoad(i, j, 'w')) { g.moveTo(...at(i * SIZE, j * SIZE)); g.lineTo(...at(i * SIZE, (j + 1) * SIZE)); }
      if (this.world.hasRoad(i, j, 'n')) { g.moveTo(...at(i * SIZE, j * SIZE)); g.lineTo(...at((i + 1) * SIZE, j * SIZE)); }
    }
    g.stroke();
    const dot = (p, color, r, clamp) => {
      let [x, y] = at(p.x, p.z);
      const dx = x - S / 2, dy = y - S / 2, d = Math.hypot(dx, dy);
      if (d > S / 2 - r) { if (!clamp) return; x = S / 2 + (dx / d) * (S / 2 - r - 1); y = S / 2 + (dy / d) * (S / 2 - r - 1); }
      g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    };
    for (const q of Object.values(this.places)) dot(q, q.color, 3.5);
    for (const q of this.police) dot(q, Math.floor(this.phase * 6) % 2 ? '#ff2a2a' : '#2a6bff', 4.5);
    if (this.goal) dot(this.goal, '#ffd24a', 6, true);
    g.translate(S / 2, S / 2); g.rotate(-(this.car ? this.car.h + Math.PI : this.app.player.yaw));
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(-5.5, 6); g.fill();
    g.restore();
  }

  // Câmera das cenas, dos veículos e do modo terceira pessoa.
  camera(cam, dt) {
    if (this.cut) {
      const c = this.cut, [who] = c.lines[c.i], a = this.actors.find((x) => x.who === who);
      if (!a) {
        const t = this.phase * 0.12;
        cam.position.set(c.at.x - 12 + Math.sin(t) * 5, 7 + c.i, c.at.z + Math.cos(t) * 14);
        cam.lookAt(c.at.x, 2.5, c.at.z);
      } else {
        const m = a.m.position, other = this.actors.find((x) => x !== a)?.m.position || m, drift = Math.min(1, c.wait / 6);
        const wide = c.i % 5 === 3;
        if (wide) cam.position.set(c.at.x - 4.6 + drift, 1.8, c.at.z + 0.4);
        else cam.position.set(other.x - 1.15 + drift * 0.25, 1.82, other.z + (other.z - m.z) * 0.45 + 0.001);
        cam.lookAt(wide ? c.at.x : m.x, 1.5, wide ? c.at.z : m.z);
      }
      return true;
    }
    if (this.car) {
      const c = this.car, h = c.h + (this.camYaw || 0), back = 7.5 + Math.abs(c.v) * 0.08;
      const tx = c.x, tz = c.z, ty = 1.3, dx = -Math.sin(h), dz = -Math.cos(h);
      let safe = back;
      for (let i = 1; i <= 16; i++) {
        const d = back * i / 16, x = tx + dx * d, z = tz + dz * d;
        const blocked = this.world.near(x, z).some((b) => b[4] > ty && b[1] < 3.4 &&
          b[0] < x + 0.3 && b[3] > x - 0.3 && b[2] < z + 0.3 && b[5] > z - 0.3);
        if (blocked) { safe = Math.max(0.65, back * (i - 1) / 16); break; }
      }
      cam.position.set(tx + dx * safe, 3.1, tz + dz * safe);
      cam.lookAt(tx, ty, tz);
      return true;
    }
    if (!this.app.settings.thirdPerson) {
      this.leo.visible = false;
      return false;
    }
    this.leo.visible = true;
    const p = this.app.player, tx = p.x, tz = p.z, ty = p.y + 1.25;
    const back = 5.2, dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw);
    let safe = back;
    for (let i = 1; i <= 16; i++) {
      const d = back * i / 16, x = tx + dx * d, z = tz + dz * d;
      const blocked = this.world.near(x, z).some((b) => b[4] > p.y + 1.1 && b[1] < p.y + 3.1 &&
        b[0] < x + 0.28 && b[3] > x - 0.28 && b[2] < z + 0.28 && b[5] > z - 0.28);
      if (blocked) { safe = Math.max(0.55, back * (i - 1) / 16); break; }
    }
    const desired = new THREE.Vector3(tx + dx * safe, p.y + 2.35, tz + dz * safe);
    const target = new THREE.Vector3(tx, ty, tz);
    cam.position.lerp(desired, 1 - Math.pow(0.001, dt));
    cam.lookAt(target);
    return true;
  }
}

Object.assign(Game.prototype, ACOES);
