// Distribuições: nome, versão, gerenciador de pacotes, aparência e particularidades.
// Os logos vêm do neofetch e do fastfetch (MIT): veja THIRD-PARTY-NOTICES.txt.
import { diz } from '../../idioma.js';

const RPMFUSION =
  'https://mirrors.rpmfusion.org/nonfree/fedora/rpmfusion-nonfree-release-43.noarch.rpm';

export const DISTROS = {
  ubuntu: {
    nome: 'Ubuntu 24.04 LTS',
    curto: 'Ubuntu',
    resumo: diz(
      'O mais comum em servidores e tutoriais. Instala o driver da NVIDIA com um comando.',
    ),
    nivel: diz('Bom para começar'),
    versao: '24.04',
    kernel: '6.8.0-88-generic',
    ger: 'apt',
    liga: true,
    web: '/var/www/html',
    site: '/etc/nginx/sites-enabled/default',
    cor: '#e95420',
    nomes: {
      python: 'python3',
      boto3: 'python3-boto3',
      driver: 'nvidia-driver-580',
      docker: 'docker.io',
      compose: 'docker-compose-v2',
      steam: 'steam-installer',
      ficha: 'neofetch',
      firewall: 'ufw',
    },
    logo: [
      '            .-/+oossssoo+/-.',
      '        `:+ssssssssssssssssss+:`',
      '      -+ssssssssssssssssssyyssss+-',
      '    .ossssssssssssssssss dMMMNy sssso.',
      '   /sssssssssss hdmmNNmmyNMMMMh ssssss/',
      '  +sssssssss hm yd MMMMMMMNddddy sssssss+',
      '  +sssssssss hm yd MMMMMMMNddddy sssssss+',
      '   /sssssssssss hdmmNNmmyNMMMMh ssssss/',
      '    .ossssssssssssssssss dMMMNy sssso.',
      '      -+sssssssssssssssssyyyssss+-',
      '        `:+ssssssssssssssssss+:`',
      '            .-/+oossssoo+/-.',
    ],
  },
  debian: {
    nome: 'Debian 13',
    curto: 'Debian',
    resumo: diz(
      'Muda pouco e quase não quebra. Programas fechados, como o driver da NVIDIA, precisam ser liberados antes.',
    ),
    nivel: diz('Estável'),
    versao: '13',
    kernel: '6.12.57+deb13-amd64',
    ger: 'apt',
    liga: true,
    web: '/var/www/html',
    site: '/etc/nginx/sites-enabled/default',
    cor: '#d70a53',
    nomes: {
      python: 'python3',
      boto3: 'python3-boto3',
      'aws-cli': 'awscli',
      driver: 'nvidia-driver',
      docker: 'docker.io',
      compose: 'docker-compose',
      steam: 'steam-installer',
      ficha: 'fastfetch',
      firewall: 'ufw',
    },
    logo: [
      '       _,met$$$$$gg.',
      '    ,g$$$$$$$$$$$$$$$P.',
      '  ,g$$P"     """Y$$.".',
      " ,$$P'              `$$$.",
      "',$$P       ,ggs.     `$$b:",
      "`d$$'     ,$P\"'   .    $$$",
      " $$P      d$'     ,    $$P",
      " $$:      $$.   -    ,d$$'",
      " $$;      Y$b._   _,d$P'",
      ' Y$$.    `.`"Y$$$$P"\'',
      ' `$$b      "-.__',
      '  `Y$$b.',
    ],
  },
  fedora: {
    nome: 'Fedora 43',
    curto: 'Fedora',
    resumo: diz(
      'Programas sempre recentes e firewall ligado de fábrica. Usa dnf, da família do Red Hat das empresas.',
    ),
    nivel: diz('Atual'),
    versao: '43',
    kernel: '6.17.7-300.fc43',
    ger: 'dnf',
    liga: false,
    web: '/usr/share/nginx/html',
    site: '/etc/nginx/nginx.conf',
    cor: '#3c6eb4',
    firewalld: true,
    nomes: {
      python: 'python3',
      boto3: 'python3-boto3',
      'aws-cli': 'awscli2',
      vim: 'vim-enhanced',
      driver: 'akmod-nvidia',
      docker: 'moby-engine',
      compose: 'docker-compose',
      steam: 'steam',
      ficha: 'fastfetch',
      firewall: 'firewalld',
      postgresql: 'postgresql-server',
    },
    logo: [
      "             .',;::::;,'.",
      "         .';:cccccccccccc:;,.",
      '      .;cccccccccccccccccccccc;.',
      '    .:cccccccccccccccccccccccccc:.',
      '  .;ccccccccccccc;.:dddl:.;ccccccc;.',
      ' .:ccccccccccccc;OWMKOOXMWd;ccccccc:.',
      '.:ccccccccccccc;KMMc;cc;xMMc;ccccccc:.',
      ',cccccccccccccc;MMM.;cc;;WW:;cccccccc,',
      ':cccccccccccccc;MMM.;cccccccccccccccc:',
      ':ccccccc;oxOOOo;MMM000k.;cccccccccccc:',
    ],
  },
  arch: {
    nome: 'Arch Linux',
    curto: 'Arch',
    resumo: diz(
      'Vem quase vazio e você liga cada coisa. O melhor para entender como tudo se encaixa.',
    ),
    nivel: diz('Avançado'),
    versao: '',
    kernel: '6.17.9-arch1-1',
    ger: 'pacman',
    liga: false,
    web: '/usr/share/nginx/html',
    site: '/etc/nginx/nginx.conf',
    cor: '#1793d1',
    nomes: {
      boto3: 'python-boto3',
      'aws-cli': 'aws-cli-v2',
      driver: 'nvidia-open',
      docker: 'docker',
      compose: 'docker-compose',
      steam: 'steam',
      ficha: 'fastfetch',
      firewall: 'ufw',
      'openssh-server': 'openssh',
    },
    logo: [
      '                   -`',
      '                  .o+`',
      '                 `ooo/',
      '                `+oooo:',
      '               `+oooooo:',
      '               -+oooooo+:',
      '             `/:-:++oooo+:',
      '            `/++++/+++++++:',
      '           `/++++++++++++++:',
      '          `/+++ooooooooooooo/`',
      '         ./ooosssso++osssssso+`',
      '        .oossssso-````/ossssss+`',
    ],
  },
};

