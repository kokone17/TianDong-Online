import * as THREE from 'three';
import type { ActiveBuffs, ColliderBox, InputState, VehicleType } from './types';
import {
  createBuffaloMesh,
  createEbikeMesh,
  createPlayerMesh,
  createTrikeMesh,
  type PlayerRig,
  type VehicleRig,
} from './models';
import { getGroundHeight, HOSPITAL_RESPAWN, isInRiverWater, LANDMARK_POSITIONS, MAP_BOUNDS, SPAWN_POINT } from './world';
import { sampleTerrainSlopePitch, WATER_LEVEL } from './terrain';

export interface PlayerCallbacks {
  onWipeout: (reason: string) => void;
  onRespawn: () => void;
  onWheelieStart: () => void;
  onWheelieRecord: (seconds: number) => void;
  onCollisionBump: (intensity: number) => void;
}

const VEHICLE_STATS: Record<
  VehicleType,
  { maxSpeed: number; accel: number; turnRate: number; brake: number; radius: number }
> = {
  ebike: { maxSpeed: 23.5, accel: 19.5, turnRate: 2.3, brake: 30, radius: 0.9 },
  trike: { maxSpeed: 17.5, accel: 12.8, turnRate: 1.6, brake: 22, radius: 1.25 },
  buffalo: { maxSpeed: 11.5, accel: 9.0, turnRate: 1.95, brake: 18, radius: 1.15 },
};

export class PlayerController {
  readonly group = new THREE.Group();
  readonly playerRig: PlayerRig;
  readonly vehicles: Record<VehicleType, VehicleRig>;
  readonly vehiclePositions: Record<VehicleType, THREE.Vector3>;
  readonly vehicleYaws: Record<VehicleType, number>;

  position = new THREE.Vector3(SPAWN_POINT.x, getGroundHeight(SPAWN_POINT.x, SPAWN_POINT.z), SPAWN_POINT.z);
  velocityY = 0;
  yaw = Math.PI; // Face toward Mango Culture Plaza sculpture at spawn
  speed = 0;
  isGrounded = true;

  isRiding = false;
  currentVehicle: VehicleType = 'ebike';
  unlockedVehicles: VehicleType[] = ['ebike'];

  wheelieActive = false;
  wheelieSeconds = 0;
  wheelieDanger = 0; // 0..1
  private wheeliePitch = 0;
  private wheelieCooldown = 0;

  isWipedOut = false;
  wipeoutReason = '';
  wipeoutTimer = 0;
  private tumbleSpin = 0;
  private walkAnimPhase = 0;
  private readonly callbacks: PlayerCallbacks;

  constructor(scene: THREE.Scene, callbacks: PlayerCallbacks) {
    this.callbacks = callbacks;
    this.playerRig = createPlayerMesh();
    scene.add(this.playerRig.root);

    this.vehicles = {
      ebike: createEbikeMesh(),
      trike: createTrikeMesh(),
      buffalo: createBuffaloMesh(),
    };

    // Initial parked positions near 中心广场, 金穗市场, and 草坪公园
    const [jmx, jmz] = LANDMARK_POSITIONS.jinsui_market;
    const [lpx, lpz] = LANDMARK_POSITIONS.lawn_park;
    this.vehiclePositions = {
      ebike: new THREE.Vector3(SPAWN_POINT.x + 3.4, getGroundHeight(SPAWN_POINT.x + 3.4, SPAWN_POINT.z - 1.5), SPAWN_POINT.z - 1.5),
      trike: new THREE.Vector3(jmx + 10, getGroundHeight(jmx + 10, jmz + 10), jmz + 10),
      buffalo: new THREE.Vector3(lpx, getGroundHeight(lpx, lpz - 6), lpz - 6),
    };
    this.vehicleYaws = {
      ebike: Math.PI * 0.9,
      trike: Math.PI * 0.5,
      buffalo: Math.PI * 0.2,
    };

    (Object.keys(this.vehicles) as VehicleType[]).forEach((vt) => {
      const rig = this.vehicles[vt];
      rig.root.position.copy(this.vehiclePositions[vt]);
      rig.root.rotation.y = this.vehicleYaws[vt];
      scene.add(rig.root);
    });

    this.syncMeshes();
  }

