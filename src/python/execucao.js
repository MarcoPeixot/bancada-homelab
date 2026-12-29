// Execução: nomes, chamadas, atributos, índices, iteração, contas e comparações.
import { lerLinha } from './arquivos.js';
import { BASE } from './embutidos.js';
import { METODOS } from './metodos.js';
import { porcento, repr, str } from './texto.js';
import {
  Arquivo,
  Bytes,
  Classe,
  Conj,
  Dic,
  ERROS,
  ErroPy,
  Escopo,
  Estatico,
  Faixa,
  Fun,
  Gerador,
  I,
  Mapa,
  Metodo,
  Modulo,
  N,
  Nat,
  Obj,
  PASSOS,
  Prop,
  Super,
  Tupla,
  execucao,
  lancar,
  nat,
  tipoDe,
} from './valores.js';

export const passo = () => {
  if (++execucao.passos > PASSOS) {
    execucao.infinito = true;
    lancar('KeyboardInterrupt');
  }
};

export function* rodarBloco(b, e) {
  for (const x of b) {
    passo();
    execucao.pilha.at(-1).l = x.l || execucao.pilha.at(-1).l;
    const r = x.f ? x.f(e) : yield* x.g(e);
    if (r) return r;
  }
}

export const escoar = it => {
  let r;
  do r = it.next();
  while (!r.done);
  return r.value;
};

export const abrirItens = (itens, e) =>
  itens.flatMap(x => (x.k === 'estrela' ? lista(x.x.v(e)) : [x.v(e)]));

export const padroes = (p, e) => p.map(x => ({ ...x, v: x.p ? x.p.v(e) : undefined }));

export const por = (e, n, v) => {
  (e.fora?.get(n) ?? e).v.set(n, v);
};

export function achar(e, n) {
  const f = e.fora?.get(n);
  if (f?.v.has(n)) return f.v.get(n);
  for (let q = e; q; q = q.pai) if (q.v.has(n)) return q.v.get(n);
  return Object.hasOwn(BASE, n) ? BASE[n] : naoAchou(n);
}

export function naoAchou(n) {
  lancar(
    'NameError',
    `name '${n}' is not defined${['math', 'os', 'sys', 'json', 'random', 'time', 'datetime', 're', 'subprocess'].includes(n) ? `. Did you forget to import '${n}'?` : ''}`,
  );
}

export function atribuir(a, v, e) {
  if (a.k === 'nome') return por(e, a.nome, v);
  if (a.k === 'grupo') return atribuir(a.dentro, v, e);
  if (a.k === 'attr') {
    const o = a.o.v(e);
    if (!o?.attrs) lancar('AttributeError', `'${tipoDe(o).nome}' object has no attribute '${a.n}'`);
    o.attrs.set(a.n, v);
    return;
  }
  if (a.k === 'item') return porItem(a.o.v(e), a.ix.v(e), v);
  const xs = lista(v, 'unpack');
  const n = a.itens.length;
  const s = a.itens.findIndex(x => x.k === 'estrela');
  if (s < 0 ? xs.length !== n : xs.length < n - 1) {
    lancar(
      'ValueError',
      xs.length < n
        ? `not enough values to unpack (expected ${n}, got ${xs.length})`
        : `too many values to unpack (expected ${n})`,
    );
  }
  a.itens.forEach((x, k) =>
    k === s
      ? atribuir(x.x, xs.slice(k, xs.length - (n - 1 - k)), e)
      : atribuir(x, xs[s >= 0 && k > s ? xs.length - (n - k) : k], e),
  );
}

/** Estouro de pilha ou de memória do JavaScript vira o erro que o Python daria. */
export function converter(x) {
  if (!(x instanceof RangeError)) return x;
  execucao.pilha.length = Math.min(execucao.pilha.length, 4);
  try {
    return lancar(
      /BigInt|length|count/i.test(x.message) ? 'MemoryError' : 'RecursionError',
      ...(/BigInt|length|count/i.test(x.message) ? [] : ['maximum recursion depth exceeded']),
    );
  } catch (e) {
    return e;
  }
}

