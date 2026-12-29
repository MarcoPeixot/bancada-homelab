// Tipos, erros e funções que já vêm no Python.
import { diz } from '../idioma.js';
import * as S from '../linux/sistema.js';
import { abrirArquivo, escrever, gravarArquivo, soltarSaida } from './arquivos.js';
import {
  NUM,
  atributo,
  chamar,
  iterar,
  lista,
  metodo,
  operar,
  ordem,
  temMetodo,
  verdade,
} from './execucao.js';
import { METODOS, ordenar, proximo } from './metodos.js';
import { formatar, repr, str } from './texto.js';
import {
  Arquivo,
  Bytes,
  Classe,
  Conj,
  Dic,
  ERROS,
  ErroPy,
  Estatico,
  Faixa,
  Fun,
  Gerador,
  I,
  Mapa,
  Metodo,
  N,
  Nat,
  Obj,
  PrecisaEntrada,
  Prop,
  Super,
  TIPOS,
  Tupla,
  chave,
  execucao,
  ident,
  lancar,
  nat,
  tipoDe,
} from './valores.js';

const paraInt = (v = 0n, base) => {
  if (typeof v === 'bigint') return v;
  if (typeof v === 'boolean') return BigInt(v);
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) {
      lancar(
        'ValueError',
        `cannot convert float ${Number.isNaN(v) ? 'NaN' : 'infinity'} to integer`,
      );
    }
    return I(v);
  }
  if (typeof v === 'string') {
    const t = v.trim().replace(/_/g, '');
    const b = N(base ?? 10n);
    if (b === 10 && /^[+-]?\d+$/.test(t)) return BigInt(t.replace('+', ''));
    if (b !== 10) {
      const n = parseInt(t.replace(/^0[xbo]/i, ''), b);
      if (!Number.isNaN(n)) return I(n);
    }
    lancar('ValueError', `invalid literal for int() with base ${b}: ${repr(v)}`);
  }
  if (temMetodo(v, '__int__')) return metodo(v, '__int__');
  lancar(
    'TypeError',
    `int() argument must be a string, a bytes-like object or a real number, not '${tipoDe(v).nome}'`,
  );
};

const paraFloat = (v = 0) => {
  if (NUM(v)) return N(v);
  if (typeof v === 'string') {
    const t = v.trim().replace(/_/g, '');
    if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return parseFloat(t);
    const e = t.toLowerCase().match(/^([+-]?)(inf(inity)?|nan)$/);
    if (e) return e[2] === 'nan' ? NaN : e[1] === '-' ? -Infinity : Infinity;
    lancar('ValueError', `could not convert string to float: ${repr(v)}`);
  }
  if (temMetodo(v, '__float__')) return metodo(v, '__float__');
  lancar(
    'TypeError',
    `float() argument must be a string or a real number, not '${tipoDe(v).nome}'`,
  );
};

const tipo = (nome, nova, base) => {
  TIPOS[nome] = new Classe(nome, base ? [base] : [], {}, nova);
};

tipo('object', () => new Obj(TIPOS.object));

for (const [n, f, b] of [
  ['int', ([v], kw) => paraInt(v, kw.base)],
  ['float', ([v]) => paraFloat(v)],
  ['str', ([v]) => (v === undefined ? '' : v instanceof Bytes ? v.v : str(v))],
  ['list', ([v]) => (v === undefined ? [] : [...iterar(v)])],
  ['tuple', ([v]) => new Tupla(v === undefined ? [] : [...iterar(v)])],
  ['set', ([v]) => new Conj(v === undefined ? [] : [...iterar(v)])],
  ['bytes', ([v]) => new Bytes(v?.v ?? v ?? '')],
  [
    'dict',
    ([v], kw) => {
      const d = new Dic(
        v === undefined ? [] : v instanceof Dic ? [...v.m.values()] : lista(v).map(x => lista(x)),
      );
      for (const k in kw) d.set(k, kw[k]);
      return d;
    },
  ],
  [
    'range',
    a => {
      const [x, y, p] = a.map(v =>
        typeof v === 'bigint'
          ? v
          : typeof v === 'boolean'
            ? BigInt(v)
            : lancar('TypeError', `'${tipoDe(v).nome}' object cannot be interpreted as an integer`),
      );
      if (p === 0n) lancar('ValueError', 'range() arg 3 must not be zero');
      return a.length === 1 ? new Faixa(0n, x, 1n) : new Faixa(x, y, p ?? 1n);
    },
  ],
  ['type', ([v]) => tipoDe(v)],
  ['NoneType'],
  ['generator'],
  ['module'],
  ['TextIOWrapper'],
  ['function'],
  ['method'],
  ['builtin_function_or_method'],
]) {
  tipo(n, f ?? (() => null), b ?? TIPOS.object);
}

