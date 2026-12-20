import * as THREE from 'three';
import type { ColliderBox, LandmarkDef, TimeOfDay } from './types';
import {
  MAP_BOUNDS,
  RAILWAY_POINTS,
  RIVER_POINTS,
  ROADS,
  SHOP_LABELS,
  URBAN_BUILDINGS,
} from './data/tiandongMapData';
import {
  BRIDGE_BOUNDS,
  distToPolyline,
  getGroundHeight,
  isInRiverWater,
  PIER_BOUNDS,
  RIVER_HALF_WIDTH,
  sampleTerrainHeight,
  WATER_LEVEL,
} from './terrain';
import {
  createArcadeFacadeTexture,
  createBuildingFacadeTexture,
  createCommercialFacadeTexture,
  createOldStationFacadeTexture,
  createPlazaTileTexture,
  createRoadTexture,
  createSignTexture,
  createWaterTexture,
  createWindowGlowTexture,
} from './textures';

export { getGroundHeight, isInRiverWater, MAP_BOUNDS, ROADS, RIVER_POINTS };

export const WORLD_HALF_SIZE = 655; // Kept for compatibility; prefer MAP_BOUNDS
export const SPAWN_POINT = new THREE.Vector3(33, 0, 148);
export const HOSPITAL_RESPAWN = new THREE.Vector3(-39, 0, 175);

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'center_plaza',
    name: '田东中心广场 · 广场街',
    shortName: '中心广场',
    subtitle: '平马镇核心 · 芒果雕塑地标',
    trivia: '中心广场毗邻广场街与田东县政府，是市民傍晚散步、跳广场舞和逛街的起点！',
    x: 33,
    z: 136,
    radius: 17,
    color: '#f5b82e',
  },
  {
    id: 'commercial_hub',
    name: '田东商都 · 金穗市场',
    shortName: '商都/市场',
    subtitle: '百通世界 · 芒果跑腿接单点',
    trivia: '东宁大道与人民路商圈交汇，鲜芒与百货都在这集散，跑腿单源源不断！',
    x: -4,
    z: 48,
    radius: 18,
    color: '#f29f05',
    hasDeliveryPickup: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'jingzheng_academy',
    name: '右江工农民主政府旧址（经正书院）',
    shortName: '经正书院',
    subtitle: '南华公园 · 田东中学文教片区',
    trivia: '始建于1877年的经正书院是百色起义重要旧址，紧邻南华公园和田东中学。',
    x: -138,
    z: 58,
    radius: 16,
    color: '#d9483b',
    hasDeliveryDropoff: true,
  },
  {
    id: 'tiandong_hospital',
    name: '田东县人民医院',
    shortName: '县医院',
    subtitle: '庆平路南段 · 翻车急救复活点',
    trivia: '坐落在庆平路南段：电驴翘头翻车或冲进右江，都会被免费送回这里抢救！',
    x: -51,
    z: 175,
    radius: 15,
    color: '#4ea8de',
    isHospital: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'pingma_pier',
    name: '右江平马码头',
    shortName: '平马码头',
    subtitle: '右江河弯 · 垂钓江鲫点',
    trivia: '位于右江平马河弯处，傍晚在这里吹江风、甩竿钓大青鱼最巴适！',
    x: -144,
    z: 176,
    radius: 12,
    color: '#2eb3b8',
    hasFishing: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'bbq_city',
    name: '烧烤城 · 汽车客运站',
    shortName: '烧烤城',
    subtitle: '城北夜宵圣地 · [E] 嗦粉撸串',
    trivia: '田东汽车客运站北侧的烧烤城一入夜灯火通明，卷筒粉、老友粉、酸嘢一应俱全！',
    x: 23,
    z: -235,
    radius: 16,
    color: '#ff6b4a',
    hasFoodStall: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'old_station',
    name: '田东旧火车站（南昆线货运）',
    shortName: '旧火车站',
    subtitle: '已停办客运 · 保留货运站场',
    trivia: '老田东人记忆里的南昆线田东站，如今已不再载客，改为货运通道。',
    x: 11,
    z: -368,
    radius: 18,
    color: '#9ca3af',
    hasDeliveryDropoff: true,
  },
  {
    id: 'tiandong_north',
    name: '田东北站（高铁站）',
    shortName: '田东北站',
    subtitle: '金芒大道北端 · 站前广场',
    trivia: '田东高铁客运枢纽，沿金芒大道一路向北即可直达现代化的站前广场！',
    x: 204,
    z: -572,
    radius: 22,
    color: '#38bdf8',
    hasDeliveryDropoff: true,
  },
  {
    id: 'g80_toll',
    name: 'G80 广昆高速 · 田东收费站',
    shortName: '田东收费站',
    subtitle: '主城区最南端边界',
    trivia: '往西通百色、往东奔南宁！这里就是田东县主城区最南端的高速出入口。',
    x: 176,
    z: 441,
    radius: 18,
    color: '#22c55e',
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

function addCollider(
  colliders: ColliderBox[],
  cx: number,
  cz: number,
  w: number,
  d: number,
  label?: string,
): void {
  colliders.push({
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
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
    emissiveIntensity: 0.16,
    roughness: 0.55,
  });
  signMaterials.push(mat);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.7 }),
  );
  frame.castShadow = true;
  g.add(frame);

  const faceF = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  faceF.position.z = 0.16;
  const faceB = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  faceB.rotation.y = Math.PI;
  faceB.position.z = -0.16;
  g.add(faceF, faceB);

  return g;
}

