// Entrada do simulador: guarda o que a pessoa está montando e liga as telas, a cena 3D e as regras.
import { NOS } from './cluster/nos.js';
import { deOnde, guardarCluster, seguirCluster } from './cluster/partida.js';
import { usados } from './cluster/slurm.js';
import { INGLES, diz, pontoDaTroca, traduzirPagina, trocarIdioma } from './idioma.js';
import { DISTROS } from './linux/sistema/distros.js';
import { atualizar, novoLinux } from './linux/sistema/partida.js';
import { avaliar } from './regras/avaliar.js';
import { JOGOS, MODELOS, TELAS, quadros, rodar } from './regras/desempenho.js';
import {
  MAC,
  MAC_CHIPS,
  acertarMac,
  extraMac,
  maquinaMac,
  memoriaGpuMac,
  precoMac,
} from './regras/mac.js';
import { MINIGAMES, MISSOES, TRILHAS } from './regras/missoes.js';
import {
  autonomia,
  cabosDe,
  cabosQueFicam,
  consumo,
  dados,
  defeito,
  encaixe,
  energiaMes,
  espelho,
  fonteMinima,
  instalar,
  preco,
  remover,
  slotPara,
  vram,
} from './regras/montagem.js';
import {
  DOLAR,
  REGIOES,
  TAMANHOS,
  avaliarNuvem,
  custoMes,
  discoMes,
  horaDe,
  maquinaVirtual,
} from './regras/nuvem.js';
import { PECAS, peca } from './regras/pecas.js';
import { DATA_PRECOS, PRECOS } from './regras/precos.js';
import { PESO, emSilencio, silenciar, tocar } from './som.js';
import { criarCaderno } from './telas/caderno/caderno.js';
import { PAGINAS } from './telas/caderno/paginas.js';
import { CHAVE, CLUSTER, FEITOS, buscar, guardar } from './telas/memoria.js';
import { criarOficio } from './telas/oficio.js';
import { criarTerminal } from './telas/terminal.js';
import { ABAS, FICHA, FIM, NO_CADERNO, RESPOSTA, dinheiro, num, reais } from './telas/textos.js';
import { MISSOES_AWS } from './trilhas/aws.js';
import { MISSOES_CLUSTER } from './trilhas/cluster.js';
import { CONSERTOS, servidorQuebrado } from './trilhas/consertos.js';
import { MISSOES_HARDWARE } from './trilhas/hardware.js';

const $ = id => document.getElementById(id);

traduzirPagina();

const VM = { regiao: 'us', tamanho: 'p', disco: 20, horas: 24, portas: [], distro: 'ubuntu' };

const objetivos = [
  ...MISSOES,
  ...MISSOES_AWS,
  ...MISSOES_CLUSTER,
  ...MISSOES_HARDWARE,
  ...CONSERTOS,
];

const achar = id => objetivos.find(x => x.id === id);
let missao = achar('ia8');
let trilha = 'clientes';
let montagem = {};
let vm = { ...VM };
let mac = { ...MAC };
let aba = 'placa';
let mao = null;
let ocupado = false;
let visita = 0; // muda a cada troca de tela: o que ficou esperando na anterior desiste
let cena = null;
let escrita = 0;
let linux = null;
let partida = null;

// cabos: os que já foram ligados à mão, ou null se entram sozinhos. docker: o roteiro deste
// objetivo usa contêineres.
let cabos = null;
let docker = false;
let mexeuDocker = false;
const soltos = () => (cabos ? cabosDe(montagem).filter(c => !cabos.includes(c.id)) : []);
const ligados = () => cabos ?? cabosDe(montagem).map(c => c.id);
const ehMini = () => !!montagem.gabinete?.mini;

const abasDaqui = () =>
  Object.keys(ABAS).filter(
    t =>
      !ehMini() ||
      ['gabinete', 'disco', 'nobreak', 'rack', ...(montagem.ram?.fixo ? [] : ['ram'])].includes(t),
  );

const naNuvem = () => missao.trilha === 'nuvem';
const conserto = () => missao.trilha === 'conserto';

// O sistema mora no disco: trocar o disco deixa a máquina sem Linux, e pôr o mesmo de volta traz
// tudo.
const sistema = () => (linux && (naNuvem() || montagem.disco?.id === linux.disco) ? linux : null);

const retrato = () => ({
  missao: missao.id,
  linux,
  vm,
  mac,
  docker,
  cabos,
  noLinux: document.body.dataset.tela === 'linux',
  pecas: Object.fromEntries(Object.entries(montagem).map(([s, p]) => [s, p.id])),
});

const salvar = () => guardar(CHAVE, retrato());

/** Refaz a partida de um retrato, ou null. comecada: só serve se já houver algo montado. */
function carregar(d = buscar(CHAVE), comecada = true) {
  try {
    const m = achar(d.missao);
    const so = d.linux?.arquivos ? atualizar(d.linux) : null;
    const v = { ...VM, ...d.vm };
    const salvas = Object.fromEntries(
      Object.entries(d.pecas)
        .map(([s, id]) => [s, peca(id)])
        .filter(([s, p]) => p && s.startsWith(p.tipo)),
    );
    const caixa = salvas.gabinete ?? peca('gtorre');
    const eMac = acertarMac(d.mac);
    // as peças que vêm com o mini PC não são salvas uma a uma
    const pecas = m?.mac ? maquinaMac(eMac) : { gabinete: caixa, ...caixa.traz, ...salvas };
    if (!m || !TAMANHOS.some(t => t.id === v.tamanho) || !REGIOES.some(r => r.id === v.regiao)) {
      return null;
    }
    if (comecada && (m.trilha === 'nuvem' ? !so : !m.mac && Object.keys(pecas).length < 2)) {
      return null;
    }
    // estado de versão antiga precisa religar
    return {
      missao: m,
      montagem: pecas,
      linux: so,
      vm: v,
      mac: eMac,
      docker: !!(d.docker ?? m.docker),
      cabos: Array.isArray(d.cabos) ? d.cabos : null,
      noLinux: d.noLinux,
      reaberta: d.linux?.versao === 3,
    };
  } catch {
    return null;
  }
}

const guardados = () => {
  const l = buscar(CLUSTER);
  return Array.isArray(l) ? l.filter(g => g?.arquivos && Array.isArray(g.cluster?.feitas)) : [];
};

const levar = () => {
  if (missao.monta && linux?.cluster?.feitas?.includes(missao.id)) {
    guardar(CLUSTER, guardarCluster(guardados(), linux));
  }
};

const proximo = () =>
  missao.monta
    ? MISSOES_CLUSTER.find(
        x => x.segue && !linux?.cluster?.feitas?.includes(x.id) && deOnde(guardados(), x),
      )
    : null;

const feitos = () => {
  const f = buscar(FEITOS);
  return Array.isArray(f) ? f : [];
};

const deLista = ids =>
  ids.split(' ').reduce((m, id) => instalar(m, peca(id)), { gabinete: peca('gtorre') });

