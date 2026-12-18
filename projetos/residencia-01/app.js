import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criarCasa, COMODOS, MOVEIS, PAREDES } from './modelo_casa.js';

/* ════════════════════════════════════════════════════════════════
   DOM
   ════════════════════════════════════════════════════════════════ */
const canvas = document.getElementById('scene');
const loader = document.getElementById('loader');

const roomListEl = document.getElementById('room-list');
const roomCard = document.getElementById('room-card');
const roomCardName = document.getElementById('room-card-name');
const roomCardArea = document.getElementById('room-card-area');
const roomCardDims = document.getElementById('room-card-dims');
const tourProgressEl = document.getElementById('tour-progress');
const tourProgressText = document.getElementById('tour-progress-text');
const tourProgressFill = document.getElementById('tour-progress-fill');

const timeSelector = document.getElementById('time-selector');
const timeButtons = Array.from(timeSelector.querySelectorAll('button'));

const btnTour = document.getElementById('btn-tour');
const btnTourIcon = document.getElementById('btn-tour-icon');
const btnTourLabel = document.getElementById('btn-tour-label');
const btnFps = document.getElementById('btn-fps');
const btnOverview = document.getElementById('btn-overview');

const fpsHint = document.getElementById('fps-hint');
const toastEl = document.getElementById('toast');

/* ════════════════════════════════════════════════════════════════
   Helpers
   ════════════════════════════════════════════════════════════════ */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (t) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const formatArea = (area) =>
  Math.abs(area - Math.round(area)) < 0.05
    ? String(Math.round(area))
    : area.toFixed(1).replace('.', ',');
const formatDim = (n) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/* ════════════════════════════════════════════════════════════════
   Renderer / câmera / cena
   ════════════════════════════════════════════════════════════════ */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.setClearColor(0x0d1117, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const getAspect = () => window.innerWidth / Math.max(1, window.innerHeight);
const getResponsiveFov = () => (getAspect() < 0.8 ? 50 : 42);
const getFogDensity = () => (getAspect() < 0.8 ? 0.0075 : 0.0115);

const camera = new THREE.PerspectiveCamera(
  getResponsiveFov(),
  getAspect(),
  0.05,
  1500
);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1117);
scene.fog = new THREE.FogExp2(0x0d1117, getFogDensity());

/* ════════════════════════════════════════════════════════════════
   Ambiente (IBL) — RoomEnvironment + PMREM
   ════════════════════════════════════════════════════════════════ */
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new RoomEnvironment(renderer);
const envTarget = pmrem.fromScene(envScene, 0.04);
scene.environment = envTarget.texture;
scene.environmentIntensity = 0.55;
pmrem.dispose();

/* ════════════════════════════════════════════════════════════════
   Céu em gradiente (ShaderMaterial) — cor animada por horário
   ════════════════════════════════════════════════════════════════ */
const skyUniforms = {
  topColor: { value: new THREE.Color(0x08111c) },
  bottomColor: { value: new THREE.Color(0x1c2c40) },
  exponent: { value: 0.9 },
};

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(600, 32, 16),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = pow(clamp(max(h, 0.0), 0.0, 1.0), exponent);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  })
);
sky.frustumCulled = false;
scene.add(sky);

/* ════════════════════════════════════════════════════════════════
   Luzes
   ════════════════════════════════════════════════════════════════ */
const hemi = new THREE.HemisphereLight(0xaac7ff, 0x1e1a16, 0.8);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff1da, 3.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 100;
sun.shadow.camera.left = -17;
sun.shadow.camera.right = 17;
sun.shadow.camera.top = 17;
sun.shadow.camera.bottom = -17;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.025;
sun.target.position.set(0, -0.3, 0);
scene.add(sun);
scene.add(sun.target);

/* ════════════════════════════════════════════════════════════════
   Casa (modelo procedural) + chão
   ════════════════════════════════════════════════════════════════ */
const casa = criarCasa(THREE);
scene.add(casa);
casa.updateMatrixWorld(true);

const casaBox = new THREE.Box3().setFromObject(casa);

