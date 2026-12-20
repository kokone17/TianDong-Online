import * as THREE from 'three';
import type {
  ActiveBuffs,
  DeliveryMission,
  FoodItem,
  GameMode,
  HudState,
  HudToast,
  InteractionPrompt,
  ModalType,
  SaveData,
  TimeOfDay,
  VehicleType,
} from './types';
import { VEHICLE_SHOP } from './types';
import { loadSaveData, saveGameData } from './storage';
import { SoundSystem } from './audio';
import { buildWorld, LANDMARKS, type WorldRefs } from './world';
import { findNearestRoadName } from './terrain';
import { PlayerController } from './player';
import { TrafficSystem } from './traffic';
import { CameraRig } from './camera';
import { InputManager } from './input';
import { createRandomDelivery, findNearestLandmark, FishingMiniGame } from './activities';
import { GameUI } from './ui';

const TIME_ORDER: TimeOfDay[] = ['day', 'sunset', 'night'];

const LIGHTING_PRESETS: Record<
  TimeOfDay,
  {
    bg: number;
    fog: number;
    fogNear: number;
    fogFar: number;
    sunColor: number;
    sunInt: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
  }
> = {
  day: {
    bg: 0x8ecae6,
    fog: 0xb7dce8,
    fogNear: 210,
    fogFar: 760,
    sunColor: 0xfff5de,
    sunInt: 2.05,
    sunPos: [85, 130, 65],
    hemiSky: 0xdff2ff,
    hemiGround: 0x628052,
    hemiInt: 1.05,
  },
  sunset: {
    bg: 0xf4a261,
    fog: 0xe9a374,
    fogNear: 180,
    fogFar: 680,
    sunColor: 0xffb36b,
    sunInt: 1.75,
    sunPos: [-110, 48, 52],
    hemiSky: 0xffc899,
    hemiGround: 0x4b4238,
    hemiInt: 0.88,
  },
  night: {
    bg: 0x162638,
    fog: 0x18283b,
    fogNear: 160,
    fogFar: 600,
    sunColor: 0xaac6f0,
    sunInt: 0.92,
    sunPos: [-65, 100, -55],
    hemiSky: 0x456a96,
    hemiGround: 0x263327,
    hemiInt: 0.88,
  },
};

