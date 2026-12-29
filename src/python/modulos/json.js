// Módulo json.
import { diz } from '../../idioma.js';
import { NUM, chamar, ordem, verdade } from '../execucao.js';
import { flutuante, str } from '../texto.js';
import { Bytes, Dic, N, Tupla, lancar, tipoDe } from '../valores.js';

export const paraJs = v =>
  v === null || typeof v === 'boolean' || typeof v === 'string'
    ? v
    : NUM(v)
      ? N(v)
      : Array.isArray(v) || v instanceof Tupla
        ? (v.v ?? v).map(paraJs)
        : v instanceof Dic
          ? Object.fromEntries([...v.m.values()].map(([k, x]) => [str(k), paraJs(x)]))
          : lancar('TypeError', `Object of type ${tipoDe(v).nome} is not JSON serializable`);

export function jsonDe(v, rec, asc, ord, pad, nivel = 0) {
  const nl = rec == null ? '' : '\n' + ' '.repeat(N(rec) * (nivel + 1));
  const fim = rec == null ? '' : '\n' + ' '.repeat(N(rec) * nivel);
  const sep = rec == null ? ', ' : ',' + nl;
  if (typeof v === 'number') return flutuante(v);
  if (typeof v === 'string') {
    return JSON.stringify(v).replace(/[\u0080-\uffff]/g, c =>
      asc ? '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0') : c,
    );
  }
  if (Array.isArray(v) || v instanceof Tupla) {
    const x = v.v ?? v;
    return x.length
      ? `[${nl}${x.map(y => jsonDe(y, rec, asc, ord, pad, nivel + 1)).join(sep)}${fim}]`
      : '[]';
  }
  if (v instanceof Dic) {
    const p = [...v.m.values()];
    if (ord) p.sort((a, b) => ordem(a[0], b[0]));
    return p.length
      ? `{${nl}${p.map(([k, x]) => `${jsonDe(str(k), null, asc)}: ${jsonDe(x, rec, asc, ord, pad, nivel + 1)}`).join(sep)}${fim}}`
      : '{}';
  }
  if (pad && v !== null && typeof v !== 'boolean' && typeof v !== 'bigint') {
    return jsonDe(chamar(pad, [v]), rec, asc, ord, pad, nivel);
  }
  return String(paraJs(v));
}

export const deJson = (t, kw = {}) => {
  const pf = kw.parse_float;
  const falta = Object.keys(kw).find(k => k !== 'parse_float');
  if (falta) lancar('NotImplementedError', diz`json: ${falta} não existe neste simulador`);
  if (t instanceof Bytes) t = t.v;
  try {
    JSON.parse(t);
  } catch {
    lancar(
      'JSONDecodeError',
      /^\s*$/.test(t)
        ? 'Expecting value: line 1 column 1 (char 0)'
        : 'Expecting property name or value: line 1 column 1 (char 0)',
    );
  }
  const conv = v =>
    typeof v === 'string'
      ? v[0] === '\u0002'
        ? BigInt(v.slice(1))
        : v[0] === '\u0003'
          ? chamar(pf, [v.slice(1)])
          : v
      : Array.isArray(v)
        ? v.map(conv)
        : v && typeof v === 'object'
          ? new Dic(Object.entries(v).map(([k, x]) => [k, conv(x)]))
          : v;
  return conv(
    JSON.parse(
      t.replace(/"(?:[^"\\]|\\.)*"|-?\d+(\.\d+)?([eE][+-]?\d+)?/g, (x, f, e) =>
        x[0] === '"' ? x : !f && !e ? `"\\u0002${x}"` : pf ? `"\\u0003${x}"` : x,
      ),
    ),
  );
};

export const texto = v => (v instanceof Bytes ? v.v : v);

export const jsonDumps = ([v], kw) =>
  jsonDe(
    v,
    kw.indent ?? null,
    kw.ensure_ascii ?? true,
    verdade(kw.sort_keys ?? false),
    kw.default ?? null,
  );
