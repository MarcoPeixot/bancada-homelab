// De onde veio o preço de cada peça. O valor fica em pecas.js; aqui, onde ele foi visto.
// É o preço à vista no Pix, sem oferta relâmpago, arredondado para a dezena.
import { diz } from '../idioma.js';

export const DATA_PRECOS = diz('29/12/2026');

const kabum = (codigo, nota) => ({
  loja: 'KaBuM!',
  url: `https://www.kabum.com.br/produto/${codigo}`,
  nota,
});

const pares = diz('dois pentes avulsos');

/** nota: por que o preço não é exatamente o desta peça. Sem url, é estimativa. */
export const PRECOS = {
  gtorre: kabum(912993),
  gmadeira: kabum(1002929),
  gcompacta: kabum(909319),
  m3080: {
    loja: 'Newsoft',
    url: 'https://www.newsoftrj.com.br/mini-pc-dell-optiplex-3080-intel-core-i5-10500t-10-geracao-16gb-de-ram-ssdm2-256gb-semi-novo',
    nota: diz('usado, já sem a memória e o disco'),
  },
  m3080i3: { nota: diz('usado: estimativa a partir do modelo com i5') },
  m7010: kabum(1043085, diz('preço do 7020, já sem a memória e o disco')),
  mn100: kabum(632949, diz('já sem a memória e o disco')),
  pi5: {
    loja: 'RoboCore',
    url: 'https://www.robocore.net/raspberry-pi-board',
    nota: diz('estava esgotado'),
  },

  b550m: kabum(952750),
  b650: kabum(677467),
  x670e: kabum(626281, diz('preço da X870E, que a substituiu')),
  h610m: kabum(1074965),
  z790: kabum(543561),

  r5600g: kabum(1000738, diz('preço do 5600GT, o que ainda se acha')),
  r5700x: kabum(320797),
  r7600: kabum(405799),
  r7800x3d: kabum(426262),
  r7950x: kabum(390981),
  i312100: kabum(283715),
  i514400: kabum(1064314),
  i714700k: kabum(497575),

  box: kabum(909144),
  torre: kabum(1080854),
  aio: kabum(593858),

  'd4-16': kabum(548584, pares),
  'd4-32': kabum(1078362, pares),
  'd5-32': kabum(1076837),
  // a página deste produto redireciona para ela mesma sem parar, então o link é o da busca
  'd5-64': { loja: 'KaBuM!', url: 'https://www.kabum.com.br/busca/memoria-ddr5-64gb-2x32gb' },
  'so4-16': kabum(643765, pares),
  'so4-32': kabum(1078568, pares),
  'so4-64': kabum(548594, pares),

  hdd: kabum(1087931),
  sata: kabum(357762),
  sata2: kabum(649672),
  nvme1: kabum(621162),
  nvme: kabum(275611),
  nvme5: kabum(542130),

  g1650: kabum(1022083),
  g3060: kabum(475651),
  g4060ti: kabum(1078259, diz('preço da RTX 5060 Ti de 16 GB, que a substituiu')),
  g5070: kabum(1078270),
  g3090: {
    loja: 'Mercado Livre',
    url: 'https://lista.mercadolivre.com.br/rtx-3090-usada',
    nota: diz('usada: estimativa pelos anúncios'),
  },
  rx9070xt: kabum(736834),
  g5080: kabum(1078255),
  g5090: {
    loja: 'RadarGPU',
    url: 'https://radargpu.com.br/gpu/rtx-5090/',
    nota: diz('mediana de 30 dias entre lojas'),
  },

  r2g: kabum(903483),
  r10g: kabum(132573),
  rk6: { nota: diz('estimativa para uma estante de aço') },
  rk6s: kabum(1049990, diz('estante estimada mais este switch')),
  nb600: kabum(916112),
  nb1500: kabum(609642),
  f450: kabum(1083475, diz('preço de uma de 500 W')),
  f650: kabum(603223),
  f850: kabum(1059447),
  f1200: kabum(902912),
  f1600: kabum(1003734),
};
