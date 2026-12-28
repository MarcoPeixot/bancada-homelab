// Modelos 3D feitos por código. 1 unidade = 10 cm. Cada modelo nasce em volta da sua âncora.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tomadas, tomadaDaGpu } from './cabos.js';

export function tela(w, h, pintar, repete) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; else t.colorSpace = THREE.SRGBColorSpace; // repetidas são relevo, não cor
  return t;
}
export const sorteio = (semente = 7) => () => (semente = semente * 16807 % 2147483647) / 2147483647;
// Relevo fino de plástico e pintura, e riscos de metal escovado. Servem para todas as peças.
export const GRAO = tela(256, 256, (g, W, H) => { const r = sorteio(3), d = g.createImageData(W, H); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 105 + r() * 90; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, true);
const ESCOVADO = tela(256, 256, (g, W, H) => { const r = sorteio(9); g.fillStyle = '#999'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { const v = 125 + r() * 95 | 0, x = r() * W, l = 40 + r() * 200, y = r() * H; g.fillStyle = `rgba(${v},${v},${v},.28)`; g.fillRect(x, y, l, 1); g.fillRect(x - W, y, l, 1); } }, true);

export const M = (color, roughness, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
// grao: quantas vezes a textura repete por unidade. As coordenadas são refeitas em `fundir`, então peças grandes e pequenas têm o mesmo grão.
export const G = (color, roughness, metalness, bumpScale, grao = 2.6) => Object.assign(M(color, roughness, metalness, { bumpMap: GRAO, bumpScale }), { userData: { grao } });
export const E = (color, roughness, metalness = 0.92) => Object.assign(M(color, roughness, metalness, { roughnessMap: ESCOVADO, bumpMap: ESCOVADO, bumpScale: 0.12 }), { userData: { grao: 0.9 } });
export const MAT = {
  aco: E('#cdd3da', 0.52), grafite: E('#3f4650', 0.62, 0.85), aleta: M('#c9d0d8', 0.34, 0.9), preto: G('#1d2025', 0.48, 0.2, 0.5), fosco: G('#2a2e35', 0.85, 0, 0.6),
  branco: G('#e9edf2', 0.46, 0.05, 0.35), bandeja: G('#5c6b80', 0.55, 0.3, 0.4), ouro: M('#e6b655', 0.28, 1), cobre: M('#cf7f4c', 0.26, 1),
  amarelo: M('#ffd21f', 0.4), borracha: G('#23272e', 0.95, 0, 0.8), helice: M('#262b33', 0.4, 0.1, { side: THREE.DoubleSide }),
  vermelho: M('#c9372c', 0.6), azul: G('#1c62b8', 0.6, 0, 0.4), madeira: M('#8a5a36', 0.6), papelao: G('#b98d5d', 0.9, 0, 0.8, 1.4),
  verniz: new THREE.MeshPhysicalMaterial({ color: '#1a1d22', roughness: 0.42, metalness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.18 }),
};
// Um só material de luz para tudo: ligar a máquina é mudar um número. BRILHO é o halo em volta, barato e sem pós-processamento.
export const LUZ = M('#dff1ff', 0.4, 0, { emissive: '#7cc8ff', emissiveIntensity: 0 });
export const BRILHO = new THREE.MeshBasicMaterial({ color: '#7cc8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  map: tela(256, 256, (g, W) => { const c = W / 2, d = g.createRadialGradient(c, c, 0, c, c, c); for (const [p, a] of [[0, 0.1], [0.5, 0.16], [0.63, 0.75], [0.7, 0.42], [0.85, 0.1], [1, 0]]) d.addColorStop(p, `rgba(255,255,255,${a})`); g.fillStyle = d; g.fillRect(0, 0, W, W); }) });
export const RISCO = Object.assign(BRILHO.clone(), { map: tela(256, 64, (g, W, H) => { for (let y = 0; y < H; y++) { const v = Math.max(0, 1 - Math.abs(y / H * 2 - 1)) ** 2.4; const d = g.createLinearGradient(0, 0, W, 0); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.12, `rgba(255,255,255,${v})`); d.addColorStop(0.88, `rgba(255,255,255,${v})`); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, y, W, 1); } }) });
/** Acende os LEDs: força de 0 a 1 e cor. */
export function acender(f, cor) { LUZ.emissiveIntensity = f * 2.2; BRILHO.opacity = f * 0.5; RISCO.opacity = f * 0.6; if (cor) for (const c of [LUZ.emissive, BRILHO.color, RISCO.color]) c.copy(cor); }

export const malha = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); return o; };
export const caixa = (w, h, d, mat, x, y, z) => malha(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
// Canto arredondado custa 300 triângulos por caixa: só as peças grandes ganham dois passos, e as minúsculas ficam retas.
export const bloco = (w, h, d, mat, x, y, z, r = 0.03) => { const l = Math.max(w, h, d); return l < 0.36 ? caixa(w, h, d, mat, x, y, z) : malha(new RoundedBoxGeometry(w, h, d, l > 1 && r > 0.025 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z); };
export const disco = (r, h, mat, x, y, z, n = 20) => { const o = malha(new THREE.CylinderGeometry(r, r, h, n), mat, x, y, z); o.rotation.x = Math.PI / 2; return o; };
/** Forma recortada com borda chanfrada. */
export const extrudar = (forma, d, mat, x, y, z, chanfro = 0.012) => malha(new THREE.ExtrudeGeometry(forma, { depth: Math.max(0.001, d - chanfro * 2), bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelOffset: -chanfro, bevelThickness: chanfro, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, chanfro), mat, x, y, z);
export const grupo = (...f) => new THREE.Group().add(...f);
export const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export const halo = (l, x, y, z, m = BRILHO, h = l) => malha(new THREE.PlaneGeometry(l, h), m, x, y, z);
/** Material de uma peça só: pode ser jogado fora junto com ela. */
export const unico = m => Object.assign(m, { userData: { unico: true } });
export function rotulo(texto, w, h, { cor = '#fff', fundo, sub } = {}, x, y, z) {
  const map = tela(512, Math.round(512 * h / w), (g, W, H) => {
    if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, W, H); }
    g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle';
    const escreve = (t, y, max) => { let s = max; do g.font = `700 ${s}px "Saira Semi Condensed", "Arial Narrow", sans-serif`; while (g.measureText(t).width > W * 0.88 && (s -= 4) > 8); g.fillText(t, W / 2, y); };
    escreve(texto, sub ? H * 0.4 : H * 0.53, H * (sub ? 0.5 : 0.72));
    if (sub) escreve(sub, H * 0.78, H * 0.24);
  });
  const o = malha(new THREE.PlaneGeometry(w, h), unico(M('#fff', 0.5, 0.1, { map, transparent: !fundo })), x, y, z);
  return o;
}

/** Refaz as coordenadas de textura pela posição, olhando cada face de frente. */
function projetar(geo, n) {
  const { position: p, normal: k, uv } = geo.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(k.getX(i)), y = Math.abs(k.getY(i)), z = Math.abs(k.getZ(i));
    z >= x && z >= y ? uv.setXY(i, p.getX(i) * n, p.getY(i) * n) : y >= x ? uv.setXY(i, p.getX(i) * n, p.getZ(i) * n) : uv.setXY(i, p.getZ(i) * n, p.getY(i) * n);
  }
}
/** Funde as malhas por material: uma peça com 80 caixas vira 3 ou 4 chamadas de desenho. */
export function fundir(g) {
  g.updateMatrixWorld(true);
  const lotes = new Map(), soltos = [], saida = new THREE.Group();
  g.traverse(o => {
    if (o.userData.solto) return soltos.push(o);
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    o.geometry.dispose();
    if (o.material.userData.grao) projetar(geo, o.material.userData.grao);
    lotes.set(o.material, [...(lotes.get(o.material) ?? []), geo]);
  });
  for (const [mat, geos] of lotes) {
    const o = new THREE.Mesh(mergeGeometries(geos), mat);
    o.castShadow = !mat.transparent; o.receiveShadow = true; o.userData.unico = !!mat.userData.unico;
    geos.forEach(x => x.dispose());
    saida.add(o);
  }
  soltos.forEach(o => saida.attach(o));
  saida.userData.helices = soltos;
  return saida;
}

