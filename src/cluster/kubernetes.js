// Kubernetes (k3s): imagens, pods e o comando kubectl.
import { diz } from '../idioma.js';
import { erro, opcoes, tabela } from '../linux/comandos/apoio.js';
import { yaml } from '../linux/docker/compose.js';
import * as S from '../linux/sistema.js';

export const TOKEN = 'K10f3a9c27e51b8d4e6::server:7d20c9e4';
export const ARQ_TOKEN = '/var/lib/rancher/k3s/server/node-token';

// mem: quanto o programa usa, em Mi. queixa: por que ele cai ao ligar com esta configuração.
const IMGS = {
  'traefik/whoami': {
    porta: 80,
    mem: 9,
    porArg: 'port',
    log: p => `Starting up on port ${p}`,
    queixa: d =>
      /--porta\b/.test(d.args) &&
      'flag provided but not defined: -porta\nUsage of /whoami:\n  -name string\n        give me a name\n  -port string\n        give me a port number (default "80")',
  },
  nginx: {
    porta: 80,
    mem: 12,
    log: () => 'nginx/1.29.3\nstart worker processes',
    html: '<!DOCTYPE html>\n<html><head><title>Welcome to nginx!</title></head><body><h1>Welcome to nginx!</h1></body></html>\n',
  },
  'grafana/grafana': {
    porta: 3000,
    mem: 180,
    log: () => 'HTTP Server Listen address=[::]:3000',
    html: diz(
      '<!DOCTYPE html>\n<html><head><title>Grafana</title></head><body style="font-family:sans-serif;text-align:center;padding:15vh 20px"><h1>Grafana</h1><p>O painel está no ar.</p></body></html>\n',
    ),
  },
  postgres: {
    porta: 5432,
    mem: 70,
    log: () => 'database system is ready to accept connections',
    queixa: d =>
      !d.env.POSTGRES_PASSWORD &&
      'Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the superuser.',
  },
  redis: { porta: 6379, mem: 6, log: () => 'Ready to accept connections tcp' },
};

const imgK = d => IMGS[d.imagem.replace(/^docker\.io\/(library\/)?/, '').replace(/:[^/:]+$/, '')];

const emMi = t => {
  const [, n, u] = String(t).match(/^([\d.]+)(\w*)$/) ?? [];
  return n ? +n * ({ Mi: 1, M: 0.95, Gi: 1024, G: 954, Ki: 1 / 1024 }[u] ?? 1 / 1048576) : Infinity;
};

export function estadoPod(d) {
  const i = imgK(d);
  return !i
    ? 'ImagePullBackOff'
    : i.queixa?.(d)
      ? 'CrashLoopBackOff'
      : emMi(d.memoria) < i.mem
        ? 'OOMKilled'
        : 'Running';
}

const vivoK = (s, n) => n === 'master' || !!s.cluster.nos[n]?.on;

/**
 * O laço do Kubernetes: compara o que foi pedido com o que existe e corrige. Na vida real a troca
 * de uma máquina morta leva uns 5 minutos.
 */
