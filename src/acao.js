// Mecânicas da história: roubar um carro certo, perseguir, brigar e descobrir a senha.
// Passos: ['steal', lugar, carro, cor, texto] · ['chase', lugar, carro, cor, batidas, texto]
// ['fight', lugar, quantos, texto] · ['pista', lugar, n, dz, botão, texto] · ['code', lugar, texto]
export const PASSOS = ['steal', 'chase', 'fight', 'pista', 'code'];
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ORDEM = ['primeiro', 'segundo', 'terceiro'];
const CAPANGAS = [['#1d1c22', '#2b2a33', '#d5a07a', '#1d1c22'], ['#44484f', '#1d1c22', '#8d5a3f', '#2a1d18'], ['#5a6b45', '#2f3440', '#c99a78', '#6b4a3a']];

export const ACOES = {
  initStory(save) {
    // save da história antiga recomeça a nova (dinheiro e saúde ficam)
    if (save.story !== 2) Object.assign(save, { story: 2, mission: 0, done: false });
    this.thugs = []; this.runner = null; this.target = null; this.code = [1, 2, 3];
    // 'alvo' = onde o carro perseguido parou (fora da lista: não vira marca nem loja)
    Object.defineProperty(this.places, 'alvo', { value: { ...this.places.porto }, configurable: true });
  },

  lane(at) { return this.avenues.reduce((a, v) => (Math.abs(v - at.x) < Math.abs(a - at.x) ? v : a)); },

  spawnTarget(at, type, color) {
    const av = this.lane(at);
    this.target = this.spawnCar(type, color, av + (Math.sign(at.x - av) || 1) * 2.3, at.z + 3, 0);
    this.cars.push(this.target);
    return this.target;
  },

  actionStart([type, a, b, c]) {
    const at = this.places[a];
    if (type === 'steal') this.spawnTarget(at, b, c);
    else if (type === 'chase') {
      this.clearRunner();
      this.runner = Object.assign(this.spawnCar(b, c, this.lane(at) + 2.3, at.z + 12, 0), { dir: 1, hits: 0, cd: 0, go: false });
    } else if (type === 'fight') {
      this.clearThugs();
      for (let i = 0; i < b; i++) {
        const m = this.spawnPerson(CAPANGAS[i % CAPANGAS.length]), x = at.x - (i % 3) * 0.5, z = at.z + (i % 2 ? 1 : -1) * (3 + i);
        m.rotation.order = 'YXZ'; m.position.set(x, 0.14, z);
        this.thugs.push({ m, x, z, hp: 3, cd: 1, stun: 0, t: i });
      }
    } else if (type === 'pista' && b === 0) {
      const n = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      this.code = [0, 1, 2].map(() => n.splice((Math.random() * n.length) | 0, 1)[0]);
    }
  },

  actionStep(s, me, dt) {
    const [type, a] = s, at = this.places[a];
    if (type === 'steal') {
      if (this.car && this.car === this.target) { this.next(); return { text: '' }; }
      if (!this.cars.includes(this.target)) this.spawnTarget(at, s[2], s[3]);
      return { goal: this.target, text: s[4] };
    }
    if (type === 'chase') {
      const r = this.runner, car = this.car, need = s[4];
      r.cd -= dt;
      if (car) r.go = true; // só foge depois que você pega um carro
      if (r.go) {
        r.z += r.dir * (d2(r, me) > 55 ? 6 : 16) * dt;
        if (r.z > 340) r.dir = -1; else if (r.z < -140) r.dir = 1;
        r.x += (this.lane(r) + r.dir * 2.3 - r.x) * Math.min(1, dt * 3);
        r.h = r.dir > 0 ? 0 : Math.PI;
        r.m.position.set(r.x, 0, r.z); r.m.rotation.y = r.h;
      }
      if (car && d2(car, r) < 3.6) {
        if (r.cd <= 0 && Math.abs(car.v) > 3) { r.hits++; r.cd = 1.2; car.v *= 0.35; this.app.audio.crash(); this.app.input.vibrate(60); this.flash(`Batida ${r.hits}/${need}`); }
        car.x += (car.x - r.x) * 0.12; car.z += (car.z - r.z) * 0.12;
      }
      if (r.hits >= need) {
        Object.assign(this.places.alvo, { x: r.x + 3, z: r.z });
        this.runner = null; this.cars.push(r); this.next();
        return { text: '' };
      }
      return { goal: r, text: car ? `${s[5]} — ${r.hits}/${need}` : `${s[5]} — pegue um carro` };
    }
    if (type === 'fight') {
      let left = 0;
      for (const t of this.thugs) {
        if (t.hp <= 0) continue;
        t.cd -= dt; t.stun -= dt;
        const dx = me.x - t.x, dz = me.z - t.z, far = Math.hypot(dx, dz);
        if (this.car && Math.abs(this.car.v) > 4 && far < 2) { this.knock(t); continue; }
        left++;
        const move = far > 1 && far < 40 && t.stun <= 0;
        if (move) { t.x += (dx / far) * 2.7 * dt; t.z += (dz / far) * 2.7 * dt; t.t += dt * 11; }
        t.m.position.set(t.x, 0.14, t.z); t.m.rotation.y = Math.atan2(dx, dz); t.m.userData.walk(t.t, move ? 1 : 0);
        if (!this.car && far < 1.25 && t.cd <= 0 && t.stun <= 0) {
          t.cd = 1.4; this.app.input.vibrate(50); this.hurt(7);
          if (!this.active) return { text: '' }; // apagou
        }
      }
      if (!left) { this.next(); return { text: '' }; }
      return { goal: at, text: `${s[3]} — faltam ${left}` };
    }
    const noted = this.code.slice(0, type === 'pista' ? s[2] : 3).join(' ');
    const text = `${type === 'pista' ? s[5] : s[2]}${noted ? `  ·  anotado: ${noted}` : ''}`;
    return { goal: type === 'pista' ? { x: at.x, z: at.z + s[3] } : at, text };
  },

  // o botão Y durante esses passos
  actionFind(me) {
    const s = this.active && this.mission.steps[this.step];
    if (!s || this.car) return null;
    const [type, a] = s;
    if (type === 'fight') {
      const t = this.thugs.find((q) => q.hp > 0 && d2(q, me) < 2.3);
      return t ? ['Soco', () => this.punch(t, me)] : null;
    }
    if (type === 'pista' && d2({ x: this.places[a].x, z: this.places[a].z + s[3] }, me) < 2.2) return [s[4], () => { this.app.toast('Anotado', `${ORDEM[s[2]]} número: ${this.code[s[2]]}`); this.next(); }];
    if (type === 'code' && d2(this.places[a], me) < 4) return ['Digitar a senha', () => this.keypad()];
    return null;
  },

  punch(t, me) {
    if (t.hp <= 0) return;
    const far = d2(t, me) || 1;
    t.hp--; t.stun = 0.7; t.x += ((t.x - me.x) / far) * 0.6; t.z += ((t.z - me.z) / far) * 0.6;
    t.m.position.set(t.x, 0.14, t.z);
    this.app.audio.footstep(2); this.app.input.vibrate(40);
    if (t.hp <= 0) this.knock(t);
  },

  knock(t) { t.hp = 0; t.m.rotation.x = -Math.PI / 2; t.m.position.y = 0.3; },

  keypad() {
    const c = this.code, right = c.join(''), options = [right, `${c[1]}${c[0]}${c[2]}`, `${c[0]}${c[2]}${c[1]}`].sort(() => Math.random() - 0.5);
    const pick = (o) => [o.split('').join(' '), () => {
      this.app.resume();
      if (o === right) this.next(); else { this.wanted(1); this.app.toast('Senha errada', 'o alarme disparou'); }
    }];
    this.app.input.lock(false);
    this.app.ui.show('dialog', { title: 'Painel do cofre', sub: 'qual é a senha?', options: [...options.map(pick), ['Voltar', () => this.app.resume()]] });
    this.app.input.release(); this.app.refreshHud();
  },

  clearRunner() { if (this.runner) { this.removeCar(this.runner); this.runner = null; } },
  clearThugs() { for (const t of this.thugs) this.group.remove(t.m); this.thugs = []; },
  actionClear() { this.clearRunner(); this.clearThugs(); },
};
