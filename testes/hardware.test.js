import test from 'node:test';
import assert from 'node:assert/strict';
import { avaliar } from '../src/regras/avaliar.js';
import { MISSOES } from '../src/regras/missoes.js';
import {
  autonomia,
  cabosDe,
  defeito,
  encaixe,
  instalar,
  slotPara,
} from '../src/regras/montagem.js';
import { PECAS, peca } from '../src/regras/pecas.js';
import { CASOS, PERGUNTAS, alvos, mexer, montar, sortear } from '../src/trilhas/hardware.js';
import { noIdioma } from './no-idioma.js';

test('hardware: cada pergunta mostra algo que existe, e a certa está entre as opções', () => {
  for (const [tipo, l] of Object.entries(PERGUNTAS)) {
    for (const q of l) {
      const m = montar(q.em);
      const id = q.pega ?? q.com;
      if (q.cabo) {
        assert.ok(
          cabosDe(m).some(c => c.id === q.cabo),
          q.cabo,
        );
      } else {
        assert.equal(encaixe(m, peca(id)), null, id);
        assert.ok(!m[slotPara(m, peca(id))], `${id} já estava montada`);
      }
      assert.ok(!q.outras.includes(q.certa) && q.outras.length === 3 && q.porque && q.vista, tipo);
    }
  }
  const s = sortear('pecas');
  assert.equal(s.length, 8);
  assert.ok(s.every(q => q.opcoes.includes(q.certa) && q.opcoes.length === 4));
  assert.equal(new Set(s.map(q => q.pega)).size, 8);
});

test('hardware: cada caso tem um culpado só, e a máquina boa ligaria', () => {
  for (const c of CASOS) {
    const l = alvos(c);
    assert.equal(defeito(montar(c.em)), null, c.id);
    assert.ok(
      l.some(a => a.id === c.culpa),
      c.id,
    );
    assert.equal(new Set(l.map(a => a.id)).size, l.length);
    for (const s of c.soltos ?? []) assert.equal(l.find(a => a.cabo === s)?.id, c.culpa);
    assert.deepEqual(
      l.filter(a => mexer(c, a.id, 'trocar').resolveu).map(a => a.id),
      [c.culpa],
    );
    assert.equal(mexer(c, c.culpa, 'reencaixar').resolveu, !!c.solto);
    assert.ok(mexer(c, l.find(a => a.id !== c.culpa).id, 'trocar').atoa > 0);
  }
});

test('peças novas: Intel, water cooler, rede, nobreak e Raspberry Pi', () => {
  const m = ids => montar(ids);
  const intel = m('gtorre z790 i714700k aio d5-32 nvme5 g3060 f850');
  assert.equal(defeito(intel), null);
  assert.match(
    defeito(m('gtorre z790 i714700k torre d5-32 nvme g3060 f850')).texto,
    noIdioma(/temperatura/, /shut down from heat/),
  );
  assert.match(encaixe(m('gtorre b650'), peca('i514400')), /LGA1700/);
  assert.match(
    encaixe(m('gcompacta h610m i312100'), peca('aio')),
    noIdioma(/radiador/, /radiator/),
  );
  assert.match(
    encaixe(m('gtorre h610m i312100 aio'), peca('gcompacta')),
    noIdioma(/radiador/, /radiator/),
  );
  assert.match(encaixe(m('gtorre'), peca('r10g')), noIdioma(/placa-mãe/, /motherboard/));
  assert.match(
    encaixe(m('gtorre x670e r7950x torre d5-64 nvme g5090 f1600'), peca('nb600')),
    /300 W/,
  );
  assert.ok(
    autonomia(instalar(m('mn100 so4-16 nvme'), peca('nb600'))) >
      autonomia(instalar(m('gtorre b550m r5600g box d4-16 sata f450'), peca('nb600'))),
  );
  const pi = m('pi5 nvme1');
  assert.equal(defeito(pi), null);
  assert.equal(pi.ram.gb, 16);
  for (const id of ['so4-16', 'sata', 'r10g', 'g3060', 'hdd']) assert.ok(encaixe(pi, peca(id)), id);
  assert.equal(instalar(instalar(pi, peca('nb600')), peca('mn100')).nobreak.id, 'nb600');
  assert.equal(new Set(PECAS.map(p => p.id)).size, PECAS.length);
  assert.ok(
    avaliar(
      pi,
      MISSOES.find(x => x.id === 'lab'),
    ).length,
  );
});

test('rack e nobreak: ficam na bancada quando a máquina é trocada', () => {
  let m = montar('gtorre b650 r7600 rk6s nb600');
  for (const id of ['mn100', 'pi5', 'gtorre']) {
    assert.equal(encaixe(m, peca(id)), null);
    m = instalar(m, peca(id));
    assert.equal(m.rack?.id, 'rk6s', id);
    assert.equal(m.nobreak?.id, 'nb600', id);
  }
  assert.equal(instalar(m, peca('rk6')).rack.id, 'rk6');
  assert.equal(encaixe({}, peca('rk6')), null);
});
