import type { CatchItem, DeliveryMission, FishingUiState, LandmarkDef } from './types';
import { FISH_POOL } from './types';
import { LANDMARKS } from './world';

const CARGO_NAMES = ['桂七香芒礼盒', '台农1号鲜果筐', '金煌大芒急单', '平马冰镇芒果汁'];

export function createRandomDelivery(): DeliveryMission {
  const origin = LANDMARKS.find((l) => l.hasDeliveryPickup) ?? LANDMARKS[0];
  const dropoffs = LANDMARKS.filter((l) => l.hasDeliveryDropoff && l.id !== origin.id);
  const target = dropoffs[Math.floor(Math.random() * dropoffs.length)];
  const cargoName = CARGO_NAMES[Math.floor(Math.random() * CARGO_NAMES.length)];
  const dist = Math.hypot(target.x - origin.x, target.z - origin.z);
  const reward = Math.round(75 + dist * 0.28);
  const maxTime = Math.round(45 + dist * 0.14);
  return {
    cargoName,
    targetId: target.id,
    targetName: target.shortName,
    targetX: target.x,
    targetZ: target.z,
    timeRemaining: maxTime,
    maxTime,
    reward,
  };
}

export function findNearestLandmark(x: number, z: number): { landmark: LandmarkDef; dist: number } | null {
  let best: LandmarkDef | null = null;
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  if (!best) return null;
  return { landmark: best, dist: bestDist };
}

export function rollFishingCatch(hitSweetSpot: boolean): CatchItem {
  const r = Math.random();
  if (!hitSweetSpot) {
    return FISH_POOL[r < 0.5 ? 2 : 3]; // Funny consolation items
  }
  if (r < 0.14) return FISH_POOL[4]; // Legend Youjiang Fish King
  if (r < 0.44) return FISH_POOL[1]; // Big Carp
  if (r < 0.85) return FISH_POOL[0]; // Crucian
  return FISH_POOL[2]; // Floating Golden Mango
}

export class FishingMiniGame {
  state: FishingUiState = {
    phase: 'waiting',
    cursorPos: 0.5,
    targetStart: 0.36,
    targetEnd: 0.64,
    message: '看准金色鱼口区，点击「收竿」或按空格！',
  };
  private dir = 1;
  private waitTimer = 0;

  start(): void {
    this.dir = 1;
    this.waitTimer = 0.55;
    const width = 0.22 + Math.random() * 0.08;
    const start = 0.22 + Math.random() * (0.56 - width);
    this.state = {
      phase: 'waiting',
      cursorPos: 0.1,
      targetStart: start,
      targetEnd: start + width,
      message: '抛竿入右江……等鱼咬钩！',
    };
  }

  update(dt: number): void {
    if (this.state.phase === 'waiting') {
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        this.state.phase = 'active';
        this.state.message = '鱼咬钩啦！指针进金色区间快收竿！';
      }
      return;
    }
    if (this.state.phase === 'active') {
      this.state.cursorPos += this.dir * dt * 1.15;
      if (this.state.cursorPos >= 1) {
        this.state.cursorPos = 1;
        this.dir = -1;
      } else if (this.state.cursorPos <= 0) {
        this.state.cursorPos = 0;
        this.dir = 1;
      }
    }
  }

  reel(): CatchItem | null {
    if (this.state.phase === 'waiting') {
      this.state.message = '还没咬钩呢，再等半秒！';
      return null;
    }
    if (this.state.phase !== 'active') return null;
    const hit = this.state.cursorPos >= this.state.targetStart && this.state.cursorPos <= this.state.targetEnd;
    const caught = rollFishingCatch(hit);
    this.state.phase = 'result';
    this.state.lastCatch = caught;
    this.state.message = hit
      ? `漂亮！钓到【${caught.name}】+¥${caught.reward}`
      : `偏了一点点，捞起【${caught.name}】+¥${caught.reward}`;
    return caught;
  }
}
