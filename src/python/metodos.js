// Métodos dos tipos embutidos: str, list, dict, set, bytes e números.
import { gravarArquivo, lerLinha, lerTudo } from './arquivos.js';
import {
  chamar,
  comparar,
  igual,
  indice,
  iterar,
  lista,
  metodo,
  operar,
  ordem,
  temMetodo,
  verdade,
} from './execucao.js';
import { formatar, formato, repr } from './texto.js';
import { Bytes, Conj, Dic, Gerador, I, N, Tupla, lancar, tipoDe } from './valores.js';

// ---- métodos dos tipos embutidos: (eu, argumentos, nomeados)
const tira = (t, x, onde) => {
  const s = x == null ? ' \t\n\r\f\v' : x;
  let a = 0;
  let b = t.length;
  if (onde !== 'r') while (a < b && s.includes(t[a])) a++;
  if (onde !== 'l') while (b > a && s.includes(t[b - 1])) b--;
  return t.slice(a, b);
};

const separa = (t, sep, n) => {
  if (sep === '') lancar('ValueError', 'empty separator');
  if (sep == null) {
    const p = t.trim().split(/\s+/).filter(Boolean);
    return n >= 0 && p.length > n + 1
      ? [...p.slice(0, n), t.trim().match(new RegExp(`^(?:\\S+\\s+){${n}}([^]*)$`))[1]]
      : p;
  }
  const p = t.split(sep);
  return n >= 0 && p.length > n + 1 ? [...p.slice(0, n), p.slice(n).join(sep)] : p;
};

export function ordenar(xs, kw) {
  const k = kw.key ?? null;
  const r = [...xs].map(x => [k ? chamar(k, [x]) : x, x]);
  r.sort((a, b) => ordem(a[0], b[0]));
  if (verdade(kw.reverse ?? false)) {
    const g = r.reverse();
    g.sort((a, b) => ordem(b[0], a[0]));
    return g.map(x => x[1]);
  }
  return r.map(x => x[1]);
}

const onde = (xs, v, nome) => {
  const i = xs.findIndex(x => igual(x, v));
  if (i < 0) {
    lancar(
      'ValueError',
      nome === 'list.remove(x)'
        ? 'list.remove(x): x not in list'
        : nome === 'list'
          ? `${repr(v)} is not in list`
          : 'tuple.index(x): x not in tuple',
    );
  }
  return i;
};

const teste = re => t => re.test(t);
const vista = (nome, l) => Object.assign(l, { vista: nome });

