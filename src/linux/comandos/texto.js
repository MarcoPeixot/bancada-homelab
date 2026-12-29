// Comandos de texto: grep, sed, awk, sort e companhia.
import { diz } from '../../idioma.js';
import { trechos } from '../git.js';
import { caminho, dentro, existe, gravar, pai, pasta } from '../sistema/pastas.js';
import {
  cor,
  erro,
  lerArquivos,
  linhas,
  nomeDe,
  opcoes,
  podeLer,
  quantas,
  regex,
  semFim,
  sudo,
} from './apoio.js';

export const TEXTO = {
  cat: (a, c) => {
    const o = opcoes(a);
    return lerArquivos('cat', o.r, c, t =>
      o.f.includes('n')
        ? linhas(t)
            .map((l, i) => `${String(i + 1).padStart(6)}  ${l}`)
            .join('\n')
        : semFim(t),
    );
  },
  head: (a, c) => {
    const [n, r] = quantas(a);
    return lerArquivos('head', r, c, t => linhas(t).slice(0, n).join('\n'));
  },
  tail(a, c) {
    const segue = a.some(x => /^-[fF]$/.test(x));
    const [n, r] = quantas(a.filter(x => !/^-[fF]$/.test(x)));
    const x = lerArquivos('tail', r, c, t => linhas(t).slice(-n).join('\n'));
    return segue && typeof x === 'string'
      ? {
          saida: x,
          dica: diz(
            'O -f ficaria mostrando linhas novas até você apertar Ctrl+C. Aqui ele mostra o fim do arquivo e para.',
          ),
        }
      : x;
  },
  wc: (a, c) => {
    const o = opcoes(a);
    return lerArquivos('wc', o.r, c, t => {
      const v = { l: linhas(t).length, w: t.split(/\s+/).filter(Boolean).length, c: t.length };
      const k = [...'lwc'].filter(x => o.f.includes(x));
      return (k.length ? k : [...'lwc']).map(x => v[x]).join(' ') + (o.r[0] ? ' ' + o.r[0] : '');
    });
  },
  grep(a, c) {
    const o = opcoes(a, 'eABCm');
    const busca = o.v.e ?? o.r.shift();
    if (busca === undefined) {
      return erro(
        'Usage: grep [OPTION]... PATTERNS [FILE]...',
        diz('Exemplo: grep listen /etc/nginx/nginx.conf'),
        2,
      );
    }
    const re = regex(
      o.f.includes('w') ? `\\b${busca}\\b` : busca,
      o.f.includes('E') || c.nome === 'egrep',
      o.f.includes('i') ? 'gi' : 'g',
    );
    const depois = +(o.v.A ?? o.v.C ?? 0);
    const antes = +(o.v.B ?? o.v.C ?? 0);
    const alvos = !o.r.length
      ? /[rR]/.test(o.f)
        ? [c.s.cwd]
        : [null]
      : o.r.map(n => caminho(c.s, n));
    const saida = [];
    const erros = [];
    const lista = alvos.flatMap((p, i) =>
      p && pasta(c.s, p)
        ? /[rR]/.test(o.f)
          ? dentro(c.s, p).filter(q => !pasta(c.s, q))
          : (erros.push(`grep: ${o.r[i]}: Is a directory`), [])
        : [p],
    );
    let achou = false;
    for (const p of lista) {
      if (p && !existe(c.s, p)) {
        erros.push(`grep: ${o.r[alvos.indexOf(p)] ?? p}: No such file or directory`);
        continue;
      }
      if (p && !podeLer(c, p)) {
        erros.push(`grep: ${p}: Permission denied`);
        continue;
      }
      const l = linhas(p ? c.ler(p) : c.stdin);
      const bate = l.map(x => {
        re.lastIndex = 0;
        return re.test(x) !== o.f.includes('v');
      });
      const rotulo = lista.length > 1 && !o.f.includes('h') ? cor(c, '35', p) + ':' : '';
      if (bate.some(Boolean)) achou = true;
      if (o.f.includes('q')) continue;
      if (o.f.includes('l')) {
        if (bate.some(Boolean)) saida.push(p);
        continue;
      }
      if (o.f.includes('c')) {
        saida.push(rotulo + bate.filter(Boolean).length);
        continue;
      }
      l.forEach((x, i) => {
        if (!bate.slice(Math.max(0, i - depois), i + antes + 1).some(Boolean)) return;
        if (o.f.includes('o')) return saida.push(...(x.match(re) ?? []).map(y => rotulo + y));
        saida.push(
          rotulo +
            (o.f.includes('n') ? cor(c, '32', i + 1) + ':' : '') +
            (c.tty && !o.f.includes('v') ? x.replace(re, y => y && cor(c, '1;31', y)) : x),
        );
      });
    }
    return {
      saida: saida.join('\n'),
      cod: achou ? 0 : 1,
      ...(erros.length ? { erro: erros.join('\n'), cod: 2 } : {}),
    };
  },
  sort(a, c) {
    const o = opcoes(a, 'kt');
    const k = parseInt(o.v.k, 10);
    const chave = l =>
      k
        ? l
            .trim()
            .split(o.v.t ?? /\s+/)
            .slice(k - 1)
            .join(' ')
        : l;
    const n = x => {
      const m = x.trim().match(/^-?[\d.]+([KMGT]?)/);
      return m
        ? parseFloat(m[0]) * 1024 ** (o.f.includes('h') ? 'KMGT'.indexOf(m[1] || '_') + 1 : 0)
        : 0;
    };
    return lerArquivos('sort', o.r, c, t => {
      let l = linhas(t).sort((x, y) =>
        /[nh]/.test(o.f)
          ? n(chave(x)) - n(chave(y))
          : chave(x) < chave(y)
            ? -1
            : chave(x) > chave(y)
              ? 1
              : 0,
      );
      if (o.f.includes('u')) l = [...new Set(l)];
      return (o.f.includes('r') ? l.reverse() : l).join('\n');
    });
  },
  uniq: (a, c) => {
    const o = opcoes(a);
    return lerArquivos('uniq', o.r, c, t => {
      const g = [];
      for (const l of linhas(t)) {
        if (g.at(-1)?.[0] === l) {
          g.at(-1)[1]++;
        } else {
          g.push([l, 1]);
        }
      }
      return g
        .filter(x => !o.f.includes('d') || x[1] > 1)
        .map(([l, n]) => (o.f.includes('c') ? `${String(n).padStart(7)} ${l}` : l))
        .join('\n');
    });
  },
  cut(a, c) {
    const o = opcoes(a, 'dfc');
    const faixa = o.v.f ?? o.v.c;
    if (!faixa) {
      return erro(
        'cut: you must specify a list of bytes, characters, or fields',
        diz('Exemplo: cut -d: -f1 /etc/passwd'),
      );
    }
    const pega = i =>
      faixa.split(',').some(x => {
        const [b, f] = x.split('-');
        return x.includes('-') ? i >= +(b || 1) && i <= +(f || Infinity) : i === +x;
      });
    return lerArquivos('cut', o.r, c, t =>
      linhas(t)
        .map(l =>
          o.v.c
            ? [...l].filter((_, i) => pega(i + 1)).join('')
            : l.includes(o.v.d ?? '\t')
              ? l
                  .split(o.v.d ?? '\t')
                  .filter((_, i) => pega(i + 1))
                  .join(o.v.d ?? '\t')
              : l,
        )
        .join('\n'),
    );
  },
  tr(a, c) {
    const o = opcoes(a);
    const abre = t => [
      ...(t ?? '')
        .replace(
          /\[:(\w+):\]/g,
          (_, k) => ({ upper: 'A-Z', lower: 'a-z', digit: '0-9', space: ' \t\n' })[k] ?? '',
        )
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/(.)-(.)/g, (_, x, y) =>
          Array.from({ length: y.charCodeAt() - x.charCodeAt() + 1 }, (_, i) =>
            String.fromCharCode(x.charCodeAt() + i),
          ).join(''),
        ),
    ];
    const [x, y] = o.r.map(abre);
    if (!x) return erro('tr: missing operand', diz("Exemplo: echo oi | tr 'a-z' 'A-Z'"));
    const t = [...c.stdin];
    return semFim(
      o.f.includes('d')
        ? t.filter(k => !x.includes(k)).join('')
        : o.f.includes('s') && !y
          ? t.filter((k, i) => !(x.includes(k) && t[i - 1] === k)).join('')
          : t
              .map(k => {
                const i = x.indexOf(k);
                return i < 0 ? k : (y?.[Math.min(i, y.length - 1)] ?? k);
              })
              .join(''),
    );
  },
  sed(a, c) {
    const o = opcoes(
      a.map(x => (x === '-i.bak' ? '-i' : x)),
      'e',
    );
    const programa = o.v.e ?? o.r.shift();
    if (!programa) {
      return erro(
        'Usage: sed [OPTION]... {script} [input-file]...',
        diz("Exemplo: sed 's/antigo/novo/' arquivo.txt"),
      );
    }
    const cmds = [];
    let i = 0;
    const lerRe = () => {
      const d = programa[i++];
      let t = '';
      while (i < programa.length && programa[i] !== d) {
        if (programa[i] === '\\') {
          if (programa[i + 1] === d) {
            t += d;
            i += 2;
            continue;
          }
          t += programa[i++];
        }
        t += programa[i++];
      }
      i++;
      return t;
    };
    const endereco = x0 => {
      if (programa[i] === '/') {
        const re = regex(lerRe(), o.f.includes('E') || o.f.includes('r'));
        return l => re.test(l.t);
      }
      const m = programa.slice(i).match(/^(\d+|\$)/);
      if (!m) return null;
      i += m[0].length;
      return Object.assign(l => (m[0] === '$' ? l.fim : l.n >= +m[0] && (x0 || l.n === +m[0])), {
        num: true,
      });
    };
    while (i < programa.length) {
      if (/[\s;]/.test(programa[i])) {
        i++;
        continue;
      }
      const x = { de: endereco() };
      if (x.de && programa[i] === ',') {
        i++;
        x.ate = endereco(true);
      }
      if (programa[i] === '!') {
        x.nao = true;
        i++;
      }
      x.op = programa[i++];
      if (x.op === 's') {
        const d = programa[i];
        const re = lerRe();
        i--;
        if (programa[i] !== d) {
          return erro(
            `sed: -e expression #1, char ${programa.length}: unterminated \`s' command`,
            diz('O s precisa de três separadores: s/antigo/novo/'),
          );
        }
        x.por = lerRe();
        if (programa[i - 1] !== d) {
          return erro(
            `sed: -e expression #1, char ${programa.length}: unterminated \`s' command`,
            diz('O s precisa de três separadores: s/antigo/novo/'),
          );
        }
        const m = programa.slice(i).match(/^[gIip\d]*/)[0];
        i += m.length;
        x.re = regex(
          re,
          /[Er]/.test(o.f),
          (m.includes('g') ? 'g' : '') + (/i/i.test(m) ? 'i' : ''),
        );
        x.p = m.includes('p');
        x.por = x.por
          .replace(/\$/g, '$$$$')
          .replace(/(\\)?&/g, (y, b) => (b ? '&' : '$&'))
          .replace(/\\(\d)/g, '$$$1')
          .replace(/\\n/g, '\n');
      } else if ('aic'.includes(x.op)) {
        x.texto = programa.slice(i).replace(/^\\?\s*/, '');
        i = programa.length;
      } else if (!'dpq'.includes(x.op)) {
        return erro(
          x.op
            ? `sed: -e expression #1, char ${i}: unknown command: \`${x.op}'`
            : `sed: -e expression #1, char ${programa.length}: missing command`,
          diz("Exemplo: sed 's/antigo/novo/' arquivo.txt"),
        );
      }
      cmds.push(x);
    }
    const passar = t => {
      const l = linhas(t);
      const saida = [];
      for (const x of cmds) x.on = false;
      for (let n = 0; n < l.length; n++) {
        const y = { t: l[n], n: n + 1, fim: n === l.length - 1 };
        const depois = [];
        let vive = true;
        let para = false;
        for (const x of cmds) {
          let vale = !x.de || x.de(y);
          if (x.ate) {
            if (x.on) {
              vale = true;
              if (x.ate(y)) x.on = false;
            } else if (vale) {
              x.on = !(x.ate.num && x.ate(y));
            }
          }
          if (vale === !!x.nao) continue;
          if (x.op === 's') {
            const antes = y.t;
            y.t = y.t.replace(x.re, x.por);
            if (x.p && y.t !== antes) saida.push(y.t);
          } else if (x.op === 'd') {
            vive = false;
            break;
          } else if (x.op === 'p') {
            saida.push(y.t);
          } else if (x.op === 'q') {
            para = true;
            break;
          } else if (x.op === 'i') {
            saida.push(x.texto);
          } else if (x.op === 'a') {
            depois.push(x.texto);
          } else {
            y.t = x.texto;
          }
        }
        if (vive && !o.f.includes('n')) saida.push(y.t);
        saida.push(...depois);
        if (para) break;
      }
      return saida.join('\n');
    };
    if (!o.f.includes('i')) return lerArquivos('sed', o.r, c, passar);
    for (const n of o.r) {
      const r = lerArquivos('sed', [n], c, passar);
      if (typeof r !== 'string') return r;
      const e = gravar(c.s, caminho(c.s, n), r + '\n', c.root);
      if (e) {
        return erro(
          `sed: couldn't open temporary file ${pai(caminho(c.s, n))}/sedXYZ: ${e}`,
          sudo(e),
          4,
        );
      }
    }
    return '';
  },
  awk(a, c) {
    const o = opcoes(a, 'Fv');
    const programa = o.r.shift();
    const sep = o.v.F;
    const V = {};
    if (!programa) {
      return erro("Usage: awk [-F fs] 'prog' [file ...]", diz("Exemplo: df -h | awk '{print $5}'"));
    }
    if (o.v.v) {
      const [k, v] = o.v.v.split('=');
      V[k] = v;
    }
    const regras = [...programa.matchAll(/([^{};]*)\{([^{}]*)\}|([^{};\s][^{};]*)/g)].map(m => ({
      quando: (m[1] ?? m[3] ?? '').trim(),
      faz: m[2] ?? 'print',
    }));
    const saida = [];
    const avaliar = (txt, r) => {
      // comparação > soma > produto; o que sobra lado a lado é juntado
      const t =
        txt.match(
          /"(?:\\.|[^"])*"|\/(?:\\.|[^/])+\/|\$?\w+(?:\.\d+)?|[<>=!]=|&&|\|\||[-+*/%<>~()]/g,
        ) ?? [];
      let i = 0;
      const n = x => parseFloat(x) || 0;
      const op = (nivel, ops) => () => {
        let x = nivel();
        while (ops.includes(t[i])) {
          const k = t[i++];
          const y = nivel();
          const num = !isNaN(x) && !isNaN(y);
          x =
            k === '+'
              ? n(x) + n(y)
              : k === '-'
                ? n(x) - n(y)
                : k === '*'
                  ? n(x) * n(y)
                  : k === '/'
                    ? n(x) / n(y)
                    : k === '%'
                      ? n(x) % n(y)
                      : k === '~'
                        ? new RegExp(y).test(x)
                        : k === '&&'
                          ? x && x !== '0' && y
                          : k === '||'
                            ? x || y
                            : (([p, q]) =>
                                ({
                                  '<': p < q,
                                  '>': p > q,
                                  '<=': p <= q,
                                  '>=': p >= q,
                                  '==': p === q,
                                  '!=': p !== q,
                                })[k])(num ? [+x, +y] : [String(x), String(y)]);
        }
        return x;
      };
      const atomo = () => {
        const x = t[i++];
        if (x === undefined) return '';
        if (x === '(') {
          const v = tudo();
          i++;
          return v;
        }
        if (x[0] === '"') return x.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t');
        if (x[0] === '/') {
          const re = new RegExp(x.slice(1, -1));
          return t[i - 2] === '~' ? x.slice(1, -1) : re.test(r.t);
        }
        if (x === '$NF') return r.c.at(-1) ?? '';
        if (x[0] === '$') return x === '$0' ? r.t : (r.c[x.slice(1) - 1] ?? '');
        if (x === 'NR') return r.n;
        if (x === 'NF') return r.c.length;
        return /^\d/.test(x) ? +x : (V[x] ?? '');
      };
      const soma = op(op(atomo, ['*', '/', '%']), ['+', '-']);
      const junta = () => {
        let x = soma();
        while (i < t.length && !/^([<>=!]=|&&|\|\||[<>~)])$/.test(t[i])) x = `${x}${soma()}`;
        return x;
      };
      const tudo = op(op(junta, ['<', '>', '<=', '>=', '==', '!=', '~']), ['&&', '||']);
      return tudo();
    };
    const agir = (txt, r) => {
      for (const st of txt
        .split(/;|\n/)
        .map(x => x.trim())
        .filter(Boolean)) {
        const m = st.match(/^(\w+)\s*(\+\+|[-+]?=(?!=))\s*(.*)$/s);
        if (m) {
          V[m[1]] =
            m[2] === '++'
              ? (+V[m[1]] || 0) + 1
              : m[2] === '='
                ? avaliar(m[3], r)
                : (+V[m[1]] || 0) + (m[2] === '-=' ? -1 : 1) * (parseFloat(avaliar(m[3], r)) || 0);
        } else if (/^print\b/.test(st)) {
          const x = st.slice(5).trim();
          saida.push(
            x
              ? (x.match(/(?:"(?:\\.|[^"])*"|[^,"])+/g) ?? [])
                  .map(y => {
                    const v = avaliar(y, r);
                    return typeof v === 'number' ? +v.toFixed(6) : v;
                  })
                  .join(' ')
              : r.t,
          );
        }
      }
    };
    return lerArquivos('awk', o.r, c, t => {
      const l = linhas(t);
      const linha = (x, n) => ({
        t: x,
        n,
        c: sep
          ? x.split(sep.length > 1 ? new RegExp(sep) : sep)
          : x.trim().split(/\s+/).filter(Boolean),
      });
      for (const r of regras) if (r.quando === 'BEGIN') agir(r.faz, linha('', 0));
      l.forEach((x, i) => {
        const y = linha(x, i + 1);
        for (const r of regras) {
          if (r.quando === 'BEGIN' || r.quando === 'END') continue;
          const v = r.quando ? avaliar(r.quando, y) : true;
          if (v && v !== '0') agir(r.faz, y);
        }
      });
      for (const r of regras) if (r.quando === 'END') agir(r.faz, linha(l.at(-1) ?? '', l.length));
      return saida.join('\n');
    });
  },
  xargs(a, c) {
    let um = 0;
    let troca = null;
    while (/^-/.test(a[0] ?? '')) {
      const x = a.shift();
      if (x === '-n') {
        um = +a.shift();
      } else if (/^-n\d/.test(x)) {
        um = +x.slice(2);
      } else if (x === '-I') {
        troca = a.shift();
      } else if (/^-I./.test(x)) {
        troca = x.slice(2);
      }
    }
    const itens = troca ? linhas(c.stdin) : c.stdin.split(/\s+/).filter(Boolean);
    const cmd = a.length ? a : ['echo'];
    let cod = 0;
    if (troca) {
      for (const x of itens) {
        cod =
          c.sh.invocar(
            cmd.map(y => y.replaceAll(troca, x)),
            { ...c, stdin: '' },
          ) || cod;
      }
    } else {
      for (let i = 0; i < Math.max(1, itens.length); i += um || Infinity) {
        cod =
          c.sh.invocar([...cmd, ...itens.slice(i, um ? i + um : undefined)], { ...c, stdin: '' }) ||
          cod;
      }
    }
    return { cod };
  },
  echo(a, c) {
    let nl = true;
    let e = false;
    while (/^-[ne]+$/.test(a[0] ?? '')) {
      if (a[0].includes('n')) nl = false;
      if (a[0].includes('e')) e = true;
      a = a.slice(1);
    }
    const t = a.join(' ');
    const x = e
      ? t
          .replace(/\\n/g, '\n')
          .replace(/\\t/g, '\t')
          .replace(/\\(e|033)/g, '\x1b')
      : t;
    return [{ t: x, ...(nl ? {} : { nl: false }) }];
  },
  printf(a) {
    const [f = '', ...v] = a;
    let i = 0;
    let t = '';
    do
      t += f
        .replace(/%(-?)(0?)(\d*)(?:\.(\d+))?([sdf%])/g, (_, esq, z, n, d, k) => {
          if (k === '%') return '%';
          const x =
            k === 's'
              ? (v[i++] ?? '')
              : k === 'd'
                ? String(Math.trunc(+(v[i++] ?? 0)))
                : (+(v[i++] ?? 0)).toFixed(d ?? 6);
          return esq ? x.padEnd(+n) : x.padStart(+n, z ? '0' : ' ');
        })
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t');
    while (i && i < v.length);
    return [{ t: semFim(t), ...(t.endsWith('\n') ? {} : { nl: false }) }];
  },
  seq(a) {
    const [i, p, f] =
      a.length === 1 ? [1, 1, +a[0]] : a.length === 2 ? [+a[0], 1, +a[1]] : a.map(Number);
    const r = [];
    for (let x = i; p > 0 ? x <= f : p < 0 && x >= f; x += p) {
      r.push(x);
      if (r.length > 1000) break;
    }
    return r.join('\n');
  },
  basename: a => {
    const n = nomeDe((a[0] ?? '').replace(/\/$/, ''));
    return a[1] && n.endsWith(a[1]) ? n.slice(0, -a[1].length) : n;
  },
  dirname: a => (a[0]?.includes('/') ? pai(a[0]) : '.'),
  sha256sum: (a, c) =>
    lerArquivos('sha256sum', a, c, (t, p = [t]) =>
      p
        .map((x, i) => {
          let h = 0x811c9dc5;
          let r = '';
          for (let k = 0; r.length < 64; k++) {
            for (const y of x + k) h = Math.imul(h ^ y.charCodeAt(0), 16777619) >>> 0;
            r += h.toString(16).padStart(8, '0');
          }
          return `${r}  ${a[i] ?? '-'}`;
        })
        .join('\n'),
    ),
  diff(a, c) {
    const o = opcoes(a, 'U');
    const [x, y] = o.r;
    if (!y) return erro('diff: missing operand', diz('Exemplo: diff antigo.txt novo.txt'), 2);
    return lerArquivos('diff', [x, y], c, (_, [p, q]) => {
      if (/[uU]/.test(o.f)) {
        const t = trechos(p, q);
        return {
          saida: t.length
            ? [`--- ${x}`, `+++ ${y}`, ...t.flat()]
                .map(z =>
                  z[0] === '-'
                    ? cor(c, '31', z)
                    : z[0] === '+'
                      ? cor(c, '32', z)
                      : z[0] === '@'
                        ? cor(c, '36', z)
                        : z,
                )
                .join('\n')
            : '',
          cod: +(t.length > 0),
        };
      }
      const l = linhas(p);
      const r = linhas(q);
      const saida = [
        ...l.filter(z => !r.includes(z)).map(z => cor(c, '31', '< ' + z)),
        ...r.filter(z => !l.includes(z)).map(z => cor(c, '32', '> ' + z)),
      ];
      return { saida: saida.join('\n'), cod: +(saida.length > 0) };
    });
  },
};

Object.assign(TEXTO, {
  egrep: TEXTO.grep,
  less: TEXTO.cat,
  more: TEXTO.cat,
});
