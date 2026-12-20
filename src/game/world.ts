import * as THREE from 'three';
import type { ColliderBox, LandmarkDef, TimeOfDay } from './types';
import {
  createBuildingFacadeTexture,
  createGrassTexture,
  createPlazaTileTexture,
  createRoadTexture,
  createSignTexture,
  createWaterTexture,
  createWindowGlowTexture,
} from './textures';

export const WORLD_HALF_SIZE = 152;
export const HOSPITAL_RESPAWN = new THREE.Vector3(58, 0, 32);

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'mango_plaza',
    name: '芒果文化广场',
    shortName: '芒果广场',
    subtitle: '田东县城地标 · 中国芒果之乡',
    trivia: '田东地处右江河谷“天然大温室”，出产的桂七香芒香气浓郁、全国闻名！',
    x: 0,
    z: -24,
    radius: 13,
    color: '#f5b82e',
  },
  {
    id: 'jingzheng_academy',
    name: '右江工农民主政府旧址（经正书院）',
    shortName: '经正书院',
    subtitle: '红色历史旧址 · 南华路',
    trivia: '始建于1877年的经正书院，是百色起义与右江工农民主政府成立的策源地。',
    x: -56,
    z: -50,
    radius: 11,
    color: '#d9483b',
    hasDeliveryDropoff: true,
  },
  {
    id: 'mango_market',
    name: '田东芒果交易中心',
    shortName: '芒果市场',
    subtitle: '鲜芒集散 · 接单跑腿起点',
    trivia: '每年7-9月芒果季，这里汇集桂七、台农、金煌芒，全国订单从这发车！',
    x: 56,
    z: -48,
    radius: 12,
    color: '#f29f05',
    hasDeliveryPickup: true,
  },
  {
    id: 'qingping_nightmarket',
    name: '庆平路美食街 · 平马夜市',
    shortName: '平马夜市',
    subtitle: '黄记卷筒粉 · 老友粉 · 酸嘢',
    trivia: '庆平路傍晚灯笼亮起，黄记卷筒粉淋上黄皮酱，再配一碗桂西酸嘢最巴适！',
    x: -44,
    z: 30,
    radius: 11,
    color: '#ff6b4a',
    hasFoodStall: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'youjiang_pier',
    name: '右江平马码头',
    shortName: '平马码头',
    subtitle: '滨江栈桥 · 右江垂钓点',
    trivia: '平马镇依右江而建，古码头曾是桂西重要水运枢纽，如今是钓鱼吹晚风宝地。',
    x: 18,
    z: 84,
    radius: 9,
    color: '#2eb3b8',
    hasFishing: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'tiandong_hospital',
    name: '田东县人民医院',
    shortName: '县医院',
    subtitle: '翻车复活点 · 翘头悠着点',
    trivia: '友好提示：骑电驴莫翘太高喂，翻车和掉右江都会被拉回这里免费抢救！',
    x: 68,
    z: 32,
    radius: 10,
    color: '#4ea8de',
    isHospital: true,
    hasDeliveryDropoff: true,
  },
];

export interface WorldRefs {
  group: THREE.Group;
  colliders: ColliderBox[];
  waterMesh: THREE.Mesh;
  waterTexture: THREE.CanvasTexture;
  mangoSculpture: THREE.Object3D;
  beaconRings: Map<string, THREE.Mesh>;
  lanternMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  buildingMaterials: THREE.MeshStandardMaterial[];
  signMaterials: THREE.MeshStandardMaterial[];
  deliveryBeacon: THREE.Group;
  deliveryRing: THREE.Mesh;
  update: (elapsed: number, dt: number) => void;
  applyTimeOfDay: (mode: TimeOfDay) => void;
  getGroundHeight: (x: number, z: number) => number;
  isInDeepWater: (x: number, z: number) => boolean;
}

