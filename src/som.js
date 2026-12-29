// Os sons da bancada, feitos na hora com Web Audio: nenhum arquivo para baixar.
// O navegador só libera som depois do primeiro clique ou tecla, então é aí que o áudio nasce.

const CHAVE = 'bancada-som';
let ctx = null;
let saida = null;
let ruido = null;
let vento = null;
let sopro = ['', 1];
let carro = null;
let mudo = false;

try {
  mudo = localStorage.getItem(CHAVE) === 'mudo';
} catch {
  /* sem armazenamento, começa com som */
}

/** Dois segundos de chiado, a matéria-prima de cliques, papel e vento. */
function chiado() {
  if (ruido) return ruido;
  ruido = new AudioBuffer({ length: 88200, sampleRate: 44100 });
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ruido;
}

/** Liga a fonte em um volume que sobe em 2 ms e some até o fim. */
function soar({ c, para }, fonte, t, dur, vol, ponte) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.002);
  g.gain.exponentialRampToValueAtTime(vol / 1000, t + dur);
  (ponte ? fonte.connect(ponte) : fonte).connect(g).connect(para);
  fonte.start(t, fonte.buffer ? Math.random() : undefined);
  fonte.stop(t + dur);
}

function tom(x, t, { de, ate = de, dur, vol, forma = 'sine' }) {
  const o = x.c.createOscillator();
  o.type = forma;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  soar(x, o, t, dur, vol);
}

function chio(x, t, { de, ate = de, q = 1, dur, vol, tipo = 'bandpass' }) {
  const n = x.c.createBufferSource();
  const f = x.c.createBiquadFilter();
  n.buffer = chiado();
  f.type = tipo;
  f.Q.value = q;
  f.frequency.setValueAtTime(de, t);
  f.frequency.exponentialRampToValueAtTime(ate, t + dur);
  soar(x, n, t, dur, vol, f);
}

/** Papel estala em muitos pontinhos irregulares. Um chiado liso, sozinho, soa como sopro. */
function papel(x, t, dur, vol) {
  for (let s = 0; s < dur; s += 0.004 + Math.random() * 0.012) {
    const cheio = 0.15 + 0.85 * Math.sin((Math.PI * s) / dur); // nasce e some aos poucos
    chio(x, t + s, {
      de: 700 * 8 ** Math.random(),
      q: 1.2,
      dur: 0.03 + Math.random() * 0.05,
      vol: vol * cheio * (0.3 + 0.7 * Math.random()),
    });
  }
}

