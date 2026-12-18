// modelo_casa.js — maquete 3D da planta especificada em 01_planta_especificada.json
// Módulo ES6. Não importa Three.js: recebe o módulo por parâmetro.
//
//   import * as THREE from 'three';
//   import { criarCasa } from './modelo_casa.js';
//   const casa = criarCasa(THREE);   // THREE.Group centralizado na origem [0, 0, 0]
//   scene.add(casa);
//
// Sistema de coordenadas da planta (x, y) é mapeado para (x, z) no 3D; Y é a altura.

const DIM = { largura: 16.0, profundidade: 14.0, altura: 2.8 };

const ESP_PAREDE = 0.2;
const ESP_PISO = 0.1;
const PEITORIL = 1.0; // altura da soleira das janelas (não vem no JSON)
const ALTURA_RODAPE = 0.1;
const ESP_RODAPE = 0.025;

const COR_PAREDE = 0xf0eee9;
const COR_RODAPE = 0xbcb6ac;
const COR_BASE = 0x8e8b85;
const COR_CAIXILHO = 0xe6e6e6;
const COR_VIDRO = 0xb6d3e3;

// Paredes da planta (inicio/fim em coordenadas de planta [x, y], altura em metros)
export const PAREDES = [
  { inicio: [0.0, 0.0], fim: [16.0, 0.0], altura: 2.8 },
  { inicio: [16.0, 0.0], fim: [16.0, 14.0], altura: 2.8 },
  { inicio: [16.0, 14.0], fim: [0.0, 14.0], altura: 2.8 },
  { inicio: [0.0, 14.0], fim: [0.0, 0.0], altura: 2.8 },
  { inicio: [0.0, 5.0], fim: [6.0, 5.0], altura: 2.8 },
  { inicio: [6.0, 0.0], fim: [6.0, 9.0], altura: 2.8 },
  { inicio: [6.0, 9.0], fim: [16.0, 9.0], altura: 2.8 },
  { inicio: [10.0, 0.0], fim: [10.0, 5.0], altura: 2.8 },
  { inicio: [6.0, 5.0], fim: [11.0, 5.0], altura: 2.8 },
  { inicio: [11.0, 5.0], fim: [11.0, 9.0], altura: 2.8 },
];

// Vãos: posicao = centro do vão sobre a parede (coordenadas de planta)
export const ABERTURAS = [
  { tipo: 'porta', posicao: [3.0, 0.0], largura: 0.8, altura: 2.1 },
  { tipo: 'porta', posicao: [6.0, 2.5], largura: 0.8, altura: 2.1 },
  { tipo: 'porta', posicao: [8.0, 5.0], largura: 0.8, altura: 2.1 },
  { tipo: 'porta', posicao: [11.0, 7.0], largura: 0.8, altura: 2.1 },
  { tipo: 'janela', posicao: [0.0, 2.5], largura: 1.5, altura: 1.2 },
  { tipo: 'janela', posicao: [16.0, 4.0], largura: 2.0, altura: 1.1 },
  { tipo: 'janela', posicao: [8.0, 14.0], largura: 2.0, altura: 1.1 },
];

// Cômodos: piso próprio com cor neutra suave.
// pisoY = altura do topo do piso (diferenças de milímetros evitam z-fighting
// nas faixas em que os retângulos do JSON se sobrepõem).
export const COMODOS = [
  { nome: 'Garagem', centro: [3.0, 2.5], largura: 6.0, profundidade: 5.0, cor: 0xc7c4be, pisoY: 0.008 },
  { nome: 'Sala de Estar', centro: [8.0, 7.0], largura: 10.0, profundidade: 5.0, cor: 0xe2d7c6, pisoY: 0.0 },
  { nome: 'Suite Master', centro: [13.5, 11.5], largura: 5.0, profundidade: 5.0, cor: 0xd9d1c5, pisoY: 0.008 },
  { nome: 'Cozinha', centro: [8.0, 2.5], largura: 4.0, profundidade: 5.0, cor: 0xd3d7d1, pisoY: 0.008 },
  { nome: 'Area Gourmet', centro: [3.0, 11.5], largura: 6.0, profundidade: 5.0, cor: 0xd6c9b5, pisoY: 0.008 },
];