const groundMat = new THREE.MeshStandardMaterial({
  color: 0x0d131b,
  roughness: 0.95,
  metalness: 0.0,
  envMapIntensity: 0.3,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = casaBox.min.y - 0.01;
ground.receiveShadow = true;
scene.add(ground);

/* ════════════════════════════════════════════════════════════════
   Cômodos a partir do modelo/JSON (posições reais no mundo)
   ════════════════════════════════════════════════════════════════ */
const slug = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

const floorMeshes = [];
casa.traverse((o) => {
  if (o.isMesh && String(o.name).startsWith('Piso_')) floorMeshes.push(o);
});

const rooms = COMODOS.map((c, index) => {
  const mesh =
    floorMeshes.find((m) => m.userData && m.userData.comodo === c.nome) ||
    casa.getObjectByName('Piso_' + slug(c.nome));
  const box = new THREE.Box3().setFromObject(mesh);
  const center = box.getCenter(new THREE.Vector3());
  const floorY = box.max.y;
  return {
    index,
    nome: c.nome,
    area: c.largura * c.profundidade,
    largura: c.largura,
    profundidade: c.profundidade,
    center: new THREE.Vector3(center.x, floorY, center.z),
    floorY,
  };
});

// Shift planta → mundo (para usar os móveis do modelo no modo 1ª pessoa)
const shiftX = rooms[0].center.x - COMODOS[0].centro[0];
const shiftZ = rooms[0].center.z - COMODOS[0].centro[1];
const furniture = MOVEIS.map((m) => {
  const cx = m.x + shiftX;
  const cz = m.z + shiftZ;
  return {
    room: m.comodo,
    nome: m.nome,
    x0: cx - m.largura / 2,
    x1: cx + m.largura / 2,
    z0: cz - m.profundidade / 2,
    z1: cz + m.profundidade / 2,
    altura: m.altura,
  };
});

// Paredes em AABB de mundo (espessura 0.2 m) — usadas para não nascer/atravessar parede
const wallObstacles = PAREDES.map((p) => {
  const ax = p.inicio[0] + shiftX;
  const az = p.inicio[1] + shiftZ;
  const bx = p.fim[0] + shiftX;
  const bz = p.fim[1] + shiftZ;
  return {
    x0: Math.min(ax, bx) - 0.1,
    x1: Math.max(ax, bx) + 0.1,
    z0: Math.min(az, bz) - 0.1,
    z1: Math.max(az, bz) + 0.1,
    altura: p.altura || 2.8,
  };
});

// Luzes internas (uma por ambiente)
const interiorLights = rooms.map((room) => {
  const light = new THREE.PointLight(0xffc78f, 0, 11, 2);
  light.position.set(room.center.x, room.floorY + 2.35, room.center.z);
  scene.add(light);
  return { light, room, base: 150 + room.area * 3.2 };
});

/* ════════════════════════════════════════════════════════════════
   Controles de câmera
   ════════════════════════════════════════════════════════════════ */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enablePan = false;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.65;
controls.minDistance = 4;
controls.maxDistance = 140;
controls.minPolarAngle = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.035;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.35;

/* ════════════════════════════════════════════════════════════════
   Enquadramento (vista geral / cômodos)
   ════════════════════════════════════════════════════════════════ */
const OVERVIEW_TARGET = new THREE.Vector3(0, -0.25, 0);
const ROOM_VIEW_DIR = new THREE.Vector3(0.56, 0.62, 0.56).normalize();
const OVERVIEW_DIR = new THREE.Vector3(0.6, 0.56, 0.6).normalize();

// Raio da esfera que envolve a casa em torno do alvo
let HOUSE_RADIUS = 11;
(function computeHouseRadius() {
  const p = OVERVIEW_TARGET;
  let r = 0;
  for (const x of [casaBox.min.x, casaBox.max.x])
    for (const y of [casaBox.min.y, casaBox.max.y])
      for (const z of [casaBox.min.z, casaBox.max.z])
        r = Math.max(r, Math.hypot(x - p.x, y - p.y, z - p.z));
  HOUSE_RADIUS = r;
})();

function fitDistance(radius) {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const minFov = Math.min(vfov, hfov);
  return radius / Math.max(0.05, Math.sin(minFov / 2));
}

function getOverviewView() {
  const target = OVERVIEW_TARGET.clone();
  const dist = fitDistance(HOUSE_RADIUS * 1.06);
  return {
    pos: target.clone().addScaledVector(OVERVIEW_DIR, dist),
    target,
  };
}

function getIntroStart(ov) {
  const dir = new THREE.Vector3(0.28, 0.9, 0.34).normalize();
  const dist = fitDistance(HOUSE_RADIUS * 1.06) * 1.6;
  return ov.target.clone().addScaledVector(dir, dist);
}

function getRoomView(room) {
  const target = new THREE.Vector3(room.center.x, room.floorY + 0.85, room.center.z);
  const radius = Math.hypot(room.largura / 2, room.profundidade / 2, 1.0);
  const dist = fitDistance(radius) * (camera.aspect < 0.8 ? 0.95 : 0.78);
  return {
    pos: target.clone().addScaledVector(ROOM_VIEW_DIR, dist),
    target,
  };
}

/* ════════════════════════════════════════════════════════════════
   Horário do dia — estados e interpolação suave
   ════════════════════════════════════════════════════════════════ */
const TIME_PRESETS = {
  dia: {
    skyTop: 0x08111c,
    skyBottom: 0x1c2c40,
    fog: 0x1c2c40,
    sunColor: 0xfff1da,
    sunIntensity: 3.4,
    sunPos: new THREE.Vector3(16, 24, 12),
    hemiSky: 0xaac7ff,
    hemiGround: 0x1e1a16,
    hemiIntensity: 0.55,
    interior: 0.04,
    envIntensity: 0.4,
  },
  sunset: {
    skyTop: 0x0d1018,
    skyBottom: 0x3b211d,
    fog: 0x3b211d,
    sunColor: 0xff8d55,
    sunIntensity: 2.4,
    sunPos: new THREE.Vector3(-18, 5, -10),
    hemiSky: 0xffa66f,
    hemiGround: 0x1b1211,
    hemiIntensity: 0.5,
    interior: 0.6,
    envIntensity: 0.35,
  },
  noite: {
    skyTop: 0x05080d,
    skyBottom: 0x0d1117,
    fog: 0x0d1117,
    sunColor: 0x8db4ff,
    sunIntensity: 0.4,
    sunPos: new THREE.Vector3(-12, 16, -14),
    hemiSky: 0x1a2a48,
    hemiGround: 0x06080b,
    hemiIntensity: 0.16,
    interior: 0.7,
    envIntensity: 0.07,
  },
};

const timeState = {
  skyTop: new THREE.Color(),
  skyBottom: new THREE.Color(),
  fog: new THREE.Color(),
  sunColor: new THREE.Color(),
  sunIntensity: 0,
  sunPos: new THREE.Vector3(),
  hemiSky: new THREE.Color(),
  hemiGround: new THREE.Color(),
  hemiIntensity: 0,
  interior: 0,
  envIntensity: 0,
};

function stateFromPreset(p) {
  return {
    skyTop: new THREE.Color(p.skyTop),
    skyBottom: new THREE.Color(p.skyBottom),
    fog: new THREE.Color(p.fog),
    sunColor: new THREE.Color(p.sunColor),
    sunIntensity: p.sunIntensity,
    sunPos: p.sunPos.clone(),
    hemiSky: new THREE.Color(p.hemiSky),
    hemiGround: new THREE.Color(p.hemiGround),
    hemiIntensity: p.hemiIntensity,
    interior: p.interior,
    envIntensity: p.envIntensity,
  };
}

function snapshotTimeState() {
  return {
    skyTop: timeState.skyTop.clone(),
    skyBottom: timeState.skyBottom.clone(),
    fog: timeState.fog.clone(),
    sunColor: timeState.sunColor.clone(),
    sunIntensity: timeState.sunIntensity,
    sunPos: timeState.sunPos.clone(),
    hemiSky: timeState.hemiSky.clone(),
    hemiGround: timeState.hemiGround.clone(),
    hemiIntensity: timeState.hemiIntensity,
    interior: timeState.interior,
    envIntensity: timeState.envIntensity,
  };
}

function copyState(s) {
  timeState.skyTop.copy(s.skyTop);
  timeState.skyBottom.copy(s.skyBottom);
  timeState.fog.copy(s.fog);
  timeState.sunColor.copy(s.sunColor);
  timeState.sunIntensity = s.sunIntensity;
  timeState.sunPos.copy(s.sunPos);
  timeState.hemiSky.copy(s.hemiSky);
  timeState.hemiGround.copy(s.hemiGround);
  timeState.hemiIntensity = s.hemiIntensity;
  timeState.interior = s.interior;
  timeState.envIntensity = s.envIntensity;
}

function applyTimeState() {
  skyUniforms.topColor.value.copy(timeState.skyTop);
  skyUniforms.bottomColor.value.copy(timeState.skyBottom);
  scene.fog.color.copy(timeState.fog);
  sun.color.copy(timeState.sunColor);
  sun.intensity = timeState.sunIntensity;
  sun.position.copy(timeState.sunPos);
  hemi.color.copy(timeState.hemiSky);
  hemi.groundColor.copy(timeState.hemiGround);
  hemi.intensity = timeState.hemiIntensity;
  scene.environmentIntensity = timeState.envIntensity;
  for (const { light, base } of interiorLights) {
    light.intensity = base * timeState.interior;
  }
  renderer.shadowMap.needsUpdate = true;
}

let currentTime = 'dia';
let timeTween = null;

function setTimeOfDay(name, instant = false) {
  const preset = TIME_PRESETS[name];
  if (!preset) return;
  currentTime = name;
  updateTimeButtons();
  const to = stateFromPreset(preset);
  if (instant) {
    copyState(to);
    applyTimeState();
    timeTween = null;
    return;
  }
  const from = snapshotTimeState();
  timeTween = { from, to, t: 0, duration: 1.6 };
}

function stepTimeTween(dt) {
  if (!timeTween) return;
  timeTween.t += dt;
  const k = clamp01(timeTween.t / timeTween.duration);
  const e = easeInOutCubic(k);
  const { from, to } = timeTween;
  timeState.skyTop.lerpColors(from.skyTop, to.skyTop, e);
  timeState.skyBottom.lerpColors(from.skyBottom, to.skyBottom, e);
  timeState.fog.lerpColors(from.fog, to.fog, e);
  timeState.sunColor.lerpColors(from.sunColor, to.sunColor, e);
  timeState.sunIntensity = THREE.MathUtils.lerp(from.sunIntensity, to.sunIntensity, e);
  timeState.sunPos.lerpVectors(from.sunPos, to.sunPos, e);
  timeState.hemiSky.lerpColors(from.hemiSky, to.hemiSky, e);
  timeState.hemiGround.lerpColors(from.hemiGround, to.hemiGround, e);
  timeState.hemiIntensity = THREE.MathUtils.lerp(from.hemiIntensity, to.hemiIntensity, e);
  timeState.interior = THREE.MathUtils.lerp(from.interior, to.interior, e);
  timeState.envIntensity = THREE.MathUtils.lerp(from.envIntensity, to.envIntensity, e);
  applyTimeState();
  if (k >= 1) timeTween = null;
}

function updateTimeButtons() {
  for (const btn of timeButtons) {
    const active = btn.dataset.time === currentTime;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

/* ════════════════════════════════════════════════════════════════
   Transição de câmera (cúbica — CubicBezierCurve3 + easing cúbico)
   ════════════════════════════════════════════════════════════════ */
let camTween = null;

function animateCamera(toPos, toTarget, duration, opts = {}) {
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const lift = opts.lift ?? 0;
  let path = null;

  if (opts.bezier !== false) {
    const c1 = fromPos.clone().lerp(toPos, 1 / 3);
    const c2 = fromPos.clone().lerp(toPos, 2 / 3);
    c1.y += lift;
    c2.y += lift;
    path = new THREE.CubicBezierCurve3(fromPos, c1, c2, toPos);
  }

  camTween = {
    t: 0,
    duration,
    path,
    fromPos,
    toPos: toPos.clone(),
    fromTarget,
    toTarget: toTarget.clone(),
    onComplete: opts.onComplete || null,
  };
  controls.enabled = false;
  controls.autoRotate = false;
}

function cancelCamTween() {
  camTween = null;
}

function stepCamTween(dt) {
  if (!camTween) return;
  camTween.t += dt;
  const k = clamp01(camTween.t / camTween.duration);
  const e = easeInOutCubic(k);

  if (camTween.path) {
    camera.position.copy(camTween.path.getPoint(e));
  } else {
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
  }

  const target = new THREE.Vector3().lerpVectors(camTween.fromTarget, camTween.toTarget, e);
  controls.target.copy(target);
  camera.lookAt(target);

  if (k >= 1) {
    const finished = camTween;
    camTween = null;
    camera.position.copy(finished.toPos);
    controls.target.copy(finished.toTarget);
    camera.lookAt(finished.toTarget);
    if (finished.onComplete) finished.onComplete();
  }
}

/* ════════════════════════════════════════════════════════════════
   Estado de UI / modos
   ════════════════════════════════════════════════════════════════ */
let introActive = false;
let idleTimer = 0;
const IDLE_DELAY = 4.5;

let selectedRoom = null;
const roomButtons = [];

let toastTimer = 0;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
}

function configureOrbitControls() {
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 4;
  controls.maxDistance = 140;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.035;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.65;
  controls.autoRotateSpeed = 0.35;
}

function configureFpsControls() {
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 0.05;
  controls.maxDistance = 0.2;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI - 0.35;
  controls.rotateSpeed = 0.45;
  controls.autoRotate = false;
}

function enableOrbit(resetIdle = true) {
  configureOrbitControls();
  controls.enabled = true;
  controls.update();
  if (resetIdle) idleTimer = 0;
}

function noteInteraction() {
  idleTimer = 0;
  if (controls.autoRotate) controls.autoRotate = false;
}

function updateRoomListActive() {
  roomButtons.forEach((btn, i) => btn.classList.toggle('is-active', i === selectedRoom));
}

function showRoomCard(room, opts = {}) {
  roomCardName.textContent = room.nome;
  roomCardArea.textContent = formatArea(room.area);
  roomCardDims.textContent = `${formatDim(room.largura)} × ${formatDim(room.profundidade)} m`;
  const hasProgress = opts.step != null;
  tourProgressEl.hidden = !hasProgress;
  if (hasProgress) {
    tourProgressText.textContent = `${opts.step} / ${opts.total}`;
    tourProgressFill.style.width = `${(opts.step / opts.total) * 100}%`;
  }
  roomCard.classList.add('is-visible');
  roomCard.setAttribute('aria-hidden', 'false');
}

function hideRoomCard() {
  roomCard.classList.remove('is-visible');
  roomCard.setAttribute('aria-hidden', 'true');
}

function updateTourButton(active) {
  btnTour.classList.toggle('is-active', active);
  btnTourIcon.textContent = active ? '■' : '▶';
  btnTourLabel.textContent = active ? 'Parar Tour' : 'Tour Guiado';
  btnTour.setAttribute('aria-label', active ? 'Parar tour guiado' : 'Iniciar tour guiado');
}

function updateFpsUi(active) {
  btnFps.classList.toggle('is-active', active);
  fpsHint.classList.toggle('is-visible', active);
  fpsHint.setAttribute('aria-hidden', active ? 'false' : 'true');
  document.body.classList.toggle('fps-mode', active);
}

/* ════════════════════════════════════════════════════════════════
   Tour guiado
   ════════════════════════════════════════════════════════════════ */
const tour = { active: false, index: 0, phase: 'idle', timer: 0 };

function goToTourStop(i) {
  if (!tour.active) return;
  tour.index = i;
  tour.phase = 'move';
  selectedRoom = i;
  updateRoomListActive();
  hideRoomCard();

  const room = rooms[i];
  const view = getRoomView(room);
  animateCamera(view.pos, view.target, 2.1, {
    lift: 2.2,
    onComplete: () => {
      if (!tour.active || tour.index !== i) return;
      showRoomCard(room, { step: i + 1, total: rooms.length });
      tour.phase = 'hold';
      tour.timer = 3.0;
    },
  });
}

function advanceTour() {
  if (!tour.active) return;
  hideRoomCard();
  if (tour.index < rooms.length - 1) {
    goToTourStop(tour.index + 1);
    return;
  }

  tour.active = false;
  tour.phase = 'idle';
  updateTourButton(false);
  selectedRoom = null;
  updateRoomListActive();

  const ov = getOverviewView();
  animateCamera(ov.pos, ov.target, 1.8, {
    lift: 1.8,
    onComplete: () => {
      if (!inFps && !tour.active) enableOrbit();
    },
  });
}

function stopTour({ animateOverview = true, silent = false } = {}) {
  if (!tour.active) return;
  tour.active = false;
  tour.phase = 'idle';
  cancelCamTween();
  updateTourButton(false);
  hideRoomCard();

  if (inFps) return;

  if (animateOverview) {
    selectedRoom = null;
    updateRoomListActive();
    const ov = getOverviewView();
    animateCamera(ov.pos, ov.target, 1.7, {
      lift: 1.8,
      onComplete: () => {
        if (!inFps && !tour.active) enableOrbit();
      },
    });
  } else if (!silent) {
    enableOrbit();
  }
}

function startTour() {
  if (tour.active) {
    stopTour({ animateOverview: true });
    return;
  }

  if (introActive) skipIntro();
  if (inFps) {
    inFps = false;
    fpsRoom = null;
    fpsKeys.clear();
    updateFpsUi(false);
  }
  cancelCamTween();

  tour.active = true;
  tour.index = 0;
  tour.phase = 'move';
  controls.enabled = false;
  controls.autoRotate = false;
  updateTourButton(true);
  goToTourStop(0);
}

/* ════════════════════════════════════════════════════════════════
   Primeira pessoa
   ════════════════════════════════════════════════════════════════ */
const EYE_HEIGHT = 1.65;
const FPS_SPEED = 2.4;
let inFps = false;
let fpsRoom = null;
const fpsKeys = new Set();

function getFpsSpawn(room) {
  const w = room.largura;
  const d = room.profundidade;
  const minX = room.center.x - w / 2 + 0.38;
  const maxX = room.center.x + w / 2 - 0.38;
  const minZ = room.center.z - d / 2 + 0.38;
  const maxZ = room.center.z + d / 2 - 0.38;

  const obstacles = furniture.filter((f) => f.room === room.nome);
  const solids = obstacles.concat(wallObstacles);
  const blockers = obstacles.filter((b) => b.altura >= 1.6).concat(wallObstacles);
  const distBox = (x, z, b) => {
    const dx = Math.max(b.x0 - x, 0, x - b.x1);
    const dz = Math.max(b.z0 - z, 0, z - b.z1);
    return Math.hypot(dx, dz);
  };
  const isFree = (x, z, clear) => solids.every((b) => distBox(x, z, b) >= clear);

  // Centroide do mobiliário do ambiente (para onde a câmera vai olhar)
  let fcx = room.center.x;
  let fcz = room.center.z;
  if (obstacles.length) {
    fcx = 0;
    fcz = 0;
    for (const b of obstacles) {
      fcx += (b.x0 + b.x1) / 2;
      fcz += (b.z0 + b.z1) / 2;
    }
    fcx /= obstacles.length;
    fcz /= obstacles.length;
  }

  // Linha de visão livre até o mobiliário (só móveis acima da linha dos olhos bloqueiam)
  const rayClear = (x, z) => {
    const dx = fcx - x;
    const dz = fcz - z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return true;
    const ux = dx / len;
    const uz = dz / len;
    for (let s = 0.2; s < len; s += 0.1) {
      const px = x + ux * s;
      const pz = z + uz * s;
      if (blockers.some((b) => px >= b.x0 && px <= b.x1 && pz >= b.z0 && pz <= b.z1)) return false;
    }
    return true;
  };

  // Escolhe um ponto livre, com boa folga dos móveis/paredes e longe o
  // bastante do mobiliário para enquadrá-lo por inteiro, com visão desobstruída.
  let sx = room.center.x;
  let sz = room.center.z;
  let found = false;
  for (const clear of [0.3, 0.22, 0.12]) {
    let best = -Infinity;
    let bx = sx;
    let bz = sz;
    let any = false;
    for (let x = minX; x <= maxX + 1e-6; x += 0.25) {
      for (let z = minZ; z <= maxZ + 1e-6; z += 0.25) {
        if (!isFree(x, z, clear)) continue;
        let minD = Infinity;
        for (const b of solids) minD = Math.min(minD, distBox(x, z, b));
        minD = Math.min(minD, x - minX, maxX - x, z - minZ, maxZ - z);
        const dc = Math.hypot(x - fcx, z - fcz);
        const score = (rayClear(x, z) ? 2.0 : 0) + dc * 0.25 + minD * 0.4;
        if (score > best) {
          best = score;
          bx = x;
          bz = z;
          any = true;
        }
      }
    }
    if (any) {
      sx = bx;
      sz = bz;
      found = true;
      break;
    }
  }
  if (!found) {
    sx = room.center.x;
    sz = room.center.z;
  }

  const dir = new THREE.Vector3(fcx - sx, 0, fcz - sz);
  if (dir.lengthSq() < 0.04) {
    if (w >= d) dir.set(-1, 0, 0);
    else dir.set(0, 0, -1);
  } else {
    dir.normalize();
  }

  return {
    pos: new THREE.Vector3(sx, room.floorY + EYE_HEIGHT, sz),
    dir,
  };
}

function finishFpsArrival(spawn) {
  if (!inFps) return;
  controls.target.copy(spawn.pos).addScaledVector(spawn.dir, 0.08);
  camera.lookAt(controls.target);
  configureFpsControls();
  controls.enabled = true;
  controls.update();
  idleTimer = 0;
}

function moveFpsToRoom(room) {
  cancelCamTween();
  fpsRoom = room;
  showRoomCard(room);
  const spawn = getFpsSpawn(room);
  const lookTarget = spawn.pos.clone().addScaledVector(spawn.dir, 2.0);
  animateCamera(spawn.pos, lookTarget, 1.3, {
    lift: 1.0,
    onComplete: () => finishFpsArrival(spawn),
  });
}

function enterFps(roomIndex) {
  if (roomIndex == null) {
    showToast('Selecione um ambiente no menu para entrar');
    return;
  }
  if (introActive) skipIntro();
  if (tour.active) stopTour({ animateOverview: false, silent: true });

  const room = rooms[roomIndex];
  inFps = true;
  fpsRoom = room;
  selectedRoom = roomIndex;
  updateRoomListActive();
  updateFpsUi(true);
  showRoomCard(room);
  moveFpsToRoom(room);
}

function updateFpsMovement(dt) {
  if (!inFps || camTween || !fpsRoom) return;

  let f = 0;
  let s = 0;
  if (fpsKeys.has('w') || fpsKeys.has('arrowup')) f += 1;
  if (fpsKeys.has('s') || fpsKeys.has('arrowdown')) f -= 1;
  if (fpsKeys.has('d') || fpsKeys.has('arrowright')) s += 1;
  if (fpsKeys.has('a') || fpsKeys.has('arrowleft')) s -= 1;
  if (f === 0 && s === 0) return;

  const dir = new THREE.Vector3().subVectors(controls.target, camera.position);
  dir.y = 0;
  if (dir.lengthSq() < 1e-8) return;
  dir.normalize();

  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(dir, up).normalize();
  const move = new THREE.Vector3().addScaledVector(dir, f).addScaledVector(right, s);
  if (move.lengthSq() < 1e-8) return;
  move.normalize().multiplyScalar(FPS_SPEED * dt);

  const room = fpsRoom;
  const margin = 0.35;
  const minX = room.center.x - room.largura / 2 + margin;
  const maxX = room.center.x + room.largura / 2 - margin;
  const minZ = room.center.z - room.profundidade / 2 + margin;
  const maxZ = room.center.z + room.profundidade / 2 - margin;

  const collide = (x, z) => {
    const pad = 0.26;
    for (const b of wallObstacles) {
      if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return true;
    }
    for (const b of furniture) {
      if (
        b.room === room.nome &&
        x > b.x0 - pad &&
        x < b.x1 + pad &&
        z > b.z0 - pad &&
        z < b.z1 + pad
      ) {
        return true;
      }
    }
    return false;
  };
  const test = (dx, dz) => {
    const nx = THREE.MathUtils.clamp(camera.position.x + dx, minX, maxX);
    const nz = THREE.MathUtils.clamp(camera.position.z + dz, minZ, maxZ);
    if (collide(nx, nz)) return null;
    return { x: nx, z: nz };
  };
  const next = test(move.x, move.z) || test(move.x, 0) || test(0, move.z);
  if (next) {
    camera.position.x = next.x;
    camera.position.z = next.z;
  }
  camera.position.y = room.floorY + EYE_HEIGHT;
  controls.target.copy(camera.position).addScaledVector(dir, 0.08);
  camera.lookAt(controls.target);
}

/* ════════════════════════════════════════════════════════════════
   Navegação / seleção
   ════════════════════════════════════════════════════════════════ */
function goOverview() {
  if (introActive) skipIntro();
  if (tour.active) stopTour({ animateOverview: false, silent: true });
  if (inFps) {
    inFps = false;
    fpsRoom = null;
    fpsKeys.clear();
    updateFpsUi(false);
  }
  cancelCamTween();
  selectedRoom = null;
  updateRoomListActive();
  hideRoomCard();
  controls.autoRotate = false;

  const ov = getOverviewView();
  animateCamera(ov.pos, ov.target, 1.8, {
    lift: 1.8,
    onComplete: () => {
      if (!inFps && !tour.active) enableOrbit();
    },
  });
}

function onRoomClick(index) {
  if (introActive) skipIntro();
  if (tour.active) stopTour({ animateOverview: false, silent: true });

  selectedRoom = index;
  updateRoomListActive();
  const room = rooms[index];

  if (inFps) {
    moveFpsToRoom(room);
    return;
  }

  showRoomCard(room);
  controls.autoRotate = false;
  const view = getRoomView(room);
  animateCamera(view.pos, view.target, 1.7, {
    lift: 1.2,
    onComplete: () => {
      if (!inFps && !tour.active) enableOrbit();
    },
  });
}

function skipIntro() {
  if (!introActive) return;
  introActive = false;
  if (camTween) {
    camera.position.copy(camTween.toPos);
    controls.target.copy(camTween.toTarget);
    camera.lookAt(controls.target);
    camTween = null;
  }
  enableOrbit();
}

/* ════════════════════════════════════════════════════════════════
   Construção do menu de ambientes
   ════════════════════════════════════════════════════════════════ */
rooms.forEach((room, index) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'room-item';
  btn.dataset.index = String(index);

  const idx = document.createElement('span');
  idx.className = 'room-index';
  idx.textContent = String(index + 1).padStart(2, '0');

  const name = document.createElement('span');
  name.className = 'room-name';
  name.textContent = room.nome;

  const area = document.createElement('span');
  area.className = 'room-area';
  area.textContent = `${formatArea(room.area)} m²`;

  btn.append(idx, name, area);
  btn.addEventListener('click', () => onRoomClick(index));
  roomListEl.appendChild(btn);
  roomButtons.push(btn);
});

/* ════════════════════════════════════════════════════════════════
   Eventos de UI
   ════════════════════════════════════════════════════════════════ */
timeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setTimeOfDay(btn.dataset.time));
});

