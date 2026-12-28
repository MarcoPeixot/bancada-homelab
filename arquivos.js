// Comandos de arquivos e de texto. Cada um recebe (argumentos, contexto) e devolve o que imprime:
// texto, lista de itens, ou { saida, erro, dica, cod }.
import { apagar, caminho, casa, criarPasta, dentro, dono, existe, filhos, gravar, modo, pai, pasta, podeMexer, shell } from './sistema.js';
import { trechos } from './git.js';

export const erro = (texto, dica, cod = 1) => ({ erro: texto, dica, saida: [], cod });
export const tabela = t => [{ t, c: 'tabela' }];
export const semFim = t => t.replace(/\n$/, '');
export const linhas = t => t ? semFim(t).split('\n') : [];
export const cor = (c, n, t) => c.tty ? `\x1b[${n}m${t}\x1b[0m` : t;
export const DICA_SUDO = 'Esse lugar pertence ao sistema. Coloque sudo na frente do comando para agir como administrador.';
const sudo = e => e === 'Permission denied' ? DICA_SUDO : e === 'No space left on device' ? 'O disco encheu. Veja quanto sobra com df -h e ache o que ocupa espaço com du.' : undefined;

/** Separa opções curtas (f, com valor em v), longas (l) e o resto (r). */
export function opcoes(a, comValor = '') {
  const o = { f: '', v: {}, l: {}, r: [] };
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '--') { o.r.push(...a.slice(i + 1)); break; }
    if (/^--\w/.test(x)) { const [n, v] = x.slice(2).split(/=(.*)/s); o.l[n] = v ?? true; }
    else if (/^-[A-Za-z]/.test(x)) for (let j = 1; j < x.length; j++) { o.f += x[j]; if (comValor.includes(x[j])) { o.v[x[j]] = x.slice(j + 1) || a[++i] || ''; break; } }
    else o.r.push(x);
  }
  return o;
}
export const humano = b => { let i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return (i && b < 10 ? b.toFixed(1) : Math.ceil(b)) + ['', 'K', 'M', 'G', 'T'][i]; };
export const peso = (s, p) => s.pesos[p] ? s.pesos[p] * 1073741824 : pasta(s, p) ? 4096 : s.arquivos[p]?.length ?? 0;
const nomeDe = p => p.split('/').at(-1) || '/';
const podeLer = (c, p) => c.root || (+modo(c.s, p).at(dono(c.s, p) === c.s.usuario ? -3 : -1) & 4) > 0;

export function lerArquivos(nome, nomes, c, f) {
  if (!nomes.length || (nomes.length === 1 && nomes[0] === '-')) return f(c.stdin);
  const partes = [];
  for (const n of nomes) {
    const p = caminho(c.s, n);
    if (!existe(c.s, p)) return erro(`${nome}: ${n}: No such file or directory`, 'Confira o nome com ls. Maiúsculas e minúsculas contam.');
    if (pasta(c.s, p)) return erro(`${nome}: ${n}: Is a directory`, 'Isso é uma pasta. Para ver o que tem dentro, use ls.');
    if (!podeLer(c, p)) return erro(`${nome}: ${n}: Permission denied`, DICA_SUDO);
    partes.push(c.ler(p));
  }
  return f(partes.join(''), partes);
}
const quantas = a => { const i = a.findIndex(x => /^-n?\d*$/.test(x) && x !== '-'); if (i < 0) return [10, a]; const colado = a[i].match(/\d+/); return [+(colado?.[0] ?? a[i + 1]) || 10, a.filter((_, j) => j !== i && (colado || j !== i + 1))]; };

/** Expressão regular do grep e do sed. No modo básico, + ? | ( ) { } só valem com barra antes. */
export function regex(p, estendido, marcas = '') {
  if (!estendido) p = p.replace(/\\?[+?|(){}]/g, x => x.length === 2 ? x[1] : '\\' + x);
  p = p.replace(/\[\[:(\w+):\]\]/g, (_, k) => ({ digit: '\\d', space: '\\s', alpha: '[A-Za-z]', alnum: '[A-Za-z0-9]', upper: '[A-Z]', lower: '[a-z]' })[k] ?? '.');
  try { return new RegExp(p, marcas); } catch { return new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), marcas); }
}

function copiarArvore(c, de, para) { // de e para já resolvidos
  for (const q of [de, ...dentro(c.s, de)]) {
    const d = para + q.slice(de.length);
    if (pasta(c.s, q)) { if (!existe(c.s, d)) c.s.arquivos[d] = null; }
    else { const e = gravar(c.s, d, c.s.arquivos[q], c.root); if (e) return e; if (c.s.pesos[q]) c.s.pesos[d] = c.s.pesos[q]; if (c.s.perm[q]) c.s.perm[d] = c.s.perm[q]; }
  }
  return null;
}
const permissao = (d, n) => (d ? 'd' : '-') + [...n.slice(-3)].map(x => (x & 4 ? 'r' : '-') + (x & 2 ? 'w' : '-') + (x & 1 ? 'x' : '-')).join('');
const naoApaga = (s, p) => p === '/' || casa(s).startsWith(p) || ['/etc', '/usr', '/var', '/var/lib', '/boot', '/dev', '/proc'].includes(p);