// Móveis: blocos minimalistas. x/z = centro em coordenadas de planta,
// largura = eixo X, profundidade = eixo Z (planta y), altura = eixo Y.
export const MOVEIS = [
  // Garagem
  { nome: 'Carro 1', comodo: 'Garagem', x: 1.6, z: 2.6, largura: 1.78, profundidade: 4.0, altura: 1.35, cor: 0x8f9aa6 },
  { nome: 'Carro 2', comodo: 'Garagem', x: 4.1, z: 2.6, largura: 1.78, profundidade: 4.0, altura: 1.35, cor: 0xb7afa2 },
  // Sala de Estar
  { nome: 'Sofa', comodo: 'Sala de Estar', x: 9.3, z: 8.35, largura: 2.4, profundidade: 0.85, altura: 0.78, cor: 0x9c8f80 },
  { nome: 'Mesa de Centro', comodo: 'Sala de Estar', x: 9.3, z: 6.95, largura: 1.2, profundidade: 0.6, altura: 0.38, cor: 0xa58a68 },
  { nome: 'Rack de TV', comodo: 'Sala de Estar', x: 9.5, z: 5.45, largura: 1.8, profundidade: 0.4, altura: 0.45, cor: 0x7d7a74 },
  { nome: 'Poltrona', comodo: 'Sala de Estar', x: 10.3, z: 6.2, largura: 0.8, profundidade: 0.8, altura: 0.72, cor: 0xa8a093 },
  { nome: 'Estante', comodo: 'Sala de Estar', x: 6.45, z: 7.0, largura: 0.45, profundidade: 1.8, altura: 1.9, cor: 0xb3a99c },
  // Cozinha
  { nome: 'Bancada', comodo: 'Cozinha', x: 8.0, z: 0.45, largura: 3.6, profundidade: 0.6, altura: 0.92, cor: 0xc9c4bb },
  { nome: 'Geladeira', comodo: 'Cozinha', x: 6.55, z: 4.5, largura: 0.7, profundidade: 0.7, altura: 1.85, cor: 0xb9c1c7 },
  { nome: 'Mesa de Refeicao', comodo: 'Cozinha', x: 8.2, z: 3.3, largura: 1.5, profundidade: 0.8, altura: 0.75, cor: 0xa58a68 },
  { nome: 'Banqueta 1', comodo: 'Cozinha', x: 7.7, z: 2.55, largura: 0.36, profundidade: 0.36, altura: 0.45, cor: 0x8d8d8d },
  { nome: 'Banqueta 2', comodo: 'Cozinha', x: 8.7, z: 2.55, largura: 0.36, profundidade: 0.36, altura: 0.45, cor: 0x8d8d8d },
  { nome: 'Banqueta 3', comodo: 'Cozinha', x: 7.7, z: 4.05, largura: 0.36, profundidade: 0.36, altura: 0.45, cor: 0x8d8d8d },
  { nome: 'Banqueta 4', comodo: 'Cozinha', x: 8.7, z: 4.05, largura: 0.36, profundidade: 0.36, altura: 0.45, cor: 0x8d8d8d },
  // Suite Master
  { nome: 'Cama', comodo: 'Suite Master', x: 13.5, z: 11.0, largura: 2.0, profundidade: 2.1, altura: 0.55, cor: 0xbdb3a4 },
  { nome: 'Cabeceira', comodo: 'Suite Master', x: 13.5, z: 12.15, largura: 2.0, profundidade: 0.18, altura: 1.1, cor: 0x9c8f80 },
  { nome: 'Criado-mudo 1', comodo: 'Suite Master', x: 12.15, z: 12.35, largura: 0.5, profundidade: 0.45, altura: 0.5, cor: 0xa58a68 },
  { nome: 'Criado-mudo 2', comodo: 'Suite Master', x: 14.85, z: 12.35, largura: 0.5, profundidade: 0.45, altura: 0.5, cor: 0xa58a68 },
  { nome: 'Guarda-roupa', comodo: 'Suite Master', x: 13.5, z: 13.55, largura: 2.4, profundidade: 0.6, altura: 2.2, cor: 0xa8a093 },
  { nome: 'Poltrona Suite', comodo: 'Suite Master', x: 15.15, z: 10.3, largura: 0.8, profundidade: 0.8, altura: 0.72, cor: 0xa8a093 },
  // Area Gourmet
  { nome: 'Churrasqueira', comodo: 'Area Gourmet', x: 1.0, z: 13.3, largura: 1.4, profundidade: 0.7, altura: 1.15, cor: 0x7d7a74 },
  { nome: 'Mesa Gourmet', comodo: 'Area Gourmet', x: 3.4, z: 11.5, largura: 2.0, profundidade: 1.0, altura: 0.75, cor: 0xa58a68 },
  { nome: 'Pia Gourmet', comodo: 'Area Gourmet', x: 0.45, z: 10.7, largura: 0.6, profundidade: 1.8, altura: 0.95, cor: 0xc9c4bb },
  { nome: 'Banqueta Gourmet 1', comodo: 'Area Gourmet', x: 2.75, z: 10.6, largura: 0.4, profundidade: 0.4, altura: 0.45, cor: 0x8d8d8d },
  { nome: 'Banqueta Gourmet 2', comodo: 'Area Gourmet', x: 4.05, z: 10.6, largura: 0.4, profundidade: 0.4, altura: 0.45, cor: 0x8d8d8d },
  { nome: 'Banqueta Gourmet 3', comodo: 'Area Gourmet', x: 2.75, z: 12.4, largura: 0.4, profundidade: 0.4, altura: 0.45, cor: 0x8d8d8d },
  { nome: 'Banqueta Gourmet 4', comodo: 'Area Gourmet', x: 4.05, z: 12.4, largura: 0.4, profundidade: 0.4, altura: 0.45, cor: 0x8d8d8d },
];

