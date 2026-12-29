// Conectores e cabos. 1 unidade = 10 cm, com o passo entre pinos dos conectores de verdade.
// Cada tomada é uma caixa aberta com os pinos de pé, e o plugue entra nela até o fim.
// Eixos de uma ponta: x ao longo da fila de pinos, y entre as filas, z para fora, por onde o plugue
// vem.
import * as THREE from 'three';
import { caixa, fundir, grupo, lista, malha, vetor } from './formas.js';
import { MAT } from './materiais.js';

const PAREDE = 0.014;

// c: pinos por fila, l: filas, p: passo, h: fundura. Os SATA têm n contatos chatos em uma lingueta
// de largura w.
const TIPO = {
  atx: { c: 12, l: 2, p: 0.042, h: 0.15 },
  eps: { c: 4, l: 2, p: 0.042, h: 0.15 },
  pcie: { c: 4, l: 2, p: 0.042, h: 0.14 },
  pcie16: { c: 6, l: 2, p: 0.032, h: 0.13, sinal: true },
  molex6: { c: 3, l: 2, p: 0.042, h: 0.13 },
  fan: { c: 4, l: 1, p: 0.036, h: 0.1, baixa: true },
  botao: { c: 4, l: 2, p: 0.036, h: 0.09, baixa: true },
  dados: { n: 7, w: 0.1, h: 0.1 },
  forca: { n: 15, w: 0.2, h: 0.1 },
};

/** Largura e altura por fora, para a moldura que mostra onde encaixar. */
export function medida(tipo) {
  const t = TIPO[tipo];
  return t.n ? [t.w + 0.06, 0.09] : [t.c * t.p + 0.04, t.l * t.p + 0.04 + (t.sinal ? 0.03 : 0)];
}

const alturaDoPlugue = t => t.h + (t.baixa ? 0.05 : t.n ? 0.07 : 0.1);

const grade = t =>
  lista(t.c * t.l, i => [
    ((i % t.c) - (t.c - 1) / 2) * t.p,
    (Math.floor(i / t.c) - (t.l - 1) / 2) * t.p,
  ]);

/** nua: a lingueta do disco, sem a caixa em volta. */
function tomada(tipo, mat, nua) {
  const t = TIPO[tipo];
  const { h } = t;
  const caixote = (W, H) => [
    ...[-1, 1].flatMap(s => [
      caixa(W + PAREDE * 2, PAREDE, h, mat, 0, (s * (H + PAREDE)) / 2, h / 2),
      caixa(PAREDE, H, h, mat, (s * (W + PAREDE)) / 2, 0, h / 2),
    ]),
    caixa(W, H, 0.02, MAT.fosco, 0, 0, 0.01),
  ];
  if (t.n) {
    return grupo(
      ...(nua
        ? [caixa(t.w + 0.06, 0.08, 0.024, MAT.preto, 0, 0, 0.012)]
        : caixote(t.w + 0.032, 0.062)),
      caixa(t.w, 0.014, h * 0.85, MAT.fosco, 0, -0.008, h * 0.43),
      caixa(0.014, 0.034, h * 0.85, MAT.fosco, -t.w / 2 + 0.003, 0.006, h * 0.43),
      ...lista(t.n, i =>
        caixa(
          (t.w / t.n) * 0.6,
          0.004,
          h * 0.72,
          MAT.ouro,
          (((i - (t.n - 1) / 2) * t.w) / t.n) * 0.9,
          0.0005,
          h * 0.44,
        ),
      ),
      ...(nua
        ? lista(t.n, i =>
            caixa(
              (t.w / t.n) * 0.6,
              0.004,
              h * 0.72,
              MAT.ouro,
              (((i - (t.n - 1) / 2) * t.w) / t.n) * 0.9,
              -0.0165,
              h * 0.44,
            ),
          )
        : []),
    );
  }
  const W = t.c * t.p + 0.012;
  const H = t.l * t.p + 0.012;
  const pinos = grade(t).map(([x, y]) =>
    caixa(t.p * 0.36, t.p * 0.36, h * 0.74, MAT.ouro, x, y, h * 0.37 + 0.015),
  );
  if (t.baixa) {
    return grupo(
      caixa(W, H, 0.03, mat, 0, 0, 0.015),
      ...(t.l === 1 ? [caixa(W * 0.55, 0.012, h, mat, 0, H / 2 + 0.004, h / 2)] : []),
      ...pinos,
    );
  }
  return grupo(
    ...caixote(W, H),
    ...pinos,
    caixa(0.06, 0.014, 0.024, mat, 0, H / 2 + PAREDE + 0.006, h * 0.62),
    ...(t.sinal
      ? [
          caixa(0.13, 0.026, h * 0.9, mat, 0, -H / 2 - 0.024, h * 0.45),
          ...lista(4, i =>
            caixa(0.012, 0.012, h * 0.92, MAT.ouro, (i - 1.5) * 0.028, -H / 2 - 0.024, h * 0.47),
          ),
        ]
      : []),
  );
}

