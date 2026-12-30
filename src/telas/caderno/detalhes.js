// O que cada página do caderno mostra em "Ver mais detalhes": partes [título, texto] e fontes
// [nome, endereço]. A primeira fonte é a principal. Só entra aqui o que foi lido na fonte ou é
// conta feita com os números dela.
import { diz } from '../../idioma.js';

export const DETALHES = {
  vram: {
    partes: [
      [
        diz('Quanto um modelo pede'),
        diz(
          '<p>Cada parâmetro guardado em 16 bits ocupa 2 bytes. Então a conta é fácil: bilhões de parâmetros × 2 = gigabytes. Em 4 bits, cai para menos de um terço.</p><table><thead><tr><th>Modelo</th><th>16 bits</th><th>4 bits</th></tr></thead><tbody><tr><td>8B</td><td>16 GB</td><td>4,9 GB</td></tr><tr><td>70B</td><td>140 GB</td><td>43 GB</td></tr></tbody></table>',
        ),
      ],
      [
        diz('O que mais ocupa espaço'),
        diz(
          '<p>Os dois maiores gastos são os <b>pesos</b> do modelo e o <b>cache KV</b>, que é a conversa guardada. Os pesos não mudam de tamanho. A conversa cresce a cada token, então um modelo que coube no começo pode deixar de caber no meio do papo.</p>',
        ),
      ],
      [
        diz('Como saber se coube'),
        diz(
          '<p>No Ollama, digite <code>ollama ps</code>. “100% GPU” quer dizer que está tudo na placa. “48%/52% CPU/GPU” quer dizer que quase metade foi parar na RAM, e é aí que fica lento.</p>',
        ),
      ],
      [
        diz('E nos jogos'),
        diz(
          '<p>O Windows dá a cada programa um limite de memória de vídeo, que muda conforme o que mais está aberto. O jogo que passa do limite pode ser congelado por instantes para os outros rodarem. Se der travadinhas, baixe as texturas.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Hugging Face: memória e velocidade em modelos de linguagem (em inglês)'),
        'https://huggingface.co/docs/transformers/llm_tutorial_optimization',
      ],
      [diz('Ollama: perguntas frequentes (em inglês)'), 'https://docs.ollama.com/faq'],
      [
        diz('Microsoft: memória de vídeo no Direct3D 12 (em inglês)'),
        'https://learn.microsoft.com/en-us/windows/win32/direct3d12/residency',
      ],
    ],
  },
  placas: {
    partes: [
      [
        diz('Quatro linhas da ficha'),
        diz(
          '<p>Antes de comprar, procure estas quatro na página do fabricante:</p><table><thead><tr><th>Placa</th><th>VRAM</th><th>Barramento</th><th>Energia</th></tr></thead><tbody><tr><td>RTX 3060</td><td>12 GB</td><td>192 bits</td><td>170 W</td></tr><tr><td>RTX 3090</td><td>24 GB</td><td>384 bits</td><td>350 W</td></tr><tr><td>RTX 5080</td><td>16 GB</td><td>256 bits</td><td>360 W</td></tr></tbody></table>',
        ),
      ],
      [
        diz('De onde sai a velocidade'),
        diz(
          '<p><b>Barramento</b> é quantos fios ligam o chip à memória. Divida por 8 e multiplique pela velocidade de cada fio. Na RTX 5080: 256 ÷ 8 × 30 Gb/s = 960 GB/s. Um barramento largo com memória antiga pode empatar com um estreito e novo.</p>',
        ),
      ],
      [
        diz('O mesmo nome pode enganar'),
        diz(
          '<p>Existe RTX 3060 de 12 GB e de 8 GB. No anúncio, as duas aparecem só como “RTX 3060”. Confira sempre a quantidade de memória da versão exata.</p>',
        ),
      ],
      [
        diz('A placa também escolhe a fonte'),
        diz(
          '<p>O fabricante diz a potência mínima da fonte para o PC inteiro. Para a RTX 5080, a NVIDIA pede 850 W. Uma placa usada barata pode sair cara se a fonte tiver de ir junto.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('NVIDIA: compare todas as placas GeForce (em inglês)'),
        'https://www.nvidia.com/en-us/geforce/graphics-cards/compare/',
      ],
    ],
  },
  gpucpu: {
    partes: [
      [
        diz('Lado a lado'),
        diz(
          '<table><thead><tr><td></td><th>Processador</th><th>Placa de vídeo</th></tr></thead><tbody><tr><td>Threads</td><td>dezenas</td><td>milhares</td></tr><tr><td>Cada uma</td><td>rápida</td><td>mais lenta</td></tr><tr><td>Gasta o chip em</td><td>cache e controle</td><td>contas</td></tr></tbody></table>',
        ),
      ],
      [
        diz('Latência ou vazão'),
        diz(
          '<p><b>Latência</b> é o tempo até uma tarefa terminar. <b>Vazão</b> é quantas terminam por segundo. O processador foi feito para a primeira, e a placa de vídeo, para a segunda. É a diferença entre uma moto e um ônibus: a moto chega antes, o ônibus leva mais gente.</p>',
        ),
      ],
      [
        diz('Os dois trabalham juntos'),
        diz(
          '<p>Todo programa começa no processador. Ele prepara os dados, manda a parte repetitiva para a placa e continua com o resto. Se quase tudo no programa depende do passo anterior, a placa não ajuda.</p>',
        ),
      ],
      [
        diz('Por que a IA combina com a placa'),
        diz(
          '<p>Uma camada de rede neural é uma grande multiplicação de matrizes. Cada número do resultado pode ser calculado sem esperar os vizinhos, e as contas são todas iguais. É quase o mesmo trabalho de pintar pontos na tela.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('NVIDIA: introdução ao CUDA, processador e placa (em inglês)'),
        'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/introduction.html',
      ],
      [
        diz('NVIDIA: a diferença entre CPU e GPU (em inglês)'),
        'https://blogs.nvidia.com/blog/whats-the-difference-between-a-cpu-and-a-gpu/',
      ],
    ],
  },
  banda: {
    partes: [
      [
        diz('A resposta tem duas fases'),
        diz(
          '<p><b>Ler a pergunta:</b> o texto inteiro já é conhecido, então a placa calcula tudo em paralelo e fica cheia de trabalho.</p><p><b>Escrever:</b> sai um token por vez, e cada um depende do anterior. O chip passa boa parte do tempo esperando os dados chegarem.</p><p>Por isso há uma pausa antes da primeira palavra e um ritmo constante depois dela.</p>',
        ),
      ],
      [
        diz('A conta com números'),
        diz(
          '<p>A RTX 5080 lê 960 GB/s. Um modelo de 8B em 4 bits tem 4,9 GB. 960 ÷ 4,9 dá 196 leituras por segundo, no limite. Com os 60% desta página, são uns 118 tokens por segundo.</p>',
        ),
      ],
      [
        diz('O que deixa mais rápido'),
        diz(
          '<p>Diminuir o que é lido: um modelo menor ou com menos bits. Aproveitar a mesma leitura para várias pessoas, que é o lote. Ou trocar por uma memória mais rápida. Só um chip com mais núcleos, com a mesma memória, muda pouco a escrita.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('NVIDIA: como acelerar a resposta de um modelo (em inglês)'),
        'https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/',
      ],
    ],
  },
  quadros: {
    partes: [
      [
        diz('Quanto tempo há para cada quadro'),
        diz(
          '<table><thead><tr><th>Por segundo</th><th>Tempo de cada um</th></tr></thead><tbody><tr><td>30</td><td>33,3 ms</td></tr><tr><td>60</td><td>16,7 ms</td></tr><tr><td>120</td><td>8,3 ms</td></tr><tr><td>240</td><td>4,2 ms</td></tr></tbody></table><p>De 30 para 60 você ganha 16,7 ms por quadro. De 120 para 240, só 4,2. Por isso a diferença se nota cada vez menos.</p>',
        ),
      ],
      [
        diz('A média esconde a travada'),
        diz(
          '<p>O número na tela é uma média de vários segundos. Uma explosão pode demorar bem mais que a cena anterior, e a média quase não muda. Se a média está alta e o jogo engasga, olhe o tempo de cada quadro.</p>',
        ),
      ],
      [
        diz('Imagem cortada ao meio'),
        diz(
          '<p>Quando a placa e o monitor andam em ritmos diferentes, a tela mostra pedaços de dois quadros. O <b>V-Sync</b> resolve segurando a placa, mas atrasa a resposta. O <b>G-Sync</b> e outros de taxa variável fazem o contrário: é o monitor que espera o quadro.</p>',
        ),
      ],
      [
        diz('Do clique até a tela'),
        diz(
          '<p>Seu clique passa pelo mouse, pelo processador, por uma fila, pela placa e pelo monitor. Mais quadros por segundo encurtam esse caminho, mesmo em um monitor que não mostra todos eles.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('NVIDIA: o que são quadros por segundo (em inglês)'),
        'https://www.nvidia.com/en-us/geforce/news/what-is-fps-and-how-it-helps-you-win-games/',
      ],
      [
        diz('NVIDIA: como diminuir o atraso do sistema (em inglês)'),
        'https://www.nvidia.com/en-us/geforce/guides/system-latency-optimization-guide/',
      ],
    ],
  },
  token: {
    partes: [
      [
        diz('Como nascem os tokens'),
        diz(
          '<p>O método mais usado se chama <b>BPE</b>. Ele começa com letras soltas e vai juntando o par que mais aparece nos textos, até a lista chegar ao tamanho escolhido. A do GPT-2 tem 50.257 tokens. Llama, Gemma e Qwen2 usam o mesmo método.</p>',
        ),
      ],
      [
        diz('Palavra rara vira pedaços'),
        diz(
          '<p>Palavra comum costuma ser um token só. Palavra rara é quebrada em partes conhecidas: o inglês “annoyingly” pode virar “annoying” + “ly”. Assim o modelo lida até com palavra que nunca viu.</p>',
        ),
      ],
      [
        diz('O modelo só vê números'),
        diz(
          '<p>Cada token tem um número na lista, e é esse número que entra no modelo. Cada família tem a sua lista. O mesmo texto pode dar, por exemplo, 100 tokens em um modelo e 130 em outro. Então só compare velocidades com o mesmo modelo.</p>',
        ),
      ],
      [
        diz('Como ele escolhe o próximo'),
        diz(
          '<p>Pegar sempre o mais provável funciona em resposta curta, mas em texto longo ele começa a se repetir. Por isso é comum <b>sortear</b>, dando mais chance aos mais prováveis. É também por isso que a mesma pergunta pode ter respostas diferentes.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Hugging Face: curso gratuito, capítulo de tokenizadores'),
        diz('https://huggingface.co/learn/llm-course/pt/chapter2/4'),
      ],
      [
        diz('Hugging Face: como cada método corta o texto (em inglês)'),
        'https://huggingface.co/docs/transformers/tokenizer_summary',
      ],
      [
        diz('Hugging Face: formas de escolher o próximo token (em inglês)'),
        'https://huggingface.co/docs/transformers/generation_strategies',
      ],
    ],
  },
  quant: {
    partes: [
      [
        diz('O que é guardado'),
        diz(
          '<p>Com 8 bits há 256 valores possíveis. Com 4 bits, só 16. O arquivo guarda um número inteiro pequeno e uma <b>escala</b>, que diz quanto vale cada degrau. No exemplo do guia, 0,5 vira o inteiro 11, e na volta sai 0,494. Esse errinho é o preço.</p>',
        ),
      ],
      [
        diz('Por que em blocos'),
        diz(
          '<p>Um único peso muito grande estica a régua e piora todos os outros. Por isso os pesos são divididos em blocos pequenos, cada um com a própria escala. Custa um pouco de espaço, e é por isso que o Q4 gasta mais do que 4 bits por peso.</p>',
        ),
      ],
      [
        diz('O mesmo modelo em quatro tamanhos'),
        diz(
          '<table><thead><tr><th>Formato</th><th>Bits por peso</th><th>Arquivo</th></tr></thead><tbody><tr><td>F16</td><td>16</td><td>14,96 GiB</td></tr><tr><td>Q8_0</td><td>8,5</td><td>7,95 GiB</td></tr><tr><td>Q4_K_M</td><td>4,9</td><td>4,58 GiB</td></tr><tr><td>Q2_K</td><td>3,2</td><td>2,95 GiB</td></tr></tbody></table><p>São as medidas do llama.cpp para o Llama 3.1 de 8B. Um GiB tem 1,07 GB, então 4,58 GiB são 4,9 GB.</p>',
        ),
      ],
      [
        diz('Também fica mais rápido'),
        diz(
          '<p>Menos bits, menos dados para ler a cada token. No mesmo teste, o F16 escreveu 29 tokens por segundo, e o Q4_K_M, 72.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Hugging Face: como a quantização funciona (em inglês)'),
        'https://huggingface.co/docs/transformers/quantization/concept_guide',
      ],
      [
        diz('llama.cpp: tamanhos e medidas de cada formato (em inglês)'),
        'https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md',
      ],
    ],
  },
  contexto: {
    partes: [
      [
        diz('O que ocupa a memória'),
        diz(
          '<p>Para não reler a conversa a cada palavra, o modelo guarda o que já calculou de cada token. É o <b>cache KV</b>. Sem ele, escrever o milésimo token exigiria refazer as contas dos 999 anteriores.</p>',
        ),
      ],
      [
        diz('Quanto cresce'),
        diz(
          '<p>Cresce em linha reta: o dobro de tokens, o dobro de memória. No Llama 2 de 7B, 4.096 tokens em 16 bits ocupam cerca de 2 GB. Os modelos mudam bastante nisso, então veja o do seu.</p>',
        ),
      ],
      [
        diz('O padrão do Ollama'),
        diz(
          '<table><thead><tr><th>VRAM</th><th>Contexto</th></tr></thead><tbody><tr><td>menos de 24 GB</td><td>4 mil</td></tr><tr><td>24 a 48 GB</td><td>32 mil</td></tr><tr><td>48 GB ou mais</td><td>256 mil</td></tr></tbody></table><p>Para programar ou usar agentes, o Ollama recomenda pelo menos 64 mil. Dá para mudar com <code>OLLAMA_CONTEXT_LENGTH</code>.</p>',
        ),
      ],
      [
        diz('Como caber mais'),
        diz(
          '<p>O cache também pode ser arredondado. Com <code>OLLAMA_KV_CACHE_TYPE=q8_0</code>, ele cai para perto da metade, com perda bem pequena segundo o Ollama. Outra saída é começar uma conversa nova quando o assunto muda.</p>',
        ),
      ],
    ],
    fontes: [
      [diz('Ollama: tamanho do contexto (em inglês)'), 'https://docs.ollama.com/context-length'],
      [
        diz('Hugging Face: como o cache funciona (em inglês)'),
        'https://huggingface.co/docs/transformers/cache_explanation',
      ],
    ],
  },
  nucleos: {
    partes: [
      [
        diz('O que acontece em uma batida'),
        diz(
          '<p>GHz conta batidas, não trabalho pronto. Em uma batida, o núcleo pode terminar várias instruções, e outra instrução pode levar várias batidas. Um projeto mais novo faz mais por batida. Por isso um processador atual de 4 GHz pode ganhar de um antigo de 5.</p>',
        ),
      ],
      [
        diz('Base e turbo'),
        diz(
          '<p>A ficha traz dois números. <b>Base</b> é o ritmo normal de trabalho. <b>Turbo</b> é o máximo que ele alcança quando a energia e a temperatura deixam. O Ryzen 7 7800X3D vai de 4,2 a 5 GHz. Com cooler ruim, o turbo dura pouco.</p>',
        ),
      ],
      [
        diz('Cache: a memória ao lado'),
        diz(
          '<p>Buscar algo na RAM demora muito para um núcleo. Então ele guarda perto o que usou há pouco, em três níveis. Quanto mais perto, menor e mais rápido. No 7800X3D:</p><table><thead><tr><th>Nível</th><th>Tamanho</th></tr></thead><tbody><tr><td>L1</td><td>512 KB</td></tr><tr><td>L2</td><td>8 MB</td></tr><tr><td>L3</td><td>96 MB</td></tr></tbody></table><p>O L3 enorme é o que faz esse modelo ir bem em jogos.</p>',
        ),
      ],
      [
        diz('Por que duas threads não dobram'),
        diz(
          '<p>As duas filas dividem o mesmo núcleo. A segunda só anda nos momentos em que a primeira está parada, esperando algo. Se nenhuma espera, elas disputam. A Intel chama isso de <b>Hyper-Threading</b>, e a AMD, de <b>SMT</b>.</p>',
        ),
      ],
      [
        diz('Núcleos de dois tipos'),
        diz(
          '<p>Muitos Intel misturam núcleos <b>P</b>, grandes e rápidos, com núcleos <b>E</b>, pequenos e econômicos. O P faz o jogo. O E cuida do que roda no fundo, como o antivírus. O P atende duas threads, e o E, uma. Então 8 P + 16 E dão 24 núcleos e 32 threads.</p>',
        ),
      ],
      [
        diz('Mais núcleos ou mais GHz?'),
        diz(
          '<p>Depende de o programa saber se dividir. Jogo antigo costuma depender de um núcleo só, e aí vale o GHz. Renderizar vídeo, compilar e atender muita gente usam todos. Para ver o seu, digite <code>lscpu</code>: ele mostra núcleos, threads por núcleo e cache.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Intel: o que é a velocidade do processador (em inglês)'),
        'https://www.intel.com/content/www/us/en/gaming/resources/cpu-clock-speed.html',
      ],
      [
        diz('Intel: o que é Hyper-Threading (em inglês)'),
        'https://www.intel.com/content/www/us/en/gaming/resources/hyper-threading.html',
      ],
      [
        diz('Intel: núcleos P e E (em inglês)'),
        'https://www.intel.com/content/www/us/en/gaming/resources/how-hybrid-design-works.html',
      ],
      [
        diz('AMD: ficha do Ryzen 7 7800X3D (em inglês)'),
        'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7800x3d.html',
      ],
    ],
  },
  soquete: {
    partes: [
      [
        diz('O chipset completa a placa'),
        diz(
          '<p>O soquete diz qual processador entra. O <b>chipset</b> diz o que mais a placa oferece: portas USB, saídas SATA, overclock e PCIe mais novo. No AM5, o X870E tem PCIe 5.0 na placa de vídeo e no SSD. O B850 garante no SSD. O B840 é o mais simples.</p>',
        ),
      ],
      [
        diz('O AM5 por dentro'),
        diz(
          '<p>Também se chama LGA 1718, porque tem 1.718 contatos, todos na placa-mãe. Saiu em setembro de 2022 e só aceita DDR5. Antes de fechar a tampa, olhe os contatos contra a luz: um torto já pode impedir o PC de ligar.</p>',
        ),
      ],
      [
        diz('Quando o nome basta'),
        diz(
          '<p>A AMD diz que toda placa AM5 aceita todo processador AM5. Só que as da série 600 podem precisar de uma BIOS nova para os Ryzen 8000 e 9000. Algumas placas atualizam a BIOS por um pendrive, mesmo sem processador. Procure isso no manual.</p>',
        ),
      ],
      [
        diz('Quando não basta'),
        diz(
          '<p>O LGA 1151, da Intel, teve duas versões com o mesmo nome e o mesmo encaixe. O processador de uma não funciona na placa da outra. É o melhor motivo para conferir a lista do fabricante antes de comprar usado.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('AMD: chipsets do soquete AM5 (em inglês)'),
        'https://www.amd.com/en/products/processors/chipsets/am5.html',
      ],
      [diz('Wikipedia: soquete AM5 (em inglês)'), 'https://en.wikipedia.org/wiki/Socket_AM5'],
      [
        diz('Wikipedia: LGA 1151 e suas duas versões (em inglês)'),
        'https://en.wikipedia.org/wiki/LGA_1151',
      ],
    ],
  },
  ram: {
    partes: [
      [
        diz('Pouca memória livre é normal'),
        diz(
          '<p>O Linux usa a RAM que sobra para guardar arquivos que já leu. Se alguém pedir de novo, não precisa ir ao disco. Quando um programa precisa do espaço, essa parte é devolvida. Por isso, no <code>free -h</code>, olhe a coluna <b>available</b>, e não a <b>free</b>.</p>',
        ),
      ],
      [
        diz('O que acontece quando enche'),
        diz(
          '<p>Primeiro o sistema joga fora as cópias de arquivos. Depois manda para o swap o que está parado. Se ainda faltar, os programas começam a esperar. No fim, ele escolhe um processo e o encerra para salvar o resto. É o <b>OOM killer</b>, e costuma levar o maior.</p>',
        ),
      ],
      [
        diz('A conta do dual channel'),
        diz(
          '<p>Cada canal entrega 8 bytes por vez. DDR5-6400 faz 6.400 milhões de entregas por segundo: 6.400 × 8 = 51,2 GB/s. Com dois canais, 102,4. Pouco perto dos 960 da RTX 5080, e é por isso que a IA sofre na RAM.</p>',
        ),
      ],
      [
        diz('MHz e MT/s'),
        diz(
          '<p>DDR entrega duas vezes por batida. Um pente vendido como “6400 MHz” bate a 3.200 MHz e faz 6.400 MT/s. Não é defeito quando um programa mostra a metade.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Kernel do Linux: como a memória é usada (em inglês)'),
        'https://docs.kernel.org/admin-guide/mm/concepts.html',
      ],
      [
        diz('Kingston: velocidade, canais e banda da RAM'),
        diz('https://www.kingston.com/br/blog/pc-performance/what-is-intel-gear-modes'),
      ],
    ],
  },
  discos: {
    partes: [
      [
        diz('Quanto cada um alcança'),
        diz(
          '<table><thead><tr><th>Disco</th><th>Até</th></tr></thead><tbody><tr><td>HD</td><td>120 MB/s</td></tr><tr><td>SSD SATA</td><td>550 MB/s</td></tr><tr><td>NVMe PCIe 3.0</td><td>4.000 MB/s</td></tr><tr><td>NVMe PCIe 4.0</td><td>8.000 MB/s</td></tr></tbody></table><p>São limites. Copiar uma pasta com milhares de arquivos pequenos fica muito abaixo disso em qualquer um.</p>',
        ),
      ],
      [
        diz('Não é só o cabo'),
        diz(
          '<p>O SATA conversa com o disco por regras feitas para HD: uma fila com até 32 pedidos. O NVMe nasceu para SSD e aceita até 65.535 filas. É por isso que ele não engasga quando vários programas leem ao mesmo tempo.</p>',
        ),
      ],
      [
        diz('Como ler “M.2 2280”'),
        diz(
          '<p>22 é a largura e 80 é o comprimento, em milímetros. Os cortes no conector dão uma pista: com dois cortes, costuma ser SATA; com um só, NVMe. O manual da placa-mãe diz o que cada encaixe aceita.</p>',
        ),
      ],
      [
        diz('“SATA III” não existe'),
        diz(
          '<p>Quem cuida do padrão pede para não usar esse nome. O certo é SATA 6Gb/s. Na loja, os dois querem dizer a mesma coisa.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Kingston: a diferença entre NVMe e SATA'),
        diz('https://www.kingston.com/br/blog/pc-performance/nvme-vs-sata'),
      ],
      [
        diz('SATA-IO: os nomes certos do padrão (em inglês)'),
        'https://sata-io.org/developers/sata-naming-guidelines',
      ],
    ],
  },
  raid: {
    partes: [
      [
        diz('Os níveis mais usados'),
        diz(
          '<table><thead><tr><th>RAID</th><th>Discos</th><th>Aguenta perder</th></tr></thead><tbody><tr><td>0</td><td>2 ou mais</td><td>nenhum</td></tr><tr><td>1</td><td>2 ou mais</td><td>todos menos um</td></tr><tr><td>5</td><td>3 ou mais</td><td>1</td></tr><tr><td>6</td><td>4 ou mais</td><td>2</td></tr><tr><td>10</td><td>4 ou mais</td><td>1 de cada par</td></tr></tbody></table><p>O 0 só soma velocidade e espaço. Se um disco falha, vai tudo embora.</p>',
        ),
      ],
      [
        diz('Como o 5 se vira com um disco a menos'),
        diz(
          '<p>Junto dos dados, ele grava a <b>paridade</b>, uma conta feita com os outros discos. Se um some, a conta feita ao contrário devolve o que estava nele. Cabe mais do que no espelho, mas a reconstrução lê todos os discos inteiros e pode levar horas.</p>',
        ),
      ],
      [
        diz('Disco ruim escondido'),
        diz(
          '<p>Um pedaço estragado pode ficar meses sem ninguém ler. O RAID do Linux tem uma verificação que lê tudo e compara as cópias. Vale rodar de tempos em tempos. O andamento aparece em <code>/proc/mdstat</code>.</p>',
        ),
      ],
      [
        diz('A cópia que o vírus não alcança'),
        diz(
          '<p>Um vírus que chega ao computador também chega ao backup que está ligado nele. A CISA, agência de segurança digital dos Estados Unidos, recomenda ter cópias <b>fora da rede</b> e testar a recuperação.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Manual do Linux: md, o RAID por software (em inglês)'),
        'https://man7.org/linux/man-pages/man4/md.4.html',
      ],
      [diz('CISA: como fazer backup (em inglês)'), 'https://www.cisa.gov/back-business-data'],
    ],
  },
  cabos: {
    partes: [
      [
        diz('Por que não pode trocar'),
        diz(
          '<p>Veja onde fica a energia em cada plugue de 8 pinos:</p><table><thead><tr><th>Plugue</th><th>+12 V</th><th>Terra</th></tr></thead><tbody><tr><td>Processador</td><td>5 a 8</td><td>1 a 4</td></tr><tr><td>Placa de vídeo</td><td>1 a 3</td><td>4 a 8</td></tr></tbody></table><p>Um no lugar do outro ligaria a energia direto no terra. O formato dos pinos existe para impedir isso.</p>',
        ),
      ],
      [
        diz('Pinos que avisam'),
        diz(
          '<p>No plugue da placa, dois dos pinos de terra servem de sinal. Se os dois estão ligados, a placa sabe que pode puxar 150 W. Com um plugue de 6 pinos no mesmo lugar, só um liga, e ela se limita a 75 W.</p>',
        ),
      ],
      [
        diz('O conector novo'),
        diz(
          '<p>O <b>12V-2x6</b> leva até 600 W em um cabo só: 12 pinos grandes de energia e 4 pequenos de aviso. São os pequenos que dizem o limite do cabo: 600, 450, 300 ou 150 W. Soltos, a placa não pode puxar nada. Empurre até o fim.</p>',
        ),
      ],
      [
        diz('Como o PC liga'),
        diz(
          '<p>No cabo de 24 pinos, um fio fica sempre com energia, mesmo com o PC desligado. Ao apertar o botão, a placa-mãe puxa o pino 16 para o terra, e a fonte acorda. Quando as tensões ficam boas, a fonte avisa pelo pino 8.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Intel: guia de projeto de fontes ATX (em inglês, PDF)'),
        'https://cdrdv2-public.intel.com/336521/336521_Rev2p1a.pdf',
      ],
    ],
  },
  fonte: {
    partes: [
      [
        diz('O que cada selo garante'),
        diz(
          '<p>Quanto da energia da tomada chega ao PC, em 115 V, com pouca, média e toda a carga:</p><table><thead><tr><th>Selo</th><th>20%</th><th>50%</th><th>100%</th></tr></thead><tbody><tr><td>Bronze</td><td>82</td><td>85</td><td>82</td></tr><tr><td>Gold</td><td>87</td><td>90</td><td>87</td></tr><tr><td>Platinum</td><td>90</td><td>92</td><td>89</td></tr><tr><td>Titanium</td><td>92</td><td>94</td><td>90</td></tr></tbody></table>',
        ),
      ],
      [
        diz('Em watts'),
        diz(
          '<p>O PC pede 300 W. Com uma Gold a 90%, a tomada entrega 333 W, e 33 viram calor. Com uma Bronze a 85%, são 353 W. A diferença é de 20 W: pesa em um servidor ligado o mês todo, e quase nada em um PC de fim de semana.</p>',
        ),
      ],
      [
        diz('Picos de um piscar'),
        diz(
          '<p>A placa de vídeo pode pedir muito mais por um instante. No padrão ATX 3, uma fonte acima de 450 W, com o conector novo, precisa aguentar:</p><table><thead><tr><th>Por</th><th>Potência</th></tr></thead><tbody><tr><td>100 µs</td><td>200%</td></tr><tr><td>1 ms</td><td>180%</td></tr><tr><td>10 ms</td><td>160%</td></tr><tr><td>100 ms</td><td>120%</td></tr></tbody></table>',
        ),
      ],
      [
        diz('Desligar é proteção'),
        diz(
          '<p>O mesmo guia exige que a fonte se desligue sozinha em curto, excesso de corrente ou calor demais. Se o PC apaga no meio do jogo, ela pode estar fazendo o trabalho dela. O selo 80 Plus fala de eficiência, não dessas proteções.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('80 Plus: o que cada nível exige (em inglês)'),
        'https://www.clearesult.com/80plus/80plus-psu-ratings-explained',
      ],
      [
        diz('Intel: guia de projeto de fontes ATX (em inglês, PDF)'),
        'https://cdrdv2-public.intel.com/336521/336521_Rev2p1a.pdf',
      ],
    ],
  },
  linux: {
    partes: [
      [
        diz('O que o kernel faz'),
        diz(
          '<p>Três trabalhos: dividir a <b>memória</b>, decidir qual <b>processo</b> usa o processador agora e cuidar dos <b>arquivos</b>. Os programas não falam direto com o disco nem com a rede. Eles pedem ao kernel, e ele decide se pode.</p>',
        ),
      ],
      [
        diz('De onde veio'),
        diz(
          '<p>Linus Torvalds publicou o kernel em 1991. As ferramentas em volta vieram em boa parte do projeto GNU, e por isso há quem diga GNU/Linux. Segundo a Red Hat, ele roda nos 500 supercomputadores mais potentes do mundo.</p>',
        ),
      ],
      [
        diz('Dois jeitos de atualizar'),
        diz(
          '<p><b>Debian estável:</b> os programas são testados juntos e quase não mudam até a próxima versão. Bom para servidor.</p><p><b>Arch:</b> não há versão. Você instala uma vez e recebe tudo novo o tempo todo. Bom para quem quer novidade e aceita consertar algo de vez em quando.</p>',
        ),
      ],
      [
        diz('O shell também é uma linguagem'),
        diz(
          '<p>O bash lê comandos digitados, mas também lê de um arquivo. Ponha cinco comandos em um arquivo e você tem um <b>script</b>. Alguns comandos vivem dentro dele, como o <code>cd</code>: um programa de fora não conseguiria mudar a pasta em que o shell está.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Red Hat: o que é Linux'),
        diz('https://www.redhat.com/pt-br/topics/linux/what-is-linux'),
      ],
      [
        diz('Debian: o que é GNU/Linux'),
        diz('https://www.debian.org/releases/stable/amd64/ch01s02.pt.html'),
      ],
      [
        diz('GNU: o que é um shell (em inglês)'),
        'https://www.gnu.org/software/bash/manual/html_node/What-is-a-shell_003f.html',
      ],
    ],
  },
  porta: {
    partes: [
      [
        diz('As três faixas'),
        diz(
          '<table><thead><tr><th>Portas</th><th>Para quê</th></tr></thead><tbody><tr><td>0 a 1023</td><td>serviços conhecidos</td></tr><tr><td>1024 a 49151</td><td>programas registrados</td></tr><tr><td>49152 a 65535</td><td>uso temporário</td></tr></tbody></table><p>SSH usa a 22, HTTP a 80 e HTTPS a 443. Quando você abre um site, o seu lado da conversa também ganha uma porta, dessas temporárias.</p>',
        ),
      ],
      [
        diz('Por que a 80 pede sudo'),
        diz(
          '<p>No Linux, as portas abaixo de 1024 são <b>privilegiadas</b>. Um programa comum não pode abri-las. É por isso que tanto servidor de teste usa a 8080 ou a 3000.</p>',
        ),
      ],
      [
        diz('Dois erros que dizem coisas diferentes'),
        diz(
          '<p><b>Connection refused:</b> a máquina respondeu, mas ninguém atende nessa porta. Veja se o programa está ligado.</p><p><b>Timed out:</b> ninguém respondeu. Pode ser firewall, endereço errado ou máquina desligada.</p>',
        ),
      ],
      [
        diz('Endereços de casa'),
        diz(
          '<p>Três faixas são só para redes internas: as que começam com 10, de 172.16 a 172.31, e 192.168. Elas se repetem em milhões de casas e não existem na internet. Para alguém de fora chegar, o roteador precisa encaminhar a porta.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Cloudflare: o que é uma porta'),
        diz('https://www.cloudflare.com/pt-br/learning/network-layer/what-is-a-computer-port/'),
      ],
      [
        diz('RFC 6335: as faixas de portas (em inglês)'),
        'https://www.rfc-editor.org/rfc/rfc6335.txt',
      ],
      [
        diz('RFC 1918: endereços de redes internas (em inglês)'),
        'https://www.rfc-editor.org/rfc/rfc1918.txt',
      ],
    ],
  },
  ssh: {
    partes: [
      [
        diz('O que acontece ao entrar'),
        diz(
          '<p>O servidor guarda a sua chave pública em <code>~/.ssh/authorized_keys</code>. Seu computador <b>assina</b> um pedido com a privada, e o servidor confere a assinatura com a pública. A chave privada nunca passa pela rede.</p>',
        ),
      ],
      [
        diz('A pergunta da primeira vez'),
        diz(
          '<p>O servidor também tem uma chave, que prova quem ele é. Na primeira conexão, o SSH mostra a <b>impressão digital</b> dela e pergunta se você confia. Depois ele lembra. Se um dia avisar que mudou, ou o servidor foi reinstalado, ou alguém está no meio. Descubra antes de aceitar.</p>',
        ),
      ],
      [
        diz('Senha na chave'),
        diz(
          '<p>O <code>ssh-keygen</code> pergunta por uma <b>passphrase</b>. Com ela, quem copiar o arquivo da chave não consegue usar. Não dá para recuperar se esquecer, só criar outro par. O <code>ssh-agent</code> guarda a chave aberta para você não digitar toda hora.</p>',
        ),
      ],
      [
        diz('Uma chave por computador'),
        diz(
          '<p>Não copie a privada de um computador para outro. Crie um par em cada um e ponha as públicas no servidor, uma por linha. Se o notebook sumir, você apaga só a linha dele.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('GitHub: sobre o SSH'),
        diz('https://docs.github.com/pt/authentication/connecting-to-github-with-ssh/about-ssh'),
      ],
      [diz('OpenBSD: manual do ssh-keygen (em inglês)'), 'https://man.openbsd.org/ssh-keygen'],
      [
        diz('RFC 4252: como o SSH confere quem é você (em inglês)'),
        'https://www.rfc-editor.org/rfc/rfc4252.txt',
      ],
    ],
  },
  conteiner: {
    partes: [
      [
        diz('O que fica separado'),
        diz(
          '<p>Cada contêiner vê os próprios arquivos, os próprios processos e a própria rede, e pode ter um limite de memória e de processador. O kernel é o mesmo para todos. Como não há sistema para ligar, ele começa em cerca de um segundo.</p>',
        ),
      ],
      [
        diz('E a segurança?'),
        diz(
          '<p>A separação da máquina virtual é mais forte, porque cada uma tem o próprio kernel. Na nuvem é comum usar os dois: o servidor alugado é uma máquina virtual, e dentro dela rodam muitos contêineres.</p>',
        ),
      ],
      [
        diz('Imagem em camadas'),
        diz(
          '<p>A imagem é uma pilha de camadas que nunca mudam. Duas imagens feitas sobre o mesmo Debian guardam essa parte uma vez só. Ao rodar, o contêiner ganha uma camada fina por cima, onde ele escreve. É ela que some quando você o apaga.</p>',
        ),
      ],
      [
        diz('Ler o nome da imagem'),
        diz(
          '<p>Em <code>docker.io/library/node:22-slim</code>, o começo é o site de onde ela vem, <code>node</code> é o nome, e <code>22-slim</code> é a versão. Sem versão, o Docker usa <code>latest</code>, que muda com o tempo. Em servidor, escreva a versão.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Docker: o que é um contêiner (em inglês)'),
        'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/',
      ],
      [
        diz('Docker: volumes, para guardar o que importa (em inglês)'),
        'https://docs.docker.com/engine/storage/volumes/',
      ],
    ],
  },
  tailscale: {
    partes: [
      [
        diz('O que ele usa por baixo'),
        diz(
          '<p>Uma <b>VPN</b> é uma rede particular que passa por dentro da internet. O Tailscale usa o <b>WireGuard</b>, um protocolo aberto que criptografa a conversa entre dois aparelhos. Em vez de todo mundo passar por um servidor no meio, cada aparelho fala direto com o outro.</p>',
        ),
      ],
      [
        diz('Quem guarda a chave'),
        diz(
          '<p>Cada aparelho cria o próprio par de chaves. A pública vai para o servidor de coordenação do Tailscale, que a entrega aos seus outros aparelhos. A <b>privada nunca sai</b> do aparelho, então a empresa não consegue ler o que passa.</p>',
        ),
      ],
      [
        diz('Como atravessa o roteador'),
        diz(
          '<p>O roteador de casa barra quem chega de fora, mas deixa voltar a resposta de quem saiu. O Tailscale faz os dois lados saírem ao mesmo tempo, e cada um parece a resposta do outro. Quando a rede não deixa, a conversa passa por um repetidor, o <b>DERP</b>. Fica mais lenta e continua criptografada.</p>',
        ),
      ],
      [
        diz('De onde vêm os endereços 100'),
        diz(
          '<p>Vão de 100.64.0.0 a 100.127.255.255, uma faixa reservada para operadoras de internet. Por isso não batem com os 192.168 e os 10 das redes de casa. O endereço fica com o aparelho mesmo quando ele troca do Wi-Fi para o 4G.</p>',
        ),
      ],
      [
        diz('Quando não basta'),
        diz(
          '<p>Só entra quem está na sua rede. Para o bairro ver o cardápio da padaria, o site precisa estar na internet de verdade. O plano Personal é gratuito e aceita até seis pessoas, na consulta de 29/12/2026.</p>',
        ),
      ],
    ],
    fontes: [
      [diz('Tailscale: o que é (em inglês)'), 'https://tailscale.com/kb/1151/what-is-tailscale'],
      [
        diz('Tailscale: como funciona (em inglês)'),
        'https://tailscale.com/blog/how-tailscale-works',
      ],
      [
        diz('Tailscale: como atravessa o roteador (em inglês)'),
        'https://tailscale.com/blog/how-nat-traversal-works',
      ],
      [
        diz('Tailscale: os endereços 100 (em inglês)'),
        'https://tailscale.com/kb/1015/100.x-addresses',
      ],
      [diz('Tailscale: planos (em inglês)'), 'https://tailscale.com/pricing'],
      [diz('WireGuard: página oficial (em inglês)'), 'https://www.wireguard.com/'],
    ],
  },
  nuvem: {
    partes: [
      [
        diz('Três jeitos de alugar'),
        diz(
          '<table><thead><tr><th>Tipo</th><th>Você recebe</th><th>Você cuida</th></tr></thead><tbody><tr><td>IaaS</td><td>máquina, rede e disco</td><td>do sistema em diante</td></tr><tr><td>PaaS</td><td>lugar para o programa</td><td>só do programa</td></tr><tr><td>SaaS</td><td>produto pronto</td><td>de nada, só usa</td></tr></tbody></table><p>A nuvem deste simulador é do primeiro tipo. E-mail no navegador é do terceiro.</p>',
        ),
      ],
      [
        diz('O que faz ser nuvem'),
        diz(
          '<p>Não é só um computador longe. Pela definição do NIST, órgão de padrões dos Estados Unidos, os recursos são compartilhados, pedidos pela rede e entregues ou devolvidos depressa, quase sem falar com ninguém.</p>',
        ),
      ],
      [
        diz('Crescer só na hora do aperto'),
        diz(
          '<p>É a <b>elasticidade</b>: uma loja aluga dez máquinas na semana de promoção e volta para duas depois. Em casa, você teria de comprar as dez.</p>',
        ),
      ],
      [
        diz('Parar não é apagar'),
        diz(
          '<p>Na AWS, uma máquina parada mantém o disco, e disco guardado costuma continuar na conta. Ao ligar de novo, o endereço público muda, a não ser que você reserve um fixo. Terminou de vez? Apague a máquina e confira os discos.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('AWS: o que é computação em nuvem'),
        diz('https://aws.amazon.com/pt/what-is-cloud-computing/'),
      ],
      [
        diz('NIST: a definição de nuvem (em inglês)'),
        'https://csrc.nist.gov/pubs/sp/800/145/final',
      ],
      [
        diz('AWS: parar e iniciar uma máquina'),
        diz('https://docs.aws.amazon.com/pt_br/AWSEC2/latest/UserGuide/Stop_Start.html'),
      ],
    ],
  },
  cluster: {
    partes: [
      [
        diz('Memória junta ou separada'),
        diz(
          '<p>Dentro de um computador, todos os núcleos enxergam a mesma RAM. Entre computadores, não: se o c2 precisa de um dado do c1, alguém tem de mandar pela rede. É essa diferença que obriga a escrever o programa de outro jeito.</p>',
        ),
      ],
      [
        diz('Conversar custa'),
        diz(
          '<p>O que decide se vale a pena é a relação entre <b>calcular</b> e <b>conversar</b>. Se cada worker calcula por um minuto e fala por um segundo, vai bem. Se calcula um milésimo e fala outro, passa a vida esperando. O nome disso é granularidade.</p>',
        ),
      ],
      [
        diz('Trabalho que se divide sozinho'),
        diz(
          '<p>Alguns problemas são fáceis: converter mil vídeos ou desenhar mil imagens. Um pedaço não depende do outro, e cinco máquinas fazem quase cinco vezes mais. Já simular o clima exige conversa o tempo todo, porque cada região afeta a vizinha.</p>',
        ),
      ],
      [
        diz('Mais nem sempre é melhor'),
        diz(
          '<p>Cada máquina a mais também traz mais conversa, mais espera e mais uma peça que pode quebrar. Em programa curto, só o tempo de começar já pode passar do que se ganha.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Laboratório Lawrence Livermore: introdução à computação paralela (em inglês)'),
        'https://hpc.llnl.gov/documentation/tutorials/introduction-parallel-computing-tutorial',
      ],
    ],
  },
  hpc: {
    partes: [
      [
        diz('Quando um PC não basta'),
        diz(
          '<p>Há um ponto em que o problema não cabe na memória ou levaria tempo demais. O USGS, serviço geológico dos Estados Unidos, dá a medida: o que levaria dias no computador da mesa pode levar horas em um supercomputador.</p>',
        ),
      ],
      [
        diz('Quem faz o quê'),
        diz(
          '<table><thead><tr><th>Peça</th><th>Programa</th></tr></thead><tbody><tr><td>Instalar os workers</td><td>Warewulf</td></tr><tr><td>Fila</td><td>Slurm</td></tr><tr><td>Mensagens</td><td>Open MPI</td></tr><tr><td>Pasta de todos</td><td>NFS</td></tr><tr><td>Relógios</td><td>chrony</td></tr><tr><td>Senha entre as máquinas</td><td>munge</td></tr></tbody></table><p>São os mesmos do cluster deste simulador.</p>',
        ),
      ],
      [
        diz('O nó de entrada não é para conta'),
        diz(
          '<p>Em um cluster grande, todos entram pela mesma máquina, a de <b>login</b>. Ali se edita e se manda para a fila. Rodar o cálculo nela deixa todo mundo lento, e os centros proíbem. As contas ficam nos nós de cálculo.</p>',
        ),
      ],
      [
        diz('O que é o OpenHPC'),
        diz(
          '<p>Um projeto da Linux Foundation, de 2015, que junta centenas de pacotes já testados entre si, com receitas passo a passo. Poupa o trabalho de descobrir qual versão de cada coisa combina com as outras.</p>',
        ),
      ],
    ],
    fontes: [
      [diz('OpenHPC: o projeto e as receitas (em inglês)'), 'https://openhpc.community/'],
      [
        diz('USGS: o que é computação de alto desempenho (em inglês)'),
        'https://www.usgs.gov/advanced-research-computing/what-high-performance-computing',
      ],
      [
        diz('Laboratório Lawrence Livermore: como é um cluster grande (em inglês)'),
        'https://hpc.llnl.gov/documentation/tutorials/livermore-computing-resources-and-environment',
      ],
    ],
  },
  pxe: {
    partes: [
      [
        diz('O caminho completo'),
        diz(
          '<ol><li>O worker liga, e a placa de rede pede um endereço por <b>DHCP</b>.</li><li>O master responde com o endereço e com o lugar de onde baixar o programa de boot.</li><li>O worker baixa esse programa, o <b>iPXE</b> ou o <b>GRUB</b>, por TFTP.</li><li>O programa de boot baixa por HTTP o kernel, a imagem e os overlays.</li><li>O Linux começa, todo na memória.</li></ol>',
        ),
      ],
      [
        diz('Por que dois programas'),
        diz(
          '<p>O TFTP é bem simples e cabe na placa de rede, mas é lento. Ele só traz o suficiente para começar. Daí em diante quem trabalha é o HTTP, muito melhor para arquivo grande.</p>',
        ),
      ],
      [
        diz('Um passo ou dois'),
        diz(
          '<p>A imagem pode vir de uma vez, ou em duas etapas: primeiro um Linux pequeno, e ele busca o resto. Parece mais demorado, mas o guia do Warewulf diz que costuma ser mais rápido, porque o Linux baixa melhor do que o programa de boot.</p>',
        ),
      ],
      [
        diz('Mudar sem reiniciar'),
        diz(
          '<p>Parte do overlay pode ser atualizada com a máquina ligada. O <code>wwclient</code> fica em cada worker e busca as mudanças de tempos em tempos. Serve para configuração. Programa novo na imagem ainda pede reinício.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Warewulf: como um worker recebe o sistema (em inglês)'),
        'https://warewulf.org/docs/main/getting-started/provisioning.html',
      ],
    ],
  },
  slurm: {
    partes: [
      [
        diz('Dois programas, dois papéis'),
        diz(
          '<p>O <code>slurmctld</code> fica no master e decide quem usa o quê. O <code>slurmd</code> fica em cada worker e executa. Se o do worker para, o <code>sinfo</code> mostra a máquina como fora do ar, mesmo que ela esteja ligada.</p>',
        ),
      ],
      [
        diz('As palavras da fila'),
        diz(
          '<table><thead><tr><th>Palavra</th><th>O que é</th></tr></thead><tbody><tr><td>node</td><td>uma máquina</td></tr><tr><td>partition</td><td>um grupo delas, com sua fila</td></tr><tr><td>job</td><td>o seu pedido</td></tr><tr><td>step</td><td>cada srun dentro dele</td></tr></tbody></table>',
        ),
      ],
      [
        diz('Por que dizer o tempo certo'),
        diz(
          '<p>O Slurm encaixa pedidos curtos nos buracos da fila, desde que não atrasem os que estão na frente. Isso se chama <b>backfill</b>. Quem pede 24 horas para um trabalho de uma perde a chance de passar. Mas deixe folga: quando o tempo acaba, ele encerra o programa.</p>',
        ),
      ],
      [
        diz('Acompanhar e desistir'),
        diz(
          '<p><code>squeue</code> mostra a fila: <b>R</b> está rodando, <b>PD</b> está esperando. <code>scancel</code> com o número do pedido cancela. Se algo deu errado, comece lendo o arquivo <code>slurm-número.out</code>, na pasta de onde você mandou.</p>',
        ),
      ],
    ],
    fontes: [
      [diz('Slurm: guia rápido (em inglês)'), 'https://slurm.schedmd.com/quickstart.html'],
      [
        diz('Slurm: como a fila é organizada (em inglês)'),
        'https://slurm.schedmd.com/sched_config.html',
      ],
    ],
  },
  mpi: {
    partes: [
      [
        diz('Um padrão, vários programas'),
        diz(
          '<p>O MPI é um documento que diz como cada função deve se comportar. <b>Open MPI</b> e <b>MPICH</b> são programas que seguem o documento. Por isso o mesmo código roda no seu mini PC e em um supercomputador, só compilando de novo.</p>',
        ),
      ],
      [
        diz('Falar com todos de uma vez'),
        diz(
          '<table><thead><tr><th>Função</th><th>O que faz</th></tr></thead><tbody><tr><td>Barrier</td><td>todos esperam todos</td></tr><tr><td>Bcast</td><td>um manda o mesmo a todos</td></tr><tr><td>Scatter</td><td>um dá um pedaço a cada</td></tr><tr><td>Gather</td><td>um recebe os pedaços</td></tr><tr><td>Reduce</td><td>junta com uma conta, como soma</td></tr></tbody></table><p>Todos os processos precisam chamar a função. Se um esquecer, o programa trava.</p>',
        ),
      ],
      [
        diz('O abraço mortal'),
        diz(
          '<p>O <code>Recv</code> só volta quando a mensagem chega. Se o processo 0 espera o 1, e o 1 espera o 0, ninguém manda, e os dois ficam parados para sempre. Combine a ordem: um manda primeiro, o outro recebe primeiro.</p>',
        ),
      ],
      [
        diz('Mandar e continuar'),
        diz(
          '<p><code>Isend</code> e <code>Irecv</code> não esperam. Você pede, segue calculando e confere depois com <code>Wait</code>. É assim que programas bons escondem o tempo da rede: calculam o miolo enquanto as bordas viajam.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Laboratório Lawrence Livermore: curso de MPI (em inglês)'),
        'https://hpc-tutorials.llnl.gov/mpi/',
      ],
      [
        diz('Laboratório Lawrence Livermore: falar com todos de uma vez (em inglês)'),
        'https://hpc-tutorials.llnl.gov/mpi/collective_communication_routines/',
      ],
    ],
  },
  amdahl: {
    partes: [
      [
        diz('A fórmula'),
        diz(
          '<p>Ganho = 1 ÷ (P ÷ N + S). <b>P</b> é a parte que divide, <b>S</b> é a que não divide, e <b>N</b> é o número de processos. Com N enorme, sobra 1 ÷ S. É esse o teto.</p>',
        ),
      ],
      [
        diz('O teto em números'),
        diz(
          '<table><thead><tr><th>Processos</th><th>90%</th><th>95%</th><th>99%</th></tr></thead><tbody><tr><td>10</td><td>5,3</td><td>6,9</td><td>9,2</td></tr><tr><td>100</td><td>9,2</td><td>16,8</td><td>50,3</td></tr><tr><td>1.000</td><td>9,9</td><td>19,6</td><td>91,0</td></tr></tbody></table><p>Cada coluna é quanto do programa divide. Com 95%, nem mil processos passam de 20 vezes.</p>',
        ),
      ],
      [
        diz('Eficiência'),
        diz(
          '<p>Divida o ganho pelo número de processos. No cálculo de π desta página, 14,5 ÷ 16 dá 91%: ótimo. Já 21,5 ÷ 32 dá 67%: um terço do que você ligou está esperando.</p>',
        ),
      ],
      [
        diz('Um jeito de fugir do teto'),
        diz(
          '<p>Aumente o problema junto com as máquinas. Em geral a parte que divide cresce, e a que não divide fica quase igual. É a visão de <b>Gustafson</b>: em vez de terminar antes, fazer mais no mesmo tempo. É assim que supercomputadores são usados.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Laboratório Lawrence Livermore: limites da computação paralela (em inglês)'),
        'https://hpc.llnl.gov/documentation/tutorials/introduction-parallel-computing-tutorial',
      ],
    ],
  },
  vaivem: {
    partes: [
      [
        diz('A conta de cada mensagem'),
        diz(
          '<p>Tempo ≈ latência + tamanho ÷ banda. Um exemplo com 0,1 ms de latência e 107 MB/s:</p><table><thead><tr><th>Envio</th><th>Tempo</th></tr></thead><tbody><tr><td>mil mensagens de 1 KB</td><td>109 ms</td></tr><tr><td>uma de 1 MB</td><td>9,4 ms</td></tr></tbody></table><p>Os mesmos dados, quase 12 vezes mais rápido, só por viajarem juntos.</p>',
        ),
      ],
      [
        diz('Ida ou ida e volta?'),
        diz(
          '<p>No pingue-pongue, um manda e o outro devolve. Alguns programas mostram a volta completa. Outros, como o <code>osu_latency</code>, dividem por dois e mostram só a ida. Antes de comparar dois números, veja qual é qual.</p>',
        ),
      ],
      [
        diz('Por que 1 Gb/s não dá 1 GB/s'),
        diz(
          '<p>O <b>b</b> minúsculo é bit, e o <b>B</b> maiúsculo é byte, com 8 bits. Então 1 Gb/s são 125 MB/s, no papel. Cada pacote ainda leva endereço e conferência junto. Os 107 MB/s medidos são 86% do limite.</p>',
        ),
      ],
      [
        diz('Onde a latência dói mais'),
        diz(
          '<p>Quando os processos precisam combinar algo a cada passo. Mil passos com uma espera de 0,1 ms já somam um décimo de segundo sem calcular nada. Trocar o switch por um mais largo não resolve: a banda sobe, mas a latência fica.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('OSU: os testes de rede usados em HPC (em inglês)'),
        'https://mvapich.cse.ohio-state.edu/benchmarks/',
      ],
      [
        diz('Laboratório Lawrence Livermore: latência e banda (em inglês)'),
        'https://hpc.llnl.gov/documentation/tutorials/introduction-parallel-computing-tutorial',
      ],
    ],
  },
  kubernetes: {
    partes: [
      [
        diz('Pedir em vez de mandar'),
        diz(
          '<p>Você não diz “ligue três contêineres”. Diz “quero três ligados”, em um arquivo. Um programa compara o que existe com o que foi pedido, sem parar, e corrige. Se você apagar uma cópia na mão, ele cria outra.</p>',
        ),
      ],
      [
        diz('Por que existe o pod'),
        diz(
          '<p>O <b>pod</b> é a menor unidade: um ou mais contêineres que dividem rede e disco. Ele é descartável, e o novo ganha outro endereço. Por isso ninguém fala direto com um pod. Fala com o <b>Service</b>, que tem endereço fixo e sabe quais estão de pé.</p>',
        ),
      ],
      [
        diz('Trocar de versão sem cair'),
        diz(
          '<p>O <b>Deployment</b> liga as cópias novas aos poucos e desliga as velhas no mesmo ritmo. Se a versão nova não fica de pé, a troca para, e dá para voltar para a anterior.</p>',
        ),
      ],
      [
        diz('O que ele não faz'),
        diz(
          '<p>Ele não monta a sua imagem, não traz banco de dados pronto e não conserta programa que cai por erro próprio: só reinicia. Quem manda também pode cair: no <b>k3s</b> com um servidor só, se ele para, ninguém corrige nada. Para isso não acontecer, são precisos três.</p>',
        ),
      ],
    ],
    fontes: [
      [diz('Kubernetes: visão geral'), diz('https://kubernetes.io/pt-br/docs/concepts/overview/')],
      [
        diz('Kubernetes: Deployment (em inglês)'),
        'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/',
      ],
      [diz('k3s: como é montado (em inglês)'), 'https://docs.k3s.io/architecture'],
    ],
  },
  dados: {
    partes: [
      [
        diz('Qual combina com o quê'),
        diz(
          '<table><thead><tr><td></td><th>Bom para</th><th>Lembra</th></tr></thead><tbody><tr><td>Spark</td><td>tabelas enormes e SQL</td><td>banco de dados</td></tr><tr><td>Dask</td><td>passar do limite do pandas</td><td>pandas e NumPy</td></tr><tr><td>Ray</td><td>treinar e servir IA</td><td>funções comuns</td></tr></tbody></table><p>O Spark existe desde 2010 e é escrito em Scala. Ele e o Dask vão de um computador até mil.</p>',
        ),
      ],
      [
        diz('Preguiçoso de propósito'),
        diz(
          '<p>No Spark, filtrar e transformar não fazem nada na hora: ele só anota. O trabalho começa quando você pede um resultado, como contar ou salvar. Assim ele enxerga o plano inteiro e não carrega o que não vai usar. Por isso o erro às vezes aparece bem depois da linha errada.</p>',
        ),
      ],
      [
        diz('O tamanho do pedaço'),
        diz(
          '<p>Pedaço grande demais não cabe na memória: com 10 núcleos e pedaços de 1 GB, o Dask usa pelo menos 10 GB. Pequeno demais, o pedágio domina: cada tarefa do Dask custa de 0,2 a 1 ms. No Spark, a sugestão é de 2 a 4 pedaços por núcleo.</p>',
        ),
      ],
      [
        diz('Antes de dividir'),
        diz(
          '<p>A própria documentação do Dask manda tentar outras coisas primeiro: um algoritmo melhor, um formato de arquivo mais eficiente ou uma amostra dos dados. Muitas vezes basta.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Dask: comparação com o Spark (em inglês)'),
        'https://docs.dask.org/en/stable/spark.html',
      ],
      [
        diz('Dask: boas práticas (em inglês)'),
        'https://docs.dask.org/en/stable/best-practices.html',
      ],
      [
        diz('Spark: guia de programação (em inglês)'),
        'https://spark.apache.org/docs/latest/rdd-programming-guide.html',
      ],
      [
        diz('Ray: visão geral (em inglês)'),
        'https://docs.ray.io/en/latest/ray-overview/index.html',
      ],
    ],
  },
  dividir: {
    partes: [
      [
        diz('Como ele reparte'),
        diz(
          '<p>Cada máquina roda um pequeno servidor RPC. A principal reparte o modelo e a conversa conforme a memória livre de cada uma. Quem tem o dobro recebe o dobro. Se quiser outra divisão, use <code>--tensor-split</code>.</p>',
        ),
      ],
      [
        diz('A primeira vez demora'),
        diz(
          '<p>O modelo está em uma máquina só e precisa viajar. São 40 GB a 107 MB/s: mais de 6 minutos. Com a opção <code>-c</code>, cada worker guarda a sua parte no disco, e na próxima vez ela já está lá.</p>',
        ),
      ],
      [
        diz('Pode misturar'),
        diz(
          '<p>Uma placa da NVIDIA, um Mac e um PC sem placa podem trabalhar no mesmo modelo. Só que a corrente anda no passo do mais lento, porque cada palavra passa por todos.</p>',
        ),
      ],
      [
        diz('Por que rede isolada'),
        diz(
          '<p>O projeto avisa que isso é uma prova de conceito, frágil e insegura, e que nunca deve ficar em rede aberta. Quem alcançar a porta conversa direto com um programa que não confere nada.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('llama.cpp: dividir entre máquinas com RPC (em inglês)'),
        'https://github.com/ggml-org/llama.cpp/blob/master/tools/rpc/README.md',
      ],
    ],
  },
  cuda: {
    partes: [
      [
        diz('Dois mundos'),
        diz(
          '<p>O manual chama o processador de <b>host</b> e a placa de <b>device</b>, cada um com a sua memória. O programa sempre começa no host. Ele copia os dados, pede para a placa executar e pode fazer outra coisa enquanto ela trabalha.</p>',
        ),
      ],
      [
        diz('Grupos de 32'),
        diz(
          '<p>As linhas andam em grupos de 32, chamados <b>warps</b>. O grupo inteiro faz a mesma instrução a cada passo. Se metade cai no “se” e metade no “senão”, o grupo faz os dois caminhos, um depois do outro, com metade parada em cada um.</p>',
        ),
      ],
      [
        diz('Para que servem os blocos'),
        diz(
          '<p>As linhas de um bloco rodam na mesma parte do chip e dividem ali uma memória pequena e muito rápida. Blocos diferentes não podem depender um do outro. É essa regra que deixa o mesmo programa rodar em uma placa pequena e em uma enorme: a grande só faz mais blocos por vez.</p>',
        ),
      ],
      [
        diz('E fora da NVIDIA'),
        diz(
          '<p>O <b>ROCm</b> é o conjunto aberto da AMD para a mesma tarefa. PyTorch, Ollama e llama.cpp funcionam nos dois, mas nem todo programa funciona. Antes de comprar a placa, veja se o que você quer rodar aceita a marca dela.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('NVIDIA: o modelo de programação do CUDA (em inglês)'),
        'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html',
      ],
      [
        diz('AMD: o que é o ROCm (em inglês)'),
        'https://rocm.docs.amd.com/en/latest/what-is-rocm.html',
      ],
    ],
  },
  cupy: {
    partes: [
      [
        diz('A troca na prática'),
        diz(
          '<p><code>cp.asarray(x)</code> leva para a placa, e <code>cp.asnumpy(y)</code> traz de volta. Entre as duas, tudo fica lá. Se você trouxer o resultado a cada linha, perde na viagem o que ganhou na conta. O CuPy cobre boa parte do NumPy, mas não tudo: confira a lista.</p>',
        ),
      ],
      [
        diz('Do que o Numba gosta'),
        diz(
          '<p>Laços e contas com matrizes do NumPy, tudo com números. Ele não entende pandas nem objetos variados. Basta pôr <code>@jit</code> em cima da função.</p>',
        ),
      ],
      [
        diz('Uma tradução por tipo'),
        diz(
          '<p>Na primeira chamada ele compila para os tipos que recebeu, e guarda. Chamou de novo com os mesmos tipos, já está pronto. Mudou de inteiro para decimal, compila outra vez. O CuPy também compila na primeira vez, e guarda no disco para a próxima.</p>',
        ),
      ],
      [
        diz('Por que o laço é lento'),
        diz(
          '<p>Em Python puro, a cada volta ele descobre de novo o tipo de cada valor antes de somar. No NumPy, o tipo é um só para a matriz inteira, e o laço roda em código já compilado.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('CuPy: primeiros passos (em inglês)'),
        'https://docs.cupy.dev/en/stable/user_guide/basic.html',
      ],
      [
        diz('Numba: guia de cinco minutos (em inglês)'),
        'https://numba.readthedocs.io/en/stable/user/5minguide.html',
      ],
    ],
  },
  copia: {
    partes: [
      [
        diz('Quanto cada geração leva'),
        diz(
          '<p>Encaixe x16, em um sentido, no papel. A última coluna é um modelo de 5 GB:</p><table><thead><tr><th>PCIe</th><th>GB/s</th><th>5 GB</th></tr></thead><tbody><tr><td>3.0</td><td>15,8</td><td>0,32 s</td></tr><tr><td>4.0</td><td>31,5</td><td>0,16 s</td></tr><tr><td>5.0</td><td>63,0</td><td>0,08 s</td></tr></tbody></table>',
        ),
      ],
      [
        diz('Encaixe grande, poucos fios'),
        diz(
          '<p>Um encaixe pode ter o tamanho do x16 e só 4 pistas ligadas. A placa funciona, mas a cópia fica quatro vezes mais lenta. Acontece muito no segundo encaixe. O manual da placa-mãe diz quantas pistas cada um tem.</p>',
        ),
      ],
      [
        diz('Memória presa no lugar'),
        diz(
          '<p>O sistema pode mudar a memória comum de lugar a qualquer momento. Então o driver copia antes para uma área fixa, e só daí para a placa. Reservando a área fixa (<b>pinned</b>) desde o começo, você pula uma cópia. Fazer isso na última hora não ajuda: pode até demorar o dobro.</p>',
        ),
      ],
      [
        diz('Copiar sem esperar'),
        diz(
          '<p>No PyTorch, <code>non_blocking=True</code> deixa o programa seguir durante a cópia. Na ida é seguro. Na volta, não: se você ler antes de sincronizar, pega um resultado pela metade.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('PyTorch: como copiar para a placa (em inglês)'),
        'https://docs.pytorch.org/tutorials/intermediate/pinmem_nonblock.html',
      ],
      [
        diz('Wikipedia: as gerações do PCIe (em inglês)'),
        'https://en.wikipedia.org/wiki/PCI_Express',
      ],
    ],
  },
  medir: {
    partes: [
      [
        diz('O jeito pronto'),
        diz(
          '<p>No CuPy, <code>cupyx.profiler.benchmark(f, (x,), n_repeat=20)</code> faz os cuidados por você: aquece, sincroniza, repete e mostra o tempo do processador separado do tempo da placa.</p>',
        ),
      ],
      [
        diz('O jeito manual'),
        diz(
          '<p>No PyTorch, chame <code>torch.cuda.synchronize()</code> <b>antes de ligar</b> e <b>antes de parar</b> o relógio. O primeiro garante que não sobrou trabalho antigo. O segundo espera o seu terminar.</p>',
        ),
      ],
      [
        diz('O que atrasa a primeira vez'),
        diz(
          '<p>O driver prepara a placa na primeira chamada, e o CuPy compila cada função que ainda não viu. Isso pode ser muito mais longo do que a conta. No CuPy, o compilado fica no disco, então a primeira vez de hoje pode ser mais rápida do que a de ontem.</p>',
        ),
      ],
      [
        diz('O que anotar junto'),
        diz(
          '<p>O tamanho dos dados, o tipo (float32 ou float64), a placa, a versão do driver e quantas vezes repetiu. Sem isso, ninguém consegue repetir o seu número, nem você daqui a um mês.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('CuPy: como medir o desempenho (em inglês)'),
        'https://docs.cupy.dev/en/stable/user_guide/performance.html',
      ],
      [
        diz('PyTorch: por que a placa não espera (em inglês)'),
        'https://docs.pytorch.org/docs/stable/notes/cuda.html',
      ],
    ],
  },
  partes: {
    partes: [
      [
        diz('A regra do vLLM'),
        diz(
          '<table><thead><tr><th>O modelo</th><th>O que fazer</th></tr></thead><tbody><tr><td>cabe em uma placa</td><td>não divida</td></tr><tr><td>cabe em uma máquina</td><td>tensor parallel</td></tr><tr><td>não cabe em uma</td><td>tensor + pipeline</td></tr></tbody></table><p>No último caso, com 2 máquinas de 8 placas, use 8 em tensor e 2 em pipeline.</p>',
        ),
      ],
      [
        diz('Não é qualquer número'),
        diz(
          '<p>As “cabeças de atenção” do modelo precisam ser divididas igualmente. Um modelo com 32 aceita 2, 4 ou 8 placas, mas não 3. É um dos motivos de tanto servidor de IA ter 4 ou 8 placas.</p>',
        ),
      ],
      [
        diz('Leia a primeira tela'),
        diz(
          '<p>Ao começar, o vLLM diz quantos tokens cabem na conversa e quantas pessoas isso atende. No exemplo da documentação, 643.232 tokens dão umas 15 conversas de 40.960. Se o número der menos de 1, o modelo coube, mas uma conversa do tamanho máximo não.</p>',
        ),
      ],
      [
        diz('A terceira opção: copiar'),
        diz(
          '<p>Se o modelo cabe em uma placa e você tem quatro, ponha uma cópia em cada uma e divida as pessoas entre elas. As placas não precisam conversar, e quatro atendem quase quatro vezes mais gente.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('vLLM: dividir entre placas e máquinas (em inglês)'),
        'https://docs.vllm.ai/en/latest/serving/parallelism_scaling.html',
      ],
      [
        diz('Hugging Face: tipos de divisão entre placas (em inglês)'),
        'https://huggingface.co/docs/transformers/perf_train_gpu_many',
      ],
    ],
  },
  lote: {
    partes: [
      [
        diz('O lote antigo esperava'),
        diz(
          '<p>Antes, o lote começava e terminava junto. Se uma resposta tinha 20 palavras e outra 500, a primeira ficava ocupando lugar até a segunda acabar. Quanto mais variadas as respostas, maior o desperdício.</p>',
        ),
      ],
      [
        diz('O lote contínuo'),
        diz(
          '<p>Agora o grupo é refeito a cada token. Quem terminou sai na hora, e o próximo da fila entra no lugar. Perguntas novas são lidas em pedaços, no meio das respostas dos outros, para ninguém parar.</p>',
        ),
      ],
      [
        diz('Quem manda é a memória'),
        diz(
          '<p>Cada pessoa no lote tem a própria conversa guardada na VRAM. Antes se reservava espaço para a conversa mais longa possível, e quase tudo ficava vazio. O vLLM guarda em <b>páginas</b>, como o sistema faz com a RAM, e dá uma nova só quando precisa.</p>',
        ),
      ],
      [
        diz('Quanto isso rende'),
        diz(
          '<p>No artigo que apresentou a ideia, em 2023, o vLLM atendeu de 2 a 4 vezes mais que os melhores programas da época, com a mesma espera. O ganho foi maior com textos longos e modelos grandes.</p>',
        ),
      ],
    ],
    fontes: [
      [
        diz('Hugging Face: o lote contínuo do zero (em inglês)'),
        'https://huggingface.co/blog/continuous_batching',
      ],
      [diz('Artigo do vLLM: memória em páginas (em inglês)'), 'https://arxiv.org/abs/2309.06180'],
    ],
  },
};