const PAS = (() => {
  const pa = i => {
    const geo = new THREE.PlaneGeometry(1, 1, 7, 4), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) + 0.5, v = p.getY(k), r = 0.3 + 0.66 * u, a = i * Math.PI * 2 / 9 + 0.55 * u * u + v * (0.62 - 0.12 * u);
      p.setXYZ(k, r * Math.cos(a), r * Math.sin(a), v * (0.34 - 0.14 * u));
    }
    geo.computeVertexNormals();
    return geo;
  };
  const cubo = new THREE.CylinderGeometry(0.33, 0.33, 0.3, 28); cubo.rotateX(Math.PI / 2);
  return mergeGeometries([...lista(9, pa), cubo]);
})();
export function ventoinha(r, { quadro = false, clara = false, luz = true } = {}) {
  const h = malha(PAS, MAT.helice); h.scale.setScalar(r * 0.94); h.userData.solto = true; h.castShadow = true;
  const g = grupo(h, malha(new THREE.TorusGeometry(r, r * 0.045, 8, 48), luz ? LUZ : MAT.preto, 0, 0, r * 0.12), malha(new THREE.CylinderGeometry(r * 0.2, r * 0.2, 0.012, 28).rotateX(Math.PI / 2), MAT.aco, 0, 0, r * 0.155));
  if (luz) g.add(halo(r * 3.15, 0, 0, r * 0.2));
  if (quadro) {
    const s = new THREE.Shape(), l = r * 1.1, c = r * 0.2;
    s.moveTo(-l + c, -l).lineTo(l - c, -l).quadraticCurveTo(l, -l, l, -l + c).lineTo(l, l - c).quadraticCurveTo(l, l, l - c, l).lineTo(-l + c, l).quadraticCurveTo(-l, l, -l, l - c).lineTo(-l, -l + c).quadraticCurveTo(-l, -l, -l + c, -l);
    s.holes.push(new THREE.Path().absarc(0, 0, r, 0, Math.PI * 2, true));
    g.add(malha(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }), clara ? MAT.branco : MAT.preto, 0, 0, -0.1));
  }
  return g;
}

function trilhas(cor, traco, w, h, nomes = []) {
  const rnd = sorteio();
  return tela(1024, Math.round(1024 * h / w), (g, W, H) => {
    g.fillStyle = cor; g.fillRect(0, 0, W, H);
    g.strokeStyle = traco; g.fillStyle = traco; g.lineWidth = 1.6; g.lineJoin = 'round';
    for (let i = 0; i < 46; i++) {
      let x = rnd() * W, y = rnd() * H, d = Math.floor(rnd() * 4) * Math.PI / 2;
      const n = 2 + Math.floor(rnd() * 5), pts = [[x, y]];
      for (let k = 0; k < 4; k++) { const c = 25 + rnd() * 130; x += Math.cos(d) * c; y += Math.sin(d) * c; pts.push([x, y]); d += (rnd() < 0.5 ? 1 : -1) * Math.PI / 4; }
      for (let j = 0; j < n; j++) { g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a + j * 5, b + j * 5) : g.moveTo(a + j * 5, b + j * 5)); g.stroke(); const [a, b] = pts.at(-1); g.beginPath(); g.arc(a + j * 5, b + j * 5, 2.6, 0, 7); g.fill(); }
    }
    // serigrafia: nomes e contornos dos componentes, como em uma placa de verdade
    g.strokeStyle = g.fillStyle = 'rgba(235,242,250,.62)'; g.lineWidth = 1.4; g.font = '600 13px "Saira Semi Condensed", "Arial Narrow", sans-serif';
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * H, a = 8 + rnd() * 16, b = 6 + rnd() * 9; g.strokeRect(x, y, a, b); if (i % 2) g.fillText('RCUL'[i % 4] + (100 + i * 7), x + a + 4, y + b); }
    const px = x => (x / w + 0.5) * W; g.font = '700 19px "Saira Semi Condensed", "Arial Narrow", sans-serif';
    for (const [n, x, y] of nomes) g.fillText(n, px(x), y * W / w);
  });
}

