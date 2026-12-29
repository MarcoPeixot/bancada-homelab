// Trilha Hardware: identificar peças e conectores, e achar a peça culpada. Só dados e regras.
import { diz } from '../idioma.js';
import { cabosDe, instalar } from '../regras/montagem.js';
import { peca } from '../regras/pecas.js';

export const montar = ids =>
  ids
    .split(' ')
    .filter(Boolean)
    .reduce((m, id) => instalar(m, peca(id)), {});

const PLACA = 'gtorre b650';
const MEIO = PLACA + ' r7600 torre d5-32';
const CHEIA = MEIO + ' nvme sata g3060 f650';

// Cada pergunta mostra algo no 3D. pega: a peça na mão; aponta: o encaixe aceso; cabo: a ponta
// solta. vista: a mesma coisa em palavras.
export const PERGUNTAS = {
  pecas: [
    {
      pega: 'r7600',
      em: PLACA,
      certa: diz('Processador'),
      outras: ['Chipset', diz('Memória RAM'), diz('SSD M.2')],
      vista: diz('Um quadradinho de metal de uns 4 cm.'),
      porque: diz(
        'A tampa de metal espalha o calor para o cooler. Embaixo ficam os contatos que encostam no soquete.',
      ),
      caderno: 'nucleos',
    },
    {
      pega: 'd5-32',
      em: PLACA + ' r7600',
      certa: diz('Memória RAM'),
      outras: [diz('SSD M.2'), diz('Placa de rede'), diz('Placa de vídeo')],
      vista: diz('Dois pentes compridos e finos, com contatos dourados na borda.'),
      porque: diz(
        'Os pentes vão em pé, em dupla. O recorte entre os contatos impede encaixar ao contrário.',
      ),
      caderno: 'ram',
    },
    {
      pega: 'nvme',
      em: PLACA,
      certa: diz('SSD M.2'),
      outras: [diz('Memória RAM'), diz('SSD SATA'), diz('Placa Wi-Fi')],
      vista: diz('Uma plaquinha do tamanho de um chiclete, deitada na placa-mãe.'),
      porque: diz(
        'Ele encaixa direto na placa-mãe, sem cabo. Os quadrados pretos são os chips que guardam os dados.',
      ),
      caderno: 'discos',
    },
    {
      pega: 'hdd',
      em: 'gtorre b650 f650',
      certa: diz('HD'),
      outras: [diz('SSD SATA'), diz('Fonte'), diz('Bateria')],
      vista: diz('Uma caixa pesada de metal, com um círculo grande na tampa.'),
      porque: diz(
        'Dentro há discos girando e uma agulha que lê. Por isso é grande, barato por terabyte e mais lento.',
      ),
      caderno: 'discos',
    },
    {
      pega: 'sata',
      em: 'gtorre b650 f650',
      certa: diz('SSD SATA'),
      outras: [diz('HD'), diz('SSD M.2'), diz('Leitor de cartão')],
      vista: diz('Uma caixinha fina e leve, com dois conectores chatos na borda.'),
      porque: diz(
        'Tem o tamanho de um disco de notebook e usa dois cabos: um de dados e um de energia.',
      ),
      caderno: 'discos',
    },
    {
      pega: 'g4060ti',
      em: PLACA + ' r7600 torre',
      certa: diz('Placa de vídeo'),
      outras: [diz('Placa de rede'), diz('Fonte'), diz('Placa-mãe')],
      vista: diz('A maior placa de encaixe, com ventoinhas e saídas de vídeo atrás.'),
      porque: diz(
        'Ela tem processador, memória e refrigeração próprios. É quase um segundo computador.',
      ),
      caderno: 'placas',
    },
    {
      pega: 'torre',
      em: PLACA + ' r7600',
      certa: diz('Cooler do processador'),
      outras: [diz('Fonte'), diz('Ventoinha do gabinete'), diz('Placa de vídeo')],
      vista: diz('Um bloco alto de lâminas de metal com uma ventoinha no meio.'),
      porque: diz(
        'Os tubos de cobre levam o calor até as lâminas, e a ventoinha empurra o ar por elas.',
      ),
      caderno: 'nucleos',
    },
    {
      pega: 'aio',
      em: PLACA + ' r7600',
      certa: diz('Water cooler'),
      outras: [diz('Cooler torre'), diz('Fonte'), diz('Placa de vídeo')],
      vista: diz('Um bloco redondo ligado por duas mangueiras a um radiador.'),
      porque: diz(
        'A bomba leva a água quente do processador até o radiador, onde as ventoinhas esfriam.',
      ),
      caderno: 'nucleos',
    },
    {
      pega: 'f850',
      em: 'gtorre',
      certa: diz('Fonte'),
      outras: [diz('HD'), diz('Nobreak'), diz('Placa de vídeo')],
      vista: diz('Uma caixa preta com grade e ventoinha, no chão do gabinete.'),
      porque: diz('Transforma os 127 ou 220 V da tomada em 12 V, que é o que as peças usam.'),
      caderno: 'fonte',
    },
    {
      pega: 'r10g',
      em: PLACA + ' r7600 torre',
      certa: diz('Placa de rede'),
      outras: [diz('Placa de vídeo'), diz('SSD M.2'), diz('Memória RAM')],
      vista: diz('Uma placa pequena com um dissipador e portas de rede na ponta.'),
      porque: diz(
        'Troca a rede de 1 ou 2,5 Gb/s da placa-mãe por uma de 10. Útil em servidor de arquivos e em cluster.',
      ),
      caderno: 'rede',
    },
    {
      pega: 'b650',
      em: 'gtorre',
      certa: diz('Placa-mãe'),
      outras: [diz('Placa de vídeo'), diz('Fonte'), diz('Placa de rede')],
      vista: diz('A placa grande, cheia de encaixes, que ocupa quase todo o fundo.'),
      porque: diz(
        'Todas as outras peças se ligam nela. O soquete dela decide qual processador você pode usar.',
      ),
      caderno: 'soquete',
    },
    {
      pega: 'box',
      em: PLACA + ' r7600',
      certa: diz('Cooler do processador'),
      outras: [diz('Ventoinha do gabinete'), diz('Fonte'), diz('Alto-falante')],
      vista: diz('Uma ventoinha redonda e baixa sobre um miolo de cobre.'),
      porque: diz(
        'É o modelo simples que vem na caixa de alguns processadores. Serve para os de até uns 65 W.',
      ),
      caderno: 'nucleos',
    },
  ],
  encaixes: [
    {
      aponta: 'cpu',
      com: 'r7600',
      em: PLACA,
      certa: diz('O processador'),
      outras: [diz('O SSD M.2'), diz('A bateria'), diz('A memória RAM')],
      pergunta: diz('O que vai neste encaixe?'),
      vista: diz('Um quadrado cheio de contatos, no alto da placa-mãe.'),
      porque: diz(
        'É o soquete. AM5, AM4 e LGA1700 têm formatos diferentes, para ninguém encaixar o processador errado.',
      ),
      caderno: 'soquete',
    },
    {
      aponta: 'ram',
      com: 'd5-32',
      em: PLACA + ' r7600',
      certa: diz('A memória RAM'),
      outras: [diz('A placa de vídeo'), diz('O SSD M.2'), diz('O cabo SATA')],
      pergunta: diz('O que vai nestes encaixes?'),
      vista: diz('Quatro ranhuras compridas ao lado do processador.'),
      porque: diz(
        'Com dois pentes, use os slots alternados, em geral o segundo e o quarto. Assim a placa lê os dois ao mesmo tempo.',
      ),
      caderno: 'ram',
    },
    {
      aponta: 'gpu1',
      com: 'g3060',
      em: MEIO,
      certa: diz('A placa de vídeo'),
      outras: [diz('A memória RAM'), diz('O HD'), diz('A fonte')],
      pergunta: diz('O que vai neste encaixe?'),
      vista: diz('Uma ranhura larga, deitada no meio da placa-mãe, com reforço de metal.'),
      porque: diz('É o PCIe x16, o mais largo. O reforço existe porque a placa de vídeo é pesada.'),
      caderno: 'placas',
    },
    {
      aponta: 'm2',
      com: 'nvme',
      em: MEIO,
      certa: diz('O SSD M.2'),
      outras: [diz('A memória RAM'), diz('O processador'), diz('A placa de rede')],
      pergunta: diz('O que vai neste encaixe?'),
      vista: diz('Um conector pequeno e baixo, com lugar para um parafuso mais adiante.'),
      porque: diz(
        'Ele fica perto do processador porque fala direto com ele, pelo PCIe. Daí vem a velocidade do NVMe.',
      ),
      caderno: 'discos',
    },
    {
      cabo: '24p',
      em: CHEIA,
      certa: diz('Energia da placa-mãe'),
      outras: [diz('Energia da placa de vídeo'), diz('Dados do SSD'), diz('Botão de ligar')],
      pergunta: diz('Que cabo é este?'),
      vista: diz('O conector mais largo de todos, com 24 pinos.'),
      porque: diz(
        'Sai da fonte e alimenta quase tudo o que está na placa-mãe. Sem ele, nada acende.',
      ),
      caderno: 'cabos',
    },
    {
      cabo: 'eps',
      em: CHEIA,
      certa: diz('Energia do processador'),
      outras: [diz('Energia da placa de vídeo'), diz('Energia do SSD'), diz('Ventoinha do cooler')],
      pergunta: diz('Que cabo é este?'),
      vista: diz('Um conector de 8 pinos no canto de cima da placa-mãe.'),
      porque: diz(
        'Parece o da placa de vídeo, mas os recortes são outros. É o cabo mais esquecido em uma primeira montagem.',
      ),
      caderno: 'cabos',
    },
    {
      cabo: 'dados-disco2',
      em: CHEIA,
      certa: diz('Dados do SSD'),
      outras: [diz('Energia do SSD'), diz('Botão de ligar'), diz('Energia da placa-mãe')],
      pergunta: diz('Que cabo é este?'),
      vista: diz('Um cabo fino e chato, com sete contatos, da placa-mãe até o disco.'),
      porque: diz('É o SATA de dados. O de energia é o mais largo, e vem da fonte.'),
      caderno: 'cabos',
    },
    {
      cabo: 'energia-disco2',
      em: CHEIA,
      certa: diz('Energia do SSD'),
      outras: [diz('Dados do SSD'), diz('Energia do processador'), diz('Ventoinha do cooler')],
      pergunta: diz('Que cabo é este?'),
      vista: diz('Um conector chato com 15 contatos, que vem da fonte até o disco.'),
      porque: diz(
        'No SATA, o conector largo é o de energia. Os dois têm um cantinho em L, para não entrar virado.',
      ),
      caderno: 'cabos',
    },
    {
      cabo: 'gpu1',
      em: CHEIA,
      certa: diz('Energia da placa de vídeo'),
      outras: [diz('Energia do processador'), diz('Energia da placa-mãe'), diz('Dados do SSD')],
      pergunta: diz('Que cabo é este?'),
      vista: diz('Um conector de 8 pinos que vai na lateral da placa de vídeo.'),
      porque: diz('O slot entrega só 75 W. O que passar disso vem por este cabo.'),
      caderno: 'cabos',
    },
    {
      cabo: 'ventoinha',
      em: CHEIA,
      certa: diz('Ventoinha do cooler'),
      outras: [diz('Botão de ligar'), diz('Energia do processador'), diz('Dados do SSD')],
      pergunta: diz('Que cabo é este?'),
      vista: diz('Um conector pequeno, de 4 pinos em linha, perto do processador.'),
      porque: diz(
        'Vai no CPU_FAN. A placa-mãe mede a rotação por ele e se recusa a seguir se a ventoinha não girar.',
      ),
      caderno: 'cabos',
    },
  ],
};

