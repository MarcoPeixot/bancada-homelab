// Criação de um sistema novo, atualização de um estado salvo e a partida da máquina.
import { diz } from '../../idioma.js';
import { VOLUMES, origem } from './conteineres.js';
import { conferirEspaco, desmontar, discos, fstab, montar, parte } from './discos.js';
import { DISTROS, distro } from './distros.js';
import { SITE } from './pacotes.js';
import { casa, criarPasta } from './pastas.js';
import { subir } from './servicos.js';

/**
 * O que já vem instalado em cada uma. O vi do Debian e do Fedora é uma versão mínima do vim, à
 * parte do pacote.
 */
const DE_FABRICA = {
  ubuntu: ['git', 'python', 'vim', 'firewall'],
  debian: ['python'],
  fedora: ['python', 'firewall'],
  arch: [],
  rocky: ['python', 'firewall'],
};

// ---- criação e partida
export const PADRAO = {
  versao: 3,
  py: null,
  distro: 'ubuntu',
  apt: false,
  driver: false,
  driverAtivo: false,
  bancoPronto: true,
  raid: null,
  chat: null,
  carregado: null,
  docker: null,
  grupoDocker: false,
  dentro: null,
  siteAtivo: null,
  vm: false,
  fora: false,
  cheio: false,
  root: false,
  cod: 0,
};

export const VAZIOS = () => ({
  pacotes: [],
  servicos: {},
  modelos: [],
  visto: {},
  historico: [],
  perm: {},
  donos: {},
  pesos: {},
  vars: {},
  funcoes: {},
  diario: {},
  montagens: {},
  formatados: [],
  volumes: {},
  processos: [],
  grupo: [],
  fw: { ativo: false, portas: [], perm: [] },
});

const EXTRAS = d =>
  distro({ distro: d }).ger === 'apt'
    ? ['/etc/apt/sources.list.d', '/usr/share/keyrings']
    : distro({ distro: d }).ger === 'dnf'
      ? ['/etc/yum.repos.d']
      : [];

export function novoLinux(
  { usuario, host, ssh = true, disco, distro: qual = 'ubuntu', vm = false, grupo = [] },
  m,
) {
  const s = {
    ...PADRAO,
    ...VAZIOS(),
    ...(m.cpu?.arm ? { arm: true } : {}),
    usuario,
    host,
    disco,
    distro: qual,
    vm,
    grupo,
    cwd: `/home/${usuario}`,
    arquivos: { '/': null },
  };
  const d = distro({ distro: qual });
  for (const p of [
    '/etc',
    '/home',
    `/home/${usuario}`,
    '/tmp',
    '/usr/share',
    '/var/log',
    '/var/lib',
    '/srv',
    '/opt',
    '/mnt',
    '/root',
    '/boot',
    '/usr/local/bin',
    '/proc',
    '/dev',
    '/var/spool/cron/crontabs',
    ...EXTRAS(qual),
  ]) {
    criarPasta(s, p);
  }
  Object.assign(s.arquivos, {
    '/etc/hostname': host + '\n',
    '/etc/hosts': `127.0.0.1 localhost\n127.0.1.1 ${host}\n`,
    '/etc/os-release': `PRETTY_NAME="${d.nome}"\nNAME="${d.curto}"\nID=${qual}\n${d.versao ? `VERSION_ID="${d.versao}"\n` : ''}`,
    '/etc/fstab': diz`# <dispositivo> <pasta> <tipo> <opções> <dump> <pass>\n${parte(discos(m)[0].dev, 2)} / ext4 defaults 0 1\n`,
    [`/home/${usuario}/.bashrc`]: diz('# configurações do seu terminal\n'),
    '/var/log/syslog': `${host} kernel: Linux version ${d.kernel}\n${host} systemd[1]: Startup finished.\n`,
    '/etc/passwd': `root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n${usuario}:x:1000:1000::/home/${usuario}:/bin/bash\n`,
    '/etc/group': `root:x:0:\nsudo:x:27:${usuario}\n${usuario}:x:1000:\n`,
    '/proc/cpuinfo': '',
    '/proc/meminfo': '',
    '/proc/mdstat': '',
    '/proc/loadavg': '',
    '/proc/version': '',
    '/dev/null': '',
    ...(qual === 'arch'
      ? {
          '/etc/pacman.conf':
            '[options]\nHoldPkg = pacman glibc\nArchitecture = auto\n\n[core]\nInclude = /etc/pacman.d/mirrorlist\n\n[extra]\nInclude = /etc/pacman.d/mirrorlist\n\n#[multilib]\n#Include = /etc/pacman.d/mirrorlist\n',
        }
      : {}),
    ...(qual === 'debian'
      ? {
          '/etc/apt/sources.list':
            'deb http://deb.debian.org/debian trixie main non-free-firmware\ndeb http://security.debian.org/debian-security trixie-security main non-free-firmware\n',
        }
      : {}),
  });
  s.perm['/root'] = '700';
  s.pacotes = ['curl', 'nano', ...(ssh ? ['openssh-server'] : []), ...DE_FABRICA[qual]];
  s.servicos = {
    ...(ssh ? { ssh: { on: true, auto: true } } : {}),
    cron: { on: true, auto: true },
  };
  if (qual === 'rocky') {
    Object.assign(s.servicos, {
      chrony: { on: true, auto: true },
      firewalld: { on: true, auto: true },
    });
  }
  if (d.firewalld) s.fw = { ativo: true, portas: [22], perm: [22] };
  return s;
}

