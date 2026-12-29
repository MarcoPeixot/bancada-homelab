// Um Python pequeno, interpretado aqui mesmo (sem eval): o bastante para aprender e escrever
// scripts.
// Valores: int = bigint, float = number, str = string, None = null, list = Array. O resto são as
// classes abaixo.

/**
 * O programa pediu input() e não há resposta: quem chamou guarda a linha e roda de novo com a
 * resposta.
 */
export class PrecisaEntrada {
  constructor(pergunta) {
    this.pergunta = pergunta;
  }
}

export class ErroPy {
  constructor(obj) {
    this.obj = obj;
    this.rastro = execucao.pilha.map(q => ({ ...q }));
  }
}

export class ErroSintaxe {
  constructor(texto, l, tipo = 'SyntaxError', falta = false) {
    Object.assign(this, { texto, l, tipo, falta });
  }
}

export class Tupla {
  constructor(v) {
    this.v = v;
  }
}

export class Mapa {
  // base de dict e set
  constructor(pares = []) {
    this.m = new Map();
    for (const [k, v] of pares) this.set(k, v);
  }
  set(k, v) {
    const h = chave(k);
    const x = this.m.get(h);
    if (x) {
      x[1] = v;
    } else {
      this.m.set(h, [k, v]);
    }
  }
  get(k) {
    return this.m.get(chave(k))?.[1];
  }
  has(k) {
    return this.m.has(chave(k));
  }
  del(k) {
    return this.m.delete(chave(k));
  }
  chaves() {
    return [...this.m.values()].map(x => x[0]);
  }
}

export class Dic extends Mapa {}

export class Conj extends Mapa {
  constructor(itens = []) {
    super(itens.map(k => [k, true]));
  }
}

export class Faixa {
  constructor(a, b, p) {
    Object.assign(this, { a, b, p });
  }
  get n() {
    const { a, b, p } = this;
    const t = p > 0n ? (b - a + p - 1n) / p : (a - b - p - 1n) / -p;
    return t > 0n ? t : 0n;
  }
}

export class Bytes {
  constructor(v) {
    this.v = v;
  }
}

export class Fun {
  constructor(o) {
    Object.assign(this, o);
  }
}

export class Nat {
  constructor(nome, f, liga) {
    Object.assign(this, { nome, f, liga });
  }
}

export class Metodo {
  constructor(eu, f) {
    Object.assign(this, { eu, f });
  }
}

export class Prop {
  constructor(f) {
    this.f = f;
  }
}

export class Estatico {
  constructor(f, classe) {
    Object.assign(this, { f, classe });
  }
}

export class Classe {
  constructor(nome, bases = [], attrs = {}, nova) {
    Object.assign(this, { nome, bases, attrs: new Map(Object.entries(attrs)), nova });
    this.mro = [this, ...bases.flatMap(b => b.mro)].filter((x, i, l) => l.lastIndexOf(x) === i);
  }
}

export class Obj {
  constructor(cls) {
    this.cls = cls;
    this.attrs = new Map();
  }
}

export class Super {
  constructor(eu, cls) {
    Object.assign(this, { eu, cls });
  }
}

export class Modulo {
  constructor(nome, attrs) {
    this.nome = nome;
    this.attrs = new Map(Object.entries(attrs));
  }
}

export class Gerador {
  constructor(it) {
    this.it = it;
  }
}

export class Arquivo {
  constructor(p, modo, texto) {
    Object.assign(this, { p, modo, texto, i: 0, fechado: false });
  }
}

export class Escopo {
  constructor(pai, classe) {
    this.v = new Map();
    this.pai = pai;
    this.raiz = pai?.raiz ?? this;
    this.classe = classe;
  }
}

export let execucao = null; // a execução em andamento: contexto do shell, pilha de chamadas, saída pendente

/** Troca a execução em andamento e devolve a nova. */
export const trocarExecucao = v => (execucao = v);
export const PASSOS = 4e6;
export const nat = (nome, f) => new Nat(nome, f);
export const I = n => BigInt(Math.trunc(n));
export const N = x => Number(x);

export function lancar(tipo, ...args) {
  const o = new Obj(ERROS[tipo]);
  o.attrs.set('args', new Tupla(args));
  throw new ErroPy(o);
}

export const TIPOS = {};
export const ERROS = {};

export const tipoDe = v =>
  v === null
    ? TIPOS.NoneType
    : typeof v === 'bigint'
      ? TIPOS.int
      : typeof v === 'number'
        ? TIPOS.float
        : typeof v === 'string'
          ? TIPOS.str
          : typeof v === 'boolean'
            ? TIPOS.bool
            : Array.isArray(v)
              ? TIPOS.list
              : v instanceof Obj
                ? v.cls
                : v instanceof Dic
                  ? TIPOS.dict
                  : v instanceof Conj
                    ? TIPOS.set
                    : v instanceof Tupla
                      ? TIPOS.tuple
                      : v instanceof Faixa
                        ? TIPOS.range
                        : v instanceof Bytes
                          ? TIPOS.bytes
                          : v instanceof Classe
                            ? TIPOS.type
                            : v instanceof Gerador
                              ? TIPOS.generator
                              : v instanceof Modulo
                                ? TIPOS.module
                                : v instanceof Arquivo
                                  ? TIPOS.TextIOWrapper
                                  : v instanceof Fun
                                    ? TIPOS.function
                                    : v instanceof Metodo
                                      ? TIPOS.method
                                      : TIPOS.builtin_function_or_method;

export function chave(k) {
  if (typeof k === 'string') return 's' + k;
  if (k === null) return 'N';
  if (typeof k === 'bigint' || typeof k === 'boolean' || typeof k === 'number') {
    return 'n' + Number(k);
  }
  if (k instanceof Tupla) return 't' + k.v.map(chave).join('\u0001');
  if (Array.isArray(k) || k instanceof Mapa) {
    lancar('TypeError', `unhashable type: '${tipoDe(k).nome}'`);
  }
  return 'o' + ident(k);
}

const IDS = new WeakMap();
let ultimo = 0;

export const ident = o => {
  if (!IDS.has(o)) IDS.set(o, ++ultimo);
  return IDS.get(o);
};
/** O último número dado por ident. Uma sessão refeita volta a contar de onde a original começou. */
export const contagem = () => ultimo;
export const contarDe = n => (ultimo = n);

export class Estouro {} // passou do tempo limite: nem o except da pessoa segura
