// Warewulf: do rack apagado aos workers no ar. Comandos do guia do OpenHPC 3 para Rocky 9.
import { diz } from '../idioma.js';
import { DICA_SUDO, erro, tabela } from '../linux/comandos/apoio.js';
import { SISTEMA } from '../linux/comandos/sistema.js';
import * as S from '../linux/sistema.js';
import { colunas } from './kubernetes.js';
import { IP, MACS, NOS, abrirNomes, manda, novoNo } from './nos.js';
import { SLURM } from './slurm.js';

export const REPO =
  'http://repos.openhpc.community/OpenHPC/3/EL_9/x86_64/ohpc-release-3-1.el9.x86_64.rpm';
export const PLACA = 'enp0s31f6';
export const WWCONF = '/etc/warewulf/warewulf.conf';
export const CHAVE = '/etc/munge/munge.key';
export const CHRONY = '/opt/ohpc/pub/examples/chrony.conf.ww';
export const IMAGEM = 'ghcr.io/warewulf/warewulf-rockylinux:9';

const conf = (ip, rede, dhcp) =>
  `ipaddr: ${ip}\nnetmask: 255.255.255.0\nnetwork: ${rede}\nwarewulf:\n  port: 9873\n  secure: false\ndhcp:\n  enabled: true\n${dhcp}  systemd name: dhcpd\ntftp:\n  enabled: true\n  systemd name: tftp\nnfs:\n  enabled: true\n  export paths:\n  - path: /home\n    export options: rw,sync\n  - path: /opt\n    export options: ro,sync,no_root_squash\n`;

export const CONF_WW = conf('10.10.10.1', '10.10.10.0', '  template: static\n');

const NO_MASTER = [
  'ohpc-base',
  'warewulf-ohpc',
  'ohpc-slurm-server',
  'hwloc-ohpc',
  'dnf-plugins-core',
  'gnu15-compilers-ohpc',
  'openmpi5-pmix-gnu15-ohpc',
];

export const NA_IMAGEM = ['ohpc-base-compute', 'ohpc-slurm-client', 'chrony', 'lmod-ohpc'];

export const novoWw = () => ({
  repo: false,
  crb: false,
  pacotes: [],
  ip: null,
  ipNovo: null,
  imagens: {},
  overlays: {},
  perfis: { default: {} },
  nos: {},
  dhcp: [],
  chave: false,
  tentou: [],
});

const instalando = l => [
  { t: 'Dependencies resolved.', ms: 500 },
  ...l.map(n => ({ t: `  Installing       : ${n}`, ms: 550 })),
  { t: 'Complete!' },
];

