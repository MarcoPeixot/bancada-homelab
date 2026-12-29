// Materiais e texturas da cena 3D.
import * as THREE from 'three';

export function tela(w, h, pintar, repete) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (repete) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  } else {
    t.colorSpace = THREE.SRGBColorSpace; // repetidas são relevo, não cor
  }
  return t;
}

export const sorteio =
  (semente = 7) =>
  () =>
    (semente = (semente * 16807) % 2147483647) / 2147483647;

// Relevo fino de plástico e pintura, e riscos de metal escovado. Servem para todas as peças.
export const GRAO = tela(
  256,
  256,
  (g, W, H) => {
    const r = sorteio(3);
    const d = g.createImageData(W, H);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 105 + r() * 90;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  },
  true,
);

const ESCOVADO = tela(
  256,
  256,
  (g, W, H) => {
    const r = sorteio(9);
    g.fillStyle = '#999';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) {
      const v = (125 + r() * 95) | 0;
      const x = r() * W;
      const l = 40 + r() * 200;
      const y = r() * H;
      g.fillStyle = `rgba(${v},${v},${v},.28)`;
      g.fillRect(x, y, l, 1);
      g.fillRect(x - W, y, l, 1);
    }
  },
  true,
);

export const material = (color, roughness, metalness = 0, extra) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// grao: quantas vezes a textura repete por unidade. As coordenadas são refeitas em `fundir`, então
// peças grandes e pequenas têm o mesmo grão.
export const comGrao = (color, roughness, metalness, bumpScale, grao = 2.6) =>
  Object.assign(material(color, roughness, metalness, { bumpMap: GRAO, bumpScale }), {
    userData: { grao },
  });

export const escovado = (color, roughness, metalness = 0.92) =>
  Object.assign(
    material(color, roughness, metalness, {
      roughnessMap: ESCOVADO,
      bumpMap: ESCOVADO,
      bumpScale: 0.12,
    }),
    { userData: { grao: 0.9 } },
  );

export const MAT = {
  aco: escovado('#cdd3da', 0.52),
  grafite: escovado('#3f4650', 0.62, 0.85),
  aleta: material('#c9d0d8', 0.34, 0.9),
  preto: comGrao('#1d2025', 0.48, 0.2, 0.5),
  fosco: comGrao('#2a2e35', 0.85, 0, 0.6),
  branco: comGrao('#e9edf2', 0.46, 0.05, 0.35),
  bandeja: comGrao('#5c6b80', 0.55, 0.3, 0.4),
  ouro: material('#e6b655', 0.28, 1),
  cobre: material('#cf7f4c', 0.26, 1),
  amarelo: material('#ffd21f', 0.4),
  borracha: comGrao('#23272e', 0.95, 0, 0.8),
  helice: material('#262b33', 0.4, 0.1, { side: THREE.DoubleSide }),
  vermelho: material('#c9372c', 0.6),
  azul: comGrao('#1c62b8', 0.6, 0, 0.4),
  madeira: material('#8a5a36', 0.6),
  papelao: comGrao('#b98d5d', 0.9, 0, 0.8, 1.4),
  verniz: new THREE.MeshPhysicalMaterial({
    color: '#1a1d22',
    roughness: 0.42,
    metalness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
  }),
};

// Um só material de luz para tudo: ligar a máquina é mudar um número. BRILHO é o halo em volta,
// barato e sem pós-processamento.
export const LUZ = material('#dff1ff', 0.4, 0, { emissive: '#7cc8ff', emissiveIntensity: 0 });

export const BRILHO = new THREE.MeshBasicMaterial({
  color: '#7cc8ff',
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  map: tela(256, 256, (g, W) => {
    const c = W / 2;
    const d = g.createRadialGradient(c, c, 0, c, c, c);
    for (const [p, a] of [
      [0, 0.1],
      [0.5, 0.16],
      [0.63, 0.75],
      [0.7, 0.42],
      [0.85, 0.1],
      [1, 0],
    ]) {
      d.addColorStop(p, `rgba(255,255,255,${a})`);
    }
    g.fillStyle = d;
    g.fillRect(0, 0, W, W);
  }),
});

export const RISCO = Object.assign(BRILHO.clone(), {
  map: tela(256, 64, (g, W, H) => {
    for (let y = 0; y < H; y++) {
      const v = Math.max(0, 1 - Math.abs((y / H) * 2 - 1)) ** 2.4;
      const d = g.createLinearGradient(0, 0, W, 0);
      d.addColorStop(0, 'rgba(255,255,255,0)');
      d.addColorStop(0.12, `rgba(255,255,255,${v})`);
      d.addColorStop(0.88, `rgba(255,255,255,${v})`);
      d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d;
      g.fillRect(0, y, W, 1);
    }
  }),
});

/** Acende os LEDs: força de 0 a 1 e cor. */
export function acender(f, cor) {
  LUZ.emissiveIntensity = f * 2.2;
  BRILHO.opacity = f * 0.5;
  RISCO.opacity = f * 0.6;
  if (cor) for (const c of [LUZ.emissive, BRILHO.color, RISCO.color]) c.copy(cor);
}
