// O caderno na tela: abrir, virar folhas, índice e anotações.
import { diz } from '../../idioma.js';
import { tocar } from '../../som.js';
import { DETALHES } from './detalhes.js';
import { PAGINAS, SECOES } from './paginas.js';

const CHAVE = 'bancada-caderno';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * no: o <dialog>. Devolve abrir(id), que vai para uma página, para a última lida ou para o índice.
 */
export function criarCaderno(no) {
  const $ = id => document.getElementById(id);
  const esq = $('cad-esq');
  const dir = $('cad-dir');
  let salvo = {};
  try {
    salvo = JSON.parse(localStorage.getItem(CHAVE)) ?? {};
  } catch {
    /* sem armazenamento, começa vazio */
  }
  const notas = salvo.notas ?? {};
  const lidas = new Set(Array.isArray(salvo.lidas) ? salvo.lidas : []);
  let atual = PAGINAS.findIndex(p => p.id === salvo.pagina); // -1 é o índice
  const salvar = () => {
    try {
      localStorage.setItem(
        CHAVE,
        JSON.stringify({ notas, lidas: [...lidas], pagina: PAGINAS[atual]?.id }),
      );
    } catch {
      /* segue sem salvar */
    }
  };
  const itens = secoes =>
    secoes
      .map(
        s =>
          `<h3 style="--cor:${SECOES[s][1]}">${SECOES[s][0]}</h3><ol>${PAGINAS.map((p, i) => (p.s !== s ? '' : `<li><button data-pag="${i}" class="${lidas.has(p.id) ? 'lida' : ''}"><span>${p.t}</span><b>${i + 1}</b></button></li>`)).join('')}</ol>`,
      )
      .join('');
  const detalhes = p => {
    const { partes, fontes } = DETALHES[p.id];
    const textos = partes.map(([titulo, texto]) => `<h3>${titulo}</h3>${texto}`).join('');
    const links = fontes
      .map(([nome, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${nome}</a></li>`)
      .join('');
    return diz`<details class="cad-mais" style="--cor:${SECOES[p.s][1]}"><summary><span>Ver mais detalhes</span><span>Fechar detalhes</span></summary><div class="cad-texto">${textos}<h3>Leia na fonte</h3><ul>${links}</ul></div></details>`;
  };
  function desenharEsq() {
    const p = PAGINAS[atual];
    esq.innerHTML = p
      ? `<h2 id="cad-titulo" tabindex="-1">${p.t}</h2><div class="cad-desenho">${p.d()}</div>`
      : diz`<h2 id="cad-titulo" tabindex="-1"><mark>Caderno da bancada</mark></h2>${itens([0, 1, 2, 3])}`;
    esq.classList.toggle('indice', !p);
    esq.scrollTop = 0;
    p?.ligar?.(esq);
  }
  function desenharDir() {
    const p = PAGINAS[atual];
    dir.classList.toggle('indice', !p);
    dir.scrollTop = 0;
    dir.innerHTML = p
      ? diz`<div class="cad-texto">${p.x}</div>${detalhes(p)}<aside class="cad-bilhete">${p.n}</aside><label class="cad-notas">Suas anotações<textarea id="cad-nota" rows="3" placeholder="Escreva aqui" spellcheck="false"></textarea></label>`
      : itens([4, 5, 6]);
    if (p) {
      $('cad-nota').value = notas[p.id] ?? '';
      $('cad-nota').oninput = e => {
        notas[p.id] = e.target.value;
        salvar();
      };
    }
  }
  function moldura() {
    const p = PAGINAS[atual];
    $('cad-abas').innerHTML = [[diz('Índice'), '#fff'], ...SECOES]
      .map(
        ([n, cor], i) =>
          `<button data-pag="${i ? PAGINAS.findIndex(x => x.s === i - 1) : -1}" style="--cor:${cor}"${(p ? p.s + 1 : 0) === i ? ' aria-current="true"' : ''}>${n}</button>`,
      )
      .join('');
    $('cad-abas')
      .querySelector('[aria-current]')
      .scrollIntoView({ block: 'nearest', inline: 'center' });
    $('cad-pagina').textContent = p
      ? diz`${atual + 1} de ${PAGINAS.length}`
      : diz`${lidas.size} de ${PAGINAS.length} lidas`;
    $('cad-antes').disabled = atual < 0;
    $('cad-depois').disabled = atual === PAGINAS.length - 1;
  }
  /**
   * A folha vira em dois tempos: a de cima levanta até ficar de lado, e o verso desce do outro
   * lado.
   */
  let virando = 0;
  const semVirada = () => calmo.matches || innerWidth <= 820;
  async function virar(frente) {
    const vez = ++virando;
    const solta = el => {
      const c = el.cloneNode(true);
      c.inert = true;
      c.removeAttribute('id');
      c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
      c.querySelectorAll('[name]').forEach(x => x.removeAttribute('name'));
      c.classList.add('folha', el === esq ? 'cad-esq' : 'cad-dir');
      $('cad-folhas').append(c);
      c.scrollTop = el.scrollTop;
      return c;
    };
    document.querySelectorAll('.folha').forEach(x => x.remove());
    const [sai, entra, des1, des2] = frente
      ? [dir, esq, desenharDir, desenharEsq]
      : [esq, dir, desenharEsq, desenharDir];
    const a = frente ? -90 : 90;
    const o = { duration: 210, fill: 'forwards' };
    if (semVirada()) {
      desenharEsq();
      desenharDir();
      return;
    }
    const capa = solta(sai);
    const velha = solta(entra);
    velha.style.zIndex = 1;
    capa.style.zIndex = 3;
    des1();
    des2();
    await capa.animate([{ transform: 'none' }, { transform: `rotateY(${a}deg)` }], {
      ...o,
      easing: 'ease-in',
    }).finished;
    capa.remove();
    if (vez !== virando) return velha.remove();
    const verso = solta(entra);
    verso.style.zIndex = 3;
    await verso.animate([{ transform: `rotateY(${-a}deg)` }, { transform: 'none' }], {
      ...o,
      easing: 'ease-out',
    }).finished;
    verso.remove();
    velha.remove();
  }
  function ir(i, animar = true) {
    if (i < -1 || i >= PAGINAS.length) return;
    if (!animar) {
      tocar('abreCaderno');
    } else if (i !== atual) {
      tocar('folha', 0, semVirada() ? 0.22 : 0.42);
    }
    const antes = atual;
    atual = i;
    if (PAGINAS[i]) lidas.add(PAGINAS[i].id);
    salvar();
    if (animar && antes !== i) {
      virar(i > antes).catch(() => {});
    } else {
      desenharEsq();
      desenharDir();
    }
    moldura();
    if (innerWidth <= 820) $('cad-folhas').scrollTop = 0;
    $('cad-titulo').focus({ preventScroll: true });
  }
  no.addEventListener('click', e => {
    const b = e.target.closest('[data-pag]');
    if (b) {
      ir(+b.dataset.pag);
    } else if (e.target === no) {
      no.close();
    }
  });
  $('cad-antes').onclick = () => ir(atual - 1);
  $('cad-depois').onclick = () => ir(atual + 1);
  $('cad-fechar').onclick = () => no.close();
  no.addEventListener('close', () => tocar('fechaCaderno')); // vale também para Esc e clique fora
  no.addEventListener('keydown', e => {
    if (e.target.matches('textarea, select, input')) return;
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) {
      e.preventDefault();
      ir(atual + d);
    }
  });
  return {
    abrir(id) {
      no.showModal();
      ir(id ? PAGINAS.findIndex(p => p.id === id) : atual, false);
    },
  };
}
