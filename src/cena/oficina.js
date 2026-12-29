// A oficina em volta da máquina: parede, painel de ferramentas, prateleira e mesa.
// Tudo parado, fundido por material.
import * as THREE from 'three';
import { diz } from '../idioma.js';
import {
  bloco,
  caixa,
  disco,
  extrudar,
  fundir,
  grupo,
  lista,
  malha,
  rotulo,
  unico,
} from './formas.js';
import { GRAO, MAT, material, sorteio, tela } from './materiais.js';

const torno = (perfil, n = 32) =>
  new THREE.LatheGeometry(
    perfil.map(p => new THREE.Vector2(...p)),
    n,
  );

const tubo = (pontos, r, mat, n = 24, f = 10) =>
  malha(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p))),
      n,
      r,
      f,
    ),
    mat,
  );

const acetato = cor =>
  new THREE.MeshPhysicalMaterial({
    color: cor,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });

const COR = {
  ambar: acetato('#f2a900'),
  rubi: acetato('#b3202a'),
  cobalto: acetato('#1550a8'),
  grafite: acetato('#23272d'),
};

const polido = material('#d9dde2', 0.2, 1);
const negro = material('#191b1f', 0.38, 0.75);
const emborrachado = material('#1d1f23', 0.78);

/**
 * Chave de fenda de verdade: cabo torneado com seis sulcos, gola, haste e ponta Phillips ou de
 * fenda.
 */
function chave(cor, { haste = 1, cabo = 1, phillips = true } = {}) {
  const g = torno(
    [
      [0, 1],
      [0.075, 0.995],
      [0.125, 0.965],
      [0.15, 0.9],
      [0.155, 0.7],
      [0.15, 0.42],
      [0.128, 0.26],
      [0.098, 0.17],
      [0.1, 0.1],
      [0.115, 0.06],
      [0.112, 0.01],
      [0, 0],
    ]
      .map(([r, y]) => [r, y])
      .reverse(),
    60,
  );
  const p = g.attributes.position;
  // mais voltas no meio do cabo, onde ficam os sulcos
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const y = p.getY(i);
    const k = Math.max(0, Math.min(1, (y - 0.24) / 0.14, (0.93 - y) / 0.12));
    const f = 1 - 0.17 * k * Math.max(0, Math.cos(Math.atan2(z, x) * 6)) ** 1.6;
    p.setX(i, x * f);
    p.setZ(i, z * f);
  }
  g.computeVertexNormals();
  g.scale(cabo, cabo, cabo);
  const ponta = phillips
    ? [
        malha(
          torno(
            [
              [0, -0.1],
              [0.012, -0.1],
              [0.034, -0.03],
              [0.034, 0],
            ],
            14,
          ),
          negro,
          0,
          -haste,
          0,
        ),
        ...[0, 1].map(i => {
          const o = caixa(0.05, 0.05, 0.008, negro, 0, -haste - 0.062, 0);
          o.rotation.y = (i * Math.PI) / 2 + 0.78;
          return o;
        }),
      ]
    : [
        malha(
          new THREE.CylinderGeometry(0.034, 0.056, 0.13, 4).rotateY(Math.PI / 4).scale(1, 1, 0.32),
          negro,
          0,
          -haste - 0.06,
          0,
        ),
      ];
  return grupo(
    malha(g, cor),
    malha(
      torno(
        [
          [0.036, -0.07],
          [0.06, -0.05],
          [0.07, 0],
          [0.036, 0.02],
        ].map(([r, y]) => [r * cabo, y]),
        24,
      ),
      polido,
    ),
    malha(new THREE.CylinderGeometry(0.034, 0.034, haste, 18), polido, 0, -haste / 2, 0),
    malha(
      torno(
        [
          [0, 0.012],
          [0.04, 0.008],
          [0.052, 0],
        ],
        20,
      ),
      emborrachado,
      0,
      cabo * 0.995,
      0,
    ),
    ...ponta,
  );
}

/**
 * Alicate universal: duas metades espelhadas, cabos curvos emborrachados e mordentes com serrilha.
 */
