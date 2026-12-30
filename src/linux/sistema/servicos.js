// Serviços do systemd: ligar, desligar, registrar no diário e conferir o nginx.
import { imgDe } from './conteineres.js';
import { distro } from './distros.js';
import { tem } from './pacotes.js';
import { portas } from './rede.js';

export const SERVICOS = {
  ssh: { nome: 'OpenBSD Secure Shell server', cmd: '/usr/sbin/sshd -D' },
  nginx: {
    nome: 'A high performance web server and a reverse proxy server',
    cmd: 'nginx: master process',
    checar(s) {
      const novo = s.arquivos[distro(s).site];
      const { porta } = lerSite(s, novo);
      const e =
        conferirNginx(s) ??
        (portas(s, 'nginx').some(p => p.porta === porta)
          ? `nginx: [emerg] bind() to 0.0.0.0:${porta} failed (98: Address already in use)`
          : null);
      s.siteAtivo = e ? null : novo;
      return e;
    },
  },
  postgresql: {
    nome: 'PostgreSQL RDBMS',
    cmd: '/usr/lib/postgresql/bin/postgres',
    checar: s =>
      !s.bancoPronto
        ? 'Directory "/var/lib/pgsql/data" is missing or empty.'
        : s.cheio
          ? 'FATAL:  could not write lock file "postmaster.pid": No space left on device'
          : null,
  },
  docker: {
    nome: 'Docker Application Container Engine',
    cmd: '/usr/bin/dockerd',
    checar: s =>
      s.cheio ? 'failed to start daemon: mkdir /var/lib/docker/tmp: no space left on device' : null,
  },
  ollama: { nome: 'Ollama Service', cmd: '/usr/local/bin/ollama serve' },
  samba: {
    nome: 'Samba SMB Daemon',
    cmd: '/usr/sbin/smbd --foreground',
    checar(s) {
      const t = s.arquivos['/etc/samba/smb.conf'];
      s.smbAtivo = t ?? null;
      return t == null
        ? "smb.conf: No such file or directory. Can't load /etc/samba/smb.conf - run testparm to debug it"
        : null;
    },
  },
  cron: { nome: 'Regular background program processing daemon', cmd: '/usr/sbin/cron -f' },
  firewalld: {
    nome: 'firewalld - dynamic firewall daemon',
    cmd: '/usr/sbin/firewalld',
    checar(s) {
      s.fw.ativo = true;
      return null;
    },
  },
  fail2ban: { nome: 'Fail2Ban Service', cmd: 'fail2ban-server' },
  tailscaled: { nome: 'Tailscale node agent', cmd: '/usr/sbin/tailscaled --port=41641' },
};

export function anotar(s, nome, linha) {
  (s.diario[nome] ??= []).push(
    `${new Date().toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(',', '')} ${s.host} ${nome}: ${linha}`,
  );
  s.diario[nome] = s.diario[nome].slice(-40);
}

/** Tenta subir o serviço. Devolve null ou o motivo da falha, que também vai para o diário. */
export function subir(s, m, nome) {
  const x = s.servicos[nome];
  const e = SERVICOS[nome]?.checar?.(s, m) ?? null;
  x.on = !e;
  x.falha = e;
  anotar(s, nome, e ? e : `Started ${SERVICOS[nome]?.nome ?? nome}.`);
  if (nome === 'docker' && s.docker && !e) {
    s.docker.nvidia =
      /nvidia/.test(s.arquivos['/etc/docker/daemon.json'] ?? '') &&
      tem(s, 'nvidia-container-toolkit');
    for (const c of s.docker.caixas) {
      c.on ||=
        c.restart !== 'no' &&
        !(c.parada && c.restart !== 'always') &&
        !c.morre &&
        !(imgDe(c).exige && !c.env[imgDe(c).exige]) &&
        !c.portas.some(([h]) => portas(s).some(p => p.porta === h));
    }
  }
  return e;
}

export function descer(s, nome) {
  const x = s.servicos[nome];
  x.on = false;
  x.falha = null;
  anotar(s, nome, `Stopped ${SERVICOS[nome]?.nome ?? nome}.`);
  if (nome === 'ollama') s.carregado = null;
  if (nome === 'firewalld') s.fw.ativo = false;
  if (nome === 'docker') for (const c of s.docker?.caixas ?? []) c.on = false;
}

// ---- nginx
/**
 * O nginx só enxerga mudanças no arquivo quando sobe ou recarrega; até lá vale a cópia que ele leu.
 */
export function lerSite(s, bruto = s.siteAtivo ?? s.arquivos[distro(s).site] ?? '') {
  const t = bruto.replace(/#.*/g, '');
  return {
    porta: +(t.match(/listen\s+(\d+)/)?.[1] ?? 80),
    raiz: t.match(/root\s+([^;\s]+)/)?.[1] ?? distro(s).web,
    proxy: t.match(/proxy_pass\s+https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)/)?.[1],
  };
}

export function conferirNginx(s) {
  const arq = distro(s).site;
  const linhas = (s.arquivos[arq] ?? '').split('\n');
  let abertas = 0;
  for (const [i, bruta] of linhas.entries()) {
    const l = bruta.replace(/#.*/, '').trim();
    if (!l) continue;
    abertas += (l.match(/\{/g) ?? []).length - (l.match(/\}/g) ?? []).length;
    if (abertas < 0) return `nginx: [emerg] unexpected "}" in ${arq}:${i + 1}`;
    if (!/[;{}]$/.test(l)) {
      return `nginx: [emerg] directive "${l.split(/\s/)[0]}" is not terminated by ";" in ${arq}:${i + 1}`;
    }
    const d = l.match(/^(\w+)/)?.[1];
    if (
      d &&
      ![
        'server',
        'listen',
        'server_name',
        'root',
        'index',
        'location',
        'try_files',
        'proxy_pass',
        'proxy_set_header',
        'return',
        'client_max_body_size',
        'error_page',
        'access_log',
        'error_log',
        'http',
        'events',
        'user',
        'gzip',
        'worker_processes',
        'include',
      ].includes(d)
    ) {
      return `nginx: [emerg] unknown directive "${d}" in ${arq}:${i + 1}`;
    }
  }
  return abertas > 0
    ? `nginx: [emerg] unexpected end of file, expecting "}" in ${arq}:${linhas.length}`
    : null;
}
