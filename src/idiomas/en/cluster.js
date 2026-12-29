// Inglês de src/cluster/. À esquerda, o português como está no código.
export default {
  [`// Soma a área embaixo de 4 / (1 + x²), entre 0 e 1. O resultado é pi.
#include <mpi.h>
#include <stdio.h>

int main(int argc, char **argv) {
    const long fatias = 10000000000L;
    int eu, todos;
    MPI_Init(&argc, &argv);
    MPI_Comm_rank(MPI_COMM_WORLD, &eu);     // qual processo eu sou
    MPI_Comm_size(MPI_COMM_WORLD, &todos);  // quantos somos

    double inicio = MPI_Wtime(), minha = 0, pi = 0;
    for (long i = eu; i < fatias; i += todos) {  // cada um pega uma fatia a cada "todos"
        double x = (i + 0.5) / fatias;
        minha += 4 / (1 + x * x);
    }
    // a unica conversa pela rede: juntar as somas no processo 0
    MPI_Reduce(&minha, &pi, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    if (eu == 0) printf("processos: %d\\npi = %.14f\\ntempo: %.4f s\\n", todos, pi / fatias, MPI_Wtime() - inicio);
    MPI_Finalize();
}
`]: `// Adds up the area under 4 / (1 + x²), between 0 and 1. The result is pi.
#include <mpi.h>
#include <stdio.h>

int main(int argc, char **argv) {
    const long fatias = 10000000000L;
    int eu, todos;
    MPI_Init(&argc, &argv);
    MPI_Comm_rank(MPI_COMM_WORLD, &eu);     // which process I am
    MPI_Comm_size(MPI_COMM_WORLD, &todos);  // how many of us there are

    double inicio = MPI_Wtime(), minha = 0, pi = 0;
    for (long i = eu; i < fatias; i += todos) {  // each one takes one slice out of every "todos"
        double x = (i + 0.5) / fatias;
        minha += 4 / (1 + x * x);
    }
    // the only talk over the network: joining the sums in process 0
    MPI_Reduce(&minha, &pi, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    if (eu == 0) printf("processes: %d\\npi = %.14f\\ntime: %.4f s\\n", todos, pi / fatias, MPI_Wtime() - inicio);
    MPI_Finalize();
}
`,
  [`// Dois processos jogam uma mensagem um para o outro e medem o tempo de ida e volta.
#include <mpi.h>
// (versao curta do simulador)
`]: `// Two processes throw a message back and forth and time the round trip.
#include <mpi.h>
// (short version for the simulator)
`,
  'Esse comando é de um cluster. Ele funciona na trilha Cluster.':
    'That command is for a cluster. It works in the Cluster track.',
  'O SELinux é da família do Red Hat.': 'SELinux belongs to the Red Hat family.',
  'Ele vem no ohpc-base, do OpenHPC.': 'It comes with ohpc-base, from OpenHPC.',
  'Diga em quais máquinas e o quê: pdsh -w c[1-4] uptime':
    'Say which machines and what to run: pdsh -w c[1-4] uptime',
  'As máquinas daqui são {0}.': 'The machines here are {0}.',
  'Ela não responde na rede. Está ligada?': "It doesn't answer on the network. Is it on?",
  'Linux {0}, sistema carregado pela rede': 'Linux {0}, system loaded over the network',
  'Agora você está no {0}. Volte com exit.': "You're now on {0}. Go back with exit.",
  'O cabo está solto ou a máquina está desligada.': 'The cable is loose or the machine is off.',
  'Exemplo: sudo etherwake c3': 'Example: sudo etherwake c3',
  'O {0} recebeu o sinal, pegou o endereço e carregou o sistema pela rede. Confira: ping -c 3 {1}':
    '{0} got the signal, picked up its address and loaded the system over the network. Check: ping -c 3 {1}',
  'Os módulos moram na pasta compartilhada /opt/ohpc/pub.':
    'The modules live in the shared folder /opt/ohpc/pub.',
  'Faltam o compilador e o MPI do OpenHPC: sudo dnf -y install gnu15-compilers-ohpc openmpi5-pmix-gnu15-ohpc':
    'The OpenHPC compiler and MPI are missing: sudo dnf -y install gnu15-compilers-ohpc openmpi5-pmix-gnu15-ohpc',
  'Exemplo: mpicc pi.c -o pi': 'Example: mpicc pi.c -o pi',
  'gcc: este programa está fora do simulador': "gcc: this program isn't in the simulator",
  'Aqui dá para compilar pi.c e pingpong.c.': 'Here you can compile pi.c and pingpong.c.',
  'mpirun: neste cluster quem espalha os processos é o Slurm':
    'mpirun: in this cluster, Slurm is what spreads out the processes',
  'Use srun -n 4 ./pi. Ele escolhe os workers e respeita a fila.':
    'Use srun -n 4 ./pi. It picks the workers and respects the queue.',
  'Veja o número com squeue.': 'See the number with squeue.',
  'Diga o arquivo do trabalho: sbatch pi.sbatch': 'Give the job file: sbatch pi.sbatch',
  'Comece o arquivo com #!/bin/bash': 'Start the file with #!/bin/bash',
  'O cluster inteiro tem {0} workers e {1} threads.':
    'The whole cluster has {0} workers and {1} threads.',
  'Ele roda sozinho, e a saída vai para {0}. Acompanhe com squeue.':
    'It runs on its own, and the output goes to {0}. Follow it with squeue.',
  'Ele ficou na fila: não há worker livre. Veja com squeue e sinfo.':
    "It's waiting in the queue: no worker is free. Check with squeue and sinfo.",
  'Exemplo: srun -N 4 hostname': 'Example: srun -N 4 hostname',
  'São {0} workers com {1} threads cada.': 'There are {0} workers with {1} threads each.',
  'Não há worker livre o bastante. Veja o estado deles com sinfo, e o motivo com sinfo -R.':
    "There aren't enough free workers. See their state with sinfo, and the reason with sinfo -R.",
  'O Slurm reservou o {0} para você. Volte com exit.':
    'Slurm reserved {0} for you. Go back with exit.',
  'A configuração nova está valendo. Um nó marcado como drain continua assim até você liberar com scontrol update.':
    'The new configuration is in effect. A node marked as drain stays that way until you release it with scontrol update.',
  'Exemplo: sudo scontrol update nodename=c1 state=resume':
    'Example: sudo scontrol update nodename=c1 state=resume',
  manutencao: 'maintenance',
  'Aqui funcionam show node, update e reconfigure.':
    'What works here: show node, update and reconfigure.',
  'O worker precisa saber onde está o master: K3S_URL=https://master:6443':
    'The worker needs to know where the master is: K3S_URL=https://master:6443',
  'A senha do cluster está no master, em ': 'The cluster password is on the master, in ',
  'ggml-rpc-server: este aqui é o master': 'ggml-rpc-server: this one is the master',
  'Ligue nos workers: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"':
    'Start it on the workers: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"',
  'Assim ele só atende o próprio worker. Use -H 0.0.0.0 para o master alcançar.':
    'This way it only serves the worker itself. Use -H 0.0.0.0 so the master can reach it.',
  'O aviso é sério: ele não pede senha. Só faça isso em uma rede isolada, como a deste cluster.':
    "The warning is serious: it doesn't ask for a password. Only use it on an isolated network, like this cluster's.",
  'cuida da imagem e do cadastro dos workers': "manages the workers' image and registration",
  'configura as placas de rede no Rocky': 'sets up network cards on Rocky',
  'liga e desliga o SELinux até reiniciar': 'turns SELinux on and off until a restart',
  'liga uma máquina pelo MAC': 'turns on a machine by its MAC',
  'roda um comando em várias máquinas': 'runs a command on several machines',
  'mostra os workers. -R diz o motivo de um estar fora':
    'shows the workers. -R tells why one is out',
  'mostra a fila': 'shows the queue',
  'roda agora nos workers. -n processos, -N máquinas':
    'runs now on the workers. -n processes, -N machines',
  'põe um trabalho na fila': 'puts a job in the queue',
  'tira um trabalho da fila': 'takes a job out of the queue',
  'muda e mostra a configuração': 'changes and shows the configuration',
  'compila um programa em C com MPI': 'compiles a C program with MPI',
  'escolhe versões de programas': 'picks program versions',
  'acerta o relógio': 'sets the clock',
  'liga uma máquina pela rede': 'turns on a machine over the network',
  'comanda o Kubernetes': 'controls Kubernetes',
  'empresta a memória do worker para a IA': "lends the worker's memory to the AI",
  'conversa com um modelo, com ou sem --rpc': 'chats with a model, with or without --rpc',
  'llama-cli -m modelo.gguf -p "oi"': 'llama-cli -m model.gguf -p "hi"',
  'junta máquinas para programas em Python': 'joins machines for Python programs',
  'serve um modelo para muita gente': 'serves a model to lots of people',
  'vllm serve modelo': 'vllm serve model',
  'Um modelo repartido: eu caibo em vários computadores, mas não corro mais por isso.':
    "A model in pieces: I fit across several computers, but that doesn't make me any faster.",
  'Exemplo: llama-cli -m modelos/llama-3.1-8b-q4_k_m.gguf -p "oi"':
    'Example: llama-cli -m modelos/llama-3.1-8b-q4_k_m.gguf -p "hi"',
  'Veja os arquivos com: ls -lh modelos': 'See the files with: ls -lh modelos',
  'Nesse endereço não há um ggml-rpc-server ouvindo. Ligue com: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"':
    'There\'s no ggml-rpc-server listening at that address. Start it with: pdsh -w c[1-4] "ggml-rpc-server -H 0.0.0.0 -p 50052 &"',
  'O modelo pede {0} GB, e aqui há {1} GB livres{2}. {3}':
    'The model needs {0} GB, and there are {1} GB free here{2}. {3}',
  ' somando as máquinas': ' across all the machines',
  'Inclua mais workers.': 'Include more workers.',
  'Some a memória dos workers com --rpc.': "Add the workers' memory with --rpc.",
  '\nllama_perf_context_print: eval time = {0} ms / {1} runs ({2} tokens per second, estimado)':
    '\nllama_perf_context_print: eval time = {0} ms / {1} runs ({2} tokens per second, estimated)',
  'O texto é pronto e a velocidade é estimada: tamanho do modelo dividido pela velocidade da memória, mais o vaivém pela rede.':
    'The text is canned and the speed is estimated: model size divided by memory speed, plus the back-and-forth over the network.',
  'Neste laboratório o modelo baixado é {0}': 'In this lab, the downloaded model is {0}',
  'Confira a placa com nvidia-smi.': 'Check the card with nvidia-smi.',
  'Para usar a placa da outra máquina, as duas precisam estar no mesmo Ray: ray status. E o vLLM precisa de --distributed-executor-backend ray.':
    "To use the other machine's card, both machines must be in the same Ray: ray status. And vLLM needs --distributed-executor-backend ray.",
  'Este modelo pede uns {0} GB, e a placa tem {1}. Divida entre as duas máquinas.':
    'This model needs about {0} GB, and the card has {1}. Split it between the two machines.',
  'Ele segue ligado em segundo plano. Este terminal continua livre.':
    'It keeps running in the background. This terminal is still free.',
  'O servidor não está no ar. Ligue com vllm serve antes.':
    "The server isn't up. Start it with vllm serve first.",
  [`============ Serving Benchmark Result ============
Maximum request concurrency:       {0}
Output token throughput (tok/s):   {1}
Por conversa (tok/s):              {2}
==================================================`]:
    `============ Serving Benchmark Result ============
Maximum request concurrency:       {0}
Output token throughput (tok/s):   {1}
Per conversation (tok/s):          {2}
==================================================`,
  'Valores estimados. O que vale reparar é a proporção entre uma conversa e muitas.':
    'Estimated values. The thing to notice is the ratio between one conversation and many.',
  'Exemplo: vllm serve {0}': 'Example: vllm serve {0}',
  'Ray runtime: comece o Ray no servidor principal': 'Ray runtime: start Ray on the main server',
  'Volte com exit.': 'Go back with exit.',
  '(sem endereço)': '(no address)',
  'Ligue antes o Ray na primeira máquina, com ray start --head --port=6379.':
    'Start Ray on the first machine first, with ray start --head --port=6379.',
  'Ligue com: ray start --head --port=6379': 'Start it with: ray start --head --port=6379',
  'Aqui funcionam ray start, ray status e ray stop.':
    'What works here: ray start, ray status and ray stop.',
  '<!DOCTYPE html>\n<html><head><title>Grafana</title></head><body style="font-family:sans-serif;text-align:center;padding:15vh 20px"><h1>Grafana</h1><p>O painel está no ar.</p></body></html>\n':
    '<!DOCTYPE html>\n<html><head><title>Grafana</title></head><body style="font-family:sans-serif;text-align:center;padding:15vh 20px"><h1>Grafana</h1><p>The dashboard is up.</p></body></html>\n',
  'no matches for kind "{0}": o simulador conhece Deployment e Service':
    'no matches for kind "{0}": the simulator knows Deployment and Service',
  'O kubectl fala com o servidor pelo master. Volte com exit.':
    'kubectl talks to the server through the master. Go back with exit.',
  'O Kubernetes ainda não está instalado: curl -sfL https://get.k3s.io | sh -':
    "Kubernetes isn't installed yet: curl -sfL https://get.k3s.io | sh -",
  'No k3s, a chave do cluster é do administrador. Use sudo kubectl.':
    'In k3s, the cluster key belongs to the administrator. Use sudo kubectl.',
  'Confira o nome com: sudo kubectl get pods': 'Check the name with: sudo kubectl get pods',
  'Aqui existem nodes, pods, deployments e services.':
    'What exists here: nodes, pods, deployments and services.',
  'Exemplo: sudo kubectl apply -f site.yaml': 'Example: sudo kubectl apply -f site.yaml',
  'No YAML, cada nível tem dois espaços a mais, e Tab não vale.':
    "In YAML, each level is indented two more spaces, and Tab isn't allowed.",
  'Veja de novo com get pods: o Deployment já criou outro no lugar.':
    'Look again with get pods: the Deployment has already created another one in its place.',
  'Exemplo: sudo kubectl scale deployment site --replicas=6':
    'Example: sudo kubectl scale deployment site --replicas=6',
  'Ele nem chega a reclamar: foi morto de fora. O motivo está em: sudo kubectl describe pod ':
    "It doesn't even get to complain: it was killed from outside. The reason is in: sudo kubectl describe pod ",
  '\nUso no pico:  {0}Mi': '\nPeak usage:   {0}Mi',
  'Aqui funcionam get, apply, delete, scale, logs, describe, top, drain, uncordon e rollout.':
    'What works here: get, apply, delete, scale, logs, describe, top, drain, uncordon and rollout.',
  '{0}: error: faça isso no master': '{0}: error: run this on the master',
  livre: 'idle',
  trabalhando: 'working',
  'fora da fila': 'out of the queue',
  'não responde': 'not responding',
  '<figure style="background:#fff;border:1px solid var(--linha);max-width:680px"><svg viewBox="0 0 560 380" role="img" aria-label="Ganho de velocidade: {0}" font-size="14" fill="#3c4a60">{1}{2}<text x="285" y="375" text-anchor="middle">processos</text><polyline points="{3}" fill="none" stroke="#5a6779" stroke-width="2" stroke-dasharray="5 5"/><text x="{4}" y="{5}" text-anchor="end">se dobrasse sempre</text><polyline points="{6}" fill="none" stroke="#0d4a96" stroke-width="3"/>{7}</svg></figure>':
    '<figure style="background:#fff;border:1px solid var(--linha);max-width:680px"><svg viewBox="0 0 560 380" role="img" aria-label="Speedup: {0}" font-size="14" fill="#3c4a60">{1}{2}<text x="285" y="375" text-anchor="middle">processes</text><polyline points="{3}" fill="none" stroke="#5a6779" stroke-width="2" stroke-dasharray="5 5"/><text x="{4}" y="{5}" text-anchor="end">if it always doubled</text><polyline points="{6}" fill="none" stroke="#0d4a96" stroke-width="3"/>{7}</svg></figure>',
  '{0} processos, {1} vezes': '{0} processes, {1} times',
  'nenhuma cópia': 'no copies',
  '<div class="trilho"><i style="width:{0}%"></i></div>{1} GB do modelo':
    '<div class="trilho"><i style="width:{0}%"></i></div>{1} GB of the model',
  'sem parte': 'no part',
  '<div class="app"><div><h4>O cluster agora</h4><p>{0}</p></div><table><tr><th>Máquina</th><th>Estado</th>{1}{2}</tr>{3}</table>\n    {4}{5}</div>':
    '<div class="app"><div><h4>The cluster now</h4><p>{0}</p></div><table><tr><th>Machine</th><th>State</th>{1}{2}</tr>{3}</table>\n    {4}{5}</div>',
  '{0} dividido em {1} {2}.': '{0} split into {1} {2}.',
  parte: 'part',
  'Cada cópia do site e a máquina em que ela está.':
    "Each copy of the website and the machine it's on.",
  'Um master que manda e os workers que calculam.':
    'One master in charge and the workers that crunch the numbers.',
  '<th>Cópias</th>': '<th>Copies</th>',
  '<th>IA</th>': '<th>AI</th>',
  '<div><h4>Quanto cada processo ajuda</h4><p>{0}</p></div>{1}':
    '<div><h4>How much each process helps</h4><p>{0}</p></div>{1}',
  'Tempos medidos em um cluster de verdade.': 'Times measured on a real cluster.',
  'Os pontos fora de 1, 2, 4, 8, 16 e 32 são estimados.':
    'Points other than 1, 2, 4, 8, 16 and 32 are estimated.',
  '<table><tr><th>Conversas juntas</th><th>Total (tokens/s)</th><th>Cada uma</th></tr>{0}</table><p>Velocidades estimadas.</p>':
    '<table><tr><th>Conversations at once</th><th>Total (tokens/s)</th><th>Each one</th></tr>{0}</table><p>Estimated speeds.</p>',
  'Aqui o editor só abre no master. Saia com exit: a pasta pessoal é a mesma nos dois.':
    'Here the editor only opens on the master. Leave with exit: the home folder is the same on both.',
  '# aqui entram os workers (NodeName) e a fila (PartitionName)\n':
    '# the workers (NodeName) and the queue (PartitionName) go here\n',
  [`# os workers: quantos núcleos cada um tem de verdade
NodeName=c[1-4] CPUs=8 Sockets=1 CoresPerSocket=4 ThreadsPerCore=2 State=UNKNOWN

# a fila
PartitionName=normal Nodes=c[1-4] Default=YES MaxTime=1-00:00:00 State=UP
`]: `# the workers: how many cores each one really has
NodeName=c[1-4] CPUs=8 Sockets=1 CoresPerSocket=4 ThreadsPerCore=2 State=UNKNOWN

# the queue
PartitionName=normal Nodes=c[1-4] Default=YES MaxTime=1-00:00:00 State=UP
`,
  'No nodes or partition configured: slurm.conf precisa de NodeName e PartitionName':
    'No nodes or partition configured: slurm.conf needs NodeName and PartitionName',
  'O chefe da fila está parado. Veja o motivo com: systemctl status slurmctld':
    'The program that runs the queue is stopped. See why with: systemctl status slurmctld',
  'O Slurm ainda não foi instalado.': "Slurm isn't installed yet.",
  'A credencial do munge tem hora marcada. Compare os relógios: pdsh -w c[1-4] date':
    'The munge credential is time-sensitive. Compare the clocks: pdsh -w c[1-4] date',
  'O arquivo existe no master, mas o {0} não enxerga. Ele vem pela pasta compartilhada.':
    "The file exists on the master, but {0} can't see it. It comes through the shared folder.",
  'Compile antes: mpicc pi.c -o pi': 'Compile first: mpicc pi.c -o pi',
  'processos: {0}\npi = 3.14159265358979\ntempo: {1} s{2}':
    'processes: {0}\npi = 3.14159265358979\ntime: {1} s{2}',
  ' (estimado)': ' (estimated)',
  'pingpong: use exatamente 2 processos': 'pingpong: use exactly 2 processes',
  'de {0} para {1}\ntamanho   ida e volta (us)\n{2}':
    'from {0} to {1}\nsize       round trip (us)\n{2}',
  'Exemplo: sudo dnf config-manager --set-enabled crb':
    'Example: sudo dnf config-manager --set-enabled crb',
  'Esses pacotes são do OpenHPC. Some antes o repositório dele, com o ohpc-release.':
    'Those packages are from OpenHPC. Add its repository first, with ohpc-release.',
  'Esse é para os workers: instale dentro da imagem, com wwctl image exec.':
    'That one is for the workers: install it inside the image, with wwctl image exec.',
  'Aqui há: {0}.': 'Available here: {0}.',
  'Faltam peças que moram no repositório crb, desligado de fábrica: sudo dnf config-manager --set-enabled crb':
    'Some pieces live in the crb repository, which is off by default: sudo dnf config-manager --set-enabled crb',
  '(1024 bytes aleatorios)\n': '(1024 random bytes)\n',
  'A imagem é outro Linux, com a própria lista de programas. O repositório do OpenHPC precisa entrar nela também.':
    'The image is another Linux, with its own list of programs. The OpenHPC repository has to go into it too.',
  'Na imagem cabem: {0}.': 'What fits in the image: {0}.',
  'Falta instalar {0} na imagem.': "{0} isn't installed in the image yet.",
  'Dentro da imagem, aqui funcionam dnf install e systemctl enable.':
    'Inside the image, what works here is dnf install and systemctl enable.',
  'Falta instalar: sudo dnf -y install warewulf-ohpc':
    "It isn't installed yet: sudo dnf -y install warewulf-ohpc",
  'Neste objetivo a imagem dos workers já vem pronta. Para fazer essa parte, jogue Cluster do zero.':
    "In this goal the workers' image comes ready. To build that part yourself, play Cluster from scratch.",
  'Ligue antes: sudo systemctl enable --now warewulfd':
    'Turn it on first: sudo systemctl enable --now warewulfd',
  'O {0} ainda diz {1}, rede {2}. Ele precisa do endereço do master: 10.10.10.1, na rede 10.10.10.0.':
    "{0} still says {1}, network {2}. It needs the master's address: 10.10.10.1, on network 10.10.10.0.",
  'A placa de rede do cluster ainda não tem o endereço fixo.':
    "The cluster's network card doesn't have its fixed address yet.",
  [`127.0.0.1 localhost
# do Warewulf: nao edite daqui para baixo
10.10.10.1 {0} warewulf
{1}`]: `127.0.0.1 localhost
# from Warewulf: don't edit below this line
10.10.10.1 {0} warewulf
{1}`,
  'A imagem precisa ser feita para o Warewulf, com kernel dentro: docker://{0}':
    'The image must be made for Warewulf, with a kernel inside: docker://{0}',
  'Veja as que existem com sudo wwctl image list.':
    'See which ones exist with sudo wwctl image list.',
  'Aqui funcionam import, exec, build e list.': 'What works here: import, exec, build and list.',
  'Crie antes: sudo wwctl overlay create nodeconfig':
    'Create it first: sudo wwctl overlay create nodeconfig',
  'Aqui funcionam create, import, build e list.':
    'What works here: create, import, build and list.',
  'Aqui funcionam add, set e list.': 'What works here: add, set and list.',
  'Crie antes com wwctl overlay create.': 'Create it first with wwctl overlay create.',
  'Aqui funcionam add, list e delete.': 'What works here: add, list and delete.',
  'Neste laboratório os workers são c1, c2, c3 e c4.':
    'In this lab the workers are c1, c2, c3 and c4.',
  'Para refazer: sudo wwctl node delete {0}': 'To redo it: sudo wwctl node delete {0}',
  '(vazio)': '(empty)',
  'É o MAC que você anotou na BIOS.': "It's the MAC you wrote down from the BIOS.",
  'Cada worker tem o seu MAC.': 'Each worker has its own MAC.',
  'Neste laboratório o {0} usa {1}.': 'In this lab, {0} uses {1}.',
  'Aqui funcionam image, overlay, profile, node e configure.':
    'What works here: image, overlay, profile, node and configure.',
  'Use o MAC anotado na BIOS. O do c1 é {0}':
    'Use the MAC you wrote down from the BIOS. The one for c1 is {0}',
  'O sinal saiu, e ninguém acordou: nenhum worker tem o MAC {0}.':
    'The signal went out, and nobody woke up: no worker has the MAC {0}.',
  'O {0} já está ligado.': '{0} is already on.',
  '(tela do worker) {0}': '(worker screen) {0}',
  'Ele perguntou na rede e ninguém respondeu. O Warewulf ainda não está ligado e configurado.':
    "It asked on the network and nobody answered. Warewulf isn't turned on and configured yet.",
  'O firewall do master barrou o pedido: sudo systemctl disable --now firewalld':
    "The master's firewall blocked the request: sudo systemctl disable --now firewalld",
  'O master está no ar, mas não conhece esse MAC. Ele só responde para quem está cadastrado.':
    "The master is up, but it doesn't know this MAC. It only answers machines that are registered.",
  'Ele está cadastrado, mas o DHCP ainda não sabe. Atualize com: sudo wwctl configure --all':
    "It's registered, but DHCP doesn't know yet. Update it with: sudo wwctl configure --all",
  '{0}: {1} recebeu {2} e a imagem {3}': '{0}: {1} got {2} and the image {3}',
  '{0}: baixando o kernel e a imagem {1}': '{0}: downloading the kernel and the image {1}',
  '{0}: sistema no ar, direto da memória': '{0}: system up, straight from memory',
  'O {0} ligou, mas sem o slurmd: ele precisa do serviço ligado na imagem e da chave do munge no overlay.':
    '{0} turned on, but without slurmd: it needs the service enabled in the image and the munge key in the overlay.',
  'Neste objetivo a rede já vem configurada.': 'In this goal the network is already set up.',
  'Aqui funcionam nmcli device e nmcli con.': 'What works here: nmcli device and nmcli con.',
  'A placa ligada no switch é a {0}.': 'The card connected to the switch is {0}.',
  'Exemplo: sudo nmcli con mod {0} ipv4.method manual ipv4.addresses 10.10.10.1/24':
    'Example: sudo nmcli con mod {0} ipv4.method manual ipv4.addresses 10.10.10.1/24',
  'Neste laboratório o master é 10.10.10.1/24.': 'In this lab the master is 10.10.10.1/24.',
  'Guardado. Vale depois de: sudo nmcli con up {0}':
    'Saved. It takes effect after: sudo nmcli con up {0}',
  'Não há ninguém distribuindo endereços nessa rede. Dê um fixo, com nmcli con mod.':
    'Nobody is handing out addresses on that network. Set a fixed one, with nmcli con mod.',
  'Aqui funcionam show, mod e up.': 'What works here: show, mod and up.',
};
