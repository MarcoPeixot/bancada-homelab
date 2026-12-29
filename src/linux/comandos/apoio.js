// Apoio dos comandos do terminal. Cada comando recebe (argumentos, contexto) e devolve o que
// imprime: texto, lista de itens ou { saida, erro, dica, cod }.
import { diz } from '../../idioma.js';
import { caminho, dono, existe, modo, pasta } from '../sistema/pastas.js';

export const erro = (texto, dica, cod = 1) => ({ erro: texto, dica, saida: [], cod });
export const tabela = t => [{ t, c: 'tabela' }];
export const semFim = t => t.replace(/\n$/, '');
export const linhas = t => (t ? semFim(t).split('\n') : []);
export const cor = (c, n, t) => (c.tty ? `\x1b[${n}m${t}\x1b[0m` : t);

export const DICA_SUDO = diz(
  'Esse lugar pertence ao sistema. Coloque sudo na frente do comando para agir como administrador.',
);

export const sudo = e =>
  e === 'Permission denied'
    ? DICA_SUDO
    : e === 'No space left on device'
      ? diz('O disco encheu. Veja quanto sobra com df -h e ache o que ocupa espaço com du.')
      : undefined;

/** Separa opções curtas (f, com valor em v), longas (l) e o resto (r). */
export function opcoes(a, comValor = '') {
  const o = { f: '', v: {}, l: {}, r: [] };
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '--') {
      o.r.push(...a.slice(i + 1));
      break;
    }
    if (/^--\w/.test(x)) {
      const [n, v] = x.slice(2).split(/=(.*)/s);
      o.l[n] = v ?? true;
    } else if (/^-[A-Za-z]/.test(x)) {
      for (let j = 1; j < x.length; j++) {
        o.f += x[j];
        if (comValor.includes(x[j])) {
          o.v[x[j]] = x.slice(j + 1) || a[++i] || '';
          break;
        }
      }
    } else {
      o.r.push(x);
    }
  }
  return o;
}

export const humano = b => {
  let i = 0;
  while (b >= 1024 && i < 4) {
    b /= 1024;
    i++;
  }
  return (i && b < 10 ? b.toFixed(1) : Math.ceil(b)) + ['', 'K', 'M', 'G', 'T'][i];
};

export const peso = (s, p) =>
  s.pesos[p] ? s.pesos[p] * 1073741824 : pasta(s, p) ? 4096 : (s.arquivos[p]?.length ?? 0);

export const nomeDe = p => p.split('/').at(-1) || '/';

export const podeLer = (c, p) =>
  c.root || (+modo(c.s, p).at(dono(c.s, p) === c.s.usuario ? -3 : -1) & 4) > 0;

export function lerArquivos(nome, nomes, c, f) {
  if (!nomes.length || (nomes.length === 1 && nomes[0] === '-')) return f(c.stdin);
  const partes = [];
  for (const n of nomes) {
    const p = caminho(c.s, n);
    if (!existe(c.s, p)) {
      return erro(
        `${nome}: ${n}: No such file or directory`,
        diz('Confira o nome com ls. Maiúsculas e minúsculas contam.'),
      );
    }
    if (pasta(c.s, p)) {
      return erro(
        `${nome}: ${n}: Is a directory`,
        diz('Isso é uma pasta. Para ver o que tem dentro, use ls.'),
      );
    }
    if (!podeLer(c, p)) return erro(`${nome}: ${n}: Permission denied`, DICA_SUDO);
    partes.push(c.ler(p));
  }
  return f(partes.join(''), partes);
}

export const quantas = a => {
  const i = a.findIndex(x => /^-n?\d*$/.test(x) && x !== '-');
  if (i < 0) return [10, a];
  const colado = a[i].match(/\d+/);
  return [+(colado?.[0] ?? a[i + 1]) || 10, a.filter((_, j) => j !== i && (colado || j !== i + 1))];
};

/** Expressão regular do grep e do sed. No modo básico, + ? | ( ) { } só valem com barra antes. */
export function regex(p, estendido, marcas = '') {
  if (!estendido) p = p.replace(/\\?[+?|(){}]/g, x => (x.length === 2 ? x[1] : '\\' + x));
  p = p.replace(
    /\[\[:(\w+):\]\]/g,
    (_, k) =>
      ({
        digit: '\\d',
        space: '\\s',
        alpha: '[A-Za-z]',
        alnum: '[A-Za-z0-9]',
        upper: '[A-Z]',
        lower: '[a-z]',
      })[k] ?? '.',
  );
  try {
    return new RegExp(p, marcas);
  } catch {
    return new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), marcas);
  }
}
