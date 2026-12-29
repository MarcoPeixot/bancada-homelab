// O comando python3: roda arquivos, mostra erros com dica e cuida do modo interativo.
import { diz } from '../idioma.js';
import { erro } from '../linux/comandos/apoio.js';
import * as S from '../linux/sistema.js';
import { escrever, soltarSaida } from './arquivos.js';
import { converter, escoar, rodarBloco } from './execucao.js';
import { MODULOS, importar } from './modulos/modulos.js';
import { PRELUDIO } from './modulos/preludio.js';
import { compilar, lexico } from './sintaxe.js';
import { str } from './texto.js';
import {
  ERROS,
  ErroPy,
  ErroSintaxe,
  Escopo,
  N,
  contagem,
  contarDe,
  execucao,
  trocarExecucao,
} from './valores.js';

const DICAS = {
  NameError: diz(
    'Esse nome não existe ainda. Confira a escrita e, se era um texto, coloque entre aspas.',
  ),
  IndentationError: diz(
    'No Python, os espaços no começo da linha dizem o que está dentro do quê. Use 4 espaços em cada nível.',
  ),
  SyntaxError: diz(
    'O Python não entendeu essa linha. Procure parênteses ou aspas abertos e dois-pontos faltando no fim de if, for e def.',
  ),
  ModuleNotFoundError: diz`No simulador existem: ${[
    ...Object.keys(MODULOS),
    ...Object.keys(PRELUDIO),
  ]
    .filter(x => !x.includes('.'))
    .sort()
    .join(', ')}.`,
  FileNotFoundError: diz(
    'O arquivo não está nesse caminho. Confira com ls a pasta em que você está.',
  ),
  PermissionError: diz(
    'Seu usuário não pode mexer nesse arquivo. Rode o script com sudo se ele for do sistema.',
  ),
  KeyError: diz(
    'Essa chave não está no dicionário. Use .get(chave) para receber None em vez de erro.',
  ),
  IndexError: diz('A lista é menor do que o índice pedido. O primeiro item é o 0.'),
  ZeroDivisionError: diz('Alguma conta dividiu por zero.'),
  RecursionError: diz('A função se chamou sem parar. Falta uma condição de saída.'),
  KeyboardInterrupt: '',
};

const dicaDe = (n, t) =>
  /'boto3|'botocore/.test(t)
    ? diz`O boto3 é um pacote à parte. Instale com o gerenciador de pacotes: ${S.nomePacote(execucao.c.s, 'boto3')}.`
    : n === 'TypeError' && /concatenate str|unsupported operand.*'str'/.test(t)
      ? diz('Texto e número não se somam. Converta com int() ou str(), ou use f"...{valor}".')
      : n === 'ValueError' && /int\(\)|to float/.test(t)
        ? diz('O texto não é um número. Lembre que input() sempre devolve texto.')
        : /Decimal is not JSON/.test(t)
          ? diz(
              'O DynamoDB devolve números como Decimal, que o json não conhece. Use json.dumps(x, default=str) ou converta com int().',
            )
          : DICAS[n];

export const versaoPython = s =>
  ({
    ubuntu: '3.12.3',
    debian: '3.13.5',
    fedora: '3.14.0',
    arch: '3.13.11',
    rocky: '3.9.25',
    macos: '3.9.6',
  })[s.distro] ?? '3.12.3';

