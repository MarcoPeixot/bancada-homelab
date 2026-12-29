// Comandos sobre a pessoa, a sessão e a máquina.
import { diz } from '../../idioma.js';
import { gpus } from '../../regras/montagem.js';
import { REINICIAR } from '../instalacao.js';
import {
  carga,
  intel,
  ler,
  modeloVivo,
  nucleos,
  quando,
  quem,
  ramUsada,
  tamanhoRaid,
} from '../nucleo.js';
import * as S from '../sistema.js';
import { cor, erro, humano, opcoes, semFim, tabela } from './apoio.js';

const SMI = c => {
  const x = modeloVivo(c);
  const placas = gpus(c.m).filter(g => !g.amd);
  const uso = x ? S.medir(c.s, c.m, x).uso : [];
  const risco = '+' + '-'.repeat(41) + '+' + '-'.repeat(24) + '+';
  const l = (p, q) => `|${p.padEnd(41)}|${q.padStart(24)}|`;
  return [
    '+' + '-'.repeat(66) + '+',
    `|${' NVIDIA-SMI 580.95.05   Driver 580.95.05   CUDA Version: 13.0'.padEnd(66)}|`,
    risco,
    l(' GPU  Name', 'Memory-Usage '),
    l(' Fan  Temp   Pwr:Usage/Cap', 'GPU-Util '),
    risco,
    ...placas
      .toSorted((p, q) => q.banda - p.banda)
      .flatMap((g, i) => {
        const on = uso[i] > 0;
        return [
          l(
            `   ${i}  ${S.nomeGpu(g)}`,
            `${Math.round((uso[i] ?? 0) * 1024) + 4}MiB / ${g.vram * 1024}MiB `,
          ),
          l(
            ` ${on ? '62%   68C' : '30%   38C'}   ${on ? Math.round(g.watts * 0.85) : Math.round(g.watts * 0.07)}W / ${g.watts}W`,
            `${on ? 94 : 0}% `,
          ),
          risco,
        ];
      }),
    ...(x
      ? [
          '| Processes:'.padEnd(67) + '|',
          `|    0   4410   ollama runner ${x.tag}`.padEnd(67) + '|',
          '+' + '-'.repeat(66) + '+',
        ]
      : []),
  ].join('\n');
};

