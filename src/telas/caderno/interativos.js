// As contas do caderno que a pessoa pode mexer.
import { PI } from '../../cluster/nos.js';
import { diz } from '../../idioma.js';
import { JOGOS, MODELOS, TELAS, quadros, rodar } from '../../regras/desempenho.js';
import { PECAS, peca } from '../../regras/pecas.js';
import {
  AZUL,
  CEU,
  CINZA,
  LARANJA,
  MATO,
  RUBRO,
  SOL,
  barras,
  bola,
  cx,
  lista,
  meio,
  num,
  risco,
  seta,
  svg,
  tx,
} from './desenhos.js';

export const GPUS = PECAS.filter(p => p.tipo === 'gpu');
const base = { placa: {}, ram: peca('d5-32'), disco: peca('nvme'), cpu: peca('r7800x3d') };
export const nomeGpu = g => g.nome.replace(diz(' (usada)'), '');

export const caber = id => {
  const m = MODELOS[id];
  const pede = m.arquivo + m.contexto;
  return (
    diz`<p class="cad-conta">${m.nome}: <mark>${num(pede, 1)} GB</mark> com a conversa</p>` +
    barras(
      GPUS.map(g => {
        const falta = pede - (g.vram - 0.5);
        const usa = Math.min(1, pede / g.vram);
        return [
          `${nomeGpu(g)}`,
          g.vram / 32,
          falta > 0 ? diz`faltam ${num(falta, 1)}` : diz('cabe'),
          CINZA,
          `<u style="width:${((g.vram / 32) * usa * 100).toFixed(1)}%;background:${falta > 0 ? RUBRO : MATO}"></u>`,
          `${g.vram} GB`,
        ];
      }),
    )
  );
};

const METRICAS = [
  ['VRAM', g => g.vram, 'GB', MATO],
  [diz('Velocidade da VRAM'), g => g.banda, 'GB/s', AZUL],
  [
    diz('Jogo em 1440p'),
    g => quadros({ ...base, gpu1: g }, JOGOS.mundo, TELAS['1440p']).fps,
    'fps',
    LARANJA,
  ],
  [diz('IA de 8B'), g => rodar({ ...base, gpu1: g }, MODELOS.m8).tps, 'tokens/s', AZUL],
  [diz('Energia'), g => g.watts, 'W', RUBRO],
  [diz('Preço de referência'), g => g.preco, 'reais', '#8fa1b5'],
];

export const comparar = (a, b) =>
  `<div class="cad-duelo">${METRICAS.map(([nome, f, un, cor]) => {
    const topo = Math.max(...GPUS.map(f));
    return `<div><h4>${nome}</h4>${[a, b].map((g, i) => `<i><u style="width:${((f(g) / topo) * 100).toFixed(1)}%;background:${cor};opacity:${i ? 0.55 : 1}"></u></i><b>${num(f(g))} ${un}</b>`).join('')}</div>`;
  }).join('')}</div>`;

const TAM = { 16: 16.1, 8: 8.5, 4: MODELOS.m8.arquivo };

export const quantizar = bits => {
  const n = 2 ** bits;
  const valor = 0.62;
  const passo = 2 / (n - 1);
  const perto = Math.round((valor + 1) / passo) * passo - 1;
  const X = v => 260 + v * 235;
  const marcas = Math.min(n, 128);
  return (
    svg(
      190,
      diz`Régua com ${num(n)} valores possíveis`,
      meio(260, 28, diz`${num(n)} valores possíveis entre -1 e 1`),
      risco([
        [25, 110],
        [495, 110],
      ]),
      lista(
        marcas,
        i =>
          `<path d="M${(25 + (470 * i) / (marcas - 1)).toFixed(1)} ${n > 16 ? 98 : 90}V110" stroke="${AZUL}" stroke-width="${n > 256 ? 3.8 : n > 16 ? 1.5 : 2.6}"/>`,
      ),
      seta(X(valor), 58, X(valor), 86, { c: RUBRO }),
      meio(X(valor), 52, diz`peso original: ${num(valor, 4)}`, { c: RUBRO }),
      bola(X(perto), 110, 7, SOL),
      meio(260, 160, diz`fica guardado como ${num(perto, 4)}`),
    ) +
    barras(
      [16, 8, 4].map(b => [
        `${b} bits`,
        TAM[b] / TAM[16],
        `${num(TAM[b], 1)} GB`,
        b === +bits ? SOL : CINZA,
      ]),
    )
  );
};

