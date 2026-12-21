/**
 * Modelo 3D Wireframe Neon - Casa Térrea 04
 * Especificação exata por blocos com origem (0,0,0) no canto frontal esquerdo.
 * Cada mesh posicionado no centro (x + w/2, y + h/2, z + d/2).
 */

export function criarCasaWireframe(THREE) {
    const group = new THREE.Group();

    // Materiais
    const matMagenta = new THREE.LineBasicMaterial({ color: 0xc026d3, linewidth: 2, transparent: true, opacity: 0.9 });
    const matSalaPéDireito = new THREE.LineBasicMaterial({ color: 0xff00aa, linewidth: 2.5, transparent: true, opacity: 0.95 });
    const matPiscina = new THREE.LineBasicMaterial({ color: 0x00e5ff, linewidth: 2, transparent: true, opacity: 0.9 });

    // Função auxiliar para criar bloco wireframe
    function addBloco(x, z, w, d, h, mat) {
        const geom = new THREE.BoxGeometry(w, h, d);
        const edges = new THREE.EdgesGeometry(geom);
        const line = new THREE.LineSegments(edges, mat);
        line.position.set(x + w / 2, h / 2, z + d / 2);
        group.add(line);
    }

    // 1. Garagem (frente esquerda)
    addBloco(0, 0, 5.0, 5.5, 3.0, matMagenta);

    // 2. Sala de estar (pé-direito 5 m, atrás da garagem)
    addBloco(0, 5.5, 5.0, 4.5, 5.0, matSalaPéDireito);

    // 3. Lavanderia + WC + Jardim de inverno
    addBloco(0, 10.0, 3.5, 4.0, 3.0, matMagenta);

    // 4. Cozinha + Área gourmet
    addBloco(0, 14.0, 5.0, 10.0, 3.0, matMagenta);

    // 5. Depósito + WCCH 04
    addBloco(0, 24.0, 4.0, 3.0, 2.8, matMagenta);

    // 6. Suíte 01 (frente direita)
    addBloco(6.0, 0, 4.5, 4.0, 3.0, matMagenta);

    // 7. WCCH 01 + 02
    addBloco(6.0, 4.0, 4.5, 3.0, 3.0, matMagenta);

    // 8. Suíte 02
    addBloco(6.0, 7.0, 4.5, 4.0, 3.0, matMagenta);

    // 9. Suíte Master + Closet
    addBloco(6.0, 11.0, 4.5, 6.5, 3.0, matMagenta);

    // 10. WCCH 03 + Escritório
    addBloco(6.0, 17.5, 4.5, 4.0, 3.0, matMagenta);

    // 11. Piscina em "L" (no chão, y=0.05, cor ciano #00e5ff)
    // Perna maior
    const geomPiscina1 = new THREE.BoxGeometry(4.5, 0.1, 2.5);
    const edgesPiscina1 = new THREE.EdgesGeometry(geomPiscina1);
    const linePiscina1 = new THREE.LineSegments(edgesPiscina1, matPiscina);
    linePiscina1.position.set(6.0 + 4.5 / 2, 0.05 + 0.1 / 2, 22.5 + 2.5 / 2);
    group.add(linePiscina1);

    // Perna menor
    const geomPiscina2 = new THREE.BoxGeometry(2.0, 0.1, 2.5);
    const edgesPiscina2 = new THREE.EdgesGeometry(geomPiscina2);
    const linePiscina2 = new THREE.LineSegments(edgesPiscina2, matPiscina);
    linePiscina2.position.set(8.5 + 2.0 / 2, 0.05 + 0.1 / 2, 25.0 + 2.5 / 2);
    group.add(linePiscina2);

    return group;
}

export default criarCasaWireframe;
