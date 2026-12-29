// O jogo de mira: alvos em uma arena.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tocar } from '../som.js';
import { caixa, calmo, cor, junta, pintura, sorte } from './formas.js';

export const RODADA = 45; // segundos

/**
 * Treino de mira: drones saem de um portal, e a mira só anda quando a máquina simulada entrega um
 * quadro.
 */
export function montarArena(renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 700);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog = new THREE.Fog('#28507f', 45, 330);
  scene.add(camera);
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#33456b', 2.1));
  const lua = new THREE.DirectionalLight('#ffffff', 2.6);
  lua.position.set(26, 40, 34);
  scene.add(lua);
  const pintado = new THREE.MeshLambertMaterial({ vertexColors: true });
  const neon = c => new THREE.MeshBasicMaterial({ color: c });
  const soma = extra =>
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
      ...extra,
    });
  const malha = (geo, mat, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    return o;
  };

  scene.add(
    malha(
      new THREE.SphereGeometry(600, 32, 20),
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
        map: pintura(2048, 1024, (g, W, H) => {
          const v = g.createLinearGradient(0, 0, 0, H);
          for (const [p, c] of [
            [0, '#050a1c'],
            [0.25, '#0b1a3d'],
            [0.42, '#1b3f73'],
            [0.5, '#3a72a8'],
            [0.56, '#28507f'],
            [1, '#16305a'],
          ]) {
            v.addColorStop(p, c);
          }
          g.fillStyle = v;
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 700; i++) {
            g.fillStyle = `rgba(255,255,255,${0.25 + sorte(i) * 0.7})`;
            const r = 0.5 + sorte(i + 50) * 1.1;
            g.fillRect(sorte(i + 900) * W, sorte(i + 1800) ** 1.4 * H * 0.44, r, r);
          }
          const x = W * 0.795;
          const y = H * 0.365;
          const h = g.createRadialGradient(x, y, 30, x, y, 190);
          h.addColorStop(0, 'rgba(190,220,255,.55)');
          h.addColorStop(1, 'rgba(150,200,255,0)');
          g.fillStyle = h;
          g.fillRect(x - 200, y - 200, 400, 400);
          g.fillStyle = '#f3f7ff';
          g.beginPath();
          g.arc(x, y, 34, 0, 7);
          g.fill();
          g.fillStyle = 'rgba(150,175,210,.35)';
          for (const [a, b, r] of [
            [-10, -8, 9],
            [12, 6, 7],
            [-4, 14, 5],
            [9, -15, 4],
          ]) {
            g.beginPath();
            g.arc(x + a, y + b, r, 0, 7);
            g.fill();
          }
        }),
      }),
    ),
  );

  // a cidade lá embaixo: um prédio só, repetido com tamanhos diferentes
  const janelas = pintura(64, 128, (g, W, H) => {
    g.fillStyle = '#122340';
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 10; x++) {
        const r = sorte(x * 31 + y * 7);
        g.fillStyle = r > 0.8 ? '#ffd98a' : r > 0.68 ? '#8fc9ff' : '#1a3156';
        g.fillRect(3 + x * 6, 4 + y * 4.1, 4, 2.4);
      }
    }
  });
  const cidade = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ map: janelas }),
    90,
  );
  const obj = new THREE.Object3D();
  cidade.frustumCulled = false;
  for (let i = 0; i < 90; i++) {
    const a = (i / 89 - 0.5) * 3.3;
    const r = 130 + sorte(i) * 130;
    const h = 40 + sorte(i + 20) ** 2 * 95;
    obj.position.set(Math.sin(a) * r, h / 2 - 42, -Math.cos(a) * r - 20);
    obj.rotation.y = a * -1 + sorte(i + 3) * 0.5;
    obj.scale.set(12 + sorte(i + 7) * 14, h, 12 + sorte(i + 11) * 12);
    obj.updateMatrix();
    cidade.setMatrixAt(i, obj.matrix);
  }
  obj.rotation.set(0, 0, 0);
  scene.add(cidade);

  // plataforma, arcos e portal
  const piso = pintura(256, 256, (g, W) => {
    g.fillStyle = '#1b2c49';
    g.fillRect(0, 0, W, W);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = `rgba(120,170,230,${0.05 + (i % 3) * 0.035})`;
      g.fillRect((i % 2) * 128 + 3, (i >> 1) * 128 + 3, 122, 122);
    }
    g.strokeStyle = '#4b7ab3';
    g.lineWidth = 3;
    g.strokeRect(0, 0, W, W);
    g.lineWidth = 1;
    g.strokeRect(0, 0, 128, 128);
    g.strokeRect(128, 128, 128, 128);
  });
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping;
  piso.repeat.set(4, 18);
  piso.anisotropy = 8;
  scene.add(
    malha(
      new THREE.PlaneGeometry(24, 108).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: piso }),
      0,
      0,
      -46,
    ),
  );
  const arcos = [0, 1, 2, 3, 4].map(i => -10 - i * 18);
  const pecas = [caixa(24.6, 1.4, 108, '#22365a', 0, -0.75, -46)];
  const luzes = [];
  const tira = (w, h, d, x, y, z) => luzes.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const z of arcos) {
    for (const l of [-1, 1]) {
      pecas.push(
        caixa(1, 13, 1.4, '#c9d6e6', 12 * l, 6.5, z),
        caixa(1.5, 1.6, 2, '#2b3f63', 12 * l, 0.8, z),
        caixa(1.6, 1.3, 1.8, '#2b3f63', 11.8 * l, 12.8, z),
      );
      tira(0.12, 10.4, 0.3, 11.44 * l, 6.8, z);
    }
    pecas.push(caixa(23, 0.9, 1.2, '#c9d6e6', 0, 13.2, z));
    tira(20, 0.1, 0.3, 0, 12.7, z);
  }
  for (const l of [-1, 1]) tira(0.16, 0.16, 108, 11.9 * l, 0.06, -46);
  for (let i = 0; i < 12; i++) {
    const x = (i % 2 ? 1 : -1) * (6.4 + sorte(i) * 3);
    const z = -16 - i * 5.6;
    const e = 1.3 + sorte(i + 5) * 0.9;
    pecas.push(
      caixa(e, e, e, '#35507c', x, e / 2, z),
      caixa(e * 1.02, e * 0.16, e * 1.02, '#ffd21f', x, e * 0.62, z),
    );
  }
  pecas.push(
    cor(new THREE.TorusGeometry(6.6, 0.55, 12, 48).translate(0, 7.2, -92), '#dfe7f1'),
    caixa(5, 1.2, 2.4, '#2b3f63', 0, 0.6, -92),
  );
  scene.add(
    malha(junta(...pecas), pintado),
    malha(mergeGeometries(luzes), neon('#8fdcff')),
    malha(new THREE.TorusGeometry(5.95, 0.16, 8, 48), neon('#ffd21f'), 0, 7.2, -91.6),
  );
  const espiral = malha(
    new THREE.CircleGeometry(5.9, 40),
    soma({
      opacity: 0.9,
      map: pintura(256, 256, (g, W) => {
        g.translate(W / 2, W / 2);
        for (let k = 0; k < 5; k++) {
          for (let i = 0; i < 90; i++) {
            const a = k * 1.257 + i * 0.045;
            const r = i * 1.4;
            g.fillStyle = `rgba(255,${190 + i / 3},${90 + i},${0.32 * (1 - i / 95)})`;
            g.beginPath();
            g.arc(Math.cos(a) * r, Math.sin(a) * r, 5 + i * 0.13, 0, 7);
            g.fill();
          }
        }
      }),
    }),
    0,
    7.2,
    -91.8,
  );
  scene.add(espiral);

  // drones: corpo, luzes e hélices borradas
  const cantos = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z]) => [x * 0.95, z * 0.8]);
  const corpo = junta(
    cor(new THREE.SphereGeometry(0.62, 18, 12).scale(1, 0.62, 1), '#eef3f9'),
    cor(new THREE.TorusGeometry(0.6, 0.09, 8, 24).rotateX(Math.PI / 2), '#26324a'),
    cor(
      new THREE.CylinderGeometry(0.3, 0.36, 0.2, 14).rotateX(Math.PI / 2).translate(0, 0, 0.52),
      '#26324a',
    ),
    caixa(0.08, 0.3, 0.9, '#26324a', -0.34, -0.45),
    caixa(0.08, 0.3, 0.9, '#26324a', 0.34, -0.45),
    ...cantos.flatMap(([x, z]) => [
      cor(
        new THREE.BoxGeometry(1.24, 0.1, 0.16)
          .rotateY(-Math.atan2(z, x))
          .translate(x / 2, 0.08, z / 2),
        '#aab8cb',
      ),
      cor(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10).translate(x, 0.14, z), '#26324a'),
    ]),
  );
  const olho = mergeGeometries([
    new THREE.SphereGeometry(0.21, 12, 10).translate(0, 0, 0.62),
    ...cantos.map(([x, z]) => new THREE.SphereGeometry(0.075, 8, 6).translate(x, -0.05, z)),
  ]);
  const helices = mergeGeometries(
    cantos.map(([x, z]) =>
      new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2).translate(x, 0.31, z),
    ),
  );
  const vidroHelice = new THREE.MeshBasicMaterial({
    color: '#cfe4ff',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const TIPO = {
    comum: { mat: neon('#ff5a3c'), e: 1.6, vale: 100, vel: 1 },
    ouro: { mat: neon('#ffd21f'), e: 1.1, vale: 250, vel: 1.6 },
  };
  const drones = Array.from({ length: 7 }, () => {
    const o = new THREE.Group().add(
      new THREE.Mesh(corpo, pintado),
      new THREE.Mesh(olho, TIPO.comum.mat),
      new THREE.Mesh(helices, vidroHelice),
    );
    o.visible = false;
    scene.add(o);
    return o;
  });

  // arma, mira e efeitos
  const tubo = (r, l, c, y, z, n = 14) =>
    cor(new THREE.CylinderGeometry(r, r, l, n).rotateX(Math.PI / 2).translate(0, y, z), c);
  const perfil = new THREE.Shape(
    [
      [-0.34, 0.09],
      [0.3, 0.09],
      [0.36, 0.03],
      [0.36, -0.05],
      [0.05, -0.08],
      [-0.02, -0.3],
      [-0.17, -0.3],
      [-0.12, -0.08],
      [-0.34, -0.06],
    ].map(p => new THREE.Vector2(...p)),
  );
  const arma = new THREE.Group().add(
    malha(
      junta(
        cor(
          new THREE.ExtrudeGeometry(perfil, {
            depth: 0.07,
            bevelSize: 0.018,
            bevelThickness: 0.022,
            bevelSegments: 2,
          })
            .translate(0, 0, -0.035)
            .rotateY(Math.PI / 2),
          '#e6edf6',
        ),
        tubo(0.045, 0.62, '#26324a', 0.02, -0.55),
        tubo(0.062, 0.09, '#aab8cb', 0.02, -0.84),
        tubo(0.062, 0.05, '#aab8cb', 0.02, -0.5),
        caixa(0.045, 0.045, 0.5, '#26324a', 0, 0.125, -0.02),
        tubo(0.034, 0.2, '#1c62b8', 0.18, 0.02),
        caixa(0.125, 0.05, 0.3, '#1c62b8', 0, 0.045, 0.1),
      ),
      pintado,
    ),
    malha(
      mergeGeometries([
        new THREE.BoxGeometry(0.122, 0.014, 0.42).translate(0, -0.005, -0.08),
        new THREE.TorusGeometry(0.052, 0.008, 6, 20).translate(0, 0.02, -0.68),
        new THREE.TorusGeometry(0.052, 0.008, 6, 20).translate(0, 0.02, -0.6),
      ]),
      neon('#ffd21f'),
    ),
  );
  arma.scale.setScalar(0.6);
  camera.add(arma);
  const traco = (w, h, x, y) => new THREE.PlaneGeometry(w, h).translate(x, y, 0);
  const mira = malha(
    mergeGeometries([
      traco(0.03, 0.004, 0.032, 0),
      traco(0.03, 0.004, -0.032, 0),
      traco(0.004, 0.03, 0, 0.032),
      traco(0.004, 0.03, 0, -0.032),
      traco(0.006, 0.006, 0, 0),
    ]),
    new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, fog: false, transparent: true }),
  );
  mira.renderOrder = 9;
  camera.add(mira);
  const brilho = pintura(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.3, 'rgba(255,225,150,.8)');
    r.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const clarao = malha(
    new THREE.PlaneGeometry(0.5, 0.5),
    soma({ map: brilho, opacity: 0 }),
    0,
    0.02,
    -0.95,
  );
  const raio = malha(
    new THREE.CylinderGeometry(0.05, 0.012, 1, 6).rotateX(Math.PI / 2),
    soma({ color: '#ffe28a', opacity: 0 }),
  );
  const estouro = malha(new THREE.PlaneGeometry(7, 7), soma({ map: brilho, opacity: 0 }));
  arma.add(clarao);
  scene.add(raio, estouro);
  const cacos = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.2), neon('#ffd9a0'), 72);
  const voando = Array.from({ length: 72 }, () => ({ p: V(0, -99, 0), v: V(0, 0, 0), t: 0 }));
  cacos.frustumCulled = false;
  scene.add(cacos);
  let proximo = 0;

  const estado = { fase: 'espera', tempo: RODADA, pontos: 0, tiros: 0, acertos: 0, seguidos: 0 };
  const laser = new THREE.Raycaster();
  const boca = V();
  const perto = V();
  const giro = new THREE.Matrix4();
  const cima = V(0, 1, 0);
  let t = 0;
  let falta = 0;
  let coice = 0;
  function nascer() {
    const o = drones.find(d => !d.visible);
    if (!o) return;
    const ouro = Math.random() < 0.18;
    const k = TIPO[ouro ? 'ouro' : 'comum'];
    o.visible = true;
    o.children[1].material = k.mat;
    o.scale.setScalar(k.e);
    o.userData = {
      k,
      t: 0,
      dura: (6.5 + Math.random() * 2.5) / k.vel,
      x: (Math.random() - 0.5) * 13,
      y: 4 + Math.random() * 6,
      a: 1.5 + Math.random() * 2.5,
      w: (0.9 + Math.random() * 0.9) * k.vel,
      f: Math.random() * 6,
    };
  }
  function atirar(x, y) {
    laser.setFromCamera({ x, y }, camera);
    coice = 1;
    tocar('tiro');
    clarao.material.opacity = raio.material.opacity = 1;
    let alvo = null;
    let dist = Infinity;
    for (const d of drones) {
      if (!d.visible) continue;
      const z = d.position.distanceTo(camera.position);
      if (
        z < dist &&
        laser.ray.distanceToPoint(d.position) < Math.max(1.15 * d.scale.x, z * 0.022)
      ) {
        alvo = d;
        dist = z;
      }
    }
    laser.ray.at(alvo ? dist : 120, perto);
    clarao.getWorldPosition(boca);
    raio.position.copy(boca).lerp(perto, 0.5);
    raio.scale.z = boca.distanceTo(perto);
    raio.lookAt(perto);
    if (estado.fase !== 'valendo') return;
    estado.tiros++;
    if (!alvo) {
      estado.seguidos = 0;
      return;
    }
    estado.acertos++;
    estado.pontos += Math.round(alvo.userData.k.vale * (1 + Math.min(estado.seguidos++, 10) / 10));
    alvo.visible = false;
    tocar('acerto', 0.04);
    estouro.position.copy(alvo.position);
    estouro.material.opacity = 1;
    for (let i = 0; i < 18; i++) {
      const c = voando[(proximo = (proximo + 1) % 72)];
      c.p.copy(alvo.position);
      c.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(20);
      c.t = 1;
    }
  }
  return {
    camera,
    estado,
    comecar() {
      Object.assign(estado, {
        fase: 'valendo',
        tempo: RODADA,
        pontos: 0,
        tiros: 0,
        acertos: 0,
        seguidos: 0,
      });
      falta = 0;
      for (const d of drones) d.visible = false;
    },
    /**
     * Avança `dt` segundos, com a mira entre -1 e 1 e os tiros dados desde o quadro anterior, e
     * desenha.
     */
    quadro(dt, { mira: m, tiros }) {
      t += dt;
      if (estado.fase === 'valendo' && (estado.tempo -= dt) <= 0) {
        estado.tempo = 0;
        estado.fase = 'fim';
      }
      if (estado.fase !== 'fim' && (falta -= dt) <= 0) {
        nascer();
        falta = estado.fase === 'espera' ? 2 : 0.55 + (0.75 * estado.tempo) / RODADA;
      }
      for (const d of drones) {
        if (!d.visible) continue;
        const u = d.userData;
        const k = Math.min(1, (u.t += dt) / u.dura);
        const vem = 1 - (1 - k) ** 1.7;
        const foge = Math.max(0, u.t - u.dura);
        const x0 = d.position.x;
        d.position.set(
          u.x * Math.min(1, k * 3) + u.a * Math.sin(u.t * u.w + u.f) * Math.min(1, k * 4),
          7.2 +
            (u.y - 7.2) * Math.min(1, k * 3) +
            0.8 * Math.sin(u.t * u.w * 1.7) +
            foge * foge * 30,
          -91 + 73 * vem,
        );
        d.rotation.z = Math.max(-0.5, Math.min(0.5, ((x0 - d.position.x) / dt) * 0.05));
        d.rotation.x = 0.12;
        if (foge > 1) {
          d.visible = false;
          if (estado.fase === 'valendo') estado.seguidos = 0;
        }
      }
      const calma = calmo.matches ? 0 : 1;
      const meia = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 4.2 + calma * 0.05 * Math.sin(t * 1.3), 2);
      camera.rotation.set(0.04 + m.y * 0.06, -m.x * 0.1, 0, 'YXZ');
      camera.updateMatrixWorld();
      coice *= Math.exp(-dt * 11);
      mira.position.set(m.x * meia * camera.aspect, m.y * meia, -1);
      mira.scale.setScalar(1 + coice * 0.5);
      arma.position.set(
        Math.min(0.42, meia * camera.aspect * 0.55),
        -0.33,
        -0.72 + coice * 0.07 * calma,
      );
      arma.quaternion.setFromRotationMatrix(
        giro.lookAt(
          arma.position,
          perto
            .set(m.x * meia * camera.aspect, m.y * meia + coice * 0.05 * calma, -1)
            .multiplyScalar(9),
          cima,
        ),
      );
      for (const p of tiros) atirar(p.x, p.y);
      const apaga = Math.exp(-dt * 16);
      for (const o of [clarao, raio, estouro]) {
        o.visible = o.material.opacity > 0.02;
      }
      renderizar();
      clarao.material.opacity *= apaga;
      raio.material.opacity *= apaga;
      estouro.material.opacity *= Math.exp(-dt * 7);
      espiral.rotation.z -= dt * 0.9;
      voando.forEach((c, i) => {
        c.t = Math.max(0, c.t - dt * 1.3);
        c.v.y -= 16 * dt;
        c.p.addScaledVector(c.v, dt);
        obj.position.copy(c.p);
        obj.rotation.set(c.t * 9, i, c.t * 6);
        obj.scale.setScalar(c.t);
        obj.updateMatrix();
        cacos.setMatrixAt(i, obj.matrix);
      });
      cacos.instanceMatrix.needsUpdate = true;
    },
  };
  function renderizar() {
    estouro.lookAt(camera.position);
    renderer.render(scene, camera);
  }
}