// River spans Z: 82..148 across full width
const RIVER_MIN_Z = 82;
const RIVER_MAX_Z = 148;
// Youjiang Bridge spans X: -40..-28, Z: 70..158
const BRIDGE_CENTER_X = -34;
const BRIDGE_HALF_WIDTH = 6;
const BRIDGE_DECK_Y = 2.4;
// Pier spans X: 13..23, Z: 74..93
const PIER_MIN_X = 12;
const PIER_MAX_X = 24;
const PIER_MIN_Z = 74;
const PIER_MAX_Z = 93;

export function getGroundHeight(x: number, z: number): number {
  // Youjiang Bridge ramps and elevated deck
  if (Math.abs(x - BRIDGE_CENTER_X) <= BRIDGE_HALF_WIDTH + 0.5) {
    if (z >= 70 && z < 84) {
      return ((z - 70) / 14) * BRIDGE_DECK_Y;
    }
    if (z >= 84 && z <= 146) {
      return BRIDGE_DECK_Y;
    }
    if (z > 146 && z <= 160) {
      return ((160 - z) / 14) * BRIDGE_DECK_Y;
    }
  }
  // Wooden pier safe deck over water
  if (x >= PIER_MIN_X && x <= PIER_MAX_X && z >= PIER_MIN_Z && z <= PIER_MAX_Z) {
    return 0.42;
  }
  return 0;
}

export function isInDeepWater(x: number, z: number): boolean {
  if (z <= RIVER_MIN_Z + 0.6 || z >= RIVER_MAX_Z - 0.6) return false;
  // Safe on bridge
  if (Math.abs(x - BRIDGE_CENTER_X) <= BRIDGE_HALF_WIDTH + 0.4 && z >= 70 && z <= 160) return false;
  // Safe on pier
  if (x >= PIER_MIN_X - 0.3 && x <= PIER_MAX_X + 0.3 && z >= PIER_MIN_Z && z <= PIER_MAX_Z + 0.2) return false;
  return true;
}

function addCollider(
  colliders: ColliderBox[],
  cx: number,
  cz: number,
  w: number,
  d: number,
  label?: string,
  maxY = 12,
): void {
  colliders.push({
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    maxY,
    label,
  });
}

function makeSignBoard(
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
    emissiveIntensity: 0.14,
    roughness: 0.55,
  });
  signMaterials.push(mat);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.7 }),
  );
  frame.castShadow = true;
  g.add(frame);

  const faceF = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  faceF.position.z = 0.14;
  const faceB = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  faceB.rotation.y = Math.PI;
  faceB.position.z = -0.14;
  g.add(faceF, faceB);

  return g;
}

function makeRoadStrip(
  w: number,
  d: number,
  x: number,
  z: number,
  roadMat: THREE.Material,
  dashAxis: 'x' | 'z',
  group: THREE.Group,
): void {
  const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), roadMat);
  road.position.set(x, 0.02, z);
  road.receiveShadow = true;
  group.add(road);

  const dashMat = new THREE.MeshStandardMaterial({ color: 0xf4ead0, roughness: 0.9 });
  if (dashAxis === 'x') {
    for (let px = x - w / 2 + 4; px < x + w / 2 - 4; px += 8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.32), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(px, 0.048, z);
      group.add(dash);
    }
  } else {
    for (let pz = z - d / 2 + 4; pz < z + d / 2 - 4; pz += 8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 3.6), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.048, pz);
      group.add(dash);
    }
  }
}

