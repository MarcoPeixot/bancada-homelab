// O texto do help e do man.
import { MANUAL_CLUSTER } from '../cluster/comandos.js';
import { diz } from '../idioma.js';
import { tabela } from './comandos/apoio.js';
import { MANUAL_MAC, ehMac } from './mac.js';

// nome: [o que faz, exemplo]. É o help, o man e o --help.
const MANUAL = {
  [diz('Andar e mexer em arquivos')]: {
    pwd: [diz('mostra a pasta em que você está'), 'pwd'],
    ls: [diz('lista o que tem na pasta. -l mostra detalhes, -a os ocultos'), 'ls -la /etc'],
    cd: [diz('entra em uma pasta. cd .. volta uma, cd sozinho vai para a sua'), 'cd /var/log'],
    cat: [diz('mostra um arquivo inteiro'), 'cat /etc/os-release'],
    less: [diz('mostra um arquivo longo'), 'less /var/log/syslog'],
    head: [diz('mostra o começo'), diz('head -n 5 arquivo')],
    tail: [diz('mostra o fim'), 'tail -n 20 /var/log/nginx/error.log'],
    mkdir: [diz('cria pasta. -p cria as do meio'), 'mkdir -p site/imagens'],
    touch: [diz('cria um arquivo vazio'), 'touch notas.txt'],
    cp: [diz('copia. -r copia pastas'), 'cp -r site copia'],
    mv: [diz('move ou muda o nome'), 'mv antigo.txt novo.txt'],
    rm: [diz('apaga, sem lixeira. -r apaga pastas'), diz('rm -r pasta')],
    nano: [diz('editor de texto simples'), 'nano notas.txt'],
    vim: [diz('editor com modos: i escreve, Esc volta, :wq salva e sai'), 'vim notas.txt'],
    find: [diz('procura arquivos'), 'find /var -size +100M'],
    tree: [diz('desenha a árvore de pastas'), 'tree -L 2'],
    tar: [diz('junta e compacta. c cria, x abre'), diz('tar -czf copia.tar.gz pasta')],
    rsync: [diz('copia só o que mudou'), 'rsync -av site/ /mnt/copia/'],
    du: [diz('mede o tamanho de pastas'), 'du -sh /var/*'],
    stat: [diz('mostra os detalhes de um arquivo'), 'stat notas.txt'],
  },
  [diz('Permissões e administração')]: {
    sudo: [diz('roda um comando como administrador'), 'sudo apt update'],
    chmod: [diz('muda permissões'), 'chmod +x script.sh'],
    chown: [diz('muda o dono'), diz('sudo chown -R $USER pasta')],
    id: [diz('mostra o seu usuário e grupos'), 'id'],
    usermod: [diz('coloca o usuário em um grupo'), 'sudo usermod -aG docker $USER'],
    crontab: [diz('agenda comandos'), 'crontab -l'],
    reboot: [diz('reinicia'), 'sudo reboot'],
    poweroff: [diz('desliga'), 'sudo poweroff'],
  },
  [diz('Texto e canos')]: {
    grep: [
      diz('procura um texto. -r em pastas, -i ignora maiúsculas'),
      'grep -rn listen /etc/nginx',
    ],
    sort: [diz('ordena linhas'), 'sort -k5 -h lista.txt'],
    uniq: [diz('junta linhas repetidas. -c conta'), 'sort acessos | uniq -c'],
    wc: [diz('conta linhas, palavras e letras'), diz('wc -l arquivo')],
    cut: [diz('separa colunas'), 'cut -d: -f1 /etc/passwd'],
    sed: [diz('troca texto. -i grava no arquivo'), diz("sed -i 's/80/8080/' arquivo")],
    awk: [diz('trabalha com colunas'), "df -h | awk '{print $5}'"],
    tr: [diz('troca letras'), diz('echo oi | tr a-z A-Z')],
    tee: [diz('grava em um arquivo e mostra na tela'), diz('echo oi | sudo tee /etc/teste')],
    xargs: [diz('passa cada linha como argumento'), 'find . -name "*.log" | xargs rm'],
    diff: [diz('compara dois arquivos. -u no formato do git'), 'diff -u a.txt b.txt'],
    echo: [diz('escreve um texto'), diz('echo "oi $USER"')],
  },
  [diz('Conhecer a máquina')]: {
    lscpu: [diz('mostra o processador'), 'lscpu'],
    free: [diz('mostra a memória'), 'free -h'],
    df: [diz('mostra o espaço em disco'), 'df -h'],
    lsblk: [diz('lista os discos'), 'lsblk'],
    lspci: [diz('lista as placas'), 'lspci | grep VGA'],
    'nvidia-smi': [diz('mostra a placa NVIDIA e a VRAM'), 'nvidia-smi'],
    ps: [diz('lista os programas rodando'), 'ps aux'],
    top: [diz('mostra quem usa mais processador'), 'top'],
    kill: [diz('encerra um programa pelo número'), 'sudo kill 1234'],
    dmesg: [diz('mostra as mensagens do kernel'), 'sudo dmesg | tail'],
    uptime: [diz('há quanto tempo está ligada'), 'uptime'],
    uname: [diz('mostra o kernel'), 'uname -a'],
    neofetch: [diz('resumo bonito da máquina, no Ubuntu'), 'neofetch'],
    fastfetch: [diz('resumo bonito da máquina, nos outros'), 'fastfetch'],
    sysbench: [diz('mede o processador'), 'sysbench cpu --threads=8 run'],
    glmark2: [diz('mede a placa de vídeo'), 'glmark2'],
  },
  [diz('Programas e serviços')]: {
    apt: [diz('instala programas no Ubuntu e no Debian'), 'sudo apt install nginx'],
    dnf: [diz('instala programas no Fedora'), 'sudo dnf install nginx'],
    pacman: [diz('instala programas no Arch'), 'sudo pacman -S nginx'],
    systemctl: [diz('liga, para e vê serviços'), 'systemctl status nginx'],
    journalctl: [diz('mostra o diário de um serviço'), 'journalctl -u nginx -n 20'],
    nginx: [diz('confere a configuração do site'), 'sudo nginx -t'],
    psql: [diz('fala com o PostgreSQL'), 'sudo -u postgres psql -c "CREATE DATABASE loja;"'],
    docker: [diz('roda programas em contêineres'), 'docker run -d -p 8080:80 nginx'],
    ollama: [diz('roda modelos de IA'), 'ollama run llama3.1:8b'],
    tailscale: [diz('liga os seus aparelhos em uma rede particular'), 'sudo tailscale up'],
    steam: [diz('abre o jogo'), 'steam'],
  },
  [diz('Programar e guardar versões')]: {
    python3: [
      diz('roda programas em Python. Sozinho, abre o modo interativo'),
      'python3 programa.py',
    ],
    git: [diz('guarda a história de um projeto'), 'git status'],
  },
  [diz('Nuvem da AWS')]: {
    'aws-emulator': [diz('liga uma AWS de mentira nesta máquina'), 'aws-emulator &'],
    aws: [diz('fala com a AWS. aws help mostra os serviços'), 'aws s3 ls'],
    zip: [diz('junta arquivos em um pacote'), 'zip funcao.zip funcao.py'],
    unzip: [diz('abre um pacote. -l só lista'), 'unzip -l funcao.zip'],
  },
  [diz('Rede')]: {
    ip: [diz('mostra o endereço da máquina'), 'ip a'],
    ping: [diz('testa se um endereço responde'), 'ping -c 3 8.8.8.8'],
    ss: [diz('mostra as portas abertas'), 'sudo ss -tulpn'],
    curl: [diz('faz um pedido web'), 'curl -I localhost'],
    wget: [diz('baixa um arquivo'), 'wget localhost'],
    ufw: [diz('firewall do Ubuntu, Debian e Arch'), 'sudo ufw allow 80/tcp'],
    'firewall-cmd': [diz('firewall do Fedora'), 'sudo firewall-cmd --list-all'],
    ssh: [diz('entra em outra máquina'), 'ssh ubuntu@203.0.113.25'],
    'ssh-keygen': [diz('cria um par de chaves'), 'ssh-keygen'],
  },
  [diz('Discos')]: {
    mdadm: [diz('espelha discos'), 'sudo mdadm --detail /dev/md0'],
    'mkfs.ext4': [diz('formata um disco'), 'sudo mkfs.ext4 /dev/md0'],
    mount: [diz('liga um disco a uma pasta'), 'sudo mount /dev/md0 /srv'],
    umount: [diz('desliga'), 'sudo umount /srv'],
    blkid: [diz('mostra o tipo de cada disco'), 'blkid'],
  },
};

export const FICHAS = Object.assign(
  {},
  ...Object.values(MANUAL),
  ...Object.values(MANUAL_MAC),
  ...Object.values(MANUAL_CLUSTER),
);

export const ajuda = c =>
  tabela(
    Object.entries(
      ehMac(c.s)
        ? { ...MANUAL, ...MANUAL_MAC }
        : c.s.cluster
          ? { ...MANUAL_CLUSTER, ...MANUAL }
          : MANUAL,
    )
      .map(([g, x]) => [g, Object.keys(x).filter(n => !ehMac(c.s) || c.temComando(n))])
      .filter(([, x]) => x.length)
      .map(([g, x]) => `\x1b[1m${g}\x1b[0m\n  ${x.join('  ')}`)
      .join('\n') +
      diz(
        '\n\nman comando explica cada um. Setas repetem comandos, Tab completa, Ctrl+C cancela.\nTambém valem | > >> < && || ; $( ) * { }, variáveis, if, for, while, funções e scripts .sh e .py.',
      ),
  );
