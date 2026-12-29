// Placas de vídeo vistas pelo sistema e a velocidade da IA nelas.
import { diz } from '../../idioma.js';
import { rodar } from '../../regras/desempenho.js';
import { gpus } from '../../regras/montagem.js';
import { caixaOllama } from './conteineres.js';

const semVideo = ({ gpu1, gpu2, ...r }) => r;

/**
 * Placas que o sistema consegue usar: AMD funciona com o kernel, NVIDIA precisa do driver
 * carregado.
 */
export const placasAtivas = (s, m) => gpus(m).filter(g => g.amd || s.driverAtivo);

/** As que chegam ao modelo: o Ollama em contêiner só vê a placa que o docker run entregou. */
export const placasDaIA = (s, m) =>
  s.semGpu || (!s.servicos.ollama?.on && caixaOllama(s) && !caixaOllama(s).gpu)
    ? []
    : placasAtivas(s, m);

export const medir = (s, m, modelo) => {
  if (m.placa?.mac) {
    return rodar(
      s.semGpu || (!s.servicos.ollama?.on && caixaOllama(s))
        ? { ...m, semMetal: true, ram: { ...m.ram, gb: m.ram.gb / 2 } }
        : m,
      modelo,
    );
  }
  const p = placasDaIA(s, m);
  return rodar(
    { ...semVideo(m), ...(p[0] ? { gpu1: p[0] } : {}), ...(p[1] ? { gpu2: p[1] } : {}) },
    modelo,
  );
};

export const nomeGpu = g =>
  g.amd
    ? 'AMD Radeon ' + g.nome
    : 'NVIDIA ' + (g.pro ? '' : 'GeForce ') + g.nome.replace(diz(' (usada)'), '');
