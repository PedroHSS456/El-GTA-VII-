// Sons ambientes, todos sintetizados aqui (sem músicas).

export const CHANNELS = { master: 'Geral', music: 'Música', rain: 'Chuva', steps: 'Passos', ambient: 'Ambiente', ui: 'Interface' };

export class Audio {
  constructor(volumes) { this.volumes = volumes; this.ctx = null; this.rainAmount = 0; this.night = 0; this.district = 'orla'; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.bus = {};
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    for (const k of Object.keys(CHANNELS)) this.bus[k] = c.createGain();
    for (const k of Object.keys(CHANNELS)) this.bus[k].connect(k === 'master' ? comp : this.bus.master);
    // reverberação: duas salas geradas (curta e longa), misturadas conforme o lugar
    this.rooms = [0.7, 2.4].map((secs) => {
      const ir = c.createBuffer(2, Math.floor(c.sampleRate * secs), c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
      const conv = c.createConvolver(), g = c.createGain(); conv.buffer = ir; g.gain.value = 0;
      for (const k of ['steps', 'ambient', 'music']) this.bus[k].connect(conv);
      conv.connect(g); g.connect(this.bus.master);
      return g;
    });
    this.applyVolumes();

    this.noise = c.createBuffer(2, c.sampleRate * 3, c.sampleRate); // um ruído por ouvido: som aberto
    for (let ch = 0; ch < 2; ch++) { const d = this.noise.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.rainGain = this.loop(this.noise, 'bandpass', 1800, this.bus.rain, 0);
    this.rainLow = this.loop(this.noise, 'lowpass', 420, this.bus.rain, 0);
    this.wind = this.loop(this.noise, 'lowpass', 260, this.bus.ambient, 0.05);
    this.sea = this.loop(this.noise, 'lowpass', 620, this.bus.ambient, 0);
    this.city = this.loop(this.noise, 'lowpass', 180, this.bus.ambient, 0);
    this.air = this.loop(this.noise, 'bandpass', 900, this.bus.ambient, 0);
    this.phase = 0;
    setInterval(() => this.nature(), 900);
    setInterval(() => this.schedule(), 90);
    const echo = c.createDelay(1), feed = c.createGain(), dull = c.createBiquadFilter();
    feed.gain.value = 0.36; dull.type = 'lowpass'; dull.frequency.value = 2400;
    echo.connect(dull); dull.connect(feed); feed.connect(echo); dull.connect(this.bus.music); this.echo = echo;
    this.sirenOsc = c.createOscillator(); this.sirenGain = c.createGain(); this.sirenGain.gain.value = 0;
    const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 0.9; depth.gain.value = 260;
    this.sirenOsc.type = 'triangle'; this.sirenOsc.frequency.value = 760; lfo.connect(depth); depth.connect(this.sirenOsc.frequency);
    this.sirenOsc.connect(this.sirenGain); this.sirenGain.connect(this.bus.ambient); this.sirenOsc.start(); lfo.start();
    this.motor = c.createOscillator(); this.motorGain = c.createGain(); this.motorGain.gain.value = 0;
    const low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420;
    this.motor.type = 'sawtooth'; this.motor.frequency.value = 50; this.motor.connect(low); low.connect(this.motorGain); this.motorGain.connect(this.bus.ambient); this.motor.start();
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
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02);
    s.onended = () => g.disconnect();
  }

  // mar, trânsito distante, carros passando, gaivotas de dia, grilos e sapos à noite
  nature() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    const where = this.district, open = where === 'praia' || where === 'mar' || where === 'pantano';
    this.rooms[0].gain.setTargetAtTime(open ? 0.08 : 0.3, c.currentTime, 1);
    this.rooms[1].gain.setTargetAtTime(where === 'centro' ? 0.34 : where === 'porto' || where === 'industrial' ? 0.26 : where === 'orla' ? 0.12 : 0.03, c.currentTime, 1);
    const t = c.currentTime, d = this.district, coast = d === 'praia' || d === 'mar' || d === 'orla', town = d === 'shibuya' || d === 'kabukicho' || d === 'nihon' || d === 'centro' || d === 'orla' || d === 'suburbio';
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

  // ---------- música: trilha nas cenas, rádios e músico tocando no mundo ----------
  setScore(mood) { this.score = mood; this.beat = 0; if (this.echo) this.echo.delayTime.value = mood === 'epic' ? 0.43 : 0.56; if (this.ctx) this.nextBeat = this.ctx.currentTime + 0.05; }

  listen(x, z, yaw, sources) {
    let best = null, bd = 30;
    for (const s of sources) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
    this.near = best && { style: best.style, gain: (1 - bd / 30) ** 2, pan: Math.max(-1, Math.min(1, ((best.x - x) * Math.cos(yaw) - (best.z - z) * Math.sin(yaw)) / Math.max(4, bd))) };
  }

  voice(gain, pan) {
    const c = this.ctx, g = c.createGain(), p = c.createStereoPanner();
    g.gain.value = gain; p.pan.value = pan; g.connect(p); p.connect(this.bus.music);
    setTimeout(() => p.disconnect(), 6000);
    return g;
  }

  schedule() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    const style = this.score || this.near?.style;
    if (!style) { this.nextBeat = 0; return; }
    if (!this.nextBeat || this.nextBeat < c.currentTime - 0.3) this.nextBeat = c.currentTime + 0.05;
    const bpm = { calm: 70, tense: 96, epic: 104, sad: 58, guitar: 84, club: 100, bossa: 92, rock: 120 }[style];
    while (this.nextBeat < c.currentTime + 0.3) { this.play16(style, this.nextBeat, this.beat++); this.nextBeat += 15 / bpm; }
  }

