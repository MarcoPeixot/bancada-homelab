// Estante, rack e switch em 3D.
import * as THREE from 'three';
import { diz } from '../idioma.js';
import { tomadaDaGpu, tomadas } from './cabos.js';
import { bloco, caixa, disco, fundir, grupo, halo, lista, malha, rotulo, unico } from './formas.js';
import { LUZ, MAT, RISCO, material, tela } from './materiais.js';
import { PAS, cpu, nobreak, placa, redePci, ventoinha, water } from './pecas.js';

/** O rack aberto de bancada e o switch de cima dele. O cluster usa os mesmos dois. */
export const LINHA = 0.54;
export const SWITCH = 0.14 + 5 * LINHA;
export const ALTO = SWITCH + 0.5;

export const estante = () =>
  grupo(
    ...[-1.1, 1.1].flatMap(x =>
      [-0.82, 0.82].map(z => bloco(0.07, ALTO, 0.07, MAT.preto, x, ALTO / 2, z, 0.012)),
    ),
    ...[-1.1, 1.1].flatMap(x =>
      [0.06, ALTO - 0.04].map(y => bloco(0.07, 0.07, 1.6, MAT.preto, x, y, 0, 0.012)),
    ),
    bloco(2.27, 0.05, 1.71, MAT.grafite, 0, ALTO, 0, 0.02),
    ...[0, 1, 2, 3, 4, 5].flatMap(i => [
      bloco(2.14, 0.025, 1.7, MAT.aco, 0, 0.12 + i * LINHA, 0, 0.008),
      bloco(2.14, 0.07, 0.02, MAT.aco, 0, 0.09 + i * LINHA, 0.85, 0.006),
    ]),
    ...[-1.1, 1.1].flatMap(x =>
      lista(24, i => caixa(0.022, 0.05, 0.012, MAT.fosco, x, 0.2 + i * 0.125, 0.858)),
    ),
    ...[-1.1, 1.1].flatMap(x =>
      [-0.82, 0.82].map(z =>
        malha(new THREE.CylinderGeometry(0.07, 0.08, 0.05, 20), MAT.borracha, x, 0.025, z),
      ),
    ),
  );

export const switchDeMesa = () =>
  grupo(
    bloco(2, 0.32, 1.1, MAT.verniz, 0, 0.16, 0.34, 0.03),
    ...lista(8, k =>
      grupo(
        caixa(0.16, 0.13, 0.03, MAT.aco, -0.81 + k * 0.25, 0.17, 0.9),
        caixa(0.125, 0.095, 0.034, MAT.fosco, -0.81 + k * 0.25, 0.17, 0.9 + 0.002),
      ),
    ),
    rotulo(diz('SWITCH 1 GIGABIT'), 0.7, 0.07, { cor: '#c7d0db' }, 0.55, 0.285, 0.9),
  );

const rackDeBancada = p => {
  const g = grupo(estante());
  if (p.switch) {
    const s = switchDeMesa();
    s.position.y = SWITCH;
    g.add(s);
  }
  return g;
};

function cooler(p) {
  if (p.radiador) return water();
  if (p.id === 'box') {
    const aletas = lista(48, i => {
      const a = (i * Math.PI) / 24;
      const o = caixa(0.3, 0.012, 0.36, MAT.aleta, Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.22);
      o.rotation.z = a + 0.25;
      return o;
    });
    const v = ventoinha(0.45);
    v.position.z = 0.52;
    return grupo(
      disco(0.17, 0.4, MAT.cobre, 0, 0, 0.2, 28),
      ...aletas,
      v,
      bloco(0.3, 0.3, 0.05, MAT.cobre, 0, 0, 0.025, 0.02),
      ...lista(4, i => {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        return grupo(
          bloco(0.09, 0.09, 0.52, MAT.preto, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.28, 0.02),
          disco(0.05, 0.02, MAT.aco, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.55, 14),
        );
      }),
      malha(new THREE.TorusGeometry(0.49, 0.045, 10, 48), MAT.preto, 0, 0, 0.47),
    );
  }
  const v = ventoinha(0.52, { quadro: true });
  v.rotation.y = Math.PI / 2;
  v.position.set(0, 0, 0.86);
  const tubo = (y, d) =>
    malha(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          [
            [-0.37, y, 1.42],
            [-0.37, y, 0.35],
            [-0.2, y * 0.5, 0.09],
            [0.2, y * 0.5, 0.09],
            [0.37, y, 0.35],
            [0.37, y, 1.42],
          ].map(([a, b, c]) => new THREE.Vector3(a + (a > 0 ? d : -d), b, c)),
        ),
        30,
        0.03,
        8,
      ),
      MAT.cobre,
    );
  return grupo(
    bloco(0.4, 0.42, 0.09, MAT.cobre, 0, 0, 0.045, 0.02),
    bloco(0.56, 0.14, 0.05, MAT.aco, 0, 0, 0.14, 0.02),
    v,
    ...lista(4, i => tubo(-0.42 + i * 0.28, i % 2 ? 0.09 : -0.09)),
    ...[-0.37, 0.37].flatMap(x => [
      ...lista(26, i => caixa(0.42, 1.2, 0.01, MAT.aleta, x, 0, 0.34 + i * 0.0415)),
      ...lista(2, i =>
        caixa(0.05, 1.2, 1.05, MAT.aleta, x + (i ? 0.19 : -0.19), 0, 0.87).rotateZ(0),
      ).map(o => {
        o.scale.x = 0.1;
        return o;
      }),
      bloco(0.46, 1.24, 0.05, MAT.verniz, x, 0, 1.44, 0.02),
      ...lista(4, i =>
        disco(
          0.036,
          0.03,
          MAT.aco,
          x + (x > 0 ? 1 : -1) * (i % 2 ? 0.09 : -0.09),
          -0.42 + i * 0.28,
          1.475,
          14,
        ),
      ),
    ]),
  );
}