const VITRINE = deLista('x670e r7800x3d torre d5-64 nvme hdd hdd g5080 f1200');

function tela(nome) {
  const antes = document.body.dataset.tela;
  document.body.dataset.tela = nome;
  for (const id of ['inicio', 'opcoes', 'jogo', 'mac', 'nuvem', 'linux', 'partida', 'extra']) {
    $(id).hidden = id !== nome;
  }
  if (nome !== 'linux' && nome !== 'partida') terminal.fechar();
  if (antes === 'partida') partida?.fechar();
  if (antes === 'extra') oficio.fechar();
  if (nome === 'inicio') $('continuar').hidden = !carregar();
  mao = null;
  ocupado = false;
  visita++;
  arrumarCena();
}

function arrumarCena() {
  const nome = document.body.dataset.tela;
  const vitrine = nome === 'inicio' || nome === 'opcoes';
  if (!cena || nome === 'partida') return;
  const rack =
    nome === 'extra' ? !!missao.monta : nome === 'linux' && missao.nos?.length === NOS.length;
  cena.soltar();
  cena.local(rack ? 'rede' : naNuvem() && !vitrine);
  cena.modo(vitrine);
  cena.ligar(nome !== 'jogo' && nome !== 'extra');
  abrirMac(nome === 'mac' && macAberto);
  cena.colorir(vitrine || !!missao.tela);
  if (vitrine) {
    cena.sincronizar(
      VITRINE,
      cabosDe(VITRINE).map(c => c.id),
    );
  } else if (rack) {
    nome === 'linux' && pintarRack([], true);
  } else {
    nome !== 'extra' && cena.sincronizar(montagem, ligados());
  }
}

/** As luzes do rack seguem o cluster: ligado, desligado ou calculando. */
function pintarRack(calc = [], seco) {
  if (
    !cena ||
    document.body.dataset.tela !== 'linux' ||
    missao.nos?.length !== NOS.length ||
    (!linux?.cluster && !missao.zero)
  ) {
    return;
  }
  const cl = linux?.cluster;
  const luz = n =>
    !cl
      ? n === 'master'
        ? 'ligando'
        : 'off'
      : n === 'master' || cl.nos[n]?.on
        ? 'on'
        : cl.ww?.tentou.includes(n)
          ? 'falha'
          : 'off';
  const todas = ['master', ...NOS];
  cena.rede(
    {
      postos: ['switch', ...todas, ...todas.map(n => 'cabo-' + n)],
      luz: Object.fromEntries(todas.map(n => [n, luz(n)])),
      calc: [...calc, ...(cl ? usados(linux) : [])],
    },
    seco,
  );
}

const terminal = criarTerminal({
  aoMudar: s => {
    linux = s;
    salvar();
    levar();
    pintarRack();
  },
  aoCarregar: (v, nos) => {
    cena?.esforco(v);
    pintarRack(v && nos ? ['master', ...nos] : []);
  },
  aoDesligar: () => voltar(diz('Máquina desligada.')),
  async aoJogar() {
    const minha = visita;
    try {
      const { criarPartida } = await import('./jogos/partida.js');
      partida ??= criarPartida($('pista'));
    } catch (e) {
      console.error(e);
      return;
    }
    if (minha !== visita) return;
    tela('partida');
    cena?.esforco(true);
    partida.abrir(montagem, missao.tela);
  },
  aoConcluir() {
    if (meta().every(i => i.ok)) guardar(FEITOS, [...new Set([...feitos(), missao.id])]);
    if (!missao.monta) return;
    linux.cluster.feitas = [...new Set([...(linux.cluster.feitas ?? []), missao.id])];
    salvar();
    levar();
    const x = proximo();
    if (x) $('outro').textContent = diz`Seguir para ${x.nome}`;
  },
});

const oficio = criarOficio({
  cena: () => cena,
  foto: p => foto(p),
  fotografar: () => fotografar(),
  aoLigar(m, continua) {
    montagem = deLista(m.pecas);
    linux = m.zero
      ? null
      : continua
        ? seguirCluster(atualizar(deOnde(guardados(), m)), m)
        : servidorQuebrado(m, montagem);
    abrirLinux();
  },
  guardado(m) {
    const g = deOnde(guardados(), m);
    return (
      g && { nome: achar(g.cluster.feitas.at(-1)).nome, montado: g.cluster.feitas.includes('cl0') }
    );
  },
  aoTrocar: id => comecar(achar(id), { cabos }),
  aoFeito: m => guardar(FEITOS, [...new Set([...feitos(), m.id])]),
  aoSair(m) {
    const l = daTrilha(m.trilha);
    const prox = l.slice(l.indexOf(m) + 1).find(x => !feitos().includes(x.id));
    tela('opcoes');
    mostrarTrilha(m.trilha);
    if (prox) {
      $('missao-' + prox.id).checked = true;
      $('missao-' + prox.id)
        .closest('label')
        .scrollIntoView({ block: 'nearest' });
    }
  },
});

/** O que a máquina cumpre do objetivo. Conserto e montagem livre não têm meta de máquina. */
const meta = () =>
  naNuvem() ? avaliarNuvem(vm, missao) : missao.orcamento ? avaliar(montagem, missao) : [];

/** reaberta: a pessoa saiu e voltou, e a máquina nunca desligou. */
function abrirLinux(reaberta) {
  tela('linux');
  salvar();
  $('titulo-linux').textContent = missao.nome + (docker && !conserto() ? diz(', com Docker') : '');
  $('guia-titulo').textContent = missao.nome;
  $('mexer').textContent = missao.mac
    ? diz('Trocar de Mac')
    : missao.pecas
      ? diz('Recomeçar')
      : naNuvem()
        ? diz('Mudar a máquina')
        : diz('Mexer nas peças');
  $('fim-texto').textContent =
    (missao.fim ?? FIM[missao.trilha] ?? '') +
    (!meta().length
      ? ''
      : meta().every(i => i.ok)
        ? diz(' Objetivo cumprido.')
        : diz` A máquina ainda não atinge a meta: ${naNuvem() || missao.mac ? diz('mude a configuração') : diz('mexa nas peças')} e compare.`) +
    diz(' O terminal continua aberto para explorar.');
  $('outro').textContent = conserto() ? diz('Próximo conserto') : diz('Escolher outro objetivo');
  terminal.abrir(
    sistema(),
    naNuvem() ? maquinaVirtual(vm) : montagem,
    conserto() ? missao : { ...missao, docker },
    reaberta,
  );
}

function voltar(texto) {
  if (missao.cluster) return abrirLinux();
  if (naNuvem()) {
    tela('nuvem');
    salvar();
    return desenharNuvem();
  }
  if (missao.mac) {
    tela('mac');
    salvar();
    return desenharMac();
  }
  tela('jogo');
  salvar();
  recado(texto);
  desenhar();
}

// ---- bancada
function recado(texto, erro = false) {
  $('texto').textContent = texto;
  $('recado').classList.toggle('erro', erro);
  $('acoes').innerHTML = mao
    ? diz`<button class="liga" id="encaixar">${mao.de ? diz('Conectar') : diz('Encaixar')}</button><button id="devolver">Devolver</button>`
    : '';
}

