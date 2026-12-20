import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCRATCH = 'C:/Users/ZnCu/.gemini/antigravity/brain/cd0945fe-f199-430e-89d3-7319f640b7db/scratch';

// Enlarged ~1:4.2 real-world scale (~3x area vs earlier 1:7 MVP)
const ORIGIN_LAT = 23.606;
const ORIGIN_LON = 107.1245;
const SCALE_X = 24280;
const SCALE_Z = 26460;

function round1(v) {
  return Math.round(v * 10) / 10;
}

function proj(lat, lon) {
  return [
    round1((lon - ORIGIN_LON) * SCALE_X),
    round1(-(lat - ORIGIN_LAT) * SCALE_Z),
  ];
}

function loadJson(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

const osmMain = loadJson(path.join(SCRATCH, 'osm_tiandong.json'));
const osmSouth = loadJson(path.join(SCRATCH, 'osm_south.json'));
const dem = loadJson(path.join(SCRATCH, 'dem_tiandong.json'));

const nodeMap = new Map();
const wayMap = new Map();
for (const src of [osmMain, osmSouth]) {
  for (const el of src.elements) {
    if (el.type === 'node') nodeMap.set(el.id, el);
    else if (el.type === 'way') wayMap.set(el.id, el);
  }
}

// Projected hero landmark coordinates (single source of truth)
const LANDMARK_POSITIONS = {
  center_plaza: proj(23.59742, 107.12679),     // 中心广场
  gov: proj(23.59947, 107.12126),              // 田东县人民政府
  lawn_park: proj(23.59448, 107.12623),        // 草坪公园
  commercial_hub: proj(23.6025, 107.1242),     // 田东商都·百通世界·金穗市场中心
  shangdu: proj(23.60217, 107.12423),          // 田东商都
  baitong: proj(23.60191, 107.12616),          // 百通世界
  jinsui_market: proj(23.6048, 107.12286),     // 金穗市场
  jingzheng_academy: proj(23.60233, 107.11501),// 经正书院
  nanhua_park: proj(23.60261, 107.11718),      // 南华公园
  tiandong_high: proj(23.60519, 107.11512),    // 田东高级中学
  tiandong_hospital: proj(23.59499, 107.12097),// 田东县人民医院
  pingma_pier: [-238, 293],                    // 右江平马码头（SW河弯）
  bus_station: proj(23.61864, 107.1256),       // 田东汽车客运站
  bbq_city: proj(23.62082, 107.12609),         // 烧烤城
  old_station: proj(23.6295, 107.12525),       // 田东旧火车站（仅留建筑，不铺铁轨）
  tiandong_north: [344, -955],                 // 田东北站（金芒大道北端，简洁周边）
  g80_toll: proj(23.57823, 107.1366),          // G80 广昆高速·田东收费站（最南边界）
  maanshan: proj(23.60697, 107.14162),         // 马鞍山（仅保留自然山体，不建亭）
};

const MAP_MIN_X = -460;
const MAP_MAX_X = 540;
const MAP_MIN_Z = -1040;
const MAP_MAX_Z = 795;

// Excluded districts per user requirements (英雄公园, 油矿生活区, 石化园区, 马鞍山坡面)
const EXCLUDE_CIRCLES = [
  { x: proj(23.60542, 107.11222)[0], z: proj(23.60542, 107.11222)[1], r: 52 }, // 英雄公园
  { x: proj(23.60891, 107.12265)[0], z: proj(23.60891, 107.12265)[1], r: 52 }, // 油矿生活区
  { x: proj(23.61349, 107.12478)[0], z: proj(23.61349, 107.12478)[1], r: 46 }, // 采油厂生活区
  { x: proj(23.61241, 107.11757)[0], z: proj(23.61241, 107.11757)[1], r: 46 }, // 石油二公司
  { x: proj(23.62402, 107.11598)[0], z: proj(23.62402, 107.11598)[1], r: 95 }, // 石化工业园
  { x: LANDMARK_POSITIONS.maanshan[0], z: LANDMARK_POSITIONS.maanshan[1], r: 105 }, // 马鞍山
];

const LANDMARK_CLEAR = [
  { p: LANDMARK_POSITIONS.center_plaza, r: 44 },
  { p: LANDMARK_POSITIONS.gov, r: 34 },
  { p: LANDMARK_POSITIONS.lawn_park, r: 36 },
  { p: LANDMARK_POSITIONS.shangdu, r: 30 },
  { p: LANDMARK_POSITIONS.baitong, r: 28 },
  { p: LANDMARK_POSITIONS.jinsui_market, r: 30 },
  { p: LANDMARK_POSITIONS.jingzheng_academy, r: 38 },
  { p: LANDMARK_POSITIONS.nanhua_park, r: 30 },
  { p: LANDMARK_POSITIONS.tiandong_high, r: 44 },
  { p: LANDMARK_POSITIONS.tiandong_hospital, r: 38 },
  { p: LANDMARK_POSITIONS.pingma_pier, r: 28 },
  { p: LANDMARK_POSITIONS.bus_station, r: 34 },
  { p: LANDMARK_POSITIONS.bbq_city, r: 36 },
  { p: LANDMARK_POSITIONS.old_station, r: 44 },
  { p: LANDMARK_POSITIONS.tiandong_north, r: 105 },
  { p: LANDMARK_POSITIONS.g80_toll, r: 48 },
];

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

// Resample polyline to uniform max segment length so ribbons follow hills smoothly with zero poke-through
function resamplePolyline(pts, maxStep = 9) {
  if (pts.length < 2) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 1.2) continue;
    const steps = Math.max(1, Math.ceil(len / maxStep));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      out.push([round1(x1 + (x2 - x1) * t), round1(z1 + (z2 - z1) * t)]);
    }
  }
  return out;
}

