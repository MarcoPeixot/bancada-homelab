// As telas que não são a bancada nem o terminal: montar o rack do cluster e a trilha Hardware.
import { MACS, MAQUINAS } from '../cluster/nos.js';
import { diz } from '../idioma.js';
import { cabosDe } from '../regras/montagem.js';
import { tocar } from '../som.js';
import { PASSA, alvos, mexer, montar, pergunta, sortear } from '../trilhas/hardware.js';

const $ = id => document.getElementById(id);
const num = n => n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: 0 });
const esperar = ms => new Promise(r => setTimeout(r, ms));
const IP = n => (n === 'master' ? '10.10.10.1' : `10.10.10.${10 + +n[1]}`);

const ITENS = [
  {
    id: 'switch',
    nome: diz('Switch de 8 portas'),
    texto: diz('Junta todas as máquinas na mesma rede. 1 Gb/s por porta.'),
  },
  ...MAQUINAS.map(n => ({
    id: n,
    nome: `Mini PC ${n}`,
    texto:
      n === 'master'
        ? diz('O único com sistema no disco. Ele manda, e entrega o sistema aos outros.')
        : diz`Worker sem disco. Vai receber o endereço ${IP(n)}.`,
  })),
  ...MAQUINAS.map((n, i) => ({
    id: 'cabo-' + n,
    cabo: true,
    nome: diz`Cabo de rede do ${n}`,
    texto: diz`Porta ${i + 1} do switch até o ${n}.`,
  })),
];

const TODOS = ITENS.map(x => x.id);

/**
 * cena(): o 3D, ou null. foto(p): a imagem de uma peça. aoLigar(missao): vai para o terminal.
 * aoTrocar(id): começa outro objetivo. guardado(missao): o cluster de onde ele pode continuar, ou
 * null. aoFeito(missao): cumprido. aoSair(): volta à lista.
 */
