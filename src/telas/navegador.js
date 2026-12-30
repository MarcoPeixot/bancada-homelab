// O navegador do notebook: abre o que o servidor simulado entrega. As páginas dos programas são
// desenhadas aqui.
import { diz } from '../idioma.js';
import { perguntar, visitar } from '../linux/linux.js';
import * as S from '../linux/sistema.js';
import { espelho } from '../regras/montagem.js';

const $ = id => document.getElementById(id);

// nomes vêm do que a pessoa digitou
export const h = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const caixaDe = (s, app) => s.docker.caixas.find(k => k.on && S.imgDe(k).app === app);

const cena = (ceu, chao, sol) =>
  `<svg viewBox="0 0 160 110" aria-hidden="true"><rect width="160" height="110" fill="${ceu}"/><circle cx="${sol}" cy="42" r="15" fill="#ffd21f"/><path d="M0 84 38 52 70 78 104 44 160 86V110H0Z" fill="${chao}"/></svg>`;

const FOTOS = [
  ['praia.jpg', '#7cc4f2', '#e2c48d', 116],
  ['serra.jpg', '#f3b48a', '#4d6b57', 48],
  ['aniversario.jpg', '#c4b2ec', '#94536b', 84],
  ['quintal.jpg', '#a6dbe8', '#4f9152', 30],
  ['viagem.jpg', '#26436f', '#14253f', 120],
  ['cachoeira.jpg', '#bfe3df', '#2f6f6a', 64],
];

/** Fotos guardadas em uma pasta do servidor, com o botão de enviar mais. */
function album(s, dir, trava) {
  const tem = S.pasta(s, dir) ? S.filhos(s, dir).filter(n => /\.jpg$/.test(n)) : [];
  return `${
    tem.length
      ? `<div class="grade">${tem
          .map(n => {
            const f = FOTOS.find(x => x[0] === n) ?? FOTOS[0];
            return `<figure>${cena(...f.slice(1))}<figcaption>${h(n)}</figcaption></figure>`;
          })
          .join('')}</div>`
      : diz('<p>Nenhuma foto ainda.</p>')
  }
      ${trava ? diz`<p>Você consegue ver, mas não gravar. ${h(trava)}</p>` : tem.length < FOTOS.length ? diz`<div><button class="liga" data-acao="fotos" data-dir="${h(dir)}">Enviar fotos do celular</button></div>` : ''}${tem.length ? diz`<p>No servidor, elas estão em ${h(dir)}</p>` : ''}`;
}

/** Em qual disco uma pasta está. */
const guarda = (s, m, dir) =>
  s.montagens[Object.keys(s.montagens).find(d => dir === d || dir.startsWith(d + '/'))] ===
  '/dev/md0'
    ? diz`no espelho de ${espelho(m)} TB. Cada foto fica gravada nos dois discos.`
    : diz('no disco do sistema, sem cópia em outro disco.');

