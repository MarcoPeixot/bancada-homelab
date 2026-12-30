// Rede: portas abertas, endereços e o que responde quando alguém acessa.
import { diz } from '../../idioma.js';
import { WEB, bancoDaCaixa, imgDe, porDentro } from './conteineres.js';
import { caminho, dono, existe, filhos, modo, pai, pasta } from './pastas.js';
import { lerSite } from './servicos.js';

/** Quem está escutando em cada porta. */
export function portas(s, menos) {
  const p = [];
  const on = n => n !== menos && s.servicos[n]?.on;
  if (on('ssh')) p.push({ porta: 22, proc: 'sshd', geral: true });
  if (on('nginx')) p.push({ porta: lerSite(s).porta, proc: 'nginx', geral: true });
  if (on('postgresql')) p.push({ porta: 5432, proc: 'postgres' });
  if (on('ollama')) p.push({ porta: 11434, proc: 'ollama' });
  if (on('docker')) {
    for (const c of s.docker.caixas) {
      if (c.on) {
        for (const [h, dentro] of c.portas) {
          p.push({ porta: h, proc: 'docker-proxy', geral: true, caixa: c, dentro });
        }
      }
    }
  }
  if (on('samba')) p.push({ porta: 445, proc: 'smbd', geral: true });
  for (const x of s.processos) {
    if (x.aws) {
      p.push({ porta: x.porta, proc: 'aws-emulator' });
      for (const f of Object.values(x.aws.funcoes)) {
        if (f.url) p.push({ porta: f.url.porta, proc: 'aws-emulator', funcao: f.FunctionName });
      }
    } else if (x.porta) {
      p.push({
        porta: x.porta,
        proc: x.app ? 'open-webui' : 'python3',
        geral: true,
        raiz: x.raiz,
        app: x.app,
      });
    }
  }
  if (s.cluster) p.push(...(s.servicos.k3s?.on ? s.cluster.portas : []), ...s.cluster.servindo);
  return p;
}

export const ipDe = s => s.ip ?? (s.vm ? '203.0.113.25' : '192.168.0.50');

/** O endereço na rede do Tailscale, que vale em qualquer lugar. null se ele não está ligado. */
export const ipTail = s => (s.servicos.tailscaled?.on && s.tail) || null;

/** Por qual rede o navegador chega ao servidor. s.rua: o notebook está fora de casa. */
function redeAte(s, host) {
  const t = ipTail(s);
  if (t && (host === t || (s.rua && host === s.host))) return 'tailscale';
  return !s.rua && [ipDe(s), s.host, s.host + '.local'].includes(host) ? 'casa' : null;
}

const naoAchei = (s, host) => ({
  erro:
    s.rua && [ipDe(s), s.host, s.host + '.local'].includes(host)
      ? diz`Tempo esgotado. ${host} só existe na rede da sua casa, e o notebook está na rua, no 4G.`
      : diz('Não encontrado. Este navegador só enxerga o seu servidor: ') + (ipTail(s) ?? ipDe(s)),
});

/** O Nextcloud só atende pelos endereços que estão em trusted_domains. O da casa entrou na instalação. */
export const confia = (s, k, host) =>
  (k.env.NEXTCLOUD_TRUSTED_DOMAINS ?? '').split(' ').includes(host) ||
  (porDentro(s, k).arquivos['/var/www/html/config/config.php'] ?? '').includes(`'${host}'`);

/** python3 -m http.server */
function servirPasta(s, raiz, rota) {
  let q = caminho(s, `${raiz}/${rota}`);
  if (pasta(s, q) && existe(s, `${q}/index.html`)) q += '/index.html';
  if (!existe(s, q) || !q.startsWith(raiz)) {
    return {
      status: 404,
      html: '<!DOCTYPE HTML>\n<html lang="en">\n<head><title>Error response</title></head>\n<body>\n<h1>Error response</h1>\n<p>Error code: 404</p>\n<p>Message: File not found.</p>\n</body>\n</html>\n',
    };
  }
  return {
    status: 200,
    html:
      s.arquivos[q] ??
      `<!DOCTYPE HTML>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Directory listing for /${rota}</title>\n</head>\n<body>\n<h1>Directory listing for /${rota}</h1>\n<hr>\n<ul>\n${filhos(
        s,
        q,
      )
        .map(n => n + (pasta(s, `${q}/${n}`) ? '/' : ''))
        .map(n => `<li><a href="${n}">${n}</a></li>`)
        .join('\n')}\n</ul>\n<hr>\n</body>\n</html>\n`,
  };
}

const ERRO_NGINX = (status, nome) => ({
  status,
  html: `<html>\n<head><title>${status} ${nome}</title></head>\n<body>\n<center><h1>${status} ${nome}</h1></center>\n<hr><center>nginx</center>\n</body>\n</html>\n`,
});

/**
 * Pedido que chega a um contêiner. corta: a porta publicada leva a uma porta em que ninguém atende
 * lá dentro.
 */
