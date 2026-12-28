// Tela da máquina ligada: BIOS, instalador, terminal, editor nano, guia e pistas. As regras ficam em linux.js e roteiros.js.
import { DISCOS, gpus } from './regras.js';
import { novoLinux, novoMac, iniciar, executar, completar, gravar, prompt, promptCor, boasVindas, interromper } from './linux.js';
import { colarVim, novoVim, teclar, textoVim } from './vim.js';
import { passos } from './roteiros.js';
import { DISTROS, ROCKY, SERVICOS, caminho as resolver, distro, existe, ipDe, janela, unidade } from './sistema.js';
import { criarNavegador, h } from './navegador.js';
import { desenharPainel } from './painel.js';
import { emulador } from './aws.js';
import { painelCluster } from './cluster.js';
import { tocar } from './som.js';

const $ = id => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(pointer: fine)');
const TELAS = ['assistente', 'bios', 'instalador', 'term', 'nano', 'vim', 'web', 'mapa'];
// As 8 cores normais e as 8 fortes de cada terminal: a paleta do Ubuntu, a do GNOME (Fedora) e a do console do kernel. Tons escuros demais para ler foram clareados.
const CONSOLE = ['#767676', '#ff5555', '#00c400', '#c87a1e', '#7878ff', '#d65cd6', '#00b4b4', '#b8b8b8', '#8a8a8a', '#ff5555', '#55ff55', '#ffff55', '#7c7cff', '#ff55ff', '#55ffff', '#ffffff'];
const PALETAS = {
  ubuntu: ['#8f8a90', '#f4635b', '#6cc417', '#c4a000', '#729fcf', '#b989b4', '#06b8bb', '#d3d7cf', '#9b979c', '#ff6b63', '#8ae234', '#fce94f', '#8ab4e8', '#d3a4cd', '#34e2e2', '#eeeeec'],
  fedora: ['#85838c', '#f66151', '#2ec27e', '#cd9309', '#5b9cf0', '#c061cb', '#2aa1b3', '#d0cfcc', '#8b8992', '#f66151', '#33d17a', '#e9ad0c', '#62a0ea', '#dc8add', '#33c7de', '#ffffff'],
  debian: CONSOLE, arch: CONSOLE, rocky: CONSOLE,
  macos: ['#7f7f7f', '#ff6e67', '#5ff967', '#e5bf4a', '#6fa8ff', '#ff77ff', '#5fd7e0', '#d7d7d7', '#8a8a8a', '#ff6e67', '#5ff967', '#fefb67', '#7db8ff', '#ff77ff', '#5ffdff', '#ffffff'],
  nuvem: ['#7d8ea3', '#ff8a7d', '#6fdc8c', '#ffd21f', '#7db8ff', '#d7a6ff', '#6fdcdc', '#e8eef6', '#8fa0b5', '#ff8a7d', '#6fdc8c', '#ffd21f', '#7db8ff', '#d7a6ff', '#6fdcdc', '#ffffff'],
};
let CORES = PALETAS.nuvem;

