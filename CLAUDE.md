# El GTA VII — guia para qualquer Claude que trabalhar aqui

Leia este arquivo e o `TAREFAS.md` antes de mexer. Há **mais de um Claude** no mesmo repositório.

## O dono: Pedro
- Responder em **português do Brasil**, direto, sem enrolação.
- **Não desperdiçar tokens** (ele cobra muito isso): ler só o necessário, sem repetir testes à toa.
- Público-alvo é **celular**. Aparelho dele: Moto E7 Plus, Android 10, WebView Chrome 85.
- Ele testa pelo APK. Nada pode ter cara genérica; capricho é prioridade.
- `.exe` só quando ele pedir. Multiplayer só quando ele pedir (ver `IDEIAS.md`).
- Só colocar no menu o que já funciona. Ele pediu para aprovar as opções novas de menu.

## Trabalho em dupla
1. `git pull --rebase` antes de começar e antes de cada push. Nunca `push --force`.
2. Antes de uma tarefa, marque no `TAREFAS.md` "em andamento (quem/quando)" e suba com `[skip ci]`.
3. Commits pequenos, um assunto por commit. Se não terminar, escreva no `TAREFAS.md` onde parou.
4. Arquivo ou commit que você não fez é do outro Claude: não apague nem reescreva sem entender.
5. Ao terminar, atualize o `TAREFAS.md`. Mudou a arquitetura ou uma regra? Atualize este arquivo.

## APK: onde sai
- Todo push na `main` (menos só `.md` ou com `[skip ci]`) faz o GitHub Actions gerar e publicar o APK.
- Link: `https://github.com/PedroHSS456/El-GTA-VII-/releases/download/v0.1.N/ElGTA7.apk`
  (N = número da execução; veja com `gh release view --json tagName,assets`). Mande o link a ele no chat.
- Espere o Actions terminar com sucesso antes de mandar. Não troque `android/debug.keystore`
  (senão o APK novo não instala por cima e ele perde o progresso).

## Código
`npm install && npm run build` gera `www/game.js` (não vai para o git). Three.js + WebView.
- `main.js` laço, ajustes, save · `ui.js` menus · `input.js` toque/controle/teclado
- `game.js` missões, carros, polícia, empregos, interações, HUD · `story.js` história · `player.js` movimento
- `world.js` mapa em blocos de 48 m, pooling, LOD · `kit.js` carros e construções · `props.js` objetos detalhados
- `people.js` pessoas · `builder.js` junta as formas · `sky.js`, `post.js`, `wet.js`, `pbr.js`, `noise.js`, `trim.js`, `signs.js`, `env.js`
- `audio.js` sons e trilha, tudo sintetizado · `android/` casca do APK

## Cuidados que já custaram caro
- **Chrome 85:** sem `inset:` no CSS, sem `backdrop-filter`; manter `--target=chrome70`.
  `Array.at` e `Object.hasOwn` só funcionam pelos polyfills do `index.html`.
- Faces viradas para dentro deixam o modelo "do avesso" (use `face()` do `kit.js` ou `b.shape()`).
- Desempenho importa: peças repetidas são instanciadas; detalhe só perto (`NEAR` em `world.js`, `b.fine()`).
- Opção de gráfico nova: níveis Não/Baixo/Médio/Alto, padrão Médio.
- Testar com `node tools/teste.js` (tem que dar `ERROS []`) e olhar os prints.
  No navegador não dá para medir FPS do celular, nem ouvir o som: diga isso a ele, não invente.

## Visual
Estilo **GTA 6**, ambientado em **Tóquio** (pedido do Pedro em 30/12): mapa fixo e finito em `src/city.js`
(bairros na grade `MAP`, cartões-postais em `MARKS`). Cinematográfico, menus limpos, texto de objetivo embaixo da tela.
Texturas PBR em `pbr.js`: `opts.pbr` é o NÍVEL (0 a 3), nunca grave true/false nele (isso desligava tudo).
Sem aparência de cidade velha (rachadura só de leve). Mão inglesa, como no Japão. Detalhes de rua e prédios em `src/tokyo.js`.
Modelos com detalhe (pessoas com rosto e articulações, folhas uma a uma, sacadas, telhas etc.).
Botões na tela: de vidro, brancos, layout Xbox, ajustáveis (tamanho, posição, cor, transparência).
Não usar a identidade antiga (Stray/Japão/lofi/seeds), que foi substituída.

## História e jogo
"Maré Alta": Léo volta a Tóquio depois de 7 anos embarcado; a irmã Nina deve ao Dom Sal.
12 missões em 4 atos (A volta, Maré baixa, A tripulação, Maré alta), com cenas e 2 finais, tudo em `story.js`.
Para continuar: manter o tom (humor seco, gente comum), falas curtas, estilo GTA com roubos,
serviços e venda da "Brisa" (droga inventada). **Sem tortura.** Interações precisam fazer sentido.
Música épica só em cenas e momentos grandes; fora disso, só sons do ambiente (rádios/músico na rua podem tocar),
com reverberação por lugar e som estéreo.
