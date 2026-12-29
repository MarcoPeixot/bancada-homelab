// Arquivos do computador simulado: um mapa de caminho para texto, ou null para pasta.

// ---- arquivos: mapa de caminho → texto, ou null para pasta
export const pai = p => p.slice(0, p.lastIndexOf('/')) || '/';
export const existe = (s, p) => Object.hasOwn(s.arquivos, p);
export const pasta = (s, p) => s.arquivos[p] === null;

export const filhos = (s, d) =>
  Object.keys(s.arquivos)
    .filter(p => p !== '/' && pai(p) === d)
    .map(p => p.slice(d === '/' ? 1 : d.length + 1))
    .sort();

export const dentro = (s, d) =>
  Object.keys(s.arquivos).filter(p => p.startsWith(d === '/' ? '/' : d + '/') && p !== '/');

export function caminho(s, p) {
  const partes = [];
  for (const x of (p[0] === '/' ? p : `${s.cwd}/${p}`).split('/')) {
    if (x === '..') {
      partes.pop();
    } else if (x && x !== '.') {
      partes.push(x);
    }
  }
  return '/' + partes.join('/');
}

export const casa = s => `/${s.distro === 'macos' ? 'Users' : 'home'}/${s.usuario}`;

export function dono(s, p) {
  for (let q = p; ; q = pai(q)) {
    if (s.donos[q]) return s.donos[q];
    if (q === casa(s)) return s.usuario;
    if (q === '/') return 'root';
  }
}

export const modo = (s, p) => s.perm[p] ?? (pasta(s, p) ? '755' : '644');
export const podeMexer = (s, p, root) => root || dono(s, p) === s.usuario || pai(p) === '/tmp';

/** Grava e devolve null, ou devolve a mensagem de erro. */
export function gravar(s, p, texto, root) {
  if (s.soLeitura?.some(d => p === d || p.startsWith(d + '/'))) return 'Read-only file system';
  if (pasta(s, p)) return 'Is a directory';
  if (!pasta(s, pai(p))) return 'No such file or directory';
  if (
    /^\/(proc|sys|dev)\//.test(p) ||
    !(existe(s, p)
      ? podeMexer(s, p, root)
      : root || pai(p) === '/tmp' || dono(s, pai(p)) === s.usuario)
  ) {
    return 'Permission denied';
  }
  if (s.cheio && texto.length > (s.arquivos[p]?.length ?? 0)) return 'No space left on device';
  s.arquivos[p] = texto;
  delete s.pesos[p];
  return null;
}

export function criarPasta(s, p) {
  for (let q = p; !existe(s, q); q = pai(q)) s.arquivos[q] = null;
}

export function apagar(s, p) {
  for (const q of [p, ...dentro(s, p)]) {
    delete s.arquivos[q];
    delete s.perm[q];
    delete s.donos[q];
    delete s.pesos[q];
  }
}
