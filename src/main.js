import * as THREE from 'three';
import { Physics } from './physics.js';
import { World, DISTRICT_NAMES, SIZE } from './world.js';
import { Sky } from './sky.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI, DEFAULTS } from './ui.js';
import { hash } from './rng.js';
import { Reflection } from './wet.js';
import { Game, newSave } from './game.js';
import { Post } from './post.js';
import { ParticlePresets } from './particles.js';
import { Optimizer } from './optimizer.js';

const SAVE = 'elgta7';
const FIXED_HOURS = { manha: 7.5, tarde: 13, poente: 17.6, noite: 22 };
const $ = (id) => document.getElementById(id);

class App {
  constructor() {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { /* primeira vez */ }
    const d = DEFAULTS(), s = stored.settings || {};
    this.data = { save: stored.game || null };
    this.settings = { ...d, ...s, volumes: { ...d.volumes, ...s.volumes }, layout: { ...d.layout, ...s.layout }, layoutVersion: d.layoutVersion };
    if ((s.layoutVersion || 1) < d.layoutVersion) this.settings.layout = d.layout; // novos botões: reorganiza

    if (localStorage.getItem(SAVE + 'boot')) Object.assign(this.settings, { res: 50, aa: 0, pbr: false, bloom: false, rays: false, shadows: 0, blur: 0, reflect: 0, pbr: 0, bloom: 0, rays: 0 });
    // versões antigas guardavam sim/não
    for (const k of ['reflect', 'shadows', 'blur', 'pbr', 'bloom', 'rays', 'grading', 'lod', 'impostor'])
      if (typeof this.settings[k] === 'boolean') this.settings[k] = this.settings[k] ? 2 : 0;
    localStorage.setItem(SAVE + 'boot', '1');
    this.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, 1, 0.2, 900);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false;
    this.sky = new Sky(this.scene);
    this.particles = { rain: ParticlePresets.rain(1200, 24) };
    this.scene.add(this.particles.rain.mesh);
    this.post = new Post(this.renderer);
    this.optimizer = new Optimizer(this);
    this.reflection = new Reflection();
    this.player = new Player();
    this.audio = new Audio(this.settings.volumes);
    this.input = new Input(this);
    this.ui = new UI(this);
    this.input.buildTouch($('touch'));
    this.input.bindTouch($('touch'), $('view'));
    this.hour = 17.4; this.playing = false; this.current = null; this.saveTimer = 0; this.frames = 0; this.fpsTime = 0; this.last = 0;

