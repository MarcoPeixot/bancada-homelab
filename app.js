import { MAC, MAC_CHIPS, acertarMac, extraMac, maquinaMac, memoriaGpuMac, precoMac, PECAS, TRILHAS, MISSOES, MODELOS, JOGOS, TELAS, REGIOES, TAMANHOS, peca, encaixe, instalar, remover, slotPara, defeito, cabosDe, cabosQueFicam, rodar, quadros, avaliar, avaliarNuvem, custoMes, maquinaVirtual, preco, consumo, energiaMes, autonomia, fonteMinima, vram, dados, espelho } from './regras.js';
import { atualizar, novoLinux } from './linux.js';
import { DISTROS } from './sistema.js';
import { CONSERTOS, servidorQuebrado } from './roteiros.js';
import { MISSOES_AWS } from './aulas.js';
import { MISSOES_CLUSTER, NOS, deOnde, guardarCluster, seguirCluster, usados } from './cluster.js';
import { MISSOES_HARDWARE } from './hardware.js';
import { criarOficio } from './oficio.js';
import { criarTerminal } from './terminal.js';
import { PAGINAS, criarCaderno } from './caderno.js';
import { PESO, emSilencio, silenciar, tocar } from './som.js';

const $ = id => document.getElementById(id);
const num = (n, casas = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
const reais = n => 'R$ ' + num(n), dinheiro = n => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ABAS = {
  gabinete: ['Gabinete', 'A caixa decide o que cabe dentro. Uma torre aceita placa de vídeo e vários discos. Um mini PC já vem com placa, processador e fonte, e gasta pouca luz.', ''],
  placa: ['Placa-mãe', 'Liga todas as peças. O soquete decide qual processador entra, e o tipo de memória também depende dela.', 'Placa-mãe presa. Repare no soquete vazio no alto: é o lugar do processador.'],
  cpu: ['Processador', 'Faz o trabalho geral. Em jogos, ele define o teto de quadros. Para IA local pesa pouco: quem manda é a placa de vídeo.', 'Processador no soquete. Ele não pode ligar sem um cooler por cima.'],
  cooler: ['Cooler', 'Tira o calor do processador. Compare os watts que ele dissipa com os watts do processador.', 'Cooler preso. Entre ele e o processador vai uma camada fina de pasta térmica.'],
  ram: ['Memória', 'Guarda o que está em uso. Se o modelo de IA não cabe na placa de vídeo, o resto vem para cá e fica bem mais lento.', 'Os dois pentes foram em slots alternados. Assim a placa lê os dois ao mesmo tempo, em dual channel.'],
  disco: ['Discos', 'O primeiro guarda o sistema: prefira um SSD. Os outros dois vão nas gavetas da frente, para dados. Com dois iguais dá para espelhar.', 'Disco no lugar.'],
  gpu: ['Placa de vídeo', 'Manda nos jogos e na IA. Para IA, a VRAM define se o modelo cabe. Para jogos, resolução alta pede placa mais forte.', 'Placa de vídeo no slot PCIe. Ela costuma ser a peça que mais puxa energia da fonte.'],
  fonte: ['Fonte', 'Alimenta tudo. Deixe uns 40% de folga, porque placas de vídeo têm picos de consumo.', 'Fonte no lugar.'],
  rede: ['Rede', 'A placa-mãe já tem rede de 2,5 Gb/s. Uma placa de 10 Gb/s compensa em um servidor de arquivos ou em um cluster.', 'Placa de rede no slot de baixo.'],
  nobreak: ['Nobreak', 'Uma bateria entre a tomada e a fonte. Segura quedas curtas e dá tempo de desligar direito. É opcional.', 'Nobreak ao lado da máquina, com a fonte ligada nele.'],
  rack: ['Rack', 'Uma estante para empilhar mini PCs e deixar os cabos em ordem. É opcional, e fica ao lado da máquina. Para usá-lo cheio, com cinco PCs, jogue a trilha Cluster.', 'Rack na bancada, ao lado da máquina.'],
  cabos: ['Cabos'],
};
const NO_CADERNO = { placa: 'soquete', cpu: 'nucleos', ram: 'ram', disco: 'discos', gpu: 'placas', fonte: 'fonte', rede: 'cluster', nobreak: 'fonte', rack: 'cluster', cabos: 'cabos' }; // a página do caderno que explica cada aba
const FICHA = {
  gabinete: p => p.mini ? `Vem com ${p.traz.cpu.nome}, ${p.traz.cpu.nucleos} núcleos, cooler e fonte de ${p.traz.fonte.watts} W. Sem lugar para placa de vídeo` : `${p.micro ? 'Placas até micro-ATX' : 'Placas ATX e micro-ATX'}, ${p.discos === 1 ? 'um disco com cabo' : p.discos + ' discos com cabo'}${p.gpu ? `, placa de vídeo até ${num(p.gpu * 10)} cm` : ''}`,
  placa: p => `Soquete ${p.soquete}, memória ${p.ddr}, ${p.slots === 2 ? 'dois slots' : 'um slot'} para placa de vídeo`,
  cpu: p => `Soquete ${p.soquete}, ${p.nucleos} núcleos, ${p.watts} W, ${p.video ? 'com' : 'sem'} vídeo integrado`,
  cooler: p => `Dissipa até ${p.dissipa} W`,
  ram: p => `${p.so ? 'Tamanho de notebook, ' : ''}${p.ddr}, ${p.banda} GB/s`,
  disco: p => `Lê ${num(p.mbs)} MB/s, ${p.m2 ? 'encaixa na placa-mãe (M.2)' : 'ligado por cabo SATA'}`,
  gpu: p => `${p.vram} GB de VRAM, ${num(p.banda)} GB/s, ${p.watts} W`,
  fonte: p => `Entrega até ${num(p.watts)} W`,
  rede: p => `${num(p.gbps, 1)} Gb/s, ${num(p.gbps * 125 * 0.94)} MB/s na prática`,
  nobreak: p => `Aguenta até ${num(p.watts)} W, bateria de ${p.wh} Wh`,
  rack: p => p.switch ? 'Switch de 1 Gb/s já instalado em cima' : 'Aço, aberto dos lados para o ar passar',
};
const RESPOSTA = 'Para escrever cada pedacinho de texto, o modelo lê todos os seus pesos na memória, do começo ao fim. Um modelo de 5 GB que responde a 40 tokens por segundo está lendo uns 200 GB por segundo. A memória comum do computador entrega de 50 a 80 GB por segundo. A memória da placa de vídeo entrega centenas. Por isso, o que importa primeiro é o modelo caber inteiro na VRAM, e só depois a velocidade dela.';
const FIM = { jogos: 'O jogo roda na máquina que você montou.', ia: 'O modelo responde no terminal, pela API e pela tela de conversa.', casa: 'Os serviços estão rodando e voltam sozinhos se a máquina reiniciar.', mini: 'Tudo rodando em uma caixa que cabe na mão.', nuvem: 'O servidor está rodando no data center. Em uma nuvem de verdade, a conta corre até você apagar a máquina.', aws: 'O sistema funciona no emulador. Em uma conta de verdade, os comandos são quase os mesmos, e aí entram as permissões e a cobrança por uso.', cluster: 'As máquinas estão trabalhando juntas.', livre: 'Agora a máquina é sua.' };

const VM = { regiao: 'us', tamanho: 'p', disco: 20, horas: 24, portas: [], distro: 'ubuntu' };
const objetivos = [...MISSOES, ...MISSOES_AWS, ...MISSOES_CLUSTER, ...MISSOES_HARDWARE, ...CONSERTOS], achar = id => objetivos.find(x => x.id === id);
let missao = achar('ia8'), trilha = 'jogos', montagem = {}, vm = { ...VM }, mac = { ...MAC }, aba = 'placa', mao = null, ocupado = false, cena = null, escrita = 0, linux = null, partida = null;
// cabos: os que já foram ligados à mão, ou null se entram sozinhos. docker: o roteiro deste objetivo usa contêineres.
let cabos = null, docker = false, mexeuDocker = false;
const soltos = () => cabos ? cabosDe(montagem).filter(c => !cabos.includes(c.id)) : [], ligados = () => cabos ?? cabosDe(montagem).map(c => c.id);
const ehMini = () => !!montagem.gabinete?.mini, abasDaqui = () => Object.keys(ABAS).filter(t => !ehMini() || ['gabinete', 'disco', 'nobreak', 'rack', ...(montagem.ram?.fixo ? [] : ['ram'])].includes(t));
const naNuvem = () => missao.trilha === 'nuvem', conserto = () => missao.trilha === 'conserto';
// O sistema mora no disco: trocar o disco deixa a máquina sem Linux, e pôr o mesmo de volta traz tudo.
const sistema = () => linux && (naNuvem() || montagem.disco?.id === linux.disco) ? linux : null;

// Guarda a montagem neste navegador, para continuar depois.
const CHAVE = 'bancada-homelab', FEITOS = 'bancada-feitos';
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento, segue sem salvar */ } };
const buscar = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const salvar = () => guardar(CHAVE, { missao: missao.id, linux, vm, mac, docker, cabos, noLinux: document.body.dataset.tela === 'linux', pecas: Object.fromEntries(Object.entries(montagem).map(([s, p]) => [s, p.id])) });
function carregar() {
  try {
    const d = buscar(CHAVE), m = achar(d.missao), so = d.linux?.arquivos ? atualizar(d.linux) : null, v = { ...VM, ...d.vm };
    const salvas = Object.fromEntries(Object.entries(d.pecas).map(([s, id]) => [s, peca(id)]).filter(([s, p]) => p && s.startsWith(p.tipo)));
    const caixa = salvas.gabinete ?? peca('gtorre'), eMac = acertarMac(d.mac), pecas = m?.mac ? maquinaMac(eMac) : { gabinete: caixa, ...caixa.traz, ...salvas }; // as peças que vêm com o mini PC não são salvas uma a uma
    if (!m || !TAMANHOS.some(t => t.id === v.tamanho) || !REGIOES.some(r => r.id === v.regiao)) return null;
    if (m.trilha === 'nuvem' ? !so : !m.mac && Object.keys(pecas).length < 2) return null;
    return { missao: m, montagem: pecas, linux: so, vm: v, mac: eMac, docker: !!(d.docker ?? m.docker), cabos: Array.isArray(d.cabos) ? d.cabos : null, noLinux: d.noLinux, reaberta: d.linux?.versao === 3 }; // estado de versão antiga precisa religar
  } catch { return null; }
}
// O cluster que a pessoa montou, para seguir de um objetivo ao outro.
const CLUSTER = 'bancada-cluster';
const guardados = () => { const l = buscar(CLUSTER); return Array.isArray(l) ? l.filter(g => g?.arquivos && Array.isArray(g.cluster?.feitas)) : []; };
const levar = () => { if (missao.monta && linux?.cluster?.feitas?.includes(missao.id)) guardar(CLUSTER, guardarCluster(guardados(), linux)); };
const proximo = () => missao.monta ? MISSOES_CLUSTER.find(x => x.segue && !linux?.cluster?.feitas?.includes(x.id) && deOnde(guardados(), x)) : null;
const feitos = () => { const f = buscar(FEITOS); return Array.isArray(f) ? f : []; };

