// Comandos de discos: RAID, formatar e montar.
import { diz } from '../../idioma.js';
import { tamanhoRaid } from '../nucleo.js';
import * as S from '../sistema.js';
import { DICA_SUDO, erro, opcoes, tabela } from './apoio.js';

export const DISCO = {
  mdadm(a, c) {
    const { s, m } = c;
    const o = opcoes(a, 'lnC');
    const devs = o.r.filter(x => /^\/dev\/(sd|nvme|vd)/.test(x));
    const acha = d => S.discos(m).find(x => x.dev === d);
    if (!c.root) return erro('mdadm: must be super-user to perform this action', DICA_SUDO);
    if (o.l.create || o.f.includes('C')) {
      const n = +(o.l['raid-devices'] ?? o.v.n);
      const nivel = String(o.l.level ?? o.v.l ?? '');
      if (s.raid) return erro('mdadm: /dev/md0 is already in use.');
      if (!/^(raid)?1$|^mirror$/.test(nivel)) {
        return erro(
          'mdadm: a RAID level is needed to create an array.',
          diz('Este simulador faz o espelhamento, que é o nível 1: --level=1'),
        );
      }
      if (n !== devs.length) {
        return erro(
          `mdadm: You have listed ${devs.length} devices, but the array needs ${n || '?'}.`,
          diz('O número em --raid-devices precisa bater com os discos que você listou.'),
        );
      }
      for (const d of devs) {
        const x = acha(d);
        if (!x) {
          return erro(
            `mdadm: cannot open ${d}: No such file or directory`,
            diz('Veja os nomes dos discos com lsblk.'),
          );
        }
        if (x.slot === 'disco') {
          return erro(
            `mdadm: ${d} is busy - skipping`,
            diz('Esse é o disco do sistema. Use os outros dois.'),
          );
        }
      }
      if (n !== 2 || devs[0] === devs[1]) return erro('mdadm: device specified twice in list');
      s.raid = { slots: devs.map(d => acha(d).slot), fora: [] };
      s.arquivos['/dev/md0'] = '';
      return {
        saida: [
          {
            t: 'mdadm: Note: this array has metadata at the start and may not be suitable as a boot device.',
            ms: 500,
          },
          { t: 'Continue creating array? y', ms: 400 },
          { t: 'mdadm: Defaulting to version 1.2 metadata\nmdadm: array /dev/md0 started.' },
        ],
        dica: diz(
          'Os dois discos agora aparecem como um só, o /dev/md0. O espaço é o de um disco: o outro guarda a cópia.',
        ),
      };
    }
    if (!s.raid) {
      return o.l.detail || o.f.includes('D')
        ? erro('mdadm: cannot open /dev/md0: No such file or directory')
        : erro('mdadm: no arrays found in config file or automatically');
    }
    const v = S.raidVivo(s, m);
    if (o.l.detail || o.f.includes('D')) {
      s.visto.raid = true;
      return {
        saida: o.l.scan
          ? 'ARRAY /dev/md0 metadata=1.2 name=md0'
          : tabela(
              `/dev/md0:\n        Raid Level : raid1\n        Array Size : ${tamanhoRaid(c)} TB\n      Raid Devices : ${v.length}\n             State : ${v.every(Boolean) ? 'clean' : 'clean, degraded'}\n    Active Devices : ${v.filter(Boolean).length}\n\n    Number   State         Device\n${s.raid.slots.map((x, i) => `       ${i}     ${v[i] ? 'active sync   ' + S.discos(m).find(d => d.slot === x).dev : 'removed       -'}`).join('\n')}`,
            ),
        dica: v.every(Boolean)
          ? undefined
          : diz(
              'Degraded quer dizer que só um dos discos está segurando os dados. Se ele falhar agora, tudo se perde.',
            ),
      };
    }
    const add = o.l.add ?? o.f.includes('a');
    const tira = o.l.remove ?? o.f.includes('r');
    const x = acha(devs[0]);
    if (!x || !(add || tira || o.l.fail)) {
      return erro(
        'mdadm: An option must be given to set the mode before a second device is listed',
        diz('Para colocar um disco de volta: sudo mdadm --manage /dev/md0 --add /dev/sdc'),
      );
    }
    if (!add) {
      if (!s.raid.fora.includes(x.slot)) s.raid.fora.push(x.slot);
      return `mdadm: hot removed ${x.dev} from /dev/md0`;
    }
    if (x.slot === 'disco') return erro(`mdadm: Cannot open ${x.dev}: Device or resource busy`);
    if (!s.raid.fora.includes(x.slot) && s.raid.slots.includes(x.slot)) {
      return erro(
        `mdadm: Cannot open ${x.dev}: Device or resource busy`,
        diz('Esse disco já faz parte do espelho.'),
      );
    }
    if (!s.raid.slots.includes(x.slot)) s.raid.slots[v.indexOf(false)] = x.slot;
    s.raid.fora = s.raid.fora.filter(y => y !== x.slot);
    return {
      saida: [
        { t: `mdadm: added ${x.dev}`, ms: 300 },
        { t: '[=======>.............]  recovery = 38.2%', ms: 700, c: 'tabela' },
        { t: '[===================>.]  recovery = 97.9%', ms: 700, c: 'tabela' },
      ],
      dica: diz(
        'O espelho está copiando os dados para o disco novo. Na vida real, 4 TB levam umas 6 horas. Confira com cat /proc/mdstat.',
      ),
    };
  },
  mkfs(a, c) {
    const d = a.findLast(x => x.startsWith('/dev/'));
    if (!d) return erro('mke2fs: Usage: mkfs.ext4 device', diz('Exemplo: sudo mkfs.ext4 /dev/md0'));
    if (!c.root) {
      return erro(`mke2fs: Permission denied while trying to determine filesystem size`, DICA_SUDO);
    }
    const disco = S.discos(c.m).find(x => x.dev === d);
    if (d === '/dev/md0' ? !c.s.raid : !disco) {
      return erro(
        `The file ${d} does not exist and no size was specified.`,
        diz('Veja os nomes com lsblk.'),
      );
    }
    if (
      disco?.slot === 'disco' ||
      Object.values(c.s.montagens).includes(d) ||
      (disco && c.s.raid?.slots.includes(disco.slot))
    ) {
      return erro(
        `${d} is apparently in use by the system; will not make a filesystem here!`,
        diz('Formatar apaga tudo. Esse disco está em uso, então confira com lsblk se é o certo.'),
      );
    }
    if (!c.s.formatados.includes(d)) c.s.formatados.push(d);
    c.s.volumes[d] = {};
    return [
      { t: 'mke2fs 1.47.0\nCreating filesystem with 976630336 4k blocks', ms: 500 },
      {
        t: 'Allocating group tables: done\nWriting inode tables: done\nCreating journal: done\nWriting superblocks and filesystem accounting information: done',
      },
    ];
  },
  mount(a, c) {
    const r = opcoes(a, 'to').r;
    if (!a.length) {
      return (
        Object.entries(c.s.montagens)
          .map(([p, d]) => `${d} on ${p} type ext4 (rw,relatime)`)
          .join('\n') || `${S.parte(S.discos(c.m)[0].dev, 2)} on / type ext4 (rw,relatime)`
      );
    }
    if (!r.length && !a.includes('-a')) {
      return erro('mount: bad usage', diz('Exemplo: sudo mount /dev/md0 /mnt/dados'));
    }
    if (!c.root) return erro(`mount: ${r[1] ?? r[0]}: must be superuser to use mount.`, DICA_SUDO);
    if (a.includes('-a')) {
      for (const [d, p] of S.fstab(c.s)) {
        if (!c.s.montagens[p]) {
          const e = S.montar(c.s, c.m, d, p);
          if (e) return erro(e, diz('Confira a linha que você colocou em /etc/fstab.'), 32);
        }
      }
      return '';
    }
    const [d, p] =
      r.length === 1
        ? (S.fstab(c.s).find(x => x[1] === r[0]) ?? [])
        : [r[0], r[1] && S.caminho(c.s, r[1])];
    if (!p) return erro(`mount: ${r[0]}: can't find in /etc/fstab.`);
    const e = S.montar(c.s, c.m, d, p);
    return e
      ? erro(
          e,
          /wrong fs/.test(e)
            ? diz`O disco ainda não tem sistema de arquivos. Formate com: sudo mkfs.ext4 ${d}`
            : /mount point/.test(e)
              ? diz`Crie a pasta antes: sudo mkdir -p ${p}`
              : undefined,
          32,
        )
      : '';
  },
  umount(a, c) {
    const x = a.find(y => y[0] !== '-');
    if (!x) return erro('umount: bad usage', diz('Exemplo: sudo umount /mnt/dados'));
    const p = Object.entries(c.s.montagens).find(
      ([k, d]) => d === x || k === S.caminho(c.s, x ?? ''),
    )?.[0];
    if (!c.root) return erro(`umount: ${x}: must be superuser to unmount.`, DICA_SUDO, 32);
    if (!p) return erro(`umount: ${x}: not mounted.`, undefined, 32);
    if (
      c.s.cwd.startsWith(p) ||
      c.s.docker?.caixas.some(k => k.on && k.volumes.some(v => v[0].startsWith(p)))
    ) {
      return erro(
        `umount: ${p}: target is busy.`,
        diz('Alguém está usando essa pasta. Saia dela com cd, ou pare o contêiner que grava ali.'),
        32,
      );
    }
    S.desmontar(c.s, p);
    return '';
  },
  blkid: (a, c) =>
    [S.parte(S.discos(c.m)[0].dev, 2), ...c.s.formatados]
      .map(d => `${d}: UUID="${S.codigo(d).slice(0, 8)}-${S.codigo(d).slice(8)}" TYPE="ext4"`)
      .join('\n'),
};
