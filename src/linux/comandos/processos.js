// Comandos de processos, administração e serviços.
import { diz } from '../../idioma.js';
import { ler, nucleos, pid, processos, quando, ramUsada } from '../nucleo.js';
import * as S from '../sistema.js';
import { DICA_SUDO, cor, erro, linhas, opcoes, semFim, tabela } from './apoio.js';

export const PROCESSOS = {
  // ---- processos
  ps(a, c) {
    const p = processos(c);
    const tudo = /[aexA]/.test(a.join(''));
    if (!tudo) {
      return tabela(
        `    PID TTY          TIME CMD\n   4001 pts/0    00:00:00 bash\n   4122 pts/0    00:00:00 ps`,
      );
    }
    return tabela(
      [
        `${'USER'.padEnd(9)}${'PID'.padStart(6)} %CPU %MEM COMMAND`,
        ...p.map(
          x =>
            `${x.u.slice(0, 8).padEnd(9)}${String(x.pid).padStart(6)} ${x.cpu.toFixed(1).padStart(4)} ${x.mem.toFixed(1).padStart(4)} ${x.cmd}`,
        ),
      ].join('\n'),
    );
  },
  top(a, c) {
    const p = processos(c).toSorted((x, y) => y.cpu - x.cpu || y.mem - x.mem);
    const uso = Math.min(100, p.reduce((t, x) => t + x.cpu, 0) / nucleos(c.m));
    c.s.visto.top = true;
    return {
      saida: tabela(
        [
          `top - ${new Date().toTimeString().slice(0, 8)} up 12 min,  1 user,  load average: ${semFim(ler(c, '/proc/loadavg')).split(' ').slice(0, 3).join(', ')}`,
          `Tasks: ${p.length + 118} total,   ${p.filter(x => x.cpu > 5).length + 1} running`,
          `%Cpu(s): ${uso.toFixed(1)} us,  0.3 sy, ${(100 - uso).toFixed(1)} id`,
          `MiB Mem : ${(c.m.ram.gb * 993).toFixed(1)} total, ${(ramUsada(c) * 1024).toFixed(1)} used`,
          '',
          cor(c, '7', '    PID USER      %CPU  %MEM COMMAND           '),
          ...p
            .slice(0, 12)
            .map(
              x =>
                `${String(x.pid).padStart(7)} ${x.u.slice(0, 8).padEnd(9)}${x.cpu.toFixed(1).padStart(5)} ${x.mem.toFixed(1).padStart(5)} ${x.cmd}`,
            ),
        ].join('\n'),
      ),
      dica: diz(
        'O top de verdade fica atualizando na tela até você apertar q. A coluna %CPU passa de 100 quando o programa usa vários núcleos.',
      ),
    };
  },
  kill(a, c) {
    const n = a.filter(x => x[0] !== '-').map(Number);
    if (!n.length || n.some(isNaN)) {
      return erro(
        'kill: usage: kill [-s sigspec] pid',
        diz('Pegue o número do processo na coluna PID do ps aux ou do top.'),
        2,
      );
    }
    for (const k of n) {
      const p = processos(c).find(x => x.pid === k);
      if (!p) return erro(`${S.shell(c.s)}: kill: (${k}) - No such process`);
      if (!c.root && p.u !== c.s.usuario) {
        return erro(
          `${S.shell(c.s)}: kill: (${k}) - Operation not permitted`,
          diz('Esse processo é de outro usuário. Use sudo.'),
        );
      }
      if (p.servico) {
        S.descer(c.s, p.servico);
      } else {
        c.s.processos = c.s.processos.filter(x => x.pid !== k);
      }
    }
    return '';
  },
  pkill(a, c) {
    const n = a.find(x => x[0] !== '-');
    const p = processos(c).filter(x => n && x.pid !== 1 && x.pid !== 4001 && x.cmd.includes(n));
    return p.length
      ? PROCESSOS.kill(
          p.map(x => String(x.pid)),
          c,
        )
      : { cod: 1 };
  },

  // ---- administração
  sudo(a, c) {
    let u = null;
    while (a[0]?.[0] === '-') {
      const x = a[0];
      a = a.slice(1);
      if (x === '-u') {
        u = a[0];
        a = a.slice(1);
      } else if (/^-[is]$/.test(x)) {
        a = ['su', ...a];
      } else if (x !== '-E' && x !== '-H') {
        return erro(`sudo: invalid option -- '${x.slice(1)}'`);
      }
    }
    if (!a.length)
      return erro('usage: sudo command', diz('Coloque um comando depois: sudo whoami'));
    if (a[0] === 'cd') {
      return erro(
        'sudo: cd: command not found',
        diz(
          'O cd faz parte do próprio terminal, então não funciona com sudo. Use sudo ls para ver a pasta.',
        ),
      );
    }
    if (
      u &&
      u !== 'root' &&
      !new RegExp(`^${u.replace(/\W/g, '')}:`, 'm').test(c.s.arquivos['/etc/passwd'] ?? '') &&
      !(u === 'postgres' && S.tem(c.s, 'postgresql'))
    ) {
      return erro(`sudo: unknown user ${u}`);
    }
    const n = { ...c, root: !u || u === 'root', quem: u && u !== 'root' ? u : undefined };
    const cod = c.sh.invocar(a, n);
    if (n.acao) c.acao = n.acao;
    return { cod };
  },
  su(a, c) {
    if (!c.root) {
      return erro(
        'su: Authentication failure',
        diz('O root não tem senha neste sistema. Use sudo -i.'),
      );
    }
    c.s.root = true;
    c.s.cwd = '/root';
    return {
      saida: [],
      dica: diz(
        'Agora você é o administrador: tudo o que digitar vale para o sistema inteiro. Volte com exit.',
      ),
    };
  },
  usermod(a, c) {
    if (!c.root) return erro('usermod: Permission denied.', DICA_SUDO);
    const g = a[a.findIndex(x => /G/.test(x)) + 1];
    if (g !== 'docker' || !S.tem(c.s, 'docker')) {
      return erro(
        `usermod: group '${g}' does not exist`,
        g === 'docker' ? diz('O grupo nasce junto com o Docker. Instale antes.') : undefined,
        6,
      );
    }
    if (c.s.grupoDocker !== 'ativo') c.s.grupoDocker = true;
    return {
      saida: [],
      dica: diz(
        'O grupo novo vale a partir do próximo login. Para usar já neste terminal: newgrp docker',
      ),
    };
  },
  newgrp(a, c) {
    if (a[0] !== 'docker' || !c.s.grupoDocker) {
      return erro(
        `newgrp: group '${a[0] ?? ''}' does not exist`,
        diz('Entre no grupo antes: sudo usermod -aG docker $USER'),
      );
    }
    c.s.grupoDocker = 'ativo';
    return '';
  },
  reboot: (a, c) => desligar(c, 'reiniciar', 'reboot'),
  poweroff: (a, c) => desligar(c, 'desligar', 'power off'),
  shutdown: (a, c) => desligar(c, a.includes('-r') ? 'reiniciar' : 'desligar', 'power off'),
  exit(a, c) {
    if (c.s.root) {
      c.s.root = false;
      c.s.cwd = S.casa(c.s);
      return 'logout';
    }
    if (c.s.vm) {
      c.s.fora = true;
      return `logout\nConnection to ${S.ipDe(c.s)} closed.`;
    }
    return {
      saida: 'logout',
      dica: diz(
        'Você está direto na máquina, então não há para onde sair. Para desligar, use sudo poweroff.',
      ),
    };
  },
  crontab(a, c) {
    const u = c.root ? 'root' : c.s.usuario;
    const p = `/var/spool/cron/crontabs/${u}`;
    const arq = a.find(x => x === '-' || x[0] !== '-');
    if (a[0] === '-l') {
      return c.s.arquivos[p] ? semFim(c.s.arquivos[p]) : erro(`no crontab for ${u}`);
    }
    if (a[0] === '-r') {
      delete c.s.arquivos[p];
      return '';
    }
    if (a[0] === '-e') {
      c.acao = {
        tipo: /vi/.test(c.s.vars.EDITOR ?? '') ? 'vim' : 'nano',
        caminho: p,
        mostra: '/tmp/crontab',
        texto: c.s.arquivos[p] ?? diz('# min hora dia mês semana comando\n'),
        root: true,
      };
      return '';
    }
    if (!arq) {
      return erro(
        'crontab: usage error',
        diz('crontab -l mostra as tarefas e crontab -e abre no editor.'),
      );
    }
    const t = arq === '-' ? c.stdin : ler(c, S.caminho(c.s, arq));
    if (t == null) return erro(`${arq}: No such file or directory`);
    const ruim = linhas(t).findIndex(l => l.trim() && l.trim()[0] !== '#' && !tarefa(l));
    if (ruim >= 0) {
      return erro(
        `"-":${ruim + 1}: bad minute\nerrors in crontab file, can't install.`,
        diz(
          'Cada linha tem cinco campos de horário e depois o comando. Todo dia às 3h: 0 3 * * * /caminho/script.sh',
        ),
      );
    }
    c.s.arquivos[p] = t;
    return '';
  },
  systemctl(a, c) {
    const { s, m } = c;
    const o = opcoes(a, 'ntp');
    const [verbo, ...nomes] = o.r;
    const ACOES = ['start', 'stop', 'restart', 'enable', 'disable', 'reload'];
    if (verbo === 'daemon-reload') {
      return c.root
        ? ''
        : erro('Failed to reload daemon: Interactive authentication required.', DICA_SUDO);
    }
    if (!verbo || verbo === 'list-units' || o.l.failed) {
      const l = Object.entries(s.servicos).filter(([, x]) => !o.l.failed || x.falha);
      const n = Math.max(12, ...l.map(x => x[0].length + 8));
      s.visto.falhas ||= !!o.l.failed;
      return tabela(
        [
          `  ${'UNIT'.padEnd(n)} LOAD   ACTIVE   SUB`,
          ...l.map(
            ([k, x]) =>
              `${x.falha ? cor(c, '1;31', '●') : ' '} ${(S.unidade(s, k) + '.service').padEnd(n)} loaded ${x.on ? 'active   running' : x.falha ? 'failed   failed' : 'inactive dead'}`,
          ),
          `\n${l.length} loaded units listed.`,
        ].join('\n'),
      );
    }
    if (![...ACOES, 'status', 'is-active', 'is-enabled', 'cat'].includes(verbo) || !nomes.length) {
      return erro(`Unknown command verb ${verbo}.`, diz('Exemplo: systemctl status ssh'));
    }
    const saida = [];
    for (const bruto of nomes) {
      const n = bruto
        .replace(/\.service$/, '')
        .replace(/^sshd$/, 'ssh')
        .replace(/^cron(d|ie)$/, 'cron')
        .replace(/^chronyd$/, 'chrony')
        .replace(/^smbd?$/, 'samba');
      const x = Object.hasOwn(s.servicos, n) ? s.servicos[n] : null;
      const u = S.unidade(s, n);
      if (!x) {
        return {
          ...erro(
            `${verbo === 'status' ? '' : `Failed to ${verbo} ${u}.service: `}Unit ${u}.service could not be found.`,
            diz`Serviços instalados: ${Object.keys(s.servicos).join(', ') || diz('nenhum')}.`,
            4,
          ),
          saida,
        };
      }
      const e = S.SERVICOS[n] ?? { nome: n, cmd: n };
      if (verbo === 'is-active') {
        return { saida: x.on ? 'active' : x.falha ? 'failed' : 'inactive', cod: x.on ? 0 : 3 };
      }
      if (verbo === 'is-enabled') {
        return { saida: x.auto ? 'enabled' : 'disabled', cod: x.auto ? 0 : 1 };
      }
      if (verbo === 'cat') {
        saida.push({
          t: `# /usr/lib/systemd/system/${u}.service\n[Unit]\nDescription=${e.nome}\n\n[Service]\nExecStart=${e.cmd}\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target`,
        });
        continue;
      }
      if (verbo === 'status') {
        s.visto['status-' + n] = x.on || 'falha';
        const p = x.on ? cor(c, '1;32', '●') : x.falha ? cor(c, '1;31', '×') : '○';
        saida.push(
          ...tabela(
            `${p} ${u}.service - ${e.nome}\n     Loaded: loaded (/usr/lib/systemd/system/${u}.service; ${x.auto ? 'enabled' : 'disabled'})\n     Active: ${x.on ? cor(c, '1;32', 'active (running)') : x.falha ? cor(c, '1;31', 'failed') + ' (Result: exit-code)' : 'inactive (dead)'} since ${quando()}${x.on ? `\n   Main PID: ${pid(n)} (${e.cmd.split(' ')[0].split('/').at(-1).replace(':', '')})` : ''}${(s.diario[n] ?? []).length ? '\n\n' + s.diario[n].slice(-5).join('\n') : ''}`,
          ),
        );
        if (nomes.length === 1) {
          return {
            saida,
            cod: x.on ? 0 : 3,
            dica: x.falha
              ? diz('A linha mais importante é a última: ela diz por que o serviço não subiu.')
              : x.on || x.auto
                ? undefined
                : diz`Está parado e não liga sozinho. Para resolver os dois: sudo systemctl enable --now ${n}`,
          };
        }
        continue;
      }
      if (!c.root) {
        return {
          ...erro(
            `Failed to ${verbo} ${u}.service: Interactive authentication required.`,
            DICA_SUDO,
          ),
          saida,
        };
      }
      if (verbo === 'reload' && !x.on) {
        return { ...erro(`${u}.service is not active, cannot reload.`), saida };
      }
      if (verbo === 'enable' || verbo === 'disable') {
        if (x.auto !== (verbo === 'enable')) {
          saida.push({
            t:
              verbo === 'enable'
                ? `Created symlink /etc/systemd/system/multi-user.target.wants/${u}.service → /usr/lib/systemd/system/${u}.service.`
                : `Removed "/etc/systemd/system/multi-user.target.wants/${u}.service".`,
          });
        }
        x.auto = verbo === 'enable';
      }
      if (verbo === 'stop' || (verbo === 'disable' && o.l.now)) S.descer(s, n);
      if (verbo === 'reload' && n === 'nginx') {
        const f = S.conferirNginx(s);
        if (f) {
          S.anotar(s, n, f);
          return {
            ...erro(
              `Job for nginx.service failed.\nSee "systemctl status nginx.service" and "journalctl -xeu nginx.service" for details.`,
              diz(
                'O site continua no ar com a configuração antiga. Veja o erro com sudo nginx -t.',
              ),
            ),
            saida,
          };
        }
        s.siteAtivo = s.arquivos[S.distro(s).site];
      }
      if (verbo === 'start' && x.on) continue;
      if (verbo === 'start' || verbo === 'restart' || (verbo === 'enable' && o.l.now)) {
        if (verbo === 'restart' && x.on) S.descer(s, n);
        const f = S.subir(s, m, n);
        if (f) {
          return {
            ...erro(
              `Job for ${u}.service failed because the control process exited with error code.\nSee "systemctl status ${u}.service" and "journalctl -xeu ${u}.service" for details.`,
              diz`O motivo está no diário: journalctl -u ${n}`,
            ),
            saida,
          };
        }
      }
    }
    return saida;
  },
  service: (a, c) =>
    a[1]
      ? PROCESSOS.systemctl([a[1], a[0]], c)
      : erro('Usage: service < option > | --status-all | [ service_name [ command ] ]'),
  journalctl(a, c) {
    const o = opcoes(a, 'unp');
    const n = (o.v.u ?? o.l.unit)
      ?.replace(/\.service$/, '')
      .replace(/^sshd$/, 'ssh')
      .replace(/^smbd?$/, 'samba');
    if (n) c.s.visto['diario-' + n] = true;
    const l = n ? (c.s.diario[n] ?? []) : Object.values(c.s.diario).flat().sort();
    return l.length ? l.slice(-(+(o.v.n ?? o.l.lines) || 30)).join('\n') : '-- No entries --';
  },
  nginx(a, c) {
    if (a[0] === '-v') return 'nginx version: nginx/1.24.0';
    if (c.s.caixa) {
      return a[0] === '-t'
        ? 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'
        : '';
    }
    if (!c.root) {
      return erro(
        'nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)',
        DICA_SUDO,
      );
    }
    if (a[0] === '-s' && a[1] === 'reload') return PROCESSOS.systemctl(['reload', 'nginx'], c);
    c.s.visto.nginxt = true;
    const e = S.conferirNginx(c.s);
    return e
      ? erro(
          `${e}\nnginx: configuration file /etc/nginx/nginx.conf test failed`,
          diz(
            'O número depois dos dois-pontos é a linha com problema. Às vezes o erro está no fim da linha anterior.',
          ),
        )
      : `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful`;
  },
};

function desligar(c, tipo, nome) {
  if (!c.root) {
    return erro(`Call to ${nome} failed: Interactive authentication required.`, DICA_SUDO);
  }
  c.acao = { tipo };
  return c.s.vm ? `Connection to ${S.ipDe(c.s)} closed by remote host.` : '';
}

/** Uma linha do cron: cinco campos de horário e o comando. */
export function tarefa(l) {
  const m = l
    .trim()
    .match(
      /^(@(?:daily|hourly|weekly|monthly|reboot|midnight)|(?:[\d*\/,-]+\s+){4}[\d*\/,-]+)\s+(.+)$/,
    );
  return m && { hora: m[1], cmd: m[2] };
}