tipo('bool', ([v]) => verdade(v ?? false), TIPOS.int);
TIPOS.int.nova = ([v, b], kw) => paraInt(v, b ?? kw.base);

for (const [n, b] of [
  ['BaseException'],
  ['Exception', 'BaseException'],
  ['KeyboardInterrupt', 'BaseException'],
  ['SystemExit', 'BaseException'],
  ...'ArithmeticError LookupError ValueError TypeError NameError AttributeError ImportError OSError RuntimeError StopIteration AssertionError MemoryError EOFError'
    .split(' ')
    .map(x => [x, 'Exception']),
  ['ZeroDivisionError', 'ArithmeticError'],
  ['OverflowError', 'ArithmeticError'],
  ['IndexError', 'LookupError'],
  ['KeyError', 'LookupError'],
  ['UnboundLocalError', 'NameError'],
  ['ModuleNotFoundError', 'ImportError'],
  ['FileNotFoundError', 'OSError'],
  ['PermissionError', 'OSError'],
  ['IsADirectoryError', 'OSError'],
  ['FileExistsError', 'OSError'],
  ['ConnectionError', 'OSError'],
  ['URLError', 'OSError'],
  ['UnsupportedOperation', 'OSError'],
  ['RecursionError', 'RuntimeError'],
  ['NotImplementedError', 'RuntimeError'],
  ['JSONDecodeError', 'ValueError'],
  ['CalledProcessError', 'Exception'],
]) {
  ERROS[n] = new Classe(n, b ? [ERROS[b]] : [TIPOS.object]);
}

ERROS.BaseException.attrs.set(
  '__init__',
  Object.assign(
    nat('__init__', ([eu, ...a]) => {
      eu.attrs.set('args', new Tupla(a));
    }),
    { liga: true },
  ),
);

ERROS.OSError.attrs.set(
  '__str__',
  Object.assign(
    nat('__str__', ([eu]) => eu.attrs.get('_msg') ?? eu.attrs.get('args').v.map(str).join(', ')),
    { liga: true },
  ),
);

const ehTipo = (v, t) =>
  (t instanceof Tupla ? t.v : [t]).some(x => x instanceof Classe && tipoDe(v).mro.includes(x));

const extremo = (nome, s) =>
  nat(nome, (a, kw) => {
    const xs = a.length === 1 ? lista(a[0]) : a;
    const k = kw.key ? x => chamar(kw.key, [x]) : x => x;
    if (!xs.length) {
      return 'default' in kw
        ? kw.default
        : lancar('ValueError', `${nome}() iterable argument is empty`);
    }
    return xs.reduce((m, x) => (ordem(k(x), k(m)) * s > 0 ? x : m));
  });

const tamanho = v => {
  if (v instanceof Mapa) return I(v.m.size);
  if (typeof v === 'string') return I([...v].length);
  if (Array.isArray(v)) return I(v.length);
  if (v instanceof Tupla || v instanceof Bytes) return I(v.v.length);
  if (v instanceof Faixa) return v.n;
  if (temMetodo(v, '__len__')) return metodo(v, '__len__');
  lancar('TypeError', `object of type '${tipoDe(v).nome}' has no len()`);
};