  setUnlockedVehicles(list: VehicleType[]): void {
    this.unlockedVehicles = [...list];
    this.vehicles.trike.root.visible = list.includes('trike');
    this.vehicles.buffalo.root.visible = list.includes('buffalo');
    // Keep mango cargo trike visible at market as showcase even before unlock? Better: show as unlocked!
    this.vehicles.trike.root.visible = true;
    this.vehicles.buffalo.root.visible = list.includes('buffalo');
  }

  setCargoVisible(visible: boolean): void {
    if (this.vehicles.trike.cargoGroup) {
      this.vehicles.trike.cargoGroup.visible = visible;
    }
  }

  setNightLights(isNight: boolean, isSunset: boolean): void {
    const intensity = isNight ? 2.4 : isSunset ? 1.2 : 0.45;
    (Object.values(this.vehicles) as VehicleRig[]).forEach((v) => {
      if (v.headlight) {
        (v.headlight.material as THREE.MeshStandardMaterial).emissiveIntensity = intensity;
      }
      if (v.taillight) {
        (v.taillight.material as THREE.MeshStandardMaterial).emissiveIntensity = isNight ? 1.5 : 0.55;
      }
    });
  }

  getNearbyMountableVehicle(): VehicleType | null {
    if (this.isRiding) return null;
    let best: VehicleType | null = null;
    let bestDist = 4.2;
    for (const vt of this.unlockedVehicles) {
      const d = this.position.distanceTo(this.vehiclePositions[vt]);
      if (d < bestDist) {
        bestDist = d;
        best = vt;
      }
    }
    return best;
  }

  mountVehicle(vt: VehicleType): void {
    if (!this.unlockedVehicles.includes(vt)) return;
    if (this.isWipedOut) return;
    this.isRiding = true;
    this.currentVehicle = vt;
    this.position.copy(this.vehiclePositions[vt]);
    this.yaw = this.vehicleYaws[vt];
    this.speed = 0;
    this.wheelieActive = false;
    this.wheelieSeconds = 0;
    this.wheelieDanger = 0;
    this.syncMeshes();
  }

  summonAndMount(vt: VehicleType): void {
    if (!this.unlockedVehicles.includes(vt)) return;
    if (this.isWipedOut) {
      this.respawnAtHospital();
    }
    this.isRiding = true;
    this.currentVehicle = vt;
    this.vehiclePositions[vt].copy(this.position);
    this.vehicleYaws[vt] = this.yaw;
    this.speed = 0;
    this.wheelieActive = false;
    this.wheelieSeconds = 0;
    this.wheelieDanger = 0;
    this.syncMeshes();
  }

  dismount(): void {
    if (!this.isRiding) return;
    const vt = this.currentVehicle;
    this.vehiclePositions[vt].copy(this.position);
    this.vehicleYaws[vt] = this.yaw;
    // Step to the left of the vehicle
    const leftX = -Math.cos(this.yaw) * 1.45;
    const leftZ = Math.sin(this.yaw) * 1.45;
    this.position.x += leftX;
    this.position.z += leftZ;
    this.isRiding = false;
    this.speed = 0;
    this.wheelieActive = false;
    this.wheelieSeconds = 0;
    this.wheelieDanger = 0;
    this.wheeliePitch = 0;
    this.vehicles[vt].tiltGroup.rotation.x = 0;
    this.syncMeshes();
  }

  triggerWipeout(reason: string): void {
    if (this.isWipedOut) return;
    this.isWipedOut = true;
    this.wipeoutReason = reason;
    this.wipeoutTimer = 2.4;
    this.tumbleSpin = 0;
    if (this.wheelieSeconds > 0) {
      this.callbacks.onWheelieRecord(this.wheelieSeconds);
    }
    this.wheelieActive = false;
    this.wheelieSeconds = 0;
    this.wheelieDanger = 0;
    this.speed = 0;
    this.velocityY = 6.2;
    this.callbacks.onWipeout(reason);
  }