const ram = p =>
  p.so
    ? sodimm(p)
    : grupo(
        ...[-0.06, 0.18].flatMap(x => [
          caixa(0.02, 1.32, 0.12, MAT.ouro, x, 0, 0.04),
          caixa(0.024, 1.33, 0.2, MAT.fosco, x, 0, 0.17),
          bloco(0.078, 1.33, 0.3, p.ddr === 'DDR5' ? MAT.aco : MAT.verniz, x, 0, 0.27, 0.018),
          ...lista(6, i => {
            const o = caixa(0.084, 0.035, 0.24, MAT.preto, x, -0.52 + i * 0.21, 0.27);
            o.rotation.x = 0.5;
            return o;
          }),
          bloco(0.055, 1.27, 0.05, LUZ, x, 0, 0.435, 0.02),
          (h => {
            h.rotation.z = Math.PI / 2;
            return h;
          })(halo(1.7, x, 0, 0.47, RISCO, 0.42)),
        ]),
      );

/** Dois pentes de notebook deitados, um atrás do outro. */
const sodimm = p =>
  grupo(
    ...[-0.15, 0.15].map((y, i) =>
      grupo(
        bloco(0.68, 0.29, 0.02, MAT.verniz, 0, y, 0.03 + i * 0.05, 0.004),
        ...lista(4, k =>
          bloco(0.12, 0.17, 0.02, MAT.fosco, -0.24 + k * 0.16, y - 0.01, 0.048 + i * 0.05, 0.004),
        ),
        caixa(0.62, 0.025, 0.022, MAT.ouro, 0, y + 0.13, 0.03 + i * 0.05),
        rotulo(
          `${p.gb / 2} GB`,
          0.3,
          0.1,
          { fundo: '#f1f3f6', cor: '#14171c' },
          0,
          y - 0.01,
          0.0595 + i * 0.05,
        ),
      ),
    ),
  );

function discoRigido(p) {
  if (p.m2) {
    return grupo(
      bloco(0.8, 0.22, 0.018, MAT.preto, 0, 0, 0.02, 0.008),
      ...[-0.22, 0.02, 0.22].map(x => bloco(0.17, 0.17, 0.02, MAT.fosco, x, 0, 0.038, 0.006)),
      caixa(0.03, 0.19, 0.02, MAT.ouro, -0.39, 0, 0.022),
      disco(0.04, 0.03, MAT.aco, 0.41, 0, 0.03, 16),
      rotulo(`NVMe ${p.tb} TB`, 0.6, 0.17, { fundo: '#ffd21f', cor: '#14171c' }, 0.02, 0, 0.0495),
    );
  }
  if (p.ssd) {
    return grupo(
      bloco(0.7, 1, 0.08, MAT.verniz, 0, 0, 0.06, 0.03),
      rotulo(`${p.tb} TB`, 0.52, 0.5, { fundo: '#1c62b8', sub: `${p.mbs} MB/s` }, 0, 0.1, 0.102),
      ...tomadas(p),
      ...lista(4, i =>
        disco(0.022, 0.01, MAT.aco, i % 2 ? 0.31 : -0.31, i > 1 ? 0.45 : -0.45, 0.103, 10),
      ),
    );
  }
  return grupo(
    bloco(1, 1.46, 0.26, MAT.aco, 0, 0, 0.15, 0.04),
    malha(
      new THREE.CylinderGeometry(0.42, 0.42, 0.012, 48).rotateX(Math.PI / 2),
      MAT.grafite,
      0,
      0.24,
      0.284,
    ),
    malha(new THREE.TorusGeometry(0.43, 0.012, 6, 48), MAT.aco, 0, 0.24, 0.284),
    disco(0.11, 0.02, MAT.aco, 0, 0.24, 0.29, 28),
    rotulo(
      `${p.tb} TB`,
      0.8,
      0.44,
      { fundo: '#f1f3f6', cor: '#14171c', sub: `${p.mbs} MB/s` },
      0,
      -0.42,
      0.285,
    ),
    ...tomadas(p),
    ...lista(6, i =>
      disco(0.03, 0.02, MAT.fosco, i % 2 ? 0.44 : -0.44, -0.66 + (i >> 1) * 0.66, 0.283, 8),
    ),
  );
}

