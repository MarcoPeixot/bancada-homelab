// O que fazer em cada objetivo: passos guiados e os desafios de conserto. Sem DOM.
import { MODELOS, gpus, espelho } from './regras.js';
import * as S from './sistema.js';
import { LINK_RPMFUSION, distro } from './sistema.js';
import { instalaCom } from './comandos.js';
import { executar, iniciar } from './linux.js';
import { CONSERTOS_AWS, P, passosAws } from './aulas.js';
import { CONSERTOS_CLUSTER, passosCluster } from './cluster.js';
import { passosMac } from './mac.js';

const num = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
// cmd: o que digitar. url: o que abrir no navegador. exemplo: texto pronto para colar no nano.
const abrir = (titulo, texto, url, ok) => P(titulo, texto, null, ok, { url });
const LIVRE = /\bnon-free(\s|$)/m, MULTI = /^\[multilib\]/m;

/** Atualizar a lista de programas, liberando os não livres quando o objetivo precisa deles. */
function lista(s, fechados) {
  const d = distro(s);
  if (s.distro === 'fedora') return fechados ? [P('Liberar programas fechados', 'O Fedora só traz software livre. O RPM Fusion é o repositório que tem o driver da NVIDIA e a Steam.', `sudo dnf install -y ${LINK_RPMFUSION}`, s.rpmfusion)] : [];
  const arq = d.ger === 'apt' ? '/etc/apt/sources.list' : '/etc/pacman.conf', re = s.distro === 'debian' ? LIVRE : s.distro === 'arch' && fechados === 'steam' ? MULTI : null, preciso = fechados && re;
  return [
    ...(preciso ? [s.distro === 'debian' ? P('Liberar programas não livres', 'O Debian separa o que não é software livre, como o driver da NVIDIA. O sed troca um texto dentro do arquivo de repositórios.', `sudo sed -i 's/main/main contrib non-free/' ${arq}`, re.test(s.arquivos[arq] ?? ''))
      : P('Ligar o repositório multilib', 'A Steam fica nele, e ele vem comentado com #. O sed tira o # só daquele bloco.', `sudo sed -i '/\\[multilib\\]/,/Include/s/^#//' ${arq}`, re.test(s.arquivos[arq] ?? ''))] : []),
    P('Atualizar a lista de programas', d.ger === 'apt' ? `O apt é a loja do ${d.curto}. O sudo na frente pede permissão de administrador.` : 'O pacman é a loja do Arch. -Sy baixa a lista do que existe.', d.ger === 'apt' ? 'sudo apt update' : 'sudo pacman -Sy', s.apt && (!preciso || re.test(s.fontes ?? ''))),
  ];
}
function driver(s, m) {
  if (!gpus(m).some(g => !g.amd)) return [];
  return [
    P('Instalar o driver da NVIDIA', 'Sem o driver, o Linux vê a placa mas não consegue usar. Tudo rodaria no processador, bem mais lento.', s.distro === 'ubuntu' ? 'sudo ubuntu-drivers install' : instalaCom(s, 'driver'), s.driver),
    P('Reiniciar', 'O driver só entra em uso quando o sistema liga de novo.', 'sudo reboot', s.driverAtivo),
    P('Ver a placa funcionando', 'Mostra as placas de vídeo, a temperatura e quanta VRAM está em uso.', 'nvidia-smi', s.visto.smi),
  ];
}
const instalar = (s, titulo, texto, ...k) => P(titulo, texto, instalaCom(s, ...k), k.every(x => S.tem(s, x)));
/** Nas distribuições que não ligam o serviço ao instalar. */
const ligar = (s, n, texto) => distro(s).liga ? [] : [P(`Ligar o ${n}`, texto ?? `No ${distro(s).curto}, instalar não liga. O enable --now liga agora e em toda partida.`, `sudo systemctl enable --now ${S.unidade(s, n)}`, s.servicos[n]?.on && s.servicos[n].auto)];
const ssh = s => s.vm ? [P('Entrar no servidor', 'A máquina está em um data center. O SSH abre um terminal dela no seu computador, com tudo criptografado.', `ssh ${s.usuario}@${S.ipDe(s)}`, !s.fora)] : [];
const abrePorta = (s, nome, porta) => s.distro !== 'fedora' ? [] : [
  P('Liberar a porta no firewall', `O Fedora vem com o firewall ligado. Esta regra deixa entrar quem procura a porta ${porta}.`, `sudo firewall-cmd --permanent --add-service=${nome}`, s.fw.perm.includes(porta)),
  P('Aplicar a regra', 'A regra com --permanent fica guardada. O reload faz ela valer agora.', 'sudo firewall-cmd --reload', s.fw.portas.includes(porta))];

const prepararBanco = s => [...(distro(s).liga ? [] : [P('Preparar o banco', `No ${distro(s).curto} o banco vem vazio. Este comando cria os arquivos dele.`, s.distro === 'fedora' ? 'sudo postgresql-setup --initdb' : 'sudo -u postgres initdb -D /var/lib/postgres/data', s.bancoPronto)]), ...ligar(s, 'postgresql')];

const PAGINA = '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="utf-8">\n  <title>Meu servidor</title>\n  <style>\n    body { font-family: sans-serif; background: #10233f; color: #fff; text-align: center; padding: 15vh 20px; }\n    h1 { color: #ffd21f; }\n  </style>\n</head>\n<body>\n  <h1>Está no ar</h1>\n  <p>Esta página sai do servidor que eu montei.</p>\n</body>\n</html>\n';
const COMPOSE = 'services:\n  arquivos:\n    image: nextcloud\n    ports:\n      - "8080:80"\n    volumes:\n      - ./arquivos:/var/www/html\n    restart: always\n\n  senhas:\n    image: vaultwarden/server\n    ports:\n      - "8081:80"\n    volumes:\n      - ./senhas:/data\n    restart: always\n\n  monitor:\n    image: louislam/uptime-kuma:1\n    ports:\n      - "3001:3001"\n    volumes:\n      - ./monitor:/app/data\n    restart: always\n\n  banco:\n    image: postgres:17\n    environment:\n      POSTGRES_PASSWORD: troque-esta-senha\n    volumes:\n      - ./banco:/var/lib/postgresql/data\n    restart: always\n';
const BACKUP = '#!/bin/bash\n# Compacta os dados da empresa e apaga cópias antigas\nset -e\ndestino=/srv/backup\nmkdir -p $destino\ntar -czf $destino/empresa-$(date +%F).tar.gz -C /srv empresa\nfind $destino -name "empresa-*.tar.gz" -mtime +14\necho "backup pronto: $(ls $destino | wc -l) arquivo(s)"\n';

