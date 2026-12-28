// Linux simulado: recebe o estado, a linha digitada e a máquina, e devolve { s, saida, acao, mais }.
// Não toca no DOM. `mais` diz que o comando continua na próxima linha (aspas ou if aberto).
import { gpus } from './regras.js';
import * as S from './sistema.js';
import { ErroShell, Incompleto, interprete } from './shell.js';
import { ARQUIVOS, erro, tabela } from './arquivos.js';
import { git } from './git.js';
import { MANUAL_MAC, ehMac, noMac, temNoMac } from './mac.js';
import { PrecisaEntrada, linhaSessao, python3 } from './python.js';
import { NUVEM, boto, completarAws } from './awscli.js';
import { SISTEMA, conversar, gerar, instalaCom, ler, naoExiste, pesoFixo } from './comandos.js';

import { CLUSTER, MANUAL_CLUSTER, SO_CLUSTER, andar, dentroDoNo } from './cluster.js';

export { iniciar, novoLinux, atualizar, gravar } from './sistema.js';
export { novoMac } from './mac.js';

// nome: [o que faz, exemplo]. É o help, o man e o --help.
const MANUAL = {
  'Andar e mexer em arquivos': { pwd: ['mostra a pasta em que você está', 'pwd'], ls: ['lista o que tem na pasta. -l mostra detalhes, -a os ocultos', 'ls -la /etc'], cd: ['entra em uma pasta. cd .. volta uma, cd sozinho vai para a sua', 'cd /var/log'], cat: ['mostra um arquivo inteiro', 'cat /etc/os-release'], less: ['mostra um arquivo longo', 'less /var/log/syslog'], head: ['mostra o começo', 'head -n 5 arquivo'], tail: ['mostra o fim', 'tail -n 20 /var/log/nginx/error.log'], mkdir: ['cria pasta. -p cria as do meio', 'mkdir -p site/imagens'], touch: ['cria um arquivo vazio', 'touch notas.txt'], cp: ['copia. -r copia pastas', 'cp -r site copia'], mv: ['move ou muda o nome', 'mv antigo.txt novo.txt'], rm: ['apaga, sem lixeira. -r apaga pastas', 'rm -r pasta'], nano: ['editor de texto simples', 'nano notas.txt'], vim: ['editor com modos: i escreve, Esc volta, :wq salva e sai', 'vim notas.txt'], find: ['procura arquivos', 'find /var -size +100M'], tree: ['desenha a árvore de pastas', 'tree -L 2'], tar: ['junta e compacta. c cria, x abre', 'tar -czf copia.tar.gz pasta'], rsync: ['copia só o que mudou', 'rsync -av site/ /mnt/copia/'], du: ['mede o tamanho de pastas', 'du -sh /var/*'], stat: ['mostra os detalhes de um arquivo', 'stat notas.txt'] },
  'Permissões e administração': { sudo: ['roda um comando como administrador', 'sudo apt update'], chmod: ['muda permissões', 'chmod +x script.sh'], chown: ['muda o dono', 'sudo chown -R $USER pasta'], id: ['mostra o seu usuário e grupos', 'id'], usermod: ['coloca o usuário em um grupo', 'sudo usermod -aG docker $USER'], crontab: ['agenda comandos', 'crontab -l'], reboot: ['reinicia', 'sudo reboot'], poweroff: ['desliga', 'sudo poweroff'] },
  'Texto e canos': { grep: ['procura um texto. -r em pastas, -i ignora maiúsculas', 'grep -rn listen /etc/nginx'], sort: ['ordena linhas', 'sort -k5 -h lista.txt'], uniq: ['junta linhas repetidas. -c conta', 'sort acessos | uniq -c'], wc: ['conta linhas, palavras e letras', 'wc -l arquivo'], cut: ['separa colunas', 'cut -d: -f1 /etc/passwd'], sed: ['troca texto. -i grava no arquivo', "sed -i 's/80/8080/' arquivo"], awk: ['trabalha com colunas', "df -h | awk '{print $5}'"], tr: ['troca letras', "echo oi | tr a-z A-Z"], tee: ['grava em um arquivo e mostra na tela', 'echo oi | sudo tee /etc/teste'], xargs: ['passa cada linha como argumento', 'find . -name "*.log" | xargs rm'], diff: ['compara dois arquivos. -u no formato do git', 'diff -u a.txt b.txt'], echo: ['escreve um texto', 'echo "oi $USER"'] },
  'Conhecer a máquina': { lscpu: ['mostra o processador', 'lscpu'], free: ['mostra a memória', 'free -h'], df: ['mostra o espaço em disco', 'df -h'], lsblk: ['lista os discos', 'lsblk'], lspci: ['lista as placas', 'lspci | grep VGA'], 'nvidia-smi': ['mostra a placa NVIDIA e a VRAM', 'nvidia-smi'], ps: ['lista os programas rodando', 'ps aux'], top: ['mostra quem usa mais processador', 'top'], kill: ['encerra um programa pelo número', 'sudo kill 1234'], dmesg: ['mostra as mensagens do kernel', 'sudo dmesg | tail'], uptime: ['há quanto tempo está ligada', 'uptime'], uname: ['mostra o kernel', 'uname -a'], neofetch: ['resumo bonito da máquina, no Ubuntu', 'neofetch'], fastfetch: ['resumo bonito da máquina, nos outros', 'fastfetch'], sysbench: ['mede o processador', 'sysbench cpu --threads=8 run'], glmark2: ['mede a placa de vídeo', 'glmark2'] },
  'Programas e serviços': { apt: ['instala programas no Ubuntu e no Debian', 'sudo apt install nginx'], dnf: ['instala programas no Fedora', 'sudo dnf install nginx'], pacman: ['instala programas no Arch', 'sudo pacman -S nginx'], systemctl: ['liga, para e vê serviços', 'systemctl status nginx'], journalctl: ['mostra o diário de um serviço', 'journalctl -u nginx -n 20'], nginx: ['confere a configuração do site', 'sudo nginx -t'], psql: ['fala com o PostgreSQL', 'sudo -u postgres psql -c "CREATE DATABASE loja;"'], docker: ['roda programas em contêineres', 'docker run -d -p 8080:80 nginx'], ollama: ['roda modelos de IA', 'ollama run llama3.1:8b'], steam: ['abre o jogo', 'steam'] },
  'Programar e guardar versões': { python3: ['roda programas em Python. Sozinho, abre o modo interativo', 'python3 programa.py'], git: ['guarda a história de um projeto', 'git status'] },
  'Nuvem da AWS': { 'aws-emulator': ['liga uma AWS de mentira nesta máquina', 'aws-emulator &'], aws: ['fala com a AWS. aws help mostra os serviços', 'aws s3 ls'], zip: ['junta arquivos em um pacote', 'zip funcao.zip funcao.py'], unzip: ['abre um pacote. -l só lista', 'unzip -l funcao.zip'] },
  'Rede': { ip: ['mostra o endereço da máquina', 'ip a'], ping: ['testa se um endereço responde', 'ping -c 3 8.8.8.8'], ss: ['mostra as portas abertas', 'sudo ss -tulpn'], curl: ['faz um pedido web', 'curl -I localhost'], wget: ['baixa um arquivo', 'wget localhost'], ufw: ['firewall do Ubuntu, Debian e Arch', 'sudo ufw allow 80/tcp'], 'firewall-cmd': ['firewall do Fedora', 'sudo firewall-cmd --list-all'], ssh: ['entra em outra máquina', 'ssh ubuntu@203.0.113.25'], 'ssh-keygen': ['cria um par de chaves', 'ssh-keygen'] },
  'Discos': { mdadm: ['espelha discos', 'sudo mdadm --detail /dev/md0'], 'mkfs.ext4': ['formata um disco', 'sudo mkfs.ext4 /dev/md0'], mount: ['liga um disco a uma pasta', 'sudo mount /dev/md0 /srv'], umount: ['desliga', 'sudo umount /srv'], blkid: ['mostra o tipo de cada disco', 'blkid'] },
};
const FICHAS = Object.assign({}, ...Object.values(MANUAL), ...Object.values(MANUAL_MAC), ...Object.values(MANUAL_CLUSTER));
const ajuda = c => tabela(Object.entries(ehMac(c.s) ? { ...MANUAL, ...MANUAL_MAC } : c.s.cluster ? { ...MANUAL_CLUSTER, ...MANUAL } : MANUAL).map(([g, x]) => [g, Object.keys(x).filter(n => !ehMac(c.s) || c.temComando(n))]).filter(([, x]) => x.length).map(([g, x]) => `\x1b[1m${g}\x1b[0m\n  ${x.join('  ')}`).join('\n') + '\n\nman comando explica cada um. Setas repetem comandos, Tab completa, Ctrl+C cancela.\nTambém valem | > >> < && || ; $( ) * { }, variáveis, if, for, while, funções e scripts .sh e .py.');

