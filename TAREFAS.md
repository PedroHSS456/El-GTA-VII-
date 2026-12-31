# Tarefas

Antes de começar: `git pull --rebase`, leia o `CLAUDE.md` e marque aqui o que vai fazer (quem e quando).

## Em andamento
Claude do chat (30/12 23h45): Etapa 2 (casas e banco) e depois Etapa 3. Mexendo em interiors.js, shopart.js, city.js, kit.js, pbr.js, world.js, story.js (só o banco).

## Próximas etapas (só quando o Pedro mandar, nesta ordem)
1. **Etapa 2:** interior das casas (algumas de porta aberta, dá para entrar) e do **banco** (missão de assalto).
   Casas e lojas usam `room()` de `src/interiors.js`. Para o assalto, ver o fim do `HISTORIA.md` (trechos `// BANCO` e `// GALPÃO`).
   Publicar o APK e esperar.
2. **Etapa 3:** normal map e roughness map visíveis; olhar fotos de Tóquio e pôr detalhes finos nos modelos,
   com imperfeições leves (cidade sem cara de velha).
3. **Etapa 4:** continuar a história, com o que sobrar.

## Nunca testado em aparelho
FPS, som, controle físico e as 25 missões jogadas de verdade (o teste automático só força os passos).

## Ainda não existe
Armas de fogo. Salvar no meio da missão. Interior de galpões.

## Feito
- 30/12: interiores das lojas e térreos com horário; oclusão por horizonte; trava de FPS; SSAO desligado por padrão.
- 30/12: história "Dinheiro Sujo" (25 missões, 3 finais), roubo de carro, perseguição, briga, senha.
- 30/12: medidor no "Mostrar FPS", resolução dinâmica respeita a trava, chave mestre do otimizador.
- 30/12: Tóquio em mapa fixo, PBR, bloom consertado, prédios e casas refeitos, dia de 1h30.
- 29/12: terceira pessoa, interações nos botões da tela, erosão, SSAO, partículas.

## Sobras (não apagar sem o Pedro pedir)
`src/material-system.js` não é importado por ninguém.
