import type { FoodItem, HudState, VehicleType } from './types';
import { FOOD_MENU, VEHICLE_SHOP } from './types';
import { RIVER_POINTS, ROADS } from './data/tiandongMapData';

export interface UiCallbacks {
  onStartGame: () => void;
  onToggleTimeOfDay: () => void;
  onToggleMute: () => void;
  onOpenModal: (modal: 'none' | 'food' | 'garage' | 'fishing' | 'controls') => void;
  onBuyFood: (item: FoodItem) => void;
  onSelectOrBuyVehicle: (type: VehicleType) => void;
  onFishingReel: () => void;
  onFishingRestart: () => void;
  onPromptAction: (action: string) => void;
  onTouchFlag: (name: string, active: boolean) => void;
  onToggleTouch: () => void;
  onRespawn: () => void;
}

const TIME_LABELS = {
  day: '☀ 白天',
  sunset: '🌇 黄昏',
  night: '🌙 夜市',
} as const;

const VEHICLE_LABELS: Record<VehicleType, string> = {
  ebike: '电驴',
  trike: '三马仔',
  buffalo: '大水牛',
};

export class GameUI {
  private readonly root: HTMLElement;
  private readonly cb: UiCallbacks;

  private titleOverlay!: HTMLElement;
  private hudLayer!: HTMLElement;
  private minimapCanvas!: HTMLCanvasElement;
  private minimapCtx!: CanvasRenderingContext2D;
  private zoneText!: HTMLElement;
  private coinsVal!: HTMLElement;
  private landmarksVal!: HTMLElement;
  private deliveryCard!: HTMLElement;
  private deliveryText!: HTMLElement;
  private deliveryTimer!: HTMLElement;
  private buffBar!: HTMLElement;
  private timeBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private promptsBox!: HTMLElement;
  private speedCluster!: HTMLElement;
  private speedVal!: HTMLElement;
  private vehicleTag!: HTMLElement;
  private wheelieWrap!: HTMLElement;
  private wheelieFill!: HTMLElement;
  private wheelieText!: HTMLElement;
  private toastEl!: HTMLElement;
  private wipeoutOverlay!: HTMLElement;
  private wipeoutReasonEl!: HTMLElement;
  private wipeoutCountEl!: HTMLElement;
  private bubbleLayer!: HTMLElement;
  private modalBackdrop!: HTMLElement;
  private modalContent!: HTMLElement;
  private touchLayer!: HTMLElement;

  private lastToastId = -1;
  private renderedModalKey = '';
  private renderedPromptsKey = '';

  constructor(root: HTMLElement, callbacks: UiCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.buildDom();
  }

