// Trilhas e objetivos das trilhas de montagem.
import { diz } from '../idioma.js';

/** Trilhas que ficam juntas na aba Minigames, na ordem em que aparecem. */
export const MINIGAMES = ['clientes', 'conserto', 'hardware'];

export const TRILHAS = {
  clientes: [
    diz('Clientes'),
    diz(
      'Cada pessoa conta o problema dela com as próprias palavras. Descubra que máquina resolve, monte dentro do orçamento e aprenda uma novidade por pedido.',
    ),
  ],
  jogos: [
    diz('PC gamer'),
    diz('Monte um PC para jogar e sinta a diferença entre 30, 60 e 120 quadros por segundo.'),
  ],
  ia: [
    diz('IA local'),
    diz('Rode modelos de linguagem na sua própria máquina, sem mandar nada para fora.'),
  ],
  casa: [
    'On-premise',
    diz('Servidores que ficam com você: site, nuvem pessoal e o servidor de uma empresa.'),
  ],
  mini: [
    diz('Mini PC e Mac'),
    diz(
      'Homelab que cabe na mão: mini PCs de escritório e o Mac mini. Gastam pouca luz e ficam ligados o dia inteiro.',
    ),
  ],
  hardware: [
    'Hardware',
    diz('Reconheça peças, encaixes e cabos, e descubra por que um computador parou.'),
  ],
  nuvem: [
    diz('Nuvem'),
    diz('Alugue uma máquina em um data center, acesse por SSH e cuide da conta no fim do mês.'),
  ],
  aws: [
    'AWS',
    diz(
      'S3, Lambda, DynamoDB e filas em uma AWS simulada, sem conta e sem cobrança. Já abre no terminal: não precisa montar nada.',
    ),
  ],
  cluster: [
    'Cluster',
    diz(
      'Vários computadores trabalhando como um só: Slurm e MPI, Kubernetes e IA dividida entre máquinas.',
    ),
  ],
  conserto: [
    diz('Conserto'),
    diz('O servidor já existe e algo quebrou. Investigue pelo terminal e coloque de volta no ar.'),
  ],
};

