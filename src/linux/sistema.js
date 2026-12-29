// O sistema por baixo do terminal, em um lugar só: `import * as S` traz tudo de sistema/.
// Todo o estado (s) é JSON puro. A máquina montada (m) entra de fora, então trocar uma peça muda
// as respostas.
export * from './sistema/pastas.js';
export * from './sistema/distros.js';
export * from './sistema/pacotes.js';
export * from './sistema/servicos.js';
export * from './sistema/conteineres.js';
export * from './sistema/rede.js';
export * from './sistema/discos.js';
export * from './sistema/placas.js';
export * from './sistema/partida.js';
