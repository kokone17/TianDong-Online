export type VehicleType = 'ebike' | 'trike' | 'buffalo';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type GameMode = 'title' | 'playing';

export type ModalType = 'none' | 'food' | 'garage' | 'fishing' | 'controls';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  label?: string;
}

export interface LandmarkDef {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  trivia: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  signColor?: string;
  hasDeliveryPickup?: boolean;
  hasDeliveryDropoff?: boolean;
  hasFoodStall?: boolean;
  hasFishing?: boolean;
  isHospital?: boolean;
}

export interface DeliveryMission {
  cargoName: string;
  targetId: string;
  targetName: string;
  targetX: number;
  targetZ: number;
  timeRemaining: number;
  maxTime: number;
  reward: number;
}

export interface FoodItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  speedBonusSec: number;
  wheelieBonusSec: number;
  accent: string;
}

export interface VehicleShopItem {
  type: VehicleType;
  name: string;
  tag: string;
  desc: string;
  price: number;
  maxSpeedKmh: number;
  canWheelie: boolean;
}

export interface CatchItem {
  id: string;
  name: string;
  desc: string;
  reward: number;
  rarity: 'common' | 'rare' | 'funny' | 'legend';
}

export interface SaveData {
  coins: number;
  unlockedVehicles: VehicleType[];
  visitedLandmarks: string[];
  deliveriesCompleted: number;
  fishCaught: number;
  wipeouts: number;
  bestWheelieSeconds: number;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpOrWheelie: boolean;
  // One-shot triggers consumed each frame
  interactPressed: boolean;
  mountPressed: boolean;
  hornPressed: boolean;
  timeTogglePressed: boolean;
  resetPressed: boolean;
  muteTogglePressed: boolean;
  pointerDragDeltaX: number;
  pointerDragDeltaY: number;
}

export interface SpeechBubble {
  id: number;
  text: string;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface ActiveBuffs {
  speedRemaining: number;
  wheelieStableRemaining: number;
}

export interface InteractionPrompt {
  key: string;
  label: string;
  action: 'mount' | 'dismount' | 'delivery' | 'food' | 'fishing' | 'hospital' | 'deliver_dropoff';
}

export interface HudToast {
  id: number;
  title: string;
  detail?: string;
  tone: 'gold' | 'jade' | 'danger' | 'info';
}

export interface FishingUiState {
  phase: 'waiting' | 'active' | 'result';
  cursorPos: number; // 0..1
  targetStart: number;
  targetEnd: number;
  message: string;
  lastCatch?: CatchItem;
}

export interface MinimapMarker {
  x: number;
  z: number;
  color: string;
  visited?: boolean;
  isDeliveryTarget?: boolean;
  label?: string;
}

export interface HudState {
  mode: GameMode;
  modal: ModalType;
  coins: number;
  visitedCount: number;
  totalLandmarks: number;
  currentZone: string;
  timeOfDay: TimeOfDay;
  muted: boolean;
  isRiding: boolean;
  currentVehicle: VehicleType;
  unlockedVehicles: VehicleType[];
  speedKmh: number;
  wheelieActive: boolean;
  wheelieSeconds: number;
  wheelieDanger: number; // 0..1
  bestWheelieSeconds: number;
  deliveriesCompleted: number;
  fishCaught: number;
  wipeouts: number;
  isWipedOut: boolean;
  wipeoutReason: string;
  wipeoutRespawnIn: number;
  activeDelivery: DeliveryMission | null;
  buffs: ActiveBuffs;
  primaryPrompt: InteractionPrompt | null;
  secondaryPrompt: InteractionPrompt | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  minimapMarkers: MinimapMarker[];
  bubbles: SpeechBubble[];
  fishing: FishingUiState | null;
  showTouchControls: boolean;
  toast: HudToast | null;
}

export const FOOD_MENU: FoodItem[] = [
  {
    id: 'juantongfen',
    name: '黄记卷筒粉',
    desc: '薄皮裹豆角肉末，淋黄皮酱，电驴更稳！',
    price: 15,
    speedBonusSec: 12,
    wheelieBonusSec: 35,
    accent: '#f5b041',
  },
  {
    id: 'laoyoufen',
    name: '田东老友粉',
    desc: '酸笋豆豉爆炒加炸蛋，提速拉满！',
    price: 18,
    speedBonusSec: 40,
    wheelieBonusSec: 15,
    accent: '#e67e22',
  },
  {
    id: 'suanye',
    name: '桂西酸嘢',
    desc: '木瓜芒果腌制，酸辣脆爽超防翻车。',
    price: 12,
    speedBonusSec: 15,
    wheelieBonusSec: 45,
    accent: '#2ecc71',
  },
  {
    id: 'mangoslice',
    name: '鲜切桂七芒',
    desc: '平马镇当季香芒，一口回血精神抖擞。',
    price: 10,
    speedBonusSec: 25,
    wheelieBonusSec: 25,
    accent: '#f1c40f',
  },
];

export const VEHICLE_SHOP: VehicleShopItem[] = [
  {
    type: 'ebike',
    name: '田东电驴',
    tag: '经典街车',
    desc: '灵活轻快，按住空格一键翘头整活！',
    price: 0,
    maxSpeedKmh: 58,
    canWheelie: true,
  },
  {
    type: 'trike',
    name: '芒果三马仔',
    tag: '货运神器',
    desc: '后斗可装金黄芒果筐，稳如老狗不容易翻。',
    price: 200,
    maxSpeedKmh: 46,
    canWheelie: false,
  },
  {
    type: 'buffalo',
    name: '田东大水牛',
    tag: '镇县神兽',
    desc: '慢悠悠巡街，自带浑厚牛哞，绝对不翻车！',
    price: 500,
    maxSpeedKmh: 30,
    canWheelie: false,
  },
];

export const FISH_POOL: CatchItem[] = [
  {
    id: 'crucian',
    name: '右江江鲫',
    desc: '肉质鲜甜，适合拿克黄焖！',
    reward: 45,
    rarity: 'common',
  },
  {
    id: 'carp',
    name: '右江大青鱼',
    desc: '好家伙，拉竿差点把你拖下码头！',
    reward: 80,
    rarity: 'rare',
  },
  {
    id: 'mango_river',
    name: '落水金煌芒',
    desc: '上游漂下来的大芒果，洗洗还能吃！',
    reward: 30,
    rarity: 'funny',
  },
  {
    id: 'mirror',
    name: '神秘电驴后视镜',
    desc: '不知道哪个友仔翘头甩进江里的……',
    reward: 25,
    rarity: 'funny',
  },
  {
    id: 'king_fish',
    name: '传说右江鱼王',
    desc: '整条平马镇码头都轰动了！',
    reward: 160,
    rarity: 'legend',
  },
];
