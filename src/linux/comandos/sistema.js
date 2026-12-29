// Junta os comandos de sistema em uma tabela só e cria os apelidos.
// As mensagens dos programas ficam em inglês, como no Linux; as dicas, em português.
import { DISCO } from './discos.js';
import { MAQUINA } from './maquina.js';
import { GERENCIADORES } from './pacotes.js';
import { PROCESSOS } from './processos.js';
import { PROGRAMAS } from './programas.js';
import { REDE } from './rede.js';

export const SISTEMA = {
  ...MAQUINA,
  ...PROCESSOS,
  ...GERENCIADORES,
  ...REDE,
  ...DISCO,
  ...PROGRAMAS,
};

Object.assign(SISTEMA, {
  'apt-get': SISTEMA.apt,
  htop: SISTEMA.top,
  killall: SISTEMA.pkill,
  neofetch: SISTEMA.ficha,
  fastfetch: SISTEMA.ficha,
  'mkfs.ext4': SISTEMA.mkfs,
  printenv: SISTEMA.env,
  logout: SISTEMA.exit,
  halt: SISTEMA.poweroff,
  netstat: SISTEMA.ss,
});
