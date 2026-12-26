// Três formas de jogar, detectadas pelo último uso: toque, controle ou teclado/mouse.
const native = window.Android;
const $canvas = () => document.getElementById('view');
const DEAD = 0.18;
const stick = (x, y) => { const m = Math.hypot(x, y); if (m < DEAD) return [0, 0]; const k = Math.min(1, (m - DEAD) / (1 - DEAD)) / m; return [x * k, y * k]; };

export const PADS = [
  { id: 'ls', label: 'L', stick: true }, { id: 'rs', label: 'R', stick: true },
  { id: 'a', label: 'A', hint: 'Pular', color: '#7ccf6b' }, { id: 'b', label: 'B', hint: 'Agachar', color: '#e8645a' },
  { id: 'x', label: 'X', hint: 'Correr', color: '#5ea8e8' }, { id: 'y', label: 'Y', hint: 'Nivelar câmera', color: '#eac14f' },
  { id: 'start', label: '☰', hint: 'Pausa' },
];
// posição do centro em fração da tela, tamanho em vmin
export const defaultLayout = () => ({
  ls: { x: 0.14, y: 0.72, s: 30 }, rs: { x: 0.69, y: 0.76, s: 24 },
  a: { x: 0.89, y: 0.8, s: 13 }, b: { x: 0.95, y: 0.66, s: 13 }, x: { x: 0.83, y: 0.66, s: 13 }, y: { x: 0.89, y: 0.52, s: 13 },
  start: { x: 0.955, y: 0.09, s: 9 },
});

