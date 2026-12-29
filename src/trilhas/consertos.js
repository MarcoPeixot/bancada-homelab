// Consertos: o servidor já chega quebrado. `receita` é a solução usada nos testes.
import { INGLES, diz } from '../idioma.js';
import { executar } from '../linux/linux.js';
import * as S from '../linux/sistema.js';
import { distro } from '../linux/sistema/distros.js';
import { iniciar } from '../linux/sistema/partida.js';
import { CONSERTOS_AWS } from './aws.js';
import { CONSERTOS_CLUSTER } from './cluster.js';
import { PAGINA } from './passos.js';

// ---- conserto: o servidor já chega quebrado. `receita` é a solução usada nos testes.
const comSite = (s, html = PAGINA) => {
  s.apt = true;
  const d = distro(s);
  S.instalarPacote(s, 'nginx');
  s.servicos.nginx = { on: false, auto: true };
  s.arquivos[d.web + '/index.html'] = html;
};

const comDocker = (s, ...caixas) => {
  S.instalarPacote(s, 'docker');
  s.servicos.docker = { on: false, auto: true };
  for (const c of caixas) {
    s.docker.caixas.push({
      id: S.codigo(c.nome),
      volumes: [],
      env: {},
      restart: 'always',
      logs: [],
      on: false,
      ...c,
    });
    if (!s.docker.imagens.includes(c.imagem)) s.docker.imagens.push(c.imagem);
  }
};

const SERVIDOR = 'b550m r5600g box d4-16 sata f450';

// A página nos dois idiomas: quem troca no meio do conserto continua com a que já tinha.
const LOJAS = [
  ['pt-BR', 'Loja da Vila', 'Pães, bolos e café. Aberta das 7h às 19h.'],
  ['en', 'Village Store', 'Bread, cakes and coffee. Open from 7 am to 7 pm.'],
].map(
  ([lang, nome, texto]) =>
    `<!DOCTYPE html>\n<html lang="${lang}">\n<head><meta charset="utf-8"><title>${nome}</title></head>\n<body>\n<h1>${nome}</h1>\n<p>${texto}</p>\n</body>\n</html>\n`,
);
const LOJA = LOJAS[INGLES ? 1 : 0];

const siteOk = s => S.acessar(s, S.ipDe(s));
const VIRUS = '/tmp/.x/kworkerds';
const minerando = s => s.processos.some(p => p.cmd === VIRUS);
const lojaNoAr = s => LOJAS.includes(siteOk(s).html);
const LOJAS_NOVAS = LOJAS.map(x =>
  x.replace('das 7h às 19h', 'das 6h às 20h').replace('from 7 am to 7 pm', 'from 6 am to 8 pm'),
);
const FOTOS = ['praia.jpg', 'serra.jpg', 'aniversario.jpg'];

const COMPOSE_NUVEM =
  'services:\n  nuvem:\n    image: nextcloud\n    ports:\n      - "8080:80"\n    environment:\n      POSTGRES_HOST: localhost\n      POSTGRES_USER: postgres\n      POSTGRES_PASSWORD: pao-de-queijo\n    volumes:\n      - arquivos:/var/www/html\n    restart: always\n\n  banco:\n    image: postgres:17\n    environment:\n      POSTGRES_PASSWORD: pao-de-queijo\n    volumes:\n      - dados:/var/lib/postgresql/data\n    restart: always\n\nvolumes:\n  arquivos:\n  dados:\n';

const RELATORIO = diz(
  '#!/usr/bin/env python3\n# Soma as vendas do dia e grava o resumo\nimport csv\n\ntotal = 0\nvendas = 0\nwith open("/home/ana/vendas.csv") as f:\n    for linha in csv.DictReader(f):\n        total += float(linha["valor"])\n        vendas += 1\n\nwith open("/home/ana/resumo.txt", "w") as f:\n    f.write(f"{vendas} vendas, total R$ {total:.2f}\\n")\nprint("resumo pronto")\n',
);