export const SONS = {
  pegar(x, t) {
    chio(x, t, { de: 2400, dur: 0.05, vol: 0.2 });
    tom(x, t, { de: 300, ate: 420, dur: 0.07, vol: 0.09 });
  },
  /** Peça no lugar: o clique, o baque (mais grave quanto mais pesada) e a trava. */
  encaixe(x, t, peso = 0.6) {
    chio(x, t, { de: 1900, q: 0.8, dur: 0.04, vol: 0.5 });
    tom(x, t, { de: 260 - 90 * peso, ate: 80, dur: 0.1 + 0.08 * peso, vol: 0.2 + 0.25 * peso });
    chio(x, t + 0.06, { de: 3400, q: 2, dur: 0.03, vol: 0.5 });
  },
  cabo(x, t) {
    chio(x, t, { de: 3800, q: 2.5, dur: 0.025, vol: 0.6 });
    tom(x, t, { de: 340, ate: 170, dur: 0.06, vol: 0.16 });
    chio(x, t + 0.04, { de: 2300, q: 2, dur: 0.035, vol: 0.6 });
  },
  /** A trava abre e a peça pousa na bancada. */
  soltar(x, t) {
    chio(x, t, { de: 2300, q: 2, dur: 0.03, vol: 0.55 });
    tom(x, t + 0.07, { de: 210, ate: 110, dur: 0.09, vol: 0.16 });
    chio(x, t + 0.07, { de: 900, q: 0.8, dur: 0.05, vol: 0.2 });
  },
  recusa(x, t) {
    for (const s of [0, 0.13]) {
      tom(x, t + s, { de: 190, ate: 150, dur: 0.12, vol: 0.28, forma: 'triangle' });
    }
  },
  botao(x, t) {
    chio(x, t, { de: 1200, q: 1.5, dur: 0.03, vol: 0.6 });
    chio(x, t + 0.07, { de: 1700, q: 1.5, dur: 0.025, vol: 0.35 });
  },
  /** O alto-falante da placa-mãe só sabe fazer uma onda quadrada. */
  bipe(x, t, dur = 0.14) {
    const o = x.c.createOscillator();
    const g = x.c.createGain();
    o.type = 'square';
    o.frequency.value = 1000;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.004);
    g.gain.setValueAtTime(0.07, t + dur - 0.006);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(x.para);
    o.start(t);
    o.stop(t + dur);
  },
  /** Três bipes longos: memória não detectada. */
  semMemoria(x, t) {
    for (const s of [0, 0.45, 0.9]) SONS.bipe(x, t + s, 0.3);
  },
  certo(x, t) {
    tom(x, t, { de: 660, dur: 0.16, vol: 0.16, forma: 'triangle' });
    tom(x, t + 0.09, { de: 880, dur: 0.24, vol: 0.16, forma: 'triangle' });
  },
  vitoria(x, t) {
    [523, 659, 784, 1047].forEach((f, i) =>
      tom(x, t + i * 0.1, { de: f, dur: 0.3 + i * 0.12, vol: 0.14, forma: 'triangle' }),
    );
  },
  tecla(x, t) {
    chio(x, t, { de: 2200 + Math.random() * 1400, q: 1.4, dur: 0.022, vol: 0.13 });
    tom(x, t, { de: 190 + Math.random() * 40, dur: 0.03, vol: 0.05 });
  },
  /** A folha sobe, passa do meio e deita. dur é o tempo da virada na tela. */
  folha(x, t, dur = 0.42) {
    papel(x, t, dur * 0.55, 0.16);
    papel(x, t + dur * 0.45, dur * 0.55, 0.24);
    chio(x, t + dur, { de: 480, ate: 220, q: 0.7, dur: 0.1, vol: 0.3 });
  },
  abreCaderno(x, t) {
    chio(x, t, { de: 420, ate: 200, q: 0.7, dur: 0.1, vol: 0.4 });
    tom(x, t, { de: 150, ate: 90, dur: 0.08, vol: 0.1 });
    papel(x, t + 0.05, 0.24, 0.2);
  },
  fechaCaderno(x, t) {
    papel(x, t, 0.12, 0.16);
    chio(x, t + 0.11, { de: 380, ate: 130, q: 0.7, dur: 0.14, vol: 0.6 });
    tom(x, t + 0.11, { de: 120, ate: 70, dur: 0.09, vol: 0.16 });
  },
  tiro(x, t) {
    tom(x, t, { de: 1100, ate: 170, dur: 0.13, vol: 0.08, forma: 'sawtooth' });
    chio(x, t, { de: 2600, dur: 0.05, vol: 0.16 });
  },
  acerto(x, t) {
    chio(x, t, { de: 900, ate: 200, q: 0.6, dur: 0.24, vol: 0.4 });
    tom(x, t + 0.02, { de: 880, ate: 1320, dur: 0.14, vol: 0.12, forma: 'triangle' });
  },
  batida(x, t) {
    chio(x, t, { de: 700, ate: 140, q: 0.6, dur: 0.3, vol: 0.6 });
    tom(x, t, { de: 120, ate: 50, dur: 0.22, vol: 0.4 });
  },
};

export const PESO = {
  gabinete: 1.3,
  fonte: 1.2,
  nobreak: 1.3,
  rack: 1.3,
  placa: 0.9,
  gpu: 1,
  cooler: 0.8,
  ram: 0.4,
  disco: 0.4,
  rede: 0.4,
  cpu: 0.2,
};

/**
 * Toca um som daqui a `quando` segundos. Antes do primeiro clique, em silêncio ou com a aba
 * escondida, não faz nada.
 */
