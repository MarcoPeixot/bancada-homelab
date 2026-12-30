// As páginas do caderno: na esquerda um desenho ou uma conta, na direita a explicação.
// Os números saem do catálogo do simulador, então mudam junto com ele.
import { lote } from '../../cluster/ia.js';
import { diz } from '../../idioma.js';
import { MODELOS } from '../../regras/desempenho.js';
import { MAC_CHIPS } from '../../regras/mac.js';
import { consumo, energiaMes, fonteMinima, instalar, preco } from '../../regras/montagem.js';
import { custoMes } from '../../regras/nuvem.js';
import { peca } from '../../regras/pecas.js';
import { DATA_PRECOS } from '../../regras/precos.js';
import {
  AZUL,
  CEU,
  CHIPS,
  CINZA,
  LARANJA,
  MATO,
  RUBRO,
  SOL,
  TINTA,
  VERDE,
  barras,
  bola,
  cx,
  lista,
  meio,
  num,
  opcoes,
  pilha,
  pinos,
  risco,
  sata,
  seta,
  svg,
  tx,
} from './desenhos.js';
import { GPUS, amdahl, caber, comparar, copiar, nomeGpu, quantizar } from './interativos.js';

const deLista = s =>
  s.split(' ').reduce((m, id) => instalar(m, peca(id)), { gabinete: peca('gtorre') });

const ALUGAR = custoMes({ regiao: 'us', tamanho: 'a10', disco: 60, horas: 8 });
const COMPRA = deLista('b650 r7600 box d5-32 nvme g3090 f850');
const LUZ_MES = energiaMes(COMPRA) / 3;
const EMPATE = preco(COMPRA) / (ALUGAR - LUZ_MES);
const EXEMPLO = { placa: {}, cpu: peca('r7800x3d'), gpu1: peca('g5080') };

export const SECOES = [
  [diz('Placa de vídeo'), SOL],
  [diz('IA local'), '#7db4ee'],
  [diz('Processador e memória'), '#f08a7e'],
  [diz('Discos e energia'), '#f5b461'],
  [diz('Linux e rede'), '#8ccba4'],
  [diz('Computação paralela'), '#c5a8e8'],
  [diz('GPU por dentro'), '#b9d66b'],
];

/**
 * s: a seção. d: a página da esquerda. x: o texto. n: o bilhete colado. ligar: o que fazer com a
 * esquerda depois de desenhada.
 */
