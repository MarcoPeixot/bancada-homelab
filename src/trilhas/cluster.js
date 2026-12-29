// Trilha Cluster: objetivos, passos guiados e consertos.
import { FP8 } from '../cluster/ia.js';
import { ARQ_TOKEN } from '../cluster/kubernetes.js';
import { MACS, NOS, PC } from '../cluster/nos.js';
import { CONF_VAZIO, aulaSlurm, base, cadastro, doZero, porModelos } from '../cluster/partida.js';
import { CONF, SLURM, estadoNo, lerConf } from '../cluster/slurm.js';
import {
  CHAVE,
  CHRONY,
  CONF_WW,
  IMAGEM,
  NA_IMAGEM,
  PLACA,
  REPO,
  WWCONF,
} from '../cluster/warewulf.js';
import { diz } from '../idioma.js';
import * as S from '../linux/sistema.js';
import { P } from './aws.js';

const SBATCH =
  '#!/bin/bash\n#SBATCH --job-name=pi\n#SBATCH --ntasks=16\n#SBATCH --time=00:05:00\n#SBATCH --output=pi.out\n\nmodule load openmpi5\nsrun ./pi\n';

const MEDIR = diz(
  '#!/bin/bash\n# o mesmo cálculo, com cada vez mais processos\nfor n in 1 2 4 8 16 32; do\n    srun -n $n ./pi\ndone\n',
);

const deploy = ({
  nome = 'site',
  replicas = 3,
  imagem = 'traefik/whoami',
  args = '',
  limite = '64Mi',
  alvo = 80,
  porta = 30080,
} = {}) =>
  `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${nome}\nspec:\n  replicas: ${replicas}\n  selector:\n    matchLabels:\n      app: ${nome}\n  template:\n    metadata:\n      labels:\n        app: ${nome}\n    spec:\n      containers:\n        - name: ${nome}\n          image: ${imagem}\n${args ? `          args: ["${args}"]\n` : ''}          resources:\n            limits:\n              memory: ${limite}\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: ${nome}\nspec:\n  type: NodePort\n  selector:\n    app: ${nome}\n  ports:\n    - port: 80\n      targetPort: ${alvo}\n      nodePort: ${porta}\n`;

const fez = (s, re) => s.historico.some(h => re.test(h));

const GPU_PY = diz(
  'import time\nimport numpy as np\nimport cupy as cp\n\nfor n in [100, 2000, 8000]:\n    a = np.random.rand(n, n).astype(np.float32)\n\n    t = time.perf_counter()\n    np.dot(a, a)\n    cpu = time.perf_counter() - t\n\n    t = time.perf_counter()\n    b = cp.asarray(a)                    # copia da RAM para a VRAM\n    cp.cuda.Stream.null.synchronize()\n    copia = time.perf_counter() - t\n\n    t = time.perf_counter()\n    cp.dot(b, b)\n    cp.cuda.Stream.null.synchronize()    # espera a placa terminar\n    gpu = time.perf_counter() - t\n\n    print(f"{n:5} x {n:<5} CPU {cpu * 1000:9.3f} ms   copia {copia * 1000:7.3f} ms   GPU {gpu * 1000:8.3f} ms")\n',
);

const NUMBA_PY = diz(
  'import time\nfrom numba import njit\n\ndef soma(n):\n    total = 0.0\n    for i in range(n):\n        total += (i % 7) * 0.5\n    return total\n\nrapida = njit(soma)\n\nfor nome, f in [("Python puro", soma), ("Numba, primeira vez", rapida), ("Numba, segunda vez", rapida)]:\n    t = time.perf_counter()\n    f(100000)\n    print(f"{nome:20} {(time.perf_counter() - t) * 1000:9.3f} ms")\n',
);