// Simplify noisy closely-spaced OSM points before resampling
function cleanPolyline(pts, minDist = 6) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1];
    if (Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]) >= minDist) {
      out.push(pts[i]);
    }
  }
  const last = pts[pts.length - 1];
  const prev = out[out.length - 1];
  if (Math.hypot(last[0] - prev[0], last[1] - prev[1]) >= 2) {
    out.push(last);
  }
  return out;
}

// ── 1. Extract Real Youjiang River Centerline ────────────────────────
const riverRaw = [];
for (const w of wayMap.values()) {
  if (w.tags && w.tags.waterway === 'river' && w.tags.name === '右江') {
    for (const id of w.nodes) {
      const n = nodeMap.get(id);
      if (!n) continue;
      if (n.lat >= 23.578 && n.lat <= 23.602 && n.lon >= 107.103 && n.lon <= 107.152) {
        riverRaw.push(proj(n.lat, n.lon));
      }
    }
    break;
  }
}
const RIVER_POINTS = resamplePolyline(cleanPolyline(riverRaw, 18), 26);
if (RIVER_POINTS.length > 0) {
  const first = RIVER_POINTS[0];
  const last = RIVER_POINTS[RIVER_POINTS.length - 1];
  if (first[0] > MAP_MIN_X - 70) RIVER_POINTS.unshift([MAP_MIN_X - 70, first[1] + 25]);
  if (last[0] < MAP_MAX_X + 90) RIVER_POINTS.push([MAP_MAX_X + 90, last[1] + 6]);
}

// ── 2. Extract Clean, Deduplicated OSM Roads (NO railway!) ───────────
const TIER_RANK = { trunk: 5, primary: 4, secondary: 3, tertiary: 2, residential: 1 };
const TIER_WIDTH = { trunk: 15, primary: 13, secondary: 10.5, tertiary: 8, residential: 6.2 };
const ALLOW_TIERS = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'residential']);

// Clean continuous spine for 金芒大道 → 田东北站 (replaces fragmented dual-carriageway OSM bits)
const JINMANG_SPINE = {
  name: '金芒大道',
  tier: 'primary',
  width: 14,
  points: resamplePolyline(
    [
      LANDMARK_POSITIONS.g80_toll,
      [285, 680],
      [274, 590],
      [256, 480],
      [246, 350],
      [248, 220],
      [272, 95],
      [312, -65],
      [345, -230],
      [356, -440],
      [356, -660],
      [348, -820],
      [344, -918],
    ],
    10,
  ),
};