export const metodo = (o, n, ...a) => chamar(atributo(o, n), a);
export const temMetodo = (o, n) => o instanceof Obj && o.cls.mro.some(c => c.attrs.has(n));

export function chamar(f, args, kw = {}, e) {
  if (f instanceof Nat) return f.f(args, kw, e) ?? null;
  if (f instanceof Metodo) return chamar(f.f, [f.eu, ...args], kw, e);
  if (f instanceof Classe) {
    if (f.nova) return f.nova(args, kw);
    const o = new Obj(f);
    const ini = f.mro.find(c => c.attrs.has('__init__'));
    if (f.mro.includes(ERROS.BaseException)) o.attrs.set('args', new Tupla(args));
    if (ini) {
      chamar(ini.attrs.get('__init__'), [o, ...args], kw);
    } else if (args.length && !f.mro.includes(ERROS.BaseException)) {
      lancar('TypeError', `${f.nome}() takes no arguments`);
    }
    return o;
  }
  if (temMetodo(f, '__call__')) return chamar(atributo(f, '__call__'), args, kw);
  if (!(f instanceof Fun)) lancar('TypeError', `'${tipoDe(f).nome}' object is not callable`);
  const q = new Escopo(f.env);
  const resto = { ...kw };
  const pos = f.params.filter(p => !p.d && !p.dd && !p.so);
  let faltam = [];
  if (args.length > pos.length && !f.params.some(p => p.d)) {
    lancar(
      'TypeError',
      `${f.nome}() takes ${pos.length} positional argument${pos.length === 1 ? '' : 's'} but ${args.length} ${args.length === 1 ? 'was' : 'were'} given`,
    );
  }
  for (const p of f.params) {
    if (p.d) {
      q.v.set(p.n, new Tupla(args.slice(pos.length)));
      continue;
    }
    if (p.dd) {
      q.v.set(p.n, new Dic(Object.entries(resto)));
      for (const k in resto) delete resto[k];
      continue;
    }
    const k = p.so ? -1 : pos.indexOf(p);
    if (k >= 0 && k < args.length) {
      if (Object.hasOwn(resto, p.n)) {
        lancar('TypeError', `${f.nome}() got multiple values for argument '${p.n}'`);
      }
      q.v.set(p.n, args[k]);
    } else if (Object.hasOwn(resto, p.n)) {
      q.v.set(p.n, resto[p.n]);
      delete resto[p.n];
    } else if (p.v !== undefined) {
      q.v.set(p.n, p.v);
    } else {
      faltam.push(`'${p.n}'`);
    }
  }
  if (Object.keys(resto).length) {
    lancar(
      'TypeError',
      `${f.nome}() got an unexpected keyword argument '${Object.keys(resto)[0]}'`,
    );
  }
  if (faltam.length) {
    lancar(
      'TypeError',
      `${f.nome}() missing ${faltam.length} required positional argument${faltam.length > 1 ? 's' : ''}: ${faltam.join(' and ')}`,
    );
  }
  if (execucao.pilha.length > 990) lancar('RecursionError', 'maximum recursion depth exceeded');
  if (f.gera) return new Gerador(rodarBloco(f.corpo, q));
  execucao.pilha.push({ nome: f.nome, l: 0, f, eu: args[0], arq: f.arq });
  // quando dá erro, a pilha fica como estava para o traceback; quem trata o erro acerta o tamanho
  const r = escoar(rodarBloco(f.corpo, q));
  execucao.pilha.pop();
  return r?.k === 'return' ? r.v : null;
}

export const verdade = v =>
  v === null || v === false || v === '' || v === 0 || v === 0n
    ? false
    : Array.isArray(v)
      ? v.length > 0
      : v instanceof Mapa
        ? v.m.size > 0
        : v instanceof Tupla || v instanceof Bytes
          ? v.v.length > 0
          : v instanceof Faixa
            ? v.n > 0n
            : temMetodo(v, '__bool__')
              ? metodo(v, '__bool__')
              : temMetodo(v, '__len__')
                ? metodo(v, '__len__') !== 0n
                : true;

