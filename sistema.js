// O sistema por baixo do terminal: arquivos, distribuições, pacotes, serviços, rede, discos e contêineres.
// Todo o estado (s) é JSON puro. A máquina montada (m) entra de fora, então trocar uma peça muda as respostas.
import { DISCOS, MODELOS, gpus, rodar } from './regras.js';

// ---- arquivos: mapa de caminho → texto, ou null para pasta
export const pai = p => p.slice(0, p.lastIndexOf('/')) || '/';
export const existe = (s, p) => Object.hasOwn(s.arquivos, p);
export const pasta = (s, p) => s.arquivos[p] === null;
export const filhos = (s, d) => Object.keys(s.arquivos).filter(p => p !== '/' && pai(p) === d).map(p => p.slice(d === '/' ? 1 : d.length + 1)).sort();
export const dentro = (s, d) => Object.keys(s.arquivos).filter(p => p.startsWith(d === '/' ? '/' : d + '/') && p !== '/');
export function caminho(s, p) {
  const partes = [];
  for (const x of (p[0] === '/' ? p : `${s.cwd}/${p}`).split('/')) if (x === '..') partes.pop(); else if (x && x !== '.') partes.push(x);
  return '/' + partes.join('/');
}
export const casa = s => `/${s.distro === 'macos' ? 'Users' : 'home'}/${s.usuario}`;
export function dono(s, p) {
  for (let q = p; ; q = pai(q)) { if (s.donos[q]) return s.donos[q]; if (q === casa(s)) return s.usuario; if (q === '/') return 'root'; }
}
export const modo = (s, p) => s.perm[p] ?? (pasta(s, p) ? '755' : '644');
export const podeMexer = (s, p, root) => root || dono(s, p) === s.usuario || pai(p) === '/tmp';
/** Grava e devolve null, ou devolve a mensagem de erro. */
export function gravar(s, p, texto, root) {
  if (s.soLeitura?.some(d => p === d || p.startsWith(d + '/'))) return 'Read-only file system';
  if (pasta(s, p)) return 'Is a directory';
  if (!pasta(s, pai(p))) return 'No such file or directory';
  if (/^\/(proc|sys|dev)\//.test(p) || !(existe(s, p) ? podeMexer(s, p, root) : root || pai(p) === '/tmp' || dono(s, pai(p)) === s.usuario)) return 'Permission denied';
  if (s.cheio && texto.length > (s.arquivos[p]?.length ?? 0)) return 'No space left on device';
  s.arquivos[p] = texto; delete s.pesos[p];
  return null;
}
export function criarPasta(s, p) { for (let q = p; !existe(s, q); q = pai(q)) s.arquivos[q] = null; }
export function apagar(s, p) { for (const q of [p, ...dentro(s, p)]) { delete s.arquivos[q]; delete s.perm[q]; delete s.donos[q]; delete s.pesos[q]; } }

// ---- distribuições
const RPMFUSION = 'https://mirrors.rpmfusion.org/nonfree/fedora/rpmfusion-nonfree-release-43.noarch.rpm';
export const DISTROS = {
  ubuntu: {
    nome: 'Ubuntu 24.04 LTS', curto: 'Ubuntu', resumo: 'O mais comum em servidores e tutoriais. Instala o driver da NVIDIA com um comando.', nivel: 'Bom para começar',
    versao: '24.04', kernel: '6.8.0-88-generic', ger: 'apt', liga: true, web: '/var/www/html', site: '/etc/nginx/sites-enabled/default', cor: '#e95420',
    nomes: { python: 'python3', boto3: 'python3-boto3', driver: 'nvidia-driver-580', docker: 'docker.io', compose: 'docker-compose-v2', steam: 'steam-installer', ficha: 'neofetch', firewall: 'ufw' },
    logo: ['            .-/+oossssoo+/-.', '        `:+ssssssssssssssssss+:`', '      -+ssssssssssssssssssyyssss+-', '    .ossssssssssssssssss dMMMNy sssso.', '   /sssssssssss hdmmNNmmyNMMMMh ssssss/', '  +sssssssss hm yd MMMMMMMNddddy sssssss+', '  +sssssssss hm yd MMMMMMMNddddy sssssss+', '   /sssssssssss hdmmNNmmyNMMMMh ssssss/', '    .ossssssssssssssssss dMMMNy sssso.', '      -+sssssssssssssssssyyyssss+-', '        `:+ssssssssssssssssss+:`', '            .-/+oossssoo+/-.'],
  },
  debian: {
    nome: 'Debian 13', curto: 'Debian', resumo: 'Muda pouco e quase não quebra. Programas fechados, como o driver da NVIDIA, precisam ser liberados antes.', nivel: 'Estável',
    versao: '13', kernel: '6.12.57+deb13-amd64', ger: 'apt', liga: true, web: '/var/www/html', site: '/etc/nginx/sites-enabled/default', cor: '#d70a53',
    nomes: { python: 'python3', boto3: 'python3-boto3', 'aws-cli': 'awscli', driver: 'nvidia-driver', docker: 'docker.io', compose: 'docker-compose', steam: 'steam-installer', ficha: 'fastfetch', firewall: 'ufw' },
    logo: ['       _,met$$$$$gg.', '    ,g$$$$$$$$$$$$$$$P.', "  ,g$$P\"     \"\"\"Y$$.\".", " ,$$P'              `$$$.", "',$$P       ,ggs.     `$$b:", "`d$$'     ,$P\"'   .    $$$", " $$P      d$'     ,    $$P", " $$:      $$.   -    ,d$$'", " $$;      Y$b._   _,d$P'", ' Y$$.    `.`"Y$$$$P"\'', " `$$b      \"-.__", '  `Y$$b.'],
  },
  fedora: {
    nome: 'Fedora 43', curto: 'Fedora', resumo: 'Programas sempre recentes e firewall ligado de fábrica. Usa dnf, da família do Red Hat das empresas.', nivel: 'Atual',
    versao: '43', kernel: '6.17.7-300.fc43', ger: 'dnf', liga: false, web: '/usr/share/nginx/html', site: '/etc/nginx/nginx.conf', cor: '#3c6eb4', firewalld: true,
    nomes: { python: 'python3', boto3: 'python3-boto3', 'aws-cli': 'awscli2', vim: 'vim-enhanced', driver: 'akmod-nvidia', docker: 'moby-engine', compose: 'docker-compose', steam: 'steam', ficha: 'fastfetch', firewall: 'firewalld', postgresql: 'postgresql-server' },
    logo: ["             .',;::::;,'.", "         .';:cccccccccccc:;,.", '      .;cccccccccccccccccccccc;.', '    .:cccccccccccccccccccccccccc:.', "  .;ccccccccccccc;.:dddl:.;ccccccc;.", " .:ccccccccccccc;OWMKOOXMWd;ccccccc:.", '.:ccccccccccccc;KMMc;cc;xMMc;ccccccc:.', ',cccccccccccccc;MMM.;cc;;WW:;cccccccc,', ':cccccccccccccc;MMM.;cccccccccccccccc:', ':ccccccc;oxOOOo;MMM000k.;cccccccccccc:'],
  },
  arch: {
    nome: 'Arch Linux', curto: 'Arch', resumo: 'Vem quase vazio e você liga cada coisa. O melhor para entender como tudo se encaixa.', nivel: 'Avançado',
    versao: '', kernel: '6.17.9-arch1-1', ger: 'pacman', liga: false, web: '/usr/share/nginx/html', site: '/etc/nginx/nginx.conf', cor: '#1793d1',
    nomes: { boto3: 'python-boto3', 'aws-cli': 'aws-cli-v2', driver: 'nvidia-open', docker: 'docker', compose: 'docker-compose', steam: 'steam', ficha: 'fastfetch', firewall: 'ufw', 'openssh-server': 'openssh' },
    logo: ['                   -`', '                  .o+`', '                 `ooo/', '                `+oooo:', '               `+oooooo:', '               -+oooooo+:', '             `/:-:++oooo+:', '            `/++++/+++++++:', '           `/++++++++++++++:', '          `/+++ooooooooooooo/`', '         ./ooosssso++osssssso+`', '        .oossssso-````/ossssss+`'],
  },
};
/** O Rocky do cluster do zero. Fica fora de DISTROS para não aparecer no instalador dos outros objetivos. */
export const ROCKY = {
  ...DISTROS.fedora, nome: 'Rocky Linux 9.7 (Blue Onyx)', curto: 'Rocky Linux', resumo: 'Uma cópia livre do Red Hat Enterprise Linux. Muda pouco e tem anos de suporte: por isso é tão comum em cluster.', nivel: 'Servidor', versao: '9.7', kernel: '5.14.0-611.5.1.el9_7.x86_64', cor: '#10b981',
  logo: ['        __wgliliiligw_,', '     _williiiiiiliilililw,', '   _%iiiiiilililiiiiiiiiiii_', ' .Qliiiililiiiiiiililililiilm.', ' _iiiiiliiiiiililiiiiiiiiiiliil,', '.lililiiilililiiiilililililiiiii,', '_liiiiiiliiiiiiiliiiiiF{iiiiiilili,', 'jliililiiilililiiili@`  ~ililiiiiiL'],
};
/** O sistema do Mac mini. Fica fora de DISTROS porque não é Linux: não aparece no instalador nem na nuvem. */
export const MACOS = { nome: 'macOS 27', curto: 'macOS', versao: '27.0', kernel: '27.0.0', ger: 'brew', liga: false, web: '/opt/homebrew/var/www', site: '/opt/homebrew/etc/nginx/nginx.conf', cor: '#8e8e93', nomes: { python: 'python3', docker: '--cask docker-desktop', ficha: 'fastfetch' }, logo: [] };
/** Marca e nome do processador, como o sistema mostra. */
export const nomeCpu = m => m.cpu.arm ? m.cpu.nome : (m.cpu.marca === 'Apple' ? '' : (m.cpu.marca ?? 'AMD') + ' ') + m.cpu.nome;
export const linhasCpu = m => m.cpu.linhas ?? m.cpu.nucleos * 2;
export const distro = s => s.distro === 'macos' ? MACOS : s.distro === 'rocky' ? ROCKY : DISTROS[s.distro] ?? DISTROS.ubuntu;
/** Ubuntu e Fedora aparecem como na janela de terminal do desktop; Debian, Arch e a nuvem, como em um login de console. É daí que vem o traço de -bash. */
export const janela = s => !s.vm && ['ubuntu', 'fedora'].includes(s.distro);
export const shell = s => s.distro === 'macos' ? 'zsh' : s.caixa || janela(s) ? 'bash' : '-bash';
/** O que já vem instalado em cada uma. O vi do Debian e do Fedora é uma versão mínima do vim, à parte do pacote. */
const DE_FABRICA = { ubuntu: ['git', 'python', 'vim', 'firewall'], debian: ['python'], fedora: ['python', 'firewall'], arch: [], rocky: ['python', 'firewall'] };
/** Nome do serviço em cada família: o Fedora e o Arch usam o do programa. */
export const unidade = (s, n) => ({ ssh: { fedora: 'sshd', rocky: 'sshd', arch: 'sshd' }, chrony: { rocky: 'chronyd' }, cron: { fedora: 'crond', rocky: 'crond', arch: 'cronie' }, samba: { ubuntu: 'smbd', debian: 'smbd', fedora: 'smb', arch: 'smb' } })[n]?.[s.distro] ?? n;

// ---- pacotes. Chave: nome comum; o nome em cada distribuição sai de `nomes`.
const PAGINA = d => `<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and working on ${d.curto}.</p>\n</body>\n</html>\n`;
const SITE = d => `server {\n    listen 80;\n    server_name _;\n\n    root ${d.web};\n    index index.html${d.ger === 'apt' ? ' index.nginx-debian.html' : ''};\n\n    location / {\n        try_files $uri $uri/ =404;\n    }\n}\n`;
export const PACOTES = {
  nginx: { mb: 1.6, faz(s, d) { criarPasta(s, d.web); criarPasta(s, pai(d.site)); criarPasta(s, '/var/log/nginx'); s.arquivos['/var/log/nginx/access.log'] = ''; s.arquivos['/var/log/nginx/error.log'] = ''; if (d.ger === 'apt') s.arquivos['/etc/nginx/nginx.conf'] = 'user www-data;\nworker_processes auto;\n\nevents {\n    worker_connections 768;\n}\n\nhttp {\n    access_log /var/log/nginx/access.log;\n    include /etc/nginx/sites-enabled/*;\n}\n'; s.arquivos[d.site] = SITE(d); s.arquivos[d.web + (d.ger === 'apt' ? '/index.nginx-debian.html' : '/index.html')] = PAGINA(d); }, servico: 'nginx' },
  postgresql: { mb: 43, faz(s, d) { criarPasta(s, '/var/lib/postgresql'); s.bancoPronto = d.liga; }, servico: 'postgresql' },
  docker: { mb: 78, faz(s) { criarPasta(s, VOLUMES); criarPasta(s, '/etc/docker'); s.docker ??= { imagens: [], caixas: [] }; }, servico: 'docker' },
  samba: { mb: 9, faz(s) { criarPasta(s, '/etc/samba'); if (s.distro !== 'arch') s.arquivos['/etc/samba/smb.conf'] = '[global]\n   workgroup = WORKGROUP\n   server role = standalone server\n   map to guest = bad user\n'; }, servico: 'samba' }, 'nvidia-container-toolkit': { mb: 6 },
  compose: { mb: 14 }, driver: { mb: 410, faz(s) { s.driver = true; } }, steam: { mb: 4 }, mdadm: { mb: 1.2 }, htop: { mb: 0.4 }, tree: { mb: 0.1 }, wget: { mb: 0.3 }, sysbench: { mb: 0.2 }, glmark2: { mb: 9 }, ficha: { mb: 1 }, fail2ban: { mb: 1.1, servico: 'fail2ban' }, firewall: { mb: 0.2 }, 'openssh-server': { mb: 0.6, servico: 'ssh' }, curl: { mb: 0.4 }, nano: { mb: 0.3 }, git: { mb: 7 }, python: { mb: 24 }, vim: { mb: 9 }, zip: { mb: 0.2 }, unzip: { mb: 0.2 }, 'aws-cli': { mb: 55 }, boto3: { mb: 6 }, 'aws-emulator': { mb: 90 },
};
export const nomePacote = (s, k) => distro(s).nomes[k] ?? k;
export const chavePacote = (s, n) => Object.keys(PACOTES).find(k => nomePacote(s, k) === n);
export const tem = (s, k) => s.pacotes.includes(k);
export function instalarPacote(s, k) {
  const d = distro(s), p = PACOTES[k];
  if (tem(s, k)) return;
  s.pacotes.push(k); p.faz?.(s, d);
  if (p.servico && !s.servicos[p.servico]) s.servicos[p.servico] = { on: false, auto: false };
}

// ---- serviços
export const SERVICOS = {
  ssh: { nome: 'OpenBSD Secure Shell server', cmd: '/usr/sbin/sshd -D' }, nginx: { nome: 'A high performance web server and a reverse proxy server', cmd: 'nginx: master process', checar(s) { const novo = s.arquivos[distro(s).site], { porta } = lerSite(s, novo), e = conferirNginx(s) ?? (portas(s, 'nginx').some(p => p.porta === porta) ? `nginx: [emerg] bind() to 0.0.0.0:${porta} failed (98: Address already in use)` : null); s.siteAtivo = e ? null : novo; return e; } },
  postgresql: { nome: 'PostgreSQL RDBMS', cmd: '/usr/lib/postgresql/bin/postgres', checar: s => !s.bancoPronto ? 'Directory "/var/lib/pgsql/data" is missing or empty.' : s.cheio ? 'FATAL:  could not write lock file "postmaster.pid": No space left on device' : null },
  docker: { nome: 'Docker Application Container Engine', cmd: '/usr/bin/dockerd', checar: s => s.cheio ? 'failed to start daemon: mkdir /var/lib/docker/tmp: no space left on device' : null }, ollama: { nome: 'Ollama Service', cmd: '/usr/local/bin/ollama serve' },
  samba: { nome: 'Samba SMB Daemon', cmd: '/usr/sbin/smbd --foreground', checar(s) { const t = s.arquivos['/etc/samba/smb.conf']; s.smbAtivo = t ?? null; return t == null ? 'smb.conf: No such file or directory. Can\'t load /etc/samba/smb.conf - run testparm to debug it' : null; } },
  cron: { nome: 'Regular background program processing daemon', cmd: '/usr/sbin/cron -f' }, firewalld: { nome: 'firewalld - dynamic firewall daemon', cmd: '/usr/sbin/firewalld', checar(s) { s.fw.ativo = true; return null; } }, fail2ban: { nome: 'Fail2Ban Service', cmd: 'fail2ban-server' },
};
export function anotar(s, nome, linha) { (s.diario[nome] ??= []).push(`${new Date().toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(',', '')} ${s.host} ${nome}: ${linha}`); s.diario[nome] = s.diario[nome].slice(-40); }
/** Tenta subir o serviço. Devolve null ou o motivo da falha, que também vai para o diário. */
export function subir(s, m, nome) {
  const x = s.servicos[nome], e = SERVICOS[nome]?.checar?.(s, m) ?? null;
  x.on = !e; x.falha = e;
  anotar(s, nome, e ? e : `Started ${SERVICOS[nome]?.nome ?? nome}.`);
  if (nome === 'docker' && s.docker && !e) { s.docker.nvidia = /nvidia/.test(s.arquivos['/etc/docker/daemon.json'] ?? '') && tem(s, 'nvidia-container-toolkit'); for (const c of s.docker.caixas) c.on ||= c.restart !== 'no' && !(c.parada && c.restart !== 'always') && !c.morre && !(imgDe(c).exige && !c.env[imgDe(c).exige]) && !c.portas.some(([h]) => portas(s).some(p => p.porta === h)); }
  return e;
}
export function descer(s, nome) { const x = s.servicos[nome]; x.on = false; x.falha = null; anotar(s, nome, `Stopped ${SERVICOS[nome]?.nome ?? nome}.`); if (nome === 'ollama') s.carregado = null; if (nome === 'firewalld') s.fw.ativo = false; if (nome === 'docker') for (const c of s.docker?.caixas ?? []) c.on = false; }

// ---- nginx
/** O nginx só enxerga mudanças no arquivo quando sobe ou recarrega; até lá vale a cópia que ele leu. */
export function lerSite(s, bruto = s.siteAtivo ?? s.arquivos[distro(s).site] ?? '') { const t = bruto.replace(/#.*/g, ''); return { porta: +(t.match(/listen\s+(\d+)/)?.[1] ?? 80), raiz: t.match(/root\s+([^;\s]+)/)?.[1] ?? distro(s).web, proxy: t.match(/proxy_pass\s+https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)/)?.[1] }; }
export function conferirNginx(s) {
  const arq = distro(s).site, linhas = (s.arquivos[arq] ?? '').split('\n'); let abertas = 0;
  for (const [i, bruta] of linhas.entries()) {
    const l = bruta.replace(/#.*/, '').trim();
    if (!l) continue;
    abertas += (l.match(/\{/g) ?? []).length - (l.match(/\}/g) ?? []).length;
    if (abertas < 0) return `nginx: [emerg] unexpected "}" in ${arq}:${i + 1}`;
    if (!/[;{}]$/.test(l)) return `nginx: [emerg] directive "${l.split(/\s/)[0]}" is not terminated by ";" in ${arq}:${i + 1}`;
    const d = l.match(/^(\w+)/)?.[1];
    if (d && !['server', 'listen', 'server_name', 'root', 'index', 'location', 'try_files', 'proxy_pass', 'proxy_set_header', 'return', 'client_max_body_size', 'error_page', 'access_log', 'error_log', 'http', 'events', 'user', 'gzip', 'worker_processes', 'include'].includes(d)) return `nginx: [emerg] unknown directive "${d}" in ${arq}:${i + 1}`;
  }
  return abertas > 0 ? `nginx: [emerg] unexpected end of file, expecting "}" in ${arq}:${linhas.length}` : null;
}

// ---- contêineres
const WEB = '/usr/share/nginx/html', DADOS_PG = '/var/lib/postgresql/data', LISTA_PG = DADOS_PG + '/base/bancos';
// grava: o programa cria os próprios arquivos na pasta de dados quando liga. cmd: sem servidor dentro, só um programa que abre e fecha.
export const IMAGENS = {
  'hello-world': { mb: 0.01, some: true }, nginx: { mb: 192, porta: 80, app: 'nginx', tem: ['nginx', 'curl'], arquivos: { [WEB + '/index.html']: PAGINA({ curto: 'Docker' }), [WEB + '/50x.html']: '<h1>An error occurred.</h1>\n', '/etc/nginx/conf.d/default.conf': `server {\n    listen       80;\n    server_name  localhost;\n\n    location / {\n        root   ${WEB};\n        index  index.html index.htm;\n    }\n}\n` } },
  postgres: { mb: 438, porta: 5432, exige: 'POSTGRES_PASSWORD', tem: ['postgresql'], grava: true, arquivos: { [DADOS_PG + '/PG_VERSION']: '17\n' } }, redis: { mb: 117, porta: 6379 },
  nextcloud: { mb: 1310, porta: 80, app: 'nextcloud', tem: ['curl'], cwd: '/var/www/html', grava: true, arquivos: { '/var/www/html/config/config.php': "<?php\n$CONFIG = array ('installed' => true);\n", '/var/www/html/data/admin/files/Documentos/Bem-vindo.md': '# Bem-vindo\n' } },
  'ollama/ollama': { mb: 3300, porta: 11434, tem: ['ollama'], arquivos: { '/root/.ollama/id_ed25519.pub': 'ssh-ed25519 AAAA\n' }, grava: true }, 'ghcr.io/open-webui/open-webui': { mb: 3900, porta: 8080, app: 'chat', tem: ['python', 'curl'], cwd: '/app/backend' },
  'louislam/uptime-kuma': { mb: 455, porta: 3001, app: 'monitor', grava: true, arquivos: { '/app/data/kuma.db': '' } }, 'grafana/grafana': { mb: 486, porta: 3000, app: 'grafana', arquivos: { '/var/lib/grafana/grafana.db': '' } }, 'portainer/portainer-ce': { mb: 268, porta: 9000, app: 'portainer' },
  'vaultwarden/server': { mb: 220, porta: 80, app: 'senhas', grava: true, arquivos: { '/data/db.sqlite3': '' } }, 'jellyfin/jellyfin': { mb: 1200, porta: 8096, app: 'filmes', grava: true, arquivos: { '/config/config/system.xml': '<ServerConfiguration />\n' } },
  debian: { mb: 120, cmd: ['bash'] }, ubuntu: { mb: 78, cmd: ['bash'], distro: 'ubuntu' }, python: { mb: 1120, cmd: ['python3'], tem: ['python', 'git', 'curl'] },
};
/** Imagem pelo nome: as que o usuário construiu vêm primeiro, com o que herdaram da imagem de partida. */
export function imagem(n, s) {
  const dela = s?.docker?.proprias, p = n.replace(/:latest$/, ''); if (dela && Object.hasOwn(dela, p)) return { nome: p, ...IMAGENS[dela[p].base], ...dela[p] };
  const base = n.replace(/^docker\.io\/(library\/)?/, '').replace(/:[^/:]+$/, ''); return Object.hasOwn(IMAGENS, base) ? { nome: base, ...IMAGENS[base] } : null;
}
export const imgDe = k => IMAGENS[k.base ?? k.imagem];

// O que o contêiner enxerga: os arquivos da imagem, o que ele mudou por cima, e os volumes, que são pastas do servidor.
export const VOLUMES = '/var/lib/docker/volumes';
export const origem = h => h[0] === '/' ? h : `${VOLUMES}/${h}/_data`;
export function arvore(k) {
  const img = imgDe(k), d = DISTROS[img.distro ?? 'debian'], t = { arquivos: { '/': null } };
  for (const p of ['/etc', '/home', '/opt', '/root', '/srv', '/tmp', '/usr/bin', '/usr/local/bin', '/var/lib', '/var/log', '/dev']) criarPasta(t, p);
  Object.assign(t.arquivos, { '/dev/null': '', '/etc/hostname': k.id + '\n', '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n', '/etc/os-release': `PRETTY_NAME="${d.nome}"\nNAME="${d.curto}"\nVERSION_ID="${d.versao}"\n` });
  for (const [p, x] of [...Object.entries(img.arquivos ?? {}), ...Object.entries(k.arquivos ?? {})]) { criarPasta(t, pai(p)); t.arquivos[p] = x; }
  for (const p of k.apagados ?? []) delete t.arquivos[p];
  return t.arquivos;
}
/** Um Linux mínimo com os olhos do contêiner. Os comandos rodam nele como em qualquer outro. */
export function porDentro(s, k) {
  const img = imgDe(k), t = { ...PADRAO, ...VAZIOS(), caixa: k.nome, semGpu: !k.gpu, kernel: s.distro === 'macos' ? '6.12.54-linuxkit' : distro(s).kernel, arm: s.distro === 'macos', distro: img.distro ?? 'debian', usuario: 'root', host: k.id, root: true, cwd: k.cwd ?? img.cwd ?? '/', apt: !!k.apt, vars: { ...k.env }, visto: s.visto, modelos: s.modelos, carregado: s.carregado,
    driverAtivo: k.gpu && s.driverAtivo, pacotes: [...(img.tem ?? []), ...(k.pacotes ?? []), ...(k.gpu && s.driverAtivo ? ['driver'] : [])], servicos: { ...(img.tem?.includes('postgresql') ? { postgresql: { on: k.on } } : {}), ...(img.tem?.includes('ollama') ? { ollama: { on: k.on } } : {}) }, arquivos: arvore(k), soLeitura: k.volumes.filter(v => v[2]).map(v => v[1]) };
  for (const [h, d] of k.volumes) {
    const p = origem(h); criarPasta(t, pai(d)); for (const q of dentro(t, d)) delete t.arquivos[q];
    for (const q of [p, ...dentro(s, p)]) { t.arquivos[d + q.slice(p.length)] = s.arquivos[q] ?? null; if (s.perm[q]) t.perm[d + q.slice(p.length)] = s.perm[q]; }
  }
  criarPasta(t, t.cwd);
  if (img.exige) t.bancos = t.arquivos[LISTA_PG]?.split('\n') ?? ['postgres', ...(k.env.POSTGRES_DB ? [k.env.POSTGRES_DB] : [])];
  return t;
}
/** Guarda o que mudou: nos volumes, vai para o servidor; no resto, fica no contêiner e some com ele. */
export function devolver(s, k, t) {
  if (t.bancos?.length > 1) { criarPasta(t, pai(LISTA_PG)); t.arquivos[LISTA_PG] = t.bancos.join('\n'); }
  const base = arvore({ ...k, arquivos: {}, apagados: [] }), vols = k.volumes.map(([h, d]) => [origem(h), d]), noVolume = p => vols.some(([, d]) => p === d || p.startsWith(d + '/'));
  k.arquivos = Object.fromEntries(Object.entries(t.arquivos).filter(([p, x]) => !noVolume(p) && (!Object.hasOwn(base, p) || base[p] !== x)));
  k.apagados = Object.keys(base).filter(p => !noVolume(p) && !Object.hasOwn(t.arquivos, p));
  for (const [i, [h, d]] of vols.entries()) if (!k.volumes[i][2]) {
    for (const p of dentro(s, h)) if (!Object.hasOwn(t.arquivos, d + p.slice(h.length))) delete s.arquivos[p];
    for (const p of [d, ...dentro(t, d)]) if (Object.hasOwn(t.arquivos, p)) { s.arquivos[h + p.slice(d.length)] = t.arquivos[p]; if (t.perm[p]) s.perm[h + p.slice(d.length)] = t.perm[p]; }
  }
  const tem = imgDe(k).tem ?? []; k.pacotes = t.pacotes.filter(p => p !== 'driver' && !tem.includes(p)); k.apt = t.apt; s.modelos = t.modelos; s.carregado = t.carregado; if (t.chat) s.chat = t.chat;
}
/** Contêiner que usa banco em outro: null se está tudo certo, ou por que ele não conecta. */
export function bancoDaCaixa(s, k) {
  const h = k.env.POSTGRES_HOST; if (!h || (k.base ?? k.imagem) !== 'nextcloud') return null;
  if (['localhost', '127.0.0.1'].includes(h)) return `connection to server at "${h}" (127.0.0.1), port 5432 failed: Connection refused`;
  const b = s.docker.caixas.find(x => x.imagem === 'postgres' && ((k.projeto && x.projeto === k.projeto && x.servico === h) || (k.rede && x.rede === k.rede && x.nome === h)));
  return !b?.on ? `could not translate host name "${h}" to address: Name or service not known` : (b.env.POSTGRES_PASSWORD ?? '') !== (k.env.POSTGRES_PASSWORD ?? '') ? `connection to server at "${h}", port 5432 failed: FATAL:  password authentication failed for user "${k.env.POSTGRES_USER ?? 'postgres'}"` : null;
}
export const caixaOllama = s => s.servicos.docker?.on ? s.docker.caixas.find(k => k.on && k.imagem === 'ollama/ollama') : undefined;
/** shortcut: os modelos são uma lista só, do servidor inteiro. Se um dia houver dois Ollamas com volumes diferentes, guardar a lista em cada volume. */
export function semVolumeOllama(s, k) { if (k.imagem !== 'ollama/ollama') return; s.carregado = null; if (!k.volumes.length && !tem(s, 'ollama')) s.modelos = []; }
export const codigo = t => { let h = 2166136261; let r = ''; for (let k = 0; r.length < 12; k++) { for (const c of t + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; r += h.toString(16).padStart(8, '0'); } return r.slice(0, 12); };

// ---- rede
/** Quem está escutando em cada porta. */
export function portas(s, menos) {
  const p = [], on = n => n !== menos && s.servicos[n]?.on;
  if (on('ssh')) p.push({ porta: 22, proc: 'sshd', geral: true });
  if (on('nginx')) p.push({ porta: lerSite(s).porta, proc: 'nginx', geral: true });
  if (on('postgresql')) p.push({ porta: 5432, proc: 'postgres' });
  if (on('ollama')) p.push({ porta: 11434, proc: 'ollama' });
  if (on('docker')) for (const c of s.docker.caixas) if (c.on) for (const [h, dentro] of c.portas) p.push({ porta: h, proc: 'docker-proxy', geral: true, caixa: c, dentro });
  if (on('samba')) p.push({ porta: 445, proc: 'smbd', geral: true });
  for (const x of s.processos) if (x.aws) { p.push({ porta: x.porta, proc: 'aws-emulator' }); for (const f of Object.values(x.aws.funcoes)) if (f.url) p.push({ porta: f.url.porta, proc: 'aws-emulator', funcao: f.FunctionName }); } else if (x.porta) p.push({ porta: x.porta, proc: x.app ? 'open-webui' : 'python3', geral: true, raiz: x.raiz, app: x.app });
  if (s.cluster) p.push(...(s.servicos.k3s?.on ? s.cluster.portas : []), ...s.cluster.servindo);
  return p;
}
export const ipDe = s => s.ip ?? (s.vm ? '203.0.113.25' : '192.168.0.50');
/** python3 -m http.server */
function servirPasta(s, raiz, rota) {
  let q = caminho(s, `${raiz}/${rota}`); if (pasta(s, q) && existe(s, `${q}/index.html`)) q += '/index.html';
  if (!existe(s, q) || !q.startsWith(raiz)) return { status: 404, html: '<!DOCTYPE HTML>\n<html lang="en">\n<head><title>Error response</title></head>\n<body>\n<h1>Error response</h1>\n<p>Error code: 404</p>\n<p>Message: File not found.</p>\n</body>\n</html>\n' };
  return { status: 200, html: s.arquivos[q] ?? `<!DOCTYPE HTML>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Directory listing for /${rota}</title>\n</head>\n<body>\n<h1>Directory listing for /${rota}</h1>\n<hr>\n<ul>\n${filhos(s, q).map(n => n + (pasta(s, `${q}/${n}`) ? '/' : '')).map(n => `<li><a href="${n}">${n}</a></li>`).join('\n')}\n</ul>\n<hr>\n</body>\n</html>\n` };
}
const ERRO_NGINX = (status, nome) => ({ status, html: `<html>\n<head><title>${status} ${nome}</title></head>\n<body>\n<center><h1>${status} ${nome}</h1></center>\n<hr><center>nginx</center>\n</body>\n</html>\n` });
/** Pedido que chega a um contêiner. corta: a porta publicada leva a uma porta em que ninguém atende lá dentro. */
function responderCaixa(s, { caixa: k, dentro: porta }, rota) {
  const img = imgDe(k), nota = r => { k.logs = [...k.logs, `172.17.0.1 - - "GET /${rota} HTTP/1.1" ${r.status}`].slice(-60); return r; };
  if (porta !== (k.serve?.porta ?? img.porta)) return { status: 0, corta: true };
  if (k.serve) return nota(servirPasta(porDentro(s, k), k.serve.raiz, rota));
  if (img.app === 'nginx') {
    const t = porDentro(s, k); let q = caminho(t, `${WEB}/${rota}`); if (pasta(t, q) && existe(t, q + '/index.html')) q += '/index.html';
    return nota(!existe(t, q) ? ERRO_NGINX(404, 'Not Found') : pasta(t, q) || +modo(t, q).at(-1) < 4 ? ERRO_NGINX(403, 'Forbidden') : { status: 200, html: t.arquivos[q] });
  }
  if (k.imagem === 'ollama/ollama') return { status: 200, html: 'Ollama is running' };
  if (bancoDaCaixa(s, k)) return nota({ status: 500, html: '<!DOCTYPE html>\n<html><head><title>Erro interno</title></head><body><h1>Internal Server Error</h1><p>The server was unable to complete your request. More details can be found in the server log.</p></body></html>\n' });
  return img.app ? { status: 200, app: img.app, html: `<!DOCTYPE html>\n<html><head><title>${img.app}</title></head><body><h1>${k.nome}</h1></body></html>\n` } : { status: 0 };
}
/** Quem executa uma função da AWS simulada. O aws.js se registra aqui, porque ele já importa este arquivo. */
let pedirFuncao = null;
export const aoPedirFuncao = f => { pedirFuncao = f; };
/** Resposta de uma porta desta máquina: null se ninguém escuta. */
export function responder(s, porta, rota = '', pedido) {
  const p = portas(s).find(x => x.porta === porta);
  if (!p) return null;
  if (p.funcao) return pedirFuncao(s, p.funcao, rota, pedido);
  if (p.respostas) return p.respostas.length ? { status: 200, html: p.respostas[(s.cluster.giro = (s.cluster.giro ?? 0) + 1) % p.respostas.length] } : { status: 0, vazia: true };
  rota = rota.replace(/^\/+|[?#].*$/g, ''); try { rota = decodeURIComponent(rota); } catch { /* % solto no endereço: fica como veio */ }
  if (p.caixa) return responderCaixa(s, p, rota);
  if (p.app) return { status: 200, app: p.app, html: `<!DOCTYPE html>\n<html><head><title>${p.app}</title></head><body></body></html>\n` };
  if (p.proc === 'ollama') return { status: 200, html: 'Ollama is running' };
  if (p.raiz) return servirPasta(s, p.raiz, rota);
  if (p.proc !== 'nginx') return { status: 0 };
  const site = lerSite(s), registrar = r => { const log = '/var/log/nginx/access.log'; if (existe(s, log) && !s.cheio) s.arquivos[log] = (s.arquivos[log] + `192.168.0.10 - - "GET /${rota} HTTP/1.1" ${r.status}\n`).slice(-4000); return r; };
  const erro = (status, nome) => registrar(ERRO_NGINX(status, nome));
  if (site.proxy) { const r = responder(s, +site.proxy, rota); return r?.status ? registrar(r) : erro(502, 'Bad Gateway'); }
  let q = caminho(s, `${site.raiz}/${rota}`);
  if (pasta(s, q)) q = ['index.html', 'index.nginx-debian.html'].map(n => `${q}/${n}`).find(x => existe(s, x)) ?? q;
  if (!existe(s, q)) return erro(404, 'Not Found');
  const fechado = [q, pai(q)].some(x => +modo(s, x).at(-1) < 4) || pasta(s, q);
  if (fechado) { s.arquivos['/var/log/nginx/error.log'] = ((s.arquivos['/var/log/nginx/error.log'] ?? '') + `[error] open() "${q}" failed (13: Permission denied), client: 192.168.0.10, request: "GET /${rota} HTTP/1.1"\n`).slice(-4000); return erro(403, 'Forbidden'); }
  return registrar({ status: 200, html: s.arquivos[q] });
}
/** Acesso vindo de outro computador: passa pelo grupo de segurança da nuvem e pelo firewall. */
export function acessar(s, endereco) {
  const smb = endereco.trim().match(/^smb:\/\/([^/]+)\/?([^/]*)/); if (smb) return abrirPasta(s, smb[1], smb[2]);
  const [, host, porta = '80', rota = ''] = endereco.trim().match(/^(?:https?:\/\/)?([^/:\s]+)(?::(\d+))?(?:\/(.*))?$/) ?? [];
  if (!host) return { erro: 'Endereço inválido.' };
  const aqui = ['localhost', '127.0.0.1'].includes(host);
  if (aqui && !s.local) return { erro: 'Recusado. localhost é sempre a própria máquina, e este navegador está no seu notebook. Use o endereço do servidor.' };
  if (!aqui && ![ipDe(s), s.host, s.host + '.local'].includes(host)) return { erro: 'Não encontrado. Este navegador só enxerga o seu servidor: ' + ipDe(s) };
  if (s.vm && !s.grupo.includes(+porta)) return { erro: `Tempo esgotado. O grupo de segurança da nuvem não libera a porta ${porta}.` };
  if (s.fw.ativo && !s.fw.portas.includes(+porta) && !portas(s).some(p => p.porta === +porta && p.caixa)) return { erro: `Tempo esgotado. O firewall do servidor não libera a porta ${porta}.` };
  const alvo = portas(s).find(p => p.porta === +porta);
  if (!alvo) return { erro: `Conexão recusada. Nenhum programa escuta na porta ${porta}.` };
  if (!alvo.geral && !aqui) return { erro: `Conexão recusada. O ${alvo.proc} só atende pedidos feitos de dentro do próprio servidor.` };
  const r = responder(s, +porta, rota);
  return r.status ? r : r.vazia ? { erro: `Conexão recusada. O Kubernetes abriu a porta ${porta}, mas nenhuma cópia do programa está pronta para atender.` } : r.corta ? { erro: `Conexão encerrada. A porta ${porta} leva à porta ${alvo.dentro} do contêiner ${alvo.caixa.nome}, e lá dentro ninguém atende nela.` } : { erro: `A porta ${porta} está aberta, mas não fala HTTP. É do ${alvo.proc}.` };
}

/** Pastas do smb.conf: { nome: { path, le } }. le: só leitura, que é o normal do Samba. */
export function compartilhadas(t) {
  const r = {}; let x = null;
  for (const l of t.split('\n').map(y => y.replace(/[#;].*/, '').trim())) { const n = l.match(/^\[(.+)\]$/)?.[1], [, k, v] = l.match(/^([^=]+?)\s*=\s*(.*)$/) ?? []; if (n) x = ['global', 'homes', 'printers', 'print$'].includes(n) ? {} : r[n] = { le: true }; else if (x && k === 'path') x.path = v.replace(/(.)\/$/, '$1'); else if (x && k === 'read only') x.le = /yes|true|1/i.test(v); else if (x && /^write?able$/.test(k)) x.le = !/yes|true|1/i.test(v); }
  return r;
}
function abrirPasta(s, host, nome) {
  if (![ipDe(s), s.host, s.host + '.local'].includes(host)) return { erro: 'Não encontrado. Este navegador só enxerga o seu servidor: ' + ipDe(s) };
  if ((s.vm && !s.grupo.includes(445)) || (s.fw.ativo && !s.fw.portas.includes(445))) return { erro: 'Tempo esgotado. O firewall do servidor não libera a porta 445, que é a do Samba.' };
  if (!s.servicos.samba?.on) return { erro: 'Conexão recusada. O Samba não está no ar.' };
  const l = compartilhadas(s.smbAtivo ?? ''), x = Object.hasOwn(l, nome) ? l[nome] : null;
  if (!x) return { erro: `A pasta "${nome}" não está compartilhada. ${Object.keys(l).length ? 'Compartilhadas agora: ' + Object.keys(l).join(', ') : 'O Samba ainda não compartilha nenhuma'}. Depois de mudar o smb.conf, é preciso reiniciar o serviço.` };
  if (!s.senhasSmb?.includes(s.usuario)) return { erro: `Senha recusada. O Samba tem senhas próprias: crie a de ${s.usuario} com sudo smbpasswd -a ${s.usuario}.` };
  if (!pasta(s, x.path ?? '')) return { erro: `O servidor não achou a pasta ${x.path ?? ''}.` };
  return { status: 200, app: 'pasta', html: '', dir: x.path, nome, trava: x.le ? 'O smb.conf diz read only.' : dono(s, x.path) !== s.usuario ? `A pasta é do ${dono(s, x.path)}, e você entrou como ${s.usuario}.` : null };
}

// ---- discos
export function discos(m) {
  let n = 0;
  return DISCOS.filter(d => m[d]).map(slot => ({ slot, disco: m[slot], dev: m.vm ? '/dev/vda' : m.placa?.mac ? '/dev/disk' : m[slot].m2 ? '/dev/nvme0n1' : '/dev/sd' + 'abc'[n++] }));
}
export const parte = (dev, n) => dev + (/\d$/.test(dev) ? 'p' : '') + n;
export const totalGB = m => m.disco.tb * 916;
export const achar = nome => Object.values(MODELOS).find(x => x.tag === nome || x.tag.split(':')[0] === nome);
export const usadoGB = s => 7.4 + s.modelos.reduce((t, x) => t + achar(x).arquivo, 0) + (s.docker?.imagens ?? []).reduce((t, x) => t + (imagem(x, s)?.mb ?? 0) / 1000, 0) + s.pacotes.reduce((t, k) => t + (PACOTES[k]?.mb ?? 0) * 3 / 1000, 0) + Object.entries(s.pesos).reduce((t, [p, gb]) => t + (Object.keys(s.montagens).some(d => p.startsWith(d + '/')) ? 0 : gb), 0);
export const conferirEspaco = (s, m) => { s.cheio = usadoGB(s) >= totalGB(m) * 0.95; };
export const raidVivo = (s, m) => s.raid ? s.raid.slots.map(x => !!m[x] && !s.raid.fora.includes(x)) : [];
export function montar(s, m, dev, dir) {
  if (dev === '/dev/md0' ? !raidVivo(s, m).some(Boolean) : !discos(m).some(d => d.dev === dev)) return `mount: ${dir}: special device ${dev} does not exist.`;
  if (!pasta(s, dir)) return `mount: ${dir}: mount point does not exist.`;
  if (!s.formatados.includes(dev)) return `mount: ${dir}: wrong fs type, bad option, bad superblock on ${dev}, missing codepage or helper program, or other error.`;
  if (s.montagens[dir]) return `mount: ${dir}: ${dev} already mounted on ${dir}.`;
  s.montagens[dir] = dev;
  for (const [p, t] of Object.entries(s.volumes[dev] ?? {})) s.arquivos[dir + p] = t;
  return null;
}
export function desmontar(s, dir) {
  const dev = s.montagens[dir]; if (!dev) return false;
  s.volumes[dev] = Object.fromEntries(dentro(s, dir).map(p => [p.slice(dir.length), s.arquivos[p]]));
  for (const p of dentro(s, dir)) delete s.arquivos[p];
  delete s.montagens[dir]; return true;
}
export const fstab = s => (s.arquivos['/etc/fstab'] ?? '').split('\n').map(l => l.replace(/#.*/, '').trim().split(/\s+/)).filter(c => c.length >= 4 && c[1] !== '/' && c[0].startsWith('/dev/'));

// ---- IA e vídeo
const semVideo = ({ gpu1, gpu2, ...r }) => r;
/** Placas que o sistema consegue usar: AMD funciona com o kernel, NVIDIA precisa do driver carregado. */
export const placasAtivas = (s, m) => gpus(m).filter(g => g.amd || s.driverAtivo);
/** As que chegam ao modelo: o Ollama em contêiner só vê a placa que o docker run entregou. */
export const placasDaIA = (s, m) => s.semGpu || (!s.servicos.ollama?.on && caixaOllama(s) && !caixaOllama(s).gpu) ? [] : placasAtivas(s, m);
export const medir = (s, m, modelo) => { if (m.placa?.mac) return rodar(s.semGpu || (!s.servicos.ollama?.on && caixaOllama(s)) ? { ...m, semMetal: true, ram: { ...m.ram, gb: m.ram.gb / 2 } } : m, modelo); const p = placasDaIA(s, m); return rodar({ ...semVideo(m), ...(p[0] ? { gpu1: p[0] } : {}), ...(p[1] ? { gpu2: p[1] } : {}) }, modelo); };
export const nomeGpu = g => g.amd ? 'AMD Radeon ' + g.nome : 'NVIDIA ' + (g.pro ? '' : 'GeForce ') + g.nome.replace(' (usada)', '');

// ---- criação e partida
const PADRAO = { versao: 3, py: null, distro: 'ubuntu', apt: false, driver: false, driverAtivo: false, bancoPronto: true, raid: null, chat: null, carregado: null, docker: null, grupoDocker: false, dentro: null, siteAtivo: null, vm: false, fora: false, cheio: false, root: false, cod: 0 };
const VAZIOS = () => ({ pacotes: [], servicos: {}, modelos: [], visto: {}, historico: [], perm: {}, donos: {}, pesos: {}, vars: {}, funcoes: {}, diario: {}, montagens: {}, formatados: [], volumes: {}, processos: [], grupo: [], fw: { ativo: false, portas: [], perm: [] } });
const EXTRAS = d => distro({ distro: d }).ger === 'apt' ? ['/etc/apt/sources.list.d', '/usr/share/keyrings'] : distro({ distro: d }).ger === 'dnf' ? ['/etc/yum.repos.d'] : [];
export function novoLinux({ usuario, host, ssh = true, disco, distro: qual = 'ubuntu', vm = false, grupo = [] }, m) {
  const s = { ...PADRAO, ...VAZIOS(), ...(m.cpu?.arm ? { arm: true } : {}), usuario, host, disco, distro: qual, vm, grupo, cwd: `/home/${usuario}`, arquivos: { '/': null } }, d = distro({ distro: qual });
  for (const p of ['/etc', '/home', `/home/${usuario}`, '/tmp', '/usr/share', '/var/log', '/var/lib', '/srv', '/opt', '/mnt', '/root', '/boot', '/usr/local/bin', '/proc', '/dev', '/var/spool/cron/crontabs', ...EXTRAS(qual)]) criarPasta(s, p);
  Object.assign(s.arquivos, {
    '/etc/hostname': host + '\n', '/etc/hosts': `127.0.0.1 localhost\n127.0.1.1 ${host}\n`, '/etc/os-release': `PRETTY_NAME="${d.nome}"\nNAME="${d.curto}"\nID=${qual}\n${d.versao ? `VERSION_ID="${d.versao}"\n` : ''}`,
    '/etc/fstab': `# <dispositivo> <pasta> <tipo> <opções> <dump> <pass>\n${parte(discos(m)[0].dev, 2)} / ext4 defaults 0 1\n`, [`/home/${usuario}/.bashrc`]: '# configurações do seu terminal\n', '/var/log/syslog': `${host} kernel: Linux version ${d.kernel}\n${host} systemd[1]: Startup finished.\n`,
    '/etc/passwd': `root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n${usuario}:x:1000:1000::/home/${usuario}:/bin/bash\n`, '/etc/group': `root:x:0:\nsudo:x:27:${usuario}\n${usuario}:x:1000:\n`,
    '/proc/cpuinfo': '', '/proc/meminfo': '', '/proc/mdstat': '', '/proc/loadavg': '', '/proc/version': '', '/dev/null': '',
    ...(qual === 'arch' ? { '/etc/pacman.conf': '[options]\nHoldPkg = pacman glibc\nArchitecture = auto\n\n[core]\nInclude = /etc/pacman.d/mirrorlist\n\n[extra]\nInclude = /etc/pacman.d/mirrorlist\n\n#[multilib]\n#Include = /etc/pacman.d/mirrorlist\n' } : {}),
    ...(qual === 'debian' ? { '/etc/apt/sources.list': 'deb http://deb.debian.org/debian trixie main non-free-firmware\ndeb http://security.debian.org/debian-security trixie-security main non-free-firmware\n' } : {}),
  });
  s.perm['/root'] = '700';
  s.pacotes = ['curl', 'nano', ...(ssh ? ['openssh-server'] : []), ...DE_FABRICA[qual]];
  s.servicos = { ...(ssh ? { ssh: { on: true, auto: true } } : {}), cron: { on: true, auto: true } };
  if (qual === 'rocky') Object.assign(s.servicos, { chrony: { on: true, auto: true }, firewalld: { on: true, auto: true } });
  if (d.firewalld) s.fw = { ativo: true, portas: [22], perm: [22] };
  return s;
}
/** Completa um estado salvo por uma versão anterior do jogo. */
export function atualizar(s) {
  if (s.versao === 3) return s;
  const n = { ...PADRAO, ...VAZIOS(), ...s, versao: 3 };
  if (n.docker) for (const p of [VOLUMES, '/etc/docker', ...n.docker.caixas.flatMap(k => k.volumes.map(v => origem(v[0])))]) criarPasta(n, p);
  for (const p of EXTRAS(n.distro)) criarPasta(n, p);
  if (s.versao === 2) { n.pacotes = [...new Set([...s.pacotes, ...DE_FABRICA[s.distro]])]; return n; }
  n.servicos = { cron: { on: true, auto: true }, ...Object.fromEntries(Object.entries(s.servicos).map(([k, v]) => [k, typeof v === 'object' ? v : { on: v, auto: true }])) };
  n.pacotes = [...new Set([...s.pacotes.map(p => /^nvidia/.test(p) ? 'driver' : p), 'git', 'python', 'vim'])];
  for (const p of ['/srv', '/opt', '/mnt', '/root', '/boot', '/var/lib', '/usr/local/bin', '/proc', '/dev', '/var/spool/cron/crontabs']) criarPasta(n, p);
  Object.assign(n.arquivos, { '/proc/cpuinfo': '', '/proc/meminfo': '', '/proc/mdstat': '', '/proc/loadavg': '', '/proc/version': '', '/dev/null': '' });
  if (n.pacotes.includes('nginx')) { criarPasta(n, '/etc/nginx/sites-enabled'); criarPasta(n, '/var/log/nginx'); n.arquivos['/etc/nginx/sites-enabled/default'] ??= SITE(DISTROS.ubuntu); n.arquivos['/var/log/nginx/access.log'] ??= ''; }
  return n;
}
/** Liga a máquina: monta o que está no fstab e sobe os serviços marcados para iniciar. */
export function iniciar(s0, m) {
  const s = structuredClone(s0);
  Object.assign(s, { cwd: casa(s), chat: null, py: null, dentro: null, no: null, processos: s.processos.filter(x => !x.porta), carregado: null, driverAtivo: s.driver, vars: {}, funcoes: {}, root: false, cod: 0, siteAtivo: null, fora: s.vm });
  for (const p of Object.keys(s.arquivos)) if (p.startsWith('/dev/') && p !== '/dev/null') delete s.arquivos[p];
  for (const d of discos(m)) { s.arquivos[d.dev] = ''; if (d.slot === 'disco') for (const n of [1, 2]) s.arquivos[parte(d.dev, n)] = ''; }
  if (s.cluster) Object.assign(s.cluster, { servindo: [], ray: [], fila: [] });
  if (s.raid) { for (const x of s.raid.slots) if (!m[x] && !s.raid.fora.includes(x)) s.raid.fora.push(x); s.arquivos['/dev/md0'] = ''; }
  for (const [, k, v] of (s.arquivos[casa(s) + (s.distro === 'macos' ? '/.zprofile' : '/.bashrc')] ?? '').replace('eval "$(/opt/homebrew/bin/brew shellenv)"', 'export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin').matchAll(/^export (\w+)=["']?([^"'\n]*)/gm)) s.vars[k] = v.replace(/^(~|\$HOME)(?=\/|$)/, casa(s)); // shortcut: do .bashrc só valem as linhas export; interpretar o arquivo inteiro se alguém puser funções nele
  if (s.fw.perm.length) s.fw.portas = [...s.fw.perm];
  if (s.grupoDocker) s.grupoDocker = 'ativo';
  for (const d of Object.keys(s.montagens)) desmontar(s, d);
  for (const [dev, dir] of fstab(s)) montar(s, m, dev, dir);
  for (const c of s.docker?.caixas ?? []) c.on = false;
  conferirEspaco(s, m);
  for (const x of Object.values(s.servicos)) x.on = false;
  for (const [n, x] of Object.entries(s.servicos)) if (x.auto) subir(s, m, n);
  return s;
}
export const PACOTE_EXTERNO = { [RPMFUSION]: 'rpmfusion' };
export const LINK_RPMFUSION = RPMFUSION;