export function dnfWw(a, c) {
  const { s } = c;
  const w = s.cluster.ww;
  const nomes = a.filter(x => x[0] !== '-' && x !== 'install');
  const nossos = nomes.filter(n => NO_MASTER.includes(n) || NA_IMAGEM.includes(n));
  if (a.includes('config-manager')) {
    if (!c.root) {
      return erro('Error: This command has to be run with superuser privileges.', DICA_SUDO);
    }
    if (a.at(-1) !== 'crb') {
      return erro(
        `Error: No matching repo to modify: ${a.at(-1)}.`,
        diz('Exemplo: sudo dnf config-manager --set-enabled crb'),
      );
    }
    w.crb = true;
    return '';
  }
  if (
    !a.includes('install') ||
    (!nossos.length && nomes[0] !== REPO && !/openhpc/i.test(nomes[0] ?? ''))
  ) {
    return SISTEMA.dnf(a, c);
  }
  if (!c.root) {
    return erro(
      'Error: This command has to be run with superuser privileges (under the root user on most systems).',
      DICA_SUDO,
    );
  }
  if (nomes[0] === REPO) {
    w.repo = true;
    return instalando(['epel-release', 'ohpc-release-3-1.el9.x86_64']);
  }
  const ruim = nomes.find(n => !NO_MASTER.includes(n));
  if (!nossos.length || !w.repo || ruim) {
    return erro(
      `Error: Unable to find a match: ${ruim ?? nomes.join(' ')}`,
      !w.repo
        ? diz('Esses pacotes são do OpenHPC. Some antes o repositório dele, com o ohpc-release.')
        : NA_IMAGEM.includes(ruim)
          ? diz('Esse é para os workers: instale dentro da imagem, com wwctl image exec.')
          : diz`Aqui há: ${NO_MASTER.join(', ')}.`,
    );
  }
  if (!w.crb && nomes.some(n => n !== 'dnf-plugins-core')) {
    return erro(
      'Error:\n Problem: nothing provides libhwloc.so.15()(64bit) needed by the requested packages',
      diz(
        'Faltam peças que moram no repositório crb, desligado de fábrica: sudo dnf config-manager --set-enabled crb',
      ),
    );
  }
  const novos = nomes.filter(n => !w.pacotes.includes(n));
  if (!novos.length) return 'Nothing to do.\nComplete!';
  w.pacotes.push(...novos);
  const parado = () => ({ on: false, auto: false });
  if (novos.includes('ohpc-base')) {
    S.criarPasta(s, S.pai(CHRONY));
    s.arquivos[CHRONY] = '{{if .Tags.ntpserver}}server {{.Tags.ntpserver}} iburst{{end}}\n';
  }
  if (novos.includes('warewulf-ohpc')) {
    S.criarPasta(s, S.pai(WWCONF));
    s.arquivos[WWCONF] = conf(
      '192.168.200.1',
      '192.168.200.0',
      '  template: default\n  range start: 192.168.200.50\n  range end: 192.168.200.99\n',
    );
    s.servicos.warewulfd = parado();
  }
  if (novos.includes('ohpc-slurm-server')) {
    for (const p of ['/etc/slurm', '/etc/munge']) S.criarPasta(s, p);
    s.arquivos['/etc/slurm/slurm.conf.ohpc'] = SLURM;
    s.arquivos[CHAVE] = diz('(1024 bytes aleatorios)\n');
    s.perm[CHAVE] = '400';
    s.donos['/etc/munge'] = 'munge';
    s.pacotes.push('slurm');
    s.servicos.munge = parado();
    s.servicos.slurmctld = parado();
  }
  if (novos.includes('openmpi5-pmix-gnu15-ohpc')) s.pacotes.push('mpi');
  return instalando(novos);
}

/** Um comando dentro da imagem dos workers. */
function naImagem(img, cmd) {
  const nomes = cmd.slice(1).filter(x => x[0] !== '-' && !['install', 'enable'].includes(x));
  if (cmd[0] === 'dnf' && cmd.includes('install')) {
    if (nomes[0] === REPO) {
      img.repo = true;
      return { saida: instalando(['epel-release', 'ohpc-release-3-1.el9.x86_64']) };
    }
    const ruim = nomes.find(n => !NA_IMAGEM.includes(n) || (!img.repo && n !== 'chrony'));
    if (ruim || !nomes.length) {
      return erro(
        `Error: Unable to find a match: ${ruim ?? ''}`,
        !img.repo
          ? diz(
              'A imagem é outro Linux, com a própria lista de programas. O repositório do OpenHPC precisa entrar nela também.',
            )
          : diz`Na imagem cabem: ${NA_IMAGEM.join(', ')}.`,
      );
    }
    img.pacotes = [...new Set([...img.pacotes, ...nomes])];
    return { saida: instalando(nomes) };
  }
  if (cmd[0] === 'systemctl' && cmd[1] === 'enable') {
    const de = { slurmd: 'ohpc-slurm-client', munge: 'ohpc-slurm-client', chronyd: 'chrony' };
    const ruim = nomes.find(n => !img.pacotes.includes(de[n]));
    if (ruim || !nomes.length) {
      return erro(
        `Failed to enable unit: Unit file ${ruim ?? ''}.service does not exist.`,
        de[ruim] && diz`Falta instalar ${de[ruim]} na imagem.`,
      );
    }
    img.servicos = [...new Set([...img.servicos, ...nomes])];
    return {
      saida: nomes.map(n => ({
        t: `Created symlink /etc/systemd/system/multi-user.target.wants/${n}.service → /usr/lib/systemd/system/${n}.service.`,
      })),
    };
  }
  return erro(
    diz`${cmd[0] ?? 'bash'}: fora do simulador`,
    diz('Dentro da imagem, aqui funcionam dnf install e systemctl enable.'),
  );
}