// comando → pacote que precisa estar instalado
const EXIGE = { smbpasswd: 'samba', testparm: 'samba', 'nvidia-ctk': 'nvidia-container-toolkit', uvx: 'uv', git: 'git', python3: 'python', python: 'python', vim: 'vim', vi: 'vim', nginx: 'nginx', psql: 'postgresql', createdb: 'postgresql', pg_dump: 'postgresql', 'postgresql-setup': 'postgresql', initdb: 'postgresql', docker: 'docker', 'docker-compose': 'compose', 'nvidia-smi': 'driver', steam: 'steam', mdadm: 'mdadm', htop: 'htop', tree: 'tree', wget: 'wget', sysbench: 'sysbench', glmark2: 'glmark2', neofetch: 'ficha', fastfetch: 'ficha', 'fail2ban-client': 'fail2ban', aws: 'aws-cli', 'aws-emulator': 'aws-emulator', zip: 'zip', unzip: 'unzip', ollama: 'ollama', ufw: 'firewall', 'firewall-cmd': 'firewall' };
const pede = (s, n) => n === 'vi' && s.distro !== 'ubuntu' ? null : EXIGE[n]; // o vi do Debian e do Fedora já vem com o sistema
const FORA = ['emacs', 'pip', 'pip3', 'flatpak', 'node', 'npm', 'make', 'gcc', 'adduser', 'useradd', 'passwd', 'ln', 'screen', 'tmux', 'jq', 'fdisk', 'parted', 'alias', 'scp', 'nc', 'nmap', 'dig', 'nslookup', 'traceroute', 'sensors', 'mysql', 'apache2', 'podman', 'lsof', 'visudo', 'certbot', 'nvtop', 'zfs', 'zpool', 'btrfs', 'smartctl', 'virsh', 'qm'];
const TODOS = { ...ARQUIVOS, ...SISTEMA, ...NUVEM, ...CLUSTER, git, python3, python: python3,
  help: (a, c) => a[0] ? TODOS.man(a, c) : ajuda(c),
  man(a) { const f = FICHAS[a[0]]; return a[0] ? f ? tabela(`\x1b[1m${a[0]}\x1b[0m\n    ${f[0]}\n\nexemplo\n    ${f[1]}`) : erro(`No manual entry for ${a[0]}`, 'O help mostra os comandos com explicação.', 16) : erro('What manual page do you want?', 'Exemplo: man grep'); },
};
const NOMES_DISTRO = { ...Object.fromEntries(SO_CLUSTER.map(n => [n, s => !!s.cluster && n !== 'instalar-k3s'])), snap: s => s.distro === 'ubuntu', vi: s => s.distro !== 'arch', python: s => S.distro(s).ger !== 'apt',  neofetch: s => s.distro === 'ubuntu', fastfetch: s => s.distro !== 'ubuntu', ufw: s => S.distro(s).ger !== 'dnf', 'firewall-cmd': s => S.distro(s).ger === 'dnf', apt: s => S.distro(s).ger === 'apt', 'apt-get': s => S.distro(s).ger === 'apt', dpkg: s => S.distro(s).ger === 'apt', dnf: s => S.distro(s).ger === 'dnf', pacman: s => s.distro === 'arch', 'ubuntu-drivers': s => s.distro === 'ubuntu', 'postgresql-setup': s => s.distro === 'fedora', initdb: s => s.distro === 'arch', 'instalar-ollama': () => false, 'instalar-uv': () => false };
// O que a imagem de um contêiner não traz: ela vem só com o programa dela e o básico de arquivos.
const SEM_CAIXA = new Set('sudo su systemctl service journalctl ip ping ss netstat ufw firewall-cmd lspci lsblk reboot poweroff shutdown halt docker docker-compose ps top htop pkill kill killall mount umount crontab usermod newgrp wget steam ubuntu-drivers mkfs mkfs.ext4 mdadm man less file ll instalar-ollama hostnamectl timedatectl'.split(' ')), PACOTE_CAIXA = { curl: 'curl', nano: 'nano' };
const faltaNaCaixa = (s, n) => s.caixa && (SEM_CAIXA.has(n) || (PACOTE_CAIXA[n] && !S.tem(s, PACOTE_CAIXA[n])) || (EXIGE[n] && !S.tem(s, EXIGE[n])));
const temComando = (s, n) => ehMac(s) ? temNoMac(s, n, Object.hasOwn(ARQUIVOS, n)) : Object.hasOwn(TODOS, n) && (NOMES_DISTRO[n]?.(s) ?? true) && !faltaNaCaixa(s, n) && (!pede(s, n) || S.tem(s, pede(s, n)));

