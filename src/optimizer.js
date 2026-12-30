// optimizer.js — perfis ligados às APIs reais do jogo, com controle mestre.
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
    this.level = ['off', 'low', 'medium', 'high'].includes(level) ? level : 'medium';
    s.optimization = this.level;
    this.scale = 1;
    this.elapsed = 0;

    if (!this.enabled) {
      this._restoreBase();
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

  _restoreBase() {
    const app = this.app, s = app.settings;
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
