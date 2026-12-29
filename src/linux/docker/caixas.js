// Contêineres: baixar a imagem, criar, ligar e rodar um comando dentro.
// O que cada um enxerga por dentro mora em sistema/conteineres.js, porque o navegador também usa.
import { diz } from '../../idioma.js';
import { gpus } from '../../regras/montagem.js';
import { erro } from '../comandos/apoio.js';
import { semDockerMac } from '../mac.js';
import * as S from '../sistema.js';

export const daemon = (t, dica, cod = 125) =>
  erro(`docker: Error response from daemon: ${t}`, dica, cod);

export const semDocker = c =>
  c.s.distro === 'macos'
    ? semDockerMac(c)
    : !c.s.servicos.docker?.on
      ? erro(
          'Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?',
          diz('O serviço está parado. Ligue com: sudo systemctl enable --now docker'),
        )
      : !c.root && c.s.grupoDocker !== 'ativo'
        ? erro(
            'permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock',
            diz(
              'Use sudo, ou entre no grupo do Docker com: sudo usermod -aG docker $USER e depois newgrp docker',
            ),
          )
        : null;

export function puxar(c, n) {
  const img = S.imagem(n, c.s);
  if (!img) {
    return daemon(
      `pull access denied for ${n}, repository does not exist or may require 'docker login'.`,
      diz`Imagens deste simulador: ${Object.keys(S.IMAGENS).join(', ')}.`,
    );
  }
  if (img.propria || c.s.docker.imagens.includes(img.nome)) return { saida: [] };
  if (S.usadoGB(c.s) + img.mb / 1000 > S.totalGB(c.m) * 0.95) {
    return erro(
      'failed to register layer: write: no space left on device',
      diz('O disco encheu. Veja com docker system df e df -h.'),
    );
  }
  c.s.docker.imagens.push(img.nome);
  c.arrumar();
  return {
    saida: [
      {
        t: `${n.includes(':') ? n.split(':')[1] : 'latest'}: Pulling from ${img.nome.includes('/') ? img.nome : 'library/' + img.nome}`,
        ms: 300,
      },
      {
        barra: 'Downloading',
        gb: Math.max(0.1, +(img.mb / 1000).toFixed(1)),
        ms: 600 + img.mb * 0.8,
      },
      {
        t: `Digest: sha256:${S.codigo(img.nome)}${S.codigo(img.nome + '2')}\nStatus: Downloaded newer image for ${n}`,
      },
    ],
  };
}

// ---- contêineres
/**
 * Roda um comando dentro do contêiner, com os arquivos dele. `extra` troca para onde vai a saída.
 */
export function rodarDentro(c, k, args, extra) {
  const t = S.porDentro(c.s, k);
  const n = {
    ...c.contexto(t, c.m),
    stdin: c.stdin,
    tty: c.tty,
    conta: c.conta,
    conversa: c.conversa,
    saida: c.saida,
    erros: c.erros,
    dica: c.dica,
    ...extra,
  };
  if (extra?.cwd) t.cwd = S.caminho(t, extra.cwd);
  Object.assign(t.vars, extra?.env);
  const cod = c.sh.invocar(args, n);
  S.devolver(c.s, k, t);
  return { cod, t, acao: n.acao };
}

/** Liga o contêiner. Se o programa principal termina, o contêiner termina junto. */
export function acender(c, k) {
  const { s } = c;
  const img = S.imgDe(k);
  const cair = (cod, ...t) => {
    k.on = false;
    k.cod = cod;
    k.morre = true;
    k.logs.push(...t);
  };
  Object.assign(k, { on: true, parada: false, morre: false, cod: 0, serve: null });
  k.logs ??= [];
  if (k.comando) {
    const { cod, t } = rodarDentro(c, k, k.comando, {
      stdin: '',
      tty: false,
      saida: x => k.logs.push(x.t ?? ''),
      erros: x => k.logs.push(x.t ?? ''),
      dica: () => {},
    });
    const p = t.processos.find(x => x.porta);
    if (p) {
      k.serve = { porta: p.porta, raiz: p.raiz };
    } else {
      cair(cod);
    }
  } else if (img.cmd) {
    cair(0); // bash ou python sem ninguém digitando termina na hora
  } else if (img.exige && !k.env[img.exige]) {
    cair(
      1,
      `Error: Database is uninitialized and superuser password is not specified.\n       You must specify ${img.exige} to a non-empty value for the superuser.`,
    );
  } else {
    k.logs.push(
      `${k.imagem}: starting`,
      `${k.imagem}: ready, listening on port ${img.porta ?? '-'}`,
    );
    const e = S.bancoDaCaixa(s, k);
    if (e) {
      k.logs.push(
        `Error while trying to create admin user: Failed to connect to the database: ${e}`,
      );
    }
  }
  k.logs = k.logs.slice(-60);
}

