import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCRATCH = 'C:/Users/ZnCu/.gemini/antigravity/brain/cd0945fe-f199-430e-89d3-7319f640b7db/scratch';

const ORIGIN_LAT = 23.606;
const ORIGIN_LON = 107.1245;
const SCALE_X = 14570; // ~1:7 compression E-W
const SCALE_Z = 15876; // ~1:7 compression N-S

function proj(lat, lon) {
  return [
    round1((lon - ORIGIN_LON) * SCALE_X),
    round1(-(lat - ORIGIN_LAT) * SCALE_Z),
  ];
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function loadJson(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

const osmMain = loadJson(path.join(SCRATCH, 'osm_tiandong.json'));
const osmSouth = loadJson(path.join(SCRATCH, 'osm_south.json'));
const dem = loadJson(path.join(SCRATCH, 'dem_tiandong.json'));

// Merge OSM elements deduplicated by type:id
const nodeMap = new Map();
const wayMap = new Map();
for (const src of [osmMain, osmSouth]) {
  for (const el of src.elements) {
    if (el.type === 'node') nodeMap.set(el.id, el);
    else if (el.type === 'way') wayMap.set(el.id, el);
  }
}

// Map bounds in game XZ (tight around main urban area + northern 金芒大道 corridor + southern G80 toll boundary)
const MAP_MIN_X = -265;
const MAP_MAX_X = 315;
const MAP_MIN_Z = -655;
const MAP_MAX_Z = 472;

// Real key excluded zones (user requested skipping: 英雄公园, 油矿生活区, and keeping 田东北站 surroundings minimal)
const EXCLUDE_CIRCLES = [
  { name: '英雄公园', x: -179, z: 9, r: 28 },
  { name: '田东油矿生活区1', x: -27, z: -46, r: 30 },
  { name: '田东油矿生活区2', x: -53, z: -49, r: 24 },
  { name: '广西采油厂生活区', x: 4, z: -119, r: 24 },
  { name: '石油二公司生活区', x: -101, z: -102, r: 24 },
  { name: '田东石化工业园区', x: -124, z: -286, r: 55 },
  { name: '马鞍山', x: 249, z: -15, r: 58 },
];

// Landmark clear zones so generated urban blocks never overlap hero landmarks
const LANDMARK_CLEAR = [
  { x: 33, z: 136, r: 30 },   // 中心广场
  { x: -47, z: 104, r: 22 },  // 田东县政府
  { x: 25, z: 183, r: 24 },   // 草坪公园
  { x: -4, z: 61, r: 22 },    // 田东商都
  { x: 24, z: 65, r: 19 },    // 百通世界
  { x: -24, z: 19, r: 20 },   // 金穗市场
  { x: 22, z: 102, r: 14 },   // 广场街
  { x: -138, z: 58, r: 28 },  // 经正书院
  { x: -107, z: 54, r: 20 },  // 南华公园
  { x: -137, z: 13, r: 26 },  // 田东中学
  { x: -51, z: 175, r: 28 },  // 田东县人民医院
  { x: -136, z: 176, r: 20 }, // 平马码头
  { x: 23, z: -235, r: 24 },  // 烧烤城
  { x: 16, z: -201, r: 22 },  // 田东汽车客运站
  { x: 11, z: -381, r: 34 },  // 田东旧火车站（货运）
  { x: 204, z: -585, r: 65 }, // 田东北站（高铁站 + 站前广场）
  { x: 176, z: 441, r: 34 },  // G80 田东收费站
];

// Simplify polyline with minimum segment spacing
function simplifyPoints(pts, minDist = 8) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1];
    const [x, z] = pts[i];
    if (Math.hypot(x - prev[0], z - prev[1]) >= minDist) {
      out.push(pts[i]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function clipPolyline(pts) {
  const out = [];
  for (const [x, z] of pts) {
    if (x >= MAP_MIN_X - 25 && x <= MAP_MAX_X + 25 && z >= -585 && z <= MAP_MAX_Z + 18) {
      out.push([x, z]);
    }
  }
  return out;
}

function distToSegSq(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return (px - x1) ** 2 + (pz - z1) ** 2;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return (px - (x1 + t * dx)) ** 2 + (pz - (z1 + t * dz)) ** 2;
}

function distToPoly(px, pz, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegSq(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

// ── 1. Extract real Youjiang River centerline ────────────────────────
let riverRaw = [];
for (const w of wayMap.values()) {
  if (w.tags && w.tags.waterway === 'river' && w.tags.name === '右江') {
    const pts = w.nodes
      .map((id) => nodeMap.get(id))
      .filter(Boolean)
      .map((n) => proj(n.lat, n.lon))
      .filter(([x, z]) => x >= -320 && x <= 380 && z >= 80 && z <= 460);
    if (pts.length > riverRaw.length) riverRaw = pts;
  }
}
// Ensure river covers cleanly west-to-east across the southern edge
riverRaw.sort((a, b) => a[0] - b[0]);
const riverFiltered = [];
for (const pt of riverRaw) {
  if (!riverFiltered.length) {
    riverFiltered.push(pt);
    continue;
  }
  const prev = riverFiltered[riverFiltered.length - 1];
  // Avoid huge north-south backtracking glitches when sorting by x
  if (Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 14 && pt[1] > 105 && pt[1] < 430) {
    riverFiltered.push(pt);
  }
}
// Use exact ordered OSM river curve near Pingma Town (north-south bend on west, then east past G80 bridge)
const realRiverOrdered = [];
for (const w of wayMap.values()) {
  if (w.tags && w.tags.waterway === 'river' && w.tags.name === '右江') {
    for (const id of w.nodes) {
      const n = nodeMap.get(id);
      if (!n) continue;
      if (n.lat >= 23.578 && n.lat <= 23.602 && n.lon >= 107.103 && n.lon <= 107.152) {
        realRiverOrdered.push(proj(n.lat, n.lon));
      }
    }
    break;
  }
}
// Extend cleanly to west & east edges of map
const RIVER_POINTS = simplifyPoints(realRiverOrdered.length >= 6 ? realRiverOrdered : riverFiltered, 12);
if (RIVER_POINTS.length > 0) {
  const first = RIVER_POINTS[0];
  const last = RIVER_POINTS[RIVER_POINTS.length - 1];
  if (first[0] > MAP_MIN_X - 40) RIVER_POINTS.unshift([MAP_MIN_X - 40, first[1] + 15]);
  if (last[0] < MAP_MAX_X + 60) RIVER_POINTS.push([MAP_MAX_X + 60, last[1] + 4]);
}

// ── 2. Extract real 南昆线 railway passing 田东旧火车站（货运站） ────
const railPaths = [];
for (const w of wayMap.values()) {
  if (w.tags && w.tags.railway === 'rail' && w.tags.name && w.tags.name.includes('南昆')) {
    const pts = w.nodes
      .map((id) => nodeMap.get(id))
      .filter(Boolean)
      .map((n) => proj(n.lat, n.lon))
      .filter(([x, z]) => x >= MAP_MIN_X - 60 && x <= MAP_MAX_X + 60 && z >= -460 && z <= -320);
    if (pts.length >= 2) {
      railPaths.push(simplifyPoints(pts, 12));
    }
  }
}
const RAILWAY_POINTS = railPaths.length
  ? railPaths.sort((a, b) => b.length - a.length)[0]
  : [[-260, -384], [11, -383], [290, -386]];

// ── 3. Extract real OSM Road Network ─────────────────────────────────
const TIER_WIDTH = {
  motorway: 14,
  trunk: 12,
  primary: 11,
  secondary: 9,
  tertiary: 6.5,
  residential: 5,
};

const ALLOW_TIERS = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'residential']);
const roads = [];
const seenSegKeys = new Set();

for (const w of wayMap.values()) {
  if (!w.tags || !w.tags.highway) continue;
  const hw = w.tags.highway;
  if (!ALLOW_TIERS.has(hw)) continue;
  const name = w.tags.name || '';
  if (hw === 'residential' && !name) continue;
  if (name.includes('石油') || name.includes('油矿')) continue;
  // Exclude distant southern highway bridges beyond G80 toll boundary
  const ptsRaw = w.nodes
    .map((id) => nodeMap.get(id))
    .filter(Boolean)
    .map((n) => proj(n.lat, n.lon));
  const clipped = clipPolyline(ptsRaw);
  if (clipped.length < 2) continue;

  // Keep roads inside core town or 金芒大道/北站大道 north corridor
  const mid = clipped[Math.floor(clipped.length / 2)];
  const inNorthCorridor = name.includes('金芒') || name.includes('北站') || name.includes('锦江');
  if (mid[1] < -405 && !inNorthCorridor) continue;
  // Keep only south up to G80 toll gate
  if (mid[1] > 456 && !name.includes('金芒')) continue;

  // Filter short unnamed stubs
  const simp = simplifyPoints(clipped, hw === 'primary' || hw === 'trunk' ? 10 : 8);
  let len = 0;
  for (let i = 0; i < simp.length - 1; i++) {
    len += Math.hypot(simp[i + 1][0] - simp[i][0], simp[i + 1][1] - simp[i][1]);
  }
  if (!name && len < 35) continue;
  if (len < 16) continue;

  // Deduplicate parallel dual-carriageway segments that are virtually overlapping
  const segKey = `${name}|${Math.round(simp[0][0] / 8)},${Math.round(simp[0][1] / 8)}|${Math.round(simp[simp.length - 1][0] / 8)},${Math.round(simp[simp.length - 1][1] / 8)}`;
  const segKeyRev = `${name}|${Math.round(simp[simp.length - 1][0] / 8)},${Math.round(simp[simp.length - 1][1] / 8)}|${Math.round(simp[0][0] / 8)},${Math.round(simp[0][1] / 8)}`;
  if (seenSegKeys.has(segKey) || seenSegKeys.has(segKeyRev)) continue;
  seenSegKeys.add(segKey);

  roads.push({
    name: name || '街区道路',
    tier: hw,
    width: TIER_WIDTH[hw] ?? 6,
    points: simp,
  });
}

// Append clean dedicated 金芒大道 / 北站大道 extension straight up to 田东北站（高铁站）
roads.push({
  name: '金芒大道（北站连接线）',
  tier: 'primary',
  width: 12,
  points: [
    [176, 441],
    [164, 385],
    [152, 320],
    [148, 250],
    [147, 150],
    [162, 60],
    [186, -40],
    [206, -138],
    [214, -270],
    [214, -405],
    [208, -510],
    [204, -562],
  ],
});

// Add short connector road from 田东旧火车站/横山大道 east to 金芒大道
roads.push({
  name: '站前大道（连接线）',
  tier: 'secondary',
  width: 9,
  points: [
    [11, -365],
    [95, -368],
    [214, -372],
  ],
});

// Add crisp southern boundary G80 广昆高速 viaduct running E-W just south of 田东收费站
roads.push({
  name: 'G80 广昆高速',
  tier: 'trunk',
  width: 16,
  points: [
    [-250, 464],
    [40, 462],
    [176, 462],
    [305, 462],
  ],
});

// Add connector from 庆平路/县人民医院 west to 平马码头
roads.push({
  name: '滨江步道',
  tier: 'tertiary',
  width: 6,
  points: [
    [-51, 178],
    [-92, 180],
    [-136, 176],
  ],
});

// ── 4. Build Real DEM-based Terrain Height Grid ──────────────────────
const GRID_COLS = 36;
const GRID_ROWS = 48;
const BASE_ELEV = 117.5; // Pingma town river terrace reference (m)

function sampleRawDem(lat, lon) {
  const { cols, rows, minLat, maxLat, minLon, maxLon, rowsData } = dem;
  const u = Math.max(0, Math.min(1, (lon - minLon) / (maxLon - minLon)));
  const v = Math.max(0, Math.min(1, (lat - minLat) / (maxLat - minLat)));
  const fx = u * (cols - 1);
  const fz = v * (rows - 1);
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(cols - 1, x0 + 1);
  const z1 = Math.min(rows - 1, z0 + 1);
  const tx = fx - x0;
  const tz = fz - z0;
  const h00 = rowsData[z0][x0] ?? BASE_ELEV;
  const h10 = rowsData[z0][x1] ?? BASE_ELEV;
  const h01 = rowsData[z1][x0] ?? BASE_ELEV;
  const h11 = rowsData[z1][x1] ?? BASE_ELEV;
  const h0 = h00 * (1 - tx) + h10 * tx;
  const h1 = h01 * (1 - tx) + h11 * tx;
  return h0 * (1 - tz) + h1 * tz;
}

const heights = [];
for (let r = 0; r < GRID_ROWS; r++) {
  const z = MAP_MIN_Z + (MAP_MAX_Z - MAP_MIN_Z) * (r / (GRID_ROWS - 1));
  const lat = ORIGIN_LAT - z / SCALE_Z;
  for (let c = 0; c < GRID_COLS; c++) {
    const x = MAP_MIN_X + (MAP_MAX_X - MAP_MIN_X) * (c / (GRID_COLS - 1));
    const lon = ORIGIN_LON + x / SCALE_X;

    let h = 0;
    // Only use real DEM variance where not flat north high-speed extension
    if (z > -425) {
      const raw = sampleRawDem(Math.max(23.574, Math.min(23.635, lat)), Math.max(107.105, Math.min(107.147, lon)));
      // Keep town core gently undulating (0..2.2m) and hills (马鞍山 etc.) dramatic up to ~17m
      const diff = raw - BASE_ELEV;
      if (diff > 6) {
        h = 2.0 + Math.min(16, (diff - 6) * 0.42);
      } else if (diff > 0) {
        h = Math.min(1.8, diff * 0.22);
      } else {
        h = Math.max(-0.5, diff * 0.08);
      }
    } else {
      // Gentle flat north corridor leading to 田东北站
      h = 0.2;
    }

    // Add gentle authentic rise for eastern 马鞍山 (natural slope only, no pavilion)
    const dMaAn = Math.hypot(x - 252, z - (-12));
    if (dMaAn < 70) {
      const t = 1 - dMaAn / 70;
      h = Math.max(h, t * t * 18.5);
    }

    // Gently flatten town civic core & landmark pads so buildings sit crisply
    for (const lm of LANDMARK_CLEAR) {
      const d = Math.hypot(x - lm.x, z - lm.z);
      if (d < lm.r + 12) {
        const blend = d < lm.r ? 1 : 1 - (d - lm.r) / 12;
        h = h * (1 - blend * 0.92);
      }
    }

    // Flatten major road corridors softly
    for (const road of roads) {
      if (road.tier === 'trunk' || road.tier === 'primary' || road.tier === 'secondary') {
        const dr = distToPoly(x, z, road.points);
        if (dr < road.width + 6) {
          const blend = dr < road.width ? 1 : 1 - (dr - road.width) / 6;
          h = Math.min(h, Math.max(0, h * (1 - blend * 0.8)));
        }
      }
    }

    // Carve Youjiang River channel clearly below water surface (Y = -1.55)
    const dRiver = distToPoly(x, z, RIVER_POINTS);
    if (dRiver < 28) {
      if (dRiver < 16) {
        h = -2.8;
      } else {
        const t = (dRiver - 16) / 12;
        h = -2.8 * (1 - t) + h * t;
      }
    }

    heights.push(round1(h));
  }
}

// ── 5. Generate Street-Aligned Urban Buildings along Real Streets ────
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rng = seededRandom(20261220);

const buildings = [];
const MIN_BLDG_SPACING = 11.5;

function canPlaceBuilding(bx, bz, bw, bd) {
  // Stay inside urban core (keep northern 金芒大道 corridor & 田东北站 clean/open!)
  if (bx < -220 || bx > 240 || bz < -395 || bz > 340) return false;
  // Exclude river & banks
  if (distToPoly(bx, bz, RIVER_POINTS) < 30) return false;
  // Exclude railway
  if (distToPoly(bx, bz, RAILWAY_POINTS) < 16) return false;
  // Exclude user-skipped districts & eastern mountain slope
  for (const ex of EXCLUDE_CIRCLES) {
    if (Math.hypot(bx - ex.x, bz - ex.z) < ex.r) return false;
  }
  // Exclude landmark clear zones
  for (const lm of LANDMARK_CLEAR) {
    if (Math.hypot(bx - lm.x, bz - lm.z) < lm.r + Math.max(bw, bd) * 0.45) return false;
  }
  // Don't block any road
  for (const r of roads) {
    if (distToPoly(bx, bz, r.points) < r.width * 0.5 + Math.max(bw, bd) * 0.48 + 2.2) return false;
  }
  // Keep clean spacing from other buildings
  for (const ob of buildings) {
    if (Math.hypot(bx - ob[0], bz - ob[1]) < MIN_BLDG_SPACING) return false;
  }
  return true;
}

const SHOP_NAMES = [
  '田东卷筒粉', '庆平老友粉', '桂西酸嘢', '芒果驿站', '平马便利',
  '壮乡茗茶', '电驴修配', '田东百货', '五金机电', '老街理发',
  '鲜切桂七', '南华药房', '油城小吃', '东宁宾馆', '金芒数码',
];

for (const road of roads) {
  if (road.tier === 'trunk') continue;
  // Keep 金芒大道 open north of 烧烤城 latitude
  const isNorthJinmang = road.name.includes('金芒') || road.name.includes('北站');
  const step = road.tier === 'primary' ? 20 : road.tier === 'secondary' ? 18 : 22;
  for (let i = 0; i < road.points.length - 1; i++) {
    const [x1, z1] = road.points[i];
    const [x2, z2] = road.points[i + 1];
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    if (segLen < 12) continue;
    const ux = (x2 - x1) / segLen;
    const uz = (z2 - z1) / segLen;
    const nx = -uz;
    const nz = ux;
    const yaw = Math.atan2(ux, uz);

    for (let d = 8; d < segLen - 4; d += step) {
      const px = x1 + ux * d;
      const pz = z1 + uz * d;
      if (isNorthJinmang && pz < -160) continue;

      for (const side of [-1, 1]) {
        const bw = 7.5 + rng() * 5.0;
        const bd = 7.0 + rng() * 4.5;
        const offset = road.width * 0.5 + bd * 0.5 + 4.0;
        const bx = round1(px + nx * side * offset);
        const bz = round1(pz + nz * side * offset);

        if (!canPlaceBuilding(bx, bz, bw, bd)) continue;

        // District-authentic building height & style
        let style = 0; // 0 = arcade 骑楼, 1 = commercial modern, 2 = residential
        let bh = 8 + rng() * 7;
        if (Math.hypot(bx - 12, bz - 82) < 95) {
          style = rng() < 0.55 ? 0 : 1; // 中心广场/广场街/商都
          bh = style === 1 ? 12 + rng() * 11 : 7.5 + rng() * 4.5;
        } else if (road.name.includes('东宁') || road.name.includes('金芒')) {
          style = rng() < 0.65 ? 1 : 2;
          bh = 10 + rng() * 10;
        } else if (bx < -80) {
          style = 0; // 老街骑楼风貌
          bh = 6.5 + rng() * 5;
        } else if (bx > 80) {
          style = 2; // 城市春天/幸福广场住宅区
          bh = 12 + rng() * 10;
        }

        const labelIdx = Math.floor(rng() * SHOP_NAMES.length);
        buildings.push([
          bx,
          bz,
          round1(bw),
          round1(bh),
          round1(bd),
          Math.round(yaw * 100) / 100,
          style,
          labelIdx,
        ]);

        if (buildings.length >= 210) break;
      }
      if (buildings.length >= 210) break;
    }
    if (buildings.length >= 210) break;
  }
  if (buildings.length >= 210) break;
}

// ── 6. Emit compact self-contained TypeScript module ─────────────────
const outPath = path.join(ROOT, 'src', 'game', 'data', 'tiandongMapData.ts');
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const content = `// Auto-generated by scripts/generate-tiandong-map.mjs from real OpenStreetMap + Open-Meteo DEM data.
// Projection: ORIGIN=(23.6060, 107.1245), approx 1:7 scale (~1.1 km N-S playable urban map).

export type RoadTier = 'trunk' | 'primary' | 'secondary' | 'tertiary' | 'residential';

export interface RoadSegmentData {
  name: string;
  tier: RoadTier;
  width: number;
  points: [number, number][];
}

export interface TerrainGridData {
  cols: number;
  rows: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  heights: number[];
}

export const MAP_BOUNDS = {
  minX: ${MAP_MIN_X},
  maxX: ${MAP_MAX_X},
  minZ: ${MAP_MIN_Z},
  maxZ: ${MAP_MAX_Z},
} as const;

export const SHOP_LABELS = ${JSON.stringify(SHOP_NAMES)} as const;

export const RIVER_POINTS: [number, number][] = ${JSON.stringify(RIVER_POINTS)};

export const RAILWAY_POINTS: [number, number][] = ${JSON.stringify(RAILWAY_POINTS)};

export const ROADS: RoadSegmentData[] = ${JSON.stringify(roads)};

export const TERRAIN_GRID: TerrainGridData = ${JSON.stringify({
  cols: GRID_COLS,
  rows: GRID_ROWS,
  minX: MAP_MIN_X,
  maxX: MAP_MAX_X,
  minZ: MAP_MIN_Z,
  maxZ: MAP_MAX_Z,
  heights,
})};

// Tuple: [x, z, width, height, depth, yawRad, style(0=arcade,1=commercial,2=residential), labelIdx]
export const URBAN_BUILDINGS: [number, number, number, number, number, number, number, number][] = ${JSON.stringify(buildings)};
`;

fs.writeFileSync(outPath, content, 'utf8');
console.log({
  outPath,
  sizeKB: (Buffer.byteLength(content, 'utf8') / 1024).toFixed(1),
  roads: roads.length,
  riverPts: RIVER_POINTS.length,
  railPts: RAILWAY_POINTS.length,
  buildings: buildings.length,
  minH: Math.min(...heights),
  maxH: Math.max(...heights),
});
