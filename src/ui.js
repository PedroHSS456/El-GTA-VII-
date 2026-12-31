// Menus: lista limpa à esquerda sobre o mundo vivo, navegável por toque, controle e teclado.
import { PADS, defaultLayout, LAYOUT_VERSION } from './input.js';
import { CHANNELS } from './audio.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SWATCHES = [null, '#ffb4a8', '#e8a35a', '#f2a7bd', '#8fd3c8', '#9db8ff', '#b7a0e8', '#1d1b22'];
const pct = (v) => `${v}%`;
export const DEFAULTS = () => ({
  view: 3, res: 75, optimization: 'medium', optimizerEnabled: true, temporal: false, frustum: true, occlusion: true, lod: 2, impostor: 2, bake: true, quant: true, aa: 1, shadows: 2, blur: 2, pbr: 2, reflect: 2, bloom: 2, rays: 2, grading: 2, fps: 60, showFps: false, fov: 75,
  sens: 5, invertY: false, vibration: true, thirdPerson: false, layout: defaultLayout(), layoutVersion: LAYOUT_VERSION,
  time: 'ciclo', rain: 'auto',
  volumes: { master: 80, music: 70, rain: 70, steps: 70, ambient: 60, ui: 60 },
});

export class UI {
  constructor(app) {
    this.app = app; this.root = document.getElementById('ui'); this.open = false;
    this.stack = []; this.items = []; this.focus = 0; this.tab = 0;
  }

  show(name, arg) { this.stack = [[name, arg]]; this.render(true); }
  push(name, arg) { this.stack.push([name, arg]); this.render(true); }
  back() {
    if (this.stack.length > 1) { this.stack.pop(); this.app.save(); this.render(true); }
    else if (this.stack[0]?.[0] === 'pause') this.app.resume();
  }
  close() { this.stack = []; this.open = false; this.root.className = 'hidden'; this.root.innerHTML = ''; }

  nav(dir) {
    if (!this.open) return;
    const name = this.stack.at(-1)[0];
    if (name === 'editor') return this.editorNav(dir);
    if (dir === 'back') { this.app.audio.blip('move'); return this.back(); }
    if (dir === 'start') return this.stack[0][0] === 'pause' && this.app.resume();
    const item = this.items[this.focus];
    if (dir === 'up' || dir === 'down') {
      this.focus = (this.focus + (dir === 'up' ? -1 : 1) + this.items.length) % this.items.length;
      this.app.audio.blip('move'); this.paint();
    } else if (dir === 'left' || dir === 'right') item?.step?.(dir === 'left' ? -1 : 1);
    else if (dir === 'ok') item?.ok?.();
  }

  paint() {
    this.items.forEach((it, i) => it.node.classList.toggle('focus', i === this.focus));
    this.items[this.focus]?.node.scrollIntoView({ block: 'nearest' });
  }