export function criarCaixa(c, x) {
  const { s } = c;
  const D = s.docker;
  const img = S.imagem(x.imagem, s);
  const id = S.codigo(x.nome + D.caixas.length + s.historico.length + Object.keys(s.visto).length);
  const placa = gpus(c.m)[0];
  if (D.caixas.some(k => k.nome === x.nome)) {
    return daemon(
      `Conflict. The container name "/${x.nome}" is already in use.`,
      diz`Já existe um contêiner com esse nome. Apague com: docker rm -f ${x.nome}`,
    );
  }
  if (x.rede && !['bridge', 'host', 'none', ...(D.redes ?? [])].includes(x.rede)) {
    return daemon(
      `network ${x.rede} not found.`,
      diz`Crie a rede antes: docker network create ${x.rede}`,
    );
  }
  if (x.gpus) {
    if (!D.nvidia || !placa || placa.amd) {
      return daemon(
        'could not select device driver "" with capabilities: [[gpu]]',
        !placa || placa.amd
          ? diz('O --gpus é só para placas NVIDIA.')
          : diz(
              `O Docker ainda não conhece a placa. Instale o nvidia-container-toolkit, rode sudo nvidia-ctk runtime configure --runtime=docker e reinicie com sudo systemctl restart docker.`,
            ),
      );
    }
    if (!s.driverAtivo) {
      return daemon(
        'failed to create task for container: nvidia-container-cli: initialization error: nvml error: driver not loaded',
        diz('Falta o driver da placa no servidor. O contêiner usa o driver de fora.'),
      );
    }
  }
  if (x.aparelhos?.some(d => /kfd|dri/.test(d)) && !placa?.amd) {
    return daemon(
      `error gathering device information while adding custom device "${x.aparelhos[0]}": no such file or directory`,
    );
  }
  const portas = x.rede === 'host' ? (img.porta ? [[img.porta, img.porta]] : []) : x.portas;
  const ocupada = portas.find(([h]) => S.portas(s).some(p => p.porta === h));
  // a imagem própria é copiada para dentro: reconstruir a imagem não muda o contêiner que já existe
  const k = {
    id,
    nome: x.nome,
    imagem: img.nome,
    portas,
    volumes: x.volumes,
    env: { ...img.env, ...x.env },
    restart: x.restart,
    projeto: x.projeto,
    servico: x.servico,
    rede: x.rede,
    config: x.config,
    gpu: !!x.gpus || (!!x.aparelhos?.length && /rocm/.test(x.imagem)),
    comando: x.comando ?? (img.propria ? img.cmd : null),
    on: true,
    criado: true,
    logs: [],
    ...(img.propria
      ? {
          base: img.base,
          versao: img.versao,
          arquivos: { ...img.arquivos },
          apagados: img.apagados,
          pacotes: img.pacotes,
          cwd: img.cwd,
        }
      : {}),
    ...(x.cwd ? { cwd: x.cwd } : {}),
  };
  for (const [h, d] of x.volumes) {
    const p = S.origem(h);
    if (S.existe(s, p)) {
      if (!S.pasta(s, p) || S.filhos(s, p).length) continue;
    } else {
      S.criarPasta(s, p);
    }
    if (h[0] !== '/' || img.grava) {
      for (const [q, t] of Object.entries(S.arvore(k))) {
        if (q.startsWith(d + '/')) {
          S.criarPasta(s, S.pai(p + q.slice(d.length)));
          s.arquivos[p + q.slice(d.length)] = t;
        }
      }
    }
  }
  D.caixas.push(k);
  if (ocupada) {
    k.on = false;
    return daemon(
      `failed to set up container networking: Bind for 0.0.0.0:${ocupada[0]} failed: port is already allocated`,
      diz`Outro programa já usa a porta ${ocupada[0]}. Descubra qual com sudo ss -tulpn e escolha outra, como -p 8080:${ocupada[1]}. Antes de tentar de novo: docker rm ${x.nome}`,
    );
  }
  return { id, k };
}

export const par = v => {
  const p = v
    .replace(/\/\w+$/, '')
    .split(':')
    .slice(-2);
  return [+p[0], +(p[1] ?? p[0])];
};

export const volume = (c, t) => {
  const [h, d = h, modo] = t.split(':');
  return [
    /^[./~]/.test(h) ? S.caminho(c.s, h.replace(/^~/, S.casa(c.s))) : h,
    d.replace(/(.)\/$/, '$1'),
    ...(/ro/.test(modo ?? '') ? ['ro'] : []),
  ];
};

export const texto = mb => (mb >= 1000 ? (mb / 1000).toFixed(2) + 'GB' : Math.max(mb, 0.01) + 'MB');
export const volumesDe = s => (S.pasta(s, S.VOLUMES) ? S.filhos(s, S.VOLUMES) : []);
