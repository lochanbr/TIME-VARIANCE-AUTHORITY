import type { ExperienceWorldSpec } from "../data/experienceWorlds";

/**
 * Activity-specific generative Web Audio ambient synthesizer.
 * Strictly optional, subtle, paused on session pause, and safe under browser autoplay policies.
 */
class TvaAmbientAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscFifth: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private activeBookId: string | null = null;
  private enabled = false;

  public start(world: ExperienceWorldSpec): void {
    if (typeof window === "undefined") return;
    if (this.activeBookId === world.bookId && this.oscPrimary) {
      this.setGain(0.035);
      return;
    }

    this.stop();

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {
          // Ignore browser autoplay block until user interacts
        });
      }

      const now = this.ctx.currentTime;
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.032, now + 1.4);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(420, now);

      const osc1 = this.ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(world.audioFreqHz, now);

      const osc2 = this.ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(
        world.audioFreqHz * world.audioHarmonicRatio,
        now,
      );

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.setValueAtTime(0.28, now);

      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(world.audioPulseRateHz, now);

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(0.01, now);

      lfo.connect(lfoGain);
      lfoGain.connect(master.gain);

      osc1.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(master);
      master.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      this.masterGain = master;
      this.oscPrimary = osc1;
      this.oscFifth = osc2;
      this.lfo = lfo;
      this.activeBookId = world.bookId;
      this.enabled = true;
    } catch {
      this.enabled = false;
    }
  }

  public setGain(target: number): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.25);
    } catch {
      // Fail gracefully
    }
  }

  public pause(): void {
    this.setGain(0.0001);
  }

  public resume(world: ExperienceWorldSpec): void {
    if (!this.enabled) return;
    if (!this.oscPrimary || this.activeBookId !== world.bookId) {
      this.start(world);
      return;
    }
    this.setGain(0.032);
  }

  public stop(): void {
    try {
      this.oscPrimary?.stop();
      this.oscFifth?.stop();
      this.lfo?.stop();
    } catch {
      // Ignore already stopped oscillators
    }
    this.oscPrimary = null;
    this.oscFifth = null;
    this.lfo = null;
    this.masterGain = null;
    this.activeBookId = null;
    this.enabled = false;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Subtle resolving harmonic chord played on closure protocol if user allows sound.
   */
  public playClosureCue(isCompleted: boolean): void {
    if (typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {
          // Respect autoplay restrictions silently
        });
      }

      const now = this.ctx.currentTime;
      const chord = isCompleted ? [196.0, 293.66, 392.0] : [174.61, 261.63];

      for (const freq of chord) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.018, now + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 3.5);
      }
    } catch {
      // Fail gracefully
    }
  }
}

export const tvaAmbientAudio = new TvaAmbientAudioController();
