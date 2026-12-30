// Porta de entrada do Linux simulado: recebe o estado, a linha digitada e a máquina, e devolve
// { s, saida, acao, mais }. Não toca no DOM. `mais` diz que o comando continua na próxima linha
// (aspas ou if aberto).
import { NUVEM, completarAws } from '../aws/cli/aws.js';
import { boto } from '../aws/cli/conexao.js';
import { CLUSTER, SO_CLUSTER } from '../cluster/comandos.js';
import { dentroDoNo } from '../cluster/partida.js';
import { andar } from '../cluster/slurm.js';
import { diz } from '../idioma.js';
import { anotandoLinha, linhaSessao, python3, refazerSessao } from '../python/python.js';
import { PrecisaEntrada } from '../python/valores.js';
import { gpus } from '../regras/montagem.js';
import { erro, tabela } from './comandos/apoio.js';
import { ARQUIVOS } from './comandos/arquivos.js';
import { SISTEMA } from './comandos/sistema.js';
import { TEXTO } from './comandos/texto.js';
import { git } from './git.js';
import { naoExiste } from './instalacao.js';
import { ehMac, noMac, temNoMac } from './mac.js';
import { FICHAS, ajuda } from './manual.js';
import { instalaCom, ler, pesoFixo } from './nucleo.js';
import { conversar, gerar } from './ollama.js';
import { ErroShell, Incompleto, interprete } from './shell.js';
import * as S from './sistema.js';

// comando → pacote que precisa estar instalado
const EXIGE = {
  smbpasswd: 'samba',
  testparm: 'samba',
  'nvidia-ctk': 'nvidia-container-toolkit',
  uvx: 'uv',
  tailscale: 'tailscale',
  php: 'php',
  git: 'git',
  python3: 'python',
  python: 'python',
  vim: 'vim',
  vi: 'vim',
  nginx: 'nginx',
  psql: 'postgresql',
  createdb: 'postgresql',
  pg_dump: 'postgresql',
  'postgresql-setup': 'postgresql',
  initdb: 'postgresql',
  docker: 'docker',
  'docker-compose': 'compose',
  'nvidia-smi': 'driver',
  steam: 'steam',
  mdadm: 'mdadm',
  htop: 'htop',
  tree: 'tree',
  wget: 'wget',
  sysbench: 'sysbench',
  glmark2: 'glmark2',
  neofetch: 'ficha',
  fastfetch: 'ficha',
  'fail2ban-client': 'fail2ban',
  aws: 'aws-cli',
  'aws-emulator': 'aws-emulator',
  zip: 'zip',
  unzip: 'unzip',
  ollama: 'ollama',
  ufw: 'firewall',
  'firewall-cmd': 'firewall',
};

// o vi do Debian e do Fedora já vem com o sistema
const pede = (s, n) => (n === 'vi' && s.distro !== 'ubuntu' ? null : EXIGE[n]);

const FORA = [
  'emacs',
  'pip',
  'pip3',
  'flatpak',
  'node',
  'npm',
  'make',
  'gcc',
  'adduser',
  'useradd',
  'passwd',
  'ln',
  'screen',
  'tmux',
  'jq',
  'fdisk',
  'parted',
  'alias',
  'scp',
  'nc',
  'nmap',
  'dig',
  'nslookup',
  'traceroute',
  'sensors',
  'mysql',
  'apache2',
  'podman',
  'lsof',
  'visudo',
  'certbot',
  'nvtop',
  'zfs',
  'zpool',
  'btrfs',
  'smartctl',
  'virsh',
  'qm',
];

const TODOS = {
  ...ARQUIVOS,
  ...TEXTO,
  ...SISTEMA,
  ...NUVEM,
  ...CLUSTER,
  git,
  python3,
  python: python3,
  help: (a, c) => (a[0] ? TODOS.man(a, c) : ajuda(c)),
  man(a) {
    const f = FICHAS[a[0]];
    return a[0]
      ? f
        ? tabela(diz`\x1b[1m${a[0]}\x1b[0m\n    ${f[0]}\n\nexemplo\n    ${f[1]}`)
        : erro(`No manual entry for ${a[0]}`, diz('O help mostra os comandos com explicação.'), 16)
      : erro('What manual page do you want?', diz('Exemplo: man grep'));
  },
};

