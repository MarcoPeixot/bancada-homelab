// aws s3: os comandos de arquivo.
import { diz } from '../../idioma.js';
import { humano, opcoes, semFim } from '../../linux/comandos/apoio.js';
import * as S from '../../linux/sistema.js';
import { ErroAws } from '../base.js';
import { operar } from '../operacoes.js';
import { conectar, depois } from './conexao.js';
import { falha, til } from './emulador.js';
import { uso } from './opcoes.js';

// ---- aws s3: os comandos de arquivo
const uri = t => {
  const [, b, k = ''] = t.match(/^s3:\/\/([^/]*)\/?(.*)$/s) ?? [];
  return b === undefined ? null : { b, k };
};

const TIPOS = {
  csv: 'text/csv',
  txt: 'text/plain',
  json: 'application/json',
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  py: 'text/x-python',
  zip: 'application/zip',
  md: 'text/markdown',
};

const tipoDe = p => TIPOS[p.split('.').at(-1)];

const quando = ms => {
  const d = new Date(ms);
  const n = v => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())} ${n(d.getHours())}:${n(d.getMinutes())}:${n(d.getSeconds())}`;
};

const relativo = (c, p) => (p.startsWith(c.s.cwd + '/') ? p.slice(c.s.cwd.length + 1) : p);

export function s3(c, [sub, ...a], o) {
  const f = opcoes(a).l;
  const r = a.filter(y => !/^--/.test(y));
  const usa = t => uso(`usage: aws s3 ${sub} ${t}\nError: Invalid argument type`);
  const x = conectar(c, 's3', '', o);
  const api = (op, p) => operar(x, 's3', op, p);
  const saida = [];
  const tentar = (op, texto, fn) => {
    try {
      fn();
      saida.push({ t: texto, ms: 120 });
      return true;
    } catch (e) {
      if (!(e instanceof ErroAws)) throw e;
      throw falha(
        e.codigo,
        `${op} failed: ${texto.replace(/^\w+: /, '')} An error occurred (${e.codigo}) when calling the ${op === 'upload' ? 'PutObject' : op === 'copy' ? 'CopyObject' : op === 'delete' ? 'DeleteObject' : 'GetObject'} operation: ${e.message}`,
        e.dica,
        1,
      );
    }
  };
  const objetos = (b, pre) => {
    try {
      return api('ListObjectsV2', { Bucket: b, Prefix: pre }).Contents ?? [];
    } catch (e) {
      throw falha(
        e.codigo,
        `${sub === 'ls' ? '' : 'fatal error: '}An error occurred (${e.codigo}) when calling the ListObjectsV2 operation: ${e.message}`,
        e.dica,
        254,
      );
    }
  };
  const enviar = (p, b, k) => {
    const t = c.ler(p);
    tentar('upload', `upload: ./${relativo(c, p)} to s3://${b}/${k}`, () =>
      api('PutObject', {
        Bucket: b,
        Key: k,
        Body: t,
        ...(tipoDe(k) ? { ContentType: tipoDe(k) } : {}),
      }),
    );
  };
  const baixar = (b, k, p) => {
    const t = api('GetObject', { Bucket: b, Key: k }).Body;
    S.criarPasta(c.s, S.pai(p));
    const e = S.gravar(c.s, p, t, c.root);
    if (e) throw falha(diz('Disco'), `download failed: s3://${b}/${k} to ${p} ${e}`, undefined, 1);
    saida.push({ t: `download: s3://${b}/${k} to ./${relativo(c, p)}`, ms: 120 });
  };
  const COMANDOS = {
    mb() {
      const u = uri(r[0] ?? '');
      if (!u) throw usa('<S3Uri>');
      try {
        api('CreateBucket', { Bucket: u.b });
      } catch (e) {
        throw falha(
          e.codigo,
          `make_bucket failed: s3://${u.b} An error occurred (${e.codigo}) when calling the CreateBucket operation: ${e.message}`,
          e.dica,
          1,
        );
      }
      return `make_bucket: ${u.b}`;
    },
    rb() {
      const u = uri(r[0] ?? '');
      if (!u) throw usa('<S3Uri>');
      if (f.force) {
        for (const y of objetos(u.b, '')) {
          tentar('delete', `delete: s3://${u.b}/${y.Key}`, () =>
            api('DeleteObject', { Bucket: u.b, Key: y.Key }),
          );
        }
      }
      try {
        api('DeleteBucket', { Bucket: u.b });
      } catch (e) {
        throw falha(
          e.codigo,
          `remove_bucket failed: s3://${u.b} An error occurred (${e.codigo}) when calling the DeleteBucket operation: ${e.message}`,
          e.dica,
          1,
        );
      }
      saida.push({ t: `remove_bucket: ${u.b}` });
    },
    ls() {
      if (!r[0]) {
        return api('ListBuckets', {})
          .Buckets.map(b => `${quando(Date.parse(b.CreationDate))} ${b.Name}`)
          .join('\n');
      }
      const u = uri(r[0].startsWith('s3://') ? r[0] : 's3://' + r[0]);
      const l = objetos(u.b, u.k);
      const vistos = new Set();
      const base = u.k.slice(0, u.k.lastIndexOf('/') + 1);
      const peso = n =>
        f['human-readable']
          ? n < 1024
            ? `${n} Bytes`
            : `${humano(n).replace(/[KMG]$/, ' $&iB')}`
          : String(n);
      const linha = y => `${quando(Date.parse(y.LastModified))} ${peso(y.Size).padStart(10)} `;
      // pastas antes, como a AWS
      const t = f.recursive
        ? l.map(y => linha(y) + y.Key)
        : l
            .flatMap(y => {
              const n = y.Key.slice(base.length);
              const k = n.indexOf('/');
              if (k < 0) return [linha(y) + n];
              const d = n.slice(0, k + 1);
              if (vistos.has(d)) return [];
              vistos.add(d);
              return [`${' '.repeat(27)}PRE ${d}`];
            })
            .sort((p, q) => / PRE /.test(q) - / PRE /.test(p));
      if (f.summarize) {
        t.push(
          '',
          `Total Objects: ${l.length}`,
          `   Total Size: ${peso(l.reduce((n, y) => n + y.Size, 0))}`,
        );
      }
      if (!l.length && !f.summarize) return { saida: '', cod: u.k ? 1 : 0 };
      return t.join('\n');
    },
    cp(mover) {
      const [de, para] = r;
      const A = uri(de ?? '');
      const B = uri(para ?? '');
      if (!de || !para || (!A && !B && de !== '-')) {
        throw usa('<LocalPath> <S3Uri> or <S3Uri> <LocalPath> or <S3Uri> <S3Uri>');
      }
      const some = (b, k) => {
        if (mover) api('DeleteObject', { Bucket: b, Key: k });
      };
      const nomeFinal = (k, n) => (!k || k.endsWith('/') ? k + n : k);
      if (!A) {
        if (de === '-') {
          api('PutObject', { Bucket: B.b, Key: B.k, Body: c.stdin });
          return '';
        }
        const p = til(c, de);
        if (!S.existe(c.s, p)) {
          throw falha(
            'Arquivo',
            `The user-provided path ${de} does not exist.`,
            diz('Confira o nome com ls.'),
            255,
          );
        }
        if (S.pasta(c.s, p)) {
          if (!f.recursive) {
            throw falha(
              'Pasta',
              `upload failed: ./${relativo(c, p)}/ to s3://${B.b}/${B.k} Unable to upload directory without --recursive`,
              diz('Para enviar uma pasta inteira: aws s3 cp pasta s3://bucket --recursive'),
              1,
            );
          }
          const pre = B.k && !B.k.endsWith('/') ? B.k + '/' : B.k;
          for (const q of S.dentro(c.s, p)) {
            if (!S.pasta(c.s, q)) {
              enviar(q, B.b, pre + q.slice(p.length + 1));
              if (mover) S.apagar(c.s, q);
            }
          }
          return;
        }
        enviar(p, B.b, nomeFinal(B.k, p.split('/').at(-1)));
        if (mover) S.apagar(c.s, p);
        return;
      }
      const l = f.recursive ? objetos(A.b, A.k).map(y => y.Key) : [A.k];
      if (!f.recursive) {
        try {
          api('HeadObject', { Bucket: A.b, Key: A.k });
        } catch (e) {
          throw falha(
            '404',
            `fatal error: An error occurred (404) when calling the HeadObject operation: Key "${A.k}" does not exist`,
            diz`Veja o que tem lá: aws s3 ls s3://${A.b} --recursive`,
            1,
          );
        }
      }
      for (const k of l) {
        const n = f.recursive ? k.slice(A.k.length).replace(/^\//, '') : k.split('/').at(-1);
        if (B) {
          const alvo = f.recursive
            ? (B.k && !B.k.endsWith('/') ? B.k + '/' : B.k) + n
            : nomeFinal(B.k, n);
          tentar('copy', `copy: s3://${A.b}/${k} to s3://${B.b}/${alvo}`, () =>
            api('CopyObject', { Bucket: B.b, Key: alvo, CopySource: { Bucket: A.b, Key: k } }),
          );
        } else if (para === '-') {
          saida.push({ t: semFim(api('GetObject', { Bucket: A.b, Key: k }).Body) });
        } else {
          const p = til(c, para);
          baixar(A.b, k, f.recursive || S.pasta(c.s, p) || para.endsWith('/') ? `${p}/${n}` : p);
        }
        some(A.b, k);
      }
    },
    mv() {
      return COMANDOS.cp(true);
    },
    rm() {
      const u = uri(r[0] ?? '');
      if (!u) throw usa('<S3Uri>');
      for (const k of f.recursive ? objetos(u.b, u.k).map(y => y.Key) : [u.k]) {
        tentar('delete', `delete: s3://${u.b}/${k}`, () =>
          api('DeleteObject', { Bucket: u.b, Key: k }),
        );
      }
    },
    sync() {
      const [de, para] = r;
      const A = uri(de ?? '');
      const B = uri(para ?? '');
      if (!de || !para || !!A === !!B) throw usa('<LocalPath> <S3Uri> or <S3Uri> <LocalPath>');
      if (B) {
        const p = til(c, de);
        const pre = B.k && !B.k.endsWith('/') ? B.k + '/' : B.k;
        const la = objetos(B.b, pre);
        if (!S.pasta(c.s, p)) {
          throw falha('Arquivo', `The user-provided path ${de} does not exist.`, undefined, 255);
        }
        const daqui = S.dentro(c.s, p).filter(q => !S.pasta(c.s, q));
        for (const q of daqui) {
          const k = pre + q.slice(p.length + 1);
          const y = x.e.baldes[B.b].objetos[k];
          if (y?.t !== c.ler(q)) enviar(q, B.b, k);
        }
        if (f.delete) {
          for (const y of la) {
            if (!S.existe(c.s, `${p}/${y.Key.slice(pre.length)}`)) {
              tentar('delete', `delete: s3://${B.b}/${y.Key}`, () =>
                api('DeleteObject', { Bucket: B.b, Key: y.Key }),
              );
            }
          }
        }
      } else {
        const p = til(c, para);
        for (const y of objetos(A.b, A.k)) {
          const q = `${p}/${y.Key.slice(A.k.length).replace(/^\//, '')}`;
          if (c.ler(q) !== x.e.baldes[A.b].objetos[y.Key].t) baixar(A.b, y.Key, q);
        }
      }
    },
  };
  if (!Object.hasOwn(COMANDOS, sub ?? '')) {
    throw uso(
      sub
        ? `argument subcommand: Found invalid choice '${sub}'`
        : 'the following arguments are required: subcommand',
      diz('Aqui existem: aws s3 mb, ls, cp, mv, rm, sync e rb.'),
    );
  }
  let v;
  try {
    v = COMANDOS[sub]();
  } catch (e) {
    if (saida.length && e instanceof ErroAws) for (const l of saida) c.saida(l);
    throw e;
  }
  c.s.visto['s3-' + sub] = true;
  for (const l of saida) c.saida(l);
  if (typeof v === 'string' && v) {
    c.saida({ t: v });
    v = '';
  }
  depois(c, x);
  return v ?? '';
}