export class GameEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly world: WorldRefs;
  private readonly player: PlayerController;
  private readonly traffic: TrafficSystem;
  private readonly cameraRig: CameraRig;
  private readonly input: InputManager;
  private readonly sound: SoundSystem;
  private readonly ui: GameUI;
  private readonly fishingGame = new FishingMiniGame();

  private mode: GameMode = 'title';
  private modal: ModalType = 'none';
  private timeOfDay: TimeOfDay = 'day';
  private save: SaveData;
  private activeDelivery: DeliveryMission | null = null;
  private buffs: ActiveBuffs = { speedRemaining: 0, wheelieStableRemaining: 0 };

  private toast: HudToast | null = null;
  private toastTimer = 0;
  private toastSeq = 1;
  private bumpCooldown = 0;
  private hitstopRemaining = 0;
  private showTouchControls: boolean;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement) {
    this.save = loadSaveData();
    const validIds = new Set(LANDMARKS.map((l) => l.id));
    this.save.visitedLandmarks = this.save.visitedLandmarks.filter((id) => validIds.has(id));
    this.showTouchControls = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 1150);

    this.hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x628052, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5de, 2.05);
    this.sunLight.position.set(65, 95, 48);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.camera.left = -110;
    this.sunLight.shadow.camera.right = 110;
    this.sunLight.shadow.camera.top = 110;
    this.sunLight.shadow.camera.bottom = -110;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.world = buildWorld();
    this.scene.add(this.world.group);

    this.sound = new SoundSystem();
    this.cameraRig = new CameraRig();
    this.input = new InputManager(canvas);
    this.traffic = new TrafficSystem(this.scene);

    this.player = new PlayerController(this.scene, {
      onWipeout: (reason) => {
        this.save.wipeouts += 1;
        saveGameData(this.save);
        this.hitstopRemaining = 0.08;
        this.cameraRig.addTrauma(0.8);
        if (reason.includes('右江')) this.sound.playSplash();
        else this.sound.playCrash();
        this.showToast('翻车急救中！', reason, 'danger', 3.2);
      },
      onRespawn: () => {
        this.showToast('已出院', '田东县人民医院祝您一路平安，骑电驴记得戴头盔！', 'jade', 2.8);
      },
      onWheelieStart: () => {
        this.sound.playWheeliePop();
      },
      onWheelieRecord: (secs) => {
        if (secs > this.save.bestWheelieSeconds) {
          this.save.bestWheelieSeconds = Number(secs.toFixed(1));
          saveGameData(this.save);
          this.showToast(`新纪录！电驴翘头 ${this.save.bestWheelieSeconds.toFixed(1)} 秒`, '平马镇秋名山车神！', 'gold', 2.6);
        }
      },
      onCollisionBump: (intensity) => {
        if (this.bumpCooldown <= 0) {
          this.bumpCooldown = 0.35;
          this.cameraRig.addTrauma(0.28 * intensity);
          this.sound.playCrash();
        }
      },
    });
    this.player.setUnlockedVehicles(this.save.unlockedVehicles);

    this.ui = new GameUI(hudRoot, {
      onStartGame: () => this.startGame(),
      onToggleTimeOfDay: () => this.cycleTimeOfDay(),
      onToggleMute: () => this.toggleMute(),
      onOpenModal: (m) => this.setModal(m),
      onBuyFood: (item) => this.buyFood(item),
      onSelectOrBuyVehicle: (vt) => this.selectOrBuyVehicle(vt),
      onFishingReel: () => this.reelFishing(),
      onFishingRestart: () => this.fishingGame.start(),
      onPromptAction: (action) => this.handlePromptAction(action),
      onTouchFlag: (name, active) => this.input.setTouchFlag(name, active),
      onToggleTouch: () => {
        this.showTouchControls = !this.showTouchControls;
      },
      onRespawn: () => this.player.respawnAtHospital(),
    });

    this.applyTimeOfDay('day');
    window.addEventListener('resize', this.onResize);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private startGame(): void {
    this.sound.unlock();
    this.mode = 'playing';
    this.modal = 'none';
    this.sound.playCheckin();
    this.showToast('欢迎来到网上田东！', '旁边就是你的电驴，按 [F] 骑上去按 [Space] 翘头！', 'gold', 4.5);
  }

  private setModal(m: ModalType): void {
    this.sound.unlock();
    this.modal = m;
    if (m === 'fishing') {
      this.fishingGame.start();
    }
    if (m !== 'none') {
      this.input.clearAll();
    }
  }

  private cycleTimeOfDay(): void {
    const idx = TIME_ORDER.indexOf(this.timeOfDay);
    const next = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
    this.applyTimeOfDay(next);
    const label = next === 'day' ? '白天晴空' : next === 'sunset' ? '右江落日黄昏' : '平马夜市灯火';
    this.showToast(`已切换至：${label}`, undefined, 'info', 2.0);
  }

  private applyTimeOfDay(mode: TimeOfDay): void {
    this.timeOfDay = mode;
    const p = LIGHTING_PRESETS[mode];
    this.scene.background = new THREE.Color(p.bg);
    this.scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunInt;
    this.sunLight.position.set(...p.sunPos);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiInt;
    this.world.applyTimeOfDay(mode);
    this.player.setNightLights(mode === 'night', mode === 'sunset');
  }

  private toggleMute(): void {
    this.sound.unlock();
    const muted = this.sound.toggleMute();
    this.showToast(muted ? '音效已静音' : '音效已开启', undefined, 'info', 1.6);
  }

  private showToast(title: string, detail: string | undefined, tone: HudToast['tone'], duration = 3.0): void {
    this.toast = { id: this.toastSeq++, title, detail, tone };
    this.toastTimer = duration;
  }

  private buyFood(item: FoodItem): void {
    if (this.save.coins < item.price) return;
    this.save.coins -= item.price;
    this.buffs.speedRemaining = Math.max(this.buffs.speedRemaining, item.speedBonusSec);
    this.buffs.wheelieStableRemaining = Math.max(this.buffs.wheelieStableRemaining, item.wheelieBonusSec);
    saveGameData(this.save);
    this.sound.playEat();
    this.showToast(`吃了一碗【${item.name}】`, `提速 ${item.speedBonusSec}s · 翘头防翻 ${item.wheelieBonusSec}s`, 'jade', 3.0);
    this.modal = 'none';
  }

  private selectOrBuyVehicle(type: VehicleType): void {
    const info = VEHICLE_SHOP.find((v) => v.type === type)!;
    if (!this.save.unlockedVehicles.includes(type)) {
      if (this.save.coins < info.price) return;
      this.save.coins -= info.price;
      this.save.unlockedVehicles.push(type);
      this.player.setUnlockedVehicles(this.save.unlockedVehicles);
      saveGameData(this.save);
      this.sound.playCheckin();
      this.showToast(`成功解锁【${info.name}】！`, info.desc, 'gold', 3.2);
    }
    this.player.summonAndMount(type);
    this.sound.playHorn(type);
    this.modal = 'none';
  }

  private reelFishing(): void {
    const caught = this.fishingGame.reel();
    if (!caught) return;
    this.save.coins += caught.reward;
    this.save.fishCaught += 1;
    saveGameData(this.save);
    this.sound.playFishCatch();
    this.cameraRig.addTrauma(caught.rarity === 'legend' ? 0.35 : 0.14);
  }

  private startDelivery(): void {
    this.activeDelivery = createRandomDelivery();
    this.world.deliveryBeacon.position.set(this.activeDelivery.targetX, 0, this.activeDelivery.targetZ);
    this.world.deliveryBeacon.visible = true;
    this.player.setCargoVisible(true);
    this.sound.playCoin();
    this.showToast(
      `接单成功：${this.activeDelivery.cargoName}`,
      `限时 ${this.activeDelivery.maxTime}s 送到【${this.activeDelivery.targetName}】，报酬 ¥${this.activeDelivery.reward}`,
      'gold',
      3.8,
    );
  }

  private completeDelivery(): void {
    if (!this.activeDelivery) return;
    const bonus = this.activeDelivery.timeRemaining > 20 ? 25 : 0;
    const total = this.activeDelivery.reward + bonus;
    this.save.coins += total;
    this.save.deliveriesCompleted += 1;
    saveGameData(this.save);
    this.sound.playCheckin();
    this.cameraRig.addTrauma(0.18);
    this.showToast(
      `芒果送达！+¥${total}`,
      bonus > 0 ? `准时极速奖励 +¥${bonus}！` : '客户夸田东桂七香得很！',
      'jade',
      3.5,
    );
    this.activeDelivery = null;
    this.world.deliveryBeacon.visible = false;
    this.player.setCargoVisible(false);
  }

  private handlePromptAction(action: string): void {
    this.sound.unlock();
    if (action === 'mount' || action === 'dismount') {
      this.input.queueAction('mount');
    } else if (action === 'horn') {
      this.input.queueAction('horn');
    } else if (action === 'interact' || action === 'delivery' || action === 'deliver_dropoff' || action === 'food' || action === 'fishing' || action === 'hospital') {
      this.input.queueAction('interact');
    }
  }

  private computePrompts(): { primary: InteractionPrompt | null; secondary: InteractionPrompt | null } {
    if (this.mode !== 'playing' || this.modal !== 'none' || this.player.isWipedOut) {
      return { primary: null, secondary: null };
    }

    let primary: InteractionPrompt | null = null;
    let secondary: InteractionPrompt | null = null;

    if (this.activeDelivery) {
      const dTarget = Math.hypot(
        this.player.position.x - this.activeDelivery.targetX,
        this.player.position.z - this.activeDelivery.targetZ,
      );
      if (dTarget < 11) {
        primary = {
          key: 'E',
          label: `交付${this.activeDelivery.cargoName} (+¥${this.activeDelivery.reward})`,
          action: 'deliver_dropoff',
        };
      }
    }

    if (!primary) {
      const nearest = findNearestLandmark(this.player.position.x, this.player.position.z);
      if (nearest && nearest.dist <= nearest.landmark.radius) {
        const lm = nearest.landmark;
        if (lm.hasDeliveryPickup && !this.activeDelivery) {
          primary = { key: 'E', label: '接芒果跑腿单', action: 'delivery' };
        } else if (lm.hasFoodStall) {
          primary = { key: 'E', label: '逛平马夜市 / 嗦粉', action: 'food' };
        } else if (lm.hasFishing) {
          primary = { key: 'E', label: '右江平马码头钓鱼', action: 'fishing' };
        }
      }
    }

    if (this.player.isRiding) {
      secondary = { key: 'F', label: '下车步行', action: 'dismount' };
    } else {
      const nearVeh = this.player.getNearbyMountableVehicle();
      if (nearVeh) {
        const label = nearVeh === 'ebike' ? '骑上田东电驴' : nearVeh === 'trike' ? '开上芒果三马仔' : '骑上田东大水牛';
        secondary = { key: 'F', label, action: 'mount' };
      }
    }

    return { primary, secondary };
  }

  private checkLandmarkDiscovery(): void {
    const nearest = findNearestLandmark(this.player.position.x, this.player.position.z);
    if (!nearest || nearest.dist > nearest.landmark.radius) return;
    const lm = nearest.landmark;
    if (!this.save.visitedLandmarks.includes(lm.id)) {
      this.save.visitedLandmarks.push(lm.id);
      this.save.coins += 50;
      saveGameData(this.save);
      this.sound.playCheckin();
      this.showToast(`打卡新地标：${lm.shortName} (+¥50)`, lm.trivia, 'jade', 4.6);
    }
  }

  private getCurrentZoneName(): string {
    const nearest = findNearestLandmark(this.player.position.x, this.player.position.z);
    if (nearest && nearest.dist <= nearest.landmark.radius + 10) {
      return nearest.landmark.shortName;
    }
    const roadName = findNearestRoadName(this.player.position.x, this.player.position.z, 24);
    if (roadName) return roadName;
    const z = this.player.position.z;
    if (z < -680) return '金芒大道北段';
    if (z > 680) return 'G80 田东收费站';
    return '平马镇主城区';
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += rawDt;

    if (this.toastTimer > 0) {
      this.toastTimer -= rawDt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.bumpCooldown > 0) this.bumpCooldown -= rawDt;

    // Brief hitstop on heavy crash
    let dt = rawDt;
    if (this.hitstopRemaining > 0) {
      this.hitstopRemaining -= rawDt;
      dt = rawDt * 0.1;
    }

    const input = this.input.consumeState();

    if (this.mode === 'title') {
      this.world.update(this.elapsed, rawDt);
      this.cameraRig.updateTitleOrbit(rawDt, this.camera);
    } else {
      if (input.timeTogglePressed) this.cycleTimeOfDay();
      if (input.muteTogglePressed) this.toggleMute();
      if (input.hornPressed && this.player.isRiding) {
        this.sound.unlock();
        this.sound.playHorn(this.player.currentVehicle);
      }

      if (this.modal === 'fishing') {
        this.fishingGame.update(rawDt);
        if (input.jumpOrWheelie || input.interactPressed) {
          if (this.fishingGame.state.phase === 'result') this.fishingGame.start();
          else this.reelFishing();
        }
      }

      const controlsLocked = this.modal !== 'none';

      // Decay active food buffs
      if (this.buffs.speedRemaining > 0) this.buffs.speedRemaining = Math.max(0, this.buffs.speedRemaining - dt);
      if (this.buffs.wheelieStableRemaining > 0) {
        this.buffs.wheelieStableRemaining = Math.max(0, this.buffs.wheelieStableRemaining - dt);
      }

      // Active delivery timer
      if (this.activeDelivery && !controlsLocked) {
        this.activeDelivery.timeRemaining -= dt;
        if (this.activeDelivery.timeRemaining <= 0) {
          this.showToast('芒果订单超时', '下次骑快点，回芒果市场再接一单吧！', 'danger', 3.2);
          this.activeDelivery = null;
          this.world.deliveryBeacon.visible = false;
          this.player.setCargoVisible(false);
        }
      }

      // Handle context interact [E]
      const prompts = this.computePrompts();
      if (input.interactPressed && !controlsLocked && prompts.primary) {
        this.sound.unlock();
        const act = prompts.primary.action;
        if (act === 'delivery') this.startDelivery();
        else if (act === 'deliver_dropoff') this.completeDelivery();
        else if (act === 'food') this.setModal('food');
        else if (act === 'fishing') this.setModal('fishing');
      }

      this.world.update(this.elapsed, dt);
      this.player.update(dt, input, this.world.colliders, this.buffs, controlsLocked);
      this.traffic.update(
        dt,
        this.player.position,
        this.player.speed,
        this.player.isRiding,
        this.player.currentVehicle === 'buffalo',
        (severity) => {
          if (this.player.isWipedOut) return;
          if (severity === 'wipeout') {
            this.player.triggerWipeout('跟对面小车亲密接触了，已送往田东县人民医院！');
          } else if (this.bumpCooldown <= 0) {
            this.bumpCooldown = 0.5;
            this.cameraRig.addTrauma(0.32);
            this.sound.playCrash();
            this.player.speed *= 0.25;
          }
        },
      );

      if (!this.player.isWipedOut) {
        this.checkLandmarkDiscovery();
      }

      // Pointer drag look
      if (Math.abs(input.pointerDragDeltaX) > 0 || Math.abs(input.pointerDragDeltaY) > 0) {
        this.cameraRig.applyPointerDrag(input.pointerDragDeltaX, input.pointerDragDeltaY);
      }

      // Keep directional shadow frustum tracking player across the full real-scale urban map
      const sp = LIGHTING_PRESETS[this.timeOfDay].sunPos;
      this.sunLight.position.set(this.player.position.x + sp[0], sp[1], this.player.position.z + sp[2]);
      this.sunLight.target.position.copy(this.player.position);

      this.cameraRig.updateFollow(
        rawDt,
        this.camera,
        this.player.position,
        this.player.yaw,
        this.player.getForwardSpeedRatio(),
        this.player.wheelieActive,
        this.player.isRiding,
      );

      this.sound.updateMotorHum(
        this.player.getForwardSpeedRatio(),
        this.player.isRiding && !this.player.isWipedOut && !controlsLocked,
        this.player.currentVehicle,
      );
    }

    this.renderer.render(this.scene, this.camera);

    const prompts = this.computePrompts();
    const hudState: HudState = {
      mode: this.mode,
      modal: this.modal,
      coins: this.save.coins,
      visitedCount: this.save.visitedLandmarks.length,
      totalLandmarks: LANDMARKS.length,
      currentZone: this.getCurrentZoneName(),
      timeOfDay: this.timeOfDay,
      muted: this.sound.isMuted(),
      isRiding: this.player.isRiding,
      currentVehicle: this.player.currentVehicle,
      unlockedVehicles: this.save.unlockedVehicles,
      speedKmh: this.player.getSpeedKmh(),
      wheelieActive: this.player.wheelieActive,
      wheelieSeconds: this.player.wheelieSeconds,
      wheelieDanger: this.player.wheelieDanger,
      bestWheelieSeconds: this.save.bestWheelieSeconds,
      deliveriesCompleted: this.save.deliveriesCompleted,
      fishCaught: this.save.fishCaught,
      wipeouts: this.save.wipeouts,
      isWipedOut: this.player.isWipedOut,
      wipeoutReason: this.player.wipeoutReason,
      wipeoutRespawnIn: this.player.wipeoutTimer,
      activeDelivery: this.activeDelivery,
      buffs: this.buffs,
      primaryPrompt: prompts.primary,
      secondaryPrompt: prompts.secondary,
      playerX: this.player.position.x,
      playerZ: this.player.position.z,
      playerYaw: this.player.yaw,
      minimapMarkers: LANDMARKS.map((lm) => ({
        x: lm.x,
        z: lm.z,
        color: lm.color,
        visited: this.save.visitedLandmarks.includes(lm.id),
        isDeliveryTarget: this.activeDelivery?.targetId === lm.id,
      })),
      bubbles:
        this.mode === 'playing'
          ? this.traffic.getNearbyBubbles(
              this.player.position,
              this.camera,
              window.innerWidth,
              window.innerHeight,
            )
          : [],
      fishing: this.modal === 'fishing' ? this.fishingGame.state : null,
      showTouchControls: this.showTouchControls,
      toast: this.toast,
    };
    this.ui.render(hudState);

    this.rafId = requestAnimationFrame(this.loop);
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.sound.dispose();
    this.renderer.dispose();
  }
}
