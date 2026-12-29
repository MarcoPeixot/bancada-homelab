// Gabinetes, mini PCs e o Mac mini. 1 unidade = 10 cm.
// Cada um devolve { base, camadas }: camadas são as partes que abrem, com o quanto cada uma se
// afasta.
import * as THREE from 'three';
import { diz } from '../idioma.js';
import {
  bloco,
  caixa,
  disco,
  extrudar,
  fundir,
  grupo,
  halo,
  lista,
  malha,
  rotulo,
  unico,
} from './formas.js';
import { GRAO, LUZ, MAT, RISCO, comGrao, material, tela } from './materiais.js';
import { ventoinha } from './pecas.js';

const COR = {
  neve: comGrao('#e8ebee', 0.42, 0.1, 0.3),
  nevoa: comGrao('#c3cad2', 0.5, 0.15, 0.3),
  carvao: comGrao('#2d3137', 0.5, 0.35, 0.45),
  chumbo: comGrao('#87909a', 0.5, 0.35, 0.35),
  noite: comGrao('#3a4048', 0.5, 0.3, 0.4),
  nogueira: Object.assign(material('#7a4a2b', 0.5), { userData: { grao: 0.5 } }),
  latao: material('#c9a35a', 0.3, 1),
  aluminio: Object.assign(material('#d5d7d9', 0.36, 0.92, { bumpMap: GRAO, bumpScale: 0.12 }), {
    userData: { grao: 5 },
  }),
};

const retangulo = (w, h, r, x = 0, y = 0) => {
  const s = new THREE.Shape();
  const a = w / 2;
  const b = h / 2;
  return s
    .moveTo(x - a + r, y - b)
    .lineTo(x + a - r, y - b)
    .quadraticCurveTo(x + a, y - b, x + a, y - b + r)
    .lineTo(x + a, y + b - r)
    .quadraticCurveTo(x + a, y + b, x + a - r, y + b)
    .lineTo(x - a + r, y + b)
    .quadraticCurveTo(x - a, y + b, x - a, y + b - r)
    .lineTo(x - a, y - b + r)
    .quadraticCurveTo(x - a, y - b, x - a + r, y - b);
};

const circulo = (r, x, y) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true);

/** Chapa em pé, de frente para os lados (eixo x). A forma usa (z, y). */
const lateral = (forma, e, mat, x) => {
  const o = extrudar(forma, e, mat, 0, 0, 0, 0.008);
  o.geometry.rotateY(-Math.PI / 2);
  o.position.x = x + e / 2;
  return o;
};

/** Tela metálica: furos na textura, sem um triângulo a mais. */
const furinhos = (cor, w, h, passo = 0.075) => {
  const map = tela(
    64,
    64,
    (g, W) => {
      g.clearRect(0, 0, W, W);
      g.fillStyle = cor;
      g.fillRect(0, 0, W, W);
      g.globalCompositeOperation = 'destination-out';
      for (const [x, y] of [
        [16, 16],
        [48, 48],
      ]) {
        g.beginPath();
        g.arc(x, y, 12, 0, 7);
        g.fill();
      }
    },
    true,
  );
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(w / passo / 2, h / passo / 2);
  return malha(
    new THREE.PlaneGeometry(w, h),
    unico(material('#fff', 0.5, 0.4, { map, alphaTest: 0.5, side: THREE.DoubleSide })),
  );
};

/** Vidro lateral. Só um reflexo por cima, sem refração, para custar um desenho. */
function vidro(h) {
  const chapa = malha(
    new THREE.BoxGeometry(4.5, h, 0.03),
    new THREE.MeshPhysicalMaterial({
      color: '#cfe2f5',
      roughness: 0.04,
      transparent: true,
      opacity: 0.09,
      envMapIntensity: 1.7,
      depthWrite: false,
    }),
  );
  return grupo(
    chapa,
    ...lista(4, i =>
      disco(
        0.075,
        0.05,
        MAT.aco,
        (i % 2 ? 1 : -1) * 2.1,
        (i > 1 ? 1 : -1) * (h / 2 - 0.14),
        0.03,
        24,
      ),
    ),
  );
}

