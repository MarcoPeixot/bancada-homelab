// Os modelos de IA do terminal: baixar, responder e conversar.
import { diz } from '../idioma.js';
import { gpus } from '../regras/montagem.js';
import { erro } from './comandos/apoio.js';
import * as S from './sistema.js';

const RESPOSTAS = [
  [
    /servidor|server/i,
    diz(
      'Um servidor é um computador que fica ligado esperando pedidos de outros computadores e respondendo a cada um. O que muda em relação ao seu notebook não é a peça, é o papel: ele não precisa de tela nem teclado, precisa ficar no ar. Quando você abre um site, um servidor recebe o pedido, busca a página e devolve. Agora é a sua máquina que faz isso: ela recebe uma pergunta e devolve texto.',
    ),
  ],
  [
    /vram|gpu|placa|mem[oó]ria|memory|graphics|\bcards?\b/i,
    diz(
      'A cada token, o modelo lê todos os seus pesos. Se eles estão na VRAM, essa leitura acontece a centenas de GB por segundo. Se uma parte fica na RAM comum, a resposta inteira passa a andar no ritmo dessa parte mais lenta.',
    ),
  ],
  [
    /docker|cont[eê]iner|container/i,
    diz(
      'Um contêiner é um programa que viaja com tudo o que precisa para rodar. Em vez de instalar dez bibliotecas no servidor, você baixa uma imagem pronta e liga. Se der errado, apaga e cria outro, sem sujar o sistema. O que não pode se perder fica em um volume, que é uma pasta fora do contêiner.',
    ),
  ],
  [
    /linux|ubuntu|distro|sistema|operating system/i,
    diz(
      'Linux é o núcleo do sistema: ele conversa com as peças e divide o processador entre os programas. Uma distribuição, como Ubuntu ou Fedora, junta esse núcleo com um instalador de programas e boas configurações de fábrica. Por isso os comandos básicos são iguais em todas, e o que muda é principalmente a forma de instalar pacotes.',
    ),
  ],
  [
    /raid|backup|c[oó]pia|disco|\b(cop(y|ies)|disks?|drives?|mirror\w*)\b/i,
    diz(
      'Espelhar discos protege contra um disco que queima, porque o outro tem os mesmos dados. Não protege contra apagar um arquivo por engano, já que o apagão é espelhado na hora. Para isso existe o backup: uma cópia separada, feita de tempos em tempos, de preferência em outro lugar.',
    ),
  ],
  [
    /nuvem|cloud|aws/i,
    diz(
      'Nuvem é usar o computador de outra empresa pela internet e pagar pelo tempo. Compensa quando o uso varia ou quando você precisa começar hoje. Para algo ligado o mês inteiro, uma máquina própria costuma sair mais barata depois de alguns meses, em troca de cuidar dela.',
    ),
  ],
  [
    /jogo|fps|gamer|\bgam(es?|ing)\b/i,
    diz(
      'Em um jogo, o processador prepara cada quadro e a placa de vídeo desenha. O mais lento dos dois define quantos quadros por segundo aparecem. Aumentar a resolução pesa só na placa, por isso em 4K quase sempre é ela que segura.',
    ),
  ],
  [
    /^(oi|ol[aá]|bom dia|boa tarde|boa noite|e a[ií]|(hi|hello|hey|good (morning|afternoon|evening))\b)/i,
    diz(
      'Oi! Estou rodando inteiro dentro da máquina que você montou, sem mandar nada para a internet. Pergunte sobre servidores, placas de vídeo, Docker, Linux, backup ou nuvem.',
    ),
  ],
  [
    /./,
    diz(
      'Recebi a sua pergunta, mas aqui dentro eu só tenho algumas respostas prontas. Pergunte sobre servidor, VRAM, Docker, Linux, backup, nuvem ou jogos. No seu computador de verdade, estes mesmos comandos dão uma conversa completa.',
    ),
  ],
];

const DICA_PRONTA = diz(
  'O texto é pronto. O simulador calcula a velocidade da sua máquina, mas não roda o modelo de verdade.',
);

/** Resposta de um modelo para uma pergunta: { texto, r, espera } ou { erro }. */
export function gerar(c, modelo, pergunta) {
  const r = S.medir(c.s, c.m, modelo);
  const parada =
    gpus(c.m).length &&
    !S.placasDaIA(c.s, c.m).length &&
    (c.s.semGpu || gpus(c.m).every(g => g.amd) || (S.caixaOllama(c.s) && c.s.driverAtivo)
      ? diz('o contêiner não está usando a placa de vídeo')
      : diz('o driver da placa de vídeo não está ativo'));
  if (!r.tps) {
    return erro(
      `Error: model requires more system memory (${(modelo.arquivo + modelo.contexto).toFixed(1)} GiB) than is available (${(modelo.arquivo + modelo.contexto - r.falta + c.m.ram.gb - 4).toFixed(1)} GiB)`,
      parada
        ? diz`A VRAM não está contando, porque ${parada}.`
        : diz(
            'O modelo não cabe na VRAM somada com a RAM. Use um modelo menor, ou uma máquina com mais memória.',
          ),
    );
  }
  const espera = c.s.carregado === modelo.tag ? 200 : Math.min(4000, r.carga * 1000);
  c.s.carregado = modelo.tag;
  return {
    r,
    espera,
    texto: RESPOSTAS.find(([q]) => q.test(pergunta))?.[1] ?? RESPOSTAS.at(-1)[1],
    lento: parada,
  };
}

export function conversar(c, modelo, pergunta, detalhes) {
  const g = gerar(c, modelo, pergunta);
  if (g.erro) return g;
  c.s.visto.conversa = true;
  const n = Math.ceil(g.texto.length / 4); // um token tem uns 4 caracteres
  return {
    saida: [
      { t: '', nl: false, ms: g.espera },
      { t: g.texto, ritmo: g.r.tps * 4 },
      ...(detalhes
        ? [
            {
              t: `\nload duration:   ${g.r.carga.toFixed(1)}s\neval count:      ${n} token(s)\neval duration:   ${(n / g.r.tps).toFixed(1)}s\neval rate:       ${g.r.tps.toFixed(2)} tokens/s`,
              c: 'tabela',
            },
          ]
        : []),
    ],
    dica:
      DICA_PRONTA + (g.lento ? diz` Está lento porque ${g.lento}. Tudo roda no processador.` : ''),
  };
}

export const baixar = x => [
  { t: 'pulling manifest', ms: 500 },
  { barra: 'pulling model', gb: x.arquivo, ms: 2500 + x.arquivo * 60 },
  { t: 'verifying sha256 digest', ms: 400 },
  { t: 'writing manifest', ms: 150 },
  { t: 'success' },
];