function responderCaixa(s, { caixa: k, dentro: porta }, rota) {
  const img = imgDe(k);
  const nota = r => {
    k.logs = [...k.logs, `172.17.0.1 - - "GET /${rota} HTTP/1.1" ${r.status}`].slice(-60);
    return r;
  };
  if (porta !== (k.serve?.porta ?? img.porta)) return { status: 0, corta: true };
  if (k.serve) return nota(servirPasta(porDentro(s, k), k.serve.raiz, rota));
  if (img.app === 'nginx') {
    const t = porDentro(s, k);
    let q = caminho(t, `${WEB}/${rota}`);
    if (pasta(t, q) && existe(t, q + '/index.html')) q += '/index.html';
    return nota(
      !existe(t, q)
        ? ERRO_NGINX(404, 'Not Found')
        : pasta(t, q) || +modo(t, q).at(-1) < 4
          ? ERRO_NGINX(403, 'Forbidden')
          : { status: 200, html: t.arquivos[q] },
    );
  }
  if (k.imagem === 'ollama/ollama') return { status: 200, html: 'Ollama is running' };
  if (bancoDaCaixa(s, k)) {
    return nota({
      status: 500,
      html: diz(
        '<!DOCTYPE html>\n<html><head><title>Erro interno</title></head><body><h1>Internal Server Error</h1><p>The server was unable to complete your request. More details can be found in the server log.</p></body></html>\n',
      ),
    });
  }
  return img.app
    ? {
        status: 200,
        app: img.app,
        html: `<!DOCTYPE html>\n<html><head><title>${img.app}</title></head><body><h1>${k.nome}</h1></body></html>\n`,
      }
    : { status: 0 };
}

/**
 * Quem executa uma função da AWS simulada. O aws.js se registra aqui, porque ele já importa este
 * arquivo.
 */
let pedirFuncao = null;

export const aoPedirFuncao = f => {
  pedirFuncao = f;
};