export function* iterar(v) {
  if (typeof v === 'string') {
    yield* v;
    return;
  }
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) yield v[i];
    return;
  }
  if (v instanceof Tupla) {
    yield* v.v;
    return;
  }
  if (v instanceof Mapa) {
    yield* v.chaves();
    return;
  }
  if (v instanceof Faixa) {
    for (let x = v.a, k = v.n; k > 0n; k--, x += v.p) yield x;
    return;
  }
  if (v instanceof Gerador) {
    for (let r; !(r = v.it.next()).done;) yield r.value;
    return;
  }
  if (v instanceof Bytes) {
    for (const c of v.v) yield I(c.charCodeAt(0));
    return;
  }
  if (v instanceof Arquivo) {
    for (let l; (l = lerLinha(v));) yield l;
    return;
  }
  if (temMetodo(v, '__iter__')) {
    const it = metodo(v, '__iter__');
    if (!temMetodo(it, '__next__')) {
      yield* iterar(it);
      return;
    }
    for (;;) {
      let x;
      try {
        x = metodo(it, '__next__');
      } catch (e) {
        if (e instanceof ErroPy && e.obj.cls === ERROS.StopIteration) {
          execucao.pilha.length = Math.min(execucao.pilha.length, e.rastro.length - 1) || 1;
          return;
        }
        throw e;
      }
      yield x;
    }
  }
  lancar('TypeError', `'${tipoDe(v).nome}' object is not iterable`);
}

export function lista(v, uso) {
  if (
    (uso && !Array.isArray(v) && !(v instanceof Tupla) && [null, true, false].includes(v)) ||
    typeof v === 'bigint' ||
    typeof v === 'number'
  ) {
    lancar(
      'TypeError',
      uso
        ? `cannot unpack non-iterable ${tipoDe(v).nome} object`
        : `'${tipoDe(v).nome}' object is not iterable`,
    );
  }
  return Array.isArray(v) ? v : [...iterar(v)];
}

export function atributo(o, n) {
  if (o instanceof Obj || o instanceof Super) {
    const eu = o instanceof Super ? o.eu : o;
    const mro = o instanceof Super ? eu.cls.mro.slice(eu.cls.mro.indexOf(o.cls) + 1) : eu.cls.mro;
    if (o instanceof Obj && o.attrs.has(n)) return o.attrs.get(n);
    const c = mro.find(x => x.attrs.has(n));
    if (c) return ligar(c.attrs.get(n), eu, eu.cls);
    if (n === '__init__') return nat(n, () => null);
    if (n === '__class__') return eu.cls;
    if (n === '__dict__') return new Dic([...eu.attrs]);
    if (n === '__str__') return nat(n, () => str(eu));
    if (n === '__repr__') return nat(n, () => repr(eu));
    lancar('AttributeError', `'${eu.cls.nome}' object has no attribute '${n}'`);
  }
  if (o instanceof Classe) {
    const c = o.mro.find(x => x.attrs.has(n));
    if (c) {
      const v = c.attrs.get(n);
      return v instanceof Estatico ? (v.classe ? new Metodo(o, v.f) : v.f) : v;
    }
    if (n === '__name__') return o.nome;
    const m = METODOS[o.nome]?.[n];
    if (m) return nat(n, ([eu, ...a], kw) => m(eu, a, kw));
    lancar('AttributeError', `type object '${o.nome}' has no attribute '${n}'`);
  }
  if (o instanceof Modulo) {
    if (o.attrs.has(n)) return o.attrs.get(n);
    lancar('AttributeError', `module '${o.nome}' has no attribute '${n}'`);
  }
  if (n === '__name__' && (o instanceof Fun || o instanceof Nat)) return o.nome;
  if (n === '__doc__') return o?.doc ?? null;
  if (n === '__class__') return tipoDe(o);
  const m = METODOS[tipoDe(o).nome]?.[n];
  if (m) return nat(n, (a, kw) => m(o, a, kw));
  lancar('AttributeError', `'${tipoDe(o).nome}' object has no attribute '${n}'`);
}

const ligar = (v, eu, cls) =>
  v instanceof Fun || (v instanceof Nat && v.liga)
    ? new Metodo(eu, v)
    : v instanceof Prop
      ? chamar(v.f, [eu])
      : v instanceof Estatico
        ? v.classe
          ? new Metodo(cls, v.f)
          : v.f
        : v;

