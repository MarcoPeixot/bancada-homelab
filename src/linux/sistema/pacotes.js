// Pacotes que dá para instalar e o que cada um deixa no sistema.
import { VOLUMES } from './conteineres.js';
import { PAGINA, distro } from './distros.js';
import { criarPasta, pai } from './pastas.js';

/** Nome do serviço em cada família: o Fedora e o Arch usam o do programa. */
export const unidade = (s, n) =>
  ({
    ssh: { fedora: 'sshd', rocky: 'sshd', arch: 'sshd' },
    chrony: { rocky: 'chronyd' },
    cron: { fedora: 'crond', rocky: 'crond', arch: 'cronie' },
    samba: { ubuntu: 'smbd', debian: 'smbd', fedora: 'smb', arch: 'smb' },
  })[n]?.[s.distro] ?? n;

export const SITE = d =>
  `server {\n    listen 80;\n    server_name _;\n\n    root ${d.web};\n    index index.html${d.ger === 'apt' ? ' index.nginx-debian.html' : ''};\n\n    location / {\n        try_files $uri $uri/ =404;\n    }\n}\n`;

export const PACOTES = {
  nginx: {
    mb: 1.6,
    faz(s, d) {
      criarPasta(s, d.web);
      criarPasta(s, pai(d.site));
      criarPasta(s, '/var/log/nginx');
      s.arquivos['/var/log/nginx/access.log'] = '';
      s.arquivos['/var/log/nginx/error.log'] = '';
      if (d.ger === 'apt') {
        s.arquivos['/etc/nginx/nginx.conf'] =
          'user www-data;\nworker_processes auto;\n\nevents {\n    worker_connections 768;\n}\n\nhttp {\n    access_log /var/log/nginx/access.log;\n    include /etc/nginx/sites-enabled/*;\n}\n';
      }
      s.arquivos[d.site] = SITE(d);
      s.arquivos[d.web + (d.ger === 'apt' ? '/index.nginx-debian.html' : '/index.html')] =
        PAGINA(d);
    },
    servico: 'nginx',
  },
  postgresql: {
    mb: 43,
    faz(s, d) {
      criarPasta(s, '/var/lib/postgresql');
      s.bancoPronto = d.liga;
    },
    servico: 'postgresql',
  },
  docker: {
    mb: 78,
    faz(s) {
      criarPasta(s, VOLUMES);
      criarPasta(s, '/etc/docker');
      s.docker ??= { imagens: [], caixas: [] };
    },
    servico: 'docker',
  },
  samba: {
    mb: 9,
    faz(s) {
      criarPasta(s, '/etc/samba');
      if (s.distro !== 'arch') {
        s.arquivos['/etc/samba/smb.conf'] =
          '[global]\n   workgroup = WORKGROUP\n   server role = standalone server\n   map to guest = bad user\n';
      }
    },
    servico: 'samba',
  },
  'nvidia-container-toolkit': { mb: 6 },
  compose: { mb: 14 },
  driver: {
    mb: 410,
    faz(s) {
      s.driver = true;
    },
  },
  steam: { mb: 4 },
  mdadm: { mb: 1.2 },
  htop: { mb: 0.4 },
  tree: { mb: 0.1 },
  wget: { mb: 0.3 },
  sysbench: { mb: 0.2 },
  glmark2: { mb: 9 },
  ficha: { mb: 1 },
  fail2ban: { mb: 1.1, servico: 'fail2ban' },
  firewall: { mb: 0.2 },
  'openssh-server': { mb: 0.6, servico: 'ssh' },
  curl: { mb: 0.4 },
  nano: { mb: 0.3 },
  git: { mb: 7 },
  python: { mb: 24 },
  vim: { mb: 9 },
  zip: { mb: 0.2 },
  unzip: { mb: 0.2 },
  'aws-cli': { mb: 55 },
  boto3: { mb: 6 },
  'aws-emulator': { mb: 90 },
  tailscale: { mb: 32, servico: 'tailscaled' },
};

export const nomePacote = (s, k) => distro(s).nomes[k] ?? k;
export const chavePacote = (s, n) => Object.keys(PACOTES).find(k => nomePacote(s, k) === n);
export const tem = (s, k) => s.pacotes.includes(k);

export function instalarPacote(s, k) {
  const d = distro(s);
  const p = PACOTES[k];
  if (tem(s, k)) return;
  s.pacotes.push(k);
  p.faz?.(s, d);
  if (p.servico && !s.servicos[p.servico]) s.servicos[p.servico] = { on: false, auto: false };
}