function medidor(nome, valor, fracao, ruim) {
  return `<div class="med${ruim ? ' ruim' : ''}">${nome}<div class="valor">${valor}</div><div class="trilho"><i style="width:${Math.min(100, fracao * 100)}%"></i></div></div>`;
}

/** O terceiro medidor mostra o que decide este objetivo. */
function medidorMeta() {
  const modelo = MODELOS[missao.modelo];
  if (missao.tela) {
    const f = montagem.cpu ? quadros(montagem, JOGOS.mundo, TELAS[missao.tela]).fps : 0;
    return medidor(
      diz`Jogo em ${missao.tela}`,
      diz`${num(f)} fps, pede ${missao.fps}`,
      f / missao.fps,
    );
  }
  if (modelo) {
    const pede = modelo.arquivo + modelo.contexto;
    return medidor('VRAM', diz`${vram(montagem)} GB, pede ${num(pede, 1)}`, vram(montagem) / pede);
  }
  if (missao.raid) {
    return medidor(
      diz('Discos de dados'),
      espelho(montagem) ? diz('Dois iguais') : diz`${dados(montagem).length} de 2`,
      espelho(montagem) ? 1 : dados(montagem).length / 3,
    );
  }
  const gb = montagem.ram?.gb ?? 0;
  return missao.ram
    ? medidor(diz('Memória'), diz`${gb} GB, pede ${missao.ram}`, gb / missao.ram)
    : medidor(diz('Memória'), `${gb} GB`, gb / 64);
}

function listaCabos() {
  const linhas = cabosDe(montagem)
    .toSorted((a, b) => ligados().includes(b.id) - ligados().includes(a.id))
    .map(c =>
      ligados().includes(c.id)
        ? `<div class="posta"><b>${c.nome}</b>${cabos ? diz`<button id="tirar-cabo-${c.id}" data-soltar="${c.id}" aria-label="Soltar: ${c.nome}">Soltar</button>` : ''}</div>`
        : `<button class="peca" id="cabo-${c.id}" data-cabo="${c.id}" aria-pressed="${mao?.id === c.id}"><b>${c.nome}</b><small>${c.texto}</small></button>`,
    );
  return (
    (linhas.join('') ||
      diz('<p>Cada cabo aparece aqui quando as peças das duas pontas estiverem no lugar.</p>')) +
    (!cabos
      ? diz('<button id="cabos-mao">Ligar os cabos um a um</button>')
      : soltos().length
        ? diz('<button id="cabos-auto">Conectar todos de uma vez</button>')
        : '')
  );
}

/** Onde o preço da peça foi visto, e o que ele tem de diferente. */
function origemDoPreco({ id }) {
  const { loja, url, nota } = PRECOS[id];
  return `<p class="origem">${url ? `<a id="preco-${id}" href="${url}" target="_blank" rel="noopener">${diz`Ver preço: ${loja}`}</a>` : ''}${nota ? ` <span>${nota}</span>` : ''}</p>`;
}

function desenhar() {
  const foco = document.activeElement?.id;
  const gasto = preco(montagem);
  const fonte = montagem.fonte?.watts;
  const livre = missao.orcamento === Infinity;
  $('titulo').textContent = missao.nome;
  $('medidores').innerHTML =
    medidor(
      livre ? diz('Gasto (R$)') : diz('Orçamento (R$)'),
      livre ? num(gasto) : diz`${num(gasto)} de ${num(missao.orcamento)}`,
      gasto / missao.orcamento,
      gasto > missao.orcamento,
    ) +
    medidor(
      diz('Consumo'),
      fonte ? diz`${consumo(montagem)} de ${num(fonte)} W` : `${consumo(montagem)} W`,
      fonte ? consumo(montagem) / fonte : 0,
      fonte < fonteMinima(montagem),
    ) +
    medidorMeta();
  if (!abasDaqui().includes(aba)) aba = 'gabinete';
  $('abas').innerHTML = abasDaqui()
    .map(t => [t, ABAS[t]])
    .map(
      ([t, [nome]]) =>
        `<button role="tab" id="aba-${t}" data-aba="${t}" aria-selected="${t === aba}" class="${(t === 'cabos' && cabosDe(montagem).length && !soltos().length) || montagem[t === 'gpu' ? 'gpu1' : t] || (t === 'gpu' && montagem.gpu2) ? 'feita' : ''}">${nome}</button>`,
    )
    .join('');
  $('dica').textContent =
    aba !== 'cabos'
      ? ABAS[aba][1]
      : cabos
        ? diz(
            'Pegue um cabo da lista e leve a ponta solta até o encaixe aceso. Se esquecer algum, a máquina mostra o defeito ao ligar.',
          )
        : diz(
            'Os cabos entram sozinhos junto com as peças. Se quiser, solte todos e ligue um a um.',
          );
  const pagina = PAGINAS.find(p => p.id === NO_CADERNO[aba]);
  $('aba-caderno').hidden = !pagina;
  if (pagina) {
    $('aba-caderno').dataset.caderno = pagina.id;
    $('aba-caderno').textContent = diz`No caderno: ${pagina.t}`;
  }
  const postas = Object.entries(montagem).filter(([, p]) => p.tipo === aba);
  const repete = aba === 'gpu' || aba === 'disco';
  const serve = p => p.tipo !== 'ram' || !!p.so === ehMini();
  $('pecas').innerHTML =
    aba === 'cabos'
      ? listaCabos()
      : diz`<p class="referencia">Preços de referência, à vista, vistos em ${DATA_PRECOS}. O link mostra o de hoje.</p>` +
        postas
          .map(
            ([slot, p]) =>
              `<div class="posta">${foto(p)}<b>${p.nome}${aba === 'disco' ? (slot === 'disco' ? diz(', sistema') : diz(', dados')) : ''}</b>${p.tipo === 'gabinete' || p.fixo ? '' : diz`<button id="tirar-${slot}" data-tirar="${slot}" aria-label="Remover ${p.nome}">Remover</button>`}</div>`,
          )
          .join('') +
        PECAS.filter(p => p.tipo === aba && serve(p) && (repete || p !== montagem[aba]))
          .map(
            p =>
              `<div class="oferta"><button class="peca" id="peca-${p.id}" data-peca="${p.id}" aria-pressed="${mao === p}">${foto(p)}<b>${p.nome}</b><span class="preco">${reais(p.preco)}</span><small>${FICHA[p.tipo](p)}</small></button>${origemDoPreco(p)}</div>`,
          )
          .join('');
  $('ligar').disabled = ocupado;
  $('pronta').hidden = livre;
  fotografar();
  $('aba-' + aba).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (foco) $(foco)?.focus();
}

// As fotos das peças saem do próprio 3D, uma por vez, para não travar a lista.
const fotos = new Map();
let revelando = false;