/** Torre aberta de lado. base: altura do chão do gabinete; a compacta termina mais cedo. */
function torre({ casca, dentro, frente, piso, gavetas }) {
  const topo = 2.28;
  const alto = topo - piso;
  const meio = (topo + piso) / 2;
  const prof = 2.12;
  const zc = 0.9;
  const fans = piso > -2 ? [1.45, 0.24] : [1.45, 0.2];
  // traseira: ventoinha, painel de portas, tampas dos slots e abertura da fonte
  const tras = retangulo(prof, alto, 0.05, zc, meio);
  tras.holes.push(
    circulo(0.52, 1.3, 1.36),
    new THREE.Path(retangulo(0.44, 1.5, 0.02, 0.22, 1.2).getPoints()),
    ...(gavetas ? [new THREE.Path(retangulo(1.3, 1.36, 0.02, 0.72, -0.48).getPoints())] : []),
    new THREE.Path(retangulo(1.42, 0.7, 0.04, 0.98, piso + 0.47).getPoints()),
  );
  const slots = lista(7, i => 0.09 - i * 0.19);
  const g = grupo(
    lateral(tras, 0.05, casca, -2.29),
    ...(gavetas
      ? slots.map(y =>
          grupo(
            bloco(0.02, 0.165, 1.22, dentro, -2.27, y, 0.7, 0.006),
            ...lista(9, k => caixa(0.024, 0.07, 0.07, MAT.preto, -2.27, y, 0.25 + k * 0.11)),
          ),
        )
      : []),
    ...lista(4, i =>
      malha(
        new THREE.TorusGeometry(0.12 + i * 0.12, 0.011, 6, 40).rotateY(Math.PI / 2),
        MAT.aco,
        -2.31,
        1.36,
        1.3,
      ),
    ),
    ...[0, 1].map(i => {
      const o = caixa(0.012, 1.02, 0.02, MAT.aco, -2.31, 1.36, 1.3);
      o.rotation.x = Math.PI / 4 + (i * Math.PI) / 2;
      return o;
    }),
    // bandeja da placa-mãe, com passa-fios de borracha onde os cabos somem e aparecem, espaçadores
    // e nervuras
    bloco(4.52, alto - 0.04, 0.05, dentro, 0, meio, -0.13, 0.01),
    ...[
      [0.62, 0.95, 0.17, 0.64],
      [0.62, 0.24, 0.17, 0.52],
      ...(gavetas ? [[0.62, -0.6, 0.17, 0.5]] : []),
      [-1.57, 2.12, 0.5, 0.13],
      [-0.03, piso + 0.6, 0.62, 0.17],
    ].map(([x, y, w, h]) =>
      grupo(
        bloco(w, h, 0.035, MAT.borracha, x, y, -0.1, 0.06),
        caixa(w - 0.05, h - 0.05, 0.012, MAT.preto, x, y, -0.08),
      ),
    ),
    bloco(1.4, 0.02, 0.02, casca, 1.42, 1.86, -0.1, 0.005),
    bloco(1.4, 0.02, 0.02, casca, 1.42, 0.62, -0.1, 0.005),
    ...lista(9, i =>
      disco(
        0.036,
        0.09,
        MAT.ouro,
        -1.95 + (i % 3) * 1.1,
        1.9 - Math.floor(i / 3) * (gavetas ? 1.4 : 1.14),
        -0.07,
        6,
      ),
    ),
    bloco(1.1, 1.56, 0.02, casca, 1.42, -0.35, -0.098, 0.03).translateY(gavetas ? 0 : 0.02),
    // teto com filtro, chão e os dois montantes da frente
    bloco(4.62, 0.07, prof, casca, 0, topo, zc, 0.03),
    bloco(4.62, 0.07, prof, casca, 0, piso, zc, 0.03),
    bloco(4.62, 0.08, 0.05, casca, 0, topo - 0.05, 1.93, 0.015),
    bloco(4.62, 0.08, 0.05, casca, 0, piso + 0.05, 1.93, 0.015),
    ...[-2.25, 2.25].map(x => bloco(0.07, alto, 0.05, casca, x, meio, 1.93, 0.015)),
    bloco(3.6, 0.02, 1.4, MAT.preto, -0.2, topo + 0.032, 0.85, 0.01),
    ...lista(4, i =>
      bloco(
        0.46,
        0.13,
        0.26,
        MAT.borracha,
        i % 2 ? 1.8 : -1.8,
        piso - 0.09,
        i > 1 ? 1.6 : 0.2,
        0.05,
      ),
    ),
    ...lista(4, i =>
      malha(
        new THREE.TorusGeometry(0.24, 0.012, 6, 30).rotateX(Math.PI / 2),
        MAT.aco,
        i % 2 ? 1.8 : -1.8,
        piso - 0.05,
        i > 1 ? 1.6 : 0.2,
      ),
    ),
    // prateleira que separa a fonte, com respiros
    bloco(4.4, 0.035, 1.12, dentro, 0, piso + 0.99, 0.45, 0.01),
    ...lista(16, i =>
      bloco(0.12, 0.01, 0.42, MAT.preto, -1.95 + i * 0.24, piso + 1.01, 0.48, 0.02),
    ),
    // painel da frente por dentro, com as duas ventoinhas, e botão, USB e áudio em cima
    lateral(
      (() => {
        const s = retangulo(prof, alto, 0.05, zc, meio);
        s.holes.push(...fans.map(y => circulo(0.54, 1.02, y)));
        return s;
      })(),
      0.05,
      casca,
      2.27,
    ),
    ...fans.map(y => {
      const v = ventoinha(0.55, { quadro: true, clara: casca === COR.neve });
      v.rotation.y = -Math.PI / 2;
      v.position.set(2.12, y, 1.02);
      return v;
    }),
    (() => {
      const v = ventoinha(0.5, { quadro: true, clara: casca === COR.neve, luz: false });
      v.rotation.y = -Math.PI / 2;
      v.position.set(-2.14, 1.36, 1.3);
      return v;
    })(),
    caixa(0.012, alto - 0.3, 0.03, LUZ, 2.21, meio, 1.91),
    halo(alto - 0.2, 2.2, meio, 1.94, RISCO, 0.3).rotateZ(Math.PI / 2),
    malha(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 32), MAT.aco, 2.08, topo + 0.045, 1.66),
    malha(
      new THREE.TorusGeometry(0.078, 0.008, 8, 36).rotateX(Math.PI / 2),
      LUZ,
      2.08,
      topo + 0.05,
      1.66,
    ),
    ...lista(2, i => bloco(0.05, 0.012, 0.13, MAT.preto, 2.08, topo + 0.036, 1.38 - i * 0.2, 0.01)),
    bloco(0.036, 0.012, 0.09, MAT.preto, 2.08, topo + 0.036, 0.98, 0.016),
    disco(0.022, 0.012, MAT.preto, 2.08, topo + 0.036, 0.82, 16).rotateX(Math.PI / 2),
  );
  // a parede da esquerda é só uma coluna: é por ali que se alcança o fundo dos discos
  if (gavetas) {
    g.add(
      bloco(0.035, 0.9, 0.16, dentro, 0.24, -1.79, 1.57, 0.01),
      bloco(0.035, 0.9, 1.3, dentro, 1.98, -1.79, 1.0, 0.01),
      ...[-1.36, -1.78, -2.19].map(y => bloco(1.7, 0.025, 1.3, dentro, 1.11, y, 1.0, 0.008)),
    );
  }
  // frente de fora
  if (frente === 'madeira') {
    g.add(
      bloco(0.06, alto, prof, MAT.preto, 2.36, meio, zc, 0.02),
      ...lista(9, i =>
        bloco(0.13, alto - 0.12, 0.12, COR.nogueira, 2.47, meio, 0.02 + i * 0.22, 0.03),
      ),
      ...[topo - 0.03, piso + 0.03].map(y => bloco(0.17, 0.07, prof, casca, 2.46, y, zc, 0.02)),
    );
  } else {
    const t = furinhos(casca === COR.neve ? '#dfe3e7' : '#24272c', prof - 0.16, alto - 0.16);
    t.rotation.y = Math.PI / 2;
    t.position.set(2.5, meio, zc);
    const s = retangulo(prof, alto, 0.12, zc, meio);
    s.holes.push(new THREE.Path(retangulo(prof - 0.16, alto - 0.16, 0.08, zc, meio).getPoints()));
    g.add(t, lateral(s, 0.2, casca, 2.42));
  }
  const v = vidro(alto - 0.02);
  v.position.set(0, meio, 2.02);
  return { base: fundir(g), camadas: [{ obj: v, abre: [-6, 0, 0], some: true }] };
}

