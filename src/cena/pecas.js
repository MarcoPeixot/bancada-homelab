// As peças do computador em 3D, feitas por código. Cada modelo nasce em volta da sua âncora.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { diz } from '../idioma.js';
import { tomadas } from './cabos.js';
import { bloco, caixa, disco, grupo, halo, lista, malha, rotulo, unico } from './formas.js';
import { LUZ, MAT, material, sorteio, tela } from './materiais.js';

export const PAS = (() => {
  const pa = i => {
    const geo = new THREE.PlaneGeometry(1, 1, 7, 4);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) + 0.5;
      const v = p.getY(k);
      const r = 0.3 + 0.66 * u;
      const a = (i * Math.PI * 2) / 9 + 0.55 * u * u + v * (0.62 - 0.12 * u);
      p.setXYZ(k, r * Math.cos(a), r * Math.sin(a), v * (0.34 - 0.14 * u));
    }
    geo.computeVertexNormals();
    return geo;
  };
  const cubo = new THREE.CylinderGeometry(0.33, 0.33, 0.3, 28);
  cubo.rotateX(Math.PI / 2);
  return mergeGeometries([...lista(9, pa), cubo]);
})();

export function ventoinha(r, { quadro = false, clara = false, luz = true } = {}) {
  const h = malha(PAS, MAT.helice);
  h.scale.setScalar(r * 0.94);
  h.userData.solto = true;
  h.castShadow = true;
  const g = grupo(
    h,
    malha(new THREE.TorusGeometry(r, r * 0.045, 8, 48), luz ? LUZ : MAT.preto, 0, 0, r * 0.12),
    malha(
      new THREE.CylinderGeometry(r * 0.2, r * 0.2, 0.012, 28).rotateX(Math.PI / 2),
      MAT.aco,
      0,
      0,
      r * 0.155,
    ),
  );
  if (luz) g.add(halo(r * 3.15, 0, 0, r * 0.2));
  if (quadro) {
    const s = new THREE.Shape();
    const l = r * 1.1;
    const c = r * 0.2;
    s.moveTo(-l + c, -l)
      .lineTo(l - c, -l)
      .quadraticCurveTo(l, -l, l, -l + c)
      .lineTo(l, l - c)
      .quadraticCurveTo(l, l, l - c, l)
      .lineTo(-l + c, l)
      .quadraticCurveTo(-l, l, -l, l - c)
      .lineTo(-l, -l + c)
      .quadraticCurveTo(-l, -l, -l + c, -l);
    s.holes.push(new THREE.Path().absarc(0, 0, r, 0, Math.PI * 2, true));
    g.add(
      malha(
        new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }),
        clara ? MAT.branco : MAT.preto,
        0,
        0,
        -0.1,
      ),
    );
  }
  return g;
}

function trilhas(cor, traco, w, h, nomes = []) {
  const rnd = sorteio();
  return tela(1024, Math.round((1024 * h) / w), (g, W, H) => {
    g.fillStyle = cor;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = traco;
    g.fillStyle = traco;
    g.lineWidth = 1.6;
    g.lineJoin = 'round';
    for (let i = 0; i < 46; i++) {
      let x = rnd() * W;
      let y = rnd() * H;
      let d = (Math.floor(rnd() * 4) * Math.PI) / 2;
      const n = 2 + Math.floor(rnd() * 5);
      const pts = [[x, y]];
      for (let k = 0; k < 4; k++) {
        const c = 25 + rnd() * 130;
        x += Math.cos(d) * c;
        y += Math.sin(d) * c;
        pts.push([x, y]);
        d += ((rnd() < 0.5 ? 1 : -1) * Math.PI) / 4;
      }
      for (let j = 0; j < n; j++) {
        g.beginPath();
        pts.forEach(([a, b], k) =>
          k ? g.lineTo(a + j * 5, b + j * 5) : g.moveTo(a + j * 5, b + j * 5),
        );
        g.stroke();
        const [a, b] = pts.at(-1);
        g.beginPath();
        g.arc(a + j * 5, b + j * 5, 2.6, 0, 7);
        g.fill();
      }
    }
    // serigrafia: nomes e contornos dos componentes, como em uma placa de verdade
    g.strokeStyle = g.fillStyle = 'rgba(235,242,250,.62)';
    g.lineWidth = 1.4;
    g.font = '600 13px "Saira Semi Condensed", "Arial Narrow", sans-serif';
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const a = 8 + rnd() * 16;
      const b = 6 + rnd() * 9;
      g.strokeRect(x, y, a, b);
      if (i % 2) g.fillText('RCUL'[i % 4] + (100 + i * 7), x + a + 4, y + b);
    }
    const px = x => (x / w + 0.5) * W;
    g.font = '700 19px "Saira Semi Condensed", "Arial Narrow", sans-serif';
    for (const [n, x, y] of nomes) g.fillText(n, px(x), (y * W) / w);
  });
}

