import * as THREE from 'three';
import type { ColliderBox, LandmarkDef, TimeOfDay } from './types';
import {
  LANDMARK_POSITIONS,
  MAP_BOUNDS,
  RIVER_POINTS,
  ROADS,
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
  createArchMaterialBank,
  createGuangxiTownhouse,
  createModernHighrise,
  createQilouArcade,
  buildHeroLandmarks,
  makeSignBoard,
} from './architecture';
import { createRoadTexture, createWaterTexture } from './textures';

export { getGroundHeight, isInRiverWater, LANDMARK_POSITIONS, MAP_BOUNDS, ROADS, RIVER_POINTS };

const [CPX, CPZ] = LANDMARK_POSITIONS.center_plaza;
const [HPX, HPZ] = LANDMARK_POSITIONS.tiandong_hospital;

export const SPAWN_POINT = new THREE.Vector3(CPX, 0, CPZ + 22);
export const HOSPITAL_RESPAWN = new THREE.Vector3(HPX + 16, 0, HPZ);

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'center_plaza',
    name: '田东中心广场 · 广场街',
    shortName: '中心广场',
    subtitle: '平马镇核心 · 芒果雕塑地标',
    trivia: '中心广场毗邻广场街与田东县人民政府，四周地形起伏，是平马镇最有烟火气的起点！',
    x: CPX,
    z: CPZ,
    radius: 24,
    color: '#f5b82e',
  },
  {
    id: 'commercial_hub',
    name: '田东商都 · 金穗市场',
    shortName: '商都/市场',
    subtitle: '百通世界 · 芒果跑腿接单点',
    trivia: '东宁大道与人民路商圈交汇的高坡地段，鲜芒与百货都在这集散，跑腿单源源不断！',
    x: LANDMARK_POSITIONS.commercial_hub[0],
    z: LANDMARK_POSITIONS.commercial_hub[1],
    radius: 26,
    color: '#f29f05',
    hasDeliveryPickup: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'jingzheng_academy',
    name: '右江工农民主政府旧址（经正书院）',
    shortName: '经正书院',
    subtitle: '南华公园 · 田东中学文教片区',
    trivia: '始建于1877年的经正书院坐落于西侧近江坡地，紧邻南华公园和田东高级中学。',
    x: LANDMARK_POSITIONS.jingzheng_academy[0],
    z: LANDMARK_POSITIONS.jingzheng_academy[1],
    radius: 24,
    color: '#d9483b',
    hasDeliveryDropoff: true,
  },
  {
    id: 'tiandong_hospital',
    name: '田东县人民医院',
    shortName: '县医院',
    subtitle: '庆平路南段 · 翻车急救复活点',
    trivia: '坐落在庆平路南段：电驴翘头翻车或冲进右江，都会被免费送回这里抢救！',
    x: HPX,
    z: HPZ,
    radius: 22,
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
    x: LANDMARK_POSITIONS.pingma_pier[0],
    z: LANDMARK_POSITIONS.pingma_pier[1],
    radius: 18,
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
    x: LANDMARK_POSITIONS.bbq_city[0],
    z: LANDMARK_POSITIONS.bbq_city[1],
    radius: 24,
    color: '#ff6b4a',
    hasFoodStall: true,
    hasDeliveryDropoff: true,
  },
  {
    id: 'old_station',
    name: '田东旧火车站（旧站房）',
    shortName: '旧火车站',
    subtitle: '已停办客运 · 城北怀旧站房',
    trivia: '老田东人记忆里的田东老站，如今已停办客运，留下复古站房见证小城变迁。',
    x: LANDMARK_POSITIONS.old_station[0],
    z: LANDMARK_POSITIONS.old_station[1],
    radius: 24,
    color: '#9ca3af',
    hasDeliveryDropoff: true,
  },
  {
    id: 'tiandong_north',
    name: '田东北站（高铁站）',
    shortName: '田东北站',
    subtitle: '金芒大道北端 · 站前广场',
    trivia: '田东高铁客运枢纽，沿金芒大道一路向北即可直达现代化的站前广场！',
    x: LANDMARK_POSITIONS.tiandong_north[0],
    z: LANDMARK_POSITIONS.tiandong_north[1],
    radius: 34,
    color: '#38bdf8',
    hasDeliveryDropoff: true,
  },
  {
    id: 'g80_toll',
    name: 'G80 广昆高速 · 田东收费站',
    shortName: '田东收费站',
    subtitle: '主城区最南端边界',
    trivia: '往西通百色、往东奔南宁！这里就是田东县主城区最南端的高速出入口。',
    x: LANDMARK_POSITIONS.g80_toll[0],
    z: LANDMARK_POSITIONS.g80_toll[1],
    radius: 28,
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

/**
 * Builds a raised 3D road deck with miter-clamped corners + side curb apron skirts.
 * Guarantees:
 * - Zero terrain grass triangles poking up through asphalt on rolling hills (topY = max(hL, hC, hR) + hOff)
 * - Zero floating road edges (left & right curb skirts drop 1.8m into terrain)
 * - Zero bowtie spikes at sharp bends (miter length strictly clamped)
 */
function buildRoadDeckGeometry(
  points: [number, number][],
  halfWidth: number,
  heightOffset: number,
  uvScale = 0.06,
): { topGeo: THREE.BufferGeometry; curbGeo: THREE.BufferGeometry; topHeights: number[] } {
  const topPos: number[] = [];
  const topUvs: number[] = [];
  const topIdx: number[] = [];

  const curbPos: number[] = [];
  const curbIdx: number[] = [];
  const topHeights: number[] = [];

  let accumLen = 0;
  const skirtDepth = 1.8;

  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    if (i > 0) accumLen += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);

    // Compute smooth clamped normal at vertex i
    let nx = 1;
    let nz = 0;
    let scale = 1;

    if (i === 0) {
      const dx = points[1][0] - x;
      const dz = points[1][1] - z;
      const l = Math.max(1e-4, Math.hypot(dx, dz));
      nx = -dz / l;
      nz = dx / l;
    } else if (i === points.length - 1) {
      const dx = x - points[i - 1][0];
      const dz = z - points[i - 1][1];
      const l = Math.max(1e-4, Math.hypot(dx, dz));
      nx = -dz / l;
      nz = dx / l;
    } else {
      const dx1 = x - points[i - 1][0];
      const dz1 = z - points[i - 1][1];
      const l1 = Math.max(1e-4, Math.hypot(dx1, dz1));
      const n1x = -dz1 / l1;
      const n1z = dx1 / l1;

      const dx2 = points[i + 1][0] - x;
      const dz2 = points[i + 1][1] - z;
      const l2 = Math.max(1e-4, Math.hypot(dx2, dz2));
      const n2x = -dz2 / l2;
      const n2z = dx2 / l2;

      let bx = n1x + n2x;
      let bz = n1z + n2z;
      const bl = Math.hypot(bx, bz);
      if (bl < 0.2) {
        nx = n1x;
        nz = n1z;
      } else {
        bx /= bl;
        bz /= bl;
        const dot = Math.max(0.55, bx * n1x + bz * n1z);
        scale = Math.min(1.22, 1 / dot);
        nx = bx;
        nz = bz;
      }
    }

    const hw = halfWidth * scale;
    const lx = x + nx * hw;
    const lz = z + nz * hw;
    const rx = x - nx * hw;
    const rz = z - nz * hw;

    // Sample terrain across full road width so topY always clears sloping ground!
    const hL = sampleTerrainHeight(lx, lz);
    const hC = sampleTerrainHeight(x, z);
    const hR = sampleTerrainHeight(rx, rz);
    const topY = Math.max(hL, hC, hR) + heightOffset;
    topHeights.push(topY);

    topPos.push(lx, topY, lz, rx, topY, rz);
    topUvs.push(0, accumLen * uvScale, 1, accumLen * uvScale);

    // Side apron vertices (L-top, L-bot, R-top, R-bot)
    curbPos.push(
      lx, topY, lz,
      lx, topY - skirtDepth, lz,
      rx, topY, rz,
      rx, topY - skirtDepth, rz,
    );

    if (i < points.length - 1) {
      const tb = i * 2;
      // Counter-clockwise when viewed from +Y
      topIdx.push(tb, tb + 2, tb + 1, tb + 1, tb + 2, tb + 3);

      const cb = i * 4;
      const cn = (i + 1) * 4;
      // Left outer curb face
      curbIdx.push(cb, cb + 1, cn, cb + 1, cn + 1, cn);
      // Right outer curb face
      curbIdx.push(cb + 2, cn + 2, cb + 3, cb + 3, cn + 2, cn + 3);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
  topGeo.setIndex(topIdx);
  topGeo.computeVertexNormals();

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
  curbGeo.setIndex(curbIdx);
  curbGeo.computeVertexNormals();

  return { topGeo, curbGeo, topHeights };
}

function buildWaterRibbonGeometry(points: [number, number][], halfWidth: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    if (i > 0) accumLen += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    const tx = i === 0 ? points[1][0] - x : i === points.length - 1 ? x - points[i - 1][0] : points[i + 1][0] - points[i - 1][0];
    const tz = i === 0 ? points[1][1] - z : i === points.length - 1 ? z - points[i - 1][1] : points[i + 1][1] - points[i - 1][1];
    const l = Math.max(1e-4, Math.hypot(tx, tz));
    const nx = -tz / l;
    const nz = tx / l;

    positions.push(x + nx * halfWidth, WATER_LEVEL, z + nz * halfWidth, x - nx * halfWidth, WATER_LEVEL, z - nz * halfWidth);
    uvs.push(0, accumLen * 0.03, 1, accumLen * 0.03);

    if (i < points.length - 1) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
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
  const bank = createArchMaterialBank();
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const beaconRings = new Map<string, THREE.Mesh>();

  // ── 1. High-Resolution Undulating Real DEM Terrain Mesh ────────────
  const width = MAP_BOUNDS.maxX - MAP_BOUNDS.minX + 200;
  const depth = MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ + 200;
  const terrainGeo = new THREE.PlaneGeometry(width, depth, 112, 144);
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
    if (dRiver < RIVER_HALF_WIDTH + 6) {
      col.setHex(0x9a8f72); // Sandy riverbank
    } else if (h > 22) {
      col.setHex(0x2e5e36); // Deep green Ma'anshan mountain peak
    } else if (h > 13.5) {
      col.setHex(0x477e45); // Rolling hillside terraces
    } else if (h > 8.5) {
      col.setHex(0x5e9052); // Upper Pingma town slope
    } else {
      col.setHex(0x6fa05f); // Lower river valley green
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Distant Guangxi Karst mountain skyline framing the larger world
  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x3b6944, roughness: 0.96 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x2d5438, roughness: 0.96 });
  const karstSpots: Array<[number, number, number, number]> = [
    [-580, -560, 120, 140], [-360, -820, 130, 125], [-80, -1120, 145, 165],
    [220, -1160, 135, 150], [580, -1040, 130, 155], [660, -600, 120, 140],
    [680, -220, 125, 165], [660, 220, 120, 135], [620, 600, 115, 120],
    [-600, -160, 115, 130], [-610, 220, 110, 120], [-560, 660, 120, 135],
    [-210, 920, 130, 145], [200, 950, 125, 135], [520, 920, 120, 140],
  ];
  karstSpots.forEach(([hx, hz, r, h], i) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 === 0 ? hillMat1 : hillMat2);
    hill.position.set(hx, h / 2 - 4, hz);
    hill.rotation.y = i * 0.85;
    group.add(hill);
  });

  // ── 2. Real Curving Youjiang River ─────────────────────────────────
  const waterTexture = createWaterTexture();
  const waterGeo = buildWaterRibbonGeometry(RIVER_POINTS, RIVER_HALF_WIDTH + 5);
  const waterMesh = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      map: waterTexture,
      color: 0x2c959c,
      roughness: 0.2,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }),
  );
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // ── 3. Clip-Free Raised 3D Road Decks (NO railway tracks!) ─────────
  const roadTex = createRoadTexture(1, 1);
  const majorRoadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    color: 0x3b4148,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const minorRoadMat = new THREE.MeshStandardMaterial({
    color: 0x525a62,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -0.5,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.88 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf4ead0, side: THREE.DoubleSide });

  const TIER_HEIGHT_OFFSET = {
    residential: 0.22,
    tertiary: 0.30,
    secondary: 0.38,
    primary: 0.46,
    trunk: 0.56,
  } as const;

  ROADS.forEach((road, roadIdx) => {
    const isMajor = road.tier === 'trunk' || road.tier === 'primary' || road.tier === 'secondary';
    const hOff = TIER_HEIGHT_OFFSET[road.tier] + (roadIdx % 16) * 0.005;
    const { topGeo, curbGeo, topHeights } = buildRoadDeckGeometry(road.points, road.width / 2, hOff, 0.05);

    const topMesh = new THREE.Mesh(topGeo, isMajor ? majorRoadMat : minorRoadMat);
    topMesh.receiveShadow = true;
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.receiveShadow = true;
    group.add(topMesh, curbMesh);

    // Crisp lane dashes directly on the road top surface
    if (isMajor && road.tier !== 'trunk') {
      for (let i = 0; i < road.points.length - 1; i++) {
        const [x1, z1] = road.points[i];
        const [x2, z2] = road.points[i + 1];
        const segLen = Math.hypot(x2 - x1, z2 - z1);
        if (segLen < 3) continue;
        const mx = (x1 + x2) / 2;
        const mz = (z1 + z2) / 2;
        if (Math.abs(mx - BRIDGE_BOUNDS.centerX) < 12 && mz >= BRIDGE_BOUNDS.minZ && mz <= BRIDGE_BOUNDS.maxZ) {
          continue;
        }
        const h1 = topHeights[i];
        const h2 = topHeights[i + 1];
        const my = (h1 + h2) / 2 + 0.06;
        const yaw = Math.atan2(x2 - x1, z2 - z1);
        const pitch = -Math.atan2(h2 - h1, segLen);
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, Math.min(4.2, segLen * 0.52)), dashMat);
        dash.rotation.order = 'YXZ';
        dash.rotation.y = yaw;
        dash.rotation.x = -Math.PI / 2 + pitch;
        dash.position.set(mx, my, mz);
        group.add(dash);
      }
    }
  });

  // ── 4. 金芒大道右江大桥 (Smoothly bridges the real terrain slopes!) ─
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x484f57, roughness: 0.85 });
  const railWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.65 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xa6a296, roughness: 0.85 });

  const northH = sampleTerrainHeight(BRIDGE_BOUNDS.centerX, BRIDGE_BOUNDS.minZ) + 0.45;
  const southH = sampleTerrainHeight(BRIDGE_BOUNDS.centerX, BRIDGE_BOUNDS.maxZ) + 0.45;
  const deckY = Math.max(BRIDGE_BOUNDS.deckY, Math.max(northH, southH) + 2.2);
  const deckLen = BRIDGE_BOUNDS.deckEndZ - BRIDGE_BOUNDS.deckStartZ;
  const deckMidZ = (BRIDGE_BOUNDS.deckStartZ + BRIDGE_BOUNDS.deckEndZ) / 2;

  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_BOUNDS.halfWidth * 2, 0.8, deckLen), bridgeMat);
  bDeck.position.set(BRIDGE_BOUNDS.centerX, deckY - 0.4, deckMidZ);
  bDeck.castShadow = true;
  bDeck.receiveShadow = true;
  group.add(bDeck);

  // North & South ramps matched exactly to actual hillside elevations
  const nRun = BRIDGE_BOUNDS.deckStartZ - BRIDGE_BOUNDS.minZ;
  const nRise = deckY - northH;
  const nRamp = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_BOUNDS.halfWidth * 2, 0.7, Math.hypot(nRun, nRise)), bridgeMat);
  nRamp.position.set(BRIDGE_BOUNDS.centerX, (northH + deckY) / 2 - 0.35, (BRIDGE_BOUNDS.minZ + BRIDGE_BOUNDS.deckStartZ) / 2);
  nRamp.rotation.x = -Math.atan2(nRise, nRun);

  const sRun = BRIDGE_BOUNDS.maxZ - BRIDGE_BOUNDS.deckEndZ;
  const sRise = deckY - southH;
  const sRamp = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_BOUNDS.halfWidth * 2, 0.7, Math.hypot(sRun, sRise)), bridgeMat);
  sRamp.position.set(BRIDGE_BOUNDS.centerX, (southH + deckY) / 2 - 0.35, (BRIDGE_BOUNDS.maxZ + BRIDGE_BOUNDS.deckEndZ) / 2);
  sRamp.rotation.x = Math.atan2(sRise, sRun);
  group.add(nRamp, sRamp);

  for (const sx of [-BRIDGE_BOUNDS.halfWidth + 0.4, BRIDGE_BOUNDS.halfWidth - 0.4]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.25, deckLen), railWhiteMat);
    r.position.set(BRIDGE_BOUNDS.centerX + sx, deckY + 0.6, deckMidZ);
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(deckLen * 0.48, 0.75, 8, 26, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.35, metalness: 0.25 }),
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(BRIDGE_BOUNDS.centerX + sx, deckY - 0.5, deckMidZ);
    group.add(r, arch);
  }
  for (const pz of [BRIDGE_BOUNDS.deckStartZ + 8, deckMidZ, BRIDGE_BOUNDS.deckEndZ - 8]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, deckY + 4, 10), pillarMat);
    p.position.set(BRIDGE_BOUNDS.centerX, (deckY - 4) / 2, pz);
    group.add(p);
  }

  // ── 5. 右江平马码头 (Wooden fishing pier on SW river bend) ─────────
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x8f6642, roughness: 0.88 });
  const pierDeck = new THREE.Mesh(
    new THREE.BoxGeometry(PIER_BOUNDS.maxX - PIER_BOUNDS.minX, 0.6, PIER_BOUNDS.maxZ - PIER_BOUNDS.minZ),
    pierMat,
  );
  pierDeck.position.set(
    (PIER_BOUNDS.minX + PIER_BOUNDS.maxX) / 2,
    PIER_BOUNDS.deckY - 0.3,
    (PIER_BOUNDS.minZ + PIER_BOUNDS.maxZ) / 2,
  );
  pierDeck.receiveShadow = true;
  pierDeck.castShadow = true;
  group.add(pierDeck);
  for (const px of [PIER_BOUNDS.minX + 3, (PIER_BOUNDS.minX + PIER_BOUNDS.maxX) / 2, PIER_BOUNDS.maxX - 3]) {
    for (const pz of [PIER_BOUNDS.minZ + 1.5, PIER_BOUNDS.maxZ - 1.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.8, 8), pierMat);
      post.position.set(px, PIER_BOUNDS.deckY - 2.4, pz);
      group.add(post);
    }
  }
  const pierSign = makeSignBoard('右江平马码头', '[E] 甩竿钓江鲫 · 小心别掉江', 9.0, 2.2, '#164d57', '#7ee8e8', bank.signMaterials);
  pierSign.position.set(PIER_BOUNDS.maxX - 6, PIER_BOUNDS.deckY + 4.4, (PIER_BOUNDS.minZ + PIER_BOUNDS.maxZ) / 2);
  pierSign.rotation.y = Math.PI / 2;
  group.add(pierSign);

  // Southern G80 expressway boundary guardrail
  const fence = new THREE.Mesh(
    new THREE.BoxGeometry(960, 2.0, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.45 }),
  );
  fence.position.set(40, sampleTerrainHeight(LANDMARK_POSITIONS.g80_toll[0], 756) + 1.0, 756);
  group.add(fence);

  // ── 6. Custom Multi-Part Hero Landmarks ────────────────────────────
  const { mangoSculpture, plazaBaseY } = buildHeroLandmarks(
    group,
    colliders,
    bank,
    LANDMARK_POSITIONS,
    (x, z) => sampleTerrainHeight(x, z),
  );

  // Iconic road name overhead gantries
  const gantries: Array<[number, number, string, string, number]> = [
    [248, 220, '金芒大道', '↑ 田东北站  ↓ G80收费站', Math.PI / 2],
    [352, -550, '金芒大道（北站方向）', '前方直达田东北站站前广场', Math.PI / 2],
    [-40, 62, '东宁大道(中)', '田东县城东西主干道', 0],
    [CPX, CPZ - 48, '广场街 · 庆平路', '中心广场 / 田东商都', 0],
  ];
  gantries.forEach(([sx, sz, t, st, ry]) => {
    const g = new THREE.Group();
    g.position.set(sx, sampleTerrainHeight(sx, sz), sz);
    g.rotation.y = ry;
    const pm = new THREE.MeshStandardMaterial({ color: 0x454e56, metalness: 0.5, roughness: 0.5 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), pm);
    pole.position.set(-6.0, 3.1, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 0.26), pm);
    arm.position.set(-2.5, 5.9, 0);
    const board = makeSignBoard(t, st, 6.6, 1.8, '#135c3e', '#ffd166', bank.signMaterials);
    board.position.set(-0.2, 5.9, 0);
    g.add(pole, arm, board);
    group.add(g);
  });

  // ── 7. Landmark Beacon Rings + Delivery Target Beam ────────────────
  LANDMARKS.forEach((lm) => {
    const ly = lm.id === 'pingma_pier' ? PIER_BOUNDS.deckY + 0.1 : sampleTerrainHeight(lm.x, lm.z) + 0.55;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(lm.color),
        transparent: true,
        opacity: 0.65,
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
    new THREE.CylinderGeometry(2.0, 3.2, 52, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd026,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 26;
  const deliveryRing = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 6.2, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd026, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  deliveryRing.rotation.x = -Math.PI / 2;
  deliveryRing.position.y = 0.6;
  deliveryBeacon.add(beam, deliveryRing);
  deliveryBeacon.visible = false;
  group.add(deliveryBeacon);

  // ── 8. Realistic Multi-Part Guangxi County-Town Street Buildings ───
  URBAN_BUILDINGS.forEach(([bx, bz, bw, bh, bd, yaw, style, _labelIdx, colorIdx]) => {
    const by = sampleTerrainHeight(bx, bz);
    let bldg: THREE.Group;
    if (style === 0) {
      bldg = createQilouArcade(bw, bh, bd, colorIdx, bank);
    } else if (style === 2) {
      bldg = createModernHighrise(bw, bh, bd, colorIdx, bank);
    } else {
      bldg = createGuangxiTownhouse(bw, bh, bd, colorIdx, bank);
    }
    bldg.position.set(bx, by, bz);
    bldg.rotation.y = yaw;
    group.add(bldg);

    const rEff = Math.max(bw, bd) * 0.9;
    colliders.push({
      minX: bx - rEff / 2,
      maxX: bx + rEff / 2,
      minZ: bz - rEff / 2,
      maxZ: bz + rEff / 2,
      label: '街区建筑',
    });
  });

  // ── 9. Instanced Mango Trees (Lining 金芒大道 & Parks) ─────────────
  const treeCoords: Array<[number, number]> = [];
  const jinmangRoad = ROADS.find((r) => r.name === '金芒大道');
  if (jinmangRoad) {
    for (let i = 0; i < jinmangRoad.points.length - 1; i += 3) {
      const [x1, z1] = jinmangRoad.points[i];
      const [x2, z2] = jinmangRoad.points[Math.min(jinmangRoad.points.length - 1, i + 1)];
      if (z1 > BRIDGE_BOUNDS.minZ - 12 && z1 < BRIDGE_BOUNDS.maxZ + 12) continue;
      const len = Math.max(1e-4, Math.hypot(x2 - x1, z2 - z1));
      const nx = -(z2 - z1) / len;
      const nz = (x2 - x1) / len;
      treeCoords.push([x1 + nx * 12, z1 + nz * 12]);
      treeCoords.push([x1 - nx * 12, z1 - nz * 12]);
    }
  }
  const parkTrees: Array<[number, number]> = [
    [CPX - 24, CPZ - 16], [CPX + 24, CPZ - 16], [CPX - 24, CPZ + 18], [CPX + 24, CPZ + 18],
    [LANDMARK_POSITIONS.lawn_park[0] - 18, LANDMARK_POSITIONS.lawn_park[1] - 10],
    [LANDMARK_POSITIONS.lawn_park[0] + 18, LANDMARK_POSITIONS.lawn_park[1] - 10],
    [LANDMARK_POSITIONS.lawn_park[0] - 18, LANDMARK_POSITIONS.lawn_park[1] + 12],
    [LANDMARK_POSITIONS.lawn_park[0] + 18, LANDMARK_POSITIONS.lawn_park[1] + 12],
    [LANDMARK_POSITIONS.nanhua_park[0] - 16, LANDMARK_POSITIONS.nanhua_park[1] - 12],
    [LANDMARK_POSITIONS.nanhua_park[0] + 16, LANDMARK_POSITIONS.nanhua_park[1] - 12],
    [LANDMARK_POSITIONS.nanhua_park[0] - 16, LANDMARK_POSITIONS.nanhua_park[1] + 12],
    [LANDMARK_POSITIONS.nanhua_park[0] + 16, LANDMARK_POSITIONS.nanhua_park[1] + 12],
    [LANDMARK_POSITIONS.tiandong_north[0] - 32, LANDMARK_POSITIONS.tiandong_north[1] + 34],
    [LANDMARK_POSITIONS.tiandong_north[0] + 32, LANDMARK_POSITIONS.tiandong_north[1] + 34],
  ];
  treeCoords.push(...parkTrees);

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.4, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c4c34, roughness: 0.92 });
  const crownGeo = new THREE.DodecahedronGeometry(2.7, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3f8f45, roughness: 0.88 });
  const mangoDotGeo = new THREE.SphereGeometry(0.28, 6, 5);
  const mangoDotMat = new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.4 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  const mangoDots = new THREE.InstancedMesh(mangoDotGeo, mangoDotMat, treeCoords.length * 2);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz], i) => {
    const ty = sampleTerrainHeight(tx, tz);
    const scale = 0.92 + ((i * 31) % 9) * 0.045;
    dummy.position.set(tx, ty + 1.6 * scale, tz);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.set(0, i * 0.65, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 4.3 * scale, tz);
    dummy.scale.set(scale * 1.15, scale * 0.92, scale * 1.15);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + 1.3 * scale, ty + 3.7 * scale, tz + 1.0 * scale);
    dummy.scale.set(1, 1.25, 1);
    dummy.updateMatrix();
    mangoDots.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(tx - 1.2 * scale, ty + 3.9 * scale, tz - 0.9 * scale);
    dummy.updateMatrix();
    mangoDots.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  group.add(trunks, crowns, mangoDots);

  // Street lamps along 金芒大道
  const lampCoords: Array<[number, number]> = [];
  if (jinmangRoad) {
    for (let i = 0; i < jinmangRoad.points.length; i += 6) {
      const [lx, lz] = jinmangRoad.points[i];
      if (lz > BRIDGE_BOUNDS.minZ - 10 && lz < BRIDGE_BOUNDS.maxZ + 10) continue;
      lampCoords.push([lx - 9.2, lz]);
    }
  }
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.0, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.6, metalness: 0.5 });
  const bulbGeo = new THREE.SphereGeometry(0.34, 8, 6);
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
    dummy.position.set(lx, ly + 3.0, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    polesInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, ly + 6.1, lz);
    dummy.updateMatrix();
    bulbsInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(polesInst, bulbsInst);

  // ── Update & Day/Sunset/Night Lighting ─────────────────────────────
  const update = (elapsed: number, dt: number): void => {
    mangoSculpture.rotation.y += dt * 0.72;
    mangoSculpture.position.y = plazaBaseY + 6.4 + Math.sin(elapsed * 1.8) * 0.3;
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
    bank.lanternMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.9 : isSunset ? 1.1 : 0.35;
    });
    lampBulbMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 2.2 : isSunset ? 1.2 : 0.18;
    });
    bank.buildingMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.38 : 0.03;
    });
    bank.signMaterials.forEach((m) => {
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
    lanternMaterials: bank.lanternMaterials,
    lampBulbMaterials,
    buildingMaterials: bank.buildingMaterials,
    signMaterials: bank.signMaterials,
    deliveryBeacon,
    deliveryRing,
    update,
    applyTimeOfDay,
    getGroundHeight,
    isInDeepWater: isInRiverWater,
  };
}