/**
 * Mini PC de escritório, deitado e sem a tampa. Desenhado com o fundo no plano xy: a cena é que
 * deita ele.
 */
function mini(p) {
  const claro = p.id === 'mn100';
  const W = 1.82;
  const H = 1.78;
  const Z = 0.36;
  const casca = claro ? COR.nevoa : COR.carvao;
  const parede = retangulo(W, H, claro ? 0.2 : 0.06);
  parede.holes.push(
    new THREE.Path(retangulo(W - 0.05, H - 0.05, claro ? 0.18 : 0.04).getPoints(8)),
  );
  const porta = (w, h, x, cor = MAT.preto, y = H / 2) => bloco(w, 0.03, h, cor, x, y, 0.17, 0.008);
  const v = ventoinha(0.34, { luz: false });
  v.position.set(-0.45, -0.3, 0.2);
  const pcb = malha(
    new THREE.PlaneGeometry(1.7, 1.66),
    unico(
      material('#fff', 0.5, 0.1, {
        map: tela(512, 500, (g, W2, H2) => {
          g.fillStyle = claro ? '#123a6b' : '#12382c';
          g.fillRect(0, 0, W2, H2);
          g.strokeStyle = claro ? '#1d5190' : '#1d5442';
          g.lineWidth = 1.5;
          for (let i = 0; i < 70; i++) {
            const x = (i * 97) % W2;
            const y = (i * 61) % H2;
            const a = 30 + ((i * 37) % 90);
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + a, y);
            g.lineTo(x + a + 14, y + 14);
            g.lineTo(x + a + 14, y + 14 + a / 2);
            g.stroke();
          }
          g.fillStyle = 'rgba(240,245,250,.6)';
          g.font = '600 11px sans-serif';
          for (let i = 0; i < 46; i++) {
            g.fillText('CRUL'[i % 4] + (20 + i * 3), (i * 83) % W2, (i * 131) % H2);
          }
        }),
      }),
    ),
    0,
    0,
    0.041,
  );
  const base = fundir(
    grupo(
      extrudar(retangulo(W, H, claro ? 0.2 : 0.06), 0.03, casca, 0, 0, 0),
      extrudar(parede, Z - 0.03, casca, 0, 0, 0.02, 0.006),
      pcb,
      // ventoinha de sopro, tubo de calor e aletas encostadas na saída de trás
      extrudar(
        (() => {
          const s = retangulo(0.78, 0.8, 0.12, -0.45, -0.3);
          s.holes.push(circulo(0.34, -0.45, -0.3));
          return s;
        })(),
        0.2,
        MAT.preto,
        0,
        0,
        0.07,
      ),
      v,
      bloco(0.52, 0.42, 0.06, MAT.cobre, -0.45, 0.32, 0.1, 0.02),
      malha(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [-0.6, 0.12, 0.14],
              [-0.6, 0.45, 0.15],
              [-0.5, 0.52, 0.16],
              [-0.12, 0.52, 0.16],
            ].map(a => new THREE.Vector3(...a)),
          ),
          20,
          0.035,
          8,
        ).scale(1, 1, 0.7),
        MAT.cobre,
      ),
      ...lista(16, i => caixa(0.012, 0.18, 0.2, MAT.aleta, -0.7 + i * 0.034, 0.46, 0.17)),
      rotulo(p.traz.cpu.chip, 0.34, 0.12, { cor: '#fff' }, -0.42, 0.3, 0.1325),
      // soquetes da memória e do M.2, e o berço do disco de 2,5"
      ...[0.36, 0.66].map((y, i) =>
        grupo(
          bloco(0.72, 0.06, 0.07 + i * 0.05, MAT.preto, 0.47, y + 0.13, 0.08, 0.008),
          ...[-1, 1].map(l => bloco(0.02, 0.26, 0.04, MAT.aleta, 0.47 + l * 0.36, y, 0.08, 0.004)),
        ),
      ),
      bloco(0.05, 0.24, 0.07, MAT.preto, -0.84, 0.7, 0.07, 0.008),
      disco(0.03, 0.05, MAT.ouro, 0.0, 0.7, 0.06, 14),
      ...[-1, 1].map(l => bloco(0.025, 1.0, 0.12, MAT.azul, 0.5 + l * 0.37, -0.32, 0.1, 0.008)),
      bloco(0.4, 0.05, 0.08, MAT.preto, 0.5, 0.21, 0.08, 0.008),
      disco(0.1, 0.03, MAT.aco, -0.02, -0.72, 0.055, 26),
      ...lista(10, i =>
        caixa(0.06, 0.045, 0.03, MAT.fosco, 0.02 + (i % 2) * 0.05, 0.3 - i * 0.1, 0.055),
      ),
      // frente: botão, áudio e USB. Atrás: vídeo, rede, USB e energia
      ...[-0.72, -0.5].map((x, i) =>
        i
          ? porta(0.05, 0.05, x, MAT.preto, -H / 2)
          : malha(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 28), LUZ, x, -H / 2, 0.18),
      ),
      ...[-0.22, 0.02].map(x => porta(0.14, 0.065, x, claro ? MAT.azul : MAT.preto, -H / 2)),
      ...(claro
        ? []
        : lista(9, i => {
            const o = caixa(0.024, 0.02, 0.24, MAT.preto, 0.28 + i * 0.062, -H / 2 - 0.004, 0.18);
            o.rotation.y = 0.35;
            return o;
          })),
      ...[-0.66, -0.44].map(x => porta(0.16, 0.07, x)),
      porta(0.17, 0.14, -0.2, MAT.fosco),
      ...[0.02, 0.2, 0.38, 0.56].map(x => porta(0.14, 0.06, x, MAT.azul)),
      malha(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), MAT.preto, 0.76, H / 2, 0.17),
      ...lista(4, i =>
        disco(
          0.09,
          0.03,
          MAT.borracha,
          (i % 2 ? 1 : -1) * 0.74,
          (i > 1 ? 1 : -1) * 0.72,
          -0.012,
          20,
        ),
      ),
      // a fonte fica fora: um tijolinho com cabo
      ...(p.rack
        ? []
        : [
            bloco(0.5, 1.05, 0.28, MAT.preto, 1.75, -0.1, 0.13, 0.05),
            rotulo(`${p.traz.fonte.watts} W`, 0.34, 0.16, { cor: '#dfe5ec' }, 1.75, -0.1, 0.272),
            malha(
              new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3(
                  [
                    [1.75, 0.4, 0.1],
                    [1.72, 0.85, 0.05],
                    [1.3, 1.25, 0.03],
                    [0.85, 1.2, 0.08],
                    [0.76, 0.9, 0.17],
                  ].map(a => new THREE.Vector3(...a)),
                ),
                40,
                0.026,
                8,
              ),
              MAT.preto,
            ),
            malha(
              new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3(
                  [
                    [1.75, -0.6, 0.1],
                    [1.9, -0.95, 0.03],
                    [2.6, -0.8, 0.02],
                    [3.4, 0.4, 0.02],
                  ].map(a => new THREE.Vector3(...a)),
                ),
                40,
                0.032,
                8,
              ),
              MAT.preto,
            ),
          ]),
    ),
  );
  const tampa = fundir(
    grupo(
      extrudar(retangulo(W + 0.01, H + 0.01, claro ? 0.2 : 0.06), 0.035, casca, 0, 0, 0),
      ...(claro
        ? []
        : lista(14, i => {
            const o = bloco(0.03, 0.5, 0.008, MAT.preto, -0.75 + i * 0.075, -0.3, 0.035, 0.01);
            o.rotation.z = 0.35;
            return o;
          })),
      rotulo(p.curto, 0.5, 0.1, { cor: claro ? '#4a5563' : '#9aa5b3' }, 0.48, -0.72, 0.0365),
    ),
  );
  tampa.position.set(0, 0, Z);
  return { base, camadas: [{ obj: tampa, abre: [-2.35, 0.55, -Z + 0.02] }] };
}