const rawCandidates = [];
for (const w of wayMap.values()) {
  if (!w.tags || !w.tags.highway) continue;
  const hw = w.tags.highway;
  if (!ALLOW_TIERS.has(hw)) continue;
  const name = (w.tags.name || '').trim();
  if (hw === 'residential' && !name) continue;
  if (name.includes('石油') || name.includes('油矿')) continue;
  // Skip OSM 金芒大道 / 北站大道 fragments because JINMANG_SPINE provides one clean, non-overlapping avenue
  if (name.includes('金芒') || name.includes('北站大道')) continue;

  const pts = [];
  for (const id of w.nodes) {
    const n = nodeMap.get(id);
    if (!n) continue;
    const [x, z] = proj(n.lat, n.lon);
    if (x >= MAP_MIN_X - 20 && x <= MAP_MAX_X + 20 && z >= -680 && z <= 730) {
      pts.push([x, z]);
    }
  }
  const cleaned = cleanPolyline(pts, 7);
  if (cleaned.length < 2) continue;

  let len = 0;
  for (let i = 0; i < cleaned.length - 1; i++) {
    len += Math.hypot(cleaned[i + 1][0] - cleaned[i][0], cleaned[i + 1][1] - cleaned[i][1]);
  }
  if (!name && len < 60) continue;
  if (len < 28) continue;

  // Keep roads inside core urban area (skip far-north/east rural stubs)
  const mid = cleaned[Math.floor(cleaned.length / 2)];
  if (mid[1] < -665) continue;
  if (mid[1] > 730) continue;
  // Skip any road fragment that runs straight through Youjiang River without bridge
  if (distToPoly(mid[0], mid[1], RIVER_POINTS) < 22) continue;

  rawCandidates.push({
    name: name || '街区道路',
    tier: hw,
    rank: TIER_RANK[hw],
    width: TIER_WIDTH[hw],
    points: cleaned,
    len,
  });
}

// Sort highest tier & longest first so deduplication keeps the primary clean centerline
rawCandidates.sort((a, b) => b.rank - a.rank || b.len - a.len);

const roads = [
  JINMANG_SPINE,
  {
    name: 'G80 广昆高速',
    tier: 'trunk',
    width: 18,
    points: resamplePolyline(
      [
        [MAP_MIN_X + 10, 768],
        [60, 766],
        [LANDMARK_POSITIONS.g80_toll[0], 766],
        [MAP_MAX_X - 10, 766],
      ],
      14,
    ),
  },
  {
    name: '站前连接路',
    tier: 'secondary',
    width: 10.5,
    points: resamplePolyline(
      [
        [LANDMARK_POSITIONS.old_station[0], LANDMARK_POSITIONS.old_station[1] + 22],
        [170, LANDMARK_POSITIONS.old_station[1] + 18],
        [356, LANDMARK_POSITIONS.old_station[1] + 12],
      ],
      10,
    ),
  },
  {
    name: '滨江路（码头支线）',
    tier: 'tertiary',
    width: 8,
    points: resamplePolyline(
      [
        [LANDMARK_POSITIONS.tiandong_hospital[0] + 14, LANDMARK_POSITIONS.tiandong_hospital[1] + 2],
        [-152, 295],
        [-224, 293],
      ],
      9,
    ),
  },
];

// Deduplicate overlapping dual-carriageway OSM ways (e.g., split eastbound/westbound lanes < 16m apart)
function isOverlappingExisting(pts) {
  const samples = [
    pts[0],
    pts[Math.floor(pts.length * 0.33)],
    pts[Math.floor(pts.length * 0.66)],
    pts[pts.length - 1],
  ];
  for (const ex of roads) {
    let closeCount = 0;
    for (const s of samples) {
      if (distToPoly(s[0], s[1], ex.points) < 15.5) closeCount++;
    }
    if (closeCount >= 3) return true;
  }
  return false;
}

for (const cand of rawCandidates) {
  if (isOverlappingExisting(cand.points)) continue;
  roads.push({
    name: cand.name,
    tier: cand.tier,
    width: cand.width,
    points: resamplePolyline(cand.points, 9),
  });
}

// Sort lowest tier first -> highest tier last so major avenues cleanly sit above minor side streets
roads.sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);

// ── 3. Build Real Undulating DEM Terrain Grid (52 × 68, NOT flat!) ───
const GRID_COLS = 52;
const GRID_ROWS = 68;
const WATER_REF_DEM = 103.0; // Real meters corresponding to Y = 0 river water level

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
  const h00 = rowsData[z0][x0] ?? 115;
  const h10 = rowsData[z0][x1] ?? 115;
  const h01 = rowsData[z1][x0] ?? 115;
  const h11 = rowsData[z1][x1] ?? 115;
  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

