import * as THREE from 'three';
import { World, DISTRICT_NAMES, SIZE } from './world.js';
import { Sky } from './sky.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI, DEFAULTS } from './ui.js';
import { hash } from './rng.js';
import { Reflection } from './wet.js';
import { Post } from './post.js';

const SAVE = 'elgta7';
// otimização: só muda o custo interno, nunca desliga um efeito que você ligou
const OPT = [
  { scale: 1, shadow: 1536, mirror: 0.5, grass: 40, rich: Infinity, rain: 1 },
  { scale: 0.95, shadow: 1024, mirror: 0.4, grass: 34, rich: 110, rain: 0.8 },
  { scale: 0.87, shadow: 768, mirror: 0.33, grass: 24, rich: 60, rain: 0.6 },
  { scale: 0.76, shadow: 512, mirror: 0.25, grass: 14, rich: 28, rain: 0.4 },
];
const FIXED_HOURS = { manha: 7.5, tarde: 13, poente: 17.6, noite: 22 };
const $ = (id) => document.getElementById(id);

class App {
  constructor() {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { /* primeira vez */ }
    const d = DEFAULTS(), s = stored.settings || {};
    this.data = { worlds: stored.worlds || [], last: stored.last || null };
    this.settings = { ...d, ...s, volumes: { ...d.volumes, ...s.volumes }, layout: { ...d.layout, ...s.layout }, layoutVersion: d.layoutVersion };
    if ((s.layoutVersion || 1) < d.layoutVersion) this.settings.layout = d.layout; // novos botões: reorganiza

    if (localStorage.getItem(SAVE + 'boot')) Object.assign(this.settings, { res: 50, aa: 0, pbr: false, bloom: false, rays: false, shadows: false, blur: false, reflect: false });
    localStorage.setItem(SAVE + 'boot', '1');
    this.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, 1, 0.2, 900);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false;
    this.sky = new Sky(this.scene);
    this.post = new Post(this.renderer);
    this.reflection = new Reflection();
    this.player = new Player();
    this.audio = new Audio(this.settings.volumes);
    this.audio.onSong = (song) => !this.ui?.open && this.toast(song.name, `♪ ${song.jp}`);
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
    const last = this.data.worlds.find((w) => w.id === this.data.last);
    this.loadWorld(last || { seed: String(Math.floor(Math.random() * 1e9)) });
    this.ui.show('main');
    this.refreshHud();
    requestAnimationFrame((t) => this.frame(t));
  }

  save() {
    if (this.playing && this.current) {
      const p = this.player;
      Object.assign(this.current, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, hour: this.hour, played: Date.now() });
    }
    try { localStorage.setItem(SAVE, JSON.stringify({ ...this.data, settings: this.settings })); } catch { /* sem espaço */ }
  }

  loadWorld(w) {
    this.world?.dispose();
    this.sky.wet = null;
    this.world = new World(this.scene, w.seed);
    this.world.radius = this.settings.view;
    this.world.setPbr(this.settings.pbr);
    const p = this.player, at = w.x != null ? w : this.world.spawn;
    Object.assign(p, { x: at.x, y: at.y || 0, z: at.z, vy: 0, yaw: w.yaw ?? -0.18, pitch: w.pitch ?? 0 });
    this.world.update(p.x, p.z, true);
    this.hour = w.hour ?? 17.2;
    this.district = null;
  }

  create(name, seed) {
    const w = { id: Date.now().toString(36), name: name || `Mundo ${this.data.worlds.length + 1}`, seed: seed || String(Math.floor(Math.random() * 1e9)), played: Date.now() };
    this.data.worlds.push(w);
    this.play(w);
  }

  play(w) {
    this.loadWorld(w);
    this.current = w; this.data.last = w.id;
    this.resume();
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
    this.ui.show('pause');
    this.refreshHud();
  }

  quit() {
    this.save(); this.playing = false; this.current = null;
    this.ui.show('main'); this.refreshHud();
  }

  remove(id) {
    this.data.worlds = this.data.worlds.filter((w) => w.id !== id);
    if (this.data.last === id) this.data.last = null;
    this.save();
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
    this.world?.setPbr(s.pbr);
    $('fps').hidden = !s.showFps;
    this.resize();
  }

  resize() {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5) * (this.settings.res / 100) * OPT[this.settings.opt].scale);
    this.post.setSamples(this.settings.aa > 1 ? this.settings.aa : 0);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.post.resize();
    this.input.applyLayout($('touch'));
  }

  refreshHud() {
    const inGame = this.playing && !this.ui.open, dev = this.input.device;
    $('touch').hidden = !(inGame && dev === 'touch');
    if (!$('touch').hidden) this.input.applyLayout($('touch'));
    const hints = $('hints');
    hints.hidden = !(inGame && dev !== 'touch');
    hints.innerHTML = (dev === 'pad'
      ? [['A', 'Pular'], ['R2', 'Correr'], ['B', 'Agachar'], ['L2', 'Aproximar'], ['R3', 'Nivelar'], ['☰', 'Pausa']]
      : [['Espaço', 'Pular'], ['Shift', 'Correr'], ['C', 'Agachar'], ['Z', 'Aproximar'], ['V', 'Nivelar'], ['Esc', 'Pausa']])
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
    const cap = this.settings.fps;
    if (cap && now - this.last < 1000 / cap - 2) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    const { player: p, input, settings: s } = this;
    input.update(dt);
    const paused = this.ui.open && this.playing;

    if (s.time === 'real') { const d = new Date(); this.hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }
    else if (s.time === 'ciclo') { if (!paused) this.hour = (this.hour + (dt * 24) / 10800) % 24; }
    else this.hour = FIXED_HOURS[s.time];

    if (this.playing && !this.ui.open) {
      const k = (s.sens / 5) * (input.zoomed ? 0.45 : 1);
      p.look(input.lookX * k, input.lookY * k * (s.invertY ? -1 : 1));
      if (input.levelPressed) p.pitch = 0;
      p.update(dt, this.world, input, {
        jump: () => this.audio.footstep(0.6), land: () => this.audio.footstep(1.2), step: (v) => this.audio.footstep(v),
      });
      input.consume();
      if ((this.saveTimer += dt) > 5) { this.saveTimer = 0; this.save(); }
    }
    p.apply(this.camera);
    const fov = s.fov * (this.playing && input.zoomed ? 0.45 : 1);
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 10); this.camera.updateProjectionMatrix(); }
    if (!this.playing) { // menu: a câmera passeia devagar
      this.camera.position.y = 3.4;
      this.camera.rotation.set(0.02, p.yaw + Math.sin(now / 16000) * 0.35, 0, 'YXZ');
    }

    this.world.update(p.x, p.z);
    const rain = this.rainAmount();
    this.sky.update(dt, this.hour, rain, this.camera, this.world, (s.view + 0.4) * SIZE);
    this.audio.setRain(this.sky.rain); this.audio.night = this.sky.night;

    const district = this.world.district(Math.floor(p.x / SIZE), Math.floor(p.z / SIZE));
    this.audio.district = district;
    if (district !== this.district && this.playing && !this.ui.open) {
      this.district = district;
      const h = Math.floor(this.hour), m = String(Math.floor((this.hour % 1) * 60)).padStart(2, '0');
      this.toast(DISTRICT_NAMES[district], `${h}:${m}`);
    }

    if (!s.rays) this.world.beams.visible = false;
    const opt = OPT[s.opt];
    this.sky.dropScale = opt.rain;
    this.world.cull(p.x, p.z, opt.grass, opt.rich);
    this.sky.shadows(this.renderer, s.shadows, this.camera, this.world, opt.shadow);
    // motion blur: quanto a câmera girou desde o quadro anterior
    const r = this.camera.rotation, m = this.post.final.uniforms.motion.value, vfov = (this.camera.fov * Math.PI) / 180;
    const dyaw = Math.atan2(Math.sin(r.y - (this.yaw0 ?? r.y)), Math.cos(r.y - (this.yaw0 ?? r.y))), dpitch = r.x - (this.pitch0 ?? r.x);
    this.yaw0 = r.y; this.pitch0 = r.x;
    const clamp = (v) => Math.max(-0.035, Math.min(0.035, v));
    if (s.blur && this.playing && !this.ui.open) m.set(clamp((-dyaw / (vfov * this.camera.aspect)) * 0.7), clamp((-dpitch / vfov) * 0.7)); else m.set(0, 0);
    if (s.reflect && this.sky.wet > 0.02) {
      const hide = [this.sky.rainMesh, this.world.beams];
      for (const c of this.world.chunks.values()) if (c.group.userData.detail) hide.push(c.group.userData.detail);
      this.reflection.render(this.renderer, this.scene, this.camera, opt.mirror, hide, this.sky.follow);
    } else this.reflection.off();
    this.post.render(this.scene, this.camera, this.sky, now / 1000, s);
    if (this.booting !== false) {
      this.booting = (this.booting || 0) + 1;
      if (this.booting === 1) $('boot').hidden = true;
      if (this.booting > 90) { this.booting = false; localStorage.removeItem(SAVE + 'boot'); }
    }
    this.frames++; this.fpsTime += dt;
    if (this.fpsTime >= 0.5 && this.settings.showFps) $('fps').textContent = `${Math.round(this.frames / this.fpsTime)} fps`;
    if (this.fpsTime >= 0.5) { this.frames = 0; this.fpsTime = 0; }
  }
}

// dois quadros de folga para o "carregando" aparecer antes do trabalho pesado
requestAnimationFrame(() => requestAnimationFrame(() => {
  // em file:// o navegador esconde o texto do erro; capturando aqui ele aparece
  try { window.app = new App(); } catch (e) { window.onerror(`${e.message}\n${e.stack || ''}`, '', 0); }
}));
