export type AmbientSoundId = 'off' | 'rain' | 'cafe' | 'ocean' | 'brown';

export interface AmbientPreset {
  id: AmbientSoundId;
  label: string;
  desc: string;
}

export const AMBIENT_PRESETS: AmbientPreset[] = [
  { id: 'rain', label: 'Mưa nhẹ', desc: 'Tĩnh tâm đọc & làm việc' },
  { id: 'cafe', label: 'Quán cafe', desc: 'Tiếng nền ấm nhẹ nhàng' },
  { id: 'ocean', label: 'Sóng biển', desc: 'Nhịp thở đều giảm mỏi' },
  { id: 'brown', label: 'Brown Noise', desc: 'Lọc tạp âm tập trung sâu' },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stopFns: Array<() => void> = [];
  private activeId: AmbientSoundId = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown', seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const output = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        if (type === 'white') {
          output[i] = white * 0.45;
        } else if (type === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        } else {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          output[i] = lastOut * 2.4;
        }
      }
    }
    return buffer;
  }

  public stop(): void {
    for (const fn of this.stopFns) {
      try {
        fn();
      } catch {
        // ignore audio stop errors
      }
    }
    this.stopFns = [];
    this.activeId = 'off';
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      } catch {
        // ignore
      }
    }
  }

  public play(id: AmbientSoundId, volume?: number): void {
    if (typeof volume === 'number') {
      this.volume = Math.min(1, Math.max(0.05, volume));
    }
    if (id === 'off') {
      this.stop();
      return;
    }
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.activeId = id;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.001, now);
    this.masterGain.gain.setTargetAtTime(this.volume, now, 0.25);

    if (id === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 320;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;

      src.connect(hp);
      hp.connect(lp);
      lp.connect(this.masterGain);
      src.start();
      this.stopFns.push(() => {
        src.stop();
        src.disconnect();
      });
    } else if (id === 'brown') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 5);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 520;

      src.connect(lp);
      lp.connect(this.masterGain);
      src.start();
      this.stopFns.push(() => {
        src.stop();
        src.disconnect();
      });
    } else if (id === 'ocean') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 6);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.13; // ~7.7s slow gentle wave cycle
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 420;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      src.connect(lp);
      lp.connect(this.masterGain);
      src.start();
      lfo.start();
      this.stopFns.push(() => {
        src.stop();
        lfo.stop();
        src.disconnect();
        lfo.disconnect();
      });
    } else if (id === 'cafe') {
      // Warm soft room tone + subtle slow murmur modulation
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 6);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 480;
      bp.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.25;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = 132;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.025;

      src.connect(bp);
      bp.connect(this.masterGain);
      hum.connect(humGain);
      humGain.connect(this.masterGain);
      src.start();
      lfo.start();
      hum.start();
      this.stopFns.push(() => {
        src.stop();
        lfo.stop();
        hum.stop();
        src.disconnect();
      });
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0.05, volume));
    if (this.ctx && this.masterGain && this.activeId !== 'off') {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getState(): { activeId: AmbientSoundId; volume: number } {
    return { activeId: this.activeId, volume: this.volume };
  }
}

export const ambientAudio = new AmbientAudioEngine();
