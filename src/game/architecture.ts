import * as THREE from 'three';
import type { ColliderBox } from './types';
import {
  createArcadeFacadeTexture,
  createBuildingFacadeTexture,
  createCommercialFacadeTexture,
  createOldStationFacadeTexture,
  createPlazaTileTexture,
  createSignTexture,
  createWindowGlowTexture,
} from './textures';
import { SHOP_LABELS } from './data/tiandongMapData';

export interface ArchMaterialBank {
  buildingMaterials: THREE.MeshStandardMaterial[];
  signMaterials: THREE.MeshStandardMaterial[];
  lanternMaterials: THREE.MeshStandardMaterial[];
  arcadeMats: THREE.MeshStandardMaterial[];
  townhouseMats: THREE.MeshStandardMaterial[];
  highriseMats: THREE.MeshStandardMaterial[];
  foundationMat: THREE.MeshStandardMaterial;
  darkRecessMat: THREE.MeshStandardMaterial;
  columnMat: THREE.MeshStandardMaterial;
  awningMats: THREE.MeshStandardMaterial[];
  tinRoofMats: THREE.MeshStandardMaterial[];
  balconyMat: THREE.MeshStandardMaterial;
  railingMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
}

export function createArchMaterialBank(): ArchMaterialBank {
  const buildingMaterials: THREE.MeshStandardMaterial[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];
  const glowTex = createWindowGlowTexture();

  const arcadeHex = ['#e9dac0', '#e4d0b5', '#ded7c5', '#ecdbc5', '#dcd2be', '#e5cfae'];
  const townhouseHex = ['#f2eee6', '#e6edf0', '#f3e7d4', '#e3ece4', '#efe5dc', '#e8eef5'];
  const highriseHex = ['#e6e0d6', '#d8e3eb', '#ece3d5', '#dae4df', '#e4ddd6', '#d5dfe8'];

  const arcadeMats = arcadeHex.map((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      map: createArcadeFacadeTexture(hex, SHOP_LABELS[i % SHOP_LABELS.length]),
      emissive: 0xffcf70,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.85,
    });
    buildingMaterials.push(m);
    return m;
  });

  const townhouseMats = townhouseHex.map((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      map: createBuildingFacadeTexture(hex, SHOP_LABELS[(i + 6) % SHOP_LABELS.length]),
      emissive: 0xffd584,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.78,
    });
    buildingMaterials.push(m);
    return m;
  });

  const highriseMats = highriseHex.map((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      map: createCommercialFacadeTexture(hex, SHOP_LABELS[(i + 11) % SHOP_LABELS.length]),
      emissive: 0xffe2a4,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.62,
    });
    buildingMaterials.push(m);
    return m;
  });

  return {
    buildingMaterials,
    signMaterials,
    lanternMaterials,
    arcadeMats,
    townhouseMats,
    highriseMats,
    foundationMat: new THREE.MeshStandardMaterial({ color: 0x6b6f72, roughness: 0.94 }),
    darkRecessMat: new THREE.MeshStandardMaterial({ color: 0x22282d, roughness: 0.9 }),
    columnMat: new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.8 }),
    awningMats: [
      new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: 0x1d6f4e, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: 0x255c8f, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: 0xd98218, roughness: 0.75 }),
    ],
    // Classic Guangxi county-town corrugated metal sun-shed roofs (蓝铁皮/红铁皮/绿铁皮)
    tinRoofMats: [
      new THREE.MeshStandardMaterial({ color: 0x2a5f8f, roughness: 0.52, metalness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x9e362c, roughness: 0.56, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0x2d6e53, roughness: 0.56, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0x5c6870, roughness: 0.58, metalness: 0.3 }),
    ],
    balconyMat: new THREE.MeshStandardMaterial({ color: 0xdad5ca, roughness: 0.82 }),
    railingMat: new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.6, metalness: 0.45 }),
    metalMat: new THREE.MeshStandardMaterial({ color: 0xb7c2cc, roughness: 0.4, metalness: 0.6 }),
    glassMat: new THREE.MeshStandardMaterial({ color: 0x356c8f, roughness: 0.2, metalness: 0.55 }),
  };
}