/**
 * Disco de dados na gaveta da frente: o que se vê é a frente da gaveta. Âncora no centro da frente.
 */
function gaveta(p) {
  return grupo(
    bloco(1.5, 0.36, 0.05, MAT.preto, 0, 0, 0, 0.03),
    bloco(0.5, 0.05, 0.05, MAT.aco, -0.42, -0.1, 0.045, 0.02),
    ...lista(12, i => caixa(0.014, 0.12, 0.012, MAT.fosco, -0.64 + i * 0.04, 0.07, 0.026)),
    rotulo(
      `${p.ssd ? 'SSD' : diz('HD')} ${p.tb} TB`,
      0.56,
      0.2,
      { fundo: '#ffd21f', cor: '#14171c' },
      0.24,
      0,
      0.027,
    ),
    disco(0.024, 0.02, LUZ, 0.64, 0.06, 0.03, 14),
    halo(0.2, 0.64, 0.06, 0.045),
    bloco(
      p.ssd ? 1 : 1.42,
      p.ssd ? 0.08 : 0.24,
      1.0,
      p.ssd ? MAT.verniz : MAT.aco,
      0,
      -0.02,
      -0.56,
      0.03,
    ),
    ...tomadas(p, true),
  );
}

function gpu(p) {
  const { comp: c, esp: e } = p;
  const n = c > 3 ? 3 : 2;
  const casca = p.amd
    ? MAT.grafite
    : p.vram >= 24
      ? MAT.verniz
      : p.vram === 16
        ? MAT.branco
        : MAT.verniz;
  const r = Math.min(0.47, (c - 0.3) / n / 2.25);
  const claro = casca === MAT.branco;
  const fas = lista(n, i => {
    const v = ventoinha(r, { luz: false });
    v.rotation.x = Math.PI / 2;
    v.position.set(0.2 + ((c - 0.3) * (i + 0.5)) / n, -e + 0.01, 0.74);
    return v;
  });
  const marca = rotulo(
    p.amd ? 'RADEON' : 'GEFORCE',
    c * 0.3,
    0.13,
    { cor: claro ? '#14171c' : '#c7d0db' },
    c * 0.36,
    0.0945,
    0.98,
  );
  marca.rotation.x = -Math.PI / 2;
  const en = tomadaDaGpu(p);
  return grupo(
    // chapa de trás, com respiro na ponta e parafusos
    bloco(c, 0.045, 1.28, claro ? MAT.branco : MAT.grafite, c / 2 + 0.02, 0.07, 0.75, 0.02),
    ...lista(12, i => {
      const o = caixa(0.03, 0.012, 0.62, MAT.preto, c - 0.82 + i * 0.058, 0.093, 0.75);
      o.rotation.y = 0.35;
      return o;
    }),
    ...lista(6, i => {
      const o = disco(
        0.024,
        0.012,
        MAT.aco,
        0.3 + ((i % 3) * (c - 1.5)) / 2,
        0.095,
        i > 2 ? 1.3 : 0.24,
        10,
      );
      o.rotation.x = 0;
      return o;
    }),
    marca,
    caixa(c - 0.1, 0.03, 1.15, MAT.fosco, c / 2, 0.03, 0.74),
    ...lista(Math.floor((c - 0.3) / 0.042), i =>
      caixa(0.01, e - 0.12, 1.1, MAT.aleta, 0.16 + i * 0.042, -e / 2 + 0.02, 0.74),
    ),
    ...lista(3, i =>
      malha(
        new THREE.CylinderGeometry(0.026, 0.026, c - 0.35, 10).rotateZ(Math.PI / 2),
        MAT.cobre,
        c / 2,
        -0.06 - i * 0.02,
        0.45 + i * 0.28,
      ),
    ),
    bloco(c, 0.09, 1.26, casca, c / 2 + 0.02, -e + 0.07, 0.75, 0.035),
    bloco(0.2, e, 1.26, casca, c - 0.08, -e / 2 + 0.05, 0.75, 0.05),
    bloco(0.16, e, 1.26, casca, 0.12, -e / 2 + 0.05, 0.75, 0.04),
    // lateral: chanfros, faixa de luz e nome
    bloco(c * 0.54, e - 0.1, 0.06, casca, c * 0.45, -e / 2 + 0.05, 1.355, 0.025),
    ...(en ? [0.13] : [0.13, 0.77]).map((k, i) => {
      const o = bloco(
        c * 0.15,
        0.05,
        0.07,
        claro ? MAT.preto : MAT.aco,
        c * k,
        -e / 2 + 0.05,
        1.352,
        0.02,
      );
      o.rotation.z = i ? -0.5 : 0.5;
      return o;
    }),
    caixa(c * 0.46, 0.022, 0.02, LUZ, c * 0.45, -e + 0.14, 1.385),
    halo(c * 0.62, c * 0.45, -e + 0.14, 1.4, RISCO, 0.3),
    rotulo(
      p.nome.replace(diz(' (usada)'), ''),
      c * 0.42,
      (e - 0.1) * 0.62,
      { cor: claro ? '#14171c' : '#fff' },
      c * 0.45,
      -e / 2 + 0.09,
      1.388,
    ),
    // espelho traseiro com as saídas de vídeo, contatos e energia
    caixa(0.03, e + 0.1, 1.2, MAT.aco, 0, -e / 2 + 0.05, 0.62),
    ...lista(4, i => caixa(0.012, 0.09, 0.17, MAT.preto, -0.018, -0.08, 0.25 + i * 0.24)),
    caixa(0.86, 0.02, 0.12, MAT.ouro, 0.8, 0, 0.1),
    // a carcaça abraça a tomada de energia: um pilar embaixo, uma aba de cada lado e a placa de
    // circuito atrás
    ...(en
      ? [
          bloco(en.larg + 0.13, e - 0.235, 0.24, casca, en.x, -e / 2 - 0.0175, 1.275, 0.02),
          ...[-1, 1].map(s =>
            bloco(
              0.055,
              0.17,
              0.24,
              casca,
              en.x + s * (en.larg / 2 + 0.0375),
              -0.075,
              1.275,
              0.012,
            ),
          ),
          caixa(en.larg + 0.02, 0.15, 0.13, MAT.fosco, en.x, -0.06, 1.235),
        ]
      : []),
    ...tomadas(p),
    ...fas,
  );
}

