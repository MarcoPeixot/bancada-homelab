// Slurm: configuração, fila e programas em MPI.
import { diz } from '../idioma.js';
import { erro } from '../linux/comandos/apoio.js';
import * as S from '../linux/sistema.js';
import { acertar } from './kubernetes.js';
import { FILAS, LIMITE, NUCLEOS, PI, abrirNomes, noWorker } from './nos.js';

export const CONF = '/etc/slurm/slurm.conf';

export const CABECA =
  'ClusterName=laboratorio\nSlurmctldHost=master\nAuthType=auth/munge\nSelectType=select/cons_tres\nReturnToService=1\n\n';

export const SLURM =
  CABECA +
  diz(
    '# os workers: quantos núcleos cada um tem de verdade\nNodeName=c[1-4] CPUs=8 Sockets=1 CoresPerSocket=4 ThreadsPerCore=2 State=UNKNOWN\n\n# a fila\nPartitionName=normal Nodes=c[1-4] Default=YES MaxTime=1-00:00:00 State=UP\n',
  );

/** Lê o slurm.conf. Devolve { nos, fila } ou { erro }. */
export function lerConf(t) {
  const nos = {};
  const campos = l =>
    Object.fromEntries(
      l
        .split(/\s+/)
        .map(x => x.split('='))
        .map(([k, v]) => [k.toLowerCase(), v ?? '']),
    );
  let fila = null;
  for (const [i, l] of t.split('\n').entries()) {
    const x = l.replace(/#.*/, '').trim();
    if (!x) continue;
    if (!/^\w+=/.test(x)) {
      return { erro: `Parse error in file ${CONF} line ${i + 1}: "${x.split(' ')[0]}"` };
    }
    const c = campos(x);
    if (c.nodename) {
      for (const n of abrirNomes(c.nodename)) {
        nos[n] = {
          cpus: +(c.cpus || 1),
          nucleos: +(c.sockets || 1) * +(c.corespersocket || 1),
          linhas: +(c.threadspercore || 1),
        };
      }
    }
    if (c.partitionname) fila = { nome: c.partitionname, nos: abrirNomes(c.nodes) };
  }
  return !Object.keys(nos).length || !fila
    ? {
        erro: diz(
          'No nodes or partition configured: slurm.conf precisa de NodeName e PartitionName',
        ),
      }
    : { nos, fila };
}

Object.assign(S.SERVICOS, {
  slurmctld: {
    nome: 'Slurm controller daemon',
    cmd: '/usr/sbin/slurmctld',
    checar(s) {
      const r = lerConf(s.arquivos[CONF] ?? '');
      if (s.cluster) s.cluster.conf = r.erro ? null : r;
      return r.erro ?? null;
    },
  },
  slurmd: { nome: 'Slurm node daemon', cmd: '/usr/sbin/slurmd' },
  munge: { nome: 'MUNGE authentication service', cmd: '/usr/sbin/munged' },
  chrony: { nome: 'chrony, an NTP client/server', cmd: '/usr/sbin/chronyd' },
  'nfs-server': { nome: 'NFS server and services', cmd: '/usr/sbin/rpc.nfsd' },
  warewulfd: { nome: 'Warewulf node provisioning service', cmd: '/usr/bin/wwctl server' },
  dhcpd: { nome: 'DHCPv4 Server Daemon', cmd: '/usr/sbin/dhcpd' },
  tftp: { nome: 'Tftp Server', cmd: '/usr/sbin/in.tftpd' },
  k3s: { nome: 'Lightweight Kubernetes', cmd: '/usr/local/bin/k3s server' },
});

export const usados = s => s.cluster.fila.filter(j => j.on).flatMap(j => j.nos);

/**
 * Como o Slurm vê cada worker. Pedir mais núcleos do que existem deixa o nó marcado até alguém
 * liberar.
 */
export function estadoNo(s, n) {
  const no = s.cluster.nos[n];
  const c = s.cluster.conf?.nos[n];
  if (!c) return null;
  if (!no?.on || !no.slurmd) return 'down*';
  if (c.cpus > FILAS || c.nucleos > NUCLEOS || c.nucleos * c.linhas > FILAS) {
    no.dreno = 'Low socket*core*thread count, Low CPUs';
  }
  return no.dreno ? 'drain' : usados(s).includes(n) ? 'alloc' : 'idle';
}

export const livres = s =>
  Object.keys(s.cluster.conf?.nos ?? {}).filter(n => estadoNo(s, n) === 'idle');

export const semControle = (c, o) =>
  c.s.servicos.slurmctld?.on
    ? null
    : erro(
        `${o}: error: Unable to contact slurm controller (connect failure)`,
        S.tem(c.s, 'slurm')
          ? diz('O chefe da fila está parado. Veja o motivo com: systemctl status slurmctld')
          : diz('O Slurm ainda não foi instalado.'),
      );

// fora da tabela: lei de Amdahl com a fração medida
const tempoPi = n => PI[n] ?? 34.8664 * (0.013 + 0.987 / Math.min(n, 21.5));

const TAM = [
  ['1 B', 0.25, 199.07],
  ['1 KiB', 0.36, 224.99],
  ['1 MiB', 124.68, 19531],
];

/** Escolhe os workers para n processos. Um por núcleo enquanto der; depois, dois por núcleo. */
export function escolher(s, n, N) {
  const l = livres(s);
  const total = Object.keys(s.cluster.conf.nos).length;
  const quer = N ?? Math.min(total, Math.ceil(n / NUCLEOS));
  if (quer > total || n > total * FILAS) return { nunca: true };
  const pega = Math.min(quer, l.length);
  return pega < (N ?? 1) || n > pega * FILAS || !l.length
    ? { espera: true }
    : { nos: l.slice(0, pega) };
}

/** O que cada programa faz quando o srun o espalha. Devolve { saida, t (segundos) } ou { erro }. */
export function programa(c, args, n, nos) {
  const { s } = c;
  const atrasado = nos.find(x => Math.abs(s.cluster.nos[x].relogio) > LIMITE);
  const sem = nos.find(x => !s.cluster.nos[x].nfs);
  const id = s.cluster.prox;
  if (atrasado) {
    return erro(
      `srun: error: Task launch for StepId=${id}.0 failed on node ${atrasado}: Job credential expired\nsrun: error: Application launch failed: Job credential expired`,
      diz('A credencial do munge tem hora marcada. Compare os relógios: pdsh -w c[1-4] date'),
    );
  }
  const [prog, ...resto] = args;
  const caminho = prog.includes('/') && S.caminho(s, prog);
  if (caminho) {
    const bin = s.arquivos[caminho];
    const falta = sem ?? (bin == null && nos[0]);
    if (falta) {
      return erro(
        `slurmstepd: error: execve(): ${prog}: No such file or directory\nsrun: error: ${falta}: task 0: Exited with exit code 2`,
        sem
          ? diz`O arquivo existe no master, mas o ${falta} não enxerga. Ele vem pela pasta compartilhada.`
          : diz('Compile antes: mpicc pi.c -o pi'),
      );
    }
    if (bin === 'ELF pi\n') {
      const t = tempoPi(n);
      s.cluster.medidas[n] = t;
      return {
        t,
        saida: diz`processos: ${n}\npi = 3.14159265358979\ntempo: ${t.toFixed(4)} s${PI[n] ? '' : diz(' (estimado)')}`,
      };
    }
    if (bin.startsWith('ELF pingpong')) {
      if (n !== 2) return erro(diz('pingpong: use exatamente 2 processos'));
      const k = nos.length > 1 ? 2 : 1;
      s.visto['ping' + k] = true;
      return {
        t: 0.6,
        saida: diz`de ${nos[0]} para ${nos[k - 1]}\ntamanho   ida e volta (us)\n${TAM.map(l => l[0].padEnd(10) + String(l[k]).padStart(16)).join('\n')}`,
      };
    }
    if (!/^#!/.test(bin)) return erro(`slurmstepd: error: execve(): ${prog}: Exec format error`);
  }
  const onde = Array.from({ length: n }, (_, i) => nos[Math.floor((i * nos.length) / n)]);
  if (prog === 'hostname') return { t: 0.2, saida: onde.join('\n') };
  const linha = args
    .map(x => (/[^\w./:=,@%+-]/.test(x) ? `'${x.replaceAll("'", `'\\''`)}'` : x))
    .join(' ');
  const saidas = Object.fromEntries(nos.map(x => [x, noWorker(s, x, linha, c.m, c.executar)]));
  const texto = r =>
    r.saida
      .filter(x => x.c !== 'dica')
      .map(x => x.t)
      .join('\n');
  const ruim = nos.find(x => saidas[x].cod);
  return ruim
    ? {
        ...erro(
          texto(saidas[ruim]) +
            `\nsrun: error: ${ruim}: task 0: Exited with exit code ${saidas[ruim].cod}`,
        ),
        t: 0.2,
      }
    : {
        t: 0.2,
        saida: onde
          .map(x => texto(saidas[x]))
          .filter(Boolean)
          .join('\n'),
      };
}

export function pedido(a) {
  // opções comuns ao srun, ao sbatch e às linhas #SBATCH
  const o = {};
  const l = [...a];
  while (l[0]?.[0] === '-') {
    const x = l.shift();
    const [k, v] = x.split(/=(.*)/s);
    const valor = () => v ?? l.shift();
    if (/^-n\d/.test(x)) {
      o.n = +x.slice(2);
    } else if (/^-N\d/.test(x)) {
      o.N = +x.slice(2);
    } else if (['-n', '--ntasks'].includes(k)) {
      o.n = +valor();
    } else if (['-N', '--nodes'].includes(k)) {
      o.N = +valor();
    } else if (['-J', '--job-name'].includes(k)) {
      o.nome = valor();
    } else if (['-o', '--output'].includes(k)) {
      o.arq = valor();
    } else if (['-w', '--nodelist'].includes(k)) {
      o.w = abrirNomes(valor());
    } else if (k === '--pty') {
      o.pty = true;
    } else if (
      /^(-t|--time|-p|--partition|-c|--cpus-per-task|--mem|--mpi|--ntasks-per-node)$/.test(k)
    ) {
      valor();
    } else {
      o.ruim ??= x;
    }
  }
  return { o, resto: l };
}

/**
 * Os trabalhos da fila andam quando a pessoa faz outra coisa: o squeue logo depois do sbatch ainda
 * mostra rodando.
 */
export function andar(s, linha, m, executar) {
  const cl = s.cluster;
  if (cl.trabalho) return;
  acertar(s);
  const olhando = /^\s*(sudo\s+)?(squeue|sinfo|scontrol|scancel|sbatch)\b/.test(linha);
  for (const j of [...cl.fila]) {
    if (j.on && (!olhando || ++j.olhares > 2)) {
      cl.fila = cl.fila.filter(x => x !== j);
      Object.assign(cl.medidas, j.medidas);
      S.gravar(s, j.arq, j.texto, false);
      cl.feitos.push({ id: j.id, nome: j.nome, n: j.n, cod: j.cod });
    } else if (!j.on) {
      comecar(s, j, m, executar);
    }
  }
}

export function comecar(s, j, m, executar) {
  if (!s.servicos.slurmctld?.on) return;
  const e = escolher(s, j.n, j.N);
  if (!e.nos) return;
  const t = structuredClone(s);
  Object.assign(t, { cwd: j.cwd, root: false });
  t.cluster.trabalho = { ...j, nos: e.nos };
  t.cluster.medidas = {};
  t.vars = { ...t.vars, SLURM_NTASKS: String(j.n), SLURM_JOB_ID: String(j.id) };
  const r = executar(t, `bash ${j.script}`, m); // a saída já fica pronta; quem espera é a fila
  Object.assign(j, {
    on: true,
    nos: e.nos,
    olhares: 0,
    cod: r.s.cod,
    medidas: r.s.cluster.medidas,
    texto:
      r.saida
        .filter(x => x.c !== 'dica')
        .map(x => x.t)
        .join('\n') + '\n',
  });
}