export const indice = (i, n, nome) => {
  if (typeof i === 'boolean') i = BigInt(i);
  if (typeof i !== 'bigint') {
    lancar(
      'TypeError',
      nome === 'string'
        ? `string indices must be integers, not '${tipoDe(i).nome}'`
        : `${nome} indices must be integers or slices, not ${tipoDe(i).nome}`,
    );
  }
  const k = Number(i) + (i < 0n ? n : 0);
  if (k < 0 || k >= n) {
    lancar('IndexError', `${nome === 'string' ? 'string' : nome} index out of range`);
  }
  return k;
};

function fatiar(xs, [a, b, p]) {
  const n = xs.length;
  const s = p === null ? 1 : N(p);
  const lim = (x, d) =>
    x === null ? d : Math.max(s < 0 ? -1 : 0, Math.min(s < 0 ? n - 1 : n, N(x) + (x < 0n ? n : 0)));
  if (!s) lancar('ValueError', 'slice step cannot be zero');
  const r = [];
  for (
    let i = lim(a, s < 0 ? n - 1 : 0), f = lim(b, s < 0 ? -1 : n);
    s > 0 ? i < f : i > f;
    i += s
  ) {
    r.push(xs[i]);
  }
  return r;
}

export function pegarItem(o, i) {
  if (o instanceof Dic) {
    const v = o.get(i);
    if (v !== undefined) return v;
    if (o.padrao) {
      const d = chamar(o.padrao, []);
      if (!o.conta) o.set(i, d);
      return d;
    }
    lancar('KeyError', i);
  }
  if (temMetodo(o, '__getitem__')) return metodo(o, '__getitem__', i);
  if (o?.vista) lancar('TypeError', `'${o.vista}' object is not subscriptable`);
  const xs = Array.isArray(o)
    ? o
    : o instanceof Tupla
      ? o.v
      : typeof o === 'string'
        ? [...o]
        : o instanceof Faixa
          ? lista(o)
          : o instanceof Bytes
            ? [...o.v]
            : lancar('TypeError', `'${tipoDe(o).nome}' object is not subscriptable`);
  if (i?.fatia) {
    const r = fatiar(xs, i.fatia);
    return typeof o === 'string'
      ? r.join('')
      : o instanceof Tupla
        ? new Tupla(r)
        : o instanceof Bytes
          ? new Bytes(r.join(''))
          : r;
  }
  const v = xs[indice(i, xs.length, typeof o === 'string' ? 'string' : tipoDe(o).nome)];
  return o instanceof Bytes ? I(v.charCodeAt(0)) : v;
}

function porItem(o, i, v) {
  if (o instanceof Dic) return o.set(i, v);
  if (temMetodo(o, '__setitem__')) return metodo(o, '__setitem__', i, v);
  if (!Array.isArray(o)) {
    lancar('TypeError', `'${tipoDe(o).nome}' object does not support item assignment`);
  }
  if (i?.fatia) {
    const [a, b] = i.fatia.map((x, k) =>
      x === null ? [0, o.length][k] : Math.max(0, N(x) + (x < 0n ? o.length : 0)),
    );
    o.splice(a, Math.max(0, b - a), ...lista(v));
    return;
  }
  if (typeof i === 'bigint' && (Number(i) >= o.length || Number(i) < -o.length)) {
    lancar('IndexError', 'list assignment index out of range');
  }
  o[indice(i, o.length, 'list')] = v;
}

export function apagarItem(o, i) {
  if (o instanceof Dic) {
    if (!o.del(i)) lancar('KeyError', i);
  } else if (Array.isArray(o)) {
    if (i?.fatia) {
      const f = new Set(fatiar([...o.keys()], i.fatia));
      const r = o.filter((_, k) => !f.has(k));
      o.length = 0;
      o.push(...r);
    } else {
      o.splice(indice(i, o.length, 'list'), 1);
    }
  } else {
    lancar('TypeError', `'${tipoDe(o).nome}' object doesn't support item deletion`);
  }
}

export const NUM = v => typeof v === 'bigint' || typeof v === 'number' || typeof v === 'boolean';

