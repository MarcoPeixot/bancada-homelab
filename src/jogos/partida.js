// A partida: liga um dos jogos no ritmo que a máquina montada daria.
import * as THREE from 'three';
import { diz } from '../idioma.js';
import { JOGOS, TELAS, quadros } from '../regras/desempenho.js';
import { motor, tocar } from '../som.js';
import { RODADA, montarArena } from './arena.js';
import { montarEstrada } from './estrada.js';

const $ = id => document.getElementById(id);
const PONTOS = { '1080p': 0.5, '1440p': 0.667, '4K': 1 }; // fração da nitidez da sua tela

export function criarPartida(canvas) {
  let renderer = null;
  let m = null;
  let vez = 0;
  let volante = 0;
  let tela = 60;
  let q = null;
  let tiros = [];
  const teclas = new Set();
  const mundos = {};
  const mira = { x: 0, y: 0 };
  const rodadas = [];
  const num = n => Math.round(n).toLocaleString(diz('pt-BR'));
  const arena = () => $('aj-jogo').value === 'arena';
  const mundo = () =>
    (mundos[$('aj-jogo').value] ??= (arena() ? montarArena : montarEstrada)(renderer));
  $('aj-jogo').innerHTML = Object.entries(JOGOS)
    .map(([id, j]) => `<option value="${id}">${j.nome}</option>`)
    .join('');
  $('aj-tela').innerHTML = Object.keys(TELAS)
    .map(t => `<option>${t}</option>`)
    .join('');

  function ajustar() {
    const t = $('aj-tela').value;
    const limite = +$('aj-limite').value;
    q = quadros(m, JOGOS[$('aj-jogo').value], TELAS[t]);
    const fps = Math.min(q.fps, limite);
    const { camera } = mundo();
    q.alvo = Math.max(1, fps);
    $('qps').textContent = `${num(fps)} fps`;
    $('placar-texto').textContent =
      diz`Um quadro a cada ${(1000 / fps).toLocaleString(diz('pt-BR'), { maximumFractionDigits: 1 })} ms. Placa de vídeo a ${num(((q.uso * fps) / q.fps) * 100)}%. ${limite < q.fps ? diz('Quem segura é o limite que você escolheu.') : diz`Quem segura é ${q.limite === 'processador' ? diz('o processador') : diz('a ') + q.limite}.`}`;
    $('aj-nota').textContent =
      (arena()
        ? diz(
            'Aponte e clique, ou toque no drone. No teclado, setas e espaço. Jogue uma rodada, mude o limite para 30 e jogue outra: a mira atrasa e os drones pulam.',
          )
        : diz('Dirija com as setas ou arrastando.')) +
      diz` O ritmo é estimado com as suas peças.${fps > tela * 1.05 ? diz` A sua tela mostra ${num(tela)} quadros por segundo, então acima disso não dá para ver diferença aqui.` : ''}`;
    canvas.setAttribute(
      'aria-label',
      arena()
        ? diz(
            'Treino de mira: drones saem de um portal em uma arena à noite. Aponte com o mouse ou as setas e atire com um clique ou a barra de espaço.',
          )
        : diz('Um carro em uma estrada ao entardecer. Use as setas ou arraste para dirigir.'),
    );
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * PONTOS[t]);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 74 : 58;
    camera.updateProjectionMatrix();
  }
  /** Placar do treino e o convite para começar, por cima da cena. */
  function painel() {
    const e = arena() && mundo().estado;
    const fim = e?.fase === 'fim';
    $('mira-placar').hidden = e?.fase !== 'valendo';
    $('mira-capa').hidden = !e || e.fase === 'valendo';
    canvas.style.cursor = e?.fase === 'valendo' ? 'none' : '';
    if (!e) return;
    $('mira-tempo').textContent = Math.ceil(e.tempo);
    $('mira-pontos').textContent = num(e.pontos);
    $('mira-seguidos').textContent = e.seguidos;
    if (fim && !e.contada) {
      e.contada = true;
      tocar('vitoria');
      rodadas.unshift({
        fps: num(q.alvo),
        pontos: num(e.pontos),
        acerto: num(e.tiros ? (e.acertos / e.tiros) * 100 : 0),
      });
      rodadas.length = Math.min(rodadas.length, 4);
      $('mira-texto').innerHTML = rodadas
        .map(
          r => diz`<span><b>${r.pontos} pontos</b> a ${r.fps} fps, ${r.acerto}% de acerto</span>`,
        )
        .join('');
    }
    $('mira-titulo').textContent = fim ? diz('Fim da rodada') : diz('Treino de mira');
    $('mira-jogar').textContent = fim ? diz('Jogar de novo') : diz('Começar');
    if (!rodadas.length) {
      $('mira-texto').textContent =
        diz`Acerte os drones antes que fujam. São ${RODADA} segundos. Os dourados são menores, mais rápidos e valem mais.`;
    }
  }
  $('mira-jogar').onclick = () => {
    mundo().comecar();
    mundo().estado.contada = false;
    tiros = [];
    painel();
    canvas.focus({ preventScroll: true });
  };
  for (const id of ['aj-jogo', 'aj-tela', 'aj-limite']) {
    $(id).onchange = () => {
      teclas.clear();
      tiros = [];
      motor(0);
      if (id === 'aj-jogo' && arena()) mundo().estado.fase = 'espera';
      ajustar();
      painel();
    };
  }
  new ResizeObserver(() => {
    if (m) ajustar();
  }).observe(canvas);
  const DIRECAO = {
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    ArrowRight: [1, 0],
    d: [1, 0],
    ArrowUp: [0, 1],
    w: [0, 1],
    ArrowDown: [0, -1],
    s: [0, -1],
  };
  addEventListener('keydown', e => {
    if (!m || /SELECT|BUTTON/.test(e.target.tagName)) return;
    if (DIRECAO[e.key]) {
      teclas.add(e.key);
    } else if (e.key === ' ' && arena()) {
      if (!e.repeat) tiros.push({ ...mira });
    } else {
      return;
    }
    e.preventDefault();
  });
  addEventListener('keyup', e => teclas.delete(e.key));
  const apontar = e => {
    const r = canvas.getBoundingClientRect();
    mira.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mira.y = 1 - ((e.clientY - r.top) / r.height) * 2;
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    canvas.dataset.x = e.clientX;
    if (arena()) {
      apontar(e);
      tiros.push({ ...mira });
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (arena()) {
      apontar(e);
    } else if (e.buttons) {
      volante = Math.max(-1, Math.min(1, (e.clientX - canvas.dataset.x) / 90));
    }
  });
  for (const f of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(f, () => {
      volante = 0;
    });
  }

  return {
    abrir(maquina, resolucao) {
      m = maquina;
      if (!renderer) {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        renderer.toneMapping = THREE.NeutralToneMapping;
      }
      $('aj-tela').value = resolucao ?? '1080p';
      ajustar();
      painel();
      canvas.focus({ preventScroll: true });
      const minha = ++vez;
      let antes = 0;
      let sobra = 0;
      let n = 0;
      let t0 = 0;
      const passo = agora => {
        if (minha !== vez) return;
        requestAnimationFrame(passo);
        if (!t0) {
          t0 = antes = agora;
          return;
        }
        if (++n === 40) {
          const hz = (n * 1000) / (agora - t0);
          tela = [60, 75, 90, 120, 144, 165, 240].reduce((a, b) =>
            Math.abs(b - hz) < Math.abs(a - hz) ? b : a,
          );
          ajustar();
        }
        // só desenha quando a máquina simulada teria um quadro pronto
        sobra += agora - antes;
        antes = agora;
        const intervalo = 1000 / q.alvo;
        if (sobra < intervalo - 1) return;
        const dt = Math.min(0.12, Math.max(intervalo, sobra - (sobra % intervalo)) / 1000);
        sobra = Math.min(sobra % intervalo, intervalo);
        const [dx, dy] = [0, 1].map(i =>
          Math.sign([...teclas].reduce((a, k) => a + DIRECAO[k][i], 0)),
        );
        if (arena()) {
          for (const [k, d] of [
            ['x', dx],
            ['y', dy],
          ]) {
            mira[k] = Math.max(-1, Math.min(1, mira[k] + d * dt * 1.1));
          }
        }
        mundo().quadro(dt, { volante: dx || volante, mira, tiros });
        tiros = [];
        if (arena()) painel();
      };
      requestAnimationFrame(passo);
    },
    fechar() {
      vez++;
      m = null;
      motor(0);
      teclas.clear();
      tiros = [];
      volante = 0;
      if (mundos.arena) mundos.arena.estado.fase = 'espera';
    },
  };
}