/**
 * A ponta do cabo. Uma célula para cada pino, com o contato de metal na boca, e a trava do lado.
 */
function plugue(tipo) {
  const t = TIPO[tipo];
  const { h } = t;
  const topo = alturaDoPlugue(t);
  if (t.n) {
    return grupo(
      caixa(t.w + 0.026, 0.056, h - 0.024, MAT.preto, 0, 0, h / 2 + 0.012),
      caixa(t.w, 0.008, 0.004, MAT.ouro, 0, -0.002, 0.0235),
      caixa(t.w + 0.05, 0.082, topo - h, MAT.preto, 0, 0, (h + topo) / 2),
      ...lista(3, i => caixa(t.w + 0.056, 0.088, 0.006, MAT.fosco, 0, 0, h + 0.016 + i * 0.018)),
      caixa(t.w * 0.45, 0.006, 0.09, MAT.aco, 0, 0.045, h + 0.01),
    );
  }
  const W = t.c * t.p;
  const H = t.l * t.p;
  if (t.baixa) {
    return grupo(
      caixa(W, H, topo - 0.034, MAT.preto, 0, 0, (topo + 0.034) / 2),
      ...grade(t).map(([x, y]) => caixa(t.p * 0.5, t.p * 0.5, 0.004, MAT.ouro, x, y, 0.0335)),
      ...lista(t.c, i =>
        caixa(t.p * 0.5, H + 0.006, 0.03, MAT.fosco, (i - (t.c - 1) / 2) * t.p, 0, topo - 0.028),
      ),
    );
  }
  return grupo(
    ...grade(t).flatMap(([x, y]) => [
      caixa(t.p - 0.006, t.p - 0.006, h - 0.03, MAT.preto, x, y, h / 2 + 0.015),
      caixa(t.p * 0.5, t.p * 0.5, 0.004, MAT.ouro, x, y, 0.0295),
    ]),
    caixa(W + 0.022, H + 0.022, topo - h - 0.012, MAT.preto, 0, 0, (topo + h + 0.012) / 2),
    ...lista(3, i => caixa(W + 0.03, H + 0.03, 0.008, MAT.fosco, 0, 0, h + 0.034 + i * 0.022)),
    caixa(0.075, 0.012, 0.13, MAT.preto, 0, H / 2 + 0.042, h * 0.45 + 0.055),
    caixa(0.075, 0.046, 0.018, MAT.preto, 0, H / 2 + 0.02, h + 0.022),
    ...(t.sinal ? [caixa(0.12, 0.022, 0.05, MAT.preto, 0, -H / 2 - 0.024, h + 0.024)] : []),
  );
}

const EIXO = {
  x: vetor(1, 0, 0),
  y: vetor(0, 1, 0),
  z: vetor(0, 0, 1),
  '-x': vetor(-1, 0, 0),
  '-y': vetor(0, -1, 0),
};

const pose = ([tipo, x, y, z, eixo = 'z', lado = 'x'], base) => {
  const e = EIXO[eixo];
  const l = EIXO[lado];
  return {
    tipo,
    eixo: e,
    lado: l,
    p: vetor(x, y, z).add(base),
    q: new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(l, e.clone().cross(l), e),
    ),
  };
};

