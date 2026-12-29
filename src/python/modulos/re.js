// Módulo re, em cima das expressões regulares do JavaScript.
import { chamar } from '../execucao.js';
import { Dic, I, N, Tupla } from '../valores.js';
import { objeto } from './apoio.js';

const reDe = (p, f = '') => {
  try {
    return new RegExp(
      p
        .replace(/\(\?P</g, '(?<')
        .replace(/\(\?P=(\w+)\)/g, '\\k<$1>')
        .replace(/\\A/g, '^')
        .replace(/\\Z/g, '$'),
      f + 'u',
    );
  } catch {
    return new RegExp(p, f);
  }
};

const casou = m =>
  m
    ? objeto('re.Match', {
        group: a =>
          a.length > 1
            ? new Tupla(a.map(k => m[typeof k === 'string' ? 0 : N(k)] ?? null))
            : ((a[0] === undefined
                ? m[0]
                : typeof a[0] === 'string'
                  ? m.groups?.[a[0]]
                  : m[N(a[0])]) ?? null),
        groups: () => new Tupla(m.slice(1).map(x => x ?? null)),
        groupdict: () => new Dic(Object.entries(m.groups ?? {})),
        start: () => I(m.index),
        end: () => I(m.index + m[0].length),
      })
    : null;

export const RE = {
  search: ([p, t]) => casou(t.match(reDe(p))),
  match: ([p, t]) => casou(t.match(reDe(`^(?:${p})`))),
  fullmatch: ([p, t]) => casou(t.match(reDe(`^(?:${p})$`))),
  findall: ([p, t]) =>
    [...t.matchAll(reDe(p, 'g'))].map(m =>
      m.length === 1
        ? m[0]
        : m.length === 2
          ? (m[1] ?? '')
          : new Tupla(m.slice(1).map(x => x ?? '')),
    ),
  finditer: ([p, t]) => [...t.matchAll(reDe(p, 'g'))].map(casou),
  sub: ([p, r, t]) =>
    t.replace(reDe(p, 'g'), (...a) =>
      typeof r === 'string'
        ? r.replace(/\\(\d)|\\g<(\w+)>/g, (_, k, n) =>
            k ? (a[k] ?? '') : (a.at(-1)?.[n] ?? a[n] ?? ''),
          )
        : chamar(r, [
            casou(
              Object.assign(a.filter(x => typeof x === 'string').slice(0, -1), {
                index: a.find(x => typeof x === 'number'),
              }),
            ),
          ]),
    ),
  split: ([p, t]) => t.split(reDe(p)),
};