export function wwctl(a, c) {
  const { s } = c;
  const w = s.cluster.ww;
  if (!w?.pacotes.includes('warewulf-ohpc')) {
    return erro(
      'wwctl: command not found',
      w
        ? diz('Falta instalar: sudo dnf -y install warewulf-ohpc')
        : diz(
            'Neste objetivo a imagem dos workers já vem pronta. Para fazer essa parte, jogue Cluster do zero.',
          ),
      127,
    );
  }
  if (manda(c)) return manda(c);
  if (!c.root) return erro('ERROR  : open /etc/warewulf/nodes.conf: permission denied', DICA_SUDO);
  const val = n => {
    const i = a.findIndex(x => x === n || x.startsWith(n + '='));
    return i < 0 ? undefined : a[i].includes('=') ? a[i].slice(n.length + 1) : a[i + 1];
  };
  const COM_VALOR = [
    '--image',
    '--container',
    '--profile',
    '--netname',
    '--ipaddr',
    '--hwaddr',
    '--system-overlays',
    '--runtime-overlays',
    '--tagadd',
    '--comment',
    '--netmask',
    '--netdev',
  ];
  const [o, verbo, ...r] = a.filter((x, i) => x[0] !== '-' && !COM_VALOR.includes(a[i - 1]));
  const obj = o === 'container' ? 'image' : o;
  if (!s.servicos.warewulfd.on) {
    return erro(
      'ERROR  : failed to reload warewulf daemon: warewulfd is not running',
      diz('Ligue antes: sudo systemctl enable --now warewulfd'),
    );
  }
  if (obj === 'configure') {
    const t = s.arquivos[WWCONF] ?? '';
    const ip = t.match(/^ipaddr:\s*(\S+)/m)?.[1];
    const rede = t.match(/^network:\s*(\S+)/m)?.[1];
    if (ip !== w.ip || rede !== '10.10.10.0') {
      return erro(
        `ERROR  : dhcpd: No subnet declaration for ${PLACA} (${w.ip ?? 'no IPv4 addresses'}).`,
        w.ip
          ? diz`O ${WWCONF} ainda diz ${ip}, rede ${rede}. Ele precisa do endereço do master: 10.10.10.1, na rede 10.10.10.0.`
          : diz('A placa de rede do cluster ainda não tem o endereço fixo.'),
      );
    }
    w.dhcp = Object.keys(w.nos);
    w.pronto = true;
    for (const n of ['dhcpd', 'tftp', 'nfs-server']) s.servicos[n] = { on: true, auto: true };
    s.arquivos['/etc/hosts'] =
      diz`127.0.0.1 localhost\n# do Warewulf: nao edite daqui para baixo\n10.10.10.1 ${s.host} warewulf\n${w.dhcp.map(n => `${IP(n)} ${n}\n`).join('')}`;
    return {
      saida: [
        'Building overlay for the server: host',
        'Enabling and restarting the DHCP services',
        'Enabling and restarting the TFTP services',
        'Enabling and restarting the NFS services',
      ].map(x => ({ t: x, ms: 350 })),
    };
  }
  if (obj === 'image') {
    const img = w.imagens[r[0]];
    if (verbo === 'import') {
      const nome = r[1] ?? 'warewulf-rockylinux';
      if (r[0] !== 'docker://' + IMAGEM) {
        return erro(
          `ERROR  : could not import image: ${r[0] ?? ''}: not found`,
          diz`A imagem precisa ser feita para o Warewulf, com kernel dentro: docker://${IMAGEM}`,
        );
      }
      w.imagens[nome] ??= { repo: false, pacotes: [], servicos: [] };
      return {
        saida: [
          { barra: 'Copying image', gb: 0.9, ms: 2200 },
          {
            t: `Updating the image's /etc/resolv.conf\nBuilding image: ${nome}\nCreated image for ${nome}`,
            ms: 500,
          },
        ],
      };
    }
    if (verbo === 'list') {
      return tabela(['IMAGE NAME', '----------', ...Object.keys(w.imagens)].join('\n'));
    }
    if (!img) {
      return erro(
        `ERROR  : image does not exist: ${r[0] ?? ''}`,
        diz('Veja as que existem com sudo wwctl image list.'),
      );
    }
    if (verbo === 'build') return `Building image: ${r[0]}\nCreated image for ${r[0]}`;
    if (verbo === 'exec') {
      let cmd = a.slice(a.indexOf(r[0]) + 1).filter((x, i) => x !== '--' || i);
      if (/bash$|\bsh$/.test(cmd[0] ?? '') && cmd[1] === '-c') cmd = (cmd[2] ?? '').split(/\s+/);
      const x = naImagem(img, cmd);
      return x.erro
        ? x
        : { saida: [...x.saida, { t: `Rebuilding image...\nCreated image for ${r[0]}`, ms: 700 }] };
    }
    return erro(
      `ERROR  : unknown command "${verbo ?? ''}" for "wwctl image"`,
      diz('Aqui funcionam import, exec, build e list.'),
    );
  }
  if (obj === 'overlay') {
    const l = w.overlays[r[0]];
    if (verbo === 'create') {
      if (!r[0]) return erro('ERROR  : accepts 1 arg(s), received 0');
      w.overlays[r[0]] ??= [];
      return `Created new overlay ${r[0]}`;
    }
    if (verbo === 'import') {
      if (!l) {
        return erro(
          `ERROR  : overlay does not exist: ${r[0] ?? ''}`,
          diz('Crie antes: sudo wwctl overlay create nodeconfig'),
        );
      }
      if (s.arquivos[r[1]] == null) {
        return erro(`ERROR  : stat ${r[1] ?? ''}: no such file or directory`);
      }
      if (!l.includes(r[1])) l.push(r[1]);
      return '';
    }
    if (verbo === 'build') {
      const usa = n =>
        (w.perfis[w.nos[n].perfil]?.overlays ?? []).flatMap(x => w.overlays[x] ?? []);
      for (const n of Object.keys(w.nos)) w.nos[n].arquivos = usa(n);
      return {
        saida: Object.keys(w.nos).map(n => ({
          t: `Building system overlay image for ${n}\nBuilding runtime overlay image for ${n}`,
          ms: 200,
        })),
      };
    }
    if (verbo === 'list') {
      return tabela(
        [
          'OVERLAY NAME   FILES/DIRS',
          ...Object.entries(w.overlays).map(([n, x]) => n.padEnd(15) + x.length),
        ].join('\n'),
      );
    }
    return erro(
      `ERROR  : unknown command "${verbo ?? ''}" for "wwctl overlay"`,
      diz('Aqui funcionam create, import, build e list.'),
    );
  }
  if (obj === 'profile') {
    if (verbo === 'list') return tabela(['PROFILE NAME', ...Object.keys(w.perfis)].join('\n'));
    if (verbo === 'add' && r[0]) {
      w.perfis[r[0]] ??= {};
      return '';
    }
    if (verbo !== 'set' || !w.perfis[r[0]]) {
      return erro(
        verbo === 'set'
          ? `ERROR  : no profile found: ${r[0] ?? ''}`
          : `ERROR  : unknown command "${verbo ?? ''}" for "wwctl profile"`,
        diz('Aqui funcionam add, set e list.'),
      );
    }
    const x = val('--system-overlays')?.split(',');
    const falta = x?.find(n => !w.overlays[n]);
    if (falta) {
      return erro(
        `ERROR  : overlay does not exist: ${falta}`,
        diz('Crie antes com wwctl overlay create.'),
      );
    }
    if (x) w.perfis[r[0]].overlays = x;
    if (val('--tagadd')) w.perfis[r[0]].hora = /^ntpserver=10\.10\.10\.1$/.test(val('--tagadd'));
    return '';
  }
  if (obj === 'node') {
    const nomes = abrirNomes(r[0] ?? '');
    if (verbo === 'list') {
      return colunas([
        ['NODE', 'NETWORK', 'HWADDR', 'IPADDR', 'IMAGE', 'PROFILES'],
        ...Object.entries(w.nos).map(([n, x]) => [n, 'default', x.mac, IP(n), x.imagem, x.perfil]),
      ]);
    }
    if (verbo === 'delete') {
      const x = nomes.find(n => !w.nos[n]);
      if (x || !nomes.length) return erro(`ERROR  : node not found: ${x ?? ''}`);
      for (const n of nomes) delete w.nos[n];
      return '';
    }
    if (verbo !== 'add') {
      return erro(
        `ERROR  : unknown command "${verbo ?? ''}" for "wwctl node"`,
        diz('Aqui funcionam add, list e delete.'),
      );
    }
    const n = r[0];
    const mac = (val('--hwaddr') ?? '').toLowerCase();
    const imagem = val('--image') ?? val('--container');
    const perfil = val('--profile') ?? 'default';
    if (!NOS.includes(n)) {
      return erro(
        `ERROR  : invalid node name: ${n ?? ''}`,
        diz('Neste laboratório os workers são c1, c2, c3 e c4.'),
      );
    }
    if (w.nos[n]) {
      return erro(
        `ERROR  : node already exists: ${n}`,
        diz`Para refazer: sudo wwctl node delete ${n}`,
      );
    }
    if (!/^([\da-f]{2}:){5}[\da-f]{2}$/.test(mac)) {
      return erro(
        `ERROR  : invalid hardware address: ${mac || diz('(vazio)')}`,
        diz('É o MAC que você anotou na BIOS.'),
      );
    }
    if (Object.values(w.nos).some(x => x.mac === mac)) {
      return erro(
        `ERROR  : hardware address already in use: ${mac}`,
        diz('Cada worker tem o seu MAC.'),
      );
    }
    if (val('--ipaddr') !== IP(n)) {
      return erro(
        `ERROR  : invalid ipaddr for ${n}: ${val('--ipaddr') ?? diz('(vazio)')}`,
        diz`Neste laboratório o ${n} usa ${IP(n)}.`,
      );
    }
    if (!w.imagens[imagem]) {
      return erro(
        `ERROR  : image does not exist: ${imagem ?? diz('(vazio)')}`,
        diz('Veja as que existem com sudo wwctl image list.'),
      );
    }
    if (!w.perfis[perfil]) return erro(`ERROR  : profile does not exist: ${perfil}`);
    w.nos[n] = { mac, imagem, perfil, arquivos: [] };
    return `Added node: ${n}`;
  }
  return erro(
    `ERROR  : unknown command "${obj ?? ''}" for "wwctl"`,
    diz('Aqui funcionam image, overlay, profile, node e configure.'),
  );
}

