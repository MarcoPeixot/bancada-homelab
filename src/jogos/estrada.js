// O jogo de corrida: uma estrada ao entardecer.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { motor, tocar } from '../som.js';
import { caixa, calmo, cor, junta, pintura, sorte } from './formas.js';

const FUNDO = 420;

export function montarEstrada(renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.5, 900);
  scene.fog = new THREE.Fog('#7a5070', 60, FUNDO);
  scene.add(new THREE.HemisphereLight('#ffd3b4', '#6b6a86', 2.2));
  const sol = new THREE.DirectionalLight('#ffb27a', 2.6);
  sol.position.set(-60, 40, -120);
  scene.add(sol);
  const tras = new THREE.DirectionalLight('#cfe0ff', 2.1);
  tras.position.set(14, 26, 80);
  scene.add(tras);

  // curva o mundo no vértice: a estrada faz curvas e some no horizonte sem recriar geometria
  const curva = { value: 0 };
  const mats = [];
  const M = extra => {
    const m = new THREE.MeshLambertMaterial(extra);
    m.onBeforeCompile = s => {
      s.uniforms.uCurva = curva;
      s.vertexShader =
        'uniform float uCurva;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nfloat zz = mvPosition.z * mvPosition.z; mvPosition.x += uCurva * zz; mvPosition.y -= 0.00016 * zz; gl_Position = projectionMatrix * mvPosition;',
        );
    };
    mats.push(m);
    return m;
  };
  const pintado = M({ vertexColors: true });
  const aceso = M({ color: '#000', emissive: '#ffd9a0', emissiveIntensity: 1.2 });
  const freio = M({ color: '#000', emissive: '#ff3b2e', emissiveIntensity: 1.6 });

  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(800, 32, 20),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      map: pintura(1024, 512, (g, W, H) => {
        const v = g.createLinearGradient(0, 0, 0, H);
        for (const [p, c] of [
          [0, '#16244d'],
          [0.22, '#3b4d8f'],
          [0.38, '#a8688f'],
          [0.46, '#f09468'],
          [0.505, '#ffd08a'],
          [0.51, '#d98a6a'],
          [1, '#d98a6a'],
        ]) {
          v.addColorStop(p, c);
        }
        g.fillStyle = v;
        g.fillRect(0, 0, W, H);
        const x = W * 0.75;
        const s = g.createRadialGradient(x, H * 0.475, 0, x, H * 0.475, 130);
        s.addColorStop(0, '#fff6df');
        s.addColorStop(0.13, '#ffeab8');
        s.addColorStop(0.16, 'rgba(255,214,140,.65)');
        s.addColorStop(1, 'rgba(255,190,120,0)');
        g.fillStyle = s;
        g.fillRect(x - 140, 0, 280, H * 0.51);
        for (let i = 0; i < 26; i++) {
          g.fillStyle = `rgba(255,${170 + (i % 5) * 12},${150 + (i % 3) * 20},.13)`;
          g.beginPath();
          g.ellipse(
            (i * 173) % W,
            H * (0.26 + ((i * 37) % 20) / 100),
            60 + (i % 6) * 22,
            3 + (i % 4) * 2,
            0,
            0,
            7,
          );
          g.fill();
        }
      }),
    }),
  );
  scene.add(ceu);
  // montanhas em duas camadas, longe o bastante para não precisar andar
  for (const [z, alt, c, sem] of [
    [-400, 64, '#7a4a6e', 5],
    [-330, 38, '#4d3a62', 11],
  ]) {
    const s = new THREE.Shape();
    s.moveTo(-700, -30);
    for (let x = -700; x <= 700; x += 28) {
      s.lineTo(
        x,
        alt *
          (0.35 +
            0.35 * Math.abs(Math.sin(x * 0.013 + sem)) +
            0.3 * Math.abs(Math.sin(x * 0.037 + sem * 2))),
      );
    }
    s.lineTo(700, -30);
    const o = new THREE.Mesh(
      new THREE.ShapeGeometry(s),
      new THREE.MeshBasicMaterial({ color: c, fog: false }),
    );
    o.position.z = z;
    scene.add(o);
  }
  const chao = (w, y, map, n) => {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(n, FUNDO / 24);
    map.anisotropy = 8;
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(w, FUNDO + 40, 24, 60).rotateX(-Math.PI / 2),
      M({ map }),
    );
    o.position.set(0, y, -FUNDO / 2 + 20);
    scene.add(o);
    return map;
  };
  const grama = chao(
    700,
    -0.05,
    pintura(128, 128, (g, W) => {
      g.fillStyle = '#51663f';
      g.fillRect(0, 0, W, W);
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = i % 2 ? 'rgba(40,56,34,.4)' : 'rgba(136,148,84,.3)';
        g.fillRect(sorte(i) * W, sorte(i + 5000) * W, 2, 3);
      }
    }),
    26,
  );
  const pista = chao(
    15,
    0,
    pintura(256, 512, (g, W, H) => {
      g.fillStyle = '#4c5260';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.07)`;
        g.fillRect(sorte(i) * W, sorte(i + 9000) * H, 1.5, 1.5);
      }
      g.fillStyle = 'rgba(20,22,30,.16)';
      for (const x of [W / 6, W / 2, (W * 5) / 6]) {
        for (const d of [-15, 9]) g.fillRect(x + d, 0, 7, H);
      }
      g.fillStyle = '#f2efe6';
      g.fillRect(9, 0, 6, H);
      g.fillRect(W - 15, 0, 6, H);
      g.fillStyle = '#ffd21f';
      for (const x of [W / 3, (W * 2) / 3]) g.fillRect(x - 3, 0, 6, H * 0.45);
    }),
    1,
  );

  // tudo o que passa ao lado é instância de poucas formas
  const obj = new THREE.Object3D();
  const faixas = [];
  function faixa(geo, mat, n, posicao) {
    const o = new THREE.InstancedMesh(geo, mat, n);
    o.frustumCulled = false;
    scene.add(o);
    faixas.push({ o, itens: Array.from({ length: n }, (_, i) => posicao(i)) });
  }
  const lado = i => (i % 2 ? 1 : -1);
  const cone = (r, h, y, c) => cor(new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), c);
  faixa(
    junta(
      cor(new THREE.CylinderGeometry(0.22, 0.32, 2, 6).translate(0, 1, 0), '#4b3324'),
      cone(2.2, 3.6, 3.2, '#2f4d38'),
      cone(1.7, 3, 5, '#38593f'),
      cone(1.1, 2.4, 6.7, '#436848'),
    ),
    pintado,
    170,
    i => ({
      x: lado(i) * (12 + sorte(i) * 90),
      z: sorte(i + 400) * FUNDO,
      e: 0.7 + sorte(i + 9) * 0.9,
      r: sorte(i) * 6,
    }),
  );
  faixa(
    cor(new THREE.IcosahedronGeometry(1, 0), '#6d6470').deleteAttribute('uv'),
    pintado,
    46,
    i => ({
      x: lado(i) * (10 + sorte(i + 70) * 40),
      z: sorte(i + 30) * FUNDO,
      e: 0.4 + sorte(i) * 1.3,
      r: i,
    }),
  );
  const poste = l =>
    junta(
      caixa(0.16, 7, 0.16, '#59616d', 8.4 * l, 3.5),
      caixa(2.4, 0.14, 0.16, '#59616d', 7.3 * l, 7),
    );
  const luz = l => new THREE.BoxGeometry(0.9, 0.12, 0.34).translate(6.3 * l, 6.88, 0);
  for (const l of [-1, 1]) {
    const onde = i => ({ x: 0, z: (i * FUNDO) / 12 + (l + 1) * 9, e: 1, r: 0 });
    faixa(poste(l), pintado, 12, onde);
    faixa(luz(l), aceso, 12, onde);
    faixa(
      junta(
        caixa(0.1, 0.3, 14, '#b9bfc8', 8 * l, 0.75),
        caixa(0.14, 0.8, 0.14, '#7f8792', 8.05 * l, 0.4, 5),
        caixa(0.14, 0.8, 0.14, '#7f8792', 8.05 * l, 0.4, -5),
      ),
      pintado,
      30,
      i => ({ x: 0, z: i * 14, e: 1, r: 0 }),
    );
  }

  // o corpo do carro é um perfil lateral extrudado, com cabine estreita e rodas
  function carro(c) {
    const p = new THREE.Shape(
      [
        [-2.2, 0.35],
        [2.1, 0.35],
        [2.25, 0.62],
        [1.9, 0.86],
        [0.95, 0.98],
        [-1.95, 1.06],
        [-2.25, 0.9],
      ].map(a => new THREE.Vector2(...a)),
    );
    const v = new THREE.Shape(
      [
        [0.9, 0.95],
        [0.1, 1.46],
        [-0.95, 1.5],
        [-1.85, 1.04],
      ].map(a => new THREE.Vector2(...a)),
    );
    const corpo = new THREE.ExtrudeGeometry(p, {
      depth: 1.7,
      bevelSize: 0.1,
      bevelThickness: 0.12,
      bevelSegments: 2,
    })
      .translate(0, 0, -0.85)
      .rotateY(Math.PI / 2);
    const vidro = new THREE.ExtrudeGeometry(v, {
      depth: 1.24,
      bevelSize: 0.05,
      bevelThickness: 0.12,
      bevelSegments: 2,
    })
      .translate(0, 0, -0.62)
      .rotateY(Math.PI / 2);
    const rodas = [
      [-0.92, 1.35],
      [0.92, 1.35],
      [-0.92, -1.4],
      [0.92, -1.4],
    ].flatMap(([x, z]) => [
      cor(
        new THREE.CylinderGeometry(0.38, 0.38, 0.3, 18).rotateZ(Math.PI / 2).translate(x, 0.38, z),
        '#15171b',
      ),
      cor(
        new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10).rotateZ(Math.PI / 2).translate(x, 0.38, z),
        '#b9bfc8',
      ),
    ]);
    return new THREE.Group().add(
      new THREE.Mesh(
        junta(
          cor(corpo, c),
          cor(vidro, '#141c2b'),
          caixa(1.6, 0.05, 0.34, '#22262d', 0, 1.3, 2.05),
          caixa(0.07, 0.24, 0.2, '#22262d', -0.6, 1.17, 2.05),
          caixa(0.07, 0.24, 0.2, '#22262d', 0.6, 1.17, 2.05),
          ...rodas,
        ),
        pintado,
      ),
      new THREE.Mesh(
        mergeGeometries([
          new THREE.BoxGeometry(0.6, 0.1, 0.06).translate(-0.58, 0.83, 2.35),
          new THREE.BoxGeometry(0.6, 0.1, 0.06).translate(0.58, 0.83, 2.35),
        ]),
        freio,
      ),
    );
  }
  const meu = carro('#1c62b8');
  const outros = ['#c9372c', '#e6eaf0', '#ffd21f', '#4a515b'].map((c, i) => {
    const o = carro(c);
    o.userData = { z: 90 + i * 100, faixa: [-4.8, 0, 4.8, 0][i] };
    scene.add(o);
    return o;
  });
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: pintura(64, 64, g => {
        const r = g.createRadialGradient(32, 32, 6, 32, 32, 32);
        r.addColorStop(0, 'rgba(0,0,0,.62)');
        r.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
      }),
    }),
  );
  sombra.position.y = 0.03;
  meu.add(sombra);
  scene.add(meu);

  let x = 0;
  let vx = 0;
  let vel = 46;
  let andou = 0;
  let t = 0;
  return {
    camera,
    /** Avança `dt` segundos, com o volante entre -1 e 1, e desenha. */
    quadro(dt, { volante }) {
      if (calmo.matches) dt *= 0.35;
      t += dt;
      vel += (46 - vel) * Math.min(1, dt * 0.8);
      motor(vel);
      andou += vel * dt;
      vx += (volante * 15 - vx) * Math.min(1, dt * 7);
      x = Math.max(-6, Math.min(6, x + vx * dt));
      curva.value = 0.0007 * Math.sin(andou / 420) + 0.0004 * Math.sin(andou / 170);
      grama.offset.y = pista.offset.y = (((andou / 24) * FUNDO) / (FUNDO + 40)) % 1;
      for (const { o, itens } of faixas) {
        itens.forEach((k, i) => {
          obj.position.set(k.x, 0, 14 - ((((k.z - andou) % FUNDO) + FUNDO) % FUNDO));
          obj.rotation.y = k.r;
          obj.scale.setScalar(k.e);
          obj.updateMatrix();
          o.setMatrixAt(i, obj.matrix);
        });
        o.instanceMatrix.needsUpdate = true;
      }
      for (const o of outros) {
        const u = o.userData;
        u.z -= (vel - 27) * dt;
        if (u.z < -20) {
          u.z = 380;
          u.faixa = [-4.8, 0, 4.8][Math.floor(Math.random() * 3)];
        }
        o.position.set(u.faixa, 0, -u.z);
        // encostou: perde velocidade
        if (Math.abs(u.z) < 4.4 && Math.abs(u.faixa - x) < 2) {
          vel = 14;
          u.z = u.z > 0 ? 5 : -5;
          tocar('batida');
        }
      }
      meu.position.set(x, 0, 0);
      meu.rotation.set(0, -vx * 0.014, -vx * 0.006);
      camera.position.set(x * 0.72, 3.5, 8.6);
      camera.lookAt(x * 0.86, 1.3, -9);
      camera.rotation.z -= vx * 0.0016;
      renderer.render(scene, camera);
    },
  };
}
