// Contêineres por dentro: imagens, volumes e a árvore de arquivos de cada um.
import { DISTROS, PAGINA, distro } from './distros.js';
import { tem } from './pacotes.js';
import { PADRAO, VAZIOS } from './partida.js';
import { criarPasta, dentro, pai } from './pastas.js';

export const WEB = '/usr/share/nginx/html';
const DADOS_PG = '/var/lib/postgresql/data';
const LISTA_PG = DADOS_PG + '/base/bancos';

// grava: o programa cria os próprios arquivos na pasta de dados quando liga. cmd: sem servidor
// dentro, só um programa que abre e fecha.
export const IMAGENS = {
  'hello-world': { mb: 0.01, some: true },
  nginx: {
    mb: 192,
    porta: 80,
    app: 'nginx',
    tem: ['nginx', 'curl'],
    arquivos: {
      [WEB + '/index.html']: PAGINA({ curto: 'Docker' }),
      [WEB + '/50x.html']: '<h1>An error occurred.</h1>\n',
      '/etc/nginx/conf.d/default.conf': `server {\n    listen       80;\n    server_name  localhost;\n\n    location / {\n        root   ${WEB};\n        index  index.html index.htm;\n    }\n}\n`,
    },
  },
  postgres: {
    mb: 438,
    porta: 5432,
    exige: 'POSTGRES_PASSWORD',
    tem: ['postgresql'],
    grava: true,
    arquivos: { [DADOS_PG + '/PG_VERSION']: '17\n' },
  },
  redis: { mb: 117, porta: 6379 },
  nextcloud: {
    mb: 1310,
    porta: 80,
    app: 'nextcloud',
    tem: ['curl', 'php'],
    cwd: '/var/www/html',
    grava: true,
    arquivos: {
      '/var/www/html/config/config.php': "<?php\n$CONFIG = array ('installed' => true);\n",
      '/var/www/html/data/admin/files/Documentos/Bem-vindo.md': '# Bem-vindo\n',
    },
  },
  'ollama/ollama': {
    mb: 3300,
    porta: 11434,
    tem: ['ollama'],
    arquivos: { '/root/.ollama/id_ed25519.pub': 'ssh-ed25519 AAAA\n' },
    grava: true,
  },
  'ghcr.io/open-webui/open-webui': {
    mb: 3900,
    porta: 8080,
    app: 'chat',
    tem: ['python', 'curl'],
    cwd: '/app/backend',
  },
  'louislam/uptime-kuma': {
    mb: 455,
    porta: 3001,
    app: 'monitor',
    grava: true,
    arquivos: { '/app/data/kuma.db': '' },
  },
  'grafana/grafana': {
    mb: 486,
    porta: 3000,
    app: 'grafana',
    arquivos: { '/var/lib/grafana/grafana.db': '' },
  },
  'portainer/portainer-ce': { mb: 268, porta: 9000, app: 'portainer' },
  'vaultwarden/server': {
    mb: 220,
    porta: 80,
    app: 'senhas',
    grava: true,
    arquivos: { '/data/db.sqlite3': '' },
  },
  'jellyfin/jellyfin': {
    mb: 1200,
    porta: 8096,
    app: 'filmes',
    grava: true,
    arquivos: { '/config/config/system.xml': '<ServerConfiguration />\n' },
  },
  debian: { mb: 120, cmd: ['bash'] },
  ubuntu: { mb: 78, cmd: ['bash'], distro: 'ubuntu' },
  python: { mb: 1120, cmd: ['python3'], tem: ['python', 'git', 'curl'] },
};

/**
 * Imagem pelo nome: as que o usuário construiu vêm primeiro, com o que herdaram da imagem de
 * partida.
 */
export function imagem(n, s) {
  const dela = s?.docker?.proprias;
  const p = n.replace(/:latest$/, '');
  if (dela && Object.hasOwn(dela, p)) return { nome: p, ...IMAGENS[dela[p].base], ...dela[p] };
  const base = n.replace(/^docker\.io\/(library\/)?/, '').replace(/:[^/:]+$/, '');
  return Object.hasOwn(IMAGENS, base) ? { nome: base, ...IMAGENS[base] } : null;
}

export const imgDe = k => IMAGENS[k.base ?? k.imagem];

// O que o contêiner enxerga: os arquivos da imagem, o que ele mudou por cima, e os volumes, que são
// pastas do servidor.
export const VOLUMES = '/var/lib/docker/volumes';
export const origem = h => (h[0] === '/' ? h : `${VOLUMES}/${h}/_data`);

export function arvore(k) {
  const img = imgDe(k);
  const d = DISTROS[img.distro ?? 'debian'];
  const t = { arquivos: { '/': null } };
  for (const p of [
    '/etc',
    '/home',
    '/opt',
    '/root',
    '/srv',
    '/tmp',
    '/usr/bin',
    '/usr/local/bin',
    '/var/lib',
    '/var/log',
    '/dev',
  ]) {
    criarPasta(t, p);
  }
  Object.assign(t.arquivos, {
    '/dev/null': '',
    '/etc/hostname': k.id + '\n',
    '/etc/passwd':
      'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n',
    '/etc/os-release': `PRETTY_NAME="${d.nome}"\nNAME="${d.curto}"\nVERSION_ID="${d.versao}"\n`,
  });
  for (const [p, x] of [
    ...Object.entries(img.arquivos ?? {}),
    ...Object.entries(k.arquivos ?? {}),
  ]) {
    criarPasta(t, pai(p));
    t.arquivos[p] = x;
  }
  for (const p of k.apagados ?? []) delete t.arquivos[p];
  return t.arquivos;
}