export const amdahl = f => {
  const X = i => 60 + i * 86;
  const Y = g => 330 - (g / 34) * 290;
  const S = n => 1 / (f + (1 - f) / n);
  const ns = [1, 2, 4, 8, 16, 32];
  const fim = S(32);
  return (
    svg(
      400,
      diz`Com ${num(f * 100, 1)}% que não divide, 32 processos rendem ${num(fim, 1)} vezes`,
      seta(60, 330, 505, 330),
      seta(60, 330, 60, 26),
      tx(72, 30, diz('vezes mais rápido'), { t: 19 }),
      ns.map((n, i) => meio(X(i), 354, n, { t: 19 })),
      meio(280, 384, diz('processos'), { t: 20 }),
      risco(
        ns.map((n, i) => [X(i), Y(n)]),
        { c: '#9aa8b8', fim: ' stroke-dasharray="7 7"' },
      ),
      tx(X(3) - 8, Y(16), diz('o sonho'), { t: 19, a: 'end', c: '#5a6779' }),
      risco(
        ns.map((n, i) => [X(i), Y(S(n))]),
        { c: RUBRO, l: 4 },
      ),
      f < 0.05 ? ns.map((n, i) => bola(X(i), Y(PI[1] / PI[n]), 6, SOL)) : '',
      tx(X(5) - 4, Y(fim) - 14 + (fim < 5 ? -4 : 0), `${num(fim, 1)}×`, {
        t: 24,
        a: 'end',
        c: RUBRO,
      }),
    ) +
    diz`<p class="cad-conta">Teto, com infinitas máquinas: <mark>${num(1 / f)} vezes</mark>${f < 0.05 ? diz('. Os pontos são as medições de verdade') : ''}</p>`
  );
};

export const copiar = n => {
  const cpu = 0.008 + ((2 * n ** 3) / 3.84e11) * 1000;
  const copia = 0.1 + (n * n * 4) / 2e7;
  const gpu = 0.06 + ((2 * n ** 3) / 1.008e13) * 1000;
  const topo = Math.max(cpu, copia + gpu);
  const ms = v => num(v, v < 10 ? 2 : 0) + ' ms';
  return (
    diz`<p class="cad-conta">Multiplicar duas matrizes ${num(n)} × ${num(n)}</p>` +
    barras([
      [diz('Processador'), cpu / topo, ms(cpu), AZUL],
      [diz('Copiar para a placa'), copia / topo, ms(copia), RUBRO],
      [diz('Placa de vídeo'), gpu / topo, ms(gpu), MATO],
    ]) +
    `<p class="cad-conta">${cpu < copia + gpu ? diz('O processador <mark>termina antes</mark>') : diz`Com a cópia, a placa é <mark>${num(cpu / (copia + gpu))} vezes</mark> mais rápida`}</p>` +
    svg(
      150,
      diz('Os dados saem da RAM, passam pelo PCIe e chegam na VRAM'),
      cx(16, 34, 130, 80, CEU),
      meio(81, 80, 'RAM', { t: 26 }),
      seta(156, 74, 360, 74, { c: RUBRO, l: 3 }),
      meio(258, 58, diz('PCIe: 16 a 64 GB/s'), { t: 20 }),
      cx(372, 34, 130, 80, MATO),
      meio(437, 80, 'VRAM', { t: 26 }),
      meio(437, 140, '360 GB/s', { t: 19 }),
    )
  );
};
