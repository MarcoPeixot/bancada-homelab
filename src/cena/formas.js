// Formas básicas da cena 3D. 1 unidade = 10 cm.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BRILHO, material, tela } from './materiais.js';

export const malha = (geo, mat, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  return o;
};

export const caixa = (w, h, d, mat, x, y, z) => malha(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

// Canto arredondado custa 300 triângulos por caixa: só as peças grandes ganham dois passos, e as
// minúsculas ficam retas.
export const bloco = (w, h, d, mat, x, y, z, r = 0.03) => {
  const l = Math.max(w, h, d);
  return l < 0.36
    ? caixa(w, h, d, mat, x, y, z)
    : malha(
        new RoundedBoxGeometry(
          w,
          h,
          d,
          l > 1 && r > 0.025 ? 2 : 1,
          Math.min(r, w / 2.1, h / 2.1, d / 2.1),
        ),
        mat,
        x,
        y,
        z,
      );
};

export const disco = (r, h, mat, x, y, z, n = 20) => {
  const o = malha(new THREE.CylinderGeometry(r, r, h, n), mat, x, y, z);
  o.rotation.x = Math.PI / 2;
  return o;
};

/** Forma recortada com borda chanfrada. */
export const extrudar = (forma, d, mat, x, y, z, chanfro = 0.012) =>
  malha(
    new THREE.ExtrudeGeometry(forma, {
      depth: Math.max(0.001, d - chanfro * 2),
      bevelEnabled: chanfro > 0,
      bevelSize: chanfro,
      bevelOffset: -chanfro,
      bevelThickness: chanfro,
      bevelSegments: 2,
      curveSegments: 20,
    }).translate(0, 0, chanfro),
    mat,
    x,
    y,
    z,
  );

export const vetor = (x, y, z) => new THREE.Vector3(x, y, z);
export const grupo = (...f) => new THREE.Group().add(...f);
export const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export const halo = (l, x, y, z, m = BRILHO, h = l) =>
  malha(new THREE.PlaneGeometry(l, h), m, x, y, z);

/** Material de uma peça só: pode ser jogado fora junto com ela. */
export const unico = m => Object.assign(m, { userData: { unico: true } });

export function rotulo(texto, w, h, { cor = '#fff', fundo, sub } = {}, x, y, z) {
  const map = tela(512, Math.round((512 * h) / w), (g, W, H) => {
    if (fundo) {
      g.fillStyle = fundo;
      g.fillRect(0, 0, W, H);
    }
    g.fillStyle = cor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const escreve = (t, y, max) => {
      let s = max;
      do g.font = `700 ${s}px "Saira Semi Condensed", "Arial Narrow", sans-serif`;
      while (g.measureText(t).width > W * 0.88 && (s -= 4) > 8);
      g.fillText(t, W / 2, y);
    };
    escreve(texto, sub ? H * 0.4 : H * 0.53, H * (sub ? 0.5 : 0.72));
    if (sub) escreve(sub, H * 0.78, H * 0.24);
  });
  const o = malha(
    new THREE.PlaneGeometry(w, h),
    unico(material('#fff', 0.5, 0.1, { map, transparent: !fundo })),
    x,
    y,
    z,
  );
  return o;
}

/** Refaz as coordenadas de textura pela posição, olhando cada face de frente. */
function projetar(geo, n) {
  const { position: p, normal: k, uv } = geo.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(k.getX(i));
    const y = Math.abs(k.getY(i));
    const z = Math.abs(k.getZ(i));
    if (z >= x && z >= y) {
      uv.setXY(i, p.getX(i) * n, p.getY(i) * n);
    } else if (y >= x) {
      uv.setXY(i, p.getX(i) * n, p.getZ(i) * n);
    } else {
      uv.setXY(i, p.getZ(i) * n, p.getY(i) * n);
    }
  }
}

/** Funde as malhas por material: uma peça com 80 caixas vira 3 ou 4 chamadas de desenho. */
export function fundir(g) {
  g.updateMatrixWorld(true);
  const lotes = new Map();
  const soltos = [];
  const saida = new THREE.Group();
  g.traverse(o => {
    if (o.userData.solto) return soltos.push(o);
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
      o.matrixWorld,
    );
    o.geometry.dispose();
    if (o.material.userData.grao) projetar(geo, o.material.userData.grao);
    lotes.set(o.material, [...(lotes.get(o.material) ?? []), geo]);
  });
  for (const [mat, geos] of lotes) {
    const o = new THREE.Mesh(mergeGeometries(geos), mat);
    o.castShadow = !mat.transparent;
    o.receiveShadow = true;
    o.userData.unico = !!mat.userData.unico;
    geos.forEach(x => x.dispose());
    saida.add(o);
  }
  soltos.forEach(o => saida.attach(o));
  saida.userData.helices = soltos;
  return saida;
}