export function acertar(s) {
  const k = s.cluster?.k3s;
  if (!k) return;
  for (const p of k.pods) p.fim = !vivoK(s, p.no);
  k.pods = k.pods.filter(
    p =>
      k.deps[p.dep] &&
      (p.fim || p.hash === S.codigo(JSON.stringify({ ...k.deps[p.dep], replicas: 0 }))),
  );
  const abertas = k.nos.filter(n => vivoK(s, n) && !k.fechados.includes(n));
  for (const [nome, d] of Object.entries(k.deps)) {
    const hash = S.codigo(JSON.stringify({ ...d, replicas: 0 }));
    const bons = k.pods.filter(p => p.dep === nome && !p.fim);
    for (const p of bons.slice(d.replicas)) k.pods.splice(k.pods.indexOf(p), 1);
    for (let i = bons.length; i < d.replicas && abertas.length; i++) {
      const no = abertas.toSorted(
        (a, b) =>
          k.pods.filter(p => p.no === a && !p.fim).length -
          k.pods.filter(p => p.no === b && !p.fim).length,
      )[0];
      k.pods.push({
        nome: `${nome}-${hash.slice(0, 9)}-${S.codigo(nome + k.serie++).slice(0, 5)}`,
        dep: nome,
        no,
        hash,
      });
    }
  }
  s.cluster.portas = Object.values(k.svcs)
    .filter(v => v.nodePort)
    .map(v => {
      const d = k.deps[v.app];
      const i = d && imgK(d);
      const porta = +(d?.args.match(/--port[= ]"?(\d+)/)?.[1] ?? i?.porta);
      return {
        porta: v.nodePort,
        proc: 'k3s-server',
        geral: true,
        respostas:
          d && estadoPod(d) === 'Running' && porta === v.alvo
            ? k.pods
                .filter(p => p.dep === v.app && !p.fim)
                .map(
                  p =>
                    i.html ??
                    `<!DOCTYPE html>\n<html><head><title>whoami</title></head><body><pre style="font-size:18px;padding:24px">Hostname: ${p.nome}\nIP: 10.42.${k.nos.indexOf(p.no)}.${7 + (p.nome.charCodeAt(p.nome.length - 1) % 40)}\nGET / HTTP/1.1\nHost: ${S.ipDe(s)}:${v.nodePort}</pre></body></html>\n`,
                )
            : [],
      };
    });
}

/** Lê um ou mais objetos de um arquivo YAML. */
function objetos(t) {
  return t
    .split(/^---\s*$/m)
    .filter(x => x.trim())
    .map(x => {
      const y = yaml(x, true);
      const nome = y.metadata?.name;
      if (!y.kind) throw Error('error validating data: kind not set');
      if (!nome) throw Error('error validating data: metadata.name is required');
      if (y.kind === 'Deployment') {
        const e = y.spec?.template?.spec?.containers?.[0];
        if (!e?.image) throw Error('spec.template.spec.containers[0].image: Required value');
        return {
          kind: 'deployment.apps',
          tipo: 'deps',
          nome,
          v: {
            replicas: +(y.spec.replicas ?? 1),
            imagem: e.image,
            args: Array.isArray(e.args) ? e.args.join(' ') : (e.args ?? ''),
            env: Object.fromEntries((e.env ?? []).map(v => [v.name, v.value])),
            memoria: e.resources?.limits?.memory ?? '16Gi',
          },
        };
      }
      if (y.kind === 'Service') {
        const p = y.spec?.ports?.[0];
        if (!p?.port) throw Error('spec.ports: Required value');
        return {
          kind: 'service',
          tipo: 'svcs',
          nome,
          v: {
            app: y.spec.selector?.app,
            porta: +p.port,
            alvo: +(p.targetPort ?? p.port),
            nodePort: y.spec.type === 'NodePort' ? +(p.nodePort ?? 30000 + nome.length * 7) : null,
          },
        };
      }
      throw Error(diz`no matches for kind "${y.kind}": o simulador conhece Deployment e Service`);
    });
}

export const colunas = l => {
  const w = l[0].map((_, i) => Math.max(...l.map(x => String(x[i]).length)));
  return tabela(
    l
      .map(x => x.map((v, i) => (i === x.length - 1 ? v : String(v).padEnd(w[i] + 3))).join(''))
      .join('\n'),
  );
};

export function kubectl(a, c) {
  const { s } = c;
  const k = s.cluster.k3s;
  if (!k || c.s.noNome) {
    return erro(
      'The connection to the server localhost:8080 was refused - did you specify the right host or port?',
      c.s.noNome
        ? diz('O kubectl fala com o servidor pelo master. Volte com exit.')
        : diz('O Kubernetes ainda não está instalado: curl -sfL https://get.k3s.io | sh -'),
    );
  }
  if (!c.root) {
    return erro(
      'error: error loading config file "/etc/rancher/k3s/k3s.yaml": open /etc/rancher/k3s/k3s.yaml: permission denied',
      diz('No k3s, a chave do cluster é do administrador. Use sudo kubectl.'),
    );
  }
  acertar(s);
  const o = opcoes(a, 'fonlc');
  const [verbo, ...r] = a.filter((x, i) => x[0] !== '-' && !/^(-f|-o|-n|-l|-c)$/.test(a[i - 1]));
  const arq = a[a.indexOf('-f') + 1];
  const largo = a.includes('wide');
  const ap = {
    po: 'pods',
    pod: 'pods',
    no: 'nodes',
    node: 'nodes',
    deploy: 'deployments',
    deployment: 'deployments',
    svc: 'services',
    service: 'services',
  };
  let [que, nome] = r[0]?.includes('/') ? r[0].split('/') : r;
  que = ap[que] ?? que;
  const naoTem = (t, n) =>
    erro(
      `Error from server (NotFound): ${t} "${n}" not found`,
      diz('Confira o nome com: sudo kubectl get pods'),
    );
  const linhaPod = p => {
    const e = estadoPod(k.deps[p.dep]);
    const bom = e === 'Running' && !p.fim;
    return [
      p.nome,
      bom ? '1/1' : '0/1',
      p.fim ? 'Terminating' : e,
      bom || p.fim || e === 'ImagePullBackOff' ? 0 : 5,
      '1m',
      ...(largo
        ? [`10.42.${k.nos.indexOf(p.no)}.${7 + (p.nome.charCodeAt(p.nome.length - 1) % 40)}`, p.no]
        : []),
    ];
  };
  const prontos = n =>
    k.pods.filter(p => p.dep === n && !p.fim && estadoPod(k.deps[n]) === 'Running').length;
  if (verbo === 'get') {
    s.visto['k' + que] = true;
    if (que === 'nodes') {
      return colunas([
        ['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'],
        ...k.nos.map(n => [
          n,
          (vivoK(s, n) ? 'Ready' : 'NotReady') +
            (k.fechados.includes(n) ? ',SchedulingDisabled' : ''),
          n === 'master' ? 'control-plane' : '<none>',
          '3m',
          'v1.34.2+k3s1',
        ]),
      ]);
    }
    if (que === 'pods') {
      s.visto.kpods = k.pods.length;
      if (k.pods.some(p => p.fim)) s.visto.kmorreu = true;
      return k.pods.length
        ? colunas([
            ['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', ...(largo ? ['IP', 'NODE'] : [])],
            ...k.pods.filter(p => !nome || p.nome === nome).map(linhaPod),
          ])
        : 'No resources found in default namespace.';
    }
    if (que === 'deployments') {
      return Object.keys(k.deps).length
        ? colunas([
            ['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE'],
            ...Object.entries(k.deps).map(([n, d]) => [
              n,
              `${prontos(n)}/${d.replicas}`,
              d.replicas,
              prontos(n),
              '1m',
            ]),
          ])
        : 'No resources found in default namespace.';
    }
    if (que === 'services') {
      return colunas([
        ['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'],
        ['kubernetes', 'ClusterIP', '10.43.0.1', '<none>', '443/TCP', '3m'],
        ...Object.entries(k.svcs).map(([n, v], i) => [
          n,
          v.nodePort ? 'NodePort' : 'ClusterIP',
          `10.43.12.${20 + i}`,
          '<none>',
          `${v.porta}${v.nodePort ? ':' + v.nodePort : ''}/TCP`,
          '1m',
        ]),
      ]);
    }
    return erro(
      `error: the server doesn't have a resource type "${que ?? ''}"`,
      diz('Aqui existem nodes, pods, deployments e services.'),
    );
  }
  if (verbo === 'apply' || (verbo === 'delete' && a.includes('-f'))) {
    const t = a.includes('-f') && c.ler(S.caminho(s, arq ?? ''));
    if (t == null || t === false) {
      return erro(
        a.includes('-f')
          ? `error: the path "${arq}" does not exist`
          : 'error: must specify one of -f and -k',
        diz('Exemplo: sudo kubectl apply -f site.yaml'),
      );
    }
    let l;
    try {
      l = objetos(t);
    } catch (e) {
      return erro(
        `error: ${e.message}`,
        diz('No YAML, cada nível tem dois espaços a mais, e Tab não vale.'),
      );
    }
    const saida = l
      .map(x => {
        const antes = k[x.tipo][x.nome];
        if (verbo === 'delete') {
          delete k[x.tipo][x.nome];
          return `${x.kind} "${x.nome}" deleted`;
        }
        k[x.tipo][x.nome] = x.v;
        return `${x.kind}/${x.nome} ${!antes ? 'created' : JSON.stringify(antes) === JSON.stringify(x.v) ? 'unchanged' : 'configured'}`;
      })
      .join('\n');
    acertar(s);
    return saida;
  }
  if (verbo === 'delete') {
    if (que === 'pods') {
      const i = k.pods.findIndex(p => p.nome === nome);
      if (i < 0) return naoTem('pods', nome);
      k.pods.splice(i, 1);
      acertar(s);
      return {
        saida: `pod "${nome}" deleted`,
        dica: diz('Veja de novo com get pods: o Deployment já criou outro no lugar.'),
      };
    }
    const t = que === 'services' ? 'svcs' : 'deps';
    if (!k[t][nome]) return naoTem(que ?? '', nome);
    delete k[t][nome];
    acertar(s);
    return `${que.replace(/s$/, '')} "${nome}" deleted`;
  }
  if (verbo === 'scale') {
    const n = +a.find(x => x.startsWith('--replicas'))?.split('=')[1];
    if (!k.deps[nome]) return naoTem('deployments.apps', nome);
    if (!Number.isInteger(n) || n < 0 || n > 100) {
      return erro(
        'error: The --replicas=COUNT flag is required, and COUNT must be greater than or equal to 0',
        diz('Exemplo: sudo kubectl scale deployment site --replicas=6'),
      );
    }
    k.deps[nome].replicas = n;
    acertar(s);
    return `deployment.apps/${nome} scaled`;
  }
  if (verbo === 'logs') {
    const n = r[0]?.includes('/') ? nome : r[0];
    const p = k.pods.find(x => x.nome === n && !x.fim) ?? k.pods.find(x => x.dep === n && !x.fim);
    if (!p) return naoTem('pods', n ?? '');
    const d = k.deps[p.dep];
    const i = imgK(d);
    const e = estadoPod(d);
    s.visto.klogs = true;
    return !i
      ? erro(
          `Error from server (BadRequest): container "${p.dep}" in pod "${p.nome}" is waiting to start: trying and failing to pull image`,
        )
      : i.queixa?.(d) ||
          (e === 'OOMKilled'
            ? {
                saida: 'starting',
                dica:
                  diz(
                    'Ele nem chega a reclamar: foi morto de fora. O motivo está em: sudo kubectl describe pod ',
                  ) + p.nome,
              }
            : i.log(d.args.match(/--port[= ]"?(\d+)/)?.[1] ?? i.porta));
  }
  if (verbo === 'describe') {
    if (que === 'nodes') {
      return tabela(
        k.nos
          .filter(n => !nome || n === nome)
          .map(
            n =>
              `Name:       ${n}\nReady:      ${vivoK(s, n)}\nPods:       ${k.pods.filter(p => p.no === n && !p.fim).length}`,
          )
          .join('\n\n'),
      );
    }
    const p = k.pods.find(x => x.nome === nome || (x.dep === nome && !x.fim));
    if (!p) return naoTem(que ?? 'pods', nome ?? '');
    const d = k.deps[p.dep];
    const e = estadoPod(d);
    const ruim = e !== 'Running';
    return tabela(
      `Name:         ${p.nome}\nNode:         ${p.no}\nImage:        ${d.imagem}\nArgs:         ${d.args || '<none>'}\nState:        ${ruim ? 'Waiting' : 'Running'}${ruim ? `\n  Reason:     ${e === 'OOMKilled' ? 'CrashLoopBackOff' : e}` : ''}${e === 'OOMKilled' ? '\nLast State:   Terminated\n  Reason:     OOMKilled\n  Exit Code:  137' : e === 'CrashLoopBackOff' ? '\nLast State:   Terminated\n  Reason:     Error\n  Exit Code:  2' : ''}\nLimits:\n  memory:     ${d.memoria}${e === 'OOMKilled' ? diz`\nUso no pico:  ${imgK(d).mem}Mi` : ''}`,
    );
  }
  if (verbo === 'top') {
    return colunas([
      ['NAME', 'CPU(cores)', 'CPU(%)', 'MEMORY(bytes)', 'MEMORY(%)'],
      ...k.nos
        .filter(n => vivoK(s, n))
        .map(n => {
          const mi =
            620 +
            k.pods
              .filter(p => p.no === n && !p.fim)
              .reduce((t, p) => t + (imgK(k.deps[p.dep])?.mem ?? 0), 0);
          return [n, '58m', '0%', `${mi}Mi`, `${Math.round(mi / 160)}%`];
        }),
    ]);
  }
  if (['cordon', 'uncordon', 'drain'].includes(verbo)) {
    const n = r[0];
    if (!k.nos.includes(n)) return naoTem('nodes', n ?? '');
    k.fechados = k.fechados.filter(x => x !== n);
    if (verbo !== 'uncordon') k.fechados.push(n);
    if (verbo === 'drain') k.pods = k.pods.filter(p => p.no !== n);
    acertar(s);
    return `node/${n} ${verbo === 'drain' ? 'drained' : verbo + 'ed'}`;
  }
  if (verbo === 'rollout') {
    const d = r[1]?.split('/').at(-1) ?? '';
    if (!k.deps[r[2] ?? d]) return naoTem('deployments.apps', r[2] ?? d);
    if (r[0] === 'restart') {
      k.pods = k.pods.filter(p => p.dep !== (r[2] ?? d));
      acertar(s);
      return `deployment.apps/${r[2] ?? d} restarted`;
    }
    return prontos(r[2] ?? d)
      ? `deployment "${r[2] ?? d}" successfully rolled out`
      : erro(`error: deployment "${r[2] ?? d}" exceeded its progress deadline`);
  }
  return erro(
    `error: unknown command "${verbo ?? ''}" for "kubectl"`,
    diz(
      'Aqui funcionam get, apply, delete, scale, logs, describe, top, drain, uncordon e rollout.',
    ),
  );
}
