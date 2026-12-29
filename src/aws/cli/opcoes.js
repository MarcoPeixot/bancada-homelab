// Opções do comando aws: globais, atalhos, JSON e file://.
import { diz } from '../../idioma.js';
import { parametros } from '../operacoes.js';
import { falha, kebab, til } from './emulador.js';

export const AJUDA =
  'usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\nTo see help text, you can run:\n\n  aws help\n  aws <command> help\n  aws <command> <subcommand> help\n';

export const uso = (t, dica) => falha('Uso', `${AJUDA}\naws: [ERROR]: ${t}`, dica, 252);

const GLOBAIS = {
  region: 1,
  'endpoint-url': 1,
  profile: 1,
  output: 1,
  query: 1,
  'ca-bundle': 1,
  'cli-binary-format': 1,
  color: 1,
  'cli-read-timeout': 1,
  'cli-connect-timeout': 1,
  'no-cli-pager': 0,
  'no-verify-ssl': 0,
  debug: 0,
  'no-paginate': 0,
  'no-sign-request': 0,
};

/** Separa as opções globais do resto. */
export function globais(a) {
  const o = {};
  const r = [];
  for (let i = 0; i < a.length; i++) {
    const [, n, v] = a[i].match(/^--([\w-]+)(?:=(.*))?$/s) ?? [];
    if (n && Object.hasOwn(GLOBAIS, n)) {
      if (GLOBAIS[n] && v === undefined && a[i + 1] === undefined) {
        throw uso(`argument --${n}: expected one argument`);
      }
      o[n] = GLOBAIS[n] ? (v ?? a[++i]) : true;
    } else {
      r.push(a[i]);
    }
  }
  if (o.output && !['json', 'text'].includes(o.output)) {
    throw uso(
      `argument --output: Found invalid choice '${o.output}'`,
      diz('O simulador mostra json e text.'),
    );
  }
  return { o, r };
}

const arquivoDe = (c, nome, v, prefixo) => {
  const p = til(c, v);
  const t = c.ler(p);
  if (t == null) {
    throw falha(
      'Arquivo',
      `Error parsing parameter '--${nome}': Unable to load paramfile ${prefixo}${v}: [Errno 2] No such file or directory: '${v}'`,
      diz`Confira o nome com ls. O caminho depois de ${prefixo} começa na pasta em que você está.`,
      252,
    );
  }
  return t;
};

