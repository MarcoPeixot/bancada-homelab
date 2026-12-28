// Docker do simulador: imagens, contêineres com os próprios arquivos, volumes, redes, build e compose.
// O que cada contêiner enxerga por dentro (porDentro, devolver) mora em sistema.js, porque o navegador também usa.
import { semDockerMac } from './mac.js';
import { gpus } from './regras.js';
import * as S from './sistema.js';
import { cor, erro, semFim, tabela } from './arquivos.js';
import { instalaCom } from './comandos.js';
import { contexto } from './linux.js';

const daemon = (t, dica, cod = 125) => erro(`docker: Error response from daemon: ${t}`, dica, cod);
export const semDocker = c => c.s.distro === 'macos' ? semDockerMac(c) : !c.s.servicos.docker?.on ? erro('Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?', 'O serviço está parado. Ligue com: sudo systemctl enable --now docker')
  : !c.root && c.s.grupoDocker !== 'ativo' ? erro('permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock', 'Use sudo, ou entre no grupo do Docker com: sudo usermod -aG docker $USER e depois newgrp docker') : null;

function puxar(c, n) {
  const img = S.imagem(n, c.s); if (!img) return daemon(`pull access denied for ${n}, repository does not exist or may require 'docker login'.`, `Imagens deste simulador: ${Object.keys(S.IMAGENS).join(', ')}.`);
  if (img.propria || c.s.docker.imagens.includes(img.nome)) return { saida: [] };
  if (S.usadoGB(c.s) + img.mb / 1000 > S.totalGB(c.m) * 0.95) return erro('failed to register layer: write: no space left on device', 'O disco encheu. Veja com docker system df e df -h.');
  c.s.docker.imagens.push(img.nome); c.arrumar();
  return { saida: [{ t: `${n.includes(':') ? n.split(':')[1] : 'latest'}: Pulling from ${img.nome.includes('/') ? img.nome : 'library/' + img.nome}`, ms: 300 }, { barra: 'Downloading', gb: Math.max(0.1, +(img.mb / 1000).toFixed(1)), ms: 600 + img.mb * 0.8 }, { t: `Digest: sha256:${S.codigo(img.nome)}${S.codigo(img.nome + '2')}\nStatus: Downloaded newer image for ${n}` }] };
}

