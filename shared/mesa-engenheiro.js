/**
 * shared/mesa-engenheiro.js
 * Mesa de engenheiro realista em Three.js com luminária, folha de planta, caneca com alça/café.
 */
export function criarMesaEngenheiro(THREE) {
    const grupoMesa = new THREE.Group();
    grupoMesa.name = "MesaEngenheiro";

    // Textura de madeira procedural para o tampo da mesa
    const canvasMadeira = document.createElement('canvas');
    canvasMadeira.width = 512;
    canvasMadeira.height = 512;
    const ctxM = canvasMadeira.getContext('2d');
    ctxM.fillStyle = '#6b4423';
    ctxM.fillRect(0, 0, 512, 512);
    ctxM.fillStyle = 'rgba(40, 20, 10, 0.25)';
    for (let i = 0; i < 40; i++) {
        ctxM.fillRect(0, Math.random()*512, 512, Math.random()*8 + 2);
    }
    const texMadeira = new THREE.CanvasTexture(canvasMadeira);

    const materialMadeiraMesa = new THREE.MeshStandardMaterial({
        color: 0x7c4f28,
        map: texMadeira,
        roughness: 0.35,
        metalness: 0.05
    });

    const materialMetalPreto = new THREE.MeshStandardMaterial({
        color: 0x1f242c,
        roughness: 0.25,
        metalness: 0.85
    });

    const materialLampadaLuz = new THREE.MeshStandardMaterial({
        color: 0xffeedd,
        emissive: 0xffaa44,
        emissiveIntensity: 2.5
    });

    const materialAcessorios = new THREE.MeshStandardMaterial({
        color: 0x334455,
        roughness: 0.5,
        metalness: 0.3
    });

    // Tampo da mesa (22 x 16, espessura 0.8)
    const tampoGeo = new THREE.BoxGeometry(22, 0.8, 16);
    const tampo = new THREE.Mesh(tampoGeo, materialMadeiraMesa);
    tampo.position.y = -0.4;
    tampo.castShadow = true;
    tampo.receiveShadow = true;
    grupoMesa.add(tampo);

    // Pés da mesa
    const peGeo = new THREE.CylinderGeometry(0.4, 0.4, 7, 16);
    const posPes = [
        [-10.2, -3.9, -7.2],
        [10.2, -3.9, -7.2],
        [-10.2, -3.9, 7.2],
        [10.2, -3.9, 7.2]
    ];
    posPes.forEach(pos => {
        const pe = new THREE.Mesh(peGeo, materialMetalPreto);
        pe.position.set(...pos);
        pe.castShadow = true;
        grupoMesa.add(pe);
    });

    // Luminária de mesa articulada
    const baseLampada = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.3, 32), materialMetalPreto);
    baseLampada.position.set(-7, 0.3, -4);
    grupoMesa.add(baseLampada);

    const haste1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 16), materialMetalPreto);
    haste1.position.set(-7, 2.1, -4);
    haste1.rotation.z = -0.3;
    grupoMesa.add(haste1);

    const cupula = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2, 32), materialMetalPreto);
    cupula.position.set(-5.5, 4.2, -4);
    cupula.rotation.z = Math.PI / 4;
    grupoMesa.add(cupula);

    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), materialLampadaLuz);
    lampBulb.position.set(-5.3, 3.9, -4);
    grupoMesa.add(lampBulb);

    const spotLight = new THREE.PointLight(0xffaa44, 4.0, 30);
    spotLight.position.set(-5.3, 3.5, -4);
    spotLight.castShadow = true;
    spotLight.shadow.bias = -0.001;
    grupoMesa.add(spotLight);

    // Folha de Planta Técnica
    const canvasPlanta = document.createElement('canvas');
    canvasPlanta.width = 1024;
    canvasPlanta.height = 1024;
    const ctx = canvasPlanta.getContext('2d');

    ctx.fillStyle = '#f7f5ef';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = '#e2ddd3';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, x); ctx.lineTo(1024, x); ctx.stroke();
    }

    ctx.strokeStyle = '#223344';
    ctx.lineWidth = 6;
    ctx.strokeRect(60, 60, 904, 904);

    function toCanvasX(x) { return 120 + (x / 16.0) * 784; }
    function toCanvasY(y) { return 844 - (y / 14.0) * 724; }

    ctx.strokeStyle = '#111a22';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';

    const paredesCoords = [
        [0, 0, 16, 0], [16, 0, 16, 14], [16, 14, 0, 14], [0, 14, 0, 0],
        [0, 5, 6, 5], [6, 0, 6, 9], [6, 9, 16, 9],
        [10, 0, 10, 5], [6, 5, 11, 5], [11, 5, 11, 9]
    ];
    paredesCoords.forEach(p => {
        ctx.beginPath();
        ctx.moveTo(toCanvasX(p[0]), toCanvasY(p[1]));
        ctx.lineTo(toCanvasX(p[2]), toCanvasY(p[3]));
        ctx.stroke();
    });

    // Indicação da piscina na planta
    ctx.strokeStyle = '#0088cc';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(toCanvasX(11.25), toCanvasY(12.6), 3.5 * 49, 2.2 * 49);
    ctx.setLineDash([]);
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.fillStyle = '#0088cc';
    ctx.textAlign = 'center';
    ctx.fillText('PISCINA (PROPOSTA ESTÉTICA)', toCanvasX(13.0), toCanvasY(11.5));

    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillStyle = '#445566';
    ctx.fillText('GARAGEM (PORTÃO 3m)', toCanvasX(3.0), toCanvasY(2.5));
    ctx.fillText('COZINHA', toCanvasX(8.0), toCanvasY(2.5));
    ctx.fillText('SALA DE ESTAR', toCanvasX(8.0), toCanvasY(7.0));
    ctx.fillText('ÁREA GOURMET', toCanvasX(3.0), toCanvasY(11.5));
    ctx.fillText('SUÍTE MASTER', toCanvasX(13.5), toCanvasY(9.8));

    // Bloco de legenda
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(600, 810, 364, 130);
    ctx.strokeStyle = '#223344';
    ctx.lineWidth = 3;
    ctx.strokeRect(600, 810, 364, 130);
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.fillStyle = '#111a22';
    ctx.textAlign = 'left';
    ctx.fillText('PROJETO: RESIDÊNCIA 01', 620, 840);
    ctx.font = '13px Inter, sans-serif';
    ctx.fillStyle = '#556677';
    ctx.fillText('ESCALA: 1:100 | 16x14m', 620, 865);
    ctx.fillStyle = '#0077aa';
    ctx.fillText('* Piscina e deck: Proposta Estética', 620, 895);
    ctx.fillText('* Garagem com vão aberto de 3m', 620, 915);

    const texturaPlantaCanvas = new THREE.CanvasTexture(canvasPlanta);
    texturaPlantaCanvas.generateMipmaps = true;

    const materialFolhaPlanta = new THREE.MeshStandardMaterial({
        map: texturaPlantaCanvas,
        roughness: 0.6
    });

    const folhaGeo = new THREE.PlaneGeometry(12, 10.5);
    folhaGeo.rotateX(-Math.PI / 2);
    const folhaMesh = new THREE.Mesh(folhaGeo, materialFolhaPlanta);
    folhaMesh.position.set(0, 0.02, 0);
    folhaMesh.receiveShadow = true;
    grupoMesa.add(folhaMesh);

    // Esquadro
    const esquadroGeo = new THREE.BufferGeometry();
    const verticesEsquadro = new Float32Array([0, 0.05, 0, 3, 0.05, 0, 0, 0.05, 2]);
    esquadroGeo.setAttribute('position', new THREE.BufferAttribute(verticesEsquadro, 3));
    const materialTransparente = new THREE.MeshStandardMaterial({
        color: 0x88ccff, transparent: true, opacity: 0.5, roughness: 0.1, side: THREE.DoubleSide
    });
    const esquadro = new THREE.Mesh(esquadroGeo, materialTransparente);
    esquadro.position.set(5, 0.03, 3);
    grupoMesa.add(esquadro);

    // Escalímetro
    const reguaGeo = new THREE.BoxGeometry(4, 0.2, 0.4);
    const regua = new THREE.Mesh(reguaGeo, materialAcessorios);
    regua.position.set(-4, 0.05, 5);
    regua.rotation.y = 0.2;
    grupoMesa.add(regua);

    // Caneca de café realista (corpo + alça + líquido café dentro)
    const canecaGroup = new THREE.Group();
    const canecaGeo = new THREE.CylinderGeometry(0.5, 0.4, 1.2, 32);
    const canecaMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.3 });
    const canecaCorpo = new THREE.Mesh(canecaGeo, canecaMat);
    canecaGroup.add(canecaCorpo);

    const cafeGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.1, 32);
    const cafeMat = new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.2 });
    const cafeLiq = new THREE.Mesh(cafeGeo, cafeMat);
    cafeLiq.position.y = 0.5;
    canecaGroup.add(cafeLiq);

    const alcaGeo = new THREE.TorusGeometry(0.3, 0.07, 16, 32, Math.PI);
    const alca = new THREE.Mesh(alcaGeo, canecaMat);
    alca.rotation.y = Math.PI / 2;
    alca.position.set(0.5, 0, 0);
    canecaGroup.add(alca);

    canecaGroup.position.set(7, 0.6, -3);
    grupoMesa.add(canecaGroup);

    return grupoMesa;
}