export function placa(p) {
  const W = 2.44;
  const H = p.micro ? 2.44 : 3.05;
  const cy = 1.525 - H / 2;
  const topo = p.slots === 2 ? MAT.aco : MAT.grafite;
  const escuro = p.slots !== 2;
  const [cor, traco] = p.micro
    ? ['#0b3a30', '#16594a']
    : p.slots === 2
      ? ['#15181d', '#2a3038']
      : ['#101f33', '#1f3a5a'];
  const nomes = [
    [p.nome.replace(diz('Placa '), '').toUpperCase(), 0.0, 1.35],
    ['CPU_FAN', -0.2, 0.2],
    ...lista(4, i => [
      `${p.ddr}_${'AABB'[i]}${(i % 2) + 1}`,
      0.47 + i * 0.12,
      0.17 + (i % 2) * 0.05,
    ]),
    ['PCIEX16_1', -0.9, 1.8],
    ['M2_1', -0.98, 2.0],
    ['SATA6G', 0.9, 1.5],
    ['EATXPWR', 0.86, 1.4],
    ['AUDIO', -1.1, 2.3],
    ['USB32', 0.78, 1.83],
  ];
  const pcb = malha(
    new THREE.PlaneGeometry(W, H),
    unico(
      new THREE.MeshPhysicalMaterial({
        color: '#fff',
        roughness: 0.5,
        metalness: 0.1,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
        map: trilhas(cor, traco, W, H, nomes),
      }),
    ),
    0,
    cy,
    0.026,
  );
  const painel = (w, h, d, x, y, z) =>
    grupo(
      bloco(w, h, d, topo, x, y, z, 0.05),
      ...lista(3, i =>
        caixa(0.02, h * 0.82, 0.012, MAT.preto, x - w / 2 + 0.07 + i * 0.05, y, z + d / 2 + 0.001),
      ),
    );
  const g = grupo(
    bloco(W, H, 0.05, MAT.preto, 0, cy, 0, 0.02),
    pcb,
    // tampa das portas traseiras e dissipadores da alimentação
    bloco(0.36, 1.45, 0.4, topo, -1.02, 0.72, 0.22, 0.05),
    caixa(0.02, 1.3, 0.012, MAT.preto, -0.9, 0.72, 0.422),
    caixa(0.3, 0.016, 0.012, LUZ, -1.02, 0.12, 0.424),
    bloco(0.05, 1.2, 0.34, MAT.preto, -0.79, 0.72, 0.17, 0.02),
    ...lista(9, i => bloco(0.27, 0.075, 0.32, topo, -0.63, 0.2 + i * 0.118, 0.18, 0.012)),
    malha(new THREE.CapsuleGeometry(0.03, 0.75, 4, 10), MAT.cobre, -0.63, 0.67, 0.35),
    ...lista(11, i => bloco(0.065, 0.24, 0.3, topo, -0.42 + i * 0.092, 1.3, 0.17, 0.012)),
    ...lista(8, i => bloco(0.1, 0.1, 0.09, MAT.fosco, -0.42, 0.16 + i * 0.118, 0.07, 0.01)),
    ...lista(7, i => bloco(0.1, 0.1, 0.09, MAT.fosco, -0.36 + i * 0.125, 1.1, 0.07, 0.01)),
    // portas de trás
    ...[
      [0.2, 0.15, 'preto'],
      [0.42, 0.2, 'azul'],
      [0.66, 0.2, 'vermelho'],
      [0.92, 0.24, 'aco'],
      [1.16, 0.15, 'azul'],
      [1.36, 0.12, 'preto'],
    ].map(([y, h, c]) =>
      grupo(
        bloco(0.2, h, 0.26, MAT.aco, -1.24, y, 0.2, 0.01),
        caixa(0.012, h - 0.05, 0.19, MAT[c === 'aco' ? 'preto' : c], -1.342, y, 0.2),
      ),
    ),
    // soquete com moldura, alavanca e contatos
    bloco(0.58, 0.62, 0.05, MAT.aco, -0.1, 0.6, 0.05, 0.02),
    bloco(0.44, 0.44, 0.02, MAT.preto, -0.1, 0.6, 0.075, 0.005),
    caixa(0.36, 0.36, 0.012, MAT.ouro, -0.1, 0.6, 0.082),
    caixa(0.1, 0.1, 0.014, MAT.preto, -0.1, 0.6, 0.083),
    caixa(0.018, 0.56, 0.018, MAT.aleta, 0.225, 0.6, 0.075),
    ...lista(4, i =>
      disco(
        0.03,
        0.05,
        MAT.aleta,
        -0.1 + (i % 2 ? 0.36 : -0.36),
        0.6 + (i > 1 ? 0.36 : -0.36),
        0.05,
        12,
      ),
    ),
    // memória
    ...lista(4, i =>
      bloco(0.066, 1.38, 0.1, i % 2 ? MAT.aco : MAT.preto, 0.53 + i * 0.12, 0.6, 0.075, 0.01),
    ),
    ...lista(4, i => caixa(0.016, 1.26, 0.012, MAT.ouro, 0.53 + i * 0.12, 0.6, 0.122)),
    ...lista(8, i =>
      bloco(
        0.07,
        0.07,
        0.17,
        MAT.fosco,
        0.53 + (i >> 1) * 0.12,
        0.6 + (i % 2 ? 0.7 : -0.7),
        0.1,
        0.012,
      ),
    ),
    // placa de vídeo, placas menores e M.2
    ...lista(p.slots, i => bloco(0.92, 0.1, 0.13, MAT.aco, -0.42, -0.35 - i * 0.7, 0.085, 0.015)),
    ...lista(p.slots, i => caixa(0.86, 0.024, 0.012, MAT.preto, -0.42, -0.35 - i * 0.7, 0.151)),
    ...lista(p.slots, i => bloco(0.09, 0.13, 0.17, MAT.fosco, 0.08, -0.35 - i * 0.7, 0.09, 0.015)),
    bloco(0.3, 0.07, 0.1, MAT.preto, -0.72, -0.86, 0.07, 0.01),
    caixa(0.1, 0.18, 0.05, MAT.preto, -0.5, -0.09, 0.05),
    disco(0.03, 0.05, MAT.ouro, 0.33, -0.09, 0.05),
    painel(0.74, p.micro ? 0.42 : 0.7, 0.12, 0.62, p.micro ? -0.62 : -0.88, 0.09),
    ...(p.slots === 2 ? [painel(0.9, 0.24, 0.1, -0.42, -1.33, 0.08)] : []),
    // conectores de energia, SATA e USB
    ...tomadas(p),
    bloco(0.08, 0.2, 0.12, MAT.azul, 1.13, -0.52, 0.08, 0.01),
    disco(0.1, 0.035, MAT.aco, 0.12, -0.62, 0.045, 28),
    ...lista(14, i =>
      disco(
        0.034,
        0.1,
        i % 5 ? MAT.aleta : MAT.preto,
        -0.44 + i * 0.066,
        0.2 - (i % 2) * 0.05,
        0.07,
        14,
      ),
    ),
    ...lista(5, i => disco(0.03, 0.09, MAT.ouro, -1.08, -0.5 - i * 0.1, 0.07, 12)),
    ...lista(12, i =>
      bloco(
        0.1,
        0.07,
        0.03,
        MAT.fosco,
        -0.35 + (i % 4) * 0.18,
        -0.52 - Math.floor(i / 4) * 0.12,
        0.04,
        0.004,
      ),
    ),
    ...lista(26, i =>
      caixa(
        0.022,
        0.034,
        0.018,
        i % 3 ? MAT.papelao : MAT.aleta,
        -1.05 + ((i * 0.37) % 2.1),
        0.05 - ((i * 0.61) % (H - 1.65)),
        0.035,
      ),
    ),
    ...lista(8, i =>
      disco(
        0.045,
        0.02,
        MAT.ouro,
        i % 2 ? 1.14 : -1.14,
        1.44 - ((i >> 1) * (H - 0.18)) / 3,
        0.033,
        14,
      ),
    ),
    ...lista(8, i =>
      disco(
        0.03,
        0.03,
        MAT.aco,
        i % 2 ? 1.14 : -1.14,
        1.44 - ((i >> 1) * (H - 0.18)) / 3,
        0.045,
        8,
      ),
    ),
  );
  const nome = rotulo(
    p.nome.replace(diz('Placa '), ''),
    0.6,
    0.18,
    { cor: escuro ? '#fff' : '#1a1d22' },
    0.66,
    p.micro ? -0.62 : -0.88,
    0.153,
  );
  const soq = rotulo(p.soquete, 0.6, 0.2, { cor: escuro ? '#fff' : '#1a1d22' }, -1.05, 0.78, 0.425);
  soq.rotation.z = Math.PI / 2;
  return g.add(nome, soq);
}

