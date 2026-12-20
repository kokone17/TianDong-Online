import type { SaveData, VehicleType } from './types';

const SAVE_KEY = 'tiandong_online_save_v1';

const DEFAULT_SAVE: SaveData = {
  coins: 60,
  unlockedVehicles: ['ebike'],
  visitedLandmarks: [],
  deliveriesCompleted: 0,
  fishCaught: 0,
  wipeouts: 0,
  bestWheelieSeconds: 0,
};

function isValidVehicle(value: unknown): value is VehicleType {
  return value === 'ebike' || value === 'trike' || value === 'buffalo';
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, unlockedVehicles: [...DEFAULT_SAVE.unlockedVehicles], visitedLandmarks: [] };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlocked: VehicleType[] = Array.isArray(parsed.unlockedVehicles)
      ? parsed.unlockedVehicles.filter(isValidVehicle)
      : ['ebike'];
    if (!unlocked.includes('ebike')) unlocked.unshift('ebike');

    const visited = Array.isArray(parsed.visitedLandmarks)
      ? parsed.visitedLandmarks.filter((v): v is string => typeof v === 'string')
      : [];

    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : DEFAULT_SAVE.coins,
      unlockedVehicles: Array.from(new Set<VehicleType>(unlocked)),
      visitedLandmarks: Array.from(new Set<string>(visited)),
      deliveriesCompleted: typeof parsed.deliveriesCompleted === 'number' && Number.isFinite(parsed.deliveriesCompleted) ? Math.max(0, Math.floor(parsed.deliveriesCompleted)) : 0,
      fishCaught: typeof parsed.fishCaught === 'number' && Number.isFinite(parsed.fishCaught) ? Math.max(0, Math.floor(parsed.fishCaught)) : 0,
      wipeouts: typeof parsed.wipeouts === 'number' && Number.isFinite(parsed.wipeouts) ? Math.max(0, Math.floor(parsed.wipeouts)) : 0,
      bestWheelieSeconds: typeof parsed.bestWheelieSeconds === 'number' && Number.isFinite(parsed.bestWheelieSeconds) ? Math.max(0, parsed.bestWheelieSeconds) : 0,
    };
  } catch {
    return { ...DEFAULT_SAVE, unlockedVehicles: [...DEFAULT_SAVE.unlockedVehicles], visitedLandmarks: [] };
  }
}

export function saveGameData(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