export const MISSOES_CLUSTER = [
  {
    id: 'cl0',
    monta: true,
    zero: true,
    so: 'rocky',
    pecas: PC,
    host: 'master',
    nome: diz('Cluster do zero'),
    nivel: diz('Montagem'),
    resumo: diz(
      'Cinco mini PCs com um Ubuntu esquecido. Instale o Rocky em um, crie a imagem dos outros quatro e faça todos ligarem pela rede.',
    ),
    preparar: doZero,
  },
  {
    id: 'cl1',
    monta: true,
    so: 'rocky',
    pecas: PC,
    host: 'master',
    nome: diz('O primeiro cluster'),
    nivel: diz('Começo'),
    resumo: diz(
      'Com os workers no ar, configure o Slurm. O mesmo cálculo de π fica 21 vezes mais rápido.',
    ),
    segue: aulaSlurm,
    preparar(s) {
      base(s, { slurm: false, conf: CONF_VAZIO });
    },
  },
  {
    id: 'cl2',
    monta: true,
    so: 'rocky',
    segue() {},
    pecas: PC,
    host: 'master',
    nome: diz('Um site que não cai'),
    nivel: diz('Mercado'),
    resumo: diz(
      'Kubernetes em cinco máquinas. Desligue uma no meio do caminho e o site continua no ar.',
    ),
    preparar(s) {
      base(s);
    },
  },
  {
    id: 'cl3',
    monta: true,
    so: 'rocky',
    segue: porModelos,
    pecas: PC,
    host: 'master',
    nome: diz('IA dividida entre PCs'),
    nivel: diz('IA'),
    resumo: diz(
      'Um modelo de 32B não cabe em nenhum dos mini PCs. Somando a memória dos cinco, cabe.',
    ),
    preparar(s) {
      base(s);
      porModelos(s);
    },
  },
  {
    id: 'cl4',
    pecas: 'b550m r5600g box d4-16 sata g3060 f450',
    host: 'gpu',
    nome: diz('GPU por dentro'),
    nivel: diz('IA'),
    resumo: diz(
      'Meça quando a placa de vídeo ganha do processador, e quando a cópia dos dados estraga tudo.',
    ),
    preparar(s) {
      s.cluster = null;
      s.apt = s.driver = true;
      s.pacotes.push('driver', 'cupy');
      const h = S.casa(s);
      s.arquivos[h + '/gpu.py'] = GPU_PY;
      s.arquivos[h + '/laco.py'] = NUMBA_PY;
    },
  },
  {
    id: 'cl5',
    pecas: 'b650 r7600 box d5-32 nvme g3090 f850',
    host: 'gpu1',
    nome: diz('IA para a empresa inteira'),
    nivel: diz('Mercado'),
    resumo: diz(
      'Dois servidores com placa de vídeo, Ray e vLLM: um modelo grande atendendo muita gente ao mesmo tempo.',
    ),
    preparar(s) {
      base(s, { nos: ['gpu2'] });
      s.driver = true;
      s.pacotes.push('driver');
    },
  },
].map(x => ({
  trilha: 'cluster',
  cluster: x.id !== 'cl4',
  nos: x.id === 'cl5' ? ['gpu2'] : NOS,
  ...x,
}));