  respawnAtHospital(): void {
    const prevRiding = this.isRiding;
    const vt = this.currentVehicle;
    this.isWipedOut = false;
    this.wipeoutTimer = 0;
    this.wipeoutReason = '';
    this.position.copy(HOSPITAL_RESPAWN);
    this.position.y = getGroundHeight(this.position.x, this.position.z);
    this.velocityY = 0;
    this.speed = 0;
    this.yaw = -Math.PI / 2; // Facing west toward town
    this.wheelieActive = false;
    this.wheeliePitch = 0;
    this.wheelieSeconds = 0;
    this.wheelieDanger = 0;
    this.tumbleSpin = 0;

    if (prevRiding) {
      this.vehiclePositions[vt].copy(this.position);
      this.vehicleYaws[vt] = this.yaw;
      this.vehicles[vt].tiltGroup.rotation.set(0, 0, 0);
    } else {
      // Bring e-bike near hospital doorway so player isn't stranded
      const ex = HOSPITAL_RESPAWN.x + 3.2;
      const ez = HOSPITAL_RESPAWN.z + 2.5;
      this.vehiclePositions.ebike.set(ex, getGroundHeight(ex, ez), ez);
      this.vehicleYaws.ebike = Math.PI / 2;
      this.vehicles.ebike.tiltGroup.rotation.set(0, 0, 0);
    }

    this.playerRig.body.rotation.set(0, 0, 0);
    this.playerRig.body.position.set(0, 0, 0);
    this.syncMeshes();
    this.callbacks.onRespawn();
  }

  getSpeedKmh(): number {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getForwardSpeedRatio(): number {
    const max = this.isRiding ? VEHICLE_STATS[this.currentVehicle].maxSpeed : 8.5;
    return Math.min(1, Math.abs(this.speed) / max);
  }

  update(
    dt: number,
    input: InputState,
    colliders: ColliderBox[],
    buffs: ActiveBuffs,
    controlsLocked: boolean,
  ): void {
    // Wipeout tumble state
    if (this.isWipedOut) {
      this.wipeoutTimer -= dt;
      this.tumbleSpin += dt * 11;
      this.velocityY -= 19 * dt;
      this.position.y += this.velocityY * dt;
      const gH = getGroundHeight(this.position.x, this.position.z);
      if (this.position.y < gH) {
        this.position.y = gH;
        this.velocityY = Math.abs(this.velocityY) * 0.28;
      }
      this.playerRig.body.rotation.x = this.tumbleSpin;
      this.playerRig.body.rotation.z = this.tumbleSpin * 0.6;
      if (this.isRiding) {
        this.vehicles[this.currentVehicle].tiltGroup.rotation.z = Math.min(1.4, this.tumbleSpin * 0.4);
      }
      this.syncMeshes();
      if (this.wipeoutTimer <= 0 || input.resetPressed || input.jumpOrWheelie) {
        this.respawnAtHospital();
      }
      return;
    }

    if (input.resetPressed) {
      this.respawnAtHospital();
      return;
    }

    if (this.wheelieCooldown > 0) this.wheelieCooldown -= dt;

    if (!controlsLocked && input.mountPressed) {
      if (this.isRiding) {
        this.dismount();
      } else {
        const nearby = this.getNearbyMountableVehicle();
        if (nearby) this.mountVehicle(nearby);
      }
    }

    if (controlsLocked) {
      // Gentle deceleration while modal is open
      this.speed *= Math.max(0, 1 - dt * 5);
      this.syncMeshes();
      return;
    }

    const speedBuff = buffs.speedRemaining > 0 ? 1.24 : 1.0;

    if (this.isRiding) {
      this.updateRiding(dt, input, colliders, buffs, speedBuff);
    } else {
      this.updateOnFoot(dt, input, colliders, speedBuff);
    }

    // Clamp to enlarged real TianDong map bounds (south at G80 toll gate, north behind 田东北站)
    this.position.x = THREE.MathUtils.clamp(this.position.x, MAP_BOUNDS.minX + 18, MAP_BOUNDS.maxX - 18);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -985, 750);

    // Check Youjiang River deep water hazard
    if (isInRiverWater(this.position.x, this.position.z) && this.position.y < WATER_LEVEL + 0.45) {
      this.triggerWipeout('冲进右江洗了个澡，已被捞回田东县人民医院！');
      return;
    }

    if (this.isRiding) {
      this.vehiclePositions[this.currentVehicle].copy(this.position);
      this.vehicleYaws[this.currentVehicle] = this.yaw;
    }

    this.syncMeshes();
  }

  private updateOnFoot(dt: number, input: InputState, colliders: ColliderBox[], speedBuff: number): void {
    const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    if (turn !== 0) {
      this.yaw += turn * 2.8 * dt;
    }

    const maxSpeed = (input.sprint ? 9.6 : 6.4) * speedBuff;
    const targetSpeed = moveZ * maxSpeed;
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, Math.min(1, dt * 11));

    const dx = Math.sin(this.yaw) * this.speed * dt;
    const dz = Math.cos(this.yaw) * this.speed * dt;
    this.moveWithCollision(dx, dz, 0.55, colliders, false);