/** Sorteia n perguntas com as respostas embaralhadas. */
export function sortear(tipo, n = 8, r = Math.random) {
  const mexer = l =>
    l
      .map(x => [r(), x])
      .sort((a, b) => a[0] - b[0])
      .map(x => x[1]);
  return mexer(PERGUNTAS[tipo].map((_, i) => i))
    .slice(0, n)
    .map(i => pergunta(tipo, i, mexer([0, ...PERGUNTAS[tipo][i].outras.map((_, j) => j + 1)])));
}

/** A pergunta i com as opções nesta ordem. Os números valem nos dois idiomas. */
export function pergunta(tipo, i, ordem) {
  const q = PERGUNTAS[tipo][i];
  const todas = [q.certa, ...q.outras];
  return { ...q, i, ordem, opcoes: ordem.map(j => todas[j]) };
}

export const PASSA = 7;

const REAL = 'gtorre b650 r7600 torre d5-32 nvme g3060 f650';

// culpa: a peça ou o cabo com defeito. solto: reencaixar resolve. Senão, só uma peça nova.
export const CASOS = [
  {
    id: 'hc-fan',
    nome: diz('Desliga depois de três minutos'),
    nivel: diz('Fácil'),
    em: REAL,
    soltos: ['ventoinha'],
    culpa: 'ventoinha',
    solto: true,
    resumo: diz(
      '“Ele liga, abre tudo, e uns minutos depois apaga de repente. Se eu ligar logo em seguida, apaga ainda mais rápido.”',
    ),
    som: 'bipe',
    ligar: diz('Ligou e mostrou imagem. Em três minutos, desligou sozinho.'),
    testes: [
      [diz('Ver a temperatura na BIOS'), diz('Processador: 71 °C, subindo. 84 °C. 97 °C. Apagou.')],
      [
        diz('Olhar as ventoinhas com a máquina ligada'),
        diz('As da placa de vídeo param e voltam, o normal. A do cooler do processador não gira.'),
      ],
      [diz('Medir a fonte'), diz('12,1 V sem carga e 12,0 V com carga. Dentro do esperado.')],
      [diz('Passar o teste de memória'), diz('Não terminou: a máquina apagou antes.')],
    ],
    licao: diz(
      'Desligar por temperatura é proteção. O padrão entrega: quente, ele cai mais cedo. A ventoinha estava boa, só sem o cabo.',
    ),
    caderno: 'cabos',
  },
  {
    id: 'hc-ram',
    nome: diz('Apita e não passa daí'),
    nivel: diz('Fácil'),
    em: REAL,
    culpa: 'ram',
    solto: true,
    resumo: diz(
      '“Limpei a poeira por dentro. Agora as ventoinhas giram, a tela fica preta e ele apita três vezes.”',
    ),
    som: 'semMemoria',
    ligar: diz('Tudo gira. A tela fica preta. Três bipes longos.'),
    testes: [
      [
        diz('Ler o manual da placa-mãe'),
        diz('Três bipes longos: memória não detectada. A luz DRAM fica acesa.'),
      ],
      [diz('Medir a fonte'), diz('12,1 V. Dentro do esperado.')],
      [diz('Testar outro monitor'), diz('Também fica preto.')],
      [diz('Olhar os pentes de perto'), diz('Um dos lados está mais alto, e a trava não fechou.')],
    ],
    licao: diz(
      'Memória mal encaixada é a causa mais comum depois de uma limpeza. O pente só está no lugar quando as travas fecham com um clique.',
    ),
    caderno: 'ram',
  },
  {
    id: 'hc-fonte',
    nome: diz('Nem sinal de vida'),
    nivel: diz('Médio'),
    em: REAL,
    culpa: 'fonte',
    resumo: diz('“Caiu um raio aqui perto. Depois disso, aperto o botão e não acontece nada.”'),
    morta: true,
    ligar: diz('Nada. Nenhuma luz, nenhum som.'),
    testes: [
      [diz('Testar a tomada com um abajur'), diz('O abajur acende. A tomada está boa.')],
      [diz('Conferir a chave atrás da fonte'), diz('Está na posição ligada.')],
      [
        diz('Ligar o botão direto na placa, com uma chave de fenda'),
        diz('Também não acontece nada. O botão não é o problema.'),
      ],
      [diz('Medir a fonte fora da máquina'), diz('0 V em todos os fios. Ela nem tenta ligar.')],
    ],
    licao: diz(
      'Sem nenhuma luz, comece pela energia: tomada, chave, cabo e fonte. Um nobreak ou um filtro de linha decente protege contra a próxima.',
    ),
    caderno: 'fonte',
  },
  {
    id: 'hc-video',
    nome: diz('Liga, mas a tela fica preta'),
    nivel: diz('Médio'),
    em: REAL,
    soltos: ['gpu1'],
    culpa: 'gpu1c',
    solto: true,
    resumo: diz(
      '“Coloquei a placa de vídeo nova. Tudo gira, menos ela, e o monitor diz que não tem sinal.”',
    ),
    ligar: diz('As ventoinhas do gabinete giram. O monitor diz “sem sinal”.'),
    testes: [
      [
        diz('Pôr o monitor na saída da placa-mãe'),
        diz('Apareceu imagem. O resto da máquina está funcionando.'),
      ],
      [diz('Olhar as luzes da placa-mãe'), diz('A luz VGA fica acesa.')],
      [diz('Encostar a mão na placa de vídeo'), diz('Fria e parada, sem nenhuma luz.')],
      [diz('Medir a fonte'), diz('12,1 V, com folga de potência.')],
    ],
    licao: diz(
      'Se a imagem sai pela placa-mãe, o problema está na placa de vídeo ou no que chega até ela. Placas acima de 75 W não ligam só com o slot.',
    ),
    caderno: 'cabos',
  },
  {
    id: 'hc-disco',
    nome: diz('Nenhum sistema encontrado'),
    nivel: diz('Médio'),
    em: 'gtorre b550m r5600g box d4-16 sata f450',
    soltos: ['dados-disco'],
    culpa: 'dados-disco',
    solto: true,
    resumo: diz(
      '“Mudei o computador de mesa. Agora ele diz que não tem sistema para carregar. Perdi tudo?”',
    ),
    som: 'bipe',
    ligar: diz('Aparece a marca da placa-mãe e depois: No bootable device found.'),
    testes: [
      [diz('Abrir a BIOS'), diz('Processador e memória aparecem. A lista de discos está vazia.')],
      [
        diz('Encostar o ouvido e a mão no disco'),
        diz('É um SSD: não faz barulho. Está morno, então recebe energia.'),
      ],
      [
        diz('Ligar o disco em outro computador'),
        diz('Abriu normalmente. Os arquivos estão todos lá.'),
      ],
      [diz('Passar o teste de memória'), diz('Nenhum erro.')],
    ],
    licao: diz(
      'Disco que some da BIOS nem sempre morreu. Antes de formatar ou comprar, troque o cabo: o SATA se solta com um tranco.',
    ),
    caderno: 'discos',
  },
  {
    id: 'hc-pico',
    nome: diz('Reinicia só no meio do jogo'),
    nivel: diz('Difícil'),
    em: 'gtorre b650 r7800x3d torre d5-32 nvme g5080 f850',
    culpa: 'fonte',
    resumo: diz(
      '“Navegando, fica o dia inteiro ligado. É abrir um jogo pesado e ele reinicia, sem tela azul nem aviso.”',
    ),
    som: 'bipe',
    ligar: diz('Ligou e funciona. Ao abrir o jogo, reiniciou em 40 segundos.'),
    testes: [
      [
        diz('Ver as temperaturas durante o jogo'),
        diz('Processador a 68 °C e placa de vídeo a 64 °C. Tudo normal.'),
      ],
      [diz('Passar o teste de memória'), diz('Quatro voltas, nenhum erro.')],
      [
        diz('Medir a fonte durante o jogo'),
        diz('12,1 V parado. No jogo, cai para 11,1 V e a máquina reinicia. O mínimo é 11,4 V.'),
      ],
      [diz('Testar a placa de vídeo em outro computador'), diz('Rodou o mesmo jogo por uma hora.')],
    ],
    licao: diz(
      'Reiniciar sob carga, com temperatura boa, aponta para a energia. Uma fonte velha aguenta o dia a dia e cede nos picos.',
    ),
    caderno: 'fonte',
  },
  {
    id: 'hc-metade',
    nome: diz('Metade da memória sumiu'),
    nivel: diz('Difícil'),
    em: REAL,
    culpa: 'ram',
    resumo: diz('“Comprei 32 GB e o sistema mostra 16. Já tirei e pus de volta duas vezes.”'),
    som: 'bipe',
    ligar: diz('Ligou normalmente. A BIOS mostra 16 GB.'),
    testes: [
      [
        diz('Trocar os pentes de lugar'),
        diz('O pente A funciona nos dois lugares. O pente B não aparece em nenhum.'),
      ],
      [diz('Usar só o pente B'), diz('Três bipes, tela preta.')],
      [diz('Olhar os contatos dos slots'), diz('Limpos e retos.')],
      [diz('Testar outro pente no mesmo slot'), diz('Funcionou. O slot está bom.')],
    ],
    licao: diz(
      'Trocar de lugar separa peça de encaixe: se o defeito anda junto com o pente, a culpa é do pente. A garantia de memória costuma ser longa.',
    ),
    caderno: 'ram',
  },
];