const INSTRUCAO = { 'aws-emulator': s => S.distro(s).ger === 'apt' ? 'Baixe com curl -fsSLo aws-emulator.deb https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator_amd64.deb e instale com sudo apt-get install -y ./aws-emulator.deb' : s.distro === 'fedora' ? 'Instale com sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-x86_64.rpm' : 'A AWS só oferece pacotes para Ubuntu, Debian e Fedora.', ufw: s => s.distro === 'fedora' && 'No Fedora o firewall se controla com firewall-cmd.', 'firewall-cmd': s => s.distro !== 'fedora' && `No ${S.distro(s).curto} o firewall mais usado é o ufw.`, neofetch: s => s.distro !== 'ubuntu' && 'Aqui o programa se chama fastfetch.', fastfetch: s => s.distro === 'ubuntu' && 'Aqui o programa se chama neofetch.', ollama: s => S.caixaOllama(s) ? `O Ollama está dentro do contêiner. Chame assim: docker exec -it ${S.caixaOllama(s).nome} ollama list` : 'Falta instalar: curl -fsSL https://ollama.com/install.sh | sh', uvx: () => 'Falta instalar: curl -LsSf https://astral.sh/uv/install.sh | sh' };
function faltando(c, n) {
  const d = INSTRUCAO[n]?.(c.s), ubuntu = c.s.distro === 'ubuntu', cmd = n === 'nvidia-smi' && ubuntu ? 'sudo ubuntu-drivers install' : n === 'aws' && ubuntu ? 'sudo snap install aws-cli --classic' : EXIGE[n] !== 'ollama' && instalaCom(c.s, EXIGE[n]);
  if (d) return naoExiste(c, n, d);
  if (n === 'nvidia-smi' && !gpus(c.m).some(g => !g.amd)) return naoExiste(c, n, gpus(c.m).length ? 'Esse programa é da NVIDIA, e a sua placa é AMD. Para placas AMD o driver já vem no Linux.' : 'Esta máquina não tem placa de vídeo NVIDIA.');
  if (ubuntu) return erro(`Command '${n}' not found, but can be installed with:\n${cmd.replace(' -y', '')}`, undefined, 127);
  const r = naoExiste(c, n, `Falta instalar: ${cmd}`); if (S.janela(c.s)) r.erro += `\nInstall package '${S.nomePacote(c.s, EXIGE[n])}' to provide command '${n}'? [N/y] n`; return r;
}

