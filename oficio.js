// As telas que não são a bancada nem o terminal: montar o rack do cluster e a trilha Hardware.
import { MAQUINAS } from './rede.js';
import { PASSA, alvos, mexer, montar, sortear } from './hardware.js';
import { MACS } from './cluster.js';
import { cabosDe } from './regras.js';
import { tocar } from './som.js';

const $ = id => document.getElementById(id), num = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 0 }), esperar = ms => new Promise(r => setTimeout(r, ms));
const IP = n => n === 'master' ? '10.10.10.1' : `10.10.10.${10 + +n[1]}`;
const ITENS = [
  { id: 'switch', nome: 'Switch de 8 portas', texto: 'Junta todas as máquinas na mesma rede. 1 Gb/s por porta.' },
  ...MAQUINAS.map(n => ({ id: n, nome: `Mini PC ${n}`, texto: n === 'master' ? 'O único com sistema no disco. Ele manda, e entrega o sistema aos outros.' : `Worker sem disco. Vai receber o endereço ${IP(n)}.` })),
  ...MAQUINAS.map((n, i) => ({ id: 'cabo-' + n, cabo: true, nome: `Cabo de rede do ${n}`, texto: `Porta ${i + 1} do switch até o ${n}.` })),
];
const TODOS = ITENS.map(x => x.id);