/** Raspberry Pi 5 em uma caixinha aberta: 8,5 × 5,6 cm. O SSD vai em cima, em uma plaquinha. */
function raspberry() {
  const cx = -0.42;
  const cy = 0.62;
  const verde = unico(material('#14703a', 0.45, 0.1));
  const em = (w, h, d, m, x, y, z, r = 0.01) => bloco(w, h, d, m, cx + x, cy + y, z, r);
  const casca = COR.nevoa;
  const W = 1;
  const H = 0.72;
  const base = fundir(
    grupo(
      em(W, H, 0.03, casca, 0, 0, -0.045, 0.02),
      ...[-1, 1].flatMap(s => [
        em(W, 0.03, 0.1, casca, 0, (s * H) / 2, 0, 0.01),
        em(0.03, H, 0.1, casca, (s * W) / 2, 0, 0, 0.01),
      ]),
      em(0.85, 0.56, 0.016, verde, 0, 0, 0, 0.02),
      em(0.17, 0.17, 0.025, MAT.aco, -0.08, 0.0, 0.02),
      em(0.12, 0.12, 0.02, MAT.fosco, 0.12, 0.04, 0.018),
      em(0.08, 0.08, 0.015, MAT.fosco, 0.12, -0.1, 0.016),
      ...lista(20, i => caixa(0.012, 0.03, 0.05, MAT.ouro, cx - 0.33 + i * 0.026, cy + 0.25, 0.03)),
      ...[-0.17, 0.02].map(y => em(0.18, 0.14, 0.15, MAT.aco, 0.36, y, 0.08)),
      em(0.2, 0.15, 0.13, MAT.aco, 0.35, 0.2, 0.075),
      ...[-0.17, 0.02].map(y => em(0.02, 0.11, 0.05, MAT.azul, 0.452, y, 0.08)),
      em(0.09, 0.07, 0.035, MAT.aco, -0.32, -0.26, 0.025),
      ...[-0.18, -0.05].map(x => em(0.07, 0.08, 0.035, MAT.aco, x, -0.26, 0.025)),
      em(0.86, 0.26, 0.012, MAT.fosco, 0, 0.08, 0.05, 0.004),
      em(0.05, 0.2, 0.05, MAT.preto, -0.42, 0.08, 0.07),
      rotulo('RASPBERRY PI 5', 0.4, 0.07, { cor: '#fff' }, cx - 0.14, cy - 0.17, 0.0095),
      disco(0.018, 0.012, LUZ, cx - 0.4, cy - 0.14, 0.014, 12),
      bloco(0.42, 0.6, 0.26, MAT.branco, 1.0, 0.2, 0.12, 0.05),
      rotulo('27 W', 0.26, 0.12, { cor: '#14171c' }, 1.0, 0.2, 0.252),
      malha(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [1, -0.1, 0.05],
              [0.95, -0.4, 0.02],
              [0.2, -0.35, 0.02],
              [-0.6, -0.1, 0.02],
              [cx - 0.32, cy - 0.32, 0.025],
            ].map(a => new THREE.Vector3(...a)),
          ),
          40,
          0.02,
          8,
        ),
        MAT.branco,
      ),
    ),
  );
  const tampa = fundir(
    grupo(
      bloco(W + 0.02, H + 0.02, 0.03, casca, 0, 0, 0.1, 0.02),
      ...[-1, 1].flatMap(s => [bloco(W + 0.02, 0.03, 0.1, casca, 0, (s * H) / 2, 0.06, 0.01)]),
      ...lista(9, i => bloco(0.02, 0.3, 0.008, MAT.preto, -0.2 + i * 0.05, 0, 0.118, 0.004)),
      rotulo('Pi 5', 0.24, 0.13, { cor: '#8b1c3b' }, -0.36, 0, 0.1175),
    ),
  );
  tampa.position.set(cx, cy, 0.09);
  return { base, camadas: [{ obj: tampa, abre: [-1.25, -0.55, -0.1] }] };
}