export const cpu = p => {
  // a tampa dos Ryzen de AM5 tem recortes nas bordas, com capacitores aparecendo
  const am5 = p.soquete === 'AM5';
  return grupo(
    bloco(0.42, 0.42, 0.03, am5 ? MAT.fosco : MAT.azul, 0, 0, 0.015, 0.01),
    bloco(am5 ? 0.3 : 0.38, 0.38, 0.05, MAT.aco, 0, 0, 0.045, 0.02),
    ...(am5
      ? [
          bloco(0.38, 0.22, 0.05, MAT.aco, 0, 0, 0.045, 0.02),
          ...lista(16, i =>
            caixa(
              0.018,
              0.026,
              0.02,
              MAT.papelao,
              (i % 2 ? 1 : -1) * (0.165 + (i >> 3) * 0.022),
              (i % 8 > 3 ? 1 : -1) * (0.13 + ((i >> 1) % 2) * 0.035),
              0.038,
            ),
          ),
        ]
      : []),
    rotulo(
      p.marca === 'Intel' ? p.nome.split('-')[0].toUpperCase() : 'RYZEN ' + p.nome.split(' ')[1],
      0.28,
      0.16,
      { cor: '#3c424b', sub: p.marca === 'Intel' ? p.nome.split('-')[1] : p.nome.split(' ')[2] },
      0,
      0,
      0.0715,
    ),
    caixa(0.03, 0.03, 0.004, MAT.ouro, -0.19, -0.19, 0.032),
  );
};