  play16(style, t, n) {
    const i = n % 16, bar = Math.floor(n / 16) % 4, hz = (m) => 440 * 2 ** ((m - 69) / 12);
    const prog = { calm: [[50, 57, 61, 64], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 55, 61]], tense: [[38, 50, 53, 57], [38, 50, 53, 58], [36, 48, 51, 55], [37, 49, 52, 56]],
      epic: [[38, 50, 57, 62], [34, 50, 53, 58], [41, 53, 57, 60], [36, 52, 55, 60]], sad: [[45, 52, 57, 60], [41, 53, 57, 60], [48, 52, 55, 60], [43, 50, 55, 59]],
      guitar: [[40, 55, 59, 64], [45, 52, 57, 60], [38, 54, 57, 62], [43, 55, 59, 62]], club: [[33, 57, 60, 64], [33, 57, 60, 64], [29, 53, 57, 60], [31, 55, 59, 62]],
      bossa: [[41, 57, 60, 64], [43, 58, 62, 65], [40, 55, 59, 62], [45, 57, 61, 64]], rock: [[40, 52, 59], [40, 52, 59], [43, 55, 62], [45, 57, 64]] }[style][bar];
    const [bass, ...chord] = prog, scene = this.score === style;
    const out = scene ? this.bus.music : this.voice(this.near.gain * 1.6, this.near.pan);
    if (scene && style === 'epic') return this.anthem(t, n, bass, chord, out);
    const kick = (g) => this.sweepTo(t, 130, 42, 0.22, g, out), hat = (g) => this.burst(t, 0.04, g, 'highpass', 7000, out), snare = (g) => this.burst(t, 0.16, g, 'bandpass', 1800, out);
    if (scene) {
      if (i === 0) chord.forEach((m, k) => { this.tone(t, hz(m), 3.4, 0.035, 'sawtooth', this.soft(out), 0.7); this.tone(t, hz(m + 12) * 1.003, 3.4, 0.016, 'sine', this.soft(out, k ? 0.6 : -0.6), 0.9); });
      if (i === 0 || (style !== 'sad' && i === 8)) this.tone(t, hz(bass), 1.4, 0.16, 'triangle', out, 0.04);
      if (style === 'tense') { if (i % 2 === 0) this.tone(t, hz(bass + 24), 0.11, 0.05, 'square', this.soft(out), 0.005); if (i === 0 || i === 3) kick(0.3); }
      if (style === 'epic') { if (i === 0 || i === 6 || i === 8) kick(0.5); if (i === 4 || i === 12) snare(0.12); if (i % 2 === 0) this.tone(t, hz(chord[(i / 2) % chord.length] + 12), 0.35, 0.045, 'triangle', out, 0.01); }
      if ((style === 'calm' || style === 'sad') && i % 4 === 2) this.tone(t, hz(chord[(i >> 2) % chord.length] + 12), 1.2, 0.05, 'sine', out, 0.01);
    } else if (style === 'guitar') {
      if (i % 2 === 0) this.tone(t + (i % 4) * 0.01, hz(prog[[0, 2, 3, 1, 2, 3, 2, 1][i / 2]]), 0.9, 0.11, 'triangle', out, 0.004);
    } else {
      if (style === 'club' ? i % 4 === 0 : i === 0 || i === 10) kick(0.32);
      if (style === 'club' ? i % 8 === 3 || i % 8 === 6 : i === 4 || i === 12) snare(0.07);
      if (i % 2 === 0) hat(0.03);
      if (style === 'rock' ? i % 2 === 0 : i === 0 || i === 6 || i === 10) chord.forEach((m) => this.tone(t, hz(m), style === 'rock' ? 0.14 : 0.3, 0.03, style === 'rock' ? 'sawtooth' : 'triangle', out, 0.006));
      if (i === 0 || i === 6 || i === 8 || i === 14) this.tone(t, hz(bass), 0.3, 0.14, 'sine', out, 0.01);
    }
  }

  // tema épico original: hino de sintetizador anos 80, oito compassos
  anthem(t, n, bass, chord, out) {
    const i = n % 16, bar = Math.floor(n / 16) % 8, full = n >= 64, hz = (m) => 440 * 2 ** ((m - 69) / 12), step = 15 / 104;
    if (i === 0) {
      chord.forEach((m, k) => [-1, 1].forEach((side) => this.tone(t, hz(m) * (1 + side * 0.004), 16 * step, 0.018, 'sawtooth', this.soft(out, side * (0.4 + k * 0.2), 2200), 0.12)));
      this.tone(t, hz(bass - 12), 16 * step, 0.09, 'sine', out, 0.05);
      if (bar % 4 === 0) this.burst(t, 1.8, 0.09, 'highpass', 5000, out); // prato
    }
    if (i % 2 === 0) this.tone(t, hz(bass + (i % 8 === 6 ? 12 : 0)), step * 1.7, 0.11, 'sawtooth', this.soft(out, 0, 650), 0.005); // baixo pulsando
    this.tone(t, hz(chord[[0, 1, 2, 1][i % 4]] + 12), step * 0.9, full ? 0.016 : 0.024, 'square', this.soft(out, i % 2 ? 0.7 : -0.7, 3000), 0.004); // arpejo
    if (i === 0 || i === 8 || (full && i === 10)) this.sweepTo(t, 150, 40, 0.3, 0.6, out);
    if (i === 4 || i === 12) { this.burst(t, 0.3, 0.22, 'bandpass', 1500, out); this.burst(t, 0.45, 0.07, 'highpass', 3000, out); this.sweepTo(t, 220, 120, 0.12, 0.2, out); }
    if (bar % 4 === 3 && i >= 12) this.sweepTo(t, 260 - (i - 12) * 45, 70, 0.22, 0.3, out); // virada de tons
    if (full && i % 2 === 0) this.burst(t, 0.04, 0.035, 'highpass', 8000, out);
    // melodia: [passo, nota, duração]
    const LEAD = [[0, 69, 6], [6, 74, 4], [10, 72, 6], [16, 70, 8], [24, 74, 4], [28, 77, 4], [32, 76, 6], [38, 72, 4], [42, 69, 6], [48, 67, 12], [60, 69, 4],
      [64, 74, 6], [70, 77, 4], [74, 81, 6], [80, 79, 8], [88, 77, 8], [96, 81, 6], [102, 79, 4], [106, 77, 6], [112, 76, 8], [120, 79, 8]];
    const note = LEAD.find((x) => x[0] === n % 128);
    if (!note) return;
    const lead = this.soft(out, 0, 3400); lead.connect(this.echo);
    for (const [ratio, type, gain] of [[0.997, 'sawtooth', 0.04], [1.003, 'sawtooth', 0.04], [0.5, 'square', 0.022]]) this.tone(t, hz(note[1]) * ratio, note[2] * step + 0.25, full ? gain * 1.25 : gain, type, lead, 0.035);
  }

  soft(out, pan = 0, cutoff = 1500) {
    const c = this.ctx, f = c.createBiquadFilter(), p = c.createStereoPanner();
    f.type = 'lowpass'; f.frequency.value = cutoff; p.pan.value = pan; f.connect(p); p.connect(out);
    setTimeout(() => p.disconnect(), 5000);
    return f;
  }

  sweepTo(t, from, to, dur, gain, out) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02); o.onended = () => g.disconnect();
  }

  // ---------- efeitos ----------
  fx(fn) { if (this.ctx) fn(this.ctx.currentTime); }
  cash() { this.fx((t) => { this.tone(t, 1319, 0.12, 0.08, 'sine', this.bus.ui, 0.004); this.tone(t + 0.08, 1760, 0.25, 0.07, 'sine', this.bus.ui, 0.004); }); }
  door() { this.fx((t) => this.burst(t, 0.12, 0.3, 'lowpass', 500, this.bus.ambient)); }
  crash() { this.fx((t) => { this.burst(t, 0.35, 0.4, 'lowpass', 900, this.bus.ambient); this.burst(t, 0.18, 0.15, 'highpass', 2500, this.bus.ambient); }); }
  splash() { this.fx((t) => this.burst(t, 0.7, 0.25, 'bandpass', 1400, this.bus.ambient)); }
  sting(bad) { this.fx((t) => (bad ? [52, 51] : [62, 69, 74]).forEach((m, k) => this.tone(t + k * 0.16, 440 * 2 ** ((m - 69) / 12), 1.1, 0.09, 'sawtooth', this.soft(this.bus.music), 0.02))); }
  engine(on) { this.fx((t) => this.motorGain.gain.setTargetAtTime(on ? 0.07 : 0, t, 0.15)); }
  rev(v) { this.fx((t) => this.motor.frequency.setTargetAtTime(48 + ((v * 3.2) % 1) * 70 + v * 60, t, 0.08)); }
  siren(v) { this.fx((t) => this.sirenGain.gain.setTargetAtTime(v * 0.09, t, 0.2)); }
  quiet() { this.fx(() => { this.siren(0); this.engine(false); }); this.near = null; this.score = null; }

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
