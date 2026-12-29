// git de verdade o bastante para o dia a dia: commits, ramos, conflitos e repositório central na
// própria máquina. O repositório inteiro mora em um arquivo dentro de .git, então cp, mv, tar e
// rm -rf .git funcionam como no real.
import { diz } from '../idioma.js';
import { cor, erro, tabela } from './comandos/apoio.js';
import * as S from './sistema.js';

const DADOS = 'objects/pack/dados.json';

const pasta = (s, raiz) =>
  S.existe(s, `${raiz}/.git`) ? `${raiz}/.git` : S.existe(s, `${raiz}/${DADOS}`) ? raiz : null;

const longo = t =>
  (S.codigo(t) + S.codigo(t + '.') + S.codigo(t + ':') + S.codigo(t + ';')).slice(0, 40);

const curto = id => id.slice(0, 7);

const partir = t => {
  const l = t.split('\n');
  if (l.at(-1) === '') l.pop();
  return l;
};

const quando = d => {
  const t = new Date(d).toString().match(/^(\w+ \w+) (\d+) (\d+) ([\d:]+) GMT([+-]\d+)/);
  return `${t[1]} ${+t[2]} ${t[4]} ${t[3]} ${t[5]}`;
};

/** Pares [i, j] das linhas iguais, na maior sequência em comum. */
function casar(a, b) {
  let ini = 0;
  let fa = a.length;
  let fb = b.length;
  const antes = [];
  const depois = [];
  while (ini < fa && ini < fb && a[ini] === b[ini]) antes.push([ini, ini++]);
  while (fa > ini && fb > ini && a[fa - 1] === b[fb - 1]) depois.unshift([--fa, --fb]);
  const n = fa - ini;
  const m = fb - ini;
  // shortcut: arquivo enorme mostra o miolo inteiro como trocado; usar Myers se isso incomodar
  if (n * m > 4e6) return [...antes, ...depois];
  const t = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  const meio = [];
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i][j] =
        a[ini + i] === b[ini + j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[ini + i] === b[ini + j]) {
      meio.push([ini + i++, ini + j++]);
    } else if (t[i + 1][j] >= t[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return [...antes, ...meio, ...depois];
}

/**
 * Trechos trocados no formato unificado, com três linhas de contexto. Também serve ao comando diff
 * -u.
 */
export function trechos(ta, tb) {
  const a = partir(ta);
  const b = partir(tb);
  const ops = [];
  let i = 0;
  let j = 0;
  for (const [x, y] of [...casar(a, b), [a.length, b.length]]) {
    while (i < x) ops.push(['-', a[i], ++i, j]);
    while (j < y) ops.push(['+', b[j], i, ++j]);
    if (x < a.length) ops.push([' ', a[x], ++i, ++j]);
  }
  const muda = ops.flatMap((o, k) => (o[0] === ' ' ? [] : [k]));
  const r = [];
  for (let k = 0; k < muda.length;) {
    let f = k;
    while (f + 1 < muda.length && muda[f + 1] - muda[f] <= 6) f++;
    const h = ops.slice(Math.max(0, muda[k] - 3), muda[f] + 4);
    const na = h.filter(o => o[0] !== '+').length;
    const nb = h.filter(o => o[0] !== '-').length;
    const p = h[0];
    const la = p[2] - (p[0] === '+' ? 0 : 1);
    const lb = p[3] - (p[0] === '-' ? 0 : 1);
    r.push([
      `@@ -${na ? la + 1 : la}${na === 1 ? '' : ',' + na} +${nb ? lb + 1 : lb}${nb === 1 ? '' : ',' + nb} @@`,
      ...h.map(o => o[0] + o[1]),
    ]);
    k = f + 1;
  }
  return r;
}

/** Junta três versões. Devolve { t, conflito }. */
function mesclar(base, a, b, nome) {
  const [o, x, y] = [base, a, b].map(partir);
  const ma = new Map(casar(o, x));
  const mb = new Map(casar(o, y));
  const fora = [];
  const igual = (p, q) => p.join('\n') === q.join('\n') && p.length === q.length;
  let i = 0;
  let ia = 0;
  let ib = 0;
  let conflito = false;
  for (;;) {
    let k = i;
    while (k < o.length && !(ma.has(k) && mb.has(k))) k++;
    const A = x.slice(ia, k < o.length ? ma.get(k) : undefined);
    const B = y.slice(ib, k < o.length ? mb.get(k) : undefined);
    const O = o.slice(i, k);
    if (igual(A, O)) {
      fora.push(...B);
    } else if (igual(B, O) || igual(A, B)) {
      fora.push(...A);
    } else {
      conflito = true;
      fora.push('<<<<<<< HEAD', ...A, '=======', ...B, `>>>>>>> ${nome}`);
    }
    if (k >= o.length) break;
    fora.push(o[k]);
    i = k + 1;
    ia = ma.get(k) + 1;
    ib = mb.get(k) + 1;
  }
  return { t: fora.join('\n') + (fora.length ? '\n' : ''), conflito };
}

export function git(a, c) {
  const { s } = c;
  const cd = s.cwd;
  if (a[0] === '-C') {
    const p = S.caminho(s, a[1] ?? '');
    if (!S.pasta(s, p)) {
      return erro(`fatal: cannot change to '${a[1]}': No such file or directory`, undefined, 128);
    }
    s.cwd = p;
    try {
      return git(a.slice(2), c);
    } finally {
      s.cwd = cd;
    }
  }
  const [sub, ...r] = a;
  const bandeira = (...n) => r.some(x => n.includes(x));
  const valor = (...n) => {
    const i = r.findIndex(x => n.includes(x));
    return i < 0 ? undefined : r[i + 1];
  };
  const livres = (...comValor) => r.filter((x, i) => x[0] !== '-' && !comValor.includes(r[i - 1]));
  if (!sub || sub === 'help' || sub === '--help') {
    return tabela(
      diz(
        'usage: git <command> [<args>]\n\ncomeçar\n   init       cria um repositório nesta pasta\n   clone      copia um repositório que já existe\n\ntrabalhar\n   status     o que mudou desde o último commit\n   add        separa mudanças para o próximo commit\n   commit     grava o que foi separado\n   diff       mostra as linhas que mudaram\n   restore    desfaz mudanças em um arquivo\n\nhistória\n   log        lista os commits\n   show       mostra um commit\n   revert     cria um commit que desfaz outro\n   reset      volta o ramo para outro commit\n   stash      guarda as mudanças para depois\n\nramos e equipe\n   branch, switch, merge, tag, remote, push, pull, fetch',
      ),
    );
  }
  if (sub === '--version' || sub === 'version') {
    return `git version ${{ ubuntu: '2.43.0', debian: '2.47.3', fedora: '2.51.1', arch: '2.52.0', rocky: '2.47.3', macos: '2.50.1 (Apple Git-155)' }[s.distro]}`;
  }
  const casa = c.root ? '/root' : S.casa(s);
  const arqGlobal = `${casa}/.gitconfig`;
  const lerIni = t => {
    const o = {};
    let g = '';
    for (const l of (t ?? '').split('\n')) {
      const m = l.match(/^\s*\[(\w+)(?:\s+"(.+)")?\]/);
      const v = l.match(/^\s*(\w+)\s*=\s*(.*)$/);
      if (m) {
        g = m[1].toLowerCase() + (m[2] ? '.' + m[2] : '');
      } else if (v) {
        o[`${g}.${v[1].toLowerCase()}`] = v[2];
      }
    }
    return o;
  };
  const iniDe = o => {
    const g = {};
    for (const [k, v] of Object.entries(o)) {
      const p = k.split('.');
      const n = p.pop();
      (g[p[0] + (p[1] ? ` "${p.slice(1).join('.')}"` : '')] ??= []).push(`\t${n} = ${v}`);
    }
    return Object.entries(g)
      .map(([k, l]) => `[${k}]\n${l.join('\n')}\n`)
      .join('');
  };
  const fatal = (t, d, cod = 128) => erro(`fatal: ${t}`, d, cod);
  const gravarOu = (p, t) => {
    const e = S.gravar(s, p, t, c.root);
    if (e) {
      throw fatal(
        `could not write '${p}': ${e}`,
        e === 'Permission denied'
          ? diz('Esta pasta é do sistema. Use sudo git, ou vire dono dela com chown.')
          : undefined,
      );
    }
  };

  // ---- repositório
  const abrir = raiz => {
    const g = pasta(s, raiz);
    try {
      return JSON.parse(s.arquivos[`${g}/${DADOS}`]);
    } catch {
      return null;
    }
  };
  const salvar = (raiz, R) => {
    const g = pasta(s, raiz);
    gravarOu(`${g}/${DADOS}`, JSON.stringify(R));
    gravarOu(`${g}/HEAD`, R.ramo ? `ref: refs/heads/${R.ramo}\n` : `${R.solto}\n`);
    for (const [n, id] of Object.entries(R.refs)) {
      const p = `${g}/refs/heads/${n}`;
      S.criarPasta(s, S.pai(p));
      s.arquivos[p] = id + '\n';
    }
    for (const p of S.dentro(s, `${g}/refs/heads`)) {
      if (!S.pasta(s, p) && !R.refs[p.slice(`${g}/refs/heads/`.length)]) S.apagar(s, p);
    }
    if (!R.nu) {
      gravarOu(
        `${g}/config`,
        iniDe({
          'core.repositoryformatversion': 0,
          'core.bare': 'false',
          ...R.config,
          ...Object.fromEntries(
            Object.entries(R.remotos).flatMap(([n, u]) => [
              [`remote.${n}.url`, u],
              [`remote.${n}.fetch`, `+refs/heads/*:refs/remotes/${n}/*`],
            ]),
          ),
          ...Object.fromEntries(
            Object.entries(R.segue).flatMap(([n, u]) => [
              [`branch.${n}.remote`, u.split('/')[0]],
              [`branch.${n}.merge`, `refs/heads/${u.split('/').slice(1).join('/')}`],
            ]),
          ),
        }),
      );
    }
  };
  const criar = (raiz, ramo, nu) => {
    if (!S.podeMexer(s, S.existe(s, raiz) ? raiz : S.pai(raiz), c.root)) {
      throw fatal(
        `cannot mkdir ${raiz}: Permission denied`,
        diz('Esta pasta é do sistema. Use sudo git, ou vire dono dela com chown.'),
      );
    }
    const g = nu ? raiz : `${raiz}/.git`;
    for (const p of ['objects/pack', 'refs/heads', 'refs/tags', 'hooks']) {
      S.criarPasta(s, `${g}/${p}`);
    }
    const R = {
      ramo,
      solto: null,
      refs: {},
      longe: {},
      tags: {},
      commits: {},
      blobs: {},
      ind: {},
      remotos: {},
      segue: {},
      config: {},
      mescla: null,
      guardado: [],
      diario: [],
      nu,
    };
    s.arquivos[`${g}/${DADOS}`] = '{}';
    s.arquivos[`${g}/HEAD`] = '';
    if (!nu) s.arquivos[`${g}/config`] = '';
    return R;
  };
  const ramoPadrao = () => lerIni(c.ler(arqGlobal))['init.defaultbranch'] ?? 'master';

  try {
    if (sub === 'config') {
      const g = bandeira('--global');
      const l = r.filter(x => x[0] !== '-');
      const onde = achaRaiz();
      if (!g && !onde && !bandeira('-l', '--list')) {
        return fatal(
          'not in a git directory',
          diz('Para valer em todos os repositórios, use git config --global.'),
        );
      }
      const R = onde && abrir(onde);
      const tudo = { ...lerIni(c.ler(arqGlobal)), ...R?.config };
      if (bandeira('-l', '--list')) {
        return Object.entries(tudo)
          .map(([k, v]) => `${k}=${v}`)
          .join('\n');
      }
      const k = (l[0] ?? '').toLowerCase();
      if (!/^\w+\.[\w.]+$/.test(k)) {
        return erro(
          `error: key does not contain a section: ${l[0] ?? ''}`,
          diz('Exemplo: git config --global user.name "Seu Nome"'),
        );
      }
      if (l[1] === undefined) return tudo[k] ?? { cod: 1 };
      if (g) {
        gravarOu(arqGlobal, iniDe({ ...lerIni(c.ler(arqGlobal)), [k]: l[1] }));
      } else {
        R.config[k] = l[1];
        salvar(onde, R);
      }
      return '';
    }
    if (sub === 'init') {
      const nu = bandeira('--bare');
      const alvo = S.caminho(s, livres('-b', '--initial-branch')[0] ?? '.');
      if (pasta(s, alvo)) {
        return `Reinitialized existing Git repository in ${alvo}${nu ? '' : '/.git'}/`;
      }
      const b =
        valor('-b', '--initial-branch') ??
        r.find(x => x.startsWith('--initial-branch='))?.split('=')[1];
      const ramo = b ?? ramoPadrao();
      const dica = !b && !lerIni(c.ler(arqGlobal))['init.defaultbranch'];
      salvar(alvo, criar(alvo, ramo, nu));
      return {
        saida: [
          ...(dica
            ? [
                {
                  t: `hint: Using 'master' as the name for the initial branch. This default branch name\nhint: is subject to change. To configure the initial branch name to use in all\nhint: of your new repositories, which will suppress this warning, call:\nhint:\nhint: \tgit config --global init.defaultBranch <name>`,
                  c: 'erro',
                },
              ]
            : []),
          { t: `Initialized empty Git repository in ${alvo}${nu ? '' : '/.git'}/` },
        ],
      };
    }
    if (sub === 'clone') {
      const [de, para] = livres('-b', '--depth', '--branch');
      if (!de) {
        return fatal(
          'You must specify a repository to clone.',
          diz('Exemplo: git clone /srv/git/site.git'),
        );
      }
      const origem = local(de);
      const nome =
        para ??
        de
          .replace(/\/+$/, '')
          .split('/')
          .at(-1)
          .replace(/\.git$/, '');
      const alvo = S.caminho(s, nome);
      if (S.filhos(s, alvo).length) {
        return fatal(`destination path '${nome}' already exists and is not an empty directory.`);
      }
      const F = abrir(origem);
      const ramo = F.refs[F.ramo] ? F.ramo : (Object.keys(F.refs)[0] ?? F.ramo);
      const R = criar(alvo, ramo);
      if (!S.existe(s, alvo)) S.criarPasta(s, alvo);
      Object.assign(R, {
        commits: { ...F.commits },
        blobs: { ...F.blobs },
        longe: Object.fromEntries(Object.entries(F.refs).map(([n, id]) => [`origin/${n}`, id])),
        tags: { ...F.tags },
        remotos: { origin: de[0] === '/' ? origem : de },
        segue: { [ramo]: `origin/${ramo}` },
      });
      const vazio = !F.refs[ramo];
      if (!vazio) {
        R.refs[ramo] = F.refs[ramo];
        por(alvo, {}, R.commits[R.refs[ramo]].t, R);
        R.ind = { ...R.commits[R.refs[ramo]].t };
      }
      salvar(alvo, R);
      return {
        saida: [
          { t: `Cloning into '${nome}'...`, ms: 400 },
          ...(vazio
            ? [{ t: 'warning: You appear to have cloned an empty repository.', c: 'erro' }]
            : [{ t: 'done.' }]),
        ],
      };
    }

    const raiz = achaRaiz();
    if (!raiz) {
      return fatal(
        'not a git repository (or any of the parent directories): .git',
        diz('Entre na pasta do projeto, ou crie um repositório aqui com git init.'),
      );
    }
    const R = abrir(raiz);
    if (!R?.refs) return fatal('bad object HEAD', diz('O conteúdo de .git foi alterado à mão.'));
    if (R.nu && !['log', 'show', 'branch', 'tag', 'remote'].includes(sub)) {
      return fatal(
        'this operation must be run in a work tree',
        diz('Um repositório --bare só guarda a história. Clone ele em outra pasta para trabalhar.'),
      );
    }
    const cabeca = () => (R.ramo ? R.refs[R.ramo] : R.solto);
    const arvore = id => (id ? R.commits[id].t : {});
    const fim = x => {
      salvar(raiz, R);
      return x;
    };
    const rel = p => {
      const q = `${raiz}/${p}`.replace('//', '/');
      if (q.startsWith(cd2 + '/')) return q.slice(cd2.length + 1);
      const x = q.split('/');
      const y = cd2.split('/');
      let i = 0;
      while (x[i] === y[i]) i++;
      return '../'.repeat(y.length - i) + x.slice(i).join('/');
    };
    const cd2 = s.cwd === '/' ? '' : s.cwd;
    const guardarTexto = t => {
      const h = longo('blob ' + t);
      R.blobs[h] = t;
      return h;
    };
    const ignora = (() => {
      const pad = partir(s.arquivos[`${raiz}/.gitignore`] ?? '')
        .map(l => l.trim())
        .filter(l => l && l[0] !== '#')
        .map(l => {
          const nao = l[0] === '!';
          const x = l.replace(/^!/, '');
          const dir = x.endsWith('/');
          const y = x.replace(/\/$/, '');
          const re = y
            .replace(/^\//, '')
            .replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*\*/g, '\0')
            .replace(/\*/g, '[^/]*')
            .replace(/\?/g, '[^/]')
            .replace(/\0/g, '.*');
          return [
            new RegExp(`${y.includes('/') ? '^' : '(^|/)'}${re}${dir ? '/' : '(/|$)'}`),
            !nao,
          ];
        });
      return p => pad.reduce((v, [re, sim]) => (re.test(p) ? sim : v), false);
    })();
    const trabalho = () =>
      Object.fromEntries(
        S.dentro(s, raiz)
          .filter(p => !S.pasta(s, p) && !p.startsWith(`${raiz}/.git/`))
          .map(p => [p.slice(raiz.length + 1), s.arquivos[p]])
          .filter(([p]) => R.ind[p] || !ignora(p)),
      );
    const estado = () => {
      const h = arvore(cabeca());
      const w = trabalho();
      const i = R.ind;
      const conf = R.mescla?.conf ?? [];
      return {
        w,
        conf,
        sep: [...new Set([...Object.keys(h), ...Object.keys(i)])]
          .filter(p => h[p] !== i[p] && !conf.includes(p))
          .sort()
          .map(p => [!h[p] ? 'A' : !i[p] ? 'D' : 'M', p]),
        mod: Object.keys(i)
          .filter(p => !conf.includes(p) && (w[p] === undefined || R.blobs[i[p]] !== w[p]))
          .sort()
          .map(p => [w[p] === undefined ? 'D' : 'M', p]),
        novos: Object.keys(w)
          .filter(p => !i[p] && !conf.includes(p))
          .sort(),
      };
    };
    const achar = n => {
      const [, base, sufixo = ''] = (n ?? 'HEAD').match(/^(.*?)((?:[~^]\d*)*)$/);
      const d = base.match(/^HEAD@\{(\d+)\}$/);
      let id = d
        ? R.diario.at(-1 - d[1])?.[0]
        : ['HEAD', '@', ''].includes(base)
          ? cabeca()
          : (R.refs[base] ??
            R.longe[base] ??
            R.tags[base] ??
            (/^[0-9a-f]{4,40}$/.test(base)
              ? Object.keys(R.commits).find(x => x.startsWith(base))
              : undefined));
      for (const x of sufixo.match(/[~^]\d*/g) ?? []) {
        for (let k = x[0] === '^' ? 1 : +(x.slice(1) || 1); k > 0 && id; k--) {
          id = R.commits[id].p[0];
        }
      }
      return id;
    };
    const exigir = n =>
      achar(n) ??
      (() => {
        throw fatal(
          `ambiguous argument '${n}': unknown revision or path not in the working tree.`,
          diz('Veja os commits com git log --oneline e os ramos com git branch.'),
        );
      })();
    const ancestrais = id => {
      const v = new Set();
      const f = [id];
      while (f.length) {
        const x = f.pop();
        if (!x || v.has(x)) continue;
        v.add(x);
        f.push(...R.commits[x].p);
      }
      return v;
    };
    const mover = (id, porque) => {
      if (R.ramo) {
        R.refs[R.ramo] = id;
      } else {
        R.solto = id;
      }
      R.diario.push([id, porque]);
    };
    const autor = () => {
      const g = { ...lerIni(c.ler(arqGlobal)), ...R.config };
      if (!g['user.name'] || !g['user.email']) {
        throw erro(
          'Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nto set your account\'s default identity.',
          diz(
            'O git assina cada commit. Só precisa fazer isso uma vez: rode os dois comandos com o nome que quiser.',
          ),
          128,
        );
      }
      return { a: g['user.name'], e: g['user.email'] };
    };
    const commitar = (m, p, t) => {
      const x = { p, ...autor(), d: Date.now(), m, t };
      const id = longo(JSON.stringify(x) + Object.keys(R.commits).length);
      R.commits[id] = x;
      return id;
    };
    const alvos = nomes => {
      const w = trabalho();
      const todos = [...new Set([...Object.keys(w), ...Object.keys(R.ind)])];
      return nomes.flatMap(n => {
        const p = S.caminho(s, n);
        const d = p === raiz ? '' : p.slice(raiz.length + 1);
        const l = todos.filter(x => !d || x === d || x.startsWith(d + '/'));
        if (!l.length && !(S.pasta(s, p) || p === raiz)) {
          if (S.existe(s, p) && ignora(d)) {
            throw erro(
              `The following paths are ignored by one of your .gitignore files:\n${d}\nhint: Use -f if you really want to add them.`,
            );
          }
          throw fatal(
            `pathspec '${n}' did not match any files`,
            diz('Confira o nome com git status.'),
          );
        }
        return l;
      });
    };
    const mudancas = (x, y) =>
      [...new Set([...Object.keys(x), ...Object.keys(y)])].sort().filter(p => x[p] !== y[p]);
    const texto = (t, p) => (t[p] === undefined ? undefined : (R.blobs[t[p]] ?? t[p]));
    const mostrarDif = (x, y, lista) =>
      lista
        .flatMap(p => {
          const A = texto(x, p);
          const B = texto(y, p);
          return [
            cor(c, 1, `diff --git a/${p} b/${p}`),
            ...(A === undefined
              ? [cor(c, 1, 'new file mode 100644')]
              : B === undefined
                ? [cor(c, 1, 'deleted file mode 100644')]
                : []),
            cor(
              c,
              1,
              `index ${[A, B].map(z => (z === undefined ? '0000000' : curto(longo('blob ' + z)))).join('..')}${A === undefined || B === undefined ? '' : ' 100644'}`,
            ),
            cor(c, 1, `--- ${A === undefined ? '/dev/null' : 'a/' + p}`),
            cor(c, 1, `+++ ${B === undefined ? '/dev/null' : 'b/' + p}`),
            ...trechos(A ?? '', B ?? '').flatMap(([h, ...l]) => [
              cor(c, 36, h),
              ...l.map(z => (z[0] === '+' ? cor(c, 32, z) : z[0] === '-' ? cor(c, 31, z) : z)),
            ]),
          ];
        })
        .join('\n');
    const placar = (x, y) => {
      const l = mudancas(x, y);
      let mais = 0;
      let menos = 0;
      for (const p of l) {
        for (const h of trechos(texto(x, p) ?? '', texto(y, p) ?? '')) {
          for (const z of h.slice(1)) {
            if (z[0] === '+') mais++;
            if (z[0] === '-') menos++;
          }
        }
      }
      return ` ${l.length} file${l.length === 1 ? '' : 's'} changed${mais ? `, ${mais} insertion${mais === 1 ? '' : 's'}(+)` : ''}${menos ? `, ${menos} deletion${menos === 1 ? '' : 's'}(-)` : ''}`;
    };
    /** O --stat: uma linha por arquivo e o total. */
    const estatistica = (x, y) => {
      const l = mudancas(x, y).map(p => {
        const z = trechos(texto(x, p) ?? '', texto(y, p) ?? '').flatMap(h => h.slice(1));
        const a = z.filter(q => q[0] === '+').length;
        const b = z.filter(q => q[0] === '-').length;
        return [p, a, b];
      });
      const w = Math.max(...l.map(z => z[0].length), 0);
      const n = Math.max(...l.map(z => z[1] + z[2]), 1);
      const k = q => q && Math.max(1, Math.round(q * Math.min(1, 40 / n)));
      return [
        ...l.map(
          ([p, a, b]) =>
            ` ${p.padEnd(w)} | ${String(a + b).padStart(String(n).length)} ${cor(c, 32, '+'.repeat(k(a)))}${cor(c, 31, '-'.repeat(k(b)))}`,
        ),
        placar(x, y),
      ].join('\n');
    };
    const novosApagados = (x, y) =>
      mudancas(x, y).flatMap(p =>
        !x[p] ? [` create mode 100644 ${p}`] : !y[p] ? [` delete mode 100644 ${p}`] : [],
      );
    const trocar = (id, motivo) => {
      const e = estado();
      const de = arvore(cabeca());
      const para = arvore(id);
      const risco = mudancas(de, para).filter(
        p => e.sep.some(x => x[1] === p) || e.mod.some(x => x[1] === p) || e.novos.includes(p),
      );
      if (risco.length) {
        throw erro(
          `error: Your local changes to the following files would be overwritten by ${motivo}:\n${risco.map(p => '\t' + p).join('\n')}\nPlease commit your changes or stash them before you switch branches.\nAborting`,
          diz('Grave as mudanças com git commit, ou guarde para depois com git stash.'),
        );
      }
      por(raiz, de, para, R);
      for (const p of mudancas(de, para)) {
        if (para[p]) {
          R.ind[p] = para[p];
        } else {
          delete R.ind[p];
        }
      }
    };
    const nomes = id => [
      ...(cabeca() === id
        ? [R.ramo ? cor(c, '1;36', 'HEAD -> ') + cor(c, '1;32', R.ramo) : cor(c, '1;36', 'HEAD')]
        : []),
      ...Object.entries(R.refs)
        .filter(([n, x]) => x === id && n !== R.ramo)
        .map(([n]) => cor(c, '1;32', n)),
      ...Object.entries(R.longe)
        .filter(([, x]) => x === id)
        .map(([n]) => cor(c, '1;31', n)),
      ...Object.entries(R.tags)
        .filter(([, x]) => x === id)
        .map(([n]) => cor(c, '1;33', `tag: ${n}`)),
    ];
    const ficha = (id, um) => {
      const x = R.commits[id];
      const n = nomes(id);
      const enfeite = n.length ? cor(c, 33, ' (') + n.join(cor(c, 33, ', ')) + cor(c, 33, ')') : '';
      return um
        ? `${cor(c, 33, curto(id))}${enfeite} ${x.m.split('\n')[0]}`
        : `${cor(c, 33, `commit ${id}`)}${enfeite}\n${x.p.length > 1 ? `Merge: ${x.p.map(curto).join(' ')}\n` : ''}Author: ${x.a} <${x.e}>\nDate:   ${quando(x.d)}\n\n${x.m
            .split('\n')
            .map(l => '    ' + l)
            .join('\n')}\n`;
    };
    const juntar = (id, nome, msg) => {
      const eu = cabeca();
      if (ancestrais(eu).has(id)) return 'Already up to date.';
      if (!eu || ancestrais(id).has(eu)) {
        const de = arvore(eu);
        trocar(id, 'merge');
        mover(id, `merge ${nome}: Fast-forward`);
        return fim(
          `Updating ${eu ? curto(eu) : '0000000'}..${curto(id)}\nFast-forward\n${placar(de, arvore(id))}`,
        );
      }
      const meus = ancestrais(eu);
      const base = [...ancestrais(id)]
        .filter(x => meus.has(x))
        .sort(
          (x, y) => R.commits[y].d - R.commits[x].d || ancestrais(y).size - ancestrais(x).size,
        )[0];
      const O = arvore(base);
      const A = arvore(eu);
      const B = arvore(id);
      const e = estado();
      if (e.sep.length || e.mod.length) {
        return erro(
          'error: Your local changes to the following files would be overwritten by merge:\n' +
            [...e.sep, ...e.mod].map(x => '\t' + x[1]).join('\n') +
            '\nAborting',
          diz('Grave ou guarde as mudanças antes de juntar: git commit ou git stash.'),
        );
      }
      const novo = { ...A };
      const conf = [];
      const linhas = [];
      for (const p of mudancas(O, B)) {
        if (A[p] === B[p]) continue;
        if (A[p] === O[p]) {
          if (B[p]) {
            novo[p] = B[p];
          } else {
            delete novo[p];
          }
          continue;
        }
        const m = mesclar(texto(O, p) ?? '', texto(A, p) ?? '', texto(B, p) ?? '', nome);
        linhas.push(`Auto-merging ${p}`);
        novo[p] = guardarTexto(m.t);
        if (m.conflito) {
          conf.push(p);
          linhas.push(`CONFLICT (content): Merge conflict in ${p}`);
        }
      }
      por(raiz, A, novo, R);
      R.ind = { ...novo };
      if (conf.length) {
        R.mescla = { id, msg: msg ?? `Merge branch '${nome}'`, conf };
        return fim({
          saida: linhas
            .map(t => ({ t }))
            .concat({ t: 'Automatic merge failed; fix conflicts and then commit the result.' }),
          cod: 1,
          dica: diz`As duas versões mexeram nas mesmas linhas. Abra ${conf[0]}, escolha o que fica entre <<<<<<< e >>>>>>>, apague as marcas e rode git add e git commit.`,
        });
      }
      mover(commitar(msg ?? `Merge branch '${nome}'`, [eu, id], novo), `merge ${nome}`);
      return fim(
        `${linhas.join('\n')}${linhas.length ? '\n' : ''}Merge made by the 'ort' strategy.\n${placar(A, novo)}`,
      );
    };
    const buscar = (nome = 'origin') => {
      const u = R.remotos[nome];
      if (!u) {
        throw fatal(
          `'${nome}' does not appear to be a git repository`,
          diz`Cadastre o endereço antes: git remote add ${nome} /srv/git/projeto.git`,
        );
      }
      const F = abrir(local(u));
      const l = [];
      Object.assign(R.commits, F.commits);
      Object.assign(R.blobs, F.blobs);
      Object.assign(R.tags, F.tags);
      for (const [n, id] of Object.entries(F.refs)) {
        const k = `${nome}/${n}`;
        if (R.longe[k] !== id) {
          l.push(
            R.longe[k]
              ? `   ${curto(R.longe[k])}..${curto(id)}  ${n.padEnd(10)} -> ${k}`
              : ` * [new branch]      ${n.padEnd(10)} -> ${k}`,
          );
        }
        R.longe[k] = id;
      }
      return l.length ? [`From ${u}`, ...l] : [];
    };

    switch (sub) {
      case 'status': {
        const e = estado();
        const up = R.segue[R.ramo];
        const n = up && R.longe[up];
        const nada = !e.sep.length && !e.mod.length && !e.novos.length && !e.conf.length;
        const pastas = [
          ...new Set(
            e.novos.map(p => {
              const q = p.split('/');
              for (let k = 1; k < q.length; k++) {
                const d = q.slice(0, k).join('/') + '/';
                if (!Object.keys(R.ind).some(x => x.startsWith(d))) return d;
              }
              return p;
            }),
          ),
        ];
        if (bandeira('-s', '--short', '--porcelain')) {
          return [
            ...e.conf.map(p => `UU ${rel(p)}`),
            ...[...new Set([...e.sep, ...e.mod].map(x => x[1]))].sort().map(p => {
              const x = e.sep.find(y => y[1] === p)?.[0] ?? ' ';
              const y = e.mod.find(z => z[1] === p)?.[0] ?? ' ';
              return `${x === ' ' ? x : cor(c, 32, x)}${y === ' ' ? y : cor(c, 31, y)} ${rel(p)}`;
            }),
            ...pastas.map(p => `${cor(c, 31, '??')} ${rel(p)}`),
          ].join('\n');
        }
        const nome = { A: 'new file:   ', M: 'modified:   ', D: 'deleted:    ' };
        const l = [
          R.ramo ? `On branch ${R.ramo}` : `${cor(c, 31, 'HEAD detached at ')}${curto(R.solto)}`,
        ];
        if (n) {
          const eu = ancestrais(cabeca());
          const la = ancestrais(n);
          const f = [...eu].filter(x => !la.has(x)).length;
          const t = [...la].filter(x => !eu.has(x)).length;
          l.push(
            !f && !t
              ? `Your branch is up to date with '${up}'.`
              : f && t
                ? `Your branch and '${up}' have diverged,\nand have ${f} and ${t} different commits each, respectively.`
                : f
                  ? `Your branch is ahead of '${up}' by ${f} commit${f > 1 ? 's' : ''}.\n  (use "git push" to publish your local commits)`
                  : `Your branch is behind '${up}' by ${t} commit${t > 1 ? 's' : ''}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)`,
            '',
          );
        }
        if (!cabeca()) l.push('', 'No commits yet', '');
        if (R.mescla) {
          l.push(
            e.conf.length
              ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)'
              : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)',
            '',
          );
        }
        if (e.sep.length) {
          l.push(
            'Changes to be committed:',
            cabeca()
              ? '  (use "git restore --staged <file>..." to unstage)'
              : '  (use "git rm --cached <file>..." to unstage)',
            ...e.sep.map(([k, p]) => cor(c, 32, `\t${nome[k]}${rel(p)}`)),
            '',
          );
        }
        if (e.conf.length) {
          l.push(
            'Unmerged paths:',
            '  (use "git add <file>..." to mark resolution)',
            ...e.conf.map(p => cor(c, 31, `\tboth modified:   ${rel(p)}`)),
            '',
          );
        }
        if (e.mod.length) {
          l.push(
            'Changes not staged for commit:',
            '  (use "git add <file>..." to update what will be committed)',
            '  (use "git restore <file>..." to discard changes in working directory)',
            ...e.mod.map(([k, p]) => cor(c, 31, `\t${nome[k]}${rel(p)}`)),
            '',
          );
        }
        if (pastas.length) {
          l.push(
            'Untracked files:',
            '  (use "git add <file>..." to include in what will be committed)',
            ...pastas.map(p => cor(c, 31, `\t${rel(p)}`)),
            '',
          );
        }
        if (nada && !R.mescla) {
          l.push(
            cabeca()
              ? 'nothing to commit, working tree clean'
              : 'nothing to commit (create/copy files and use "git add" to track)',
          );
        } else if (!e.sep.length && !R.mescla) {
          l.push(
            e.mod.length
              ? 'no changes added to commit (use "git add" and/or "git commit -a")'
              : 'nothing added to commit but untracked files present (use "git add" to track)',
          );
        }
        return semVazio(l).join('\n');
      }
      case 'add': {
        const n = bandeira('-A', '--all', '-u') ? [raiz] : livres();
        if (!n.length) {
          return erro(
            "Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?",
            diz('git add . separa tudo o que mudou nesta pasta.'),
          );
        }
        const w = trabalho();
        for (const p of alvos(n)) {
          if (w[p] === undefined) {
            delete R.ind[p];
          } else {
            R.ind[p] = guardarTexto(w[p]);
          }
          if (R.mescla) R.mescla.conf = R.mescla.conf.filter(x => x !== p);
        }
        return fim('');
      }
      case 'commit': {
        const i = r.findIndex(x => /^-[a-z]*m$/.test(x) || x === '--message');
        const w = trabalho();
        const corrige = bandeira('--amend');
        let m = i >= 0 ? r[i + 1] : r.find(x => x.startsWith('--message='))?.slice(10);
        if (r.some(x => /^-[a-z]*a[a-z]*$/.test(x)) || bandeira('--all')) {
          for (const p of Object.keys(R.ind)) {
            if (w[p] === undefined) {
              delete R.ind[p];
            } else {
              R.ind[p] = guardarTexto(w[p]);
            }
          }
        }
        const e = estado();
        if (e.conf.length) {
          return erro(
            "error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.",
            undefined,
            128,
          );
        }
        if (!e.sep.length && !R.mescla && !corrige && !bandeira('--allow-empty')) {
          return {
            ...git(['status'], c),
            cod: 1,
            saida: [{ t: textoDe(git(['status'], c)) }],
            dica:
              e.mod.length || e.novos.length
                ? diz('O commit só grava o que foi separado antes com git add.')
                : undefined,
          };
        }
        autor();
        if (corrige) m ??= R.commits[cabeca()]?.m;
        if (R.mescla) m ??= R.mescla.msg;
        if (!m?.trim()) {
          return erro(
            'Aborting commit due to empty commit message.',
            diz(
              'Escreva a mensagem na própria linha: git commit -m "o que mudou". Sem o -m, o git de verdade abre um editor.',
            ),
          );
        }
        const antes = cabeca();
        const pais = corrige ? R.commits[antes].p : [antes, R.mescla?.id].filter(Boolean);
        const id = commitar(m, pais, { ...R.ind });
        const de = arvore(pais[0]);
        mover(
          id,
          `commit${corrige ? ' (amend)' : pais.length ? '' : ' (initial)'}: ${m.split('\n')[0]}`,
        );
        R.mescla = null;
        s.visto.commit = true;
        return fim(
          [
            `[${R.ramo ?? 'detached HEAD'}${pais.length ? '' : ' (root-commit)'} ${curto(id)}] ${m.split('\n')[0]}`,
            ...(pais.length > 1 ? [] : [placar(de, R.ind), ...novosApagados(de, R.ind)]),
          ].join('\n'),
        );
      }
      case 'log': {
        const um = bandeira('--oneline');
        const q = +(
          valor('-n', '--max-count') ??
          r.find(x => /^-\d+$/.test(x))?.slice(1) ??
          r.find(x => /^-n\d+$/.test(x))?.slice(2) ??
          200
        );
        const l = livres('-n', '--max-count');
        const arq = l.find(x => !achar(x));
        const ini = l.find(x => achar(x));
        if (!cabeca() && !ini) {
          return fatal(`your current branch '${R.ramo}' does not have any commits yet`);
        }
        const de = bandeira('--all')
          ? [...Object.values(R.refs), ...Object.values(R.longe)]
          : [ini ? exigir(ini) : cabeca()];
        const ids = [...new Set(de.flatMap(x => [...ancestrais(x)]))].sort(
          (x, y) =>
            R.commits[y].d - R.commits[x].d || +ancestrais(x).has(y) * -1 || +ancestrais(y).has(x),
        );
        const p = arq && S.caminho(s, arq).slice(raiz.length + 1);
        if (arq && !S.existe(s, S.caminho(s, arq)) && !Object.values(R.commits).some(x => x.t[p])) {
          return fatal(
            `ambiguous argument '${arq}': unknown revision or path not in the working tree.`,
          );
        }
        s.visto.log = true;
        const certos = ids
          .filter(id => !p || arvore(R.commits[id].p[0])[p] !== arvore(id)[p])
          .slice(0, q);
        return bandeira('--graph')
          ? grafo(
              certos,
              id => ficha(id, um),
              id => R.commits[id].p,
              um,
            )
          : certos
              .map(
                id =>
                  ficha(id, um) +
                  (bandeira('-p')
                    ? '\n' +
                      mostrarDif(
                        arvore(R.commits[id].p[0]),
                        arvore(id),
                        mudancas(arvore(R.commits[id].p[0]), arvore(id)),
                      ) +
                      '\n'
                    : bandeira('--stat')
                      ? '\n' + estatistica(arvore(R.commits[id].p[0]), arvore(id)) + '\n'
                      : ''),
              )
              .join('\n')
              .replace(/\n$/, '');
      }
      case 'show': {
        const l = livres();
        const m = (l[0] ?? 'HEAD').match(/^([^:]+):(.+)$/);
        if (m) {
          const t = texto(arvore(exigir(m[1])), m[2]);
          return t === undefined
            ? fatal(`path '${m[2]}' does not exist in '${m[1]}'`)
            : t.replace(/\n$/, '');
        }
        const id = exigir(l[0] ?? 'HEAD');
        const de = arvore(R.commits[id].p[0]);
        return (
          ficha(id) +
          '\n' +
          (R.commits[id].p.length > 1
            ? ''
            : bandeira('--stat')
              ? estatistica(de, arvore(id))
              : mostrarDif(de, arvore(id), mudancas(de, arvore(id))))
        );
      }
      case 'diff': {
        const l = livres();
        const w = trabalho();
        const sep = bandeira('--staged', '--cached');
        const refs = l.flatMap(x =>
          x.includes('..') ? x.split('..') : achar(x) && !S.existe(s, S.caminho(s, x)) ? [x] : [],
        );
        const arqs = l.filter(x => !x.includes('..') && !refs.includes(x));
        const so = arqs.length ? alvos(arqs) : null;
        const vivo = Object.fromEntries(
          Object.keys(refs.length ? { ...arvore(exigir(refs[0])), ...R.ind } : R.ind)
            .filter(p => w[p] !== undefined)
            .map(p => [p, w[p]]),
        );
        const A = refs.length ? arvore(exigir(refs[0])) : sep ? arvore(cabeca()) : R.ind;
        const B = refs[1] !== undefined ? arvore(exigir(refs[1])) : sep ? R.ind : vivo;
        const L = [...new Set([...Object.keys(A), ...Object.keys(B)])]
          .sort()
          .filter(p => (!so || so.includes(p)) && texto(A, p) !== texto(B, p));
        s.visto.gitdiff = true;
        return bandeira('--stat')
          ? estatistica(A, B)
          : bandeira('--name-only')
            ? L.join('\n')
            : mostrarDif(A, B, L);
      }
      case 'branch': {
        const l = livres();
        const apaga = bandeira('-d', '-D', '--delete');
        if (apaga) {
          for (const n of l) {
            if (!R.refs[n]) return erro(`error: branch '${n}' not found`);
            if (n === R.ramo) {
              return erro(
                `error: cannot delete branch '${n}' used by worktree at '${raiz}'`,
                diz('Mude para outro ramo antes: git switch nome'),
              );
            }
            if (!bandeira('-D') && !ancestrais(cabeca()).has(R.refs[n])) {
              return erro(
                `error: the branch '${n}' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D ${n}'`,
              );
            }
            const id = R.refs[n];
            delete R.refs[n];
            delete R.segue[n];
            return fim(`Deleted branch ${n} (was ${curto(id)}).`);
          }
        }
        if (bandeira('-m', '-M')) {
          const novo = l.at(-1);
          const de = l[1] ? l[0] : R.ramo;
          if (R.refs[de]) {
            R.refs[novo] = R.refs[de];
            delete R.refs[de];
          }
          if (R.segue[de]) {
            R.segue[novo] = R.segue[de];
            delete R.segue[de];
          }
          if (R.ramo === de) R.ramo = novo;
          return fim('');
        }
        if (l[0]) {
          if (R.refs[l[0]]) return fatal(`a branch named '${l[0]}' already exists`);
          if (!cabeca()) {
            return fatal(
              `not a valid object name: '${R.ramo}'`,
              diz('Faça o primeiro commit antes de criar ramos.'),
            );
          }
          R.refs[l[0]] = exigir(l[1] ?? 'HEAD');
          return fim('');
        }
        if (bandeira('--show-current')) return R.ramo ?? '';
        return [
          ...(R.ramo ? [] : [`* ${cor(c, 32, `(HEAD detached at ${curto(R.solto)})`)}`]),
          ...(bandeira('-r')
            ? []
            : Object.keys(R.refs)
                .sort()
                .map(
                  n =>
                    (n === R.ramo ? `* ${cor(c, 32, n)}` : `  ${n}`) +
                    (bandeira('-v', '-vv')
                      ? ` ${curto(R.refs[n])} ${R.commits[R.refs[n]].m.split('\n')[0]}`
                      : ''),
                )),
          ...(bandeira('-a', '-r')
            ? Object.keys(R.longe).map(n => `  ${cor(c, 31, `remotes/${n}`)}`)
            : []),
        ].join('\n');
      }
      case 'switch':
      case 'checkout': {
        const cria = bandeira('-b', '-c', '-B', '-C');
        const l = livres();
        let n = l[0];
        if (
          r.includes('--') ||
          (sub === 'checkout' && n && !cria && !achar(n) && !R.longe[`origin/${n}`])
        ) {
          return r.includes('--') ||
            S.existe(s, S.caminho(s, n)) ||
            R.ind[S.caminho(s, n).slice(raiz.length + 1)]
            ? git(['restore', ...l], c)
            : erro(
                `error: pathspec '${n}' did not match any file(s) known to git`,
                diz('Veja os ramos com git branch. Para criar um novo: git switch -c nome'),
              );
        }
        if (n === '-') n = R.antes;
        if (!n) return fatal('missing branch or commit argument', diz('Exemplo: git switch main'));
        if (cria) {
          if (R.refs[n]) return fatal(`a branch named '${n}' already exists`);
          const id = l[1] ? exigir(l[1]) : cabeca();
          if (l[1]) trocar(id, 'checkout');
          if (id) R.refs[n] = id;
          R.antes = R.ramo;
          R.ramo = n;
          R.diario.push([id, `checkout: moving to ${n}`]);
          return fim({ saida: [{ t: `Switched to a new branch '${n}'` }] });
        }
        if (!R.refs[n] && R.longe[`origin/${n}`]) {
          R.refs[n] = R.longe[`origin/${n}`];
          R.segue[n] = `origin/${n}`;
        }
        const id = R.refs[n] ?? achar(n);
        if (!id) {
          return fatal(
            `invalid reference: ${n}`,
            diz('Veja os ramos com git branch. Para criar um novo: git switch -c nome'),
          );
        }
        if (n === R.ramo) return `Already on '${n}'`;
        if (sub === 'switch' && !R.refs[n] && !bandeira('--detach', '-d')) {
          return fatal(
            `a branch is expected, got commit '${n}'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.`,
          );
        }
        trocar(id, 'checkout');
        R.antes = R.ramo;
        R.ramo = R.refs[n] ? n : null;
        R.solto = R.ramo ? null : id;
        R.diario.push([id, `checkout: moving to ${n}`]);
        return fim(
          R.ramo
            ? `Switched to branch '${n}'`
            : {
                saida: [
                  {
                    t: `Note: switching to '${n}'.\n\nYou are in 'detached HEAD' state.\n\nHEAD is now at ${curto(id)} ${R.commits[id].m.split('\n')[0]}`,
                  },
                ],
                dica: diz`Você está olhando um commit antigo, fora de qualquer ramo. Para voltar: git switch ${R.antes ?? 'main'}`,
              },
        );
      }
      case 'restore': {
        const de = valor('--source', '-s') ?? r.find(x => x.startsWith('--source='))?.slice(9);
        const l = livres('--source', '-s');
        if (!l.length) return fatal('you must specify path(s) to restore');
        const base = de ? arvore(exigir(de)) : null;
        if (bandeira('--staged', '-S')) {
          const h = arvore(cabeca());
          for (const p of alvos(l)) {
            if (h[p]) {
              R.ind[p] = h[p];
            } else {
              delete R.ind[p];
            }
          }
          return fim('');
        }
        const lista = base
          ? l.flatMap(n => {
              const d = S.caminho(s, n).slice(raiz.length + 1);
              return Object.keys(base).filter(x => !d || x === d || x.startsWith(d + '/'));
            })
          : alvos(l).filter(p => R.ind[p]);
        if (!lista.length) {
          return erro(`error: pathspec '${l[0]}' did not match any file(s) known to git`);
        }
        for (const p of lista) {
          S.criarPasta(s, S.pai(`${raiz}/${p}`));
          gravarOu(`${raiz}/${p}`, texto(base ?? R.ind, p));
        }
        return fim('');
      }
      case 'reset': {
        const l = livres();
        const duro = bandeira('--hard');
        const id = achar(l[0] ?? 'HEAD');
        if (l.length && !id) {
          const h = arvore(cabeca());
          for (const p of alvos(l)) {
            if (h[p]) {
              R.ind[p] = h[p];
            } else {
              delete R.ind[p];
            }
          }
          return fim('');
        }
        if (!id) return fatal("Failed to resolve 'HEAD' as a valid ref.");
        if (duro) {
          por(raiz, R.ind, arvore(id), R, true);
          R.mescla = null;
        }
        if (!bandeira('--soft')) R.ind = { ...arvore(id) };
        if (id !== cabeca()) mover(id, `reset: moving to ${l[0] ?? 'HEAD'}`);
        const e = estado();
        return fim(
          duro
            ? `HEAD is now at ${curto(id)} ${R.commits[id].m.split('\n')[0]}`
            : !bandeira('--soft') && e.mod.length
              ? `Unstaged changes after reset:\n${e.mod.map(([k, p]) => `${k}\t${p}`).join('\n')}`
              : '',
        );
      }
      case 'revert': {
        if (bandeira('--abort')) {
          return R.mescla
            ? git(['merge', '--abort'], c)
            : erro(
                'error: no cherry-pick or revert in progress\nfatal: revert failed',
                undefined,
                128,
              );
        }
        const id = exigir(livres()[0] ?? 'HEAD');
        const x = R.commits[id];
        const A = arvore(cabeca());
        const O = arvore(id);
        const B = arvore(x.p[0]);
        const novo = { ...A };
        const conf = [];
        const e = estado();
        if (x.p.length > 1) {
          return erro(
            `error: commit ${id} is a merge but no -m option was given.\nfatal: revert failed`,
            diz(
              'Um merge junta dois lados, e o git não sabe qual deles desfazer. Desfaça o commit que trouxe o problema.',
            ),
            128,
          );
        }
        if (e.sep.length || e.mod.length || e.conf.length) {
          return erro(
            'error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.\nfatal: revert failed',
            undefined,
            128,
          );
        }
        autor();
        for (const p of mudancas(O, B)) {
          if (A[p] === O[p]) {
            if (B[p]) {
              novo[p] = B[p];
            } else {
              delete novo[p];
            }
          } else {
            const m = mesclar(
              texto(O, p) ?? '',
              texto(A, p) ?? '',
              texto(B, p) ?? '',
              `parent of ${curto(id)}`,
            );
            novo[p] = guardarTexto(m.t);
            if (m.conflito) conf.push(p);
          }
        }
        por(raiz, A, novo, R);
        R.ind = { ...novo };
        const m = `Revert "${x.m.split('\n')[0]}"\n\nThis reverts commit ${id}.`;
        if (conf.length) {
          R.mescla = { id: null, msg: m, conf };
          return fim(
            erro(
              `error: could not revert ${curto(id)}... ${x.m.split('\n')[0]}\nhint: after resolving the conflicts, mark the corrected paths with 'git add'`,
            ),
          );
        }
        const n = commitar(m, [cabeca()], novo);
        mover(n, `revert: ${m.split('\n')[0]}`);
        return fim(
          `[${R.ramo ?? 'detached HEAD'} ${curto(n)}] ${m.split('\n')[0]}\n${placar(A, novo)}`,
        );
      }
      case 'merge': {
        if (bandeira('--abort')) {
          if (!R.mescla) return fatal('There is no merge to abort (MERGE_HEAD missing).');
          por(raiz, R.ind, arvore(cabeca()), R, true);
          R.ind = { ...arvore(cabeca()) };
          R.mescla = null;
          return fim('');
        }
        const n = livres('-m')[0];
        if (!n) {
          return fatal(
            'No remote for the current branch.',
            diz('Diga qual ramo juntar: git merge nome'),
          );
        }
        const id = achar(n);
        if (!id) {
          return erro(
            `merge: ${n} - not something we can merge`,
            diz('Veja os ramos com git branch.'),
          );
        }
        return juntar(id, n, valor('-m'));
      }
      case 'stash': {
        const q = r[0] ?? 'push';
        if (q === 'list') {
          return R.guardado.map((g, i) => `stash@{${i}}: WIP on ${g.ramo}: ${g.msg}`).join('\n');
        }
        if (q === 'pop' || q === 'apply') {
          const g = R.guardado[0];
          if (!g) return erro('No stash entries found.');
          const e = estado();
          if (e.mod.some(x => g.t[x[1]] !== undefined)) {
            return erro(
              'error: Your local changes to the following files would be overwritten by merge:\n' +
                e.mod.map(x => '\t' + x[1]).join('\n'),
            );
          }
          for (const [p, h] of Object.entries(g.t)) {
            if (h === null) {
              S.apagar(s, `${raiz}/${p}`);
            } else {
              S.criarPasta(s, S.pai(`${raiz}/${p}`));
              gravarOu(`${raiz}/${p}`, R.blobs[h]);
              if (!arvore(cabeca())[p]) R.ind[p] = h;
            }
          }
          if (q === 'pop') R.guardado.shift();
          fim();
          return textoDe(git(['status'], c)) + (q === 'pop' ? '\nDropped refs/stash@{0}' : '');
        }
        if (q === 'drop') {
          R.guardado.shift();
          return fim('Dropped refs/stash@{0}');
        }
        if (!['push', 'save', '-u', '-m'].includes(q)) {
          return fatal(
            `subcommand wasn't specified; 'push' can't be assumed due to unexpected token '${q}'`,
          );
        }
        const e = estado();
        const h = arvore(cabeca());
        const l = [...new Set([...e.sep, ...e.mod].map(x => x[1]))];
        if (!l.length) return 'No local changes to save';
        if (!cabeca()) return fatal('You do not have the initial commit yet');
        R.guardado.unshift({
          ramo: R.ramo ?? '(no branch)',
          msg: `${curto(cabeca())} ${R.commits[cabeca()].m.split('\n')[0]}`,
          t: Object.fromEntries(
            l.map(p => [p, e.w[p] === undefined ? null : guardarTexto(e.w[p])]),
          ),
        });
        const atual = Object.fromEntries(l.map(p => [p, R.ind[p] ?? 'x']));
        por(raiz, atual, Object.fromEntries(l.filter(p => h[p]).map(p => [p, h[p]])), R, true);
        R.ind = { ...h };
        return fim(
          `Saved working directory and index state WIP on ${R.guardado[0].ramo}: ${R.guardado[0].msg}`,
        );
      }
      case 'tag': {
        const l = livres('-m');
        if (!l.length) return Object.keys(R.tags).sort().join('\n');
        if (bandeira('-d')) {
          delete R.tags[l[0]];
          return fim(`Deleted tag '${l[0]}'`);
        }
        if (R.tags[l[0]]) return fatal(`tag '${l[0]}' already exists`);
        R.tags[l[0]] = exigir(l[1] ?? 'HEAD');
        return fim('');
      }
      case 'rm': {
        const l = alvos(livres()).filter(p => R.ind[p]);
        for (const p of l) {
          delete R.ind[p];
          if (!bandeira('--cached')) S.apagar(s, `${raiz}/${p}`);
        }
        return fim(l.map(p => `rm '${p}'`).join('\n'));
      }
      case 'mv': {
        const [x, y] = livres();
        const p = S.caminho(s, x ?? '');
        const t = S.caminho(s, y ?? '');
        const q = S.pasta(s, t) ? `${t}/${p.split('/').at(-1)}` : t;
        const k = p.slice(raiz.length + 1);
        if (!R.ind[k]) return fatal(`bad source, source=${x}, destination=${y}`);
        gravarOu(q, s.arquivos[p]);
        S.apagar(s, p);
        R.ind[q.slice(raiz.length + 1)] = R.ind[k];
        delete R.ind[k];
        return fim('');
      }
      case 'remote': {
        const [q, n, u] = livres();
        if (q === 'add') {
          if (!u) {
            return erro(
              'usage: git remote add <name> <url>',
              diz('Exemplo: git remote add origin /srv/git/site.git'),
            );
          }
          if (R.remotos[n]) {
            return erro(
              `error: remote ${n} already exists.`,
              diz`Para trocar o endereço: git remote set-url ${n} novo`,
              3,
            );
          }
          R.remotos[n] = u;
          return fim('');
        }
        if (q === 'remove' || q === 'rm') {
          delete R.remotos[n];
          return fim('');
        }
        if (q === 'set-url') {
          R.remotos[n] = u;
          return fim('');
        }
        return Object.entries(R.remotos)
          .flatMap(([k, v]) => (bandeira('-v') ? [`${k}\t${v} (fetch)`, `${k}\t${v} (push)`] : [k]))
          .join('\n');
      }
      case 'fetch':
        return fim(buscar(livres()[0]).join('\n'));
      case 'pull': {
        const l = livres();
        const aviso = buscar(l[0]);
        const n = l[1] ? `${l[0]}/${l[1]}` : R.segue[R.ramo];
        if (!n) {
          fim();
          return erro(
            `There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n    git pull <remote> <branch>`,
          );
        }
        if (!R.longe[n]) return fim('Already up to date.');
        const x = juntar(R.longe[n], n);
        fim();
        return aviso.length
          ? {
              ...(typeof x === 'string' ? {} : x),
              saida: [
                ...aviso.map(t => ({ t })),
                ...(typeof x === 'string' ? [{ t: x }] : (x.saida ?? [])),
              ],
            }
          : x;
      }
      case 'push': {
        const l = livres();
        const nome = l[0] ?? R.segue[R.ramo]?.split('/')[0] ?? 'origin';
        const ramo = l[1] ?? R.ramo;
        if (!R.remotos[nome]) {
          return fatal(
            l[0]
              ? `'${nome}' does not appear to be a git repository\nfatal: Could not read from remote repository.`
              : 'No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>',
            diz(
              'Crie um repositório central, por exemplo sudo git init --bare /srv/git/site.git, e cadastre com git remote add origin.',
            ),
          );
        }
        const id = R.refs[ramo];
        if (!id) {
          return erro(
            `error: src refspec ${ramo} does not match any\nerror: failed to push some refs to '${R.remotos[nome]}'`,
            diz('Esse ramo ainda não tem commits.'),
          );
        }
        if (!l.length && !R.segue[ramo]) {
          return fatal(
            `The current branch ${ramo} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream ${nome} ${ramo}\n`,
          );
        }
        const alvo = local(R.remotos[nome]);
        const F = abrir(alvo);
        const la = F.refs[ramo];
        if (!F.nu && F.ramo === ramo) {
          return erro(
            `remote: error: refusing to update checked out branch: refs/heads/${ramo}\n ! [remote rejected] ${ramo} -> ${ramo} (branch is currently checked out)`,
            diz('O destino precisa ser um repositório criado com git init --bare.'),
          );
        }
        if (la === id) {
          if (bandeira('-u', '--set-upstream')) R.segue[ramo] = `${nome}/${ramo}`;
          return fim('Everything up-to-date');
        }
        if (la && !ancestrais(id).has(la) && !bandeira('-f', '--force')) {
          return erro(
            `To ${R.remotos[nome]}\n ! [rejected]        ${ramo} -> ${ramo} (fetch first)\nerror: failed to push some refs to '${R.remotos[nome]}'\nhint: Updates were rejected because the remote contains work that you do not have locally.`,
            diz('Alguém enviou commits antes de você. Traga com git pull e envie de novo.'),
          );
        }
        for (const x of ancestrais(id)) {
          F.commits[x] = R.commits[x];
          for (const h of Object.values(R.commits[x].t)) F.blobs[h] = R.blobs[h];
        }
        F.refs[ramo] = id;
        if (!F.refs[F.ramo]) F.ramo = ramo;
        if (bandeira('--tags')) Object.assign(F.tags, R.tags);
        salvar(alvo, F);
        R.longe[`${nome}/${ramo}`] = id;
        if (bandeira('-u', '--set-upstream')) R.segue[ramo] = `${nome}/${ramo}`;
        s.visto.push = true;
        return fim({
          saida: [
            {
              t: `Enumerating objects: ${Object.keys(R.commits[id].t).length + 2}, done.\nWriting objects: 100%, done.`,
              ms: 400,
            },
            {
              t: `To ${R.remotos[nome]}\n ${la ? `  ${curto(la)}..${curto(id)}  ${ramo} -> ${ramo}` : `* [new branch]      ${ramo} -> ${ramo}`}${bandeira('-u', '--set-upstream') ? `\nbranch '${ramo}' set up to track '${nome}/${ramo}'.` : ''}`,
            },
          ],
        });
      }
      case 'reflog':
        return R.diario
          .toReversed()
          .map(([id, m], i) => `${cor(c, 33, curto(id))} HEAD@{${i}}: ${m}`)
          .join('\n');
      case 'blame': {
        const p = alvos(livres())[0];
        const l = partir(texto(arvore(cabeca()), p) ?? '');
        const dono = l.map(() => cabeca());
        for (let id = cabeca(); R.commits[id]?.p[0];) {
          const pr = R.commits[id].p[0];
          const m = casar(partir(texto(arvore(pr), p) ?? ''), l);
          const tem = new Set(m.map(x => x[1]));
          l.forEach((_, i) => {
            if (dono[i] === id && tem.has(i)) dono[i] = pr;
          });
          id = pr;
        }
        return tabela(
          l
            .map(
              (x, i) =>
                `${dono[i].slice(0, 8)} (${R.commits[dono[i]].a} ${new Date(R.commits[dono[i]].d).toISOString().slice(0, 10)} ${i + 1}) ${x}`,
            )
            .join('\n'),
        );
      }
      case 'rev-parse':
        return bandeira('--show-toplevel')
          ? raiz
          : bandeira('--abbrev-ref')
            ? (R.ramo ?? 'HEAD')
            : bandeira('--short')
              ? curto(exigir(livres()[0] ?? 'HEAD'))
              : exigir(livres()[0] ?? 'HEAD');
      case 'ls-files':
        return Object.keys(R.ind).sort().join('\n');
      default:
        return erro(
          `git: '${sub}' is not a git command. See 'git --help'.`,
          ['rebase', 'cherry-pick', 'bisect', 'submodule', 'worktree'].includes(sub)
            ? diz`O git ${sub} existe no git de verdade, mas ainda não está no simulador.`
            : diz('O git help mostra os que funcionam aqui.'),
        );
    }
  } catch (e) {
    if (e?.cod) return e;
    throw e;
  }

  function achaRaiz() {
    for (let p = s.cwd; ; p = S.pai(p)) {
      if (pasta(s, p)) return p;
      if (p === '/') return null;
    }
  }
  /** Endereço de outro repositório nesta máquina. A internet fica de fora. */
  function local(u) {
    const p = u.match(
      /^(?:file:\/\/|(?:ssh:\/\/)?(?:[\w-]+@)?(?:localhost|127\.0\.0\.1):?)?(\/.*|[^:]*)$/,
    )?.[1];
    const host = u.match(/^(?:https?:\/\/|git@|ssh:\/\/(?:\w+@)?)([^/:]+)/)?.[1];
    if (host && !/^(localhost|127)/.test(host)) {
      throw fatal(
        `unable to access '${u}': Could not resolve host: ${host}`,
        diz(
          'O simulador não acessa a internet. Dá para treinar com um repositório nesta máquina: sudo git init --bare /srv/git/projeto.git',
        ),
      );
    }
    const q = p && S.caminho(s, p);
    if (!q || !pasta(s, q)) throw fatal(`repository '${u}' does not exist`);
    return q;
  }
  /** Troca os arquivos da pasta de trabalho de uma árvore para outra. */
  function por(raiz, de, para, R, tudo) {
    for (const p of Object.keys(de)) {
      if (!para[p]) {
        if (!S.podeMexer(s, `${raiz}/${p}`, c.root)) {
          throw fatal(`cannot unlink '${p}': Permission denied`);
        }
        S.apagar(s, `${raiz}/${p}`);
        for (
          let d = S.pai(`${raiz}/${p}`);
          d.length > raiz.length && !S.filhos(s, d).length;
          d = S.pai(d)
        ) {
          S.apagar(s, d);
        }
      }
    }
    for (const [p, h] of Object.entries(para)) {
      if (tudo || de[p] !== h) {
        S.criarPasta(s, S.pai(`${raiz}/${p}`));
        gravarOu(`${raiz}/${p}`, R.blobs[h]);
      }
    }
  }
}