const slug = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
const TOL_ABERTURA = 0.3; // distância máxima (m) para considerar que um vão pertence à parede

/**
 * Constrói a maquete da casa.
 * @param {object} THREE módulo Three.js (precisa de Group, Mesh, BoxGeometry, MeshStandardMaterial, Box3, Vector3)
 * @returns {THREE.Group} grupo com toda a maquete, caixa delimitadora centrada em [0, 0, 0]
 */
export function criarCasa(THREE) {
  if (!THREE || typeof THREE.Group !== 'function') {
    throw new Error('criarCasa(THREE): passe o módulo THREE como parâmetro.');
  }

  const grupo = new THREE.Group();
  grupo.name = 'Casa';
  const maquete = new THREE.Group();
  maquete.name = 'Maquete';
  grupo.add(maquete);

  // ---- materiais compartilhados ----
  const cacheMat = new Map();
  const mat = (cor, extra) => {
    const chave = cor + '|' + (extra ? JSON.stringify(extra) : '');
    if (!cacheMat.has(chave)) {
      cacheMat.set(
        chave,
        new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.85, metalness: 0.0 }, extra || {}))
      );
    }
    return cacheMat.get(chave);
  };

  const sombrear = (malha) => {
    malha.castShadow = true;
    malha.receiveShadow = true;
    return malha;
  };

  const pisoDoComodo = {};
  COMODOS.forEach((c) => {
    pisoDoComodo[c.nome] = c.pisoY;
  });

  // ---- 1. Laje/base sob toda a casa ----
  const baseY = -0.02; // topo da base, logo abaixo dos pisos
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(DIM.largura + ESP_PAREDE, 0.12, DIM.profundidade + ESP_PAREDE),
    mat(COR_BASE)
  );
  base.name = 'Base';
  base.position.set(DIM.largura / 2, baseY - 0.06, DIM.profundidade / 2);
  base.receiveShadow = true;
  maquete.add(base);

  // ---- 2. Pisos por cômodo ----
  COMODOS.forEach((comodo) => {
    const piso = new THREE.Mesh(
      new THREE.BoxGeometry(comodo.largura, ESP_PISO, comodo.profundidade),
      mat(comodo.cor, { roughness: 0.9 })
    );
    piso.name = 'Piso_' + slug(comodo.nome);
    piso.position.set(comodo.centro[0], comodo.pisoY - ESP_PISO / 2, comodo.centro[1]);
    piso.receiveShadow = true;
    piso.userData = { comodo: comodo.nome, largura: comodo.largura, profundidade: comodo.profundidade };
    maquete.add(piso);
  });

  // ---- 3. Paredes com vãos reais, rodapés e caixilhos ----
  const vidroMat = mat(COR_VIDRO, { transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.0, depthWrite: false });

  PAREDES.forEach((parede, iParede) => {
    const ax = parede.inicio[0];
    const az = parede.inicio[1];
    const bx = parede.fim[0];
    const bz = parede.fim[1];
    const dx = bx - ax;
    const dz = bz - az;
    const comprimento = Math.hypot(dx, dz);
    if (comprimento < 1e-6) return;

    const ux = dx / comprimento; // direção da parede no plano
    const uz = dz / comprimento;
    const px = -uz; // perpendicular unitária no plano
    const pz = ux;
    const rotY = Math.atan2(-uz, ux); // gira o BoxGeometry (eixo X local) para alinhar com a parede
    const alturaParede = parede.altura || DIM.altura;

    const posicionarNoPlano = (malha, uCentro, baseBloco, h) => {
      malha.position.set(ax + ux * uCentro, baseBloco + h / 2, az + uz * uCentro);
      malha.rotation.y = rotY;
      return sombrear(malha);
    };

    // peça retangular alinhada à parede, centrada em uCentro
    const peca = (nome, uCentro, baseBloco, h, larg, prof, material) => {
      const malha = new THREE.Mesh(new THREE.BoxGeometry(larg, h, prof), material);
      malha.name = nome;
      posicionarNoPlano(malha, uCentro, baseBloco, h, prof);
      maquete.add(malha);
      return malha;
    };

    // trecho sólido de parede: de u0 a u1, da cota baseYp a topoYp
    const segmento = (u0, u1, baseYp, topoYp, sufixo) => {
      const len = u1 - u0;
      const h = topoYp - baseYp;
      if (len <= 1e-4 || h <= 1e-4) return null;
      return peca(`Parede_${iParede}_${sufixo}`, (u0 + u1) / 2, baseYp, h, len, ESP_PAREDE, mat(COR_PAREDE));
    };

    // vãos que pertencem a esta parede (projeção sobre o eixo da parede)
    const vaos = [];
    ABERTURAS.forEach((ab) => {
      const vx = ab.posicao[0] - ax;
      const vz = ab.posicao[1] - az;
      const u = vx * ux + vz * uz;
      const perp = Math.abs(vx * px + vz * pz);
      if (perp <= TOL_ABERTURA && u >= -TOL_ABERTURA && u <= comprimento + TOL_ABERTURA) {
        const meia = ab.largura / 2;
        vaos.push({
          tipo: ab.tipo,
          u: Math.min(comprimento - meia, Math.max(meia, u)),
          largura: ab.largura,
          altura: ab.altura,
        });
      }
    });
    vaos.sort((a, b) => a.u - b.u);

    // rodapé ao longo dos trechos sólidos de piso a teto, nos dois lados
    // (apenas o lado que cai dentro do perímetro da casa)
    const rodape = (u0, u1, idx) => {
      const len = u1 - u0;
      if (len <= 0.05) return;
      const uc = (u0 + u1) / 2;
      [-1, 1].forEach((lado) => {
        const off = lado * (ESP_PAREDE / 2 + ESP_RODAPE / 2);
        const cx = ax + ux * uc + px * off;
        const cz = az + uz * uc + pz * off;
        const dentro =
          cx > 0.02 && cx < DIM.largura - 0.02 && cz > 0.02 && cz < DIM.profundidade - 0.02;
        if (!dentro) return;
        const malha = new THREE.Mesh(new THREE.BoxGeometry(len, ALTURA_RODAPE, ESP_RODAPE), mat(COR_RODAPE, { roughness: 0.7 }));
        malha.name = `Rodape_${iParede}_${idx}_${lado < 0 ? 'a' : 'b'}`;
        malha.position.set(cx, ALTURA_RODAPE / 2, cz);
        malha.rotation.y = rotY;
        sombrear(malha);
        maquete.add(malha);
      });
    };

    let cursor = 0;
    let nRod = 0;
    let nSeg = 0;
    vaos.forEach((v) => {
      const ini = Math.max(0, v.u - v.largura / 2);
      const fim = Math.min(comprimento, v.u + v.largura / 2);

      if (ini - cursor > 1e-4) {
        if (segmento(cursor, ini, 0, alturaParede, `s${nSeg++}`)) {
          rodape(cursor, ini, nRod++);
        }
      }

      if (v.tipo === 'janela') {
        const soleira = PEITORIL;
        const topo = Math.min(alturaParede, soleira + v.altura);
        // peitoril (parede abaixo da janela)
        segmento(ini, fim, 0, soleira, `peitoril${nSeg++}`);
        // verga (parede acima da janela)
        segmento(ini, fim, topo, alturaParede, `verga${nSeg++}`);
        // caixilho + vidro
        const espF = 0.06;
        const profF = ESP_PAREDE + 0.02;
        peca(`Caixilho_${iParede}_${nSeg++}`, ini + espF / 2, soleira, v.altura, espF, profF, mat(COR_CAIXILHO, { roughness: 0.6 }));
        peca(`Caixilho_${iParede}_${nSeg++}`, fim - espF / 2, soleira, v.altura, espF, profF, mat(COR_CAIXILHO, { roughness: 0.6 }));
        peca(`Caixilho_${iParede}_${nSeg++}`, v.u, soleira, espF, v.largura, profF, mat(COR_CAIXILHO, { roughness: 0.6 }));
        peca(
          `Caixilho_${iParede}_${nSeg++}`,
          v.u,
          topo - espF,
          espF,
          v.largura,
          profF,
          mat(COR_CAIXILHO, { roughness: 0.6 })
        );
        peca(
          `Vidro_${iParede}_${nSeg++}`,
          v.u,
          soleira + espF,
          Math.max(0.05, v.altura - 2 * espF),
          Math.max(0.05, v.largura - 2 * espF),
          0.02,
          vidroMat
        );
        // a janela é vazada: não há rodapé (trecho não é de piso a teto)
      } else {
        // porta: vão do piso até a altura da porta, verga acima; rodapé não atravessa
        const topo = Math.min(alturaParede, v.altura);
        segmento(ini, fim, topo, alturaParede, `verga${nSeg++}`);
      }

      cursor = Math.max(cursor, fim);
    });

    if (comprimento - cursor > 1e-4) {
      if (segmento(cursor, comprimento, 0, alturaParede, `s${nSeg++}`)) {
        rodape(cursor, comprimento, nRod++);
      }
    }
  });

  // ---- 4. Móveis (blocos minimalistas) ----
  MOVEIS.forEach((movel) => {
    const pisoY = pisoDoComodo[movel.comodo] !== undefined ? pisoDoComodo[movel.comodo] : 0;
    const malha = new THREE.Mesh(
      new THREE.BoxGeometry(movel.largura, movel.altura, movel.profundidade),
      mat(movel.cor)
    );
    malha.name = 'Movel_' + slug(movel.nome);
    malha.position.set(movel.x, pisoY + movel.altura / 2, movel.z);
    malha.userData = { comodo: movel.comodo };
    sombrear(malha);
    maquete.add(malha);
  });

  // ---- 5. Centraliza o grupo na origem [0, 0, 0] ----
  maquete.updateMatrixWorld(true);
  const caixa = new THREE.Box3().setFromObject(maquete);
  const centro = caixa.getCenter(new THREE.Vector3());
  maquete.position.set(-centro.x, -centro.y, -centro.z);
  maquete.updateMatrixWorld(true);

  grupo.userData = {
    descricao: 'Maquete 3D da planta especificada',
    dimensoes: { largura: DIM.largura, profundidade: DIM.profundidade, altura: DIM.altura },
    paredes: PAREDES.length,
    aberturas: ABERTURAS.length,
    comodos: COMODOS.length,
  };

  return grupo;
}

export default criarCasa;