const deLista = ids => ids.split(' ').reduce((m, id) => instalar(m, peca(id)), { gabinete: peca('gtorre') });
const VITRINE = deLista('x670e r7800x3d torre d5-64 nvme hdd hdd g5080 f1200');

function tela(nome) {
  const antes = document.body.dataset.tela;
  document.body.dataset.tela = nome;
  for (const id of ['inicio', 'opcoes', 'jogo', 'mac', 'nuvem', 'linux', 'partida', 'extra']) $(id).hidden = id !== nome;
  if (nome !== 'linux' && nome !== 'partida') terminal.fechar();
  if (antes === 'partida') partida?.fechar();
  if (antes === 'extra') oficio.fechar();
  if (nome === 'inicio') $('continuar').hidden = !carregar();
  mao = null; ocupado = false;
  arrumarCena();
}
function arrumarCena() {
  const nome = document.body.dataset.tela, vitrine = nome === 'inicio' || nome === 'opcoes';
  if (!cena || nome === 'partida') return;
  const rack = nome === 'extra' ? !!missao.monta : nome === 'linux' && missao.nos?.length === NOS.length;
  cena.soltar(); cena.local(rack ? 'rede' : naNuvem() && !vitrine); cena.modo(vitrine); cena.ligar(nome !== 'jogo' && nome !== 'extra'); if (nome !== 'mac') abrirMac(false); cena.colorir(vitrine || missao.trilha === 'jogos'); vitrine ? cena.sincronizar(VITRINE, cabosDe(VITRINE).map(c => c.id)) : rack ? nome === 'linux' && pintarRack([], true) : nome !== 'extra' && cena.sincronizar(montagem, ligados());
}
/** As luzes do rack seguem o cluster: ligado, desligado ou calculando. */
function pintarRack(calc = [], seco) {
  if (!cena || document.body.dataset.tela !== 'linux' || missao.nos?.length !== NOS.length || (!linux?.cluster && !missao.zero)) return;
  const cl = linux?.cluster, luz = n => !cl ? n === 'master' ? 'ligando' : 'off' : n === 'master' || cl.nos[n]?.on ? 'on' : cl.ww?.tentou.includes(n) ? 'falha' : 'off';
  const todas = ['master', ...NOS]; cena.rede({ postos: ['switch', ...todas, ...todas.map(n => 'cabo-' + n)], luz: Object.fromEntries(todas.map(n => [n, luz(n)])), calc: [...calc, ...(cl ? usados(linux) : [])] }, seco);
}

