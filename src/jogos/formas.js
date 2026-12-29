// Desenho e sorteio usados pelos dois jogos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const calmo = matchMedia('(prefers-reduced-motion: reduce)');

export function pintura(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const cor = (geo, c) => {
  const k = new THREE.Color(c);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
};

export const caixa = (w, h, d, c, x = 0, y = 0, z = 0) =>
  cor(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

export const junta = (...g) =>
  mergeGeometries(
    g.map(x => {
      x.deleteAttribute('uv');
      return x;
    }),
  );

// sorteio que dá sempre a mesma paisagem
export const sorte = i => {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