const foto = p =>
  `<img class="foto" alt="" width="84" height="63" data-foto="${p.id}"${fotos.has(p.id) ? ` src="${fotos.get(p.id)}"` : ' hidden'}>`;

async function fotografar() {
  if (revelando) return;
  revelando = true;
  for (
    let i;
    cena &&
    ['jogo', 'extra'].includes(document.body.dataset.tela) &&
    (i = document.querySelector(':is(#pecas,#extra-lado) img[hidden]:not([data-erro])'));
  ) {
    const id = i.dataset.foto;
    try {
      fotos.set(id, fotos.get(id) ?? cena.retrato(peca(id)));
      i.src = fotos.get(id);
      i.hidden = false;
    } catch (e) {
      console.warn(e);
      i.dataset.erro = 1;
    }
    await esperar(16);
  }
  revelando = false;
}

/** O gabinete é a única peça que não vai na mão: a troca é direta. */
function trocarGabinete(p) {
  const erro = encaixe(montagem, p);
  const antes = Object.keys(montagem).length - 1;
  const virou = !!p.mini !== ehMini();
  if (mao) devolver();
  if (erro) {
    tocar('recusa');
    recado(erro, true);
    return;
  }
  tocar('encaixe', 0, PESO.gabinete);
  cena?.ligar(false);
  mudar(instalar(montagem, p));
  recado(
    p.mini
      ? diz`${p.nome} na bancada, sem a tampa. Falta só a memória e o disco.${virou && antes > 0 ? diz(' As peças da torre voltaram para a prateleira.') : ''}`
      : virou
        ? diz('Torre vazia na bancada. Aqui você escolhe cada peça.')
        : diz`${p.nome}: as peças foram junto.`,
  );
  desenhar();
}

function pegar(p) {
  if (ocupado) return;
  if (p.tipo === 'gabinete') return trocarGabinete(p);
  mao = p;
  tocar('pegar');
  cena?.ligar(false);
  if (p.de) {
    cena?.puxar(p.id);
  } else {
    cena?.segurar(p, slotPara(montagem, p));
  }
  recado(
    p.de
      ? diz`${p.nome}: leve a ponta até o encaixe aceso e clique.`
      : diz`${p.nome} na mão. Clique no encaixe aceso para instalar.`,
  );
  desenhar();
}

function devolver() {
  const cabo = mao?.de;
  mao = null;
  tocar('soltar');
  cena?.soltar();
  recado(cabo ? diz('Cabo solto de novo.') : diz('Peça de volta na prateleira.'));
  desenhar();
}

/** Troca a montagem. Os cabos de uma peça que saiu se soltam junto. */
function mudar(nova) {
  if (mao?.de) {
    mao = null;
    cena?.soltar();
  }
  if (cabos) cabos = cabosQueFicam(cabos, montagem, nova);
  montagem = nova;
  cena?.sincronizar(montagem, ligados());
  salvar();
}

function mudarCabos(novos) {
  cabos = novos;
  cena?.sincronizar(montagem, ligados());
  salvar();
}

function conectar(c) {
  mao = null;
  if (cena) {
    cena.prender();
  } else {
    tocar('cabo');
  }
  mudarCabos([...cabos, c.id]); // com o 3D, o clique soa quando o plugue chega ao fundo
  recado(
    soltos().length
      ? diz`${c.nome}: conectado.`
      : diz('Todos os cabos no lugar. Aperte Ligar para testar.'),
  );
  desenhar();
  $('pecas').querySelector('[data-cabo]')?.focus();
}

const falta = t =>
  ['rede', 'nobreak', 'rack'].includes(t)
    ? false
    : t === 'gabinete'
      ? !!missao.watts && missao.watts < 100 && !ehMini()
      : t === 'gpu'
        ? (missao.modelo || missao.tela) && !vram(montagem)
        : t === 'disco'
          ? !montagem.disco || (missao.raid && dados(montagem).length < 2)
          : t === 'cabos'
            ? soltos().length > 0
            : !montagem[t];

function encaixar() {
  if (!mao) return;
  if (mao.de) return conectar(mao);
  const p = mao;
  const erro = encaixe(montagem, p);
  mao = null;
  if (erro) {
    tocar('recusa');
    cena?.recusar();
    recado(erro, true);
    return desenhar();
  }
  tocar('encaixe', 0.2, PESO[p.tipo]); // o tempo de a peça chegar ao lugar
  const antes = Object.keys(montagem).length;
  const slot = slotPara(montagem, p);
  const trocou = !!montagem[slot];
  mudar(instalar(montagem, p));
  const cairam = trocou && Object.keys(montagem).length < antes;
  recado(
    cairam
      ? diz`${p.nome} no lugar. O que estava montado em cima da peça antiga voltou para a prateleira.`
      : slot === 'disco'
        ? diz('Disco do sistema no lugar. É dele que o Linux vai carregar.')
        : p.tipo === 'disco'
          ? diz('Disco de dados na gaveta da frente.')
          : ABAS[p.tipo][2] +
            (p.tipo !== 'fonte'
              ? ''
              : cabos
                ? diz(' Agora dá para puxar os cabos dela.')
                : diz(' Os cabos já foram para a placa-mãe e as outras peças.')),
  );
  const proxima = abasDaqui().find(falta);
  if (proxima === 'cabos') recado(diz('Peças no lugar. Agora ligue os cabos, um a um.'));
  if (proxima) {
    aba = proxima;
  } else {
    recado(diz('Tudo no lugar. Aperte Ligar para testar.'));
  }
  desenhar();
}

function tirar(slot) {
  const antes = Object.keys(montagem).length;
  tocar('soltar');
  cena?.ligar(false);
  mudar(remover(montagem, slot));
  recado(
    antes - Object.keys(montagem).length > 1
      ? diz('Peça removida, junto com o que estava montado em cima dela.')
      : diz('Peça removida.'),
  );
  desenhar();
}

const esperar = ms => new Promise(r => setTimeout(r, ms));

async function ligar() {
  if (ocupado) return;
  if (mao) devolver();
  const minha = visita;
  const d = defeito(montagem, cabos);
  tocar('botao');
  if (d) {
    if (d.slot === 'ram' && montagem.fonte && montagem.placa) tocar('semMemoria', 0.2);
    // Com energia e placa-mãe, a máquina chega a acender antes de cair.
    if (montagem.fonte && montagem.placa && !d.morta) {
      ocupado = true;
      desenhar();
      cena?.ligar(true);
      recado(diz('Ligando…'));
      await esperar(1300);
      if (minha !== visita) return;
      cena?.ligar(false);
      ocupado = false;
    }
    aba = d.slot.replace(/\d/, '');
    recado(d.texto, true);
    return desenhar();
  }
  ocupado = true;
  desenhar();
  cena?.ligar(true);
  tocar('bipe', 1);
  recado(diz('Ligando… memória e discos reconhecidos.'));
  await esperar(1800);
  if (minha !== visita) return;
  ocupado = false;
  recado(diz('Máquina ligada.'));
  desenhar();
  mostrarResultado();
}