function placa(p) {
  const W = 2.44, H = p.micro ? 2.44 : 3.05, cy = 1.525 - H / 2, topo = p.slots === 2 ? MAT.aco : MAT.grafite, escuro = p.slots !== 2;
  const [cor, traco] = p.micro ? ['#0b3a30', '#16594a'] : p.slots === 2 ? ['#15181d', '#2a3038'] : ['#101f33', '#1f3a5a'];
  const nomes = [[p.nome.replace('Placa ', '').toUpperCase(), 0.0, 1.35], ['CPU_FAN', -0.2, 0.2], ...lista(4, i => [`${p.ddr}_${'AABB'[i]}${i % 2 + 1}`, 0.47 + i * 0.12, 0.17 + (i % 2) * 0.05]), ['PCIEX16_1', -0.9, 1.8], ['M2_1', -0.98, 2.0], ['SATA6G', 0.9, 1.5], ['EATXPWR', 0.86, 1.4], ['AUDIO', -1.1, 2.3], ['USB32', 0.78, 1.83]];
  const pcb = malha(new THREE.PlaneGeometry(W, H), unico(new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.5, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.3, map: trilhas(cor, traco, W, H, nomes) })), 0, cy, 0.026);
  const painel = (w, h, d, x, y, z) => grupo(bloco(w, h, d, topo, x, y, z, 0.05), ...lista(3, i => caixa(0.02, h * 0.82, 0.012, MAT.preto, x - w / 2 + 0.07 + i * 0.05, y, z + d / 2 + 0.001)));
  const g = grupo(
    bloco(W, H, 0.05, MAT.preto, 0, cy, 0, 0.02), pcb,
    // tampa das portas traseiras e dissipadores da alimentação
    bloco(0.36, 1.45, 0.4, topo, -1.02, 0.72, 0.22, 0.05), caixa(0.02, 1.3, 0.012, MAT.preto, -0.9, 0.72, 0.422), caixa(0.3, 0.016, 0.012, LUZ, -1.02, 0.12, 0.424),
    bloco(0.05, 1.2, 0.34, MAT.preto, -0.79, 0.72, 0.17, 0.02), ...lista(9, i => bloco(0.27, 0.075, 0.32, topo, -0.63, 0.2 + i * 0.118, 0.18, 0.012)), malha(new THREE.CapsuleGeometry(0.03, 0.75, 4, 10), MAT.cobre, -0.63, 0.67, 0.35),
    ...lista(11, i => bloco(0.065, 0.24, 0.3, topo, -0.42 + i * 0.092, 1.3, 0.17, 0.012)),
    ...lista(8, i => bloco(0.1, 0.1, 0.09, MAT.fosco, -0.42, 0.16 + i * 0.118, 0.07, 0.01)), ...lista(7, i => bloco(0.1, 0.1, 0.09, MAT.fosco, -0.36 + i * 0.125, 1.1, 0.07, 0.01)),
    // portas de trás
    ...[[0.2, 0.15, 'preto'], [0.42, 0.2, 'azul'], [0.66, 0.2, 'vermelho'], [0.92, 0.24, 'aco'], [1.16, 0.15, 'azul'], [1.36, 0.12, 'preto']].map(([y, h, c]) => grupo(bloco(0.2, h, 0.26, MAT.aco, -1.24, y, 0.2, 0.01), caixa(0.012, h - 0.05, 0.19, MAT[c === 'aco' ? 'preto' : c], -1.342, y, 0.2))),
    // soquete com moldura, alavanca e contatos
    bloco(0.58, 0.62, 0.05, MAT.aco, -0.1, 0.6, 0.05, 0.02), bloco(0.44, 0.44, 0.02, MAT.preto, -0.1, 0.6, 0.075, 0.005), caixa(0.36, 0.36, 0.012, MAT.ouro, -0.1, 0.6, 0.082), caixa(0.1, 0.1, 0.014, MAT.preto, -0.1, 0.6, 0.083), caixa(0.018, 0.56, 0.018, MAT.aleta, 0.225, 0.6, 0.075),
    ...lista(4, i => disco(0.03, 0.05, MAT.aleta, -0.1 + (i % 2 ? 0.36 : -0.36), 0.6 + (i > 1 ? 0.36 : -0.36), 0.05, 12)),
    // memória
    ...lista(4, i => bloco(0.066, 1.38, 0.1, i % 2 ? MAT.aco : MAT.preto, 0.53 + i * 0.12, 0.6, 0.075, 0.01)), ...lista(4, i => caixa(0.016, 1.26, 0.012, MAT.ouro, 0.53 + i * 0.12, 0.6, 0.122)),
    ...lista(8, i => bloco(0.07, 0.07, 0.17, MAT.fosco, 0.53 + (i >> 1) * 0.12, 0.6 + (i % 2 ? 0.7 : -0.7), 0.1, 0.012)),
    // placa de vídeo, placas menores e M.2
    ...lista(p.slots, i => bloco(0.92, 0.1, 0.13, MAT.aco, -0.42, -0.35 - i * 0.7, 0.085, 0.015)), ...lista(p.slots, i => caixa(0.86, 0.024, 0.012, MAT.preto, -0.42, -0.35 - i * 0.7, 0.151)), ...lista(p.slots, i => bloco(0.09, 0.13, 0.17, MAT.fosco, 0.08, -0.35 - i * 0.7, 0.09, 0.015)),
    bloco(0.3, 0.07, 0.1, MAT.preto, -0.72, -0.86, 0.07, 0.01), caixa(0.1, 0.18, 0.05, MAT.preto, -0.5, -0.09, 0.05), disco(0.03, 0.05, MAT.ouro, 0.33, -0.09, 0.05),
    painel(0.74, p.micro ? 0.42 : 0.7, 0.12, 0.62, p.micro ? -0.62 : -0.88, 0.09), ...(p.slots === 2 ? [painel(0.9, 0.24, 0.1, -0.42, -1.33, 0.08)] : []),
    // conectores de energia, SATA e USB
    ...tomadas(p), bloco(0.08, 0.2, 0.12, MAT.azul, 1.13, -0.52, 0.08, 0.01),
    disco(0.1, 0.035, MAT.aco, 0.12, -0.62, 0.045, 28),
    ...lista(14, i => disco(0.034, 0.1, i % 5 ? MAT.aleta : MAT.preto, -0.44 + i * 0.066, 0.2 - (i % 2) * 0.05, 0.07, 14)), ...lista(5, i => disco(0.03, 0.09, MAT.ouro, -1.08, -0.5 - i * 0.1, 0.07, 12)),
    ...lista(12, i => bloco(0.1, 0.07, 0.03, MAT.fosco, -0.35 + (i % 4) * 0.18, -0.52 - Math.floor(i / 4) * 0.12, 0.04, 0.004)), ...lista(26, i => caixa(0.022, 0.034, 0.018, i % 3 ? MAT.papelao : MAT.aleta, -1.05 + (i * 0.37) % 2.1, 0.05 - (i * 0.61) % (H - 1.65), 0.035)),
    ...lista(8, i => disco(0.045, 0.02, MAT.ouro, i % 2 ? 1.14 : -1.14, 1.44 - (i >> 1) * (H - 0.18) / 3, 0.033, 14)), ...lista(8, i => disco(0.03, 0.03, MAT.aco, i % 2 ? 1.14 : -1.14, 1.44 - (i >> 1) * (H - 0.18) / 3, 0.045, 8)),
  );
  const nome = rotulo(p.nome.replace('Placa ', ''), 0.6, 0.18, { cor: escuro ? '#fff' : '#1a1d22' }, 0.66, p.micro ? -0.62 : -0.88, 0.153);
  const soq = rotulo(p.soquete, 0.6, 0.2, { cor: escuro ? '#fff' : '#1a1d22' }, -1.05, 0.78, 0.425); soq.rotation.z = Math.PI / 2;
  return g.add(nome, soq);
}

