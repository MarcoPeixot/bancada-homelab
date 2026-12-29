// Os programas zip e unzip.
import { diz } from '../../idioma.js';
import { erro, opcoes } from '../../linux/comandos/apoio.js';
import * as S from '../../linux/sistema.js';
import { ZIP, abrirZip } from '../zip.js';

export function zip(a, c) {
  const o = opcoes(a);
  const [alvo, ...nomes] = o.r;
  if (!alvo || !nomes.length) {
    return erro(
      'zip error: Nothing to do!',
      diz('Primeiro o nome do pacote, depois o que vai dentro: zip funcao.zip funcao.py'),
      12,
    );
  }
  const p = S.caminho(c.s, /\.\w+$/.test(alvo) ? alvo : alvo + '.zip');
  const velho = c.ler(p);
  const d = velho != null ? abrirZip(velho) : {};
  const saida = [];
  if (!d) return erro(`zip error: Zip file structure invalid (${alvo})`, undefined, 3);
  for (const n of nomes) {
    const q = S.caminho(c.s, n);
    if (!S.existe(c.s, q)) {
      saida.push({ t: `\tzip warning: name not matched: ${n}`, c: 'erro' });
      continue;
    }
    const l = S.pasta(c.s, q)
      ? o.f.includes('r')
        ? S.dentro(c.s, q).filter(y => !S.pasta(c.s, y) && y !== p)
        : []
      : [q];
    for (const y of l) {
      const nome = o.f.includes('j')
        ? y.split('/').at(-1)
        : S.caminho(c.s, n) === c.s.cwd
          ? y.slice(c.s.cwd.length + 1)
          : n.replace(/^(\.\/)+|^\/+|\/$/g, '') + y.slice(q.length);
      const t = c.ler(y) ?? '';
      saida.push({
        t: `${Object.hasOwn(d, nome) ? 'updating' : '  adding'}: ${nome} (${t.length > 60 ? `deflated ${35 + (t.length % 25)}%` : 'stored 0%'})`,
      });
      d[nome] = t;
    }
  }
  if (!Object.keys(d).length) {
    return {
      saida: [...saida, { t: `\nzip error: Nothing to do! (${alvo})`, c: 'erro' }],
      cod: 12,
      dica: diz('Confira o nome do arquivo com ls. Para uma pasta inteira, use zip -r.'),
    };
  }
  const e = S.gravar(c.s, p, ZIP + JSON.stringify(d), c.root);
  return e ? erro(`zip I/O error: ${e}`, undefined, 15) : { saida: o.f.includes('q') ? [] : saida };
}

export function unzip(a, c) {
  const o = opcoes(a, 'd');
  const p = S.caminho(c.s, o.r[0] ?? '');
  const t = c.ler(p);
  if (!o.r[0] || t == null) {
    return erro(
      `unzip:  cannot find or open ${o.r[0] ?? ''}`,
      diz('Exemplo: unzip -l funcao.zip mostra o que tem dentro.'),
      9,
    );
  }
  const d = abrirZip(t);
  if (!d) {
    return erro(
      'End-of-central-directory signature not found. Either this file is not a zipfile, or it constitutes one disk of a multi-part archive.',
      undefined,
      9,
    );
  }
  const l = Object.entries(d);
  if (o.f.includes('l')) {
    return `Archive:  ${o.r[0]}\n  Length      Name\n---------  ----\n${l.map(([n, x]) => `${String(x.length).padStart(9)}  ${n}`).join('\n')}\n---------  -------\n${String(l.reduce((n, [, x]) => n + x.length, 0)).padStart(9)}  ${l.length} file${l.length > 1 ? 's' : ''}`;
  }
  const raiz = S.caminho(c.s, o.v.d ?? '.');
  for (const [n, x] of l) {
    const q = `${raiz}/${n}`;
    S.criarPasta(c.s, S.pai(q));
    const e = S.gravar(c.s, q, x, c.root);
    if (e) return erro(`error:  cannot create ${n}: ${e}`, undefined, 50);
  }
  return `Archive:  ${o.r[0]}\n${l.map(([n]) => `  inflating: ${n}`).join('\n')}`;
}
