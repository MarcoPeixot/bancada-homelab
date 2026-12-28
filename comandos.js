// Comandos de sistema: máquina, pacotes, serviços, rede, discos, contêineres e IA.
// Mesmo contrato de arquivos.js. As mensagens dos programas ficam em inglês, como no Linux; as dicas, em português.
import { MODELOS, gpus } from './regras.js';
import * as S from './sistema.js';
import { DICA_SUDO, erro, humano, linhas, opcoes, semFim, tabela, cor } from './arquivos.js';
import { compor, docker, semDocker } from './docker.js';

const num = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const quem = c => c.quem ?? (c.root ? 'root' : c.s.usuario);
const nucleos = S.linhasCpu, intel = m => m.cpu.marca === 'Intel';
const pid = n => 600 + parseInt(S.codigo(n).slice(0, 4), 16) % 3000;
const quando = () => new Date().toString().replace(/ GMT.*/, '');
export const instalaCom = (s, ...k) => ({ apt: 'sudo apt install -y ', dnf: 'sudo dnf install -y ', pacman: 'sudo pacman -S --noconfirm ', brew: 'brew install ' })[S.distro(s).ger] + k.map(x => S.nomePacote(s, x)).join(' ');

// ---- arquivos que o kernel inventa na hora
export function ler(c, p) {
  const { s, m } = c;
  switch (p) {
    case '/proc/cpuinfo': return Array.from({ length: nucleos(m) }, (_, i) => `processor\t: ${i}\nmodel name\t: ${S.nomeCpu(m)}\ncpu cores\t: ${m.cpu.nucleos}\n`).join('\n');
    case '/proc/meminfo': return `MemTotal:       ${Math.round(m.ram.gb * 0.97 * 1048576)} kB\nMemFree:        ${Math.round((m.ram.gb * 0.97 - ramUsada(c)) * 1048576)} kB\n`;
    case '/proc/loadavg': return `${carga(c).toFixed(2)} ${(carga(c) * 0.9).toFixed(2)} ${(carga(c) * 0.7).toFixed(2)} 1/312 4021\n`;
    case '/proc/version': return `Linux version ${S.distro(s).kernel} (gcc) #1 SMP PREEMPT_DYNAMIC\n`;
    case '/proc/mdstat': { const v = S.raidVivo(s, m); return `Personalities : [raid1]\n${v.some(Boolean) ? `md0 : active raid1 ${membros(c).map((d, i) => `${d.slice(5)}[${i}]`).join(' ')}\n      ${Math.round(tamanhoRaid(c) * 976630336)} blocks super 1.2 [${v.length}/${v.filter(Boolean).length}] [${v.map(x => x ? 'U' : '_').join('')}]\n\n` : ''}unused devices: <none>\n`; }
    default: return s.arquivos[p] ?? null;
  }
}
const membros = c => S.discos(c.m).filter(d => c.s.raid?.slots.includes(d.slot) && !c.s.raid.fora.includes(d.slot)).map(d => d.dev);
const tamanhoRaid = c => Math.min(...S.discos(c.m).filter(d => c.s.raid.slots.includes(d.slot)).map(d => d.disco.tb));
/** Espaço que não aparece como arquivo: sistema instalado, modelos e imagens. Em bytes, para o du. */
export const pesoFixo = c => p => [['/usr', 6.2], ['/var/lib', 0.8], ['/boot', 0.4], ['/usr/share/ollama', c.s.modelos.reduce((t, x) => t + S.achar(x).arquivo, 0)], ['/var/lib/docker', (c.s.docker?.imagens ?? []).reduce((t, x) => t + S.imagem(x, c.s).mb / 1000, 0)]].reduce((t, [d, gb]) => t + (p === '/' || d === p || d.startsWith(p + '/') ? gb : 0), 0) * 1073741824;

