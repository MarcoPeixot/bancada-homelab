// Trilha Cluster: um master, os workers e os programas que dividem o trabalho entre eles. Sem DOM.
// O estado mora em s.cluster, JSON puro. Cada worker é um Linux mínimo montado na hora, como nos contêineres.
// Tempos do π e do ping-pong medidos em um cluster de verdade. O resto é estimado e a tela avisa.
import * as S from './sistema.js';
import { SISTEMA } from './comandos.js';
import { DICA_SUDO, erro, opcoes, tabela } from './arquivos.js';
import { yaml } from './docker.js';
import { P } from './aulas.js';
import { MODELOS, rodar } from './regras.js';

const num = (n, c = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: c });
export const PC = 'm3080i3 so4-16 nvme', NOS = ['c1', 'c2', 'c3', 'c4'];
export const PI = { 1: 34.8664, 2: 17.4564, 4: 9.3902, 8: 4.7082, 16: 2.4007, 32: 1.6198 };
const NUCLEOS = 4, FILAS = 8, LIMITE = 300; // por worker; LIMITE: segundos de atraso que o munge ainda aceita

/** c[1-4], c1,c3 e c[1,3] viram uma lista de nomes. */
export const abrirNomes = t => [...String(t).matchAll(/([^,[\]]+)(?:\[([^\]]+)\])?/g)].flatMap(([, base, faixa]) => !faixa ? [base] : faixa.split(',').flatMap(f => { const [a, b = a] = f.split('-').map(Number); return Array.from({ length: Math.min(64, Math.max(0, b - a + 1)) }, (_, i) => base + (a + i)); }));
export function fecharNomes(l) {
  const n = l.map(x => +x.match(/\d+$/)?.[0]), base = l[0]?.replace(/\d+$/, ''); if (l.length < 2) return l[0] ?? '';
  const f = []; for (const x of n) { const u = f.at(-1); if (u && x === u[1] + 1) u[1] = x; else f.push([x, x]); }
  return `${base}[${f.map(([a, b]) => a === b ? a : `${a}-${b}`).join(',')}]`;
}
const novoNo = () => ({ on: true, relogio: 0, nfs: true, slurmd: true, dreno: null });
export const vivos = s => Object.keys(s.cluster.nos).filter(n => s.cluster.nos[n].on);

// ---- um worker visto por dentro
const IP = n => `10.10.10.${10 + +n.match(/\d+$/)[0]}`, PUB = '/opt/ohpc/pub';
function porNo(s, n, m) {
  const no = s.cluster.nos[n], t = S.novoLinux({ usuario: s.usuario, host: n, disco: 'rede', distro: s.distro }, m), casa = S.casa(s);
  Object.assign(t, { noNome: n, ip: IP(n), cluster: s.cluster, historico: s.historico, cwd: s.no?.nome === n && s.no.cwd ? s.no.cwd : casa, driver: s.driver, driverAtivo: s.driverAtivo, pacotes: [...new Set([...t.pacotes, ...s.pacotes])], servicos: { ssh: { on: true, auto: true }, chrony: { on: !no.relogio, auto: true }, munge: { on: true, auto: true }, slurmd: { on: no.slurmd, auto: true } } });
  if (no.nfs) for (const p of [casa, PUB]) for (const q of [p, ...S.dentro(s, p)]) if (S.existe(s, q)) { S.criarPasta(t, S.pai(q)); t.arquivos[q] = s.arquivos[q]; if (s.perm[q]) t.perm[q] = s.perm[q]; if (s.pesos[q]) t.pesos[q] = s.pesos[q]; }
  if (!S.existe(t, t.cwd)) t.cwd = '/';
  return t;
}
/** Roda uma linha em um worker e guarda o que mudou: a pasta pessoal é a mesma do master, pelo NFS. */
function noWorker(s, n, linha, m, executar) {
  const no = s.cluster.nos[n];
  if (!no?.on) return { saida: [{ t: `ssh: connect to host ${n} port 22: No route to host`, c: 'erro' }], cod: 255 };
  const r = executar(porNo(s, n, m), linha, m), t = r.s, casa = S.casa(s); s.cluster = t.cluster; const novo = s.cluster.nos[n];
  novo.slurmd = !!t.servicos.slurmd?.on;
  if (no.nfs) { for (const p of S.dentro(s, casa)) if (!S.existe(t, p)) delete s.arquivos[p]; for (const p of S.dentro(t, casa)) { s.arquivos[p] = t.arquivos[p]; if (t.perm[p]) s.perm[p] = t.perm[p]; if (t.pesos[p]) s.pesos[p] = t.pesos[p]; } }
  if (r.acao?.tipo === 'desligar') novo.on = false; else if (r.acao?.tipo === 'reiniciar') Object.assign(novo, { ...novoNo(), dreno: novo.dreno });
  s.cluster.rpc = s.cluster.rpc.filter(x => x !== n || (novo.on && r.acao?.tipo !== 'reiniciar'));
  return { ...r, saida: r.saida, cod: t.cod, t };
}
/** ssh c1 ou srun --pty: o terminal passa a ser o do worker, até o exit. */
export function dentroDoNo(s0, linha, m, executar) {
  const s = structuredClone(s0), n = s.no.nome;
  if (/^\s*(exit|logout)\b/.test(linha)) { s.historico.push(linha.trim()); s.no = null; return { s, saida: [{ t: s0.no.job ? 'exit' : `logout\nConnection to ${n} closed.` }] }; }
  const r = noWorker(s, n, linha, m, executar); if (r.mais) return { s: s0, saida: [], mais: true };
  s.historico = [...s.historico, linha.trim()].slice(-200);
  if (!s.cluster.nos[n].on || r.acao) { s.no = ['nano', 'vim', 'limpar'].includes(r.acao?.tipo) ? s.no : null; if (!s.no) return { s, saida: [...r.saida, { t: `Connection to ${n} closed by remote host.`, c: 'dica' }] }; }
  else s.no.cwd = r.t.cwd;
  acertar(s);
  return { s, saida: ['nano', 'vim'].includes(r.acao?.tipo) ? [...r.saida, { t: 'Aqui o editor só abre no master. Saia com exit: a pasta pessoal é a mesma nos dois.', c: 'dica' }] : r.saida, acao: r.acao?.tipo === 'limpar' ? r.acao : undefined };
}

