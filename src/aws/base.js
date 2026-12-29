// AWS simulada: conta, região, erros e utilidades dos serviços.
// Tudo o que a pessoa cria mora na memória do processo aws-emulator: parou o processo, sumiu.
// O de verdade também é assim.
import { diz } from '../idioma.js';
import * as S from '../linux/sistema.js';

export const CONTA = '000000000000';
export const REGIAO = 'us-east-1';
export const PORTA = 9297;
/** Reconhece o certificado do emulador, criado em qualquer um dos idiomas. */
export const CERTIFICADO = /do emulador|emulator certificate/;
export const processo = s => s.processos.find(p => p.aws);
export const emulador = s => processo(s)?.aws;

export const vazio = () => ({
  baldes: {},
  tabelas: {},
  filas: {},
  topicos: {},
  funcoes: {},
  papeis: {},
  gatilhos: [],
  diarios: {},
  parametros: {},
  pendentes: [],
  porta: 9301,
});

/** Erro que a AWS devolve: código, texto e, no terminal, uma dica nossa. */
export class ErroAws extends Error {
  constructor(codigo, texto, dica) {
    super(texto);
    this.codigo = codigo;
    this.dica = dica;
  }
}

export const nao = (codigo, texto, dica) => {
  throw new ErroAws(codigo, texto, dica);
};

export const ter = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
export const arn = (srv, r) => `arn:aws:${srv}:${REGIAO}:${CONTA}:${r}`;
export const novoId = () => crypto.randomUUID();
export const agora = () => new Date().toISOString();

export const semVazio = o =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null));

// shortcut: não é MD5 nem SHA de verdade, só um texto estável por conteúdo. Trocar se alguém for
// comparar com o md5sum.
export const resumo = (t, n = 32) =>
  Array.from({ length: Math.ceil(n / 12) }, (_, i) => S.codigo(t + i))
    .join('')
    .slice(0, n);

export const lerJson = (v, codigo, texto) => {
  if (v && typeof v === 'object') return v;
  try {
    return JSON.parse(v);
  } catch {
    return nao(
      codigo,
      texto,
      diz('Confira o JSON: chaves e textos vão entre aspas duplas, e não sobra vírgula no fim.'),
    );
  }
};
