// optimizer.js — perfis ligados às APIs reais do jogo, com controle mestre.
// nível Automático: degraus do mais leve (tudo desligado) ao mais bonito
const AUTO_KEYS = ['res', 'view', 'lod', 'impostor', 'aa', 'shadows', 'bloom', 'rays', 'grading', 'blur', 'reflect', 'pbr', 'ssao'];
const LADDER = [
  //res view lod imp aa somb bloom raios cor mov reflexo pbr ssao
  [55, 2, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 'off'],
  [65, 2, 3, 3, 0, 0, 0, 0, 1, 0, 0, 0, 'off'],
  [70, 3, 2, 2, 0, 0, 1, 0, 2, 0, 0, 0, 'off'],
  [75, 3, 2, 2, 1, 0, 1, 0, 2, 0, 0, 1, 'off'],
  [75, 3, 2, 2, 1, 1, 2, 1, 2, 0, 0, 2, 'off'],
  [85, 3, 2, 2, 1, 2, 2, 2, 2, 1, 1, 2, 'off'],
  [100, 4, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 'low'],
];

export class Optimizer {
  constructor(app) {
    this.app = app;
    this.level = 'medium';
    this.enabled = app.settings.optimizerEnabled !== false;
    this.scale = 1;
    this.elapsed = 0;
    this.frameAverage = 1 / 60;
    this.target = 1 / 40;
    this.base = null;
    this.particleScale = 1;
  }

  _captureBase() {
    if (this.base) return;
    const s = this.app.settings;
    this.base = s.optimizationBase ? { ...s.optimizationBase } : {};
    for (const k of ['res', 'view', 'temporal', 'frustum', 'occlusion', 'lod', 'impostor', 'bake', 'quant']) {
      if (!(k in this.base)) this.base[k] = s[k];
    }
    s.optimizationBase = { ...this.base };
  }

  _applyWorld() {
    const app = this.app;
    app.world?.setOptions(app.optim());
    if (app.world) app.world.radius = app.settings.view;
  }

  apply(level) {
    const app = this.app, s = app.settings;
    const profiles = {
      low:    { res: 60, view: 2, temporal: false, occlusion: true, lod: 3, impostor: 3, bake: true, quant: true, rain: 420, target: 1 / 30 },
      medium: { res: 78, view: 3, temporal: false, occlusion: true, lod: 2, impostor: 2, bake: true, quant: true, rain: 780, target: 1 / 40 },
      high:   { res: 100, view: 4, temporal: false, occlusion: true, lod: 1, impostor: 1, bake: true, quant: true, rain: 1200, target: 1 / 50 },
    };
    this._captureBase();
    this.level = ['off', 'low', 'medium', 'high', 'auto'].includes(level) ? level : 'medium';
    if (this.level !== 'auto') this._leaveAuto();
    s.optimization = this.level;
    this.scale = 1;
    this.elapsed = 0;

    if (!this.enabled) {
      this._restoreBase();
      app.save?.();
      return;
    }

    if (this.level === 'auto') {
      s.autoBase ||= Object.fromEntries(AUTO_KEYS.map((k) => [k, s[k]])); // o que o jogador tinha
      this.ceiling = LADDER.length - 1; this.good = 0;
      this._step(s.autoStep ?? 3);
      app.save?.();
      return;
    }

    this.particleScale = this.level === 'low' ? 0.35 : this.level === 'medium' ? 0.65 : 1;
    if (this.level === 'off') {
      this._restoreBase();
      this.particleScale = 1;
      this.target = 1 / 40;
    } else {
      const p = profiles[this.level];
      for (const k of Object.keys(p)) if (k !== 'rain' && k !== 'target') s[k] = p[k];
      this.target = p.target;
      app.particles?.rain.setSpawnRate(app.sky?.rain > 0.02 ? p.rain * app.sky.rain : 0);
    }
    this._applyWorld();
    app.applySettings();
    app.save?.();
  }

  _leaveAuto() {
    const s = this.app.settings;
    if (s.autoBase) Object.assign(s, s.autoBase);
    delete s.autoBase;
  }

  _step(n) {
    const app = this.app, s = app.settings;
    this.step = Math.max(0, Math.min(LADDER.length - 1, n));
    AUTO_KEYS.forEach((k, i) => { s[k] = LADDER[this.step][i]; });
    s.autoStep = this.step; this.scale = 1;
    this.particleScale = this.step < 2 ? 0.35 : this.step < 5 ? 0.65 : 1;
    this.time = 0; this.count = 0; this.wait = 3; // deixa assentar antes de medir de novo
    this._applyWorld();
    app.applySettings();
  }

  // regra do Pedro: até 20 fps abaixa, de 40 para cima liga, no meio não mexe (medido a cada 3 s)
  _auto(dt) {
    const app = this.app;
    if (!app.playing || app.ui.open || app.world.queue?.length) return; // menu e carregamento não contam
    if (this.wait > 0) { this.wait -= dt; return; }
    this.time += dt; this.count++;
    if (this.time < 3) return;
    const fps = this.count / this.time, cap = +app.settings.fps, up = Math.min(40, cap || 40) - 1; // travado em 30, chegar em 30 já sobra
    this.time = 0; this.count = 0;
    if (fps < 21 && this.step > 0) {
      this.ceiling = this.step - 1; this.blocked = 20; // não volta logo ao degrau que pesou
      this.good = 0;
      this._step(this.step - (fps < 14 ? 2 : 1));
    } else if (fps >= up) {
      if (this.blocked > 0) this.blocked--; else this.ceiling = LADDER.length - 1;
      if (++this.good >= 2 && this.step < this.ceiling) { this.good = 0; this._step(this.step + 1); }
    } else this.good = 0;
  }

  _restoreBase() {
    const app = this.app, s = app.settings;
    this._leaveAuto();
    if (this.base) Object.assign(s, this.base);
    this.scale = 1;
    this.particleScale = 1;
    this.elapsed = 0;
    app.particles?.rain.setSpawnRate(app.sky?.rain > 0.02 ? 1200 * app.sky.rain : 0);
    this._applyWorld();
    app.applySettings();
  }

  setEnabled(enabled) {
    enabled = !!enabled;
    if (this.enabled === enabled) return;
    this._captureBase();
    this.enabled = enabled;
    this.app.settings.optimizerEnabled = enabled;
    if (enabled) this.apply(this.level);
    else this._restoreBase();
    this.app.save?.();
  }

  isEnabled() { return this.enabled; }
  getLevel() { return this.level; }

  setFrustumCulling(enabled) {
    const app = this.app;
    app.settings.frustum = !!enabled;
    // O mundo já aplica esta opção aos meshes dos blocos existentes e futuros.
    this._applyWorld();
    app.save?.();
  }

  update(dt) {
    if (!this.enabled || this.level === 'off' || !Number.isFinite(dt) || dt <= 0 || dt > 0.25) return;
    if (this.level === 'auto') return this._auto(dt);
    this.frameAverage += (dt - this.frameAverage) * 0.06;
    this.elapsed += dt;
    if (this.elapsed < 2) return;
    this.elapsed = 0;
    const cap = this.app.settings.fps, target = cap ? 1 / cap : this.target;
    let next = this.scale;
    if (cap && this.frameAverage <= target * 1.04) next = Math.min(1, this.scale + 0.025);
    else if (this.frameAverage > target * 1.12) next = Math.max(0.65, this.scale - 0.05);
    else if (this.frameAverage < target * 0.82) next = Math.min(1, this.scale + 0.025);
    if (Math.abs(next - this.scale) < 0.001) return;
    this.scale = next;
    this.app.resize();
  }
}
