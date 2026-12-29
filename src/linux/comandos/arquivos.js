// Comandos de arquivos: ls, cp, rm, chmod, find, tar e companhia.
import { diz } from '../../idioma.js';
import { shell } from '../sistema/distros.js';
import {
  apagar,
  caminho,
  casa,
  criarPasta,
  dentro,
  dono,
  existe,
  filhos,
  gravar,
  modo,
  pai,
  pasta,
  podeMexer,
} from '../sistema/pastas.js';
import {
  DICA_SUDO,
  cor,
  erro,
  humano,
  nomeDe,
  opcoes,
  peso,
  podeLer,
  semFim,
  sudo,
  tabela,
} from './apoio.js';

function copiarArvore(c, de, para) {
  // de e para já resolvidos
  for (const q of [de, ...dentro(c.s, de)]) {
    const d = para + q.slice(de.length);
    if (pasta(c.s, q)) {
      if (!existe(c.s, d)) c.s.arquivos[d] = null;
    } else {
      const e = gravar(c.s, d, c.s.arquivos[q], c.root);
      if (e) return e;
      if (c.s.pesos[q]) c.s.pesos[d] = c.s.pesos[q];
      if (c.s.perm[q]) c.s.perm[d] = c.s.perm[q];
    }
  }
  return null;
}

const permissao = (d, n) =>
  (d ? 'd' : '-') +
  [...n.slice(-3)]
    .map(x => (x & 4 ? 'r' : '-') + (x & 2 ? 'w' : '-') + (x & 1 ? 'x' : '-'))
    .join('');

const naoApaga = (s, p) =>
  p === '/' ||
  casa(s).startsWith(p) ||
  ['/etc', '/usr', '/var', '/var/lib', '/boot', '/dev', '/proc'].includes(p);

