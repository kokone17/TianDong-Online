import * as THREE from 'three';
import type { SpeechBubble } from './types';
import { createNpcMesh, createTrafficCarMesh } from './models';
import { LANDMARK_POSITIONS, ROADS } from './data/tiandongMapData';
import { getGroundHeight } from './terrain';

interface TrafficCar {
  mesh: THREE.Group;
  points: [number, number][];
  segIdx: number;
  segDist: number;
  speed: number;
  laneOffset: number;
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
  '友仔，切金穗市场买芒果啵？',
  '走金芒大道一路向北就是田东北站咯！',
  '田东旧站停客运啦，现在光跑货运车皮～',
  '晚上克烧烤城嗦碗卷筒粉先！',
  '电驴莫翘太高喂，等下送你回庆平路县医院！',
  '今年桂七香芒甜过初恋！',
  '往南开到底就是 G80 田东收费站啦！',
  '傍晚吹右江平马码头晚风最爽了～',
  '经正书院就在南华公园隔壁，顺路打个卡！',
  '中心广场热闹得很，慢点开莫撞着老表！',
];

export class TrafficSystem {
  private cars: TrafficCar[] = [];
  private peds: Pedestrian[] = [];
  private readonly projVec = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const carColors = [0xe63946, 0xf4a261, 0x2a9d8f, 0x457b9d, 0xf1f5f9, 0xffc83d];
    const routeKeywords = ['金芒大道', '东宁大道', '庆平路', '恩隆大道', '人民路', '横山大道'];

    let carIdx = 0;
    for (const kw of routeKeywords) {
      const road = ROADS.find((r) => r.name.includes(kw) && r.points.length >= 2);
      if (!road) continue;
      for (const dir of [1, -1] as const) {
        const pts = dir === 1 ? road.points : [...road.points].reverse();
        const mesh = createTrafficCarMesh(carColors[carIdx % carColors.length]);
        scene.add(mesh);
        const car: TrafficCar = {
          mesh,
          points: pts,
          segIdx: Math.floor(Math.random() * Math.max(1, pts.length - 1)),
          segDist: 0,
          speed: 9.2 + (carIdx % 3) * 1.4,
          laneOffset: 2.2,
        };
        this.placeCar(car);
        this.cars.push(car);
        carIdx++;
      }
    }

    // Strolling residents anchored at authentic TianDong landmarks
    const shirtColors = [0xff6b6b, 0x4ecdc4, 0xffd166, 0x5c8df6, 0xa8dadc, 0xf29f05, 0x90be6d];
    const P = LANDMARK_POSITIONS;
    const anchors: Array<[number, number, number]> = [
      [P.center_plaza[0], P.center_plaza[1] + 12, 16],
      [P.center_plaza[0] - 14, P.center_plaza[1] - 8, 14],
      [P.center_plaza[0] + 15, P.center_plaza[1] + 5, 14],
      [P.gov[0], P.gov[1] + 16, 12],
      [P.commercial_hub[0], P.commercial_hub[1], 16],
      [P.jinsui_market[0], P.jinsui_market[1] + 12, 12],
      [P.jingzheng_academy[0], P.jingzheng_academy[1] + 16, 14],
      [P.nanhua_park[0], P.nanhua_park[1], 14],
      [P.bbq_city[0], P.bbq_city[1], 14],
      [P.bus_station[0], P.bus_station[1] + 16, 12],
      [P.pingma_pier[0] + 10, P.pingma_pier[1], 8],
      [P.tiandong_hospital[0] + 14, P.tiandong_hospital[1], 10],
      [P.tiandong_north[0] - 14, P.tiandong_north[1] + 12, 20],
      [P.tiandong_north[0] + 16, P.tiandong_north[1] + 18, 18],
    ];

    anchors.forEach(([hx, hz, r], idx) => {
      const npc = createNpcMesh(shirtColors[idx % shirtColors.length]);
      npc.root.position.set(hx, getGroundHeight(hx, hz), hz);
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
    const p1 = car.points[car.segIdx];
    const p2 = car.points[(car.segIdx + 1) % car.points.length];
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const t = Math.min(1, car.segDist / len);
    const nx = -dz / len;
    const nz = dx / len;
    const cx = p1[0] + dx * t + nx * car.laneOffset;
    const cz = p1[1] + dz * t + nz * car.laneOffset;
    car.mesh.position.set(cx, getGroundHeight(cx, cz) + 0.14, cz);
    car.mesh.rotation.y = Math.atan2(dx, dz);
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
      const p1 = car.points[car.segIdx];
      const p2 = car.points[(car.segIdx + 1) % car.points.length];
      const len = Math.max(0.1, Math.hypot(p2[0] - p1[0], p2[1] - p1[1]));
      car.segDist += car.speed * dt;
      if (car.segDist >= len) {
        car.segDist = 0;
        car.segIdx++;
        if (car.segIdx >= car.points.length - 1) {
          car.points = [...car.points].reverse();
          car.segIdx = 0;
        }
      }
      this.placeCar(car);

      const dx = playerPos.x - car.mesh.position.x;
      const dz = playerPos.z - car.mesh.position.z;
      const distSq = dx * dx + dz * dz;
      const hitRadius = isRiding ? 2.2 : 1.7;
      if (distSq < hitRadius * hitRadius && Math.abs(playerPos.y - car.mesh.position.y) < 2.2) {
        if (!isBuffalo && Math.abs(playerSpeed) > 9.5) {
          onHitCar('wipeout');
        } else {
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
        p.mesh.position.set(p.x, getGroundHeight(p.x, p.z), p.z);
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
      if (dist > 15) continue;
      this.projVec.set(p.x, getGroundHeight(p.x, p.z) + 2.35, p.z);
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
      if (out.length >= 2) break;
    }
    return out;
  }
}