/** Resposta de uma porta desta máquina: null se ninguém escuta. */
export function responder(s, porta, rota = '', pedido) {
  const p = portas(s).find(x => x.porta === porta);
  if (!p) return null;
  if (p.funcao) return pedirFuncao(s, p.funcao, rota, pedido);
  if (p.respostas) {
    return p.respostas.length
      ? {
          status: 200,
          html: p.respostas[(s.cluster.giro = (s.cluster.giro ?? 0) + 1) % p.respostas.length],
        }
      : { status: 0, vazia: true };
  }
  rota = rota.replace(/^\/+|[?#].*$/g, '');
  try {
    rota = decodeURIComponent(rota);
  } catch {
    /* % solto no endereço: fica como veio */
  }
  if (p.caixa) return responderCaixa(s, p, rota);
  if (p.app) {
    return {
      status: 200,
      app: p.app,
      html: `<!DOCTYPE html>\n<html><head><title>${p.app}</title></head><body></body></html>\n`,
    };
  }
  if (p.proc === 'ollama') return { status: 200, html: 'Ollama is running' };
  if (p.raiz) return servirPasta(s, p.raiz, rota);
  if (p.proc !== 'nginx') return { status: 0 };
  const site = lerSite(s);
  const registrar = r => {
    const log = '/var/log/nginx/access.log';
    if (existe(s, log) && !s.cheio) {
      s.arquivos[log] = (
        s.arquivos[log] + `192.168.0.10 - - "GET /${rota} HTTP/1.1" ${r.status}\n`
      ).slice(-4000);
    }
    return r;
  };
  const erro = (status, nome) => registrar(ERRO_NGINX(status, nome));
  if (site.proxy) {
    const r = responder(s, +site.proxy, rota);
    return r?.status ? registrar(r) : erro(502, 'Bad Gateway');
  }
  let q = caminho(s, `${site.raiz}/${rota}`);
  if (pasta(s, q)) {
    q =
      ['index.html', 'index.nginx-debian.html'].map(n => `${q}/${n}`).find(x => existe(s, x)) ?? q;
  }
  if (!existe(s, q)) return erro(404, 'Not Found');
  const fechado = [q, pai(q)].some(x => +modo(s, x).at(-1) < 4) || pasta(s, q);
  if (fechado) {
    s.arquivos['/var/log/nginx/error.log'] = (
      (s.arquivos['/var/log/nginx/error.log'] ?? '') +
      `[error] open() "${q}" failed (13: Permission denied), client: 192.168.0.10, request: "GET /${rota} HTTP/1.1"\n`
    ).slice(-4000);
    return erro(403, 'Forbidden');
  }
  return registrar({ status: 200, html: s.arquivos[q] });
}

/** Acesso vindo de outro computador: passa pelo grupo de segurança da nuvem e pelo firewall. */
export function acessar(s, endereco) {
  const smb = endereco.trim().match(/^smb:\/\/([^/]+)\/?([^/]*)/);
  if (smb) return abrirPasta(s, smb[1], smb[2]);
  const [, host, porta = '80', rota = ''] =
    endereco.trim().match(/^(?:https?:\/\/)?([^/:\s]+)(?::(\d+))?(?:\/(.*))?$/) ?? [];
  if (!host) return { erro: diz('Endereço inválido.') };
  const aqui = ['localhost', '127.0.0.1'].includes(host);
  if (aqui && !s.local) {
    return {
      erro: diz(
        'Recusado. localhost é sempre a própria máquina, e este navegador está no seu notebook. Use o endereço do servidor.',
      ),
    };
  }
  const rede = redeAte(s, host);
  if (!aqui && !rede) return naoAchei(s, host);
  if (s.vm && rede !== 'tailscale' && !s.grupo.includes(+porta)) {
    return {
      erro: diz`Tempo esgotado. O grupo de segurança da nuvem não libera a porta ${porta}.`,
    };
  }
  // o Tailscale põe as regras dele antes das do ufw
  if (
    s.fw.ativo &&
    rede !== 'tailscale' &&
    !s.fw.portas.includes(+porta) &&
    !portas(s).some(p => p.porta === +porta && p.caixa)
  ) {
    return { erro: diz`Tempo esgotado. O firewall do servidor não libera a porta ${porta}.` };
  }
  const alvo = portas(s).find(p => p.porta === +porta);
  if (!alvo) return { erro: diz`Conexão recusada. Nenhum programa escuta na porta ${porta}.` };
  if (!alvo.geral && !aqui) {
    return {
      erro: diz`Conexão recusada. O ${alvo.proc} só atende pedidos feitos de dentro do próprio servidor.`,
    };
  }
  const r = responder(s, +porta, rota);
  if (r.app === 'nextcloud' && rede === 'tailscale' && !confia(s, alvo.caixa, host)) {
    return { status: 400, app: 'dominio', html: '', host };
  }
  return r.status
    ? r
    : r.vazia
      ? {
          erro: diz`Conexão recusada. O Kubernetes abriu a porta ${porta}, mas nenhuma cópia do programa está pronta para atender.`,
        }
      : r.corta
        ? {
            erro: diz`Conexão encerrada. A porta ${porta} leva à porta ${alvo.dentro} do contêiner ${alvo.caixa.nome}, e lá dentro ninguém atende nela.`,
          }
        : { erro: diz`A porta ${porta} está aberta, mas não fala HTTP. É do ${alvo.proc}.` };
}

/** Pastas do smb.conf: { nome: { path, le } }. le: só leitura, que é o normal do Samba. */
export function compartilhadas(t) {
  const r = {};
  let x = null;
  for (const l of t.split('\n').map(y => y.replace(/[#;].*/, '').trim())) {
    const n = l.match(/^\[(.+)\]$/)?.[1];
    const [, k, v] = l.match(/^([^=]+?)\s*=\s*(.*)$/) ?? [];
    if (n) {
      x = ['global', 'homes', 'printers', 'print$'].includes(n) ? {} : (r[n] = { le: true });
    } else if (x && k === 'path') {
      x.path = v.replace(/(.)\/$/, '$1');
    } else if (x && k === 'read only') {
      x.le = /yes|true|1/i.test(v);
    } else if (x && /^write?able$/.test(k)) {
      x.le = !/yes|true|1/i.test(v);
    }
  }
  return r;
}

function abrirPasta(s, host, nome) {
  if (!redeAte(s, host)) return naoAchei(s, host);
  if ((s.vm && !s.grupo.includes(445)) || (s.fw.ativo && !s.fw.portas.includes(445))) {
    return {
      erro: diz('Tempo esgotado. O firewall do servidor não libera a porta 445, que é a do Samba.'),
    };
  }
  if (!s.servicos.samba?.on) return { erro: diz('Conexão recusada. O Samba não está no ar.') };
  const l = compartilhadas(s.smbAtivo ?? '');
  const x = Object.hasOwn(l, nome) ? l[nome] : null;
  if (!x) {
    return {
      erro: diz`A pasta "${nome}" não está compartilhada. ${Object.keys(l).length ? diz('Compartilhadas agora: ') + Object.keys(l).join(', ') : diz('O Samba ainda não compartilha nenhuma')}. Depois de mudar o smb.conf, é preciso reiniciar o serviço.`,
    };
  }
  if (!s.senhasSmb?.includes(s.usuario)) {
    return {
      erro: diz`Senha recusada. O Samba tem senhas próprias: crie a de ${s.usuario} com sudo smbpasswd -a ${s.usuario}.`,
    };
  }
  if (!pasta(s, x.path ?? '')) return { erro: diz`O servidor não achou a pasta ${x.path ?? ''}.` };
  return {
    status: 200,
    app: 'pasta',
    html: '',
    dir: x.path,
    nome,
    trava: x.le
      ? diz('O smb.conf diz read only.')
      : dono(s, x.path) !== s.usuario
        ? diz`A pasta é do ${dono(s, x.path)}, e você entrou como ${s.usuario}.`
        : null,
  };
}