function espelhar(s, m, pasta, nome) {
  const d = S.discos(m).filter(x => x.slot !== 'disco').map(x => x.dev), md = '/dev/md0', linha = `${md} ${pasta} ext4 defaults 0 0`;
  if (!espelho(m) && !s.raid) return [P('Colocar dois discos iguais', 'Esta máquina não tem dois discos de dados do mesmo tamanho. Desligue, volte à bancada e instale.', 'sudo poweroff', false)];
  return [
    P('Espelhar os dois discos', 'O RAID 1 grava tudo nos dois ao mesmo tempo. Se um queimar, o outro continua com uma cópia completa.', `sudo mdadm --create ${md} --level=1 --raid-devices=2 ${d.join(' ')}`, s.raid),
    P('Criar o sistema de arquivos', 'Um disco novo é um espaço em branco. O ext4 organiza esse espaço em pastas e arquivos.', `sudo mkfs.ext4 ${md}`, s.formatados.includes(md)),
    P('Criar a pasta', nome, `sudo mkdir -p ${pasta}`, S.pasta(s, pasta)),
    P('Montar o disco na pasta', 'No Linux não existe D: ou E:. Um disco aparece dentro de uma pasta que você escolhe.', `sudo mount ${md} ${pasta}`, s.montagens[pasta]),
    P('Montar sozinho ao ligar', 'O arquivo /etc/fstab diz o que montar em cada partida. Sem esta linha, o disco some depois de reiniciar.', `echo '${linha}' | sudo tee -a /etc/fstab`, S.fstab(s).some(x => x[1] === pasta)),
  ];
}
/** Compartilhar uma pasta na rede com o Samba: o jeito sem Docker de ter os arquivos em todos os aparelhos. */
function compartilhar(s, nome, pasta) {
  const conf = '/etc/samba/smb.conf', certa = t => { const x = S.compartilhadas(t ?? '')[nome]; return x?.path === pasta && !x.le; }, vivo = s.servicos.samba?.on, u = S.unidade(s, 'samba');
  return [
    P('Virar dono da pasta', 'Ela nasceu do root, porque você usou sudo. $USER é trocado pelo seu nome de usuário.', `sudo chown $USER ${pasta}`, S.dono(s, pasta) === s.usuario),
    P('Compartilhar a pasta', 'O smb.conf diz o que o Samba mostra na rede. O tee -a acrescenta estas três linhas no fim do arquivo.', `printf '[${nome}]\\n   path = ${pasta}\\n   read only = no\\n' | sudo tee -a ${conf}`, certa(s.arquivos[conf])),
    P('Criar a senha de rede', 'O Samba guarda senhas próprias, separadas das do Linux.', 'sudo smbpasswd -a $USER', s.senhasSmb?.includes(s.usuario)),
    distro(s).liga ? P('Aplicar a configuração', 'O serviço só lê o arquivo quando liga.', `sudo systemctl restart ${u}`, vivo && certa(s.smbAtivo)) : P('Ligar o Samba', `No ${distro(s).curto}, instalar não liga. O enable --now liga agora e em toda partida.`, `sudo systemctl ${vivo ? 'restart' : 'enable --now'} ${u}`, vivo && certa(s.smbAtivo)),
    ...abrePorta(s, 'samba', 445),
    abrir('Abrir no seu notebook', 'É o mesmo protocolo de pasta de rede do Windows e do Mac. Envie umas fotos por ali.', `smb://${S.ipDe(s)}/${nome}`, s.visto['app-pasta']),
  ];
}
const usaDocker = s => [instalar(s, 'Instalar o Docker', 'Ele roda cada programa em um contêiner, com tudo o que o programa precisa, sem espalhar arquivos pelo sistema.', 'docker'), ...ligar(s, 'docker')];