export function passosCluster(s, m, missao) {
  const v = s.visto;
  const cl = s.cluster;
  const casa = S.casa(s);
  const tem = f => S.existe(s, `${casa}/${f}`);
  const conferir = P(
    diz('Ver se todos respondem'),
    diz(
      'O pdsh manda o mesmo comando para várias máquinas de uma vez. c[1-4] quer dizer de c1 até c4.',
    ),
    'pdsh -w c[1-4] uptime',
    v.pdsh,
  );
  if (missao.zero) {
    const w = cl.ww;
    const img = w.imagens['rocky-9'];
    const cad = Object.keys(w.nos);
    const sv = s.servicos;
    return [
      P(
        diz('Ver as duas redes'),
        diz`O master tem um pé em cada mundo: o Wi-Fi vai para a internet, e a ${PLACA} vai para o switch. Ela ainda não tem endereço.`,
        'ip a',
        fez(s, /^ip a/),
      ),
      P(
        diz('Dar um endereço fixo ao master'),
        diz('Os workers vão procurar o master sempre no mesmo lugar. Por isso ele não pode mudar.'),
        `sudo nmcli con mod ${PLACA} ipv4.method manual ipv4.addresses 10.10.10.1/24 && sudo nmcli con up ${PLACA}`,
        !!w.ip,
      ),
      P(
        diz('Abrir a rede interna'),
        diz(
          'O firewall e o SELinux barrariam o boot pela rede. Desligar é uma troca: só vale porque o switch não encosta em nenhuma outra rede.',
        ),
        'sudo systemctl disable --now firewalld && sudo setenforce 0',
        !s.fw.ativo && cl.permissivo,
      ),
      P(
        diz('Somar o repositório do OpenHPC'),
        diz('O OpenHPC reúne os programas de cluster, já testados juntos.'),
        `sudo dnf -y install ${REPO}`,
        w.repo,
      ),
      P(
        diz('Ligar o repositório crb'),
        diz('Ele vem com o Rocky, mas desligado, e guarda peças de que o OpenHPC precisa.'),
        'sudo dnf config-manager --set-enabled crb',
        w.crb,
      ),
      P(
        diz('Instalar as ferramentas no master'),
        diz(
          'O Warewulf entrega o sistema aos workers. O Slurm vai cuidar da fila. O ohpc-base traz o pdsh.',
        ),
        'sudo dnf -y install ohpc-base warewulf-ohpc ohpc-slurm-server',
        ['ohpc-base', 'warewulf-ohpc', 'ohpc-slurm-server'].every(x => w.pacotes.includes(x)),
      ),
      P(
        diz('Dizer ao Warewulf qual é a rede'),
        diz(
          'Troque o endereço de exemplo pelo do master. O template static faz ele responder só para quem está cadastrado.',
        ),
        `sudo nano ${WWCONF}`,
        w.pronto ||
          (/^ipaddr: 10\.10\.10\.1$/m.test(s.arquivos[WWCONF] ?? '') &&
            /^network: 10\.10\.10\.0$/m.test(s.arquivos[WWCONF])),
        { exemplo: CONF_WW },
      ),
      P(
        diz('Ligar o Warewulf'),
        diz(
          'O configure liga três serviços: o DHCP dá endereços, o TFTP entrega o começo do boot e o NFS compartilha as pastas.',
        ),
        'sudo systemctl enable --now warewulfd && sudo wwctl configure --all',
        w.pronto && sv.warewulfd?.on,
      ),
      P(
        diz('Baixar a imagem dos workers'),
        diz(
          'Em vez de instalar quatro vezes, você prepara um sistema só. Os quatro vão carregar uma cópia dele.',
        ),
        `sudo wwctl image import docker://${IMAGEM} rocky-9`,
        !!img,
      ),
      P(
        diz('Somar o OpenHPC na imagem'),
        diz('A imagem é outro Linux, separado do master. O image exec roda um comando lá dentro.'),
        `sudo wwctl image exec rocky-9 -- dnf -y install ${REPO}`,
        !!img?.repo,
      ),
      P(
        diz('Instalar o que o worker usa'),
        diz('O cliente do Slurm, o acerto de relógio e os módulos.'),
        `sudo wwctl image exec rocky-9 -- dnf -y install ${NA_IMAGEM.join(' ')}`,
        !!img && NA_IMAGEM.every(x => img.pacotes.includes(x)),
      ),
      P(
        diz('Ligar os serviços na imagem'),
        diz('Assim todo worker já acorda com eles no ar.'),
        'sudo wwctl image exec rocky-9 -- systemctl enable munge slurmd chronyd',
        !!img && ['munge', 'slurmd', 'chronyd'].every(x => img.servicos.includes(x)),
      ),
      P(
        diz('Levar a chave e o relógio'),
        diz(
          'O overlay é uma camada de arquivos por cima da imagem. A chave do munge prova quem é do cluster, e o chrony copia a hora do master.',
        ),
        `sudo wwctl overlay create nodeconfig && sudo wwctl overlay import --parents nodeconfig ${CHAVE} && sudo wwctl overlay import --parents nodeconfig ${CHRONY} /etc/chrony.conf.ww`,
        [CHAVE, CHRONY].every(x => w.overlays.nodeconfig?.includes(x)),
      ),
      P(
        diz('Criar um perfil para os workers'),
        diz('O que é igual nos quatro fica no perfil, e não se repete em cada cadastro.'),
        'sudo wwctl profile add nodes --profile default && sudo wwctl profile set --yes nodes --system-overlays nodeconfig --tagadd ntpserver=10.10.10.1',
        !!w.perfis.nodes?.overlays?.includes('nodeconfig') && !!w.perfis.nodes.hora,
      ),
      P(
        diz('Tentar ligar sem cadastro'),
        diz(
          'Vai dar errado, e é para dar. O ether-wake liga uma máquina pela rede, pelo MAC. Este é o do c1.',
        ),
        `sudo ether-wake ${MACS.c1}`,
        w.tentou.length > 0 || cad.length > 0,
      ),
      P(
        diz('Cadastrar o c1'),
        diz(
          'É aqui que nasce o nome: este MAC se chama c1, usa este endereço e carrega esta imagem.',
        ),
        'sudo ' + cadastro('c1'),
        !!w.nos.c1,
      ),
      P(
        diz('Escrever o cadastro dos outros'),
        diz('Um script com três linhas iguais, mudando o nome, o endereço e o MAC.'),
        'nano cadastro.sh',
        tem('cadastro.sh') || cad.length > 3,
        {
          exemplo:
            diz('#!/bin/bash\n# os MACs anotados na BIOS\n') +
            ['c2', 'c3', 'c4'].map(n => cadastro(n) + '\n').join(''),
        },
      ),
      P(
        diz('Rodar o cadastro'),
        diz('Agora o master conhece os quatro.'),
        'sudo bash cadastro.sh',
        cad.length > 3,
      ),
      P(
        diz('Conferir a lista'),
        diz('Compare com o que você anotou. Um MAC trocado aqui é um worker com o nome errado.'),
        'sudo wwctl node list',
        fez(s, /wwctl node list/),
      ),
      P(
        diz('Atualizar os serviços'),
        diz('O overlay build monta os arquivos de cada worker, e o configure avisa o DHCP.'),
        'sudo wwctl overlay build && sudo wwctl configure --all',
        w.dhcp.length > 3 && cad.every(n => w.nos[n].arquivos.includes(CHAVE)),
      ),
      P(
        diz('Ligar a segurança'),
        diz('O munge confere a chave de quem fala com o master.'),
        'sudo systemctl enable --now munge',
        !!sv.munge?.on,
      ),
      P(
        diz('Ligar os quatro'),
        diz(
          'Olhe o rack: cada um pergunta quem é, recebe o endereço e carrega o sistema na memória.',
        ),
        `for mac in ${NOS.map(n => MACS[n]).join(' ')}; do sudo ether-wake $mac; done`,
        NOS.every(n => cl.nos[n]?.on),
      ),
      P(
        diz('Ver se todos respondem'),
        diz(
          'Era a meta da aula: quatro workers vivos em um comando só. O próximo objetivo, O primeiro cluster, continua daqui e põe o Slurm para trabalhar.',
        ),
        'pdsh -w c[1-4] uptime',
        fez(s, /pdsh .*uptime/) && NOS.every(n => cl.nos[n]?.on),
      ),
    ];
  }
  if (missao.id === 'cl1') {
    conferir.texto = cl.ww
      ? diz(
          'É o cluster que você montou, agora com o sistema já no ar. O pdsh manda o mesmo comando para c1 até c4.',
        )
      : diz(
          'Aqui o Rocky, a imagem e o cadastro dos workers já vêm prontos. É isso que o Cluster do zero ensina a fazer. O pdsh manda o mesmo comando para c1 até c4.',
        );
    const feito = Object.keys(cl.medidas).length;
    return [
      conferir,
      P(
        diz('Contar os núcleos'),
        diz(
          'O Slurm precisa saber o que cada worker tem. São 4 núcleos, e cada um atende 2 filas: 8 threads.',
        ),
        'pdsh -w c1 lscpu',
        fez(s, /lscpu/),
      ),
      P(
        diz('Descrever os workers'),
        diz(
          'O slurm.conf lista as máquinas e a fila. Os números têm de bater com o lscpu. O editor tem um exemplo pronto para colar.',
        ),
        `sudo nano ${CONF}`,
        !lerConf(s.arquivos[CONF]).erro,
        { exemplo: SLURM },
      ),
      P(
        diz('Ligar o chefe da fila'),
        diz(
          'O slurmctld roda no master e decide quem trabalha. Nos workers já roda o slurmd, que obedece.',
        ),
        'sudo systemctl enable --now slurmctld',
        s.servicos.slurmctld.on,
      ),
      P(
        diz('Ver os workers livres'),
        diz('idle quer dizer livre. Se algum aparecer como drain ou down, tem algo errado.'),
        'sinfo',
        v.sinfo,
      ),
      P(
        diz('Mandar trabalho para os quatro'),
        diz('O srun espalha um comando. Cada linha da resposta vem de uma máquina.'),
        'srun -N 4 hostname',
        v.srun >= 4,
      ),
      P(
        diz('Ler o programa'),
        diz(
          'O MPI dá um número a cada processo. Cada um soma as próprias fatias, e no fim todos juntam o resultado em uma mensagem só.',
        ),
        'cat pi.c',
        fez(s, /cat .*pi\.c/),
      ),
      ...(cl.ww
        ? [
            P(
              diz('Instalar o compilador e o MPI'),
              diz(
                'O master ainda não tem com o que compilar. O OpenHPC traz os dois, feitos um para o outro, e entrega aos workers pela pasta compartilhada.',
              ),
              'sudo dnf -y install gnu15-compilers-ohpc openmpi5-pmix-gnu15-ohpc',
              S.tem(s, 'mpi'),
            ),
          ]
        : []),
      P(
        diz('Compilar'),
        diz(
          'A pasta pessoal é a mesma em todas as máquinas, por NFS. Compilou aqui, já está em todas.',
        ),
        'mpicc pi.c -o pi',
        tem('pi'),
      ),
      P(
        diz('Escrever um trabalho'),
        diz(
          'Em um cluster de verdade ninguém fica esperando: você deixa o pedido na fila. As linhas #SBATCH dizem o que ele precisa.',
        ),
        'nano pi.sbatch',
        tem('pi.sbatch'),
        { exemplo: SBATCH },
      ),
      P(diz('Pôr na fila'), diz('Olhe os workers acenderem.'), 'sbatch pi.sbatch', v.sbatch),
      P(diz('Espiar a fila'), diz('R é de rodando. PD seria esperando vaga.'), 'squeue', v.squeue),
      P(
        diz('Ler o resultado'),
        diz('A saída foi para um arquivo, porque ninguém estava olhando.'),
        'cat pi.out',
        fez(s, /cat .*pi\.out/),
      ),
      P(
        diz('Preparar a medição'),
        diz('O mesmo cálculo com 1, 2, 4, 8, 16 e 32 processos.'),
        'nano medir.sh',
        tem('medir.sh'),
        { exemplo: MEDIR },
      ),
      P(
        diz('Medir'),
        diz('Estes são os tempos que o grupo mediu no cluster de verdade.'),
        'bash medir.sh',
        feito >= 6,
      ),
      P(
        diz('Ver a curva'),
        diz(
          'Até 16 quase dobra a cada passo. De 16 para 32 ganha pouco: os núcleos acabaram, e agora dois processos dividem o mesmo.',
        ),
        null,
        v.painel,
        { painel: true },
      ),
      P(
        diz('Medir a rede'),
        diz(
          'Na mesma máquina, a ida e volta de uma mensagem leva 0,25 microssegundo. Compile o teste e compare com duas máquinas.',
        ),
        'mpicc pingpong.c -o pingpong && srun -N 1 -n 2 ./pingpong && srun -N 2 -n 2 ./pingpong',
        v.ping1 && v.ping2,
      ),
    ];
  }
  if (missao.id === 'cl2') {
    const k = cl.k3s;
    const alvo = `http://${S.ipDe(s)}:30080`;
    const d = k?.deps.site;
    return [
      conferir,
      P(
        diz('Instalar o Kubernetes no master'),
        diz('O k3s é o Kubernetes em um arquivo só, muito usado em homelab.'),
        'curl -sfL https://get.k3s.io | sh -',
        !!k,
      ),
      P(
        diz('Pegar a senha do cluster'),
        diz('Quem quiser entrar no cluster precisa dela. Aqui ela fica guardada em uma variável.'),
        `TOKEN=$(sudo cat ${ARQ_TOKEN})`,
        !!s.vars.TOKEN || k?.nos.length > 1,
      ),
      P(
        diz('Juntar os workers'),
        diz('O mesmo instalador, agora dizendo onde está o master e qual é a senha.'),
        'pdsh -w c[1-4] "curl -sfL https://get.k3s.io | K3S_URL=https://master:6443 K3S_TOKEN=$TOKEN sh -"',
        k?.nos.length > 4,
      ),
      P(
        diz('Ver as cinco máquinas'),
        diz('Todas devem estar Ready.'),
        'sudo kubectl get nodes',
        v.knodes && k?.nos.length > 4,
      ),
      P(
        diz('Descrever o site'),
        diz(
          'O Deployment pede três cópias. O Service dá um endereço único para elas. Você diz o que quer, não como fazer.',
        ),
        'nano site.yaml',
        tem('site.yaml'),
        { exemplo: deploy() },
      ),
      P(
        diz('Aplicar'),
        diz('Ele lê o pedido e começa a cumprir.'),
        'sudo kubectl apply -f site.yaml',
        !!d,
      ),
      P(
        diz('Ver onde foram parar'),
        diz('Cada cópia é um pod. Repare na coluna NODE: ele espalhou sozinho.'),
        'sudo kubectl get pods -o wide',
        v.kpods >= 3,
      ),
      P(
        diz('Abrir o site'),
        diz('Recarregue algumas vezes: o Hostname muda, porque cada pedido cai em uma cópia.'),
        alvo.replace('http://', ''),
        v.site,
        { url: alvo },
      ),
      P(
        diz('Desligar uma máquina'),
        diz('Agora o teste de verdade. Derrube um worker que tem uma cópia do site.'),
        `ssh ${k?.pods.find(p => p.dep === 'site' && p.no !== 'master' && !p.fim)?.no ?? 'c1'} sudo poweroff`,
        (k && Object.keys(cl.nos).some(n => !cl.nos[n].on)) || v.kmorreu,
      ),
      P(
        diz('Ver o conserto automático'),
        diz(
          'A cópia que estava lá aparece como Terminating, e outra já nasceu em uma máquina viva. Aqui é na hora. De verdade, ele espera uns 5 minutos para ter certeza.',
        ),
        'sudo kubectl get pods -o wide',
        v.kmorreu,
      ),
      P(
        diz('Abrir o site de novo'),
        diz('Continua no ar, com uma máquina a menos.'),
        alvo.replace('http://', ''),
        v.kdepois,
        { url: alvo },
      ),
      P(
        diz('Aguentar mais gente'),
        diz('Seis cópias em vez de três, com uma linha.'),
        'sudo kubectl scale deployment site --replicas=6',
        d?.replicas >= 6,
      ),
      P(diz('Ver o mapa'), diz('O Painel mostra as cópias em cada máquina.'), null, v.painel, {
        painel: true,
      }),
    ];
  }
  if (missao.id === 'cl3') {
    const g = 'modelos/qwen3-32b-q4_k_m.gguf';
    const p8 = 'modelos/llama-3.1-8b-q4_k_m.gguf';
    const rpc = '--rpc c1:50052,c2:50052,c3:50052,c4:50052';
    return [
      conferir,
      P(
        diz('Ver os modelos'),
        diz('Cada mini PC tem 16 GB, e uns 12 livres. Compare com o tamanho dos arquivos.'),
        'ls -lh modelos',
        fez(s, /ls .*modelos/),
      ),
      P(
        diz('Tentar em uma máquina só'),
        diz('Vai dar erro, e é para dar: o modelo pede 21,9 GB.'),
        diz`llama-cli -m ${g} -p "Quem é você?"`,
        v.naoCoube || v['dividida-m32'],
      ),
      P(
        diz('Emprestar a memória dos workers'),
        diz(
          'O ggml-rpc-server deixa outra máquina usar a memória e o processador desta. É um recurso experimental do llama.cpp e não tem senha: só em rede isolada.',
        ),
        'pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"',
        cl.rpc.length >= 4,
      ),
      P(
        diz('Rodar dividido'),
        diz('Cada máquina guarda um quinto do modelo. Os workers acendem enquanto ele escreve.'),
        diz`llama-cli -m ${g} ${rpc} -p "Quem é você?"`,
        v['dividida-m32'],
      ),
      P(
        diz('Rodar o modelo pequeno sozinho'),
        diz('O de 8B cabe em uma máquina. Guarde a velocidade.'),
        diz`llama-cli -m ${p8} -p "Quem é você?"`,
        v['sozinha-m8'],
      ),
      P(
        diz('Rodar o pequeno dividido'),
        diz('Agora em cinco máquinas. Ficou mais rápido?'),
        diz`llama-cli -m ${p8} ${rpc} -p "Quem é você?"`,
        v['dividida-m8'],
      ),
      P(
        diz('Ver a divisão'),
        diz(
          'Dividir faz caber, não faz correr: uma máquina trabalha por vez, e ainda há o vaivém pela rede.',
        ),
        null,
        v.painel,
        { painel: true },
      ),
    ];
  }
  if (missao.id === 'cl4') {
    return [
      P(
        diz('Ver a placa'),
        diz(
          'O CUDA é a forma de programar placas da NVIDIA. A versão dele aparece no canto do nvidia-smi.',
        ),
        'nvidia-smi',
        v.smi,
      ),
      P(
        diz('Ler o programa'),
        diz(
          'O NumPy faz contas com matrizes no processador. O CuPy tem os mesmos nomes, só que na placa.',
        ),
        'cat gpu.py',
        fez(s, /cat .*gpu\.py/),
      ),
      P(
        diz('Medir'),
        diz(
          'Na matriz pequena o processador ganha: a conta acaba antes de a cópia compensar. Na grande, a placa dispara.',
        ),
        'python3 gpu.py',
        fez(s, /python3? .*gpu\.py/),
      ),
      P(
        diz('Tirar a espera'),
        diz('Este sed apaga as linhas que esperam a placa terminar. Rode de novo depois.'),
        "sed '/synchronize/d' gpu.py > errado.py",
        tem('errado.py'),
      ),
      P(
        diz('Medir errado'),
        diz(
          'O tempo da GPU ficou quase zero, e é mentira: o programa só deixou o pedido e seguiu em frente.',
        ),
        'python3 errado.py',
        fez(s, /python3? .*errado\.py/),
      ),
      P(
        diz('Acelerar um laço'),
        diz(
          'O Numba traduz uma função do Python para código de máquina. A primeira chamada paga a tradução.',
        ),
        'python3 laco.py',
        fez(s, /python3? .*laco\.py/),
      ),
    ];
  }
  const lotes = cl.lotes;
  const serve = cl.servindo.length > 0;
  return [
    P(
      diz('Ver a placa'),
      diz('Cada um dos dois servidores tem uma RTX 3090, de 24 GB.'),
      'nvidia-smi',
      v.smi,
    ),
    P(
      diz('Tentar em um servidor só'),
      diz('Este modelo, em 8 bits, pede uns 34 GB. Vai faltar memória.'),
      `vllm serve ${FP8}`,
      v.vcheio || serve,
    ),
    P(
      diz('Começar o Ray'),
      diz(
        'O Ray junta máquinas e entrega tarefas de Python para elas. O vLLM usa ele para falar com a outra placa.',
      ),
      'ray start --head --port=6379',
      cl.ray.length > 0,
    ),
    P(
      diz('Juntar o segundo servidor'),
      diz('Ele entra pelo endereço do primeiro.'),
      'ssh gpu2 ray start --address=gpu1:6379',
      cl.ray.length > 1,
    ),
    P(diz('Conferir'), diz('Devem aparecer duas GPUs.'), 'ray status', v.ray > 1),
    P(
      diz('Servir o modelo dividido'),
      diz('pipeline-parallel-size 2: metade das camadas em cada servidor.'),
      `vllm serve ${FP8} --pipeline-parallel-size 2 --distributed-executor-backend ray &`,
      serve,
    ),
    P(
      diz('Chamar a API'),
      diz(
        'É o mesmo formato da API da OpenAI. Um programa que já usa essa API só troca o endereço.',
      ),
      'curl localhost:8000/v1/models',
      fez(s, /curl .*8000/),
    ),
    P(
      diz('Medir com uma pessoa'),
      diz('Uma conversa por vez.'),
      `vllm bench serve --model ${FP8} --max-concurrency 1`,
      !!lotes[1],
    ),
    P(
      diz('Medir com 32 pessoas'),
      diz(
        'O vLLM junta as conversas em um lote só. Cada uma fica um pouco mais lenta, e o total sobe muito.',
      ),
      `vllm bench serve --model ${FP8} --max-concurrency 32`,
      Object.keys(lotes).some(n => n >= 16),
    ),
  ];
}