const cpu = p => {
  // a tampa dos Ryzen de AM5 tem recortes nas bordas, com capacitores aparecendo
  const am5 = p.soquete === 'AM5';
  return grupo(bloco(0.42, 0.42, 0.03, am5 ? MAT.fosco : MAT.azul, 0, 0, 0.015, 0.01), bloco(am5 ? 0.3 : 0.38, 0.38, 0.05, MAT.aco, 0, 0, 0.045, 0.02), ...(am5 ? [bloco(0.38, 0.22, 0.05, MAT.aco, 0, 0, 0.045, 0.02), ...lista(16, i => caixa(0.018, 0.026, 0.02, MAT.papelao, (i % 2 ? 1 : -1) * (0.165 + (i >> 3) * 0.022), (i % 8 > 3 ? 1 : -1) * (0.13 + ((i >> 1) % 2) * 0.035), 0.038))] : []),
    rotulo(p.marca === 'Intel' ? p.nome.split('-')[0].toUpperCase() : 'RYZEN ' + p.nome.split(' ')[1], 0.28, 0.16, { cor: '#3c424b', sub: p.marca === 'Intel' ? p.nome.split('-')[1] : p.nome.split(' ')[2] }, 0, 0, 0.0715), caixa(0.03, 0.03, 0.004, MAT.ouro, -0.19, -0.19, 0.032));
};