/** Bomba em cima do processador, duas mangueiras e o radiador no teto, com duas ventoinhas. */
export function water() {
  const y = 1.04;
  const z = 0.95;
  const fas = [-0.38, 0.84].map(x => {
    const v = ventoinha(0.52, { quadro: true });
    v.rotation.x = Math.PI / 2;
    v.position.set(x, y - 0.24, z);
    return v;
  });
  const mangueira = d =>
    malha(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          [
            [0.24, 0.14 * d, 0.3],
            [0.5, 0.2 * d + 0.05, 0.42],
            [1.02, 0.35 + 0.08 * d, 0.95 + 0.14 * d],
            [1.62, 0.7, 1 + 0.18 * d],
            [1.62, y, z + 0.17 * d],
            [1.44, y, z + 0.17 * d],
          ].map(a => new THREE.Vector3(...a)),
        ),
        50,
        0.062,
        10,
      ),
      MAT.borracha,
    );
  return grupo(
    bloco(0.52, 0.52, 0.06, MAT.cobre, 0, 0, 0.03, 0.02),
    disco(0.34, 0.3, MAT.preto, 0, 0, 0.21, 48),
    disco(0.29, 0.02, MAT.fosco, 0, 0, 0.365, 48),
    malha(new THREE.TorusGeometry(0.31, 0.018, 8, 56), LUZ, 0, 0, 0.365),
    halo(1.05, 0, 0, 0.37),
    rotulo(diz('BOMBA'), 0.34, 0.12, { cor: '#dfe5ec' }, 0, 0, 0.377),
    ...lista(4, i =>
      bloco(
        0.09,
        0.09,
        0.12,
        MAT.aco,
        (i % 2 ? 1 : -1) * 0.36,
        (i > 1 ? 1 : -1) * 0.36,
        0.08,
        0.02,
      ),
    ),
    ...[-1, 1].map(mangueira),
    bloco(2.42, 0.06, 1.16, MAT.preto, 0.23, y + 0.1, z, 0.02),
    bloco(2.42, 0.06, 1.16, MAT.preto, 0.23, y - 0.1, z, 0.02),
    ...[-0.98, 1.44].map(x => bloco(0.12, 0.2, 1.16, MAT.preto, x, y, z, 0.03)),
    ...lista(70, i => caixa(0.01, 0.15, 1.1, MAT.aleta, -0.9 + i * 0.0325, y, z)),
    ...fas,
  );
}