// pronta: uma montagem que cumpre o objetivo. docker: o modo de fábrica dos objetivos que dá para
// fazer com ou sem contêineres
// Clientes: roteiro é o objetivo que empresta os passos do terminal. ensina é a novidade do pedido, com
// a página do caderno que a explica. fora: o servidor também precisa abrir longe de casa
export const MISSOES = [
  {
    id: 'cpadaria',
    cliente: 'Lia',
    roteiro: 'site',
    docker: true,
    pronta: 'b550m r5600g box d4-16 sata f450',
    trilha: 'clientes',
    nome: diz('O cardápio da padaria'),
    resumo: diz(
      '“Quero o cardápio no ar, para o bairro abrir no celular. E se o computador queimar, quero passar tudo para outro sem refazer nada.” Lia, da padaria.',
    ),
    fim: diz('“Abri no celular e apareceu na hora. Já mandei no grupo do bairro!” Lia'),
    ensina: {
      nome: 'Docker',
      pagina: 'conteiner',
      texto: diz(
        'Ele guarda o programa e tudo o que ele precisa em um pacote, a imagem. O pacote roda igual em qualquer máquina: se esta queimar, o mesmo site sobe em outra.',
      ),
    },
    orcamento: 5000,
    ram: 16,
    ssd: true,
  },
  {
    id: 'cluz',
    cliente: 'Rui',
    roteiro: 'lab',
    pronta: 'm3080 so4-16 nvme1',
    trilha: 'clientes',
    nome: diz('Ligado o dia inteiro'),
    resumo: diz(
      '“Quero guardar as senhas da oficina e saber quando algo sai do ar. Só que a conta de luz já está alta, e o lugar é uma prateleira.” Rui, da oficina.',
    ),
    fim: diz('“Nem ouço ele ligado. E ninguém mais anota senha em papel.” Rui'),
    ensina: {
      nome: 'Docker Compose',
      pagina: 'conteiner',
      texto: diz(
        'Em vez de decorar um comando comprido por programa, você descreve todos em um arquivo só. Um comando sobe tudo, e o arquivo serve de receita para a próxima máquina.',
      ),
    },
    orcamento: 4200,
    ram: 16,
    ssd: true,
    watts: 65,
  },
  {
    id: 'cjogo',
    cliente: 'Caio',
    pronta: 'b550m r5700x box d4-16 sata g5070 f650',
    trilha: 'clientes',
    nome: diz('O monitor novo do Caio'),
    resumo: diz(
      '“Comprei um monitor de 1440p e o jogo engasga. Quero tudo bonito e liso, mas não me venda peça à toa.” Caio, que joga toda noite.',
    ),
    fim: diz('“Nossa, ficou liso. E ainda sobrou para o jogo!” Caio'),
    ensina: {
      nome: diz('Quadros por segundo'),
      pagina: 'quadros',
      texto: diz(
        'É quantas imagens a máquina desenha em um segundo. Resolução maior pesa na placa de vídeo, e o processador põe um teto. A máquina anda no ritmo do mais lento dos dois.',
      ),
    },
    orcamento: 12500,
    ram: 16,
    ssd: true,
    tela: '1440p',
    fps: 100,
  },
  {
    id: 'cfotos',
    cliente: 'Téo',
    roteiro: 'nas',
    docker: true,
    fora: true,
    pronta: 'b550m r5600g box d4-16 sata hdd hdd f450',
    trilha: 'clientes',
    nome: diz('Quinze anos de fotos'),
    resumo: diz(
      '“Quero ver minhas fotos fora de casa sem pagar iCloud. São uns 3 TB, e não posso perder nenhuma, nem se um disco queimar.” Téo, que viaja muito.',
    ),
    fim: diz('“Abri o álbum da rodoviária, no 4G. E estão na minha casa!” Téo'),
    ensina: {
      nome: 'Tailscale',
      pagina: 'tailscale',
      texto: diz(
        'Ele junta os seus aparelhos em uma rede particular e criptografada, onde quer que estejam. Você alcança o servidor de casa sem abrir nenhuma porta do roteador para a internet.',
      ),
    },
    orcamento: 7800,
    ram: 16,
    ssd: true,
    raid: 4,
  },
  {
    id: 'ccontratos',
    cliente: 'Nina',
    docker: false,
    pronta: 'b550m r5600g box d4-16 sata g3060 f450',
    trilha: 'clientes',
    nome: diz('Contratos que não saem daqui'),
    resumo: diz(
      '“Quero um assistente que resuma contratos, mas nenhum pode sair do escritório. E não tenho paciência para ver texto pingando na tela.” Nina, do escritório.',
    ),
    fim: diz('“Resumiu antes de eu pegar o café. E nada foi para a internet.” Nina'),
    ensina: {
      nome: diz('Tokens por segundo'),
      pagina: 'token',
      texto: diz(
        'O modelo escreve em pedacinhos de palavra, os tokens. Tokens por segundo é a velocidade da resposta. Veja no fim da conversa a linha "eval rate".',
      ),
    },
    orcamento: 8500,
    ram: 16,
    modelo: 'm8',
    tps: 40,
  },

  {
    id: 'j1080',
    pronta: 'b550m r5600g box d4-16 sata g3060 f450',
    trilha: 'jogos',
    nome: diz('Primeiro PC gamer'),
    resumo: diz('Jogo de mundo aberto em 1080p, com folga para ficar fluido.'),
    orcamento: 8500,
    ram: 16,
    ssd: true,
    tela: '1080p',
    fps: 60,
  },
  {
    id: 'j1440',
    pronta: 'b650 r7600 box d5-32 sata rx9070xt f850',
    trilha: 'jogos',
    nome: diz('Jogar em 1440p'),
    resumo: diz('Mais resolução e 100 quadros por segundo. A placa de vídeo passa a mandar.'),
    orcamento: 18500,
    ram: 32,
    ssd: true,
    tela: '1440p',
    fps: 100,
  },
  {
    id: 'j4k',
    pronta: 'b650 r7800x3d torre d5-32 sata g5090 f1200',
    trilha: 'jogos',
    nome: diz('4K sem concessões'),
    resumo: diz('Quatro vezes mais pontos que 1080p, com tudo no máximo.'),
    orcamento: 63000,
    ram: 32,
    ssd: true,
    tela: '4K',
    fps: 100,
  },

  {
    id: 'ia8',
    docker: false,
    pronta: 'b550m r5600g box d4-16 sata g3060 f450',
    trilha: 'ia',
    nome: diz('IA local de entrada'),
    resumo: diz('Um assistente de 8 bilhões de parâmetros, do tipo que cabe em uma placa comum.'),
    orcamento: 8500,
    ram: 16,
    modelo: 'm8',
    tps: 20,
  },
  {
    id: 'ia32',
    docker: false,
    pronta: 'b650 r7600 box d5-32 nvme g3090 f850',
    trilha: 'ia',
    nome: diz('IA local séria'),
    resumo: diz('Um modelo de 32 bilhões de parâmetros. A VRAM vira o centro do projeto.'),
    orcamento: 19000,
    ram: 32,
    modelo: 'm32',
    tps: 15,
  },
  {
    id: 'ia70',
    docker: false,
    pronta: 'x670e r7600 box d5-32 nvme g3090 g3090 f1200',
    trilha: 'ia',
    nome: diz('IA local pesada'),
    resumo: diz('Um modelo de 70 bilhões de parâmetros. Nenhuma placa desta loja aguenta sozinha.'),
    orcamento: 32000,
    ram: 32,
    modelo: 'm70',
    tps: 10,
  },

  {
    id: 'site',
    docker: false,
    pronta: 'b550m r5600g box d4-16 sata f450',
    trilha: 'casa',
    nome: diz('Site pequeno'),
    resumo: diz('Servidor web com banco de dados. Não precisa de placa de vídeo.'),
    orcamento: 5000,
    ram: 16,
    ssd: true,
  },
  {
    id: 'nas',
    docker: true,
    pronta: 'b550m r5600g box d4-16 sata hdd hdd f450',
    trilha: 'casa',
    nome: diz('Nuvem pessoal'),
    resumo: diz(
      'O seu próprio iCloud: fotos e arquivos em dois discos espelhados, para não perder nada se um queimar.',
    ),
    orcamento: 7800,
    ram: 16,
    ssd: true,
    raid: 4,
  },
  {
    id: 'empresa',
    docker: true,
    pronta: 'b650 r7950x torre d5-64 nvme hdd hdd f450',
    trilha: 'casa',
    nome: diz('Servidor de empresa'),
    resumo: diz(
      'Arquivos, banco de dados e outros serviços para a equipe, com backup automático e firewall.',
    ),
    orcamento: 22000,
    ram: 64,
    ssd: true,
    raid: 4,
    nucleos: 16,
  },

  {
    id: 'lab',
    pronta: 'm3080 so4-16 nvme',
    trilha: 'mini',
    nome: diz('Homelab em um mini PC'),
    resumo: diz(
      'Um computador de escritório usado vira servidor: painel, cofre de senhas e monitor, sem subir a conta de luz.',
    ),
    orcamento: 5500,
    ram: 16,
    ssd: true,
    watts: 65,
  },
  {
    id: 'macia',
    trilha: 'mini',
    mac: true,
    nome: diz('Mac mini com IA'),
    resumo: diz(
      'O Ollama direto no macOS. A memória do Mac serve de VRAM, então escolha pensando no modelo.',
    ),
    orcamento: 16000,
    ram: 24,
    modelo: 'm8',
    tps: 18,
  },
  {
    id: 'macia32',
    trilha: 'mini',
    mac: true,
    nome: diz('Mac mini com IA grande'),
    resumo: diz(
      'Um modelo de 32 bilhões de parâmetros em uma caixa de 13 cm. Quanto de memória ele pede?',
    ),
    orcamento: 30000,
    ram: 24,
    modelo: 'm32',
    tps: 8,
  },
  {
    id: 'macdocker',
    trilha: 'mini',
    mac: true,
    nome: diz('Docker no Mac mini'),
    resumo: diz(
      'No Mac, o Docker precisa do Docker Desktop, que liga um Linux escondido. Suba um site e entenda a diferença.',
    ),
    orcamento: 14000,
    ram: 16,
  },

  {
    id: 'nsite',
    docker: false,
    trilha: 'nuvem',
    nome: diz('Site na nuvem'),
    resumo: diz('Uma máquina virtual no ar o mês inteiro, perto de quem acessa do Brasil.'),
    mes: 320,
    ram: 4,
    latencia: 50,
    portas: [22, 80],
  },
  {
    id: 'nia',
    docker: false,
    trilha: 'nuvem',
    nome: diz('IA na nuvem'),
    resumo: diz('Um modelo de 32 bilhões de parâmetros em uma GPU alugada por hora.'),
    mes: 1800,
    ram: 32,
    portas: [22],
    modelo: 'm32',
    tps: 15,
    disco: 40,
  },

  {
    id: 'livre',
    pronta: 'b550m r5600g box d4-16 sata f450',
    trilha: 'livre',
    nome: diz('Montagem livre'),
    resumo: diz('Sem objetivo e sem orçamento.'),
    orcamento: Infinity,
    ram: 0,
  },
];
