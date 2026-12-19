/**
 * shared/mesa-engenheiro.js
 * Mesa de engenheiro (tampo de madeira procedural, luminária com SpotLight,
 * folha de planta desenhada 1:1 com o 3D, esquadro, escalímetro e caneca real).
 *
 * FONTE ÚNICA DE VERDADE: export PLANTA. A folha desenhada e a obra 3D usam o
 * mesmo array de paredes/aberturas/cômodos e a mesma escala → nada desalinha.
 *
 * Recebe THREE por parâmetro (compatível r128 e 0.164).
 */

export const ESCALA = 0.42;          // 1 m da planta = 0.42 unidade de mundo
export const FOLHA_MUNDO = 8.115;    // tamanho da folha em mundo (16m * 0.42 * 1024/848)

export const PLANTA = {
    largura: 16.0,
    profundidade: 14.0,
    altura: 2.8,
    // [x1, z1, x2, z2] em metros de planta
    paredes: [
        [0, 0, 16, 0], [16, 0, 16, 14], [16, 14, 0, 14], [0, 14, 0, 0],
        [0, 5, 6, 5], [6, 0, 6, 9], [6, 9, 16, 9],
        [10, 0, 10, 5], [6, 5, 11, 5], [11, 5, 11, 9]
    ],
    // pos: centro do vão sobre a parede (metros de planta)
    aberturas: [
        { tipo: 'portao', posicao: [3.0, 0.0], largura: 3.0, altura: 2.4 }, // garagem (vão 3,0 m)
        { tipo: 'porta', posicao: [6.0, 2.5], largura: 0.8, altura: 2.1 },
        { tipo: 'porta', posicao: [8.0, 5.0], largura: 0.8, altura: 2.1 },
        { tipo: 'porta', posicao: [11.0, 7.0], largura: 0.8, altura: 2.1 },
        { tipo: 'janela', posicao: [0.0, 2.5], largura: 1.5, altura: 1.2 },
        { tipo: 'janela', posicao: [16.0, 4.0], largura: 2.0, altura: 1.1 },
        { tipo: 'janela', posicao: [8.0, 14.0], largura: 2.0, altura: 1.1 }
    ],
    // Ambientes: [x1,z1,x2,z2] em metros de planta, SEM sobreposição (derivados das
    // paredes reais). `rects` permite L (Sala de Estar). `centro` = posição do rótulo.
    comodos: [
        { nome: 'Garagem', centro: [3.0, 2.5], rects: [[0, 0, 6, 5]], cor: '#d8b98a' },
        { nome: 'Cozinha', centro: [8.0, 2.5], rects: [[6, 0, 10, 5]], cor: '#9fc4b0' },
        { nome: 'Circulação', centro: [8.5, 7.0], rects: [[6, 5, 11, 9]], cor: '#d9d4c7' },
        { nome: 'Sala de Estar', centro: [13.1, 3.2], rects: [[10, 0, 16, 5], [11, 5, 16, 9]], cor: '#e0b98a' },
        { nome: 'Área Gourmet', centro: [3.0, 9.5], rects: [[0, 5, 6, 14]], cor: '#cfc3a8' },
        { nome: 'Suíte Master', centro: [13.5, 11.5], rects: [[11, 9, 16, 14]], cor: '#a9b6d6' },
        { nome: 'Circulação', centro: [8.5, 11.5], rects: [[6, 9, 11, 14]], cor: '#d9d4c7' }
    ],
    // proposta estética (não existe no JSON da planta)
    piscina: { x: 19.0, z: 11.5, w: 3.5, d: 2.2 },
    deck: { x: 19.0, z: 12.8, w: 4.5, d: 1.2 }
};

// ───────────── helpers de projeção planta → mundo ─────────────
export function toX(x) { return (x - PLANTA.largura / 2) * ESCALA; }
export function toZ(z) { return (z - PLANTA.profundidade / 2) * ESCALA; }

