// Saída na tela e arquivos abertos pelo programa.
import * as S from '../linux/sistema.js';
import { repr, str } from './texto.js';
import {
  Arquivo,
  Bytes,
  ERROS,
  ErroPy,
  I,
  Obj,
  Tupla,
  execucao,
  lancar,
  tipoDe,
} from './valores.js';

/** Junta a saída em blocos: um item por linha travaria a tela em laços longos. */
export function escrever(t, destino = 'saida') {
  if (destino === 'erros') {
    soltarSaida();
    execucao.c.erros({ t: t.replace(/\n$/, ''), c: 'erro' });
    return;
  }
  execucao.pendente += t;
  if (execucao.pendente.length > 6000) soltarSaida(true);
}

export function soltarSaida(soLinhas) {
  const i = soLinhas ? execucao.pendente.lastIndexOf('\n') + 1 : execucao.pendente.length;
  const t = execucao.pendente.slice(0, i);
  execucao.pendente = execucao.pendente.slice(i);
  if (t) execucao.c.saida(t.endsWith('\n') ? { t: t.slice(0, -1) } : { t, nl: false });
}

// ---- arquivos
export const caminhoPy = n => {
  if (n instanceof Obj && n.attrs.has('_p')) n = n.attrs.get('_p');
  if (typeof n !== 'string') {
    lancar('TypeError', `expected str, bytes or os.PathLike object, not ${tipoDe(n).nome}`);
  }
  return S.caminho(execucao.c.s, n);
};

export const falhaDisco = (e, n) => {
  const [t, cod] = {
    'Permission denied': ['PermissionError', 13],
    'No such file or directory': ['FileNotFoundError', 2],
    'Is a directory': ['IsADirectoryError', 21],
  }[e] ?? ['OSError', 28];
  const o = new Obj(ERROS[t]);
  o.attrs.set('args', new Tupla([I(cod), e]));
  o.attrs.set('errno', I(cod));
  o.attrs.set('strerror', e);
  o.attrs.set('filename', n);
  o.attrs.set('_msg', `[Errno ${cod}] ${e}: ${repr(n)}`);
  throw new ErroPy(o);
};

export function abrirArquivo(n, modo = 'r') {
  const nome = str(n);
  const p = caminhoPy(n);
  const { c } = execucao;
  const { s } = c;
  if (/[wax]/.test(modo)) {
    if (/x/.test(modo) && S.existe(s, p)) lancar('FileExistsError', 17n, 'File exists');
    const antes = /a/.test(modo) ? (c.ler(p) ?? '') : '';
    const e = S.gravar(s, p, antes, c.root);
    if (e) falhaDisco(e, nome);
    const f = new Arquivo(nome, modo, antes);
    f.caminho = p;
    return f;
  }
  if (!S.existe(s, p)) falhaDisco('No such file or directory', nome);
  if (S.pasta(s, p)) falhaDisco('Is a directory', nome);
  if (!c.root && +S.modo(s, p).at(S.dono(s, p) === s.usuario ? -3 : -1) < 4) {
    falhaDisco('Permission denied', nome);
  }
  const f = new Arquivo(nome, modo, c.ler(p) ?? '');
  f.caminho = p;
  return f;
}

const aberto = f => {
  if (f.fechado) lancar('ValueError', 'I/O operation on closed file.');
  return f;
};

export function lerLinha(f) {
  aberto(f);
  if (/^[wa]/.test(f.modo)) lancar('UnsupportedOperation', 'not readable');
  const j = f.texto.indexOf('\n', f.i);
  const t = f.texto.slice(f.i, j < 0 ? undefined : j + 1);
  f.i += t.length;
  return t;
}

export const lerTudo = f => {
  aberto(f);
  if (/^[wa]/.test(f.modo)) lancar('UnsupportedOperation', 'not readable');
  const t = f.texto.slice(f.i);
  f.i = f.texto.length;
  return /b/.test(f.modo) ? new Bytes(t) : t;
};

export function gravarArquivo(f, t) {
  aberto(f);
  if (f.mem) {
    f.texto += str(t);
    return I(str(t).length);
  }
  if (!/[wax+]/.test(f.modo)) lancar('UnsupportedOperation', 'not writable');
  if (f.fd) {
    escrever(str(t), f.fd);
    return I(str(t).length);
  }
  if (!/b/.test(f.modo) && typeof t !== 'string') {
    lancar('TypeError', `write() argument must be str, not ${tipoDe(t).nome}`);
  }
  f.texto += t.v ?? t;
  const e = S.gravar(execucao.c.s, f.caminho, f.texto, execucao.c.root);
  if (e) falhaDisco(e, f.p);
  return I((t.v ?? t).length);
}
