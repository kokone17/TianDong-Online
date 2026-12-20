import * as THREE from 'three';
import { LANDMARK_POSITIONS } from './data/tiandongMapData';
import { sampleTerrainHeight } from './terrain';

function pseudoNoise(t: number, seed: number): number {
  const x = Math.sin(t * 12.9898 + seed * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export class CameraRig {
  private currentPos = new THREE.Vector3(LANDMARK_POSITIONS.center_plaza[0], 24, LANDMARK_POSITIONS.center_plaza[1] + 50);
  private currentLook = new THREE.Vector3(LANDMARK_POSITIONS.center_plaza[0], 13, LANDMARK_POSITIONS.center_plaza[1]);
  private yawOffset = 0;
  private pitchOffset = 0.22;
  private trauma = 0;
  private noiseTime = 0;
  private titleAngle = 0.45;
  private initialized = false;

  addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  applyPointerDrag(dx: number, dy: number): void {
    this.yawOffset -= dx * 0.005;
    this.pitchOffset = THREE.MathUtils.clamp(this.pitchOffset + dy * 0.0035, 0.04, 0.85);
  }

  updateTitleOrbit(dt: number, camera: THREE.PerspectiveCamera): void {
    this.titleAngle += dt * 0.16;
    const radius = 44;
    const [cx, cz] = LANDMARK_POSITIONS.center_plaza;
    const baseY = sampleTerrainHeight(cx, cz);
    const center = new THREE.Vector3(cx, baseY + 6.5, cz);
    const desiredPos = new THREE.Vector3(
      center.x + Math.sin(this.titleAngle) * radius,
      baseY + 18 + Math.sin(this.titleAngle * 0.7) * 2.2,
      center.z + Math.cos(this.titleAngle) * radius,
    );
    camera.position.lerp(desiredPos, this.initialized ? Math.min(1, dt * 3) : 1);
    camera.lookAt(center);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 54, dt * 3);
    camera.updateProjectionMatrix();
    this.initialized = true;
  }

  updateFollow(
    dt: number,
    camera: THREE.PerspectiveCamera,
    targetPos: THREE.Vector3,
    targetYaw: number,
    speedRatio: number,
    isWheelie: boolean,
    isRiding: boolean,
  ): void {
    // Gently recenter yawOffset slightly when riding forward
    if (isRiding && speedRatio > 0.15) {
      this.yawOffset = THREE.MathUtils.lerp(this.yawOffset, 0, Math.min(1, dt * 0.85));
    }

    const totalYaw = targetYaw + this.yawOffset;
    const dist = isRiding ? 8.8 + speedRatio * 1.6 : 7.2;
    const height = (isRiding ? 4.4 : 3.9) + this.pitchOffset * 5.2;

    const desiredPos = new THREE.Vector3(
      targetPos.x - Math.sin(totalYaw) * dist,
      targetPos.y + height,
      targetPos.z - Math.cos(totalYaw) * dist,
    );

    const desiredLook = new THREE.Vector3(
      targetPos.x + Math.sin(targetYaw) * (isRiding ? 2.4 : 1.0),
      targetPos.y + (isRiding ? 1.8 : 1.5),
      targetPos.z + Math.cos(targetYaw) * (isRiding ? 2.4 : 1.0),
    );

    const smooth = Math.min(1, dt * 7.5);
    this.currentPos.lerp(desiredPos, smooth);
    this.currentLook.lerp(desiredLook, Math.min(1, dt * 10));

    // Dynamic FOV punch on speed & wheelie
    const desiredFov = 56 + (isRiding ? speedRatio * 10 : 0) + (isWheelie ? 7 : 0);
    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, Math.min(1, dt * 7));
      camera.updateProjectionMatrix();
    }

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    // Trauma-based screenshake (applied AFTER lookAt so it never drifts)
    this.noiseTime += dt;
    if (this.trauma > 0) {
      const shake = this.trauma * this.trauma;
      const freq = this.noiseTime * 34;
      camera.position.x += 0.5 * shake * pseudoNoise(freq, 1);
      camera.position.y += 0.45 * shake * pseudoNoise(freq, 2);
      camera.rotation.z += 0.065 * shake * pseudoNoise(freq, 3);
      this.trauma = Math.max(0, this.trauma - 1.45 * dt);
    }
  }
}