  private buildDom(): void {
    this.root.innerHTML = `
      <div class="td-bubbles" id="td-bubbles"></div>

      <section class="td-title" id="td-title">
        <div class="td-title-card">
          <div class="td-title-badge">广西 · 百色 · 平马镇</div>
          <h1 class="td-title-heading">网上田东</h1>
          <p class="td-title-sub">TianDong Online · 3D 开放世界漫游</p>
          <p class="td-title-desc">
            骑电驴一键翘头逛芒果大道，开三马仔跑单送桂七，傍晚克庆平路夜市嗦卷筒粉，右江平马码头甩竿钓江鲫！
          </p>
          <div class="td-title-actions">
            <button type="button" class="td-btn td-btn-primary" id="td-start-btn">开始逛田东</button>
            <button type="button" class="td-btn td-btn-ghost" id="td-title-help-btn">操作说明</button>
          </div>
          <div class="td-title-hints">
            <span><kbd>WASD</kbd> 移动</span>
            <span><kbd>F</kbd> 上/下车</span>
            <span><kbd>Space</kbd> 翘头/跳跃</span>
            <span><kbd>E</kbd> 互动</span>
            <span><kbd>T</kbd> 昼夜</span>
          </div>
        </div>
      </section>

      <div class="td-hud" id="td-hud" hidden>
        <div class="td-hud-tl">
          <div class="td-minimap-wrap">
            <canvas id="td-minimap" width="144" height="144"></canvas>
            <div class="td-zone-pill" id="td-zone">芒果大道</div>
          </div>
          <div class="td-delivery-card" id="td-delivery" hidden>
            <span class="td-delivery-dot"></span>
            <span id="td-delivery-text"></span>
            <span class="td-num td-delivery-timer" id="td-delivery-timer"></span>
          </div>
          <div class="td-buffs" id="td-buffs"></div>
        </div>

        <div class="td-hud-tr">
          <div class="td-stat-strip">
            <div class="td-stat" title="零花钱">
              <span class="td-stat-icon">¥</span>
              <span class="td-num" id="td-coins">60</span>
            </div>
            <div class="td-stat" title="已打卡地标">
              <span class="td-stat-icon">📍</span>
              <span class="td-num" id="td-landmarks">0/9</span>
            </div>
          </div>
          <div class="td-tool-row">
            <button type="button" class="td-tool-btn" id="td-garage-btn" title="载具车库">🛵 车库</button>
            <button type="button" class="td-tool-btn" id="td-time-btn" title="切换昼夜 (T)">☀ 白天</button>
            <button type="button" class="td-tool-btn" id="td-mute-btn" title="音效开关 (M)">🔊</button>
            <button type="button" class="td-tool-btn" id="td-help-btn" title="操作说明">?</button>
            <button type="button" class="td-tool-btn td-touch-toggle" id="td-touch-btn" title="触控按键">📱</button>
          </div>
        </div>

        <div class="td-toast" id="td-toast" hidden></div>

        <div class="td-hud-bc">
          <div class="td-prompts" id="td-prompts"></div>
          <div class="td-speed-cluster" id="td-speed-cluster" hidden>
            <div class="td-speed-main">
              <span class="td-speed-num td-num" id="td-speed-val">0</span>
              <span class="td-speed-unit">km/h</span>
              <span class="td-vehicle-tag" id="td-vehicle-tag">电驴</span>
            </div>
            <div class="td-wheelie-wrap" id="td-wheelie-wrap" hidden>
              <div class="td-wheelie-label">
                <span>翘头平衡</span>
                <span class="td-num" id="td-wheelie-text">0.0s</span>
              </div>
              <div class="td-wheelie-track">
                <div class="td-wheelie-fill" id="td-wheelie-fill"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="td-touch-layer" id="td-touch-layer" hidden>
          <div class="td-touch-dpad">
            <button type="button" class="td-pad-btn td-pad-up" data-touch="forward">▲</button>
            <button type="button" class="td-pad-btn td-pad-left" data-touch="left">◀</button>
            <button type="button" class="td-pad-btn td-pad-down" data-touch="backward">▼</button>
            <button type="button" class="td-pad-btn td-pad-right" data-touch="right">▶</button>
          </div>
          <div class="td-touch-actions">
            <button type="button" class="td-act-btn td-act-wheelie" data-touch="wheelie">翘头/跳</button>
            <button type="button" class="td-act-btn" data-action="mount">上/下车</button>
            <button type="button" class="td-act-btn" data-action="interact">互动</button>
            <button type="button" class="td-act-btn" data-action="horn">喇叭</button>
          </div>
        </div>
      </div>

      <div class="td-wipeout" id="td-wipeout" hidden>
        <div class="td-wipeout-banner">
          <div class="td-wipeout-badge">🚑 田东县人民医院急救中</div>
          <h2 id="td-wipeout-reason">翻车啦！</h2>
          <p class="td-num" id="td-wipeout-count">2 秒后出院（按空格立即复活）</p>
          <button type="button" class="td-btn td-btn-primary" id="td-respawn-btn">立即出院</button>
        </div>
      </div>

      <div class="td-modal-backdrop" id="td-modal-backdrop" hidden>
        <div class="td-modal-panel" id="td-modal-content"></div>
      </div>
    `;

    this.titleOverlay = this.root.querySelector('#td-title')!;
    this.hudLayer = this.root.querySelector('#td-hud')!;
    this.minimapCanvas = this.root.querySelector('#td-minimap')!;
    this.minimapCtx = this.minimapCanvas.getContext('2d')!;
    this.zoneText = this.root.querySelector('#td-zone')!;
    this.coinsVal = this.root.querySelector('#td-coins')!;
    this.landmarksVal = this.root.querySelector('#td-landmarks')!;
    this.deliveryCard = this.root.querySelector('#td-delivery')!;
    this.deliveryText = this.root.querySelector('#td-delivery-text')!;
    this.deliveryTimer = this.root.querySelector('#td-delivery-timer')!;
    this.buffBar = this.root.querySelector('#td-buffs')!;
    this.timeBtn = this.root.querySelector('#td-time-btn')!;
    this.muteBtn = this.root.querySelector('#td-mute-btn')!;
    this.promptsBox = this.root.querySelector('#td-prompts')!;
    this.speedCluster = this.root.querySelector('#td-speed-cluster')!;
    this.speedVal = this.root.querySelector('#td-speed-val')!;
    this.vehicleTag = this.root.querySelector('#td-vehicle-tag')!;
    this.wheelieWrap = this.root.querySelector('#td-wheelie-wrap')!;
    this.wheelieFill = this.root.querySelector('#td-wheelie-fill')!;
    this.wheelieText = this.root.querySelector('#td-wheelie-text')!;
    this.toastEl = this.root.querySelector('#td-toast')!;
    this.wipeoutOverlay = this.root.querySelector('#td-wipeout')!;
    this.wipeoutReasonEl = this.root.querySelector('#td-wipeout-reason')!;
    this.wipeoutCountEl = this.root.querySelector('#td-wipeout-count')!;
    this.bubbleLayer = this.root.querySelector('#td-bubbles')!;
    this.modalBackdrop = this.root.querySelector('#td-modal-backdrop')!;
    this.modalContent = this.root.querySelector('#td-modal-content')!;
    this.touchLayer = this.root.querySelector('#td-touch-layer')!;

    // Event bindings
    this.root.querySelector('#td-start-btn')!.addEventListener('click', () => this.cb.onStartGame());
    this.root.querySelector('#td-title-help-btn')!.addEventListener('click', () => this.cb.onOpenModal('controls'));
    this.root.querySelector('#td-garage-btn')!.addEventListener('click', () => this.cb.onOpenModal('garage'));
    this.timeBtn.addEventListener('click', () => this.cb.onToggleTimeOfDay());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.root.querySelector('#td-help-btn')!.addEventListener('click', () => this.cb.onOpenModal('controls'));
    this.root.querySelector('#td-touch-btn')!.addEventListener('click', () => this.cb.onToggleTouch());
    this.root.querySelector('#td-respawn-btn')!.addEventListener('click', () => this.cb.onRespawn());

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) this.cb.onOpenModal('none');
    });

    // Touch controls with full cancel safety
    this.touchLayer.querySelectorAll<HTMLButtonElement>('[data-touch]').forEach((btn) => {
      const flag = btn.dataset.touch!;
      const release = () => {
        btn.classList.remove('active');
        this.cb.onTouchFlag(flag, false);
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('active');
        this.cb.onTouchFlag(flag, true);
      });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
    });
    this.touchLayer.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      const action = btn.dataset.action!;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.cb.onPromptAction(action);
      });
    });
  }

  render(state: HudState): void {
    const isPlaying = state.mode === 'playing';
    this.titleOverlay.hidden = isPlaying;
    this.hudLayer.hidden = !isPlaying;
    this.touchLayer.hidden = !isPlaying || !state.showTouchControls;

    if (isPlaying) {
      this.zoneText.textContent = state.currentZone;
      this.coinsVal.textContent = String(state.coins);
      this.landmarksVal.textContent = `${state.visitedCount}/${state.totalLandmarks}`;
      this.timeBtn.textContent = TIME_LABELS[state.timeOfDay];
      this.muteBtn.textContent = state.muted ? '🔇' : '🔊';

      if (state.activeDelivery) {
        this.deliveryCard.hidden = false;
        this.deliveryText.textContent = `送【${state.activeDelivery.cargoName}】→ ${state.activeDelivery.targetName}`;
        this.deliveryTimer.textContent = `${Math.ceil(state.activeDelivery.timeRemaining)}s`;
      } else {
        this.deliveryCard.hidden = true;
      }

      const buffPills: string[] = [];
      if (state.buffs.speedRemaining > 0) {
        buffPills.push(`<span class="td-buff-pill speed">⚡ 提速 ${Math.ceil(state.buffs.speedRemaining)}s</span>`);
      }
      if (state.buffs.wheelieStableRemaining > 0) {
        buffPills.push(`<span class="td-buff-pill stable">🛡 防翻 ${Math.ceil(state.buffs.wheelieStableRemaining)}s</span>`);
      }
      this.buffBar.innerHTML = buffPills.join('');

      // Speedometer & Wheelie bar
      this.speedCluster.hidden = !state.isRiding;
      if (state.isRiding) {
        this.speedVal.textContent = String(state.speedKmh);
        this.vehicleTag.textContent = VEHICLE_LABELS[state.currentVehicle];
        const showWheelie = state.currentVehicle === 'ebike' && (state.wheelieActive || state.wheelieDanger > 0.05);
        this.wheelieWrap.hidden = !showWheelie;
        if (showWheelie) {
          this.wheelieText.textContent = `${state.wheelieSeconds.toFixed(1)}s`;
          const pct = Math.min(100, Math.round(state.wheelieDanger * 100));
          this.wheelieFill.style.width = `${pct}%`;
          this.wheelieFill.style.background =
            pct > 75 ? '#ef4444' : pct > 45 ? '#f59e0b' : '#2ecc71';
        }
      }

      // Context interaction prompts (diff by key so click events are never dropped mid-frame)
      const prompts = [state.primaryPrompt, state.secondaryPrompt].filter(Boolean);
      const promptsKey = prompts.map((p) => `${p!.key}:${p!.action}:${p!.label}`).join('|');
      if (promptsKey !== this.renderedPromptsKey) {
        this.renderedPromptsKey = promptsKey;
        this.promptsBox.innerHTML = prompts
          .map(
            (p) =>
              `<button type="button" class="td-prompt-pill" data-p-action="${p!.action}">
                <kbd>${p!.key}</kbd><span>${p!.label}</span>
              </button>`,
          )
          .join('');
        this.promptsBox.querySelectorAll<HTMLButtonElement>('[data-p-action]').forEach((btn) => {
          btn.addEventListener('click', () => this.cb.onPromptAction(btn.dataset.pAction!));
        });
      }

      this.drawMinimap(state);
      this.renderBubbles(state);
    } else {
      this.bubbleLayer.innerHTML = '';
    }

    // Toast
    if (state.toast && state.toast.id !== this.lastToastId) {
      this.lastToastId = state.toast.id;
      this.toastEl.hidden = false;
      this.toastEl.className = `td-toast tone-${state.toast.tone}`;
      this.toastEl.innerHTML = `<strong>${state.toast.title}</strong>${state.toast.detail ? `<span>${state.toast.detail}</span>` : ''}`;
    } else if (!state.toast) {
      this.toastEl.hidden = true;
    }

    // Wipeout hospital overlay
    this.wipeoutOverlay.hidden = !state.isWipedOut;
    if (state.isWipedOut) {
      this.wipeoutReasonEl.textContent = state.wipeoutReason;
      this.wipeoutCountEl.textContent = `${Math.max(0, state.wipeoutRespawnIn).toFixed(1)} 秒后出院（按空格立即复活）`;
    }

    // Modals
    this.renderModal(state);
  }

  private renderBubbles(state: HudState): void {
    if (state.modal !== 'none' || state.isWipedOut) {
      this.bubbleLayer.innerHTML = '';
      return;
    }
    this.bubbleLayer.innerHTML = state.bubbles
      .map(
        (b) =>
          `<div class="td-bubble" style="transform:translate(${Math.round(b.screenX)}px,${Math.round(b.screenY)}px) translate(-50%,-100%)">${b.text}</div>`,
      )
      .join('');
  }

  private renderModal(state: HudState): void {
    if (state.modal === 'none') {
      this.modalBackdrop.hidden = true;
      this.renderedModalKey = '';
      return;
    }
    this.modalBackdrop.hidden = false;

    if (state.modal === 'fishing' && state.fishing) {
      const f = state.fishing;
      // Fishing updates continuously every frame
      const cursorPct = (f.cursorPos * 100).toFixed(1);
      const startPct = (f.targetStart * 100).toFixed(1);
      const widthPct = ((f.targetEnd - f.targetStart) * 100).toFixed(1);
      this.renderedModalKey = 'fishing';
      this.modalContent.innerHTML = `
        <div class="td-modal-head">
          <h3>🎣 右江平马码头 · 垂钓</h3>
          <button type="button" class="td-close-btn" id="td-m-close">✕</button>
        </div>
        <p class="td-modal-msg">${f.message}</p>
        <div class="td-fish-bar">
          <div class="td-fish-sweet" style="left:${startPct}%;width:${widthPct}%"></div>
          <div class="td-fish-cursor" style="left:${cursorPct}%"></div>
        </div>
        ${f.lastCatch ? `<div class="td-fish-result">「${f.lastCatch.desc}」</div>` : ''}
        <div class="td-modal-foot">
          ${
            f.phase === 'result'
              ? `<button type="button" class="td-btn td-btn-primary" id="td-fish-again">再抛一竿</button>`
              : `<button type="button" class="td-btn td-btn-primary" id="td-fish-reel">收竿！</button>`
          }
          <button type="button" class="td-btn td-btn-ghost" id="td-m-close2">离开码头</button>
        </div>
      `;
      this.modalContent.querySelector('#td-m-close')!.addEventListener('click', () => this.cb.onOpenModal('none'));
      this.modalContent.querySelector('#td-m-close2')!.addEventListener('click', () => this.cb.onOpenModal('none'));
      this.modalContent.querySelector('#td-fish-reel')?.addEventListener('click', () => this.cb.onFishingReel());
      this.modalContent.querySelector('#td-fish-again')?.addEventListener('click', () => this.cb.onFishingRestart());
      return;
    }

    const key = `${state.modal}:${state.coins}:${state.unlockedVehicles.join(',')}:${state.currentVehicle}:${state.deliveriesCompleted}:${state.fishCaught}:${state.wipeouts}:${state.bestWheelieSeconds.toFixed(1)}`;
    if (this.renderedModalKey === key) return;
    this.renderedModalKey = key;

    if (state.modal === 'food') {
      this.modalContent.innerHTML = `
        <div class="td-modal-head">
          <h3>🍜 庆平路美食街 · 平马夜市</h3>
          <button type="button" class="td-close-btn" id="td-m-close">✕</button>
        </div>
        <p class="td-modal-msg">当前零花钱：<strong class="td-num">¥${state.coins}</strong> · 嗦粉吃酸嘢可获提速与翘头防翻加成！</p>
        <div class="td-shop-grid">
          ${FOOD_MENU.map(
            (item) => `
            <div class="td-shop-card">
              <div class="td-shop-top">
                <strong style="color:${item.accent}">${item.name}</strong>
                <span class="td-num">¥${item.price}</span>
              </div>
              <p>${item.desc}</p>
              <button type="button" class="td-btn td-btn-sm ${state.coins >= item.price ? 'td-btn-primary' : 'td-btn-disabled'}" data-food="${item.id}" ${state.coins >= item.price ? '' : 'disabled'}>
                ${state.coins >= item.price ? '来一份' : '余额不足'}
              </button>
            </div>
          `,
          ).join('')}
        </div>
      `;
      this.modalContent.querySelector('#td-m-close')!.addEventListener('click', () => this.cb.onOpenModal('none'));
      this.modalContent.querySelectorAll<HTMLButtonElement>('[data-food]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = FOOD_MENU.find((f) => f.id === btn.dataset.food);
          if (found) this.cb.onBuyFood(found);
        });
      });
    } else if (state.modal === 'garage') {
      this.modalContent.innerHTML = `
        <div class="td-modal-head">
          <h3>🛵 田东载具车库</h3>
          <button type="button" class="td-close-btn" id="td-m-close">✕</button>
        </div>
        <p class="td-modal-msg">当前零花钱：<strong class="td-num">¥${state.coins}</strong> · 跑芒果单或右江钓鱼攒钱解锁神兽！</p>
        <div class="td-shop-grid">
          ${VEHICLE_SHOP.map((v) => {
            const owned = state.unlockedVehicles.includes(v.type);
            const active = state.isRiding && state.currentVehicle === v.type;
            const canBuy = state.coins >= v.price;
            return `
              <div class="td-shop-card ${active ? 'is-active' : ''}">
                <div class="td-shop-top">
                  <strong>${v.name}</strong>
                  <span class="td-tag">${v.tag}</span>
                </div>
                <p>${v.desc}</p>
                <div class="td-shop-meta td-num">极速 ${v.maxSpeedKmh} km/h · ${v.canWheelie ? '支持翘头' : '超稳防翻'}</div>
                <button type="button" class="td-btn td-btn-sm ${owned || canBuy ? 'td-btn-primary' : 'td-btn-disabled'}" data-veh="${v.type}" ${owned || canBuy ? '' : 'disabled'}>
                  ${active ? '正在骑乘' : owned ? '一键召唤上车' : `¥${v.price} 解锁`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="td-stats-row td-num">
          <span>跑单完成：${state.deliveriesCompleted}</span>
          <span>钓起次数：${state.fishCaught}</span>
          <span>最长翘头：${state.bestWheelieSeconds.toFixed(1)}s</span>
          <span>进医院：${state.wipeouts}</span>
        </div>
      `;
      this.modalContent.querySelector('#td-m-close')!.addEventListener('click', () => this.cb.onOpenModal('none'));
      this.modalContent.querySelectorAll<HTMLButtonElement>('[data-veh]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.cb.onSelectOrBuyVehicle(btn.dataset.veh as VehicleType);
        });
      });
    } else if (state.modal === 'controls') {
      this.modalContent.innerHTML = `
        <div class="td-modal-head">
          <h3>📖 操作说明 · 网上田东 MVP</h3>
          <button type="button" class="td-close-btn" id="td-m-close">✕</button>
        </div>
        <div class="td-help-list">
          <div><kbd>W A S D</kbd> / <kbd>↑ ↓ ← →</kbd><span>移动 / 骑行转向</span></div>
          <div><kbd>Shift</kbd><span>加速冲刺</span></div>
          <div><kbd>F</kbd><span>上 / 下 nearby 载具（电驴 / 三马仔 / 水牛）</span></div>
          <div><kbd>Space</kbd><span>步行跳跃 · 骑电驴时按住<strong>一键翘头</strong>（小心翻车！）</span></div>
          <div><kbd>E</kbd><span>地标互动：接芒果跑单 / 夜市嗦粉 / 码头钓鱼</span></div>
          <div><kbd>H</kbd><span>鸣笛 / 水牛哞叫</span></div>
          <div><kbd>T</kbd><span>切换白天 / 黄昏 / 夜市灯火</span></div>
          <div><kbd>R</kbd><span>一键回田东县人民医院</span></div>
          <div><kbd>鼠标拖拽</kbd><span>自由环顾镜头视角</span></div>
        </div>
        <div class="td-modal-foot">
          <button type="button" class="td-btn td-btn-primary" id="td-m-ok">知道了，出发！</button>
        </div>
      `;
      this.modalContent.querySelector('#td-m-close')!.addEventListener('click', () => this.cb.onOpenModal('none'));
      this.modalContent.querySelector('#td-m-ok')!.addEventListener('click', () => this.cb.onOpenModal('none'));
    }
  }

  private drawMinimap(state: HudState): void {
    const ctx = this.minimapCtx;
    const size = this.minimapCanvas.width;
    const halfSpan = 210; // Show ~420m real street neighborhood around player
    const scale = size / (halfSpan * 2);
    const toMapX = (wx: number) => (wx - state.playerX) * scale + size / 2;
    const toMapY = (wz: number) => (wz - state.playerZ) * scale + size / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#203328';
    ctx.fillRect(0, 0, size, size);

    // Real Youjiang River curve
    ctx.strokeStyle = '#268d96';
    ctx.lineWidth = Math.max(8, 34 * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    RIVER_POINTS.forEach(([rx, rz], i) => {
      if (i === 0) ctx.moveTo(toMapX(rx), toMapY(rz));
      else ctx.lineTo(toMapX(rx), toMapY(rz));
    });
    ctx.stroke();

    // Real OpenStreetMap road network
    ROADS.forEach((road) => {
      ctx.strokeStyle =
        road.tier === 'trunk'
          ? '#d9a441'
          : road.tier === 'primary'
            ? '#9aa5b1'
            : road.tier === 'secondary'
              ? '#7b8794'
              : '#52606d';
      ctx.lineWidth = Math.max(1.2, road.width * scale * 0.9);
      ctx.beginPath();
      road.points.forEach(([rx, rz], i) => {
        if (i === 0) ctx.moveTo(toMapX(rx), toMapY(rz));
        else ctx.lineTo(toMapX(rx), toMapY(rz));
      });
      ctx.stroke();
    });

    // Landmark pins (clamped to rim if far away like 田东北站 / G80收费站)
    state.minimapMarkers.forEach((m) => {
      let mx = toMapX(m.x);
      let my = toMapY(m.z);
      const pad = 7;
      const clamped = mx < pad || mx > size - pad || my < pad || my > size - pad;
      if (clamped && !m.isDeliveryTarget) return;
      if (clamped) {
        mx = Math.max(pad, Math.min(size - pad, mx));
        my = Math.max(pad, Math.min(size - pad, my));
      }
      ctx.beginPath();
      ctx.arc(mx, my, m.isDeliveryTarget ? 5.5 : 3.8, 0, Math.PI * 2);
      ctx.fillStyle = m.isDeliveryTarget ? '#ffd026' : m.visited ? '#6ee7b7' : m.color;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Player arrow at center
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-state.playerYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}