const NOMES_DISTRO = {
  ...Object.fromEntries(SO_CLUSTER.map(n => [n, s => !!s.cluster && n !== 'instalar-k3s'])),
  snap: s => s.distro === 'ubuntu',
  vi: s => s.distro !== 'arch',
  python: s => S.distro(s).ger !== 'apt',
  neofetch: s => s.distro === 'ubuntu',
  fastfetch: s => s.distro !== 'ubuntu',
  ufw: s => S.distro(s).ger !== 'dnf',
  'firewall-cmd': s => S.distro(s).ger === 'dnf',
  apt: s => S.distro(s).ger === 'apt',
  'apt-get': s => S.distro(s).ger === 'apt',
  dpkg: s => S.distro(s).ger === 'apt',
  dnf: s => S.distro(s).ger === 'dnf',
  pacman: s => s.distro === 'arch',
  'ubuntu-drivers': s => s.distro === 'ubuntu',
  'postgresql-setup': s => s.distro === 'fedora',
  initdb: s => s.distro === 'arch',
  'instalar-ollama': () => false,
  'instalar-uv': () => false,
  'instalar-tailscale': () => false,
  php: s => !!s.caixa,
};

// O que a imagem de um contêiner não traz: ela vem só com o programa dela e o básico de arquivos.
const SEM_CAIXA = new Set(
  'sudo su systemctl service journalctl ip ping ss netstat ufw firewall-cmd lspci lsblk reboot poweroff shutdown halt docker docker-compose ps top htop pkill kill killall mount umount crontab usermod newgrp wget steam ubuntu-drivers mkfs mkfs.ext4 mdadm man less file ll instalar-ollama hostnamectl timedatectl'.split(
    ' ',
  ),
);

const PACOTE_CAIXA = { curl: 'curl', nano: 'nano' };

const faltaNaCaixa = (s, n) =>
  s.caixa &&
  (SEM_CAIXA.has(n) ||
    (PACOTE_CAIXA[n] && !S.tem(s, PACOTE_CAIXA[n])) ||
    (EXIGE[n] && !S.tem(s, EXIGE[n])));

const temComando = (s, n) =>
  ehMac(s)
    ? temNoMac(s, n, Object.hasOwn(ARQUIVOS, n) || Object.hasOwn(TEXTO, n))
    : Object.hasOwn(TODOS, n) &&
      (NOMES_DISTRO[n]?.(s) ?? true) &&
      !faltaNaCaixa(s, n) &&
      (!pede(s, n) || S.tem(s, pede(s, n)));

const INSTRUCAO = {
  'aws-emulator': s =>
    S.distro(s).ger === 'apt'
      ? diz(
          'Baixe com curl -fsSLo aws-emulator.deb https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator_amd64.deb e instale com sudo apt-get install -y ./aws-emulator.deb',
        )
      : s.distro === 'fedora'
        ? diz(
            'Instale com sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-x86_64.rpm',
          )
        : diz('A AWS só oferece pacotes para Ubuntu, Debian e Fedora.'),
  ufw: s => s.distro === 'fedora' && diz('No Fedora o firewall se controla com firewall-cmd.'),
  'firewall-cmd': s =>
    s.distro !== 'fedora' && diz`No ${S.distro(s).curto} o firewall mais usado é o ufw.`,
  neofetch: s => s.distro !== 'ubuntu' && diz('Aqui o programa se chama fastfetch.'),
  fastfetch: s => s.distro === 'ubuntu' && diz('Aqui o programa se chama neofetch.'),
  ollama: s =>
    S.caixaOllama(s)
      ? diz`O Ollama está dentro do contêiner. Chame assim: docker exec -it ${S.caixaOllama(s).nome} ollama list`
      : diz('Falta instalar: curl -fsSL https://ollama.com/install.sh | sh'),
  uvx: () => diz('Falta instalar: curl -LsSf https://astral.sh/uv/install.sh | sh'),
  tailscale: () => diz('Falta instalar: curl -fsSL https://tailscale.com/install.sh | sh'),
  php: () =>
    diz(
      'O php está dentro do contêiner do Nextcloud. Chame assim: docker exec -u www-data nuvem php occ',
    ),
};

