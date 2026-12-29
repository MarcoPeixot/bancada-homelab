// A cena 3D: câmera, luzes, encaixe das peças, cabos e a luz da máquina ligada.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { slotPara } from '../regras/montagem.js';
import { peca } from '../regras/pecas.js';
import { tocar, ventilar } from '../som.js';
import { cabo, medida, rota } from './cabos.js';
import { fundir, vetor } from './formas.js';
import { gabinete } from './gabinetes.js';
import { acender } from './materiais.js';
import { oficina } from './oficina.js';
import { criarQualidade } from './qualidade.js';
import { descartar, modelo, rack } from './racks.js';
import { criarRede } from './rede.js';

/**
 * Sombra de contato (GTAO): escurece de leve cantos e encostos. Os vidros e halos ficam de fora,
 * senão fariam sombra.
 */
async function contato(renderer, scene, camera) {
  const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all(
    ['EffectComposer', 'RenderPass', 'GTAOPass', 'OutputPass'].map(
      n => import(`three/addons/postprocessing/${n}.js`),
    ),
  );
  const c = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
  );
  const ao = new GTAOPass(scene, camera, 1, 1);
  const some = ao._overrideVisibility.bind(ao);
  ao._overrideVisibility = () => {
    some();
    scene.traverse(o => {
      if (o.isMesh && o.visible && o.material.transparent) {
        o.visible = false;
        ao._visibilityCache.push(o);
      }
    });
  };
  ao.updateGtaoMaterial({
    radius: 0.32,
    distanceExponent: 1.4,
    thickness: 0.6,
    scale: 1.25,
    samples: 12,
    screenSpaceRadius: false,
  });
  ao.updatePdMaterial({ radius: 6, samples: 12, rings: 2, lumaPhi: 10, depthPhi: 2, normalPhi: 3 });
  ao.blendIntensity = 0.85;
  c.addPass(new RenderPass(scene, camera));
  c.addPass(ao);
  c.addPass(new OutputPass());
  return c;
}

const ANCORA = {
  placa: vetor(-0.85, 0.45, 0),
  cpu: vetor(-0.95, 1.05, 0.085),
  cooler: vetor(-0.95, 1.05, 0.15),
  ram: vetor(-0.14, 1.05, 0.08),
  m2: vetor(-0.95, 0.36, 0.05),
  sata: vetor(1.42, -0.35, -0.08),
  gpu1: vetor(-2.05, 0.1, 0.07),
  gpu2: vetor(-2.05, -0.6, 0.07),
  rede: vetor(-2.05, -0.41, 0.07),
  gaveta1: vetor(1.11, -1.57, 1.7),
  gaveta2: vetor(1.11, -1.985, 1.7),
  fonte: vetor(-1.42, -1.79, 0.98),
};

// Área acesa de cada encaixe: tamanho e centro em relação à âncora.
const AREA = {
  placa: [2.5, 3.1, 0.14],
  cpu: [0.6, 0.6, 0.18],
  cooler: [1.15, 1.2, 0.7, 0, 0, 0.35],
  ram: [0.5, 1.45, 0.45, 0.06, 0, 0.22],
  m2: [0.95, 0.32, 0.16],
  sata: [1.08, 1.52, 0.34, 0, 0, 0.16],
  rede: [1.3, 0.24, 1.1, 0.62, -0.04, 0.55],
  gpu1: [2.9, 0.5, 1.3, 1.45, -0.2, 0.72],
  gpu2: [2.9, 0.5, 1.3, 1.45, -0.2, 0.72],
  fonte: [1.6, 0.92, 1.6],
  gaveta1: [1.64, 0.38, 1.2, 0, 0, -0.5],
  gaveta2: [1.64, 0.38, 1.2, 0, 0, -0.5],
};

// No mini PC a placa fica deitada, então os encaixes são outros. Os nomes são os mesmos.
const NOBREAK = vetor(2.85, -2.45, 0.5);
const AREA_NOBREAK = [1, 1.65, 2.4, 0, 0.8, 0];
const RACK = vetor(-4, -2.45, 0.3);
const AREA_RACK = [2.4, 3.5, 1.9, 0, 1.72, 0];

const ANCORA_MINI = {
  rack: vetor(-3.7, 0.7, 0),
  nobreak: vetor(-1.75, 0.25, 0),
  ram: vetor(0.47, 0.51, 0.06),
  m2: vetor(-0.42, 0.7, 0.07),
  sata: vetor(0.5, -0.32, 0.06),
};

const FONTE_ALTA = vetor(-1.42, -1.04, 0.98);

const AREA_MINI = {
  rack: [2.4, 1.9, 3.5, 0, 0, 1.72],
  nobreak: [1, 2.4, 1.65, 0, 0, 0.8],
  ram: [0.74, 0.64, 0.14, 0, 0, 0.05],
  m2: [0.88, 0.26, 0.1],
  sata: [0.76, 1.04, 0.16, 0, 0, 0.05],
};

