import { BRIDGE_CONFIG, PIER_CONFIG, RIVER_POINTS, ROADS, TERRAIN_GRID } from './data/tiandongMapData';

export const WATER_LEVEL = 0.0;
export const RIVER_HALF_WIDTH = 25;

export const BRIDGE_BOUNDS = BRIDGE_CONFIG;
export const PIER_BOUNDS = PIER_CONFIG;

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

  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

export function getBridgeHeight(x: number, z: number): number | null {
  const b = BRIDGE_BOUNDS;
  if (Math.abs(x - b.centerX) <= b.halfWidth && z >= b.minZ && z <= b.maxZ) {
    const northH = sampleTerrainHeight(b.centerX, b.minZ) + 0.45;
    const southH = sampleTerrainHeight(b.centerX, b.maxZ) + 0.45;
    const deckY = Math.max(b.deckY, Math.max(northH, southH) + 2.2);
    if (z < b.deckStartZ) {
      const t = (z - b.minZ) / (b.deckStartZ - b.minZ);
      return northH + (deckY - northH) * t;
    }
    if (z > b.deckEndZ) {
      const t = (b.maxZ - z) / (b.maxZ - b.deckEndZ);
      return southH + (deckY - southH) * t;
    }
    return deckY;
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
  return sampleTerrainHeight(x, z) + 0.35;
}

export function sampleTerrainSlopePitch(x: number, z: number, yaw: number): number {
  const step = 2.0;
  const fx = Math.sin(yaw) * step;
  const fz = Math.cos(yaw) * step;
  const hFront = getGroundHeight(x + fx, z + fz);
  const hBack = getGroundHeight(x - fx, z - fz);
  const slope = Math.atan2(hFront - hBack, step * 2);
  return Math.max(-0.26, Math.min(0.26, -slope));
}

export function isInRiverWater(x: number, z: number): boolean {
  if (getBridgeHeight(x, z) !== null) return false;
  if (isOnPier(x, z)) return false;
  return distToPolyline(x, z, RIVER_POINTS) < RIVER_HALF_WIDTH && sampleTerrainHeight(x, z) < WATER_LEVEL + 0.25;
}

export function findNearestRoadName(x: number, z: number, maxDist = 22): string | null {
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