function alicate(cor, bico = 0.42) {
  const metade = l => {
    const s = new THREE.Shape();
    s.moveTo(0.005 * l, bico)
      .lineTo(0.075 * l, bico)
      .quadraticCurveTo(0.17 * l, 0.2, 0.165 * l, 0.02)
      .quadraticCurveTo(0.13 * l, -0.14, -0.05 * l, -0.16)
      .lineTo(-0.12 * l, -0.02)
      .quadraticCurveTo(-0.08 * l, 0.08, 0.005 * l, 0.1)
      .closePath();
    return grupo(
      extrudar(s, 0.09, negro, 0, 0, l * 0.012, 0.014),
      tubo(
        [
          [-0.08 * l, -0.1, 0.045],
          [-0.17 * l, -0.3, 0.045],
          [-0.23 * l, -0.62, 0.045],
          [-0.2 * l, -1.02, 0.045],
        ],
        0.056,
        cor,
        26,
        12,
      ),
      malha(new THREE.SphereGeometry(0.056, 12, 8), cor, -0.2 * l, -1.02, 0.045),
      ...lista(7, i => caixa(0.05, 0.007, 0.112, polido, 0.03 * l, 0.14 + i * 0.03, 0.05)),
    );
  };
  return grupo(
    metade(1),
    metade(-1),
    disco(0.07, 0.15, polido, 0, -0.03, 0.05, 24),
    disco(0.03, 0.165, negro, 0, -0.03, 0.05, 6),
  );
}

/** Chave combinada: boca aberta em cima, anel embaixo. */
function combinada(c, k) {
  const boca = new THREE.Shape();
  boca
    .absarc(0, 0, 0.15 * k, 2.2, 0.94 + Math.PI * 2, false)
    .lineTo(0.062 * k, 0.02 * k)
    .lineTo(-0.062 * k, 0.02 * k)
    .closePath();
  const anel = new THREE.Shape();
  anel.absarc(0, 0, 0.115 * k, 0, Math.PI * 2);
  const f = new THREE.Path();
  lista(12, i => {
    const a = (i * Math.PI) / 6;
    const r = (i % 2 ? 0.064 : 0.074) * k;
    if (i) {
      f.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    } else {
      f.moveTo(r, 0);
    }
  });
  anel.holes.push(f);
  return grupo(
    extrudar(boca, 0.05, polido, 0, 0, 0, 0.012),
    extrudar(anel, 0.06, polido, 0, -c, 0, 0.012),
    bloco(0.085 * k, c - 0.2 * k, 0.045, polido, 0, -c / 2 + 0.01, 0.026, 0.018),
  );
}

/** Rolo de fio em carretel, deitado no varão. */
const carretel = (cor, x) =>
  grupo(
    ...[-0.19, 0.19].map(d =>
      malha(
        new THREE.CylinderGeometry(0.34, 0.34, 0.035, 40).rotateZ(Math.PI / 2),
        MAT.fosco,
        x + d,
        0,
        0,
      ),
    ),
    ...lista(9, i =>
      malha(
        new THREE.TorusGeometry(0.235, 0.024, 8, 36).rotateY(Math.PI / 2),
        cor,
        x - 0.155 + i * 0.039,
        0,
        0,
      ),
    ),
    malha(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 28).rotateZ(Math.PI / 2), cor, x, 0, 0),
  );

