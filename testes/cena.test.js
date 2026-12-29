// O que dá para conferir do 3D sem navegador: quem depende dele e quando a qualidade baixa.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarQualidade } from '../src/cena/qualidade.js';

test('página: abre mesmo sem o three.js, que só entra por import()', () => {
  const vistos = new Set();
  const seguir = url => {
    if (vistos.has(url.href)) return;
    vistos.add(url.href);
    const s = readFileSync(url, 'utf8');
    for (const [, de] of s.matchAll(/^(?:import|export)\b[^;]*?from '([^']+)'/gm)) {
      assert.ok(de.startsWith('.'), `${url.pathname} depende de ${de}`);
      seguir(new URL(de, url));
    }
  };
  seguir(new URL('../src/app.js', import.meta.url));
  assert.ok(vistos.size > 50);
});

/** Roda por alguns segundos em uma máquina que leva tempo(nivel) por quadro e devolve os níveis. */
function rodar(tempo, segundos = 20, ultimo = 5) {
  const qualidade = criarQualidade(ultimo);
  const niveis = [0];
  for (let t = 0; t < segundos; t += tempo(niveis.at(-1), t)) {
    niveis.push(qualidade(tempo(niveis.at(-1), t)));
  }
  return niveis;
}

test('qualidade: máquina rápida fica no melhor nível, mesmo com abertura lenta ou engasgo', () => {
  assert.equal(Math.max(...rodar((n, t) => (t < 1.5 ? 0.1 : 0.0167))), 0);
  assert.equal(Math.max(...rodar((n, t) => (t > 3 && t < 3.5 ? 0.6 : 0.0167))), 0);
});

test('qualidade: tela presa em 30 quadros por segundo volta ao melhor nível', () => {
  for (const ultimo of [1, 2, 5]) {
    const niveis = rodar(() => 0.0334, 20, ultimo);
    assert.ok(Math.max(...niveis) <= 2);
    assert.ok(niveis.slice(200).every(n => n === 0)); // decide em uns 6 segundos
  }
});

test('qualidade: placa fraca baixa até melhorar e não volta atrás', () => {
  assert.deepEqual([...new Set(rodar(n => 0.25 * 0.5 ** n))], [0, 1, 2, 3, 4]);
  assert.equal(rodar(n => 0.6 * 0.8 ** n, 40).at(-1), 5); // menos de 2 quadros por segundo
  assert.deepEqual([...new Set(rodar(n => (n ? 0.02 : 0.05)))], [0, 1]);
});

test('qualidade: quem já melhorou não volta ao pesado quando a cena pesa de novo', () => {
  const niveis = rodar((n, t) => (t < 8 ? [0.05, 0.02][n] : 0.05), 20);
  assert.equal(niveis.at(-1), 5);
});
