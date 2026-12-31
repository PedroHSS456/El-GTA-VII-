// A história: "Dinheiro Sujo". Cinco atos, 25 missões, 3 finais (plano em HISTORIA.md).
export const NAMES = { L: 'Léo', N: 'Nina', C: 'Dona Célia', Z: 'Zé', B: 'Bianca', R: 'Rato', S: 'Dom Sal', A: 'Det. Amaral', T: 'Tito', K: 'Bolão', J: 'Kenji', M: 'Madame Ito', G: 'Gerente', V: 'Segurança', P: 'Cliente', '': '' };
// roupas: [camisa, calça, pele, cabelo]
export const LOOKS = {
  L: ['#f4f4f2', '#2f4a6d', '#b97f5e', '#2a1d18'], N: ['#ff4d6d', '#2b2a33', '#c08a68', '#1d1211'], C: ['#27b4c9', '#6e4b37', '#8d5a3f', '#c9c6c0'],
  Z: ['#4f6f73', '#2f3440', '#d5a07a', '#3a2a20'], B: ['#8d5cf0', '#1d1c22', '#a86f50', '#e0447f'], R: ['#5a6b45', '#7a5c46', '#c99a78', '#6b4a3b'],
  S: ['#f6f2ea', '#f6f2ea', '#c08a68', '#b9bcc3'], A: ['#7d6a55', '#2b2a33', '#9a6448', '#1d1c22'], T: ['#ffb52e', '#44484f', '#d5a07a', '#44484f'], K: ['#1d1c22', '#1d1c22', '#b97f5e', '#1d1c23'],
  J: ['#e0447f', '#1d1c22', '#d5a07a', '#c9a14a'], M: ['#8a1f2b', '#1d1c22', '#e8c4a8', '#1d1c22'],
  G: ['#2f3440', '#2f3440', '#f0c7a4', '#b9bcc2'], V: ['#1d3a6e', '#1d1c22', '#8d5a3f', '#1d1c22'], P: ['#ffb52e', '#b9b3a8', '#d5a07a', '#6b4a3b'],
};

// lugares: [avenida (0 = orla, 1, 2), lado (metros a partir do meio), z, nome, cor]
export const PLACES = {
  casa: [0, 5.4, 72, 'Apê da Nina', '#62ffb0'], diner: [0, 5.4, -24, 'Lanchonete da Célia', '#ffb24a'], taxi: [0, 5.4, 24, 'Ponto de táxi', '#fff06a'],
  clube: [0, 5.4, 168, 'Clube Maré', '#ff4fa3'], pier: [0, -16, 120, 'Praia de pesca', '#3fe0ff'], oficina: [1, 5.4, 72, 'Oficina do Zé', '#3fe0ff'],
  penhor: [1, 5.4, -72, 'Penhores do Tito', '#b98bff'], banco: [1, 5.4, 216, 'Banco Brandt', '#f4f1e8'], bancoin: [1, 14.4, 216, 'Banco Brandt', '#f4f1e8'], delegacia: [1, -5.4, 120, 'Delegacia', '#4f8dff'],
  hospital: [1, -5.4, -24, 'Hospital', '#ff6b6b'], coleta: [1, 5.4, 24, 'Coleta municipal', '#9be36a'], porto: [1, 5.4, 264, 'Porto Brandt', '#ffb24a'],
  rato: [2, 5.4, 312, 'Barraco do Rato', '#9be36a'], torre: [2, 5.4, -120, 'Brandt Marítima', '#f4f1e8'],
  mercado1: [0, 5.4, 120, 'Mercado 24/7', '#ff8ad8'], mercado2: [1, 5.4, 168, 'Mercado Palma', '#ff8ad8'], mercado3: [2, 5.4, 72, 'Mercado do Sul', '#ff8ad8'],
  caixa1: [0, 5.4, 240, 'Caixa eletrônico', '#62ffb0'], caixa2: [1, 5.4, 312, 'Caixa eletrônico', '#62ffb0'],
  cli1: [0, 5.4, -96, 'Cliente', '#b98bff'], cli2: [1, 5.4, -168, 'Cliente', '#b98bff'], cli3: [2, 5.4, 168, 'Cliente', '#b98bff'],
  cli4: [0, 5.4, 360, 'Cliente', '#b98bff'], cli5: [2, 5.4, -24, 'Cliente', '#b98bff'],
};