let heights = new Float32Array(GRID_COLS * GRID_ROWS);
for (let r = 0; r < GRID_ROWS; r++) {
  const z = MAP_MIN_Z + (MAP_MAX_Z - MAP_MIN_Z) * (r / (GRID_ROWS - 1));
  const lat = ORIGIN_LAT - z / SCALE_Z;
  for (let c = 0; c < GRID_COLS; c++) {
    const x = MAP_MIN_X + (MAP_MAX_X - MAP_MIN_X) * (c / (GRID_COLS - 1));
    const lon = ORIGIN_LON + x / SCALE_X;

    let h = 4.5;
    if (z > -720) {
      const clampedLat = Math.max(23.574, Math.min(23.635, lat));
      const clampedLon = Math.max(107.105, Math.min(107.147, lon));
      const raw = sampleRawDem(clampedLat, clampedLon);
      const diff = raw - WATER_REF_DEM;
      // Preserve real county-town rolling hills (~4m..16m) AND dramatic 马鞍山 (~35m..48m)!
      if (diff <= 0) {
        h = Math.max(0.6, 1.0 + diff * 0.15);
      } else if (diff <= 27) {
        h = 1.0 + diff * 0.62;
      } else {
        h = 1.0 + 27 * 0.62 + Math.min(34, (diff - 27) * 0.72);
      }
    } else {
      // Gentle rolling rise along northern 金芒大道 toward 田东北站
      const t = Math.min(1, (-720 - z) / 280);
      h = 9.5 + Math.sin(x * 0.012) * 1.4 - t * 1.8;
    }

    // Accentuate eastern 马鞍山 natural mountain silhouette (no pavilion)
    const dMa = Math.hypot(x - LANDMARK_POSITIONS.maanshan[0], z - LANDMARK_POSITIONS.maanshan[1]);
    if (dMa < 120) {
      const t = 1 - dMa / 120;
      h = Math.max(h, 8 + t * t * 34);
    }

    heights[r * GRID_COLS + c] = h;
  }
}

// 2-pass gentle 3x3 Gaussian blur so rolling urban hills are smooth and fun to ride on e-bikes
for (let pass = 0; pass < 2; pass++) {
  const next = new Float32Array(heights.length);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      let sum = 0;
      let wSum = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = Math.max(0, Math.min(GRID_ROWS - 1, r + dr));
          const cc = Math.max(0, Math.min(GRID_COLS - 1, c + dc));
          const w = dr === 0 && dc === 0 ? 4 : dr === 0 || dc === 0 ? 2 : 1;
          sum += heights[rr * GRID_COLS + cc] * w;
          wSum += w;
        }
      }
      next[r * GRID_COLS + c] = sum / wSum;
    }
  }
  heights = next;
}

// Carve Youjiang River channel smoothly below WATER_LEVEL = 0.0
for (let r = 0; r < GRID_ROWS; r++) {
  const z = MAP_MIN_Z + (MAP_MAX_Z - MAP_MIN_Z) * (r / (GRID_ROWS - 1));
  for (let c = 0; c < GRID_COLS; c++) {
    const x = MAP_MIN_X + (MAP_MAX_X - MAP_MIN_X) * (c / (GRID_COLS - 1));
    const dRiver = distToPoly(x, z, RIVER_POINTS);
    if (dRiver < 48) {
      const cur = heights[r * GRID_COLS + c];
      if (dRiver < 24) {
        heights[r * GRID_COLS + c] = -2.8;
      } else {
        const t = (dRiver - 24) / 24;
        const smooth = t * t * (3 - 2 * t);
        heights[r * GRID_COLS + c] = -2.8 * (1 - smooth) + cur * smooth;
      }
    }
  }
}

const heightsOut = Array.from(heights, (v) => round1(v));

