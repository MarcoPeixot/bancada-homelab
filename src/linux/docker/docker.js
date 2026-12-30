// O comando docker.
import { diz } from '../../idioma.js';
import { erro, tabela } from '../comandos/apoio.js';
import { instalaCom } from '../nucleo.js';
import * as S from '../sistema.js';
import { construir } from './build.js';
import {
  acender,
  criarCaixa,
  daemon,
  par,
  puxar,
  rodarDentro,
  semDocker,
  texto,
  volume,
  volumesDe,
} from './caixas.js';
import { apagarVolume, compor } from './compose.js';

const FORA = [
  'push',
  'login',
  'logout',
  'search',
  'swarm',
  'service',
  'stack',
  'buildx',
  'commit',
  'save',
  'load',
  'tag',
  'info',
  'history',
  'top',
  'port',
  'rename',
  'update',
  'context',
];

const CASCAS = /^(\/bin\/)?(ba)?sh$/;

export function docker(a, c, so) {
  const [sub, ...r] = a;
  const { s } = c;
  if (sub === '--version' || sub === 'version') return 'Docker version 28.5.2';
  if (sub === 'compose') {
    return !S.tem(s, 'compose')
      ? erro(
          "docker: 'compose' is not a docker command.",
          diz`O compose vem em um pacote à parte: ${instalaCom(s, 'compose')}`,
        )
      : (semDocker(c) ?? compor(r, c));
  }
  if (FORA.includes(sub)) {
    return erro(
      diz`docker ${sub}: fora do simulador`,
      diz`O docker ${sub} existe de verdade, mas ainda não está aqui.`,
    );
  }
  if (
    ![
      'run',
      'ps',
      'images',
      'pull',
      'build',
      'stop',
      'start',
      'restart',
      'rm',
      'rmi',
      'logs',
      'exec',
      'cp',
      'inspect',
      'system',
      'volume',
      'network',
      'stats',
      'container',
      'image',
    ].includes(sub)
  ) {
    return tabela(
      'Usage:  docker [OPTIONS] COMMAND\n\n  run       Create and run a new container\n  ps        List containers\n  exec      Run a command in a running container\n  logs      Fetch the logs of a container\n  build     Build an image from a Dockerfile\n  cp        Copy files between a container and this machine\n  stop, start, restart, rm, inspect, stats\n  images, pull, rmi\n  volume, network\n  compose   Define and run multi-container applications',
    );
  }
  const e = semDocker(c);
  if (e) return e;
  const D = s.docker;
  const caixa = n => D.caixas.find(k => k.nome === n || (n?.length > 2 && k.id.startsWith(n)));
  const nao = n =>
    erro(
      `Error response from daemon: No such container: ${n}`,
      diz('Veja os nomes com docker ps -a.'),
    );
  if (sub === 'ps' || (sub === 'container' && r[0] === 'ls')) {
    const l = (so ?? D.caixas).filter(
      k => k.on || so || /a/.test(r.filter(x => /^-/.test(x)).join('')),
    );
    if (r.includes('-q') || r.includes('-aq')) return l.map(k => k.id).join('\n');
    const t = l.map(k => [
      k.id,
      k.versao && D.proprias?.[k.imagem]?.versao !== k.versao ? k.versao : k.imagem,
      k.on ? 'Up 2 minutes' : `Exited (${k.cod ?? (k.criado ? 0 : 1)})`,
      k.portas.map(([h, d]) => `0.0.0.0:${h}->${d}/tcp`).join(', '),
      k.nome,
    ]);
    const cab = ['CONTAINER ID', 'IMAGE', 'STATUS', 'PORTS', 'NAMES'];
    const lg = cab.map((x, i) => Math.max(x.length, ...t.map(y => y[i].length)) + 3);
    s.visto.dockerps = true;
    return tabela(
      [cab, ...t].map(x => x.map((y, i) => (i < 4 ? y.padEnd(lg[i]) : y)).join('')).join('\n'),
    );
  }
  if (sub === 'images' || sub === 'image') {
    return tabela(
      [
        'REPOSITORY'.padEnd(32) + 'TAG      IMAGE ID       SIZE',
        ...D.imagens.map(n => {
          const [b, tag = 'latest'] = n.split(':');
          const i = S.imagem(n, s);
          return b.padEnd(32) + tag.padEnd(9) + (i.versao ?? S.codigo(n)).padEnd(15) + texto(i.mb);
        }),
      ].join('\n'),
    );
  }
  if (sub === 'pull') {
    return r[0] ? puxar(c, r[0]) : erro('"docker pull" requires exactly 1 argument.');
  }
  if (sub === 'build') return construir(r, c);
  if (sub === 'system') {
    if (r[0] === 'prune') {
      const n = D.imagens.length;
      D.caixas = D.caixas.filter(k => k.on);
      if (r.includes('-a')) {
        D.imagens = D.imagens.filter(i => D.caixas.some(k => k.imagem === i));
        for (const i of Object.keys(D.proprias ?? {})) {
          if (!D.imagens.includes(i)) delete D.proprias[i];
        }
      }
      c.arrumar();
      return `Deleted Images: ${n - D.imagens.length}`;
    }
    return tabela(
      `TYPE            TOTAL   SIZE\nImages          ${String(D.imagens.length).padEnd(7)} ${(D.imagens.reduce((t, n) => t + S.imagem(n, s).mb, 0) / 1000).toFixed(2)}GB\nContainers      ${D.caixas.length}\nLocal Volumes   ${volumesDe(s).length}`,
    );
  }
  if (sub === 'volume') {
    const [q, n] = r;
    const usa = D.caixas.find(k => k.volumes.some(v => v[0] === n));
    if (q === 'create') {
      S.criarPasta(s, S.origem(n ?? S.codigo('v' + s.historico.length)));
      return n ?? '';
    }
    if (q === 'inspect' || q === 'rm') {
      if (!volumesDe(s).includes(n)) {
        return erro(
          `Error response from daemon: get ${n ?? ''}: no such volume`,
          diz('Veja os nomes com docker volume ls.'),
        );
      }
      if (q === 'inspect') {
        return JSON.stringify([{ Driver: 'local', Name: n, Mountpoint: S.origem(n) }], null, 2);
      }
      if (usa) {
        return erro(
          `Error response from daemon: remove ${n}: volume is in use - [${usa.id}]`,
          diz`O contêiner ${usa.nome} usa esse volume.`,
        );
      }
      apagarVolume(s, n);
      return n;
    }
    if (q === 'prune') {
      const v = volumesDe(s).filter(x => !D.caixas.some(k => k.volumes.some(w => w[0] === x)));
      v.forEach(x => apagarVolume(s, x));
      return `Deleted Volumes:\n${v.join('\n')}`;
    }
    s.visto.volumes = true;
    return tabela(['DRIVER    VOLUME NAME', ...volumesDe(s).map(h => 'local     ' + h)].join('\n'));
  }
  if (sub === 'network') {
    const [q, n] = r;
    D.redes ??= [];
    if (q === 'create') {
      if (!n) return erro('"docker network create" requires exactly 1 argument.');
      if (D.redes.includes(n)) {
        return erro(`Error response from daemon: network with name ${n} already exists`);
      }
      D.redes.push(n);
      return S.codigo(n) + S.codigo(n + 2);
    }
    if (q === 'rm') {
      D.redes = D.redes.filter(x => x !== n);
      return n ?? '';
    }
    return tabela(
      [
        'NETWORK ID     NAME            DRIVER',
        ...[
          'bridge',
          'host',
          'none',
          ...D.redes,
          ...new Set(D.caixas.filter(k => k.projeto).map(k => k.projeto + '_default')),
        ].map(
          x =>
            `${S.codigo(x)}   ${x.padEnd(16)}${['host', 'none'].includes(x) ? x.replace('none', 'null') : 'bridge'}`,
        ),
      ].join('\n'),
    );
  }
  if (sub === 'stats') {
    return tabela(
      [
        'NAME'.padEnd(20) + 'CPU %   MEM USAGE',
        ...D.caixas.filter(k => k.on).map(k => k.nome.padEnd(20) + '0.30%   256MiB'),
      ].join('\n'),
    );
  }
  if (sub === 'rmi') {
    const i = S.imagem(r[0] ?? '', s);
    if (!i || !D.imagens.includes(i.nome)) {
      return erro(`Error response from daemon: No such image: ${r[0]}`);
    }
    if (D.caixas.some(k => k.imagem === i.nome)) {
      return erro(
        `Error response from daemon: conflict: unable to remove repository reference "${r[0]}" (must force)`,
        diz('Um contêiner ainda usa essa imagem. Apague o contêiner antes, com docker rm -f.'),
      );
    }
    D.imagens = D.imagens.filter(x => x !== i.nome);
    if (i.propria) delete D.proprias[i.nome];
    c.arrumar();
    return `Deleted: ${r[0]}`;
  }
  if (sub === 'cp') {
    const [de, para] = r.map(x => x.match(/^([\w.-]{2,}):(.+)$/) ?? [null, null, x]);
    if (!para || !!de[1] === !!para[1]) {
      return erro(
        '"docker cp" requires exactly 2 arguments.',
        diz('Um dos lados é nome:caminho. Exemplo: docker cp web:/etc/nginx/conf.d/default.conf .'),
      );
    }
    const k = caixa(de[1] ?? para[1]);
    if (!k) return nao(de[1] ?? para[1]);
    const t = S.porDentro(s, k);
    const [x, y] = de[1] ? [t, s] : [s, t];
    const p = S.caminho(x, de[2]);
    let q = S.caminho(y, para[2]);
    if (!S.existe(x, p)) {
      return erro(
        de[1]
          ? `Error response from daemon: Could not find the file ${de[2]} in container ${k.nome}`
          : `lstat ${p}: no such file or directory`,
      );
    }
    if (S.pasta(y, q)) q = `${q === '/' ? '' : q}/${p.split('/').at(-1)}`;
    for (const z of [p, ...S.dentro(x, p)]) {
      S.criarPasta(y, S.pai(q + z.slice(p.length)));
      y.arquivos[q + z.slice(p.length)] = x.arquivos[z];
    }
    S.devolver(s, k, t);
    return `Successfully copied to ${para[0] ?? S.pai(q)}`;
  }
  if (sub === 'exec') {
    let i = 0;
    let vivo = false;
    const x = { env: {} };
    for (; i < r.length && r[i][0] === '-'; i++) {
      if (r[i] === '-u' || r[i] === '--user') {
        x.usuario = r[++i];
      } else if (r[i] === '-w') {
        x.cwd = r[++i];
      } else if (r[i] === '-e') {
        const [p, q] = (r[++i] ?? '').split(/=(.*)/s);
        x.env[p] = q;
      } else {
        vivo ||= /i/.test(r[i]);
      }
    }
    const k = caixa(r[i]);
    const cmd = r.slice(i + 1);
    if (!r[i]) {
      return erro(
        '"docker exec" requires at least 2 arguments.',
        diz('Exemplo: docker exec -it web bash'),
      );
    }
    if (!k) return nao(r[i]);
    if (!k.on) {
      return erro(
        `Error response from daemon: container ${k.id} is not running`,
        diz`Ele está parado. Veja o motivo com docker logs ${k.nome}.`,
      );
    }
    if (!cmd.length) {
      return erro(
        '"docker exec" requires at least 2 arguments.',
        diz`Falta o comando: docker exec -it ${k.nome} bash`,
      );
    }
    s.visto.exec = true;
    return entrar(c, k, cmd, vivo, x, {});
  }
  if (sub === 'run') {
    const x = { portas: [], volumes: [], env: {}, restart: 'no', aparelhos: [] };
    let i = 0;
    let solto = false;
    let some = false;
    let vivo = false;
    const val = () =>
      r[i].includes('=') && r[i].startsWith('--') ? r[i].split(/=(.*)/s)[1] : (r[++i] ?? '');
    for (; i < r.length && r[i][0] === '-'; i++) {
      const o = r[i].split('=')[0];
      if (o === '-p' || o === '--publish') {
        const v = val();
        if (!/^([\d.]+:)?\d+:\d+(\/\w+)?$/.test(v)) {
          return erro(
            `docker: invalid containerPort: ${v}`,
            diz('O formato é -p porta_do_servidor:porta_do_contêiner, como -p 8080:80.'),
            125,
          );
        }
        x.portas.push(par(v));
      } else if (o === '-v' || o === '--volume') {
        const v = volume(c, val());
        if (v[1]?.[0] !== '/') {
          return daemon(
            `invalid volume specification: '${v.join(':')}': invalid mount config for type "bind": invalid mount path: mount path must be absolute`,
            diz(
              'O formato é -v origem:destino, e o destino é um caminho inteiro dentro do contêiner.',
            ),
          );
        }
        x.volumes.push(v);
      } else if (o === '-e' || o === '--env') {
        const [k, v = ''] = val().split(/=(.*)/s);
        x.env[k] = v;
      } else if (o === '--name') {
        x.nome = val();
      } else if (o === '--restart') {
        x.restart = val();
      } else if (o === '--network' || o === '--net') {
        x.rede = val();
      } else if (o === '--gpus') {
        x.gpus = val();
      } else if (o === '--device') {
        x.aparelhos.push(val());
      } else if (o === '-w' || o === '--workdir') {
        x.cwd = val();
      } else if (['--add-host', '-u', '--memory', '-m', '--cpus', '-h', '--runtime'].includes(o)) {
        val();
      } else if (/^-[dit]+$/.test(o) || o === '--detach') {
        solto ||= /d/.test(o);
        vivo ||= /i/.test(o);
      } else if (o === '--rm') {
        some = true;
      } else {
        return erro(`unknown flag: ${o}`, undefined, 125);
      }
    }
    x.imagem = r[i];
    const cmd = r.slice(i + 1);
    if (!x.imagem) {
      return erro(
        '"docker run" requires at least 1 argument.',
        diz('Falta o nome da imagem: docker run -d -p 8080:80 nginx'),
        125,
      );
    }
    const p = puxar(c, x.imagem);
    if (p.erro) return p;
    const antes = p.saida.length
      ? [{ t: `Unable to find image '${x.imagem}' locally` }, ...p.saida]
      : [];
    const img = S.imagem(x.imagem, s);
    if (img.some) {
      s.visto.hello = true;
      return [
        ...antes,
        {
          t: '\nHello from Docker!\nThis message shows that your installation appears to be working correctly.',
        },
      ];
    }
    x.nome ??=
      ['amavel', 'calmo', 'veloz', 'atento'][D.caixas.length % 4] +
      '_' +
      img.nome.split('/').at(-1).split(':')[0] +
      (D.caixas.length > 3 ? D.caixas.length : '');
    x.comando = cmd.length ? cmd : null;
    const n = criarCaixa(c, x);
    const tirar = () => {
      D.caixas = D.caixas.filter(k => k !== n.k);
    };
    if (n.erro) return { ...n, saida: antes };
    if (!solto && (cmd.length || img.cmd)) {
      // roda na sua frente e termina junto com o comando
      for (const y of antes) c.erros(y);
      const f = entrar(c, n.k, cmd.length ? cmd : img.cmd, vivo, {}, { fim: true, some });
      n.k.logs = [];
      if (!s.dentro) {
        const serve = f.t?.processos.find(q => q.porta);
        if (serve) {
          n.k.serve = { porta: serve.porta, raiz: serve.raiz };
        } else {
          n.k.on = false;
          n.k.cod = f.cod ?? 0;
          if (some) tirar();
        }
      }
      return { cod: f.cod, saida: [] };
    }
    acender(c, n.k);
    if (some && !n.k.on) tirar();
    return {
      saida: [...antes, { t: n.id + S.codigo(n.id) }],
      dica: !n.k.on
        ? some
          ? undefined
          : diz`O contêiner ligou e terminou logo em seguida. O motivo está em: docker logs ${x.nome}`
        : solto
          ? undefined
          : diz(
              'Sem o -d, o contêiner prenderia o terminal. Aqui ele foi para o fundo, como com docker run -d.',
            ),
    };
  }
  const alvos = r.filter(x => x[0] !== '-' && !/^\d+$/.test(x));
  const forca = r.some(x => /^-\w*f/.test(x));
  if (!alvos.length) return erro(`"docker ${sub}" requires at least 1 argument.`);
  const k = caixa(alvos[0]);
  if (!k) return nao(alvos[0]);
  if (sub === 'logs') {
    s.visto.logs = true;
    return k.logs.join('\n');
  }
  if (sub === 'inspect') {
    return JSON.stringify(
      [
        {
          Id: k.id,
          Name: '/' + k.nome,
          State: { Running: k.on, ExitCode: k.cod ?? 0 },
          Image: k.imagem,
          RestartPolicy: k.restart,
          Mounts: k.volumes.map(([h, d]) => ({
            Type: h[0] === '/' ? 'bind' : 'volume',
            Source: S.origem(h),
            Destination: d,
          })),
          Ports: k.portas.map(([h, d]) => `${h}->${d}`),
          Env: Object.entries(k.env).map(x => x.join('=')),
        },
      ],
      null,
      2,
    );
  }
  for (const n of alvos) {
    const x = caixa(n);
    if (!x) return nao(n);
    if (sub === 'rm') {
      if (x.on && !forca) {
        return erro(
          `Error response from daemon: cannot remove container "/${x.nome}": container is running: stop the container before removing or force remove`,
          diz`Pare antes com docker stop ${x.nome}, ou use docker rm -f.`,
        );
      }
      D.caixas = D.caixas.filter(y => y !== x);
      S.semVolumeOllama(s, x);
    } else if (sub === 'stop') {
      x.on = false;
      x.parada = true;
      x.cod = 0;
      if (x.imagem === 'ollama/ollama') s.carregado = null;
    } else {
      const o = !x.on && x.portas.find(([h]) => S.portas(s).some(p => p.porta === h));
      if (o) {
        return erro(
          `Error response from daemon: Bind for 0.0.0.0:${o[0]} failed: port is already allocated`,
        );
      }
      acender(c, x);
      if (!x.on) return { saida: x.nome, dica: diz`Ele caiu de novo. Veja docker logs ${x.nome}.` };
    }
  }
  return alvos.join('\n');
}

