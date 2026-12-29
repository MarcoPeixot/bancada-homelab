// Peças usadas por vários módulos: sorteio, objetos simples e criação de módulo.
import { Classe, I, Modulo, N, Obj, TIPOS, execucao, nat } from '../valores.js';

export const sorteio = () => {
  execucao.semente = (execucao.semente + 0x6d2b79f5) | 0;
  let t = Math.imul(execucao.semente ^ (execucao.semente >>> 15), 1 | execucao.semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Roda f e anota a resposta. Relógio, comandos e serviços passam por aqui: uma sessão do >>> refeita
 * em outra página recebe de novo o que eles responderam da primeira vez.
 */
export const anotado = f => {
  const agora = f();
  const x = execucao.passado?.length ? execucao.passado.shift() : agora;
  execucao.respostas?.push(structuredClone(x));
  return x;
};

export const entre = (a, b) => a + I(Math.floor(sorteio() * N(b - a + 1n)));

/** Objeto simples com valores e funções nativas. */
export function objeto(nome, itens) {
  const o = new Obj(new Classe(nome, [TIPOS.object]));
  for (const [k, v] of Object.entries(itens)) {
    o.attrs.set(k, typeof v === 'function' ? nat(k, v) : v);
  }
  return o;
}

export const mod = (nome, itens) =>
  new Modulo(
    nome,
    Object.fromEntries(
      Object.entries(itens).map(([k, v]) => [k, typeof v === 'function' ? nat(k, v) : v]),
    ),
  );