function multimetro() {
  const visor = malha(
    new THREE.PlaneGeometry(0.4, 0.17),
    unico(
      material('#fff', 0.35, 0, {
        map: tela(256, 110, (g, W, H) => {
          g.fillStyle = '#a9b8a4';
          g.fillRect(0, 0, W, H);
          g.fillStyle = '#1b211b';
          g.font = '700 84px "Saira Semi Condensed", monospace';
          g.textAlign = 'right';
          g.fillText('12.04', W - 16, 84);
        }),
      }),
    ),
    0,
    0.3,
    0.135,
  );
  return grupo(
    bloco(0.62, 1.1, 0.2, MAT.amarelo, 0, 0, 0, 0.09),
    bloco(0.5, 0.96, 0.05, MAT.fosco, 0, 0, 0.095, 0.02),
    bloco(0.45, 0.22, 0.02, MAT.preto, 0, 0.3, 0.122, 0.01),
    visor,
    disco(0.15, 0.03, MAT.preto, 0, -0.02, 0.13, 32),
    bloco(0.045, 0.24, 0.05, MAT.fosco, 0, -0.02, 0.16, 0.012),
    ...lista(12, i => {
      const a = (i * Math.PI) / 6;
      return caixa(
        0.012,
        0.012,
        0.004,
        MAT.branco,
        Math.cos(a) * 0.19,
        -0.02 + Math.sin(a) * 0.19,
        0.122,
      );
    }),
    ...lista(3, i =>
      malha(
        new THREE.TorusGeometry(0.035, 0.012, 8, 20),
        i ? MAT.vermelho : MAT.preto,
        -0.15 + i * 0.15,
        -0.36,
        0.125,
      ),
    ),
  );
}