const cut = (at, mood, ...lines) => ['cut', at, lines.map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]), mood];

// 'bancoin' é dentro do banco; os trechos // GALPÃO ainda acontecem na porta
export const MISSIONS = [
  { act: 'ATO I — SEM UM TOSTÃO', name: 'Boas-vindas', at: 'casa', steps: [
    cut('casa', 'tense', ':Tóquio. Sete anos no mar. Volto com uma mochila e um processo.', 'N:Léo? Te deportaram?', 'L:Me convidaram a sair. Com escolta.', 'K:Família reunida. Nina, cadê o dinheiro do Dom Sal?', 'N:Sexta eu pago.', 'K:Sexta foi semana passada. Levo a TV.', 'L:Quanto ela deve?', 'K:Oitenta mil. E uma TV. Meu carro tá ali, ninguém encosta. Vou mijar.', 'N:Léo... não.', 'L:Nem pensei. Pensei muito.'),
    ['steal', 'casa', 'sport', '#1d1b22', 'Roube o carro preto do Bolão'], ['stars', 1], ['escape', 'Despiste a polícia'], ['drive', 'oficina', 'Leve o carro ao Zé, na oficina'], ['money', 400],
    cut('oficina', 'calm', 'Z:Esse carro é do Bolão.', 'L:Era.', 'Z:Em vinte minutos vira quatro portas e nenhum problema. E eu não te vi.', 'L:Você tá me abraçando.', 'Z:Não te vi com muito carinho.'),
  ] },
  { act: 'ATO I — SEM UM TOSTÃO', name: 'Célia Maçarico', at: 'diner', steps: [
    cut('diner', 'calm', 'C:Soube da TV. Oitenta mil não se paga lavando prato.', 'L:A senhora tem ideia melhor?', 'C:Em 1983 me chamavam de Célia Maçarico. O Sal traz uísque sem nota. Hoje sai um caminhão.', 'L:E eu faço o quê?', 'C:Senta no volante antes de o motorista terminar o café.'),
    ['go', 'porto', 'Vá ao porto'], ['steal', 'porto', 'truck', '#f4f4f2', 'Roube o caminhão de uísque'], ['stars', 1], ['escape', 'Despiste a polícia'], ['drive', 'penhor', 'Leve a carga ao Tito'],
    cut('penhor', 'calm', 'T:Uísque do Sal? Esqueço na hora. Dois mil.', 'L:A Célia falou quatro.', 'T:A Célia falou muita coisa em 83.'),
    ['money', 2000], ['go', 'diner', 'Volte para a Célia'],
    cut('diner', 'calm', 'C:Trinta por cento é meu.', 'L:Você não falou em trinta.', 'C:Falei com os olhos.'),
    ['money', -600],
  ] },
  { act: 'ATO I — SEM UM TOSTÃO', name: 'A moda da estação', at: 'clube', steps: [
    cut('clube', 'tense', 'B:Cara de quem roubou um caminhão hoje.', 'L:É o casaco.', 'B:Caminhão dá trocado. O que dá dinheiro é Brisa.', 'B:Fala com o Rato. Diz que fui eu, ele atira menos.'),
    ['drive', 'rato', 'Vá ao barraco do Rato'],
    cut('rato', 'tense', 'R:É polícia? Se for, tem que avisar!', 'L:Foi a Bianca.', 'R:Desculpa a espingarda. O Doutor não gosta de visita.', 'L:Que doutor?', 'R:O jacaré. Leva três. Volta com o dinheiro ou vira almoço.'),
    ['stock', 3], ['sell', 3, 'Venda os 3 pacotes (marcas roxas)'], ['drive', 'rato', 'Volte ao Rato'],
    cut('rato', 'calm', 'R:Tudo num dia? O Doutor tá decepcionado.', 'L:Quero mais. E metade.', 'R:Tá. Mas ele não vai com a sua cara.'),
    ['money', 300],
  ] },
  { act: 'ATO I — SEM UM TOSTÃO', name: 'Caixa rápido', at: 'penhor', steps: [
    cut('penhor', 'tense', 'T:Tenho corrente e gancho. Caixa eletrônico é um cofre com preguiça.', 'L:E o que puxa?', 'T:O caminhão da coleta. Só dão falta segunda.'),
    ['steal', 'coleta', 'truck', '#3fae6a', 'Roube o caminhão da coleta'], ['drive', 'caixa1', 'Encoste no caixa eletrônico da orla'], ['hold', 'caixa1', 6, 'Prenda a corrente e arranque'], ['stars', 2], ['escape', 'Despiste a polícia'], ['drive', 'penhor', 'Leve o caixa ao Tito'],
    cut('penhor', 'epic', 'T:Trouxe o caixa inteiro? Era para abrir lá!', 'L:Você falou puxar.'),
    ['money', 2200],
  ] },
  { act: 'ATO I — SEM UM TOSTÃO', name: 'Carro de gerente', at: 'oficina', steps: [
    cut('oficina', 'calm', 'Z:Cliente quer o esportivo do gerente do Banco Brandt.', 'L:Gerente de banco não anda de ônibus?', 'Z:A partir de hoje anda.'),
    ['steal', 'banco', 'sport', '#f4f4f2', 'Roube o esportivo branco no Banco Brandt'], ['stars', 1], ['timer', 150], ['drive', 'oficina', 'Leve o esportivo ao Zé'], ['endtimer'], ['escape', 'Despiste a polícia'], ['go', 'oficina', 'Volte à oficina'],
    cut('oficina', 'calm', 'Z:No porta-luvas: um crachá do banco e um papel com números.', 'L:Guarda.', 'Z:Guardar prova de crime é crime.', 'L:Então guarda com cuidado.'),
    ['money', 1500],
  ] },
  { act: 'ATO II — O PONTO', name: 'O chapéu do jacaré', at: 'rato', steps: [
    cut('rato', 'tense', 'R:Me roubaram! A turma do Kenji levou o estoque e o chapéu do Doutor.', 'L:O jacaré usa chapéu?', 'R:Usava!'),
    ['go', 'cli3', 'Vá ao galpão do Kenji'], // GALPÃO
    cut('cli3', 'tense', 'J:Quem é esse?', 'L:Assistência técnica.', 'J:Pega ele!'),
    ['fight', 'cli3', 3, 'Derrube os capangas do Kenji'], ['act', 'cli3', 'Pegar as caixas', 'Pegue o estoque'], ['stock', 8], ['go', 'rato', 'Volte ao Rato'],
    cut('rato', 'calm', 'R:Cadê o chapéu?', 'L:Trouxe o videogame deles.', 'R:... Aceito.'),
  ] },
  { act: 'ATO II — O PONTO', name: 'O ponto é nosso', at: 'rato', steps: [
    cut('rato', 'calm', 'R:O ponto do Kenji tá sem dono.', 'L:Tava.'),
    ['sell', 6, 'Venda 6 pacotes no ponto novo'], ['go', 'clube', 'Passe no Clube Maré'],
    cut('clube', 'tense', 'B:Todo mundo fala de um marinheiro vendendo na orla.', 'L:Falando bem?', 'B:Falando alto.', 'J:Marinheiro! Meu videogame!', 'L:Vem buscar.', 'J:Vou buscar um reforço. Fica aí.'),
    ['money', 500],
  ] },
  { act: 'ATO II — O PONTO', name: 'Pega o Kenji', at: 'clube', steps: [
    cut('clube', 'tense', 'B:Ele foi por ali. Se chegar no reforço, você vira peixe.'),
    ['car', 'Arrume um carro'], ['chase', 'clube', 'sport', '#e0447f', 4, 'Bata no carro do Kenji'],
    cut('alvo', 'tense', 'J:Tá bom! O ponto é seu!', 'L:E o chapéu?', 'J:... Porta-luvas.'),
    ['money', 1000],
  ] },
  { act: 'ATO II — O PONTO', name: 'Três pastéis', at: 'diner', steps: [
    cut('diner', 'sad', 'A:Senta, Vidal. Caminhão, caixa eletrônico, Brisa. Que semana.', 'L:Não sei do que tá falando.', 'A:Tenho vídeo em quatro ângulos.', 'L:Vai me prender?', 'A:Preso você não paga. Mil e quinhentos.', 'C:Amaral, você me deve três pastéis.', 'A:Põe na conta do rapaz.'),
    ['earn', 1500, 'Junte o dinheiro da propina (crimes ou bicos)'], ['go', 'delegacia', 'Vá à delegacia'], ['act', 'delegacia', 'Entregar o envelope', 'Entregue o envelope'], ['money', -1500],
    cut('delegacia', 'tense', 'A:Na porta da delegacia. Corajoso ou burro?', 'L:Você marcou aqui.', 'A:Aqui ninguém estranha dinheiro sujo. Semana que vem tem mais.', 'L:E se eu não pagar?', 'A:Viro policial honesto. Ninguém quer isso.'),
  ] },
  { act: 'ATO II — O PONTO', name: 'Entrevista de emprego', at: 'torre', steps: [
    cut('torre', 'tense', 'S:O filho do velho Vidal. Roubou meu uísque e o carro do meu Bolão.', 'K:Eu gostava daquele carro.', 'L:É demissão ou proposta?', 'S:Demissão aqui é no fundo da baía. Busca uma carga no porto, sem abrir.', 'S:Seu pai trabalhava no meu cais. Até o guindaste cair.'),
    ['car', 'Arrume um carro'], ['drive', 'porto', 'Busque a carga no Porto Brandt'], ['hold', 'porto', 6, 'Espere carregarem'], ['stars', 2], ['timer', 150], ['drive', 'torre', 'Entregue na Brandt Marítima'], ['endtimer'], ['escape', 'Despiste a polícia'], ['go', 'torre', 'Volte para receber'],
    cut('torre', 'tense', 'S:Espiou a carga?', 'L:Não.', 'S:Mentiroso. Gosto. Duas toneladas de Brisa.', 'L:E o Rato compra de quem?', 'S:De quem você acha, sócio?'),
    ['money', 1500],
  ] },
  { act: 'ATO III — GUERRA NA BAÍA', name: 'Área VIP', at: 'clube', steps: [
    cut('clube', 'calm', 'B:Festa hoje. Gente rica, nariz caro. Traz tudo.', 'L:Sua parte?', 'B:Sua amizade. E quarenta por cento.'),
    ['go', 'rato', 'Busque a mercadoria'], ['act', 'rato', 'Pegar a sacola', 'Pegue a sacola no barraco'], ['stock', 6], ['sell', 6, 'Venda 6 pacotes aos convidados'], ['go', 'clube', 'Volte ao clube para dividir'],
    cut('clube', 'tense', 'B:Léo... não fica bravo.', 'L:Quando começa assim eu fico.', 'B:O Sal paga melhor.', 'A:Mãos onde eu possa revistar os bolsos!', 'L:Você vendeu a gente.', 'B:Aluguei. Por uma noite.'),
    ['stars', 3], ['escape', 'Armaram para você: fuja'], ['go', 'casa', 'Volte para casa'],
    cut('casa', 'sad', ':A porta aberta, o sofá virado, a Nina não.', 'K:Recado do chefe: cem mil até sexta, ou ela passeia de barco sem colete.', 'L:Se encostarem nela...', 'K:Ninguém encosta. Ela mordeu o último.'),
  ] },
  { act: 'ATO III — GUERRA NA BAÍA', name: 'Conselho de guerra', at: 'diner', steps: [
    cut('diner', 'sad', 'C:Tenho quinhentos e um pastel.', 'Z:Tenho trezentos e um jogo de chave.', 'R:Tenho um jacaré.', 'L:Não vou pagar. Vou pegar o que ele ama mais que dinheiro.', 'R:A carga! Ele chora pela carga.', 'Z:Para saber a hora, só com rádio da polícia. Tem um ótimo no carro do Amaral.'),
    ['go', 'delegacia', 'Vá à delegacia'], ['steal', 'delegacia', 'sedan', '#7d6a55', 'Roube o carro do Amaral'], ['stars', 2], ['drive', 'porto', 'Vá ao porto'], ['hold', 'porto', 5, 'Escute o rádio'], ['escape', 'Despiste a polícia'], ['drive', 'oficina', 'Esconda o carro na oficina'],
  ] },
  { act: 'ATO III — GUERRA NA BAÍA', name: 'A carga do Sal', at: 'oficina', steps: [
    cut('oficina', 'tense', 'Z:O turno troca agora. Caminhão roxo, dois capangas.'),
    ['drive', 'porto', 'Vá ao porto'], ['fight', 'porto', 2, 'Derrube os capangas'], // GALPÃO
    ['steal', 'porto', 'truck', '#8d5cf0', 'Roube o caminhão roxo'], ['stars', 2], ['timer', 180], ['drive', 'rato', 'Esconda a carga no pântano'], ['endtimer'], ['escape', 'Despiste a polícia'], ['go', 'rato', 'Confira a carga'],
    cut('rato', 'calm', 'R:Quatro toneladas. Doutor, chora comigo.', 'L:Não é para vender. É para trocar.', 'R:Posso olhar forte?', 'L:Não.'),
  ] },
  { act: 'ATO III — GUERRA NA BAÍA', name: 'Troca furada', at: 'porto', steps: [
    cut('porto', 'tense', 'S:Cadê minha carga?', 'L:Cadê minha irmã?', 'S:Na cobertura. Achou que eu ia trazer?', 'K:Ele achou, chefe.', 'L:A gente não achou. Rato!', 'R:Já acendi faz dez minutos!'),
    ['stars', 1], ['escape', 'Saia no meio da fumaça'], ['drive', 'torre', 'A torre ficou vazia: vá até lá'], ['hold', 'torre', 10, 'Segure a rua enquanto a Célia abre a porta'],
  ] },
  { act: 'ATO III — GUERRA NA BAÍA', name: 'Resgate', at: 'torre', steps: [
    cut('torre', 'epic', 'C:Em 83 isso levava um minuto.', 'N:Demorou.', 'L:Trânsito.', 'N:Peguei o livro-caixa dele. E o relógio.', 'K:Mandaram atirar. Eu não vi vocês. Tenho mãe.', 'L:Entra no carro, Bolão.'),
    ['stars', 3], ['car', 'Entre num carro'], ['escape', 'Fuja com a Nina'], ['drive', 'diner', 'Leve a Nina para a lanchonete'],
    cut('diner', 'sad', 'N:Ele matou o pai, Léo. Tá no livro: "Cabo do guindaste, resolvido".', 'L:Então não é mais pelo dinheiro.', 'N:É também pelo dinheiro.'),
  ] },
  { act: 'ATO IV — O GOLPE', name: 'O plano', at: 'diner', steps: [
    cut('diner', 'calm', 'N:Tudo dele fica no cofre do Banco Brandt. Atrás de duas portas.', 'C:A de dentro eu abro no maçarico.', 'N:A de fora é senha.', 'Z:E o crachá do porta-luvas?', 'L:Guardou com cuidado?', 'Z:Na cueca.'),
    ['go', 'bancoin', 'Vá estudar o banco'], ['hold', 'bancoin', 6, 'Conte as câmeras sem chamar atenção'], ['go', 'diner', 'Leve as anotações para a Nina'], // BANCO
  ] },
  { act: 'ATO IV — O GOLPE', name: 'Ferramenta', at: 'penhor', steps: [
    cut('penhor', 'calm', 'T:Broca, maçarico, máscaras. Dois mil e quinhentos.', 'L:Você fatura em cima de assalto?', 'T:Em cima de otimismo.'),
    ['earn', 2500, 'Junte o dinheiro (vale qualquer crime)'], ['go', 'penhor', 'Pague o Tito'], ['money', -2500],
    cut('penhor', 'calm', 'T:Só sobrou máscara de pato.', 'L:Serve.', 'T:Serve e assusta. Assalto de pato ninguém esquece.'),
  ] },
  { act: 'ATO IV — O GOLPE', name: 'Carro-forte de mentira', at: 'oficina', steps: [
    cut('oficina', 'calm', 'Z:Preciso de um caminhão. O da lavanderia do hospital serve.'),
    ['steal', 'hospital', 'truck', '#b9b3a8', 'Roube o caminhão da lavanderia'], ['stars', 1], ['escape', 'Despiste a polícia'], ['drive', 'oficina', 'Leve o caminhão ao Zé'],
    cut('oficina', 'calm', 'Z:Vou pintar de carro-forte.', 'L:Dá?', 'Z:De longe dá. De perto, não olha.'),
  ] },
  { act: 'ATO IV — O GOLPE', name: 'Fogos', at: 'rato', steps: [
    cut('rato', 'calm', 'R:Dois pontos de fogos. Apertou o botão, toda viatura vai para o lado errado.', 'L:E o botão?', 'R:Tá com o Doutor. Longa história.'),
    ['drive', 'porto', 'Vá ao porto'], ['hold', 'porto', 5, 'Plante os fogos'], ['drive', 'taxi', 'Vá ao ponto de táxi'], ['hold', 'taxi', 5, 'Plante os fogos'],
  ] },
  { act: 'ATO IV — O GOLPE', name: 'O cofre', at: 'oficina', steps: [
    cut('oficina', 'epic', ':Sexta-feira. Dia de cobrança.', 'Z:Pintura fresca, não encosta.', 'N:Dinheiro, livro, saída. Nessa ordem.', 'L:Máscaras. Vamos.'),
    ['car', 'Entre no carro'], ['drive', 'banco', 'Vá ao Banco Brandt'], ['act', 'banco', 'Entrar no banco', 'Desça do carro e entre'], // BANCO daqui até as bolsas
    cut('bancoin', 'epic', 'L:Todo mundo no chão! É um assalto. De patos.', 'P:Tô na fila há uma hora!', 'V:Ninguém assalta meu turno!'),
    ['fight', 'bancoin', 3, 'Segure o segurança e os valentões'],
    cut('bancoin', 'tense', 'L:Gerente. A senha.', 'G:Eu esqueço toda semana!', 'N:Então ele anota. Procura.'),
    ['pista', 'bancoin', 0, -6, 'Olhar a mesa do gerente', 'Procure a senha na mesa do gerente'], ['pista', 'bancoin', 1, 6, 'Olhar atrás do caixa', 'Procure atrás do caixa'], ['pista', 'bancoin', 2, -3, 'Abrir o armário', 'Procure no armário do segurança'], ['code', 'bancoin', 'Digite a senha no painel'],
    cut('bancoin', 'tense', 'C:Porta um. Agora a dama.'),
    ['hold', 'bancoin', 8, 'Proteja a Célia enquanto ela corta'], ['fight', 'bancoin', 1, 'O segurança acordou'], ['hold', 'bancoin', 5, 'Encha as bolsas'], ['money', 20000], ['stars', 3],
    cut('banco', 'epic', 'Z:Os fogos acabaram! Três viaturas!', 'N:Léo... esse dinheiro não é do Sal.', 'L:É de quem?', 'N:Madame Ito.', 'C:Devolve.', 'L:Tarde.'),
    ['car', 'Entre no carro'], ['drive', 'oficina', 'Troque de carro na oficina'], ['steal', 'oficina', 'sport', '#ff4d6d', 'Pegue o esportivo limpo do Zé'], ['escape', 'Despiste todas as viaturas'],
  ] },
  { act: 'ATO V — O DONO DA CIDADE', name: 'A dona do dinheiro', at: 'torre', steps: [
    cut('torre', 'tense', 'S:Ela vai acabar com a gente.', 'M:Acabar é desperdício. Vidal: meu dinheiro, com juros, em três dias.', 'L:E se atrasar?', 'M:Pergunte pelo seu amigo do jacaré.'),
    ['drive', 'rato', 'Corra ao barraco do Rato'],
    cut('rato', 'sad', ':Barraco vazio. O jacaré, sozinho, de chapéu.', 'K:Levaram o Rato. Conheço o galpão. Já trabalhei para todo mundo.'),
  ] },
  { act: 'ATO V — O DONO DA CIDADE', name: 'Traidora útil', at: 'clube', steps: [
    cut('clube', 'tense', 'B:Voltou para se vingar?', 'L:Voltei para te alugar.', 'B:O segundo livro da Ito? Vai ter que me alcançar.'),
    ['car', 'Arrume um carro'], ['chase', 'clube', 'sport', '#8d5cf0', 4, 'Pare o carro da Bianca'],
    cut('alvo', 'calm', 'B:O Rato tá no galpão do porto. Quero vinte por cento.', 'L:Dez. E você dirige.'),
  ] },
  { act: 'ATO V — O DONO DA CIDADE', name: 'Soltem o Rato', at: 'porto', steps: [
    cut('porto', 'tense', 'K:É aqui. Quatro caras.', 'L:Só quatro?', 'K:Eu era o quinto.'),
    ['fight', 'porto', 4, 'Derrube os homens da Ito'], ['act', 'porto', 'Soltar o Rato', 'Solte o Rato'], // GALPÃO
    cut('porto', 'calm', 'R:Aguentei firme. Só contei minha vida inteira. Eles que pediram para parar.'),
    ['stars', 2], ['escape', 'Despiste a polícia'], ['go', 'diner', 'Volte para a lanchonete'],
  ] },
  { act: 'ATO V — O DONO DA CIDADE', name: 'Todo mundo', at: 'diner', steps: [
    cut('diner', 'epic', 'N:A Ito só teme perder o navio desta noite.', 'Z:São dois caminhões.', 'A:Quero participar. Pelo preço certo.', 'L:Você cobra até para trair?', 'A:Principalmente.'),
    ['steal', 'porto', 'truck', '#ffb52e', 'Roube o primeiro caminhão'], ['drive', 'rato', 'Leve ao pântano'], ['steal', 'porto', 'truck', '#2f3440', 'Roube o segundo caminhão'], ['timer', 180], ['drive', 'oficina', 'Leve à oficina antes de o navio sair'], ['endtimer'], ['stars', 3], ['escape', 'Despiste a polícia'], ['money', 5000],
  ] },
  { act: 'ATO V — O DONO DA CIDADE', name: 'Rei morto', at: 'porto', steps: [
    cut('porto', 'tense', 'N:O navio sai hoje. Ela tá no galpão com o Sal.', 'L:Então ninguém embarca.'),
    ['fight', 'porto', 4, 'Derrube a escolta'], // GALPÃO
    cut('porto', 'epic', 'M:Perdi para um marinheiro.', 'S:Madame, eu explico!'),
    ['car', 'O Sal está fugindo: pegue um carro'], ['chase', 'porto', 'sport', '#f4f4f2', 6, 'Pare o carro do Sal'],
    cut('alvo', 'sad', 'S:Você sabe quem eu sou?', 'L:Um cara sem dinheiro ao lado de um carro batido.', 'S:Seu pai também achou que me pegava.', 'N:Tá gravando, Sal.', 'A:Que cena bonita. Metade é minha.'),
    ['choice'],
  ] },
];

