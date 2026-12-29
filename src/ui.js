// Menus: lista limpa à esquerda sobre o mundo vivo, navegável por toque, controle e teclado.
import { PADS, defaultLayout, LAYOUT_VERSION } from './input.js';
import { CHANNELS } from './audio.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SWATCHES = [null, '#ffb4a8', '#e8a35a', '#f2a7bd', '#8fd3c8', '#9db8ff', '#b7a0e8', '#1d1b22'];
const pct = (v) => `${v}%`;
export const DEFAULTS = () => ({
  view: 3, res: 75, frustum: true, occlusion: true, lod: true, impostor: true, bake: true, quant: true, aa: 1, shadows: true, blur: true, pbr: true, reflect: true, bloom: true, rays: true, grading: true, fps: 60, showFps: false, fov: 75,
  sens: 5, invertY: false, vibration: true, layout: defaultLayout(), layoutVersion: LAYOUT_VERSION,
  time: 'ciclo', rain: 'auto',
  volumes: { master: 80, rain: 70, steps: 70, ambient: 60, ui: 60 },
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
    if (name !== 'main') this.root.append(this.prompts([['B', 'Esc', 'Voltar', () => this.back()]]));
    else if (this.app.input.device !== 'touch') this.root.append(this.prompts([['A', 'Enter', 'Selecionar', () => this.nav('ok')]]));
    this.focus = Math.min(this.focus, this.items.length - 1);
    this.paint();
  }

  title(head, text, sub) { head.append(el('h2', '', text), el('p', 'sub', sub)); }

  main(head) {
    const logo = el('img', 'logo'); logo.src = 'img/wordmark.webp'; logo.alt = 'El GTA VII';
    head.append(logo);
    const { worlds, last } = this.app.data;
    const w = worlds.find((x) => x.id === last);
    if (w) this.button('Continuar', () => this.app.play(w), w.name);
    this.button('Novo mundo', () => this.push('newWorld'));
    if (worlds.length) this.button('Meus mundos', () => this.push('worlds'));
    this.button('Configurações', () => this.push('settings'));
  }

  newWorld(head) {
    this.title(head, 'Novo mundo', 'uma cidade nova a cada seed');
    const field = (label, placeholder) => {
      const n = el('label', 'row'), input = el('input');
      Object.assign(input, { type: 'text', placeholder, maxLength: 32, autocomplete: 'off' });
      n.append(el('span', 'label', label), input);
      this.add(n, () => input.focus());
      input.onkeydown = (e) => { if (e.key === 'Enter') input.blur(); };
      return input;
    };
    const nm = field('Nome', `Mundo ${this.app.data.worlds.length + 1}`);
    const seed = field('Seed', 'vazio = aleatória');
    this.button('Sortear seed', () => (seed.value = String(Math.floor(Math.random() * 1e9))));
    this.button('Criar e entrar', () => this.app.create(nm.value.trim(), seed.value.trim()));
  }

  worlds(head) {
    this.title(head, 'Meus mundos', 'suas cidades salvas');
    const list = [...this.app.data.worlds].sort((a, b) => b.played - a.played);
    for (const w of list) this.button(w.name, () => this.push('world', w.id), `seed ${w.seed}`);
    if (!list.length) this.list.append(el('p', 'empty', 'Nenhum mundo salvo.'));
  }

  world(head, id) {
    const w = this.app.data.worlds.find((x) => x.id === id);
    this.title(head, w.name, `seed ${w.seed}`);
    this.button('Entrar', () => this.app.play(w));
    this.button('Apagar', () => this.push('confirm', id));
  }

  confirm(head, id) {
    this.title(head, 'Apagar este mundo?', 'não dá para desfazer');
    this.button('Cancelar', () => this.back());
    this.button('Apagar para sempre', () => { this.app.remove(id); this.stack.splice(-2); this.render(true); });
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
    const info = (label, text) => { const n = el('div', 'row info'); const l = el('span', 'label', label); l.append(el('small', '', text)); n.append(l, el('span', 'fixed', 'sempre ligado')); this.list.append(n); };
    if (tabs[this.tab] === 'Tela') {
      help(this.slider('Resolução', 50, 100, 5, ...set('res'), pct), 'menor = mais FPS, imagem mais suave');
      help(this.choice('Travar FPS', [[30, '30'], [40, '40'], [45, '45'], [60, '60'], [0, 'Destravado']], ...set('fps')), 'fixa o ritmo e esquenta menos');
      this.toggle('Mostrar FPS', 'showFps');
      this.slider('Distância de visão', 2, 6, 1, ...set('view'), (v) => `${v * 48} m`);
      this.slider('Campo de visão', 55, 100, 5, ...set('fov'), (v) => `${v}°`);
    } else if (tabs[this.tab] === 'Gráficos') {
      on('Reflexos', 'reflect', 'poças, mar e asfalto molhado');
      on('Sombras', 'shadows', 'sombras suaves do sol');
      on('Brilho das luzes', 'bloom', 'bloom em neon e janelas');
      on('Cor de cinema', 'grading', 'color grading');
      this.button(this.more ? 'Ocultar opções avançadas' : 'Opções avançadas', () => { this.more = !this.more; this.render(false); });
      if (this.more) {
        on('Texturas PBR', 'pbr', 'relevo e brilho nos materiais');
        on('Raios de sol', 'rays', 'luz volumétrica');
        on('Borrão de movimento', 'blur', 'motion blur ao girar a câmera');
        help(this.choice('Serrilhado', [[0, 'Não'], [1, 'Leve'], [2, '2x'], [4, '4x']], ...set('aa')), 'suaviza as bordas (antialiasing)');
      }
    } else if (tabs[this.tab] === 'Desempenho') {
      on('Frustum culling', 'frustum', 'não desenha o que está fora da tela');
      on('Occlusion culling', 'occlusion', 'não desenha o que está atrás de prédios');
      on('Level of detail', 'lod', 'simplifica o que está longe');
      on('Billboard impostors', 'impostor', 'árvores distantes viram imagens');
      on('Light baking', 'bake', 'luz dos postes e sombreado já calculados');
      on('Mesh quantization', 'quant', 'modelos ocupam menos memória');
      info('Draw call batching', 'peças iguais desenhadas juntas');
      info('Object pooling', 'as mesmas vagas são reaproveitadas');
      info('Trim sheets', 'uma textura para todas as fachadas');
      info('Procedural generation', 'a cidade nasce da seed');
      info('Tree shaking', 'código sem uso sai na compilação');
    } else if (tabs[this.tab] === 'Controles') {
      this.slider('Sensibilidade da câmera', 1, 10, 1, ...set('sens'));
      this.toggle('Inverter eixo Y', 'invertY');
      this.toggle('Vibração ao tocar', 'vibration');
      this.button('Editar botões na tela', () => { this.sel = 'ls'; this.push('editor'); });
      this.button('Restaurar padrão', () => {
        const d = DEFAULTS(); for (const k of ['sens', 'invertY', 'vibration', 'layout']) s[k] = d[k];
        this.app.applySettings(); this.render(false);
      });
    } else if (tabs[this.tab] === 'Ambiente') {
      this.choice('Horário', [['ciclo', 'Ciclo (dia de 3 h)'], ['real', 'Horário real'], ['manha', 'Manhã'], ['tarde', 'Tarde'], ['poente', 'Entardecer'], ['noite', 'Noite']], ...set('time'));
      this.choice('Chuva', [['auto', 'Automática'], ['off', 'Desligada'], ['garoa', 'Garoa'], ['forte', 'Forte']], ...set('rain'));
    } else {
      for (const [k, label] of Object.entries(CHANNELS)) this.slider(label, 0, 100, 5, () => s.volumes[k], (v) => (s.volumes[k] = v), pct);
    }
  }

  pause(head) {
    const w = this.app.current;
    this.title(head, 'Pausa', `${w.name} · seed ${w.seed}`);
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