btnTour.addEventListener('click', startTour);
btnFps.addEventListener('click', () => enterFps(selectedRoom));
btnOverview.addEventListener('click', goOverview);

// Interação no canvas: pular intro e alimentar o timer de ociosidade
renderer.domElement.addEventListener(
  'pointerdown',
  () => {
    if (introActive) {
      skipIntro();
      return;
    }
    noteInteraction();
  },
  { capture: true }
);
renderer.domElement.addEventListener(
  'pointermove',
  (e) => {
    if (e.buttons) noteInteraction();
  },
  { passive: true }
);
renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    if (introActive) {
      skipIntro();
      e.preventDefault();
    }
    noteInteraction();
  },
  { passive: false }
);
renderer.domElement.addEventListener(
  'touchstart',
  () => {
    if (introActive) skipIntro();
    else noteInteraction();
  },
  { passive: true }
);
renderer.domElement.addEventListener('touchmove', () => noteInteraction(), { passive: true });

// Teclado: Esc sai do modo atual; WASD/setas andam na 1ª pessoa
const MOVE_KEYS = new Set([
  'w',
  'a',
  's',
  'd',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
]);

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'escape') {
    if (inFps) {
      goOverview();
      return;
    }
    if (tour.active) {
      stopTour({ animateOverview: true });
      return;
    }
    if (selectedRoom !== null) {
      goOverview();
      return;
    }
  }
  if (!inFps) return;
  if (MOVE_KEYS.has(key)) {
    fpsKeys.add(key);
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  fpsKeys.delete(e.key.toLowerCase());
});