/** Bomba em cima do processador, duas mangueiras e o radiador no teto, com duas ventoinhas. */
function water() {
  const y = 1.04, z = 0.95, fas = [-0.38, 0.84].map(x => { const v = ventoinha(0.52, { quadro: true }); v.rotation.x = Math.PI / 2; v.position.set(x, y - 0.24, z); return v; });
  const mangueira = d => malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.24, 0.14 * d, 0.3], [0.5, 0.2 * d + 0.05, 0.42], [1.02, 0.35 + 0.08 * d, 0.95 + 0.14 * d], [1.62, 0.7, 1 + 0.18 * d], [1.62, y, z + 0.17 * d], [1.44, y, z + 0.17 * d]].map(a => new THREE.Vector3(...a))), 50, 0.062, 10), MAT.borracha);
  return grupo(bloco(0.52, 0.52, 0.06, MAT.cobre, 0, 0, 0.03, 0.02), disco(0.34, 0.3, MAT.preto, 0, 0, 0.21, 48), disco(0.29, 0.02, MAT.fosco, 0, 0, 0.365, 48), malha(new THREE.TorusGeometry(0.31, 0.018, 8, 56), LUZ, 0, 0, 0.365), halo(1.05, 0, 0, 0.37), rotulo('BOMBA', 0.34, 0.12, { cor: '#dfe5ec' }, 0, 0, 0.377),
    ...lista(4, i => bloco(0.09, 0.09, 0.12, MAT.aco, (i % 2 ? 1 : -1) * 0.36, (i > 1 ? 1 : -1) * 0.36, 0.08, 0.02)), ...[-1, 1].map(mangueira),
    bloco(2.42, 0.06, 1.16, MAT.preto, 0.23, y + 0.1, z, 0.02), bloco(2.42, 0.06, 1.16, MAT.preto, 0.23, y - 0.1, z, 0.02), ...[-0.98, 1.44].map(x => bloco(0.12, 0.2, 1.16, MAT.preto, x, y, z, 0.03)), ...lista(70, i => caixa(0.01, 0.15, 1.1, MAT.aleta, -0.9 + i * 0.0325, y, z)), ...fas);
}
/** Placa de rede: um dissipador no meio e as portas no espelho de trás. */
const redePci = p => grupo(caixa(1.15, 0.022, 0.72, unico(M('#0d4030', 0.5, 0.1)), 0.62, 0, 0.42), caixa(0.03, 0.2, 1.1, MAT.aco, 0, -0.04, 0.6), caixa(0.3, 0.02, 0.12, MAT.ouro, 0.48, 0, 0.06), bloco(0.42, 0.1, 0.42, MAT.preto, 0.68, -0.055, 0.42, 0.01), ...lista(8, i => caixa(0.4, 0.06, 0.014, MAT.fosco, 0.68, -0.13, 0.25 + i * 0.049)),
  ...lista(p.gbps > 5 ? 2 : 1, i => grupo(caixa(0.26, 0.14, 0.18, MAT.aco, 0.13, -0.08, 0.34 + i * 0.24), caixa(0.012, 0.09, 0.12, MAT.fosco, -0.012, -0.08, 0.34 + i * 0.24))), ...lista(6, i => caixa(0.05, 0.03, 0.04, MAT.papelao, 1, -0.02, 0.2 + i * 0.09)), (r => { r.rotation.x = -Math.PI / 2; return r; })(rotulo(`${p.gbps > 5 ? '10' : '2,5'} Gb/s`, 0.5, 0.16, { cor: '#fff' }, 0.7, 0.0125, 0.42)));
function nobreak(p) {
  const g = p.watts > 500 ? 1.25 : 1, W = 0.72 * g, H = 1.25 * g, D = 1.9 * g;
  return grupo(bloco(W, H, D, MAT.verniz, 0, H / 2 + 0.03, 0, 0.05), bloco(W - 0.08, H * 0.3, 0.02, MAT.fosco, 0, H * 0.78, D / 2 + 0.004, 0.01), rotulo(p.nome.replace('Nobreak ', ''), W * 0.76, 0.17, { cor: '#dfe5ec' }, 0, H * 0.82, D / 2 + 0.018), disco(0.07, 0.03, MAT.aco, 0, H * 0.46, D / 2 + 0.01, 28), disco(0.03, 0.02, LUZ, 0, H * 0.6, D / 2 + 0.01, 16), ...lista(8, i => caixa(W * 0.7, 0.014, 0.012, MAT.fosco, 0, 0.12 + i * 0.045, D / 2 + 0.002)), ...lista(4, i => bloco(0.12, 0.04, 0.12, MAT.borracha, (i % 2 ? 1 : -1) * W * 0.36, 0.02, (i > 1 ? 1 : -1) * D * 0.42, 0.01)));
}

/** O rack aberto de bancada e o switch de cima dele. O cluster usa os mesmos dois. */
export const LINHA = 0.54, SWITCH = 0.14 + 5 * LINHA, ALTO = SWITCH + 0.5;
export const estante = () => grupo(
    ...[-1.1, 1.1].flatMap(x => [-0.82, 0.82].map(z => bloco(0.07, ALTO, 0.07, MAT.preto, x, ALTO / 2, z, 0.012))), ...[-1.1, 1.1].flatMap(x => [0.06, ALTO - 0.04].map(y => bloco(0.07, 0.07, 1.6, MAT.preto, x, y, 0, 0.012))), bloco(2.27, 0.05, 1.71, MAT.grafite, 0, ALTO, 0, 0.02),
    ...[0, 1, 2, 3, 4, 5].flatMap(i => [bloco(2.14, 0.025, 1.7, MAT.aco, 0, 0.12 + i * LINHA, 0, 0.008), bloco(2.14, 0.07, 0.02, MAT.aco, 0, 0.09 + i * LINHA, 0.85, 0.006)]),
    ...[-1.1, 1.1].flatMap(x => lista(24, i => caixa(0.022, 0.05, 0.012, MAT.fosco, x, 0.2 + i * 0.125, 0.858))), ...[-1.1, 1.1].flatMap(x => [-0.82, 0.82].map(z => malha(new THREE.CylinderGeometry(0.07, 0.08, 0.05, 20), MAT.borracha, x, 0.025, z))));
export const switchDeMesa = () => grupo(bloco(2, 0.32, 1.1, MAT.verniz, 0, 0.16, 0.34, 0.03), ...lista(8, k => grupo(caixa(0.16, 0.13, 0.03, MAT.aco, -0.81 + k * 0.25, 0.17, 0.9), caixa(0.125, 0.095, 0.034, MAT.fosco, -0.81 + k * 0.25, 0.17, 0.9 + 0.002))), rotulo('SWITCH 1 GIGABIT', 0.7, 0.07, { cor: '#c7d0db' }, 0.55, 0.285, 0.9));
const rackDeBancada = p => { const g = grupo(estante()); if (p.switch) { const s = switchDeMesa(); s.position.y = SWITCH; g.add(s); } return g; };