const modeloVivo = c => c.s.carregado && S.achar(c.s.carregado);
function ramUsada(c) { const x = modeloVivo(c); return 0.6 + (c.s.docker?.caixas ?? []).filter(k => k.on).length * 0.25 + c.s.processos.length * 0.4 + (x ? (1 - S.medir(c.s, c.m, x).naGpu) * (x.arquivo + x.contexto) : 0); }
const carga = c => 0.08 + c.s.processos.reduce((t, p) => t + p.cpu / 100, 0) + (modeloVivo(c) && S.medir(c.s, c.m, modeloVivo(c)).naGpu < 1 ? 2 : 0);
function processos(c) {
  const p = [{ pid: 1, u: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init' }], web = S.distro(c.s).ger === 'apt' ? 'www-data' : 'nginx';
  for (const [n, x] of Object.entries(c.s.servicos)) if (x.on) { p.push({ pid: pid(n), u: { postgresql: 'postgres', ollama: 'ollama' }[n] ?? 'root', cpu: 0, mem: 0.2, cmd: S.SERVICOS[n]?.cmd ?? n, servico: n }); if (n === 'nginx') p.push({ pid: pid(n) + 1, u: web, cpu: 0, mem: 0.1, cmd: 'nginx: worker process', servico: n }); }
  for (const k of c.s.docker?.caixas ?? []) if (k.on) p.push({ pid: pid(k.nome), u: 'root', cpu: 0.3, mem: 1.2, cmd: `containerd-shim ${k.imagem} (${k.nome})` });
  if (modeloVivo(c)) { const r = S.medir(c.s, c.m, modeloVivo(c)); p.push({ pid: 4410, u: 'ollama', cpu: r.naGpu === 1 ? 9 : nucleos(c.m) * 50, mem: 100 * (1 - r.naGpu) * 0.6 + 2, cmd: `ollama runner --model ${c.s.carregado}` }); }
  return [...p, ...c.s.processos.map(x => ({ mem: 3, ...x })), { pid: 4001, u: quem(c), cpu: 0, mem: 0.1, cmd: S.shell(c.s) }];
}

// ---- modelos de IA
const RESPOSTAS = [
  [/servidor|server/i, 'Um servidor é um computador que fica ligado esperando pedidos de outros computadores e respondendo a cada um. O que muda em relação ao seu notebook não é a peça, é o papel: ele não precisa de tela nem teclado, precisa ficar no ar. Quando você abre um site, um servidor recebe o pedido, busca a página e devolve. Agora é a sua máquina que faz isso: ela recebe uma pergunta e devolve texto.'],
  [/vram|gpu|placa|mem[oó]ria/i, 'A cada token, o modelo lê todos os seus pesos. Se eles estão na VRAM, essa leitura acontece a centenas de GB por segundo. Se uma parte fica na RAM comum, a resposta inteira passa a andar no ritmo dessa parte mais lenta.'],
  [/docker|cont[eê]iner/i, 'Um contêiner é um programa que viaja com tudo o que precisa para rodar. Em vez de instalar dez bibliotecas no servidor, você baixa uma imagem pronta e liga. Se der errado, apaga e cria outro, sem sujar o sistema. O que não pode se perder fica em um volume, que é uma pasta fora do contêiner.'],
  [/linux|ubuntu|distro|sistema/i, 'Linux é o núcleo do sistema: ele conversa com as peças e divide o processador entre os programas. Uma distribuição, como Ubuntu ou Fedora, junta esse núcleo com um instalador de programas e boas configurações de fábrica. Por isso os comandos básicos são iguais em todas, e o que muda é principalmente a forma de instalar pacotes.'],
  [/raid|backup|c[oó]pia|disco/i, 'Espelhar discos protege contra um disco que queima, porque o outro tem os mesmos dados. Não protege contra apagar um arquivo por engano, já que o apagão é espelhado na hora. Para isso existe o backup: uma cópia separada, feita de tempos em tempos, de preferência em outro lugar.'],
  [/nuvem|cloud|aws/i, 'Nuvem é usar o computador de outra empresa pela internet e pagar pelo tempo. Compensa quando o uso varia ou quando você precisa começar hoje. Para algo ligado o mês inteiro, uma máquina própria costuma sair mais barata depois de alguns meses, em troca de cuidar dela.'],
  [/jogo|fps|gamer/i, 'Em um jogo, o processador prepara cada quadro e a placa de vídeo desenha. O mais lento dos dois define quantos quadros por segundo aparecem. Aumentar a resolução pesa só na placa, por isso em 4K quase sempre é ela que segura.'],
  [/^(oi|ol[aá]|bom dia|boa tarde|boa noite|e a[ií])/i, 'Oi! Estou rodando inteiro dentro da máquina que você montou, sem mandar nada para a internet. Pergunte sobre servidores, placas de vídeo, Docker, Linux, backup ou nuvem.'],
  [/./, 'Recebi a sua pergunta, mas aqui dentro eu só tenho algumas respostas prontas. Pergunte sobre servidor, VRAM, Docker, Linux, backup, nuvem ou jogos. No seu computador de verdade, estes mesmos comandos dão uma conversa completa.'],
];
const DICA_PRONTA = 'O texto é pronto. O simulador calcula a velocidade da sua máquina, mas não roda o modelo de verdade.';
/** Resposta de um modelo para uma pergunta: { texto, r, espera } ou { erro }. */
export function gerar(c, modelo, pergunta) {
  const r = S.medir(c.s, c.m, modelo), parada = gpus(c.m).length && !S.placasDaIA(c.s, c.m).length && (c.s.semGpu || gpus(c.m).every(g => g.amd) || (S.caixaOllama(c.s) && c.s.driverAtivo) ? 'o contêiner não está usando a placa de vídeo' : 'o driver da placa de vídeo não está ativo');
  if (!r.tps) return erro(`Error: model requires more system memory (${(modelo.arquivo + modelo.contexto).toFixed(1)} GiB) than is available (${(modelo.arquivo + modelo.contexto - r.falta + c.m.ram.gb - 4).toFixed(1)} GiB)`,
    parada ? `A VRAM não está contando, porque ${parada}.` : 'O modelo não cabe na VRAM somada com a RAM. Use um modelo menor, ou uma máquina com mais memória.');
  const espera = c.s.carregado === modelo.tag ? 200 : Math.min(4000, r.carga * 1000);
  c.s.carregado = modelo.tag;
  return { r, espera, texto: RESPOSTAS.find(([q]) => q.test(pergunta))?.[1] ?? RESPOSTAS.at(-1)[1], lento: parada };
}
export function conversar(c, modelo, pergunta, detalhes) {
  const g = gerar(c, modelo, pergunta);
  if (g.erro) return g;
  c.s.visto.conversa = true;
  const n = Math.ceil(g.texto.length / 4); // um token tem uns 4 caracteres
  return {
    saida: [{ t: '', nl: false, ms: g.espera }, { t: g.texto, ritmo: g.r.tps * 4 }, ...(detalhes ? [{ t: `\nload duration:   ${g.r.carga.toFixed(1)}s\neval count:      ${n} token(s)\neval duration:   ${(n / g.r.tps).toFixed(1)}s\neval rate:       ${g.r.tps.toFixed(2)} tokens/s`, c: 'tabela' }] : [])],
    dica: DICA_PRONTA + (g.lento ? ` Está lento porque ${g.lento}. Tudo roda no processador.` : ''),
  };
}
const baixar = x => [{ t: 'pulling manifest', ms: 500 }, { barra: 'pulling model', gb: x.arquivo, ms: 2500 + x.arquivo * 60 }, { t: 'verifying sha256 digest', ms: 400 }, { t: 'writing manifest', ms: 150 }, { t: 'success' }];
// o que o curl traz da internet: os endereços são os dos guias oficiais
const NV = 'nvidia.github.io/libnvidia-container/';
const EMULADOR = 'downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/';
const BAIXAR = { 'get.k3s.io/': '#!/bin/sh\n# instala o k3s, um Kubernetes pequeno\n# (versão curta do simulador)\ninstalar-k3s "$K3S_URL" "$K3S_TOKEN"\n', 'raw.githubusercontent.com/Homebrew/install/HEAD/install.sh': '#!/bin/bash\n# Instalador do Homebrew (versão curta do simulador)\ninstalar-brew\n', [EMULADOR + 'aws-emulator_amd64.deb']: '!<arch>\ndebian-binary aws-emulator\n', [EMULADOR + 'aws-emulator-x86_64.rpm']: '(pacote rpm) aws-emulator\n', [NV + 'gpgkey']: '-----BEGIN PGP PUBLIC KEY BLOCK-----\n(chave da NVIDIA)\n-----END PGP PUBLIC KEY BLOCK-----\n', [NV + 'stable/deb/nvidia-container-toolkit.list']: 'deb https://nvidia.github.io/libnvidia-container/stable/deb/$(ARCH) /\n', [NV + 'stable/rpm/nvidia-container-toolkit.repo']: '[nvidia-container-toolkit]\nname=nvidia-container-toolkit\nbaseurl=https://nvidia.github.io/libnvidia-container/stable/rpm/$basearch\nenabled=1\n', 'astral.sh/uv/install.sh': '#!/bin/sh\n# instala o uv, que roda programas em Python sem mexer no sistema\n# (versão curta do simulador)\ninstalar-uv\n' };
const INSTALADOR = '#!/bin/sh\n# This script installs Ollama on Linux.\n# (versão curta do simulador)\ninstalar-ollama\n';

// ---- pacotes
const REINICIAR = 'O driver está no disco, mas só entra em uso quando o sistema liga. Falta reiniciar: sudo reboot';
/** Instala os pacotes pedidos pelo nome, com as falhas de cada distribuição. Devolve { chaves } ou um erro pronto. */
/** O que não está no repositório da distribuição: vem de um arquivo baixado ou de outra loja. */
const foraDoRepo = (s, k) => k === 'aws-emulator' || (k === 'aws-cli' && s.distro === 'ubuntu');
function resolver(c, nomes, naoAchei) {
  const { s } = c, d = S.distro(s), chaves = [];
  for (const n of nomes) {
    if (/\.(deb|rpm)$/.test(n)) {
      const web = n.replace(/^https?:\/\//, ''), t = web !== n ? BAIXAR[web] : n.includes('/') ? c.ler(S.caminho(s, n)) : null;
      if (t == null) return erro(d.ger === 'apt' ? n.includes('/') ? `E: Unsupported file ${n} given on commandline` : naoAchei(n) : `Failed to access RPM "${n}": No such file or directory`, n.includes('/') ? 'O arquivo não está aí. Confira com ls se o download terminou.' : `Para instalar um arquivo desta pasta, comece com ./ : ./${n}`, 100);
      if (!/aws-emulator/.test(t) || n.endsWith('.deb') !== (d.ger === 'apt')) return erro(`E: Invalid archive signature: ${n}`, d.ger === 'apt' ? 'O Ubuntu e o Debian usam pacotes .deb.' : 'O Fedora usa pacotes .rpm.', 100);
      chaves.push('aws-emulator'); continue;
    }
    if (foraDoRepo(s, S.chavePacote(s, n)) || (n === 'awscli' && s.distro === 'ubuntu')) return erro(naoAchei(n), /emulator/.test(n) ? 'Ele não está na loja do sistema. Baixe o pacote no site da AWS e instale o arquivo.' : 'No Ubuntu 24.04 o comando aws vem pela loja snap: sudo snap install aws-cli --classic', 100);
    const k = S.chavePacote(s, n), outra = Object.values(S.DISTROS).flatMap(x => Object.entries(x.nomes)).find(([, v]) => v === n)?.[0] ?? (Object.hasOwn(S.PACOTES, n) ? n : null);
    if (!k) return erro(naoAchei(n), outra && S.nomePacote(s, outra) !== n ? `No ${d.curto} esse pacote tem outro nome: ${S.nomePacote(s, outra)}.` : `Este simulador tem: ${Object.keys(S.PACOTES).filter(x => !foraDoRepo(s, x)).map(x => S.nomePacote(s, x)).join(', ')}.`, 100);
    if (d.ger === 'apt' && !s.apt) return erro(naoAchei(n), 'O sistema novo ainda não baixou a lista de programas. Rode sudo apt update antes.', 100);
    if (s.distro === 'debian' && ['driver', 'steam'].includes(k) && !/\bnon-free(\s|$)/m.test(s.fontes ?? '')) return erro(naoAchei(n), "Esse programa não é livre, e o Debian só mostra se você pedir. Libere com: sudo sed -i 's/main/main contrib non-free/' /etc/apt/sources.list e depois sudo apt update.", 100);
    if (s.distro === 'fedora' && ['driver', 'steam'].includes(k) && !s.rpmfusion) return erro(naoAchei(n), `Esse programa fica no RPM Fusion, um repositório à parte. Libere com: sudo dnf install -y ${S.LINK_RPMFUSION}`);
    if (s.distro === 'arch' && k === 'steam' && !/^\[multilib\]/m.test(s.fontes ?? '')) return erro(naoAchei(n), "A Steam está no repositório multilib, que vem comentado. Libere com: sudo sed -i '/\\[multilib\\]/,/Include/s/^#//' /etc/pacman.conf e depois sudo pacman -Sy.");
    if (k === 'nvidia-container-toolkit' && s.distro !== 'arch' && !(d.ger === 'apt' ? s.fontes ?? '' : Object.keys(s.arquivos).filter(p => p.startsWith('/etc/yum.repos.d/')).map(p => s.arquivos[p]).join()).includes('libnvidia-container')) return erro(naoAchei(n), `Ele vem do repositório da NVIDIA, que não está na lista de fábrica.${d.ger === 'apt' ? ' Some o repositório e rode sudo apt update de novo.' : ''}`, 100);
    if (s.distro === 'arch' && !s.apt) return erro(naoAchei(n), 'Falta baixar a lista de programas. Rode sudo pacman -Sy antes.');
    chaves.push(k);
  }
  if (s.cheio) return erro(d.ger === 'apt' ? "E: You don't have enough free space in /var/cache/apt/archives/." : 'Error: Transaction test error: No space left on device', 'O disco encheu. Veja com df -h.', 100);
  return { chaves, novos: chaves.filter((k, i) => !S.tem(s, k) && chaves.indexOf(k) === i) };
}
function depoisDeInstalar(c, novos) {
  const { s, m } = c, d = S.distro(s), servicos = novos.map(k => S.PACOTES[k].servico).filter(Boolean);
  for (const k of novos) S.instalarPacote(s, k);
  if (d.liga) for (const n of servicos) { s.servicos[n].auto = true; S.subir(s, m, n); }
  c.arrumar();
  const falhou = servicos.find(n => s.servicos[n].falha);
  if (novos.includes('driver')) return REINICIAR;
  if (falhou) return `O ${falhou} foi instalado, mas não conseguiu subir. Veja o motivo com: systemctl status ${falhou}`;
  return !d.liga && servicos.length ? `No ${d.curto}, instalar não liga o serviço. Ligue agora e em toda partida com: sudo systemctl enable --now ${servicos[0]}` : undefined;
}
function removerPacotes(c, nomes, naoAchei) {
  const chaves = nomes.map(n => S.chavePacote(c.s, n)); const i = chaves.findIndex(k => !k || !S.tem(c.s, k)); if (i >= 0) return erro(naoAchei(nomes[i]));
  for (const k of chaves) { const n = S.PACOTES[k].servico; if (n && c.s.servicos[n]) { S.descer(c.s, n); delete c.s.servicos[n]; } if (k === 'driver') c.s.driver = c.s.driverAtivo = false; c.s.pacotes = c.s.pacotes.filter(x => x !== k); }
  c.arrumar(); return null;
}
const procurar = (c, t) => Object.keys(S.PACOTES).filter(k => S.nomePacote(c.s, k).includes(t ?? '')).map(k => S.nomePacote(c.s, k));
const soApt = f => (a, c) => S.distro(c.s).ger === 'apt' ? f(a, c) : naoExiste(c, c.nome, `O ${c.nome} é do Ubuntu e do Debian. No ${S.distro(c.s).curto}, instale com: ${instalaCom(c.s, 'nginx').replace(' nginx', ' programa')}`);
const so = (d, f) => (a, c) => S.distro(c.s).ger === d ? f(a, c) : naoExiste(c, c.nome, `O ${c.nome} é de outra família de Linux. No ${S.distro(c.s).curto}, instale com: ${instalaCom(c.s, 'nginx').replace(' nginx', ' programa')}`);
export function naoExiste(c, nome, dica) { return erro(c.s.distro === 'macos' ? `zsh: command not found: ${nome}` : c.s.distro === 'ubuntu' ? `${nome}: command not found` : `${S.shell(c.s)}: ${nome}: command not found${S.janela(c.s) ? '...' : ''}`, dica, 127); }

// ---- firewall
const APELIDO = { ssh: 22, openssh: 22, http: 80, https: 443, 'nginx http': 80, samba: 445, 'nginx full': 80, 'nginx https': 443, www: 80 };
const portaDe = t => APELIDO[t?.toLowerCase()] ?? (/^\d+(\/tcp|\/udp)?$/.test(t ?? '') ? parseInt(t, 10) : null);

const SMI = (c) => {
  const x = modeloVivo(c), placas = gpus(c.m).filter(g => !g.amd), uso = x ? S.medir(c.s, c.m, x).uso : [], risco = '+' + '-'.repeat(41) + '+' + '-'.repeat(24) + '+', l = (p, q) => `|${p.padEnd(41)}|${q.padStart(24)}|`;
  return ['+' + '-'.repeat(66) + '+', `|${' NVIDIA-SMI 580.95.05   Driver 580.95.05   CUDA Version: 13.0'.padEnd(66)}|`, risco, l(' GPU  Name', 'Memory-Usage '), l(' Fan  Temp   Pwr:Usage/Cap', 'GPU-Util '), risco,
    ...placas.toSorted((p, q) => q.banda - p.banda).flatMap((g, i) => { const on = uso[i] > 0; return [l(`   ${i}  ${S.nomeGpu(g)}`, `${Math.round((uso[i] ?? 0) * 1024) + 4}MiB / ${g.vram * 1024}MiB `), l(` ${on ? '62%   68C' : '30%   38C'}   ${on ? Math.round(g.watts * 0.85) : Math.round(g.watts * 0.07)}W / ${g.watts}W`, `${on ? 94 : 0}% `), risco]; }),
    ...(x ? ['| Processes:'.padEnd(67) + '|', `|    0   4410   ollama runner ${x.tag}`.padEnd(67) + '|', '+' + '-'.repeat(66) + '+'] : [])].join('\n');
};

export const SISTEMA = {
  whoami: (a, c) => quem(c), logname: (a, c) => c.s.usuario,
  id: (a, c) => c.root ? 'uid=0(root) gid=0(root) groups=0(root)' : `uid=1000(${c.s.usuario}) gid=1000(${c.s.usuario}) groups=1000(${c.s.usuario}),27(sudo)${c.s.grupoDocker === 'ativo' ? ',998(docker)' : ''}`,
  groups: (a, c) => c.root ? 'root' : `${c.s.usuario} sudo${c.s.grupoDocker === 'ativo' ? ' docker' : ''}`,
  hostname: (a, c) => a[0] === '-I' ? S.ipDe(c.s) : c.s.host,
  hostnamectl: (a, c) => tabela(` Static hostname: ${c.s.host}\n         Chassis: ${c.s.vm ? 'vm' : 'server'}\nOperating System: ${S.distro(c.s).nome}\n          Kernel: Linux ${S.distro(c.s).kernel}\n    Architecture: x86-64`),
  uname: (a, c) => { const o = opcoes(a).f, k = c.s.kernel ?? S.distro(c.s).kernel, x64 = c.s.arm ? 'aarch64' : 'x86_64'; return o.includes('a') ? `Linux ${c.s.host} ${k} #1 SMP PREEMPT_DYNAMIC ${x64} GNU/Linux` : [...(o || 's')].map(x => ({ s: 'Linux', r: k, m: x64, n: c.s.host, o: 'GNU/Linux', p: x64 })[x] ?? '').join(' '); },
  date(a) {
    const d = new Date(), z = n => String(n).padStart(2, '0'), f = a.find(x => x[0] === '+');
    if (!f) return quando() + ' ' + String(d.getTimezoneOffset() > 0 ? '-' : '+') + z(Math.abs(d.getTimezoneOffset()) / 60 | 0);
    const v = { Y: d.getFullYear(), y: z(d.getFullYear() % 100), m: z(d.getMonth() + 1), d: z(d.getDate()), H: z(d.getHours()), M: z(d.getMinutes()), S: z(d.getSeconds()), s: Math.floor(d / 1000), A: d.toLocaleDateString('en-US', { weekday: 'long' }), a: d.toLocaleDateString('en-US', { weekday: 'short' }), u: d.getDay() || 7 };
    return f.slice(1).replace(/%F/g, '%Y-%m-%d').replace(/%T/g, '%H:%M:%S').replace(/%([A-Za-z])/g, (x, k) => v[k] ?? x);
  },
  uptime: (a, c) => ` ${new Date().toTimeString().slice(0, 8)} up 12 min,  1 user,  load average: ${semFim(ler(c, '/proc/loadavg')).split(' ').slice(0, 3).join(', ')}`,
  env: (a, c) => `USER=${quem(c)}\nHOME=${c.root ? '/root' : S.casa(c.s)}\nSHELL=/bin/bash\nPWD=${c.s.cwd}\nPATH=/usr/local/bin:/usr/bin:/bin${Object.entries(c.s.vars).map(([k, v]) => `\n${k}=${v}`).join('')}`,
  sleep: a => [{ t: '', nl: false, ms: Math.min(5000, 1000 * (+a[0] || 0)) }],
  time(a, c) { const t0 = Math.random() * 0.02 + 0.004, cod = c.sh.invocar(a, c); c.erros({ t: `\nreal\t0m0.0${String(Math.round(t0 * 1000)).padStart(2, '0')}s\nuser\t0m0.002s\nsys\t0m0.003s`, c: 'tabela' }); return { cod }; },
  watch: (a, c) => { const r = opcoes(a, 'n').r; return { cod: c.sh.invocar(r.length === 1 ? ['bash', '-c', r[0]] : r, c), saida: [], dica: 'O watch de verdade repete isso a cada 2 segundos até você apertar Ctrl+C. Aqui ele mostra uma vez.' }; },
  nohup: (a, c) => ({ cod: c.sh.invocar(a, c) }),
  history: (a, c) => { if (a[0] === '-c') { c.s.historico = []; return ''; } return tabela(c.s.historico.slice(-(+a[0] || 200)).map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join('\n')); },
  clear: (a, c) => { c.acao = { tipo: 'limpar' }; return ''; },
  which: (a, c) => { const n = a.filter(x => x[0] !== '-'), r = n.filter(x => c.temComando(x)); return { saida: r.map(x => (['ollama'].includes(x) ? '/usr/local/bin/' : '/usr/bin/') + x).join('\n'), cod: +(r.length < n.length) }; },

  // ---- máquina
  lscpu: (a, c) => tabela(`Architecture:            ${c.s.arm ? 'aarch64' : 'x86_64'}\nCPU(s):                  ${nucleos(c.m)}\nVendor ID:               ${c.m.cpu.arm ? 'ARM' : intel(c.m) ? 'GenuineIntel' : 'AuthenticAMD'}\nModel name:              ${S.nomeCpu(c.m)}\nThread(s) per core:      ${nucleos(c.m) === c.m.cpu.nucleos ? 1 : 2}\nCore(s) per socket:      ${c.m.cpu.nucleos}${c.m.vm ? '\nHypervisor vendor:       KVM' : ''}`),
  nproc: (a, c) => String(nucleos(c.m)),
  free(a, c) {
    c.s.visto.free = true;
    const t = c.m.ram.gb * 0.97, u = ramUsada(c), h = opcoes(a).f, f = g => h.includes('h') ? (g < 10 ? g.toFixed(1) : Math.floor(g)) + 'Gi' : String(Math.round(g * (h.includes('g') ? 1 : h.includes('m') ? 1024 : 1048576))), p = x => x.padStart(12);
    return tabela(`${' '.repeat(7)}${['total', 'used', 'free', 'available'].map(p).join('')}\nMem:   ${[t, u, (t - u) * 0.8, t - u].map(x => p(f(x))).join('')}\nSwap:  ${[4, 0, 4].map(x => p(f(x))).join('')}`);
  },
  df(a, c) {
    const h = opcoes(a).f.includes('h'), g = n => (h ? humano(n * 1073741824) : String(Math.round(n * 1048576))).padStart(h ? 6 : 11), raiz = S.discos(c.m)[0];
    const linha = (d, t, u, p) => `${d.padEnd(15)} ${g(t)} ${g(u)} ${g(Math.max(0, t * 0.95 - u))} ${String(Math.min(100, Math.ceil(u / t / 0.95 * 100))).padStart(3)}% ${p}`;
    const l = [linha(S.parte(raiz.dev, 2), S.totalGB(c.m), Math.min(S.usadoGB(c.s), S.totalGB(c.m) * 0.95), '/')];
    for (const [p, d] of Object.entries(c.s.montagens)) l.push(linha(d, (d === '/dev/md0' ? tamanhoRaid(c) : S.discos(c.m).find(x => x.dev === d)?.disco.tb ?? 1) * 916, 0.03 + S.dentro(c.s, p).reduce((t, q) => t + (c.s.pesos[q] ?? 0), 0), p));
    c.s.visto.df = true;
    return tabela(`${'Filesystem'.padEnd(15)} ${(h ? 'Size' : '1K-blocks').padStart(h ? 6 : 11)} ${'Used'.padStart(h ? 6 : 11)} ${'Avail'.padStart(h ? 6 : 11)} Use% Mounted on\n${l.join('\n')}`);
  },
  lsblk(a, c) {
    const t = tb => tb < 0.5 ? Math.round(tb * 1000) + 'G' : tb === 1 ? '931.5G' : (tb * 0.9095).toFixed(1) + 'T', f = (n, z, k, m = '') => `${n.padEnd(14)}${z.padStart(7)} ${k.padEnd(5)} ${m}`.trimEnd(), onde = d => Object.entries(c.s.montagens).find(x => x[1] === d)?.[0];
    c.s.visto.lsblk = true;
    return tabela([f('NAME', 'SIZE', 'TYPE', 'MOUNTPOINTS'), ...S.discos(c.m).flatMap(({ slot, disco, dev }) => [f(dev.slice(5), t(disco.tb), 'disk', onde(dev)),
      ...(slot === 'disco' ? [f('├─' + S.parte(dev, 1).slice(5), '1G', 'part', '/boot/efi'), f('└─' + S.parte(dev, 2).slice(5), t(disco.tb), 'part', '/')] : c.s.raid?.slots.includes(slot) && !c.s.raid.fora.includes(slot) ? [f('└─md0', t(tamanhoRaid(c)), 'raid1', onde('/dev/md0'))] : [])])].join('\n'));
  },
  lspci(a, c) {
    c.s.visto.lspci = true;
    if (c.m.cpu.arm) return ['0001:00:00.0 PCI bridge: Broadcom Inc. and subsidiaries BCM2712 PCIe Bridge', ...(S.discos(c.m).some(d => d.disco.m2) ? ['0001:01:00.0 Non-Volatile memory controller: NVMe SSD Controller'] : []), '0002:01:00.0 Ethernet controller: Raspberry Pi Ltd RP1 PCIe 2.0 South Bridge'].join('\n');
    return [`00:00.0 Host bridge: ${intel(c.m) ? 'Intel Corporation Host Bridge' : 'Advanced Micro Devices, Inc. [AMD] Root Complex'}`,
      ...gpus(c.m).map((g, i) => `0${i + 1}:00.0 ${g.pro ? '3D controller' : 'VGA compatible controller'}: ${g.amd ? 'Advanced Micro Devices, Inc. [AMD/ATI]' : 'NVIDIA Corporation'} ${g.chip} [${S.nomeGpu(g).replace(/^(NVIDIA|AMD) /, '')}]`),
      ...(S.discos(c.m).some(d => d.disco.m2) && !c.m.vm ? ['04:00.0 Non-Volatile memory controller: NVMe SSD Controller'] : []), ...(c.m.rede ? [`06:00.0 Ethernet controller: ${c.m.rede.chip}`] : []), c.m.vm ? '05:00.0 Ethernet controller: Virtio network device' : '05:00.0 Ethernet controller: Realtek Semiconductor Co., Ltd. RTL8125 2.5GbE Controller',
      ...(intel(c.m) ? ['00:02.0 VGA compatible controller: Intel Corporation UHD Graphics'] : c.m.cpu.video ? [`0c:00.0 VGA compatible controller: Advanced Micro Devices, Inc. [AMD/ATI] ${c.m.cpu.soquete === 'AM4' ? 'Cezanne' : 'Raphael'}`] : [])].join('\n');
  },
  'nvidia-smi'(a, c) {
    if (!c.s.driverAtivo) return erro("NVIDIA-SMI has failed because it couldn't communicate with the NVIDIA driver. Make sure that the latest NVIDIA driver is installed and running.", REINICIAR, 9);
    if (!gpus(c.m).some(g => !g.amd)) return erro('No devices were found', 'Esta máquina não tem placa de vídeo NVIDIA.', 6);
    c.s.visto.smi = true;
    return { saida: tabela(SMI(c)), dica: modeloVivo(c) ? undefined : 'O driver está vendo a placa. A coluna da direita mostra a VRAM em uso e a total.' };
  },
  sysbench(a, c) {
    if (a[0] !== 'cpu') return tabela('Usage:\n  sysbench cpu [--threads=N] run', 'Mede quantas contas o processador faz por segundo.');
    const t = Math.min(256, +(a.find(x => /^--threads=/.test(x))?.split('=')[1] ?? 1)), e = 1850 * Math.min(t, c.m.cpu.nucleos) + 700 * Math.max(0, Math.min(t, nucleos(c.m)) - c.m.cpu.nucleos), livre = Math.max(0.1, 1 - (carga(c) - 0.08) / nucleos(c.m));
    return { saida: [{ t: `Running the test with following options:\nNumber of threads: ${t}`, ms: 1800 }, { t: `CPU speed:\n    events per second: ${(e * livre).toFixed(2)}`, c: 'tabela' }], dica: t === 1 ? `Com uma só thread você mede um núcleo. Para usar todos: sysbench cpu --threads=${nucleos(c.m)} run` : undefined };
  },
  glmark2(a, c) { const g = S.placasAtivas(c.s, c.m)[0]; return { saida: [{ t: `    GL_RENDERER:   ${g ? S.nomeGpu(g) : intel(c.m) ? 'Mesa Intel UHD Graphics' : 'AMD Radeon Graphics (integrada)'}`, ms: 1600 }, { t: `                                  glmark2 Score: ${Math.round((g?.fps || c.m.cpu.video || 1) * 92)}` }], dica: gpus(c.m).length && !g ? 'A placa de vídeo não entrou no teste, porque falta o driver.' : undefined }; },
  ficha(a, c) {
    const d = S.distro(c.s), [r, g, b] = d.cor.match(/\w\w/g).map(x => parseInt(x, 16)), k = `38;2;${r};${g};${b}`, lg = Math.max(...d.logo.map(x => x.length)) + 3, us = (S.usadoGB(c.s)).toFixed(0);
    const dados = [['', `${cor(c, k, c.s.usuario)}@${cor(c, k, c.s.host)}`], ['', '-'.repeat(c.s.usuario.length + c.s.host.length + 1)], ['OS', d.nome + ' x86_64'], ['Host', c.m.placa.nome.replace('Placa ', '')], ['Kernel', d.kernel], ['Packages', 412 + c.s.pacotes.length], ['Shell', 'bash 5.2'], ['CPU', `${S.nomeCpu(c.m)} (${nucleos(c.m)})`], ...gpus(c.m).map(g => ['GPU', S.nomeGpu(g)]), ['Memory', `${ramUsada(c).toFixed(1)} GiB / ${c.m.ram.gb} GiB`], ['Disk', `${us} GiB / ${Math.round(S.totalGB(c.m))} GiB`]];
    return tabela(Array.from({ length: Math.max(d.logo.length, dados.length) }, (_, i) => cor(c, k, (d.logo[i] ?? '').padEnd(lg)) + (dados[i] ? (dados[i][0] ? cor(c, k, dados[i][0]) + ': ' : '') + dados[i][1] : '')).join('\n'));
  },
  dmesg: (a, c) => { const { s, m } = c, l = [`Linux version ${S.distro(s).kernel}`, `smpboot: CPU0: ${S.nomeCpu(m)}`, `Memory: ${m.ram.gb * 1048576}K available`, ...S.discos(m).map(d => `${d.dev.slice(5)}: ${d.disco.nome}`), ...(s.raid ? [`md/raid1:md0: active with ${S.raidVivo(s, m).filter(Boolean).length} out of ${s.raid.slots.length} mirrors`] : []), ...(s.driverAtivo && gpus(m).some(g => !g.amd) ? ['nvidia: loading out-of-tree module taints kernel.', 'NVRM: loading NVIDIA UNIX x86_64 Kernel Module  580.95.05'] : []), ...(s.kernelLog ?? [])]; return l.map((x, i) => `[${(i * 0.73 + 0.01).toFixed(6).padStart(12)}] ${x}`).join('\n'); },

  // ---- processos
  ps(a, c) {
    const p = processos(c), tudo = /[aexA]/.test(a.join(''));
    if (!tudo) return tabela(`    PID TTY          TIME CMD\n   4001 pts/0    00:00:00 bash\n   4122 pts/0    00:00:00 ps`);
    return tabela([`${'USER'.padEnd(9)}${'PID'.padStart(6)} %CPU %MEM COMMAND`, ...p.map(x => `${x.u.slice(0, 8).padEnd(9)}${String(x.pid).padStart(6)} ${x.cpu.toFixed(1).padStart(4)} ${x.mem.toFixed(1).padStart(4)} ${x.cmd}`)].join('\n'));
  },
  top(a, c) {
    const p = processos(c).toSorted((x, y) => y.cpu - x.cpu || y.mem - x.mem), uso = Math.min(100, p.reduce((t, x) => t + x.cpu, 0) / nucleos(c.m)); c.s.visto.top = true;
    return { saida: tabela([`top - ${new Date().toTimeString().slice(0, 8)} up 12 min,  1 user,  load average: ${semFim(ler(c, '/proc/loadavg')).split(' ').slice(0, 3).join(', ')}`, `Tasks: ${p.length + 118} total,   ${p.filter(x => x.cpu > 5).length + 1} running`, `%Cpu(s): ${uso.toFixed(1)} us,  0.3 sy, ${(100 - uso).toFixed(1)} id`, `MiB Mem : ${(c.m.ram.gb * 993).toFixed(1)} total, ${(ramUsada(c) * 1024).toFixed(1)} used`, '', cor(c, '7', '    PID USER      %CPU  %MEM COMMAND           '), ...p.slice(0, 12).map(x => `${String(x.pid).padStart(7)} ${x.u.slice(0, 8).padEnd(9)}${x.cpu.toFixed(1).padStart(5)} ${x.mem.toFixed(1).padStart(5)} ${x.cmd}`)].join('\n')), dica: 'O top de verdade fica atualizando na tela até você apertar q. A coluna %CPU passa de 100 quando o programa usa vários núcleos.' };
  },
  kill(a, c) {
    const n = a.filter(x => x[0] !== '-').map(Number); if (!n.length || n.some(isNaN)) return erro('kill: usage: kill [-s sigspec] pid', 'Pegue o número do processo na coluna PID do ps aux ou do top.', 2);
    for (const k of n) { const p = processos(c).find(x => x.pid === k); if (!p) return erro(`${S.shell(c.s)}: kill: (${k}) - No such process`); if (!c.root && p.u !== c.s.usuario) return erro(`${S.shell(c.s)}: kill: (${k}) - Operation not permitted`, 'Esse processo é de outro usuário. Use sudo.'); if (p.servico) S.descer(c.s, p.servico); else c.s.processos = c.s.processos.filter(x => x.pid !== k); }
    return '';
  },
  pkill(a, c) { const n = a.find(x => x[0] !== '-'); const p = processos(c).filter(x => n && x.pid !== 1 && x.pid !== 4001 && x.cmd.includes(n)); return p.length ? SISTEMA.kill(p.map(x => String(x.pid)), c) : { cod: 1 }; },

  // ---- administração
  sudo(a, c) {
    let u = null; while (a[0]?.[0] === '-') { const x = a[0]; a = a.slice(1); if (x === '-u') { u = a[0]; a = a.slice(1); } else if (/^-[is]$/.test(x)) a = ['su', ...a]; else if (x !== '-E' && x !== '-H') return erro(`sudo: invalid option -- '${x.slice(1)}'`); }
    if (!a.length) return erro('usage: sudo command', 'Coloque um comando depois: sudo whoami');
    if (a[0] === 'cd') return erro('sudo: cd: command not found', 'O cd faz parte do próprio terminal, então não funciona com sudo. Use sudo ls para ver a pasta.');
    if (u && u !== 'root' && !new RegExp(`^${u.replace(/\W/g, '')}:`, 'm').test(c.s.arquivos['/etc/passwd'] ?? '') && !(u === 'postgres' && S.tem(c.s, 'postgresql'))) return erro(`sudo: unknown user ${u}`);
    const n = { ...c, root: !u || u === 'root', quem: u && u !== 'root' ? u : undefined }, cod = c.sh.invocar(a, n); if (n.acao) c.acao = n.acao; return { cod };
  },
  su(a, c) { if (!c.root) return erro('su: Authentication failure', 'O root não tem senha neste sistema. Use sudo -i.'); c.s.root = true; c.s.cwd = '/root'; return { saida: [], dica: 'Agora você é o administrador: tudo o que digitar vale para o sistema inteiro. Volte com exit.' }; },
  usermod(a, c) { if (!c.root) return erro('usermod: Permission denied.', DICA_SUDO); const g = a[a.findIndex(x => /G/.test(x)) + 1]; if (g !== 'docker' || !S.tem(c.s, 'docker')) return erro(`usermod: group '${g}' does not exist`, g === 'docker' ? 'O grupo nasce junto com o Docker. Instale antes.' : undefined, 6); if (c.s.grupoDocker !== 'ativo') c.s.grupoDocker = true; return { saida: [], dica: 'O grupo novo vale a partir do próximo login. Para usar já neste terminal: newgrp docker' }; },
  newgrp(a, c) { if (a[0] !== 'docker' || !c.s.grupoDocker) return erro(`newgrp: group '${a[0] ?? ''}' does not exist`, 'Entre no grupo antes: sudo usermod -aG docker $USER'); c.s.grupoDocker = 'ativo'; return ''; },
  reboot: (a, c) => desligar(c, 'reiniciar', 'reboot'), poweroff: (a, c) => desligar(c, 'desligar', 'power off'), shutdown: (a, c) => desligar(c, a.includes('-r') ? 'reiniciar' : 'desligar', 'power off'),
  exit(a, c) {
    if (c.s.root) { c.s.root = false; c.s.cwd = S.casa(c.s); return 'logout'; }
    if (c.s.vm) { c.s.fora = true; return `logout\nConnection to ${S.ipDe(c.s)} closed.`; }
    return { saida: 'logout', dica: 'Você está direto na máquina, então não há para onde sair. Para desligar, use sudo poweroff.' };
  },
  crontab(a, c) {
    const u = c.root ? 'root' : c.s.usuario, p = `/var/spool/cron/crontabs/${u}`, arq = a.find(x => x === '-' || x[0] !== '-');
    if (a[0] === '-l') return c.s.arquivos[p] ? semFim(c.s.arquivos[p]) : erro(`no crontab for ${u}`);
    if (a[0] === '-r') { delete c.s.arquivos[p]; return ''; }
    if (a[0] === '-e') { c.acao = { tipo: /vi/.test(c.s.vars.EDITOR ?? '') ? 'vim' : 'nano', caminho: p, mostra: '/tmp/crontab', texto: c.s.arquivos[p] ?? '# min hora dia mês semana comando\n', root: true }; return ''; }
    if (!arq) return erro('crontab: usage error', 'crontab -l mostra as tarefas e crontab -e abre no editor.');
    const t = arq === '-' ? c.stdin : ler(c, S.caminho(c.s, arq)); if (t == null) return erro(`${arq}: No such file or directory`);
    const ruim = linhas(t).findIndex(l => l.trim() && l.trim()[0] !== '#' && !tarefa(l)); if (ruim >= 0) return erro(`"-":${ruim + 1}: bad minute\nerrors in crontab file, can't install.`, 'Cada linha tem cinco campos de horário e depois o comando. Todo dia às 3h: 0 3 * * * /caminho/script.sh');
    c.s.arquivos[p] = t; return '';
  },
  systemctl(a, c) {
    const { s, m } = c, o = opcoes(a, 'ntp'), [verbo, ...nomes] = o.r, ACOES = ['start', 'stop', 'restart', 'enable', 'disable', 'reload'];
    if (verbo === 'daemon-reload') return c.root ? '' : erro('Failed to reload daemon: Interactive authentication required.', DICA_SUDO);
    if (!verbo || verbo === 'list-units' || o.l.failed) {
      const l = Object.entries(s.servicos).filter(([, x]) => !o.l.failed || x.falha), n = Math.max(12, ...l.map(x => x[0].length + 8)); s.visto.falhas ||= !!o.l.failed;
      return tabela([`  ${'UNIT'.padEnd(n)} LOAD   ACTIVE   SUB`, ...l.map(([k, x]) => `${x.falha ? cor(c, '1;31', '●') : ' '} ${(S.unidade(s, k) + '.service').padEnd(n)} loaded ${x.on ? 'active   running' : x.falha ? 'failed   failed' : 'inactive dead'}`), `\n${l.length} loaded units listed.`].join('\n'));
    }
    if (![...ACOES, 'status', 'is-active', 'is-enabled', 'cat'].includes(verbo) || !nomes.length) return erro(`Unknown command verb ${verbo}.`, 'Exemplo: systemctl status ssh');
    const saida = [];
    for (const bruto of nomes) {
      const n = bruto.replace(/\.service$/, '').replace(/^sshd$/, 'ssh').replace(/^cron(d|ie)$/, 'cron').replace(/^chronyd$/, 'chrony').replace(/^smbd?$/, 'samba'), x = Object.hasOwn(s.servicos, n) ? s.servicos[n] : null, u = S.unidade(s, n);
      if (!x) return { ...erro(`${verbo === 'status' ? '' : `Failed to ${verbo} ${u}.service: `}Unit ${u}.service could not be found.`, `Serviços instalados: ${Object.keys(s.servicos).join(', ') || 'nenhum'}.`, 4), saida };
      const e = S.SERVICOS[n] ?? { nome: n, cmd: n };
      if (verbo === 'is-active') return { saida: x.on ? 'active' : x.falha ? 'failed' : 'inactive', cod: x.on ? 0 : 3 };
      if (verbo === 'is-enabled') return { saida: x.auto ? 'enabled' : 'disabled', cod: x.auto ? 0 : 1 };
      if (verbo === 'cat') { saida.push({ t: `# /usr/lib/systemd/system/${u}.service\n[Unit]\nDescription=${e.nome}\n\n[Service]\nExecStart=${e.cmd}\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target` }); continue; }
      if (verbo === 'status') {
        s.visto['status-' + n] = x.on || 'falha'; const p = x.on ? cor(c, '1;32', '●') : x.falha ? cor(c, '1;31', '×') : '○';
        saida.push(...tabela(`${p} ${u}.service - ${e.nome}\n     Loaded: loaded (/usr/lib/systemd/system/${u}.service; ${x.auto ? 'enabled' : 'disabled'})\n     Active: ${x.on ? cor(c, '1;32', 'active (running)') : x.falha ? cor(c, '1;31', 'failed') + ' (Result: exit-code)' : 'inactive (dead)'} since ${quando()}${x.on ? `\n   Main PID: ${pid(n)} (${e.cmd.split(' ')[0].split('/').at(-1).replace(':', '')})` : ''}${(s.diario[n] ?? []).length ? '\n\n' + s.diario[n].slice(-5).join('\n') : ''}`));
        if (nomes.length === 1) return { saida, cod: x.on ? 0 : 3, dica: x.falha ? 'A linha mais importante é a última: ela diz por que o serviço não subiu.' : x.on || x.auto ? undefined : `Está parado e não liga sozinho. Para resolver os dois: sudo systemctl enable --now ${n}` };
        continue;
      }
      if (!c.root) return { ...erro(`Failed to ${verbo} ${u}.service: Interactive authentication required.`, DICA_SUDO), saida };
      if (verbo === 'reload' && !x.on) return { ...erro(`${u}.service is not active, cannot reload.`), saida };
      if (verbo === 'enable' || verbo === 'disable') { if (x.auto !== (verbo === 'enable')) saida.push({ t: verbo === 'enable' ? `Created symlink /etc/systemd/system/multi-user.target.wants/${u}.service → /usr/lib/systemd/system/${u}.service.` : `Removed "/etc/systemd/system/multi-user.target.wants/${u}.service".` }); x.auto = verbo === 'enable'; }
      if (verbo === 'stop' || (verbo === 'disable' && o.l.now)) S.descer(s, n);
      if (verbo === 'reload' && n === 'nginx') { const f = S.conferirNginx(s); if (f) { S.anotar(s, n, f); return { ...erro(`Job for nginx.service failed.\nSee "systemctl status nginx.service" and "journalctl -xeu nginx.service" for details.`, 'O site continua no ar com a configuração antiga. Veja o erro com sudo nginx -t.'), saida }; } s.siteAtivo = s.arquivos[S.distro(s).site]; }
      if (verbo === 'start' && x.on) continue;
      if (verbo === 'start' || verbo === 'restart' || (verbo === 'enable' && o.l.now)) { if (verbo === 'restart' && x.on) S.descer(s, n); const f = S.subir(s, m, n); if (f) return { ...erro(`Job for ${u}.service failed because the control process exited with error code.\nSee "systemctl status ${u}.service" and "journalctl -xeu ${u}.service" for details.`, `O motivo está no diário: journalctl -u ${n}`), saida }; }
    }
    return saida;
  },
  service: (a, c) => a[1] ? SISTEMA.systemctl([a[1], a[0]], c) : erro('Usage: service < option > | --status-all | [ service_name [ command ] ]'),
  journalctl(a, c) {
    const o = opcoes(a, 'unp'), n = (o.v.u ?? o.l.unit)?.replace(/\.service$/, '').replace(/^sshd$/, 'ssh').replace(/^smbd?$/, 'samba'); if (n) c.s.visto['diario-' + n] = true;
    const l = n ? c.s.diario[n] ?? [] : Object.values(c.s.diario).flat().sort(); return l.length ? l.slice(-(+(o.v.n ?? o.l.lines) || 30)).join('\n') : '-- No entries --';
  },
  nginx(a, c) {
    if (a[0] === '-v') return 'nginx version: nginx/1.24.0'; if (c.s.caixa) return a[0] === '-t' ? 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful' : ''; if (!c.root) return erro('nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)', DICA_SUDO);
    if (a[0] === '-s' && a[1] === 'reload') return SISTEMA.systemctl(['reload', 'nginx'], c); c.s.visto.nginxt = true;
    const e = S.conferirNginx(c.s); return e ? erro(`${e}\nnginx: configuration file /etc/nginx/nginx.conf test failed`, 'O número depois dos dois-pontos é a linha com problema. Às vezes o erro está no fim da linha anterior.') : `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful`;
  },

  // ---- pacotes
  apt: soApt((a, c) => {
    const { s } = c, [sub, ...nomes] = opcoes(a, 'o').r;
    if (sub === 'search') return procurar(c, nomes[0]).map(n => `${cor(c, '32', n)}/stable amd64`).join('\n');
    if (sub === 'list') return s.pacotes.map(k => `${S.nomePacote(s, k)}/now [installed]`).join('\n');
    if (sub === 'show') { const k = S.chavePacote(s, nomes[0]); return k ? `Package: ${nomes[0]}\nDownload-Size: ${S.PACOTES[k].mb} MB\nInstalled: ${S.tem(s, k) ? 'yes' : 'no'}` : erro('E: No packages found'); }
    if (!['update', 'upgrade', 'full-upgrade', 'dist-upgrade', 'install', 'remove', 'purge', 'autoremove', 'clean'].includes(sub)) return erro(`E: Invalid operation ${sub ?? ''}`, 'Os mais usados são apt update, apt upgrade, apt install e apt remove.', 100);
    if (!c.root) return erro(`E: Could not open lock file ${sub === 'update' ? '/var/lib/apt/lists/lock' : '/var/lib/dpkg/lock-frontend'} - open (13: Permission denied)`, 'Instalar programas muda o sistema inteiro, então precisa de sudo na frente.', 100);
    if (sub === 'update') {
      s.apt = true; const extras = Object.keys(s.arquivos).filter(p => /^\/etc\/apt\/sources\.list\.d\/.+\.list$/.test(p)).map(p => s.arquivos[p] ?? ''), semChave = extras.find(t => /signed-by=/.test(t) ? !S.existe(s, t.match(/signed-by=([^\]\s]+)/)[1]) : t.trim()); if (semChave !== undefined) return erro('W: GPG error: https://nvidia.github.io/libnvidia-container/stable/deb/amd64 InRelease: The following signatures couldn\'t be verified because the public key is not available: NO_PUBKEY DDCAE044F796ECB0\nE: The repository is not signed.', 'Falta a chave que prova que os pacotes são mesmo da NVIDIA, ou a linha do repositório não diz onde ela está.', 100); s.fontes = [s.arquivos['/etc/apt/sources.list'] ?? '', ...extras].join('\n'); const u = s.distro === 'ubuntu', b = u ? 'http://archive.ubuntu.com/ubuntu noble' : 'http://deb.debian.org/debian trixie';
      return [{ t: `Hit:1 ${b} InRelease`, ms: 300 }, { t: `Get:2 ${b}-updates InRelease [126 kB]`, ms: 400 }, { t: `Get:3 ${u ? 'http://security.ubuntu.com/ubuntu noble' : 'http://security.debian.org/debian-security trixie'}-security InRelease [126 kB]`, ms: 500 }, { t: 'Reading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.' }];
    }
    if (sub === 'clean' || sub === 'autoremove') return '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.';
    if (/upgrade/.test(sub)) return [{ t: 'Reading package lists... Done', ms: 300 }, { t: 'Calculating upgrade... Done', ms: 500 }, { t: '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.' }];
    if (!nomes.length) return erro('E: faltou o nome do pacote', 'Exemplo: sudo apt install nginx', 100);
    if (sub !== 'install') return removerPacotes(c, nomes, n => `E: Unable to locate package ${n}`) ?? nomes.map(n => `Removing ${n} ...`).join('\n');
    const r = resolver(c, nomes, n => `E: Unable to locate package ${n}`); if (r.erro) return r;
    if (!r.novos.length) return `${nomes[0]} is already the newest version.\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.`;
    const mb = r.novos.reduce((t, k) => t + S.PACOTES[k].mb, 0), dica = depoisDeInstalar(c, r.novos), n = r.novos.map(k => S.nomePacote(s, k));
    return { saida: [{ t: 'Reading package lists... Done', ms: 250 }, { t: 'Building dependency tree... Done', ms: 250 }, { t: `The following NEW packages will be installed:\n  ${n.join(' ')}\n0 upgraded, ${n.length} newly installed, 0 to remove and 0 not upgraded.\nNeed to get ${mb.toFixed(1)} MB of archives.`, ms: 300 }, ...(a.some(x => /^-y|^--yes/.test(x)) ? [] : [{ t: 'Do you want to continue? [Y/n] Y', ms: 500 }]), ...n.flatMap(x => [{ t: `Unpacking ${x} ...`, ms: 300 + Math.min(1200, mb * 4) }, { t: `Setting up ${x} ...`, ms: 400 }]), ...(r.novos.includes('driver') ? [{ t: 'update-initramfs: Generating /boot/initrd.img', ms: 600 }] : [])], dica };
  }),
  snap(a, c) {
    if (c.s.distro !== 'ubuntu') return naoExiste(c, 'snap', 'O snap é a loja do Ubuntu.'); if (a[0] === 'list') return `Name     Version  Publisher\n${S.tem(c.s, 'aws-cli') ? 'aws-cli  2.32.9   aws' : ''}`; if (a[0] !== 'install') return erro(`error: unknown command "${a[0] ?? ''}"`, 'Aqui o snap instala o comando da AWS: sudo snap install aws-cli --classic');
    const n = a.slice(1).find(x => x[0] !== '-'); if (n !== 'aws-cli') return erro(`error: snap "${n ?? ''}" not found`, 'Neste simulador o snap só tem o aws-cli. O resto vem pelo apt.'); if (!c.root) return erro('error: access denied (try with sudo)', DICA_SUDO);
    if (!a.includes('--classic')) return erro('error: This revision of snap "aws-cli" was published using classic confinement and thus may perform\n       arbitrary system changes outside of the security sandbox that snaps are usually confined to,\n       which may put your system at risk.', 'Este programa precisa mexer nos seus arquivos. Se confia nele, acrescente --classic.');
    S.instalarPacote(c.s, 'aws-cli'); return [{ t: 'Download snap "aws-cli"', ms: 900 }, { t: 'aws-cli (v2/stable) 2.32.9 from Amazon Web Services (aws✓) installed' }];
  },
  dpkg: soApt((a, c) => { if (a[0] === '-l') return c.s.pacotes.map(k => `ii  ${S.nomePacote(c.s, k)}`).join('\n'); if (a[0] === '--add-architecture') return c.root ? '' : erro('dpkg: error: requested operation requires superuser privilege', DICA_SUDO); return erro('dpkg: error: need an action option', 'Para instalar programas, use apt install.', 2); }),
  'ubuntu-drivers'(a, c) {
    if (c.s.distro !== 'ubuntu') return naoExiste(c, 'ubuntu-drivers', `Esse atalho só existe no Ubuntu. Aqui: ${instalaCom(c.s, 'driver')}`);
    const tem = gpus(c.m).some(g => !g.amd); if (!tem) return erro('No drivers found for installation.', gpus(c.m).length ? 'Placas AMD não precisam: o driver delas já vem no Linux.' : 'Não há placa de vídeo NVIDIA nesta máquina.');
    if (a[0] === 'list' || a[0] === 'devices') return 'nvidia-driver-580, (kernel modules provided by linux-modules-nvidia-580-generic)'; if (!['install', 'autoinstall'].includes(a[0])) return tabela('Usage: ubuntu-drivers [OPTIONS] COMMAND\n\n  devices  Show all devices which need drivers\n  install  Install a driver');
    return c.s.driver ? 'All the available drivers are already installed.' : SISTEMA.apt(['install', '-y', 'nvidia-driver-580'], c);
  },
  dnf: so('dnf', (a, c) => {
    const { s } = c, [sub, ...nomes] = opcoes(a).r;
    if (sub === 'search') return procurar(c, nomes[0]).map(n => `${n}.x86_64`).join('\n'); if (sub === 'list') return s.pacotes.map(k => S.nomePacote(s, k) + '.x86_64').join('\n');
    if (!['install', 'remove', 'upgrade', 'update', 'check-update', 'autoremove'].includes(sub)) return erro(`Unknown argument "${sub ?? ''}" for command "dnf5".`, 'Os mais usados são dnf install, dnf remove e dnf upgrade.', 2);
    if (sub === 'check-update') return ''; if (!c.root) return erro('The requested operation requires superuser privileges. Please log in as a user with elevated rights, or use the "--assumeno" or "--downloadonly" options to run the command without modifying the system state.', DICA_SUDO);
    if (sub === 'upgrade' || sub === 'update' || sub === 'autoremove') return [{ t: 'Updating and loading repositories:', ms: 600 }, { t: 'Repositories loaded.\nNothing to do.' }];
    if (nomes[0] === S.LINK_RPMFUSION) { s.rpmfusion = true; return [{ t: 'Updating and loading repositories:', ms: 500 }, { t: 'Installing: rpmfusion-nonfree-release   noarch   43-1', ms: 600 }, { t: 'Complete!' }]; }
    if (!nomes.length) return erro('Missing positional argument "specs"', 'Exemplo: sudo dnf install nginx', 2);
    const falta = n => `Failed to resolve the transaction:\nNo match for argument: ${n}`; if (sub === 'remove') return removerPacotes(c, nomes, falta) ?? nomes.map(n => `Removing ${n}`).join('\n') + '\nComplete!';
    const r = resolver(c, nomes, falta); if (r.erro) return r; if (!r.novos.length) return `Package "${nomes[0]}" is already installed.\nNothing to do.`;
    const dica = depoisDeInstalar(c, r.novos), n = r.novos.map(k => S.nomePacote(s, k)), mb = r.novos.reduce((t, k) => t + S.PACOTES[k].mb, 0);
    return { saida: [{ t: 'Updating and loading repositories:', ms: 400 }, { t: 'Repositories loaded.', ms: 200 }, { t: `Package           Arch    Repository   Size\nInstalling:\n${r.novos.map(k => ` ${S.nomePacote(s, k).padEnd(17)}x86_64  ${['driver', 'steam'].includes(k) ? 'rpmfusion' : s.distro === 'rocky' ? 'appstream' : 'fedora'}     ${S.PACOTES[k].mb} MiB`).join('\n')}`, c: 'tabela', ms: 400 }, ...n.map((x, i) => ({ t: `[${i + 1}/${n.length}] Installing ${x}`, ms: 500 + Math.min(1500, mb * 4) })), { t: 'Complete!' }], dica: r.novos.includes('driver') ? 'O akmod compila o driver para o seu kernel. Espere uns 5 minutos na vida real, e depois reinicie: sudo reboot' : dica };
  }),
  pacman: so('pacman', (a, c) => {
    const { s } = c, o = opcoes(a), S1 = o.f.includes('S'), nomes = o.r;
    if (o.f.includes('Q')) return s.pacotes.map(k => S.nomePacote(s, k)).join('\n'); if (S1 && o.f.includes('s')) return procurar(c, nomes[0]).map(n => `extra/${n}`).join('\n');
    if (!S1 && !o.f.includes('R')) return erro('error: no operation specified (use -h for help)', 'O pacman usa letras: -S instala, -Sy atualiza a lista, -R remove, -Ss procura.');
    if (!c.root) return erro('error: you cannot perform this operation unless you are root.', DICA_SUDO);
    const falta = n => `error: target not found: ${n}`; if (!S1) return removerPacotes(c, nomes, falta) ?? nomes.map(n => `removing ${n}...`).join('\n');
    const saida = []; if (o.f.includes('y')) { s.apt = true; s.fontes = s.arquivos['/etc/pacman.conf']; const multi = /^\[multilib\]/m.test(s.fontes); saida.push({ t: ':: Synchronizing package databases...', ms: 300 }, { t: ` core downloading...\n extra downloading...${multi ? '\n multilib downloading...' : ''}`, ms: 600 }); }
    if (o.f.includes('u')) saida.push({ t: ':: Starting full system upgrade...\n there is nothing to do', ms: 300 }); if (!nomes.length) return saida.length ? saida : erro('error: no targets specified (use -h for help)');
    const r = resolver(c, nomes, falta); if (r.erro) return { ...r, saida }; if (!r.novos.length) return `warning: ${nomes[0]} is up to date -- skipping`;
    const dica = depoisDeInstalar(c, r.novos), n = r.novos.map(k => S.nomePacote(s, k)), mb = r.novos.reduce((t, k) => t + S.PACOTES[k].mb, 0);
    return { saida: [...saida, { t: `resolving dependencies...\nlooking for conflicting packages...\n\nPackages (${n.length}) ${n.join('  ')}\n\nTotal Download Size:  ${mb.toFixed(2)} MiB`, ms: 500 }, ...(o.l.noconfirm ? [] : [{ t: ':: Proceed with installation? [Y/n] Y', ms: 400 }]), ...n.map((x, i) => ({ t: `(${i + 1}/${n.length}) installing ${x}`, ms: 500 + Math.min(1500, mb * 4) }))], dica };
  }),
  steam(a, c) {
    if (c.root) return erro('Error: Do not run Steam as root!', 'A Steam roda com o seu usuário comum, sem sudo.');
    const g = gpus(c.m)[0]; if (g && !g.amd && !c.s.driverAtivo) return erro('glXChooseVisual failed\nError: Could not find required OpenGL entry point', c.s.driver ? REINICIAR : `A placa de vídeo está sem driver. Instale com: ${c.s.distro === 'ubuntu' ? 'sudo ubuntu-drivers install' : instalaCom(c.s, 'driver')}`);
    c.s.visto.jogo = true; c.acao = { tipo: 'jogar' }; return [{ t: 'Steam runtime environment up-to-date!', ms: 500 }, { t: 'Abrindo o jogo...', ms: 500 }];
  },

  // ---- rede
  ip: (a, c) => /^r/.test(a[0] ?? '') ? `default via ${c.s.vm ? '203.0.113.1' : '192.168.0.1'} dev ${c.s.vm ? 'ens3' : 'enp5s0'}` : tabela(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: ${c.s.vm ? 'ens3' : 'enp5s0'}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet ${cor(c, '35', S.ipDe(c.s))}/24 scope global${c.s.servicos.docker?.on ? '\n3: docker0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet 172.17.0.1/16 scope global docker0' : ''}`),
  ping(a, c) {
    const o = opcoes(a, 'ciW'), h = o.r[0]; if (!h) return erro('ping: usage error: Destination address required', 'Exemplo: ping -c 3 8.8.8.8', 2);
    const casa = ['localhost', '127.0.0.1', c.s.host, S.ipDe(c.s)].includes(h), local = /^192\.168\.0\.1$/.test(h); if (!casa && !local && !/^\d+(\.\d+){3}$|\.\w{2,}$/.test(h)) return erro(`ping: ${h}: Name or service not known`, undefined, 2);
    const ms = casa ? 0.04 : local ? 0.6 : 11, n = Math.min(10, +(o.v.c ?? 4)); return [{ t: `PING ${h} 56(84) bytes of data.` }, ...Array.from({ length: n }, (_, i) => ({ t: `64 bytes from ${h}: icmp_seq=${i + 1} ttl=${casa ? 64 : 117} time=${(ms * (1 + Math.random() * 0.2)).toFixed(casa ? 3 : 1)} ms`, ms: 450 })), { t: `\n--- ${h} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss` }];
  },
  ss(a, c) { c.s.visto.ss = true; const p = S.portas(c.s), nome = c.root && /p/.test(a.join('')); return { saida: tabela([`State   Local Address:Port    ${nome ? 'Process' : ''}`, ...p.map(x => `LISTEN  ${((x.geral ? '0.0.0.0:' : '127.0.0.1:') + x.porta).padEnd(22)}${nome ? `users:(("${x.proc}",pid=${pid(x.caixa?.nome ?? ({ sshd: 'ssh', postgres: 'postgresql' }[x.proc] ?? x.proc))}))` : ''}`)].join('\n')), dica: /p/.test(a.join('')) && !c.root ? 'Para ver qual programa usa cada porta, coloque sudo na frente.' : undefined }; },
  curl(a, c) {
    let dados, arquivo, url, metodo, ca, cab = false, mudo = false, falha = false;
    for (let i = 0; i < a.length; i++) {
      if (/^(-d|--data|--data-raw|--json)$/.test(a[i])) dados = a[++i] ?? ''; else if (a[i] === '-o') arquivo = a[++i]; else if (['-H', '-u', '-m', '-w'].includes(a[i])) i++; else if (a[i] === '-X' || a[i] === '--request') metodo = a[++i]; else if (a[i] === '--cacert') ca = a[++i];
      else if (/^-[A-Za-z]+$/.test(a[i])) { if (a[i].includes('I')) cab = true; if (a[i].includes('s')) mudo = true; if (a[i].includes('f')) falha = true; if (a[i].includes('O')) arquivo = (a.find(x => /\//.test(x)) ?? '').split('/').at(-1); if (a[i].endsWith('o')) arquivo = a[++i]; } else if (a[i][0] !== '-') url = a[i];
    }
    if (!url) return erro("curl: try 'curl --help' for more information", 'Diga o endereço: curl localhost', 2);
    const [, host = '', porta = /^https/.test(url) ? '443' : '80', rota = ''] = url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?\/?(.*)$/) ?? [], calado = (r) => mudo && !a.join(' ').includes('S') ? { cod: r.cod } : r;
    const entregar = t => { if (!arquivo) return semFim(t); if (arquivo === '/dev/null') return ''; const e = S.gravar(c.s, S.caminho(c.s, arquivo), t, c.root); c.arrumar(); return e ? erro(`curl: (23) Failure writing output to destination: ${arquivo}: ${e}`, e === 'Permission denied' ? DICA_SUDO : undefined, 23) : ''; };
    if (/^(www\.)?ollama\.com$/.test(host) && rota === 'install.sh') return entregar(INSTALADOR);
    if (BAIXAR[host + '/' + rota]) return entregar(BAIXAR[host + '/' + rota]);
    if (['ifconfig.me', 'icanhazip.com', 'api.ipify.org'].includes(host)) return c.s.vm ? S.ipDe(c.s) : '198.51.100.7';
    if (!['localhost', '127.0.0.1', S.ipDe(c.s), c.s.host].includes(host)) return calado(erro(`curl: (6) Could not resolve host: ${host}`, 'O simulador não acessa a internet. Aqui o curl fala com esta máquina e baixa o instalador do Ollama.', 6));
    const recusa = d => calado(erro(`curl: (7) Failed to connect to ${host} port ${porta}: Couldn't connect to server`, d, 7)), dono = S.portas(c.s).find(p => p.porta === +porta);
    if (!dono) return recusa(porta === '80' ? S.tem(c.s, 'nginx') ? 'O nginx está parado. Veja por que com: systemctl status nginx' : 'Nada responde na porta 80. Falta instalar um servidor web, como o nginx.' : porta === '11434' ? 'O Ollama não está no ar.' : 'Nenhum programa está escutando nessa porta. Veja as abertas com ss -tulpn.');
    if ((dono.proc === 'ollama' || (dono.caixa?.imagem === 'ollama/ollama' && dono.dentro === 11434)) && rota) {
      if (rota === 'api/tags') return JSON.stringify({ models: c.s.modelos.map(name => ({ name })) }); if (rota !== 'api/generate') return '404 page not found';
      let p; try { p = JSON.parse(dados ?? ''); } catch { return erro('{"error":"invalid JSON"}', 'O texto depois de -d precisa ser JSON, entre aspas simples por fora e duplas por dentro.'); }
      const x = c.s.modelos.includes(p?.model) && S.achar(p.model); if (!x) return erro(JSON.stringify({ error: `model '${p?.model}' not found` }), 'Veja os modelos baixados com ollama list.');
      const g = gerar(c, x, String(p.prompt ?? '')); if (g.erro) return g; c.s.visto.api = true; const partes = g.texto.match(/[^]{1,4}/g);
      if (p.stream === false) return { saida: [{ t: '', nl: false, ms: Math.min(6000, g.espera + partes.length / g.r.tps * 1000) }, { t: JSON.stringify({ model: x.tag, response: g.texto, done: true, eval_count: partes.length }) }], dica: 'Esta é a mesma porta que um site ou aplicativo seu usaria para falar com o modelo.' };
      return { saida: [{ t: '', nl: false, ms: g.espera }, ...partes.map(response => ({ t: JSON.stringify({ model: x.tag, response, done: false }), ms: 1000 / g.r.tps }))], dica: 'Com "stream": false a resposta vem inteira, em um só JSON.' };
    }
    if (dono.proc === 'aws-emulator' && !dono.funcao) {
      if (!/^https:/.test(url)) return calado(erro('curl: (52) Empty reply from server', 'O emulador só fala HTTPS: use https:// no começo.', 52));
      if (!a.includes('-k') && !(ca && c.ler(S.caminho(c.s, ca.replace(/^~/, S.casa(c.s))))?.includes('do emulador'))) return calado(erro('curl: (60) SSL certificate problem: unable to get local issuer certificate', 'O certificado é do próprio emulador. Mostre-o ao curl: --cacert ~/.aws/emulator/9297/ca.pem', 60));
      return rota === '__admin/health' ? 'ok' : { saida: '<Error><Code>MissingAuthenticationToken</Code></Error>', dica: 'Os serviços só atendem pedidos assinados. É isso que o comando aws faz por você.' };
    }
    const r = S.responder(c.s, +porta, rota, { metodo: metodo ?? (dados === undefined ? 'GET' : 'POST'), corpo: dados }); if (r.funcao && r.status >= 500) return { saida: r.html, dica: `A função ${r.funcao} deu erro. O motivo está no diário: aws logs tail /aws/lambda/${r.funcao}` }; if (r.corta) return calado(erro('curl: (56) Recv failure: Connection reset by peer', `A porta ${porta} leva à porta ${dono.dentro} do contêiner ${dono.caixa.nome}, e lá dentro ninguém atende nela. Compare com docker ps e docker logs ${dono.caixa.nome}.`, 56)); if (!r.status) return calado(erro('curl: (52) Empty reply from server', `Quem atende nessa porta é o ${dono.proc}, que não fala HTTP.`, 52));
    if (r.status === 200 && !/Welcome to nginx/.test(r.html) && !rota) c.s.visto.pagina = true;
    if (falha && r.status >= 400) return calado(erro(`curl: (22) The requested URL returned error: ${r.status}`, undefined, 22));
    return cab ? `HTTP/1.1 ${r.status} ${{ 200: 'OK', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error', 502: 'Bad Gateway' }[r.status]}\nServer: nginx\nContent-Type: text/html\nContent-Length: ${r.html.length}` : r.status === 500 ? { saida: entregar(r.html), dica: `O programa respondeu que quebrou. Veja o motivo com docker logs ${dono.caixa?.nome ?? ''}` } : r.status === 403 && dono.caixa ? { saida: entregar(r.html), dica: `O nginx do contêiner não achou uma página que ele possa ler. Olhe por dentro: docker exec ${dono.caixa.nome} ls -l /usr/share/nginx/html` } : r.status === 403 ? { saida: entregar(r.html), dica: 'O servidor web achou o arquivo, mas não tem permissão para ler. Confira com ls -l e veja o motivo em /var/log/nginx/error.log.' } : r.status === 502 ? { saida: entregar(r.html), dica: 'O nginx está no ar, mas o programa para quem ele repassa o pedido não respondeu.' } : entregar(r.html);
  },
  wget(a, c) { const u = a.find(x => x[0] !== '-'); if (!u) return erro('wget: missing URL'); const n = u.replace(/^https?:\/\//, '').split('/')[1] || 'index.html', r = SISTEMA.curl(['-s', '-S', '-o', n, u], c); return r.erro ? r : `'${n}' saved`; },
  ufw(a, c) {
    if (!c.root) return erro('ERROR: You need to be root to run this script', DICA_SUDO); const f = c.s.fw, t = a.join(' ').toLowerCase();
    if (a[0] === 'status') return tabela(f.ativo ? `Status: active\n\nTo                         Action      From\n--                         ------      ----\n${f.portas.map(p => `${(p + '/tcp').padEnd(27)}ALLOW       Anywhere`).join('\n')}` : 'Status: inactive');
    if (t.endsWith('enable') && a.at(-1) === 'enable') { if (c.s.vm && !f.portas.includes(22)) return erro('Command may disrupt existing ssh connections. Proceed with operation (y|n)? n\nAborted', 'Você está dentro do servidor por SSH. Ligar o firewall sem liberar a porta 22 trancaria você do lado de fora. Antes: sudo ufw allow OpenSSH'); f.ativo = true; return 'Firewall is active and enabled on system startup'; }
    if (a[0] === 'disable') { f.ativo = false; return 'Firewall stopped and disabled on system startup'; } if (a[0] === 'reload') return 'Firewall reloaded'; if (a[0] === 'default') return `Default ${a[2] ?? 'incoming'} policy changed to '${a[1] ?? 'deny'}'`;
    const apaga = a[0] === 'delete', r = apaga ? a.slice(1) : a, p = portaDe(r.slice(1).join(' ')) ?? portaDe(r[1]); if (!['allow', 'deny'].includes(r[0])) return erro('ERROR: Invalid syntax', 'Exemplos: ufw allow 80/tcp, ufw enable, ufw status'); if (!p) return erro(`ERROR: Could not find a profile matching '${r.slice(1).join(' ')}'`, 'Use o número da porta, como 80/tcp, ou um nome, como OpenSSH.');
    f.portas = f.portas.filter(x => x !== p); if (!apaga && r[0] === 'allow') f.portas.push(p); return apaga ? 'Rule deleted' : f.ativo ? 'Rule added' : 'Rules updated';
  },
  'firewall-cmd'(a, c) {
    const f = c.s.fw, o = opcoes(a).l; if (!c.root) return erro('Authorization failed.\n    Make sure polkit agent is running or run the application as superuser.', DICA_SUDO, 253);
    if (o.state) return 'running'; if (o.reload) { f.portas = [...f.perm]; return 'success'; }
    if (o['list-all'] || o['list-ports'] || o['list-services']) { const l = o.permanent ? f.perm : f.portas; return tabela(`public (active)\n  services: ${l.map(p => ({ 22: 'ssh', 80: 'http', 443: 'https' })[p]).filter(Boolean).join(' ')}\n  ports: ${l.filter(p => ![22, 80, 443].includes(p)).map(p => p + '/tcp').join(' ')}`); }
    const p = portaDe(o['add-service'] ?? o['add-port'] ?? o['remove-service'] ?? o['remove-port']); if (!p) return erro(`Error: INVALID_SERVICE: ${o['add-service'] ?? ''}`, 'Exemplo: sudo firewall-cmd --permanent --add-service=http', 101);
    const tira = o['remove-service'] || o['remove-port'], k = o.permanent ? 'perm' : 'portas'; f[k] = f[k].filter(x => x !== p); if (!tira) f[k].push(p); return { saida: 'success', dica: o.permanent ? 'Com --permanent, a regra fica guardada mas só vale depois de: sudo firewall-cmd --reload' : 'Sem --permanent, essa regra some quando o servidor reiniciar.' };
  },
  ssh: (a, c) => a.length ? erro(`ssh: connect to host ${a.at(-1).split('@').at(-1)} port 22: No route to host`, 'O simulador tem uma máquina só. O ssh funciona do seu notebook para o servidor da nuvem.', 255) : tabela('usage: ssh [-i identity_file] [-p port] destination'),
  'ssh-keygen'(a, c) { const d = (c.root ? '/root' : S.casa(c.s)) + '/.ssh'; S.criarPasta(c.s, d); c.s.perm[d] = '700'; c.s.arquivos[d + '/id_ed25519'] = '-----BEGIN OPENSSH PRIVATE KEY-----\n(chave de exemplo do simulador)\n-----END OPENSSH PRIVATE KEY-----\n'; c.s.perm[d + '/id_ed25519'] = '600'; c.s.arquivos[d + '/id_ed25519.pub'] = `ssh-ed25519 AAAAexemplo ${c.s.usuario}@${c.s.host}\n`; return { saida: `Generating public/private ed25519 key pair.\nYour identification has been saved in ${d}/id_ed25519\nYour public key has been saved in ${d}/id_ed25519.pub`, dica: 'A chave .pub pode ser entregue a qualquer servidor. A outra nunca sai da sua máquina.' }; },
  'fail2ban-client'(a, c) { if (!c.root) return erro('ERROR  Permission denied to socket: /var/run/fail2ban/fail2ban.sock, (you must be root)', DICA_SUDO, 255); c.s.visto.banidos = !!c.s.servicos['fail2ban']?.on; return c.s.servicos['fail2ban']?.on ? tabela(a[1] === 'sshd' ? 'Status for the jail: sshd\n|- Filter\n|  `- Total failed:     37\n`- Actions\n   |- Currently banned: 3\n   `- Banned IP list:   198.51.100.23 198.51.100.81 203.0.113.99' : 'Status\n|- Number of jail:      1\n`- Jail list:   sshd') : erro('ERROR  Failed to access socket path: /var/run/fail2ban/fail2ban.sock. Is fail2ban running?', 'Ligue com: sudo systemctl enable --now fail2ban', 255); },

  truncate(a, c) { if (!a.length) return erro("truncate: you must specify either '--size' or '--reference'", 'Exemplo: sudo truncate -s 0 arquivo.log esvazia sem apagar.'); const n = a.at(-1), p = S.caminho(c.s, n ?? ''), e = a[0] !== '-s' || a[1] !== '0' ? 'use -s 0' : S.existe(c.s, p) ? S.gravar(c.s, p, '', c.root) : 'No such file or directory'; c.arrumar(); return e ? erro(`truncate: cannot open '${n}' for writing: ${e}`, e === 'Permission denied' ? DICA_SUDO : 'Exemplo: sudo truncate -s 0 arquivo.log esvazia sem apagar.') : ''; },

  // ---- discos
  mdadm(a, c) {
    const { s, m } = c, o = opcoes(a, 'lnC'), devs = o.r.filter(x => /^\/dev\/(sd|nvme|vd)/.test(x)), acha = d => S.discos(m).find(x => x.dev === d); if (!c.root) return erro('mdadm: must be super-user to perform this action', DICA_SUDO);
    if (o.l.create || o.f.includes('C')) {
      const n = +(o.l['raid-devices'] ?? o.v.n), nivel = String(o.l.level ?? o.v.l ?? ''); if (s.raid) return erro('mdadm: /dev/md0 is already in use.');
      if (!/^(raid)?1$|^mirror$/.test(nivel)) return erro('mdadm: a RAID level is needed to create an array.', 'Este simulador faz o espelhamento, que é o nível 1: --level=1'); if (n !== devs.length) return erro(`mdadm: You have listed ${devs.length} devices, but the array needs ${n || '?'}.`, 'O número em --raid-devices precisa bater com os discos que você listou.');
      for (const d of devs) { const x = acha(d); if (!x) return erro(`mdadm: cannot open ${d}: No such file or directory`, 'Veja os nomes dos discos com lsblk.'); if (x.slot === 'disco') return erro(`mdadm: ${d} is busy - skipping`, 'Esse é o disco do sistema. Use os outros dois.'); }
      if (n !== 2 || devs[0] === devs[1]) return erro('mdadm: device specified twice in list'); s.raid = { slots: devs.map(d => acha(d).slot), fora: [] }; s.arquivos['/dev/md0'] = '';
      return { saida: [{ t: 'mdadm: Note: this array has metadata at the start and may not be suitable as a boot device.', ms: 500 }, { t: 'Continue creating array? y', ms: 400 }, { t: 'mdadm: Defaulting to version 1.2 metadata\nmdadm: array /dev/md0 started.' }], dica: 'Os dois discos agora aparecem como um só, o /dev/md0. O espaço é o de um disco: o outro guarda a cópia.' };
    }
    if (!s.raid) return o.l.detail || o.f.includes('D') ? erro('mdadm: cannot open /dev/md0: No such file or directory') : erro('mdadm: no arrays found in config file or automatically');
    const v = S.raidVivo(s, m);
    if (o.l.detail || o.f.includes('D')) { s.visto.raid = true; return { saida: o.l.scan ? 'ARRAY /dev/md0 metadata=1.2 name=md0' : tabela(`/dev/md0:\n        Raid Level : raid1\n        Array Size : ${tamanhoRaid(c)} TB\n      Raid Devices : ${v.length}\n             State : ${v.every(Boolean) ? 'clean' : 'clean, degraded'}\n    Active Devices : ${v.filter(Boolean).length}\n\n    Number   State         Device\n${s.raid.slots.map((x, i) => `       ${i}     ${v[i] ? 'active sync   ' + S.discos(m).find(d => d.slot === x).dev : 'removed       -'}`).join('\n')}`), dica: v.every(Boolean) ? undefined : 'Degraded quer dizer que só um dos discos está segurando os dados. Se ele falhar agora, tudo se perde.' }; }
    const add = o.l.add ?? o.f.includes('a'), tira = o.l.remove ?? o.f.includes('r'), x = acha(devs[0]); if (!x || !(add || tira || o.l.fail)) return erro('mdadm: An option must be given to set the mode before a second device is listed', 'Para colocar um disco de volta: sudo mdadm --manage /dev/md0 --add /dev/sdc');
    if (!add) { if (!s.raid.fora.includes(x.slot)) s.raid.fora.push(x.slot); return `mdadm: hot removed ${x.dev} from /dev/md0`; } if (x.slot === 'disco') return erro(`mdadm: Cannot open ${x.dev}: Device or resource busy`); if (!s.raid.fora.includes(x.slot) && s.raid.slots.includes(x.slot)) return erro(`mdadm: Cannot open ${x.dev}: Device or resource busy`, 'Esse disco já faz parte do espelho.');
    if (!s.raid.slots.includes(x.slot)) s.raid.slots[v.indexOf(false)] = x.slot; s.raid.fora = s.raid.fora.filter(y => y !== x.slot); return { saida: [{ t: `mdadm: added ${x.dev}`, ms: 300 }, { t: '[=======>.............]  recovery = 38.2%', ms: 700, c: 'tabela' }, { t: '[===================>.]  recovery = 97.9%', ms: 700, c: 'tabela' }], dica: 'O espelho está copiando os dados para o disco novo. Na vida real, 4 TB levam umas 6 horas. Confira com cat /proc/mdstat.' };
  },
  mkfs(a, c) {
    const d = a.findLast(x => x.startsWith('/dev/')); if (!d) return erro('mke2fs: Usage: mkfs.ext4 device', 'Exemplo: sudo mkfs.ext4 /dev/md0'); if (!c.root) return erro(`mke2fs: Permission denied while trying to determine filesystem size`, DICA_SUDO);
    const disco = S.discos(c.m).find(x => x.dev === d); if (d === '/dev/md0' ? !c.s.raid : !disco) return erro(`The file ${d} does not exist and no size was specified.`, 'Veja os nomes com lsblk.'); if (disco?.slot === 'disco' || Object.values(c.s.montagens).includes(d) || (disco && c.s.raid?.slots.includes(disco.slot))) return erro(`${d} is apparently in use by the system; will not make a filesystem here!`, 'Formatar apaga tudo. Esse disco está em uso, então confira com lsblk se é o certo.');
    if (!c.s.formatados.includes(d)) c.s.formatados.push(d); c.s.volumes[d] = {}; return [{ t: 'mke2fs 1.47.0\nCreating filesystem with 976630336 4k blocks', ms: 500 }, { t: 'Allocating group tables: done\nWriting inode tables: done\nCreating journal: done\nWriting superblocks and filesystem accounting information: done' }];
  },
  mount(a, c) {
    const r = opcoes(a, 'to').r; if (!a.length) return Object.entries(c.s.montagens).map(([p, d]) => `${d} on ${p} type ext4 (rw,relatime)`).join('\n') || `${S.parte(S.discos(c.m)[0].dev, 2)} on / type ext4 (rw,relatime)`; if (!r.length && !a.includes('-a')) return erro('mount: bad usage', 'Exemplo: sudo mount /dev/md0 /mnt/dados'); if (!c.root) return erro(`mount: ${r[1] ?? r[0]}: must be superuser to use mount.`, DICA_SUDO);
    if (a.includes('-a')) { for (const [d, p] of S.fstab(c.s)) if (!c.s.montagens[p]) { const e = S.montar(c.s, c.m, d, p); if (e) return erro(e, 'Confira a linha que você colocou em /etc/fstab.', 32); } return ''; }
    const [d, p] = r.length === 1 ? S.fstab(c.s).find(x => x[1] === r[0]) ?? [] : [r[0], r[1] && S.caminho(c.s, r[1])]; if (!p) return erro(`mount: ${r[0]}: can't find in /etc/fstab.`); const e = S.montar(c.s, c.m, d, p); return e ? erro(e, /wrong fs/.test(e) ? `O disco ainda não tem sistema de arquivos. Formate com: sudo mkfs.ext4 ${d}` : /mount point/.test(e) ? `Crie a pasta antes: sudo mkdir -p ${p}` : undefined, 32) : '';
  },
  umount(a, c) { const x = a.find(y => y[0] !== '-'); if (!x) return erro('umount: bad usage', 'Exemplo: sudo umount /mnt/dados'); const p = Object.entries(c.s.montagens).find(([k, d]) => d === x || k === S.caminho(c.s, x ?? ''))?.[0]; if (!c.root) return erro(`umount: ${x}: must be superuser to unmount.`, DICA_SUDO, 32); if (!p) return erro(`umount: ${x}: not mounted.`, undefined, 32); if (c.s.cwd.startsWith(p) || c.s.docker?.caixas.some(k => k.on && k.volumes.some(v => v[0].startsWith(p)))) return erro(`umount: ${p}: target is busy.`, 'Alguém está usando essa pasta. Saia dela com cd, ou pare o contêiner que grava ali.', 32); S.desmontar(c.s, p); return ''; },
  blkid: (a, c) => [S.parte(S.discos(c.m)[0].dev, 2), ...c.s.formatados].map(d => `${d}: UUID="${S.codigo(d).slice(0, 8)}-${S.codigo(d).slice(8)}" TYPE="ext4"`).join('\n'),

  // ---- bancos, contêineres e IA
  psql(a, c) {
    if (!c.s.servicos.postgresql?.on) return erro('psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?', 'O banco está parado. Veja com: systemctl status postgresql', 2);
    const o = opcoes(a, 'cdU'); if (c.quem !== 'postgres' && !(c.s.caixa && o.v.U === (c.s.vars.POSTGRES_USER ?? 'postgres'))) return o.v.U === 'postgres' ? erro('psql: error: FATAL:  Peer authentication failed for user "postgres"', 'Fora do Docker, o banco confere quem você é no Linux. Entre como ele: sudo -u postgres psql', 2) : erro(`psql: error: FATAL:  role "${o.v.U ?? quem(c)}" does not exist`, c.s.caixa ? 'Diga o usuário do banco: psql -U postgres' : 'O PostgreSQL cria só o usuário postgres. Entre como ele: sudo -u postgres psql', 2);
    const sql = (o.v.c ?? c.stdin).trim(), B = c.s.bancos ??= ['postgres']; if (!sql && !a.includes('-l')) return { saida: 'psql (16.10)', dica: 'O modo interativo ainda não está aqui. Mande o comando direto: sudo -u postgres psql -c "CREATE DATABASE loja;"' };
    const cria = sql.match(/^create database (\w+)/i), tira = sql.match(/^drop database (\w+)/i); if (cria) { if (B.includes(cria[1])) return erro(`ERROR:  database "${cria[1]}" already exists`); B.push(cria[1]); return 'CREATE DATABASE'; } if (tira) { if (!B.includes(tira[1])) return erro(`ERROR:  database "${tira[1]}" does not exist`); c.s.bancos = B.filter(x => x !== tira[1]); return 'DROP DATABASE'; }
    if (/^create (user|role) /i.test(sql)) return 'CREATE ROLE'; if (/^grant /i.test(sql)) return 'GRANT'; if (/^select version/i.test(sql)) return 'PostgreSQL 16.10 on x86_64-pc-linux-gnu'; if (a.includes('-l') || /^\\l/.test(sql)) return tabela(`   Name    |  Owner\n-----------+----------\n${B.map(x => ` ${x.padEnd(9)} | postgres`).join('\n')}\n(${B.length} rows)`); return erro(`ERROR:  comando fora do simulador`, 'Aqui funcionam CREATE DATABASE, DROP DATABASE, CREATE USER, GRANT e \\l.');
  },
  createdb: (a, c) => SISTEMA.psql(['-c', `create database ${a[0]}`], c), pg_dump: (a, c) => (c.quem === 'postgres' || (c.s.caixa && a.includes('-U'))) && (c.s.bancos ?? ['postgres']).includes(a.at(-1)) ? `--\n-- PostgreSQL database dump\n--\n-- Database: ${a.at(-1)}` : erro(`pg_dump: error: connection to server failed: FATAL:  role "${quem(c)}" does not exist`, 'Rode como o dono do banco: sudo -u postgres pg_dump nome'),
  'postgresql-setup': (a, c) => iniciarBanco(c), initdb: (a, c) => iniciarBanco(c),
  docker,
  'docker-compose': (a, c) => semDocker(c) ?? compor(a, c),
  // ---- placa de vídeo no Docker, chave de repositório, Python sem instalar no sistema
  'nvidia-ctk'(a, c) {
    if (a.slice(0, 2).join(' ') !== 'runtime configure') return tabela('Usage:\n  nvidia-ctk runtime configure --runtime=docker'); if (!c.root) return erro('ERRO[0000] unable to flush config: open /etc/docker/daemon.json: permission denied', DICA_SUDO);
    S.criarPasta(c.s, '/etc/docker'); c.s.arquivos['/etc/docker/daemon.json'] = '{\n    "runtimes": {\n        "nvidia": {\n            "args": [],\n            "path": "nvidia-container-runtime"\n        }\n    }\n}\n';
    return 'INFO[0000] Wrote updated config to /etc/docker/daemon.json\nINFO[0000] It is recommended that docker daemon be restarted.';
  },
  gpg(a, c) {
    const i = a.findIndex(x => x === '-o' || x === '--output'); if (!a.includes('--dearmor')) return erro('gpg: fora do simulador', 'Aqui ele só converte a chave de um repositório: gpg --dearmor -o arquivo');
    if (!/BEGIN PGP/.test(c.stdin)) return erro('gpg: no valid OpenPGP data found.', 'A chave precisa chegar pelo |, vinda do curl.', 2); const e = i < 0 ? null : S.gravar(c.s, S.caminho(c.s, a[i + 1] ?? ''), 'chave em formato binário\n', c.root);
    return e ? erro(`gpg: can't create '${a[i + 1]}': ${e}`, e === 'Permission denied' ? DICA_SUDO : undefined, 2) : '';
  },
  'instalar-uv'(a, c) { if (!S.tem(c.s, 'uv')) c.s.pacotes.push('uv'); return { saida: [{ t: 'downloading uv 0.9.13 x86_64-unknown-linux-gnu', ms: 700 }, { t: 'installing to ~/.local/bin\n  uv\n  uvx\neverything\'s installed!' }] }; },
  uvx(a, c) {
    const p = a.find(x => /^open-webui/.test(x)); if (!p || a.at(-1) !== 'serve') return erro('uvx: fora do simulador', 'Aqui ele roda a tela de conversa: uvx --python 3.11 open-webui@latest serve');
    const o = S.portas(c.s).find(x => x.porta === 8080); if (o) return erro('ERROR:    [Errno 98] error while attempting to bind on address (\'0.0.0.0\', 8080): address already in use', `O ${o.proc} já usa a porta 8080.`);
    c.s.processos.push({ pid: 5000 + c.s.historico.length + c.s.processos.length, u: quem(c), cpu: 0.4, mem: 4, cmd: 'open-webui serve', porta: 8080, app: 'chat' });
    return { saida: [{ t: 'Installed 262 packages in 1.9s', ms: 1800 }, { t: 'INFO:     Uvicorn running on http://0.0.0.0:8080' }], dica: 'No Linux de verdade ele prende o terminal até o Ctrl+C e some quando a máquina reinicia. Aqui foi para o fundo. Para parar: pkill open-webui' };
  },

  // ---- pasta compartilhada na rede
  smbpasswd(a, c) {
    const u = a.find(x => x[0] !== '-') ?? quem(c); if (!c.root) return erro('smbpasswd: This must be run as root', DICA_SUDO); if (!a.includes('-a') && !(c.s.senhasSmb ?? []).includes(u)) return erro(`Failed to find entry for user ${u}.`, `Esse usuário ainda não existe no Samba. Crie com: sudo smbpasswd -a ${u}`);
    if (u !== c.s.usuario && u !== 'root') return erro(`Failed to add entry for user ${u}.`, 'O usuário precisa existir no Linux antes.'); c.s.senhasSmb = [...new Set([...(c.s.senhasSmb ?? []), u])]; return { saida: `New SMB password:\nRetype new SMB password:\nAdded user ${u}.`, dica: 'O simulador digitou a senha por você. No Linux de verdade ela não aparece enquanto você escreve.' };
  },
  testparm(a, c) { const l = Object.entries(S.compartilhadas(c.s.arquivos['/etc/samba/smb.conf'] ?? '')); return `Load smb config files from /etc/samba/smb.conf\nLoaded services file OK.\nServer role: ROLE_STANDALONE\n${l.map(([n, x]) => `\n[${n}]\n\tpath = ${x.path ?? ''}\n\tread only = ${x.le ? 'Yes' : 'No'}`).join('\n')}`; },
  'instalar-ollama'(a, c) {
    const placas = S.placasAtivas(c.s, c.m), { s } = c; if (S.portas(s).some(p => p.porta === 11434 && p.caixa)) return erro('Error: listen tcp 127.0.0.1:11434: bind: address already in use', 'Já existe um Ollama rodando em um contêiner. Use um ou outro.'); if (!S.tem(s, 'ollama')) s.pacotes.push('ollama'); s.servicos.ollama = { on: true, auto: true }; S.criarPasta(s, '/usr/share/ollama'); S.anotar(s, 'ollama', 'Listening on 127.0.0.1:11434'); S.anotar(s, 'ollama', placas.length ? `inference compute library=${placas[0].amd ? 'ROCm' : 'CUDA'} name="${S.nomeGpu(placas[0])}" total="${placas[0].vram}.0 GiB"` : 'no compatible GPUs were discovered');
    return { saida: [{ t: '>>> Installing ollama to /usr/local', ms: 400 }, { t: '>>> Downloading Linux amd64 bundle', ms: 1600 }, { t: '>>> Creating ollama user...', ms: 250 }, { t: '>>> Adding current user to ollama group...', ms: 200 }, { t: '>>> Creating ollama systemd service...', ms: 300 }, { t: '>>> Enabling and starting ollama service...', ms: 500 }, { t: placas.length ? `>>> ${placas[0].amd ? 'AMD' : 'NVIDIA'} GPU ${placas[0].amd ? 'ready' : 'installed'}.` : 'WARNING: No NVIDIA/AMD GPU detected. Ollama will run in CPU-only mode.' }, { t: '>>> The Ollama API is now available at 127.0.0.1:11434.' }],
      dica: placas.length ? 'O Ollama virou um serviço: ele sobe sozinho sempre que a máquina liga.' : 'Ele instalou, mas não encontrou uma placa de vídeo com driver ativo. Os modelos vão rodar no processador.' };
  },
  ollama(a, c) {
    const { s, m } = c, detalhes = a.includes('--verbose'), [sub, nome, ...resto] = a.filter(x => x[0] !== '-');
    if (!['pull', 'run', 'list', 'ls', 'ps', 'rm', 'stop', 'show'].includes(sub)) return tabela('Usage:\n  ollama [command]\n\nAvailable Commands:\n  pull   Pull a model\n  run    Run a model\n  list   List models\n  ps     List running models\n  show   Show information for a model\n  stop   Stop a running model\n  rm     Remove a model');
    if (!s.servicos.ollama?.on && !S.caixaOllama(s)) return erro("Error: could not connect to ollama server, run 'ollama serve' to start it", s.distro === 'macos' ? 'O Ollama está parado. Ligue com: brew services start ollama' : 'O serviço está parado. Suba com sudo systemctl start ollama.');
    if (sub === 'list' || sub === 'ls') return tabela(['NAME            ID              SIZE', ...s.modelos.map(t => `${t.padEnd(16)}${S.achar(t).hash}    ${S.achar(t).arquivo} GB`)].join('\n'));
    if (sub === 'ps') {
      const x = modeloVivo(c); if (!x) return { saida: tabela('NAME    ID    SIZE    PROCESSOR    UNTIL'), dica: 'Nenhum modelo na memória agora. Converse com um deles e olhe de novo.' };
      const g = Math.round(S.medir(s, m, x).naGpu * 100); s.visto.ps = true;
      return { saida: tabela(`NAME            ID              SIZE      PROCESSOR          UNTIL\n${x.tag.padEnd(16)}${x.hash}    ${`${(x.arquivo + x.contexto).toFixed(1)} GB`.padEnd(10)}${(g === 100 ? '100% GPU' : g === 0 ? '100% CPU' : `${100 - g}%/${g}% CPU/GPU`).padEnd(19)}4 minutes from now`), dica: g === 100 ? m.placa?.mac ? 'Tudo na GPU do chip, usando a memória unificada.' : 'Tudo na placa de vídeo, que é o melhor caso.' : m.placa?.mac ? 'O contêiner não enxerga a GPU do Mac. Com o Ollama instalado direto no macOS, o mesmo modelo usa a GPU.' : 'Parte do modelo está fora da placa de vídeo, e isso deixa a resposta lenta.' };
    }
    const x = nome && S.achar(nome); if (!x) return erro(nome ? 'Error: pull model manifest: file does not exist' : 'Error: requires a model name', `Modelos deste simulador: ${Object.values(MODELOS).map(y => y.tag).join(', ')}.`);
    const tem = s.modelos.includes(x.tag);
    if (sub === 'stop') { if (s.carregado === x.tag) s.carregado = null; return ''; }
    if (sub === 'show') return tem ? tabela(`  Model\n    parameters     ${x.nome.match(/\d+B/)[0]}\n    quantization   Q4_K_M\n    size           ${x.arquivo} GB`) : erro(`Error: model '${nome}' not found`);
    if (sub === 'rm') { if (!tem) return erro(`Error: model '${nome}' not found`); s.modelos = s.modelos.filter(t => t !== x.tag); if (s.carregado === x.tag) s.carregado = null; c.arrumar(); return `deleted '${x.tag}'`; }
    if (!tem) { if (S.usadoGB(s) + x.arquivo > S.totalGB(m) * 0.95) return erro('Error: max retries exceeded: write /usr/share/ollama/.ollama/models/blobs: no space left on device', `O modelo tem ${num(x.arquivo)} GB e o disco não tem esse espaço livre. Veja com df -h.`); s.modelos.push(x.tag); c.arrumar(); }
    const dl = `Aqui o download é acelerado. Numa internet de 300 Mbps, esses ${num(x.arquivo)} GB levariam uns ${Math.ceil(x.arquivo * 8 / 0.3 / 60)} minutos.`; if (sub === 'pull') return tem ? 'success' : { saida: baixar(x), dica: dl };
    const antes = tem ? [] : baixar(x), p = resto.join(' ') || semFim(c.stdin); if (!p) { s.chat = x.tag; return { saida: antes, dica: 'Agora você está conversando com o modelo. Digite uma pergunta, ou /bye para sair.' }; }
    const r = conversar(c, x, p, detalhes); return { ...r, saida: [...antes, ...r.saida] };
  },
};
function iniciarBanco(c) { if (S.distro(c.s).liga) return erro('initdb: error: directory "/var/lib/postgresql/16/main" exists but is not empty', 'No Ubuntu e no Debian o banco já nasce preparado.'); if (!c.root && c.quem !== 'postgres') return erro('initdb: Permission denied', DICA_SUDO); c.s.bancoPronto = true; return [{ t: ' * Initializing database in \'/var/lib/pgsql/data\'', ms: 900 }, { t: ' * Initialized, logs are in /var/lib/pgsql/initdb_postgresql.log' }]; }
function desligar(c, tipo, nome) { if (!c.root) return erro(`Call to ${nome} failed: Interactive authentication required.`, DICA_SUDO); c.acao = { tipo }; return c.s.vm ? `Connection to ${S.ipDe(c.s)} closed by remote host.` : ''; }
/** Uma linha do cron: cinco campos de horário e o comando. */
export function tarefa(l) { const m = l.trim().match(/^(@(?:daily|hourly|weekly|monthly|reboot|midnight)|(?:[\d*\/,-]+\s+){4}[\d*\/,-]+)\s+(.+)$/); return m && { hora: m[1], cmd: m[2] }; }
Object.assign(SISTEMA, { 'apt-get': SISTEMA.apt, htop: SISTEMA.top, killall: SISTEMA.pkill, neofetch: SISTEMA.ficha, fastfetch: SISTEMA.ficha, 'mkfs.ext4': SISTEMA.mkfs, printenv: SISTEMA.env, logout: SISTEMA.exit, halt: SISTEMA.poweroff, netstat: SISTEMA.ss });