const terminal = criarTerminal({
  aoMudar: s => { linux = s; salvar(); levar(); pintarRack(); },
  aoCarregar: (v, nos) => { cena?.esforco(v); pintarRack(v && nos ? ['master', ...nos] : []); },
  aoDesligar: () => voltar('Máquina desligada.'),
  async aoJogar() {
    try { const { criarPartida } = await import('./jogo.js'); partida ??= criarPartida($('pista')); } catch (e) { console.error(e); return; }
    if (document.body.dataset.tela !== 'linux') return;
    tela('partida'); cena?.esforco(true); partida.abrir(montagem, missao.tela);
  },
  aoConcluir() {
    if (meta().every(i => i.ok)) guardar(FEITOS, [...new Set([...feitos(), missao.id])]);
    if (!missao.monta) return;
    linux.cluster.feitas = [...new Set([...linux.cluster.feitas ?? [], missao.id])]; salvar(); levar();
    const x = proximo(); if (x) $('outro').textContent = `Seguir para ${x.nome}`;
  },
});
const oficio = criarOficio({
  cena: () => cena, foto: p => foto(p), fotografar: () => fotografar(),
  aoLigar(m, continua) { montagem = deLista(m.pecas); linux = m.zero ? null : continua ? seguirCluster(atualizar(deOnde(guardados(), m)), m) : servidorQuebrado(m, montagem); abrirLinux(); },
  guardado(m) { const g = deOnde(guardados(), m); return g && { nome: achar(g.cluster.feitas.at(-1)).nome, montado: g.cluster.feitas.includes('cl0') }; },
  aoTrocar: id => comecar(achar(id), { cabos }),
  aoFeito: m => guardar(FEITOS, [...new Set([...feitos(), m.id])]),
  aoSair(m) { const l = daTrilha(m.trilha), prox = l.slice(l.indexOf(m) + 1).find(x => !feitos().includes(x.id)); tela('opcoes'); mostrarTrilha(m.trilha); if (prox) { $('missao-' + prox.id).checked = true; $('missao-' + prox.id).closest('label').scrollIntoView({ block: 'nearest' }); } },
});
/** O que a máquina cumpre do objetivo. Conserto e montagem livre não têm meta de máquina. */
const meta = () => naNuvem() ? avaliarNuvem(vm, missao) : missao.orcamento ? avaliar(montagem, missao) : [];
/** reaberta: a pessoa saiu e voltou, e a máquina nunca desligou. */
function abrirLinux(reaberta) {
  tela('linux'); salvar();
  $('titulo-linux').textContent = missao.nome + (docker && !conserto() ? ', com Docker' : ''); $('guia-titulo').textContent = missao.nome;
  $('mexer').textContent = missao.mac ? 'Trocar de Mac' : missao.pecas ? 'Recomeçar' : naNuvem() ? 'Mudar a máquina' : 'Mexer nas peças';
  $('fim-texto').textContent = (FIM[missao.trilha] ?? '') + (!meta().length ? '' : meta().every(i => i.ok) ? ' Objetivo cumprido.' : ` A máquina ainda não atinge a meta: ${naNuvem() || missao.mac ? 'mude a configuração' : 'mexa nas peças'} e compare.`) + ' O terminal continua aberto para explorar.';
  $('outro').textContent = conserto() ? 'Próximo conserto' : 'Escolher outro objetivo';
  terminal.abrir(sistema(), naNuvem() ? maquinaVirtual(vm) : montagem, conserto() ? missao : { ...missao, docker }, reaberta);
}
function voltar(texto) { if (missao.cluster) return abrirLinux(); if (naNuvem()) { tela('nuvem'); salvar(); return desenharNuvem(); } if (missao.mac) { tela('mac'); salvar(); return desenharMac(); } tela('jogo'); salvar(); recado(texto); desenhar(); }

// ---- bancada
function recado(texto, erro = false) {
  $('texto').textContent = texto;
  $('recado').classList.toggle('erro', erro);
  $('acoes').innerHTML = mao ? `<button class="liga" id="encaixar">${mao.de ? 'Conectar' : 'Encaixar'}</button><button id="devolver">Devolver</button>` : '';
}
function medidor(nome, valor, fracao, ruim) {
  return `<div class="med${ruim ? ' ruim' : ''}">${nome}<div class="valor">${valor}</div><div class="trilho"><i style="width:${Math.min(100, fracao * 100)}%"></i></div></div>`;
}
/** O terceiro medidor mostra o que decide este objetivo. */
function medidorMeta() {
  const modelo = MODELOS[missao.modelo];
  if (missao.tela) { const f = montagem.cpu ? quadros(montagem, JOGOS.mundo, TELAS[missao.tela]).fps : 0; return medidor(`Jogo em ${missao.tela}`, `${num(f)} fps, pede ${missao.fps}`, f / missao.fps); }
  if (modelo) { const pede = modelo.arquivo + modelo.contexto; return medidor('VRAM', `${vram(montagem)} GB, pede ${num(pede, 1)}`, vram(montagem) / pede); }
  if (missao.raid) return medidor('Discos de dados', espelho(montagem) ? 'Dois iguais' : `${dados(montagem).length} de 2`, espelho(montagem) ? 1 : dados(montagem).length / 3);
  const gb = montagem.ram?.gb ?? 0;
  return missao.ram ? medidor('Memória', `${gb} GB, pede ${missao.ram}`, gb / missao.ram) : medidor('Memória', `${gb} GB`, gb / 64);
}