    // Jump & gravity
    if (input.jumpOrWheelie && this.isGrounded) {
      this.velocityY = 7.8;
      this.isGrounded = false;
    }
    const gH = getGroundHeight(this.position.x, this.position.z);
    this.velocityY -= 20 * dt;
    this.position.y += this.velocityY * dt;
    if (this.position.y <= gH) {
      this.position.y = gH;
      this.velocityY = 0;
      this.isGrounded = true;
    }

    // Walking limb animation
    const moving = Math.abs(this.speed) > 0.35;
    if (moving) {
      this.walkAnimPhase += dt * Math.abs(this.speed) * 1.9;
      const swing = Math.sin(this.walkAnimPhase) * 0.65;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.8;
      this.playerRig.rightArm.rotation.x = swing * 0.8;
      this.playerRig.body.position.y = Math.abs(Math.sin(this.walkAnimPhase)) * 0.06;
    } else {
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftLeg.rotation.x, 0, dt * 10);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightLeg.rotation.x, 0, dt * 10);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftArm.rotation.x, 0, dt * 10);
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightArm.rotation.x, 0, dt * 10);
      this.playerRig.body.position.y = 0;
    }
    this.playerRig.body.rotation.set(0, 0, 0);
  }

  private updateRiding(
    dt: number,
    input: InputState,
    colliders: ColliderBox[],
    buffs: ActiveBuffs,
    speedBuff: number,
  ): void {
    const stats = VEHICLE_STATS[this.currentVehicle];
    const rig = this.vehicles[this.currentVehicle];
    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    const boostMult = input.sprint ? 1.18 : 1.0;
    const maxSpeed = stats.maxSpeed * boostMult * speedBuff;

    if (throttle > 0) {
      this.speed = Math.min(maxSpeed, this.speed + stats.accel * speedBuff * dt);
    } else if (throttle < 0) {
      if (this.speed > 0.5) {
        this.speed = Math.max(0, this.speed - stats.brake * dt);
      } else {
        this.speed = Math.max(-maxSpeed * 0.42, this.speed - stats.accel * 0.7 * dt);
      }
    } else {
      const drag = 5.5;
      if (Math.abs(this.speed) <= drag * dt) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drag * dt;
    }

    // Steering responds even softly when moving slowly so controls feel crisp
    const speedFactor = Math.min(1, 0.35 + Math.abs(this.speed) / 7.5);
    const reverseSign = this.speed < -0.2 ? -1 : 1;
    if (steer !== 0) {
      this.yaw += steer * stats.turnRate * speedFactor * reverseSign * dt;
    }

    // Wheelie mechanic for E-bike!
    if (this.currentVehicle === 'ebike' && input.jumpOrWheelie && this.speed > 3.2 && this.wheelieCooldown <= 0) {
      if (!this.wheelieActive) {
        this.wheelieActive = true;
        this.callbacks.onWheelieStart();
      }
      this.wheelieSeconds += dt;
      // Food buff makes wheelie much more stable!
      const dangerRate = buffs.wheelieStableRemaining > 0 ? 0.14 : 0.25;
      this.wheelieDanger = Math.min(1, this.wheelieDanger + dangerRate * dt);
      // Slight adrenaline boost while wheelieing
      this.speed = Math.min(maxSpeed * 1.12, this.speed + 4.5 * dt);

      if (this.wheelieDanger >= 1) {
        this.wheelieCooldown = 0.6;
        this.triggerWipeout('电驴翘头太猛翻车啦！已送往田东县人民医院');
        return;
      }
    } else {
      if (this.wheelieActive) {
        if (this.wheelieSeconds > 0.3) {
          this.callbacks.onWheelieRecord(this.wheelieSeconds);
        }
        this.wheelieActive = false;
        this.wheelieSeconds = 0;
      }
      this.wheelieDanger = Math.max(0, this.wheelieDanger - 0.55 * dt);
    }

    const slopePitch = sampleTerrainSlopePitch(this.position.x, this.position.z, this.yaw);
    const targetPitch = this.wheelieActive ? -0.58 - this.wheelieDanger * 0.22 : slopePitch;
    this.wheeliePitch = THREE.MathUtils.lerp(this.wheeliePitch, targetPitch, Math.min(1, dt * 8));
    rig.tiltGroup.rotation.x = this.wheeliePitch;

    // Slight banking lean on turns
    const targetRoll = steer * Math.min(1, Math.abs(this.speed) / 10) * (this.currentVehicle === 'ebike' ? -0.18 : -0.05);
    rig.tiltGroup.rotation.z = THREE.MathUtils.lerp(rig.tiltGroup.rotation.z, targetRoll, Math.min(1, dt * 8));

    // Wheel spin / Buffalo trot animation
    if (rig.wheels.length > 0) {
      for (const w of rig.wheels) {
        w.rotation.x += (this.speed * dt) / 0.32;
      }
    }
    if (rig.legs && rig.legs.length === 4) {
      const moving = Math.abs(this.speed) > 0.2;
      if (moving) {
        this.walkAnimPhase += dt * Math.abs(this.speed) * 2.1;
        const s = Math.sin(this.walkAnimPhase) * 0.45;
        rig.legs[0].rotation.x = s;
        rig.legs[1].rotation.x = -s;
        rig.legs[2].rotation.x = -s;
        rig.legs[3].rotation.x = s;
        if (rig.tail) rig.tail.rotation.z = Math.sin(this.walkAnimPhase * 1.4) * 0.35;
      } else {
        rig.legs.forEach((l) => {
          l.rotation.x = THREE.MathUtils.lerp(l.rotation.x, 0, dt * 8);
        });
      }
    }

    const dx = Math.sin(this.yaw) * this.speed * dt;
    const dz = Math.cos(this.yaw) * this.speed * dt;
    const collided = this.moveWithCollision(dx, dz, stats.radius, colliders, true);
    if (collided && Math.abs(this.speed) > 13 && this.currentVehicle === 'ebike') {
      this.triggerWipeout('高速撞墙飞出去了！田东县人民医院为您保驾护航');
      return;
    } else if (collided) {
      const impact = Math.min(1, Math.abs(this.speed) / 14);
      if (impact > 0.25) {
        this.callbacks.onCollisionBump(impact);
      }
      this.speed *= 0.25;
    }

    // Keep smoothly snapped to bridge/pier height
    const gH = getGroundHeight(this.position.x, this.position.z);
    this.position.y = THREE.MathUtils.lerp(this.position.y, gH, Math.min(1, dt * 16));

    // Seated rider posture
    this.playerRig.leftLeg.rotation.x = -1.15;
    this.playerRig.rightLeg.rotation.x = -1.15;
    this.playerRig.leftArm.rotation.x = -1.0;
    this.playerRig.rightArm.rotation.x = -1.0;
    this.playerRig.body.position.y = 0;
  }

  private moveWithCollision(
    dx: number,
    dz: number,
    radius: number,
    colliders: ColliderBox[],
    _isVehicle: boolean,
  ): boolean {
    let hit = false;
    const nextX = this.position.x + dx;
    if (!this.collidesAt(nextX, this.position.z, radius, colliders)) {
      this.position.x = nextX;
    } else {
      hit = true;
    }

    const nextZ = this.position.z + dz;
    if (!this.collidesAt(this.position.x, nextZ, radius, colliders)) {
      this.position.z = nextZ;
    } else {
      hit = true;
    }
    return hit;
  }

  private collidesAt(x: number, z: number, radius: number, colliders: ColliderBox[]): boolean {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  private syncMeshes(): void {
    (Object.keys(this.vehicles) as VehicleType[]).forEach((vt) => {
      const rig = this.vehicles[vt];
      rig.root.position.copy(this.vehiclePositions[vt]);
      rig.root.rotation.y = this.vehicleYaws[vt];
    });

    if (this.isRiding) {
      const rig = this.vehicles[this.currentVehicle];
      rig.root.position.copy(this.position);
      rig.root.rotation.y = this.yaw;

      // Position rider relative to vehicle tiltGroup seat
      const seatLocal = rig.seatOffset.clone();
      seatLocal.applyEuler(new THREE.Euler(rig.tiltGroup.rotation.x, 0, rig.tiltGroup.rotation.z));
      seatLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
      this.playerRig.root.position.copy(this.position).add(seatLocal);
      this.playerRig.root.rotation.y = this.yaw;
      if (!this.isWipedOut) {
        this.playerRig.body.rotation.x = rig.tiltGroup.rotation.x * 0.7;
        this.playerRig.body.rotation.z = rig.tiltGroup.rotation.z * 0.6;
      }
    } else {
      this.playerRig.root.position.copy(this.position);
      this.playerRig.root.rotation.y = this.yaw;
    }
  }
}