function mostrarErro(x, fontes) {
  const { c } = execucao;
  if (x instanceof ErroSintaxe) {
    const l = (fontes[execucao.arq] ?? '').split('\n')[x.l - 1] ?? '';
    escrever(
      `  File "${execucao.arq}", line ${x.l}\n    ${l.trim()}\n    ${'^'.repeat(Math.max(1, Math.min(40, l.trim().length)))}\n${x.tipo}: ${x.texto}\n`,
      'erros',
    );
    c.dica(DICAS[x.tipo]);
    return 1;
  }
  const { obj, rastro } = x;
  const n = obj.cls.nome;
  if (n === 'SystemExit') {
    const v = obj.attrs.get('args').v[0];
    if (v == null) return 0;
    if (typeof v === 'bigint') return N(v) & 255;
    escrever(str(v) + '\n', 'erros');
    return 1;
  }
  let msg = '';
  try {
    msg = str(obj);
  } catch {
    /* o __str__ da pessoa também falhou */
  }
  const quadros = rastro.filter(q => q.arq);
  const poucos =
    quadros.length > 8 ? [...quadros.slice(0, 4), null, ...quadros.slice(-2)] : quadros;
  escrever(
    'Traceback (most recent call last):\n' +
      poucos
        .map(q => {
          if (!q) return `  [Previous line repeated ${quadros.length - 6} more times]\n`;
          const l = (fontes[q.arq] ?? execucao.c.ler(q.arq) ?? '').split('\n')[q.l - 1]?.trim();
          return `  File "${q.arq}", line ${q.l}, in ${q.nome}\n${l && q.arq[0] !== '<' ? `    ${l}\n` : ''}`;
        })
        .join('') +
      `${obj.cls.modulo ?? ''}${n}${msg ? ': ' + msg : ''}\n`,
    'erros',
  );
  if (execucao.infinito) {
    c.dica(
      diz(
        'O simulador parou o programa porque ele não terminava. Parece um laço sem fim: confira a condição do while.',
      ),
    );
  } else {
    const d = obj.dica ?? dicaDe(n, msg);
    if (d) c.dica(d);
  }
  return n === 'KeyboardInterrupt' ? 130 : 1;
}

export function nova(c, arq, argv) {
  return {
    c,
    arq,
    argv,
    pasta: arq[0] === '/' ? S.pai(arq) : c.s.cwd,
    pilha: [{ nome: '<module>', l: 1, arq }],
    passos: 0,
    pendente: '',
    semente: c.conversa?.semente ?? Math.floor(Math.random() * 2 ** 31),
    importar,
    mods: {},
    dormiu: 0,
    adianta: 0,
    versao: versaoPython(c.s),
    global: new Escopo(null),
  };
}

function correr(src, e) {
  const fontes = { [execucao.arq]: src };
  const antes = execucao;
  let cod = 0;
  try {
    escoar(rodarBloco(compilar(src), e));
  } catch (x0) {
    trocarExecucao(antes);
    const x = converter(x0);
    if (!(x instanceof ErroPy || x instanceof ErroSintaxe)) throw x;
    cod = mostrarErro(x, fontes);
    if (x.obj?.cls === ERROS.SystemExit) execucao.saiu = true;
  }
  soltarSaida();
  return cod;
}

/** Roda um programa inteiro. Devolve o código de saída. */
export function rodarPython(src, arq, argv, c) {
  const fora = execucao;
  trocarExecucao(nova(c, arq, argv));
  try {
    return correr(src, execucao.global);
  } finally {
    trocarExecucao(fora);
  }
}

// ---- modo interativo: as variáveis vivem aqui, fora do estado salvo. Recarregar a página reinicia a máquina, então nada se perde.
const sessoes = new Map();

function criarSessao(diario) {
  const id = String(Date.now()) + sessoes.size;
  const { s, semente } = diario;
  sessoes.set(id, {
    ...nova({ s, conversa: { semente } }, '<stdin>', ['']),
    respostas: [],
    diario,
  });
  return id;
}

export function abrirSessao(c) {
  return criarSessao({
    s: { cwd: c.s.cwd, distro: c.s.distro },
    semente: c.conversa?.semente ?? Math.floor(Math.random() * 2 ** 31),
    numero: contagem(),
    relogio: performance.timeOrigin,
    linhas: [],
  });
}

// ---- trocar de idioma recarrega a página: a sessão vai como a lista do que foi digitado nela
const CABE = 2e6; // letras. O navegador guarda uns 5 milhões, e a partida vai junto
const semPy = s => JSON.stringify({ ...s, py: null });

/** Roda uma linha do >>> com fazer() e anota o que é preciso para repetir. */
export function anotandoLinha(s, linha, fazer) {
  const sessao = sessoes.get(s.py.repl);
  if (!sessao) return fazer();
  const estado = semPy(s);
  // a máquina só entra na lista quando mudou por fora do Python
  sessao.diario.linhas.push({ linha, py: s.py, ...(estado !== sessao.visto && { estado }) });
  const r = fazer();
  sessao.visto = semPy(r.s);
  return r;
}

/** O que guardar para refazer a sessão, ou null se ela não existe ou é grande demais. */
export function guardarSessao(id) {
  const { diario, respostas } = sessoes.get(id) ?? {};
  const d = diario && { ...diario, respostas };
  return d && JSON.stringify(d).length < CABE ? d : null;
}

