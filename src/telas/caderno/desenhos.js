// Desenhos do caderno, em SVG. O contorno treme um pouco e a cor sai do lugar, como marca-texto.
import { diz } from '../../idioma.js';

export const num = (n, casas = 0) =>
  n.toLocaleString(diz('pt-BR'), { maximumFractionDigits: casas });
export const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const TINTA = '#1f2f46';
export const AZUL = '#1c62b8';
export const RUBRO = '#c9372c';
export const SOL = '#ffd21f';
export const MATO = '#7fc79b';
export const VERDE = '#1f7446';
export const CINZA = '#dfe6ee';
export const LARANJA = '#ef9a3d';
export const CEU = '#bcd8f5';

// ---- traço à mão: o contorno treme um pouco e a cor fica fora do lugar, como marca-texto
let semente = 1;

const treme = (v, k = 1.5) =>
  +(v + ((semente = (semente * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * k).toFixed(1);

export const risco = (pts, { c = TINTA, l = 2.4, fim = '' } = {}) =>
  `<path d="${pts.map(([x, y], i) => (i ? `Q${treme((pts[i - 1][0] + x) / 2)} ${treme((pts[i - 1][1] + y) / 2)} ${treme(x, 0.8)} ${treme(y, 0.8)}` : `M${x} ${y}`)).join('')}" fill="none" stroke="${c}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"${fim}/>`;

export const cx = (x, y, w, h, cor, { l = 2.4, r = 5, c } = {}) =>
  (cor
    ? `<rect x="${x + 3}" y="${y + 3}" width="${w}" height="${h}" rx="${r}" fill="${cor}"/>`
    : '') +
  risco(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y - 1],
    ],
    { l, c },
  );

export const bola = (x, y, r, cor, l = 2.4) =>
  `<circle cx="${x + 2}" cy="${y + 2}" r="${r}" fill="${cor ?? 'none'}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${TINTA}" stroke-width="${l}"/>`;

export const tx = (x, y, s, { t = 21, a = 'start', c = TINTA, g = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${t}" text-anchor="${a}" fill="${c}"${g}>${s}</text>`;

export const meio = (x, y, s, o) => tx(x, y, s, { a: 'middle', ...o });

export const seta = (x1, y1, x2, y2, o) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = d => [x2 - Math.cos(a + d) * 13, y2 - Math.sin(a + d) * 13];
  return (
    risco(
      [
        [x1, y1],
        [x2, y2],
      ],
      o,
    ) + risco([p(0.45), [x2, y2], p(-0.45)], o)
  );
};

export const svg = (h, rotulo, ...f) => {
  semente = 7;
  return `<svg viewBox="0 0 520 ${h}" role="img" aria-label="${rotulo}">${f.flat(9).join('')}</svg>`;
};

/** Linhas com barra: [nome, fração, valor, cor, barra por cima, linha de baixo do nome]. */
export const barras = l =>
  `<div class="cad-barras">${l.map(([nome, f, valor, cor = AZUL, extra = '', sub = '']) => `<div><span>${nome}${sub && `<small>${sub}</small>`}</span><i><u style="width:${Math.max(0.6, Math.min(1, f) * 100).toFixed(1)}%;background:${cor}"></u>${extra}</i><b>${valor}</b></div>`).join('')}</div>`;

const GRUPOS = {
  modelo: diz('modelo'),
  bits: 'bits',
  serial: diz('serial'),
  matriz: diz('matriz'),
  gente: diz('gente'),
};

export const opcoes = (nome, l, qual) =>
  `<div class="cad-op" role="radiogroup" aria-label="${GRUPOS[nome]}">${l.map(([id, t]) => `<label><input type="radio" name="cad-${nome}" id="cad-${nome}-${id}" value="${id}"${id === qual ? ' checked' : ''}>${t}</label>`).join('')}</div>`;

export const pinos = (x, y, c, l, p, cor, sinal) => {
  const w = c * p + 12;
  const h = l * p + 12;
  return (
    cx(x, y, w, h, cor) +
    lista(
      c * l,
      i =>
        `<rect x="${x + 6 + (i % c) * p + p * 0.14}" y="${y + 6 + Math.floor(i / c) * p + p * 0.14}" width="${p * 0.72}" height="${p * 0.72}" rx="2" fill="#26303d"/><rect x="${x + 6 + (i % c) * p + p * 0.36}" y="${y + 6 + Math.floor(i / c) * p + p * 0.36}" width="${p * 0.28}" height="${p * 0.28}" fill="${SOL}"/>`,
    ).join('') +
    (sinal
      ? cx(x + w / 2 - 26, y + h + 2, 52, 13, cor, { l: 1.8 }) +
        lista(
          4,
          i =>
            `<rect x="${x + w / 2 - 19 + i * 11}" y="${y + h + 6}" width="5" height="5" fill="${SOL}"/>`,
        ).join('')
      : `<path d="M${x + w / 2 - 11} ${y}v-8h22v8" fill="${cor}" stroke="${TINTA}" stroke-width="2.2"/>`)
  );
};

export const sata = (x, y, w, n) =>
  cx(x, y, w, 34, '#fff') +
  `<path d="M${x + 12} ${y + 9}v16h${w - 24}" fill="none" stroke="#26303d" stroke-width="7"/>` +
  lista(
    n,
    i =>
      `<rect x="${x + 20 + (i * (w - 38)) / n}" y="${y + 21.5}" width="${((w - 38) / n) * 0.55}" height="7" fill="${SOL}"/>`,
  ).join('');

export const CHIPS = svg(
  150,
  diz('O chip no meio da placa, com oito chips de memória em volta'),
  cx(4, 12, 200, 118, MATO),
  cx(72, 40, 62, 62, '#26303d'),
  meio(104, 78, 'chip', { t: 20, c: '#fff' }),
  [
    [26, 22],
    [26, 58],
    [26, 94],
    [84, 18],
    [84, 108],
    [150, 22],
    [150, 58],
    [150, 94],
  ].map(([x, y]) => cx(x, y, 34, x === 84 ? 16 : 26, SOL, { l: 2, r: 3 })),
  lista(12, i => `<rect x="${40 + i * 10}" y="133" width="6" height="9" fill="${LARANJA}"/>`),
  seta(236, 44, 192, 36, { c: RUBRO }),
  tx(242, 50, 'VRAM', { t: 24, c: RUBRO }),
  tx(242, 76, diz('os oito'), { t: 20 }),
  tx(242, 98, diz('quadradinhos'), { t: 20 }),
).replace('520', '356');

export const pilha = (x, w, camadas) => {
  let y = 0;
  return camadas
    .map(([s, h, cor]) => {
      y += h + 8;
      return (
        cx(x, 330 - y, w, h, cor) +
        meio(x + w / 2 + 1, 330 - y + h / 2 + 8, s, { t: h < 34 ? 18 : 20 })
      );
    })
    .join('');
};
