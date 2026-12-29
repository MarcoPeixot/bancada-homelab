// docker build: lê o Dockerfile e cria a imagem.
import { diz } from '../../idioma.js';
import { erro } from '../comandos/apoio.js';
import * as S from '../sistema.js';
import { puxar, rodarDentro } from './caixas.js';

/** Dockerfile → [{ n, op, resto }], juntando as linhas que terminam em barra. */
function lerDockerfile(t) {
  const r = [];
  let antes = '';
  for (const [i, l] of t.split('\n').entries()) {
    if (!antes && /^\s*(#.*)?$/.test(l)) continue;
    if (/\\\s*$/.test(l)) {
      antes += l.replace(/\\\s*$/, ' ');
      continue;
    }
    const [, op, resto = ''] = (antes + l).trim().match(/^(\S+)\s*(.*)$/s);
    r.push({ n: i + 1, op: op.toUpperCase(), bruto: op, resto });
    antes = '';
  }
  return r;
}

const comando = t => {
  if (t[0] === '[') {
    try {
      return JSON.parse(t);
    } catch {
      /* aspas simples: o Docker trata como texto */
    }
  }
  return ['sh', '-c', t];
};

export function construir(a, c) {
  const { s } = c;
  let nome, arq, dir;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '-t' || a[i] === '--tag') {
      nome = a[++i];
    } else if (a[i] === '-f' || a[i] === '--file') {
      arq = a[++i];
    } else if (a[i][0] !== '-') {
      dir = a[i];
    }
  }
  if (!dir) {
    return erro(
      "ERROR: docker: 'docker buildx build' requires 1 argument",
      diz('Falta dizer a pasta. O ponto quer dizer "esta aqui": docker build -t meusite .'),
    );
  }
  const raiz = S.caminho(s, dir);
  const arqP = arq ? S.caminho(s, arq) : `${raiz}/Dockerfile`;
  const src = s.arquivos[arqP];
  const falha = (t, dica) => ({
    ...erro(`ERROR: failed to build: failed to solve: ${t}`, dica),
    saida,
  });
  const saida = [];
  if (src == null) {
    return falha(
      'failed to read dockerfile: open Dockerfile: no such file or directory',
      diz`O build procura um arquivo chamado Dockerfile em ${raiz}.`,
    );
  }
  const passos = lerDockerfile(src);
  const camadas = passos.filter(p =>
    ['FROM', 'COPY', 'ADD', 'RUN', 'WORKDIR'].includes(p.op),
  ).length;
  if (passos.find(p => p.op !== 'ARG')?.op !== 'FROM') {
    return falha(
      'dockerfile parse error: no build stage in current context',
      diz('A primeira instrução precisa ser FROM, com a imagem de partida: FROM nginx'),
    );
  }
  let k;
  let img;
  let cmd = null;
  let porta;
  let n = 0;
  const sai = (t, ms = 250) => saida.push({ t, ms });
  sai(`[+] Building (${camadas + 2}/${camadas + 2})`, 200);
  sai(' => [internal] load build definition from Dockerfile');
  for (const p of passos) {
    if (['FROM', 'COPY', 'ADD', 'RUN', 'WORKDIR'].includes(p.op)) {
      sai(` => [${++n}/${camadas}] ${p.op} ${p.resto}`, p.op === 'RUN' ? 900 : 300);
    }
    if (p.op === 'FROM') {
      const de = p.resto.split(/\s+/)[0];
      const r = puxar(c, de);
      if (r.erro) {
        return falha(
          `${de}: failed to resolve source metadata for docker.io/library/${de}: not found`,
          r.dica,
        );
      }
      saida.push(...r.saida);
      img = S.imagem(de, s);
      cmd = img.propria ? img.cmd : null;
      k = {
        id: S.codigo('build' + s.historico.length),
        nome: 'build',
        imagem: img.nome,
        base: img.base ?? img.nome,
        volumes: [],
        env: { ...img.env },
        logs: [],
        gpu: false,
        cwd: img.cwd ?? '/',
        pacotes: img.pacotes,
        arquivos: img.propria ? { ...img.arquivos } : {},
        apagados: img.apagados,
      };
    } else if (p.op === 'WORKDIR') {
      const t = S.porDentro(s, k);
      t.cwd = S.caminho(t, p.resto);
      S.criarPasta(t, t.cwd);
      S.devolver(s, k, t);
      k.cwd = t.cwd;
    } else if (p.op === 'ENV') {
      const [, x, y] = p.resto.match(/^(\w+)[=\s]\s*"?(.*?)"?$/) ?? [];
      if (!x) return falha(`dockerfile parse error on line ${p.n}: ENV must have two arguments`);
      k.env[x] = y;
    } else if (p.op === 'COPY' || p.op === 'ADD') {
      const l = p.resto.split(/\s+/).filter(x => !x.startsWith('--'));
      const para = l.pop();
      const t = S.porDentro(s, k);
      const alvo = S.caminho(t, para);
      if (!l.length) {
        return falha(
          `dockerfile parse error on line ${p.n}: ${p.op} requires at least two arguments, but only one was provided. Destination could not be determined.`,
        );
      }
      for (const de of l) {
        const o = S.caminho({ ...s, cwd: raiz }, de.replace(/^\/+/, ''));
        if (!S.existe(s, o) || !(o + '/').startsWith(raiz === '/' ? '/' : raiz + '/')) {
          return falha(
            `failed to compute cache key: failed to calculate checksum of ref: "/${de.replace(/^\.?\//, '')}": not found`,
            diz`O ${p.op} só enxerga o que está dentro de ${raiz}. Confira o nome com ls.`,
          );
        }
        const pares = S.pasta(s, o)
          ? S.dentro(s, o).map(q => [q, alvo + q.slice(o.length)])
          : [
              [
                o,
                para.endsWith('/') || para === '.' || l.length > 1 || S.pasta(t, alvo)
                  ? `${alvo === '/' ? '' : alvo}/${o.split('/').at(-1)}`
                  : alvo,
              ],
            ];
        if (S.pasta(s, o)) S.criarPasta(t, alvo);
        for (const [q, d] of pares) {
          S.criarPasta(t, S.pai(d));
          t.arquivos[d] = s.arquivos[q];
          if (s.perm[q]) t.perm[d] = s.perm[q];
        }
      }
      S.devolver(s, k, t);
    } else if (p.op === 'RUN') {
      const fora = [];
      const r = rodarDentro(c, k, ['sh', '-c', p.resto], {
        tty: false,
        stdin: '',
        saida: x => fora.push(x.t ?? ''),
        erros: x => fora.push(x.t ?? ''),
        dica: () => {},
      });
      if (r.cod) {
        saida.push({ t: fora.join('\n') });
        return falha(
          `process "/bin/sh -c ${p.resto}" did not complete successfully: exit code: ${r.cod}`,
          diz('O RUN roda durante a construção, dentro da imagem. O erro está logo acima.'),
        );
      }
    } else if (p.op === 'CMD' || p.op === 'ENTRYPOINT') {
      cmd = comando(p.resto);
    } else if (p.op === 'EXPOSE') {
      porta = parseInt(p.resto, 10);
    } else if (
      !['ARG', 'LABEL', 'USER', 'VOLUME', 'HEALTHCHECK', 'STOPSIGNAL', 'SHELL'].includes(p.op)
    ) {
      return falha(
        `dockerfile parse error on line ${p.n}: unknown instruction: ${p.bruto}`,
        diz('As instruções mais usadas são FROM, WORKDIR, COPY, RUN, ENV, EXPOSE e CMD.'),
      );
    }
  }
  const D = s.docker;
  const chave = (nome ?? `sem-nome-${Object.keys(D.proprias ?? {}).length + 1}`).replace(
    /:latest$/,
    '',
  );
  const versao = S.codigo(JSON.stringify([k.arquivos, k.env, cmd, k.base]));
  (D.proprias ??= {})[chave] = {
    propria: true,
    base: k.base,
    versao,
    arquivos: k.arquivos,
    apagados: k.apagados,
    env: k.env,
    cwd: k.cwd,
    pacotes: k.pacotes,
    cmd,
    mb: +(
      S.IMAGENS[k.base].mb +
      Object.values(k.arquivos).reduce((t, x) => t + (x?.length ?? 0), 0) / 1e6
    ).toFixed(1),
    ...(porta && cmd ? { porta } : {}),
  };
  if (!D.imagens.includes(chave)) D.imagens.push(chave);
  s.visto.build = true;
  c.arrumar();
  sai(' => exporting to image', 300);
  sai(` => => naming to docker.io/library/${nome?.includes(':') ? nome : chave + ':latest'}`);
  return {
    saida,
    dica: nome
      ? D.caixas.some(q => q.imagem === chave && q.versao !== versao)
        ? diz`A imagem mudou, mas o contêiner que já existe continua com a versão antiga. Apague e crie de novo a partir de ${nome}.`
        : undefined
      : diz('Sem o -t, a imagem fica sem nome. O normal é docker build -t meusite .'),
  };
}
