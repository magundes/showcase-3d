import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { criarMesaEngenheiro } from '../../shared/mesa-engenheiro.js';

// 1. Configuração de cena, câmera e renderizador
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0c10);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 18, 22);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff5e6, 1.5);
dirLight.position.set(10, 30, 15);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 100;
dirLight.shadow.camera.left = -25;
dirLight.shadow.camera.right = 25;
dirLight.shadow.camera.top = 25;
dirLight.shadow.camera.bottom = -25;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.target.set(0, 0, 0);
controls.enabled = false;

// 2. Mesa de Engenheiro
const mesa = criarMesaEngenheiro(THREE);
scene.add(mesa);

// 3. Modelo 3D da Residência 01
const ESCALA = 0.42;
const ALTURA_PAREDE = 2.8;

const plantaGroup = new THREE.Group();
plantaGroup.name = "ObraResidencia01";
plantaGroup.visible = false;
scene.add(plantaGroup);

const centroX = 8.0;
const centroZ = 7.0;

function toX(x) { return (x - centroX) * ESCALA; }
function toZ(z) { return (z - centroZ) * ESCALA; }

function criarTexturaTijolo() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b86540';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#d4c9b8';
    ctx.lineWidth = 6;
    for (let y = 0; y <= 128; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
        for (let x = ((y / 32) % 2) * 32; x <= 128; x += 64) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
        }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
}

const texturaTijolo = criarTexturaTijolo();
const materialTijolo = new THREE.MeshStandardMaterial({
    color: 0xaa5533, map: texturaTijolo, roughness: 0.8
});

const materialConcreto = new THREE.MeshStandardMaterial({ color: 0x9a9a98, roughness: 0.9 });
const materialMadeiraDeck = new THREE.MeshStandardMaterial({ color: 0x9c6f44, roughness: 0.7 });
const materialAguaPiscina = new THREE.MeshStandardMaterial({ color: 0x33bbff, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 });
const materialBordaPiscina = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.6 });

const PAREDES_JSON = [
    [0, 0, 16, 0], [16, 0, 16, 14], [16, 14, 0, 14], [0, 14, 0, 0],
    [0, 5, 6, 5], [6, 0, 6, 9], [6, 9, 16, 9],
    [10, 0, 10, 5], [6, 5, 11, 5], [11, 5, 11, 9]
];
const ABERTURAS_JSON = [
    { tipo: 'porta', posicao: [3.0, 0.0], largura: 3.0, altura: 2.3 }, // Portão de garagem alargado para 3m
    { tipo: 'porta', posicao: [6.0, 2.5], largura: 0.8, altura: 2.1 },
    { tipo: 'porta', posicao: [8.0, 5.0], largura: 0.8, altura: 2.1 },
    { tipo: 'porta', posicao: [11.0, 7.0], largura: 0.8, altura: 2.1 },
    { tipo: 'janela', posicao: [0.0, 2.5], largura: 1.5, altura: 1.2 },
    { tipo: 'janela', posicao: [16.0, 4.0], largura: 2.0, altura: 1.1 },
    { tipo: 'janela', posicao: [8.0, 14.0], largura: 2.0, altura: 1.1 }
];

const PISCINA = { x: 13.0, z: 11.5, w: 3.5, d: 2.2 };
const DECK = { x: 13.0, z: 12.8, w: 4.5, d: 1.2 };

// InstancedMesh de Tijolos
const brickGeo = new THREE.BoxGeometry(0.4, 0.17, 0.2);
const brickCountMax = 15000;
const instancedBricks = new THREE.InstancedMesh(brickGeo, materialTijolo, brickCountMax);
instancedBricks.castShadow = true;
instancedBricks.receiveShadow = true;
instancedBricks.count = 0;
plantaGroup.add(instancedBricks);

const fundacaoGroup = new THREE.Group();
const baseGeo = new THREE.BoxGeometry(16 * ESCALA, 0.15, 14 * ESCALA);
const baseMesh = new THREE.Mesh(baseGeo, materialConcreto);
baseMesh.position.set(0, 0.075, 0);
baseMesh.receiveShadow = true;
fundacaoGroup.add(baseMesh);
plantaGroup.add(fundacaoGroup);

const telhadoGroup = new THREE.Group();
const lajeGeo = new THREE.BoxGeometry(16 * ESCALA, 0.2, 14 * ESCALA);
const lajeMesh = new THREE.Mesh(lajeGeo, materialConcreto);
lajeMesh.position.set(0, ALTURA_PAREDE + 0.1, 0);
telhadoGroup.add(lajeMesh);
plantaGroup.add(telhadoGroup);
telhadoGroup.visible = false;