/** Mac mini de 12,7 × 12,7 × 5 cm. As camadas sobem para mostrar o que tem dentro. */
function macmini(p) {
  const L = 1.27;
  const deitar = o => {
    o.geometry.rotateX(-Math.PI / 2);
    return o;
  };
  const porta = (w, h, x, z, y = 0.27) =>
    bloco(w, h, 0.02, MAT.preto, x, y, z, Math.min(w, h) / 2.2);
  const f = L / 2 + 0.002;
  const v = ventoinha(0.36, { luz: false });
  v.rotation.x = -Math.PI / 2;
  v.position.y = 0.09;
  const base = fundir(
    grupo(
      malha(new THREE.CylinderGeometry(0.5, 0.46, 0.06, 56), MAT.fosco, 0, 0.03, 0),
      ...lista(40, i => {
        const a = (i * Math.PI) / 20;
        const o = caixa(
          0.02,
          0.035,
          0.03,
          MAT.preto,
          Math.cos(a) * 0.485,
          0.035,
          Math.sin(a) * 0.485,
        );
        o.rotation.y = -a;
        return o;
      }),
      deitar(extrudar(retangulo(1.1, 1.1, 0.24), 0.02, MAT.aco, 0, 0.06, 0)),
      // tela, teclado e cabo: a mesa de quem usa um Mac mini
      bloco(4.7, 2.75, 0.1, MAT.preto, 0, 2.05, -2.3, 0.06),
      malha(new THREE.PlaneGeometry(4.54, 2.58), papel(), 0, 2.05, -2.246),
      bloco(0.7, 1.1, 0.07, COR.aluminio, 0, 0.55, -2.42, 0.03),
      bloco(1.5, 0.04, 1.0, COR.aluminio, 0, 0.02, -2.35, 0.02),
      malha(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [0.1, 0.27, -0.64],
              [0.1, 0.24, -0.95],
              [0.5, 0.04, -1.4],
              [0.3, 0.05, -2],
            ].map(a => new THREE.Vector3(...a)),
          ),
          30,
          0.025,
          8,
        ),
        MAT.branco,
      ),
    ),
  );
  const calor = fundir(
    grupo(
      v,
      deitar(
        extrudar(
          (() => {
            const s = retangulo(1.06, 1.06, 0.22);
            s.holes.push(circulo(0.37, 0, 0));
            return s;
          })(),
          0.05,
          MAT.preto,
          0,
          0.06,
          0,
        ),
      ),
      ...lista(22, i => caixa(0.012, 0.07, 0.14, MAT.aleta, -0.42 + i * 0.04, 0.12, -0.45)),
    ),
  );
  const chip = (t, sub, w, x, z) => {
    const r = rotulo(t, w * 0.8, w * 0.4, { cor: '#e9edf2', sub }, x, 0.0655, z);
    r.rotation.x = -Math.PI / 2;
    return grupo(
      bloco(w, 0.05, w, MAT.preto, x, 0.04, z, 0.012),
      bloco(w * 0.92, 0.008, w * 0.92, MAT.grafite, x, 0.061, z, 0.003),
      r,
    );
  };
  const placa = fundir(
    grupo(
      deitar(extrudar(retangulo(1.08, 1.08, 0.23), 0.025, MAT.verniz, 0, 0, 0)),
      chip(
        p.traz.cpu.nome.replace('Apple ', ''),
        `${p.traz.cpu.nucleos} + ${p.traz.cpu.gpu}`,
        0.42,
        -0.02,
        0.06,
      ),
      ...[-0.3, 0.27].map(x => chip(`${p.traz.ram.gb / 2} GB`, 'LPDDR5X', 0.17, x, 0.06)),
      chip(p.traz.disco.tb < 1 ? '256' : `${p.traz.disco.tb} TB`, 'SSD', 0.2, 0.3, 0.36),
      ...lista(26, i =>
        caixa(
          0.03,
          0.02,
          0.045,
          i % 3 ? MAT.papelao : MAT.aleta,
          -0.42 + (i % 13) * 0.07,
          0.035,
          i > 12 ? 0.32 : -0.24,
        ),
      ),
      ...lista(5, i => bloco(0.12, 0.09, 0.12, MAT.aco, -0.4 + i * 0.2, 0.06, -0.45, 0.01)),
    ),
  );
  const casca = fundir(
    grupo(
      deitar(extrudar(retangulo(L, L, 0.27), 0.42, COR.aluminio, 0, 0.07, 0, 0.035)),
      porta(0.09, 0.034, -0.34, f),
      porta(0.09, 0.034, -0.17, f),
      disco(0.022, 0.02, MAT.preto, 0.36, 0.27, f, 18),
      disco(0.012, 0.022, LUZ, 0.48, 0.27, f, 14),
      ...lista(3, i => porta(0.09, 0.034, 0.12 + i * 0.13, -f)),
      porta(0.15, 0.13, -0.1, -f),
      porta(0.15, 0.06, -0.3, -f),
      porta(0.1, 0.1, -0.47, -f),
      ...lista(18, i => caixa(0.012, 0.05, 0.012, MAT.preto, -0.3 + i * 0.036, 0.14, -f)),
    ),
  );
  calor.position.y = 0.02;
  placa.position.y = 0.22;
  return {
    base,
    camadas: [
      { obj: calor, abre: [0, 0.16, 0] },
      { obj: placa, abre: [0, 0.42, 0] },
      { obj: casca, abre: [0, 1.1, 0] },
    ],
    fechado: true,
  };
}

