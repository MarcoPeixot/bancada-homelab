// O inglês está completo: nada falta, nada sobra e cada tradução guarda os valores do original.
import './ingles.js';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { LOCAL, diz } from '../src/idioma.js';
import EN from '../src/idiomas/en.js';

const raiz = new URL('../', import.meta.url);
const ler = nome => readFileSync(new URL(nome, raiz), 'utf8');
const fontes = readdirSync(new URL('src', raiz), { recursive: true })
  .filter(f => f.endsWith('.js') && !f.startsWith('idioma'))
  .map(f => [f, ler(`src/${f}`)]);

/** Lê o texto que começa em i e devolve [chave, fim]. Cada ${...} vira {0}, {1}... */
function lerTexto(s, i) {
  const aspas = s[i++];
  let cru = '';
  let n = 0;
  while (s[i] !== aspas) {
    if (s[i] === '\\') {
      cru += s[i] + s[i + 1];
      i += 2;
    } else if (aspas === '`' && s.startsWith('${', i)) {
      cru += `{${n++}}`;
      i = pularValor(s, i + 2);
    } else {
      cru += s[i++];
    }
  }
  return [Function(`return ${aspas}${cru}${aspas}`)(), i + 1];
}

/** Anda até a chave que fecha o ${, passando por cima de textos e de outras chaves. */
function pularValor(s, i) {
  for (let abertas = 1; ;) {
    if (/['"`]/.test(s[i])) {
      i = lerTexto(s, i)[1];
      continue;
    }
    if (s[i] === '{') abertas++;
    if (s[i] === '}' && !--abertas) return i + 1;
    i++;
  }
}

const usados = new Map();
for (const [arquivo, s] of fontes)
  for (const m of s.matchAll(/\bdiz(?:\(\s*(?=['"`])|(?=`))/g))
    usados.set(lerTexto(s, m.index + m[0].length)[0], arquivo);

const pagina = ler('index.html')
  .replace(/[\s\S]*?<body[^>]*>/, '')
  .replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, '')
  .replaceAll('&gt;', '>');
const daPagina = new Set(
  [
    ...pagina.split(/<[^>]*>/),
    ...[...pagina.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]+)"/g)].map(m => m[1]),
  ].map(t => t.trim().replace(/\s+/g, ' ')),
);

test('todo texto do código tem inglês', () => {
  assert.ok(usados.size > 1000);
  const faltam = [...usados].filter(([t]) => !EN.has(t)).map(([t, f]) => `${f}: ${t}`);
  assert.deepEqual(faltam, []);
});

test('todo texto do index.html tem inglês, ou é igual nos dois idiomas', () => {
  const iguais = ['Terminal', 'BIOS', 'Tab', 'Esc'];
  const faltam = [...daPagina].filter(t => /[a-zà-ú]{2}/i.test(t) && !EN.has(t));
  assert.deepEqual(faltam.sort(), iguais.sort());
});

test('não sobrou inglês sem uso', () => {
  const titulo = 'Bancada de homelab';
  const sobra = [...EN.keys()].filter(t => !usados.has(t) && !daPagina.has(t) && t !== titulo);
  assert.deepEqual(sobra, []);
});

// nestes três, < e > são texto de ajuda, e não marcas
const AJUDA = /^(aws <serviço>|# <dispositivo>|<matriz )/;

test('a tradução guarda os valores e as marcas do original', () => {
  const contar = (t, re) => (t.match(re) ?? []).sort();
  const semTexto = t => t.replace(/ (aria-label|title|alt|placeholder|lang)="[^"]*"/g, '');
  for (const [pt, en] of EN) {
    assert.deepEqual(contar(en, /\{\d+\}/g), contar(pt, /\{\d+\}/g), pt);
    if (AJUDA.test(pt)) continue;
    const marcas = /<\/?[^\s<>]+[^<>]*>/g;
    assert.deepEqual(contar(semTexto(en), marcas), contar(semTexto(pt), marcas), pt);
  }
});

test('diz troca o idioma e encaixa os valores', () => {
  assert.equal(diz('Ligar'), 'Turn on');
  assert.equal(diz`${3} de ${8}`, '3 of 8');
  assert.equal(diz('texto sem tradução'), 'texto sem tradução');
  assert.equal((1234.5).toLocaleString(LOCAL), '1,234.5');
});

test('o endereço com ?lang escolhe o idioma uma vez e fica limpo', () => {
  const codigo = ler('index.html').match(/<script>([^]*?bancada-idioma[^]*?)<\/script>/)[1];
  const abrir = (busca, antes) => {
    const guardado = { 'bancada-idioma': antes };
    const classes = [];
    let endereco = `https://exemplo.test/${busca}`;
    runInNewContext(codigo, {
      URL,
      location: { href: endereco },
      history: { replaceState: (_, __, url) => (endereco = String(url)) },
      localStorage: { getItem: c => guardado[c] ?? null, setItem: (c, v) => (guardado[c] = v) },
      sessionStorage: { getItem: () => null },
      document: { documentElement: { classList: { add: c => classes.push(c) } } },
    });
    return [guardado['bancada-idioma'], endereco, classes.length];
  };
  assert.deepEqual(abrir('?lang=en&utm_source=x#a'), [
    'en',
    'https://exemplo.test/?utm_source=x#a',
    1,
  ]);
  assert.deepEqual(abrir('?lang=pt', 'en'), ['pt', 'https://exemplo.test/', 0]);
  assert.deepEqual(abrir('?lang=fr', 'en'), ['en', 'https://exemplo.test/?lang=fr', 1]);
  assert.deepEqual(abrir(''), [undefined, 'https://exemplo.test/', 0]);
});