export function makeSignBoard(
  title: string,
  subtitle: string,
  w: number,
  h: number,
  bgColor: string,
  borderColor: string,
  signMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const tex = createSignTexture(title, subtitle, bgColor, borderColor);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.16,
    roughness: 0.55,
  });
  signMaterials.push(mat);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.7 }),
  );
  frame.castShadow = true;
  g.add(frame);

  const faceF = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  faceF.position.z = 0.17;
  const faceB = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  faceB.rotation.y = Math.PI;
  faceB.position.z = -0.17;
  g.add(faceF, faceB);

  return g;
}

function addFoundationSkirt(g: THREE.Group, w: number, d: number, bank: ArchMaterialBank): void {
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 6.2, d + 0.4), bank.foundationMat);
  skirt.position.y = -3.1;
  skirt.receiveShadow = true;
  g.add(skirt);
}

/**
 * Style 0: 广西老街骑楼商铺 (Recessed colonnade walkway, projecting upper stories,
 * stepped Lingnan pediment wall, striped awning, AC boxes & rooftop water tank)
 */
export function createQilouArcade(
  w: number,
  h: number,
  d: number,
  colorIdx: number,
  bank: ArchMaterialBank,
): THREE.Group {
  const g = new THREE.Group();
  addFoundationSkirt(g, w, d, bank);

  const groundH = 3.4;
  const upperH = Math.max(4.5, h - groundH);
  const facadeMat = bank.arcadeMats[colorIdx % bank.arcadeMats.length];

  // Recessed ground-floor shop core (leaves shaded 1.8m arcade walkway in front!)
  const recessCore = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, groundH, d - 1.8), bank.darkRecessMat);
  recessCore.position.set(0, groundH / 2, -0.9);
  recessCore.castShadow = true;
  g.add(recessCore);

  // Front 3D colonnade pillars supporting the overhang
  const cols = Math.max(3, Math.round(w / 3.4));
  for (let i = 0; i < cols; i++) {
    const px = -w / 2 + 0.55 + (i / (cols - 1)) * (w - 1.1);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, groundH, 0.55), bank.columnMat);
    col.position.set(px, groundH / 2, d / 2 - 0.35);
    col.castShadow = true;
    g.add(col);
  }

  // Upper overhanging stories
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), facadeMat);
  upper.position.y = groundH + upperH / 2;
  upper.castShadow = true;
  upper.receiveShadow = true;
  g.add(upper);

  // Colored sloped shop awning on street-facing side (+Z)
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.3, 0.16, 1.5),
    bank.awningMats[colorIdx % bank.awningMats.length],
  );
  awning.position.set(0, groundH + 0.1, d / 2 + 0.55);
  awning.rotation.x = 0.28;
  g.add(awning);

  // Decorative stepped Lingnan parapet crown (山花女儿墙)
  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.75, 0.5), bank.columnMat);
  crownBase.position.set(0, groundH + upperH + 0.35, d / 2 - 0.2);
  const crownPeak = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.9, 0.55), bank.columnMat);
  crownPeak.position.set(0, groundH + upperH + 1.0, d / 2 - 0.2);
  g.add(crownBase, crownPeak);

  // Stainless rooftop water tank (quintessential Guangxi roof!)
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 8), bank.metalMat);
  tank.position.set(w * 0.24, groundH + upperH + 0.7, -d * 0.2);
  g.add(tank);

  return g;
}

/**
 * Style 1: 桂西县城瓷砖自建民居 (Narrow ceramic-tile residential building with iconic
 * blue/red/green corrugated metal pitched sun-shed roof + projecting window rain-hoods)
 */
