// Inglês de src/linux/. À esquerda, o português como está no código.
export default {
  'Esse lugar pertence ao sistema. Coloque sudo na frente do comando para agir como administrador.':
    'This place belongs to the system. Put sudo in front of the command to act as administrator.',
  'O disco encheu. Veja quanto sobra com df -h e ache o que ocupa espaço com du.':
    "The disk is full. See how much is left with df -h and find what's taking up space with du.",
  'Confira o nome com ls. Maiúsculas e minúsculas contam.':
    'Check the name with ls. Upper and lower case matter.',
  'Isso é uma pasta. Para ver o que tem dentro, use ls.':
    "That's a folder. To see what's inside, use ls.",
  'Use ls para ver as pastas que existem aqui.': 'Use ls to see the folders that exist here.',
  'Termine o -exec com \\; assim: find . -name "*.log" -exec ls -l {} \\;':
    'End -exec with \\; like this: find . -name "*.log" -exec ls -l {} \\;',
  'Diga o nome da pasta: mkdir projetos': 'Give the folder a name: mkdir projetos',
  'Use mkdir -p para criar as pastas do meio também.':
    'Use mkdir -p to create the folders in between too.',
  'Para apagar uma pasta com tudo dentro, use rm -r. Não existe lixeira: apagou, acabou.':
    "To delete a folder with everything in it, use rm -r. There's no trash can: once deleted, it's gone.",
  'O simulador protege as pastas do sistema e a sua pasta pessoal. Num servidor de verdade, esse comando apagaria tudo.':
    'The simulator protects the system folders and your home folder. On a real server, this command would delete everything.',
  'Exemplo: {0} notas.txt copia.txt': 'Example: {0} notas.txt copia.txt',
  'Para copiar uma pasta com tudo dentro, use cp -r.':
    'To copy a folder with everything in it, use cp -r.',
  'Exemplo: rsync -av --delete /srv/dados/ /srv/copia/':
    'Example: rsync -av --delete /srv/dados/ /srv/copia/',
  'Para compactar: tar -czf copia.tar.gz pasta. Para abrir: tar -xzf copia.tar.gz':
    'To pack: tar -czf copia.tar.gz folder. To unpack: tar -xzf copia.tar.gz',
  'Exemplo: chmod +x script.sh ou chmod 644 pagina.html':
    'Example: chmod +x script.sh or chmod 644 pagina.html',
  'Use números, como 644, ou letras, como +x ou u+w.':
    'Use numbers, like 644, or letters, like +x or u+w.',
  'Exemplo: sudo chown -R $USER pasta': 'Example: sudo chown -R $USER folder',
  'Só o administrador muda o dono de um arquivo. Use sudo.':
    "Only the administrator can change a file's owner. Use sudo.",
  'O vim abre arquivos. Diga o nome de um, como vim notas.txt':
    'vim opens files. Give it a name, like vim notas.txt',
  'nano: diga o arquivo que quer editar': 'nano: say which file you want to edit',
  'Exemplo: nano notas.txt': 'Example: nano notas.txt',
  'Este simulador faz o espelhamento, que é o nível 1: --level=1':
    'This simulator does mirroring, which is level 1: --level=1',
  'O número em --raid-devices precisa bater com os discos que você listou.':
    'The number in --raid-devices has to match the drives you listed.',
  'Veja os nomes dos discos com lsblk.': 'See the disk names with lsblk.',
  'Esse é o disco do sistema. Use os outros dois.': "That's the system disk. Use the other two.",
  'Os dois discos agora aparecem como um só, o /dev/md0. O espaço é o de um disco: o outro guarda a cópia.':
    'The two drives now show up as one, /dev/md0. You get the space of one drive: the other keeps the copy.',
  'Degraded quer dizer que só um dos discos está segurando os dados. Se ele falhar agora, tudo se perde.':
    'Degraded means only one of the drives is holding the data. If it fails now, everything is lost.',
  'Para colocar um disco de volta: sudo mdadm --manage /dev/md0 --add /dev/sdc':
    'To put a drive back: sudo mdadm --manage /dev/md0 --add /dev/sdc',
  'Esse disco já faz parte do espelho.': 'This drive is already part of the mirror.',
  'O espelho está copiando os dados para o disco novo. Na vida real, 4 TB levam umas 6 horas. Confira com cat /proc/mdstat.':
    'The mirror is copying the data to the new drive. In real life, 4 TB takes about 6 hours. Check with cat /proc/mdstat.',
  'Exemplo: sudo mkfs.ext4 /dev/md0': 'Example: sudo mkfs.ext4 /dev/md0',
  'Veja os nomes com lsblk.': 'See the names with lsblk.',
  'Formatar apaga tudo. Esse disco está em uso, então confira com lsblk se é o certo.':
    "Formatting erases everything. This disk is in use, so check with lsblk that it's the right one.",
  'Exemplo: sudo mount /dev/md0 /mnt/dados': 'Example: sudo mount /dev/md0 /mnt/dados',
  'Confira a linha que você colocou em /etc/fstab.': 'Check the line you put in /etc/fstab.',
  'O disco ainda não tem sistema de arquivos. Formate com: sudo mkfs.ext4 {0}':
    "The disk doesn't have a file system yet. Format it with: sudo mkfs.ext4 {0}",
  'Crie a pasta antes: sudo mkdir -p {0}': 'Create the folder first: sudo mkdir -p {0}',
  'Exemplo: sudo umount /mnt/dados': 'Example: sudo umount /mnt/dados',
  'Alguém está usando essa pasta. Saia dela com cd, ou pare o contêiner que grava ali.':
    'Someone is using this folder. Leave it with cd, or stop the container that writes there.',
  'O watch de verdade repete isso a cada 2 segundos até você apertar Ctrl+C. Aqui ele mostra uma vez.':
    'The real watch repeats this every 2 seconds until you press Ctrl+C. Here it runs just once.',
  'Esta máquina não tem placa de vídeo NVIDIA.':
    "This machine doesn't have an NVIDIA graphics card.",
  'O driver está vendo a placa. A coluna da direita mostra a VRAM em uso e a total.':
    'The driver can see the card. The column on the right shows the VRAM in use and the total.',
  'Mede quantas contas o processador faz por segundo.':
    'Measures how many calculations the processor does per second.',
  'Com uma só thread você mede um núcleo. Para usar todos: sysbench cpu --threads={0} run':
    'With a single thread you measure one core. To use them all: sysbench cpu --threads={0} run',
  'AMD Radeon Graphics (integrada)': 'AMD Radeon Graphics (integrated)',
  'A placa de vídeo não entrou no teste, porque falta o driver.':
    "The graphics card wasn't part of the test, because its driver is missing.",
  'Os mais usados são apt update, apt upgrade, apt install e apt remove.':
    'The most used are apt update, apt upgrade, apt install and apt remove.',
  'Instalar programas muda o sistema inteiro, então precisa de sudo na frente.':
    'Installing programs changes the whole system, so it needs sudo in front.',
  'Falta a chave que prova que os pacotes são mesmo da NVIDIA, ou a linha do repositório não diz onde ela está.':
    "The key that proves the packages really come from NVIDIA is missing, or the repository line doesn't say where it is.",
  'E: faltou o nome do pacote': 'E: missing package name',
  'Exemplo: sudo apt install nginx': 'Example: sudo apt install nginx',
  'O snap é a loja do Ubuntu.': "snap is Ubuntu's store.",
  'Aqui o snap instala o comando da AWS: sudo snap install aws-cli --classic':
    'Here snap installs the AWS command: sudo snap install aws-cli --classic',
  'Neste simulador o snap só tem o aws-cli. O resto vem pelo apt.':
    'In this simulator snap only has aws-cli. Everything else comes from apt.',
  'Este programa precisa mexer nos seus arquivos. Se confia nele, acrescente --classic.':
    'This program needs to work with your files. If you trust it, add --classic.',
  'Para instalar programas, use apt install.': 'To install programs, use apt install.',
  'Esse atalho só existe no Ubuntu. Aqui: {0}': 'This shortcut only exists on Ubuntu. Here: {0}',
  'Placas AMD não precisam: o driver delas já vem no Linux.':
    "AMD cards don't need one: their driver already comes with Linux.",
  'Não há placa de vídeo NVIDIA nesta máquina.': "There's no NVIDIA graphics card in this machine.",
  'Os mais usados são dnf install, dnf remove e dnf upgrade.':
    'The most used are dnf install, dnf remove and dnf upgrade.',
  'Exemplo: sudo dnf install nginx': 'Example: sudo dnf install nginx',
  'O akmod compila o driver para o seu kernel. Espere uns 5 minutos na vida real, e depois reinicie: sudo reboot':
    'akmod compiles the driver for your kernel. Allow about 5 minutes in real life, and then restart: sudo reboot',
  'O pacman usa letras: -S instala, -Sy atualiza a lista, -R remove, -Ss procura.':
    'pacman uses letters: -S installs, -Sy updates the list, -R removes, -Ss searches.',
  'A Steam roda com o seu usuário comum, sem sudo.':
    'Steam runs as your regular user, without sudo.',
  'A placa de vídeo está sem driver. Instale com: {0}':
    'The graphics card has no driver. Install it with: {0}',
  'Abrindo o jogo...': 'Opening the game...',
  'O top de verdade fica atualizando na tela até você apertar q. A coluna %CPU passa de 100 quando o programa usa vários núcleos.':
    'The real top keeps updating the screen until you press q. The %CPU column goes over 100 when a program uses several cores.',
  'Pegue o número do processo na coluna PID do ps aux ou do top.':
    'Get the process number from the PID column in ps aux or top.',
  'Esse processo é de outro usuário. Use sudo.': 'This process belongs to another user. Use sudo.',
  'Coloque um comando depois: sudo whoami': 'Put a command after it: sudo whoami',
  'O cd faz parte do próprio terminal, então não funciona com sudo. Use sudo ls para ver a pasta.':
    "cd is part of the terminal itself, so it doesn't work with sudo. Use sudo ls to see the folder.",
  'O root não tem senha neste sistema. Use sudo -i.':
    'root has no password on this system. Use sudo -i.',
  'Agora você é o administrador: tudo o que digitar vale para o sistema inteiro. Volte com exit.':
    "You're the administrator now: everything you type affects the whole system. Go back with exit.",
  'O grupo nasce junto com o Docker. Instale antes.':
    'The group is created along with Docker. Install it first.',
  'O grupo novo vale a partir do próximo login. Para usar já neste terminal: newgrp docker':
    'The new group takes effect at your next login. To use it in this terminal right now: newgrp docker',
  'Entre no grupo antes: sudo usermod -aG docker $USER':
    'Join the group first: sudo usermod -aG docker $USER',
  'Você está direto na máquina, então não há para onde sair. Para desligar, use sudo poweroff.':
    "You're directly on the machine, so there's nowhere to exit to. To turn it off, use sudo poweroff.",
  '# min hora dia mês semana comando\n': '# min hour day month weekday command\n',
  'crontab -l mostra as tarefas e crontab -e abre no editor.':
    'crontab -l shows the tasks and crontab -e opens them in the editor.',
  'Cada linha tem cinco campos de horário e depois o comando. Todo dia às 3h: 0 3 * * * /caminho/script.sh':
    'Each line has five time fields and then the command. Every day at 3 am: 0 3 * * * /path/to/script.sh',
  'Exemplo: systemctl status ssh': 'Example: systemctl status ssh',
  'Serviços instalados: {0}.': 'Installed services: {0}.',
  'A linha mais importante é a última: ela diz por que o serviço não subiu.':
    "The most important line is the last one: it says why the service didn't start.",
  'Está parado e não liga sozinho. Para resolver os dois: sudo systemctl enable --now {0}':
    "It's stopped and doesn't start on its own. To fix both: sudo systemctl enable --now {0}",
  'O site continua no ar com a configuração antiga. Veja o erro com sudo nginx -t.':
    'The site is still up with the old configuration. See the error with sudo nginx -t.',
  'O motivo está no diário: journalctl -u {0}': 'The reason is in the log: journalctl -u {0}',
  'O número depois dos dois-pontos é a linha com problema. Às vezes o erro está no fim da linha anterior.':
    'The number after the colon is the line with the problem. Sometimes the mistake is at the end of the line before.',
  'O banco está parado. Veja com: systemctl status postgresql':
    'The database is stopped. Check with: systemctl status postgresql',
  'Fora do Docker, o banco confere quem você é no Linux. Entre como ele: sudo -u postgres psql':
    'Outside Docker, the database checks who you are on Linux. Log in as its user: sudo -u postgres psql',
  'Diga o usuário do banco: psql -U postgres': 'Say which database user: psql -U postgres',
  'O PostgreSQL cria só o usuário postgres. Entre como ele: sudo -u postgres psql':
    'PostgreSQL only creates the postgres user. Log in as it: sudo -u postgres psql',
  'O modo interativo ainda não está aqui. Mande o comando direto: sudo -u postgres psql -c "CREATE DATABASE loja;"':
    'Interactive mode isn\'t here yet. Send the command directly: sudo -u postgres psql -c "CREATE DATABASE loja;"',
  'ERROR:  comando fora do simulador': 'ERROR:  command not in the simulator',
  'Aqui funcionam CREATE DATABASE, DROP DATABASE, CREATE USER, GRANT e \\l.':
    'What works here: CREATE DATABASE, DROP DATABASE, CREATE USER, GRANT and \\l.',
  'Rode como o dono do banco: sudo -u postgres pg_dump nome':
    'Run it as the database owner: sudo -u postgres pg_dump name',
  'gpg: fora do simulador': 'gpg: not in the simulator',
  'Aqui ele só converte a chave de um repositório: gpg --dearmor -o arquivo':
    'Here it only converts a repository key: gpg --dearmor -o file',
  'A chave precisa chegar pelo |, vinda do curl.': 'The key has to come through the |, from curl.',
  'chave em formato binário\n': 'key in binary format\n',
  'uvx: fora do simulador': 'uvx: not in the simulator',
  'Aqui ele roda a tela de conversa: uvx --python 3.11 open-webui@latest serve':
    'Here it runs the chat page: uvx --python 3.11 open-webui@latest serve',
  'O {0} já usa a porta 8080.': '{0} is already using port 8080.',
  'No Linux de verdade ele prende o terminal até o Ctrl+C e some quando a máquina reinicia. Aqui foi para o fundo. Para parar: pkill open-webui':
    'On real Linux it holds the terminal until Ctrl+C and is gone when the machine restarts. Here it went to the background. To stop it: pkill open-webui',
  'Esse usuário ainda não existe no Samba. Crie com: sudo smbpasswd -a {0}':
    "This user doesn't exist in Samba yet. Create it with: sudo smbpasswd -a {0}",
  'O usuário precisa existir no Linux antes.': 'The user has to exist in Linux first.',
  'O simulador digitou a senha por você. No Linux de verdade ela não aparece enquanto você escreve.':
    "The simulator typed the password for you. On real Linux it doesn't show while you type.",
  'Já existe um Ollama rodando em um contêiner. Use um ou outro.':
    "There's already an Ollama running in a container. Use one or the other.",
  'O Ollama virou um serviço: ele sobe sozinho sempre que a máquina liga.':
    'Ollama is now a service: it starts on its own whenever the machine turns on.',
  'Ele instalou, mas não encontrou uma placa de vídeo com driver ativo. Os modelos vão rodar no processador.':
    "It's installed, but it didn't find a graphics card with an active driver. The models will run on the processor.",
  'O Ollama está parado. Ligue com: brew services start ollama':
    'Ollama is stopped. Start it with: brew services start ollama',
  'O serviço está parado. Suba com sudo systemctl start ollama.':
    'The service is stopped. Start it with sudo systemctl start ollama.',
  'Nenhum modelo na memória agora. Converse com um deles e olhe de novo.':
    'No models in memory right now. Chat with one and look again.',
  'Tudo na GPU do chip, usando a memória unificada.':
    "All on the chip's GPU, using the unified memory.",
  'Tudo na placa de vídeo, que é o melhor caso.':
    'All on the graphics card, which is the best case.',
  'O contêiner não enxerga a GPU do Mac. Com o Ollama instalado direto no macOS, o mesmo modelo usa a GPU.':
    "The container can't see the Mac's GPU. With Ollama installed directly on macOS, the same model uses the GPU.",
  'Parte do modelo está fora da placa de vídeo, e isso deixa a resposta lenta.':
    'Part of the model is outside the graphics card, and that makes the answer slow.',
  'Modelos deste simulador: {0}.': 'Models in this simulator: {0}.',
  'O modelo tem {0} GB e o disco não tem esse espaço livre. Veja com df -h.':
    "The model is {0} GB and the disk doesn't have that much free space. Check with df -h.",
  'Aqui o download é acelerado. Numa internet de 300 Mbps, esses {0} GB levariam uns {1} minutos.':
    'Downloads are sped up here. On a 300 Mbps connection, these {0} GB would take about {1} minutes.',
  'Agora você está conversando com o modelo. Digite uma pergunta, ou /bye para sair.':
    "You're now chatting with the model. Type a question, or /bye to leave.",
  'No Ubuntu e no Debian o banco já nasce preparado.':
    'On Ubuntu and Debian the database comes ready to use.',
  'Exemplo: ping -c 3 8.8.8.8': 'Example: ping -c 3 8.8.8.8',
  'Para ver qual programa usa cada porta, coloque sudo na frente.':
    'To see which program uses each port, put sudo in front.',
  'Diga o endereço: curl localhost': 'Give it an address: curl localhost',
  'O simulador não acessa a internet. Aqui o curl fala com esta máquina e baixa os instaladores do Ollama, do uv e do Tailscale.':
    "The simulator doesn't access the internet. Here curl talks to this machine and downloads the installers for Ollama, uv and Tailscale.",
  'O nginx está parado. Veja por que com: systemctl status nginx':
    'nginx is stopped. See why with: systemctl status nginx',
  'Nada responde na porta 80. Falta instalar um servidor web, como o nginx.':
    'Nothing answers on port 80. You still need to install a web server, like nginx.',
  'O Ollama não está no ar.': "Ollama isn't running.",
  'Nenhum programa está escutando nessa porta. Veja as abertas com ss -tulpn.':
    'No program is listening on that port. See the open ones with ss -tulpn.',
  'O texto depois de -d precisa ser JSON, entre aspas simples por fora e duplas por dentro.':
    'The text after -d has to be JSON, with single quotes outside and double quotes inside.',
  'Veja os modelos baixados com ollama list.': 'See the downloaded models with ollama list.',
  'Esta é a mesma porta que um site ou aplicativo seu usaria para falar com o modelo.':
    'This is the same port your own site or app would use to talk to the model.',
  'Com "stream": false a resposta vem inteira, em um só JSON.':
    'With "stream": false the answer comes all at once, in a single JSON.',
  'O emulador só fala HTTPS: use https:// no começo.':
    'The emulator only speaks HTTPS: use https:// at the start.',
  'O certificado é do próprio emulador. Mostre-o ao curl: --cacert ~/.aws/emulator/9297/ca.pem':
    "The certificate is the emulator's own. Show it to curl: --cacert ~/.aws/emulator/9297/ca.pem",
  'Os serviços só atendem pedidos assinados. É isso que o comando aws faz por você.':
    'The services only answer signed requests. The aws command takes care of that for you.',
  'A função {0} deu erro. O motivo está no diário: aws logs tail /aws/lambda/{1}':
    'The function {0} failed. The reason is in the logs: aws logs tail /aws/lambda/{1}',
  'A porta {0} leva à porta {1} do contêiner {2}, e lá dentro ninguém atende nela. Compare com docker ps e docker logs {3}.':
    'Port {0} leads to port {1} of container {2}, and nothing in there answers on it. Compare with docker ps and docker logs {3}.',
  'Quem atende nessa porta é o {0}, que não fala HTTP.':
    "What answers on that port is {0}, which doesn't speak HTTP.",
  'O programa respondeu que quebrou. Veja o motivo com docker logs {0}':
    'The program answered that it broke. See why with docker logs {0}',
  'O nginx do contêiner não achou uma página que ele possa ler. Olhe por dentro: docker exec {0} ls -l /usr/share/nginx/html':
    "The container's nginx didn't find a page it can read. Look inside: docker exec {0} ls -l /usr/share/nginx/html",
  'O servidor web achou o arquivo, mas não tem permissão para ler. Confira com ls -l e veja o motivo em /var/log/nginx/error.log.':
    "The web server found the file, but it doesn't have permission to read it. Check with ls -l and see why in /var/log/nginx/error.log.",
  'O nginx está no ar, mas o programa para quem ele repassa o pedido não respondeu.':
    "nginx is up, but the program it passes the request to didn't answer.",
  'Você está dentro do servidor por SSH. Ligar o firewall sem liberar a porta 22 trancaria você do lado de fora. Antes: sudo ufw allow OpenSSH':
    "You're inside the server over SSH. Turning on the firewall without allowing port 22 would lock you out. First: sudo ufw allow OpenSSH",
  'Exemplos: ufw allow 80/tcp, ufw enable, ufw status':
    'Examples: ufw allow 80/tcp, ufw enable, ufw status',
  'Use o número da porta, como 80/tcp, ou um nome, como OpenSSH.':
    'Use the port number, like 80/tcp, or a name, like OpenSSH.',
  'Exemplo: sudo firewall-cmd --permanent --add-service=http':
    'Example: sudo firewall-cmd --permanent --add-service=http',
  'Com --permanent, a regra fica guardada mas só vale depois de: sudo firewall-cmd --reload':
    'With --permanent, the rule is saved but only takes effect after: sudo firewall-cmd --reload',
  'Sem --permanent, essa regra some quando o servidor reiniciar.':
    'Without --permanent, this rule disappears when the server restarts.',
  'O simulador tem uma máquina só. O ssh funciona do seu notebook para o servidor da nuvem.':
    'The simulator has only one machine. ssh works from your laptop to the cloud server.',
  [`-----BEGIN OPENSSH PRIVATE KEY-----
(chave de exemplo do simulador)
-----END OPENSSH PRIVATE KEY-----
`]: `-----BEGIN OPENSSH PRIVATE KEY-----
(sample key from the simulator)
-----END OPENSSH PRIVATE KEY-----
`,
  'A chave .pub pode ser entregue a qualquer servidor. A outra nunca sai da sua máquina.':
    'You can give the .pub key to any server. The other one never leaves your machine.',
  'Ligue com: sudo systemctl enable --now fail2ban':
    'Start it with: sudo systemctl enable --now fail2ban',
  'Exemplo: sudo truncate -s 0 arquivo.log esvazia sem apagar.':
    'Example: sudo truncate -s 0 arquivo.log empties it without deleting it.',
  'O -f ficaria mostrando linhas novas até você apertar Ctrl+C. Aqui ele mostra o fim do arquivo e para.':
    'With -f it would keep showing new lines until you press Ctrl+C. Here it shows the end of the file and stops.',
  'Exemplo: grep listen /etc/nginx/nginx.conf': 'Example: grep listen /etc/nginx/nginx.conf',
  'Exemplo: cut -d: -f1 /etc/passwd': 'Example: cut -d: -f1 /etc/passwd',
  "Exemplo: echo oi | tr 'a-z' 'A-Z'": "Example: echo hi | tr 'a-z' 'A-Z'",
  "Exemplo: sed 's/antigo/novo/' arquivo.txt": "Example: sed 's/old/new/' arquivo.txt",
  'O s precisa de três separadores: s/antigo/novo/': 'The s needs three separators: s/old/new/',
  "Exemplo: df -h | awk '{print $5}'": "Example: df -h | awk '{print $5}'",
  'Exemplo: diff antigo.txt novo.txt': 'Example: diff antigo.txt novo.txt',
  'Falta dizer a pasta. O ponto quer dizer "esta aqui": docker build -t meusite .':
    'The folder is missing. The dot means "this one": docker build -t meusite .',
  'O build procura um arquivo chamado Dockerfile em {0}.':
    'build looks for a file called Dockerfile in {0}.',
  'A primeira instrução precisa ser FROM, com a imagem de partida: FROM nginx':
    'The first instruction has to be FROM, with the image to start from: FROM nginx',
  'O {0} só enxerga o que está dentro de {1}. Confira o nome com ls.':
    "{0} only sees what's inside {1}. Check the name with ls.",
  'O RUN roda durante a construção, dentro da imagem. O erro está logo acima.':
    'RUN runs during the build, inside the image. The error is just above.',
  'As instruções mais usadas são FROM, WORKDIR, COPY, RUN, ENV, EXPOSE e CMD.':
    'The most used instructions are FROM, WORKDIR, COPY, RUN, ENV, EXPOSE and CMD.',
  'A imagem mudou, mas o contêiner que já existe continua com a versão antiga. Apague e crie de novo a partir de {0}.':
    'The image changed, but the container that already exists still has the old version. Delete it and create it again from {0}.',
  'Sem o -t, a imagem fica sem nome. O normal é docker build -t meusite .':
    'Without -t, the image has no name. The usual way is docker build -t meusite .',
  'O serviço está parado. Ligue com: sudo systemctl enable --now docker':
    'The service is stopped. Start it with: sudo systemctl enable --now docker',
  'Use sudo, ou entre no grupo do Docker com: sudo usermod -aG docker $USER e depois newgrp docker':
    'Use sudo, or join the Docker group with: sudo usermod -aG docker $USER and then newgrp docker',
  'Imagens deste simulador: {0}.': 'Images in this simulator: {0}.',
  'O disco encheu. Veja com docker system df e df -h.':
    'The disk is full. Check with docker system df and df -h.',
  'Já existe um contêiner com esse nome. Apague com: docker rm -f {0}':
    "There's already a container with that name. Delete it with: docker rm -f {0}",
  'Crie a rede antes: docker network create {0}':
    'Create the network first: docker network create {0}',
  'O --gpus é só para placas NVIDIA.': '--gpus is only for NVIDIA cards.',
  'O Docker ainda não conhece a placa. Instale o nvidia-container-toolkit, rode sudo nvidia-ctk runtime configure --runtime=docker e reinicie com sudo systemctl restart docker.':
    "Docker doesn't know about the card yet. Install nvidia-container-toolkit, run sudo nvidia-ctk runtime configure --runtime=docker and restart with sudo systemctl restart docker.",
  'Falta o driver da placa no servidor. O contêiner usa o driver de fora.':
    "The server is missing the card's driver. The container uses the driver from outside.",
  'Outro programa já usa a porta {0}. Descubra qual com sudo ss -tulpn e escolha outra, como -p 8080:{1}. Antes de tentar de novo: docker rm {2}':
    'Another program is already using port {0}. Find out which with sudo ss -tulpn and choose another port, like -p 8080:{1}. Before you try again: docker rm {2}',
  'O docker compose procura um arquivo compose.yaml na pasta em que você está.':
    "docker compose looks for a compose.yaml file in the folder you're in.",
  'No YAML, o que está dentro de um item fica com dois espaços a mais. Tab não vale.':
    "In YAML, what's inside an item is indented two more spaces. Tabs aren't allowed.",
  'O arquivo precisa de um bloco services: com pelo menos um serviço dentro.':
    'The file needs a services: block with at least one service in it.',
  'Volume com nome precisa ser declarado no fim do arquivo, sem recuo:\nvolumes:\n  {0}:':
    'A named volume has to be declared at the end of the file, with no indent:\nvolumes:\n  {0}:',
  'Os serviços deste arquivo são: {0}.': 'The services in this file are: {0}.',
  'O {0} mudou, mas o {1} religa os contêineres como eles já eram, sem reler o arquivo. Para aplicar a mudança: docker compose up -d':
    '{0} changed, but {1} brings the containers back as they already were, without rereading the file. To apply the change: docker compose up -d',
  [`Usage:  docker compose [-f arquivo] COMMAND

  up -d     Create and start containers
  down      Stop and remove containers
  ps        List containers
  logs      View output
  exec      Run a command in a service
  build     Build the images
  config    Check the file`]: `Usage:  docker compose [-f file] COMMAND

  up -d     Create and start containers
  down      Stop and remove containers
  ps        List containers
  logs      View output
  exec      Run a command in a service
  build     Build the images
  config    Check the file`,
  'Cada serviço precisa de uma linha image: ou build:.':
    'Each service needs an image: or build: line.',
  'O {0} ligou e caiu logo em seguida. O motivo está em: docker compose logs {1}':
    '{0} started and went down right away. The reason is in: docker compose logs {1}',
  'Sem o -d, o terminal ficaria preso mostrando os logs. O normal em servidor é docker compose up -d.':
    'Without -d, the terminal would be stuck showing the logs. On a server, the usual way is docker compose up -d.',
  'O compose vem em um pacote à parte: {0}': 'compose comes in a separate package: {0}',
  'docker {0}: fora do simulador': 'docker {0}: not in the simulator',
  'O docker {0} existe de verdade, mas ainda não está aqui.':
    "docker {0} is a real command, but it isn't here yet.",
  'Veja os nomes com docker ps -a.': 'See the names with docker ps -a.',
  'Veja os nomes com docker volume ls.': 'See the names with docker volume ls.',
  'O contêiner {0} usa esse volume.': 'Container {0} uses this volume.',
  'Um contêiner ainda usa essa imagem. Apague o contêiner antes, com docker rm -f.':
    'A container still uses this image. Delete the container first, with docker rm -f.',
  'Um dos lados é nome:caminho. Exemplo: docker cp web:/etc/nginx/conf.d/default.conf .':
    'One of the sides is name:path. Example: docker cp web:/etc/nginx/conf.d/default.conf .',
  'Exemplo: docker exec -it web bash': 'Example: docker exec -it web bash',
  'Ele está parado. Veja o motivo com docker logs {0}.':
    "It's stopped. See why with docker logs {0}.",
  'Falta o comando: docker exec -it {0} bash': 'The command is missing: docker exec -it {0} bash',
  'O formato é -p porta_do_servidor:porta_do_contêiner, como -p 8080:80.':
    'The format is -p server_port:container_port, like -p 8080:80.',
  'O formato é -v origem:destino, e o destino é um caminho inteiro dentro do contêiner.':
    'The format is -v source:destination, and the destination is a full path inside the container.',
  'Falta o nome da imagem: docker run -d -p 8080:80 nginx':
    'The image name is missing: docker run -d -p 8080:80 nginx',
  'O contêiner ligou e terminou logo em seguida. O motivo está em: docker logs {0}':
    'The container started and finished right away. The reason is in: docker logs {0}',
  'Sem o -d, o contêiner prenderia o terminal. Aqui ele foi para o fundo, como com docker run -d.':
    'Without -d, the container would hold the terminal. Here it went to the background, as with docker run -d.',
  'Pare antes com docker stop {0}, ou use docker rm -f.':
    'Stop it first with docker stop {0}, or use docker rm -f.',
  'Ele caiu de novo. Veja docker logs {0}.': 'It went down again. See docker logs {0}.',
  'Sem o -it, o bash abre e fecha na hora, porque ninguém está digitando.':
    'Without -it, bash opens and closes right away, because nobody is typing.',
  'Agora você está dentro do contêiner. Ele só tem os arquivos dele e os volumes. Para sair: exit':
    "You're now inside the container. It only has its own files and the volumes. To leave: exit",
  'Dentro do contêiner não dá para abrir o editor aqui. Edite o arquivo no servidor, na pasta que está em um volume.':
    "You can't open the editor inside the container here. Edit the file on the server, in the folder that's in a volume.",
  [`usage: git <command> [<args>]

começar
   init       cria um repositório nesta pasta
   clone      copia um repositório que já existe

trabalhar
   status     o que mudou desde o último commit
   add        separa mudanças para o próximo commit
   commit     grava o que foi separado
   diff       mostra as linhas que mudaram
   restore    desfaz mudanças em um arquivo

história
   log        lista os commits
   show       mostra um commit
   revert     cria um commit que desfaz outro
   reset      volta o ramo para outro commit
   stash      guarda as mudanças para depois

ramos e equipe
   branch, switch, merge, tag, remote, push, pull, fetch`]: `usage: git <command> [<args>]

get started
   init       creates a repository in this folder
   clone      copies a repository that already exists

work
   status     what changed since the last commit
   add        stages changes for the next commit
   commit     saves what was staged
   diff       shows the lines that changed
   restore    undoes changes in a file

history
   log        lists the commits
   show       shows a commit
   revert     creates a commit that undoes another
   reset      moves the branch back to another commit
   stash      puts changes away for later

branches and teamwork
   branch, switch, merge, tag, remote, push, pull, fetch`,
  'Esta pasta é do sistema. Use sudo git, ou vire dono dela com chown.':
    'This folder belongs to the system. Use sudo git, or become its owner with chown.',
  'Para valer em todos os repositórios, use git config --global.':
    'To apply it to every repository, use git config --global.',
  'Exemplo: git config --global user.name "Seu Nome"':
    'Example: git config --global user.name "Your Name"',
  'Exemplo: git clone /srv/git/site.git': 'Example: git clone /srv/git/site.git',
  'Entre na pasta do projeto, ou crie um repositório aqui com git init.':
    'Go into the project folder, or create a repository here with git init.',
  'O conteúdo de .git foi alterado à mão.': 'The contents of .git were changed by hand.',
  'Um repositório --bare só guarda a história. Clone ele em outra pasta para trabalhar.':
    'A --bare repository only keeps the history. Clone it into another folder to work.',
  'Veja os commits com git log --oneline e os ramos com git branch.':
    'See the commits with git log --oneline and the branches with git branch.',
  'O git assina cada commit. Só precisa fazer isso uma vez: rode os dois comandos com o nome que quiser.':
    'git signs every commit. You only need this once: run both commands with any name you like.',
  'Confira o nome com git status.': 'Check the name with git status.',
  'Grave as mudanças com git commit, ou guarde para depois com git stash.':
    'Save the changes with git commit, or put them away for later with git stash.',
  'Grave ou guarde as mudanças antes de juntar: git commit ou git stash.':
    'Save the changes or put them away before merging: git commit or git stash.',
  'As duas versões mexeram nas mesmas linhas. Abra {0}, escolha o que fica entre <<<<<<< e >>>>>>>, apague as marcas e rode git add e git commit.':
    'Both versions changed the same lines. Open {0}, choose what stays between <<<<<<< and >>>>>>>, delete the markers and run git add and git commit.',
  'Cadastre o endereço antes: git remote add {0} /srv/git/projeto.git':
    'Register the address first: git remote add {0} /srv/git/projeto.git',
  'git add . separa tudo o que mudou nesta pasta.':
    'git add . stages everything that changed in this folder.',
  'O commit só grava o que foi separado antes com git add.':
    'commit only saves what was staged first with git add.',
  'Escreva a mensagem na própria linha: git commit -m "o que mudou". Sem o -m, o git de verdade abre um editor.':
    'Write the message on the same line: git commit -m "what changed". Without -m, the real git opens an editor.',
  'Mude para outro ramo antes: git switch nome': 'Switch to another branch first: git switch name',
  'Faça o primeiro commit antes de criar ramos.': 'Make the first commit before creating branches.',
  'Veja os ramos com git branch. Para criar um novo: git switch -c nome':
    'See the branches with git branch. To create a new one: git switch -c name',
  'Exemplo: git switch main': 'Example: git switch main',
  'Você está olhando um commit antigo, fora de qualquer ramo. Para voltar: git switch {0}':
    "You're looking at an old commit, outside any branch. To go back: git switch {0}",
  'Um merge junta dois lados, e o git não sabe qual deles desfazer. Desfaça o commit que trouxe o problema.':
    "A merge joins two sides, and git doesn't know which one to undo. Undo the commit that brought the problem.",
  'Diga qual ramo juntar: git merge nome': 'Say which branch to merge: git merge name',
  'Veja os ramos com git branch.': 'See the branches with git branch.',
  'Exemplo: git remote add origin /srv/git/site.git':
    'Example: git remote add origin /srv/git/site.git',
  'Para trocar o endereço: git remote set-url {0} novo':
    'To change the address: git remote set-url {0} new-address',
  'Crie um repositório central, por exemplo sudo git init --bare /srv/git/site.git, e cadastre com git remote add origin.':
    'Create a central repository, for example sudo git init --bare /srv/git/site.git, and register it with git remote add origin.',
  'Esse ramo ainda não tem commits.': 'This branch has no commits yet.',
  'O destino precisa ser um repositório criado com git init --bare.':
    'The destination has to be a repository created with git init --bare.',
  'Alguém enviou commits antes de você. Traga com git pull e envie de novo.':
    'Someone pushed commits before you. Bring them in with git pull and push again.',
  'O git {0} existe no git de verdade, mas ainda não está no simulador.':
    "git {0} exists in the real git, but it isn't in the simulator yet.",
  'O git help mostra os que funcionam aqui.': 'git help shows the ones that work here.',
  'O simulador não acessa a internet. Dá para treinar com um repositório nesta máquina: sudo git init --bare /srv/git/projeto.git':
    "The simulator doesn't access the internet. You can practice with a repository on this machine: sudo git init --bare /srv/git/projeto.git",
  [`#!/bin/sh
# instala o k3s, um Kubernetes pequeno
# (versão curta do simulador)
instalar-k3s "$K3S_URL" "$K3S_TOKEN"
`]: `#!/bin/sh
# installs k3s, a small Kubernetes
# (short version for the simulator)
instalar-k3s "$K3S_URL" "$K3S_TOKEN"
`,
  [`#!/bin/bash
# Instalador do Homebrew (versão curta do simulador)
instalar-brew
`]: `#!/bin/bash
# Homebrew installer (short version for the simulator)
instalar-brew
`,
  '(pacote rpm) aws-emulator\n': '(rpm package) aws-emulator\n',
  [`-----BEGIN PGP PUBLIC KEY BLOCK-----
(chave da NVIDIA)
-----END PGP PUBLIC KEY BLOCK-----
`]: `-----BEGIN PGP PUBLIC KEY BLOCK-----
(NVIDIA key)
-----END PGP PUBLIC KEY BLOCK-----
`,
  [`#!/bin/sh
# instala o uv, que roda programas em Python sem mexer no sistema
# (versão curta do simulador)
instalar-uv
`]: `#!/bin/sh
# installs uv, which runs Python programs without touching the system
# (short version for the simulator)
instalar-uv
`,
  [`#!/bin/sh
# This script installs Ollama on Linux.
# (versão curta do simulador)
instalar-ollama
`]: `#!/bin/sh
# This script installs Ollama on Linux.
# (short version for the simulator)
instalar-ollama
`,
  'O driver está no disco, mas só entra em uso quando o sistema liga. Falta reiniciar: sudo reboot':
    "The driver is on the disk, but it's only used once the system starts up. You still need to restart: sudo reboot",
  'O arquivo não está aí. Confira com ls se o download terminou.':
    "The file isn't there. Check with ls whether the download finished.",
  'Para instalar um arquivo desta pasta, comece com ./ : ./{0}':
    'To install a file from this folder, start with ./ : ./{0}',
  'O Ubuntu e o Debian usam pacotes .deb.': 'Ubuntu and Debian use .deb packages.',
  'O Fedora usa pacotes .rpm.': 'Fedora uses .rpm packages.',
  'Ele não está na loja do sistema. Baixe o pacote no site da AWS e instale o arquivo.':
    "It isn't in the system's store. Download the package from the AWS website and install the file.",
  'No Ubuntu 24.04 o comando aws vem pela loja snap: sudo snap install aws-cli --classic':
    'On Ubuntu 24.04 the aws command comes from the snap store: sudo snap install aws-cli --classic',
  'No {0} esse pacote tem outro nome: {1}.': 'On {0} this package has another name: {1}.',
  'Este simulador tem: {0}.': 'This simulator has: {0}.',
  'O sistema novo ainda não baixou a lista de programas. Rode sudo apt update antes.':
    "The new system hasn't downloaded the list of programs yet. Run sudo apt update first.",
  "Esse programa não é livre, e o Debian só mostra se você pedir. Libere com: sudo sed -i 's/main/main contrib non-free/' /etc/apt/sources.list e depois sudo apt update.":
    "This program isn't free software, and Debian only shows it if you ask. Allow it with: sudo sed -i 's/main/main contrib non-free/' /etc/apt/sources.list and then sudo apt update.",
  'Esse programa fica no RPM Fusion, um repositório à parte. Libere com: sudo dnf install -y {0}':
    'This program is in RPM Fusion, a separate repository. Allow it with: sudo dnf install -y {0}',
  "A Steam está no repositório multilib, que vem comentado. Libere com: sudo sed -i '/\\[multilib\\]/,/Include/s/^#//' /etc/pacman.conf e depois sudo pacman -Sy.":
    "Steam is in the multilib repository, which comes commented out. Allow it with: sudo sed -i '/\\[multilib\\]/,/Include/s/^#//' /etc/pacman.conf and then sudo pacman -Sy.",
  'Ele vem do repositório da NVIDIA, que não está na lista de fábrica.{0}':
    "It comes from NVIDIA's repository, which isn't on the default list.{0}",
  ' Some o repositório e rode sudo apt update de novo.':
    ' Add the repository and run sudo apt update again.',
  'Falta baixar a lista de programas. Rode sudo pacman -Sy antes.':
    "The list of programs hasn't been downloaded yet. Run sudo pacman -Sy first.",
  'O disco encheu. Veja com df -h.': 'The disk is full. Check with df -h.',
  'O {0} foi instalado, mas não conseguiu subir. Veja o motivo com: systemctl status {1}':
    "{0} was installed, but it couldn't start. See why with: systemctl status {1}",
  'No {0}, instalar não liga o serviço. Ligue agora e em toda partida com: sudo systemctl enable --now {1}':
    "On {0}, installing doesn't start the service. Start it now and every time the machine turns on with: sudo systemctl enable --now {1}",
  'O {0} é do Ubuntu e do Debian. No {1}, instale com: {2}':
    '{0} is for Ubuntu and Debian. On {1}, install with: {2}',
  ' programa': ' program',
  'O {0} é de outra família de Linux. No {1}, instale com: {2}':
    '{0} is from another Linux family. On {1}, install with: {2}',
  [`\x1b[1m{0}\x1b[0m
    {1}

exemplo
    {2}`]: `\x1b[1m{0}\x1b[0m
    {1}

example
    {2}`,
  'O help mostra os comandos com explicação.': 'help shows the commands with an explanation.',
  'Exemplo: man grep': 'Example: man grep',
  'Baixe com curl -fsSLo aws-emulator.deb https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator_amd64.deb e instale com sudo apt-get install -y ./aws-emulator.deb':
    'Download it with curl -fsSLo aws-emulator.deb https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator_amd64.deb and install it with sudo apt-get install -y ./aws-emulator.deb',
  'Instale com sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-x86_64.rpm':
    'Install it with sudo dnf install -y https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-x86_64.rpm',
  'A AWS só oferece pacotes para Ubuntu, Debian e Fedora.':
    'AWS only offers packages for Ubuntu, Debian and Fedora.',
  'No Fedora o firewall se controla com firewall-cmd.':
    'On Fedora you control the firewall with firewall-cmd.',
  'No {0} o firewall mais usado é o ufw.': 'On {0} the most used firewall is ufw.',
  'Aqui o programa se chama fastfetch.': 'Here the program is called fastfetch.',
  'Aqui o programa se chama neofetch.': 'Here the program is called neofetch.',
  'O Ollama está dentro do contêiner. Chame assim: docker exec -it {0} ollama list':
    'Ollama is inside the container. Call it like this: docker exec -it {0} ollama list',
  'Falta instalar: curl -fsSL https://ollama.com/install.sh | sh':
    'You still need to install it: curl -fsSL https://ollama.com/install.sh | sh',
  'Falta instalar: curl -LsSf https://astral.sh/uv/install.sh | sh':
    'You still need to install it: curl -LsSf https://astral.sh/uv/install.sh | sh',
  'Esse programa é da NVIDIA, e a sua placa é AMD. Para placas AMD o driver já vem no Linux.':
    'This program is from NVIDIA, and your card is AMD. For AMD cards the driver already comes with Linux.',
  'Falta instalar: {0}': 'You still need to install it: {0}',
  'A imagem vem só com o necessário. Dá para instalar aqui dentro com apt update e apt install -y {0}, mas isso some quando o contêiner for apagado.':
    "The image comes with only the essentials. You can install it in here with apt update and apt install -y {0}, but it's gone when the container is deleted.",
  'A imagem vem só com o necessário, e esse comando é do servidor. Saia do contêiner com exit.':
    'The image comes with only the essentials, and this command belongs to the server. Leave the container with exit.',
  'O {0} existe no Linux de verdade, mas ainda não está aqui. {1}':
    "{0} exists on real Linux, but it isn't here yet. {1}",
  'Para editar arquivos, use nano ou vim.': 'To edit files, use nano or vim.',
  'O Python daqui já traz os módulos mais usados, como json, os e subprocess.':
    'The Python here already includes the most used modules, like json, os and subprocess.',
  'Digite help para ver o que funciona.': 'Type help to see what works.',
  'Confira se digitou certo. O comando help mostra tudo o que funciona aqui.':
    'Check that you typed it right. The help command shows everything that works here.',
  'No Arch o comando é vim.': 'On Arch the command is vim.',
  'Falta instalar: {0}. No Arch o comando é vim.':
    'You still need to install it: {0}. On Arch the command is vim.',
  'O contêiner parou, e você voltou para o servidor.':
    "The container stopped, and you're back on the server.",
  'Aqui o editor só abre no servidor. Saia com exit e edite o arquivo na pasta que está em um volume.':
    "Here the editor only opens on the server. Leave with exit and edit the file in the folder that's in a volume.",
  'Aqui o comando é: ssh {0}@{1}': 'Here the command is: ssh {0}@{1}',
  'O endereço do seu servidor é {0}.': "Your server's address is {0}.",
  'O grupo de segurança da nuvem não libera a porta 22. Volte ao painel e marque SSH.':
    "The cloud's security group doesn't allow port 22. Go back to the panel and select SSH.",
  'Nas imagens de nuvem o usuário já vem criado. Nesta é {0}: ssh {1}@{2}':
    "On cloud images the user already exists. On this one it's {0}: ssh {1}@{2}",
  'A partir de agora, tudo o que você digitar roda no servidor. Para voltar ao notebook, use exit.':
    'From now on, everything you type runs on the server. To go back to your laptop, use exit.',
  '{0}: comando não disponível no notebook': '{0}: command not available on the laptop',
  'Você ainda está no seu computador. Entre no servidor com: ssh {0}@{1}':
    "You're still on your own computer. Log in to the server with: ssh {0}@{1}",
  'O Ollama está fora do ar.': "Ollama isn't running.",
  'Nenhum modelo baixado. No terminal, use ollama pull.':
    'No models downloaded. In the terminal, use ollama pull.',
  'O modelo não coube na memória da máquina.': "The model didn't fit in the machine's memory.",
  'O Docker Desktop está fechado. No Mac ele é um aplicativo, e é ele que liga o Linux onde os contêineres rodam. Abra com: open -a Docker':
    "Docker Desktop is closed. On a Mac it's an app, and it's what starts the Linux where the containers run. Open it with: open -a Docker",
  'O apt é do Ubuntu e do Debian. No Mac a loja do terminal é o Homebrew: brew install programa':
    "apt is for Ubuntu and Debian. On a Mac the terminal's store is Homebrew: brew install program",
  'No Mac a loja do terminal é o Homebrew: brew install programa':
    "On a Mac the terminal's store is Homebrew: brew install program",
  'No Mac use o Homebrew: brew install programa': 'On a Mac use Homebrew: brew install program',
  'O Mac não usa systemd. Os serviços do Homebrew se controlam com: brew services list':
    "Macs don't use systemd. You control Homebrew services with: brew services list",
  'No Mac o registro do sistema fica no aplicativo Console.':
    'On a Mac the system log is in the Console app.',
  'No Mac: vm_stat, ou sysctl hw.memsize para ver o total.':
    'On a Mac: vm_stat, or sysctl hw.memsize to see the total.',
  'No Mac: sysctl -n machdep.cpu.brand_string': 'On a Mac: sysctl -n machdep.cpu.brand_string',
  'No Mac: system_profiler SPDisplaysDataType': 'On a Mac: system_profiler SPDisplaysDataType',
  'No Mac: diskutil list': 'On a Mac: diskutil list',
  'No Mac: ipconfig getifaddr en0': 'On a Mac: ipconfig getifaddr en0',
  'No Mac: lsof -i': 'On a Mac: lsof -i',
  'O Mac não tem placa NVIDIA. A GPU fica dentro do chip: system_profiler SPDisplaysDataType':
    "Macs don't have an NVIDIA card. The GPU is inside the chip: system_profiler SPDisplaysDataType",
  'O firewall do Mac fica nos Ajustes do Sistema, em Rede.':
    "The Mac's firewall is in System Settings, under Network.",
  'No Mac: sudo dmesg existe, mas ainda não está no simulador.':
    "On a Mac: sudo dmesg exists, but it isn't in the simulator yet.",
  'O Mac mini tem um disco só, e ele é soldado.':
    "The Mac mini has only one drive, and it's soldered in.",
  'No Mac não precisa: o Docker Desktop já roda com o seu usuário.':
    'Not needed on a Mac: Docker Desktop already runs as your user.',
  'Aqui o programa se chama fastfetch: brew install fastfetch':
    'Here the program is called fastfetch: brew install fastfetch',
  'No Mac: sysctl -n hw.ncpu': 'On a Mac: sysctl -n hw.ncpu',
  'Os jogos do simulador ficam na trilha de PC para jogos.':
    "The simulator's games are in the gaming PC track.",
  'O Homebrew instala tudo com o seu usuário. Tire o sudo da frente.':
    'Homebrew installs everything as your user. Take out the sudo in front.',
  'Use start, stop, restart ou list.': 'Use start, stop, restart or list.',
  'Instale antes: brew install {0}': 'Install it first: brew install {0}',
  'Exemplo: brew services start ollama': 'Example: brew services start ollama',
  'Ele também volta sozinho sempre que você entrar na sua conta.':
    'It also comes back on its own whenever you log in to your account.',
  'Exemplo: brew install wget': 'Example: brew install wget',
  'Instalado, mas ainda fechado. É um aplicativo: abra com open -a Docker':
    "Installed, but still closed. It's an app: open it with open -a Docker",
  'O pacote docker, sem --cask, traz só o comando, sem o Linux que roda os contêineres. O que você quer é: brew install --cask docker-desktop':
    'The docker package, without --cask, only brings the command, without the Linux that runs the containers. What you want is: brew install --cask docker-desktop',
  'Neste simulador dá para instalar: {0} e docker-desktop.':
    'In this simulator you can install: {0} and docker-desktop.',
  'Rode sem sudo.': 'Run it without sudo.',
  'Leia o fim da saída: o Homebrew foi para /opt/homebrew, e o terminal ainda não procura programas lá.':
    "Read the end of the output: Homebrew went to /opt/homebrew, and the terminal doesn't look for programs there yet.",
  'Instale antes: brew install --cask docker-desktop':
    'Install it first: brew install --cask docker-desktop',
  'No simulador, o aplicativo que abre assim é o Docker.':
    'In the simulator, the app that opens this way is Docker.',
  'Docker Desktop: aceitando os termos e pedindo permissão...':
    'Docker Desktop: accepting the terms and asking for permission...',
  'Docker Desktop: ligando a máquina virtual Linux (até {0} GB de memória)...':
    'Docker Desktop: starting the Linux virtual machine (up to {0} GB of memory)...',
  'Um Linux acaba de ligar dentro do seu Mac, com até metade da memória: {0} de {1} GB. Os contêineres moram nele.':
    'A Linux just started inside your Mac, with up to half the memory: {0} of {1} GB. The containers live in it.',
  'Exemplo: open http://localhost:8080': 'Example: open http://localhost:8080',
  'No Mac de verdade, isso abre a pasta no Finder ou o arquivo no aplicativo dele.':
    'On a real Mac, this opens the folder in Finder or the file in its app.',
  'Disponíveis aqui: {0}': 'Available here: {0}',
  'Exemplo: sysctl hw.memsize': 'Example: sysctl hw.memsize',
  'Aqui funcionam: {0}': 'What works here: {0}',
  'São blocos de 16 KB. Em uso agora: uns {0} de {1} GB.':
    'These are 16 KB blocks. In use right now: about {0} of {1} GB.',
  'Aqui funciona: diskutil list': 'What works here: diskutil list',
  'Exemplo: sudo pmset -a sleep 0': 'Example: sudo pmset -a sleep 0',
  'Coloque sudo na frente.': 'Put sudo in front.',
  'Aqui dá para mudar sleep e autorestart.': 'Here you can change sleep and autorestart.',
  'Aqui o lsof mostra as portas abertas: lsof -i': 'Here lsof shows the open ports: lsof -i',
  'No Mac: sudo shutdown -h now': 'On a Mac: sudo shutdown -h now',
  '{0} GiB, unificada': '{0} GiB, unified',
  'No Mac, instale com: brew install ollama': 'On a Mac, install it with: brew install ollama',
  'O Homebrew está instalado, mas o terminal ainda não procura em /opt/homebrew. Rode: {0}':
    "Homebrew is installed, but the terminal doesn't look in /opt/homebrew yet. Run: {0}",
  'O Homebrew ainda não está neste Mac. Instale com: {0}':
    "Homebrew isn't on this Mac yet. Install it with: {0}",
  'Está em /opt/homebrew, e o terminal ainda não procura lá. Rode: {0}':
    "It's in /opt/homebrew, and the terminal doesn't look there yet. Run: {0}",
  'Instale com: brew install --cask docker-desktop':
    'Install it with: brew install --cask docker-desktop',
  'Instale com: brew install {0}': 'Install it with: brew install {0}',
  'O comando help mostra o que funciona neste Mac.':
    'The help command shows what works on this Mac.',
  'Só no Mac': 'Mac only',
  'a loja de programas do terminal': "the terminal's program store",
  'abre um aplicativo ou um endereço': 'opens an app or an address',
  'mostra a versão do macOS': 'shows the macOS version',
  'mostra as peças': 'shows the parts',
  'mostra valores do kernel': 'shows kernel values',
  'mostra o uso da memória': 'shows memory usage',
  'mostra os discos': 'shows the disks',
  'controla o descanso do Mac': 'controls when the Mac sleeps',
  'mostra o endereço na rede': 'shows the network address',
  'mostra as portas abertas': 'shows the open ports',
  'Andar e mexer em arquivos': 'Get around and work with files',
  'mostra a pasta em que você está': "shows the folder you're in",
  'lista o que tem na pasta. -l mostra detalhes, -a os ocultos':
    "lists what's in the folder. -l shows details, -a hidden files",
  'entra em uma pasta. cd .. volta uma, cd sozinho vai para a sua':
    'enters a folder. cd .. goes back one, cd alone goes to yours',
  'mostra um arquivo inteiro': 'shows a whole file',
  'mostra um arquivo longo': 'shows a long file',
  'mostra o começo': 'shows the beginning',
  'head -n 5 arquivo': 'head -n 5 file',
  'mostra o fim': 'shows the end',
  'cria pasta. -p cria as do meio': 'creates a folder. -p creates the ones in between',
  'cria um arquivo vazio': 'creates an empty file',
  'copia. -r copia pastas': 'copies. -r copies folders',
  'move ou muda o nome': 'moves or renames',
  'apaga, sem lixeira. -r apaga pastas': 'deletes, no trash can. -r deletes folders',
  'rm -r pasta': 'rm -r folder',
  'editor de texto simples': 'simple text editor',
  'editor com modos: i escreve, Esc volta, :wq salva e sai':
    'editor with modes: i writes, Esc goes back, :wq saves and quits',
  'procura arquivos': 'finds files',
  'desenha a árvore de pastas': 'draws the folder tree',
  'junta e compacta. c cria, x abre': 'bundles and compresses. c creates, x opens',
  'tar -czf copia.tar.gz pasta': 'tar -czf copia.tar.gz folder',
  'copia só o que mudou': 'copies only what changed',
  'mede o tamanho de pastas': 'measures folder sizes',
  'mostra os detalhes de um arquivo': "shows a file's details",
  'Permissões e administração': 'Permissions and administration',
  'roda um comando como administrador': 'runs a command as administrator',
  'muda permissões': 'changes permissions',
  'muda o dono': 'changes the owner',
  'sudo chown -R $USER pasta': 'sudo chown -R $USER folder',
  'mostra o seu usuário e grupos': 'shows your user and groups',
  'coloca o usuário em um grupo': 'adds the user to a group',
  'agenda comandos': 'schedules commands',
  reinicia: 'restarts the machine',
  desliga: 'turns it off',
  'Texto e canos': 'Text and pipes',
  'procura um texto. -r em pastas, -i ignora maiúsculas':
    'searches for text. -r in folders, -i ignores case',
  'ordena linhas': 'sorts lines',
  'junta linhas repetidas. -c conta': 'merges repeated lines. -c counts',
  'conta linhas, palavras e letras': 'counts lines, words and letters',
  'wc -l arquivo': 'wc -l file',
  'separa colunas': 'splits columns',
  'troca texto. -i grava no arquivo': 'replaces text. -i saves to the file',
  "sed -i 's/80/8080/' arquivo": "sed -i 's/80/8080/' file",
  'trabalha com colunas': 'works with columns',
  'troca letras': 'swaps letters',
  'echo oi | tr a-z A-Z': 'echo hi | tr a-z A-Z',
  'grava em um arquivo e mostra na tela': 'saves to a file and shows on screen',
  'echo oi | sudo tee /etc/teste': 'echo hi | sudo tee /etc/teste',
  'passa cada linha como argumento': 'passes each line as an argument',
  'compara dois arquivos. -u no formato do git': 'compares two files. -u in git format',
  'escreve um texto': 'writes some text',
  'echo "oi $USER"': 'echo "hi $USER"',
  'Conhecer a máquina': 'Get to know the machine',
  'mostra o processador': 'shows the processor',
  'mostra a memória': 'shows the memory',
  'mostra o espaço em disco': 'shows disk space',
  'lista os discos': 'lists the disks',
  'lista as placas': 'lists the cards',
  'mostra a placa NVIDIA e a VRAM': 'shows the NVIDIA card and the VRAM',
  'lista os programas rodando': 'lists the running programs',
  'mostra quem usa mais processador': "shows who's using the most processor",
  'encerra um programa pelo número': 'ends a program by its number',
  'mostra as mensagens do kernel': 'shows kernel messages',
  'há quanto tempo está ligada': "how long it's been on",
  'mostra o kernel': 'shows the kernel',
  'resumo bonito da máquina, no Ubuntu': 'pretty summary of the machine, on Ubuntu',
  'resumo bonito da máquina, nos outros': 'pretty summary of the machine, on the others',
  'mede o processador': 'measures the processor',
  'mede a placa de vídeo': 'measures the graphics card',
  'Programas e serviços': 'Programs and services',
  'instala programas no Ubuntu e no Debian': 'installs programs on Ubuntu and Debian',
  'instala programas no Fedora': 'installs programs on Fedora',
  'instala programas no Arch': 'installs programs on Arch',
  'liga, para e vê serviços': 'starts, stops and checks services',
  'mostra o diário de um serviço': "shows a service's log",
  'confere a configuração do site': "checks the site's configuration",
  'fala com o PostgreSQL': 'talks to PostgreSQL',
  'roda programas em contêineres': 'runs programs in containers',
  'roda modelos de IA': 'runs AI models',
  'abre o jogo': 'opens the game',
  'Programar e guardar versões': 'Code and keep versions',
  'roda programas em Python. Sozinho, abre o modo interativo':
    'runs Python programs. Alone, opens interactive mode',
  'guarda a história de um projeto': "keeps a project's history",
  'Nuvem da AWS': 'AWS cloud',
  'liga uma AWS de mentira nesta máquina': 'starts a pretend AWS on this machine',
  'fala com a AWS. aws help mostra os serviços': 'talks to AWS. aws help shows the services',
  'junta arquivos em um pacote': 'bundles files into a package',
  'abre um pacote. -l só lista': 'opens a package. -l only lists',
  'mostra o endereço da máquina': "shows the machine's address",
  'testa se um endereço responde': 'tests whether an address answers',
  'faz um pedido web': 'makes a web request',
  'baixa um arquivo': 'downloads a file',
  'firewall do Ubuntu, Debian e Arch': 'firewall for Ubuntu, Debian and Arch',
  'firewall do Fedora': 'firewall for Fedora',
  'entra em outra máquina': 'logs in to another machine',
  'cria um par de chaves': 'creates a key pair',
  'espelha discos': 'mirrors drives',
  'formata um disco': 'formats a disk',
  'liga um disco a uma pasta': 'connects a disk to a folder',
  'mostra o tipo de cada disco': "shows each disk's type",
  [`

man comando explica cada um. Setas repetem comandos, Tab completa, Ctrl+C cancela.
Também valem | > >> < && || ; $( ) * { }, variáveis, if, for, while, funções e scripts .sh e .py.`]:
    `

man command explains each one. Arrow keys repeat commands, Tab completes, Ctrl+C cancels.
You can also use | > >> < && || ; $( ) * { }, variables, if, for, while, functions and .sh and .py scripts.`,
  'Um servidor é um computador que fica ligado esperando pedidos de outros computadores e respondendo a cada um. O que muda em relação ao seu notebook não é a peça, é o papel: ele não precisa de tela nem teclado, precisa ficar no ar. Quando você abre um site, um servidor recebe o pedido, busca a página e devolve. Agora é a sua máquina que faz isso: ela recebe uma pergunta e devolve texto.':
    "A server is a computer that stays on, waiting for requests from other computers and answering each one. What's different from your laptop isn't the parts, it's the role: it doesn't need a screen or a keyboard, it needs to stay up. When you open a website, a server gets the request, finds the page and sends it back. Now it's your machine doing that: it gets a question and sends back text.",
  'A cada token, o modelo lê todos os seus pesos. Se eles estão na VRAM, essa leitura acontece a centenas de GB por segundo. Se uma parte fica na RAM comum, a resposta inteira passa a andar no ritmo dessa parte mais lenta.':
    "For every token, the model reads all of its weights. If they're in VRAM, that happens at hundreds of GB per second. If part of them is in regular RAM, the whole answer slows down to the pace of that slower part.",
  'Um contêiner é um programa que viaja com tudo o que precisa para rodar. Em vez de instalar dez bibliotecas no servidor, você baixa uma imagem pronta e liga. Se der errado, apaga e cria outro, sem sujar o sistema. O que não pode se perder fica em um volume, que é uma pasta fora do contêiner.':
    "A container is a program that travels with everything it needs to run. Instead of installing ten libraries on the server, you download a ready-made image and start it. If something goes wrong, you delete it and create another, without cluttering the system. Whatever you can't lose goes in a volume, which is a folder outside the container.",
  'Linux é o núcleo do sistema: ele conversa com as peças e divide o processador entre os programas. Uma distribuição, como Ubuntu ou Fedora, junta esse núcleo com um instalador de programas e boas configurações de fábrica. Por isso os comandos básicos são iguais em todas, e o que muda é principalmente a forma de instalar pacotes.':
    "Linux is the core of the system: it talks to the hardware and shares the processor among the programs. A distribution, like Ubuntu or Fedora, combines that core with a program installer and good default settings. That's why the basic commands are the same on all of them, and what changes is mostly how you install packages.",
  'Espelhar discos protege contra um disco que queima, porque o outro tem os mesmos dados. Não protege contra apagar um arquivo por engano, já que o apagão é espelhado na hora. Para isso existe o backup: uma cópia separada, feita de tempos em tempos, de preferência em outro lugar.':
    "Mirroring drives protects you from a drive that dies, because the other one has the same data. It doesn't protect you from deleting a file by mistake, since the deletion is mirrored instantly. That's what a backup is for: a separate copy, made from time to time, preferably somewhere else.",
  'Nuvem é usar o computador de outra empresa pela internet e pagar pelo tempo. Compensa quando o uso varia ou quando você precisa começar hoje. Para algo ligado o mês inteiro, uma máquina própria costuma sair mais barata depois de alguns meses, em troca de cuidar dela.':
    "The cloud means using another company's computer over the internet and paying for the time. It's worth it when usage varies or when you need to start today. For something that's on all month, your own machine usually ends up cheaper after a few months, in exchange for taking care of it.",
  'Em um jogo, o processador prepara cada quadro e a placa de vídeo desenha. O mais lento dos dois define quantos quadros por segundo aparecem. Aumentar a resolução pesa só na placa, por isso em 4K quase sempre é ela que segura.':
    "In a game, the processor prepares each frame and the graphics card draws it. The slower of the two sets how many frames per second you see. Raising the resolution only weighs on the card, so at 4K it's almost always the one holding things back.",
  'Oi! Estou rodando inteiro dentro da máquina que você montou, sem mandar nada para a internet. Pergunte sobre servidores, placas de vídeo, Docker, Linux, backup ou nuvem.':
    "Hi! I'm running entirely inside the machine you built, without sending anything to the internet. Ask me about servers, graphics cards, Docker, Linux, backups or the cloud.",
  'Recebi a sua pergunta, mas aqui dentro eu só tenho algumas respostas prontas. Pergunte sobre servidor, VRAM, Docker, Linux, backup, nuvem ou jogos. No seu computador de verdade, estes mesmos comandos dão uma conversa completa.':
    'I got your question, but in here I only have a few ready-made answers. Ask me about servers, VRAM, Docker, Linux, backups, the cloud or games. On your real computer, these same commands give you a full conversation.',
  'O texto é pronto. O simulador calcula a velocidade da sua máquina, mas não roda o modelo de verdade.':
    "The text is ready-made. The simulator calculates your machine's speed, but it doesn't run the real model.",
  'o contêiner não está usando a placa de vídeo': "the container isn't using the graphics card",
  'o driver da placa de vídeo não está ativo': "the graphics card's driver isn't active",
  'A VRAM não está contando, porque {0}.': "The VRAM doesn't count, because {0}.",
  'O modelo não cabe na VRAM somada com a RAM. Use um modelo menor, ou uma máquina com mais memória.':
    "The model doesn't fit in the VRAM and RAM combined. Use a smaller model, or a machine with more memory.",
  ' Está lento porque {0}. Tudo roda no processador.':
    " It's slow because {0}. Everything runs on the processor.",
  'O sudo vale para o comando, não para o >. Troque por: comando | sudo tee {0}{1}':
    'sudo applies to the command, not to the >. Use this instead: command | sudo tee {0}{1}',
  'o simulador parou depois de {0} comandos: parece um laço sem fim':
    'the simulator stopped after {0} commands: it looks like an endless loop',
  'Falta fechar alguma coisa no script: uma aspa, um if com fi, ou um for com done.':
    "Something in the script isn't closed: a quote, an if with fi, or a for with done.",
  'O arquivo existe, mas não tem permissão para ser executado. Dê com: chmod +x {0}':
    "The file exists, but it doesn't have permission to run. Give it with: chmod +x {0}",
  'Sem a primeira linha #!/usr/bin/env python3, o shell tenta ler o arquivo como se fosse um script dele.':
    'Without the first line #!/usr/bin/env python3, the shell tries to read the file as if it were one of its own scripts.',
  'O mais comum em servidores e tutoriais. Instala o driver da NVIDIA com um comando.':
    'The most common on servers and in tutorials. Installs the NVIDIA driver with one command.',
  'Bom para começar': 'Good for beginners',
  'Muda pouco e quase não quebra. Programas fechados, como o driver da NVIDIA, precisam ser liberados antes.':
    'Changes little and almost never breaks. Closed programs, like the NVIDIA driver, have to be allowed first.',
  Estável: 'Stable',
  'Programas sempre recentes e firewall ligado de fábrica. Usa dnf, da família do Red Hat das empresas.':
    'Always recent programs and the firewall on by default. Uses dnf, from the Red Hat family that companies use.',
  Atual: 'Up to date',
  'Vem quase vazio e você liga cada coisa. O melhor para entender como tudo se encaixa.':
    'Comes almost empty and you set up each piece. The best for understanding how everything fits together.',
  Avançado: 'Advanced',
  'Uma cópia livre do Red Hat Enterprise Linux. Muda pouco e tem anos de suporte: por isso é tão comum em cluster.':
    "A free copy of Red Hat Enterprise Linux. Changes little and has years of support: that's why it's so common in clusters.",
  Servidor: 'Server',
  '# <dispositivo> <pasta> <tipo> <opções> <dump> <pass>\n{0} / ext4 defaults 0 1\n':
    '# <device> <folder> <type> <options> <dump> <pass>\n{0} / ext4 defaults 0 1\n',
  '# configurações do seu terminal\n': '# your terminal settings\n',
  '<!DOCTYPE html>\n<html><head><title>Erro interno</title></head><body><h1>Internal Server Error</h1><p>The server was unable to complete your request. More details can be found in the server log.</p></body></html>\n':
    '<!DOCTYPE html>\n<html><head><title>Internal error</title></head><body><h1>Internal Server Error</h1><p>The server was unable to complete your request. More details can be found in the server log.</p></body></html>\n',
  'Endereço inválido.': 'Invalid address.',
  'Recusado. localhost é sempre a própria máquina, e este navegador está no seu notebook. Use o endereço do servidor.':
    "Refused. localhost is always the machine itself, and this browser is on your laptop. Use the server's address.",
  'Não encontrado. Este navegador só enxerga o seu servidor: ':
    'Not found. This browser can only see your server: ',
  'Tempo esgotado. O grupo de segurança da nuvem não libera a porta {0}.':
    "Timed out. The cloud's security group doesn't allow port {0}.",
  'Tempo esgotado. O firewall do servidor não libera a porta {0}.':
    "Timed out. The server's firewall doesn't allow port {0}.",
  'Conexão recusada. Nenhum programa escuta na porta {0}.':
    'Connection refused. No program is listening on port {0}.',
  'Conexão recusada. O {0} só atende pedidos feitos de dentro do próprio servidor.':
    'Connection refused. {0} only answers requests made from inside the server itself.',
  'Conexão recusada. O Kubernetes abriu a porta {0}, mas nenhuma cópia do programa está pronta para atender.':
    'Connection refused. Kubernetes opened port {0}, but no copy of the program is ready to answer.',
  'Conexão encerrada. A porta {0} leva à porta {1} do contêiner {2}, e lá dentro ninguém atende nela.':
    'Connection closed. Port {0} leads to port {1} of container {2}, and nothing in there answers on it.',
  'A porta {0} está aberta, mas não fala HTTP. É do {1}.':
    "Port {0} is open, but it doesn't speak HTTP. It belongs to {1}.",
  'Tempo esgotado. O firewall do servidor não libera a porta 445, que é a do Samba.':
    "Timed out. The server's firewall doesn't allow port 445, which is Samba's.",
  'Conexão recusada. O Samba não está no ar.': "Connection refused. Samba isn't running.",
  'A pasta "{0}" não está compartilhada. {1}. Depois de mudar o smb.conf, é preciso reiniciar o serviço.':
    'The folder "{0}" isn\'t shared. {1}. After changing smb.conf, you have to restart the service.',
  'Compartilhadas agora: ': 'Shared right now: ',
  'O Samba ainda não compartilha nenhuma': "Samba isn't sharing any yet",
  'Senha recusada. O Samba tem senhas próprias: crie a de {0} com sudo smbpasswd -a {1}.':
    'Password refused. Samba has its own passwords: create the one for {0} with sudo smbpasswd -a {1}.',
  'O servidor não achou a pasta {0}.': "The server didn't find the folder {0}.",
  'O smb.conf diz read only.': 'smb.conf says read only.',
  'A pasta é do {0}, e você entrou como {1}.':
    'The folder belongs to {0}, and you signed in as {1}.',
  '#!/bin/sh\n# This script detects the current operating system, and installs Tailscale.\n# (versão curta do simulador)\ninstalar-tailscale\n':
    '#!/bin/sh\n# This script detects the current operating system, and installs Tailscale.\n# (short version for the simulator)\ninstalar-tailscale\n',
  'Ele não está na loja do sistema. O instalador oficial soma o repositório certo: curl -fsSL https://tailscale.com/install.sh | sh':
    'It is not in the system store. The official installer adds the right repository: curl -fsSL https://tailscale.com/install.sh | sh',
  'Falta instalar: curl -fsSL https://tailscale.com/install.sh | sh':
    'You still need to install it: curl -fsSL https://tailscale.com/install.sh | sh',
  'O php está dentro do contêiner do Nextcloud. Chame assim: docker exec -u www-data nuvem php occ':
    'php is inside the Nextcloud container. Call it like this: docker exec -u www-data nuvem php occ',
  'liga os seus aparelhos em uma rede particular': 'joins your devices into a private network',
  'O serviço está parado. Ligue com: sudo systemctl enable --now tailscaled':
    'The service is stopped. Start it with: sudo systemctl enable --now tailscaled',
  'No Linux de verdade, você abre esse link e entra com a sua conta. Aqui o simulador entrou por você, e o seu notebook já estava nela.':
    'On a real Linux, you open that link and sign in to your account. Here the simulator signed in for you, and your laptop was already in it.',
  'Falta entrar na conta: sudo tailscale up': 'You still need to sign in: sudo tailscale up',
  'O simulador tem estes quatro.': 'The simulator has these four.',
  'Aqui o php só roda o occ, que é a administração do Nextcloud.':
    'Here php only runs occ, the Nextcloud admin tool.',
  'Entre como o usuário do servidor web: docker exec -u www-data ...':
    'Run it as the web server user: docker exec -u www-data ...',
  'occ: fora do simulador': 'occ: not in the simulator',
  'Aqui ele autoriza um endereço: php occ config:system:set trusted_domains 1 --value=ENDEREÇO':
    'Here it authorizes an address: php occ config:system:set trusted_domains 1 --value=ADDRESS',
  'Tempo esgotado. {0} só existe na rede da sua casa, e o notebook está na rua, no 4G.':
    'Timed out. {0} only exists on your home network, and the laptop is out, on 4G.',
};
