// Passos guiados de cada objetivo.
import { diz } from '../idioma.js';
import { instalaCom } from '../linux/nucleo.js';
import * as S from '../linux/sistema.js';
import { LINK_RPMFUSION, distro } from '../linux/sistema/distros.js';
import { MODELOS } from '../regras/desempenho.js';
import { espelho, gpus } from '../regras/montagem.js';
import { P, passosAws } from './aws.js';
import { passosCluster } from './cluster.js';
import { passosMac } from './mac.js';

const num = n => n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: 1 });

// cmd: o que digitar. url: o que abrir no navegador. exemplo: texto pronto para colar no nano.
// caderno: a página que explica o passo. rua: abrir com o notebook fora de casa.
const abrir = (titulo, texto, url, ok, extra) => P(titulo, texto, null, ok, { url, ...extra });
const LIVRE = /\bnon-free(\s|$)/m;
const MULTI = /^\[multilib\]/m;

/** Atualizar a lista de programas, liberando os não livres quando o objetivo precisa deles. */
function lista(s, fechados) {
  const d = distro(s);
  if (s.distro === 'fedora') {
    return fechados
      ? [
          P(
            diz('Liberar programas fechados'),
            diz(
              'O Fedora só traz software livre. O RPM Fusion é o repositório que tem o driver da NVIDIA e a Steam.',
            ),
            `sudo dnf install -y ${LINK_RPMFUSION}`,
            s.rpmfusion,
          ),
        ]
      : [];
  }
  const arq = d.ger === 'apt' ? '/etc/apt/sources.list' : '/etc/pacman.conf';
  const re =
    s.distro === 'debian' ? LIVRE : s.distro === 'arch' && fechados === 'steam' ? MULTI : null;
  const preciso = fechados && re;
  return [
    ...(preciso
      ? [
          s.distro === 'debian'
            ? P(
                diz('Liberar programas não livres'),
                diz(
                  'O Debian separa o que não é software livre, como o driver da NVIDIA. O sed troca um texto dentro do arquivo de repositórios.',
                ),
                `sudo sed -i 's/main/main contrib non-free/' ${arq}`,
                re.test(s.arquivos[arq] ?? ''),
              )
            : P(
                diz('Ligar o repositório multilib'),
                diz(
                  'A Steam fica nele, e ele vem comentado com #. O sed tira o # só daquele bloco.',
                ),
                `sudo sed -i '/\\[multilib\\]/,/Include/s/^#//' ${arq}`,
                re.test(s.arquivos[arq] ?? ''),
              ),
        ]
      : []),
    P(
      diz('Atualizar a lista de programas'),
      d.ger === 'apt'
        ? diz`O apt é a loja do ${d.curto}. O sudo na frente pede permissão de administrador.`
        : diz('O pacman é a loja do Arch. -Sy baixa a lista do que existe.'),
      d.ger === 'apt' ? 'sudo apt update' : 'sudo pacman -Sy',
      s.apt && (!preciso || re.test(s.fontes ?? '')),
    ),
  ];
}

function driver(s, m) {
  if (!gpus(m).some(g => !g.amd)) return [];
  return [
    P(
      diz('Instalar o driver da NVIDIA'),
      diz(
        'Sem o driver, o Linux vê a placa mas não consegue usar. Tudo rodaria no processador, bem mais lento.',
      ),
      s.distro === 'ubuntu' ? 'sudo ubuntu-drivers install' : instalaCom(s, 'driver'),
      s.driver,
    ),
    P(
      diz('Reiniciar'),
      diz('O driver só entra em uso quando o sistema liga de novo.'),
      'sudo reboot',
      s.driverAtivo,
    ),
    P(
      diz('Ver a placa funcionando'),
      diz('Mostra as placas de vídeo, a temperatura e quanta VRAM está em uso.'),
      'nvidia-smi',
      s.visto.smi,
    ),
  ];
}

const instalar = (s, titulo, texto, ...k) =>
  P(
    titulo,
    texto,
    instalaCom(s, ...k),
    k.every(x => S.tem(s, x)),
  );

/** Nas distribuições que não ligam o serviço ao instalar. */
const ligar = (s, n, texto) =>
  distro(s).liga
    ? []
    : [
        P(
          diz`Ligar o ${n}`,
          texto ??
            diz`No ${distro(s).curto}, instalar não liga. O enable --now liga agora e em toda partida.`,
          `sudo systemctl enable --now ${S.unidade(s, n)}`,
          s.servicos[n]?.on && s.servicos[n].auto,
        ),
      ];

const ssh = s =>
  s.vm
    ? [
        P(
          diz('Entrar no servidor'),
          diz(
            'A máquina está em um data center. O SSH abre um terminal dela no seu computador, com tudo criptografado.',
          ),
          `ssh ${s.usuario}@${S.ipDe(s)}`,
          !s.fora,
          { caderno: 'ssh' },
        ),
      ]
    : [];

const abrePorta = (s, nome, porta) =>
  s.distro !== 'fedora'
    ? []
    : [
        P(
          diz('Liberar a porta no firewall'),
          diz`O Fedora vem com o firewall ligado. Esta regra deixa entrar quem procura a porta ${porta}.`,
          `sudo firewall-cmd --permanent --add-service=${nome}`,
          s.fw.perm.includes(porta),
        ),
        P(
          diz('Aplicar a regra'),
          diz('A regra com --permanent fica guardada. O reload faz ela valer agora.'),
          'sudo firewall-cmd --reload',
          s.fw.portas.includes(porta),
        ),
      ];