export const ARQUIVOS = {
  pwd: (a, c) => c.s.cwd,
  cd(a, c) {
    const p =
      a[0] === '-' ? (c.s.antes ?? c.s.cwd) : caminho(c.s, a[0] ?? (c.root ? '/root' : casa(c.s)));
    if (!existe(c.s, p)) {
      return erro(
        `${shell(c.s)}: cd: ${a[0]}: No such file or directory`,
        diz('Use ls para ver as pastas que existem aqui.'),
      );
    }
    if (!pasta(c.s, p)) return erro(`${shell(c.s)}: cd: ${a[0]}: Not a directory`);
    if (p === '/root' && !c.root) return erro(`${shell(c.s)}: cd: ${a[0]}: Permission denied`);
    c.s.antes = c.s.cwd;
    c.s.cwd = p;
    return '';
  },
  ls(a, c) {
    const o = opcoes(a);
    const alvos = o.r.length ? o.r : ['.'];
    const saida = [];
    const erros = [];
    const pintar = (p, n) =>
      pasta(c.s, p)
        ? cor(c, '1;34', n)
        : c.executavel(p)
          ? cor(c, '1;32', n)
          : /\.(tar\.gz|tgz|zip|gz)$/.test(n)
            ? cor(c, '1;31', n)
            : n;
    const listar = itens => {
      if (o.f.includes('t')) itens = itens.toReversed();
      if (o.f.includes('S')) itens = itens.toSorted((x, y) => peso(c.s, y[1]) - peso(c.s, x[1]));
      if (o.f.includes('r')) itens = itens.toReversed();
      if (!o.f.includes('l')) {
        return itens.map(([n, p]) => pintar(p, n)).join(c.tty && !o.f.includes('1') ? '  ' : '\n');
      }
      const l = itens.map(([n, p]) => {
        const q = dono(c.s, p);
        const t = peso(c.s, p);
        return [
          permissao(pasta(c.s, p), modo(c.s, p)),
          q,
          o.f.includes('h') ? humano(t) : String(Math.round(t)),
          pintar(p, n),
        ];
      });
      const lg = i => Math.max(0, ...l.map(x => x[i].length));
      return l
        .map(
          x =>
            `${x[0]} 1 ${x[1].padEnd(lg(1))} ${x[1].padEnd(lg(1))} ${x[2].padStart(lg(2))} ${new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' })} 09:00 ${x[3]}`,
        )
        .join('\n');
    };
    const soltos = [];
    const pastas = [];
    for (const n of alvos) {
      const p = caminho(c.s, n);
      if (!existe(c.s, p)) {
        erros.push(`ls: cannot access '${n}': No such file or directory`);
      } else {
        (pasta(c.s, p) && !o.f.includes('d') ? pastas : soltos).push([n, p]);
      }
    }
    if (soltos.length) saida.push(listar(soltos));
    const abrir = ([n, p]) => {
      const oculto = /[aA]/.test(o.f);
      const itens = filhos(c.s, p)
        .filter(x => oculto || x[0] !== '.')
        .map(x => [x, p === '/' ? '/' + x : `${p}/${x}`]);
      const corpo = [
        ...(o.f.includes('l') ? [`total ${itens.length * 4}`] : []),
        listar(o.f.includes('a') ? [['.', p], ['..', pai(p)], ...itens] : itens),
      ]
        .filter(Boolean)
        .join('\n');
      saida.push((alvos.length > 1 || o.f.includes('R') ? `${n}:\n` : '') + corpo);
      if (o.f.includes('R')) for (const [x, q] of itens) if (pasta(c.s, q)) abrir([`${n}/${x}`, q]);
    };
    pastas.forEach(abrir);
    return {
      saida: tabela(saida.join(soltos.length && !pastas.length ? '\n' : '\n\n')).filter(x => x.t),
      ...(erros.length ? { erro: erros.join('\n'), cod: 2 } : {}),
    };
  },
  find(a, c) {
    const i = a.findIndex(x => /^[-!(]/.test(x));
    const raizes = i === 0 || !a.length ? ['.'] : a.slice(0, i < 0 ? undefined : i);
    const t = i < 0 ? [] : a.slice(i);
    const testes = [];
    const achados = [];
    let fundo = Infinity;
    let apaga = false;
    let faz = null;
    const curinga = (g, m) =>
      new RegExp(
        '^' +
          g
            .replace(/[.+^${}()|\\]/g, '\\$&')
            .replace(/\*/g, '.*')
            .replace(/\?/g, '.') +
          '$',
        m,
      );
    for (let j = 0, nao = false; j < t.length; j++) {
      const k = t[j];
      const por = f => {
        const n = nao;
        testes.push(p => f(p) !== n);
        nao = false;
      };
      if (k === '!' || k === '-not') {
        nao = true;
      } else if (k === '-name' || k === '-iname') {
        const re = curinga(t[++j] ?? '', k === '-iname' ? 'i' : '');
        por(p => re.test(nomeDe(p)));
      } else if (k === '-type') {
        const d = t[++j] === 'd';
        por(p => pasta(c.s, p) === d);
      } else if (k === '-size') {
        const [, sinal, n, u] = (t[++j] ?? '').match(/^([+-]?)(\d+)([ckMG]?)$/) ?? [];
        const lim = n * ({ c: 1, k: 1024, M: 1048576, G: 1073741824 }[u] ?? 512);
        por(p => {
          const x = pasta(c.s, p) ? 4096 : peso(c.s, p);
          return sinal === '-' ? x < lim : sinal === '+' ? x > lim : Math.ceil(x) === lim;
        });
      } else if (k === '-perm') {
        const n = (t[++j] ?? '').replace(/^[-/]/, '');
        por(p => modo(c.s, p) === n);
      } else if (k === '-user') {
        const n = t[++j];
        por(p => dono(c.s, p) === n);
      } else if (k === '-empty') {
        por(p => (pasta(c.s, p) ? !filhos(c.s, p).length : !peso(c.s, p)));
      } else if (k === '-mtime' || k === '-mmin' || k === '-newer') {
        j++; // shortcut: arquivos não têm data, criar datas se um roteiro precisar
      } else if (k === '-maxdepth') {
        fundo = +t[++j];
      } else if (k === '-delete') {
        apaga = true;
      } else if (k === '-exec') {
        const f = t.findIndex((x, y) => y > j && (x === ';' || x === '+'));
        if (f < 0) {
          return erro(
            "find: missing argument to `-exec'",
            diz('Termine o -exec com \\; assim: find . -name "*.log" -exec ls -l {} \\;'),
          );
        }
        faz = t.slice(j + 1, f);
        j = f;
      } else if (k !== '-print' && k !== '-xdev') {
        return erro(`find: unknown predicate \`${k}'`);
      }
    }
    for (const r of raizes) {
      const b = caminho(c.s, r);
      if (!existe(c.s, b)) return erro(`find: '${r}': No such file or directory`);
      for (const p of [b, ...dentro(c.s, b).sort()]) {
        if (p.slice(b.length).split('/').length - 1 <= fundo && testes.every(f => f(p))) {
          achados.push([r === '/' ? p : r.replace(/\/$/, '') + p.slice(b.length), p]);
        }
      }
    }
    if (apaga) {
      for (const [n, p] of achados) {
        if (!podeMexer(c.s, p, c.root)) {
          return erro(`find: cannot delete '${n}': Permission denied`, DICA_SUDO);
        }
        if (!naoApaga(c.s, p)) apagar(c.s, p);
      }
      c.arrumar();
      return '';
    }
    if (faz) {
      let cod = 0;
      for (const [n] of achados.slice(0, 100)) {
        cod =
          c.sh.invocar(
            faz.map(x => x.replaceAll('{}', n)),
            c,
          ) || cod;
      }
      return { cod };
    }
    return achados.map(x => x[0]).join('\n');
  },
  tree(a, c) {
    const o = opcoes(a, 'L');
    const raiz = caminho(c.s, o.r[0] ?? '.');
    const saida = [cor(c, '1;34', o.r[0] ?? '.')];
    let d = 0;
    let f = 0;
    if (!pasta(c.s, raiz)) return erro(`${o.r[0]} [error opening dir]`);
    const desce = (p, pre, n) =>
      filhos(c.s, p)
        .filter(x => x[0] !== '.')
        .forEach((x, i, l) => {
          const q = p === '/' ? '/' + x : `${p}/${x}`;
          const fim = i === l.length - 1;
          if (pasta(c.s, q)) {
            d++;
          } else {
            f++;
          }
          saida.push(pre + (fim ? '└── ' : '├── ') + (pasta(c.s, q) ? cor(c, '1;34', x) : x));
          if (pasta(c.s, q) && n < +(o.v.L ?? 9)) desce(q, pre + (fim ? '    ' : '│   '), n + 1);
        });
    desce(raiz, '', 1);
    return tabela(saida.join('\n') + `\n\n${d} directories, ${f} files`);
  },
  du(a, c) {
    const o = opcoes(a, 'd');
    const h = o.f.includes('h');
    const fundo = o.f.includes('s') ? 0 : +(o.v.d ?? o.l['max-depth'] ?? 9);
    const saida = [];
    for (const n of o.r.length ? o.r : ['.']) {
      const b = caminho(c.s, n);
      if (!existe(c.s, b)) return erro(`du: cannot access '${n}': No such file or directory`);
      const soma = p =>
        [p, ...dentro(c.s, p)].reduce((t, q) => t + Math.max(4096, peso(c.s, q)), 0) +
        (c.pesoFixo?.(p) ?? 0);
      const alvo = [b, ...dentro(c.s, b).filter(p => pasta(c.s, p) || o.f.includes('a'))]
        .filter(p => p === b || p.slice(b === '/' ? 0 : b.length).split('/').length - 1 <= fundo)
        .sort((x, y) => ((y + '/').startsWith(x + '/') ? 1 : -1));
      for (const p of alvo) {
        saida.push(
          `${h ? humano(soma(p)) : Math.round(soma(p) / 1024)}\t${p === b ? n : n.replace(/\/$/, '') + p.slice(b === '/' ? 0 : b.length)}`,
        );
      }
    }
    return tabela(saida.join('\n'));
  },
  mkdir(a, c) {
    const o = opcoes(a, 'm');
    if (!o.r.length)
      return erro('mkdir: missing operand', diz('Diga o nome da pasta: mkdir projetos'));
    for (const n of o.r) {
      const p = caminho(c.s, n);
      if (existe(c.s, p)) {
        if (o.f.includes('p')) continue;
        return erro(`mkdir: cannot create directory '${n}': File exists`);
      }
      const faltam = [];
      for (let q = p; !existe(c.s, q); q = pai(q)) faltam.unshift(q);
      const base = pai(faltam[0]);
      if (!pasta(c.s, base) || (faltam.length > 1 && !o.f.includes('p'))) {
        return erro(
          `mkdir: cannot create directory '${n}': No such file or directory`,
          diz('Use mkdir -p para criar as pastas do meio também.'),
        );
      }
      if (!c.root && dono(c.s, base) !== c.s.usuario && base !== '/tmp') {
        return erro(`mkdir: cannot create directory '${n}': Permission denied`, DICA_SUDO);
      }
      for (const q of faltam) c.s.arquivos[q] = null;
    }
    return '';
  },
  rmdir(a, c) {
    for (const n of a) {
      const p = caminho(c.s, n);
      if (!pasta(c.s, p)) {
        return erro(
          `rmdir: failed to remove '${n}': ${existe(c.s, p) ? 'Not a directory' : 'No such file or directory'}`,
        );
      }
      if (filhos(c.s, p).length) return erro(`rmdir: failed to remove '${n}': Directory not empty`);
      if (!podeMexer(c.s, p, c.root)) {
        return erro(`rmdir: failed to remove '${n}': Permission denied`, DICA_SUDO);
      }
      apagar(c.s, p);
    }
    return '';
  },
  touch(a, c) {
    for (const n of a) {
      const p = caminho(c.s, n);
      const e = existe(c.s, p) ? null : gravar(c.s, p, '', c.root);
      if (e) return erro(`touch: cannot touch '${n}': ${e}`, sudo(e));
    }
    return a.length ? '' : erro('touch: missing file operand');
  },
  rm(a, c) {
    const o = opcoes(a);
    if (!o.r.length) return o.f.includes('f') ? '' : erro('rm: missing operand');
    for (const n of o.r) {
      const p = caminho(c.s, n);
      if (!existe(c.s, p)) {
        if (o.f.includes('f')) continue;
        return erro(`rm: cannot remove '${n}': No such file or directory`);
      }
      if (pasta(c.s, p) && !/r/i.test(o.f)) {
        return erro(
          `rm: cannot remove '${n}': Is a directory`,
          diz(
            'Para apagar uma pasta com tudo dentro, use rm -r. Não existe lixeira: apagou, acabou.',
          ),
        );
      }
      if (!podeMexer(c.s, p, c.root)) {
        return erro(`rm: cannot remove '${n}': Permission denied`, DICA_SUDO);
      }
      if (naoApaga(c.s, p)) {
        return erro(
          p === '/'
            ? "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe"
            : `rm: refusing to remove '${n}'`,
          diz(
            'O simulador protege as pastas do sistema e a sua pasta pessoal. Num servidor de verdade, esse comando apagaria tudo.',
          ),
        );
      }
      if (Object.keys(c.s.montagens).some(d => d === p || d.startsWith(p + '/'))) {
        return erro(`rm: cannot remove '${n}': Device or resource busy`);
      }
      apagar(c.s, p);
    }
    c.arrumar();
    return '';
  },
  cp(a, c) {
    const o = opcoes(a);
    const nomes = [...o.r];
    const para = nomes.pop();
    const mover = c.nome === 'mv';
    if (!nomes.length) {
      return erro(
        `${c.nome}: missing ${para ? 'destination ' : ''}file operand${para ? ` after '${para}'` : ''}`,
        diz`Exemplo: ${c.nome} notas.txt copia.txt`,
      );
    }
    const alvo = caminho(c.s, para);
    if (nomes.length > 1 && !pasta(c.s, alvo)) {
      return erro(`${c.nome}: target '${para}' is not a directory`);
    }
    for (const n of nomes) {
      const de = caminho(c.s, n);
      const d = pasta(c.s, alvo) ? caminho(c.s, `${alvo}/${nomeDe(de)}`) : alvo;
      if (!existe(c.s, de)) return erro(`${c.nome}: cannot stat '${n}': No such file or directory`);
      if (de === d) return erro(`${c.nome}: '${n}' and '${para}' are the same file`);
      if (pasta(c.s, de) && !mover && !/[raR]/.test(o.f)) {
        return erro(
          `cp: -r not specified; omitting directory '${n}'`,
          diz('Para copiar uma pasta com tudo dentro, use cp -r.'),
        );
      }
      if (d.startsWith(de + '/')) {
        return erro(
          `${c.nome}: cannot ${mover ? 'move' : 'copy'} '${n}' to a subdirectory of itself`,
        );
      }
      if (!podeLer(c, de) || (mover && !podeMexer(c.s, de, c.root))) {
        return erro(
          `${c.nome}: cannot ${mover ? 'move' : 'open'} '${n}': Permission denied`,
          DICA_SUDO,
        );
      }
      if (pasta(c.s, de) && !c.root && dono(c.s, pai(d)) !== c.s.usuario && pai(d) !== '/tmp') {
        return erro(`${c.nome}: cannot create directory '${d}': Permission denied`, DICA_SUDO);
      }
      if (!pasta(c.s, pai(d))) {
        return erro(`${c.nome}: cannot create '${para}': No such file or directory`);
      }
      const e = copiarArvore(c, de, d);
      if (e) return erro(`${c.nome}: cannot create '${para}': ${e}`, sudo(e));
      if (mover) apagar(c.s, de);
    }
    c.arrumar();
    return '';
  },
  rsync(a, c) {
    const o = opcoes(a, 'e');
    const [de, para] = o.r;
    if (!para) {
      return erro(
        'rsync error: syntax or usage error (code 1)',
        diz('Exemplo: rsync -av --delete /srv/dados/ /srv/copia/'),
      );
    }
    const b = caminho(c.s, de);
    const alvo = caminho(c.s, para);
    const d = de.endsWith('/') || !pasta(c.s, b) ? alvo : `${alvo}/${nomeDe(b)}`;
    if (!existe(c.s, b)) {
      return erro(`rsync: change_dir "${de}" failed: No such file or directory (2)`, undefined, 23);
    }
    if (!c.root && dono(c.s, existe(c.s, d) ? d : pai(d)) !== c.s.usuario) {
      return erro(`rsync: mkdir "${para}" failed: Permission denied (13)`, DICA_SUDO, 11);
    }
    criarPasta(c.s, pasta(c.s, b) ? d : pai(d));
    if (o.l.delete) {
      for (const q of dentro(c.s, d)) if (!existe(c.s, b + q.slice(d.length))) apagar(c.s, q);
    }
    const lista = pasta(c.s, b) ? dentro(c.s, b) : [b];
    const e = copiarArvore(c, b, d);
    if (e) return erro(`rsync: write failed on "${para}": ${e}`, sudo(e), 11);
    return o.f.includes('v')
      ? `sending incremental file list\n${lista.map(q => q.slice(b.length + 1) || nomeDe(q)).join('\n')}\n\nsent ${lista.reduce((t, q) => t + peso(c.s, q), 90)} bytes  received 35 bytes`
      : '';
  },
  tar(a, c) {
    if (a[0] && a[0][0] !== '-') a = ['-' + a[0], ...a.slice(1)];
    const o = opcoes(a, 'fC');
    const arq = o.v.f && caminho(c.s, o.v.f);
    const base = o.v.C ? caminho(c.s, o.v.C) : c.s.cwd;
    const v = o.f.includes('v');
    if (!arq || !/[cxt]/.test(o.f)) {
      return erro(
        "tar: You must specify one of the '-Acdtrux' options",
        diz('Para compactar: tar -czf copia.tar.gz pasta. Para abrir: tar -xzf copia.tar.gz'),
        2,
      );
    }
    if (o.f.includes('c')) {
      const pacote = {};
      let gb = 0;
      if (!o.r.length) {
        return erro('tar: Cowardly refusing to create an empty archive', undefined, 2);
      }
      for (const n of o.r) {
        const p = caminho({ cwd: base }, n);
        if (!existe(c.s, p)) {
          return erro(`tar: ${n}: Cannot stat: No such file or directory`, undefined, 2);
        }
        for (const q of [p, ...dentro(c.s, p)]) {
          pacote[(n.replace(/^\/|\/$/g, '') || '.') + q.slice(p.length)] = c.s.arquivos[q];
          gb += c.s.pesos[q] ?? 0;
        }
      }
      const e = gravar(c.s, arq, '\x1ftar' + JSON.stringify(pacote), c.root);
      if (e) return erro(`tar: ${o.v.f}: Cannot open: ${e}`, sudo(e), 2);
      if (gb) c.s.pesos[arq] = gb * 0.7;
      c.arrumar();
      return {
        saida: v ? Object.keys(pacote).join('\n') : '',
        ...(o.r.some(n => n[0] === '/')
          ? { erro: "tar: Removing leading `/' from member names", cod: 0 }
          : {}),
      };
    }
    if (!c.s.arquivos[arq]?.startsWith('\x1ftar')) {
      return erro(
        `tar: ${o.v.f}: ${existe(c.s, arq) ? 'This does not look like a tar archive' : 'Cannot open: No such file or directory'}`,
        undefined,
        2,
      );
    }
    const pacote = JSON.parse(c.s.arquivos[arq].slice(4));
    if (o.f.includes('t')) return Object.keys(pacote).join('\n');
    for (const [n, t] of Object.entries(pacote)) {
      const p = caminho({ cwd: base }, n);
      if (!podeMexer(c.s, p, c.root)) {
        return erro(`tar: ${n}: Cannot open: Permission denied`, DICA_SUDO, 2);
      }
      criarPasta(c.s, t === null ? p : pai(p));
      if (t !== null) c.s.arquivos[p] = t;
    }
    return v ? Object.keys(pacote).join('\n') : '';
  },
  chmod(a, c) {
    const rec = a.includes('-R');
    const [m, ...nomes] = a.filter(x => x !== '-R' && x !== '-v');
    if (!nomes.length) {
      return erro(
        'chmod: missing operand',
        diz('Exemplo: chmod +x script.sh ou chmod 644 pagina.html'),
      );
    }
    if (!/^([0-7]{3,4}|([ugoa]*[-+=][rwxX]*)(,[ugoa]*[-+=][rwxX]*)*)$/.test(m)) {
      return erro(
        `chmod: invalid mode: '${m}'`,
        diz('Use números, como 644, ou letras, como +x ou u+w.'),
      );
    }
    for (const n of nomes) {
      const p = caminho(c.s, n);
      if (!existe(c.s, p)) return erro(`chmod: cannot access '${n}': No such file or directory`);
      if (!podeMexer(c.s, p, c.root)) {
        return erro(`chmod: changing permissions of '${n}': Operation not permitted`, DICA_SUDO);
      }
      for (const q of rec ? [p, ...dentro(c.s, p)] : [p]) {
        let v = [...modo(c.s, q).slice(-3)].map(Number);
        if (/^\d/.test(m)) {
          v = [...m.slice(-3)].map(Number);
        } else {
          for (const x of m.split(',')) {
            const [, quem, op, b] = x.match(/^([ugoa]*)([-+=])(.*)$/);
            const bits = [...b].reduce(
              (t, y) => t | { r: 4, w: 2, x: 1, X: pasta(c.s, q) ? 1 : 0 }[y],
              0,
            );
            v = v.map((y, i) =>
              !quem || quem.includes('a') || quem.includes('ugo'[i])
                ? op === '+'
                  ? y | bits
                  : op === '-'
                    ? y & ~bits
                    : bits
                : y,
            );
          }
        }
        c.s.perm[q] = v.join('');
      }
    }
    return '';
  },
  chown(a, c) {
    const rec = a.includes('-R');
    const [quem, ...nomes] = a.filter(x => x !== '-R' && x !== '-v');
    if (!nomes.length)
      return erro('chown: missing operand', diz('Exemplo: sudo chown -R $USER pasta'));
    const u = quem.split(':')[0];
    if (u && ![c.s.usuario, 'root', 'www-data', 'nginx', 'postgres', 'nobody'].includes(u)) {
      return erro(`chown: invalid user: '${quem}'`);
    }
    if (!c.root) {
      return erro(
        `chown: changing ownership of '${nomes[0]}': Operation not permitted`,
        diz('Só o administrador muda o dono de um arquivo. Use sudo.'),
      );
    }
    for (const n of nomes) {
      const p = caminho(c.s, n);
      if (!existe(c.s, p)) return erro(`chown: cannot access '${n}': No such file or directory`);
      if (u) for (const q of rec ? [p, ...dentro(c.s, p)] : [p]) c.s.donos[q] = u;
    }
    return '';
  },
  stat(a, c) {
    const p = caminho(c.s, a[0] ?? '.');
    return existe(c.s, p)
      ? tabela(
          `  File: ${a[0] ?? '.'}\n  Size: ${Math.round(peso(c.s, p))}\t${pasta(c.s, p) ? 'directory' : 'regular file'}\nAccess: (0${modo(c.s, p)}/${permissao(pasta(c.s, p), modo(c.s, p))})  Uid: ${dono(c.s, p)}   Gid: ${dono(c.s, p)}`,
        )
      : erro(`stat: cannot statx '${a[0]}': No such file or directory`);
  },
  tee(a, c) {
    const o = opcoes(a);
    for (const n of o.r) {
      const p = caminho(c.s, n);
      if (p === '/dev/null') continue;
      const e = gravar(
        c.s,
        p,
        (o.f.includes('a') ? (c.s.arquivos[p] ?? '') : '') + c.stdin,
        c.root,
      );
      if (e) return { ...erro(`tee: ${n}: ${e}`, sudo(e)), saida: semFim(c.stdin) };
    }
    return semFim(c.stdin);
  },
  vim(a, c) {
    const n = a.find(x => !/^[-+]/.test(x));
    const p = n && caminho(c.s, n);
    const linha = +a.find(x => /^\+\d+$/.test(x))?.slice(1) || undefined;
    if (p && pasta(c.s, p)) {
      return erro(
        `"${n}" is a directory`,
        diz('O vim abre arquivos. Diga o nome de um, como vim notas.txt'),
      );
    }
    if (p && existe(c.s, p) && !podeLer(c, p)) return erro(`"${n}" [Permission Denied]`, DICA_SUDO);
    c.acao = {
      tipo: 'vim',
      caminho: p ?? null,
      mostra: n ?? '',
      texto: c.s.arquivos[p] ?? '',
      novo: !!p && !existe(c.s, p),
      leitura: !!p && existe(c.s, p) && !podeMexer(c.s, p, c.root),
      root: c.root,
      linha,
    };
    return '';
  },
  nano(a, c) {
    const n = a.find(x => x[0] !== '-');
    if (!n)
      return erro(diz('nano: diga o arquivo que quer editar'), diz('Exemplo: nano notas.txt'));
    const p = caminho(c.s, n);
    if (pasta(c.s, p)) return erro(`nano: ${n} is a directory`);
    if (!pasta(c.s, pai(p))) return erro(`nano: Directory '${pai(p)}' does not exist`);
    if (existe(c.s, p) && !podeLer(c, p)) {
      return erro(`nano: Error reading ${n}: Permission denied`, DICA_SUDO);
    }
    c.acao = { tipo: 'nano', caminho: p, texto: c.s.arquivos[p] ?? '', root: c.root };
    return '';
  },
};

Object.assign(ARQUIVOS, {
  vi: ARQUIVOS.vim,
  mv: ARQUIVOS.cp,
});
