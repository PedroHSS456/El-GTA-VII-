// A história: "Maré Alta". Quatro atos em Porto Palma.
export const NAMES = { L: 'Léo', N: 'Nina', C: 'Dona Célia', Z: 'Zé', B: 'Bianca', R: 'Rato', S: 'Dom Sal', A: 'Det. Amaral', T: 'Tito', K: 'Capanga', '': '' };
// roupas: [camisa, calça, pele, cabelo]
export const LOOKS = {
  L: ['#f4f4f2', '#2f4a6d', '#b97f5e', '#2a1d18'], N: ['#ff4d6d', '#2b2a33', '#c08a68', '#1d1210'], C: ['#27b4c9', '#6e4b37', '#8d5a3f', '#c9c6c0'],
  Z: ['#4f6f73', '#2f3440', '#d5a07a', '#3a2a20'], B: ['#8d5cf0', '#1d1c22', '#a86f50', '#e0447f'], R: ['#5a6b45', '#7a5c46', '#c99a78', '#6b4a3a'],
  S: ['#f6f2ea', '#f6f2ea', '#c08a68', '#b9bcc2'], A: ['#7d6a55', '#2b2a33', '#9a6448', '#1d1c22'], T: ['#ffb52e', '#44484f', '#d5a07a', '#44484f'], K: ['#1d1c22', '#1d1c22', '#b97f5e', '#1d1c22'],
};

// lugares: [avenida (0 = orla, 1, 2), lado (metros a partir do meio), z, nome, cor]
export const PLACES = {
  casa: [0, 5.4, 72, 'Apê da Nina', '#62ffb0'], diner: [0, 5.4, -24, 'Lanchonete da Célia', '#ffb24a'], taxi: [0, 5.4, 24, 'Ponto de táxi', '#fff06a'],
  clube: [0, 5.4, 168, 'Clube Maré', '#ff4fa3'], pier: [0, -16, 120, 'Praia de pesca', '#3fe0ff'], oficina: [1, 5.4, 72, 'Oficina do Zé', '#3fe0ff'],
  penhor: [1, 5.4, -72, 'Penhores do Tito', '#b98bff'], banco: [1, 5.4, 216, 'Banco Brandt', '#f4f1e8'], delegacia: [1, -5.4, 120, 'Delegacia', '#4f8dff'],
  hospital: [1, -5.4, -24, 'Hospital', '#ff6b6b'], coleta: [1, 5.4, 24, 'Coleta municipal', '#9be36a'], porto: [1, 5.4, 264, 'Porto Brandt', '#ffb24a'],
  rato: [2, 5.4, 312, 'Barraco do Rato', '#9be36a'], torre: [2, 5.4, -120, 'Brandt Marítima', '#f4f1e8'],
  mercado1: [0, 5.4, 120, 'Mercado 24/7', '#ff8ad8'], mercado2: [1, 5.4, 168, 'Mercado Palma', '#ff8ad8'], mercado3: [2, 5.4, 72, 'Mercado do Sul', '#ff8ad8'],
  caixa1: [0, 5.4, 240, 'Caixa eletrônico', '#62ffb0'], caixa2: [1, 5.4, 312, 'Caixa eletrônico', '#62ffb0'],
  cli1: [0, 5.4, -96, 'Cliente', '#b98bff'], cli2: [1, 5.4, -168, 'Cliente', '#b98bff'], cli3: [2, 5.4, 168, 'Cliente', '#b98bff'],
  cli4: [0, 5.4, 360, 'Cliente', '#b98bff'], cli5: [2, 5.4, -24, 'Cliente', '#b98bff'],
};

const cut = (at, mood, ...lines) => ['cut', at, lines.map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]), mood];

