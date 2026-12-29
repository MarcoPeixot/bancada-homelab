import assert from 'node:assert/strict';
import test from 'node:test';
import { DETALHES } from '../src/telas/caderno/detalhes.js';
import { PAGINAS } from '../src/telas/caderno/paginas.js';

test('caderno: toda página tem detalhes e o link de pelo menos uma fonte', () => {
  assert.deepEqual(Object.keys(DETALHES).sort(), PAGINAS.map(p => p.id).sort());
  for (const [id, { partes, fontes }] of Object.entries(DETALHES)) {
    assert.ok(partes.length && fontes.length, id);
    for (const [nome, url] of fontes) assert.ok(nome && new URL(url).protocol === 'https:', id);
  }
});