export function tocar(nome, quando = 0, ...jeito) {
  if (ctx && !mudo && !document.hidden) {
    SONS[nome]({ c: ctx, para: saida }, ctx.currentTime + quando, ...jeito);
  }
}

// Por onde o ar passa: até que frequência o chiado vai, o zumbido das pás e o volume.
const VENTOS = {
  torre: [900, 118, 0.07],
  mini: [1700, 235, 0.03],
  mac: [700, 90, 0.012],
  rack: [1400, 205, 0.045],
  nuvem: [600, 98, 0.06],
};

export function criarVento(c, para) {
  const n = c.createBufferSource();
  const f = c.createBiquadFilter();
  const o = c.createOscillator();
  const z = c.createGain();
  const g = c.createGain();
  n.buffer = chiado();
  n.loop = true;
  f.type = 'lowpass';
  f.frequency.value = 200;
  f.Q.value = 0.4;
  o.type = 'triangle';
  o.frequency.value = 40;
  z.gain.value = 0.16;
  g.gain.value = 0;
  n.connect(f).connect(g);
  o.connect(z).connect(g);
  g.connect(para);
  n.start();
  o.start();
  /** Sem tipo, as ventoinhas param. Elas arrancam mais altas e depois assentam. */
  return (tipo, forca = 1, t = c.currentTime) => {
    const [corte, pas, vol] = VENTOS[tipo] ?? [160, 35, 0];
    const rpm = 1 + (forca - 1) * 0.35;
    const alto = vol * (1 + (forca - 1) * 0.9);
    const parado = g.gain.value < vol * 0.3;
    for (const p of [g.gain, f.frequency, o.frequency]) p.cancelScheduledValues(t);
    f.frequency.setTargetAtTime(corte * rpm, t, 0.6);
    o.frequency.setTargetAtTime(pas * rpm, t, 0.6);
    g.gain.setTargetAtTime(parado ? alto * 1.7 : alto, t, 0.45);
    if (parado && vol) g.gain.setTargetAtTime(alto, t + 2.5, 2);
  };
}

export function ventilar(tipo, forca) {
  sopro = [tipo, forca];
  vento?.(tipo, forca);
}

/** O motor do jogo de corrida. Velocidade zero desliga. */
export function motor(vel) {
  if (!ctx || (!carro && !vel)) return;
  if (!carro) {
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    f.type = 'lowpass';
    f.frequency.value = 620;
    g.gain.value = 0;
    o.connect(f).connect(g).connect(saida);
    o.start();
    carro = { o, g, vel: 0 };
  }
  if (Math.abs(vel - carro.vel) < 0.3) return;
  const t = ctx.currentTime;
  carro.vel = vel;
  if (vel) carro.o.frequency.setTargetAtTime(40 + vel * 1.6, t, 0.06);
  carro.g.gain.setTargetAtTime(vel ? 0.05 : 0, t, 0.1);
}

function acordar() {
  if (mudo || document.hidden || !globalThis.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    saida = ctx.createGain();
    saida.gain.value = 0.8;
    saida.connect(ctx.destination);
    vento = criarVento(ctx, saida);
    if (sopro[0]) vento(...sopro);
  }
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {
      /* sem saída de áudio, segue em silêncio */
    });
  }
}

export const emSilencio = () => mudo;

export function silenciar(v) {
  mudo = v;
  try {
    localStorage.setItem(CHAVE, v ? 'mudo' : 'ligado');
  } catch {
    /* vale só até fechar a página */
  }
  if (v) {
    ctx?.suspend();
  } else {
    acordar();
  }
}

for (const e of ['click', 'keydown']) addEventListener(e, acordar, true);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    ctx?.suspend();
  } else if (ctx) {
    acordar();
  }
});

// as teclas do terminal e dos editores; no celular o próprio teclado já faz barulho
addEventListener('keydown', e => {
  if (
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    e.target.matches?.('#linux :is(input,textarea)') &&
    matchMedia('(pointer: fine)').matches
  ) {
    tocar('tecla');
  }
});