const DUNDER = {
  '+': 'add',
  '-': 'sub',
  '*': 'mul',
  '/': 'truediv',
  '//': 'floordiv',
  '%': 'mod',
  '**': 'pow',
  '|': 'or',
  '&': 'and',
  '^': 'xor',
};

const repetir = (n, tam) => {
  const k = Math.max(0, N(n));
  if (k * tam > 2e7) lancar('MemoryError');
  return k;
};

export function operar(op, a, b) {
  passo();
  if (NUM(a) && NUM(b)) {
    if (typeof a === 'boolean') a = BigInt(a);
    if (typeof b === 'boolean') b = BigInt(b);
    if (typeof a === 'bigint' && typeof b === 'bigint') {
      switch (op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '&':
          return a & b;
        case '|':
          return a | b;
        case '^':
          return a ^ b;
        case '<<':
          return a << b;
        case '>>':
          return a >> b;
        case '/':
          if (!b) lancar('ZeroDivisionError', 'division by zero');
          return N(a) / N(b);
        case '//':
          if (!b) lancar('ZeroDivisionError', 'integer division or modulo by zero');
          {
            const q = a / b;
            return a % b !== 0n && a < 0n !== b < 0n ? q - 1n : q;
          }
        case '%':
          if (!b) lancar('ZeroDivisionError', 'integer modulo by zero');
          {
            const r = a % b;
            return r !== 0n && r < 0n !== b < 0n ? r + b : r;
          }
        case '**':
          if (b < 0n) return N(a) ** N(b);
          if (N(b) * a.toString(2).length > 4e6) lancar('MemoryError');
          return a ** b;
      }
    }
    const x = N(a);
    const y = N(b);
    switch (op) {
      case '+':
        return x + y;
      case '-':
        return x - y;
      case '*':
        return x * y;
      case '**':
        return x ** y;
      case '/':
        if (!y) lancar('ZeroDivisionError', 'float division by zero');
        return x / y;
      case '//':
        if (!y) lancar('ZeroDivisionError', 'float floor division by zero');
        return Math.floor(x / y);
      case '%':
        if (!y) lancar('ZeroDivisionError', 'float modulo');
        return x - y * Math.floor(x / y);
    }
  }
  if (op === '+') {
    if (typeof a === 'string' && typeof b === 'string') return a + b;
    if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
    if (a instanceof Tupla && b instanceof Tupla) return new Tupla([...a.v, ...b.v]);
    if (a instanceof Bytes && b instanceof Bytes) return new Bytes(a.v + b.v);
  }
  if (op === '*') {
    if (typeof b !== 'bigint' && typeof a === 'bigint') [a, b] = [b, a];
    if (typeof b === 'bigint') {
      if (typeof a === 'string') return a.repeat(repetir(b, a.length));
      if (Array.isArray(a) || a instanceof Tupla) {
        const x = a.v ?? a;
        const r = Array.from({ length: repetir(b, x.length) }, () => x).flat();
        return a.v ? new Tupla(r) : r;
      }
    }
  }
  if (op === '%' && typeof a === 'string') return porcento(a, b);
  if (a instanceof Conj && b instanceof Conj) {
    const x = a.chaves();
    const y = b.chaves();
    if (op === '|') return new Conj([...x, ...y]);
    if (op === '&') return new Conj(x.filter(k => b.has(k)));
    if (op === '-') return new Conj(x.filter(k => !b.has(k)));
    if (op === '^') return new Conj([...x.filter(k => !b.has(k)), ...y.filter(k => !a.has(k))]);
  }
  if (op === '|' && a instanceof Dic && b instanceof Dic) {
    return new Dic([...a.m.values(), ...b.m.values()]);
  }
  if (temMetodo(a, `__${DUNDER[op]}__`)) return metodo(a, `__${DUNDER[op]}__`, b);
  if (temMetodo(b, `__r${DUNDER[op]}__`)) return metodo(b, `__r${DUNDER[op]}__`, a);
  const [x, y] = [tipoDe(a).nome, tipoDe(b).nome];
  if (op === '+' && typeof a === 'string') {
    lancar('TypeError', `can only concatenate str (not "${y}") to str`);
  }
  if (op === '+' && Array.isArray(a)) {
    lancar('TypeError', `can only concatenate list (not "${y}") to list`);
  }
  if (op === '*' && (typeof a === 'string' || Array.isArray(a))) {
    lancar('TypeError', `can't multiply sequence by non-int of type '${y}'`);
  }
  lancar('TypeError', `unsupported operand type(s) for ${op}: '${x}' and '${y}'`);
}

