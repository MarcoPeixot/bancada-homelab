import test from 'node:test';
import assert from 'node:assert/strict';
import { emulador } from '../src/aws/base.js';
import { diz } from '../src/idioma.js';
import { yaml } from '../src/linux/docker/compose.js';
import {
  completar,
  executar,
  interromper,
  perguntar,
  prompt,
  promptCor,
  refazerPython,
  visitar,
} from '../src/linux/linux.js';
import { novoMac } from '../src/linux/mac.js';
import { DISTROS } from '../src/linux/sistema/distros.js';
import { atualizar, iniciar, novoLinux } from '../src/linux/sistema/partida.js';
import { gravar } from '../src/linux/sistema/pastas.js';
import { acessar, ipDe } from '../src/linux/sistema/rede.js';
import { novoVim, teclar, textoVim } from '../src/linux/vim.js';
import { acertarMac, maquinaMac } from '../src/regras/mac.js';
import { guardarSessao } from '../src/python/python.js';
import { MISSOES } from '../src/regras/missoes.js';
import { instalar } from '../src/regras/montagem.js';
import { maquinaVirtual } from '../src/regras/nuvem.js';
import { peca } from '../src/regras/pecas.js';
import { PAGINAS } from '../src/telas/caderno/paginas.js';
import { MISSOES_AWS, caminhos } from '../src/trilhas/aws.js';
import { CONSERTOS, servidorQuebrado } from '../src/trilhas/consertos.js';
import { passos } from '../src/trilhas/passos.js';
import { noIdioma } from './no-idioma.js';

