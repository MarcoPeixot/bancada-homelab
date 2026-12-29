// Módulos que conversam com o terminal: subprocess e urllib.
import { escrever, falhaDisco } from '../arquivos.js';
import { lista, verdade } from '../execucao.js';
import { repr, str } from '../texto.js';
import { Arquivo, Bytes, I, Obj, execucao, lancar } from '../valores.js';
import { anotado, objeto } from './apoio.js';
import { texto } from './json.js';

/** Roda um comando no shell simulado: { cod, out, err }. */
export const comando = (a, kw = {}) => anotado(() => noShell(a, kw));

function noShell(a, kw) {
  const { c } = execucao;
  const out = [];
  const err = [];
  const junta = l =>
    l
      .map(x => (x.t ?? '') + (x.nl === false ? '' : '\n'))
      .join('')
      .replace(/\x1b\[[\d;]*m/g, '');
  const sub = {
    ...c,
    tty: false,
    stdin: kw.input ? texto(kw.input) : '',
    saida: x => out.push(x),
    erros: x => err.push(x),
    dica: () => {},
  };
  const cod =
    typeof a === 'string' ? c.sh.script(a, ['sh'], sub) : c.sh.invocar(lista(a).map(str), sub);
  return { cod, out: junta(out), err: junta(err) };
}

export const executarSub = ([a], kw) => {
  if (typeof a === 'string' && !verdade(kw.shell ?? false)) {
    if (/\s/.test(a)) falhaDisco('No such file or directory', a);
    a = [a];
  }
  const r = comando(a, kw);
  const pega = verdade(kw.capture_output ?? false) || kw.stdout === -1n;
  const vira = t => (verdade(kw.text ?? kw.universal_newlines ?? false) ? t : new Bytes(t));
  if (r.cod === 127 && typeof a !== 'string') {
    falhaDisco('No such file or directory', str(lista(a)[0]));
  }
  if (!pega) {
    escrever(r.out);
    if (r.err) escrever(r.err, 'erros');
  }
  if (verdade(kw.check ?? false) && r.cod) {
    lancar('CalledProcessError', `Command ${repr(a)} returned non-zero exit status ${r.cod}.`);
  }
  return objeto('CompletedProcess', {
    returncode: I(r.cod),
    stdout: pega ? vira(r.out) : null,
    stderr: pega ? vira(r.err) : null,
    args: a,
  });
};

export const abrirUrl = ([u, dados]) => {
  let corpo = dados;
  if (u instanceof Obj) {
    corpo = u.attrs.get('data');
    u = u.attrs.get('full_url');
  }
  const r = comando(['curl', '-s', '-S', u, ...(corpo ? ['-d', texto(corpo)] : [])]);
  if (r.cod) {
    lancar(
      'URLError',
      `<urlopen error ${/7\)/.test(r.err) ? '[Errno 111] Connection refused' : '[Errno -2] Name or service not known'}>`,
    );
  }
  const f = new Arquivo(u, 'rb', r.out.replace(/\n$/, ''));
  return f;
};
