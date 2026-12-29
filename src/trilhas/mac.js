// Passos guiados dos objetivos do Mac mini.
import { diz } from '../idioma.js';
import { INSTALAR_BREW, LINHA_BREW, app, noPath, temBrew } from '../linux/mac.js';
import * as S from '../linux/sistema.js';
import { MODELOS } from '../regras/desempenho.js';

/** Os passos de cada objetivo do Mac. P, pagina e usarModelo vêm do passos.js. */
export function passosMac(s, m, missao, { P, pagina, usarModelo }) {
  const v = s.visto;
  const x = MODELOS[missao.modelo];
  const pronto = noPath(s);
  const caixa = n => s.docker?.caixas.find(k => k.imagem === n && k.on);
  const perfil = `${S.casa(s)}/.zprofile`;
  const base = [
    P(
      diz('Conferir o Mac'),
      diz(
        'Mostra o chip, os núcleos e a memória. No Mac a memória é uma só, dividida entre o processador e a GPU.',
      ),
      'system_profiler SPHardwareDataType',
      v.perfil,
    ),
    P(
      diz('Instalar o Homebrew'),
      diz(
        'O macOS não tem um apt. O Homebrew é a loja do terminal que quase todo mundo usa. O curl baixa o instalador e o bash executa.',
      ),
      INSTALAR_BREW,
      temBrew(s),
    ),
    P(
      diz('Guardar o caminho do Homebrew'),
      diz(
        'Os programas dele ficam em /opt/homebrew, onde o terminal não procura. Esta linha no .zprofile resolve para as próximas vezes.',
      ),
      `echo '${LINHA_BREW}' >> ~/.zprofile`,
      /brew shellenv/.test(s.arquivos[perfil] ?? ''),
    ),
    P(
      diz('Usar o caminho agora'),
      diz('O .zprofile só é lido quando o terminal abre. O eval faz a mesma linha valer já.'),
      LINHA_BREW,
      pronto,
    ),
  ];
  const acordado = P(
    diz('Não deixar o Mac dormir'),
    diz('Um servidor precisa ficar acordado. O autorestart religa o Mac quando a luz volta.'),
    'sudo pmset -a sleep 0 autorestart 1',
    s.sono?.sleep === 0,
  );
  if (x) {
    return [
      ...base,
      P(
        diz('Instalar o Ollama'),
        diz(
          'Este vai direto no macOS, sem Docker. Um contêiner no Mac não enxerga a GPU, e o modelo rodaria só no processador.',
        ),
        'brew install ollama',
        S.tem(s, 'ollama'),
      ),
      P(
        diz('Ligar o Ollama'),
        diz('O brew services liga agora e de novo toda vez que você entrar na conta.'),
        'brew services start ollama',
        s.servicos.ollama?.on,
      ),
      ...usarModelo(s, x),
      P(
        diz('Instalar o uv'),
        diz(
          'Ele roda programas em Python em um canto separado, sem misturar com o Python do sistema.',
        ),
        'brew install uv',
        S.tem(s, 'uv'),
      ),
      P(
        diz('Dar uma tela de conversa'),
        diz(
          'O Open WebUI é uma página parecida com a dos assistentes famosos, só que ligada ao seu Ollama.',
        ),
        'uvx --python 3.11 open-webui@latest serve',
        s.processos.some(p => p.app === 'chat'),
      ),
      pagina(
        diz('Conversar pela tela'),
        diz('No Mac mini o navegador está na própria máquina, então localhost funciona.'),
        'http://localhost:8080',
        v['app-chat'],
      ),
      acordado,
    ];
  }
  return [
    ...base,
    P(
      diz('Instalar o Docker Desktop'),
      diz(
        'Contêineres são um recurso do Linux, e o Mac não é Linux. O Docker Desktop resolve isso com uma máquina virtual escondida. O --cask instala aplicativos com janela. Em empresas grandes ele é pago.',
      ),
      'brew install --cask docker-desktop',
      app(s, 'Docker'),
    ),
    P(
      diz('Tentar usar'),
      diz('Instalar não basta. Leia o erro: o comando existe, mas não acha ninguém do outro lado.'),
      'docker ps',
      s.servicos.docker?.on || s.historico.some(h => /^docker (ps|info|run)/.test(h)),
    ),
    P(
      diz('Abrir o Docker Desktop'),
      diz('É ele que liga o Linux. Se você fechar o aplicativo, os contêineres param junto.'),
      'open -a Docker',
      s.servicos.docker?.on,
    ),
    P(
      diz('Ver o Linux escondido'),
      diz(
        'Este contêiner só diz em que sistema está. Compare com uname -a fora dele, que responde Darwin.',
      ),
      'docker run --rm debian uname -a',
      s.historico.some(h => /docker run.*uname/.test(h)),
    ),
    P(
      diz('Criar a pasta do site'),
      diz('Ela fica no Mac, na sua pasta pessoal.'),
      'mkdir -p ~/site',
      S.pasta(s, S.casa(s) + '/site'),
    ),
    P(
      diz('Escrever a página'),
      diz('O > grava o texto no arquivo.'),
      diz("echo '<h1>Direto do Mac mini</h1>' > ~/site/index.html"),
      S.existe(s, S.casa(s) + '/site/index.html'),
    ),
    P(
      diz('Subir o site'),
      diz(
        'O -v mostra a pasta do Mac para o Linux do Docker, e o -p traz a porta 80 do contêiner para a 8080 do Mac.',
      ),
      'docker run -d --name site -p 8080:80 -v ~/site:/usr/share/nginx/html --restart always nginx',
      caixa('nginx'),
    ),
    pagina(
      diz('Abrir no navegador'),
      diz('O navegador está no próprio Mac, então localhost funciona.'),
      'http://localhost:8080',
      v.site,
    ),
    acordado,
  ];
}
