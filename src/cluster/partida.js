// Como cada objetivo começa, e o mesmo cluster de um objetivo para o outro.
import { diz } from '../idioma.js';
import * as S from '../linux/sistema.js';
import { MODELOS } from '../regras/desempenho.js';
import { PING_C, PI_C } from './comandos.js';
import { ARQS } from './ia.js';
import { ARQ_TOKEN, TOKEN, acertar } from './kubernetes.js';
import { IP, MACS, NOS, PUB, noWorker, novoNo } from './nos.js';
import { CABECA, CONF, SLURM } from './slurm.js';
import { novoWw } from './warewulf.js';

/** ssh c1 ou srun --pty: o terminal passa a ser o do worker, até o exit. */
export function dentroDoNo(s0, linha, m, executar) {
  const s = structuredClone(s0);
  const n = s.no.nome;
  if (/^\s*(exit|logout)\b/.test(linha)) {
    s.historico.push(linha.trim());
    s.no = null;
    return { s, saida: [{ t: s0.no.job ? 'exit' : `logout\nConnection to ${n} closed.` }] };
  }
  const r = noWorker(s, n, linha, m, executar);
  if (r.mais) return { s: s0, saida: [], mais: true };
  s.historico = [...s.historico, linha.trim()].slice(-200);
  if (!s.cluster.nos[n].on || r.acao) {
    s.no = ['nano', 'vim', 'limpar'].includes(r.acao?.tipo) ? s.no : null;
    if (!s.no) {
      return {
        s,
        saida: [...r.saida, { t: `Connection to ${n} closed by remote host.`, c: 'dica' }],
      };
    }
  } else {
    s.no.cwd = r.t.cwd;
  }
  acertar(s);
  return {
    s,
    saida: ['nano', 'vim'].includes(r.acao?.tipo)
      ? [
          ...r.saida,
          {
            t: diz(
              'Aqui o editor só abre no master. Saia com exit: a pasta pessoal é a mesma nos dois.',
            ),
            c: 'dica',
          },
        ]
      : r.saida,
    acao: r.acao?.tipo === 'limpar' ? r.acao : undefined,
  };
}

// ---- como cada objetivo começa
export function doZero(s) {
  s.cluster = {
    nos: {},
    conf: null,
    fila: [],
    feitos: [],
    prox: 1,
    medidas: {},
    portas: [],
    servindo: [],
    rpc: [],
    ray: [],
    lotes: {},
    k3s: null,
    ia: null,
    trabalho: null,
    ww: novoWw(),
  };
}

export const cadastro = n =>
  `wwctl node add --image=rocky-9 --profile=nodes --netname=default --ipaddr=${IP(n)} --hwaddr=${MACS[n]} ${n}`;

export function base(s, { slurm = true, conf = SLURM, nos = NOS, k3s = false } = {}) {
  s.cluster = {
    nos: Object.fromEntries(nos.map(n => [n, novoNo()])),
    conf: null,
    fila: [],
    feitos: [],
    prox: 1,
    medidas: {},
    portas: [],
    servindo: [],
    rpc: [],
    ray: [],
    lotes: {},
    k3s: null,
    ia: null,
    trabalho: null,
  };
  for (const p of ['/etc/slurm', PUB + '/modulefiles']) S.criarPasta(s, p);
  s.arquivos['/etc/hosts'] =
    `127.0.0.1 localhost\n10.10.10.1 ${s.host}\n` + nos.map(n => `${IP(n)} ${n}\n`).join('');
  s.pacotes.push('slurm', 'mpi');
  s.apt = true;
  Object.assign(s.servicos, {
    munge: { on: true, auto: true },
    chrony: { on: true, auto: true },
    'nfs-server': { on: true, auto: true },
  });
  // em um cluster, a rede isolada faz o papel do firewall
  if (s.servicos.firewalld) {
    s.servicos.firewalld = { on: false, auto: false };
    s.fw.ativo = false;
  }
  if (nos === NOS) {
    s.arquivos[CONF] = conf;
    s.servicos.slurmctld = { on: slurm, auto: slurm };
    const h = S.casa(s);
    s.arquivos[h + '/pi.c'] = PI_C;
    s.arquivos[h + '/pingpong.c'] = PING_C;
  }
  if (k3s) {
    s.cluster.k3s = {
      nos: ['master', ...nos],
      fechados: [],
      deps: {},
      svcs: {},
      pods: [],
      serie: 1,
    };
    s.servicos.k3s = { on: true, auto: true };
    S.criarPasta(s, S.pai(ARQ_TOKEN));
    s.arquivos[ARQ_TOKEN] = TOKEN + '\n';
  }
}

export const CONF_VAZIO =
  CABECA + diz('# aqui entram os workers (NodeName) e a fila (PartitionName)\n');

export function aulaSlurm(s) {
  const h = S.casa(s);
  s.arquivos[CONF] ??= CONF_VAZIO;
  s.servicos.slurmctld ??= { on: false, auto: false };
  s.arquivos[h + '/pi.c'] ??= PI_C;
  s.arquivos[h + '/pingpong.c'] ??= PING_C;
}

export function porModelos(s) {
  const d = S.casa(s) + '/modelos';
  S.criarPasta(s, d);
  for (const [f, k] of Object.entries(ARQS)) {
    s.arquivos[`${d}/${f}`] = 'GGUF\n';
    s.pesos[`${d}/${f}`] = MODELOS[k].arquivo;
  }
}

/**
 * guardados: um retrato do cluster ao fim de cada objetivo, do mais antigo ao mais novo.
 * s.cluster.feitas diz por quais ele passou.
 */
export function guardarCluster(guardados, s) {
  const f = s.cluster.feitas;
  // a base pronta não apaga o que a pessoa montou
  if (!f.includes('cl0') && guardados.some(g => g.cluster.feitas.includes('cl0'))) return guardados;
  return [
    ...guardados.filter(
      g => g.cluster.feitas.length < f.length && g.cluster.feitas.every(x => f.includes(x)),
    ),
    s,
  ];
}

/**
 * O retrato de onde este objetivo pode continuar. O do Slurm só continua do cluster montado do
 * zero: na base pronta ele já vem configurado.
 */
export const deOnde = (guardados, x) =>
  !x.segue
    ? null
    : (guardados.findLast(
        g =>
          !g.cluster.feitas.includes(x.id) && (x.id !== 'cl1' || g.cluster.feitas.includes('cl0')),
      ) ?? null);

/** O cluster guardado, religado e pronto para o próximo objetivo. */
export function seguirCluster(guardado, x) {
  const s = structuredClone(guardado);
  const cl = s.cluster;
  for (const n of NOS) cl.nos[n] = novoNo();
  Object.assign(cl, {
    fila: [],
    trabalho: null,
    ia: null,
    rpc: [],
    ray: [],
    portas: [],
    servindo: [],
  });
  Object.assign(s, { historico: [], visto: {}, vars: {}, no: null, cwd: S.casa(s) });
  x.segue(s);
  acertar(s);
  return s;
}