function listaCabos() {
  const linhas = cabosDe(montagem).toSorted((a, b) => ligados().includes(b.id) - ligados().includes(a.id)).map(c => ligados().includes(c.id)
    ? `<div class="posta"><b>${c.nome}</b>${cabos ? `<button id="tirar-cabo-${c.id}" data-soltar="${c.id}" aria-label="Soltar: ${c.nome}">Soltar</button>` : ''}</div>`
    : `<button class="peca" id="cabo-${c.id}" data-cabo="${c.id}" aria-pressed="${mao?.id === c.id}"><b>${c.nome}</b><small>${c.texto}</small></button>`);
  return (linhas.join('') || '<p>Cada cabo aparece aqui quando as peças das duas pontas estiverem no lugar.</p>') + (!cabos ? '<button id="cabos-mao">Ligar os cabos um a um</button>' : soltos().length ? '<button id="cabos-auto">Conectar todos de uma vez</button>' : '');
}

function desenhar() {
  const foco = document.activeElement?.id, gasto = preco(montagem), fonte = montagem.fonte?.watts, livre = missao.orcamento === Infinity;
  $('titulo').textContent = missao.nome;
  $('medidores').innerHTML =
    medidor(livre ? 'Gasto (R$)' : 'Orçamento (R$)', livre ? num(gasto) : `${num(gasto)} de ${num(missao.orcamento)}`, gasto / missao.orcamento, gasto > missao.orcamento) +
    medidor('Consumo', fonte ? `${consumo(montagem)} de ${num(fonte)} W` : `${consumo(montagem)} W`, fonte ? consumo(montagem) / fonte : 0, fonte < fonteMinima(montagem)) + medidorMeta();
  if (!abasDaqui().includes(aba)) aba = 'gabinete';
  $('abas').innerHTML = abasDaqui().map(t => [t, ABAS[t]]).map(([t, [nome]]) => `<button role="tab" id="aba-${t}" data-aba="${t}" aria-selected="${t === aba}" class="${(t === 'cabos' && cabosDe(montagem).length && !soltos().length) || montagem[t === 'gpu' ? 'gpu1' : t] || (t === 'gpu' && montagem.gpu2) ? 'feita' : ''}">${nome}</button>`).join('');
  $('dica').textContent = aba !== 'cabos' ? ABAS[aba][1] : cabos ? 'Pegue um cabo da lista e leve a ponta solta até o encaixe aceso. Se esquecer algum, a máquina mostra o defeito ao ligar.' : 'Os cabos entram sozinhos junto com as peças. Se quiser, solte todos e ligue um a um.';
  const pagina = PAGINAS.find(p => p.id === NO_CADERNO[aba]); $('aba-caderno').hidden = !pagina; if (pagina) { $('aba-caderno').dataset.caderno = pagina.id; $('aba-caderno').textContent = `No caderno: ${pagina.t}`; }
  const postas = Object.entries(montagem).filter(([, p]) => p.tipo === aba), repete = aba === 'gpu' || aba === 'disco', serve = p => p.tipo !== 'ram' || !!p.so === ehMini();
  $('pecas').innerHTML = aba === 'cabos' ? listaCabos() : postas.map(([slot, p]) => `<div class="posta">${foto(p)}<b>${p.nome}${aba === 'disco' ? slot === 'disco' ? ', sistema' : ', dados' : ''}</b>${p.tipo === 'gabinete' || p.fixo ? '' : `<button id="tirar-${slot}" data-tirar="${slot}" aria-label="Remover ${p.nome}">Remover</button>`}</div>`).join('') +
    PECAS.filter(p => p.tipo === aba && serve(p) && (repete || p !== montagem[aba])).map(p => `<button class="peca" id="peca-${p.id}" data-peca="${p.id}" aria-pressed="${mao === p}">${foto(p)}<b>${p.nome}</b><span class="preco">${reais(p.preco)}</span><small>${FICHA[p.tipo](p)}</small></button>`).join('');
  $('ligar').disabled = ocupado; $('pronta').hidden = livre; fotografar();
  $('aba-' + aba).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (foco) $(foco)?.focus();
}

// As fotos das peças saem do próprio 3D, uma por vez, para não travar a lista.
const fotos = new Map(); let revelando = false;
const foto = p => `<img class="foto" alt="" width="84" height="63" data-foto="${p.id}"${fotos.has(p.id) ? ` src="${fotos.get(p.id)}"` : ' hidden'}>`;
async function fotografar() {
  if (revelando) return; revelando = true;
  for (let i; cena && ['jogo', 'extra'].includes(document.body.dataset.tela) && (i = document.querySelector(':is(#pecas,#extra-lado) img[hidden]:not([data-erro])'));) {
    const id = i.dataset.foto;
    try { fotos.set(id, fotos.get(id) ?? cena.retrato(peca(id))); i.src = fotos.get(id); i.hidden = false; } catch (e) { console.warn(e); i.dataset.erro = 1; }
    await esperar(16);
  }
  revelando = false;
}
/** O gabinete é a única peça que não vai na mão: a troca é direta. */
function trocarGabinete(p) {
  const erro = encaixe(montagem, p), antes = Object.keys(montagem).length - 1, virou = !!p.mini !== ehMini();
  if (mao) devolver(); if (erro) { tocar('recusa'); recado(erro, true); return; }
  tocar('encaixe', 0, PESO.gabinete); cena?.ligar(false); mudar(instalar(montagem, p));
  recado(p.mini ? `${p.nome} na bancada, sem a tampa. Falta só a memória e o disco.${virou && antes > 0 ? ' As peças da torre voltaram para a prateleira.' : ''}` : virou ? 'Torre vazia na bancada. Aqui você escolhe cada peça.' : `${p.nome}: as peças foram junto.`);
  desenhar();
}

