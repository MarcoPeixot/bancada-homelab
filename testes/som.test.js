// Os sons: cada nome tocado existe, e nenhum pede ao navegador um valor que ele recusa.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {} };
globalThis.AudioBuffer = class {
  constructor({ length }) {
    this.getChannelData = () => new Float32Array(length);
  }
};
const { SONS } = await import('../src/som.js');

test('som: todo nome tocado no código existe', () => {
  const src = new URL('../src/', import.meta.url);
  const nomes = readdirSync(src, { recursive: true })
    .filter(f => f.endsWith('.js'))
    .flatMap(f => [...readFileSync(new URL(f, src), 'utf8').matchAll(/\btocar\('(\w+)'/g)])
    .map(m => m[1]);
  assert.ok(nomes.length > 20);
  assert.deepEqual(
    nomes.filter(n => !Object.hasOwn(SONS, n)),
    [],
  );
});

test('som: nenhum começa antes da hora nem usa volume ou frequência que o navegador recusa', () => {
  let fontes = 0;
  const param = () => ({
    setValueAtTime: v => assert.ok(Number.isFinite(v)),
    linearRampToValueAtTime: v => assert.ok(v >= 0 && v <= 1),
    exponentialRampToValueAtTime: v => assert.ok(v > 0), // zero ou negativo dá erro
  });
  const no = () => ({
    gain: param(),
    frequency: param(),
    Q: {},
    connect: x => x,
    start: t => fontes++ >= 0 && assert.ok(t >= 1),
    stop: t => assert.ok(t > 1 && t < 4),
  });
  const c = {
    createGain: no,
    createOscillator: no,
    createBufferSource: no,
    createBiquadFilter: no,
  };
  for (const [nome, som] of Object.entries(SONS)) {
    fontes = 0;
    som({ c, para: no() }, 1);
    assert.ok(fontes > 0, nome);
  }
});