/**
 * O Rocky do cluster do zero. Fica fora de DISTROS para não aparecer no instalador dos outros
 * objetivos.
 */
export const ROCKY = {
  ...DISTROS.fedora,
  nome: 'Rocky Linux 9.7 (Blue Onyx)',
  curto: 'Rocky Linux',
  resumo: diz(
    'Uma cópia livre do Red Hat Enterprise Linux. Muda pouco e tem anos de suporte: por isso é tão comum em cluster.',
  ),
  nivel: diz('Servidor'),
  versao: '9.7',
  kernel: '5.14.0-611.5.1.el9_7.x86_64',
  cor: '#10b981',
  logo: [
    '        __wgliliiligw_,',
    '     _williiiiiiliilililw,',
    '   _%iiiiiilililiiiiiiiiiii_',
    ' .Qliiiililiiiiiiililililiilm.',
    ' _iiiiiliiiiiililiiiiiiiiiiliil,',
    '.lililiiilililiiiilililililiiiii,',
    '_liiiiiiliiiiiiiliiiiiF{iiiiiilili,',
    'jliililiiilililiiili@`  ~ililiiiiiL',
  ],
};

/**
 * O sistema do Mac mini. Fica fora de DISTROS porque não é Linux: não aparece no instalador nem na
 * nuvem.
 */
export const MACOS = {
  nome: 'macOS 27',
  curto: 'macOS',
  versao: '27.0',
  kernel: '27.0.0',
  ger: 'brew',
  liga: false,
  web: '/opt/homebrew/var/www',
  site: '/opt/homebrew/etc/nginx/nginx.conf',
  cor: '#8e8e93',
  nomes: { python: 'python3', docker: '--cask docker-desktop', ficha: 'fastfetch' },
  logo: [],
};

/** Marca e nome do processador, como o sistema mostra. */
export const nomeCpu = m =>
  m.cpu.arm
    ? m.cpu.nome
    : (m.cpu.marca === 'Apple' ? '' : (m.cpu.marca ?? 'AMD') + ' ') + m.cpu.nome;

export const linhasCpu = m => m.cpu.linhas ?? m.cpu.nucleos * 2;

export const distro = s =>
  s.distro === 'macos'
    ? MACOS
    : s.distro === 'rocky'
      ? ROCKY
      : (DISTROS[s.distro] ?? DISTROS.ubuntu);

/**
 * Ubuntu e Fedora aparecem como na janela de terminal do desktop; Debian, Arch e a nuvem, como em
 * um login de console. É daí que vem o traço de -bash.
 */
export const janela = s => !s.vm && ['ubuntu', 'fedora'].includes(s.distro);
export const shell = s => (s.distro === 'macos' ? 'zsh' : s.caixa || janela(s) ? 'bash' : '-bash');

export const PAGINA = d =>
  `<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and working on ${d.curto}.</p>\n</body>\n</html>\n`;

export const PACOTE_EXTERNO = { [RPMFUSION]: 'rpmfusion' };
export const LINK_RPMFUSION = RPMFUSION;
