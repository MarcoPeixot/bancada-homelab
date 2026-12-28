// O macOS simulado: criação do sistema, comandos que só existem nele e o roteiro dos objetivos do Mac mini.
// O resto do terminal (arquivos, shell, python, git, docker) é o mesmo do Linux.
import * as S from './sistema.js';
import { MODELOS } from './regras.js';
import { cor, erro, opcoes, tabela } from './arquivos.js';

export const ehMac = s => s.distro === 'macos';
const BREW = '/opt/homebrew/bin/brew', LINHA_BREW = `eval "$(${BREW} shellenv)"`, INSTALAR_BREW = '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"';
export function novoMac({ usuario, host, disco }, m) {
  const s = S.novoLinux({ usuario, host, ssh: false, disco }, m), casa = `/Users/${usuario}`;
  Object.assign(s, { distro: 'macos', cwd: casa, local: true, arquivos: { '/': null }, servicos: {}, pacotes: ['curl', 'nano', 'git', 'python', 'vim', 'zip', 'unzip'], perm: {} });
  for (const p of ['/Applications', '/Library', '/System/Library', '/Users/Shared', '/bin', '/usr/bin', '/usr/local/bin', '/opt', '/tmp', '/etc', '/var/log', '/Volumes', ...['Desktop', 'Documents', 'Downloads', 'Library', 'Movies', 'Music', 'Pictures', 'Public'].map(p => `${casa}/${p}`)]) S.criarPasta(s, p);
  Object.assign(s.arquivos, { '/etc/hosts': '127.0.0.1\tlocalhost\n255.255.255.255\tbroadcasthost\n::1             localhost\n', '/etc/passwd': `root:*:0:0:System Administrator:/var/root:/bin/sh\n${usuario}:*:501:20::${casa}:/bin/zsh\n`, '/dev/null': '', '/etc/fstab': '' });
  return s;
}
const temBrew = s => !!s.visto.brew, noPath = s => temBrew(s) && /homebrew/.test(s.vars.PATH ?? '');
const chip = m => m.cpu.nome, app = (s, nome) => S.pasta(s, `/Applications/${nome}.app`);
const DOCKER = 'O Docker Desktop está fechado. No Mac ele é um aplicativo, e é ele que liga o Linux onde os contêineres rodam. Abra com: open -a Docker';
export const semDockerMac = c => c.s.servicos.docker?.on ? null : erro(`Cannot connect to the Docker daemon at unix:///Users/${c.s.usuario}/.docker/run/docker.sock. Is the docker daemon running?`, DOCKER);

// O que muda de nome ou não existe no Mac: comando do Linux → como se faz aqui.
const TROCA = {
  apt: 'O apt é do Ubuntu e do Debian. No Mac a loja do terminal é o Homebrew: brew install programa', 'apt-get': 'No Mac a loja do terminal é o Homebrew: brew install programa', dnf: 'No Mac use o Homebrew: brew install programa', pacman: 'No Mac use o Homebrew: brew install programa', snap: 'No Mac use o Homebrew: brew install programa',
  systemctl: 'O Mac não usa systemd. Os serviços do Homebrew se controlam com: brew services list', service: 'Use brew services list', journalctl: 'No Mac o registro do sistema fica no aplicativo Console.', free: 'No Mac: vm_stat, ou sysctl hw.memsize para ver o total.', lscpu: 'No Mac: sysctl -n machdep.cpu.brand_string', lspci: 'No Mac: system_profiler SPDisplaysDataType', lsblk: 'No Mac: diskutil list', blkid: 'No Mac: diskutil list',
  ip: 'No Mac: ipconfig getifaddr en0', ss: 'No Mac: lsof -i', netstat: 'No Mac: lsof -i', 'nvidia-smi': 'O Mac não tem placa NVIDIA. A GPU fica dentro do chip: system_profiler SPDisplaysDataType', ufw: 'O firewall do Mac fica nos Ajustes do Sistema, em Rede.', dmesg: 'No Mac: sudo dmesg existe, mas ainda não está no simulador.', mdadm: 'O Mac mini tem um disco só, e ele é soldado.', usermod: 'No Mac não precisa: o Docker Desktop já roda com o seu usuário.', newgrp: 'No Mac não precisa: o Docker Desktop já roda com o seu usuário.', neofetch: 'Aqui o programa se chama fastfetch: brew install fastfetch', nproc: 'No Mac: sysctl -n hw.ncpu', steam: 'Os jogos do simulador ficam na trilha de PC para jogos.',
};
// Do que já existe no terminal, o que vale também no Mac.
const COMUNS = new Set('whoami logname id groups hostname date uptime env printenv time nohup history clear which ps kill pkill killall ping curl ollama docker docker-compose ssh ssh-keygen sudo exit logout reboot shutdown nginx git python3 python vim vi zip unzip tree wget htop fastfetch sysbench uvx instalar-uv crontab man help'.split(' '));