const CLUSTER_RUIM = { pecas: PC, host: 'master', cluster: true, nos: NOS };

const binario = s => {
  const p = S.casa(s) + '/pi';
  s.arquivos[p] = 'ELF pi\n';
  s.perm[p] = '755';
};

const rodouEm = (s, n) =>
  s.cluster.nos[n].on && estadoNo(s, n) === 'idle' && s.servicos.slurmctld?.on;

export const CONSERTOS_CLUSTER = [
  {
    id: 'cl-caiu',
    nome: diz('Um worker sumiu'),
    nivel: diz('Fácil'),
    resumo: diz('Os trabalhos de 32 processos não saem mais da fila. Os menores funcionam.'),
    preparar(s) {
      base(s);
      binario(s);
      s.cluster.nos.c3.on = false;
    },
    ok: s => NOS.every(n => rodouEm(s, n)),
    pistas: [
      diz('Pergunte ao Slurm como estão os workers: `sinfo`'),
      diz('O asterisco em down* diz que o worker não responde. Qual é, e por quê? `sinfo -R`'),
      diz('Ele está vivo na rede? `ping -c 3 c3`'),
      diz(
        'Está desligado. Dá para ligar sem levantar da cadeira, com um sinal pela rede: `sudo etherwake c3`',
      ),
    ],
    receita: ['sudo etherwake c3', 'sinfo'],
    licao: diz(
      'Com ReturnToService=1, o worker que volta entra na fila sozinho. Os outros três nem perceberam a falta dele.',
    ),
  },
  {
    id: 'cl-hora',
    nome: diz('A credencial vencida'),
    nivel: diz('Médio'),
    resumo: diz('O sinfo diz que está tudo livre, mas todo trabalho que cai no c2 falha na hora.'),
    preparar(s) {
      base(s);
      binario(s);
      s.cluster.nos.c2.relogio = 5400;
    },
    ok: s => NOS.every(n => !s.cluster.nos[n].relogio && s.cluster.nos[n].on),
    pistas: [
      diz('Repita o erro: `srun -N 4 hostname`'),
      diz(
        'Credencial vencida sem ninguém ter mexido em senha? Ela vale por poucos minutos. Compare os relógios: `pdsh -w c[1-4] date`',
      ),
      diz(
        'O c2 está uma hora e meia atrasado. Quem acerta a hora é o chrony: `pdsh -w c2 chronyc tracking`',
      ),
      diz('Mande acertar de uma vez: `pdsh -w c2 sudo chronyc makestep`'),
    ],
    receita: ['pdsh -w c2 sudo chronyc makestep', 'srun -N 4 hostname'],
    licao: diz(
      'Em um cluster, relógio é segurança. O munge assina cada pedido com a hora, para ninguém reaproveitar um antigo.',
    ),
  },
  {
    id: 'cl-nfs',
    nome: diz('O arquivo que só existe no master'),
    nivel: diz('Médio'),
    resumo: diz(
      'O programa está lá, compilado e testado. Mesmo assim, o c4 jura que ele não existe.',
    ),
    preparar(s) {
      base(s);
      binario(s);
      s.cluster.nos.c4.nfs = false;
    },
    ok: s => NOS.every(n => s.cluster.nos[n].nfs && s.cluster.nos[n].on),
    pistas: [
      diz('Repita o erro: `srun -n 16 ./pi`'),
      diz('O que o c4 enxerga na pasta pessoal? Compare: `pdsh -w c[1-4] ls`'),
      diz(
        'As pastas vêm do master pela rede. Veja quem está com elas: `pdsh -w c[1-4] df -h /home`',
      ),
      diz('Falta montar no c4: `pdsh -w c4 sudo mount -a`'),
    ],
    receita: ['pdsh -w c4 sudo mount -a', 'srun -n 16 ./pi'],
    licao: diz(
      'Os workers não têm disco: tudo o que eles usam vem do master por NFS. Se o worker liga antes de o master estar pronto, a pasta não monta.',
    ),
  },
  {
    id: 'cl-conf',
    nome: diz('Núcleos que não existem'),
    nivel: diz('Difícil'),
    resumo: diz(
      'Alguém ajustou o slurm.conf para “aproveitar melhor as máquinas”. Agora nenhum trabalho roda.',
    ),
    preparar(s) {
      base(s, {
        conf: SLURM.replace('CPUs=8', 'CPUs=16').replace('CoresPerSocket=4', 'CoresPerSocket=8'),
      });
      binario(s);
      s.cluster.conf = lerConf(s.arquivos[CONF]);
      for (const n of NOS) estadoNo(s, n);
    },
    ok: s => NOS.every(n => rodouEm(s, n)),
    pistas: [
      diz('Como estão os workers? `sinfo` e depois `sinfo -R`'),
      diz(
        'Low socket*core*thread count: o worker tem menos núcleos do que foi prometido. Quantos tem de verdade? `pdsh -w c1 lscpu`',
      ),
      diz`E quanto o arquivo diz? \`grep NodeName ${CONF}\``,
      diz`Corrija para CPUs=8 e CoresPerSocket=4 com \`sudo nano ${CONF}\`, e mande reler: \`sudo scontrol reconfigure\``,
      diz(
        'O Slurm não confia de novo sozinho. Libere os workers: `sudo scontrol update nodename=c[1-4] state=resume`',
      ),
    ],
    receita: [
      `sudo sed -i 's/CPUs=16/CPUs=8/; s/CoresPerSocket=8/CoresPerSocket=4/' ${CONF}`,
      'sudo scontrol reconfigure',
      'sudo scontrol update nodename=c[1-4] state=resume',
    ],
    licao: diz(
      'drain é proposital: o Slurm tira da fila uma máquina em que não confia e espera uma pessoa decidir.',
    ),
  },
  {
    id: 'k-loop',
    nome: diz('A aplicação que reinicia sem parar'),
    nivel: diz('Médio'),
    resumo: diz(
      'O site novo foi publicado no Kubernetes e nunca abriu. A contagem de RESTARTS só sobe.',
    ),
    k3s: true,
    preparar(s) {
      base(s, { k3s: true });
      s.arquivos[S.casa(s) + '/site.yaml'] = deploy({ args: '--porta=8080', alvo: 8080 });
    },
    antes: ['sudo kubectl apply -f site.yaml'],
    ok: s => S.acessar(s, S.ipDe(s) + ':30080').status === 200,
    pistas: [
      diz('Veja o estado das cópias: `sudo kubectl get pods`'),
      diz(
        'CrashLoopBackOff: ele liga, cai e o Kubernetes tenta de novo, esperando cada vez mais. O que ele disse antes de cair? `sudo kubectl logs deploy/site`',
      ),
      diz('A opção -porta não existe. A mensagem mostra o nome certo.'),
      diz(
        'Troque --porta por --port no arquivo e aplique: `nano site.yaml` e depois `sudo kubectl apply -f site.yaml`',
      ),
    ],
    receita: ["sed -i 's/--porta=/--port=/' site.yaml", 'sudo kubectl apply -f site.yaml'],
    licao: diz(
      'CrashLoopBackOff não é o defeito, é a reação a ele. O motivo está quase sempre no kubectl logs.',
    ),
  },
  {
    id: 'k-oom',
    nome: diz('Morto por falta de memória'),
    nivel: diz('Difícil'),
    resumo: diz(
      'O painel da empresa cai segundos depois de ligar, e o log não mostra erro nenhum.',
    ),
    k3s: true,
    preparar(s) {
      base(s, { k3s: true });
      s.arquivos[S.casa(s) + '/painel.yaml'] = deploy({
        nome: 'painel',
        replicas: 1,
        imagem: 'grafana/grafana',
        limite: '64Mi',
        alvo: 3000,
        porta: 30300,
      });
    },
    antes: ['sudo kubectl apply -f painel.yaml'],
    ok: s => S.acessar(s, S.ipDe(s) + ':30300').status === 200,
    pistas: [
      diz('Veja o estado: `sudo kubectl get pods`'),
      diz(
        'OOMKilled: o Linux matou o programa por passar do limite de memória. Qual é o limite? `sudo kubectl describe pod painel`',
      ),
      diz(
        'Compare o limite com o uso no pico. As máquinas têm memória livre? `sudo kubectl top nodes`',
      ),
      diz('Suba o limite para 256Mi em painel.yaml e aplique: `sudo kubectl apply -f painel.yaml`'),
    ],
    receita: ["sed -i 's/64Mi/256Mi/' painel.yaml", 'sudo kubectl apply -f painel.yaml'],
    licao: diz(
      'O limite protege os vizinhos de um programa que cresce sem parar. Curto demais, ele derruba quem está saudável. Meça antes de escolher.',
    ),
  },
].map(x => ({ ...CLUSTER_RUIM, ...x }));
