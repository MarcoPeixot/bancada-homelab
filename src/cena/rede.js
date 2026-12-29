// O cluster na bancada: um rack aberto com o switch em cima e cinco mini PCs, vistos pelas costas,
// onde ficam as portas de rede.
import * as THREE from 'three';
import { MAQUINAS } from '../cluster/nos.js';
import { peca } from '../regras/pecas.js';
import { bloco, caixa, fundir, grupo, malha, rotulo, vetor } from './formas.js';
import { gabinete } from './gabinetes.js';
import { MAT } from './materiais.js';
import { LINHA, SWITCH, estante, switchDeMesa } from './racks.js';

const andar = i => 0.14 + (4 - i) * LINHA;
const FRENTE = 0.9;
const portaSwitch = i => vetor(-0.56 + i * 0.25, SWITCH + 0.17, FRENTE + 0.02);
const portaPc = i => vetor(0.2, andar(i) + 0.19, FRENTE + 0.02);

const CORES = {
  off: '#39424e',
  ligando: '#ffb020',
  on: '#2fd07a',
  calc: '#7cc8ff',
  falha: '#ff4a3d',
};

/** Conector RJ45 com a trava, apontando para o fundo. */
const plugue = (p, mat) => {
  const g = grupo(
    caixa(0.115, 0.085, 0.16, mat, 0, 0, 0.1),
    caixa(0.1, 0.075, 0.08, MAT.fosco, 0, 0, 0),
    caixa(0.04, 0.012, 0.13, mat, 0, 0.055, 0.08),
    caixa(0.075, 0.07, 0.1, mat, 0, 0, 0.21),
  );
  g.position.copy(p);
  return g;
};

function cabo(i) {
  const a = portaSwitch(i);
  const b = portaPc(i);
  const mat = i ? MAT.azul : MAT.amarelo;
  const fora = 1.22 + i * 0.035;
  const z = FRENTE + 0.42 + i * 0.03;
  const curva = new THREE.CatmullRomCurve3(
    [
      a.clone().add(vetor(0, 0, 0.24)),
      a.clone().add(vetor(0.02, -0.03, 0.42)),
      vetor((a.x + fora) / 2, SWITCH - 0.02 - i * 0.02, z),
      vetor(fora, SWITCH - 0.2, z - 0.06),
      vetor(fora, b.y + 0.22, z - 0.06),
      vetor((b.x + fora) / 2 + 0.1, b.y - 0.02, z),
      b.clone().add(vetor(0.02, 0, 0.42)),
      b.clone().add(vetor(0, 0, 0.24)),
    ],
    false,
    'centripetal',
  );
  const fio = malha(new THREE.TubeGeometry(curva, 90, 0.026, 8), mat);
  fio.castShadow = true;
  fio.userData.total = fio.geometry.index.count;
  return grupo(fio, plugue(a, mat), plugue(b, mat));
}