// Onde cada máquina pousa na mesa e quanto a câmera precisa abrir: metade da altura e da largura
// que devem caber.
// o que fica na mesa, ao lado da máquina
const FORA = { nobreak: [NOBREAK, AREA_NOBREAK], rack: [RACK, AREA_RACK] };

const POUSO = {
  torre: {
    y: 0,
    z: 0,
    mira: vetor(0, -0.15, 0.6),
    cabe: [2.85, 3],
    escala: 1,
    dir: vetor(-0.24, 0.24, 1),
    polar: [0.85, 1.72],
  },
  compacta: {
    y: -0.75,
    z: 0,
    mira: vetor(0, -0.5, 0.6),
    cabe: [2.5, 2.9],
    escala: 1,
    dir: vetor(-0.24, 0.26, 1),
    polar: [0.85, 1.72],
  },
  mini: {
    y: -2.45,
    z: 1.1,
    mira: vetor(0.35, -2.3, 1.1),
    cabe: [1.5, 1.95],
    escala: 0.4,
    dir: vetor(-0.22, 0.95, 1),
    polar: [0.2, 1.42],
  },
  rede: {
    mira: vetor(-0.12, -1.05, 0.6),
    cabe: [1.85, 1.95],
    escala: 1,
    dir: vetor(-0.3, 0.2, 1),
    polar: [0.85, 1.6],
  },
  mac: {
    y: -2.485,
    z: 1.5,
    mira: vetor(0, -1.95, 1.2),
    cabe: [1.35, 1.7],
    escala: 0.4,
    dir: vetor(-0.32, 0.36, 1),
    polar: [0.5, 1.5],
  },
};

const tipoDe = g => (g.mac ? 'mac' : g.mini ? 'mini' : g.micro ? 'compacta' : 'torre');

// sem gavetas, o disco com cabo vai sempre no mesmo lugar
const lugar = (slot, p, gavetas) =>
  p.tipo !== 'disco'
    ? slot
    : p.m2
      ? 'm2'
      : !gavetas
        ? 'sata'
        : { disco: 'sata', disco2: 'gaveta1', disco3: 'gaveta2' }[slot];

/** Estúdio com caixas de luz, só para os reflexos: é filmado uma vez e vira o ambiente. */
function estudio() {
  const s = new THREE.Scene();
  const luz = (cor, forca, w, h, x, y, z) => {
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cor).multiplyScalar(forca),
        side: THREE.DoubleSide,
      }),
    );
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0);
    s.add(o);
  };
  s.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(20, 24, 16),
      new THREE.MeshBasicMaterial({ color: '#4a5a6c', side: THREE.BackSide }),
    ),
  );
  luz('#fff4e2', 9, 9, 5, -3, 10, 5);
  luz('#ffffff', 5, 3, 10, -12, 2, 5);
  luz('#cfe4ff', 5, 2.4, 11, 12, 2, 3);
  luz('#ffffff', 2.2, 12, 2, 0, 3, 14);
  luz('#6b625c', 1, 20, 20, 0, -9, 0);
  luz('#f3f7ff', 2.6, 16, 6, 0, 7, -12);
  return s;
}

const calmo = matchMedia('(prefers-reduced-motion: reduce)');

