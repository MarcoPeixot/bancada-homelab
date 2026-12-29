// Confere se a montagem cumpre o objetivo.
import { diz } from '../idioma.js';
import { JOGOS, MODELOS, TELAS, quadros, rodar } from './desempenho.js';
import { consumo, espelho, num, preco } from './montagem.js';

export function itemModelo(m, missao) {
  const x = MODELOS[missao.modelo];
  const r = rodar(m, x);
  return {
    ok: r.tps >= missao.tps,
    texto: diz`${x.nome} ${r.tps ? diz`a ${num(r.tps)} tokens/s, ${r.onde}` : r.onde}. O objetivo pede ${missao.tps} tokens/s`,
  };
}

export function avaliar(m, missao) {
  if (missao.id === 'livre') return [];
  const itens = [
    {
      ok: preco(m) <= missao.orcamento,
      texto: diz`Custou R$ ${num(preco(m))} de R$ ${num(missao.orcamento)}`,
    },
    {
      ok: m.ram.gb >= missao.ram,
      texto: diz`${m.ram.gb} GB de RAM, o objetivo pede ${missao.ram} GB`,
    },
  ];
  if (missao.watts) {
    itens.push({
      ok: consumo(m) <= missao.watts,
      texto: diz`Puxa até ${num(consumo(m))} W, o objetivo pede no máximo ${missao.watts} W`,
    });
  }
  if (missao.nucleos) {
    itens.push({
      ok: m.cpu.nucleos >= missao.nucleos,
      texto: diz`${m.cpu.nucleos} núcleos, o objetivo pede ${missao.nucleos}`,
    });
  }
  if (missao.ssd) {
    itens.push({
      ok: m.disco.ssd,
      texto: m.disco.ssd
        ? diz('Sistema em um SSD')
        : diz('O primeiro disco é um HD, e o sistema fica lento: comece por um SSD'),
    });
  }
  if (missao.raid) {
    itens.push({
      ok: espelho(m) >= missao.raid,
      texto: espelho(m)
        ? diz`Dois discos iguais de ${espelho(m)} TB para espelhar`
        : diz`Faltam dois discos iguais de ${missao.raid} TB, além do disco do sistema`,
    });
  }
  if (missao.tela) {
    const q = quadros(m, JOGOS.mundo, TELAS[missao.tela]);
    itens.push({
      ok: q.fps >= missao.fps,
      texto: diz`${Math.round(q.fps)} quadros por segundo em ${missao.tela}, o objetivo pede ${missao.fps}. Quem segura é ${q.limite === 'processador' ? diz('o processador') : diz('a ') + q.limite}`,
    });
  }
  if (missao.modelo) itens.push(itemModelo(m, missao));
  return itens;
}