const itensDe = lista =>
  lista.map(x => `<li class="${x.ok ? '' : 'nao'}">${x.texto}</li>`).join('');

const barra = (nome, parte, valor, nota) =>
  `<div class="barra"><span>${nome}</span><div class="trilho"><i style="width:${parte * 100}%"></i></div><span class="valor">${valor}</span><small>${nota}</small></div>`;

function barrasJogos() {
  return Object.values(JOGOS)
    .map(j => {
      const r = Object.entries(TELAS).map(([t, x]) => [t, quadros(montagem, j, x)]);
      const topo = Math.max(...r.map(([, q]) => q.fps));
      return (
        `<h3>${j.nome}</h3>` +
        r
          .map(([t, q]) =>
            barra(
              t,
              q.fps / topo,
              `${num(q.fps)} fps`,
              diz`quem segura é ${q.limite === 'processador' ? diz('o processador') : diz('a ') + q.limite}`,
            ),
          )
          .join('')
      );
    })
    .join('');
}

function barrasIA() {
  const testes = Object.values(MODELOS).map(m => [m, rodar(montagem, m)]);
  const topo = Math.max(...testes.map(([, r]) => r.tps), 1);
  return (
    diz('<h3>Modelos de IA nesta máquina</h3>') +
    testes
      .map(([m, r]) =>
        barra(
          m.nome,
          r.tps / topo,
          r.tps ? num(r.tps, r.tps < 10 ? 1 : 0) + ' tok/s' : diz('não roda'),
          r.onde + (r.tps ? diz`, carrega em ${num(Math.max(1, r.carga))} s` : ''),
        ),
      )
      .join('')
  );
}

function mostrarResultado() {
  const itens = avaliar(montagem, missao);
  const livre = missao.trilha === 'livre';
  const jogos = missao.tela || livre;
  const ia = missao.modelo || livre;
  if (!livre && itens.every(i => i.ok)) tocar('vitoria');
  $('veredito').textContent = livre
    ? diz('Máquina ligada')
    : itens.every(i => i.ok)
      ? missao.cliente
        ? diz`${missao.cliente} aprovou a máquina`
        : diz('Objetivo cumprido')
      : diz('Ligou, mas ainda não cumpre o objetivo');
  $('itens').innerHTML = itensDe(itens);
  $('barras').innerHTML = (jogos ? barrasJogos() : '') + (ia ? barrasIA() : '');
  const alvo = missao.modelo && rodar(montagem, MODELOS[missao.modelo]);
  $('fala').hidden = !alvo?.tps;
  $('nota').textContent =
    diz`Ligada o mês inteiro, esta máquina gasta uns ${reais(energiaMes(montagem))} de luz.` +
    (montagem.nobreak
      ? diz` Se a luz cair, o nobreak segura uns ${num(autonomia(montagem))} minutos com ela trabalhando.`
      : '') +
    (jogos ? diz(' Os quadros por segundo são estimativas, com a RTX 3060 como referência.') : '') +
    (ia
      ? diz(
          ' A velocidade da IA é estimada: banda da memória × 60% ÷ tamanho do modelo, em Q4 com 8 mil tokens de contexto.',
        )
      : '') +
    (alvo?.tps ? diz(' A resposta acima é um texto pronto, escrito no ritmo calculado.') : '') +
    diz` Os preços são de referência, vistos em lojas em ${DATA_PRECOS}.`;
  $('ir-linux').textContent = sistema() ? diz('Abrir o terminal') : diz('Instalar o Linux');
  $('resultado').showModal();
  $('resultado').scrollTop = 0;
  if (alvo?.tps) {
    $('ritmo').textContent =
      diz`${MODELOS[missao.modelo].nome} respondendo a ${num(alvo.tps, 1)} tokens/s`;
    escrever(alvo.tps);
  }
}