function cooler(p) {
  if (p.radiador) return water();
  if (p.id === 'box') {
    const aletas = lista(48, i => { const a = i * Math.PI / 24, o = caixa(0.3, 0.012, 0.36, MAT.aleta, Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.22); o.rotation.z = a + 0.25; return o; });
    const v = ventoinha(0.45); v.position.z = 0.52;
    return grupo(disco(0.17, 0.4, MAT.cobre, 0, 0, 0.2, 28), ...aletas, v, bloco(0.3, 0.3, 0.05, MAT.cobre, 0, 0, 0.025, 0.02),
      ...lista(4, i => { const a = Math.PI / 4 + i * Math.PI / 2; return grupo(bloco(0.09, 0.09, 0.52, MAT.preto, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.28, 0.02), disco(0.05, 0.02, MAT.aco, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.55, 14)); }),
      malha(new THREE.TorusGeometry(0.49, 0.045, 10, 48), MAT.preto, 0, 0, 0.47));
  }
  const v = ventoinha(0.52, { quadro: true }); v.rotation.y = Math.PI / 2; v.position.set(0, 0, 0.86);
  const tubo = (y, d) => malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.37, y, 1.42], [-0.37, y, 0.35], [-0.2, y * 0.5, 0.09], [0.2, y * 0.5, 0.09], [0.37, y, 0.35], [0.37, y, 1.42]].map(([a, b, c]) => new THREE.Vector3(a + (a > 0 ? d : -d), b, c))), 30, 0.03, 8), MAT.cobre);
  return grupo(bloco(0.4, 0.42, 0.09, MAT.cobre, 0, 0, 0.045, 0.02), bloco(0.56, 0.14, 0.05, MAT.aco, 0, 0, 0.14, 0.02), v, ...lista(4, i => tubo(-0.42 + i * 0.28, i % 2 ? 0.09 : -0.09)),
    ...[-0.37, 0.37].flatMap(x => [
      ...lista(26, i => caixa(0.42, 1.2, 0.01, MAT.aleta, x, 0, 0.34 + i * 0.0415)), ...lista(2, i => caixa(0.05, 1.2, 1.05, MAT.aleta, x + (i ? 0.19 : -0.19), 0, 0.87).rotateZ(0)).map(o => { o.scale.x = 0.1; return o; }),
      bloco(0.46, 1.24, 0.05, MAT.verniz, x, 0, 1.44, 0.02), ...lista(4, i => disco(0.036, 0.03, MAT.aco, x + (x > 0 ? 1 : -1) * (i % 2 ? 0.09 : -0.09), -0.42 + i * 0.28, 1.475, 14))]));
}

const ram = p => p.so ? sodimm(p) : grupo(...[-0.06, 0.18].flatMap(x => [
  caixa(0.02, 1.32, 0.12, MAT.ouro, x, 0, 0.04), caixa(0.024, 1.33, 0.2, MAT.fosco, x, 0, 0.17), bloco(0.078, 1.33, 0.3, p.ddr === 'DDR5' ? MAT.aco : MAT.verniz, x, 0, 0.27, 0.018),
  ...lista(6, i => { const o = caixa(0.084, 0.035, 0.24, MAT.preto, x, -0.52 + i * 0.21, 0.27); o.rotation.x = 0.5; return o; }), bloco(0.055, 1.27, 0.05, LUZ, x, 0, 0.435, 0.02), (h => { h.rotation.z = Math.PI / 2; return h; })(halo(1.7, x, 0, 0.47, RISCO, 0.42))]));

/** Dois pentes de notebook deitados, um atrás do outro. */
const sodimm = p => grupo(...[-0.15, 0.15].map((y, i) => grupo(bloco(0.68, 0.29, 0.02, MAT.verniz, 0, y, 0.03 + i * 0.05, 0.004), ...lista(4, k => bloco(0.12, 0.17, 0.02, MAT.fosco, -0.24 + k * 0.16, y - 0.01, 0.048 + i * 0.05, 0.004)), caixa(0.62, 0.025, 0.022, MAT.ouro, 0, y + 0.13, 0.03 + i * 0.05), rotulo(`${p.gb / 2} GB`, 0.3, 0.1, { fundo: '#f1f3f6', cor: '#14171c' }, 0, y - 0.01, 0.0595 + i * 0.05))));
function discoRigido(p) {
  if (p.m2) return grupo(
    bloco(0.8, 0.22, 0.018, MAT.preto, 0, 0, 0.02, 0.008), ...[-0.22, 0.02, 0.22].map(x => bloco(0.17, 0.17, 0.02, MAT.fosco, x, 0, 0.038, 0.006)), caixa(0.03, 0.19, 0.02, MAT.ouro, -0.39, 0, 0.022), disco(0.04, 0.03, MAT.aco, 0.41, 0, 0.03, 16),
    rotulo(`NVMe ${p.tb} TB`, 0.6, 0.17, { fundo: '#ffd21f', cor: '#14171c' }, 0.02, 0, 0.0495));
  if (p.ssd) return grupo(bloco(0.7, 1, 0.08, MAT.verniz, 0, 0, 0.06, 0.03), rotulo(`${p.tb} TB`, 0.52, 0.5, { fundo: '#1c62b8', sub: `${p.mbs} MB/s` }, 0, 0.1, 0.102), ...tomadas(p), ...lista(4, i => disco(0.022, 0.01, MAT.aco, i % 2 ? 0.31 : -0.31, i > 1 ? 0.45 : -0.45, 0.103, 10)));
  return grupo(bloco(1, 1.46, 0.26, MAT.aco, 0, 0, 0.15, 0.04), malha(new THREE.CylinderGeometry(0.42, 0.42, 0.012, 48).rotateX(Math.PI / 2), MAT.grafite, 0, 0.24, 0.284), malha(new THREE.TorusGeometry(0.43, 0.012, 6, 48), MAT.aco, 0, 0.24, 0.284), disco(0.11, 0.02, MAT.aco, 0, 0.24, 0.29, 28),
    rotulo(`${p.tb} TB`, 0.8, 0.44, { fundo: '#f1f3f6', cor: '#14171c', sub: `${p.mbs} MB/s` }, 0, -0.42, 0.285), ...tomadas(p), ...lista(6, i => disco(0.03, 0.02, MAT.fosco, i % 2 ? 0.44 : -0.44, -0.66 + (i >> 1) * 0.66, 0.283, 8)));
}
/** Disco de dados na gaveta da frente: o que se vê é a frente da gaveta. Âncora no centro da frente. */
function gaveta(p) {
  return grupo(bloco(1.5, 0.36, 0.05, MAT.preto, 0, 0, 0, 0.03), bloco(0.5, 0.05, 0.05, MAT.aco, -0.42, -0.1, 0.045, 0.02), ...lista(12, i => caixa(0.014, 0.12, 0.012, MAT.fosco, -0.64 + i * 0.04, 0.07, 0.026)),
    rotulo(`${p.ssd ? 'SSD' : 'HD'} ${p.tb} TB`, 0.56, 0.2, { fundo: '#ffd21f', cor: '#14171c' }, 0.24, 0, 0.027), disco(0.024, 0.02, LUZ, 0.64, 0.06, 0.03, 14), halo(0.2, 0.64, 0.06, 0.045),
    bloco(p.ssd ? 1 : 1.42, p.ssd ? 0.08 : 0.24, 1.0, p.ssd ? MAT.verniz : MAT.aco, 0, -0.02, -0.56, 0.03), ...tomadas(p, true));
}