  add(node, ok, step) {
    const i = this.items.length, item = { node, ok, step };
    node.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { this.focus = i; this.paint(); } });
    node.addEventListener('pointerdown', () => { this.focus = i; this.paint(); });
    this.items.push(item); this.list.appendChild(node);
    return item;
  }

  button(label, fn, sub) {
    const n = el('button', 'item'); n.append(el('span', 'label', label));
    if (sub) n.append(el('small', '', sub));
    const ok = () => { this.app.audio.start(); this.app.audio.blip('ok'); fn(); };
    n.onclick = ok;
    return this.add(n, ok);
  }

  // linha "rótulo  ‹ valor ›"
  choice(label, options, get, set) {
    const n = el('div', 'row'), value = el('span', 'value');
    const left = el('button', 'arrow', '‹'), right = el('button', 'arrow', '›'), box = el('span', 'picker');
    box.append(left, value, right); n.append(el('span', 'label', label), box);
    const draw = () => (value.textContent = options.find((o) => o[0] === get())?.[1] ?? '—');
    const step = (d) => {
      const i = options.findIndex((o) => o[0] === get());
      set(options[(i + d + options.length) % options.length][0]); draw(); this.app.audio.blip('move'); this.app.applySettings();
    };
    left.onclick = () => step(-1); right.onclick = () => step(1); draw();
    return this.add(n, () => step(1), step);
  }

  toggle(label, key) { return this.choice(label, [[false, 'Não'], [true, 'Sim']], () => this.app.settings[key], (v) => (this.app.settings[key] = v)); }

  level(label, key) { return this.choice(label, [[0, 'Não'], [1, 'Baixo'], [2, 'Médio'], [3, 'Alto']], () => this.app.settings[key], (v) => (this.app.settings[key] = v)); }

  slider(label, min, max, inc, get, set, fmt = String) {
    const n = el('div', 'row'), input = el('input'), value = el('span', 'num'), box = el('span', 'picker');
    Object.assign(input, { type: 'range', min, max, step: inc, value: get() });
    box.append(input, value); n.append(el('span', 'label', label), box);
    const update = (v) => { set(v); input.value = v; value.textContent = fmt(v); this.app.applySettings(); };
    value.textContent = fmt(get());
    input.oninput = () => update(Number(input.value));
    return this.add(n, null, (d) => { update(Math.max(min, Math.min(max, get() + d * inc))); this.app.audio.blip('move'); });
  }

  prompts(list) {
    const box = el('div', 'prompts'), dev = this.app.input.device;
    for (const [pad, key, text, fn] of list) {
      const b = el('button', 'prompt');
      if (dev !== 'touch') b.append(el('i', '', dev === 'pad' ? pad : key));
      b.append(el('span', '', text)); b.onclick = fn; box.append(b);
    }
    return box;
  }

  render(reset) {
    const [name, arg] = this.stack.at(-1);
    this.open = true; this.items = []; if (reset) this.focus = 0;
    this.root.innerHTML = ''; this.root.className = `screen-${name}`;
    if (name === 'editor') return this.editor();
    const panel = el('div', 'panel'), head = el('header'); this.list = el('div', 'list');
    panel.append(head, this.list); this.root.append(panel);
    this[name](head, arg);
    if (name === 'dialog') { /* a própria lista tem o botão de sair */ } else if (name !== 'main') this.root.append(this.prompts([['B', 'Esc', 'Voltar', () => this.back()]]));
    else if (this.app.input.device !== 'touch') this.root.append(this.prompts([['A', 'Enter', 'Selecionar', () => this.nav('ok')]]));
    this.focus = Math.min(this.focus, this.items.length - 1);
    this.paint();
    this.app.refreshHud?.();
  }

  title(head, text, sub) { head.append(el('h2', '', text), el('p', 'sub', sub)); }

  main(head) {
    const logo = el('img', 'logo'); logo.src = 'img/wordmark.webp'; logo.alt = 'El GTA VII';
    head.append(logo);
    const save = this.app.data.save;
    if (save) this.button('Continuar', () => this.app.play(), `$${save.money}`);
    this.button('Novo jogo', () => (save ? this.push('confirm') : this.app.newGame()));
    this.button('Configurações', () => this.push('settings'));
  }

  confirm(head) {
    this.title(head, 'Começar de novo?', 'o progresso atual será apagado');
    this.button('Cancelar', () => this.back());
    this.button('Apagar e começar', () => this.app.newGame());
  }

  // lojas, trabalhos e escolhas dentro do jogo
  dialog(head, d) {
    this.title(head, d.title, d.sub);
    for (const [text, fn] of d.options) this.button(text, fn);
  }

  settings(head) {
    this.title(head, 'Configurações', 'ajuste do seu jeito');
    const s = this.app.settings;
    const tabs = ['Tela', 'Gráficos', 'Desempenho', 'Controles', 'Ambiente', 'Som'];
    const bar = el('nav', 'tabs');
    tabs.forEach((t, i) => {
      const b = el('button', i === this.tab ? 'on' : '', t);
      b.onclick = () => { this.tab = i; this.render(true); }; bar.append(b);
    });
    head.append(bar);
    this.choice('Seção', tabs.map((t, i) => [i, t]), () => this.tab, (v) => { this.tab = v; queueMicrotask(() => this.render(false)); }).node.classList.add('tabrow');
    const set = (k) => [() => s[k], (v) => (s[k] = v)];
    const help = (item, text) => item.node.querySelector('.label').append(el('small', '', text));
    const on = (label, key, text) => help(this.toggle(label, key), text);
    const lv = (label, key, text) => help(this.level(label, key), text);
    const info = (label, text) => { const n = el('div', 'row info'); const l = el('span', 'label', label); l.append(el('small', '', text)); n.append(l, el('span', 'fixed', 'sempre ligado')); this.list.append(n); };
    if (tabs[this.tab] === 'Tela') {
      help(this.slider('Resolução', 50, 100, 5, ...set('res'), pct), 'menor = mais FPS, imagem mais suave');
      help(this.choice('Travar FPS', [[30, '30'], [40, '40'], [45, '45'], [60, '60'], [0, 'Destravado']], ...set('fps')), 'fixa o ritmo e esquenta menos');
      this.toggle('Mostrar FPS', 'showFps');
      this.slider('Distância de visão', 2, 6, 1, ...set('view'), (v) => `${v * 48} m`);
      this.slider('Campo de visão', 55, 100, 5, ...set('fov'), (v) => `${v}°`);
    } else if (tabs[this.tab] === 'Gráficos') {
      lv('Reflexos', 'reflect', 'poças, mar e asfalto molhado');
      lv('Sombras', 'shadows', 'sombras suaves do sol');
      lv('Brilho das luzes', 'bloom', 'bloom em neon e janelas');
      lv('Cor de cinema', 'grading', 'color grading');
      this.choice('Oclusão ambiente (SSAO)', [['off', 'Desligado'], ['low', 'Baixo'], ['medium', 'Médio'], ['high', 'Alto']], () => s.ssao || 'off', (v) => { s.ssao = v; this.app.applySettings(); });
      help(this.slider('Intensidade SSAO', 0, 2.5, 0.1, () => s.ssaoIntensity ?? 1, (v) => { s.ssaoIntensity = v; this.app.post.setSSAOIntensity(v); }), 'escurece cantos e contatos entre objetos' );
      help(this.slider('Raio SSAO', 1, 8, 0.5, () => s.ssaoRadius ?? 3, (v) => { s.ssaoRadius = v; this.app.post.setSSAORadius(v); }), 'alcance da oclusão em pixels');
      this.button(this.more ? 'Ocultar opções avançadas' : 'Opções avançadas', () => { this.more = !this.more; this.render(false); });
      if (this.more) {
        lv('Texturas PBR', 'pbr', 'relevo e brilho nos materiais');
        lv('Raios de sol', 'rays', 'luz volumétrica');
        lv('Borrão de movimento', 'blur', 'motion blur ao girar a câmera');
        help(this.choice('Serrilhado', [[0, 'Não'], [1, 'Leve'], [2, '2x'], [4, '4x']], ...set('aa')), 'suaviza as bordas (antialiasing)');
      }
    } else if (tabs[this.tab] === 'Desempenho') {
      const master = this.choice('Otimizações', [[true, 'Ligadas'], [false, 'Desligadas']],
        () => this.app.optimizer.isEnabled(),
        (v) => { this.app.optimizer.setEnabled(v); queueMicrotask(() => this.render(false)); });
      help(master, 'desliga ou restaura o sistema de otimização');
      const item = this.choice('Nível de otimização', [['off', 'Máximo (sem otimização)'], ['low', 'Baixo'], ['medium', 'Médio'], ['high', 'Alto'], ['auto', 'Automático']],
        () => this.app.optimizer.getLevel(),
        (v) => { this.app.optimizer.apply(v); queueMicrotask(() => this.render(false)); });
      item.node.hidden = !this.app.optimizer.isEnabled();
      help(item, 'Automático liga e desliga os efeitos sozinho conforme o FPS');
      const culling = this.choice('Frustum culling', [[true, 'Ligado'], [false, 'Desligado']],
        () => !!s.frustum,
        (v) => this.app.optimizer.setFrustumCulling(v));
      culling.node.hidden = !this.app.optimizer.isEnabled();
      help(culling, 'oculta objetos fora da visão da câmera; desligue para depuração');
      const note = el('div', 'row info'), label = el('span', 'label', 'Ajuste dinâmico');
      label.append(el('small', '', 'A resolução interna se ajusta gradualmente conforme o desempenho.'));
      note.append(label, el('span', 'fixed', this.app.optimizer.isEnabled() && this.app.optimizer.getLevel() !== 'off' ? 'Automático' : 'Desligado')); this.list.append(note);
    } else if (tabs[this.tab] === 'Controles') {
      this.slider('Sensibilidade da câmera', 1, 10, 1, ...set('sens'));
      this.toggle('Inverter eixo Y', 'invertY');
      this.toggle('Câmera em terceira pessoa', 'thirdPerson');
      this.toggle('Vibração ao tocar', 'vibration');
      this.button('Editar botões na tela', () => { this.sel = 'ls'; this.push('editor'); });
      this.button('Restaurar padrão', () => {
        const d = DEFAULTS(); for (const k of ['sens', 'invertY', 'vibration', 'thirdPerson', 'layout']) s[k] = d[k];
        this.app.applySettings(); this.render(false);
      });
    } else if (tabs[this.tab] === 'Ambiente') {
      this.choice('Horário', [['ciclo', 'Ciclo (dia de 1h30)'], ['real', 'Horário real'], ['manha', 'Manhã'], ['tarde', 'Tarde'], ['poente', 'Entardecer'], ['noite', 'Noite']], ...set('time'));
      this.choice('Chuva', [['auto', 'Automática'], ['off', 'Desligada'], ['garoa', 'Garoa'], ['forte', 'Forte']], ...set('rain'));
    } else {
      for (const [k, label] of Object.entries(CHANNELS)) this.slider(label, 0, 100, 5, () => s.volumes[k], (v) => (s.volumes[k] = v), pct);
    }
  }

  pause(head) {
    const g = this.app.game;
    this.title(head, 'Pausa', g.save.done ? 'cidade livre' : `${g.mission.act} · ${g.mission.name}`);
    this.button('Continuar', () => this.app.resume());
    this.button('Configurações', () => this.push('settings'));
    this.button('Menu principal', () => this.app.quit());
  }

  // ---------- editor dos botões na tela ----------
  editor() {
    const s = this.app.settings, stage = el('div', 'stage'), card = el('div', 'editcard');
    this.root.append(stage, card);
    this.app.input.buildTouch(stage);
    const p = PADS.find((x) => x.id === this.sel), l = s.layout[this.sel];
    const mark = () => [...stage.children].forEach((c) => c.classList.toggle('sel', c.dataset.id === this.sel));
    const redraw = () => { this.app.input.applyLayout(stage); mark(); this.app.save(); };
    mark();
    card.append(el('b', '', p.name || (p.icon ? 'Menu · Pausa' : `${p.label} · ${p.hint}`)), el('small', '', 'Arraste os botões para mudar de lugar'));
    const range = (label, min, max, get, set) => {
      const r = el('label'), i = el('input');
      Object.assign(i, { type: 'range', min, max, value: get() });
      i.oninput = () => { set(Number(i.value)); redraw(); };
      r.append(el('span', '', label), i); card.append(r);
    };
    range('Tamanho', 6, 46, () => l.s, (v) => (l.s = v));
    range('Opacidade', 10, 100, () => l.a ?? 90, (v) => (l.a = v));
    const colors = el('div', 'colors');
    for (const c of SWATCHES) {
      const b = el('button', (l.c || null) === c ? 'on' : '');
      b.style.background = c || '#ffffff'; b.title = c || 'padrão';
      b.onclick = () => { l.c = c; redraw(); this.render(false); }; colors.append(b);
    }
    const actions = el('div', 'actions');
    const action = (text, fn) => { const b = el('button', '', text); b.onclick = fn; actions.append(b); };
    action('Aplicar a todos', () => { for (const q of Object.values(s.layout)) { q.a = l.a; q.c = l.c; } redraw(); });
    action('Padrão', () => { s.layout = defaultLayout(); this.render(false); });
    action('Pronto', () => this.back());
    card.append(colors, actions);

    let drag = null;
    stage.onpointerdown = (e) => {
      const node = e.target.closest('.pad'); if (!node) return;
      const changed = this.sel !== node.dataset.id; this.sel = node.dataset.id;
      if (changed) { this.render(false); return; }
      drag = node; node.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = (e) => {
      if (!drag) return;
      const t = s.layout[this.sel];
      t.x = Math.max(0.03, Math.min(0.97, e.clientX / innerWidth)); t.y = Math.max(0.05, Math.min(0.95, e.clientY / innerHeight));
      card.classList.add('faded'); redraw();
    };
    stage.onpointerup = () => { drag = null; card.classList.remove('faded'); };
  }

  // com controle/teclado: direcional move, A troca de botão, B sai
  editorNav(dir) {
    const l = this.app.settings.layout[this.sel];
    const d = { left: [-0.02, 0], right: [0.02, 0], up: [0, -0.03], down: [0, 0.03] }[dir];
    if (dir === 'back') return this.back();
    if (dir === 'ok') this.sel = PADS[(PADS.findIndex((p) => p.id === this.sel) + 1) % PADS.length].id;
    if (d) { l.x = Math.max(0.03, Math.min(0.97, l.x + d[0])); l.y = Math.max(0.05, Math.min(0.95, l.y + d[1])); }
    this.render(false);
  }
}