export const METODOS = {
  str: {
    upper: t => t.toUpperCase(),
    lower: t => t.toLowerCase(),
    casefold: t => t.toLowerCase(),
    strip: (t, [x]) => tira(t, x),
    lstrip: (t, [x]) => tira(t, x, 'l'),
    rstrip: (t, [x]) => tira(t, x, 'r'),
    split: (t, [s, n], kw) => separa(t, s ?? kw.sep, N(n ?? kw.maxsplit ?? -1)),
    rsplit: (t, [s, n]) => {
      if (n === undefined) return separa(t, s, -1);
      const p = separa(t, s, -1);
      const k = Math.max(1, p.length - N(n));
      return [p.slice(0, k).join(s ?? ' '), ...p.slice(k)];
    },
    splitlines: t => {
      const p = t.split('\n');
      if (p.at(-1) === '') p.pop();
      return p;
    },
    join: (t, [xs]) =>
      lista(xs)
        .map((x, i) =>
          typeof x === 'string'
            ? x
            : lancar(
                'TypeError',
                `sequence item ${i}: expected str instance, ${tipoDe(x).nome} found`,
              ),
        )
        .join(t),
    replace: (t, [a, b, n]) => {
      if (n === undefined) return t.replaceAll(a, () => b);
      for (let k = N(n), i = 0; k-- > 0;) {
        const j = t.indexOf(a, i);
        if (j < 0) break;
        t = t.slice(0, j) + b + t.slice(j + a.length);
        i = j + b.length;
      }
      return t;
    },
    startswith: (t, [x]) => (x.v ?? [x]).some(y => t.startsWith(y)),
    endswith: (t, [x]) => (x.v ?? [x]).some(y => t.endsWith(y)),
    find: (t, [x, i]) => I(t.indexOf(x, N(i ?? 0))),
    rfind: (t, [x]) => I(t.lastIndexOf(x)),
    index: (t, [x]) => {
      const i = t.indexOf(x);
      if (i < 0) lancar('ValueError', 'substring not found');
      return I(i);
    },
    count: (t, [x]) => I(t.split(x).length - 1),
    title: t => t.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()),
    capitalize: t => t.slice(0, 1).toUpperCase() + t.slice(1).toLowerCase(),
    swapcase: t =>
      [...t].map(c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''),
    isdigit: teste(/^\d+$/),
    isnumeric: teste(/^\d+$/),
    isdecimal: teste(/^\d+$/),
    isalpha: teste(/^\p{L}+$/u),
    isalnum: teste(/^[\p{L}\p{N}]+$/u),
    isspace: teste(/^\s+$/),
    isupper: t => t !== t.toLowerCase() && t === t.toUpperCase(),
    islower: t => t !== t.toUpperCase() && t === t.toLowerCase(),
    isidentifier: teste(/^[\p{L}_][\p{L}\p{N}_]*$/u),
    zfill: (t, [n]) => formatar(t, `0>${n}`),
    center: (t, [n, c]) => {
      const w = N(n);
      const k = Math.max(0, w - t.length);
      const e = (k >> 1) + (k & w & 1);
      return (c ?? ' ').repeat(e) + t + (c ?? ' ').repeat(k - e);
    },
    ljust: (t, [n, c]) => formatar(t, `${c ?? ' '}<${n}`),
    rjust: (t, [n, c]) => formatar(t, `${c ?? ' '}>${n}`),
    format: (t, a, kw) => formato(t, a, kw),
    encode: t => new Bytes(t),
    partition: (t, [s]) => {
      const i = t.indexOf(s);
      return new Tupla(i < 0 ? [t, '', ''] : [t.slice(0, i), s, t.slice(i + s.length)]);
    },
    removeprefix: (t, [x]) => (t.startsWith(x) ? t.slice(x.length) : t),
    removesuffix: (t, [x]) => (x && t.endsWith(x) ? t.slice(0, -x.length) : t),
  },
  list: {
    append: (l, [x]) => {
      l.push(x);
    },
    extend: (l, [x]) => {
      l.push(...lista(x));
    },
    insert: (l, [i, x]) => {
      l.splice(N(i), 0, x);
    },
    remove: (l, [x]) => {
      l.splice(onde(l, x, 'list.remove(x)'), 1);
    },
    pop: (l, [i]) => {
      if (!l.length) lancar('IndexError', 'pop from empty list');
      return l.splice(indice(i ?? -1n, l.length, 'pop'), 1)[0];
    },
    index: (l, [x]) => I(onde(l, x, 'list')),
    count: (l, [x]) => I(l.filter(y => igual(x, y)).length),
    sort: (l, a, kw) => {
      const r = ordenar(l, kw);
      l.splice(0, l.length, ...r);
    },
    reverse: l => {
      l.reverse();
    },
    copy: l => [...l],
    clear: l => {
      l.length = 0;
    },
  },
  tuple: {
    index: (t, [x]) => I(onde(t.v, x, 'tuple')),
    count: (t, [x]) => I(t.v.filter(y => igual(x, y)).length),
  },
  dict: {
    get: (d, [k, p]) => d.get(k) ?? (d.has(k) ? null : (p ?? null)),
    keys: d => vista('dict_keys', d.chaves()),
    values: d =>
      vista(
        'dict_values',
        [...d.m.values()].map(x => x[1]),
      ),
    items: d =>
      vista(
        'dict_items',
        [...d.m.values()].map(x => new Tupla([...x])),
      ),
    pop: (d, [k, p]) => {
      if (!d.has(k)) return p !== undefined ? p : lancar('KeyError', k);
      const v = d.get(k);
      d.del(k);
      return v;
    },
    popitem: d => {
      const x = [...d.m.values()].at(-1) ?? lancar('KeyError', 'popitem(): dictionary is empty');
      d.del(x[0]);
      return new Tupla(x);
    },
    update: (d, [o], kw) => {
      if (o !== undefined) {
        if (d.conta) {
          contar(d, o);
        } else {
          for (const [k, v] of o instanceof Dic ? o.m.values() : lista(o).map(x => lista(x))) {
            d.set(k, v);
          }
        }
      }
      for (const k in kw) d.set(k, kw[k]);
    },
    setdefault: (d, [k, p]) => {
      if (!d.has(k)) d.set(k, p ?? null);
      return d.get(k);
    },
    copy: d => Object.assign(new Dic([...d.m.values()]), { padrao: d.padrao, conta: d.conta }),
    clear: d => {
      d.m.clear();
    },
    most_common: (d, [n]) =>
      [...d.m.values()]
        .sort((a, b) => N(b[1]) - N(a[1]))
        .slice(0, n === undefined ? undefined : N(n))
        .map(x => new Tupla([...x])),
  },
  set: {
    add: (s, [x]) => {
      s.set(x, true);
    },
    remove: (s, [x]) => {
      if (!s.del(x)) lancar('KeyError', x);
    },
    discard: (s, [x]) => {
      s.del(x);
    },
    pop: s => {
      const k = s.chaves()[0];
      if (k === undefined) lancar('KeyError', 'pop from an empty set');
      s.del(k);
      return k;
    },
    clear: s => {
      s.m.clear();
    },
    copy: s => new Conj(s.chaves()),
    update: (s, [x]) => {
      for (const y of iterar(x)) s.set(y, true);
    },
    union: (s, [x]) => new Conj([...s.chaves(), ...lista(x)]),
    intersection: (s, [x]) => operar('&', s, new Conj(lista(x))),
    difference: (s, [x]) => operar('-', s, new Conj(lista(x))),
    symmetric_difference: (s, [x]) => operar('^', s, new Conj(lista(x))),
    issubset: (s, [x]) => comparar('<=', s, new Conj(lista(x))),
    issuperset: (s, [x]) => comparar('>=', s, new Conj(lista(x))),
    isdisjoint: (s, [x]) => !lista(x).some(y => s.has(y)),
  },
  int: { bit_length: n => I(n ? (n < 0n ? -n : n).toString(2).length : 0) },
  float: { is_integer: n => Number.isInteger(n) },
  bytes: { decode: b => b.v },
  generator: { __next__: g => proximo(g), close: () => null },
  TextIOWrapper: {
    getvalue: f => f.texto,
    read: f => lerTudo(f),
    readline: f => lerLinha(f),
    readlines: f => lista(f),
    write: (f, [t]) => gravarArquivo(f, t),
    writelines: (f, [xs]) => {
      for (const x of iterar(xs)) gravarArquivo(f, x);
    },
    close: f => {
      f.fechado = true;
    },
    flush: () => null,
    __enter__: f => f,
    __exit__: f => {
      f.fechado = true;
      return false;
    },
  },
};

export const contar = (d, xs) => {
  if (xs instanceof Dic) {
    for (const [k, v] of xs.m.values()) d.set(k, (d.get(k) ?? 0n) + v);
  } else {
    for (const x of iterar(xs)) d.set(x, (d.get(x) ?? 0n) + 1n);
  }
};

export const proximo = (g, p) => {
  if (temMetodo(g, '__next__')) return metodo(g, '__next__');
  if (!(g instanceof Gerador)) lancar('TypeError', `'${tipoDe(g).nome}' object is not an iterator`);
  const r = g.it.next();
  return r.done ? (p !== undefined ? p : lancar('StopIteration')) : r.value;
};
