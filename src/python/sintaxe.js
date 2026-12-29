// Do texto à árvore: separa em fichas e monta cada expressão e instrução como função.
import { diz } from '../idioma.js';
import { escrever } from './arquivos.js';
import {
  abrirItens,
  achar,
  apagarItem,
  atribuir,
  atributo,
  chamar,
  comparar,
  converter,
  iterar,
  lista,
  metodo,
  naoAchou,
  operar,
  padroes,
  passo,
  pegarItem,
  por,
  rodarBloco,
  verdade,
} from './execucao.js';
import { importar } from './modulos/modulos.js';
import { formatar, repr, str } from './texto.js';
import {
  Bytes,
  Classe,
  Conj,
  Dic,
  ERROS,
  ErroPy,
  ErroSintaxe,
  Escopo,
  Fun,
  Gerador,
  Obj,
  TIPOS,
  Tupla,
  execucao,
  lancar,
  tipoDe,
} from './valores.js';

const RESERVADAS = new Set(
  'False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield async await'.split(
    ' ',
  ),
);

const OPS = [
  '**=',
  '//=',
  '>>=',
  '<<=',
  '...',
  '!=',
  '==',
  '<=',
  '>=',
  '->',
  ':=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '**',
  '//',
  '<<',
  '>>',
  ...'+-*/%()[]{}<>=.,:;@&|^~',
];

const FECHA = { '(': ')', '[': ']', '{': '}' };

const ESCAPE = {
  n: '\n',
  t: '\t',
  r: '\r',
  '\\': '\\',
  "'": "'",
  '"': '"',
  a: '\x07',
  b: '\b',
  '\n': '',
  0: '\0',
};

const escapar = t =>
  t.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[0-7]{2,3}|[^])/g, (tudo, k) =>
    /^[xu]/.test(k) && k.length > 1
      ? String.fromCharCode(parseInt(k.slice(1), 16))
      : /^[0-7]{2,3}$/.test(k)
        ? String.fromCharCode(parseInt(k, 8))
        : (ESCAPE[k] ?? tudo),
  );