const arredondar = (v, n) => {
  if (typeof v === 'bigint' || (n !== undefined && Object.is(v, -0))) return v;
  const f = 10 ** N(n ?? 0n);
  const x = v * f;
  const r = Math.round(x);
  const par = Math.abs(x % 1) === 0.5 && r % 2 ? r - 1 : r;
  return n === undefined || n === null
    ? I(par)
    : Number(n > 0n && Math.abs(v) < 1e15 ? +v.toFixed(N(n)) : par / f);
};

function lerEntrada(pergunta) {
  const { c } = execucao;
  if (c.cano || c.stdin) {
    escrever(pergunta);
    if (execucao.stdin === undefined) execucao.stdin = c.stdin;
    if (!execucao.stdin) lancar('EOFError', 'EOF when reading a line');
    const i = execucao.stdin.indexOf('\n');
    const l = i < 0 ? execucao.stdin : execucao.stdin.slice(0, i);
    execucao.stdin = i < 0 ? '' : execucao.stdin.slice(i + 1);
    return l;
  }
  soltarSaida(true);
  const p = execucao.pendente + pergunta;
  execucao.pendente = '';
  const t = c.conversa;
  if (t && t.i < t.entradas.length) return t.entradas[t.i++];
  throw new PrecisaEntrada(p);
}