function fonte(p) {
  const v = ventoinha(0.58, { luz: false });
  v.rotation.x = -Math.PI / 2;
  v.position.y = 0.36;
  return grupo(
    bloco(1.5, 0.8, 1.5, MAT.preto, 0, -0.01, 0, 0.05),
    v,
    ...lista(5, i =>
      malha(
        new THREE.TorusGeometry(0.1 + i * 0.12, 0.009, 6, 44).rotateX(Math.PI / 2),
        MAT.aco,
        0,
        0.42,
        0,
      ),
    ),
    ...lista(2, i => {
      const o = caixa(1.2, 0.012, 0.02, MAT.aco, 0, 0.42, 0);
      o.rotation.y = Math.PI / 4 + (i * Math.PI) / 2;
      return o;
    }),
    caixa(1.3, 0.035, 0.004, MAT.amarelo, 0, 0.2, 0.752),
    rotulo(`${p.watts} W`, 0.72, 0.3, { cor: '#fff' }, -0.28, -0.01, 0.7525),
    rotulo(
      '80 PLUS',
      0.36,
      0.22,
      { fundo: '#d8b04a', cor: '#14171c', sub: 'GOLD' },
      0.44,
      -0.01,
      0.7525,
    ),
    ...tomadas(p),
    ...lista(4, i =>
      disco(0.03, 0.015, MAT.aco, i % 2 ? 0.68 : -0.68, i > 1 ? 0.32 : -0.34, 0.752, 10),
    ),
  );
}

