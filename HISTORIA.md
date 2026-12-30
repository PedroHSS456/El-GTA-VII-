# "Dinheiro Sujo" — plano completo (substitui "Maré Alta")

Situação em 30/12 18h30: **só o plano existe. Nada no código**; `story.js` ainda tem a história antiga.

## Regras do Pedro
1. Longa, épica e divertida (se for curta ou chata o jogador para). Estilo GTA: roubos, carros roubados, tráfico de Brisa.
2. **Tudo faz sentido:** nada de teleporte nem crime "de longe". Vai até o lugar, entra, faz, foge.
3. **Assalto a banco:** ir ao banco → entrar → cena rendendo as pessoas → alguns reagem e batem → brigar →
   descobrir a senha → abrir o cofre → arrombar o cofre de dentro → encher bolsas → sair → fugir.
4. Interior do banco e galpões: outro Claude faz. Interiores de casas/lojas não são parte da história.
5. Nenhum botão novo: soco, pistas e senha usam o Y e as janelas (A/B).
6. Tóquio, falas curtas, humor seco, **sem tortura**. Não desperdiçar tokens.

## Elenco
L Léo (deportado por contrabando) · N Nina (irmã, fazia a contabilidade do Sal; o cérebro) · C Dona Célia (ex-arrombadora
"Célia Maçarico") · Z Zé (desmanche, joelho ruim) · R Rato (Brisa; jacaré "Doutor") · T Tito (receptador) ·
B Bianca (Clube Maré; trai) · K Bolão (capanga, vira aliado) · S Dom Sal (matou o pai de Léo com o guindaste) ·
A Det. Amaral (corrupto) · J Kenji (gangue rival) · M Madame Ito (a chefona de verdade) · G Gerente · V Segurança · P Cliente.
Visuais novos (o hash já dá o gênero certo): J `['#e0447f','#1d1c22','#d5a07a','#c9a14a']`, M `['#8a1f2b','#1d1c22','#e8c4a8','#1d1c22']`.

## Missões
Formato: **nº nome (onde começa)** — passos. Falas na ordem, separadas por `/`. ★ = procurado.

### ATO I — Sem um tostão
**1 Boas-vindas (casa)** — Cena: `:Tóquio. Sete anos no mar. Volto com uma mochila e um processo.` / N: Léo? Te deportaram? / L: Me convidaram a sair. Com escolta. / K: Família reunida. Nina, cadê o dinheiro do Dom Sal? / N: Sexta eu pago. / K: Sexta foi semana passada. Levo a TV. / L: Quanto ela deve? / K: Oitenta mil. E uma TV. Meu carro tá ali, ninguém encosta. Vou mijar. / N: Léo... não. / L: Nem pensei. Pensei muito.
Roubar o esportivo preto do Bolão → 1★, despistar → levar à oficina → +400. Cena: Z: Esse carro é do Bolão. / L: Era. / Z: Em vinte minutos vira quatro portas e nenhum problema. E eu não te vi. / L: Você tá me abraçando. / Z: Não te vi com muito carinho.

**2 Célia Maçarico (diner)** — C: Soube da TV. Oitenta mil não se paga lavando prato. / L: Ideia melhor? / C: Em 1983 me chamavam de Célia Maçarico. O Sal traz uísque sem nota. Hoje sai um caminhão. / L: E eu faço o quê? / C: Senta no volante antes do motorista terminar o café.
Ir ao porto → roubar o caminhão → 1★, despistar → levar ao Tito. T: Uísque do Sal? Esqueço na hora. Dois mil. / L: A Célia falou quatro. / T: A Célia falou muita coisa em 83. → +2000 → voltar à Célia: C: Trinta por cento é meu. / L: Você não falou trinta. / C: Falei com os olhos. → −600.

**3 A moda da estação (clube)** — B: Cara de quem roubou um caminhão hoje. / L: É o casaco. / B: Caminhão dá trocado. O que dá dinheiro é Brisa. Fala com o Rato. Diz que fui eu, ele atira menos.
Ir ao Rato. R: É polícia? Se for tem que avisar! / L: Foi a Bianca. / R: Desculpa a espingarda. O Doutor não gosta de visita. / L: Que doutor? / R: O jacaré. Leva três. Volta com o dinheiro ou vira almoço.
Vender 3 → voltar: R: Tudo num dia? O Doutor tá decepcionado. / L: Quero mais. E metade. / R: Tá. Mas ele não vai com a sua cara.