/**
 * docker exec e docker run com comando. bash e python sem mais nada, com -it, deixam você dentro do
 * contêiner.
 */
function entrar(c, k, cmd, vivo, extra, fica) {
  const { s } = c;
  if (CASCAS.test(cmd[0]) && cmd.length === 1) {
    if (!vivo && !c.stdin) {
      return {
        saida: '',
        dica: diz('Sem o -it, o bash abre e fecha na hora, porque ninguém está digitando.'),
      };
    }
    if (vivo) {
      s.dentro = {
        nome: k.nome,
        cwd: extra.cwd ?? S.porDentro(s, k).cwd,
        vars: { ...k.env, ...extra.env },
        funcoes: {},
        py: null,
        ...fica,
      };
      c.dica(
        diz(
          'Agora você está dentro do contêiner. Ele só tem os arquivos dele e os volumes. Para sair: exit',
        ),
      );
      return { saida: '' };
    }
  }
  const { cod, t, acao } = rodarDentro(c, k, cmd, extra);
  if (acao && acao.tipo !== 'limpar') {
    c.dica(
      diz(
        'Dentro do contêiner não dá para abrir o editor aqui. Edite o arquivo no servidor, na pasta que está em um volume.',
      ),
    );
  }
  if (t.py?.repl) {
    if (!vivo) return { cod: 0, saida: '' };
    s.dentro = {
      nome: k.nome,
      cwd: t.cwd,
      vars: t.vars,
      funcoes: {},
      py: t.py,
      direto: true,
      ...fica,
    };
  }
  return { cod, saida: '', t };
}