/** Completa um estado salvo por uma versão anterior do jogo. */
export function atualizar(s) {
  if (s.versao === 3) return s;
  const n = { ...PADRAO, ...VAZIOS(), ...s, versao: 3 };
  if (n.docker) {
    for (const p of [
      VOLUMES,
      '/etc/docker',
      ...n.docker.caixas.flatMap(k => k.volumes.map(v => origem(v[0]))),
    ]) {
      criarPasta(n, p);
    }
  }
  for (const p of EXTRAS(n.distro)) criarPasta(n, p);
  if (s.versao === 2) {
    n.pacotes = [...new Set([...s.pacotes, ...DE_FABRICA[s.distro]])];
    return n;
  }
  n.servicos = {
    cron: { on: true, auto: true },
    ...Object.fromEntries(
      Object.entries(s.servicos).map(([k, v]) => [
        k,
        typeof v === 'object' ? v : { on: v, auto: true },
      ]),
    ),
  };
  n.pacotes = [
    ...new Set([...s.pacotes.map(p => (/^nvidia/.test(p) ? 'driver' : p)), 'git', 'python', 'vim']),
  ];
  for (const p of [
    '/srv',
    '/opt',
    '/mnt',
    '/root',
    '/boot',
    '/var/lib',
    '/usr/local/bin',
    '/proc',
    '/dev',
    '/var/spool/cron/crontabs',
  ]) {
    criarPasta(n, p);
  }
  Object.assign(n.arquivos, {
    '/proc/cpuinfo': '',
    '/proc/meminfo': '',
    '/proc/mdstat': '',
    '/proc/loadavg': '',
    '/proc/version': '',
    '/dev/null': '',
  });
  if (n.pacotes.includes('nginx')) {
    criarPasta(n, '/etc/nginx/sites-enabled');
    criarPasta(n, '/var/log/nginx');
    n.arquivos['/etc/nginx/sites-enabled/default'] ??= SITE(DISTROS.ubuntu);
    n.arquivos['/var/log/nginx/access.log'] ??= '';
  }
  return n;
}

/** Liga a máquina: monta o que está no fstab e sobe os serviços marcados para iniciar. */
export function iniciar(s0, m) {
  const s = structuredClone(s0);
  Object.assign(s, {
    cwd: casa(s),
    chat: null,
    py: null,
    dentro: null,
    no: null,
    processos: s.processos.filter(x => !x.porta),
    carregado: null,
    driverAtivo: s.driver,
    vars: {},
    funcoes: {},
    root: false,
    cod: 0,
    siteAtivo: null,
    fora: s.vm,
  });
  for (const p of Object.keys(s.arquivos)) {
    if (p.startsWith('/dev/') && p !== '/dev/null') delete s.arquivos[p];
  }
  for (const d of discos(m)) {
    s.arquivos[d.dev] = '';
    if (d.slot === 'disco') for (const n of [1, 2]) s.arquivos[parte(d.dev, n)] = '';
  }
  if (s.cluster) Object.assign(s.cluster, { servindo: [], ray: [], fila: [] });
  if (s.raid) {
    for (const x of s.raid.slots) if (!m[x] && !s.raid.fora.includes(x)) s.raid.fora.push(x);
    s.arquivos['/dev/md0'] = '';
  }
  for (const [, k, v] of (
    s.arquivos[casa(s) + (s.distro === 'macos' ? '/.zprofile' : '/.bashrc')] ?? ''
  )
    .replace(
      'eval "$(/opt/homebrew/bin/brew shellenv)"',
      'export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin',
    )
    .matchAll(/^export (\w+)=["']?([^"'\n]*)/gm)) {
    // shortcut: do .bashrc só valem as linhas export; interpretar o arquivo inteiro se alguém puser
    // funções nele
    s.vars[k] = v.replace(/^(~|\$HOME)(?=\/|$)/, casa(s));
  }
  if (s.fw.perm.length) s.fw.portas = [...s.fw.perm];
  if (s.grupoDocker) s.grupoDocker = 'ativo';
  for (const d of Object.keys(s.montagens)) desmontar(s, d);
  for (const [dev, dir] of fstab(s)) montar(s, m, dev, dir);
  for (const c of s.docker?.caixas ?? []) c.on = false;
  conferirEspaco(s, m);
  for (const x of Object.values(s.servicos)) x.on = false;
  for (const [n, x] of Object.entries(s.servicos)) if (x.auto) subir(s, m, n);
  return s;
}
