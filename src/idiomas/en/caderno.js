// Inglês do caderno de conceitos (src/telas/caderno/). À esquerda, o português como está no código.
export default {
  '<h2 id="cad-titulo" tabindex="-1"><mark>Caderno da bancada</mark></h2>{0}':
    '<h2 id="cad-titulo" tabindex="-1"><mark>Workbench notebook</mark></h2>{0}',
  '<div class="cad-texto">{0}</div>{1}<aside class="cad-bilhete">{2}</aside><label class="cad-notas">Suas anotações<textarea id="cad-nota" rows="3" placeholder="Escreva aqui" spellcheck="false"></textarea></label>':
    '<div class="cad-texto">{0}</div>{1}<aside class="cad-bilhete">{2}</aside><label class="cad-notas">Your notes<textarea id="cad-nota" rows="3" placeholder="Write here" spellcheck="false"></textarea></label>',
  '<details class="cad-mais" style="--cor:{0}"><summary><span>Ver mais detalhes</span><span>Fechar detalhes</span></summary><div class="cad-texto">{1}<h3>Leia na fonte</h3><ul>{2}</ul></div></details>':
    '<details class="cad-mais" style="--cor:{0}"><summary><span>Show more details</span><span>Hide details</span></summary><div class="cad-texto">{1}<h3>Read the source</h3><ul>{2}</ul></div></details>',
  Índice: 'Index',
  '{0} de {1} lidas': '{0} of {1} read',
  modelo: 'model',
  serial: 'serial part',
  matriz: 'matrix',
  gente: 'people',
  'O chip no meio da placa, com oito chips de memória em volta':
    'The chip in the middle of the card, with eight memory chips around it',
  'os oito': 'the eight',
  quadradinhos: 'little squares',
  '<p class="cad-conta">{0}: <mark>{1} GB</mark> com a conversa</p>':
    '<p class="cad-conta">{0}: <mark>{1} GB</mark> with the conversation</p>',
  'faltam {0}': '{0} short',
  cabe: 'fits',
  'Velocidade da VRAM': 'VRAM speed',
  'Jogo em 1440p': 'Gaming at 1440p',
  'IA de 8B': '8B model',
  Energia: 'Power',
  'Régua com {0} valores possíveis': 'Ruler with {0} possible values',
  '{0} valores possíveis entre -1 e 1': '{0} possible values between -1 and 1',
  'peso original: {0}': 'original weight: {0}',
  'fica guardado como {0}': 'stored as {0}',
  'Com {0}% que não divide, 32 processos rendem {1} vezes':
    "With {0}% that can't be divided, 32 processes run {1} times faster",
  'vezes mais rápido': 'times faster',
  processos: 'processes',
  'o sonho': 'the dream',
  '<p class="cad-conta">Teto, com infinitas máquinas: <mark>{0} vezes</mark>{1}</p>':
    '<p class="cad-conta">Ceiling, with infinite machines: <mark>{0} times</mark>{1}</p>',
  '. Os pontos são as medições de verdade': '. The dots are the real measurements',
  '<p class="cad-conta">Multiplicar duas matrizes {0} × {1}</p>':
    '<p class="cad-conta">Multiply two {0} × {1} matrices</p>',
  'Copiar para a placa': 'Copy to the card',
  'O processador <mark>termina antes</mark>': 'The processor <mark>finishes first</mark>',
  'Com a cópia, a placa é <mark>{0} vezes</mark> mais rápida':
    'Counting the copy, the card is <mark>{0} times</mark> faster',
  'Os dados saem da RAM, passam pelo PCIe e chegam na VRAM':
    'The data leaves RAM, goes through PCIe and arrives in VRAM',
  'PCIe: 16 a 64 GB/s': 'PCIe: 16 to 64 GB/s',
  'Processador e memória': 'Processor and memory',
  'Discos e energia': 'Drives and power',
  'Linux e rede': 'Linux and networks',
  'Computação paralela': 'Parallel computing',
  'O que é VRAM': 'What VRAM is',
  'IA de 32B': '32B model',
  'IA de 70B': '70B model',
  '<p>É a memória da <mark>placa de vídeo</mark>. Fica soldada em volta do chip, e só a placa usa. A RAM do computador é outra coisa.</p>':
    "<p>It's the memory on the <mark>graphics card</mark>. It's soldered around the chip, and only the card uses it. The computer's RAM is something else.</p>",
  '<p><b>Nos jogos</b>, ela guarda as texturas, os objetos 3D e a imagem que está sendo desenhada. Quanto maior a resolução, mais ela enche.</p><p><b>Na IA</b>, ela guarda o modelo inteiro e a conversa. Se não couber, o que sobra vai para a RAM, e a resposta fica muito mais lenta.</p><p>Não dá para aumentar depois da compra.</p>':
    "<p><b>In games</b>, it holds the textures, the 3D objects and the image being drawn. The higher the resolution, the fuller it gets.</p><p><b>In AI</b>, it holds the whole model and the conversation. If they don't fit, what's left over goes to RAM, and the answer gets much slower.</p><p>You can't add more after you buy the card.</p>",
  'Para IA, olhe primeiro se cabe. Só depois olhe a velocidade.':
    'For AI, check first whether it fits. Only then look at the speed.',
  'O que muda de uma placa para outra': 'What changes from one card to another',
  'Segunda placa, mais clara': 'Second card, lighter',
  'Primeira placa': 'First card',
  '<p><b>VRAM</b> diz o que cabe. A <b>velocidade da VRAM</b> diz quão rápido a IA responde. O <b>chip</b> diz quantos quadros saem no jogo.</p><p>O nome é um código. Em <mark>RTX 5080</mark>, o 50 é a geração e o 80 é a categoria: 60 é intermediária, 90 é a maior. Ti, Super e XT são versões mais fortes do mesmo número.</p><p>Mais nova não é sempre melhor para tudo. Placa grande de geração antiga costuma ter mais VRAM que a média nova.</p>':
    "<p><b>VRAM</b> tells you what fits. <b>VRAM speed</b> tells you how fast the AI answers. The <b>chip</b> tells you how many frames you get in a game.</p><p>The name is a code. In <mark>RTX 5080</mark>, the 50 is the generation and the 80 is the tier: 60 is mid-range, 90 is the top. Ti, Super and XT are stronger versions of the same number.</p><p>Newer isn't always better at everything. A big card from an older generation usually has more VRAM than a new mid-range one.</p>",
  'Compare a 3090 com a 5070: quase iguais no jogo, mas a 3090 tem o dobro de VRAM.':
    'Compare the 3090 with the 5070: almost the same in games, but the 3090 has twice the VRAM.',
  'Processador e placa de vídeo': 'Processor and graphics card',
  'O processador tem poucos núcleos grandes, a placa de vídeo tem milhares de núcleos pequenos':
    'The processor has a few big cores, the graphics card has thousands of small cores',
  'Processador (CPU)': 'Processor (CPU)',
  núcleo: 'core',
  'Placa de vídeo (GPU)': 'Graphics card (GPU)',
  '8 núcleos fortes': '8 strong cores',
  'milhares de núcleos simples': 'thousands of simple cores',
  '(21.760 na RTX 5090)': '(21,760 on RTX 5090)',
  'uma conta difícil': 'one hard problem',
  'depois da outra': 'after another',
  'a mesma conta fácil': 'the same easy math',
  'em tudo ao mesmo tempo': 'on everything at once',
  '<p>O processador é como <mark>oito especialistas</mark>: cada um resolve qualquer problema, um atrás do outro.</p><p>A placa de vídeo é como um estádio cheio de gente com calculadora. Cada pessoa faz pouco, mas todas fazem juntas.</p><p>Uma tela 4K tem 8 milhões de pontos, e cada quadro pede contas em todos eles. Uma rede neural faz bilhões de multiplicações por palavra. É trabalho para o estádio.</p><p><b>Vídeo integrado</b> é uma placa de vídeo pequena dentro do processador, que usa a RAM comum.</p>':
    "<p>The processor is like <mark>eight experts</mark>: each one solves any problem, one after another.</p><p>The graphics card is like a stadium full of people with calculators. Each person does little, but they all do it together.</p><p>A 4K screen has 8 million pixels, and each frame needs math on all of them. A neural network does billions of multiplications per word. That's a job for the stadium.</p><p><b>Integrated graphics</b> is a small graphics card inside the processor that uses regular RAM.</p>",
  'Site, banco de dados e arquivos não precisam de placa de vídeo. Os objetivos de On-premise saem sem ela.':
    "Websites, databases and files don't need a graphics card. You can finish the On-premise goals without one.",
  'Largura de banda': 'Bandwidth',
  'RAM DDR4': 'DDR4 RAM',
  'RAM DDR5': 'DDR5 RAM',
  '<p class="cad-conta">Gigabytes por segundo, e quanto isso dá em um modelo de 8B</p>':
    '<p class="cad-conta">Gigabytes per second, and what that gives you on an 8B model</p>',
  '<p>É quantos gigabytes a memória entrega por segundo. Pense na <mark>grossura do cano</mark>, não no tamanho da caixa d’água.</p><p>Para escrever cada pedacinho de texto, a IA lê o modelo inteiro na memória. Então dá para prever a velocidade:</p><p class="cad-formula">velocidade ≈ banda ÷ tamanho do modelo</p><p>Na prática sai de 60% a 80% disso. Aqui, a conta usa 60%. Modelos <b>MoE</b> leem só uma parte a cada token: correm mais, mas precisam caber inteiros.</p>':
    '<p>It\'s how many gigabytes the memory delivers per second. Think of the <mark>width of the pipe</mark>, not the size of the water tank.</p><p>To write each little piece of text, the AI reads the whole model from memory. So you can predict the speed:</p><p class="cad-formula">speed ≈ bandwidth ÷ model size</p><p>In practice you get 60% to 80% of that. Here, the math uses 60%. <b>MoE</b> models read only a part for each token: they run faster, but they have to fit in full.</p>',
  'O Mac mini usa uma memória só para tudo, e ela é mais rápida que a RAM comum. Por isso ele serve para IA sem placa de vídeo.':
    "The Mac mini uses a single memory for everything, and it's faster than regular RAM. That's why it works for AI without a graphics card.",
  'Quadros por segundo e gargalo': 'Frames per second and bottlenecks',
  'Quanto dura um quadro a 30, 60 e 120 por segundo':
    'How long a frame lasts at 30, 60 and 120 per second',
  'o que cabe em um décimo de segundo': 'what fits in a tenth of a second',
  '{0} ms por quadro': '{0} ms per frame',
  '<p>Cada quadro é um desenho novo da tela. A 60 por segundo, a máquina tem <mark>16,7 milésimos</mark> para fazer cada um.</p><p>O processador decide o que acontece no jogo. A placa de vídeo pinta. Quem demora mais segura o outro: esse é o <b>gargalo</b>, e sempre existe um.</p><p>Subir a resolução pesa na placa de vídeo. Muitos personagens e física pesam no processador.</p><p>O monitor também limita: um de 60 Hz mostra 60 quadros por segundo, mesmo que o PC faça 200.</p>':
    "<p>Each frame is a new drawing of the screen. At 60 per second, the machine has <mark>16.7 milliseconds</mark> to make each one.</p><p>The processor decides what happens in the game. The graphics card paints it. Whichever takes longer holds the other back: that's the <b>bottleneck</b>, and there's always one.</p><p>Raising the resolution weighs on the graphics card. Lots of characters and physics weigh on the processor.</p><p>The monitor is a limit too: a 60 Hz one shows 60 frames per second, even if the PC makes 200.</p>",
  'Na partida, mude de 120 para 30 quadros no Treino de mira e sinta a diferença na mão.':
    'In a match, switch from 120 to 30 frames in Aim training and feel the difference in your hand.',
  'Modelo, parâmetro e token': 'Model, parameter and token',
  'O texto vira tokens, passa pelo modelo e sai a chance de cada próximo pedaço':
    'The text becomes tokens, goes through the model, and out comes the chance of each next piece',
  'o texto vira pedaços:': 'the text becomes pieces:',
  Meu: 'My',
  idor: 'er',
  ' está': ' is',
  '8 bilhões': '8 billion',
  'de números': 'numbers',
  'e sai a chance de cada próximo:': 'and the chance of each next one:',
  lento: 'slow',
  parado: 'down',
  '<p>Um <b>modelo</b> é um arquivo cheio de números. Cada número é um <b>parâmetro</b>, também chamado de peso. O <mark>B é de bilhão</mark>: 8B tem 8 bilhões deles.</p><p><b>Token</b> é um pedaço de palavra. A IA não lê letras, lê tokens.</p><p>Ela escreve um token por vez: calcula a chance de cada próximo, escolhe um e recomeça com ele no fim do texto. Por isso a velocidade se mede em tokens por segundo.</p><p>Uns 10 por segundo já é mais rápido do que a gente lê.</p>':
    "<p>A <b>model</b> is a file full of numbers. Each number is a <b>parameter</b>, also called a weight. The <mark>B is for billion</mark>: 8B has 8 billion of them.</p><p>A <b>token</b> is a piece of a word. The AI doesn't read letters, it reads tokens.</p><p>It writes one token at a time: it works out the chance of each next one, picks one and starts over with it at the end of the text. That's why speed is measured in tokens per second.</p><p>About 10 per second is already faster than people read.</p>",
  'As porcentagens do desenho são um exemplo inventado, para mostrar a ideia.':
    'The percentages in the drawing are a made-up example, just to show the idea.',
  Quantização: 'Quantization',
  '<p>É <mark>arredondar os números</mark> do modelo para o arquivo ficar menor, como guardar 0,6 no lugar de 0,62.</p><p>Os modelos costumam nascer com 16 bits por parâmetro. Com 4 bits, o arquivo cai para menos de um terço, e a resposta muda pouco. Abaixo disso a qualidade cai rápido.</p><p>No nome do arquivo aparece algo como <b>Q4_K_M</b>: 4 bits na maior parte, e mais bits nas partes sensíveis.</p>':
    "<p>It means <mark>rounding the numbers</mark> in the model to make the file smaller, like storing 0.6 instead of 0.62.</p><p>Models usually start out with 16 bits per parameter. With 4 bits, the file drops to less than a third, and the answer changes little. Below that, quality falls fast.</p><p>In the file name you'll see something like <b>Q4_K_M</b>: 4 bits for most of it, and more bits for the sensitive parts.</p>",
  'Os modelos daqui são todos de 4 bits. É o que o Ollama costuma baixar se você não pedir outro.':
    "The models here are all 4-bit. That's what Ollama usually downloads if you don't ask for another one.",
  'Contexto: a memória da conversa': "Context: the conversation's memory",
  'A janela de contexto mostra só a parte mais nova da conversa':
    'The context window shows only the newest part of the conversation',
  'oi, meu nome é Ana': 'hi, my name is Ana',
  'oi, Ana!': 'hi, Ana!',
  'já saiu': 'already gone',
  'o site caiu, e agora?': "site's down, now what?",
  'veja o log do nginx': 'check the nginx log',
  'deu “permission denied”': 'got “permission denied”',
  'então confira…': 'then check…',
  'a janela: tudo o que ela enxerga agora': 'the window: all it can see right now',
  'como é meu nome? — não sei': "what's my name? — I don't know",
  '<p>Contexto é <mark>tudo o que a IA enxerga de uma vez</mark>: as instruções, a conversa e a resposta que ela está escrevendo.</p><p>Mede-se em tokens. Uns 8 mil dão perto de dez páginas. Quando enche, o começo sai da janela, e ela esquece mesmo.</p><p>A IA não aprende com a conversa. O que parece memória é o texto inteiro sendo mandado de novo a cada pergunta.</p><p>Contexto ocupa VRAM: no modelo de 8B, 8 mil tokens pedem {0} GB.</p>':
    "<p>Context is <mark>everything the AI sees at once</mark>: the instructions, the conversation and the answer it's writing.</p><p>It's measured in tokens. About 8,000 come to around ten pages. When it fills up, the beginning leaves the window, and the AI really does forget it.</p><p>The AI doesn't learn from the conversation. What looks like memory is the whole text being sent again with every question.</p><p>Context takes up VRAM: on the 8B model, 8,000 tokens need {0} GB.</p>",
  'O modelo cabe justo e trava em conversa longa? O contexto passou da VRAM. Diminua um ou outro.':
    'The model barely fits and chokes in a long conversation? The context outgrew the VRAM. Shrink one or the other.',
  'Núcleos, threads e GHz': 'Cores, threads and GHz',
  'Quatro núcleos com duas filas cada um, atendendo tarefas':
    'Four cores with two queues each, handling tasks',
  '4 núcleos, 8 threads': '4 cores, 8 threads',
  'núcleo {0}': 'core {0}',
  'o tempo passa': 'time passes',
  '<p><b>Núcleo</b> é quem trabalha. Um processador de 8 núcleos faz oito coisas de verdade ao mesmo tempo.</p><p><b>Thread</b> é uma fila de tarefas. Muitos núcleos atendem <mark>duas filas</mark>: quando uma espera a memória, ele adianta a outra. Rende mais, mas não dobra.</p><p><b>GHz</b> são as batidas por segundo. 5 GHz são 5 bilhões. Só dá para comparar GHz dentro da mesma família.</p><p>Jogos aproveitam de 6 a 8 núcleos. Servidor com muita gente aproveita bem mais.</p>':
    '<p>A <b>core</b> is what does the work. A processor with 8 cores really does eight things at the same time.</p><p>A <b>thread</b> is a queue of tasks. Many cores serve <mark>two queues</mark>: while one waits for memory, the core moves the other along. You get more done, but not double.</p><p><b>GHz</b> is the number of beats per second. 5 GHz is 5 billion. You can only compare GHz within the same family.</p><p>Games make use of 6 to 8 cores. A server with lots of people makes use of many more.</p>',
  'No terminal, digite nproc: ele conta as threads que você pode usar, não os núcleos.':
    'In the terminal, type nproc: it counts the threads you can use, not the cores.',
  'Soquete: quem encaixa em quem': 'Sockets: what fits what',
  'No AM4 os pinos ficam no processador, no AM5 ficam na placa-mãe':
    "On AM4 the pins are on the processor, on AM5 they're on the motherboard",
  'pinos no processador': 'pins on the processor',
  'furos na placa': 'holes in the board',
  'processador liso': 'flat processor',
  'pinos na placa': 'pins on the board',
  'memória DDR4': 'DDR4 memory',
  'memória DDR5': 'DDR5 memory',
  'não existe adaptador entre os dois': 'no adapter exists between the two',
  '<p>Soquete é o encaixe do processador na placa-mãe. <mark>O nome tem de ser igual</mark> nos dois, senão nem entra. E só o nome não garante: veja no site da placa a lista de processadores, porque às vezes falta atualizar a <b>BIOS</b>.</p><p>No AM4 os pinos estão no processador. No AM5 eles estão na placa. É o lado que não pode entortar.</p><p>A memória também segue a placa: DDR4 e DDR5 têm o corte em lugares diferentes, então uma não entra no lugar da outra.</p><p>Por isso a placa-mãe é a primeira escolha: ela decide o resto.</p>':
    "<p>The socket is where the processor sits on the motherboard. <mark>The name has to be the same</mark> on both, or it won't even go in. And the name alone is no guarantee: check the processor list on the board's website, because sometimes the <b>BIOS</b> needs an update.</p><p>On AM4 the pins are on the processor. On AM5 they're on the board. That's the side that must not bend.</p><p>Memory follows the board too: DDR4 and DDR5 have the notch in different places, so one won't go in the other's slot.</p><p>That's why the motherboard is the first choice: it decides the rest.</p>",
  'Um triângulo dourado no canto do processador mostra o lado certo. Ele deve cair sozinho no lugar, sem força.':
    'A gold triangle on the corner of the processor shows the right way around. It should drop into place on its own, without force.',
  'RAM, VRAM e disco': 'RAM, VRAM and drives',
  'SSD NVMe': 'NVMe SSD',
  'VRAM da 3090': '3090 VRAM',
  '<p class="cad-conta">Tempo para ler um arquivo de <mark>{0} GB</mark></p>':
    '<p class="cad-conta">Time to read a <mark>{0} GB</mark> file</p>',
  'Disco é a gaveta, RAM é a mesa': 'The drive is the drawer, RAM is the desk',
  'disco: a gaveta': 'drive: a drawer',
  'RAM: a mesa': 'RAM: a desk',
  '<p>O <b>disco</b> é a gaveta: guarda tudo, e continua lá sem energia. A <b>RAM</b> é a mesa: só o que está em uso, e <mark>esvazia ao desligar</mark>. A <b>VRAM</b> é a mesa da placa de vídeo.</p><p>Abrir um programa é tirar da gaveta e pôr na mesa. Mesa cheia, o sistema usa o disco no lugar da RAM. Isso é o <b>swap</b>, e tudo fica lento.</p><p>Dois pentes iguais, um em cada canal, são lidos ao mesmo tempo. É o <b>dual channel</b>: dobra a banda da memória, não a velocidade do PC.</p>':
    "<p>The <b>drive</b> is the drawer: it keeps everything, and it's all still there without power. <b>RAM</b> is the desk: only what's in use, and it <mark>empties when you shut down</mark>. <b>VRAM</b> is the graphics card's desk.</p><p>Opening a program means taking it out of the drawer and putting it on the desk. When the desk is full, the system uses the drive in place of RAM. That's <b>swap</b>, and everything gets slow.</p><p>Two matching sticks, one in each channel, are read at the same time. That's <b>dual channel</b>: it doubles the memory's bandwidth, not the PC's speed.</p>",
  'No terminal, free -h mostra a RAM e o swap, e df -h mostra o espaço livre nos discos.':
    'In the terminal, free -h shows RAM and swap, and df -h shows the free space on your disks.',
  'HD, SSD e NVMe': 'Hard drive, SSD and NVMe',
  'Um HD com prato e braço, um SSD SATA e um SSD NVMe':
    'A hard drive with a platter and an arm, a SATA SSD and an NVMe SSD',
  'tem peça que gira': 'has spinning parts',
  'usa dois cabos': 'uses two cables',
  'vai direto na placa': 'right on the board',
  'barato por TB': 'cheap per TB',
  silencioso: 'silent',
  'o mais rápido': 'the fastest',
  '<p><b>HD</b> tem um disco girando e um braço que procura os dados. Barato para guardar muito, ruim para o sistema.</p><p><b>SSD</b> guarda em chips, sem nada que se mexa. É a troca que <mark>mais se sente</mark> em um PC velho.</p><p><b>SATA</b> é o cabo antigo, que na prática para em 550 MB/s. <b>NVMe</b> fala por PCIe, a mesma via da placa de vídeo, quase sempre pelo encaixe M.2.</p><p>Cuidado: M.2 é só o formato. Existe M.2 que por dentro é SATA.</p>':
    "<p>A <b>hard drive</b> has a spinning disk and an arm that looks for the data. Cheap for storing a lot, bad for the system.</p><p>An <b>SSD</b> stores data in chips, with nothing that moves. It's the upgrade you <mark>feel the most</mark> in an old PC.</p><p><b>SATA</b> is the old cable, which in practice stops at 550 MB/s. <b>NVMe</b> talks over PCIe, the same path the graphics card uses, almost always through the M.2 slot.</p><p>Careful: M.2 is only the shape. Some M.2 drives are SATA on the inside.</p>",
  'Uma boa combinação: sistema no NVMe, fotos e cópias nos HDs.':
    'A good mix: system on the NVMe, photos and copies on the hard drives.',
  'RAID não é backup': "RAID isn't a backup",
  'Em RAID 1, um disco queimado não perde nada, mas um arquivo apagado some dos dois':
    'In RAID 1, a dead drive loses nothing, but a deleted file disappears from both',
  'um disco queimou:': 'one drive died:',
  'continua no ar': 'still running',
  'troque o disco': 'swap the drive',
  'alguém apagou as fotos:': 'someone deleted the photos:',
  'sumiu dos dois': 'gone from both',
  'na mesma hora': 'right away',
  cópias: 'copies',
  'tipos de mídia': 'types of media',
  'fora de casa': 'away from home',
  '<p><b>RAID 1</b> grava tudo em dois discos ao mesmo tempo. Se um queima, o outro segura, e ninguém percebe.</p><p>Só que ele copia <mark>o erro também</mark>. Apagou sem querer, pegou vírus ou o programa estragou o arquivo: os dois discos ficam iguais, e errados.</p><p><b>Backup</b> é outra cópia, de antes, em outro lugar.</p><p>A regra é 3-2-1: três cópias, contando a original, em dois tipos de mídia, uma delas fora de casa.</p>':
    '<p><b>RAID 1</b> writes everything to two drives at the same time. If one dies, the other carries on, and nobody notices.</p><p>But it copies <mark>the mistake too</mark>. You deleted something by accident, caught a virus or a program ruined the file: both drives end up the same, and wrong.</p><p>A <b>backup</b> is another copy, from before, somewhere else.</p><p>The rule is 3-2-1: three copies, counting the original, on two types of media, one of them away from home.</p>',
  'Backup que nunca foi restaurado não conta. Teste a volta.':
    "A backup that's never been restored doesn't count. Test the way back.",
  'Cada cabo e os seus pinos': 'Each cable and its pins',
  'Os conectores de energia e de dados vistos de frente':
    'The power and data connectors seen from the front',
  '24 pinos': '24 pins',
  'placa-mãe': 'motherboard',
  '4+4 pinos': '4+4 pins',
  '6+2 pinos': '6+2 pins',
  vídeo: 'graphics',
  '12V-2x6, de 16 pinos': '12V-2x6, 16 pins',
  'placas novas, até 600 W': 'new cards, up to 600 W',
  'energia SATA': 'SATA power',
  '15 contatos': '15 contacts',
  'dados SATA': 'SATA data',
  '7 contatos, é o fininho': '7 contacts, the thin one',
  'o plugue só entra de um lado': 'the plug only goes in one way',
  '<p>Cada pino da tomada entra em uma célula do plugue. A <b>trava</b> do lado faz clique quando chegou no fundo. <mark>Sem clique, não encaixou</mark>, e contato ruim esquenta.</p><p>O do processador (4+4) e o da placa de vídeo (6+2) têm 8 pinos e parecem iguais. Não são: a ordem dos fios é invertida. Se não entra, não force.</p><p>O slot da placa entrega 75 W. Cada cabo de 8 pinos soma até 150 W.</p>':
    "<p>Each pin in the connector goes into a cell of the plug. The <b>latch</b> on the side clicks when it's all the way in. <mark>No click, not plugged in</mark>, and a bad contact heats up.</p><p>The processor's (4+4) and the graphics card's (6+2) both have 8 pins and look the same. They aren't: the order of the wires is reversed. If it won't go in, don't force it.</p><p>The card's slot delivers 75 W. Each 8-pin cable adds up to 150 W more.</p>",
  'Fonte modular: use só os cabos que vieram com ela. O lado da fonte muda de marca para marca e pode queimar tudo.':
    'Modular power supply: use only the cables that came with it. The power supply end changes from brand to brand and can fry everything.',
  'Watts e a folga da fonte': 'Watts and power supply headroom',
  'As peças somam {0} watts, e a fonte certa tem uns 40% a mais':
    'The parts add up to {0} watts, and the right power supply has about 40% more',
  'placa, memória e discos: 60 W': 'board, memory and drives: 60 W',
  'processador: {0} W': 'processor: {0} W',
  'placa de vídeo: {0} W': 'graphics card: {0} W',
  'folga para os picos: 40%': 'headroom for peaks: 40%',
  'fonte de 850 W': '850 W power supply',
  'soma: {0} W': 'total: {0} W',
  '{0} × 1,4 = {1} W': '{0} × 1.4 = {1} W',
  '<p>Watt é o ritmo do gasto de energia. Some tudo e <mark>deixe uns 40% de folga</mark>: a placa de vídeo tem picos bem acima da média, e fonte no limite esquenta e desliga.</p><p>Fonte grande não gasta mais luz. Ela só entrega o que o PC pede.</p><p><b>80 Plus</b> mede o desperdício. Uma Gold aproveita perto de 90% do que tira da tomada. O resto vira calor.</p><p>Em servidor ligado o mês inteiro, watt vira conta. O PC do desenho custaria uns R$ {0} por mês.</p>':
    "<p>Watts are the rate at which energy is used. Add everything up and <mark>leave about 40% of headroom</mark>: the graphics card has peaks well above its average, and a power supply at its limit heats up and shuts off.</p><p>A big power supply doesn't use more electricity. It only delivers what the PC asks for.</p><p><b>80 Plus</b> measures waste. A Gold one makes use of close to 90% of what it draws from the outlet. The rest becomes heat.</p><p>On a server that's on all month, watts become a bill. The PC in the drawing would cost about R$ {0} a month.</p>",
  'Kernel, distro e shell': 'Kernel, distro and shell',
  'Camadas: peças, kernel, programas da distro, shell e você':
    'Layers: parts, kernel, distro programs, shell and you',
  'as peças da máquina': "the machine's parts",
  'kernel: conversa com as peças': 'kernel: talks to the parts',
  'programas da distro': "the distro's programs",
  'shell: entende o que você digita': 'shell: understands what you type',
  você: 'you',
  'cada camada só fala com a vizinha': 'each layer only talks to its neighbor',
  '<p><b>Linux</b>, ao pé da letra, é só o <b>kernel</b>: a parte que fala com as peças e divide memória e processador entre os programas.</p><p><b>Distro</b> é o kernel com programas prontos e <mark>um jeito de instalar mais</mark>:</p><ul><li>Ubuntu e Debian: <code>apt</code></li><li>Fedora: <code>dnf</code></li><li>Arch: <code>pacman</code></li></ul><p><b>Shell</b> é o programa que lê o comando, como o bash. <b>Terminal</b> é a janela onde ele aparece.</p>':
    '<p><b>Linux</b>, strictly speaking, is only the <b>kernel</b>: the part that talks to the hardware and shares memory and processor among the programs.</p><p>A <b>distro</b> is the kernel with ready-made programs and <mark>a way to install more</mark>:</p><ul><li>Ubuntu and Debian: <code>apt</code></li><li>Fedora: <code>dnf</code></li><li>Arch: <code>pacman</code></li></ul><p>The <b>shell</b> is the program that reads the command, like bash. The <b>terminal</b> is the window where it appears.</p>',
  'Aprendeu em uma, sabe usar as outras. cd, ls e grep são iguais em todas; systemctl, em quase todas.':
    'Learn one and you can use the others. cd, ls and grep are the same on all of them; systemctl, on almost all.',
  'IP e porta': 'IP and port',
  'O IP é o endereço do prédio, a porta é o número do apartamento':
    "The IP is the building's address, the port is the apartment number",
  'site com cadeado': 'site with a lock',
  'o prédio é a máquina, e a porta diz com qual programa falar':
    'the machine is the building, and the port picks the program',
  '<p><b>IP</b> é o endereço da máquina na rede. <b>Porta</b> é o número do <mark>apartamento</mark>: diz qual programa atende.</p><p>Cada porta tem um dono só. Dois programas na 80 dão o erro “address already in use”.</p><p><b>127.0.0.1</b> é a própria máquina: só ela consegue bater ali. <b>0.0.0.0</b> quer dizer aceitar visita de qualquer lado.</p><p><b>Firewall</b> é o porteiro. O programa pode estar em casa, e ele não deixa subir.</p>':
    "<p>The <b>IP</b> is the machine's address on the network. The <b>port</b> is the <mark>apartment</mark> number: it says which program answers.</p><p>Each port has only one owner. Two programs on 80 give the error “address already in use”.</p><p><b>127.0.0.1</b> is the machine itself: only it can knock there. <b>0.0.0.0</b> means accepting visitors from anywhere.</p><p>The <b>firewall</b> is the doorman. The program may be home, and he won't let anyone up.</p>",
  'sudo ss -tlnp lista quem atende em cada porta. Sem o sudo, o nome do programa pode não aparecer.':
    "sudo ss -tlnp lists who answers on each port. Without sudo, the program's name may not show up.",
  'SSH e o par de chaves': 'SSH and the key pair',
  'A chave privada fica no seu computador e a pública no servidor':
    'The private key stays on your computer and the public one on the server',
  'seu computador': 'your computer',
  'chave privada': 'private key',
  'nunca sai daqui': 'never leaves here',
  servidor: 'server',
  'chave pública': 'public key',
  'pode espalhar': 'share it freely',
  conversa: 'conversation',
  embaralhada: 'scrambled',
  'seu computador assina com a privada,': 'your computer signs with the private key,',
  'e o servidor confere com a pública': 'and the server checks with the public one',
  '<p><b>SSH</b> abre o terminal de outra máquina pela rede, com a conversa toda embaralhada no caminho.</p><p>Em vez de senha, use um <mark>par de chaves</mark>. A pública é como um cadeado: você põe em quantos servidores quiser. A privada é a chave que abre, e fica só com você.</p><p>Na internet, robôs tentam senhas no SSH o dia inteiro. Com chave, e com a senha desligada, eles não têm o que adivinhar.</p>':
    "<p><b>SSH</b> opens another machine's terminal over the network, with the whole conversation scrambled along the way.</p><p>Instead of a password, use a <mark>key pair</mark>. The public one is like a padlock: you put it on as many servers as you like. The private one is the key that opens it, and it stays only with you.</p><p>On the internet, bots try SSH passwords all day long. With a key, and with passwords turned off, they have nothing to guess.</p>",
  'ssh-keygen cria o par. O arquivo que termina em .pub é o que você pode mandar.':
    'ssh-keygen creates the pair. The file that ends in .pub is the one you can send.',
  'Contêiner e máquina virtual': 'Containers and virtual machines',
  'A máquina virtual leva um sistema inteiro, o contêiner divide o kernel':
    'A virtual machine carries a whole system, a container shares the kernel',
  'máquina virtual': 'virtual machine',
  contêiner: 'container',
  peças: 'parts',
  'sistema da casa': 'host system',
  hipervisor: 'hypervisor',
  banco: 'database',
  'um Linux só': 'just one Linux',
  'pesa gigabytes': 'weighs gigabytes',
  'pesa megabytes': 'weighs megabytes',
  'mais isolada': 'more isolated',
  'liga em um segundo': 'starts in one second',
  '<p>Uma <b>máquina virtual</b> finge ser um computador inteiro, com um sistema próprio dentro.</p><p>Um <b>contêiner</b> é só o programa com tudo o que ele precisa, usando <mark>o kernel que já está ligado</mark>.</p><p><b>Imagem</b> é a receita pronta. Contêiner é a receita em execução. Pode apagar e criar de novo à vontade.</p><p>O que você grava dentro dele some junto. O que precisa ficar vai em um <b>volume</b>.</p>':
    "<p>A <b>virtual machine</b> pretends to be a whole computer, with its own system inside.</p><p>A <b>container</b> is just the program with everything it needs, using <mark>the kernel that's already running</mark>.</p><p>An <b>image</b> is the finished recipe. A container is the recipe in action. You can delete it and create it again as often as you like.</p><p>What you write inside it disappears with it. What has to stay goes in a <b>volume</b>.</p>",
  'No Mac, o Docker liga uma máquina virtual com Linux por baixo. Sem kernel Linux, não há contêiner Linux.':
    "On a Mac, Docker starts a virtual machine with Linux underneath. Without a Linux kernel, there's no Linux container.",
  'Comprar ou alugar': 'Buy or rent',
  'Comprar empata com alugar em uns {0} meses':
    'Buying breaks even with renting in about {0} months',
  'reais gastos': 'reais spent',
  meses: 'months',
  'empata em {0} meses': 'even in {0} months',
  'alugar GPU, 8 h por dia': 'rent a GPU, 8 h a day',
  comprar: 'buy',
  '<p><b>On-premise</b> é o servidor que fica com você. Paga uma vez, e depois só luz e manutenção.</p><p><b>Nuvem</b> é alugar no data center dos outros. Começa em minutos e <mark>paga enquanto usa</mark>, mas a conta não para se você esquecer ligado.</p><p>Uso de vez em quando: alugue. Uso todo dia, por mais de um ano: comprar costuma sair mais barato.</p><p>Também pesa o que não é dinheiro: na nuvem alguém troca o disco queimado por você. Em casa, os dados não saem do lugar.</p>':
    "<p><b>On-premise</b> is the server you keep with you. You pay once, and after that only electricity and maintenance.</p><p>The <b>cloud</b> is renting in someone else's data center. You start in minutes and <mark>pay while you use it</mark>, but the bill doesn't stop if you forget to turn it off.</p><p>Use it now and then: rent. Use it every day, for more than a year: buying usually comes out cheaper.</p><p>Things other than money count too: in the cloud, someone swaps the dead drive for you. At home, the data never leaves the place.</p>",
  'O que é um cluster': 'What a cluster is',
  'Um master ligado a um switch, e o switch ligado a quatro workers':
    'A master connected to a switch, and the switch connected to four workers',
  'cinco computadores comuns, uma máquina só': 'five ordinary computers, one machine',
  '<p>É um grupo de computadores ligados em rede que <mark>trabalham como um só</mark>. Cada um tem o próprio processador e a própria memória.</p><p>O <b>master</b> recebe os pedidos e distribui. Os <b>workers</b> fazem as contas.</p><p>Para que serve: terminar antes, caber algo que não cabe em um só, ou continuar no ar quando um quebra. Cada motivo pede um programa diferente: Slurm para o primeiro, Kubernetes para o último.</p><p>Não precisa de máquina cara. Cinco mini PCs usados e um switch já ensinam tudo o que importa.</p>':
    "<p>It's a group of networked computers that <mark>work as one</mark>. Each one has its own processor and its own memory.</p><p>The <b>master</b> takes the requests and hands them out. The <b>workers</b> do the math.</p><p>What it's for: finishing sooner, fitting something that doesn't fit on just one, or staying up when one breaks. Each reason calls for a different program: Slurm for the first, Kubernetes for the last.</p><p>You don't need expensive machines. Five used mini PCs and a switch already teach everything that matters.</p>",
  'O cluster do jogo copia um de verdade: cinco OptiPlex usados e um switch.':
    'The cluster in the game copies a real one: five used OptiPlex PCs and a switch.',
  'HPC e OpenHPC': 'HPC and OpenHPC',
  'Camadas de um cluster de HPC, da rede até o programa':
    'Layers of an HPC cluster, from the network up to the program',
  'switch, cabos e máquinas': 'switch, cables and machines',
  'Linux igual em todas, vindo pela rede': 'same Linux on all, over the network',
  'pasta compartilhada, relógio e senha': 'shared folder, clock and password',
  'Slurm: a fila': 'Slurm: the queue',
  'MPI: a conversa entre processos': 'MPI: talk between processes',
  'o seu programa': 'your program',
  'o OpenHPC traz o Warewulf, a fila e o MPI': 'OpenHPC brings Warewulf, the queue and MPI',
  '<p><b>HPC</b> é computação de alto desempenho: juntar muitos processadores para resolver <mark>um problema grande só</mark>. Previsão do tempo, simulação de remédio, projeto de avião, treino de IA.</p><p>Um cluster de HPC precisa de várias peças que se entendam: o mesmo Linux em todos, uma pasta que todos veem, relógios acertados e uma fila.</p><p><b>OpenHPC</b> é um conjunto aberto com o Warewulf, a fila e o MPI, já testados juntos. A pasta e o relógio vêm do próprio Linux. Em vez de instalar worker por worker, você cria uma imagem do sistema no master, e cada um carrega pela rede ao ligar.</p>':
    '<p><b>HPC</b> is high-performance computing: joining many processors to solve <mark>a single big problem</mark>. Weather forecasts, drug simulation, aircraft design, AI training.</p><p>An HPC cluster needs several pieces that get along: the same Linux on all of them, a folder everyone sees, clocks in sync and a queue.</p><p><b>OpenHPC</b> is an open collection with Warewulf, the queue and MPI, already tested together. The folder and the clock come from Linux itself. Instead of installing worker by worker, you create one system image on the master, and each worker loads it over the network when it turns on.</p>',
  'Worker sem disco não guarda bagunça: se der problema, reinicie e ele volta limpo.':
    'A diskless worker keeps no clutter: if something goes wrong, restart it and it comes back clean.',
  'Ligar sem disco: PXE': 'Booting diskless: PXE',
  'O worker pergunta quem é, o master reconhece o MAC, manda o endereço e depois o sistema':
    'The worker asks who it is, the master recognizes the MAC, sends the address and then the system',
  'meu MAC é d8:9e…c1. Quem sou eu?': 'my MAC is d8:9e…c1. Who am I?',
  'você é o c1, em 10.10.10.11': "you're c1, at 10.10.10.11",
  'me manda o programa de boot?': 'can you send the boot program?',
  'kernel e imagem inteira': 'kernel and the whole image',
  'o Linux roda todo na memória RAM': 'Linux runs entirely in RAM',
  '<p>Um worker sem sistema liga e <mark>pergunta na rede</mark> de onde carregar. Isso se chama <b>PXE</b>, e se ativa na BIOS.</p><p>Quem responde é o master. Ele reconhece a máquina pelo <b>MAC</b>, o número de fábrica da placa de rede. Por isso alguém precisa <b>cadastrar</b> antes: este MAC se chama c1 e usa este endereço.</p><p>O <b>Warewulf</b> guarda esse cadastro e a <b>imagem</b>, um Linux pronto que todos carregam. Mudou algo? Mude a imagem e reinicie os workers.</p><p>O que vai por cima da imagem, como o endereço de cada um e a chave do munge, fica no <b>overlay</b>.</p>':
    "<p>A worker with no system turns on and <mark>asks the network</mark> where to load one from. That's called <b>PXE</b>, and you enable it in the BIOS.</p><p>The master is the one that answers. It recognizes the machine by its <b>MAC</b>, the network card's factory number. That's why someone has to <b>register</b> it first: this MAC is called c1 and uses this address.</p><p><b>Warewulf</b> keeps that record and the <b>image</b>, a ready-made Linux that they all load. Something changed? Change the image and restart the workers.</p><p>What goes on top of the image, like each one's address and the munge key, lives in the <b>overlay</b>.</p>",
  'Nunca ligue esse switch na rede de casa ou da faculdade: o DHCP do cluster responderia a máquinas dos outros.':
    "Never connect this switch to your home or college network: the cluster's DHCP would answer other people's machines.",
  'Trabalhos entrando em uma fila e indo para os workers livres':
    'Jobs entering a queue and going to the free workers',
  'trabalho {0}': 'job {0}',
  'pede {0}': 'needs {0}',
  'A usa os quatro. B e C esperam a vez.': 'A uses all four. B and C wait their turn.',
  'sbatch põe, squeue olha, scancel tira': 'sbatch adds, squeue shows, scancel removes',
  '<p>Muita gente divide o mesmo cluster. O <b>Slurm</b> guarda os pedidos em uma <mark>fila</mark> e entrega as máquinas quando elas ficam livres.</p><p>Você escreve um arquivo dizendo quantos processos precisa e por quanto tempo, manda com <b>sbatch</b> e vai embora. O resultado aparece em um arquivo.</p><p>O <b>sinfo</b> mostra os workers. <b>idle</b> é livre, <b>alloc</b> é ocupado, <b>drain</b> é fora da fila até alguém liberar, <b>down</b> é fora do ar, com * se não responde.</p><p>É o que roda em mais da metade dos cem maiores supercomputadores, e em boa parte dos treinos de IA.</p>':
    "<p>Lots of people share the same cluster. <b>Slurm</b> keeps the requests in a <mark>queue</mark> and hands over the machines as they become free.</p><p>You write a file saying how many processes you need and for how long, send it with <b>sbatch</b> and walk away. The result shows up in a file.</p><p><b>sinfo</b> shows the workers. <b>idle</b> is free, <b>alloc</b> is busy, <b>drain</b> is out of the queue until someone releases it, <b>down</b> is offline, with a * if it isn't responding.</p><p>It's what runs on more than half of the hundred largest supercomputers, and on a good share of AI training.</p>",
  'srun espera na tela. sbatch deixa na fila. Em cluster de verdade, quase tudo vai por sbatch.':
    'srun waits on the screen. sbatch leaves it in the queue. On a real cluster, almost everything goes through sbatch.',
  'MPI: processos que conversam': 'MPI: processes that talk',
  'Quatro processos somam uma parte cada um e juntam o resultado no processo zero':
    'Four processes add up one part each and combine the result in process zero',
  'cada processo soma a sua fatia': 'each process adds up its slice',
  'processo {0}': 'process {0}',
  '0,785': '0.785',
  '3,14159': '3.14159',
  'uma mensagem só, no fim': 'just one message, at the end',
  'por isso o cálculo de π divide tão bem': "that's why computing π splits so well",
  '<p>Máquinas diferentes não enxergam a memória umas das outras. No <b>MPI</b>, elas trocam <mark>mensagens</mark>.</p><p>O mesmo programa começa várias vezes. Cada cópia recebe um número, o <b>rank</b>, e usa esse número para saber qual parte é a sua.</p><p>As mensagens mais usadas: <b>Send</b> e <b>Recv</b>, de um para outro; <b>Bcast</b>, de um para todos; <b>Reduce</b>, que junta o de todos em um.</p><p>Quanto menos conversa, melhor o programa cresce.</p>':
    "<p>Different machines can't see each other's memory. With <b>MPI</b>, they exchange <mark>messages</mark>.</p><p>The same program starts several times. Each copy gets a number, the <b>rank</b>, and uses that number to know which part is its own.</p><p>The most used messages: <b>Send</b> and <b>Recv</b>, from one to another; <b>Bcast</b>, from one to all; <b>Reduce</b>, which combines everyone's into one.</p><p>The less they talk, the better the program scales.</p>",
  'Você compila com mpicc e espalha com srun. O programa é um só; o que muda é o número de cada cópia.':
    "You compile with mpicc and spread it with srun. There's only one program; what changes is each copy's number.",
  'Por que o ganho acaba': 'Why the gains run out',
  '1,3% não divide': "1.3% can't split",
  '<p>Todo programa tem um pedaço que não dá para dividir: ler a entrada, juntar o resultado, esperar a rede. A <b>lei de Amdahl</b> diz que <mark>esse pedaço vira o teto</mark>.</p><p>Se 10% não divide, o máximo é 10 vezes mais rápido, mesmo com mil máquinas.</p><p>Em um cluster de verdade, o cálculo de π ficou 14,5 vezes mais rápido com 16 processos e 21,5 com 32. De 16 para 32 rendeu menos também por outro motivo: só havia 16 núcleos, e cada um passou a atender dois processos.</p><p>Já a análise de textos ficou <b>mais lenta</b> com 8 workers: distribuir custava mais do que calcular.</p>':
    "<p>Every program has a piece that can't be divided: reading the input, combining the result, waiting for the network. <b>Amdahl's law</b> says that <mark>this piece becomes the ceiling</mark>.</p><p>If 10% can't be divided, the most you get is 10 times faster, even with a thousand machines.</p><p>On a real cluster, computing π got 14.5 times faster with 16 processes and 21.5 with 32. Going from 16 to 32 gained less for another reason too: there were only 16 cores, and each one started serving two processes.</p><p>The text analysis, though, got <b>slower</b> with 8 workers: handing out the work cost more than doing the math.</p>",
  'Antes de comprar mais máquinas, meça quanto do seu programa realmente divide.':
    'Before you buy more machines, measure how much of your program really divides.',
  'A rede é o freio': 'The network is the brake',
  '<p class="cad-conta">Tempo de ida e volta de uma mensagem</p>{0}<p class="cad-conta">1 MB: <mark>0,12 ms</mark> dentro, <mark>19,5 ms</mark> pela rede</p>':
    '<p class="cad-conta">Round-trip time of a message</p>{0}<p class="cad-conta">1 MB: <mark>0.12 ms</mark> inside, <mark>19.5 ms</mark> over the network</p>',
  '1 byte, mesma máquina': '1 byte, same machine',
  '0,25 µs': '0.25 µs',
  '1 byte, pela rede': '1 byte, over the network',
  '1 KB, mesma máquina': '1 KB, same machine',
  '0,36 µs': '0.36 µs',
  '1 KB, pela rede': '1 KB, over the network',
  'Dois processos na mesma máquina e dois em máquinas diferentes':
    'Two processes on the same machine and two on different machines',
  '<p>Falar com um processo da mesma máquina é passar um bilhete. Falar pela rede é mandar uma carta: uma mensagem de 1 byte demora <mark>quase 800 vezes mais</mark>.</p><p>São duas medidas diferentes. A <b>latência</b> é quanto demora para o primeiro byte chegar. A <b>banda</b> é quantos passam por segundo depois disso. No cluster medido, a rede de 1 Gb/s entregou 107 MB/s.</p><p>Muitas mensagens pequenas sofrem com a latência. Junte várias em uma grande.</p><p>Centros de HPC usam redes como a InfiniBand, com latência perto de 1 microssegundo.</p>':
    '<p>Talking to a process on the same machine is like passing a note. Talking over the network is like mailing a letter: a 1-byte message takes <mark>almost 800 times longer</mark>.</p><p>These are two different measures. <b>Latency</b> is how long the first byte takes to arrive. <b>Bandwidth</b> is how many get through per second after that. On the cluster we measured, the 1 Gb/s network delivered 107 MB/s.</p><p>Lots of small messages suffer from latency. Combine several into one big one.</p><p>HPC centers use networks like InfiniBand, with latency close to 1 microsecond.</p>',
  'Medições de um cluster de verdade, com o teste de ping-pong. No jogo, você roda o mesmo teste.':
    'Measurements from a real cluster, with the ping-pong test. In the game, you run the same test.',
  'Uma máquina cai e a cópia dela nasce em outra':
    'A machine goes down and its copy starts on another one',
  'pedido: 3 cópias do site': 'request: 3 copies of the site',
  'máquina {0}': 'machine {0}',
  'a 2 desligou': '2 went down',
  'site novo': 'new site',
  'ninguém precisou acordar de madrugada': 'nobody had to wake up in the night',
  '<p>O Docker cuida de contêineres em uma máquina. O <b>Kubernetes</b> cuida deles em <mark>muitas</mark>.</p><p>Você descreve o que quer: três cópias deste site, com até tanta memória. Ele compara o pedido com a realidade e corrige a diferença. Se uma máquina some, age em uns 5 minutos.</p><p><b>Pod</b> é uma cópia rodando. <b>Deployment</b> é o pedido de quantas. <b>Service</b> é o endereço fixo na frente delas.</p><p>É o padrão do mercado para serviços que não podem cair, e muita empresa roda IA nele. Para uma máquina só, o docker compose é mais simples.</p>':
    "<p>Docker looks after containers on one machine. <b>Kubernetes</b> looks after them on <mark>many</mark>.</p><p>You describe what you want: three copies of this site, with up to this much memory. It compares the request with reality and fixes the difference. If a machine disappears, it acts in about 5 minutes.</p><p>A <b>Pod</b> is one running copy. A <b>Deployment</b> is the request for how many. A <b>Service</b> is the fixed address in front of them.</p><p>It's the industry standard for services that can't go down, and many companies run AI on it. For a single machine, docker compose is simpler.</p>",
  'O k3s é o Kubernetes em um arquivo só. Roda até em Raspberry Pi.':
    'k3s is Kubernetes in a single file. It even runs on a Raspberry Pi.',
  'Spark, Dask e Ray': 'Spark, Dask and Ray',
  'Três ferramentas para dividir trabalho em Python e dados':
    'Three tools for splitting up work in Python and data',
  'tabelas gigantes': 'giant tables',
  'bancos, varejo, relatórios': 'banks, retail, reports',
  'o seu pandas, dividido': 'your pandas, split up',
  'ciência, um time pequeno': 'science, a small team',
  'qualquer função Python': 'any Python function',
  'treinar e servir IA': 'training and serving AI',
  'todos: um chefe, vários trabalhadores, tarefas': 'all: one boss, several workers, tasks',
  '<p>Nem todo trabalho dividido precisa de C e MPI. Estas três deixam você escrever em Python.</p><p><b>Spark</b> aparece em 3 a 4 de cada 10 vagas de engenharia de dados. Corta uma tabela enorme em partes e processa todas juntas.</p><p><b>Dask</b> parece com o pandas e o NumPy. É fácil de começar e menos comum em empresa grande.</p><p><b>Ray</b> espalha qualquer função e sabe lidar com placas de vídeo. Por isso aparece tanto em IA.</p><p>Os três cobram um pedágio por tarefa. Se cada uma dura <mark>menos do que o pedágio</mark>, dividir atrasa.</p>':
    "<p>Not every job you split up needs C and MPI. These three let you write in Python.</p><p><b>Spark</b> appears in 3 to 4 out of every 10 data engineering job openings. It cuts a huge table into parts and processes them all together.</p><p><b>Dask</b> looks like pandas and NumPy. It's easy to start with and less common at big companies.</p><p><b>Ray</b> spreads out any function and knows how to handle graphics cards. That's why it shows up so much in AI.</p><p>All three charge a toll per task. If each task takes <mark>less time than the toll</mark>, splitting slows you down.</p>",
  'Regra de bolso: se os dados cabem na memória de um computador, comece por ele.':
    "Rule of thumb: if the data fits in one computer's memory, start with that computer.",
  'Dividir a IA entre PCs': 'Splitting the AI across PCs',
  '<p class="cad-conta">IA de 32B, que pede <mark>21,9 GB</mark></p>{0}':
    '<p class="cad-conta">32B model, which needs <mark>21.9 GB</mark></p>{0}',
  'não cabe': "doesn't fit",
  '12 GB livres': '12 GB free',
  '24 GB livres': '24 GB free',
  'cabe folgado': 'fits easily',
  '60 GB livres': '60 GB free',
  'As camadas do modelo passam de máquina em máquina':
    "The model's layers pass from machine to machine",
  'uma trabalha, quatro esperam': 'one works, four wait',
  '<p>Um modelo é uma pilha de camadas. Dá para guardar algumas em cada computador e passar a conta adiante, como em uma linha de montagem.</p><p>Isso faz um modelo grande <mark>caber</mark>. Não faz correr: para cada palavra, uma máquina trabalha enquanto as outras esperam, e ainda há a viagem pela rede.</p><p>O llama.cpp faz isso com o RPC. É experimental e não pede senha, então só use em rede isolada.</p><p>Se o modelo já cabe em uma máquina, dividir só atrapalha.</p>':
    "<p>A model is a stack of layers. You can keep a few on each computer and pass the math along, like on an assembly line.</p><p>This makes a big model <mark>fit</mark>. It doesn't make it fast: for each word, one machine works while the others wait, and there's still the trip over the network.</p><p>llama.cpp does this with RPC. It's experimental and doesn't ask for a password, so only use it on an isolated network.</p><p>If the model already fits on one machine, splitting only gets in the way.</p>",
  'Uma placa de vídeo usada costuma render mais do que cinco mini PCs. O cluster vale pelo que ensina.':
    'One used graphics card usually gets more done than five mini PCs. The cluster is worth it for what it teaches.',
  'Um processador com poucos núcleos fortes e uma placa com milhares de núcleos simples':
    'A processor with a few strong cores and a card with thousands of simple cores',
  'poucos, muito espertos': 'few, very smart',
  'milhares, todos iguais': 'thousands, all the same',
  'kernel: a função que todos rodam': 'kernel: the function they all run',
  'cada um com um pedaço dos dados': 'each one with a piece of the data',
  '<p>A placa de vídeo nasceu para pintar milhões de pontos ao mesmo tempo. O <b>CUDA</b> é o que deixa você usar essa força para <mark>qualquer conta</mark>, nas placas da NVIDIA.</p><p>Você escreve uma função, o <b>kernel</b>, e ela roda em milhares de linhas ao mesmo tempo. As linhas são agrupadas em <b>blocos</b>, e os blocos formam a <b>grade</b>.</p><p>Funciona bem quando todos fazem a mesma coisa com dados diferentes. Muito “se isto, senão aquilo” atrapalha, porque as linhas de um grupo andam juntas.</p><p>Nas placas da AMD, o equivalente é o ROCm.</p>':
    '<p>The graphics card was born to paint millions of pixels at the same time. <b>CUDA</b> is what lets you use that power for <mark>any math</mark>, on NVIDIA cards.</p><p>You write a function, the <b>kernel</b>, and it runs in thousands of threads at the same time. The threads are grouped into <b>blocks</b>, and the blocks form the <b>grid</b>.</p><p>It works well when they all do the same thing with different data. A lot of “if this, else that” gets in the way, because the threads in a group move together.</p><p>On AMD cards, the equivalent is ROCm.</p>',
  'Quase ninguém escreve CUDA à mão para usar IA. O Ollama, o PyTorch e o vLLM já fazem isso por você.':
    'Almost nobody writes CUDA by hand to use AI. Ollama, PyTorch and vLLM already do it for you.',
  'CuPy e Numba': 'CuPy and Numba',
  [`<div class="cad-codigo"><b>NumPy, no processador</b><pre>import numpy as np
a = np.random.rand(8000, 8000)
a = a.astype('float32')
np.dot(a, a)</pre><b>CuPy, na placa</b><pre>import cupy as cp
a = cp.random.rand(8000, 8000)
a = a.astype('float32')
cp.dot(a, a)</pre><b>Numba, no seu próprio laço</b><pre>@njit
def soma(n):
    total = 0.0
    for i in range(n):
        total += i * 0.5
    return total</pre></div>`]:
    `<div class="cad-codigo"><b>NumPy, on the processor</b><pre>import numpy as np
a = np.random.rand(8000, 8000)
a = a.astype('float32')
np.dot(a, a)</pre><b>CuPy, on the card</b><pre>import cupy as cp
a = cp.random.rand(8000, 8000)
a = a.astype('float32')
cp.dot(a, a)</pre><b>Numba, in your own loop</b><pre>@njit
def soma(n):
    total = 0.0
    for i in range(n):
        total += i * 0.5
    return total</pre></div>`,
  '<p>O Python é lento em laços, mas é ótimo para mandar os outros trabalharem.</p><p><b>NumPy</b> faz contas com matrizes no processador. <b>CuPy</b> tem <mark>os mesmos nomes</mark>, só que roda na placa. Muitas vezes basta trocar o np por cp. Use <b>float32</b>: em placa de jogo, float64 chega a ser 64 vezes mais lento.</p><p><b>Numba</b> é para quando a conta não existe pronta. Ele traduz a sua função para código de máquina na primeira chamada, que demora mais, e daí em diante ela voa. Com <b>@cuda.jit</b>, do numba-cuda, traduz para a placa.</p>':
    "<p>Python is slow at loops, but it's great at getting others to work.</p><p><b>NumPy</b> does matrix math on the processor. <b>CuPy</b> has <mark>the same names</mark>, only it runs on the card. Often you just swap np for cp. Use <b>float32</b>: on a gaming card, float64 can be as much as 64 times slower.</p><p><b>Numba</b> is for when the math you need doesn't come ready-made. It translates your function into machine code on the first call, which takes longer, and from then on it flies. With <b>@cuda.jit</b>, from numba-cuda, it translates for the card.</p>",
  'Ordem para tentar: a função pronta do NumPy, depois CuPy, depois Numba. CUDA à mão só no fim.':
    "Order to try: NumPy's ready-made function, then CuPy, then Numba. CUDA by hand only at the end.",
  'O preço de copiar': 'The price of copying',
  '2.000 × 2.000': '2,000 × 2,000',
  '8.000 × 8.000': '8,000 × 8,000',
  '<p>A placa só trabalha com o que está na VRAM dela. Os dados precisam <mark>viajar pelo PCIe</mark> antes, e a resposta precisa voltar.</p><p>O PCIe passa de 16 a 64 GB por segundo, conforme a geração. A VRAM lê centenas. A viagem é o trecho lento.</p><p>Com pouca conta, o processador termina antes de a cópia acabar. Com muita conta, a cópia some no total e a placa ganha de longe.</p><p>Por isso: copie uma vez, faça muita coisa lá dentro e só traga de volta o resultado.</p>':
    "<p>The card only works with what's in its VRAM. The data has to <mark>travel over PCIe</mark> first, and the answer has to come back.</p><p>PCIe moves 16 to 64 GB per second, depending on the generation. VRAM reads hundreds. The trip is the slow stretch.</p><p>With a little math, the processor finishes before the copy is done. With a lot of math, the copy vanishes in the total and the card wins by far.</p><p>So: copy once, get a lot done in there and only bring back the result.</p>",
  'É também por isso que a IA fica lenta quando uma parte do modelo sobra na RAM.':
    "That's also why AI gets slow when part of the model spills over into RAM.",
  'Medir sem se enganar': 'Measuring it right',
  'Sem esperar a placa, o cronômetro para antes de o trabalho acabar':
    "If you don't wait for the card, the stopwatch stops before the work is done",
  'a placa ainda está calculando': 'the card is still calculating',
  'o relógio parou aqui': 'the clock stopped here',
  'a placa calcula, e você espera': 'the card calculates, and you wait',
  'o relógio para aqui': 'the clock stops here',
  'synchronize() espera a placa': 'synchronize() waits for the card',
  '<p>Quando o programa chama a placa, ele <mark>não espera</mark>: deixa o pedido e segue. Se você parar o cronômetro ali, vai medir só o tempo de pedir.</p><p>Quatro cuidados:</p><p><b>Sincronize</b> antes de parar o relógio.</p><p><b>Aqueça</b>: descarte a primeira rodada, que inclui carregar e traduzir.</p><p><b>Repita</b> e use o valor do meio, não o melhor.</p><p><b>Conte a cópia</b>, se no uso real ela também vai existir.</p>':
    "<p>When the program calls the card, it <mark>doesn't wait</mark>: it leaves the request and moves on. If you stop the stopwatch there, you'll only measure the time it took to ask.</p><p>Four precautions:</p><p><b>Synchronize</b> before you stop the clock.</p><p><b>Warm up</b>: throw out the first run, which includes loading and translating.</p><p><b>Repeat</b> and use the middle value, not the best one.</p><p><b>Count the copy</b>, if it will be there in real use too.</p>",
  'Resultado bom demais quase sempre é erro de medição. No jogo, você provoca esse erro de propósito.':
    "A result that's too good is almost always a measurement error. In the game, you cause that error on purpose.",
  'Um modelo em várias placas': 'One model on several cards',
  'Duas formas de dividir: cada camada cortada ao meio, ou metade das camadas em cada placa':
    'Two ways to split: each layer cut in half, or half of the layers on each card',
  'cortar cada camada': 'cut each layer',
  'placa 1': 'card 1',
  'placa 2': 'card 2',
  'repartir as camadas': 'split up the layers',
  'amarelo: placa 1, azul: 2': 'yellow: card 1, blue: 2',
  'conversa o tempo todo': 'talks all the time',
  'placas na mesma máquina': 'cards in one machine',
  'conversa uma vez': 'talks once',
  'máquinas diferentes': 'different machines',
  '<p>Quando o modelo não cabe em uma placa, há duas formas de cortar.</p><p><b>Tensor parallel</b> corta cada camada em fatias. As placas trabalham juntas e acelera, mas elas <mark>conversam a cada camada</mark>. Só compensa com ligação rápida, dentro da mesma máquina.</p><p><b>Pipeline parallel</b> dá um bloco de camadas para cada placa. Conversa pouco, então aguenta a rede. Uma pessoa sozinha não ganha velocidade, mas várias ao mesmo tempo mantêm todas as placas ocupadas.</p><p>No vLLM: tensor-parallel-size é o número de placas por máquina, e pipeline-parallel-size é o número de máquinas.</p>':
    "<p>When the model doesn't fit on one card, there are two ways to cut it.</p><p><b>Tensor parallel</b> cuts each layer into slices. The cards work together and it speeds up, but they <mark>talk at every layer</mark>. It only pays off with a fast link, inside the same machine.</p><p><b>Pipeline parallel</b> gives each card a block of layers. It talks little, so it can cope with the network. One person alone gets no extra speed, but several at the same time keep all the cards busy.</p><p>In vLLM: tensor-parallel-size is the number of cards per machine, and pipeline-parallel-size is the number of machines.</p>",
  'A conversa entre as máquinas do vLLM não é criptografada. Deixe em uma rede só delas.':
    "The traffic between vLLM machines isn't encrypted. Keep them on a network of their own.",
  'Muita gente ao mesmo tempo': 'Lots of people at once',
  '1 pessoa': '1 person',
  '<p class="cad-conta">{0} no mesmo lote</p>': '<p class="cad-conta">{0} in the same batch</p>',
  ' conversas': ' conversations',
  'Uma conversa': 'One conversation',
  'O servidor todo': 'The whole server',
  'Cada pessoa': 'Each person',
  '<p>Para escrever uma palavra, a placa lê o modelo inteiro. Se 32 pessoas esperam uma palavra cada, dá para fazer as 32 <mark>na mesma leitura</mark>. Isso é o lote.</p><p>O <b>vLLM</b> monta o lote o tempo todo: quem termina sai, quem chega entra, sem esperar os outros.</p><p>O total sobe muito e cada pessoa perde um pouco. É a diferença entre um programa para você e um para a empresa.</p><p><b>Ollama</b> para uso próprio ou de poucos. <b>vLLM</b> quando muita gente usa ao mesmo tempo.</p>':
    "<p>To write one word, the card reads the whole model. If 32 people are each waiting for a word, it can do all 32 <mark>in the same read</mark>. That's the batch.</p><p><b>vLLM</b> builds the batch all the time: whoever finishes leaves, whoever arrives joins, without waiting for the others.</p><p>The total goes up a lot and each person loses a little. That's the difference between a program for you and one for the company.</p><p><b>Ollama</b> for your own use or a few people. <b>vLLM</b> when lots of people use it at the same time.</p>",
  'Números estimados. O que importa é o formato: o total sobe rápido no começo e depois estabiliza.':
    'Estimated numbers. What matters is the shape: the total climbs fast at first and then levels off.',
  processador: 'processor',
  fotos: 'photos',
  fila: 'queue',
  outro: 'another',
  manda: 'leads',
  calcula: 'computes',
  errado: 'wrong',
  certo: 'right',
  pede: 'asks',
  'Preço de referência': 'Reference price',
  'Conta: 40% da carga, kWh a R$ 1. É a mediana da ANEEL, R$ 0,81, mais uns impostos.':
    'Bill: 40% load, R$ 1 per kWh. That is the ANEEL median, R$ 0.81, plus some taxes.',
  'Tailscale: alcançar a sua casa da rua': 'Tailscale: reach your home from outside',
  'O notebook na rua fala direto com o servidor de casa, por um túnel criptografado':
    'The laptop outside talks straight to the server at home, through an encrypted tunnel',
  'sua casa': 'your home',
  roteador: 'router',
  'na rua, no 4G': 'out, on 4G',
  notebook: 'laptop',
  'túnel criptografado': 'encrypted tunnel',
  'só apresenta um ao outro:': 'only introduces them:',
  'os seus arquivos não passam por ele abertos': 'it never sees your files in the clear',
  '<p>Em casa, o seu servidor tem um endereço como 192.168.0.50. Ele <mark>só existe dentro da sua rede</mark>. Da rua, ninguém chega nele.</p><p>O <b>Tailscale</b> junta os seus aparelhos em uma rede particular. Cada um ganha um endereço que começa com 100 e funciona de qualquer lugar.</p><p>A conversa vai criptografada, direto de um aparelho ao outro sempre que dá. O roteador continua com as portas fechadas.</p><p>É diferente de pôr um site no ar: aqui só entra quem está na sua conta.</p>':
    '<p>At home, your server has an address like 192.168.0.50. It <mark>only exists inside your network</mark>. From outside, nobody gets to it.</p><p><b>Tailscale</b> joins your devices into a private network. Each one gets an address that starts with 100 and works from anywhere.</p><p>The traffic is encrypted, straight from one device to the other whenever possible. The router keeps its ports closed.</p><p>It is not like putting a site online: only those in your account get in.</p>',
  'tailscale status mostra quem está na rede. tailscale ip -4 mostra o endereço deste.':
    'tailscale status shows who is on the network. tailscale ip -4 shows the address of this one.',
  'Preços de referência de {0}: PC com RTX 3090 por R$ {1}, GPU A10 a R$ {2} por mês.':
    'Reference prices from {0}: PC with an RTX 3090 for R$ {1}, A10 GPU for R$ {2} a month.',
};