const prepararBanco = s => [
  ...(distro(s).liga
    ? []
    : [
        P(
          diz('Preparar o banco'),
          diz`No ${distro(s).curto} o banco vem vazio. Este comando cria os arquivos dele.`,
          s.distro === 'fedora'
            ? 'sudo postgresql-setup --initdb'
            : 'sudo -u postgres initdb -D /var/lib/postgres/data',
          s.bancoPronto,
        ),
      ]),
  ...ligar(s, 'postgresql'),
];

export const PAGINA = diz(
  '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="utf-8">\n  <title>Meu servidor</title>\n  <style>\n    body { font-family: sans-serif; background: #10233f; color: #fff; text-align: center; padding: 15vh 20px; }\n    h1 { color: #ffd21f; }\n  </style>\n</head>\n<body>\n  <h1>Está no ar</h1>\n  <p>Esta página sai do servidor que eu montei.</p>\n</body>\n</html>\n',
);

const COMPOSE =
  'services:\n  arquivos:\n    image: nextcloud\n    ports:\n      - "8080:80"\n    volumes:\n      - ./arquivos:/var/www/html\n    restart: always\n\n  senhas:\n    image: vaultwarden/server\n    ports:\n      - "8081:80"\n    volumes:\n      - ./senhas:/data\n    restart: always\n\n  monitor:\n    image: louislam/uptime-kuma:1\n    ports:\n      - "3001:3001"\n    volumes:\n      - ./monitor:/app/data\n    restart: always\n\n  banco:\n    image: postgres:17\n    environment:\n      POSTGRES_PASSWORD: troque-esta-senha\n    volumes:\n      - ./banco:/var/lib/postgresql/data\n    restart: always\n';

const BACKUP = diz(
  '#!/bin/bash\n# Compacta os dados da empresa e apaga cópias antigas\nset -e\ndestino=/srv/backup\nmkdir -p $destino\ntar -czf $destino/empresa-$(date +%F).tar.gz -C /srv empresa\nfind $destino -name "empresa-*.tar.gz" -mtime +14\necho "backup pronto: $(ls $destino | wc -l) arquivo(s)"\n',
);

function espelhar(s, m, pasta, nome) {
  const d = S.discos(m)
    .filter(x => x.slot !== 'disco')
    .map(x => x.dev);
  const md = '/dev/md0';
  const linha = `${md} ${pasta} ext4 defaults 0 0`;
  if (!espelho(m) && !s.raid) {
    return [
      P(
        diz('Colocar dois discos iguais'),
        diz(
          'Esta máquina não tem dois discos de dados do mesmo tamanho. Desligue, volte à bancada e instale.',
        ),
        'sudo poweroff',
        false,
      ),
    ];
  }
  return [
    P(
      diz('Espelhar os dois discos'),
      diz(
        'O RAID 1 grava tudo nos dois ao mesmo tempo. Se um queimar, o outro continua com uma cópia completa.',
      ),
      `sudo mdadm --create ${md} --level=1 --raid-devices=2 ${d.join(' ')}`,
      s.raid,
      { caderno: 'raid' },
    ),
    P(
      diz('Criar o sistema de arquivos'),
      diz('Um disco novo é um espaço em branco. O ext4 organiza esse espaço em pastas e arquivos.'),
      `sudo mkfs.ext4 ${md}`,
      s.formatados.includes(md),
    ),
    P(diz('Criar a pasta'), nome, `sudo mkdir -p ${pasta}`, S.pasta(s, pasta)),
    P(
      diz('Montar o disco na pasta'),
      diz('No Linux não existe D: ou E:. Um disco aparece dentro de uma pasta que você escolhe.'),
      `sudo mount ${md} ${pasta}`,
      s.montagens[pasta],
    ),
    P(
      diz('Montar sozinho ao ligar'),
      diz(
        'O arquivo /etc/fstab diz o que montar em cada partida. Sem esta linha, o disco some depois de reiniciar.',
      ),
      `echo '${linha}' | sudo tee -a /etc/fstab`,
      S.fstab(s).some(x => x[1] === pasta),
    ),
  ];
}

/**
 * Compartilhar uma pasta na rede com o Samba: o jeito sem Docker de ter os arquivos em todos os
 * aparelhos.
 */
function compartilhar(s, nome, pasta) {
  const conf = '/etc/samba/smb.conf';
  const certa = t => {
    const x = S.compartilhadas(t ?? '')[nome];
    return x?.path === pasta && !x.le;
  };
  const vivo = s.servicos.samba?.on;
  const u = S.unidade(s, 'samba');
  return [
    P(
      diz('Virar dono da pasta'),
      diz('Ela nasceu do root, porque você usou sudo. $USER é trocado pelo seu nome de usuário.'),
      `sudo chown $USER ${pasta}`,
      S.dono(s, pasta) === s.usuario,
    ),
    P(
      diz('Compartilhar a pasta'),
      diz(
        'O smb.conf diz o que o Samba mostra na rede. O tee -a acrescenta estas três linhas no fim do arquivo.',
      ),
      `printf '[${nome}]\\n   path = ${pasta}\\n   read only = no\\n' | sudo tee -a ${conf}`,
      certa(s.arquivos[conf]),
    ),
    P(
      diz('Criar a senha de rede'),
      diz('O Samba guarda senhas próprias, separadas das do Linux.'),
      'sudo smbpasswd -a $USER',
      s.senhasSmb?.includes(s.usuario),
    ),
    distro(s).liga
      ? P(
          diz('Aplicar a configuração'),
          diz('O serviço só lê o arquivo quando liga.'),
          `sudo systemctl restart ${u}`,
          vivo && certa(s.smbAtivo),
        )
      : P(
          diz('Ligar o Samba'),
          diz`No ${distro(s).curto}, instalar não liga. O enable --now liga agora e em toda partida.`,
          `sudo systemctl ${vivo ? 'restart' : 'enable --now'} ${u}`,
          vivo && certa(s.smbAtivo),
        ),
    ...abrePorta(s, 'samba', 445),
    abrir(
      diz('Abrir no seu notebook'),
      diz('É o mesmo protocolo de pasta de rede do Windows e do Mac. Envie umas fotos por ali.'),
      `smb://${S.ipDe(s)}/${nome}`,
      s.visto['app-pasta'],
    ),
  ];
}