/** Onde fica cada tomada, nas medidas da própria peça. A chave é o cabo que vai nela. */
const TOMADAS = {
  placa: p => ({
    '24p': ['atx', 1.12, 0.5, 0.026, 'z', '-y'],
    eps: ['eps', -0.72, 1.44, 0.026],
    ventoinha: ['fan', 0.72, 1.42, 0.026],
    botao: ['botao', 1.02, p.micro ? -0.82 : -1.4, 0.07, 'x', '-y'],
    ...Object.fromEntries(
      lista(4, i => ['dados-disco' + (i ? i + 1 : ''), ['dados', 1.12, 0.05 - i * 0.12, 0.026]]),
    ),
  }),
  fonte: () => ({
    '24p': ['atx', 0.745, 0.22, -0.4, 'x', 'z'],
    eps: ['eps', 0.745, 0.22, 0.02, 'x', 'z'],
    gpu1: ['pcie', 0.745, 0.22, 0.54, 'x', 'z'],
    gpu2: ['pcie', 0.745, 0.22, 0.29, 'x', 'z'],
    ...Object.fromEntries(
      lista(4, i => [
        'energia-disco' + (i ? i + 1 : ''),
        ['molex6', 0.745, -0.04, -0.54 + i * 0.27, 'x', 'z'],
      ]),
    ),
  }),
  gpu: p =>
    p.watts > 75
      ? { energia: [p.pinos16 ? 'pcie16' : 'pcie', p.comp * 0.86 - 0.09, -0.022, 1.29] }
      : {},
  // o disco solto mostra os contatos para cima; na gaveta ele vai deitado, com os contatos na
  // abertura da esquerda
  disco: (p, gaveta) =>
    p.m2
      ? {}
      : gaveta
        ? {
            dados: ['dados', p.ssd ? -0.485 : -0.695, -0.02, -0.95, '-x', 'z'],
            energia: ['forca', p.ssd ? -0.485 : -0.695, -0.02, -0.71, '-x', 'z'],
          }
        : {
            dados: ['dados', -0.17, p.ssd ? 0.485 : 0.715, p.ssd ? 0.06 : 0.13, 'y'],
            energia: ['forca', 0.07, p.ssd ? 0.485 : 0.715, p.ssd ? 0.06 : 0.13, 'y'],
          },
};

const ORIGEM = vetor(0, 0, 0);

/**
 * Onde a carcaça da placa de vídeo tem de abrir espaço para a tomada. As placas de até 75 W não
 * têm.
 */
export const tomadaDaGpu = p => {
  const d = TOMADAS.gpu(p).energia;
  return d && { x: d[1], larg: medida(d[0])[0] };
};

export const tomadas = (p, gaveta) =>
  Object.values(TOMADAS[p.tipo](p, gaveta)).map(d => {
    const { tipo, p: onde, q } = pose(d, ORIGEM);
    const o = tomada(
      tipo,
      p.tipo === 'placa' ? (tipo === 'dados' ? MAT.azul : MAT.branco) : MAT.preto,
      p.tipo === 'disco',
    );
    o.position.copy(onde);
    o.quaternion.copy(q);
    return o;
  });

/**
 * Caminho de um cabo: b é a tomada onde a ponta solta entra, a é a outra (os que nascem na própria peça não têm).
 * meio vai de b até a origem. O que passa por trás da bandeja não é desenhado: fixo é o pedaço que sai da fonte até sumir no passa-fios.
 * base(slot): onde a peça está. gaveta(slot): se o disco está em uma gaveta. piso: altura do chão do gabinete.
 */