    addEventListener('resize', () => this.resize());
    addEventListener('pointerdown', () => this.audio.start());
    addEventListener('keydown', () => this.audio.start());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.pause(); this.save(); this.audio.ctx?.suspend(); } else this.audio.ctx?.resume();
    });
    window.nativeBack = () => {
      if (!this.ui.open) this.pause();
      else if (!this.playing && this.ui.stack.length === 1) window.Android?.exit();
      else this.ui.nav('back');
    };
    window.nativeHidden = (hidden) => {
      if (hidden) { this.pause(); this.save(); this.audio.ctx?.suspend(); } else this.audio.ctx?.resume();
    };

    this.applySettings();
    this.loadWorld();
    this.optimizer.apply(this.settings.optimization || 'medium');
    this.ui.show('main');
    this.refreshHud();
    requestAnimationFrame((t) => this.frame(t));
  }

  save() {
    if (this.playing && this.game) {
      const p = this.player, s = this.game.save;
      s.hour = this.hour;
      if (!this.game.cut) s.pos = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
      this.data.save = s;
    }
    try { localStorage.setItem(SAVE, JSON.stringify({ game: this.data.save, settings: this.settings })); } catch { /* sem espaço */ }
  }

  // mapa fixo: a cidade é sempre Porto Palma
  loadWorld() {
    this.world = new World(this.scene, 'porto-palma', this.optim());
    this.world.radius = 1; // abre só com os blocos em volta; o resto entra um por quadro
    this.world.setPbr(this.settings.pbr > 0);
    const pos = this.data.save?.pos, at = pos || this.world.spawn;
    Object.assign(this.player, { x: at.x, y: at.y || 0, z: at.z, vy: 0, yaw: pos?.yaw ?? 0.45, pitch: 0 });
    this.world.update(this.player.x, this.player.z, true);
    this.world.radius = this.settings.view;
    this.physics?.dispose(); this.physics = new Physics(this.scene, this.world);
    this.hour = this.data.save?.hour ?? 17.7;
    this.district = null;
  }

  optim() { const s = this.settings; return { pbr: s.pbr, frustum: s.frustum, occlusion: s.occlusion, lod: s.lod, impostor: s.impostor, bake: s.bake, quant: s.quant }; }

  newGame() {
    this.data.save = null;
    this.play(true);
  }

  play(fresh) {
    this.game?.dispose();
    const save = this.data.save ||= newSave();
    const pos = save.pos || this.world.spawn;
    Object.assign(this.player, { x: pos.x, y: pos.y || 0, z: pos.z, vy: 0, yaw: pos.yaw ?? -Math.PI / 2, pitch: 0 });
    this.hour = save.hour;
    this.world.update(pos.x, pos.z, true);
    this.game = new Game(this, save);
    this.resume();
    if (fresh) this.game.startMission();
    this.save();
  }

  resume() {
    this.playing = true; this.ui.close(); this.input.release(); this.input.consume();
    if (this.input.device === 'kbm') this.input.lock(true);
    this.refreshHud();
  }

  pause() {
    if (!this.playing || this.ui.open) return;
    this.save(); this.input.release();
    this.input.lock(false);
    this.audio.quiet();
    this.ui.show('pause');
    this.refreshHud();
  }

  quit() {
    this.save(); this.playing = false;
    this.game?.dispose(); this.game = null; this.audio.quiet();
    this.ui.show('main'); this.refreshHud();
  }

  onDevice() {
    if (this.ui.open) this.ui.render(false);
    this.refreshHud();
  }

  applySettings() {
    const s = this.settings;
    this.camera.fov = s.fov;
    if (this.world) this.world.radius = s.view;
    this.audio.applyVolumes();
    this.world?.setPbr(s.pbr > 0);
    this.world?.setOptions(this.optim());
    $('fps').hidden = !s.showFps;
    this.resize();
  }

  resize() {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5) * (this.settings.res / 100) * (this.optimizer?.scale || 1));
    this.post.setSamples(this.settings.aa > 1 ? this.settings.aa : 0);
    this.post.setSSAOQuality(this.settings.ssao || 'off');
    this.post.setSSAOIntensity(this.settings.ssaoIntensity ?? 1.0);
    this.post.setSSAORadius(this.settings.ssaoRadius ?? 3);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.post.resize();
    this.input.applyLayout($('touch'));
  }

  refreshHud() {
    const inGame = this.playing && !this.ui.open, dev = this.input.device;
    const touchNav = this.ui.open && this.playing && ['dialog', 'pause'].includes(this.ui.stack.at(-1)?.[0]);
    $('touch').hidden = !((inGame || touchNav) && dev === 'touch');
    $('touch').classList.toggle('ui-nav', this.ui.open && dev === 'touch');
    if (!$('touch').hidden) this.input.applyLayout($('touch'));
    const hints = $('hints');
    hints.hidden = !(inGame && dev !== 'touch');
    if (!inGame) $('action-hint').hidden = true;
    $('cine').style.visibility = this.ui.open ? 'hidden' : '';
    $('hud').style.visibility = this.ui.open ? 'hidden' : '';
    hints.innerHTML = (dev === 'pad'
      ? [['Y', 'Interagir'], ['A', 'Pular / avançar'], ['R2', 'Correr'], ['B', 'Agachar / pular cena'], ['L2', 'Aproximar'], ['R3', 'Câmera'], ['☰', 'Pausa']]
      : [['E', 'Interagir'], ['Espaço', 'Pular / avançar'], ['Shift', 'Correr'], ['C', 'Agachar'], ['Z', 'Aproximar'], ['V', 'Câmera'], ['Esc', 'Pausa']])
      .map(([k, t]) => `<span><i>${k}</i>${t}</span>`).join('');
    hints.classList.remove('fade'); void hints.offsetWidth; hints.classList.add('fade');
    if (!inGame) $('toast').classList.remove('show');
  }

  toast(title, sub) {
    const t = $('toast');
    t.innerHTML = ''; const a = document.createElement('b'), c = document.createElement('small');
    a.textContent = title; c.textContent = sub; t.append(a, c);
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  rainAmount() {
    const r = this.settings.rain;
    if (r !== 'auto') return { off: 0, garoa: 0.35, forte: 1 }[r];
    // automática: a cada 7 minutos reais o mundo decide se chove (depende da seed)
    const v = hash(this.world.seed, Math.floor(Date.now() / 420000), 0, 5) % 100;
    return v < 68 ? 0 : v < 88 ? 0.35 : 0.9;
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    // ritmo da tela, para a trava não pular quadro por causa de um atraso de poucos ms
    const gap = now - (this.tickAt || now - 16.7); this.tickAt = now;
    if (gap > 4 && gap < 40) this.vsync = Math.min(gap, (this.vsync || gap) * 1.02);
    const cap = +this.settings.fps;
    if (cap) {
      const step = 1000 / cap;
      if (now < (this.due || 0) - (this.vsync || 16.7) * 0.5) return;
      this.due = now - (this.due || 0) > step ? now + step : this.due + step;
    }
    const real = (now - (this.last || now)) / 1000, dt = Math.min(0.05, real); // o otimizador mede o tempo de verdade
    this.last = now;
    const t0 = performance.now();
    this.renderer.info.autoReset = false; this.renderer.info.reset();
    this.optimizer?.update(real);
    const { player: p, input, settings: s } = this;
    input.update(dt);
    const paused = this.ui.open && this.playing;

    if (s.time === 'real') { const d = new Date(); this.hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }
    else if (s.time === 'ciclo') { if (!paused) this.hour = (this.hour + (dt * 24) / 5400) % 24; }
    else this.hour = FIXED_HOURS[s.time];

    let staged = false;
    if (this.playing && !this.ui.open) {
      this.game.update(dt, input);
      this.physics.update(dt, this.player.x, this.player.z, this.player.y, this.game.car, [...this.game.traffic, ...this.game.police]);
      input.consume();
      if ((this.saveTimer += dt) > 5) { this.saveTimer = 0; this.save(); }
    }
    staged = this.playing && this.game?.camera(this.camera, dt);
    if (!staged) p.apply(this.camera);
    const fov = this.game?.cut ? 48 : s.fov * (this.playing && input.zoomed ? 0.45 : 1);
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 10); this.camera.updateProjectionMatrix(); }
    if (!this.playing) { // menu: a câmera passeia devagar
      this.camera.position.y = 6.5 + Math.sin(now / 9000) * 1.2;
      this.camera.rotation.set(0.03, p.yaw + Math.sin(now / 14000) * 0.4, 0, 'YXZ');
    }

    this.world.hour = this.hour; this.world.heist = this.game?.heist;
    this.world.update(p.x, p.z);
    const rain = this.rainAmount();
    this.sky.update(dt, this.hour, rain, this.camera, this.world, (s.view + 0.4) * SIZE);
    // A chuva antiga em linhas fica desligada: o sistema de pontos assume a renderização.
    this.sky.rainMesh.visible = false;
    this.particles.rain.setSpawnRate(this.sky.rain > 0.02 ? 1200 * this.sky.rain * (this.optimizer?.particleScale || 1) : 0);
    this.particles.rain.mesh.visible = this.sky.rain > 0.02;
    if (this.particles.rain.mesh.visible) this.particles.rain.update(dt, this.camera);
    this.audio.setRain(this.sky.rain); this.audio.night = this.sky.night;

    const district = this.world.district(Math.floor(p.x / SIZE), Math.floor(p.z / SIZE));
    this.audio.district = district;
    if (district !== this.district && this.playing && !this.ui.open && !this.game.cut) {
      this.district = district;
      const h = Math.floor(this.hour), m = String(Math.floor((this.hour % 1) * 60)).padStart(2, '0');
      this.toast(DISTRICT_NAMES[district], `${h}:${m}`);
    }

    this.world.fill(this.camera);
    this.world.cull(this.camera);
    const before = this.sky.shadowKey;
    this.sky.shadows(this.renderer, s.shadows > 0, this.camera, this.world, [512, 512, 1024, 2048][s.shadows]);
    if (before !== this.sky.shadowKey) this.world.showAll();
    // motion blur: quanto a câmera girou desde o quadro anterior
    const r = this.camera.rotation, m = this.post.final.uniforms.motion.value, vfov = (this.camera.fov * Math.PI) / 180;
    const dyaw = Math.atan2(Math.sin(r.y - (this.yaw0 ?? r.y)), Math.cos(r.y - (this.yaw0 ?? r.y))), dpitch = r.x - (this.pitch0 ?? r.x);
    this.yaw0 = r.y; this.pitch0 = r.x;
    const clamp = (v) => Math.max(-0.035, Math.min(0.035, v));
    if (s.blur && this.playing && !this.ui.open && !staged) m.set(clamp((-dyaw / (vfov * this.camera.aspect)) * 0.7), clamp((-dpitch / vfov) * 0.7)); else m.set(0, 0);
    if (s.reflect && !this.world.inRoom && (this.sky.wet > 0.02 || this.world.hasWater)) {
      const hide = [this.sky.rainMesh, this.world.pools.light, this.world.pools.grass];
      for (const c of this.world.chunks.values()) {
        if (c.group.userData.detail) hide.push(c.group.userData.detail);
        for (const m of c.group.children) if (m.material === this.world.water) hide.push(m);
      }
      for (const [k, c] of this.world.chunks) { const [i, j] = k.split(','); if (Math.hypot((+i + 0.5) * SIZE - p.x, (+j + 0.5) * SIZE - p.z) > 85) hide.push(c.group); } // reflexo só do que está perto
      // modelos miúdos e detalhados não entram no reflexo; só no alto ele é refeito todo quadro
      for (const [n, pool] of Object.entries(this.world.pools)) if (n.includes('^') || n.startsWith('bench') || n.startsWith('hydrant') || n.startsWith('bush')) hide.push(pool);
      if (s.reflect > 2 || (this.rf = !this.rf)) this.reflection.render(this.renderer, this.scene, this.camera, [0, 0.25, 0.4, 0.55][s.reflect], hide, this.sky.follow);
    } else this.reflection.off();
    this.post.render(this.scene, this.camera, this.sky, now / 1000, s);
    if (this.booting !== false) {
      this.booting = (this.booting || 0) + 1;
      if (this.booting === 1) $('boot').hidden = true;
      if (this.booting > 90) { this.booting = false; localStorage.removeItem(SAVE + 'boot'); }
    }
    this.cpu = (this.cpu || 0) * 0.9 + (performance.now() - t0) * 0.1;
    this.frames++; this.fpsTime = (now - (this.fpsFrom ||= now)) / 1000; // tempo real, sem o limite do dt
    if (this.fpsTime >= 0.5 && this.settings.showFps) $('fps').textContent = `${Math.round(this.frames / this.fpsTime)} fps · ${this.cpu.toFixed(1)} ms · ${this.renderer.info.render.calls} desenhos · ${Math.round(this.renderer.info.render.triangles / 1000)} mil tri`;
    if (this.fpsTime >= 0.5) { this.frames = 0; this.fpsFrom = now; }
  }
}

// a abertura aparece primeiro; o jogo é montado atrás dela
const intro = $('intro'), born = performance.now();
let ready = false;
const finish = () => { if (ready && !intro.classList.contains('out')) { intro.classList.add('out'); setTimeout(() => intro.remove(), 900); } };
intro.addEventListener('pointerdown', finish);
addEventListener('keydown', finish);
setTimeout(() => {
  // em file:// o navegador esconde o texto do erro; capturando aqui ele aparece
  $('cine').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const g = window.app?.game; if (e.target.id === 'skip') g?.endCut(); else g?.advance(); });
  try { window.app = new App(); ready = true; setTimeout(finish, Math.max(0, 7600 - (performance.now() - born))); } catch (e) { intro.remove(); window.onerror(`${e.message}
${e.stack || ''}`, '', 0); }
}, 900);