// Um token tem uns 4 caracteres. O texto sai na velocidade calculada para a máquina.
function escrever(tps) {
  const vez = ++escrita;
  const t0 = performance.now();
  const passo = t => {
    if (vez !== escrita || !$('resultado').open) return;
    const n = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? RESPOSTA.length
      : Math.floor(((t - t0) / 1000) * tps) * 4;
    $('resposta').textContent = RESPOSTA.slice(0, Math.max(0, n));
    if (n < RESPOSTA.length) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// ---- nuvem
const opcao = (nome, id, titulo, nota, preco) =>
  `<label class="op"><input type="radio" name="${nome}" value="${id}"><b>${titulo}</b><small class="custo">${preco}</small><small>${nota}</small></label>`;

$('vm-regiao').insertAdjacentHTML(
  'beforeend',
  REGIOES.map(r => opcao('regiao', r.id, r.nome, diz`${r.ms} ms até o Brasil`, '')).join(''),
);

$('vm-tamanho').insertAdjacentHTML(
  'beforeend',
  TAMANHOS.map(t =>
    opcao(
      'tamanho',
      t.id,
      t.nome,
      `${t.nucleos} vCPUs, ${t.gb} GB${t.gpu ? diz`, ${t.gpu.vram} GB de VRAM` : ''}`,
      '',
    ),
  ).join(''),
);

$('painel').insertAdjacentHTML(
  'beforeend',
  diz`<p class="referencia">Preços de tabela da <a href="https://aws.amazon.com/ec2/pricing/on-demand/" target="_blank" rel="noopener">AWS</a> em ${DATA_PRECOS}, com o dólar a ${dinheiro(DOLAR)} e sem impostos. A A100 é do <a href="https://cloud.google.com/products/compute/pricing/accelerator-optimized" target="_blank" rel="noopener">Google Cloud</a>, e fora dos Estados Unidos o preço dela é estimado.</p>`,
);

$('vm-portas').innerHTML = [
  [22, 'SSH (22)'],
  [80, 'HTTP (80)'],
  [443, 'HTTPS (443)'],
]
  .map(([p, n]) => `<label><input type="checkbox" name="portas" value="${p}">${n}</label>`)
  .join('');

$('vm-distro').innerHTML = Object.entries(DISTROS)
  .map(([id, d]) => `<option value="${id}">${d.nome}</option>`)
  .join('');

function desenharNuvem() {
  const f = $('painel').elements;
  const t = TAMANHOS.find(x => x.id === vm.tamanho);
  const r = REGIOES.find(x => x.id === vm.regiao);
  f.regiao.value = vm.regiao;
  f.tamanho.value = vm.tamanho;
  // cada região tem o seu preço por tamanho, então os dois lados mudam juntos
  const custo = (c, hora) => {
    c.closest('label').querySelector('.custo').textContent = `${dinheiro(hora)}/h`;
  };
  REGIOES.forEach((x, i) => custo(f.regiao[i], horaDe(t, x)));
  TAMANHOS.forEach((x, i) => custo(f.tamanho[i], horaDe(x, r)));
  f.horas.value = vm.horas;
  f.disco.min = linux?.distro === vm.distro ? linux.discoGB : 10;
  f.disco.value = vm.disco;
  f.distro.value = vm.distro;
  for (const c of f.portas) c.checked = vm.portas.includes(+c.value);
  $('titulo-nuvem').textContent = missao.nome;
  $('vm-disco-v').textContent = `${vm.disco} GB`;
  $('vm-horas-v').textContent = diz`${vm.horas} h por dia`;
  $('conta-valor').textContent = diz`${reais(custoMes(vm))} por mês`;
  $('conta-texto').textContent =
    diz`${dinheiro(horaDe(t, r))} por hora ligada, mais ${reais(discoMes(vm))} do disco, que é cobrado mesmo com a máquina desligada.`;
  $('conta-itens').innerHTML = itensDe(avaliarNuvem(vm, missao));
  $('criar-vm').textContent = !linux
    ? diz('Criar máquina')
    : linux.distro === vm.distro
      ? diz('Ligar')
      : diz('Recriar do zero');
}

$('painel').oninput = () => {
  const d = new FormData($('painel'));
  vm = {
    regiao: d.get('regiao'),
    tamanho: d.get('tamanho'),
    disco: +d.get('disco'),
    horas: +d.get('horas'),
    portas: d.getAll('portas').map(Number),
    distro: d.get('distro'),
  };
  desenharNuvem();
};

$('painel').onsubmit = e => e.preventDefault();

$('criar-vm').onclick = () => {
  const r = REGIOES.find(x => x.id === vm.regiao);
  if (linux?.distro !== vm.distro) {
    linux = novoLinux(
      { usuario: vm.distro, host: 'nuvem', disco: 'vm', distro: vm.distro, vm: true },
      maquinaVirtual(vm),
    );
  }
  linux = { ...linux, grupo: vm.portas, regiao: r.nome, ms: r.ms, discoGB: vm.disco };
  abrirLinux();
};

// ---- loja do Mac mini
const tamanhoSsd = v => (v < 1000 ? v + ' GB' : v / 1000 + ' TB');
const mais = n => (n ? '+ ' + reais(n) : diz('incluído'));

const escolhasMac = (nome, titulo, lista) =>
  `<fieldset><legend>${titulo}</legend><div class="${nome === 'chip' ? '' : 'pares'}">${lista.map(x => opcao(nome, ...x)).join('')}</div></fieldset>`;

let macAberto = false;

function abrirMac(v) {
  macAberto = v;
  cena?.abrirMac(v);
  $('por-dentro').textContent = v ? diz('Fechar o Mac') : diz('Ver por dentro');
}

function desenharMac() {
  const k = MAC_CHIPS.find(x => x.id === mac.chip);
  const foco = document.activeElement?.name && [
    document.activeElement.name,
    document.activeElement.value,
  ];
  const ia = missao.modelo && MODELOS[missao.modelo];
  const r = ia && rodar(montagem, ia);
  $('titulo-mac').textContent = missao.nome;
  $('mac-escolhas').innerHTML =
    escolhasMac(
      'chip',
      'Chip',
      MAC_CHIPS.map(x => [
        x.id,
        x.nome,
        diz`${x.nucleos} núcleos de CPU, ${x.gpu} de GPU. ${x.para}`,
        diz`desde ${reais(x.preco)}`,
      ]),
    ) +
    escolhasMac(
      'gb',
      diz('Memória unificada'),
      k.mems.map(v => [
        v,
        `${v} GB`,
        diz`${k.banda(v)} GB/s, uns ${num(memoriaGpuMac(v))} GB para a GPU`,
        mais(extraMac.gb(k, v)),
      ]),
    ) +
    escolhasMac(
      'ssd',
      diz('Armazenamento'),
      k.ssds.map(v => [
        v,
        tamanhoSsd(v),
        diz`sobram uns ${num(v * 0.92 - 20)} GB para você`,
        mais(extraMac.ssd(k, v)),
      ]),
    ) +
    escolhasMac('rede', diz('Rede'), [
      [2.5, '2,5 Gb/s', diz('mais que o roteador da maioria das casas'), mais(0)],
      [10, '10 Gb/s', diz('para quem tem um servidor de arquivos'), mais(extraMac.rede(10))],
    ]) +
    diz`<p class="referencia">O preço de partida de cada chip é o da <a href="https://www.apple.com/br/shop/buy-mac/mac-mini" target="_blank" rel="noopener">loja da Apple</a> em ${DATA_PRECOS}. O que cada opção acrescenta é estimativa.</p>`;
  for (const [n, v] of Object.entries(mac)) $('loja-mac').elements[n].value = v;
  if (foco) {
    $('loja-mac')
      .querySelector(`[name="${foco[0]}"][value="${foco[1]}"]`)
      ?.focus({ preventScroll: true });
  }
  $('mac-preco').textContent = reais(precoMac(mac));
  $('mac-texto').textContent =
    diz`${k.nome}, ${mac.gb} GB e ${tamanhoSsd(mac.ssd)}. ` +
    (ia
      ? r.tps
        ? diz`O ${ia.nome} responde a uns ${num(r.tps, r.tps < 10 ? 1 : 0)} tokens por segundo.`
        : diz`O ${ia.nome} não cabe: ele pede ${num(ia.arquivo + ia.contexto, 1)} GB, e a GPU só pode usar uns ${num(memoriaGpuMac(mac.gb))}.`
      : diz`O Docker Desktop pode usar até ${mac.gb / 2} GB, metade da memória.`);
  $('mac-itens').innerHTML = itensDe(avaliar(montagem, missao));
  $('comprar').textContent = sistema() ? diz('Ligar') : diz('Escolher este Mac');
}

$('loja-mac').onsubmit = e => e.preventDefault();

$('loja-mac').onchange = () => {
  const d = new FormData($('loja-mac'));
  mac = acertarMac(Object.fromEntries(d));
  montagem = maquinaMac(mac);
  cena?.sincronizar(montagem, []);
  salvar();
  desenharMac();
};

$('por-dentro').onclick = () => abrirMac(!macAberto);
$('comprar').onclick = () => abrirLinux();

// ---- trilhas
const daTrilha = t =>
  objetivos.filter(
    m =>
      m.trilha === t &&
      (t !== 'conserto' ||
        !$('op-filtro').value ||
        ($('op-filtro').value === 'aws'
          ? m.aws
          : $('op-filtro').value === 'cluster'
            ? m.cluster
            : $('op-filtro').value === (m.docker ? 'com' : 'sem'))),
  );

/** Sem uma escolha da pessoa, vale o modo mais comum do objetivo marcado. */
const sugerirDocker = m => {
  if (!mexeuDocker) $('op-docker').value = m.docker ? 'com' : 'sem';
};

const escolhas = m => ({
  // quem escolhe o jeito do cliente é o pedido, não o menu
  docker: m.cliente ? !!m.docker : m.docker !== undefined && $('op-docker').value === 'com',
  cabos: $('op-cabos').value === 'mao' ? [] : null,
});

function mostrarTrilha(t) {
  trilha = t;
  $('modo-cabos').hidden = ['mini', 'nuvem', 'aws', 'hardware', 'conserto'].includes(t);
  $('modo-docker').hidden = [
    'clientes',
    'mini',
    'jogos',
    'aws',
    'cluster',
    'hardware',
    'conserto',
  ].includes(t);
  $('modo-filtro').hidden = t !== 'conserto';
  const lista = daTrilha(t);
  const prontos = feitos();
  const marcado = lista.includes(missao)
    ? missao
    : (lista.find(m => !prontos.includes(m.id)) ?? lista[0]);
  const noGrupo = MINIGAMES.includes(t);
  const botao = (id, nome, vai, ativa) =>
    `<button type="button" role="tab" id="trilha-${id}" data-trilha="${vai}" aria-selected="${ativa}">${nome}</button>`;
  const botoes = ids => ids.map(id => botao(id, TRILHAS[id][0], id, id === t)).join('');
  $('trilhas').innerHTML =
    botao('minigames', 'Minigames', noGrupo ? t : MINIGAMES[0], noGrupo) +
    botoes(Object.keys(TRILHAS).filter(id => !MINIGAMES.includes(id)));
  $('minigames').innerHTML = botoes(MINIGAMES);
  $('minigames').hidden = !noGrupo;
  const todos = objetivos.filter(m => m.trilha === t);
  const ja = todos.filter(m => prontos.includes(m.id)).length;
  $('trilha-texto').textContent =
    TRILHAS[t][1] + (ja ? diz` Você já fez ${ja} de ${todos.length}.` : '');
  const lado = m =>
    (m.nivel &&
      m.nivel +
        (m.docker
          ? diz(', com Docker')
          : m.aws && t === 'conserto'
            ? diz(', com AWS')
            : m.cluster && t === 'conserto'
              ? ', cluster'
              : '')) ??
    (m.mes ? diz`até ${reais(m.mes)} por mês` : diz`até ${reais(m.orcamento)}`);
  const alvo = m =>
    m.ensina
      ? diz` Você aprende: ${m.ensina.nome}.`
      : m.modelo
        ? diz` Meta: ${MODELOS[m.modelo].nome} a ${m.tps} tokens por segundo.`
        : m.tela
          ? diz` Meta: ${m.fps} quadros por segundo em ${m.tela}.`
          : '';
  $('missoes').innerHTML = lista
    .map(
      m =>
        `<label class="missao"><input type="radio" name="missao" id="missao-${m.id}" value="${m.id}"${m === marcado ? ' checked' : ''}><b class="${prontos.includes(m.id) ? 'feita' : ''}">${m.nome}</b><span class="preco">${lado(m)}</span><span>${m.resumo}${alvo(m)}</span></label>`,
    )
    .join('');
  $('missoes').scrollTop = 0;
  sugerirDocker(marcado);
  const b = $('missao-' + marcado.id).closest('label');
  if (b.offsetTop + b.offsetHeight > $('missoes').clientHeight) {
    b.scrollIntoView({ block: 'nearest' });
  }
}

function comecar(m, d = {}) {
  missao = m;
  docker = !!d.docker;
  cabos = d.cabos ?? null;
  montagem = d.montagem ?? {};
  linux = d.linux ?? null;
  vm = d.vm ?? { ...VM };
  mac = d.mac ?? { ...MAC };
  if (m.quiz || m.caso || (m.monta && !linux?.cluster)) {
    tela('extra');
    return oficio.abrir(m, !!cabos);
  }
  if (m.pecas) {
    montagem = deLista(m.pecas);
    linux ??= servidorQuebrado(m, montagem);
    return abrirLinux(d.reaberta);
  }
  if (missao.mac) {
    montagem = maquinaMac(mac);
    tela('mac');
    $('loja-mac').scrollTop = 0;
    salvar();
    return desenharMac();
  }
  if (naNuvem()) {
    tela('nuvem');
    $('painel').scrollTop = 0;
    if (linux) salvar();
    return desenharNuvem();
  }
  montagem = { gabinete: peca('gtorre'), ...montagem };
  aba = abasDaqui().find(falta) ?? 'gabinete';
  tela('jogo');
  salvar();
  recado(
    (Object.keys(montagem).length > 1
      ? diz('Montagem de volta como você deixou.')
      : missao.cliente
        ? missao.resumo
        : missao.watts
          ? diz('Este objetivo pede pouca energia. Troque a torre por um mini PC na aba Gabinete.')
          : diz('O gabinete está aberto e vazio.')) +
      diz(' Escolha uma peça da lista. Arraste a bancada para girar.'),
  );
  desenhar();
}

$('simular').onclick = () => {
  tela('opcoes');
  mostrarTrilha(TRILHAS[missao.trilha] && carregar() ? missao.trilha : trilha);
  $('trilha-' + trilha).focus();
};

function continuar(d) {
  comecar(d.missao, d);
  if (d.noLinux && !missao.pecas && (naNuvem() || missao.mac || !defeito(montagem, cabos))) {
    abrirLinux(d.reaberta);
  }
}

$('continuar').onclick = () => {
  const d = carregar();
  if (d) continuar(d);
};

$('trilhas').onclick = $('minigames').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    mostrarTrilha(b.dataset.trilha);
    $('trilha-' + trilha).focus();
  }
};