function gpu(p) {
  const { comp: c, esp: e } = p, n = c > 3 ? 3 : 2, casca = p.amd ? MAT.grafite : p.vram >= 24 ? MAT.verniz : p.vram === 16 ? MAT.branco : MAT.verniz, r = Math.min(0.47, (c - 0.3) / n / 2.25), claro = casca === MAT.branco;
  const fas = lista(n, i => { const v = ventoinha(r, { luz: false }); v.rotation.x = Math.PI / 2; v.position.set(0.2 + (c - 0.3) * (i + 0.5) / n, -e + 0.01, 0.74); return v; });
  const marca = rotulo(p.amd ? 'RADEON' : 'GEFORCE', c * 0.3, 0.13, { cor: claro ? '#14171c' : '#c7d0db' }, c * 0.36, 0.0945, 0.98); marca.rotation.x = -Math.PI / 2;
  const en = tomadaDaGpu(p);
  return grupo(
    // chapa de trás, com respiro na ponta e parafusos
    bloco(c, 0.045, 1.28, claro ? MAT.branco : MAT.grafite, c / 2 + 0.02, 0.07, 0.75, 0.02), ...lista(12, i => { const o = caixa(0.03, 0.012, 0.62, MAT.preto, c - 0.82 + i * 0.058, 0.093, 0.75); o.rotation.y = 0.35; return o; }), ...lista(6, i => { const o = disco(0.024, 0.012, MAT.aco, 0.3 + (i % 3) * (c - 1.5) / 2, 0.095, i > 2 ? 1.3 : 0.24, 10); o.rotation.x = 0; return o; }), marca,
    caixa(c - 0.1, 0.03, 1.15, MAT.fosco, c / 2, 0.03, 0.74), ...lista(Math.floor((c - 0.3) / 0.042), i => caixa(0.01, e - 0.12, 1.1, MAT.aleta, 0.16 + i * 0.042, -e / 2 + 0.02, 0.74)),
    ...lista(3, i => malha(new THREE.CylinderGeometry(0.026, 0.026, c - 0.35, 10).rotateZ(Math.PI / 2), MAT.cobre, c / 2, -0.06 - i * 0.02, 0.45 + i * 0.28)),
    bloco(c, 0.09, 1.26, casca, c / 2 + 0.02, -e + 0.07, 0.75, 0.035), bloco(0.2, e, 1.26, casca, c - 0.08, -e / 2 + 0.05, 0.75, 0.05), bloco(0.16, e, 1.26, casca, 0.12, -e / 2 + 0.05, 0.75, 0.04),
    // lateral: chanfros, faixa de luz e nome
    bloco(c * 0.54, e - 0.1, 0.06, casca, c * 0.45, -e / 2 + 0.05, 1.355, 0.025), ...(en ? [0.13] : [0.13, 0.77]).map((k, i) => { const o = bloco(c * 0.15, 0.05, 0.07, claro ? MAT.preto : MAT.aco, c * k, -e / 2 + 0.05, 1.352, 0.02); o.rotation.z = i ? -0.5 : 0.5; return o; }),
    caixa(c * 0.46, 0.022, 0.02, LUZ, c * 0.45, -e + 0.14, 1.385), halo(c * 0.62, c * 0.45, -e + 0.14, 1.4, RISCO, 0.3),
    rotulo(p.nome.replace(' (usada)', ''), c * 0.42, (e - 0.1) * 0.62, { cor: claro ? '#14171c' : '#fff' }, c * 0.45, -e / 2 + 0.09, 1.388),
    // espelho traseiro com as saídas de vídeo, contatos e energia
    caixa(0.03, e + 0.1, 1.2, MAT.aco, 0, -e / 2 + 0.05, 0.62), ...lista(4, i => caixa(0.012, 0.09, 0.17, MAT.preto, -0.018, -0.08, 0.25 + i * 0.24)), caixa(0.86, 0.02, 0.12, MAT.ouro, 0.8, 0, 0.1),
    // a carcaça abraça a tomada de energia: um pilar embaixo, uma aba de cada lado e a placa de circuito atrás
    ...(en ? [bloco(en.larg + 0.13, e - 0.235, 0.24, casca, en.x, -e / 2 - 0.0175, 1.275, 0.02), ...[-1, 1].map(s => bloco(0.055, 0.17, 0.24, casca, en.x + s * (en.larg / 2 + 0.0375), -0.075, 1.275, 0.012)), caixa(en.larg + 0.02, 0.15, 0.13, MAT.fosco, en.x, -0.06, 1.235)] : []),
    ...tomadas(p), ...fas);
}