const semVazio = l => {
  while (l.at(-1) === '') l.pop();
  return l;
};

const textoDe = r => (typeof r === 'string' ? r : (r.saida ?? []).map(x => x.t).join('\n'));

/** Desenho de --graph: uma coluna por linha de história aberta. */
function grafo(ids, ficha, pais, um) {
  const cols = [];
  const fora = [];
  for (const id of ids) {
    let k = cols.indexOf(id);
    if (k < 0) {
      k = cols.length;
      cols.push(id);
    }
    const barra = m => cols.map((_, i) => (i === k ? m : '|')).join(' ');
    const [l1, ...resto] = ficha(id).split('\n');
    fora.push(`${barra('*')} ${l1}`);
    const ps = pais(id).filter(p => ids.includes(p));
    const novos = ps.slice(1).filter(p => !cols.includes(p));
    if (novos.length) {
      cols.splice(k + 1, 0, ...novos);
      fora.push(
        cols
          .map((_, i) => (i > k && i <= k + novos.length ? '\\' : '|'))
          .join(' ')
          .replace('| \\', '|\\'),
      );
    }
    cols[k] = ps[0];
    if (!um) for (const l of resto) fora.push(`${cols.map(() => '|').join(' ')} ${l}`);
    for (let i = cols.length - 1; i >= 0; i--) {
      const dup = cols.indexOf(cols[i]) < i;
      if (cols[i] === undefined || dup) {
        if (dup && cols[i] !== undefined) {
          fora.push(
            cols
              .map((_, j) => (j === i ? '/' : j < i ? '|' : ' '))
              .join(' ')
              .replace('| /', '|/')
              .trimEnd(),
          );
        }
        cols.splice(i, 1);
      }
    }
  }
  return tabela(fora.join('\n'));
}
