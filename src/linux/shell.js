// Interpretador de shell (um pedaço útil do bash): lê o texto, monta a árvore e executa.
// Não conhece comando nenhum: quem resolve nomes é a função `chamar` recebida em `interprete`.
import { diz } from '../idioma.js';
import { shell } from './sistema/distros.js';
import { caminho, casa, existe, gravar, pasta } from './sistema/pastas.js';

const RESERVADAS = ['then', 'else', 'elif', 'fi', 'do', 'done', '}', 'esac'];
export class ErroShell extends Error {}

// falta fechar aspas, if, for...: o terminal pede mais uma linha
export class Incompleto extends Error {}

// ---- leitura em fichas: { op } ou { p: partes }, com partes { t: 'lit' | 'var' | 'cmd' | 'arit', v, q }
function fecha(src, i, abre, fim) {
  for (let n = 1; i < src.length; i++) {
    if (src[i] === '\\') {
      i++;
    } else if (src[i] === "'") {
      i = src.indexOf("'", i + 1);
      if (i < 0) break;
    } else if (src[i] === abre) {
      n++;
    } else if (src[i] === fim && --n === 0) {
      return i;
    }
  }
  throw new Incompleto();
}

function cifrao(src, i, q) {
  // src[i] é $; devolve [parte, próximo índice]
  const resto = src.slice(i + 1);
  if (resto.startsWith('((')) {
    const f = fecha(src, i + 3, '(', ')');
    if (src[f + 1] === ')') return [{ t: 'arit', v: src.slice(i + 3, f), q }, f + 2];
  }
  if (resto[0] === '(') {
    const f = fecha(src, i + 2, '(', ')');
    return [{ t: 'cmd', v: src.slice(i + 2, f), q }, f + 1];
  }
  if (resto[0] === '{') {
    const f = fecha(src, i + 2, '{', '}');
    return [{ t: 'var', v: src.slice(i + 2, f), q }, f + 1];
  }
  const m = resto.match(/^([A-Za-z_]\w*|[0-9?#@*$!])/);
  return m ? [{ t: 'var', v: m[0], q }, i + 1 + m[0].length] : [{ t: 'lit', v: '$', q }, i + 1];
}

export function ler(src) {
  const fichas = [];
  const documentos = [];
  let i = 0;
  while (i < src.length) {
    if (src[i] === '\\' && src[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (/[ \t\r]/.test(src[i])) {
      i++;
      continue;
    }
    if (src[i] === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (src[i] === '\n') {
      fichas.push({ op: '\n' });
      i++;
      for (const d of documentos.splice(0)) {
        // <<FIM: o texto vem nas linhas seguintes
        const linhas = [];
        for (;;) {
          if (i >= src.length) throw new Incompleto();
          const f = src.indexOf('\n', i) < 0 ? src.length : src.indexOf('\n', i);
          const l = src.slice(i, f);
          i = f + 1;
          if (l.trim() === d.fim) break;
          linhas.push(l);
        }
        const texto = linhas.map(l => l + '\n').join('');
        d.partes.push(...(d.puro ? [{ t: 'lit', v: texto, q: true }] : aspas(texto)));
      }
      continue;
    }
    const op = src
      .slice(i)
      .match(/^(2>&1|1?>&2|2>>|2>|1>>|1>|&>|&&|\|\||;;|>>|<<<|<<-?|[|;&()<>])/)?.[0];
    if (op) {
      i += op.length;
      if (/^<<-?$/.test(op)) {
        const m = src.slice(i).match(/^\s*(['"]?)(\w+)\1/);
        if (!m) throw new ErroShell("syntax error near unexpected token `newline'");
        i += m[0].length;
        const partes = [];
        documentos.push({ fim: m[2], puro: !!m[1], partes });
        fichas.push({ op: '<<<' }, { p: partes, doc: true });
      } else {
        fichas.push({ op: op.replace(/^1(?=>)/, '') });
      }
      continue;
    }
    const p = [];
    let lit = null;
    const junta = v => {
      if (lit) {
        lit.v += v;
      } else {
        p.push((lit = { t: 'lit', v, q: false }));
      }
    };
    while (i < src.length && !/[\s|;&()<>]/.test(src[i])) {
      const c = src[i];
      if (c === '\\') {
        if (src[i + 1] === '\n') {
          i += 2;
          continue;
        }
        p.push({ t: 'lit', v: src[i + 1] ?? '', q: true });
        lit = null;
        i += 2;
      } else if (c === "'") {
        const f = src.indexOf("'", i + 1);
        if (f < 0) throw new Incompleto();
        p.push({ t: 'lit', v: src.slice(i + 1, f), q: true });
        lit = null;
        i = f + 1;
      } else if (c === '"') {
        let f = i + 1;
        while (f < src.length && src[f] !== '"') {
          if (src[f] === '\\') {
            f++;
          } else if (src[f] === '$' && src[f + 1] === '(') {
            f = fecha(src, f + 2, '(', ')');
          }
          f++;
        }
        if (f >= src.length) throw new Incompleto();
        p.push({ t: 'lit', v: '', q: true }, ...aspas(src.slice(i + 1, f)));
        lit = null;
        i = f + 1;
      } else if (c === '$') {
        const [x, j] = cifrao(src, i, false);
        p.push(x);
        lit = null;
        i = j;
      } else if (c === '`') {
        const f = src.indexOf('`', i + 1);
        if (f < 0) throw new Incompleto();
        p.push({ t: 'cmd', v: src.slice(i + 1, f), q: false });
        lit = null;
        i = f + 1;
      } else {
        junta(c);
        i++;
      }
    }
    fichas.push({ p });
  }
  if (documentos.length) throw new Incompleto();
  return fichas;
}

function aspas(t) {
  // dentro de aspas duplas: $ funciona, \ escapa só alguns
  const p = [];
  let i = 0;
  let v = '';
  const solta = () => {
    if (v) p.push({ t: 'lit', v, q: true });
    v = '';
  };
  while (i < t.length) {
    if (t[i] === '\\' && /["\\$`\n]/.test(t[i + 1] ?? '')) {
      if (t[i + 1] !== '\n') v += t[i + 1];
      i += 2;
    } else if (t[i] === '$') {
      solta();
      const [x, j] = cifrao(t, i, true);
      p.push(x);
      i = j;
    } else if (t[i] === '`') {
      solta();
      const f = t.indexOf('`', i + 1);
      if (f < 0) throw new Incompleto();
      p.push({ t: 'cmd', v: t.slice(i + 1, f), q: true });
      i = f + 1;
    } else {
      v += t[i++];
    }
  }
  solta();
  return p;
}

// ---- árvore
export function analisar(src) {
  const f = ler(src);
  let i = 0;
  const nome = (x = f[i]) =>
    x?.p?.length === 1 && x.p[0].t === 'lit' && !x.p[0].q ? x.p[0].v : null;
  const erro = () => {
    if (i >= f.length) throw new Incompleto();
    throw new ErroShell(
      `syntax error near unexpected token \`${f[i].op === '\n' ? 'newline' : (f[i].op ?? nome() ?? '?')}'`,
    );
  };
  const pular = () => {
    while (f[i]?.op === '\n' || f[i]?.op === ';') i++;
  };
  const exigir = p => {
    pular();
    if (nome() !== p) erro();
    i++;
  };
  function lista(...fins) {
    const itens = [];
    let se = null;
    for (;;) {
      if (se) {
        while (f[i]?.op === '\n') i++;
      } else {
        pular();
      }
      if (i >= f.length) {
        if (se || fins.length) throw new Incompleto();
        break;
      }
      if (fins.includes(nome()) || (fins.includes(')') && f[i].op === ')')) {
        if (se) erro();
        break;
      }
      itens.push({ se, n: cano() });
      se = null;
      const op = f[i]?.op;
      if (op === '&&' || op === '||') {
        se = op;
        i++;
      } else if (op === ';' || op === '\n' || op === '&') {
        i++;
      } else if (i < f.length && !(op === ')' && fins.includes(')'))) {
        erro();
      }
    }
    return { k: 'lista', itens };
  }
  function cano() {
    let nao = false;
    while (nome() === '!') {
      nao = !nao;
      i++;
    }
    const cmds = [comando()];
    while (f[i]?.op === '|') {
      i++;
      while (f[i]?.op === '\n') i++;
      cmds.push(comando());
    }
    return { k: 'cano', cmds, nao };
  }
  function redirecionar(red) {
    while (f[i]?.op && /^(2>&1|>&2|2>>|2>|&>|>>|>|<<<|<)$/.test(f[i].op)) {
      const { op } = f[i++];
      if (op === '2>&1' || op === '>&2') {
        red.push({ op });
        continue;
      }
      if (!f[i]?.p) erro();
      red.push({ op, p: f[i++].p });
    }
    return red;
  }
  function comando() {
    const n = nome();
    let no;
    if (n === 'if') {
      i++;
      const ramos = [];
      let senao = null;
      let c = lista('then');
      for (;;) {
        exigir('then');
        const b = lista('elif', 'else', 'fi');
        ramos.push({ c, b });
        if (nome() === 'elif') {
          i++;
          c = lista('then');
          continue;
        }
        if (nome() === 'else') {
          i++;
          senao = lista('fi');
        }
        exigir('fi');
        break;
      }
      no = { k: 'if', ramos, senao };
    } else if (n === 'for') {
      i++;
      const v = nome();
      if (!/^[A-Za-z_]\w*$/.test(v ?? '')) erro();
      i++;
      let pals = null;
      while (f[i]?.op === '\n') i++;
      if (nome() === 'in') {
        i++;
        pals = [];
        while (f[i]?.p) pals.push(f[i++].p);
      }
      exigir('do');
      const b = lista('done');
      exigir('done');
      no = { k: 'for', v, pals, b };
    } else if (n === 'while' || n === 'until') {
      i++;
      const c = lista('do');
      exigir('do');
      const b = lista('done');
      exigir('done');
      no = { k: 'while', c, b, ate: n === 'until' };
    } else if (n === '{') {
      i++;
      const b = lista('}');
      exigir('}');
      no = { k: 'grupo', b };
    } else if (f[i]?.op === '(') {
      i++;
      const b = lista(')');
      if (f[i]?.op !== ')') erro();
      i++;
      no = { k: 'grupo', b, sub: true };
    } else if (RESERVADAS.includes(n)) {
      erro();
    } else {
      if (n === 'function') i++;
      if (nome() && f[i + 1]?.op === '(' && f[i + 2]?.op === ')') {
        const quem = nome();
        i += 3;
        while (f[i]?.op === '\n') i++;
        return { k: 'func', nome: quem, b: comando() };
      }
      no = { k: 'cmd', atr: [], pals: [], red: [] };
      for (;;) {
        redirecionar(no.red);
        if (!f[i]?.p) break;
        const p = f[i].p;
        const m =
          !no.pals.length && p[0]?.t === 'lit' && !p[0].q && p[0].v.match(/^([A-Za-z_]\w*)=/);
        if (m) {
          no.atr.push({ n: m[1], p: [{ ...p[0], v: p[0].v.slice(m[0].length) }, ...p.slice(1)] });
        } else {
          no.pals.push(p);
        }
        i++;
      }
      if (!no.pals.length && !no.atr.length && !no.red.length) erro();
      return no;
    }
    no.red = redirecionar([]);
    return no;
  }
  return lista();
}

// ---- contas de $(( ))
const NIVEIS = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];

const CONTA = {
  '||': (a, b) => +(!!a || !!b),
  '&&': (a, b) => +(!!a && !!b),
  '==': (a, b) => +(a === b),
  '!=': (a, b) => +(a !== b),
  '<': (a, b) => +(a < b),
  '>': (a, b) => +(a > b),
  '<=': (a, b) => +(a <= b),
  '>=': (a, b) => +(a >= b),
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => Math.trunc(a / b),
  '%': (a, b) => a % b,
};

function calcular(txt, valor) {
  const t = txt.match(/\d+|[A-Za-z_]\w*|\$\w+|\|\||&&|[=!<>]=|[-+*/%()<>]/g) ?? [];
  let i = 0;
  const atomo = () => {
    const x = t[i++];
    if (x === '(') {
      const v = nivel(0);
      i++;
      return v;
    }
    if (x === '-') return -atomo();
    if (x === undefined) throw new ErroShell(`${txt}: syntax error: operand expected`);
    return /^\d/.test(x) ? +x : parseInt(valor(x.replace('$', '')), 10) || 0;
  };
  const nivel = n => {
    if (n === NIVEIS.length) return atomo();
    let a = nivel(n + 1);
    while (NIVEIS[n].includes(t[i])) {
      const op = t[i++];
      const b = nivel(n + 1);
      if (b === 0 && '/%'.includes(op)) throw new ErroShell(`${txt}: division by 0`);
      a = CONTA[op](a, b);
    }
    return a;
  };
  return nivel(0);
}

export const texto = itens => itens.map(x => (x.t ?? '') + (x.nl === false ? '' : '\n')).join('');

class Sinal {
  constructor(tipo, n = 0) {
    this.tipo = tipo;
    this.n = n;
  }
}

const LIMITE = 1500; // comandos por linha digitada: segura laço infinito

/** c: { s, m, root, args, stdin, saida(item), erros(item), dica(texto), conta } */
export function interprete(chamar) {
  const variavel = (c, n) => {
    if (n === '?') return String(c.s.cod ?? 0);
    if (n === '#') return String(c.args.length - 1);
    if (n === '@' || n === '*') return c.args.slice(1).join(' ');
    if (n === '$') return '1234';
    if (/^\d+$/.test(n)) return c.args[n] ?? '';
    const fixas = {
      HOME: c.root ? '/root' : casa(c.s),
      USER: c.root ? 'root' : c.s.usuario,
      HOSTNAME: c.s.host,
      PWD: c.s.cwd,
      SHELL: c.s.distro === 'macos' ? '/bin/zsh' : '/bin/bash',
      PATH: '/usr/local/bin:/usr/bin:/bin',
      LANG: 'en_US.UTF-8',
      EDITOR: '',
    };
    if (Object.hasOwn(c.s.vars, n)) return c.s.vars[n];
    return n === 'RANDOM'
      ? String(Math.floor(Math.random() * 32768))
      : Object.hasOwn(fixas, n)
        ? fixas[n]
        : '';
  };
  const capturar = (c, f) => {
    const itens = [];
    const sub = { ...c, tty: false, saida: x => itens.push(x) };
    f(sub);
    if (sub.acao) c.acao = sub.acao;
    return itens;
  };
  function valor(x, c) {
    if (x.t === 'lit') return x.v;
    if (x.t === 'arit') {
      return String(
        calcular(
          x.v
            .replace(/\$\{(\w+)\}/g, '$1')
            .replace(/\$\(([^()]*)\)/g, (_, v) => valor({ t: 'cmd', v }, c)),
          n => variavel(c, n),
        ),
      );
    }
    if (x.t === 'cmd') {
      const arvore = analisar(x.v);
      return texto(
        capturar(c, sub => {
          c.s.cod = rodar(arvore, sub);
        }),
      ).replace(/\n+$/, '');
    }
    const m = x.v.match(/^(#?)(\w+|[?#@*$!])(?:(:?[-=]|%%?|##?)(.*))?$/s);
    if (!m) throw new ErroShell(`\${${x.v}}: bad substitution`);
    const v = variavel(c, m[2]);
    if (m[1]) return String(v.length);
    if (!m[3]) return v;
    const arg = aspas(m[4])
      .map(y => valor(y, c))
      .join('');
    if (/[-=]/.test(m[3])) return v || arg;
    const re = arg
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, m[3].length > 1 ? '.*' : '.*?')
      .replace(/\?/g, '.');
    return m[3][0] === '#'
      ? v.replace(new RegExp('^' + re), '')
      : m[3] === '%%'
        ? v.replace(new RegExp(re + '$'), '')
        : (() => {
            for (let i = v.length; i >= 0; i--) {
              if (new RegExp('^' + re + '$').test(v.slice(i))) return v.slice(0, i);
            }
            return v;
          })();
  }
  const unir = (p, c) =>
    p
      .map((x, i) => {
        const v = valor(x, c);
        return i === 0 && x.t === 'lit' && !x.q ? v.replace(/^~(?=\/|$)/, variavel(c, 'HOME')) : v;
      })
      .join('');

  function chaves(p) {
    // {a,b} e {1..5}
    const m =
      p.length === 1 && p[0].t === 'lit' && !p[0].q && p[0].v.match(/^(.*?)\{([^{}]*)\}(.*)$/s);
    if (!m) return [p];
    const faixa = m[2].match(/^(-?\d+)\.\.(-?\d+)$/);
    if (!faixa && !m[2].includes(',')) return [p];
    const a = +faixa?.[1];
    const b = +faixa?.[2];
    const itens = faixa
      ? Array.from({ length: Math.min(500, Math.abs(b - a) + 1) }, (_, i) => a + (b < a ? -i : i))
      : m[2].split(',');
    return itens.flatMap(x => chaves([{ ...p[0], v: m[1] + x + m[3] }]));
  }
  function expandir(p0, c) {
    return chaves(p0).flatMap(p => {
      const campos = [{ v: '', re: '', q: false, glob: false }];
      const literal = v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      p.forEach((x, i) => {
        if (x.t === 'var' && x.v === '@' && x.q) {
          c.args.slice(1).forEach((a, j) => {
            if (j) campos.push({ v: '', re: '', q: true, glob: false });
            const k = campos.at(-1);
            k.v += a;
            k.re += literal(a);
            k.q = true;
          });
          if (c.args.length < 2 && p.length <= 2) campos[0].q = false;
          return;
        }
        let v = valor(x, c);
        if (i === 0 && x.t === 'lit' && !x.q) v = v.replace(/^~(?=\/|$)/, variavel(c, 'HOME'));
        const pedacos = x.t === 'lit' || x.q ? [v] : v.split(/\s+/);
        pedacos.forEach((y, j) => {
          if (j) campos.push({ v: '', re: '', q: false, glob: false });
          const k = campos.at(-1);
          k.v += y;
          if (x.q) k.q = true;
          if (!x.q && /[*?]/.test(y)) {
            k.glob = true;
            k.re += literal(y).replace(/\\\*/g, '[^/]*').replace(/\\\?/g, '[^/]');
          } else {
            k.re += literal(y);
          }
        });
      });
      return campos
        .filter(k => k.v || k.q)
        .flatMap(k => {
          if (!k.glob) return [k.v];
          const abs = k.v[0] === '/';
          const base = abs ? '' : literal(c.s.cwd === '/' ? '/' : c.s.cwd + '/');
          const re = new RegExp('^' + base + k.re.replace(/^(\\\.\/)/, '') + '$');
          const achados = Object.keys(c.s.arquivos)
            .filter(q => re.test(q) && !/\/\.[^/]*$/.test(q))
            .sort()
            .map(q => (abs ? q : q.slice(c.s.cwd === '/' ? 1 : c.s.cwd.length + 1)));
          return achados.length ? achados : [k.v];
        });
    });
  }

  /** Aplica > >> 2> < e chama f com o contexto trocado. */
  function comRedirecao(red, c, f) {
    if (!red.length) return f(c);
    const n = { ...c };
    const arquivos = [];
    for (const r of red) {
      if (r.op === '2>&1') {
        n.erros = n.saida;
        continue;
      }
      if (r.op === '>&2') {
        n.saida = n.erros;
        continue;
      }
      const alvo = unir(r.p, c);
      if (r.op === '<<<') {
        n.stdin = alvo + (alvo.endsWith('\n') ? '' : '\n');
        continue;
      }
      const p = caminho(c.s, alvo);
      if (r.op === '<') {
        if (!existe(c.s, p) || pasta(c.s, p)) {
          c.erros({ t: `${shell(c.s)}: ${alvo}: No such file or directory`, c: 'erro' });
          return 1;
        }
        n.stdin = c.ler(p);
        continue;
      }
      let destino;
      if (p === '/dev/null') {
        destino = () => {};
      } else {
        const junta = r.op.endsWith('>>');
        // quem abre o arquivo é o shell
        const e = gravar(c.s, p, junta ? (c.s.arquivos[p] ?? '') : '', c.root);
        if (e) {
          c.erros({ t: `${shell(c.s)}: ${alvo}: ${e}`, c: 'erro' });
          if (e === 'Permission denied') {
            c.dica(
              diz`O sudo vale para o comando, não para o >. Troque por: comando | sudo tee ${junta ? '-a ' : ''}${alvo}`,
            );
          }
          return 1;
        }
        const itens = [];
        arquivos.push([p, itens, c.s.arquivos[p]]);
        destino = x => itens.push(x);
      }
      if (r.op[0] !== '2') {
        n.saida = destino;
        n.tty = false;
      }
      // quem escondeu o erro não quer a dica dele
      if (r.op === '&>' || r.op[0] === '2') {
        n.erros = destino;
        n.dica = () => {};
      }
    }
    try {
      return f(n);
    } finally {
      for (const [p, itens, antes] of arquivos) {
        const e = gravar(c.s, p, antes + texto(itens), true);
        if (e) c.erros({ t: `${shell(c.s)}: ${p}: ${e}`, c: 'erro' });
      }
      if (n.acao) c.acao = n.acao;
    }
  }

  function rodar(no, c) {
    switch (no.k) {
      case 'lista': {
        let cod = 0;
        for (const { se, n } of no.itens) {
          if ((se === '&&' && cod !== 0) || (se === '||' && cod === 0)) continue;
          cod = rodar(n, c);
          c.s.cod = cod;
          if (c.acao) break;
        }
        return cod;
      }
      case 'cano': {
        let cod = 0;
        let stdin = c.stdin;
        no.cmds.forEach((x, i) => {
          if (i === no.cmds.length - 1) {
            const sub = { ...c, stdin, cano: i > 0 };
            cod = rodar(x, sub);
            if (sub.acao) c.acao = sub.acao;
          } else {
            stdin = texto(
              capturar(c, sub => {
                sub.stdin = stdin;
                cod = rodar(x, sub);
              }),
            );
          }
        });
        return no.nao ? +!cod : cod;
      }
      case 'func':
        c.s.funcoes[no.nome] = no.b;
        return 0;
      case 'grupo':
        return comRedirecao(no.red, c, n => {
          const r = rodar(no.b, n);
          if (n.acao) c.acao = n.acao;
          return r;
        });
      case 'if':
        return comRedirecao(no.red, c, n => {
          for (const { c: cond, b } of no.ramos) if (rodar(cond, n) === 0) return rodar(b, n);
          return no.senao ? rodar(no.senao, n) : 0;
        });
      case 'for':
      case 'while':
        return comRedirecao(no.red, c, n => {
          const voltas =
            no.k === 'for'
              ? no.pals
                ? no.pals.flatMap(p => expandir(p, n))
                : n.args.slice(1)
              : null;
          let cod = 0;
          for (let i = 0; voltas ? i < voltas.length : (rodar(no.c, n) === 0) !== no.ate; i++) {
            if (voltas) n.s.vars[no.v] = voltas[i];
            try {
              cod = rodar(no.b, n);
            } catch (e) {
              if (!(e instanceof Sinal) || !['break', 'continue'].includes(e.tipo)) throw e;
              if (e.tipo === 'break') break;
            }
            if (n.acao) {
              c.acao = n.acao;
              break;
            }
          }
          return cod;
        });
      default:
        return simples(no, c);
    }
  }

  function simples(no, c) {
    if (++c.conta.n > LIMITE) {
      throw new ErroShell(
        diz`o simulador parou depois de ${LIMITE} comandos: parece um laço sem fim`,
      );
    }
    const args = no.pals.flatMap(p => expandir(p, c));
    const guardadas = {};
    for (const a of no.atr) {
      if (args.length) guardadas[a.n] = c.s.vars[a.n];
      c.s.vars[a.n] = unir(a.p, c);
    }
    try {
      return args.length
        ? comRedirecao(no.red, c, n => invocar(args, n))
        : comRedirecao(no.red, c, () => 0);
    } finally {
      for (const [k, v] of Object.entries(guardadas)) {
        if (v === undefined) {
          delete c.s.vars[k];
        } else {
          c.s.vars[k] = v;
        }
      }
    }
  }

  function script(src, args, c) {
    const n = { ...c, args };
    try {
      const cod = rodar(analisar(src), n);
      if (n.acao) c.acao = n.acao;
      return cod;
    } catch (e) {
      if (e instanceof Sinal && e.tipo === 'exit') return e.n;
      if (e instanceof Incompleto) {
        c.erros({ t: `${args[0]}: syntax error: unexpected end of file`, c: 'erro' });
        c.dica(
          diz('Falta fechar alguma coisa no script: uma aspa, um if com fi, ou um for com done.'),
        );
        return 2;
      }
      throw e;
    }
  }

  const INTERNOS = {
    ':': () => 0,
    true: () => 0,
    false: () => 1,
    exit(a, c) {
      if (c.args.length > 1 || c.args[0] !== '-bash') {
        throw new Sinal('exit', +(a[0] ?? c.s.cod ?? 0));
      }
      return null;
    },
    return(a, c) {
      throw new Sinal('return', +(a[0] ?? c.s.cod ?? 0));
    },
    break() {
      throw new Sinal('break');
    },
    continue() {
      throw new Sinal('continue');
    },
    shift(a, c) {
      c.args.splice(1, +(a[0] ?? 1));
      return 0;
    },
    export(a, c) {
      for (const x of a) {
        const m = x.match(/^(\w+)=(.*)$/s);
        if (m) c.s.vars[m[1]] = m[2].replace(/^~(?=\/|$)/, c.root ? '/root' : casa(c.s));
      }
      return 0;
    },
    unset(a, c) {
      for (const x of a) {
        delete c.s.vars[x];
        delete c.s.funcoes[x];
      }
      return 0;
    },
    set: () => 0,
    read(a, c) {
      const l = c.stdin.split('\n');
      const nomes = a.filter(x => x[0] !== '-');
      if (!c.stdin) return 1;
      const p = l[0].trim().split(/\s+/);
      nomes.forEach((n, i) => {
        c.s.vars[n] = i === nomes.length - 1 ? p.slice(i).join(' ') : (p[i] ?? '');
      });
      return 0;
    },
    test: (a, c) => +!condicao(a, c),
    '[': (a, c) => {
      if (a.at(-1) !== ']') {
        c.erros({ t: shell(c.s) + ": [: missing `]'", c: 'erro' });
        return 2;
      }
      return +!condicao(a.slice(0, -1), c);
    },
    '[[': (a, c) => +!condicao(a.slice(0, -1), c),
    source(a, c) {
      const p = caminho(c.s, a[0] ?? '');
      if (!a[0] || c.ler(p) == null) {
        c.erros({ t: `${shell(c.s)}: ${a[0] ?? 'source'}: No such file or directory`, c: 'erro' });
        return 1;
      }
      return rodar(analisar(c.ler(p)), c);
    },
    bash(a, c) {
      if (a[0] === '-c') return script(a[1] ?? '', a.slice(1), c);
      const [arq, ...resto] = a.filter((x, i) => i || !/^-/.test(x));
      if (!arq || arq === '-') return c.stdin ? script(c.stdin, ['bash'], c) : 0;
      const src = c.ler(caminho(c.s, arq));
      if (src == null) {
        c.erros({ t: `bash: ${arq}: No such file or directory`, c: 'erro' });
        return 127;
      }
      return script(src, [arq, ...resto], c);
    },
  };
  INTERNOS.sh = INTERNOS.bash;
  INTERNOS['.'] = INTERNOS.source;
  INTERNOS.local = INTERNOS.declare = INTERNOS.export;

  function condicao(a, c) {
    if (a[0] === '!') return !condicao(a.slice(1), c);
    const e = a.lastIndexOf('-a') > 0 ? a.lastIndexOf('-a') : a.indexOf('&&');
    const ou = a.indexOf('||');
    if (ou > 0) return condicao(a.slice(0, ou), c) || condicao(a.slice(ou + 1), c);
    if (e > 0) return condicao(a.slice(0, e), c) && condicao(a.slice(e + 1), c);
    const [x, op, y] = a;
    const p = () => caminho(c.s, op);
    if (a.length <= 1) return !!x;
    if (a.length === 2) {
      switch (x) {
        case '-z':
          return !op;
        case '-n':
          return !!op;
        case '-e':
          return existe(c.s, p());
        case '-f':
          return existe(c.s, p()) && !pasta(c.s, p());
        case '-d':
          return pasta(c.s, p());
        case '-s':
          return !!c.s.arquivos[p()];
        case '-r':
        case '-w':
          return existe(c.s, p());
        case '-x':
          return pasta(c.s, p()) || c.executavel(p());
        default:
          return false;
      }
    }
    const n = [parseInt(x, 10), parseInt(y, 10)];
    switch (op) {
      case '=':
      case '==':
        return x === y;
      case '!=':
        return x !== y;
      case '=~':
        return new RegExp(y).test(x);
      case '<':
        return x < y;
      case '>':
        return x > y;
      case '-eq':
        return n[0] === n[1];
      case '-ne':
        return n[0] !== n[1];
      case '-gt':
        return n[0] > n[1];
      case '-ge':
        return n[0] >= n[1];
      case '-lt':
        return n[0] < n[1];
      case '-le':
        return n[0] <= n[1];
      default:
        throw new ErroShell(`[: ${op}: binary operator expected`);
    }
  }

  /** Executa um comando já separado em palavras. Devolve o código de saída. */
  function invocar(args, c) {
    const [nome, ...a] = args;
    if (nome === undefined) return 0; // time, nohup ou watch sem comando
    if (Object.hasOwn(c.s.funcoes, nome)) {
      const n = { ...c, args };
      try {
        const r = rodar(c.s.funcoes[nome], n);
        if (n.acao) c.acao = n.acao;
        return r;
      } catch (e) {
        if (e instanceof Sinal && e.tipo === 'return') return e.n;
        throw e;
      }
    }
    if (Object.hasOwn(INTERNOS, nome)) {
      const r = INTERNOS[nome](a, c);
      if (r !== null) return r;
    }
    if (nome.includes('/')) {
      const p = caminho(c.s, nome);
      const src = c.ler(p);
      if (src != null) {
        if (!c.executavel(p)) {
          c.erros({ t: `${shell(c.s)}: ${nome}: Permission denied`, c: 'erro' });
          c.dica(
            diz`O arquivo existe, mas não tem permissão para ser executado. Dê com: chmod +x ${nome}`,
          );
          return 126;
        }
        if (/^#!.*python/.test(src)) return chamar(['python3', ...args], c, { invocar, script });
        if (/\.py$/.test(nome)) {
          c.dica(
            diz(
              'Sem a primeira linha #!/usr/bin/env python3, o shell tenta ler o arquivo como se fosse um script dele.',
            ),
          );
        }
        return script(src, args, c);
      }
      if (pasta(c.s, p)) {
        c.erros({ t: `${shell(c.s)}: ${nome}: Is a directory`, c: 'erro' });
        return 126;
      }
    }
    return chamar(args, c, { invocar, script });
  }

  return {
    invocar,
    script,
    /** Roda uma linha do terminal. Lança Incompleto se faltar fechar algo. */
    linha(src, c) {
      const arvore = analisar(src);
      try {
        c.s.cod = rodar(arvore, c);
      } catch (e) {
        if (e instanceof Sinal) {
          if (e.tipo === 'exit') c.s.cod = e.n;
          return;
        }
        if (!(e instanceof ErroShell)) throw e;
        c.erros({ t: `${shell(c.s)}: ${e.message}`, c: 'erro' });
        c.s.cod = 2;
      }
    },
  };
}
