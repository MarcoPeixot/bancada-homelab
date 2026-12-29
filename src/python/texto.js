// De valor a texto: repr, str, formatação e %.
import { NUM, atributo, metodo, temMetodo } from './execucao.js';
import {
  Arquivo,
  Bytes,
  Classe,
  Conj,
  Dic,
  ERROS,
  Faixa,
  Fun,
  Gerador,
  I,
  Metodo,
  Modulo,
  N,
  Nat,
  Obj,
  Tupla,
  ident,
  lancar,
  tipoDe,
} from './valores.js';

export function flutuante(v) {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? 'nan' : v < 0 ? '-inf' : 'inf';
  if (Object.is(v, -0)) return '-0.0';
  const a = Math.abs(v);
  if (a && (a >= 1e16 || a < 1e-4)) return v.toExponential().replace(/e([+-])(\d)$/, 'e$10$2');
  return Number.isInteger(v) ? v + '.0' : String(v);
}

export function repr(v, fundo = 0) {
  if (fundo > 20) return '...';
  const r = x => repr(x, fundo + 1);
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'bigint') return String(v);
  if (typeof v === 'number') return flutuante(v);
  if (typeof v === 'string') {
    const q = v.includes("'") && !v.includes('"') ? '"' : "'";
    return (
      q +
      v
        .replace(
          /[\\\n\t\r\x00-\x1f\x7f]/g,
          c =>
            ({ '\\': '\\\\', '\n': '\\n', '\t': '\\t', '\r': '\\r' })[c] ??
            '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0'),
        )
        .replaceAll(q, '\\' + q) +
      q
    );
  }
  if (Array.isArray(v)) {
    const t = `[${v.map(r).join(', ')}]`;
    return v.vista ? `${v.vista}(${t})` : t;
  }
  if (v instanceof Tupla) {
    return v.v.length === 1 ? `(${r(v.v[0])},)` : `(${v.v.map(r).join(', ')})`;
  }
  if (v instanceof Dic) {
    const t = `{${[...v.m.values()].map(([k, x]) => `${r(k)}: ${r(x)}`).join(', ')}}`;
    return v.conta
      ? v.m.size
        ? `Counter(${repr(new Dic([...v.m.values()].sort((a, b) => N(b[1]) - N(a[1]))))})`
        : 'Counter()'
      : v.padrao
        ? `defaultdict(${r(v.padrao)}, ${t})`
        : t;
  }
  if (v instanceof Conj) return v.m.size ? `{${v.chaves().map(r).join(', ')}}` : 'set()';
  if (v instanceof Faixa) return `range(${v.a}, ${v.b}${v.p === 1n ? '' : `, ${v.p}`})`;
  if (v instanceof Bytes) return 'b' + repr(v.v);
  if (v instanceof Obj) {
    if (temMetodo(v, '__repr__')) return metodo(v, '__repr__');
    if (v.cls.mro.includes(ERROS.BaseException)) {
      return `${v.cls.nome}(${v.attrs.get('args').v.map(r).join(', ')})`;
    }
  }
  if (v instanceof Classe) {
    return `<class '${v.attrs.has('__init__') || (!v.nova && !ERROS[v.nome]) ? '__main__.' : ''}${v.nome}'>`;
  }
  if (v instanceof Modulo) return `<module '${v.nome}'>`;
  if (v instanceof Nat) return `<built-in function ${v.nome}>`;
  const onde = '0x7f' + (ident(v) * 4112 + 0x3a10c40).toString(16).padStart(10, '0');
  return v instanceof Fun
    ? `<function ${v.nome} at ${onde}>`
    : v instanceof Arquivo
      ? `<_io.TextIOWrapper name='${v.p}' mode='${v.modo}' encoding='UTF-8'>`
      : v instanceof Gerador
        ? `<generator object at ${onde}>`
        : v instanceof Metodo
          ? `<bound method ${v.f.nome}>`
          : `<__main__.${tipoDe(v).nome} object at ${onde}>`;
}

export function str(v) {
  if (typeof v === 'string') return v;
  if (v instanceof Obj) {
    if (temMetodo(v, '__str__')) return metodo(v, '__str__');
    if (v.cls.mro.includes(ERROS.BaseException) && !temMetodo(v, '__repr__')) {
      const a = v.attrs.get('args').v;
      return !a.length
        ? ''
        : a.length === 1
          ? v.cls === ERROS.KeyError
            ? repr(a[0])
            : str(a[0])
          : repr(new Tupla(a));
    }
  }
  return repr(v);
}

const milhar = (t, s) => t.replace(/^(-?\d+)/, x => x.replace(/\B(?=(\d{3})+(?!\d))/g, s));

/** toFixed com o empate indo para o par, sinal no zero e infinito como no Python. */
function fixo(x, p) {
  if (!Number.isFinite(x)) return flutuante(x);
  let t =
    Math.abs(x) >= 1e21 ? BigInt(x).toString() + (p ? '.' + '0'.repeat(p) : '') : x.toFixed(p);
  if (
    p < 15 &&
    /^50*$/.test(
      Math.abs(x)
        .toFixed(p + 40)
        .slice(-40),
    )
  ) {
    const b = Math.floor(Math.abs(x) * 10 ** p);
    const y = (b + (b % 2)) / 10 ** p;
    t = (x < 0 ? '-' : '') + y.toFixed(p);
  }
  return Object.is(x, -0) ? '-' + t : t;
}