window.addEventListener('blur', () => fpsKeys.clear());

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.fov = getResponsiveFov();
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  scene.fog.density = getFogDensity();
});

/* ════════════════════════════════════════════════════════════════
   Loop de animação
   ════════════════════════════════════════════════════════════════ */
const clock = new THREE.Clock();
let firstFrame = true;

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);

  stepTimeTween(dt);
  stepCamTween(dt);

  if (!camTween && tour.active && tour.phase === 'hold') {
    tour.timer -= dt;
    if (tour.timer <= 0) advanceTour();
  }

  if (!camTween && inFps) updateFpsMovement(dt);

  const idleAllowed = !camTween && !introActive && !inFps && !tour.active && controls.enabled;
  if (idleAllowed) {
    idleTimer += dt;
    controls.autoRotate = idleTimer >= IDLE_DELAY;
  } else {
    controls.autoRotate = false;
  }

  if (!camTween && controls.enabled) {
    controls.update(dt);
  }

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    loader.classList.add('is-hidden');
    window.__sceneReady = true;
  }
}

/* ════════════════════════════════════════════════════════════════
   Inicialização
   ════════════════════════════════════════════════════════════════ */
configureOrbitControls();
controls.target.copy(OVERVIEW_TARGET);
updateTourButton(false);
updateFpsUi(false);
setTimeOfDay('dia', true);

// Câmera começa alta e faz o voo de abertura até a vista isométrica
const overview0 = getOverviewView();
const introStartPos = getIntroStart(overview0);
camera.position.copy(introStartPos);
camera.lookAt(overview0.target);

introActive = true;
animateCamera(overview0.pos, overview0.target, 3.0, {
  bezier: false,
  onComplete: () => {
    introActive = false;
    enableOrbit();
  },
});

renderer.setAnimationLoop(animate);

// Gancho de depuração (usado apenas para conferência local)
window.__scene = {
  THREE,
  renderer,
  scene,
  camera,
  controls,
  rooms,
  timeState,
  get time() {
    return currentTime;
  },
  get mode() {
    return inFps ? 'fps' : tour.active ? 'tour' : selectedRoom !== null ? 'room' : 'overview';
  },
  setTimeOfDay,
  startTour,
  stopTour,
  goOverview,
  enterFps,
  getOverviewView,
  getRoomView,
  getFpsSpawn,
  furniture,
};
