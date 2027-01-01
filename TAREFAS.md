# Tarefas

Antes de começar: `git pull --rebase`, leia o `CLAUDE.md` e marque aqui o que vai fazer (quem e quando).

## Em andamento
Claude do chat (01/01 10h50): interior dos galpões (trechos // GALPÃO): `interiors.js`, `city.js`, `story.js`.
 Etapas 2 e 3 publicadas em 31/12; a Etapa 4 (história) espera o comando do Pedro.

## Próximas etapas (só quando o Pedro mandar)
**Etapa 4:** continuar a história, com o que sobrar (galpões ainda sem interior; trechos `// GALPÃO` do `story.js`).

## Nunca testado em aparelho
FPS, som, controle físico e as 25 missões jogadas de verdade (o teste automático só força os passos).

## Ainda não existe
Armas de fogo. Salvar no meio da missão. Interior de galpões.

## Feito
- 01/01: física de corpo rígido (`src/physics.js`: cone, lixeira, caixote) e carros high poly só de perto (longe usam o simples).
- 31/12 noite: folhas de 4 triângulos, palmeira mais leve; de dentro da loja, peças de rua atrás da parede e o reflexo não são desenhados.
- 31/12: coisas da loja não somem mais de dentro dela (`hidden`, caso `inRoom`); bolas achatadas e plantas com menos triângulos.
- (Claude, 31/12) Menos triângulos: box/cyl só com faces visíveis, fachada com pilar e peitoril unidos, sala com grade menor; de dentro da loja o que está atrás das paredes some (`world.inRoom`, dentro do `horizon`).
- 31/12: nível "Automático" na otimização (`LADDER` em `optimizer.js`).
- 31/12: interior do banco, casas de porta aberta, normal/roughness map mais visíveis (fachada usa roughness com PBR), detalhes de parede e rua.
- 30/12: interiores das lojas e térreos com horário; oclusão por horizonte; trava de FPS; SSAO desligado por padrão.
- 30/12: história "Dinheiro Sujo" (25 missões, 3 finais), roubo de carro, perseguição, briga, senha.
- 30/12: medidor no "Mostrar FPS", resolução dinâmica respeita a trava, chave mestre do otimizador.
- 30/12: Tóquio em mapa fixo, PBR, bloom consertado, prédios e casas refeitos, dia de 1h30.
- 29/12: terceira pessoa, interações nos botões da tela, erosão, SSAO, partículas.

## Sobras (não apagar sem o Pedro pedir)
`src/material-system.js` não é importado por ninguém.