/**
 * Tudo o que a pessoa pode mexer em um caso: peças e cabos. O cabo da placa de vídeo tem o mesmo
 * nome dela, então ganha um c.
 */
export function alvos(caso) {
  const m = montar(caso.em);
  return [
    ...Object.entries(m)
      .filter(([s]) => s !== 'gabinete')
      .map(([id, p]) => ({ id, nome: p.nome, preco: p.preco, peca: p })),
    ...cabosDe(m).map(c => ({
      id: m[c.id] ? c.id + 'c' : c.id,
      cabo: c.id,
      nome: diz`Cabo: ${c.nome}`,
      preco: 40,
    })),
  ];
}

/** jeito: 'reencaixar' ou 'trocar'. Trocar uma peça solta também resolve, mas custa. */
export function mexer(caso, id, jeito) {
  const a = alvos(caso).find(x => x.id === id);
  const certo = id === caso.culpa;
  const custa = jeito === 'trocar' ? a.preco : 0;
  return {
    resolveu: certo && (jeito === 'trocar' || !!caso.solto),
    custa,
    atoa: custa && (!certo || caso.solto) ? custa : 0,
  };
}

export const MISSOES_HARDWARE = [
  {
    id: 'hq-pecas',
    quiz: 'pecas',
    nome: diz('Que peça é essa?'),
    nivel: diz('Começo'),
    resumo: diz('A peça aparece na sua mão, em 3D. Diga o nome dela. Oito perguntas por rodada.'),
  },
  {
    id: 'hq-encaixes',
    quiz: 'encaixes',
    nome: diz('O que vai aqui?'),
    nivel: diz('Começo'),
    resumo: diz('Um encaixe aceso ou um cabo solto. Diga para que serve.'),
  },
  ...CASOS.map(c => ({ ...c, caso: true })),
].map(x => ({ trilha: 'hardware', ...x }));
