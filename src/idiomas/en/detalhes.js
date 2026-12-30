// Inglês dos detalhes do caderno (src/telas/caderno/detalhes.js).
export default {
  'Quanto um modelo pede': 'How much a model needs',
  '<p>Cada parâmetro guardado em 16 bits ocupa 2 bytes. Então a conta é fácil: bilhões de parâmetros × 2 = gigabytes. Em 4 bits, cai para menos de um terço.</p><table><thead><tr><th>Modelo</th><th>16 bits</th><th>4 bits</th></tr></thead><tbody><tr><td>8B</td><td>16 GB</td><td>4,9 GB</td></tr><tr><td>70B</td><td>140 GB</td><td>43 GB</td></tr></tbody></table>':
    '<p>Each parameter stored in 16 bits takes 2 bytes. So the math is easy: billions of parameters × 2 = gigabytes. In 4 bits, it drops to less than a third.</p><table><thead><tr><th>Model</th><th>16 bits</th><th>4 bits</th></tr></thead><tbody><tr><td>8B</td><td>16 GB</td><td>4.9 GB</td></tr><tr><td>70B</td><td>140 GB</td><td>43 GB</td></tr></tbody></table>',
  'O que mais ocupa espaço': 'What else takes up space',
  '<p>Os dois maiores gastos são os <b>pesos</b> do modelo e o <b>cache KV</b>, que é a conversa guardada. Os pesos não mudam de tamanho. A conversa cresce a cada token, então um modelo que coube no começo pode deixar de caber no meio do papo.</p>':
    "<p>The two biggest costs are the model's <b>weights</b> and the <b>KV cache</b>, which is the stored conversation. The weights never change size. The conversation grows with every token, so a model that fit at the start may stop fitting halfway through the chat.</p>",
  'Como saber se coube': 'How to tell if it fit',
  '<p>No Ollama, digite <code>ollama ps</code>. “100% GPU” quer dizer que está tudo na placa. “48%/52% CPU/GPU” quer dizer que quase metade foi parar na RAM, e é aí que fica lento.</p>':
    '<p>In Ollama, type <code>ollama ps</code>. “100% GPU” means everything is on the card. “48%/52% CPU/GPU” means almost half ended up in RAM, and that is when it gets slow.</p>',
  'E nos jogos': 'And in games',
  '<p>O Windows dá a cada programa um limite de memória de vídeo, que muda conforme o que mais está aberto. O jogo que passa do limite pode ser congelado por instantes para os outros rodarem. Se der travadinhas, baixe as texturas.</p>':
    '<p>Windows gives each program a video memory budget, which changes with whatever else is open. A game that goes over it may be frozen for moments so the others can run. If it stutters, lower the textures.</p>',
  'Hugging Face: memória e velocidade em modelos de linguagem (em inglês)':
    'Hugging Face: memory and speed in language models',
  'Ollama: perguntas frequentes (em inglês)': 'Ollama: frequently asked questions',
  'Microsoft: memória de vídeo no Direct3D 12 (em inglês)':
    'Microsoft: video memory in Direct3D 12',
  'Quatro linhas da ficha': 'Four lines on the spec sheet',
  '<p>Antes de comprar, procure estas quatro na página do fabricante:</p><table><thead><tr><th>Placa</th><th>VRAM</th><th>Barramento</th><th>Energia</th></tr></thead><tbody><tr><td>RTX 3060</td><td>12 GB</td><td>192 bits</td><td>170 W</td></tr><tr><td>RTX 3090</td><td>24 GB</td><td>384 bits</td><td>350 W</td></tr><tr><td>RTX 5080</td><td>16 GB</td><td>256 bits</td><td>360 W</td></tr></tbody></table>':
    "<p>Before buying, look for these four on the maker's page:</p><table><thead><tr><th>Card</th><th>VRAM</th><th>Bus</th><th>Power</th></tr></thead><tbody><tr><td>RTX 3060</td><td>12 GB</td><td>192 bits</td><td>170 W</td></tr><tr><td>RTX 3090</td><td>24 GB</td><td>384 bits</td><td>350 W</td></tr><tr><td>RTX 5080</td><td>16 GB</td><td>256 bits</td><td>360 W</td></tr></tbody></table>",
  'De onde sai a velocidade': 'Where the speed comes from',
  '<p><b>Barramento</b> é quantos fios ligam o chip à memória. Divida por 8 e multiplique pela velocidade de cada fio. Na RTX 5080: 256 ÷ 8 × 30 Gb/s = 960 GB/s. Um barramento largo com memória antiga pode empatar com um estreito e novo.</p>':
    '<p>The <b>bus</b> is how many wires connect the chip to the memory. Divide by 8 and multiply by the speed of each wire. On the RTX 5080: 256 ÷ 8 × 30 Gb/s = 960 GB/s. A wide bus with older memory can match a narrow, newer one.</p>',
  'O mesmo nome pode enganar': 'The same name can mislead',
  '<p>Existe RTX 3060 de 12 GB e de 8 GB. No anúncio, as duas aparecem só como “RTX 3060”. Confira sempre a quantidade de memória da versão exata.</p>':
    '<p>There is an RTX 3060 with 12 GB and one with 8 GB. In a listing, both show up as just “RTX 3060”. Always check how much memory that exact version has.</p>',
  'A placa também escolhe a fonte': 'The card also picks the power supply',
  '<p>O fabricante diz a potência mínima da fonte para o PC inteiro. Para a RTX 5080, a NVIDIA pede 850 W. Uma placa usada barata pode sair cara se a fonte tiver de ir junto.</p>':
    '<p>The maker states the minimum power supply for the whole PC. For the RTX 5080, NVIDIA asks for 850 W. A cheap used card can turn out expensive if the power supply has to go with it.</p>',
  'NVIDIA: compare todas as placas GeForce (em inglês)': 'NVIDIA: compare all GeForce cards',
  'Lado a lado': 'Side by side',
  '<table><thead><tr><td></td><th>Processador</th><th>Placa de vídeo</th></tr></thead><tbody><tr><td>Threads</td><td>dezenas</td><td>milhares</td></tr><tr><td>Cada uma</td><td>rápida</td><td>mais lenta</td></tr><tr><td>Gasta o chip em</td><td>cache e controle</td><td>contas</td></tr></tbody></table>':
    '<table><thead><tr><td></td><th>Processor</th><th>Graphics card</th></tr></thead><tbody><tr><td>Threads</td><td>dozens</td><td>thousands</td></tr><tr><td>Each one</td><td>fast</td><td>slower</td></tr><tr><td>Spends the chip on</td><td>cache and control</td><td>math</td></tr></tbody></table>',
  'Latência ou vazão': 'Latency or throughput',
  '<p><b>Latência</b> é o tempo até uma tarefa terminar. <b>Vazão</b> é quantas terminam por segundo. O processador foi feito para a primeira, e a placa de vídeo, para a segunda. É a diferença entre uma moto e um ônibus: a moto chega antes, o ônibus leva mais gente.</p>':
    '<p><b>Latency</b> is the time until one task finishes. <b>Throughput</b> is how many finish per second. The processor was made for the first, and the graphics card for the second. It is the difference between a motorbike and a bus: the bike gets there first, the bus carries more people.</p>',
  'Os dois trabalham juntos': 'They work together',
  '<p>Todo programa começa no processador. Ele prepara os dados, manda a parte repetitiva para a placa e continua com o resto. Se quase tudo no programa depende do passo anterior, a placa não ajuda.</p>':
    '<p>Every program starts on the processor. It prepares the data, sends the repetitive part to the card and carries on with the rest. If almost everything in the program depends on the previous step, the card does not help.</p>',
  'Por que a IA combina com a placa': 'Why AI suits the card',
  '<p>Uma camada de rede neural é uma grande multiplicação de matrizes. Cada número do resultado pode ser calculado sem esperar os vizinhos, e as contas são todas iguais. É quase o mesmo trabalho de pintar pontos na tela.</p>':
    '<p>A neural network layer is one big matrix multiplication. Each number in the result can be computed without waiting for its neighbors, and the operations are all the same. It is almost the same job as painting dots on the screen.</p>',
  'NVIDIA: introdução ao CUDA, processador e placa (em inglês)':
    'NVIDIA: introduction to CUDA, processor and card',
  'NVIDIA: a diferença entre CPU e GPU (em inglês)':
    'NVIDIA: the difference between a CPU and a GPU',
  'A resposta tem duas fases': 'The answer has two phases',
  '<p><b>Ler a pergunta:</b> o texto inteiro já é conhecido, então a placa calcula tudo em paralelo e fica cheia de trabalho.</p><p><b>Escrever:</b> sai um token por vez, e cada um depende do anterior. O chip passa boa parte do tempo esperando os dados chegarem.</p><p>Por isso há uma pausa antes da primeira palavra e um ritmo constante depois dela.</p>':
    '<p><b>Reading the question:</b> the whole text is already known, so the card computes everything in parallel and stays fully busy.</p><p><b>Writing:</b> one token comes out at a time, and each depends on the one before. The chip spends much of the time waiting for data to arrive.</p><p>That is why there is a pause before the first word and a steady pace after it.</p>',
  'A conta com números': 'The math with numbers',
  '<p>A RTX 5080 lê 960 GB/s. Um modelo de 8B em 4 bits tem 4,9 GB. 960 ÷ 4,9 dá 196 leituras por segundo, no limite. Com os 60% desta página, são uns 118 tokens por segundo.</p>':
    "<p>The RTX 5080 reads 960 GB/s. An 8B model in 4 bits is 4.9 GB. 960 ÷ 4.9 gives 196 reads per second, at most. With this page's 60%, that is about 118 tokens per second.</p>",
  'O que deixa mais rápido': 'What makes it faster',
  '<p>Diminuir o que é lido: um modelo menor ou com menos bits. Aproveitar a mesma leitura para várias pessoas, que é o lote. Ou trocar por uma memória mais rápida. Só um chip com mais núcleos, com a mesma memória, muda pouco a escrita.</p>':
    '<p>Reading less: a smaller model or fewer bits. Using the same read for several people, which is batching. Or moving to faster memory. Just a chip with more cores, on the same memory, changes little when writing.</p>',
  'NVIDIA: como acelerar a resposta de um modelo (em inglês)':
    "NVIDIA: how to speed up a model's answers",
  'Quanto tempo há para cada quadro': 'How much time each frame gets',
  '<table><thead><tr><th>Por segundo</th><th>Tempo de cada um</th></tr></thead><tbody><tr><td>30</td><td>33,3 ms</td></tr><tr><td>60</td><td>16,7 ms</td></tr><tr><td>120</td><td>8,3 ms</td></tr><tr><td>240</td><td>4,2 ms</td></tr></tbody></table><p>De 30 para 60 você ganha 16,7 ms por quadro. De 120 para 240, só 4,2. Por isso a diferença se nota cada vez menos.</p>':
    '<table><thead><tr><th>Per second</th><th>Time for each</th></tr></thead><tbody><tr><td>30</td><td>33.3 ms</td></tr><tr><td>60</td><td>16.7 ms</td></tr><tr><td>120</td><td>8.3 ms</td></tr><tr><td>240</td><td>4.2 ms</td></tr></tbody></table><p>From 30 to 60 you gain 16.7 ms per frame. From 120 to 240, only 4.2. That is why the difference is less and less noticeable.</p>',
  'A média esconde a travada': 'The average hides the stutter',
  '<p>O número na tela é uma média de vários segundos. Uma explosão pode demorar bem mais que a cena anterior, e a média quase não muda. Se a média está alta e o jogo engasga, olhe o tempo de cada quadro.</p>':
    '<p>The number on screen is an average over several seconds. An explosion can take much longer than the scene before it, and the average barely moves. If the average is high and the game hitches, look at the time of each frame.</p>',
  'Imagem cortada ao meio': 'Picture cut in half',
  '<p>Quando a placa e o monitor andam em ritmos diferentes, a tela mostra pedaços de dois quadros. O <b>V-Sync</b> resolve segurando a placa, mas atrasa a resposta. O <b>G-Sync</b> e outros de taxa variável fazem o contrário: é o monitor que espera o quadro.</p>':
    '<p>When the card and the monitor run at different rates, the screen shows pieces of two frames. <b>V-Sync</b> fixes it by holding the card back, but delays the response. <b>G-Sync</b> and other variable refresh systems do the opposite: the monitor waits for the frame.</p>',
  'Do clique até a tela': 'From the click to the screen',
  '<p>Seu clique passa pelo mouse, pelo processador, por uma fila, pela placa e pelo monitor. Mais quadros por segundo encurtam esse caminho, mesmo em um monitor que não mostra todos eles.</p>':
    '<p>Your click goes through the mouse, the processor, a queue, the card and the monitor. More frames per second shorten that path, even on a monitor that does not show them all.</p>',
  'NVIDIA: o que são quadros por segundo (em inglês)': 'NVIDIA: what frames per second are',
  'NVIDIA: como diminuir o atraso do sistema (em inglês)': 'NVIDIA: how to reduce system latency',
  'Como nascem os tokens': 'Where tokens come from',
  '<p>O método mais usado se chama <b>BPE</b>. Ele começa com letras soltas e vai juntando o par que mais aparece nos textos, até a lista chegar ao tamanho escolhido. A do GPT-2 tem 50.257 tokens. Llama, Gemma e Qwen2 usam o mesmo método.</p>':
    "<p>The most common method is called <b>BPE</b>. It starts from single letters and keeps joining the pair that appears most in the texts, until the list reaches the chosen size. GPT-2's has 50,257 tokens. Llama, Gemma and Qwen2 use the same method.</p>",
  'Palavra rara vira pedaços': 'Rare words become pieces',
  '<p>Palavra comum costuma ser um token só. Palavra rara é quebrada em partes conhecidas: o inglês “annoyingly” pode virar “annoying” + “ly”. Assim o modelo lida até com palavra que nunca viu.</p>':
    '<p>A common word is usually a single token. A rare one is broken into known parts: “annoyingly” can become “annoying” + “ly”. That way the model copes even with words it has never seen.</p>',
  'O modelo só vê números': 'The model only sees numbers',
  '<p>Cada token tem um número na lista, e é esse número que entra no modelo. Cada família tem a sua lista. O mesmo texto pode dar, por exemplo, 100 tokens em um modelo e 130 em outro. Então só compare velocidades com o mesmo modelo.</p>':
    '<p>Each token has a number in the list, and that number is what goes into the model. Each family has its own list. The same text can be, say, 100 tokens in one model and 130 in another. So only compare speeds using the same model.</p>',
  'Como ele escolhe o próximo': 'How it picks the next one',
  '<p>Pegar sempre o mais provável funciona em resposta curta, mas em texto longo ele começa a se repetir. Por isso é comum <b>sortear</b>, dando mais chance aos mais prováveis. É também por isso que a mesma pergunta pode ter respostas diferentes.</p>':
    '<p>Always taking the most likely one works for short answers, but in long text it starts to repeat itself. So it is common to <b>draw</b> one, giving better odds to the likelier ones. That is also why the same question can get different answers.</p>',
  'Hugging Face: curso gratuito, capítulo de tokenizadores':
    'Hugging Face: free course, tokenizers chapter',
  'https://huggingface.co/learn/llm-course/pt/chapter2/4':
    'https://huggingface.co/learn/llm-course/chapter2/4',
  'Hugging Face: como cada método corta o texto (em inglês)':
    'Hugging Face: how each method splits text',
  'Hugging Face: formas de escolher o próximo token (em inglês)':
    'Hugging Face: ways to pick the next token',
  'O que é guardado': 'What gets stored',
  '<p>Com 8 bits há 256 valores possíveis. Com 4 bits, só 16. O arquivo guarda um número inteiro pequeno e uma <b>escala</b>, que diz quanto vale cada degrau. No exemplo do guia, 0,5 vira o inteiro 11, e na volta sai 0,494. Esse errinho é o preço.</p>':
    "<p>With 8 bits there are 256 possible values. With 4 bits, only 16. The file stores a small whole number and a <b>scale</b>, which says how much each step is worth. In the guide's example, 0.5 becomes the integer 11, and comes back as 0.494. That small error is the price.</p>",
  'Por que em blocos': 'Why in blocks',
  '<p>Um único peso muito grande estica a régua e piora todos os outros. Por isso os pesos são divididos em blocos pequenos, cada um com a própria escala. Custa um pouco de espaço, e é por isso que o Q4 gasta mais do que 4 bits por peso.</p>':
    '<p>A single very large weight stretches the ruler and makes all the others worse. So the weights are split into small blocks, each with its own scale. That costs some space, and it is why Q4 uses more than 4 bits per weight.</p>',
  'O mesmo modelo em quatro tamanhos': 'The same model in four sizes',
  '<table><thead><tr><th>Formato</th><th>Bits por peso</th><th>Arquivo</th></tr></thead><tbody><tr><td>F16</td><td>16</td><td>14,96 GiB</td></tr><tr><td>Q8_0</td><td>8,5</td><td>7,95 GiB</td></tr><tr><td>Q4_K_M</td><td>4,9</td><td>4,58 GiB</td></tr><tr><td>Q2_K</td><td>3,2</td><td>2,95 GiB</td></tr></tbody></table><p>São as medidas do llama.cpp para o Llama 3.1 de 8B. Um GiB tem 1,07 GB, então 4,58 GiB são 4,9 GB.</p>':
    "<table><thead><tr><th>Format</th><th>Bits per weight</th><th>File</th></tr></thead><tbody><tr><td>F16</td><td>16</td><td>14.96 GiB</td></tr><tr><td>Q8_0</td><td>8.5</td><td>7.95 GiB</td></tr><tr><td>Q4_K_M</td><td>4.9</td><td>4.58 GiB</td></tr><tr><td>Q2_K</td><td>3.2</td><td>2.95 GiB</td></tr></tbody></table><p>These are llama.cpp's measurements for Llama 3.1 8B. One GiB is 1.07 GB, so 4.58 GiB is 4.9 GB.</p>",
  'Também fica mais rápido': 'It also gets faster',
  '<p>Menos bits, menos dados para ler a cada token. No mesmo teste, o F16 escreveu 29 tokens por segundo, e o Q4_K_M, 72.</p>':
    '<p>Fewer bits, less data to read for each token. In the same test, F16 wrote 29 tokens per second, and Q4_K_M wrote 72.</p>',
  'Hugging Face: como a quantização funciona (em inglês)': 'Hugging Face: how quantization works',
  'llama.cpp: tamanhos e medidas de cada formato (em inglês)':
    'llama.cpp: sizes and measurements for each format',
  'O que ocupa a memória': 'What takes up the memory',
  '<p>Para não reler a conversa a cada palavra, o modelo guarda o que já calculou de cada token. É o <b>cache KV</b>. Sem ele, escrever o milésimo token exigiria refazer as contas dos 999 anteriores.</p>':
    '<p>To avoid rereading the conversation for every word, the model stores what it already computed for each token. That is the <b>KV cache</b>. Without it, writing the thousandth token would mean redoing the math for the previous 999.</p>',
  'Quanto cresce': 'How much it grows',
  '<p>Cresce em linha reta: o dobro de tokens, o dobro de memória. No Llama 2 de 7B, 4.096 tokens em 16 bits ocupam cerca de 2 GB. Os modelos mudam bastante nisso, então veja o do seu.</p>':
    '<p>It grows in a straight line: twice the tokens, twice the memory. On Llama 2 7B, 4,096 tokens in 16 bits take about 2 GB. Models vary a lot here, so check yours.</p>',
  'O padrão do Ollama': "Ollama's default",
  '<table><thead><tr><th>VRAM</th><th>Contexto</th></tr></thead><tbody><tr><td>menos de 24 GB</td><td>4 mil</td></tr><tr><td>24 a 48 GB</td><td>32 mil</td></tr><tr><td>48 GB ou mais</td><td>256 mil</td></tr></tbody></table><p>Para programar ou usar agentes, o Ollama recomenda pelo menos 64 mil. Dá para mudar com <code>OLLAMA_CONTEXT_LENGTH</code>.</p>':
    '<table><thead><tr><th>VRAM</th><th>Context</th></tr></thead><tbody><tr><td>under 24 GB</td><td>4k</td></tr><tr><td>24 to 48 GB</td><td>32k</td></tr><tr><td>48 GB or more</td><td>256k</td></tr></tbody></table><p>For coding or agents, Ollama recommends at least 64k. You can change it with <code>OLLAMA_CONTEXT_LENGTH</code>.</p>',
  'Como caber mais': 'How to fit more',
  '<p>O cache também pode ser arredondado. Com <code>OLLAMA_KV_CACHE_TYPE=q8_0</code>, ele cai para perto da metade, com perda bem pequena segundo o Ollama. Outra saída é começar uma conversa nova quando o assunto muda.</p>':
    '<p>The cache can be rounded too. With <code>OLLAMA_KV_CACHE_TYPE=q8_0</code>, it drops to about half, with a very small loss according to Ollama. Another way out is to start a new conversation when the subject changes.</p>',
  'Ollama: tamanho do contexto (em inglês)': 'Ollama: context length',
  'Hugging Face: como o cache funciona (em inglês)': 'Hugging Face: how the cache works',
  'O que acontece em uma batida': 'What happens in one tick',
  '<p>GHz conta batidas, não trabalho pronto. Em uma batida, o núcleo pode terminar várias instruções, e outra instrução pode levar várias batidas. Um projeto mais novo faz mais por batida. Por isso um processador atual de 4 GHz pode ganhar de um antigo de 5.</p>':
    '<p>GHz counts ticks, not finished work. In one tick, a core may finish several instructions, and another instruction may take several ticks. A newer design does more per tick. That is why a current 4 GHz processor can beat an old 5 GHz one.</p>',
  'Base e turbo': 'Base and turbo',
  '<p>A ficha traz dois números. <b>Base</b> é o ritmo normal de trabalho. <b>Turbo</b> é o máximo que ele alcança quando a energia e a temperatura deixam. O Ryzen 7 7800X3D vai de 4,2 a 5 GHz. Com cooler ruim, o turbo dura pouco.</p>':
    '<p>The spec sheet has two numbers. <b>Base</b> is the normal working pace. <b>Turbo</b> is the most it reaches when power and temperature allow. The Ryzen 7 7800X3D goes from 4.2 to 5 GHz. With a poor cooler, turbo does not last long.</p>',
  'Cache: a memória ao lado': 'Cache: the memory next door',
  '<p>Buscar algo na RAM demora muito para um núcleo. Então ele guarda perto o que usou há pouco, em três níveis. Quanto mais perto, menor e mais rápido. No 7800X3D:</p><table><thead><tr><th>Nível</th><th>Tamanho</th></tr></thead><tbody><tr><td>L1</td><td>512 KB</td></tr><tr><td>L2</td><td>8 MB</td></tr><tr><td>L3</td><td>96 MB</td></tr></tbody></table><p>O L3 enorme é o que faz esse modelo ir bem em jogos.</p>':
    '<p>Fetching something from RAM takes ages for a core. So it keeps what it used recently close by, in three levels. The closer, the smaller and faster. On the 7800X3D:</p><table><thead><tr><th>Level</th><th>Size</th></tr></thead><tbody><tr><td>L1</td><td>512 KB</td></tr><tr><td>L2</td><td>8 MB</td></tr><tr><td>L3</td><td>96 MB</td></tr></tbody></table><p>The huge L3 is what makes this model good at games.</p>',
  'Por que duas threads não dobram': 'Why two threads do not double it',
  '<p>As duas filas dividem o mesmo núcleo. A segunda só anda nos momentos em que a primeira está parada, esperando algo. Se nenhuma espera, elas disputam. A Intel chama isso de <b>Hyper-Threading</b>, e a AMD, de <b>SMT</b>.</p>':
    '<p>The two lines share the same core. The second only moves while the first is stopped, waiting for something. If neither waits, they compete. Intel calls this <b>Hyper-Threading</b>, and AMD calls it <b>SMT</b>.</p>',
  'Núcleos de dois tipos': 'Two kinds of cores',
  '<p>Muitos Intel misturam núcleos <b>P</b>, grandes e rápidos, com núcleos <b>E</b>, pequenos e econômicos. O P faz o jogo. O E cuida do que roda no fundo, como o antivírus. O P atende duas threads, e o E, uma. Então 8 P + 16 E dão 24 núcleos e 32 threads.</p>':
    '<p>Many Intel chips mix <b>P</b> cores, big and fast, with <b>E</b> cores, small and thrifty. The P runs the game. The E handles what runs in the background, such as antivirus. A P core serves two threads, and an E core, one. So 8 P + 16 E make 24 cores and 32 threads.</p>',
  'Mais núcleos ou mais GHz?': 'More cores or more GHz?',
  '<p>Depende de o programa saber se dividir. Jogo antigo costuma depender de um núcleo só, e aí vale o GHz. Renderizar vídeo, compilar e atender muita gente usam todos. Para ver o seu, digite <code>lscpu</code>: ele mostra núcleos, threads por núcleo e cache.</p>':
    '<p>It depends on whether the program knows how to split up. Older games often lean on a single core, and there GHz wins. Rendering video, compiling and serving many people use them all. To see yours, type <code>lscpu</code>: it shows cores, threads per core and cache.</p>',
  'Intel: o que é a velocidade do processador (em inglês)': 'Intel: what CPU clock speed is',
  'Intel: o que é Hyper-Threading (em inglês)': 'Intel: what Hyper-Threading is',
  'Intel: núcleos P e E (em inglês)': 'Intel: P-cores and E-cores',
  'AMD: ficha do Ryzen 7 7800X3D (em inglês)': 'AMD: Ryzen 7 7800X3D specs',
  'O chipset completa a placa': 'The chipset completes the board',
  '<p>O soquete diz qual processador entra. O <b>chipset</b> diz o que mais a placa oferece: portas USB, saídas SATA, overclock e PCIe mais novo. No AM5, o X870E tem PCIe 5.0 na placa de vídeo e no SSD. O B850 garante no SSD. O B840 é o mais simples.</p>':
    '<p>The socket says which processor fits. The <b>chipset</b> says what else the board offers: USB ports, SATA ports, overclocking and newer PCIe. On AM5, the X870E has PCIe 5.0 for the graphics card and the SSD. The B850 guarantees it for the SSD. The B840 is the simplest.</p>',
  'O AM5 por dentro': 'Inside AM5',
  '<p>Também se chama LGA 1718, porque tem 1.718 contatos, todos na placa-mãe. Saiu em setembro de 2022 e só aceita DDR5. Antes de fechar a tampa, olhe os contatos contra a luz: um torto já pode impedir o PC de ligar.</p>':
    '<p>It is also called LGA 1718, because it has 1,718 contacts, all on the motherboard. It came out in September 2022 and only takes DDR5. Before closing the lid, look at the contacts against the light: a single bent one can stop the PC from turning on.</p>',
  'Quando o nome basta': 'When the name is enough',
  '<p>A AMD diz que toda placa AM5 aceita todo processador AM5. Só que as da série 600 podem precisar de uma BIOS nova para os Ryzen 8000 e 9000. Algumas placas atualizam a BIOS por um pendrive, mesmo sem processador. Procure isso no manual.</p>':
    '<p>AMD says every AM5 board takes every AM5 processor. But 600-series boards may need a newer BIOS for Ryzen 8000 and 9000. Some boards can update the BIOS from a USB stick, even without a processor. Look for that in the manual.</p>',
  'Quando não basta': 'When it is not',
  '<p>O LGA 1151, da Intel, teve duas versões com o mesmo nome e o mesmo encaixe. O processador de uma não funciona na placa da outra. É o melhor motivo para conferir a lista do fabricante antes de comprar usado.</p>':
    "<p>Intel's LGA 1151 had two versions with the same name and the same fit. A processor from one does not work on a board from the other. It is the best reason to check the maker's list before buying used.</p>",
  'AMD: chipsets do soquete AM5 (em inglês)': 'AMD: Socket AM5 chipsets',
  'Wikipedia: soquete AM5 (em inglês)': 'Wikipedia: Socket AM5',
  'Wikipedia: LGA 1151 e suas duas versões (em inglês)': 'Wikipedia: LGA 1151 and its two versions',
  'Pouca memória livre é normal': 'Little free memory is normal',
  '<p>O Linux usa a RAM que sobra para guardar arquivos que já leu. Se alguém pedir de novo, não precisa ir ao disco. Quando um programa precisa do espaço, essa parte é devolvida. Por isso, no <code>free -h</code>, olhe a coluna <b>available</b>, e não a <b>free</b>.</p>':
    '<p>Linux uses spare RAM to keep files it has already read. If someone asks again, there is no trip to the disk. When a program needs the space, that part is given back. So, in <code>free -h</code>, look at the <b>available</b> column, not <b>free</b>.</p>',
  'O que acontece quando enche': 'What happens when it fills up',
  '<p>Primeiro o sistema joga fora as cópias de arquivos. Depois manda para o swap o que está parado. Se ainda faltar, os programas começam a esperar. No fim, ele escolhe um processo e o encerra para salvar o resto. É o <b>OOM killer</b>, e costuma levar o maior.</p>':
    '<p>First the system throws away the file copies. Then it sends idle data to swap. If it is still short, programs start to wait. In the end, it picks a process and kills it to save the rest. That is the <b>OOM killer</b>, and it usually takes the biggest one.</p>',
  'A conta do dual channel': 'The dual channel math',
  '<p>Cada canal entrega 8 bytes por vez. DDR5-6400 faz 6.400 milhões de entregas por segundo: 6.400 × 8 = 51,2 GB/s. Com dois canais, 102,4. Pouco perto dos 960 da RTX 5080, e é por isso que a IA sofre na RAM.</p>':
    "<p>Each channel delivers 8 bytes at a time. DDR5-6400 makes 6,400 million deliveries per second: 6,400 × 8 = 51.2 GB/s. With two channels, 102.4. Little next to the RTX 5080's 960, and that is why AI struggles in RAM.</p>",
  'MHz e MT/s': 'MHz and MT/s',
  '<p>DDR entrega duas vezes por batida. Um pente vendido como “6400 MHz” bate a 3.200 MHz e faz 6.400 MT/s. Não é defeito quando um programa mostra a metade.</p>':
    '<p>DDR delivers twice per tick. A stick sold as “6400 MHz” ticks at 3,200 MHz and makes 6,400 MT/s. It is not a fault when a program shows half.</p>',
  'Kernel do Linux: como a memória é usada (em inglês)': 'Linux kernel: how memory is used',
  'Kingston: velocidade, canais e banda da RAM': 'Kingston: RAM speed, channels and bandwidth',
  'https://www.kingston.com/br/blog/pc-performance/what-is-intel-gear-modes':
    'https://www.kingston.com/en/blog/pc-performance/what-is-intel-gear-modes',
  'Quanto cada um alcança': 'How far each one goes',
  '<table><thead><tr><th>Disco</th><th>Até</th></tr></thead><tbody><tr><td>HD</td><td>120 MB/s</td></tr><tr><td>SSD SATA</td><td>550 MB/s</td></tr><tr><td>NVMe PCIe 3.0</td><td>4.000 MB/s</td></tr><tr><td>NVMe PCIe 4.0</td><td>8.000 MB/s</td></tr></tbody></table><p>São limites. Copiar uma pasta com milhares de arquivos pequenos fica muito abaixo disso em qualquer um.</p>':
    '<table><thead><tr><th>Drive</th><th>Up to</th></tr></thead><tbody><tr><td>Hard drive</td><td>120 MB/s</td></tr><tr><td>SATA SSD</td><td>550 MB/s</td></tr><tr><td>NVMe PCIe 3.0</td><td>4,000 MB/s</td></tr><tr><td>NVMe PCIe 4.0</td><td>8,000 MB/s</td></tr></tbody></table><p>These are ceilings. Copying a folder with thousands of small files stays far below them on any drive.</p>',
  'Não é só o cabo': 'It is not just the cable',
  '<p>O SATA conversa com o disco por regras feitas para HD: uma fila com até 32 pedidos. O NVMe nasceu para SSD e aceita até 65.535 filas. É por isso que ele não engasga quando vários programas leem ao mesmo tempo.</p>':
    '<p>SATA talks to the drive using rules made for hard drives: one queue with up to 32 requests. NVMe was born for SSDs and takes up to 65,535 queues. That is why it does not choke when several programs read at once.</p>',
  'Como ler “M.2 2280”': 'How to read “M.2 2280”',
  '<p>22 é a largura e 80 é o comprimento, em milímetros. Os cortes no conector dão uma pista: com dois cortes, costuma ser SATA; com um só, NVMe. O manual da placa-mãe diz o que cada encaixe aceita.</p>':
    '<p>22 is the width and 80 is the length, in millimeters. The notches in the connector give a hint: with two notches, it is usually SATA; with one, NVMe. The motherboard manual says what each slot accepts.</p>',
  '“SATA III” não existe': 'There is no “SATA III”',
  '<p>Quem cuida do padrão pede para não usar esse nome. O certo é SATA 6Gb/s. Na loja, os dois querem dizer a mesma coisa.</p>':
    '<p>The group behind the standard asks people not to use that name. The right one is SATA 6Gb/s. In a store, both mean the same thing.</p>',
  'Kingston: a diferença entre NVMe e SATA': 'Kingston: the difference between NVMe and SATA',
  'https://www.kingston.com/br/blog/pc-performance/nvme-vs-sata':
    'https://www.kingston.com/en/blog/pc-performance/nvme-vs-sata',
  'SATA-IO: os nomes certos do padrão (em inglês)': "SATA-IO: the standard's proper names",
  'Os níveis mais usados': 'The most common levels',
  '<table><thead><tr><th>RAID</th><th>Discos</th><th>Aguenta perder</th></tr></thead><tbody><tr><td>0</td><td>2 ou mais</td><td>nenhum</td></tr><tr><td>1</td><td>2 ou mais</td><td>todos menos um</td></tr><tr><td>5</td><td>3 ou mais</td><td>1</td></tr><tr><td>6</td><td>4 ou mais</td><td>2</td></tr><tr><td>10</td><td>4 ou mais</td><td>1 de cada par</td></tr></tbody></table><p>O 0 só soma velocidade e espaço. Se um disco falha, vai tudo embora.</p>':
    '<table><thead><tr><th>RAID</th><th>Drives</th><th>Can lose</th></tr></thead><tbody><tr><td>0</td><td>2 or more</td><td>none</td></tr><tr><td>1</td><td>2 or more</td><td>all but one</td></tr><tr><td>5</td><td>3 or more</td><td>1</td></tr><tr><td>6</td><td>4 or more</td><td>2</td></tr><tr><td>10</td><td>4 or more</td><td>1 of each pair</td></tr></tbody></table><p>Level 0 only adds speed and space. If one drive fails, everything is gone.</p>',
  'Como o 5 se vira com um disco a menos': 'How 5 copes with one drive missing',
  '<p>Junto dos dados, ele grava a <b>paridade</b>, uma conta feita com os outros discos. Se um some, a conta feita ao contrário devolve o que estava nele. Cabe mais do que no espelho, mas a reconstrução lê todos os discos inteiros e pode levar horas.</p>':
    '<p>Along with the data, it writes <b>parity</b>, a calculation made from the other drives. If one disappears, the calculation run backwards gives back what was on it. It fits more than a mirror, but rebuilding reads every drive in full and can take hours.</p>',
  'Disco ruim escondido': 'Hidden bad drives',
  '<p>Um pedaço estragado pode ficar meses sem ninguém ler. O RAID do Linux tem uma verificação que lê tudo e compara as cópias. Vale rodar de tempos em tempos. O andamento aparece em <code>/proc/mdstat</code>.</p>':
    '<p>A damaged spot can go months without anyone reading it. Linux RAID has a check that reads everything and compares the copies. It is worth running now and then. The progress shows up in <code>/proc/mdstat</code>.</p>',
  'A cópia que o vírus não alcança': 'The copy malware cannot reach',
  '<p>Um vírus que chega ao computador também chega ao backup que está ligado nele. A CISA, agência de segurança digital dos Estados Unidos, recomenda ter cópias <b>fora da rede</b> e testar a recuperação.</p>':
    '<p>Malware that reaches the computer also reaches the backup plugged into it. CISA, the US cybersecurity agency, recommends keeping <b>offline</b> copies and testing the recovery.</p>',
  'Manual do Linux: md, o RAID por software (em inglês)': 'Linux manual: md, software RAID',
  'CISA: como fazer backup (em inglês)': 'CISA: how to back up your data',
  'Por que não pode trocar': 'Why you cannot swap them',
  '<p>Veja onde fica a energia em cada plugue de 8 pinos:</p><table><thead><tr><th>Plugue</th><th>+12 V</th><th>Terra</th></tr></thead><tbody><tr><td>Processador</td><td>5 a 8</td><td>1 a 4</td></tr><tr><td>Placa de vídeo</td><td>1 a 3</td><td>4 a 8</td></tr></tbody></table><p>Um no lugar do outro ligaria a energia direto no terra. O formato dos pinos existe para impedir isso.</p>':
    "<p>See where the power sits in each 8-pin plug:</p><table><thead><tr><th>Plug</th><th>+12 V</th><th>Ground</th></tr></thead><tbody><tr><td>Processor</td><td>5 to 8</td><td>1 to 4</td></tr><tr><td>Graphics card</td><td>1 to 3</td><td>4 to 8</td></tr></tbody></table><p>One in the other's place would connect power straight to ground. The shape of the pins exists to prevent that.</p>",
  'Pinos que avisam': 'Pins that report',
  '<p>No plugue da placa, dois dos pinos de terra servem de sinal. Se os dois estão ligados, a placa sabe que pode puxar 150 W. Com um plugue de 6 pinos no mesmo lugar, só um liga, e ela se limita a 75 W.</p>':
    '<p>In the graphics card plug, two of the ground pins act as a signal. If both are connected, the card knows it can draw 150 W. With a 6-pin plug in the same place, only one connects, and it limits itself to 75 W.</p>',
  'O conector novo': 'The new connector',
  '<p>O <b>12V-2x6</b> leva até 600 W em um cabo só: 12 pinos grandes de energia e 4 pequenos de aviso. São os pequenos que dizem o limite do cabo: 600, 450, 300 ou 150 W. Soltos, a placa não pode puxar nada. Empurre até o fim.</p>':
    "<p>The <b>12V-2x6</b> carries up to 600 W in a single cable: 12 large power pins and 4 small signal pins. The small ones state the cable's limit: 600, 450, 300 or 150 W. If they are loose, the card may not draw anything. Push it all the way in.</p>",
  'Como o PC liga': 'How the PC turns on',
  '<p>No cabo de 24 pinos, um fio fica sempre com energia, mesmo com o PC desligado. Ao apertar o botão, a placa-mãe puxa o pino 16 para o terra, e a fonte acorda. Quando as tensões ficam boas, a fonte avisa pelo pino 8.</p>':
    '<p>In the 24-pin cable, one wire always has power, even with the PC off. When you press the button, the motherboard pulls pin 16 to ground, and the power supply wakes up. Once the voltages are good, the power supply reports it on pin 8.</p>',
  'Intel: guia de projeto de fontes ATX (em inglês, PDF)':
    'Intel: ATX power supply design guide (PDF)',
  'O que cada selo garante': 'What each badge guarantees',
  '<p>Quanto da energia da tomada chega ao PC, em 115 V, com pouca, média e toda a carga:</p><table><thead><tr><th>Selo</th><th>20%</th><th>50%</th><th>100%</th></tr></thead><tbody><tr><td>Bronze</td><td>82</td><td>85</td><td>82</td></tr><tr><td>Gold</td><td>87</td><td>90</td><td>87</td></tr><tr><td>Platinum</td><td>90</td><td>92</td><td>89</td></tr><tr><td>Titanium</td><td>92</td><td>94</td><td>90</td></tr></tbody></table>':
    '<p>How much of the wall power reaches the PC, at 115 V, with light, medium and full load:</p><table><thead><tr><th>Badge</th><th>20%</th><th>50%</th><th>100%</th></tr></thead><tbody><tr><td>Bronze</td><td>82</td><td>85</td><td>82</td></tr><tr><td>Gold</td><td>87</td><td>90</td><td>87</td></tr><tr><td>Platinum</td><td>90</td><td>92</td><td>89</td></tr><tr><td>Titanium</td><td>92</td><td>94</td><td>90</td></tr></tbody></table>',
  'Em watts': 'In watts',
  '<p>O PC pede 300 W. Com uma Gold a 90%, a tomada entrega 333 W, e 33 viram calor. Com uma Bronze a 85%, são 353 W. A diferença é de 20 W: pesa em um servidor ligado o mês todo, e quase nada em um PC de fim de semana.</p>':
    '<p>The PC asks for 300 W. With a Gold at 90%, the wall delivers 333 W, and 33 become heat. With a Bronze at 85%, it is 353 W. The difference is 20 W: it matters on a server running all month, and hardly at all on a weekend PC.</p>',
  'Picos de um piscar': 'Spikes in a blink',
  '<p>A placa de vídeo pode pedir muito mais por um instante. No padrão ATX 3, uma fonte acima de 450 W, com o conector novo, precisa aguentar:</p><table><thead><tr><th>Por</th><th>Potência</th></tr></thead><tbody><tr><td>100 µs</td><td>200%</td></tr><tr><td>1 ms</td><td>180%</td></tr><tr><td>10 ms</td><td>160%</td></tr><tr><td>100 ms</td><td>120%</td></tr></tbody></table>':
    '<p>A graphics card can ask for much more for an instant. Under the ATX 3 standard, a supply above 450 W, with the new connector, has to withstand:</p><table><thead><tr><th>For</th><th>Power</th></tr></thead><tbody><tr><td>100 µs</td><td>200%</td></tr><tr><td>1 ms</td><td>180%</td></tr><tr><td>10 ms</td><td>160%</td></tr><tr><td>100 ms</td><td>120%</td></tr></tbody></table>',
  'Desligar é proteção': 'Shutting down is protection',
  '<p>O mesmo guia exige que a fonte se desligue sozinha em curto, excesso de corrente ou calor demais. Se o PC apaga no meio do jogo, ela pode estar fazendo o trabalho dela. O selo 80 Plus fala de eficiência, não dessas proteções.</p>':
    '<p>The same guide requires the supply to shut itself down on a short circuit, too much current or too much heat. If the PC goes dark mid-game, it may be doing its job. The 80 Plus badge is about efficiency, not about these protections.</p>',
  '80 Plus: o que cada nível exige (em inglês)': '80 Plus: what each level requires',
  'O que o kernel faz': 'What the kernel does',
  '<p>Três trabalhos: dividir a <b>memória</b>, decidir qual <b>processo</b> usa o processador agora e cuidar dos <b>arquivos</b>. Os programas não falam direto com o disco nem com a rede. Eles pedem ao kernel, e ele decide se pode.</p>':
    '<p>Three jobs: share out the <b>memory</b>, decide which <b>process</b> gets the processor now, and look after the <b>files</b>. Programs do not talk straight to the disk or the network. They ask the kernel, and it decides whether they may.</p>',
  'De onde veio': 'Where it came from',
  '<p>Linus Torvalds publicou o kernel em 1991. As ferramentas em volta vieram em boa parte do projeto GNU, e por isso há quem diga GNU/Linux. Segundo a Red Hat, ele roda nos 500 supercomputadores mais potentes do mundo.</p>':
    "<p>Linus Torvalds released the kernel in 1991. Many of the tools around it came from the GNU project, which is why some people say GNU/Linux. According to Red Hat, it runs on the world's 500 most powerful supercomputers.</p>",
  'Dois jeitos de atualizar': 'Two ways to update',
  '<p><b>Debian estável:</b> os programas são testados juntos e quase não mudam até a próxima versão. Bom para servidor.</p><p><b>Arch:</b> não há versão. Você instala uma vez e recebe tudo novo o tempo todo. Bom para quem quer novidade e aceita consertar algo de vez em quando.</p>':
    '<p><b>Debian stable:</b> programs are tested together and barely change until the next release. Good for a server.</p><p><b>Arch:</b> there are no releases. You install once and get everything new all the time. Good if you want the latest and accept fixing something now and then.</p>',
  'O shell também é uma linguagem': 'The shell is also a language',
  '<p>O bash lê comandos digitados, mas também lê de um arquivo. Ponha cinco comandos em um arquivo e você tem um <b>script</b>. Alguns comandos vivem dentro dele, como o <code>cd</code>: um programa de fora não conseguiria mudar a pasta em que o shell está.</p>':
    '<p>Bash reads typed commands, but it also reads them from a file. Put five commands in a file and you have a <b>script</b>. Some commands live inside it, like <code>cd</code>: an outside program could not change the folder the shell is in.</p>',
  'Red Hat: o que é Linux': 'Red Hat: what Linux is',
  'https://www.redhat.com/pt-br/topics/linux/what-is-linux':
    'https://www.redhat.com/en/topics/linux/what-is-linux',
  'Debian: o que é GNU/Linux': 'Debian: what GNU/Linux is',
  'https://www.debian.org/releases/stable/amd64/ch01s02.pt.html':
    'https://www.debian.org/releases/stable/amd64/ch01s02.en.html',
  'GNU: o que é um shell (em inglês)': 'GNU: what a shell is',
  'As três faixas': 'The three ranges',
  '<table><thead><tr><th>Portas</th><th>Para quê</th></tr></thead><tbody><tr><td>0 a 1023</td><td>serviços conhecidos</td></tr><tr><td>1024 a 49151</td><td>programas registrados</td></tr><tr><td>49152 a 65535</td><td>uso temporário</td></tr></tbody></table><p>SSH usa a 22, HTTP a 80 e HTTPS a 443. Quando você abre um site, o seu lado da conversa também ganha uma porta, dessas temporárias.</p>':
    '<table><thead><tr><th>Ports</th><th>What for</th></tr></thead><tbody><tr><td>0 to 1023</td><td>well-known services</td></tr><tr><td>1024 to 49151</td><td>registered programs</td></tr><tr><td>49152 to 65535</td><td>temporary use</td></tr></tbody></table><p>SSH uses 22, HTTP uses 80 and HTTPS uses 443. When you open a website, your side of the conversation gets a port too, one of the temporary ones.</p>',
  'Por que a 80 pede sudo': 'Why port 80 needs sudo',
  '<p>No Linux, as portas abaixo de 1024 são <b>privilegiadas</b>. Um programa comum não pode abri-las. É por isso que tanto servidor de teste usa a 8080 ou a 3000.</p>':
    '<p>On Linux, ports below 1024 are <b>privileged</b>. An ordinary program cannot open them. That is why so many test servers use 8080 or 3000.</p>',
  'Dois erros que dizem coisas diferentes': 'Two errors that mean different things',
  '<p><b>Connection refused:</b> a máquina respondeu, mas ninguém atende nessa porta. Veja se o programa está ligado.</p><p><b>Timed out:</b> ninguém respondeu. Pode ser firewall, endereço errado ou máquina desligada.</p>':
    '<p><b>Connection refused:</b> the machine answered, but nobody is listening on that port. Check whether the program is running.</p><p><b>Timed out:</b> nobody answered. It may be the firewall, a wrong address or a machine that is off.</p>',
  'Endereços de casa': 'Home addresses',
  '<p>Três faixas são só para redes internas: as que começam com 10, de 172.16 a 172.31, e 192.168. Elas se repetem em milhões de casas e não existem na internet. Para alguém de fora chegar, o roteador precisa encaminhar a porta.</p>':
    '<p>Three ranges are only for internal networks: those starting with 10, from 172.16 to 172.31, and 192.168. They repeat in millions of homes and do not exist on the internet. For someone outside to get in, the router has to forward the port.</p>',
  'Cloudflare: o que é uma porta': 'Cloudflare: what a port is',
  'https://www.cloudflare.com/pt-br/learning/network-layer/what-is-a-computer-port/':
    'https://www.cloudflare.com/learning/network-layer/what-is-a-computer-port/',
  'RFC 6335: as faixas de portas (em inglês)': 'RFC 6335: the port ranges',
  'RFC 1918: endereços de redes internas (em inglês)': 'RFC 1918: internal network addresses',
  'O que acontece ao entrar': 'What happens when you log in',
  '<p>O servidor guarda a sua chave pública em <code>~/.ssh/authorized_keys</code>. Seu computador <b>assina</b> um pedido com a privada, e o servidor confere a assinatura com a pública. A chave privada nunca passa pela rede.</p>':
    '<p>The server keeps your public key in <code>~/.ssh/authorized_keys</code>. Your computer <b>signs</b> a request with the private one, and the server checks the signature with the public one. The private key never crosses the network.</p>',
  'A pergunta da primeira vez': 'The first-time question',
  '<p>O servidor também tem uma chave, que prova quem ele é. Na primeira conexão, o SSH mostra a <b>impressão digital</b> dela e pergunta se você confia. Depois ele lembra. Se um dia avisar que mudou, ou o servidor foi reinstalado, ou alguém está no meio. Descubra antes de aceitar.</p>':
    '<p>The server has a key too, which proves who it is. On the first connection, SSH shows its <b>fingerprint</b> and asks whether you trust it. After that it remembers. If one day it warns that it changed, either the server was reinstalled or someone is in the middle. Find out before accepting.</p>',
  'Senha na chave': 'A password on the key',
  '<p>O <code>ssh-keygen</code> pergunta por uma <b>passphrase</b>. Com ela, quem copiar o arquivo da chave não consegue usar. Não dá para recuperar se esquecer, só criar outro par. O <code>ssh-agent</code> guarda a chave aberta para você não digitar toda hora.</p>':
    '<p><code>ssh-keygen</code> asks for a <b>passphrase</b>. With it, someone who copies the key file cannot use it. There is no way to recover it if you forget, only to create another pair. <code>ssh-agent</code> keeps the key unlocked so you do not type it every time.</p>',
  'Uma chave por computador': 'One key per computer',
  '<p>Não copie a privada de um computador para outro. Crie um par em cada um e ponha as públicas no servidor, uma por linha. Se o notebook sumir, você apaga só a linha dele.</p>':
    '<p>Do not copy the private key from one computer to another. Create a pair on each and put the public ones on the server, one per line. If the laptop goes missing, you delete only its line.</p>',
  'GitHub: sobre o SSH': 'GitHub: about SSH',
  'https://docs.github.com/pt/authentication/connecting-to-github-with-ssh/about-ssh':
    'https://docs.github.com/en/authentication/connecting-to-github-with-ssh/about-ssh',
  'OpenBSD: manual do ssh-keygen (em inglês)': 'OpenBSD: ssh-keygen manual',
  'RFC 4252: como o SSH confere quem é você (em inglês)': 'RFC 4252: how SSH checks who you are',
  'O que fica separado': 'What is kept apart',
  '<p>Cada contêiner vê os próprios arquivos, os próprios processos e a própria rede, e pode ter um limite de memória e de processador. O kernel é o mesmo para todos. Como não há sistema para ligar, ele começa em cerca de um segundo.</p>':
    '<p>Each container sees its own files, its own processes and its own network, and can have a memory and processor limit. The kernel is the same for all. Since there is no system to boot, it starts in about a second.</p>',
  'E a segurança?': 'What about security?',
  '<p>A separação da máquina virtual é mais forte, porque cada uma tem o próprio kernel. Na nuvem é comum usar os dois: o servidor alugado é uma máquina virtual, e dentro dela rodam muitos contêineres.</p>':
    "<p>A virtual machine's separation is stronger, because each has its own kernel. In the cloud it is common to use both: the rented server is a virtual machine, and many containers run inside it.</p>",
  'Imagem em camadas': 'Layered images',
  '<p>A imagem é uma pilha de camadas que nunca mudam. Duas imagens feitas sobre o mesmo Debian guardam essa parte uma vez só. Ao rodar, o contêiner ganha uma camada fina por cima, onde ele escreve. É ela que some quando você o apaga.</p>':
    '<p>An image is a stack of layers that never change. Two images built on the same Debian store that part only once. When it runs, the container gets a thin layer on top, where it writes. That is the one that disappears when you delete it.</p>',
  'Ler o nome da imagem': 'Reading an image name',
  '<p>Em <code>docker.io/library/node:22-slim</code>, o começo é o site de onde ela vem, <code>node</code> é o nome, e <code>22-slim</code> é a versão. Sem versão, o Docker usa <code>latest</code>, que muda com o tempo. Em servidor, escreva a versão.</p>':
    '<p>In <code>docker.io/library/node:22-slim</code>, the start is the site it comes from, <code>node</code> is the name, and <code>22-slim</code> is the version. With no version, Docker uses <code>latest</code>, which changes over time. On a server, write the version.</p>',
  'Docker: o que é um contêiner (em inglês)': 'Docker: what a container is',
  'Docker: volumes, para guardar o que importa (em inglês)':
    'Docker: volumes, to keep what matters',
  'Três jeitos de alugar': 'Three ways to rent',
  '<table><thead><tr><th>Tipo</th><th>Você recebe</th><th>Você cuida</th></tr></thead><tbody><tr><td>IaaS</td><td>máquina, rede e disco</td><td>do sistema em diante</td></tr><tr><td>PaaS</td><td>lugar para o programa</td><td>só do programa</td></tr><tr><td>SaaS</td><td>produto pronto</td><td>de nada, só usa</td></tr></tbody></table><p>A nuvem deste simulador é do primeiro tipo. E-mail no navegador é do terceiro.</p>':
    '<table><thead><tr><th>Type</th><th>You get</th><th>You handle</th></tr></thead><tbody><tr><td>IaaS</td><td>machine, network, disk</td><td>the system and up</td></tr><tr><td>PaaS</td><td>a place for the program</td><td>just the program</td></tr><tr><td>SaaS</td><td>a finished product</td><td>nothing, just use it</td></tr></tbody></table><p>The cloud in this simulator is the first type. Email in the browser is the third.</p>',
  'O que faz ser nuvem': 'What makes it a cloud',
  '<p>Não é só um computador longe. Pela definição do NIST, órgão de padrões dos Estados Unidos, os recursos são compartilhados, pedidos pela rede e entregues ou devolvidos depressa, quase sem falar com ninguém.</p>':
    '<p>It is not just a computer far away. By the definition from NIST, the US standards agency, resources are shared, requested over the network, and delivered or returned quickly, with hardly anyone involved.</p>',
  'Crescer só na hora do aperto': 'Growing only when it is needed',
  '<p>É a <b>elasticidade</b>: uma loja aluga dez máquinas na semana de promoção e volta para duas depois. Em casa, você teria de comprar as dez.</p>':
    '<p>That is <b>elasticity</b>: a store rents ten machines during sale week and goes back to two afterwards. At home, you would have to buy all ten.</p>',
  'Parar não é apagar': 'Stopping is not deleting',
  '<p>Na AWS, uma máquina parada mantém o disco, e disco guardado costuma continuar na conta. Ao ligar de novo, o endereço público muda, a não ser que você reserve um fixo. Terminou de vez? Apague a máquina e confira os discos.</p>':
    '<p>On AWS, a stopped machine keeps its disk, and a stored disk usually stays on the bill. When you start it again, the public address changes, unless you reserve a fixed one. Done for good? Delete the machine and check the disks.</p>',
  'AWS: o que é computação em nuvem': 'AWS: what cloud computing is',
  'https://aws.amazon.com/pt/what-is-cloud-computing/':
    'https://aws.amazon.com/what-is-cloud-computing/',
  'NIST: a definição de nuvem (em inglês)': 'NIST: the definition of cloud',
  'AWS: parar e iniciar uma máquina': 'AWS: stopping and starting a machine',
  'https://docs.aws.amazon.com/pt_br/AWSEC2/latest/UserGuide/Stop_Start.html':
    'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/Stop_Start.html',
  'Memória junta ou separada': 'Shared or separate memory',
  '<p>Dentro de um computador, todos os núcleos enxergam a mesma RAM. Entre computadores, não: se o c2 precisa de um dado do c1, alguém tem de mandar pela rede. É essa diferença que obriga a escrever o programa de outro jeito.</p>':
    '<p>Inside one computer, every core sees the same RAM. Between computers, no: if c2 needs data from c1, someone has to send it over the network. That difference is what forces you to write the program another way.</p>',
  'Conversar custa': 'Talking is expensive',
  '<p>O que decide se vale a pena é a relação entre <b>calcular</b> e <b>conversar</b>. Se cada worker calcula por um minuto e fala por um segundo, vai bem. Se calcula um milésimo e fala outro, passa a vida esperando. O nome disso é granularidade.</p>':
    '<p>What decides whether it pays off is the ratio between <b>computing</b> and <b>talking</b>. If each worker computes for a minute and talks for a second, it goes well. If it computes for a millisecond and talks for another, it spends its life waiting. The name for this is granularity.</p>',
  'Trabalho que se divide sozinho': 'Work that splits itself',
  '<p>Alguns problemas são fáceis: converter mil vídeos ou desenhar mil imagens. Um pedaço não depende do outro, e cinco máquinas fazem quase cinco vezes mais. Já simular o clima exige conversa o tempo todo, porque cada região afeta a vizinha.</p>':
    '<p>Some problems are easy: converting a thousand videos or drawing a thousand images. No piece depends on another, and five machines do almost five times more. Simulating the weather needs constant talking, because each region affects its neighbor.</p>',
  'Mais nem sempre é melhor': 'More is not always better',
  '<p>Cada máquina a mais também traz mais conversa, mais espera e mais uma peça que pode quebrar. Em programa curto, só o tempo de começar já pode passar do que se ganha.</p>':
    '<p>Each extra machine also brings more talking, more waiting and one more part that can break. In a short program, the startup time alone can exceed what you gain.</p>',
  'Laboratório Lawrence Livermore: introdução à computação paralela (em inglês)':
    'Lawrence Livermore Lab: introduction to parallel computing',
  'Quando um PC não basta': 'When one PC is not enough',
  '<p>Há um ponto em que o problema não cabe na memória ou levaria tempo demais. O USGS, serviço geológico dos Estados Unidos, dá a medida: o que levaria dias no computador da mesa pode levar horas em um supercomputador.</p>':
    '<p>There is a point where the problem does not fit in memory or would take too long. The USGS, the US geological survey, gives the scale: what would take days on a desktop can take hours on a supercomputer.</p>',
  'Quem faz o quê': 'Who does what',
  '<table><thead><tr><th>Peça</th><th>Programa</th></tr></thead><tbody><tr><td>Instalar os workers</td><td>Warewulf</td></tr><tr><td>Fila</td><td>Slurm</td></tr><tr><td>Mensagens</td><td>Open MPI</td></tr><tr><td>Pasta de todos</td><td>NFS</td></tr><tr><td>Relógios</td><td>chrony</td></tr><tr><td>Senha entre as máquinas</td><td>munge</td></tr></tbody></table><p>São os mesmos do cluster deste simulador.</p>':
    "<table><thead><tr><th>Part</th><th>Program</th></tr></thead><tbody><tr><td>Setting up the workers</td><td>Warewulf</td></tr><tr><td>Queue</td><td>Slurm</td></tr><tr><td>Messages</td><td>Open MPI</td></tr><tr><td>Shared folder</td><td>NFS</td></tr><tr><td>Clocks</td><td>chrony</td></tr><tr><td>Password between machines</td><td>munge</td></tr></tbody></table><p>They are the same ones as in this simulator's cluster.</p>",
  'O nó de entrada não é para conta': 'The login node is not for computing',
  '<p>Em um cluster grande, todos entram pela mesma máquina, a de <b>login</b>. Ali se edita e se manda para a fila. Rodar o cálculo nela deixa todo mundo lento, e os centros proíbem. As contas ficam nos nós de cálculo.</p>':
    '<p>On a large cluster, everyone comes in through the same machine, the <b>login</b> node. There you edit and submit to the queue. Running the computation on it slows everyone down, and centers forbid it. The math belongs on the compute nodes.</p>',
  'O que é o OpenHPC': 'What OpenHPC is',
  '<p>Um projeto da Linux Foundation, de 2015, que junta centenas de pacotes já testados entre si, com receitas passo a passo. Poupa o trabalho de descobrir qual versão de cada coisa combina com as outras.</p>':
    '<p>A Linux Foundation project, from 2015, that brings together hundreds of packages already tested with each other, with step-by-step recipes. It saves you from finding out which version of each thing works with the others.</p>',
  'OpenHPC: o projeto e as receitas (em inglês)': 'OpenHPC: the project and its recipes',
  'USGS: o que é computação de alto desempenho (em inglês)':
    'USGS: what high performance computing is',
  'Laboratório Lawrence Livermore: como é um cluster grande (em inglês)':
    'Lawrence Livermore Lab: what a large cluster is like',
  'O caminho completo': 'The whole path',
  '<ol><li>O worker liga, e a placa de rede pede um endereço por <b>DHCP</b>.</li><li>O master responde com o endereço e com o lugar de onde baixar o programa de boot.</li><li>O worker baixa esse programa, o <b>iPXE</b> ou o <b>GRUB</b>, por TFTP.</li><li>O programa de boot baixa por HTTP o kernel, a imagem e os overlays.</li><li>O Linux começa, todo na memória.</li></ol>':
    '<ol><li>The worker turns on, and its network card asks for an address over <b>DHCP</b>.</li><li>The master replies with the address and with where to download the boot program.</li><li>The worker downloads that program, <b>iPXE</b> or <b>GRUB</b>, over TFTP.</li><li>The boot program downloads the kernel, the image and the overlays over HTTP.</li><li>Linux starts, entirely in memory.</li></ol>',
  'Por que dois programas': 'Why two programs',
  '<p>O TFTP é bem simples e cabe na placa de rede, mas é lento. Ele só traz o suficiente para começar. Daí em diante quem trabalha é o HTTP, muito melhor para arquivo grande.</p>':
    '<p>TFTP is very simple and fits in the network card, but it is slow. It only brings enough to get started. From there HTTP does the work, and it is much better for large files.</p>',
  'Um passo ou dois': 'One step or two',
  '<p>A imagem pode vir de uma vez, ou em duas etapas: primeiro um Linux pequeno, e ele busca o resto. Parece mais demorado, mas o guia do Warewulf diz que costuma ser mais rápido, porque o Linux baixa melhor do que o programa de boot.</p>':
    '<p>The image can come all at once, or in two stages: first a small Linux, which fetches the rest. It sounds slower, but the Warewulf guide says it is often faster, because Linux downloads better than the boot program.</p>',
  'Mudar sem reiniciar': 'Changing without a restart',
  '<p>Parte do overlay pode ser atualizada com a máquina ligada. O <code>wwclient</code> fica em cada worker e busca as mudanças de tempos em tempos. Serve para configuração. Programa novo na imagem ainda pede reinício.</p>':
    '<p>Part of the overlay can be updated with the machine on. <code>wwclient</code> stays on each worker and fetches changes from time to time. It is meant for configuration. A new program in the image still needs a restart.</p>',
  'Warewulf: como um worker recebe o sistema (em inglês)': 'Warewulf: how a worker gets its system',
  'Dois programas, dois papéis': 'Two programs, two roles',
  '<p>O <code>slurmctld</code> fica no master e decide quem usa o quê. O <code>slurmd</code> fica em cada worker e executa. Se o do worker para, o <code>sinfo</code> mostra a máquina como fora do ar, mesmo que ela esteja ligada.</p>':
    "<p><code>slurmctld</code> lives on the master and decides who uses what. <code>slurmd</code> lives on each worker and executes. If the worker's one stops, <code>sinfo</code> shows the machine as down, even if it is turned on.</p>",
  'As palavras da fila': "The queue's vocabulary",
  '<table><thead><tr><th>Palavra</th><th>O que é</th></tr></thead><tbody><tr><td>node</td><td>uma máquina</td></tr><tr><td>partition</td><td>um grupo delas, com sua fila</td></tr><tr><td>job</td><td>o seu pedido</td></tr><tr><td>step</td><td>cada srun dentro dele</td></tr></tbody></table>':
    '<table><thead><tr><th>Word</th><th>What it is</th></tr></thead><tbody><tr><td>node</td><td>a machine</td></tr><tr><td>partition</td><td>a group of them, with its queue</td></tr><tr><td>job</td><td>your request</td></tr><tr><td>step</td><td>each srun inside it</td></tr></tbody></table>',
  'Por que dizer o tempo certo': 'Why give the right time',
  '<p>O Slurm encaixa pedidos curtos nos buracos da fila, desde que não atrasem os que estão na frente. Isso se chama <b>backfill</b>. Quem pede 24 horas para um trabalho de uma perde a chance de passar. Mas deixe folga: quando o tempo acaba, ele encerra o programa.</p>':
    '<p>Slurm fits short requests into gaps in the queue, as long as they do not delay the ones ahead. This is called <b>backfill</b>. If you ask for 24 hours for a one-hour job, you lose the chance to slip in. But leave some slack: when time runs out, it kills the program.</p>',
  'Acompanhar e desistir': 'Following and giving up',
  '<p><code>squeue</code> mostra a fila: <b>R</b> está rodando, <b>PD</b> está esperando. <code>scancel</code> com o número do pedido cancela. Se algo deu errado, comece lendo o arquivo <code>slurm-número.out</code>, na pasta de onde você mandou.</p>':
    '<p><code>squeue</code> shows the queue: <b>R</b> is running, <b>PD</b> is waiting. <code>scancel</code> with the job number cancels it. If something went wrong, start by reading the <code>slurm-number.out</code> file, in the folder you submitted from.</p>',
  'Slurm: guia rápido (em inglês)': 'Slurm: quick start guide',
  'Slurm: como a fila é organizada (em inglês)': 'Slurm: how the queue is scheduled',
  'Um padrão, vários programas': 'One standard, several programs',
  '<p>O MPI é um documento que diz como cada função deve se comportar. <b>Open MPI</b> e <b>MPICH</b> são programas que seguem o documento. Por isso o mesmo código roda no seu mini PC e em um supercomputador, só compilando de novo.</p>':
    '<p>MPI is a document that says how each function should behave. <b>Open MPI</b> and <b>MPICH</b> are programs that follow the document. That is why the same code runs on your mini PC and on a supercomputer, just by compiling again.</p>',
  'Falar com todos de uma vez': 'Talking to everyone at once',
  '<table><thead><tr><th>Função</th><th>O que faz</th></tr></thead><tbody><tr><td>Barrier</td><td>todos esperam todos</td></tr><tr><td>Bcast</td><td>um manda o mesmo a todos</td></tr><tr><td>Scatter</td><td>um dá um pedaço a cada</td></tr><tr><td>Gather</td><td>um recebe os pedaços</td></tr><tr><td>Reduce</td><td>junta com uma conta, como soma</td></tr></tbody></table><p>Todos os processos precisam chamar a função. Se um esquecer, o programa trava.</p>':
    '<table><thead><tr><th>Function</th><th>What it does</th></tr></thead><tbody><tr><td>Barrier</td><td>everyone waits for everyone</td></tr><tr><td>Bcast</td><td>one sends the same to all</td></tr><tr><td>Scatter</td><td>one gives each a piece</td></tr><tr><td>Gather</td><td>one receives the pieces</td></tr><tr><td>Reduce</td><td>combines with an operation, like a sum</td></tr></tbody></table><p>Every process has to call the function. If one forgets, the program hangs.</p>',
  'O abraço mortal': 'The deadlock',
  '<p>O <code>Recv</code> só volta quando a mensagem chega. Se o processo 0 espera o 1, e o 1 espera o 0, ninguém manda, e os dois ficam parados para sempre. Combine a ordem: um manda primeiro, o outro recebe primeiro.</p>':
    '<p><code>Recv</code> only returns when the message arrives. If process 0 waits for 1, and 1 waits for 0, nobody sends, and both stay stuck forever. Agree on the order: one sends first, the other receives first.</p>',
  'Mandar e continuar': 'Send and carry on',
  '<p><code>Isend</code> e <code>Irecv</code> não esperam. Você pede, segue calculando e confere depois com <code>Wait</code>. É assim que programas bons escondem o tempo da rede: calculam o miolo enquanto as bordas viajam.</p>':
    "<p><code>Isend</code> and <code>Irecv</code> do not wait. You ask, keep computing and check later with <code>Wait</code>. That is how good programs hide the network's time: they compute the middle while the edges travel.</p>",
  'Laboratório Lawrence Livermore: curso de MPI (em inglês)': 'Lawrence Livermore Lab: MPI course',
  'Laboratório Lawrence Livermore: falar com todos de uma vez (em inglês)':
    'Lawrence Livermore Lab: talking to everyone at once',
  'A fórmula': 'The formula',
  '<p>Ganho = 1 ÷ (P ÷ N + S). <b>P</b> é a parte que divide, <b>S</b> é a que não divide, e <b>N</b> é o número de processos. Com N enorme, sobra 1 ÷ S. É esse o teto.</p>':
    '<p>Speedup = 1 ÷ (P ÷ N + S). <b>P</b> is the part that splits, <b>S</b> is the part that does not, and <b>N</b> is the number of processes. With a huge N, what is left is 1 ÷ S. That is the ceiling.</p>',
  'O teto em números': 'The ceiling in numbers',
  '<table><thead><tr><th>Processos</th><th>90%</th><th>95%</th><th>99%</th></tr></thead><tbody><tr><td>10</td><td>5,3</td><td>6,9</td><td>9,2</td></tr><tr><td>100</td><td>9,2</td><td>16,8</td><td>50,3</td></tr><tr><td>1.000</td><td>9,9</td><td>19,6</td><td>91,0</td></tr></tbody></table><p>Cada coluna é quanto do programa divide. Com 95%, nem mil processos passam de 20 vezes.</p>':
    '<table><thead><tr><th>Processes</th><th>90%</th><th>95%</th><th>99%</th></tr></thead><tbody><tr><td>10</td><td>5.3</td><td>6.9</td><td>9.2</td></tr><tr><td>100</td><td>9.2</td><td>16.8</td><td>50.3</td></tr><tr><td>1,000</td><td>9.9</td><td>19.6</td><td>91.0</td></tr></tbody></table><p>Each column is how much of the program splits. At 95%, not even a thousand processes get past 20 times.</p>',
  Eficiência: 'Efficiency',
  '<p>Divida o ganho pelo número de processos. No cálculo de π desta página, 14,5 ÷ 16 dá 91%: ótimo. Já 21,5 ÷ 32 dá 67%: um terço do que você ligou está esperando.</p>':
    "<p>Divide the speedup by the number of processes. In this page's π calculation, 14.5 ÷ 16 gives 91%: great. But 21.5 ÷ 32 gives 67%: a third of what you turned on is waiting.</p>",
  'Um jeito de fugir do teto': 'A way around the ceiling',
  '<p>Aumente o problema junto com as máquinas. Em geral a parte que divide cresce, e a que não divide fica quase igual. É a visão de <b>Gustafson</b>: em vez de terminar antes, fazer mais no mesmo tempo. É assim que supercomputadores são usados.</p>':
    "<p>Grow the problem along with the machines. Usually the part that splits grows, and the part that does not stays about the same. That is <b>Gustafson's</b> view: instead of finishing sooner, do more in the same time. That is how supercomputers are used.</p>",
  'Laboratório Lawrence Livermore: limites da computação paralela (em inglês)':
    'Lawrence Livermore Lab: limits of parallel computing',
  'A conta de cada mensagem': 'The cost of each message',
  '<p>Tempo ≈ latência + tamanho ÷ banda. Um exemplo com 0,1 ms de latência e 107 MB/s:</p><table><thead><tr><th>Envio</th><th>Tempo</th></tr></thead><tbody><tr><td>mil mensagens de 1 KB</td><td>109 ms</td></tr><tr><td>uma de 1 MB</td><td>9,4 ms</td></tr></tbody></table><p>Os mesmos dados, quase 12 vezes mais rápido, só por viajarem juntos.</p>':
    '<p>Time ≈ latency + size ÷ bandwidth. An example with 0.1 ms of latency and 107 MB/s:</p><table><thead><tr><th>Sent as</th><th>Time</th></tr></thead><tbody><tr><td>a thousand 1 KB messages</td><td>109 ms</td></tr><tr><td>one of 1 MB</td><td>9.4 ms</td></tr></tbody></table><p>The same data, almost 12 times faster, just by traveling together.</p>',
  'Ida ou ida e volta?': 'One way or round trip?',
  '<p>No pingue-pongue, um manda e o outro devolve. Alguns programas mostram a volta completa. Outros, como o <code>osu_latency</code>, dividem por dois e mostram só a ida. Antes de comparar dois números, veja qual é qual.</p>':
    '<p>In ping-pong, one sends and the other returns it. Some programs show the full round trip. Others, like <code>osu_latency</code>, divide by two and show only one way. Before comparing two numbers, check which is which.</p>',
  'Por que 1 Gb/s não dá 1 GB/s': 'Why 1 Gb/s is not 1 GB/s',
  '<p>O <b>b</b> minúsculo é bit, e o <b>B</b> maiúsculo é byte, com 8 bits. Então 1 Gb/s são 125 MB/s, no papel. Cada pacote ainda leva endereço e conferência junto. Os 107 MB/s medidos são 86% do limite.</p>':
    '<p>The lowercase <b>b</b> is a bit, and the uppercase <b>B</b> is a byte, with 8 bits. So 1 Gb/s is 125 MB/s, on paper. Each packet also carries its address and checks. The measured 107 MB/s is 86% of the limit.</p>',
  'Onde a latência dói mais': 'Where latency hurts most',
  '<p>Quando os processos precisam combinar algo a cada passo. Mil passos com uma espera de 0,1 ms já somam um décimo de segundo sem calcular nada. Trocar o switch por um mais largo não resolve: a banda sobe, mas a latência fica.</p>':
    '<p>When processes have to agree on something at every step. A thousand steps with a 0.1 ms wait already add up to a tenth of a second without computing anything. A wider switch does not fix it: bandwidth goes up, but latency stays.</p>',
  'OSU: os testes de rede usados em HPC (em inglês)': 'OSU: the network tests used in HPC',
  'Laboratório Lawrence Livermore: latência e banda (em inglês)':
    'Lawrence Livermore Lab: latency and bandwidth',
  'Pedir em vez de mandar': 'Asking instead of ordering',
  '<p>Você não diz “ligue três contêineres”. Diz “quero três ligados”, em um arquivo. Um programa compara o que existe com o que foi pedido, sem parar, e corrige. Se você apagar uma cópia na mão, ele cria outra.</p>':
    '<p>You do not say “start three containers”. You say “I want three running”, in a file. A program keeps comparing what exists with what was asked, and corrects it. If you delete a copy by hand, it creates another.</p>',
  'Por que existe o pod': 'Why pods exist',
  '<p>O <b>pod</b> é a menor unidade: um ou mais contêineres que dividem rede e disco. Ele é descartável, e o novo ganha outro endereço. Por isso ninguém fala direto com um pod. Fala com o <b>Service</b>, que tem endereço fixo e sabe quais estão de pé.</p>':
    '<p>A <b>pod</b> is the smallest unit: one or more containers that share network and disk. It is disposable, and the new one gets another address. So nobody talks straight to a pod. They talk to the <b>Service</b>, which has a fixed address and knows which ones are up.</p>',
  'Trocar de versão sem cair': 'Changing versions without going down',
  '<p>O <b>Deployment</b> liga as cópias novas aos poucos e desliga as velhas no mesmo ritmo. Se a versão nova não fica de pé, a troca para, e dá para voltar para a anterior.</p>':
    '<p>The <b>Deployment</b> brings up the new copies little by little and takes down the old ones at the same pace. If the new version does not stay up, the change stops, and you can go back to the previous one.</p>',
  'O que ele não faz': 'What it does not do',
  '<p>Ele não monta a sua imagem, não traz banco de dados pronto e não conserta programa que cai por erro próprio: só reinicia. Quem manda também pode cair: no <b>k3s</b> com um servidor só, se ele para, ninguém corrige nada. Para isso não acontecer, são precisos três.</p>':
    '<p>It does not build your image, does not come with a database and does not fix a program that crashes from its own bug: it only restarts it. The one in charge can go down too: in <b>k3s</b> with a single server, if it stops, nobody corrects anything. To avoid that, you need three.</p>',
  'Kubernetes: visão geral': 'Kubernetes: overview',
  'https://kubernetes.io/pt-br/docs/concepts/overview/':
    'https://kubernetes.io/docs/concepts/overview/',
  'Kubernetes: Deployment (em inglês)': 'Kubernetes: Deployment',
  'k3s: como é montado (em inglês)': 'k3s: how it is put together',
  'Qual combina com o quê': 'Which one suits what',
  '<table><thead><tr><td></td><th>Bom para</th><th>Lembra</th></tr></thead><tbody><tr><td>Spark</td><td>tabelas enormes e SQL</td><td>banco de dados</td></tr><tr><td>Dask</td><td>passar do limite do pandas</td><td>pandas e NumPy</td></tr><tr><td>Ray</td><td>treinar e servir IA</td><td>funções comuns</td></tr></tbody></table><p>O Spark existe desde 2010 e é escrito em Scala. Ele e o Dask vão de um computador até mil.</p>':
    '<table><thead><tr><td></td><th>Good for</th><th>Feels like</th></tr></thead><tbody><tr><td>Spark</td><td>huge tables and SQL</td><td>a database</td></tr><tr><td>Dask</td><td>going beyond pandas</td><td>pandas and NumPy</td></tr><tr><td>Ray</td><td>training and serving AI</td><td>plain functions</td></tr></tbody></table><p>Spark has existed since 2010 and is written in Scala. It and Dask go from one computer to a thousand.</p>',
  'Preguiçoso de propósito': 'Lazy on purpose',
  '<p>No Spark, filtrar e transformar não fazem nada na hora: ele só anota. O trabalho começa quando você pede um resultado, como contar ou salvar. Assim ele enxerga o plano inteiro e não carrega o que não vai usar. Por isso o erro às vezes aparece bem depois da linha errada.</p>':
    '<p>In Spark, filtering and transforming do nothing right away: it just takes notes. The work starts when you ask for a result, like counting or saving. That way it sees the whole plan and does not load what it will not use. It is also why an error sometimes shows up well after the wrong line.</p>',
  'O tamanho do pedaço': 'The size of each piece',
  '<p>Pedaço grande demais não cabe na memória: com 10 núcleos e pedaços de 1 GB, o Dask usa pelo menos 10 GB. Pequeno demais, o pedágio domina: cada tarefa do Dask custa de 0,2 a 1 ms. No Spark, a sugestão é de 2 a 4 pedaços por núcleo.</p>':
    '<p>Too big a piece does not fit in memory: with 10 cores and 1 GB pieces, Dask uses at least 10 GB. Too small, and the toll dominates: each Dask task costs 0.2 to 1 ms. In Spark, the suggestion is 2 to 4 pieces per core.</p>',
  'Antes de dividir': 'Before splitting',
  '<p>A própria documentação do Dask manda tentar outras coisas primeiro: um algoritmo melhor, um formato de arquivo mais eficiente ou uma amostra dos dados. Muitas vezes basta.</p>':
    "<p>Dask's own documentation says to try other things first: a better algorithm, a more efficient file format or a sample of the data. Often that is enough.</p>",
  'Dask: comparação com o Spark (em inglês)': 'Dask: comparison with Spark',
  'Dask: boas práticas (em inglês)': 'Dask: best practices',
  'Spark: guia de programação (em inglês)': 'Spark: programming guide',
  'Ray: visão geral (em inglês)': 'Ray: overview',
  'Como ele reparte': 'How it shares out',
  '<p>Cada máquina roda um pequeno servidor RPC. A principal reparte o modelo e a conversa conforme a memória livre de cada uma. Quem tem o dobro recebe o dobro. Se quiser outra divisão, use <code>--tensor-split</code>.</p>':
    "<p>Each machine runs a small RPC server. The main one shares out the model and the conversation according to each one's free memory. Whoever has twice as much gets twice as much. For a different split, use <code>--tensor-split</code>.</p>",
  'A primeira vez demora': 'The first time is slow',
  '<p>O modelo está em uma máquina só e precisa viajar. São 40 GB a 107 MB/s: mais de 6 minutos. Com a opção <code>-c</code>, cada worker guarda a sua parte no disco, e na próxima vez ela já está lá.</p>':
    '<p>The model is on just one machine and has to travel. That is 40 GB at 107 MB/s: over 6 minutes. With the <code>-c</code> option, each worker keeps its part on disk, and next time it is already there.</p>',
  'Pode misturar': 'You can mix',
  '<p>Uma placa da NVIDIA, um Mac e um PC sem placa podem trabalhar no mesmo modelo. Só que a corrente anda no passo do mais lento, porque cada palavra passa por todos.</p>':
    '<p>An NVIDIA card, a Mac and a PC with no card can work on the same model. But the chain moves at the pace of the slowest, because every word goes through all of them.</p>',
  'Por que rede isolada': 'Why an isolated network',
  '<p>O projeto avisa que isso é uma prova de conceito, frágil e insegura, e que nunca deve ficar em rede aberta. Quem alcançar a porta conversa direto com um programa que não confere nada.</p>':
    '<p>The project warns that this is a proof of concept, fragile and insecure, and that it must never sit on an open network. Whoever reaches the port talks straight to a program that checks nothing.</p>',
  'llama.cpp: dividir entre máquinas com RPC (em inglês)':
    'llama.cpp: splitting across machines with RPC',
  'Dois mundos': 'Two worlds',
  '<p>O manual chama o processador de <b>host</b> e a placa de <b>device</b>, cada um com a sua memória. O programa sempre começa no host. Ele copia os dados, pede para a placa executar e pode fazer outra coisa enquanto ela trabalha.</p>':
    '<p>The manual calls the processor the <b>host</b> and the card the <b>device</b>, each with its own memory. The program always starts on the host. It copies the data, asks the card to run and can do something else while it works.</p>',
  'Grupos de 32': 'Groups of 32',
  '<p>As linhas andam em grupos de 32, chamados <b>warps</b>. O grupo inteiro faz a mesma instrução a cada passo. Se metade cai no “se” e metade no “senão”, o grupo faz os dois caminhos, um depois do outro, com metade parada em cada um.</p>':
    '<p>Threads move in groups of 32, called <b>warps</b>. The whole group runs the same instruction at each step. If half take the “if” and half the “else”, the group does both paths, one after the other, with half idle in each.</p>',
  'Para que servem os blocos': 'What blocks are for',
  '<p>As linhas de um bloco rodam na mesma parte do chip e dividem ali uma memória pequena e muito rápida. Blocos diferentes não podem depender um do outro. É essa regra que deixa o mesmo programa rodar em uma placa pequena e em uma enorme: a grande só faz mais blocos por vez.</p>':
    "<p>A block's threads run in the same part of the chip and share a small, very fast memory there. Different blocks may not depend on each other. That rule is what lets the same program run on a small card and on a huge one: the big one just does more blocks at a time.</p>",
  'E fora da NVIDIA': 'And outside NVIDIA',
  '<p>O <b>ROCm</b> é o conjunto aberto da AMD para a mesma tarefa. PyTorch, Ollama e llama.cpp funcionam nos dois, mas nem todo programa funciona. Antes de comprar a placa, veja se o que você quer rodar aceita a marca dela.</p>':
    "<p><b>ROCm</b> is AMD's open software stack for the same job. PyTorch, Ollama and llama.cpp work on both, but not every program does. Before buying the card, check that what you want to run supports its brand.</p>",
  'NVIDIA: o modelo de programação do CUDA (em inglês)': 'NVIDIA: the CUDA programming model',
  'AMD: o que é o ROCm (em inglês)': 'AMD: what ROCm is',
  'A troca na prática': 'The swap in practice',
  '<p><code>cp.asarray(x)</code> leva para a placa, e <code>cp.asnumpy(y)</code> traz de volta. Entre as duas, tudo fica lá. Se você trouxer o resultado a cada linha, perde na viagem o que ganhou na conta. O CuPy cobre boa parte do NumPy, mas não tudo: confira a lista.</p>':
    '<p><code>cp.asarray(x)</code> takes it to the card, and <code>cp.asnumpy(y)</code> brings it back. Between the two, everything stays there. If you bring the result back on every line, you lose on the trip what you gained on the math. CuPy covers much of NumPy, but not all: check the list.</p>',
  'Do que o Numba gosta': 'What Numba likes',
  '<p>Laços e contas com matrizes do NumPy, tudo com números. Ele não entende pandas nem objetos variados. Basta pôr <code>@jit</code> em cima da função.</p>':
    '<p>Loops and math on NumPy arrays, all numbers. It does not understand pandas or mixed objects. Just put <code>@jit</code> above the function.</p>',
  'Uma tradução por tipo': 'One translation per type',
  '<p>Na primeira chamada ele compila para os tipos que recebeu, e guarda. Chamou de novo com os mesmos tipos, já está pronto. Mudou de inteiro para decimal, compila outra vez. O CuPy também compila na primeira vez, e guarda no disco para a próxima.</p>':
    '<p>On the first call it compiles for the types it received, and keeps the result. Call it again with the same types and it is ready. Switch from integer to decimal and it compiles again. CuPy also compiles the first time, and stores it on disk for the next.</p>',
  'Por que o laço é lento': 'Why loops are slow',
  '<p>Em Python puro, a cada volta ele descobre de novo o tipo de cada valor antes de somar. No NumPy, o tipo é um só para a matriz inteira, e o laço roda em código já compilado.</p>':
    "<p>In plain Python, on every pass it works out each value's type again before adding. In NumPy, there is a single type for the whole array, and the loop runs in compiled code.</p>",
  'CuPy: primeiros passos (em inglês)': 'CuPy: first steps',
  'Numba: guia de cinco minutos (em inglês)': 'Numba: five-minute guide',
  'Quanto cada geração leva': 'How much each generation carries',
  '<p>Encaixe x16, em um sentido, no papel. A última coluna é um modelo de 5 GB:</p><table><thead><tr><th>PCIe</th><th>GB/s</th><th>5 GB</th></tr></thead><tbody><tr><td>3.0</td><td>15,8</td><td>0,32 s</td></tr><tr><td>4.0</td><td>31,5</td><td>0,16 s</td></tr><tr><td>5.0</td><td>63,0</td><td>0,08 s</td></tr></tbody></table>':
    '<p>An x16 slot, one way, on paper. The last column is a 5 GB model:</p><table><thead><tr><th>PCIe</th><th>GB/s</th><th>5 GB</th></tr></thead><tbody><tr><td>3.0</td><td>15.8</td><td>0.32 s</td></tr><tr><td>4.0</td><td>31.5</td><td>0.16 s</td></tr><tr><td>5.0</td><td>63.0</td><td>0.08 s</td></tr></tbody></table>',
  'Encaixe grande, poucos fios': 'Big slot, few wires',
  '<p>Um encaixe pode ter o tamanho do x16 e só 4 pistas ligadas. A placa funciona, mas a cópia fica quatro vezes mais lenta. Acontece muito no segundo encaixe. O manual da placa-mãe diz quantas pistas cada um tem.</p>':
    '<p>A slot can be x16 in size with only 4 lanes wired. The card works, but copying is four times slower. It is common in the second slot. The motherboard manual says how many lanes each one has.</p>',
  'Memória presa no lugar': 'Memory pinned in place',
  '<p>O sistema pode mudar a memória comum de lugar a qualquer momento. Então o driver copia antes para uma área fixa, e só daí para a placa. Reservando a área fixa (<b>pinned</b>) desde o começo, você pula uma cópia. Fazer isso na última hora não ajuda: pode até demorar o dobro.</p>':
    '<p>The system can move ordinary memory around at any time. So the driver first copies it to a fixed area, and only then to the card. By reserving the fixed area (<b>pinned</b>) from the start, you skip one copy. Doing it at the last minute does not help: it can even take twice as long.</p>',
  'Copiar sem esperar': 'Copying without waiting',
  '<p>No PyTorch, <code>non_blocking=True</code> deixa o programa seguir durante a cópia. Na ida é seguro. Na volta, não: se você ler antes de sincronizar, pega um resultado pela metade.</p>':
    '<p>In PyTorch, <code>non_blocking=True</code> lets the program carry on during the copy. On the way in it is safe. On the way back it is not: if you read before synchronizing, you get a half-finished result.</p>',
  'PyTorch: como copiar para a placa (em inglês)': 'PyTorch: how to copy to the card',
  'Wikipedia: as gerações do PCIe (em inglês)': 'Wikipedia: PCIe generations',
  'O jeito pronto': 'The ready-made way',
  '<p>No CuPy, <code>cupyx.profiler.benchmark(f, (x,), n_repeat=20)</code> faz os cuidados por você: aquece, sincroniza, repete e mostra o tempo do processador separado do tempo da placa.</p>':
    "<p>In CuPy, <code>cupyx.profiler.benchmark(f, (x,), n_repeat=20)</code> takes care of it for you: it warms up, synchronizes, repeats and shows the processor's time apart from the card's.</p>",
  'O jeito manual': 'The manual way',
  '<p>No PyTorch, chame <code>torch.cuda.synchronize()</code> <b>antes de ligar</b> e <b>antes de parar</b> o relógio. O primeiro garante que não sobrou trabalho antigo. O segundo espera o seu terminar.</p>':
    '<p>In PyTorch, call <code>torch.cuda.synchronize()</code> <b>before starting</b> and <b>before stopping</b> the clock. The first makes sure no old work is left over. The second waits for yours to finish.</p>',
  'O que atrasa a primeira vez': 'What slows down the first time',
  '<p>O driver prepara a placa na primeira chamada, e o CuPy compila cada função que ainda não viu. Isso pode ser muito mais longo do que a conta. No CuPy, o compilado fica no disco, então a primeira vez de hoje pode ser mais rápida do que a de ontem.</p>':
    "<p>The driver prepares the card on the first call, and CuPy compiles each function it has not seen yet. That can take much longer than the math. In CuPy, the compiled code stays on disk, so today's first time can be faster than yesterday's.</p>",
  'O que anotar junto': 'What to write down with it',
  '<p>O tamanho dos dados, o tipo (float32 ou float64), a placa, a versão do driver e quantas vezes repetiu. Sem isso, ninguém consegue repetir o seu número, nem você daqui a um mês.</p>':
    '<p>The size of the data, the type (float32 or float64), the card, the driver version and how many times you repeated. Without that, nobody can reproduce your number, not even you a month from now.</p>',
  'CuPy: como medir o desempenho (em inglês)': 'CuPy: how to measure performance',
  'PyTorch: por que a placa não espera (em inglês)': 'PyTorch: why the card does not wait',
  'A regra do vLLM': "vLLM's rule",
  '<table><thead><tr><th>O modelo</th><th>O que fazer</th></tr></thead><tbody><tr><td>cabe em uma placa</td><td>não divida</td></tr><tr><td>cabe em uma máquina</td><td>tensor parallel</td></tr><tr><td>não cabe em uma</td><td>tensor + pipeline</td></tr></tbody></table><p>No último caso, com 2 máquinas de 8 placas, use 8 em tensor e 2 em pipeline.</p>':
    '<table><thead><tr><th>The model</th><th>What to do</th></tr></thead><tbody><tr><td>fits on one card</td><td>do not split</td></tr><tr><td>fits in one machine</td><td>tensor parallel</td></tr><tr><td>does not fit in one</td><td>tensor + pipeline</td></tr></tbody></table><p>In the last case, with 2 machines of 8 cards, use 8 for tensor and 2 for pipeline.</p>',
  'Não é qualquer número': 'Not just any number',
  '<p>As “cabeças de atenção” do modelo precisam ser divididas igualmente. Um modelo com 32 aceita 2, 4 ou 8 placas, mas não 3. É um dos motivos de tanto servidor de IA ter 4 ou 8 placas.</p>':
    "<p>The model's “attention heads” have to be split evenly. A model with 32 accepts 2, 4 or 8 cards, but not 3. It is one reason so many AI servers have 4 or 8 cards.</p>",
  'Leia a primeira tela': 'Read the first screen',
  '<p>Ao começar, o vLLM diz quantos tokens cabem na conversa e quantas pessoas isso atende. No exemplo da documentação, 643.232 tokens dão umas 15 conversas de 40.960. Se o número der menos de 1, o modelo coube, mas uma conversa do tamanho máximo não.</p>':
    "<p>On startup, vLLM says how many tokens fit in the conversation cache and how many people that serves. In the documentation's example, 643,232 tokens give about 15 conversations of 40,960. If the number is below 1, the model fit, but a conversation of the maximum size did not.</p>",
  'A terceira opção: copiar': 'The third option: copying',
  '<p>Se o modelo cabe em uma placa e você tem quatro, ponha uma cópia em cada uma e divida as pessoas entre elas. As placas não precisam conversar, e quatro atendem quase quatro vezes mais gente.</p>':
    '<p>If the model fits on one card and you have four, put a copy on each and split the people between them. The cards do not need to talk, and four serve almost four times as many people.</p>',
  'vLLM: dividir entre placas e máquinas (em inglês)': 'vLLM: splitting across cards and machines',
  'Hugging Face: tipos de divisão entre placas (em inglês)':
    'Hugging Face: ways to split across cards',
  'O lote antigo esperava': 'The old batch waited',
  '<p>Antes, o lote começava e terminava junto. Se uma resposta tinha 20 palavras e outra 500, a primeira ficava ocupando lugar até a segunda acabar. Quanto mais variadas as respostas, maior o desperdício.</p>':
    '<p>It used to start and end together. If one answer had 20 words and another 500, the first kept its place until the second was done. The more varied the answers, the bigger the waste.</p>',
  'O lote contínuo': 'The continuous batch',
  '<p>Agora o grupo é refeito a cada token. Quem terminou sai na hora, e o próximo da fila entra no lugar. Perguntas novas são lidas em pedaços, no meio das respostas dos outros, para ninguém parar.</p>':
    "<p>Now the group is rebuilt at every token. Whoever finished leaves right away, and the next in line takes the place. New questions are read in chunks, in between everyone else's answers, so nobody stops.</p>",
  'Quem manda é a memória': 'Memory is in charge',
  '<p>Cada pessoa no lote tem a própria conversa guardada na VRAM. Antes se reservava espaço para a conversa mais longa possível, e quase tudo ficava vazio. O vLLM guarda em <b>páginas</b>, como o sistema faz com a RAM, e dá uma nova só quando precisa.</p>':
    '<p>Each person in the batch has their own conversation stored in VRAM. Space used to be reserved for the longest conversation possible, and almost all of it sat empty. vLLM stores it in <b>pages</b>, as the system does with RAM, and hands out a new one only when needed.</p>',
  'Quanto isso rende': 'How much it pays off',
  '<p>No artigo que apresentou a ideia, em 2023, o vLLM atendeu de 2 a 4 vezes mais que os melhores programas da época, com a mesma espera. O ganho foi maior com textos longos e modelos grandes.</p>':
    '<p>In the 2023 paper that introduced the idea, vLLM served 2 to 4 times more than the best programs of the time, with the same wait. The gain was larger with long texts and big models.</p>',
  'Hugging Face: o lote contínuo do zero (em inglês)':
    'Hugging Face: continuous batching from first principles',
  'Artigo do vLLM: memória em páginas (em inglês)': 'vLLM paper: paged memory',
  'O que ele usa por baixo': 'What it uses underneath',
  '<p>Uma <b>VPN</b> é uma rede particular que passa por dentro da internet. O Tailscale usa o <b>WireGuard</b>, um protocolo aberto que criptografa a conversa entre dois aparelhos. Em vez de todo mundo passar por um servidor no meio, cada aparelho fala direto com o outro.</p>':
    '<p>A <b>VPN</b> is a private network that runs inside the internet. Tailscale uses <b>WireGuard</b>, an open protocol that encrypts the traffic between two devices. Instead of everyone going through a server in the middle, each device talks straight to the other.</p>',
  'Quem guarda a chave': 'Who keeps the key',
  '<p>Cada aparelho cria o próprio par de chaves. A pública vai para o servidor de coordenação do Tailscale, que a entrega aos seus outros aparelhos. A <b>privada nunca sai</b> do aparelho, então a empresa não consegue ler o que passa.</p>':
    '<p>Each device makes its own pair of keys. The public one goes to the Tailscale coordination server, which hands it to your other devices. The <b>private one never leaves</b> the device, so the company cannot read what goes through.</p>',
  'Como atravessa o roteador': 'How it gets through the router',
  '<p>O roteador de casa barra quem chega de fora, mas deixa voltar a resposta de quem saiu. O Tailscale faz os dois lados saírem ao mesmo tempo, e cada um parece a resposta do outro. Quando a rede não deixa, a conversa passa por um repetidor, o <b>DERP</b>. Fica mais lenta e continua criptografada.</p>':
    '<p>The home router blocks whoever comes from outside, but lets in the reply to something that went out. Tailscale makes both sides go out at the same time, so each one looks like the reply to the other. When the network does not allow it, the traffic goes through a relay, <b>DERP</b>. It gets slower and stays encrypted.</p>',
  'De onde vêm os endereços 100': 'Where the 100 addresses come from',
  '<p>Vão de 100.64.0.0 a 100.127.255.255, uma faixa reservada para operadoras de internet. Por isso não batem com os 192.168 e os 10 das redes de casa. O endereço fica com o aparelho mesmo quando ele troca do Wi-Fi para o 4G.</p>':
    '<p>They go from 100.64.0.0 to 100.127.255.255, a range set aside for internet providers. That is why they do not clash with the 192.168 and 10 of home networks. The address stays with the device even when it switches from Wi-Fi to 4G.</p>',
  '<p>Só entra quem está na sua rede. Para o bairro ver o cardápio da padaria, o site precisa estar na internet de verdade. O plano Personal é gratuito e aceita até seis pessoas, na consulta de 29/12/2026.</p>':
    "<p>Only those in your network get in. For the neighborhood to see the bakery's menu, the site has to be on the real internet. The Personal plan is free and takes up to six people, as checked on December 29, 2026.</p>",
  'Tailscale: o que é (em inglês)': 'Tailscale: what it is',
  'Tailscale: como funciona (em inglês)': 'Tailscale: how it works',
  'Tailscale: como atravessa o roteador (em inglês)': 'Tailscale: how it gets through the router',
  'Tailscale: os endereços 100 (em inglês)': 'Tailscale: the 100 addresses',
  'Tailscale: planos (em inglês)': 'Tailscale: plans',
  'WireGuard: página oficial (em inglês)': 'WireGuard: official page',
};