export function criarCena(canvas, { aoEncaixar, aoTocarPeca }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  // Pontos por ponto da tela, do desenho mais bonito ao mais leve. Com mouse, o primeiro nível tem
  // também a sombra de contato, que sai antes; no celular ela pesa mais do que aparece.
  const comSombra = matchMedia('(pointer: fine)').matches;
  const cheia = Math.min(devicePixelRatio, 2);
  const NITIDEZ = comSombra ? [cheia, cheia] : [cheia];
  while (NITIDEZ.at(-1) > 0.8) NITIDEZ.push(Math.max(0.75, NITIDEZ.at(-1) * 0.8));
  const qualidade = criarQualidade(NITIDEZ.length - 1);
  let nivel = 0;
  let distancia = 1;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // só recalcula quando uma peça se mexe

  const scene = new THREE.Scene();
  const refletir = () => {
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(estudio(), 0.03).texture;
  };
  refletir();
  scene.environmentIntensity = 1;
  const sol = new THREE.DirectionalLight('#fff1dc', 2.7);
  sol.position.set(-3.5, 6.5, 8);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 5;
  sol.shadow.intensity = 0.72;
  Object.assign(sol.shadow.camera, {
    left: -5.5,
    right: 5.5,
    top: 5,
    bottom: -5,
    near: 2,
    far: 20,
  });
  // a de frente entra no gabinete aberto; sem ela o fundo da bandeja some
  const contra = new THREE.DirectionalLight('#b9d6f5', 0.9);
  const frente = new THREE.DirectionalLight('#eaf3ff', 0.9);
  contra.position.set(6, 2, -3);
  frente.position.set(2, 1.5, 10);
  const interna = new THREE.PointLight('#7cc8ff', 0, 7);
  interna.position.set(1.3, 0.6, 1.5);
  const sala = oficina();
  // maq: a máquina inteira, que muda de lugar e de posição conforme o tipo
  const maq = new THREE.Group();
  let chassi = null;
  let camadas = [];
  let pouso = POUSO.torre;
  let idChassi = '';
  let aberto = 0;
  let dentro = false;
  let rede = null;
  let armarios = null; // o data center só é feito se alguém entrar na trilha de nuvem
  maq.add(interna);
  scene.add(sol, sol.target, contra, frente, maq, sala);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
  const controles = new OrbitControls(camera, canvas);
  Object.assign(controles, {
    enablePan: false,
    enableDamping: !calmo.matches,
    dampingFactor: 0.09,
    minPolarAngle: 0.85,
    maxPolarAngle: 1.72,
    minAzimuthAngle: -1.35,
    maxAzimuthAngle: 1.35,
    rotateSpeed: 0.7,
  });
  controles.target.copy(POUSO.torre.mira);

  let efeitos = null;
  const pecas = {}; // slot → objeto montado
  const saindo = new Set();
  const cabos = new THREE.Group();
  maq.add(cabos);
  // como a mão segura o plugue antes de alinhar
  const TORTO = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, -0.4, 0.12));
  let mao = null;
  let fio = null;
  let perto = null;
  let ligados = [];
  let montagem = {};
  let vitrine = true;
  let nuvem = false;
  let rgb = false;
  let ligada = false;
  let noAr = false;
  let soprando = '';
  let forca = 1;
  let giro = 0;
  let sujo = true;
  let assentar = true;
  let tremor = 0;

  const marca = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({
      color: '#ffd21f',
      transparent: true,
      opacity: 0.3,
      depthTest: false,
    }),
  );
  marca.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(marca.geometry),
      new THREE.LineBasicMaterial({ color: '#ffd21f', depthTest: false }),
    ),
  );
  marca.visible = false;
  marca.renderOrder = 9;
  marca.children[0].renderOrder = 10;
  maq.add(marca);

  const ancora = l =>
    FORA[l] && pouso !== POUSO.mini
      ? FORA[l][0].clone().setY(pouso === POUSO.compacta ? -1.7 : -2.45)
      : pouso === POUSO.mini
        ? ANCORA_MINI[l]
        : pouso === POUSO.compacta && l === 'fonte'
          ? FONTE_ALTA
          : ANCORA[l];
  const area = l =>
    FORA[l] && pouso !== POUSO.mini ? FORA[l][1] : pouso === POUSO.mini ? AREA_MINI[l] : AREA[l];
  const naSala = p => maq.localToWorld(p.clone());
  const onde = (slot, p) => lugar(slot, p, pouso === POUSO.torre);
  const pairar = l =>
    ancora(l)
      .clone()
      .add(vetor(0, 0, 2.1 * pouso.escala));
  /** Põe na mesa o gabinete desta montagem. */
  function trocarChassi(g) {
    if (g.id === idChassi) return;
    const antes = pouso;
    idChassi = g.id;
    pouso = POUSO[tipoDe(g)];
    if (chassi) {
      descartar(chassi);
      camadas.forEach(c => descartar(c.obj));
    }
    const novo = gabinete(g);
    chassi = novo.base;
    camadas = novo.camadas.map(c => ({
      ...c,
      casa: c.obj.position.clone(),
      abre: vetor(...c.abre),
    }));
    camadas.fechado = novo.fechado;
    maq.position.set(0, pouso.y, pouso.z);
    maq.rotation.x = pouso === POUSO.mini ? -Math.PI / 2 : 0;
    maq.add(chassi, ...camadas.map(c => c.obj));
    maq.updateMatrixWorld(true);
    for (const c of camadas) {
      c.obj.traverse(o => {
        if (o.isMesh && o.material.transparent) o.castShadow = false;
      });
    }
    aberto = novo.fechado ? 0 : 1;
    abrir(aberto);
    // sombra mais fina em volta das máquinas pequenas
    const k = pouso.escala < 1 ? 3 : 5.5;
    Object.assign(sol.shadow.camera, { left: -k, right: k, top: k, bottom: -k });
    sol.shadow.camera.updateProjectionMatrix();
    sol.target.position.copy(pouso.escala < 1 ? pouso.mira : vetor(0, 0, 0));
    sol.position.copy(sol.target.position).add(vetor(-3.5, 6.5, 8));
    if (antes !== pouso) {
      for (const l of Object.keys(FORA)) {
        if (pecas[l]) {
          descartar(pecas[l]);
          delete pecas[l];
        }
      }
      /* a mesa muda de eixo: o que fica nela é refeito em pé */ seco = true;
      mirarCentro();
      enquadrar(true);
    }
    assentar = true;
    sujo = true;
    renderer.shadowMap.needsUpdate = true;
  }
  function abrir(t) {
    for (const c of camadas) {
      c.obj.position.copy(c.casa).addScaledVector(c.abre, t);
      c.obj.visible = !c.some || t < 0.93;
    }
  }
  // com o rack ao lado, a câmera recua e mira entre os dois
  const comRack = () => !!montagem.rack && !nuvem && !vitrine;
  const centro = () => {
    const c = cenario().mira.clone();
    if (comRack()) c.add(pouso === POUSO.mini ? vetor(-1.6, 0.8, -0.3) : vetor(-1.45, 0, 0));
    return c;
  };
  const cenario = () => (nuvem === 'rede' ? POUSO.rede : nuvem ? POUSO.torre : pouso);
  function mirarCentro() {
    const p = cenario();
    controles.target.copy(centro());
    [controles.minPolarAngle, controles.maxPolarAngle] = p.polar;
  }
  function criar(p, l) {
    const o = modelo(p, l.startsWith('gaveta'));
    o.userData.id = p.id;
    o.userData.alvo = ancora(l).clone();
    o.position.copy(pairar(l));
    if (FORA[l] && pouso === POUSO.mini) o.rotation.x = Math.PI / 2;
    maq.add(o);
    return o;
  }
  // abriu a página, mudou de tela ou de máquina: as peças antigas somem na hora, sem voar
  let seco = true;
  function sair(o) {
    if (seco) return descartar(o);
    o.userData.alvo = o.position.clone().add(vetor(0, 0.4, 3.2).multiplyScalar(pouso.escala));
    saindo.add(o);
  }

  function sincronizar(m, ids) {
    trocarChassi(m.gabinete ?? peca('gtorre'));
    for (const [slot, o] of Object.entries(pecas)) {
      if (m[slot]?.id !== o.userData.id) {
        sair(o);
        delete pecas[slot];
      }
    }
    for (const [slot, p] of Object.entries(m)) {
      if (pecas[slot] || p.fixo || p.tipo === 'gabinete') continue;
      const l = onde(slot, p);
      if (mao?.obj.userData.id === p.id) {
        pecas[slot] = mao.obj;
        mao = null;
        marca.visible = false;
      } else {
        pecas[slot] = criar(p, l);
      }
      pecas[slot].userData.alvo = ancora(l).clone();
      pecas[slot].userData.slot = slot;
    }
    if (m !== montagem) [...cabos.children].forEach(descartar);
    if (seco) {
      seco = false;
      for (const o of Object.values(pecas)) o.position.copy(o.userData.alvo);
    }
    const largo = Object.keys(FORA).some(l => !!m[l] !== !!montagem[l]);
    montagem = m;
    ligados = ids;
    assentar = true;
    sujo = true;
    if (largo) enquadrar();
  }

  const caminho = id =>
    rota(
      id,
      montagem,
      slot => ancora(onde(slot, montagem[slot])),
      slot => (slot ? onde(slot, montagem[slot]).startsWith('gaveta') : pouso === POUSO.torre),
      pouso === POUSO.torre ? -2.28 : -1.53,
    );
  function passarCabos() {
    [...cabos.children].forEach(descartar);
    const postos = ligados.filter(id => id !== fio?.id).map(id => cabo(caminho(id)));
    if (postos.length) cabos.add(fundir(new THREE.Group().add(...postos)));
  }
  const suave = t => t * t * (3 - 2 * t);
  const afastado = d => fio.r.b.p.clone().addScaledVector(fio.r.b.eixo, d);
  function esticar() {
    if (fio.obj) descartar(fio.obj);
    maq.add((fio.obj = cabo(fio.r, { p: fio.p, q: fio.q, t: suave(Math.min(1, fio.t / 0.85)) })));
  }
  /**
   * Leva o plugue: na mão ele segue o cursor e se endireita perto da tomada; preso, alinha na
   * frente dela e entra reto até o fim.
   */
  function levar(dt, k) {
    const { b } = fio.r;
    const longe = 0.24;
    if (!fio.preso) {
      if (fio.obj && fio.p.distanceTo(fio.alvo) < 0.002) return false;
      fio.p.lerp(fio.alvo, k);
      fio.q
        .copy(b.q)
        .multiply(TORTO)
        .slerp(b.q, THREE.MathUtils.clamp(1.4 - fio.p.distanceTo(afastado(longe)) / 0.5, 0, 1));
    } else {
      fio.t = calmo.matches ? 1 : Math.min(1, fio.t + dt * 1.15);
      const ate = suave(Math.min(1, fio.t / 0.42));
      const entra = Math.max(0, (fio.t - 0.42) / 0.43);
      if (entra < 1) {
        fio.p
          .lerpVectors(fio.de, afastado(longe), ate)
          .addScaledVector(b.eixo, -longe * entra ** 2);
        fio.q.copy(fio.deQ).slerp(b.q, ate);
      } else {
        fio.p.copy(b.p);
        fio.q.copy(b.q);
        if (!fio.clique) {
          fio.clique = true;
          tocar('cabo');
          acenderMarca('#ffffff');
          tremor = 0.35;
        }
      }
    }
    esticar();
    if (fio.t === 1) {
      descartar(fio.obj);
      fio = null;
      assentar = true;
      afastar();
    }
    return true;
  }
  /** A câmera chega perto do conector e, um instante depois de encaixar, volta para onde estava. */
  function chegar(b) {
    const v = camera.position.clone().sub(controles.target);
    perto = {
      ...(perto ?? { volta: v }),
      vai: true,
      ate: 0,
      dist: distancia * (0.3 + 0.3 * medida(b.tipo)[0]),
      // de onde olhar: as gavetas ligam pela esquerda, o teto taparia o alto da placa, e a placa de
      // vídeo taparia o botão
      dir:
        b.eixo.x < -0.5
          ? vetor(-0.78, 0.3, 0.8).normalize()
          : b.p.y > 1.7
            ? vetor(0.2, 0.02, 1).normalize()
            : b.tipo === 'botao'
              ? vetor(0.5, -0.09, 1).normalize()
              : null,
    };
  }
  function afastar() {
    if (perto?.vai) {
      Object.assign(perto, { vai: false, ate: performance.now() + 900, solto: false });
    }
  }
  function aproximar(agora, k) {
    if (!perto || perto.solto || agora < perto.ate) return;
    const v = camera.position.clone().sub(controles.target);
    const quer = perto.vai ? perto.dist : perto.volta.length();
    const dir = perto.vai ? perto.dir : perto.dir && perto.volta.clone().normalize();
    const d = v.length() + (quer - v.length()) * k * 0.35;
    const para = v.normalize().clone();
    if (dir) v.lerp(dir, k * 0.35).normalize();
    camera.position.copy(controles.target).addScaledVector(v, d);
    sujo = true;
    if (Math.abs(d - quer) < 0.02 && (!dir || para.distanceTo(dir) < 0.01)) {
      if (perto.vai) {
        perto.solto = true;
      } else {
        perto = null;
      }
    }
  }
  function puxar(id) {
    soltar();
    const r = caminho(id);
    const { b } = r;
    const [w, h] = medida(b.tipo);
    fio = { id, r, t: 0, preso: false, p: vetor(), q: b.q.clone(), alvo: vetor() };
    fio.alvo
      .copy(afastado(0.42))
      .add(b.eixo.x ? vetor(0, 0.05, 0.1) : b.eixo.y ? vetor(0.1, 0, 0.08) : vetor(0.12, -0.1, 0));
    fio.p
      .copy(afastado(b.eixo.x ? 0.5 : 0.8))
      .add(b.eixo.x ? vetor(0, 0.2, 0.4) : vetor(0.35, -0.5, 0));
    marca.scale.set(w + 0.05, h + 0.05, 0.12);
    marca.position.copy(b.p).addScaledVector(b.eixo, 0.07);
    marca.quaternion.copy(b.q);
    acenderMarca('#ffd21f');
    tremor = 0;
    sujo = true;
    chegar(b);
  }
  function prender() {
    if (!fio) return;
    Object.assign(fio, { preso: true, de: fio.p.clone(), deQ: fio.q.clone() });
    marca.visible = false;
    tremor = 0;
  }

  function iluminar(slot, l) {
    const [w, h, d, x = 0, y = 0, z = 0] = area(l);
    marca.scale.set(w, h, d);
    marca.position.copy(ancora(l)).add(vetor(x, y, z));
    marca.quaternion.identity();
    acenderMarca('#ffd21f');
  }
  function acenderMarca(cor) {
    marca.visible = true;
    marca.material.color.set(cor);
    marca.children[0].material.color.set(cor);
  }
  function segurar(p, slot) {
    soltar();
    const l = onde(slot, p);
    const [, , , x = 0, y = 0, z = 0] = area(l);
    mao = { obj: criar(p, l), l, centro: vetor(x, y, z) };
    mao.obj.position.z += 1.5 * pouso.escala;
    mao.obj.userData.alvo = pairar(l);
    iluminar(slot, l);
    tremor = 0;
    sujo = true;
  }
  function soltar() {
    if (mao) sair(mao.obj);
    mao = null;
    if (fio) {
      if (fio.obj) descartar(fio.obj);
      fio = null;
      assentar = true;
      afastar();
    }
    marca.visible = false;
    sujo = true;
  }
  function recusar() {
    if (!mao) return;
    soltar();
    tremor = 0.7;
    acenderMarca('#e5342a');
  }

  // Ponteiro: a peça na mão segue o cursor e gruda perto do encaixe.
  const raio = new THREE.Raycaster();
  const ponto = new THREE.Vector2();
  const plano = new THREE.Plane(vetor(0, 0, 1), -2.1);
  const alvo = vetor();
  const inversa = new THREE.Matrix4();
  const reta = new THREE.Ray();
  /** Onde o cursor cruza o plano à frente dos encaixes, nas medidas da máquina. */
  const noPlano = () => {
    plano.constant = fio
      ? -(fio.r.b.p.z + 0.35 * Math.max(0, fio.r.b.eixo.z) + 0.05)
      : -2.1 * pouso.escala;
    return reta
      .copy(raio.ray)
      .applyMatrix4(inversa.copy(maq.matrixWorld).invert())
      .intersectPlane(plano, alvo);
  };
  const mirar = e => {
    const r = canvas.getBoundingClientRect();
    ponto.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    raio.setFromCamera(ponto, camera);
  };
  // o conector é pequeno: vale clicar perto dele
  const noEncaixe = () => {
    if (!fio) return marca.visible && raio.intersectObject(marca, false).length > 0;
    const p = naSala(fio.r.b.p).project(camera);
    return (
      Math.hypot((p.x - ponto.x) * canvas.clientWidth, (p.y - ponto.y) * canvas.clientHeight) / 2 <
      48
    );
  };
  const pecaSobMira = () => raio.intersectObjects(Object.values(pecas))[0]?.object;
  let inicio = null;
  canvas.addEventListener('pointermove', e => {
    if (vitrine) return;
    mirar(e);
    if (nuvem) {
      canvas.style.cursor = rede?.tocou(raio) && nuvem === 'rede' ? 'pointer' : 'grab';
      return;
    }
    const cheia = mao || (fio && !fio.preso);
    const colado = cheia && noEncaixe();
    canvas.style.cursor = colado || (!cheia && !e.buttons && pecaSobMira()) ? 'pointer' : 'grab';
    if (!cheia || e.buttons) return;
    if (!mao) {
      if (colado || fio.r.b.eixo.x < -0.5) {
        fio.alvo.copy(afastado(0.24));
      } else if (noPlano()) {
        fio.alvo.copy(alvo).clamp(vetor(-3, -2.4, 0.1), vetor(3, 2.8, 3));
      }
    } else if (colado) {
      mao.obj.userData.alvo = ancora(mao.l)
        .clone()
        .add(vetor(0, 0, 0.75 * pouso.escala));
    } else if (noPlano()) {
      mao.obj.userData.alvo = alvo
        .clone()
        .sub(mao.centro)
        .add(vetor(0, 0, mao.centro.z))
        .clamp(vetor(-4, -2.4, 0), vetor(3.4, 3, 4));
    }
    sujo = true;
  });
  canvas.addEventListener('pointerdown', e => {
    inicio = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerup', e => {
    if (vitrine || !inicio || Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 6) return;
    mirar(e);
    if (nuvem) {
      if (nuvem === 'rede' && rede.tocou(raio)) aoEncaixar();
      return;
    }
    if (mao || (fio && !fio.preso)) {
      if (noEncaixe()) aoEncaixar();
      return;
    }
    let o = pecaSobMira();
    while (o && !o.userData.slot) o = o.parent;
    if (o) aoTocarPeca(o.userData.slot);
  });
  controles.addEventListener('change', () => {
    sujo = true;
  });
  // a pessoa pegou a câmera: ela manda
  controles.addEventListener('start', () => {
    if (perto) perto.solto = true;
  });

  function dimensionar() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setPixelRatio(NITIDEZ[nivel]);
    renderer.setSize(w, h, false);
    efeitos?.setSize(...(nivel ? [1, 1] : [w, h])); // sem uso, não ocupa a memória da placa
    sujo = true;
  }
  const filmar = () => {
    if (efeitos && !nivel) {
      efeitos.render();
    } else {
      renderer.render(scene, camera);
    }
  };
  // O navegador pode tomar a placa de vídeo, como no celular em segundo plano, e devolver depois. O
  // three.js refaz o resto; os reflexos e as sombras são desenhados uma vez só e se perdem.
  canvas.addEventListener('webglcontextrestored', () => {
    refletir();
    renderer.shadowMap.needsUpdate = true;
    sujo = true;
  });

  function enquadrar(reiniciar) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    dimensionar();
    camera.aspect = w / h;
    const lado = vitrine && w > 820;
    const meia = Math.tan(Math.PI / 12);
    const fw = lado ? 0.56 : 0.94;
    const fh = vitrine && !lado ? 0.5 : 0.92;
    const p = cenario();
    const dist = Math.max(
      (p.cabe[0] + (comRack() && pouso === POUSO.mini ? 0.7 : 0)) / meia / fh,
      (p.cabe[1] + (montagem.nobreak && !nuvem ? 0.75 : 0) + (comRack() ? 1.6 : 0)) /
        meia /
        camera.aspect /
        fw,
    );
    distancia = dist;
    controles.minDistance = dist * 0.28;
    controles.maxDistance = dist * 1.35;
    const dir =
      vitrine || reiniciar ? p.dir.clone() : camera.position.clone().sub(controles.target);
    camera.position.copy(controles.target).add(dir.setLength(dist + 0.9 * p.escala));
    if (vitrine) {
      camera.setViewOffset(w, h, lado ? -w * 0.21 : 0, lado ? 0 : h * 0.23, w, h);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    sujo = true;
  }
  new ResizeObserver(() => enquadrar()).observe(canvas);

  const cor = new THREE.Color();
  const padrao = new THREE.Color('#7cc8ff');
  const desvio = vetor();
  let antes = 0;
  let acesa = false;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const real = (agora - antes) / 1000;
    const dt = Math.min(real, 0.05);
    antes = agora;
    const k = calmo.matches ? 1 : 1 - Math.exp(-dt * 9);
    let mexeu = false;
    for (const o of [...Object.values(pecas), ...saindo, ...(mao ? [mao.obj] : [])]) {
      const d = o.position.distanceTo(o.userData.alvo);
      if (d < 0.002) {
        o.position.copy(o.userData.alvo);
        if (saindo.delete(o)) descartar(o);
        continue;
      }
      o.position.lerp(o.userData.alvo, k);
      mexeu = true;
      if (saindo.has(o) && d < 1) {
        saindo.delete(o);
        descartar(o);
      }
    }
    if (nuvem === 'rede' && rede.quadro(dt, agora, calmo.matches)) mexeu = true;
    if (fio && levar(dt, k)) mexeu = true;
    if (
      assentar &&
      (!mexeu || !Object.values(pecas).some(o => o.position.distanceTo(o.userData.alvo) > 0.002))
    ) {
      assentar = false;
      passarCabos();
      mexeu = true;
    }
    if (tremor > 0 && (tremor -= dt) <= 0) {
      marca.visible = false;
      sujo = true;
    }
    if (marca.visible) {
      marca.material.opacity = (0.24 + 0.14 * Math.sin(agora / 220)) * (fio ? 0.4 : 1);
      sujo = true;
    }

    giro += ((ligada ? 1 : 0) - giro) * Math.min(1, dt * 1.6);
    const ar =
      vitrine || !(nuvem === 'rede' ? noAr : ligada)
        ? ''
        : nuvem === 'rede'
          ? 'rack'
          : nuvem
            ? 'nuvem'
            : camadas.fechado
              ? 'mac'
              : pouso === POUSO.mini
                ? 'mini'
                : 'torre';
    if (ar + forca !== soprando) {
      soprando = ar + forca;
      ventilar(ar, forca);
    }
    // com a máquina ligada a sala escurece um pouco, e as luzes dela aparecem
    sol.intensity = 2.7 - giro * 0.8;
    frente.intensity = 0.9 - giro * 0.35;
    scene.environmentIntensity = 1 - giro * 0.2;
    if (giro > 0.01) {
      if (rgb) cor.setHSL((agora / 9000) % 1, 0.85, 0.62);
      acender(giro, rgb ? cor : padrao);
      interna.color.copy(rgb ? cor : padrao);
      interna.intensity = pouso.escala < 1 ? 0 : giro * 6;
      acesa = true;
      // fechado (Mac mini) ou no data center não há ventoinha à vista: com as luzes estáveis, nada
      // precisa ser redesenhado
      const helices =
        calmo.matches || nuvem || (camadas.fechado && !aberto)
          ? []
          : [chassi, ...camadas.map(c => c.obj), ...Object.values(pecas)].flatMap(
              o => o.userData.helices ?? [],
            );
      for (const h of helices) h.rotateZ(-dt * 17 * giro * forca);
      if (rgb || helices.length || giro < 0.995) sujo = true;
    } else if (acesa) {
      acender(0);
      interna.intensity = 0;
      acesa = false;
      sujo = true;
    }
    // a tampa fecha ao ligar e abre ao desligar; o Mac mini só abre se a pessoa pedir
    const alvoAberto = camadas.fechado ? (dentro ? 1 : 0) : ligada && !vitrine ? 0 : 1;
    if (aberto !== alvoAberto) {
      aberto =
        Math.abs(aberto - alvoAberto) < 0.004
          ? alvoAberto
          : aberto + (alvoAberto - aberto) * k * 0.6;
      abrir(aberto);
      mexeu = true;
    }
    // com uma peça na mão, a câmera desliza um pouco para o lado do encaixe
    if (!vitrine && !nuvem) {
      desvio.copy(centro());
      if (mao) {
        desvio.lerp(naSala(ancora(mao.l)), 0.3);
      } else if (fio) {
        desvio.lerp(naSala(fio.r.b.p), 0.86);
      } else if (perto && agora < perto.ate) {
        desvio.copy(controles.target);
      }
      if (camadas.fechado) desvio.y += aberto * 0.35;
      desvio.sub(controles.target);
      if (desvio.length() > 0.004) {
        desvio.multiplyScalar(k * 0.35);
        controles.target.add(desvio);
        camera.position.add(desvio);
        sujo = true;
      }
      aproximar(agora, k);
    }

    if (vitrine && !calmo.matches) {
      const a = -0.36 + 0.3 * Math.sin(agora / 5200);
      const p = camera.position.clone().sub(controles.target);
      const r = Math.hypot(p.x, p.z);
      camera.position.set(
        controles.target.x + Math.sin(a) * r,
        camera.position.y,
        controles.target.z + Math.cos(a) * r,
      );
      sujo = true;
    }
    controles.enabled = !vitrine;
    if (vitrine) {
      camera.lookAt(controles.target);
    } else {
      controles.update();
    }

    if (mexeu) renderer.shadowMap.needsUpdate = true;
    if ((!sujo && !mexeu) || !canvas.clientWidth) return;
    const novo = qualidade(real);
    if (novo !== nivel) {
      nivel = novo;
      dimensionar();
    }
    sujo = false;
    filmar();
  }
  trocarChassi(peca('gtorre'));
  renderer.shadowMap.needsUpdate = true;
  requestAnimationFrame(quadro);
  if (comSombra) {
    contato(renderer, scene, camera)
      .then(c => {
        efeitos = c;
        efeitos.setPixelRatio(cheia);
        enquadrar();
      })
      .catch(e => console.warn('sem sombra de contato', e));
  }

  return {
    sincronizar,
    segurar,
    puxar,
    prender,
    soltar,
    recusar,
    ligar(v) {
      ligada = v;
    },
    esforco(v) {
      forca = v ? 2.4 : 1;
    },
    modo(v) {
      if (vitrine === v) return;
      vitrine = v;
      seco = true;
      enquadrar(true);
    },
    colorir(v) {
      rgb = v;
    },
    /**
     * Foto de uma peça sobre fundo transparente, tirada com o mesmo desenhista. Devolve um endereço
     * de imagem.
     */
    retrato(p) {
      const w = 224;
      const h = 168;
      const palco = new THREE.Scene();
      const lente = new THREE.PerspectiveCamera(26, w / h, 0.1, 60);
      const g = p.tipo === 'gabinete' ? new THREE.Group() : modelo(p);
      if (p.tipo === 'gabinete') {
        const x = gabinete(p);
        g.add(x.base, ...x.camadas.filter(c => !c.some).map(c => c.obj));
        if (p.mini) g.rotation.x = -1.05;
      }
      const luz = new THREE.DirectionalLight('#fff', 2.6);
      luz.position.set(-3, 5, 6);
      palco.add(g, luz);
      palco.environment = scene.environment;
      const giro = new THREE.Group();
      palco.add(giro);
      giro.add(g);
      giro.rotation.set(0.32, p.tipo === 'gabinete' && !p.mini ? 0.42 : -0.5, 0);
      palco.updateMatrixWorld(true);
      const caixa = new THREE.Box3().setFromObject(giro);
      const meio = caixa.getCenter(vetor());
      const lado = caixa.getSize(vetor());
      const dist =
        ((Math.max(lado.y / h, lado.x / w) * h) / 2 / Math.tan(THREE.MathUtils.degToRad(13))) *
          1.08 +
        lado.z / 2;
      lente.position.copy(meio).add(vetor(0, 0, dist));
      lente.lookAt(meio);
      const tam = renderer.getSize(new THREE.Vector2());
      const r = renderer.getPixelRatio();
      const foto = document.createElement('canvas');
      foto.width = w;
      foto.height = h;
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(palco, lente);
      foto.getContext('2d').drawImage(canvas, 0, 0);
      renderer.setPixelRatio(r);
      renderer.setSize(tam.x, tam.y, false);
      giro.remove(g);
      descartar(g);
      sujo = true;
      filmar();
      return foto.toDataURL();
    },
    /**
     * O rack do cluster: o que já está montado, a peça na mão e a luz de cada máquina. seco: sem
     * animar.
     */
    rede(est, seco) {
      rede?.sincronizar(est, seco);
      noAr = Object.values(est.luz ?? {}).some(l => l === 'on' || l === 'ligando');
      sujo = true;
    },
    /** Só acende o encaixe, sem peça na mão. */
    apontar(slot, id) {
      soltar();
      const l = onde(slot, peca(id));
      iluminar(slot, l);
      tremor = 0;
      sujo = true;
    },
    /** Mostra uma peça na mão, sem dizer onde ela vai. */
    exibir(id) {
      const p = peca(id);
      segurar(p, slotPara({}, p));
      marca.visible = false;
    },
    /** Mostra o Mac mini por dentro. */
    abrirMac(v) {
      dentro = v;
      sujo = true;
    },
    /** Troca a bancada pelo corredor do data center. */
    local(v) {
      if (nuvem === v) return;
      nuvem = v;
      if (v === true && !armarios) scene.add((armarios = rack()));
      if (v === 'rede' && !rede) scene.add((rede = criarRede()).raiz);
      for (const o of [maq, ...sala.children.slice(0, -1)]) {
        o.visible = !v || (v === 'rede' && o !== maq); // no data center só a parede fica
      }
      if (v === 'rede') {
        Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
        sol.shadow.camera.updateProjectionMatrix();
        sol.target.position.copy(POUSO.rede.mira);
        sol.position.copy(sol.target.position).add(vetor(-3.5, 6.5, 8));
        idChassi = '';
      }
      if (armarios) armarios.visible = v === true;
      if (rede) rede.raiz.visible = v === 'rede';
      mirarCentro();
      renderer.shadowMap.needsUpdate = true;
      enquadrar(true);
    },
  };
}