// ───────────── textura de madeira ─────────────
function texturaMadeira(THREE) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#6b4426'; g.fillRect(0, 0, 512, 512);
    // tábuas
    for (let f = 0; f < 4; f++) {
        const fh = 128;
        g.fillStyle = f % 2 ? '#7d5230' : '#6b4426';
        g.fillRect(0, f * fh, 512, fh);
        g.strokeStyle = 'rgba(40,24,12,0.35)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, f * fh); g.lineTo(512, f * fh); g.stroke();
    }
    for (let i = 0; i < 260; i++) {
        g.strokeStyle = Math.random() > 0.5 ? 'rgba(38,24,12,0.20)' : 'rgba(170,120,70,0.16)';
        g.lineWidth = 0.6 + Math.random() * 1.4;
        const y = Math.random() * 512;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(170, y + 12, 340, y - 12, 512, y + (Math.random() - 0.5) * 10);
        g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.anisotropy = 4;
    return t;
}

// rough map simples
function texturaRugosidade(THREE) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
        g.fillStyle = Math.random() > 0.5 ? 'rgba(60,60,60,0.35)' : 'rgba(190,190,190,0.35)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 12, 1 + Math.random() * 2);
    }
    return new THREE.CanvasTexture(c);
}

// ───────────── folha de planta (canvas 1024²) ─────────────
function desenharPlanta(canvas, S) {
    const W = 1024, H = 1024;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f6f4ec'; ctx.fillRect(0, 0, W, H);

    // desenho 1:1 com o 3D: 848 px = 16 m em x; 742 px = 14 m em z
    const DRAW = 848;
    const DRAW_Y = DRAW * S.profundidade / S.largura; // 742
    const MX = (W - DRAW) / 2;      // 88
    const MY = (H - DRAW_Y) / 2;    // 141
    const px = (v) => MX + (v / S.largura) * DRAW;
    const py = (v) => MY + (v / S.profundidade) * DRAW_Y;

    // moldura
    ctx.strokeStyle = '#1f2a33'; ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, W - 60, H - 60);
    ctx.lineWidth = 1; ctx.strokeRect(40, 40, W - 80, H - 80);

    // grid
    ctx.strokeStyle = '#e6e1d6'; ctx.lineWidth = 1;
    for (let x = MX; x <= MX + DRAW; x += 32) { ctx.beginPath(); ctx.moveTo(x, MY); ctx.lineTo(x, MY + DRAW_Y); ctx.stroke(); }
    for (let y = MY; y <= MY + DRAW_Y; y += 32) { ctx.beginPath(); ctx.moveTo(MX, y); ctx.lineTo(MX + DRAW, y); ctx.stroke(); }

    // pisos dos cômodos (cores leves) — um retângulo por rect (suporta L)
    S.comodos.forEach(c => {
        ctx.fillStyle = c.cor; ctx.globalAlpha = 0.55;
        c.rects.forEach(([x1, z1, x2, z2]) => {
            ctx.fillRect(px(x1), py(z1), ((x2 - x1) / S.largura) * DRAW, ((z2 - z1) / S.profundidade) * DRAW_Y);
        });
        ctx.globalAlpha = 1;
    });

    // paredes
    ctx.strokeStyle = '#111a22'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    S.paredes.forEach(p => {
        ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(p[2]), py(p[3])); ctx.stroke();
    });

    // aberturas
    S.aberturas.forEach(ab => {
        const [ax, az] = ab.posicao;
        // orientar pelo segmento mais próximo
        let ang = 0;
        S.paredes.forEach(([x1, z1, x2, z2]) => {
            const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
            const ux = dx / len, uz = dz / len;
            const rx = ax - x1, rz = az - z1;
            const t = rx * ux + rz * uz;
            const perp = Math.abs(rx * -uz + rz * ux);
            if (perp < 0.35 && t >= -0.5 && t <= len + 0.5) ang = Math.atan2(uz, ux);
        });
        const half = ab.largura / 2;
        const cx = px(ax), cy = py(az);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        const w = (ab.largura / S.largura) * DRAW;
        const h = Math.max(6, 0.2 / S.profundidade * DRAW_Y);
        ctx.fillStyle = ab.tipo === 'janela' ? '#2596c4' : '#f6f4ec';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = '#111a22'; ctx.lineWidth = 2;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        ctx.restore();
    });

    // piscina (proposta) tracejada
    ctx.strokeStyle = '#2b8fb8'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
    ctx.strokeRect(px(S.piscina.x - S.piscina.w / 2), py(S.piscina.z - S.piscina.d / 2),
        (S.piscina.w / S.largura) * DRAW, (S.piscina.d / S.profundidade) * DRAW_Y);
    ctx.setLineDash([]);

    // rótulos
    ctx.font = 'bold 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#33414d'; ctx.textAlign = 'center';
    S.comodos.forEach(c => {
        ctx.fillText(c.nome.toUpperCase(), px(c.centro[0]), py(c.centro[1]) + 6);
    });

    //──────── cotas gerais nas margens ────────
    ctx.fillStyle = '#33414d';
    ctx.strokeStyle = '#33414d';
    ctx.lineWidth = 1.5;
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';

    // cota horizontal (topo) — 16,0 m
    const ycota = MY - 26;
    ctx.beginPath(); ctx.moveTo(px(0), ycota); ctx.lineTo(px(16), ycota); ctx.stroke();
    [0, 4, 8, 12, 16].forEach(v => {
        ctx.beginPath(); ctx.moveTo(px(v), ycota - 7); ctx.lineTo(px(v), ycota + 7); ctx.stroke();
    });
    ctx.textAlign = 'center';
    ctx.fillText('16,00 m', (px(0) + px(16)) / 2, ycota - 12);

    // cota vertical (esquerda) — 14,0 m
    const xcota = MX - 26;
    ctx.beginPath(); ctx.moveTo(xcota, py(0)); ctx.lineTo(xcota, py(14)); ctx.stroke();
    [0, 3.5, 7, 10.5, 14].forEach(v => {
        ctx.beginPath(); ctx.moveTo(xcota - 7, py(v)); ctx.lineTo(xcota + 7, py(v)); ctx.stroke();
    });
    // texto da cota fora da linha (rotacionado, deslocado para a esquerda)
    ctx.save();
    ctx.translate(xcota - 22, (py(0) + py(14)) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('14,00 m', 0, 0);
    ctx.restore();

    // cota direita — 14,00 m
    const xcotaR = MX + DRAW + 26;
    ctx.beginPath(); ctx.moveTo(xcotaR, py(0)); ctx.lineTo(xcotaR, py(14)); ctx.stroke();
    [0, 5, 9, 14].forEach(v => {
        ctx.beginPath(); ctx.moveTo(xcotaR - 7, py(v)); ctx.lineTo(xcotaR + 7, py(v)); ctx.stroke();
    });
    ctx.save();
    ctx.translate(xcotaR + 22, (py(0) + py(14)) / 2);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('14,00 m', 0, 0);
    ctx.restore();

    // linha de corte A-A (eixo transversal, fora dos rótulos: entre z=5 e z=9)
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.5; ctx.setLineDash([12, 6]);
    const zcorte = 12.2; // faixa livre (acima da área gourmet/suíte, abaixo da parede z=9)
    ctx.beginPath(); ctx.moveTo(px(0) - 40, py(zcorte)); ctx.lineTo(px(16) + 40, py(zcorte)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A', px(0) - 48, py(zcorte) + 6);
    ctx.fillText('A', px(16) + 48, py(zcorte) + 6);

    // título no topo da folha (fora da área do desenho)
    ctx.fillStyle = '#111a22';
    ctx.font = 'bold 22px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('RESIDÊNCIA 01', 56, 78);
    ctx.font = '13px Inter, sans-serif';
    ctx.fillStyle = '#556677';
    ctx.fillText('PLANTA BAIXA  —  TÉRREO', 56, 100);

    // norte (canto superior direito)
    const nx = W - 90, ny = 92;
    ctx.strokeStyle = '#1f2a33'; ctx.fillStyle = '#1f2a33'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(nx, ny - 26); ctx.lineTo(nx, ny + 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(nx, ny - 26); ctx.lineTo(nx - 8, ny - 8); ctx.lineTo(nx + 8, ny - 8); ctx.closePath(); ctx.fill();
    ctx.font = 'bold 15px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('N', nx, ny + 40);

    // quadro de áreas (canto inferior esquerdo) — agregado por nome, sem sobreposição
    const ax0 = 56, ay0 = 776;
    ctx.fillStyle = '#fff'; ctx.fillRect(ax0, ay0, 300, 184);
    ctx.strokeStyle = '#1f2a33'; ctx.lineWidth = 2; ctx.strokeRect(ax0, ay0, 300, 184);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#111a22'; ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('QUADRO DE ÁREAS', ax0 + 12, ay0 + 22);
    ctx.font = '12px Inter, sans-serif'; ctx.fillStyle = '#445566';
    let yy = ay0 + 44;
    let totalArea = 0;
    const porNome = new Map();
    S.comodos.forEach(c => {
        const a = c.rects.reduce((s, [x1, z1, x2, z2]) => s + (x2 - x1) * (z2 - z1), 0);
        totalArea += a;
        porNome.set(c.nome, (porNome.get(c.nome) || 0) + a);
    });
    porNome.forEach((a, nome) => {
        ctx.textAlign = 'left';
        ctx.fillText(nome, ax0 + 12, yy);
        ctx.textAlign = 'right';
        ctx.fillText(`${a.toFixed(1).replace('.', ',')} m²`, ax0 + 288, yy);
        yy += 18;
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#111a22'; ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText(`Área total: ${totalArea.toFixed(1).replace('.', ',')} m²`, ax0 + 12, ay0 + 172);

    //──────── legenda ────────
    const LW = 300, LH = 112;
    const lx = W - 60 - LW, ly = H - 60 - LH;
    ctx.fillStyle = '#fff'; ctx.fillRect(lx, ly, LW, LH);
    ctx.strokeStyle = '#1f2a33'; ctx.lineWidth = 2; ctx.strokeRect(lx, ly, LW, LH);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#111a22'; ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('PROJETO: RESIDÊNCIA 01', lx + 12, ly + 24);
    ctx.font = '12px Inter, sans-serif'; ctx.fillStyle = '#556677';
    ctx.fillText('ESCALA 1:100  •  16,0 × 14,0 m', lx + 12, ly + 46);
    ctx.fillStyle = '#2b8fb8';
    ctx.fillText('— Piscina/deck: proposta estética', lx + 12, ly + 68);
    ctx.fillStyle = '#556677';
    ctx.fillText('— Portão garagem: 3,0 m', lx + 12, ly + 88);
    ctx.fillStyle = '#8899a6';
    ctx.fillText('COTAS EM METROS', lx + 12, ly + 106);
}

export function criarMesaEngenheiro(THREE) {
    const grupo = new THREE.Group();
    grupo.name = 'MesaEngenheiro';

    // Tampo de madeira
    const tampoMat = new THREE.MeshStandardMaterial({
        map: texturaMadeira(THREE),
        roughnessMap: texturaRugosidade(THREE),
        roughness: 0.72, metalness: 0.02
    });
    const tampo = new THREE.Mesh(new THREE.BoxGeometry(22, 0.8, 16), tampoMat);
    tampo.position.y = -0.4;
    tampo.castShadow = tampo.receiveShadow = true;
    grupo.add(tampo);

    // Pés
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.35, metalness: 0.85 });
    const peGeo = new THREE.CylinderGeometry(0.35, 0.42, 7, 16);
    [[-10.2, -3.9, -7.2], [10.2, -3.9, -7.2], [-10.2, -3.9, 7.2], [10.2, -3.9, 7.2]].forEach(p => {
        const pe = new THREE.Mesh(peGeo, metal);
        pe.position.set(...p); pe.castShadow = true; grupo.add(pe);
    });

    // Luminária articulada + SpotLight
    const baseLamp = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.28, 32), metal);
    baseLamp.position.set(-7, 0.14, -4); baseLamp.castShadow = true; grupo.add(baseLamp);
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 12), metal);
    h1.position.set(-6.1, 1.95, -4); h1.rotation.z = -0.59; h1.castShadow = true; grupo.add(h1);
    const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 3.0, 12), metal);
    h2.position.set(-3.5, 3.55, -4); h2.rotation.z = 1.03; h2.castShadow = true; grupo.add(h2);
    const cupula = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 1.5, 28, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide })
    );
    cupula.position.set(-2.2, 3.4, -4); cupula.rotation.z = 0.55; cupula.castShadow = true; grupo.add(cupula);
    const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffb45c, emissiveIntensity: 2.2 })
    );
    bulb.position.set(-2.0, 3.05, -4); grupo.add(bulb);

    const spot = new THREE.SpotLight(0xffd9a0, 38, 26, Math.PI / 7, 0.55, 1.2);
    spot.position.set(-2.0, 3.1, -4);
    spot.target.position.set(0.5, 0, 0.5);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0008;
    grupo.add(spot); grupo.add(spot.target);

    // Folha de planta
    const canvasPlanta = document.createElement('canvas');
    canvasPlanta.width = 1024; canvasPlanta.height = 1024;
    desenharPlanta(canvasPlanta, PLANTA);
    const tex = new THREE.CanvasTexture(canvasPlanta);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace ?? undefined;
    const folha = new THREE.Mesh(
        new THREE.PlaneGeometry(FOLHA_MUNDO, FOLHA_MUNDO).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0,
            polygonOffset: true, polygonOffsetFactor: -1 })
    );
    folha.position.set(0, 0.02, 0);
    folha.receiveShadow = true;
    grupo.add(folha);

    // Esquadro translúcido com graduação
    const esq = new THREE.Group();
    const esqMat = new THREE.MeshStandardMaterial({
        color: 0x9fd0ee, transparent: true, opacity: 0.42, roughness: 0.12,
        metalness: 0.05, side: THREE.DoubleSide, depthWrite: false
    });
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.03, 0, 2.4, 0.03, 0, 0, 0.03, 1.9]), 3));
    eg.computeVertexNormals();
    esq.add(new THREE.Mesh(eg, esqMat));
    const gpts = [];
    for (let i = 1; i <= 12; i++) {
        const x = i * 0.2;
        gpts.push(x, 0.035, 0, x, 0.035, i % 5 === 0 ? 0.22 : 0.12);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(gpts), 3));
    esq.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x1a3a4a, transparent: true, opacity: 0.75 })));
    esq.position.set(4.2, 0.01, 2.2);
    esq.rotation.y = -0.35;
    grupo.add(esq);

    // Escalímetro com graduação
    const regua = new THREE.Group();
    const rLen = 5.0;
    [[0.62, 0.16], [0.48, 0.30], [0.34, 0.44]].forEach(([wz, y0], i) => {
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(rLen, 0.12, wz),
            new THREE.MeshStandardMaterial({ color: i === 0 ? 0xe8e2d6 : i === 1 ? 0xd6d0c2 : 0xc4beb0, roughness: 0.5 })
        );
        m.position.set(0, y0 - 0.06, 0); m.castShadow = true; regua.add(m);
    });
    const rpts = [];
    for (let i = 0; i <= 20; i++) {
        const x = -rLen / 2 + i * (rLen / 20);
        const h = i % 5 === 0 ? 0.30 : 0.14;
        rpts.push(x, 0.51, -h, x, 0.51, h);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rpts), 3));
    regua.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x1b1b1b })));
    regua.position.set(-4.6, 0, 4.6); regua.rotation.y = 0.16;
    grupo.add(regua);

    // Caneca: corpo aberto (tampa vazada) + borda + café dentro + alça
    const caneca = new THREE.Group();
    const canecaMat = new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.35, metalness: 0.05, side: THREE.DoubleSide });
    const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.86, 32, 1, true), canecaMat);
    corpo.castShadow = true; corpo.position.y = 0.43; caneca.add(corpo);
    const fundo = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshStandardMaterial({ color: 0xe6e0d6, roughness: 0.4 }));
    fundo.rotation.x = -Math.PI / 2; fundo.position.y = 0.005; caneca.add(fundo);
    const borda = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 32), canecaMat);
    borda.rotation.x = Math.PI / 2; borda.position.y = 0.86; caneca.add(borda);
    const cafe = new THREE.Mesh(
        new THREE.CircleGeometry(0.39, 32),
        new THREE.MeshStandardMaterial({ color: 0x2a1509, roughness: 0.25, metalness: 0.05 })
    );
    cafe.rotation.x = -Math.PI / 2; cafe.position.y = 0.72; caneca.add(cafe);
    const alca = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 24, Math.PI * 1.25), canecaMat);
    alca.position.set(0.42, 0.46, 0); alca.rotation.z = -Math.PI / 2; alca.castShadow = true; caneca.add(alca);
    caneca.position.set(6.4, 0, -3.2); caneca.rotation.y = 0.5;
    grupo.add(caneca);

    return grupo;
}

export default criarMesaEngenheiro;