const acabamentoGroup = new THREE.Group();
// Piscina (Proposta Estética)
const piscinaAguaGeo = new THREE.BoxGeometry(PISCINA.w * ESCALA, 0.08, PISCINA.d * ESCALA);
const piscinaAguaMesh = new THREE.Mesh(piscinaAguaGeo, materialAguaPiscina);
piscinaAguaMesh.position.set(toX(PISCINA.x), 0.08, toZ(PISCINA.z));
acabamentoGroup.add(piscinaAguaMesh);

const bordaGeo = new THREE.BoxGeometry((PISCINA.w + 0.4) * ESCALA, 0.16, (PISCINA.d + 0.4) * ESCALA);
const bordaMesh = new THREE.Mesh(bordaGeo, materialBordaPiscina);
bordaMesh.position.set(toX(PISCINA.x), 0.04, toZ(PISCINA.z));
acabamentoGroup.add(bordaMesh);

const deckGeo = new THREE.BoxGeometry(DECK.w * ESCALA, 0.12, DECK.d * ESCALA);
const deckMesh = new THREE.Mesh(deckGeo, materialMadeiraDeck);
deckMesh.position.set(toX(DECK.x), 0.06, toZ(DECK.z));
acabamentoGroup.add(deckMesh);

const pisoExternoGeo = new THREE.BoxGeometry(19 * ESCALA, 0.08, 17 * ESCALA);
const pisoExternoMesh = new THREE.Mesh(pisoExternoGeo, materialConcreto);
pisoExternoMesh.position.set(0, 0.04, 0);
acabamentoGroup.add(pisoExternoMesh);

plantaGroup.add(acabamentoGroup);
acabamentoGroup.visible = false;

// Cálculo dos tijolos
let bricksData = [];

function addWallBricks(x1, z1, x2, z2) {
    const len = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
    const dx = (x2 - x1) / len;
    const dz = (z2 - z1) / len;
    const brickLen = 0.4;
    const brickH = 0.17;
    const numBricksX = Math.floor(len / brickLen);
    const numCourses = Math.ceil(ALTURA_PAREDE / brickH);

    for (let c = 0; c < numCourses; c++) {
        const y = c * brickH + brickH / 2;
        const offset = (c % 2) * (brickLen / 2);
        for (let i = 0; i < numBricksX; i++) {
            const u = offset + i * brickLen;
            const cx = x1 + dx * (u + brickLen / 2);
            const cz = z1 + dz * (u + brickLen / 2);

            let blocked = false;
            for (const ab of ABERTURAS_JSON) {
                const ax = ab.posicao[0], az = ab.posicao[1];
                if (Math.abs(ax - cx) < 0.3 && Math.abs(az - cz) < 0.3) {
                    const distAlong = Math.sqrt((cx - ax) ** 2 + (cz - az) ** 2);
                    if (distAlong <= ab.largura / 2) {
                        if (ab.tipo === 'janela' && y >= 1.0 && y <= 1.0 + ab.altura) {
                            blocked = true;
                            break;
                        }
                        if (ab.tipo === 'porta' && y <= ab.altura) {
                            blocked = true;
                            break;
                        }
                    }
                }
            }
            if (!blocked) {
                bricksData.push({ x: cx, y: y, z: cz, rot: Math.atan2(-dz, dx) });
            }
        }
    }
}

PAREDES_JSON.forEach(p => addWallBricks(p[0], p[1], p[2], p[3]));

const dummy = new THREE.Object3D();
const bricksDataOrdenado = bricksData.sort((a, b) => (a.rot - b.rot) || (a.x - b.x) || (a.y - b.y));
const TOTAL_TIJOLOS = bricksDataOrdenado.length;
instancedBricks.count = TOTAL_TIJOLOS;

bricksDataOrdenado.forEach((b, idx) => {
    dummy.position.set(toX(b.x), b.y * ESCALA + 0.15, toZ(b.z));
    dummy.rotation.set(0, b.rot + (Math.random() - 0.5) * 0.02, 0);
    dummy.scale.set(ESCALA, ESCALA, ESCALA);
    dummy.updateMatrix();
    instancedBricks.setMatrixAt(idx, dummy.matrix);
    const corVar = 0.9 + Math.random() * 0.15;
    instancedBricks.setColorAt(idx, new THREE.Color(0xaa5533).multiplyScalar(corVar));
});
instancedBricks.instanceMatrix.needsUpdate = true;
if (instancedBricks.instanceColor) instancedBricks.instanceColor.needsUpdate = true;