function pegar(p) {
  if (ocupado) return;
  if (p.tipo === 'gabinete') return trocarGabinete(p);
  mao = p; tocar('pegar'); cena?.ligar(false);
  if (p.de) cena?.puxar(p.id); else cena?.segurar(p, slotPara(montagem, p));
  recado(p.de ? `${p.nome}: leve a ponta até o encaixe aceso e clique.` : `${p.nome} na mão. Clique no encaixe aceso para instalar.`);
  desenhar();
}
function devolver() { const cabo = mao?.de; mao = null; tocar('soltar'); cena?.soltar(); recado(cabo ? 'Cabo solto de novo.' : 'Peça de volta na prateleira.'); desenhar(); }
/** Troca a montagem. Os cabos de uma peça que saiu se soltam junto. */
function mudar(nova) {
  if (mao?.de) { mao = null; cena?.soltar(); }
  if (cabos) cabos = cabosQueFicam(cabos, montagem, nova);
  montagem = nova; cena?.sincronizar(montagem, ligados()); salvar();
}
function mudarCabos(novos) { cabos = novos; cena?.sincronizar(montagem, ligados()); salvar(); }
function conectar(c) {
  mao = null; if (cena) cena.prender(); else tocar('cabo'); mudarCabos([...cabos, c.id]); // com o 3D, o clique soa quando o plugue chega ao fundo
  recado(soltos().length ? `${c.nome}: conectado.` : 'Todos os cabos no lugar. Aperte Ligar para testar.');
  desenhar(); $('pecas').querySelector('[data-cabo]')?.focus();
}

const falta = t => ['rede', 'nobreak', 'rack'].includes(t) ? false : t === 'gabinete' ? !!missao.watts && missao.watts < 100 && !ehMini() : t === 'gpu' ? (missao.modelo || missao.tela) && !vram(montagem) : t === 'disco' ? !montagem.disco || (missao.raid && dados(montagem).length < 2) : t === 'cabos' ? soltos().length > 0 : !montagem[t];
function encaixar() {
  if (!mao) return;
  if (mao.de) return conectar(mao);
  const p = mao, erro = encaixe(montagem, p);
  mao = null;
  if (erro) { tocar('recusa'); cena?.recusar(); recado(erro, true); return desenhar(); }
  tocar('encaixe', 0.2, PESO[p.tipo]); // o tempo de a peça chegar ao lugar
  const antes = Object.keys(montagem).length, slot = slotPara(montagem, p), trocou = !!montagem[slot];
  mudar(instalar(montagem, p));
  const cairam = trocou && Object.keys(montagem).length < antes;
  recado(cairam ? `${p.nome} no lugar. O que estava montado em cima da peça antiga voltou para a prateleira.` : slot === 'disco' ? 'Disco do sistema no lugar. É dele que o Linux vai carregar.' : p.tipo === 'disco' ? 'Disco de dados na gaveta da frente.' : ABAS[p.tipo][2] + (p.tipo !== 'fonte' ? '' : cabos ? ' Agora dá para puxar os cabos dela.' : ' Os cabos já foram para a placa-mãe e as outras peças.'));
  const proxima = abasDaqui().find(falta);
  if (proxima === 'cabos') recado('Peças no lugar. Agora ligue os cabos, um a um.');
  if (proxima) aba = proxima; else recado('Tudo no lugar. Aperte Ligar para testar.');
  desenhar();
}

function tirar(slot) {
  const antes = Object.keys(montagem).length;
  tocar('soltar'); cena?.ligar(false); mudar(remover(montagem, slot));
  recado(antes - Object.keys(montagem).length > 1 ? 'Peça removida, junto com o que estava montado em cima dela.' : 'Peça removida.');
  desenhar();
}

const esperar = ms => new Promise(r => setTimeout(r, ms));
async function ligar() {
  if (ocupado) return;
  if (mao) devolver();
  const d = defeito(montagem, cabos); tocar('botao');
  if (d) {
    if (d.slot === 'ram' && montagem.fonte && montagem.placa) tocar('semMemoria', 0.2);
    // Com energia e placa-mãe, a máquina chega a acender antes de cair.
    if (montagem.fonte && montagem.placa && !d.morta) { ocupado = true; desenhar(); cena?.ligar(true); recado('Ligando…'); await esperar(1300); cena?.ligar(false); ocupado = false; }
    if (document.body.dataset.tela !== 'jogo') return;
    aba = d.slot.replace(/\d/, ''); recado(d.texto, true);
    return desenhar();
  }
  ocupado = true; desenhar(); cena?.ligar(true); tocar('bipe', 1); recado('Ligando… memória e discos reconhecidos.');
  await esperar(1800);
  ocupado = false;
  if (document.body.dataset.tela !== 'jogo') return;
  recado('Máquina ligada.'); desenhar(); mostrarResultado();
}