export const MAQUINA = {
  whoami: (a, c) => quem(c),
  logname: (a, c) => c.s.usuario,
  id: (a, c) =>
    c.root
      ? 'uid=0(root) gid=0(root) groups=0(root)'
      : `uid=1000(${c.s.usuario}) gid=1000(${c.s.usuario}) groups=1000(${c.s.usuario}),27(sudo)${c.s.grupoDocker === 'ativo' ? ',998(docker)' : ''}`,
  groups: (a, c) =>
    c.root ? 'root' : `${c.s.usuario} sudo${c.s.grupoDocker === 'ativo' ? ' docker' : ''}`,
  hostname: (a, c) => (a[0] === '-I' ? S.ipDe(c.s) : c.s.host),
  hostnamectl: (a, c) =>
    tabela(
      ` Static hostname: ${c.s.host}\n         Chassis: ${c.s.vm ? 'vm' : 'server'}\nOperating System: ${S.distro(c.s).nome}\n          Kernel: Linux ${S.distro(c.s).kernel}\n    Architecture: x86-64`,
    ),
  uname: (a, c) => {
    const o = opcoes(a).f;
    const k = c.s.kernel ?? S.distro(c.s).kernel;
    const x64 = c.s.arm ? 'aarch64' : 'x86_64';
    return o.includes('a')
      ? `Linux ${c.s.host} ${k} #1 SMP PREEMPT_DYNAMIC ${x64} GNU/Linux`
      : [...(o || 's')]
          .map(x => ({ s: 'Linux', r: k, m: x64, n: c.s.host, o: 'GNU/Linux', p: x64 })[x] ?? '')
          .join(' ');
  },
  date(a) {
    const d = new Date();
    const z = n => String(n).padStart(2, '0');
    const f = a.find(x => x[0] === '+');
    if (!f) {
      return (
        quando() +
        ' ' +
        String(d.getTimezoneOffset() > 0 ? '-' : '+') +
        z((Math.abs(d.getTimezoneOffset()) / 60) | 0)
      );
    }
    const v = {
      Y: d.getFullYear(),
      y: z(d.getFullYear() % 100),
      m: z(d.getMonth() + 1),
      d: z(d.getDate()),
      H: z(d.getHours()),
      M: z(d.getMinutes()),
      S: z(d.getSeconds()),
      s: Math.floor(d / 1000),
      A: d.toLocaleDateString('en-US', { weekday: 'long' }),
      a: d.toLocaleDateString('en-US', { weekday: 'short' }),
      u: d.getDay() || 7,
    };
    return f
      .slice(1)
      .replace(/%F/g, '%Y-%m-%d')
      .replace(/%T/g, '%H:%M:%S')
      .replace(/%([A-Za-z])/g, (x, k) => v[k] ?? x);
  },
  uptime: (a, c) =>
    ` ${new Date().toTimeString().slice(0, 8)} up 12 min,  1 user,  load average: ${semFim(ler(c, '/proc/loadavg')).split(' ').slice(0, 3).join(', ')}`,
  env: (a, c) =>
    `USER=${quem(c)}\nHOME=${c.root ? '/root' : S.casa(c.s)}\nSHELL=/bin/bash\nPWD=${c.s.cwd}\nPATH=/usr/local/bin:/usr/bin:/bin${Object.entries(
      c.s.vars,
    )
      .map(([k, v]) => `\n${k}=${v}`)
      .join('')}`,
  sleep: a => [{ t: '', nl: false, ms: Math.min(5000, 1000 * (+a[0] || 0)) }],
  time(a, c) {
    const t0 = Math.random() * 0.02 + 0.004;
    const cod = c.sh.invocar(a, c);
    c.erros({
      t: `\nreal\t0m0.0${String(Math.round(t0 * 1000)).padStart(2, '0')}s\nuser\t0m0.002s\nsys\t0m0.003s`,
      c: 'tabela',
    });
    return { cod };
  },
  watch: (a, c) => {
    const r = opcoes(a, 'n').r;
    return {
      cod: c.sh.invocar(r.length === 1 ? ['bash', '-c', r[0]] : r, c),
      saida: [],
      dica: diz(
        'O watch de verdade repete isso a cada 2 segundos até você apertar Ctrl+C. Aqui ele mostra uma vez.',
      ),
    };
  },
  nohup: (a, c) => ({ cod: c.sh.invocar(a, c) }),
  history: (a, c) => {
    if (a[0] === '-c') {
      c.s.historico = [];
      return '';
    }
    return tabela(
      c.s.historico
        .slice(-(+a[0] || 200))
        .map((h, i) => `${String(i + 1).padStart(5)}  ${h}`)
        .join('\n'),
    );
  },
  clear: (a, c) => {
    c.acao = { tipo: 'limpar' };
    return '';
  },
  which: (a, c) => {
    const n = a.filter(x => x[0] !== '-');
    const r = n.filter(x => c.temComando(x));
    return {
      saida: r.map(x => (['ollama'].includes(x) ? '/usr/local/bin/' : '/usr/bin/') + x).join('\n'),
      cod: +(r.length < n.length),
    };
  },

  // ---- máquina
  lscpu: (a, c) =>
    tabela(
      `Architecture:            ${c.s.arm ? 'aarch64' : 'x86_64'}\nCPU(s):                  ${nucleos(c.m)}\nVendor ID:               ${c.m.cpu.arm ? 'ARM' : intel(c.m) ? 'GenuineIntel' : 'AuthenticAMD'}\nModel name:              ${S.nomeCpu(c.m)}\nThread(s) per core:      ${nucleos(c.m) === c.m.cpu.nucleos ? 1 : 2}\nCore(s) per socket:      ${c.m.cpu.nucleos}${c.m.vm ? '\nHypervisor vendor:       KVM' : ''}`,
    ),
  nproc: (a, c) => String(nucleos(c.m)),
  free(a, c) {
    c.s.visto.free = true;
    const t = c.m.ram.gb * 0.97;
    const u = ramUsada(c);
    const h = opcoes(a).f;
    const f = g =>
      h.includes('h')
        ? (g < 10 ? g.toFixed(1) : Math.floor(g)) + 'Gi'
        : String(Math.round(g * (h.includes('g') ? 1 : h.includes('m') ? 1024 : 1048576)));
    const p = x => x.padStart(12);
    return tabela(
      `${' '.repeat(7)}${['total', 'used', 'free', 'available'].map(p).join('')}\nMem:   ${[t, u, (t - u) * 0.8, t - u].map(x => p(f(x))).join('')}\nSwap:  ${[4, 0, 4].map(x => p(f(x))).join('')}`,
    );
  },
  df(a, c) {
    const h = opcoes(a).f.includes('h');
    const g = n =>
      (h ? humano(n * 1073741824) : String(Math.round(n * 1048576))).padStart(h ? 6 : 11);
    const raiz = S.discos(c.m)[0];
    const linha = (d, t, u, p) =>
      `${d.padEnd(15)} ${g(t)} ${g(u)} ${g(Math.max(0, t * 0.95 - u))} ${String(Math.min(100, Math.ceil((u / t / 0.95) * 100))).padStart(3)}% ${p}`;
    const l = [
      linha(
        S.parte(raiz.dev, 2),
        S.totalGB(c.m),
        Math.min(S.usadoGB(c.s), S.totalGB(c.m) * 0.95),
        '/',
      ),
    ];
    for (const [p, d] of Object.entries(c.s.montagens)) {
      l.push(
        linha(
          d,
          (d === '/dev/md0'
            ? tamanhoRaid(c)
            : (S.discos(c.m).find(x => x.dev === d)?.disco.tb ?? 1)) * 916,
          0.03 + S.dentro(c.s, p).reduce((t, q) => t + (c.s.pesos[q] ?? 0), 0),
          p,
        ),
      );
    }
    c.s.visto.df = true;
    return tabela(
      `${'Filesystem'.padEnd(15)} ${(h ? 'Size' : '1K-blocks').padStart(h ? 6 : 11)} ${'Used'.padStart(h ? 6 : 11)} ${'Avail'.padStart(h ? 6 : 11)} Use% Mounted on\n${l.join('\n')}`,
    );
  },
  lsblk(a, c) {
    const t = tb =>
      tb < 0.5 ? Math.round(tb * 1000) + 'G' : tb === 1 ? '931.5G' : (tb * 0.9095).toFixed(1) + 'T';
    const f = (n, z, k, m = '') => `${n.padEnd(14)}${z.padStart(7)} ${k.padEnd(5)} ${m}`.trimEnd();
    const onde = d => Object.entries(c.s.montagens).find(x => x[1] === d)?.[0];
    c.s.visto.lsblk = true;
    return tabela(
      [
        f('NAME', 'SIZE', 'TYPE', 'MOUNTPOINTS'),
        ...S.discos(c.m).flatMap(({ slot, disco, dev }) => [
          f(dev.slice(5), t(disco.tb), 'disk', onde(dev)),
          ...(slot === 'disco'
            ? [
                f('├─' + S.parte(dev, 1).slice(5), '1G', 'part', '/boot/efi'),
                f('└─' + S.parte(dev, 2).slice(5), t(disco.tb), 'part', '/'),
              ]
            : c.s.raid?.slots.includes(slot) && !c.s.raid.fora.includes(slot)
              ? [f('└─md0', t(tamanhoRaid(c)), 'raid1', onde('/dev/md0'))]
              : []),
        ]),
      ].join('\n'),
    );
  },
  lspci(a, c) {
    c.s.visto.lspci = true;
    if (c.m.cpu.arm) {
      return [
        '0001:00:00.0 PCI bridge: Broadcom Inc. and subsidiaries BCM2712 PCIe Bridge',
        ...(S.discos(c.m).some(d => d.disco.m2)
          ? ['0001:01:00.0 Non-Volatile memory controller: NVMe SSD Controller']
          : []),
        '0002:01:00.0 Ethernet controller: Raspberry Pi Ltd RP1 PCIe 2.0 South Bridge',
      ].join('\n');
    }
    return [
      `00:00.0 Host bridge: ${intel(c.m) ? 'Intel Corporation Host Bridge' : 'Advanced Micro Devices, Inc. [AMD] Root Complex'}`,
      ...gpus(c.m).map(
        (g, i) =>
          `0${i + 1}:00.0 ${g.pro ? '3D controller' : 'VGA compatible controller'}: ${g.amd ? 'Advanced Micro Devices, Inc. [AMD/ATI]' : 'NVIDIA Corporation'} ${g.chip} [${S.nomeGpu(g).replace(/^(NVIDIA|AMD) /, '')}]`,
      ),
      ...(S.discos(c.m).some(d => d.disco.m2) && !c.m.vm
        ? ['04:00.0 Non-Volatile memory controller: NVMe SSD Controller']
        : []),
      ...(c.m.rede ? [`06:00.0 Ethernet controller: ${c.m.rede.chip}`] : []),
      c.m.vm
        ? '05:00.0 Ethernet controller: Virtio network device'
        : '05:00.0 Ethernet controller: Realtek Semiconductor Co., Ltd. RTL8125 2.5GbE Controller',
      ...(intel(c.m)
        ? ['00:02.0 VGA compatible controller: Intel Corporation UHD Graphics']
        : c.m.cpu.video
          ? [
              `0c:00.0 VGA compatible controller: Advanced Micro Devices, Inc. [AMD/ATI] ${c.m.cpu.soquete === 'AM4' ? 'Cezanne' : 'Raphael'}`,
            ]
          : []),
    ].join('\n');
  },
  'nvidia-smi'(a, c) {
    if (!c.s.driverAtivo) {
      return erro(
        "NVIDIA-SMI has failed because it couldn't communicate with the NVIDIA driver. Make sure that the latest NVIDIA driver is installed and running.",
        REINICIAR,
        9,
      );
    }
    if (!gpus(c.m).some(g => !g.amd)) {
      return erro('No devices were found', diz('Esta máquina não tem placa de vídeo NVIDIA.'), 6);
    }
    c.s.visto.smi = true;
    return {
      saida: tabela(SMI(c)),
      dica: modeloVivo(c)
        ? undefined
        : diz('O driver está vendo a placa. A coluna da direita mostra a VRAM em uso e a total.'),
    };
  },
  sysbench(a, c) {
    if (a[0] !== 'cpu') {
      return tabela(
        'Usage:\n  sysbench cpu [--threads=N] run',
        diz('Mede quantas contas o processador faz por segundo.'),
      );
    }
    const t = Math.min(256, +(a.find(x => /^--threads=/.test(x))?.split('=')[1] ?? 1));
    const e =
      1850 * Math.min(t, c.m.cpu.nucleos) +
      700 * Math.max(0, Math.min(t, nucleos(c.m)) - c.m.cpu.nucleos);
    const livre = Math.max(0.1, 1 - (carga(c) - 0.08) / nucleos(c.m));
    return {
      saida: [
        { t: `Running the test with following options:\nNumber of threads: ${t}`, ms: 1800 },
        { t: `CPU speed:\n    events per second: ${(e * livre).toFixed(2)}`, c: 'tabela' },
      ],
      dica:
        t === 1
          ? diz`Com uma só thread você mede um núcleo. Para usar todos: sysbench cpu --threads=${nucleos(c.m)} run`
          : undefined,
    };
  },
  glmark2(a, c) {
    const g = S.placasAtivas(c.s, c.m)[0];
    return {
      saida: [
        {
          t: `    GL_RENDERER:   ${g ? S.nomeGpu(g) : intel(c.m) ? 'Mesa Intel UHD Graphics' : diz('AMD Radeon Graphics (integrada)')}`,
          ms: 1600,
        },
        {
          t: `                                  glmark2 Score: ${Math.round((g?.fps || c.m.cpu.video || 1) * 92)}`,
        },
      ],
      dica:
        gpus(c.m).length && !g
          ? diz('A placa de vídeo não entrou no teste, porque falta o driver.')
          : undefined,
    };
  },
  ficha(a, c) {
    const d = S.distro(c.s);
    const [r, g, b] = d.cor.match(/\w\w/g).map(x => parseInt(x, 16));
    const k = `38;2;${r};${g};${b}`;
    const lg = Math.max(...d.logo.map(x => x.length)) + 3;
    const us = S.usadoGB(c.s).toFixed(0);
    const dados = [
      ['', `${cor(c, k, c.s.usuario)}@${cor(c, k, c.s.host)}`],
      ['', '-'.repeat(c.s.usuario.length + c.s.host.length + 1)],
      ['OS', d.nome + ' x86_64'],
      ['Host', c.m.placa.nome.replace(diz('Placa '), '')],
      ['Kernel', d.kernel],
      ['Packages', 412 + c.s.pacotes.length],
      ['Shell', 'bash 5.2'],
      ['CPU', `${S.nomeCpu(c.m)} (${nucleos(c.m)})`],
      ...gpus(c.m).map(g => ['GPU', S.nomeGpu(g)]),
      ['Memory', `${ramUsada(c).toFixed(1)} GiB / ${c.m.ram.gb} GiB`],
      ['Disk', `${us} GiB / ${Math.round(S.totalGB(c.m))} GiB`],
    ];
    return tabela(
      Array.from(
        { length: Math.max(d.logo.length, dados.length) },
        (_, i) =>
          cor(c, k, (d.logo[i] ?? '').padEnd(lg)) +
          (dados[i] ? (dados[i][0] ? cor(c, k, dados[i][0]) + ': ' : '') + dados[i][1] : ''),
      ).join('\n'),
    );
  },
  dmesg: (a, c) => {
    const { s, m } = c;
    const l = [
      `Linux version ${S.distro(s).kernel}`,
      `smpboot: CPU0: ${S.nomeCpu(m)}`,
      `Memory: ${m.ram.gb * 1048576}K available`,
      ...S.discos(m).map(d => `${d.dev.slice(5)}: ${d.disco.nome}`),
      ...(s.raid
        ? [
            `md/raid1:md0: active with ${S.raidVivo(s, m).filter(Boolean).length} out of ${s.raid.slots.length} mirrors`,
          ]
        : []),
      ...(s.driverAtivo && gpus(m).some(g => !g.amd)
        ? [
            'nvidia: loading out-of-tree module taints kernel.',
            'NVRM: loading NVIDIA UNIX x86_64 Kernel Module  580.95.05',
          ]
        : []),
      ...(s.kernelLog ?? []),
    ];
    return l.map((x, i) => `[${(i * 0.73 + 0.01).toFixed(6).padStart(12)}] ${x}`).join('\n');
  },
};