const semSudo = s => [
  P('Usar o Docker sem sudo', 'Quem está no grupo docker manda no Docker direto. Em um servidor de verdade, isso equivale a dar poder de administrador.', 'sudo usermod -aG docker $USER', s.grupoDocker),
  P('Fazer o grupo valer agora', 'Um grupo novo só entra em uso no próximo login. O newgrp adianta isso.', 'newgrp docker', s.grupoDocker === 'ativo'),
];
/** Fora do Arch, o que liga o Docker à placa NVIDIA vem do repositório da própria NVIDIA. */
function placaNoDocker(s) {
  const url = 'https://nvidia.github.io/libnvidia-container/', chave = '/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg', apt = '/etc/apt/sources.list.d/nvidia-container-toolkit.list', rpm = '/etc/yum.repos.d/nvidia-container-toolkit.repo', ger = distro(s).ger;
  return [
    ...(ger === 'apt' ? [
      P('Guardar a chave da NVIDIA', 'Com ela, o apt confere se os pacotes vieram mesmo da NVIDIA e não foram trocados no caminho.', `curl -fsSL ${url}gpgkey | sudo gpg --dearmor -o ${chave}`, S.existe(s, chave)),
      P('Somar o repositório dela', 'O sed encaixa na linha o lugar da chave, e o tee grava o resultado na pasta de repositórios.', `curl -sL ${url}stable/deb/nvidia-container-toolkit.list | sed 's#deb https://#deb [signed-by=${chave}] https://#g' | sudo tee ${apt}`, /signed-by=/.test(s.arquivos[apt] ?? '')),
      P('Atualizar a lista de programas', 'Agora com o repositório novo.', 'sudo apt update', s.fontes?.includes('libnvidia-container')),
    ] : ger === 'dnf' ? [P('Somar o repositório da NVIDIA', 'O Fedora guarda um arquivo por repositório nesta pasta.', `curl -sL ${url}stable/rpm/nvidia-container-toolkit.repo | sudo tee ${rpm}`, S.existe(s, rpm))] : []),
    instalar(s, 'Instalar a ponte com a placa', 'Um contêiner não enxerga a placa de vídeo sozinho. Este pacote entrega ela para quem pedir.', 'nvidia-container-toolkit'),
    P('Avisar o Docker', 'Escreve a novidade no daemon.json, que é a configuração do Docker.', 'sudo nvidia-ctk runtime configure --runtime=docker', /nvidia/.test(s.arquivos['/etc/docker/daemon.json'] ?? '')),
    P('Reiniciar o Docker', 'Ele só lê a configuração quando liga.', 'sudo systemctl restart docker', s.docker?.nvidia),
  ];
}
const noAr = (s, app) => S.portas(s).some(p => p.app === app || (p.caixa && S.imgDe(p.caixa).app === app));
const Z = s => s.distro === 'fedora' ? ':Z' : '', TEXTO_Z = s => s.distro === 'fedora' ? ' O :Z avisa o SELinux, a proteção extra do Fedora, que o contêiner pode usar a pasta.' : '';
/** Do download do modelo em diante, com o Ollama instalado no sistema ou dentro de um contêiner. */
function usarModelo(s, x, dentro) {
  const o = dentro ? `docker exec ${dentro} ollama` : 'ollama', v = s.visto;
  return [
    P(`Baixar o ${x.nome}`, `São ${num(x.arquivo)} GB de pesos, que ficam guardados no ${dentro ? 'volume, fora do contêiner. Se você apagar o contêiner, eles continuam lá.' : 'disco.'}`, `${o} pull ${x.tag}`, s.modelos.includes(x.tag)),
    P('Conversar com ele', 'O --verbose mostra a velocidade no fim. Compare com a estimativa que você viu antes.', `${o} run ${x.tag} --verbose "O que é um servidor?"`, v.conversa),
    s.carregado || v.ps ? P('Ver onde ele está rodando', 'A coluna PROCESSOR diz quanto do modelo ficou na placa de vídeo.', `${o} ps`, v.ps)
      : P('Ver onde ele está rodando', 'O modelo saiu da memória quando a máquina reiniciou. Converse com ele de novo para carregar, e depois olhe com ollama ps.', `${o} run ${x.tag} "Oi"`, false),
    P('Chamar pela API', 'É assim que um site ou aplicativo seu conversa com o modelo: um pedido em JSON para a porta 11434.', `curl localhost:11434/api/generate -d '{"model":"${x.tag}","prompt":"O que é VRAM?","stream":false}'`, v.api),
  ];
}
/** Roteiro guiado do objetivo, com o que já foi feito. missao.docker escolhe entre contêineres e instalação direta. */
const LAB = 'services:\n  painel:\n    image: portainer/portainer-ce\n    ports:\n      - "9000:9000"\n    restart: always\n\n  senhas:\n    image: vaultwarden/server\n    ports:\n      - "8081:80"\n    volumes:\n      - ./senhas:/data\n    restart: always\n\n  monitor:\n    image: louislam/uptime-kuma:1\n    ports:\n      - "3001:3001"\n    volumes:\n      - ./monitor:/app/data\n    restart: always\n';
export function passos(s, m, missao) {
  if (missao.trilha === 'aws') return passosAws(s, missao);
  if (missao.trilha === 'cluster') return passosCluster(s, m, missao);
  if (s.distro === 'macos') return passosMac(s, m, missao, { P, pagina: abrir, usarModelo });
  const v = s.visto, x = MODELOS[missao.modelo], d = distro(s), placa = gpus(m)[0];
  if (missao.tela) return [
    P('Achar a placa de vídeo', 'O | passa a saída de um comando para o outro. Aqui, o grep mostra só as linhas com VGA.', 'lspci | grep VGA', v.lspci),
    ...lista(s, 'steam'), ...driver(s, m),
    ...(placa?.amd ? [instalar(s, 'Instalar um teste de vídeo', 'Placas AMD não precisam de driver à parte: ele já vem no Linux. Este programa mede a placa.', 'glmark2')] : []),
    instalar(s, 'Instalar a Steam', 'A Steam traz o Proton, que faz jogos de Windows rodarem no Linux.', 'steam'),
    P('Jogar', 'Abre o jogo na sua máquina. Compare as resoluções e os limites de quadros.', 'steam', v.jogo),
  ];
  if (x) return [
    ...ssh(s),
    P('Achar as peças', 'Lista o que está ligado na placa-mãe.' + (placa ? ' Procure a sua placa de vídeo na saída.' : ''), 'lspci', v.lspci),
    ...lista(s, placa && !placa.amd && 'driver'), ...driver(s, m),
    ...(missao.docker ? [
      ...usaDocker(s), ...semSudo(s), ...(placa && !placa.amd ? placaNoDocker(s) : []),
      P('Subir o Ollama', `O -v guarda os modelos em um volume e o -p abre a porta da API.${!placa ? '' : placa.amd ? ' Os --device entregam a placa AMD ao contêiner, e a etiqueta rocm é a versão feita para ela.' : ' O --gpus=all entrega a placa de vídeo ao contêiner.'}`,
        `docker run -d --name ollama ${!placa ? '' : placa.amd ? '--device /dev/kfd --device /dev/dri ' : '--gpus=all '}-v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama${placa?.amd ? ':rocm' : ''}`, S.caixaOllama(s) && (!placa || S.caixaOllama(s).gpu)),
      ...usarModelo(s, x, S.caixaOllama(s)?.nome ?? 'ollama'),
      ...(s.vm ? [] : [P('Dar uma tela de conversa', 'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama. O --network=host faz ele usar a rede do servidor.', 'docker run -d --name webui --network=host -e OLLAMA_BASE_URL=http://127.0.0.1:11434 -v webui:/app/backend/data --restart always ghcr.io/open-webui/open-webui:main', noAr(s, 'chat'))]),
    ] : [
    P('Instalar o Ollama', 'Baixa o instalador e passa direto para o sh executar. O | liga a saída de um comando na entrada do outro.', 'curl -fsSL https://ollama.com/install.sh | sh', S.tem(s, 'ollama')), ...usarModelo(s, x),
    ...(s.vm ? [] : [
      P('Instalar o uv', 'Ele roda programas em Python em um canto separado, sem misturar com o Python do sistema.', 'curl -LsSf https://astral.sh/uv/install.sh | sh', S.tem(s, 'uv') || noAr(s, 'chat')),
      P('Dar uma tela de conversa', 'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama.', 'uvx --python 3.11 open-webui@latest serve', noAr(s, 'chat'))])]),
    ...(s.vm ? [] : [
      ...(s.distro === 'fedora' ? [P('Liberar a porta no firewall', 'O Fedora vem com o firewall ligado, e a página usa a porta 8080.', 'sudo firewall-cmd --add-port=8080/tcp', s.fw.portas.includes(8080))] : []),
      abrir('Usar do seu notebook', 'Abra a página de outro computador da casa e faça uma pergunta. Quem responde é a máquina que você montou.', `http://${S.ipDe(s)}:8080`, v['app-chat']),
    ]),
  ];
  if (missao.id === 'lab') {
    const casa = S.casa(s) + '/lab', no = s.docker?.caixas.filter(k => k.projeto === 'lab' && k.on).length;
    return [
      P('Conhecer o processador', 'Os de final T gastam pouca energia. É por isso que um mini PC pode ficar ligado o dia inteiro.', 'lscpu', s.historico.some(h => /^lscpu/.test(h))),
      ...lista(s), instalar(s, 'Instalar o Docker', 'Cada programa do homelab roda em um contêiner. O compose sobe todos a partir de um arquivo só.', 'docker', 'compose'), ...ligar(s, 'docker'), ...semSudo(s),
      P('Criar a pasta do homelab', 'O arquivo e os dados dos programas ficam juntos aqui. Copiar esta pasta é o seu backup.', 'mkdir -p ~/lab', S.pasta(s, casa)),
      P('Entrar na pasta', 'O compose procura o arquivo dele na pasta em que você está.', 'cd ~/lab', s.cwd === casa || no > 2),
      P('Descrever os serviços', 'Um painel para os contêineres, um cofre de senhas e um monitor. O editor tem um exemplo pronto para colar.', 'nano compose.yaml', S.existe(s, casa + '/compose.yaml'), { exemplo: LAB }),
      P('Subir tudo', 'Lê o arquivo e liga os três de uma vez.', 'docker compose up -d', no > 2),
      P('Ver quanto pesa', 'Três serviços no ar, e o mini PC quase não sente.', 'docker ps', s.historico.some(h => /docker (ps|stats)/.test(h))),
      abrir('Abrir o cofre de senhas', 'Acesse do seu notebook, pelo endereço do mini PC na rede de casa.', `http://${S.ipDe(s)}:8081`, v['app-senhas']),
      abrir('Abrir o monitor', 'O Uptime Kuma avisa quando algum serviço cai.', `http://${S.ipDe(s)}:3001`, v['app-monitor']),
    ];
  }
  if (missao.id === 'nas' && !missao.docker) return [
    P('Ver os discos', 'O disco do sistema aparece dividido em partes. Os outros dois estão vazios.', 'lsblk', v.lsblk),
    ...lista(s), instalar(s, 'Instalar as ferramentas', 'O mdadm junta discos em um espelho. O Samba mostra pastas do servidor para os outros aparelhos da casa.', 'mdadm', 'samba'), ...espelhar(s, m, '/srv/nuvem', 'É nela que as fotos e os arquivos vão morar.'),
    ...compartilhar(s, 'fotos', '/srv/nuvem'),
    P('Conferir o espelho', 'Procure "clean" e os dois discos em "active sync".', 'sudo mdadm --detail /dev/md0', v.raid),
  ];
  if (missao.id === 'nas') return [
    P('Ver os discos', 'O disco do sistema aparece dividido em partes. Os outros dois estão vazios.', 'lsblk', v.lsblk),
    ...lista(s), instalar(s, 'Instalar as ferramentas de disco', 'O mdadm junta discos em um espelho.', 'mdadm'), ...espelhar(s, m, '/srv/nuvem', 'É nela que as fotos e os arquivos vão morar.'), ...usaDocker(s),
    P('Subir o Nextcloud', 'É o programa que faz o papel do iCloud. O -v guarda os dados no espelho, fora do contêiner, e o --restart liga ele junto com a máquina.', 'sudo docker run -d --name nuvem -p 8080:80 -v /srv/nuvem:/var/www/html --restart always nextcloud', s.docker?.caixas.some(k => k.imagem === 'nextcloud' && k.on)),
    abrir('Abrir a sua nuvem', 'Acesse do seu notebook, pelo endereço do servidor na rede de casa.', `http://${S.ipDe(s)}:8080`, v['app-nextcloud']),
    P('Conferir o espelho', 'Procure "clean" e os dois discos em "active sync".', 'sudo mdadm --detail /dev/md0', v.raid),
  ];
  if (missao.id === 'empresa') {
    const caixas = s.docker?.caixas.filter(k => k.projeto === 'empresa' && k.on).length, porDocker = missao.docker, sh = '/usr/local/bin/backup.sh', cron = s.arquivos['/var/spool/cron/crontabs/root'] ?? '';
    return [
      ...(!porDocker ? [
        ...lista(s), instalar(s, 'Instalar as ferramentas', 'mdadm para os discos, Samba para as pastas da rede e PostgreSQL para o banco de dados.', 'mdadm', 'samba', 'postgresql'), ...espelhar(s, m, '/srv/empresa', 'Tudo o que a empresa grava vai ficar aqui.'), ...compartilhar(s, 'empresa', '/srv/empresa'),
        ...prepararBanco(s), P('Criar o banco da empresa', 'O banco tem um administrador próprio, o usuário postgres. O sudo -u roda o comando como ele.', 'sudo -u postgres psql -c "CREATE DATABASE empresa;"', s.bancos?.length > 1)] : [
      ...lista(s), instalar(s, 'Instalar as ferramentas', 'mdadm para os discos, Docker para os programas e o compose para subir vários de uma vez.', 'mdadm', 'docker', 'compose'), ...ligar(s, 'docker'), ...espelhar(s, m, '/srv/empresa', 'Tudo o que a empresa grava vai ficar aqui.'),
      P('Virar dono da pasta', 'Assim você edita os arquivos sem sudo. $USER é trocado pelo seu nome de usuário.', 'sudo chown $USER /srv/empresa', S.dono(s, '/srv/empresa') === s.usuario),
      P('Entrar na pasta', 'O compose procura o arquivo dele na pasta em que você está.', 'cd /srv/empresa', s.cwd === '/srv/empresa' || caixas > 2),
      P('Descrever os serviços', 'Um arquivo só diz quais programas rodam, em que portas e onde guardam dados. O editor tem um exemplo pronto para colar.', 'nano compose.yaml', S.existe(s, '/srv/empresa/compose.yaml'), { exemplo: COMPOSE }),
      P('Subir tudo', 'Lê o arquivo e liga os quatro serviços. O mesmo arquivo recria a empresa inteira em outra máquina.', 'sudo docker compose up -d', caixas > 2),
      abrir('Abrir o painel de monitoramento', 'O Uptime Kuma avisa quando algum serviço cai.', `http://${S.ipDe(s)}:3001`, v['app-monitor'])]),
      ...(s.distro === 'fedora' ? [] : [
        ...(s.distro === 'ubuntu' ? [] : [instalar(s, 'Instalar o firewall', 'O ufw é o jeito simples de controlar quais portas ficam abertas.', 'firewall')]),
        P('Liberar o SSH no firewall', 'Sempre libere a sua entrada antes de ligar o firewall. Ao contrário, você fica trancado do lado de fora.', 'sudo ufw allow OpenSSH', s.fw.portas.includes(22)),
        ...(porDocker ? [] : [P('Liberar a pasta de rede', 'O ufw conhece alguns programas pelo nome. Este abre a porta 445, do Samba.', 'sudo ufw allow Samba', s.fw.portas.includes(445))]),
        P('Ligar o firewall', 'A partir daqui, só passa o que você liberou.' + (porDocker ? ' As portas publicadas pelo Docker passam por fora do ufw.' : ''), 'sudo ufw enable', s.fw.ativo)]),
      P('Escrever o backup', 'O espelho não protege contra apagar algo por engano. Este script guarda uma cópia compactada em outro disco.', `sudo nano ${sh}`, S.existe(s, sh), { exemplo: BACKUP }),
      P('Permitir a execução', 'Um arquivo de texto só vira programa quando tem a permissão x.', `sudo chmod +x ${sh}`, /[1357]/.test(S.modo(s, sh)) && S.existe(s, sh)),
      P('Testar o backup', 'Backup que nunca foi testado não conta.', `sudo ${sh}`, S.filhos(s, '/srv/backup').some(n => /\.tar\.gz$/.test(n))),
      P('Agendar para toda noite', 'O cron roda comandos em horários marcados. Os cinco campos são minuto, hora, dia, mês e dia da semana.', `echo "0 3 * * * ${sh}" | sudo crontab -`, cron.includes(sh)),
    ];
  }
  const memoria = P('Conhecer a memória', 'Mostra quanta RAM a máquina tem e quanta está livre. O -h deixa os números legíveis.', 'free -h', v.free);
  if ((missao.id === 'site' || missao.id === 'nsite') && missao.docker) {
    const pag = `${S.casa(s)}/site/index.html`, arq = `${S.casa(s)}/site/Dockerfile`, web = s.docker?.caixas.find(k => k.on && S.imgDe(k).app === 'nginx' && k.portas.some(p => p[0] === 80)), banco = s.docker?.caixas.find(k => k.on && k.imagem === 'postgres'), nome = web?.nome ?? 'web';
    return [
      ...ssh(s), memoria, ...lista(s), ...usaDocker(s), ...semSudo(s),
      P('Rodar o primeiro contêiner', 'O Docker baixa a imagem, cria o contêiner, mostra a mensagem e termina. Se ela apareceu, está tudo certo.', 'docker run hello-world', v.hello),
      P('Criar a pasta do site', 'A página fica no servidor, fora do contêiner.', 'mkdir -p ~/site', S.pasta(s, `${S.casa(s)}/site`)),
      P('Escrever a sua página', 'Abre um editor dentro do terminal. Escreva a sua página ou cole o exemplo, salve e saia.', 'nano ~/site/index.html', s.arquivos[pag]?.trim(), { exemplo: PAGINA }),
      ...(!s.vm ? [P('Subir o servidor web', `O -p liga a porta 80 do servidor à 80 do contêiner. O -v mostra a sua pasta lá dentro, no lugar em que o nginx procura páginas.${TEXTO_Z(s)}`, `docker run -d --name web -p 80:80 -v ~/site:/usr/share/nginx/html${Z(s)} --restart always nginx`, web)] : [
        P('Escrever a receita da imagem', 'O Dockerfile diz como montar a sua imagem: partir do nginx e copiar a página para dentro.', 'nano ~/site/Dockerfile', s.arquivos[arq]?.trim(), { exemplo: 'FROM nginx\nCOPY index.html /usr/share/nginx/html/\n' }),
        P('Construir a imagem', 'O -t dá um nome a ela. A mesma imagem roda igual em qualquer servidor com Docker.', 'docker build -t meusite ~/site', v.build),
        P('Subir o seu site', 'O -p liga a porta 80 do servidor à 80 do contêiner, e o --restart liga ele de novo se a máquina reiniciar.', 'docker run -d --name web -p 80:80 --restart always meusite', web)]),
      P('Ver o que está rodando', 'Mostra os contêineres no ar e as portas de cada um.', 'docker ps', v.dockerps),
      P('Testar de dentro', 'O curl pede a página e mostra o que voltou.', 'curl localhost', v.pagina),
      abrir('Abrir de fora', s.vm ? 'Este endereço vale na internet inteira.' : 'Abra do seu notebook, pelo endereço do servidor na rede de casa.', `http://${S.ipDe(s)}`, v.site),
      P('Olhar dentro do contêiner', 'O exec roda um comando lá dentro. Com -it e bash no fim, você entra nele: docker exec -it web bash.', `docker exec ${nome} ls -l /usr/share/nginx/html`, v.exec),
      ...(s.vm ? [instalar(s, 'Barrar invasores', 'Todo servidor na internet recebe tentativas de senha o dia inteiro. O fail2ban bloqueia quem insiste. Ele cuida do servidor inteiro, então fica fora do Docker.', 'fail2ban'), ...ligar(s, 'fail2ban'), P('Ver quem foi bloqueado', 'Em poucos minutos no ar, já apareceram os primeiros.', 'sudo fail2ban-client status sshd', v.banidos)] : [
        P('Subir o banco de dados', 'O -e passa a senha para o PostgreSQL, e o -v guarda os dados em um volume. Sem o volume, apagar o contêiner apaga o banco.', 'docker run -d --name banco -e POSTGRES_PASSWORD=troque-esta-senha -v banco:/var/lib/postgresql/data --restart always postgres:17', banco),
        P('Criar o banco do site', 'O psql está dentro do contêiner, então o comando vai pelo exec.', `docker exec ${banco?.nome ?? 'banco'} psql -U postgres -c "CREATE DATABASE site;"`, banco && S.porDentro(s, banco).bancos.length > 1)]),
    ];
  }
  if (missao.id === 'site' || missao.id === 'nsite') return [
    ...ssh(s),
    memoria,
    ...lista(s), instalar(s, 'Instalar o servidor web', 'O nginx recebe os pedidos de quem abre o seu site e devolve a página.', 'nginx'), ...ligar(s, 'nginx'),
    P('Ver se ele está no ar', 'O systemctl cuida dos serviços, que são programas que rodam o tempo todo. Procure "active (running)".', 'systemctl status nginx', v['status-nginx'] === true),
    P('Escrever a sua página', 'Abre um editor dentro do terminal. Escreva a sua página ou cole o exemplo, salve e saia.', `sudo nano ${d.web}/index.html`, s.arquivos[d.web + '/index.html']?.trim() && !/Welcome to nginx/.test(s.arquivos[d.web + '/index.html']), { exemplo: PAGINA }),
    P('Testar de dentro', 'O curl pede a página e mostra o código que voltou.', 'curl localhost', v.pagina), ...abrePorta(s, 'http', 80),
    abrir('Abrir de fora', s.vm ? 'Este endereço vale na internet inteira.' : 'Abra do seu notebook, pelo endereço do servidor na rede de casa.', `http://${S.ipDe(s)}`, v.site),
    ...(s.vm ? [
      instalar(s, 'Barrar invasores', 'Todo servidor na internet recebe tentativas de senha o dia inteiro. O fail2ban bloqueia quem insiste.', 'fail2ban'), ...ligar(s, 'fail2ban'),
      P('Ver quem foi bloqueado', 'Em poucos minutos no ar, já apareceram os primeiros.', 'sudo fail2ban-client status sshd', v.banidos)] : [
      instalar(s, 'Instalar o banco de dados', 'O PostgreSQL guarda os dados do site, como usuários e pedidos.', 'postgresql'),
      ...prepararBanco(s),
      P('Criar o banco do site', 'O banco tem um administrador próprio, o usuário postgres. O sudo -u roda o comando como ele.', 'sudo -u postgres psql -c "CREATE DATABASE site;"', s.bancos?.length > 1)]),
  ];
  return [
    P('Ver os comandos', 'Lista tudo o que funciona aqui. O man explica cada um: man grep.', 'help', s.historico.some(h => /^(help|man)/.test(h))),
    P('Ver os discos', 'Mostra os discos e onde cada um está montado.', 'lsblk', v.lsblk), ...lista(s), instalar(s, 'Instalar um resumo da máquina', 'Um clássico de quem gosta de Linux.', 'ficha'),
    P('Ver a sua máquina', 'Mostra o sistema e as peças em um quadro só.', d.nomes.ficha, s.historico.some(h => /fetch$/.test(h) && !/install|-S/.test(h))),
  ];
}

