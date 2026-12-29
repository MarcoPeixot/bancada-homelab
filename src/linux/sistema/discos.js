// Discos: partições, espaço, RAID, montagem e fstab.
import { MODELOS } from '../../regras/desempenho.js';
import { DISCOS } from '../../regras/montagem.js';
import { imagem } from './conteineres.js';
import { PACOTES } from './pacotes.js';
import { dentro, pasta } from './pastas.js';

export function discos(m) {
  let n = 0;
  return DISCOS.filter(d => m[d]).map(slot => ({
    slot,
    disco: m[slot],
    dev: m.vm
      ? '/dev/vda'
      : m.placa?.mac
        ? '/dev/disk'
        : m[slot].m2
          ? '/dev/nvme0n1'
          : '/dev/sd' + 'abc'[n++],
  }));
}

export const parte = (dev, n) => dev + (/\d$/.test(dev) ? 'p' : '') + n;
export const totalGB = m => m.disco.tb * 916;

export const achar = nome =>
  Object.values(MODELOS).find(x => x.tag === nome || x.tag.split(':')[0] === nome);

export const usadoGB = s =>
  7.4 +
  s.modelos.reduce((t, x) => t + achar(x).arquivo, 0) +
  (s.docker?.imagens ?? []).reduce((t, x) => t + (imagem(x, s)?.mb ?? 0) / 1000, 0) +
  s.pacotes.reduce((t, k) => t + ((PACOTES[k]?.mb ?? 0) * 3) / 1000, 0) +
  Object.entries(s.pesos).reduce(
    (t, [p, gb]) => t + (Object.keys(s.montagens).some(d => p.startsWith(d + '/')) ? 0 : gb),
    0,
  );

export const conferirEspaco = (s, m) => {
  s.cheio = usadoGB(s) >= totalGB(m) * 0.95;
};

export const raidVivo = (s, m) =>
  s.raid ? s.raid.slots.map(x => !!m[x] && !s.raid.fora.includes(x)) : [];

export function montar(s, m, dev, dir) {
  if (dev === '/dev/md0' ? !raidVivo(s, m).some(Boolean) : !discos(m).some(d => d.dev === dev)) {
    return `mount: ${dir}: special device ${dev} does not exist.`;
  }
  if (!pasta(s, dir)) return `mount: ${dir}: mount point does not exist.`;
  if (!s.formatados.includes(dev)) {
    return `mount: ${dir}: wrong fs type, bad option, bad superblock on ${dev}, missing codepage or helper program, or other error.`;
  }
  if (s.montagens[dir]) return `mount: ${dir}: ${dev} already mounted on ${dir}.`;
  s.montagens[dir] = dev;
  for (const [p, t] of Object.entries(s.volumes[dev] ?? {})) s.arquivos[dir + p] = t;
  return null;
}

export function desmontar(s, dir) {
  const dev = s.montagens[dir];
  if (!dev) return false;
  s.volumes[dev] = Object.fromEntries(
    dentro(s, dir).map(p => [p.slice(dir.length), s.arquivos[p]]),
  );
  for (const p of dentro(s, dir)) delete s.arquivos[p];
  delete s.montagens[dir];
  return true;
}

export const fstab = s =>
  (s.arquivos['/etc/fstab'] ?? '')
    .split('\n')
    .map(l => l.replace(/#.*/, '').trim().split(/\s+/))
    .filter(c => c.length >= 4 && c[1] !== '/' && c[0].startsWith('/dev/'));