export function rota(id, m, base, gaveta, piso) {
  const em = (slot, nome) => pose(TOMADAS[m[slot].tipo](m[slot], gaveta(slot))[nome], base(slot));
  const baixo = piso + 0.6;
  const furo = x => [
    vetor(x - 0.12, baixo + 0.02, 0.24),
    vetor(x, baixo, 0),
    vetor(x, baixo, -0.2),
  ];
  const some = (y, dy = 0) => [vetor(0.62, y + dy, 0.1), vetor(0.62, y, -0.2)];
  if (id === '24p') {
    return {
      b: em('placa', id),
      meio: [vetor(0.5, 0.95, 0.42), vetor(0.63, 0.95, 0.16), vetor(0.64, 0.95, -0.2)],
      a: em('fonte', id),
      fixo: furo(-0.2),
    };
  }
  if (id === 'eps') {
    return {
      b: em('placa', id),
      meio: [vetor(-1.57, 2.05, 0.45), vetor(-1.57, 2.12, 0.2), vetor(-1.57, 2.12, -0.2)],
      a: em('fonte', id),
      fixo: furo(-0.02),
    };
  }
  // deitado, para caber atrás da segunda placa de vídeo
  if (id === 'botao') {
    const b = em('placa', id);
    const y = gaveta() ? -0.62 : 0.1;
    return { b, meio: some(y, -0.04) };
  }
  if (id === 'ventoinha') {
    return {
      b: em('placa', id),
      meio:
        m.cooler.id === 'box' || m.cooler.radiador
          ? [vetor(-0.2, 1.9, 0.42), vetor(-0.42, 1.76, 0.56), vetor(-0.62, 1.44, 0.6)]
          : [vetor(-0.22, 1.93, 0.45), vetor(-0.55, 1.9, 0.75), vetor(-0.9, 1.62, 0.96)],
    };
  }
  if (id.startsWith('gpu')) {
    const b = em(id, 'energia');
    const a = em('fonte', id);
    const { x, y, z } = b.p;
    const dupla = m.gpu1 && m.gpu2;
    const lado = dupla && id === 'gpu1' ? 0.26 : 0;
    const [sai, desce] = !dupla ? [0.5, 0.5] : lado ? [0.55, 0.55] : [0.36, 0.26];
    // com duas placas, o cabo de cima passa por fora e pelo lado: não encosta no de baixo nem tampa
    // a tomada dele
    return {
      b,
      a,
      meio: [
        vetor(x + lado * 0.12, y - 0.07, z + sai * 0.4 + 0.23),
        vetor(x + lado * 0.6, y - 0.24, z + sai),
        vetor(x * 0.8 + lado, y - 0.52, z + desce),
        vetor(x * 0.4 + lado * 0.5, (y + a.p.y) / 2 - 0.02, z + desce - 0.05),
        vetor(-0.3, a.p.y + 0.22, a.p.z + (lado ? 0.24 : 0.1)),
      ],
      cor: 'amarelo',
    };
  }
  const [que, slot] = id.split('-');
  const b = em(slot, que);
  const a = em(que === 'dados' ? 'placa' : 'fonte', id);
  const { x, y } = b.p;
  const cor = que === 'dados' ? 'vermelho' : 'preto';
  if (!gaveta(slot)) {
    return que === 'dados'
      ? {
          b,
          a,
          cor,
          meio: [
            vetor(x - 0.1, y + 0.42, b.p.z + 0.06),
            vetor(0.82, 0.7, 0.3),
            vetor(0.5, 0.52, 0.42),
          ],
        }
      : {
          b,
          a,
          meio: [vetor(x - 0.14, y + 0.5, b.p.z + 0.05), vetor(1, 0.66, 0.14), ...some(0.32, 0.06)],
          fixo: furo(0.12),
        };
  }
  if (que === 'dados') {
    return {
      b,
      a,
      cor,
      meio: [
        vetor(-0.02, (y + baixo) / 2, 0.45),
        vetor(0.06, baixo + 0.01, 0.12),
        vetor(0.1, baixo, -0.2),
      ],
      fixo: [vetor(0.52, a.p.y - 0.02, 0.3), ...some(0.3)],
    };
  }
  return { b, a, meio: [vetor(-0.12, (y + a.p.y) / 2 - 0.05, (b.p.z + a.p.z) / 2)] };
}

/**
 * Fios lado a lado seguindo a curva sem se torcer: o primeiro ponto é a boca do plugue, e a fila de
 * pinos dá a direção da fita.
 */
