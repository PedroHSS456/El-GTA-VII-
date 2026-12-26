// Todo o som é sintetizado aqui. As músicas são composições fixas (acordes, baixo e melodia escritos),
// não notas sorteadas.
import { MORE_SONGS } from './songs.js';

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const freq = (n) => 440 * 2 ** ((NOTE[n.slice(0, -1)] + (Number(n.slice(-1)) + 1) * 12 - 69) / 12);

// Cada compasso: [baixo, acorde]. Melodia: "passo:nota:duração" (16 passos por compasso, '|' separa compassos).
const SONGS = [
  {
    name: 'Chuva em Shimokita', jp: '下北の雨', bpm: 72, swing: 0.16, lead: 'koto',
    A: [['D2', 'F3 A3 C4 E4'], ['G2', 'F3 B3 D4 E4'], ['C2', 'E3 G3 B3 D4'], ['A1', 'C4 E4 G3 B3']],
    B: [['Bb1', 'D3 F3 A3 C4'], ['A1', 'C#3 G3 Bb3 E4'], ['D2', 'F3 C4 E4 A4'], ['G2', 'F3 A3 B3 D4']],
    melA: '0:A4:3 4:C5:2 6:E5:6|2:D5:2 4:B4:4 10:A4:4|0:G4:3 4:B4:2 6:D5:8|0:E5:2 2:C5:2 4:A4:8',
    melB: '0:F5:4 6:E5:2 8:C5:6|0:C#5:4 4:E5:4 10:G5:4|0:F5:3 4:E5:3 8:A4:8|2:B4:2 4:D5:2 6:F5:2 8:E5:6',
  },
  {
    name: 'Último trem', jp: '終電', bpm: 66, swing: 0.2, lead: 'keys',
    A: [['F2', 'A3 C4 E4 G4'], ['E2', 'G3 B3 D4 F#4'], ['D2', 'F3 A3 C4 E4'], ['Db2', 'F3 Ab3 B3 Eb4']],
    B: [['Bb1', 'D3 A3 C4 F4'], ['A1', 'C3 G3 B3 E4'], ['G1', 'Bb3 D4 F3 A3'], ['C2', 'Bb3 D4 E3 A3']],
    melA: '4:G5:2 6:E5:2 8:C5:6|0:D5:6 8:B4:2 10:F#4:5|4:E5:2 6:C5:2 8:A4:7|0:Eb5:8 10:F5:5',
    melB: '0:A4:2 2:C5:2 4:F5:8|0:E5:6 8:G4:6|2:D5:2 4:F5:2 6:A5:6|0:G5:4 6:E5:2 8:D5:7',
  },
  {
    name: 'Gato no telhado', jp: '屋根の上', bpm: 80, swing: 0.12, lead: 'koto',
    A: [['E2', 'G3 B3 D4 F#4'], ['C2', 'E3 G3 B3 D4'], ['A1', 'C3 E3 G3 B3'], ['B1', 'A3 D4 F#3 E4']],
    B: [['C2', 'G3 B3 E4 F#4'], ['D2', 'F#3 A3 C#4 E4'], ['B1', 'F#3 A3 D4 E4'], ['E2', 'G3 D4 F#4 B4']],
    melA: '0:B4:2 3:D5:2 6:E5:4 12:F#5:3|0:E5:4 6:B4:8|0:C5:2 3:B4:2 6:A4:3 10:E4:5|0:F#4:3 4:A4:3 8:B4:7',
    melB: '0:G5:3 4:F#5:3 8:E5:6|0:F#5:4 6:C#5:2 8:A4:6|0:D5:2 2:E5:2 4:F#5:4 10:A5:5|0:B5:10 12:F#5:3',
  },
];
SONGS.push(...MORE_SONGS);
// ordem das partes de cada faixa (nome, bateria, melodia)
const FORM = [['A', 0, 0], ['A', 1, 0], ['A', 1, 1], ['B', 1, 1], ['A', 1, 1], ['B', 0, 1], ['A', 1, 0]];
const parse = (s) => s.split('|').map((bar) => bar.split(' ').map((t) => { const [at, n, len] = t.split(':'); return [+at, n, +len]; }));

export const CHANNELS = { master: 'Geral', music: 'Música', rain: 'Chuva', steps: 'Passos', ambient: 'Ambiente', ui: 'Interface' };