/** Escreve um texto com códigos de cor ANSI, como um terminal de verdade. */
function pintar(alvo, t) {
  let e = {};
  const partes = t.split(/\x1b\[([\d;]*)m/);
  alvo.replaceChildren();
  partes.forEach((p, i) => {
    if (i % 2) {
      const n = p.split(';').map(Number);
      for (let k = 0; k < n.length; k++) {
        if (n[k] === 38 && n[k + 1] === 2) { e.cor = `rgb(${n.slice(k + 2, k + 5)})`; k += 4; } else if (!n[k]) e = {}; else if (n[k] === 1) e.forte = true; else if (n[k] === 7) e.inverso = true; else if (n[k] >= 30 && n[k] < 38) e.n = n[k] - 30; else if (n[k] >= 90 && n[k] < 98) e.n = n[k] - 82;
      }
    } else if (p) {
      if (!Object.keys(e).length) return alvo.append(p);
      const x = document.createElement('span');
      x.textContent = p;
      if (e.cor) x.style.color = e.cor; else if (e.n !== undefined) x.style.color = CORES[e.forte && e.n < 8 ? e.n + 8 : e.n]; // negrito puxa a cor forte
      if (e.forte) x.style.fontWeight = 600;
      if (e.inverso) { x.style.background = 'var(--texto)'; x.style.color = 'var(--tela)'; }
      alvo.append(x);
    }
  });
}

/** aoMudar(s): estado novo para salvar. aoCarregar(bool): o modelo está gerando. aoDesligar(): sai do Linux. aoJogar(): abre o jogo. aoConcluir(): roteiro ou conserto completo. */
export function criarTerminal({ aoMudar, aoCarregar, aoDesligar, aoJogar, aoConcluir }) {
  let s = null, m = null, missao = null, vez = 0, ocupado = false, soltar = () => {}, noHistorico = 0, edicao = null, vi = null, aberto = '', vistas = 0, pronto = false, calado = false;

  const mudou = x => { s = x; aoMudar(s); };
  const web = criarNavegador({ estado: () => ({ s, m }), aoCarregar, aoMudar: x => { mudou(x); guia(); } });
  function mostrar(id) {
    for (const x of TELAS) $(x).hidden = x !== id;
    $('janelas').hidden = id === 'assistente' || id === 'bios' || id === 'instalador';
    $('aba-term').setAttribute('aria-selected', id !== 'web' && id !== 'mapa'); for (const x of ['web', 'mapa']) $('aba-' + x).setAttribute('aria-selected', id === x);
  }
  const esperar = ms => new Promise(r => { const t = setTimeout(r, ms); soltar = () => { clearTimeout(t); r(); }; });
  const quadro = () => new Promise(requestAnimationFrame);
  const focar = () => { if (mouse.matches && !$('term').hidden) $('cmd').focus({ preventScroll: true }); };
  const sinal = () => aberto ? '>' : promptCor(s);

  function escrever(t, c = '') {
    const d = document.createElement('div');
    d.className = c; pintar(d, t);
    $('saida').append(d);
    while ($('saida').childElementCount > 600) $('saida').firstChild.remove();
    rolar();
    return d;
  }
  function ecoar(linha) { const d = escrever(sinal() + ' ', 'eco'), b = document.createElement('b'); b.textContent = linha; d.append(b); }
  const rolar = () => { $('term').scrollTop = $('term').scrollHeight; };

  async function imprimir(x, minha) {
    if (x.ritmo) {
      const d = escrever(''), t0 = performance.now();
      aoCarregar(true, x.nos);
      for (let n = 0; n < x.t.length && minha === vez;) {
        n = calmo.matches ? x.t.length : Math.floor((performance.now() - t0) / 1000 * x.ritmo / 4) * 4; // de token em token
        d.textContent = x.t.slice(0, n); rolar();
        await quadro();
      }
      aoCarregar(false);
    } else if (x.barra) {
      const d = escrever('', 'tabela'), t0 = performance.now();
      for (let f = 0; f < 1 && minha === vez;) {
        f = Math.min(1, (performance.now() - t0) / x.ms);
        d.textContent = `${x.barra} ${String(Math.round(f * 100)).padStart(3)}% ▕${'█'.repeat(Math.round(f * 16)).padEnd(16)}▏ ${(f * x.gb).toFixed(1)}/${x.gb} GB`;
        await quadro();
      }
    } else {
      if (x.t || x.nl !== false) escrever(x.t ?? '', x.c);
      if (x.nos) aoCarregar(true, x.nos);
      if (x.ms) await esperar(x.ms);
      if (x.nos) aoCarregar(false);
    }
  }

  const travar = v => { ocupado = v; $('linha').classList.toggle('ocupada', v); if (!v) { pintar($('prompt'), sinal()); if (!s?.py && !s?.dentro?.py && !s?.chat) $('janela-titulo').textContent = !s || s.fora ? 'notebook' : s.distro === 'macos' ? `${s.usuario} — -zsh — 80×24` : prompt(s).replace(/^\[|[\]$#]+$/g, '').replace(':', s.distro === 'ubuntu' ? ': ' : ':'); focar(); rolar(); } };

  async function correr(linha) {
    const minha = ++vez;
    ecoar(linha);
    const tudo = aberto ? aberto + '\n' + linha : linha, r = executar(s, tudo, m);
    if (r.mais) { aberto = tudo; return travar(false); }
    aberto = ''; travar(true);
    for (const x of r.saida) { await imprimir(x, minha); if (minha !== vez) break; }
    if (minha !== vez) { // cancelado: o comando não valeu, só fica no histórico
      if (!s) return;
      s = { ...s, historico: r.s.historico };
      return travar(false);
    }
    missao.tique?.(r.s);
    mudou(r.s); noHistorico = s.historico.length;
    const { acao } = r;
    if (acao?.tipo === 'limpar') $('saida').replaceChildren();
    if (acao?.tipo === 'desligar' && !missao.pecas) return aoDesligar(); // sem bancada para voltar, só religa
    if (acao?.tipo === 'reiniciar' || acao?.tipo === 'desligar') return ligar();
    if (acao?.tipo === 'nano') abrirNano(acao); else if (acao?.tipo === 'vim') abrirVim(acao);
    guia(); travar(false);
    if (acao?.tipo === 'web') { mostrar('web'); web.ir(acao.url); }
    if (acao?.tipo === 'nano') $('nano-texto').focus(); else if (acao?.tipo === 'vim') $('vim-tecla').focus();
    if (acao?.tipo === 'jogar') aoJogar();
  }
  function cancelar() { if (!ocupado) return; vez++; soltar(); escrever('^C'); aoCarregar(false); }

  /** manter: a máquina já estava ligada. Vale para o emulador da AWS, que mora na memória, e para quem saiu e voltou (reaberta). */
  async function ligar(primeira, manter, reaberta) {
    const minha = ++vez, d = distro(s), verde = '[\x1b[32m  OK  \x1b[0m]';
    mudou(manter ? { ...s, chat: null, py: null, dentro: null } : iniciar(s, m)); aberto = ''; vi = edicao = null; const tema = s.vm ? 'nuvem' : s.distro; $('monitor').dataset.tema = tema; CORES = PALETAS[tema]; noHistorico = s.historico.length; calado = reaberta; guia(); calado = false; mostrar('term'); web.limpar(s); $('saida').replaceChildren(); travar(true);
    const mac = s.distro === 'macos', linhas = manter ? [] : mac ? ['Iniciando o macOS...', `${d.nome}, ${m.cpu.nome}, ${m.ram.gb} GB`] : s.vm
      ? [`${primeira ? 'Criando' : 'Ligando'} a máquina em ${s.regiao}...`, `${verde} ${d.nome} iniciado`, `${verde} Endereço público: \x1b[1m${ipDe(s)}\x1b[0m`, '\nEste é o terminal do seu notebook. O servidor está longe daqui: entre nele por SSH.\n']
      : [`Loading Linux ${d.kernel} ...`, 'Loading initial ramdisk ...', ...(s.kernelLog ?? []).map(x => `[    2.41] ${x}`), ...Object.entries(s.servicos).filter(([, x]) => x.on || x.falha).map(([n, x]) => x.on ? `${verde} Started ${unidade(s, n)}.service - ${SERVICOS[n]?.nome ?? n}.` : `[\x1b[31mFAILED\x1b[0m] Failed to start ${unidade(s, n)}.service - ${SERVICOS[n]?.nome ?? n}.`), `${verde} Reached target ${janela(s) ? 'Graphical Interface' : 'Multi-User System'}.`];
    if (!manter && !mac && !s.vm) tocar('bipe');
    for (const t of linhas) {
      escrever(t); await esperar(mac ? 650 : s.vm ? 420 : 190);
      if (minha !== vez) return;
    }
    if (reaberta) escrever('Você voltou. A máquina continuou ligada, do jeito que estava.', 'dica');
    else if (!s.vm) {
      await esperar(500); if (minha !== vez) return;
      if (mac || janela(s)) $('saida').replaceChildren(); else escrever('');
      const ola = boasVindas(s, m); if (ola) escrever(ola);
      escrever('Digite help para ver os comandos. O guia mostra por onde ir.', 'dica');
    }
    travar(false);
  }

  // ---- editor
  function abrirNano({ caminho, texto, root }) {
    edicao = { caminho, root };
    const passo = missao.pistas ? null : passos(s, m, missao).find(p => !p.ok);
    edicao.exemplo = passo?.exemplo;
    $('nano-exemplo').hidden = !edicao.exemplo;
    $('nano-nome').textContent = caminho; $('nano-aviso').textContent = ''; $('nano-texto').value = texto;
    mostrar('nano');
  }
  function salvarNano() {
    const copia = structuredClone(s), t = $('nano-texto').value, e = gravar(copia, edicao.caminho, t && !t.endsWith('\n') ? t + '\n' : t, edicao.root);
    $('nano-aviso').textContent = e === 'Permission denied' ? 'Permission denied. Esse arquivo é do sistema: saia e abra de novo com sudo nano.' : e ?? 'Salvo.';
    if (!e) { mudou(copia); guia(); }
  }
  function fecharNano() { edicao = vi = null; mostrar('term'); travar(false); }

  // ---- vim: as regras ficam em vim.js; aqui, só a tela e o teclado
  const REALCE = {
    py: /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|try|except|finally|raise|pass|break|continue|lambda|yield|global|None|True|False|is|print|assert|del)\b|\b(\d[\d.]*)\b/gm,
    html: /(<!--.*?-->)|("[^"]*")|(<\/?[\w!]+|\/?>)|(&\w+;)/g,
    sh: /((?:^|\s)#.*$)|("(?:\\.|[^"\\])*"|'[^']*')|\b(if|then|else|elif|fi|for|in|do|done|while|case|esac|function|set|export|echo|exit|return|server|listen|location|root|index|server_name|proxy_pass|http|events|services|image|ports|volumes|environment|restart|FROM|COPY|RUN|CMD|EXPOSE|WORKDIR)\b|(\$\{?\w+\}?|\b\d+\b)/gm,
  };
  const DICAS_VIM = { normal: 'Modo normal: cada tecla é um comando. i começa a escrever, dd apaga a linha, u desfaz e :wq salva e sai.', insert: 'Modo de inserção: escreva à vontade. Esc volta ao modo normal.', cmd: 'Enter confirma e Esc desiste. :w salva, :q sai, :q! sai sem salvar e /texto procura.', visual: 'Seleção: mova o cursor e use y para copiar, d para apagar ou > para recuar.' };
  function abrirVim(a) {
    const passo = missao.pistas ? null : passos(s, m, missao).find(p => !p.ok);
    edicao = { exemplo: passo?.exemplo }; vi = { a, topo: 0, v: novoVim({ ...a, caminho: a.mostra }) };
    $('vim-exemplo').hidden = !edicao.exemplo; $('vim-tecla').value = ''; mostrar('vim'); desenharVim();
  }
  function desenharVim() {
    const { v } = vi, tela = $('vim-tela'), alto = parseFloat(getComputedStyle(tela).lineHeight), cabem = Math.max(3, Math.floor(tela.clientHeight / alto));
    const re = REALCE[{ py: 'py', html: 'html', htm: 'html' }[v.ext] ?? (/^#!.*python/.test(v.l[0]) ? 'py' : 'sh')], visual = v.modo === 'visual' || v.modo === 'vlinha';
    let ache = null; if (v.busca) try { ache = new RegExp(v.busca, 'g'); } catch { /* busca com sinal solto */ }
    const [a, b] = visual ? [v.ini, v].sort((p, q) => p.y - q.y || p.x - q.x) : [];
    if (v.y < vi.topo) vi.topo = v.y; if (v.y >= vi.topo + cabem) vi.topo = v.y - cabem + 1;
    const linha = y => {
      const t = v.l[y], d = document.createElement('div'), cl = Array(t.length + 1).fill('');
      for (const x of t.matchAll(re)) cl.fill(['c', 's', 'k', 'n'][x.slice(1).findIndex(Boolean)] ?? '', x.index, x.index + x[0].length);
      if (ache) for (const x of t.matchAll(ache)) if (x[0]) cl.fill('ach', x.index, x.index + x[0].length);
      if (visual && y >= a.y && y <= b.y) cl.fill('sel', v.modo === 'vlinha' || y > a.y ? 0 : a.x, v.modo === 'vlinha' || y < b.y ? t.length + 1 : b.x + 1);
      if (y === v.y && v.modo !== 'cmd') cl[v.x] = 'cur';
      if (v.nu) d.append(elemento('span', String(y + 1).padStart(3) + ' ', { className: 'nu' }));
      for (let i = 0; i <= t.length;) { let f = i + 1; while (f <= t.length && cl[f] === cl[i] && cl[i] !== 'cur') f++; const x = t.slice(i, f) + (f > t.length && cl[i] ? ' ' : ''); if (x) d.append(cl[i] ? elemento('span', x, { className: cl[i] }) : x); i = f; }
      return d;
    };
    for (;;) { // linha comprida quebra em várias: sobe até o cursor aparecer inteiro
      tela.replaceChildren(...Array.from({ length: cabem }, (_, i) => vi.topo + i < v.l.length ? linha(vi.topo + i) : elemento('div', '~', { className: 'til' })));
      const c = tela.querySelector('.cur')?.getBoundingClientRect(); if (!c || vi.topo >= v.y || c.bottom <= tela.getBoundingClientRect().bottom + 1) break; vi.topo++;
    }
    const msg = $('vim-msg'); msg.className = v.erro ? 'erro' : '';
    if (v.modo === 'cmd') msg.replaceChildren(v.cmd, elemento('span', ' ', { className: 'cur', style: 'background:var(--texto)' })); else msg.replaceChildren(v.modo === 'normal' ? v.msg : elemento('b', { insert: '-- INSERT --', visual: '-- VISUAL --', vlinha: '-- VISUAL LINE --' }[v.modo]));
    $('vim-regua').textContent = `${v.pend.join('').slice(0, 10).padEnd(6)}${v.y + 1},${v.l[v.y].length ? v.x + 1 : '0-1'}`.padEnd(18) + (v.l.length <= cabem ? 'All' : !vi.topo ? 'Top' : vi.topo + cabem >= v.l.length ? 'Bot' : Math.round(vi.topo / (v.l.length - cabem) * 100) + '%');
    $('vim-dica').textContent = v.recado ?? DICAS_VIM[v.modo === 'vlinha' ? 'visual' : v.modo];
  }
  function gravarVim(como) {
    const { v, a } = vi, p = como ? resolver(s, como) : a.caminho, nome = como ?? a.mostra;
    if (!p) { v.msg = 'E32: No file name'; v.erro = true; v.recado = 'Dê um nome ao salvar: :w notas.txt'; return false; }
    const copia = structuredClone(s), t = textoVim(v), nova = !existe(s, p), e = gravar(copia, p, t, a.root);
    if (e) { v.msg = `"${nome}" E212: Can't open file for writing`; v.erro = true; v.recado = e === 'Permission denied' ? 'Esse arquivo é do sistema. Saia com :q! e abra de novo com sudo vim.' : 'A pasta não existe ou o disco encheu. Saia com :q! e confira.'; return false; }
    v.msg = `"${nome}" ${nova ? '[New] ' : ''}${t ? v.l.length : 0}L, ${new Blob([t]).size}B written`; v.sujo = false; v.recado = undefined; if (!a.caminho) { a.caminho = p; a.mostra = nome; }
    mudou(copia); guia(); return true;
  }
  function teclaVim(...ks) {
    for (const k of ks) {
      if (!vi) return;
      const { v } = vi; teclar(v, k);
      if (v.acao) { const { gravar: g, como, sair } = v.acao; v.acao = null; if ((!g || gravarVim(como)) && sair) return fecharNano(); }
    }
    desenharVim();
  }

  // ---- guia
  const elemento = (tag, texto, extra) => Object.assign(document.createElement(tag), { textContent: texto, ...extra });
  function terminar(titulo, texto) { $('fim').hidden = false; $('fim-titulo').textContent = titulo; if (texto) $('fim-texto').textContent = texto; $('guia').scrollTop = $('guia').scrollHeight; if (!pronto) { pronto = true; if (!calado) tocar('vitoria'); aoConcluir(); } }
  function guiaConserto() {
    const ok = missao.ok(structuredClone(s), m); // conferir abre o site, e isso escreve no log
    $('passos').replaceChildren(); $('fim').hidden = true; $('pistas').hidden = false;
    $('guia-texto').textContent = missao.aws && !emulador(s) ? 'O emulador parou, e o defeito sumiu com ele: tudo mora na memória. Aperte Recomeçar para receber o problema de volta.' : missao.resumo;
    const mais = vistas < missao.pistas.length && !pronto && !ok;
    $('pistas').replaceChildren(...missao.pistas.slice(0, vistas).map(p => { const e = elemento('p', ''); e.append(...p.split('`').map((t, i) => i % 2 ? elemento('code', t) : t)); return e; }), ...(mais ? [elemento('button', vistas ? 'Mais uma pista' : 'Ver uma pista', { id: 'mais-pista', onclick() { vistas++; guia(); $('mais-pista')?.focus(); } })] : []));
    if (ok || pronto) terminar('Consertado', missao.licao);
  }
  /** Põe um comando no terminal, para a pessoa ler e apertar Enter. */
  function por(cmd) { if (ocupado || edicao) return; mostrar('term'); $('cmd').value = cmd; $('cmd').focus(); }
  function abrirPainel() { if (ocupado) return; mostrar('mapa'); mudou({ ...s, visto: { ...s.visto, painel: true } }); guia(); }
  function guia() {
    if (!$('mapa').hidden) missao.cluster ? $('mapa').innerHTML = painelCluster(s, h) : desenharPainel($('mapa'), s);
    if (missao.pistas) return guiaConserto();
    const lista = passos(s, m, missao), atual = lista.findIndex(p => !p.ok);
    $('pistas').hidden = true;
    $('passos').replaceChildren(...lista.map((p, i) => {
      const li = document.createElement('li');
      li.className = p.ok ? 'feito' : i === atual ? 'atual' : ''; li.append(elemento('b', p.titulo));
      if (i === atual) li.append(elemento('p', p.texto), p.url
        ? elemento('button', `Abrir ${p.url.replace('http://', '')}`, { id: 'passo-url', onclick() { if (ocupado) return; mostrar('web'); web.ir(p.url); } })
        : p.painel ? elemento('button', 'Abrir o Painel', { id: 'passo-url', onclick: abrirPainel })
        : elemento('button', p.cmd, { id: 'passo-cmd', title: 'Colocar no terminal', onclick: () => por(p.cmd) }));
      return li;
    }));
    $('fim').hidden = true; $('guia-texto').textContent = '';
    if (atual < 0) terminar('Tudo no ar');
    const li = $('passos').children[atual];
    if (li) $('guia').scrollTop = Math.max(0, li.offsetTop - $('guia').clientHeight / 2);
  }

  // ---- primeira vez do Mac: sem BIOS e sem pendrive, o sistema já vem no disco
  function assistente() {
    mostrar('assistente'); $('assistente').scrollTop = 0; $('monitor').dataset.tema = 'macos';
    $('guia').scrollTop = 0; $('passos').replaceChildren(); $('fim').hidden = $('pistas').hidden = true;
    $('guia-texto').textContent = 'Um Mac já chega com o macOS instalado. Você só cria a sua conta. O nome dela vira a sua pasta pessoal e aparece no começo de cada linha do terminal.';
    $('mac-usuario').focus({ preventScroll: true });
  }
  $('assistente').onsubmit = e => { e.preventDefault(); s = novoMac({ usuario: $('mac-usuario').value, host: $('mac-host').value, disco: m.disco.id }, m); ligar(); };

  // ---- BIOS e instalação
  function bios() {
    mostrar('bios');
    const vagas = [['Placa-mãe', m.placa.nome.replace('Placa ', '')], ['Processador', `${m.cpu.nome}, ${m.cpu.nucleos} núcleos`], ['Memória', m.ram.nome], ...DISCOS.filter(d => m[d]).map((d, i) => [i ? `Disco ${i + 1}` : 'Disco', `${m[d].nome}, ${missao.zero ? 'com um Ubuntu antigo' : 'vazio'}`]), ...gpus(m).map(g => ['Placa de vídeo', `${g.nome}, ${g.vram} GB`]), ['Pendrive', missao.zero ? 'Instalador do Rocky Linux' : 'Instalador do Linux']];
    $('bios-pecas').replaceChildren(...vagas.flatMap(([a, b]) => [elemento('dt', a), elemento('dd', b)]));
    $('bios-aviso').textContent = '';
    $('boot-disco').textContent = m.disco.nome;
    $('guia').scrollTop = 0; $('passos').replaceChildren(); $('fim').hidden = $('pistas').hidden = true;
    $('guia-texto').textContent = 'A BIOS é o programa gravado na placa-mãe. Ela testa as peças e procura um sistema para carregar. ' + (missao.zero ? 'Só o master ganha um sistema no disco, e ele vem de um pendrive. Os workers vão receber o deles pela rede.' : 'O seu disco é novo, então o Linux vem de um pendrive.');
    $('boot-usb').focus();
  }
  async function instalar(usuario, host, ssh, qual) {
    const minha = ++vez;
    s = novoLinux({ usuario, host, ssh, disco: m.disco.id, distro: qual }, m); if (missao.zero) missao.preparar(s);
    const d = distro(s);
    mostrar('term'); $('janelas').hidden = true; $('saida').replaceChildren(); travar(true);
    for (const [t, ms] of [[`Particionando ${m.disco.nome}`, 600], [`Copiando o ${d.nome}`, 1300], [`Instalando o kernel ${d.kernel}`, 800], [`Criando o usuário ${usuario}`, 350], ...(ssh ? [['Instalando o OpenSSH', 400]] : []), ['Gravando o carregador de boot', 500], ['Instalação completa. Retire o pendrive.', 800]]) {
      escrever(t); await esperar(ms);
      if (minha !== vez) return;
    }
    ligar();
  }
  const sistemas = lista => { $('sistemas').innerHTML = Object.entries(lista).map(([id, d], i) => `<label><input type="radio" name="sistema" value="${id}"${i ? '' : ' checked'}><b>${d.nome}</b><i>${d.nivel}</i><br>${d.resumo}</label>`).join(''); };

  $('boot-disco').onclick = () => { $('bios-aviso').textContent = missao.zero ? 'O Ubuntu antigo até liga, mas ninguém lembra a senha. Comece limpo, pelo pendrive.' : 'No bootable device. O disco é novo e está vazio: primeiro é preciso instalar um sistema a partir do pendrive.'; };
  $('boot-usb').onclick = () => { mostrar('instalador'); $('instalador').scrollTop = 0; $('inst-disco').textContent = m.disco.nome; $('guia-texto').textContent = missao.zero ? 'O Rocky é uma cópia livre do Red Hat, muito usada em cluster. O nome master fica fixo: os workers vão procurar por ele.' : 'Na dúvida, fique com o Ubuntu: quase todo tutorial da internet usa ele. O nome da máquina e o seu usuário aparecem no começo de cada linha do terminal.'; $('instalador').querySelector(':checked').focus({ preventScroll: true }); };
  $('instalador').onsubmit = e => { e.preventDefault(); instalar($('inst-usuario').value, $('inst-host').value, $('inst-ssh').checked, $('instalador').elements.sistema.value); };

  // ---- teclado
  $('linha').onsubmit = e => { e.preventDefault(); const l = $('cmd').value; if (ocupado) return; $('cmd').value = ''; correr(l); };
  function tecla(k) {
    const h = s.historico, c = $('cmd');
    if (k === 'ArrowUp' || k === 'ArrowDown') { noHistorico = Math.min(h.length, Math.max(0, noHistorico + (k === 'ArrowUp' ? -1 : 1))); c.value = h[noHistorico] ?? ''; return true; }
    if (k === 'Tab' && (s.py || s.dentro?.py)) { c.setRangeText('    ', c.selectionStart, c.selectionEnd, 'end'); return true; }
    if (k !== 'Tab' || !c.value || s.chat) return false;
    const { linha, opcoes } = completar(s, c.value);
    if (opcoes.length && linha === c.value) { ecoar(c.value); escrever(opcoes.slice(0, 80).join('  ') + (opcoes.length > 80 ? '  ...' : '')); }
    c.value = linha; return true;
  }
  $('cmd').onkeydown = e => {
    const c = $('cmd');
    if (!e.shiftKey && !e.ctrlKey && tecla(e.key)) e.preventDefault();
    else if (e.ctrlKey && e.key === 'l') { e.preventDefault(); $('saida').replaceChildren(); }
    else if (e.ctrlKey && e.key === 'd' && !c.value) { e.preventDefault(); const py = s.py ?? s.dentro?.py; py && !py.repl ? parar() : correr(s.chat ? '/bye' : py ? 'exit()' : 'exit'); }
    else if (e.ctrlKey && e.key === 'c' && !ocupado && !getSelection().toString()) { ecoar(c.value + '^C'); parar(); }
  };
  function parar() { const r = interromper(s); $('cmd').value = ''; aberto = ''; for (const x of r.saida) escrever(x.t, x.c); if (r.s !== s) mudou(r.s); travar(false); }
  // colar várias linhas roda uma por uma, como em um terminal
  $('cmd').onpaste = async e => {
    const t = e.clipboardData.getData('text'); if (!t.includes('\n')) return;
    e.preventDefault();
    const linhas = ($('cmd').value + t).replace(/\r/g, '').split('\n'), resto = linhas.pop(); $('cmd').value = '';
    for (const l of linhas) { await correr(l); if (ocupado || edicao || $('linux').hidden) return; }
    $('cmd').value = resto;
  };
  $('teclas').onclick = e => {
    const b = e.target.closest('button'), c = $('cmd'); if (!b || ocupado) return;
    if (b.dataset.tecla) tecla(b.dataset.tecla); else c.setRangeText(b.textContent, c.selectionStart, c.selectionEnd, 'end');
    c.focus({ preventScroll: true });
  };
  addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'c' && ocupado && !$('term').hidden) { e.preventDefault(); cancelar(); } });
  $('parar').onclick = cancelar;
  $('term').onclick = e => { if (!getSelection().toString() && !e.target.closest('#teclas')) $('cmd').focus({ preventScroll: true }); };
  $('aba-term').onclick = () => { mostrar(vi ? 'vim' : edicao ? 'nano' : 'term'); if (vi) { desenharVim(); $('vim-tecla').focus(); } focar(); };
  $('aba-web').onclick = () => { if (!ocupado) mostrar('web'); };
  $('aba-mapa').onclick = abrirPainel;
  $('mapa').onclick = e => { const b = e.target.closest('[data-cmd]'); if (b) por(b.dataset.cmd); };
  $('vim-tecla').onkeydown = e => {
    if (e.isComposing || ['Dead', 'Unidentified', 'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Process'].includes(e.key) || e.metaKey) return;
    if (e.ctrlKey && !e.altKey) { if (!/^[a-z[]$/.test(e.key) || (e.key === 'c' && vi.v.modo === 'normal' && getSelection().toString()) || e.key === 'v') return; e.preventDefault(); return teclaVim('C-' + e.key); }
    if (e.key.length > 1 && !/^(Escape|Enter|Backspace|Delete|Tab|Home|End|PageUp|PageDown|Insert|Arrow\w+)$/.test(e.key)) return;
    e.preventDefault(); teclaVim(e.key);
  };
  $('vim-tecla').oninput = e => { if (e.isComposing) return; const t = $('vim-tecla').value; $('vim-tecla').value = ''; if (t) teclaVim(...[...t].map(x => x === '\n' ? 'Enter' : x)); }; // acentos e teclado de celular chegam por aqui
  $('vim-tecla').addEventListener('compositionend', () => { const t = $('vim-tecla').value; $('vim-tecla').value = ''; if (t) teclaVim(...t); });
  $('vim-tecla').onpaste = e => { e.preventDefault(); if (vi.v.modo !== 'cmd') { colarVim(vi.v, e.clipboardData.getData('text')); desenharVim(); } };
  $('vim-tela').addEventListener('wheel', e => { e.preventDefault(); teclaVim(...Array(3).fill(e.deltaY > 0 ? 'ArrowDown' : 'ArrowUp')); }, { passive: false });
  $('vim').onclick = () => { if (vi) $('vim-tecla').focus({ preventScroll: true }); };
  $('vim-esc').onclick = () => teclaVim('Escape');
  $('vim-salvar').onclick = () => teclaVim('Escape', 'Escape', ':', 'w', 'q', 'Enter');
  $('vim-exemplo').onclick = () => { colarVim(vi.v, edicao.exemplo, true); desenharVim(); };
  new ResizeObserver(() => { if (vi && !$('vim').hidden) desenharVim(); }).observe($('vim-tela'));
  $('nano').onsubmit = e => { e.preventDefault(); salvarNano(); };
  $('nano-sair').onclick = fecharNano;
  $('nano-exemplo').onclick = () => { $('nano-texto').value = edicao.exemplo; $('nano-aviso').textContent = 'Exemplo colado. Leia, mude o que quiser e salve.'; $('nano-texto').focus(); };
  $('nano-texto').onkeydown = e => {
    if (!e.ctrlKey || !['o', 's', 'x'].includes(e.key)) return;
    e.preventDefault(); e.key === 'x' ? fecharNano() : salvarNano();
  };

  return {
    /** Liga a máquina. Com sistema no disco vai para o terminal; sem sistema, para a BIOS. */
    abrir(linux, montagem, objetivo, reaberta) {
      m = montagem; missao = objetivo; s = linux; vistas = 0; pronto = false; edicao = vi = null; aberto = ''; delete $('monitor').dataset.tema;
      sistemas(missao.zero ? { rocky: ROCKY } : DISTROS); $('inst-todas').hidden = !!missao.zero; if ($('inst-host').readOnly !== !!missao.zero) { $('inst-host').readOnly = !!missao.zero; $('inst-host').value = missao.zero ? 'master' : 'homelab'; }
      $('aba-mapa').hidden = !missao.aws && !missao.cluster;
      if (s) ligar(!s.historico.length, reaberta || missao.aws, reaberta); else if (m.placa.mac) assistente(); else bios();
    },
    voltar: focar,
    fechar() { vez++; soltar(); ocupado = false; aoCarregar(false); },
  };
}