const usaDocker = s => [
  {
    ...instalar(
      s,
      diz('Instalar o Docker'),
      diz(
        'Ele roda cada programa em um contêiner, com tudo o que o programa precisa, sem espalhar arquivos pelo sistema.',
      ),
      'docker',
    ),
    caderno: 'conteiner',
  },
  ...ligar(s, 'docker'),
];

const semSudo = s => [
  P(
    diz('Usar o Docker sem sudo'),
    diz(
      'Quem está no grupo docker manda no Docker direto. Em um servidor de verdade, isso equivale a dar poder de administrador.',
    ),
    'sudo usermod -aG docker $USER',
    s.grupoDocker,
  ),
  P(
    diz('Fazer o grupo valer agora'),
    diz('Um grupo novo só entra em uso no próximo login. O newgrp adianta isso.'),
    'newgrp docker',
    s.grupoDocker === 'ativo',
  ),
];

/** Fora do Arch, o que liga o Docker à placa NVIDIA vem do repositório da própria NVIDIA. */
function placaNoDocker(s) {
  const url = 'https://nvidia.github.io/libnvidia-container/';
  const chave = '/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg';
  const apt = '/etc/apt/sources.list.d/nvidia-container-toolkit.list';
  const rpm = '/etc/yum.repos.d/nvidia-container-toolkit.repo';
  const ger = distro(s).ger;
  return [
    ...(ger === 'apt'
      ? [
          P(
            diz('Guardar a chave da NVIDIA'),
            diz(
              'Com ela, o apt confere se os pacotes vieram mesmo da NVIDIA e não foram trocados no caminho.',
            ),
            `curl -fsSL ${url}gpgkey | sudo gpg --dearmor -o ${chave}`,
            S.existe(s, chave),
          ),
          P(
            diz('Somar o repositório dela'),
            diz(
              'O sed encaixa na linha o lugar da chave, e o tee grava o resultado na pasta de repositórios.',
            ),
            `curl -sL ${url}stable/deb/nvidia-container-toolkit.list | sed 's#deb https://#deb [signed-by=${chave}] https://#g' | sudo tee ${apt}`,
            /signed-by=/.test(s.arquivos[apt] ?? ''),
          ),
          P(
            diz('Atualizar a lista de programas'),
            diz('Agora com o repositório novo.'),
            'sudo apt update',
            s.fontes?.includes('libnvidia-container'),
          ),
        ]
      : ger === 'dnf'
        ? [
            P(
              diz('Somar o repositório da NVIDIA'),
              diz('O Fedora guarda um arquivo por repositório nesta pasta.'),
              `curl -sL ${url}stable/rpm/nvidia-container-toolkit.repo | sudo tee ${rpm}`,
              S.existe(s, rpm),
            ),
          ]
        : []),
    instalar(
      s,
      diz('Instalar a ponte com a placa'),
      diz(
        'Um contêiner não enxerga a placa de vídeo sozinho. Este pacote entrega ela para quem pedir.',
      ),
      'nvidia-container-toolkit',
    ),
    P(
      diz('Avisar o Docker'),
      diz('Escreve a novidade no daemon.json, que é a configuração do Docker.'),
      'sudo nvidia-ctk runtime configure --runtime=docker',
      /nvidia/.test(s.arquivos['/etc/docker/daemon.json'] ?? ''),
    ),
    P(
      diz('Reiniciar o Docker'),
      diz('Ele só lê a configuração quando liga.'),
      'sudo systemctl restart docker',
      s.docker?.nvidia,
    ),
  ];
}

/** Usar o Nextcloud longe de casa, pela rede do Tailscale. */
function daRua(s) {
  const v = s.visto;
  const k = s.docker?.caixas.find(x => x.imagem === 'nextcloud' && x.on);
  const ip = S.ipTail(s);
  return [
    abrir(
      diz('Sair de casa'),
      diz(
        'Leve o notebook para a rua e tente o mesmo endereço, usando o 4G do celular. Não vai abrir: 192.168 só existe dentro da sua rede.',
      ),
      `http://${S.ipDe(s)}:8080`,
      v.rua || v.deFora,
      { rua: true },
    ),
    P(
      diz('Instalar o Tailscale'),
      diz('O instalador oficial descobre a sua distribuição, instala o programa e liga o serviço.'),
      'curl -fsSL https://tailscale.com/install.sh | sh',
      S.tem(s, 'tailscale') && s.servicos.tailscaled?.on,
      { caderno: 'tailscale' },
    ),
    P(
      diz('Entrar na sua rede'),
      diz(
        'Ele mostra um link para você entrar com a sua conta. Os aparelhos que usam a mesma conta passam a se enxergar.',
      ),
      'sudo tailscale up',
      ip,
    ),
    P(
      diz('Descobrir o endereço novo'),
      diz(
        'Cada aparelho ganha um que começa com 100. Ele não muda, nem quando você troca de rede.',
      ),
      'tailscale ip -4',
      v.tailscale,
    ),
    abrir(
      diz('Tentar de novo, da rua'),
      diz('Agora o caminho existe. Mas o Nextcloud desconfia de endereços que ele não conhece.'),
      `http://${ip}:8080`,
      v.dominio || v.deFora,
      { rua: true },
    ),
    P(
      diz('Apresentar o endereço ao Nextcloud'),
      diz(
        'O occ é o comando de administração dele. O -u roda como www-data, o usuário do servidor web, e a lista trusted_domains diz por quais endereços ele atende.',
      ),
      `sudo docker exec -u www-data ${k?.nome ?? 'nuvem'} php occ config:system:set trusted_domains 1 --value=${ip}`,
      v.deFora || (k && ip && S.confia(s, k, ip)),
    ),
    abrir(
      diz('Ver as fotos da rua'),
      diz(
        'Abra outra vez, ainda no 4G, e envie umas fotos. Elas vão direto para o espelho em casa.',
      ),
      `http://${ip}:8080`,
      v.deFora,
      { rua: true },
    ),
  ];
}

