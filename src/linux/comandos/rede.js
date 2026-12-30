// Comandos de rede: ip, ping, curl, firewall e SSH.
import { CERTIFICADO } from '../../aws/base.js';
import { diz } from '../../idioma.js';
import { BAIXAR, INSTALADOR } from '../instalacao.js';
import { pid } from '../nucleo.js';
import { gerar } from '../ollama.js';
import * as S from '../sistema.js';
import { DICA_SUDO, cor, erro, opcoes, semFim, tabela } from './apoio.js';

const APELIDO = {
  ssh: 22,
  openssh: 22,
  http: 80,
  https: 443,
  'nginx http': 80,
  samba: 445,
  'nginx full': 80,
  'nginx https': 443,
  www: 80,
};

const portaDe = t =>
  APELIDO[t?.toLowerCase()] ?? (/^\d+(\/tcp|\/udp)?$/.test(t ?? '') ? parseInt(t, 10) : null);

export const REDE = {
  ip: (a, c) =>
    /^r/.test(a[0] ?? '')
      ? `default via ${c.s.vm ? '203.0.113.1' : '192.168.0.1'} dev ${c.s.vm ? 'ens3' : 'enp5s0'}`
      : tabela(
          `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: ${c.s.vm ? 'ens3' : 'enp5s0'}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet ${cor(c, '35', S.ipDe(c.s))}/24 scope global${c.s.servicos.docker?.on ? '\n3: docker0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet 172.17.0.1/16 scope global docker0' : ''}${S.ipTail(c.s) ? `\n4: tailscale0: <POINTOPOINT,MULTICAST,NOARP,UP,LOWER_UP> mtu 1280\n    inet ${S.ipTail(c.s)}/32 scope global tailscale0` : ''}`,
        ),
  ping(a, c) {
    const o = opcoes(a, 'ciW');
    const h = o.r[0];
    if (!h) {
      return erro(
        'ping: usage error: Destination address required',
        diz('Exemplo: ping -c 3 8.8.8.8'),
        2,
      );
    }
    const casa = ['localhost', '127.0.0.1', c.s.host, S.ipDe(c.s), S.ipTail(c.s)].includes(h);
    const local = /^192\.168\.0\.1$/.test(h);
    if (!casa && !local && !/^\d+(\.\d+){3}$|\.\w{2,}$/.test(h)) {
      return erro(`ping: ${h}: Name or service not known`, undefined, 2);
    }
    const ms = casa ? 0.04 : local ? 0.6 : 11;
    const n = Math.min(10, +(o.v.c ?? 4));
    return [
      { t: `PING ${h} 56(84) bytes of data.` },
      ...Array.from({ length: n }, (_, i) => ({
        t: `64 bytes from ${h}: icmp_seq=${i + 1} ttl=${casa ? 64 : 117} time=${(ms * (1 + Math.random() * 0.2)).toFixed(casa ? 3 : 1)} ms`,
        ms: 450,
      })),
      {
        t: `\n--- ${h} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss`,
      },
    ];
  },
  ss(a, c) {
    c.s.visto.ss = true;
    const p = S.portas(c.s);
    const nome = c.root && /p/.test(a.join(''));
    return {
      saida: tabela(
        [
          `State   Local Address:Port    ${nome ? 'Process' : ''}`,
          ...p.map(
            x =>
              `LISTEN  ${((x.geral ? '0.0.0.0:' : '127.0.0.1:') + x.porta).padEnd(22)}${nome ? `users:(("${x.proc}",pid=${pid(x.caixa?.nome ?? { sshd: 'ssh', postgres: 'postgresql' }[x.proc] ?? x.proc)}))` : ''}`,
          ),
        ].join('\n'),
      ),
      dica:
        /p/.test(a.join('')) && !c.root
          ? diz('Para ver qual programa usa cada porta, coloque sudo na frente.')
          : undefined,
    };
  },
  curl(a, c) {
    let dados;
    let arquivo;
    let url;
    let metodo;
    let ca;
    let cab = false;
    let mudo = false;
    let falha = false;
    for (let i = 0; i < a.length; i++) {
      if (/^(-d|--data|--data-raw|--json)$/.test(a[i])) {
        dados = a[++i] ?? '';
      } else if (a[i] === '-o') {
        arquivo = a[++i];
      } else if (['-H', '-u', '-m', '-w'].includes(a[i])) {
        i++;
      } else if (a[i] === '-X' || a[i] === '--request') {
        metodo = a[++i];
      } else if (a[i] === '--cacert') {
        ca = a[++i];
      } else if (/^-[A-Za-z]+$/.test(a[i])) {
        if (a[i].includes('I')) cab = true;
        if (a[i].includes('s')) mudo = true;
        if (a[i].includes('f')) falha = true;
        if (a[i].includes('O')) arquivo = (a.find(x => /\//.test(x)) ?? '').split('/').at(-1);
        if (a[i].endsWith('o')) arquivo = a[++i];
      } else if (a[i][0] !== '-') {
        url = a[i];
      }
    }
    if (!url) {
      return erro(
        "curl: try 'curl --help' for more information",
        diz('Diga o endereço: curl localhost'),
        2,
      );
    }
    const [, host = '', porta = /^https/.test(url) ? '443' : '80', rota = ''] =
      url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?\/?(.*)$/) ?? [];
    const calado = r => (mudo && !a.join(' ').includes('S') ? { cod: r.cod } : r);
    const entregar = t => {
      if (!arquivo) return semFim(t);
      if (arquivo === '/dev/null') return '';
      const e = S.gravar(c.s, S.caminho(c.s, arquivo), t, c.root);
      c.arrumar();
      return e
        ? erro(
            `curl: (23) Failure writing output to destination: ${arquivo}: ${e}`,
            e === 'Permission denied' ? DICA_SUDO : undefined,
            23,
          )
        : '';
    };
    if (/^(www\.)?ollama\.com$/.test(host) && rota === 'install.sh') return entregar(INSTALADOR);
    if (BAIXAR[host + '/' + rota]) return entregar(BAIXAR[host + '/' + rota]);
    if (['ifconfig.me', 'icanhazip.com', 'api.ipify.org'].includes(host)) {
      return c.s.vm ? S.ipDe(c.s) : '198.51.100.7';
    }
    if (!['localhost', '127.0.0.1', S.ipDe(c.s), S.ipTail(c.s), c.s.host].includes(host)) {
      return calado(
        erro(
          `curl: (6) Could not resolve host: ${host}`,
          diz(
            'O simulador não acessa a internet. Aqui o curl fala com esta máquina e baixa os instaladores do Ollama, do uv e do Tailscale.',
          ),
          6,
        ),
      );
    }
    const recusa = d =>
      calado(
        erro(
          `curl: (7) Failed to connect to ${host} port ${porta}: Couldn't connect to server`,
          d,
          7,
        ),
      );
    const dono = S.portas(c.s).find(p => p.porta === +porta);
    if (!dono) {
      return recusa(
        porta === '80'
          ? S.tem(c.s, 'nginx')
            ? diz('O nginx está parado. Veja por que com: systemctl status nginx')
            : diz('Nada responde na porta 80. Falta instalar um servidor web, como o nginx.')
          : porta === '11434'
            ? diz('O Ollama não está no ar.')
            : diz('Nenhum programa está escutando nessa porta. Veja as abertas com ss -tulpn.'),
      );
    }
    if (
      (dono.proc === 'ollama' ||
        (dono.caixa?.imagem === 'ollama/ollama' && dono.dentro === 11434)) &&
      rota
    ) {
      if (rota === 'api/tags') {
        return JSON.stringify({ models: c.s.modelos.map(name => ({ name })) });
      }
      if (rota !== 'api/generate') return '404 page not found';
      let p;
      try {
        p = JSON.parse(dados ?? '');
      } catch {
        return erro(
          '{"error":"invalid JSON"}',
          diz(
            'O texto depois de -d precisa ser JSON, entre aspas simples por fora e duplas por dentro.',
          ),
        );
      }
      const x = c.s.modelos.includes(p?.model) && S.achar(p.model);
      if (!x) {
        return erro(
          JSON.stringify({ error: `model '${p?.model}' not found` }),
          diz('Veja os modelos baixados com ollama list.'),
        );
      }
      const g = gerar(c, x, String(p.prompt ?? ''));
      if (g.erro) return g;
      c.s.visto.api = true;
      const partes = g.texto.match(/[^]{1,4}/g);
      if (p.stream === false) {
        return {
          saida: [
            { t: '', nl: false, ms: Math.min(6000, g.espera + (partes.length / g.r.tps) * 1000) },
            {
              t: JSON.stringify({
                model: x.tag,
                response: g.texto,
                done: true,
                eval_count: partes.length,
              }),
            },
          ],
          dica: diz(
            'Esta é a mesma porta que um site ou aplicativo seu usaria para falar com o modelo.',
          ),
        };
      }
      return {
        saida: [
          { t: '', nl: false, ms: g.espera },
          ...partes.map(response => ({
            t: JSON.stringify({ model: x.tag, response, done: false }),
            ms: 1000 / g.r.tps,
          })),
        ],
        dica: diz('Com "stream": false a resposta vem inteira, em um só JSON.'),
      };
    }
    if (dono.proc === 'aws-emulator' && !dono.funcao) {
      if (!/^https:/.test(url)) {
        return calado(
          erro(
            'curl: (52) Empty reply from server',
            diz('O emulador só fala HTTPS: use https:// no começo.'),
            52,
          ),
        );
      }
      if (
        !a.includes('-k') &&
        !(ca && CERTIFICADO.test(c.ler(S.caminho(c.s, ca.replace(/^~/, S.casa(c.s))))))
      ) {
        return calado(
          erro(
            'curl: (60) SSL certificate problem: unable to get local issuer certificate',
            diz(
              'O certificado é do próprio emulador. Mostre-o ao curl: --cacert ~/.aws/emulator/9297/ca.pem',
            ),
            60,
          ),
        );
      }
      return rota === '__admin/health'
        ? 'ok'
        : {
            saida: '<Error><Code>MissingAuthenticationToken</Code></Error>',
            dica: diz(
              'Os serviços só atendem pedidos assinados. É isso que o comando aws faz por você.',
            ),
          };
    }
    const r = S.responder(c.s, +porta, rota, {
      metodo: metodo ?? (dados === undefined ? 'GET' : 'POST'),
      corpo: dados,
    });
    if (r.funcao && r.status >= 500) {
      return {
        saida: r.html,
        dica: diz`A função ${r.funcao} deu erro. O motivo está no diário: aws logs tail /aws/lambda/${r.funcao}`,
      };
    }
    if (r.corta) {
      return calado(
        erro(
          'curl: (56) Recv failure: Connection reset by peer',
          diz`A porta ${porta} leva à porta ${dono.dentro} do contêiner ${dono.caixa.nome}, e lá dentro ninguém atende nela. Compare com docker ps e docker logs ${dono.caixa.nome}.`,
          56,
        ),
      );
    }
    if (!r.status) {
      return calado(
        erro(
          'curl: (52) Empty reply from server',
          diz`Quem atende nessa porta é o ${dono.proc}, que não fala HTTP.`,
          52,
        ),
      );
    }
    if (r.status === 200 && !/Welcome to nginx/.test(r.html) && !rota) c.s.visto.pagina = true;
    if (falha && r.status >= 400) {
      return calado(
        erro(`curl: (22) The requested URL returned error: ${r.status}`, undefined, 22),
      );
    }
    return cab
      ? `HTTP/1.1 ${r.status} ${{ 200: 'OK', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error', 502: 'Bad Gateway' }[r.status]}\nServer: nginx\nContent-Type: text/html\nContent-Length: ${r.html.length}`
      : r.status === 500
        ? {
            saida: entregar(r.html),
            dica: diz`O programa respondeu que quebrou. Veja o motivo com docker logs ${dono.caixa?.nome ?? ''}`,
          }
        : r.status === 403 && dono.caixa
          ? {
              saida: entregar(r.html),
              dica: diz`O nginx do contêiner não achou uma página que ele possa ler. Olhe por dentro: docker exec ${dono.caixa.nome} ls -l /usr/share/nginx/html`,
            }
          : r.status === 403
            ? {
                saida: entregar(r.html),
                dica: diz(
                  'O servidor web achou o arquivo, mas não tem permissão para ler. Confira com ls -l e veja o motivo em /var/log/nginx/error.log.',
                ),
              }
            : r.status === 502
              ? {
                  saida: entregar(r.html),
                  dica: diz(
                    'O nginx está no ar, mas o programa para quem ele repassa o pedido não respondeu.',
                  ),
                }
              : entregar(r.html);
  },
  wget(a, c) {
    const u = a.find(x => x[0] !== '-');
    if (!u) return erro('wget: missing URL');
    const n = u.replace(/^https?:\/\//, '').split('/')[1] || 'index.html';
    const r = REDE.curl(['-s', '-S', '-o', n, u], c);
    return r.erro ? r : `'${n}' saved`;
  },
  ufw(a, c) {
    if (!c.root) return erro('ERROR: You need to be root to run this script', DICA_SUDO);
    const f = c.s.fw;
    const t = a.join(' ').toLowerCase();
    if (a[0] === 'status') {
      return tabela(
        f.ativo
          ? `Status: active\n\nTo                         Action      From\n--                         ------      ----\n${f.portas.map(p => `${(p + '/tcp').padEnd(27)}ALLOW       Anywhere`).join('\n')}`
          : 'Status: inactive',
      );
    }
    if (t.endsWith('enable') && a.at(-1) === 'enable') {
      if (c.s.vm && !f.portas.includes(22)) {
        return erro(
          'Command may disrupt existing ssh connections. Proceed with operation (y|n)? n\nAborted',
          diz(
            'Você está dentro do servidor por SSH. Ligar o firewall sem liberar a porta 22 trancaria você do lado de fora. Antes: sudo ufw allow OpenSSH',
          ),
        );
      }
      f.ativo = true;
      return 'Firewall is active and enabled on system startup';
    }
    if (a[0] === 'disable') {
      f.ativo = false;
      return 'Firewall stopped and disabled on system startup';
    }
    if (a[0] === 'reload') return 'Firewall reloaded';
    if (a[0] === 'default') {
      return `Default ${a[2] ?? 'incoming'} policy changed to '${a[1] ?? 'deny'}'`;
    }
    const apaga = a[0] === 'delete';
    const r = apaga ? a.slice(1) : a;
    const p = portaDe(r.slice(1).join(' ')) ?? portaDe(r[1]);
    if (!['allow', 'deny'].includes(r[0])) {
      return erro(
        'ERROR: Invalid syntax',
        diz('Exemplos: ufw allow 80/tcp, ufw enable, ufw status'),
      );
    }
    if (!p) {
      return erro(
        `ERROR: Could not find a profile matching '${r.slice(1).join(' ')}'`,
        diz('Use o número da porta, como 80/tcp, ou um nome, como OpenSSH.'),
      );
    }
    f.portas = f.portas.filter(x => x !== p);
    if (!apaga && r[0] === 'allow') f.portas.push(p);
    return apaga ? 'Rule deleted' : f.ativo ? 'Rule added' : 'Rules updated';
  },
  'firewall-cmd'(a, c) {
    const f = c.s.fw;
    const o = opcoes(a).l;
    if (!c.root) {
      return erro(
        'Authorization failed.\n    Make sure polkit agent is running or run the application as superuser.',
        DICA_SUDO,
        253,
      );
    }
    if (o.state) return 'running';
    if (o.reload) {
      f.portas = [...f.perm];
      return 'success';
    }
    if (o['list-all'] || o['list-ports'] || o['list-services']) {
      const l = o.permanent ? f.perm : f.portas;
      return tabela(
        `public (active)\n  services: ${l
          .map(p => ({ 22: 'ssh', 80: 'http', 443: 'https' })[p])
          .filter(Boolean)
          .join(' ')}\n  ports: ${l
          .filter(p => ![22, 80, 443].includes(p))
          .map(p => p + '/tcp')
          .join(' ')}`,
      );
    }
    const p = portaDe(o['add-service'] ?? o['add-port'] ?? o['remove-service'] ?? o['remove-port']);
    if (!p) {
      return erro(
        `Error: INVALID_SERVICE: ${o['add-service'] ?? ''}`,
        diz('Exemplo: sudo firewall-cmd --permanent --add-service=http'),
        101,
      );
    }
    const tira = o['remove-service'] || o['remove-port'];
    const k = o.permanent ? 'perm' : 'portas';
    f[k] = f[k].filter(x => x !== p);
    if (!tira) f[k].push(p);
    return {
      saida: 'success',
      dica: o.permanent
        ? diz(
            'Com --permanent, a regra fica guardada mas só vale depois de: sudo firewall-cmd --reload',
          )
        : diz('Sem --permanent, essa regra some quando o servidor reiniciar.'),
    };
  },
  ssh: (a, c) =>
    a.length
      ? erro(
          `ssh: connect to host ${a.at(-1).split('@').at(-1)} port 22: No route to host`,
          diz(
            'O simulador tem uma máquina só. O ssh funciona do seu notebook para o servidor da nuvem.',
          ),
          255,
        )
      : tabela('usage: ssh [-i identity_file] [-p port] destination'),
  'ssh-keygen'(a, c) {
    const d = (c.root ? '/root' : S.casa(c.s)) + '/.ssh';
    S.criarPasta(c.s, d);
    c.s.perm[d] = '700';
    c.s.arquivos[d + '/id_ed25519'] = diz(
      '-----BEGIN OPENSSH PRIVATE KEY-----\n(chave de exemplo do simulador)\n-----END OPENSSH PRIVATE KEY-----\n',
    );
    c.s.perm[d + '/id_ed25519'] = '600';
    c.s.arquivos[d + '/id_ed25519.pub'] = `ssh-ed25519 AAAAexemplo ${c.s.usuario}@${c.s.host}\n`;
    return {
      saida: `Generating public/private ed25519 key pair.\nYour identification has been saved in ${d}/id_ed25519\nYour public key has been saved in ${d}/id_ed25519.pub`,
      dica: diz(
        'A chave .pub pode ser entregue a qualquer servidor. A outra nunca sai da sua máquina.',
      ),
    };
  },
  'fail2ban-client'(a, c) {
    if (!c.root) {
      return erro(
        'ERROR  Permission denied to socket: /var/run/fail2ban/fail2ban.sock, (you must be root)',
        DICA_SUDO,
        255,
      );
    }
    c.s.visto.banidos = !!c.s.servicos['fail2ban']?.on;
    return c.s.servicos['fail2ban']?.on
      ? tabela(
          a[1] === 'sshd'
            ? 'Status for the jail: sshd\n|- Filter\n|  `- Total failed:     37\n`- Actions\n   |- Currently banned: 3\n   `- Banned IP list:   198.51.100.23 198.51.100.81 203.0.113.99'
            : 'Status\n|- Number of jail:      1\n`- Jail list:   sshd',
        )
      : erro(
          'ERROR  Failed to access socket path: /var/run/fail2ban/fail2ban.sock. Is fail2ban running?',
          diz('Ligue com: sudo systemctl enable --now fail2ban'),
          255,
        );
  },

  truncate(a, c) {
    if (!a.length) {
      return erro(
        "truncate: you must specify either '--size' or '--reference'",
        diz('Exemplo: sudo truncate -s 0 arquivo.log esvazia sem apagar.'),
      );
    }
    const n = a.at(-1);
    const p = S.caminho(c.s, n ?? '');
    const e =
      a[0] !== '-s' || a[1] !== '0'
        ? 'use -s 0'
        : S.existe(c.s, p)
          ? S.gravar(c.s, p, '', c.root)
          : 'No such file or directory';
    c.arrumar();
    return e
      ? erro(
          `truncate: cannot open '${n}' for writing: ${e}`,
          e === 'Permission denied'
            ? DICA_SUDO
            : diz('Exemplo: sudo truncate -s 0 arquivo.log esvazia sem apagar.'),
        )
      : '';
  },
};
