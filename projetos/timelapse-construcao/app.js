/**
 * projetos/timelapse-construcao/app.js
 * Timelapse de construção — Residência 01.
 * FONTE ÚNICA: PLANTA (shared/mesa-engenheiro.js) → folha, pisos, paredes,
 * pilares, aberturas e rótulos usam as MESMAS coordenadas e escala.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { criarMesaEngenheiro, PLANTA, ESCALA, toX, toZ } from '../../shared/mesa-engenheiro.js';

// ════════════════ Renderer / Cena ════════════════
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

// fundo de estúdio com degradê suave
const bgCanvas = document.createElement('canvas');
bgCanvas.width = 16; bgCanvas.height = 512;
{
    const g = bgCanvas.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#2b313d'); gr.addColorStop(0.5, '#20242d'); gr.addColorStop(1, '#15171c');
    g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
}
const texBg = new THREE.CanvasTexture(bgCanvas);
texBg.colorSpace = THREE.SRGBColorSpace;
scene.background = texBg;

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 15.5, 19);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.75;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

// ════════════════ Luz de estúdio ════════════════
scene.add(new THREE.HemisphereLight(0xe8f0fc, 0x4a4238, 1.35));

const dirLight = new THREE.DirectionalLight(0xfff4e2, 2.6);
dirLight.position.set(12, 26, 14);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 90;
dirLight.shadow.camera.left = -22; dirLight.shadow.camera.right = 22;
dirLight.shadow.camera.top = 22; dirLight.shadow.camera.bottom = -22;
dirLight.shadow.bias = -0.0004;
dirLight.shadow.radius = 3;
scene.add(dirLight);

const fill = new THREE.DirectionalLight(0xbcd3ff, 0.55);
fill.position.set(-16, 12, -12);
scene.add(fill);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.target.set(0, 0, 0);
controls.enabled = false;

// ════════════════ Mesa ════════════════
scene.add(criarMesaEngenheiro(THREE));

// ════════════════ Obra ════════════════
const H = PLANTA.altura;               // 2.8 m
const H_M = H * ESCALA;                // 1.176 mundo
const ESP = 0.2;                       // espessura da parede (m)
const PEITORIL = 1.0;                  // soleira da janela (m)
const T_OFFSET = 0.02;                 // offset do reboco (m)

const obra = new THREE.Group();
obra.name = 'ObraResidencia01';
obra.visible = false;
scene.add(obra);

// ───── texturas ─────
function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rep) t.repeat.set(rep[0], rep[1]);
    t.anisotropy = 4;
    return t;
}

// tijolo cerâmico claro + argamassa
const texTijolo = canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#ded5c6'; ctx.fillRect(0, 0, 256, 256); // argamassa
    const fiada = 32, tw = 64;
    for (let f = 0; f < 8; f++) {
        const y = f * fiada;
        const off = (f % 2) * (tw / 2);
        for (let x = -tw; x < 256 + tw; x += tw) {
            const base = 196 + Math.floor(Math.random() * 22);
            ctx.fillStyle = `rgb(${base}, ${Math.floor(base * 0.56)}, ${Math.floor(base * 0.38)})`;
            ctx.fillRect(x + off + 2, y + 2, tw - 4, fiada - 4);
            ctx.fillStyle = 'rgba(0,0,0,0.05)';
            ctx.fillRect(x + off + 2, y + fiada - 5, tw - 4, 3);
        }
    }
});

const texConcreto = canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#a9a8a3'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
        const v = 150 + Math.random() * 50;
        ctx.fillStyle = `rgba(${v},${v},${v - 4},0.25)`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
});

const texDeck = canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#a8763f'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
        ctx.strokeStyle = `rgba(80,50,25,${0.1 + Math.random() * 0.12})`;
        ctx.lineWidth = 1 + Math.random();
        const y = Math.random() * 256;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y + (Math.random() - 0.5) * 6); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
}, [2, 1]);

const texAgua = canvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#2ea8d6'; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.1})`;
        ctx.beginPath(); const y = Math.random() * 128;
        ctx.moveTo(0, y); ctx.bezierCurveTo(40, y + 6, 80, y - 6, 128, y); ctx.stroke();
    }
});

const matTijolo = new THREE.MeshStandardMaterial({ map: texTijolo, roughness: 0.92 });
const matConcreto = new THREE.MeshStandardMaterial({ map: texConcreto, roughness: 0.95 });
const matReboco = new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.85 });
const matDeck = new THREE.MeshStandardMaterial({ map: texDeck, roughness: 0.78 });
const matAgua = new THREE.MeshStandardMaterial({ map: texAgua, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.9 });
const matBorda = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.55 });
const matVidro = new THREE.MeshStandardMaterial({ color: 0x9ec7dd, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.42 });
const matCaixilho = new THREE.MeshStandardMaterial({ color: 0xece8e0, roughness: 0.5, metalness: 0.2 });

// ───── geometria dos vãos (classificar abertura por parede) ─────
function orientacaoAbertura(ab) {
    const [ax, az] = ab.posicao;
    let melhor = null, melhorD = Infinity;
    PLANTA.paredes.forEach(([x1, z1, x2, z2]) => {
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
        const ux = dx / len, uz = dz / len;
        const rx = ax - x1, rz = az - z1;
        const t = rx * ux + rz * uz;
        const perp = Math.abs(rx * -uz + rz * ux);
        if (perp < 0.35 && t >= -0.5 && t <= len + 0.5 && perp < melhorD) {
            melhorD = perp;
            melhor = { ux, uz, len };
        }
    });
    return melhor;
}

const ABERT = PLANTA.aberturas.map(ab => ({ ...ab, o: orientacaoAbertura(ab) }));

// ───── pisos coloridos por cômodo + fundação ─────
const fundacaoGroup = new THREE.Group();
const baseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(PLANTA.largura * ESCALA, 0.15, PLANTA.profundidade * ESCALA),
    matConcreto
);
baseMesh.position.set(0, 0.075, 0);
baseMesh.castShadow = baseMesh.receiveShadow = true;
fundacaoGroup.add(baseMesh);

const pisosGroup = new THREE.Group();
PLANTA.comodos.forEach(c => {
    c.rects.forEach(([x1, z1, x2, z2]) => {
        // satura um pouco a cor do piso no 3D (a luz de estúdio clareia demais)
        const col = new THREE.Color(c.cor);
        const hsl = {};
        col.getHSL(hsl);
        col.setHSL(hsl.h, Math.min(1, hsl.s * 1.8), Math.max(0.05, hsl.l * 0.84));
        const m = new THREE.Mesh(
            new THREE.BoxGeometry((x2 - x1) * ESCALA - 0.02, 0.03, (z2 - z1) * ESCALA - 0.02),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })
        );
        m.position.set(toX((x1 + x2) / 2), 0.17, toZ((z1 + z2) / 2));
        m.receiveShadow = true;
        pisosGroup.add(m);
    });
});
fundacaoGroup.add(pisosGroup);
obra.add(fundacaoGroup);

// ───── pilares e cintas de concreto ─────
const estruturaGroup = new THREE.Group();
const P = ESP;
const pontos = new Set();
PLANTA.paredes.forEach(([x1, z1, x2, z2]) => {
    pontos.add(`${x1},${z1}`); pontos.add(`${x2},${z2}`);
});
[[6, 0], [10, 0], [6, 9], [16, 9], [6, 5], [11, 5], [11, 9]].forEach(p => pontos.add(`${p[0]},${p[1]}`));
pontos.forEach(key => {
    const [px, pz] = key.split(',').map(Number);
    const pilar = new THREE.Mesh(new THREE.BoxGeometry(P * ESCALA, H_M, P * ESCALA), matConcreto);
    pilar.position.set(toX(px), 0.15 + H_M / 2, toZ(pz));
    pilar.castShadow = pilar.receiveShadow = true;
    estruturaGroup.add(pilar);
});
PLANTA.paredes.forEach(([x1, z1, x2, z2]) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cinta = new THREE.Mesh(new THREE.BoxGeometry(len * ESCALA + P * ESCALA, 0.16, ESP * ESCALA), matConcreto);
    cinta.position.set(toX((x1 + x2) / 2), 0.15 + H_M, toZ((z1 + z2) / 2));
    cinta.rotation.y = Math.atan2(-(z2 - z1), x2 - x1);
    cinta.castShadow = cinta.receiveShadow = true;
    estruturaGroup.add(cinta);
});
obra.add(estruturaGroup);

// ───── alvenaria: tijolos em InstancedMesh ─────
const brickGeo = new THREE.BoxGeometry(0.4, 0.17, ESP);
const MAX_TIJOLOS = 15000;
const instancedBricks = new THREE.InstancedMesh(brickGeo, matTijolo, MAX_TIJOLOS);
instancedBricks.castShadow = instancedBricks.receiveShadow = true;
instancedBricks.count = 0;
obra.add(instancedBricks);

const tijolos = [];
function calcularTijolos() {
    PLANTA.paredes.forEach(([x1, z1, x2, z2]) => {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const dx = (x2 - x1) / len, dz = (z2 - z1) / len;
        const bLen = 0.4, bH = 0.17;
        const nX = Math.floor(len / bLen);
        const nC = Math.ceil(H / bH);
        for (let c = 0; c < nC; c++) {
            const y = c * bH + bH / 2;
            const off = (c % 2) * (bLen / 2);
            for (let i = 0; i < nX; i++) {
                const u = off + i * bLen;
                const cx = x1 + dx * (u + bLen / 2);
                const cz = z1 + dz * (u + bLen / 2);
                let bloqueado = false;
                for (const ab of ABERT) {
                    if (!ab.o) continue;
                    const rx = cx - ab.posicao[0], rz = cz - ab.posicao[1];
                    const dl = Math.abs(rx * ab.o.ux + rz * ab.o.uz);
                    const dp = Math.abs(rx * -ab.o.uz + rz * ab.o.ux);
                    if (dp < ESP / 2 + 0.05 && dl <= ab.largura / 2) {
                        if (ab.tipo === 'janela' && y >= PEITORIL && y <= PEITORIL + ab.altura) { bloqueado = true; break; }
                        if ((ab.tipo === 'porta' || ab.tipo === 'portao') && y <= ab.altura) { bloqueado = true; break; }
                    }
                }
                if (!bloqueado) tijolos.push({ x: cx, y, z: cz, rot: Math.atan2(-dz, dx) });
            }
        }
    });
    tijolos.sort((a, b) => (a.rot - b.rot) || (a.x - b.x) || (a.y - b.y));
}
calcularTijolos();

const dummy = new THREE.Object3D();
const corBase = new THREE.Color(0xd2a17a);
const TOTAL = tijolos.length;
tijolos.forEach((b, i) => {
    dummy.position.set(toX(b.x), 0.15 + b.y * ESCALA, toZ(b.z));
    dummy.rotation.set(0, b.rot + (Math.random() - 0.5) * 0.02, 0);
    dummy.scale.set(ESCALA, ESCALA, ESCALA);
    dummy.updateMatrix();
    instancedBricks.setMatrixAt(i, dummy.matrix);
    instancedBricks.setColorAt(i, corBase.clone().multiplyScalar(0.92 + Math.random() * 0.14));
});
instancedBricks.instanceMatrix.needsUpdate = true;
if (instancedBricks.instanceColor) instancedBricks.instanceColor.needsUpdate = true;

// ───── reboco com offset (sem z-fighting) ─────
const rebocoGroup = new THREE.Group();
rebocoGroup.visible = false;
PLANTA.paredes.forEach(([x1, z1, x2, z2]) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(-(z2 - z1), x2 - x1);
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(len * ESCALA, H_M, (ESP + 2 * T_OFFSET) * ESCALA),
        matReboco
    );
    mesh.position.set(toX((x1 + x2) / 2), 0.15 + H_M / 2, toZ((z1 + z2) / 2));
    mesh.rotation.y = ang;
    mesh.castShadow = mesh.receiveShadow = true;
    rebocoGroup.add(mesh);
});
obra.add(rebocoGroup);

// ───── vergas / contravergas / caixilhos / vidro ─────
const esquadriaGroup = new THREE.Group();
ABERT.forEach(ab => {
    if (!ab.o) return;
    const ang = Math.atan2(-ab.o.uz, ab.o.ux);
    const lw = ab.largura * ESCALA;
    const [ax, az] = ab.posicao;

    if (ab.tipo === 'janela') {
        const topo = Math.min(H, PEITORIL + ab.altura);
        const soleira = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.12, 0.07, ESP * ESCALA + 0.06), matConcreto);
        soleira.position.set(toX(ax), 0.15 + PEITORIL * ESCALA, toZ(az));
        soleira.rotation.y = ang;
        esquadriaGroup.add(soleira);

        const verga = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.12, 0.1, ESP * ESCALA + 0.06), matConcreto);
        verga.position.set(toX(ax), 0.15 + topo * ESCALA + 0.05, toZ(az));
        verga.rotation.y = ang;
        esquadriaGroup.add(verga);

        const hJ = ab.altura * ESCALA;
        const yc = 0.15 + (PEITORIL + ab.altura / 2) * ESCALA;
        [0, 1].forEach(i => {
            const barra = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.05, 0.1), matCaixilho);
            barra.position.set(toX(ax), 0.15 + (PEITORIL + (i ? ab.altura : 0)) * ESCALA, toZ(az));
            barra.rotation.y = ang;
            esquadriaGroup.add(barra);
        });
        [-1, 1].forEach(s => {
            const barra = new THREE.Mesh(new THREE.BoxGeometry(0.05, hJ, 0.1), matCaixilho);
            barra.position.set(
                toX(ax) + ab.o.ux * (lw / 2) * s,
                yc,
                toZ(az) + ab.o.uz * (lw / 2) * s
            );
            barra.rotation.y = ang;
            esquadriaGroup.add(barra);
        });
        const vidro = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.05, hJ - 0.05, 0.02), matVidro);
        vidro.position.set(toX(ax), yc, toZ(az));
        vidro.rotation.y = ang;
        esquadriaGroup.add(vidro);
        return;
    }

    // porta / portão: verga (lintel) e contraverga (soleira)
    const topo = Math.min(H, ab.altura);
    const verga = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.12, 0.12, ESP * ESCALA + 0.06), matConcreto);
    verga.position.set(toX(ax), 0.15 + topo * ESCALA + 0.06, toZ(az));
    verga.rotation.y = ang;
    esquadriaGroup.add(verga);

    const soleira = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.12, 0.04, ESP * ESCALA + 0.06), matConcreto);
    soleira.position.set(toX(ax), 0.15 + 0.02, toZ(az));
    soleira.rotation.y = ang;
    esquadriaGroup.add(soleira);
});
obra.add(esquadriaGroup);

// ───── laje: oculta por padrão (ver cômodos); cinta de topo opcional ─────
const lajeGroup = new THREE.Group();
const lajeMesh = new THREE.Mesh(
    new THREE.BoxGeometry((PLANTA.largura + 0.3) * ESCALA, 0.22, (PLANTA.profundidade + 0.3) * ESCALA),
    new THREE.MeshStandardMaterial({ map: texConcreto, roughness: 0.95, transparent: true, opacity: 0.55 })
);
lajeMesh.position.set(0, 0.15 + H_M + 0.22, 0);
lajeMesh.castShadow = true;
lajeMesh.receiveShadow = true;
lajeGroup.add(lajeMesh);
lajeGroup.visible = false;   // default: em corte para ver os cômodos
obra.add(lajeGroup);

// ───── acabamento: piscina, deck, piso externo ─────
const acabamentoGroup = new THREE.Group();
const pisoExt = new THREE.Mesh(
    new THREE.BoxGeometry((PLANTA.largura + 4.5) * ESCALA, 0.06, (PLANTA.profundidade + 2.5) * ESCALA),
    new THREE.MeshStandardMaterial({ color: 0xcfc9bd, roughness: 0.95 })
);
pisoExt.position.set(0.6, 0.03, 0);
pisoExt.receiveShadow = true;
acabamentoGroup.add(pisoExt);

const PISC = PLANTA.piscina, DECK = PLANTA.deck;
const bordaPisc = new THREE.Mesh(new THREE.BoxGeometry((PISC.w + 0.3) * ESCALA, 0.10, (PISC.d + 0.3) * ESCALA), matBorda);
bordaPisc.position.set(toX(PISC.x), 0.10, toZ(PISC.z)); bordaPisc.castShadow = true;
acabamentoGroup.add(bordaPisc);
const agua = new THREE.Mesh(new THREE.BoxGeometry(PISC.w * ESCALA, 0.06, PISC.d * ESCALA), matAgua);
agua.position.set(toX(PISC.x), 0.15, toZ(PISC.z));
acabamentoGroup.add(agua);
const deck = new THREE.Mesh(new THREE.BoxGeometry(DECK.w * ESCALA, 0.08, DECK.d * ESCALA), matDeck);
deck.position.set(toX(DECK.x), 0.11, toZ(DECK.z));
deck.castShadow = deck.receiveShadow = true;
acabamentoGroup.add(deck);
obra.add(acabamentoGroup);
acabamentoGroup.visible = false;

// ───── rótulos dos cômodos (sprites 3D) ─────
function criarRotulo(texto) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(15,23,42,0.78)';
    g.beginPath(); g.roundRect ? g.roundRect(4, 24, 504, 80, 16) : g.rect(4, 24, 504, 80); g.fill();
    g.font = 'bold 44px Inter, system-ui, sans-serif';
    g.fillStyle = '#f8fafc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texto, 256, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(1.5, 0.375, 1);
    return sp;
}
const rotulosGroup = new THREE.Group();
rotulosGroup.visible = false;
PLANTA.comodos.forEach(c => {
    const sp = criarRotulo(c.nome);
    sp.position.set(toX(c.centro[0]), 0.45, toZ(c.centro[1]));
    rotulosGroup.add(sp);
});
obra.add(rotulosGroup);

// ════════════════ Câmera cinematográfica ════════════════
const cameraInicial = new THREE.Vector3(0, 15.5, 19);
const cameraDestino = new THREE.Vector3(0, 9, 11);
const cameraAcabamento = new THREE.Vector3(5.5, 7.0, 9.5);
const targetAcabamento = new THREE.Vector3(1.4, 0.4, 5.0);

// ════════════════ Estado / timeline ════════════════
const estado = { rodando: false, tempo: 0.0, velocidade: 1.0 };
const DURACAO_BASE = 20.0;

function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

// toggle cobertura
window.toggleCobertura = function () {
    lajeGroup.visible = !lajeGroup.visible;
    return lajeGroup.visible;
};
window.mostrarRotulos = true;

function atualizarCena() {
    const t = estado.tempo;

    // 1. fundação / pisos
    const pf = Math.max(0.001, Math.min(1, t / 0.15));
    fundacaoGroup.visible = t >= 0;
    baseMesh.scale.y = pf;
    baseMesh.position.y = 0.075 * pf;
    pisosGroup.visible = t >= 0.12;

    // 2. estrutura (pilares + cintas)
    estruturaGroup.visible = t >= 0.05;

    // 3. tijolos
    const prog = Math.max(0, Math.min(1, (t - 0.2) / (0.65 - 0.2)));
    instancedBricks.count = Math.floor(prog * TOTAL);

    // 4. reboco (fase 4) – cobre os tijolos com offset, tijolo some
    const acab = t >= 0.82;
    instancedBricks.visible = !acab;
    rebocoGroup.visible = acab;
    acabamentoGroup.visible = acab;
    esquadriaGroup.visible = t >= 0.35;
    rotulosGroup.visible = t >= 0.30 && window.mostrarRotulos;

    // laje só quando o usuário pedir (toggle) e no fim
    if (lajeGroup.visible && t < 0.70) lajeGroup.visible = false;

    document.getElementById('brick-counter').innerText = acab
        ? 'Tijolos: Concluído (Reboco)'
        : `Tijolos: ${instancedBricks.count}`;

    let label = 'Aguardando início';
    if (t < 0.20) label = '1. Terraplanagem / Fundação';
    else if (t < 0.70) label = '2. Alvenaria (vão de garagem 3,0 m)';
    else if (t < 0.82) label = '3. Cinta / Cobertura';
    else label = '4. Reboco, Piscina e Deck';
    document.getElementById('phase-label').innerText = label;

    document.querySelectorAll('.phase-tab').forEach(btn => {
        const ph = parseInt(btn.dataset.phase);
        const ranges = [[0, 0.20], [0.20, 0.70], [0.70, 0.82], [0.82, 1.01]];
        const [a, b] = ranges[ph];
        btn.classList.toggle('active', t >= a && t < b);
    });
}

let zoomAtivo = false, zoomProgresso = 0;
let zoomPara = cameraDestino.clone();

function iniciarIntro() {
    zoomAtivo = true; zoomProgresso = 0;
    zoomPara.copy(cameraDestino);
    controls.enabled = false;
    document.getElementById('btn-start-intro').style.display = 'none';
    document.getElementById('hud-top').style.display = 'flex';
    document.getElementById('hud-bottom').style.display = 'flex';
    setTimeout(() => {
        obra.visible = true;
        estado.rodando = true;
        atualizarCena();
    }, 2500);
}

document.getElementById('btn-start-intro').addEventListener('click', iniciarIntro);

document.getElementById('btn-play-pause').addEventListener('click', (e) => {
    estado.rodando = !estado.rodando;
    e.currentTarget.innerText = estado.rodando ? '⏸' : '▶';
});

document.getElementById('timeline-slider').addEventListener('input', (e) => {
    estado.tempo = parseFloat(e.target.value) / 100;
    atualizarCena();
});

document.getElementById('speed-select').addEventListener('change', (e) => {
    estado.velocidade = parseFloat(e.target.value);
});

function irParaFase(phase) {
    estado.tempo = [0.0, 0.25, 0.75, 0.92][phase];
    document.getElementById('timeline-slider').value = estado.tempo * 100;
    if (phase === 3) {
        zoomPara.copy(cameraAcabamento);
        camera.position.copy(cameraAcabamento);
        controls.target.copy(targetAcabamento);
        camera.lookAt(targetAcabamento);
    } else {
        zoomPara.copy(cameraDestino);
        controls.target.set(0, 0, 0);
    }
    atualizarCena();
}

document.querySelectorAll('.phase-tab').forEach(btn => {
    btn.addEventListener('click', () => irParaFase(parseInt(btn.dataset.phase)));
});

document.getElementById('btn-toggle-cobertura').addEventListener('click', (e) => {
    const vis = window.toggleCobertura();
    e.currentTarget.innerText = vis ? 'Ocultar cobertura' : 'Mostrar cobertura';
});

document.getElementById('btn-back-to-desk').addEventListener('click', () => {
    obra.visible = false;
    zoomAtivo = false;
    camera.position.copy(cameraInicial);
    controls.target.set(0, 0, 0);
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
        camera.position.lerpVectors(cameraInicial, zoomPara, t);
        camera.lookAt(controls.target);
        if (zoomProgresso >= 1) { zoomAtivo = false; controls.enabled = true; }
    }

    if (estado.rodando) {
        estado.tempo += delta * estado.velocidade / DURACAO_BASE;
        if (estado.tempo >= 1) {
            estado.tempo = 1; estado.rodando = false;
            zoomPara.copy(cameraAcabamento);
            controls.target.copy(targetAcabamento);
            camera.position.copy(cameraAcabamento);
            camera.lookAt(targetAcabamento);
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

window.__scene = { scene, camera, renderer, controls, obra, estado, atualizarCena, irParaFase, lajeGroup };
window.__sceneReady = true;
