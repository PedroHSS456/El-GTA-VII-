// optimizer.js — perfis únicos ligados às APIs reais do jogo.
export class Optimizer {
  constructor(app) {
    this.app = app;
    this.level = 'off';
    this.scale = 1;
    this.elapsed = 0;
    this.frameAverage = 1 / 60;
    this.target = 1 / 40;
    this.base = null;
    this.particleScale = 1;
    this.lastResize = 0;
  }

  apply(level) {
    const app = this.app, s = app.settings;
    const profiles = {
      low:    { res: 60, view: 2, temporal: false, frustum: true, occlusion: true, lod: 3, impostor: 3, bake: true, quant: true, rain: 420, target: 1 / 30 },
      medium: { res: 78, view: 3, temporal: false, frustum: true, occlusion: true, lod: 2, impostor: 2, bake: true, quant: true, rain: 780, target: 1 / 40 },
      high:   { res: 100, view: 4, temporal: false, frustum: true, occlusion: true, lod: 1, impostor: 1, bake: true, quant: true, rain: 1200, target: 1 / 50 },
    };
    if (!this.base) {
      this.base = s.optimizationBase || {};
      for (const k of ['res','view','temporal','frustum','occlusion','lod','impostor','bake','quant']) {
        if (!(k in this.base)) this.base[k] = s[k];
      }
      s.optimizationBase = { ...this.base };
    }
    this.level = ['off','low','medium','high'].includes(level) ? level : 'medium';
    this.scale = 1;
    this.particleScale = this.level === 'low' ? 0.35 : this.level === 'medium' ? 0.65 : this.level === 'high' ? 1 : 1;
    if (this.level === 'off') {
      Object.assign(s, this.base);
      this.target = 1 / 40;
      app.particles?.rain.setSpawnRate(app.sky?.rain > 0.02 ? 1200 * app.sky.rain : 0);
    } else {
      const p = profiles[this.level];
      for (const k of Object.keys(p)) if (k !== 'rain' && k !== 'target') s[k] = p[k];
      this.target = p.target;
      app.particles?.rain.setSpawnRate(app.sky?.rain > 0.02 ? p.rain * app.sky.rain : 0);
    }
    s.optimization = this.level;
    app.world?.setOptions(app.optim());
    app.world && (app.world.radius = s.view);
    app.applySettings();
    app.save?.();
  }

  update(dt) {
    if (this.level === 'off' || !Number.isFinite(dt) || dt <= 0 || dt > 0.25) return;
    this.frameAverage += (dt - this.frameAverage) * 0.06;
    this.elapsed += dt;
    if (this.elapsed < 2) return;
    this.elapsed = 0;
    let next = this.scale;
    if (this.frameAverage > this.target * 1.12) next = Math.max(0.65, this.scale - 0.05);
    else if (this.frameAverage < this.target * 0.82) next = Math.min(1, this.scale + 0.025);
    if (Math.abs(next - this.scale) < 0.001) return;
    this.scale = next;
    this.app.resize();
  }
}
