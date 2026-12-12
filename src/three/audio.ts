import { SfxType, StudioMode } from '../types/story';

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private dest: MediaStreamAudioDestinationNode | null = null;
  private masterBus: GainNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;

  public ensureContext(): {
    ctx: AudioContext;
    dest: MediaStreamAudioDestinationNode;
    master: GainNode;
  } {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.dest = this.ctx.createMediaStreamDestination();

      // Master Broadcast Chain: Presence Clarity EQ -> Dynamics Compressor -> Speakers & Stream
      const clarityEq = this.ctx.createBiquadFilter();
      clarityEq.type = 'highshelf';
      clarityEq.frequency.value = 3200;
      clarityEq.gain.value = 3.5;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;

      this.masterBus = this.ctx.createGain();
      this.masterBus.gain.value = 1.05;

      this.masterBus.connect(clarityEq);
      clarityEq.connect(compressor);
      compressor.connect(this.ctx.destination);
      compressor.connect(this.dest);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return { ctx: this.ctx, dest: this.dest!, master: this.masterBus! };
  }

  public getStream(): MediaStream | null {
    const { dest } = this.ensureContext();
    return dest.stream;
  }

  public stopVoice(): void {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // ignore if already stopped
      }
      this.activeSource.disconnect();
      this.activeSource = null;
    }
  }

  public async playDataUrl(dataUrl: string): Promise<void> {
    this.stopVoice();
    const { ctx, master } = this.ensureContext();
    const res = await fetch(dataUrl);
    const arrayBuffer = await res.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 1.15;
    src.connect(voiceGain);
    voiceGain.connect(master);
    src.start(0);
    this.activeSource = src;
  }

  public playStyleAmbience(mode: StudioMode, durationSec = 4.5): void {
    const { ctx, master } = this.ensureContext();
    const now = ctx.currentTime;

    if (mode === '2d_poetic') {
      this.playPoeticPhrase(durationSec);
      return;
    }

    // Subtle harmonic ambient bed matched to visual genre (never overpowers voice)
    const freqs =
      mode === 'gothic'
        ? [146.83, 220, 261.63]
        : mode === 'steampunk'
          ? [196, 293.66, 392]
          : mode === 'fantasy' || mode === 'fractal' || mode === 'particle'
            ? [261.63, 329.63, 392, 523.25]
            : mode === 'historical'
              ? [220, 293.66, 329.63, 440]
              : [261.63, 392];

    const step = Math.max(0.55, durationSec / 5);
    for (let i = 0; i < 4; i++) {
      const t = now + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = mode === 'steampunk' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i % freqs.length], t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + step * 0.9);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + step);
    }
  }

  public playSfx(type: SfxType): void {
    if (type === 'none') return;
    const { ctx, master } = this.ensureContext();
    const now = ctx.currentTime;

    if (type === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'whoosh') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.5);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.56);
    } else if (type === 'alarm') {
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.22;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.setValueAtTime(520, t + 0.1);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + 0.2);
      }
    } else if (type === 'ufo') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      lfo.frequency.setValueAtTime(9, now);
      lfoGain.gain.setValueAtTime(75, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(gain);
      gain.connect(master);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.86);
      osc.stop(now + 0.86);
    } else if (type === 'chime') {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + 0.46);
      });
    } else if (type === 'celebrate') {
      const notes = [293.66, 369.99, 440, 587.33];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + 0.46);
      });
    }
  }

  public playPoeticPhrase(durationSec = 4.5): void {
    const { ctx, master } = this.ensureContext();
    const now = ctx.currentTime;

    const scale = [293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 329.63, 293.66];
    const step = 0.55;
    const count = Math.max(4, Math.floor(durationSec / step));

    for (let i = 0; i < count; i++) {
      const t = now + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(scale[i % scale.length], t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.54);
    }
  }
}

export const studioAudio = new StudioAudioEngine();