const noAr = (s, app) =>
  S.portas(s).some(p => p.app === app || (p.caixa && S.imgDe(p.caixa).app === app));

const Z = s => (s.distro === 'fedora' ? ':Z' : '');

const TEXTO_Z = s =>
  s.distro === 'fedora'
    ? diz(' O :Z avisa o SELinux, a proteção extra do Fedora, que o contêiner pode usar a pasta.')
    : '';

/** Do download do modelo em diante, com o Ollama instalado no sistema ou dentro de um contêiner. */
function usarModelo(s, x, dentro) {
  const o = dentro ? `docker exec ${dentro} ollama` : 'ollama';
  const v = s.visto;
  return [
    P(
      diz`Baixar o ${x.nome}`,
      diz`São ${num(x.arquivo)} GB de pesos, que ficam guardados no ${dentro ? diz('volume, fora do contêiner. Se você apagar o contêiner, eles continuam lá.') : diz('disco.')}`,
      `${o} pull ${x.tag}`,
      s.modelos.includes(x.tag),
      { caderno: 'quant' },
    ),
    P(
      diz('Conversar com ele'),
      diz('O --verbose mostra a velocidade no fim. Compare com a estimativa que você viu antes.'),
      diz`${o} run ${x.tag} --verbose "O que é um servidor?"`,
      v.conversa,
      { caderno: 'token' },
    ),
    s.carregado || v.ps
      ? P(
          diz('Ver onde ele está rodando'),
          diz('A coluna PROCESSOR diz quanto do modelo ficou na placa de vídeo.'),
          `${o} ps`,
          v.ps,
          { caderno: 'vram' },
        )
      : P(
          diz('Ver onde ele está rodando'),
          diz(
            'O modelo saiu da memória quando a máquina reiniciou. Converse com ele de novo para carregar, e depois olhe com ollama ps.',
          ),
          diz`${o} run ${x.tag} "Oi"`,
          false,
        ),
    P(
      diz('Chamar pela API'),
      diz(
        'É assim que um site ou aplicativo seu conversa com o modelo: um pedido em JSON para a porta 11434.',
      ),
      diz`curl localhost:11434/api/generate -d '{"model":"${x.tag}","prompt":"O que é VRAM?","stream":false}'`,
      v.api,
    ),
  ];
}

/**
 * Roteiro guiado do objetivo, com o que já foi feito. missao.docker escolhe entre contêineres e
 * instalação direta.
 */
const LAB =
  'services:\n  painel:\n    image: portainer/portainer-ce\n    ports:\n      - "9000:9000"\n    restart: always\n\n  senhas:\n    image: vaultwarden/server\n    ports:\n      - "8081:80"\n    volumes:\n      - ./senhas:/data\n    restart: always\n\n  monitor:\n    image: louislam/uptime-kuma:1\n    ports:\n      - "3001:3001"\n    volumes:\n      - ./monitor:/app/data\n    restart: always\n';