function chamar(args, c, sh) {
  const [nome, ...a] = args; let r;
  c.sh = sh;
  if (nome === 'll' && ['ubuntu', 'fedora'].includes(c.s.distro)) return chamar(['ls', c.s.distro === 'ubuntu' ? '-alF' : '-l', ...a], c, sh); // cada uma traz o seu atalho, e as outras não trazem
  const doMac = ehMac(c.s) && (nome in TODOS || !FORA.includes(nome)) && noMac(c.s, nome, Object.hasOwn(ARQUIVOS, nome));
  if (doMac) { c.nome = nome; r = a.includes('--help') && FICHAS[nome] ? TODOS.man([nome], c) : doMac(a, c); }
  else if (faltaNaCaixa(c.s, nome)) r = naoExiste(c, nome, PACOTE_CAIXA[nome] || EXIGE[nome] ? `A imagem vem só com o necessário. Dá para instalar aqui dentro com apt update e apt install -y ${S.nomePacote(c.s, PACOTE_CAIXA[nome] ?? EXIGE[nome])}, mas isso some quando o contêiner for apagado.` : 'A imagem vem só com o necessário, e esse comando é do servidor. Saia do contêiner com exit.');
  else if (!Object.hasOwn(TODOS, nome)) r = FORA.includes(nome)
    ? erro(`${nome}: fora do simulador`, `O ${nome} existe no Linux de verdade, mas ainda não está aqui. ${nome === 'emacs' ? 'Para editar arquivos, use nano ou vim.' : /^pip/.test(nome) ? 'O Python daqui já traz os módulos mais usados, como json, os e subprocess.' : 'Digite help para ver o que funciona.'}`, 127)
    : naoExiste(c, nome, 'Confira se digitou certo. O comando help mostra tudo o que funciona aqui.');
  else if (nome === 'vi' && c.s.distro === 'arch') r = naoExiste(c, nome, S.tem(c.s, 'vim') ? 'No Arch o comando é vim.' : `Falta instalar: ${instalaCom(c.s, 'vim')}. No Arch o comando é vim.`);
  else if (pede(c.s, nome) && !S.tem(c.s, pede(c.s, nome)) && !(nome === 'python' && S.distro(c.s).ger === 'apt')) r = faltando(c, nome);
  else if (a.includes('--help') && FICHAS[nome]) r = TODOS.man([nome], c);
  else { c.nome = nome; r = TODOS[nome](a, c); }
  if (typeof r === 'string' || Array.isArray(r)) r = { saida: r };
  for (const x of typeof r.saida === 'string' ? (r.saida ? [{ t: r.saida }] : []) : r.saida ?? []) c.saida(x);
  if (r.erro) c.erros({ t: r.erro, c: 'erro' });
  if (r.dica) c.dica(r.dica);
  return r.cod ?? (r.erro ? 1 : 0);
}
const SH = interprete(chamar);

/** Contexto que os comandos recebem. `saida` acumula o que vai para a tela. */
export function contexto(s, m, saida = []) {
  const dicas = new Set(), c = {
    s, m, executar, root: s.root, args: ['-bash'], stdin: '', tty: true, conta: { n: 0 }, saida: x => saida.push(x), erros: x => saida.push(x),
    dica: t => { if (dicas.size < 3 && !dicas.has(t)) { dicas.add(t); saida.push({ t, c: 'dica' }); } },
    ler: p => ler(c, p), executavel: p => S.existe(s, p) && !S.pasta(s, p) && /[1357]/.test(S.modo(s, p)), arrumar: () => S.conferirEspaco(s, m), temComando: n => temComando(s, n), pesoFixo: p => pesoFixo(c)(p),
  };
  c.boto = boto(c);
  return c;
}

