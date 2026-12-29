// A lista de módulos e o import.
import * as S from '../../linux/sistema.js';
import {
  caminhoPy,
  escrever,
  falhaDisco,
  gravarArquivo,
  lerTudo,
  soltarSaida,
} from '../arquivos.js';
import { sair } from '../embutidos.js';
import { escoar, lista, rodarBloco, verdade } from '../execucao.js';
import { contar } from '../metodos.js';
import { compilar } from '../sintaxe.js';
import { repr, str } from '../texto.js';
import {
  Arquivo,
  Dic,
  ERROS,
  Escopo,
  Estouro,
  Gerador,
  I,
  Modulo,
  N,
  TIPOS,
  Tupla,
  execucao,
  lancar,
  nat,
} from '../valores.js';
import { anotado, entre, mod, objeto, sorteio } from './apoio.js';
import { BOTO } from './boto3.js';
import { deJson, jsonDumps } from './json.js';
import { NUMPY } from './numpy.js';
import { PRELUDIO } from './preludio.js';
import { RE } from './re.js';
import { abrirUrl, comando, executarSub } from './sistema.js';

const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const MESES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const dois = n => String(n).padStart(2, '0');

const tempo = (f, t) => {
  const d = new Date(t * 1000);
  return f
    .replaceAll('%F', '%Y-%m-%d')
    .replaceAll('%T', '%H:%M:%S')
    .replace(
      /%([a-zA-Z%])/g,
      (x, k) =>
        ({
          Y: d.getFullYear(),
          y: dois(d.getFullYear() % 100),
          m: dois(d.getMonth() + 1),
          d: dois(d.getDate()),
          H: dois(d.getHours()),
          I: dois(d.getHours() % 12 || 12),
          M: dois(d.getMinutes()),
          S: dois(d.getSeconds()),
          p: d.getHours() < 12 ? 'AM' : 'PM',
          A: DIAS[d.getDay()],
          a: DIAS[d.getDay()].slice(0, 3),
          B: MESES[d.getMonth()],
          b: MESES[d.getMonth()].slice(0, 3),
          w: d.getDay(),
          '%': '%',
        })[k] ?? x,
    );
};

const cronometro = () =>
  anotado(() => (performance.now() + execucao.adianta) / 1000) + execucao.dormiu;