function fonte(p) {
  const v = ventoinha(0.58, { luz: false }); v.rotation.x = -Math.PI / 2; v.position.y = 0.36;
  return grupo(bloco(1.5, 0.8, 1.5, MAT.preto, 0, -0.01, 0, 0.05), v, ...lista(5, i => malha(new THREE.TorusGeometry(0.1 + i * 0.12, 0.009, 6, 44).rotateX(Math.PI / 2), MAT.aco, 0, 0.42, 0)), ...lista(2, i => { const o = caixa(1.2, 0.012, 0.02, MAT.aco, 0, 0.42, 0); o.rotation.y = Math.PI / 4 + i * Math.PI / 2; return o; }),
    caixa(1.3, 0.035, 0.004, MAT.amarelo, 0, 0.2, 0.752), rotulo(`${p.watts} W`, 0.72, 0.3, { cor: '#fff' }, -0.28, -0.01, 0.7525), rotulo('80 PLUS', 0.36, 0.22, { fundo: '#d8b04a', cor: '#14171c', sub: 'GOLD' }, 0.44, -0.01, 0.7525), ...tomadas(p), ...lista(4, i => disco(0.03, 0.015, MAT.aco, i % 2 ? 0.68 : -0.68, i > 1 ? 0.32 : -0.34, 0.752, 10)));
}

const FABRICA = { rede: redePci, rack: rackDeBancada, nobreak, placa, cpu, cooler, ram, disco: discoRigido, gpu, fonte };
export const modelo = (p, naGaveta) => fundir((naGaveta ? gaveta : FABRICA[p.tipo])(p));

/** Corredor de data center, para as máquinas alugadas. A sua fica acesa em amarelo. */
export function rack() {
  const servidor = (y, h, i) => grupo(bloco(3.5, h - 0.04, 0.2, i % 3 ? MAT.preto : MAT.grafite, 0, y, 1.5, 0.02), ...lista(i % 2 ? 8 : 12, k => bloco(i % 2 ? 0.3 : 0.18, h - 0.14, 0.04, MAT.fosco, -1.5 + k * (i % 2 ? 0.34 : 0.21), y, 1.61, 0.01)), ...lista(3, k => caixa(0.05, 0.03, 0.012, LUZ, 1.32 + k * 0.1, y + 0.02, 1.605)), halo(0.55, 1.42, y + 0.02, 1.62, RISCO, 0.2), ...[-1.86, 1.86].map(x => bloco(0.2, h - 0.04, 0.05, MAT.aco, x, y, 1.62, 0.01)));
  const armario = (x, dest) => {
    const alturas = [0.38, 0.38, 0.62, 0.38, 0.38, 0.62, 0.38, 0.38, 0.62, 0.38], itens = []; let y = 2.05;
    alturas.forEach((h, i) => { if (!(dest && i === 4)) itens.push(servidor(y - h / 2, h, i)); else itens.push(bloco(3.5, h - 0.04, 0.24, MAT.amarelo, 0, y - h / 2, 1.52, 0.02), rotulo('SUA MÁQUINA', 1.5, 0.24, { cor: '#14171c' }, -0.5, y - h / 2, 1.646), ...lista(3, k => caixa(0.06, 0.04, 0.012, LUZ, 1.2 + k * 0.13, y - h / 2, 1.645)), halo(0.7, 1.33, y - h / 2, 1.66, RISCO, 0.3)); y -= h; });
    const o = grupo(...[-2.02, 2.02].map(k => bloco(0.12, 4.9, 2.1, MAT.preto, k, -0.05, 0.7, 0.02)), bloco(4.16, 0.14, 2.1, MAT.preto, 0, 2.38, 0.7, 0.02), bloco(4.16, 0.14, 2.1, MAT.preto, 0, -2.44, 0.7, 0.02), caixa(4, 4.8, 0.05, MAT.fosco, 0, -0.05, -0.3), ...itens); o.position.x = x; return o;
  };
  const feixe = malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-6.5, 2.9, 0.8], [-2, 2.75, 1], [2, 2.75, 1], [6.5, 2.9, 0.8]].map(a => new THREE.Vector3(...a))), 30, 0.12, 8), MAT.azul);
  const piso = malha(new THREE.PlaneGeometry(26, 16).rotateX(-Math.PI / 2), unico(M('#fff', 0.35, 0.1, { map: tela(1024, 640, (g, W, H) => { const v = g.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.45, 560); v.addColorStop(0, '#9fb6d2'); v.addColorStop(1, '#0b2346'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(10,30,60,.5)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, H); g.moveTo(0, i * 64); g.lineTo(W, i * 64); g.stroke(); } }) })), 0, -2.54, 2);
  return fundir(grupo(armario(0, true), armario(-4.35), armario(4.35), feixe, piso));
}

export function descartar(o) {
  o.removeFromParent();
  o.traverse(x => {
    if (!x.isMesh || x.geometry === PAS) return;
    x.geometry.dispose();
    if (x.userData.unico) { x.material.map?.dispose(); x.material.dispose(); }
  });
}