/** Um worker sem disco liga e pergunta na rede quem é. alvo: MAC, ou o nome de um já cadastrado. */
export function nascer(c, alvo) {
  const { s } = c;
  const cl = s.cluster;
  const w = cl.ww;
  const mac = w.nos[alvo]?.mac ?? alvo.toLowerCase();
  const maquina = NOS.find(n => MACS[n] === mac);
  const n = Object.keys(w.nos).find(x => w.nos[x].mac === mac);
  if (!/^([\da-f]{2}:){5}[\da-f]{2}$/.test(mac)) {
    return erro(
      `ether-wake: The Magic Packet host address must be specified as a station address: ${alvo}`,
      diz`Use o MAC anotado na BIOS. O do c1 é ${MACS.c1}`,
    );
  }
  if (!maquina) {
    return {
      saida: '',
      dica: diz`O sinal saiu, e ninguém acordou: nenhum worker tem o MAC ${mac}.`,
    };
  }
  if (cl.nos[n]?.on) return { saida: '', dica: diz`O ${n} já está ligado.` };
  const falha = (tela, dica) => {
    if (!w.tentou.includes(maquina)) w.tentou.push(maquina);
    S.anotar(s, 'warewulfd', tela);
    return {
      ...erro(diz`(tela do worker) ${tela}`, dica),
      saida: [{ t: '', nl: false, ms: 1200, nos: [maquina] }],
    };
  };
  if (!s.servicos.warewulfd?.on || !s.servicos.dhcpd?.on) {
    return falha(
      'PXE-E51: No DHCP or proxyDHCP offers were received',
      diz(
        'Ele perguntou na rede e ninguém respondeu. O Warewulf ainda não está ligado e configurado.',
      ),
    );
  }
  if (s.fw.ativo) {
    return falha(
      'PXE-E51: No DHCP or proxyDHCP offers were received',
      diz('O firewall do master barrou o pedido: sudo systemctl disable --now firewalld'),
    );
  }
  if (!n) {
    return falha(
      `PXE-E51: No DHCP or proxyDHCP offers were received (${mac})`,
      diz(
        'O master está no ar, mas não conhece esse MAC. Ele só responde para quem está cadastrado.',
      ),
    );
  }
  if (!w.dhcp.includes(n)) {
    return falha(
      `PXE-E51: No DHCP or proxyDHCP offers were received (${mac})`,
      diz(
        'Ele está cadastrado, mas o DHCP ainda não sabe. Atualize com: sudo wwctl configure --all',
      ),
    );
  }
  const img = w.imagens[w.nos[n].imagem];
  w.tentou = w.tentou.filter(x => x !== maquina);
  S.anotar(s, 'warewulfd', diz`${n}: ${mac} recebeu ${IP(n)} e a imagem ${w.nos[n].imagem}`);
  cl.nos[n] = {
    ...novoNo(),
    slurmd:
      ['munge', 'slurmd'].every(x => img.servicos.includes(x)) && w.nos[n].arquivos.includes(CHAVE),
    dreno: null,
  };
  return {
    saida: [
      { t: `${n}: DHCP ${IP(n)}`, ms: 500, nos: [maquina] },
      { t: diz`${n}: baixando o kernel e a imagem ${w.nos[n].imagem}`, ms: 1100, nos: [maquina] },
      { t: diz`${n}: sistema no ar, direto da memória` },
    ],
    dica: cl.nos[n].slurmd
      ? undefined
      : diz`O ${n} ligou, mas sem o slurmd: ele precisa do serviço ligado na imagem e da chave do munge no overlay.`,
  };
}