export function lexico(src, l0 = 1) {
  const toks = [];
  const recuos = [0];
  const abertos = [];
  let i = 0;
  let l = l0;
  let comeco = true;
  const por = (t, v, extra) => toks.push({ t, v, l, ...extra });
  while (i < src.length) {
    if (comeco && !abertos.length) {
      const m = src.slice(i).match(/^[ \t]*/)[0];
      const n = m.replace(/\t/g, '        ').length;
      const x = src[i + m.length];
      i += m.length;
      comeco = false;
      if (x === undefined) break;
      if (x !== '\n' && x !== '#') {
        if (n > recuos.at(-1)) {
          recuos.push(n);
          por('recua');
        }
        while (n < recuos.at(-1)) {
          recuos.pop();
          por('volta');
        }
        if (n !== recuos.at(-1)) {
          throw new ErroSintaxe(
            'unindent does not match any outer indentation level',
            l,
            'IndentationError',
          );
        }
      }
    }
    const c = src[i];
    if (c === '\n') {
      if (!abertos.length) {
        if (toks.length && !['fimlinha', 'recua', 'volta'].includes(toks.at(-1).t)) por('fimlinha');
        comeco = true;
      }
      i++;
      l++;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    if (c === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '\\' && src[i + 1] === '\n') {
      i += 2;
      l++;
      continue;
    }
    const resto = src.slice(i, i + 80);
    const s = resto.match(/^([rRbBfFuU]{0,2})('''|"""|'|")/);
    if (s) {
      const [, pre, q] = s;
      const cru = /r/i.test(pre);
      const l1 = l;
      let j = i + s[0].length;
      let t = '';
      for (; ; j++) {
        if (j >= src.length || (q.length === 1 && src[j] === '\n')) {
          throw q.length === 3
            ? new ErroSintaxe('unterminated triple-quoted string literal', l1, 'SyntaxError', true)
            : new ErroSintaxe('unterminated string literal', l1);
        }
        if (src.startsWith(q, j)) break;
        if (src[j] === '\n') l++;
        t += src[j];
        if (src[j] === '\\') {
          t += src[++j];
          if (src[j] === '\n') l++;
        }
      }
      i = j + q.length;
      toks.push({
        t: 'texto',
        l: l1,
        partes: /f/i.test(pre) ? partesF(t, cru, l1) : [cru ? t : escapar(t)],
        bytes: /b/i.test(pre),
      });
      continue;
    }
    const n = resto.match(
      /^(0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.?\d[\d_]*(?:\.(?!\w))?(?:[eE][+-]?\d+)?)/,
    );
    if (n && /^[.\d]/.test(resto) && /\d/.test(n[0])) {
      const t = n[0].replace(/_/g, '');
      i += n[0].length;
      if (/[A-Za-z_]/.test(src[i] ?? '')) throw new ErroSintaxe('invalid decimal literal', l);
      por(
        'num',
        /^0[xXbBoO]/.test(t) || !/[.eE]/.test(t)
          ? BigInt(t.replace(/^0+(?=\d)/, ''))
          : parseFloat(t),
      );
      continue;
    }
    const w = resto.match(/^[\p{L}_][\p{L}\p{N}_]*/u);
    if (w) {
      por(RESERVADAS.has(w[0]) ? 'op' : 'nome', w[0]);
      i += w[0].length;
      continue;
    }
    const op = OPS.find(o => resto.startsWith(o));
    if (!op) {
      throw new ErroSintaxe(
        `invalid character '${c}' (U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`,
        l,
      );
    }
    if (FECHA[op]) {
      abertos.push([op, l]);
    } else if (')]}'.includes(op)) {
      const a = abertos.pop();
      if (!a) throw new ErroSintaxe(`unmatched '${op}'`, l);
      if (FECHA[a[0]] !== op) {
        throw new ErroSintaxe(
          `closing parenthesis '${op}' does not match opening parenthesis '${a[0]}'`,
          l,
        );
      }
    }
    por('op', op);
    i += op.length;
  }
  if (abertos.length) {
    throw new ErroSintaxe(
      `'${abertos.at(-1)[0]}' was never closed`,
      abertos.at(-1)[1],
      'SyntaxError',
      true,
    );
  }
  if (toks.length && toks.at(-1).t !== 'fimlinha') por('fimlinha');
  while (recuos.pop() > 0) por('volta');
  por('fim');
  return toks;
}

/** Pedaços de uma f-string: textos e { no, conv, spec }. */
function partesF(t, cru, l) {
  const p = [];
  let txt = '';
  let i = 0;
  const solta = () => {
    if (txt) p.push(cru ? txt : escapar(txt));
    txt = '';
  };
  while (i < t.length) {
    if (t[i] === '\\' && !cru) {
      txt += t[i] + (t[i + 1] ?? '');
      i += 2;
      continue;
    }
    if ((t[i] === '{' || t[i] === '}') && t[i + 1] === t[i]) {
      txt += t[i];
      i += 2;
      continue;
    }
    if (t[i] === '}') throw new ErroSintaxe("f-string: single '}' is not allowed", l);
    if (t[i] !== '{') {
      txt += t[i++];
      continue;
    }
    solta();
    let j = ++i;
    let fundo = 0;
    let aspa = '';
    for (; j < t.length; j++) {
      const c = t[j];
      if (aspa) {
        if (c === aspa) aspa = '';
      } else if (c === '"' || c === "'") {
        aspa = c;
      } else if ('([{'.includes(c)) {
        fundo++;
      } else if (fundo && ')]}'.includes(c)) {
        fundo--;
      } else if (!fundo && (c === '}' || c === ':' || (c === '!' && t[j + 1] !== '='))) {
        break;
      }
    }
    if (j >= t.length) throw new ErroSintaxe("f-string: expecting '}'", l);
    let fonte = t.slice(i, j);
    let conv = '';
    let spec = null;
    if (!fonte.trim()) throw new ErroSintaxe("f-string: valid expression required before '}'", l);
    if (/[^=!<>]=\s*$/.test(fonte)) {
      p.push(fonte);
      fonte = fonte.replace(/=\s*$/, '');
      conv = 'r';
    }
    if (t[j] === '!') {
      conv = t[j + 1];
      j += 2;
    }
    if (t[j] === ':') {
      let k = ++j;
      let f = 0;
      for (; k < t.length && (f || t[k] !== '}'); k++) {
        f += t[k] === '{' ? 1 : t[k] === '}' ? -1 : 0;
      }
      spec = partesF(t.slice(j, k), cru, l);
      j = k;
      if (conv === 'r') conv = '';
    }
    p.push({ no: Analise(lexico(fonte, l)).so(), conv, spec });
    i = j + 1;
  }
  solta();
  return p;
}

// ---- análise: cada expressão vira { k, v(escopo) }, cada instrução { l, f } ou { l, g } (g pode dar yield)
const no = (k, v, extra) => ({ k, v, ...extra });
const NIVEIS = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%']];

function Analise(toks) {
  let i = 0;
  let gera = [false];
  const olha = () => toks[i];
  const eh = v => toks[i].t === 'op' && toks[i].v === v;
  const come = v => eh(v) && toks[i++];
  const ruim = (m = 'invalid syntax') => {
    throw new ErroSintaxe(m, toks[i].l);
  };
  const pede = v => come(v) || ruim(v === ':' ? "expected ':'" : 'invalid syntax');
  const nome = () => (toks[i].t === 'nome' ? toks[i++].v : ruim());

  function tupla(fim = []) {
    const a = estrela();
    if (!eh(',')) {
      return a.k === 'estrela'
        ? no('tupla', e => new Tupla(abrirItens([a], e)), { itens: [a] })
        : a;
    }
    const itens = [a];
    while (come(',')) {
      if (olha().t === 'fimlinha' || [')', ']', '}', '=', ':', 'in', ...fim].some(eh)) break;
      itens.push(estrela());
    }
    return no('tupla', e => new Tupla(abrirItens(itens, e)), { itens });
  }
  const estrela = () => {
    if (!come('*')) return expr();
    const x = binario(0);
    return no('estrela', () => ruim("can't use starred expression here"), { x });
  };
  function expr() {
    if (come('lambda')) {
      const p = eh(':') ? [] : params(':');
      pede(':');
      const c = expr();
      return no(
        'lambda',
        e =>
          new Fun({
            nome: '<lambda>',
            params: padroes(p, e),
            corpo: [{ l: 0, f: e2 => ({ k: 'return', v: c.v(e2) }) }],
            env: e,
            arq: execucao.arq,
          }),
      );
    }
    const a = ou();
    if (eh(':=') && a.k === 'nome') {
      i++;
      const x = expr();
      return no('walrus', e => {
        const v = x.v(e);
        let q = e;
        while (q.compre) q = q.pai;
        por(q, a.nome, v);
        return v;
      });
    }
    if (!come('if')) return a;
    const c = ou();
    if (!come('else')) ruim("expected 'else' after 'if' expression");
    const b = expr();
    return no('se', e => (verdade(c.v(e)) ? a.v(e) : b.v(e)));
  }
  function ou() {
    let a = e_();
    while (come('or')) {
      const x = a;
      const y = e_();
      a = no('ou', e => {
        const v = x.v(e);
        return verdade(v) ? v : y.v(e);
      });
    }
    return a;
  }
  function e_() {
    let a = nao();
    while (come('and')) {
      const x = a;
      const y = nao();
      a = no('e', e => {
        const v = x.v(e);
        return verdade(v) ? y.v(e) : v;
      });
    }
    return a;
  }
  function nao() {
    if (!come('not')) return comp();
    const x = nao();
    return no('nao', e => !verdade(x.v(e)));
  }
  function comp() {
    const a = binario(0);
    const r = [];
    for (;;) {
      const op =
        ['==', '!=', '<', '>', '<=', '>=', 'in', 'is'].find(eh) ??
        (eh('not') && toks[i + 1].v === 'in' ? 'not' : null);
      if (!op) break;
      i++;
      const o = op === 'not' ? (i++, 'not in') : op === 'is' && come('not') ? 'is not' : op;
      r.push([o, binario(0)]);
    }
    if (!r.length) return a;
    return no('comp', e => {
      let x = a.v(e);
      let v = true;
      for (const [o, b] of r) {
        const y = b.v(e);
        v = comparar(o, x, y);
        if (!verdade(v)) return v;
        x = y;
      }
      return v;
    });
  }
  function binario(n) {
    if (n === NIVEIS.length) return unario();
    let a = binario(n + 1);
    for (let op; (op = NIVEIS[n].find(eh));) {
      i++;
      const x = a;
      const y = binario(n + 1);
      const o = op;
      a = no('bin', e => operar(o, x.v(e), y.v(e)));
    }
    return a;
  }
  function unario() {
    for (const op of ['-', '+', '~']) {
      if (come(op)) {
        const x = unario();
        return no('un', e => {
          const v = x.v(e);
          const t = typeof v === 'boolean' ? BigInt(v) : v;
          if (t instanceof Obj && op === '-') return metodo(t, '__neg__');
          if (typeof t !== 'bigint' && (typeof t !== 'number' || op === '~')) {
            lancar('TypeError', `bad operand type for unary ${op}: '${tipoDe(v).nome}'`);
          }
          return op === '-' ? -t : op === '+' ? t : ~t;
        });
      }
    }
    const a = sufixo();
    if (!come('**')) return a;
    const b = unario();
    return no('bin', e => operar('**', a.v(e), b.v(e)));
  }
  function argumentos(fim) {
    const a = [];
    while (!eh(fim)) {
      if (come('**')) {
        a.push({ dd: expr() });
      } else if (come('*')) {
        a.push({ d: expr() });
      } else if (olha().t === 'nome' && toks[i + 1].v === '=' && toks[i + 1].t === 'op') {
        const n = nome();
        i++;
        a.push({ n, x: expr() });
      } else {
        const x = expr();
        a.push({ x: eh('for') ? compreensao(x, 'gerador') : x });
      }
      if (!come(',')) break;
    }
    pede(fim);
    return a;
  }
  function sufixo() {
    let a = atomo();
    for (;;) {
      const o = a;
      if (come('.')) {
        const n = nome();
        a = no('attr', e => atributo(o.v(e), n), { o, n });
      } else if (come('(')) {
        const args = argumentos(')');
        const l = toks[i - 1].l;
        a = no(
          'chama',
          e => {
            const f = o.v(e);
            const p = [];
            const kw = {};
            for (const x of args) {
              if (x.d) {
                p.push(...lista(x.d.v(e)));
              } else if (x.dd) {
                for (const [k, v] of x.dd.v(e).m.values()) {
                  if (Object.hasOwn(kw, k)) {
                    lancar('TypeError', `got multiple values for keyword argument '${k}'`);
                  }
                  kw[k] = v;
                }
              } else if (x.n) {
                kw[x.n] = x.x.v(e);
              } else {
                p.push(x.x.v(e));
              }
            }
            return chamar(f, p, kw, e);
          },
          { l },
        );
      } else if (come('[')) {
        const pega = () => {
          let x = null;
          const parte = () => ([':', ']', ','].some(eh) ? null : expr());
          if (!eh(':')) x = estrela();
          if (!eh(':')) return x;
          const p = [x];
          while (come(':')) p.push(parte());
          return no('fatia', e => ({ fatia: [0, 1, 2].map(k => (p[k] ? p[k].v(e) : null)) }));
        };
        const xs = [pega()];
        let tup = false;
        while (come(',')) {
          tup = true;
          if (eh(']')) break;
          xs.push(pega());
        }
        pede(']');
        const ix = tup ? no('tupla', e => new Tupla(xs.map(x => x.v(e)))) : xs[0];
        a = no('item', e => pegarItem(o.v(e), ix.v(e)), { o, ix });
      } else {
        return a;
      }
    }
  }
  function compreensao(x, tipo, valor) {
    const partes = [];
    while (eh('for') || eh('if')) {
      if (come('for')) {
        const alvo = alvos();
        pede('in');
        partes.push({ alvo, it: ou() });
      } else {
        i++;
        partes.push({ se: ouSe() });
      }
    }
    const anda = function* (e, k) {
      if (k === partes.length) {
        yield valor ? [x.v(e), valor.v(e)] : x.v(e);
        return;
      }
      const p = partes[k];
      if (p.se) {
        if (verdade(p.se.v(e))) yield* anda(e, k + 1);
        return;
      }
      for (const v of iterar(p.it.v(e))) {
        passo();
        atribuir(p.alvo, v, e);
        yield* anda(e, k + 1);
      }
    };
    return no('compreensao', e0 => {
      const e = new Escopo(e0);
      e.compre = true;
      const it = anda(e, 0);
      return tipo === 'gerador'
        ? new Gerador(it)
        : tipo === 'lista'
          ? [...it]
          : tipo === 'dic'
            ? new Dic([...it])
            : new Conj([...it]);
    });
  }
  const ouSe = () => {
    const a = ou();
    return a;
  };
  function alvos() {
    const um = () => {
      if (come('*')) {
        const x = sufixo();
        return no('estrela', null, { x });
      }
      return sufixo();
    };
    const a = um();
    if (!eh(',')) return a;
    const itens = [a];
    while (come(',')) {
      if (eh('in') || eh('=')) break;
      itens.push(um());
    }
    return no('tupla', null, { itens });
  }
  function atomo() {
    const t = olha();
    if (t.t === 'num') {
      i++;
      return no('const', () => t.v);
    }
    if (t.t === 'texto') {
      const ps = [];
      let b = false;
      while (olha().t === 'texto') {
        ps.push(...olha().partes);
        b = olha().bytes;
        i++;
      }
      if (ps.every(p => typeof p === 'string')) {
        const v = ps.join('');
        return no('const', () => (b ? new Bytes(v) : v), { doc: v });
      }
      const junta = (q, e) =>
        q
          .map(p =>
            typeof p === 'string'
              ? p
              : formatar(
                  p.conv === 'r' ? repr(p.no.v(e)) : p.conv === 's' ? str(p.no.v(e)) : p.no.v(e),
                  p.spec ? junta(p.spec, e) : '',
                ),
          )
          .join('');
      return no('fstr', e => junta(ps, e));
    }
    if (t.t === 'nome') {
      i++;
      return no('nome', e => achar(e, t.v), { nome: t.v });
    }
    if (come('None')) return no('const', () => null);
    if (come('True')) return no('const', () => true);
    if (come('False')) return no('const', () => false);
    if (come('...')) return no('const', () => null);
    if (come('(')) {
      if (come(')')) return no('tupla', () => new Tupla([]), { itens: [] });
      if (eh('yield')) {
        i++;
        gera[gera.length - 1] = true;
        ruim(diz('yield só funciona sozinho na linha, ou depois de um ='));
      }
      const a = estrela();
      if (eh('for')) {
        const g = compreensao(a, 'gerador');
        pede(')');
        return g;
      }
      if (come(')')) {
        return a.k === 'estrela'
          ? ruim('cannot use starred expression here')
          : no('grupo', a.v, { dentro: a });
      }
      const itens = [a];
      while (come(',')) {
        if (eh(')')) break;
        itens.push(estrela());
      }
      if (!come(')')) ruim('invalid syntax. Perhaps you forgot a comma?');
      return no('tupla', e => new Tupla(abrirItens(itens, e)), { itens });
    }
    if (come('[')) {
      if (come(']')) return no('lista', () => [], { itens: [] });
      const a = estrela();
      if (eh('for')) {
        const g = compreensao(a, 'lista');
        pede(']');
        return g;
      }
      const itens = [a];
      while (come(',')) {
        if (eh(']')) break;
        itens.push(estrela());
      }
      if (!come(']')) ruim('invalid syntax. Perhaps you forgot a comma?');
      return no('lista', e => abrirItens(itens, e), { itens });
    }
    if (come('{')) {
      if (come('}')) return no('dic', () => new Dic());
      const par = () => {
        if (come('**')) return { dd: binario(0) };
        const k = estrela();
        return come(':') ? { k, v: expr() } : { x: k };
      };
      const a = par();
      if (eh('for')) {
        const g = a.k ? compreensao(a.k, 'dic', a.v) : compreensao(a.x, 'conj');
        pede('}');
        return g;
      }
      const ps = [a];
      while (come(',')) {
        if (eh('}')) break;
        ps.push(par());
      }
      if (!come('}')) ruim('invalid syntax. Perhaps you forgot a comma?');
      return a.x
        ? no(
            'conj',
            e =>
              new Conj(
                abrirItens(
                  ps.map(p => p.x),
                  e,
                ),
              ),
          )
        : no('dic', e => {
            const d = new Dic();
            for (const p of ps) {
              if (p.dd) {
                for (const [k, v] of p.dd.v(e).m.values()) d.set(k, v);
              } else {
                d.set(p.k.v(e), p.v.v(e));
              }
            }
            return d;
          });
    }
    if (t.t === 'recua') throw new ErroSintaxe('unexpected indent', t.l, 'IndentationError');
    return ruim();
  }
  function params(fim) {
    const p = [];
    let so = false;
    while (!eh(fim)) {
      if (come('**')) {
        p.push({ n: nome(), dd: true });
      } else if (come('*')) {
        so = true;
        if (!eh(',')) p.push({ n: nome(), d: true });
      } else if (come('/')) {
        /* só marca posicionais */
      } else {
        p.push({ n: nome(), so });
      }
      if (fim === ')' && come(':')) expr();
      if (come('=')) p.at(-1).p = expr();
      if (!come(',')) break;
    }
    return p;
  }

  function bloco(oque) {
    pede(':');
    const l = toks[i - 1].l;
    if (olha().t !== 'fimlinha') return linha();
    i++;
    if (olha().t !== 'recua') {
      throw new ErroSintaxe(
        `expected an indented block after ${oque} on line ${l}`,
        olha().l,
        'IndentationError',
        olha().t === 'fim',
      );
    }
    i++;
    const b = [];
    while (olha().t !== 'volta') b.push(...instrucao());
    i++;
    return b;
  }
  function linha() {
    const b = [];
    do {
      if (olha().t === 'fimlinha') break;
      b.push(simples());
    } while (come(';'));
    if (olha().t !== 'fimlinha') {
      ruim(
        olha().t === 'nome' || olha().t === 'num' || olha().t === 'texto'
          ? b.at(-1)?.palavra === 'print'
            ? "Missing parentheses in call to 'print'. Did you mean print(...)?"
            : undefined
          : undefined,
      );
    }
    i++;
    return b;
  }
  const rende = () => {
    gera[gera.length - 1] = true;
    if (come('from')) {
      const x = expr();
      return { de: x };
    }
    return { x: olha().t === 'fimlinha' ? no('const', () => null) : tupla() };
  };
  const vindo = function* (r, e) {
    if (r.de) {
      for (const v of iterar(r.de.v(e))) yield v;
      return null;
    }
    return (yield r.x.v(e)) ?? null;
  };
  function simples() {
    const l = olha().l;
    const I_ = (f, extra) => ({ l, f, ...extra });
    if (come('pass')) return I_(() => {});
    if (come('break')) return I_(() => ({ k: 'break' }));
    if (come('continue')) return I_(() => ({ k: 'continue' }));
    if (come('return')) {
      const x = olha().t === 'fimlinha' || eh(';') ? null : tupla();
      return I_(e => ({ k: 'return', v: x ? x.v(e) : null }));
    }
    if (come('global')) {
      const n = [nome()];
      while (come(',')) n.push(nome());
      return I_(e => {
        for (const x of n) (e.fora ??= new Map()).set(x, e.raiz);
      });
    }
    if (come('nonlocal')) {
      const n = [nome()];
      while (come(',')) n.push(nome());
      return I_(e => {
        for (const x of n) {
          let q = e.pai;
          while (q && !q.v.has(x)) q = q.pai;
          if (!q) lancar('NameError', `no binding for nonlocal '${x}' found`);
          (e.fora ??= new Map()).set(x, q);
        }
      });
    }
    if (come('del')) {
      const a = alvos();
      const ts = a.k === 'tupla' ? a.itens : [a];
      return I_(e => {
        for (const t of ts) {
          if (t.k === 'nome') {
            if (!e.v.delete(t.nome)) naoAchou(t.nome);
          } else if (t.k === 'item') {
            apagarItem(t.o.v(e), t.ix.v(e));
          } else {
            t.o.v(e).attrs.delete(t.n);
          }
        }
      });
    }
    if (come('assert')) {
      const x = expr();
      const m = come(',') ? expr() : null;
      return I_(e => {
        if (!verdade(x.v(e))) lancar('AssertionError', ...(m ? [m.v(e)] : []));
      });
    }
    if (come('raise')) {
      if (olha().t === 'fimlinha') {
        return I_(() => {
          throw execucao.tratando ?? lancar('RuntimeError', 'No active exception to reraise');
        });
      }
      const x = expr();
      if (come('from')) expr();
      return I_(e => {
        let v = x.v(e);
        if (v instanceof Classe) v = chamar(v, []);
        if (!(v instanceof Obj && v.cls.mro.includes(ERROS.BaseException))) {
          lancar('TypeError', 'exceptions must derive from BaseException');
        }
        throw new ErroPy(v);
      });
    }
    if (come('import')) {
      const ms = [];
      do {
        let n = nome();
        while (come('.')) n += '.' + nome();
        ms.push([n, come('as') ? nome() : null]);
      } while (come(','));
      return I_(e => {
        for (const [n, a] of ms) {
          const m = importar(n);
          por(e, a ?? n.split('.')[0], a ? m : importar(n.split('.')[0]));
        }
      });
    }
    if (come('from')) {
      while (come('.'));
      let n = nome();
      while (come('.')) n += '.' + nome();
      pede('import');
      const p = come('(');
      const ns = [];
      if (!come('*')) {
        do {
          if (eh(')')) break;
          const x = nome();
          ns.push([x, come('as') ? nome() : x]);
        } while (come(','));
      }
      if (p) pede(')');
      return I_(e => {
        const m = importar(n);
        if (!ns.length) {
          for (const [k, v] of m.attrs) {
            if (k[0] !== '_') por(e, k, v);
          }
        }
        for (const [x, a] of ns) {
          if (!m.attrs.has(x)) lancar('ImportError', `cannot import name '${x}' from '${n}'`);
          por(e, a, m.attrs.get(x));
        }
      });
    }
    if (come('yield')) {
      const r = rende();
      return {
        l,
        g: function* (e) {
          yield* vindo(r, e);
        },
      };
    }
    const palavra = olha().t === 'nome' && olha().v;
    const a = tupla();
    const aug = ['+=', '-=', '*=', '/=', '//=', '%=', '**=', '|=', '&=', '^=', '<<=', '>>='].find(
      eh,
    );
    if (aug) {
      i++;
      const x = tupla();
      const op = aug.slice(0, -1);
      return I_(e => {
        if (a.k === 'nome') {
          const dono = e.fora?.get(a.nome) ?? e;
          if (dono !== e.raiz && !dono.compre && !dono.v.has(a.nome) && !dono.classe) {
            achar(e, a.nome);
            lancar(
              'UnboundLocalError',
              `cannot access local variable '${a.nome}' where it is not associated with a value`,
            );
          }
        }
        const antes = a.v(e);
        const y = x.v(e);
        if (Array.isArray(antes) && op === '+') {
          antes.push(...lista(y));
          return;
        }
        atribuir(a, operar(op, antes, y), e);
      });
    }
    if (come(':')) {
      expr();
      if (!eh('=')) return I_(() => {});
    }
    if (!eh('=')) {
      return I_(
        e => {
          const v = a.v(e);
          if (execucao.mostrar && e === execucao.mostrar && v !== null) {
            por(e, '_', v);
            escrever(repr(v) + '\n');
          }
        },
        { palavra, doc: a.doc },
      );
    }
    const ts = [a];
    let rend = null;
    let x = null;
    while (come('=')) {
      if (come('yield')) {
        rend = rende();
        break;
      }
      const y = tupla();
      if (eh('=')) {
        ts.push(y);
      } else {
        x = y;
      }
    }
    for (const t of ts) {
      if (!valido(t)) {
        ruim(
          t.k === 'chama'
            ? "cannot assign to function call here. Maybe you meant '==' instead of '='?"
            : t.k === 'const'
              ? "cannot assign to literal here. Maybe you meant '==' instead of '='?"
              : 'cannot assign to expression',
        );
      }
    }
    if (rend) {
      return {
        l,
        g: function* (e) {
          const v = yield* vindo(rend, e);
          for (const t of ts) atribuir(t, v, e);
        },
      };
    }
    return I_(e => {
      const v = x.v(e);
      for (const t of ts) atribuir(t, v, e);
    });
  }
  const valido = t =>
    ['nome', 'attr', 'item'].includes(t.k) ||
    (['tupla', 'lista'].includes(t.k) && t.itens?.every(valido)) ||
    (t.k === 'estrela' && valido(t.x)) ||
    (t.k === 'grupo' && valido(t.dentro));

  function funcao(decs) {
    const l = olha().l;
    const n = nome();
    pede('(');
    const p = params(')');
    pede(')');
    if (come('->')) expr();
    gera.push(false);
    const corpo = bloco('function definition');
    const g = gera.pop();
    return {
      l,
      f: e => {
        let f = new Fun({
          nome: n,
          params: padroes(p, e),
          corpo,
          env: e.classe ? e.pai : e,
          gera: g,
          classe: e.classe,
          doc: corpo[0]?.doc,
          arq: execucao.arq,
        });
        for (const d of decs.toReversed()) f = chamar(d.v(e), [f]);
        por(e, n, f);
      },
    };
  }
  function instrucao() {
    const t = olha();
    const l = t.l;
    if (t.t === 'fimlinha') {
      i++;
      return [];
    }
    if (t.t === 'recua') throw new ErroSintaxe('unexpected indent', l, 'IndentationError');
    const decs = [];
    while (come('@')) {
      decs.push(expr());
      if (olha().t === 'fimlinha') i++;
    }
    if (eh('async') || eh('await')) ruim(diz('async e await ainda não estão no simulador'));
    if (come('def')) return [funcao(decs)];
    if (come('class')) {
      const n = nome();
      const bs = come('(')
        ? argumentos(')')
            .filter(x => !x.n)
            .map(x => x.x)
        : [];
      const corpo = bloco('class definition');
      return [
        {
          l,
          g: function* (e) {
            const c = new Classe(n, bs.length ? bs.map(b => b.v(e)) : [TIPOS.object]);
            const q = new Escopo(e, c);
            yield* rodarBloco(corpo, q);
            for (const [k, v] of q.v) c.attrs.set(k, v);
            if (corpo[0]?.doc) c.attrs.set('__doc__', corpo[0].doc);
            let r = c;
            for (const d of decs.toReversed()) r = chamar(d.v(e), [r]);
            por(e, n, r);
          },
        },
      ];
    }
    if (decs.length) ruim();
    if (come('if')) {
      const rs = [[expr(), bloco("'if' statement")]];
      let s = null;
      while (come('elif')) rs.push([expr(), bloco("'elif' statement")]);
      if (come('else')) s = bloco("'else' statement");
      return [
        {
          l,
          g: function* (e) {
            for (const [c, b] of rs) if (verdade(c.v(e))) return yield* rodarBloco(b, e);
            if (s) return yield* rodarBloco(s, e);
          },
        },
      ];
    }
    if (come('while')) {
      const c = expr();
      const b = bloco("'while' statement");
      const s = come('else') ? bloco("'else' statement") : null;
      return [
        {
          l,
          g: function* (e) {
            while (verdade(c.v(e))) {
              passo();
              const r = yield* rodarBloco(b, e);
              if (r?.k === 'break') return;
              if (r?.k === 'return') return r;
            }
            if (s) return yield* rodarBloco(s, e);
          },
        },
      ];
    }
    if (come('for')) {
      const a = alvos();
      pede('in');
      const x = tupla();
      const b = bloco("'for' statement");
      const s = come('else') ? bloco("'else' statement") : null;
      return [
        {
          l,
          g: function* (e) {
            for (const v of iterar(x.v(e))) {
              passo();
              atribuir(a, v, e);
              const r = yield* rodarBloco(b, e);
              if (r?.k === 'break') return;
              if (r?.k === 'return') return r;
            }
            if (s) return yield* rodarBloco(s, e);
          },
        },
      ];
    }
    if (come('with')) {
      const ws = [];
      const par =
        eh('(') &&
        (() => {
          let f = 0;
          let k = i;
          do {
            f +=
              '([{'.includes(toks[k].v) && toks[k].t === 'op'
                ? 1
                : ')]}'.includes(toks[k].v) && toks[k].t === 'op'
                  ? -1
                  : 0;
            k++;
          } while (f);
          return toks[k].v === ':';
        })();
      if (par) i++;
      do {
        if (eh(')')) break;
        ws.push([expr(), come('as') ? sufixo() : null]);
      } while (come(','));
      if (par) pede(')');
      const b = bloco("'with' statement");
      return [
        {
          l,
          g: function* (e) {
            const abertos = [];
            try {
              for (const [x, a] of ws) {
                const o = x.v(e);
                const v = chamar(atributo(o, '__enter__'), []);
                abertos.push(o);
                if (a) atribuir(a, v, e);
              }
              const r = yield* rodarBloco(b, e);
              for (const o of abertos.toReversed()) {
                chamar(atributo(o, '__exit__'), [null, null, null]);
              }
              abertos.length = 0;
              return r;
            } catch (x) {
              for (const o of abertos.toReversed()) {
                if (
                  verdade(
                    chamar(
                      atributo(o, '__exit__'),
                      x instanceof ErroPy ? [x.obj.cls, x.obj, null] : [null, null, null],
                    ),
                  )
                ) {
                  return;
                }
              }
              throw x;
            }
          },
        },
      ];
    }
    if (come('try')) {
      const b = bloco("'try' statement");
      const hs = [];
      let s = null;
      let f = null;
      while (come('except')) {
        const t = eh(':') ? null : tupla();
        const n = t && come('as') ? nome() : null;
        hs.push([t, n, bloco("'except' statement")]);
      }
      if (come('else')) s = bloco("'else' statement");
      if (come('finally')) f = bloco("'finally' statement");
      if (!hs.length && !f) ruim("expected 'except' or 'finally' block");
      return [
        {
          l,
          g: function* (e) {
            let r;
            let erro = null;
            const fundo = execucao.pilha.length;
            try {
              try {
                r = yield* rodarBloco(b, e);
                if (s && !r) r = yield* rodarBloco(s, e);
              } catch (x0) {
                const x = converter(x0);
                execucao.pilha.length = fundo;
                if (!(x instanceof ErroPy)) throw x;
                const h = hs.find(
                  ([t]) =>
                    !t ||
                    (v => (v instanceof Tupla ? v.v : [v]))(t.v(e)).some(k =>
                      x.obj.cls.mro.includes(k),
                    ),
                );
                if (!h) throw x;
                if (h[1]) por(e, h[1], x.obj);
                const antes = execucao.tratando;
                execucao.tratando = x;
                try {
                  r = yield* rodarBloco(h[2], e);
                } finally {
                  execucao.tratando = antes;
                }
              }
            } catch (x) {
              erro = x;
            }
            if (f) {
              const q = yield* rodarBloco(f, e);
              if (q) return q;
            }
            if (erro) throw erro;
            return r;
          },
        },
      ];
    }
    for (const [p, m] of [
      ['elif', 0],
      ['else', 0],
      ['except', 0],
      ['finally', 0],
    ]) {
      if (eh(p)) ruim(m || undefined);
    }
    return linha();
  }
  return {
    so() {
      const x = tupla();
      if (olha().t !== 'fimlinha' && olha().t !== 'fim') ruim('f-string: invalid syntax');
      return x;
    },
    tudo() {
      const b = [];
      while (olha().t !== 'fim') b.push(...instrucao());
      return b;
    },
  };
}

export const compilar = src =>
  Analise(lexico(src.replace(/\r\n/g, '\n').replace(/^\ufeff/, ''))).tudo();