/** cena(): o 3D, ou null. foto(p): a imagem de uma peça. aoLigar(missao): vai para o terminal. aoTrocar(id): começa outro objetivo. guardado(missao): o cluster de onde ele pode continuar, ou null. aoFeito(missao): cumprido. aoSair(): volta à lista. */
export function criarOficio({ cena, foto, fotografar, aoLigar, aoTrocar, guardado, aoFeito, aoSair }) {
  let missao = null, r = null, vez = 0;
  const botao = (acao, texto, liga, extra = '') => `<button${liga ? ' class="liga"' : ''} data-faz="${acao}" ${extra}>${texto}</button>`;
  function fala(texto, { erro = false, botoes = '' } = {}) { $('extra-texto').textContent = texto; $('extra-acoes').innerHTML = botoes; $('extra-fala').classList.toggle('erro', erro); }
  function lado(html) { const f = document.activeElement?.closest?.('#extra-lado') && document.activeElement.dataset.faz, y = $('extra-lado').scrollTop; $('extra-lado').innerHTML = html; $('extra-lado').scrollTop = y; if (f) $('extra-lado').querySelector(`[data-faz="${f}"]`)?.focus({ preventScroll: true }); }

  // ---- o rack
  const pcs = () => MAQUINAS.filter(n => r.postos.includes(n)).length, completo = () => TODOS.every(id => r.postos.includes(id));
  function verRack() { cena()?.rede({ postos: r.postos, mao: r.mao, luz: r.luz }); }
  function desenharRack() {
    verRack();
    const faltam = ITENS.filter(x => !r.postos.includes(x.id)), item = x => `<button class="peca" data-faz="pega:${x.id}" aria-pressed="${r.mao === x.id}"><b>${x.nome}</b><small>${x.texto}</small></button>`;
    if (r.meu) lado(`<h3>Seu cluster está aqui</h3><p>É o mesmo que você deixou no fim de ${r.meu.nome}, com os programas e os arquivos. Os cinco mini PCs já ligam sozinhos.</p>${botao('continua', 'Continuar com o meu cluster', true)}<p>Prefere treinar em outra máquina? ${r.meu.montado ? 'A base pronta não mexe no cluster que você montou.' : 'Quando você terminar, a base nova fica no lugar desta.'}</p>${botao('base', 'Começar com uma base pronta')}`);
    else if (completo() && missao.zero) lado(`<h3>Preparar os workers</h3><p>Todo mini PC veio com um Ubuntu antigo no disco. Entre na BIOS de cada worker, mande ligar pela rede e anote o MAC, o número de fábrica da placa de rede.</p>
      ${MAQUINAS.slice(1).map(n => r.bios.includes(n) ? `<div class="posta"><b>${n}</b><span>${MACS[n]}</span></div>` : botao('bios:' + n, `Abrir a BIOS do ${n}`, r.bios.length === +n[1] - 1)).join('')}
      ${r.bios.length === 4 ? botao('terminal', 'Ligar o master com o pendrive', true) : r.bios.length ? botao('bios:todos', 'Fazer o mesmo nos outros') : ''}`);
    else if (completo()) lado(`<h3>Hora de ligar</h3><p>Cada worker acorda sem sistema nenhum e pergunta na rede quem pode dar um a ele. Isso se chama PXE. A ordem importa.</p>
      ${r.luz.c4 === 'on' ? '' : botao('master', 'Ligar o master', !r.luz.master, r.ocupado || r.luz.master === 'on' ? 'disabled' : '') + botao('workers', 'Ligar os workers', r.luz.master === 'on', r.ocupado ? 'disabled' : '')}
      ${MAQUINAS.map(n => `<div class="posta"><b>${n}</b><span>${{ on: 'Ligado', ligando: 'Ligando…', falha: 'Sem sistema' }[r.luz[n]] ?? 'Desligado'}</span></div>`).join('')}`);
    else lado(`<h3>${!r.postos.length ? 'Peças do cluster' : `Faltam ${faltam.length}`}</h3><p>${pcs() < 5 || !r.postos.includes('switch') ? 'Pegue uma peça e clique no lugar aceso do rack.' : 'As máquinas estão de costas, porque é atrás que ficam as portas de rede.'}</p>${faltam.filter(x => !x.cabo).map(item).join('')}${r.manual || faltam.every(x => x.cabo) ? faltam.filter(x => x.cabo && r.postos.includes('switch') && r.postos.includes(x.id.slice(5))).map(item).join('') : ''}${botao('tudo', 'Montar tudo de uma vez')}${missao.id === 'cl1' && !r.postos.length ? `<p>Aqui o sistema das máquinas já vem instalado. Quer fazer essa parte também?</p>${botao('trocar:cl0', 'Jogar o Cluster do zero')}` : ''}`);
  }
  const PRONTO = () => missao.zero ? 'Rack montado. Antes de ligar, os workers precisam aprender a pedir o sistema pela rede.' : 'Rack montado. Agora é só ligar, na ordem certa.';
  function abrirBios(quem) {
    const novos = quem === 'todos' ? MAQUINAS.slice(1).filter(n => !r.bios.includes(n)) : [quem]; r.bios.push(...novos); desenharRack(); $('extra-lado').querySelector('button')?.focus({ preventScroll: true });
    fala(`${novos.join(', ')}: a ordem de boot era o disco, e agora é a rede (PXE). ${r.bios.length < 4 ? 'O MAC ficou anotado ao lado.' : 'Os quatro MACs estão anotados. Falta o master, o único que vai ter sistema no disco.'}`);
  }
  function encaixar() {
    if (!r?.mao) return; const id = r.mao; r.mao = null; id.startsWith('cabo-') ? tocar('cabo', 0.35) : tocar('encaixe', 0.3, 1); r.postos = [...r.postos, id];
    if (!r.manual && !id.startsWith('cabo-') && r.postos.includes('switch')) for (const n of MAQUINAS) if (r.postos.includes(n) && !r.postos.includes('cabo-' + n)) r.postos.push('cabo-' + n);
    const x = ITENS.find(y => y.id === id);
    fala(completo() ? PRONTO() : `${x.nome} no lugar.${id === 'switch' ? ' As luzes das portas acendem quando há uma máquina ligada na outra ponta.' : ''}`); desenharRack();
  }
  async function ligar(quem) {
    const minha = ++vez; r.ocupado = true; tocar('botao');
    if (quem === 'workers' && r.luz.master !== 'on') {
      for (const n of MAQUINAS.slice(1)) r.luz[n] = 'ligando'; desenharRack(); fala('Ligando os quatro…'); await esperar(1500); if (minha !== vez) return;
      for (const n of MAQUINAS.slice(1)) r.luz[n] = 'falha'; r.ocupado = false; tocar('recusa'); desenharRack(); return fala('PXE-E51: No DHCP or proxyDHCP offers were received. Os quatro perguntaram na rede e ninguém respondeu. Quem entrega o sistema é o master: ligue ele antes.', { erro: true });
    }
    for (const n of quem === 'master' ? ['master'] : MAQUINAS.slice(1)) {
      r.luz[n] = 'ligando'; desenharRack(); fala(n === 'master' ? 'O master está carregando o Linux do próprio disco…' : `${n}: pedindo um endereço na rede…`); await esperar(n === 'master' ? 1500 : 650); if (minha !== vez) return;
      r.luz[n] = 'on'; tocar('bipe'); if (n !== 'master') fala(`${n}: recebeu ${IP(n)} e carregou o sistema na memória.`); desenharRack(); await esperar(350); if (minha !== vez) return;
    }
    r.ocupado = false; desenharRack();
    fala(r.luz.c4 === 'on' ? 'As cinco no ar. Quatro delas nem têm disco: o sistema veio pelo cabo.' : 'Master no ar, pronto para entregar o sistema aos workers.', { botoes: r.luz.c4 === 'on' ? botao('terminal', 'Abrir o terminal', true) : '' });
  }

  // ---- as perguntas
  function mostrar3d(q) {
    const c = cena(); if (!c) return; const m = montar(q.em);
    c.sincronizar(m, cabosDe(m).map(x => x.id).filter(id => id !== q.cabo));
    q.pega ? c.exibir(q.pega) : q.aponta ? c.apontar(q.aponta, q.com) : c.puxar(q.cabo);
  }
  function perguntar() {
    const q = r.lista[r.i], ja = r.resposta != null;
    $('extra-estado').textContent = `${r.i + 1} de ${r.lista.length}, ${r.certas} ${r.certas === 1 ? 'certa' : 'certas'}`;
    lado(`<h3>${q.pergunta ?? 'Que peça é essa?'}</h3>${q.opcoes.map((o, i) => `<button class="peca resposta${!ja ? '' : o === q.certa ? ' certa' : i === r.resposta ? ' errada' : ''}" data-faz="resposta:${i}"${ja ? ' disabled' : ''}><b>${o}</b></button>`).join('')}
      ${ja ? `<p role="status"><b>${q.opcoes[r.resposta] === q.certa ? 'Isso.' : `Era: ${q.certa}.`}</b> ${q.porque}</p><button class="no-caderno" data-caderno="${q.caderno}">Ver no caderno</button>${botao('segue', r.i + 1 < r.lista.length ? 'Próxima' : 'Ver o resultado', true)}` : ''}`);
    fala(r.dica || !cena() ? q.vista : 'Arraste para girar. Role ou use dois dedos para chegar perto.', { botoes: r.dica || !cena() ? '' : botao('dica', 'Descrever') });
  }
  function resultado() {
    const passou = r.certas >= PASSA; if (passou) { aoFeito(missao); tocar('vitoria'); } cena()?.soltar(); $('extra-estado').textContent = '';
    lado(`<h3>${r.certas} de ${r.lista.length}</h3><p>${passou ? 'Você já sabe conversar com quem monta computador.' : `Com ${PASSA} certas o objetivo é cumprido. Cada rodada sorteia perguntas diferentes.`}</p>${r.erros.length ? `<h3>Para rever</h3>${r.erros.map(q => `<p><b>${q.certa}</b>: ${q.porque}</p>`).join('')}` : ''}${botao('denovo', 'Jogar outra rodada', !passou)}${botao('sair', 'Escolher outro desafio', passou)}`);
    fala(passou ? 'Objetivo cumprido.' : 'Quase lá.');
  }

  // ---- os casos
  function verCaso(ligado = false) { const c = cena(), m = montar(missao.em); if (!c) return; c.sincronizar(m, cabosDe(m).map(x => x.id).filter(id => r.pronto || !(missao.soltos ?? []).includes(id))); c.ligar(ligado); }
  function desenharCaso() {
    const l = alvos(missao); $('extra-estado').textContent = r.gasto ? `R$ ${num(r.gasto)} em peças` : '';
    if (r.pronto) { lado(`<h3>Consertado</h3><p>${missao.licao}</p><p>${!r.atoa ? 'E sem gastar uma peça à toa.' : `Dos R$ ${num(r.gasto)}, R$ ${num(r.atoa)} foram em peças que não precisavam ser trocadas. Testar é de graça.`}</p><button class="no-caderno" data-caderno="${missao.caderno}">Ver no caderno</button>${botao('sair', 'Escolher outro desafio', true)}${botao('denovo', 'Refazer')}`); return; }
    const x = l.find(a => a.id === r.alvo);
    lado(`<h3>Investigar</h3>${botao('ligar', 'Apertar o botão de ligar', !r.feitos.length, r.ocupado ? 'disabled' : '')}${missao.testes.map(([n, t], i) => r.feitos.includes(i) ? `<div class="achado"><b>${n}</b><p>${t}</p></div>` : botao('teste:' + i, n, false, r.ocupado ? 'disabled' : '')).join('')}
      <h3>Qual é a culpada?</h3>${l.map(a => `<div class="suspeito"><button class="peca" data-faz="alvo:${a.id}" aria-pressed="${a === x}">${a.peca ? foto(a.peca) : ''}<b>${a.nome}</b></button>${a === x ? `<div class="linha">${botao('mexer:reencaixar', a.cabo ? 'Conectar de novo' : 'Tirar e encaixar de novo', true, r.ocupado ? 'disabled' : '')}${botao('mexer:trocar', `Trocar por R$ ${num(a.preco)}`, false, r.ocupado ? 'disabled' : '')}</div>` : ''}</div>`).join('')}`);
    fotografar();
  }
  /** O que a placa-mãe diz pelo alto-falante depois do botão. */
  function responder(quando) { if (r.pronto || /^(Ligou|Aparece)/.test(missao.ligar)) tocar('bipe', quando + 0.5); else if (/bipes/.test(missao.ligar)) tocar('semMemoria', quando); }
  async function apertar() {
    const minha = ++vez; r.ocupado = true; tocar('botao'); responder(0.3); desenharCaso(); const morta = missao.culpa === 'fonte' && !missao.ligar.startsWith('Ligou') && !r.pronto; fala('Apertando o botão…'); verCaso(!morta); await esperar(morta ? 700 : 1900); if (minha !== vez) return;
    r.ocupado = false; fala(missao.ligar, { erro: true }); await esperar(600); if (minha !== vez) return; cena()?.ligar(false); desenharCaso();
  }
  async function consertar(jeito) {
    const minha = ++vez, a = alvos(missao).find(x => x.id === r.alvo), x = mexer(missao, r.alvo, jeito); r.gasto += x.custa; r.atoa += x.atoa; r.ocupado = true; tocar(a.cabo ? 'cabo' : 'encaixe'); tocar('botao', 0.5); if (x.resolveu) r.pronto = true; responder(0.8);
    if (!x.resolveu) desenharCaso(); fala(`${a.nome}: ${jeito === 'trocar' ? 'trocado' : a.cabo ? 'conectado de novo' : 'encaixado de novo'}. Ligando…`); verCaso(true); await esperar(1600); if (minha !== vez) return; r.ocupado = false;
    if (x.resolveu) { aoFeito(missao); tocar('vitoria'); fala('Funcionou. A máquina ligou e continuou ligada.'); return desenharCaso(); }
    cena()?.ligar(false); fala(`O defeito continua. ${jeito === 'trocar' ? 'A peça antiga estava boa.' : missao.culpa === r.alvo ? 'Só encaixar de novo não resolveu.' : 'Não era isso.'}`, { erro: true }); desenharCaso();
  }

  const FAZ = {
    pega: id => { r.mao = r.mao === id ? null : id; tocar(r.mao ? 'pegar' : 'soltar'); fala(r.mao ? `${ITENS.find(x => x.id === id).nome} na mão. Clique no lugar aceso.` : 'De volta na prateleira.', { botoes: r.mao ? botao('encaixa', id.startsWith('cabo-') ? 'Conectar' : 'Encaixar', true) : '' }); desenharRack(); },
    encaixa: encaixar, tudo: () => { r.postos = [...TODOS]; r.mao = null; tocar('encaixe', 0.3, 1.3); fala(PRONTO()); desenharRack(); }, bios: abrirBios, trocar: id => aoTrocar(id), master: () => ligar('master'), workers: () => ligar('workers'), terminal: () => aoLigar(missao), continua: () => aoLigar(missao, true), base: () => abrir(missao, r.manual, true),
    resposta: i => { const q = r.lista[r.i]; if (r.resposta != null) return; r.resposta = +i; tocar(q.opcoes[i] === q.certa ? 'certo' : 'recusa'); if (q.opcoes[i] === q.certa) r.certas++; else r.erros.push(q); perguntar(); $('extra-lado').querySelector('[data-faz=segue]').focus({ preventScroll: true }); $('extra-lado').querySelector('[data-faz=segue]').scrollIntoView({ block: 'nearest' }); },
    segue: () => { r.i++; r.resposta = null; r.dica = false; if (r.i >= r.lista.length) return resultado(); mostrar3d(r.lista[r.i]); perguntar(); $('extra-lado').scrollTop = 0; }, dica: () => { r.dica = true; perguntar(); }, denovo: () => abrir(missao), sair: () => aoSair(missao),
    ligar: apertar, teste: i => { r.feitos.push(+i); fala(missao.testes[i][1]); desenharCaso(); }, alvo: id => { r.alvo = r.alvo === id ? null : id; desenharCaso(); }, mexer: consertar,
  };
  $('extra').onclick = e => { const b = e.target.closest('[data-faz]'); if (!b || b.disabled) return; const [f, v] = b.dataset.faz.split(/:(.*)/); FAZ[f](v); };

  function abrir(m, manual = false, pronta = false) {
    missao = m; vez++; $('titulo-extra').textContent = m.nome; $('extra-estado').textContent = ''; $('extra-lado').scrollTop = 0;
    if (m.monta) { r = { postos: [], bios: [], mao: null, luz: {}, manual, ocupado: false };
      const de = !pronta && guardado(m); if (de) { r.meu = de; r.postos = [...TODOS]; r.luz = Object.fromEntries(MAQUINAS.map(n => [n, 'on'])); fala('Nada para montar de novo.'); return desenharRack(); }
      fala('Um rack vazio e cinco mini PCs usados de escritório. Comece pelo switch.'); return desenharRack(); }
    if (m.quiz) { r = { lista: sortear(m.quiz), i: 0, certas: 0, erros: [], resposta: null, dica: false }; mostrar3d(r.lista[0]); return perguntar(); }
    r = { feitos: [], alvo: null, gasto: 0, atoa: 0, pronto: false, ocupado: false }; verCaso(); fala(m.resumo); desenharCaso();
  }
  return {
    abrir, encaixar, fechar() { vez++; if (r) r.ocupado = false; },
    /** A pessoa clicou em uma peça no 3D. */
    tocar(slot) { if (missao?.caso && !r.pronto) { r.alvo = slot; desenharCaso(); $('extra-lado').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); } },
    /** O 3D ficou pronto depois da tela. */
    redesenhar() { if (!missao) return; if (missao.monta) verRack(); else if (missao.quiz) r.i < r.lista.length && mostrar3d(r.lista[r.i]); else verCaso(); },
  };
}