export function criarOficio({
  cena,
  foto,
  fotografar,
  aoLigar,
  aoTrocar,
  guardado,
  aoFeito,
  aoSair,
}) {
  let missao = null;
  let r = null;
  let vez = 0;
  const botao = (acao, texto, liga, extra = '') =>
    `<button${liga ? ' class="liga"' : ''} data-faz="${acao}" ${extra}>${texto}</button>`;
  function fala(texto, { erro = false, botoes = '' } = {}) {
    $('extra-texto').textContent = texto;
    $('extra-acoes').innerHTML = botoes;
    $('extra-fala').classList.toggle('erro', erro);
  }
  function lado(html) {
    const f =
      document.activeElement?.closest?.('#extra-lado') && document.activeElement.dataset.faz;
    const y = $('extra-lado').scrollTop;
    $('extra-lado').innerHTML = html;
    $('extra-lado').scrollTop = y;
    if (f) $('extra-lado').querySelector(`[data-faz="${f}"]`)?.focus({ preventScroll: true });
  }

  // ---- o rack
  const pcs = () => MAQUINAS.filter(n => r.postos.includes(n)).length;
  const completo = () => TODOS.every(id => r.postos.includes(id));
  function verRack() {
    cena()?.rede({ postos: r.postos, mao: r.mao, luz: r.luz });
  }
  function desenharRack() {
    verRack();
    const faltam = ITENS.filter(x => !r.postos.includes(x.id));
    const item = x =>
      `<button class="peca" data-faz="pega:${x.id}" aria-pressed="${r.mao === x.id}"><b>${x.nome}</b><small>${x.texto}</small></button>`;
    if (r.meu) {
      lado(
        diz`<h3>Seu cluster está aqui</h3><p>É o mesmo que você deixou no fim de ${r.meu.nome}, com os programas e os arquivos. Os cinco mini PCs já ligam sozinhos.</p>${botao('continua', diz('Continuar com o meu cluster'), true)}<p>Prefere treinar em outra máquina? ${r.meu.montado ? diz('A base pronta não mexe no cluster que você montou.') : diz('Quando você terminar, a base nova fica no lugar desta.')}</p>${botao('base', diz('Começar com uma base pronta'))}`,
      );
    } else if (completo() && missao.zero) {
      lado(diz`<h3>Preparar os workers</h3><p>Todo mini PC veio com um Ubuntu antigo no disco. Entre na BIOS de cada worker, mande ligar pela rede e anote o MAC, o número de fábrica da placa de rede.</p>
      ${MAQUINAS.slice(1)
        .map(n =>
          r.bios.includes(n)
            ? `<div class="posta"><b>${n}</b><span>${MACS[n]}</span></div>`
            : botao('bios:' + n, diz`Abrir a BIOS do ${n}`, r.bios.length === +n[1] - 1),
        )
        .join('')}
      ${r.bios.length === 4 ? botao('terminal', diz('Ligar o master com o pendrive'), true) : r.bios.length ? botao('bios:todos', diz('Fazer o mesmo nos outros')) : ''}`);
    } else if (completo()) {
      lado(diz`<h3>Hora de ligar</h3><p>Cada worker acorda sem sistema nenhum e pergunta na rede quem pode dar um a ele. Isso se chama PXE. A ordem importa.</p>
      ${r.luz.c4 === 'on' ? '' : botao('master', diz('Ligar o master'), !r.luz.master, r.ocupado || r.luz.master === 'on' ? 'disabled' : '') + botao('workers', diz('Ligar os workers'), r.luz.master === 'on', r.ocupado ? 'disabled' : '')}
      ${MAQUINAS.map(n => `<div class="posta"><b>${n}</b><span>${{ on: diz('Ligado'), ligando: diz('Ligando…'), falha: diz('Sem sistema') }[r.luz[n]] ?? diz('Desligado')}</span></div>`).join('')}`);
    } else {
      lado(
        `<h3>${!r.postos.length ? diz('Peças do cluster') : diz`Faltam ${faltam.length}`}</h3><p>${pcs() < 5 || !r.postos.includes('switch') ? diz('Pegue uma peça e clique no lugar aceso do rack.') : diz('As máquinas estão de costas, porque é atrás que ficam as portas de rede.')}</p>${faltam
          .filter(x => !x.cabo)
          .map(item)
          .join('')}${
          r.manual || faltam.every(x => x.cabo)
            ? faltam
                .filter(
                  x => x.cabo && r.postos.includes('switch') && r.postos.includes(x.id.slice(5)),
                )
                .map(item)
                .join('')
            : ''
        }${botao('tudo', diz('Montar tudo de uma vez'))}${missao.id === 'cl1' && !r.postos.length ? diz`<p>Aqui o sistema das máquinas já vem instalado. Quer fazer essa parte também?</p>${botao('trocar:cl0', diz('Jogar o Cluster do zero'))}` : ''}`,
      );
    }
  }
  const PRONTO = () =>
    missao.zero
      ? diz(
          'Rack montado. Antes de ligar, os workers precisam aprender a pedir o sistema pela rede.',
        )
      : diz('Rack montado. Agora é só ligar, na ordem certa.');
  function abrirBios(quem) {
    const novos = quem === 'todos' ? MAQUINAS.slice(1).filter(n => !r.bios.includes(n)) : [quem];
    r.bios.push(...novos);
    desenharRack();
    $('extra-lado').querySelector('button')?.focus({ preventScroll: true });
    falaDaBios(novos);
  }
  function encaixar() {
    if (!r?.mao) return;
    const id = r.mao;
    r.mao = null;
    if (id.startsWith('cabo-')) {
      tocar('cabo', 0.35);
    } else {
      tocar('encaixe', 0.3, 1);
    }
    r.postos = [...r.postos, id];
    if (!r.manual && !id.startsWith('cabo-') && r.postos.includes('switch')) {
      for (const n of MAQUINAS) {
        if (r.postos.includes(n) && !r.postos.includes('cabo-' + n)) r.postos.push('cabo-' + n);
      }
    }
    r.ultima = id;
    if (completo()) {
      fala(PRONTO());
    } else {
      falaDoEncaixe();
    }
    desenharRack();
  }
  async function ligar(quem) {
    const minha = ++vez;
    r.ocupado = true;
    tocar('botao');
    if (quem === 'workers' && r.luz.master !== 'on') {
      for (const n of MAQUINAS.slice(1)) r.luz[n] = 'ligando';
      desenharRack();
      fala(diz('Ligando os quatro…'));
      await esperar(1500);
      if (minha !== vez) return;
      for (const n of MAQUINAS.slice(1)) r.luz[n] = 'falha';
      r.ocupado = false;
      tocar('recusa');
      desenharRack();
      return falaSemMaster();
    }
    for (const n of quem === 'master' ? ['master'] : MAQUINAS.slice(1)) {
      r.luz[n] = 'ligando';
      desenharRack();
      fala(
        n === 'master'
          ? diz('O master está carregando o Linux do próprio disco…')
          : diz`${n}: pedindo um endereço na rede…`,
      );
      await esperar(n === 'master' ? 1500 : 650);
      if (minha !== vez) return;
      r.luz[n] = 'on';
      tocar('bipe');
      if (n !== 'master') fala(diz`${n}: recebeu ${IP(n)} e carregou o sistema na memória.`);
      desenharRack();
      await esperar(350);
      if (minha !== vez) return;
    }
    r.ocupado = false;
    desenharRack();
    falaDoRack();
  }
  const nomeDe = id => ITENS.find(x => x.id === id).nome;
  function falaDaMao() {
    fala(diz`${nomeDe(r.mao)} na mão. Clique no lugar aceso.`, {
      botoes: botao('encaixa', r.mao.startsWith('cabo-') ? diz('Conectar') : diz('Encaixar'), true),
    });
  }
  function falaDoEncaixe() {
    fala(
      diz`${nomeDe(r.ultima)} no lugar.${r.ultima === 'switch' ? diz(' As luzes das portas acendem quando há uma máquina ligada na outra ponta.') : ''}`,
    );
  }
  function falaDaBios(novos) {
    fala(
      diz`${novos.join(', ')}: a ordem de boot era o disco, e agora é a rede (PXE). ${r.bios.length < 4 ? diz('O MAC ficou anotado ao lado.') : diz('Os quatro MACs estão anotados. Falta o master, o único que vai ter sistema no disco.')}`,
    );
  }
  function falaSemMaster() {
    fala(
      diz(
        'PXE-E51: No DHCP or proxyDHCP offers were received. Os quatro perguntaram na rede e ninguém respondeu. Quem entrega o sistema é o master: ligue ele antes.',
      ),
      { erro: true },
    );
  }
  /** O que dizer do rack do jeito que ele está. */
  function falaDoRack() {
    if (r.mao) return falaDaMao();
    if (r.meu) return fala(diz('Nada para montar de novo.'));
    if (r.luz.c4 === 'on') {
      return fala(diz('As cinco no ar. Quatro delas nem têm disco: o sistema veio pelo cabo.'), {
        botoes: botao('terminal', diz('Abrir o terminal'), true),
      });
    }
    if (r.luz.master === 'on') {
      return fala(diz('Master no ar, pronto para entregar o sistema aos workers.'));
    }
    if (r.luz.c4 === 'falha') return falaSemMaster();
    if (r.bios.length) return falaDaBios(r.bios.slice(-1));
    if (completo()) return fala(PRONTO());
    if (r.ultima) return falaDoEncaixe();
    fala(diz('Um rack vazio e cinco mini PCs usados de escritório. Comece pelo switch.'));
  }

  // ---- as perguntas
  function mostrar3d(q) {
    const c = cena();
    if (!c) return;
    const m = montar(q.em);
    c.sincronizar(
      m,
      cabosDe(m)
        .map(x => x.id)
        .filter(id => id !== q.cabo),
    );
    if (q.pega) {
      c.exibir(q.pega);
    } else if (q.aponta) {
      c.apontar(q.aponta, q.com);
    } else {
      c.puxar(q.cabo);
    }
  }
  function perguntar() {
    const q = r.lista[r.i];
    const ja = r.resposta != null;
    $('extra-estado').textContent =
      diz`${r.i + 1} de ${r.lista.length}, ${r.certas} ${r.certas === 1 ? diz('certa') : diz('certas')}`;
    lado(`<h3>${q.pergunta ?? diz('Que peça é essa?')}</h3>${q.opcoes.map((o, i) => `<button class="peca resposta${!ja ? '' : o === q.certa ? ' certa' : i === r.resposta ? ' errada' : ''}" data-faz="resposta:${i}"${ja ? ' disabled' : ''}><b>${o}</b></button>`).join('')}
      ${ja ? diz`<p role="status"><b>${q.opcoes[r.resposta] === q.certa ? diz('Isso.') : diz`Era: ${q.certa}.`}</b> ${q.porque}</p><button class="no-caderno" data-caderno="${q.caderno}">Ver no caderno</button>${botao('segue', r.i + 1 < r.lista.length ? diz('Próxima') : diz('Ver o resultado'), true)}` : ''}`);
    falaDaPergunta(q);
  }
  function falaDaPergunta(q) {
    fala(
      r.dica || !cena()
        ? q.vista
        : diz('Arraste para girar. Role ou use dois dedos para chegar perto.'),
      { botoes: r.dica || !cena() ? '' : botao('dica', diz('Descrever')) },
    );
  }
  function resultado() {
    const passou = r.certas >= PASSA;
    if (passou) {
      aoFeito(missao);
      tocar('vitoria');
    }
    cena()?.soltar();
    $('extra-estado').textContent = '';
    lado(
      diz`<h3>${r.certas} de ${r.lista.length}</h3><p>${passou ? diz('Você já sabe conversar com quem monta computador.') : diz`Com ${PASSA} certas o objetivo é cumprido. Cada rodada sorteia perguntas diferentes.`}</p>${r.erros.length ? diz`<h3>Para rever</h3>${r.erros.map(q => `<p><b>${q.certa}</b>: ${q.porque}</p>`).join('')}` : ''}${botao('denovo', diz('Jogar outra rodada'), !passou)}${botao('sair', diz('Escolher outro desafio'), passou)}`,
    );
    fala(passou ? diz('Objetivo cumprido.') : diz('Quase lá.'));
  }

  // ---- os casos
  function verCaso(ligado = false) {
    const c = cena();
    const m = montar(missao.em);
    if (!c) return;
    c.sincronizar(
      m,
      cabosDe(m)
        .map(x => x.id)
        .filter(id => r.pronto || !(missao.soltos ?? []).includes(id)),
    );
    c.ligar(ligado);
  }
  function desenharCaso() {
    const l = alvos(missao);
    $('extra-estado').textContent = r.gasto ? diz`R$ ${num(r.gasto)} em peças` : '';
    if (r.pronto) {
      lado(
        diz`<h3>Consertado</h3><p>${missao.licao}</p><p>${!r.atoa ? diz('E sem gastar uma peça à toa.') : diz`Dos R$ ${num(r.gasto)}, R$ ${num(r.atoa)} foram em peças que não precisavam ser trocadas. Testar é de graça.`}</p><button class="no-caderno" data-caderno="${missao.caderno}">Ver no caderno</button>${botao('sair', diz('Escolher outro desafio'), true)}${botao('denovo', diz('Refazer'))}`,
      );
      return;
    }
    const x = l.find(a => a.id === r.alvo);
    lado(diz`<h3>Investigar</h3>${botao('ligar', diz('Apertar o botão de ligar'), !r.feitos.length, r.ocupado ? 'disabled' : '')}${missao.testes.map(([n, t], i) => (r.feitos.includes(i) ? `<div class="achado"><b>${n}</b><p>${t}</p></div>` : botao('teste:' + i, n, false, r.ocupado ? 'disabled' : ''))).join('')}
      <h3>Qual é a culpada?</h3>${l.map(a => `<div class="suspeito"><button class="peca" data-faz="alvo:${a.id}" aria-pressed="${a === x}">${a.peca ? foto(a.peca) : ''}<b>${a.nome}</b></button>${a === x ? `<div class="linha">${botao('mexer:reencaixar', a.cabo ? diz('Conectar de novo') : diz('Tirar e encaixar de novo'), true, r.ocupado ? 'disabled' : '')}${botao('mexer:trocar', diz`Trocar por R$ ${num(a.preco)}`, false, r.ocupado ? 'disabled' : '')}</div>` : ''}</div>`).join('')}`);
    fotografar();
  }
  /** A última resposta da máquina: ao botão, a um teste ou a um conserto. */
  function falaDoCaso() {
    const [de, x, alvo] = r.ultima ?? [];
    if (r.pronto) return fala(diz('Funcionou. A máquina ligou e continuou ligada.'));
    if (de === 'ligar') return fala(missao.ligar, { erro: true });
    if (de === 'teste') return fala(missao.testes[x][1]);
    if (!de) return fala(missao.resumo);
    fala(
      diz`O defeito continua. ${x === 'trocar' ? diz('A peça antiga estava boa.') : missao.culpa === alvo ? diz('Só encaixar de novo não resolveu.') : diz('Não era isso.')}`,
      { erro: true },
    );
  }
  /** O que a placa-mãe diz pelo alto-falante depois do botão. */
  function responder(quando) {
    const som = r.pronto ? 'bipe' : missao.som;
    if (som) tocar(som, som === 'bipe' ? quando + 0.5 : quando);
  }
  async function apertar() {
    const minha = ++vez;
    r.ocupado = true;
    tocar('botao');
    responder(0.3);
    desenharCaso();
    const morta = missao.morta && !r.pronto;
    fala(diz('Apertando o botão…'));
    verCaso(!morta);
    await esperar(morta ? 700 : 1900);
    if (minha !== vez) return;
    r.ocupado = false;
    r.ultima = ['ligar'];
    falaDoCaso();
    await esperar(600);
    if (minha !== vez) return;
    cena()?.ligar(false);
    desenharCaso();
  }
  async function consertar(jeito) {
    const minha = ++vez;
    const a = alvos(missao).find(x => x.id === r.alvo);
    const x = mexer(missao, r.alvo, jeito);
    r.gasto += x.custa;
    r.atoa += x.atoa;
    r.ocupado = true;
    tocar(a.cabo ? 'cabo' : 'encaixe');
    tocar('botao', 0.5);
    if (x.resolveu) r.pronto = true;
    responder(0.8);
    if (!x.resolveu) desenharCaso();
    fala(
      diz`${a.nome}: ${jeito === 'trocar' ? diz('trocado') : a.cabo ? diz('conectado de novo') : diz('encaixado de novo')}. Ligando…`,
    );
    verCaso(true);
    await esperar(1600);
    if (minha !== vez) return;
    r.ocupado = false;
    if (x.resolveu) {
      aoFeito(missao);
      tocar('vitoria');
      falaDoCaso();
      return desenharCaso();
    }
    cena()?.ligar(false);
    r.ultima = ['mexer', jeito, r.alvo];
    falaDoCaso();
    desenharCaso();
  }

  const FAZ = {
    pega: id => {
      r.mao = r.mao === id ? null : id;
      tocar(r.mao ? 'pegar' : 'soltar');
      if (r.mao) {
        falaDaMao();
      } else {
        fala(diz('De volta na prateleira.'));
      }
      desenharRack();
    },
    encaixa: encaixar,
    tudo: () => {
      r.postos = [...TODOS];
      r.mao = null;
      tocar('encaixe', 0.3, 1.3);
      fala(PRONTO());
      desenharRack();
    },
    bios: abrirBios,
    trocar: id => aoTrocar(id),
    master: () => ligar('master'),
    workers: () => ligar('workers'),
    terminal: () => aoLigar(missao),
    continua: () => aoLigar(missao, true),
    base: () => abrir(missao, r.manual, true),
    resposta: i => {
      const q = r.lista[r.i];
      if (r.resposta != null) return;
      r.resposta = +i;
      tocar(q.opcoes[i] === q.certa ? 'certo' : 'recusa');
      if (q.opcoes[i] === q.certa) {
        r.certas++;
      } else {
        r.erros.push(q);
      }
      perguntar();
      $('extra-lado').querySelector('[data-faz=segue]').focus({ preventScroll: true });
      $('extra-lado').querySelector('[data-faz=segue]').scrollIntoView({ block: 'nearest' });
    },
    segue: () => {
      r.i++;
      r.resposta = null;
      r.dica = false;
      if (r.i >= r.lista.length) return resultado();
      mostrar3d(r.lista[r.i]);
      perguntar();
      $('extra-lado').scrollTop = 0;
    },
    dica: () => {
      r.dica = true;
      perguntar();
    },
    denovo: () => abrir(missao),
    sair: () => aoSair(missao),
    ligar: apertar,
    teste: i => {
      r.feitos.push(+i);
      r.ultima = ['teste', i];
      falaDoCaso();
      desenharCaso();
    },
    alvo: id => {
      r.alvo = r.alvo === id ? null : id;
      desenharCaso();
    },
    mexer: consertar,
  };
  $('extra').onclick = e => {
    const b = e.target.closest('[data-faz]');
    if (!b || b.disabled) return;
    const [f, v] = b.dataset.faz.split(/:(.*)/);
    FAZ[f](v);
  };

  function abrir(m, manual = false, pronta = false) {
    missao = m;
    vez++;
    $('titulo-extra').textContent = m.nome;
    $('extra-estado').textContent = '';
    $('extra-lado').scrollTop = 0;
    if (m.monta) {
      r = { postos: [], bios: [], mao: null, luz: {}, manual, ocupado: false };
      const de = !pronta && guardado(m);
      if (de) {
        r.meu = de;
        r.postos = [...TODOS];
        r.luz = Object.fromEntries(MAQUINAS.map(n => [n, 'on']));
      }
      falaDoRack();
      return desenharRack();
    }
    if (m.quiz) {
      r = { lista: sortear(m.quiz), i: 0, certas: 0, erros: [], resposta: null, dica: false };
      mostrar3d(r.lista[0]);
      return perguntar();
    }
    r = { feitos: [], alvo: null, gasto: 0, atoa: 0, pronto: false, ocupado: false };
    verCaso();
    fala(m.resumo);
    desenharCaso();
  }
  return {
    abrir,
    encaixar,
    fechar() {
      vez++;
      if (r) r.ocupado = false;
    },
    ocupado: () => !!r?.ocupado,
    /** A rodada como está, sem texto nenhum, para reabrir em outro idioma. */
    guardar: () =>
      missao.quiz
        ? {
            ...r,
            lista: r.lista.map(q => [q.i, q.ordem]),
            erros: r.erros.map(q => r.lista.indexOf(q)),
          }
        : r,
    /** Depois de abrir(missao): volta para a rodada guardada. */
    repor(p) {
      r = p;
      if (missao.monta) {
        r.meu &&= guardado(missao);
        falaDoRack();
        return desenharRack();
      }
      if (missao.quiz) {
        r.lista = p.lista.map(([i, ordem]) => pergunta(missao.quiz, i, ordem));
        r.erros = p.erros.map(i => r.lista[i]);
        if (r.i >= r.lista.length) return resultado();
        mostrar3d(r.lista[r.i]);
        return perguntar();
      }
      verCaso();
      falaDoCaso();
      desenharCaso();
    },
    /** A pessoa clicou em uma peça no 3D. */
    tocar(slot) {
      if (missao?.caso && !r.pronto) {
        r.alvo = slot;
        desenharCaso();
        $('extra-lado').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
      }
    },
    /** O 3D ficou pronto depois da tela. */
    redesenhar() {
      if (!missao) return;
      if (missao.monta) {
        verRack();
      } else if (missao.quiz) {
        if (r.i >= r.lista.length) return;
        mostrar3d(r.lista[r.i]);
        falaDaPergunta(r.lista[r.i]); // sem o 3D, a fala descrevia a peça
      } else {
        verCaso();
      }
    },
  };
}
