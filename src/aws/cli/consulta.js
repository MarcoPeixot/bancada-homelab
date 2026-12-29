// --query e --output: o pedaço da linguagem JMESPath que se usa no dia a dia.
import { diz } from '../../idioma.js';
import { falha } from './emulador.js';

// ---- --query: o pedaço da linguagem JMESPath que se usa no dia a dia
export function consultar(dado, texto) {
  const f =
    texto.match(/`[^`]*`|'[^']*'|"[^"]*"|\|\||&&|==|!=|<=|>=|\[\?|\[\*\]|\[\]|[\w-]+|[^\s]/g) ?? [];
  let i = 0;
  const ruim = () => {
    throw falha(
      'Query',
      `Bad value for --query ${texto}: invalid token: Parse error at column ${i}, token "${f[i] ?? ''}"`,
      diz("Exemplos: --query 'FunctionUrl'  --query 'Buckets[].Name'  --query 'length(Items)'"),
      252,
    );
  };
  const come = t => (f[i] === t ? !!++i : false);
  const exige = t => come(t) || ruim();
  const FUNCOES = {
    length: v => v?.length ?? Object.keys(v ?? {}).length,
    keys: v => Object.keys(v ?? {}),
    values: v => Object.values(v ?? {}),
    contains: (a, b) => !!a?.includes?.(b),
    starts_with: (a, b) => !!a?.startsWith?.(b),
    sort: v => [...(v ?? [])].sort(),
    sum: v => (v ?? []).reduce((a, b) => a + b, 0),
    join: (s, v) => (v ?? []).join(s),
    max: v => (v ?? []).reduce((a, b) => (a > b ? a : b)),
    min: v => (v ?? []).reduce((a, b) => (a < b ? a : b)),
    reverse: v => [...(v ?? [])].reverse(),
    to_number: v => +v,
  };
  // cada nó é uma função do dado atual; `lista` marca que o que vier depois se aplica a cada item
  const base = () => {
    const t = f[i];
    if (t === undefined) ruim();
    if (t[0] === '`') {
      i++;
      try {
        const v = JSON.parse(t.slice(1, -1));
        return () => v;
      } catch {
        return () => t.slice(1, -1);
      }
    }
    if (t[0] === "'") {
      i++;
      return () => t.slice(1, -1);
    }
    if (come('(')) {
      const x = cano();
      exige(')');
      return x;
    }
    if (come('@')) return d => d;
    if (come('{')) {
      const p = [];
      do {
        const k = f[i++].replace(/^"|"$/g, '');
        exige(':');
        p.push([k, cano()]);
      } while (come(','));
      exige('}');
      return d => (d == null ? null : Object.fromEntries(p.map(([k, x]) => [k, x(d)])));
    }
    if (t === '[' && !/^-?\d+$/.test(f[i + 1] ?? '')) {
      i++;
      const p = [];
      do p.push(cano());
      while (come(','));
      exige(']');
      return d => (d == null ? null : p.map(x => x(d)));
    }
    if (/^[\[]/.test(t)) return d => d;
    if (!/^["\w]/.test(t)) ruim();
    i++;
    if (come('(')) {
      const p = [];
      if (!come(')')) {
        do p.push(cano());
        while (come(','));
        exige(')');
      }
      const fn = FUNCOES[t] ?? ruim();
      return d => fn(...p.map(x => x(d)));
    }
    const n = t.replace(/^"|"$/g, '');
    return d => (d != null && Object.hasOwn(Object(d), n) ? d[n] : null);
  };
  const resto = x => {
    const cada = (pegar, g) => d => {
      const l = pegar(x(d));
      return Array.isArray(l) ? l.map(g).filter(v => v != null) : null;
    };
    if (come('.')) {
      const y = base();
      return resto(d => {
        const v = x(d);
        return v == null ? null : y(v);
      });
    }
    if (come('[*]')) {
      const g = resto(d => d);
      return cada(l => l, g);
    }
    if (come('[]')) {
      const g = resto(d => d);
      return cada(l => (Array.isArray(l) ? l.flat() : null), g);
    }
    if (come('[?')) {
      const q = cano();
      exige(']');
      const g = resto(d => d);
      return cada(
        l =>
          Array.isArray(l)
            ? l.filter(v => {
                const r = q(v);
                return r != null && r !== false && r !== '';
              })
            : null,
        g,
      );
    }
    if (f[i] === '[' && /^-?\d+$/.test(f[i + 1] ?? '')) {
      const n = +f[i + 1];
      i += 2;
      exige(']');
      return resto(d => x(d)?.at?.(n) ?? null);
    }
    return x;
  };
  const compara = () => {
    const a = resto(base());
    const op = f[i];
    if (!['==', '!=', '<', '>', '<=', '>='].includes(op)) return a;
    i++;
    const b = resto(base());
    return d => {
      const p = a(d);
      const q = b(d);
      return op === '=='
        ? JSON.stringify(p) === JSON.stringify(q)
        : op === '!='
          ? JSON.stringify(p) !== JSON.stringify(q)
          : op === '<'
            ? p < q
            : op === '>'
              ? p > q
              : op === '<='
                ? p <= q
                : p >= q;
    };
  };
  const e = () => {
    let a = compara();
    while (come('&&')) {
      const x = a;
      const y = compara();
      a = d => x(d) && y(d);
    }
    return a;
  };
  const ou = () => {
    let a = e();
    while (come('||')) {
      const x = a;
      const y = e();
      a = d => {
        const v = x(d);
        return v == null || v === false ? y(d) : v;
      };
    }
    return a;
  };
  const cano = () => {
    let a = ou();
    while (come('|')) {
      const x = a;
      const y = ou();
      a = d => y(x(d));
    }
    return a;
  };
  const r = cano();
  if (i < f.length) ruim();
  return r(dado);
}

/** --output text: valores separados por tab, como a AWS faz. */
function emTexto(v, nome) {
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) {
    return v.every(x => typeof x !== 'object' || x === null)
      ? nome
        ? v.map(x => `${nome.toUpperCase()}\t${x}`).join('\n')
        : v.map(x => emTexto(x)).join('\t')
      : v.map(x => emTexto(x, nome)).join('\n');
  }
  const simples = Object.keys(v)
    .filter(k => typeof v[k] !== 'object' || v[k] === null)
    .sort();
  const linha = simples.map(k => emTexto(v[k])).join('\t');
  return [
    ...(simples.length ? [(nome ? nome.toUpperCase() + '\t' : '') + linha] : []),
    ...Object.keys(v)
      .filter(k => !simples.includes(k))
      .sort()
      .map(k => emTexto(v[k], k)),
  ].join('\n');
}

export function mostrar(c, r, o) {
  const t = o.output ?? c.s.vars.AWS_DEFAULT_OUTPUT ?? 'json';
  if (o.query !== undefined) {
    r = consultar(r, o.query);
  } else if (!r || !Object.keys(r).length) {
    return '';
  }
  return t === 'text' ? emTexto(r) : JSON.stringify(r ?? null, null, 4);
}