/**
 * Refaz a sessão, uma linha de cada vez, em uma cópia da máquina: o que ela já fez no servidor não
 * se repete. rodar(s, linha) devolve { s }. Se algo não bater com a original, devolve null.
 */
export function refazerSessao({ respostas, linhas, ...d }, rodar) {
  contarDe(d.numero);
  const id = criarSessao({ ...d, linhas: [] });
  const sessao = sessoes.get(id);
  sessao.passado = [...respostas];
  sessao.adianta = performance.timeOrigin - d.relogio;
  let s;
  for (const x of linhas) {
    ({ s } = rodar(
      { ...(x.estado ? JSON.parse(x.estado) : s), py: { ...x.py, repl: id } },
      x.linha,
    ));
  }
  const igual = !sessao.passado.length && sessao.respostas.length === respostas.length;
  sessao.passado = null;
  return igual ? id : null;
}

const COMPOSTA = /^\s*(if|for|while|def|class|with|try|@|async)\b|^@/;

/** Uma linha do >>>. Devolve { mais } se falta terminar, ou { saiu, cod }. */
export function linhaSessao(id, bloco, c) {
  const sessao = sessoes.get(id);
  if (!sessao) return { saiu: true, cod: 0 };
  const ultima = bloco.split('\n').at(-1);
  if (!bloco.trim()) return {};
  try {
    lexico(bloco);
    if (COMPOSTA.test(bloco) && ultima.trim()) return { mais: true };
  } catch (e) {
    if (e instanceof ErroSintaxe && e.falta) return { mais: true };
  }
  const t = bloco.trim();
  if ((t === 'exit' || t === 'quit') && !sessao.global.v.has(t)) {
    if (sessao.versao >= '3.13') return { saiu: true, cod: 0 };
    c.saida({ t: `Use ${t}() or Ctrl-D (i.e. EOF) to exit` });
    return {};
  }
  const fora = execucao;
  trocarExecucao(
    Object.assign(sessao, {
      c,
      passos: 0,
      pilha: [{ nome: '<module>', l: 1, arq: '<stdin>' }],
      pendente: '',
      infinito: false,
      saiu: false,
      stdin: undefined,
      mostrar: sessao.global,
    }),
  );
  try {
    const cod = correr(bloco, sessao.global);
    if (sessao.saiu) sessoes.delete(id);
    return { saiu: sessao.saiu, cod };
  } finally {
    trocarExecucao(fora);
  }
}

// ---- o comando python3
const DICA_PIP = diz(
  'O simulador não baixa pacotes da internet. Funcionam os que já vêm com o Python: math, random, json, csv, re, os, sys, time, datetime, pathlib, subprocess, collections, statistics e urllib.',
);

export function python3(a, c) {
  const v = versaoPython(c.s);
  const apt = ['ubuntu', 'debian'].includes(c.s.distro);
  if (c.nome === 'python' && apt && !c.s.caixa) {
    return erro(
      c.s.distro === 'ubuntu'
        ? "Command 'python' not found, did you mean:\n  command 'python3' from deb python3\n  command 'python' from deb python-is-python3"
        : `${S.shell(c.s)}: python: command not found`,
      diz`No ${S.distro(c.s).curto} o comando é python3.`,
      127,
    );
  }
  while (/^-[uBIsSEOq]+$/.test(a[0] ?? '')) a = a.slice(1);
  if (/^(-V|-VV|--version)$/.test(a[0])) return `Python ${v}`;
  if (a[0] === '-c') {
    return a[1] === undefined
      ? erro('Argument expected for the -c option', diz("Exemplo: python3 -c 'print(2 + 2)'"), 2)
      : { cod: rodarPython(a[1], '<string>', ['-c', ...a.slice(2)], c) };
  }
  if (a[0] === '-m') return modulo(a.slice(1), c, v);
  if (a[0]?.[0] === '-' && a[0] !== '-') {
    return erro(
      `Unknown option: ${a[0]}\nusage: python3 [option] ... [-c cmd | -m mod | file | -] [arg] ...`,
      undefined,
      2,
    );
  }
  if (a[0] && a[0] !== '-') {
    const p = S.caminho(c.s, a[0]);
    const src = c.ler(p);
    if (src == null) {
      return S.pasta(c.s, p)
        ? erro(`/usr/bin/python3: can't find '__main__' module in '${p}'`)
        : erro(
            `python3: can't open file '${p}': [Errno 2] No such file or directory`,
            diz('Confira o nome com ls. Para criar um programa: nano ') + a[0],
            2,
          );
    }
    return { cod: rodarPython(src, p, a, c) };
  }
  if (c.cano || c.stdin) return { cod: rodarPython(c.stdin, '<stdin>', a[0] ? a : [''], c) };
  c.s.py = { repl: abrirSessao(c), bloco: '' };
  return {
    saida: `Python ${v} (main, ${new Date().toDateString().slice(4, 10)} ${new Date().getFullYear()}, 09:12:44) [${c.s.distro === 'macos' ? 'Clang 17.0.0 (clang-1700.0.13.5)' : 'GCC ' + { ubuntu: '13.3.0', debian: '14.2.0', fedora: '15.2.1 20251111 (Red Hat 15.2.1-4)', arch: '15.2.1 20251112' }[c.s.distro]}] on ${c.s.distro === 'macos' ? 'darwin' : 'linux'}\nType "help", "copyright", "credits" or "license" for more information.`,
    dica: diz('Este é o modo interativo: cada linha roda na hora. Para sair, exit() ou Ctrl+D.'),
  };
}