export function buildWorld(): WorldRefs {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const buildingMaterials: THREE.MeshStandardMaterial[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const beaconRings = new Map<string, THREE.Mesh>();

  // ── Ground & Riverbank Terrain ─────────────────────────────────────
  const grassTex = createGrassTexture(22, 16);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });

  // North main town landmass: Z -170..82
  const northGround = new THREE.Mesh(new THREE.BoxGeometry(360, 1.2, 252), grassMat);
  northGround.position.set(0, -0.6, -44);
  northGround.receiveShadow = true;
  group.add(northGround);

  // South riverbank landmass: Z 148..200
  const southGround = new THREE.Mesh(new THREE.BoxGeometry(360, 1.2, 52), grassMat);
  southGround.position.set(0, -0.6, 174);
  southGround.receiveShadow = true;
  group.add(southGround);

  // Embankment concrete walls along Youjiang River
  const bankMat = new THREE.MeshStandardMaterial({ color: 0xb7b09d, roughness: 0.88 });
  const northBank = new THREE.Mesh(new THREE.BoxGeometry(360, 1.1, 2.2), bankMat);
  northBank.position.set(0, -0.45, RIVER_MIN_Z);
  const southBank = northBank.clone();
  southBank.position.z = RIVER_MAX_Z;
  group.add(northBank, southBank);

  // River bed
  const riverBed = new THREE.Mesh(
    new THREE.PlaneGeometry(360, RIVER_MAX_Z - RIVER_MIN_Z + 4),
    new THREE.MeshStandardMaterial({ color: 0x16444a, roughness: 1 }),
  );
  riverBed.rotation.x = -Math.PI / 2;
  riverBed.position.set(0, -1.35, (RIVER_MIN_Z + RIVER_MAX_Z) / 2);
  group.add(riverBed);

  // Animated Youjiang River water plane
  const waterTexture = createWaterTexture();
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTexture,
    color: 0x2f9aa1,
    roughness: 0.22,
    metalness: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(360, RIVER_MAX_Z - RIVER_MIN_Z), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.45, (RIVER_MIN_Z + RIVER_MAX_Z) / 2);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Scenic Guangxi Karst hills on horizon (north, west, east, south)
  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x457350, roughness: 0.96 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x355d42, roughness: 0.96 });
  const hillSpots: Array<[number, number, number, number]> = [
    [-125, -138, 36, 42],
    [-60, -148, 42, 34],
    [12, -144, 34, 48],
    [82, -145, 44, 38],
    [138, -120, 32, 32],
    [-142, 165, 34, 40],
    [-70, 178, 36, 36],
    [5, 176, 40, 44],
    [85, 174, 38, 35],
    [140, 166, 34, 46],
    [-156, -15, 28, 30],
    [156, -10, 30, 34],
  ];
  hillSpots.forEach(([hx, hz, r, h], i) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 === 0 ? hillMat1 : hillMat2);
    hill.position.set(hx, h / 2 - 2, hz);
    hill.rotation.y = i * 0.7;
    group.add(hill);
  });

  // ── Road Network (Pingma Town grid) ────────────────────────────────
  const roadTex = createRoadTexture(12, 1);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92 });
  // East-West avenues
  makeRoadStrip(172, 12, 0, 0, roadMat, 'x', group);     // 芒果大道
  makeRoadStrip(172, 10, 0, 68, roadMat, 'x', group);    // 滨江路
  makeRoadStrip(172, 10, 0, -70, roadMat, 'x', group);   // 北环路
  // North-South avenues
  makeRoadStrip(11, 148, 0, 0, roadMat, 'z', group);     // 庆平路
  makeRoadStrip(10, 148, -76, 0, roadMat, 'z', group);   // 西环路
  makeRoadStrip(10, 148, 76, 0, roadMat, 'z', group);    // 东环路

  // Road Name Pillars on 芒果大道
  const aveSign = makeSignBoard('芒果大道', 'MANGO AVE · 平马镇中心', 6.4, 1.8, '#174736', '#f5c242', signMaterials);
  aveSign.position.set(-10.5, 4.4, 7.2);
  group.add(aveSign);
  const avePole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.4, 8), bankMat);
  avePole.position.set(-10.5, 2.2, 7.2);
  group.add(avePole);

  // Youjiang Bridge (右江大桥)
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x525861, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xede6d6, roughness: 0.7 });
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HALF_WIDTH * 2, 0.6, 62), bridgeMat);
  bridgeDeck.position.set(BRIDGE_CENTER_X, BRIDGE_DECK_Y - 0.3, 115);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  group.add(bridgeDeck);

  // North & south ramps
  const rampLen = Math.hypot(14, BRIDGE_DECK_Y);
  const rampAngle = Math.atan2(BRIDGE_DECK_Y, 14);
  const nRamp = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HALF_WIDTH * 2, 0.5, rampLen), bridgeMat);
  nRamp.position.set(BRIDGE_CENTER_X, BRIDGE_DECK_Y / 2 - 0.2, 77);
  nRamp.rotation.x = -rampAngle;
  nRamp.receiveShadow = true;
  const sRamp = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HALF_WIDTH * 2, 0.5, rampLen), bridgeMat);
  sRamp.position.set(BRIDGE_CENTER_X, BRIDGE_DECK_Y / 2 - 0.2, 153);
  sRamp.rotation.x = rampAngle;
  sRamp.receiveShadow = true;
  group.add(nRamp, sRamp);

  // Bridge side railings & iconic arch
  for (const sx of [-BRIDGE_HALF_WIDTH + 0.3, BRIDGE_HALF_WIDTH - 0.3]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 62), railMat);
    rail.position.set(BRIDGE_CENTER_X + sx, BRIDGE_DECK_Y + 0.55, 115);
    group.add(rail);
  }
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(24, 0.7, 8, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.4, metalness: 0.2 }),
  );
  arch.rotation.y = Math.PI / 2;
  arch.position.set(BRIDGE_CENTER_X - BRIDGE_HALF_WIDTH + 0.4, BRIDGE_DECK_Y - 1, 115);
  group.add(arch);
  const arch2 = arch.clone();
  arch2.position.x = BRIDGE_CENTER_X + BRIDGE_HALF_WIDTH - 0.4;
  group.add(arch2);

  // Bridge pillars
  for (const pz of [94, 115, 136]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4.2, 10), bankMat);
    pillar.position.set(BRIDGE_CENTER_X, 0.3, pz);
    group.add(pillar);
  }

  // ── Landmark 1: 芒果文化广场 (0, 0, -24) ───────────────────────────
  const plazaTex = createPlazaTileTexture(6, 5);
  const plazaMesh = new THREE.Mesh(
    new THREE.BoxGeometry(38, 0.12, 32),
    new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.85 }),
  );
  plazaMesh.position.set(0, 0.06, -24);
  plazaMesh.receiveShadow = true;
  group.add(plazaMesh);

  // Giant golden mango pedestal + rotating sculpture
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.6, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.72 }),
  );
  pedestal.position.set(0, 1.1, -24);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);
  addCollider(colliders, 0, -24, 6.2, 6.2, '芒果雕塑底座');

  const mangoSculpture = new THREE.Group();
  mangoSculpture.position.set(0, 5.2, -24);
  const bigMangoMat = new THREE.MeshStandardMaterial({
    color: 0xffc627,
    emissive: 0xff9f1c,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.22,
  });
  const mangoBody = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12), bigMangoMat);
  mangoBody.scale.set(0.88, 1.32, 0.78);
  mangoBody.rotation.z = 0.28;
  mangoBody.castShadow = true;
  mangoSculpture.add(mangoBody);

  const mangoLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.16, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.6 }),
  );
  mangoLeaf.position.set(0.9, 2.8, 0);
  mangoLeaf.rotation.z = 0.35;
  mangoSculpture.add(mangoLeaf);
  group.add(mangoSculpture);

  const plazaSign = makeSignBoard('芒果文化广场', '中国芒果之乡 · 欢迎逛田东', 8.2, 2.4, '#1c4d3a', '#ffc82c', signMaterials);
  plazaSign.position.set(0, 4.2, -11);
  group.add(plazaSign);
  for (const sx of [-3.4, 3.4]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.2, 8), bankMat);
    p.position.set(sx, 2.1, -11);
    group.add(p);
  }

  // ── Landmark 2: 经正书院 / 右江工农民主政府旧址 (-56, 0, -50) ───────
  const acadBase = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0xc8c0b4, roughness: 0.9 }),
  );
  acadBase.position.set(-56, 0.07, -50);
  acadBase.receiveShadow = true;
  group.add(acadBase);

  const brickMat = new THREE.MeshStandardMaterial({ color: 0x7d8084, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.78 });
  const redPillarMat = new THREE.MeshStandardMaterial({ color: 0xb83028, roughness: 0.6 });

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(18, 6.2, 9), brickMat);
  mainHall.position.set(-56, 3.1, -55);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  group.add(mainHall);
  addCollider(colliders, -56, -55, 18, 9, '经正书院主殿');

  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(13.5, 4.2, 4), roofMat);
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.scale.set(1.25, 1, 0.72);
  hallRoof.position.set(-56, 8.1, -55);
  hallRoof.castShadow = true;
  group.add(hallRoof);

  for (const px of [-62, -58, -54, -50]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 5.2, 8), redPillarMat);
    col.position.set(px, 2.6, -50.2);
    group.add(col);
  }
  const acadSign = makeSignBoard('经正书院', '右江工农民主政府旧址', 9.2, 2.4, '#7a1c1c', '#f5c242', signMaterials);
  acadSign.position.set(-56, 5.4, -44);
  group.add(acadSign);
  // Courtyard side gate posts
  for (const gx of [-61, -51]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.4, 1.1), redPillarMat);
    post.position.set(gx, 2.7, -44);
    post.castShadow = true;
    group.add(post);
  }

  // Red flag
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 9, 8), bankMat);
  flagPole.position.set(-46, 4.5, -45);
  group.add(flagPole);
  const redFlag = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.5, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xde2910, roughness: 0.65 }),
  );
  redFlag.position.set(-44.6, 8.1, -45);
  group.add(redFlag);

  // ── Landmark 3: 田东芒果交易中心 (56, 0, -48) ──────────────────────
  const mktFloor = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.9 }),
  );
  mktFloor.position.set(56, 0.06, -48);
  mktFloor.receiveShadow = true;
  group.add(mktFloor);

  // Large golden-green market canopy
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xe69c1e, roughness: 0.55 });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(24, 1.1, 14), canopyMat);
  canopy.position.set(56, 6.8, -50);
  canopy.castShadow = true;
  group.add(canopy);
  for (const px of [45.5, 56, 66.5]) {
    for (const pz of [-55.5, -44.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 6.8, 8), bankMat);
      col.position.set(px, 3.4, pz);
      col.castShadow = true;
      group.add(col);
    }
  }
  const mktSign = makeSignBoard('田东芒果交易中心', '桂七 · 台农 · 金煌芒 · [E]接跑腿单', 10.6, 2.5, '#1d5139', '#ffd166', signMaterials);
  mktSign.position.set(56, 8.4, -42.8);
  group.add(mktSign);

  // Stacked mango crates inside market
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb87635, roughness: 0.85 });
  const fruitMat = new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.4 });
  for (const [cx, cz] of [
    [49, -51],
    [52, -51],
    [60, -51],
    [63, -51],
    [56, -54],
  ] as const) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.8), crateMat);
    stack.position.set(cx, 0.7, cz);
    stack.castShadow = true;
    group.add(stack);
    addCollider(colliders, cx, cz, 2.2, 1.8, '芒果筐堆');
    const pile = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 1.5), fruitMat);
    pile.position.set(cx, 1.62, cz);
    group.add(pile);
  }

  // ── Landmark 4: 庆平路美食街 · 平马夜市 (-44, 0, 30) ────────────────
  const nmFloor = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.12, 26),
    new THREE.MeshStandardMaterial({ color: 0xc9bca8, roughness: 0.9 }),
  );
  nmFloor.position.set(-44, 0.06, 30);
  nmFloor.receiveShadow = true;
  group.add(nmFloor);

  const nmGate = makeSignBoard('庆平路美食街 · 平马夜市', '黄记卷筒粉 · 老友粉 · 酸嘢 · [E]嗦粉', 10.6, 2.3, '#8f221b', '#ffd166', signMaterials);
  nmGate.position.set(-44, 5.2, 19);
  group.add(nmGate);
  for (const gx of [-49.2, -38.8]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.2, 0.6), redPillarMat);
    p.position.set(gx, 2.6, 19);
    group.add(p);
  }

  const stalls: Array<[number, number, string, string]> = [
    [-51, 26, '黄记卷筒粉', '#c95628'],
    [-51, 35, '田东老友粉', '#a83c24'],
    [-37, 26, '桂西酸嘢', '#2a7c4b'],
    [-37, 35, '鲜炸芒果酥', '#d48d18'],
  ];
  stalls.forEach(([sx, sz, title, color]) => {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.25, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.85 }),
    );
    counter.position.set(sx, 0.625, sz);
    counter.castShadow = true;
    group.add(counter);
    addCollider(colliders, sx, sz, 4.4, 2.4, title);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.35, 3.4),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
    );
    roof.position.set(sx, 3.25, sz);
    roof.castShadow = true;
    group.add(roof);

    const sign = makeSignBoard(title, '', 4.4, 1.0, color, '#ffe89a', signMaterials);
    sign.position.set(sx, 3.9, sz + (sx < -44 ? 1.5 : -1.5));
    sign.rotation.y = sx < -44 ? Math.PI / 2 : -Math.PI / 2;
    group.add(sign);
  });

  // Glowing red night-market lanterns
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xff4b3a,
    emissive: 0xff5a26,
    emissiveIntensity: 0.5,
    roughness: 0.4,
  });
  lanternMaterials.push(lanternMat);
  for (let lz = 21; lz <= 39; lz += 4.5) {
    for (const lx of [-46.8, -41.2]) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), lanternMat);
      lan.scale.set(1, 0.82, 1);
      lan.position.set(lx, 4.75, lz);
      group.add(lan);
    }
  }

  // ── Landmark 5: 右江平马码头 (18, 0, 84) ───────────────────────────
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x8f6642, roughness: 0.88 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(PIER_MAX_X - PIER_MIN_X, 0.52, PIER_MAX_Z - PIER_MIN_Z), pierMat);
  pierDeck.position.set((PIER_MIN_X + PIER_MAX_X) / 2, 0.16, (PIER_MIN_Z + PIER_MAX_Z) / 2);
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  group.add(pierDeck);

  // Pier wooden pilings
  for (const px of [13, 23]) {
    for (const pz of [76, 84, 92]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 2.8, 8), pierMat);
      post.position.set(px, -0.2, pz);
      group.add(post);
    }
  }
  const pierSign = makeSignBoard('右江平马码头', '[E] 甩竿钓江鲫 · 小心别掉江', 7.8, 2.0, '#164d57', '#7ee8e8', signMaterials);
  pierSign.position.set(18, 4.0, 75.5);
  group.add(pierSign);

  // Cute docked wooden boat next to pier
  const boat = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.65, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 }),
  );
  boat.position.set(26.5, -0.15, 89);
  boat.rotation.y = 0.12;
  group.add(boat);

  // ── Landmark 6: 田东县人民医院 (68, 0, 32) ─────────────────────────
  const hospBody = new THREE.Mesh(
    new THREE.BoxGeometry(16, 12, 22),
    new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.55 }),
  );
  hospBody.position.set(68, 6, 32);
  hospBody.castShadow = true;
  hospBody.receiveShadow = true;
  group.add(hospBody);
  addCollider(colliders, 68, 32, 16, 22, '田东县人民医院');

  // Red Cross emblem
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xd62828, emissiveIntensity: 0.35 });
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.3, 3.8), crossMat);
  crossH.position.set(59.9, 9.6, 32);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 1.3), crossMat);
  crossV.position.set(59.9, 9.6, 32);
  group.add(crossH, crossV);

  const hospSign = makeSignBoard('田东县人民医院', '翻车急救中心 · 欢迎再来翘头', 8.6, 2.2, '#f0f7ff', '#e63946', signMaterials);
  hospSign.position.set(59.8, 5.2, 32);
  hospSign.rotation.y = -Math.PI / 2;
  group.add(hospSign);

  // Hospital entrance mat (respawn pad)
  const bayMat = new THREE.Mesh(new THREE.BoxGeometry(6, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xd9e8f5, roughness: 0.85 }));
  bayMat.position.set(57, 0.04, 32);
  group.add(bayMat);

  // ── Landmark Ground Beacon Rings ───────────────────────────────────
  LANDMARKS.forEach((lm) => {
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(lm.color),
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lm.x, lm.id === 'youjiang_pier' ? 0.5 : 0.16, lm.z);
    group.add(ring);
    beaconRings.set(lm.id, ring);
  });

  // ── Delivery Target Tall Beacon (hidden until mission active) ──────
  const deliveryBeacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.2, 26, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd026,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 13;
  deliveryBeacon.add(beam);

  const deliveryRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.9, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd026, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  deliveryRing.rotation.x = -Math.PI / 2;
  deliveryRing.position.y = 0.28;
  deliveryBeacon.add(deliveryRing);
  deliveryBeacon.visible = false;
  group.add(deliveryBeacon);

  // ── Guangxi County-Town Shop-houses (骑楼/居民楼) ───────────────────
  const glowTex = createWindowGlowTexture();
  const facadeColors = ['#f0dfc8', '#dfeadb', '#e6d8cc', '#d4e2ea', '#f2e6cf', '#e8d4c8'];
  const shopNames = ['田东粉店', '五金百货', '芒果驿站', '平马便利', '壮乡茗茶', '电驴修配', '奶茶酸嘢', '老街理发'];

  const buildingSpots: Array<[number, number, number, number, number]> = [
    // [x, z, w, h, d]
    [-26, -24, 10, 11, 10],
    [-26, -42, 11, 13, 9],
    [28, -22, 10, 10, 10],
    [28, -42, 10, 14, 9],
    [-20, 22, 10, 12, 10],
    [-20, 44, 11, 9, 10],
    [22, 22, 11, 11, 10],
    [22, 46, 10, 13, 9],
    [40, 24, 10, 10, 10],
    [40, 48, 11, 12, 9],
    [-64, 16, 8, 9, 10],
    [-64, 48, 9, 11, 10],
    [-10, -56, 12, 10, 8],
    [14, -56, 12, 11, 8],
    [88, -16, 10, 14, 12],
    [90, 10, 10, 11, 10],
    [-90, -24, 10, 12, 11],
    [-90, 24, 10, 10, 12],
  ];

  buildingSpots.forEach(([bx, bz, w, h, d], idx) => {
    const facadeTex = createBuildingFacadeTexture(facadeColors[idx % facadeColors.length], shopNames[idx % shopNames.length]);
    const mat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      emissive: 0xffd27a,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.82,
    });
    buildingMaterials.push(mat);

    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(bx, h / 2, bz);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
    addCollider(colliders, bx, bz, w, d, '街边建筑');

    // Simple rooftop parapet
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5),
      new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.85 }),
    );
    roof.position.set(bx, h + 0.25, bz);
    group.add(roof);
  });

  // ── Instanced Mango Trees (with golden fruits!) ────────────────────
  const treeCoords: Array<[number, number]> = [];
  for (let x = -66; x <= 66; x += 22) {
    if (Math.abs(x) < 10) continue;
    treeCoords.push([x, -9]);
    treeCoords.push([x, 9]);
  }
  for (let x = -66; x <= 66; x += 20) {
    if (Math.abs(x - BRIDGE_CENTER_X) < 11) continue;
    if (x >= 10 && x <= 26) continue;
    treeCoords.push([x, 76]);
  }
  // Extra park trees near north & south edges
  treeCoords.push(
    [-16, -24], [16, -24], [-14, -36], [14, -36],
    [-40, -60], [-20, -60], [22, -60], [38, -60],
    [-64, 58], [-44, 58], [46, 58], [66, 58],
    [-52, 162], [-18, 162], [6, 162], [32, 162],
  );

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c4c34, roughness: 0.92 });
  const crownGeo = new THREE.DodecahedronGeometry(2.2, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3f8f45, roughness: 0.88 });
  const mangoDotGeo = new THREE.SphereGeometry(0.24, 6, 5);
  const mangoDotMat = new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.4 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  const mangoDots = new THREE.InstancedMesh(mangoDotGeo, mangoDotMat, treeCoords.length * 2);
  trunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;

  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz], i) => {
    const scale = 0.85 + ((i * 37) % 10) * 0.04;
    dummy.position.set(tx, 1.4 * scale, tz);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.6 * scale, tz);
    dummy.scale.set(scale * 1.12, scale * 0.92, scale * 1.12);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    // 2 golden mangoes visible per tree
    dummy.position.set(tx + 1.1 * scale, 3.1 * scale, tz + 0.9 * scale);
    dummy.scale.set(1, 1.25, 1);
    dummy.updateMatrix();
    mangoDots.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(tx - 1.0 * scale, 3.3 * scale, tz - 0.8 * scale);
    dummy.updateMatrix();
    mangoDots.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  group.add(trunks, crowns, mangoDots);

  // ── Street Lamps along 芒果大道 & 滨江路 ───────────────────────────
  const lampCoords: Array<[number, number]> = [];
  for (let x = -64; x <= 64; x += 32) {
    lampCoords.push([x, -7.2]);
    lampCoords.push([x, 61.5]);
  }
  const lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.2, 6);
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.6, metalness: 0.5 });
  const lampBulbGeo = new THREE.SphereGeometry(0.28, 8, 6);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xffd166,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  lampBulbMaterials.push(lampBulbMat);

  const polesInst = new THREE.InstancedMesh(lampPoleGeo, lampPoleMat, lampCoords.length);
  const bulbsInst = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 2.6, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    polesInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.3, lz);
    dummy.updateMatrix();
    bulbsInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(polesInst, bulbsInst);

  // ── Update & Day/Sunset/Night Emissive Control ─────────────────────
  const update = (elapsed: number, dt: number): void => {
    mangoSculpture.rotation.y += dt * 0.75;
    mangoSculpture.position.y = 5.2 + Math.sin(elapsed * 1.8) * 0.28;

    waterTexture.offset.x = (elapsed * 0.03) % 1;
    waterTexture.offset.y = Math.sin(elapsed * 0.35) * 0.02;

    beaconRings.forEach((ring, idx) => {
      const phase = elapsed * 2.4 + idx.length;
      const s = 1 + Math.sin(phase) * 0.08;
      ring.scale.set(s, s, 1);
    });

    if (deliveryBeacon.visible) {
      deliveryBeacon.rotation.y += dt * 1.2;
      const pulse = 1 + Math.sin(elapsed * 5) * 0.14;
      deliveryRing.scale.set(pulse, pulse, 1);
    }
  };

  const applyTimeOfDay = (mode: TimeOfDay): void => {
    const isNight = mode === 'night';
    const isSunset = mode === 'sunset';
    lanternMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.8 : isSunset ? 1.0 : 0.3;
    });
    lampBulbMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 2.1 : isSunset ? 1.1 : 0.15;
    });
    buildingMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.38 : 0.03;
    });
    signMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 0.75 : isSunset ? 0.42 : 0.12;
    });
  };

  return {
    group,
    colliders,
    waterMesh,
    waterTexture,
    mangoSculpture,
    beaconRings,
    lanternMaterials,
    lampBulbMaterials,
    buildingMaterials,
    signMaterials,
    deliveryBeacon,
    deliveryRing,
    update,
    applyTimeOfDay,
    getGroundHeight,
    isInDeepWater,
  };
}