export const CONSERTOS = [
  {
    id: 'c-site',
    nome: diz('O site caiu'),
    nivel: diz('Fácil'),
    resumo: diz('Alguém mexeu na configuração ontem à noite e a loja amanheceu fora do ar.'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.arquivos['/etc/nginx/sites-enabled/default'] = s.arquivos[
        '/etc/nginx/sites-enabled/default'
      ].replace('listen 80;', 'listen 80');
    },
    ok: lojaNoAr,
    pistas: [
      diz('Comece perguntando ao sistema o que houve com o serviço: `systemctl status nginx`'),
      diz(
        'O nginx sabe conferir a própria configuração: `sudo nginx -t`. Ele diz o arquivo e a linha.',
      ),
      diz(
        'Toda instrução termina com ponto e vírgula. Abra com `sudo nano /etc/nginx/sites-enabled/default` e olhe a linha do listen.',
      ),
      diz('Corrigiu? O serviço ainda está parado: `sudo systemctl restart nginx`'),
    ],
    receita: [
      "sudo sed -i 's/listen 80$/listen 80;/' /etc/nginx/sites-enabled/default",
      'sudo systemctl restart nginx',
    ],
    licao: diz(
      'Rode sudo nginx -t antes de reiniciar. Se houver erro, o site antigo continua no ar enquanto você corrige.',
    ),
  },
  {
    id: 'c-403',
    nome: diz('Acesso negado'),
    nivel: diz('Fácil'),
    resumo: diz('O site responde, mas todo mundo vê "403 Forbidden".'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.perm['/var/www/html/index.html'] = '600';
    },
    ok: lojaNoAr,
    pistas: [
      diz('Veja o que o próprio servidor recebe: `curl localhost`'),
      diz('O nginx anota os erros: `sudo tail /var/log/nginx/error.log`'),
      diz(
        'Compare as permissões: `ls -l /var/www/html`. O nginx roda com outro usuário e precisa poder ler.',
      ),
      diz(
        '644 quer dizer que o dono escreve e todos leem: `sudo chmod 644 /var/www/html/index.html`',
      ),
    ],
    receita: ['sudo chmod 644 /var/www/html/index.html'],
    licao: diz(
      'Arquivos de site costumam ser 644 e pastas 755. Evite 777: ele deixa qualquer programa alterar a sua página.',
    ),
  },
  {
    id: 'c-firewall',
    nome: diz('Só funciona de dentro'),
    nivel: diz('Fácil'),
    resumo: diz('No servidor o site abre. De qualquer outro computador, a página nunca carrega.'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.fw = { ativo: true, portas: [22], perm: [] };
    },
    ok: lojaNoAr,
    pistas: [
      diz('Confirme que o site está vivo: `curl localhost`'),
      diz(
        'Se funciona por dentro e demora por fora, algo está barrando no caminho. Veja: `sudo ufw status`',
      ),
      diz('O site usa a porta 80, e ela não está na lista.'),
      diz('Libere: `sudo ufw allow 80/tcp`'),
    ],
    receita: ['sudo ufw allow 80/tcp'],
    licao: diz(
      'Conexão recusada quer dizer que ninguém escuta na porta. Tempo esgotado quase sempre é firewall.',
    ),
  },
  {
    id: 'c-porta',
    docker: true,
    nome: diz('Porta ocupada'),
    nivel: diz('Médio'),
    resumo: diz('Depois de reiniciar, a loja sumiu e no lugar dela aparece uma página de teste.'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.servicos = { docker: null, ...s.servicos };
      comDocker(s, { nome: 'teste', imagem: 'nginx', portas: [[80, 80]] });
    },
    ok: lojaNoAr,
    pistas: [
      diz('O nginx tentou subir e não conseguiu. Veja o motivo: `journalctl -u nginx`'),
      diz('Só um programa por vez pode usar uma porta. Descubra quem está na 80: `sudo ss -tulpn`'),
      diz('docker-proxy é um contêiner. Qual deles? `sudo docker ps`'),
      diz(
        'Tire o contêiner de teste com `sudo docker rm -f teste` e ligue o site: `sudo systemctl start nginx`',
      ),
    ],
    receita: ['sudo docker rm -f teste', 'sudo systemctl start nginx'],
    licao: diz(
      'O contêiner tinha --restart always, então voltaria a cada partida. Por isso apagar é melhor do que só parar.',
    ),
  },
  {
    id: 'c-disco',
    nome: diz('Disco cheio'),
    nivel: diz('Médio'),
    resumo: diz('O banco de dados parou e nenhum programa consegue gravar nada.'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      S.instalarPacote(s, 'postgresql');
      s.servicos.postgresql = { on: false, auto: true };
      S.criarPasta(s, '/var/log/loja');
      s.arquivos['/var/log/loja/debug.log'] = diz('[debug] carrinho atualizado\n').repeat(20);
      s.arquivos['/var/log/loja/vendas.log'] = diz('venda 1021 R$ 34,00\nvenda 1022 R$ 12,50\n');
      s.pesos['/var/log/loja/debug.log'] = 871;
    },
    ok: s => !s.cheio && s.servicos.postgresql?.on && S.existe(s, '/var/log/loja/vendas.log'),
    pistas: [
      diz('Veja quanto sobra em cada disco: `df -h`'),
      diz('Siga o tamanho pasta por pasta: `sudo du -sh /var/*`, depois entre na maior.'),
      diz('O culpado está em /var/log. Liste com tamanhos: `ls -lhS /var/log/loja`'),
      diz(
        'Esvazie só o arquivo de debug: `sudo truncate -s 0 /var/log/loja/debug.log`. Depois ligue o banco: `sudo systemctl start postgresql`',
      ),
    ],
    receita: ['sudo truncate -s 0 /var/log/loja/debug.log', 'sudo systemctl start postgresql'],
    licao: diz(
      'Logs crescem para sempre se ninguém cuidar. O logrotate corta e compacta os antigos sozinho.',
    ),
  },
  {
    id: 'c-502',
    docker: true,
    nome: '502 Bad Gateway',
    nivel: diz('Médio'),
    resumo: diz('O nginx está no ar, mas o painel atrás dele não abre.'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.arquivos['/etc/nginx/sites-enabled/default'] =
        'server {\n    listen 80;\n    server_name _;\n\n    location / {\n        proxy_pass http://localhost:3000;\n        proxy_set_header Host $host;\n    }\n}\n';
      comDocker(s, {
        nome: 'painel',
        imagem: 'grafana/grafana',
        portas: [[3000, 3000]],
        restart: 'no',
        logs: [
          'grafana: starting',
          'grafana: HTTP Server Listen address=[::]:3000',
          'grafana: received signal: terminated',
        ],
      });
    },
    ok: s => siteOk(s).app === 'grafana',
    pistas: [
      diz(
        '502 quer dizer que o nginx repassou o pedido e ninguém respondeu. Para onde ele repassa? `grep proxy_pass /etc/nginx/sites-enabled/default`',
      ),
      diz('Tem alguém na porta 3000? `sudo ss -tulpn`'),
      diz('O painel roda em um contêiner. Mostre também os parados: `sudo docker ps -a`'),
      diz('Ligue de novo: `sudo docker start painel`'),
    ],
    receita: ['sudo docker start painel'],
    licao: diz('Ele caiu porque a máquina reiniciou e o contêiner não tinha --restart always.'),
  },
  {
    id: 'c-lenta',
    nome: diz('A IA ficou lenta'),
    nivel: diz('Médio'),
    resumo: diz('Depois de uma atualização, o modelo passou de 44 para 6 tokens por segundo.'),
    pecas: 'b550m r5600g box d4-16 sata g3060 f450',
    preparar(s) {
      s.apt = true;
      s.pacotes.push('ollama');
      s.servicos.ollama = { on: false, auto: true };
      S.criarPasta(s, '/usr/share/ollama');
      s.modelos = ['llama3.1:8b'];
      s.kernelLog = ['nvidia: version magic mismatch, module not loaded'];
      S.anotar(s, 'ollama', 'no compatible GPUs were discovered');
    },
    ok: s => s.driverAtivo && s.servicos.ollama?.on && s.visto.ps,
    pistas: [
      diz('Rode o modelo e veja onde ele está: `ollama run llama3.1:8b oi` e depois `ollama ps`'),
      diz('100% CPU: ele não está usando a placa. O sistema enxerga ela? `nvidia-smi`'),
      diz('O driver sumiu na atualização. Instale de novo: `sudo ubuntu-drivers install`'),
      diz(
        'Reinicie com `sudo reboot`, converse com o modelo e confirme em `ollama ps` que está 100% GPU.',
      ),
    ],
    receita: [
      'sudo ubuntu-drivers install',
      'sudo reboot',
      diz('ollama run llama3.1:8b oi'),
      'ollama ps',
    ],
    licao: diz(
      'O driver precisa combinar com a versão do kernel. Depois de atualizar o sistema, confira o nvidia-smi.',
    ),
  },
  {
    id: 'c-backup',
    nome: diz('O backup que nunca rodou'),
    nivel: diz('Médio'),
    resumo: diz('O backup está agendado há meses, mas a pasta está vazia.'),
    pecas: SERVIDOR,
    preparar(s) {
      S.criarPasta(s, '/srv/loja');
      s.arquivos['/srv/loja/pedidos.csv'] = 'pedido,valor\n1021,34.00\n1022,12.50\n';
      S.criarPasta(s, '/srv/backup');
      s.arquivos['/usr/local/bin/backup.sh'] =
        '#!/bin/bash\ntar -czf /srv/backup/loja-$(date +%F).tar.gz -C /srv loja\n';
      s.arquivos['/var/spool/cron/crontabs/root'] = '0 3 * * * /usr/local/bin/backup.sh\n';
      for (const x of [1, 2]) {
        S.anotar(
          s,
          'cron',
          x === 1
            ? '(root) CMD (/usr/local/bin/backup.sh)'
            : '(root) MAIL /bin/sh: 1: /usr/local/bin/backup.sh: Permission denied',
        );
      }
    },
    ok: s =>
      /[1357]/.test(S.modo(s, '/usr/local/bin/backup.sh')) &&
      S.filhos(s, '/srv/backup').some(n => n.endsWith('.tar.gz')),
    pistas: [
      diz('Veja o que está agendado: `sudo crontab -l`'),
      diz('O cron anota o que tentou fazer: `journalctl -u cron`'),
      diz(
        'Permission denied em um script quase sempre é falta da permissão de execução: `ls -l /usr/local/bin`',
      ),
      diz(
        'Corrija com `sudo chmod +x /usr/local/bin/backup.sh` e teste agora: `sudo /usr/local/bin/backup.sh`',
      ),
    ],
    receita: ['sudo chmod +x /usr/local/bin/backup.sh', 'sudo /usr/local/bin/backup.sh'],
    licao: diz('Teste o backup no dia em que criar, e tente abrir uma cópia de vez em quando.'),
  },
  {
    id: 'c-espelho',
    nome: diz('Um disco do espelho morreu'),
    nivel: diz('Difícil'),
    resumo: diz(
      'A nuvem da família continua no ar, mas só um dos discos está segurando tudo. Um disco novo já foi colocado no lugar.',
    ),
    pecas: 'b550m r5600g box d4-16 sata hdd hdd f450',
    preparar(s) {
      S.instalarPacote(s, 'mdadm');
      s.raid = { slots: ['disco2', 'disco3'], fora: ['disco3'] };
      s.formatados = ['/dev/md0'];
      S.criarPasta(s, '/srv/nuvem');
      s.volumes['/dev/md0'] = {
        '/fotos': null,
        '/fotos/praia.jpg': 'JPEG',
        '/fotos/aniversario.jpg': 'JPEG',
      };
      s.arquivos['/etc/fstab'] += '/dev/md0 /srv/nuvem ext4 defaults 0 0\n';
      s.kernelLog = [
        'ata3.00: failed command: READ FPDMA QUEUED',
        'blk_update_request: I/O error, dev sdc, sector 2048',
        'md/raid1:md0: Disk failure on sdc, disabling device.',
      ];
    },
    ok: (s, m) =>
      S.raidVivo(s, m).length === 2 &&
      S.raidVivo(s, m).every(Boolean) &&
      S.existe(s, '/srv/nuvem/fotos/praia.jpg'),
    pistas: [
      diz('Veja como está o espelho: `cat /proc/mdstat`. [U_] quer dizer que falta um.'),
      diz('Mais detalhes: `sudo mdadm --detail /dev/md0`'),
      diz('Ache o disco novo, que aparece sem nada dentro: `lsblk`'),
      diz(
        'Coloque ele no espelho: `sudo mdadm --manage /dev/md0 --add /dev/sdc`. Não formate nada: os dados bons estão no outro.',
      ),
    ],
    receita: ['sudo mdadm --manage /dev/md0 --add /dev/sdc'],
    licao: diz(
      'O espelho compra tempo para trocar o disco, e só. Enquanto ele copia, um segundo defeito leva tudo: tenha backup.',
    ),
  },
  {
    id: 'c-invasor',
    nome: diz('Processador no talo'),
    nivel: diz('Difícil'),
    resumo: diz('O servidor está quente e lento, e ninguém sabe que programa é aquele.'),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.volta = 0;
      S.criarPasta(s, '/tmp/.x');
      s.arquivos[VIRUS] = diz('\x7fELF minerador\n');
      s.perm[VIRUS] = '755';
      s.arquivos[`/var/spool/cron/crontabs/${s.usuario}`] =
        `*/5 * * * * ${VIRUS} >/dev/null 2>&1\n`;
      s.processos = [{ pid: 6666, u: s.usuario, cpu: 1140, mem: 14, cmd: VIRUS }];
      S.anotar(s, 'ssh', `Accepted password for ${s.usuario} from 198.51.100.77 port 50122`);
    },
    tique(s) {
      if (
        minerando(s) ||
        !S.existe(s, VIRUS) ||
        !(s.arquivos[`/var/spool/cron/crontabs/${s.usuario}`] ?? '').includes(VIRUS)
      ) {
        s.volta = 0;
      } else if (++s.volta > 3) {
        s.volta = 0;
        s.processos = [
          ...s.processos,
          { pid: 6700 + s.historico.length, u: s.usuario, cpu: 1140, mem: 14, cmd: VIRUS },
        ];
      }
    },
    ok: s =>
      !minerando(s) &&
      !S.existe(s, VIRUS) &&
      !(s.arquivos[`/var/spool/cron/crontabs/${s.usuario}`] ?? '').includes(VIRUS),
    pistas: [
      diz('Quem está usando o processador? `top`'),
      diz(
        'O programa mora em uma pasta escondida dentro de /tmp. Isso não é do sistema: `ls -la /tmp`',
      ),
      diz(
        'Encerre com `kill` e o número do PID. Se ele voltar depois de um tempo, alguma coisa liga ele de novo.',
      ),
      diz(
        'Veja os agendamentos: `crontab -l`. Apague a tarefa com `crontab -r`, a pasta com `rm -r /tmp/.x` e o processo com `kill`.',
      ),
    ],
    receita: ['crontab -r', 'rm -r /tmp/.x', 'pkill kworkerds'],
    licao: diz(
      'Alguém entrou com a senha do usuário: está em journalctl -u ssh. O próximo passo real é trocar senha por chave SSH e reinstalar o servidor.',
    ),
  },
  {
    id: 'c-git',
    nome: diz('O commit de sexta-feira'),
    nivel: diz('Fácil'),
    resumo: diz(
      'Alguém atualizou a página na sexta à tarde e a loja ficou em branco. A pasta do site está no git.',
    ),
    pecas: SERVIDOR,
    preparar(s) {
      comSite(s, LOJA);
      s.donos['/var/www/html'] = s.usuario;
    },
    antes: [
      'git config --global user.name Ana',
      'git config --global user.email ana@loja.exemplo',
      'git config --global init.defaultBranch main',
      'cd /var/www/html',
      'git init',
      'git add .',
      diz('git commit -m "Página da loja"'),
      'echo "User-agent: *" > robots.txt',
      'git add .',
      diz('git commit -m "Libera o site para os buscadores"'),
      'truncate -s 0 index.html',
      diz('git commit -am "ajustes finais"'),
      'cd',
    ],
    ok: lojaNoAr,
    pistas: [
      diz(
        'Entre na pasta do site e veja o que mudou por último: `cd /var/www/html` e depois `git log --oneline`',
      ),
      diz('O que o último commit fez? `git show`. As linhas com - são as que ele apagou.'),
      diz('O git revert cria um commit novo que desfaz outro, sem apagar a história.'),
      diz('Desfaça o último: `git revert HEAD`'),
    ],
    receita: ['cd /var/www/html', 'git revert HEAD'],
    licao: diz(
      'Commits pequenos e com mensagem clara deixam fácil achar e desfazer um erro. "ajustes finais" não ajudou ninguém.',
    ),
  },
  {
    id: 'c-python',
    nome: diz('O relatório quebrou'),
    nivel: diz('Médio'),
    resumo: diz('O programa em Python que soma as vendas do dia parou de funcionar hoje de manhã.'),
    pecas: SERVIDOR,
    preparar(s) {
      s.arquivos['/home/ana/relatorio.py'] = RELATORIO;
      s.perm['/home/ana/relatorio.py'] = '755';
      s.arquivos['/home/ana/vendas.csv'] =
        'pedido,valor\n1021,34.00\n1022,12.50\n1023,\n1024,50.00\n';
    },
    ok: s =>
      /^[34] (vendas|sales), total R\$ 96\.50$/m.test(s.arquivos['/home/ana/resumo.txt'] ?? ''),
    pistas: [
      diz('Rode e leia o erro até o fim: `python3 relatorio.py`'),
      diz(
        'A última linha diz o que houve, e a de cima mostra onde: o float() recebeu um texto vazio.',
      ),
      diz('De onde veio esse vazio? `cat vendas.csv`. O pedido 1023 está sem valor.'),
      diz(
        'Abra com `vim relatorio.py` e troque `float(linha["valor"])` por `float(linha["valor"] or 0)`. Salve com :wq e rode de novo.',
      ),
    ],
    receita: [
      `sed -i 's/linha\\["valor"\\]/linha["valor"] or 0/' relatorio.py`,
      'python3 relatorio.py',
    ],
    licao: diz(
      'Dados que vêm de fora sempre têm surpresas. Um bom programa trata o campo vazio em vez de confiar que ele nunca aparece.',
    ),
  },
  {
    id: 'd-porta',
    docker: true,
    nome: diz('O painel que não abre'),
    nivel: diz('Fácil'),
    resumo: diz('O contêiner do painel está rodando, mas a página não carrega na porta 3000.'),
    pecas: SERVIDOR,
    preparar(s) {
      comDocker(s, {
        nome: 'painel',
        imagem: 'grafana/grafana',
        portas: [[3000, 80]],
        logs: ['grafana: starting', 'grafana: HTTP Server Listen address=[::]:3000'],
      });
    },
    ok: s => S.acessar(s, S.ipDe(s) + ':3000').app === 'grafana',
    pistas: [
      diz('Ele está mesmo de pé? `sudo docker ps`'),
      diz(
        'Olhe a coluna PORTS. O número da esquerda é a porta do servidor, e o da direita é a de dentro do contêiner.',
      ),
      diz(
        'Em que porta o programa atende lá dentro? Ele conta ao ligar: `sudo docker logs painel`',
      ),
      diz(
        'Não dá para trocar a porta de um contêiner pronto. Apague com `sudo docker rm -f painel` e crie de novo: `sudo docker run -d --name painel -p 3000:3000 --restart always grafana/grafana`',
      ),
    ],
    receita: [
      'sudo docker rm -f painel',
      'sudo docker run -d --name painel -p 3000:3000 --restart always grafana/grafana',
    ],
    licao: diz(
      'No -p, a ordem é sempre servidor:contêiner. A página de cada imagem diz qual porta o programa usa por dentro.',
    ),
  },
  {
    id: 'd-senha',
    docker: true,
    nome: diz('O banco que cai ao ligar'),
    nivel: diz('Fácil'),
    resumo: diz('O banco de dados da loja sobe e cai em seguida, toda vez.'),
    pecas: SERVIDOR,
    preparar(s) {
      comDocker(s);
      S.instalarPacote(s, 'compose');
      S.criarPasta(s, '/home/ana/loja');
      s.arquivos['/home/ana/loja/compose.yaml'] =
        'services:\n  banco:\n    image: postgres:17\n    volumes:\n      - dados:/var/lib/postgresql/data\n    restart: always\n\nvolumes:\n  dados:\n';
    },
    antes: ['cd loja', 'sudo docker compose up -d', 'cd'],
    ok: s => s.docker.caixas.some(k => k.on && k.imagem === 'postgres' && k.volumes.length),
    pistas: [
      diz('Mostre também os contêineres parados: `sudo docker ps -a`'),
      diz(
        'Todo contêiner guarda o que o programa disse antes de cair: `sudo docker logs loja-banco-1`',
      ),
      diz(
        'Falta uma variável de ambiente. O arquivo está em ~/loja: `cd loja` e depois `cat compose.yaml`',
      ),
      diz(
        'Abra com `nano compose.yaml` e ponha, abaixo de image, `    environment:` e na linha seguinte `      POSTGRES_PASSWORD: uma-senha`. Depois: `sudo docker compose up -d`',
      ),
    ],
    receita: [
      'cd loja',
      "sed -i 's/^    image: postgres:17$/    image: postgres:17\\n    environment:\\n      POSTGRES_PASSWORD: segredo/' compose.yaml",
      'sudo docker compose up -d',
    ],
    licao: diz(
      'Quando um contêiner cai, o docker logs quase sempre conta o motivo. Imagens de banco pedem a senha inicial em uma variável de ambiente.',
    ),
  },
  {
    id: 'd-volume',
    docker: true,
    nome: diz('As fotos sumiram'),
    nivel: diz('Médio'),
    resumo: diz(
      'Alguém recriou o contêiner da nuvem da família para atualizar, e ela voltou vazia.',
    ),
    pecas: SERVIDOR,
    preparar(s) {
      comDocker(s, {
        nome: 'nuvem',
        imagem: 'nextcloud',
        portas: [[8080, 80]],
        logs: ['nextcloud: starting', 'nextcloud: Initializing nextcloud ...', 'nextcloud: ready'],
      });
      const v = S.origem('nuvem_dados');
      S.criarPasta(s, v + '/fotos');
      s.arquivos[v + '/config.php'] = "<?php\n$CONFIG = array ('installed' => true);\n";
      for (const f of FOTOS) {
        s.arquivos[`${v}/fotos/${f}`] = 'JPEG';
        s.pesos[`${v}/fotos/${f}`] = 0.0034;
      }
    },
    ok: s =>
      S.acessar(s, S.ipDe(s) + ':8080').app === 'nextcloud' &&
      s.docker.caixas.some(
        k =>
          k.on &&
          k.imagem === 'nextcloud' &&
          FOTOS.every(f => S.existe(S.porDentro(s, k), `/var/www/html/fotos/${f}`)),
      ),
    pistas: [
      diz('Onde este contêiner guarda os dados? Procure Mounts em `sudo docker inspect nuvem`'),
      diz(
        'Mounts está vazio: ele foi criado sem o -v. Será que o volume antigo ainda existe? `sudo docker volume ls`',
      ),
      diz(
        'Confira o que há nele: `sudo docker run --rm -v nuvem_dados:/dados debian ls /dados/fotos`',
      ),
      diz(
        'Recrie com o volume no lugar certo: `sudo docker rm -f nuvem` e `sudo docker run -d --name nuvem -p 8080:80 -v nuvem_dados:/var/www/html --restart always nextcloud`',
      ),
    ],
    receita: [
      'sudo docker rm -f nuvem',
      'sudo docker run -d --name nuvem -p 8080:80 -v nuvem_dados:/var/www/html --restart always nextcloud',
    ],
    licao: diz(
      'Contêiner é descartável, volume não. Com um compose.yaml, o -v fica escrito e ninguém esquece dele na próxima atualização.',
    ),
  },
  {
    id: 'd-imagem',
    docker: true,
    nome: diz('O site não atualiza'),
    nivel: diz('Médio'),
    resumo: diz(
      'O horário da loja mudou no arquivo, mas quem abre o site continua vendo o antigo.',
    ),
    pecas: SERVIDOR,
    preparar(s) {
      comDocker(s);
      S.criarPasta(s, '/home/ana/loja');
      s.arquivos['/home/ana/loja/index.html'] = LOJA;
      s.arquivos['/home/ana/loja/Dockerfile'] =
        'FROM nginx\nCOPY index.html /usr/share/nginx/html/\n';
    },
    antes: [
      'cd loja',
      'sudo docker build -t loja .',
      'sudo docker run -d --name loja -p 80:80 --restart always loja',
      diz("sed -i 's/das 7h às 19h/das 6h às 20h/' index.html"),
      'cd',
    ],
    ok: s => LOJAS_NOVAS.includes(siteOk(s).html),
    pistas: [
      diz('Compare o arquivo com o que o site entrega: `cat loja/index.html` e `curl localhost`'),
      diz(
        'Este contêiner não usa a pasta: a página foi copiada para dentro da imagem. Veja a receita: `cat loja/Dockerfile`',
      ),
      diz(
        'Construa a imagem de novo, com o arquivo atual: `sudo docker build -t loja loja`. Ela muda, mas o contêiner antigo continua com a versão antiga.',
      ),
      diz(
        'Troque o contêiner: `sudo docker rm -f loja` e `sudo docker run -d --name loja -p 80:80 --restart always loja`',
      ),
    ],
    receita: [
      'sudo docker build -t loja loja',
      'sudo docker rm -f loja',
      'sudo docker run -d --name loja -p 80:80 --restart always loja',
    ],
    licao: diz(
      'O arquivo vira imagem no build, e a imagem vira contêiner no run. Mudou o arquivo, refaça os dois passos.',
    ),
  },
  {
    id: 'd-gpu',
    docker: true,
    nome: diz('O contêiner sem placa'),
    nivel: diz('Médio'),
    resumo: diz(
      'A IA foi para um contêiner e ficou lenta. A placa de vídeo está boa e o driver funciona.',
    ),
    pecas: 'b550m r5600g box d4-16 sata g3060 f450',
    preparar(s) {
      s.apt = true;
      s.driver = true;
      s.pacotes.push('driver', 'nvidia-container-toolkit');
      comDocker(s, {
        nome: 'ollama',
        imagem: 'ollama/ollama',
        portas: [[11434, 11434]],
        volumes: [['ollama', '/root/.ollama']],
        logs: ['Listening on [::]:11434', 'no compatible GPUs were discovered'],
      });
      s.arquivos['/etc/docker/daemon.json'] =
        '{\n    "runtimes": {\n        "nvidia": {\n            "path": "nvidia-container-runtime"\n        }\n    }\n}\n';
      S.criarPasta(s, S.origem('ollama'));
      s.modelos = ['llama3.1:8b'];
    },
    ok: s => S.caixaOllama(s)?.gpu && s.carregado,
    pistas: [
      diz(
        'Converse e veja onde o modelo está: `sudo docker exec ollama ollama run llama3.1:8b oi` e depois `sudo docker exec ollama ollama ps`',
      ),
      diz(
        'A placa funciona no servidor? `nvidia-smi`. E o Ollama, o que ele achou ao ligar? `sudo docker logs ollama`',
      ),
      diz(
        'Um contêiner só recebe a placa se você pedir no docker run, com --gpus=all. Os modelos estão em um volume: `sudo docker volume ls`',
      ),
      diz(
        'Recrie com a placa: `sudo docker rm -f ollama` e `sudo docker run -d --name ollama --gpus=all -v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama`. Depois converse e confira o ollama ps.',
      ),
    ],
    receita: [
      'sudo docker rm -f ollama',
      'sudo docker run -d --name ollama --gpus=all -v ollama:/root/.ollama -p 11434:11434 --restart always ollama/ollama',
      'sudo docker exec ollama ollama run llama3.1:8b oi',
      'sudo docker exec ollama ollama ps',
    ],
    licao: diz(
      'O contêiner não vê as peças da máquina por padrão. Como os modelos estavam em um volume, recriar não baixou nada de novo.',
    ),
  },
  {
    id: 'd-rede',
    docker: true,
    nome: diz('Dois contêineres que não se acham'),
    nivel: diz('Difícil'),
    resumo: diz(
      'A nuvem e o banco estão no ar, cada um no seu contêiner, mas a página mostra erro interno.',
    ),
    pecas: SERVIDOR,
    preparar(s) {
      comDocker(s);
      S.instalarPacote(s, 'compose');
      S.criarPasta(s, '/home/ana/nuvem');
      s.arquivos['/home/ana/nuvem/compose.yaml'] = COMPOSE_NUVEM;
    },
    antes: ['cd nuvem', 'sudo docker compose up -d', 'cd'],
    ok: s => S.acessar(s, S.ipDe(s) + ':8080').app === 'nextcloud',
    pistas: [
      diz('Vá para a pasta e veja se os dois estão de pé: `cd nuvem` e `sudo docker compose ps`'),
      diz('O que a nuvem reclama? `sudo docker compose logs nuvem`'),
      diz(
        'Ela procura o banco em localhost. Dentro de um contêiner, localhost é o próprio contêiner. No compose, um acha o outro pelo nome do serviço.',
      ),
      diz(
        'Troque o endereço: `nano compose.yaml`, com POSTGRES_HOST: banco. Depois aplique: `sudo docker compose up -d`',
      ),
    ],
    receita: [
      'cd nuvem',
      "sed -i 's/POSTGRES_HOST: localhost/POSTGRES_HOST: banco/' compose.yaml",
      'sudo docker compose up -d',
    ],
    licao: diz(
      'O compose cria uma rede para o projeto, e nela cada serviço atende pelo próprio nome. Por isso o banco nem precisa abrir porta para fora.',
    ),
  },
  ...CONSERTOS_AWS,
  ...CONSERTOS_CLUSTER,
]
  .map(x => ({ trilha: 'conserto', docker: false, ...x }))
  .sort(
    (a, b) =>
      [diz('Fácil'), diz('Médio'), diz('Difícil')].indexOf(a.nivel) -
      [diz('Fácil'), diz('Médio'), diz('Difícil')].indexOf(b.nivel),
  );

/** Servidor já montado, com sistema instalado e o defeito dentro. */
export function servidorQuebrado(x, m) {
  let s = S.novoLinux(
    { usuario: 'ana', host: x.host ?? 'servidor', disco: m.disco.id, distro: x.so },
    m,
  );
  x.preparar(s);
  // null só reserva a ordem de partida
  s.servicos = Object.fromEntries(Object.entries(s.servicos).filter(([, v]) => v));
  if (x.antes) {
    s = {
      ...x.antes.reduce((t, l) => executar(t, l, m).s, iniciar(s, m)),
      historico: [],
      visto: {},
    };
  }
  return s;
}
