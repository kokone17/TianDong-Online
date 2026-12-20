import * as THREE from 'three';
import type { SpeechBubble } from './types';
import { createNpcMesh, createTrafficCarMesh } from './models';

interface TrafficCar {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  laneCoord: number;
  pos: number;
  minPos: number;
  maxPos: number;
  dir: 1 | -1;
  speed: number;
}

interface Pedestrian {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  speed: number;
  phase: number;
  line: string;
}

const DIALECT_LINES = [
  '友仔，切芒果啵？',
  '克庆平路嗦碗卷筒粉先！',
  '电驴莫翘太高喂，等下进县医院！',
  '今年桂七甜过初恋！',
  '傍晚吹右江晚风最爽了～',
  '三马仔拉芒果稳得很！',
  '搞两杯桂西酸嘢解解腻！',
  '前面右江大桥拍照靓！',
  '慢点开哦，莫撞着老表啦！',
  '平马夜市灯亮起来咯！',
];

export class TrafficSystem {
  private cars: TrafficCar[] = [];
  private peds: Pedestrian[] = [];
  private readonly projVec = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    // Ambient cars looping along main avenues
    const carColors = [0xe63946, 0xf4a261, 0x2a9d8f, 0x457b9d, 0xf1f5f9, 0xffc83d];
    const carDefs: Array<{ axis: 'x' | 'z'; lane: number; start: number; dir: 1 | -1; speed: number }> = [
      { axis: 'x', lane: 3.0, start: -40, dir: 1, speed: 9.5 },
      { axis: 'x', lane: -3.0, start: 48, dir: -1, speed: 10.2 },
      { axis: 'x', lane: 70.6, start: -52, dir: 1, speed: 8.6 },
      { axis: 'x', lane: 65.4, start: 42, dir: -1, speed: 9.0 },
      { axis: 'x', lane: -67.6, start: -10, dir: 1, speed: 9.8 },
      { axis: 'x', lane: -72.4, start: 30, dir: -1, speed: 9.2 },
      { axis: 'z', lane: 78.2, start: -30, dir: 1, speed: 8.8 },
      { axis: 'z', lane: -78.2, start: 30, dir: -1, speed: 8.4 },
    ];

    carDefs.forEach((d, idx) => {
      const mesh = createTrafficCarMesh(carColors[idx % carColors.length]);
      scene.add(mesh);
      const car: TrafficCar = {
        mesh,
        axis: d.axis,
        laneCoord: d.lane,
        pos: d.start,
        minPos: d.axis === 'x' ? -78 : -68,
        maxPos: d.axis === 'x' ? 78 : 68,
        dir: d.dir,
        speed: d.speed,
      };
      this.placeCar(car);
      this.cars.push(car);
    });

    // Strolling TianDong residents around plazas & market
    const shirtColors = [0xff6b6b, 0x4ecdc4, 0xffd166, 0x5c8df6, 0xa8dadc, 0xf29f05, 0x90be6d];
    const anchors: Array<[number, number, number]> = [
      [0, -24, 12],
      [6, -20, 10],
      [-7, -26, 10],
      [-44, 30, 10],
      [-44, 24, 8],
      [-40, 35, 7],
      [56, -42, 8],
      [52, -46, 8],
      [-56, -42, 8],
      [-50, -45, 7],
      [18, 79, 5],
      [16, 85, 4],
      [56, 28, 7],
      [-14, 12, 8],
    ];

    anchors.forEach(([hx, hz, r], idx) => {
      const npc = createNpcMesh(shirtColors[idx % shirtColors.length]);
      npc.root.position.set(hx, 0, hz);
      scene.add(npc.root);
      this.peds.push({
        mesh: npc.root,
        leftLeg: npc.leftLeg,
        rightLeg: npc.rightLeg,
        x: hx,
        z: hz,
        targetX: hx + (Math.random() - 0.5) * r,
        targetZ: hz + (Math.random() - 0.5) * r,
        homeX: hx,
        homeZ: hz,
        roamRadius: r,
        speed: 1.5 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        line: DIALECT_LINES[idx % DIALECT_LINES.length],
      });
    });
  }

  private placeCar(car: TrafficCar): void {
    if (car.axis === 'x') {
      car.mesh.position.set(car.pos, 0.04, car.laneCoord);
      car.mesh.rotation.y = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      car.mesh.position.set(car.laneCoord, 0.04, car.pos);
      car.mesh.rotation.y = car.dir > 0 ? 0 : Math.PI;
    }
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    playerSpeed: number,
    isRiding: boolean,
    isBuffalo: boolean,
    onHitCar: (severity: 'bump' | 'wipeout') => void,
  ): void {
    for (const car of this.cars) {
      car.pos += car.dir * car.speed * dt;
      if (car.pos > car.maxPos) car.pos = car.minPos;
      if (car.pos < car.minPos) car.pos = car.maxPos;
      this.placeCar(car);

      // Collision check against player
      const dx = playerPos.x - car.mesh.position.x;
      const dz = playerPos.z - car.mesh.position.z;
      const distSq = dx * dx + dz * dz;
      const hitRadius = isRiding ? 2.1 : 1.7;
      if (distSq < hitRadius * hitRadius && playerPos.y < 1.8) {
        if (!isBuffalo && Math.abs(playerSpeed) > 8.5) {
          onHitCar('wipeout');
        } else {
          // Gently push player aside
          const dist = Math.max(0.1, Math.sqrt(distSq));
          playerPos.x += (dx / dist) * 1.1;
          playerPos.z += (dz / dist) * 1.1;
          onHitCar('bump');
        }
      }
    }

    for (const p of this.peds) {
      const dx = p.targetX - p.x;
      const dz = p.targetZ - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.4) {
        p.targetX = p.homeX + (Math.random() - 0.5) * 2 * p.roamRadius;
        p.targetZ = p.homeZ + (Math.random() - 0.5) * 2 * p.roamRadius;
      } else {
        p.x += (dx / dist) * p.speed * dt;
        p.z += (dz / dist) * p.speed * dt;
        p.mesh.position.set(p.x, p.homeZ > 80 ? 0.42 : 0, p.z);
        p.mesh.rotation.y = Math.atan2(dx, dz);
        p.phase += dt * 6;
        const sw = Math.sin(p.phase) * 0.45;
        p.leftLeg.rotation.x = sw;
        p.rightLeg.rotation.x = -sw;
      }
    }
  }

  getNearbyBubbles(
    playerPos: THREE.Vector3,
    camera: THREE.Camera,
    width: number,
    height: number,
  ): SpeechBubble[] {
    const out: SpeechBubble[] = [];
    for (let i = 0; i < this.peds.length; i++) {
      const p = this.peds[i];
      const dist = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      if (dist > 14) continue;
      this.projVec.set(p.x, (p.homeZ > 80 ? 0.42 : 0) + 2.35, p.z);
      this.projVec.project(camera);
      if (this.projVec.z > 1) continue;
      const sx = (this.projVec.x * 0.5 + 0.5) * width;
      const sy = (-this.projVec.y * 0.5 + 0.5) * height;
      if (sx < -60 || sx > width + 60 || sy < -30 || sy > height + 30) continue;
      out.push({
        id: i,
        text: p.line,
        screenX: sx,
        screenY: sy,
        visible: true,
      });
      if (out.length >= 2) break; // Keep HUD clean
    }
    return out;
  }
}