/** O papel de parede do monitor: dunas ao entardecer, pintadas na hora. */
const papel = () =>
  unico(
    new THREE.MeshBasicMaterial({
      map: tela(1024, 582, (g, W, H) => {
        const c = g.createLinearGradient(0, 0, 0, H);
        c.addColorStop(0, '#16315c');
        c.addColorStop(0.5, '#c2708a');
        c.addColorStop(0.72, '#f3b57a');
        g.fillStyle = c;
        g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,236,200,.95)';
        g.beginPath();
        g.arc(W * 0.68, H * 0.5, 34, 0, 7);
        g.fill();
        ['#a9576f', '#7a3f63', '#4b2d55', '#281d40'].forEach((k, i) => {
          g.fillStyle = k;
          g.beginPath();
          g.moveTo(0, H);
          for (let x = 0; x <= W; x += 16) {
            g.lineTo(
              x,
              H * (0.6 + i * 0.09) + Math.sin(x / (170 - i * 22) + i * 1.9) * (34 - i * 4),
            );
          }
          g.lineTo(W, H);
          g.fill();
        });
        g.fillStyle = 'rgba(20,16,34,.42)';
        g.fillRect(0, 0, W, 20);
        g.fillStyle = '#fff';
        g.font = '600 12px system-ui';
        g.fillText(diz('Finder   Arquivo   Editar   Visualizar   Janela   Ajuda'), 40, 14);
        g.fillStyle = 'rgba(255,255,255,.28)';
        g.beginPath();
        g.roundRect(W / 2 - 190, H - 62, 380, 50, 14);
        g.fill();
        ['#2d7ff0', '#38b45a', '#f1b32c', '#e4572e', '#8b5cf0', '#e9edf2', '#2b2f36'].forEach(
          (k, i) => {
            g.fillStyle = k;
            g.beginPath();
            g.roundRect(W / 2 - 180 + i * 52, H - 55, 38, 38, 9);
            g.fill();
          },
        );
      }),
    }),
  );

const TORRES = {
  gtorre: { casca: COR.neve, dentro: COR.nevoa, frente: 'malha', piso: -2.28, gavetas: true },
  gmadeira: {
    casca: COR.carvao,
    dentro: COR.chumbo,
    frente: 'madeira',
    piso: -2.28,
    gavetas: true,
  },
  gcompacta: { casca: COR.noite, dentro: COR.chumbo, frente: 'malha', piso: -1.53, gavetas: false },
};

export const gabinete = p =>
  p.mac ? macmini(p) : p.pi ? raspberry() : p.mini ? mini(p) : torre(TORRES[p.id] ?? TORRES.gtorre);
