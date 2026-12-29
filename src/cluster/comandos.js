// Os comandos que só existem no cluster, ou que mudam nele.
import { diz } from '../idioma.js';
import { DICA_SUDO, erro, tabela } from '../linux/comandos/apoio.js';
import { SISTEMA } from '../linux/comandos/sistema.js';
import * as S from '../linux/sistema.js';
import { llama, ray, vllm } from './ia.js';
import { ARQ_TOKEN, TOKEN, acertar, colunas, kubectl } from './kubernetes.js';
import {
  FILAS,
  IP,
  MACS,
  NUCLEOS,
  PUB,
  abrirNomes,
  fecharNomes,
  manda,
  noWorker,
  novoNo,
} from './nos.js';
import {
  CONF,
  comecar,
  escolher,
  estadoNo,
  lerConf,
  livres,
  pedido,
  programa,
  semControle,
} from './slurm.js';
import { PLACA, dnfWw, nascer, nmcli, wwctl } from './warewulf.js';

export const PI_C = diz(
  '// Soma a área embaixo de 4 / (1 + x²), entre 0 e 1. O resultado é pi.\n#include <mpi.h>\n#include <stdio.h>\n\nint main(int argc, char **argv) {\n    const long fatias = 10000000000L;\n    int eu, todos;\n    MPI_Init(&argc, &argv);\n    MPI_Comm_rank(MPI_COMM_WORLD, &eu);     // qual processo eu sou\n    MPI_Comm_size(MPI_COMM_WORLD, &todos);  // quantos somos\n\n    double inicio = MPI_Wtime(), minha = 0, pi = 0;\n    for (long i = eu; i < fatias; i += todos) {  // cada um pega uma fatia a cada "todos"\n        double x = (i + 0.5) / fatias;\n        minha += 4 / (1 + x * x);\n    }\n    // a unica conversa pela rede: juntar as somas no processo 0\n    MPI_Reduce(&minha, &pi, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);\n    if (eu == 0) printf("processos: %d\\npi = %.14f\\ntempo: %.4f s\\n", todos, pi / fatias, MPI_Wtime() - inicio);\n    MPI_Finalize();\n}\n',
);

export const PING_C = diz(
  '// Dois processos jogam uma mensagem um para o outro e medem o tempo de ida e volta.\n#include <mpi.h>\n// (versao curta do simulador)\n',
);

const MODULOS_HPC = 'gnu15/15.1.0   openmpi5/5.0.8   python/3.12   ohpc';

const soCluster = f => (a, c) =>
  c.s.cluster
    ? f(a, c)
    : erro(
        `${c.nome}: command not found`,
        diz('Esse comando é de um cluster. Ele funciona na trilha Cluster.'),
        127,
      );