function faltando(c, n) {
  const d = INSTRUCAO[n]?.(c.s);
  const ubuntu = c.s.distro === 'ubuntu';
  const cmd =
    n === 'nvidia-smi' && ubuntu
      ? 'sudo ubuntu-drivers install'
      : n === 'aws' && ubuntu
        ? 'sudo snap install aws-cli --classic'
        : EXIGE[n] !== 'ollama' && instalaCom(c.s, EXIGE[n]);
  if (d) return naoExiste(c, n, d);
  if (n === 'nvidia-smi' && !gpus(c.m).some(g => !g.amd)) {
    return naoExiste(
      c,
      n,
      gpus(c.m).length
        ? diz(
            'Esse programa é da NVIDIA, e a sua placa é AMD. Para placas AMD o driver já vem no Linux.',
          )
        : diz('Esta máquina não tem placa de vídeo NVIDIA.'),
    );
  }
  if (ubuntu) {
    return erro(
      `Command '${n}' not found, but can be installed with:\n${cmd.replace(' -y', '')}`,
      undefined,
      127,
    );
  }
  const r = naoExiste(c, n, diz`Falta instalar: ${cmd}`);
  if (S.janela(c.s)) {
    r.erro += `\nInstall package '${S.nomePacote(c.s, EXIGE[n])}' to provide command '${n}'? [N/y] n`;
  }
  return r;
}

function chamar(args, c, sh) {
  const [nome, ...a] = args;
  let r;
  c.sh = sh;
  if (nome === 'll' && ['ubuntu', 'fedora'].includes(c.s.distro)) {
    // cada uma traz o seu atalho, e as outras não trazem
    return chamar(['ls', c.s.distro === 'ubuntu' ? '-alF' : '-l', ...a], c, sh);
  }
  const doMac =
    ehMac(c.s) &&
    (nome in TODOS || !FORA.includes(nome)) &&
    noMac(c.s, nome, Object.hasOwn(ARQUIVOS, nome) || Object.hasOwn(TEXTO, nome));
  if (doMac) {
    c.nome = nome;
    r = a.includes('--help') && FICHAS[nome] ? TODOS.man([nome], c) : doMac(a, c);
  } else if (faltaNaCaixa(c.s, nome)) {
    r = naoExiste(
      c,
      nome,
      PACOTE_CAIXA[nome] || EXIGE[nome]
        ? diz`A imagem vem só com o necessário. Dá para instalar aqui dentro com apt update e apt install -y ${S.nomePacote(c.s, PACOTE_CAIXA[nome] ?? EXIGE[nome])}, mas isso some quando o contêiner for apagado.`
        : diz(
            'A imagem vem só com o necessário, e esse comando é do servidor. Saia do contêiner com exit.',
          ),
    );
  } else if (!Object.hasOwn(TODOS, nome)) {
    r = FORA.includes(nome)
      ? erro(
          diz`${nome}: fora do simulador`,
          diz`O ${nome} existe no Linux de verdade, mas ainda não está aqui. ${nome === 'emacs' ? diz('Para editar arquivos, use nano ou vim.') : /^pip/.test(nome) ? diz('O Python daqui já traz os módulos mais usados, como json, os e subprocess.') : diz('Digite help para ver o que funciona.')}`,
          127,
        )
      : naoExiste(
          c,
          nome,
          diz('Confira se digitou certo. O comando help mostra tudo o que funciona aqui.'),
        );
  } else if (nome === 'vi' && c.s.distro === 'arch') {
    r = naoExiste(
      c,
      nome,
      S.tem(c.s, 'vim')
        ? diz('No Arch o comando é vim.')
        : diz`Falta instalar: ${instalaCom(c.s, 'vim')}. No Arch o comando é vim.`,
    );
  } else if (
    pede(c.s, nome) &&
    !S.tem(c.s, pede(c.s, nome)) &&
    !(nome === 'python' && S.distro(c.s).ger === 'apt')
  ) {
    r = faltando(c, nome);
  } else if (a.includes('--help') && FICHAS[nome]) {
    r = TODOS.man([nome], c);
  } else {
    c.nome = nome;
    r = TODOS[nome](a, c);
  }
  if (typeof r === 'string' || Array.isArray(r)) r = { saida: r };
  for (const x of typeof r.saida === 'string'
    ? r.saida
      ? [{ t: r.saida }]
      : []
    : (r.saida ?? [])) {
    c.saida(x);
  }
  if (r.erro) c.erros({ t: r.erro, c: 'erro' });
  if (r.dica) c.dica(r.dica);
  return r.cod ?? (r.erro ? 1 : 0);
}

const SH = interprete(chamar);

