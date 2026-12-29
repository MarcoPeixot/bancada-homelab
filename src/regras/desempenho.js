// Quanto a máquina rende: modelos de IA em tokens/s e jogos em quadros por segundo.
import { diz } from '../idioma.js';
import { memoriaGpuMac } from './mac.js';
import { gpus } from './montagem.js';

// arquivo: GGUF Q4_K_M; contexto: cache KV de 8 mil tokens. Em GB.
export const MODELOS = {
  m8: {
    nome: 'Llama 3.1 8B',
    tag: 'llama3.1:8b',
    hash: '46e0c10c039e',
    arquivo: 4.9,
    contexto: 1.1,
  },
  m32: { nome: 'Qwen3 32B', tag: 'qwen3:32b', hash: '030ee887880f', arquivo: 19.8, contexto: 2.1 },
  m70: {
    nome: 'Llama 3.3 70B',
    tag: 'llama3.3:70b',
    hash: 'a6eb4748fd29',
    arquivo: 42.5,
    contexto: 2.7,
  },
};

// base: quadros por segundo com a placa de índice 100 em 1080p. cpu: quanto o teto do processador
// rende neste jogo.
export const JOGOS = {
  mundo: { nome: diz('Corrida em mundo aberto'), base: 70, cpu: 1, vram: 1 },
  arena: { nome: diz('Treino de mira competitivo'), base: 230, cpu: 2.4, vram: 0.5 },
};

export const TELAS = {
  '1080p': { fator: 1, vram: 8 },
  '1440p': { fator: 0.68, vram: 10 },
  '4K': { fator: 0.37, vram: 12 },
};

/**
 * Quadros por segundo estimados e quem está segurando. Só uma placa trabalha: jogos atuais não
 * somam duas.
 */
export function quadros(m, jogo, tela) {
  const g = gpus(m).toSorted((a, b) => b.fps - a.fps)[0];
  const falta = g && g.vram < tela.vram * jogo.vram;
  const placa = ((g?.fps ?? m.cpu.video) / 100) * jogo.base * tela.fator * (falta ? 0.6 : 1);
  const cpu = m.cpu.fps * jogo.cpu;
  return {
    fps: Math.min(placa, cpu),
    limite: placa > cpu ? 'processador' : falta ? 'VRAM' : diz('placa de vídeo'),
    uso: Math.min(1, cpu / placa),
  };
}

/** Estima onde o modelo roda e a quantos tokens/s. Gerar um token exige ler todos os pesos,
 *  então o tempo é tamanho ÷ banda de cada memória, com 60% de eficiência. */
export function rodar(m, modelo) {
  const total = modelo.arquivo + modelo.contexto;
  const k = m.placa?.canal ?? 2; // com um canal só, a memória entrega metade
  if (m.placa?.mac && !m.semMetal) {
    const cabe = memoriaGpuMac(m.ram.gb);
    const carga = (modelo.arquivo * 1000) / m.disco.mbs;
    return total <= cabe
      ? {
          onde: diz('inteiro na GPU, pela memória unificada'),
          tps: (0.6 * m.ram.banda) / modelo.arquivo,
          carga,
          uso: [total],
          naGpu: 1,
        }
      : { onde: diz('não carrega: falta memória'), tps: 0, carga, falta: total };
  }
  const uso = []; // GB em cada placa, da mais rápida para a mais lenta
  let resta = total;
  let tempo = 0;
  for (const g of gpus(m).sort((a, b) => b.banda - a.banda)) {
    const parte = Math.min(resta, g.vram - 0.5); // 0,5 GB do driver
    resta -= parte;
    uso.push(parte);
    tempo += ((parte / total) * modelo.arquivo) / g.banda;
  }
  const carga = (modelo.arquivo * 1000) / m.disco.mbs;
  if (resta < 1e-6) return { onde: diz('inteiro na GPU'), tps: 0.6 / tempo, carga, uso, naGpu: 1 };
  if (resta > m.ram.gb - 4) {
    return { onde: diz('não carrega: falta memória'), tps: 0, carga, falta: resta }; // 4 GB do sistema
  }
  const onde =
    resta < total
      ? diz`${Math.round(100 * (1 - resta / total))}% na GPU, resto na RAM`
      : diz('só na RAM');
  return {
    onde,
    tps: 0.6 / (tempo + ((resta / total) * modelo.arquivo) / ((m.ram.banda * k) / 2)),
    carga,
    uso,
    naGpu: 1 - resta / total,
  };
}