export const ARQUIVOS = {
  pwd: (a, c) => c.s.cwd,
  cd(a, c) {
    const p = a[0] === '-' ? c.s.antes ?? c.s.cwd : caminho(c.s, a[0] ?? (c.root ? '/root' : casa(c.s)));
    if (!existe(c.s, p)) return erro(`${shell(c.s)}: cd: ${a[0]}: No such file or directory`, 'Use ls para ver as pastas que existem aqui.');
    if (!pasta(c.s, p)) return erro(`${shell(c.s)}: cd: ${a[0]}: Not a directory`);
    if (p === '/root' && !c.root) return erro(`${shell(c.s)}: cd: ${a[0]}: Permission denied`);
    c.s.antes = c.s.cwd; c.s.cwd = p; return '';
  },
  ls(a, c) {
    const o = opcoes(a), alvos = o.r.length ? o.r : ['.'], saida = [], erros = [];
    const pintar = (p, n) => pasta(c.s, p) ? cor(c, '1;34', n) : c.executavel(p) ? cor(c, '1;32', n) : /\.(tar\.gz|tgz|zip|gz)$/.test(n) ? cor(c, '1;31', n) : n;
    const listar = itens => {
      if (o.f.includes('t')) itens = itens.toReversed(); if (o.f.includes('S')) itens = itens.toSorted((x, y) => peso(c.s, y[1]) - peso(c.s, x[1])); if (o.f.includes('r')) itens = itens.toReversed();
      if (!o.f.includes('l')) return itens.map(([n, p]) => pintar(p, n)).join(c.tty && !o.f.includes('1') ? '  ' : '\n');
      const l = itens.map(([n, p]) => { const q = dono(c.s, p), t = peso(c.s, p); return [permissao(pasta(c.s, p), modo(c.s, p)), q, o.f.includes('h') ? humano(t) : String(Math.round(t)), pintar(p, n)]; }), lg = i => Math.max(0, ...l.map(x => x[i].length));
      return l.map(x => `${x[0]} 1 ${x[1].padEnd(lg(1))} ${x[1].padEnd(lg(1))} ${x[2].padStart(lg(2))} ${new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' })} 09:00 ${x[3]}`).join('\n');
    };
    const soltos = [], pastas = [];
    for (const n of alvos) { const p = caminho(c.s, n); if (!existe(c.s, p)) erros.push(`ls: cannot access '${n}': No such file or directory`); else (pasta(c.s, p) && !o.f.includes('d') ? pastas : soltos).push([n, p]); }
    if (soltos.length) saida.push(listar(soltos));
    const abrir = ([n, p]) => {
      const oculto = /[aA]/.test(o.f), itens = filhos(c.s, p).filter(x => oculto || x[0] !== '.').map(x => [x, p === '/' ? '/' + x : `${p}/${x}`]);
      const corpo = [...(o.f.includes('l') ? [`total ${itens.length * 4}`] : []), listar(o.f.includes('a') ? [['.', p], ['..', pai(p)], ...itens] : itens)].filter(Boolean).join('\n');
      saida.push((alvos.length > 1 || o.f.includes('R') ? `${n}:\n` : '') + corpo);
      if (o.f.includes('R')) for (const [x, q] of itens) if (pasta(c.s, q)) abrir([`${n}/${x}`, q]);
    };
    pastas.forEach(abrir);
    return { saida: tabela(saida.join(soltos.length && !pastas.length ? '\n' : '\n\n')).filter(x => x.t), ...(erros.length ? { erro: erros.join('\n'), cod: 2 } : {}) };
  },
  cat: (a, c) => { const o = opcoes(a); return lerArquivos('cat', o.r, c, t => o.f.includes('n') ? linhas(t).map((l, i) => `${String(i + 1).padStart(6)}  ${l}`).join('\n') : semFim(t)); },
  head: (a, c) => { const [n, r] = quantas(a); return lerArquivos('head', r, c, t => linhas(t).slice(0, n).join('\n')); },
  tail(a, c) {
    const segue = a.some(x => /^-[fF]$/.test(x)), [n, r] = quantas(a.filter(x => !/^-[fF]$/.test(x))), x = lerArquivos('tail', r, c, t => linhas(t).slice(-n).join('\n'));
    return segue && typeof x === 'string' ? { saida: x, dica: 'O -f ficaria mostrando linhas novas até você apertar Ctrl+C. Aqui ele mostra o fim do arquivo e para.' } : x;
  },
  wc: (a, c) => { const o = opcoes(a); return lerArquivos('wc', o.r, c, t => { const v = { l: linhas(t).length, w: t.split(/\s+/).filter(Boolean).length, c: t.length }, k = [...'lwc'].filter(x => o.f.includes(x)); return (k.length ? k : [...'lwc']).map(x => v[x]).join(' ') + (o.r[0] ? ' ' + o.r[0] : ''); }); },
  grep(a, c) {
    const o = opcoes(a, 'eABCm'), busca = o.v.e ?? o.r.shift();
    if (busca === undefined) return erro('Usage: grep [OPTION]... PATTERNS [FILE]...', 'Exemplo: grep listen /etc/nginx/nginx.conf', 2);
    const re = regex(o.f.includes('w') ? `\\b${busca}\\b` : busca, o.f.includes('E') || c.nome === 'egrep', o.f.includes('i') ? 'gi' : 'g'), depois = +(o.v.A ?? o.v.C ?? 0), antes = +(o.v.B ?? o.v.C ?? 0);
    const alvos = !o.r.length ? (/[rR]/.test(o.f) ? [c.s.cwd] : [null]) : o.r.map(n => caminho(c.s, n)), saida = [], erros = [];
    const lista = alvos.flatMap((p, i) => p && pasta(c.s, p) ? /[rR]/.test(o.f) ? dentro(c.s, p).filter(q => !pasta(c.s, q)) : (erros.push(`grep: ${o.r[i]}: Is a directory`), []) : [p]);
    let achou = false;
    for (const p of lista) {
      if (p && !existe(c.s, p)) { erros.push(`grep: ${o.r[alvos.indexOf(p)] ?? p}: No such file or directory`); continue; }
      if (p && !podeLer(c, p)) { erros.push(`grep: ${p}: Permission denied`); continue; }
      const l = linhas(p ? c.ler(p) : c.stdin), bate = l.map(x => { re.lastIndex = 0; return re.test(x) !== o.f.includes('v'); }), rotulo = lista.length > 1 && !o.f.includes('h') ? cor(c, '35', p) + ':' : '';
      if (bate.some(Boolean)) achou = true;
      if (o.f.includes('q')) continue;
      if (o.f.includes('l')) { if (bate.some(Boolean)) saida.push(p); continue; }
      if (o.f.includes('c')) { saida.push(rotulo + bate.filter(Boolean).length); continue; }
      l.forEach((x, i) => {
        if (!bate.slice(Math.max(0, i - depois), i + antes + 1).some(Boolean)) return;
        if (o.f.includes('o')) return saida.push(...(x.match(re) ?? []).map(y => rotulo + y));
        saida.push(rotulo + (o.f.includes('n') ? cor(c, '32', i + 1) + ':' : '') + (c.tty && !o.f.includes('v') ? x.replace(re, y => y && cor(c, '1;31', y)) : x));
      });
    }
    return { saida: saida.join('\n'), cod: achou ? 0 : 1, ...(erros.length ? { erro: erros.join('\n'), cod: 2 } : {}) };
  },
  find(a, c) {
    const i = a.findIndex(x => /^[-!(]/.test(x)), raizes = i === 0 || !a.length ? ['.'] : a.slice(0, i < 0 ? undefined : i), t = i < 0 ? [] : a.slice(i), testes = [], achados = [];
    let fundo = Infinity, apaga = false, faz = null;
    const curinga = (g, m) => new RegExp('^' + g.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', m);
    for (let j = 0, nao = false; j < t.length; j++) {
      const k = t[j], por = f => { const n = nao; testes.push(p => f(p) !== n); nao = false; };
      if (k === '!' || k === '-not') nao = true;
      else if (k === '-name' || k === '-iname') { const re = curinga(t[++j] ?? '', k === '-iname' ? 'i' : ''); por(p => re.test(nomeDe(p))); }
      else if (k === '-type') { const d = t[++j] === 'd'; por(p => pasta(c.s, p) === d); }
      else if (k === '-size') { const [, sinal, n, u] = (t[++j] ?? '').match(/^([+-]?)(\d+)([ckMG]?)$/) ?? [], lim = n * ({ c: 1, k: 1024, M: 1048576, G: 1073741824 }[u] ?? 512); por(p => { const x = pasta(c.s, p) ? 4096 : peso(c.s, p); return sinal === '-' ? x < lim : sinal === '+' ? x > lim : Math.ceil(x) === lim; }); }
      else if (k === '-perm') { const n = (t[++j] ?? '').replace(/^[-/]/, ''); por(p => modo(c.s, p) === n); }
      else if (k === '-user') { const n = t[++j]; por(p => dono(c.s, p) === n); }
      else if (k === '-empty') por(p => pasta(c.s, p) ? !filhos(c.s, p).length : !peso(c.s, p));
      else if (k === '-mtime' || k === '-mmin' || k === '-newer') j++; // shortcut: arquivos não têm data, criar datas se um roteiro precisar
      else if (k === '-maxdepth') fundo = +t[++j]; else if (k === '-delete') apaga = true;
      else if (k === '-exec') { const f = t.findIndex((x, y) => y > j && (x === ';' || x === '+')); if (f < 0) return erro("find: missing argument to `-exec'", 'Termine o -exec com \\; assim: find . -name "*.log" -exec ls -l {} \\;'); faz = t.slice(j + 1, f); j = f; }
      else if (k !== '-print' && k !== '-xdev') return erro(`find: unknown predicate \`${k}'`);
    }
    for (const r of raizes) {
      const b = caminho(c.s, r); if (!existe(c.s, b)) return erro(`find: '${r}': No such file or directory`);
      for (const p of [b, ...dentro(c.s, b).sort()]) if (p.slice(b.length).split('/').length - 1 <= fundo && testes.every(f => f(p))) achados.push([r === '/' ? p : r.replace(/\/$/, '') + p.slice(b.length), p]);
    }
    if (apaga) { for (const [n, p] of achados) { if (!podeMexer(c.s, p, c.root)) return erro(`find: cannot delete '${n}': Permission denied`, DICA_SUDO); if (!naoApaga(c.s, p)) apagar(c.s, p); } c.arrumar(); return ''; }
    if (faz) { let cod = 0; for (const [n] of achados.slice(0, 100)) cod = c.sh.invocar(faz.map(x => x.replaceAll('{}', n)), c) || cod; return { cod }; }
    return achados.map(x => x[0]).join('\n');
  },
  tree(a, c) {
    const o = opcoes(a, 'L'), raiz = caminho(c.s, o.r[0] ?? '.'), saida = [cor(c, '1;34', o.r[0] ?? '.')]; let d = 0, f = 0;
    if (!pasta(c.s, raiz)) return erro(`${o.r[0]} [error opening dir]`);
    const desce = (p, pre, n) => filhos(c.s, p).filter(x => x[0] !== '.').forEach((x, i, l) => { const q = p === '/' ? '/' + x : `${p}/${x}`, fim = i === l.length - 1; pasta(c.s, q) ? d++ : f++; saida.push(pre + (fim ? '└── ' : '├── ') + (pasta(c.s, q) ? cor(c, '1;34', x) : x)); if (pasta(c.s, q) && n < +(o.v.L ?? 9)) desce(q, pre + (fim ? '    ' : '│   '), n + 1); });
    desce(raiz, '', 1);
    return tabela(saida.join('\n') + `\n\n${d} directories, ${f} files`);
  },
  du(a, c) {
    const o = opcoes(a, 'd'), h = o.f.includes('h'), fundo = o.f.includes('s') ? 0 : +(o.v.d ?? o.l['max-depth'] ?? 9), saida = [];
    for (const n of o.r.length ? o.r : ['.']) {
      const b = caminho(c.s, n); if (!existe(c.s, b)) return erro(`du: cannot access '${n}': No such file or directory`);
      const soma = p => [p, ...dentro(c.s, p)].reduce((t, q) => t + Math.max(4096, peso(c.s, q)), 0) + (c.pesoFixo?.(p) ?? 0);
      const alvo = [b, ...dentro(c.s, b).filter(p => pasta(c.s, p) || o.f.includes('a'))].filter(p => p === b || p.slice(b === '/' ? 0 : b.length).split('/').length - 1 <= fundo).sort((x, y) => (y + '/').startsWith(x + '/') ? 1 : -1);
      for (const p of alvo) saida.push(`${h ? humano(soma(p)) : Math.round(soma(p) / 1024)}\t${p === b ? n : n.replace(/\/$/, '') + p.slice(b === '/' ? 0 : b.length)}`);
    }
    return tabela(saida.join('\n'));
  },
  mkdir(a, c) {
    const o = opcoes(a, 'm');
    if (!o.r.length) return erro('mkdir: missing operand', 'Diga o nome da pasta: mkdir projetos');
    for (const n of o.r) {
      const p = caminho(c.s, n);
      if (existe(c.s, p)) { if (o.f.includes('p')) continue; return erro(`mkdir: cannot create directory '${n}': File exists`); }
      const faltam = []; for (let q = p; !existe(c.s, q); q = pai(q)) faltam.unshift(q);
      const base = pai(faltam[0]);
      if (!pasta(c.s, base) || (faltam.length > 1 && !o.f.includes('p'))) return erro(`mkdir: cannot create directory '${n}': No such file or directory`, 'Use mkdir -p para criar as pastas do meio também.');
      if (!c.root && dono(c.s, base) !== c.s.usuario && base !== '/tmp') return erro(`mkdir: cannot create directory '${n}': Permission denied`, DICA_SUDO);
      for (const q of faltam) c.s.arquivos[q] = null;
    }
    return '';
  },
  rmdir(a, c) { for (const n of a) { const p = caminho(c.s, n); if (!pasta(c.s, p)) return erro(`rmdir: failed to remove '${n}': ${existe(c.s, p) ? 'Not a directory' : 'No such file or directory'}`); if (filhos(c.s, p).length) return erro(`rmdir: failed to remove '${n}': Directory not empty`); if (!podeMexer(c.s, p, c.root)) return erro(`rmdir: failed to remove '${n}': Permission denied`, DICA_SUDO); apagar(c.s, p); } return ''; },
  touch(a, c) { for (const n of a) { const p = caminho(c.s, n), e = existe(c.s, p) ? null : gravar(c.s, p, '', c.root); if (e) return erro(`touch: cannot touch '${n}': ${e}`, sudo(e)); } return a.length ? '' : erro('touch: missing file operand'); },
  rm(a, c) {
    const o = opcoes(a);
    if (!o.r.length) return o.f.includes('f') ? '' : erro('rm: missing operand');
    for (const n of o.r) {
      const p = caminho(c.s, n);
      if (!existe(c.s, p)) { if (o.f.includes('f')) continue; return erro(`rm: cannot remove '${n}': No such file or directory`); }
      if (pasta(c.s, p) && !/r/i.test(o.f)) return erro(`rm: cannot remove '${n}': Is a directory`, 'Para apagar uma pasta com tudo dentro, use rm -r. Não existe lixeira: apagou, acabou.');
      if (!podeMexer(c.s, p, c.root)) return erro(`rm: cannot remove '${n}': Permission denied`, DICA_SUDO);
      if (naoApaga(c.s, p)) return erro(p === '/' ? "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe" : `rm: refusing to remove '${n}'`, 'O simulador protege as pastas do sistema e a sua pasta pessoal. Num servidor de verdade, esse comando apagaria tudo.');
      if (Object.keys(c.s.montagens).some(d => d === p || d.startsWith(p + '/'))) return erro(`rm: cannot remove '${n}': Device or resource busy`);
      apagar(c.s, p);
    }
    c.arrumar(); return '';
  },
  cp(a, c) {
    const o = opcoes(a), nomes = [...o.r], para = nomes.pop(), mover = c.nome === 'mv';
    if (!nomes.length) return erro(`${c.nome}: missing ${para ? 'destination ' : ''}file operand${para ? ` after '${para}'` : ''}`, `Exemplo: ${c.nome} notas.txt copia.txt`);
    const alvo = caminho(c.s, para);
    if (nomes.length > 1 && !pasta(c.s, alvo)) return erro(`${c.nome}: target '${para}' is not a directory`);
    for (const n of nomes) {
      const de = caminho(c.s, n), d = pasta(c.s, alvo) ? caminho(c.s, `${alvo}/${nomeDe(de)}`) : alvo;
      if (!existe(c.s, de)) return erro(`${c.nome}: cannot stat '${n}': No such file or directory`);
      if (de === d) return erro(`${c.nome}: '${n}' and '${para}' are the same file`);
      if (pasta(c.s, de) && !mover && !/[raR]/.test(o.f)) return erro(`cp: -r not specified; omitting directory '${n}'`, 'Para copiar uma pasta com tudo dentro, use cp -r.');
      if (d.startsWith(de + '/')) return erro(`${c.nome}: cannot ${mover ? 'move' : 'copy'} '${n}' to a subdirectory of itself`);
      if (!podeLer(c, de) || (mover && !podeMexer(c.s, de, c.root))) return erro(`${c.nome}: cannot ${mover ? 'move' : 'open'} '${n}': Permission denied`, DICA_SUDO);
      if (pasta(c.s, de) && !c.root && dono(c.s, pai(d)) !== c.s.usuario && pai(d) !== '/tmp') return erro(`${c.nome}: cannot create directory '${d}': Permission denied`, DICA_SUDO);
      if (!pasta(c.s, pai(d))) return erro(`${c.nome}: cannot create '${para}': No such file or directory`);
      const e = copiarArvore(c, de, d); if (e) return erro(`${c.nome}: cannot create '${para}': ${e}`, sudo(e));
      if (mover) apagar(c.s, de);
    }
    c.arrumar(); return '';
  },
  rsync(a, c) {
    const o = opcoes(a, 'e'), [de, para] = o.r;
    if (!para) return erro('rsync error: syntax or usage error (code 1)', 'Exemplo: rsync -av --delete /srv/dados/ /srv/copia/');
    const b = caminho(c.s, de), alvo = caminho(c.s, para), d = de.endsWith('/') || !pasta(c.s, b) ? alvo : `${alvo}/${nomeDe(b)}`;
    if (!existe(c.s, b)) return erro(`rsync: change_dir "${de}" failed: No such file or directory (2)`, undefined, 23);
    if (!c.root && dono(c.s, existe(c.s, d) ? d : pai(d)) !== c.s.usuario) return erro(`rsync: mkdir "${para}" failed: Permission denied (13)`, DICA_SUDO, 11);
    criarPasta(c.s, pasta(c.s, b) ? d : pai(d));
    if (o.l.delete) for (const q of dentro(c.s, d)) if (!existe(c.s, b + q.slice(d.length))) apagar(c.s, q);
    const lista = pasta(c.s, b) ? dentro(c.s, b) : [b], e = copiarArvore(c, b, d); if (e) return erro(`rsync: write failed on "${para}": ${e}`, sudo(e), 11);
    return o.f.includes('v') ? `sending incremental file list\n${lista.map(q => q.slice(b.length + 1) || nomeDe(q)).join('\n')}\n\nsent ${lista.reduce((t, q) => t + peso(c.s, q), 90)} bytes  received 35 bytes` : '';
  },
  tar(a, c) {
    if (a[0] && a[0][0] !== '-') a = ['-' + a[0], ...a.slice(1)];
    const o = opcoes(a, 'fC'), arq = o.v.f && caminho(c.s, o.v.f), base = o.v.C ? caminho(c.s, o.v.C) : c.s.cwd, v = o.f.includes('v');
    if (!arq || !/[cxt]/.test(o.f)) return erro('tar: You must specify one of the \'-Acdtrux\' options', 'Para compactar: tar -czf copia.tar.gz pasta. Para abrir: tar -xzf copia.tar.gz', 2);
    if (o.f.includes('c')) {
      const pacote = {}; let gb = 0;
      if (!o.r.length) return erro('tar: Cowardly refusing to create an empty archive', undefined, 2);
      for (const n of o.r) { const p = caminho({ cwd: base }, n); if (!existe(c.s, p)) return erro(`tar: ${n}: Cannot stat: No such file or directory`, undefined, 2); for (const q of [p, ...dentro(c.s, p)]) { pacote[(n.replace(/^\/|\/$/g, '') || '.') + q.slice(p.length)] = c.s.arquivos[q]; gb += c.s.pesos[q] ?? 0; } }
      const e = gravar(c.s, arq, '\x1ftar' + JSON.stringify(pacote), c.root); if (e) return erro(`tar: ${o.v.f}: Cannot open: ${e}`, sudo(e), 2);
      if (gb) c.s.pesos[arq] = gb * 0.7; c.arrumar();
      return { saida: v ? Object.keys(pacote).join('\n') : '', ...(o.r.some(n => n[0] === '/') ? { erro: "tar: Removing leading `/' from member names", cod: 0 } : {}) };
    }
    if (!c.s.arquivos[arq]?.startsWith('\x1ftar')) return erro(`tar: ${o.v.f}: ${existe(c.s, arq) ? 'This does not look like a tar archive' : 'Cannot open: No such file or directory'}`, undefined, 2);
    const pacote = JSON.parse(c.s.arquivos[arq].slice(4));
    if (o.f.includes('t')) return Object.keys(pacote).join('\n');
    for (const [n, t] of Object.entries(pacote)) { const p = caminho({ cwd: base }, n); if (!podeMexer(c.s, p, c.root)) return erro(`tar: ${n}: Cannot open: Permission denied`, DICA_SUDO, 2); criarPasta(c.s, t === null ? p : pai(p)); if (t !== null) c.s.arquivos[p] = t; }
    return v ? Object.keys(pacote).join('\n') : '';
  },
  chmod(a, c) {
    const rec = a.includes('-R'), [m, ...nomes] = a.filter(x => x !== '-R' && x !== '-v');
    if (!nomes.length) return erro('chmod: missing operand', 'Exemplo: chmod +x script.sh ou chmod 644 pagina.html');
    if (!/^([0-7]{3,4}|([ugoa]*[-+=][rwxX]*)(,[ugoa]*[-+=][rwxX]*)*)$/.test(m)) return erro(`chmod: invalid mode: '${m}'`, 'Use números, como 644, ou letras, como +x ou u+w.');
    for (const n of nomes) {
      const p = caminho(c.s, n);
      if (!existe(c.s, p)) return erro(`chmod: cannot access '${n}': No such file or directory`);
      if (!podeMexer(c.s, p, c.root)) return erro(`chmod: changing permissions of '${n}': Operation not permitted`, DICA_SUDO);
      for (const q of rec ? [p, ...dentro(c.s, p)] : [p]) {
        let v = [...modo(c.s, q).slice(-3)].map(Number);
        if (/^\d/.test(m)) v = [...m.slice(-3)].map(Number);
        else for (const x of m.split(',')) { const [, quem, op, b] = x.match(/^([ugoa]*)([-+=])(.*)$/), bits = [...b].reduce((t, y) => t | ({ r: 4, w: 2, x: 1, X: pasta(c.s, q) ? 1 : 0 })[y], 0); v = v.map((y, i) => !quem || quem.includes('a') || quem.includes('ugo'[i]) ? (op === '+' ? y | bits : op === '-' ? y & ~bits : bits) : y); }
        c.s.perm[q] = v.join('');
      }
    }
    return '';
  },
  chown(a, c) {
    const rec = a.includes('-R'), [quem, ...nomes] = a.filter(x => x !== '-R' && x !== '-v');
    if (!nomes.length) return erro('chown: missing operand', 'Exemplo: sudo chown -R $USER pasta');
    const u = quem.split(':')[0];
    if (u && ![c.s.usuario, 'root', 'www-data', 'nginx', 'postgres', 'nobody'].includes(u)) return erro(`chown: invalid user: '${quem}'`);
    if (!c.root) return erro(`chown: changing ownership of '${nomes[0]}': Operation not permitted`, 'Só o administrador muda o dono de um arquivo. Use sudo.');
    for (const n of nomes) { const p = caminho(c.s, n); if (!existe(c.s, p)) return erro(`chown: cannot access '${n}': No such file or directory`); if (u) for (const q of rec ? [p, ...dentro(c.s, p)] : [p]) c.s.donos[q] = u; }
    return '';
  },
  stat(a, c) { const p = caminho(c.s, a[0] ?? '.'); return existe(c.s, p) ? tabela(`  File: ${a[0] ?? '.'}\n  Size: ${Math.round(peso(c.s, p))}\t${pasta(c.s, p) ? 'directory' : 'regular file'}\nAccess: (0${modo(c.s, p)}/${permissao(pasta(c.s, p), modo(c.s, p))})  Uid: ${dono(c.s, p)}   Gid: ${dono(c.s, p)}`) : erro(`stat: cannot statx '${a[0]}': No such file or directory`); },
  tee(a, c) {
    const o = opcoes(a);
    for (const n of o.r) { const p = caminho(c.s, n); if (p === '/dev/null') continue; const e = gravar(c.s, p, (o.f.includes('a') ? c.s.arquivos[p] ?? '' : '') + c.stdin, c.root); if (e) return { ...erro(`tee: ${n}: ${e}`, sudo(e)), saida: semFim(c.stdin) }; }
    return semFim(c.stdin);
  },
  vim(a, c) {
    const n = a.find(x => !/^[-+]/.test(x)), p = n && caminho(c.s, n), linha = +a.find(x => /^\+\d+$/.test(x))?.slice(1) || undefined;
    if (p && pasta(c.s, p)) return erro(`"${n}" is a directory`, 'O vim abre arquivos. Diga o nome de um, como vim notas.txt');
    if (p && existe(c.s, p) && !podeLer(c, p)) return erro(`"${n}" [Permission Denied]`, DICA_SUDO);
    c.acao = { tipo: 'vim', caminho: p ?? null, mostra: n ?? '', texto: c.s.arquivos[p] ?? '', novo: !!p && !existe(c.s, p), leitura: !!p && existe(c.s, p) && !podeMexer(c.s, p, c.root), root: c.root, linha };
    return '';
  },
  nano(a, c) {
    const n = a.find(x => x[0] !== '-');
    if (!n) return erro('nano: diga o arquivo que quer editar', 'Exemplo: nano notas.txt');
    const p = caminho(c.s, n);
    if (pasta(c.s, p)) return erro(`nano: ${n} is a directory`);
    if (!pasta(c.s, pai(p))) return erro(`nano: Directory '${pai(p)}' does not exist`);
    if (existe(c.s, p) && !podeLer(c, p)) return erro(`nano: Error reading ${n}: Permission denied`, DICA_SUDO);
    c.acao = { tipo: 'nano', caminho: p, texto: c.s.arquivos[p] ?? '', root: c.root };
    return '';
  },

  // ---- texto
  sort(a, c) {
    const o = opcoes(a, 'kt'), k = parseInt(o.v.k, 10), chave = l => k ? l.trim().split(o.v.t ?? /\s+/).slice(k - 1).join(' ') : l, n = x => { const m = x.trim().match(/^-?[\d.]+([KMGT]?)/); return m ? parseFloat(m[0]) * 1024 ** (o.f.includes('h') ? 'KMGT'.indexOf(m[1] || '_') + 1 : 0) : 0; };
    return lerArquivos('sort', o.r, c, t => { let l = linhas(t).sort((x, y) => /[nh]/.test(o.f) ? n(chave(x)) - n(chave(y)) : chave(x) < chave(y) ? -1 : chave(x) > chave(y) ? 1 : 0); if (o.f.includes('u')) l = [...new Set(l)]; return (o.f.includes('r') ? l.reverse() : l).join('\n'); });
  },
  uniq: (a, c) => { const o = opcoes(a); return lerArquivos('uniq', o.r, c, t => { const g = []; for (const l of linhas(t)) if (g.at(-1)?.[0] === l) g.at(-1)[1]++; else g.push([l, 1]); return g.filter(x => !o.f.includes('d') || x[1] > 1).map(([l, n]) => o.f.includes('c') ? `${String(n).padStart(7)} ${l}` : l).join('\n'); }); },
  cut(a, c) {
    const o = opcoes(a, 'dfc'), faixa = o.v.f ?? o.v.c; if (!faixa) return erro('cut: you must specify a list of bytes, characters, or fields', "Exemplo: cut -d: -f1 /etc/passwd");
    const pega = i => faixa.split(',').some(x => { const [b, f] = x.split('-'); return x.includes('-') ? i >= +(b || 1) && i <= +(f || Infinity) : i === +x; });
    return lerArquivos('cut', o.r, c, t => linhas(t).map(l => o.v.c ? [...l].filter((_, i) => pega(i + 1)).join('') : l.includes(o.v.d ?? '\t') ? l.split(o.v.d ?? '\t').filter((_, i) => pega(i + 1)).join(o.v.d ?? '\t') : l).join('\n'));
  },
  tr(a, c) {
    const o = opcoes(a), abre = t => [...(t ?? '').replace(/\[:(\w+):\]/g, (_, k) => ({ upper: 'A-Z', lower: 'a-z', digit: '0-9', space: ' \t\n' })[k] ?? '').replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/(.)-(.)/g, (_, x, y) => Array.from({ length: y.charCodeAt() - x.charCodeAt() + 1 }, (_, i) => String.fromCharCode(x.charCodeAt() + i)).join(''))];
    const [x, y] = o.r.map(abre); if (!x) return erro('tr: missing operand', "Exemplo: echo oi | tr 'a-z' 'A-Z'");
    const t = [...c.stdin]; return semFim(o.f.includes('d') ? t.filter(k => !x.includes(k)).join('') : o.f.includes('s') && !y ? t.filter((k, i) => !(x.includes(k) && t[i - 1] === k)).join('') : t.map(k => { const i = x.indexOf(k); return i < 0 ? k : y?.[Math.min(i, y.length - 1)] ?? k; }).join(''));
  },
  sed(a, c) {
    const o = opcoes(a.map(x => x === '-i.bak' ? '-i' : x), 'e'), programa = o.v.e ?? o.r.shift();
    if (!programa) return erro("Usage: sed [OPTION]... {script} [input-file]...", "Exemplo: sed 's/antigo/novo/' arquivo.txt");
    const cmds = []; let i = 0;
    const lerRe = () => { const d = programa[i++]; let t = ''; while (i < programa.length && programa[i] !== d) { if (programa[i] === '\\') { if (programa[i + 1] === d) { t += d; i += 2; continue; } t += programa[i++]; } t += programa[i++]; } i++; return t; };
    const endereco = x0 => { if (programa[i] === '/') { const re = regex(lerRe(), o.f.includes('E') || o.f.includes('r')); return l => re.test(l.t); } const m = programa.slice(i).match(/^(\d+|\$)/); if (!m) return null; i += m[0].length; return Object.assign(l => m[0] === '$' ? l.fim : l.n >= +m[0] && (x0 || l.n === +m[0]), { num: true }); };
    while (i < programa.length) {
      if (/[\s;]/.test(programa[i])) { i++; continue; }
      const x = { de: endereco() }; if (x.de && programa[i] === ',') { i++; x.ate = endereco(true); }
      if (programa[i] === '!') { x.nao = true; i++; }
      x.op = programa[i++];
      if (x.op === 's') { const d = programa[i], re = lerRe(); i--; if (programa[i] !== d) return erro(`sed: -e expression #1, char ${programa.length}: unterminated \`s' command`, 'O s precisa de três separadores: s/antigo/novo/'); x.por = lerRe(); if (programa[i - 1] !== d) return erro(`sed: -e expression #1, char ${programa.length}: unterminated \`s' command`, 'O s precisa de três separadores: s/antigo/novo/'); const m = programa.slice(i).match(/^[gIip\d]*/)[0]; i += m.length; x.re = regex(re, /[Er]/.test(o.f), (m.includes('g') ? 'g' : '') + (/i/i.test(m) ? 'i' : '')); x.p = m.includes('p'); x.por = x.por.replace(/\$/g, '$$$$').replace(/(\\)?&/g, (y, b) => b ? '&' : '$&').replace(/\\(\d)/g, '$$$1').replace(/\\n/g, '\n'); }
      else if ('aic'.includes(x.op)) { x.texto = programa.slice(i).replace(/^\\?\s*/, ''); i = programa.length; }
      else if (!'dpq'.includes(x.op)) return erro(x.op ? `sed: -e expression #1, char ${i}: unknown command: \`${x.op}'` : `sed: -e expression #1, char ${programa.length}: missing command`, "Exemplo: sed 's/antigo/novo/' arquivo.txt");
      cmds.push(x);
    }
    const passar = t => {
      const l = linhas(t), saida = []; for (const x of cmds) x.on = false;
      for (let n = 0; n < l.length; n++) {
        const y = { t: l[n], n: n + 1, fim: n === l.length - 1 }, depois = []; let vive = true, para = false;
        for (const x of cmds) {
          let vale = !x.de || x.de(y); if (x.ate) { if (x.on) { vale = true; if (x.ate(y)) x.on = false; } else if (vale) x.on = !(x.ate.num && x.ate(y)); }
          if (vale === !!x.nao) continue;
          if (x.op === 's') { const antes = y.t; y.t = y.t.replace(x.re, x.por); if (x.p && y.t !== antes) saida.push(y.t); }
          else if (x.op === 'd') { vive = false; break; } else if (x.op === 'p') saida.push(y.t); else if (x.op === 'q') { para = true; break; } else if (x.op === 'i') saida.push(x.texto); else if (x.op === 'a') depois.push(x.texto); else y.t = x.texto;
        }
        if (vive && !o.f.includes('n')) saida.push(y.t); saida.push(...depois); if (para) break;
      }
      return saida.join('\n');
    };
    if (!o.f.includes('i')) return lerArquivos('sed', o.r, c, passar);
    for (const n of o.r) { const r = lerArquivos('sed', [n], c, passar); if (typeof r !== 'string') return r; const e = gravar(c.s, caminho(c.s, n), r + '\n', c.root); if (e) return erro(`sed: couldn't open temporary file ${pai(caminho(c.s, n))}/sedXYZ: ${e}`, sudo(e), 4); }
    return '';
  },
  awk(a, c) {
    const o = opcoes(a, 'Fv'), programa = o.r.shift(), sep = o.v.F, V = {}; if (!programa) return erro("Usage: awk [-F fs] 'prog' [file ...]", "Exemplo: df -h | awk '{print $5}'");
    if (o.v.v) { const [k, v] = o.v.v.split('='); V[k] = v; }
    const regras = [...programa.matchAll(/([^{};]*)\{([^{}]*)\}|([^{};\s][^{};]*)/g)].map(m => ({ quando: (m[1] ?? m[3] ?? '').trim(), faz: m[2] ?? 'print' })), saida = [];
    const avaliar = (txt, r) => { // comparação > soma > produto; o que sobra lado a lado é juntado
      const t = txt.match(/"(?:\\.|[^"])*"|\/(?:\\.|[^/])+\/|\$?\w+(?:\.\d+)?|[<>=!]=|&&|\|\||[-+*/%<>~()]/g) ?? []; let i = 0;
      const n = x => parseFloat(x) || 0, op = (nivel, ops) => () => { let x = nivel(); while (ops.includes(t[i])) { const k = t[i++], y = nivel(), num = !isNaN(x) && !isNaN(y); x = k === '+' ? n(x) + n(y) : k === '-' ? n(x) - n(y) : k === '*' ? n(x) * n(y) : k === '/' ? n(x) / n(y) : k === '%' ? n(x) % n(y) : k === '~' ? new RegExp(y).test(x) : k === '&&' ? x && x !== '0' && y : k === '||' ? x || y : (([p, q]) => ({ '<': p < q, '>': p > q, '<=': p <= q, '>=': p >= q, '==': p === q, '!=': p !== q })[k])(num ? [+x, +y] : [String(x), String(y)]); } return x; };
      const atomo = () => { const x = t[i++]; if (x === undefined) return ''; if (x === '(') { const v = tudo(); i++; return v; } if (x[0] === '"') return x.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t'); if (x[0] === '/') { const re = new RegExp(x.slice(1, -1)); return t[i - 2] === '~' ? x.slice(1, -1) : re.test(r.t); } if (x === '$NF') return r.c.at(-1) ?? ''; if (x[0] === '$') return x === '$0' ? r.t : r.c[x.slice(1) - 1] ?? ''; if (x === 'NR') return r.n; if (x === 'NF') return r.c.length; return /^\d/.test(x) ? +x : V[x] ?? ''; };
      const soma = op(op(atomo, ['*', '/', '%']), ['+', '-']), junta = () => { let x = soma(); while (i < t.length && !/^([<>=!]=|&&|\|\||[<>~)])$/.test(t[i])) x = `${x}${soma()}`; return x; }, tudo = op(op(junta, ['<', '>', '<=', '>=', '==', '!=', '~']), ['&&', '||']);
      return tudo();
    };
    const agir = (txt, r) => { for (const st of txt.split(/;|\n/).map(x => x.trim()).filter(Boolean)) { const m = st.match(/^(\w+)\s*(\+\+|[-+]?=(?!=))\s*(.*)$/s); if (m) V[m[1]] = m[2] === '++' ? (+V[m[1]] || 0) + 1 : m[2] === '=' ? avaliar(m[3], r) : (+V[m[1]] || 0) + (m[2] === '-=' ? -1 : 1) * (parseFloat(avaliar(m[3], r)) || 0); else if (/^print\b/.test(st)) { const x = st.slice(5).trim(); saida.push(x ? (x.match(/(?:"(?:\\.|[^"])*"|[^,"])+/g) ?? []).map(y => { const v = avaliar(y, r); return typeof v === 'number' ? +v.toFixed(6) : v; }).join(' ') : r.t); } } };
    return lerArquivos('awk', o.r, c, t => {
      const l = linhas(t), linha = (x, n) => ({ t: x, n, c: sep ? x.split(sep.length > 1 ? new RegExp(sep) : sep) : x.trim().split(/\s+/).filter(Boolean) });
      for (const r of regras) if (r.quando === 'BEGIN') agir(r.faz, linha('', 0));
      l.forEach((x, i) => { const y = linha(x, i + 1); for (const r of regras) { if (r.quando === 'BEGIN' || r.quando === 'END') continue; const v = r.quando ? avaliar(r.quando, y) : true; if (v && v !== '0') agir(r.faz, y); } });
      for (const r of regras) if (r.quando === 'END') agir(r.faz, linha(l.at(-1) ?? '', l.length));
      return saida.join('\n');
    });
  },
  xargs(a, c) {
    let um = 0, troca = null; while (/^-/.test(a[0] ?? '')) { const x = a.shift(); if (x === '-n') um = +a.shift(); else if (/^-n\d/.test(x)) um = +x.slice(2); else if (x === '-I') troca = a.shift(); else if (/^-I./.test(x)) troca = x.slice(2); }
    const itens = troca ? linhas(c.stdin) : c.stdin.split(/\s+/).filter(Boolean), cmd = a.length ? a : ['echo']; let cod = 0;
    if (troca) for (const x of itens) cod = c.sh.invocar(cmd.map(y => y.replaceAll(troca, x)), { ...c, stdin: '' }) || cod;
    else for (let i = 0; i < Math.max(1, itens.length); i += um || Infinity) cod = c.sh.invocar([...cmd, ...itens.slice(i, um ? i + um : undefined)], { ...c, stdin: '' }) || cod;
    return { cod };
  },
  echo(a, c) { let nl = true, e = false; while (/^-[ne]+$/.test(a[0] ?? '')) { if (a[0].includes('n')) nl = false; if (a[0].includes('e')) e = true; a = a.slice(1); } const t = a.join(' '), x = e ? t.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\(e|033)/g, '\x1b') : t; return [{ t: x, ...(nl ? {} : { nl: false }) }]; },
  printf(a) { const [f = '', ...v] = a; let i = 0, t = ''; do t += f.replace(/%(-?)(0?)(\d*)(?:\.(\d+))?([sdf%])/g, (_, esq, z, n, d, k) => { if (k === '%') return '%'; const x = k === 's' ? v[i++] ?? '' : k === 'd' ? String(Math.trunc(+(v[i++] ?? 0))) : (+(v[i++] ?? 0)).toFixed(d ?? 6); return esq ? x.padEnd(+n) : x.padStart(+n, z ? '0' : ' '); }).replace(/\\n/g, '\n').replace(/\\t/g, '\t'); while (i && i < v.length); return [{ t: semFim(t), ...(t.endsWith('\n') ? {} : { nl: false }) }]; },
  seq(a) { const [i, p, f] = a.length === 1 ? [1, 1, +a[0]] : a.length === 2 ? [+a[0], 1, +a[1]] : a.map(Number); const r = []; for (let x = i; p > 0 ? x <= f : p < 0 && x >= f; x += p) { r.push(x); if (r.length > 1000) break; } return r.join('\n'); },
  basename: a => { const n = nomeDe((a[0] ?? '').replace(/\/$/, '')); return a[1] && n.endsWith(a[1]) ? n.slice(0, -a[1].length) : n; },
  dirname: a => a[0]?.includes('/') ? pai(a[0]) : '.',
  sha256sum: (a, c) => lerArquivos('sha256sum', a, c, (t, p = [t]) => p.map((x, i) => { let h = 0x811c9dc5, r = ''; for (let k = 0; r.length < 64; k++) { for (const y of x + k) h = Math.imul(h ^ y.charCodeAt(0), 16777619) >>> 0; r += h.toString(16).padStart(8, '0'); } return `${r}  ${a[i] ?? '-'}`; }).join('\n')),
  diff(a, c) {
    const o = opcoes(a, 'U'), [x, y] = o.r; if (!y) return erro('diff: missing operand', 'Exemplo: diff antigo.txt novo.txt', 2);
    return lerArquivos('diff', [x, y], c, (_, [p, q]) => { if (/[uU]/.test(o.f)) { const t = trechos(p, q); return { saida: t.length ? [`--- ${x}`, `+++ ${y}`, ...t.flat()].map(z => z[0] === '-' ? cor(c, '31', z) : z[0] === '+' ? cor(c, '32', z) : z[0] === '@' ? cor(c, '36', z) : z).join('\n') : '', cod: +(t.length > 0) }; } const l = linhas(p), r = linhas(q), saida = [...l.filter(z => !r.includes(z)).map(z => cor(c, '31', '< ' + z)), ...r.filter(z => !l.includes(z)).map(z => cor(c, '32', '> ' + z))]; return { saida: saida.join('\n'), cod: +(saida.length > 0) }; });
  },
};
Object.assign(ARQUIVOS, { vi: ARQUIVOS.vim, mv: ARQUIVOS.cp, egrep: ARQUIVOS.grep, less: ARQUIVOS.cat, more: ARQUIVOS.cat });