const montar = ids => ids.split(' ').reduce((m, id) => instalar(m, peca(id)), {});
const IA8 = montar('b550m r5600g box d4-16 sata g3060 f450');
const IA70 = montar('x670e r7600 box d5-32 nvme g3090 g3090 f1200');
const SITE = montar('b550m r5600g box d4-16 sata f450');
const AMD = montar('b650 r7600 box d5-32 nvme rx9070xt f850');
const NAS = montar('b550m r5600g box d4-16 sata hdd hdd f450');
const EMPRESA = montar('b650 r7950x torre d5-64 nvme hdd hdd f450');
const missao = id => MISSOES.find(x => x.id === id);
const limpo = t => t.replace(/\x1b\[[\d;]*m/g, '');

const novo = (m, distro = 'ubuntu', extra) =>
  iniciar(novoLinux({ usuario: 'ana', host: 'casa', disco: 'x', distro, ...extra }, m), m);

/** Roda as linhas em sequência e devolve o estado final e o texto da última. */
function rodar(m, linhas, s = novo(m)) {
  let r;
  for (const l of linhas) {
    r = executar(s, l, m);
    s = r.acao?.tipo === 'reiniciar' ? iniciar(r.s, m) : r.s;
  }
  return { s, r, texto: limpo(r.saida.map(x => x.t ?? '').join('\n')) };
}

const sai = (l, m = IA8) => rodar(m, [].concat(l)).texto;

test('seguir o roteiro ao pé da letra completa cada objetivo, em todas as distribuições', () => {
  const nsite = maquinaVirtual({ tamanho: 'p', disco: 30 });
  const nia = maquinaVirtual({ tamanho: 'l4', disco: 60 });
  for (const docker of [false, true]) {
    for (const distro of Object.keys(DISTROS)) {
      for (const [id, m, extra] of [
        ['site', SITE],
        ['ia8', IA8],
        ['ia70', IA70],
        ['ia8', SITE],
        ['ia8', AMD],
        ['j1080', IA8],
        ['j1440', AMD],
        ['nas', NAS],
        ['empresa', EMPRESA],
        ['livre', SITE],
        ['nsite', nsite, { vm: true, grupo: [22, 80] }],
        ['nia', nia, { vm: true, grupo: [22] }],
        ...MISSOES.filter(x => x.cliente && x.id !== 'cluz').map(x => [x.id, montar(x.pronta)]),
      ]) {
        if (docker && missao(id).docker === undefined) continue;
        if (missao(id).cliente && docker !== !!missao(id).docker) continue;
        let s = novo(m, distro, extra);
        const onde = `${distro} ${id}${docker ? ' com Docker' : ''}`;
        const alvo = { ...missao(id), docker };
        for (let i = 0; i < 60; i++) {
          const p = passos(s, m, alvo).find(x => !x.ok);
          if (!p) break;
          if (p.url) {
            // da rua, as primeiras tentativas falham de propósito
            const v = visitar(alvo.fora ? { ...s, rua: !!p.rua } : s, p.url);
            assert.ok(p.rua || v.r.status === 200, `${onde}: ${p.url}: ${JSON.stringify(v.r)}`);
            s = v.s;
          } else {
            const r = executar(s, p.cmd, m);
            assert.ok(
              !r.saida.some(x => x.c === 'erro' && !/Removing leading/.test(x.t)),
              `${onde}: ${p.cmd}: ${JSON.stringify(r.saida)}`,
            );
            s = r.acao?.tipo === 'reiniciar' ? iniciar(r.s, m) : r.s;
            if (r.acao?.tipo === 'nano') {
              assert.ok(p.exemplo, onde);
              assert.equal(gravar(s, r.acao.caminho, p.exemplo, r.acao.root), null);
            }
          }
          if (!s.fora) {
            assert.ok(
              passos(s, m, alvo).find(x => x.titulo === p.titulo)?.ok,
              `${onde}: ${p.titulo} não concluiu`,
            );
          }
        }
        assert.ok(
          passos(s, m, alvo).every(x => x.ok),
          onde,
        );
        assert.equal(!!s.docker, docker, `${onde}: Docker só no modo Docker`);
      }
    }
  }
});

test('Tailscale: da rua só abre pelo endereço 100, e o Nextcloud ainda precisa confiar nele', () => {
  const abrir = (s, url) => visitar(s, url).r;
  let { s } = rodar(NAS, [
    'sudo apt update',
    'sudo apt install -y docker.io',
    'sudo docker run -d --name nuvem -p 8080:80 --restart always nextcloud',
    'sudo ufw enable',
  ]);
  const casa = `http://${ipDe(s)}:8080`;
  const longe = 'http://100.101.102.103:8080';
  assert.equal(abrir(s, casa).app, 'nextcloud');
  assert.ok(abrir({ ...s, rua: true }, casa).erro);
  assert.ok(abrir({ ...s, rua: true }, longe).erro);

  assert.match(rodar(NAS, ['tailscale up'], s).texto, /tailscale\.com\/install\.sh/);
  s = rodar(NAS, ['curl -fsSL https://tailscale.com/install.sh | sh'], s).s;
  assert.match(rodar(NAS, ['tailscale up'], s).texto, /Access denied/);
  assert.match(rodar(NAS, ['tailscale ip -4'], s).texto, /NeedsLogin/);
  assert.ok(abrir({ ...s, rua: true }, longe).erro);

  s = rodar(NAS, ['sudo tailscale up'], s).s;
  assert.equal(rodar(NAS, ['tailscale ip -4'], s).texto, '100.101.102.103');
  assert.equal(abrir({ ...s, rua: true }, longe).status, 400);
  assert.match(rodar(NAS, ['sudo docker exec nuvem php occ'], s).texto, /Console has to be/);

  const occ = 'php occ config:system:set trusted_domains 1 --value=100.101.102.103';
  for (const quem of ['-u www-data', '--user www-data']) {
    let t = rodar(NAS, [`sudo docker exec ${quem} nuvem ${occ}`], s).s;
    assert.equal(abrir({ ...t, rua: true }, longe).app, 'nextcloud', quem);
    assert.ok(abrir({ ...t, rua: true }, casa).erro, 'o endereço de casa continua só em casa');
    t = iniciar(t, NAS);
    assert.equal(abrir({ ...t, rua: true }, longe).app, 'nextcloud', 'volta depois de reiniciar');
    t = rodar(NAS, ['sudo tailscale down'], t).s;
    assert.ok(abrir({ ...t, rua: true }, longe).erro);
    assert.equal(abrir(t, casa).app, 'nextcloud');
  }
});

test('cada pedido de cliente mostra a novidade no meio do guia, em uma página que existe', () => {
  for (const x of MISSOES.filter(x => x.cliente)) {
    const m = montar(x.pronta);
    const vistos = passos(novo(m), m, x).map(p => p.caderno);
    assert.ok(vistos.includes(x.ensina.pagina), x.id);
    for (const p of vistos.filter(Boolean))
      assert.ok(
        PAGINAS.some(y => y.id === p),
        p,
      );
  }
});

test('cada conserto chega quebrado, sobrevive a reiniciar e a receita resolve', () => {
  for (const x of CONSERTOS) {
    const m = montar(x.pecas);
    let s = servidorQuebrado(x, m);
    // o emulador da AWS perde tudo ao reiniciar, e o jogo não religa essas máquinas
    if (!x.aws) s = iniciar(s, m);
    assert.ok(!x.ok(s, m), `${x.id} já veio resolvido`);
    assert.ok(!x.ok(iniciar(s, m), m), `${x.id} se resolve reiniciando`);
    s = rodar(m, x.receita, s).s;
    assert.ok(x.ok(s, m), `${x.id} não resolveu`);
  }
  const x = CONSERTOS.find(y => y.id === 'c-invasor');
  const m = montar(x.pecas);
  let s = iniciar(servidorQuebrado(x, m), m);
  s = rodar(m, ['kill 6666'], s).s;
  for (let i = 0; i < 5; i++) {
    s = structuredClone(s);
    x.tique(s);
  }
  assert.equal(s.processos.length, 1, 'o minerador volta se só matar o processo');
});

test('conserto começado em um idioma termina no outro, com a página da loja que já existia', () => {
  const pares = [
    ['lang=\\"pt-BR\\"', 'lang=\\"en\\"'],
    ['Loja da Vila', 'Village Store'],
    ['Pães, bolos e café. Aberta das', 'Bread, cakes and coffee. Open from'],
    ['7h às 19h', '7 am to 7 pm'],
    ['6h às 20h', '6 am to 8 pm'],
  ].map(par => noIdioma(par, par.toReversed()));
  let quantos = 0;
  for (const x of CONSERTOS) {
    const m = montar(x.pecas);
    const texto = JSON.stringify(servidorQuebrado(x, m));
    if (!pares.slice(0, 3).every(([daqui]) => texto.includes(daqui))) continue;
    quantos++;
    const trocado = pares.reduce((t, [de, para]) => t.replaceAll(de, para), texto);
    const outro = iniciar(JSON.parse(trocado), m);
    assert.ok(!x.ok(outro, m), `${x.id} já veio resolvido`);
    assert.ok(x.ok(rodar(m, x.receita, outro).s, m), `${x.id} não resolveu`);
  }
  assert.ok(quantos >= 8, `só ${quantos} consertos com a página`);
});

test('shell: aspas, variáveis, laços, condições, funções e scripts', () => {
  assert.equal(
    sai([
      'mkdir -p a/b',
      'cd a/b',
      'echo "oi $USER" > x.txt',
      "echo 'l2 $USER' >> x.txt",
      'cat x.txt',
    ]),
    'oi ana\nl2 $USER',
  );
  assert.equal(prompt(rodar(IA8, ['mkdir a', 'cd a']).s), 'ana@casa:~/a$');
  assert.equal(sai('for i in {1..3}; do echo -n "$i "; done; echo'), '1 \n2 \n3 \n');
  assert.equal(
    sai('x=5; if [ $x -gt 3 ] && [[ $x != 9 ]]; then echo sim; else echo não; fi'),
    'sim',
  );
  assert.equal(
    sai('n=0; while [ $n -lt 4 ]; do n=$((n+1)); [ $n -eq 3 ] && continue; echo $n; done'),
    '1\n2\n4',
  );
  assert.equal(sai(['soma() { echo $(($1 + $2)); }', 'soma 2 40']), '42');
  assert.equal(
    sai('f=/a/b/nota.tar.gz; echo ${f##*/} ${f%.gz} ${f%%.*} ${#f} ${nada:-vazio}'),
    'nota.tar.gz /a/b/nota.tar /a/b/nota 16 vazio',
  );
  assert.equal(
    sai([
      'echo \'for x in "$@"; do echo "[$x]"; done; exit 3\' > t.sh',
      'chmod +x t.sh',
      './t.sh "a b" c; echo $?',
    ]),
    '[a b]\n[c]\n3',
  );
  assert.equal(sai(['touch a1.log a2.log b.txt', 'ls *.log | wc -l']), '2');
  assert.equal(sai('cat nada 2>/dev/null || echo faltou'), 'faltou');
  assert.equal(sai('(cd /etc; pwd) ; echo a | { read v; echo $v; }'), '/etc\na');
  assert.equal(executar(novo(IA8), 'if true; then', IA8).mais, true);
  assert.equal(executar(novo(IA8), 'echo "abc', IA8).mais, true);
  assert.equal(sai('cat <<FIM\noi $USER\nFIM'), 'oi ana');
  assert.match(sai('while true; do echo -n; done'), noIdioma(/laço sem fim/, /endless loop/));
  assert.match(sai('f() { f; }; f'), noIdioma(/nesting level|laço/, /nesting level|endless loop/));
});

test('ferramentas de texto e de arquivos', () => {
  const T = "printf 'ana 30\\nbia 25\\nana 12\\n' > t";
  assert.equal(sai([T, "awk '{s+=$2} END {print s}' t"]), '67');
  assert.equal(sai([T, 'awk \'$2 > 20 {print $1 "-" NR}\' t']), 'ana-1\nbia-2');
  assert.equal(sai([T, "cut -d' ' -f1 t | sort | uniq -c | sort -rn | head -1"]).trim(), '2 ana');
  assert.equal(sai([T, "sed -i -e 's/ana/ANA/g' t", 'grep -c ANA t']), '2');
  assert.equal(sai([T, "sed '2d' t | sed -E 's/([a-z]+) ([0-9]+)/\\2 \\1/'"]), '30 ana\n12 ana');
  assert.equal(sai(['seq 1 5 | sed -n "2,3p" | tr "\\n" ","']), '2,3,');
  assert.equal(
    sai([
      'mkdir -p p/q',
      'echo x > p/q/a.txt',
      'tar -czf c.tgz p',
      'rm -r p',
      'tar -xzf c.tgz',
      'find . -name "*.txt" -exec cat {} \\;',
    ]),
    'x',
  );
  assert.equal(sai(['touch a b', 'ls | xargs -I{} echo "<{}>"']), '<a>\n<b>');
  assert.equal(sai(['touch s', 'chmod u=rwx,go= s', "stat s | grep -o '(0[0-7]*'"]), '(0700');
  assert.match(sai('echo x > /etc/y'), /Permission denied[^]*sudo tee \/etc\/y/);
  assert.match(sai('sudo echo x > /etc/y'), /Permission denied/);
  assert.equal(sai(['echo x | sudo tee /etc/y > /dev/null', 'cat /etc/y']), 'x');
  assert.equal(sai('lspci | grep NVIDIA | wc -l'), '1');
  assert.match(sai('sudo rm -rf /'), /dangerous/);
  assert.match(sai('cat /root/x'), /No such|denied/);
});

test('entrada estranha não quebra', () => {
  for (const l of [
    '|',
    '>',
    '&&',
    ';',
    ';;',
    '()',
    'a || b',
    '&',
    'constructor',
    '__proto__',
    'systemctl status __proto__',
    'sudo',
    'sudo sudo whoami',
    'curl',
    'curl -d',
    'curl localhost:99',
    'ollama',
    'cat | cat',
    '# nada',
    'ls /nada',
    'cp a',
    'mkdir /a/b/c',
    'sudo mkdir /a/b/c',
    'cd ../../../..',
    'sh',
    'apt',
    'ip',
    '   ',
    '${',
    '${a b}',
    '$((',
    '$((1/0))',
    '[ a',
    '[ 1 -xx 2 ]',
    'test',
    'fi',
    'done',
    'echo )',
    'grep [',
    "sed 's/a'",
    "awk '{'",
    'find -name',
    'find / -exec',
    'tar',
    'tar xf nada',
    'docker',
    'docker run',
    'man',
    'chmod 999 x',
    'chown',
    'sort nada',
    'xargs',
    'kill',
    'kill abc',
    'kill 1',
    'ssh a@b',
    'export',
    'crontab',
    'unset',
    'read',
    'source',
    'exit',
    'time',
    'watch',
    'sudo -u ninguem ls',
    'sudo -i',
    '[[ a =~ ( ]]',
    'mdadm',
    'mount /dev/x /y',
    'ufw',
    'date +%',
    'head -n',
    'tr a',
    'seq',
    'printf',
  ]) {
    assert.doesNotThrow(() => rodar(IA8, [l]), l);
  }
  const s = rodar(IA8, [
    'sudo apt update',
    'sudo apt install -y docker.io docker-compose-v2 nginx postgresql mdadm',
  ]).s;
  for (const l of [
    'sudo docker run',
    'sudo docker run -p',
    'sudo docker run -p x nginx',
    'sudo docker run nada',
    'sudo docker run -d -p 80:80 nginx',
    'sudo docker rm',
    'sudo docker rm x',
    'sudo docker compose up',
    'sudo docker exec',
    'sudo docker logs',
    'sudo mdadm --create',
    'sudo mdadm --detail /dev/md0',
    'sudo mkfs.ext4',
    'sudo mkfs.ext4 /dev/sda',
    'sudo mount',
    'psql',
    'sudo -u postgres psql',
    'sudo nginx -t',
    'sudo nginx -s reload',
    'journalctl',
    'dmesg',
  ]) {
    assert.doesNotThrow(() => rodar(IA8, [l], s), l);
  }
  for (const l of ['truncate', 'umount', 'sudo umount', 'sudo mount -f', 'sed 8080', 'sed /']) {
    assert.doesNotMatch(sai(l), /undefined/, l);
  }
});

test('sem driver o modelo roda no processador; com driver, na GPU; AMD não precisa', () => {
  const OLL = 'curl -fsSL https://ollama.com/install.sh | sh';
  const PRONTA = ['sudo apt update', 'sudo ubuntu-drivers install', 'sudo reboot', OLL];
  assert.match(sai([OLL, 'ollama run llama3.1:8b oi', 'ollama ps']), /100% CPU/);
  assert.match(sai([OLL, 'ollama run llama3.1:8b oi', 'ollama ps'], AMD), /100% GPU/);
  assert.match(sai([...PRONTA, 'ollama run llama3.1:8b oi', 'ollama ps']), /100% GPU/);
  assert.match(sai([...PRONTA, 'ollama run qwen3:32b oi', 'ollama ps']), /47%\/53% CPU\/GPU/);
  assert.match(sai([...PRONTA, 'ollama run llama3.3:70b oi']), /requires more system memory/);
  assert.match(
    sai([...PRONTA, 'ollama run llama3.3:70b --verbose oi'], IA70),
    /eval rate: +13\.\d+ tokens/,
  );
  assert.match(
    sai([OLL, 'ollama pull qwen3:32b'], maquinaVirtual({ tamanho: 'l4', disco: 20 })),
    /no space left/,
  );
  const s = rodar(IA8, [...PRONTA, 'ollama pull llama3.1:8b']).s;
  assert.ok(Math.abs(perguntar(s, IA8, 'oi').tps - 44.1) < 0.1);
});

test('serviços, portas, contêineres e firewall', () => {
  const s = rodar(SITE, [
    'sudo apt update',
    'sudo apt install -y nginx docker.io',
    'sudo usermod -aG docker $USER',
    'newgrp docker',
  ]).s;
  const faz = (...l) => rodar(SITE, l, s);
  assert.match(faz('sudo systemctl stop nginx', 'curl localhost').texto, /Couldn't connect/);
  assert.match(faz('docker run -d -p 80:80 nginx').texto, /port is already allocated/);
  assert.match(faz('docker run -d --name b postgres', 'docker logs b').texto, /POSTGRES_PASSWORD/);
  assert.equal(
    faz('docker run -d --name w -p 8080:80 nginx', 'sudo reboot', 'docker ps -q').texto,
    '',
    'sem --restart não volta',
  );
  assert.notEqual(
    faz('docker run -d --name w -p 8080:80 --restart always nginx', 'sudo reboot', 'docker ps -q')
      .texto,
    '',
  );
  assert.equal(
    faz(
      'docker run -d --name w -p 8080:80 --restart unless-stopped nginx',
      'docker stop w',
      'sudo reboot',
      'docker ps -q',
    ).texto,
    '',
  );
  assert.equal(acessar(faz('sudo ufw allow 22', 'sudo ufw enable').s, ipDe(s)).status, undefined);
  assert.equal(acessar(faz('sudo ufw allow 80', 'sudo ufw enable').s, ipDe(s)).status, 200);
  const conf = '/etc/nginx/sites-enabled/default';
  assert.match(
    faz(`sudo sed -i 's/listen 80;/listen 80/' ${conf}`, 'sudo nginx -t').texto,
    new RegExp(`${conf}:2`),
  );
  assert.match(
    faz(`sudo sed -i 's/listen 80;/listen 8081;/' ${conf}`, 'curl localhost').texto,
    /Welcome/,
    'mudança só vale depois do reload',
  );
  assert.match(
    faz(
      `sudo sed -i 's/listen 80;/listen 8081;/' ${conf}`,
      'sudo systemctl reload nginx',
      'curl localhost:8081',
    ).texto,
    /Welcome/,
  );
  assert.deepEqual(
    yaml('services:\n  a:\n    image: "x:1" # nota\n    ports:\n      - "80:80"\n'),
    { services: { a: { image: 'x:1', ports: ['80:80'] } } },
  );
  assert.throws(() => yaml('a:\n  b: 1\n    c: 2'), /line 3/);
});

test('conversa, Tab, SSH e estado antigo', () => {
  const chat = rodar(IA8, [
    'curl -fsSL https://ollama.com/install.sh | sh',
    'ollama run llama3.1:8b',
  ]).s;
  assert.equal(prompt(chat), '>>>');
  assert.equal(rodar(IA8, ['o que é vram?', '/bye'], chat).s.chat, null);
  const s = rodar(SITE, ['sudo apt update', 'sudo apt install -y nginx']).s;
  assert.equal(completar(s, 'lsb').linha, 'lsblk ');
  assert.equal(completar(s, 'cat /etc/hostn').linha, 'cat /etc/hostname ');
  assert.equal(completar(s, 'sudo nano /var/w').linha, 'sudo nano /var/www/');
  assert.equal(completar(s, 'systemctl status ng').linha, 'systemctl status nginx ');
  assert.ok(completar(s, 'ls').opcoes.length > 2);
  assert.equal(rodar(SITE, ['whoami', 'sudo !!'], s).texto, 'sudo whoami\nroot');
  const vm = maquinaVirtual({ tamanho: 'p', disco: 30 });
  const n = novo(vm, 'ubuntu', { vm: true, grupo: [22], usuario: 'ubuntu' });
  assert.equal(prompt(n), 'voce@notebook:~$');
  assert.match(rodar(vm, ['ls'], n).texto, /ssh ubuntu@/);
  assert.match(rodar(vm, ['ssh root@203.0.113.25'], n).texto, /publickey/);
  assert.equal(prompt(rodar(vm, ['ssh ubuntu@203.0.113.25'], n).s), 'ubuntu@casa:~$');
  assert.match(
    rodar(vm, ['ssh ubuntu@203.0.113.25', 'sudo apt update', 'sudo ufw enable'], n).texto,
    /Aborted/,
  );
  const velho = {
    usuario: 'ana',
    host: 'casa',
    disco: 'sata',
    apt: true,
    driver: true,
    pacotes: ['curl', 'nginx', 'nvidia-driver-580', 'ollama'],
    servicos: { ssh: true, nginx: true, ollama: true },
    modelos: ['llama3.1:8b'],
    visto: {},
    historico: ['ls'],
    cwd: '/home/ana',
    chat: null,
    carregado: null,
    driverAtivo: true,
    arquivos: {
      '/': null,
      '/etc': null,
      '/etc/nginx': null,
      '/home': null,
      '/home/ana': null,
      '/tmp': null,
      '/usr': null,
      '/var': null,
      '/var/log': null,
      '/var/www': null,
      '/var/www/html': null,
      '/var/www/html/index.html': '<h1>oi</h1>\n',
    },
  };
  assert.equal(rodar(IA8, ['curl localhost'], iniciar(atualizar(velho), IA8)).texto, '<h1>oi</h1>');
  assert.match(rodar(IA8, ['nvidia-smi'], iniciar(atualizar(velho), IA8)).texto, /3060/);
});

test('reiniciar depois de conversar com o modelo não trava o guia', () => {
  let s = rodar(IA8, [
    'curl -fsSL https://ollama.com/install.sh | sh',
    'ollama run llama3.1:8b oi',
    'sudo reboot',
  ]).s;
  const passo = () =>
    passos(s, IA8, missao('ia8')).find(p => p.titulo === diz('Ver onde ele está rodando'));
  assert.match(passo().cmd, /^ollama run/);
  s = rodar(IA8, [passo().cmd], s).s;
  assert.equal(passo().cmd, 'ollama ps');
  s = rodar(IA8, [passo().cmd], s).s;
  assert.ok(passo().ok);
});

test('o estado original não muda, para Ctrl+C poder descartar', () => {
  const s = novo(IA8);
  const antes = JSON.stringify(s);
  executar(s, 'sudo apt update; touch a; export X=1; mkdir b', IA8);
  assert.equal(JSON.stringify(s), antes);
});

/** Digita no vim: letras soltas e teclas como <Escape>. */
const vim = (t, teclas, extra) => {
  const v = novoVim({ caminho: 'a.txt', texto: t, ...extra });
  for (const k of teclas.match(/<[\w-]{2,}>|[^]/g)) {
    teclar(v, /^<.{2,}>$/.test(k) ? k.slice(1, -1) : k);
  }
  return v;
};

test('vim: modos, movimentos, operadores, desfazer, repetir e comandos', () => {
  for (const [antes, teclas, depois] of [
    ['', 'ioi<Enter>b<Escape>', 'oi\nb\n'],
    ['um dois tres\n', 'dw', 'dois tres\n'],
    ['um dois tres\n', 'wcwX<Escape>', 'um X tres\n'],
    ['1\n2\n3\n4\n', '2ddp', '3\n1\n2\n4\n'],
    ['1\n2\n', 'ddu<C-r>', '2\n'],
    ['aaa\n', 'x.', 'a\n'],
    ['a a a\n', ':%s/a/b/g<Enter>', 'b b b\n'],
    ['x = "ola mundo"\n', 'fmci"tchau<Escape>', 'x = "tchau"\n'],
    ['a\nb\nc\n', 'Vjd', 'c\n'],
    ['foo bar\nbar\n', '/bar<Enter>nciwX<Escape>', 'foo bar\nX\n'],
    ['listen 80\n', 'A;<Escape>', 'listen 80;\n'],
    ['1\n2\n3\n', ':1,2d<Enter>', '3\n'],
    ['1\n2\n3\n', 'dG', ''],
  ]) {
    assert.equal(textoVim(vim(antes, teclas)), depois, teclas);
  }
  assert.equal(
    textoVim(vim('def f():\n', 'opass<Escape>', { caminho: 'a.py' })),
    'def f():\n    pass\n',
  );
  assert.match(vim('a\n', 'x:q<Enter>').msg, /E37/);
  assert.deepEqual(vim('a\n', ':wq<Enter>').acao, { gravar: true, como: undefined, sair: true });
  assert.match(vim('a\n', ':w<Enter>', { leitura: true }).msg, /E45/);
});

/** O que a troca de idioma faz com o >>>: guarda em texto e refaz em uma página nova. */
function trocarPagina(s, m = IA8, segundos = 0) {
  const d = JSON.parse(JSON.stringify(guardarSessao(s.py.repl)));
  d.relogio -= segundos * 1000; // a página nova abriu depois
  return { ...s, py: { ...JSON.parse(JSON.stringify(s.py)), repl: refazerPython(d, m) } };
}

test('python: a sessão aberta atravessa a troca de idioma, quantas vezes for', () => {
  const antes = [
    'python3',
    'import random, time, subprocess',
    'a = [1, 2]',
    'b = a',
    'g = (n * n for n in range(9))',
    'next(g), next(g)',
    'class Conta:',
    '    saldo = 0',
    '    def por(self, v):',
    '        self.saldo += v',
    '        return self.saldo',
    '',
    'c = Conta()',
    'c.por(30)',
    'def soma(x, guarda=[]):',
    '    guarda.append(x)',
    '    return sum(guarda)',
    '',
    'soma(5)',
    'sorte = random.random()',
    'hora = time.time()',
    't0 = time.perf_counter()',
    'pid = subprocess.run("echo $RANDOM; date", shell=True, capture_output=True, text=True).stdout',
    'with open("/home/ana/log.txt", "a") as f:',
    '    f.write("uma vez\\n")',
    '',
    'solto = open("/home/ana/solto.txt", "w")',
    'solto.write("ainda na memória")',
  ];
  const tudo = 'a, b, sorte, hora, t0, pid, c.saldo, repr(c), id(a)';
  const depois = [
    'b.append(3)',
    'a is b, a',
    'next(g)',
    'c.por(12)',
    'soma(6)',
    'random.random(), random.randint(1, 1000)',
    'solto.close()',
    'open("/home/ana/log.txt").read(), open("/home/ana/solto.txt").read()',
  ];
  const { s } = rodar(IA8, antes);
  const mostra = x => rodar(IA8, [tudo], x).texto;
  const valores = mostra(s);
  assert.match(valores, /\[1, 2\], \[1, 2\], 0\.\d+/);
  let outra = s;
  for (let i = 1; i <= 3; i++) {
    outra = trocarPagina(outra);
    assert.ok(outra.py.repl, `troca ${i}`);
    assert.notEqual(outra.py.repl, s.py.repl);
    assert.deepEqual(outra.arquivos, s.arquivos, 'refazer não mexe no servidor');
    assert.equal(mostra(outra), valores, `troca ${i}`);
  }
  // daqui em diante, a sessão refeita e a original respondem igual, linha por linha
  let x = s;
  let y = outra;
  for (const l of depois) {
    const [p, q] = [rodar(IA8, [l], x), rodar(IA8, [l], y)];
    assert.equal(q.texto, p.texto, l);
    [x, y] = [p.s, q.s];
    if (l === 'a is b, a') y = trocarPagina(y);
  }
  assert.equal(y.arquivos['/home/ana/log.txt'], 'uma vez\n');
  assert.equal(y.arquivos['/home/ana/solto.txt'], 'ainda na memória');
  const passou = +rodar(IA8, ['time.perf_counter() - t0'], trocarPagina(s, IA8, 5)).texto;
  assert.ok(passou >= 5 && passou < 65, `o cronômetro segue contando: ${passou}`);
});

test('python: a troca de idioma no meio de um bloco, de um input() ou depois do Ctrl+C', () => {
  const meio = rodar(IA8, ['python3', 'x = 40', 'def f():', '    y = x + 1']).s;
  assert.equal(prompt(trocarPagina(meio)), '...');
  assert.equal(rodar(IA8, ['    return y', '', 'f()'], trocarPagina(meio)).texto, '41');

  const parado = interromper(meio).s;
  assert.equal(prompt(trocarPagina(parado)), '>>>');
  assert.match(rodar(IA8, ['f()'], trocarPagina(parado)).texto, /NameError/);

  const espera = rodar(IA8, ['python3', 'n = input("Nome? ") + input("Idade? ")', 'Bia']).s;
  assert.equal(prompt(trocarPagina(espera)), 'Idade?');
  assert.equal(rodar(IA8, ['30', 'n'], trocarPagina(trocarPagina(espera))).texto, "'Bia30'");

  // um programa parado em input() não tem sessão: o próprio estado basta
  const programa = rodar(IA8, ['printf \'print(input("Nome? ") * 2)\' > a.py', 'python3 a.py']).s;
  assert.equal(rodar(IA8, ['Bia'], JSON.parse(JSON.stringify(programa))).texto, 'BiaBia');
});

test('python: sessão grande demais para guardar não finge que foi preservada', () => {
  const { s } = rodar(IA8, ['python3', `x = "${'a'.repeat(2.1e6)}"`]);
  assert.equal(guardarSessao(s.py.repl), null);
  assert.equal(guardarSessao(undefined), null);
});

test('python: programas, input(), modo interativo, shebang e servidor web', () => {
  const T =
    'printf \'nome = input("Nome? ")\\nn = int(input("Idade? "))\\nprint(nome, n + 1)\\n\' > a.py';
  assert.equal(sai([T, 'python3 a.py', 'Bia', '30']), 'Bia 31');
  assert.equal(prompt(rodar(IA8, [T, 'python3 a.py']).s), 'Nome?');
  assert.equal(sai([T, "printf 'Bia\\n1\\n' | python3 a.py"]), 'Nome? Idade? Bia 2');
  assert.equal(sai(['python3', 'for i in range(2):', '    print(i * 21)', '']), '0\n21');
  assert.equal(prompt(rodar(IA8, ['python3', 'x = 1', 'exit()']).s), 'ana@casa:~$');
  assert.match(sai('python3 -c "print(1/0)"'), /ZeroDivisionError: division by zero/);
  assert.equal(
    sai('python3 -c "print(f\'{2.675:.2f}\', 0.1 + 0.2, 7 // -2, 2 ** 70)"'),
    '2.67 0.30000000000000004 -4 1180591620717411303424',
  );
  assert.match(sai('python3 -c "while True: pass"'), noIdioma(/laço sem fim/, /endless loop/));
  assert.equal(
    sai([
      "printf '#!/usr/bin/env python3\\nimport sys\\nsys.exit(len(sys.argv))\\n' > b.py",
      'chmod +x b.py',
      './b.py x y; echo $?',
    ]),
    '3',
  );
  assert.match(
    sai([
      'mkdir w',
      'echo oi > w/index.html',
      'python3 -m http.server 8000 -d w',
      'curl localhost:8000',
    ]),
    /^oi$/,
  );
  assert.match(
    sai(['python3 -m http.server', 'pkill python3', 'curl localhost:8000']),
    /Couldn't connect/,
  );
  assert.equal(interromper(rodar(IA8, [T, 'python3 a.py']).s).s.py, null);
});

test('docker: arquivos do contêiner, volumes, exec, build, redes, placa e pasta compartilhada', () => {
  const s = rodar(IA8, [
    'sudo apt update',
    'sudo apt install -y docker.io docker-compose-v2',
    'sudo usermod -aG docker $USER',
    'newgrp docker',
    'mkdir w',
    'echo oi > w/index.html',
  ]).s;
  const faz = (...l) => rodar(IA8, l, s).texto;
  const web = 'docker run -d --name w -p 80:80 -v ~/w:/usr/share/nginx/html nginx';
  assert.equal(faz(web, 'curl localhost'), 'oi');
  assert.equal(
    faz(
      web,
      'docker exec w sh -c "echo novo > /usr/share/nginx/html/index.html"',
      'cat w/index.html',
    ),
    'novo',
  );
  assert.match(faz(web, 'docker exec -it w bash', 'nano x'), /command not found/);
  assert.equal(
    prompt(rodar(IA8, [web, 'docker exec -it w bash', 'cd /etc'], s).s).replace(/@\w+/, ''),
    'root:/etc#',
  );
  assert.equal(prompt(rodar(IA8, [web, 'docker exec -it w bash', 'exit'], s).s), 'ana@casa:~$');
  assert.match(faz('docker run -d -p 80:81 nginx', 'curl localhost'), /Connection reset/);
  assert.match(
    faz('mkdir v', 'docker run -d -p 80:80 -v ~/v:/usr/share/nginx/html nginx', 'curl localhost'),
    /403 Forbidden/,
  );
  assert.match(
    faz('docker run -d --name w -v ~/w:/x:ro nginx', 'docker exec w sh -c "echo a > /x/b"'),
    /Read-only/,
  );
  const imagem = [
    'printf "FROM nginx\\nCOPY index.html /usr/share/nginx/html/\\n" > w/Dockerfile',
    'docker build -t loja w',
    'docker run -d --name l -p 80:80 loja',
    'echo tchau > w/index.html',
    'docker build -t loja w',
  ];
  assert.equal(faz(...imagem, 'curl localhost'), 'oi', 'o contêiner fica com a versão antiga');
  assert.equal(
    faz(...imagem, 'docker rm -f l', 'docker run -d --name l -p 80:80 loja', 'curl localhost'),
    'tchau',
  );
  assert.match(
    faz('printf "FROM nginx\\nCOPY nada /\\n" > w/Dockerfile', 'docker build -t x w'),
    /"\/nada": not found/,
  );
  assert.match(faz('docker run --rm python:3.13 python -c "print(6 * 7)"'), /^42$/m);
  assert.equal(faz('docker run --rm debian true', 'docker ps -aq'), '');
  const banco = v => [
    `docker run -d --name b -e POSTGRES_PASSWORD=x ${v} postgres:17`,
    'docker exec b psql -U postgres -c "CREATE DATABASE site;"',
    'docker rm -f b',
    `docker run -d --name b -e POSTGRES_PASSWORD=x ${v} postgres:17`,
    'docker exec b psql -U postgres -l',
  ];
  assert.match(faz(...banco('-v d:/var/lib/postgresql/data')), /site/);
  assert.doesNotMatch(faz(...banco('')), /site/, 'sem volume, apagar o contêiner apaga o banco');
  assert.match(faz('docker run --gpus=all ollama/ollama'), /could not select device driver/);
  assert.match(
    faz('docker run -d --name o -p 11434:11434 ollama/ollama', 'ollama list'),
    /docker exec -it o ollama/,
  );
  const samba = novo(SITE);
  const pasta = [
    'sudo apt update',
    'sudo apt install -y samba',
    'sudo mkdir /srv/f',
    "printf '[f]\\npath = /srv/f\\nread only = no\\n' | sudo tee -a /etc/samba/smb.conf",
    'sudo smbpasswd -a $USER',
  ];
  const abre = l => visitar(rodar(SITE, l, samba).s, 'smb://192.168.0.50/f').r;
  assert.match(abre(pasta).erro, noIdioma(/não está compartilhada/, /isn't shared/));
  assert.match(abre([...pasta, 'sudo systemctl restart smbd']).trava, /root/);
  assert.equal(
    abre([...pasta, 'sudo systemctl restart smbd', 'sudo chown $USER /srv/f']).trava,
    null,
  );
});

test('git: commits, ramos, conflito, desfazer e repositório central', () => {
  const eu = [
    'git config --global user.name Ana',
    'git config --global user.email a@b',
    'git config --global init.defaultBranch main',
    'mkdir p',
    'cd p',
    'git init',
    'printf "1\\n2\\n3\\n" > a',
    'git add .',
    'git commit -m um',
  ];
  assert.match(
    sai(['git init', 'touch a', 'git add a', 'git commit -m x']),
    /Please tell me who you are/,
  );
  assert.match(sai('git status'), /not a git repository/);
  assert.match(sai([...eu, 'git status']), /nothing to commit, working tree clean/);
  assert.match(
    sai([...eu, 'sed -i s/2/dois/ a', 'git diff']),
    /@@ -1,3 \+1,3 @@\n 1\n-2\n\+dois\n 3/,
  );
  assert.equal(
    sai([...eu, 'sed -i s/2/dois/ a', 'git commit -am dois', 'git revert HEAD', 'cat a']),
    '1\n2\n3',
  );
  const briga = [
    ...eu,
    'git switch -c b',
    'sed -i s/2/B/ a',
    'git commit -am b',
    'git switch main',
    'sed -i s/2/M/ a',
    'git commit -am m',
    'git merge b',
  ];
  assert.match(sai(briga), /CONFLICT/);
  assert.equal(sai([...briga, 'cat a']), '1\n<<<<<<< HEAD\nM\n=======\nB\n>>>>>>> b\n3');
  assert.equal(sai([...briga, 'git merge --abort', 'cat a']), '1\nM\n3');
  assert.match(
    sai([...briga, 'echo ok > a', 'git add a', 'git commit', 'git log --oneline --graph']),
    /^\*.*Merge branch 'b'\n\|\\\n/,
  );
  const central = [
    ...eu,
    'sudo git init --bare /srv/git/p.git',
    'sudo chown -R $USER /srv/git',
    'git remote add origin /srv/git/p.git',
    'git push -u origin main',
    'cd ..',
    'git clone /srv/git/p.git c',
    'cd c',
  ];
  assert.equal(sai([...central, 'cat a']), '1\n2\n3');
  assert.equal(
    sai([
      ...central,
      'echo n > n',
      'git add n',
      'git commit -m n',
      'git push',
      'cd ../p',
      'git pull',
      'cat n',
    ]),
    'n',
  );
});

test('cada distribuição tem o próprio começo de linha, atalhos e programas de fábrica', () => {
  const de = (d, l) =>
    limpo(
      rodar(IA8, [].concat(l), novo(IA8, d))
        .r.saida.map(x => x.t)
        .join('\n'),
    );
  const p = d => prompt(novo(IA8, d));
  assert.deepEqual(['ubuntu', 'debian', 'fedora', 'arch'].map(p), [
    'ana@casa:~$',
    'ana@casa:~$',
    'ana@casa:~$',
    '[ana@casa ~]$',
  ]);
  assert.ok(/1;34m~/.test(promptCor(novo(IA8))) && !/\x1b/.test(promptCor(novo(IA8, 'debian'))));
  assert.match(de('debian', 'foo'), /^-bash: foo: command not found/);
  assert.match(de('fedora', 'foo'), /^bash: foo: command not found\.\.\./);
  assert.match(de('ubuntu', 'python'), /python-is-python3/);
  assert.match(de('fedora', 'python --version'), /Python 3/);
  assert.match(de('arch', 'git'), /pacman -S/);
  assert.equal(prompt(rodar(IA8, ["PS1='\\u em \\W> '"]).s), 'ana em ~>');
  assert.match(de('arch', 'systemctl status sshd'), /sshd\.service/);
});

test('docker compose: restart avisa que não relê o arquivo, e serviço que não existe dá erro', () => {
  const x = CONSERTOS.find(c => c.id === 'd-rede');
  const m = montar(x.pecas);
  const base = iniciar(servidorQuebrado(x, m), m);
  const faz = (...l) => rodar(m, ['cd nuvem', ...l], base);
  const troca = x.receita[1];
  assert.doesNotMatch(
    faz('sudo docker compose restart').texto,
    noIdioma(/sem reler/, /without rereading/),
  );
  const r = faz(troca, 'sudo docker compose restart');
  assert.match(
    r.texto,
    noIdioma(
      /Started[\s\S]*sem reler o arquivo[\s\S]*up -d/,
      /Started[\s\S]*without rereading the file[\s\S]*up -d/,
    ),
  );
  assert.ok(!x.ok(r.s, m));
  assert.ok(x.ok(faz(troca, 'sudo docker compose restart', 'sudo docker compose up -d').s, m));
  assert.doesNotMatch(
    faz(troca, 'sudo docker compose up -d', 'sudo docker compose restart').texto,
    noIdioma(/sem reler/, /without rereading/),
  );
  assert.match(
    faz('sudo docker compose logs nuvem?').texto,
    /no such service: nuvem\?[\s\S]*nuvem, banco/,
  );
  assert.match(faz('sudo docker compose logs --tail 5 nuvem').texto, /starting/);
  assert.match(faz('sudo docker compose restart -t 5 banco').texto, /banco-1 +Started$/);
});

const MAC = maquinaMac(acertarMac({ chip: 'm6', gb: 24, ssd: 512 }));

const novoM = () =>
  iniciar(novoMac({ usuario: 'ana', host: 'mac-mini', disco: MAC.disco.id }, MAC), MAC);

test('seguir o roteiro do mini PC e do Mac completa cada objetivo', () => {
  const lab = montar('m3080 so4-16 nvme');
  const casos = Object.keys(DISTROS)
    .flatMap(d => [
      ['lab', lab, novo(lab, d)],
      ['cluz', lab, novo(lab, d)],
    ])
    .concat([
      ['macia', MAC, novoM()],
      ['macdocker', MAC, novoM()],
      ['macia32', maquinaMac(acertarMac({ chip: 'm5p', gb: 48, ssd: 512 })), null],
    ]);
  for (let [id, m, s] of casos) {
    s ??= iniciar(novoMac({ usuario: 'ana', host: 'mac-mini', disco: m.disco.id }, m), m);
    const alvo = missao(id);
    for (let i = 0; i < 40; i++) {
      const p = passos(s, m, alvo).find(x => !x.ok);
      if (!p) break;
      assert.ok(i < 39, `${id} parou em ${p.titulo}`);
      if (p.url) {
        const { s: n, r } = visitar(s, p.url);
        assert.equal(r.erro, undefined, p.url);
        s = n;
        if (/chat/.test(r.app ?? '')) s = perguntar(s, m, 'oi').s;
      } else {
        const r = executar(s, p.cmd, m);
        s = r.acao?.tipo === 'reiniciar' ? iniciar(r.s, m) : r.s;
        if (r.acao?.tipo === 'nano') gravar(s, r.acao.caminho, p.exemplo, r.acao.root);
      }
      assert.notEqual(
        passos(s, m, alvo).find(x => !x.ok)?.titulo,
        p.titulo,
        `${s.distro} ${id}: ${p.titulo}`,
      );
    }
  }
});

test('macOS: comandos, brew, Docker Desktop e reinício', () => {
  const roda = (l, s = novoM()) => rodar(MAC, [].concat(l), s);
  const t = (...a) => roda(...a).texto;
  assert.equal(prompt(novoM()), 'ana@mac-mini ~ %');
  assert.equal(t('echo $HOME $SHELL'), '/Users/ana /bin/zsh');
  assert.match(t('uname -a'), /^Darwin/);
  assert.match(t('apt install nginx'), /zsh: command not found: apt[\s\S]*brew/);
  assert.match(t('free -h'), /vm_stat/);
  assert.match(t('brew install wget'), noIdioma(/Homebrew ainda não/, /Homebrew isn't/));
  assert.match(t('foo'), /^zsh: command not found: foo/);
  const pronto = passos(novoM(), MAC, missao('macia'))
    .slice(0, 4)
    .map(p => p.cmd);
  const b = roda(pronto).s;
  assert.match(t('brew --version', b), /Homebrew/);
  assert.match(t('brew --version', iniciar(b, MAC)), /Homebrew/);
  assert.match(t('sudo brew install wget', b), /as root/);
  const d = roda('brew install --cask docker-desktop', b).s;
  assert.match(t('docker ps', d), /open -a Docker/);
  const no = roda('open -a Docker', d).s;
  assert.match(t('docker run --rm debian uname -a', no), /Linux .*linuxkit.*aarch64/);
  assert.match(t('docker ps', iniciar(no, MAC)), /open -a Docker/);
  const nat = roda(
    ['brew install ollama', 'brew services start ollama', 'ollama run llama3.1:8b oi', 'ollama ps'],
    b,
  ).texto;
  const cx = roda(
    [
      'docker run -d --name ollama -p 11434:11434 ollama/ollama',
      'docker exec ollama ollama run llama3.1:8b oi',
      'docker exec ollama ollama ps',
    ],
    no,
  ).texto;
  assert.match(nat, /100% GPU/);
  assert.match(cx, /100% CPU/);
  assert.match(t('help'), noIdioma(/Só no Mac/, /Mac only/));
  assert.doesNotMatch(sai('help'), noIdioma(/Só no Mac/, /Mac only/));
  assert.doesNotMatch(t('help'), /systemctl/);
  assert.match(roda(['open http://localhost:8080'], b).r.acao.url, /8080/);
});

test('mini PC com Intel aparece como Intel', () => {
  const m = montar('m7010 so4-16 nvme');
  assert.match(sai('lscpu', m), /GenuineIntel[\s\S]*Core i5-13500T/);
  assert.match(sai('nproc', m), /^20$/);
  assert.match(sai('lscpu'), /AuthenticAMD/);
});

test('AWS: seguir cada aula ao pé da letra completa o objetivo, e o painel enxerga o caminho', () => {
  for (const x of MISSOES_AWS) {
    const m = montar(x.pecas);
    let s = servidorQuebrado(x, m);
    let n = 0;
    for (let p; (p = passos(s, m, x).find(q => !q.ok)) && n < 40; n++) {
      if (p.painel) {
        s = { ...s, visto: { ...s.visto, painel: true } };
      } else if (p.url) {
        const v = visitar(s, p.url);
        assert.equal(v.r.status, 200, `${x.id}: ${JSON.stringify(v.r)}`);
        s = v.s;
      } else {
        const r = executar(s, p.cmd, m);
        s = r.s;
        assert.ok(
          !r.saida.some(y => y.c === 'erro'),
          `${x.id}: ${p.cmd}: ${JSON.stringify(r.saida)}`,
        );
        if (r.acao?.tipo === 'nano') {
          assert.equal(gravar(s, r.acao.caminho, p.exemplo, r.acao.root), null);
        }
      }
      assert.ok(
        passos(s, m, x).find(q => q.titulo === p.titulo)?.ok,
        `${x.id}: ${p.titulo} não concluiu`,
      );
    }
    assert.ok(
      passos(s, m, x).every(q => q.ok),
      x.id,
    );
    const linha = caminhos(emulador(s)).find(l => l.funcao);
    if (x.id !== 'aws1') {
      assert.ok(linha.de.length && linha.para.length, `${x.id}: ${JSON.stringify(linha)}`);
      assert.equal(
        passos(iniciar(s, m), m, x)[0].cmd,
        'aws-emulator &',
        'reiniciar apaga a memória do emulador',
      );
    }
    if (x.id === 'aws0') {
      assert.deepEqual(
        Object.values(emulador(s).tabelas.totais.itens)
          .map(i => [i.produto.S, +i.vendido.N])
          .sort(),
        [
          ['bolo', 38],
          ['cafe', 75],
          ['pao', 12.8],
          ['suco', 36],
        ],
      );
    }
    if (x.id === 'aws4') assert.deepEqual(emulador(s).filas['pedidos-falhos'].msgs, []);
  }
});