const INSTALAVEIS = { ollama: 38, nginx: 1.7, wget: 4.5, tree: 0.2, htop: 0.4, fastfetch: 3, sysbench: 0.6, uv: 48 }, CHAVE = { fastfetch: 'ficha' }, FORMULA = { ficha: 'fastfetch' };
const SERVICO = { ollama: 11434, nginx: 8080 };
const garrafa = (n, mb) => [{ t: `\x1b[1;34m==>\x1b[0m \x1b[1mFetching ${n}\x1b[0m`, ms: 300 }, { t: `\x1b[1;34m==>\x1b[0m \x1b[1mDownloading https://ghcr.io/v2/homebrew/core/${n}/blobs/sha256:${S.codigo(n)}\x1b[0m`, ms: 500 + mb * 12 }, { t: `\x1b[1;34m==>\x1b[0m \x1b[1mPouring ${n}.arm64.bottle.tar.gz\x1b[0m`, ms: 400 }];
function brew(a, c) {
  const { s, m } = c, [sub, ...resto] = a, cask = resto.includes('--cask'), nomes = resto.filter(x => x[0] !== '-');
  if (sub === 'shellenv') return `export HOMEBREW_PREFIX="/opt/homebrew";\nexport PATH="/opt/homebrew/bin:/opt/homebrew/sbin:/usr/local/bin:/usr/bin:/bin";`;
  if (c.root && sub !== 'services') return erro('Error: Running Homebrew as root is extremely dangerous and no longer supported.', 'O Homebrew instala tudo com o seu usuário. Tire o sudo da frente.');
  if (sub === '--version' || sub === '-v') return 'Homebrew 5.0.7';
  if (sub === '--prefix') return '/opt/homebrew';
  if (sub === 'update') return [{ t: '==> Updating Homebrew...', ms: 700 }, { t: 'Already up-to-date.' }];
  if (sub === 'upgrade' || sub === 'cleanup') return '';
  if (sub === 'doctor') return 'Your system is ready to brew.';
  if (sub === 'search') return Object.keys(INSTALAVEIS).concat('docker-desktop').filter(x => x.includes(nomes[0] ?? '')).join('\n') || erro(`Error: No formulae or casks found for "${nomes[0]}".`);
  if (sub === 'list' || sub === 'ls') return tabela(`==> Formulae\n${s.pacotes.map(k => FORMULA[k] ?? k).filter(k => INSTALAVEIS[k]).join('  ')}\n\n==> Casks\n${app(s, 'Docker') ? 'docker-desktop' : ''}`);
  if (sub === 'services') {
    const [acao, n] = nomes, tem = n && SERVICO[n] && S.tem(s, n), x = s.servicos[n];
    if (!acao || acao === 'list') return tabela(['Name   Status  User', ...Object.keys(SERVICO).filter(k => S.tem(s, k)).map(k => `${k.padEnd(6)} ${(s.servicos[k]?.on ? 'started' : 'none').padEnd(7)} ${s.servicos[k]?.on ? s.usuario : ''}`)].join('\n'));
    if (!['start', 'stop', 'restart', 'run'].includes(acao)) return erro(`Error: Invalid usage: unknown subcommand: ${acao}`, 'Use start, stop, restart ou list.');
    if (!tem) return erro(n ? `Error: No available formula with the name "${n}".` : 'Error: Invalid usage: Formula(e) missing, please provide a formula name', n && SERVICO[n] ? `Instale antes: brew install ${n}` : 'Exemplo: brew services start ollama');
    if (acao === 'stop' || acao === 'restart') { S.descer(s, n); x.auto = false; if (acao === 'stop') return `==> Successfully stopped \`${n}\` (label: homebrew.mxcl.${n})`; }
    if (acao === 'start' && x.on) return `Service \`${n}\` already started, use \`brew services restart ${n}\` to restart.`;
    const e = S.subir(s, m, n); x.auto = acao !== 'run' && !e;
    return e ? erro(`Error: Failure while executing; \`/bin/launchctl bootstrap\` exited with 5.`, e) : { saida: [{ t: `==> Successfully started \`${n}\` (label: homebrew.mxcl.${n})` }], dica: acao === 'run' ? undefined : 'Ele também volta sozinho sempre que você entrar na sua conta.' };
  }
  if (sub === 'uninstall' || sub === 'remove' || sub === 'rm') {
    const k = nomes[0], doc = /^docker(-desktop)?$/.test(k), p = doc ? 'docker' : CHAVE[k] ?? k; if (!S.tem(s, p) || !(doc || INSTALAVEIS[k])) return erro(`Error: No such keg: /opt/homebrew/Cellar/${k ?? ''}`);
    if (s.servicos[p]) { S.descer(s, p); delete s.servicos[p]; } s.pacotes = s.pacotes.filter(x => x !== p && !(doc && x === 'compose')); if (doc) S.apagar(s, '/Applications/Docker.app'); return `Uninstalling ${k}...`;
  }
  if (sub !== 'install') return tabela('Example usage:\n  brew search TEXT|/REGEX/\n  brew install FORMULA|CASK...\n  brew update\n  brew list [FORMULA|CASK...]\n  brew services start|stop|list\n  brew uninstall FORMULA|CASK...');
  if (!nomes.length) return erro('Usage: brew install [options] formula|cask [...]', 'Exemplo: brew install wget');
  const saida = [], dicas = [];
  for (const n of nomes) {
    if (n === 'docker-desktop' || (n === 'docker' && cask)) {
      if (app(s, 'Docker')) { saida.push({ t: 'Warning: Cask \'docker-desktop\' is already installed.' }); continue; }
      S.instalarPacote(s, 'docker'); S.instalarPacote(s, 'compose'); S.criarPasta(s, '/Applications/Docker.app');
      saida.push({ t: '\x1b[1;34m==>\x1b[0m \x1b[1mDownloading https://desktop.docker.com/mac/main/arm64/Docker.dmg\x1b[0m', ms: 1800 }, { t: '\x1b[1;34m==>\x1b[0m \x1b[1mInstalling Cask docker-desktop\x1b[0m', ms: 600 }, { t: "\x1b[1;34m==>\x1b[0m Moving App 'Docker.app' to '/Applications/Docker.app'", ms: 400 }, { t: 'docker-desktop was successfully installed!' });
      dicas.push('Instalado, mas ainda fechado. É um aplicativo: abra com open -a Docker'); continue;
    }
    if (n === 'docker') return { ...erro('', undefined, 0), erro: undefined, saida, dica: 'O pacote docker, sem --cask, traz só o comando, sem o Linux que roda os contêineres. O que você quer é: brew install --cask docker-desktop' };
    if (!Object.hasOwn(INSTALAVEIS, n)) return erro(`Warning: No available formula with the name "${n}".`, `Neste simulador dá para instalar: ${Object.keys(INSTALAVEIS).join(', ')} e docker-desktop.`);
    const k = CHAVE[n] ?? n; if (S.tem(s, k)) { saida.push({ t: `Warning: ${n} is already installed and up-to-date.` }); continue; }
    saida.push(...garrafa(n, INSTALAVEIS[n]));
    if (S.PACOTES[k]) S.instalarPacote(s, k); else s.pacotes.push(k);
    if (n === 'nginx') { const p = S.distro(s).site; s.arquivos[p] = s.arquivos[p].replace('listen 80;', 'listen 8080;'); }
    if (SERVICO[n]) { s.servicos[n] = { on: false, auto: false }; saida.push({ t: `\x1b[1;34m==>\x1b[0m \x1b[1mCaveats\x1b[0m\nTo start ${n} now and restart at login:\n  brew services start ${n}` }); }
    saida.push({ t: `🍺  /opt/homebrew/Cellar/${n}: ${INSTALAVEIS[n]}MB`, ms: 150 });
  }
  c.arrumar();
  return { saida, dica: dicas[0] };
}
function instalarBrew(a, c) {
  const { s } = c; if (c.root) return erro("Don't run this as root!", 'Rode sem sudo.');
  s.visto.brew = true; S.criarPasta(s, '/opt/homebrew/bin');
  return { saida: [{ t: '==> Checking for `sudo` access (which may request your password)...', ms: 500 }, { t: '==> This script will install:\n/opt/homebrew/bin/brew\n/opt/homebrew/share/man/man1/brew.1', ms: 500 }, { t: '==> The Xcode Command Line Tools will be installed.', ms: 1100 }, { t: '==> Downloading and installing Homebrew...', ms: 1300 }, { t: `==> \x1b[1mInstallation successful!\x1b[0m\n\n==> \x1b[1mNext steps:\x1b[0m\n- Run these commands in your terminal to add Homebrew to your PATH:\n    echo '${LINHA_BREW}' >> /Users/${s.usuario}/.zprofile\n    ${LINHA_BREW}` }], dica: 'Leia o fim da saída: o Homebrew foi para /opt/homebrew, e o terminal ainda não procura programas lá.' };
}