export function createGuangxiTownhouse(
  w: number,
  h: number,
  d: number,
  colorIdx: number,
  bank: ArchMaterialBank,
): THREE.Group {
  const g = new THREE.Group();
  addFoundationSkirt(g, w, d, bank);

  const mat = bank.townhouseMats[colorIdx % bank.townhouseMats.length];
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mainBody.position.y = h / 2;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Projecting balcony slabs & window sun-hoods on street side (+Z)
  const floors = Math.max(2, Math.floor(h / 3.2));
  for (let f = 1; f < floors; f++) {
    const fy = f * 3.1;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.22, 1.05), bank.balconyMat);
    slab.position.set(0, fy, d / 2 + 0.45);
    g.add(slab);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.75, 0.1), bank.railingMat);
    rail.position.set(0, fy + 0.45, d / 2 + 0.92);
    g.add(rail);
  }

  // Iconic sloped metal sun-shed roof (铁皮隔热坡顶) on rooftop!
  const shedH = 1.9;
  const roofMat = bank.tinRoofMats[colorIdx % bank.tinRoofMats.length];
  // 4 steel support corner posts
  for (const px of [-w * 0.44, w * 0.44]) {
    for (const pz of [-d * 0.42, d * 0.42]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, shedH, 0.18), bank.railingMat);
      post.position.set(px, h + shedH / 2, pz);
      g.add(post);
    }
  }
  // Dual-slope pitched tin roof panels
  const slopeW = w * 0.56 + 0.7;
  const panelL = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.16, d + 1.0), roofMat);
  panelL.position.set(-w * 0.24, h + shedH + 0.35, 0);
  panelL.rotation.z = 0.24;
  panelL.castShadow = true;
  const panelR = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.16, d + 1.0), roofMat);
  panelR.position.set(w * 0.24, h + shedH + 0.35, 0);
  panelR.rotation.z = -0.24;
  panelR.castShadow = true;
  g.add(panelL, panelR);

  return g;
}

/**
 * Style 2: 现代县城商住高层 (2-story wider commercial podium + recessed upper residential
 * tower with stacked balcony fins + rooftop elevator penthouse — e.g. 东宁大道/幸福广场/城市春天)
 */
export function createModernHighrise(
  w: number,
  h: number,
  d: number,
  colorIdx: number,
  bank: ArchMaterialBank,
): THREE.Group {
  const g = new THREE.Group();
  addFoundationSkirt(g, w + 1.4, d + 1.4, bank);

  const podiumH = 5.4;
  const towerH = Math.max(9, h - podiumH);
  const towerMat = bank.highriseMats[colorIdx % bank.highriseMats.length];

  // Commercial podium base
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, podiumH, d + 1.4), bank.balconyMat);
  podium.position.y = podiumH / 2;
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  // Dark shopfront glass band on ground level
  const shopBand = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 2.8, d + 1.5), bank.glassMat);
  shopBand.position.y = 1.6;
  g.add(shopBand);

  // Recessed upper tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, towerH, d * 0.86), towerMat);
  tower.position.y = podiumH + towerH / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  // Horizontal balcony cornice bands every 2 floors
  for (let fy = podiumH + 3.8; fy < podiumH + towerH - 1; fy += 4.2) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.32, d * 0.92), bank.balconyMat);
    band.position.y = fy;
    g.add(band);
  }

  // Rooftop elevator penthouse & crown frame
  const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.9, d * 0.92), bank.railingMat);
  crown.position.y = podiumH + towerH + 0.45;
  const pent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 2.8, d * 0.36), bank.balconyMat);
  pent.position.set(0, podiumH + towerH + 1.6, 0);
  g.add(crown, pent);

  return g;
}

// ── Custom Multi-Part Hero Landmark Builders ──────────────────────────

function addCollider(colliders: ColliderBox[], cx: number, cz: number, w: number, d: number, label: string): void {
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, label });
}

