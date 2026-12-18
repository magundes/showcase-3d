/**
 * shared/mesa-engenheiro.js
 * Cria a cena de abertura: Mesa de Engenheiro realista em Three.js com luminária,
 * folha de planta técnica texturizada e câmera cinematográfica com zoom suave na planta.
 */
export function criarMesaEngenheiro(THREE, onZoomComplete) {
    const grupoMesa = new THREE.Group();
    grupoMesa.name = "MesaEngenheiro";

    // 1. Materiais PBR procedurais para a mesa
    const materialMadeiraMesa = new THREE.MeshStandardMaterial({
        color: 0x5c3a21,
        roughness: 0.4,
        metalness: 0.1
    });
    const materialMetalPreto = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        roughness: 0.3,
        metalness: 0.8
    });
    const materialLampadaLuz = new THREE.MeshStandardMaterial({
        color: 0xffeedd,
        emissive: 0xffaa44,
        emissiveIntensity: 2.0
    });
    const materialPapel = new THREE.MeshStandardMaterial({
        color: 0xf4f1ea,
        roughness: 0.9
    });
    const materialAcessorios = new THREE.MeshStandardMaterial({
        color: 0x334455,
        roughness: 0.5,
        metalness: 0.3
    });

    // Tampo da mesa (22 x 16 unidades, espessura 0.8)
    const tampoGeo = new THREE.BoxGeometry(22, 0.8, 16);
    const tampo = new THREE.Mesh(tampoGeo, materialMadeiraMesa);
    tampo.position.y = -0.4;
    tampo.castShadow = true;
    tampo.receiveShadow = true;
    grupoMesa.add(tampo);

    // Pés da mesa (4 pilares nos cantos)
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

    // 2. Luminária de mesa (estilo articulada)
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

    // Luz pontual da luminária
    const spotLight = new THREE.PointLight(0xffaa44, 3.5, 25);
    spotLight.position.set(-5.3, 3.5, -4);
    spotLight.castShadow = true;
    spotLight.shadow.bias = -0.001;
    grupoMesa.add(spotLight);

    // 3. Folha de Planta Técnica centralizada
    // Criamos um Canvas 2D para desenhar a planta esquemática em cima do papel
    const canvasPlanta = document.createElement('canvas');
    canvasPlanta.width = 1024;
    canvasPlanta.height = 1024;
    const ctx = canvasPlanta.getContext('2d');

    // Fundo papel vegetal / técnico (azul ciano bem claro ou bege perolado)
    ctx.fillStyle = '#f7f5ef';
    ctx.fillRect(0, 0, 1024, 1024);

    // Grid técnico sutil
    ctx.strokeStyle = '#e2ddd3';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, x); ctx.lineTo(1024, x); ctx.stroke();
    }

    // Margem da planta
    ctx.strokeStyle = '#223344';
    ctx.lineWidth = 6;
    ctx.strokeRect(60, 60, 904, 904);

    // Desenho técnico das paredes (escala 16x14 mapeada para o canvas)
    // Coordenadas [0,0] a [16,14] mapeadas para [120, 120] a [904, 844]
    function toCanvasX(x) { return 120 + (x / 16.0) * 784; }
    function toCanvasY(y) { return 844 - (y / 14.0) * 724; } // Inverte Y do canvas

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

    // Rótulos dos cômodos
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillStyle = '#445566';
    ctx.textAlign = 'center';
    ctx.fillText('GARAGEM', toCanvasX(3.0), toCanvasY(2.5));
    ctx.fillText('COZINHA', toCanvasX(8.0), toCanvasY(2.5));
    ctx.fillText('SALA DE ESTAR', toCanvasX(8.0), toCanvasY(7.0));
    ctx.fillText('ÁREA GOURMET', toCanvasX(3.0), toCanvasY(11.5));
    ctx.fillText('SUÍTE MASTER', toCanvasX(13.5), toCanvasY(11.5));

    // Bloco de legenda no canto inferior direito
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(680, 840, 284, 100);
    ctx.strokeStyle = '#223344';
    ctx.lineWidth = 3;
    ctx.strokeRect(680, 840, 284, 100);
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.fillStyle = '#111a22';
    ctx.textAlign = 'left';
    ctx.fillText('PROJETO: RESIDÊNCIA 01', 700, 875);
    ctx.font = '14px Inter, sans-serif';
    ctx.fillStyle = '#556677';
    ctx.fillText('ESCALA: 1:100 | 16x14m', 700, 905);

    const texturaPlantaCanvas = new THREE.CanvasTexture(canvasPlanta);
    texturaPlantaCanvas.generateMipmaps = true;

    const materialFolhaPlanta = new THREE.MeshStandardMaterial({
        map: texturaPlantaCanvas,
        roughness: 0.6
    });

    // Folha de papel no centro da mesa (12 x 10.5 unidades)
    const folhaGeo = new THREE.PlaneGeometry(12, 10.5);
    folhaGeo.rotateX(-Math.PI / 2);
    const folhaMesh = new THREE.Mesh(folhaGeo, materialFolhaPlanta);
    folhaMesh.position.set(0, 0.02, 0);
    folhaMesh.receiveShadow = true;
    grupoMesa.add(folhaMesh);

    // 4. Acessórios na mesa (régua/escalímetro, esquadro, caneca)
    // Esquadro
    const esquadroGeo = new THREE.BufferGeometry();
    const verticesEsquadro = new Float32Array([
        0, 0.05, 0,
        3, 0.05, 0,
        0, 0.05, 2
    ]);
    esquadroGeo.setAttribute('position', new THREE.BufferAttribute(verticesEsquadro, 3));
    const materialTransparente = new THREE.MeshStandardMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 0.5,
        roughness: 0.1,
        side: THREE.DoubleSide
    });
    const esquadro = new THREE.Mesh(esquadroGeo, materialTransparente);
    esquadro.position.set(5, 0.03, 3);
    grupoMesa.add(esquadro);

    // Escalímetro (régua triangular)
    const reguaGeo = new THREE.BoxGeometry(4, 0.2, 0.4);
    const regua = new THREE.Mesh(reguaGeo, materialAcessorios);
    regua.position.set(-4, 0.05, 5);
    regua.rotation.y = 0.2;
    grupoMesa.add(regua);

    // Caneca de café
    const canecaGeo = new THREE.CylinderGeometry(0.5, 0.4, 1.2, 32);
    const canecaMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.3 });
    const caneca = new THREE.Mesh(canecaGeo, canecaMat);
    caneca.position.set(7, 0.6, -3);
    grupoMesa.add(caneca);

    return grupoMesa;
}