$('voltar').onclick = () => tela('inicio');
$('livre').onclick = () => comecar(achar('livre'), escolhas(achar('livre')));
$('missoes').onchange = e => sugerirDocker(achar(e.target.value));

$('op-docker').onchange = () => {
  mexeuDocker = true;
};

$('op-filtro').onchange = () => mostrarTrilha('conserto');

$('escolha').onsubmit = e => {
  e.preventDefault();
  const m = achar(new FormData(e.target).get('missao'));
  comecar(m, m.trilha === 'conserto' ? {} : escolhas(m));
};

for (const id of ['sair', 'sair-linux', 'sair-nuvem', 'sair-mac', 'sair-extra']) {
  $(id).onclick = () => tela('inicio');
}

$('ligar').onclick = ligar;

$('abas').onclick = e => {
  const t = e.target.closest('[data-aba]');
  if (t) {
    aba = t.dataset.aba;
    desenhar();
    $('loja').scrollTop = 0;
  }
};

$('pecas').onclick = e => {
  const b = e.target.closest('button');
  if (!b || ocupado) return;
  if (b.dataset.tirar) return tirar(b.dataset.tirar);
  if (b.id === 'cabos-mao') {
    tocar('soltar');
    mudarCabos([]);
    recado(diz('Cabos soltos. Comece pelo maior, o de 24 pinos.'));
    desenhar();
    $('loja').scrollTop = 0;
    return;
  }
  if (b.id === 'cabos-auto') {
    if (mao) devolver();
    tocar('cabo');
    mudarCabos(null);
    recado(diz('Todos os cabos no lugar. Aperte Ligar para testar.'));
    return desenhar();
  }
  if (b.dataset.soltar) {
    if (mao) devolver();
    tocar('soltar');
    cena?.ligar(false);
    mudarCabos(cabos.filter(id => id !== b.dataset.soltar));
    recado(diz('Cabo solto.'));
    return desenhar();
  }
  const p = b.dataset.cabo
    ? mao?.id === b.dataset.cabo
      ? mao
      : cabosDe(montagem).find(c => c.id === b.dataset.cabo)
    : peca(b.dataset.peca);
  if (mao === p) {
    devolver();
  } else {
    pegar(p);
  }
};