export class Audio {
  constructor(volumes) { this.volumes = volumes; this.ctx = null; this.rainAmount = 0; this.song = Math.floor(Math.random() * SONGS.length); this.onSong = null; this.night = 0; this.district = 'bairro'; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.bus = {};
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    for (const k of Object.keys(CHANNELS)) this.bus[k] = c.createGain();
    for (const k of Object.keys(CHANNELS)) this.bus[k].connect(k === 'master' ? comp : this.bus.master);
    this.applyVolumes();

    // música passa por um filtro de fita com leve oscilação de afinação e um eco curto
    this.tape = c.createBiquadFilter(); this.tape.type = 'lowpass'; this.tape.frequency.value = 3200; this.tape.connect(this.bus.music);
    const delay = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
    delay.delayTime.value = 0.42; fb.gain.value = 0.28; wet.gain.value = 0.25;
    this.echo = c.createGain(); this.echo.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.tape);
    this.wobble = c.createGain(); this.wobble.gain.value = 5;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.55; lfo.connect(this.wobble); lfo.start();

    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const crackle = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), cd = crackle.getChannelData(0);
    for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < 0.00018 ? (Math.random() * 2 - 1) * 0.5 : (Math.random() * 2 - 1) * 0.004;
    this.loop(crackle, 'highpass', 900, this.bus.music, 0.35);
    this.rainGain = this.loop(this.noise, 'bandpass', 1800, this.bus.rain, 0);
    this.rainLow = this.loop(this.noise, 'lowpass', 420, this.bus.rain, 0);
    this.wind = this.loop(this.noise, 'lowpass', 260, this.bus.ambient, 0.05);
    this.plucks = new Map();
    this.step = 0; this.part = 0; this.nextTime = c.currentTime + 0.3;
    this.load(this.song);
    setInterval(() => this.schedule(), 80);
    setInterval(() => this.nature(), 900);
  }

  applyVolumes() { if (this.ctx) for (const k of Object.keys(CHANNELS)) this.bus[k].gain.value = (this.volumes[k] / 100) ** 2 * (k === 'master' ? 1 : 0.9); }

  loop(buffer, type, f, out, gain) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buffer; s.loop = true; fl.type = type; fl.frequency.value = f; g.gain.value = gain;
    s.connect(fl); fl.connect(g); g.connect(out); s.start();
    return g;
  }

  load(i) {
    const s = SONGS[i];
    this.cur = { ...s, mA: parse(s.melA), mB: parse(s.melB) };
    this.part = 0; this.step = 0;
    this.onSong?.(s);
  }

  tone(t, f, dur, gain, type, out, attack = 0.01, wob = true) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    if (wob) this.wobble.connect(o.detune);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    o.onended = () => { if (wob) this.wobble.disconnect(o.detune); g.disconnect(); };
  }

  // piano elétrico: fundamental + harmônico percussivo que some rápido
  keys(t, f, dur, gain) {
    this.tone(t, f, dur, gain, 'sine', this.tape, 0.015);
    this.tone(t, f * 2.003, dur * 0.45, gain * 0.28, 'sine', this.tape, 0.008);
    this.tone(t, f * 7, 0.07, gain * 0.1, 'sine', this.tape, 0.002);
  }

  // corda beliscada (Karplus-Strong), lembra um koto
  pluck(t, f, gain) {
    const c = this.ctx;
    let buf = this.plucks.get(f);
    if (!buf) {
      const n = Math.round(c.sampleRate / f), len = Math.floor(c.sampleRate * 1.6);
      buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      for (let i = 1; i < n; i++) d[i] = (d[i] + d[i - 1]) / 2;
      for (let i = n; i < len; i++) d[i] = 0.4975 * (d[i - n] + d[i - n + 1]);
      this.plucks.set(f, buf);
    }
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; g.gain.value = gain; this.wobble.connect(s.detune);
    s.connect(g); g.connect(this.tape); g.connect(this.echo); s.start(t);
    s.onended = () => { this.wobble.disconnect(s.detune); g.disconnect(); };
  }

  burst(t, dur, gain, type, f, out) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    s.onended = () => g.disconnect();
  }

  schedule() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    if (this.nextTime < c.currentTime - 0.5) this.nextTime = c.currentTime + 0.1;
    while (this.nextTime < c.currentTime + 0.25) {
      if (this.volumes.music > 0 && this.volumes.master > 0) this.playStep(this.nextTime);
      const s16 = 60 / this.cur.bpm / 4;
      this.nextTime += s16 * (this.step % 2 ? 1 - this.cur.swing : 1 + this.cur.swing);
      if (++this.step >= 64) {
        this.step = 0;
        if (++this.part >= FORM.length) { this.song = (this.song + 1) % SONGS.length; this.load(this.song); this.nextTime += 4; }
      }
    }
  }

  playStep(t) {
    const s = this.cur, [name, drums, melody] = FORM[this.part];
    const bar = Math.floor(this.step / 16), i = this.step % 16, s16 = 60 / s.bpm / 4;
    const [bass, chord] = s[name][bar];
    if (i === 0 || i === 10) chord.split(' ').forEach((n, k) => this.keys(t + k * 0.028, freq(n), s16 * (i ? 5 : 11), i ? 0.04 : 0.065));
    if (i === 0 || i === 7 || i === 10) this.tone(t, freq(bass), s16 * (i === 0 ? 6 : 3), 0.22, 'triangle', this.tape, 0.02, false);
    if (drums) this.drums(t, i, bar, s.drums || 'boombap');
    if (melody) for (const [at, n, len] of (name === 'A' ? s.mA : s.mB)[bar]) if (at === i) this.lead(t, s.lead, freq(n), len * s16);
  }

  drums(t, i, bar, style) {
    if (style === 'none') { if (i % 4 === 2) this.burst(t, 0.09, 0.022, 'highpass', 5000, this.tape); return; }
    const kick = style === 'half' ? i === 0 || (i === 11 && bar % 2) : style === 'brush' ? i === 0 || i === 8 : i === 0 || i === 10 || (i === 7 && bar % 2);
    if (kick) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(style === 'brush' ? 0.2 : 0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(this.tape); o.start(t); o.stop(t + 0.25);
    }
    if (style === 'brush') {
      if (i === 4 || i === 12) this.burst(t, 0.3, 0.06, 'bandpass', 3200, this.tape);
      if (i % 2 === 0) this.burst(t, 0.08, 0.018, 'highpass', 6000, this.tape);
      return;
    }
    if (style === 'half' ? i === 8 : i === 4 || i === 12) { this.burst(t + 0.012, 0.16, 0.13, 'bandpass', 1900, this.tape); this.tone(t, 190, 0.08, 0.07, 'triangle', this.tape, 0.003, false); }
    if (i % 2 === 0) this.burst(t, 0.035, i % 4 ? 0.05 : 0.028, 'highpass', 7500, this.tape);
  }

  lead(t, kind, f, dur) {
    if (kind === 'koto') this.pluck(t, f, 0.22);
    else if (kind === 'flute') {
      this.tone(t, f, dur + 0.25, 0.085, 'sine', this.tape, 0.12); this.tone(t, f * 2, dur, 0.012, 'sine', this.echo, 0.15);
      this.burst(t, 0.18, 0.012, 'bandpass', f * 2, this.tape);
    } else if (kind === 'bell') {
      this.tone(t, f, 1.6, 0.07, 'sine', this.tape, 0.004); this.tone(t, f * 3, 0.5, 0.014, 'sine', this.echo, 0.004);
      this.tone(t, f, 0.6, 0.03, 'sine', this.echo, 0.004);
    } else { this.keys(t, f, dur + 0.3, 0.09); this.tone(t, f, dur, 0.03, 'sine', this.echo); }
  }

  // grilos à noite, passarinhos de dia no campo, sino de vento ocasional
  nature() {
    const c = this.ctx;
    if (c.state !== 'running' || this.rainAmount > 0.3) return;
    const t = c.currentTime, rural = this.district === 'campo' || this.district === 'bosque';
    if (this.night > 0.6 && Math.random() < (rural ? 0.8 : 0.3)) for (let i = 0; i < 6; i++) this.tone(t + i * 0.055, 4300, 0.035, 0.018, 'sine', this.bus.ambient, 0.005, false);
    else if (this.night < 0.2 && Math.random() < (rural ? 0.3 : 0.08)) for (let i = 0; i < 3; i++) this.tone(t + i * 0.14, 2400 + Math.random() * 900, 0.09, 0.03, 'sine', this.bus.ambient, 0.01, false);
    if (Math.random() < 0.025) for (let i = 0; i < 4; i++) this.tone(t + i * 0.23, [2093, 2349, 2794, 3136][Math.floor(Math.random() * 4)], 1.8, 0.014, 'sine', this.bus.ambient, 0.005, false);
  }

  setRain(v) {
    this.rainAmount = v;
    if (!this.ctx) return;
    this.rainGain.gain.setTargetAtTime(v * 0.2, this.ctx.currentTime, 0.5);
    this.rainLow.gain.setTargetAtTime(v * 0.35, this.ctx.currentTime, 0.5);
  }

  footstep(power) {
    if (!this.ctx) return;
    const soft = this.district === 'campo' || this.district === 'bosque';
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