**4 Caixa rápido (penhor)** — T: Tenho corrente e gancho. Caixa eletrônico é um cofre com preguiça. / L: E o que puxa? / T: O caminhão da coleta. Só dão falta segunda.
Roubar o caminhão → caixa eletrônico da orla → prender a corrente e arrancar (6 s) → 2★, despistar → Tito. T: Trouxe o caixa inteiro? Era pra abrir lá! / L: Você falou puxar. → +2200.

**5 Carro de gerente (oficina)** — Z: Cliente quer o esportivo do gerente do Banco Brandt. / L: Gerente de banco não anda de ônibus? / Z: A partir de hoje anda.
Roubar o esportivo branco no banco → 1★ → oficina em 150 s → despistar → +1500. Z: No porta-luvas: um crachá do banco e um papel com números. / L: Guarda. / Z: Guardar prova de crime é crime. / L: Então guarda com cuidado. *(o crachá volta na missão 16)*

### ATO II — O ponto
**6 O chapéu do jacaré (rato)** — R: Me roubaram! A turma do Kenji levou o estoque e o chapéu do Doutor. / L: O jacaré usa chapéu? / R: Usava!
Ir ao galpão → entrar. J: Quem é esse? / L: Assistência técnica. / J: Pega ele! → brigar (3) → pegar as caixas → sair (+8 Brisa) → Rato. R: Cadê o chapéu? / L: Trouxe o videogame deles. / R: ...Aceito.

**7 O ponto é nosso (rato)** — R: O ponto do Kenji tá sem dono. / L: Tava.
Vender 6 → Clube. B: Todo mundo fala de um marinheiro vendendo na orla. / L: Falando bem? / B: Falando alto. / J: Marinheiro! Meu videogame! / L: Vem buscar. / J: Vou buscar um reforço. Fica aí. → +500.

**8 Pega o Kenji (clube)** — B: Ele foi por ali. Se chegar no reforço, você vira peixe.
Perseguir e bater no carro dele 4 vezes. Cena ao lado do carro: J: Tá bom! O ponto é seu! / L: E o chapéu? / J: ...Porta-luvas. → +1000.

**9 Três pastéis (diner)** — A: Senta, Vidal. Caminhão, caixa eletrônico, Brisa. Que semana. / L: Não sei do que tá falando. / A: Tenho vídeo em quatro ângulos. / L: Vai me prender? / A: Preso você não paga. Mil e quinhentos. / C: Amaral, você me deve três pastéis. / A: Põe na conta do rapaz.
Juntar 1500 → pagar → delegacia → entregar envelope. A: Na porta da delegacia. Corajoso ou burro? / L: Você marcou aqui. / A: Aqui ninguém estranha dinheiro sujo. Semana que vem tem mais. / L: E se eu não pagar? / A: Viro policial honesto. Ninguém quer isso.

**10 Entrevista de emprego (torre)** — S: O filho do velho Vidal. Roubou meu uísque e o carro do meu Bolão. / K: Eu gostava daquele carro. / L: É demissão ou proposta? / S: Demissão aqui é no fundo da baía. Busca uma carga no porto, sem abrir. Seu pai trabalhava no meu cais. Até o guindaste cair.
Arrumar carro → porto → carregar (6 s) → 2★ → torre em 150 s → despistar → voltar à torre. S: Espiou a carga? / L: Não. / S: Mentiroso. Gosto. Duas toneladas de Brisa. / L: E o Rato compra de quem? / S: De quem você acha, sócio? → +1500.

### ATO III — Guerra na baía
**11 Área VIP (clube)** — B: Festa hoje. Gente rica, nariz caro. Traz tudo. / L: Sua parte? / B: Sua amizade. E quarenta por cento.
Pegar a sacola no Rato (+6) → vender 6 → clube. B: Léo... não fica bravo. / L: Quando começa assim eu fico. / B: O Sal paga melhor. / A: Mãos onde eu possa revistar os bolsos! / L: Você vendeu a gente. / B: Aluguei. Por uma noite.
3★, despistar → casa. `:A porta aberta, o sofá virado, a Nina não.` / K: Recado do chefe: cem mil até sexta, ou ela passeia de barco sem colete. / L: Se encostarem nela... / K: Ninguém encosta. Ela mordeu o último.

