// Programas de servidor no terminal: PostgreSQL, Ollama, uv, Samba e NVIDIA no Docker.
import { diz } from '../../idioma.js';
import { MODELOS } from '../../regras/desempenho.js';
import { semDocker } from '../docker/caixas.js';
import { compor } from '../docker/compose.js';
import { docker } from '../docker/docker.js';
import { modeloVivo, num, quem } from '../nucleo.js';
import { baixar, conversar } from '../ollama.js';
import * as S from '../sistema.js';
import { DICA_SUDO, erro, opcoes, semFim, tabela } from './apoio.js';

export const PROGRAMAS = {
  // ---- bancos, contêineres e IA
  psql(a, c) {
    if (!c.s.servicos.postgresql?.on) {
      return erro(
        'psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?',
        diz('O banco está parado. Veja com: systemctl status postgresql'),
        2,
      );
    }
    const o = opcoes(a, 'cdU');
    if (c.quem !== 'postgres' && !(c.s.caixa && o.v.U === (c.s.vars.POSTGRES_USER ?? 'postgres'))) {
      return o.v.U === 'postgres'
        ? erro(
            'psql: error: FATAL:  Peer authentication failed for user "postgres"',
            diz(
              'Fora do Docker, o banco confere quem você é no Linux. Entre como ele: sudo -u postgres psql',
            ),
            2,
          )
        : erro(
            `psql: error: FATAL:  role "${o.v.U ?? quem(c)}" does not exist`,
            c.s.caixa
              ? diz('Diga o usuário do banco: psql -U postgres')
              : diz(
                  'O PostgreSQL cria só o usuário postgres. Entre como ele: sudo -u postgres psql',
                ),
            2,
          );
    }
    const sql = (o.v.c ?? c.stdin).trim();
    const B = (c.s.bancos ??= ['postgres']);
    if (!sql && !a.includes('-l')) {
      return {
        saida: 'psql (16.10)',
        dica: diz(
          'O modo interativo ainda não está aqui. Mande o comando direto: sudo -u postgres psql -c "CREATE DATABASE loja;"',
        ),
      };
    }
    const cria = sql.match(/^create database (\w+)/i);
    const tira = sql.match(/^drop database (\w+)/i);
    if (cria) {
      if (B.includes(cria[1])) return erro(`ERROR:  database "${cria[1]}" already exists`);
      B.push(cria[1]);
      return 'CREATE DATABASE';
    }
    if (tira) {
      if (!B.includes(tira[1])) return erro(`ERROR:  database "${tira[1]}" does not exist`);
      c.s.bancos = B.filter(x => x !== tira[1]);
      return 'DROP DATABASE';
    }
    if (/^create (user|role) /i.test(sql)) return 'CREATE ROLE';
    if (/^grant /i.test(sql)) return 'GRANT';
    if (/^select version/i.test(sql)) return 'PostgreSQL 16.10 on x86_64-pc-linux-gnu';
    if (a.includes('-l') || /^\\l/.test(sql)) {
      return tabela(
        `   Name    |  Owner\n-----------+----------\n${B.map(x => ` ${x.padEnd(9)} | postgres`).join('\n')}\n(${B.length} rows)`,
      );
    }
    return erro(
      diz(`ERROR:  comando fora do simulador`),
      diz('Aqui funcionam CREATE DATABASE, DROP DATABASE, CREATE USER, GRANT e \\l.'),
    );
  },
  createdb: (a, c) => PROGRAMAS.psql(['-c', `create database ${a[0]}`], c),
  pg_dump: (a, c) =>
    (c.quem === 'postgres' || (c.s.caixa && a.includes('-U'))) &&
    (c.s.bancos ?? ['postgres']).includes(a.at(-1))
      ? `--\n-- PostgreSQL database dump\n--\n-- Database: ${a.at(-1)}`
      : erro(
          `pg_dump: error: connection to server failed: FATAL:  role "${quem(c)}" does not exist`,
          diz('Rode como o dono do banco: sudo -u postgres pg_dump nome'),
        ),
  'postgresql-setup': (a, c) => iniciarBanco(c),
  initdb: (a, c) => iniciarBanco(c),
  docker,
  'docker-compose': (a, c) => semDocker(c) ?? compor(a, c),
  // ---- placa de vídeo no Docker, chave de repositório, Python sem instalar no sistema
  'nvidia-ctk'(a, c) {
    if (a.slice(0, 2).join(' ') !== 'runtime configure') {
      return tabela('Usage:\n  nvidia-ctk runtime configure --runtime=docker');
    }
    if (!c.root) {
      return erro(
        'ERRO[0000] unable to flush config: open /etc/docker/daemon.json: permission denied',
        DICA_SUDO,
      );
    }
    S.criarPasta(c.s, '/etc/docker');
    c.s.arquivos['/etc/docker/daemon.json'] =
      '{\n    "runtimes": {\n        "nvidia": {\n            "args": [],\n            "path": "nvidia-container-runtime"\n        }\n    }\n}\n';
    return 'INFO[0000] Wrote updated config to /etc/docker/daemon.json\nINFO[0000] It is recommended that docker daemon be restarted.';
  },
  gpg(a, c) {
    const i = a.findIndex(x => x === '-o' || x === '--output');
    if (!a.includes('--dearmor')) {
      return erro(
        diz('gpg: fora do simulador'),
        diz('Aqui ele só converte a chave de um repositório: gpg --dearmor -o arquivo'),
      );
    }
    if (!/BEGIN PGP/.test(c.stdin)) {
      return erro(
        'gpg: no valid OpenPGP data found.',
        diz('A chave precisa chegar pelo |, vinda do curl.'),
        2,
      );
    }
    const e =
      i < 0
        ? null
        : S.gravar(c.s, S.caminho(c.s, a[i + 1] ?? ''), diz('chave em formato binário\n'), c.root);
    return e
      ? erro(
          `gpg: can't create '${a[i + 1]}': ${e}`,
          e === 'Permission denied' ? DICA_SUDO : undefined,
          2,
        )
      : '';
  },
  'instalar-uv'(a, c) {
    if (!S.tem(c.s, 'uv')) c.s.pacotes.push('uv');
    return {
      saida: [
        { t: 'downloading uv 0.9.13 x86_64-unknown-linux-gnu', ms: 700 },
        { t: "installing to ~/.local/bin\n  uv\n  uvx\neverything's installed!" },
      ],
    };
  },
  uvx(a, c) {
    const p = a.find(x => /^open-webui/.test(x));
    if (!p || a.at(-1) !== 'serve') {
      return erro(
        diz('uvx: fora do simulador'),
        diz('Aqui ele roda a tela de conversa: uvx --python 3.11 open-webui@latest serve'),
      );
    }
    const o = S.portas(c.s).find(x => x.porta === 8080);
    if (o) {
      return erro(
        "ERROR:    [Errno 98] error while attempting to bind on address ('0.0.0.0', 8080): address already in use",
        diz`O ${o.proc} já usa a porta 8080.`,
      );
    }
    c.s.processos.push({
      pid: 5000 + c.s.historico.length + c.s.processos.length,
      u: quem(c),
      cpu: 0.4,
      mem: 4,
      cmd: 'open-webui serve',
      porta: 8080,
      app: 'chat',
    });
    return {
      saida: [
        { t: 'Installed 262 packages in 1.9s', ms: 1800 },
        { t: 'INFO:     Uvicorn running on http://0.0.0.0:8080' },
      ],
      dica: diz(
        'No Linux de verdade ele prende o terminal até o Ctrl+C e some quando a máquina reinicia. Aqui foi para o fundo. Para parar: pkill open-webui',
      ),
    };
  },

  // ---- pasta compartilhada na rede
  smbpasswd(a, c) {
    const u = a.find(x => x[0] !== '-') ?? quem(c);
    if (!c.root) return erro('smbpasswd: This must be run as root', DICA_SUDO);
    if (!a.includes('-a') && !(c.s.senhasSmb ?? []).includes(u)) {
      return erro(
        `Failed to find entry for user ${u}.`,
        diz`Esse usuário ainda não existe no Samba. Crie com: sudo smbpasswd -a ${u}`,
      );
    }
    if (u !== c.s.usuario && u !== 'root') {
      return erro(
        `Failed to add entry for user ${u}.`,
        diz('O usuário precisa existir no Linux antes.'),
      );
    }
    c.s.senhasSmb = [...new Set([...(c.s.senhasSmb ?? []), u])];
    return {
      saida: `New SMB password:\nRetype new SMB password:\nAdded user ${u}.`,
      dica: diz(
        'O simulador digitou a senha por você. No Linux de verdade ela não aparece enquanto você escreve.',
      ),
    };
  },
  testparm(a, c) {
    const l = Object.entries(S.compartilhadas(c.s.arquivos['/etc/samba/smb.conf'] ?? ''));
    return `Load smb config files from /etc/samba/smb.conf\nLoaded services file OK.\nServer role: ROLE_STANDALONE\n${l.map(([n, x]) => `\n[${n}]\n\tpath = ${x.path ?? ''}\n\tread only = ${x.le ? 'Yes' : 'No'}`).join('\n')}`;
  },

  // ---- Tailscale: a rede particular entre os aparelhos da pessoa
  'instalar-tailscale'(a, c) {
    const { s, m } = c;
    if (!S.tem(s, 'tailscale')) S.instalarPacote(s, 'tailscale');
    s.servicos.tailscaled.auto = true;
    S.subir(s, m, 'tailscaled');
    return {
      saida: [
        { t: `Installing Tailscale for ${S.distro(s).curto}`, ms: 1400 },
        {
          t: 'Installation complete! Log in to start using Tailscale by running:\n\nsudo tailscale up',
        },
      ],
    };
  },
  tailscale(a, c) {
    const { s } = c;
    const sub = a[0];
    if (!s.servicos.tailscaled?.on) {
      return erro(
        "failed to connect to local tailscaled; it doesn't appear to be running (sudo systemctl start tailscaled ?)",
        diz('O serviço está parado. Ligue com: sudo systemctl enable --now tailscaled'),
      );
    }
    if ((sub === 'up' || sub === 'down') && !c.root) {
      return erro(
        `Access denied: prefs write access denied\n\nUse 'sudo tailscale ${sub}'.`,
        DICA_SUDO,
      );
    }
    if (sub === 'up') {
      if (s.tail) return '';
      s.tail = '100.101.102.103';
      return {
        saida: [
          {
            t: '\nTo authenticate, visit:\n\n\thttps://login.tailscale.com/a/1f2e3d4c5b6a\n',
            ms: 1800,
          },
          { t: 'Success.' },
        ],
        dica: diz(
          'No Linux de verdade, você abre esse link e entra com a sua conta. Aqui o simulador entrou por você, e o seu notebook já estava nela.',
        ),
      };
    }
    if (sub === 'down') {
      s.tail = null;
      return '';
    }
    if (sub === 'status' || sub === 'ip') {
      if (!s.tail) {
        return erro(
          sub === 'ip' ? 'no current Tailscale IPs; state: NeedsLogin' : 'Logged out.',
          diz('Falta entrar na conta: sudo tailscale up'),
        );
      }
      s.visto.tailscale = true;
      const linha = (ip, nome, so, estado) =>
        `${ip.padEnd(16)}${nome.padEnd(21)}${(s.usuario + '@').padEnd(13)}${so.padEnd(8)}${estado}`;
      return sub === 'ip'
        ? s.tail + (a.includes('-4') ? '' : '\nfd7a:115c:a1e0::6601:6667')
        : [
            linha(s.tail, s.host, 'linux', '-'),
            linha(
              '100.88.14.7',
              'notebook',
              'macOS',
              s.rua ? 'active; direct 198.51.100.23:41641' : '-',
            ),
          ].join('\n');
    }
    return erro(
      'The easiest, most secure way to use WireGuard.\n\nUSAGE\n  tailscale [flags] <subcommand> [command flags]\n\nSUBCOMMANDS\n  up          Connect to Tailscale, logging in if needed\n  down        Disconnect from Tailscale\n  ip          Show Tailscale IP addresses\n  status      Show state of tailscaled and its connections',
      diz('O simulador tem estes quatro.'),
    );
  },
  /** O occ é a administração do Nextcloud, e só existe dentro do contêiner dele. */
  php(a, c) {
    const arq = '/var/www/html/config/config.php';
    const t = c.ler(arq);
    if (a[0] !== 'occ' || t == null) {
      return erro(
        `Could not open input file: ${a[0] ?? ''}`,
        diz('Aqui o php só roda o occ, que é a administração do Nextcloud.'),
      );
    }
    if (c.usuario !== 'www-data') {
      return erro(
        'Console has to be executed with the user that owns the file config/config.php\nCurrent user id: 0\nOwner user id: 33',
        diz('Entre como o usuário do servidor web: docker exec -u www-data ...'),
      );
    }
    const valor = a.find(x => x.startsWith('--value='))?.slice(8);
    if (a[1] === 'config:system:set' && a[2] === 'trusted_domains' && /^\d+$/.test(a[3]) && valor) {
      const l = new Map([...t.matchAll(/(\d+) => '([^']*)'/g)].map(x => [+x[1], x[2]]));
      l.set(+a[3], valor.replace(/'/g, ''));
      const lista = [...l].map(([i, v]) => `${i} => '${v}'`).join(', ');
      c.s.arquivos[arq] =
        `<?php\n$CONFIG = array ('installed' => true, 'trusted_domains' => array (${lista}));\n`;
      return `System config value trusted_domains => ${a[3]} set to string ${valor}`;
    }
    return erro(
      diz('occ: fora do simulador'),
      diz(
        'Aqui ele autoriza um endereço: php occ config:system:set trusted_domains 1 --value=ENDEREÇO',
      ),
    );
  },
  'instalar-ollama'(a, c) {
    const placas = S.placasAtivas(c.s, c.m);
    const { s } = c;
    if (S.portas(s).some(p => p.porta === 11434 && p.caixa)) {
      return erro(
        'Error: listen tcp 127.0.0.1:11434: bind: address already in use',
        diz('Já existe um Ollama rodando em um contêiner. Use um ou outro.'),
      );
    }
    if (!S.tem(s, 'ollama')) s.pacotes.push('ollama');
    s.servicos.ollama = { on: true, auto: true };
    S.criarPasta(s, '/usr/share/ollama');
    S.anotar(s, 'ollama', 'Listening on 127.0.0.1:11434');
    S.anotar(
      s,
      'ollama',
      placas.length
        ? `inference compute library=${placas[0].amd ? 'ROCm' : 'CUDA'} name="${S.nomeGpu(placas[0])}" total="${placas[0].vram}.0 GiB"`
        : 'no compatible GPUs were discovered',
    );
    return {
      saida: [
        { t: '>>> Installing ollama to /usr/local', ms: 400 },
        { t: '>>> Downloading Linux amd64 bundle', ms: 1600 },
        { t: '>>> Creating ollama user...', ms: 250 },
        { t: '>>> Adding current user to ollama group...', ms: 200 },
        { t: '>>> Creating ollama systemd service...', ms: 300 },
        { t: '>>> Enabling and starting ollama service...', ms: 500 },
        {
          t: placas.length
            ? `>>> ${placas[0].amd ? 'AMD' : 'NVIDIA'} GPU ${placas[0].amd ? 'ready' : 'installed'}.`
            : 'WARNING: No NVIDIA/AMD GPU detected. Ollama will run in CPU-only mode.',
        },
        { t: '>>> The Ollama API is now available at 127.0.0.1:11434.' },
      ],
      dica: placas.length
        ? diz('O Ollama virou um serviço: ele sobe sozinho sempre que a máquina liga.')
        : diz(
            'Ele instalou, mas não encontrou uma placa de vídeo com driver ativo. Os modelos vão rodar no processador.',
          ),
    };
  },
  ollama(a, c) {
    const { s, m } = c;
    const detalhes = a.includes('--verbose');
    const [sub, nome, ...resto] = a.filter(x => x[0] !== '-');
    if (!['pull', 'run', 'list', 'ls', 'ps', 'rm', 'stop', 'show'].includes(sub)) {
      return tabela(
        'Usage:\n  ollama [command]\n\nAvailable Commands:\n  pull   Pull a model\n  run    Run a model\n  list   List models\n  ps     List running models\n  show   Show information for a model\n  stop   Stop a running model\n  rm     Remove a model',
      );
    }
    if (!s.servicos.ollama?.on && !S.caixaOllama(s)) {
      return erro(
        "Error: could not connect to ollama server, run 'ollama serve' to start it",
        s.distro === 'macos'
          ? diz('O Ollama está parado. Ligue com: brew services start ollama')
          : diz('O serviço está parado. Suba com sudo systemctl start ollama.'),
      );
    }
    if (sub === 'list' || sub === 'ls') {
      return tabela(
        [
          'NAME            ID              SIZE',
          ...s.modelos.map(t => `${t.padEnd(16)}${S.achar(t).hash}    ${S.achar(t).arquivo} GB`),
        ].join('\n'),
      );
    }
    if (sub === 'ps') {
      const x = modeloVivo(c);
      if (!x) {
        return {
          saida: tabela('NAME    ID    SIZE    PROCESSOR    UNTIL'),
          dica: diz('Nenhum modelo na memória agora. Converse com um deles e olhe de novo.'),
        };
      }
      const g = Math.round(S.medir(s, m, x).naGpu * 100);
      s.visto.ps = true;
      return {
        saida: tabela(
          `NAME            ID              SIZE      PROCESSOR          UNTIL\n${x.tag.padEnd(16)}${x.hash}    ${`${(x.arquivo + x.contexto).toFixed(1)} GB`.padEnd(10)}${(g === 100 ? '100% GPU' : g === 0 ? '100% CPU' : `${100 - g}%/${g}% CPU/GPU`).padEnd(19)}4 minutes from now`,
        ),
        dica:
          g === 100
            ? m.placa?.mac
              ? diz('Tudo na GPU do chip, usando a memória unificada.')
              : diz('Tudo na placa de vídeo, que é o melhor caso.')
            : m.placa?.mac
              ? diz(
                  'O contêiner não enxerga a GPU do Mac. Com o Ollama instalado direto no macOS, o mesmo modelo usa a GPU.',
                )
              : diz('Parte do modelo está fora da placa de vídeo, e isso deixa a resposta lenta.'),
      };
    }
    const x = nome && S.achar(nome);
    if (!x) {
      return erro(
        nome ? 'Error: pull model manifest: file does not exist' : 'Error: requires a model name',
        diz`Modelos deste simulador: ${Object.values(MODELOS)
          .map(y => y.tag)
          .join(', ')}.`,
      );
    }
    const tem = s.modelos.includes(x.tag);
    if (sub === 'stop') {
      if (s.carregado === x.tag) s.carregado = null;
      return '';
    }
    if (sub === 'show') {
      return tem
        ? tabela(
            `  Model\n    parameters     ${x.nome.match(/\d+B/)[0]}\n    quantization   Q4_K_M\n    size           ${x.arquivo} GB`,
          )
        : erro(`Error: model '${nome}' not found`);
    }
    if (sub === 'rm') {
      if (!tem) return erro(`Error: model '${nome}' not found`);
      s.modelos = s.modelos.filter(t => t !== x.tag);
      if (s.carregado === x.tag) s.carregado = null;
      c.arrumar();
      return `deleted '${x.tag}'`;
    }
    if (!tem) {
      if (S.usadoGB(s) + x.arquivo > S.totalGB(m) * 0.95) {
        return erro(
          'Error: max retries exceeded: write /usr/share/ollama/.ollama/models/blobs: no space left on device',
          diz`O modelo tem ${num(x.arquivo)} GB e o disco não tem esse espaço livre. Veja com df -h.`,
        );
      }
      s.modelos.push(x.tag);
      c.arrumar();
    }
    const dl = diz`Aqui o download é acelerado. Numa internet de 300 Mbps, esses ${num(x.arquivo)} GB levariam uns ${Math.ceil((x.arquivo * 8) / 0.3 / 60)} minutos.`;
    if (sub === 'pull') return tem ? 'success' : { saida: baixar(x), dica: dl };
    const antes = tem ? [] : baixar(x);
    const p = resto.join(' ') || semFim(c.stdin);
    if (!p) {
      s.chat = x.tag;
      return {
        saida: antes,
        dica: diz(
          'Agora você está conversando com o modelo. Digite uma pergunta, ou /bye para sair.',
        ),
      };
    }
    const r = conversar(c, x, p, detalhes);
    return { ...r, saida: [...antes, ...r.saida] };
  },
};

function iniciarBanco(c) {
  if (S.distro(c.s).liga) {
    return erro(
      'initdb: error: directory "/var/lib/postgresql/16/main" exists but is not empty',
      diz('No Ubuntu e no Debian o banco já nasce preparado.'),
    );
  }
  if (!c.root && c.quem !== 'postgres') return erro('initdb: Permission denied', DICA_SUDO);
  c.s.bancoPronto = true;
  return [
    { t: " * Initializing database in '/var/lib/pgsql/data'", ms: 900 },
    { t: ' * Initialized, logs are in /var/lib/pgsql/initdb_postgresql.log' },
  ];
}
