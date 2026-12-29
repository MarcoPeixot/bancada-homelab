// Os computadores do cluster: um master e quatro workers.
// O estado mora em s.cluster, JSON puro. Cada worker é um Linux mínimo montado na hora, como nos
// contêineres. Os tempos do π foram medidos em um cluster de verdade; o resto é estimado, e a tela
// avisa.
import { diz } from '../idioma.js';
import { erro } from '../linux/comandos/apoio.js';
import * as S from '../linux/sistema.js';

export const num = (n, c = 1) => n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: c });
export const PC = 'm3080i3 so4-16 nvme';
export const NOS = ['c1', 'c2', 'c3', 'c4'];
export const MAQUINAS = ['master', ...NOS];
export const PI = { 1: 34.8664, 2: 17.4564, 4: 9.3902, 8: 4.7082, 16: 2.4007, 32: 1.6198 };
export const NUCLEOS = 4;
export const FILAS = 8;
export const LIMITE = 300; // por worker; LIMITE: segundos de atraso que o munge ainda aceita

/** c[1-4], c1,c3 e c[1,3] viram uma lista de nomes. */
export const abrirNomes = t =>
  [...String(t).matchAll(/([^,[\]]+)(?:\[([^\]]+)\])?/g)].flatMap(([, base, faixa]) =>
    !faixa
      ? [base]
      : faixa.split(',').flatMap(f => {
          const [a, b = a] = f.split('-').map(Number);
          return Array.from(
            { length: Math.min(64, Math.max(0, b - a + 1)) },
            (_, i) => base + (a + i),
          );
        }),
  );

export function fecharNomes(l) {
  const n = l.map(x => +x.match(/\d+$/)?.[0]);
  const base = l[0]?.replace(/\d+$/, '');
  if (l.length < 2) return l[0] ?? '';
  const f = [];
  for (const x of n) {
    const u = f.at(-1);
    if (u && x === u[1] + 1) {
      u[1] = x;
    } else {
      f.push([x, x]);
    }
  }
  return `${base}[${f.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(',')}]`;
}

export const novoNo = () => ({ on: true, relogio: 0, nfs: true, slurmd: true, dreno: null });
export const vivos = s => Object.keys(s.cluster.nos).filter(n => s.cluster.nos[n].on);

// ---- um worker visto por dentro
export const IP = n => `10.10.10.${10 + +n.match(/\d+$/)[0]}`;
export const PUB = '/opt/ohpc/pub';

function porNo(s, n, m) {
  const no = s.cluster.nos[n];
  const t = S.novoLinux({ usuario: s.usuario, host: n, disco: 'rede', distro: s.distro }, m);
  const casa = S.casa(s);
  Object.assign(t, {
    noNome: n,
    ip: IP(n),
    cluster: s.cluster,
    historico: s.historico,
    cwd: s.no?.nome === n && s.no.cwd ? s.no.cwd : casa,
    driver: s.driver,
    driverAtivo: s.driverAtivo,
    pacotes: [...new Set([...t.pacotes, ...s.pacotes])],
    servicos: {
      ssh: { on: true, auto: true },
      chrony: { on: !no.relogio, auto: true },
      munge: { on: true, auto: true },
      slurmd: { on: no.slurmd, auto: true },
    },
  });
  if (no.nfs) {
    for (const p of [casa, PUB]) {
      for (const q of [p, ...S.dentro(s, p)]) {
        if (S.existe(s, q)) {
          S.criarPasta(t, S.pai(q));
          t.arquivos[q] = s.arquivos[q];
          if (s.perm[q]) t.perm[q] = s.perm[q];
          if (s.pesos[q]) t.pesos[q] = s.pesos[q];
        }
      }
    }
  }
  if (!S.existe(t, t.cwd)) t.cwd = '/';
  return t;
}

/**
 * Roda uma linha em um worker e guarda o que mudou: a pasta pessoal é a mesma do master, pelo NFS.
 */
export function noWorker(s, n, linha, m, executar) {
  const no = s.cluster.nos[n];
  if (!no?.on) {
    return {
      saida: [{ t: `ssh: connect to host ${n} port 22: No route to host`, c: 'erro' }],
      cod: 255,
    };
  }
  const r = executar(porNo(s, n, m), linha, m);
  const t = r.s;
  const casa = S.casa(s);
  s.cluster = t.cluster;
  const novo = s.cluster.nos[n];
  novo.slurmd = !!t.servicos.slurmd?.on;
  if (no.nfs) {
    for (const p of S.dentro(s, casa)) if (!S.existe(t, p)) delete s.arquivos[p];
    for (const p of S.dentro(t, casa)) {
      s.arquivos[p] = t.arquivos[p];
      if (t.perm[p]) s.perm[p] = t.perm[p];
      if (t.pesos[p]) s.pesos[p] = t.pesos[p];
    }
  }
  if (r.acao?.tipo === 'desligar') {
    novo.on = false;
  } else if (r.acao?.tipo === 'reiniciar') {
    Object.assign(novo, { ...novoNo(), dreno: novo.dreno });
  }
  s.cluster.rpc = s.cluster.rpc.filter(x => x !== n || (novo.on && r.acao?.tipo !== 'reiniciar'));
  return { ...r, saida: r.saida, cod: t.cod, t };
}

/**
 * O endereço de fábrica da placa de rede de cada worker. É por ele que o master sabe quem é quem.
 */
export const MACS = {
  c1: 'd8:9e:f3:1a:20:c1',
  c2: 'd8:9e:f3:1a:20:7e',
  c3: 'd8:9e:f3:1b:04:35',
  c4: 'd8:9e:f3:19:e6:08',
};

export const manda = c =>
  c.s.noNome ? erro(diz`${c.nome}: error: faça isso no master`, diz('Volte com exit.')) : null;
