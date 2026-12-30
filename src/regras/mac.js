// Mac mini: chips, opções, preço e a montagem equivalente.
import { diz } from '../idioma.js';

// ---- Mac mini. Núcleos, memória e banda: ficha da Apple. O preço de partida de cada chip é o da loja da Apple no Brasil em 29/12/2026; o que cada opção acrescenta é estimativa.
export const MAC_CHIPS = [
  {
    id: 'm6',
    nome: 'M6',
    nucleos: 12,
    gpu: 12,
    preco: 10799,
    mems: [16, 24, 32],
    ssds: [256, 512, 1000, 2000],
    banda: gb => (gb > 16 ? 170 : 153),
    watts: 45,
    para: diz('Servidor de casa, Docker e modelos pequenos.'),
  },
  {
    id: 'm5p',
    nome: 'M5 Pro',
    nucleos: 15,
    gpu: 16,
    preco: 18999,
    mems: [24, 48, 64],
    ssds: [512, 1000, 2000, 4000],
    banda: () => 307,
    watts: 90,
    para: diz('O dobro da velocidade de memória: é o que conta para IA.'),
  },
  {
    id: 'm5px',
    nome: diz('M5 Pro, 18 núcleos'),
    curto: 'M5 Pro',
    nucleos: 18,
    gpu: 20,
    preco: 21399,
    mems: [24, 48, 64],
    ssds: [512, 1000, 2000, 4000],
    banda: () => 307,
    watts: 100,
    para: diz('Mais núcleos para compilar e rodar muita coisa junta. Na IA, a memória é a mesma.'),
  },
];

export const MAC = { chip: 'm6', gb: 16, ssd: 256, rede: 2.5 };

/** Acerta uma configuração que o chip não oferece. */
export function acertarMac(c) {
  const k = MAC_CHIPS.find(x => x.id === c?.chip) ?? MAC_CHIPS[0];
  return {
    chip: k.id,
    gb: k.mems.includes(+c?.gb) ? +c.gb : k.mems[0],
    ssd: k.ssds.includes(+c?.ssd) ? +c.ssd : k.ssds[0],
    rede: +c?.rede === 10 ? 10 : 2.5,
  };
}

export const extraMac = {
  gb: (k, v) => (v - k.mems[0]) * 325,
  ssd: (k, v) => Math.round((v - k.ssds[0]) / 256) * 1100,
  rede: v => (v === 10 ? 1000 : 0),
};

export function precoMac(c) {
  const k = MAC_CHIPS.find(x => x.id === c.chip);
  return k.preco + extraMac.gb(k, c.gb) + extraMac.ssd(k, c.ssd) + extraMac.rede(c.rede);
}

/**
 * O Mac configurado no mesmo formato de uma montagem. Tudo é soldado: outra configuração é outro
 * Mac.
 */
export function maquinaMac(c) {
  const k = MAC_CHIPS.find(x => x.id === c.chip);
  const id = `mac-${c.chip}-${c.gb}-${c.ssd}-${c.rede}`;
  const tb = c.ssd / 1000;
  const f = { preco: 0, fixo: true };
  const traz = {
    placa: {
      id,
      tipo: 'placa',
      nome: 'Mac mini',
      mac: true,
      slots: 0,
      soquete: 'soldado',
      base: 5,
      rede: c.rede,
      ...f,
    },
    cpu: {
      id,
      tipo: 'cpu',
      nome: 'Apple ' + (k.curto ?? k.nome),
      marca: 'Apple',
      nucleos: k.nucleos,
      linhas: k.nucleos,
      gpu: k.gpu,
      watts: k.watts,
      video: 60,
      fps: 100,
      ...f,
    },
    cooler: { id, tipo: 'cooler', nome: diz('Ventoinha do Mac mini'), dissipa: 155, ...f },
    ram: {
      id,
      tipo: 'ram',
      nome: diz`${c.gb} GB de memória unificada`,
      gb: c.gb,
      banda: k.banda(c.gb),
      ...f,
    },
    disco: {
      id,
      tipo: 'disco',
      nome: diz`SSD de ${c.ssd < 1000 ? c.ssd + ' GB' : tb + ' TB'}`,
      tb,
      mbs: 6000,
      ssd: true,
      m2: true,
      ...f,
    },
    fonte: { id, tipo: 'fonte', nome: diz('Fonte interna'), watts: 155, ...f },
  };
  return {
    gabinete: { id, tipo: 'gabinete', nome: 'Mac mini', mac: true, preco: precoMac(c), traz },
    ...traz,
  };
}

/**
 * Quanto da memória unificada o macOS deixa para a GPU: dois terços até 36 GB, três quartos acima.
 * Regra de uso comum, aproximada.
 */
export const memoriaGpuMac = gb => gb * (gb > 36 ? 0.75 : 2 / 3);