export const BASE = {
  ...ERROS,
  ...Object.fromEntries(
    [
      'int',
      'float',
      'str',
      'list',
      'tuple',
      'set',
      'bytes',
      'dict',
      'range',
      'type',
      'bool',
      'object',
    ].map(n => [n, TIPOS[n]]),
  ),
  IOError: ERROS.OSError,
  frozenset: TIPOS.set,
  ...Object.fromEntries(
    Object.entries({
      print: (a, kw) => {
        const t =
          a.map(str).join(kw.sep == null ? ' ' : str(kw.sep)) +
          (kw.end === undefined || kw.end === null ? '\n' : str(kw.end));
        if (kw.file instanceof Arquivo) {
          gravarArquivo(kw.file, t);
        } else {
          escrever(t);
        }
      },
      input: ([p]) => lerEntrada(p === undefined ? '' : str(p)),
      len: ([v]) => tamanho(v),
      abs: ([v]) =>
        temMetodo(v, '__abs__')
          ? metodo(v, '__abs__')
          : NUM(v)
            ? v < 0
              ? -v
              : v
            : lancar('TypeError', `bad operand type for abs(): '${tipoDe(v).nome}'`),
      sum: ([xs, i]) => {
        let t = i ?? 0n;
        for (const x of iterar(xs)) t = operar('+', t, x);
        return t;
      },
      round: ([v, n], kw) =>
        NUM(v)
          ? arredondar(v, n ?? kw.ndigits)
          : temMetodo(v, '__round__')
            ? metodo(v, '__round__', n ?? null)
            : lancar('TypeError', `type ${tipoDe(v).nome} doesn't define __round__ method`),
      sorted: ([xs], kw) => ordenar(lista(xs), kw),
      reversed: ([xs]) => new Gerador(lista(xs).toReversed().values()),
      enumerate: ([xs, i], kw) =>
        new Gerador(
          (function* () {
            let k = i ?? kw.start ?? 0n;
            for (const x of iterar(xs)) yield new Tupla([k++, x]);
          })(),
        ),
      zip: xs =>
        new Gerador(
          (function* () {
            const its = xs.map(x => iterar(x));
            for (;;) {
              const r = its.map(x => x.next());
              if (!r.length || r.some(x => x.done)) return;
              yield new Tupla(r.map(x => x.value));
            }
          })(),
        ),
      map: ([f, ...xs]) =>
        new Gerador(
          (function* () {
            const its = xs.map(x => iterar(x));
            for (;;) {
              const r = its.map(x => x.next());
              if (r.some(x => x.done)) return;
              yield chamar(
                f,
                r.map(x => x.value),
              );
            }
          })(),
        ),
      filter: ([f, xs]) =>
        new Gerador(
          (function* () {
            for (const x of iterar(xs)) if (verdade(f === null ? x : chamar(f, [x]))) yield x;
          })(),
        ),
      any: ([xs]) => {
        for (const x of iterar(xs)) if (verdade(x)) return true;
        return false;
      },
      all: ([xs]) => {
        for (const x of iterar(xs)) if (!verdade(x)) return false;
        return true;
      },
      open: ([n, m], kw) => abrirArquivo(n, m ?? kw.mode ?? 'r'),
      chr: ([n]) => String.fromCodePoint(N(n)),
      ord: ([t]) => I(t.codePointAt(0)),
      hex: ([n]) => formatar(n, '#x'),
      bin: ([n]) => formatar(n, '#b'),
      oct: ([n]) => formatar(n, '#o'),
      divmod: ([a, b]) => new Tupla([operar('//', a, b), operar('%', a, b)]),
      pow: ([a, b, m]) =>
        m === undefined
          ? operar('**', a, b)
          : (() => {
              let r = 1n;
              for (a %= m; b > 0n; b >>= 1n, a = (a * a) % m) if (b & 1n) r = (r * a) % m;
              return r;
            })(),
      repr: ([v]) => repr(v),
      format: ([v, s]) => formatar(v, s ?? ''),
      id: ([v]) => I(typeof v === 'object' && v ? ident(v) * 4112 + 0x3a10c40 : 9000000),
      hash: ([v]) => I(parseInt(S.codigo(chave(v)).slice(0, 10), 16)),
      iter: ([v]) =>
        v instanceof Gerador
          ? v
          : temMetodo(v, '__iter__')
            ? metodo(v, '__iter__')
            : new Gerador(iterar(v)),
      next: ([g, p]) => proximo(g, p),
      callable: ([v]) =>
        [Fun, Nat, Metodo, Classe].some(k => v instanceof k) || temMetodo(v, '__call__'),
      isinstance: ([v, t]) => ehTipo(v, t),
      issubclass: ([a, b]) => (b.v ?? [b]).some(x => a.mro.includes(x)),
      getattr: ([o, n, p]) => {
        try {
          return atributo(o, n);
        } catch (e) {
          if (p !== undefined && e instanceof ErroPy) return p;
          throw e;
        }
      },
      hasattr: ([o, n]) => {
        try {
          atributo(o, n);
          return true;
        } catch (e) {
          if (e instanceof ErroPy) return false;
          throw e;
        }
      },
      setattr: ([o, n, v]) => {
        o.attrs.set(n, v);
      },
      vars: ([o]) => new Dic([...o.attrs]),
      dir: ([o], kw, e) =>
        [
          ...new Set(
            o === undefined
              ? [...(e ?? execucao.global).v.keys()]
              : o.attrs
                ? [
                    ...o.attrs.keys(),
                    ...(o.cls?.mro ?? o.mro ?? []).flatMap(c => [...c.attrs.keys()]),
                  ]
                : Object.keys(METODOS[tipoDe(o).nome] ?? {}),
          ),
        ].sort(),
      super: () => {
        const q = execucao.pilha.at(-1);
        return new Super(q.eu, q.f?.classe ?? lancar('RuntimeError', 'super(): no arguments'));
      },
      property: ([f]) => new Prop(f),
      staticmethod: ([f]) => new Estatico(f),
      classmethod: ([f]) => new Estatico(f, true),
      exit: ([n]) => sair(n),
      quit: ([n]) => sair(n),
      help: () => {
        escrever(
          diz(
            'O help() do Python de verdade abre o manual de uma função. Aqui, use dir(coisa) para ver o que ela sabe fazer.\n',
          ),
        );
      },
    }).map(([n, f]) => [n, nat(n, f)]),
  ),
  min: extremo('min', -1),
  max: extremo('max', 1),
  __name__: '__main__',
  NotImplemented: null,
};

export const sair = n => lancar('SystemExit', ...(n === undefined ? [] : [n]));