export function nmcli(a, c) {
  const w = c.s.cluster.ww;
  const [o, v, nome] = a;
  if (!w || c.s.noNome) {
    return erro('nmcli: command not found', diz('Neste objetivo a rede já vem configurada.'), 127);
  }
  if (/^d/.test(o ?? '')) {
    return colunas([
      ['DEVICE', 'TYPE', 'STATE', 'CONNECTION'],
      ['wlp2s0', 'wifi', 'connected', 'casa'],
      [PLACA, 'ethernet', w.ip ? 'connected' : 'connecting (getting IP configuration)', PLACA],
    ]);
  }
  if (!/^c/.test(o ?? '')) {
    return erro(
      `Error: argument '${o ?? ''}' not understood.`,
      diz('Aqui funcionam nmcli device e nmcli con.'),
    );
  }
  if (!v || v === 'show') {
    return colunas([
      ['NAME', 'TYPE', 'DEVICE'],
      ['casa', 'wifi', 'wlp2s0'],
      [PLACA, 'ethernet', PLACA],
    ]);
  }
  if (!c.root) return erro('Error: Insufficient privileges.', DICA_SUDO);
  if (nome !== PLACA) {
    return erro(
      `Error: unknown connection '${nome ?? ''}'.`,
      diz`A placa ligada no switch é a ${PLACA}.`,
    );
  }
  if (/^mod/.test(v)) {
    const i = a.findIndex(x => /^(ipv4\.addresses|ip4)$/.test(x));
    if (i < 0) {
      return erro(
        'Error: invalid <setting>.<property>',
        diz`Exemplo: sudo nmcli con mod ${PLACA} ipv4.method manual ipv4.addresses 10.10.10.1/24`,
      );
    }
    if (a[i + 1] !== '10.10.10.1/24') {
      return erro(
        `Error: failed to modify ipv4.addresses: '${a[i + 1] ?? ''}'`,
        diz('Neste laboratório o master é 10.10.10.1/24.'),
      );
    }
    w.ipNovo = '10.10.10.1';
    return { saida: '', dica: diz`Guardado. Vale depois de: sudo nmcli con up ${PLACA}` };
  }
  if (v === 'up') {
    if (!w.ipNovo) {
      return erro(
        'Error: Connection activation failed: IP configuration could not be reserved (no available address, timeout, etc.)',
        diz('Não há ninguém distribuindo endereços nessa rede. Dê um fixo, com nmcli con mod.'),
      );
    }
    w.ip = w.ipNovo;
    return 'Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/4)';
  }
  return erro(`Error: argument '${v}' not understood.`, diz('Aqui funcionam show, mod e up.'));
}