export function passos(s, m, missao) {
  if (missao.trilha === 'aws') return passosAws(s, missao);
  if (missao.trilha === 'cluster') return passosCluster(s, m, missao);
  if (s.distro === 'macos') return passosMac(s, m, missao, { P, pagina: abrir, usarModelo });
  const v = s.visto;
  const x = MODELOS[missao.modelo];
  const d = distro(s);
  const placa = gpus(m)[0];
  const roteiro = missao.roteiro ?? missao.id;
  if (missao.tela) {
    return [
      P(
        diz('Achar a placa de vídeo'),
        diz(
          'O | passa a saída de um comando para o outro. Aqui, o grep mostra só as linhas com VGA.',
        ),
        'lspci | grep VGA',
        v.lspci,
      ),
      ...lista(s, 'steam'),
      ...driver(s, m),
      ...(placa?.amd
        ? [
            instalar(
              s,
              diz('Instalar um teste de vídeo'),
              diz(
                'Placas AMD não precisam de driver à parte: ele já vem no Linux. Este programa mede a placa.',
              ),
              'glmark2',
            ),
          ]
        : []),
      instalar(
        s,
        diz('Instalar a Steam'),
        diz('A Steam traz o Proton, que faz jogos de Windows rodarem no Linux.'),
        'steam',
      ),
      P(
        diz('Jogar'),
        diz('Abre o jogo na sua máquina. Compare as resoluções e os limites de quadros.'),
        'steam',
        v.jogo,
        { caderno: 'quadros' },
      ),
    ];
  }
  if (x) {
    return [
      ...ssh(s),
      P(
        diz('Achar as peças'),
        diz('Lista o que está ligado na placa-mãe.') +
          (placa ? diz(' Procure a sua placa de vídeo na saída.') : ''),
        'lspci',
        v.lspci,
      ),
      ...lista(s, placa && !placa.amd && 'driver'),
      ...driver(s, m),
      ...(missao.docker
        ? [
            ...usaDocker(s),
            ...semSudo(s),
            ...(placa && !placa.amd ? placaNoDocker(s) : []),
            P(
              diz('Subir o Ollama'),
              diz`O -v guarda os modelos em um volume e o -p abre a porta da API.${!placa ? '' : placa.amd ? diz(' Os --device entregam a placa AMD ao contêiner, e a etiqueta rocm é a versão feita para ela.') : diz(' O --gpus=all entrega a placa de vídeo ao contêiner.')}`,
              `docker run -d --name ollama ${!placa ? '' : placa.amd ? '--device /dev/kfd --device /dev/dri ' : '--gpus=all '}-v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama${placa?.amd ? ':rocm' : ''}`,
              S.caixaOllama(s) && (!placa || S.caixaOllama(s).gpu),
            ),
            ...usarModelo(s, x, S.caixaOllama(s)?.nome ?? 'ollama'),
            ...(s.vm
              ? []
              : [
                  P(
                    diz('Dar uma tela de conversa'),
                    diz(
                      'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama. O --network=host faz ele usar a rede do servidor.',
                    ),
                    'docker run -d --name webui --network=host -e OLLAMA_BASE_URL=http://127.0.0.1:11434 -v webui:/app/backend/data --restart always ghcr.io/open-webui/open-webui:main',
                    noAr(s, 'chat'),
                  ),
                ]),
          ]
        : [
            P(
              diz('Instalar o Ollama'),
              diz(
                'Baixa o instalador e passa direto para o sh executar. O | liga a saída de um comando na entrada do outro.',
              ),
              'curl -fsSL https://ollama.com/install.sh | sh',
              S.tem(s, 'ollama'),
            ),
            ...usarModelo(s, x),
            ...(s.vm
              ? []
              : [
                  P(
                    diz('Instalar o uv'),
                    diz(
                      'Ele roda programas em Python em um canto separado, sem misturar com o Python do sistema.',
                    ),
                    'curl -LsSf https://astral.sh/uv/install.sh | sh',
                    S.tem(s, 'uv') || noAr(s, 'chat'),
                  ),
                  P(
                    diz('Dar uma tela de conversa'),
                    diz(
                      'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama.',
                    ),
                    'uvx --python 3.11 open-webui@latest serve',
                    noAr(s, 'chat'),
                  ),
                ]),
          ]),
      ...(s.vm
        ? []
        : [
            ...(s.distro === 'fedora'
              ? [
                  P(
                    diz('Liberar a porta no firewall'),
                    diz('O Fedora vem com o firewall ligado, e a página usa a porta 8080.'),
                    'sudo firewall-cmd --add-port=8080/tcp',
                    s.fw.portas.includes(8080),
                  ),
                ]
              : []),
            abrir(
              diz('Usar do seu notebook'),
              diz(
                'Abra a página de outro computador da casa e faça uma pergunta. Quem responde é a máquina que você montou.',
              ),
              `http://${S.ipDe(s)}:8080`,
              v['app-chat'],
            ),
          ]),
    ];
  }
  if (roteiro === 'lab') {
    const casa = S.casa(s) + '/lab';
    const no = s.docker?.caixas.filter(k => k.projeto === 'lab' && k.on).length;
    return [
      P(
        diz('Conhecer o processador'),
        diz(
          'Os de final T gastam pouca energia. É por isso que um mini PC pode ficar ligado o dia inteiro.',
        ),
        'lscpu',
        s.historico.some(h => /^lscpu/.test(h)),
      ),
      ...lista(s),
      instalar(
        s,
        diz('Instalar o Docker'),
        diz(
          'Cada programa do homelab roda em um contêiner. O compose sobe todos a partir de um arquivo só.',
        ),
        'docker',
        'compose',
      ),
      ...ligar(s, 'docker'),
      ...semSudo(s),
      P(
        diz('Criar a pasta do homelab'),
        diz(
          'O arquivo e os dados dos programas ficam juntos aqui. Copiar esta pasta é o seu backup.',
        ),
        'mkdir -p ~/lab',
        S.pasta(s, casa),
      ),
      P(
        diz('Entrar na pasta'),
        diz('O compose procura o arquivo dele na pasta em que você está.'),
        'cd ~/lab',
        s.cwd === casa || no > 2,
      ),
      P(
        diz('Descrever os serviços'),
        diz(
          'Um painel para os contêineres, um cofre de senhas e um monitor. O editor tem um exemplo pronto para colar.',
        ),
        'nano compose.yaml',
        S.existe(s, casa + '/compose.yaml'),
        { exemplo: LAB, caderno: 'conteiner' },
      ),
      P(
        diz('Subir tudo'),
        diz('Lê o arquivo e liga os três de uma vez.'),
        'docker compose up -d',
        no > 2,
      ),
      P(
        diz('Ver quanto pesa'),
        diz('Três serviços no ar, e o mini PC quase não sente.'),
        'docker ps',
        s.historico.some(h => /docker (ps|stats)/.test(h)),
      ),
      abrir(
        diz('Abrir o cofre de senhas'),
        diz('Acesse do seu notebook, pelo endereço do mini PC na rede de casa.'),
        `http://${S.ipDe(s)}:8081`,
        v['app-senhas'],
      ),
      abrir(
        diz('Abrir o monitor'),
        diz('O Uptime Kuma avisa quando algum serviço cai.'),
        `http://${S.ipDe(s)}:3001`,
        v['app-monitor'],
      ),
    ];
  }
  if (roteiro === 'nas' && !missao.docker) {
    return [
      P(
        diz('Ver os discos'),
        diz('O disco do sistema aparece dividido em partes. Os outros dois estão vazios.'),
        'lsblk',
        v.lsblk,
      ),
      ...lista(s),
      instalar(
        s,
        diz('Instalar as ferramentas'),
        diz(
          'O mdadm junta discos em um espelho. O Samba mostra pastas do servidor para os outros aparelhos da casa.',
        ),
        'mdadm',
        'samba',
      ),
      ...espelhar(s, m, '/srv/nuvem', diz('É nela que as fotos e os arquivos vão morar.')),
      ...compartilhar(s, 'fotos', '/srv/nuvem'),
      P(
        diz('Conferir o espelho'),
        diz('Procure "clean" e os dois discos em "active sync".'),
        'sudo mdadm --detail /dev/md0',
        v.raid,
      ),
    ];
  }
  if (roteiro === 'nas') {
    return [
      P(
        diz('Ver os discos'),
        diz('O disco do sistema aparece dividido em partes. Os outros dois estão vazios.'),
        'lsblk',
        v.lsblk,
      ),
      ...lista(s),
      instalar(
        s,
        diz('Instalar as ferramentas de disco'),
        diz('O mdadm junta discos em um espelho.'),
        'mdadm',
      ),
      ...espelhar(s, m, '/srv/nuvem', diz('É nela que as fotos e os arquivos vão morar.')),
      ...usaDocker(s),
      P(
        diz('Subir o Nextcloud'),
        diz(
          'É o programa que faz o papel do iCloud. O -v guarda os dados no espelho, fora do contêiner, e o --restart liga ele junto com a máquina.',
        ),
        'sudo docker run -d --name nuvem -p 8080:80 -v /srv/nuvem:/var/www/html --restart always nextcloud',
        s.docker?.caixas.some(k => k.imagem === 'nextcloud' && k.on),
      ),
      abrir(
        diz('Abrir a sua nuvem'),
        diz('Acesse do seu notebook, pelo endereço do servidor na rede de casa.'),
        `http://${S.ipDe(s)}:8080`,
        v['app-nextcloud'],
      ),
      ...(missao.fora ? daRua(s) : []),
      P(
        diz('Conferir o espelho'),
        diz('Procure "clean" e os dois discos em "active sync".'),
        'sudo mdadm --detail /dev/md0',
        v.raid,
      ),
    ];
  }
  if (roteiro === 'empresa') {
    const caixas = s.docker?.caixas.filter(k => k.projeto === 'empresa' && k.on).length;
    const porDocker = missao.docker;
    const sh = '/usr/local/bin/backup.sh';
    const cron = s.arquivos['/var/spool/cron/crontabs/root'] ?? '';
    return [
      ...(!porDocker
        ? [
            ...lista(s),
            instalar(
              s,
              diz('Instalar as ferramentas'),
              diz(
                'mdadm para os discos, Samba para as pastas da rede e PostgreSQL para o banco de dados.',
              ),
              'mdadm',
              'samba',
              'postgresql',
            ),
            ...espelhar(s, m, '/srv/empresa', diz('Tudo o que a empresa grava vai ficar aqui.')),
            ...compartilhar(s, 'empresa', '/srv/empresa'),
            ...prepararBanco(s),
            P(
              diz('Criar o banco da empresa'),
              diz(
                'O banco tem um administrador próprio, o usuário postgres. O sudo -u roda o comando como ele.',
              ),
              'sudo -u postgres psql -c "CREATE DATABASE empresa;"',
              s.bancos?.length > 1,
            ),
          ]
        : [
            ...lista(s),
            instalar(
              s,
              diz('Instalar as ferramentas'),
              diz(
                'mdadm para os discos, Docker para os programas e o compose para subir vários de uma vez.',
              ),
              'mdadm',
              'docker',
              'compose',
            ),
            ...ligar(s, 'docker'),
            ...espelhar(s, m, '/srv/empresa', diz('Tudo o que a empresa grava vai ficar aqui.')),
            P(
              diz('Virar dono da pasta'),
              diz(
                'Assim você edita os arquivos sem sudo. $USER é trocado pelo seu nome de usuário.',
              ),
              'sudo chown $USER /srv/empresa',
              S.dono(s, '/srv/empresa') === s.usuario,
            ),
            P(
              diz('Entrar na pasta'),
              diz('O compose procura o arquivo dele na pasta em que você está.'),
              'cd /srv/empresa',
              s.cwd === '/srv/empresa' || caixas > 2,
            ),
            P(
              diz('Descrever os serviços'),
              diz(
                'Um arquivo só diz quais programas rodam, em que portas e onde guardam dados. O editor tem um exemplo pronto para colar.',
              ),
              'nano compose.yaml',
              S.existe(s, '/srv/empresa/compose.yaml'),
              { exemplo: COMPOSE, caderno: 'conteiner' },
            ),
            P(
              diz('Subir tudo'),
              diz(
                'Lê o arquivo e liga os quatro serviços. O mesmo arquivo recria a empresa inteira em outra máquina.',
              ),
              'sudo docker compose up -d',
              caixas > 2,
            ),
            abrir(
              diz('Abrir o painel de monitoramento'),
              diz('O Uptime Kuma avisa quando algum serviço cai.'),
              `http://${S.ipDe(s)}:3001`,
              v['app-monitor'],
            ),
          ]),
      ...(s.distro === 'fedora'
        ? []
        : [
            ...(s.distro === 'ubuntu'
              ? []
              : [
                  instalar(
                    s,
                    diz('Instalar o firewall'),
                    diz('O ufw é o jeito simples de controlar quais portas ficam abertas.'),
                    'firewall',
                  ),
                ]),
            P(
              diz('Liberar o SSH no firewall'),
              diz(
                'Sempre libere a sua entrada antes de ligar o firewall. Ao contrário, você fica trancado do lado de fora.',
              ),
              'sudo ufw allow OpenSSH',
              s.fw.portas.includes(22),
            ),
            ...(porDocker
              ? []
              : [
                  P(
                    diz('Liberar a pasta de rede'),
                    diz(
                      'O ufw conhece alguns programas pelo nome. Este abre a porta 445, do Samba.',
                    ),
                    'sudo ufw allow Samba',
                    s.fw.portas.includes(445),
                  ),
                ]),
            P(
              diz('Ligar o firewall'),
              diz('A partir daqui, só passa o que você liberou.') +
                (porDocker ? diz(' As portas publicadas pelo Docker passam por fora do ufw.') : ''),
              'sudo ufw enable',
              s.fw.ativo,
            ),
          ]),
      P(
        diz('Escrever o backup'),
        diz(
          'O espelho não protege contra apagar algo por engano. Este script guarda uma cópia compactada em outro disco.',
        ),
        `sudo nano ${sh}`,
        S.existe(s, sh),
        { exemplo: BACKUP },
      ),
      P(
        diz('Permitir a execução'),
        diz('Um arquivo de texto só vira programa quando tem a permissão x.'),
        `sudo chmod +x ${sh}`,
        /[1357]/.test(S.modo(s, sh)) && S.existe(s, sh),
      ),
      P(
        diz('Testar o backup'),
        diz('Backup que nunca foi testado não conta.'),
        `sudo ${sh}`,
        S.filhos(s, '/srv/backup').some(n => /\.tar\.gz$/.test(n)),
      ),
      P(
        diz('Agendar para toda noite'),
        diz(
          'O cron roda comandos em horários marcados. Os cinco campos são minuto, hora, dia, mês e dia da semana.',
        ),
        `echo "0 3 * * * ${sh}" | sudo crontab -`,
        cron.includes(sh),
      ),
    ];
  }
  const memoria = P(
    diz('Conhecer a memória'),
    diz('Mostra quanta RAM a máquina tem e quanta está livre. O -h deixa os números legíveis.'),
    'free -h',
    v.free,
  );
  if ((roteiro === 'site' || roteiro === 'nsite') && missao.docker) {
    const pag = `${S.casa(s)}/site/index.html`;
    const arq = `${S.casa(s)}/site/Dockerfile`;
    const web = s.docker?.caixas.find(
      k => k.on && S.imgDe(k).app === 'nginx' && k.portas.some(p => p[0] === 80),
    );
    const banco = s.docker?.caixas.find(k => k.on && k.imagem === 'postgres');
    const nome = web?.nome ?? 'web';
    const receita = s.vm || missao.cliente; // a página vai dentro da imagem, para rodar em outra máquina
    return [
      ...ssh(s),
      memoria,
      ...lista(s),
      ...usaDocker(s),
      ...semSudo(s),
      P(
        diz('Rodar o primeiro contêiner'),
        diz(
          'O Docker baixa a imagem, cria o contêiner, mostra a mensagem e termina. Se ela apareceu, está tudo certo.',
        ),
        'docker run hello-world',
        v.hello,
      ),
      P(
        diz('Criar a pasta do site'),
        diz('A página fica no servidor, fora do contêiner.'),
        'mkdir -p ~/site',
        S.pasta(s, `${S.casa(s)}/site`),
      ),
      P(
        diz('Escrever a sua página'),
        diz(
          'Abre um editor dentro do terminal. Escreva a sua página ou cole o exemplo, salve e saia.',
        ),
        'nano ~/site/index.html',
        s.arquivos[pag]?.trim(),
        { exemplo: PAGINA },
      ),
      ...(!receita
        ? [
            P(
              diz('Subir o servidor web'),
              diz`O -p liga a porta 80 do servidor à 80 do contêiner. O -v mostra a sua pasta lá dentro, no lugar em que o nginx procura páginas.${TEXTO_Z(s)}`,
              `docker run -d --name web -p 80:80 -v ~/site:/usr/share/nginx/html${Z(s)} --restart always nginx`,
              web,
            ),
          ]
        : [
            P(
              diz('Escrever a receita da imagem'),
              diz(
                'O Dockerfile diz como montar a sua imagem: partir do nginx e copiar a página para dentro.',
              ),
              'nano ~/site/Dockerfile',
              s.arquivos[arq]?.trim(),
              { exemplo: 'FROM nginx\nCOPY index.html /usr/share/nginx/html/\n' },
            ),
            P(
              diz('Construir a imagem'),
              diz(
                'O -t dá um nome a ela. A mesma imagem roda igual em qualquer servidor com Docker.',
              ),
              'docker build -t meusite ~/site',
              v.build,
            ),
            P(
              diz('Subir o seu site'),
              diz(
                'O -p liga a porta 80 do servidor à 80 do contêiner, e o --restart liga ele de novo se a máquina reiniciar.',
              ),
              'docker run -d --name web -p 80:80 --restart always meusite',
              web,
            ),
          ]),
      P(
        diz('Ver o que está rodando'),
        diz('Mostra os contêineres no ar e as portas de cada um.'),
        'docker ps',
        v.dockerps,
      ),
      P(
        diz('Testar de dentro'),
        diz('O curl pede a página e mostra o que voltou.'),
        'curl localhost',
        v.pagina,
      ),
      abrir(
        diz('Abrir de fora'),
        s.vm
          ? diz('Este endereço vale na internet inteira.')
          : diz('Abra do seu notebook, pelo endereço do servidor na rede de casa.'),
        `http://${S.ipDe(s)}`,
        v.site,
        { caderno: 'porta' },
      ),
      P(
        diz('Olhar dentro do contêiner'),
        diz(
          'O exec roda um comando lá dentro. Com -it e bash no fim, você entra nele: docker exec -it web bash.',
        ),
        `docker exec ${nome} ls -l /usr/share/nginx/html`,
        v.exec,
      ),
      ...(s.vm
        ? [
            instalar(
              s,
              diz('Barrar invasores'),
              diz(
                'Todo servidor na internet recebe tentativas de senha o dia inteiro. O fail2ban bloqueia quem insiste. Ele cuida do servidor inteiro, então fica fora do Docker.',
              ),
              'fail2ban',
            ),
            ...ligar(s, 'fail2ban'),
            P(
              diz('Ver quem foi bloqueado'),
              diz('Em poucos minutos no ar, já apareceram os primeiros.'),
              'sudo fail2ban-client status sshd',
              v.banidos,
            ),
          ]
        : missao.cliente
          ? []
          : [
              P(
                diz('Subir o banco de dados'),
                diz(
                  'O -e passa a senha para o PostgreSQL, e o -v guarda os dados em um volume. Sem o volume, apagar o contêiner apaga o banco.',
                ),
                'docker run -d --name banco -e POSTGRES_PASSWORD=troque-esta-senha -v banco:/var/lib/postgresql/data --restart always postgres:17',
                banco,
              ),
              P(
                diz('Criar o banco do site'),
                diz('O psql está dentro do contêiner, então o comando vai pelo exec.'),
                `docker exec ${banco?.nome ?? 'banco'} psql -U postgres -c "CREATE DATABASE site;"`,
                banco && S.porDentro(s, banco).bancos.length > 1,
              ),
            ]),
    ];
  }
  if (roteiro === 'site' || roteiro === 'nsite') {
    return [
      ...ssh(s),
      memoria,
      ...lista(s),
      instalar(
        s,
        diz('Instalar o servidor web'),
        diz('O nginx recebe os pedidos de quem abre o seu site e devolve a página.'),
        'nginx',
      ),
      ...ligar(s, 'nginx'),
      P(
        diz('Ver se ele está no ar'),
        diz(
          'O systemctl cuida dos serviços, que são programas que rodam o tempo todo. Procure "active (running)".',
        ),
        'systemctl status nginx',
        v['status-nginx'] === true,
      ),
      P(
        diz('Escrever a sua página'),
        diz(
          'Abre um editor dentro do terminal. Escreva a sua página ou cole o exemplo, salve e saia.',
        ),
        `sudo nano ${d.web}/index.html`,
        s.arquivos[d.web + '/index.html']?.trim() &&
          !/Welcome to nginx/.test(s.arquivos[d.web + '/index.html']),
        { exemplo: PAGINA },
      ),
      P(
        diz('Testar de dentro'),
        diz('O curl pede a página e mostra o código que voltou.'),
        'curl localhost',
        v.pagina,
      ),
      ...abrePorta(s, 'http', 80),
      abrir(
        diz('Abrir de fora'),
        s.vm
          ? diz('Este endereço vale na internet inteira.')
          : diz('Abra do seu notebook, pelo endereço do servidor na rede de casa.'),
        `http://${S.ipDe(s)}`,
        v.site,
        { caderno: 'porta' },
      ),
      ...(s.vm
        ? [
            instalar(
              s,
              diz('Barrar invasores'),
              diz(
                'Todo servidor na internet recebe tentativas de senha o dia inteiro. O fail2ban bloqueia quem insiste.',
              ),
              'fail2ban',
            ),
            ...ligar(s, 'fail2ban'),
            P(
              diz('Ver quem foi bloqueado'),
              diz('Em poucos minutos no ar, já apareceram os primeiros.'),
              'sudo fail2ban-client status sshd',
              v.banidos,
            ),
          ]
        : [
            instalar(
              s,
              diz('Instalar o banco de dados'),
              diz('O PostgreSQL guarda os dados do site, como usuários e pedidos.'),
              'postgresql',
            ),
            ...prepararBanco(s),
            P(
              diz('Criar o banco do site'),
              diz(
                'O banco tem um administrador próprio, o usuário postgres. O sudo -u roda o comando como ele.',
              ),
              'sudo -u postgres psql -c "CREATE DATABASE site;"',
              s.bancos?.length > 1,
            ),
          ]),
    ];
  }
  return [
    P(
      diz('Ver os comandos'),
      diz('Lista tudo o que funciona aqui. O man explica cada um: man grep.'),
      'help',
      s.historico.some(h => /^(help|man)/.test(h)),
    ),
    P(diz('Ver os discos'), diz('Mostra os discos e onde cada um está montado.'), 'lsblk', v.lsblk),
    ...lista(s),
    instalar(
      s,
      diz('Instalar um resumo da máquina'),
      diz('Um clássico de quem gosta de Linux.'),
      'ficha',
    ),
    P(
      diz('Ver a sua máquina'),
      diz('Mostra o sistema e as peças em um quadro só.'),
      d.nomes.ficha,
      s.historico.some(h => /fetch$/.test(h) && !/install|-S/.test(h)),
    ),
  ];
}