const itensDe = lista => lista.map(x => `<li class="${x.ok ? '' : 'nao'}">${x.texto}</li>`).join('');
const barra = (nome, parte, valor, nota) => `<div class="barra"><span>${nome}</span><div class="trilho"><i style="width:${parte * 100}%"></i></div><span class="valor">${valor}</span><small>${nota}</small></div>`;
function barrasJogos() {
  return Object.values(JOGOS).map(j => { const r = Object.entries(TELAS).map(([t, x]) => [t, quadros(montagem, j, x)]), topo = Math.max(...r.map(([, q]) => q.fps)); return `<h3>${j.nome}</h3>` + r.map(([t, q]) => barra(t, q.fps / topo, `${num(q.fps)} fps`, `quem segura é ${q.limite === 'processador' ? 'o processador' : 'a ' + q.limite}`)).join(''); }).join('');
}
function barrasIA() {
  const testes = Object.values(MODELOS).map(m => [m, rodar(montagem, m)]), topo = Math.max(...testes.map(([, r]) => r.tps), 1);
  return '<h3>Modelos de IA nesta máquina</h3>' + testes.map(([m, r]) => barra(m.nome, r.tps / topo, r.tps ? num(r.tps, r.tps < 10 ? 1 : 0) + ' tok/s' : 'não roda', r.onde + (r.tps ? `, carrega em ${num(Math.max(1, r.carga))} s` : ''))).join('');
}
function mostrarResultado() {
  const itens = avaliar(montagem, missao), livre = missao.trilha === 'livre', jogos = missao.tela || livre, ia = missao.modelo || livre;
  if (!livre && itens.every(i => i.ok)) tocar('vitoria');
  $('veredito').textContent = livre ? 'Máquina ligada' : itens.every(i => i.ok) ? 'Objetivo cumprido' : 'Ligou, mas ainda não cumpre o objetivo';
  $('itens').innerHTML = itensDe(itens);
  $('barras').innerHTML = (jogos ? barrasJogos() : '') + (ia ? barrasIA() : '');
  const alvo = missao.modelo && rodar(montagem, MODELOS[missao.modelo]);
  $('fala').hidden = !alvo?.tps;
  $('nota').textContent = `Ligada o mês inteiro, esta máquina gasta uns ${reais(energiaMes(montagem))} de luz.` + (montagem.nobreak ? ` Se a luz cair, o nobreak segura uns ${num(autonomia(montagem))} minutos com ela trabalhando.` : '') + (jogos ? ' Os quadros por segundo são estimativas, com a RTX 3060 como referência.' : '') + (ia ? ' A velocidade da IA é estimada: banda da memória × 60% ÷ tamanho do modelo, em Q4 com 8 mil tokens de contexto.' : '') + (alvo?.tps ? ' A resposta acima é um texto pronto, escrito no ritmo calculado.' : '') + ' Os preços são valores do simulador, não cotação.';
  $('ir-linux').textContent = sistema() ? 'Abrir o terminal' : 'Instalar o Linux';
  $('resultado').showModal(); $('resultado').scrollTop = 0;
  if (alvo?.tps) { $('ritmo').textContent = `${MODELOS[missao.modelo].nome} respondendo a ${num(alvo.tps, 1)} tokens/s`; escrever(alvo.tps); }
}
// Um token tem uns 4 caracteres. O texto sai na velocidade calculada para a máquina.
function escrever(tps) {
  const vez = ++escrita, t0 = performance.now();
  const passo = t => {
    if (vez !== escrita || !$('resultado').open) return;
    const n = matchMedia('(prefers-reduced-motion: reduce)').matches ? RESPOSTA.length : Math.floor((t - t0) / 1000 * tps) * 4;
    $('resposta').textContent = RESPOSTA.slice(0, Math.max(0, n));
    if (n < RESPOSTA.length) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// ---- nuvem
const opcao = (nome, id, titulo, nota, preco) => `<label class="op"><input type="radio" name="${nome}" value="${id}"><b>${titulo}</b><small>${preco}</small><small>${nota}</small></label>`;
$('vm-regiao').insertAdjacentHTML('beforeend', REGIOES.map(r => opcao('regiao', r.id, r.nome, `${r.ms} ms até o Brasil`, r.fator === 1 ? 'preço base' : `+${num((r.fator - 1) * 100)}%`)).join(''));
$('vm-tamanho').insertAdjacentHTML('beforeend', TAMANHOS.map(t => opcao('tamanho', t.id, t.nome, `${t.nucleos} vCPUs, ${t.gb} GB${t.gpu ? `, ${t.gpu.vram} GB de VRAM` : ''}`, `${dinheiro(t.hora)}/h`)).join(''));
$('vm-portas').innerHTML = [[22, 'SSH (22)'], [80, 'HTTP (80)'], [443, 'HTTPS (443)']].map(([p, n]) => `<label><input type="checkbox" name="portas" value="${p}">${n}</label>`).join('');
$('vm-distro').innerHTML = Object.entries(DISTROS).map(([id, d]) => `<option value="${id}">${d.nome}</option>`).join('');
function desenharNuvem() {
  const f = $('painel').elements, t = TAMANHOS.find(x => x.id === vm.tamanho);
  f.regiao.value = vm.regiao; f.tamanho.value = vm.tamanho; f.horas.value = vm.horas; f.disco.min = linux?.distro === vm.distro ? linux.discoGB : 10; f.disco.value = vm.disco; f.distro.value = vm.distro;
  for (const c of f.portas) c.checked = vm.portas.includes(+c.value);
  $('titulo-nuvem').textContent = missao.nome;
  $('vm-disco-v').textContent = `${vm.disco} GB`; $('vm-horas-v').textContent = `${vm.horas} h por dia`;
  $('conta-valor').textContent = `${reais(custoMes(vm))} por mês`;
  $('conta-texto').textContent = `${dinheiro(t.hora * REGIOES.find(r => r.id === vm.regiao).fator)} por hora ligada, mais ${reais(vm.disco * 0.5)} do disco, que é cobrado mesmo com a máquina desligada.`;
  $('conta-itens').innerHTML = itensDe(avaliarNuvem(vm, missao));
  $('criar-vm').textContent = !linux ? 'Criar máquina' : linux.distro === vm.distro ? 'Ligar' : 'Recriar do zero';
}
$('painel').oninput = () => { const d = new FormData($('painel')); vm = { regiao: d.get('regiao'), tamanho: d.get('tamanho'), disco: +d.get('disco'), horas: +d.get('horas'), portas: d.getAll('portas').map(Number), distro: d.get('distro') }; desenharNuvem(); };
$('painel').onsubmit = e => e.preventDefault();
$('criar-vm').onclick = () => {
  const r = REGIOES.find(x => x.id === vm.regiao);
  if (linux?.distro !== vm.distro) linux = novoLinux({ usuario: vm.distro, host: 'nuvem', disco: 'vm', distro: vm.distro, vm: true }, maquinaVirtual(vm));
  linux = { ...linux, grupo: vm.portas, regiao: r.nome, ms: r.ms, discoGB: vm.disco };
  abrirLinux();
};

// ---- loja do Mac mini
const tamanhoSsd = v => v < 1000 ? v + ' GB' : v / 1000 + ' TB', mais = n => n ? '+ ' + reais(n) : 'incluído';
const escolhasMac = (nome, titulo, lista) => `<fieldset><legend>${titulo}</legend><div class="${nome === 'chip' ? '' : 'pares'}">${lista.map(x => opcao(nome, ...x)).join('')}</div></fieldset>`;
let macAberto = false;
function abrirMac(v) { macAberto = v; cena?.abrirMac(v); $('por-dentro').textContent = v ? 'Fechar o Mac' : 'Ver por dentro'; }
function desenharMac() {
  const k = MAC_CHIPS.find(x => x.id === mac.chip), foco = document.activeElement?.name && [document.activeElement.name, document.activeElement.value], ia = missao.modelo && MODELOS[missao.modelo], r = ia && rodar(montagem, ia);
  $('titulo-mac').textContent = missao.nome;
  $('mac-escolhas').innerHTML = escolhasMac('chip', 'Chip', MAC_CHIPS.map(x => [x.id, x.nome, `${x.nucleos} núcleos de CPU, ${x.gpu} de GPU. ${x.para}`, `desde ${reais(x.preco)}`])) +
    escolhasMac('gb', 'Memória unificada', k.mems.map(v => [v, `${v} GB`, `${k.banda(v)} GB/s, uns ${num(memoriaGpuMac(v))} GB para a GPU`, mais(extraMac.gb(k, v))])) +
    escolhasMac('ssd', 'Armazenamento', k.ssds.map(v => [v, tamanhoSsd(v), `sobram uns ${num(v * 0.92 - 20)} GB para você`, mais(extraMac.ssd(k, v))])) +
    escolhasMac('rede', 'Rede', [[2.5, '2,5 Gb/s', 'mais que o roteador da maioria das casas', mais(0)], [10, '10 Gb/s', 'para quem tem um servidor de arquivos', mais(extraMac.rede(10))]]);
  for (const [n, v] of Object.entries(mac)) $('loja-mac').elements[n].value = v;
  if (foco) $('loja-mac').querySelector(`[name="${foco[0]}"][value="${foco[1]}"]`)?.focus({ preventScroll: true });
  $('mac-preco').textContent = reais(precoMac(mac));
  $('mac-texto').textContent = `${k.nome}, ${mac.gb} GB e ${tamanhoSsd(mac.ssd)}. ` + (ia ? r.tps ? `O ${ia.nome} responde a uns ${num(r.tps, r.tps < 10 ? 1 : 0)} tokens por segundo.` : `O ${ia.nome} não cabe: ele pede ${num(ia.arquivo + ia.contexto, 1)} GB, e a GPU só pode usar uns ${num(memoriaGpuMac(mac.gb))}.` : `O Docker Desktop pode usar até ${mac.gb / 2} GB, metade da memória.`);
  $('mac-itens').innerHTML = itensDe(avaliar(montagem, missao));
  $('comprar').textContent = sistema() ? 'Ligar' : 'Escolher este Mac';
}
$('loja-mac').onsubmit = e => e.preventDefault();
$('loja-mac').onchange = () => { const d = new FormData($('loja-mac')); mac = acertarMac(Object.fromEntries(d)); montagem = maquinaMac(mac); cena?.sincronizar(montagem, []); salvar(); desenharMac(); };
$('por-dentro').onclick = () => abrirMac(!macAberto);
$('comprar').onclick = () => abrirLinux();

// ---- trilhas
const daTrilha = t => objetivos.filter(m => m.trilha === t && (t !== 'conserto' || !$('op-filtro').value || ($('op-filtro').value === 'aws' ? m.aws : $('op-filtro').value === 'cluster' ? m.cluster : $('op-filtro').value === (m.docker ? 'com' : 'sem'))));
/** Sem uma escolha da pessoa, vale o modo mais comum do objetivo marcado. */
const sugerirDocker = m => { if (!mexeuDocker) $('op-docker').value = m.docker ? 'com' : 'sem'; };
const escolhas = m => ({ docker: m.docker !== undefined && $('op-docker').value === 'com', cabos: $('op-cabos').value === 'mao' ? [] : null });
function mostrarTrilha(t) {
  trilha = t;
  $('modo-cabos').hidden = ['mini', 'nuvem', 'aws', 'hardware', 'conserto'].includes(t); $('modo-docker').hidden = ['mini', 'jogos', 'aws', 'cluster', 'hardware', 'conserto'].includes(t); $('modo-filtro').hidden = t !== 'conserto';
  const lista = daTrilha(t), prontos = feitos(), marcado = lista.includes(missao) ? missao : lista.find(m => !prontos.includes(m.id)) ?? lista[0];
  $('trilhas').innerHTML = Object.entries(TRILHAS).map(([id, [nome]]) => `<button type="button" role="tab" id="trilha-${id}" data-trilha="${id}" aria-selected="${id === t}">${nome}</button>`).join('');
  const todos = objetivos.filter(m => m.trilha === t), ja = todos.filter(m => prontos.includes(m.id)).length;
  $('trilha-texto').textContent = TRILHAS[t][1] + (ja ? ` Você já fez ${ja} de ${todos.length}.` : '');
  const lado = m => (m.nivel && m.nivel + (m.docker ? ', com Docker' : m.aws && t === 'conserto' ? ', com AWS' : m.cluster && t === 'conserto' ? ', cluster' : '')) ?? (m.mes ? `até ${reais(m.mes)} por mês` : `até ${reais(m.orcamento)}`), alvo = m => m.modelo ? ` Meta: ${MODELOS[m.modelo].nome} a ${m.tps} tokens por segundo.` : m.tela ? ` Meta: ${m.fps} quadros por segundo em ${m.tela}.` : '';
  $('missoes').innerHTML = lista.map(m => `<label class="missao"><input type="radio" name="missao" id="missao-${m.id}" value="${m.id}"${m === marcado ? ' checked' : ''}><b class="${prontos.includes(m.id) ? 'feita' : ''}">${m.nome}</b><span class="preco">${lado(m)}</span><span>${m.resumo}${alvo(m)}</span></label>`).join('');
  $('missoes').scrollTop = 0; sugerirDocker(marcado);
  const b = $('missao-' + marcado.id).closest('label'); if (b.offsetTop + b.offsetHeight > $('missoes').clientHeight) b.scrollIntoView({ block: 'nearest' });
}
function comecar(m, d = {}) {
  missao = m; docker = !!d.docker; cabos = d.cabos ?? null; montagem = d.montagem ?? {}; linux = d.linux ?? null; vm = d.vm ?? { ...VM }; mac = d.mac ?? { ...MAC };
  if (m.quiz || m.caso || (m.monta && !linux?.cluster)) { tela('extra'); return oficio.abrir(m, !!cabos); }
  if (m.pecas) { montagem = deLista(m.pecas); linux ??= servidorQuebrado(m, montagem); return abrirLinux(d.reaberta); }
  if (missao.mac) { montagem = maquinaMac(mac); tela('mac'); $('loja-mac').scrollTop = 0; salvar(); return desenharMac(); }
  if (naNuvem()) { tela('nuvem'); $('painel').scrollTop = 0; if (linux) salvar(); return desenharNuvem(); }
  montagem = { gabinete: peca('gtorre'), ...montagem }; aba = abasDaqui().find(falta) ?? 'gabinete';
  tela('jogo'); salvar();
  recado((Object.keys(montagem).length > 1 ? 'Montagem de volta como você deixou.' : missao.watts ? 'Este objetivo pede pouca energia. Troque a torre por um mini PC na aba Gabinete.' : 'O gabinete está aberto e vazio.') + ' Escolha uma peça da lista. Arraste a bancada para girar.');
  desenhar();
}

$('simular').onclick = () => { tela('opcoes'); mostrarTrilha(TRILHAS[missao.trilha] && carregar() ? missao.trilha : trilha); $('trilha-' + trilha).focus(); };
$('continuar').onclick = () => { const d = carregar(); if (!d) return; comecar(d.missao, d); if (d.noLinux && !missao.pecas && (naNuvem() || missao.mac || !defeito(montagem, cabos))) abrirLinux(d.reaberta); };
$('trilhas').onclick = e => { const b = e.target.closest('button'); if (b) { mostrarTrilha(b.dataset.trilha); $('trilha-' + trilha).focus(); } };
$('voltar').onclick = () => tela('inicio');
$('livre').onclick = () => comecar(achar('livre'), escolhas(achar('livre')));
$('missoes').onchange = e => sugerirDocker(achar(e.target.value));
$('op-docker').onchange = () => { mexeuDocker = true; };
$('op-filtro').onchange = () => mostrarTrilha('conserto');
$('escolha').onsubmit = e => { e.preventDefault(); const m = achar(new FormData(e.target).get('missao')); comecar(m, m.trilha === 'conserto' ? {} : escolhas(m)); };
for (const id of ['sair', 'sair-linux', 'sair-nuvem', 'sair-mac', 'sair-extra']) $(id).onclick = () => tela('inicio');
$('ligar').onclick = ligar;
$('abas').onclick = e => { const t = e.target.closest('[data-aba]'); if (t) { aba = t.dataset.aba; desenhar(); $('loja').scrollTop = 0; } };
$('pecas').onclick = e => {
  const b = e.target.closest('button'); if (!b || ocupado) return;
  if (b.dataset.tirar) return tirar(b.dataset.tirar);
  if (b.id === 'cabos-mao') { tocar('soltar'); mudarCabos([]); recado('Cabos soltos. Comece pelo maior, o de 24 pinos.'); desenhar(); $('loja').scrollTop = 0; return; }
  if (b.id === 'cabos-auto') { if (mao) devolver(); tocar('cabo'); mudarCabos(null); recado('Todos os cabos no lugar. Aperte Ligar para testar.'); return desenhar(); }
  if (b.dataset.soltar) { if (mao) devolver(); tocar('soltar'); cena?.ligar(false); mudarCabos(cabos.filter(id => id !== b.dataset.soltar)); recado('Cabo solto.'); return desenhar(); }
  const p = b.dataset.cabo ? mao?.id === b.dataset.cabo ? mao : cabosDe(montagem).find(c => c.id === b.dataset.cabo) : peca(b.dataset.peca); mao === p ? devolver() : pegar(p);
};
$('pronta').onclick = () => { if (ocupado) return; mao = null; tocar('encaixe', 0.2, 1); cena?.soltar(); mudar(deLista(missao.pronta)); if (soltos().length) aba = 'cabos'; recado('Uma das montagens que cumprem o objetivo. ' + (soltos().length ? 'Agora ligue os cabos, um a um.' : 'Clique em cada peça para ver por que ela está aí, ou aperte Ligar.')); desenhar(); };
$('acoes').onclick = e => { if (e.target.id === 'encaixar') encaixar(); if (e.target.id === 'devolver') devolver(); };
$('ajustar').onclick = () => $('resultado').close();
$('ir-linux').onclick = () => { $('resultado').close(); abrirLinux(); };
$('mexer').onclick = () => missao.mac ? voltar() : missao.pecas ? comecar(missao) : voltar('Máquina desligada para mexer nas peças. O sistema continua guardado no disco.');
$('outro').onclick = () => { const x = proximo(); if (x) return comecar(x); const l = daTrilha(missao.trilha), m = l[l.indexOf(missao) + 1]; if (conserto() && m) return comecar(m); tela('opcoes'); mostrarTrilha(TRILHAS[missao.trilha] ? missao.trilha : trilha); if (m) $('missao-' + m.id).checked = true; };
$('sair-partida').onclick = () => { cena?.esforco(false); tela('linux'); terminal.voltar(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && mao && !$('caderno').open) devolver(); });
const caderno = criarCaderno($('caderno'));
addEventListener('click', e => { const b = e.target.closest('[data-caderno]'); if (b) caderno.abrir(b.dataset.caderno); });
$('continuar').hidden = !carregar();

// o botão de som fica ao lado do caderno em todas as telas, e no rodapé dos jogos
const SOM = '<button type="button" class="som" aria-label="Som"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="ondas" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="corte" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>';
for (const b of document.querySelectorAll('.ver-caderno')) b.insertAdjacentHTML('afterend', SOM);
$('sair-partida').insertAdjacentHTML('beforebegin', SOM);
function pintarSom() { for (const b of document.querySelectorAll('.som')) { b.setAttribute('aria-pressed', !emSilencio()); b.title = emSilencio() ? 'Ligar o som' : 'Silenciar'; } }
addEventListener('click', e => { if (!e.target.closest('.som')) return; silenciar(!emSilencio()); pintarSom(); tocar('certo'); });
pintarSom();

// Tudo funciona pelos botões mesmo se o 3D falhar.
try {
  await Promise.race([Promise.all([document.fonts.load('700 40px "Saira Semi Condensed"'), document.fonts.load('600 40px "Saira Semi Condensed"')]), esperar(2500)]).catch(() => {});
  const { criarCena } = await import('./cena.js');
  cena = criarCena($('cena'), { aoEncaixar: () => document.body.dataset.tela === 'extra' ? oficio.encaixar() : encaixar(), aoTocarPeca: slot => { if (document.body.dataset.tela === 'extra') return oficio.tocar(slot); if (document.body.dataset.tela !== 'jogo') return; aba = slot.replace(/\d/, ''); desenhar(); } });
  arrumarCena(); if (document.body.dataset.tela === 'extra') oficio.redesenhar();
  $('aviso3d').hidden = true;
} catch (e) {
  console.error(e);
  $('aviso3d').textContent = 'Este navegador não conseguiu abrir o 3D. Você ainda pode montar pelos botões.';
}