const COMANDOS = {
  wwctl,
  nmcli,
  dnf: (a, c) => (c.s.cluster.ww && !c.s.noNome ? dnfWw(a, c) : SISTEMA.dnf(a, c)),
  ip: (a, c) =>
    c.s.cluster.ww && !c.s.noNome && !/^r/.test(a[0] ?? '')
      ? tabela(
          `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: ${PLACA}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    link/ether d8:9e:f3:1a:11:01${c.s.cluster.ww.ip ? `\n    inet ${c.s.cluster.ww.ip}/24 scope global ${PLACA}` : ''}\n3: wlp2s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet ${S.ipDe(c.s)}/24 scope global dynamic wlp2s0`,
        )
      : SISTEMA.ip(a, c),
  getenforce: (a, c) =>
    c.s.distro !== 'rocky'
      ? erro('getenforce: command not found', diz('O SELinux é da família do Red Hat.'), 127)
      : c.s.cluster.permissivo
        ? 'Permissive'
        : 'Enforcing',
  setenforce(a, c) {
    if (c.s.distro !== 'rocky') {
      return erro('setenforce: command not found', diz('O SELinux é da família do Red Hat.'), 127);
    }
    if (!c.root) {
      return erro('setenforce: security_setenforce() failed:  Permission denied', DICA_SUDO);
    }
    if (!['0', '1'].includes(a[0])) {
      return erro('usage:  setenforce [ Enforcing | Permissive | 1 | 0 ]');
    }
    c.s.cluster.permissivo = a[0] === '0';
    return '';
  },
  pdsh(a, c) {
    if (c.s.cluster.ww && !c.s.cluster.ww.pacotes.includes('ohpc-base')) {
      return erro('pdsh: command not found', diz('Ele vem no ohpc-base, do OpenHPC.'), 127);
    }
    const { s } = c;
    const i = a.indexOf('-w');
    const quem = i < 0 ? [] : abrirNomes(a[i + 1] ?? '');
    const cmd = a.filter((_, j) => i < 0 || (j !== i && j !== i + 1)).join(' ');
    if (manda(c)) return manda(c);
    if (!quem.length || !cmd) {
      return erro(
        'pdsh@master: no remote hosts specified',
        diz('Diga em quais máquinas e o quê: pdsh -w c[1-4] uptime'),
      );
    }
    let ruim = 0;
    s.visto.pdsh = true;
    for (const n of quem) {
      if (!s.cluster.nos[n]) {
        c.erros({
          t: `${n}: ssh: Could not resolve hostname ${n}: Name or service not known`,
          c: 'erro',
        });
        ruim = 1;
        continue;
      }
      const r = noWorker(s, n, cmd, c.m, c.executar);
      for (const x of r.saida) {
        if (x.c === 'dica') {
          c.dica(x.t);
        } else if (x.t) {
          (x.c === 'erro' ? c.erros : c.saida)({
            t: x.t
              .split('\n')
              .map(l => `${n}: ${l}`)
              .join('\n'),
            c: x.c,
          });
        }
      }
      if (r.cod === 255 && !s.cluster.nos[n].on) {
        ruim = 1;
        c.erros({ t: `pdsh@master: ${n}: ssh exited with exit code 255`, c: 'erro' });
      }
    }
    acertar(s);
    return { cod: ruim };
  },
  ssh(a, c) {
    const alvo = a.find(x => x[0] !== '-') ?? '';
    const n = alvo.split('@').at(-1);
    const cmd = a.slice(a.indexOf(alvo) + 1).join(' ');
    if (!alvo) return SISTEMA.ssh(a, c);
    if (manda(c)) return manda(c);
    if (!c.s.cluster.nos[n]) {
      return erro(
        `ssh: Could not resolve hostname ${n}: Name or service not known`,
        diz`As máquinas daqui são ${Object.keys(c.s.cluster.nos).join(', ')}.`,
        255,
      );
    }
    if (!c.s.cluster.nos[n].on) {
      return erro(
        `ssh: connect to host ${n} port 22: No route to host`,
        diz('Ela não responde na rede. Está ligada?'),
        255,
      );
    }
    if (!cmd) {
      c.s.no = { nome: n };
      return {
        saida: diz`Linux ${n}, sistema carregado pela rede`,
        dica: diz`Agora você está no ${n}. Volte com exit.`,
      };
    }
    const r = noWorker(c.s, n, cmd, c.m, c.executar);
    for (const x of r.saida) {
      if (x.c === 'erro') {
        c.erros(x);
      } else {
        c.saida(x);
      }
    }
    if (r.acao) c.saida({ t: `Connection to ${n} closed by remote host.` });
    acertar(c.s);
    return { cod: r.cod };
  },
  ping(a, c) {
    const n = a.findLast(x => x[0] !== '-' && !/^\d+$/.test(x));
    const no = c.s.cluster.nos[n];
    return !no
      ? SISTEMA.ping(a, c)
      : !no.on
        ? erro(
            `PING ${n} (${IP(n)}) 56(84) bytes of data.\nFrom master (10.10.10.1) icmp_seq=1 Destination Host Unreachable`,
            diz('O cabo está solto ou a máquina está desligada.'),
          )
        : {
            saida: [
              { t: `PING ${n} (${IP(n)}) 56(84) bytes of data.` },
              ...[1, 2, 3].map(i => ({
                t: `64 bytes from ${n} (${IP(n)}): icmp_seq=${i} ttl=64 time=0.${18 + i} ms`,
                ms: 250,
              })),
            ],
          };
  },
  'ether-wake': (a, c) => COMANDOS.etherwake(a, c),
  etherwake(a, c) {
    const n = a.at(-1);
    const no = c.s.cluster.nos[n];
    if (manda(c)) return manda(c);
    if (!c.root) return erro('etherwake: This program must be run as root.', DICA_SUDO);
    if (c.s.cluster.ww) return nascer(c, n ?? '');
    if (!no) {
      return erro(
        `etherwake: The Magic Packet host address must be a known name: ${n ?? ''}`,
        diz('Exemplo: sudo etherwake c3'),
      );
    }
    if (!no.on) c.s.cluster.nos[n] = { ...novoNo(), dreno: no.dreno };
    acertar(c.s);
    return {
      saida: [{ t: '', nl: false, ms: 1500 }],
      dica: diz`O ${n} recebeu o sinal, pegou o endereço e carregou o sistema pela rede. Confira: ping -c 3 ${n}`,
    };
  },
  date(a, c) {
    const no = c.s.noNome && c.s.cluster.nos[c.s.noNome];
    return no?.relogio
      ? new Date(Date.now() - no.relogio * 1000).toString().replace(/ GMT.*/, '')
      : SISTEMA.date(a, c);
  },
  chronyc(a, c) {
    const no = c.s.noNome && c.s.cluster.nos[c.s.noNome];
    if (a[0] === 'makestep') {
      if (!c.root) return erro('501 Not authorised', DICA_SUDO);
      if (no) {
        no.relogio = 0;
        c.s.servicos.chrony.on = true;
      }
      return '200 OK';
    }
    return tabela(
      `Reference ID    : 0A0A0A01 (master)\nSystem time     : ${(no?.relogio ?? 0).toFixed(1)} seconds slow of NTP time\nLeap status     : ${no?.relogio ? 'Not synchronised' : 'Normal'}`,
    );
  },
  df(a, c) {
    const no = c.s.noNome && c.s.cluster.nos[c.s.noNome];
    if (!no) return SISTEMA.df(a, c);
    const l = [
      ['rwfs', '7.8G', '1.9G', '5.9G', '25%', '/'],
      ...(no.nfs
        ? [
            ['master:/home', '1.8T', '7.5G', '1.7T', '1%', '/home'],
            [`master:${PUB}`, '1.8T', '7.5G', '1.7T', '1%', PUB],
          ]
        : []),
    ];
    const alvo = a.find(x => x[0] === '/');
    return colunas([
      ['Filesystem', 'Size', 'Used', 'Avail', 'Use%', 'Mounted on'],
      ...(alvo ? [l.findLast(x => alvo.startsWith(x[5]))] : l),
    ]);
  },
  mount(a, c) {
    const no = c.s.noNome && c.s.cluster.nos[c.s.noNome];
    if (!no) return SISTEMA.mount(a, c);
    if (!a.length) {
      return no.nfs
        ? `master:/home on /home type nfs4 (rw)\nmaster:${PUB} on ${PUB} type nfs4 (ro)`
        : 'rwfs on / type tmpfs (rw)';
    }
    if (!c.root) return erro('mount: must be superuser to use mount.', DICA_SUDO);
    no.nfs = true;
    return '';
  },
  module: (a, c) =>
    c.s.noNome && !c.s.cluster.nos[c.s.noNome].nfs
      ? erro(
          'bash: module: command not found',
          diz('Os módulos moram na pasta compartilhada /opt/ohpc/pub.'),
          127,
        )
      : a[0] === 'avail'
        ? tabela(`------- ${PUB}/modulefiles -------\n   ${MODULOS_HPC}`)
        : a[0] === 'list'
          ? 'Currently Loaded Modules:\n  1) gnu15   2) openmpi5   3) ohpc'
          : '',
  mpicc(a, c) {
    if (!S.tem(c.s, 'mpi')) {
      return erro(
        'mpicc: command not found',
        diz(
          'Faltam o compilador e o MPI do OpenHPC: sudo dnf -y install gnu15-compilers-ohpc openmpi5-pmix-gnu15-ohpc',
        ),
        127,
      );
    }
    const o = a.indexOf('-o');
    const fonte = a.find((x, i) => /\.c$/.test(x) && i !== o + 1);
    const alvo = o < 0 ? 'a.out' : a[o + 1];
    const t = fonte && c.ler(S.caminho(c.s, fonte));
    if (t == null || !fonte) {
      return erro(
        `gcc: fatal error: ${fonte ? fonte + ': No such file or directory' : 'no input files'}`,
        diz('Exemplo: mpicc pi.c -o pi'),
      );
    }
    const qual = /MPI_Reduce/.test(t) ? 'pi' : /mensagem|message/.test(t) ? 'pingpong' : null;
    if (!qual) {
      return erro(
        diz('gcc: este programa está fora do simulador'),
        diz('Aqui dá para compilar pi.c e pingpong.c.'),
      );
    }
    const p = S.caminho(c.s, alvo);
    const e = S.gravar(c.s, p, `ELF ${qual}\n`, c.root);
    if (e) return erro(`ld: cannot open output file ${alvo}: ${e}`);
    c.s.perm[p] = '755';
    return '';
  },
  mpirun: (a, c) =>
    erro(
      diz('mpirun: neste cluster quem espalha os processos é o Slurm'),
      diz('Use srun -n 4 ./pi. Ele escolhe os workers e respeita a fila.'),
    ),
  sinfo(a, c) {
    const f = semControle(c, 'slurm_load_partitions');
    if (f) return f;
    const { s } = c;
    const cf = s.cluster.conf;
    const por = {};
    for (const n of cf.fila.nos) {
      const e = estadoNo(s, n);
      if (e) (por[e] ??= []).push(n);
    }
    s.visto.sinfo = true;
    if (a.includes('-R')) {
      return colunas([
        ['REASON', 'USER', 'TIMESTAMP', 'NODELIST'],
        ...['drain', 'down*']
          .filter(e => por[e])
          .map(e => [
            e === 'drain' ? 'Low socket*core*thre' : 'Not responding',
            'slurm',
            new Date().toISOString().slice(0, 19),
            fecharNomes(por[e]),
          ]),
      ]);
    }
    return colunas([
      ['PARTITION', 'AVAIL', 'TIMELIMIT', 'NODES', 'STATE', 'NODELIST'],
      ...Object.entries(por).map(([e, l]) => [
        cf.fila.nome + '*',
        'up',
        '1-00:00:00',
        l.length,
        e,
        fecharNomes(l),
      ]),
    ]);
  },
  squeue(a, c) {
    const f = semControle(c, 'slurm_load_jobs');
    if (f) return f;
    c.s.visto.squeue = true;
    return colunas([
      ['JOBID', 'PARTITION', 'NAME', 'USER', 'ST', 'TIME', 'NODES', 'NODELIST(REASON)'],
      ...c.s.cluster.fila.map(j => [
        j.id,
        c.s.cluster.conf.fila.nome,
        j.nome.slice(0, 8),
        c.s.usuario,
        j.on ? 'R' : 'PD',
        j.on ? `0:0${1 + j.olhares}` : '0:00',
        j.on ? j.nos.length : (j.N ?? Math.ceil(j.n / NUCLEOS)),
        j.on ? fecharNomes(j.nos) : '(Resources)',
      ]),
    ]);
  },
  sacct: (a, c) =>
    semControle(c, 'sacct') ??
    colunas([
      ['JobID', 'JobName', 'NTasks', 'State', 'ExitCode'],
      ...c.s.cluster.feitos.map(j => [
        j.id,
        j.nome,
        j.n,
        j.cod ? 'FAILED' : 'COMPLETED',
        `${j.cod}:0`,
      ]),
    ]),
  scancel(a, c) {
    const f = semControle(c, 'scancel');
    const cl = c.s.cluster;
    if (f) return f;
    if (!cl.fila.some(j => j.id === +a[0])) {
      return erro(
        `scancel: error: Kill job error on job id ${a[0] ?? ''}: Invalid job id specified`,
        diz('Veja o número com squeue.'),
      );
    }
    cl.fila = cl.fila.filter(j => j.id !== +a[0]);
    return '';
  },
  sbatch(a, c) {
    const f = manda(c) ?? semControle(c, 'sbatch');
    if (f) return f;
    const { s } = c;
    const { o, resto } = pedido(a);
    const script = resto[0];
    const t = script && c.ler(S.caminho(s, script));
    if (t == null || !script) {
      return erro(
        `sbatch: error: Unable to open file ${script ?? ''}`,
        diz('Diga o arquivo do trabalho: sbatch pi.sbatch'),
      );
    }
    if (!t.startsWith('#!')) {
      return erro(
        'sbatch: error: This does not look like a batch script. The first line must start with #! followed by the path to an interpreter.',
        diz('Comece o arquivo com #!/bin/bash'),
      );
    }
    const x = {
      ...pedido([...t.matchAll(/^#SBATCH\s+(.+)$/gm)].flatMap(l => l[1].trim().split(/\s+/))).o,
      ...o,
    };
    const n = x.n ?? x.N ?? 1;
    if (x.ruim) return erro(`sbatch: unrecognized option '${x.ruim}'`);
    if (escolher(s, n, x.N).nunca) {
      return erro(
        'sbatch: error: Batch job submission failed: Requested node configuration is not available',
        diz`O cluster inteiro tem ${Object.keys(s.cluster.conf.nos).length} workers e ${Object.keys(s.cluster.conf.nos).length * FILAS} threads.`,
      );
    }
    const id = s.cluster.prox++;
    const j = {
      id,
      nome: x.nome ?? script.split('/').at(-1),
      n,
      N: x.N,
      script: S.caminho(s, script),
      cwd: s.cwd,
      arq: S.caminho(s, (x.arq ?? 'slurm-%j.out').replace('%j', id)),
      on: false,
      nos: [],
      olhares: 0,
    };
    s.cluster.fila.push(j);
    comecar(s, j, c.m, c.executar);
    s.visto.sbatch = true;
    return {
      saida: [{ t: `Submitted batch job ${id}` }],
      dica: j.on
        ? diz`Ele roda sozinho, e a saída vai para ${j.arq.split('/').at(-1)}. Acompanhe com squeue.`
        : diz('Ele ficou na fila: não há worker livre. Veja com squeue e sinfo.'),
    };
  },
  srun(a, c) {
    const f = manda(c) ?? semControle(c, 'srun');
    if (f) return f;
    const { s } = c;
    const { o, resto } = pedido(a);
    const tr = s.cluster.trabalho;
    const n = o.n ?? tr?.n ?? o.N ?? 1;
    if (o.ruim) return erro(`srun: unrecognized option '${o.ruim}'`);
    if (!resto.length) {
      return erro('srun: fatal: No command given to execute.', diz('Exemplo: srun -N 4 hostname'));
    }
    if (!Number.isInteger(n) || n < 1) {
      return erro('srun: error: Invalid numeric value for --ntasks.');
    }
    const e = tr ? { nos: tr.nos } : escolher(s, n, o.N ?? o.w?.length);
    if (e.nunca) {
      return erro(
        'srun: error: Unable to allocate resources: Requested node configuration is not available',
        diz`São ${Object.keys(s.cluster.conf.nos).length} workers com ${FILAS} threads cada.`,
      );
    }
    if (o.w && !tr) {
      const fora = o.w.find(x => !livres(s).includes(x));
      if (fora) {
        e.espera = true;
      } else {
        e.nos = o.w;
      }
    }
    if (e.espera) {
      return erro(
        `srun: Required node not available (down, drained or reserved)\nsrun: job ${s.cluster.prox++} queued and waiting for resources\n^C`,
        diz(
          'Não há worker livre o bastante. Veja o estado deles com sinfo, e o motivo com sinfo -R.',
        ),
      );
    }
    if (o.pty) {
      s.no = { nome: e.nos[0], job: true };
      return { saida: '', dica: diz`O Slurm reservou o ${e.nos[0]} para você. Volte com exit.` };
    }
    const r = programa(c, resto, n, e.nos);
    if (!tr) s.cluster.prox++;
    if (r.erro) return r;
    s.visto.srun = Math.max(s.visto.srun ?? 0, e.nos.length);
    return {
      saida: [
        { t: '', nl: false, ms: Math.min(r.t, 8) * 320, nos: e.nos },
        ...(r.saida ? [{ t: r.saida, c: 'tabela' }] : []),
      ],
    };
  },
  scontrol(a, c) {
    const f = semControle(c, 'scontrol');
    if (f) return f;
    const { s } = c;
    const cl = s.cluster;
    const kv = Object.fromEntries(a.slice(1).map(x => x.toLowerCase().split('=')));
    if (a[0] === 'reconfigure') {
      if (!c.root) return erro('slurm_reconfigure error: Access/permission denied', DICA_SUDO);
      const r = lerConf(s.arquivos[CONF] ?? '');
      if (r.erro) return erro(`slurm_reconfigure error: ${r.erro}`);
      cl.conf = r;
      for (const n of Object.keys(r.nos)) estadoNo(s, n);
      return {
        saida: '',
        dica: diz(
          'A configuração nova está valendo. Um nó marcado como drain continua assim até você liberar com scontrol update.',
        ),
      };
    }
    if (a[0] === 'update') {
      if (!c.root) return erro('slurm_update error: Access/permission denied', DICA_SUDO);
      const l = abrirNomes(kv.nodename ?? '');
      if (!l.length || !l.every(n => cl.conf.nos[n])) {
        return erro(
          'slurm_update error: Invalid node name specified',
          diz('Exemplo: sudo scontrol update nodename=c1 state=resume'),
        );
      }
      for (const n of l) {
        if (kv.state === 'resume') {
          cl.nos[n].dreno = null;
        } else if (kv.state === 'drain') {
          cl.nos[n].dreno = kv.reason ?? diz('manutencao');
        } else {
          return erro('slurm_update error: Invalid node state specified');
        }
      }
      return '';
    }
    if (a[0] === 'show' && a[1] === 'node') {
      return tabela(
        (a[2] ? abrirNomes(a[2]) : Object.keys(cl.conf.nos))
          .map(n => {
            const x = cl.conf.nos[n];
            const e = estadoNo(s, n);
            return x
              ? `NodeName=${n} CoresPerSocket=${x.nucleos} ThreadsPerCore=${x.linhas} CPUTot=${x.cpus}\n   State=${e.toUpperCase()}${cl.nos[n]?.dreno ? `\n   Reason=${cl.nos[n].dreno}` : ''}`
              : `Node ${n} not found`;
          })
          .join('\n\n'),
      );
    }
    return erro(
      'scontrol: invalid keyword',
      diz('Aqui funcionam show node, update e reconfigure.'),
    );
  },
  kubectl,
  k3s: (a, c) =>
    a[0] === 'kubectl'
      ? kubectl(a.slice(1), c)
      : erro('NAME:\n   k3s - Kubernetes, but small and simple', 'Use sudo kubectl.'),
  'instalar-k3s'(a, c) {
    const { s } = c;
    const cl = s.cluster;
    const [url, token] = a;
    const passos = p => p.map(t => ({ t: `[INFO]  ${t}`, ms: 260 }));
    if (!s.noNome) {
      if (!cl.k3s) {
        cl.k3s = { nos: ['master'], fechados: [], deps: {}, svcs: {}, pods: [], serie: 1 };
        S.criarPasta(s, S.pai(ARQ_TOKEN));
        s.arquivos[ARQ_TOKEN] = TOKEN + '\n';
        s.perm[ARQ_TOKEN] = '600';
        s.servicos.k3s = { on: true, auto: true };
      }
      return {
        saida: passos([
          'Using v1.34.2+k3s1 as release',
          'Creating /usr/local/bin/kubectl symlink to k3s',
          'systemd: Enabling k3s unit',
          'systemd: Starting k3s',
        ]),
      };
    }
    if (!cl.k3s || !/^https:\/\/master:6443\/?$/.test(url ?? '')) {
      return erro(
        '[ERROR]  Defaulted to server: K3S_URL is not set or does not answer',
        diz('O worker precisa saber onde está o master: K3S_URL=https://master:6443'),
      );
    }
    if (token !== TOKEN) {
      return erro(
        'level=fatal msg="Error: token CA hash does not match the Cluster CA certificate hash"',
        diz('A senha do cluster está no master, em ') + ARQ_TOKEN,
      );
    }
    if (!cl.k3s.nos.includes(s.noNome)) cl.k3s.nos.push(s.noNome);
    return { saida: passos(['systemd: Starting k3s-agent']) };
  },
  'ggml-rpc-server'(a, c) {
    const eu = c.s.noNome;
    if (!eu) {
      return erro(
        diz('ggml-rpc-server: este aqui é o master'),
        diz('Ligue nos workers: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"'),
      );
    }
    if (!/0\.0\.0\.0|10\.10\.10/.test(a.join(' '))) {
      return erro(
        'Starting RPC server on 127.0.0.1:50052',
        diz('Assim ele só atende o próprio worker. Use -H 0.0.0.0 para o master alcançar.'),
      );
    }
    if (!c.s.cluster.rpc.includes(eu)) c.s.cluster.rpc.push(eu);
    return {
      saida:
        'WARNING: Host 0.0.0.0 is != 127.0.0.1. Never expose the RPC server to an open network!\nStarting RPC server on 0.0.0.0:50052',
      dica: diz(
        'O aviso é sério: ele não pede senha. Só faça isso em uma rede isolada, como a deste cluster.',
      ),
    };
  },
  'llama-cli': (a, c) => manda(c) ?? llama(a, c),
  vllm: (a, c) => manda(c) ?? vllm(a, c),
  ray,
};

export const CLUSTER = Object.fromEntries(
  Object.entries(COMANDOS).map(([n, f]) => [
    n,
    SISTEMA[n] ? (a, c) => (c.s.cluster ? f(a, c) : SISTEMA[n](a, c)) : soCluster(f),
  ]),
);

export const SO_CLUSTER = Object.keys(COMANDOS).filter(n => !SISTEMA[n]);

export const MANUAL_CLUSTER = {
  Cluster: {
    wwctl: [diz('cuida da imagem e do cadastro dos workers'), 'sudo wwctl node list'],
    nmcli: [diz('configura as placas de rede no Rocky'), 'nmcli device'],
    setenforce: [diz('liga e desliga o SELinux até reiniciar'), 'sudo setenforce 0'],
    'ether-wake': [diz('liga uma máquina pelo MAC'), `sudo ether-wake ${MACS.c1}`],
    pdsh: [diz('roda um comando em várias máquinas'), 'pdsh -w c[1-4] uptime'],
    sinfo: [diz('mostra os workers. -R diz o motivo de um estar fora'), 'sinfo'],
    squeue: [diz('mostra a fila'), 'squeue'],
    srun: [diz('roda agora nos workers. -n processos, -N máquinas'), 'srun -n 16 ./pi'],
    sbatch: [diz('põe um trabalho na fila'), 'sbatch pi.sbatch'],
    scancel: [diz('tira um trabalho da fila'), 'scancel 3'],
    scontrol: [
      diz('muda e mostra a configuração'),
      'sudo scontrol update nodename=c1 state=resume',
    ],
    mpicc: [diz('compila um programa em C com MPI'), 'mpicc pi.c -o pi'],
    module: [diz('escolhe versões de programas'), 'module avail'],
    chronyc: [diz('acerta o relógio'), 'sudo chronyc makestep'],
    etherwake: [diz('liga uma máquina pela rede'), 'sudo etherwake c3'],
    kubectl: [diz('comanda o Kubernetes'), 'sudo kubectl get pods -o wide'],
    'ggml-rpc-server': [
      diz('empresta a memória do worker para a IA'),
      'ggml-rpc-server -H 0.0.0.0 -p 50052',
    ],
    'llama-cli': [
      diz('conversa com um modelo, com ou sem --rpc'),
      diz('llama-cli -m modelo.gguf -p "oi"'),
    ],
    ray: [diz('junta máquinas para programas em Python'), 'ray status'],
    vllm: [diz('serve um modelo para muita gente'), diz('vllm serve modelo')],
  },
};