const expo = (x, p) =>
  Number.isFinite(x)
    ? (Object.is(x, -0) ? '-' : '') + x.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2')
    : flutuante(x);

function geral(x, p) {
  if (!Number.isFinite(x) || !x) return Object.is(x, -0) ? '-0' : x ? flutuante(x) : '0';
  const e = +x.toExponential(p - 1).split('e')[1];
  return e < -4 || e >= p ? expo(+x.toPrecision(p), undefined) : String(+x.toPrecision(p));
}

export function formatar(v, spec) {
  if (temMetodo(v, '__format__')) return metodo(v, '__format__', spec);
  if (!spec) return str(v);
  const m = spec.match(
    /^(?:(.)?([<>=^]))?([+ -])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/s,
  );
  if (!m) {
    lancar(
      'ValueError',
      `Invalid format specifier '${spec}' for object of type '${tipoDe(v).nome}'`,
    );
  }
  let [
    ,
    enche = m[5] ? '0' : ' ',
    lado = NUM(v) ? (m[5] ? '=' : '>') : '<',
    sinal,
    alt,
    ,
    larg = 0,
    sep,
    prec,
    tipo = '',
  ] = m;
  let t;
  if (NUM(v)) {
    if (typeof v === 'boolean') v = BigInt(v);
    if (tipo === 's') {
      lancar('ValueError', `Unknown format code 's' for object of type '${tipoDe(v).nome}'`);
    }
    if (tipo === 'd' && typeof v === 'number') {
      lancar('ValueError', "Unknown format code 'd' for object of type 'float'");
    }
    const x = N(v);
    const p = prec === undefined ? 6 : +prec;
    t =
      tipo && 'bxXo'.includes(tipo)
        ? (alt ? { b: '0b', x: '0x', X: '0X', o: '0o' }[tipo] : '') +
          (tipo === 'X' ? v.toString(16).toUpperCase() : v.toString({ b: 2, x: 16, o: 8 }[tipo]))
        : tipo === 'c'
          ? String.fromCodePoint(x)
          : tipo === '%'
            ? fixo(x * 100, p) + '%'
            : /[fF]/.test(tipo)
              ? fixo(x, p)
              : /[eE]/.test(tipo)
                ? expo(x, p)
                : tipo === 'g' || (prec !== undefined && !tipo)
                  ? geral(x, p || 1)
                  : typeof v === 'bigint'
                    ? String(v)
                    : flutuante(v);
    if (sep) t = milhar(t, sep);
    if ((sinal === '+' || sinal === ' ') && t[0] !== '-') t = sinal + t;
  } else {
    if (tipo && tipo !== 's') {
      lancar('ValueError', `Unknown format code '${tipo}' for object of type '${tipoDe(v).nome}'`);
    }
    t = str(v);
    if (prec !== undefined) t = t.slice(0, +prec);
  }
  const n = Math.max(0, larg - [...t].length);
  if (lado === '=') {
    const s = /^[+-]/.test(t) ? t[0] : '';
    return s + enche.repeat(n) + t.slice(s.length);
  }
  return lado === '<'
    ? t + enche.repeat(n)
    : lado === '>'
      ? enche.repeat(n) + t
      : enche.repeat(n >> 1) + t + enche.repeat(n - (n >> 1));
}

export function porcento(t, a) {
  const xs = a instanceof Tupla ? [...a.v] : [a];
  return t.replace(
    /%(?:\((\w+)\))?([-+0]*)(\d+)?(?:\.(\d+))?([sdifrxX%])/g,
    (_, k, f, w = '', p, c) => {
      if (c === '%') return '%';
      if (!k && !xs.length) lancar('TypeError', 'not enough arguments for format string');
      const v = k ? a.get(k) : xs.shift();
      if (c !== 's' && c !== 'r' && !NUM(v)) {
        lancar('TypeError', `%${c} format: a real number is required, not ${tipoDe(v).nome}`);
      }
      const x =
        c === 's'
          ? str(v)
          : c === 'r'
            ? repr(v)
            : 'di'.includes(c)
              ? String(I(N(v)))
              : c === 'f'
                ? N(v).toFixed(p ?? 6)
                : v.toString(16);
      return f.includes('-') ? x.padEnd(+w) : x.padStart(+w, f.includes('0') ? '0' : ' ');
    },
  );
}

export function formato(t, a, kw) {
  let k = 0;
  return t.replace(
    /\{\{|\}\}|\{([^{}:!]*)(?:!([rs]))?(?::([^{}]*))?\}/g,
    (x, n, conv, spec = '') => {
      if (x === '{{') return '{';
      if (x === '}}') return '}';
      const [nome, ...resto] = n.split('.');
      let v = nome === '' ? a[k++] : /^\d+$/.test(nome) ? a[+nome] : kw[nome];
      if (v === undefined) {
        lancar(
          nome === '' || /^\d/.test(nome) ? 'IndexError' : 'KeyError',
          nome === '' || /^\d/.test(nome)
            ? 'Replacement index out of range for positional args tuple'
            : nome,
        );
      }
      for (const r of resto) v = atributo(v, r);
      return formatar(conv === 'r' ? repr(v) : v, spec);
    },
  );
}
