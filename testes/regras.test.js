import test from 'node:test';
import assert from 'node:assert/strict';
import { NO_CADERNO } from '../src/telas/textos.js';
import { avaliar } from '../src/regras/avaliar.js';
import { JOGOS, MODELOS, TELAS, quadros, rodar } from '../src/regras/desempenho.js';
import { MAC_CHIPS, acertarMac, maquinaMac, precoMac } from '../src/regras/mac.js';
import { MISSOES } from '../src/regras/missoes.js';
import {
  cabosDe,
  cabosQueFicam,
  defeito,
  encaixe,
  instalar,
  remover,
} from '../src/regras/montagem.js';
import { DOLAR, REGIOES, TAMANHOS, avaliarNuvem, custoMes } from '../src/regras/nuvem.js';
import { PECAS, peca } from '../src/regras/pecas.js';
import { PRECOS } from '../src/regras/precos.js';
import { noIdioma } from './no-idioma.js';

const montar = ids =>
  ids
    .split(' ')
    .map(peca)
    .reduce(
      (m, p) => {
        assert.equal(encaixe(m, p), null, p.id);
        return instalar(m, p);
      },
      ids.startsWith('m') ? {} : { gabinete: peca('gtorre') },
    );

const passa = (m, id) =>
  !defeito(m) &&
  avaliar(
    m,
    MISSOES.find(x => x.id === id),
  ).every(i => i.ok);

const SOLUCOES = Object.fromEntries(MISSOES.map(x => [x.id, x.pronta]));

test('todo objetivo tem solução dentro do orçamento', () => {
  for (const { id, mes, mac } of MISSOES) {
    if (!mes && !mac) assert.ok(passa(montar(SOLUCOES[id]), id), id);
  }
});

