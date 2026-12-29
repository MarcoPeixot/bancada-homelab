// Textos da bancada: abas, fichas das peças e frases do fim.
import { diz } from '../idioma.js';

export const num = (n, casas = 0) =>
  n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: casas });
export const reais = n => 'R$ ' + num(n);

export const dinheiro = n =>
  'R$ ' + n.toLocaleString(diz('pt-BR'), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const ABAS = {
  gabinete: [
    diz('Gabinete'),
    diz(
      'A caixa decide o que cabe dentro. Uma torre aceita placa de vídeo e vários discos. Um mini PC já vem com placa, processador e fonte, e gasta pouca luz.',
    ),
    '',
  ],
  placa: [
    diz('Placa-mãe'),
    diz(
      'Liga todas as peças. O soquete decide qual processador entra, e o tipo de memória também depende dela.',
    ),
    diz('Placa-mãe presa. Repare no soquete vazio no alto: é o lugar do processador.'),
  ],
  cpu: [
    diz('Processador'),
    diz(
      'Faz o trabalho geral. Em jogos, ele define o teto de quadros. Para IA local pesa pouco: quem manda é a placa de vídeo.',
    ),
    diz('Processador no soquete. Ele não pode ligar sem um cooler por cima.'),
  ],
  cooler: [
    'Cooler',
    diz(
      'Tira o calor do processador. Compare os watts que ele dissipa com os watts do processador.',
    ),
    diz('Cooler preso. Entre ele e o processador vai uma camada fina de pasta térmica.'),
  ],
  ram: [
    diz('Memória'),
    diz(
      'Guarda o que está em uso. Se o modelo de IA não cabe na placa de vídeo, o resto vem para cá e fica bem mais lento.',
    ),
    diz(
      'Os dois pentes foram em slots alternados. Assim a placa lê os dois ao mesmo tempo, em dual channel.',
    ),
  ],
  disco: [
    diz('Discos'),
    diz(
      'O primeiro guarda o sistema: prefira um SSD. Os outros dois vão nas gavetas da frente, para dados. Com dois iguais dá para espelhar.',
    ),
    diz('Disco no lugar.'),
  ],
  gpu: [
    diz('Placa de vídeo'),
    diz(
      'Manda nos jogos e na IA. Para IA, a VRAM define se o modelo cabe. Para jogos, resolução alta pede placa mais forte.',
    ),
    diz('Placa de vídeo no slot PCIe. Ela costuma ser a peça que mais puxa energia da fonte.'),
  ],
  fonte: [
    diz('Fonte'),
    diz('Alimenta tudo. Deixe uns 40% de folga, porque placas de vídeo têm picos de consumo.'),
    diz('Fonte no lugar.'),
  ],
  rede: [
    diz('Rede'),
    diz(
      'A placa-mãe já tem rede de 2,5 Gb/s. Uma placa de 10 Gb/s compensa em um servidor de arquivos ou em um cluster.',
    ),
    diz('Placa de rede no slot de baixo.'),
  ],
  nobreak: [
    diz('Nobreak'),
    diz(
      'Uma bateria entre a tomada e a fonte. Segura quedas curtas e dá tempo de desligar direito. É opcional.',
    ),
    diz('Nobreak ao lado da máquina, com a fonte ligada nele.'),
  ],
  rack: [
    'Rack',
    diz(
      'Uma estante para empilhar mini PCs e deixar os cabos em ordem. É opcional, e fica ao lado da máquina. Para usá-lo cheio, com cinco PCs, jogue a trilha Cluster.',
    ),
    diz('Rack na bancada, ao lado da máquina.'),
  ],
  cabos: [diz('Cabos')],
};

// a página do caderno que explica cada aba
export const NO_CADERNO = {
  placa: 'soquete',
  cpu: 'nucleos',
  ram: 'ram',
  disco: 'discos',
  gpu: 'placas',
  fonte: 'fonte',
  rede: 'cluster',
  nobreak: 'fonte',
  rack: 'cluster',
  cabos: 'cabos',
};

export const FICHA = {
  gabinete: p =>
    p.mini
      ? diz`Vem com ${p.traz.cpu.nome}, ${p.traz.cpu.nucleos} núcleos, cooler e fonte de ${p.traz.fonte.watts} W. Sem lugar para placa de vídeo`
      : `${p.micro ? diz('Placas até micro-ATX') : diz('Placas ATX e micro-ATX')}, ${p.discos === 1 ? diz('um disco com cabo') : p.discos + diz(' discos com cabo')}${p.gpu ? diz`, placa de vídeo até ${num(p.gpu * 10)} cm` : ''}`,
  placa: p =>
    diz`Soquete ${p.soquete}, memória ${p.ddr}, ${p.slots === 2 ? diz('dois slots') : diz('um slot')} para placa de vídeo`,
  cpu: p =>
    diz`Soquete ${p.soquete}, ${p.nucleos} núcleos, ${p.watts} W, ${p.video ? diz('com') : diz('sem')} vídeo integrado`,
  cooler: p => diz`Dissipa até ${p.dissipa} W`,
  ram: p => `${p.so ? diz('Tamanho de notebook, ') : ''}${p.ddr}, ${p.banda} GB/s`,
  disco: p =>
    diz`Lê ${num(p.mbs)} MB/s, ${p.m2 ? diz('encaixa na placa-mãe (M.2)') : diz('ligado por cabo SATA')}`,
  gpu: p => diz`${p.vram} GB de VRAM, ${num(p.banda)} GB/s, ${p.watts} W`,
  fonte: p => diz`Entrega até ${num(p.watts)} W`,
  rede: p => diz`${num(p.gbps, 1)} Gb/s, ${num(p.gbps * 125 * 0.94)} MB/s na prática`,
  nobreak: p => diz`Aguenta até ${num(p.watts)} W, bateria de ${p.wh} Wh`,
  rack: p =>
    p.switch
      ? diz('Switch de 1 Gb/s já instalado em cima')
      : diz('Aço, aberto dos lados para o ar passar'),
};

export const RESPOSTA = diz(
  'Para escrever cada pedacinho de texto, o modelo lê todos os seus pesos na memória, do começo ao fim. Um modelo de 5 GB que responde a 40 tokens por segundo está lendo uns 200 GB por segundo. A memória comum do computador entrega de 50 a 80 GB por segundo. A memória da placa de vídeo entrega centenas. Por isso, o que importa primeiro é o modelo caber inteiro na VRAM, e só depois a velocidade dela.',
);

export const FIM = {
  jogos: diz('O jogo roda na máquina que você montou.'),
  ia: diz('O modelo responde no terminal, pela API e pela tela de conversa.'),
  casa: diz('Os serviços estão rodando e voltam sozinhos se a máquina reiniciar.'),
  mini: diz('Tudo rodando em uma caixa que cabe na mão.'),
  nuvem: diz(
    'O servidor está rodando no data center. Em uma nuvem de verdade, a conta corre até você apagar a máquina.',
  ),
  aws: diz(
    'O sistema funciona no emulador. Em uma conta de verdade, os comandos são quase os mesmos, e aí entram as permissões e a cobrança por uso.',
  ),
  cluster: diz('As máquinas estão trabalhando juntas.'),
  livre: diz('Agora a máquina é sua.'),
};
