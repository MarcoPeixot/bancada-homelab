// Máquina alugada na nuvem: regiões, tamanhos, custo e avaliação. Preços são valores de jogo.
import { diz } from '../idioma.js';
import { itemModelo } from './avaliar.js';
import { num } from './montagem.js';

// ---- nuvem: preços por hora, valores de jogo
export const REGIOES = [
  { id: 'sp', nome: 'São Paulo', ms: 12, fator: 1.35 },
  { id: 'us', nome: diz('Virgínia, EUA'), ms: 125, fator: 1 },
  { id: 'eu', nome: diz('Frankfurt, Alemanha'), ms: 210, fator: 1.1 },
];

export const TAMANHOS = [
  { id: 'p', nome: diz('Pequena'), nucleos: 2, gb: 4, hora: 0.22 },
  { id: 'm', nome: diz('Média'), nucleos: 4, gb: 16, hora: 0.95 },
  { id: 'g', nome: diz('Grande'), nucleos: 16, gb: 64, hora: 3.8 },
  {
    id: 'l4',
    nome: 'GPU L4',
    nucleos: 8,
    gb: 32,
    hora: 4.2,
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
    hora: 6.5,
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
    hora: 21,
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

export const custoMes = v => {
  const t = TAMANHOS.find(x => x.id === v.tamanho);
  const r = REGIOES.find(x => x.id === v.regiao);
  return t.hora * r.fator * v.horas * 30 + v.disco * 0.5;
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