$('pronta').onclick = () => {
  if (ocupado) return;
  mao = null;
  tocar('encaixe', 0.2, 1);
  cena?.soltar();
  mudar(deLista(missao.pronta));
  if (soltos().length) aba = 'cabos';
  recado(
    diz('Uma das montagens que cumprem o objetivo. ') +
      (soltos().length
        ? diz('Agora ligue os cabos, um a um.')
        : diz('Clique em cada peça para ver por que ela está aí, ou aperte Ligar.')),
  );
  desenhar();
};

$('acoes').onclick = e => {
  if (e.target.id === 'encaixar') encaixar();
  if (e.target.id === 'devolver') devolver();
};

$('ajustar').onclick = () => $('resultado').close();

$('ir-linux').onclick = () => {
  $('resultado').close();
  abrirLinux();
};

$('mexer').onclick = () =>
  missao.mac
    ? voltar()
    : missao.pecas
      ? comecar(missao)
      : voltar(
          diz('Máquina desligada para mexer nas peças. O sistema continua guardado no disco.'),
        );

$('outro').onclick = () => {
  const x = proximo();
  if (x) return comecar(x);
  const l = daTrilha(missao.trilha);
  const m = l[l.indexOf(missao) + 1];
  if (conserto() && m) return comecar(m);
  tela('opcoes');
  mostrarTrilha(TRILHAS[missao.trilha] ? missao.trilha : trilha);
  if (m) $('missao-' + m.id).checked = true;
};

$('sair-partida').onclick = () => {
  cena?.esforco(false);
  tela('linux');
  terminal.voltar();
};

addEventListener('keydown', e => {
  if (e.key === 'Escape' && mao && !$('caderno').open) devolver();
});

const caderno = criarCaderno($('caderno'));

addEventListener('click', e => {
  const b = e.target.closest('[data-caderno]');
  if (b) caderno.abrir(b.dataset.caderno);
});

$('continuar').hidden = !carregar();

// ---- idioma
const ROLAM = ['loja', 'loja-mac', 'painel', 'extra-lado', 'guia'];

/** Troca o idioma no meio da partida. A página recarrega e volta para a mesma tela. */
async function trocarNaPartida(botao) {
  const nome = document.body.dataset.tela;
  botao.disabled = true;
  // o comando ou a peça a caminho termina antes, para nada se perder
  while (ocupado || terminal.ocupado() || oficio.ocupado()) await esperar(100);
  botao.disabled = false;
  if (document.body.dataset.tela !== nome) return;
  trocarIdioma({
    tela: nome,
    aba,
    mao: mao?.id,
    macAberto,
    rolagem: ROLAM.map(id => $(id).scrollTop),
    partida: retrato(),
    extra: nome === 'extra' ? oficio.guardar() : null,
    terminal: nome === 'linux' ? terminal.guardar() : null,
  });
}

function voltarDaTroca(ponto) {
  const d = carregar(ponto.partida, false);
  if (!d) return;
  if (ponto.tela === 'extra') {
    comecar(d.missao, { cabos: d.cabos });
    oficio.repor(ponto.extra);
  } else {
    continuar(d);
  }
  if (ponto.terminal) terminal.repor(ponto.terminal);
  if (ponto.macAberto) abrirMac(true);
  if (ponto.tela === 'jogo' && abasDaqui().includes(ponto.aba)) {
    ({ aba } = ponto);
    const p = peca(ponto.mao) ?? cabosDe(montagem).find(c => c.id === ponto.mao);
    if (p) {
      pegar(p);
    } else {
      desenhar();
    }
  }
  ROLAM.forEach((id, i) => {
    $(id).scrollTop = ponto.rolagem[i];
  });
}

const LINGUA = INGLES ? ['pt-BR', 'PT', 'Português'] : ['en', 'EN', 'English']; // a outra
$('idioma').lang = LINGUA[0];
$('idioma').onclick = () => trocarIdioma();

// o botão de som fica ao lado do caderno em todas as telas, e no rodapé dos jogos
const SOM = diz(
  '<button type="button" class="som" aria-label="Som"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="ondas" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="corte" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>',
);

for (const b of document.querySelectorAll('.ver-caderno')) b.insertAdjacentHTML('afterend', SOM);
$('sair-partida').insertAdjacentHTML('beforebegin', SOM);

// o de idioma vem depois do som. No terminal do celular o topo não tem espaço, e ele vai para o guia
const IDIOMA = `<button type="button" class="idioma" lang="${LINGUA[0]}" aria-label="${LINGUA[2]}" title="${LINGUA[2]}">${LINGUA[1]}</button>`;
for (const b of document.querySelectorAll('.topo .som')) b.insertAdjacentHTML('afterend', IDIOMA);
$('guia-titulo').insertAdjacentHTML('beforebegin', IDIOMA);

addEventListener('click', e => {
  const b = e.target.closest('.idioma');
  if (b) trocarNaPartida(b);
});

function pintarSom() {
  for (const b of document.querySelectorAll('.som')) {
    b.setAttribute('aria-pressed', !emSilencio());
    b.title = emSilencio() ? diz('Ligar o som') : diz('Silenciar');
  }
}

addEventListener('click', e => {
  if (!e.target.closest('.som')) return;
  silenciar(!emSilencio());
  pintarSom();
  tocar('certo');
});

pintarSom();

const ponto = pontoDaTroca();
if (ponto) voltarDaTroca(ponto);
document.documentElement.classList.remove('traduzindo');

// Tudo funciona pelos botões mesmo se o 3D falhar.
try {
  await Promise.race([
    Promise.all([
      document.fonts.load('700 40px "Saira Semi Condensed"'),
      document.fonts.load('600 40px "Saira Semi Condensed"'),
    ]),
    esperar(2500),
  ]).catch(() => {});
  const { criarCena } = await import('./cena/cena.js');
  cena = criarCena($('cena'), {
    aoEncaixar: () => (document.body.dataset.tela === 'extra' ? oficio.encaixar() : encaixar()),
    aoTocarPeca: slot => {
      if (document.body.dataset.tela === 'extra') return oficio.tocar(slot);
      if (document.body.dataset.tela !== 'jogo') return;
      aba = slot.replace(/\d/, '');
      desenhar();
    },
  });
  arrumarCena();
  if (mao) pegar(mao); // já estava na mão antes de o 3D abrir
  if (document.body.dataset.tela === 'extra') oficio.redesenhar();
  $('aviso3d').hidden = true;
} catch (e) {
  console.error(e);
  $('aviso3d').textContent = diz(
    'Este navegador não conseguiu abrir o 3D. Você ainda pode montar pelos botões.',
  );
}