export const ENDINGS = [
  ['Virar o chefe', [['L', 'Amaral, seu salário agora sai de mim.'], ['A', 'Quanto?'], ['L', 'Metade. Você não tem outro emprego.'], ['N', 'Eu cuido dos números, você das caras feias.'], ['K', 'Chefe, o senhor dá carro?'], ['', 'FIM — Nasce a Vidal & Vidal. A cidade segue aberta.']], -5000],
  ['Sumir com a grana', [['L', 'A cidade é de vocês.'], ['A', 'E a minha metade?'], ['N', 'No cofre. O vazio.'], ['L', 'Célia, lanchonete nova. Zé, joelho novo.'], ['R', 'E o Doutor?'], ['L', 'Chapéu novo.'], ['', 'FIM — Ninguém deve mais nada. A cidade segue aberta.']], 0],
  ['Entregar todos ao Amaral', [['L', 'Eles são seus. A página com o seu nome fica comigo.'], ['A', 'Isso é chantagem.'], ['L', 'Aprendi com um profissional.'], ['S', 'Seu rato!'], ['R', 'Rato sou eu.'], ['', 'FIM — Sal preso, Amaral na coleira. A cidade segue aberta.']], 2000],
];

export const CHATTER = ['Levaram o caixa da orla. O caixa inteiro!', 'Sumiu um esportivo na porta do banco.', 'A Brisa subiu de preço. Tudo sobe.', 'O Amaral aceita até vale-refeição.', 'Tem um jacaré de chapéu no Sumida. Juro.', 'O Sal tá nervoso. Some da rua.', 'A Célia já foi perigosa. O pastel ainda é.', 'Meu primo trabalha no porto. Agora tem medo de caminhão.', 'Você não é o filho do Vidal?', 'Sem tempo, irmão.'];