export class Input {
  constructor(app) {
    this.app = app; this.device = 'ontouchstart' in window ? 'touch' : 'kbm';
    this.keys = new Set(); this.moveX = 0; this.moveY = 0; this.lookX = 0; this.lookY = 0;
    this.run = false; this.crouch = false; this.jumpPressed = false; this.levelPressed = false;
    this.touch = { move: [0, 0], look: [0, 0], held: new Set() };
    this.pad = { axes: [0, 0, 0, 0], buttons: 0 }; this.prevPad = 0; this.repeat = 0;
    this.nativePadCount = 0;

    addEventListener('keydown', (e) => this.onKey(e));
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());
    addEventListener('pointerdown', (e) => this.use(e.pointerType === 'mouse' ? 'kbm' : 'touch'), true);
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) { this.lookX += e.movementX * 0.0022; this.lookY += e.movementY * 0.0022; this.use('kbm'); }
    });
    addEventListener('contextmenu', (e) => e.preventDefault());
    window.nativeMouse = (dx, dy) => { this.lookX += dx * 0.0022; this.lookY += dy * 0.0022; this.use('kbm'); };
    // controle via Android (ver MainActivity)
    window.nativePad = (axes, buttons) => { this.pad = { axes, buttons }; if (buttons || axes.some((v) => Math.abs(v) > 0.4)) this.use('pad'); };
    window.nativePadCount = (n) => { const had = this.nativePadCount; this.nativePadCount = n; if (n > had) this.use('pad'); else if (!n) { this.pad = { axes: [0, 0, 0, 0], buttons: 0 }; this.use(native ? 'touch' : 'kbm'); } };
    addEventListener('gamepadconnected', () => !native && this.use('pad'));
    addEventListener('gamepaddisconnected', () => !native && this.use('ontouchstart' in window ? 'touch' : 'kbm'));
  }

  lock(on) {
    if (native) native.capture(on);
    else if (on) $canvas().requestPointerLock?.()?.catch?.(() => {});
    else document.exitPointerLock?.();
  }

  use(device) {
    if (this.device === device) return;
    this.device = device; this.release();
    this.app.onDevice(device);
  }

  release() {
    this.keys.clear(); this.touch.move = [0, 0]; this.touch.look = [0, 0]; this.touch.held.clear(); this.crouch = false;
    document.querySelectorAll('.pad.on').forEach((el) => el.classList.remove('on'));
    document.querySelectorAll('.knob').forEach((el) => (el.style.transform = ''));
  }

  vibrate(ms = 12) {
    if (!this.app.settings.vibration || this.device !== 'touch') return;
    if (native) native.vibrate(ms); else navigator.vibrate?.(ms);
  }

  onKey(e) {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') { if (e.code === 'Escape') e.target.blur(); return; }
    this.use('kbm');
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (this.app.ui.open) {
      const nav = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' }[e.code];
      if (nav) this.app.ui.nav(nav);
      return;
    }
    this.keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space') this.jumpPressed = true;
    if (e.code === 'KeyC') this.crouch = !this.crouch;
    if (e.code === 'KeyV') this.levelPressed = true;
    if (e.code === 'Escape' || e.code === 'KeyP') this.app.pause();
  }

  press(id) {
    this.vibrate();
    if (id === 'a') this.jumpPressed = true;
    if (id === 'b') this.crouch = !this.crouch;
    if (id === 'y') this.levelPressed = true;
    if (id === 'start') this.app.pause();
  }

  // cria os botões na tela; devolve o elemento para a camada de HUD
  buildTouch(layer) {
    layer.innerHTML = '';
    for (const p of PADS) {
      const el = document.createElement('div');
      el.className = `pad ${p.stick ? 'stick' : 'btn'}`; el.dataset.id = p.id;
      el.innerHTML = p.stick ? `<div class="knob">${p.label}</div>` : `<span>${p.label}</span>`;
      layer.appendChild(el);
    }
    this.applyLayout(layer);
  }

  applyLayout(layer) {
    const { layout } = this.app.settings, unit = Math.min(innerWidth, innerHeight) / 100;
    for (const el of layer.children) {
      const p = PADS.find((q) => q.id === el.dataset.id), l = layout[p.id], size = l.s * unit;
      el.style.cssText = `width:${size}px;height:${size}px;left:${l.x * innerWidth - size / 2}px;top:${l.y * innerHeight - size / 2}px;opacity:${(l.a ?? 70) / 100};--c:${l.c || p.color || '#f3efe6'};font-size:${size * (p.stick ? 0.14 : 0.42)}px`;
    }
  }

  bindTouch(layer, lookArea) {
    const fingers = new Map();
    const moveStick = (f, e) => {
      const r = f.el.getBoundingClientRect(), half = r.width / 2;
      let x = (e.clientX - r.left - half) / half, y = (e.clientY - r.top - half) / half;
      const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
      f.el.firstChild.style.transform = `translate(${x * half * 0.55}px,${y * half * 0.55}px)`;
      this.touch[f.id === 'ls' ? 'move' : 'look'] = stick(x, y);
    };
    layer.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.pad'); if (!el) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on');
      const f = { el, id: el.dataset.id }; fingers.set(e.pointerId, f);
      if (f.id === 'ls' || f.id === 'rs') moveStick(f, e); else { this.touch.held.add(f.id); this.press(f.id); }
    });
    layer.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (f && (f.id === 'ls' || f.id === 'rs')) moveStick(f, e); });
    const end = (e) => {
      const f = fingers.get(e.pointerId); if (!f) return;
      fingers.delete(e.pointerId); f.el.classList.remove('on'); this.touch.held.delete(f.id);
      if (f.id === 'ls' || f.id === 'rs') { this.touch[f.id === 'ls' ? 'move' : 'look'] = [0, 0]; f.el.firstChild.style.transform = ''; }
    };
    layer.addEventListener('pointerup', end); layer.addEventListener('pointercancel', end);
    // arrastar em qualquer área livre também olha em volta
    const drags = new Map();
    lookArea.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { if (!this.app.ui.open) this.lock(true); return; }
      drags.set(e.pointerId, [e.clientX, e.clientY]); lookArea.setPointerCapture(e.pointerId);
    });
    lookArea.addEventListener('pointermove', (e) => {
      const last = drags.get(e.pointerId); if (!last) return;
      this.lookX += (e.clientX - last[0]) * 0.006; this.lookY += (e.clientY - last[1]) * 0.006;
      drags.set(e.pointerId, [e.clientX, e.clientY]);
    });
    for (const ev of ['pointerup', 'pointercancel']) lookArea.addEventListener(ev, (e) => drags.delete(e.pointerId));
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !this.app.ui.open && this.device === 'kbm') this.app.pause(); });
  }

  readPad() {
    if (native) return this.pad;
    const g = [...(navigator.getGamepads?.() || [])].find((p) => p && p.connected);
    if (!g) return { axes: [0, 0, 0, 0], buttons: 0 };
    const buttons = g.buttons.reduce((m, b, i) => (b.pressed ? m | (1 << i) : m), 0);
    if (buttons || g.axes.some((v) => Math.abs(v) > 0.4)) this.use('pad');
    return { axes: g.axes, buttons };
  }

  update(dt) {
    const { axes, buttons } = this.readPad();
    const down = buttons & ~this.prevPad; this.prevPad = buttons;
    const has = (i) => (buttons >> i) & 1, hit = (i) => (down >> i) & 1;
    const [lx, ly] = stick(axes[0], axes[1]), [rx, ry] = stick(axes[2], axes[3]);
    const ui = this.app.ui;
    if (ui.open) {
      const dir = has(12) || ly < -0.5 ? 'up' : has(13) || ly > 0.5 ? 'down' : has(14) || lx < -0.5 ? 'left' : has(15) || lx > 0.5 ? 'right' : null;
      this.repeat -= dt;
      if (!dir) this.repeat = 0;
      else if (this.repeat <= 0) { ui.nav(dir); this.repeat = this.lastDir === dir ? 0.13 : 0.35; }
      this.lastDir = dir;
      if (hit(0)) ui.nav('ok');
      if (hit(1)) ui.nav('back');
      if (hit(9)) ui.nav('start');
      this.lookX = this.lookY = 0; this.jumpPressed = false;
      return;
    }
    if (hit(0)) this.jumpPressed = true;
    if (hit(1)) this.crouch = !this.crouch;
    if (hit(3)) this.levelPressed = true;
    if (hit(9)) this.app.pause();

    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    this.moveX = clamp(lx + this.touch.move[0] + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'));
    this.moveY = clamp(-ly - this.touch.move[1] + k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'));
    this.run = !!(has(2) || has(10) || this.touch.held.has('x') || k('ShiftLeft', 'ShiftRight'));
    this.lookX += (rx + this.touch.look[0]) * 2.6 * dt;
    this.lookY += (ry + this.touch.look[1]) * 1.9 * dt;
  }

  consume() { this.lookX = this.lookY = 0; this.jumpPressed = this.levelPressed = false; }
}