function buildRibbonGeometry(
  points: [number, number][],
  halfWidth: number,
  heightOffset: number,
  uvLengthScale = 0.08,
  useWaterLevel = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    if (i > 0) {
      accumLen += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    }
    let tx = 0;
    let tz = 1;
    if (i === 0) {
      tx = points[1][0] - x;
      tz = points[1][1] - z;
    } else if (i === points.length - 1) {
      tx = x - points[i - 1][0];
      tz = z - points[i - 1][1];
    } else {
      tx = points[i + 1][0] - points[i - 1][0];
      tz = points[i + 1][1] - points[i - 1][1];
    }
    const len = Math.max(1e-4, Math.hypot(tx, tz));
    const nx = -tz / len;
    const nz = tx / len;

    const lx = x + nx * halfWidth;
    const lz = z + nz * halfWidth;
    const rx = x - nx * halfWidth;
    const rz = z - nz * halfWidth;

    const ly = useWaterLevel ? WATER_LEVEL : sampleTerrainHeight(lx, lz) + heightOffset;
    const ry = useWaterLevel ? WATER_LEVEL : sampleTerrainHeight(rx, rz) + heightOffset;

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, accumLen * uvLengthScale, 1, accumLen * uvLengthScale);

    if (i < points.length - 1) {
      const base = i * 2;
      // Counter-clockwise winding when viewed from +Y so normals face straight up
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildWorld(): WorldRefs {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const buildingMaterials: THREE.MeshStandardMaterial[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const beaconRings = new Map<string, THREE.Mesh>();

  // ── 1. Real DEM-Based Terrain Mesh ─────────────────────────────────
  const width = MAP_BOUNDS.maxX - MAP_BOUNDS.minX + 120;
  const depth = MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ + 120;
  const segX = 72;
  const segZ = 96;
  const terrainGeo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const cx = (MAP_BOUNDS.minX + MAP_BOUNDS.maxX) / 2;
  const cz = (MAP_BOUNDS.minZ + MAP_BOUNDS.maxZ) / 2;
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + cx;
    const wz = posAttr.getZ(i) + cz;
    const h = sampleTerrainHeight(wx, wz);
    posAttr.setXYZ(i, wx, h, wz);

    const dRiver = distToPolyline(wx, wz, RIVER_POINTS);
    if (dRiver < RIVER_HALF_WIDTH + 2) {
      col.setHex(0x8e8368); // Sandy river bank / bed
    } else if (h > 8) {
      col.setHex(0x3b6e3f); // Lush Ma'anshan mountain slope
    } else if (h > 3.2) {
      col.setHex(0x4c8549); // Rolling green foothills
    } else if (wz < -420) {
      col.setHex(0x629656); // Open green valley along 金芒大道 → 田东北站
    } else {
      col.setHex(0x739c62); // Pingma town grassy terrace
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }),
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Distant Guangxi Karst hills framing the skyline
  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x3f6e49, roughness: 0.96 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x31593c, roughness: 0.96 });
  const karstSpots: Array<[number, number, number, number]> = [
    [-330, -340, 68, 86], [-210, -490, 74, 72], [-40, -690, 82, 95],
    [130, -720, 78, 88], [340, -620, 72, 90], [385, -360, 66, 82],
    [400, -140, 70, 96], [390, 140, 68, 78], [375, 360, 62, 68],
    [-340, -100, 64, 74], [-350, 130, 60, 70], [-320, 390, 66, 78],
    [-120, 560, 74, 84], [120, 575, 72, 76], [310, 555, 68, 82],
  ];
  karstSpots.forEach(([hx, hz, r, h], i) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 === 0 ? hillMat1 : hillMat2);
    hill.position.set(hx, h / 2 - 4, hz);
    hill.rotation.y = i * 0.85;
    group.add(hill);
  });

  // ── 2. Real Curving Youjiang River ─────────────────────────────────
  const waterTexture = createWaterTexture();
  const waterGeo = buildRibbonGeometry(RIVER_POINTS, RIVER_HALF_WIDTH + 3.5, 0, 0.04, true);
  const waterMesh = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      map: waterTexture,
      color: 0x2f9aa1,
      roughness: 0.2,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }),
  );
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // ── 3. Real OpenStreetMap Road Network ─────────────────────────────
  const roadTex = createRoadTexture(1, 1);
  const mainRoadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    color: 0x454b52,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const minorRoadMat = new THREE.MeshStandardMaterial({
    color: 0x565e66,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xf4ead0,
    side: THREE.DoubleSide,
  });

  ROADS.forEach((road) => {
    const isMajor = road.tier === 'trunk' || road.tier === 'primary' || road.tier === 'secondary';
    // Tier-based elevation offset prevents z-fighting at intersections
    const hOff =
      road.tier === 'trunk'
        ? 0.24
        : road.tier === 'primary'
          ? 0.2
          : road.tier === 'secondary'
            ? 0.16
            : 0.12;
    const ribbonGeo = buildRibbonGeometry(road.points, road.width / 2, hOff, 0.06);
    const mesh = new THREE.Mesh(ribbonGeo, isMajor ? mainRoadMat : minorRoadMat);
    mesh.receiveShadow = true;
    group.add(mesh);

    // Center dashed lane markings for major avenues
    if (isMajor && road.tier !== 'trunk') {
      for (let i = 0; i < road.points.length - 1; i++) {
        const [x1, z1] = road.points[i];
        const [x2, z2] = road.points[i + 1];
        const segLen = Math.hypot(x2 - x1, z2 - z1);
        const yaw = Math.atan2(x2 - x1, z2 - z1);
        for (let d = 5; d < segLen - 4; d += 9.5) {
          const mx = x1 + ((x2 - x1) * d) / segLen;
          const mz = z1 + ((z2 - z1) * d) / segLen;
          // Skip bridge segment where markings are drawn on bridge deck
          if (Math.abs(mx - BRIDGE_BOUNDS.centerX) < 10 && mz >= BRIDGE_BOUNDS.minZ && mz <= BRIDGE_BOUNDS.maxZ) {
            continue;
          }
          const my = sampleTerrainHeight(mx, mz) + hOff + 0.04;
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 3.8), dashMat);
          dash.rotation.order = 'YXZ';
          dash.rotation.y = yaw;
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(mx, my, mz);
          group.add(dash);
        }
      }
    }
  });

  // Real street sign gantries at iconic intersections
  const signGantries: Array<[number, number, string, string, number]> = [
    [22, 82, '庆平路 · 广场街', '中心广场 / 商都商圈', 0],
    [147, 150, '金芒大道', '↑ 田东北站  ↓ G80收费站', Math.PI / 2],
    [-40, 26, '东宁大道(中)', '田东县城东西主干道', 0],
    [10, -218, '北站方向 / 烧烤城', '老车站货运 · 城北夜宵', 0],
  ];
  signGantries.forEach(([sx, sz, t, st, ry]) => {
    const g = new THREE.Group();
    const gy = sampleTerrainHeight(sx, sz);
    g.position.set(sx, gy, sz);
    g.rotation.y = ry;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x454e56, metalness: 0.5, roughness: 0.5 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.2, 8), poleMat);
    pole.position.set(-4.8, 2.6, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 0.22), poleMat);
    arm.position.set(-2.0, 5.0, 0);
    const board = makeSignBoard(t, st, 5.4, 1.5, '#135c3e', '#ffd166', signMaterials);
    board.position.set(-0.2, 5.0, 0);
    g.add(pole, arm, board);
    group.add(g);
  });

  // ── 4. Real 南昆线 Railway passing 田东旧火车站（货运站） ────────────
  const railBedMat = new THREE.MeshStandardMaterial({ color: 0x5d574c, roughness: 0.96 });
  const railGeo = buildRibbonGeometry(RAILWAY_POINTS, 4.2, 0.16, 0.12);
  const railBed = new THREE.Mesh(railGeo, railBedMat);
  railBed.receiveShadow = true;
  group.add(railBed);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x8b959e, metalness: 0.75, roughness: 0.35 });
  for (let i = 0; i < RAILWAY_POINTS.length - 1; i++) {
    const [x1, z1] = RAILWAY_POINTS[i];
    const [x2, z2] = RAILWAY_POINTS[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const yaw = Math.atan2(x2 - x1, z2 - z1);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    const my = sampleTerrainHeight(mx, mz) + 0.32;
    for (const off of [-0.95, 0.95]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, len + 0.3), steelMat);
      bar.rotation.y = yaw;
      bar.position.set(mx + Math.cos(yaw) * off, my, mz - Math.sin(yaw) * off);
      group.add(bar);
    }
  }

  // ── 5. 金芒大道右江大桥 (crosses real Youjiang River) ────────────────
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x525861, roughness: 0.85 });
  const railWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.65 });
  const bDeckLen = BRIDGE_BOUNDS.deckEndZ - BRIDGE_BOUNDS.deckStartZ;
  const bCenterZ = (BRIDGE_BOUNDS.deckStartZ + BRIDGE_BOUNDS.deckEndZ) / 2;
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_BOUNDS.halfWidth * 2, 0.7, bDeckLen), bridgeMat);
  bDeck.position.set(BRIDGE_BOUNDS.centerX, BRIDGE_BOUNDS.deckY - 0.35, bCenterZ);
  bDeck.castShadow = true;
  bDeck.receiveShadow = true;
  group.add(bDeck);

  const rampLenN = Math.hypot(BRIDGE_BOUNDS.deckStartZ - BRIDGE_BOUNDS.minZ, BRIDGE_BOUNDS.deckY);
  const rampAngN = Math.atan2(BRIDGE_BOUNDS.deckY, BRIDGE_BOUNDS.deckStartZ - BRIDGE_BOUNDS.minZ);
  const nRamp = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_BOUNDS.halfWidth * 2, 0.6, rampLenN), bridgeMat);
  nRamp.position.set(BRIDGE_BOUNDS.centerX, BRIDGE_BOUNDS.deckY / 2 - 0.25, (BRIDGE_BOUNDS.minZ + BRIDGE_BOUNDS.deckStartZ) / 2);
  nRamp.rotation.x = -rampAngN;
  const sRamp = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_BOUNDS.halfWidth * 2, 0.6, rampLenN), bridgeMat);
  sRamp.position.set(BRIDGE_BOUNDS.centerX, BRIDGE_BOUNDS.deckY / 2 - 0.25, (BRIDGE_BOUNDS.maxZ + BRIDGE_BOUNDS.deckEndZ) / 2);
  sRamp.rotation.x = rampAngN;
  group.add(nRamp, sRamp);

  // Decorative bridge railings & golden arch
  for (const sx of [-BRIDGE_BOUNDS.halfWidth + 0.35, BRIDGE_BOUNDS.halfWidth - 0.35]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, bDeckLen), railWhiteMat);
    r.position.set(BRIDGE_BOUNDS.centerX + sx, BRIDGE_BOUNDS.deckY + 0.55, bCenterZ);
    group.add(r);
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(16, 0.65, 8, 22, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.38, metalness: 0.25 }),
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(BRIDGE_BOUNDS.centerX + sx, BRIDGE_BOUNDS.deckY - 0.5, bCenterZ);
    group.add(arch);
  }
  const bridgePillarMat = new THREE.MeshStandardMaterial({ color: 0xa6a296, roughness: 0.85 });
  for (const pz of [396, 422]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 5.2, 10), bridgePillarMat);
    p.position.set(BRIDGE_BOUNDS.centerX, 0.2, pz);
    group.add(p);
  }

  // ── 6. Landmark 1: 中心广场 · 广场街 (33, 136) + 县政府 + 草坪公园 ────
  const plazaBaseY = sampleTerrainHeight(33, 136);
  const plazaTex = createPlazaTileTexture(6, 6);
  const plazaPad = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.24, 38),
    new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.85 }),
  );
  plazaPad.position.set(33, plazaBaseY + 0.12, 136);
  plazaPad.receiveShadow = true;
  group.add(plazaPad);

  // Rotating Giant Golden Mango Sculpture in 中心广场
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.8, 2.2, 14),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.72 }),
  );
  pedestal.position.set(33, plazaBaseY + 1.2, 136);
  pedestal.castShadow = true;
  group.add(pedestal);
  addCollider(colliders, 33, 136, 6.4, 6.4, '中心广场芒果雕塑底座');

  const mangoSculpture = new THREE.Group();
  mangoSculpture.position.set(33, plazaBaseY + 5.3, 136);
  const mangoBody = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffc627, emissive: 0xff9f1c, emissiveIntensity: 0.2, roughness: 0.26, metalness: 0.22 }),
  );
  mangoBody.scale.set(0.88, 1.32, 0.78);
  mangoBody.rotation.z = 0.28;
  mangoBody.castShadow = true;
  const mangoLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.16, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.6 }),
  );
  mangoLeaf.position.set(0.95, 2.8, 0);
  mangoLeaf.rotation.z = 0.35;
  mangoSculpture.add(mangoBody, mangoLeaf);
  group.add(mangoSculpture);

  const plazaSign = makeSignBoard('田东中心广场', '中国芒果之乡 · 欢迎逛平马镇', 9.0, 2.4, '#1c4d3a', '#ffc82c', signMaterials);
  plazaSign.position.set(33, plazaBaseY + 4.4, 118);
  group.add(plazaSign);
  for (const sx of [29.2, 36.8]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.4, 8), bridgePillarMat);
    p.position.set(sx, plazaBaseY + 2.2, 118);
    group.add(p);
  }

  // 田东县政府 (-47, 104)
  const govY = sampleTerrainHeight(-47, 104);
  const govMat = new THREE.MeshStandardMaterial({ color: 0xeae4d6, roughness: 0.68 });
  const govBuilding = new THREE.Mesh(new THREE.BoxGeometry(22, 10.5, 11), govMat);
  govBuilding.position.set(-47, govY + 5.25, 104);
  govBuilding.castShadow = true;
  govBuilding.receiveShadow = true;
  group.add(govBuilding);
  addCollider(colliders, -47, 104, 22, 11, '田东县政府');
  const govSign = makeSignBoard('田东县人民政府', '平马镇人民路核心', 7.2, 1.8, '#8a1c1c', '#f5c242', signMaterials);
  govSign.position.set(-47, govY + 11.4, 109.6);
  group.add(govSign);

  // 草坪公园 (25, 183)
  const lawnY = sampleTerrainHeight(25, 183);
  const lawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.2, 26),
    new THREE.MeshStandardMaterial({ color: 0x5aa352, roughness: 0.94 }),
  );
  lawnPad.position.set(25, lawnY + 0.1, 183);
  lawnPad.receiveShadow = true;
  group.add(lawnPad);

  // ── 7. Landmark 2: 田东商都 · 百通世界 · 金穗市场 ────────────────────
  const commY = sampleTerrainHeight(-4, 56);
  const commMat = new THREE.MeshStandardMaterial({
    map: createCommercialFacadeTexture('#d5e3ed', '田东商都 · 百通世界'),
    roughness: 0.55,
  });
  buildingMaterials.push(commMat);
  const shangdu = new THREE.Mesh(new THREE.BoxGeometry(18, 15, 12), commMat);
  shangdu.position.set(-4, commY + 7.5, 64);
  shangdu.castShadow = true;
  group.add(shangdu);
  addCollider(colliders, -4, 64, 18, 12, '田东商都');

  const baitong = new THREE.Mesh(new THREE.BoxGeometry(15, 12, 11), commMat);
  baitong.position.set(24, sampleTerrainHeight(24, 65) + 6, 65);
  baitong.castShadow = true;
  group.add(baitong);
  addCollider(colliders, 24, 65, 15, 11, '百通世界');

  // 金穗市场 Canopy & Mango Crates (delivery pickup zone)
  const mktY = sampleTerrainHeight(-24, 19);
  const mktCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(20, 1.0, 12),
    new THREE.MeshStandardMaterial({ color: 0xe69c1e, roughness: 0.58 }),
  );
  mktCanopy.position.set(-24, mktY + 6.4, 19);
  mktCanopy.castShadow = true;
  group.add(mktCanopy);
  for (const px of [-32, -24, -16]) {
    for (const pz of [14, 24]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.4, 8), bridgePillarMat);
      col.position.set(px, mktY + 3.2, pz);
      group.add(col);
    }
  }
  const mktSign = makeSignBoard('田东商都 · 金穗市场', '桂七/台农/金煌芒 · [E]接跑腿单', 10.6, 2.3, '#1d5139', '#ffd166', signMaterials);
  mktSign.position.set(-4, commY + 16.4, 64);
  group.add(mktSign);

  // ── 8. Landmark 3: 经正书院 + 南华公园 + 田东中学 ────────────────────
  const acY = sampleTerrainHeight(-138, 58);
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x7d8084, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x353c42, roughness: 0.78 });
  const redPillarMat = new THREE.MeshStandardMaterial({ color: 0xb83028, roughness: 0.6 });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.4, 9.5), brickMat);
  hall.position.set(-138, acY + 3.2, 54);
  hall.castShadow = true;
  group.add(hall);
  addCollider(colliders, -138, 54, 20, 9.5, '经正书院主殿');

  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(15, 4.4, 4), roofMat);
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.scale.set(1.25, 1, 0.72);
  hallRoof.position.set(-138, acY + 8.4, 54);
  hallRoof.castShadow = true;
  group.add(hallRoof);
  for (const px of [-145, -140, -136, -131]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 5.4, 8), redPillarMat);
    c.position.set(px, acY + 2.7, 59.1);
    group.add(c);
  }
  const acSign = makeSignBoard('经正书院', '右江工农民主政府旧址', 9.2, 2.3, '#7a1c1c', '#f5c242', signMaterials);
  acSign.position.set(-138, acY + 5.6, 65.5);
  group.add(acSign);

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 9.5, 8), bridgePillarMat);
  flagPole.position.set(-127, acY + 4.75, 64);
  const redFlag = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.08), new THREE.MeshStandardMaterial({ color: 0xde2910 }));
  redFlag.position.set(-125.6, acY + 8.6, 64);
  group.add(flagPole, redFlag);

  // 南华公园 (-107, 54)
  const nhY = sampleTerrainHeight(-107, 54);
  const nhPond = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 18),
    new THREE.MeshStandardMaterial({ color: 0x3b9aa3, roughness: 0.25 }),
  );
  nhPond.rotation.x = -Math.PI / 2;
  nhPond.position.set(-107, nhY + 0.14, 54);
  group.add(nhPond);

  // 田东中学 (-137, 13)
  const hsY = sampleTerrainHeight(-137, 13);
  const hsBuilding = new THREE.Mesh(
    new THREE.BoxGeometry(24, 11, 9),
    new THREE.MeshStandardMaterial({ color: 0xf4ebd0, roughness: 0.72 }),
  );
  hsBuilding.position.set(-137, hsY + 5.5, 10);
  hsBuilding.castShadow = true;
  group.add(hsBuilding);
  addCollider(colliders, -137, 10, 24, 9, '田东中学');
  const tdSchoolSign = makeSignBoard('田东高级中学', '自治区示范性普通高中', 7.8, 1.8, '#1d4c73', '#ffe27a', signMaterials);
  tdSchoolSign.position.set(-137, hsY + 11.8, 14.8);
  group.add(tdSchoolSign);

  // ── 9. Landmark 4: 田东县人民医院 (-51, 175) ─────────────────────────
  const hospY = sampleTerrainHeight(-51, 175);
  const hospBody = new THREE.Mesh(
    new THREE.BoxGeometry(16, 13, 20),
    new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.55 }),
  );
  hospBody.position.set(-51, hospY + 6.5, 175);
  hospBody.castShadow = true;
  group.add(hospBody);
  addCollider(colliders, -51, 175, 16, 20, '田东县人民医院');

  const crossMat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xd62828, emissiveIntensity: 0.4 });
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.3, 4.0), crossMat);
  crossH.position.set(-42.8, hospY + 10.4, 175);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.0, 1.3), crossMat);
  crossV.position.set(-42.8, hospY + 10.4, 175);
  group.add(crossH, crossV);
  const hospSign = makeSignBoard('田东县人民医院', '庆平路南段 · 翻车急救中心', 8.8, 2.2, '#f0f7ff', '#e63946', signMaterials);
  hospSign.position.set(-42.7, hospY + 5.8, 175);
  hospSign.rotation.y = Math.PI / 2;
  group.add(hospSign);

  // ── 10. Landmark 5: 右江平马码头 (-144, 176) ─────────────────────────
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x8f6642, roughness: 0.88 });
  const pierDeck = new THREE.Mesh(
    new THREE.BoxGeometry(PIER_BOUNDS.maxX - PIER_BOUNDS.minX, 0.55, PIER_BOUNDS.maxZ - PIER_BOUNDS.minZ),
    pierMat,
  );
  pierDeck.position.set(
    (PIER_BOUNDS.minX + PIER_BOUNDS.maxX) / 2,
    PIER_BOUNDS.deckY - 0.25,
    (PIER_BOUNDS.minZ + PIER_BOUNDS.maxZ) / 2,
  );
  pierDeck.receiveShadow = true;
  pierDeck.castShadow = true;
  group.add(pierDeck);
  for (const px of [-158, -144, -132]) {
    for (const pz of [170.5, 181.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 3.2, 8), pierMat);
      post.position.set(px, -0.4, pz);
      group.add(post);
    }
  }
  const pierSign = makeSignBoard('右江平马码头', '[E] 甩竿钓江鲫 · 小心别掉江', 7.6, 1.9, '#164d57', '#7ee8e8', signMaterials);
  pierSign.position.set(-132, PIER_BOUNDS.deckY + 3.8, 176);
  pierSign.rotation.y = Math.PI / 2;
  group.add(pierSign);

  // ── 11. Landmark 6: 烧烤城 (23, -235) + 田东汽车客运站 (16, -201) ────
  const bbqY = sampleTerrainHeight(23, -235);
  const bbqGate = makeSignBoard('田东烧烤城 · 夜宵美食街', '卷筒粉 · 老友粉 · 炭火烧烤 · [E]嗦粉', 11.0, 2.4, '#8f221b', '#ffd166', signMaterials);
  bbqGate.position.set(23, bbqY + 5.6, -222);
  group.add(bbqGate);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xff4b3a,
    emissive: 0xff5a26,
    emissiveIntensity: 0.65,
    roughness: 0.4,
  });
  lanternMaterials.push(lanternMat);
  for (let lz = -246; lz <= -224; lz += 5.5) {
    for (const lx of [17, 29]) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), lanternMat);
      lan.position.set(lx, bbqY + 4.9, lz);
      group.add(lan);
    }
  }
  const stalls: Array<[number, number, string, string]> = [
    [13, -230, '黄记卷筒粉', '#c95628'],
    [13, -240, '田东老友粉', '#a83c24'],
    [33, -230, '桂西酸嘢', '#2a7c4b'],
    [33, -240, '炭火烧烤', '#d48d18'],
  ];
  stalls.forEach(([sx, sz, title, color]) => {
    const sy = sampleTerrainHeight(sx, sz);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.3, 2.4), new THREE.MeshStandardMaterial({ color: 0x6b4f35 }));
    counter.position.set(sx, sy + 0.65, sz);
    counter.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 3.2), new THREE.MeshStandardMaterial({ color }));
    roof.position.set(sx, sy + 3.2, sz);
    const sign = makeSignBoard(title, '', 4.2, 1.0, color, '#ffe89a', signMaterials);
    sign.position.set(sx, sy + 3.9, sz);
    sign.rotation.y = Math.PI / 2;
    group.add(counter, roof, sign);
    addCollider(colliders, sx, sz, 4.4, 2.4, title);
  });

  // 田东汽车客运站 (16, -201)
  const busY = sampleTerrainHeight(16, -201);
  const busHall = new THREE.Mesh(
    new THREE.BoxGeometry(20, 7.5, 11),
    new THREE.MeshStandardMaterial({ color: 0xe6eef2, roughness: 0.6 }),
  );
  busHall.position.set(16, busY + 3.75, -201);
  busHall.castShadow = true;
  group.add(busHall);
  addCollider(colliders, 16, -201, 20, 11, '田东汽车客运站');
  const busSign = makeSignBoard('田东汽车客运站', '县乡班线 · 客运枢纽', 8.4, 2.0, '#1e527d', '#ffd166', signMaterials);
  busSign.position.set(16, busY + 8.4, -195.2);
  group.add(busSign);

  // ── 12. Landmark 7: 田东旧火车站（已废弃客运 · 货运站） (11, -368) ──
  const oldY = sampleTerrainHeight(11, -368);
  const oldTex = createOldStationFacadeTexture();
  const oldBuilding = new THREE.Mesh(
    new THREE.BoxGeometry(26, 8.2, 10),
    new THREE.MeshStandardMaterial({ map: oldTex, roughness: 0.92 }),
  );
  oldBuilding.position.set(11, oldY + 4.1, -372);
  oldBuilding.castShadow = true;
  group.add(oldBuilding);
  addCollider(colliders, 11, -372, 26, 10, '田东旧火车站');

  const oldSign = makeSignBoard('田东站（旧火车站）', '已停办客运 · 南昆线货运站', 10.6, 2.3, '#525750', '#d9d2be', signMaterials);
  oldSign.position.set(11, oldY + 9.2, -366.8);
  group.add(oldSign);

  // Freight cargo cars resting on 南昆线 behind old station
  const cargoColors = [0x6e473b, 0x4b5d67, 0x7c6f5b];
  cargoColors.forEach((cc, i) => {
    const fx = -10 + i * 18;
    const fz = -388;
    const fy = sampleTerrainHeight(fx, fz);
    const car = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.6, 3.2), new THREE.MeshStandardMaterial({ color: cc, roughness: 0.85 }));
    car.position.set(fx, fy + 2.1, fz);
    car.castShadow = true;
    group.add(car);
  });

  // ── 13. Landmark 8: 田东北站（高铁站 · 简洁开放站前广场） (204, -572) ─
  const northY = sampleTerrainHeight(204, -585);
  // Wide granite station square
  const sqPad = new THREE.Mesh(
    new THREE.BoxGeometry(72, 0.28, 48),
    new THREE.MeshStandardMaterial({ map: createPlazaTileTexture(9, 6), roughness: 0.82 }),
  );
  sqPad.position.set(204, northY + 0.14, -572);
  sqPad.receiveShadow = true;
  group.add(sqPad);

  // Modern curved white-and-glass high-speed rail station
  const hsStationMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.35, metalness: 0.18 });
  const hsGlassMat = new THREE.MeshStandardMaterial({ color: 0x3a7ca5, roughness: 0.18, metalness: 0.55 });
  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(46, 11, 14), hsGlassMat);
  hsBase.position.set(204, northY + 5.5, -604);
  hsBase.castShadow = true;
  group.add(hsBase);
  addCollider(colliders, 204, -604, 46, 14, '田东北站站房');

  // Sweeping aerodynamic canopy roof
  const hsRoof = new THREE.Mesh(new THREE.BoxGeometry(58, 2.2, 22), hsStationMat);
  hsRoof.position.set(204, northY + 12.2, -600);
  hsRoof.castShadow = true;
  group.add(hsRoof);
  const hsSign = makeSignBoard('田东北站', '南昆客专 · 高铁站前广场', 11.4, 2.5, '#0b3c5d', '#ffffff', signMaterials);
  hsSign.position.set(204, northY + 14.8, -588.8);
  group.add(hsSign);

  // Elevated high-speed viaduct + stylized white CRH train
  const viaduct = new THREE.Mesh(new THREE.BoxGeometry(190, 2.4, 9), bridgePillarMat);
  viaduct.position.set(204, northY + 9.2, -622);
  group.add(viaduct);
  const crhBody = new THREE.Mesh(
    new THREE.BoxGeometry(52, 3.2, 3.1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.3 }),
  );
  crhBody.position.set(204, northY + 12.0, -622);
  const crhStripe = new THREE.Mesh(
    new THREE.BoxGeometry(52.2, 0.55, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }),
  );
  crhStripe.position.set(204, northY + 11.4, -622);
  group.add(crhBody, crhStripe);

  // ── 14. Landmark 9: G80 广昆高速 · 田东收费站 (176, 441) ─────────────
  const tollY = sampleTerrainHeight(176, 441);
  const tollCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(36, 1.8, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.42 }),
  );
  tollCanopy.position.set(176, tollY + 7.2, 446);
  tollCanopy.castShadow = true;
  group.add(tollCanopy);

  const tollTrim = new THREE.Mesh(
    new THREE.BoxGeometry(36.4, 0.55, 12.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  );
  tollTrim.position.set(176, tollY + 6.3, 446);
  group.add(tollTrim);

  // Toll booth islands
  for (const bx of [162, 169, 176, 183, 190]) {
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 3.0, 4.6),
      new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.6 }),
    );
    booth.position.set(bx, tollY + 1.5, 446);
    const colP = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 7.2, 8), bridgePillarMat);
    colP.position.set(bx, tollY + 3.6, 446);
    group.add(booth, colP);
    addCollider(colliders, bx, 446, 1.8, 4.6, '收费亭');
  }
  const tollSign = makeSignBoard('田东收费站', 'G80 广昆高速 · ← 百色  南宁 →', 12.6, 2.5, '#0f6b3d', '#ffffff', signMaterials);
  tollSign.position.set(176, tollY + 9.4, 439.8);
  group.add(tollSign);

  // Southern expressway boundary guardrail
  const fence = new THREE.Mesh(
    new THREE.BoxGeometry(560, 1.6, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.45 }),
  );
  fence.position.set(25, sampleTerrainHeight(25, 456) + 0.8, 456);
  group.add(fence);

  // ── 15. Landmark Beacon Rings + Delivery Target Beam ─────────────────
  LANDMARKS.forEach((lm) => {
    const ly = lm.id === 'pingma_pier' ? PIER_BOUNDS.deckY + 0.08 : sampleTerrainHeight(lm.x, lm.z) + 0.24;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.1, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(lm.color),
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lm.x, ly, lm.z);
    group.add(ring);
    beaconRings.set(lm.id, ring);
  });

  const deliveryBeacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 2.6, 36, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd026,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 18;
  const deliveryRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 4.8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd026, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  deliveryRing.rotation.x = -Math.PI / 2;
  deliveryRing.position.y = 0.4;
  deliveryBeacon.add(beam, deliveryRing);
  deliveryBeacon.visible = false;
  group.add(deliveryBeacon);

  // ── 16. Street-Aligned Urban Buildings (Arcade / Commercial / Res) ───
  const glowTex = createWindowGlowTexture();
  const arcadePalette = ['#e8d8bd', '#e3d0b8', '#dcd6c6', '#ebd9c8'];
  const commPalette = ['#d5e2eb', '#dae6e3', '#e2e5ea', '#d6dde5'];
  const resPalette = ['#f0dfc8', '#dfeadb', '#e6d8cc', '#e9dec8'];

  const arcadeMats = arcadePalette.map((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      map: createArcadeFacadeTexture(hex, SHOP_LABELS[i % SHOP_LABELS.length]),
      emissive: 0xffcf70,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.84,
    });
    buildingMaterials.push(m);
    return m;
  });
  const commMats = commPalette.map((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      map: createCommercialFacadeTexture(hex, SHOP_LABELS[(i + 5) % SHOP_LABELS.length]),
      emissive: 0xffe09c,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.65,
    });
    buildingMaterials.push(m);
    return m;
  });
  const resMats = resPalette.map((hex, i) => {
    const m = new THREE.MeshStandardMaterial({
      map: createBuildingFacadeTexture(hex, SHOP_LABELS[(i + 9) % SHOP_LABELS.length]),
      emissive: 0xffd27a,
      emissiveMap: glowTex,
      emissiveIntensity: 0.04,
      roughness: 0.82,
    });
    buildingMaterials.push(m);
    return m;
  });
  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x697078, roughness: 0.88 });

  URBAN_BUILDINGS.forEach(([bx, bz, bw, bh, bd, yaw, style, labelIdx]) => {
    const by = sampleTerrainHeight(bx, bz);
    const mat =
      style === 0
        ? arcadeMats[labelIdx % arcadeMats.length]
        : style === 1
          ? commMats[labelIdx % commMats.length]
          : resMats[labelIdx % resMats.length];

    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    b.position.set(bx, by + bh / 2, bz);
    b.rotation.y = yaw;
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.45, bd + 0.4), roofCapMat);
    roof.position.set(bx, by + bh + 0.2, bz);
    roof.rotation.y = yaw;
    group.add(roof);

    const rEff = Math.max(bw, bd) * 0.88;
    addCollider(colliders, bx, bz, rEff, rEff, '街区建筑');
  });

  // ── 17. Instanced Mango Trees (Lining 金芒大道 & Parks) ─────────────
  const treeCoords: Array<[number, number]> = [];
  // Mango tree avenue lining 金芒大道 up to 田东北站!
  const jinmangRoad = ROADS.find((r) => r.name.includes('金芒大道（北站连接线）'));
  if (jinmangRoad) {
    for (let i = 0; i < jinmangRoad.points.length - 1; i++) {
      const [x1, z1] = jinmangRoad.points[i];
      const [x2, z2] = jinmangRoad.points[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const ux = (x2 - x1) / len;
      const uz = (z2 - z1) / len;
      const nx = -uz;
      const nz = ux;
      for (let d = 10; d < len; d += 26) {
        const tx = x1 + ux * d;
        const tz = z1 + uz * d;
        if (tz > 372 && tz < 436) continue; // Keep bridge clear
        treeCoords.push([tx + nx * 9.5, tz + nz * 9.5]);
        treeCoords.push([tx - nx * 9.5, tz - nz * 9.5]);
      }
    }
  }
  // Trees framing 中心广场, 草坪公园, 南华公园, 经正书院
  const parkTrees: Array<[number, number]> = [
    [16, 126], [50, 126], [16, 148], [50, 148],
    [12, 174], [38, 174], [12, 192], [38, 192],
    [-118, 46], [-96, 46], [-118, 62], [-96, 62],
    [-152, 46], [-124, 46], [182, -556], [226, -556],
  ];
  treeCoords.push(...parkTrees);

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.0, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c4c34, roughness: 0.92 });
  const crownGeo = new THREE.DodecahedronGeometry(2.35, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3f8f45, roughness: 0.88 });
  const mangoDotGeo = new THREE.SphereGeometry(0.25, 6, 5);
  const mangoDotMat = new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.4 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  const mangoDots = new THREE.InstancedMesh(mangoDotGeo, mangoDotMat, treeCoords.length * 2);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz], i) => {
    const ty = sampleTerrainHeight(tx, tz);
    const scale = 0.88 + ((i * 31) % 9) * 0.045;
    dummy.position.set(tx, ty + 1.5 * scale, tz);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.set(0, i * 0.65, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 3.8 * scale, tz);
    dummy.scale.set(scale * 1.15, scale * 0.92, scale * 1.15);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + 1.1 * scale, ty + 3.3 * scale, tz + 0.9 * scale);
    dummy.scale.set(1, 1.25, 1);
    dummy.updateMatrix();
    mangoDots.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(tx - 1.0 * scale, ty + 3.5 * scale, tz - 0.8 * scale);
    dummy.updateMatrix();
    mangoDots.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  group.add(trunks, crowns, mangoDots);

  // Street lamps along major roads (lightweight instancing)
  const lampCoords: Array<[number, number]> = [];
  if (jinmangRoad) {
    for (let i = 0; i < jinmangRoad.points.length - 1; i++) {
      const [x1, z1] = jinmangRoad.points[i];
      const [x2, z2] = jinmangRoad.points[i + 1];
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      lampCoords.push([mx - 7.5, mz]);
    }
  }
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.4, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.6, metalness: 0.5 });
  const bulbGeo = new THREE.SphereGeometry(0.3, 8, 6);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xffd166,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  lampBulbMaterials.push(bulbMat);

  const polesInst = new THREE.InstancedMesh(poleGeo, poleMat, lampCoords.length);
  const bulbsInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    const ly = sampleTerrainHeight(lx, lz);
    dummy.position.set(lx, ly + 2.7, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    polesInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, ly + 5.5, lz);
    dummy.updateMatrix();
    bulbsInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(polesInst, bulbsInst);

  // ── Update & Time-of-Day Emissives ─────────────────────────────────
  const update = (elapsed: number, dt: number): void => {
    mangoSculpture.rotation.y += dt * 0.72;
    mangoSculpture.position.y = plazaBaseY + 5.3 + Math.sin(elapsed * 1.8) * 0.26;
    waterTexture.offset.x = (elapsed * 0.025) % 1;
    waterTexture.offset.y = Math.sin(elapsed * 0.3) * 0.015;

    beaconRings.forEach((ring, id) => {
      const s = 1 + Math.sin(elapsed * 2.4 + id.length) * 0.08;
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
      m.emissiveIntensity = isNight ? 1.9 : isSunset ? 1.1 : 0.35;
    });
    lampBulbMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 2.2 : isSunset ? 1.2 : 0.18;
    });
    buildingMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.38 : 0.03;
    });
    signMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 0.85 : isSunset ? 0.45 : 0.15;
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
    isInDeepWater: isInRiverWater,
  };
}
