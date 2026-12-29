// O vim por dentro: modos, movimentos, operadores e comandos com dois-pontos.
// Sem DOM; a tela fica em telas/terminal.js.

const espaco = c => c === undefined || /\s/.test(c);
const palavra = c => /[\p{L}\p{N}_]/u.test(c ?? '');
const tipo = (c, G) => (espaco(c) ? 0 : G || palavra(c) ? 1 : 2);
const PARES = { '(': ')', '[': ']', '{': '}', '<': '>' };
const recuo = t => t.match(/^\s*/)[0];

export function novoVim({ caminho, texto, novo, leitura, linha }) {
  const l = texto.replace(/\n$/, '').split('\n');
  return {
    caminho,
    l,
    y: Math.min(l.length, linha ?? 1) - 1,
    x: 0,
    quer: 0,
    modo: 'normal',
    msg: !caminho
      ? ''
      : `"${caminho}" ${novo ? '[New]' : `${leitura ? '[readonly] ' : ''}${texto ? l.length : 0}L, ${new Blob([texto]).size}B`}`,
    cmd: '',
    pend: [],
    reg: null,
    desf: [],
    ref: [],
    sujo: false,
    busca: null,
    fita: [],
    ultima: [],
    mudou: false,
    nu: false,
    leitura,
    ini: null,
    acao: null,
    ext: caminho.match(/\.(\w+)$/)?.[1] ?? '',
  };
}

/** Cola um texto inteiro de uma vez, sem recuo automático. Com `tudo`, troca o arquivo todo. */
export function colarVim(v, t, tudo) {
  guardar(v);
  const novas = t.replace(/\r/g, '').split('\n');
  if (tudo) {
    if (novas.at(-1) === '') novas.pop();
    v.l = novas;
    v.y = v.x = 0;
    v.modo = 'normal';
    v.msg = '';
    return;
  }
  const a = v.l[v.y].slice(0, v.x);
  const b = v.l[v.y].slice(v.x);
  novas[0] = a + novas[0];
  const x = novas.at(-1).length;
  novas[novas.length - 1] += b;
  v.l.splice(v.y, 1, ...novas);
  v.y += novas.length - 1;
  v.x = x;
  assentar(v);
}

export const textoVim = v => (v.l.length === 1 && !v.l[0] ? '' : v.l.join('\n') + '\n');

const guardar = v => {
  v.desf.push({ l: [...v.l], y: v.y, x: v.x });
  if (v.desf.length > 200) v.desf.shift();
  v.ref = [];
  v.sujo = v.mudou = true;
};

function assentar(v) {
  v.y = Math.max(0, Math.min(v.y, v.l.length - 1));
  v.x = Math.max(0, Math.min(v.x, v.l[v.y].length - (v.modo === 'normal' ? 1 : 0)));
}

function voltar(v, de, para, msg) {
  const a = v[de].pop();
  if (!a) {
    v.msg = msg;
    return;
  }
  v[para].push({ l: [...v.l], y: v.y, x: v.x });
  v.l = a.l;
  v.y = a.y;
  v.x = a.x;
  v.sujo = true;
}

/** Anda uma posição no texto, passando de uma linha para outra. */
const passo = (v, p, d) => {
  let { y, x } = p;
  x += d;
  if (x < 0) {
    if (!y) return null;
    y--;
    x = v.l[y].length;
  } else if (x > v.l[y].length) {
    if (y + 1 >= v.l.length) return null;
    y++;
    x = 0;
  }
  return { y, x };
};

function adiante(v, p, G) {
  const t = q => tipo(v.l[q.y][q.x], G);
  let q = p;
  let a = t(q);
  while (a && q && t(q) === a) q = passo(v, q, 1);
  while (q && !t(q)) {
    q = passo(v, q, 1);
    if (q && !v.l[q.y].length) break;
  }
  return q ?? { y: v.l.length - 1, x: v.l.at(-1).length };
}

