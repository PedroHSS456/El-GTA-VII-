# Tarefas

## PLANO (pedido do Pedro, 30/12 14h30) — se o limite acabar, a outra IA continua daqui

**Etapa 1 — em andamento (Claude).** Publicar o APK e ESPERAR o comando dele.
1. Otimização que funcione de verdade: occlusion culling (o que está atrás do prédio que se olha some), medir custo por quadro mesmo com os efeitos desligados.
2. "Travar FPS": quando ligado, o jogo roda exatamente naquele número (ritmo de quadros estável).
3. Trabalho local não enviado que entra junto: interiores das lojas (`src/interiors.js`, `src/shopart.js`, malhas em `world.js`).

**Etapa 2 — só quando ele mandar.** Interior das casas (algumas de porta aberta, dá para entrar) e interior do banco (vai ter missão de assalto). Publicar APK.

**Etapa 3 — só quando ele mandar.** Normal map e roughness map visíveis; olhar fotos de Tóquio e colocar detalhes finos nos modelos, com imperfeições leves (cidade sem cara de velha).

**Etapa 4 — só quando ele mandar.** Continuar a história que as outras IAs estão montando, com o que sobrar.

## Em andamento (Claude do chat, 30/12 13h30): história NOVA "Dinheiro Sujo" (mexendo em story.js e game.js)
Pedro: a história atual "tá sem crimes e sem graça", quer estilo GTA (roubos, carros roubados, tráfico de Brisa).
Pode reescrever tudo. Regras que continuam: Tóquio, falas curtas, humor seco, sem tortura.
- [ ] `story.js`: 4 atos, 15 missões, 3 finais. Léo, Nina, Zé, Rato, Bianca, Célia (ex-arrombadora), Tito,
  Dom Sal e Det. Amaral (agora corrupto). I: chega quebrado. II: monta o tráfico e paga propina.
  III: Bianca trai, Sal leva a Nina. IV: assalto ao Banco Brandt e acerto no porto.
- [ ] `game.js`: passo novo `['steal', lugar, carro, cor, texto]` e `save.story = 2` (save antigo volta à missão 1)
- [ ] `tools/teste.js`, `CLAUDE.md`, push e link do APK
Nota: terceira pessoa e botões (itens 1 e 2 de "Pendente") já entraram nos commits de 29/12 17h.

## Feito (ChatGPT, 30/12): Master Switch do otimizador e controle independente de frustum culling. A chave mestre restaura a configuração-base; os níveis existentes foram preservados.

## Feito (Claude, 30/12): otimização forte, Tóquio mais detalhada, menos desgaste

## Feito (Claude, 30/12): Tóquio, mapa fixo, PBR consertado
NÃO mexer em world.js, kit.js, signs.js, story.js nem no terreno/erosão até sair daqui.

Lista do Pedro (30/12 00h), nesta ordem:
- [x] consertar erros, conflitos entre as IAs e coisas sem sentido (bloom, sistema de materiais duplicado)
- [x] otimização pesada (falta medir FPS no celular)
- [x] texturas PBR com detalhe grande (rachaduras, remendos, manchas, variação de cor, imperfeições)
- [x] o jogo se passa em Tóquio, com os lugares mais bonitos (ver mais fotos)

## Feito, falta publicar o APK (Claude, 29/12): modelos detalhados e dia de 1h30

## Ver depois (achado pelo Claude, não corrigir ainda)
- `post.js`: o passe `bright` usa `aoMap`/`aoStrength` sem declarar; o shader não compila (bloom não funciona).

## Em andamento (ChatGPT, 29/12): erosão hidráulica procedural CPU com geração determinística, sediment/flow maps e integração de relevo natural no world.js. Implementação adaptada para WebGL1/Chrome 85 e orçamento de celular; sem gerar 1024² × 100 mil iterações no boot.

## Em andamento (ChatGPT, 29/12): SSAO screen-space compatível com WebGL1/Chrome 85. Implementação integrada ao pós-processamento existente, com qualidade e controles; sem temporal fake ou APIs WebGL2.

## Feito (ChatGPT, 29/12): criado src/material-system.js independente de pbr.js, com 22 presets, cache de texturas, fallback, materiais Standard/Physical e controles globais de wetness/emissive; inicializado no main.js e atualizado no loop. Os presets ainda não foram atribuídos aos meshes: kit.js, props.js e world.js continuam bloqueados e não foram alterados.

## Feito (ChatGPT, 29/12): arquivos antes bloqueados liberados pelo dono. Integração PBR aplicada aos pools instanciados de veículos e props, preservando cores por instância e mantendo o toggle gráfico PBR funcional. Presets são criados pelo material-system.js e atualizados com chuva/emissive. kit.js e props.js declaram os tipos de preset; world.js aplica e restaura materiais-base nas reconstruções. post.js e pbr.js foram revisados e preservados, sem substituição desnecessária. Build Android v0.1.54 concluído.

## Pendente (pedido em 29/12)
1. **Modo terceira pessoa** (como no GTA): mostrar o Léo (`person(LOOKS.L)` de `people.js`), câmera atrás, sem atravessar parede, também dirigindo. Sugestão: R3 alterna 1ª/3ª pessoa e opção no menu.
2. **Interações só nos botões que já estão na tela**, nenhum botão novo:
   - remover botão prompt e mostrar apenas texto de ação;
   - nas cenas, A avança e B pula, com controles visíveis;
   - nas janelas de loja/escolha, navegar com analógico + A/B também no toque.
3. Ele disse "cadê o resto tudo que eu pedi" sem dizer o quê: **perguntar a ele**, não adivinhar.

## Ainda não existe / não confirmado
- Armas e combate. Salvar no meio da missão (hoje ela recomeça).
- FPS no celular depois dos modelos novos, som e controle físico: nunca testados em aparelho.
  Se pesar, reduzir o `NEAR` do `world.js` conforme o ajuste "Level of detail".

## Feito (resumo)
Menu e HUD, controles ajustáveis, história com 12 missões, carros/polícia/empregos/assaltos, NPCs,
dia e noite, horário real, chuva com poças e reflexo, gráficos em níveis e otimizações no menu,
intro com logos, som ambiente e trilha, modelos detalhados. Última versão: v0.1.19.