/** Um Linux mínimo com os olhos do contêiner. Os comandos rodam nele como em qualquer outro. */
export function porDentro(s, k) {
  const img = imgDe(k);
  const t = {
    ...PADRAO,
    ...VAZIOS(),
    caixa: k.nome,
    semGpu: !k.gpu,
    kernel: s.distro === 'macos' ? '6.12.54-linuxkit' : distro(s).kernel,
    arm: s.distro === 'macos',
    distro: img.distro ?? 'debian',
    usuario: 'root',
    host: k.id,
    root: true,
    cwd: k.cwd ?? img.cwd ?? '/',
    apt: !!k.apt,
    vars: { ...k.env },
    visto: s.visto,
    modelos: s.modelos,
    carregado: s.carregado,
    driverAtivo: k.gpu && s.driverAtivo,
    pacotes: [
      ...(img.tem ?? []),
      ...(k.pacotes ?? []),
      ...(k.gpu && s.driverAtivo ? ['driver'] : []),
    ],
    servicos: {
      ...(img.tem?.includes('postgresql') ? { postgresql: { on: k.on } } : {}),
      ...(img.tem?.includes('ollama') ? { ollama: { on: k.on } } : {}),
    },
    arquivos: arvore(k),
    soLeitura: k.volumes.filter(v => v[2]).map(v => v[1]),
  };
  for (const [h, d] of k.volumes) {
    const p = origem(h);
    criarPasta(t, pai(d));
    for (const q of dentro(t, d)) delete t.arquivos[q];
    for (const q of [p, ...dentro(s, p)]) {
      t.arquivos[d + q.slice(p.length)] = s.arquivos[q] ?? null;
      if (s.perm[q]) t.perm[d + q.slice(p.length)] = s.perm[q];
    }
  }
  criarPasta(t, t.cwd);
  if (img.exige) {
    t.bancos = t.arquivos[LISTA_PG]?.split('\n') ?? [
      'postgres',
      ...(k.env.POSTGRES_DB ? [k.env.POSTGRES_DB] : []),
    ];
  }
  return t;
}

/**
 * Guarda o que mudou: nos volumes, vai para o servidor; no resto, fica no contêiner e some com ele.
 */
export function devolver(s, k, t) {
  if (t.bancos?.length > 1) {
    criarPasta(t, pai(LISTA_PG));
    t.arquivos[LISTA_PG] = t.bancos.join('\n');
  }
  const base = arvore({ ...k, arquivos: {}, apagados: [] });
  const vols = k.volumes.map(([h, d]) => [origem(h), d]);
  const noVolume = p => vols.some(([, d]) => p === d || p.startsWith(d + '/'));
  k.arquivos = Object.fromEntries(
    Object.entries(t.arquivos).filter(
      ([p, x]) => !noVolume(p) && (!Object.hasOwn(base, p) || base[p] !== x),
    ),
  );
  k.apagados = Object.keys(base).filter(p => !noVolume(p) && !Object.hasOwn(t.arquivos, p));
  for (const [i, [h, d]] of vols.entries()) {
    if (!k.volumes[i][2]) {
      for (const p of dentro(s, h)) {
        if (!Object.hasOwn(t.arquivos, d + p.slice(h.length))) delete s.arquivos[p];
      }
      for (const p of [d, ...dentro(t, d)]) {
        if (Object.hasOwn(t.arquivos, p)) {
          s.arquivos[h + p.slice(d.length)] = t.arquivos[p];
          if (t.perm[p]) s.perm[h + p.slice(d.length)] = t.perm[p];
        }
      }
    }
  }
  const tem = imgDe(k).tem ?? [];
  k.pacotes = t.pacotes.filter(p => p !== 'driver' && !tem.includes(p));
  k.apt = t.apt;
  s.modelos = t.modelos;
  s.carregado = t.carregado;
  if (t.chat) s.chat = t.chat;
}

/** Contêiner que usa banco em outro: null se está tudo certo, ou por que ele não conecta. */
export function bancoDaCaixa(s, k) {
  const h = k.env.POSTGRES_HOST;
  if (!h || (k.base ?? k.imagem) !== 'nextcloud') return null;
  if (['localhost', '127.0.0.1'].includes(h)) {
    return `connection to server at "${h}" (127.0.0.1), port 5432 failed: Connection refused`;
  }
  const b = s.docker.caixas.find(
    x =>
      x.imagem === 'postgres' &&
      ((k.projeto && x.projeto === k.projeto && x.servico === h) ||
        (k.rede && x.rede === k.rede && x.nome === h)),
  );
  return !b?.on
    ? `could not translate host name "${h}" to address: Name or service not known`
    : (b.env.POSTGRES_PASSWORD ?? '') !== (k.env.POSTGRES_PASSWORD ?? '')
      ? `connection to server at "${h}", port 5432 failed: FATAL:  password authentication failed for user "${k.env.POSTGRES_USER ?? 'postgres'}"`
      : null;
}

export const caixaOllama = s =>
  s.servicos.docker?.on
    ? s.docker.caixas.find(k => k.on && k.imagem === 'ollama/ollama')
    : undefined;

/**
 * shortcut: os modelos são uma lista só, do servidor inteiro. Se um dia houver dois Ollamas com
 * volumes diferentes, guardar a lista em cada volume.
 */
export function semVolumeOllama(s, k) {
  if (k.imagem !== 'ollama/ollama') return;
  s.carregado = null;
  if (!k.volumes.length && !tem(s, 'ollama')) s.modelos = [];
}

export const codigo = t => {
  let h = 2166136261;
  let r = '';
  for (let k = 0; r.length < 12; k++) {
    for (const c of t + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    r += h.toString(16).padStart(8, '0');
  }
  return r.slice(0, 12);
};