export function criarRede() {
  const raiz = new THREE.Group();
  const luzes = {};
  const itens = {};
  const animando = new Set();
  let calculando = new Set();
  let pulso = 0;
  raiz.position.set(0, -2.45, 0.35);
  const lampada = n =>
    (luzes[n] ??= new THREE.MeshBasicMaterial({ color: CORES.off, toneMapped: false }));
  const marcaMat = new THREE.MeshBasicMaterial({
    color: '#ffd21f',
    transparent: true,
    opacity: 0.3,
    depthTest: false,
  });
  const marca = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), marcaMat);
  marca.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(marca.geometry),
      new THREE.LineBasicMaterial({ color: '#ffd21f', depthTest: false }),
    ),
  );
  marca.visible = false;
  marca.renderOrder = 9;
  marca.children[0].renderOrder = 10;

  const alto = SWITCH + 0.5;
  raiz.add(marca, fundir(estante()));
  for (const [i, n] of [...MAQUINAS, 'switch'].entries()) {
    const y = i < 5 ? andar(i) + 0.19 : SWITCH + 0.17;
    raiz.add(
      bloco(0.52, 0.24, 0.05, MAT.fosco, -1.42, y, 0.84, 0.02),
      rotulo(n, 0.34, 0.17, { cor: '#fff' }, -1.36, y, 0.867),
      malha(new THREE.SphereGeometry(0.035, 16, 12), lampada(n), -1.6, y, 0.87),
    );
  }

  // um mini PC só, repetido: as cinco cópias dividem a mesma geometria
  const g = gabinete({ ...peca('m3080i3'), rack: true });
  const forma = grupo(g.base, g.camadas[0].obj);
  function pc(i) {
    const c = forma.clone();
    const n = MAQUINAS[i];
    const deitado = grupo(c);
    const fora = grupo(deitado);
    c.rotation.x = Math.PI / 2;
    deitado.rotation.z = Math.PI;
    fora.add(
      caixa(0.05, 0.025, 0.012, lampada(n), 0.15, 0.285, FRENTE + 0.01),
      caixa(1.7, 0.022, 0.012, lampada(n), 0, -0.012, 0.862),
    );
    fora.position.set(0, andar(i), 0);
    return fora;
  }
  const fazer = {
    switch: () => {
      const f = fundir(switchDeMesa());
      for (let i = 0; i < 5; i++) {
        f.add(caixa(0.05, 0.022, 0.012, lampada('p' + i), -0.56 + i * 0.25, 0.262, FRENTE + 0.006));
      }
      f.position.y = SWITCH;
      return f;
    },
    ...Object.fromEntries(
      MAQUINAS.flatMap((n, i) => [
        [n, () => pc(i)],
        ['cabo-' + n, () => cabo(i)],
      ]),
    ),
  };
  const lugar = id =>
    id === 'switch'
      ? [[2.05, 0.4, 1.2], vetor(0, SWITCH + 0.17, 0.34)]
      : id.startsWith('cabo-')
        ? [[0.2, 0.17, 0.2], portaPc(MAQUINAS.indexOf(id.slice(5)))]
        : [[1.9, 0.44, 1.85], vetor(0, andar(MAQUINAS.indexOf(id)) + 0.2, 0)];
  return {
    raiz,
    marca,
    /** est: { postos: [ids], mao, luz: { maquina: estado }, calc: [maquinas] } */
    sincronizar({ postos, mao = null, luz = {}, calc = [] }, seco) {
      for (const id of Object.keys(itens)) {
        if (!postos.includes(id)) {
          raiz.remove(itens[id]);
          animando.delete(itens[id]);
          if (id.startsWith('cabo-')) itens[id].traverse(o => o.geometry?.dispose());
          delete itens[id];
        }
      }
      for (const id of postos) {
        if (!itens[id]) {
          const o = (itens[id] = fazer[id]());
          o.userData.casa = o.position.clone();
          o.userData.t = seco ? 1 : 0;
          raiz.add(o);
          if (!seco) {
            animando.add(o);
            if (!id.startsWith('cabo-')) o.position.z += 2.6;
          }
        }
      }
      marca.visible = !!mao;
      if (mao) {
        const [t, p] = lugar(mao);
        marca.scale.set(...t);
        marca.position.copy(p);
      }
      calculando = new Set(calc);
      luzes.switch.color.set(
        postos.includes('switch') && Object.keys(luz).length ? CORES.on : CORES.off,
      );
      for (const [i, n] of MAQUINAS.entries()) {
        lampada(n).color.set(CORES[luz[n] ?? 'off']);
        lampada('p' + i).color.set(
          postos.includes('cabo-' + n) && luz[n] === 'on' ? CORES.on : CORES.off,
        );
      }
    },
    /** Devolve true enquanto algo se mexe. */
    quadro(dt, agora, parado) {
      for (const o of animando) {
        const u = o.userData;
        u.t = parado ? 1 : Math.min(1, u.t + dt * 1.7);
        const s = 1 - (1 - u.t) ** 3;
        const fio = o.children[0];
        if (fio?.userData.total) {
          fio.geometry.setDrawRange(0, Math.floor((fio.userData.total * s) / 3) * 3);
        } else {
          o.position.z = u.casa.z + 2.6 * (1 - s);
        }
        if (u.t === 1) animando.delete(o);
      }
      if (calculando.size && !parado && agora - pulso > 90) {
        pulso = agora;
        for (const n of calculando) {
          const i = MAQUINAS.indexOf(n);
          lampada(n)
            .color.set(CORES.calc)
            .multiplyScalar(0.75 + 0.6 * Math.random());
          if (i >= 0) lampada('p' + i).color.set(Math.random() < 0.6 ? CORES.ligando : CORES.off);
        }
        return true;
      }
      return animando.size > 0 || calculando.size > 0;
    },
    tocou: raio => marca.visible && raio.intersectObject(marca, false).length > 0,
  };
}
