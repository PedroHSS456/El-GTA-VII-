// Sons ambientes, todos sintetizados aqui (sem músicas).

export const CHANNELS = { master: 'Geral', rain: 'Chuva', steps: 'Passos', ambient: 'Ambiente', ui: 'Interface' };

export class Audio {
  constructor(volumes) { this.volumes = volumes; this.ctx = null; this.rainAmount = 0; this.night = 0; this.district = 'orla'; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.bus = {};
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    for (const k of Object.keys(CHANNELS)) this.bus[k] = c.createGain();
    for (const k of Object.keys(CHANNELS)) this.bus[k].connect(k === 'master' ? comp : this.bus.master);
    this.applyVolumes();

    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.rainGain = this.loop(this.noise, 'bandpass', 1800, this.bus.rain, 0);
    this.rainLow = this.loop(this.noise, 'lowpass', 420, this.bus.rain, 0);
    this.wind = this.loop(this.noise, 'lowpass', 260, this.bus.ambient, 0.05);
    this.sea = this.loop(this.noise, 'lowpass', 620, this.bus.ambient, 0);
    this.city = this.loop(this.noise, 'lowpass', 180, this.bus.ambient, 0);
    this.air = this.loop(this.noise, 'bandpass', 900, this.bus.ambient, 0);
    this.phase = 0;
    setInterval(() => this.nature(), 900);
  }

  applyVolumes() { if (this.ctx) for (const k of Object.keys(CHANNELS)) this.bus[k].gain.value = (this.volumes[k] / 100) ** 2 * (k === 'master' ? 1 : 0.9); }

  loop(buffer, type, f, out, gain) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buffer; s.loop = true; fl.type = type; fl.frequency.value = f; g.gain.value = gain;
    s.connect(fl); fl.connect(g); g.connect(out); s.start();
    return g;
  }

  tone(t, f, dur, gain, type, out, attack = 0.01) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    o.onended = () => g.disconnect();
  }

  // piano elétrico: fundamental + harmônico percussivo que some rápido
  burst(t, dur, gain, type, f, out) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    s.onended = () => g.disconnect();
  }

  // mar, trânsito distante, carros passando, gaivotas de dia, grilos e sapos à noite
  nature() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    const t = c.currentTime, d = this.district, coast = d === 'praia' || d === 'mar' || d === 'orla', town = d === 'centro' || d === 'orla' || d === 'suburbio';
    const swell = 0.5 + 0.5 * Math.sin((this.phase += 0.9) * 0.75);
    this.sea.gain.setTargetAtTime(coast ? (d === 'orla' ? 0.09 : 0.2) * (0.35 + swell) : 0, t, 0.7);
    this.city.gain.setTargetAtTime(d === 'centro' ? 0.34 : town ? 0.18 : 0.02, t, 1.5);
    this.air.gain.setTargetAtTime(town ? 0.008 + Math.random() * 0.012 : 0.004, t, 1);
    if (town && Math.random() < (d === 'suburbio' ? 0.05 : 0.14)) this.pass(t);
    if (this.rainAmount > 0.3) return;
    if (coast && this.night < 0.4 && Math.random() < 0.12) for (let i = 0; i < 3; i++) this.sweep(t + i * 0.32, 1500, 900, 0.26, 0.028, 'sawtooth');
    if (this.night > 0.6 && !coast) {
      if (Math.random() < 0.6) for (let i = 0; i < 6; i++) this.tone(t + i * 0.055, 4300, 0.035, 0.014, 'sine', this.bus.ambient, 0.005);
      if (d === 'pantano' && Math.random() < 0.5) for (let i = 0; i < 2; i++) this.sweep(t + i * 0.3, 190, 120, 0.18, 0.05, 'square');
    } else if (this.night < 0.2 && !coast && Math.random() < 0.25) for (let i = 0; i < 3; i++) this.sweep(t + i * 0.16, 2600, 3300, 0.09, 0.022, 'sine');
  }

  sweep(t, from, to, dur, gain, type) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.type = 'lowpass'; f.frequency.value = 2600;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.bus.ambient); o.start(t); o.stop(t + dur + 0.02);
    o.onended = () => g.disconnect();
  }

  // um carro passando ao longe
  pass(t) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner(), side = Math.random() < 0.5 ? -1 : 1;
    s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(250, t); f.frequency.linearRampToValueAtTime(900, t + 2); f.frequency.linearRampToValueAtTime(220, t + 4.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.6);
    pan.pan.setValueAtTime(-side, t); pan.pan.linearRampToValueAtTime(side, t + 4.5);
    s.connect(f); f.connect(g); g.connect(pan); pan.connect(this.bus.ambient); s.start(t); s.stop(t + 4.7);
    s.onended = () => pan.disconnect();
  }

  setRain(v) {
    this.rainAmount = v;
    if (!this.ctx) return;
    this.rainGain.gain.setTargetAtTime(v * 0.2, this.ctx.currentTime, 0.5);
    this.rainLow.gain.setTargetAtTime(v * 0.35, this.ctx.currentTime, 0.5);
  }

  footstep(power) {
    if (!this.ctx) return;
    const soft = this.district === 'praia' || this.district === 'pantano';
    this.burst(this.ctx.currentTime, soft ? 0.12 : 0.07, 0.22 * power, 'lowpass', soft ? 700 : 1500, this.bus.steps);
    if (this.rainAmount > 0.3) this.burst(this.ctx.currentTime, 0.09, 0.08 * power, 'highpass', 3000, this.bus.steps);
  }

  blip(kind) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (kind === 'move') this.tone(t, 660, 0.06, 0.07, 'sine', this.bus.ui, 0.004, false);
    else { this.tone(t, 523, 0.12, 0.09, 'sine', this.bus.ui, 0.004, false); this.tone(t + 0.06, 784, 0.16, 0.07, 'sine', this.bus.ui, 0.004, false); }
  }
}