/** O começo da linha. É a variável PS1 de cada distribuição, então PS1='...' também funciona. */
const COLORIDO = '\\[\\e[1;32m\\]\\u@\\h\\[\\e[0m\\]:\\[\\e[1;34m\\]\\w\\[\\e[0m\\]\\$ ', COLCHETES = '[\\u@\\h \\W]\\$ ';
export const ps1 = s => s.vars.PS1 ?? (['arch', 'rocky'].includes(s.distro) || (s.distro === 'fedora' && (s.vm || s.root)) ? COLCHETES : s.distro === 'fedora' ? '\\[\\e[32m\\]\\u@\\h\\[\\e[0m\\]:\\[\\e[32m\\]\\w\\[\\e[0m\\]\\$ ' : (s.distro === 'debian' && !s.vm) || s.root ? '\\u@\\h:\\w\\$ ' : COLORIDO);
export function promptCor(s) {
  if (s.fora) return 'voce@notebook:~$';
  if (s.chat) return '>>>';
  if (s.no) return promptCor({ ...s, no: null, host: s.no.nome, cwd: s.no.cwd ?? S.casa(s) });
  if (s.dentro) { const t = sessaoDentro(s); return t ? promptCor(t) : ''; }
  if (s.py) { const p = s.py.pergunta ?? (s.py.bloco ? '...' : '>>>'); return s.py.pergunta === undefined && s.distro !== 'ubuntu' ? `\x1b[1;35m${p}\x1b[0m` : p; } // do 3.13 em diante o >>> é colorido
  if (ehMac(s) && !s.vars.PS1) return `${s.root ? 'root' : s.usuario}@${s.host} ${s.cwd === S.casa(s) ? '~' : s.cwd.split('/').at(-1) || '/'} ${s.root ? '#' : '%'}`;
  const casa = s.root ? '/root' : S.casa(s), p = s.cwd === casa ? '~' : s.cwd.startsWith(casa + '/') ? '~' + s.cwd.slice(casa.length) : s.cwd;
  const troca = { u: s.root ? 'root' : s.usuario, h: s.host, H: s.host, w: p, W: p === '~' || p === '/' ? p : p.split('/').at(-1), $: s.root ? '#' : '$', e: '\x1b', '[': '', ']': '', n: ' ', t: new Date().toTimeString().slice(0, 8), A: new Date().toTimeString().slice(0, 5), s: 'bash', '\\': '\\' };
  return ps1(s).replace(/\\(033|[uhHwW$e[\]ntAs\\])/g, (_, x) => x === '033' ? '\x1b' : troca[x]).trimEnd();
}
export const prompt = s => promptCor(s).replace(/\x1b\[[\d;]*m/g, '');

/** O que aparece antes da primeira linha: a tela de login de um console, ou o começo de uma janela de terminal. */
export function boasVindas(s, m) {
  const d = S.distro(s), agora = new Date().toString(), quando = `${agora.slice(0, 10)} ${agora.slice(16, 24)} ${agora.slice(11, 15)}`;
  const ultimo = s.historico.length || s.vm ? `\nLast login: ${quando} ${s.vm ? 'from 192.168.0.10' : 'on tty1'}` : '';
  if (ehMac(s)) return `Last login: ${quando.slice(0, 19)} on ttys000`;
  if (S.janela(s)) return s.distro === 'ubuntu' && !s.historico.some(h => /^sudo /.test(h)) ? 'To run a command as administrator (user "root"), use "sudo <command>".\nSee "man sudo_root" for details.\n' : '';
  if (s.distro === 'ubuntu') return `Welcome to ${d.nome} (GNU/Linux ${d.kernel} ${s.arm ? 'aarch64' : 'x86_64'})\n\n * Documentation:  https://help.ubuntu.com\n * Management:     https://landscape.canonical.com\n * Support:        https://ubuntu.com/pro\n\n System information as of ${quando}\n\n  System load:  0.08              CPUs:          ${S.linhasCpu(m)}\n  Usage of /:   ${`${(S.usadoGB(s) / S.totalGB(m) * 100).toFixed(1)}% of ${S.totalGB(m).toFixed(0)}GB`.padEnd(18)}IPv4 address:  ${S.ipDe(s)}\n  Memory usage: ${Math.max(1, Math.round(60 / m.ram.gb))}%\n${ultimo}`;
  const login = s.vm ? '' : `${s.distro === 'debian' ? `Debian GNU/Linux 13 ${s.host} tty1` : s.distro === 'rocky' ? `${d.nome}\nKernel ${d.kernel} on x86_64` : `Arch Linux ${d.kernel} (tty1)`}\n\n${s.host} login: ${s.usuario}\nPassword:\n`;
  return login + (s.distro === 'debian' ? `Linux ${s.host} ${d.kernel} #1 SMP PREEMPT_DYNAMIC Debian ${s.arm ? 'aarch64' : 'x86_64'}\n\nThe programs included with the Debian GNU/Linux system are free software;\nthe exact distribution terms for each program are described in the\nindividual files in /usr/share/doc/*/copyright.\n\nDebian GNU/Linux comes with ABSOLUTELY NO WARRANTY, to the extent\npermitted by applicable law.` : '') + ultimo;
}

/** Ctrl+C no que estiver aberto: conversa com o modelo, >>> do Python ou um programa esperando resposta. */
export function interromper(s) {
  if (s.chat) return { s: { ...s, chat: null }, saida: [] };
  if (s.dentro?.py) { const r = interromper({ ...s, dentro: null, py: s.dentro.py }); return { s: { ...s, dentro: { ...s.dentro, py: r.s.py } }, saida: r.saida }; }
  if (!s.py) return { s, saida: [] };
  return s.py.repl ? { s: { ...s, py: { repl: s.py.repl, bloco: '' } }, saida: [{ t: 'KeyboardInterrupt', c: 'erro' }] } : { s: { ...s, py: null, cod: 130 }, saida: [{ t: 'Traceback (most recent call last):\nKeyboardInterrupt', c: 'erro' }] };
}
/** Um programa parou em input(): guarda a linha e as respostas. O estado volta ao de antes, porque tudo roda de novo com a próxima resposta. */
function esperar(s0, saida, t, e, extra) {
  const l = e.pergunta.split('\n'), pergunta = l.pop().trimEnd();
  return { s: { ...s0, py: { ...extra, entradas: t.entradas, semente: t.semente, vistos: saida.length, pergunta } }, saida: [...saida.slice(t.vistos), ...l.map(x => ({ t: x }))] };
}
/** Uma linha do >>>. shortcut: input() dentro do >>> repete o bloco inteiro a cada resposta; se incomodar, transformar o interpretador em gerador até a entrada. */
function interativo(s0, linha, m) {
  const s = structuredClone(s0), { repl, pergunta, bloco } = s.py, saida = [], c = contexto(s, m, saida), espera = pergunta !== undefined;
  const t = c.conversa = espera ? { entradas: [...s.py.entradas, linha], i: 0, semente: s.py.semente, vistos: s.py.vistos } : { entradas: [], i: 0, semente: Math.floor(Math.random() * 2 ** 31), vistos: 0 }, texto = espera ? bloco : bloco ? bloco + '\n' + linha : linha;
  c.sh = SH; s.py = { repl, bloco: '' };
  try {
    const r = linhaSessao(repl, texto, c);
    if (r.mais) s.py.bloco = texto; else if (r.saiu) { s.py = null; s.cod = r.cod ?? 0; }
  } catch (e) { if (!(e instanceof PrecisaEntrada)) throw e; return esperar(s0, saida, t, e, { repl, bloco: texto }); }
  return { s, saida: saida.slice(t.vistos) };
}

const caixaDentro = s => s.servicos.docker?.on ? s.docker.caixas.find(k => k.nome === s.dentro.nome && k.on) : undefined;
/** O Linux do contêiner em que a pessoa entrou, com a pasta e as variáveis de onde ela parou. */
function sessaoDentro(s) { const k = caixaDentro(s), { cwd, vars, funcoes, py } = s.dentro; return k && { ...S.porDentro(s, k), cwd, vars, funcoes, py, historico: s.historico }; }
/** docker exec -it: a linha roda dentro do contêiner, até o exit. */
function naCaixa(s0, linha, m) {
  const s = structuredClone(s0), d = s.dentro, k = caixaDentro(s), t = sessaoDentro(s), sair = () => { s.dentro = null; if (d.fim) { k.on = false; k.cod = 0; if (d.some) s.docker.caixas = s.docker.caixas.filter(x => x !== k); } };
  if (!t) { s.dentro = null; return { s, saida: [{ t: 'O contêiner parou, e você voltou para o servidor.', c: 'dica' }] }; }
  if (!t.py && /^\s*(exit|logout)\b/.test(linha)) { sair(); s.historico = [...s.historico, linha.trim()]; return { s, saida: [{ t: 'exit' }] }; }
  const r = executar(t, linha, m); if (r.mais) return { s: s0, saida: [], mais: true };
  S.devolver(s, k, r.s); s.historico = r.s.historico; Object.assign(d, { cwd: r.s.cwd, vars: r.s.vars, funcoes: r.s.funcoes, py: r.s.py }); if (d.direto && !r.s.py) sair();
  const editor = ['nano', 'vim'].includes(r.acao?.tipo);
  return { s, saida: editor ? [...r.saida, { t: 'Aqui o editor só abre no servidor. Saia com exit e edite o arquivo na pasta que está em um volume.', c: 'dica' }] : r.saida, acao: r.acao?.tipo === 'limpar' ? r.acao : undefined };
}

export function executar(s0, linha, m, respostas) {
  if (s0.dentro && !s0.chat) return naCaixa(s0, linha, m);
  if (s0.no) return linha.trim() ? dentroDoNo(s0, linha, m, executar) : { s: s0, saida: [] };
  if (s0.py?.repl) return interativo(s0, linha, m);
  if (s0.py) { const { py } = s0; return executar({ ...s0, py: null }, py.linha, m, { entradas: [...py.entradas, linha], i: 0, semente: py.semente, vistos: py.vistos }); }
  const s = structuredClone(s0), saida = [], c = contexto(s, m, saida), digitada = linha, t = c.conversa = respostas ?? { entradas: [], i: 0, semente: Math.floor(Math.random() * 2 ** 31), vistos: 0 };
  if (!linha.trim()) return { s, saida };
  if (s.cluster && !s.noNome) andar(s, linha, m, executar);
  if (s.chat) {
    if (/^\/(bye|exit)$/.test(linha.trim())) { s.chat = null; return { s, saida }; }
    const r = conversar(c, S.achar(s.chat), linha.trim());
    return { s, saida: [...r.saida, ...(r.erro ? [{ t: r.erro, c: 'erro' }] : []), ...(r.dica ? [{ t: r.dica, c: 'dica' }] : [])] };
  }
  if (/(^|\s)!!/.test(linha) && s.historico.length) { linha = linha.replace('!!', s.historico.at(-1)); saida.push({ t: linha }); }
  try {
    if (s.fora) { notebook(linha.trim(), c); }
    else SH.linha(linha, c);
  } catch (e) {
    if (e instanceof Incompleto) return { s: s0, saida: [], mais: true };
    if (e instanceof PrecisaEntrada) return esperar(s0, saida, t, e, { linha: digitada });
    if (e instanceof RangeError) saida.push({ t: S.shell(s) + ': maximum function nesting level exceeded', c: 'erro' });
    else if (e instanceof ErroShell || e instanceof SyntaxError) saida.push({ t: `${S.shell(s)}: ${e.message}`, c: 'erro' });
    else throw e;
    s.cod = 2;
  }
  s.historico = [...s.historico, linha.trim()].slice(-200);
  return { s, saida: saida.slice(t.vistos), acao: c.acao };
}

/** Antes de entrar por SSH, o terminal é o do seu computador. */
function notebook(linha, c) {
  const { s } = c, [cmd, ...a] = linha.split(/\s+/), ip = S.ipDe(s), alvo = a.filter((x, i) => x[0] !== '-' && !/^-[ip]$/.test(a[i - 1])).at(-1) ?? '';
  const falha = (t, d) => { c.erros({ t, c: 'erro' }); if (d) c.dica(d); };
  if (cmd === 'ssh') {
    const [u, h] = alvo.includes('@') ? alvo.split('@') : ['voce', alvo];
    if (!h) return falha('usage: ssh [-i identity_file] destination', `Aqui o comando é: ssh ${s.usuario}@${ip}`);
    if (h !== ip) return falha(`ssh: connect to host ${h} port 22: Operation timed out`, `O endereço do seu servidor é ${ip}.`);
    if (!s.grupo.includes(22)) return falha(`ssh: connect to host ${h} port 22: Operation timed out`, 'O grupo de segurança da nuvem não libera a porta 22. Volte ao painel e marque SSH.');
    if (!s.servicos.ssh?.on || (s.fw.ativo && !s.fw.portas.includes(22))) return falha(`ssh: connect to host ${h} port 22: Connection refused`);
    if (u !== s.usuario) return falha(`${u}@${h}: Permission denied (publickey).`, `Nas imagens de nuvem o usuário já vem criado. Nesta é ${s.usuario}: ssh ${s.usuario}@${ip}`);
    if (!s.visto.ssh) c.saida({ t: `The authenticity of host '${ip}' can't be established.\nED25519 key fingerprint is SHA256:${S.codigo(ip)}${S.codigo(s.host)}.\nAre you sure you want to continue connecting (yes/no)? yes\nWarning: Permanently added '${ip}' (ED25519) to the list of known hosts.`, ms: 700 });
    s.fora = false; s.visto.ssh = true; s.cwd = S.casa(s);
    c.saida({ t: boasVindas(s, c.m) });
    return c.dica('A partir de agora, tudo o que você digitar roda no servidor. Para voltar ao notebook, use exit.');
  }
  if (cmd === 'ping') return [1, 2, 3].forEach(i => c.saida({ t: `64 bytes from ${alvo}: icmp_seq=${i} time=${((s.ms ?? 12) * (1 + Math.random() * 0.1)).toFixed(1)} ms`, ms: 450 }));
  if (cmd === 'clear') { c.acao = { tipo: 'limpar' }; return; }
  if (cmd === 'whoami') return c.saida({ t: 'voce' });
  if (cmd === 'hostname') return c.saida({ t: 'notebook' });
  falha(`${cmd}: comando não disponível no notebook`, `Você ainda está no seu computador. Entre no servidor com: ssh ${s.usuario}@${ip}`);
}

/** Completa a última palavra. Com mais de uma saída possível, devolve também a lista. */
export function completar(s, linha) {
  if (s.dentro) { const t = sessaoDentro(s); return t ? completar(t, linha) : { linha, opcoes: [] }; }
  if (s.fora) return { linha: 'ssh '.startsWith(linha) ? `ssh ${s.usuario}@${S.ipDe(s)}` : linha, opcoes: [] };
  const [, antes, palavra] = linha.match(/^(.*?)(\S*)$/s), barra = palavra.lastIndexOf('/') + 1, inicio = !antes.trim() || /(^|\s)(sudo|\||&&|\|\||;|do|then|xargs|time|watch)\s+$/.test(antes), dir = S.caminho(s, palavra.slice(0, barra).replace(/^~/, S.casa(s)) || '.');
  const arquivos = () => S.pasta(s, dir) ? S.filhos(s, dir).filter(n => n[0] !== '.' || palavra.slice(barra)[0] === '.').map(n => n + (S.pasta(s, dir === '/' ? '/' + n : `${dir}/${n}`) ? '/' : '')) : [];
  const w = antes.trim().replace(/^sudo\s+/, '').split(/\s+/), nomes = inicio && !barra ? Object.keys(TODOS).filter(n => temComando(s, n))
    : w[0] === 'systemctl' ? w.length === 1 ? ['status', 'start', 'stop', 'restart', 'enable', 'disable', 'reload'] : Object.keys(s.servicos)
    : /^(apt|apt-get|dnf|pacman)$/.test(w[0]) && !barra ? w.length === 1 && w[0] !== 'pacman' ? ['install', 'remove', 'update', 'upgrade', 'search'] : Object.keys(S.PACOTES).map(k => S.nomePacote(s, k))
    : w[0] === 'docker' && !barra ? w.length === 1 ? ['run', 'ps', 'images', 'pull', 'build', 'exec', 'logs', 'stop', 'start', 'restart', 'rm', 'cp', 'volume', 'network', 'compose'] : /^(logs|stop|start|restart|rm|inspect|exec)$/.test(w[1]) ? s.docker?.caixas.map(k => k.nome) ?? [] : arquivos()
    : w[0] === 'git' && !barra && w.length === 1 ? ['init', 'clone', 'status', 'add', 'commit', 'diff', 'log', 'show', 'branch', 'switch', 'checkout', 'merge', 'restore', 'reset', 'revert', 'stash', 'remote', 'push', 'pull', 'fetch', 'tag', 'config']
    : w[0] === 'aws' && !barra && w.length < 3 ? completarAws(w)
    : w[0] === 'journalctl' && w.at(-1) === '-u' ? Object.keys(s.servicos) : w[0] === 'man' ? Object.keys(FICHAS) : arquivos();
  const opcoes = [...new Set(nomes)].filter(n => n.startsWith(palavra.slice(barra))).sort();
  if (!opcoes.length) return { linha, opcoes };
  let comum = opcoes[0]; while (!opcoes.every(n => n.startsWith(comum))) comum = comum.slice(0, -1);
  return { linha: antes + palavra.slice(0, barra) + comum + (opcoes.length === 1 && !comum.endsWith('/') ? ' ' : ''), opcoes: opcoes.length > 1 ? opcoes : [] };
}

/** O navegador do seu notebook pedindo uma página ao servidor. */
export function visitar(s0, endereco) {
  const s = structuredClone(s0), r = S.acessar(s, endereco);
  if (r.status === 200) { s.visto.navegador = true; if (s.visto.kmorreu) s.visto.kdepois = true; if (r.app) s.visto['app-' + r.app] = true; else if (!/Welcome to nginx/.test(r.html)) s.visto.site = true; }
  return { s, r };
}
/** Pergunta feita pela página do Open WebUI: { texto, tps } ou { erro }. */
export function perguntar(s0, m, pergunta) {
  const s = structuredClone(s0), tag = s.carregado ?? s.modelos[0];
  if (!s.servicos.ollama?.on && !S.caixaOllama(s)) return { s, erro: 'O Ollama está fora do ar.' };
  if (!tag) return { s, erro: 'Nenhum modelo baixado. No terminal, use ollama pull.' };
  const g = gerar(contexto(s, m), S.achar(tag), pergunta);
  if (g.erro) return { s, erro: 'O modelo não coube na memória da máquina.' };
  s.visto.webui = true;
  return { s, texto: g.texto, tps: g.r.tps, tag };
}
