// Gerenciadores de pacotes: apt, dnf, pacman, snap e companhia.
import { diz } from '../../idioma.js';
import { gpus } from '../../regras/montagem.js';
import {
  REINICIAR,
  depoisDeInstalar,
  naoExiste,
  procurar,
  removerPacotes,
  resolver,
  so,
  soApt,
} from '../instalacao.js';
import { instalaCom } from '../nucleo.js';
import * as S from '../sistema.js';
import { DICA_SUDO, cor, erro, opcoes, tabela } from './apoio.js';

export const GERENCIADORES = {
  apt: soApt((a, c) => {
    const { s } = c;
    const [sub, ...nomes] = opcoes(a, 'o').r;
    if (sub === 'search') {
      return procurar(c, nomes[0])
        .map(n => `${cor(c, '32', n)}/stable amd64`)
        .join('\n');
    }
    if (sub === 'list') {
      return s.pacotes.map(k => `${S.nomePacote(s, k)}/now [installed]`).join('\n');
    }
    if (sub === 'show') {
      const k = S.chavePacote(s, nomes[0]);
      return k
        ? `Package: ${nomes[0]}\nDownload-Size: ${S.PACOTES[k].mb} MB\nInstalled: ${S.tem(s, k) ? 'yes' : 'no'}`
        : erro('E: No packages found');
    }
    if (
      ![
        'update',
        'upgrade',
        'full-upgrade',
        'dist-upgrade',
        'install',
        'remove',
        'purge',
        'autoremove',
        'clean',
      ].includes(sub)
    ) {
      return erro(
        `E: Invalid operation ${sub ?? ''}`,
        diz('Os mais usados são apt update, apt upgrade, apt install e apt remove.'),
        100,
      );
    }
    if (!c.root) {
      return erro(
        `E: Could not open lock file ${sub === 'update' ? '/var/lib/apt/lists/lock' : '/var/lib/dpkg/lock-frontend'} - open (13: Permission denied)`,
        diz('Instalar programas muda o sistema inteiro, então precisa de sudo na frente.'),
        100,
      );
    }
    if (sub === 'update') {
      s.apt = true;
      const extras = Object.keys(s.arquivos)
        .filter(p => /^\/etc\/apt\/sources\.list\.d\/.+\.list$/.test(p))
        .map(p => s.arquivos[p] ?? '');
      const semChave = extras.find(t =>
        /signed-by=/.test(t) ? !S.existe(s, t.match(/signed-by=([^\]\s]+)/)[1]) : t.trim(),
      );
      if (semChave !== undefined) {
        return erro(
          "W: GPG error: https://nvidia.github.io/libnvidia-container/stable/deb/amd64 InRelease: The following signatures couldn't be verified because the public key is not available: NO_PUBKEY DDCAE044F796ECB0\nE: The repository is not signed.",
          diz(
            'Falta a chave que prova que os pacotes são mesmo da NVIDIA, ou a linha do repositório não diz onde ela está.',
          ),
          100,
        );
      }
      s.fontes = [s.arquivos['/etc/apt/sources.list'] ?? '', ...extras].join('\n');
      const u = s.distro === 'ubuntu';
      const b = u
        ? 'http://archive.ubuntu.com/ubuntu noble'
        : 'http://deb.debian.org/debian trixie';
      return [
        { t: `Hit:1 ${b} InRelease`, ms: 300 },
        { t: `Get:2 ${b}-updates InRelease [126 kB]`, ms: 400 },
        {
          t: `Get:3 ${u ? 'http://security.ubuntu.com/ubuntu noble' : 'http://security.debian.org/debian-security trixie'}-security InRelease [126 kB]`,
          ms: 500,
        },
        {
          t: 'Reading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.',
        },
      ];
    }
    if (sub === 'clean' || sub === 'autoremove') {
      return '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.';
    }
    if (/upgrade/.test(sub)) {
      return [
        { t: 'Reading package lists... Done', ms: 300 },
        { t: 'Calculating upgrade... Done', ms: 500 },
        { t: '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.' },
      ];
    }
    if (!nomes.length) {
      return erro(diz('E: faltou o nome do pacote'), diz('Exemplo: sudo apt install nginx'), 100);
    }
    if (sub !== 'install') {
      return (
        removerPacotes(c, nomes, n => `E: Unable to locate package ${n}`) ??
        nomes.map(n => `Removing ${n} ...`).join('\n')
      );
    }
    const r = resolver(c, nomes, n => `E: Unable to locate package ${n}`);
    if (r.erro) return r;
    if (!r.novos.length) {
      return `${nomes[0]} is already the newest version.\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.`;
    }
    const mb = r.novos.reduce((t, k) => t + S.PACOTES[k].mb, 0);
    const dica = depoisDeInstalar(c, r.novos);
    const n = r.novos.map(k => S.nomePacote(s, k));
    return {
      saida: [
        { t: 'Reading package lists... Done', ms: 250 },
        { t: 'Building dependency tree... Done', ms: 250 },
        {
          t: `The following NEW packages will be installed:\n  ${n.join(' ')}\n0 upgraded, ${n.length} newly installed, 0 to remove and 0 not upgraded.\nNeed to get ${mb.toFixed(1)} MB of archives.`,
          ms: 300,
        },
        ...(a.some(x => /^-y|^--yes/.test(x))
          ? []
          : [{ t: 'Do you want to continue? [Y/n] Y', ms: 500 }]),
        ...n.flatMap(x => [
          { t: `Unpacking ${x} ...`, ms: 300 + Math.min(1200, mb * 4) },
          { t: `Setting up ${x} ...`, ms: 400 },
        ]),
        ...(r.novos.includes('driver')
          ? [{ t: 'update-initramfs: Generating /boot/initrd.img', ms: 600 }]
          : []),
      ],
      dica,
    };
  }),
  snap(a, c) {
    if (c.s.distro !== 'ubuntu') return naoExiste(c, 'snap', diz('O snap é a loja do Ubuntu.'));
    if (a[0] === 'list') {
      return `Name     Version  Publisher\n${S.tem(c.s, 'aws-cli') ? 'aws-cli  2.32.9   aws' : ''}`;
    }
    if (a[0] !== 'install') {
      return erro(
        `error: unknown command "${a[0] ?? ''}"`,
        diz('Aqui o snap instala o comando da AWS: sudo snap install aws-cli --classic'),
      );
    }
    const n = a.slice(1).find(x => x[0] !== '-');
    if (n !== 'aws-cli') {
      return erro(
        `error: snap "${n ?? ''}" not found`,
        diz('Neste simulador o snap só tem o aws-cli. O resto vem pelo apt.'),
      );
    }
    if (!c.root) return erro('error: access denied (try with sudo)', DICA_SUDO);
    if (!a.includes('--classic')) {
      return erro(
        'error: This revision of snap "aws-cli" was published using classic confinement and thus may perform\n       arbitrary system changes outside of the security sandbox that snaps are usually confined to,\n       which may put your system at risk.',
        diz('Este programa precisa mexer nos seus arquivos. Se confia nele, acrescente --classic.'),
      );
    }
    S.instalarPacote(c.s, 'aws-cli');
    return [
      { t: 'Download snap "aws-cli"', ms: 900 },
      { t: 'aws-cli (v2/stable) 2.32.9 from Amazon Web Services (aws✓) installed' },
    ];
  },
  dpkg: soApt((a, c) => {
    if (a[0] === '-l') return c.s.pacotes.map(k => `ii  ${S.nomePacote(c.s, k)}`).join('\n');
    if (a[0] === '--add-architecture') {
      return c.root
        ? ''
        : erro('dpkg: error: requested operation requires superuser privilege', DICA_SUDO);
    }
    return erro(
      'dpkg: error: need an action option',
      diz('Para instalar programas, use apt install.'),
      2,
    );
  }),
  'ubuntu-drivers'(a, c) {
    if (c.s.distro !== 'ubuntu') {
      return naoExiste(
        c,
        'ubuntu-drivers',
        diz`Esse atalho só existe no Ubuntu. Aqui: ${instalaCom(c.s, 'driver')}`,
      );
    }
    const tem = gpus(c.m).some(g => !g.amd);
    if (!tem) {
      return erro(
        'No drivers found for installation.',
        gpus(c.m).length
          ? diz('Placas AMD não precisam: o driver delas já vem no Linux.')
          : diz('Não há placa de vídeo NVIDIA nesta máquina.'),
      );
    }
    if (a[0] === 'list' || a[0] === 'devices') {
      return 'nvidia-driver-580, (kernel modules provided by linux-modules-nvidia-580-generic)';
    }
    if (!['install', 'autoinstall'].includes(a[0])) {
      return tabela(
        'Usage: ubuntu-drivers [OPTIONS] COMMAND\n\n  devices  Show all devices which need drivers\n  install  Install a driver',
      );
    }
    return c.s.driver
      ? 'All the available drivers are already installed.'
      : GERENCIADORES.apt(['install', '-y', 'nvidia-driver-580'], c);
  },
  dnf: so('dnf', (a, c) => {
    const { s } = c;
    const [sub, ...nomes] = opcoes(a).r;
    if (sub === 'search') {
      return procurar(c, nomes[0])
        .map(n => `${n}.x86_64`)
        .join('\n');
    }
    if (sub === 'list') return s.pacotes.map(k => S.nomePacote(s, k) + '.x86_64').join('\n');
    if (!['install', 'remove', 'upgrade', 'update', 'check-update', 'autoremove'].includes(sub)) {
      return erro(
        `Unknown argument "${sub ?? ''}" for command "dnf5".`,
        diz('Os mais usados são dnf install, dnf remove e dnf upgrade.'),
        2,
      );
    }
    if (sub === 'check-update') return '';
    if (!c.root) {
      return erro(
        'The requested operation requires superuser privileges. Please log in as a user with elevated rights, or use the "--assumeno" or "--downloadonly" options to run the command without modifying the system state.',
        DICA_SUDO,
      );
    }
    if (sub === 'upgrade' || sub === 'update' || sub === 'autoremove') {
      return [
        { t: 'Updating and loading repositories:', ms: 600 },
        { t: 'Repositories loaded.\nNothing to do.' },
      ];
    }
    if (nomes[0] === S.LINK_RPMFUSION) {
      s.rpmfusion = true;
      return [
        { t: 'Updating and loading repositories:', ms: 500 },
        { t: 'Installing: rpmfusion-nonfree-release   noarch   43-1', ms: 600 },
        { t: 'Complete!' },
      ];
    }
    if (!nomes.length) {
      return erro('Missing positional argument "specs"', diz('Exemplo: sudo dnf install nginx'), 2);
    }
    const falta = n => `Failed to resolve the transaction:\nNo match for argument: ${n}`;
    if (sub === 'remove') {
      return (
        removerPacotes(c, nomes, falta) ??
        nomes.map(n => `Removing ${n}`).join('\n') + '\nComplete!'
      );
    }
    const r = resolver(c, nomes, falta);
    if (r.erro) return r;
    if (!r.novos.length) return `Package "${nomes[0]}" is already installed.\nNothing to do.`;
    const dica = depoisDeInstalar(c, r.novos);
    const n = r.novos.map(k => S.nomePacote(s, k));
    const mb = r.novos.reduce((t, k) => t + S.PACOTES[k].mb, 0);
    return {
      saida: [
        { t: 'Updating and loading repositories:', ms: 400 },
        { t: 'Repositories loaded.', ms: 200 },
        {
          t: `Package           Arch    Repository   Size\nInstalling:\n${r.novos.map(k => ` ${S.nomePacote(s, k).padEnd(17)}x86_64  ${['driver', 'steam'].includes(k) ? 'rpmfusion' : s.distro === 'rocky' ? 'appstream' : 'fedora'}     ${S.PACOTES[k].mb} MiB`).join('\n')}`,
          c: 'tabela',
          ms: 400,
        },
        ...n.map((x, i) => ({
          t: `[${i + 1}/${n.length}] Installing ${x}`,
          ms: 500 + Math.min(1500, mb * 4),
        })),
        { t: 'Complete!' },
      ],
      dica: r.novos.includes('driver')
        ? diz(
            'O akmod compila o driver para o seu kernel. Espere uns 5 minutos na vida real, e depois reinicie: sudo reboot',
          )
        : dica,
    };
  }),
  pacman: so('pacman', (a, c) => {
    const { s } = c;
    const o = opcoes(a);
    const S1 = o.f.includes('S');
    const nomes = o.r;
    if (o.f.includes('Q')) return s.pacotes.map(k => S.nomePacote(s, k)).join('\n');
    if (S1 && o.f.includes('s')) {
      return procurar(c, nomes[0])
        .map(n => `extra/${n}`)
        .join('\n');
    }
    if (!S1 && !o.f.includes('R')) {
      return erro(
        'error: no operation specified (use -h for help)',
        diz('O pacman usa letras: -S instala, -Sy atualiza a lista, -R remove, -Ss procura.'),
      );
    }
    if (!c.root) {
      return erro('error: you cannot perform this operation unless you are root.', DICA_SUDO);
    }
    const falta = n => `error: target not found: ${n}`;
    if (!S1) {
      return removerPacotes(c, nomes, falta) ?? nomes.map(n => `removing ${n}...`).join('\n');
    }
    const saida = [];
    if (o.f.includes('y')) {
      s.apt = true;
      s.fontes = s.arquivos['/etc/pacman.conf'];
      const multi = /^\[multilib\]/m.test(s.fontes);
      saida.push(
        { t: ':: Synchronizing package databases...', ms: 300 },
        {
          t: ` core downloading...\n extra downloading...${multi ? '\n multilib downloading...' : ''}`,
          ms: 600,
        },
      );
    }
    if (o.f.includes('u')) {
      saida.push({ t: ':: Starting full system upgrade...\n there is nothing to do', ms: 300 });
    }
    if (!nomes.length) {
      return saida.length ? saida : erro('error: no targets specified (use -h for help)');
    }
    const r = resolver(c, nomes, falta);
    if (r.erro) return { ...r, saida };
    if (!r.novos.length) return `warning: ${nomes[0]} is up to date -- skipping`;
    const dica = depoisDeInstalar(c, r.novos);
    const n = r.novos.map(k => S.nomePacote(s, k));
    const mb = r.novos.reduce((t, k) => t + S.PACOTES[k].mb, 0);
    return {
      saida: [
        ...saida,
        {
          t: `resolving dependencies...\nlooking for conflicting packages...\n\nPackages (${n.length}) ${n.join('  ')}\n\nTotal Download Size:  ${mb.toFixed(2)} MiB`,
          ms: 500,
        },
        ...(o.l.noconfirm ? [] : [{ t: ':: Proceed with installation? [Y/n] Y', ms: 400 }]),
        ...n.map((x, i) => ({
          t: `(${i + 1}/${n.length}) installing ${x}`,
          ms: 500 + Math.min(1500, mb * 4),
        })),
      ],
      dica,
    };
  }),
  steam(a, c) {
    if (c.root) {
      return erro(
        'Error: Do not run Steam as root!',
        diz('A Steam roda com o seu usuário comum, sem sudo.'),
      );
    }
    const g = gpus(c.m)[0];
    if (g && !g.amd && !c.s.driverAtivo) {
      return erro(
        'glXChooseVisual failed\nError: Could not find required OpenGL entry point',
        c.s.driver
          ? REINICIAR
          : diz`A placa de vídeo está sem driver. Instale com: ${c.s.distro === 'ubuntu' ? 'sudo ubuntu-drivers install' : instalaCom(c.s, 'driver')}`,
      );
    }
    c.s.visto.jogo = true;
    c.acao = { tipo: 'jogar' };
    return [
      { t: 'Steam runtime environment up-to-date!', ms: 500 },
      { t: diz('Abrindo o jogo...'), ms: 500 },
    ];
  },
};
