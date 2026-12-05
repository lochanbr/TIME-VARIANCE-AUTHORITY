/**
 * TVA // THE AUTHORIZATION PROTOCOL — Optional Web Audio API Sound Engine
 * Synthesizes subtle retro-futuristic analog-mechanical tones without external assets.
 * Safe under browser autoplay rules and zero-impact when muted or unavailable.
 */

class TvaSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {
          // Browser blocked audio before gesture; stay silent gracefully
        });
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, freqEnd),
          now + durationSec,
        );
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Fail silently if audio graph is unavailable
    }
  }

  public playIdentityScan(): void {
    this.tone(420, 620, 0.14, "sine", 0.045, 0);
    this.tone(620, 740, 0.12, "triangle", 0.035, 0.12);
  }

  public playTerminalActivate(): void {
    this.tone(140, 220, 0.18, "triangle", 0.04, 0);
    this.tone(440, 520, 0.08, "sine", 0.03, 0.1);
  }

  public playBadgeManufactureStep(): void {
    this.tone(680, 510, 0.045, "triangle", 0.022, 0);
    this.tone(820, 610, 0.04, "sine", 0.018, 0.05);
  }

  public playReservationVerify(): void {
    this.tone(280, 340, 0.18, "triangle", 0.04, 0);
    this.tone(520, 520, 0.09, "sine", 0.03, 0.18);
  }

  public playSealLock(): void {
    this.tone(110, 68, 0.36, "sawtooth", 0.035, 0);
    this.tone(220, 440, 0.24, "sine", 0.05, 0.12);
    this.tone(660, 660, 0.18, "triangle", 0.04, 0.34);
  }

  public playPrinterStart(): void {
    this.tone(95, 165, 0.28, "triangle", 0.045, 0);
    this.tone(360, 290, 0.07, "square", 0.018, 0.2);
  }

  public playReceiptPrintStep(): void {
    this.tone(720, 480, 0.045, "triangle", 0.02, 0);
    this.tone(860, 540, 0.04, "sine", 0.018, 0.06);
  }

  public playAuthorizationStamp(): void {
    this.tone(135, 42, 0.18, "triangle", 0.09, 0);
    this.tone(85, 36, 0.14, "sine", 0.08, 0.01);
    this.tone(420, 280, 0.06, "square", 0.02, 0.16);
  }

  public playFinalReveal(): void {
    this.tone(440, 440, 0.45, "sine", 0.04, 0);
    this.tone(659.25, 659.25, 0.55, "sine", 0.035, 0.08);
    this.tone(880, 880, 0.65, "triangle", 0.025, 0.16);
  }
}

export const tvaAudio = new TvaSoundEngine();
