# Tarefas

## Em andamento (Claude original, 29/12 14h): modelos, mapa finito, erosão, AO, partículas, bloom, reprojeção
Não mexer em kit.js, props.js, world.js, post.js, pbr.js até sair daqui.

## Pendente (pedido em 29/12, ainda não começado no código)
1. **Modo terceira pessoa** (como no GTA): mostrar o Léo (`person(LOOKS.L)` de `people.js`), câmera atrás,
   sem atravessar parede, também dirigindo. Sugestão: R3 alterna 1ª/3ª pessoa (hoje R3 nivela a visão)
   e uma opção no menu. Ver `player.apply`, `game.camera()` e `frame()` no `main.js`.
2. **Interações só nos botões que já estão na tela**, nenhum botão novo:
   - tirar o `<button id="prompt">`; mostrar só um texto tipo "Y · Entrar no carro" (o Y já interage);
   - tirar o `#skip` e o "toque para continuar": nas cenas, **A** avança e **B** pula, com os botões visíveis
     (hoje `body.cine #touch` esconde tudo);
   - nas janelas de loja/escolha, navegar com analógico + A/B também no toque (tocar na opção pode continuar).
3. Ele disse "cadê o resto tudo que eu pedi" sem dizer o quê: **perguntar a ele**, não adivinhar.

## Ainda não existe / não confirmado
- Armas e combate. Salvar no meio da missão (hoje ela recomeça).
- FPS no celular depois dos modelos novos (v0.1.19), som e controle físico: nunca testados em aparelho.
  Se pesar, reduzir o `NEAR` do `world.js` conforme o ajuste "Level of detail".

## Feito (resumo)
Menu e HUD, controles ajustáveis, história com 12 missões, carros/polícia/empregos/assaltos, NPCs,
dia e noite, horário real, chuva com poças e reflexo, gráficos em níveis e otimizações no menu,
intro com logos, som ambiente e trilha, modelos detalhados. Última versão: v0.1.19.
