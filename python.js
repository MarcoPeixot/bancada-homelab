// Um Python pequeno, interpretado aqui mesmo (sem eval): o bastante para aprender e escrever scripts de servidor.
// Valores: int = bigint, float = number, str = string, None = null, list = Array. O resto são as classes abaixo.
import { erro } from './arquivos.js';
import * as S from './sistema.js';

/** O programa pediu input() e não há resposta: quem chamou guarda a linha e roda de novo com a resposta. */
export class PrecisaEntrada { constructor(pergunta) { this.pergunta = pergunta; } }
class ErroPy { constructor(obj) { this.obj = obj; this.rastro = V.pilha.map(q => ({ ...q })); } }
class ErroSintaxe { constructor(texto, l, tipo = 'SyntaxError', falta = false) { Object.assign(this, { texto, l, tipo, falta }); } }
class Tupla { constructor(v) { this.v = v; } }
class Mapa { // base de dict e set
  constructor(pares = []) { this.m = new Map(); for (const [k, v] of pares) this.set(k, v); }
  set(k, v) { const h = chave(k), x = this.m.get(h); if (x) x[1] = v; else this.m.set(h, [k, v]); }
  get(k) { return this.m.get(chave(k))?.[1]; }
  has(k) { return this.m.has(chave(k)); }
  del(k) { return this.m.delete(chave(k)); }
  chaves() { return [...this.m.values()].map(x => x[0]); }
}
class Dic extends Mapa {}
class Conj extends Mapa { constructor(itens = []) { super(itens.map(k => [k, true])); } }
class Faixa { constructor(a, b, p) { Object.assign(this, { a, b, p }); } get n() { const { a, b, p } = this, t = p > 0n ? (b - a + p - 1n) / p : (a - b - p - 1n) / -p; return t > 0n ? t : 0n; } }
class Bytes { constructor(v) { this.v = v; } }
class Fun { constructor(o) { Object.assign(this, o); } }
class Nat { constructor(nome, f, liga) { Object.assign(this, { nome, f, liga }); } }
class Metodo { constructor(eu, f) { Object.assign(this, { eu, f }); } }
class Prop { constructor(f) { this.f = f; } }
class Estatico { constructor(f, classe) { Object.assign(this, { f, classe }); } }
class Classe { constructor(nome, bases = [], attrs = {}, nova) { Object.assign(this, { nome, bases, attrs: new Map(Object.entries(attrs)), nova }); this.mro = [this, ...bases.flatMap(b => b.mro)].filter((x, i, l) => l.lastIndexOf(x) === i); } }
class Obj { constructor(cls) { this.cls = cls; this.attrs = new Map(); } }
class Super { constructor(eu, cls) { Object.assign(this, { eu, cls }); } }
class Modulo { constructor(nome, attrs) { this.nome = nome; this.attrs = new Map(Object.entries(attrs)); } }
class Gerador { constructor(it) { this.it = it; } }
class Arquivo { constructor(p, modo, texto) { Object.assign(this, { p, modo, texto, i: 0, fechado: false }); } }
class Escopo { constructor(pai, classe) { this.v = new Map(); this.pai = pai; this.raiz = pai?.raiz ?? this; this.classe = classe; } }

let V = null; // a execução em andamento: contexto do shell, pilha de chamadas, saída pendente
const PASSOS = 4e6;
const nat = (nome, f) => new Nat(nome, f), I = n => BigInt(Math.trunc(n)), N = x => Number(x);

// ---- léxico
const RESERVADAS = new Set('False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield async await'.split(' '));
const OPS = ['**=', '//=', '>>=', '<<=', '...', '!=', '==', '<=', '>=', '->', ':=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '//', '<<', '>>', ...'+-*/%()[]{}<>=.,:;@&|^~'];
const FECHA = { '(': ')', '[': ']', '{': '}' };
const ESCAPE = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', a: '\x07', b: '\b', '\n': '', '0': '\0' };
const escapar = t => t.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[0-7]{2,3}|[^])/g, (tudo, k) => /^[xu]/.test(k) && k.length > 1 ? String.fromCharCode(parseInt(k.slice(1), 16)) : /^[0-7]{2,3}$/.test(k) ? String.fromCharCode(parseInt(k, 8)) : ESCAPE[k] ?? tudo);