// Estado e Timeline
let estado = {
    rodando: false,
    tempo: 0.0,
    velocidade: 1.0
};
const DURACAO_BASE = 20.0;

function atualizarCena() {
    const t = estado.tempo;

    fundacaoGroup.visible = t >= 0.0;
    fundacaoGroup.children.forEach((child) => {
        child.scale.y = Math.min(1, t / 0.15);
        child.position.y = (child.geometry.parameters.height / 2) * Math.min(1, t / 0.15);
    });

    const progressoTijolo = Math.max(0, Math.min(1, (t - 0.2) / (0.7 - 0.2)));
    const countVisivel = Math.floor(progressoTijolo * TOTAL_TIJOLOS);
    instancedBricks.count = countVisivel;

    telhadoGroup.visible = t >= 0.72;
    if (telhadoGroup.visible) {
        const p = Math.min(1, (t - 0.72) / 0.13);
        telhadoGroup.position.y = -3 * (1 - p);
    }

    acabamentoGroup.visible = t >= 0.85;
    if (acabamentoGroup.visible) {
        const p = Math.min(1, (t - 0.85) / 0.15);
        acabamentoGroup.children.forEach(child => {
            child.scale.set(1, 1, 1);
            child.position.y = (child.position.y || 0) * p;
        });
    }

    document.getElementById('brick-counter').innerText = `Tijolos: ${countVisivel}`;

    let faseLabel = "Aguardando início";
    if (t >= 0.0 && t < 0.22) faseLabel = "1. Terraplanagem / Fundação";
    else if (t >= 0.22 && t < 0.72) faseLabel = "2. Alvenaria (Garagem com Portão 3m)";
    else if (t >= 0.72 && t < 0.86) faseLabel = "3. Laje / Cobertura";
    else if (t >= 0.86) faseLabel = "4. Acabamento & Prop. Estética (Piscina/Deck)";
    document.getElementById('phase-label').innerText = faseLabel;
}

let zoomAtivo = false;
let zoomProgresso = 0;
const cameraDestino = new THREE.Vector3(0, 9, 11);
const cameraInicial = new THREE.Vector3(0, 18, 22);

function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function iniciarIntro() {
    zoomAtivo = true;
    zoomProgresso = 0;
    controls.enabled = false;
    document.getElementById('btn-start-intro').style.display = 'none';
    document.getElementById('hud-top').style.display = 'flex';
    document.getElementById('hud-bottom').style.display = 'flex';

    setTimeout(() => {
        plantaGroup.visible = true;
        estado.rodando = true;
        atualizarCena();
    }, 2500);
}

document.getElementById('btn-start-intro').addEventListener('click', iniciarIntro);

document.getElementById('btn-play-pause').addEventListener('click', (e) => {
    estado.rodando = !estado.rodando;
    e.target.innerText = estado.rodando ? '⏸' : '▶';
});

document.getElementById('timeline-slider').addEventListener('input', (e) => {
    estado.tempo = parseFloat(e.target.value) / 100;
    atualizarCena();
});

document.getElementById('speed-select').addEventListener('change', (e) => {
    estado.velocidade = parseFloat(e.target.value);
});

document.querySelectorAll('.phase-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        const phase = parseInt(btn.dataset.phase);
        estado.tempo = [0.0, 0.25, 0.75, 0.9][phase];
        document.getElementById('timeline-slider').value = estado.tempo * 100;
        atualizarCena();
    });
});

document.getElementById('btn-back-to-desk').addEventListener('click', () => {
    plantaGroup.visible = false;
    zoomAtivo = false;
    camera.position.copy(cameraInicial);
    controls.target.set(0,0,0);
    controls.enabled = false;
    document.getElementById('btn-start-intro').style.display = 'block';
    document.getElementById('hud-top').style.display = 'none';
    document.getElementById('hud-bottom').style.display = 'none';
    estado.rodando = false;
});

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);

    if (zoomAtivo && zoomProgresso < 1) {
        zoomProgresso += delta / 2.5;
        const t = easeInOutCubic(Math.min(1, zoomProgresso));
        camera.position.lerpVectors(cameraInicial, cameraDestino, t);
        camera.lookAt(controls.target);
        if (zoomProgresso >= 1) {
            zoomAtivo = false;
            controls.enabled = true;
        }
    }

    if (estado.rodando) {
        estado.tempo += delta * estado.velocidade / DURACAO_BASE;
        if (estado.tempo >= 1) {
            estado.tempo = 1;
            estado.rodando = false;
            document.getElementById('btn-play-pause').innerText = '▶';
        }
        document.getElementById('timeline-slider').value = estado.tempo * 100;
        atualizarCena();
    }

    controls.update();
    renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