// ---- conserto: o servidor já chega quebrado. `receita` é a solução usada nos testes.
const comSite = (s, html = PAGINA) => { s.apt = true; const d = distro(s); S.instalarPacote(s, 'nginx'); s.servicos.nginx = { on: false, auto: true }; s.arquivos[d.web + '/index.html'] = html; };
const comDocker = (s, ...caixas) => { S.instalarPacote(s, 'docker'); s.servicos.docker = { on: false, auto: true }; for (const c of caixas) { s.docker.caixas.push({ id: S.codigo(c.nome), volumes: [], env: {}, restart: 'always', logs: [], on: false, ...c }); if (!s.docker.imagens.includes(c.imagem)) s.docker.imagens.push(c.imagem); } };
const SERVIDOR = 'b550m r5600g box d4-16 sata f450', LOJA = '<!DOCTYPE html>\n<html lang="pt-BR">\n<head><meta charset="utf-8"><title>Loja da Vila</title></head>\n<body>\n<h1>Loja da Vila</h1>\n<p>Pães, bolos e café. Aberta das 7h às 19h.</p>\n</body>\n</html>\n';
const siteOk = s => S.acessar(s, S.ipDe(s));
const VIRUS = '/tmp/.x/kworkerds';
const minerando = s => s.processos.some(p => p.cmd === VIRUS);
const LOJA_NOVA = LOJA.replace('das 7h às 19h', 'das 6h às 20h'), FOTOS = ['praia.jpg', 'serra.jpg', 'aniversario.jpg'];
const COMPOSE_NUVEM = 'services:\n  nuvem:\n    image: nextcloud\n    ports:\n      - "8080:80"\n    environment:\n      POSTGRES_HOST: localhost\n      POSTGRES_USER: postgres\n      POSTGRES_PASSWORD: pao-de-queijo\n    volumes:\n      - arquivos:/var/www/html\n    restart: always\n\n  banco:\n    image: postgres:17\n    environment:\n      POSTGRES_PASSWORD: pao-de-queijo\n    volumes:\n      - dados:/var/lib/postgresql/data\n    restart: always\n\nvolumes:\n  arquivos:\n  dados:\n';
const RELATORIO = '#!/usr/bin/env python3\n# Soma as vendas do dia e grava o resumo\nimport csv\n\ntotal = 0\nvendas = 0\nwith open("/home/ana/vendas.csv") as f:\n    for linha in csv.DictReader(f):\n        total += float(linha["valor"])\n        vendas += 1\n\nwith open("/home/ana/resumo.txt", "w") as f:\n    f.write(f"{vendas} vendas, total R$ {total:.2f}\\n")\nprint("resumo pronto")\n';
export const CONSERTOS = [
  { id: 'c-site', nome: 'O site caiu', nivel: 'Fácil', resumo: 'Alguém mexeu na configuração ontem à noite e a loja amanheceu fora do ar.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.arquivos['/etc/nginx/sites-enabled/default'] = s.arquivos['/etc/nginx/sites-enabled/default'].replace('listen 80;', 'listen 80'); },
    ok: s => siteOk(s).html === LOJA, pistas: ['Comece perguntando ao sistema o que houve com o serviço: `systemctl status nginx`', 'O nginx sabe conferir a própria configuração: `sudo nginx -t`. Ele diz o arquivo e a linha.', 'Toda instrução termina com ponto e vírgula. Abra com `sudo nano /etc/nginx/sites-enabled/default` e olhe a linha do listen.', 'Corrigiu? O serviço ainda está parado: `sudo systemctl restart nginx`'],
    receita: ["sudo sed -i 's/listen 80$/listen 80;/' /etc/nginx/sites-enabled/default", 'sudo systemctl restart nginx'], licao: 'Rode sudo nginx -t antes de reiniciar. Se houver erro, o site antigo continua no ar enquanto você corrige.' },
  { id: 'c-403', nome: 'Acesso negado', nivel: 'Fácil', resumo: 'O site responde, mas todo mundo vê "403 Forbidden".', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.perm['/var/www/html/index.html'] = '600'; }, ok: s => siteOk(s).html === LOJA,
    pistas: ['Veja o que o próprio servidor recebe: `curl localhost`', 'O nginx anota os erros: `sudo tail /var/log/nginx/error.log`', 'Compare as permissões: `ls -l /var/www/html`. O nginx roda com outro usuário e precisa poder ler.', '644 quer dizer que o dono escreve e todos leem: `sudo chmod 644 /var/www/html/index.html`'],
    receita: ['sudo chmod 644 /var/www/html/index.html'], licao: 'Arquivos de site costumam ser 644 e pastas 755. Evite 777: ele deixa qualquer programa alterar a sua página.' },
  { id: 'c-firewall', nome: 'Só funciona de dentro', nivel: 'Fácil', resumo: 'No servidor o site abre. De qualquer outro computador, a página nunca carrega.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.fw = { ativo: true, portas: [22], perm: [] }; }, ok: s => siteOk(s).html === LOJA,
    pistas: ['Confirme que o site está vivo: `curl localhost`', 'Se funciona por dentro e demora por fora, algo está barrando no caminho. Veja: `sudo ufw status`', 'O site usa a porta 80, e ela não está na lista.', 'Libere: `sudo ufw allow 80/tcp`'],
    receita: ['sudo ufw allow 80/tcp'], licao: 'Conexão recusada quer dizer que ninguém escuta na porta. Tempo esgotado quase sempre é firewall.' },
  { id: 'c-porta', docker: true, nome: 'Porta ocupada', nivel: 'Médio', resumo: 'Depois de reiniciar, a loja sumiu e no lugar dela aparece uma página de teste.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.servicos = { docker: null, ...s.servicos }; comDocker(s, { nome: 'teste', imagem: 'nginx', portas: [[80, 80]] }); }, ok: s => siteOk(s).html === LOJA,
    pistas: ['O nginx tentou subir e não conseguiu. Veja o motivo: `journalctl -u nginx`', 'Só um programa por vez pode usar uma porta. Descubra quem está na 80: `sudo ss -tulpn`', 'docker-proxy é um contêiner. Qual deles? `sudo docker ps`', 'Tire o contêiner de teste com `sudo docker rm -f teste` e ligue o site: `sudo systemctl start nginx`'],
    receita: ['sudo docker rm -f teste', 'sudo systemctl start nginx'], licao: 'O contêiner tinha --restart always, então voltaria a cada partida. Por isso apagar é melhor do que só parar.' },
  { id: 'c-disco', nome: 'Disco cheio', nivel: 'Médio', resumo: 'O banco de dados parou e nenhum programa consegue gravar nada.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); S.instalarPacote(s, 'postgresql'); s.servicos.postgresql = { on: false, auto: true }; S.criarPasta(s, '/var/log/loja'); s.arquivos['/var/log/loja/debug.log'] = '[debug] carrinho atualizado\n'.repeat(20); s.arquivos['/var/log/loja/vendas.log'] = 'venda 1021 R$ 34,00\nvenda 1022 R$ 12,50\n'; s.pesos['/var/log/loja/debug.log'] = 871; },
    ok: s => !s.cheio && s.servicos.postgresql?.on && S.existe(s, '/var/log/loja/vendas.log'), pistas: ['Veja quanto sobra em cada disco: `df -h`', 'Siga o tamanho pasta por pasta: `sudo du -sh /var/*`, depois entre na maior.', 'O culpado está em /var/log. Liste com tamanhos: `ls -lhS /var/log/loja`', 'Esvazie só o arquivo de debug: `sudo truncate -s 0 /var/log/loja/debug.log`. Depois ligue o banco: `sudo systemctl start postgresql`'],
    receita: ['sudo truncate -s 0 /var/log/loja/debug.log', 'sudo systemctl start postgresql'], licao: 'Logs crescem para sempre se ninguém cuidar. O logrotate corta e compacta os antigos sozinho.' },
  { id: 'c-502', docker: true, nome: '502 Bad Gateway', nivel: 'Médio', resumo: 'O nginx está no ar, mas o painel atrás dele não abre.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.arquivos['/etc/nginx/sites-enabled/default'] = 'server {\n    listen 80;\n    server_name _;\n\n    location / {\n        proxy_pass http://localhost:3000;\n        proxy_set_header Host $host;\n    }\n}\n'; comDocker(s, { nome: 'painel', imagem: 'grafana/grafana', portas: [[3000, 3000]], restart: 'no', logs: ['grafana: starting', 'grafana: HTTP Server Listen address=[::]:3000', 'grafana: received signal: terminated'] }); },
    ok: s => siteOk(s).app === 'grafana', pistas: ['502 quer dizer que o nginx repassou o pedido e ninguém respondeu. Para onde ele repassa? `grep proxy_pass /etc/nginx/sites-enabled/default`', 'Tem alguém na porta 3000? `sudo ss -tulpn`', 'O painel roda em um contêiner. Mostre também os parados: `sudo docker ps -a`', 'Ligue de novo: `sudo docker start painel`'],
    receita: ['sudo docker start painel'], licao: 'Ele caiu porque a máquina reiniciou e o contêiner não tinha --restart always.' },
  { id: 'c-lenta', nome: 'A IA ficou lenta', nivel: 'Médio', resumo: 'Depois de uma atualização, o modelo passou de 44 para 6 tokens por segundo.', pecas: 'b550m r5600g box d4-16 sata g3060 f450',
    preparar(s) { s.apt = true; s.pacotes.push('ollama'); s.servicos.ollama = { on: false, auto: true }; S.criarPasta(s, '/usr/share/ollama'); s.modelos = ['llama3.1:8b']; s.kernelLog = ['nvidia: version magic mismatch, module not loaded']; S.anotar(s, 'ollama', 'no compatible GPUs were discovered'); },
    ok: s => s.driverAtivo && s.servicos.ollama?.on && s.visto.ps, pistas: ['Rode o modelo e veja onde ele está: `ollama run llama3.1:8b oi` e depois `ollama ps`', '100% CPU: ele não está usando a placa. O sistema enxerga ela? `nvidia-smi`', 'O driver sumiu na atualização. Instale de novo: `sudo ubuntu-drivers install`', 'Reinicie com `sudo reboot`, converse com o modelo e confirme em `ollama ps` que está 100% GPU.'],
    receita: ['sudo ubuntu-drivers install', 'sudo reboot', 'ollama run llama3.1:8b oi', 'ollama ps'], licao: 'O driver precisa combinar com a versão do kernel. Depois de atualizar o sistema, confira o nvidia-smi.' },
  { id: 'c-backup', nome: 'O backup que nunca rodou', nivel: 'Médio', resumo: 'O backup está agendado há meses, mas a pasta está vazia.', pecas: SERVIDOR,
    preparar(s) { S.criarPasta(s, '/srv/loja'); s.arquivos['/srv/loja/pedidos.csv'] = 'pedido,valor\n1021,34.00\n1022,12.50\n'; S.criarPasta(s, '/srv/backup'); s.arquivos['/usr/local/bin/backup.sh'] = '#!/bin/bash\ntar -czf /srv/backup/loja-$(date +%F).tar.gz -C /srv loja\n'; s.arquivos['/var/spool/cron/crontabs/root'] = '0 3 * * * /usr/local/bin/backup.sh\n'; for (const x of [1, 2]) S.anotar(s, 'cron', x === 1 ? '(root) CMD (/usr/local/bin/backup.sh)' : '(root) MAIL /bin/sh: 1: /usr/local/bin/backup.sh: Permission denied'); },
    ok: s => /[1357]/.test(S.modo(s, '/usr/local/bin/backup.sh')) && S.filhos(s, '/srv/backup').some(n => n.endsWith('.tar.gz')), pistas: ['Veja o que está agendado: `sudo crontab -l`', 'O cron anota o que tentou fazer: `journalctl -u cron`', 'Permission denied em um script quase sempre é falta da permissão de execução: `ls -l /usr/local/bin`', 'Corrija com `sudo chmod +x /usr/local/bin/backup.sh` e teste agora: `sudo /usr/local/bin/backup.sh`'],
    receita: ['sudo chmod +x /usr/local/bin/backup.sh', 'sudo /usr/local/bin/backup.sh'], licao: 'Teste o backup no dia em que criar, e tente abrir uma cópia de vez em quando.' },
  { id: 'c-espelho', nome: 'Um disco do espelho morreu', nivel: 'Difícil', resumo: 'A nuvem da família continua no ar, mas só um dos discos está segurando tudo. Um disco novo já foi colocado no lugar.', pecas: 'b550m r5600g box d4-16 sata hdd hdd f450',
    preparar(s) { S.instalarPacote(s, 'mdadm'); s.raid = { slots: ['disco2', 'disco3'], fora: ['disco3'] }; s.formatados = ['/dev/md0']; S.criarPasta(s, '/srv/nuvem'); s.volumes['/dev/md0'] = { '/fotos': null, '/fotos/praia.jpg': 'JPEG', '/fotos/aniversario.jpg': 'JPEG' }; s.arquivos['/etc/fstab'] += '/dev/md0 /srv/nuvem ext4 defaults 0 0\n'; s.kernelLog = ['ata3.00: failed command: READ FPDMA QUEUED', 'blk_update_request: I/O error, dev sdc, sector 2048', 'md/raid1:md0: Disk failure on sdc, disabling device.']; },
    ok: (s, m) => S.raidVivo(s, m).length === 2 && S.raidVivo(s, m).every(Boolean) && S.existe(s, '/srv/nuvem/fotos/praia.jpg'), pistas: ['Veja como está o espelho: `cat /proc/mdstat`. [U_] quer dizer que falta um.', 'Mais detalhes: `sudo mdadm --detail /dev/md0`', 'Ache o disco novo, que aparece sem nada dentro: `lsblk`', 'Coloque ele no espelho: `sudo mdadm --manage /dev/md0 --add /dev/sdc`. Não formate nada: os dados bons estão no outro.'],
    receita: ['sudo mdadm --manage /dev/md0 --add /dev/sdc'], licao: 'O espelho compra tempo para trocar o disco, e só. Enquanto ele copia, um segundo defeito leva tudo: tenha backup.' },
  { id: 'c-invasor', nome: 'Processador no talo', nivel: 'Difícil', resumo: 'O servidor está quente e lento, e ninguém sabe que programa é aquele.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.volta = 0; S.criarPasta(s, '/tmp/.x'); s.arquivos[VIRUS] = '\x7fELF minerador\n'; s.perm[VIRUS] = '755'; s.arquivos[`/var/spool/cron/crontabs/${s.usuario}`] = `*/5 * * * * ${VIRUS} >/dev/null 2>&1\n`; s.processos = [{ pid: 6666, u: s.usuario, cpu: 1140, mem: 14, cmd: VIRUS }]; S.anotar(s, 'ssh', `Accepted password for ${s.usuario} from 198.51.100.77 port 50122`); },
    tique(s) { if (minerando(s) || !S.existe(s, VIRUS) || !(s.arquivos[`/var/spool/cron/crontabs/${s.usuario}`] ?? '').includes(VIRUS)) s.volta = 0; else if (++s.volta > 3) { s.volta = 0; s.processos = [...s.processos, { pid: 6700 + s.historico.length, u: s.usuario, cpu: 1140, mem: 14, cmd: VIRUS }]; } },
    ok: s => !minerando(s) && !S.existe(s, VIRUS) && !(s.arquivos[`/var/spool/cron/crontabs/${s.usuario}`] ?? '').includes(VIRUS), pistas: ['Quem está usando o processador? `top`', 'O programa mora em uma pasta escondida dentro de /tmp. Isso não é do sistema: `ls -la /tmp`', 'Encerre com `kill` e o número do PID. Se ele voltar depois de um tempo, alguma coisa liga ele de novo.', 'Veja os agendamentos: `crontab -l`. Apague a tarefa com `crontab -r`, a pasta com `rm -r /tmp/.x` e o processo com `kill`.'],
    receita: ['crontab -r', 'rm -r /tmp/.x', 'pkill kworkerds'], licao: 'Alguém entrou com a senha do usuário: está em journalctl -u ssh. O próximo passo real é trocar senha por chave SSH e reinstalar o servidor.' },
  { id: 'c-git', nome: 'O commit de sexta-feira', nivel: 'Fácil', resumo: 'Alguém atualizou a página na sexta à tarde e a loja ficou em branco. A pasta do site está no git.', pecas: SERVIDOR,
    preparar(s) { comSite(s, LOJA); s.donos['/var/www/html'] = s.usuario; },
    antes: ['git config --global user.name Ana', 'git config --global user.email ana@loja.exemplo', 'git config --global init.defaultBranch main', 'cd /var/www/html', 'git init', 'git add .', 'git commit -m "Página da loja"', 'echo "User-agent: *" > robots.txt', 'git add .', 'git commit -m "Libera o site para os buscadores"', 'truncate -s 0 index.html', 'git commit -am "ajustes finais"', 'cd'],
    ok: s => siteOk(s).html === LOJA, pistas: ['Entre na pasta do site e veja o que mudou por último: `cd /var/www/html` e depois `git log --oneline`', 'O que o último commit fez? `git show`. As linhas com - são as que ele apagou.', 'O git revert cria um commit novo que desfaz outro, sem apagar a história.', 'Desfaça o último: `git revert HEAD`'],
    receita: ['cd /var/www/html', 'git revert HEAD'], licao: 'Commits pequenos e com mensagem clara deixam fácil achar e desfazer um erro. "ajustes finais" não ajudou ninguém.' },
  { id: 'c-python', nome: 'O relatório quebrou', nivel: 'Médio', resumo: 'O programa em Python que soma as vendas do dia parou de funcionar hoje de manhã.', pecas: SERVIDOR,
    preparar(s) { s.arquivos['/home/ana/relatorio.py'] = RELATORIO; s.perm['/home/ana/relatorio.py'] = '755'; s.arquivos['/home/ana/vendas.csv'] = 'pedido,valor\n1021,34.00\n1022,12.50\n1023,\n1024,50.00\n'; },
    ok: s => /^[34] vendas, total R\$ 96\.50$/m.test(s.arquivos['/home/ana/resumo.txt'] ?? ''), pistas: ['Rode e leia o erro até o fim: `python3 relatorio.py`', 'A última linha diz o que houve, e a de cima mostra onde: o float() recebeu um texto vazio.', 'De onde veio esse vazio? `cat vendas.csv`. O pedido 1023 está sem valor.', 'Abra com `vim relatorio.py` e troque `float(linha["valor"])` por `float(linha["valor"] or 0)`. Salve com :wq e rode de novo.'],
    receita: [`sed -i 's/linha\\["valor"\\]/linha["valor"] or 0/' relatorio.py`, 'python3 relatorio.py'], licao: 'Dados que vêm de fora sempre têm surpresas. Um bom programa trata o campo vazio em vez de confiar que ele nunca aparece.' },
  { id: 'd-porta', docker: true, nome: 'O painel que não abre', nivel: 'Fácil', resumo: 'O contêiner do painel está rodando, mas a página não carrega na porta 3000.', pecas: SERVIDOR,
    preparar(s) { comDocker(s, { nome: 'painel', imagem: 'grafana/grafana', portas: [[3000, 80]], logs: ['grafana: starting', 'grafana: HTTP Server Listen address=[::]:3000'] }); },
    ok: s => S.acessar(s, S.ipDe(s) + ':3000').app === 'grafana', pistas: ['Ele está mesmo de pé? `sudo docker ps`', 'Olhe a coluna PORTS. O número da esquerda é a porta do servidor, e o da direita é a de dentro do contêiner.', 'Em que porta o programa atende lá dentro? Ele conta ao ligar: `sudo docker logs painel`', 'Não dá para trocar a porta de um contêiner pronto. Apague com `sudo docker rm -f painel` e crie de novo: `sudo docker run -d --name painel -p 3000:3000 --restart always grafana/grafana`'],
    receita: ['sudo docker rm -f painel', 'sudo docker run -d --name painel -p 3000:3000 --restart always grafana/grafana'], licao: 'No -p, a ordem é sempre servidor:contêiner. A página de cada imagem diz qual porta o programa usa por dentro.' },
  { id: 'd-senha', docker: true, nome: 'O banco que cai ao ligar', nivel: 'Fácil', resumo: 'O banco de dados da loja sobe e cai em seguida, toda vez.', pecas: SERVIDOR,
    preparar(s) { comDocker(s); S.instalarPacote(s, 'compose'); S.criarPasta(s, '/home/ana/loja'); s.arquivos['/home/ana/loja/compose.yaml'] = 'services:\n  banco:\n    image: postgres:17\n    volumes:\n      - dados:/var/lib/postgresql/data\n    restart: always\n\nvolumes:\n  dados:\n'; }, antes: ['cd loja', 'sudo docker compose up -d', 'cd'],
    ok: s => s.docker.caixas.some(k => k.on && k.imagem === 'postgres' && k.volumes.length), pistas: ['Mostre também os contêineres parados: `sudo docker ps -a`', 'Todo contêiner guarda o que o programa disse antes de cair: `sudo docker logs loja-banco-1`', 'Falta uma variável de ambiente. O arquivo está em ~/loja: `cd loja` e depois `cat compose.yaml`', 'Abra com `nano compose.yaml` e ponha, abaixo de image, `    environment:` e na linha seguinte `      POSTGRES_PASSWORD: uma-senha`. Depois: `sudo docker compose up -d`'],
    receita: ['cd loja', "sed -i 's/^    image: postgres:17$/    image: postgres:17\\n    environment:\\n      POSTGRES_PASSWORD: segredo/' compose.yaml", 'sudo docker compose up -d'], licao: 'Quando um contêiner cai, o docker logs quase sempre conta o motivo. Imagens de banco pedem a senha inicial em uma variável de ambiente.' },
  { id: 'd-volume', docker: true, nome: 'As fotos sumiram', nivel: 'Médio', resumo: 'Alguém recriou o contêiner da nuvem da família para atualizar, e ela voltou vazia.', pecas: SERVIDOR,
    preparar(s) { comDocker(s, { nome: 'nuvem', imagem: 'nextcloud', portas: [[8080, 80]], logs: ['nextcloud: starting', 'nextcloud: Initializing nextcloud ...', 'nextcloud: ready'] }); const v = S.origem('nuvem_dados'); S.criarPasta(s, v + '/fotos'); s.arquivos[v + '/config.php'] = "<?php\n$CONFIG = array ('installed' => true);\n"; for (const f of FOTOS) { s.arquivos[`${v}/fotos/${f}`] = 'JPEG'; s.pesos[`${v}/fotos/${f}`] = 0.0034; } },
    ok: s => S.acessar(s, S.ipDe(s) + ':8080').app === 'nextcloud' && s.docker.caixas.some(k => k.on && k.imagem === 'nextcloud' && FOTOS.every(f => S.existe(S.porDentro(s, k), `/var/www/html/fotos/${f}`))), pistas: ['Onde este contêiner guarda os dados? Procure Mounts em `sudo docker inspect nuvem`', 'Mounts está vazio: ele foi criado sem o -v. Será que o volume antigo ainda existe? `sudo docker volume ls`', 'Confira o que há nele: `sudo docker run --rm -v nuvem_dados:/dados debian ls /dados/fotos`', 'Recrie com o volume no lugar certo: `sudo docker rm -f nuvem` e `sudo docker run -d --name nuvem -p 8080:80 -v nuvem_dados:/var/www/html --restart always nextcloud`'],
    receita: ['sudo docker rm -f nuvem', 'sudo docker run -d --name nuvem -p 8080:80 -v nuvem_dados:/var/www/html --restart always nextcloud'], licao: 'Contêiner é descartável, volume não. Com um compose.yaml, o -v fica escrito e ninguém esquece dele na próxima atualização.' },
  { id: 'd-imagem', docker: true, nome: 'O site não atualiza', nivel: 'Médio', resumo: 'O horário da loja mudou no arquivo, mas quem abre o site continua vendo o antigo.', pecas: SERVIDOR,
    preparar(s) { comDocker(s); S.criarPasta(s, '/home/ana/loja'); s.arquivos['/home/ana/loja/index.html'] = LOJA; s.arquivos['/home/ana/loja/Dockerfile'] = 'FROM nginx\nCOPY index.html /usr/share/nginx/html/\n'; }, antes: ['cd loja', 'sudo docker build -t loja .', 'sudo docker run -d --name loja -p 80:80 --restart always loja', "sed -i 's/das 7h às 19h/das 6h às 20h/' index.html", 'cd'],
    ok: s => siteOk(s).html === LOJA_NOVA, pistas: ['Compare o arquivo com o que o site entrega: `cat loja/index.html` e `curl localhost`', 'Este contêiner não usa a pasta: a página foi copiada para dentro da imagem. Veja a receita: `cat loja/Dockerfile`', 'Construa a imagem de novo, com o arquivo atual: `sudo docker build -t loja loja`. Ela muda, mas o contêiner antigo continua com a versão antiga.', 'Troque o contêiner: `sudo docker rm -f loja` e `sudo docker run -d --name loja -p 80:80 --restart always loja`'],
    receita: ['sudo docker build -t loja loja', 'sudo docker rm -f loja', 'sudo docker run -d --name loja -p 80:80 --restart always loja'], licao: 'O arquivo vira imagem no build, e a imagem vira contêiner no run. Mudou o arquivo, refaça os dois passos.' },
  { id: 'd-gpu', docker: true, nome: 'O contêiner sem placa', nivel: 'Médio', resumo: 'A IA foi para um contêiner e ficou lenta. A placa de vídeo está boa e o driver funciona.', pecas: 'b550m r5600g box d4-16 sata g3060 f450',
    preparar(s) { s.apt = true; s.driver = true; s.pacotes.push('driver', 'nvidia-container-toolkit'); comDocker(s, { nome: 'ollama', imagem: 'ollama/ollama', portas: [[11434, 11434]], volumes: [['ollama', '/root/.ollama']], logs: ['Listening on [::]:11434', 'no compatible GPUs were discovered'] }); s.arquivos['/etc/docker/daemon.json'] = '{\n    "runtimes": {\n        "nvidia": {\n            "path": "nvidia-container-runtime"\n        }\n    }\n}\n'; S.criarPasta(s, S.origem('ollama')); s.modelos = ['llama3.1:8b']; },
    ok: s => S.caixaOllama(s)?.gpu && s.carregado, pistas: ['Converse e veja onde o modelo está: `sudo docker exec ollama ollama run llama3.1:8b oi` e depois `sudo docker exec ollama ollama ps`', 'A placa funciona no servidor? `nvidia-smi`. E o Ollama, o que ele achou ao ligar? `sudo docker logs ollama`', 'Um contêiner só recebe a placa se você pedir no docker run, com --gpus=all. Os modelos estão em um volume: `sudo docker volume ls`', 'Recrie com a placa: `sudo docker rm -f ollama` e `sudo docker run -d --name ollama --gpus=all -v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama`. Depois converse e confira o ollama ps.'],
    receita: ['sudo docker rm -f ollama', 'sudo docker run -d --name ollama --gpus=all -v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama', 'sudo docker exec ollama ollama run llama3.1:8b oi', 'sudo docker exec ollama ollama ps'], licao: 'O contêiner não vê as peças da máquina por padrão. Como os modelos estavam em um volume, recriar não baixou nada de novo.' },
  { id: 'd-rede', docker: true, nome: 'Dois contêineres que não se acham', nivel: 'Difícil', resumo: 'A nuvem e o banco estão no ar, cada um no seu contêiner, mas a página mostra erro interno.', pecas: SERVIDOR,
    preparar(s) { comDocker(s); S.instalarPacote(s, 'compose'); S.criarPasta(s, '/home/ana/nuvem'); s.arquivos['/home/ana/nuvem/compose.yaml'] = COMPOSE_NUVEM; }, antes: ['cd nuvem', 'sudo docker compose up -d', 'cd'],
    ok: s => S.acessar(s, S.ipDe(s) + ':8080').app === 'nextcloud', pistas: ['Vá para a pasta e veja se os dois estão de pé: `cd nuvem` e `sudo docker compose ps`', 'O que a nuvem reclama? `sudo docker compose logs nuvem`', 'Ela procura o banco em localhost. Dentro de um contêiner, localhost é o próprio contêiner. No compose, um acha o outro pelo nome do serviço.', 'Troque o endereço: `nano compose.yaml`, com POSTGRES_HOST: banco. Depois aplique: `sudo docker compose up -d`'],
    receita: ['cd nuvem', "sed -i 's/POSTGRES_HOST: localhost/POSTGRES_HOST: banco/' compose.yaml", 'sudo docker compose up -d'], licao: 'O compose cria uma rede para o projeto, e nela cada serviço atende pelo próprio nome. Por isso o banco nem precisa abrir porta para fora.' },
  ...CONSERTOS_AWS, ...CONSERTOS_CLUSTER,
].map(x => ({ trilha: 'conserto', docker: false, ...x })).sort((a, b) => ['Fácil', 'Médio', 'Difícil'].indexOf(a.nivel) - ['Fácil', 'Médio', 'Difícil'].indexOf(b.nivel));

/** Servidor já montado, com sistema instalado e o defeito dentro. */
export function servidorQuebrado(x, m) {
  let s = S.novoLinux({ usuario: 'ana', host: x.host ?? 'servidor', disco: m.disco.id, distro: x.so }, m);
  x.preparar(s); s.servicos = Object.fromEntries(Object.entries(s.servicos).filter(([, v]) => v)); // null só reserva a ordem de partida
  if (x.antes) s = { ...x.antes.reduce((t, l) => executar(t, l, m).s, iniciar(s, m)), historico: [], visto: {} };
  return s;
}
