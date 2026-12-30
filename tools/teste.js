// Teste rápido: abre o jogo, joga as 12 missões e tira prints em /tmp. Deve terminar com ERROS [].
// Uso: npm run build && node tools/teste.js   (CHROME=/caminho/do/chromium se precisar)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 800, height: 360 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message+' '+(e.stack||'').split('\n')[1])); p.on('console', m => m.type()==='error' && errs.push(m.text().slice(0,900)));
  const shot = (n) => p.screenshot({ path: `/tmp/${n}.png` }), wait = (t) => p.waitForTimeout(t), ev = (f, a) => p.evaluate(f, a);
  await p.goto('file://' + require('path').resolve(__dirname, '../www/index.html')); await wait(18000);
  await p.mouse.click(5, 5);
  await ev(() => { app.input.device='touch'; app.newGame(); }); await wait(5000); await shot('a');
  await ev(() => app.game.advance()); await wait(2500); await shot('b');
  await ev(() => app.game.endCut()); await wait(5000); await shot('c');
  console.log('step', await ev(() => [app.game.step, app.game.active, app.game.peds.length, app.game.traffic.length]));
  // todas as missões, forçando cada passo
  const log = await ev(async () => { const g = app.game, out = []; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    g.endCut(); g.active = false; g.save.mission = 0;
    for (let m = 0; !g.save.done && m < 40; m++) { g.startMission(); let guard = 0;
      while (g.active && guard++ < 40) { if (g.cut) { while (g.cut) { g.cut.wait = 1; g.advance(); } continue; } if (app.ui.open) { g.ending(0); continue; } g.next(); }
      out.push([m, g.save.mission, g.save.money]); g.clearPolice(); g.stars = 0; }
    g.save.mission = 1; g.save.done = false; return out; });
  console.log(JSON.stringify(log.at(-1)), log.length);
  // dirigir até a oficina
  await ev(() => { const g = app.game, pl = g.places.oficina; app.world.update(pl.x, pl.z, true); g.enterCar(g.spawnCar('sport', '#ff4d6d', pl.x-7, pl.z-30, 0)); g.wanted(2); });
  await p.keyboard.down('KeyW'); await wait(3500); await shot('d'); await p.keyboard.up('KeyW');
  console.log('car', await ev(() => [Math.round(app.game.car?.z), app.game.police.length, app.game.stars]));
  await ev(() => { const g = app.game; g.stars = 0; g.leaveCar(); app.input.device='touch'; app.refreshHud(); g.visit(g.places.mercado1); }); await wait(2500); await shot('e');
  for (const [n, x, z] of [['f', 4*48+5, 5*48+10], ['h', 0, 0]]) { await ev(([x,z]) => { app.ui.close(); app.playing = true; if (!x) { const w = app.world; for (let i=1;i<12;i++) for (let j=-5;j<5;j++) if (w.district(i,j)==='latino') { x=i*48+5; z=j*48+8; i=99; break; } } app.world.update(x, z, true); Object.assign(app.player, {x, z, y:0.2, yaw:-2.3, pitch:0.12}); app.hour = 15; app.settings.time='tarde'; app.world.dirty = true; }, [x,z]); await wait(4500); await shot(n); }
  await p.mouse.click(400,100); await ev(async () => { app.ui.close(); app.playing=true; for (const m of ['epic','sad','calm','tense']) { app.audio.start(); app.audio.setScore(m); app.game.glory = m==='epic'?9:0; await new Promise(r=>setTimeout(r,m==='epic'?5000:1500)); } app.game.endCut(); app.game.playCut(app.game.places.diner, [['C','Teste de legenda na cena.']], 'epic'); }); await wait(4000); await shot('j'); console.log('audio', await ev(()=>app.audio.ctx?.state));
  console.log('ERROS', errs.slice(0,5)); await b.close();
})();