/** Contexto que os comandos recebem. `saida` acumula o que vai para a tela. */
export function contexto(s, m, saida = []) {
  const dicas = new Set();
  const c = {
    s,
    m,
    contexto,
    executar,
    root: s.root,
    args: ['-bash'],
    stdin: '',
    tty: true,
    conta: { n: 0 },
    saida: x => saida.push(x),
    erros: x => saida.push(x),
    dica: t => {
      if (dicas.size < 3 && !dicas.has(t)) {
        dicas.add(t);
        saida.push({ t, c: 'dica' });
      }
    },
    ler: p => ler(c, p),
    executavel: p => S.existe(s, p) && !S.pasta(s, p) && /[1357]/.test(S.modo(s, p)),
    arrumar: () => S.conferirEspaco(s, m),
    temComando: n => temComando(s, n),
    pesoFixo: p => pesoFixo(c)(p),
  };
  c.boto = boto(c);
  return c;
}

/** O começo da linha. É a variável PS1 de cada distribuição, então PS1='...' também funciona. */
const COLORIDO = '\\[\\e[1;32m\\]\\u@\\h\\[\\e[0m\\]:\\[\\e[1;34m\\]\\w\\[\\e[0m\\]\\$ ';
const COLCHETES = '[\\u@\\h \\W]\\$ ';

export const ps1 = s =>
  s.vars.PS1 ??
  (['arch', 'rocky'].includes(s.distro) || (s.distro === 'fedora' && (s.vm || s.root))
    ? COLCHETES
    : s.distro === 'fedora'
      ? '\\[\\e[32m\\]\\u@\\h\\[\\e[0m\\]:\\[\\e[32m\\]\\w\\[\\e[0m\\]\\$ '
      : (s.distro === 'debian' && !s.vm) || s.root
        ? '\\u@\\h:\\w\\$ '
        : COLORIDO);

export function promptCor(s) {
  if (s.fora) return 'voce@notebook:~$';
  if (s.chat) return '>>>';
  if (s.no) return promptCor({ ...s, no: null, host: s.no.nome, cwd: s.no.cwd ?? S.casa(s) });
  if (s.dentro) {
    const t = sessaoDentro(s);
    return t ? promptCor(t) : '';
  }
  // do 3.13 em diante o >>> é colorido
  if (s.py) {
    const p = s.py.pergunta ?? (s.py.bloco ? '...' : '>>>');
    return s.py.pergunta === undefined && s.distro !== 'ubuntu' ? `\x1b[1;35m${p}\x1b[0m` : p;
  }
  if (ehMac(s) && !s.vars.PS1) {
    return `${s.root ? 'root' : s.usuario}@${s.host} ${s.cwd === S.casa(s) ? '~' : s.cwd.split('/').at(-1) || '/'} ${s.root ? '#' : '%'}`;
  }
  const casa = s.root ? '/root' : S.casa(s);
  const p =
    s.cwd === casa ? '~' : s.cwd.startsWith(casa + '/') ? '~' + s.cwd.slice(casa.length) : s.cwd;
  const troca = {
    u: s.root ? 'root' : s.usuario,
    h: s.host,
    H: s.host,
    w: p,
    W: p === '~' || p === '/' ? p : p.split('/').at(-1),
    $: s.root ? '#' : '$',
    e: '\x1b',
    '[': '',
    ']': '',
    n: ' ',
    t: new Date().toTimeString().slice(0, 8),
    A: new Date().toTimeString().slice(0, 5),
    s: 'bash',
    '\\': '\\',
  };
  return ps1(s)
    .replace(/\\(033|[uhHwW$e[\]ntAs\\])/g, (_, x) => (x === '033' ? '\x1b' : troca[x]))
    .trimEnd();
}