export const PAGINAS = [
  {
    id: 'vram',
    s: 0,
    t: diz('O que é VRAM'),
    d: () =>
      opcoes(
        'modelo',
        [
          ['m8', diz('IA de 8B')],
          ['m32', diz('IA de 32B')],
          ['m70', diz('IA de 70B')],
        ],
        'm8',
      ) + '<div class="cad-vivo"></div>',
    ligar: el => {
      const f = () => {
        el.querySelector('.cad-vivo').innerHTML = caber(el.querySelector(':checked').value);
      };
      el.querySelector('.cad-op').onchange = f;
      f();
    },
    x:
      diz(
        '<p>É a memória da <mark>placa de vídeo</mark>. Fica soldada em volta do chip, e só a placa usa. A RAM do computador é outra coisa.</p>',
      ) +
      CHIPS +
      diz(
        '<p><b>Nos jogos</b>, ela guarda as texturas, os objetos 3D e a imagem que está sendo desenhada. Quanto maior a resolução, mais ela enche.</p><p><b>Na IA</b>, ela guarda o modelo inteiro e a conversa. Se não couber, o que sobra vai para a RAM, e a resposta fica muito mais lenta.</p><p>Não dá para aumentar depois da compra.</p>',
      ),
    n: diz('Para IA, olhe primeiro se cabe. Só depois olhe a velocidade.'),
  },
  {
    id: 'placas',
    s: 0,
    t: diz('O que muda de uma placa para outra'),
    d: () =>
      `<div class="cad-escolha">${['g3090', 'g5070'].map((q, i) => `<label>${i ? diz('Segunda placa, mais clara') : diz('Primeira placa')}<select id="cad-placa-${i}">${GPUS.map(g => `<option value="${g.id}"${g.id === q ? ' selected' : ''}>${nomeGpu(g)}</option>`).join('')}</select></label>`).join('')}</div><div class="cad-vivo"></div>`,
    ligar: el => {
      const s = el.querySelectorAll('select');
      const f = () => {
        el.querySelector('.cad-vivo').innerHTML = comparar(peca(s[0].value), peca(s[1].value));
      };
      s.forEach(x => {
        x.onchange = f;
      });
      f();
    },
    x: diz(
      '<p><b>VRAM</b> diz o que cabe. A <b>velocidade da VRAM</b> diz quão rápido a IA responde. O <b>chip</b> diz quantos quadros saem no jogo.</p><p>O nome é um código. Em <mark>RTX 5080</mark>, o 50 é a geração e o 80 é a categoria: 60 é intermediária, 90 é a maior. Ti, Super e XT são versões mais fortes do mesmo número.</p><p>Mais nova não é sempre melhor para tudo. Placa grande de geração antiga costuma ter mais VRAM que a média nova.</p>',
    ),
    n: diz('Compare a 3090 com a 5070: quase iguais no jogo, mas a 3090 tem o dobro de VRAM.'),
  },
  {
    id: 'gpucpu',
    s: 0,
    t: diz('Processador e placa de vídeo'),
    d: () =>
      svg(
        430,
        diz(
          'O processador tem poucos núcleos grandes, a placa de vídeo tem milhares de núcleos pequenos',
        ),
        meio(125, 34, diz('Processador (CPU)'), { t: 25 }),
        cx(20, 55, 210, 210, '#f4f7fb'),
        lista(
          8,
          i =>
            cx(38 + (i % 2) * 92, 70 + (i >> 1) * 48, 80, 36, CEU) +
            meio(79 + (i % 2) * 92, 95 + (i >> 1) * 48, diz('núcleo'), { t: 20 }),
        ),
        meio(395, 34, diz('Placa de vídeo (GPU)'), { t: 25 }),
        cx(290, 55, 210, 210, '#f4f7fb'),
        lista(
          256,
          i =>
            `<rect x="${300 + (i % 16) * 12.2}" y="${64 + (i >> 4) * 12.2}" width="8.6" height="8.6" rx="1.5" fill="${i % 7 ? SOL : LARANJA}"/>`,
        ),
        meio(125, 300, diz('8 núcleos fortes'), { t: 23 }),
        meio(395, 300, diz('milhares de núcleos simples'), { t: 23 }),
        meio(125, 330, '(Ryzen 7 7800X3D)', { t: 20 }),
        meio(395, 330, diz('(21.760 na RTX 5090)'), { t: 20 }),
        meio(125, 385, diz('uma conta difícil'), { c: AZUL }),
        meio(125, 411, diz('depois da outra'), { c: AZUL }),
        meio(395, 385, diz('a mesma conta fácil'), { c: RUBRO }),
        meio(395, 411, diz('em tudo ao mesmo tempo'), { c: RUBRO }),
      ),
    x: diz(
      '<p>O processador é como <mark>oito especialistas</mark>: cada um resolve qualquer problema, um atrás do outro.</p><p>A placa de vídeo é como um estádio cheio de gente com calculadora. Cada pessoa faz pouco, mas todas fazem juntas.</p><p>Uma tela 4K tem 8 milhões de pontos, e cada quadro pede contas em todos eles. Uma rede neural faz bilhões de multiplicações por palavra. É trabalho para o estádio.</p><p><b>Vídeo integrado</b> é uma placa de vídeo pequena dentro do processador, que usa a RAM comum.</p>',
    ),
    n: diz(
      'Site, banco de dados e arquivos não precisam de placa de vídeo. Os objetivos de On-premise saem sem ela.',
    ),
  },
  {
    id: 'banda',
    s: 0,
    t: diz('Largura de banda'),
    d: () => {
      const l = [
        [diz('RAM DDR4'), 51],
        [diz('RAM DDR5'), 83],
        ['Mac mini M6', MAC_CHIPS[0].banda(16)],
        ['Mac mini M5 Pro', MAC_CHIPS[1].banda()],
        ['RTX 3060', peca('g3060').banda],
        ['RTX 3090', peca('g3090').banda],
        ['RTX 5090', peca('g5090').banda],
      ];
      return (
        diz('<p class="cad-conta">Gigabytes por segundo, e quanto isso dá em um modelo de 8B</p>') +
        barras(
          l.map(([n, b], i) => [
            n,
            b / 1792,
            `${num(b)} GB/s`,
            i < 2 ? RUBRO : i < 4 ? LARANJA : MATO,
            '',
            `${num((0.6 * b) / MODELOS.m8.arquivo)} tokens/s`,
          ]),
        )
      );
    },
    x: diz(
      `<p>É quantos gigabytes a memória entrega por segundo. Pense na <mark>grossura do cano</mark>, não no tamanho da caixa d’água.</p><p>Para escrever cada pedacinho de texto, a IA lê o modelo inteiro na memória. Então dá para prever a velocidade:</p><p class="cad-formula">velocidade ≈ banda ÷ tamanho do modelo</p><p>Na prática sai de 60% a 80% disso. Aqui, a conta usa 60%. Modelos <b>MoE</b> leem só uma parte a cada token: correm mais, mas precisam caber inteiros.</p>`,
    ),
    n: diz(
      'O Mac mini usa uma memória só para tudo, e ela é mais rápida que a RAM comum. Por isso ele serve para IA sem placa de vídeo.',
    ),
  },
  {
    id: 'quadros',
    s: 0,
    t: diz('Quadros por segundo e gargalo'),
    d: () =>
      svg(
        400,
        diz('Quanto dura um quadro a 30, 60 e 120 por segundo'),
        meio(260, 30, diz('o que cabe em um décimo de segundo'), { t: 22 }),
        [
          [30, CEU],
          [60, SOL],
          [120, LARANJA],
        ].map(([f, cor], k) => {
          const w = 500 / (f / 10);
          const y = 62 + k * 112;
          return (
            tx(10, y + 14, `${f} fps`, { t: 25 }) +
            tx(510, y + 14, diz`${num(1000 / f, 1)} ms por quadro`, { a: 'end' }) +
            lista(f / 10, i => cx(10 + i * w, y + 26, w - 8, 44, cor, { r: 3 }))
          );
        }),
      ),
    x: diz(
      '<p>Cada quadro é um desenho novo da tela. A 60 por segundo, a máquina tem <mark>16,7 milésimos</mark> para fazer cada um.</p><p>O processador decide o que acontece no jogo. A placa de vídeo pinta. Quem demora mais segura o outro: esse é o <b>gargalo</b>, e sempre existe um.</p><p>Subir a resolução pesa na placa de vídeo. Muitos personagens e física pesam no processador.</p><p>O monitor também limita: um de 60 Hz mostra 60 quadros por segundo, mesmo que o PC faça 200.</p>',
    ),
    n: diz('Na partida, mude de 120 para 30 quadros no Treino de mira e sinta a diferença na mão.'),
  },

  {
    id: 'token',
    s: 1,
    t: diz('Modelo, parâmetro e token'),
    d: () =>
      svg(
        430,
        diz('O texto vira tokens, passa pelo modelo e sai a chance de cada próximo pedaço'),
        tx(10, 30, diz('o texto vira pedaços:')),
        (() => {
          let x = 10;
          return [diz('Meu'), ' serv', diz('idor'), diz(' está')]
            .map((s, i) => {
              const w = s.trim().length * 13 + 34;
              const r =
                cx(x, 48, w, 44, [CEU, SOL, SOL, CEU][i]) +
                meio(x + w / 2, 77, s.trim(), { t: 23 });
              x += w + 10;
              return r;
            })
            .join('');
        })(),
        seta(200, 104, 200, 142),
        cx(60, 150, 290, 92, '#f4f7fb'),
        lista(
          48,
          i =>
            `<circle cx="${82 + (i % 12) * 22.5}" cy="${168 + Math.floor(i / 12) * 19}" r="4.4" fill="${[AZUL, RUBRO, '#8fa1b5'][(i * 7) % 3]}"/>`,
        ),
        tx(366, 188, diz('8 bilhões')),
        tx(366, 214, diz('de números')),
        seta(200, 254, 200, 292),
        tx(10, 322, diz('e sai a chance de cada próximo:')),
        [
          [diz('ligado'), 0.58],
          [diz('lento'), 0.24],
          [diz('parado'), 0.11],
        ].map(
          ([s, p], i) =>
            tx(10, 354 + i * 30, s) +
            cx(92, 338 + i * 30, 380 * p, 18, i ? CINZA : MATO, { l: 1.8, r: 2 }) +
            tx(106 + 380 * p, 354 + i * 30, `${num(p * 100)}%`, { t: 20 }),
        ),
      ),
    x: diz(
      '<p>Um <b>modelo</b> é um arquivo cheio de números. Cada número é um <b>parâmetro</b>, também chamado de peso. O <mark>B é de bilhão</mark>: 8B tem 8 bilhões deles.</p><p><b>Token</b> é um pedaço de palavra. A IA não lê letras, lê tokens.</p><p>Ela escreve um token por vez: calcula a chance de cada próximo, escolhe um e recomeça com ele no fim do texto. Por isso a velocidade se mede em tokens por segundo.</p><p>Uns 10 por segundo já é mais rápido do que a gente lê.</p>',
    ),
    n: diz('As porcentagens do desenho são um exemplo inventado, para mostrar a ideia.'),
  },
  {
    id: 'quant',
    s: 1,
    t: diz('Quantização'),
    d: () =>
      opcoes(
        'bits',
        [
          ['16', '16 bits'],
          ['8', '8 bits'],
          ['4', '4 bits'],
        ],
        '4',
      ) + '<div class="cad-vivo"></div>',
    ligar: el => {
      const f = () => {
        el.querySelector('.cad-vivo').innerHTML = quantizar(+el.querySelector(':checked').value);
      };
      el.querySelector('.cad-op').onchange = f;
      f();
    },
    x: diz(
      '<p>É <mark>arredondar os números</mark> do modelo para o arquivo ficar menor, como guardar 0,6 no lugar de 0,62.</p><p>Os modelos costumam nascer com 16 bits por parâmetro. Com 4 bits, o arquivo cai para menos de um terço, e a resposta muda pouco. Abaixo disso a qualidade cai rápido.</p><p>No nome do arquivo aparece algo como <b>Q4_K_M</b>: 4 bits na maior parte, e mais bits nas partes sensíveis.</p>',
    ),
    n: diz(
      'Os modelos daqui são todos de 4 bits. É o que o Ollama costuma baixar se você não pedir outro.',
    ),
  },
  {
    id: 'contexto',
    s: 1,
    t: diz('Contexto: a memória da conversa'),
    d: () =>
      svg(
        420,
        diz('A janela de contexto mostra só a parte mais nova da conversa'),
        `<g opacity=".4">${cx(60, 14, 270, 34, CINZA)}${tx(74, 39, diz('oi, meu nome é Ana'))}${cx(190, 60, 270, 34, CINZA)}${tx(204, 85, diz('oi, Ana!'))}</g>`,
        tx(346, 36, diz('já saiu'), { c: RUBRO }),
        cx(28, 112, 464, 214, '#eef5fd', { l: 4, c: AZUL }),
        cx(60, 128, 300, 38, '#fff'),
        tx(74, 154, diz('o site caiu, e agora?')),
        cx(160, 180, 300, 38, SOL),
        tx(174, 206, diz('veja o log do nginx')),
        cx(60, 232, 300, 38, '#fff'),
        tx(74, 258, diz('deu “permission denied”')),
        cx(160, 284, 170, 34, SOL),
        tx(174, 308, diz('então confira…'), { t: 20 }),
        meio(260, 362, diz('a janela: tudo o que ela enxerga agora'), { c: AZUL, t: 23 }),
        meio(260, 396, diz('como é meu nome? — não sei'), { c: RUBRO }),
      ),
    x: diz`<p>Contexto é <mark>tudo o que a IA enxerga de uma vez</mark>: as instruções, a conversa e a resposta que ela está escrevendo.</p><p>Mede-se em tokens. Uns 8 mil dão perto de dez páginas. Quando enche, o começo sai da janela, e ela esquece mesmo.</p><p>A IA não aprende com a conversa. O que parece memória é o texto inteiro sendo mandado de novo a cada pergunta.</p><p>Contexto ocupa VRAM: no modelo de 8B, 8 mil tokens pedem ${num(MODELOS.m8.contexto, 1)} GB.</p>`,
    n: diz(
      'O modelo cabe justo e trava em conversa longa? O contexto passou da VRAM. Diminua um ou outro.',
    ),
  },

  {
    id: 'nucleos',
    s: 2,
    t: diz('Núcleos, threads e GHz'),
    d: () =>
      svg(
        420,
        diz('Quatro núcleos com duas filas cada um, atendendo tarefas'),
        meio(260, 30, diz('4 núcleos, 8 threads'), { t: 25 }),
        lista(4, k => {
          const y = 52 + k * 86;
          return (
            cx(10, y, 96, 70, CEU) +
            meio(58, y + 42, diz`núcleo ${k + 1}`) +
            lista(
              2,
              j =>
                risco(
                  [
                    [118, y + 18 + j * 34],
                    [505, y + 18 + j * 34],
                  ],
                  { c: '#8fa1b5', l: 1.8 },
                ) +
                lista(5, i => {
                  const x = 126 + i * 76 + ((k * 31 + j * 47 + i * 13) % 22);
                  const w = 34 + ((k * 17 + j * 29 + i * 23) % 26);
                  return cx(
                    x,
                    y + 5 + j * 34,
                    w,
                    24,
                    [SOL, MATO, LARANJA, '#f08a7e'][(k + j * 2 + i) % 4],
                    { l: 1.6, r: 3 },
                  );
                }),
            )
          );
        }),
        tx(118, 408, diz('o tempo passa')),
        seta(236, 402, 300, 402),
      ),
    x: diz(
      '<p><b>Núcleo</b> é quem trabalha. Um processador de 8 núcleos faz oito coisas de verdade ao mesmo tempo.</p><p><b>Thread</b> é uma fila de tarefas. Muitos núcleos atendem <mark>duas filas</mark>: quando uma espera a memória, ele adianta a outra. Rende mais, mas não dobra.</p><p><b>GHz</b> são as batidas por segundo. 5 GHz são 5 bilhões. Só dá para comparar GHz dentro da mesma família.</p><p>Jogos aproveitam de 6 a 8 núcleos. Servidor com muita gente aproveita bem mais.</p>',
    ),
    n: diz('No terminal, digite nproc: ele conta as threads que você pode usar, não os núcleos.'),
  },
  {
    id: 'soquete',
    s: 2,
    t: diz('Soquete: quem encaixa em quem'),
    d: () =>
      svg(
        430,
        diz('No AM4 os pinos ficam no processador, no AM5 ficam na placa-mãe'),
        [
          ['AM4', 0, diz('pinos no processador'), diz('furos na placa')],
          ['AM5', 270, diz('processador liso'), diz('pinos na placa')],
        ].map(
          ([n, x, a, b], k) =>
            meio(x + 125, 32, n, { t: 28 }) +
            cx(x + 65, 58, 120, 26, CINZA) +
            cx(x + 35, 84, 180, 20, k ? '#26303d' : MATO) +
            (k
              ? lista(
                  14,
                  i =>
                    `<rect x="${x + 44 + i * 12}" y="106" width="7" height="5" fill="${LARANJA}"/>`,
                )
              : lista(
                  14,
                  i =>
                    `<path d="M${x + 47 + i * 12} 106v20" stroke="${LARANJA}" stroke-width="3.4"/>`,
                )) +
            seta(x + 125, 150, x + 125, 184, { c: RUBRO }) +
            (k
              ? lista(
                  14,
                  i =>
                    `<path d="M${x + 47 + i * 12} 218v-16l5 -6" stroke="${LARANJA}" stroke-width="3" fill="none"/>`,
                )
              : '') +
            cx(x + 25, 218, 200, 34, k ? '#f4f7fb' : '#fff') +
            (k
              ? ''
              : lista(
                  14,
                  i =>
                    `<rect x="${x + 44 + i * 12}" y="219" width="6" height="22" fill="#26303d"/>`,
                )) +
            cx(x + 5, 252, 240, 16, MATO) +
            meio(x + 125, 304, a) +
            meio(x + 125, 330, b),
        ),
        risco(
          [
            [260, 50],
            [260, 335],
          ],
          { c: '#8fa1b5', l: 1.6 },
        ),
        meio(125, 376, diz('memória DDR4'), { t: 24, c: AZUL }),
        meio(395, 376, diz('memória DDR5'), { t: 24, c: AZUL }),
        meio(260, 414, diz('não existe adaptador entre os dois'), { c: RUBRO }),
      ),
    x: diz(
      '<p>Soquete é o encaixe do processador na placa-mãe. <mark>O nome tem de ser igual</mark> nos dois, senão nem entra. E só o nome não garante: veja no site da placa a lista de processadores, porque às vezes falta atualizar a <b>BIOS</b>.</p><p>No AM4 os pinos estão no processador. No AM5 eles estão na placa. É o lado que não pode entortar.</p><p>A memória também segue a placa: DDR4 e DDR5 têm o corte em lugares diferentes, então uma não entra no lugar da outra.</p><p>Por isso a placa-mãe é a primeira escolha: ela decide o resto.</p>',
    ),
    n: diz(
      'Um triângulo dourado no canto do processador mostra o lado certo. Ele deve cair sozinho no lugar, sem força.',
    ),
  },
  {
    id: 'ram',
    s: 2,
    t: diz('RAM, VRAM e disco'),
    d: () => {
      const gb = MODELOS.m32.arquivo;
      const l = [
        [diz('HD'), peca('hdd').mbs / 1000],
        [diz('SSD SATA'), peca('sata').mbs / 1000],
        [diz('SSD NVMe'), peca('nvme').mbs / 1000],
        [diz('RAM DDR5'), peca('d5-32').banda],
        [diz('VRAM da 3090'), peca('g3090').banda],
      ];
      return (
        diz`<p class="cad-conta">Tempo para ler um arquivo de <mark>${num(gb, 1)} GB</mark></p>` +
        barras(
          l.map(([n, v], i) => [
            n,
            gb / v / 110,
            gb / v < 1 ? `${num((gb / v) * 1000)} ms` : `${num(gb / v, 1)} s`,
            i < 3 ? LARANJA : i < 4 ? AZUL : MATO,
          ]),
        ) +
        svg(
          170,
          diz('Disco é a gaveta, RAM é a mesa'),
          cx(10, 30, 130, 110, LARANJA),
          risco([
            [10, 84],
            [140, 84],
          ]),
          bola(75, 58, 6, '#fff'),
          bola(75, 112, 6, '#fff'),
          meio(75, 164, diz('disco: a gaveta')),
          seta(156, 84, 206, 84),
          cx(220, 78, 130, 14, AZUL),
          risco([
            [234, 92],
            [234, 140],
          ]),
          risco([
            [336, 92],
            [336, 140],
          ]),
          cx(246, 54, 34, 22, '#fff'),
          cx(290, 48, 40, 28, SOL),
          meio(285, 164, diz('RAM: a mesa')),
          seta(364, 84, 408, 84),
          cx(420, 60, 84, 60, MATO),
          bola(462, 90, 20, '#fff'),
          meio(462, 164, 'VRAM'),
        )
      );
    },
    x: diz(
      '<p>O <b>disco</b> é a gaveta: guarda tudo, e continua lá sem energia. A <b>RAM</b> é a mesa: só o que está em uso, e <mark>esvazia ao desligar</mark>. A <b>VRAM</b> é a mesa da placa de vídeo.</p><p>Abrir um programa é tirar da gaveta e pôr na mesa. Mesa cheia, o sistema usa o disco no lugar da RAM. Isso é o <b>swap</b>, e tudo fica lento.</p><p>Dois pentes iguais, um em cada canal, são lidos ao mesmo tempo. É o <b>dual channel</b>: dobra a banda da memória, não a velocidade do PC.</p>',
    ),
    n: diz('No terminal, free -h mostra a RAM e o swap, e df -h mostra o espaço livre nos discos.'),
  },

  {
    id: 'discos',
    s: 3,
    t: diz('HD, SSD e NVMe'),
    d: () =>
      svg(
        440,
        diz('Um HD com prato e braço, um SSD SATA e um SSD NVMe'),
        cx(10, 20, 170, 220, CINZA),
        bola(95, 112, 70, '#f4f7fb'),
        bola(95, 112, 16, '#fff'),
        risco(
          [
            [158, 214],
            [122, 128],
          ],
          { l: 7, c: '#5a6779' },
        ),
        bola(158, 214, 9, SOL),
        meio(95, 274, diz('HD'), { t: 26 }),
        meio(95, 302, `${num(peca('hdd').mbs)} MB/s`, { c: RUBRO }),
        cx(215, 60, 120, 160, AZUL),
        meio(276, 146, 'SSD', { t: 32, c: '#fff' }),
        lista(7, i => `<rect x="${238 + i * 11}" y="213" width="6" height="8" fill="${SOL}"/>`),
        meio(275, 274, diz('SSD SATA'), { t: 26 }),
        meio(275, 302, `${num(peca('sata').mbs)} MB/s`, { c: RUBRO }),
        cx(410, 40, 50, 180, '#26303d'),
        lista(3, i => cx(418, 58 + i * 48, 34, 34, '#5a6779', { l: 1.6 })),
        lista(6, i => `<rect x="${414 + i * 8}" y="212" width="5" height="9" fill="${SOL}"/>`),
        meio(435, 274, 'NVMe', { t: 26 }),
        meio(435, 302, `${num(peca('nvme').mbs)} MB/s`, { c: RUBRO }),
        meio(95, 350, diz('tem peça que gira')),
        meio(275, 350, diz('usa dois cabos')),
        meio(435, 350, diz('vai direto na placa')),
        meio(95, 378, diz('barato por TB')),
        meio(275, 378, diz('silencioso')),
        meio(435, 378, diz('o mais rápido')),
      ),
    x: diz(
      '<p><b>HD</b> tem um disco girando e um braço que procura os dados. Barato para guardar muito, ruim para o sistema.</p><p><b>SSD</b> guarda em chips, sem nada que se mexa. É a troca que <mark>mais se sente</mark> em um PC velho.</p><p><b>SATA</b> é o cabo antigo, que na prática para em 550 MB/s. <b>NVMe</b> fala por PCIe, a mesma via da placa de vídeo, quase sempre pelo encaixe M.2.</p><p>Cuidado: M.2 é só o formato. Existe M.2 que por dentro é SATA.</p>',
    ),
    n: diz('Uma boa combinação: sistema no NVMe, fotos e cópias nos HDs.'),
  },
  {
    id: 'raid',
    s: 3,
    t: diz('RAID não é backup'),
    d: () => {
      const hd = (x, y, cor, s) => cx(x, y, 92, 66, cor) + meio(x + 47, y + 41, s, { t: 20 });
      return svg(
        440,
        diz('Em RAID 1, um disco queimado não perde nada, mas um arquivo apagado some dos dois'),
        tx(10, 30, diz('um disco queimou:'), { t: 24 }),
        hd(20, 50, CINZA, diz('fotos')),
        hd(130, 50, MATO, diz('fotos')),
        risco(
          [
            [18, 46],
            [114, 120],
          ],
          { c: RUBRO, l: 6 },
        ),
        risco(
          [
            [114, 46],
            [18, 120],
          ],
          { c: RUBRO, l: 6 },
        ),
        seta(240, 84, 290, 84),
        tx(304, 80, diz('continua no ar'), { c: VERDE, t: 23 }),
        tx(304, 106, diz('troque o disco'), { c: VERDE }),
        risco(
          [
            [10, 146],
            [510, 146],
          ],
          { c: '#8fa1b5', l: 1.6 },
        ),
        tx(10, 184, diz('alguém apagou as fotos:'), { t: 24 }),
        hd(20, 204, '#fff', diz('vazio')),
        hd(130, 204, '#fff', diz('vazio')),
        seta(240, 238, 290, 238),
        tx(304, 234, diz('sumiu dos dois'), { c: RUBRO, t: 23 }),
        tx(304, 260, diz('na mesma hora'), { c: RUBRO }),
        risco(
          [
            [10, 300],
            [510, 300],
          ],
          { c: '#8fa1b5', l: 1.6 },
        ),
        [
          ['3', diz('cópias')],
          ['2', diz('tipos de mídia')],
          ['1', diz('fora de casa')],
        ].map(
          ([n, s], i) =>
            bola(60 + i * 180, 356, 28, SOL) +
            meio(60 + i * 180, 367, n, { t: 32 }) +
            meio(60 + i * 180, 420, s, { t: 22 }),
        ),
      );
    },
    x: diz(
      '<p><b>RAID 1</b> grava tudo em dois discos ao mesmo tempo. Se um queima, o outro segura, e ninguém percebe.</p><p>Só que ele copia <mark>o erro também</mark>. Apagou sem querer, pegou vírus ou o programa estragou o arquivo: os dois discos ficam iguais, e errados.</p><p><b>Backup</b> é outra cópia, de antes, em outro lugar.</p><p>A regra é 3-2-1: três cópias, contando a original, em dois tipos de mídia, uma delas fora de casa.</p>',
    ),
    n: diz('Backup que nunca foi restaurado não conta. Teste a volta.'),
  },
  {
    id: 'cabos',
    s: 3,
    t: diz('Cada cabo e os seus pinos'),
    d: () =>
      svg(
        500,
        diz('Os conectores de energia e de dados vistos de frente'),
        pinos(20, 30, 12, 2, 22, '#fff'),
        tx(316, 54, diz('24 pinos')),
        tx(316, 80, diz('placa-mãe'), { c: AZUL }),
        pinos(20, 124, 4, 2, 22, '#fff'),
        tx(136, 148, diz('4+4 pinos')),
        tx(136, 174, diz('processador'), { c: AZUL }),
        pinos(286, 124, 4, 2, 22, '#5a6779'),
        tx(402, 148, diz('6+2 pinos')),
        tx(402, 174, diz('vídeo'), { c: AZUL }),
        pinos(20, 222, 6, 2, 17, '#5a6779', true),
        tx(152, 244, diz('12V-2x6, de 16 pinos')),
        tx(152, 270, diz('placas novas, até 600 W'), { c: AZUL }),
        sata(20, 312, 170, 15),
        tx(210, 326, diz('energia SATA')),
        tx(210, 352, diz('15 contatos'), { c: AZUL }),
        sata(20, 378, 92, 7),
        tx(210, 392, diz('dados SATA')),
        tx(210, 418, diz('7 contatos, é o fininho'), { c: AZUL }),
        meio(260, 472, diz('o plugue só entra de um lado'), { c: RUBRO, t: 24 }),
      ),
    x: diz(
      '<p>Cada pino da tomada entra em uma célula do plugue. A <b>trava</b> do lado faz clique quando chegou no fundo. <mark>Sem clique, não encaixou</mark>, e contato ruim esquenta.</p><p>O do processador (4+4) e o da placa de vídeo (6+2) têm 8 pinos e parecem iguais. Não são: a ordem dos fios é invertida. Se não entra, não force.</p><p>O slot da placa entrega 75 W. Cada cabo de 8 pinos soma até 150 W.</p>',
    ),
    n: diz(
      'Fonte modular: use só os cabos que vieram com ela. O lado da fonte muda de marca para marca e pode queimar tudo.',
    ),
  },
  {
    id: 'fonte',
    s: 3,
    t: diz('Watts e a folga da fonte'),
    d: () => {
      const c = consumo(EXEMPLO);
      const f = fonteMinima(EXEMPLO);
      const Y = w => 380 - w * 0.4;
      const faixa = (de, ate, cor, s) =>
        cx(60, Y(ate), 150, Y(de) - Y(ate), cor, { r: 2 }) + tx(228, (Y(de) + Y(ate)) / 2 + 7, s);
      return svg(
        430,
        diz`As peças somam ${c} watts, e a fonte certa tem uns 40% a mais`,
        risco([
          [50, 380],
          [500, 380],
        ]),
        faixa(0, 60, CINZA, diz('placa, memória e discos: 60 W')),
        faixa(60, 60 + EXEMPLO.cpu.watts, CEU, diz`processador: ${EXEMPLO.cpu.watts} W`),
        faixa(60 + EXEMPLO.cpu.watts, c, MATO, diz`placa de vídeo: ${EXEMPLO.gpu1.watts} W`),
        `<rect x="60" y="${Y(f)}" width="150" height="${Y(c) - Y(f)}" fill="none" stroke="${RUBRO}" stroke-width="2.4" stroke-dasharray="9 7"/>`,
        tx(228, (Y(c) + Y(f)) / 2 + 7, diz('folga para os picos: 40%'), { c: RUBRO }),
        risco(
          [
            [50, Y(850)],
            [230, Y(850)],
          ],
          { l: 4 },
        ),
        tx(240, Y(850) + 7, diz('fonte de 850 W'), { t: 24 }),
        meio(135, 412, diz`soma: ${c} W`, { t: 23 }),
        tx(260, 412, diz`${c} × 1,4 = ${f} W`, { t: 23, c: AZUL }),
      );
    },
    x: diz`<p>Watt é o ritmo do gasto de energia. Some tudo e <mark>deixe uns 40% de folga</mark>: a placa de vídeo tem picos bem acima da média, e fonte no limite esquenta e desliga.</p><p>Fonte grande não gasta mais luz. Ela só entrega o que o PC pede.</p><p><b>80 Plus</b> mede o desperdício. Uma Gold aproveita perto de 90% do que tira da tomada. O resto vira calor.</p><p>Em servidor ligado o mês inteiro, watt vira conta. O PC do desenho custaria uns R$ ${num(energiaMes(EXEMPLO))} por mês.</p>`,
    n: diz('Conta: 40% da carga, kWh a R$ 1. É a mediana da ANEEL, R$ 0,81, mais uns impostos.'),
  },

  {
    id: 'linux',
    s: 4,
    t: diz('Kernel, distro e shell'),
    d: () =>
      svg(
        430,
        diz('Camadas: peças, kernel, programas da distro, shell e você'),
        [
          [diz('as peças da máquina'), CINZA],
          [diz('kernel: conversa com as peças'), LARANJA],
          [diz('programas da distro'), CEU],
          [diz('shell: entende o que você digita'), SOL],
        ].map(
          ([s, cor], i) =>
            cx(30, 316 - i * 70, 460, 56, cor) + meio(260, 351 - i * 70, s, { t: 24 }),
        ),
        bola(260, 28, 17, '#fff'),
        risco([
          [260, 46],
          [260, 76],
        ]),
        risco([
          [236, 60],
          [284, 60],
        ]),
        tx(300, 40, diz('você')),
        seta(222, 74, 222, 100),
        meio(260, 414, diz('cada camada só fala com a vizinha')),
      ),
    x: diz(
      '<p><b>Linux</b>, ao pé da letra, é só o <b>kernel</b>: a parte que fala com as peças e divide memória e processador entre os programas.</p><p><b>Distro</b> é o kernel com programas prontos e <mark>um jeito de instalar mais</mark>:</p><ul><li>Ubuntu e Debian: <code>apt</code></li><li>Fedora: <code>dnf</code></li><li>Arch: <code>pacman</code></li></ul><p><b>Shell</b> é o programa que lê o comando, como o bash. <b>Terminal</b> é a janela onde ele aparece.</p>',
    ),
    n: diz(
      'Aprendeu em uma, sabe usar as outras. cd, ls e grep são iguais em todas; systemctl, em quase todas.',
    ),
  },
  {
    id: 'porta',
    s: 4,
    t: diz('IP e porta'),
    d: () =>
      svg(
        430,
        diz('O IP é o endereço do prédio, a porta é o número do apartamento'),
        cx(150, 60, 220, 300, '#f4f7fb'),
        cx(135, 38, 250, 24, AZUL),
        [
          ['22', 'SSH', MATO],
          ['80', 'site', SOL],
          ['443', diz('site com cadeado'), SOL],
          ['11434', 'Ollama', LARANJA],
        ].map(
          ([p, s, cor], i) =>
            cx(180, 80 + i * 66, 78, 48, cor) +
            meio(220, 111 + i * 66, p, { t: 25 }) +
            tx(392, 111 + i * 66, s, { t: s.length > 10 ? 20 : 21 }) +
            risco(
              [
                [262, 104 + i * 66],
                [384, 104 + i * 66],
              ],
              { c: '#8fa1b5', l: 1.6 },
            ),
        ),
        meio(260, 396, '192.168.0.10', { t: 28 }),
        tx(10, 210, diz('você')),
        seta(56, 204, 142, 204, { c: RUBRO }),
        tx(10, 420, diz('o prédio é a máquina, e a porta diz com qual programa falar'), { t: 20 }),
      ),
    x: diz(
      '<p><b>IP</b> é o endereço da máquina na rede. <b>Porta</b> é o número do <mark>apartamento</mark>: diz qual programa atende.</p><p>Cada porta tem um dono só. Dois programas na 80 dão o erro “address already in use”.</p><p><b>127.0.0.1</b> é a própria máquina: só ela consegue bater ali. <b>0.0.0.0</b> quer dizer aceitar visita de qualquer lado.</p><p><b>Firewall</b> é o porteiro. O programa pode estar em casa, e ele não deixa subir.</p>',
    ),
    n: diz(
      'sudo ss -tlnp lista quem atende em cada porta. Sem o sudo, o nome do programa pode não aparecer.',
    ),
  },
  {
    id: 'ssh',
    s: 4,
    t: diz('SSH e o par de chaves'),
    d: () =>
      svg(
        420,
        diz('A chave privada fica no seu computador e a pública no servidor'),
        cx(20, 90, 170, 110, CEU),
        cx(6, 200, 198, 16, CINZA),
        meio(105, 60, diz('seu computador'), { t: 24 }),
        bola(72, 144, 17, SOL),
        risco(
          [
            [90, 144],
            [146, 144],
            [146, 158],
          ],
          { l: 5 },
        ),
        risco(
          [
            [128, 144],
            [128, 156],
          ],
          { l: 5 },
        ),
        meio(105, 250, diz('chave privada'), { c: RUBRO, t: 23 }),
        meio(105, 278, diz('nunca sai daqui'), { c: RUBRO }),
        cx(340, 70, 150, 150, '#f4f7fb'),
        lista(
          3,
          i =>
            cx(352, 82 + i * 44, 126, 32, CINZA, { l: 1.8 }) + bola(466, 98 + i * 44, 4, MATO, 1.4),
        ),
        meio(415, 46, diz('servidor'), { t: 24 }),
        cx(395, 128, 42, 36, SOL),
        `<path d="M403 128v-11a13 13 0 0 1 26 0v11" fill="none" stroke="${TINTA}" stroke-width="4"/>`,
        meio(415, 250, diz('chave pública'), { c: VERDE, t: 23 }),
        meio(415, 278, diz('pode espalhar'), { c: VERDE }),
        seta(214, 130, 330, 130),
        seta(330, 166, 214, 166),
        meio(272, 120, diz('conversa'), { t: 20 }),
        meio(272, 190, diz('embaralhada'), { t: 20 }),
        meio(260, 340, diz('seu computador assina com a privada,'), { t: 22 }),
        meio(260, 368, diz('e o servidor confere com a pública'), { t: 22 }),
      ),
    x: diz(
      '<p><b>SSH</b> abre o terminal de outra máquina pela rede, com a conversa toda embaralhada no caminho.</p><p>Em vez de senha, use um <mark>par de chaves</mark>. A pública é como um cadeado: você põe em quantos servidores quiser. A privada é a chave que abre, e fica só com você.</p><p>Na internet, robôs tentam senhas no SSH o dia inteiro. Com chave, e com a senha desligada, eles não têm o que adivinhar.</p>',
    ),
    n: diz('ssh-keygen cria o par. O arquivo que termina em .pub é o que você pode mandar.'),
  },
  {
    id: 'conteiner',
    s: 4,
    t: diz('Contêiner e máquina virtual'),
    d: () =>
      svg(
        430,
        diz('A máquina virtual leva um sistema inteiro, o contêiner divide o kernel'),
        meio(125, 32, diz('máquina virtual'), { t: 25 }),
        meio(395, 32, diz('contêiner'), { t: 25 }),
        pilha(15, 220, [
          [diz('peças'), 42, CINZA],
          [diz('sistema da casa'), 42, CEU],
          [diz('hipervisor'), 34, LARANJA],
        ]),
        lista(
          2,
          i =>
            cx(15 + i * 114, 60, 106, 118, '#fff', { l: 1.8 }) +
            cx(24 + i * 114, 70, 88, 40, SOL) +
            meio(69 + i * 114, 97, i ? diz('banco') : 'site') +
            cx(24 + i * 114, 120, 88, 48, '#f08a7e') +
            meio(69 + i * 114, 141, diz('outro'), { t: 20 }) +
            meio(69 + i * 114, 160, 'Linux', { t: 20 }),
        ),
        pilha(285, 220, [
          [diz('peças'), 42, CINZA],
          [diz('um Linux só'), 42, CEU],
          ['Docker', 34, LARANJA],
        ]),
        lista(
          3,
          i =>
            cx(285 + i * 75, 118, 68, 60, SOL) +
            meio(320 + i * 75, 155, ['site', diz('banco'), diz('IA')][i]),
        ),
        meio(125, 366, diz('pesa gigabytes')),
        meio(395, 366, diz('pesa megabytes')),
        meio(125, 398, diz('mais isolada'), { c: AZUL }),
        meio(395, 398, diz('liga em um segundo'), { c: AZUL }),
      ),
    x: diz(
      '<p>Uma <b>máquina virtual</b> finge ser um computador inteiro, com um sistema próprio dentro.</p><p>Um <b>contêiner</b> é só o programa com tudo o que ele precisa, usando <mark>o kernel que já está ligado</mark>.</p><p><b>Imagem</b> é a receita pronta. Contêiner é a receita em execução. Pode apagar e criar de novo à vontade.</p><p>O que você grava dentro dele some junto. O que precisa ficar vai em um <b>volume</b>.</p>',
    ),
    n: diz(
      'No Mac, o Docker liga uma máquina virtual com Linux por baixo. Sem kernel Linux, não há contêiner Linux.',
    ),
  },
  {
    id: 'tailscale',
    s: 4,
    t: diz('Tailscale: alcançar a sua casa da rua'),
    d: () =>
      svg(
        430,
        diz('O notebook na rua fala direto com o servidor de casa, por um túnel criptografado'),
        cx(14, 60, 214, 170, '#eef6ef'),
        meio(121, 44, diz('sua casa'), { t: 25 }),
        cx(40, 90, 84, 104, CINZA),
        lista(3, i => cx(50, 102 + i * 28, 64, 18, CEU, { l: 1.6, r: 2 })),
        meio(82, 218, diz('servidor'), { t: 19 }),
        cx(158, 132, 54, 30, SOL, { l: 2 }),
        risco([
          [172, 132],
          [168, 112],
        ]),
        risco([
          [198, 132],
          [202, 112],
        ]),
        meio(185, 218, diz('roteador'), { t: 19 }),
        meio(424, 44, diz('na rua, no 4G'), { t: 25 }),
        cx(372, 108, 104, 66, CEU),
        cx(358, 178, 132, 12, CINZA, { l: 2 }),
        meio(424, 218, diz('notebook'), { t: 19 }),
        risco(
          [
            [126, 122],
            [250, 96],
            [370, 128],
          ],
          { c: VERDE, l: 9 },
        ),
        risco(
          [
            [126, 122],
            [250, 96],
            [370, 128],
          ],
          { c: MATO, l: 4 },
        ),
        meio(308, 84, diz('túnel criptografado'), { c: VERDE, t: 20 }),
        meio(82, 262, '100.101.102.103', { c: AZUL, t: 20 }),
        meio(424, 262, '100.88.14.7', { c: AZUL, t: 20 }),
        cx(176, 296, 172, 46, '#f4f7fb'),
        meio(262, 326, 'Tailscale', { t: 23 }),
        seta(180, 294, 112, 270, { l: 2 }),
        seta(344, 294, 396, 270, { l: 2 }),
        meio(262, 372, diz('só apresenta um ao outro:'), { t: 21 }),
        meio(262, 398, diz('os seus arquivos não passam por ele abertos'), { c: RUBRO, t: 21 }),
      ),
    x: diz(
      '<p>Em casa, o seu servidor tem um endereço como 192.168.0.50. Ele <mark>só existe dentro da sua rede</mark>. Da rua, ninguém chega nele.</p><p>O <b>Tailscale</b> junta os seus aparelhos em uma rede particular. Cada um ganha um endereço que começa com 100 e funciona de qualquer lugar.</p><p>A conversa vai criptografada, direto de um aparelho ao outro sempre que dá. O roteador continua com as portas fechadas.</p><p>É diferente de pôr um site no ar: aqui só entra quem está na sua conta.</p>',
    ),
    n: diz('tailscale status mostra quem está na rede. tailscale ip -4 mostra o endereço deste.'),
  },
  {
    id: 'nuvem',
    s: 4,
    t: diz('Comprar ou alugar'),
    d: () => {
      const X = m => 60 + m * 18;
      const Y = r => 350 - r / 135;
      return svg(
        430,
        diz`Comprar empata com alugar em uns ${num(EMPATE)} meses`,
        seta(60, 350, 505, 350),
        seta(60, 350, 60, 40),
        tx(74, 40, diz('reais gastos')),
        lista(4, i => meio(X((i + 1) * 6), 376, `${(i + 1) * 6}`, { t: 20 })),
        meio(280, 404, diz('meses')),
        risco(
          [
            [X(0), Y(0)],
            [X(24), Y(ALUGAR * 24)],
          ],
          { c: RUBRO, l: 4.5 },
        ),
        risco(
          [
            [X(0), Y(preco(COMPRA))],
            [X(24), Y(preco(COMPRA) + LUZ_MES * 24)],
          ],
          { c: VERDE, l: 4.5 },
        ),
        bola(X(EMPATE), Y(ALUGAR * EMPATE), 9, SOL),
        tx(X(EMPATE) + 16, Y(ALUGAR * EMPATE) + 34, diz`empata em ${num(EMPATE)} meses`, { t: 23 }),
        tx(X(6), Y(ALUGAR * 3), diz('alugar GPU, 8 h por dia'), { c: RUBRO }),
        tx(X(0.3), Y(preco(COMPRA)) - 14, diz('comprar'), { c: VERDE, t: 23 }),
      );
    },
    x: diz(
      `<p><b>On-premise</b> é o servidor que fica com você. Paga uma vez, e depois só luz e manutenção.</p><p><b>Nuvem</b> é alugar no data center dos outros. Começa em minutos e <mark>paga enquanto usa</mark>, mas a conta não para se você esquecer ligado.</p><p>Uso de vez em quando: alugue. Uso todo dia, por mais de um ano: comprar costuma sair mais barato.</p><p>Também pesa o que não é dinheiro: na nuvem alguém troca o disco queimado por você. Em casa, os dados não saem do lugar.</p>`,
    ),
    n: diz`Preços de referência de ${DATA_PRECOS}: PC com RTX 3090 por R$ ${num(preco(COMPRA))}, GPU A10 a R$ ${num(ALUGAR)} por mês.`,
  },
  {
    id: 'cluster',
    s: 5,
    t: diz('O que é um cluster'),
    d: () =>
      svg(
        430,
        diz('Um master ligado a um switch, e o switch ligado a quatro workers'),
        cx(190, 20, 140, 74, SOL),
        meio(260, 52, 'master'),
        meio(260, 78, diz('manda'), { t: 18 }),
        seta(260, 96, 260, 150),
        cx(130, 152, 260, 46, CINZA),
        lista(6, i => cx(150 + i * 38, 164, 24, 20, '#26303d', { l: 1.6, r: 2 })),
        tx(400, 182, 'switch', { t: 20 }),
        lista(4, i => [
          risco(
            [
              [160 + i * 66, 200],
              [70 + i * 126, 270],
            ],
            { c: AZUL, l: 3.4 },
          ),
          cx(20 + i * 126, 272, 100, 74, CEU),
          meio(70 + i * 126, 304, `c${i + 1}`),
          meio(70 + i * 126, 330, diz('calcula'), { t: 18 }),
        ]),
        meio(260, 392, diz('cinco computadores comuns, uma máquina só'), { t: 23, c: RUBRO }),
      ),
    x: diz(
      '<p>É um grupo de computadores ligados em rede que <mark>trabalham como um só</mark>. Cada um tem o próprio processador e a própria memória.</p><p>O <b>master</b> recebe os pedidos e distribui. Os <b>workers</b> fazem as contas.</p><p>Para que serve: terminar antes, caber algo que não cabe em um só, ou continuar no ar quando um quebra. Cada motivo pede um programa diferente: Slurm para o primeiro, Kubernetes para o último.</p><p>Não precisa de máquina cara. Cinco mini PCs usados e um switch já ensinam tudo o que importa.</p>',
    ),
    n: diz('O cluster do jogo copia um de verdade: cinco OptiPlex usados e um switch.'),
  },
  {
    id: 'hpc',
    s: 5,
    t: diz('HPC e OpenHPC'),
    d: () =>
      svg(
        430,
        diz('Camadas de um cluster de HPC, da rede até o programa'),
        pilha(60, 400, [
          [diz('switch, cabos e máquinas'), 44, CINZA],
          [diz('Linux igual em todas, vindo pela rede'), 44, CEU],
          [diz('pasta compartilhada, relógio e senha'), 44, MATO],
          [diz('Slurm: a fila'), 44, SOL],
          [diz('MPI: a conversa entre processos'), 44, LARANJA],
          [diz('o seu programa'), 44, '#fff'],
        ]),
        meio(260, 372, diz('o OpenHPC traz o Warewulf, a fila e o MPI'), { t: 22, c: RUBRO }),
      ),
    x: diz(
      '<p><b>HPC</b> é computação de alto desempenho: juntar muitos processadores para resolver <mark>um problema grande só</mark>. Previsão do tempo, simulação de remédio, projeto de avião, treino de IA.</p><p>Um cluster de HPC precisa de várias peças que se entendam: o mesmo Linux em todos, uma pasta que todos veem, relógios acertados e uma fila.</p><p><b>OpenHPC</b> é um conjunto aberto com o Warewulf, a fila e o MPI, já testados juntos. A pasta e o relógio vêm do próprio Linux. Em vez de instalar worker por worker, você cria uma imagem do sistema no master, e cada um carrega pela rede ao ligar.</p>',
    ),
    n: diz('Worker sem disco não guarda bagunça: se der problema, reinicie e ele volta limpo.'),
  },
  {
    id: 'pxe',
    s: 5,
    t: diz('Ligar sem disco: PXE'),
    d: () =>
      svg(
        430,
        diz(
          'O worker pergunta quem é, o master reconhece o MAC, manda o endereço e depois o sistema',
        ),
        cx(20, 20, 140, 60, CEU),
        meio(90, 58, 'worker', { t: 24 }),
        cx(360, 20, 140, 60, SOL),
        meio(430, 58, 'master', { t: 24 }),
        risco(
          [
            [90, 80],
            [90, 350],
          ],
          { l: 2 },
        ),
        risco(
          [
            [430, 80],
            [430, 350],
          ],
          { l: 2 },
        ),
        [
          [diz('meu MAC é d8:9e…c1. Quem sou eu?'), 1, 'PXE'],
          [diz('você é o c1, em 10.10.10.11'), 0, 'DHCP'],
          [diz('me manda o programa de boot?'), 1, 'TFTP'],
          [diz('kernel e imagem inteira'), 0, 'HTTP'],
        ].map(([t, vai, p], i) => {
          const y = 128 + i * 60;
          return (
            meio(260, y - 10, t, { t: 20 }) +
            seta(vai ? 98 : 422, y, vai ? 422 : 98, y, { c: vai ? AZUL : VERDE }) +
            tx(446, y + 6, p, { t: 18, c: RUBRO })
          );
        }),
        meio(260, 394, diz('o Linux roda todo na memória RAM'), { t: 23, c: RUBRO }),
      ),
    x: diz(
      '<p>Um worker sem sistema liga e <mark>pergunta na rede</mark> de onde carregar. Isso se chama <b>PXE</b>, e se ativa na BIOS.</p><p>Quem responde é o master. Ele reconhece a máquina pelo <b>MAC</b>, o número de fábrica da placa de rede. Por isso alguém precisa <b>cadastrar</b> antes: este MAC se chama c1 e usa este endereço.</p><p>O <b>Warewulf</b> guarda esse cadastro e a <b>imagem</b>, um Linux pronto que todos carregam. Mudou algo? Mude a imagem e reinicie os workers.</p><p>O que vai por cima da imagem, como o endereço de cada um e a chave do munge, fica no <b>overlay</b>.</p>',
    ),
    n: diz(
      'Nunca ligue esse switch na rede de casa ou da faculdade: o DHCP do cluster responderia a máquinas dos outros.',
    ),
  },
  {
    id: 'slurm',
    s: 5,
    t: diz('Slurm: a fila'),
    d: () =>
      svg(
        430,
        diz('Trabalhos entrando em uma fila e indo para os workers livres'),
        tx(20, 34, diz('fila')),
        [
          ['A', 16, SOL],
          ['B', 8, MATO],
          ['C', 32, LARANJA],
        ].map(
          ([n, q, cor], i) =>
            cx(20, 50 + i * 74, 118, 56, cor) +
            meio(79, 76 + i * 74, diz`trabalho ${n}`, { t: 19 }) +
            meio(79, 97 + i * 74, diz`pede ${q}`, { t: 17 }),
        ),
        seta(150, 130, 214, 130),
        cx(218, 84, 96, 92, CINZA),
        meio(266, 122, 'Slurm'),
        meio(266, 148, 'decide', { t: 18 }),
        lista(
          4,
          i =>
            seta(318, 130, 378, 56 + i * 66) +
            cx(382, 30 + i * 66, 118, 50, [SOL, SOL, SOL, SOL][i]) +
            meio(441, 61 + i * 66, `c${i + 1}: A`, { t: 20 }),
        ),
        meio(260, 336, diz('A usa os quatro. B e C esperam a vez.'), { t: 22 }),
        meio(260, 378, diz('sbatch põe, squeue olha, scancel tira'), { t: 22, c: AZUL }),
      ),
    x: diz(
      '<p>Muita gente divide o mesmo cluster. O <b>Slurm</b> guarda os pedidos em uma <mark>fila</mark> e entrega as máquinas quando elas ficam livres.</p><p>Você escreve um arquivo dizendo quantos processos precisa e por quanto tempo, manda com <b>sbatch</b> e vai embora. O resultado aparece em um arquivo.</p><p>O <b>sinfo</b> mostra os workers. <b>idle</b> é livre, <b>alloc</b> é ocupado, <b>drain</b> é fora da fila até alguém liberar, <b>down</b> é fora do ar, com * se não responde.</p><p>É o que roda em mais da metade dos cem maiores supercomputadores, e em boa parte dos treinos de IA.</p>',
    ),
    n: diz(
      'srun espera na tela. sbatch deixa na fila. Em cluster de verdade, quase tudo vai por sbatch.',
    ),
  },
  {
    id: 'mpi',
    s: 5,
    t: diz('MPI: processos que conversam'),
    d: () =>
      svg(
        430,
        diz('Quatro processos somam uma parte cada um e juntam o resultado no processo zero'),
        meio(260, 30, diz('cada processo soma a sua fatia')),
        lista(
          4,
          i =>
            cx(20 + i * 126, 48, 100, 88, [SOL, MATO, CEU, LARANJA][i]) +
            meio(70 + i * 126, 82, diz`processo ${i}`, { t: 19 }) +
            meio(70 + i * 126, 112, diz('0,785'), { t: 22 }) +
            seta(70 + i * 126, 140, 220 + i * 27, 226),
        ),
        cx(170, 230, 180, 66, '#fff'),
        meio(260, 258, 'MPI_Reduce', { t: 21, c: RUBRO }),
        meio(260, 284, diz('3,14159'), { t: 24 }),
        meio(260, 344, diz('uma mensagem só, no fim'), { t: 22 }),
        meio(260, 384, diz('por isso o cálculo de π divide tão bem'), { t: 22, c: VERDE }),
      ),
    x: diz(
      '<p>Máquinas diferentes não enxergam a memória umas das outras. No <b>MPI</b>, elas trocam <mark>mensagens</mark>.</p><p>O mesmo programa começa várias vezes. Cada cópia recebe um número, o <b>rank</b>, e usa esse número para saber qual parte é a sua.</p><p>As mensagens mais usadas: <b>Send</b> e <b>Recv</b>, de um para outro; <b>Bcast</b>, de um para todos; <b>Reduce</b>, que junta o de todos em um.</p><p>Quanto menos conversa, melhor o programa cresce.</p>',
    ),
    n: diz(
      'Você compila com mpicc e espalha com srun. O programa é um só; o que muda é o número de cada cópia.',
    ),
  },
  {
    id: 'amdahl',
    s: 5,
    t: diz('Por que o ganho acaba'),
    d: () =>
      opcoes(
        'serial',
        [
          ['0.013', diz('1,3% não divide')],
          ['0.1', '10%'],
          ['0.3', '30%'],
        ],
        '0.013',
      ) + '<div class="cad-vivo"></div>',
    ligar: el => {
      const f = () => {
        el.querySelector('.cad-vivo').innerHTML = amdahl(+el.querySelector(':checked').value);
      };
      el.querySelector('.cad-op').onchange = f;
      f();
    },
    x: diz(
      '<p>Todo programa tem um pedaço que não dá para dividir: ler a entrada, juntar o resultado, esperar a rede. A <b>lei de Amdahl</b> diz que <mark>esse pedaço vira o teto</mark>.</p><p>Se 10% não divide, o máximo é 10 vezes mais rápido, mesmo com mil máquinas.</p><p>Em um cluster de verdade, o cálculo de π ficou 14,5 vezes mais rápido com 16 processos e 21,5 com 32. De 16 para 32 rendeu menos também por outro motivo: só havia 16 núcleos, e cada um passou a atender dois processos.</p><p>Já a análise de textos ficou <b>mais lenta</b> com 8 workers: distribuir custava mais do que calcular.</p>',
    ),
    n: diz('Antes de comprar mais máquinas, meça quanto do seu programa realmente divide.'),
  },
  {
    id: 'vaivem',
    s: 5,
    t: diz('A rede é o freio'),
    d: () =>
      diz`<p class="cad-conta">Tempo de ida e volta de uma mensagem</p>${barras([
        [diz('1 byte, mesma máquina'), 0.25 / 225, diz('0,25 µs'), MATO],
        [diz('1 byte, pela rede'), 199.07 / 225, '199 µs', RUBRO],
        [diz('1 KB, mesma máquina'), 0.36 / 225, diz('0,36 µs'), MATO],
        [diz('1 KB, pela rede'), 224.99 / 225, '225 µs', RUBRO],
      ])}<p class="cad-conta">1 MB: <mark>0,12 ms</mark> dentro, <mark>19,5 ms</mark> pela rede</p>` +
      svg(
        120,
        diz('Dois processos na mesma máquina e dois em máquinas diferentes'),
        cx(20, 20, 150, 76, MATO),
        bola(62, 58, 16, SOL),
        bola(128, 58, 16, SOL),
        seta(80, 58, 108, 58),
        cx(270, 20, 84, 76, CEU),
        bola(312, 58, 16, SOL),
        cx(420, 20, 84, 76, CEU),
        bola(462, 58, 16, SOL),
        seta(330, 58, 442, 58, { c: RUBRO }),
      ),
    x: diz(
      '<p>Falar com um processo da mesma máquina é passar um bilhete. Falar pela rede é mandar uma carta: uma mensagem de 1 byte demora <mark>quase 800 vezes mais</mark>.</p><p>São duas medidas diferentes. A <b>latência</b> é quanto demora para o primeiro byte chegar. A <b>banda</b> é quantos passam por segundo depois disso. No cluster medido, a rede de 1 Gb/s entregou 107 MB/s.</p><p>Muitas mensagens pequenas sofrem com a latência. Junte várias em uma grande.</p><p>Centros de HPC usam redes como a InfiniBand, com latência perto de 1 microssegundo.</p>',
    ),
    n: diz(
      'Medições de um cluster de verdade, com o teste de ping-pong. No jogo, você roda o mesmo teste.',
    ),
  },
  {
    id: 'kubernetes',
    s: 5,
    t: 'Kubernetes',
    d: () =>
      svg(
        430,
        diz('Uma máquina cai e a cópia dela nasce em outra'),
        meio(260, 30, diz('pedido: 3 cópias do site'), { c: RUBRO, t: 23 }),
        lista(
          3,
          i =>
            cx(24 + i * 168, 54, 136, 110, CEU) +
            meio(92 + i * 168, 82, diz`máquina ${i + 1}`, { t: 19 }) +
            cx(50 + i * 168, 98, 84, 46, SOL) +
            meio(92 + i * 168, 127, 'site', { t: 20 }),
        ),
        seta(260, 180, 260, 214),
        tx(276, 204, diz('a 2 desligou'), { t: 20 }),
        lista(
          3,
          i =>
            cx(24 + i * 168, 228, 136, 126, i === 1 ? CINZA : CEU) +
            meio(92 + i * 168, 256, diz`máquina ${i + 1}`, { t: 19 }) +
            (i === 1
              ? risco(
                  [
                    [208, 268],
                    [312, 340],
                  ],
                  { c: RUBRO, l: 5 },
                ) +
                risco(
                  [
                    [312, 268],
                    [208, 340],
                  ],
                  { c: RUBRO, l: 5 },
                )
              : lista(
                  i ? 2 : 1,
                  k =>
                    cx(50 + i * 168, 268 + k * 42, 84, 34, k ? MATO : SOL) +
                    meio(92 + i * 168, 291 + k * 42, k ? diz('site novo') : 'site', { t: 18 }),
                )),
        ),
        meio(260, 398, diz('ninguém precisou acordar de madrugada'), { t: 22 }),
      ),
    x: diz(
      '<p>O Docker cuida de contêineres em uma máquina. O <b>Kubernetes</b> cuida deles em <mark>muitas</mark>.</p><p>Você descreve o que quer: três cópias deste site, com até tanta memória. Ele compara o pedido com a realidade e corrige a diferença. Se uma máquina some, age em uns 5 minutos.</p><p><b>Pod</b> é uma cópia rodando. <b>Deployment</b> é o pedido de quantas. <b>Service</b> é o endereço fixo na frente delas.</p><p>É o padrão do mercado para serviços que não podem cair, e muita empresa roda IA nele. Para uma máquina só, o docker compose é mais simples.</p>',
    ),
    n: diz('O k3s é o Kubernetes em um arquivo só. Roda até em Raspberry Pi.'),
  },
  {
    id: 'dados',
    s: 5,
    t: diz('Spark, Dask e Ray'),
    d: () =>
      svg(
        430,
        diz('Três ferramentas para dividir trabalho em Python e dados'),
        [
          ['Spark', diz('tabelas gigantes'), diz('bancos, varejo, relatórios'), LARANJA],
          ['Dask', diz('o seu pandas, dividido'), diz('ciência, um time pequeno'), CEU],
          ['Ray', diz('qualquer função Python'), diz('treinar e servir IA'), MATO],
        ].map(
          ([n, a, b, cor], i) =>
            cx(20, 24 + i * 116, 130, 84, cor) +
            meio(85, 75 + i * 116, n, { t: 27 }) +
            tx(176, 58 + i * 116, a, { t: 23 }) +
            tx(176, 90 + i * 116, b, { t: 20, c: '#4a5a70' }),
        ),
        meio(260, 400, diz('todos: um chefe, vários trabalhadores, tarefas'), { t: 21, c: RUBRO }),
      ),
    x: diz(
      '<p>Nem todo trabalho dividido precisa de C e MPI. Estas três deixam você escrever em Python.</p><p><b>Spark</b> aparece em 3 a 4 de cada 10 vagas de engenharia de dados. Corta uma tabela enorme em partes e processa todas juntas.</p><p><b>Dask</b> parece com o pandas e o NumPy. É fácil de começar e menos comum em empresa grande.</p><p><b>Ray</b> espalha qualquer função e sabe lidar com placas de vídeo. Por isso aparece tanto em IA.</p><p>Os três cobram um pedágio por tarefa. Se cada uma dura <mark>menos do que o pedágio</mark>, dividir atrasa.</p>',
    ),
    n: diz('Regra de bolso: se os dados cabem na memória de um computador, comece por ele.'),
  },
  {
    id: 'dividir',
    s: 5,
    t: diz('Dividir a IA entre PCs'),
    d: () =>
      diz`<p class="cad-conta">IA de 32B, que pede <mark>21,9 GB</mark></p>${barras([
        ['1 mini PC', 12 / 60, diz('não cabe'), RUBRO, '', diz('12 GB livres')],
        ['2 mini PCs', 24 / 60, diz('cabe'), MATO, '', diz('24 GB livres')],
        ['5 mini PCs', 1, diz('cabe folgado'), MATO, '', diz('60 GB livres')],
      ])}` +
      svg(
        170,
        diz('As camadas do modelo passam de máquina em máquina'),
        lista(
          5,
          i =>
            cx(12 + i * 102, 30, 84, 70, CEU) +
            lista(
              3,
              k =>
                `<rect x="${22 + i * 102}" y="${42 + k * 17}" width="64" height="11" rx="3" fill="${SOL}" stroke="${TINTA}" stroke-width="1.6"/>`,
            ) +
            (i < 4 ? seta(98 + i * 102, 65, 112 + i * 102, 65, { c: RUBRO }) : ''),
        ),
        meio(260, 144, diz('uma trabalha, quatro esperam'), { t: 23 }),
      ),
    x: diz(
      '<p>Um modelo é uma pilha de camadas. Dá para guardar algumas em cada computador e passar a conta adiante, como em uma linha de montagem.</p><p>Isso faz um modelo grande <mark>caber</mark>. Não faz correr: para cada palavra, uma máquina trabalha enquanto as outras esperam, e ainda há a viagem pela rede.</p><p>O llama.cpp faz isso com o RPC. É experimental e não pede senha, então só use em rede isolada.</p><p>Se o modelo já cabe em uma máquina, dividir só atrapalha.</p>',
    ),
    n: diz(
      'Uma placa de vídeo usada costuma render mais do que cinco mini PCs. O cluster vale pelo que ensina.',
    ),
  },

  {
    id: 'cuda',
    s: 6,
    t: 'CUDA',
    d: () =>
      svg(
        430,
        diz('Um processador com poucos núcleos fortes e uma placa com milhares de núcleos simples'),
        meio(130, 34, diz('processador')),
        cx(30, 50, 200, 200, CEU),
        lista(8, i => cx(46 + (i % 2) * 92, 64 + (i >> 1) * 46, 76, 36, SOL)),
        meio(130, 282, diz('poucos, muito espertos'), { t: 20 }),
        meio(390, 34, diz('placa de vídeo')),
        cx(290, 50, 200, 200, MATO),
        lista(
          144,
          i =>
            `<rect x="${302 + (i % 12) * 15.4}" y="${62 + Math.floor(i / 12) * 15.4}" width="11" height="11" rx="2" fill="${SOL}" stroke="${TINTA}" stroke-width="1"/>`,
        ),
        meio(390, 282, diz('milhares, todos iguais'), { t: 20 }),
        meio(260, 344, diz('kernel: a função que todos rodam'), { t: 23, c: RUBRO }),
        meio(260, 384, diz('cada um com um pedaço dos dados'), { t: 21 }),
      ),
    x: diz(
      '<p>A placa de vídeo nasceu para pintar milhões de pontos ao mesmo tempo. O <b>CUDA</b> é o que deixa você usar essa força para <mark>qualquer conta</mark>, nas placas da NVIDIA.</p><p>Você escreve uma função, o <b>kernel</b>, e ela roda em milhares de linhas ao mesmo tempo. As linhas são agrupadas em <b>blocos</b>, e os blocos formam a <b>grade</b>.</p><p>Funciona bem quando todos fazem a mesma coisa com dados diferentes. Muito “se isto, senão aquilo” atrapalha, porque as linhas de um grupo andam juntas.</p><p>Nas placas da AMD, o equivalente é o ROCm.</p>',
    ),
    n: diz(
      'Quase ninguém escreve CUDA à mão para usar IA. O Ollama, o PyTorch e o vLLM já fazem isso por você.',
    ),
  },
  {
    id: 'cupy',
    s: 6,
    t: diz('CuPy e Numba'),
    d: () =>
      diz(
        `<div class="cad-codigo"><b>NumPy, no processador</b><pre>import numpy as np\na = np.random.rand(8000, 8000)\na = a.astype('float32')\nnp.dot(a, a)</pre><b>CuPy, na placa</b><pre>import cupy as cp\na = cp.random.rand(8000, 8000)\na = a.astype('float32')\ncp.dot(a, a)</pre><b>Numba, no seu próprio laço</b><pre>@njit\ndef soma(n):\n    total = 0.0\n    for i in range(n):\n        total += i * 0.5\n    return total</pre></div>`,
      ),
    x: diz(
      '<p>O Python é lento em laços, mas é ótimo para mandar os outros trabalharem.</p><p><b>NumPy</b> faz contas com matrizes no processador. <b>CuPy</b> tem <mark>os mesmos nomes</mark>, só que roda na placa. Muitas vezes basta trocar o np por cp. Use <b>float32</b>: em placa de jogo, float64 chega a ser 64 vezes mais lento.</p><p><b>Numba</b> é para quando a conta não existe pronta. Ele traduz a sua função para código de máquina na primeira chamada, que demora mais, e daí em diante ela voa. Com <b>@cuda.jit</b>, do numba-cuda, traduz para a placa.</p>',
    ),
    n: diz(
      'Ordem para tentar: a função pronta do NumPy, depois CuPy, depois Numba. CUDA à mão só no fim.',
    ),
  },
  {
    id: 'copia',
    s: 6,
    t: diz('O preço de copiar'),
    d: () =>
      opcoes(
        'matriz',
        [
          ['100', '100 × 100'],
          ['2000', diz('2.000 × 2.000')],
          ['8000', diz('8.000 × 8.000')],
        ],
        '100',
      ) + '<div class="cad-vivo"></div>',
    ligar: el => {
      const f = () => {
        el.querySelector('.cad-vivo').innerHTML = copiar(+el.querySelector(':checked').value);
      };
      el.querySelector('.cad-op').onchange = f;
      f();
    },
    x: diz(
      '<p>A placa só trabalha com o que está na VRAM dela. Os dados precisam <mark>viajar pelo PCIe</mark> antes, e a resposta precisa voltar.</p><p>O PCIe passa de 16 a 64 GB por segundo, conforme a geração. A VRAM lê centenas. A viagem é o trecho lento.</p><p>Com pouca conta, o processador termina antes de a cópia acabar. Com muita conta, a cópia some no total e a placa ganha de longe.</p><p>Por isso: copie uma vez, faça muita coisa lá dentro e só traga de volta o resultado.</p>',
    ),
    n: diz('É também por isso que a IA fica lenta quando uma parte do modelo sobra na RAM.'),
  },
  {
    id: 'medir',
    s: 6,
    t: diz('Medir sem se enganar'),
    d: () =>
      svg(
        430,
        diz('Sem esperar a placa, o cronômetro para antes de o trabalho acabar'),
        tx(20, 40, diz('errado'), { c: RUBRO, t: 25 }),
        risco(
          [
            [20, 62],
            [500, 62],
          ],
          { c: CINZA },
        ),
        cx(30, 74, 60, 34, SOL),
        meio(60, 98, diz('pede'), { t: 18 }),
        cx(96, 116, 330, 34, MATO),
        meio(260, 140, diz('a placa ainda está calculando'), { t: 19 }),
        seta(110, 62, 110, 74, { c: RUBRO }),
        tx(120, 90, diz('o relógio parou aqui'), { t: 19, c: RUBRO }),
        tx(20, 220, diz('certo'), { c: VERDE, t: 25 }),
        risco(
          [
            [20, 242],
            [500, 242],
          ],
          { c: CINZA },
        ),
        cx(30, 254, 60, 34, SOL),
        meio(60, 278, diz('pede'), { t: 18 }),
        cx(96, 254, 330, 34, MATO),
        meio(260, 278, diz('a placa calcula, e você espera'), { t: 19 }),
        seta(440, 236, 440, 256, { c: VERDE }),
        tx(336, 318, diz('o relógio para aqui'), { t: 19, c: VERDE }),
        meio(260, 384, diz('synchronize() espera a placa'), { t: 23 }),
      ),
    x: diz(
      '<p>Quando o programa chama a placa, ele <mark>não espera</mark>: deixa o pedido e segue. Se você parar o cronômetro ali, vai medir só o tempo de pedir.</p><p>Quatro cuidados:</p><p><b>Sincronize</b> antes de parar o relógio.</p><p><b>Aqueça</b>: descarte a primeira rodada, que inclui carregar e traduzir.</p><p><b>Repita</b> e use o valor do meio, não o melhor.</p><p><b>Conte a cópia</b>, se no uso real ela também vai existir.</p>',
    ),
    n: diz(
      'Resultado bom demais quase sempre é erro de medição. No jogo, você provoca esse erro de propósito.',
    ),
  },
  {
    id: 'partes',
    s: 6,
    t: diz('Um modelo em várias placas'),
    d: () =>
      svg(
        430,
        diz(
          'Duas formas de dividir: cada camada cortada ao meio, ou metade das camadas em cada placa',
        ),
        meio(130, 34, diz('cortar cada camada'), { t: 22 }),
        lista(
          5,
          i =>
            cx(30, 52 + i * 42, 94, 30, SOL) +
            cx(136, 52 + i * 42, 94, 30, CEU) +
            risco(
              [
                [126, 68 + i * 42],
                [134, 68 + i * 42],
              ],
              { c: RUBRO, l: 4 },
            ),
        ),
        meio(78, 288, diz('placa 1'), { t: 19 }),
        meio(184, 288, diz('placa 2'), { t: 19 }),
        meio(390, 34, diz('repartir as camadas'), { t: 22 }),
        lista(5, i => cx(300, 52 + i * 42, 180, 30, i < 3 ? SOL : CEU)),
        tx(300, 288, diz('amarelo: placa 1, azul: 2'), { t: 18 }),
        meio(130, 334, diz('conversa o tempo todo'), { t: 20, c: RUBRO }),
        meio(130, 360, diz('placas na mesma máquina'), { t: 19 }),
        meio(390, 334, diz('conversa uma vez'), { t: 20, c: VERDE }),
        meio(390, 360, diz('máquinas diferentes'), { t: 19 }),
      ),
    x: diz(
      '<p>Quando o modelo não cabe em uma placa, há duas formas de cortar.</p><p><b>Tensor parallel</b> corta cada camada em fatias. As placas trabalham juntas e acelera, mas elas <mark>conversam a cada camada</mark>. Só compensa com ligação rápida, dentro da mesma máquina.</p><p><b>Pipeline parallel</b> dá um bloco de camadas para cada placa. Conversa pouco, então aguenta a rede. Uma pessoa sozinha não ganha velocidade, mas várias ao mesmo tempo mantêm todas as placas ocupadas.</p><p>No vLLM: tensor-parallel-size é o número de placas por máquina, e pipeline-parallel-size é o número de máquinas.</p>',
    ),
    n: diz('A conversa entre as máquinas do vLLM não é criptografada. Deixe em uma rede só delas.'),
  },
  {
    id: 'lote',
    s: 6,
    t: diz('Muita gente ao mesmo tempo'),
    d: () =>
      opcoes(
        'gente',
        [
          ['1', diz('1 pessoa')],
          ['8', '8'],
          ['32', '32'],
          ['128', '128'],
        ],
        '1',
      ) + '<div class="cad-vivo"></div>',
    ligar: el => {
      const f = () => {
        const n = +el.querySelector(':checked').value;
        el.querySelector('.cad-vivo').innerHTML =
          diz`<p class="cad-conta">${n > 1 ? n + diz(' conversas') : diz('Uma conversa')} no mesmo lote</p>` +
          barras([
            [diz('O servidor todo'), lote(n) / lote(128), `${num(lote(n))} tok/s`, MATO],
            [diz('Cada pessoa'), lote(n) / n / lote(1), `${num(lote(n) / n, 1)} tok/s`, AZUL],
          ]);
      };
      el.querySelector('.cad-op').onchange = f;
      f();
    },
    x: diz(
      '<p>Para escrever uma palavra, a placa lê o modelo inteiro. Se 32 pessoas esperam uma palavra cada, dá para fazer as 32 <mark>na mesma leitura</mark>. Isso é o lote.</p><p>O <b>vLLM</b> monta o lote o tempo todo: quem termina sai, quem chega entra, sem esperar os outros.</p><p>O total sobe muito e cada pessoa perde um pouco. É a diferença entre um programa para você e um para a empresa.</p><p><b>Ollama</b> para uso próprio ou de poucos. <b>vLLM</b> quando muita gente usa ao mesmo tempo.</p>',
    ),
    n: diz(
      'Números estimados. O que importa é o formato: o total sobe rápido no começo e depois estabiliza.',
    ),
  },
];