function atras(v, p, G) {
  const t = q => tipo(v.l[q.y][q.x], G);
  let q = passo(v, p, -1);
  while (q && !t(q)) q = passo(v, q, -1);
  if (!q) return { y: 0, x: 0 };
  const a = t(q);
  for (let r; q.x > 0 && (r = { y: q.y, x: q.x - 1 }) && t(r) === a;) q = r;
  return q;
}

function fimPalavra(v, p, G) {
  const t = q => tipo(v.l[q.y][q.x], G);
  let q = passo(v, p, 1);
  while (q && !t(q)) q = passo(v, q, 1);
  if (!q) return p;
  const a = t(q);
  while (t({ y: q.y, x: q.x + 1 }) === a) q = { y: q.y, x: q.x + 1 };
  return q;
}

function procurar(v, d) {
  if (!v.busca) {
    v.msg = 'E35: No previous regular expression';
    return null;
  }
  let re;
  try {
    re = new RegExp(v.busca, 'g');
  } catch {
    re = new RegExp(v.busca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  }
  const todos = v.l.flatMap((t, y) =>
    [...t.matchAll(re)].filter(m => m[0]).map(m => ({ y, x: m.index })),
  );
  if (!todos.length) {
    v.msg = `E486: Pattern not found: ${v.busca}`;
    v.erro = true;
    return null;
  }
  const depois = p => p.y > v.y || (p.y === v.y && p.x > v.x);
  const antes = p => p.y < v.y || (p.y === v.y && p.x < v.x);
  const a = d > 0 ? todos.find(depois) : todos.findLast(antes);
  if (!a) {
    v.msg = d > 0 ? 'search hit BOTTOM, continuing at TOP' : 'search hit TOP, continuing at BOTTOM';
  }
  return a ?? (d > 0 ? todos[0] : todos.at(-1));
}

function par(v) {
  const abre = Object.keys(PARES).slice(0, 3);
  const fecha = abre.map(k => PARES[k]);
  let p = { y: v.y, x: v.x };
  while (p.x < v.l[p.y].length && ![...abre, ...fecha].includes(v.l[p.y][p.x])) p.x++;
  const c = v.l[p.y][p.x];
  if (!c) return null;
  const d = abre.includes(c) ? 1 : -1;
  const outro = d > 0 ? PARES[c] : abre[fecha.indexOf(c)];
  for (let n = 0, q = p; q; q = passo(v, q, d)) {
    const z = v.l[q.y][q.x];
    if (z === c) {
      n++;
    } else if (z === outro && --n === 0) {
      return q;
    }
  }
  return null;
}

/** Objetos de texto: iw, aw, i", a(, ip... */
function objeto(v, a, o) {
  const t = v.l[v.y];
  if (o === 'w' || o === 'W') {
    const G = o === 'W';
    const k = tipo(t[v.x], G);
    let i = v.x;
    let f = v.x;
    while (i > 0 && tipo(t[i - 1], G) === k) i--;
    while (f + 1 < t.length && tipo(t[f + 1], G) === k) f++;
    if (a === 'a') while (f + 1 < t.length && espaco(t[f + 1])) f++;
    return { de: { y: v.y, x: i }, y: v.y, x: f, incl: true };
  }
  if ('"\'`'.includes(o)) {
    const ps = [...t].flatMap((c, i) => (c === o && t[i - 1] !== '\\' ? [i] : []));
    for (let i = 0; i + 1 < ps.length; i += 2) {
      if (v.x <= ps[i + 1]) {
        return {
          de: { y: v.y, x: ps[i] + (a === 'i' ? 1 : 0) },
          y: v.y,
          x: ps[i + 1] + (a === 'i' ? 0 : 1),
        };
      }
    }
    return null;
  }
  if (o === 'p') {
    let i = v.y;
    let f = v.y;
    while (i > 0 && v.l[i - 1].trim()) i--;
    while (f + 1 < v.l.length && v.l[f + 1].trim()) f++;
    if (a === 'a') while (f + 1 < v.l.length && !v.l[f + 1].trim()) f++;
    return { de: { y: i, x: 0 }, y: f, x: 0, linha: true };
  }
  const ab = { b: '(', B: '{', ')': '(', ']': '[', '}': '{', '>': '<' }[o] ?? o;
  const fe = PARES[ab];
  if (!fe) return null;
  let i = null;
  for (let n = 0, q = { y: v.y, x: v.x }; q; q = passo(v, q, -1)) {
    const c = v.l[q.y][q.x];
    if (c === fe && !(q.y === v.y && q.x === v.x)) {
      n++;
    } else if (c === ab && n-- === 0) {
      i = q;
      break;
    }
  }
  if (!i) return null;
  for (let n = 0, q = passo(v, i, 1); q; q = passo(v, q, 1)) {
    const c = v.l[q.y][q.x];
    if (c === ab) {
      n++;
    } else if (c === fe && n-- === 0) {
      return a === 'i' ? { de: passo(v, i, 1), ...q } : { de: i, ...q, incl: true };
    }
  }
  return null;
}

/**
 * Para onde o cursor vai: { y, x, linha, incl }, 'falta' se faltam teclas, null se não é movimento.
 */
function movimento(v, ks, i, n, op) {
  const k = ks[i];
  const t = v.l[v.y];
  const vezes = f => {
    let p = { y: v.y, x: v.x };
    for (let j = 0; j < (n || 1); j++) p = f(p);
    return p;
  };
  const N = n || 1;
  switch (k) {
    case 'h':
    case 'ArrowLeft':
    case 'Backspace':
      return { y: v.y, x: Math.max(0, v.x - N) };
    case 'l':
    case 'ArrowRight':
    case ' ':
      return { y: v.y, x: Math.min(t.length - (op ? 0 : 1), v.x + N) };
    case 'j':
    case 'ArrowDown':
    case 'Enter':
    case '+':
      return v.y + 1 >= v.l.length
        ? null
        : {
            y: Math.min(v.l.length - 1, v.y + N),
            x: k === 'Enter' || k === '+' ? 0 : v.quer,
            linha: true,
            vert: k !== 'Enter' && k !== '+',
          };
    case 'k':
    case 'ArrowUp':
      return v.y ? { y: Math.max(0, v.y - N), x: v.quer, linha: true, vert: true } : null;
    case 'w':
    case 'W': {
      if (op === 'c' && !espaco(t[v.x])) {
        return {
          ...vezes(p =>
            fimPalavra(
              v,
              tipo(v.l[p.y][p.x + 1], k === 'W') !== tipo(v.l[p.y][p.x], k === 'W') &&
                p.x === v.x &&
                p.y === v.y
                ? { y: p.y, x: p.x - 1 }
                : p,
              k === 'W',
            ),
          ),
          incl: true,
        };
      }
      const p = vezes(q => adiante(v, q, k === 'W'));
      return op && p.y > v.y ? { y: v.y, x: t.length } : p;
    }
    case 'b':
    case 'B':
      return vezes(p => atras(v, p, k === 'B'));
    case 'e':
    case 'E':
      return { ...vezes(p => fimPalavra(v, p, k === 'E')), incl: true };
    case '0':
    case 'Home':
      return { y: v.y, x: 0 };
    case '^':
      return { y: v.y, x: recuo(t).length };
    case '$':
    case 'End':
      return { y: v.y, x: Math.max(0, t.length - 1), incl: true, fim: true };
    case 'G': {
      const y = n ? Math.min(v.l.length, n) - 1 : v.l.length - 1;
      return { y, x: recuo(v.l[y]).length, linha: true };
    }
    case 'g':
      if (ks[i + 1] === undefined) return 'falta';
      return ks[i + 1] === 'g' ? { y: Math.min(v.l.length, N) - 1, x: 0, linha: true } : null;
    case 'f':
    case 'F':
    case 't':
    case 'T': {
      const c = ks[i + 1];
      if (c === undefined) return 'falta';
      v.salto = [k, c];
      return saltar(v, k, c, N);
    }
    case ';':
      return v.salto ? saltar(v, ...v.salto, N) : null;
    case '%': {
      const p = par(v);
      return p && { ...p, incl: true };
    }
    case '{':
      return vezes(p => {
        let y = p.y - 1;
        while (y > 0 && v.l[y].trim()) y--;
        return { y: Math.max(0, y), x: 0 };
      });
    case '}':
      return vezes(p => {
        let y = p.y + 1;
        while (y < v.l.length - 1 && v.l[y].trim()) y++;
        return { y: Math.min(v.l.length - 1, y), x: 0 };
      });
    case 'n':
      return procurar(v, 1);
    case 'N':
      return procurar(v, -1);
    case '*': {
      const m = objeto(v, 'i', 'w');
      v.busca = `\\b${t.slice(m.de.x, m.x + 1).replace(/\W/g, '\\$&')}\\b`;
      return procurar(v, 1);
    }
    case 'i':
    case 'a':
      if (!op) return null;
      return ks[i + 1] === undefined ? 'falta' : objeto(v, k, ks[i + 1]);
    default:
      return null;
  }
}

function saltar(v, k, c, n) {
  const t = v.l[v.y];
  let x = v.x;
  for (let j = 0; j < n; j++) {
    x = 'ft'.includes(k)
      ? t.indexOf(c, x + 1 + (k === 't' && t[x + 1] === c && j === 0 && v.salto.usado ? 1 : 0))
      : t.lastIndexOf(c, x - 1);
    if (x < 0) return null;
  }
  return { y: v.y, x: k === 't' ? x - 1 : k === 'T' ? x + 1 : x, incl: 'ft'.includes(k) };
}

/** Aplica d, c, y, > ou < entre dois pontos. */
function operar(v, op, a, b, linha, incl) {
  if (a.y > b.y || (a.y === b.y && a.x > b.x)) [a, b] = [b, a];
  if (op === '>' || op === '<') {
    guardar(v);
    for (let y = a.y; y <= b.y; y++) {
      v.l[y] = op === '>' ? v.l[y] && '    ' + v.l[y] : v.l[y].replace(/^(\t| {1,4})/, '');
    }
    v.y = a.y;
    v.x = recuo(v.l[v.y]).length;
    return;
  }
  const fx = b.x + (incl ? 1 : 0);
  const t = linha
    ? v.l.slice(a.y, b.y + 1)
    : a.y === b.y
      ? [v.l[a.y].slice(a.x, fx)]
      : [v.l[a.y].slice(a.x), ...v.l.slice(a.y + 1, b.y), v.l[b.y].slice(0, fx)];
  v.reg = { t, linha };
  const n = b.y - a.y + 1;
  if (n > 2 && linha) v.msg = op === 'y' ? `${n} lines yanked` : `${n} fewer lines`;
  if (op === 'y') {
    v.y = a.y;
    if (!linha) v.x = a.x;
    return;
  }
  guardar(v);
  if (linha) {
    if (op === 'c') {
      v.l.splice(a.y, n, recuo(v.l[a.y]));
      v.y = a.y;
      v.x = v.l[a.y].length;
    } else {
      v.l.splice(a.y, n);
      if (!v.l.length) {
        v.l.push('');
        v.msg = '--No lines in buffer--';
      }
      v.y = Math.min(a.y, v.l.length - 1);
      v.x = recuo(v.l[v.y]).length;
    }
  } else {
    v.l.splice(a.y, n, v.l[a.y].slice(0, a.x) + v.l[b.y].slice(fx));
    v.y = a.y;
    v.x = a.x;
  }
  if (op === 'c') v.modo = 'insert';
}

function colar(v, depois, n) {
  if (!v.reg) {
    v.msg = 'E353: Nothing in register "';
    return;
  }
  guardar(v);
  const { t, linha } = v.reg;
  const xs = Array.from({ length: n }, () => t);
  if (linha) {
    const y = v.y + (depois ? 1 : 0);
    v.l.splice(y, 0, ...xs.flat());
    v.y = y;
    v.x = recuo(v.l[y]).length;
    return;
  }
  const l = v.l[v.y];
  const x = Math.min(l.length, v.x + (depois ? 1 : 0));
  const todo = xs
    .map(z => z.join('\n'))
    .join('')
    .split('\n');
  todo[0] = l.slice(0, x) + todo[0];
  const fim = todo.at(-1).length;
  todo[todo.length - 1] += l.slice(x);
  v.l.splice(v.y, 1, ...todo);
  v.x = todo.length > 1 ? x : fim - 1;
}

const inserir = (v, x) => {
  guardar(v);
  v.modo = 'insert';
  if (x !== undefined) v.x = x;
};

function normal(v, k) {
  v.pend.push(k);
  const ks = v.pend;
  let i = 0;
  const num = () => {
    let n = '';
    while (/^\d$/.test(ks[i] ?? '') && (n || ks[i] !== '0')) n += ks[i++];
    return +n;
  };
  const n = num();
  const c = ks[i];
  const N = n || 1;
  const t = v.l[v.y];
  const visual = v.modo !== 'normal';
  if (c === undefined) return; // só a contagem até aqui
  const pronto = () => {
    v.pend = [];
  };
  if (visual) {
    const linha = v.modo === 'vlinha';
    const op = { x: 'd', d: 'd', X: 'd', s: 'c', c: 'c', y: 'y', '>': '>', '<': '<' }[c];
    if (c === 'Escape' || (c === 'v' && !linha) || (c === 'V' && linha)) {
      v.modo = 'normal';
      return pronto();
    }
    if (c === 'v' || c === 'V') {
      v.modo = c === 'V' ? 'vlinha' : 'visual';
      return pronto();
    }
    if (c === 'o') {
      const p = v.ini;
      v.ini = { y: v.y, x: v.x };
      Object.assign(v, p);
      return pronto();
    }
    if (c === ':') {
      v.modo = 'cmd';
      v.cmd = ":'<,'>";
      v.faixa = [Math.min(v.ini.y, v.y), Math.max(v.ini.y, v.y)];
      return pronto();
    }
    if (op) {
      v.modo = 'normal';
      operar(v, op, v.ini, { y: v.y, x: v.x }, linha || op === '>' || op === '<', true);
      return pronto();
    }
    if (c === '~') {
      v.modo = 'normal';
      guardar(v);
      const [a, b] = v.ini.y < v.y || (v.ini.y === v.y && v.ini.x <= v.x) ? [v.ini, v] : [v, v.ini];
      const [ay, ax, by, bx] = [a.y, a.x, b.y, b.x];
      for (let y = ay; y <= by; y++) {
        v.l[y] = [...v.l[y]]
          .map((z, x) =>
            linha || ((y > ay || x >= ax) && (y < by || x <= bx))
              ? z === z.toUpperCase()
                ? z.toLowerCase()
                : z.toUpperCase()
              : z,
          )
          .join('');
      }
      return pronto();
    }
    const m = movimento(v, ks, i, n, 'v');
    if (m === 'falta') return;
    if (m) {
      if (m.de) v.ini = m.de;
      v.y = m.y;
      v.x = m.x;
      if (!m.vert) v.quer = v.x;
    }
    return pronto();
  }
  if ('dcy><'.includes(c)) {
    i++;
    const total = N * (num() || 1);
    if (ks[i] === undefined) return;
    if (ks[i] === c) {
      operar(v, c, { y: v.y, x: 0 }, { y: Math.min(v.l.length - 1, v.y + total - 1), x: 0 }, true);
      return pronto();
    }
    const m = movimento(
      v,
      ks,
      i,
      total * (n || ks.slice(1, i).some(x => /\d/.test(x)) || ks[i] !== 'G' ? 1 : 0),
      c,
    );
    if (m === 'falta') return;
    if (m) operar(v, c, m.de ?? { y: v.y, x: v.x }, m, m.linha, m.incl && !(m.fim && !t.length));
    return pronto();
  }
  if (c === 'r') {
    const z = ks[i + 1];
    if (z === undefined) return;
    if (z.length === 1 && v.x + N <= t.length) {
      guardar(v);
      v.l[v.y] = t.slice(0, v.x) + z.repeat(N) + t.slice(v.x + N);
      v.x += N - 1;
    }
    return pronto();
  }
  if (c === 'Z') {
    if (ks[i + 1] === undefined) return;
    pronto();
    v.acao = ks[i + 1] === 'Z' ? { gravar: v.sujo, sair: true } : { sair: true };
    return;
  }
  if (c === 'z') {
    if (ks[i + 1] === undefined) return;
    return pronto();
  }
  const m = movimento(v, ks, i, n);
  if (m === 'falta') return;
  if (m) {
    v.y = m.y;
    v.x = m.x;
    if (!m.vert) v.quer = m.fim ? 1e9 : v.x;
    return pronto();
  }
  pronto();
  switch (c) {
    case 'i':
    case 'Insert':
      return inserir(v);
    case 'a':
      return inserir(v, Math.min(t.length, v.x + 1));
    case 'I':
      return inserir(v, recuo(t).length);
    case 'A':
      return inserir(v, t.length);
    case 'o':
      guardar(v);
      v.l.splice(++v.y, 0, recuoNovo(v, t));
      v.x = v.l[v.y].length;
      v.modo = 'insert';
      return;
    case 'O':
      guardar(v);
      v.l.splice(v.y, 0, recuo(t));
      v.x = v.l[v.y].length;
      v.modo = 'insert';
      return;
    case 'x':
    case 'Delete':
      if (t.length) {
        operar(v, 'd', { y: v.y, x: v.x }, { y: v.y, x: Math.min(t.length, v.x + N) }, false);
      }
      return;
    case 'X':
      if (v.x) operar(v, 'd', { y: v.y, x: Math.max(0, v.x - N) }, { y: v.y, x: v.x }, false);
      return;
    case 's':
      return operar(v, 'c', { y: v.y, x: v.x }, { y: v.y, x: Math.min(t.length, v.x + N) }, false);
    case 'S':
      return operar(v, 'c', { y: v.y, x: 0 }, { y: v.y, x: 0 }, true);
    case 'D':
      return operar(v, 'd', { y: v.y, x: v.x }, { y: v.y, x: t.length }, false);
    case 'C':
      return operar(v, 'c', { y: v.y, x: v.x }, { y: v.y, x: t.length }, false);
    case 'Y':
      return operar(v, 'y', { y: v.y, x: 0 }, { y: v.y, x: 0 }, true);
    case 'p':
      return colar(v, true, N);
    case 'P':
      return colar(v, false, N);
    case 'u':
      return voltar(v, 'desf', 'ref', 'Already at oldest change');
    case 'C-r':
      return voltar(v, 'ref', 'desf', 'Already at newest change');
    case 'J':
      if (v.y + 1 < v.l.length) {
        guardar(v);
        const b = v.l[v.y + 1].trimStart();
        v.x = t.length;
        v.l.splice(v.y, 2, t.trimEnd() + (b ? ' ' : '') + b);
      }
      return;
    case '~':
      if (t) {
        guardar(v);
        const z = t[v.x];
        v.l[v.y] =
          t.slice(0, v.x) +
          (z === z.toUpperCase() ? z.toLowerCase() : z.toUpperCase()) +
          t.slice(v.x + 1);
        v.x++;
      }
      return;
    case 'v':
      v.modo = 'visual';
      v.ini = { y: v.y, x: v.x };
      return;
    case 'V':
      v.modo = 'vlinha';
      v.ini = { y: v.y, x: v.x };
      return;
    case ':':
    case '/':
    case '?':
      v.modo = 'cmd';
      v.cmd = c;
      v.faixa = null;
      return;
    case 'C-d':
      v.y += 10;
      return;
    case 'C-u':
      v.y -= 10;
      return;
    case 'C-f':
    case 'PageDown':
      v.y += 20;
      return;
    case 'C-b':
    case 'PageUp':
      v.y -= 20;
      return;
    case '.':
      if (v.ultima.length) {
        v.repete = true;
        for (const z of v.ultima) teclar(v, z);
        v.repete = false;
      }
      return;
    case 'C-c':
      v.msg = 'Type  :qa!  and press <Enter> to abandon all changes and exit Vim';
      return;
  }
}

const recuoNovo = (v, t) =>
  recuo(t) + (['py'].includes(v.ext) && /:\s*(#.*)?$/.test(t) ? '    ' : '');

function escrita(v, k) {
  const t = v.l[v.y];
  const a = t.slice(0, v.x);
  const b = t.slice(v.x);
  switch (k) {
    case 'Escape':
    case 'C-c':
    case 'C-[':
      v.modo = 'normal';
      if (v.x) v.x--;
      v.quer = v.x;
      return;
    case 'Enter': {
      const r = ['py', 'yaml', 'yml', 'sh', 'html', 'js', 'css', 'conf'].includes(v.ext)
        ? recuoNovo(v, a)
        : '';
      v.l.splice(v.y, 1, a, r + b.trimStart());
      if (!r) v.l[v.y + 1] = b;
      v.y++;
      v.x = r.length;
      return;
    }
    case 'Backspace':
      if (v.x) {
        const n =
          /^ +$/.test(a) && ['py', 'yaml', 'yml'].includes(v.ext)
            ? ((v.x - 1) % (v.ext === 'py' ? 4 : 2)) + 1
            : 1;
        v.l[v.y] = a.slice(0, -n) + b;
        v.x -= n;
      } else if (v.y) {
        v.x = v.l[v.y - 1].length;
        v.l.splice(v.y - 1, 2, v.l[v.y - 1] + t);
        v.y--;
      }
      return;
    case 'Delete':
      if (b) {
        v.l[v.y] = a + b.slice(1);
      } else if (v.y + 1 < v.l.length) {
        v.l.splice(v.y, 2, t + v.l[v.y + 1]);
      }
      return;
    case 'C-w': {
      const x = a.trimEnd().replace(/([\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]+)$/u, '');
      v.l[v.y] = x + b;
      v.x = x.length;
      return;
    }
    case 'ArrowLeft':
      v.x = Math.max(0, v.x - 1);
      return;
    case 'ArrowRight':
      v.x = Math.min(t.length, v.x + 1);
      return;
    case 'ArrowUp':
      v.y = Math.max(0, v.y - 1);
      return;
    case 'ArrowDown':
      v.y = Math.min(v.l.length - 1, v.y + 1);
      return;
    case 'Home':
      v.x = 0;
      return;
    case 'End':
      v.x = t.length;
      return;
    case 'Tab':
      k = { py: '    ', yaml: '  ', yml: '  ' }[v.ext] ?? '\t';
      break;
    default:
      if (k.length > 2 || /^C-/.test(k)) return;
  }
  v.l[v.y] = a + k + b;
  v.x += k.length;
}

function dois(v, texto) {
  // comandos com dois-pontos
  const m = texto.match(/^(%|(?:'<,'>)|(?:[\d.$]+(?:,[\d.$]+)?))?\s*(.*)$/);
  const num = z => (z === '.' ? v.y : z === '$' ? v.l.length - 1 : +z - 1);
  const [de, ate = de] =
    m[1] === '%'
      ? [0, v.l.length - 1]
      : m[1] === "'<,'>"
        ? v.faixa
        : m[1]
          ? m[1].split(',').map(num)
          : [v.y, v.y];
  const c = m[2].trim();
  if (!c) {
    if (m[1]) {
      v.y = ate;
      v.x = 0;
    }
    return;
  }
  const s = c.match(/^s(?:ubstitute)?([/#|,])(.*)$/);
  if (s) {
    const p = s[2].split(new RegExp(`(?<!\\\\)\\${s[1]}`));
    const [a, b = '', op = ''] = p;
    let re;
    try {
      re = new RegExp(
        (a || v.busca || '').replace(/\\([+?|(){}<>])|([+?|(){}])/g, (_, e, l) =>
          e ? ({ '<': '\\b', '>': '\\b' }[e] ?? e) : '\\' + l,
        ),
        (op.includes('g') ? 'g' : '') + (op.includes('i') ? 'i' : ''),
      );
    } catch {
      v.msg = `E486: Pattern not found: ${a}`;
      v.erro = true;
      return;
    }
    let n = 0;
    let ls = 0;
    const novo = v.l.map((t, y) => {
      if (y < de || y > ate || !a) return t;
      const r = t.replace(re, (...x) => {
        n++;
        return b.replace(/\\(\d)|&|\\([/&])/g, (_, d, e) => (d ? (x[d] ?? '') : (e ?? x[0])));
      });
      if (r !== t) ls++;
      return r;
    });
    if (!n) {
      v.msg = `E486: Pattern not found: ${a}`;
      v.erro = true;
      return;
    }
    guardar(v);
    v.l = novo.flatMap(t => t.split('\\r'));
    v.y = Math.min(ate, v.l.length - 1);
    if (n > 2) v.msg = `${n} substitutions on ${ls} line${ls > 1 ? 's' : ''}`;
    return;
  }
  const g = c.match(/^(wq?a?|x|up)(!?)(?:\s+(\S+))?$/);
  if (g) {
    if (v.leitura && !g[2] && !g[3]) {
      v.msg = "E45: 'readonly' option is set (add ! to override)";
      v.erro = true;
      return;
    }
    v.acao = { gravar: true, como: g[3], sair: /q|x/.test(g[1]) };
    return;
  }
  if (/^(q|qa|quit)$/.test(c)) {
    if (v.sujo) {
      v.msg = 'E37: No write since last change (add ! to override)';
      v.erro = true;
    } else {
      v.acao = { sair: true };
    }
    return;
  }
  if (/^(qa?|quit)!$/.test(c)) {
    v.acao = { sair: true };
    return;
  }
  if (/^(set )?(nu|number)$/.test(c)) {
    v.nu = true;
    return;
  }
  if (/^set (nonu|nonumber|nu!)$/.test(c)) {
    v.nu = false;
    return;
  }
  if (/^(set|syntax|syn|noh|nohlsearch|filetype|colorscheme)/.test(c)) {
    if (/^noh/.test(c)) v.busca = null;
    return;
  }
  if (/^d(elete)?$/.test(c)) return operar(v, 'd', { y: de, x: 0 }, { y: ate, x: 0 }, true);
  if (/^y(ank)?$/.test(c)) return operar(v, 'y', { y: de, x: 0 }, { y: ate, x: 0 }, true);
  if (c === 'u') return voltar(v, 'desf', 'ref', 'Already at oldest change');
  v.msg = `E492: Not an editor command: ${texto}`;
  v.erro = true;
}

/** Uma tecla: um caractere, um nome como "Escape" e "Enter", ou "C-r" para Ctrl+R. */
export function teclar(v, k) {
  if (v.modo === 'normal' && !v.pend.length && !v.repete) v.fita = [];
  if (!v.repete) v.fita.push(k);
  v.msg = '';
  v.erro = false;
  if (v.modo === 'insert') {
    escrita(v, k);
  } else if (v.modo === 'cmd') {
    if (k === 'Escape' || k === 'C-c') {
      v.modo = 'normal';
    } else if (k === 'Backspace') {
      v.cmd = v.cmd.slice(0, -1);
      if (!v.cmd) v.modo = 'normal';
    } else if (k === 'Enter') {
      v.modo = 'normal';
      const t = v.cmd.slice(1);
      if (v.cmd[0] === ':') {
        dois(v, t);
      } else {
        if (t) v.busca = t;
        const p = procurar(v, v.cmd[0] === '/' ? 1 : -1);
        if (p) {
          v.y = p.y;
          v.x = v.quer = p.x;
        }
      }
    } else if (k.length === 1) {
      v.cmd += k;
    }
  } else if (k === 'Escape' && v.modo === 'normal') {
    v.pend = [];
  } else {
    normal(v, k);
  }
  if (v.modo === 'normal' && !v.pend.length) {
    if (v.mudou && !v.repete && !/^(u|C-r|:|\.)$/.test(v.fita[0])) v.ultima = v.fita;
    v.mudou = false;
  }
  if (v.modo !== 'cmd') assentar(v);
}