export const MISSIONS = [
  { act: 'ATO I — A VOLTA', name: 'Terra firme', at: 'casa', steps: [
    cut('casa', 'calm', ':Porto Palma. Sete anos embarcado, e a cidade continua fingindo que não me conhece.', 'N:Léo? Você podia ter avisado que vinha.', 'L:Se eu avisasse, você ia mandar eu não vir.', 'N:Ia mesmo. Senta. Não, não senta, o aluguel do sofá tá atrasado também.', 'L:Quanto você deve, Nina?', 'N:Para o banco, pouco. Para o Dom Sal... o bastante para ele decorar o meu nome.', 'L:Então eu vou decorar o dele.'),
    ['go', 'diner', 'Vá até a lanchonete da Dona Célia'],
    cut('diner', 'calm', 'C:Olha o menino do cais! Magro. Você não comia nesse navio?', 'L:Comia. Não era a sua comida.', 'C:Resposta certa. Precisa de dinheiro? Aqui a gente começa entregando.'),
    ['act', 'diner', 'Pegar a sacola', 'Pegue o pedido no balcão'],
    ['timer', 120], ['go', 'cli1', 'Entregue o pedido antes que esfrie'], ['endtimer'], ['money', 120],
  ] },
  { act: 'ATO I — A VOLTA', name: 'Graxa e saudade', at: 'oficina', steps: [
    cut('oficina', 'calm', 'Z:Não acredito. O homem que me deve um carburador.', 'L:Zé. Você envelheceu.', 'Z:Eu trabalhei. É diferente. Preciso buscar um carro na orla, o dono pagou e sumiu.', 'L:Pagou e sumiu?', 'Z:Tá bom, sumiu primeiro. Vai lá.'),
    ['car', 'Entre em qualquer carro'], ['drive', 'oficina', 'Leve o carro até a oficina'], ['money', 200],
    cut('oficina', 'calm', 'Z:Sem um arranhão. Ou quase. Se precisar de rodas, fala comigo.', 'L:Preciso de mais que rodas. Preciso de dinheiro rápido.', 'Z:Rápido é o jeito mais demorado de sair de um problema, irmão.'),
  ] },
  { act: 'ATO I — A VOLTA', name: 'Juros', at: 'casa', steps: [
    cut('casa', 'tense', 'K:Recado do Dom Sal: sexta-feira. Cinco mil.', 'L:Ela devia dois.', 'K:Devia. Agora você tá aqui, e a família é grande.', 'N:Léo, não faz nada.', 'L:Não vou fazer nada. Por enquanto.'),
    ['go', 'clube', 'Procure ajuda no Clube Maré'],
    cut('clube', 'tense', 'B:Você tem cara de quem vai me pedir um favor sem consumir nada.', 'L:Zé falou que você sabe de tudo que entra e sai dessa cidade.', 'B:Sei. O Sal empresta para quem não pode pagar. Depois cobra em serviço.', 'L:Que serviço?', 'B:O que ninguém com juízo faz. Se quer pagar, junta. Se quer ganhar, me escuta.'),
    ['earn', 600, 'Junte $600 (entregas, táxi, coleta, pesca... ou do seu jeito)'],
  ] },
  { act: 'ATO II — MARÉ BAIXA', name: 'O homem do pântano', at: 'clube', steps: [
    cut('clube', 'tense', 'B:Tem um sujeito no pântano, o Rato. Ele vende Brisa.', 'L:Brisa.', 'B:A moda da estação. Cara, ilegal e todo mundo quer. Você entrega, fica com a diferença.', 'L:E se der errado?', 'B:Aí você corre. Você sabe correr, né?'),
    ['drive', 'rato', 'Dirija até o barraco do Rato, no pântano'],
    cut('rato', 'tense', 'R:Para aí! Ah, é amigo da Bianca. Desculpa, o jacaré anda nervoso.', 'L:Que jacaré?', 'R:Exatamente. Leva três pacotes por minha conta. Depois é à vista.'),
    ['stock', 3], ['sell', 3, 'Venda os 3 pacotes para os clientes (marcas roxas)'], ['money', 150],
  ] },
  { act: 'ATO II — MARÉ BAIXA', name: 'Primeiro susto', at: 'penhor', steps: [
    cut('penhor', 'tense', 'T:Compro, vendo e esqueço de onde veio. O que você tem?', 'L:Nada ainda.', 'T:Então vai no Mercado Palma. O dono é sócio do Sal. O cofre dele não vai fazer falta a ninguém de bem.'),
    ['go', 'mercado2', 'Vá até o Mercado Palma'], ['hold', 'mercado2', 9, 'Fique no caixa até abrirem o cofre'], ['stars', 2], ['money', 700],
    ['escape', 'Despiste a polícia'], ['drive', 'penhor', 'Volte para o Tito'],
    cut('penhor', 'epic', 'T:Voltou inteiro. Raro.', 'L:O dinheiro é meu.', 'T:É. Menos a minha parte. Brincadeira. Quase.'),
  ] },
  { act: 'ATO II — MARÉ BAIXA', name: 'Sexta-feira', at: 'torre', steps: [
    cut('torre', 'tense', 'S:O filho do velho Vidal. Seu pai trabalhava no meu cais.', 'L:Trabalhava. Até o guindaste cair.', 'S:Uma tragédia. Paguei o enterro do meu bolso.', 'L:Tá aqui parte da dívida.', 'S:Parte. Gosto de você, menino. Vai dirigir para mim.', 'L:E se eu não quiser?', 'S:Sua irmã tem um apartamento tão bonito. Perto do mar. Úmido. Pega fogo devagar.'),
    ['drive', 'porto', 'Vá ao Porto Brandt buscar a carga'], ['hold', 'porto', 5, 'Espere carregarem'], ['stars', 1], ['timer', 150], ['drive', 'torre', 'Entregue a carga na Brandt Marítima'], ['endtimer'], ['escape', 'Despiste a polícia'], ['money', 400],
  ] },
  { act: 'ATO II — MARÉ BAIXA', name: 'O detetive', at: 'diner', steps: [
    cut('diner', 'sad', 'A:Senta, Vidal. O café é por conta da casa. A casa sou eu.', 'L:Não falo com polícia.', 'A:Então só escuta. O guindaste do seu pai tinha o cabo cortado.', 'L:...', 'A:O relatório sumiu. Quem assinou o sumiço hoje mora numa cobertura.', 'L:Você tá me usando para pegar o Sal.', 'A:Estou. A diferença é que eu aviso.'),
    ['go', 'casa', 'Volte para casa'],
    cut('casa', 'sad', 'N:Você já sabe, né? Sobre o pai.', 'L:Desde quando você sabe?', 'N:Desde o enterro. Peguei o dinheiro do Sal para pagar advogado. Perdi os dois.', 'L:Por que não me contou?', 'N:Porque você ia voltar e fazer exatamente essa cara.'),
  ] },
  { act: 'ATO III — A TRIPULAÇÃO', name: 'Quem topa', at: 'clube', steps: [
    cut('clube', 'epic', 'L:O cofre dele fica no Banco Brandt. Quero tudo que tem lá.', 'B:Dinheiro?', 'L:Dinheiro e papel. Ele guarda o que assina.', 'B:Vai precisar de motorista, de distração e de alguém que abra porta.', 'L:Zé, Rato e você.', 'B:Eu nem aceitei.', 'L:Você já abriu o mapa.'),
    ['go', 'oficina', 'Chame o Zé na oficina'],
    cut('oficina', 'calm', 'Z:Assalto? Eu tenho joelho ruim e nome limpo.', 'L:É pelo meu pai.', 'Z:Seu pai me ensinou a soldar. Droga. Me arruma um carro rápido.'),
    ['car', 'Arrume um carro para o plano'], ['drive', 'oficina', 'Entregue o carro ao Zé'],
    ['go', 'rato', 'Convença o Rato'],
    cut('rato', 'calm', 'R:Fazer barulho do outro lado da cidade? Eu nasci para isso.', 'L:Sem machucar ninguém.', 'R:Fogos, irmão. Muitos fogos. O jacaré fica em casa.'),
  ] },
  { act: 'ATO III — A TRIPULAÇÃO', name: 'Capital de giro', at: 'rato', steps: [
    cut('rato', 'tense', 'R:Fogos custam. Ferramenta custa. Amizade eu dou de graça, o resto não.'),
    ['stock', 5], ['sell', 5, 'Venda 5 pacotes para financiar o plano'], ['earn', 2000, 'Junte $2000 para o equipamento'], ['money', -1500],
  ] },
  { act: 'ATO III — A TRIPULAÇÃO', name: 'Ensaio', at: 'banco', steps: [
    cut('banco', 'tense', 'B:Na minha escuta: três câmeras, um guarda dormindo e um cofre de 1998.', 'L:E o alarme?', 'B:Liga direto na delegacia. Vamos descobrir quanto tempo eles levam.'),
    ['hold', 'banco', 5, 'Observe a entrada do banco'], ['stars', 1], ['escape', 'Despiste a viatura'], ['go', 'clube', 'Passe o tempo no Clube Maré'],
    cut('clube', 'epic', 'B:Quatro minutos. A gente faz em três.', 'Z:E se forem quatro?', 'L:Aí você dirige como se o joelho fosse bom.'),
  ] },
  { act: 'ATO IV — MARÉ ALTA', name: 'O cofre', at: 'clube', steps: [
    cut('clube', 'epic', ':Sexta-feira, outra vez. Mas hoje quem cobra sou eu.', 'B:Comunicação aberta. Rato, na sua hora.', 'R:Já acendi. Desculpa, era ansiedade.', 'L:Vamos.'),
    ['car', 'Entre no carro'], ['drive', 'banco', 'Dirija até o Banco Brandt'], ['hold', 'banco', 14, 'Segure a posição enquanto o cofre abre'], ['stars', 3],
    cut('banco', 'epic', 'B:Abriu! Pega o livro preto também.', 'Z:Três viaturas. Eu falei quatro minutos!'),
    ['money', 12000], ['escape', 'Fuja! Despiste todas as viaturas'], ['drive', 'porto', 'Vá ao porto, onde tudo começou'],
  ] },
  { act: 'ATO IV — MARÉ ALTA', name: 'Maré alta', at: 'porto', steps: [
    cut('porto', 'sad', 'S:Você roubou de mim no meu próprio cais.', 'L:Eu li o seu livro. Terceiro de março. "Cabo do guindaste, resolvido."', 'S:Negócios. Seu pai queria chamar a fiscalização.', 'L:Obrigado.', 'S:Pelo quê?', 'B:Pela gravação, chefe.', 'A:Salvador Brandt. Tem café na delegacia. Não é por conta da casa.'),
    ['choice'],
  ] },
];