function lexico(src, l0 = 1) {
  const toks = [], recuos = [0], abertos = []; let i = 0, l = l0, comeco = true;
  const por = (t, v, extra) => toks.push({ t, v, l, ...extra });
  while (i < src.length) {
    if (comeco && !abertos.length) {
      const m = src.slice(i).match(/^[ \t]*/)[0], n = m.replace(/\t/g, '        ').length, x = src[i + m.length];
      i += m.length; comeco = false;
      if (x === undefined) break;
      if (x !== '\n' && x !== '#') {
        if (n > recuos.at(-1)) { recuos.push(n); por('recua'); }
        while (n < recuos.at(-1)) { recuos.pop(); por('volta'); }
        if (n !== recuos.at(-1)) throw new ErroSintaxe('unindent does not match any outer indentation level', l, 'IndentationError');
      }
    }
    const c = src[i];
    if (c === '\n') { if (!abertos.length) { if (toks.length && !['fimlinha', 'recua', 'volta'].includes(toks.at(-1).t)) por('fimlinha'); comeco = true; } i++; l++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; l++; continue; }
    const resto = src.slice(i, i + 80), s = resto.match(/^([rRbBfFuU]{0,2})('''|"""|'|")/);
    if (s) {
      const [, pre, q] = s, cru = /r/i.test(pre), l1 = l; let j = i + s[0].length, t = '';
      for (; ; j++) {
        if (j >= src.length || (q.length === 1 && src[j] === '\n')) throw q.length === 3 ? new ErroSintaxe('unterminated triple-quoted string literal', l1, 'SyntaxError', true) : new ErroSintaxe('unterminated string literal', l1);
        if (src.startsWith(q, j)) break;
        if (src[j] === '\n') l++;
        t += src[j]; if (src[j] === '\\') { t += src[++j]; if (src[j] === '\n') l++; }
      }
      i = j + q.length;
      toks.push({ t: 'texto', l: l1, partes: /f/i.test(pre) ? partesF(t, cru, l1) : [cru ? t : escapar(t)], bytes: /b/i.test(pre) });
      continue;
    }
    const n = resto.match(/^(0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.?\d[\d_]*(?:\.(?!\w))?(?:[eE][+-]?\d+)?)/);
    if (n && /^[.\d]/.test(resto) && /\d/.test(n[0])) {
      const t = n[0].replace(/_/g, ''); i += n[0].length;
      if (/[A-Za-z_]/.test(src[i] ?? '')) throw new ErroSintaxe('invalid decimal literal', l);
      por('num', /^0[xXbBoO]/.test(t) || !/[.eE]/.test(t) ? BigInt(t.replace(/^0+(?=\d)/, '')) : parseFloat(t)); continue;
    }
    const w = resto.match(/^[\p{L}_][\p{L}\p{N}_]*/u);
    if (w) { por(RESERVADAS.has(w[0]) ? 'op' : 'nome', w[0]); i += w[0].length; continue; }
    const op = OPS.find(o => resto.startsWith(o));
    if (!op) throw new ErroSintaxe(`invalid character '${c}' (U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`, l);
    if (FECHA[op]) abertos.push([op, l]);
    else if (')]}'.includes(op)) { const a = abertos.pop(); if (!a) throw new ErroSintaxe(`unmatched '${op}'`, l); if (FECHA[a[0]] !== op) throw new ErroSintaxe(`closing parenthesis '${op}' does not match opening parenthesis '${a[0]}'`, l); }
    por('op', op); i += op.length;
  }
  if (abertos.length) throw new ErroSintaxe(`'${abertos.at(-1)[0]}' was never closed`, abertos.at(-1)[1], 'SyntaxError', true);
  if (toks.length && toks.at(-1).t !== 'fimlinha') por('fimlinha');
  while (recuos.pop() > 0) por('volta');
  por('fim');
  return toks;
}
/** Pedaços de uma f-string: textos e { no, conv, spec }. */
function partesF(t, cru, l) {
  const p = []; let txt = '', i = 0;
  const solta = () => { if (txt) p.push(cru ? txt : escapar(txt)); txt = ''; };
  while (i < t.length) {
    if (t[i] === '\\' && !cru) { txt += t[i] + (t[i + 1] ?? ''); i += 2; continue; }
    if ((t[i] === '{' || t[i] === '}') && t[i + 1] === t[i]) { txt += t[i]; i += 2; continue; }
    if (t[i] === '}') throw new ErroSintaxe("f-string: single '}' is not allowed", l);
    if (t[i] !== '{') { txt += t[i++]; continue; }
    solta(); let j = ++i, fundo = 0, aspa = '';
    for (; j < t.length; j++) { const c = t[j]; if (aspa) { if (c === aspa) aspa = ''; } else if (c === '"' || c === "'") aspa = c; else if ('([{'.includes(c)) fundo++; else if (fundo && ')]}'.includes(c)) fundo--; else if (!fundo && (c === '}' || c === ':' || (c === '!' && t[j + 1] !== '='))) break; }
    if (j >= t.length) throw new ErroSintaxe("f-string: expecting '}'", l);
    let fonte = t.slice(i, j), conv = '', spec = null;
    if (!fonte.trim()) throw new ErroSintaxe("f-string: valid expression required before '}'", l);
    if (/[^=!<>]=\s*$/.test(fonte)) { p.push(fonte); fonte = fonte.replace(/=\s*$/, ''); conv = 'r'; }
    if (t[j] === '!') { conv = t[j + 1]; j += 2; }
    if (t[j] === ':') { let k = ++j, f = 0; for (; k < t.length && (f || t[k] !== '}'); k++) f += t[k] === '{' ? 1 : t[k] === '}' ? -1 : 0; spec = partesF(t.slice(j, k), cru, l); j = k; if (conv === 'r') conv = ''; }
    p.push({ no: Analise(lexico(fonte, l)).so(), conv, spec }); i = j + 1;
  }
  solta(); return p;
}

// ---- análise: cada expressão vira { k, v(escopo) }, cada instrução { l, f } ou { l, g } (g pode dar yield)
const no = (k, v, extra) => ({ k, v, ...extra });
const NIVEIS = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%']];
function Analise(toks) {
  let i = 0, gera = [false];
  const olha = () => toks[i], eh = v => toks[i].t === 'op' && toks[i].v === v, come = v => eh(v) && toks[i++];
  const ruim = (m = 'invalid syntax') => { throw new ErroSintaxe(m, toks[i].l); };
  const pede = v => come(v) || ruim(v === ':' ? "expected ':'" : 'invalid syntax');
  const nome = () => toks[i].t === 'nome' ? toks[i++].v : ruim();

  function tupla(fim = []) {
    const a = estrela(); if (!eh(',')) return a.k === 'estrela' ? no('tupla', e => new Tupla(abrirItens([a], e)), { itens: [a] }) : a;
    const itens = [a]; while (come(',')) { if (olha().t === 'fimlinha' || [')', ']', '}', '=', ':', 'in', ...fim].some(eh)) break; itens.push(estrela()); }
    return no('tupla', e => new Tupla(abrirItens(itens, e)), { itens });
  }
  const estrela = () => { if (!come('*')) return expr(); const x = binario(0); return no('estrela', () => ruim("can't use starred expression here"), { x }); };
  function expr() {
    if (come('lambda')) { const p = eh(':') ? [] : params(':'); pede(':'); const c = expr(); return no('lambda', e => new Fun({ nome: '<lambda>', params: padroes(p, e), corpo: [{ l: 0, f: e2 => ({ k: 'return', v: c.v(e2) }) }], env: e, arq: V.arq })); }
    const a = ou();
    if (eh(':=') && a.k === 'nome') { i++; const x = expr(); return no('walrus', e => { const v = x.v(e); let q = e; while (q.compre) q = q.pai; por(q, a.nome, v); return v; }); }
    if (!come('if')) return a;
    const c = ou(); if (!come('else')) ruim("expected 'else' after 'if' expression"); const b = expr();
    return no('se', e => verdade(c.v(e)) ? a.v(e) : b.v(e));
  }
  function ou() { let a = e_(); while (come('or')) { const x = a, y = e_(); a = no('ou', e => { const v = x.v(e); return verdade(v) ? v : y.v(e); }); } return a; }
  function e_() { let a = nao(); while (come('and')) { const x = a, y = nao(); a = no('e', e => { const v = x.v(e); return verdade(v) ? y.v(e) : v; }); } return a; }
  function nao() { if (!come('not')) return comp(); const x = nao(); return no('nao', e => !verdade(x.v(e))); }
  function comp() {
    const a = binario(0), r = [];
    for (;;) {
      const op = ['==', '!=', '<', '>', '<=', '>=', 'in', 'is'].find(eh) ?? (eh('not') && toks[i + 1].v === 'in' ? 'not' : null); if (!op) break;
      i++; const o = op === 'not' ? (i++, 'not in') : op === 'is' && come('not') ? 'is not' : op; r.push([o, binario(0)]);
    }
    if (!r.length) return a;
    return no('comp', e => { let x = a.v(e), v = true; for (const [o, b] of r) { const y = b.v(e); v = comparar(o, x, y); if (!verdade(v)) return v; x = y; } return v; });
  }
  function binario(n) {
    if (n === NIVEIS.length) return unario();
    let a = binario(n + 1);
    for (let op; (op = NIVEIS[n].find(eh)); ) { i++; const x = a, y = binario(n + 1), o = op; a = no('bin', e => operar(o, x.v(e), y.v(e))); }
    return a;
  }
  function unario() {
    for (const op of ['-', '+', '~']) if (come(op)) { const x = unario(); return no('un', e => { const v = x.v(e), t = typeof v === 'boolean' ? BigInt(v) : v; if (t instanceof Obj && op === '-') return metodo(t, '__neg__'); if (typeof t !== 'bigint' && (typeof t !== 'number' || op === '~')) lancar('TypeError', `bad operand type for unary ${op}: '${tipoDe(v).nome}'`); return op === '-' ? -t : op === '+' ? t : ~t; }); }
    const a = sufixo(); if (!come('**')) return a; const b = unario(); return no('bin', e => operar('**', a.v(e), b.v(e)));
  }
  function argumentos(fim) {
    const a = [];
    while (!eh(fim)) {
      if (come('**')) a.push({ dd: expr() }); else if (come('*')) a.push({ d: expr() });
      else if (olha().t === 'nome' && toks[i + 1].v === '=' && toks[i + 1].t === 'op') { const n = nome(); i++; a.push({ n, x: expr() }); }
      else { const x = expr(); a.push({ x: eh('for') ? compreensao(x, 'gerador') : x }); }
      if (!come(',')) break;
    }
    pede(fim); return a;
  }
  function sufixo() {
    let a = atomo();
    for (;;) {
      const o = a;
      if (come('.')) { const n = nome(); a = no('attr', e => atributo(o.v(e), n), { o, n }); }
      else if (come('(')) {
        const args = argumentos(')'), l = toks[i - 1].l;
        a = no('chama', e => {
          const f = o.v(e), p = [], kw = {};
          for (const x of args) if (x.d) p.push(...lista(x.d.v(e))); else if (x.dd) for (const [k, v] of x.dd.v(e).m.values()) { if (Object.hasOwn(kw, k)) lancar('TypeError', `got multiple values for keyword argument '${k}'`); kw[k] = v; } else if (x.n) kw[x.n] = x.x.v(e); else p.push(x.x.v(e));
          return chamar(f, p, kw, e);
        }, { l });
      } else if (come('[')) {
        const pega = () => { let x = null; const parte = () => [':', ']', ','].some(eh) ? null : expr(); if (!eh(':')) x = estrela(); if (!eh(':')) return x; const p = [x]; while (come(':')) p.push(parte()); return no('fatia', e => ({ fatia: [0, 1, 2].map(k => p[k] ? p[k].v(e) : null) })); };
        const xs = [pega()]; let tup = false; while (come(',')) { tup = true; if (eh(']')) break; xs.push(pega()); } pede(']');
        const ix = tup ? no('tupla', e => new Tupla(xs.map(x => x.v(e)))) : xs[0];
        a = no('item', e => pegarItem(o.v(e), ix.v(e)), { o, ix });
      } else return a;
    }
  }
  function compreensao(x, tipo, valor) {
    const partes = [];
    while (eh('for') || eh('if')) if (come('for')) { const alvo = alvos(); pede('in'); partes.push({ alvo, it: ou() }); } else { i++; partes.push({ se: ouSe() }); }
    const anda = function* (e, k) { if (k === partes.length) { yield valor ? [x.v(e), valor.v(e)] : x.v(e); return; } const p = partes[k]; if (p.se) { if (verdade(p.se.v(e))) yield* anda(e, k + 1); return; } for (const v of iterar(p.it.v(e))) { passo(); atribuir(p.alvo, v, e); yield* anda(e, k + 1); } };
    return no('compreensao', e0 => { const e = new Escopo(e0); e.compre = true; const it = anda(e, 0); return tipo === 'gerador' ? new Gerador(it) : tipo === 'lista' ? [...it] : tipo === 'dic' ? new Dic([...it]) : new Conj([...it]); });
  }
  const ouSe = () => { const a = ou(); return a; };
  function alvos() { const um = () => { if (come('*')) { const x = sufixo(); return no('estrela', null, { x }); } return sufixo(); }; const a = um(); if (!eh(',')) return a; const itens = [a]; while (come(',')) { if (eh('in') || eh('=')) break; itens.push(um()); } return no('tupla', null, { itens }); }
  function atomo() {
    const t = olha();
    if (t.t === 'num') { i++; return no('const', () => t.v); }
    if (t.t === 'texto') {
      const ps = []; let b = false; while (olha().t === 'texto') { ps.push(...olha().partes); b = olha().bytes; i++; }
      if (ps.every(p => typeof p === 'string')) { const v = ps.join(''); return no('const', () => b ? new Bytes(v) : v, { doc: v }); }
      const junta = (q, e) => q.map(p => typeof p === 'string' ? p : formatar(p.conv === 'r' ? repr(p.no.v(e)) : p.conv === 's' ? str(p.no.v(e)) : p.no.v(e), p.spec ? junta(p.spec, e) : '')).join('');
      return no('fstr', e => junta(ps, e));
    }
    if (t.t === 'nome') { i++; return no('nome', e => achar(e, t.v), { nome: t.v }); }
    if (come('None')) return no('const', () => null); if (come('True')) return no('const', () => true); if (come('False')) return no('const', () => false); if (come('...')) return no('const', () => null);
    if (come('(')) {
      if (come(')')) return no('tupla', () => new Tupla([]), { itens: [] });
      if (eh('yield')) { i++; gera[gera.length - 1] = true; ruim('yield só funciona sozinho na linha, ou depois de um ='); }
      const a = estrela(); if (eh('for')) { const g = compreensao(a, 'gerador'); pede(')'); return g; }
      if (come(')')) return a.k === 'estrela' ? ruim("cannot use starred expression here") : no('grupo', a.v, { dentro: a });
      const itens = [a]; while (come(',')) { if (eh(')')) break; itens.push(estrela()); } if (!come(')')) ruim('invalid syntax. Perhaps you forgot a comma?');
      return no('tupla', e => new Tupla(abrirItens(itens, e)), { itens });
    }
    if (come('[')) {
      if (come(']')) return no('lista', () => [], { itens: [] });
      const a = estrela(); if (eh('for')) { const g = compreensao(a, 'lista'); pede(']'); return g; }
      const itens = [a]; while (come(',')) { if (eh(']')) break; itens.push(estrela()); } if (!come(']')) ruim('invalid syntax. Perhaps you forgot a comma?');
      return no('lista', e => abrirItens(itens, e), { itens });
    }
    if (come('{')) {
      if (come('}')) return no('dic', () => new Dic());
      const par = () => { if (come('**')) return { dd: binario(0) }; const k = estrela(); return come(':') ? { k, v: expr() } : { x: k }; }, a = par();
      if (eh('for')) { const g = a.k ? compreensao(a.k, 'dic', a.v) : compreensao(a.x, 'conj'); pede('}'); return g; }
      const ps = [a]; while (come(',')) { if (eh('}')) break; ps.push(par()); } if (!come('}')) ruim('invalid syntax. Perhaps you forgot a comma?');
      return a.x ? no('conj', e => new Conj(abrirItens(ps.map(p => p.x), e))) : no('dic', e => { const d = new Dic(); for (const p of ps) if (p.dd) for (const [k, v] of p.dd.v(e).m.values()) d.set(k, v); else d.set(p.k.v(e), p.v.v(e)); return d; });
    }
    if (t.t === 'recua') throw new ErroSintaxe('unexpected indent', t.l, 'IndentationError');
    return ruim();
  }
  function params(fim) {
    const p = []; let so = false;
    while (!eh(fim)) {
      if (come('**')) p.push({ n: nome(), dd: true }); else if (come('*')) { so = true; if (!eh(',')) p.push({ n: nome(), d: true }); } else if (come('/')) { /* só marca posicionais */ } else p.push({ n: nome(), so });
      if (fim === ')' && come(':')) expr();
      if (come('=')) p.at(-1).p = expr();
      if (!come(',')) break;
    }
    return p;
  }

  function bloco(oque) {
    pede(':'); const l = toks[i - 1].l;
    if (olha().t !== 'fimlinha') return linha();
    i++; if (olha().t !== 'recua') throw new ErroSintaxe(`expected an indented block after ${oque} on line ${l}`, olha().l, 'IndentationError', olha().t === 'fim');
    i++; const b = []; while (olha().t !== 'volta') b.push(...instrucao()); i++; return b;
  }
  function linha() { const b = []; do { if (olha().t === 'fimlinha') break; b.push(simples()); } while (come(';')); if (olha().t !== 'fimlinha') ruim(olha().t === 'nome' || olha().t === 'num' || olha().t === 'texto' ? b.at(-1)?.palavra === 'print' ? "Missing parentheses in call to 'print'. Did you mean print(...)?" : undefined : undefined); i++; return b; }
  const rende = () => { gera[gera.length - 1] = true; if (come('from')) { const x = expr(); return { de: x }; } return { x: olha().t === 'fimlinha' ? no('const', () => null) : tupla() }; };
  const vindo = function* (r, e) { if (r.de) { for (const v of iterar(r.de.v(e))) yield v; return null; } return (yield r.x.v(e)) ?? null; };
  function simples() {
    const l = olha().l, I_ = (f, extra) => ({ l, f, ...extra });
    if (come('pass')) return I_(() => {}); if (come('break')) return I_(() => ({ k: 'break' })); if (come('continue')) return I_(() => ({ k: 'continue' }));
    if (come('return')) { const x = olha().t === 'fimlinha' || eh(';') ? null : tupla(); return I_(e => ({ k: 'return', v: x ? x.v(e) : null })); }
    if (come('global')) { const n = [nome()]; while (come(',')) n.push(nome()); return I_(e => { for (const x of n) (e.fora ??= new Map()).set(x, e.raiz); }); }
    if (come('nonlocal')) { const n = [nome()]; while (come(',')) n.push(nome()); return I_(e => { for (const x of n) { let q = e.pai; while (q && !q.v.has(x)) q = q.pai; if (!q) lancar('NameError', `no binding for nonlocal '${x}' found`); (e.fora ??= new Map()).set(x, q); } }); }
    if (come('del')) { const a = alvos(), ts = a.k === 'tupla' ? a.itens : [a]; return I_(e => { for (const t of ts) if (t.k === 'nome') { if (!e.v.delete(t.nome)) naoAchou(t.nome); } else if (t.k === 'item') apagarItem(t.o.v(e), t.ix.v(e)); else t.o.v(e).attrs.delete(t.n); }); }
    if (come('assert')) { const x = expr(), m = come(',') ? expr() : null; return I_(e => { if (!verdade(x.v(e))) lancar('AssertionError', ...(m ? [m.v(e)] : [])); }); }
    if (come('raise')) {
      if (olha().t === 'fimlinha') return I_(() => { throw V.tratando ?? lancar('RuntimeError', 'No active exception to reraise'); });
      const x = expr(); if (come('from')) expr();
      return I_(e => { let v = x.v(e); if (v instanceof Classe) v = chamar(v, []); if (!(v instanceof Obj && v.cls.mro.includes(ERROS.BaseException))) lancar('TypeError', 'exceptions must derive from BaseException'); throw new ErroPy(v); });
    }
    if (come('import')) { const ms = []; do { let n = nome(); while (come('.')) n += '.' + nome(); ms.push([n, come('as') ? nome() : null]); } while (come(',')); return I_(e => { for (const [n, a] of ms) { const m = importar(n); por(e, a ?? n.split('.')[0], a ? m : importar(n.split('.')[0])); } }); }
    if (come('from')) {
      while (come('.')); let n = nome(); while (come('.')) n += '.' + nome(); pede('import'); const p = come('('), ns = [];
      if (!come('*')) do { if (eh(')')) break; const x = nome(); ns.push([x, come('as') ? nome() : x]); } while (come(',')); if (p) pede(')');
      return I_(e => { const m = importar(n); if (!ns.length) for (const [k, v] of m.attrs) { if (k[0] !== '_') por(e, k, v); } for (const [x, a] of ns) { if (!m.attrs.has(x)) lancar('ImportError', `cannot import name '${x}' from '${n}'`); por(e, a, m.attrs.get(x)); } });
    }
    if (come('yield')) { const r = rende(); return { l, g: function* (e) { yield* vindo(r, e); } }; }
    const palavra = olha().t === 'nome' && olha().v, a = tupla();
    const aug = ['+=', '-=', '*=', '/=', '//=', '%=', '**=', '|=', '&=', '^=', '<<=', '>>='].find(eh);
    if (aug) {
      i++; const x = tupla(), op = aug.slice(0, -1);
      return I_(e => {
        if (a.k === 'nome') { const dono = e.fora?.get(a.nome) ?? e; if (dono !== e.raiz && !dono.compre && !dono.v.has(a.nome) && !dono.classe) { achar(e, a.nome); lancar('UnboundLocalError', `cannot access local variable '${a.nome}' where it is not associated with a value`); } }
        const antes = a.v(e), y = x.v(e);
        if (Array.isArray(antes) && op === '+') { antes.push(...lista(y)); return; }
        atribuir(a, operar(op, antes, y), e);
      });
    }
    if (come(':')) { expr(); if (!eh('=')) return I_(() => {}); }
    if (!eh('=')) return I_(e => { const v = a.v(e); if (V.mostrar && e === V.mostrar && v !== null) { por(e, '_', v); escrever(repr(v) + '\n'); } }, { palavra, doc: a.doc });
    const ts = [a]; let rend = null, x = null;
    while (come('=')) { if (come('yield')) { rend = rende(); break; } const y = tupla(); if (eh('=')) ts.push(y); else x = y; }
    for (const t of ts) if (!valido(t)) ruim(t.k === 'chama' ? "cannot assign to function call here. Maybe you meant '==' instead of '='?" : t.k === 'const' ? "cannot assign to literal here. Maybe you meant '==' instead of '='?" : 'cannot assign to expression');
    if (rend) return { l, g: function* (e) { const v = yield* vindo(rend, e); for (const t of ts) atribuir(t, v, e); } };
    return I_(e => { const v = x.v(e); for (const t of ts) atribuir(t, v, e); });
  }
  const valido = t => ['nome', 'attr', 'item'].includes(t.k) || (['tupla', 'lista'].includes(t.k) && t.itens?.every(valido)) || (t.k === 'estrela' && valido(t.x)) || (t.k === 'grupo' && valido(t.dentro));

  function funcao(decs) {
    const l = olha().l, n = nome(); pede('('); const p = params(')'); pede(')'); if (come('->')) expr();
    gera.push(false); const corpo = bloco('function definition'), g = gera.pop();
    return { l, f: e => { let f = new Fun({ nome: n, params: padroes(p, e), corpo, env: e.classe ? e.pai : e, gera: g, classe: e.classe, doc: corpo[0]?.doc, arq: V.arq }); for (const d of decs.toReversed()) f = chamar(d.v(e), [f]); por(e, n, f); } };
  }
  function instrucao() {
    const t = olha(), l = t.l;
    if (t.t === 'fimlinha') { i++; return []; }
    if (t.t === 'recua') throw new ErroSintaxe('unexpected indent', l, 'IndentationError');
    const decs = []; while (come('@')) { decs.push(expr()); if (olha().t === 'fimlinha') i++; }
    if (eh('async') || eh('await')) ruim('async e await ainda não estão no simulador');
    if (come('def')) return [funcao(decs)];
    if (come('class')) {
      const n = nome(), bs = come('(') ? argumentos(')').filter(x => !x.n).map(x => x.x) : [], corpo = bloco('class definition');
      return [{ l, g: function* (e) { const c = new Classe(n, bs.length ? bs.map(b => b.v(e)) : [TIPOS.object]), q = new Escopo(e, c); yield* rodarBloco(corpo, q); for (const [k, v] of q.v) c.attrs.set(k, v); if (corpo[0]?.doc) c.attrs.set('__doc__', corpo[0].doc); let r = c; for (const d of decs.toReversed()) r = chamar(d.v(e), [r]); por(e, n, r); } }];
    }
    if (decs.length) ruim();
    if (come('if')) {
      const rs = [[expr(), bloco("'if' statement")]]; let s = null; while (come('elif')) rs.push([expr(), bloco("'elif' statement")]); if (come('else')) s = bloco("'else' statement");
      return [{ l, g: function* (e) { for (const [c, b] of rs) if (verdade(c.v(e))) return yield* rodarBloco(b, e); if (s) return yield* rodarBloco(s, e); } }];
    }
    if (come('while')) {
      const c = expr(), b = bloco("'while' statement"), s = come('else') ? bloco("'else' statement") : null;
      return [{ l, g: function* (e) { while (verdade(c.v(e))) { passo(); const r = yield* rodarBloco(b, e); if (r?.k === 'break') return; if (r?.k === 'return') return r; } if (s) return yield* rodarBloco(s, e); } }];
    }
    if (come('for')) {
      const a = alvos(); pede('in'); const x = tupla(), b = bloco("'for' statement"), s = come('else') ? bloco("'else' statement") : null;
      return [{ l, g: function* (e) { for (const v of iterar(x.v(e))) { passo(); atribuir(a, v, e); const r = yield* rodarBloco(b, e); if (r?.k === 'break') return; if (r?.k === 'return') return r; } if (s) return yield* rodarBloco(s, e); } }];
    }
    if (come('with')) {
      const ws = [], par = eh('(') && (() => { let f = 0, k = i; do { f += '([{'.includes(toks[k].v) && toks[k].t === 'op' ? 1 : ')]}'.includes(toks[k].v) && toks[k].t === 'op' ? -1 : 0; k++; } while (f); return toks[k].v === ':'; })();
      if (par) i++; do { if (eh(')')) break; ws.push([expr(), come('as') ? sufixo() : null]); } while (come(',')); if (par) pede(')');
      const b = bloco("'with' statement");
      return [{ l, g: function* (e) {
        const abertos = [];
        try { for (const [x, a] of ws) { const o = x.v(e), v = chamar(atributo(o, '__enter__'), []); abertos.push(o); if (a) atribuir(a, v, e); } const r = yield* rodarBloco(b, e); for (const o of abertos.toReversed()) chamar(atributo(o, '__exit__'), [null, null, null]); abertos.length = 0; return r; }
        catch (x) { for (const o of abertos.toReversed()) if (verdade(chamar(atributo(o, '__exit__'), x instanceof ErroPy ? [x.obj.cls, x.obj, null] : [null, null, null]))) return; throw x; }
      } }];
    }
    if (come('try')) {
      const b = bloco("'try' statement"), hs = []; let s = null, f = null;
      while (come('except')) { const t = eh(':') ? null : tupla(), n = t && come('as') ? nome() : null; hs.push([t, n, bloco("'except' statement")]); } if (come('else')) s = bloco("'else' statement"); if (come('finally')) f = bloco("'finally' statement");
      if (!hs.length && !f) ruim("expected 'except' or 'finally' block");
      return [{ l, g: function* (e) {
        let r, erro = null;
        const fundo = V.pilha.length;
        try {
          try { r = yield* rodarBloco(b, e); if (s && !r) r = yield* rodarBloco(s, e); }
          catch (x0) {
            const x = converter(x0); V.pilha.length = fundo;
            if (!(x instanceof ErroPy)) throw x;
            const h = hs.find(([t]) => !t || (v => v instanceof Tupla ? v.v : [v])(t.v(e)).some(k => x.obj.cls.mro.includes(k))); if (!h) throw x;
            if (h[1]) por(e, h[1], x.obj); const antes = V.tratando; V.tratando = x; try { r = yield* rodarBloco(h[2], e); } finally { V.tratando = antes; }
          }
        } catch (x) { erro = x; }
        if (f) { const q = yield* rodarBloco(f, e); if (q) return q; }
        if (erro) throw erro; return r;
      } }];
    }
    for (const [p, m] of [['elif', 0], ['else', 0], ['except', 0], ['finally', 0]]) if (eh(p)) ruim(m || undefined);
    return linha();
  }
  return {
    so() { const x = tupla(); if (olha().t !== 'fimlinha' && olha().t !== 'fim') ruim('f-string: invalid syntax'); return x; },
    tudo() { const b = []; while (olha().t !== 'fim') b.push(...instrucao()); return b; },
  };
}

// ---- execução
const passo = () => { if (++V.passos > PASSOS) { V.infinito = true; lancar('KeyboardInterrupt'); } };
function* rodarBloco(b, e) {
  for (const x of b) { passo(); V.pilha.at(-1).l = x.l || V.pilha.at(-1).l; const r = x.f ? x.f(e) : yield* x.g(e); if (r) return r; }
}
const escoar = it => { let r; do r = it.next(); while (!r.done); return r.value; };
const abrirItens = (itens, e) => itens.flatMap(x => x.k === 'estrela' ? lista(x.x.v(e)) : [x.v(e)]);
const padroes = (p, e) => p.map(x => ({ ...x, v: x.p ? x.p.v(e) : undefined }));
const por = (e, n, v) => { (e.fora?.get(n) ?? e).v.set(n, v); };
function achar(e, n) { const f = e.fora?.get(n); if (f?.v.has(n)) return f.v.get(n); for (let q = e; q; q = q.pai) if (q.v.has(n)) return q.v.get(n); return Object.hasOwn(BASE, n) ? BASE[n] : naoAchou(n); }
function naoAchou(n) { lancar('NameError', `name '${n}' is not defined${['math', 'os', 'sys', 'json', 'random', 'time', 'datetime', 're', 'subprocess'].includes(n) ? `. Did you forget to import '${n}'?` : ''}`); }
function atribuir(a, v, e) {
  if (a.k === 'nome') return por(e, a.nome, v);
  if (a.k === 'grupo') return atribuir(a.dentro, v, e);
  if (a.k === 'attr') { const o = a.o.v(e); if (!o?.attrs) lancar('AttributeError', `'${tipoDe(o).nome}' object has no attribute '${a.n}'`); o.attrs.set(a.n, v); return; }
  if (a.k === 'item') return porItem(a.o.v(e), a.ix.v(e), v);
  const xs = lista(v, 'unpack'), n = a.itens.length, s = a.itens.findIndex(x => x.k === 'estrela');
  if (s < 0 ? xs.length !== n : xs.length < n - 1) lancar('ValueError', xs.length < n ? `not enough values to unpack (expected ${n}, got ${xs.length})` : `too many values to unpack (expected ${n})`);
  a.itens.forEach((x, k) => k === s ? atribuir(x.x, xs.slice(k, xs.length - (n - 1 - k)), e) : atribuir(x, xs[s >= 0 && k > s ? xs.length - (n - k) : k], e));
}
function lancar(tipo, ...args) { const o = new Obj(ERROS[tipo]); o.attrs.set('args', new Tupla(args)); throw new ErroPy(o); }
/** Estouro de pilha ou de memória do JavaScript vira o erro que o Python daria. */
function converter(x) {
  if (!(x instanceof RangeError)) return x;
  V.pilha.length = Math.min(V.pilha.length, 4);
  try { return lancar(/BigInt|length|count/i.test(x.message) ? 'MemoryError' : 'RecursionError', ...(/BigInt|length|count/i.test(x.message) ? [] : ['maximum recursion depth exceeded'])); } catch (e) { return e; }
}
const metodo = (o, n, ...a) => chamar(atributo(o, n), a);
const temMetodo = (o, n) => o instanceof Obj && o.cls.mro.some(c => c.attrs.has(n));

export function chamar(f, args, kw = {}, e) {
  if (f instanceof Nat) return f.f(args, kw, e) ?? null;
  if (f instanceof Metodo) return chamar(f.f, [f.eu, ...args], kw, e);
  if (f instanceof Classe) {
    if (f.nova) return f.nova(args, kw);
    const o = new Obj(f), ini = f.mro.find(c => c.attrs.has('__init__'));
    if (f.mro.includes(ERROS.BaseException)) o.attrs.set('args', new Tupla(args));
    if (ini) chamar(ini.attrs.get('__init__'), [o, ...args], kw); else if (args.length && !f.mro.includes(ERROS.BaseException)) lancar('TypeError', `${f.nome}() takes no arguments`);
    return o;
  }
  if (temMetodo(f, '__call__')) return chamar(atributo(f, '__call__'), args, kw);
  if (!(f instanceof Fun)) lancar('TypeError', `'${tipoDe(f).nome}' object is not callable`);
  const q = new Escopo(f.env), resto = { ...kw }, pos = f.params.filter(p => !p.d && !p.dd && !p.so); let faltam = [];
  if (args.length > pos.length && !f.params.some(p => p.d)) lancar('TypeError', `${f.nome}() takes ${pos.length} positional argument${pos.length === 1 ? '' : 's'} but ${args.length} ${args.length === 1 ? 'was' : 'were'} given`);
  for (const p of f.params) {
    if (p.d) { q.v.set(p.n, new Tupla(args.slice(pos.length))); continue; } if (p.dd) { q.v.set(p.n, new Dic(Object.entries(resto))); for (const k in resto) delete resto[k]; continue; }
    const k = p.so ? -1 : pos.indexOf(p);
    if (k >= 0 && k < args.length) { if (Object.hasOwn(resto, p.n)) lancar('TypeError', `${f.nome}() got multiple values for argument '${p.n}'`); q.v.set(p.n, args[k]); }
    else if (Object.hasOwn(resto, p.n)) { q.v.set(p.n, resto[p.n]); delete resto[p.n]; } else if (p.v !== undefined) q.v.set(p.n, p.v); else faltam.push(`'${p.n}'`);
  }
  if (Object.keys(resto).length) lancar('TypeError', `${f.nome}() got an unexpected keyword argument '${Object.keys(resto)[0]}'`);
  if (faltam.length) lancar('TypeError', `${f.nome}() missing ${faltam.length} required positional argument${faltam.length > 1 ? 's' : ''}: ${faltam.join(' and ')}`);
  if (V.pilha.length > 990) lancar('RecursionError', 'maximum recursion depth exceeded');
  if (f.gera) return new Gerador(rodarBloco(f.corpo, q));
  V.pilha.push({ nome: f.nome, l: 0, f, eu: args[0], arq: f.arq });
  const r = escoar(rodarBloco(f.corpo, q)); // quando dá erro, a pilha fica como estava para o traceback; quem trata o erro acerta o tamanho
  V.pilha.pop();
  return r?.k === 'return' ? r.v : null;
}

// ---- objetos
const TIPOS = {}, ERROS = {};
const tipoDe = v => v === null ? TIPOS.NoneType : typeof v === 'bigint' ? TIPOS.int : typeof v === 'number' ? TIPOS.float : typeof v === 'string' ? TIPOS.str : typeof v === 'boolean' ? TIPOS.bool : Array.isArray(v) ? TIPOS.list : v instanceof Obj ? v.cls : v instanceof Dic ? TIPOS.dict : v instanceof Conj ? TIPOS.set : v instanceof Tupla ? TIPOS.tuple : v instanceof Faixa ? TIPOS.range : v instanceof Bytes ? TIPOS.bytes : v instanceof Classe ? TIPOS.type : v instanceof Gerador ? TIPOS.generator : v instanceof Modulo ? TIPOS.module : v instanceof Arquivo ? TIPOS.TextIOWrapper : v instanceof Fun ? TIPOS.function : v instanceof Metodo ? TIPOS.method : TIPOS.builtin_function_or_method;
function chave(k) {
  if (typeof k === 'string') return 's' + k; if (k === null) return 'N'; if (typeof k === 'bigint' || typeof k === 'boolean' || typeof k === 'number') return 'n' + Number(k);
  if (k instanceof Tupla) return 't' + k.v.map(chave).join('\u0001'); if (Array.isArray(k) || k instanceof Mapa) lancar('TypeError', `unhashable type: '${tipoDe(k).nome}'`);
  return 'o' + ident(k);
}
const IDS = new WeakMap(); let ultimo = 0; const ident = o => { if (!IDS.has(o)) IDS.set(o, ++ultimo); return IDS.get(o); };
const verdade = v => v === null || v === false || v === '' || v === 0 || v === 0n ? false : Array.isArray(v) ? v.length > 0 : v instanceof Mapa ? v.m.size > 0 : v instanceof Tupla || v instanceof Bytes ? v.v.length > 0 : v instanceof Faixa ? v.n > 0n : temMetodo(v, '__bool__') ? metodo(v, '__bool__') : temMetodo(v, '__len__') ? metodo(v, '__len__') !== 0n : true;
function* iterar(v) {
  if (typeof v === 'string') { yield* v; return; } if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) yield v[i]; return; } if (v instanceof Tupla) { yield* v.v; return; } if (v instanceof Mapa) { yield* v.chaves(); return; }
  if (v instanceof Faixa) { for (let x = v.a, k = v.n; k > 0n; k--, x += v.p) yield x; return; } if (v instanceof Gerador) { for (let r; !(r = v.it.next()).done;) yield r.value; return; } if (v instanceof Bytes) { for (const c of v.v) yield I(c.charCodeAt(0)); return; }
  if (v instanceof Arquivo) { for (let l; (l = lerLinha(v));) yield l; return; }
  if (temMetodo(v, '__iter__')) { const it = metodo(v, '__iter__'); if (!temMetodo(it, '__next__')) { yield* iterar(it); return; } for (;;) { let x; try { x = metodo(it, '__next__'); } catch (e) { if (e instanceof ErroPy && e.obj.cls === ERROS.StopIteration) { V.pilha.length = Math.min(V.pilha.length, e.rastro.length - 1) || 1; return; } throw e; } yield x; } }
  lancar('TypeError', `'${tipoDe(v).nome}' object is not iterable`);
}
function lista(v, uso) { if (uso && !Array.isArray(v) && !(v instanceof Tupla) && [null, true, false].includes(v) || typeof v === 'bigint' || typeof v === 'number') lancar('TypeError', uso ? `cannot unpack non-iterable ${tipoDe(v).nome} object` : `'${tipoDe(v).nome}' object is not iterable`); return Array.isArray(v) ? v : [...iterar(v)]; }

function atributo(o, n) {
  if (o instanceof Obj || o instanceof Super) {
    const eu = o instanceof Super ? o.eu : o, mro = o instanceof Super ? eu.cls.mro.slice(eu.cls.mro.indexOf(o.cls) + 1) : eu.cls.mro;
    if (o instanceof Obj && o.attrs.has(n)) return o.attrs.get(n);
    const c = mro.find(x => x.attrs.has(n)); if (c) return ligar(c.attrs.get(n), eu, eu.cls);
    if (n === '__init__') return nat(n, () => null); if (n === '__class__') return eu.cls; if (n === '__dict__') return new Dic([...eu.attrs]); if (n === '__str__') return nat(n, () => str(eu)); if (n === '__repr__') return nat(n, () => repr(eu));
    lancar('AttributeError', `'${eu.cls.nome}' object has no attribute '${n}'`);
  }
  if (o instanceof Classe) { const c = o.mro.find(x => x.attrs.has(n)); if (c) { const v = c.attrs.get(n); return v instanceof Estatico ? v.classe ? new Metodo(o, v.f) : v.f : v; } if (n === '__name__') return o.nome; const m = METODOS[o.nome]?.[n]; if (m) return nat(n, ([eu, ...a], kw) => m(eu, a, kw)); lancar('AttributeError', `type object '${o.nome}' has no attribute '${n}'`); }
  if (o instanceof Modulo) { if (o.attrs.has(n)) return o.attrs.get(n); lancar('AttributeError', `module '${o.nome}' has no attribute '${n}'`); }
  if (n === '__name__' && (o instanceof Fun || o instanceof Nat)) return o.nome; if (n === '__doc__') return o?.doc ?? null; if (n === '__class__') return tipoDe(o);
  const m = METODOS[tipoDe(o).nome]?.[n]; if (m) return nat(n, (a, kw) => m(o, a, kw));
  lancar('AttributeError', `'${tipoDe(o).nome}' object has no attribute '${n}'`);
}
const ligar = (v, eu, cls) => v instanceof Fun || (v instanceof Nat && v.liga) ? new Metodo(eu, v) : v instanceof Prop ? chamar(v.f, [eu]) : v instanceof Estatico ? v.classe ? new Metodo(cls, v.f) : v.f : v;

const indice = (i, n, nome) => { if (typeof i === 'boolean') i = BigInt(i); if (typeof i !== 'bigint') lancar('TypeError', nome === 'string' ? `string indices must be integers, not '${tipoDe(i).nome}'` : `${nome} indices must be integers or slices, not ${tipoDe(i).nome}`); const k = Number(i) + (i < 0n ? n : 0); if (k < 0 || k >= n) lancar('IndexError', `${nome === 'string' ? 'string' : nome} index out of range`); return k; };
function fatiar(xs, [a, b, p]) { const n = xs.length, s = p === null ? 1 : N(p), lim = (x, d) => x === null ? d : Math.max(s < 0 ? -1 : 0, Math.min(s < 0 ? n - 1 : n, N(x) + (x < 0n ? n : 0))); if (!s) lancar('ValueError', 'slice step cannot be zero'); const r = []; for (let i = lim(a, s < 0 ? n - 1 : 0), f = lim(b, s < 0 ? -1 : n); s > 0 ? i < f : i > f; i += s) r.push(xs[i]); return r; }
function pegarItem(o, i) {
  if (o instanceof Dic) { const v = o.get(i); if (v !== undefined) return v; if (o.padrao) { const d = chamar(o.padrao, []); if (!o.conta) o.set(i, d); return d; } lancar('KeyError', i); }
  if (temMetodo(o, '__getitem__')) return metodo(o, '__getitem__', i);
  if (o?.vista) lancar('TypeError', `'${o.vista}' object is not subscriptable`);
  const xs = Array.isArray(o) ? o : o instanceof Tupla ? o.v : typeof o === 'string' ? [...o] : o instanceof Faixa ? lista(o) : o instanceof Bytes ? [...o.v] : lancar('TypeError', `'${tipoDe(o).nome}' object is not subscriptable`);
  if (i?.fatia) { const r = fatiar(xs, i.fatia); return typeof o === 'string' ? r.join('') : o instanceof Tupla ? new Tupla(r) : o instanceof Bytes ? new Bytes(r.join('')) : r; }
  const v = xs[indice(i, xs.length, typeof o === 'string' ? 'string' : tipoDe(o).nome)]; return o instanceof Bytes ? I(v.charCodeAt(0)) : v;
}
function porItem(o, i, v) {
  if (o instanceof Dic) return o.set(i, v); if (temMetodo(o, '__setitem__')) return metodo(o, '__setitem__', i, v);
  if (!Array.isArray(o)) lancar('TypeError', `'${tipoDe(o).nome}' object does not support item assignment`);
  if (i?.fatia) { const [a, b] = i.fatia.map((x, k) => x === null ? [0, o.length][k] : Math.max(0, N(x) + (x < 0n ? o.length : 0))); o.splice(a, Math.max(0, b - a), ...lista(v)); return; }
  if (typeof i === 'bigint' && (Number(i) >= o.length || Number(i) < -o.length)) lancar('IndexError', 'list assignment index out of range'); o[indice(i, o.length, 'list')] = v;
}
function apagarItem(o, i) { if (o instanceof Dic) { if (!o.del(i)) lancar('KeyError', i); } else if (Array.isArray(o)) { if (i?.fatia) { const f = new Set(fatiar([...o.keys()], i.fatia)); const r = o.filter((_, k) => !f.has(k)); o.length = 0; o.push(...r); } else o.splice(indice(i, o.length, 'list'), 1); } else lancar('TypeError', `'${tipoDe(o).nome}' object doesn't support item deletion`); }

const NUM = v => typeof v === 'bigint' || typeof v === 'number' || typeof v === 'boolean';
const DUNDER = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'truediv', '//': 'floordiv', '%': 'mod', '**': 'pow', '|': 'or', '&': 'and', '^': 'xor' };
const repetir = (n, tam) => { const k = Math.max(0, N(n)); if (k * tam > 2e7) lancar('MemoryError'); return k; };
function operar(op, a, b) {
  passo();
  if (NUM(a) && NUM(b)) {
    if (typeof a === 'boolean') a = BigInt(a); if (typeof b === 'boolean') b = BigInt(b);
    if (typeof a === 'bigint' && typeof b === 'bigint') switch (op) {
      case '+': return a + b; case '-': return a - b; case '*': return a * b; case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; case '>>': return a >> b;
      case '/': if (!b) lancar('ZeroDivisionError', 'division by zero'); return N(a) / N(b);
      case '//': if (!b) lancar('ZeroDivisionError', 'integer division or modulo by zero'); { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; }
      case '%': if (!b) lancar('ZeroDivisionError', 'integer modulo by zero'); { const r = a % b; return r !== 0n && (r < 0n) !== (b < 0n) ? r + b : r; }
      case '**': if (b < 0n) return N(a) ** N(b); if (N(b) * a.toString(2).length > 4e6) lancar('MemoryError'); return a ** b;
    }
    const x = N(a), y = N(b);
    switch (op) {
      case '+': return x + y; case '-': return x - y; case '*': return x * y; case '**': return x ** y;
      case '/': if (!y) lancar('ZeroDivisionError', 'float division by zero'); return x / y; case '//': if (!y) lancar('ZeroDivisionError', 'float floor division by zero'); return Math.floor(x / y); case '%': if (!y) lancar('ZeroDivisionError', 'float modulo'); return x - y * Math.floor(x / y);
    }
  }
  if (op === '+') { if (typeof a === 'string' && typeof b === 'string') return a + b; if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b]; if (a instanceof Tupla && b instanceof Tupla) return new Tupla([...a.v, ...b.v]); if (a instanceof Bytes && b instanceof Bytes) return new Bytes(a.v + b.v); }
  if (op === '*') { if (typeof b !== 'bigint' && typeof a === 'bigint') [a, b] = [b, a]; if (typeof b === 'bigint') { if (typeof a === 'string') return a.repeat(repetir(b, a.length)); if (Array.isArray(a) || a instanceof Tupla) { const x = a.v ?? a, r = Array.from({ length: repetir(b, x.length) }, () => x).flat(); return a.v ? new Tupla(r) : r; } } }
  if (op === '%' && typeof a === 'string') return porcento(a, b);
  if (a instanceof Conj && b instanceof Conj) { const x = a.chaves(), y = b.chaves(); if (op === '|') return new Conj([...x, ...y]); if (op === '&') return new Conj(x.filter(k => b.has(k))); if (op === '-') return new Conj(x.filter(k => !b.has(k))); if (op === '^') return new Conj([...x.filter(k => !b.has(k)), ...y.filter(k => !a.has(k))]); }
  if (op === '|' && a instanceof Dic && b instanceof Dic) return new Dic([...a.m.values(), ...b.m.values()]);
  if (temMetodo(a, `__${DUNDER[op]}__`)) return metodo(a, `__${DUNDER[op]}__`, b); if (temMetodo(b, `__r${DUNDER[op]}__`)) return metodo(b, `__r${DUNDER[op]}__`, a);
  const [x, y] = [tipoDe(a).nome, tipoDe(b).nome];
  if (op === '+' && typeof a === 'string') lancar('TypeError', `can only concatenate str (not "${y}") to str`); if (op === '+' && Array.isArray(a)) lancar('TypeError', `can only concatenate list (not "${y}") to list`);
  if (op === '*' && (typeof a === 'string' || Array.isArray(a))) lancar('TypeError', `can't multiply sequence by non-int of type '${y}'`);
  lancar('TypeError', `unsupported operand type(s) for ${op}: '${x}' and '${y}'`);
}
function igual(a, b) {
  if (NUM(a) && NUM(b)) return a == b; // bigint e number comparam direto // eslint-disable-line eqeqeq
  if (a === b) return true; if (temMetodo(a, '__eq__')) return verdade(metodo(a, '__eq__', b)); if (temMetodo(b, '__eq__')) return verdade(metodo(b, '__eq__', a));
  const xs = Array.isArray(a) && Array.isArray(b) ? [a, b] : a instanceof Tupla && b instanceof Tupla ? [a.v, b.v] : null; if (xs) return xs[0].length === xs[1].length && xs[0].every((x, i) => igual(x, xs[1][i]));
  if (a instanceof Bytes && b instanceof Bytes) return a.v === b.v; if (a instanceof Mapa && b instanceof Mapa && a.constructor === b.constructor) return a.m.size === b.m.size && [...a.m.values()].every(([k, v]) => b.has(k) && igual(v, b.get(k)));
  return a instanceof Faixa && b instanceof Faixa && a.a === b.a && a.b === b.b && a.p === b.p;
}
/** Negativo, zero ou positivo, como na ordenação. */
function ordem(a, b, op = '<') {
  if (NUM(a) && NUM(b)) return a < b ? -1 : a > b ? 1 : 0; if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  const x = Array.isArray(a) && Array.isArray(b) ? [a, b] : a instanceof Tupla && b instanceof Tupla ? [a.v, b.v] : null; if (x) { for (let i = 0; i < Math.min(x[0].length, x[1].length); i++) if (!igual(x[0][i], x[1][i])) return ordem(x[0][i], x[1][i], op); return x[0].length - x[1].length; }
  if (temMetodo(a, '__lt__')) return verdade(metodo(a, '__lt__', b)) ? -1 : igual(a, b) ? 0 : 1; if (temMetodo(b, '__lt__')) return verdade(metodo(b, '__lt__', a)) ? 1 : igual(a, b) ? 0 : -1;
  lancar('TypeError', `'${op}' not supported between instances of '${tipoDe(a).nome}' and '${tipoDe(b).nome}'`);
}
function contem(b, a) { if (typeof b === 'string') { if (typeof a !== 'string') lancar('TypeError', `'in <string>' requires string as left operand, not ${tipoDe(a).nome}`); return b.includes(a); } if (b instanceof Mapa) return b.has(a); if (temMetodo(b, '__contains__')) return verdade(metodo(b, '__contains__', a)); if (b instanceof Faixa && typeof a === 'bigint') return (a - b.a) % b.p === 0n && (b.p > 0n ? a >= b.a && a < b.b : a <= b.a && a > b.b); for (const x of iterar(b)) if (igual(x, a)) return true; return false; }
function comparar(op, a, b) {
  switch (op) {
    case '==': return igual(a, b); case '!=': return !igual(a, b); case 'in': return contem(b, a); case 'not in': return !contem(b, a); case 'is': return a === b; case 'is not': return a !== b;
  }
  if (a instanceof Conj && b instanceof Conj) { const s = a.chaves().every(k => b.has(k)), t = b.chaves().every(k => a.has(k)); return op === '<=' ? s : op === '>=' ? t : op === '<' ? s && !t : t && !s; }
  const o = ordem(a, b, op); return op === '<' ? o < 0 : op === '>' ? o > 0 : op === '<=' ? o <= 0 : o >= 0;
}

// ---- texto
function flutuante(v) { if (!Number.isFinite(v)) return Number.isNaN(v) ? 'nan' : v < 0 ? '-inf' : 'inf'; if (Object.is(v, -0)) return '-0.0'; const a = Math.abs(v); if (a && (a >= 1e16 || a < 1e-4)) return v.toExponential().replace(/e([+-])(\d)$/, 'e$10$2'); return Number.isInteger(v) ? v + '.0' : String(v); }
export function repr(v, fundo = 0) {
  if (fundo > 20) return '...'; const r = x => repr(x, fundo + 1);
  if (v === null) return 'None'; if (v === true) return 'True'; if (v === false) return 'False'; if (typeof v === 'bigint') return String(v); if (typeof v === 'number') return flutuante(v);
  if (typeof v === 'string') { const q = v.includes("'") && !v.includes('"') ? '"' : "'"; return q + v.replace(/[\\\n\t\r\x00-\x1f\x7f]/g, c => ({ '\\': '\\\\', '\n': '\\n', '\t': '\\t', '\r': '\\r' })[c] ?? '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0')).replaceAll(q, '\\' + q) + q; }
  if (Array.isArray(v)) { const t = `[${v.map(r).join(', ')}]`; return v.vista ? `${v.vista}(${t})` : t; } if (v instanceof Tupla) return v.v.length === 1 ? `(${r(v.v[0])},)` : `(${v.v.map(r).join(', ')})`;
  if (v instanceof Dic) { const t = `{${[...v.m.values()].map(([k, x]) => `${r(k)}: ${r(x)}`).join(', ')}}`; return v.conta ? v.m.size ? `Counter(${repr(new Dic([...v.m.values()].sort((a, b) => N(b[1]) - N(a[1]))))})` : 'Counter()' : v.padrao ? `defaultdict(${r(v.padrao)}, ${t})` : t; }
  if (v instanceof Conj) return v.m.size ? `{${v.chaves().map(r).join(', ')}}` : 'set()'; if (v instanceof Faixa) return `range(${v.a}, ${v.b}${v.p === 1n ? '' : `, ${v.p}`})`; if (v instanceof Bytes) return 'b' + repr(v.v);
  if (v instanceof Obj) { if (temMetodo(v, '__repr__')) return metodo(v, '__repr__'); if (v.cls.mro.includes(ERROS.BaseException)) return `${v.cls.nome}(${v.attrs.get('args').v.map(r).join(', ')})`; }
  if (v instanceof Classe) return `<class '${v.attrs.has('__init__') || !v.nova && !ERROS[v.nome] ? '__main__.' : ''}${v.nome}'>`; if (v instanceof Modulo) return `<module '${v.nome}'>`; if (v instanceof Nat) return `<built-in function ${v.nome}>`;
  const onde = '0x7f' + (ident(v) * 4112 + 0x3a10c40).toString(16).padStart(10, '0'); return v instanceof Fun ? `<function ${v.nome} at ${onde}>` : v instanceof Arquivo ? `<_io.TextIOWrapper name='${v.p}' mode='${v.modo}' encoding='UTF-8'>` : v instanceof Gerador ? `<generator object at ${onde}>` : v instanceof Metodo ? `<bound method ${v.f.nome}>` : `<__main__.${tipoDe(v).nome} object at ${onde}>`;
}
export function str(v) {
  if (typeof v === 'string') return v;
  if (v instanceof Obj) { if (temMetodo(v, '__str__')) return metodo(v, '__str__'); if (v.cls.mro.includes(ERROS.BaseException) && !temMetodo(v, '__repr__')) { const a = v.attrs.get('args').v; return !a.length ? '' : a.length === 1 ? v.cls === ERROS.KeyError ? repr(a[0]) : str(a[0]) : repr(new Tupla(a)); } }
  return repr(v);
}
const milhar = (t, s) => t.replace(/^(-?\d+)/, x => x.replace(/\B(?=(\d{3})+(?!\d))/g, s));
/** toFixed com o empate indo para o par, sinal no zero e infinito como no Python. */
function fixo(x, p) { if (!Number.isFinite(x)) return flutuante(x); let t = Math.abs(x) >= 1e21 ? BigInt(x).toString() + (p ? '.' + '0'.repeat(p) : '') : x.toFixed(p); if (p < 15 && /^50*$/.test(Math.abs(x).toFixed(p + 40).slice(-40))) { const b = Math.floor(Math.abs(x) * 10 ** p), y = (b + b % 2) / 10 ** p; t = (x < 0 ? '-' : '') + y.toFixed(p); } return Object.is(x, -0) ? '-' + t : t; }
const expo = (x, p) => Number.isFinite(x) ? (Object.is(x, -0) ? '-' : '') + x.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2') : flutuante(x);
function geral(x, p) { if (!Number.isFinite(x) || !x) return Object.is(x, -0) ? '-0' : x ? flutuante(x) : '0'; const e = +x.toExponential(p - 1).split('e')[1]; return e < -4 || e >= p ? expo(+x.toPrecision(p), undefined) : String(+x.toPrecision(p)); }
function formatar(v, spec) {
  if (temMetodo(v, '__format__')) return metodo(v, '__format__', spec); if (!spec) return str(v);
  const m = spec.match(/^(?:(.)?([<>=^]))?([+ -])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/s); if (!m) lancar('ValueError', `Invalid format specifier '${spec}' for object of type '${tipoDe(v).nome}'`);
  let [, enche = m[5] ? '0' : ' ', lado = NUM(v) ? m[5] ? '=' : '>' : '<', sinal, alt, , larg = 0, sep, prec, tipo = ''] = m, t;
  if (NUM(v)) {
    if (typeof v === 'boolean') v = BigInt(v); if (tipo === 's') lancar('ValueError', `Unknown format code 's' for object of type '${tipoDe(v).nome}'`); if (tipo === 'd' && typeof v === 'number') lancar('ValueError', "Unknown format code 'd' for object of type 'float'");
    const x = N(v), p = prec === undefined ? 6 : +prec;
    t = tipo && 'bxXo'.includes(tipo) ? (alt ? { b: '0b', x: '0x', X: '0X', o: '0o' }[tipo] : '') + (tipo === 'X' ? v.toString(16).toUpperCase() : v.toString({ b: 2, x: 16, o: 8 }[tipo])) : tipo === 'c' ? String.fromCodePoint(x) : tipo === '%' ? fixo(x * 100, p) + '%' : /[fF]/.test(tipo) ? fixo(x, p) : /[eE]/.test(tipo) ? expo(x, p) : tipo === 'g' || (prec !== undefined && !tipo) ? geral(x, p || 1) : typeof v === 'bigint' ? String(v) : flutuante(v);
    if (sep) t = milhar(t, sep); if ((sinal === '+' || sinal === ' ') && t[0] !== '-') t = sinal + t;
  } else { if (tipo && tipo !== 's') lancar('ValueError', `Unknown format code '${tipo}' for object of type '${tipoDe(v).nome}'`); t = str(v); if (prec !== undefined) t = t.slice(0, +prec); }
  const n = Math.max(0, larg - [...t].length); if (lado === '=') { const s = /^[+-]/.test(t) ? t[0] : ''; return s + enche.repeat(n) + t.slice(s.length); }
  return lado === '<' ? t + enche.repeat(n) : lado === '>' ? enche.repeat(n) + t : enche.repeat(n >> 1) + t + enche.repeat(n - (n >> 1));
}
function porcento(t, a) { const xs = a instanceof Tupla ? [...a.v] : [a]; return t.replace(/%(?:\((\w+)\))?([-+0]*)(\d+)?(?:\.(\d+))?([sdifrxX%])/g, (_, k, f, w = '', p, c) => { if (c === '%') return '%'; if (!k && !xs.length) lancar('TypeError', 'not enough arguments for format string'); const v = k ? a.get(k) : xs.shift(); if (c !== 's' && c !== 'r' && !NUM(v)) lancar('TypeError', `%${c} format: a real number is required, not ${tipoDe(v).nome}`); const x = c === 's' ? str(v) : c === 'r' ? repr(v) : 'di'.includes(c) ? String(I(N(v))) : c === 'f' ? N(v).toFixed(p ?? 6) : v.toString(16); return f.includes('-') ? x.padEnd(+w) : x.padStart(+w, f.includes('0') ? '0' : ' '); }); }
function formato(t, a, kw) { let k = 0; return t.replace(/\{\{|\}\}|\{([^{}:!]*)(?:!([rs]))?(?::([^{}]*))?\}/g, (x, n, conv, spec = '') => { if (x === '{{') return '{'; if (x === '}}') return '}'; const [nome, ...resto] = n.split('.'); let v = nome === '' ? a[k++] : /^\d+$/.test(nome) ? a[+nome] : kw[nome]; if (v === undefined) lancar(nome === '' || /^\d/.test(nome) ? 'IndexError' : 'KeyError', nome === '' || /^\d/.test(nome) ? 'Replacement index out of range for positional args tuple' : nome); for (const r of resto) v = atributo(v, r); return formatar(conv === 'r' ? repr(v) : v, spec); }); }

/** Junta a saída em blocos: um item por linha travaria a tela em laços longos. */
function escrever(t, destino = 'saida') { if (destino === 'erros') { soltarSaida(); V.c.erros({ t: t.replace(/\n$/, ''), c: 'erro' }); return; } V.pendente += t; if (V.pendente.length > 6000) soltarSaida(true); }
function soltarSaida(soLinhas) { const i = soLinhas ? V.pendente.lastIndexOf('\n') + 1 : V.pendente.length, t = V.pendente.slice(0, i); V.pendente = V.pendente.slice(i); if (t) V.c.saida(t.endsWith('\n') ? { t: t.slice(0, -1) } : { t, nl: false }); }

// ---- arquivos
const caminhoPy = n => { if (n instanceof Obj && n.attrs.has('_p')) n = n.attrs.get('_p'); if (typeof n !== 'string') lancar('TypeError', `expected str, bytes or os.PathLike object, not ${tipoDe(n).nome}`); return S.caminho(V.c.s, n); };
const falhaDisco = (e, n) => { const [t, cod] = { 'Permission denied': ['PermissionError', 13], 'No such file or directory': ['FileNotFoundError', 2], 'Is a directory': ['IsADirectoryError', 21] }[e] ?? ['OSError', 28]; const o = new Obj(ERROS[t]); o.attrs.set('args', new Tupla([I(cod), e])); o.attrs.set('errno', I(cod)); o.attrs.set('strerror', e); o.attrs.set('filename', n); o.attrs.set('_msg', `[Errno ${cod}] ${e}: ${repr(n)}`); throw new ErroPy(o); };
function abrirArquivo(n, modo = 'r') {
  const nome = str(n), p = caminhoPy(n), { c } = V, { s } = c;
  if (/[wax]/.test(modo)) { if (/x/.test(modo) && S.existe(s, p)) lancar('FileExistsError', 17n, 'File exists'); const antes = /a/.test(modo) ? c.ler(p) ?? '' : '', e = S.gravar(s, p, antes, c.root); if (e) falhaDisco(e, nome); const f = new Arquivo(nome, modo, antes); f.caminho = p; return f; }
  if (!S.existe(s, p)) falhaDisco('No such file or directory', nome); if (S.pasta(s, p)) falhaDisco('Is a directory', nome);
  if (!c.root && +S.modo(s, p).at(S.dono(s, p) === s.usuario ? -3 : -1) < 4) falhaDisco('Permission denied', nome);
  const f = new Arquivo(nome, modo, c.ler(p) ?? ''); f.caminho = p; return f;
}
const aberto = f => { if (f.fechado) lancar('ValueError', 'I/O operation on closed file.'); return f; };
function lerLinha(f) { aberto(f); if (/^[wa]/.test(f.modo)) lancar('UnsupportedOperation', 'not readable'); const j = f.texto.indexOf('\n', f.i), t = f.texto.slice(f.i, j < 0 ? undefined : j + 1); f.i += t.length; return t; }
const lerTudo = f => { aberto(f); if (/^[wa]/.test(f.modo)) lancar('UnsupportedOperation', 'not readable'); const t = f.texto.slice(f.i); f.i = f.texto.length; return /b/.test(f.modo) ? new Bytes(t) : t; };
function gravarArquivo(f, t) { aberto(f); if (f.mem) { f.texto += str(t); return I(str(t).length); } if (!/[wax+]/.test(f.modo)) lancar('UnsupportedOperation', 'not writable'); if (f.fd) { escrever(str(t), f.fd); return I(str(t).length); } if (!/b/.test(f.modo) && typeof t !== 'string') lancar('TypeError', `write() argument must be str, not ${tipoDe(t).nome}`); f.texto += t.v ?? t; const e = S.gravar(V.c.s, f.caminho, f.texto, V.c.root); if (e) falhaDisco(e, f.p); return I((t.v ?? t).length); }

// ---- métodos dos tipos embutidos: (eu, argumentos, nomeados)
const tira = (t, x, onde) => { const s = x == null ? ' \t\n\r\f\v' : x; let a = 0, b = t.length; if (onde !== 'r') while (a < b && s.includes(t[a])) a++; if (onde !== 'l') while (b > a && s.includes(t[b - 1])) b--; return t.slice(a, b); };
const separa = (t, sep, n) => { if (sep === '') lancar('ValueError', 'empty separator'); if (sep == null) { const p = t.trim().split(/\s+/).filter(Boolean); return n >= 0 && p.length > n + 1 ? [...p.slice(0, n), t.trim().match(new RegExp(`^(?:\\S+\\s+){${n}}([^]*)$`))[1]] : p; } const p = t.split(sep); return n >= 0 && p.length > n + 1 ? [...p.slice(0, n), p.slice(n).join(sep)] : p; };
function ordenar(xs, kw) { const k = kw.key ?? null, r = [...xs].map(x => [k ? chamar(k, [x]) : x, x]); r.sort((a, b) => ordem(a[0], b[0])); if (verdade(kw.reverse ?? false)) { const g = r.reverse(); g.sort((a, b) => ordem(b[0], a[0])); return g.map(x => x[1]); } return r.map(x => x[1]); }
const onde = (xs, v, nome) => { const i = xs.findIndex(x => igual(x, v)); if (i < 0) lancar('ValueError', nome === 'list.remove(x)' ? 'list.remove(x): x not in list' : nome === 'list' ? `${repr(v)} is not in list` : 'tuple.index(x): x not in tuple'); return i; };
const teste = re => t => re.test(t);
const vista = (nome, l) => Object.assign(l, { vista: nome });
const METODOS = {
  str: {
    upper: t => t.toUpperCase(), lower: t => t.toLowerCase(), casefold: t => t.toLowerCase(), strip: (t, [x]) => tira(t, x), lstrip: (t, [x]) => tira(t, x, 'l'), rstrip: (t, [x]) => tira(t, x, 'r'), split: (t, [s, n], kw) => separa(t, s ?? kw.sep, N(n ?? kw.maxsplit ?? -1)), rsplit: (t, [s, n]) => { if (n === undefined) return separa(t, s, -1); const p = separa(t, s, -1), k = Math.max(1, p.length - N(n)); return [p.slice(0, k).join(s ?? ' '), ...p.slice(k)]; }, splitlines: t => { const p = t.split('\n'); if (p.at(-1) === '') p.pop(); return p; },
    join: (t, [xs]) => lista(xs).map((x, i) => typeof x === 'string' ? x : lancar('TypeError', `sequence item ${i}: expected str instance, ${tipoDe(x).nome} found`)).join(t), replace: (t, [a, b, n]) => { if (n === undefined) return t.replaceAll(a, () => b); for (let k = N(n), i = 0; k-- > 0;) { const j = t.indexOf(a, i); if (j < 0) break; t = t.slice(0, j) + b + t.slice(j + a.length); i = j + b.length; } return t; },
    startswith: (t, [x]) => (x.v ?? [x]).some(y => t.startsWith(y)), endswith: (t, [x]) => (x.v ?? [x]).some(y => t.endsWith(y)), find: (t, [x, i]) => I(t.indexOf(x, N(i ?? 0))), rfind: (t, [x]) => I(t.lastIndexOf(x)), index: (t, [x]) => { const i = t.indexOf(x); if (i < 0) lancar('ValueError', 'substring not found'); return I(i); }, count: (t, [x]) => I(t.split(x).length - 1),
    title: t => t.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()), capitalize: t => t.slice(0, 1).toUpperCase() + t.slice(1).toLowerCase(), swapcase: t => [...t].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''),
    isdigit: teste(/^\d+$/), isnumeric: teste(/^\d+$/), isdecimal: teste(/^\d+$/), isalpha: teste(/^\p{L}+$/u), isalnum: teste(/^[\p{L}\p{N}]+$/u), isspace: teste(/^\s+$/), isupper: t => t !== t.toLowerCase() && t === t.toUpperCase(), islower: t => t !== t.toUpperCase() && t === t.toLowerCase(), isidentifier: teste(/^[\p{L}_][\p{L}\p{N}_]*$/u),
    zfill: (t, [n]) => formatar(t, `0>${n}`), center: (t, [n, c]) => { const w = N(n), k = Math.max(0, w - t.length), e = (k >> 1) + (k & w & 1); return (c ?? ' ').repeat(e) + t + (c ?? ' ').repeat(k - e); }, ljust: (t, [n, c]) => formatar(t, `${c ?? ' '}<${n}`), rjust: (t, [n, c]) => formatar(t, `${c ?? ' '}>${n}`), format: (t, a, kw) => formato(t, a, kw), encode: t => new Bytes(t),
    partition: (t, [s]) => { const i = t.indexOf(s); return new Tupla(i < 0 ? [t, '', ''] : [t.slice(0, i), s, t.slice(i + s.length)]); }, removeprefix: (t, [x]) => t.startsWith(x) ? t.slice(x.length) : t, removesuffix: (t, [x]) => x && t.endsWith(x) ? t.slice(0, -x.length) : t,
  },
  list: {
    append: (l, [x]) => { l.push(x); }, extend: (l, [x]) => { l.push(...lista(x)); }, insert: (l, [i, x]) => { l.splice(N(i), 0, x); }, remove: (l, [x]) => { l.splice(onde(l, x, 'list.remove(x)'), 1); }, pop: (l, [i]) => { if (!l.length) lancar('IndexError', 'pop from empty list'); return l.splice(indice(i ?? -1n, l.length, 'pop'), 1)[0]; },
    index: (l, [x]) => I(onde(l, x, 'list')), count: (l, [x]) => I(l.filter(y => igual(x, y)).length), sort: (l, a, kw) => { const r = ordenar(l, kw); l.splice(0, l.length, ...r); }, reverse: l => { l.reverse(); }, copy: l => [...l], clear: l => { l.length = 0; },
  },
  tuple: { index: (t, [x]) => I(onde(t.v, x, 'tuple')), count: (t, [x]) => I(t.v.filter(y => igual(x, y)).length) },
  dict: {
    get: (d, [k, p]) => d.get(k) ?? (d.has(k) ? null : p ?? null), keys: d => vista('dict_keys', d.chaves()), values: d => vista('dict_values', [...d.m.values()].map(x => x[1])), items: d => vista('dict_items', [...d.m.values()].map(x => new Tupla([...x]))), pop: (d, [k, p]) => { if (!d.has(k)) return p !== undefined ? p : lancar('KeyError', k); const v = d.get(k); d.del(k); return v; }, popitem: d => { const x = [...d.m.values()].at(-1) ?? lancar('KeyError', 'popitem(): dictionary is empty'); d.del(x[0]); return new Tupla(x); },
    update: (d, [o], kw) => { if (o !== undefined) if (d.conta) contar(d, o); else for (const [k, v] of o instanceof Dic ? o.m.values() : lista(o).map(x => lista(x))) d.set(k, v); for (const k in kw) d.set(k, kw[k]); }, setdefault: (d, [k, p]) => { if (!d.has(k)) d.set(k, p ?? null); return d.get(k); }, copy: d => Object.assign(new Dic([...d.m.values()]), { padrao: d.padrao, conta: d.conta }), clear: d => { d.m.clear(); },
    most_common: (d, [n]) => [...d.m.values()].sort((a, b) => N(b[1]) - N(a[1])).slice(0, n === undefined ? undefined : N(n)).map(x => new Tupla([...x])),
  },
  set: { add: (s, [x]) => { s.set(x, true); }, remove: (s, [x]) => { if (!s.del(x)) lancar('KeyError', x); }, discard: (s, [x]) => { s.del(x); }, pop: s => { const k = s.chaves()[0]; if (k === undefined) lancar('KeyError', 'pop from an empty set'); s.del(k); return k; }, clear: s => { s.m.clear(); }, copy: s => new Conj(s.chaves()), update: (s, [x]) => { for (const y of iterar(x)) s.set(y, true); }, union: (s, [x]) => new Conj([...s.chaves(), ...lista(x)]), intersection: (s, [x]) => operar('&', s, new Conj(lista(x))), difference: (s, [x]) => operar('-', s, new Conj(lista(x))), symmetric_difference: (s, [x]) => operar('^', s, new Conj(lista(x))), issubset: (s, [x]) => comparar('<=', s, new Conj(lista(x))), issuperset: (s, [x]) => comparar('>=', s, new Conj(lista(x))), isdisjoint: (s, [x]) => !lista(x).some(y => s.has(y)) },
  int: { bit_length: n => I(n ? (n < 0n ? -n : n).toString(2).length : 0) }, float: { is_integer: n => Number.isInteger(n) }, bytes: { decode: b => b.v },
  generator: { __next__: g => proximo(g), close: () => null },
  TextIOWrapper: { getvalue: f => f.texto, read: f => lerTudo(f), readline: f => lerLinha(f), readlines: f => lista(f), write: (f, [t]) => gravarArquivo(f, t), writelines: (f, [xs]) => { for (const x of iterar(xs)) gravarArquivo(f, x); }, close: f => { f.fechado = true; }, flush: () => null, __enter__: f => f, __exit__: f => { f.fechado = true; return false; } },
};
const contar = (d, xs) => { if (xs instanceof Dic) for (const [k, v] of xs.m.values()) d.set(k, (d.get(k) ?? 0n) + v); else for (const x of iterar(xs)) d.set(x, (d.get(x) ?? 0n) + 1n); };
const proximo = (g, p) => { if (temMetodo(g, '__next__')) return metodo(g, '__next__'); if (!(g instanceof Gerador)) lancar('TypeError', `'${tipoDe(g).nome}' object is not an iterator`); const r = g.it.next(); return r.done ? p !== undefined ? p : lancar('StopIteration') : r.value; };

// ---- tipos, erros e funções de fábrica
const paraInt = (v = 0n, base) => {
  if (typeof v === 'bigint') return v; if (typeof v === 'boolean') return BigInt(v); if (typeof v === 'number') { if (!Number.isFinite(v)) lancar('ValueError', `cannot convert float ${Number.isNaN(v) ? 'NaN' : 'infinity'} to integer`); return I(v); }
  if (typeof v === 'string') { const t = v.trim().replace(/_/g, ''), b = N(base ?? 10n); if (b === 10 && /^[+-]?\d+$/.test(t)) return BigInt(t.replace('+', '')); if (b !== 10) { const n = parseInt(t.replace(/^0[xbo]/i, ''), b); if (!Number.isNaN(n)) return I(n); } lancar('ValueError', `invalid literal for int() with base ${b}: ${repr(v)}`); }
  if (temMetodo(v, '__int__')) return metodo(v, '__int__'); lancar('TypeError', `int() argument must be a string, a bytes-like object or a real number, not '${tipoDe(v).nome}'`);
};
const paraFloat = (v = 0) => { if (NUM(v)) return N(v); if (typeof v === 'string') { const t = v.trim().replace(/_/g, ''); if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return parseFloat(t); const e = t.toLowerCase().match(/^([+-]?)(inf(inity)?|nan)$/); if (e) return e[2] === 'nan' ? NaN : e[1] === '-' ? -Infinity : Infinity; lancar('ValueError', `could not convert string to float: ${repr(v)}`); } if (temMetodo(v, '__float__')) return metodo(v, '__float__'); lancar('TypeError', `float() argument must be a string or a real number, not '${tipoDe(v).nome}'`); };
const tipo = (nome, nova, base) => { TIPOS[nome] = new Classe(nome, base ? [base] : [], {}, nova); };
tipo('object', () => new Obj(TIPOS.object));
for (const [n, f, b] of [['int', ([v], kw) => paraInt(v, kw.base)], ['float', ([v]) => paraFloat(v)], ['str', ([v]) => v === undefined ? '' : v instanceof Bytes ? v.v : str(v)], ['list', ([v]) => v === undefined ? [] : [...iterar(v)]], ['tuple', ([v]) => new Tupla(v === undefined ? [] : [...iterar(v)])], ['set', ([v]) => new Conj(v === undefined ? [] : [...iterar(v)])], ['bytes', ([v]) => new Bytes(v?.v ?? v ?? '')],
  ['dict', ([v], kw) => { const d = new Dic(v === undefined ? [] : v instanceof Dic ? [...v.m.values()] : lista(v).map(x => lista(x))); for (const k in kw) d.set(k, kw[k]); return d; }], ['range', a => { const [x, y, p] = a.map(v => typeof v === 'bigint' ? v : typeof v === 'boolean' ? BigInt(v) : lancar('TypeError', `'${tipoDe(v).nome}' object cannot be interpreted as an integer`)); if (p === 0n) lancar('ValueError', 'range() arg 3 must not be zero'); return a.length === 1 ? new Faixa(0n, x, 1n) : new Faixa(x, y, p ?? 1n); }],
  ['type', ([v]) => tipoDe(v)], ['NoneType'], ['generator'], ['module'], ['TextIOWrapper'], ['function'], ['method'], ['builtin_function_or_method']]) tipo(n, f ?? (() => null), b ?? TIPOS.object);
tipo('bool', ([v]) => verdade(v ?? false), TIPOS.int); TIPOS.int.nova = ([v, b], kw) => paraInt(v, b ?? kw.base);
for (const [n, b] of [['BaseException'], ['Exception', 'BaseException'], ['KeyboardInterrupt', 'BaseException'], ['SystemExit', 'BaseException'], ...'ArithmeticError LookupError ValueError TypeError NameError AttributeError ImportError OSError RuntimeError StopIteration AssertionError MemoryError EOFError'.split(' ').map(x => [x, 'Exception']), ['ZeroDivisionError', 'ArithmeticError'], ['OverflowError', 'ArithmeticError'], ['IndexError', 'LookupError'], ['KeyError', 'LookupError'], ['UnboundLocalError', 'NameError'], ['ModuleNotFoundError', 'ImportError'], ['FileNotFoundError', 'OSError'], ['PermissionError', 'OSError'], ['IsADirectoryError', 'OSError'], ['FileExistsError', 'OSError'], ['ConnectionError', 'OSError'], ['URLError', 'OSError'], ['UnsupportedOperation', 'OSError'], ['RecursionError', 'RuntimeError'], ['NotImplementedError', 'RuntimeError'], ['JSONDecodeError', 'ValueError'], ['CalledProcessError', 'Exception']]) ERROS[n] = new Classe(n, b ? [ERROS[b]] : [TIPOS.object]);
ERROS.BaseException.attrs.set('__init__', Object.assign(nat('__init__', ([eu, ...a]) => { eu.attrs.set('args', new Tupla(a)); }), { liga: true }));
ERROS.OSError.attrs.set('__str__', Object.assign(nat('__str__', ([eu]) => eu.attrs.get('_msg') ?? eu.attrs.get('args').v.map(str).join(', ')), { liga: true }));

const ehTipo = (v, t) => (t instanceof Tupla ? t.v : [t]).some(x => x instanceof Classe && tipoDe(v).mro.includes(x));
const extremo = (nome, s) => nat(nome, (a, kw) => { const xs = a.length === 1 ? lista(a[0]) : a, k = kw.key ? x => chamar(kw.key, [x]) : x => x; if (!xs.length) return 'default' in kw ? kw.default : lancar('ValueError', `${nome}() iterable argument is empty`); return xs.reduce((m, x) => ordem(k(x), k(m)) * s > 0 ? x : m); });
const tamanho = v => { if (v instanceof Mapa) return I(v.m.size); if (typeof v === 'string') return I([...v].length); if (Array.isArray(v)) return I(v.length); if (v instanceof Tupla || v instanceof Bytes) return I(v.v.length); if (v instanceof Faixa) return v.n; if (temMetodo(v, '__len__')) return metodo(v, '__len__'); lancar('TypeError', `object of type '${tipoDe(v).nome}' has no len()`); };
const arredondar = (v, n) => { if (typeof v === 'bigint' || (n !== undefined && Object.is(v, -0))) return v; const f = 10 ** N(n ?? 0n), x = v * f, r = Math.round(x), par = Math.abs(x % 1) === 0.5 && r % 2 ? r - 1 : r; return n === undefined || n === null ? I(par) : Number((n > 0n && Math.abs(v) < 1e15 ? +v.toFixed(N(n)) : par / f)); };
function lerEntrada(pergunta) {
  const { c } = V;
  if (c.cano || c.stdin) { escrever(pergunta); if (V.stdin === undefined) V.stdin = c.stdin; if (!V.stdin) lancar('EOFError', 'EOF when reading a line'); const i = V.stdin.indexOf('\n'), l = i < 0 ? V.stdin : V.stdin.slice(0, i); V.stdin = i < 0 ? '' : V.stdin.slice(i + 1); return l; }
  soltarSaida(true); const p = V.pendente + pergunta; V.pendente = ''; const t = c.conversa;
  if (t && t.i < t.entradas.length) return t.entradas[t.i++];
  throw new PrecisaEntrada(p);
}
const BASE = {
  ...ERROS, ...Object.fromEntries(['int', 'float', 'str', 'list', 'tuple', 'set', 'bytes', 'dict', 'range', 'type', 'bool', 'object'].map(n => [n, TIPOS[n]])), IOError: ERROS.OSError, frozenset: TIPOS.set,
  ...Object.fromEntries(Object.entries({
    print: (a, kw) => { const t = a.map(str).join(kw.sep == null ? ' ' : str(kw.sep)) + (kw.end === undefined || kw.end === null ? '\n' : str(kw.end)); if (kw.file instanceof Arquivo) gravarArquivo(kw.file, t); else escrever(t); },
    input: ([p]) => lerEntrada(p === undefined ? '' : str(p)), len: ([v]) => tamanho(v), abs: ([v]) => temMetodo(v, '__abs__') ? metodo(v, '__abs__') : NUM(v) ? (v < 0 ? -v : v) : lancar('TypeError', `bad operand type for abs(): '${tipoDe(v).nome}'`),
    sum: ([xs, i]) => { let t = i ?? 0n; for (const x of iterar(xs)) t = operar('+', t, x); return t; }, round: ([v, n], kw) => NUM(v) ? arredondar(v, n ?? kw.ndigits) : temMetodo(v, '__round__') ? metodo(v, '__round__', n ?? null) : lancar('TypeError', `type ${tipoDe(v).nome} doesn't define __round__ method`), sorted: ([xs], kw) => ordenar(lista(xs), kw), reversed: ([xs]) => new Gerador(lista(xs).toReversed().values()),
    enumerate: ([xs, i], kw) => new Gerador((function* () { let k = i ?? kw.start ?? 0n; for (const x of iterar(xs)) yield new Tupla([k++, x]); })()), zip: xs => new Gerador((function* () { const its = xs.map(x => iterar(x)); for (;;) { const r = its.map(x => x.next()); if (!r.length || r.some(x => x.done)) return; yield new Tupla(r.map(x => x.value)); } })()),
    map: ([f, ...xs]) => new Gerador((function* () { const its = xs.map(x => iterar(x)); for (;;) { const r = its.map(x => x.next()); if (r.some(x => x.done)) return; yield chamar(f, r.map(x => x.value)); } })()), filter: ([f, xs]) => new Gerador((function* () { for (const x of iterar(xs)) if (verdade(f === null ? x : chamar(f, [x]))) yield x; })()),
    any: ([xs]) => { for (const x of iterar(xs)) if (verdade(x)) return true; return false; }, all: ([xs]) => { for (const x of iterar(xs)) if (!verdade(x)) return false; return true; }, open: ([n, m], kw) => abrirArquivo(n, m ?? kw.mode ?? 'r'), chr: ([n]) => String.fromCodePoint(N(n)), ord: ([t]) => I(t.codePointAt(0)), hex: ([n]) => formatar(n, '#x'), bin: ([n]) => formatar(n, '#b'), oct: ([n]) => formatar(n, '#o'),
    divmod: ([a, b]) => new Tupla([operar('//', a, b), operar('%', a, b)]), pow: ([a, b, m]) => m === undefined ? operar('**', a, b) : (() => { let r = 1n; for (a %= m; b > 0n; b >>= 1n, a = a * a % m) if (b & 1n) r = r * a % m; return r; })(), repr: ([v]) => repr(v), format: ([v, s]) => formatar(v, s ?? ''), id: ([v]) => I(typeof v === 'object' && v ? ident(v) * 4112 + 0x3a10c40 : 9000000), hash: ([v]) => I(parseInt(S.codigo(chave(v)).slice(0, 10), 16)),
    iter: ([v]) => v instanceof Gerador ? v : temMetodo(v, '__iter__') ? metodo(v, '__iter__') : new Gerador(iterar(v)), next: ([g, p]) => proximo(g, p), callable: ([v]) => [Fun, Nat, Metodo, Classe].some(k => v instanceof k) || temMetodo(v, '__call__'), isinstance: ([v, t]) => ehTipo(v, t), issubclass: ([a, b]) => (b.v ?? [b]).some(x => a.mro.includes(x)),
    getattr: ([o, n, p]) => { try { return atributo(o, n); } catch (e) { if (p !== undefined && e instanceof ErroPy) return p; throw e; } }, hasattr: ([o, n]) => { try { atributo(o, n); return true; } catch (e) { if (e instanceof ErroPy) return false; throw e; } }, setattr: ([o, n, v]) => { o.attrs.set(n, v); }, vars: ([o]) => new Dic([...o.attrs]),
    dir: ([o], kw, e) => [...new Set(o === undefined ? [...(e ?? V.global).v.keys()] : o.attrs ? [...o.attrs.keys(), ...(o.cls?.mro ?? o.mro ?? []).flatMap(c => [...c.attrs.keys()])] : Object.keys(METODOS[tipoDe(o).nome] ?? {}))].sort(),
    super: () => { const q = V.pilha.at(-1); return new Super(q.eu, q.f?.classe ?? lancar('RuntimeError', 'super(): no arguments')); }, property: ([f]) => new Prop(f), staticmethod: ([f]) => new Estatico(f), classmethod: ([f]) => new Estatico(f, true), exit: ([n]) => sair(n), quit: ([n]) => sair(n),
    help: () => { escrever('O help() do Python de verdade abre o manual de uma função. Aqui, use dir(coisa) para ver o que ela sabe fazer.\n'); },
  }).map(([n, f]) => [n, nat(n, f)])),
  min: extremo('min', -1), max: extremo('max', 1), __name__: '__main__', NotImplemented: null,
};
const sair = n => lancar('SystemExit', ...(n === undefined ? [] : [n]));

// ---- módulos
const sorteio = () => { V.semente = (V.semente + 0x6D2B79F5) | 0; let t = Math.imul(V.semente ^ V.semente >>> 15, 1 | V.semente); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const entre = (a, b) => a + I(Math.floor(sorteio() * N(b - a + 1n)));
const paraJs = v => v === null || typeof v === 'boolean' || typeof v === 'string' ? v : NUM(v) ? N(v) : Array.isArray(v) || v instanceof Tupla ? (v.v ?? v).map(paraJs) : v instanceof Dic ? Object.fromEntries([...v.m.values()].map(([k, x]) => [str(k), paraJs(x)])) : lancar('TypeError', `Object of type ${tipoDe(v).nome} is not JSON serializable`);
function jsonDe(v, rec, asc, ord, pad, nivel = 0) {
  const nl = rec == null ? '' : '\n' + ' '.repeat(N(rec) * (nivel + 1)), fim = rec == null ? '' : '\n' + ' '.repeat(N(rec) * nivel), sep = rec == null ? ', ' : ',' + nl;
  if (typeof v === 'number') return flutuante(v); if (typeof v === 'string') return JSON.stringify(v).replace(/[\u0080-\uffff]/g, c => asc ? '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0') : c);
  if (Array.isArray(v) || v instanceof Tupla) { const x = v.v ?? v; return x.length ? `[${nl}${x.map(y => jsonDe(y, rec, asc, ord, pad, nivel + 1)).join(sep)}${fim}]` : '[]'; }
  if (v instanceof Dic) { const p = [...v.m.values()]; if (ord) p.sort((a, b) => ordem(a[0], b[0])); return p.length ? `{${nl}${p.map(([k, x]) => `${jsonDe(str(k), null, asc)}: ${jsonDe(x, rec, asc, ord, pad, nivel + 1)}`).join(sep)}${fim}}` : '{}'; }
  if (pad && v !== null && typeof v !== 'boolean' && typeof v !== 'bigint') return jsonDe(chamar(pad, [v]), rec, asc, ord, pad, nivel);
  return String(paraJs(v));
}
const deJson = (t, kw = {}) => { const pf = kw.parse_float, falta = Object.keys(kw).find(k => k !== 'parse_float'); if (falta) lancar('NotImplementedError', `json: ${falta} não existe neste simulador`); if (t instanceof Bytes) t = t.v; try { JSON.parse(t); } catch { lancar('JSONDecodeError', /^\s*$/.test(t) ? 'Expecting value: line 1 column 1 (char 0)' : 'Expecting property name or value: line 1 column 1 (char 0)'); } const conv = v => typeof v === 'string' ? v[0] === '\u0002' ? BigInt(v.slice(1)) : v[0] === '\u0003' ? chamar(pf, [v.slice(1)]) : v : Array.isArray(v) ? v.map(conv) : v && typeof v === 'object' ? new Dic(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v; return conv(JSON.parse(t.replace(/"(?:[^"\\]|\\.)*"|-?\d+(\.\d+)?([eE][+-]?\d+)?/g, (x, f, e) => x[0] === '"' ? x : !f && !e ? `"\\u0002${x}"` : pf ? `"\\u0003${x}"` : x))); };
const texto = v => v instanceof Bytes ? v.v : v;
const jsonDumps = ([v], kw) => jsonDe(v, kw.indent ?? null, kw.ensure_ascii ?? true, verdade(kw.sort_keys ?? false), kw.default ?? null);
const reDe = (p, f = '') => { try { return new RegExp(p.replace(/\(\?P</g, '(?<').replace(/\(\?P=(\w+)\)/g, '\\k<$1>').replace(/\\A/g, '^').replace(/\\Z/g, '$'), f + 'u'); } catch { return new RegExp(p, f); } };
const casou = m => m ? objeto('re.Match', { group: a => a.length > 1 ? new Tupla(a.map(k => m[typeof k === 'string' ? 0 : N(k)] ?? null)) : (a[0] === undefined ? m[0] : typeof a[0] === 'string' ? m.groups?.[a[0]] : m[N(a[0])]) ?? null, groups: () => new Tupla(m.slice(1).map(x => x ?? null)), groupdict: () => new Dic(Object.entries(m.groups ?? {})), start: () => I(m.index), end: () => I(m.index + m[0].length) }) : null;
const RE = { search: ([p, t]) => casou(t.match(reDe(p))), match: ([p, t]) => casou(t.match(reDe(`^(?:${p})`))), fullmatch: ([p, t]) => casou(t.match(reDe(`^(?:${p})$`))), findall: ([p, t]) => [...t.matchAll(reDe(p, 'g'))].map(m => m.length === 1 ? m[0] : m.length === 2 ? m[1] ?? '' : new Tupla(m.slice(1).map(x => x ?? ''))), finditer: ([p, t]) => [...t.matchAll(reDe(p, 'g'))].map(casou), sub: ([p, r, t]) => t.replace(reDe(p, 'g'), (...a) => typeof r === 'string' ? r.replace(/\\(\d)|\\g<(\w+)>/g, (_, k, n) => k ? a[k] ?? '' : a.at(-1)?.[n] ?? a[n] ?? '') : chamar(r, [casou(Object.assign(a.filter(x => typeof x === 'string').slice(0, -1), { index: a.find(x => typeof x === 'number') }))])), split: ([p, t]) => t.split(reDe(p)) };
/** Objeto simples com valores e funções nativas. */
function objeto(nome, itens) { const o = new Obj(new Classe(nome, [TIPOS.object])); for (const [k, v] of Object.entries(itens)) o.attrs.set(k, typeof v === 'function' ? nat(k, v) : v); return o; }
const mod = (nome, itens) => new Modulo(nome, Object.fromEntries(Object.entries(itens).map(([k, v]) => [k, typeof v === 'function' ? nat(k, v) : v])));
/** Roda um comando no shell simulado: { cod, out, err }. */
function comando(a, kw = {}) {
  const { c } = V, out = [], err = [], junta = l => l.map(x => (x.t ?? '') + (x.nl === false ? '' : '\n')).join('').replace(/\x1b\[[\d;]*m/g, '');
  const sub = { ...c, tty: false, stdin: kw.input ? texto(kw.input) : '', saida: x => out.push(x), erros: x => err.push(x), dica: () => {} }, cod = typeof a === 'string' ? c.sh.script(a, ['sh'], sub) : c.sh.invocar(lista(a).map(str), sub);
  return { cod, out: junta(out), err: junta(err) };
}
const executarSub = ([a], kw) => {
  if (typeof a === 'string' && !verdade(kw.shell ?? false)) { if (/\s/.test(a)) falhaDisco('No such file or directory', a); a = [a]; }
  const r = comando(a, kw), pega = verdade(kw.capture_output ?? false) || kw.stdout === -1n, vira = t => verdade(kw.text ?? kw.universal_newlines ?? false) ? t : new Bytes(t);
  if (r.cod === 127 && typeof a !== 'string') falhaDisco('No such file or directory', str(lista(a)[0]));
  if (!pega) { escrever(r.out); if (r.err) escrever(r.err, 'erros'); }
  if (verdade(kw.check ?? false) && r.cod) lancar('CalledProcessError', `Command ${repr(a)} returned non-zero exit status ${r.cod}.`);
  return objeto('CompletedProcess', { returncode: I(r.cod), stdout: pega ? vira(r.out) : null, stderr: pega ? vira(r.err) : null, args: a });
};
const abrirUrl = ([u, dados]) => {
  let corpo = dados; if (u instanceof Obj) { corpo = u.attrs.get('data'); u = u.attrs.get('full_url'); }
  const r = comando(['curl', '-s', '-S', u, ...(corpo ? ['-d', texto(corpo)] : [])]); if (r.cod) lancar('URLError', `<urlopen error ${/7\)/.test(r.err) ? '[Errno 111] Connection refused' : '[Errno -2] Name or service not known'}>`);
  const f = new Arquivo(u, 'rb', r.out.replace(/\n$/, '')); return f;
};
// O que é mais fácil escrever em Python do que em JavaScript.
const PRELUDIO = {
  decimal: `import re
ROUND_HALF_UP, ROUND_HALF_EVEN, ROUND_DOWN = 'ROUND_HALF_UP', 'ROUND_HALF_EVEN', 'ROUND_DOWN'
class InvalidOperation(ArithmeticError): pass
def _le(v):
    if isinstance(v, Decimal): return v._n, v._e
    if isinstance(v, float): v = f'{v:.60f}'.rstrip('0').rstrip('.')
    m = re.fullmatch('([+-]?)([0-9]*)[.]?([0-9]*)(?:[eE]([+-]?[0-9]+))?', str(v).strip())
    if not m or not (m.group(2) or m.group(3)): raise InvalidOperation("[<class 'decimal.ConversionSyntax'>]")
    n, e = int((m.group(2) or '') + (m.group(3) or '')), len(m.group(3) or '') - int(m.group(4) or 0)
    if e < 0: n, e = n * 10 ** -e, 0
    return (-n if m.group(1) == '-' else n), e
def _novo(n, e):
    d = Decimal(0); d._n, d._e = n, e
    return d
def _junta(a, b):
    if isinstance(b, float) or not isinstance(b, (int, Decimal)): raise TypeError("unsupported operand type(s): 'decimal.Decimal' and '" + type(b).__name__ + "'")
    (x, p), (y, q) = _le(a), _le(b)
    e = max(p, q)
    return x * 10 ** (e - p), y * 10 ** (e - q), e
def _corta(n, d, modo):
    q, r = abs(n) // d, abs(n) % d
    if modo != ROUND_DOWN and (r * 2 > d or (r * 2 == d and (modo == ROUND_HALF_UP or q % 2))): q += 1
    return -q if n < 0 else q
class Decimal:
    def __init__(self, v='0'): self._n, self._e = _le(v) if not isinstance(v, int) else (int(v), 0)
    def __str__(self):
        t = str(abs(self._n)).zfill(self._e + 1)
        return ('-' if self._n < 0 else '') + (t[:-self._e] + '.' + t[-self._e:] if self._e else t)
    def __repr__(self): return "Decimal('" + str(self) + "')"
    def __format__(self, f):
        return format(float(self), f) if f else str(self)
    def __float__(self): return self._n / 10 ** self._e
    def __int__(self): return int(self._n / abs(self._n) if self._n else 0) * (abs(self._n) // 10 ** self._e)
    def __bool__(self): return self._n != 0
    def __neg__(self): return _novo(-self._n, self._e)
    def __abs__(self): return _novo(abs(self._n), self._e)
    def __add__(self, o):
        x, y, e = _junta(self, o)
        return _novo(x + y, e)
    def __radd__(self, o): return self + o
    def __sub__(self, o):
        x, y, e = _junta(self, o)
        return _novo(x - y, e)
    def __rsub__(self, o): return Decimal(o) - self
    def __mul__(self, o):
        _junta(self, o)
        y, q = _le(o)
        return _novo(self._n * y, self._e + q)
    def __rmul__(self, o): return self * o
    def __truediv__(self, o):
        x, y, e = _junta(self, o)
        if not y: raise ZeroDivisionError("[<class 'decimal.DivisionByZero'>]")
        k = max(0, 28 + len(str(abs(y))) - len(str(abs(x))))
        n = _corta(x * 10 ** k * (-1 if y < 0 else 1), abs(y), ROUND_HALF_EVEN)
        while k and n % 10 == 0: n, k = n // 10, k - 1
        return _novo(n, k)
    def __rtruediv__(self, o): return Decimal(o) / self
    def __floordiv__(self, o): return Decimal(int(self / o))
    def __mod__(self, o): return self - Decimal(o) * (self // o)
    def __eq__(self, o):
        if isinstance(o, float): return float(self) == o
        if not isinstance(o, (int, Decimal)): return False
        x, y, e = _junta(self, o)
        return x == y
    def __lt__(self, o):
        if isinstance(o, float): return float(self) < o
        x, y, e = _junta(self, o)
        return x < y
    def __round__(self, n=None): return int(self.quantize(Decimal(1))) if n is None else self.quantize(_novo(1, n))
    def quantize(self, exp, rounding=ROUND_HALF_EVEN):
        e = _le(exp)[1]
        return _novo(self._n * 10 ** (e - self._e) if e >= self._e else _corta(self._n, 10 ** (self._e - e), rounding), e)
`,
  'boto3.dynamodb.conditions': `class _Condicao:
    def __init__(self, t, n, v): self._t, self._n, self._v = t, n, v
    def __and__(self, o): return _Condicao('(' + self._t + ' AND ' + o._t + ')', self._n + o._n, self._v + o._v)
    def __or__(self, o): return _Condicao('(' + self._t + ' OR ' + o._t + ')', self._n + o._n, self._v + o._v)
class Attr:
    def __init__(self, nome): self._a = nome
    def _faz(self, t, *v): return _Condicao(t, [self._a], list(v))
    def eq(self, v): return self._faz('§ = ¤', v)
    def ne(self, v): return self._faz('§ <> ¤', v)
    def lt(self, v): return self._faz('§ < ¤', v)
    def lte(self, v): return self._faz('§ <= ¤', v)
    def gt(self, v): return self._faz('§ > ¤', v)
    def gte(self, v): return self._faz('§ >= ¤', v)
    def between(self, a, b): return self._faz('§ BETWEEN ¤ AND ¤', a, b)
    def begins_with(self, v): return self._faz('begins_with(§, ¤)', v)
    def contains(self, v): return self._faz('contains(§, ¤)', v)
    def exists(self): return self._faz('attribute_exists(§)')
    def not_exists(self): return self._faz('attribute_not_exists(§)')
class Key(Attr): pass
`,
  logging: `import sys, time
DEBUG, INFO, WARNING, ERROR, CRITICAL = 10, 20, 30, 40, 50
_NOMES = {10: 'DEBUG', 20: 'INFO', 30: 'WARNING', 40: 'ERROR', 50: 'CRITICAL'}
class Logger:
    def __init__(self, name): self.name, self.level = name, 0
    def setLevel(self, n): self.level = {v: k for k, v in _NOMES.items()}.get(n, n)
    def log(self, n, msg, *a):
        if n >= (self.level or _raiz.level):
            print(f'{_NOMES[n]}:{self.name}:{msg % a if a else msg}', file=sys.stderr)
    def debug(self, m, *a): self.log(10, m, *a)
    def info(self, m, *a): self.log(20, m, *a)
    def warning(self, m, *a): self.log(30, m, *a)
    def error(self, m, *a, **k): self.log(40, m, *a)
    def exception(self, m, *a): self.log(40, m, *a)
    def critical(self, m, *a): self.log(50, m, *a)
_raiz, _todos = Logger('root'), {}
_raiz.level = 30
def getLogger(name=None): return _todos.setdefault(name, Logger(name)) if name else _raiz
def basicConfig(level=30, **k): _raiz.setLevel(level)
def debug(m, *a): _raiz.debug(m, *a)
def info(m, *a): _raiz.info(m, *a)
def warning(m, *a): _raiz.warning(m, *a)
def error(m, *a): _raiz.error(m, *a)
`,
  csv: `def _campos(l, sep):
    r, x, dentro = [], '', False
    for ch in l:
        if ch == '"': dentro = not dentro
        elif ch == sep and not dentro:
            r.append(x)
            x = ''
        else: x += ch
    return r + [x]
def reader(f, delimiter=','): return [_campos(l.rstrip('\\r\\n'), delimiter) for l in f if l.strip()]
def DictReader(f, fieldnames=None, delimiter=','):
    ls = reader(f, delimiter)
    nomes = fieldnames or (ls.pop(0) if ls else [])
    return [dict(zip(nomes, l)) for l in ls]
def _texto(v, sep):
    v = '' if v is None else str(v)
    return '"' + v.replace('"', '""') + '"' if sep in v or '"' in v or '\\n' in v else v
class writer:
    def __init__(self, f, delimiter=','): self._f, self._d = f, delimiter
    def writerow(self, l): self._f.write(self._d.join([_texto(v, self._d) for v in l]) + '\\r\\n')
    def writerows(self, ls):
        for l in ls: self.writerow(l)
class DictWriter:
    def __init__(self, f, fieldnames, delimiter=','): self.fieldnames, self._w = fieldnames, writer(f, delimiter)
    def writeheader(self): self._w.writerow(self.fieldnames)
    def writerow(self, d): self._w.writerow([d.get(k, '') for k in self.fieldnames])
    def writerows(self, ls):
        for d in ls: self.writerow(d)
`,
  pathlib: `import os
class Path:
    def __init__(self, *p): self._p = os.path.join(*[str(x) for x in p]) if p else '.'
    def __truediv__(self, o): return Path(self._p, str(o))
    def __str__(self): return self._p
    def __repr__(self): return "PosixPath('" + self._p + "')"
    def __eq__(self, o): return str(self) == str(o)
    def __lt__(self, o): return str(self) < str(o)
    @property
    def name(self): return os.path.basename(self._p)
    @property
    def stem(self): return os.path.splitext(self.name)[0]
    @property
    def suffix(self): return os.path.splitext(self.name)[1]
    @property
    def parent(self): return Path(os.path.dirname(self._p) or '.')
    def exists(self): return os.path.exists(self._p)
    def is_file(self): return os.path.isfile(self._p)
    def is_dir(self): return os.path.isdir(self._p)
    def read_text(self, encoding=None):
        with open(self._p) as f: return f.read()
    def write_text(self, t, encoding=None):
        with open(self._p, 'w') as f: return f.write(t)
    def mkdir(self, parents=False, exist_ok=False): os.makedirs(self._p, exist_ok=exist_ok)
    def unlink(self): os.remove(self._p)
    def iterdir(self): return [Path(self._p, n) for n in os.listdir(self._p)]
    def glob(self, p): return [x for x in self.iterdir() if os._casa(x.name, p)]
    @staticmethod
    def home(): return Path(os.path.expanduser('~'))
    @staticmethod
    def cwd(): return Path(os.getcwd())
`,
  datetime: `import time
class timedelta:
    def __init__(self, days=0, seconds=0, microseconds=0, minutes=0, hours=0, weeks=0): self._s = (days + weeks * 7) * 86400 + hours * 3600 + minutes * 60 + seconds + microseconds / 1000000
    @property
    def days(self): return int(self._s // 86400)
    @property
    def seconds(self): return int(self._s % 86400)
    def total_seconds(self): return float(self._s)
    def __str__(self):
        r = self.seconds
        h = f'{r // 3600}:{r // 60 % 60:02}:{r % 60:02}'
        return h if not self.days else f'{self.days} day{"" if abs(self.days) == 1 else "s"}, {h}'
    def __repr__(self): return f'datetime.timedelta(days={self.days}, seconds={self.seconds})'
class date:
    def __init__(self, year, month, day): self._t = time._monta(year, month, day, 0, 0, 0); self._abre()
    def _abre(self): self.year, self.month, self.day, self.hour, self.minute, self.second = time._partes(self._t)
    @classmethod
    def _de(cls, t):
        d = cls(2000, 1, 1); d._t = t; d._abre(); return d
    @classmethod
    def today(cls): return cls._de(time.time())
    def strftime(self, f): return time._formata(f, self._t)
    def weekday(self): return (int(time._formata('%w', self._t)) + 6) % 7
    def isoformat(self): return self.strftime('%Y-%m-%d')
    def __str__(self): return self.isoformat()
    def __format__(self, f): return self.strftime(f) if f else str(self)
    def __sub__(self, o): return timedelta(seconds=self._t - o._t) if hasattr(o, '_t') else type(self)._de(self._t - o._s)
    def __add__(self, o): return type(self)._de(self._t + o._s)
    def __lt__(self, o): return self._t < o._t
    def __eq__(self, o): return hasattr(o, '_t') and self._t == o._t
class datetime(date):
    def __init__(self, year, month, day, hour=0, minute=0, second=0): self._t = time._monta(year, month, day, hour, minute, second); self._abre()
    @classmethod
    def now(cls, tz=None): return cls._de(time.time())
    @classmethod
    def fromtimestamp(cls, t): return cls._de(t)
    def timestamp(self): return float(self._t)
    def date(self): return date(self.year, self.month, self.day)
    def isoformat(self): return self.strftime('%Y-%m-%dT%H:%M:%S')
    def __str__(self): return self.strftime('%Y-%m-%d %H:%M:%S')
`,
};
// ---- boto3: chama as mesmas operações do comando aws. Quem confere credenciais e endereço é o c.boto, que muda entre o terminal e uma Lambda.
const erroBoto = (nome, base, modulo) => Object.assign(new Classe(nome, [base]), { modulo }), CLASSES = {};
const ClientError = erroBoto('ClientError', ERROS.Exception, 'botocore.exceptions.'), ERROS_BOTO = Object.fromEntries(['NoCredentialsError', 'NoRegionError', 'EndpointConnectionError', 'SSLError', 'ParamValidationError', 'UnknownServiceError'].map(n => [n, erroBoto(n, ERROS.Exception, 'botocore.exceptions.')]));
const classeDe = codigo => { const n = { 'AWS.SimpleQueueService.NonExistentQueue': 'QueueDoesNotExist' }[codigo] ?? codigo; return /^[A-Z]\w+$/.test(n) ? CLASSES[n] ??= erroBoto(n, ClientError, 'botocore.errorfactory.') : ClientError; };
const atirar = (cls, texto, dica, mais = {}) => { const o = Object.assign(new Obj(cls), { dica }); o.attrs.set('args', new Tupla([texto])); for (const k in mais) o.attrs.set(k, mais[k]); throw new ErroPy(o); };
const CamelDe = n => n.split('_').map(p => p[0].toUpperCase() + p.slice(1)).join(''), serpente = n => n.replace(/(?<!^)([A-Z])/g, '_$1').toLowerCase();
const paraAws = v => v instanceof Bytes ? v.v : v instanceof Arquivo ? texto(lerTudo(v)) : v instanceof Obj && v.cls.nome === 'StreamingBody' ? metodo(v, 'read').v : Array.isArray(v) || v instanceof Tupla ? (v.v ?? v).map(paraAws) : v instanceof Dic ? Object.fromEntries([...v.m.values()].map(([k, x]) => [str(k), paraAws(x)])) : paraJs(v);
const corrente = t => { let lido = false; return objeto('StreamingBody', { read: () => { const r = lido ? '' : t; lido = true; return new Bytes(r); }, iter_lines: () => t.split('\n').filter((l, i, x) => l || i < x.length - 1).map(l => new Bytes(l)), close: () => null }); };
/** Uma chamada: parâmetros em JSON puro, resposta em valores do Python. */
function chamarAws(srv, op, p) {
  let r;
  soltarSaida();
  try { r = V.c.boto.chamar(srv, op, p); }
  catch (e) {
    if (!e?.codigo) throw e;
    if (e.codigo === 'ParamValidation') atirar(ERROS_BOTO.ParamValidationError, e.message, e.dica); if (ERROS_BOTO[e.codigo]) atirar(ERROS_BOTO[e.codigo], e.message, e.dica);
    atirar(classeDe(e.codigo), `An error occurred (${e.codigo}) when calling the ${op} operation: ${e.message}`, e.dica, { operation_name: op, response: new Dic([['Error', new Dic([['Code', e.codigo], ['Message', e.message]])], ['ResponseMetadata', new Dic([['HTTPStatusCode', 400n]])]]) });
  }
  const { Body, Payload, ...resto } = r, d = deJson(JSON.stringify(resto)); if (Body !== undefined && srv === 's3') d.set('Body', corrente(Body)); if (Payload !== undefined) d.set('Payload', corrente(Payload));
  d.set('ResponseMetadata', new Dic([['HTTPStatusCode', 200n]])); return d;
}
const nomeados = kw => Object.fromEntries(Object.entries(kw).map(([k, v]) => [k, paraAws(v)]));
function clienteAws(srv) {
  srv = str(srv); const l = V.c.boto?.ops(srv) ?? []; if (!l.length) atirar(ERROS_BOTO.UnknownServiceError, `Unknown service: '${srv}'. No simulador existem: ${V.c.boto?.servicos.join(', ')}`);
  const fs = Object.fromEntries(l.map(op => [serpente(op), (a, kw) => a.length ? lancar('TypeError', `${serpente(op)}() only accepts keyword arguments.`) : chamarAws(srv, op, nomeados(kw))]));
  if (srv === 's3') Object.assign(fs, {
    upload_file: ([arq, b, k], kw) => { arq ??= kw.Filename; const f = abrirArquivo(arq, 'rb'); chamarAws('s3', 'PutObject', { Bucket: b ?? kw.Bucket, Key: k ?? kw.Key, Body: f.texto }); },
    download_file: ([b, k, arq], kw) => { const t = metodo(chamarAws('s3', 'GetObject', { Bucket: b ?? kw.Bucket, Key: k ?? kw.Key }).get('Body'), 'read'); gravarArquivo(abrirArquivo(arq ?? kw.Filename, 'wb'), t); },
  });
  fs.get_paginator = ([n]) => objeto('Paginator', { paginate: (a, kw) => [fs[n]?.([], kw) ?? lancar('ValueError', `Operation cannot be paginated: ${n}`)] }); fs.get_waiter = () => objeto('Waiter', { wait: () => null });
  return objeto(srv.toUpperCase(), { ...fs, exceptions: objeto('ClientExceptions', { ClientError, ...Object.fromEntries('ConditionalCheckFailedException ResourceNotFoundException ResourceInUseException ResourceConflictException ValidationException NoSuchKey NoSuchBucket QueueDoesNotExist ParameterNotFound'.split(' ').map(n => [n, classeDe(n)])) }) });
}
const ehDecimal = v => v instanceof Obj && v.cls.nome === 'Decimal', decimal = t => chamar(importar('decimal').attrs.get('Decimal'), [t]);
/** Valor do Python ↔ o formato com tipo do DynamoDB, como faz o resource('dynamodb'). */
const paraDynamo = v => v === null ? { NULL: true } : typeof v === 'boolean' ? { BOOL: v } : typeof v === 'string' ? { S: v } : typeof v === 'bigint' ? { N: String(v) } : typeof v === 'number' ? lancar('TypeError', 'Float types are not supported. Use Decimal types instead.') : ehDecimal(v) ? { N: str(v) } : v instanceof Bytes ? { B: v.v } : Array.isArray(v) ? { L: v.map(paraDynamo) } : v instanceof Conj ? { [typeof v.chaves()[0] === 'string' ? 'SS' : 'NS']: v.chaves().map(str) } : v instanceof Dic ? { M: Object.fromEntries([...v.m.values()].map(([k, x]) => [str(k), paraDynamo(x)])) } : lancar('TypeError', `Unsupported type "${repr(tipoDe(v))}" for value "${repr(v)}"`);
const deDynamo = v => { const [[t, x]] = Object.entries(v); return t === 'N' ? decimal(x) : t === 'NULL' ? null : t === 'M' ? itemPy(x) : t === 'L' ? x.map(deDynamo) : t === 'SS' ? new Conj(x) : t === 'NS' ? new Conj(x.map(decimal)) : t === 'B' ? new Bytes(x) : x; };
const itemPy = o => new Dic(Object.entries(o).map(([k, v]) => [k, deDynamo(v)]));
function tabelaAws(nome) {
  const agir = (op, kw) => {
    const p = { TableName: nome }, nomes = {}, vals = {}, apelidar = (o, letra, v) => { const k = `${letra}c${Object.keys(o).length}`; o[k] = v; return k; };
    const expandir = v => { const n = [...v.attrs.get('_n')], x = [...v.attrs.get('_v')]; return v.attrs.get('_t').replace(/[§¤]/g, m => m === '§' ? apelidar(nomes, '#', n.shift()) : apelidar(vals, ':', paraDynamo(x.shift()))); }; // Key('id').eq(1) vira #c0 = :c0
    for (const [k, v] of Object.entries(kw)) p[k] = ['Item', 'Key', 'ExpressionAttributeValues'].includes(k) ? paraDynamo(v).M : v instanceof Obj && v.attrs.has('_t') ? expandir(v) : paraAws(v);
    if (Object.keys(nomes).length) p.ExpressionAttributeNames = { ...p.ExpressionAttributeNames, ...nomes }; if (Object.keys(vals).length) p.ExpressionAttributeValues = { ...p.ExpressionAttributeValues, ...vals };
    const d = chamarAws('dynamodb', op, p); for (const k of ['Item', 'Attributes']) if (d.has(k)) d.set(k, itemPy(paraAws(d.get(k)))); if (d.has('Items')) d.set('Items', d.get('Items').map(x => itemPy(paraAws(x)))); return d;
  };
  const fs = Object.fromEntries(['PutItem', 'GetItem', 'UpdateItem', 'DeleteItem', 'Scan', 'Query'].map(op => [serpente(op), (a, kw) => a.length ? lancar('TypeError', `${serpente(op)}() only accepts keyword arguments.`) : agir(op, kw)])), cliente = clienteAws('dynamodb');
  const lote = new Obj(new Classe('BatchWriter', [TIPOS.object], { __enter__: Object.assign(nat('__enter__', ([eu]) => eu), { liga: true }), __exit__: Object.assign(nat('__exit__', () => false), { liga: true }) })); for (const n of ['put_item', 'delete_item']) lote.attrs.set(n, nat(n, fs[n]));
  return objeto('dynamodb.Table', { name: nome, table_name: nome, ...fs, batch_writer: () => lote, load: () => { chamarAws('dynamodb', 'DescribeTable', { TableName: nome }); }, wait_until_exists: () => null, delete: () => chamarAws('dynamodb', 'DeleteTable', { TableName: nome }), meta: objeto('ResourceMeta', { client: cliente }) });
}
const recursoAws = ([srv]) => srv === 'dynamodb' ? objeto('dynamodb.ServiceResource', { Table: ([n]) => tabelaAws(str(n)), create_table: (a, kw) => { chamarAws('dynamodb', 'CreateTable', nomeados(kw)); return tabelaAws(kw.TableName); }, meta: objeto('ResourceMeta', { client: clienteAws('dynamodb') }) }) : lancar('NotImplementedError', `No simulador, o resource só existe para dynamodb. Use boto3.client('${str(srv)}').`);
const exigeBoto = f => () => S.tem(V.c.s, 'boto3') ? f() : lancar('ModuleNotFoundError', "No module named 'boto3'");
const BOTO = {
  boto3: exigeBoto(() => mod('boto3', { client: ([s], kw) => clienteAws(s ?? kw.service_name), resource: a => recursoAws(a), dynamodb: mod('boto3.dynamodb', {}) })),
  'boto3.dynamodb': exigeBoto(() => mod('boto3.dynamodb', { conditions: importar('boto3.dynamodb.conditions') })), botocore: exigeBoto(() => mod('botocore', { exceptions: importar('botocore.exceptions') })),
  'botocore.exceptions': exigeBoto(() => mod('botocore.exceptions', { ClientError, ...ERROS_BOTO, BotoCoreError: ERROS.Exception })),
  'urllib.parse': () => { const solta = t => { try { return decodeURIComponent(t); } catch { return t; } }; return mod('urllib.parse', { unquote: ([t]) => solta(str(t)), unquote_plus: ([t]) => solta(str(t).replaceAll('+', ' ')), quote: ([t]) => encodeURIComponent(str(t)).replaceAll('%2F', '/'), quote_plus: ([t]) => encodeURIComponent(str(t)).replaceAll('%20', '+'), parse_qs: ([t]) => { const d = new Dic(); for (const [k, v] of new URLSearchParams(str(t))) d.set(k, [...(d.get(k) ?? []), v]); return d; } }); },
  uuid: () => mod('uuid', { uuid4: () => { const u = crypto.randomUUID(), o = new Obj(new Classe('UUID', [TIPOS.object], { __str__: Object.assign(nat('__str__', () => u), { liga: true }), __repr__: Object.assign(nat('__repr__', () => `UUID('${u}')`), { liga: true }) })); o.attrs.set('hex', u.replaceAll('-', '')); return o; } }),
  io: () => mod('io', { StringIO: ([t]) => Object.assign(new Arquivo('<StringIO>', 'r+', t ?? ''), { mem: true }) }),
  base64: () => mod('base64', { b64encode: ([b]) => new Bytes(btoa(String.fromCharCode(...new TextEncoder().encode(texto(b))))), b64decode: ([b]) => { try { return new Bytes(new TextDecoder().decode(Uint8Array.from(atob(texto(b)), x => x.charCodeAt(0)))); } catch { return lancar('ValueError', 'Incorrect padding'); } } }),
};

const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dois = n => String(n).padStart(2, '0');
const tempo = (f, t) => { const d = new Date(t * 1000); return f.replaceAll('%F', '%Y-%m-%d').replaceAll('%T', '%H:%M:%S').replace(/%([a-zA-Z%])/g, (x, k) => ({ Y: d.getFullYear(), y: dois(d.getFullYear() % 100), m: dois(d.getMonth() + 1), d: dois(d.getDate()), H: dois(d.getHours()), I: dois(d.getHours() % 12 || 12), M: dois(d.getMinutes()), S: dois(d.getSeconds()), p: d.getHours() < 12 ? 'AM' : 'PM', A: DIAS[d.getDay()], a: DIAS[d.getDay()].slice(0, 3), B: MESES[d.getMonth()], b: MESES[d.getMonth()].slice(0, 3), w: d.getDay(), '%': '%' })[k] ?? x); };
const MODULOS = {
  math: () => mod('math', { pi: Math.PI, e: Math.E, tau: Math.PI * 2, inf: Infinity, nan: NaN, ...Object.fromEntries(['sin', 'cos', 'tan', 'atan', 'asin', 'acos', 'exp', 'log2', 'log10'].map(n => [n, ([x]) => Math[n](N(x))])), atan2: ([a, b]) => Math.atan2(N(a), N(b)), hypot: a => Math.hypot(...a.map(N)), sqrt: ([x]) => x < 0 ? lancar('ValueError', 'math domain error') : Math.sqrt(N(x)), log: ([x, b]) => x <= 0 ? lancar('ValueError', 'math domain error') : b === undefined ? Math.log(N(x)) : Math.log(N(x)) / Math.log(N(b)), pow: ([a, b]) => N(a) ** N(b), floor: ([x]) => I(Math.floor(N(x))), ceil: ([x]) => I(Math.ceil(N(x))), trunc: ([x]) => I(N(x)), fabs: ([x]) => Math.abs(N(x)), degrees: ([x]) => N(x) * 180 / Math.PI, radians: ([x]) => N(x) * Math.PI / 180, factorial: ([n]) => { let r = 1n; if (n > 3000n) lancar('OverflowError', 'too large for the simulator'); for (let k = 2n; k <= n; k++) r *= k; return r; }, gcd: ([a, b]) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; }, isnan: ([x]) => Number.isNaN(x), isclose: ([a, b]) => Math.abs(N(a) - N(b)) <= 1e-9 * Math.max(Math.abs(N(a)), Math.abs(N(b))) }),
  random: () => mod('random', { random: () => sorteio(), seed: ([n]) => { V.semente = typeof n === 'bigint' ? N(n) : 1; }, randint: ([a, b]) => entre(a, b), randrange: ([a, b]) => b === undefined ? entre(0n, a - 1n) : entre(a, b - 1n), uniform: ([a, b]) => N(a) + sorteio() * (N(b) - N(a)), choice: ([xs]) => { const l = lista(xs); return l.length ? l[Math.floor(sorteio() * l.length)] : lancar('IndexError', 'Cannot choose from an empty sequence'); }, choices: ([xs], kw) => { const l = lista(xs); return Array.from({ length: N(kw.k ?? 1n) }, () => l[Math.floor(sorteio() * l.length)]); }, shuffle: ([l]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(sorteio() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } }, sample: ([xs, n], kw) => { const l = [...lista(xs)]; return Array.from({ length: N(n ?? kw.k) }, () => l.splice(Math.floor(sorteio() * l.length), 1)[0]); } }),
  sys: () => mod('sys', { argv: V.argv, exit: ([n]) => sair(n), version: `${V.versao} (main) [GCC]`, version_info: new Tupla(V.versao.split('.').map(x => BigInt(x))), platform: 'linux', executable: '/usr/bin/python3', path: [''], maxsize: 9223372036854775807n, getsizeof: () => 64n, stdout: Object.assign(new Arquivo('<stdout>', 'w', ''), { fd: 'saida' }), stderr: Object.assign(new Arquivo('<stderr>', 'w', ''), { fd: 'erros' }), stdin: new Arquivo('<stdin>', 'r', V.c.stdin ?? '') }),
  time: () => mod('time', { time: () => Date.now() / 1000 + V.dormiu, perf_counter: () => performance.now() / 1000 + V.dormiu, monotonic: () => performance.now() / 1000 + V.dormiu, sleep: ([n]) => { soltarSaida(); V.dormiu += N(n); if (V.limite && V.dormiu >= V.limite) throw new Estouro(); V.c.saida({ t: '', nl: false, ms: Math.min(5000, N(n) * 1000) }); }, strftime: ([f]) => tempo(f, Date.now() / 1000), ctime: () => tempo('%a %b %d %H:%M:%S %Y', Date.now() / 1000), _formata: ([f, t]) => tempo(f, N(t)), _monta: a => new Date(...a.map((x, i) => N(x) - (i === 1 ? 1 : 0))).getTime() / 1000, _partes: ([t]) => { const d = new Date(N(t) * 1000); return new Tupla([d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()].map(I)); } }),
  json: () => mod('json', { dumps: jsonDumps, loads: ([t], kw) => deJson(t, kw), load: ([f], kw) => deJson(lerTudo(f), kw), dump: ([v, f], kw) => { gravarArquivo(f, jsonDumps([v], kw)); }, JSONDecodeError: ERROS.JSONDecodeError }),
  re: () => mod('re', { ...RE, IGNORECASE: 'i', compile: ([p]) => objeto('re.Pattern', Object.fromEntries(Object.entries(RE).map(([k, f]) => [k, (a, kw) => f([p, ...a], kw)]))) }),
  os: () => {
    const { c } = V, { s } = c, existeP = n => S.existe(V.c.s, caminhoPy(n)), env = new Dic(Object.entries({ HOME: c.root ? '/root' : S.casa(s), USER: c.root ? 'root' : s.usuario, SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin', PWD: s.cwd, ...s.vars }));
    const lerPasta = n => { const p = caminhoPy(n ?? '.'); if (!S.existe(V.c.s, p)) falhaDisco('No such file or directory', str(n)); return S.filhos(V.c.s, p); }, cria = (n, fundo, ok) => { const p = caminhoPy(n), t = V.c.s; if (S.existe(t, p)) return ok ? null : lancar('FileExistsError', `[Errno 17] File exists: ${repr(str(n))}`); let q = S.pai(p); while (!S.existe(t, q)) { if (!fundo) falhaDisco('No such file or directory', str(n)); q = S.pai(q); } if (!S.podeMexer(t, q, V.c.root)) falhaDisco('Permission denied', str(n)); S.criarPasta(t, p); };
    const path = mod('os.path', { join: a => a.map(str).reduce((x, y) => y[0] === '/' ? y : !x || x.endsWith('/') ? x + y : `${x}/${y}`), exists: ([n]) => existeP(n), isfile: ([n]) => existeP(n) && !S.pasta(V.c.s, caminhoPy(n)), isdir: ([n]) => S.pasta(V.c.s, caminhoPy(n)), basename: ([n]) => str(n).split('/').at(-1), dirname: ([n]) => str(n).split('/').slice(0, -1).join('/') || (str(n)[0] === '/' ? '/' : ''), splitext: ([n]) => { const m = str(n).match(/^(.*?[^/])(\.[^./]*)$/s); return new Tupla(m ? [m[1], m[2]] : [str(n), '']); }, abspath: ([n]) => caminhoPy(n), expanduser: ([n]) => str(n).replace(/^~/, env.get('HOME')), getsize: ([n]) => { const p = caminhoPy(n); if (!S.existe(V.c.s, p)) falhaDisco('No such file or directory', str(n)); return I(V.c.s.pesos[p] ? V.c.s.pesos[p] * 1073741824 : V.c.ler(p)?.length ?? 4096); } });
    return mod('os', { path, environ: env, getenv: ([k, p]) => env.get(k) ?? p ?? null, sep: '/', linesep: '\n', name: 'posix', getcwd: () => V.c.s.cwd, chdir: ([n]) => { const p = caminhoPy(n); if (!S.pasta(V.c.s, p)) falhaDisco('No such file or directory', str(n)); V.c.s.cwd = p; }, listdir: ([n]) => lerPasta(n), mkdir: ([n]) => cria(n), makedirs: ([n], kw) => cria(n, true, verdade(kw.exist_ok ?? false)), remove: ([n]) => { const p = caminhoPy(n); if (!S.existe(V.c.s, p)) falhaDisco('No such file or directory', str(n)); if (!S.podeMexer(V.c.s, S.pai(p), V.c.root)) falhaDisco('Permission denied', str(n)); S.apagar(V.c.s, p); }, rename: ([a, b]) => { const r = comando(['mv', str(a), str(b)]); if (r.cod) falhaDisco(/Permission/.test(r.err) ? 'Permission denied' : 'No such file or directory', str(a)); },
      system: ([t]) => { const r = comando(t); escrever(r.out); if (r.err) escrever(r.err, 'erros'); return I(r.cod * 256); }, cpu_count: () => I(V.c.m.cpu.nucleos * 2), getpid: () => 5120n, getuid: () => V.c.root ? 0n : 1000n, uname: () => objeto('posix.uname_result', { sysname: 'Linux', nodename: s.host, release: S.distro(s).kernel, machine: 'x86_64' }), _casa: ([n, p]) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$').test(n),
      walk: ([n]) => new Gerador((function* anda(d) { const f = lerPasta(d), dir = f.filter(x => S.pasta(V.c.s, caminhoPy(`${d}/${x}`))); yield new Tupla([d, dir, f.filter(x => !dir.includes(x))]); for (const x of dir) yield* anda(`${d}/${x}`); })(str(n))) });
  },
  shutil: () => mod('shutil', { disk_usage: () => { const t = S.totalGB(V.c.m) * 1073741824, u = Math.min(t, S.usadoGB(V.c.s) * 1073741824); return Object.assign(objeto('usage', { total: I(t), used: I(u), free: I(t - u) })); }, copy: ([a, b]) => { const r = comando(['cp', str(a), str(b)]); if (r.cod) falhaDisco('No such file or directory', str(a)); return b; }, move: ([a, b]) => { comando(['mv', str(a), str(b)]); return b; }, rmtree: ([a]) => { comando(['rm', '-r', str(a)]); }, which: ([n]) => V.c.temComando(n) ? `/usr/bin/${n}` : null }),
  subprocess: () => mod('subprocess', { run: executarSub, call: (a, kw) => executarSub(a, kw).attrs.get('returncode'), check_output: (a, kw) => executarSub(a, { ...kw, capture_output: true, check: true }).attrs.get('stdout'), PIPE: -1n, CalledProcessError: ERROS.CalledProcessError }),
  collections: () => mod('collections', { Counter: ([x]) => { const d = Object.assign(new Dic(), { padrao: nat('zero', () => 0n), conta: true }); if (x !== undefined) contar(d, x); return d; }, defaultdict: ([f]) => Object.assign(new Dic(), { padrao: f }), OrderedDict: a => TIPOS.dict.nova(a, {}) }),
  platform: () => mod('platform', { system: () => 'Linux', node: () => V.c.s.host, release: () => S.distro(V.c.s).kernel, machine: () => V.c.s.arm ? 'aarch64' : 'x86_64', python_version: () => V.versao, platform: () => `Linux-${S.distro(V.c.s).kernel}-x86_64-with-glibc` }),
  socket: () => mod('socket', { gethostname: () => V.c.s.host }), string: () => mod('string', { ascii_lowercase: 'abcdefghijklmnopqrstuvwxyz', ascii_uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ascii_letters: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', punctuation: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' }),
  statistics: () => mod('statistics', { mean: ([x]) => { const l = lista(x).map(N); return l.reduce((a, b) => a + b, 0) / l.length; }, median: ([x]) => { const l = lista(x).map(N).sort((a, b) => a - b), k = l.length >> 1; return l.length % 2 ? l[k] : (l[k - 1] + l[k]) / 2; } }),
  'urllib.request': () => mod('urllib.request', { urlopen: abrirUrl, Request: ([u], kw) => objeto('Request', { full_url: u, data: kw.data ?? null }) }), 'urllib.error': () => mod('urllib.error', { URLError: ERROS.URLError }), urllib: () => mod('urllib', { request: importar('urllib.request'), error: importar('urllib.error') }),
  typing: () => mod('typing', Object.fromEntries(['List', 'Dict', 'Optional', 'Any', 'Union', 'Tuple'].map(n => [n, null]))),
};
// numpy, cupy e numba: só o que a aula de GPU usa. Vêm com o pacote do CuPy, em máquinas com placa da NVIDIA.
// shortcut: as matrizes guardam tamanho e tempo, não os valores. Fazer as contas de verdade se um exercício precisar do resultado.
function matriz(gpu, ...lados) {
  const o = objeto('ndarray', { shape: new Tupla(lados.map(I)), size: I(lados.reduce((a, b) => a * b, 1)), nbytes: I(lados.reduce((a, b) => a * b, 1) * 4), ndim: I(lados.length), astype: () => o, dtype: 'float32' }); o.gpu = gpu; o.lados = lados;
  o.cls.attrs.set('__repr__', Object.assign(nat('__repr__', () => `<matriz ${lados.join(' x ')}, sem os valores no simulador>`), { liga: true })); return o;
}
const ehMatriz = (a, gpu) => { if (!a?.lados) lancar('TypeError', 'aqui só entram matrizes criadas com random.rand, zeros ou ones'); if (a.gpu !== gpu) lancar('TypeError', gpu ? 'Unsupported type <class \'numpy.ndarray\'>' : 'Implicit conversion to a NumPy array is not allowed. Please use `.get()` to construct a NumPy array explicitly.'); return a; };
const contas = (a, b) => { if (a.lados.at(-1) !== b.lados[0]) lancar('ValueError', `shapes (${a.lados}) and (${b.lados}) not aligned`); return 2 * a.lados[0] * a.lados.at(-1) * (b.lados[1] ?? 1); };
function matematica(gpu) {
  const placa = () => V.c.m.gpu1, nova = l => matriz(gpu, ...l.flatMap(x => x instanceof Tupla || Array.isArray(x) ? lista(x) : [x]).filter(NUM).map(N));
  // estimativas: 16 operações por ciclo e núcleo no processador, e um terço da banda da placa em contas por byte
  const dot = ([a, b]) => { ehMatriz(a, gpu); ehMatriz(b, gpu); const n = contas(a, b); if (gpu) { V.fila = (V.fila ?? 0) + 6e-5 + n / (placa().banda * 2.8e10); V.dormiu += 1e-5; } else V.dormiu += 8e-6 + n / (V.c.m.cpu.nucleos * 6.4e10); return matriz(gpu, a.lados[0], ...(b.lados[1] ? [b.lados[1]] : [])); };
  const itens = { float32: 'float32', float64: 'float64', zeros: nova, ones: nova, random: objeto('random', { rand: nova }), dot, matmul: dot };
  if (!gpu) return itens;
  const copiar = a => { V.dormiu += 1e-4 + a.lados.reduce((x, y) => x * y, 4) / 2e10; }, esperarPlaca = () => { V.dormiu += V.fila ?? 0; V.fila = 0; return null; };
  return { ...itens, asarray: ([a]) => { if (a.gpu) return a; ehMatriz(a, false); if (a.lados.reduce((x, y) => x * y, 4) > placa().vram * 1e9) lancar('MemoryError', 'Out of memory allocating on the GPU'); copiar(a); return matriz(true, ...a.lados); }, asnumpy: ([a]) => { ehMatriz(a, true); esperarPlaca(); copiar(a); return matriz(false, ...a.lados); }, cuda: objeto('cuda', { Stream: objeto('Stream', { null: objeto('Stream', { synchronize: esperarPlaca }) }) }) };
}
const comCupy = f => () => V.c.s.pacotes.includes('cupy') ? f() : lancar('ModuleNotFoundError', "No module named 'cupy'. No simulador, numpy, cupy e numba existem no objetivo GPU por dentro");
Object.assign(MODULOS, { numpy: comCupy(() => mod('numpy', matematica(false))), cupy: comCupy(() => mod('cupy', matematica(true))),
  numba: comCupy(() => mod('numba', { njit: ([f]) => { let pronta = false; return nat('njit', (a, kw) => { const antes = performance.now(), r = chamar(f, a, kw), real = (performance.now() - antes) / 1000; V.dormiu += real / 90 - real + (pronta ? 0 : 0.42); pronta = true; return r; }); } })) });
MODULOS['os.path'] = () => importar('os').attrs.get('path');
Object.assign(MODULOS, BOTO);
function importar(n) {
  if (V.mods[n]) return V.mods[n]; if (Object.hasOwn(MODULOS, n)) return V.mods[n] = MODULOS[n]();
  const p = `${V.pasta}/${n.replaceAll('.', '/')}.py`.replace('//', '/'), src = Object.hasOwn(PRELUDIO, n) ? PRELUDIO[n] : V.c.ler(p);
  if (src == null) lancar('ModuleNotFoundError', `No module named '${n}'`);
  const e = new Escopo(null), m = V.mods[n] = new Modulo(n, {}), arq = V.arq, mostrar = V.mostrar; m.attrs = e.v; e.v.set('__name__', n);
  V.arq = Object.hasOwn(PRELUDIO, n) ? null : p; V.mostrar = null; V.pilha.push({ nome: '<module>', l: 1, arq: V.arq }); escoar(rodarBloco(compilar(src, p), e)); V.pilha.pop(); V.arq = arq; V.mostrar = mostrar;
  return m;
}

// ---- funções Lambda
class Estouro {} // passou do tempo limite: nem o except da pessoa segura
/** Chama o handler com o evento. Devolve { valor } em JSON, { erro } no formato da AWS ou { tempo } se passou do limite.
 *  shortcut: cada chamada começa do zero; na AWS, as variáveis globais sobrevivem enquanto o ambiente está quente. Guardar os módulos entre chamadas se um exercício precisar disso. */
export function rodarLambda(c, handler, evento, de, limite) {
  const fora = V, corte = handler.lastIndexOf('.'), modulo = handler.slice(0, corte).replaceAll('/', '.'), nome = handler.slice(corte + 1), arq = `/var/task/${modulo}.py`;
  const eu = V = Object.assign(nova(c, arq, [arq]), { pilha: [], limite, passos: PASSOS - 1e6, versao: de.versao }), erroDe = (errorType, errorMessage, stackTrace = []) => ({ erro: { errorMessage, errorType, requestId: de.id, stackTrace } });
  let f = null, r;
  try {
    f = importar(modulo).attrs.get(nome); V.pilha = [];
    if (!f) return erroDe('Runtime.HandlerNotFound', `Handler '${nome}' missing on module '${modulo}'`);
    const ctx = objeto('LambdaContext', { function_name: de.nome, function_version: '$LATEST', aws_request_id: de.id, memory_limit_in_mb: String(de.memoria), log_group_name: de.grupo, log_stream_name: de.fluxo, invoked_function_arn: de.arn, get_remaining_time_in_millis: () => I(Math.max(0, limite - V.dormiu) * 1000) });
    r = chamar(f, [deJson(JSON.stringify(evento)), ctx]);
    try { return { valor: jsonDe(r, null, false), dormiu: V.dormiu }; } catch (e) { if (!(e instanceof ErroPy)) throw e; return erroDe('Runtime.MarshalError', `Unable to marshal response: ${str(e.obj)}`); }
  } catch (x0) {
    V = eu; const x = converter(x0);
    if (x instanceof Estouro || V.infinito) return { tempo: true };
    if (x instanceof ErroSintaxe) return erroDe('Runtime.UserCodeSyntaxError', `Syntax error in module '${modulo}': ${x.texto} (${modulo}.py, line ${x.l})`);
    if (!(x instanceof ErroPy)) throw x;
    let msg = ''; try { msg = str(x.obj); } catch { /* o __str__ da pessoa também falhou */ }
    if (!f && ['ModuleNotFoundError', 'ImportError'].includes(x.obj.cls.nome)) return erroDe('Runtime.ImportModuleError', `Unable to import module '${modulo}': ${msg}`);
    return { ...erroDe(x.obj.cls.nome, msg, x.rastro.filter(q => q.arq).map(q => `  File "${q.arq}", line ${q.l}, in ${q.nome}\n    ${(c.ler(q.arq) ?? '').split('\n')[q.l - 1]?.trim() ?? ''}\n`)), dormiu: V.dormiu };
  } finally { V = eu; soltarSaida(); V = fora; }
}

// ---- entrada
const DICAS = {
  NameError: 'Esse nome não existe ainda. Confira a escrita e, se era um texto, coloque entre aspas.', IndentationError: 'No Python, os espaços no começo da linha dizem o que está dentro do quê. Use 4 espaços em cada nível.', SyntaxError: 'O Python não entendeu essa linha. Procure parênteses ou aspas abertos e dois-pontos faltando no fim de if, for e def.', ModuleNotFoundError: `No simulador existem: ${[...Object.keys(MODULOS), ...Object.keys(PRELUDIO)].filter(x => !x.includes('.')).sort().join(', ')}.`,
  FileNotFoundError: 'O arquivo não está nesse caminho. Confira com ls a pasta em que você está.', PermissionError: 'Seu usuário não pode mexer nesse arquivo. Rode o script com sudo se ele for do sistema.', KeyError: 'Essa chave não está no dicionário. Use .get(chave) para receber None em vez de erro.', IndexError: 'A lista é menor do que o índice pedido. O primeiro item é o 0.', ZeroDivisionError: 'Alguma conta dividiu por zero.', RecursionError: 'A função se chamou sem parar. Falta uma condição de saída.', KeyboardInterrupt: '',
};
const dicaDe = (n, t) => /'boto3|'botocore/.test(t) ? `O boto3 é um pacote à parte. Instale com o gerenciador de pacotes: ${S.nomePacote(V.c.s, 'boto3')}.` : n === 'TypeError' && /concatenate str|unsupported operand.*'str'/.test(t) ? 'Texto e número não se somam. Converta com int() ou str(), ou use f"...{valor}".' : n === 'ValueError' && /int\(\)|to float/.test(t) ? 'O texto não é um número. Lembre que input() sempre devolve texto.' : /Decimal is not JSON/.test(t) ? 'O DynamoDB devolve números como Decimal, que o json não conhece. Use json.dumps(x, default=str) ou converta com int().' : DICAS[n];
const compilar = src => Analise(lexico(src.replace(/\r\n/g, '\n').replace(/^\ufeff/, ''))).tudo();
export const versaoPython = s => ({ ubuntu: '3.12.3', debian: '3.13.5', fedora: '3.14.0', arch: '3.13.11', rocky: '3.9.25', macos: '3.9.6' })[s.distro] ?? '3.12.3';

function mostrarErro(x, fontes) {
  const { c } = V;
  if (x instanceof ErroSintaxe) { const l = (fontes[V.arq] ?? '').split('\n')[x.l - 1] ?? ''; escrever(`  File "${V.arq}", line ${x.l}\n    ${l.trim()}\n    ${'^'.repeat(Math.max(1, Math.min(40, l.trim().length)))}\n${x.tipo}: ${x.texto}\n`, 'erros'); c.dica(DICAS[x.tipo]); return 1; }
  const { obj, rastro } = x, n = obj.cls.nome;
  if (n === 'SystemExit') { const v = obj.attrs.get('args').v[0]; if (v == null) return 0; if (typeof v === 'bigint') return N(v) & 255; escrever(str(v) + '\n', 'erros'); return 1; }
  let msg = ''; try { msg = str(obj); } catch { /* o __str__ da pessoa também falhou */ }
  const quadros = rastro.filter(q => q.arq), poucos = quadros.length > 8 ? [...quadros.slice(0, 4), null, ...quadros.slice(-2)] : quadros;
  escrever('Traceback (most recent call last):\n' + poucos.map(q => { if (!q) return `  [Previous line repeated ${quadros.length - 6} more times]\n`; const l = (fontes[q.arq] ?? V.c.ler(q.arq) ?? '').split('\n')[q.l - 1]?.trim(); return `  File "${q.arq}", line ${q.l}, in ${q.nome}\n${l && q.arq[0] !== '<' ? `    ${l}\n` : ''}`; }).join('') + `${obj.cls.modulo ?? ''}${n}${msg ? ': ' + msg : ''}\n`, 'erros');
  if (V.infinito) c.dica('O simulador parou o programa porque ele não terminava. Parece um laço sem fim: confira a condição do while.'); else { const d = obj.dica ?? dicaDe(n, msg); if (d) c.dica(d); }
  return n === 'KeyboardInterrupt' ? 130 : 1;
}
function nova(c, arq, argv) { return { c, arq, argv, pasta: arq[0] === '/' ? S.pai(arq) : c.s.cwd, pilha: [{ nome: '<module>', l: 1, arq }], passos: 0, pendente: '', semente: c.conversa?.semente ?? Math.floor(Math.random() * 2 ** 31), mods: {}, dormiu: 0, versao: versaoPython(c.s), global: new Escopo(null) }; }
function correr(src, e) {
  const fontes = { [V.arq]: src }, antes = V; let cod = 0;
  try { escoar(rodarBloco(compilar(src), e)); }
  catch (x0) { V = antes; const x = converter(x0); if (!(x instanceof ErroPy || x instanceof ErroSintaxe)) throw x; cod = mostrarErro(x, fontes); if (x.obj?.cls === ERROS.SystemExit) V.saiu = true; }
  soltarSaida(); return cod;
}
/** Roda um programa inteiro. Devolve o código de saída. */
export function rodarPython(src, arq, argv, c) {
  const fora = V; V = nova(c, arq, argv);
  try { return correr(src, V.global); } finally { V = fora; }
}

// ---- modo interativo: as variáveis vivem aqui, fora do estado salvo. Recarregar a página reinicia a máquina, então nada se perde.
const sessoes = new Map();
export function abrirSessao(c) { const id = String(Date.now()) + sessoes.size; sessoes.set(id, nova(c, '<stdin>', [''])); return id; }
const COMPOSTA = /^\s*(if|for|while|def|class|with|try|@|async)\b|^@/;
/** Uma linha do >>>. Devolve { mais } se falta terminar, ou { saiu, cod }. */
export function linhaSessao(id, bloco, c) {
  const sessao = sessoes.get(id); if (!sessao) return { saiu: true, cod: 0 };
  const ultima = bloco.split('\n').at(-1);
  if (!bloco.trim()) return {};
  try { lexico(bloco); if (COMPOSTA.test(bloco) && ultima.trim()) return { mais: true }; } catch (e) { if (e instanceof ErroSintaxe && e.falta) return { mais: true }; }
  const t = bloco.trim();
  if ((t === 'exit' || t === 'quit') && !sessao.global.v.has(t)) { if (sessao.versao >= '3.13') return { saiu: true, cod: 0 }; c.saida({ t: `Use ${t}() or Ctrl-D (i.e. EOF) to exit` }); return {}; }
  const fora = V; V = Object.assign(sessao, { c, passos: 0, pilha: [{ nome: '<module>', l: 1, arq: '<stdin>' }], pendente: '', infinito: false, saiu: false, stdin: undefined, mostrar: sessao.global });
  try { const cod = correr(bloco, sessao.global); if (sessao.saiu) sessoes.delete(id); return { saiu: sessao.saiu, cod }; } finally { V = fora; }
}

// ---- o comando python3
const DICA_PIP = 'O simulador não baixa pacotes da internet. Funcionam os que já vêm com o Python: math, random, json, csv, re, os, sys, time, datetime, pathlib, subprocess, collections, statistics e urllib.';
export function python3(a, c) {
  const v = versaoPython(c.s), apt = ['ubuntu', 'debian'].includes(c.s.distro);
  if (c.nome === 'python' && apt && !c.s.caixa) return erro(c.s.distro === 'ubuntu' ? "Command 'python' not found, did you mean:\n  command 'python3' from deb python3\n  command 'python' from deb python-is-python3" : `${S.shell(c.s)}: python: command not found`, `No ${S.distro(c.s).curto} o comando é python3.`, 127);
  while (/^-[uBIsSEOq]+$/.test(a[0] ?? '')) a = a.slice(1);
  if (/^(-V|-VV|--version)$/.test(a[0])) return `Python ${v}`;
  if (a[0] === '-c') return a[1] === undefined ? erro('Argument expected for the -c option', "Exemplo: python3 -c 'print(2 + 2)'", 2) : { cod: rodarPython(a[1], '<string>', ['-c', ...a.slice(2)], c) };
  if (a[0] === '-m') return modulo(a.slice(1), c, v);
  if (a[0]?.[0] === '-' && a[0] !== '-') return erro(`Unknown option: ${a[0]}\nusage: python3 [option] ... [-c cmd | -m mod | file | -] [arg] ...`, undefined, 2);
  if (a[0] && a[0] !== '-') {
    const p = S.caminho(c.s, a[0]), src = c.ler(p);
    if (src == null) return S.pasta(c.s, p) ? erro(`/usr/bin/python3: can't find '__main__' module in '${p}'`) : erro(`python3: can't open file '${p}': [Errno 2] No such file or directory`, 'Confira o nome com ls. Para criar um programa: nano ' + a[0], 2);
    return { cod: rodarPython(src, p, a, c) };
  }
  if (c.cano || c.stdin) return { cod: rodarPython(c.stdin, '<stdin>', a[0] ? a : [''], c) };
  c.s.py = { repl: abrirSessao(c), bloco: '' };
  return { saida: `Python ${v} (main, ${new Date().toDateString().slice(4, 10)} ${new Date().getFullYear()}, 09:12:44) [${c.s.distro === 'macos' ? 'Clang 17.0.0 (clang-1700.0.13.5)' : 'GCC ' + { ubuntu: '13.3.0', debian: '14.2.0', fedora: '15.2.1 20251111 (Red Hat 15.2.1-4)', arch: '15.2.1 20251112' }[c.s.distro]}] on ${c.s.distro === 'macos' ? 'darwin' : 'linux'}\nType "help", "copyright", "credits" or "license" for more information.`, dica: 'Este é o modo interativo: cada linha roda na hora. Para sair, exit() ou Ctrl+D.' };
}
function modulo([nome, ...a], c, v) {
  if (nome === 'http.server') {
    const i = a.findIndex(x => x === '-d' || x === '--directory'), raiz = S.caminho(c.s, i < 0 ? '.' : a[i + 1] ?? '.'), porta = +(a.find((x, j) => /^\d+$/.test(x) && j !== i + 1) ?? 8000), u = c.quem ?? (c.root ? 'root' : c.s.usuario);
    if (porta < 1024 && !c.root) return erro('PermissionError: [Errno 13] Permission denied', 'Portas abaixo de 1024 são só do administrador. Use uma maior, como 8000.');
    if (S.portas(c.s).some(p => p.porta === porta)) return erro('OSError: [Errno 98] Address already in use', `Outro programa já usa a porta ${porta}. Veja qual com sudo ss -tulpn.`);
    c.s.processos.push({ pid: 5000 + c.s.historico.length + c.s.processos.length, u, cpu: 0, mem: 0.1, cmd: `python3 -m http.server ${porta}`, porta, raiz });
    return { saida: `Serving HTTP on 0.0.0.0 port ${porta} (http://0.0.0.0:${porta}/) ...`, dica: 'No Linux de verdade ele prende o terminal até o Ctrl+C. Aqui foi para o fundo, para você continuar digitando. Para parar: pkill python3' };
  }
  if (nome === 'json.tool') return { cod: rodarPython('import json, sys\ntry:\n    print(json.dumps(json.loads(open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()), indent=4))\nexcept ValueError as e:\n    print(e, file=sys.stderr)\n    sys.exit(1)', 'json.tool', ['json.tool', ...a], c) };
  if (nome === 'pip') return erro(`/usr/bin/python3: No module named pip`, DICA_PIP);
  if (nome === 'venv') { const p = S.caminho(c.s, a[0] ?? '.venv'); for (const d of ['bin', 'lib', 'include']) S.criarPasta(c.s, `${p}/${d}`); c.s.arquivos[`${p}/pyvenv.cfg`] = `home = /usr/bin\ninclude-system-site-packages = false\nversion = ${v}\n`; c.s.arquivos[`${p}/bin/activate`] = '# ambiente virtual\n'; return { saida: '', dica: `Um ambiente virtual guarda os pacotes de um projeto separados do sistema. Entrar nele: source ${a[0] ?? '.venv'}/bin/activate` }; }
  if (!nome) return erro('Argument expected for the -m option', undefined, 2);
  const p = S.caminho(c.s, nome.replaceAll('.', '/') + '.py'), src = c.ler(p);
  return src == null ? erro(`/usr/bin/python3: No module named ${nome}`) : { cod: rodarPython(src, p, [p, ...a], c) };
}