/** A forma curta da AWS: A=1,B={C=2},D=[x,y] */
function curta(t, nome) {
  let i = 0;
  const ruim = () => {
    throw falha(
      'Curta',
      `Error parsing parameter '--${nome}': Expected: '=', received: '${t[i] ?? 'EOF'}' for input:\n${t}\n${' '.repeat(i)}^`,
      diz(
        'A forma curta é Nome=valor,Outro=valor, sem espaços. Também vale JSON entre aspas simples.',
      ),
      252,
    );
  };
  const valor = () => {
    if (t[i] === '{') {
      i++;
      const r = pares('}');
      i++;
      return r;
    }
    if (t[i] === '[') {
      i++;
      const r = [];
      while (i < t.length && t[i] !== ']') {
        r.push(valor());
        if (t[i] === ',') i++;
      }
      i++;
      return r;
    }
    if (t[i] === "'" || t[i] === '"') {
      const q = t[i];
      const f = t.indexOf(q, i + 1);
      if (f < 0) ruim();
      const r = t.slice(i + 1, f);
      i = f + 1;
      return r;
    }
    const m = t.slice(i).match(/^[^,}\]]*/)[0];
    i += m.length;
    return m;
  };
  const pares = fim => {
    const r = {};
    while (i < t.length && t[i] !== fim) {
      const k = t.slice(i).match(/^[\w.:#-]+(?==)/)?.[0];
      if (!k) ruim();
      i += k.length + 1;
      let v = valor();
      while (t[i] === ',' && !/^,[\w.:#-]+=/.test(t.slice(i)) && t[i + 1] !== undefined) {
        i++;
        v = [].concat(v, valor());
      }
      r[k] = v;
      if (t[i] === ',') {
        i++;
      } else if (t[i] !== fim && i < t.length) {
        ruim();
      }
    }
    return r;
  };
  return pares();
}

function converter(c, nome, tipo, vs) {
  const ler = v => (/^file:\/\//.test(v) ? arquivoDe(c, nome, v.slice(7), 'file://') : v);
  const cru = ler(vs[0]).trim();
  const json = t => {
    try {
      return JSON.parse(t);
    } catch {
      throw falha(
        'JSON',
        `Error parsing parameter '--${nome}': Invalid JSON: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)\nJSON received: ${t}`,
        diz(
          'No JSON, nomes e textos vão entre aspas duplas. Coloque tudo entre aspas simples por fora: \'{"id": {"S": "1"}}\'',
        ),
        252,
      );
    }
  };
  if (tipo === '#') {
    if (!/^-?\d+$/.test(cru)) {
      throw uso(`argument --${nome}: invalid literal for int() with base 10: '${cru}'`);
    }
    return +cru;
  }
  if (tipo === '*') {
    return cru[0] === '['
      ? json(cru)
      : cru[0] === '{'
        ? vs.map(v => json(ler(v)))
        : /^[\w.]+=/.test(cru)
          ? vs.map(v => curta(v, nome))
          : vs.flatMap(v => v.split(','));
  }
  if (tipo === '{}') return /^[{[]/.test(cru) ? json(cru) : curta(vs.join(' '), nome);
  return ler(vs[0]);
}

/** Lê as opções de uma operação. Devolve { p: parâmetros, soltos: o que não era opção }. */
export function lerOpcoes(c, srv, op, a, o) {
  const spec = parametros(srv, op);
  const porNome = Object.fromEntries(Object.keys(spec).map(k => [kebab(k), k]));
  const p = {};
  const soltos = [];
  const sobra = [];
  for (let i = 0; i < a.length; i++) {
    const [, n, colado] = a[i].match(/^--([\w-]+)(?:=(.*))?$/s) ?? [];
    if (!n) {
      soltos.push(a[i]);
      continue;
    }
    const k = porNome[n] ?? porNome[n.replace(/^no-/, '')];
    if (!k) {
      sobra.push(a[i]);
      while (a[i + 1] && !a[i + 1].startsWith('--')) sobra.push(a[++i]);
      continue;
    }
    if (spec[k].tipo === '?') {
      p[k] = !n.startsWith('no-') || porNome[n] !== undefined;
      continue;
    }
    const vs = colado !== undefined ? [colado] : [];
    if (!vs.length) {
      while (
        a[i + 1] !== undefined &&
        !/^--\w/.test(a[i + 1]) &&
        (spec[k].tipo === '*' || !vs.length)
      ) {
        vs.push(a[++i]);
      }
    }
    if (!vs.length) {
      throw uso(`argument --${n}: expected ${spec[k].tipo === '*' ? 'at least ' : ''}one argument`);
    }
    if (k === 'ZipFile') {
      if (!/^fileb:\/\//.test(vs[0])) {
        throw falha(
          'Zip',
          `--zip-file must be a zip file with the fileb:// prefix.\nExample usage:  --zip-file fileb://path/to/file.zip`,
          diz('É fileb, com b de binário, porque o .zip não é texto.'),
          252,
        );
      }
      p[k] = arquivoDe(c, n, vs[0].slice(8), 'fileb://');
    } else if (k === 'Body') {
      p[k] = arquivoDe(c, n, vs[0], '');
    } else if (k === 'Payload') {
      if (/^fileb:\/\//.test(vs[0])) {
        p[k] = arquivoDe(c, n, vs[0].slice(8), 'fileb://');
      } else {
        const t = converter(c, n, '', vs);
        if (o['cli-binary-format'] !== 'raw-in-base64-out') {
          let b = null;
          try {
            b = new TextDecoder().decode(Uint8Array.from(atob(t), x => x.charCodeAt(0)));
          } catch {
            throw falha(
              'Base64',
              `Invalid base64: "${t}"`,
              diz(
                'O comando espera o --payload em base64. Para escrever o JSON direto, acrescente: --cli-binary-format raw-in-base64-out',
              ),
              255,
            );
          }
          p[k] = b;
        } else {
          p[k] = t;
        }
      }
    } else {
      p[k] = converter(c, n, spec[k].tipo, vs);
    }
  }
  const falta = Object.keys(spec)
    .filter(k => spec[k].obrigatorio && p[k] === undefined)
    .map(k => '--' + kebab(k));
  if (falta.length) throw uso(`the following arguments are required: ${falta.join(', ')}`);
  if (sobra.length) {
    throw falha(
      'Uso',
      `${AJUDA}\naws: [ERROR]: Unknown options: ${sobra.join(', ')}`,
      diz`Este comando aceita, no simulador: ${
        Object.keys(porNome)
          .map(k => '--' + k)
          .join(' ') || diz('nenhuma opção')
      }.`,
      252,
    );
  }
  return { p, soltos };
}
