import type { VehicleType } from './types';

export class SoundSystem {
  private ctx: AudioContext | null = null;
  private muted = false;
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.setupMotorHum();
    } catch {
      this.ctx = null;
    }
  }

  private setupMotorHum(): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 65;
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.motorOsc = osc;
    this.motorGain = gain;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted && this.motorGain && this.ctx) {
      this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  updateMotorHum(speedRatio: number, isRiding: boolean, vehicleType: VehicleType): void {
    if (!this.ctx || !this.motorOsc || !this.motorGain) return;
    const now = this.ctx.currentTime;
    if (this.muted || !isRiding || speedRatio < 0.04) {
      this.motorGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = vehicleType === 'ebike' ? 92 : vehicleType === 'trike' ? 58 : 42;
    const span = vehicleType === 'ebike' ? 165 : vehicleType === 'trike' ? 88 : 26;
    const vol = vehicleType === 'buffalo' ? 0.015 * speedRatio : 0.03 * Math.min(1, speedRatio + 0.2);
    this.motorOsc.type = vehicleType === 'trike' ? 'sawtooth' : 'triangle';
    this.motorOsc.frequency.setTargetAtTime(baseFreq + span * speedRatio, now, 0.06);
    this.motorGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playHorn(vehicleType: VehicleType): void {
    if (vehicleType === 'ebike') {
      // Iconic double beep
      this.tone(720, 740, 0.09, 'square', 0.06, 0);
      this.tone(720, 740, 0.11, 'square', 0.06, 0.12);
    } else if (vehicleType === 'trike') {
      // Low cargo trike horn
      this.tone(240, 225, 0.22, 'sawtooth', 0.06, 0);
      this.tone(300, 285, 0.22, 'sawtooth', 0.04, 0);
    } else {
      // Water buffalo moo sweep
      this.tone(135, 92, 0.55, 'sawtooth', 0.08, 0);
      this.tone(110, 78, 0.45, 'triangle', 0.06, 0.08);
    }
  }

  playWheeliePop(): void {
    this.tone(220, 440, 0.12, 'triangle', 0.07, 0);
  }

  playCoin(): void {
    this.tone(880, 1175, 0.09, 'sine', 0.08, 0);
    this.tone(1320, 1568, 0.16, 'sine', 0.08, 0.07);
  }

  playCheckin(): void {
    this.tone(523, 523, 0.11, 'triangle', 0.08, 0);
    this.tone(659, 659, 0.11, 'triangle', 0.08, 0.1);
    this.tone(784, 1046, 0.24, 'triangle', 0.09, 0.2);
  }

  playEat(): void {
    this.tone(420, 560, 0.08, 'sine', 0.07, 0);
    this.tone(480, 680, 0.1, 'sine', 0.07, 0.1);
    this.tone(660, 880, 0.14, 'triangle', 0.07, 0.2);
  }

  playFishCatch(): void {
    this.tone(587, 784, 0.1, 'sine', 0.08, 0);
    this.tone(784, 1046, 0.14, 'triangle', 0.08, 0.09);
    this.tone(1046, 1318, 0.22, 'sine', 0.09, 0.18);
  }

  playCrash(): void {
    this.tone(180, 48, 0.28, 'sawtooth', 0.12, 0);
    this.tone(110, 38, 0.35, 'square', 0.07, 0.04);
  }

  playSplash(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.38);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.35);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  dispose(): void {
    try {
      this.motorOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore audio teardown errors
    }
    this.ctx = null;
    this.motorOsc = null;
    this.motorGain = null;
  }
}