const FABRICA = {
  rede: redePci,
  rack: rackDeBancada,
  nobreak,
  placa,
  cpu,
  cooler,
  ram,
  disco: discoRigido,
  gpu,
  fonte,
};

export const modelo = (p, naGaveta) => fundir((naGaveta ? gaveta : FABRICA[p.tipo])(p));

/** Corredor de data center, para as máquinas alugadas. A sua fica acesa em amarelo. */
export function rack() {
  const servidor = (y, h, i) =>
    grupo(
      bloco(3.5, h - 0.04, 0.2, i % 3 ? MAT.preto : MAT.grafite, 0, y, 1.5, 0.02),
      ...lista(i % 2 ? 8 : 12, k =>
        bloco(
          i % 2 ? 0.3 : 0.18,
          h - 0.14,
          0.04,
          MAT.fosco,
          -1.5 + k * (i % 2 ? 0.34 : 0.21),
          y,
          1.61,
          0.01,
        ),
      ),
      ...lista(3, k => caixa(0.05, 0.03, 0.012, LUZ, 1.32 + k * 0.1, y + 0.02, 1.605)),
      halo(0.55, 1.42, y + 0.02, 1.62, RISCO, 0.2),
      ...[-1.86, 1.86].map(x => bloco(0.2, h - 0.04, 0.05, MAT.aco, x, y, 1.62, 0.01)),
    );
  const armario = (x, dest) => {
    const alturas = [0.38, 0.38, 0.62, 0.38, 0.38, 0.62, 0.38, 0.38, 0.62, 0.38];
    const itens = [];
    let y = 2.05;
    alturas.forEach((h, i) => {
      if (!(dest && i === 4)) {
        itens.push(servidor(y - h / 2, h, i));
      } else {
        itens.push(
          bloco(3.5, h - 0.04, 0.24, MAT.amarelo, 0, y - h / 2, 1.52, 0.02),
          rotulo(diz('SUA MÁQUINA'), 1.5, 0.24, { cor: '#14171c' }, -0.5, y - h / 2, 1.646),
          ...lista(3, k => caixa(0.06, 0.04, 0.012, LUZ, 1.2 + k * 0.13, y - h / 2, 1.645)),
          halo(0.7, 1.33, y - h / 2, 1.66, RISCO, 0.3),
        );
      }
      y -= h;
    });
    const o = grupo(
      ...[-2.02, 2.02].map(k => bloco(0.12, 4.9, 2.1, MAT.preto, k, -0.05, 0.7, 0.02)),
      bloco(4.16, 0.14, 2.1, MAT.preto, 0, 2.38, 0.7, 0.02),
      bloco(4.16, 0.14, 2.1, MAT.preto, 0, -2.44, 0.7, 0.02),
      caixa(4, 4.8, 0.05, MAT.fosco, 0, -0.05, -0.3),
      ...itens,
    );
    o.position.x = x;
    return o;
  };
  const feixe = malha(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [-6.5, 2.9, 0.8],
          [-2, 2.75, 1],
          [2, 2.75, 1],
          [6.5, 2.9, 0.8],
        ].map(a => new THREE.Vector3(...a)),
      ),
      30,
      0.12,
      8,
    ),
    MAT.azul,
  );
  const piso = malha(
    new THREE.PlaneGeometry(26, 16).rotateX(-Math.PI / 2),
    unico(
      material('#fff', 0.35, 0.1, {
        map: tela(1024, 640, (g, W, H) => {
          const v = g.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.45, 560);
          v.addColorStop(0, '#9fb6d2');
          v.addColorStop(1, '#0b2346');
          g.fillStyle = v;
          g.fillRect(0, 0, W, H);
          g.strokeStyle = 'rgba(10,30,60,.5)';
          g.lineWidth = 2;
          for (let i = 0; i <= 16; i++) {
            g.beginPath();
            g.moveTo(i * 64, 0);
            g.lineTo(i * 64, H);
            g.moveTo(0, i * 64);
            g.lineTo(W, i * 64);
            g.stroke();
          }
        }),
      }),
    ),
    0,
    -2.54,
    2,
  );
  return fundir(grupo(armario(0, true), armario(-4.35), armario(4.35), feixe, piso));
}

export function descartar(o) {
  o.removeFromParent();
  o.traverse(x => {
    if (!x.isMesh || x.geometry === PAS) return;
    x.geometry.dispose();
    if (x.userData.unico) {
      x.material.map?.dispose();
      x.material.dispose();
    }
  });
}