function modulo([nome, ...a], c, v) {
  if (nome === 'http.server') {
    const i = a.findIndex(x => x === '-d' || x === '--directory');
    const raiz = S.caminho(c.s, i < 0 ? '.' : (a[i + 1] ?? '.'));
    const porta = +(a.find((x, j) => /^\d+$/.test(x) && j !== i + 1) ?? 8000);
    const u = c.quem ?? (c.root ? 'root' : c.s.usuario);
    if (porta < 1024 && !c.root) {
      return erro(
        'PermissionError: [Errno 13] Permission denied',
        diz('Portas abaixo de 1024 são só do administrador. Use uma maior, como 8000.'),
      );
    }
    if (S.portas(c.s).some(p => p.porta === porta)) {
      return erro(
        'OSError: [Errno 98] Address already in use',
        diz`Outro programa já usa a porta ${porta}. Veja qual com sudo ss -tulpn.`,
      );
    }
    c.s.processos.push({
      pid: 5000 + c.s.historico.length + c.s.processos.length,
      u,
      cpu: 0,
      mem: 0.1,
      cmd: `python3 -m http.server ${porta}`,
      porta,
      raiz,
    });
    return {
      saida: `Serving HTTP on 0.0.0.0 port ${porta} (http://0.0.0.0:${porta}/) ...`,
      dica: diz(
        'No Linux de verdade ele prende o terminal até o Ctrl+C. Aqui foi para o fundo, para você continuar digitando. Para parar: pkill python3',
      ),
    };
  }
  if (nome === 'json.tool') {
    return {
      cod: rodarPython(
        'import json, sys\ntry:\n    print(json.dumps(json.loads(open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()), indent=4))\nexcept ValueError as e:\n    print(e, file=sys.stderr)\n    sys.exit(1)',
        'json.tool',
        ['json.tool', ...a],
        c,
      ),
    };
  }
  if (nome === 'pip') return erro(`/usr/bin/python3: No module named pip`, DICA_PIP);
  if (nome === 'venv') {
    const p = S.caminho(c.s, a[0] ?? '.venv');
    for (const d of ['bin', 'lib', 'include']) S.criarPasta(c.s, `${p}/${d}`);
    c.s.arquivos[`${p}/pyvenv.cfg`] =
      `home = /usr/bin\ninclude-system-site-packages = false\nversion = ${v}\n`;
    c.s.arquivos[`${p}/bin/activate`] = diz('# ambiente virtual\n');
    return {
      saida: '',
      dica: diz`Um ambiente virtual guarda os pacotes de um projeto separados do sistema. Entrar nele: source ${a[0] ?? '.venv'}/bin/activate`,
    };
  }
  if (!nome) return erro('Argument expected for the -m option', undefined, 2);
  const p = S.caminho(c.s, nome.replaceAll('.', '/') + '.py');
  const src = c.ler(p);
  return src == null
    ? erro(`/usr/bin/python3: No module named ${nome}`)
    : { cod: rodarPython(src, p, [p, ...a], c) };
}