function abrir(a, c) {
  const { s, m } = c, i = a.indexOf('-a'), alvo = a.filter(x => x[0] !== '-')[0];
  if (i >= 0) {
    const n = (a[i + 1] ?? '').replace(/\.app$/, '').replace(/^Docker Desktop$/, 'Docker');
    if (n !== 'Docker' || !app(s, 'Docker')) return erro(`Unable to find application named '${n}'`, n === 'Docker' ? 'Instale antes: brew install --cask docker-desktop' : 'No simulador, o aplicativo que abre assim é o Docker.');
    if (s.servicos.docker.on) return '';
    const e = S.subir(s, m, 'docker'); if (e) return erro(e);
    return { saida: [{ t: 'Docker Desktop: aceitando os termos e pedindo permissão...', ms: 900 }, { t: `Docker Desktop: ligando a máquina virtual Linux (até ${m.ram.gb / 2} GB de memória)...`, ms: 1700 }, { t: 'Docker Desktop: Engine running' }], dica: `Um Linux acaba de ligar dentro do seu Mac, com até metade da memória: ${m.ram.gb / 2} de ${m.ram.gb} GB. Os contêineres moram nele.` };
  }
  if (/^https?:\/\//.test(alvo ?? '')) { c.acao = { tipo: 'web', url: alvo }; return ''; }
  if (!alvo) return erro('Usage: open [-a <application>] [filename | URL]', 'Exemplo: open http://localhost:8080');
  return S.existe(s, S.caminho(s, alvo)) ? { saida: [], dica: 'No Mac de verdade, isso abre a pasta no Finder ou o arquivo no aplicativo dele.' } : erro(`The file ${S.caminho(s, alvo)} does not exist.`);
}
const FICHAS_SP = {
  SPHardwareDataType: (s, m) => `Hardware:\n\n    Hardware Overview:\n\n      Model Name: Mac mini\n      Chip: ${chip(m)}\n      Total Number of Cores: ${m.cpu.nucleos}\n      Memory: ${m.ram.gb} GB\n`,
  SPDisplaysDataType: (s, m) => `Graphics/Displays:\n\n    ${chip(m)}:\n\n      Chipset Model: ${chip(m)}\n      Type: GPU\n      Bus: Built-In\n      Total Number of Cores: ${m.cpu.gpu}\n      Vendor: Apple (0x106b)\n      Metal Support: Metal 4\n`,
  SPSoftwareDataType: s => `Software:\n\n    System Software Overview:\n\n      System Version: macOS ${S.MACOS.versao}\n      Kernel Version: Darwin ${S.MACOS.kernel}\n      Computer Name: ${s.host}\n      User Name: ${s.usuario}\n`,
};
const SYSCTL = m => ({ 'hw.memsize': m.ram.gb * 1073741824, 'hw.ncpu': m.cpu.nucleos, 'hw.physicalcpu': m.cpu.nucleos, 'hw.logicalcpu': m.cpu.nucleos, 'machdep.cpu.brand_string': chip(m), 'iogpu.wired_limit_mb': 0 });
const usoVm = c => c.s.servicos.docker?.on ? c.m.ram.gb * 0.12 : 0;
function processos({ s, m }) {
  const x = s.carregado && S.achar(s.carregado), p = [['root', 1, 0, 0.1, '/sbin/launchd'], ['_windowserver', 412, 2.1, 0.9, '/System/Library/PrivateFrameworks/SkyLight.framework/Resources/WindowServer'], [s.usuario, 640, 0.3, 0.8, '/System/Library/CoreServices/Finder.app/Contents/MacOS/Finder'], [s.usuario, 702, 0.4, 0.5, '/System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal'], [s.usuario, 731, 0, 0.1, '-zsh']];
  if (s.servicos.ollama?.on) p.push([s.usuario, 1204, 0, 0.3, '/opt/homebrew/opt/ollama/bin/ollama serve']);
  if (s.servicos.nginx?.on) p.push([s.usuario, 1260, 0, 0.1, 'nginx: master process']);
  if (s.servicos.docker?.on) p.push([s.usuario, 1300, 1.2, 1.4, '/Applications/Docker.app/Contents/MacOS/com.docker.backend'], [s.usuario, 1312, 4, 12, 'com.apple.Virtualization.VirtualMachine']);
  if (x) p.push([s.usuario, 1410, 9, Math.min(90, x.arquivo / m.ram.gb * 100), `ollama runner --model ${x.tag}`]);
  return p;
}
export const MAC = {
  brew, [BREW]: brew, 'instalar-brew': instalarBrew, open: abrir,
  '/bin/bash': (a, c) => ({ cod: c.sh.invocar(['bash', ...a], c) }), zsh: (a, c) => ({ cod: c.sh.invocar(['bash', ...a], c) }), eval: (a, c) => { c.sh.script(a.join(' '), c.args, c); return ''; },
  sw_vers: (a, c) => { c.s.visto.sw = true; const v = { '-productVersion': S.MACOS.versao, '-productName': 'macOS' }; return v[a[0]] ?? tabela(`ProductName:\t\tmacOS\nProductVersion:\t\t${S.MACOS.versao}`); },
  uname(a, c) { const o = opcoes(a).f || 's', k = S.MACOS.kernel, x = { s: 'Darwin', n: c.s.host, r: k, v: `Darwin Kernel Version ${k}`, m: 'arm64', p: 'arm' }; return o.includes('a') ? `Darwin ${c.s.host} ${k} Darwin Kernel Version ${k} arm64` : [...o].map(y => x[y] ?? '').join(' '); },
  system_profiler(a, c) { const n = a.find(x => x[0] !== '-'); if (n && !Object.hasOwn(FICHAS_SP, n)) return erro(`system_profiler: ${n}: no such data type`, `Disponíveis aqui: ${Object.keys(FICHAS_SP).join(', ')}`); c.s.visto.perfil = true; return tabela((n ? [n] : Object.keys(FICHAS_SP)).map(k => FICHAS_SP[k](c.s, c.m)).join('\n')); },
  sysctl(a, c) { const v = SYSCTL(c.m), so = a.includes('-n'), n = a.filter(x => x[0] !== '-').map(x => x.split('=')[0]); if (!n.length) return erro('usage: sysctl [-n] name ...', 'Exemplo: sysctl hw.memsize'); const ruim = n.find(x => !Object.hasOwn(v, x)); return ruim ? erro(`sysctl: unknown oid '${ruim}'`, `Aqui funcionam: ${Object.keys(v).join(', ')}`) : n.map(x => so ? v[x] : `${x}: ${v[x]}`).join('\n'); },
  vm_stat(a, c) { const x = c.s.carregado ? S.achar(c.s.carregado).arquivo : 0, usa = 4.2 + x + usoVm(c), pg = g => String(Math.round(g * 65536)).padStart(12) + '.'; return { saida: tabela(`Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free:      ${pg(Math.max(0.2, c.m.ram.gb - usa))}\nPages active:    ${pg(usa * 0.6)}\nPages wired down:${pg(usa * 0.4)}`), dica: `São blocos de 16 KB. Em uso agora: uns ${usa.toFixed(0)} de ${c.m.ram.gb} GB.` }; },
  df(a, c) { const h = opcoes(a).f.includes('h'), t = S.totalGB(c.m), u = Math.min(t, S.usadoGB(c.s) + 8), f = g => h ? g.toFixed(0) + 'Gi' : String(Math.round(g * 2097152)); return tabela(`Filesystem      ${h ? 'Size' : '512-blocks'}   Used  Avail Capacity  Mounted on\n/dev/disk3s1s1 ${f(t).padStart(5)} ${f(12).padStart(6)} ${f(t - u).padStart(6)}    ${Math.round(12 / t * 100)}%    /\n/dev/disk3s5   ${f(t).padStart(5)} ${f(u).padStart(6)} ${f(t - u).padStart(6)}    ${Math.round(u / t * 100)}%    /System/Volumes/Data`); },
  diskutil(a, c) { const t = c.m.disco.tb < 1 ? `${Math.round(c.m.disco.tb * 1000)}.0 GB` : `${c.m.disco.tb}.0 TB`; return a[0] === 'list' ? tabela(`/dev/disk0 (internal, physical):\n   #:                       TYPE NAME                    SIZE       IDENTIFIER\n   0:      GUID_partition_scheme                        *${t.padEnd(10)} disk0\n   1:             Apple_APFS_ISC                         524.3 MB   disk0s1\n   2:                 Apple_APFS Container disk3         ${t.padEnd(10)} disk0s2\n   3:        Apple_APFS_Recovery                         5.4 GB     disk0s3`) : erro('Usage: diskutil <verb> <options>', 'Aqui funciona: diskutil list'); },
  pmset(a, c) {
    const l = c.s.sono ?? { sleep: 1, autorestart: 0 }; if (a[0] === '-g') return tabela(`System-wide power settings:\nCurrently in use:\n sleep                ${l.sleep}\n autorestart          ${l.autorestart}`);
    if (a[0] !== '-a') return erro('Usage: pmset <options>', 'Exemplo: sudo pmset -a sleep 0'); if (!c.root) return erro("'pmset' must be run as root...", 'Coloque sudo na frente.');
    const n = { ...l }; for (let i = 1; i < a.length; i += 2) { if (!Object.hasOwn(l, a[i]) || !/^\d+$/.test(a[i + 1] ?? '')) return erro('Usage: pmset <options>', 'Aqui dá para mudar sleep e autorestart.'); n[a[i]] = +a[i + 1]; } c.s.sono = n; return '';
  },
  ipconfig: (a, c) => a[0] === 'getifaddr' && a[1] === 'en0' ? S.ipDe(c.s) : erro('usage: ipconfig getifaddr en0'),
  ifconfig: (a, c) => tabela(`lo0: flags=8049<UP,LOOPBACK,RUNNING,MULTICAST> mtu 16384\n\tinet 127.0.0.1 netmask 0xff000000\nen0: flags=8863<UP,BROADCAST,SMART,RUNNING,SIMPLEX,MULTICAST> mtu 1500\n\tinet ${S.ipDe(c.s)} netmask 0xffffff00 broadcast 192.168.0.255\n\tstatus: active`),
  lsof: (a, c) => a[0]?.startsWith('-i') ? tabela(['COMMAND     PID  TYPE  NAME', ...S.portas(c.s).map(p => `${(p.caixa ? 'com.docke' : p.proc).slice(0, 9).padEnd(11)} ${p.caixa ? 1300 : 1204}  IPv4  TCP ${p.geral ? '*' : 'localhost'}:${p.porta} (LISTEN)`)].join('\n')) : erro('lsof: use lsof -i', 'Aqui o lsof mostra as portas abertas: lsof -i'),
  ps: (a, c) => /[aexA]/.test(a.join('')) ? tabela(['USER              PID  %CPU %MEM COMMAND', ...processos(c).map(([u, p, cpu, mem, cmd]) => `${u.padEnd(14)} ${String(p).padStart(6)} ${cpu.toFixed(1).padStart(5)} ${mem.toFixed(1).padStart(4)} ${cmd}`)].join('\n')) : tabela('  PID TTY           TIME CMD\n  731 ttys000    0:00.04 -zsh'),
  top: (a, c) => ({ saida: tabela([`Processes: ${processos(c).length + 380} total`, `PhysMem: ${(6 + usoVm(c) + (c.s.carregado ? S.achar(c.s.carregado).arquivo : 0)).toFixed(0)}G used of ${c.m.ram.gb}G`, '', cor(c, '7', '  PID  %CPU  COMMAND                 '), ...processos(c).toSorted((x, y) => y[2] - x[2]).map(([, p, cpu, , cmd]) => `${String(p).padStart(5)} ${cpu.toFixed(1).padStart(5)}  ${cmd.split(' ')[0].split('/').at(-1)}`)].join('\n')) }),
  id: (a, c) => c.root ? 'uid=0(root) gid=0(wheel) groups=0(wheel)' : `uid=501(${c.s.usuario}) gid=20(staff) groups=20(staff),80(admin)`, groups: () => 'staff everyone admin',
  poweroff: () => erro('zsh: command not found: poweroff', 'No Mac: sudo shutdown -h now', 127),
  softwareupdate: a => a[0] === '-l' ? [{ t: 'Software Update Tool\n\nFinding available software', ms: 900 }, { t: 'No new software available.' }] : erro('usage: softwareupdate -l'),
  fastfetch(a, c) {
    const logo = ["                    'c.", "                 ,xNMM.", "               .OMMMMo", "               lMM\"", "     .;loddo:.  .olloddol;.", "   cKMMMMMMMMMMNWMMMMMMMMMM0:", " .KMMMMMMMMMMMMMMMMMMMMMMMWd.", " XMMMMMMMMMMMMMMMMMMMMMMMX.", ";MMMMMMMMMMMMMMMMMMMMMMMM:", ":MMMMMMMMMMMMMMMMMMMMMMMM:", " .XMMMMMMMMMMMMMMMMMMMMMMk", "   kMMMMMMMMMMMMMMMMMMMMd", "    'ooc;,.   .,cooc,"], cores = ['32', '32', '32', '32', '33', '33', '31', '31', '31', '35', '35', '34', '34'];
    const d = [[c.s.usuario + '@' + c.s.host], ['-'.repeat(20)], ['OS', `macOS ${S.MACOS.versao} arm64`], ['Host', 'Mac mini'], ['Kernel', `Darwin ${S.MACOS.kernel}`], ['Shell', 'zsh 5.9'], ['Terminal', 'Apple Terminal'], ['CPU', `${chip(c.m)} (${c.m.cpu.nucleos})`], ['GPU', `${chip(c.m)} (${c.m.cpu.gpu})`], ['Memory', `${c.m.ram.gb} GiB, unificada`], ['Disk', `${S.totalGB(c.m).toFixed(0)} GiB, apfs`]];
    return tabela(logo.map((l, i) => cor(c, cores[i], l.padEnd(33)) + (d[i] ? d[i][1] ? `${cor(c, '1;33', d[i][0])}: ${d[i][1]}` : d[i][0] : '')).join('\n'));
  },
};
const PRECISA = { fastfetch: 'ficha', ollama: 'ollama', docker: 'docker', 'docker-compose': 'compose', nginx: 'nginx', wget: 'wget', tree: 'tree', htop: 'htop', sysbench: 'sysbench', uvx: 'uv' };
const oculto = (s, n) => n === 'instalar-brew' || (n === 'brew' && !noPath(s)) || (n === BREW && !temBrew(s)) || (PRECISA[n] && (!S.tem(s, PRECISA[n]) || (!/^docker/.test(n) && !noPath(s))));
export const temNoMac = (s, n, arquivo) => (Object.hasOwn(MAC, n) || COMUNS.has(n) || arquivo) && !oculto(s, n);
/** O comando do Mac, a recusa de um comando que só existe no Linux, ou undefined quando vale o comum. */
export function noMac(s, n, arquivo) {
  const nao = d => () => erro(`zsh: command not found: ${n}`, d, 127);
  if (n === 'instalar-ollama') return () => erro('ERROR: This script is intended to run on Linux only.', 'No Mac, instale com: brew install ollama');
  if (n !== 'instalar-brew' && oculto(s, n)) return nao(n === BREW || n === 'brew' ? temBrew(s) ? `O Homebrew está instalado, mas o terminal ainda não procura em /opt/homebrew. Rode: ${LINHA_BREW}` : `O Homebrew ainda não está neste Mac. Instale com: ${INSTALAR_BREW}` : S.tem(s, PRECISA[n]) ? `Está em /opt/homebrew, e o terminal ainda não procura lá. Rode: ${LINHA_BREW}` : /^docker/.test(n) ? 'Instale com: brew install --cask docker-desktop' : `Instale com: brew install ${FORMULA[PRECISA[n]] ?? PRECISA[n]}`);
  if (Object.hasOwn(MAC, n)) return MAC[n];
  return COMUNS.has(n) || arquivo ? undefined : nao(TROCA[n] ?? 'O comando help mostra o que funciona neste Mac.');
}
export const MANUAL_MAC = { 'Só no Mac': { brew: ['a loja de programas do terminal', 'brew install wget'], open: ['abre um aplicativo ou um endereço', 'open -a Docker'], sw_vers: ['mostra a versão do macOS', 'sw_vers'], system_profiler: ['mostra as peças', 'system_profiler SPHardwareDataType'], sysctl: ['mostra valores do kernel', 'sysctl hw.memsize'], vm_stat: ['mostra o uso da memória', 'vm_stat'], diskutil: ['mostra os discos', 'diskutil list'], pmset: ['controla o descanso do Mac', 'sudo pmset -a sleep 0'], ipconfig: ['mostra o endereço na rede', 'ipconfig getifaddr en0'], lsof: ['mostra as portas abertas', 'lsof -i'] } };

/** Os passos de cada objetivo do Mac. P, pagina e usarModelo vêm do roteiros.js. */
export function passosMac(s, m, missao, { P, pagina, usarModelo }) {
  const v = s.visto, x = MODELOS[missao.modelo], pronto = noPath(s), caixa = n => s.docker?.caixas.find(k => k.imagem === n && k.on), perfil = `${S.casa(s)}/.zprofile`;
  const base = [
    P('Conferir o Mac', 'Mostra o chip, os núcleos e a memória. No Mac a memória é uma só, dividida entre o processador e a GPU.', 'system_profiler SPHardwareDataType', v.perfil),
    P('Instalar o Homebrew', 'O macOS não tem um apt. O Homebrew é a loja do terminal que quase todo mundo usa. O curl baixa o instalador e o bash executa.', INSTALAR_BREW, temBrew(s)),
    P('Guardar o caminho do Homebrew', 'Os programas dele ficam em /opt/homebrew, onde o terminal não procura. Esta linha no .zprofile resolve para as próximas vezes.', `echo '${LINHA_BREW}' >> ~/.zprofile`, /brew shellenv/.test(s.arquivos[perfil] ?? '')),
    P('Usar o caminho agora', 'O .zprofile só é lido quando o terminal abre. O eval faz a mesma linha valer já.', LINHA_BREW, pronto),
  ], acordado = P('Não deixar o Mac dormir', 'Um servidor precisa ficar acordado. O autorestart religa o Mac quando a luz volta.', 'sudo pmset -a sleep 0 autorestart 1', s.sono?.sleep === 0);
  if (x) return [...base,
    P('Instalar o Ollama', 'Este vai direto no macOS, sem Docker. Um contêiner no Mac não enxerga a GPU, e o modelo rodaria só no processador.', 'brew install ollama', S.tem(s, 'ollama')),
    P('Ligar o Ollama', 'O brew services liga agora e de novo toda vez que você entrar na conta.', 'brew services start ollama', s.servicos.ollama?.on), ...usarModelo(s, x),
    P('Instalar o uv', 'Ele roda programas em Python em um canto separado, sem misturar com o Python do sistema.', 'brew install uv', S.tem(s, 'uv')),
    P('Dar uma tela de conversa', 'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama.', 'uvx --python 3.11 open-webui@latest serve', s.processos.some(p => p.app === 'chat')),
    pagina('Conversar pela tela', 'No Mac mini o navegador está na própria máquina, então localhost funciona.', 'http://localhost:8080', v['app-chat']), acordado];
  return [...base,
    P('Instalar o Docker Desktop', 'Contêineres são um recurso do Linux, e o Mac não é Linux. O Docker Desktop resolve isso com uma máquina virtual escondida. O --cask instala aplicativos com janela. Em empresas grandes ele é pago.', 'brew install --cask docker-desktop', app(s, 'Docker')),
    P('Tentar usar', 'Instalar não basta. Leia o erro: o comando existe, mas não acha ninguém do outro lado.', 'docker ps', s.servicos.docker?.on || s.historico.some(h => /^docker (ps|info|run)/.test(h))),
    P('Abrir o Docker Desktop', 'É ele que liga o Linux. Se você fechar o aplicativo, os contêineres param junto.', 'open -a Docker', s.servicos.docker?.on),
    P('Ver o Linux escondido', 'Este contêiner só diz em que sistema está. Compare com uname -a fora dele, que responde Darwin.', 'docker run --rm debian uname -a', s.historico.some(h => /docker run.*uname/.test(h))),
    P('Criar a pasta do site', 'Ela fica no Mac, na sua pasta pessoal.', 'mkdir -p ~/site', S.pasta(s, S.casa(s) + '/site')),
    P('Escrever a página', 'O > grava o texto no arquivo.', "echo '<h1>Direto do Mac mini</h1>' > ~/site/index.html", S.existe(s, S.casa(s) + '/site/index.html')),
    P('Subir o site', 'O -v mostra a pasta do Mac para o Linux do Docker, e o -p traz a porta 80 do contêiner para a 8080 do Mac.', 'docker run -d --name site -p 8080:80 -v ~/site:/usr/share/nginx/html --restart always nginx', caixa('nginx')),
    pagina('Abrir no navegador', 'O navegador está no próprio Mac, então localhost funciona.', 'http://localhost:8080', v.site), acordado];
}