// ---- contêineres
/** Roda um comando dentro do contêiner, com os arquivos dele. `extra` troca para onde vai a saída. */
function rodarDentro(c, k, args, extra) {
  const t = S.porDentro(c.s, k), n = { ...contexto(t, c.m), stdin: c.stdin, tty: c.tty, conta: c.conta, conversa: c.conversa, saida: c.saida, erros: c.erros, dica: c.dica, ...extra };
  if (extra?.cwd) t.cwd = S.caminho(t, extra.cwd); Object.assign(t.vars, extra?.env);
  const cod = c.sh.invocar(args, n); S.devolver(c.s, k, t);
  return { cod, t, acao: n.acao };
}
/** Liga o contêiner. Se o programa principal termina, o contêiner termina junto. */
function acender(c, k) {
  const { s } = c, img = S.imgDe(k), cair = (cod, ...t) => { k.on = false; k.cod = cod; k.morre = true; k.logs.push(...t); };
  Object.assign(k, { on: true, parada: false, morre: false, cod: 0, serve: null }); k.logs ??= [];
  if (k.comando) {
    const { cod, t } = rodarDentro(c, k, k.comando, { stdin: '', tty: false, saida: x => k.logs.push(x.t ?? ''), erros: x => k.logs.push(x.t ?? ''), dica: () => {} }), p = t.processos.find(x => x.porta);
    if (p) k.serve = { porta: p.porta, raiz: p.raiz }; else cair(cod);
  } else if (img.cmd) cair(0); // bash ou python sem ninguém digitando termina na hora
  else if (img.exige && !k.env[img.exige]) cair(1, `Error: Database is uninitialized and superuser password is not specified.\n       You must specify ${img.exige} to a non-empty value for the superuser.`);
  else { k.logs.push(`${k.imagem}: starting`, `${k.imagem}: ready, listening on port ${img.porta ?? '-'}`); const e = S.bancoDaCaixa(s, k); if (e) k.logs.push(`Error while trying to create admin user: Failed to connect to the database: ${e}`); }
  k.logs = k.logs.slice(-60);
}
function criarCaixa(c, x) {
  const { s } = c, D = s.docker, img = S.imagem(x.imagem, s), id = S.codigo(x.nome + D.caixas.length + s.historico.length + Object.keys(s.visto).length), placa = gpus(c.m)[0];
  if (D.caixas.some(k => k.nome === x.nome)) return daemon(`Conflict. The container name "/${x.nome}" is already in use.`, `Já existe um contêiner com esse nome. Apague com: docker rm -f ${x.nome}`);
  if (x.rede && !['bridge', 'host', 'none', ...(D.redes ?? [])].includes(x.rede)) return daemon(`network ${x.rede} not found.`, `Crie a rede antes: docker network create ${x.rede}`);
  if (x.gpus) {
    if (!D.nvidia || !placa || placa.amd) return daemon('could not select device driver "" with capabilities: [[gpu]]', !placa || placa.amd ? 'O --gpus é só para placas NVIDIA.' : `O Docker ainda não conhece a placa. Instale o nvidia-container-toolkit, rode sudo nvidia-ctk runtime configure --runtime=docker e reinicie com sudo systemctl restart docker.`);
    if (!s.driverAtivo) return daemon('failed to create task for container: nvidia-container-cli: initialization error: nvml error: driver not loaded', 'Falta o driver da placa no servidor. O contêiner usa o driver de fora.');
  }
  if (x.aparelhos?.some(d => /kfd|dri/.test(d)) && !placa?.amd) return daemon(`error gathering device information while adding custom device "${x.aparelhos[0]}": no such file or directory`);
  const portas = x.rede === 'host' ? (img.porta ? [[img.porta, img.porta]] : []) : x.portas, ocupada = portas.find(([h]) => S.portas(s).some(p => p.porta === h));
  // a imagem própria é copiada para dentro: reconstruir a imagem não muda o contêiner que já existe
  const k = { id, nome: x.nome, imagem: img.nome, portas, volumes: x.volumes, env: { ...img.env, ...x.env }, restart: x.restart, projeto: x.projeto, servico: x.servico, rede: x.rede, config: x.config, gpu: !!x.gpus || (!!x.aparelhos?.length && /rocm/.test(x.imagem)), comando: x.comando ?? (img.propria ? img.cmd : null), on: true, criado: true, logs: [],
    ...(img.propria ? { base: img.base, versao: img.versao, arquivos: { ...img.arquivos }, apagados: img.apagados, pacotes: img.pacotes, cwd: img.cwd } : {}), ...(x.cwd ? { cwd: x.cwd } : {}) };
  for (const [h, d] of x.volumes) { const p = S.origem(h); if (S.existe(s, p)) { if (!S.pasta(s, p) || S.filhos(s, p).length) continue; } else S.criarPasta(s, p); if (h[0] !== '/' || img.grava) for (const [q, t] of Object.entries(S.arvore(k))) if (q.startsWith(d + '/')) { S.criarPasta(s, S.pai(p + q.slice(d.length))); s.arquivos[p + q.slice(d.length)] = t; } }
  D.caixas.push(k);
  if (ocupada) { k.on = false; return daemon(`failed to set up container networking: Bind for 0.0.0.0:${ocupada[0]} failed: port is already allocated`, `Outro programa já usa a porta ${ocupada[0]}. Descubra qual com sudo ss -tulpn e escolha outra, como -p 8080:${ocupada[1]}. Antes de tentar de novo: docker rm ${x.nome}`); }
  return { id, k };
}
const par = v => { const p = v.replace(/\/\w+$/, '').split(':').slice(-2); return [+p[0], +(p[1] ?? p[0])]; };
const volume = (c, t) => { const [h, d = h, modo] = t.split(':'); return [/^[./~]/.test(h) ? S.caminho(c.s, h.replace(/^~/, S.casa(c.s))) : h, d.replace(/(.)\/$/, '$1'), ...(/ro/.test(modo ?? '') ? ['ro'] : [])]; };
const texto = mb => mb >= 1000 ? (mb / 1000).toFixed(2) + 'GB' : Math.max(mb, 0.01) + 'MB';
const volumesDe = s => S.pasta(s, S.VOLUMES) ? S.filhos(s, S.VOLUMES) : [];