function sampleGrid(x, z) {
  const u = Math.max(0, Math.min(1, (x - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X)));
  const v = Math.max(0, Math.min(1, (z - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z)));
  const fx = u * (GRID_COLS - 1);
  const fz = v * (GRID_ROWS - 1);
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(GRID_COLS - 1, x0 + 1);
  const z1 = Math.min(GRID_ROWS - 1, z0 + 1);
  const tx = fx - x0;
  const tz = fz - z0;
  const h00 = heightsOut[z0 * GRID_COLS + x0];
  const h10 = heightsOut[z0 * GRID_COLS + x1];
  const h01 = heightsOut[z1 * GRID_COLS + x0];
  const h11 = heightsOut[z1 * GRID_COLS + x1];
  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

// ── 4. Generate Street-Aligned Multi-Style Urban Buildings (0 Road Overlap!) ─
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rng = seededRandom(20261221);

const SHOP_NAMES = [
  '黄记卷筒粉', '庆平老友粉', '桂西酸嘢', '桂七鲜芒行', '平马百货',
  '田东茶楼', '电驴专卖', '平马大药房', '五金机电', '老街理发',
  '芒果干特产', '东宁宾馆', '金芒数码', '生榨米粉', '平马便利',
  '壮乡牛杂', '田东鞋城', '鲜果批发',
];

const buildings = [];

function canPlaceBuilding(bx, bz, bw, bd) {
  // Keep inside urban core (leave 金芒大道 north corridor & 田东北站 clean/open)
  if (bx < -360 || bx > 380 || bz < -640 || bz > 560) return false;
  // Don't place on steep Ma'anshan mountain slopes (>20m) or inside river valley (<2m)
  const bhGround = sampleGrid(bx, bz);
  if (bhGround < 2.2 || bhGround > 21) return false;
  // Exclude Youjiang River corridor generously
  if (distToPoly(bx, bz, RIVER_POINTS) < 46) return false;
  // Exclude user-skipped zones
  for (const ex of EXCLUDE_CIRCLES) {
    if (Math.hypot(bx - ex.x, bz - ex.z) < ex.r) return false;
  }
  // Exclude landmark hero zones
  for (const lm of LANDMARK_CLEAR) {
    if (Math.hypot(bx - lm.p[0], bz - lm.p[1]) < lm.r + Math.max(bw, bd) * 0.5) return false;
  }
  // Strict zero-clip clearance from EVERY road!
  const halfDiag = Math.hypot(bw, bd) * 0.52;
  for (const r of roads) {
    if (distToPoly(bx, bz, r.points) < r.width * 0.5 + halfDiag + 4.5) return false;
  }
  // Clean spacing between adjacent buildings
  for (const ob of buildings) {
    const minSep = Math.max(bw, bd) * 0.52 + Math.max(ob[2], ob[4]) * 0.52 + 3.2;
    if (Math.hypot(bx - ob[0], bz - ob[1]) < minSep) return false;
  }
  return true;
}

for (const road of roads) {
  if (road.tier === 'trunk') continue;
  const isJinmang = road.name.includes('金芒');
  const step = road.tier === 'primary' ? 24 : road.tier === 'secondary' ? 22 : 24;

  // Walk cumulative distance along resampled road
  let accum = 0;
  let nextSample = 12;
  for (let i = 0; i < road.points.length - 1; i++) {
    const [x1, z1] = road.points[i];
    const [x2, z2] = road.points[i + 1];
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    if (segLen < 0.5) continue;
    const ux = (x2 - x1) / segLen;
    const uz = (z2 - z1) / segLen;
    const nx = -uz;
    const nz = ux;
    const yaw = Math.atan2(ux, uz);

    while (accum + segLen >= nextSample) {
      const localD = nextSample - accum;
      const px = x1 + ux * localD;
      const pz = z1 + uz * localD;
      nextSample += step;

      if (isJinmang && (pz < -240 || pz > 420)) continue;

      for (const side of [-1, 1]) {
        // Choose realistic Guangxi architectural style by district
        const distCenter = Math.hypot(px - LANDMARK_POSITIONS.center_plaza[0], pz - LANDMARK_POSITIONS.center_plaza[1]);
        const isOldTown =
          road.name.includes('庆平') ||
          road.name.includes('人民') ||
          road.name.includes('广场') ||
          road.name.includes('南华') ||
          px < -90;
        const isNewDistrict =
          road.name.includes('东宁') ||
          road.name.includes('金芒') ||
          road.name.includes('恩隆') ||
          px > 120;

        let style = 1; // 0=骑楼, 1=桂西铁皮坡顶自建民居, 2=现代县城商住高层
        if (isOldTown) style = rng() < 0.58 ? 0 : 1;
        else if (isNewDistrict) style = rng() < 0.6 ? 2 : 1;
        else if (distCenter < 170) style = rng() < 0.45 ? 0 : rng() < 0.7 ? 2 : 1;
        else style = rng() < 0.65 ? 1 : 2;

        const bw = style === 2 ? 12 + rng() * 6 : style === 0 ? 10 + rng() * 5 : 8.5 + rng() * 4.5;
        const bd = style === 2 ? 11 + rng() * 4.5 : 8.5 + rng() * 3.8;
        const bh =
          style === 2
            ? 16 + rng() * 14
            : style === 0
              ? 8.5 + rng() * 4.5
              : 9 + rng() * 7.5;

        const halfDiag = Math.hypot(bw, bd) * 0.52;
        const offset = road.width * 0.5 + halfDiag + 5.2;
        const bx = round1(px + nx * side * offset);
        const bz = round1(pz + nz * side * offset);

        if (!canPlaceBuilding(bx, bz, bw, bd)) continue;

        const labelIdx = Math.floor(rng() * SHOP_NAMES.length);
        const colorIdx = Math.floor(rng() * 6);
        buildings.push([
          bx,
          bz,
          round1(bw),
          round1(bh),
          round1(bd),
          Math.round((side > 0 ? yaw + Math.PI / 2 : yaw - Math.PI / 2) * 100) / 100,
          style,
          labelIdx,
          colorIdx,
        ]);
        if (buildings.length >= 265) break;
      }
      if (buildings.length >= 265) break;
    }
    accum += segLen;
    if (buildings.length >= 265) break;
  }
  if (buildings.length >= 265) break;
}

// Compute exact river crossing Z for 金芒大道右江大桥 along JINMANG_SPINE
const bridgeCenterX = 282;
const bridgeZMin = 638;
const bridgeZMax = 724;

const outPath = path.join(ROOT, 'src', 'game', 'data', 'tiandongMapData.ts');
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const content = `// Auto-generated by scripts/generate-tiandong-map.mjs from real OpenStreetMap + Open-Meteo DEM data.
// Scale: ~1:4.2 (~1000m E-W x ~1835m N-S playable rolling terrain). No railway tracks per user spec.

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

export const LANDMARK_POSITIONS = ${JSON.stringify(LANDMARK_POSITIONS)} as const;

export const BRIDGE_CONFIG = {
  centerX: ${bridgeCenterX},
  halfWidth: 10.5,
  minZ: ${bridgeZMin},
  maxZ: ${bridgeZMax},
  deckStartZ: ${bridgeZMin + 18},
  deckEndZ: ${bridgeZMax - 18},
  deckY: 6.2,
} as const;

export const PIER_CONFIG = {
  minX: -268,
  maxX: -214,
  minZ: 284,
  maxZ: 302,
  deckY: 1.4,
} as const;

export const SHOP_LABELS = ${JSON.stringify(SHOP_NAMES)} as const;

export const RIVER_POINTS: [number, number][] = ${JSON.stringify(RIVER_POINTS)};

export const ROADS: RoadSegmentData[] = ${JSON.stringify(roads)};

export const TERRAIN_GRID: TerrainGridData = ${JSON.stringify({
  cols: GRID_COLS,
  rows: GRID_ROWS,
  minX: MAP_MIN_X,
  maxX: MAP_MAX_X,
  minZ: MAP_MIN_Z,
  maxZ: MAP_MAX_Z,
  heights: heightsOut,
})};

// Tuple: [x, z, width, height, depth, yawRad, style(0=骑楼,1=桂西坡顶自建房,2=现代高层), labelIdx, colorIdx]
export const URBAN_BUILDINGS: [number, number, number, number, number, number, number, number, number][] = ${JSON.stringify(buildings)};
`;

fs.writeFileSync(outPath, content, 'utf8');

console.log({
  outPath,
  sizeKB: (Buffer.byteLength(content, 'utf8') / 1024).toFixed(1),
  roads: roads.length,
  riverPts: RIVER_POINTS.length,
  buildings: buildings.length,
  minH: Math.min(...heightsOut),
  maxH: Math.max(...heightsOut),
  landmarkHeights: {
    center_plaza: round1(sampleGrid(...LANDMARK_POSITIONS.center_plaza)),
    gov: round1(sampleGrid(...LANDMARK_POSITIONS.gov)),
    shangdu: round1(sampleGrid(...LANDMARK_POSITIONS.shangdu)),
    jingzheng: round1(sampleGrid(...LANDMARK_POSITIONS.jingzheng_academy)),
    hospital: round1(sampleGrid(...LANDMARK_POSITIONS.tiandong_hospital)),
    bbq_city: round1(sampleGrid(...LANDMARK_POSITIONS.bbq_city)),
    old_station: round1(sampleGrid(...LANDMARK_POSITIONS.old_station)),
    maanshan: round1(sampleGrid(...LANDMARK_POSITIONS.maanshan)),
  },
});
