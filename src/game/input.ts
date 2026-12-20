import type { InputState } from './types';

export class InputManager {
  private readonly keys = new Set<string>();
  private readonly touchFlags = new Map<string, boolean>();
  private interactQueued = false;
  private mountQueued = false;
  private hornQueued = false;
  private timeQueued = false;
  private resetQueued = false;
  private muteQueued = false;

  private dragActive = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private dragDeltaX = 0;
  private dragDeltaY = 0;

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearAll);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (!e.repeat) {
      if (code === 'KeyE') this.interactQueued = true;
      if (code === 'KeyF') this.mountQueued = true;
      if (code === 'KeyH') this.hornQueued = true;
      if (code === 'KeyT') this.timeQueued = true;
      if (code === 'KeyR') this.resetQueued = true;
      if (code === 'KeyM') this.muteQueued = true;
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) this.clearAll();
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.dragActive = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragActive) return;
    this.dragDeltaX += e.clientX - this.lastPointerX;
    this.dragDeltaY += e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerUp = (): void => {
    this.dragActive = false;
  };

  setTouchFlag(name: string, active: boolean): void {
    this.touchFlags.set(name, active);
  }

  queueAction(action: 'interact' | 'mount' | 'horn' | 'time' | 'reset' | 'mute'): void {
    if (action === 'interact') this.interactQueued = true;
    else if (action === 'mount') this.mountQueued = true;
    else if (action === 'horn') this.hornQueued = true;
    else if (action === 'time') this.timeQueued = true;
    else if (action === 'reset') this.resetQueued = true;
    else if (action === 'mute') this.muteQueued = true;
  }

  clearAll = (): void => {
    this.keys.clear();
    this.touchFlags.clear();
    this.dragActive = false;
  };

  consumeState(): InputState {
    const k = (code: string) => this.keys.has(code);
    const t = (name: string) => Boolean(this.touchFlags.get(name));

    const state: InputState = {
      forward: k('KeyW') || k('ArrowUp') || t('forward'),
      backward: k('KeyS') || k('ArrowDown') || t('backward'),
      left: k('KeyA') || k('ArrowLeft') || t('left'),
      right: k('KeyD') || k('ArrowRight') || t('right'),
      sprint: k('ShiftLeft') || k('ShiftRight') || t('sprint'),
      jumpOrWheelie: k('Space') || t('wheelie'),
      interactPressed: this.interactQueued,
      mountPressed: this.mountQueued,
      hornPressed: this.hornQueued,
      timeTogglePressed: this.timeQueued,
      resetPressed: this.resetQueued,
      muteTogglePressed: this.muteQueued,
      pointerDragDeltaX: this.dragDeltaX,
      pointerDragDeltaY: this.dragDeltaY,
    };

    this.interactQueued = false;
    this.mountQueued = false;
    this.hornQueued = false;
    this.timeQueued = false;
    this.resetQueued = false;
    this.muteQueued = false;
    this.dragDeltaX = 0;
    this.dragDeltaY = 0;

    return state;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearAll);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }
}