// ---- build
/** Dockerfile → [{ n, op, resto }], juntando as linhas que terminam em barra. */
function lerDockerfile(t) {
  const r = []; let antes = '';
  for (const [i, l] of t.split('\n').entries()) { if (!antes && /^\s*(#.*)?$/.test(l)) continue; if (/\\\s*$/.test(l)) { antes += l.replace(/\\\s*$/, ' '); continue; } const [, op, resto = ''] = (antes + l).trim().match(/^(\S+)\s*(.*)$/s); r.push({ n: i + 1, op: op.toUpperCase(), bruto: op, resto }); antes = ''; }
  return r;
}
const comando = t => { if (t[0] === '[') try { return JSON.parse(t); } catch { /* aspas simples: o Docker trata como texto */ } return ['sh', '-c', t]; };
function construir(a, c) {
  const { s } = c; let nome, arq, dir; for (let i = 0; i < a.length; i++) if (a[i] === '-t' || a[i] === '--tag') nome = a[++i]; else if (a[i] === '-f' || a[i] === '--file') arq = a[++i]; else if (a[i][0] !== '-') dir = a[i];
  if (!dir) return erro('ERROR: docker: \'docker buildx build\' requires 1 argument', 'Falta dizer a pasta. O ponto quer dizer "esta aqui": docker build -t meusite .');
  const raiz = S.caminho(s, dir), arqP = arq ? S.caminho(s, arq) : `${raiz}/Dockerfile`, src = s.arquivos[arqP], falha = (t, dica) => ({ ...erro(`ERROR: failed to build: failed to solve: ${t}`, dica), saida });
  const saida = []; if (src == null) return falha('failed to read dockerfile: open Dockerfile: no such file or directory', `O build procura um arquivo chamado Dockerfile em ${raiz}.`);
  const passos = lerDockerfile(src), camadas = passos.filter(p => ['FROM', 'COPY', 'ADD', 'RUN', 'WORKDIR'].includes(p.op)).length; if (passos.find(p => p.op !== 'ARG')?.op !== 'FROM') return falha('dockerfile parse error: no build stage in current context', 'A primeira instrução precisa ser FROM, com a imagem de partida: FROM nginx');
  let k, img, cmd = null, porta, n = 0; const diz = (t, ms = 250) => saida.push({ t, ms });
  diz(`[+] Building (${camadas + 2}/${camadas + 2})`, 200); diz(' => [internal] load build definition from Dockerfile');
  for (const p of passos) {
    if (['FROM', 'COPY', 'ADD', 'RUN', 'WORKDIR'].includes(p.op)) diz(` => [${++n}/${camadas}] ${p.op} ${p.resto}`, p.op === 'RUN' ? 900 : 300);
    if (p.op === 'FROM') { const de = p.resto.split(/\s+/)[0], r = puxar(c, de); if (r.erro) return falha(`${de}: failed to resolve source metadata for docker.io/library/${de}: not found`, r.dica); saida.push(...r.saida); img = S.imagem(de, s); cmd = img.propria ? img.cmd : null; k = { id: S.codigo('build' + s.historico.length), nome: 'build', imagem: img.nome, base: img.base ?? img.nome, volumes: [], env: { ...img.env }, logs: [], gpu: false, cwd: img.cwd ?? '/', pacotes: img.pacotes, arquivos: img.propria ? { ...img.arquivos } : {}, apagados: img.apagados }; }
    else if (p.op === 'WORKDIR') { const t = S.porDentro(s, k); t.cwd = S.caminho(t, p.resto); S.criarPasta(t, t.cwd); S.devolver(s, k, t); k.cwd = t.cwd; }
    else if (p.op === 'ENV') { const [, x, y] = p.resto.match(/^(\w+)[=\s]\s*"?(.*?)"?$/) ?? []; if (!x) return falha(`dockerfile parse error on line ${p.n}: ENV must have two arguments`); k.env[x] = y; }
    else if (p.op === 'COPY' || p.op === 'ADD') {
      const l = p.resto.split(/\s+/).filter(x => !x.startsWith('--')), para = l.pop(), t = S.porDentro(s, k), alvo = S.caminho(t, para); if (!l.length) return falha(`dockerfile parse error on line ${p.n}: ${p.op} requires at least two arguments, but only one was provided. Destination could not be determined.`);
      for (const de of l) {
        const o = S.caminho({ ...s, cwd: raiz }, de.replace(/^\/+/, '')); if (!S.existe(s, o) || !(o + '/').startsWith(raiz === '/' ? '/' : raiz + '/')) return falha(`failed to compute cache key: failed to calculate checksum of ref: "/${de.replace(/^\.?\//, '')}": not found`, `O ${p.op} só enxerga o que está dentro de ${raiz}. Confira o nome com ls.`);
        const pares = S.pasta(s, o) ? S.dentro(s, o).map(q => [q, alvo + q.slice(o.length)]) : [[o, para.endsWith('/') || para === '.' || l.length > 1 || S.pasta(t, alvo) ? `${alvo === '/' ? '' : alvo}/${o.split('/').at(-1)}` : alvo]];
        if (S.pasta(s, o)) S.criarPasta(t, alvo); for (const [q, d] of pares) { S.criarPasta(t, S.pai(d)); t.arquivos[d] = s.arquivos[q]; if (s.perm[q]) t.perm[d] = s.perm[q]; }
      }
      S.devolver(s, k, t);
    } else if (p.op === 'RUN') { const fora = [], r = rodarDentro(c, k, ['sh', '-c', p.resto], { tty: false, stdin: '', saida: x => fora.push(x.t ?? ''), erros: x => fora.push(x.t ?? ''), dica: () => {} }); if (r.cod) { saida.push({ t: fora.join('\n') }); return falha(`process "/bin/sh -c ${p.resto}" did not complete successfully: exit code: ${r.cod}`, 'O RUN roda durante a construção, dentro da imagem. O erro está logo acima.'); } }
    else if (p.op === 'CMD' || p.op === 'ENTRYPOINT') cmd = comando(p.resto);
    else if (p.op === 'EXPOSE') porta = parseInt(p.resto, 10);
    else if (!['ARG', 'LABEL', 'USER', 'VOLUME', 'HEALTHCHECK', 'STOPSIGNAL', 'SHELL'].includes(p.op)) return falha(`dockerfile parse error on line ${p.n}: unknown instruction: ${p.bruto}`, 'As instruções mais usadas são FROM, WORKDIR, COPY, RUN, ENV, EXPOSE e CMD.');
  }
  const D = s.docker, chave = (nome ?? `sem-nome-${Object.keys(D.proprias ?? {}).length + 1}`).replace(/:latest$/, ''), versao = S.codigo(JSON.stringify([k.arquivos, k.env, cmd, k.base]));
  (D.proprias ??= {})[chave] = { propria: true, base: k.base, versao, arquivos: k.arquivos, apagados: k.apagados, env: k.env, cwd: k.cwd, pacotes: k.pacotes, cmd, mb: +(S.IMAGENS[k.base].mb + Object.values(k.arquivos).reduce((t, x) => t + (x?.length ?? 0), 0) / 1e6).toFixed(1), ...(porta && cmd ? { porta } : {}) };
  if (!D.imagens.includes(chave)) D.imagens.push(chave); s.visto.build = true; c.arrumar();
  diz(' => exporting to image', 300); diz(` => => naming to docker.io/library/${nome?.includes(':') ? nome : chave + ':latest'}`);
  return { saida, dica: nome ? D.caixas.some(q => q.imagem === chave && q.versao !== versao) ? `A imagem mudou, mas o contêiner que já existe continua com a versão antiga. Apague e crie de novo a partir de ${nome}.` : undefined : 'Sem o -t, a imagem fica sem nome. O normal é docker build -t meusite .' };
}

// ---- compose
/** YAML do tamanho que um compose.yaml precisa: mapas, listas de textos e comentários. */
/** mapas: aceita listas de objetos, como nos arquivos do Kubernetes. */
export function yaml(t, mapas) {
  const l = t.split('\n').map((x, i) => ({ n: i + 1, r: x.match(/^\s*/)[0].length, tab: /^\s*\t/.test(x), t: x.replace(/(^|\s)#.*$/, '').trim() })).filter(x => x.t); let i = 0;
  const falha = (x, m) => { throw new Error(`yaml: line ${x.n}: ${m}`); }, escalar = v => v.trim().replace(/^(['"])(.*)\1$/s, '$2');
  const bloco = recuo => {
    if (l[i].t[0] === '-') { const r = []; while (i < l.length && l[i].r === recuo && l[i].t[0] === '-') { const x = l[i].t.slice(1).trimStart(), d = l[i].t.length - x.length; if (mapas && /^[\w./-]+:(\s|$)/.test(x)) { l[i] = { ...l[i], r: recuo + d, t: x }; r.push(bloco(recuo + d)); } else { i++; r.push(escalar(x)); } } if (i < l.length && l[i].r > recuo) falha(l[i], 'did not find expected key'); return r; }
    const r = {};
    while (i < l.length && l[i].r === recuo) {
      if (l[i].tab) falha(l[i], 'found character that cannot start any token');
      const m = l[i].t.match(/^("[^"]*"|[^:]+):(?:\s+(.*))?$/); if (!m) falha(l[i], 'could not find expected \':\''); i++;
      r[escalar(m[1])] = m[2] ? escalar(m[2]) : i < l.length && (l[i].r > recuo || (l[i].r === recuo && l[i].t[0] === '-')) ? bloco(l[i].r) : null;
    }
    if (i < l.length && l[i].r > recuo) falha(l[i], 'mapping values are not allowed in this context');
    return r;
  };
  if (!l.length) return {};
  const r = bloco(l[0].r); if (i < l.length) falha(l[i], 'did not find expected key'); return r;
}
export function compor(a, c) {
  const { s } = c, D = s.docker; let arq = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml'].map(n => S.caminho(s, n)).find(p => S.existe(s, p));
  if (a[0] === '-f') { arq = S.caminho(s, a[1] ?? ''); a = a.slice(2); }
  if (!arq || s.arquivos[arq] == null) return erro('no configuration file provided: not found', 'O docker compose procura um arquivo compose.yaml na pasta em que você está.', 14);
  let y; try { y = yaml(s.arquivos[arq]); } catch (e) { return erro(e.message, 'No YAML, o que está dentro de um item fica com dois espaços a mais. Tab não vale.', 15); }
  const projeto = S.pai(arq).split('/').at(-1) || 'raiz', serv = Object.entries(y.services ?? {}), minhas = () => D.caixas.filter(k => k.projeto === projeto), lista = v => v == null ? [] : Array.isArray(v) ? v : typeof v === 'string' ? [v] : Object.entries(v).map(([k, w]) => `${k}=${w}`);
  if (!serv.length || serv.some(([, x]) => typeof x !== 'object' || !x)) return erro('no service selected', 'O arquivo precisa de um bloco services: com pelo menos um serviço dentro.', 1);
  for (const [n, x] of serv) for (const v of lista(x.volumes)) { const h = v.split(':')[0]; if (!/^[./~]/.test(h) && !Object.hasOwn(y.volumes ?? {}, h)) return erro(`service "${n}" refers to undefined volume ${h}: invalid compose project`, `Volume com nome precisa ser declarado no fim do arquivo, sem recuo:\nvolumes:\n  ${h}:`, 15); }
  const sub = a[0], feito = (k, t) => ({ t: ` ✔ Container ${k.nome}  ${cor(c, '32', t)}`, ms: 200 }), nomes = a.slice(1).filter((x, j, r) => x[0] !== '-' && !/^(-n|--tail|--timeout|--since|--until|--scale)$/.test(r[j - 1]) && !(r[j - 1] === '-t' && sub !== 'logs')), alvo = minhas().filter(k => !nomes.length || nomes.includes(k.servico));
  const assinar = (n, x) => S.codigo(JSON.stringify(x) + (S.imagem(x.image ?? `${projeto}-${n}`, s)?.versao ?? '')), estranho = nomes.find(n => !serv.some(([v]) => v === n));
  if (estranho && ['ps', 'logs', 'stop', 'start', 'restart', 'up'].includes(sub)) return erro(`no such service: ${estranho}`, `Os serviços deste arquivo são: ${serv.map(([n]) => n).join(', ')}.`);
  if (sub === 'config') return semFim(s.arquivos[arq]);
  if (sub === 'ps') return docker(['ps', '-a'], c, alvo);
  if (sub === 'logs') return alvo.flatMap(k => k.logs.flatMap(x => x.split('\n').map(l => `${k.nome}  | ${l}`))).join('\n');
  if (sub === 'exec') { const i = a.findIndex((x, j) => j && x[0] !== '-'), k = minhas().find(x => x.servico === a[i]); return k ? docker(['exec', '-it', k.nome, ...a.slice(i + 1)], c) : erro(`service "${a[i] ?? ''}" is not running`); }
  if (sub === 'down') { const v = minhas(); D.caixas = D.caixas.filter(k => k.projeto !== projeto); if (a.includes('-v')) for (const n of Object.keys(y.volumes ?? {})) apagarVolume(s, `${projeto}_${n}`); return v.map(k => feito(k, 'Removed')); }
  if (sub === 'stop') return alvo.map(k => { k.on = false; k.parada = true; return feito(k, 'Stopped'); });
  if (sub === 'pull') return serv.flatMap(([, x]) => x.image ? puxar(c, x.image).saida : []);
  if (sub === 'restart' || sub === 'start') {
    const mudou = alvo.some(k => { const x = y.services[k.servico]; return k.config && x && k.config !== assinar(k.servico, x); });
    return { saida: alvo.map(k => { acender(c, k); return feito(k, 'Started'); }), dica: mudou ? `O ${arq.split('/').at(-1)} mudou, mas o ${sub} religa os contêineres como eles já eram, sem reler o arquivo. Para aplicar a mudança: docker compose up -d` : undefined };
  }
  if (sub !== 'up' && sub !== 'build') return tabela('Usage:  docker compose [-f arquivo] COMMAND\n\n  up -d     Create and start containers\n  down      Stop and remove containers\n  ps        List containers\n  logs      View output\n  exec      Run a command in a service\n  build     Build the images\n  config    Check the file');
  const saida = [], novas = [];
  for (const [n, x] of serv) {
    let imagem = x.image;
    if (x.build) { imagem ??= `${projeto}-${n}`; if (sub === 'build' || a.includes('--build') || !S.imagem(imagem, s)?.propria) { const r = construir(['-t', imagem, S.caminho({ ...s, cwd: S.pai(arq) }, x.build.context ?? x.build)], c); saida.push(...r.saida); if (r.erro) return { ...r, saida }; } }
    if (sub === 'build') continue;
    if (!imagem) return { ...erro(`service "${n}" has neither an image nor a build context specified: invalid compose project`, 'Cada serviço precisa de uma linha image: ou build:.', 15), saida };
    const p = puxar(c, imagem); if (p.erro) return { ...p, saida }; saida.push(...p.saida);
    const nome = x.container_name ?? `${projeto}-${n}-1`, config = assinar(n, x), velha = D.caixas.find(k => k.nome === nome);
    if (velha?.on && velha.config === config) { saida.push(feito(velha, 'Running')); continue; }
    if (velha) D.caixas = D.caixas.filter(k => k !== velha);
    const r = criarCaixa(c, { nome, imagem, projeto, servico: n, config, portas: lista(x.ports).map(par), volumes: lista(x.volumes).map(v => { const w = volume({ s: { ...s, cwd: S.pai(arq) } }, v); return w[0][0] === '/' ? w : [`${projeto}_${w[0]}`, ...w.slice(1)]; }), env: Object.fromEntries(lista(x.environment).map(v => v.split(/=(.*)/s).slice(0, 2))), restart: x.restart ?? 'no', rede: x.network_mode === 'host' ? 'host' : undefined, gpus: x.gpus, comando: x.command ? ['sh', '-c', [].concat(x.command).join(' ')] : null });
    if (r.erro) return { ...r, saida };
    novas.push(r.k);
  }
  for (const k of novas) { acender(c, k); saida.push({ ...feito(k, 'Started'), ms: 400 }); }
  s.visto.compose = true; const caiu = novas.find(k => !k.on);
  return { saida, dica: caiu ? `O ${caiu.servico} ligou e caiu logo em seguida. O motivo está em: docker compose logs ${caiu.servico}` : sub === 'build' || a.includes('-d') ? undefined : 'Sem o -d, o terminal ficaria preso mostrando os logs. O normal em servidor é docker compose up -d.' };
}
function apagarVolume(s, n) { const p = S.origem(n); for (const q of [p, ...S.dentro(s, p)]) delete s.arquivos[q]; }

// ---- o comando docker
const FORA = ['push', 'login', 'logout', 'search', 'swarm', 'service', 'stack', 'buildx', 'commit', 'save', 'load', 'tag', 'info', 'history', 'top', 'port', 'rename', 'update', 'context'];
const CASCAS = /^(\/bin\/)?(ba)?sh$/;
export function docker(a, c, so) {
  const [sub, ...r] = a, { s } = c;
  if (sub === '--version' || sub === 'version') return 'Docker version 28.5.2';
  if (sub === 'compose') return !S.tem(s, 'compose') ? erro("docker: 'compose' is not a docker command.", `O compose vem em um pacote à parte: ${instalaCom(s, 'compose')}`) : semDocker(c) ?? compor(r, c);
  if (FORA.includes(sub)) return erro(`docker ${sub}: fora do simulador`, `O docker ${sub} existe de verdade, mas ainda não está aqui.`);
  if (!['run', 'ps', 'images', 'pull', 'build', 'stop', 'start', 'restart', 'rm', 'rmi', 'logs', 'exec', 'cp', 'inspect', 'system', 'volume', 'network', 'stats', 'container', 'image'].includes(sub)) return tabela('Usage:  docker [OPTIONS] COMMAND\n\n  run       Create and run a new container\n  ps        List containers\n  exec      Run a command in a running container\n  logs      Fetch the logs of a container\n  build     Build an image from a Dockerfile\n  cp        Copy files between a container and this machine\n  stop, start, restart, rm, inspect, stats\n  images, pull, rmi\n  volume, network\n  compose   Define and run multi-container applications');
  const e = semDocker(c); if (e) return e;
  const D = s.docker, caixa = n => D.caixas.find(k => k.nome === n || (n?.length > 2 && k.id.startsWith(n))), nao = n => erro(`Error response from daemon: No such container: ${n}`, 'Veja os nomes com docker ps -a.');
  if (sub === 'ps' || (sub === 'container' && r[0] === 'ls')) {
    const l = (so ?? D.caixas).filter(k => k.on || so || /a/.test(r.filter(x => /^-/.test(x)).join('')));
    if (r.includes('-q') || r.includes('-aq')) return l.map(k => k.id).join('\n');
    const t = l.map(k => [k.id, k.versao && D.proprias?.[k.imagem]?.versao !== k.versao ? k.versao : k.imagem, k.on ? 'Up 2 minutes' : `Exited (${k.cod ?? (k.criado ? 0 : 1)})`, k.portas.map(([h, d]) => `0.0.0.0:${h}->${d}/tcp`).join(', '), k.nome]), cab = ['CONTAINER ID', 'IMAGE', 'STATUS', 'PORTS', 'NAMES'], lg = cab.map((x, i) => Math.max(x.length, ...t.map(y => y[i].length)) + 3);
    s.visto.dockerps = true;
    return tabela([cab, ...t].map(x => x.map((y, i) => i < 4 ? y.padEnd(lg[i]) : y).join('')).join('\n'));
  }
  if (sub === 'images' || sub === 'image') return tabela(['REPOSITORY'.padEnd(32) + 'TAG      IMAGE ID       SIZE', ...D.imagens.map(n => { const [b, tag = 'latest'] = n.split(':'), i = S.imagem(n, s); return b.padEnd(32) + tag.padEnd(9) + (i.versao ?? S.codigo(n)).padEnd(15) + texto(i.mb); })].join('\n'));
  if (sub === 'pull') return r[0] ? puxar(c, r[0]) : erro('"docker pull" requires exactly 1 argument.');
  if (sub === 'build') return construir(r, c);
  if (sub === 'system') { if (r[0] === 'prune') { const n = D.imagens.length; D.caixas = D.caixas.filter(k => k.on); if (r.includes('-a')) { D.imagens = D.imagens.filter(i => D.caixas.some(k => k.imagem === i)); for (const i of Object.keys(D.proprias ?? {})) if (!D.imagens.includes(i)) delete D.proprias[i]; } c.arrumar(); return `Deleted Images: ${n - D.imagens.length}`; } return tabela(`TYPE            TOTAL   SIZE\nImages          ${String(D.imagens.length).padEnd(7)} ${(D.imagens.reduce((t, n) => t + S.imagem(n, s).mb, 0) / 1000).toFixed(2)}GB\nContainers      ${D.caixas.length}\nLocal Volumes   ${volumesDe(s).length}`); }
  if (sub === 'volume') {
    const [q, n] = r, usa = D.caixas.find(k => k.volumes.some(v => v[0] === n)); if (q === 'create') { S.criarPasta(s, S.origem(n ?? S.codigo('v' + s.historico.length))); return n ?? ''; }
    if (q === 'inspect' || q === 'rm') { if (!volumesDe(s).includes(n)) return erro(`Error response from daemon: get ${n ?? ''}: no such volume`, 'Veja os nomes com docker volume ls.'); if (q === 'inspect') return JSON.stringify([{ Driver: 'local', Name: n, Mountpoint: S.origem(n) }], null, 2); if (usa) return erro(`Error response from daemon: remove ${n}: volume is in use - [${usa.id}]`, `O contêiner ${usa.nome} usa esse volume.`); apagarVolume(s, n); return n; }
    if (q === 'prune') { const v = volumesDe(s).filter(x => !D.caixas.some(k => k.volumes.some(w => w[0] === x))); v.forEach(x => apagarVolume(s, x)); return `Deleted Volumes:\n${v.join('\n')}`; } s.visto.volumes = true;
    return tabela(['DRIVER    VOLUME NAME', ...volumesDe(s).map(h => 'local     ' + h)].join('\n'));
  }
  if (sub === 'network') { const [q, n] = r; D.redes ??= []; if (q === 'create') { if (!n) return erro('"docker network create" requires exactly 1 argument.'); if (D.redes.includes(n)) return erro(`Error response from daemon: network with name ${n} already exists`); D.redes.push(n); return S.codigo(n) + S.codigo(n + 2); } if (q === 'rm') { D.redes = D.redes.filter(x => x !== n); return n ?? ''; } return tabela(['NETWORK ID     NAME            DRIVER', ...['bridge', 'host', 'none', ...D.redes, ...new Set(D.caixas.filter(k => k.projeto).map(k => k.projeto + '_default'))].map(x => `${S.codigo(x)}   ${x.padEnd(16)}${['host', 'none'].includes(x) ? x.replace('none', 'null') : 'bridge'}`)].join('\n')); }
  if (sub === 'stats') return tabela(['NAME'.padEnd(20) + 'CPU %   MEM USAGE', ...D.caixas.filter(k => k.on).map(k => k.nome.padEnd(20) + '0.30%   256MiB')].join('\n'));
  if (sub === 'rmi') { const i = S.imagem(r[0] ?? '', s); if (!i || !D.imagens.includes(i.nome)) return erro(`Error response from daemon: No such image: ${r[0]}`); if (D.caixas.some(k => k.imagem === i.nome)) return erro(`Error response from daemon: conflict: unable to remove repository reference "${r[0]}" (must force)`, 'Um contêiner ainda usa essa imagem. Apague o contêiner antes, com docker rm -f.'); D.imagens = D.imagens.filter(x => x !== i.nome); if (i.propria) delete D.proprias[i.nome]; c.arrumar(); return `Deleted: ${r[0]}`; }
  if (sub === 'cp') {
    const [de, para] = r.map(x => x.match(/^([\w.-]{2,}):(.+)$/) ?? [null, null, x]); if (!para || !!de[1] === !!para[1]) return erro('"docker cp" requires exactly 2 arguments.', 'Um dos lados é nome:caminho. Exemplo: docker cp web:/etc/nginx/conf.d/default.conf .');
    const k = caixa(de[1] ?? para[1]); if (!k) return nao(de[1] ?? para[1]); const t = S.porDentro(s, k), [x, y] = de[1] ? [t, s] : [s, t], p = S.caminho(x, de[2]); let q = S.caminho(y, para[2]);
    if (!S.existe(x, p)) return erro(de[1] ? `Error response from daemon: Could not find the file ${de[2]} in container ${k.nome}` : `lstat ${p}: no such file or directory`); if (S.pasta(y, q)) q = `${q === '/' ? '' : q}/${p.split('/').at(-1)}`;
    for (const z of [p, ...S.dentro(x, p)]) { S.criarPasta(y, S.pai(q + z.slice(p.length))); y.arquivos[q + z.slice(p.length)] = x.arquivos[z]; } S.devolver(s, k, t); return `Successfully copied to ${para[0] ?? S.pai(q)}`;
  }
  if (sub === 'exec') {
    let i = 0, vivo = false; const x = { env: {} }; for (; i < r.length && r[i][0] === '-'; i++) { if (r[i] === '-u') i++; else if (r[i] === '-w') x.cwd = r[++i]; else if (r[i] === '-e') { const [p, q] = (r[++i] ?? '').split(/=(.*)/s); x.env[p] = q; } else vivo ||= /i/.test(r[i]); }
    const k = caixa(r[i]), cmd = r.slice(i + 1); if (!r[i]) return erro('"docker exec" requires at least 2 arguments.', 'Exemplo: docker exec -it web bash'); if (!k) return nao(r[i]);
    if (!k.on) return erro(`Error response from daemon: container ${k.id} is not running`, `Ele está parado. Veja o motivo com docker logs ${k.nome}.`); if (!cmd.length) return erro('"docker exec" requires at least 2 arguments.', `Falta o comando: docker exec -it ${k.nome} bash`);
    s.visto.exec = true; return entrar(c, k, cmd, vivo, x, {});
  }
  if (sub === 'run') {
    const x = { portas: [], volumes: [], env: {}, restart: 'no', aparelhos: [] }; let i = 0, solto = false, some = false, vivo = false; const val = () => r[i].includes('=') && r[i].startsWith('--') ? r[i].split(/=(.*)/s)[1] : r[++i] ?? '';
    for (; i < r.length && r[i][0] === '-'; i++) { const o = r[i].split('=')[0];
      if (o === '-p' || o === '--publish') { const v = val(); if (!/^([\d.]+:)?\d+:\d+(\/\w+)?$/.test(v)) return erro(`docker: invalid containerPort: ${v}`, 'O formato é -p porta_do_servidor:porta_do_contêiner, como -p 8080:80.', 125); x.portas.push(par(v)); }
      else if (o === '-v' || o === '--volume') { const v = volume(c, val()); if (v[1]?.[0] !== '/') return daemon(`invalid volume specification: '${v.join(':')}': invalid mount config for type "bind": invalid mount path: mount path must be absolute`, 'O formato é -v origem:destino, e o destino é um caminho inteiro dentro do contêiner.'); x.volumes.push(v); }
      else if (o === '-e' || o === '--env') { const [k, v = ''] = val().split(/=(.*)/s); x.env[k] = v; }
      else if (o === '--name') x.nome = val(); else if (o === '--restart') x.restart = val(); else if (o === '--network' || o === '--net') x.rede = val(); else if (o === '--gpus') x.gpus = val(); else if (o === '--device') x.aparelhos.push(val()); else if (o === '-w' || o === '--workdir') x.cwd = val();
      else if (['--add-host', '-u', '--memory', '-m', '--cpus', '-h', '--runtime'].includes(o)) val();
      else if (/^-[dit]+$/.test(o) || o === '--detach') { solto ||= /d/.test(o); vivo ||= /i/.test(o); } else if (o === '--rm') some = true; else return erro(`unknown flag: ${o}`, undefined, 125); }
    x.imagem = r[i]; const cmd = r.slice(i + 1); if (!x.imagem) return erro('"docker run" requires at least 1 argument.', 'Falta o nome da imagem: docker run -d -p 8080:80 nginx', 125);
    const p = puxar(c, x.imagem); if (p.erro) return p;
    const antes = p.saida.length ? [{ t: `Unable to find image '${x.imagem}' locally` }, ...p.saida] : [], img = S.imagem(x.imagem, s);
    if (img.some) { s.visto.hello = true; return [...antes, { t: '\nHello from Docker!\nThis message shows that your installation appears to be working correctly.' }]; }
    x.nome ??= ['amavel', 'calmo', 'veloz', 'atento'][D.caixas.length % 4] + '_' + img.nome.split('/').at(-1).split(':')[0] + (D.caixas.length > 3 ? D.caixas.length : ''); x.comando = cmd.length ? cmd : null;
    const n = criarCaixa(c, x), tirar = () => { D.caixas = D.caixas.filter(k => k !== n.k); }; if (n.erro) return { ...n, saida: antes };
    if (!solto && (cmd.length || img.cmd)) { // roda na sua frente e termina junto com o comando
      for (const y of antes) c.erros(y); const f = entrar(c, n.k, cmd.length ? cmd : img.cmd, vivo, {}, { fim: true, some }); n.k.logs = []; if (!s.dentro) { const serve = f.t?.processos.find(q => q.porta); if (serve) n.k.serve = { porta: serve.porta, raiz: serve.raiz }; else { n.k.on = false; n.k.cod = f.cod ?? 0; if (some) tirar(); } } return { cod: f.cod, saida: [] };
    }
    acender(c, n.k); if (some && !n.k.on) tirar();
    return { saida: [...antes, { t: n.id + S.codigo(n.id) }], dica: !n.k.on ? some ? undefined : `O contêiner ligou e terminou logo em seguida. O motivo está em: docker logs ${x.nome}` : solto ? undefined : 'Sem o -d, o contêiner prenderia o terminal. Aqui ele foi para o fundo, como com docker run -d.' };
  }
  const alvos = r.filter(x => x[0] !== '-' && !/^\d+$/.test(x)), forca = r.some(x => /^-\w*f/.test(x)); if (!alvos.length) return erro(`"docker ${sub}" requires at least 1 argument.`);
  const k = caixa(alvos[0]); if (!k) return nao(alvos[0]);
  if (sub === 'logs') { s.visto.logs = true; return k.logs.join('\n'); }
  if (sub === 'inspect') return JSON.stringify([{ Id: k.id, Name: '/' + k.nome, State: { Running: k.on, ExitCode: k.cod ?? 0 }, Image: k.imagem, RestartPolicy: k.restart, Mounts: k.volumes.map(([h, d]) => ({ Type: h[0] === '/' ? 'bind' : 'volume', Source: S.origem(h), Destination: d })), Ports: k.portas.map(([h, d]) => `${h}->${d}`), Env: Object.entries(k.env).map(x => x.join('=')) }], null, 2);
  for (const n of alvos) {
    const x = caixa(n); if (!x) return nao(n);
    if (sub === 'rm') { if (x.on && !forca) return erro(`Error response from daemon: cannot remove container "/${x.nome}": container is running: stop the container before removing or force remove`, `Pare antes com docker stop ${x.nome}, ou use docker rm -f.`); D.caixas = D.caixas.filter(y => y !== x); S.semVolumeOllama(s, x); }
    else if (sub === 'stop') { x.on = false; x.parada = true; x.cod = 0; if (x.imagem === 'ollama/ollama') s.carregado = null; }
    else { const o = !x.on && x.portas.find(([h]) => S.portas(s).some(p => p.porta === h)); if (o) return erro(`Error response from daemon: Bind for 0.0.0.0:${o[0]} failed: port is already allocated`); acender(c, x); if (!x.on) return { saida: x.nome, dica: `Ele caiu de novo. Veja docker logs ${x.nome}.` }; }
  }
  return alvos.join('\n');
}
/** docker exec e docker run com comando. bash e python sem mais nada, com -it, deixam você dentro do contêiner. */
function entrar(c, k, cmd, vivo, extra, fica) {
  const { s } = c;
  if (CASCAS.test(cmd[0]) && cmd.length === 1) { if (!vivo && !c.stdin) return { saida: '', dica: 'Sem o -it, o bash abre e fecha na hora, porque ninguém está digitando.' }; if (vivo) { s.dentro = { nome: k.nome, cwd: extra.cwd ?? S.porDentro(s, k).cwd, vars: { ...k.env, ...extra.env }, funcoes: {}, py: null, ...fica }; c.dica('Agora você está dentro do contêiner. Ele só tem os arquivos dele e os volumes. Para sair: exit'); return { saida: '' }; } }
  const { cod, t, acao } = rodarDentro(c, k, cmd, extra);
  if (acao && acao.tipo !== 'limpar') c.dica('Dentro do contêiner não dá para abrir o editor aqui. Edite o arquivo no servidor, na pasta que está em um volume.');
  if (t.py?.repl) { if (!vivo) return { cod: 0, saida: '' }; s.dentro = { nome: k.nome, cwd: t.cwd, vars: t.vars, funcoes: {}, py: t.py, direto: true, ...fica }; }
  return { cod, saida: '', t };
}