// Tábua com veio: faixas longas, riscos finos e alguns nós. A mesma textura serve à mesa, à
// prateleira e às molduras.
const TABUA = tela(
  1024,
  1024,
  (g, W, H) => {
    const r = sorteio(33);
    g.fillStyle = '#b07d4e';
    g.fillRect(0, 0, W, H);
    for (let k = 0, y = 0; k < 8; k++, y += H / 8) {
      const t = r();
      g.fillStyle = `rgba(${t < 0.5 ? '88,50,22' : '226,176,122'},${0.06 + r() * 0.2})`;
      g.fillRect(0, y, W, H / 8);
      for (let i = 0; i < 70; i++) {
        const b = y + (r() * H) / 8;
        const a = 1 + r() * 5;
        const q = r() * 6;
        g.strokeStyle = `rgba(${r() < 0.75 ? '74,40,16' : '240,200,150'},${0.04 + r() * 0.15})`;
        g.lineWidth = 0.5 + r() * 1.6;
        g.beginPath();
        for (let x = 0; x <= W; x += 32) {
          const yy = b + Math.sin((x / W) * Math.PI * 4 + q) * a;
          if (yy > y && yy < y + H / 8) {
            if (x) {
              g.lineTo(x, yy);
            } else {
              g.moveTo(x, yy);
            }
          }
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(40,20,6,.6)';
      g.fillRect(0, y, W, 2);
      g.fillRect(r() * W, y, 2, H / 8);
    }
  },
  true,
);

TABUA.colorSpace = THREE.SRGBColorSpace;
MAT.madeira.map = TABUA;
MAT.madeira.userData.grao = 0.16;
MAT.madeira.color.set('#fff');
MAT.madeira.roughness = 0.55;

export function oficina() {
  const parede = malha(
    new THREE.CylinderGeometry(17, 17, 30, 48, 1, true),
    unico(
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        map: tela(2048, 1024, (g, W, H) => {
          const v = g.createLinearGradient(0, 0, 0, H);
          const r = sorteio(5);
          for (const [p, c] of [
            [0, '#33383f'],
            [0.3, '#474d55'],
            [0.5, '#656c75'],
            [0.6, '#565d66'],
            [0.68, '#434951'],
            [1, '#2a2e34'],
          ]) {
            v.addColorStop(p, c);
          }
          g.fillStyle = v;
          g.fillRect(0, 0, W, H);
          // o clarão da luminária na parede
          for (const x of [0, W]) {
            g.save();
            g.translate(x, H * 0.45);
            g.scale(1.5, 1);
            const q = g.createRadialGradient(0, 0, 0, 0, 0, 330);
            q.addColorStop(0, 'rgba(255,226,186,.5)');
            q.addColorStop(0.45, 'rgba(214,214,214,.2)');
            q.addColorStop(1, 'rgba(160,190,220,0)');
            g.fillStyle = q;
            g.fillRect(-W, -H, W * 2, H * 2);
            g.restore();
          }
          // reboco: manchas e grão, que também escondem as faixas do degradê
          for (let i = 0; i < 26000; i++) {
            g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.045})`;
            g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2);
          }
        }),
      }),
    ),
    0,
    2,
    0,
  );
  parede.rotation.y = Math.PI;

  const pz = -3.1;
  const y0 = -1.3;
  const y1 = 3.2;
  const furos = tela(
    256,
    256,
    (g, W) => {
      g.fillStyle = '#e4e8ec';
      g.fillRect(0, 0, W, W);
      for (const x of [64, 192]) {
        for (const y of [64, 192]) {
          g.fillStyle = '#fff';
          g.beginPath();
          g.arc(x, y + 2, 17, 0, 7);
          g.fill();
          g.fillStyle = '#39434e';
          g.beginPath();
          g.arc(x, y, 15, 0, 7);
          g.fill();
          g.fillStyle = '#1b2127';
          g.beginPath();
          g.arc(x - 1, y - 2, 13, 0, 7);
          g.fill();
        }
      }
    },
    true,
  );
  furos.repeat.set(18, 9);
  furos.colorSpace = THREE.SRGBColorSpace;
  const painel = malha(
    new THREE.PlaneGeometry(9, y1 - y0),
    unico(material('#aebccb', 0.5, 0.25, { map: furos })),
    1.7,
    (y0 + y1) / 2,
    pz + 0.041,
  );
  const moldura = grupo(
    bloco(9.1, y1 - y0 + 0.1, 0.06, MAT.aco, 1.7, (y0 + y1) / 2, pz, 0.02),
    ...[y0, y1].map(y => bloco(9.2, 0.12, 0.12, MAT.madeira, 1.7, y, pz + 0.05, 0.02)),
    ...[-2.85, 6.25].map(x =>
      bloco(0.12, y1 - y0 + 0.12, 0.12, MAT.madeira, x, (y0 + y1) / 2, pz + 0.05, 0.02),
    ),
  );
  // régua de luz em cima do painel
  const luminaria = grupo(
    bloco(6.4, 0.12, 0.34, MAT.preto, 1.7, y1 + 0.3, pz + 0.55, 0.04),
    bloco(
      6.2,
      0.03,
      0.24,
      material('#fff', 0.4, 0, { emissive: '#ffe9c8', emissiveIntensity: 2.4 }),
      1.7,
      y1 + 0.235,
      pz + 0.55,
      0.01,
    ),
    ...[-0.4, 3.8].map(x => bloco(0.05, 0.05, 0.6, MAT.preto, x, y1 + 0.33, pz + 0.25, 0.01)),
  );

  const gancho = (x, y, z = 0.34) =>
    tubo(
      [
        [x, y + 0.05, pz + 0.04],
        [x, y, pz + 0.1],
        [x, y - 0.01, pz + z - 0.06],
        [x, y + 0.06, pz + z],
      ],
      0.017,
      polido,
      14,
      8,
    );
  const suporte = grupo(
    bloco(2.5, 0.05, 0.3, MAT.aco, -1.25, 1.98, pz + 0.24, 0.015),
    bloco(2.5, 0.26, 0.03, MAT.aco, -1.25, 2.08, pz + 0.1, 0.01),
  );
  const penduradas = [
    [COR.ambar, 1, 1.02, true],
    [COR.ambar, 0.8, 0.96, false],
    [COR.rubi, 0.62, 0.96, true],
    [COR.rubi, 0.92, 0.92, false],
    [COR.cobalto, 0.7, 0.86, true],
    [COR.grafite, 0.5, 0.8, false],
  ].map(([cor, haste, cabo, phillips], i) => {
    const o = chave(cor, { haste, cabo, phillips });
    o.position.set(-2.25 + i * 0.4, 2.05, pz + 0.26);
    o.rotation.y = i * 1.7;
    return o;
  });
  const alicates = [
    [COR.rubi, 0.42, 0.45],
    [COR.cobalto, 0.62, 1.15],
  ].map(([cor, bico, x]) => {
    const o = alicate(cor, bico);
    o.position.set(x, 2.02, pz + 0.12);
    return grupo(o, gancho(x - 0.13, 1.84, 0.26), gancho(x + 0.13, 1.84, 0.26));
  });
  const combinadas = lista(6, i => {
    const k = 1.3 - i * 0.12;
    const o = combinada(1.35 - i * 0.14, k);
    o.position.set(-2.2 + i * 0.36, 0.45, pz + 0.12);
    return grupo(o, gancho(-2.2 + i * 0.36, 0.4 - 0.06 * k, 0.24));
  });
  const varao = grupo(
    malha(
      new THREE.CylinderGeometry(0.03, 0.03, 2.7, 14).rotateZ(Math.PI / 2),
      polido,
      3.35,
      2.5,
      pz + 0.45,
    ),
    ...[2.02, 4.68].map(x => bloco(0.05, 0.16, 0.5, MAT.preto, x, 2.5, pz + 0.25, 0.02)),
    ...['vermelho', 'preto', 'amarelo', 'azul', 'cobre'].map((c, i) => {
      const o = carretel(MAT[c], 0);
      o.position.set(2.35 + i * 0.5, 2.5, pz + 0.45);
      return o;
    }),
  );
  const r = sorteio(11);
  const rolo = (cor, x, y) =>
    grupo(
      ...lista(7, i =>
        malha(
          new THREE.TorusGeometry(0.4 + r() * 0.05, 0.026, 8, 56).scale(1, 1.32, 1),
          cor,
          x + (r() - 0.5) * 0.05,
          y + (r() - 0.5) * 0.05,
          pz + 0.14 + i * 0.03,
        ),
      ),
      bloco(0.13, 0.1, 0.26, MAT.preto, x, y + 0.56, pz + 0.24, 0.03),
      tubo(
        [
          [x + 0.36, y - 0.3, pz + 0.32],
          [x + 0.42, y - 0.62, pz + 0.3],
          [x + 0.3, y - 0.86, pz + 0.3],
        ],
        0.026,
        cor,
      ),
      bloco(0.1, 0.17, 0.08, material('#cfe0ee', 0.15, 0, {}), x + 0.28, y - 0.94, pz + 0.3, 0.012),
      gancho(x, y + 0.46, 0.4),
    );
  // gaveteiro de parafusos, com a frente de plástico translúcido
  const acrilico = material('#a9c6de', 0.18, 0, {});
  const gaveteiro = grupo(
    bloco(1.72, 1.5, 0.5, MAT.fosco, 0, 0, 0, 0.03),
    ...lista(20, i => {
      const x = -0.62 + (i % 4) * 0.413;
      const y = 0.56 - Math.floor(i / 4) * 0.28;
      return grupo(
        bloco(0.385, 0.25, 0.04, acrilico, x, y, 0.26, 0.012),
        bloco(0.13, 0.035, 0.07, acrilico, x, y - 0.03, 0.29, 0.01),
        caixa(0.24, 0.07, 0.004, i % 7 === 3 ? MAT.amarelo : MAT.branco, x, y + 0.07, 0.282),
        caixa(0.34, 0.09, 0.004, [MAT.aco, MAT.ouro, MAT.preto][i % 3], x, y - 0.075, 0.2805),
      );
    }),
  );
  gaveteiro.position.set(4.85, 0.98, pz + 0.3);
  const caixaPapel = (w, h, d, x, y, texto) =>
    grupo(
      bloco(w, h, d, MAT.papelao, x, y, pz + 0.46, 0.015),
      caixa(w * 0.16, 0.006, d + 0.004, material('#d9c19a', 0.35), x, y + h / 2 + 0.002, pz + 0.46),
      caixa(
        w * 0.16,
        h * 0.3,
        0.004,
        material('#d9c19a', 0.35),
        x,
        y + h * 0.35,
        pz + 0.46 + d / 2 + 0.002,
      ),
      rotulo(
        texto,
        w * 0.5,
        0.17,
        { cor: '#1d2126', fundo: '#f4f1ea' },
        x - w * 0.12,
        y - h * 0.12,
        pz + 0.463 + d / 2,
      ),
    );
  const mm = multimetro();
  mm.position.set(2.72, 0.14, pz + 0.62);
  mm.rotation.x = -0.12;
  const prateleira = grupo(
    bloco(4.2, 0.1, 0.86, MAT.madeira, 3.75, -0.5, pz + 0.47, 0.02),
    ...[2.1, 5.4].map(x =>
      grupo(
        bloco(0.05, 0.62, 0.05, MAT.preto, x, -0.78, pz + 0.08, 0.01),
        bloco(0.05, 0.05, 0.7, MAT.preto, x, -0.57, pz + 0.4, 0.01),
      ),
    ),
    mm,
    caixaPapel(0.95, 0.62, 0.62, 3.7, -0.13, 'PARAFUSOS'),
    // switch de rede com as portas de frente
    bloco(1.25, 0.18, 0.55, MAT.preto, 5.05, -0.35, pz + 0.46, 0.02),
    ...lista(10, i =>
      grupo(
        caixa(0.08, 0.075, 0.006, MAT.fosco, 4.56 + i * 0.1, -0.36, pz + 0.738),
        caixa(
          0.016,
          0.012,
          0.006,
          material('#6dff9a', 0.4, 0, { emissive: '#3cff7a', emissiveIntensity: i % 3 ? 1.6 : 0 }),
          4.56 + i * 0.1,
          -0.29,
          pz + 0.738,
        ),
      ),
    ),
  );

  const sombra = (g, W, H) => {
    const s = g.createRadialGradient(W / 2, H * 0.5, 90, W / 2, H * 0.5, W * 0.56);
    s.addColorStop(0, 'rgba(8,12,20,0)');
    s.addColorStop(1, 'rgba(8,12,20,.72)');
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
  };
  const mesa = malha(
    new THREE.PlaneGeometry(24, 9.4).rotateX(-Math.PI / 2),
    unico(
      material('#fff', 0.42, 0.02, {
        map: tela(2048, 800, (g, W, H) => {
          for (let i = 0; i < 4; i++) g.drawImage(TABUA.image, i * 512, 0, 512, 512);
          for (let i = 0; i < 4; i++) g.drawImage(TABUA.image, i * 512, 512, 512, 512);
          sombra(g, W, H);
        }),
      }),
    ),
    0,
    -2.56,
    1.6,
  );
  const tapete = malha(
    new THREE.PlaneGeometry(9.4, 5.9).rotateX(-Math.PI / 2),
    unico(
      material('#fff', 0.72, 0, {
        bumpMap: GRAO,
        bumpScale: 0.5,
        map: tela(2048, 1286, (g, W, H) => {
          g.fillStyle = '#245587';
          g.fillRect(0, 0, W, H);
          const k = 2;
          const luz = g.createRadialGradient(W * 0.45, H * 0.45, 100, W * 0.45, H * 0.45, W * 0.62);
          luz.addColorStop(0, 'rgba(190,215,240,.16)');
          luz.addColorStop(1, 'rgba(4,16,34,.34)');
          g.fillStyle = luz;
          g.fillRect(0, 0, W, H);
          for (let i = 0; i <= 64; i++) {
            g.strokeStyle = `rgba(255,255,255,${i % 4 ? 0.05 : 0.17})`;
            g.lineWidth = i % 4 ? 1 : 1.6;
            g.beginPath();
            g.moveTo(i * 32, 0);
            g.lineTo(i * 32, H);
            g.moveTo(0, i * 32);
            g.lineTo(W, i * 32);
            g.stroke();
          }
          g.strokeStyle = 'rgba(255,255,255,.8)';
          g.lineWidth = 4;
          g.strokeRect(44, 44, W - 88, H - 88);
          g.fillStyle = 'rgba(255,255,255,.75)';
          g.font = '600 22px "Saira Semi Condensed", "Arial Narrow", sans-serif';
          g.textAlign = 'center';
          for (let i = 1; i < 15; i++) g.fillText(i * 5, 64 + i * 128, 72);
          g.textAlign = 'left';
          g.fillStyle = '#ffd21f';
          g.beginPath();
          g.moveTo(84 * k, 594 * k);
          g.lineTo(110 * k, 548 * k);
          g.lineTo(136 * k, 594 * k);
          g.fill();
          g.fillStyle = '#fff';
          g.font = '600 40px "Saira Semi Condensed", "Arial Narrow", sans-serif';
          g.fillText(diz('Área protegida contra estática'), 150 * k, 588 * k);
        }),
      }),
    ),
    0,
    -2.485,
    1.2,
  );
  // o que fica em cima da mesa
  const solta = chave(COR.ambar, { haste: 1.05, cabo: 1.05 });
  solta.rotation.set(0, 0.5, Math.PI / 2);
  solta.position.set(2.75, -2.33, 3.5);
  const precisao = grupo(
    malha(
      torno(
        [
          [0, 0],
          [0.05, 0],
          [0.05, 0.5],
          [0.035, 0.55],
          [0.045, 0.6],
          [0.06, 0.64],
          [0.06, 0.7],
          [0, 0.71],
        ],
        18,
      ),
      MAT.aco,
    ),
    malha(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 10), negro, 0, -0.2, 0),
  );
  precisao.rotation.set(0, -0.35, Math.PI / 2);
  precisao.position.set(-3.05, -2.43, 3.35);
  const pires = malha(
    torno(
      [
        [0, 0],
        [0.42, 0],
        [0.5, 0.03],
        [0.56, 0.12],
        [0.575, 0.125],
        [0.58, 0.11],
        [0.52, 0],
        [0.45, -0.03],
        [0, -0.03],
      ],
      48,
    ),
    material('#e3e6ea', 0.25, 1, { side: THREE.DoubleSide }),
    3.75,
    -2.45,
    2.55,
  );
  const parafuso = i => {
    const o = grupo(
      malha(
        torno(
          [
            [0, 0.05],
            [0.045, 0.04],
            [0.06, 0.01],
            [0.06, 0],
            [0.022, 0],
            [0.02, -0.14],
            [0, -0.15],
          ],
          12,
        ),
        i % 3 ? polido : negro,
      ),
      ...lista(4, k =>
        malha(
          new THREE.TorusGeometry(0.022, 0.005, 5, 12).rotateX(Math.PI / 2),
          polido,
          0,
          -0.03 - k * 0.028,
          0,
        ),
      ),
    );
    o.position.set(
      3.75 + Math.cos(i * 2.4) * (0.08 + i * 0.026),
      -2.4,
      2.55 + Math.sin(i * 2.4) * (0.08 + i * 0.026),
    );
    o.rotation.set(1.5, i * 1.9, 0.3);
    return o;
  };
  const seringa = grupo(
    malha(
      torno(
        [
          [0, 0],
          [0.075, 0],
          [0.075, 0.62],
          [0.12, 0.62],
          [0.12, 0.65],
          [0, 0.65],
        ],
        24,
      ),
      material('#dfe4e8', 0.2),
    ),
    malha(
      torno(
        [
          [0, -0.16],
          [0.018, -0.16],
          [0.03, -0.03],
          [0.075, 0],
        ],
        16,
      ),
      MAT.branco,
    ),
    malha(
      torno(
        [
          [0, 0.65],
          [0.02, 0.65],
          [0.02, 0.9],
          [0.09, 0.9],
          [0.09, 0.93],
          [0, 0.93],
        ],
        20,
      ),
      MAT.fosco,
    ),
    malha(
      new THREE.CylinderGeometry(0.0765, 0.0765, 0.34, 24, 1, true),
      material('#2b5fae', 0.4),
      0,
      0.32,
      0,
    ),
  );
  seringa.rotation.set(0, -0.6, Math.PI / 2);
  seringa.position.set(-3.3, -2.4, 2.6);
  const g = fundir(
    grupo(
      mesa,
      bloco(24, 0.36, 9.4, MAT.madeira, 0, -2.745, 1.6, 0.05),
      bloco(9.5, 0.05, 6, MAT.azul, 0, -2.514, 1.2, 0.02),
      tapete,
      painel,
      moldura,
      luminaria,
      suporte,
      ...penduradas,
      ...alicates,
      ...combinadas,
      varao,
      rolo(MAT.azul, 1.25, 0.12),
      gaveteiro,
      prateleira,
      solta,
      precisao,
      pires,
      ...lista(9, parafuso),
      seringa,
    ),
  );
  parede.matrixAutoUpdate = false;
  parede.updateMatrix();
  return g.add(parede);
}
