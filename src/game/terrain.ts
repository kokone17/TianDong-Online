import { RIVER_POINTS, ROADS, TERRAIN_GRID } from './data/tiandongMapData';

export const WATER_LEVEL = -1.55;
export const RIVER_HALF_WIDTH = 17.5;

// 金芒大道右江大桥 (crosses real Youjiang River right north of G80 广昆高速 · 田东收费站)
export const BRIDGE_BOUNDS = {
  centerX: 169,
  halfWidth: 8.5,
  minZ: 378,
  maxZ: 438,
  deckStartZ: 392,
  deckEndZ: 426,
  deckY: 2.8,
} as const;

// 右江平马码头 (real SW river bend near 庆平路 / 县医院)
export const PIER_BOUNDS = {
  minX: -160,
  maxX: -128,
  minZ: 169,
  maxZ: 183,
  deckY: 0.55,
} as const;

export function distToSegmentSq(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return (px - x1) ** 2 + (pz - z1) ** 2;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return (px - (x1 + t * dx)) ** 2 + (pz - (z1 + t * dz)) ** 2;
}

export function distToPolyline(px: number, pz: number, pts: [number, number][]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegmentSq(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function sampleTerrainHeight(x: number, z: number): number {
  const { cols, rows, minX, maxX, minZ, maxZ, heights } = TERRAIN_GRID;
  const u = Math.max(0, Math.min(1, (x - minX) / (maxX - minX)));
  const v = Math.max(0, Math.min(1, (z - minZ) / (maxZ - minZ)));
  const fx = u * (cols - 1);
  const fz = v * (rows - 1);
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(cols - 1, x0 + 1);
  const z1 = Math.min(rows - 1, z0 + 1);
  const tx = fx - x0;
  const tz = fz - z0;

  const h00 = heights[z0 * cols + x0];
  const h10 = heights[z0 * cols + x1];
  const h01 = heights[z1 * cols + x0];
  const h11 = heights[z1 * cols + x1];

  const h0 = h00 * (1 - tx) + h10 * tx;
  const h1 = h01 * (1 - tx) + h11 * tx;
  return h0 * (1 - tz) + h1 * tz;
}

export function getBridgeHeight(x: number, z: number): number | null {
  const b = BRIDGE_BOUNDS;
  if (Math.abs(x - b.centerX) <= b.halfWidth && z >= b.minZ && z <= b.maxZ) {
    if (z < b.deckStartZ) {
      const t = (z - b.minZ) / (b.deckStartZ - b.minZ);
      return t * b.deckY;
    }
    if (z > b.deckEndZ) {
      const t = (b.maxZ - z) / (b.maxZ - b.deckEndZ);
      return t * b.deckY;
    }
    return b.deckY;
  }
  return null;
}

export function isOnPier(x: number, z: number): boolean {
  return (
    x >= PIER_BOUNDS.minX &&
    x <= PIER_BOUNDS.maxX &&
    z >= PIER_BOUNDS.minZ &&
    z <= PIER_BOUNDS.maxZ
  );
}

export function getGroundHeight(x: number, z: number): number {
  const bridgeH = getBridgeHeight(x, z);
  if (bridgeH !== null) return bridgeH;
  if (isOnPier(x, z)) return PIER_BOUNDS.deckY;
  return sampleTerrainHeight(x, z);
}

export function isInRiverWater(x: number, z: number): boolean {
  if (getBridgeHeight(x, z) !== null) return false;
  if (isOnPier(x, z)) return false;
  return distToPolyline(x, z, RIVER_POINTS) < RIVER_HALF_WIDTH;
}

export function findNearestRoadName(x: number, z: number, maxDist = 18): string | null {
  let bestDist = maxDist;
  let bestName: string | null = null;
  for (const road of ROADS) {
    if (road.name === '街区道路') continue;
    const d = distToPolyline(x, z, road.points);
    if (d < bestDist) {
      bestDist = d;
      bestName = road.name;
    }
  }
  return bestName;
}
