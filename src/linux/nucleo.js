// O que o kernel mostra: /proc, processos, memória e carga.
import { diz } from '../idioma.js';
import * as S from './sistema.js';

export const num = n => n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: 1 });
export const quem = c => c.quem ?? (c.root ? 'root' : c.s.usuario);
export const nucleos = S.linhasCpu;
export const intel = m => m.cpu.marca === 'Intel';
export const pid = n => 600 + (parseInt(S.codigo(n).slice(0, 4), 16) % 3000);
export const quando = () => new Date().toString().replace(/ GMT.*/, '');

export const instalaCom = (s, ...k) =>
  ({
    apt: 'sudo apt install -y ',
    dnf: 'sudo dnf install -y ',
    pacman: 'sudo pacman -S --noconfirm ',
    brew: 'brew install ',
  })[S.distro(s).ger] + k.map(x => S.nomePacote(s, x)).join(' ');

// ---- arquivos que o kernel inventa na hora
export function ler(c, p) {
  const { s, m } = c;
  switch (p) {
    case '/proc/cpuinfo':
      return Array.from(
        { length: nucleos(m) },
        (_, i) =>
          `processor\t: ${i}\nmodel name\t: ${S.nomeCpu(m)}\ncpu cores\t: ${m.cpu.nucleos}\n`,
      ).join('\n');
    case '/proc/meminfo':
      return `MemTotal:       ${Math.round(m.ram.gb * 0.97 * 1048576)} kB\nMemFree:        ${Math.round((m.ram.gb * 0.97 - ramUsada(c)) * 1048576)} kB\n`;
    case '/proc/loadavg':
      return `${carga(c).toFixed(2)} ${(carga(c) * 0.9).toFixed(2)} ${(carga(c) * 0.7).toFixed(2)} 1/312 4021\n`;
    case '/proc/version':
      return `Linux version ${S.distro(s).kernel} (gcc) #1 SMP PREEMPT_DYNAMIC\n`;
    case '/proc/mdstat': {
      const v = S.raidVivo(s, m);
      return `Personalities : [raid1]\n${
        v.some(Boolean)
          ? `md0 : active raid1 ${membros(c)
              .map((d, i) => `${d.slice(5)}[${i}]`)
              .join(
                ' ',
              )}\n      ${Math.round(tamanhoRaid(c) * 976630336)} blocks super 1.2 [${v.length}/${v.filter(Boolean).length}] [${v.map(x => (x ? 'U' : '_')).join('')}]\n\n`
          : ''
      }unused devices: <none>\n`;
    }
    default:
      return s.arquivos[p] ?? null;
  }
}

const membros = c =>
  S.discos(c.m)
    .filter(d => c.s.raid?.slots.includes(d.slot) && !c.s.raid.fora.includes(d.slot))
    .map(d => d.dev);

export const tamanhoRaid = c =>
  Math.min(
    ...S.discos(c.m)
      .filter(d => c.s.raid.slots.includes(d.slot))
      .map(d => d.disco.tb),
  );

/**
 * Espaço que não aparece como arquivo: sistema instalado, modelos e imagens. Em bytes, para o du.
 */
export const pesoFixo = c => p =>
  [
    ['/usr', 6.2],
    ['/var/lib', 0.8],
    ['/boot', 0.4],
    ['/usr/share/ollama', c.s.modelos.reduce((t, x) => t + S.achar(x).arquivo, 0)],
    [
      '/var/lib/docker',
      (c.s.docker?.imagens ?? []).reduce((t, x) => t + S.imagem(x, c.s).mb / 1000, 0),
    ],
  ].reduce((t, [d, gb]) => t + (p === '/' || d === p || d.startsWith(p + '/') ? gb : 0), 0) *
  1073741824;

export const modeloVivo = c => c.s.carregado && S.achar(c.s.carregado);

export function ramUsada(c) {
  const x = modeloVivo(c);
  return (
    0.6 +
    (c.s.docker?.caixas ?? []).filter(k => k.on).length * 0.25 +
    c.s.processos.length * 0.4 +
    (x ? (1 - S.medir(c.s, c.m, x).naGpu) * (x.arquivo + x.contexto) : 0)
  );
}

export const carga = c =>
  0.08 +
  c.s.processos.reduce((t, p) => t + p.cpu / 100, 0) +
  (modeloVivo(c) && S.medir(c.s, c.m, modeloVivo(c)).naGpu < 1 ? 2 : 0);

export function processos(c) {
  const p = [{ pid: 1, u: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init' }];
  const web = S.distro(c.s).ger === 'apt' ? 'www-data' : 'nginx';
  for (const [n, x] of Object.entries(c.s.servicos)) {
    if (x.on) {
      p.push({
        pid: pid(n),
        u: { postgresql: 'postgres', ollama: 'ollama' }[n] ?? 'root',
        cpu: 0,
        mem: 0.2,
        cmd: S.SERVICOS[n]?.cmd ?? n,
        servico: n,
      });
      if (n === 'nginx') {
        p.push({
          pid: pid(n) + 1,
          u: web,
          cpu: 0,
          mem: 0.1,
          cmd: 'nginx: worker process',
          servico: n,
        });
      }
    }
  }
  for (const k of c.s.docker?.caixas ?? []) {
    if (k.on) {
      p.push({
        pid: pid(k.nome),
        u: 'root',
        cpu: 0.3,
        mem: 1.2,
        cmd: `containerd-shim ${k.imagem} (${k.nome})`,
      });
    }
  }
  if (modeloVivo(c)) {
    const r = S.medir(c.s, c.m, modeloVivo(c));
    p.push({
      pid: 4410,
      u: 'ollama',
      cpu: r.naGpu === 1 ? 9 : nucleos(c.m) * 50,
      mem: 100 * (1 - r.naGpu) * 0.6 + 2,
      cmd: `ollama runner --model ${c.s.carregado}`,
    });
  }
  return [
    ...p,
    ...c.s.processos.map(x => ({ mem: 3, ...x })),
    { pid: 4001, u: quem(c), cpu: 0, mem: 0.1, cmd: S.shell(c.s) },
  ];
}