test('toda peça à venda diz de onde veio o preço', () => {
  assert.deepEqual(Object.keys(PRECOS).sort(), PECAS.map(p => p.id).sort());
  for (const p of PECAS) {
    const { url, loja, nota } = PRECOS[p.id];
    assert.ok(url ? /^https:\/\//.test(url) && loja : nota, p.id);
    assert.ok(p.preco > 0, p.id);
  }
});

test('nuvem: o disco e a hora seguem o preço da região', () => {
  const v = { tamanho: 'p', horas: 24, disco: 20 };
  const [sp, us] = ['sp', 'us'].map(regiao => custoMes({ ...v, regiao }));
  assert.ok(sp > us);
  // 0,0376 dólar por hora, 720 horas, mais 20 GB a 0,08
  assert.equal(us.toFixed(2), ((0.0376 * 720 + 20 * 0.08) * DOLAR).toFixed(2));
});

test('a solução de um objetivo não resolve o seguinte', () => {
  assert.ok(!passa(montar(SOLUCOES.site), 'ia8'));
  assert.ok(!passa(montar(SOLUCOES.ia8), 'ia32'));
  assert.ok(!passa(montar(SOLUCOES.ia32), 'ia70'));
});

test('peças incompatíveis são recusadas com motivo', () => {
  const m = montar('b550m');
  assert.match(encaixe({}, peca('r7600')), noIdioma(/placa-mãe/, /motherboard/));
  assert.match(encaixe({}, peca('nvme')), noIdioma(/placa-mãe/, /motherboard/));
  assert.equal(encaixe({}, peca('sata')), null);
  assert.match(encaixe(m, peca('r7600')), /AM5.*AM4/);
  assert.match(encaixe(m, peca('d5-32')), /DDR5.*DDR4/);
  assert.match(encaixe(m, peca('box')), noIdioma(/processador/, /processor/));
  assert.match(
    encaixe(montar('b550m g3060'), peca('g3060')),
    noIdioma(/só tem um slot/, /only one graphics card slot/),
  );
  assert.match(
    encaixe(montar('x670e g3090 g3090'), peca('g3090')),
    noIdioma(/ocupados/, /are taken/),
  );
});

test('remover leva junto o que estava montado em cima', () => {
  const m = montar(SOLUCOES.ia70);
  assert.deepEqual(Object.keys(remover(m, 'placa')), ['gabinete', 'fonte']);
  assert.equal(remover(m, 'cpu').cooler, undefined);
  assert.deepEqual(Object.keys(instalar(m, peca('b550m'))).sort(), ['fonte', 'gabinete', 'placa']);
  assert.ok(remover(montar(SOLUCOES.site), 'placa').disco, 'SSD SATA fica no gabinete');
  assert.match(encaixe(montar('b650 nvme'), peca('nvme')), /M\.2/);
  assert.match(
    encaixe(montar('hdd hdd hdd'), peca('sata')),
    noIdioma(/três vagas/, /three drive spots/),
  );
});

test('defeitos ao ligar apontam a peça culpada', () => {
  assert.equal(defeito({}).slot, 'fonte');
  assert.equal(defeito(montar('b550m r5700x box d4-16 sata f450')).slot, 'gpu1');
  assert.equal(defeito(montar('b650 r7950x box d5-32 nvme f850')).slot, 'cooler');
  assert.equal(defeito(montar('b650 r7600 box d5-32 nvme g3090 f650')).slot, 'fonte');
});

test('cabos: cada um que falta impede de ligar, e sair uma peça solta só os dela', () => {
  const m = montar(SOLUCOES.nas);
  const ids = cabosDe(m).map(c => c.id);
  assert.deepEqual(ids, [
    '24p',
    'botao',
    'eps',
    'ventoinha',
    ...['disco', 'disco2', 'disco3'].flatMap(d => ['dados-' + d, 'energia-' + d]),
  ]);
  assert.equal(defeito(m), null);
  assert.equal(defeito(m, ids), null);
  for (const id of ids) {
    assert.equal(
      defeito(
        m,
        ids.filter(x => x !== id),
      ).slot,
      'cabos',
      id,
    );
  }
  assert.ok(defeito(m, []).morta && !defeito(m, ['24p', 'botao']).morta);
  assert.deepEqual(
    ids.filter(x => !cabosQueFicam(ids, m, remover(m, 'disco2')).includes(x)),
    ['dados-disco2', 'energia-disco2'],
  );
  assert.deepEqual(
    cabosDe(montar('b650 r7600 box nvme g1650 f450')).map(c => c.id),
    ['24p', 'botao', 'eps', 'ventoinha'],
    'NVMe e placa de 75 W não usam cabo',
  );
  assert.ok(cabosDe(montar(SOLUCOES.ia70)).some(c => c.id === 'gpu2'));
});

test('modelo: na GPU, dividido, só na RAM e sem caber', () => {
  const r = (ids, k) => rodar(montar(ids), MODELOS[k]);
  const gpu = r(SOLUCOES.ia8, 'm8');
  const ram = r(SOLUCOES.site, 'm8');
  const meio = r('b550m r5600g box d4-16 sata g1650 f450', 'm8');
  assert.equal(gpu.onde, noIdioma('inteiro na GPU', 'fully on the GPU'));
  assert.equal(ram.onde, noIdioma('só na RAM', 'in RAM only'));
  assert.ok(ram.tps < meio.tps && meio.tps < gpu.tps);
  assert.equal(r(SOLUCOES.site, 'm70').tps, 0);
});

test('jogos: placa melhor rende mais, processador fraco segura', () => {
  const f = (ids, t = '1080p') => quadros(montar(ids), JOGOS.mundo, TELAS[t]);
  assert.ok(f(SOLUCOES.j1080).fps > f(SOLUCOES.site).fps * 4);
  assert.ok(f(SOLUCOES.j4k, '4K').fps < f(SOLUCOES.j4k, '1440p').fps);
  assert.equal(f('b550m r5600g box d4-16 sata g5090 f1200').limite, 'processador');
  assert.equal(f('b550m r5600g box d4-16 sata g1650 f450').limite, 'VRAM');
});

test('nuvem: cada objetivo tem solução, e o tamanho errado não passa', () => {
  for (const x of MISSOES.filter(x => x.mes)) {
    const passam = TAMANHOS.flatMap(t =>
      REGIOES.flatMap(r =>
        [8, 24].map(horas => ({ tamanho: t.id, regiao: r.id, horas, disco: 60, portas: [22, 80] })),
      ),
    ).filter(v => avaliarNuvem(v, x).every(i => i.ok));
    assert.ok(passam.length > 0 && passam.length < 8, `${x.id}: ${JSON.stringify(passam)}`);
  }
});

test('gabinetes: o que não cabe é recusado, e o mini PC já vem com a base', () => {
  const m = montar('m3080 so4-16 nvme sata');
  assert.equal(defeito(m), null);
  assert.deepEqual(cabosDe(m), []);
  for (const [id, re] of [
    ['g3060', /PCIe/],
    ['hdd', noIdioma(/2,5/, /2\.5-inch/)],
    ['d4-16', noIdioma(/notebook/, /laptop/)],
    ['r7600', noIdioma(/já vem/, /already comes/)],
    ['nvme', /M\.2/],
    ['sata', noIdioma(/berço/, /bay/)],
  ]) {
    assert.match(encaixe(m, peca(id)), re, id);
  }
  assert.deepEqual(Object.keys(instalar(m, peca('gtorre'))), ['gabinete']);
  const t = montar('b650 r7600 box d5-32 nvme g3090 f850');
  assert.match(encaixe(t, peca('gcompacta')), /ATX/);
  assert.match(encaixe(t, peca('so4-16')), /SODIMM/);
  assert.equal(encaixe(t, peca('gmadeira')), null);
  const c = instalar(montar('b550m r5600g box d4-16 sata f450'), peca('gcompacta'));
  assert.match(encaixe(c, peca('g3090')), noIdioma(/Não cabe/, /doesn't fit/));
  assert.equal(encaixe(c, peca('g3060')), null);
  assert.match(encaixe(c, peca('sata')), noIdioma(/um disco/, /one drive/));
  const n = r => rodar(montar(r), MODELOS.m8).tps;
  assert.ok(n('mn100 so4-16 nvme') < n('m3080 so4-16 nvme'));
});

test('Mac mini: cada objetivo tem configuração que passa e outra que não', () => {
  for (const x of MISSOES.filter(x => x.mac)) {
    const todas = MAC_CHIPS.flatMap(k =>
      k.mems.flatMap(gb => k.ssds.map(ssd => ({ chip: k.id, gb, ssd, rede: 2.5 }))),
    );
    const boas = todas.filter(c => avaliar(maquinaMac(c), x).every(i => i.ok));
    assert.ok(boas.length && boas.length < todas.length, x.id);
  }
  assert.deepEqual(acertarMac({ chip: 'm6', gb: 64, ssd: 4000 }), {
    chip: 'm6',
    gb: 16,
    ssd: 256,
    rede: 2.5,
  });
  assert.equal(precoMac(acertarMac({})), 10799);
  assert.equal(defeito(maquinaMac(acertarMac({}))), null);
  assert.equal(rodar(maquinaMac({ chip: 'm6', gb: 32, ssd: 512, rede: 2.5 }), MODELOS.m32).tps, 0);
});

test('caderno: toda página desenha sem texto quebrado, e os atalhos das abas existem', async () => {
  globalThis.matchMedia ??= () => ({ matches: false });
  globalThis.addEventListener ??= () => {};
  globalThis.document ??= { addEventListener() {} };
  const { PAGINAS, SECOES } = await import('../src/telas/caderno/paginas.js');
  assert.equal(new Set(PAGINAS.map(p => p.id)).size, PAGINAS.length);
  for (const p of PAGINAS) {
    assert.ok(SECOES[p.s]);
    assert.doesNotMatch(p.d() + p.x + p.n, /undefined|NaN|Infinity|\[object/, p.id);
  }
  const atalhos = Object.values(NO_CADERNO);
  assert.ok(atalhos.length >= 7 && atalhos.every(id => PAGINAS.some(p => p.id === id)));
});
