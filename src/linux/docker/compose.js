// docker compose: lê o YAML e cuida do conjunto de serviços.
import { diz } from '../../idioma.js';
import { cor, erro, semFim, tabela } from '../comandos/apoio.js';
import * as S from '../sistema.js';
import { construir } from './build.js';
import { acender, criarCaixa, par, puxar, volume } from './caixas.js';
import { docker } from './docker.js';

/** YAML do tamanho que um compose.yaml precisa: mapas, listas de textos e comentários. */
/** mapas: aceita listas de objetos, como nos arquivos do Kubernetes. */
export function yaml(t, mapas) {
  const l = t
    .split('\n')
    .map((x, i) => ({
      n: i + 1,
      r: x.match(/^\s*/)[0].length,
      tab: /^\s*\t/.test(x),
      t: x.replace(/(^|\s)#.*$/, '').trim(),
    }))
    .filter(x => x.t);
  let i = 0;
  const falha = (x, m) => {
    throw new Error(`yaml: line ${x.n}: ${m}`);
  };
  const escalar = v => v.trim().replace(/^(['"])(.*)\1$/s, '$2');
  const bloco = recuo => {
    if (l[i].t[0] === '-') {
      const r = [];
      while (i < l.length && l[i].r === recuo && l[i].t[0] === '-') {
        const x = l[i].t.slice(1).trimStart();
        const d = l[i].t.length - x.length;
        if (mapas && /^[\w./-]+:(\s|$)/.test(x)) {
          l[i] = { ...l[i], r: recuo + d, t: x };
          r.push(bloco(recuo + d));
        } else {
          i++;
          r.push(escalar(x));
        }
      }
      if (i < l.length && l[i].r > recuo) falha(l[i], 'did not find expected key');
      return r;
    }
    const r = {};
    while (i < l.length && l[i].r === recuo) {
      if (l[i].tab) falha(l[i], 'found character that cannot start any token');
      const m = l[i].t.match(/^("[^"]*"|[^:]+):(?:\s+(.*))?$/);
      if (!m) falha(l[i], "could not find expected ':'");
      i++;
      r[escalar(m[1])] = m[2]
        ? escalar(m[2])
        : i < l.length && (l[i].r > recuo || (l[i].r === recuo && l[i].t[0] === '-'))
          ? bloco(l[i].r)
          : null;
    }
    if (i < l.length && l[i].r > recuo) {
      falha(l[i], 'mapping values are not allowed in this context');
    }
    return r;
  };
  if (!l.length) return {};
  const r = bloco(l[0].r);
  if (i < l.length) falha(l[i], 'did not find expected key');
  return r;
}

export function compor(a, c) {
  const { s } = c;
  const D = s.docker;
  let arq = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml']
    .map(n => S.caminho(s, n))
    .find(p => S.existe(s, p));
  if (a[0] === '-f') {
    arq = S.caminho(s, a[1] ?? '');
    a = a.slice(2);
  }
  if (!arq || s.arquivos[arq] == null) {
    return erro(
      'no configuration file provided: not found',
      diz('O docker compose procura um arquivo compose.yaml na pasta em que você está.'),
      14,
    );
  }
  let y;
  try {
    y = yaml(s.arquivos[arq]);
  } catch (e) {
    return erro(
      e.message,
      diz('No YAML, o que está dentro de um item fica com dois espaços a mais. Tab não vale.'),
      15,
    );
  }
  const projeto = S.pai(arq).split('/').at(-1) || 'raiz';
  const serv = Object.entries(y.services ?? {});
  const minhas = () => D.caixas.filter(k => k.projeto === projeto);
  const lista = v =>
    v == null
      ? []
      : Array.isArray(v)
        ? v
        : typeof v === 'string'
          ? [v]
          : Object.entries(v).map(([k, w]) => `${k}=${w}`);
  if (!serv.length || serv.some(([, x]) => typeof x !== 'object' || !x)) {
    return erro(
      'no service selected',
      diz('O arquivo precisa de um bloco services: com pelo menos um serviço dentro.'),
      1,
    );
  }
  for (const [n, x] of serv) {
    for (const v of lista(x.volumes)) {
      const h = v.split(':')[0];
      if (!/^[./~]/.test(h) && !Object.hasOwn(y.volumes ?? {}, h)) {
        return erro(
          `service "${n}" refers to undefined volume ${h}: invalid compose project`,
          diz`Volume com nome precisa ser declarado no fim do arquivo, sem recuo:\nvolumes:\n  ${h}:`,
          15,
        );
      }
    }
  }
  const sub = a[0];
  const feito = (k, t) => ({ t: ` ✔ Container ${k.nome}  ${cor(c, '32', t)}`, ms: 200 });
  const nomes = a
    .slice(1)
    .filter(
      (x, j, r) =>
        x[0] !== '-' &&
        !/^(-n|--tail|--timeout|--since|--until|--scale)$/.test(r[j - 1]) &&
        !(r[j - 1] === '-t' && sub !== 'logs'),
    );
  const alvo = minhas().filter(k => !nomes.length || nomes.includes(k.servico));
  const assinar = (n, x) =>
    S.codigo(JSON.stringify(x) + (S.imagem(x.image ?? `${projeto}-${n}`, s)?.versao ?? ''));
  const estranho = nomes.find(n => !serv.some(([v]) => v === n));
  if (estranho && ['ps', 'logs', 'stop', 'start', 'restart', 'up'].includes(sub)) {
    return erro(
      `no such service: ${estranho}`,
      diz`Os serviços deste arquivo são: ${serv.map(([n]) => n).join(', ')}.`,
    );
  }
  if (sub === 'config') return semFim(s.arquivos[arq]);
  if (sub === 'ps') return docker(['ps', '-a'], c, alvo);
  if (sub === 'logs') {
    return alvo
      .flatMap(k => k.logs.flatMap(x => x.split('\n').map(l => `${k.nome}  | ${l}`)))
      .join('\n');
  }
  if (sub === 'exec') {
    const i = a.findIndex((x, j) => j && x[0] !== '-');
    const k = minhas().find(x => x.servico === a[i]);
    return k
      ? docker(['exec', '-it', k.nome, ...a.slice(i + 1)], c)
      : erro(`service "${a[i] ?? ''}" is not running`);
  }
  if (sub === 'down') {
    const v = minhas();
    D.caixas = D.caixas.filter(k => k.projeto !== projeto);
    if (a.includes('-v')) {
      for (const n of Object.keys(y.volumes ?? {})) apagarVolume(s, `${projeto}_${n}`);
    }
    return v.map(k => feito(k, 'Removed'));
  }
  if (sub === 'stop') {
    return alvo.map(k => {
      k.on = false;
      k.parada = true;
      return feito(k, 'Stopped');
    });
  }
  if (sub === 'pull') return serv.flatMap(([, x]) => (x.image ? puxar(c, x.image).saida : []));
  if (sub === 'restart' || sub === 'start') {
    const mudou = alvo.some(k => {
      const x = y.services[k.servico];
      return k.config && x && k.config !== assinar(k.servico, x);
    });
    return {
      saida: alvo.map(k => {
        acender(c, k);
        return feito(k, 'Started');
      }),
      dica: mudou
        ? diz`O ${arq.split('/').at(-1)} mudou, mas o ${sub} religa os contêineres como eles já eram, sem reler o arquivo. Para aplicar a mudança: docker compose up -d`
        : undefined,
    };
  }
  if (sub !== 'up' && sub !== 'build') {
    return tabela(
      diz(
        'Usage:  docker compose [-f arquivo] COMMAND\n\n  up -d     Create and start containers\n  down      Stop and remove containers\n  ps        List containers\n  logs      View output\n  exec      Run a command in a service\n  build     Build the images\n  config    Check the file',
      ),
    );
  }
  const saida = [];
  const novas = [];
  for (const [n, x] of serv) {
    let imagem = x.image;
    if (x.build) {
      imagem ??= `${projeto}-${n}`;
      if (sub === 'build' || a.includes('--build') || !S.imagem(imagem, s)?.propria) {
        const r = construir(
          ['-t', imagem, S.caminho({ ...s, cwd: S.pai(arq) }, x.build.context ?? x.build)],
          c,
        );
        saida.push(...r.saida);
        if (r.erro) return { ...r, saida };
      }
    }
    if (sub === 'build') continue;
    if (!imagem) {
      return {
        ...erro(
          `service "${n}" has neither an image nor a build context specified: invalid compose project`,
          diz('Cada serviço precisa de uma linha image: ou build:.'),
          15,
        ),
        saida,
      };
    }
    const p = puxar(c, imagem);
    if (p.erro) return { ...p, saida };
    saida.push(...p.saida);
    const nome = x.container_name ?? `${projeto}-${n}-1`;
    const config = assinar(n, x);
    const velha = D.caixas.find(k => k.nome === nome);
    if (velha?.on && velha.config === config) {
      saida.push(feito(velha, 'Running'));
      continue;
    }
    if (velha) D.caixas = D.caixas.filter(k => k !== velha);
    const r = criarCaixa(c, {
      nome,
      imagem,
      projeto,
      servico: n,
      config,
      portas: lista(x.ports).map(par),
      volumes: lista(x.volumes).map(v => {
        const w = volume({ s: { ...s, cwd: S.pai(arq) } }, v);
        return w[0][0] === '/' ? w : [`${projeto}_${w[0]}`, ...w.slice(1)];
      }),
      env: Object.fromEntries(lista(x.environment).map(v => v.split(/=(.*)/s).slice(0, 2))),
      restart: x.restart ?? 'no',
      rede: x.network_mode === 'host' ? 'host' : undefined,
      gpus: x.gpus,
      comando: x.command ? ['sh', '-c', [].concat(x.command).join(' ')] : null,
    });
    if (r.erro) return { ...r, saida };
    novas.push(r.k);
  }
  for (const k of novas) {
    acender(c, k);
    saida.push({ ...feito(k, 'Started'), ms: 400 });
  }
  s.visto.compose = true;
  const caiu = novas.find(k => !k.on);
  return {
    saida,
    dica: caiu
      ? diz`O ${caiu.servico} ligou e caiu logo em seguida. O motivo está em: docker compose logs ${caiu.servico}`
      : sub === 'build' || a.includes('-d')
        ? undefined
        : diz(
            'Sem o -d, o terminal ficaria preso mostrando os logs. O normal em servidor é docker compose up -d.',
          ),
  };
}

export function apagarVolume(s, n) {
  const p = S.origem(n);
  for (const q of [p, ...S.dentro(s, p)]) delete s.arquivos[q];
}