export const ENDINGS = [
  ['Entregar tudo ao Amaral', [['A', 'Com o livro, ele não sai mais. O dinheiro também vai como prova.'], ['L', 'Todo ele?'], ['A', 'Eu conto devagar. Se faltar o valor de um aluguel, eu erro a soma.'], ['N', 'Pai ia gostar disso.'], ['L', 'Pai ia achar que demorou.'], ['', 'FIM — O nome Vidal voltou ao cais. A cidade segue aberta.']], -10000],
  ['Ficar com o dinheiro', [['L', 'O livro é seu. A mala não existe.'], ['A', 'Que mala?'], ['N', 'Léo, o que a gente faz com tudo isso?'], ['L', 'Compra a lanchonete do lado da Célia. E um joelho para o Zé.'], ['', 'FIM — Ninguém mais deve nada a ninguém. A cidade segue aberta.']], 0],
];

export const CHATTER = ['Calor de rachar, hein?', 'Viu o preço do aluguel?', 'O mar tá bravo hoje.', 'Cuidado com o Sal, é só o que digo.', 'Tem um cara no pântano que jura ter um jacaré.', 'Meu primo trabalha no porto. Não gosta.', 'O pastel da Célia salva vidas.', 'Vai chover. Meu joelho avisou.', 'Você não é o filho do Vidal?', 'Sem tempo, irmão.'];