**12 Conselho de guerra (diner)** — C: Tenho quinhentos e um pastel. / Z: Tenho trezentos e um jogo de chave. / R: Tenho um jacaré. / L: Não vou pagar. Vou pegar o que ele ama mais que dinheiro. / R: A carga! Ele chora pela carga. / Z: Pra saber a hora, só com rádio da polícia. Tem um ótimo no carro do Amaral.
Roubar o carro do Amaral na delegacia → 2★ → porto, escutar o rádio (5 s) → esconder na oficina.

**13 A carga do Sal (oficina)** — Z: Turno troca agora. Caminhão roxo, dois capangas.
Galpão do porto → brigar (2) → roubar o caminhão → 2★ → Rato em 180 s → despistar. R: Quatro toneladas. Doutor, chora comigo. / L: Não é pra vender. É pra trocar. / R: Posso olhar forte? / L: Não.

**14 Troca furada (porto)** — S: Cadê minha carga? / L: Cadê minha irmã? / S: Na cobertura. Achou que eu ia trazer? / K: Ele achou, chefe. / L: A gente não achou. Rato! / R: Já acendi faz dez minutos!
1★ → a torre ficou vazia: ir até lá → segurar a rua enquanto a Célia abre a porta (10 s).

**15 Resgate (torre)** — C: Em 83 isso levava um minuto. / N: Demorou. / L: Trânsito. / N: Peguei o livro-caixa dele. E o relógio. / K: Mandaram atirar. Eu não vi vocês. Tenho mãe. / L: Entra no carro, Bolão.
3★, despistar → diner. N: Ele matou o pai, Léo. Tá no livro: "Cabo do guindaste, resolvido". / L: Então não é mais pelo dinheiro. / N: É também pelo dinheiro.

### ATO IV — O golpe
**16 O plano (diner)** — N: Tudo dele fica no cofre do Banco Brandt. Atrás de duas portas. / C: A de dentro eu abro no maçarico. / N: A de fora é senha. / Z: E o crachá do porta-luvas? / L: Guardou com cuidado? / Z: Na cueca.
Ir ao banco → entrar como cliente → contar câmeras, ver onde o gerente anota coisas → sair → diner.

**17 Ferramenta (penhor)** — T: Broca, maçarico, máscaras. Dois mil e quinhentos. / L: Você fatura em cima de assalto? / T: Em cima de otimismo.
Juntar 2500 → pagar. T: Só sobrou máscara de pato. / L: Serve. / T: Serve e assusta. Assalto de pato ninguém esquece.

**18 Carro-forte de mentira (oficina)** — Z: Preciso de um caminhão. O da lavanderia do hospital serve.
Roubar no hospital → 1★ → oficina. Z: Vou pintar de carro-forte. / L: Dá? / Z: De longe dá. De perto, não olha.

**19 Fogos (rato)** — R: Dois pontos de fogos. Apertei o botão, toda viatura vai pro lado errado. / L: E o botão? / R: Tá com o Doutor. Longa história.
Plantar fogos no porto (5 s) → plantar no ponto de táxi (5 s).

**20 O COFRE (oficina)** — `:Sexta-feira. Dia de cobrança.` / Z: Pintura fresca, não encosta. / N: Dinheiro, livro, saída. Nessa ordem. / L: Máscaras. Vamos.
Carro → banco → entrar. Cena dentro: L: Todo mundo no chão! É um assalto. De patos. *(clientes agacham, mãos para cima)* / P: Tô na fila há uma hora! / V: Ninguém assalta meu turno!
Brigar (segurança + 2 clientes). L: Gerente. Senha. / G: Esqueço toda semana! / N: Então ele anota. Procura.
3 pistas, 1 número cada (mesa do gerente, atrás do caixa, armário do segurança) → digitar no painel (janela com 3 opções, números sorteados; errou = alarme +1★ e tenta de novo). C: Porta um. Agora a dama. → segurar 15 s enquanto ela corta; no meio o segurança acorda (brigar 1) → encher as bolsas → +20000.
Cena: Z: Os fogos acabaram! Três viaturas! / N: Léo... esse dinheiro não é do Sal. / L: É de quem? / N: Madame Ito. / C: Devolve. / L: Tarde.
Sair → carro → 3★ → oficina → trocar para o esportivo limpo → despistar.