/** Placa de rede: um dissipador no meio e as portas no espelho de trás. */
export const redePci = p =>
  grupo(
    caixa(1.15, 0.022, 0.72, unico(material('#0d4030', 0.5, 0.1)), 0.62, 0, 0.42),
    caixa(0.03, 0.2, 1.1, MAT.aco, 0, -0.04, 0.6),
    caixa(0.3, 0.02, 0.12, MAT.ouro, 0.48, 0, 0.06),
    bloco(0.42, 0.1, 0.42, MAT.preto, 0.68, -0.055, 0.42, 0.01),
    ...lista(8, i => caixa(0.4, 0.06, 0.014, MAT.fosco, 0.68, -0.13, 0.25 + i * 0.049)),
    ...lista(p.gbps > 5 ? 2 : 1, i =>
      grupo(
        caixa(0.26, 0.14, 0.18, MAT.aco, 0.13, -0.08, 0.34 + i * 0.24),
        caixa(0.012, 0.09, 0.12, MAT.fosco, -0.012, -0.08, 0.34 + i * 0.24),
      ),
    ),
    ...lista(6, i => caixa(0.05, 0.03, 0.04, MAT.papelao, 1, -0.02, 0.2 + i * 0.09)),
    (r => {
      r.rotation.x = -Math.PI / 2;
      return r;
    })(
      rotulo(
        `${p.gbps > 5 ? '10' : diz('2,5')} Gb/s`,
        0.5,
        0.16,
        { cor: '#fff' },
        0.7,
        0.0125,
        0.42,
      ),
    ),
  );

export function nobreak(p) {
  const g = p.watts > 500 ? 1.25 : 1;
  const W = 0.72 * g;
  const H = 1.25 * g;
  const D = 1.9 * g;
  return grupo(
    bloco(W, H, D, MAT.verniz, 0, H / 2 + 0.03, 0, 0.05),
    bloco(W - 0.08, H * 0.3, 0.02, MAT.fosco, 0, H * 0.78, D / 2 + 0.004, 0.01),
    rotulo(
      p.nome.replace(diz('Nobreak '), ''),
      W * 0.76,
      0.17,
      { cor: '#dfe5ec' },
      0,
      H * 0.82,
      D / 2 + 0.018,
    ),
    disco(0.07, 0.03, MAT.aco, 0, H * 0.46, D / 2 + 0.01, 28),
    disco(0.03, 0.02, LUZ, 0, H * 0.6, D / 2 + 0.01, 16),
    ...lista(8, i => caixa(W * 0.7, 0.014, 0.012, MAT.fosco, 0, 0.12 + i * 0.045, D / 2 + 0.002)),
    ...lista(4, i =>
      bloco(
        0.12,
        0.04,
        0.12,
        MAT.borracha,
        (i % 2 ? 1 : -1) * W * 0.36,
        0.02,
        (i > 1 ? 1 : -1) * D * 0.42,
        0.01,
      ),
    ),
  );
}