const APPS = {
  pasta: (s, m, r) =>
    diz`<div class="app"><h4>Pasta ${h(r.nome)}</h4><p>É assim que ela aparece no Finder, no Explorador de Arquivos ou no app de arquivos do celular. Guardando em ${h(r.dir)}, ${guarda(s, m, r.dir)}</p>${album(s, r.dir, r.trava)}</div>`,
  dominio: (s, m, r) =>
    diz`<div class="app"><h4>Acesso por um endereço não autorizado</h4><p>O Nextcloud recebeu o pedido, mas ${h(r.host)} não está na lista dele. Quem administra o servidor precisa somar esse endereço em <code>trusted_domains</code>, no config.php.</p></div>`,
  nextcloud(s, m) {
    const v = caixaDe(s, 'nextcloud').volumes[0]?.[0];
    const dir = v && S.origem(v);
    return diz`<div class="app"><h4>Minha nuvem</h4><p>${!v ? diz('Os arquivos estão dentro do contêiner. Se ele for apagado, eles somem: faltou o -v na criação.') : diz`Guardando em ${h(dir)}, ${guarda(s, m, dir)}`}</p>${v ? album(s, dir + '/fotos') : diz('<p>Nenhuma foto ainda.</p>')}</div>`;
  },
  monitor: s =>
    diz`<div class="app"><h4>Monitoramento</h4><table><tr><th>O quê</th><th>Situação</th></tr>${[...Object.entries(s.servicos).map(([n, x]) => [n, x.on]), ...s.docker.caixas.map(k => [k.nome, k.on])].map(([n, on]) => `<tr><td>${h(n)}</td><td class="${on ? 'on' : 'off'}">${on ? diz('No ar') : diz('Fora do ar')}</td></tr>`).join('')}</table><p>Pare um serviço no terminal e recarregue esta página para ver o alerta.</p></div>`,
  grafana(s) {
    const linha = (nome, base, cor) => {
      let v = base;
      const p = Array.from(
        { length: 40 },
        (_, i) =>
          `${i * 8},${70 - (v = Math.max(4, Math.min(64, v + Math.sin(i * 1.7 + base) * 7)))}`,
      ).join(' ');
      return diz`<figure><svg viewBox="0 0 312 74" preserveAspectRatio="none" role="img" aria-label="${nome} na última hora"><polyline points="${p}" fill="none" stroke="${cor}" stroke-width="2.5"/></svg><figcaption>${nome}</figcaption></figure>`;
    };
    return diz`<div class="app"><h4>Painel do servidor</h4>${linha(diz('Processador'), 18 + s.processos.length * 40, '#0d4a96')}${linha(diz('Memória'), 30, '#1d8a4d')}${linha(diz('Rede'), 12, '#b3541e')}</div>`;
  },
  portainer: s =>
    diz`<div class="app"><h4>Contêineres</h4><table><tr><th>Nome</th><th>Imagem</th><th>Situação</th></tr>${s.docker.caixas.map(k => `<tr><td>${h(k.nome)}</td><td>${h(k.imagem)}</td><td class="${k.on ? 'on' : 'off'}">${k.on ? diz('Rodando') : diz('Parado')}</td></tr>`).join('')}</table></div>`,
  senhas: () =>
    diz`<div class="app"><h4>Cofre de senhas da empresa</h4><table><tr><th>Conta</th><th>Quem usa</th></tr>${[
      [diz('Banco'), diz('Financeiro')],
      [diz('Site da loja'), 'Marketing'],
      [diz('Wi-Fi do escritório'), diz('Todos')],
      [diz('Roteador'), diz('TI')],
    ]
      .map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`)
      .join(
        '',
      )}</table><p>Cofre de exemplo. O programa guarda tudo criptografado, e o servidor não consegue ler.</p></div>`,
  filmes: () =>
    diz`<div class="app"><h4>Meus vídeos</h4><div class="grade">${FOTOS.map(f => `<figure>${cena(...f.slice(1))}<figcaption>${f[0].replace('.jpg', '')}</figcaption></figure>`).join('')}</div></div>`,
  chat: s =>
    diz`<div class="app" id="papo"><h4>${h(s.modelos[0] ?? diz('Nenhum modelo'))}</h4><div id="falas" role="log"><p class="ela">Oi! Eu rodo inteiro na sua máquina. O que você quer saber?</p></div><form id="perguntar"><input name="q" aria-label="Pergunta" placeholder="O que é VRAM?" required autocomplete="off"><button class="liga">Enviar</button></form></div>`,
};

/**
 * estado(): { s, m } atuais. aoMudar(s): o acesso mudou o servidor. aoCarregar(bool): o modelo está
 * gerando.
 */
export function criarNavegador({ estado, aoMudar, aoCarregar }) {
  let vez = 0;
  let falando = false;
  let aberta = null; // o resultado da última visita, ou null na página inicial
  const vazia = (titulo, texto) => {
    $('pagina').innerHTML = `<div class="vazia"><h3>${h(titulo)}</h3><p>${h(texto)}</p></div>`;
  };

  /** Mostra de onde o notebook acessa. Só aparece nos pedidos que precisam abrir longe de casa. */
  function pintarOnde() {
    const { s, fora } = estado();
    $('onde').hidden = !fora;
    $('onde').textContent = s?.rua ? diz('Na rua, no 4G') : diz('Em casa, no Wi-Fi');
  }

  /** rua: muda o notebook de lugar antes de abrir. Sem ela, fica onde está. */
  function ir(endereco, rua) {
    vez++;
    aoCarregar(false);
    if (rua !== undefined && estado().s) aoMudar({ ...estado().s, rua });
    pintarOnde();
    const { s } = estado();
    if (!s || !endereco.trim()) return;
    $('endereco').value = endereco;
    const { s: novo, r } = visitar(s, endereco);
    aoMudar(novo);
    aberta = { de: endereco, r };
    desenhar(r);
  }

  function desenhar(r) {
    const { s, m } = estado();
    if (r.erro) return vazia(diz('Não foi possível abrir'), r.erro);
    if (r.app) {
      $('pagina').innerHTML = APPS[r.app](s, m, r);
      return;
    }
    // sandbox vazio: a página da pessoa não roda scripts nem alcança o simulador
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', '');
    f.title = diz('Página do servidor');
    f.srcdoc = r.html;
    $('pagina').replaceChildren(f);
  }

  async function conversar(q) {
    const minha = ++vez;
    const fala = (t, c) => {
      const p = document.createElement('p');
      p.className = c;
      p.textContent = t;
      $('falas').append(p);
      $('falas').scrollTop = 1e6;
      return p;
    };
    fala(q, 'eu');
    const { s, m } = estado();
    const r = perguntar(s, m, q);
    const p = fala(r.erro ?? '…', 'ela');
    if (r.erro) return;
    aoMudar(r.s);
    aoCarregar(true);
    falando = true;
    const t0 = performance.now();
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (let n = 0; n < r.texto.length;) {
      await new Promise(requestAnimationFrame);
      if (minha !== vez || !p.isConnected) {
        falando = false;
        return;
      }
      n = calmo ? r.texto.length : Math.floor(((performance.now() - t0) / 1000) * r.tps) * 4;
      p.textContent = r.texto.slice(0, n) || '…';
      $('falas').scrollTop = 1e6;
    }
    const nota = document.createElement('small');
    nota.textContent = diz`${r.tag}, ${r.tps.toLocaleString(diz('pt-BR'), { maximumFractionDigits: 1 })} tokens por segundo`;
    $('falas').append(nota);
    $('falas').scrollTop = 1e6;
    falando = false;
    aoCarregar(false);
  }

  $('barra').onsubmit = e => {
    e.preventDefault();
    ir($('endereco').value);
  };
  $('onde').onclick = () => {
    if (!falando) ir($('endereco').value, !estado().s?.rua);
  };
  $('pagina').addEventListener('submit', e => {
    e.preventDefault();
    const i = e.target.elements.q;
    const q = i.value.trim();
    if (!q) return;
    i.value = '';
    conversar(q);
  });
  $('pagina').addEventListener('click', e => {
    if (e.target.dataset.acao !== 'fotos') return;
    const s = structuredClone(estado().s);
    const { dir } = e.target.dataset;
    S.criarPasta(s, dir);
    for (const n of FOTOS.map(f => f[0])
      .filter(n => !S.existe(s, `${dir}/${n}`))
      .slice(0, 3)) {
      s.arquivos[`${dir}/${n}`] = 'JPEG';
      s.pesos[`${dir}/${n}`] = 0.0034;
    }
    aoMudar(s);
    ir($('endereco').value);
  });
  return {
    ir,
    ocupado: () => falando,
    guardar: () => ({
      aberta,
      endereco: $('endereco').value,
      // a primeira fala é a saudação, que a página refaz
      falas: [...document.querySelectorAll('#falas > :not(:first-child)')].map(e => [
        e.tagName,
        e.className,
        e.textContent,
      ]),
    }),
    /** Reabre o que estava na página sem visitar de novo: uma visita mexe no servidor. */
    repor(p) {
      $('endereco').value = p.endereco;
      ({ aberta } = p);
      pintarOnde();
      if (!aberta) return;
      const { de, r } = aberta;
      // o motivo do erro sai no idioma novo, se ainda for o mesmo erro
      desenhar(r.erro ? { erro: visitar(estado().s, de).r.erro ?? r.erro } : r);
      for (const [tag, className, textContent] of p.falas) {
        $('falas').append(Object.assign(document.createElement(tag), { className, textContent }));
      }
    },
    /** Página inicial, com o endereço do servidor pronto para abrir. */
    limpar(s) {
      vez++;
      aberta = null;
      pintarOnde();
      $('endereco').value = `http://${s.local ? 'localhost' : S.ipDe(s)}`;
      vazia(
        s.local ? diz('Navegador do Mac') : diz('Navegador do seu notebook'),
        s.local
          ? diz('Ele está na própria máquina, então localhost funciona.')
          : diz`Ele está fora do servidor, como o de qualquer visitante. O endereço do servidor é ${S.ipDe(s)}.`,
      );
    },
  };
}