### ATO V — O dono da cidade
**21 A dona do dinheiro (torre)** — S: Ela vai acabar com a gente. / M: Acabar é desperdício. Vidal: meu dinheiro, com juros, em três dias. / L: E se atrasar? / M: Pergunte pelo seu amigo do jacaré.
Ir ao barraco. `:Barraco vazio. O jacaré de chapéu, sozinho.` / K: Levaram o Rato. Conheço o galpão. Já trabalhei pra todo mundo.

**22 Traidora útil (clube)** — B: Voltou pra se vingar? / L: Voltei pra te alugar. / B: O segundo livro da Ito? Vai ter que me alcançar.
Perseguir a Bianca (4 batidas). B: O Rato tá no galpão do porto. Quero vinte por cento. / L: Dez. E você dirige.

**23 Soltem o Rato (porto)** — Entrar no galpão → brigar (4) → soltar o Rato. R: Aguentei firme. Só contei minha vida inteira. Eles que pediram pra parar. → sair → 2★ → diner.

**24 Todo mundo (diner)** — N: A Ito só teme perder o navio desta noite. / Z: São dois caminhões. / A: Quero participar. Pelo preço certo. / L: Você cobra até pra trair? / A: Principalmente.
Roubar caminhão no porto → Rato; roubar o segundo → oficina (com tempo) → 3★ → despistar → +5000.

**25 Rei morto (porto)** — Galpão → brigar (4). M: Perdi para um marinheiro. / S: Madame, eu explico!
S foge de carro: perseguir (6 batidas). Cena ao lado: S: Você sabe quem eu sou? / L: Um cara sem dinheiro ao lado de um carro batido. / S: Seu pai também achou que me pegava. / N: Tá gravando, Sal. / A: Que cena bonita. Metade é minha. → escolha.

### Finais
- **Virar o chefe** (−5000): L: Amaral, seu salário agora sai de mim. / A: Quanto? / L: Metade. Você não tem outro emprego. / N: Eu cuido dos números, você das caras feias. / K: Chefe, o senhor dá carro? / `:FIM — Nasce a Vidal & Vidal.`
- **Sumir com a grana** (0): L: A cidade é de vocês. / A: E a minha metade? / N: No cofre. O vazio. / L: Célia, lanchonete nova. Zé, joelho novo. / R: E o Doutor? / L: Chapéu novo. / `:FIM — Ninguém deve mais nada.`
- **Entregar todos** (+2000): L: Eles são seus. A página com o seu nome fica comigo. / A: Isso é chantagem. / L: Aprendi com um profissional. / S: Seu rato! / R: Rato sou eu. / `:FIM — Sal preso, Amaral na coleira.`

## Notas para implementar (economiza leitura)
- Passos que já existem em `game.js` (`next()` e "passo atual da missão"): cut, go, drive, act, car, escape, hold, earn, sell, stars, money, stock, timer, endtimer, choice.
- Passos novos: `steal` (criar carro no lugar, pôr em `this.cars`, avança quando `this.car` for ele; recriar se sumir) ·
  `chase` (carro que foge pela avenida, mão inglesa: `x = avenida + dir*2.3`; conta batidas) · `enter`/`leave` (interior) ·
  `fight` (Y = soco) · `code` (pistas + janela) .
- Interior: colisão entra por `world.near` (usado em `player.update` e nas duas câmeras); `playCut` e `camera()` usam altura fixa; pausar trânsito, polícia, pedestres e chuva lá dentro.
- `newSave()`: acrescentar `story: 2`; save antigo volta à missão 0 (mantém o dinheiro).
- Trocar "Maré Alta" no toast de `complete()` e no README. `tools/teste.js` fixa 12 missões: usar `while (!g.save.done)`.
- Cena sempre depois de um passo que leva o jogador ao local (`playCut` teleporta).