export function igual(a, b) {
  // bigint e number comparam direto // eslint-disable-line eqeqeq
  if (NUM(a) && NUM(b)) return a == b;
  if (a === b) return true;
  if (temMetodo(a, '__eq__')) return verdade(metodo(a, '__eq__', b));
  if (temMetodo(b, '__eq__')) return verdade(metodo(b, '__eq__', a));
  const xs =
    Array.isArray(a) && Array.isArray(b)
      ? [a, b]
      : a instanceof Tupla && b instanceof Tupla
        ? [a.v, b.v]
        : null;
  if (xs) return xs[0].length === xs[1].length && xs[0].every((x, i) => igual(x, xs[1][i]));
  if (a instanceof Bytes && b instanceof Bytes) return a.v === b.v;
  if (a instanceof Mapa && b instanceof Mapa && a.constructor === b.constructor) {
    return (
      a.m.size === b.m.size && [...a.m.values()].every(([k, v]) => b.has(k) && igual(v, b.get(k)))
    );
  }
  return a instanceof Faixa && b instanceof Faixa && a.a === b.a && a.b === b.b && a.p === b.p;
}

/** Negativo, zero ou positivo, como na ordenação. */
export function ordem(a, b, op = '<') {
  if (NUM(a) && NUM(b)) return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  const x =
    Array.isArray(a) && Array.isArray(b)
      ? [a, b]
      : a instanceof Tupla && b instanceof Tupla
        ? [a.v, b.v]
        : null;
  if (x) {
    for (let i = 0; i < Math.min(x[0].length, x[1].length); i++) {
      if (!igual(x[0][i], x[1][i])) return ordem(x[0][i], x[1][i], op);
    }
    return x[0].length - x[1].length;
  }
  if (temMetodo(a, '__lt__')) return verdade(metodo(a, '__lt__', b)) ? -1 : igual(a, b) ? 0 : 1;
  if (temMetodo(b, '__lt__')) return verdade(metodo(b, '__lt__', a)) ? 1 : igual(a, b) ? 0 : -1;
  lancar(
    'TypeError',
    `'${op}' not supported between instances of '${tipoDe(a).nome}' and '${tipoDe(b).nome}'`,
  );
}

function contem(b, a) {
  if (typeof b === 'string') {
    if (typeof a !== 'string') {
      lancar('TypeError', `'in <string>' requires string as left operand, not ${tipoDe(a).nome}`);
    }
    return b.includes(a);
  }
  if (b instanceof Mapa) return b.has(a);
  if (temMetodo(b, '__contains__')) return verdade(metodo(b, '__contains__', a));
  if (b instanceof Faixa && typeof a === 'bigint') {
    return (a - b.a) % b.p === 0n && (b.p > 0n ? a >= b.a && a < b.b : a <= b.a && a > b.b);
  }
  for (const x of iterar(b)) if (igual(x, a)) return true;
  return false;
}

export function comparar(op, a, b) {
  switch (op) {
    case '==':
      return igual(a, b);
    case '!=':
      return !igual(a, b);
    case 'in':
      return contem(b, a);
    case 'not in':
      return !contem(b, a);
    case 'is':
      return a === b;
    case 'is not':
      return a !== b;
  }
  if (a instanceof Conj && b instanceof Conj) {
    const s = a.chaves().every(k => b.has(k));
    const t = b.chaves().every(k => a.has(k));
    return op === '<=' ? s : op === '>=' ? t : op === '<' ? s && !t : t && !s;
  }
  const o = ordem(a, b, op);
  return op === '<' ? o < 0 : op === '>' ? o > 0 : op === '<=' ? o <= 0 : o >= 0;
}