export function buildHeroLandmarks(
  parent: THREE.Group,
  colliders: ColliderBox[],
  bank: ArchMaterialBank,
  pos: Record<string, readonly [number, number]>,
  getH: (x: number, z: number) => number,
): { mangoSculpture: THREE.Object3D; plazaBaseY: number } {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.78 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.52 });
  const redPillarMat = new THREE.MeshStandardMaterial({ color: 0xb83028, roughness: 0.6 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x7b7f84, roughness: 0.88 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0x353c42, roughness: 0.78 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.45, metalness: 0.55 });

  // ── 1. 田东中心广场 · 芒果雕塑 + 县人民政府 + 草坪公园 ──────────────
  const [px, pz] = pos.center_plaza;
  const plazaBaseY = getH(px, pz);
  const plazaG = new THREE.Group();
  plazaG.position.set(px, plazaBaseY, pz);

  const plazaPad = new THREE.Mesh(
    new THREE.BoxGeometry(56, 3.6, 48),
    new THREE.MeshStandardMaterial({ map: createPlazaTileTexture(8, 7), roughness: 0.85 }),
  );
  plazaPad.position.y = -1.6;
  plazaPad.receiveShadow = true;
  plazaG.add(plazaPad);

  // Ornamental fountain basin + tiered monument pedestal
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 0.85, 20), stoneMat);
  basin.position.y = 0.55;
  const fountainWater = new THREE.Mesh(
    new THREE.CircleGeometry(7.6, 20),
    new THREE.MeshStandardMaterial({ color: 0x3eb0b8, roughness: 0.2 }),
  );
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.y = 1.02;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.8, 2.8, 14), stoneMat);
  pedestal.position.y = 2.0;
  pedestal.castShadow = true;
  plazaG.add(basin, fountainWater, pedestal);
  addCollider(colliders, px, pz, 11, 11, '中心广场喷泉底座');

  const mangoSculpture = new THREE.Group();
  mangoSculpture.position.set(px, plazaBaseY + 6.4, pz);
  const mangoBody = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0xffc627, emissive: 0xff9f1c, emissiveIntensity: 0.22, roughness: 0.25, metalness: 0.25 }),
  );
  mangoBody.scale.set(0.88, 1.32, 0.78);
  mangoBody.rotation.z = 0.28;
  mangoBody.castShadow = true;
  const mangoLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.18, 0.88),
    new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.55 }),
  );
  mangoLeaf.position.set(1.1, 3.2, 0);
  mangoLeaf.rotation.z = 0.35;
  mangoSculpture.add(mangoBody, mangoLeaf);
  parent.add(mangoSculpture);

  const plazaSign = makeSignBoard('田东中心广场', '中国芒果之乡 · 欢迎逛平马镇', 11.4, 2.6, '#1c4d3a', '#ffc82c', bank.signMaterials);
  plazaSign.position.set(0, 5.4, -22);
  plazaG.add(plazaSign);
  for (const sx of [-4.6, 4.6]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 8), stoneMat);
    p.position.set(sx, 2.7, -22);
    plazaG.add(p);
  }
  parent.add(plazaG);

  // 田东县人民政府 (Symmetrical 3-wing civic building on the hillside!)
  const [gx, gz] = pos.gov;
  const govY = getH(gx, gz);
  const govG = new THREE.Group();
  govG.position.set(gx, govY, gz);
  addFoundationSkirt(govG, 36, 16, bank);
  const govCenter = new THREE.Mesh(new THREE.BoxGeometry(16, 14.5, 14), stoneMat);
  govCenter.position.y = 7.25;
  govCenter.castShadow = true;
  const govLeft = new THREE.Mesh(new THREE.BoxGeometry(10, 10.5, 12), stoneMat);
  govLeft.position.set(-13, 5.25, 0);
  govLeft.castShadow = true;
  const govRight = govLeft.clone();
  govRight.position.x = 13;
  // Front portico columns
  for (const cx of [-5.5, -2, 2, 5.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 6.2, 10), whiteMat);
    col.position.set(cx, 3.1, 7.8);
    govG.add(col);
  }
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 3.2), stoneMat);
  porticoRoof.position.set(0, 6.6, 7.6);
  const govSign = makeSignBoard('田东县人民政府', '平马镇核心行政区', 9.2, 2.1, '#8a1c1c', '#f5c242', bank.signMaterials);
  govSign.position.set(0, 15.6, 7.2);
  const govFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 12, 8), poleMat);
  govFlagPole.position.set(0, 6, 13);
  const govFlag = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 0.08), new THREE.MeshStandardMaterial({ color: 0xde2910 }));
  govFlag.position.set(1.7, 10.8, 13);
  govG.add(govCenter, govLeft, govRight, porticoRoof, govSign, govFlagPole, govFlag);
  parent.add(govG);
  addCollider(colliders, gx, gz, 36, 15, '田东县人民政府');

  // 草坪公园
  const [lx, lz] = pos.lawn_park;
  const lawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(48, 2.2, 36),
    new THREE.MeshStandardMaterial({ color: 0x5aa352, roughness: 0.94 }),
  );
  lawnPad.position.set(lx, getH(lx, lz) - 0.95, lz);
  lawnPad.receiveShadow = true;
  parent.add(lawnPad);

  // ── 2. 田东商都 · 百通世界 · 金穗市场 ────────────────────────────────
  const [sdx, sdz] = pos.shangdu;
  const sdY = getH(sdx, sdz);
  const sdG = new THREE.Group();
  sdG.position.set(sdx, sdY, sdz);
  addFoundationSkirt(sdG, 28, 18, bank);
  const sdPodium = new THREE.Mesh(new THREE.BoxGeometry(28, 8, 18), bank.highriseMats[1]);
  sdPodium.position.y = 4;
  sdPodium.castShadow = true;
  const sdAtrium = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 14), bank.glassMat);
  sdAtrium.position.set(0, 12, 0.5);
  sdAtrium.castShadow = true;
  const sdCanopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.7, 4.5), new THREE.MeshStandardMaterial({ color: 0xf5b82e }));
  sdCanopy.position.set(0, 4.2, 10.5);
  const sdSign = makeSignBoard('田东商都', '商业广场 · [E]接芒果跑腿单', 10.4, 2.3, '#1d5139', '#ffd166', bank.signMaterials);
  sdSign.position.set(0, 21.4, 7.6);
  sdG.add(sdPodium, sdAtrium, sdCanopy, sdSign);
  parent.add(sdG);
  addCollider(colliders, sdx, sdz, 28, 18, '田东商都');

  const [btx, btz] = pos.baitong;
  const btG = createModernHighrise(20, 22, 14, 2, bank);
  btG.position.set(btx, getH(btx, btz), btz);
  const btSign = makeSignBoard('百通世界', '平马潮流街区', 8.0, 1.8, '#1e3a5f', '#ffd166', bank.signMaterials);
  btSign.position.set(0, 7.2, 8.2);
  btG.add(btSign);
  parent.add(btG);
  addCollider(colliders, btx, btz, 21, 15, '百通世界');

  // 金穗市场 (Mango wholesale market canopy + fruit stacks)
  const [jmx, jmz] = pos.jinsui_market;
  const jmY = getH(jmx, jmz);
  const jmG = new THREE.Group();
  jmG.position.set(jmx, jmY, jmz);
  const jmRoof = new THREE.Mesh(new THREE.BoxGeometry(28, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0xe69c1e, roughness: 0.52 }));
  jmRoof.position.y = 7.2;
  jmRoof.castShadow = true;
  jmG.add(jmRoof);
  for (const cx of [-12, 0, 12]) {
    for (const cz of [-6.5, 6.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.2, 8), poleMat);
      p.position.set(cx, 3.6, cz);
      jmG.add(p);
    }
  }
  const jmSign = makeSignBoard('金穗市场 · 鲜芒集散', '桂七 · 台农 · 金煌芒 · [E]接跑腿单', 11.2, 2.2, '#1d5139', '#ffd166', bank.signMaterials);
  jmSign.position.set(0, 9.0, 8.2);
  jmG.add(jmSign);
  parent.add(jmG);

  // ── 3. 经正书院（旧址）+ 南华公园 + 田东高级中学 ─────────────────────
  const [acx, acz] = pos.jingzheng_academy;
  const acY = getH(acx, acz);
  const acG = new THREE.Group();
  acG.position.set(acx, acY, acz);
  addFoundationSkirt(acG, 34, 24, bank);
  // Courtyard enclosure walls
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.8, 22), brickMat);
  wallL.position.set(-15, 1.9, 0);
  const wallR = wallL.clone();
  wallR.position.x = 15;
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.0, 10), brickMat);
  mainHall.position.set(0, 3.5, -5.5);
  mainHall.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(18.5, 4.8, 4), tileRoofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.25, 1, 0.68);
  roof.position.set(0, 9.2, -5.5);
  roof.castShadow = true;
  for (const rx of [-9, -4.5, 0, 4.5, 9]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 6.0, 8), redPillarMat);
    col.position.set(rx, 3.0, 0.2);
    acG.add(col);
  }
  const acSign = makeSignBoard('经正书院', '右江工农民主政府旧址', 10.2, 2.4, '#7a1c1c', '#f5c242', bank.signMaterials);
  acSign.position.set(0, 5.8, 11.2);
  const acFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 11, 8), poleMat);
  acFlagPole.position.set(12.5, 5.5, 9.5);
  const acFlag = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.8, 0.08), new THREE.MeshStandardMaterial({ color: 0xde2910 }));
  acFlag.position.set(14.0, 9.8, 9.5);
  acG.add(wallL, wallR, mainHall, roof, acSign, acFlagPole, acFlag);
  parent.add(acG);
  addCollider(colliders, acx, acz - 5, 25, 11, '经正书院主殿');

  // 南华公园 lake & pavilion
  const [nhx, nhz] = pos.nanhua_park;
  const nhY = getH(nhx, nhz);
  const nhPond = new THREE.Mesh(
    new THREE.CircleGeometry(11, 22),
    new THREE.MeshStandardMaterial({ color: 0x3b9aa3, roughness: 0.25 }),
  );
  nhPond.rotation.x = -Math.PI / 2;
  nhPond.position.set(nhx, nhY + 0.22, nhz);
  parent.add(nhPond);

  // 田东高级中学 (U-shaped campus + athletic running track!)
  const [hsx, hsz] = pos.tiandong_high;
  const hsY = getH(hsx, hsz);
  const hsG = new THREE.Group();
  hsG.position.set(hsx, hsY, hsz);
  addFoundationSkirt(hsG, 36, 16, bank);
  const teachMain = new THREE.Mesh(new THREE.BoxGeometry(34, 12.5, 9), new THREE.MeshStandardMaterial({ color: 0xf4ebd0, roughness: 0.72 }));
  teachMain.position.set(0, 6.25, -8);
  teachMain.castShadow = true;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 12), new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.75 }));
  wingL.position.set(-13, 5, 2);
  const wingR = wingL.clone();
  wingR.position.x = 13;
  // Red athletic track & green pitch in front
  const track = new THREE.Mesh(new THREE.BoxGeometry(28, 0.35, 16), new THREE.MeshStandardMaterial({ color: 0xc25444, roughness: 0.88 }));
  track.position.set(0, 0.2, 16);
  const field = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.9 }));
  field.position.set(0, 0.24, 16);
  const schoolSign = makeSignBoard('田东高级中学', '自治区示范性普通高中', 9.0, 2.0, '#1d4c73', '#ffe27a', bank.signMaterials);
  schoolSign.position.set(0, 13.6, -3.2);
  hsG.add(teachMain, wingL, wingR, track, field, schoolSign);
  parent.add(hsG);
  addCollider(colliders, hsx, hsz - 8, 34, 10, '田东高级中学');

  // ── 4. 田东县人民医院 (L-shaped modern medical complex) ──────────────
  const [hpx, hpz] = pos.tiandong_hospital;
  const hpY = getH(hpx, hpz);
  const hpG = new THREE.Group();
  hpG.position.set(hpx, hpY, hpz);
  addFoundationSkirt(hpG, 26, 28, bank);
  const hpTower = new THREE.Mesh(new THREE.BoxGeometry(16, 17, 24), whiteMat);
  hpTower.position.set(-3, 8.5, 0);
  hpTower.castShadow = true;
  const hpGlass = new THREE.Mesh(new THREE.BoxGeometry(16.2, 10, 18), bank.glassMat);
  hpGlass.position.set(-3, 9.5, 0);
  const hpWing = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 12), whiteMat);
  hpWing.position.set(6, 4, -7);
  hpWing.castShadow = true;
  const erCanopy = new THREE.Mesh(new THREE.BoxGeometry(6, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
  erCanopy.position.set(7.5, 4.4, 4);
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xd62828, emissiveIntensity: 0.45 });
  const cH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 4.6), crossMat);
  cH.position.set(5.3, 14.2, 0);
  const cV = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 1.5), crossMat);
  cV.position.set(5.3, 14.2, 0);
  const hpSign = makeSignBoard('田东县人民医院', '庆平路南段 · 翻车急救中心', 10.4, 2.3, '#f0f7ff', '#e63946', bank.signMaterials);
  hpSign.position.set(5.4, 7.6, 2);
  hpSign.rotation.y = Math.PI / 2;
  hpG.add(hpTower, hpGlass, hpWing, erCanopy, cH, cV, hpSign);
  parent.add(hpG);
  addCollider(colliders, hpx - 3, hpz, 17, 24, '田东县人民医院');

  // ── 5. 田东汽车客运站 + 烧烤城 ────────────────────────────────────────
  const [bsx, bsz] = pos.bus_station;
  const bsY = getH(bsx, bsz);
  const bsG = new THREE.Group();
  bsG.position.set(bsx, bsY, bsz);
  addFoundationSkirt(bsG, 30, 16, bank);
  const bsHall = new THREE.Mesh(new THREE.BoxGeometry(28, 8.5, 14), whiteMat);
  bsHall.position.y = 4.25;
  bsHall.castShadow = true;
  const bsCanopy = new THREE.Mesh(new THREE.BoxGeometry(32, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x2a6ca3 }));
  bsCanopy.position.set(0, 8.8, 5);
  const bsSign = makeSignBoard('田东汽车客运站', '城北客运枢纽', 9.6, 2.1, '#1e527d', '#ffd166', bank.signMaterials);
  bsSign.position.set(0, 10.4, 9.2);
  // 2 stylized county buses parked in front
  for (const bx of [-7, 6]) {
    const bus = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.2, 8.8), new THREE.MeshStandardMaterial({ color: bx < 0 ? 0x2a9d8f : 0x3b82f6 }));
    bus.position.set(bx, 1.7, 11.5);
    bus.castShadow = true;
    bsG.add(bus);
  }
  bsG.add(bsHall, bsCanopy, bsSign);
  parent.add(bsG);
  addCollider(colliders, bsx, bsz, 28, 14, '田东汽车客运站');

  // 烧烤城 (Glowing red lanterns + pitched night-market stalls)
  const [bbx, bbz] = pos.bbq_city;
  const bbY = getH(bbx, bbz);
  const bbG = new THREE.Group();
  bbG.position.set(bbx, bbY, bbz);
  const bbqGate = makeSignBoard('田东烧烤城 · 夜宵美食街', '卷筒粉 · 老友粉 · 炭火烧烤 · [E]嗦粉', 12.2, 2.5, '#8f221b', '#ffd166', bank.signMaterials);
  bbqGate.position.set(0, 6.0, 15);
  bbG.add(bbqGate);
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xff4b3a, emissive: 0xff5a26, emissiveIntensity: 0.7, roughness: 0.4 });
  bank.lanternMaterials.push(lanternMat);
  for (let lz = -14; lz <= 14; lz += 5.5) {
    for (const lx of [-6.5, 6.5]) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), lanternMat);
      lan.position.set(lx, 5.2, lz);
      bbG.add(lan);
    }
  }
  const stallDefs: Array<[number, number, string, string]> = [
    [-12, -7, '黄记卷筒粉', '#c95628'],
    [-12, 6, '田东老友粉', '#a83c24'],
    [12, -7, '桂西酸嘢', '#2a7c4b'],
    [12, 6, '炭火烧烤', '#d48d18'],
  ];
  stallDefs.forEach(([sx, sz, title, color]) => {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.4, 3.0), new THREE.MeshStandardMaterial({ color: 0x6b4f35 }));
    counter.position.set(sx, 0.7, sz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.5, 4), new THREE.MeshStandardMaterial({ color }));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(sx, 4.1, sz);
    const sign = makeSignBoard(title, '', 4.8, 1.05, color, '#ffe89a', bank.signMaterials);
    sign.position.set(sx, 3.4, sz);
    sign.rotation.y = Math.PI / 2;
    bbG.add(counter, roof, sign);
    addCollider(colliders, bbx + sx, bbz + sz, 5.4, 3.0, title);
  });
  parent.add(bbG);

  // ── 6. 田东旧火车站（仅复古站房与前广场，不铺铁轨） ─────────────────
  const [ox, oz] = pos.old_station;
  const oldY = getH(ox, oz);
  const oldG = new THREE.Group();
  oldG.position.set(ox, oldY, oz);
  addFoundationSkirt(oldG, 34, 14, bank);
  const oldTex = createOldStationFacadeTexture();
  const oldBody = new THREE.Mesh(new THREE.BoxGeometry(32, 9.5, 12), new THREE.MeshStandardMaterial({ map: oldTex, roughness: 0.92 }));
  oldBody.position.y = 4.75;
  oldBody.castShadow = true;
  const oldRoof = new THREE.Mesh(new THREE.BoxGeometry(34, 1.1, 14), tileRoofMat);
  oldRoof.position.y = 9.9;
  const oldSign = makeSignBoard('田东站（旧站房）', '已停办客运 · 怀旧货运老站', 11.4, 2.4, '#525750', '#d9d2be', bank.signMaterials);
  oldSign.position.set(0, 11.6, 6.2);
  oldG.add(oldBody, oldRoof, oldSign);
  parent.add(oldG);
  addCollider(colliders, ox, oz, 32, 12, '田东旧火车站');

  // ── 7. 田东北站（高铁站 · 现代大屋盖 + 开阔站前广场） ───────────────
  const [nx, nz] = pos.tiandong_north;
  const northY = getH(nx, nz);
  const northG = new THREE.Group();
  northG.position.set(nx, northY, nz);
  const sqPad = new THREE.Mesh(
    new THREE.BoxGeometry(92, 3.8, 62),
    new THREE.MeshStandardMaterial({ map: createPlazaTileTexture(11, 7), roughness: 0.82 }),
  );
  sqPad.position.set(0, -1.7, 16);
  sqPad.receiveShadow = true;
  const hsGlass = new THREE.Mesh(new THREE.BoxGeometry(58, 13, 18), bank.glassMat);
  hsGlass.position.set(0, 6.5, -26);
  hsGlass.castShadow = true;
  const hsRoof = new THREE.Mesh(new THREE.BoxGeometry(74, 2.4, 28), whiteMat);
  hsRoof.position.set(0, 14.2, -22);
  hsRoof.castShadow = true;
  const hsCanopyTrim = new THREE.Mesh(new THREE.BoxGeometry(75, 0.7, 29), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
  hsCanopyTrim.position.set(0, 13.0, -22);
  const hsSign = makeSignBoard('田东北站', '南昆客专 · 高铁站前广场', 13.0, 2.8, '#0b3c5d', '#ffffff', bank.signMaterials);
  hsSign.position.set(0, 17.2, -8.5);
  northG.add(sqPad, hsGlass, hsRoof, hsCanopyTrim, hsSign);
  parent.add(northG);
  addCollider(colliders, nx, nz - 26, 58, 18, '田东北站站房');

  // ── 8. G80 广昆高速 · 田东收费站（最南端边界） ───────────────────────
  const [tx, tz] = pos.g80_toll;
  const tollY = getH(tx, tz);
  const tollG = new THREE.Group();
  tollG.position.set(tx, tollY, tz);
  const tollRoof = new THREE.Mesh(new THREE.BoxGeometry(48, 2.2, 15), new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.4 }));
  tollRoof.position.set(0, 8.2, 6);
  tollRoof.castShadow = true;
  const tollTrim = new THREE.Mesh(new THREE.BoxGeometry(48.6, 0.65, 15.5), whiteMat);
  tollTrim.position.set(0, 7.1, 6);
  tollG.add(tollRoof, tollTrim);
  for (const bx of [-18, -9, 0, 9, 18]) {
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.4, 5.4), whiteMat);
    booth.position.set(bx, 1.7, 6);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 8.0, 8), poleMat);
    col.position.set(bx, 4.0, 6);
    tollG.add(booth, col);
    addCollider(colliders, tx + bx, tz + 6, 2.1, 5.4, '高速收费亭');
  }
  const tollSign = makeSignBoard('田东收费站', 'G80 广昆高速 · ← 百色   南宁 →', 15.0, 2.8, '#0f6b3d', '#ffffff', bank.signMaterials);
  tollSign.position.set(0, 10.8, -1.6);
  tollG.add(tollSign);
  parent.add(tollG);

  return { mangoSculpture, plazaBaseY };
}
