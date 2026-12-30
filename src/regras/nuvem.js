// Máquina alugada na nuvem: regiões, tamanhos, custo e avaliação.
import { diz } from '../idioma.js';
import { itemModelo } from './avaliar.js';
import { num } from './montagem.js';

// ---- nuvem: preços de tabela em dólar, sem impostos, vistos em 29/12/2026. Cada tamanho copia uma
// máquina da AWS; a A100 é do Google Cloud, e fora dos EUA o preço dela é estimado.
export const DOLAR = 5.68; // PTAX de venda, Banco Central

// gb: um GB de disco por mês (gp3)
export const REGIOES = [
  { id: 'sp', nome: 'São Paulo', ms: 12, gb: 0.152 },
  { id: 'us', nome: diz('Virgínia, EUA'), ms: 125, gb: 0.08 },
  { id: 'eu', nome: diz('Frankfurt, Alemanha'), ms: 210, gb: 0.0952 },
];

export const TAMANHOS = [
  { id: 'p', nome: diz('Pequena'), nucleos: 2, gb: 4, usd: { us: 0.0376, sp: 0.0605, eu: 0.0432 } },
  { id: 'm', nome: diz('Média'), nucleos: 4, gb: 16, usd: { us: 0.1504, sp: 0.2419, eu: 0.1728 } },
  { id: 'g', nome: diz('Grande'), nucleos: 16, gb: 64, usd: { us: 0.6912, sp: 1.1016, eu: 0.828 } },
  {
    id: 'l4',
    nome: 'GPU L4',
    nucleos: 8,
    gb: 32,
    usd: { us: 0.9776, sp: 1.6617, eu: 1.2225 },
    gpu: {
      id: 'l4',
      nome: 'L4',
      chip: 'AD104GL',
      pro: true,
      vram: 24,
      banda: 300,
      watts: 72,
      fps: 0,
    },
  },
  {
    id: 'a10',
    nome: 'GPU A10',
    nucleos: 8,
    gb: 32,
    usd: { us: 1.212, sp: 2.0602, eu: 1.5156 },
    gpu: {
      id: 'a10',
      nome: 'A10',
      chip: 'GA102GL',
      pro: true,
      vram: 24,
      banda: 600,
      watts: 150,
      fps: 0,
    },
  },
  {
    id: 'a100',
    nome: 'GPU A100',
    nucleos: 12,
    gb: 170,
    usd: { us: 5.0688, sp: 8.6, eu: 6.3 },
    gpu: {
      id: 'a100',
      nome: 'A100 80GB',
      chip: 'GA100',
      pro: true,
      vram: 80,
      banda: 2039,
      watts: 400,
      fps: 0,
    },
  },
];

/** Preços em reais: uma hora ligada, e o disco por mês. */
export const horaDe = (t, r) => t.usd[r.id] * DOLAR;
export const discoMes = v => v.disco * REGIOES.find(x => x.id === v.regiao).gb * DOLAR;

export const custoMes = v => {
  const t = TAMANHOS.find(x => x.id === v.tamanho);
  const r = REGIOES.find(x => x.id === v.regiao);
  return horaDe(t, r) * v.horas * 30 + discoMes(v);
};

/** A máquina virtual no mesmo formato de uma montagem, para o Linux não saber a diferença. */
export function maquinaVirtual(v) {
  const t = TAMANHOS.find(x => x.id === v.tamanho);
  return {
    vm: true,
    placa: { nome: diz('Máquina virtual'), slots: 1, soquete: 'VM' },
    cpu: { nome: 'EPYC', nucleos: t.nucleos / 2, video: 0, fps: 0, watts: 0 },
    ram: { nome: `${t.gb} GB`, gb: t.gb, banda: 80 },
    disco: {
      id: 'vm',
      nome: diz`Disco de ${v.disco} GB`,
      tb: v.disco / 1000,
      mbs: 500,
      ssd: true,
      m2: true,
    },
    ...(t.gpu ? { gpu1: t.gpu } : {}),
  };
}

export function avaliarNuvem(v, missao) {
  const m = maquinaVirtual(v);
  const r = REGIOES.find(x => x.id === v.regiao);
  const custo = custoMes(v);
  const itens = [
    {
      ok: custo <= missao.mes,
      texto: diz`R$ ${num(Math.round(custo))} por mês, o limite é R$ ${num(missao.mes)}`,
    },
    {
      ok: m.ram.gb >= missao.ram,
      texto: diz`${m.ram.gb} GB de memória, o objetivo pede ${missao.ram} GB`,
    },
  ];
  if (missao.latencia) {
    itens.push({
      ok: r.ms <= missao.latencia,
      texto: diz`${r.nome} responde em ${r.ms} ms para quem está no Brasil. O limite é ${missao.latencia} ms`,
    });
  }
  if (missao.disco) {
    itens.push({
      ok: v.disco >= missao.disco,
      texto: diz`Disco de ${v.disco} GB, o sistema e o modelo pedem ${missao.disco} GB`,
    });
  }
  for (const p of missao.portas) {
    itens.push({
      ok: v.portas.includes(p),
      texto: v.portas.includes(p)
        ? p === 22
          ? diz('Porta 22 aberta, para entrar por SSH')
          : diz('Porta 80 aberta, para o site aparecer')
        : p === 22
          ? diz('Porta 22 fechada: você não consegue entrar por SSH')
          : diz('Porta 80 fechada: ninguém consegue abrir o site'),
    });
  }
  if (missao.modelo) itens.push(itemModelo(m, missao));
  return itens;
}