export const MODULOS = {
  math: () =>
    mod('math', {
      pi: Math.PI,
      e: Math.E,
      tau: Math.PI * 2,
      inf: Infinity,
      nan: NaN,
      ...Object.fromEntries(
        ['sin', 'cos', 'tan', 'atan', 'asin', 'acos', 'exp', 'log2', 'log10'].map(n => [
          n,
          ([x]) => Math[n](N(x)),
        ]),
      ),
      atan2: ([a, b]) => Math.atan2(N(a), N(b)),
      hypot: a => Math.hypot(...a.map(N)),
      sqrt: ([x]) => (x < 0 ? lancar('ValueError', 'math domain error') : Math.sqrt(N(x))),
      log: ([x, b]) =>
        x <= 0
          ? lancar('ValueError', 'math domain error')
          : b === undefined
            ? Math.log(N(x))
            : Math.log(N(x)) / Math.log(N(b)),
      pow: ([a, b]) => N(a) ** N(b),
      floor: ([x]) => I(Math.floor(N(x))),
      ceil: ([x]) => I(Math.ceil(N(x))),
      trunc: ([x]) => I(N(x)),
      fabs: ([x]) => Math.abs(N(x)),
      degrees: ([x]) => (N(x) * 180) / Math.PI,
      radians: ([x]) => (N(x) * Math.PI) / 180,
      factorial: ([n]) => {
        let r = 1n;
        if (n > 3000n) lancar('OverflowError', 'too large for the simulator');
        for (let k = 2n; k <= n; k++) r *= k;
        return r;
      },
      gcd: ([a, b]) => {
        while (b) [a, b] = [b, a % b];
        return a < 0n ? -a : a;
      },
      isnan: ([x]) => Number.isNaN(x),
      isclose: ([a, b]) => Math.abs(N(a) - N(b)) <= 1e-9 * Math.max(Math.abs(N(a)), Math.abs(N(b))),
    }),
  random: () =>
    mod('random', {
      random: () => sorteio(),
      seed: ([n]) => {
        execucao.semente = typeof n === 'bigint' ? N(n) : 1;
      },
      randint: ([a, b]) => entre(a, b),
      randrange: ([a, b]) => (b === undefined ? entre(0n, a - 1n) : entre(a, b - 1n)),
      uniform: ([a, b]) => N(a) + sorteio() * (N(b) - N(a)),
      choice: ([xs]) => {
        const l = lista(xs);
        return l.length
          ? l[Math.floor(sorteio() * l.length)]
          : lancar('IndexError', 'Cannot choose from an empty sequence');
      },
      choices: ([xs], kw) => {
        const l = lista(xs);
        return Array.from({ length: N(kw.k ?? 1n) }, () => l[Math.floor(sorteio() * l.length)]);
      },
      shuffle: ([l]) => {
        for (let i = l.length - 1; i > 0; i--) {
          const j = Math.floor(sorteio() * (i + 1));
          [l[i], l[j]] = [l[j], l[i]];
        }
      },
      sample: ([xs, n], kw) => {
        const l = [...lista(xs)];
        return Array.from(
          { length: N(n ?? kw.k) },
          () => l.splice(Math.floor(sorteio() * l.length), 1)[0],
        );
      },
    }),
  sys: () =>
    mod('sys', {
      argv: execucao.argv,
      exit: ([n]) => sair(n),
      version: `${execucao.versao} (main) [GCC]`,
      version_info: new Tupla(execucao.versao.split('.').map(x => BigInt(x))),
      platform: 'linux',
      executable: '/usr/bin/python3',
      path: [''],
      maxsize: 9223372036854775807n,
      getsizeof: () => 64n,
      stdout: Object.assign(new Arquivo('<stdout>', 'w', ''), { fd: 'saida' }),
      stderr: Object.assign(new Arquivo('<stderr>', 'w', ''), { fd: 'erros' }),
      stdin: new Arquivo('<stdin>', 'r', execucao.c.stdin ?? ''),
    }),
  time: () =>
    mod('time', {
      time: () => anotado(() => Date.now() / 1000) + execucao.dormiu,
      perf_counter: cronometro,
      monotonic: cronometro,
      sleep: ([n]) => {
        soltarSaida();
        execucao.dormiu += N(n);
        if (execucao.limite && execucao.dormiu >= execucao.limite) throw new Estouro();
        execucao.c.saida({ t: '', nl: false, ms: Math.min(5000, N(n) * 1000) });
      },
      strftime: ([f]) =>
        tempo(
          f,
          anotado(() => Date.now() / 1000),
        ),
      ctime: () =>
        tempo(
          '%a %b %d %H:%M:%S %Y',
          anotado(() => Date.now() / 1000),
        ),
      _formata: ([f, t]) => tempo(f, N(t)),
      _monta: a => new Date(...a.map((x, i) => N(x) - (i === 1 ? 1 : 0))).getTime() / 1000,
      _partes: ([t]) => {
        const d = new Date(N(t) * 1000);
        return new Tupla(
          [
            d.getFullYear(),
            d.getMonth() + 1,
            d.getDate(),
            d.getHours(),
            d.getMinutes(),
            d.getSeconds(),
          ].map(I),
        );
      },
    }),
  json: () =>
    mod('json', {
      dumps: jsonDumps,
      loads: ([t], kw) => deJson(t, kw),
      load: ([f], kw) => deJson(lerTudo(f), kw),
      dump: ([v, f], kw) => {
        gravarArquivo(f, jsonDumps([v], kw));
      },
      JSONDecodeError: ERROS.JSONDecodeError,
    }),
  re: () =>
    mod('re', {
      ...RE,
      IGNORECASE: 'i',
      compile: ([p]) =>
        objeto(
          're.Pattern',
          Object.fromEntries(Object.entries(RE).map(([k, f]) => [k, (a, kw) => f([p, ...a], kw)])),
        ),
    }),
  os: () => {
    const { c } = execucao;
    const { s } = c;
    const existeP = n => S.existe(execucao.c.s, caminhoPy(n));
    const env = new Dic(
      Object.entries({
        HOME: c.root ? '/root' : S.casa(s),
        USER: c.root ? 'root' : s.usuario,
        SHELL: '/bin/bash',
        PATH: '/usr/local/bin:/usr/bin:/bin',
        PWD: s.cwd,
        ...s.vars,
      }),
    );
    const lerPasta = n => {
      const p = caminhoPy(n ?? '.');
      if (!S.existe(execucao.c.s, p)) falhaDisco('No such file or directory', str(n));
      return S.filhos(execucao.c.s, p);
    };
    const cria = (n, fundo, ok) => {
      const p = caminhoPy(n);
      const t = execucao.c.s;
      if (S.existe(t, p)) {
        return ok ? null : lancar('FileExistsError', `[Errno 17] File exists: ${repr(str(n))}`);
      }
      let q = S.pai(p);
      while (!S.existe(t, q)) {
        if (!fundo) falhaDisco('No such file or directory', str(n));
        q = S.pai(q);
      }
      if (!S.podeMexer(t, q, execucao.c.root)) falhaDisco('Permission denied', str(n));
      S.criarPasta(t, p);
    };
    const path = mod('os.path', {
      join: a =>
        a
          .map(str)
          .reduce((x, y) => (y[0] === '/' ? y : !x || x.endsWith('/') ? x + y : `${x}/${y}`)),
      exists: ([n]) => existeP(n),
      isfile: ([n]) => existeP(n) && !S.pasta(execucao.c.s, caminhoPy(n)),
      isdir: ([n]) => S.pasta(execucao.c.s, caminhoPy(n)),
      basename: ([n]) => str(n).split('/').at(-1),
      dirname: ([n]) => str(n).split('/').slice(0, -1).join('/') || (str(n)[0] === '/' ? '/' : ''),
      splitext: ([n]) => {
        const m = str(n).match(/^(.*?[^/])(\.[^./]*)$/s);
        return new Tupla(m ? [m[1], m[2]] : [str(n), '']);
      },
      abspath: ([n]) => caminhoPy(n),
      expanduser: ([n]) => str(n).replace(/^~/, env.get('HOME')),
      getsize: ([n]) => {
        const p = caminhoPy(n);
        if (!S.existe(execucao.c.s, p)) falhaDisco('No such file or directory', str(n));
        return I(
          execucao.c.s.pesos[p]
            ? execucao.c.s.pesos[p] * 1073741824
            : (execucao.c.ler(p)?.length ?? 4096),
        );
      },
    });
    return mod('os', {
      path,
      environ: env,
      getenv: ([k, p]) => env.get(k) ?? p ?? null,
      sep: '/',
      linesep: '\n',
      name: 'posix',
      getcwd: () => execucao.c.s.cwd,
      chdir: ([n]) => {
        const p = caminhoPy(n);
        if (!S.pasta(execucao.c.s, p)) falhaDisco('No such file or directory', str(n));
        execucao.c.s.cwd = p;
      },
      listdir: ([n]) => lerPasta(n),
      mkdir: ([n]) => cria(n),
      makedirs: ([n], kw) => cria(n, true, verdade(kw.exist_ok ?? false)),
      remove: ([n]) => {
        const p = caminhoPy(n);
        if (!S.existe(execucao.c.s, p)) falhaDisco('No such file or directory', str(n));
        if (!S.podeMexer(execucao.c.s, S.pai(p), execucao.c.root))
          falhaDisco('Permission denied', str(n));
        S.apagar(execucao.c.s, p);
      },
      rename: ([a, b]) => {
        const r = comando(['mv', str(a), str(b)]);
        if (r.cod) {
          falhaDisco(
            /Permission/.test(r.err) ? 'Permission denied' : 'No such file or directory',
            str(a),
          );
        }
      },
      system: ([t]) => {
        const r = comando(t);
        escrever(r.out);
        if (r.err) escrever(r.err, 'erros');
        return I(r.cod * 256);
      },
      cpu_count: () => I(execucao.c.m.cpu.nucleos * 2),
      getpid: () => 5120n,
      getuid: () => (execucao.c.root ? 0n : 1000n),
      uname: () =>
        objeto('posix.uname_result', {
          sysname: 'Linux',
          nodename: s.host,
          release: S.distro(s).kernel,
          machine: 'x86_64',
        }),
      _casa: ([n, p]) =>
        new RegExp(
          '^' +
            p
              .replace(/[.+^${}()|[\]\\]/g, '\\$&')
              .replace(/\*/g, '.*')
              .replace(/\?/g, '.') +
            '$',
        ).test(n),
      walk: ([n]) =>
        new Gerador(
          (function* anda(d) {
            const f = lerPasta(d);
            const dir = f.filter(x => S.pasta(execucao.c.s, caminhoPy(`${d}/${x}`)));
            yield new Tupla([d, dir, f.filter(x => !dir.includes(x))]);
            for (const x of dir) yield* anda(`${d}/${x}`);
          })(str(n)),
        ),
    });
  },
  shutil: () =>
    mod('shutil', {
      disk_usage: () => {
        const t = S.totalGB(execucao.c.m) * 1073741824;
        const u = Math.min(t, S.usadoGB(execucao.c.s) * 1073741824);
        return Object.assign(objeto('usage', { total: I(t), used: I(u), free: I(t - u) }));
      },
      copy: ([a, b]) => {
        const r = comando(['cp', str(a), str(b)]);
        if (r.cod) falhaDisco('No such file or directory', str(a));
        return b;
      },
      move: ([a, b]) => {
        comando(['mv', str(a), str(b)]);
        return b;
      },
      rmtree: ([a]) => {
        comando(['rm', '-r', str(a)]);
      },
      which: ([n]) => (execucao.c.temComando(n) ? `/usr/bin/${n}` : null),
    }),
  subprocess: () =>
    mod('subprocess', {
      run: executarSub,
      call: (a, kw) => executarSub(a, kw).attrs.get('returncode'),
      check_output: (a, kw) =>
        executarSub(a, { ...kw, capture_output: true, check: true }).attrs.get('stdout'),
      PIPE: -1n,
      CalledProcessError: ERROS.CalledProcessError,
    }),
  collections: () =>
    mod('collections', {
      Counter: ([x]) => {
        const d = Object.assign(new Dic(), { padrao: nat('zero', () => 0n), conta: true });
        if (x !== undefined) contar(d, x);
        return d;
      },
      defaultdict: ([f]) => Object.assign(new Dic(), { padrao: f }),
      OrderedDict: a => TIPOS.dict.nova(a, {}),
    }),
  platform: () =>
    mod('platform', {
      system: () => 'Linux',
      node: () => execucao.c.s.host,
      release: () => S.distro(execucao.c.s).kernel,
      machine: () => (execucao.c.s.arm ? 'aarch64' : 'x86_64'),
      python_version: () => execucao.versao,
      platform: () => `Linux-${S.distro(execucao.c.s).kernel}-x86_64-with-glibc`,
    }),
  socket: () => mod('socket', { gethostname: () => execucao.c.s.host }),
  string: () =>
    mod('string', {
      ascii_lowercase: 'abcdefghijklmnopqrstuvwxyz',
      ascii_uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      ascii_letters: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
      digits: '0123456789',
      punctuation: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
    }),
  statistics: () =>
    mod('statistics', {
      mean: ([x]) => {
        const l = lista(x).map(N);
        return l.reduce((a, b) => a + b, 0) / l.length;
      },
      median: ([x]) => {
        const l = lista(x)
          .map(N)
          .sort((a, b) => a - b);
        const k = l.length >> 1;
        return l.length % 2 ? l[k] : (l[k - 1] + l[k]) / 2;
      },
    }),
  'urllib.request': () =>
    mod('urllib.request', {
      urlopen: abrirUrl,
      Request: ([u], kw) => objeto('Request', { full_url: u, data: kw.data ?? null }),
    }),
  'urllib.error': () => mod('urllib.error', { URLError: ERROS.URLError }),
  urllib: () =>
    mod('urllib', { request: importar('urllib.request'), error: importar('urllib.error') }),
  typing: () =>
    mod(
      'typing',
      Object.fromEntries(['List', 'Dict', 'Optional', 'Any', 'Union', 'Tuple'].map(n => [n, null])),
    ),
};

Object.assign(MODULOS, NUMPY, BOTO, {
  'os.path': () => importar('os').attrs.get('path'),
});

export function importar(n) {
  if (execucao.mods[n]) return execucao.mods[n];
  if (Object.hasOwn(MODULOS, n)) return (execucao.mods[n] = MODULOS[n]());
  const p = `${execucao.pasta}/${n.replaceAll('.', '/')}.py`.replace('//', '/');
  const src = Object.hasOwn(PRELUDIO, n) ? PRELUDIO[n] : execucao.c.ler(p);
  if (src == null) lancar('ModuleNotFoundError', `No module named '${n}'`);
  const e = new Escopo(null);
  const m = (execucao.mods[n] = new Modulo(n, {}));
  const arq = execucao.arq;
  const mostrar = execucao.mostrar;
  m.attrs = e.v;
  e.v.set('__name__', n);
  execucao.arq = Object.hasOwn(PRELUDIO, n) ? null : p;
  execucao.mostrar = null;
  execucao.pilha.push({ nome: '<module>', l: 1, arq: execucao.arq });
  escoar(rodarBloco(compilar(src, p), e));
  execucao.pilha.pop();
  execucao.arq = arq;
  execucao.mostrar = mostrar;
  return m;
}