export const prompt = s => promptCor(s).replace(/\x1b\[[\d;]*m/g, '');

/**
 * O que aparece antes da primeira linha: a tela de login de um console, ou o começo de uma janela
 * de terminal.
 */
export function boasVindas(s, m) {
  const d = S.distro(s);
  const agora = new Date().toString();
  const quando = `${agora.slice(0, 10)} ${agora.slice(16, 24)} ${agora.slice(11, 15)}`;
  const ultimo =
    s.historico.length || s.vm
      ? `\nLast login: ${quando} ${s.vm ? 'from 192.168.0.10' : 'on tty1'}`
      : '';
  if (ehMac(s)) return `Last login: ${quando.slice(0, 19)} on ttys000`;
  if (S.janela(s)) {
    return s.distro === 'ubuntu' && !s.historico.some(h => /^sudo /.test(h))
      ? 'To run a command as administrator (user "root"), use "sudo <command>".\nSee "man sudo_root" for details.\n'
      : '';
  }
  if (s.distro === 'ubuntu') {
    return `Welcome to ${d.nome} (GNU/Linux ${d.kernel} ${s.arm ? 'aarch64' : 'x86_64'})\n\n * Documentation:  https://help.ubuntu.com\n * Management:     https://landscape.canonical.com\n * Support:        https://ubuntu.com/pro\n\n System information as of ${quando}\n\n  System load:  0.08              CPUs:          ${S.linhasCpu(m)}\n  Usage of /:   ${`${((S.usadoGB(s) / S.totalGB(m)) * 100).toFixed(1)}% of ${S.totalGB(m).toFixed(0)}GB`.padEnd(18)}IPv4 address:  ${S.ipDe(s)}\n  Memory usage: ${Math.max(1, Math.round(60 / m.ram.gb))}%\n${ultimo}`;
  }
  const login = s.vm
    ? ''
    : `${s.distro === 'debian' ? `Debian GNU/Linux 13 ${s.host} tty1` : s.distro === 'rocky' ? `${d.nome}\nKernel ${d.kernel} on x86_64` : `Arch Linux ${d.kernel} (tty1)`}\n\n${s.host} login: ${s.usuario}\nPassword:\n`;
  return (
    login +
    (s.distro === 'debian'
      ? `Linux ${s.host} ${d.kernel} #1 SMP PREEMPT_DYNAMIC Debian ${s.arm ? 'aarch64' : 'x86_64'}\n\nThe programs included with the Debian GNU/Linux system are free software;\nthe exact distribution terms for each program are described in the\nindividual files in /usr/share/doc/*/copyright.\n\nDebian GNU/Linux comes with ABSOLUTELY NO WARRANTY, to the extent\npermitted by applicable law.`
      : '') +
    ultimo
  );
}

/**
 * Ctrl+C no que estiver aberto: conversa com o modelo, >>> do Python ou um programa esperando
 * resposta.
 */
export function interromper(s) {
  if (s.chat) return { s: { ...s, chat: null }, saida: [] };
  if (s.dentro?.py) {
    const r = interromper({ ...s, dentro: null, py: s.dentro.py });
    return { s: { ...s, dentro: { ...s.dentro, py: r.s.py } }, saida: r.saida };
  }
  if (!s.py) return { s, saida: [] };
  return s.py.repl
    ? {
        s: { ...s, py: { repl: s.py.repl, bloco: '' } },
        saida: [{ t: 'KeyboardInterrupt', c: 'erro' }],
      }
    : {
        s: { ...s, py: null, cod: 130 },
        saida: [{ t: 'Traceback (most recent call last):\nKeyboardInterrupt', c: 'erro' }],
      };
}

/**
 * Um programa parou em input(): guarda a linha e as respostas. O estado volta ao de antes, porque
 * tudo roda de novo com a próxima resposta.
 */
function esperar(s0, saida, t, e, extra) {
  const l = e.pergunta.split('\n');
  const pergunta = l.pop().trimEnd();
  return {
    s: {
      ...s0,
      py: { ...extra, entradas: t.entradas, semente: t.semente, vistos: saida.length, pergunta },
    },
    saida: [...saida.slice(t.vistos), ...l.map(x => ({ t: x }))],
  };
}

/** Uma linha do >>>. */
const interativo = (s, linha, m) => anotandoLinha(s, linha, () => linhaDoPython(s, linha, m));

/** Refaz em outra página a sessão do >>> guardada por guardarSessao. Devolve o repl novo ou null. */
export const refazerPython = (d, m) => refazerSessao(d, (s, linha) => interativo(s, linha, m));

/**
 * shortcut: input() dentro do >>> repete o bloco inteiro a cada resposta; se incomodar, transformar
 * o interpretador em gerador até a entrada.
 */
function linhaDoPython(s0, linha, m) {
  const s = structuredClone(s0);
  const { repl, pergunta, bloco } = s.py;
  const saida = [];
  const c = contexto(s, m, saida);
  const espera = pergunta !== undefined;
  const t = (c.conversa = espera
    ? { entradas: [...s.py.entradas, linha], i: 0, semente: s.py.semente, vistos: s.py.vistos }
    : { entradas: [], i: 0, semente: Math.floor(Math.random() * 2 ** 31), vistos: 0 });
  const texto = espera ? bloco : bloco ? bloco + '\n' + linha : linha;
  c.sh = SH;
  s.py = { repl, bloco: '' };
  try {
    const r = linhaSessao(repl, texto, c);
    if (r.mais) {
      s.py.bloco = texto;
    } else if (r.saiu) {
      s.py = null;
      s.cod = r.cod ?? 0;
    }
  } catch (e) {
    if (!(e instanceof PrecisaEntrada)) throw e;
    return esperar(s0, saida, t, e, { repl, bloco: texto });
  }
  return { s, saida: saida.slice(t.vistos) };
}

const caixaDentro = s =>
  s.servicos.docker?.on ? s.docker.caixas.find(k => k.nome === s.dentro.nome && k.on) : undefined;

/** O Linux do contêiner em que a pessoa entrou, com a pasta e as variáveis de onde ela parou. */
function sessaoDentro(s) {
  const k = caixaDentro(s);
  const { cwd, vars, funcoes, py } = s.dentro;
  return k && { ...S.porDentro(s, k), cwd, vars, funcoes, py, historico: s.historico };
}

/** docker exec -it: a linha roda dentro do contêiner, até o exit. */
function naCaixa(s0, linha, m) {
  const s = structuredClone(s0);
  const d = s.dentro;
  const k = caixaDentro(s);
  const t = sessaoDentro(s);
  const sair = () => {
    s.dentro = null;
    if (d.fim) {
      k.on = false;
      k.cod = 0;
      if (d.some) s.docker.caixas = s.docker.caixas.filter(x => x !== k);
    }
  };
  if (!t) {
    s.dentro = null;
    return {
      s,
      saida: [{ t: diz('O contêiner parou, e você voltou para o servidor.'), c: 'dica' }],
    };
  }
  if (!t.py && /^\s*(exit|logout)\b/.test(linha)) {
    sair();
    s.historico = [...s.historico, linha.trim()];
    return { s, saida: [{ t: 'exit' }] };
  }
  const r = executar(t, linha, m);
  if (r.mais) return { s: s0, saida: [], mais: true };
  S.devolver(s, k, r.s);
  s.historico = r.s.historico;
  Object.assign(d, { cwd: r.s.cwd, vars: r.s.vars, funcoes: r.s.funcoes, py: r.s.py });
  if (d.direto && !r.s.py) sair();
  const editor = ['nano', 'vim'].includes(r.acao?.tipo);
  return {
    s,
    saida: editor
      ? [
          ...r.saida,
          {
            t: diz(
              'Aqui o editor só abre no servidor. Saia com exit e edite o arquivo na pasta que está em um volume.',
            ),
            c: 'dica',
          },
        ]
      : r.saida,
    acao: r.acao?.tipo === 'limpar' ? r.acao : undefined,
  };
}

export function executar(s0, linha, m, respostas) {
  if (s0.dentro && !s0.chat) return naCaixa(s0, linha, m);
  if (s0.no) return linha.trim() ? dentroDoNo(s0, linha, m, executar) : { s: s0, saida: [] };
  if (s0.py?.repl) return interativo(s0, linha, m);
  if (s0.py) {
    const { py } = s0;
    return executar({ ...s0, py: null }, py.linha, m, {
      entradas: [...py.entradas, linha],
      i: 0,
      semente: py.semente,
      vistos: py.vistos,
    });
  }
  const s = structuredClone(s0);
  const saida = [];
  const c = contexto(s, m, saida);
  const digitada = linha;
  const t = (c.conversa = respostas ?? {
    entradas: [],
    i: 0,
    semente: Math.floor(Math.random() * 2 ** 31),
    vistos: 0,
  });
  if (!linha.trim()) return { s, saida };
  if (s.cluster && !s.noNome) andar(s, linha, m, executar);
  if (s.chat) {
    if (/^\/(bye|exit)$/.test(linha.trim())) {
      s.chat = null;
      return { s, saida };
    }
    const r = conversar(c, S.achar(s.chat), linha.trim());
    return {
      s,
      saida: [
        ...r.saida,
        ...(r.erro ? [{ t: r.erro, c: 'erro' }] : []),
        ...(r.dica ? [{ t: r.dica, c: 'dica' }] : []),
      ],
    };
  }
  if (/(^|\s)!!/.test(linha) && s.historico.length) {
    linha = linha.replace('!!', s.historico.at(-1));
    saida.push({ t: linha });
  }
  try {
    if (s.fora) {
      notebook(linha.trim(), c);
    } else {
      SH.linha(linha, c);
    }
  } catch (e) {
    if (e instanceof Incompleto) return { s: s0, saida: [], mais: true };
    if (e instanceof PrecisaEntrada) return esperar(s0, saida, t, e, { linha: digitada });
    if (e instanceof RangeError) {
      saida.push({ t: S.shell(s) + ': maximum function nesting level exceeded', c: 'erro' });
    } else if (e instanceof ErroShell || e instanceof SyntaxError) {
      saida.push({ t: `${S.shell(s)}: ${e.message}`, c: 'erro' });
    } else {
      throw e;
    }
    s.cod = 2;
  }
  s.historico = [...s.historico, linha.trim()].slice(-200);
  return { s, saida: saida.slice(t.vistos), acao: c.acao };
}

/** Antes de entrar por SSH, o terminal é o do seu computador. */
function notebook(linha, c) {
  const { s } = c;
  const [cmd, ...a] = linha.split(/\s+/);
  const ip = S.ipDe(s);
  const alvo = a.filter((x, i) => x[0] !== '-' && !/^-[ip]$/.test(a[i - 1])).at(-1) ?? '';
  const falha = (t, d) => {
    c.erros({ t, c: 'erro' });
    if (d) c.dica(d);
  };
  if (cmd === 'ssh') {
    const [u, h] = alvo.includes('@') ? alvo.split('@') : ['voce', alvo];
    if (!h) {
      return falha(
        'usage: ssh [-i identity_file] destination',
        diz`Aqui o comando é: ssh ${s.usuario}@${ip}`,
      );
    }
    if (h !== ip) {
      return falha(
        `ssh: connect to host ${h} port 22: Operation timed out`,
        diz`O endereço do seu servidor é ${ip}.`,
      );
    }
    if (!s.grupo.includes(22)) {
      return falha(
        `ssh: connect to host ${h} port 22: Operation timed out`,
        diz('O grupo de segurança da nuvem não libera a porta 22. Volte ao painel e marque SSH.'),
      );
    }
    if (!s.servicos.ssh?.on || (s.fw.ativo && !s.fw.portas.includes(22))) {
      return falha(`ssh: connect to host ${h} port 22: Connection refused`);
    }
    if (u !== s.usuario) {
      return falha(
        `${u}@${h}: Permission denied (publickey).`,
        diz`Nas imagens de nuvem o usuário já vem criado. Nesta é ${s.usuario}: ssh ${s.usuario}@${ip}`,
      );
    }
    if (!s.visto.ssh) {
      c.saida({
        t: `The authenticity of host '${ip}' can't be established.\nED25519 key fingerprint is SHA256:${S.codigo(ip)}${S.codigo(s.host)}.\nAre you sure you want to continue connecting (yes/no)? yes\nWarning: Permanently added '${ip}' (ED25519) to the list of known hosts.`,
        ms: 700,
      });
    }
    s.fora = false;
    s.visto.ssh = true;
    s.cwd = S.casa(s);
    c.saida({ t: boasVindas(s, c.m) });
    return c.dica(
      diz(
        'A partir de agora, tudo o que você digitar roda no servidor. Para voltar ao notebook, use exit.',
      ),
    );
  }
  if (cmd === 'ping') {
    return [1, 2, 3].forEach(i =>
      c.saida({
        t: `64 bytes from ${alvo}: icmp_seq=${i} time=${((s.ms ?? 12) * (1 + Math.random() * 0.1)).toFixed(1)} ms`,
        ms: 450,
      }),
    );
  }
  if (cmd === 'clear') {
    c.acao = { tipo: 'limpar' };
    return;
  }
  if (cmd === 'whoami') return c.saida({ t: 'voce' });
  if (cmd === 'hostname') return c.saida({ t: 'notebook' });
  falha(
    diz`${cmd}: comando não disponível no notebook`,
    diz`Você ainda está no seu computador. Entre no servidor com: ssh ${s.usuario}@${ip}`,
  );
}

/** Completa a última palavra. Com mais de uma saída possível, devolve também a lista. */
export function completar(s, linha) {
  if (s.dentro) {
    const t = sessaoDentro(s);
    return t ? completar(t, linha) : { linha, opcoes: [] };
  }
  if (s.fora) {
    return {
      linha: 'ssh '.startsWith(linha) ? `ssh ${s.usuario}@${S.ipDe(s)}` : linha,
      opcoes: [],
    };
  }
  const [, antes, palavra] = linha.match(/^(.*?)(\S*)$/s);
  const barra = palavra.lastIndexOf('/') + 1;
  const inicio =
    !antes.trim() || /(^|\s)(sudo|\||&&|\|\||;|do|then|xargs|time|watch)\s+$/.test(antes);
  const dir = S.caminho(s, palavra.slice(0, barra).replace(/^~/, S.casa(s)) || '.');
  const arquivos = () =>
    S.pasta(s, dir)
      ? S.filhos(s, dir)
          .filter(n => n[0] !== '.' || palavra.slice(barra)[0] === '.')
          .map(n => n + (S.pasta(s, dir === '/' ? '/' + n : `${dir}/${n}`) ? '/' : ''))
      : [];
  const w = antes
    .trim()
    .replace(/^sudo\s+/, '')
    .split(/\s+/);
  const nomes =
    inicio && !barra
      ? Object.keys(TODOS).filter(n => temComando(s, n))
      : w[0] === 'systemctl'
        ? w.length === 1
          ? ['status', 'start', 'stop', 'restart', 'enable', 'disable', 'reload']
          : Object.keys(s.servicos)
        : /^(apt|apt-get|dnf|pacman)$/.test(w[0]) && !barra
          ? w.length === 1 && w[0] !== 'pacman'
            ? ['install', 'remove', 'update', 'upgrade', 'search']
            : Object.keys(S.PACOTES).map(k => S.nomePacote(s, k))
          : w[0] === 'docker' && !barra
            ? w.length === 1
              ? [
                  'run',
                  'ps',
                  'images',
                  'pull',
                  'build',
                  'exec',
                  'logs',
                  'stop',
                  'start',
                  'restart',
                  'rm',
                  'cp',
                  'volume',
                  'network',
                  'compose',
                ]
              : /^(logs|stop|start|restart|rm|inspect|exec)$/.test(w[1])
                ? (s.docker?.caixas.map(k => k.nome) ?? [])
                : arquivos()
            : w[0] === 'git' && !barra && w.length === 1
              ? [
                  'init',
                  'clone',
                  'status',
                  'add',
                  'commit',
                  'diff',
                  'log',
                  'show',
                  'branch',
                  'switch',
                  'checkout',
                  'merge',
                  'restore',
                  'reset',
                  'revert',
                  'stash',
                  'remote',
                  'push',
                  'pull',
                  'fetch',
                  'tag',
                  'config',
                ]
              : w[0] === 'aws' && !barra && w.length < 3
                ? completarAws(w)
                : w[0] === 'journalctl' && w.at(-1) === '-u'
                  ? Object.keys(s.servicos)
                  : w[0] === 'man'
                    ? Object.keys(FICHAS)
                    : arquivos();
  const opcoes = [...new Set(nomes)].filter(n => n.startsWith(palavra.slice(barra))).sort();
  if (!opcoes.length) return { linha, opcoes };
  let comum = opcoes[0];
  while (!opcoes.every(n => n.startsWith(comum))) comum = comum.slice(0, -1);
  return {
    linha:
      antes +
      palavra.slice(0, barra) +
      comum +
      (opcoes.length === 1 && !comum.endsWith('/') ? ' ' : ''),
    opcoes: opcoes.length > 1 ? opcoes : [],
  };
}

/** O navegador do seu notebook pedindo uma página ao servidor. */
export function visitar(s0, endereco) {
  const s = structuredClone(s0);
  const r = S.acessar(s, endereco);
  // da rua: abriu, o Nextcloud recusou o endereço, ou nem chegou
  if (s.rua) {
    s.visto[r.status === 200 ? 'deFora' : r.app === 'dominio' ? 'dominio' : 'rua'] = true;
  }
  if (r.status === 200) {
    s.visto.navegador = true;
    if (s.visto.kmorreu) s.visto.kdepois = true;
    if (r.app) {
      s.visto['app-' + r.app] = true;
    } else if (!/Welcome to nginx/.test(r.html)) {
      s.visto.site = true;
    }
  }
  return { s, r };
}

/** Pergunta feita pela página do Open WebUI: { texto, tps } ou { erro }. */
export function perguntar(s0, m, pergunta) {
  const s = structuredClone(s0);
  const tag = s.carregado ?? s.modelos[0];
  if (!s.servicos.ollama?.on && !S.caixaOllama(s))
    return { s, erro: diz('O Ollama está fora do ar.') };
  if (!tag) return { s, erro: diz('Nenhum modelo baixado. No terminal, use ollama pull.') };
  const g = gerar(contexto(s, m), S.achar(tag), pergunta);
  if (g.erro) return { s, erro: diz('O modelo não coube na memória da máquina.') };
  s.visto.webui = true;
  return { s, texto: g.texto, tps: g.r.tps, tag };
}