// ---- Slurm
export const CONF = '/etc/slurm/slurm.conf';
const CABECA = 'ClusterName=laboratorio\nSlurmctldHost=master\nAuthType=auth/munge\nSelectType=select/cons_tres\nReturnToService=1\n\n';
export const SLURM = CABECA + '# os workers: quantos núcleos cada um tem de verdade\nNodeName=c[1-4] CPUs=8 Sockets=1 CoresPerSocket=4 ThreadsPerCore=2 State=UNKNOWN\n\n# a fila\nPartitionName=normal Nodes=c[1-4] Default=YES MaxTime=1-00:00:00 State=UP\n';
/** Lê o slurm.conf. Devolve { nos, fila } ou { erro }. */
export function lerConf(t) {
  const nos = {}, campos = l => Object.fromEntries(l.split(/\s+/).map(x => x.split('=')).map(([k, v]) => [k.toLowerCase(), v ?? ''])); let fila = null;
  for (const [i, l] of t.split('\n').entries()) {
    const x = l.replace(/#.*/, '').trim(); if (!x) continue;
    if (!/^\w+=/.test(x)) return { erro: `Parse error in file ${CONF} line ${i + 1}: "${x.split(' ')[0]}"` };
    const c = campos(x);
    if (c.nodename) for (const n of abrirNomes(c.nodename)) nos[n] = { cpus: +(c.cpus || 1), nucleos: +(c.sockets || 1) * +(c.corespersocket || 1), linhas: +(c.threadspercore || 1) };
    if (c.partitionname) fila = { nome: c.partitionname, nos: abrirNomes(c.nodes) };
  }
  return !Object.keys(nos).length || !fila ? { erro: 'No nodes or partition configured: slurm.conf precisa de NodeName e PartitionName' } : { nos, fila };
}
Object.assign(S.SERVICOS, {
  slurmctld: { nome: 'Slurm controller daemon', cmd: '/usr/sbin/slurmctld', checar(s) { const r = lerConf(s.arquivos[CONF] ?? ''); if (s.cluster) s.cluster.conf = r.erro ? null : r; return r.erro ?? null; } },
  slurmd: { nome: 'Slurm node daemon', cmd: '/usr/sbin/slurmd' }, munge: { nome: 'MUNGE authentication service', cmd: '/usr/sbin/munged' }, chrony: { nome: 'chrony, an NTP client/server', cmd: '/usr/sbin/chronyd' }, 'nfs-server': { nome: 'NFS server and services', cmd: '/usr/sbin/rpc.nfsd' }, warewulfd: { nome: 'Warewulf node provisioning service', cmd: '/usr/bin/wwctl server' }, dhcpd: { nome: 'DHCPv4 Server Daemon', cmd: '/usr/sbin/dhcpd' }, tftp: { nome: 'Tftp Server', cmd: '/usr/sbin/in.tftpd' }, k3s: { nome: 'Lightweight Kubernetes', cmd: '/usr/local/bin/k3s server' },
});
export const usados = s => s.cluster.fila.filter(j => j.on).flatMap(j => j.nos);
/** Como o Slurm vê cada worker. Pedir mais núcleos do que existem deixa o nó marcado até alguém liberar. */
export function estadoNo(s, n) {
  const no = s.cluster.nos[n], c = s.cluster.conf?.nos[n]; if (!c) return null;
  if (!no?.on || !no.slurmd) return 'down*';
  if (c.cpus > FILAS || c.nucleos > NUCLEOS || c.nucleos * c.linhas > FILAS) no.dreno = 'Low socket*core*thread count, Low CPUs';
  return no.dreno ? 'drain' : usados(s).includes(n) ? 'alloc' : 'idle';
}
const livres = s => Object.keys(s.cluster.conf?.nos ?? {}).filter(n => estadoNo(s, n) === 'idle');
const semControle = (c, o) => c.s.servicos.slurmctld?.on ? null : erro(`${o}: error: Unable to contact slurm controller (connect failure)`, S.tem(c.s, 'slurm') ? 'O chefe da fila está parado. Veja o motivo com: systemctl status slurmctld' : 'O Slurm ainda não foi instalado.');
const tempoPi = n => PI[n] ?? 34.8664 * (0.013 + 0.987 / Math.min(n, 21.5)); // fora da tabela: lei de Amdahl com a fração medida
const TAM = [['1 B', 0.25, 199.07], ['1 KiB', 0.36, 224.99], ['1 MiB', 124.68, 19531]];
/** Escolhe os workers para n processos. Um por núcleo enquanto der; depois, dois por núcleo. */
function escolher(s, n, N) {
  const l = livres(s), total = Object.keys(s.cluster.conf.nos).length, quer = N ?? Math.min(total, Math.ceil(n / NUCLEOS));
  if (quer > total || n > total * FILAS) return { nunca: true };
  const pega = Math.min(quer, l.length); return pega < (N ?? 1) || n > pega * FILAS || !l.length ? { espera: true } : { nos: l.slice(0, pega) };
}
/** O que cada programa faz quando o srun o espalha. Devolve { saida, t (segundos) } ou { erro }. */
function programa(c, args, n, nos) {
  const { s } = c, atrasado = nos.find(x => Math.abs(s.cluster.nos[x].relogio) > LIMITE), sem = nos.find(x => !s.cluster.nos[x].nfs), id = s.cluster.prox;
  if (atrasado) return erro(`srun: error: Task launch for StepId=${id}.0 failed on node ${atrasado}: Job credential expired\nsrun: error: Application launch failed: Job credential expired`, 'A credencial do munge tem hora marcada. Compare os relógios: pdsh -w c[1-4] date');
  const [prog, ...resto] = args, caminho = prog.includes('/') && S.caminho(s, prog);
  if (caminho) {
    const bin = s.arquivos[caminho], falta = sem ?? (bin == null && nos[0]);
    if (falta) return erro(`slurmstepd: error: execve(): ${prog}: No such file or directory\nsrun: error: ${falta}: task 0: Exited with exit code 2`, sem ? `O arquivo existe no master, mas o ${falta} não enxerga. Ele vem pela pasta compartilhada.` : 'Compile antes: mpicc pi.c -o pi');
    if (bin === 'ELF pi\n') { const t = tempoPi(n); s.cluster.medidas[n] = t; return { t, saida: `processos: ${n}\npi = 3.14159265358979\ntempo: ${t.toFixed(4)} s${PI[n] ? '' : ' (estimado)'}` }; }
    if (bin.startsWith('ELF pingpong')) { if (n !== 2) return erro('pingpong: use exatamente 2 processos'); const k = nos.length > 1 ? 2 : 1; s.visto['ping' + k] = true; return { t: 0.6, saida: `de ${nos[0]} para ${nos[k - 1]}\ntamanho   ida e volta (us)\n${TAM.map(l => l[0].padEnd(10) + String(l[k]).padStart(16)).join('\n')}` }; }
    if (!/^#!/.test(bin)) return erro(`slurmstepd: error: execve(): ${prog}: Exec format error`);
  }
  const onde = Array.from({ length: n }, (_, i) => nos[Math.floor(i * nos.length / n)]);
  if (prog === 'hostname') return { t: 0.2, saida: onde.join('\n') };
  const linha = args.map(x => /[^\w./:=,@%+-]/.test(x) ? `'${x.replaceAll("'", `'\\''`)}'` : x).join(' '), saidas = Object.fromEntries(nos.map(x => [x, noWorker(s, x, linha, c.m, c.executar)]));
  const texto = r => r.saida.filter(x => x.c !== 'dica').map(x => x.t).join('\n'), ruim = nos.find(x => saidas[x].cod);
  return ruim ? { ...erro(texto(saidas[ruim]) + `\nsrun: error: ${ruim}: task 0: Exited with exit code ${saidas[ruim].cod}`), t: 0.2 } : { t: 0.2, saida: onde.map(x => texto(saidas[x])).filter(Boolean).join('\n') };
}
function pedido(a) { // opções comuns ao srun, ao sbatch e às linhas #SBATCH
  const o = {}, l = [...a];
  while (l[0]?.[0] === '-') { const x = l.shift(), [k, v] = x.split(/=(.*)/s), valor = () => v ?? l.shift(); if (/^-n\d/.test(x)) o.n = +x.slice(2); else if (/^-N\d/.test(x)) o.N = +x.slice(2); else if (['-n', '--ntasks'].includes(k)) o.n = +valor(); else if (['-N', '--nodes'].includes(k)) o.N = +valor(); else if (['-J', '--job-name'].includes(k)) o.nome = valor(); else if (['-o', '--output'].includes(k)) o.arq = valor(); else if (['-w', '--nodelist'].includes(k)) o.w = abrirNomes(valor()); else if (k === '--pty') o.pty = true; else if (/^(-t|--time|-p|--partition|-c|--cpus-per-task|--mem|--mpi|--ntasks-per-node)$/.test(k)) valor(); else o.ruim ??= x; }
  return { o, resto: l };
}
/** Os trabalhos da fila andam quando a pessoa faz outra coisa: o squeue logo depois do sbatch ainda mostra rodando. */
export function andar(s, linha, m, executar) {
  const cl = s.cluster; if (cl.trabalho) return; acertar(s);
  const olhando = /^\s*(sudo\s+)?(squeue|sinfo|scontrol|scancel|sbatch)\b/.test(linha);
  for (const j of [...cl.fila]) {
    if (j.on && (!olhando || ++j.olhares > 2)) { cl.fila = cl.fila.filter(x => x !== j); Object.assign(cl.medidas, j.medidas); S.gravar(s, j.arq, j.texto, false); cl.feitos.push({ id: j.id, nome: j.nome, n: j.n, cod: j.cod }); }
    else if (!j.on) comecar(s, j, m, executar);
  }
}
function comecar(s, j, m, executar) {
  if (!s.servicos.slurmctld?.on) return; const e = escolher(s, j.n, j.N); if (!e.nos) return;
  const t = structuredClone(s); Object.assign(t, { cwd: j.cwd, root: false }); t.cluster.trabalho = { ...j, nos: e.nos }; t.cluster.medidas = {}; t.vars = { ...t.vars, SLURM_NTASKS: String(j.n), SLURM_JOB_ID: String(j.id) };
  const r = executar(t, `bash ${j.script}`, m); // a saída já fica pronta; quem espera é a fila
  Object.assign(j, { on: true, nos: e.nos, olhares: 0, cod: r.s.cod, medidas: r.s.cluster.medidas, texto: r.saida.filter(x => x.c !== 'dica').map(x => x.t).join('\n') + '\n' });
}

// ---- Kubernetes (k3s)
const TOKEN = 'K10f3a9c27e51b8d4e6::server:7d20c9e4', ARQ_TOKEN = '/var/lib/rancher/k3s/server/node-token';
// mem: quanto o programa usa, em Mi. queixa: por que ele cai ao ligar com esta configuração.
const IMGS = {
  'traefik/whoami': { porta: 80, mem: 9, porArg: 'port', log: p => `Starting up on port ${p}`, queixa: d => /--porta\b/.test(d.args) && 'flag provided but not defined: -porta\nUsage of /whoami:\n  -name string\n        give me a name\n  -port string\n        give me a port number (default "80")' },
  nginx: { porta: 80, mem: 12, log: () => 'nginx/1.29.3\nstart worker processes', html: '<!DOCTYPE html>\n<html><head><title>Welcome to nginx!</title></head><body><h1>Welcome to nginx!</h1></body></html>\n' },
  'grafana/grafana': { porta: 3000, mem: 180, log: () => 'HTTP Server Listen address=[::]:3000', html: '<!DOCTYPE html>\n<html><head><title>Grafana</title></head><body style="font-family:sans-serif;text-align:center;padding:15vh 20px"><h1>Grafana</h1><p>O painel está no ar.</p></body></html>\n' },
  postgres: { porta: 5432, mem: 70, log: () => 'database system is ready to accept connections', queixa: d => !d.env.POSTGRES_PASSWORD && 'Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the superuser.' },
  redis: { porta: 6379, mem: 6, log: () => 'Ready to accept connections tcp' },
};
const imgK = d => IMGS[d.imagem.replace(/^docker\.io\/(library\/)?/, '').replace(/:[^/:]+$/, '')];
const emMi = t => { const [, n, u] = String(t).match(/^([\d.]+)(\w*)$/) ?? []; return n ? +n * ({ Mi: 1, M: 0.95, Gi: 1024, G: 954, Ki: 1 / 1024 }[u] ?? 1 / 1048576) : Infinity; };
export function estadoPod(d) { const i = imgK(d); return !i ? 'ImagePullBackOff' : i.queixa?.(d) ? 'CrashLoopBackOff' : emMi(d.memoria) < i.mem ? 'OOMKilled' : 'Running'; }
const vivoK = (s, n) => n === 'master' || !!s.cluster.nos[n]?.on;
/** O laço do Kubernetes: compara o que foi pedido com o que existe e corrige. Na vida real a troca de uma máquina morta leva uns 5 minutos. */
export function acertar(s) {
  const k = s.cluster?.k3s; if (!k) return;
  for (const p of k.pods) p.fim = !vivoK(s, p.no);
  k.pods = k.pods.filter(p => k.deps[p.dep] && (p.fim || p.hash === S.codigo(JSON.stringify({ ...k.deps[p.dep], replicas: 0 }))));
  const abertas = k.nos.filter(n => vivoK(s, n) && !k.fechados.includes(n));
  for (const [nome, d] of Object.entries(k.deps)) {
    const hash = S.codigo(JSON.stringify({ ...d, replicas: 0 })), bons = k.pods.filter(p => p.dep === nome && !p.fim);
    for (const p of bons.slice(d.replicas)) k.pods.splice(k.pods.indexOf(p), 1);
    for (let i = bons.length; i < d.replicas && abertas.length; i++) { const no = abertas.toSorted((a, b) => k.pods.filter(p => p.no === a && !p.fim).length - k.pods.filter(p => p.no === b && !p.fim).length)[0]; k.pods.push({ nome: `${nome}-${hash.slice(0, 9)}-${S.codigo(nome + k.serie++).slice(0, 5)}`, dep: nome, no, hash }); }
  }
  s.cluster.portas = Object.values(k.svcs).filter(v => v.nodePort).map(v => { const d = k.deps[v.app], i = d && imgK(d), porta = +(d?.args.match(/--port[= ]"?(\d+)/)?.[1] ?? i?.porta);
    return { porta: v.nodePort, proc: 'k3s-server', geral: true, respostas: d && estadoPod(d) === 'Running' && porta === v.alvo ? k.pods.filter(p => p.dep === v.app && !p.fim).map(p => i.html ?? `<!DOCTYPE html>\n<html><head><title>whoami</title></head><body><pre style="font-size:18px;padding:24px">Hostname: ${p.nome}\nIP: 10.42.${k.nos.indexOf(p.no)}.${7 + p.nome.charCodeAt(p.nome.length - 1) % 40}\nGET / HTTP/1.1\nHost: ${S.ipDe(s)}:${v.nodePort}</pre></body></html>\n`) : [] }; });
}
/** Lê um ou mais objetos de um arquivo YAML. */
function objetos(t) {
  return t.split(/^---\s*$/m).filter(x => x.trim()).map(x => {
    const y = yaml(x, true), nome = y.metadata?.name; if (!y.kind) throw Error('error validating data: kind not set'); if (!nome) throw Error('error validating data: metadata.name is required');
    if (y.kind === 'Deployment') { const e = y.spec?.template?.spec?.containers?.[0]; if (!e?.image) throw Error('spec.template.spec.containers[0].image: Required value'); return { kind: 'deployment.apps', tipo: 'deps', nome, v: { replicas: +(y.spec.replicas ?? 1), imagem: e.image, args: Array.isArray(e.args) ? e.args.join(' ') : e.args ?? '', env: Object.fromEntries((e.env ?? []).map(v => [v.name, v.value])), memoria: e.resources?.limits?.memory ?? '16Gi' } }; }
    if (y.kind === 'Service') { const p = y.spec?.ports?.[0]; if (!p?.port) throw Error('spec.ports: Required value'); return { kind: 'service', tipo: 'svcs', nome, v: { app: y.spec.selector?.app, porta: +p.port, alvo: +(p.targetPort ?? p.port), nodePort: y.spec.type === 'NodePort' ? +(p.nodePort ?? 30000 + nome.length * 7) : null } }; }
    throw Error(`no matches for kind "${y.kind}": o simulador conhece Deployment e Service`);
  });
}
const colunas = l => { const w = l[0].map((_, i) => Math.max(...l.map(x => String(x[i]).length))); return tabela(l.map(x => x.map((v, i) => i === x.length - 1 ? v : String(v).padEnd(w[i] + 3)).join('')).join('\n')); };
function kubectl(a, c) {
  const { s } = c, k = s.cluster.k3s; if (!k || c.s.noNome) return erro('The connection to the server localhost:8080 was refused - did you specify the right host or port?', c.s.noNome ? 'O kubectl fala com o servidor pelo master. Volte com exit.' : 'O Kubernetes ainda não está instalado: curl -sfL https://get.k3s.io | sh -');
  if (!c.root) return erro('error: error loading config file "/etc/rancher/k3s/k3s.yaml": open /etc/rancher/k3s/k3s.yaml: permission denied', 'No k3s, a chave do cluster é do administrador. Use sudo kubectl.');
  acertar(s);
  const o = opcoes(a, 'fonlc'), [verbo, ...r] = a.filter((x, i) => x[0] !== '-' && !/^(-f|-o|-n|-l|-c)$/.test(a[i - 1])), arq = a[a.indexOf('-f') + 1], largo = a.includes('wide'), ap = { po: 'pods', pod: 'pods', no: 'nodes', node: 'nodes', deploy: 'deployments', deployment: 'deployments', svc: 'services', service: 'services' };
  let [que, nome] = r[0]?.includes('/') ? r[0].split('/') : r; que = ap[que] ?? que; const naoTem = (t, n) => erro(`Error from server (NotFound): ${t} "${n}" not found`, 'Confira o nome com: sudo kubectl get pods');
  const linhaPod = p => { const e = estadoPod(k.deps[p.dep]), bom = e === 'Running' && !p.fim; return [p.nome, bom ? '1/1' : '0/1', p.fim ? 'Terminating' : e, bom || p.fim || e === 'ImagePullBackOff' ? 0 : 5, '1m', ...(largo ? [`10.42.${k.nos.indexOf(p.no)}.${7 + p.nome.charCodeAt(p.nome.length - 1) % 40}`, p.no] : [])]; }, prontos = n => k.pods.filter(p => p.dep === n && !p.fim && estadoPod(k.deps[n]) === 'Running').length;
  if (verbo === 'get') {
    s.visto['k' + que] = true;
    if (que === 'nodes') return colunas([['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'], ...k.nos.map(n => [n, (vivoK(s, n) ? 'Ready' : 'NotReady') + (k.fechados.includes(n) ? ',SchedulingDisabled' : ''), n === 'master' ? 'control-plane' : '<none>', '3m', 'v1.34.2+k3s1'])]);
    if (que === 'pods') { s.visto.kpods = k.pods.length; if (k.pods.some(p => p.fim)) s.visto.kmorreu = true; return k.pods.length ? colunas([['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', ...(largo ? ['IP', 'NODE'] : [])], ...k.pods.filter(p => !nome || p.nome === nome).map(linhaPod)]) : 'No resources found in default namespace.'; }
    if (que === 'deployments') return Object.keys(k.deps).length ? colunas([['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE'], ...Object.entries(k.deps).map(([n, d]) => [n, `${prontos(n)}/${d.replicas}`, d.replicas, prontos(n), '1m'])]) : 'No resources found in default namespace.';
    if (que === 'services') return colunas([['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'], ['kubernetes', 'ClusterIP', '10.43.0.1', '<none>', '443/TCP', '3m'], ...Object.entries(k.svcs).map(([n, v], i) => [n, v.nodePort ? 'NodePort' : 'ClusterIP', `10.43.12.${20 + i}`, '<none>', `${v.porta}${v.nodePort ? ':' + v.nodePort : ''}/TCP`, '1m'])]);
    return erro(`error: the server doesn't have a resource type "${que ?? ''}"`, 'Aqui existem nodes, pods, deployments e services.');
  }
  if (verbo === 'apply' || (verbo === 'delete' && a.includes('-f'))) {
    const t = a.includes('-f') && c.ler(S.caminho(s, arq ?? '')); if (t == null || t === false) return erro(a.includes('-f') ? `error: the path "${arq}" does not exist` : 'error: must specify one of -f and -k', 'Exemplo: sudo kubectl apply -f site.yaml');
    let l; try { l = objetos(t); } catch (e) { return erro(`error: ${e.message}`, 'No YAML, cada nível tem dois espaços a mais, e Tab não vale.'); }
    const saida = l.map(x => { const antes = k[x.tipo][x.nome]; if (verbo === 'delete') { delete k[x.tipo][x.nome]; return `${x.kind} "${x.nome}" deleted`; } k[x.tipo][x.nome] = x.v; return `${x.kind}/${x.nome} ${!antes ? 'created' : JSON.stringify(antes) === JSON.stringify(x.v) ? 'unchanged' : 'configured'}`; }).join('\n');
    acertar(s); return saida;
  }
  if (verbo === 'delete') { if (que === 'pods') { const i = k.pods.findIndex(p => p.nome === nome); if (i < 0) return naoTem('pods', nome); k.pods.splice(i, 1); acertar(s); return { saida: `pod "${nome}" deleted`, dica: 'Veja de novo com get pods: o Deployment já criou outro no lugar.' }; } const t = que === 'services' ? 'svcs' : 'deps'; if (!k[t][nome]) return naoTem(que ?? '', nome); delete k[t][nome]; acertar(s); return `${que.replace(/s$/, '')} "${nome}" deleted`; }
  if (verbo === 'scale') { const n = +(a.find(x => x.startsWith('--replicas'))?.split('=')[1]); if (!k.deps[nome]) return naoTem('deployments.apps', nome); if (!Number.isInteger(n) || n < 0 || n > 100) return erro('error: The --replicas=COUNT flag is required, and COUNT must be greater than or equal to 0', 'Exemplo: sudo kubectl scale deployment site --replicas=6'); k.deps[nome].replicas = n; acertar(s); return `deployment.apps/${nome} scaled`; }
  if (verbo === 'logs') { const n = r[0]?.includes('/') ? nome : r[0], p = k.pods.find(x => x.nome === n && !x.fim) ?? k.pods.find(x => x.dep === n && !x.fim); if (!p) return naoTem('pods', n ?? ''); const d = k.deps[p.dep], i = imgK(d), e = estadoPod(d); s.visto.klogs = true; return !i ? erro(`Error from server (BadRequest): container "${p.dep}" in pod "${p.nome}" is waiting to start: trying and failing to pull image`) : i.queixa?.(d) || (e === 'OOMKilled' ? { saida: 'starting', dica: 'Ele nem chega a reclamar: foi morto de fora. O motivo está em: sudo kubectl describe pod ' + p.nome } : i.log(d.args.match(/--port[= ]"?(\d+)/)?.[1] ?? i.porta)); }
  if (verbo === 'describe') {
    if (que === 'nodes') return tabela(k.nos.filter(n => !nome || n === nome).map(n => `Name:       ${n}\nReady:      ${vivoK(s, n)}\nPods:       ${k.pods.filter(p => p.no === n && !p.fim).length}`).join('\n\n'));
    const p = k.pods.find(x => x.nome === nome || (x.dep === nome && !x.fim)); if (!p) return naoTem(que ?? 'pods', nome ?? ''); const d = k.deps[p.dep], e = estadoPod(d), ruim = e !== 'Running';
    return tabela(`Name:         ${p.nome}\nNode:         ${p.no}\nImage:        ${d.imagem}\nArgs:         ${d.args || '<none>'}\nState:        ${ruim ? 'Waiting' : 'Running'}${ruim ? `\n  Reason:     ${e === 'OOMKilled' ? 'CrashLoopBackOff' : e}` : ''}${e === 'OOMKilled' ? '\nLast State:   Terminated\n  Reason:     OOMKilled\n  Exit Code:  137' : e === 'CrashLoopBackOff' ? '\nLast State:   Terminated\n  Reason:     Error\n  Exit Code:  2' : ''}\nLimits:\n  memory:     ${d.memoria}${e === 'OOMKilled' ? `\nUso no pico:  ${imgK(d).mem}Mi` : ''}`);
  }
  if (verbo === 'top') return colunas([['NAME', 'CPU(cores)', 'CPU(%)', 'MEMORY(bytes)', 'MEMORY(%)'], ...k.nos.filter(n => vivoK(s, n)).map(n => { const mi = 620 + k.pods.filter(p => p.no === n && !p.fim).reduce((t, p) => t + (imgK(k.deps[p.dep])?.mem ?? 0), 0); return [n, '58m', '0%', `${mi}Mi`, `${Math.round(mi / 160)}%`]; })]);
  if (['cordon', 'uncordon', 'drain'].includes(verbo)) { const n = r[0]; if (!k.nos.includes(n)) return naoTem('nodes', n ?? ''); k.fechados = k.fechados.filter(x => x !== n); if (verbo !== 'uncordon') k.fechados.push(n); if (verbo === 'drain') k.pods = k.pods.filter(p => p.no !== n); acertar(s); return `node/${n} ${verbo === 'drain' ? 'drained' : verbo + 'ed'}`; }
  if (verbo === 'rollout') { const d = r[1]?.split('/').at(-1) ?? ''; if (!k.deps[r[2] ?? d]) return naoTem('deployments.apps', r[2] ?? d); if (r[0] === 'restart') { k.pods = k.pods.filter(p => p.dep !== (r[2] ?? d)); acertar(s); return `deployment.apps/${r[2] ?? d} restarted`; } return prontos(r[2] ?? d) ? `deployment "${r[2] ?? d}" successfully rolled out` : erro(`error: deployment "${r[2] ?? d}" exceeded its progress deadline`); }
  return erro(`error: unknown command "${verbo ?? ''}" for "kubectl"`, 'Aqui funcionam get, apply, delete, scale, logs, describe, top, drain, uncordon e rollout.');
}

// ---- IA dividida
const ARQS = { 'qwen3-32b-q4_k_m.gguf': 'm32', 'llama-3.1-8b-q4_k_m.gguf': 'm8' }, ESPERA = 0.01; // segundos por worker a cada token: estimativa do vaivém do RPC
const FALA = 'Um modelo repartido: eu caibo em vários computadores, mas não corro mais por isso.';
export function dividir(m, modelo, k) { const total = modelo.arquivo + modelo.contexto, cada = m.ram.gb - 4; return total > cada * (k + 1) ? { falta: total, tem: cada * (k + 1) } : { tps: 1 / (modelo.arquivo / (0.6 * m.ram.banda) + ESPERA * k), parte: total / (k + 1) }; }
function llama(a, c) {
  const { s, m } = c, pega = (...n) => { const i = a.findIndex(x => n.includes(x)); return i < 0 ? undefined : a[i + 1]; }, arq = pega('-m', '--model'), p = arq && S.caminho(s, arq), nome = p && p.split('/').at(-1), x = MODELOS[ARQS[nome]];
  if (!arq) return erro('error: --model is required', 'Exemplo: llama-cli -m modelos/llama-3.1-8b-q4_k_m.gguf -p "oi"');
  if (!S.existe(s, p) || !x) return erro(`llama_model_load: error loading model: failed to open ${arq}: No such file or directory`, 'Veja os arquivos com: ls -lh modelos');
  const alvos = pega('--rpc')?.split(',') ?? [], fora = alvos.find(t => { const [n, porta] = t.split(':'); return !s.cluster.rpc.includes(n) || !s.cluster.nos[n]?.on || porta !== '50052'; });
  if (fora) return erro(`Failed to connect to ${fora}`, 'Nesse endereço não há um ggml-rpc-server ouvindo. Ligue com: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"');
  const r = dividir(m, x, alvos.length);
  if (r.falta) { s.visto.naoCoube = true; return erro(`ggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate buffer of size ${Math.round(x.arquivo * 1e9)}\nllama_model_load: error loading model: unable to allocate CPU buffer`, `O modelo pede ${num(r.falta)} GB, e aqui há ${r.tem} GB livres${alvos.length ? ' somando as máquinas' : ''}. ${alvos.length ? 'Inclua mais workers.' : 'Some a memória dos workers com --rpc.'}`); }
  s.cluster.ia = { modelo: x.nome, partes: [s.host, ...alvos.map(t => t.split(':')[0])], parte: r.parte }; s.visto[(alvos.length ? 'dividida-' : 'sozinha-') + ARQS[nome]] = true;
  const linhas = [s.host, ...alvos].map((t, i) => `load_tensors: ${(i ? `RPC[${t}]` : 'CPU').padEnd(18)} model buffer size = ${(x.arquivo / (alvos.length + 1) * 1000).toFixed(0).padStart(6)} MB`), n = Math.ceil(FALA.length / 4);
  return { saida: [{ t: linhas.join('\n'), c: 'tabela', ms: 900, nos: alvos.map(t => t.split(':')[0]) }, { t: FALA, ritmo: Math.max(r.tps, 1) * 4, nos: alvos.map(t => t.split(':')[0]) }, { t: `\nllama_perf_context_print: eval time = ${(n / r.tps * 1000).toFixed(0)} ms / ${n} runs (${r.tps.toFixed(2)} tokens per second, estimado)`, c: 'tabela' }], dica: 'O texto é pronto e a velocidade é estimada: tamanho do modelo dividido pela velocidade da memória, mais o vaivém pela rede.' };
}
const FP8 = 'Qwen/Qwen3-32B-FP8', PESO = 34;
/** Tokens por segundo do vLLM com n conversas juntas. Estimativa: juntar conversas aproveita a mesma leitura dos pesos, até a conta saturar. */
export const lote = n => 17 * n / (1 + n / 24);
function vllm(a, c) {
  const { s, m } = c, cl = s.cluster, val = n => { const x = a.find(y => y.startsWith(n + '=')); return x ? x.slice(n.length + 1) : a.includes(n) ? a[a.indexOf(n) + 1] : undefined; };
  if (a[0] === 'serve') {
    const modelo = a[1]?.[0] === '-' ? val('--model') : a[1]; if (modelo !== FP8) return erro(`OSError: ${modelo ?? 'None'} is not a local folder and is not a valid model identifier listed on 'https://huggingface.co/models'`, `Neste laboratório o modelo baixado é ${FP8}`);
    if (!s.driverAtivo) return erro('RuntimeError: No CUDA GPUs are available', 'Confira a placa com nvidia-smi.');
    const partes = +(val('--pipeline-parallel-size') ?? 1) * +(val('--tensor-parallel-size') ?? 1), tem = val('--distributed-executor-backend') === 'ray' ? cl.ray.filter(n => n === s.host || cl.nos[n]?.on).length : 1;
    if (partes > tem) return erro(`ValueError: World size (${partes}) is larger than the number of available GPUs (${tem}) in this node.`, 'Para usar a placa da outra máquina, as duas precisam estar no mesmo Ray: ray status. E o vLLM precisa de --distributed-executor-backend ray.');
    if (PESO / partes > m.gpu1.vram * 0.9) { s.visto.vcheio = true; return erro(`torch.OutOfMemoryError: CUDA out of memory. Tried to allocate 1.17 GiB. GPU 0 has a total capacity of ${m.gpu1.vram}.00 GiB`, `Este modelo pede uns ${PESO} GB, e a placa tem ${m.gpu1.vram}. Divida entre as duas máquinas.`); }
    cl.servindo = [{ porta: 8000, proc: 'vllm', geral: true, respostas: [JSON.stringify({ object: 'list', data: [{ id: modelo, object: 'model', owned_by: 'vllm' }] }) + '\n'] }]; cl.ia = { modelo: 'Qwen3 32B FP8', partes: cl.ray.slice(0, partes), parte: PESO / partes };
    return { saida: [{ t: `INFO Initializing a V1 LLM engine with config: model='${modelo}', pipeline_parallel_size=${val('--pipeline-parallel-size') ?? 1}`, ms: 900 }, { barra: 'Loading safetensors', gb: PESO, ms: 2600 }, { t: 'INFO Application startup complete.\nINFO Uvicorn running on http://0.0.0.0:8000' }], dica: 'Ele segue ligado em segundo plano. Este terminal continua livre.' };
  }
  if (a[0] === 'bench') {
    if (!cl.servindo.length) return erro('aiohttp.client_exceptions.ClientConnectorError: Cannot connect to host localhost:8000', 'O servidor não está no ar. Ligue com vllm serve antes.');
    const n = Math.min(256, Math.max(1, +(val('--max-concurrency') ?? 1))), t = lote(n); cl.lotes = { ...cl.lotes, [n]: t };
    return { saida: [{ t: '', nl: false, ms: 1600, nos: Object.keys(cl.nos) }, { t: `============ Serving Benchmark Result ============\nMaximum request concurrency:       ${n}\nOutput token throughput (tok/s):   ${t.toFixed(1)}\nPor conversa (tok/s):              ${(t / n).toFixed(1)}\n==================================================`, c: 'tabela' }], dica: 'Valores estimados. O que vale reparar é a proporção entre uma conversa e muitas.' };
  }
  return erro(`vllm: error: argument subparser: invalid choice: '${a[0] ?? ''}' (choose from 'serve', 'bench')`, `Exemplo: vllm serve ${FP8}`);
}
function ray(a, c) {
  const { s } = c, cl = s.cluster, eu = s.noNome ?? s.host, chefe = Object.hasOwn(cl.nos, cl.ray[0] ?? '') ? null : cl.ray[0];
  if (a[0] === 'start') {
    if (a.includes('--head')) { if (s.noNome) return erro('Ray runtime: comece o Ray no servidor principal', 'Volte com exit.'); cl.ray = [eu]; return { saida: `Local node IP: 10.10.10.1\n\nRay runtime started.\n\nTo add another node to this Ray cluster, run\n  ray start --address='${eu}:6379'` }; }
    const alvo = a.find(x => x.startsWith('--address'))?.split('=')[1] ?? a[a.indexOf('--address') + 1]; if (!chefe || alvo !== `${chefe}:6379`) return erro(`ConnectionError: Could not connect to Ray at ${alvo ?? '(sem endereço)'}`, 'Ligue antes o Ray na primeira máquina, com ray start --head --port=6379.');
    if (!cl.ray.includes(eu)) cl.ray.push(eu); return 'Ray runtime started.';
  }
  if (a[0] === 'stop') { cl.ray = eu === chefe ? [] : cl.ray.filter(n => n !== eu); return 'Stopped all Ray processes.'; }
  if (a[0] === 'status') { if (!cl.ray.length) return erro('ConnectionError: Could not find any running Ray instance.', 'Ligue com: ray start --head --port=6379'); s.visto.ray = cl.ray.length; return tabela(`======== Autoscaler status ========\nActive:\n${cl.ray.map(n => ` 1 node_${S.codigo(n)}  (${n})`).join('\n')}\n\nResources\n 0.0/${cl.ray.length * c.m.cpu.nucleos * 2}.0 CPU\n 0.0/${cl.ray.length}.0 GPU`); }
  return erro('Usage: ray [OPTIONS] COMMAND [ARGS]...', 'Aqui funcionam ray start, ray status e ray stop.');
}

// ---- Warewulf: do rack apagado aos workers no ar. Comandos do guia do OpenHPC 3 para Rocky 9.
/** O endereço de fábrica da placa de rede de cada worker. É por ele que o master sabe quem é quem. */
export const MACS = { c1: 'd8:9e:f3:1a:20:c1', c2: 'd8:9e:f3:1a:20:7e', c3: 'd8:9e:f3:1b:04:35', c4: 'd8:9e:f3:19:e6:08' };
const REPO = 'http://repos.openhpc.community/OpenHPC/3/EL_9/x86_64/ohpc-release-3-1.el9.x86_64.rpm', PLACA = 'enp0s31f6', WWCONF = '/etc/warewulf/warewulf.conf', CHAVE = '/etc/munge/munge.key', CHRONY = '/opt/ohpc/pub/examples/chrony.conf.ww', IMAGEM = 'ghcr.io/warewulf/warewulf-rockylinux:9';
const conf = (ip, rede, dhcp) => `ipaddr: ${ip}\nnetmask: 255.255.255.0\nnetwork: ${rede}\nwarewulf:\n  port: 9873\n  secure: false\ndhcp:\n  enabled: true\n${dhcp}  systemd name: dhcpd\ntftp:\n  enabled: true\n  systemd name: tftp\nnfs:\n  enabled: true\n  export paths:\n  - path: /home\n    export options: rw,sync\n  - path: /opt\n    export options: ro,sync,no_root_squash\n`;
const CONF_WW = conf('10.10.10.1', '10.10.10.0', '  template: static\n');
const NO_MASTER = ['ohpc-base', 'warewulf-ohpc', 'ohpc-slurm-server', 'hwloc-ohpc', 'dnf-plugins-core', 'gnu15-compilers-ohpc', 'openmpi5-pmix-gnu15-ohpc'], NA_IMAGEM = ['ohpc-base-compute', 'ohpc-slurm-client', 'chrony', 'lmod-ohpc'];
const novoWw = () => ({ repo: false, crb: false, pacotes: [], ip: null, ipNovo: null, imagens: {}, overlays: {}, perfis: { default: {} }, nos: {}, dhcp: [], chave: false, tentou: [] });
const instalando = l => [{ t: 'Dependencies resolved.', ms: 500 }, ...l.map(n => ({ t: `  Installing       : ${n}`, ms: 550 })), { t: 'Complete!' }];
function dnfWw(a, c) {
  const { s } = c, w = s.cluster.ww, nomes = a.filter(x => x[0] !== '-' && x !== 'install'), nossos = nomes.filter(n => NO_MASTER.includes(n) || NA_IMAGEM.includes(n));
  if (a.includes('config-manager')) { if (!c.root) return erro('Error: This command has to be run with superuser privileges.', DICA_SUDO); if (a.at(-1) !== 'crb') return erro(`Error: No matching repo to modify: ${a.at(-1)}.`, 'Exemplo: sudo dnf config-manager --set-enabled crb'); w.crb = true; return ''; }
  if (!a.includes('install') || (!nossos.length && nomes[0] !== REPO && !/openhpc/i.test(nomes[0] ?? ''))) return SISTEMA.dnf(a, c);
  if (!c.root) return erro('Error: This command has to be run with superuser privileges (under the root user on most systems).', DICA_SUDO);
  if (nomes[0] === REPO) { w.repo = true; return instalando(['epel-release', 'ohpc-release-3-1.el9.x86_64']); }
  const ruim = nomes.find(n => !NO_MASTER.includes(n));
  if (!nossos.length || !w.repo || ruim) return erro(`Error: Unable to find a match: ${ruim ?? nomes.join(' ')}`, !w.repo ? 'Esses pacotes são do OpenHPC. Some antes o repositório dele, com o ohpc-release.' : NA_IMAGEM.includes(ruim) ? 'Esse é para os workers: instale dentro da imagem, com wwctl image exec.' : `Aqui há: ${NO_MASTER.join(', ')}.`);
  if (!w.crb && nomes.some(n => n !== 'dnf-plugins-core')) return erro('Error:\n Problem: nothing provides libhwloc.so.15()(64bit) needed by the requested packages', 'Faltam peças que moram no repositório crb, desligado de fábrica: sudo dnf config-manager --set-enabled crb');
  const novos = nomes.filter(n => !w.pacotes.includes(n)); if (!novos.length) return 'Nothing to do.\nComplete!'; w.pacotes.push(...novos);
  const parado = () => ({ on: false, auto: false });
  if (novos.includes('ohpc-base')) { S.criarPasta(s, S.pai(CHRONY)); s.arquivos[CHRONY] = '{{if .Tags.ntpserver}}server {{.Tags.ntpserver}} iburst{{end}}\n'; }
  if (novos.includes('warewulf-ohpc')) { S.criarPasta(s, S.pai(WWCONF)); s.arquivos[WWCONF] = conf('192.168.200.1', '192.168.200.0', '  template: default\n  range start: 192.168.200.50\n  range end: 192.168.200.99\n'); s.servicos.warewulfd = parado(); }
  if (novos.includes('ohpc-slurm-server')) { for (const p of ['/etc/slurm', '/etc/munge']) S.criarPasta(s, p); s.arquivos['/etc/slurm/slurm.conf.ohpc'] = SLURM; s.arquivos[CHAVE] = '(1024 bytes aleatorios)\n'; s.perm[CHAVE] = '400'; s.donos['/etc/munge'] = 'munge'; s.pacotes.push('slurm'); s.servicos.munge = parado(); s.servicos.slurmctld = parado(); }
  if (novos.includes('openmpi5-pmix-gnu15-ohpc')) s.pacotes.push('mpi');
  return instalando(novos);
}
/** Um comando dentro da imagem dos workers. */
function naImagem(img, cmd) {
  const nomes = cmd.slice(1).filter(x => x[0] !== '-' && !['install', 'enable'].includes(x));
  if (cmd[0] === 'dnf' && cmd.includes('install')) {
    if (nomes[0] === REPO) { img.repo = true; return { saida: instalando(['epel-release', 'ohpc-release-3-1.el9.x86_64']) }; }
    const ruim = nomes.find(n => !NA_IMAGEM.includes(n) || (!img.repo && n !== 'chrony')); if (ruim || !nomes.length) return erro(`Error: Unable to find a match: ${ruim ?? ''}`, !img.repo ? 'A imagem é outro Linux, com a própria lista de programas. O repositório do OpenHPC precisa entrar nela também.' : `Na imagem cabem: ${NA_IMAGEM.join(', ')}.`);
    img.pacotes = [...new Set([...img.pacotes, ...nomes])]; return { saida: instalando(nomes) };
  }
  if (cmd[0] === 'systemctl' && cmd[1] === 'enable') {
    const de = { slurmd: 'ohpc-slurm-client', munge: 'ohpc-slurm-client', chronyd: 'chrony' }, ruim = nomes.find(n => !img.pacotes.includes(de[n])); if (ruim || !nomes.length) return erro(`Failed to enable unit: Unit file ${ruim ?? ''}.service does not exist.`, de[ruim] && `Falta instalar ${de[ruim]} na imagem.`);
    img.servicos = [...new Set([...img.servicos, ...nomes])]; return { saida: nomes.map(n => ({ t: `Created symlink /etc/systemd/system/multi-user.target.wants/${n}.service → /usr/lib/systemd/system/${n}.service.` })) };
  }
  return erro(`${cmd[0] ?? 'bash'}: fora do simulador`, 'Dentro da imagem, aqui funcionam dnf install e systemctl enable.');
}
function wwctl(a, c) {
  const { s } = c, w = s.cluster.ww; if (!w?.pacotes.includes('warewulf-ohpc')) return erro('wwctl: command not found', w ? 'Falta instalar: sudo dnf -y install warewulf-ohpc' : 'Neste objetivo a imagem dos workers já vem pronta. Para fazer essa parte, jogue Cluster do zero.', 127);
  if (manda(c)) return manda(c); if (!c.root) return erro('ERROR  : open /etc/warewulf/nodes.conf: permission denied', DICA_SUDO);
  const val = n => { const i = a.findIndex(x => x === n || x.startsWith(n + '=')); return i < 0 ? undefined : a[i].includes('=') ? a[i].slice(n.length + 1) : a[i + 1]; };
  const COM_VALOR = ['--image', '--container', '--profile', '--netname', '--ipaddr', '--hwaddr', '--system-overlays', '--runtime-overlays', '--tagadd', '--comment', '--netmask', '--netdev'], [o, verbo, ...r] = a.filter((x, i) => x[0] !== '-' && !COM_VALOR.includes(a[i - 1])), obj = o === 'container' ? 'image' : o;
  if (!s.servicos.warewulfd.on) return erro('ERROR  : failed to reload warewulf daemon: warewulfd is not running', 'Ligue antes: sudo systemctl enable --now warewulfd');
  if (obj === 'configure') {
    const t = s.arquivos[WWCONF] ?? '', ip = t.match(/^ipaddr:\s*(\S+)/m)?.[1], rede = t.match(/^network:\s*(\S+)/m)?.[1];
    if (ip !== w.ip || rede !== '10.10.10.0') return erro(`ERROR  : dhcpd: No subnet declaration for ${PLACA} (${w.ip ?? 'no IPv4 addresses'}).`, w.ip ? `O ${WWCONF} ainda diz ${ip}, rede ${rede}. Ele precisa do endereço do master: 10.10.10.1, na rede 10.10.10.0.` : 'A placa de rede do cluster ainda não tem o endereço fixo.');
    w.dhcp = Object.keys(w.nos); w.pronto = true; for (const n of ['dhcpd', 'tftp', 'nfs-server']) s.servicos[n] = { on: true, auto: true };
    s.arquivos['/etc/hosts'] = `127.0.0.1 localhost\n# do Warewulf: nao edite daqui para baixo\n10.10.10.1 ${s.host} warewulf\n${w.dhcp.map(n => `${IP(n)} ${n}\n`).join('')}`;
    return { saida: ['Building overlay for the server: host', 'Enabling and restarting the DHCP services', 'Enabling and restarting the TFTP services', 'Enabling and restarting the NFS services'].map(x => ({ t: x, ms: 350 })) };
  }
  if (obj === 'image') {
    const img = w.imagens[r[0]];
    if (verbo === 'import') { const nome = r[1] ?? 'warewulf-rockylinux'; if (r[0] !== 'docker://' + IMAGEM) return erro(`ERROR  : could not import image: ${r[0] ?? ''}: not found`, `A imagem precisa ser feita para o Warewulf, com kernel dentro: docker://${IMAGEM}`); w.imagens[nome] ??= { repo: false, pacotes: [], servicos: [] }; return { saida: [{ barra: 'Copying image', gb: 0.9, ms: 2200 }, { t: `Updating the image's /etc/resolv.conf\nBuilding image: ${nome}\nCreated image for ${nome}`, ms: 500 }] }; }
    if (verbo === 'list') return tabela(['IMAGE NAME', '----------', ...Object.keys(w.imagens)].join('\n'));
    if (!img) return erro(`ERROR  : image does not exist: ${r[0] ?? ''}`, 'Veja as que existem com sudo wwctl image list.');
    if (verbo === 'build') return `Building image: ${r[0]}\nCreated image for ${r[0]}`;
    if (verbo === 'exec') { let cmd = a.slice(a.indexOf(r[0]) + 1).filter((x, i) => x !== '--' || i); if (/bash$|\bsh$/.test(cmd[0] ?? '') && cmd[1] === '-c') cmd = (cmd[2] ?? '').split(/\s+/); const x = naImagem(img, cmd); return x.erro ? x : { saida: [...x.saida, { t: `Rebuilding image...\nCreated image for ${r[0]}`, ms: 700 }] }; }
    return erro(`ERROR  : unknown command "${verbo ?? ''}" for "wwctl image"`, 'Aqui funcionam import, exec, build e list.');
  }
  if (obj === 'overlay') {
    const l = w.overlays[r[0]];
    if (verbo === 'create') { if (!r[0]) return erro('ERROR  : accepts 1 arg(s), received 0'); w.overlays[r[0]] ??= []; return `Created new overlay ${r[0]}`; }
    if (verbo === 'import') { if (!l) return erro(`ERROR  : overlay does not exist: ${r[0] ?? ''}`, 'Crie antes: sudo wwctl overlay create nodeconfig'); if (s.arquivos[r[1]] == null) return erro(`ERROR  : stat ${r[1] ?? ''}: no such file or directory`); if (!l.includes(r[1])) l.push(r[1]); return ''; }
    if (verbo === 'build') { const usa = n => (w.perfis[w.nos[n].perfil]?.overlays ?? []).flatMap(x => w.overlays[x] ?? []); for (const n of Object.keys(w.nos)) w.nos[n].arquivos = usa(n); return { saida: Object.keys(w.nos).map(n => ({ t: `Building system overlay image for ${n}\nBuilding runtime overlay image for ${n}`, ms: 200 })) }; }
    if (verbo === 'list') return tabela(['OVERLAY NAME   FILES/DIRS', ...Object.entries(w.overlays).map(([n, x]) => n.padEnd(15) + x.length)].join('\n'));
    return erro(`ERROR  : unknown command "${verbo ?? ''}" for "wwctl overlay"`, 'Aqui funcionam create, import, build e list.');
  }
  if (obj === 'profile') {
    if (verbo === 'list') return tabela(['PROFILE NAME', ...Object.keys(w.perfis)].join('\n')); if (verbo === 'add' && r[0]) { w.perfis[r[0]] ??= {}; return ''; }
    if (verbo !== 'set' || !w.perfis[r[0]]) return erro(verbo === 'set' ? `ERROR  : no profile found: ${r[0] ?? ''}` : `ERROR  : unknown command "${verbo ?? ''}" for "wwctl profile"`, 'Aqui funcionam add, set e list.');
    const x = val('--system-overlays')?.split(','), falta = x?.find(n => !w.overlays[n]); if (falta) return erro(`ERROR  : overlay does not exist: ${falta}`, 'Crie antes com wwctl overlay create.'); if (x) w.perfis[r[0]].overlays = x; if (val('--tagadd')) w.perfis[r[0]].hora = /^ntpserver=10\.10\.10\.1$/.test(val('--tagadd')); return '';
  }
  if (obj === 'node') {
    const nomes = abrirNomes(r[0] ?? '');
    if (verbo === 'list') return colunas([['NODE', 'NETWORK', 'HWADDR', 'IPADDR', 'IMAGE', 'PROFILES'], ...Object.entries(w.nos).map(([n, x]) => [n, 'default', x.mac, IP(n), x.imagem, x.perfil])]);
    if (verbo === 'delete') { const x = nomes.find(n => !w.nos[n]); if (x || !nomes.length) return erro(`ERROR  : node not found: ${x ?? ''}`); for (const n of nomes) delete w.nos[n]; return ''; }
    if (verbo !== 'add') return erro(`ERROR  : unknown command "${verbo ?? ''}" for "wwctl node"`, 'Aqui funcionam add, list e delete.');
    const n = r[0], mac = (val('--hwaddr') ?? '').toLowerCase(), imagem = val('--image') ?? val('--container'), perfil = val('--profile') ?? 'default';
    if (!NOS.includes(n)) return erro(`ERROR  : invalid node name: ${n ?? ''}`, 'Neste laboratório os workers são c1, c2, c3 e c4.'); if (w.nos[n]) return erro(`ERROR  : node already exists: ${n}`, `Para refazer: sudo wwctl node delete ${n}`);
    if (!/^([\da-f]{2}:){5}[\da-f]{2}$/.test(mac)) return erro(`ERROR  : invalid hardware address: ${mac || '(vazio)'}`, 'É o MAC que você anotou na BIOS.'); if (Object.values(w.nos).some(x => x.mac === mac)) return erro(`ERROR  : hardware address already in use: ${mac}`, 'Cada worker tem o seu MAC.');
    if (val('--ipaddr') !== IP(n)) return erro(`ERROR  : invalid ipaddr for ${n}: ${val('--ipaddr') ?? '(vazio)'}`, `Neste laboratório o ${n} usa ${IP(n)}.`); if (!w.imagens[imagem]) return erro(`ERROR  : image does not exist: ${imagem ?? '(vazio)'}`, 'Veja as que existem com sudo wwctl image list.'); if (!w.perfis[perfil]) return erro(`ERROR  : profile does not exist: ${perfil}`);
    w.nos[n] = { mac, imagem, perfil, arquivos: [] }; return `Added node: ${n}`;
  }
  return erro(`ERROR  : unknown command "${obj ?? ''}" for "wwctl"`, 'Aqui funcionam image, overlay, profile, node e configure.');
}
/** Um worker sem disco liga e pergunta na rede quem é. alvo: MAC, ou o nome de um já cadastrado. */
function nascer(c, alvo) {
  const { s } = c, cl = s.cluster, w = cl.ww, mac = w.nos[alvo]?.mac ?? alvo.toLowerCase(), maquina = NOS.find(n => MACS[n] === mac), n = Object.keys(w.nos).find(x => w.nos[x].mac === mac);
  if (!/^([\da-f]{2}:){5}[\da-f]{2}$/.test(mac)) return erro(`ether-wake: The Magic Packet host address must be specified as a station address: ${alvo}`, `Use o MAC anotado na BIOS. O do c1 é ${MACS.c1}`);
  if (!maquina) return { saida: '', dica: `O sinal saiu, e ninguém acordou: nenhum worker tem o MAC ${mac}.` };
  if (cl.nos[n]?.on) return { saida: '', dica: `O ${n} já está ligado.` };
  const falha = (tela, dica) => { if (!w.tentou.includes(maquina)) w.tentou.push(maquina); S.anotar(s, 'warewulfd', tela); return { ...erro(`(tela do worker) ${tela}`, dica), saida: [{ t: '', nl: false, ms: 1200, nos: [maquina] }] }; };
  if (!s.servicos.warewulfd?.on || !s.servicos.dhcpd?.on) return falha('PXE-E51: No DHCP or proxyDHCP offers were received', 'Ele perguntou na rede e ninguém respondeu. O Warewulf ainda não está ligado e configurado.');
  if (s.fw.ativo) return falha('PXE-E51: No DHCP or proxyDHCP offers were received', 'O firewall do master barrou o pedido: sudo systemctl disable --now firewalld');
  if (!n) return falha(`PXE-E51: No DHCP or proxyDHCP offers were received (${mac})`, 'O master está no ar, mas não conhece esse MAC. Ele só responde para quem está cadastrado.');
  if (!w.dhcp.includes(n)) return falha(`PXE-E51: No DHCP or proxyDHCP offers were received (${mac})`, 'Ele está cadastrado, mas o DHCP ainda não sabe. Atualize com: sudo wwctl configure --all');
  const img = w.imagens[w.nos[n].imagem]; w.tentou = w.tentou.filter(x => x !== maquina); S.anotar(s, 'warewulfd', `${n}: ${mac} recebeu ${IP(n)} e a imagem ${w.nos[n].imagem}`);
  cl.nos[n] = { ...novoNo(), slurmd: ['munge', 'slurmd'].every(x => img.servicos.includes(x)) && w.nos[n].arquivos.includes(CHAVE), dreno: null };
  return { saida: [{ t: `${n}: DHCP ${IP(n)}`, ms: 500, nos: [maquina] }, { t: `${n}: baixando o kernel e a imagem ${w.nos[n].imagem}`, ms: 1100, nos: [maquina] }, { t: `${n}: sistema no ar, direto da memória` }], dica: cl.nos[n].slurmd ? undefined : `O ${n} ligou, mas sem o slurmd: ele precisa do serviço ligado na imagem e da chave do munge no overlay.` };
}
function nmcli(a, c) {
  const w = c.s.cluster.ww, [o, v, nome] = a; if (!w || c.s.noNome) return erro('nmcli: command not found', 'Neste objetivo a rede já vem configurada.', 127);
  if (/^d/.test(o ?? '')) return colunas([['DEVICE', 'TYPE', 'STATE', 'CONNECTION'], ['wlp2s0', 'wifi', 'connected', 'casa'], [PLACA, 'ethernet', w.ip ? 'connected' : 'connecting (getting IP configuration)', PLACA]]);
  if (!/^c/.test(o ?? '')) return erro(`Error: argument '${o ?? ''}' not understood.`, 'Aqui funcionam nmcli device e nmcli con.');
  if (!v || v === 'show') return colunas([['NAME', 'TYPE', 'DEVICE'], ['casa', 'wifi', 'wlp2s0'], [PLACA, 'ethernet', PLACA]]);
  if (!c.root) return erro('Error: Insufficient privileges.', DICA_SUDO); if (nome !== PLACA) return erro(`Error: unknown connection '${nome ?? ''}'.`, `A placa ligada no switch é a ${PLACA}.`);
  if (/^mod/.test(v)) { const i = a.findIndex(x => /^(ipv4\.addresses|ip4)$/.test(x)); if (i < 0) return erro("Error: invalid <setting>.<property>", `Exemplo: sudo nmcli con mod ${PLACA} ipv4.method manual ipv4.addresses 10.10.10.1/24`); if (a[i + 1] !== '10.10.10.1/24') return erro(`Error: failed to modify ipv4.addresses: '${a[i + 1] ?? ''}'`, 'Neste laboratório o master é 10.10.10.1/24.'); w.ipNovo = '10.10.10.1'; return { saida: '', dica: `Guardado. Vale depois de: sudo nmcli con up ${PLACA}` }; }
  if (v === 'up') { if (!w.ipNovo) return erro('Error: Connection activation failed: IP configuration could not be reserved (no available address, timeout, etc.)', 'Não há ninguém distribuindo endereços nessa rede. Dê um fixo, com nmcli con mod.'); w.ip = w.ipNovo; return 'Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/4)'; }
  return erro(`Error: argument '${v}' not understood.`, 'Aqui funcionam show, mod e up.');
}

// ---- comandos
const PI_C = '// Soma a área embaixo de 4 / (1 + x²), entre 0 e 1. O resultado é pi.\n#include <mpi.h>\n#include <stdio.h>\n\nint main(int argc, char **argv) {\n    const long fatias = 10000000000L;\n    int eu, todos;\n    MPI_Init(&argc, &argv);\n    MPI_Comm_rank(MPI_COMM_WORLD, &eu);     // qual processo eu sou\n    MPI_Comm_size(MPI_COMM_WORLD, &todos);  // quantos somos\n\n    double inicio = MPI_Wtime(), minha = 0, pi = 0;\n    for (long i = eu; i < fatias; i += todos) {  // cada um pega uma fatia a cada "todos"\n        double x = (i + 0.5) / fatias;\n        minha += 4 / (1 + x * x);\n    }\n    // a unica conversa pela rede: juntar as somas no processo 0\n    MPI_Reduce(&minha, &pi, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);\n    if (eu == 0) printf("processos: %d\\npi = %.14f\\ntempo: %.4f s\\n", todos, pi / fatias, MPI_Wtime() - inicio);\n    MPI_Finalize();\n}\n';
const PING_C = '// Dois processos jogam uma mensagem um para o outro e medem o tempo de ida e volta.\n#include <mpi.h>\n// (versao curta do simulador)\n';
const MODULOS_HPC = 'gnu15/15.1.0   openmpi5/5.0.8   python/3.12   ohpc';
const soCluster = f => (a, c) => c.s.cluster ? f(a, c) : erro(`${c.nome}: command not found`, 'Esse comando é de um cluster. Ele funciona na trilha Cluster.', 127);
const manda = c => c.s.noNome ? erro(`${c.nome}: error: faça isso no master`, 'Volte com exit.') : null;
const COMANDOS = {
  wwctl, nmcli, dnf: (a, c) => c.s.cluster.ww && !c.s.noNome ? dnfWw(a, c) : SISTEMA.dnf(a, c),
  ip: (a, c) => c.s.cluster.ww && !c.s.noNome && !/^r/.test(a[0] ?? '') ? tabela(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: ${PLACA}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    link/ether d8:9e:f3:1a:11:01${c.s.cluster.ww.ip ? `\n    inet ${c.s.cluster.ww.ip}/24 scope global ${PLACA}` : ''}\n3: wlp2s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet ${S.ipDe(c.s)}/24 scope global dynamic wlp2s0`) : SISTEMA.ip(a, c),
  getenforce: (a, c) => c.s.distro !== 'rocky' ? erro('getenforce: command not found', 'O SELinux é da família do Red Hat.', 127) : c.s.cluster.permissivo ? 'Permissive' : 'Enforcing',
  setenforce(a, c) { if (c.s.distro !== 'rocky') return erro('setenforce: command not found', 'O SELinux é da família do Red Hat.', 127); if (!c.root) return erro('setenforce: security_setenforce() failed:  Permission denied', DICA_SUDO); if (!['0', '1'].includes(a[0])) return erro('usage:  setenforce [ Enforcing | Permissive | 1 | 0 ]'); c.s.cluster.permissivo = a[0] === '0'; return ''; },
  pdsh(a, c) {
    if (c.s.cluster.ww && !c.s.cluster.ww.pacotes.includes('ohpc-base')) return erro('pdsh: command not found', 'Ele vem no ohpc-base, do OpenHPC.', 127);
    const { s } = c, i = a.indexOf('-w'), quem = i < 0 ? [] : abrirNomes(a[i + 1] ?? ''), cmd = a.filter((_, j) => i < 0 || (j !== i && j !== i + 1)).join(' ');
    if (manda(c)) return manda(c); if (!quem.length || !cmd) return erro('pdsh@master: no remote hosts specified', 'Diga em quais máquinas e o quê: pdsh -w c[1-4] uptime');
    let ruim = 0; s.visto.pdsh = true;
    for (const n of quem) {
      if (!s.cluster.nos[n]) { c.erros({ t: `${n}: ssh: Could not resolve hostname ${n}: Name or service not known`, c: 'erro' }); ruim = 1; continue; }
      const r = noWorker(s, n, cmd, c.m, c.executar);
      for (const x of r.saida) { if (x.c === 'dica') c.dica(x.t); else if (x.t) (x.c === 'erro' ? c.erros : c.saida)({ t: x.t.split('\n').map(l => `${n}: ${l}`).join('\n'), c: x.c }); }
      if (r.cod === 255 && !s.cluster.nos[n].on) { ruim = 1; c.erros({ t: `pdsh@master: ${n}: ssh exited with exit code 255`, c: 'erro' }); }
    }
    acertar(s); return { cod: ruim };
  },
  ssh(a, c) {
    const alvo = a.find(x => x[0] !== '-') ?? '', n = alvo.split('@').at(-1), cmd = a.slice(a.indexOf(alvo) + 1).join(' '); if (!alvo) return SISTEMA.ssh(a, c); if (manda(c)) return manda(c);
    if (!c.s.cluster.nos[n]) return erro(`ssh: Could not resolve hostname ${n}: Name or service not known`, `As máquinas daqui são ${Object.keys(c.s.cluster.nos).join(', ')}.`, 255);
    if (!c.s.cluster.nos[n].on) return erro(`ssh: connect to host ${n} port 22: No route to host`, 'Ela não responde na rede. Está ligada?', 255);
    if (!cmd) { c.s.no = { nome: n }; return { saida: `Linux ${n}, sistema carregado pela rede`, dica: `Agora você está no ${n}. Volte com exit.` }; }
    const r = noWorker(c.s, n, cmd, c.m, c.executar); for (const x of r.saida) x.c === 'erro' ? c.erros(x) : c.saida(x); if (r.acao) c.saida({ t: `Connection to ${n} closed by remote host.` }); acertar(c.s); return { cod: r.cod };
  },
  ping(a, c) { const n = a.findLast(x => x[0] !== '-' && !/^\d+$/.test(x)), no = c.s.cluster.nos[n]; return !no ? SISTEMA.ping(a, c) : !no.on ? erro(`PING ${n} (${IP(n)}) 56(84) bytes of data.\nFrom master (10.10.10.1) icmp_seq=1 Destination Host Unreachable`, 'O cabo está solto ou a máquina está desligada.') : { saida: [{ t: `PING ${n} (${IP(n)}) 56(84) bytes of data.` }, ...[1, 2, 3].map(i => ({ t: `64 bytes from ${n} (${IP(n)}): icmp_seq=${i} ttl=64 time=0.${18 + i} ms`, ms: 250 }))] }; },
  'ether-wake': (a, c) => COMANDOS.etherwake(a, c),
  etherwake(a, c) { const n = a.at(-1), no = c.s.cluster.nos[n]; if (manda(c)) return manda(c); if (!c.root) return erro('etherwake: This program must be run as root.', DICA_SUDO); if (c.s.cluster.ww) return nascer(c, n ?? ''); if (!no) return erro(`etherwake: The Magic Packet host address must be a known name: ${n ?? ''}`, 'Exemplo: sudo etherwake c3'); if (!no.on) c.s.cluster.nos[n] = { ...novoNo(), dreno: no.dreno }; acertar(c.s); return { saida: [{ t: '', nl: false, ms: 1500 }], dica: `O ${n} recebeu o sinal, pegou o endereço e carregou o sistema pela rede. Confira: ping -c 3 ${n}` }; },
  date(a, c) { const no = c.s.noNome && c.s.cluster.nos[c.s.noNome]; return no?.relogio ? new Date(Date.now() - no.relogio * 1000).toString().replace(/ GMT.*/, '') : SISTEMA.date(a, c); },
  chronyc(a, c) { const no = c.s.noNome && c.s.cluster.nos[c.s.noNome]; if (a[0] === 'makestep') { if (!c.root) return erro('501 Not authorised', DICA_SUDO); if (no) { no.relogio = 0; c.s.servicos.chrony.on = true; } return '200 OK'; } return tabela(`Reference ID    : 0A0A0A01 (master)\nSystem time     : ${(no?.relogio ?? 0).toFixed(1)} seconds slow of NTP time\nLeap status     : ${no?.relogio ? 'Not synchronised' : 'Normal'}`); },
  df(a, c) { const no = c.s.noNome && c.s.cluster.nos[c.s.noNome]; if (!no) return SISTEMA.df(a, c); const l = [['rwfs', '7.8G', '1.9G', '5.9G', '25%', '/'], ...(no.nfs ? [['master:/home', '1.8T', '7.5G', '1.7T', '1%', '/home'], [`master:${PUB}`, '1.8T', '7.5G', '1.7T', '1%', PUB]] : [])], alvo = a.find(x => x[0] === '/'); return colunas([['Filesystem', 'Size', 'Used', 'Avail', 'Use%', 'Mounted on'], ...(alvo ? [l.findLast(x => alvo.startsWith(x[5]))] : l)]); },
  mount(a, c) { const no = c.s.noNome && c.s.cluster.nos[c.s.noNome]; if (!no) return SISTEMA.mount(a, c); if (!a.length) return no.nfs ? `master:/home on /home type nfs4 (rw)\nmaster:${PUB} on ${PUB} type nfs4 (ro)` : 'rwfs on / type tmpfs (rw)'; if (!c.root) return erro('mount: must be superuser to use mount.', DICA_SUDO); no.nfs = true; return ''; },
  module: (a, c) => c.s.noNome && !c.s.cluster.nos[c.s.noNome].nfs ? erro('bash: module: command not found', 'Os módulos moram na pasta compartilhada /opt/ohpc/pub.', 127) : a[0] === 'avail' ? tabela(`------- ${PUB}/modulefiles -------\n   ${MODULOS_HPC}`) : a[0] === 'list' ? 'Currently Loaded Modules:\n  1) gnu15   2) openmpi5   3) ohpc' : '',
  mpicc(a, c) { if (!S.tem(c.s, 'mpi')) return erro('mpicc: command not found', 'Faltam o compilador e o MPI do OpenHPC: sudo dnf -y install gnu15-compilers-ohpc openmpi5-pmix-gnu15-ohpc', 127); const o = a.indexOf('-o'), fonte = a.find((x, i) => /\.c$/.test(x) && i !== o + 1), alvo = o < 0 ? 'a.out' : a[o + 1], t = fonte && c.ler(S.caminho(c.s, fonte)); if (t == null || !fonte) return erro(`gcc: fatal error: ${fonte ? fonte + ': No such file or directory' : 'no input files'}`, 'Exemplo: mpicc pi.c -o pi'); const qual = /MPI_Reduce/.test(t) ? 'pi' : /mensagem/.test(t) ? 'pingpong' : null; if (!qual) return erro('gcc: este programa está fora do simulador', 'Aqui dá para compilar pi.c e pingpong.c.'); const p = S.caminho(c.s, alvo), e = S.gravar(c.s, p, `ELF ${qual}\n`, c.root); if (e) return erro(`ld: cannot open output file ${alvo}: ${e}`); c.s.perm[p] = '755'; return ''; },
  mpirun: (a, c) => erro('mpirun: neste cluster quem espalha os processos é o Slurm', 'Use srun -n 4 ./pi. Ele escolhe os workers e respeita a fila.'),
  sinfo(a, c) {
    const f = semControle(c, 'slurm_load_partitions'); if (f) return f; const { s } = c, cf = s.cluster.conf, por = {}; for (const n of cf.fila.nos) { const e = estadoNo(s, n); if (e) (por[e] ??= []).push(n); } s.visto.sinfo = true;
    if (a.includes('-R')) return colunas([['REASON', 'USER', 'TIMESTAMP', 'NODELIST'], ...['drain', 'down*'].filter(e => por[e]).map(e => [e === 'drain' ? 'Low socket*core*thre' : 'Not responding', 'slurm', new Date().toISOString().slice(0, 19), fecharNomes(por[e])])]);
    return colunas([['PARTITION', 'AVAIL', 'TIMELIMIT', 'NODES', 'STATE', 'NODELIST'], ...Object.entries(por).map(([e, l]) => [cf.fila.nome + '*', 'up', '1-00:00:00', l.length, e, fecharNomes(l)])]);
  },
  squeue(a, c) { const f = semControle(c, 'slurm_load_jobs'); if (f) return f; c.s.visto.squeue = true; return colunas([['JOBID', 'PARTITION', 'NAME', 'USER', 'ST', 'TIME', 'NODES', 'NODELIST(REASON)'], ...c.s.cluster.fila.map(j => [j.id, c.s.cluster.conf.fila.nome, j.nome.slice(0, 8), c.s.usuario, j.on ? 'R' : 'PD', j.on ? `0:0${1 + j.olhares}` : '0:00', j.on ? j.nos.length : j.N ?? Math.ceil(j.n / NUCLEOS), j.on ? fecharNomes(j.nos) : '(Resources)'])]); },
  sacct: (a, c) => semControle(c, 'sacct') ?? colunas([['JobID', 'JobName', 'NTasks', 'State', 'ExitCode'], ...c.s.cluster.feitos.map(j => [j.id, j.nome, j.n, j.cod ? 'FAILED' : 'COMPLETED', `${j.cod}:0`])]),
  scancel(a, c) { const f = semControle(c, 'scancel'), cl = c.s.cluster; if (f) return f; if (!cl.fila.some(j => j.id === +a[0])) return erro(`scancel: error: Kill job error on job id ${a[0] ?? ''}: Invalid job id specified`, 'Veja o número com squeue.'); cl.fila = cl.fila.filter(j => j.id !== +a[0]); return ''; },
  sbatch(a, c) {
    const f = manda(c) ?? semControle(c, 'sbatch'); if (f) return f; const { s } = c, { o, resto } = pedido(a), script = resto[0], t = script && c.ler(S.caminho(s, script)); if (t == null || !script) return erro(`sbatch: error: Unable to open file ${script ?? ''}`, 'Diga o arquivo do trabalho: sbatch pi.sbatch'); if (!t.startsWith('#!')) return erro('sbatch: error: This does not look like a batch script. The first line must start with #! followed by the path to an interpreter.', 'Comece o arquivo com #!/bin/bash');
    const x = { ...pedido([...t.matchAll(/^#SBATCH\s+(.+)$/gm)].flatMap(l => l[1].trim().split(/\s+/))).o, ...o }, n = x.n ?? x.N ?? 1; if (x.ruim) return erro(`sbatch: unrecognized option '${x.ruim}'`); if (escolher(s, n, x.N).nunca) return erro('sbatch: error: Batch job submission failed: Requested node configuration is not available', `O cluster inteiro tem ${Object.keys(s.cluster.conf.nos).length} workers e ${Object.keys(s.cluster.conf.nos).length * FILAS} threads.`);
    const id = s.cluster.prox++, j = { id, nome: x.nome ?? script.split('/').at(-1), n, N: x.N, script: S.caminho(s, script), cwd: s.cwd, arq: S.caminho(s, (x.arq ?? 'slurm-%j.out').replace('%j', id)), on: false, nos: [], olhares: 0 }; s.cluster.fila.push(j); comecar(s, j, c.m, c.executar); s.visto.sbatch = true;
    return { saida: [{ t: `Submitted batch job ${id}` }], dica: j.on ? `Ele roda sozinho, e a saída vai para ${j.arq.split('/').at(-1)}. Acompanhe com squeue.` : 'Ele ficou na fila: não há worker livre. Veja com squeue e sinfo.' };
  },
  srun(a, c) {
    const f = manda(c) ?? semControle(c, 'srun'); if (f) return f; const { s } = c, { o, resto } = pedido(a), tr = s.cluster.trabalho, n = o.n ?? tr?.n ?? o.N ?? 1; if (o.ruim) return erro(`srun: unrecognized option '${o.ruim}'`); if (!resto.length) return erro('srun: fatal: No command given to execute.', 'Exemplo: srun -N 4 hostname'); if (!Number.isInteger(n) || n < 1) return erro('srun: error: Invalid numeric value for --ntasks.');
    const e = tr ? { nos: tr.nos } : escolher(s, n, o.N ?? o.w?.length); if (e.nunca) return erro('srun: error: Unable to allocate resources: Requested node configuration is not available', `São ${Object.keys(s.cluster.conf.nos).length} workers com ${FILAS} threads cada.`);
    if (o.w && !tr) { const fora = o.w.find(x => !livres(s).includes(x)); if (fora) e.espera = true; else e.nos = o.w; }
    if (e.espera) return erro(`srun: Required node not available (down, drained or reserved)\nsrun: job ${s.cluster.prox++} queued and waiting for resources\n^C`, 'Não há worker livre o bastante. Veja o estado deles com sinfo, e o motivo com sinfo -R.');
    if (o.pty) { s.no = { nome: e.nos[0], job: true }; return { saida: '', dica: `O Slurm reservou o ${e.nos[0]} para você. Volte com exit.` }; }
    const r = programa(c, resto, n, e.nos); if (!tr) s.cluster.prox++; if (r.erro) return r; s.visto.srun = Math.max(s.visto.srun ?? 0, e.nos.length);
    return { saida: [{ t: '', nl: false, ms: Math.min(r.t, 8) * 320, nos: e.nos }, ...(r.saida ? [{ t: r.saida, c: 'tabela' }] : [])] };
  },
  scontrol(a, c) {
    const f = semControle(c, 'scontrol'); if (f) return f; const { s } = c, cl = s.cluster, kv = Object.fromEntries(a.slice(1).map(x => x.toLowerCase().split('=')));
    if (a[0] === 'reconfigure') { if (!c.root) return erro('slurm_reconfigure error: Access/permission denied', DICA_SUDO); const r = lerConf(s.arquivos[CONF] ?? ''); if (r.erro) return erro(`slurm_reconfigure error: ${r.erro}`); cl.conf = r; for (const n of Object.keys(r.nos)) estadoNo(s, n); return { saida: '', dica: 'A configuração nova está valendo. Um nó marcado como drain continua assim até você liberar com scontrol update.' }; }
    if (a[0] === 'update') { if (!c.root) return erro('slurm_update error: Access/permission denied', DICA_SUDO); const l = abrirNomes(kv.nodename ?? ''); if (!l.length || !l.every(n => cl.conf.nos[n])) return erro('slurm_update error: Invalid node name specified', 'Exemplo: sudo scontrol update nodename=c1 state=resume'); for (const n of l) { if (kv.state === 'resume') cl.nos[n].dreno = null; else if (kv.state === 'drain') cl.nos[n].dreno = kv.reason ?? 'manutencao'; else return erro('slurm_update error: Invalid node state specified'); } return ''; }
    if (a[0] === 'show' && a[1] === 'node') return tabela((a[2] ? abrirNomes(a[2]) : Object.keys(cl.conf.nos)).map(n => { const x = cl.conf.nos[n], e = estadoNo(s, n); return x ? `NodeName=${n} CoresPerSocket=${x.nucleos} ThreadsPerCore=${x.linhas} CPUTot=${x.cpus}\n   State=${e.toUpperCase()}${cl.nos[n]?.dreno ? `\n   Reason=${cl.nos[n].dreno}` : ''}` : `Node ${n} not found`; }).join('\n\n'));
    return erro('scontrol: invalid keyword', 'Aqui funcionam show node, update e reconfigure.');
  },
  kubectl, k3s: (a, c) => a[0] === 'kubectl' ? kubectl(a.slice(1), c) : erro('NAME:\n   k3s - Kubernetes, but small and simple', 'Use sudo kubectl.'),
  'instalar-k3s'(a, c) {
    const { s } = c, cl = s.cluster, [url, token] = a, passos = p => p.map(t => ({ t: `[INFO]  ${t}`, ms: 260 }));
    if (!s.noNome) { if (!cl.k3s) { cl.k3s = { nos: ['master'], fechados: [], deps: {}, svcs: {}, pods: [], serie: 1 }; S.criarPasta(s, S.pai(ARQ_TOKEN)); s.arquivos[ARQ_TOKEN] = TOKEN + '\n'; s.perm[ARQ_TOKEN] = '600'; s.servicos.k3s = { on: true, auto: true }; } return { saida: passos(['Using v1.34.2+k3s1 as release', 'Creating /usr/local/bin/kubectl symlink to k3s', 'systemd: Enabling k3s unit', 'systemd: Starting k3s']) }; }
    if (!cl.k3s || !/^https:\/\/master:6443\/?$/.test(url ?? '')) return erro('[ERROR]  Defaulted to server: K3S_URL is not set or does not answer', 'O worker precisa saber onde está o master: K3S_URL=https://master:6443'); if (token !== TOKEN) return erro('level=fatal msg="Error: token CA hash does not match the Cluster CA certificate hash"', 'A senha do cluster está no master, em ' + ARQ_TOKEN);
    if (!cl.k3s.nos.includes(s.noNome)) cl.k3s.nos.push(s.noNome); return { saida: passos(['systemd: Starting k3s-agent']) };
  },
  'ggml-rpc-server'(a, c) { const eu = c.s.noNome; if (!eu) return erro('ggml-rpc-server: este aqui é o master', 'Ligue nos workers: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"'); if (!/0\.0\.0\.0|10\.10\.10/.test(a.join(' '))) return erro('Starting RPC server on 127.0.0.1:50052', 'Assim ele só atende o próprio worker. Use -H 0.0.0.0 para o master alcançar.'); if (!c.s.cluster.rpc.includes(eu)) c.s.cluster.rpc.push(eu); return { saida: 'WARNING: Host 0.0.0.0 is != 127.0.0.1. Never expose the RPC server to an open network!\nStarting RPC server on 0.0.0.0:50052', dica: 'O aviso é sério: ele não pede senha. Só faça isso em uma rede isolada, como a deste cluster.' }; },
  'llama-cli': (a, c) => manda(c) ?? llama(a, c), vllm: (a, c) => manda(c) ?? vllm(a, c), ray,
};
export const CLUSTER = Object.fromEntries(Object.entries(COMANDOS).map(([n, f]) => [n, SISTEMA[n] ? (a, c) => c.s.cluster ? f(a, c) : SISTEMA[n](a, c) : soCluster(f)]));
export const SO_CLUSTER = Object.keys(COMANDOS).filter(n => !SISTEMA[n]);
export const MANUAL_CLUSTER = { 'Cluster': { wwctl: ['cuida da imagem e do cadastro dos workers', 'sudo wwctl node list'], nmcli: ['configura as placas de rede no Rocky', 'nmcli device'], setenforce: ['liga e desliga o SELinux até reiniciar', 'sudo setenforce 0'], 'ether-wake': ['liga uma máquina pelo MAC', `sudo ether-wake ${MACS.c1}`], pdsh: ['roda um comando em várias máquinas', 'pdsh -w c[1-4] uptime'], sinfo: ['mostra os workers. -R diz o motivo de um estar fora', 'sinfo'], squeue: ['mostra a fila', 'squeue'], srun: ['roda agora nos workers. -n processos, -N máquinas', 'srun -n 16 ./pi'], sbatch: ['põe um trabalho na fila', 'sbatch pi.sbatch'], scancel: ['tira um trabalho da fila', 'scancel 3'], scontrol: ['muda e mostra a configuração', 'sudo scontrol update nodename=c1 state=resume'], mpicc: ['compila um programa em C com MPI', 'mpicc pi.c -o pi'], module: ['escolhe versões de programas', 'module avail'], chronyc: ['acerta o relógio', 'sudo chronyc makestep'], etherwake: ['liga uma máquina pela rede', 'sudo etherwake c3'], kubectl: ['comanda o Kubernetes', 'sudo kubectl get pods -o wide'], 'ggml-rpc-server': ['empresta a memória do worker para a IA', 'ggml-rpc-server -H 0.0.0.0 -p 50052'], 'llama-cli': ['conversa com um modelo, com ou sem --rpc', 'llama-cli -m modelo.gguf -p "oi"'], ray: ['junta máquinas para programas em Python', 'ray status'], vllm: ['serve um modelo para muita gente', 'vllm serve modelo'] } };

// ---- como cada objetivo começa
function doZero(s) {
  s.cluster = { nos: {}, conf: null, fila: [], feitos: [], prox: 1, medidas: {}, portas: [], servindo: [], rpc: [], ray: [], lotes: {}, k3s: null, ia: null, trabalho: null, ww: novoWw() };
}
const cadastro = n => `wwctl node add --image=rocky-9 --profile=nodes --netname=default --ipaddr=${IP(n)} --hwaddr=${MACS[n]} ${n}`;
function base(s, { slurm = true, conf = SLURM, nos = NOS, k3s = false } = {}) {
  s.cluster = { nos: Object.fromEntries(nos.map(n => [n, novoNo()])), conf: null, fila: [], feitos: [], prox: 1, medidas: {}, portas: [], servindo: [], rpc: [], ray: [], lotes: {}, k3s: null, ia: null, trabalho: null };
  for (const p of ['/etc/slurm', PUB + '/modulefiles']) S.criarPasta(s, p);
  s.arquivos['/etc/hosts'] = `127.0.0.1 localhost\n10.10.10.1 ${s.host}\n` + nos.map(n => `${IP(n)} ${n}\n`).join(''); s.pacotes.push('slurm', 'mpi'); s.apt = true;
  Object.assign(s.servicos, { munge: { on: true, auto: true }, chrony: { on: true, auto: true }, 'nfs-server': { on: true, auto: true } });
  if (s.servicos.firewalld) { s.servicos.firewalld = { on: false, auto: false }; s.fw.ativo = false; } // em um cluster, a rede isolada faz o papel do firewall
  if (nos === NOS) { s.arquivos[CONF] = conf; s.servicos.slurmctld = { on: slurm, auto: slurm }; const h = S.casa(s); s.arquivos[h + '/pi.c'] = PI_C; s.arquivos[h + '/pingpong.c'] = PING_C; }
  if (k3s) { s.cluster.k3s = { nos: ['master', ...nos], fechados: [], deps: {}, svcs: {}, pods: [], serie: 1 }; s.servicos.k3s = { on: true, auto: true }; S.criarPasta(s, S.pai(ARQ_TOKEN)); s.arquivos[ARQ_TOKEN] = TOKEN + '\n'; }
}
const CONF_VAZIO = CABECA + '# aqui entram os workers (NodeName) e a fila (PartitionName)\n';
function aulaSlurm(s) { const h = S.casa(s); s.arquivos[CONF] ??= CONF_VAZIO; s.servicos.slurmctld ??= { on: false, auto: false }; s.arquivos[h + '/pi.c'] ??= PI_C; s.arquivos[h + '/pingpong.c'] ??= PING_C; }
function porModelos(s) { const d = S.casa(s) + '/modelos'; S.criarPasta(s, d); for (const [f, k] of Object.entries(ARQS)) { s.arquivos[`${d}/${f}`] = 'GGUF\n'; s.pesos[`${d}/${f}`] = MODELOS[k].arquivo; } }

// ---- o mesmo cluster de um objetivo para o outro
/** guardados: um retrato do cluster ao fim de cada objetivo, do mais antigo ao mais novo. s.cluster.feitas diz por quais ele passou. */
export function guardarCluster(guardados, s) {
  const f = s.cluster.feitas; if (!f.includes('cl0') && guardados.some(g => g.cluster.feitas.includes('cl0'))) return guardados; // a base pronta não apaga o que a pessoa montou
  return [...guardados.filter(g => g.cluster.feitas.length < f.length && g.cluster.feitas.every(x => f.includes(x))), s];
}
/** O retrato de onde este objetivo pode continuar. O do Slurm só continua do cluster montado do zero: na base pronta ele já vem configurado. */
export const deOnde = (guardados, x) => !x.segue ? null : guardados.findLast(g => !g.cluster.feitas.includes(x.id) && (x.id !== 'cl1' || g.cluster.feitas.includes('cl0'))) ?? null;
/** O cluster guardado, religado e pronto para o próximo objetivo. */
export function seguirCluster(guardado, x) {
  const s = structuredClone(guardado), cl = s.cluster;
  for (const n of NOS) cl.nos[n] = novoNo();
  Object.assign(cl, { fila: [], trabalho: null, ia: null, rpc: [], ray: [], portas: [], servindo: [] }); Object.assign(s, { historico: [], visto: {}, vars: {}, no: null, cwd: S.casa(s) });
  x.segue(s); acertar(s); return s;
}
const SBATCH = '#!/bin/bash\n#SBATCH --job-name=pi\n#SBATCH --ntasks=16\n#SBATCH --time=00:05:00\n#SBATCH --output=pi.out\n\nmodule load openmpi5\nsrun ./pi\n', MEDIR = '#!/bin/bash\n# o mesmo cálculo, com cada vez mais processos\nfor n in 1 2 4 8 16 32; do\n    srun -n $n ./pi\ndone\n';
const deploy = ({ nome = 'site', replicas = 3, imagem = 'traefik/whoami', args = '', limite = '64Mi', alvo = 80, porta = 30080 } = {}) => `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${nome}\nspec:\n  replicas: ${replicas}\n  selector:\n    matchLabels:\n      app: ${nome}\n  template:\n    metadata:\n      labels:\n        app: ${nome}\n    spec:\n      containers:\n        - name: ${nome}\n          image: ${imagem}\n${args ? `          args: ["${args}"]\n` : ''}          resources:\n            limits:\n              memory: ${limite}\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: ${nome}\nspec:\n  type: NodePort\n  selector:\n    app: ${nome}\n  ports:\n    - port: 80\n      targetPort: ${alvo}\n      nodePort: ${porta}\n`;
const fez = (s, re) => s.historico.some(h => re.test(h));
const GPU_PY = 'import time\nimport numpy as np\nimport cupy as cp\n\nfor n in [100, 2000, 8000]:\n    a = np.random.rand(n, n).astype(np.float32)\n\n    t = time.perf_counter()\n    np.dot(a, a)\n    cpu = time.perf_counter() - t\n\n    t = time.perf_counter()\n    b = cp.asarray(a)                    # copia da RAM para a VRAM\n    cp.cuda.Stream.null.synchronize()\n    copia = time.perf_counter() - t\n\n    t = time.perf_counter()\n    cp.dot(b, b)\n    cp.cuda.Stream.null.synchronize()    # espera a placa terminar\n    gpu = time.perf_counter() - t\n\n    print(f"{n:5} x {n:<5} CPU {cpu * 1000:9.3f} ms   copia {copia * 1000:7.3f} ms   GPU {gpu * 1000:8.3f} ms")\n';
const NUMBA_PY = 'import time\nfrom numba import njit\n\ndef soma(n):\n    total = 0.0\n    for i in range(n):\n        total += (i % 7) * 0.5\n    return total\n\nrapida = njit(soma)\n\nfor nome, f in [("Python puro", soma), ("Numba, primeira vez", rapida), ("Numba, segunda vez", rapida)]:\n    t = time.perf_counter()\n    f(100000)\n    print(f"{nome:20} {(time.perf_counter() - t) * 1000:9.3f} ms")\n';
export const MISSOES_CLUSTER = [
  { id: 'cl0', monta: true, zero: true, so: 'rocky', pecas: PC, host: 'master', nome: 'Cluster do zero', nivel: 'Montagem', resumo: 'Cinco mini PCs com um Ubuntu esquecido. Instale o Rocky em um, crie a imagem dos outros quatro e faça todos ligarem pela rede.', preparar: doZero },
  { id: 'cl1', monta: true, so: 'rocky', pecas: PC, host: 'master', nome: 'O primeiro cluster', nivel: 'Começo', resumo: 'Com os workers no ar, configure o Slurm. O mesmo cálculo de π fica 21 vezes mais rápido.', segue: aulaSlurm, preparar(s) { base(s, { slurm: false, conf: CONF_VAZIO }); } },
  { id: 'cl2', monta: true, so: 'rocky', segue() {}, pecas: PC, host: 'master', nome: 'Um site que não cai', nivel: 'Mercado', resumo: 'Kubernetes em cinco máquinas. Desligue uma no meio do caminho e o site continua no ar.', preparar(s) { base(s); } },
  { id: 'cl3', monta: true, so: 'rocky', segue: porModelos, pecas: PC, host: 'master', nome: 'IA dividida entre PCs', nivel: 'IA', resumo: 'Um modelo de 32B não cabe em nenhum dos mini PCs. Somando a memória dos cinco, cabe.', preparar(s) { base(s); porModelos(s); } },
  { id: 'cl4', pecas: 'b550m r5600g box d4-16 sata g3060 f450', host: 'gpu', nome: 'GPU por dentro', nivel: 'IA', resumo: 'Meça quando a placa de vídeo ganha do processador, e quando a cópia dos dados estraga tudo.', preparar(s) { s.cluster = null; s.apt = s.driver = true; s.pacotes.push('driver', 'cupy'); const h = S.casa(s); s.arquivos[h + '/gpu.py'] = GPU_PY; s.arquivos[h + '/laco.py'] = NUMBA_PY; } },
  { id: 'cl5', pecas: 'b650 r7600 box d5-32 nvme g3090 f850', host: 'gpu1', nome: 'IA para a empresa inteira', nivel: 'Mercado', resumo: 'Dois servidores com placa de vídeo, Ray e vLLM: um modelo grande atendendo muita gente ao mesmo tempo.', preparar(s) { base(s, { nos: ['gpu2'] }); s.driver = true; s.pacotes.push('driver'); } },
].map(x => ({ trilha: 'cluster', cluster: x.id !== 'cl4', nos: x.id === 'cl5' ? ['gpu2'] : NOS, ...x }));

export function passosCluster(s, m, missao) {
  const v = s.visto, cl = s.cluster, casa = S.casa(s), tem = f => S.existe(s, `${casa}/${f}`), conferir = P('Ver se todos respondem', 'O pdsh manda o mesmo comando para várias máquinas de uma vez. c[1-4] quer dizer de c1 até c4.', 'pdsh -w c[1-4] uptime', v.pdsh);
  if (missao.zero) { const w = cl.ww, img = w.imagens['rocky-9'], cad = Object.keys(w.nos), sv = s.servicos; return [
    P('Ver as duas redes', `O master tem um pé em cada mundo: o Wi-Fi vai para a internet, e a ${PLACA} vai para o switch. Ela ainda não tem endereço.`, 'ip a', fez(s, /^ip a/)),
    P('Dar um endereço fixo ao master', 'Os workers vão procurar o master sempre no mesmo lugar. Por isso ele não pode mudar.', `sudo nmcli con mod ${PLACA} ipv4.method manual ipv4.addresses 10.10.10.1/24 && sudo nmcli con up ${PLACA}`, !!w.ip),
    P('Abrir a rede interna', 'O firewall e o SELinux barrariam o boot pela rede. Desligar é uma troca: só vale porque o switch não encosta em nenhuma outra rede.', 'sudo systemctl disable --now firewalld && sudo setenforce 0', !s.fw.ativo && cl.permissivo),
    P('Somar o repositório do OpenHPC', 'O OpenHPC reúne os programas de cluster, já testados juntos.', `sudo dnf -y install ${REPO}`, w.repo),
    P('Ligar o repositório crb', 'Ele vem com o Rocky, mas desligado, e guarda peças de que o OpenHPC precisa.', 'sudo dnf config-manager --set-enabled crb', w.crb),
    P('Instalar as ferramentas no master', 'O Warewulf entrega o sistema aos workers. O Slurm vai cuidar da fila. O ohpc-base traz o pdsh.', 'sudo dnf -y install ohpc-base warewulf-ohpc ohpc-slurm-server', ['ohpc-base', 'warewulf-ohpc', 'ohpc-slurm-server'].every(x => w.pacotes.includes(x))),
    P('Dizer ao Warewulf qual é a rede', 'Troque o endereço de exemplo pelo do master. O template static faz ele responder só para quem está cadastrado.', `sudo nano ${WWCONF}`, w.pronto || (/^ipaddr: 10\.10\.10\.1$/m.test(s.arquivos[WWCONF] ?? '') && /^network: 10\.10\.10\.0$/m.test(s.arquivos[WWCONF])), { exemplo: CONF_WW }),
    P('Ligar o Warewulf', 'O configure liga três serviços: o DHCP dá endereços, o TFTP entrega o começo do boot e o NFS compartilha as pastas.', 'sudo systemctl enable --now warewulfd && sudo wwctl configure --all', w.pronto && sv.warewulfd?.on),
    P('Baixar a imagem dos workers', 'Em vez de instalar quatro vezes, você prepara um sistema só. Os quatro vão carregar uma cópia dele.', `sudo wwctl image import docker://${IMAGEM} rocky-9`, !!img),
    P('Somar o OpenHPC na imagem', 'A imagem é outro Linux, separado do master. O image exec roda um comando lá dentro.', `sudo wwctl image exec rocky-9 -- dnf -y install ${REPO}`, !!img?.repo),
    P('Instalar o que o worker usa', 'O cliente do Slurm, o acerto de relógio e os módulos.', `sudo wwctl image exec rocky-9 -- dnf -y install ${NA_IMAGEM.join(' ')}`, !!img && NA_IMAGEM.every(x => img.pacotes.includes(x))),
    P('Ligar os serviços na imagem', 'Assim todo worker já acorda com eles no ar.', 'sudo wwctl image exec rocky-9 -- systemctl enable munge slurmd chronyd', !!img && ['munge', 'slurmd', 'chronyd'].every(x => img.servicos.includes(x))),
    P('Levar a chave e o relógio', 'O overlay é uma camada de arquivos por cima da imagem. A chave do munge prova quem é do cluster, e o chrony copia a hora do master.', `sudo wwctl overlay create nodeconfig && sudo wwctl overlay import --parents nodeconfig ${CHAVE} && sudo wwctl overlay import --parents nodeconfig ${CHRONY} /etc/chrony.conf.ww`, [CHAVE, CHRONY].every(x => w.overlays.nodeconfig?.includes(x))),
    P('Criar um perfil para os workers', 'O que é igual nos quatro fica no perfil, e não se repete em cada cadastro.', 'sudo wwctl profile add nodes --profile default && sudo wwctl profile set --yes nodes --system-overlays nodeconfig --tagadd ntpserver=10.10.10.1', !!w.perfis.nodes?.overlays?.includes('nodeconfig') && !!w.perfis.nodes.hora),
    P('Tentar ligar sem cadastro', 'Vai dar errado, e é para dar. O ether-wake liga uma máquina pela rede, pelo MAC. Este é o do c1.', `sudo ether-wake ${MACS.c1}`, w.tentou.length > 0 || cad.length > 0),
    P('Cadastrar o c1', 'É aqui que nasce o nome: este MAC se chama c1, usa este endereço e carrega esta imagem.', 'sudo ' + cadastro('c1'), !!w.nos.c1),
    P('Escrever o cadastro dos outros', 'Um script com três linhas iguais, mudando o nome, o endereço e o MAC.', 'nano cadastro.sh', tem('cadastro.sh') || cad.length > 3, { exemplo: '#!/bin/bash\n# os MACs anotados na BIOS\n' + ['c2', 'c3', 'c4'].map(n => cadastro(n) + '\n').join('') }),
    P('Rodar o cadastro', 'Agora o master conhece os quatro.', 'sudo bash cadastro.sh', cad.length > 3),
    P('Conferir a lista', 'Compare com o que você anotou. Um MAC trocado aqui é um worker com o nome errado.', 'sudo wwctl node list', fez(s, /wwctl node list/)),
    P('Atualizar os serviços', 'O overlay build monta os arquivos de cada worker, e o configure avisa o DHCP.', 'sudo wwctl overlay build && sudo wwctl configure --all', w.dhcp.length > 3 && cad.every(n => w.nos[n].arquivos.includes(CHAVE))),
    P('Ligar a segurança', 'O munge confere a chave de quem fala com o master.', 'sudo systemctl enable --now munge', !!sv.munge?.on),
    P('Ligar os quatro', 'Olhe o rack: cada um pergunta quem é, recebe o endereço e carrega o sistema na memória.', `for mac in ${NOS.map(n => MACS[n]).join(' ')}; do sudo ether-wake $mac; done`, NOS.every(n => cl.nos[n]?.on)),
    P('Ver se todos respondem', 'Era a meta da aula: quatro workers vivos em um comando só. O próximo objetivo, O primeiro cluster, continua daqui e põe o Slurm para trabalhar.', 'pdsh -w c[1-4] uptime', fez(s, /pdsh .*uptime/) && NOS.every(n => cl.nos[n]?.on))]; }
  if (missao.id === 'cl1') { conferir.texto = cl.ww ? 'É o cluster que você montou, agora com o sistema já no ar. O pdsh manda o mesmo comando para c1 até c4.' : 'Aqui o Rocky, a imagem e o cadastro dos workers já vêm prontos. É isso que o Cluster do zero ensina a fazer. O pdsh manda o mesmo comando para c1 até c4.'; const feito = Object.keys(cl.medidas).length; return [
    conferir,
    P('Contar os núcleos', 'O Slurm precisa saber o que cada worker tem. São 4 núcleos, e cada um atende 2 filas: 8 threads.', 'pdsh -w c1 lscpu', fez(s, /lscpu/)),
    P('Descrever os workers', 'O slurm.conf lista as máquinas e a fila. Os números têm de bater com o lscpu. O editor tem um exemplo pronto para colar.', `sudo nano ${CONF}`, !lerConf(s.arquivos[CONF]).erro, { exemplo: SLURM }),
    P('Ligar o chefe da fila', 'O slurmctld roda no master e decide quem trabalha. Nos workers já roda o slurmd, que obedece.', 'sudo systemctl enable --now slurmctld', s.servicos.slurmctld.on),
    P('Ver os workers livres', 'idle quer dizer livre. Se algum aparecer como drain ou down, tem algo errado.', 'sinfo', v.sinfo),
    P('Mandar trabalho para os quatro', 'O srun espalha um comando. Cada linha da resposta vem de uma máquina.', 'srun -N 4 hostname', v.srun >= 4),
    P('Ler o programa', 'O MPI dá um número a cada processo. Cada um soma as próprias fatias, e no fim todos juntam o resultado em uma mensagem só.', 'cat pi.c', fez(s, /cat .*pi\.c/)),
    ...(cl.ww ? [P('Instalar o compilador e o MPI', 'O master ainda não tem com o que compilar. O OpenHPC traz os dois, feitos um para o outro, e entrega aos workers pela pasta compartilhada.', 'sudo dnf -y install gnu15-compilers-ohpc openmpi5-pmix-gnu15-ohpc', S.tem(s, 'mpi'))] : []),
    P('Compilar', 'A pasta pessoal é a mesma em todas as máquinas, por NFS. Compilou aqui, já está em todas.', 'mpicc pi.c -o pi', tem('pi')),
    P('Escrever um trabalho', 'Em um cluster de verdade ninguém fica esperando: você deixa o pedido na fila. As linhas #SBATCH dizem o que ele precisa.', 'nano pi.sbatch', tem('pi.sbatch'), { exemplo: SBATCH }),
    P('Pôr na fila', 'Olhe os workers acenderem.', 'sbatch pi.sbatch', v.sbatch),
    P('Espiar a fila', 'R é de rodando. PD seria esperando vaga.', 'squeue', v.squeue),
    P('Ler o resultado', 'A saída foi para um arquivo, porque ninguém estava olhando.', 'cat pi.out', fez(s, /cat .*pi\.out/)),
    P('Preparar a medição', 'O mesmo cálculo com 1, 2, 4, 8, 16 e 32 processos.', 'nano medir.sh', tem('medir.sh'), { exemplo: MEDIR }),
    P('Medir', 'Estes são os tempos que o grupo mediu no cluster de verdade.', 'bash medir.sh', feito >= 6),
    P('Ver a curva', 'Até 16 quase dobra a cada passo. De 16 para 32 ganha pouco: os núcleos acabaram, e agora dois processos dividem o mesmo.', null, v.painel, { painel: true }),
    P('Medir a rede', 'Na mesma máquina, a ida e volta de uma mensagem leva 0,25 microssegundo. Compile o teste e compare com duas máquinas.', 'mpicc pingpong.c -o pingpong && srun -N 1 -n 2 ./pingpong && srun -N 2 -n 2 ./pingpong', v.ping1 && v.ping2)]; }
  if (missao.id === 'cl2') { const k = cl.k3s, alvo = `http://${S.ipDe(s)}:30080`, d = k?.deps.site; return [
    conferir,
    P('Instalar o Kubernetes no master', 'O k3s é o Kubernetes em um arquivo só, muito usado em homelab.', 'curl -sfL https://get.k3s.io | sh -', !!k),
    P('Pegar a senha do cluster', 'Quem quiser entrar no cluster precisa dela. Aqui ela fica guardada em uma variável.', `TOKEN=$(sudo cat ${ARQ_TOKEN})`, !!s.vars.TOKEN || k?.nos.length > 1),
    P('Juntar os workers', 'O mesmo instalador, agora dizendo onde está o master e qual é a senha.', 'pdsh -w c[1-4] "curl -sfL https://get.k3s.io | K3S_URL=https://master:6443 K3S_TOKEN=$TOKEN sh -"', k?.nos.length > 4),
    P('Ver as cinco máquinas', 'Todas devem estar Ready.', 'sudo kubectl get nodes', v.knodes && k?.nos.length > 4),
    P('Descrever o site', 'O Deployment pede três cópias. O Service dá um endereço único para elas. Você diz o que quer, não como fazer.', 'nano site.yaml', tem('site.yaml'), { exemplo: deploy() }),
    P('Aplicar', 'Ele lê o pedido e começa a cumprir.', 'sudo kubectl apply -f site.yaml', !!d),
    P('Ver onde foram parar', 'Cada cópia é um pod. Repare na coluna NODE: ele espalhou sozinho.', 'sudo kubectl get pods -o wide', v.kpods >= 3),
    P('Abrir o site', 'Recarregue algumas vezes: o Hostname muda, porque cada pedido cai em uma cópia.', alvo.replace('http://', ''), v.site, { url: alvo }),
    P('Desligar uma máquina', 'Agora o teste de verdade. Derrube um worker que tem uma cópia do site.', `ssh ${k?.pods.find(p => p.dep === 'site' && p.no !== 'master' && !p.fim)?.no ?? 'c1'} sudo poweroff`, k && Object.keys(cl.nos).some(n => !cl.nos[n].on) || v.kmorreu),
    P('Ver o conserto automático', 'A cópia que estava lá aparece como Terminating, e outra já nasceu em uma máquina viva. Aqui é na hora. De verdade, ele espera uns 5 minutos para ter certeza.', 'sudo kubectl get pods -o wide', v.kmorreu),
    P('Abrir o site de novo', 'Continua no ar, com uma máquina a menos.', alvo.replace('http://', ''), v.kdepois, { url: alvo }),
    P('Aguentar mais gente', 'Seis cópias em vez de três, com uma linha.', 'sudo kubectl scale deployment site --replicas=6', d?.replicas >= 6),
    P('Ver o mapa', 'O Painel mostra as cópias em cada máquina.', null, v.painel, { painel: true })]; }
  if (missao.id === 'cl3') { const g = 'modelos/qwen3-32b-q4_k_m.gguf', p8 = 'modelos/llama-3.1-8b-q4_k_m.gguf', rpc = '--rpc c1:50052,c2:50052,c3:50052,c4:50052'; return [
    conferir,
    P('Ver os modelos', 'Cada mini PC tem 16 GB, e uns 12 livres. Compare com o tamanho dos arquivos.', 'ls -lh modelos', fez(s, /ls .*modelos/)),
    P('Tentar em uma máquina só', 'Vai dar erro, e é para dar: o modelo pede 21,9 GB.', `llama-cli -m ${g} -p "Quem é você?"`, v.naoCoube || v['dividida-m32']),
    P('Emprestar a memória dos workers', 'O ggml-rpc-server deixa outra máquina usar a memória e o processador desta. É um recurso experimental do llama.cpp e não tem senha: só em rede isolada.', 'pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"', cl.rpc.length >= 4),
    P('Rodar dividido', 'Cada máquina guarda um quinto do modelo. Os workers acendem enquanto ele escreve.', `llama-cli -m ${g} ${rpc} -p "Quem é você?"`, v['dividida-m32']),
    P('Rodar o modelo pequeno sozinho', 'O de 8B cabe em uma máquina. Guarde a velocidade.', `llama-cli -m ${p8} -p "Quem é você?"`, v['sozinha-m8']),
    P('Rodar o pequeno dividido', 'Agora em cinco máquinas. Ficou mais rápido?', `llama-cli -m ${p8} ${rpc} -p "Quem é você?"`, v['dividida-m8']),
    P('Ver a divisão', 'Dividir faz caber, não faz correr: uma máquina trabalha por vez, e ainda há o vaivém pela rede.', null, v.painel, { painel: true })]; }
  if (missao.id === 'cl4') return [
    P('Ver a placa', 'O CUDA é a forma de programar placas da NVIDIA. A versão dele aparece no canto do nvidia-smi.', 'nvidia-smi', v.smi),
    P('Ler o programa', 'O NumPy faz contas com matrizes no processador. O CuPy tem os mesmos nomes, só que na placa.', 'cat gpu.py', fez(s, /cat .*gpu\.py/)),
    P('Medir', 'Na matriz pequena o processador ganha: a conta acaba antes de a cópia compensar. Na grande, a placa dispara.', 'python3 gpu.py', fez(s, /python3? .*gpu\.py/)),
    P('Tirar a espera', 'Este sed apaga as linhas que esperam a placa terminar. Rode de novo depois.', "sed '/synchronize/d' gpu.py > errado.py", tem('errado.py')),
    P('Medir errado', 'O tempo da GPU ficou quase zero, e é mentira: o programa só deixou o pedido e seguiu em frente.', 'python3 errado.py', fez(s, /python3? .*errado\.py/)),
    P('Acelerar um laço', 'O Numba traduz uma função do Python para código de máquina. A primeira chamada paga a tradução.', 'python3 laco.py', fez(s, /python3? .*laco\.py/))];
  const lotes = cl.lotes, serve = cl.servindo.length > 0; return [
    P('Ver a placa', 'Cada um dos dois servidores tem uma RTX 3090, de 24 GB.', 'nvidia-smi', v.smi),
    P('Tentar em um servidor só', 'Este modelo, em 8 bits, pede uns 34 GB. Vai faltar memória.', `vllm serve ${FP8}`, v.vcheio || serve),
    P('Começar o Ray', 'O Ray junta máquinas e entrega tarefas de Python para elas. O vLLM usa ele para falar com a outra placa.', 'ray start --head --port=6379', cl.ray.length > 0),
    P('Juntar o segundo servidor', 'Ele entra pelo endereço do primeiro.', 'ssh gpu2 ray start --address=gpu1:6379', cl.ray.length > 1),
    P('Conferir', 'Devem aparecer duas GPUs.', 'ray status', v.ray > 1),
    P('Servir o modelo dividido', 'pipeline-parallel-size 2: metade das camadas em cada servidor.', `vllm serve ${FP8} --pipeline-parallel-size 2 --distributed-executor-backend ray &`, serve),
    P('Chamar a API', 'É o mesmo formato da API da OpenAI. Um programa que já usa essa API só troca o endereço.', 'curl localhost:8000/v1/models', fez(s, /curl .*8000/)),
    P('Medir com uma pessoa', 'Uma conversa por vez.', `vllm bench serve --model ${FP8} --max-concurrency 1`, !!lotes[1]),
    P('Medir com 32 pessoas', 'O vLLM junta as conversas em um lote só. Cada uma fica um pouco mais lenta, e o total sobe muito.', `vllm bench serve --model ${FP8} --max-concurrency 32`, Object.keys(lotes).some(n => n >= 16))];
}

const CLUSTER_RUIM = { pecas: PC, host: 'master', cluster: true, nos: NOS }, binario = s => { const p = S.casa(s) + '/pi'; s.arquivos[p] = 'ELF pi\n'; s.perm[p] = '755'; };
const rodouEm = (s, n) => s.cluster.nos[n].on && estadoNo(s, n) === 'idle' && s.servicos.slurmctld?.on;
export const CONSERTOS_CLUSTER = [
  { id: 'cl-caiu', nome: 'Um worker sumiu', nivel: 'Fácil', resumo: 'Os trabalhos de 32 processos não saem mais da fila. Os menores funcionam.', preparar(s) { base(s); binario(s); s.cluster.nos.c3.on = false; }, ok: s => NOS.every(n => rodouEm(s, n)), pistas: ['Pergunte ao Slurm como estão os workers: `sinfo`', 'O asterisco em down* diz que o worker não responde. Qual é, e por quê? `sinfo -R`', 'Ele está vivo na rede? `ping -c 3 c3`', 'Está desligado. Dá para ligar sem levantar da cadeira, com um sinal pela rede: `sudo etherwake c3`'], receita: ['sudo etherwake c3', 'sinfo'], licao: 'Com ReturnToService=1, o worker que volta entra na fila sozinho. Os outros três nem perceberam a falta dele.' },
  { id: 'cl-hora', nome: 'A credencial vencida', nivel: 'Médio', resumo: 'O sinfo diz que está tudo livre, mas todo trabalho que cai no c2 falha na hora.', preparar(s) { base(s); binario(s); s.cluster.nos.c2.relogio = 5400; }, ok: s => NOS.every(n => !s.cluster.nos[n].relogio && s.cluster.nos[n].on), pistas: ['Repita o erro: `srun -N 4 hostname`', 'Credencial vencida sem ninguém ter mexido em senha? Ela vale por poucos minutos. Compare os relógios: `pdsh -w c[1-4] date`', 'O c2 está uma hora e meia atrasado. Quem acerta a hora é o chrony: `pdsh -w c2 chronyc tracking`', 'Mande acertar de uma vez: `pdsh -w c2 sudo chronyc makestep`'], receita: ['pdsh -w c2 sudo chronyc makestep', 'srun -N 4 hostname'], licao: 'Em um cluster, relógio é segurança. O munge assina cada pedido com a hora, para ninguém reaproveitar um antigo.' },
  { id: 'cl-nfs', nome: 'O arquivo que só existe no master', nivel: 'Médio', resumo: 'O programa está lá, compilado e testado. Mesmo assim, o c4 jura que ele não existe.', preparar(s) { base(s); binario(s); s.cluster.nos.c4.nfs = false; }, ok: s => NOS.every(n => s.cluster.nos[n].nfs && s.cluster.nos[n].on), pistas: ['Repita o erro: `srun -n 16 ./pi`', 'O que o c4 enxerga na pasta pessoal? Compare: `pdsh -w c[1-4] ls`', 'As pastas vêm do master pela rede. Veja quem está com elas: `pdsh -w c[1-4] df -h /home`', 'Falta montar no c4: `pdsh -w c4 sudo mount -a`'], receita: ['pdsh -w c4 sudo mount -a', 'srun -n 16 ./pi'], licao: 'Os workers não têm disco: tudo o que eles usam vem do master por NFS. Se o worker liga antes de o master estar pronto, a pasta não monta.' },
  { id: 'cl-conf', nome: 'Núcleos que não existem', nivel: 'Difícil', resumo: 'Alguém ajustou o slurm.conf para “aproveitar melhor as máquinas”. Agora nenhum trabalho roda.', preparar(s) { base(s, { conf: SLURM.replace('CPUs=8', 'CPUs=16').replace('CoresPerSocket=4', 'CoresPerSocket=8') }); binario(s); s.cluster.conf = lerConf(s.arquivos[CONF]); for (const n of NOS) estadoNo(s, n); }, ok: s => NOS.every(n => rodouEm(s, n)), pistas: ['Como estão os workers? `sinfo` e depois `sinfo -R`', 'Low socket*core*thread count: o worker tem menos núcleos do que foi prometido. Quantos tem de verdade? `pdsh -w c1 lscpu`', `E quanto o arquivo diz? \`grep NodeName ${CONF}\``, `Corrija para CPUs=8 e CoresPerSocket=4 com \`sudo nano ${CONF}\`, e mande reler: \`sudo scontrol reconfigure\``, 'O Slurm não confia de novo sozinho. Libere os workers: `sudo scontrol update nodename=c[1-4] state=resume`'], receita: [`sudo sed -i 's/CPUs=16/CPUs=8/; s/CoresPerSocket=8/CoresPerSocket=4/' ${CONF}`, 'sudo scontrol reconfigure', 'sudo scontrol update nodename=c[1-4] state=resume'], licao: 'drain é proposital: o Slurm tira da fila uma máquina em que não confia e espera uma pessoa decidir.' },
  { id: 'k-loop', nome: 'A aplicação que reinicia sem parar', nivel: 'Médio', resumo: 'O site novo foi publicado no Kubernetes e nunca abriu. A contagem de RESTARTS só sobe.', k3s: true, preparar(s) { base(s, { k3s: true }); s.arquivos[S.casa(s) + '/site.yaml'] = deploy({ args: '--porta=8080', alvo: 8080 }); }, antes: ['sudo kubectl apply -f site.yaml'], ok: s => S.acessar(s, S.ipDe(s) + ':30080').status === 200, pistas: ['Veja o estado das cópias: `sudo kubectl get pods`', 'CrashLoopBackOff: ele liga, cai e o Kubernetes tenta de novo, esperando cada vez mais. O que ele disse antes de cair? `sudo kubectl logs deploy/site`', 'A opção -porta não existe. A mensagem mostra o nome certo.', 'Troque --porta por --port no arquivo e aplique: `nano site.yaml` e depois `sudo kubectl apply -f site.yaml`'], receita: ["sed -i 's/--porta=/--port=/' site.yaml", 'sudo kubectl apply -f site.yaml'], licao: 'CrashLoopBackOff não é o defeito, é a reação a ele. O motivo está quase sempre no kubectl logs.' },
  { id: 'k-oom', nome: 'Morto por falta de memória', nivel: 'Difícil', resumo: 'O painel da empresa cai segundos depois de ligar, e o log não mostra erro nenhum.', k3s: true, preparar(s) { base(s, { k3s: true }); s.arquivos[S.casa(s) + '/painel.yaml'] = deploy({ nome: 'painel', replicas: 1, imagem: 'grafana/grafana', limite: '64Mi', alvo: 3000, porta: 30300 }); }, antes: ['sudo kubectl apply -f painel.yaml'], ok: s => S.acessar(s, S.ipDe(s) + ':30300').status === 200, pistas: ['Veja o estado: `sudo kubectl get pods`', 'OOMKilled: o Linux matou o programa por passar do limite de memória. Qual é o limite? `sudo kubectl describe pod painel`', 'Compare o limite com o uso no pico. As máquinas têm memória livre? `sudo kubectl top nodes`', 'Suba o limite para 256Mi em painel.yaml e aplique: `sudo kubectl apply -f painel.yaml`'], receita: ["sed -i 's/64Mi/256Mi/' painel.yaml", 'sudo kubectl apply -f painel.yaml'], licao: 'O limite protege os vizinhos de um programa que cresce sem parar. Curto demais, ele derruba quem está saudável. Meça antes de escolher.' },
].map(x => ({ ...CLUSTER_RUIM, ...x }));

// ---- o Painel
const COR = { idle: ['livre', '#1d8a4d'], alloc: ['trabalhando', '#0d4a96'], drain: ['fora da fila', '#b3541e'], 'down*': ['não responde', '#b3261e'], ligado: ['ligado', '#1d8a4d'], desligado: ['desligado', '#b3261e'] };
function curva(med) {
  const ns = Object.keys(med).map(Number).sort((a, b) => a - b), X = n => 60 + Math.log2(n) * 88, Y = g => 330 - g / 34 * 300, ganho = n => 34.8664 / med[n], pts = ns.map(n => `${X(n)},${Y(ganho(n))}`).join(' ');
  const ideal = [1, 2, 4, 8, 16, 32].map(n => `${X(n)},${Y(n)}`).join(' ');
  return `<figure style="background:#fff;border:1px solid var(--linha);max-width:680px"><svg viewBox="0 0 560 380" role="img" aria-label="Ganho de velocidade: ${ns.map(n => `${n} processos, ${num(ganho(n))} vezes`).join('; ')}" font-size="14" fill="#3c4a60">${[0, 8, 16, 24, 32].map(g => `<path d="M60 ${Y(g)}H510" stroke="#d3dbe5"/><text x="50" y="${Y(g) + 5}" text-anchor="end">${g}×</text>`).join('')}${[1, 2, 4, 8, 16, 32].map(n => `<text x="${X(n)}" y="354" text-anchor="middle">${n}</text>`).join('')}<text x="285" y="375" text-anchor="middle">processos</text><polyline points="${ideal}" fill="none" stroke="#5a6779" stroke-width="2" stroke-dasharray="5 5"/><text x="${X(16) - 8}" y="${Y(20)}" text-anchor="end">se dobrasse sempre</text><polyline points="${pts}" fill="none" stroke="#0d4a96" stroke-width="3"/>${ns.map(n => `<circle cx="${X(n)}" cy="${Y(ganho(n))}" r="5" fill="#0d4a96"/>${n > 2 ? `<text x="${X(n) + 8}" y="${Y(ganho(n)) + 18}" fill="#0e1c2f" font-weight="600">${num(ganho(n))}×</text>` : ''}`).join('')}</svg></figure>`;
}
/** Desenho do cluster em HTML. Só entra texto que o próprio simulador criou, menos os nomes do Kubernetes, que passam por h. */
export function painelCluster(s, h) {
  const cl = s.cluster, k = cl.k3s, nomes = [s.host, ...Object.keys(cl.nos)];
  const linha = n => { const no = cl.nos[n], e = !no ? 'ligado' : (s.servicos.slurmctld?.on && cl.conf ? estadoNo(s, n) : null) ?? (no.on ? 'ligado' : 'desligado'), [t, cor] = COR[no && !no.on ? 'desligado' : e], pods = k?.pods.filter(p => p.no === n && !p.fim) ?? [], ia = cl.ia?.partes.includes(n);
    return `<tr><th>${h(n)}</th><td><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${cor};margin-right:8px"></i>${t}</td>${k ? `<td>${pods.map(p => h(p.dep)).join(', ') || 'nenhuma cópia'}</td>` : ''}${cl.ia ? `<td>${ia ? `<div class="trilho"><i style="width:${Math.min(100, cl.ia.parte / 24 * 100)}%"></i></div>${num(cl.ia.parte)} GB do modelo` : 'sem parte'}</td>` : ''}</tr>`; };
  const n = Object.keys(cl.medidas).length, l = Object.entries(cl.lotes ?? {});
  return `<div class="app"><div><h4>O cluster agora</h4><p>${cl.ia ? `${cl.ia.modelo} dividido em ${cl.ia.partes.length} ${cl.ia.partes.length > 1 ? 'partes' : 'parte'}.` : k ? 'Cada cópia do site e a máquina em que ela está.' : 'Um master que manda e os workers que calculam.'}</p></div><table><tr><th>Máquina</th><th>Estado</th>${k ? '<th>Cópias</th>' : ''}${cl.ia ? '<th>IA</th>' : ''}</tr>${nomes.map(linha).join('')}</table>
    ${n > 1 ? `<div><h4>Quanto cada processo ajuda</h4><p>${Object.keys(cl.medidas).every(x => PI[x]) ? 'Tempos medidos em um cluster de verdade.' : 'Os pontos fora de 1, 2, 4, 8, 16 e 32 são estimados.'}</p></div>${curva(cl.medidas)}` : ''}${l.length ? `<table><tr><th>Conversas juntas</th><th>Total (tokens/s)</th><th>Cada uma</th></tr>${l.map(([q, t]) => `<tr><td>${q}</td><td>${num(t, 0)}</td><td>${num(t / q)}</td></tr>`).join('')}</table><p>Velocidades estimadas.</p>` : ''}</div>`;
}
