// Dois jogos curtos, desenhados no ritmo que a máquina montada daria: uma estrada ao entardecer e um treino de mira.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { JOGOS, TELAS, quadros } from './regras.js';
import { motor, tocar } from './som.js';

const $ = id => document.getElementById(id);
const FUNDO = 420, PONTOS = { '1080p': 0.5, '1440p': 0.667, '4K': 1 }; // fração da nitidez da sua tela
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

function pintura(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const cor = (geo, c) => { const k = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo.index ? geo.toNonIndexed() : geo; };
const caixa = (w, h, d, c, x = 0, y = 0, z = 0) => cor(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const junta = (...g) => mergeGeometries(g.map(x => { x.deleteAttribute('uv'); return x; }));

const sorte = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }; // sorteio que dá sempre a mesma paisagem

function montarEstrada(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.5, 900);
  scene.fog = new THREE.Fog('#7a5070', 60, FUNDO);
  scene.add(new THREE.HemisphereLight('#ffd3b4', '#6b6a86', 2.2));
  const sol = new THREE.DirectionalLight('#ffb27a', 2.6); sol.position.set(-60, 40, -120); scene.add(sol);
  const tras = new THREE.DirectionalLight('#cfe0ff', 2.1); tras.position.set(14, 26, 80); scene.add(tras);

  // curva o mundo no vértice: a estrada faz curvas e some no horizonte sem recriar geometria
  const curva = { value: 0 }, mats = [];
  const M = extra => { const m = new THREE.MeshLambertMaterial(extra); m.onBeforeCompile = s => { s.uniforms.uCurva = curva; s.vertexShader = 'uniform float uCurva;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nfloat zz = mvPosition.z * mvPosition.z; mvPosition.x += uCurva * zz; mvPosition.y -= 0.00016 * zz; gl_Position = projectionMatrix * mvPosition;'); }; mats.push(m); return m; };
  const pintado = M({ vertexColors: true }), aceso = M({ color: '#000', emissive: '#ffd9a0', emissiveIntensity: 1.2 }), freio = M({ color: '#000', emissive: '#ff3b2e', emissiveIntensity: 1.6 });

  const ceu = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: pintura(1024, 512, (g, W, H) => {
    const v = g.createLinearGradient(0, 0, 0, H); for (const [p, c] of [[0, '#16244d'], [0.22, '#3b4d8f'], [0.38, '#a8688f'], [0.46, '#f09468'], [0.505, '#ffd08a'], [0.51, '#d98a6a'], [1, '#d98a6a']]) v.addColorStop(p, c); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const x = W * 0.75, s = g.createRadialGradient(x, H * 0.475, 0, x, H * 0.475, 130); s.addColorStop(0, '#fff6df'); s.addColorStop(0.13, '#ffeab8'); s.addColorStop(0.16, 'rgba(255,214,140,.65)'); s.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = s; g.fillRect(x - 140, 0, 280, H * 0.51);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,${170 + i % 5 * 12},${150 + i % 3 * 20},.13)`; g.beginPath(); g.ellipse((i * 173) % W, H * (0.26 + (i * 37 % 20) / 100), 60 + i % 6 * 22, 3 + i % 4 * 2, 0, 0, 7); g.fill(); } }) }));
  scene.add(ceu);
  // montanhas em duas camadas, longe o bastante para não precisar andar
  for (const [z, alt, c, sem] of [[-400, 64, '#7a4a6e', 5], [-330, 38, '#4d3a62', 11]]) {
    const s = new THREE.Shape(); s.moveTo(-700, -30); for (let x = -700; x <= 700; x += 28) s.lineTo(x, alt * (0.35 + 0.35 * Math.abs(Math.sin(x * 0.013 + sem)) + 0.3 * Math.abs(Math.sin(x * 0.037 + sem * 2)))); s.lineTo(700, -30);
    const o = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c, fog: false })); o.position.z = z; scene.add(o);
  }
  const chao = (w, y, map, n) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(n, FUNDO / 24); map.anisotropy = 8; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, FUNDO + 40, 24, 60).rotateX(-Math.PI / 2), M({ map })); o.position.set(0, y, -FUNDO / 2 + 20); scene.add(o); return map; };
  const grama = chao(700, -0.05, pintura(128, 128, (g, W) => { g.fillStyle = '#51663f'; g.fillRect(0, 0, W, W); for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? 'rgba(40,56,34,.4)' : 'rgba(136,148,84,.3)'; g.fillRect(sorte(i) * W, sorte(i + 5000) * W, 2, 3); } }), 26);
  const pista = chao(15, 0, pintura(256, 512, (g, W, H) => { g.fillStyle = '#4c5260'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(sorte(i) * W, sorte(i + 9000) * H, 1.5, 1.5); } g.fillStyle = 'rgba(20,22,30,.16)'; for (const x of [W / 6, W / 2, W * 5 / 6]) for (const d of [-15, 9]) g.fillRect(x + d, 0, 7, H); g.fillStyle = '#f2efe6'; g.fillRect(9, 0, 6, H); g.fillRect(W - 15, 0, 6, H); g.fillStyle = '#ffd21f'; for (const x of [W / 3, W * 2 / 3]) g.fillRect(x - 3, 0, 6, H * 0.45); }), 1);

  // tudo o que passa ao lado é instância de poucas formas
  const obj = new THREE.Object3D(), faixas = [];
  function faixa(geo, mat, n, posicao) { const o = new THREE.InstancedMesh(geo, mat, n); o.frustumCulled = false; scene.add(o); faixas.push({ o, itens: Array.from({ length: n }, (_, i) => posicao(i)) }); }
  const lado = i => i % 2 ? 1 : -1;
  const cone = (r, h, y, c) => cor(new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), c);
  faixa(junta(cor(new THREE.CylinderGeometry(0.22, 0.32, 2, 6).translate(0, 1, 0), '#4b3324'), cone(2.2, 3.6, 3.2, '#2f4d38'), cone(1.7, 3, 5, '#38593f'), cone(1.1, 2.4, 6.7, '#436848')), pintado, 170, i => ({ x: lado(i) * (12 + sorte(i) * 90), z: sorte(i + 400) * FUNDO, e: 0.7 + sorte(i + 9) * 0.9, r: sorte(i) * 6 }));
  faixa(cor(new THREE.IcosahedronGeometry(1, 0), '#6d6470').deleteAttribute('uv'), pintado, 46, i => ({ x: lado(i) * (10 + sorte(i + 70) * 40), z: sorte(i + 30) * FUNDO, e: 0.4 + sorte(i) * 1.3, r: i }));
  const poste = l => junta(caixa(0.16, 7, 0.16, '#59616d', 8.4 * l, 3.5), caixa(2.4, 0.14, 0.16, '#59616d', 7.3 * l, 7)), luz = l => new THREE.BoxGeometry(0.9, 0.12, 0.34).translate(6.3 * l, 6.88, 0);
  for (const l of [-1, 1]) { const onde = i => ({ x: 0, z: i * FUNDO / 12 + (l + 1) * 9, e: 1, r: 0 }); faixa(poste(l), pintado, 12, onde); faixa(luz(l), aceso, 12, onde); faixa(junta(caixa(0.1, 0.3, 14, '#b9bfc8', 8 * l, 0.75), caixa(0.14, 0.8, 0.14, '#7f8792', 8.05 * l, 0.4, 5), caixa(0.14, 0.8, 0.14, '#7f8792', 8.05 * l, 0.4, -5)), pintado, 30, i => ({ x: 0, z: i * 14, e: 1, r: 0 })); }

  // o corpo do carro é um perfil lateral extrudado, com cabine estreita e rodas
  function carro(c) {
    const p = new THREE.Shape([[-2.2, 0.35], [2.1, 0.35], [2.25, 0.62], [1.9, 0.86], [0.95, 0.98], [-1.95, 1.06], [-2.25, 0.9]].map(a => new THREE.Vector2(...a))), v = new THREE.Shape([[0.9, 0.95], [0.1, 1.46], [-0.95, 1.5], [-1.85, 1.04]].map(a => new THREE.Vector2(...a)));
    const corpo = new THREE.ExtrudeGeometry(p, { depth: 1.7, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 2 }).translate(0, 0, -0.85).rotateY(Math.PI / 2), vidro = new THREE.ExtrudeGeometry(v, { depth: 1.24, bevelSize: 0.05, bevelThickness: 0.12, bevelSegments: 2 }).translate(0, 0, -0.62).rotateY(Math.PI / 2);
    const rodas = [[-0.92, 1.35], [0.92, 1.35], [-0.92, -1.4], [0.92, -1.4]].flatMap(([x, z]) => [cor(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 18).rotateZ(Math.PI / 2).translate(x, 0.38, z), '#15171b'), cor(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10).rotateZ(Math.PI / 2).translate(x, 0.38, z), '#b9bfc8')]);
    return new THREE.Group().add(new THREE.Mesh(junta(cor(corpo, c), cor(vidro, '#141c2b'), caixa(1.6, 0.05, 0.34, '#22262d', 0, 1.3, 2.05), caixa(0.07, 0.24, 0.2, '#22262d', -0.6, 1.17, 2.05), caixa(0.07, 0.24, 0.2, '#22262d', 0.6, 1.17, 2.05), ...rodas), pintado), new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.6, 0.1, 0.06).translate(-0.58, 0.83, 2.35), new THREE.BoxGeometry(0.6, 0.1, 0.06).translate(0.58, 0.83, 2.35)]), freio));
  }
  const meu = carro('#1c62b8'), outros = ['#c9372c', '#e6eaf0', '#ffd21f', '#4a515b'].map((c, i) => { const o = carro(c); o.userData = { z: 90 + i * 100, faixa: [-4.8, 0, 4.8, 0][i] }; scene.add(o); return o; });
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: pintura(64, 64, g => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }) })); sombra.position.y = 0.03; meu.add(sombra);
  scene.add(meu);

  let x = 0, vx = 0, vel = 46, andou = 0, t = 0;
  return {
    camera,
    /** Avança `dt` segundos, com o volante entre -1 e 1, e desenha. */
    quadro(dt, { volante }) {
      if (calmo.matches) dt *= 0.35;
      t += dt; vel += (46 - vel) * Math.min(1, dt * 0.8); motor(vel); andou += vel * dt;
      vx += (volante * 15 - vx) * Math.min(1, dt * 7); x = Math.max(-6, Math.min(6, x + vx * dt));
      curva.value = 0.0007 * Math.sin(andou / 420) + 0.0004 * Math.sin(andou / 170);
      grama.offset.y = pista.offset.y = andou / 24 * FUNDO / (FUNDO + 40) % 1;
      for (const { o, itens } of faixas) { itens.forEach((k, i) => { obj.position.set(k.x, 0, 14 - (((k.z - andou) % FUNDO) + FUNDO) % FUNDO); obj.rotation.y = k.r; obj.scale.setScalar(k.e); obj.updateMatrix(); o.setMatrixAt(i, obj.matrix); }); o.instanceMatrix.needsUpdate = true; }
      for (const o of outros) {
        const u = o.userData; u.z -= (vel - 27) * dt; if (u.z < -20) { u.z = 380; u.faixa = [-4.8, 0, 4.8][Math.floor(Math.random() * 3)]; }
        o.position.set(u.faixa, 0, -u.z);
        if (Math.abs(u.z) < 4.4 && Math.abs(u.faixa - x) < 2) { vel = 14; u.z = u.z > 0 ? 5 : -5; tocar('batida'); } // encostou: perde velocidade
      }
      meu.position.set(x, 0, 0); meu.rotation.set(0, -vx * 0.014, -vx * 0.006);
      camera.position.set(x * 0.72, 3.5, 8.6); camera.lookAt(x * 0.86, 1.3, -9); camera.rotation.z -= vx * 0.0016;
      renderer.render(scene, camera);
    },
  };
}

const RODADA = 45; // segundos
/** Treino de mira: drones saem de um portal, e a mira só anda quando a máquina simulada entrega um quadro. */
function montarArena(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.1, 700), V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog = new THREE.Fog('#28507f', 45, 330); scene.add(camera);
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#33456b', 2.1)); const lua = new THREE.DirectionalLight('#ffffff', 2.6); lua.position.set(26, 40, 34); scene.add(lua);
  const pintado = new THREE.MeshLambertMaterial({ vertexColors: true }), neon = c => new THREE.MeshBasicMaterial({ color: c }), soma = extra => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, ...extra });
  const malha = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); return o; };

  scene.add(malha(new THREE.SphereGeometry(600, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: pintura(2048, 1024, (g, W, H) => {
    const v = g.createLinearGradient(0, 0, 0, H); for (const [p, c] of [[0, '#050a1c'], [0.25, '#0b1a3d'], [0.42, '#1b3f73'], [0.5, '#3a72a8'], [0.56, '#28507f'], [1, '#16305a']]) v.addColorStop(p, c); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + sorte(i) * 0.7})`; const r = 0.5 + sorte(i + 50) * 1.1; g.fillRect(sorte(i + 900) * W, sorte(i + 1800) ** 1.4 * H * 0.44, r, r); }
    const x = W * 0.795, y = H * 0.365, h = g.createRadialGradient(x, y, 30, x, y, 190); h.addColorStop(0, 'rgba(190,220,255,.55)'); h.addColorStop(1, 'rgba(150,200,255,0)'); g.fillStyle = h; g.fillRect(x - 200, y - 200, 400, 400);
    g.fillStyle = '#f3f7ff'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.fillStyle = 'rgba(150,175,210,.35)'; for (const [a, b, r] of [[-10, -8, 9], [12, 6, 7], [-4, 14, 5], [9, -15, 4]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); } }) })));

  // a cidade lá embaixo: um prédio só, repetido com tamanhos diferentes
  const janelas = pintura(64, 128, (g, W, H) => { g.fillStyle = '#122340'; g.fillRect(0, 0, W, H); for (let y = 0; y < 30; y++) for (let x = 0; x < 10; x++) { const r = sorte(x * 31 + y * 7); g.fillStyle = r > 0.8 ? '#ffd98a' : r > 0.68 ? '#8fc9ff' : '#1a3156'; g.fillRect(3 + x * 6, 4 + y * 4.1, 4, 2.4); } });
  const cidade = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: janelas }), 90), obj = new THREE.Object3D(); cidade.frustumCulled = false;
  for (let i = 0; i < 90; i++) { const a = (i / 89 - 0.5) * 3.3, r = 130 + sorte(i) * 130, h = 40 + sorte(i + 20) ** 2 * 95; obj.position.set(Math.sin(a) * r, h / 2 - 42, -Math.cos(a) * r - 20); obj.rotation.y = a * -1 + sorte(i + 3) * 0.5; obj.scale.set(12 + sorte(i + 7) * 14, h, 12 + sorte(i + 11) * 12); obj.updateMatrix(); cidade.setMatrixAt(i, obj.matrix); }
  obj.rotation.set(0, 0, 0); scene.add(cidade);

  // plataforma, arcos e portal
  const piso = pintura(256, 256, (g, W) => { g.fillStyle = '#1b2c49'; g.fillRect(0, 0, W, W); for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(120,170,230,${0.05 + (i % 3) * 0.035})`; g.fillRect((i % 2) * 128 + 3, (i >> 1) * 128 + 3, 122, 122); } g.strokeStyle = '#4b7ab3'; g.lineWidth = 3; g.strokeRect(0, 0, W, W); g.lineWidth = 1; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); });
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping; piso.repeat.set(4, 18); piso.anisotropy = 8;
  scene.add(malha(new THREE.PlaneGeometry(24, 108).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: piso }), 0, 0, -46));
  const arcos = [0, 1, 2, 3, 4].map(i => -10 - i * 18), pecas = [caixa(24.6, 1.4, 108, '#22365a', 0, -0.75, -46)], luzes = [];
  const tira = (w, h, d, x, y, z) => luzes.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const z of arcos) {
    for (const l of [-1, 1]) { pecas.push(caixa(1, 13, 1.4, '#c9d6e6', 12 * l, 6.5, z), caixa(1.5, 1.6, 2, '#2b3f63', 12 * l, 0.8, z), caixa(1.6, 1.3, 1.8, '#2b3f63', 11.8 * l, 12.8, z)); tira(0.12, 10.4, 0.3, 11.44 * l, 6.8, z); }
    pecas.push(caixa(23, 0.9, 1.2, '#c9d6e6', 0, 13.2, z)); tira(20, 0.1, 0.3, 0, 12.7, z);
  }
  for (const l of [-1, 1]) tira(0.16, 0.16, 108, 11.9 * l, 0.06, -46);
  for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (6.4 + sorte(i) * 3), z = -16 - i * 5.6, e = 1.3 + sorte(i + 5) * 0.9; pecas.push(caixa(e, e, e, '#35507c', x, e / 2, z), caixa(e * 1.02, e * 0.16, e * 1.02, '#ffd21f', x, e * 0.62, z)); }
  pecas.push(cor(new THREE.TorusGeometry(6.6, 0.55, 12, 48).translate(0, 7.2, -92), '#dfe7f1'), caixa(5, 1.2, 2.4, '#2b3f63', 0, 0.6, -92));
  scene.add(malha(junta(...pecas), pintado), malha(mergeGeometries(luzes), neon('#8fdcff')), malha(new THREE.TorusGeometry(5.95, 0.16, 8, 48), neon('#ffd21f'), 0, 7.2, -91.6));
  const espiral = malha(new THREE.CircleGeometry(5.9, 40), soma({ opacity: 0.9, map: pintura(256, 256, (g, W) => { g.translate(W / 2, W / 2); for (let k = 0; k < 5; k++) for (let i = 0; i < 90; i++) { const a = k * 1.257 + i * 0.045, r = i * 1.4; g.fillStyle = `rgba(255,${190 + i / 3},${90 + i},${0.32 * (1 - i / 95)})`; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 5 + i * 0.13, 0, 7); g.fill(); } }) }), 0, 7.2, -91.8); scene.add(espiral);

  // drones: corpo, luzes e hélices borradas
  const cantos = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [x * 0.95, z * 0.8]);
  const corpo = junta(cor(new THREE.SphereGeometry(0.62, 18, 12).scale(1, 0.62, 1), '#eef3f9'), cor(new THREE.TorusGeometry(0.6, 0.09, 8, 24).rotateX(Math.PI / 2), '#26324a'), cor(new THREE.CylinderGeometry(0.3, 0.36, 0.2, 14).rotateX(Math.PI / 2).translate(0, 0, 0.52), '#26324a'), caixa(0.08, 0.3, 0.9, '#26324a', -0.34, -0.45), caixa(0.08, 0.3, 0.9, '#26324a', 0.34, -0.45), ...cantos.flatMap(([x, z]) => [cor(new THREE.BoxGeometry(1.24, 0.1, 0.16).rotateY(-Math.atan2(z, x)).translate(x / 2, 0.08, z / 2), '#aab8cb'), cor(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10).translate(x, 0.14, z), '#26324a')]));
  const olho = mergeGeometries([new THREE.SphereGeometry(0.21, 12, 10).translate(0, 0, 0.62), ...cantos.map(([x, z]) => new THREE.SphereGeometry(0.075, 8, 6).translate(x, -0.05, z))]), helices = mergeGeometries(cantos.map(([x, z]) => new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2).translate(x, 0.31, z)));
  const vidroHelice = new THREE.MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  const TIPO = { comum: { mat: neon('#ff5a3c'), e: 1.6, vale: 100, vel: 1 }, ouro: { mat: neon('#ffd21f'), e: 1.1, vale: 250, vel: 1.6 } };
  const drones = Array.from({ length: 7 }, () => { const o = new THREE.Group().add(new THREE.Mesh(corpo, pintado), new THREE.Mesh(olho, TIPO.comum.mat), new THREE.Mesh(helices, vidroHelice)); o.visible = false; scene.add(o); return o; });

  // arma, mira e efeitos
  const tubo = (r, l, c, y, z, n = 14) => cor(new THREE.CylinderGeometry(r, r, l, n).rotateX(Math.PI / 2).translate(0, y, z), c), perfil = new THREE.Shape([[-0.34, 0.09], [0.3, 0.09], [0.36, 0.03], [0.36, -0.05], [0.05, -0.08], [-0.02, -0.3], [-0.17, -0.3], [-0.12, -0.08], [-0.34, -0.06]].map(p => new THREE.Vector2(...p)));
  const arma = new THREE.Group().add(malha(junta(cor(new THREE.ExtrudeGeometry(perfil, { depth: 0.07, bevelSize: 0.018, bevelThickness: 0.022, bevelSegments: 2 }).translate(0, 0, -0.035).rotateY(Math.PI / 2), '#e6edf6'), tubo(0.045, 0.62, '#26324a', 0.02, -0.55), tubo(0.062, 0.09, '#aab8cb', 0.02, -0.84), tubo(0.062, 0.05, '#aab8cb', 0.02, -0.5), caixa(0.045, 0.045, 0.5, '#26324a', 0, 0.125, -0.02), tubo(0.034, 0.2, '#1c62b8', 0.18, 0.02), caixa(0.125, 0.05, 0.3, '#1c62b8', 0, 0.045, 0.1)), pintado), malha(mergeGeometries([new THREE.BoxGeometry(0.122, 0.014, 0.42).translate(0, -0.005, -0.08), new THREE.TorusGeometry(0.052, 0.008, 6, 20).translate(0, 0.02, -0.68), new THREE.TorusGeometry(0.052, 0.008, 6, 20).translate(0, 0.02, -0.6)]), neon('#ffd21f'))); arma.scale.setScalar(0.6); camera.add(arma);
  const traco = (w, h, x, y) => new THREE.PlaneGeometry(w, h).translate(x, y, 0), mira = malha(mergeGeometries([traco(0.03, 0.004, 0.032, 0), traco(0.03, 0.004, -0.032, 0), traco(0.004, 0.03, 0, 0.032), traco(0.004, 0.03, 0, -0.032), traco(0.006, 0.006, 0, 0)]), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, fog: false, transparent: true })); mira.renderOrder = 9; camera.add(mira);
  const brilho = pintura(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.3, 'rgba(255,225,150,.8)'); r.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const clarao = malha(new THREE.PlaneGeometry(0.5, 0.5), soma({ map: brilho, opacity: 0 }), 0, 0.02, -0.95), raio = malha(new THREE.CylinderGeometry(0.05, 0.012, 1, 6).rotateX(Math.PI / 2), soma({ color: '#ffe28a', opacity: 0 })), estouro = malha(new THREE.PlaneGeometry(7, 7), soma({ map: brilho, opacity: 0 })); arma.add(clarao); scene.add(raio, estouro);
  const cacos = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.2), neon('#ffd9a0'), 72), voando = Array.from({ length: 72 }, () => ({ p: V(0, -99, 0), v: V(0, 0, 0), t: 0 })); cacos.frustumCulled = false; scene.add(cacos); let proximo = 0;

  const estado = { fase: 'espera', tempo: RODADA, pontos: 0, tiros: 0, acertos: 0, seguidos: 0 }, laser = new THREE.Raycaster(), boca = V(), perto = V(), giro = new THREE.Matrix4(), cima = V(0, 1, 0);
  let t = 0, falta = 0, coice = 0;
  function nascer() {
    const o = drones.find(d => !d.visible); if (!o) return;
    const ouro = Math.random() < 0.18, k = TIPO[ouro ? 'ouro' : 'comum']; o.visible = true; o.children[1].material = k.mat; o.scale.setScalar(k.e);
    o.userData = { k, t: 0, dura: (6.5 + Math.random() * 2.5) / k.vel, x: (Math.random() - 0.5) * 13, y: 4 + Math.random() * 6, a: 1.5 + Math.random() * 2.5, w: (0.9 + Math.random() * 0.9) * k.vel, f: Math.random() * 6 };
  }
  function atirar(x, y) {
    laser.setFromCamera({ x, y }, camera); coice = 1; tocar('tiro'); clarao.material.opacity = raio.material.opacity = 1;
    let alvo = null, dist = Infinity;
    for (const d of drones) { if (!d.visible) continue; const z = d.position.distanceTo(camera.position); if (z < dist && laser.ray.distanceToPoint(d.position) < Math.max(1.15 * d.scale.x, z * 0.022)) { alvo = d; dist = z; } }
    laser.ray.at(alvo ? dist : 120, perto); clarao.getWorldPosition(boca); raio.position.copy(boca).lerp(perto, 0.5); raio.scale.z = boca.distanceTo(perto); raio.lookAt(perto);
    if (estado.fase !== 'valendo') return;
    estado.tiros++; if (!alvo) { estado.seguidos = 0; return; }
    estado.acertos++; estado.pontos += Math.round(alvo.userData.k.vale * (1 + Math.min(estado.seguidos++, 10) / 10)); alvo.visible = false; tocar('acerto', 0.04);
    estouro.position.copy(alvo.position); estouro.material.opacity = 1;
    for (let i = 0; i < 18; i++) { const c = voando[proximo = (proximo + 1) % 72]; c.p.copy(alvo.position); c.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(20); c.t = 1; }
  }
  return {
    camera, estado,
    comecar() { Object.assign(estado, { fase: 'valendo', tempo: RODADA, pontos: 0, tiros: 0, acertos: 0, seguidos: 0 }); falta = 0; for (const d of drones) d.visible = false; },
    /** Avança `dt` segundos, com a mira entre -1 e 1 e os tiros dados desde o quadro anterior, e desenha. */
    quadro(dt, { mira: m, tiros }) {
      t += dt;
      if (estado.fase === 'valendo' && (estado.tempo -= dt) <= 0) { estado.tempo = 0; estado.fase = 'fim'; }
      if (estado.fase !== 'fim' && (falta -= dt) <= 0) { nascer(); falta = estado.fase === 'espera' ? 2 : 0.55 + 0.75 * estado.tempo / RODADA; }
      for (const d of drones) {
        if (!d.visible) continue;
        const u = d.userData, k = Math.min(1, (u.t += dt) / u.dura), vem = 1 - (1 - k) ** 1.7, foge = Math.max(0, u.t - u.dura), x0 = d.position.x;
        d.position.set(u.x * Math.min(1, k * 3) + u.a * Math.sin(u.t * u.w + u.f) * Math.min(1, k * 4), 7.2 + (u.y - 7.2) * Math.min(1, k * 3) + 0.8 * Math.sin(u.t * u.w * 1.7) + foge * foge * 30, -91 + 73 * vem);
        d.rotation.z = Math.max(-0.5, Math.min(0.5, (x0 - d.position.x) / dt * 0.05)); d.rotation.x = 0.12;
        if (foge > 1) { d.visible = false; if (estado.fase === 'valendo') estado.seguidos = 0; }
      }
      const calma = calmo.matches ? 0 : 1, meia = Math.tan(camera.fov * Math.PI / 360);
      camera.position.set(0, 4.2 + calma * 0.05 * Math.sin(t * 1.3), 2); camera.rotation.set(0.04 + m.y * 0.06, -m.x * 0.1, 0, 'YXZ'); camera.updateMatrixWorld();
      coice *= Math.exp(-dt * 11);
      mira.position.set(m.x * meia * camera.aspect, m.y * meia, -1); mira.scale.setScalar(1 + coice * 0.5);
      arma.position.set(Math.min(0.42, meia * camera.aspect * 0.55), -0.33, -0.72 + coice * 0.07 * calma);
      arma.quaternion.setFromRotationMatrix(giro.lookAt(arma.position, perto.set(m.x * meia * camera.aspect, m.y * meia + coice * 0.05 * calma, -1).multiplyScalar(9), cima));
      for (const p of tiros) atirar(p.x, p.y);
      const apaga = Math.exp(-dt * 16); for (const o of [clarao, raio, estouro]) { o.visible = o.material.opacity > 0.02; } renderizar();
      clarao.material.opacity *= apaga; raio.material.opacity *= apaga; estouro.material.opacity *= Math.exp(-dt * 7); espiral.rotation.z -= dt * 0.9;
      voando.forEach((c, i) => { c.t = Math.max(0, c.t - dt * 1.3); c.v.y -= 16 * dt; c.p.addScaledVector(c.v, dt); obj.position.copy(c.p); obj.rotation.set(c.t * 9, i, c.t * 6); obj.scale.setScalar(c.t); obj.updateMatrix(); cacos.setMatrixAt(i, obj.matrix); }); cacos.instanceMatrix.needsUpdate = true;
    },
  };
  function renderizar() { estouro.lookAt(camera.position); renderer.render(scene, camera); }
}

export function criarPartida(canvas) {
  let renderer = null, m = null, vez = 0, volante = 0, tela = 60, q = null, tiros = [];
  const teclas = new Set(), mundos = {}, mira = { x: 0, y: 0 }, rodadas = [], num = n => Math.round(n).toLocaleString('pt-BR');
  const arena = () => $('aj-jogo').value === 'arena', mundo = () => mundos[$('aj-jogo').value] ??= (arena() ? montarArena : montarEstrada)(renderer);
  $('aj-jogo').innerHTML = Object.entries(JOGOS).map(([id, j]) => `<option value="${id}">${j.nome}</option>`).join('');
  $('aj-tela').innerHTML = Object.keys(TELAS).map(t => `<option>${t}</option>`).join('');

  function ajustar() {
    const t = $('aj-tela').value, limite = +$('aj-limite').value; q = quadros(m, JOGOS[$('aj-jogo').value], TELAS[t]);
    const fps = Math.min(q.fps, limite), { camera } = mundo();
    q.alvo = Math.max(1, fps);
    $('qps').textContent = `${num(fps)} fps`;
    $('placar-texto').textContent = `Um quadro a cada ${(1000 / fps).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ms. Placa de vídeo a ${num(q.uso * fps / q.fps * 100)}%. ${limite < q.fps ? 'Quem segura é o limite que você escolheu.' : `Quem segura é ${q.limite === 'processador' ? 'o processador' : 'a ' + q.limite}.`}`;
    $('aj-nota').textContent = (arena() ? 'Aponte e clique, ou toque no drone. No teclado, setas e espaço. Jogue uma rodada, mude o limite para 30 e jogue outra: a mira atrasa e os drones pulam.' : 'Dirija com as setas ou arrastando.') + ` O ritmo é estimado com as suas peças.${fps > tela * 1.05 ? ` A sua tela mostra ${num(tela)} quadros por segundo, então acima disso não dá para ver diferença aqui.` : ''}`;
    canvas.setAttribute('aria-label', arena() ? 'Treino de mira: drones saem de um portal em uma arena à noite. Aponte com o mouse ou as setas e atire com um clique ou a barra de espaço.' : 'Um carro em uma estrada ao entardecer. Use as setas ou arraste para dirigir.');
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * PONTOS[t]); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 74 : 58; camera.updateProjectionMatrix();
  }
  /** Placar do treino e o convite para começar, por cima da cena. */
  function painel() {
    const e = arena() && mundo().estado, fim = e?.fase === 'fim';
    $('mira-placar').hidden = e?.fase !== 'valendo'; $('mira-capa').hidden = !e || e.fase === 'valendo'; canvas.style.cursor = e?.fase === 'valendo' ? 'none' : '';
    if (!e) return;
    $('mira-tempo').textContent = Math.ceil(e.tempo); $('mira-pontos').textContent = num(e.pontos); $('mira-seguidos').textContent = e.seguidos;
    if (fim && !e.contada) { e.contada = true; tocar('vitoria'); rodadas.unshift({ fps: num(q.alvo), pontos: num(e.pontos), acerto: num(e.tiros ? e.acertos / e.tiros * 100 : 0) }); rodadas.length = Math.min(rodadas.length, 4); $('mira-texto').innerHTML = rodadas.map(r => `<span><b>${r.pontos} pontos</b> a ${r.fps} fps, ${r.acerto}% de acerto</span>`).join(''); }
    $('mira-titulo').textContent = fim ? 'Fim da rodada' : 'Treino de mira'; $('mira-jogar').textContent = fim ? 'Jogar de novo' : 'Começar';
    if (!rodadas.length) $('mira-texto').textContent = `Acerte os drones antes que fujam. São ${RODADA} segundos. Os dourados são menores, mais rápidos e valem mais.`;
  }
  $('mira-jogar').onclick = () => { mundo().comecar(); mundo().estado.contada = false; tiros = []; painel(); canvas.focus({ preventScroll: true }); };
  for (const id of ['aj-jogo', 'aj-tela', 'aj-limite']) $(id).onchange = () => { teclas.clear(); tiros = []; motor(0); if (id === 'aj-jogo' && arena()) mundo().estado.fase = 'espera'; ajustar(); painel(); };
  new ResizeObserver(() => { if (m) ajustar(); }).observe(canvas);
  const DIRECAO = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1] };
  addEventListener('keydown', e => {
    if (!m || /SELECT|BUTTON/.test(e.target.tagName)) return;
    if (DIRECAO[e.key]) teclas.add(e.key); else if (e.key === ' ' && arena()) { if (!e.repeat) tiros.push({ ...mira }); } else return;
    e.preventDefault();
  });
  addEventListener('keyup', e => teclas.delete(e.key));
  const apontar = e => { const r = canvas.getBoundingClientRect(); mira.x = (e.clientX - r.left) / r.width * 2 - 1; mira.y = 1 - (e.clientY - r.top) / r.height * 2; };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); canvas.dataset.x = e.clientX; if (arena()) { apontar(e); tiros.push({ ...mira }); } });
  canvas.addEventListener('pointermove', e => { if (arena()) apontar(e); else if (e.buttons) volante = Math.max(-1, Math.min(1, (e.clientX - canvas.dataset.x) / 90)); });
  for (const f of ['pointerup', 'pointercancel']) canvas.addEventListener(f, () => { volante = 0; });

  return {
    abrir(maquina, resolucao) {
      m = maquina;
      if (!renderer) { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.toneMapping = THREE.NeutralToneMapping; }
      $('aj-tela').value = resolucao ?? '1080p'; ajustar(); painel(); canvas.focus({ preventScroll: true });
      const minha = ++vez; let antes = 0, sobra = 0, n = 0, t0 = 0;
      const passo = agora => {
        if (minha !== vez) return;
        requestAnimationFrame(passo);
        if (!t0) { t0 = antes = agora; return; }
        if (++n === 40) { const hz = n * 1000 / (agora - t0); tela = [60, 75, 90, 120, 144, 165, 240].reduce((a, b) => Math.abs(b - hz) < Math.abs(a - hz) ? b : a); ajustar(); }
        // só desenha quando a máquina simulada teria um quadro pronto
        sobra += agora - antes; antes = agora;
        const intervalo = 1000 / q.alvo;
        if (sobra < intervalo - 1) return;
        const dt = Math.min(0.12, Math.max(intervalo, sobra - sobra % intervalo) / 1000); sobra = Math.min(sobra % intervalo, intervalo);
        const [dx, dy] = [0, 1].map(i => Math.sign([...teclas].reduce((a, k) => a + DIRECAO[k][i], 0)));
        if (arena()) for (const [k, d] of [['x', dx], ['y', dy]]) mira[k] = Math.max(-1, Math.min(1, mira[k] + d * dt * 1.1));
        mundo().quadro(dt, { volante: dx || volante, mira, tiros }); tiros = [];
        if (arena()) painel();
      };
      requestAnimationFrame(passo);
    },
    fechar() { vez++; m = null; motor(0); teclas.clear(); tiros = []; volante = 0; if (mundos.arena) mundos.arena.estado.fase = 'espera'; },
  };
}