function feixe(pontos, lado, ladoFim, postos, [rx, ry], cor, n, gomos) {
  const curva = new THREE.CatmullRomCurve3(pontos, false, 'centripetal');
  const quadros = [];
  const L = lado.clone();
  curva.arcLengthDivisions = 80;
  for (let k = 0; k <= n; k++) {
    const t = curva.getTangentAt(k / n);
    L.addScaledVector(t, -L.dot(t)).normalize();
    quadros.push({ p: curva.getPointAt(k / n), t, l: L.clone() });
  }
  // o que faltar de giro para casar com a outra ponta é repartido pelo caminho; meia-volta é a
  // mesma fita
  const { t, l } = quadros[n];
  const u = t.clone().cross(l);
  let falta = ladoFim ? Math.atan2(ladoFim.dot(u), ladoFim.dot(l)) : 0;
  if (Math.abs(falta) > Math.PI / 2) falta -= Math.sign(falta) * Math.PI;
  quadros.forEach((q, k) => {
    const s = k / n;
    q.l.applyAxisAngle(q.t, falta * s * s * (3 - 2 * s));
    q.u = q.t.clone().cross(q.l);
    q.junto = 1 - 0.22 * Math.sin(Math.PI * s);
  });
  const pos = [];
  const nor = [];
  const ind = [];
  const anel = lista(gomos, g => [
    Math.cos((g / gomos) * Math.PI * 2),
    Math.sin((g / gomos) * Math.PI * 2),
  ]);
  for (const [x, y] of postos) {
    const base = pos.length / 3;
    for (const q of quadros) {
      for (const [c, s] of anel) {
        const a = x * q.junto + c * rx;
        const b = y * q.junto + s * ry;
        const na = c / rx;
        const nb = s / ry;
        const m = Math.hypot(na, nb);
        pos.push(
          q.p.x + q.l.x * a + q.u.x * b,
          q.p.y + q.l.y * a + q.u.y * b,
          q.p.z + q.l.z * a + q.u.z * b,
        );
        nor.push(
          (q.l.x * na + q.u.x * nb) / m,
          (q.l.y * na + q.u.y * nb) / m,
          (q.l.z * na + q.u.z * nb) / m,
        );
      }
    }
    for (let k = 0; k < n; k++) {
      for (let g = 0; g < gomos; g++) {
        const a = base + k * gomos + g;
        const b = base + k * gomos + ((g + 1) % gomos);
        ind.push(a, b, a + gomos, b, b + gomos, a + gomos);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2),
  );
  geo.setIndex(ind);
  // pentes que mantêm os fios alinhados
  const larg = Math.max(...postos.map(p => p[0])) * 2;
  const alt = Math.max(...postos.map(p => p[1])) * 2;
  const pentes =
    postos.length < 5
      ? []
      : [0.3, 0.72].map(s => {
          const q = quadros[Math.round(s * n)];
          const o = caixa(
            larg * q.junto + rx * 2 + 0.016,
            alt * q.junto + ry * 2 + 0.016,
            0.022,
            MAT.fosco,
            0,
            0,
            0,
          );
          o.position.copy(q.p);
          o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(q.l, q.u, q.t));
          return o;
        });
  return [malha(geo, MAT[cor]), ...pentes];
}

/** Onde fica cada fio no plugue e a grossura deles. */
const fiosDe = tipo =>
  ({
    dados: [[[0, 0]], [0.048, 0.012]],
    forca: [lista(5, i => [(i - 2) * 0.042, 0]), [0.017, 0.017]],
    fan: [grade(TIPO.fan), [0.013, 0.013]],
    botao: [grade(TIPO.botao), [0.01, 0.01]],
    pcie16: [grade(TIPO.pcie16), [0.0145, 0.0145]],
  })[tipo] ?? [grade(TIPO[tipo]), [0.0185, 0.0185]];

/**
 * mao: { p, q, t } enquanto a ponta está solta; t de 0 a 1 leva o fio frouxo para o caminho certo.
 * Sem ela, o cabo está no lugar.
 */
export function cabo(r, mao) {
  const g = new THREE.Group();
  const [n, gomos] = mao ? [24, 5] : [44, 7];
  const cor = r.cor ?? 'preto';
  const sai = (p, q, tipo) => {
    const z = vetor(0, 0, 1).applyQuaternion(q);
    const a = p.clone().addScaledVector(z, alturaDoPlugue(TIPO[tipo]) - 0.004);
    return [a, a.clone().addScaledVector(z, 0.13)];
  };
  const por = (tipo, p, q) => {
    const o = plugue(tipo);
    o.position.copy(p);
    o.quaternion.copy(q);
    g.add(o);
  };
  const { p, q } = mao ?? r.b;
  const [boca, reto] = sai(p, q, r.b.tipo);
  const fim = r.meio.at(-1);
  const meio = !mao
    ? r.meio
    : r.meio.map((c, i) => {
        const k = (i + 1) / r.meio.length;
        return reto
          .clone()
          .lerp(fim, k)
          .add(vetor(0, -0.3, 0.22).multiplyScalar(Math.sin(Math.PI * k)))
          .lerp(c, mao.t);
      });
  por(r.b.tipo, p, q);
  const direto = r.a && !r.fixo;
  const fora = r.a && sai(r.a.p, r.a.q, r.a.tipo);
  const [postos, raio] = fiosDe(r.b.tipo);
  g.add(
    ...feixe(
      [boca, reto, ...meio, ...(direto ? [fora[1], fora[0]] : [])],
      vetor(1, 0, 0).applyQuaternion(q),
      direto && r.a.lado,
      postos,
      raio,
      cor,
      n,
      gomos,
    ),
  );
  if (r.a) por(r.a.tipo, r.a.p, r.a.q);
  if (r.fixo) {
    const [pa, ra] = fiosDe(r.a.tipo);
    g.add(...feixe([...fora, ...r.fixo], r.a.lado, null, pa, ra, cor, 14, gomos));
  }
  return fundir(g);
}
