import {
  ORIENTATION_DIALOGUE,
  ORIENTATION_DURATION_SEC,
  SCENE_LABEL_TIMES_SEC,
  WORLD_STATE_CANONICAL,
  type DialogueCue,
  type OrientationPhase,
  type SceneLabel,
  type WorldAtmosphereState,
} from "./orientation.config";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface DirectorFrameSnapshot {
  t: number;
  phase: OrientationPhase;
  label: SceneLabel;
  world: WorldAtmosphereState;
  dialogue: DialogueCue | null;
  timeScale: number;
  flareAlpha: number;
  hallSwapped: boolean;
  ctaVisible: boolean;
  skipVisible: boolean;
  phraseP1a: boolean;
  phraseP1b: boolean;
  phraseP2: boolean;
  titleVisible: boolean;
  phraseP4: boolean;
}

/**
 * Deterministic master timeline controller for THE TEMPORAL ORIENTATION.
 * Supports label seeking (S0..S4), pause/resume, timeScale dip (CAM_09 flip),
 * and canonical world state lookup without GSAP dependency overhead.
 */
export class OrientationDirector {
  private t = 0;
  private phase: OrientationPhase = "S0";
  private paused = false;
  private onPhaseCb: ((phase: OrientationPhase) => void) | null = null;
  private onCueCb: ((cueId: string) => void) | null = null;
  private firedCues = new Set<string>();

  public onPhaseChange(cb: (phase: OrientationPhase) => void): void {
    this.onPhaseCb = cb;
  }

  public onCue(cb: (cueId: string) => void): void {
    this.onCueCb = cb;
  }

  public getTime(): number {
    return this.t;
  }

  public getPhase(): OrientationPhase {
    return this.phase;
  }

  public setPaused(flag: boolean): void {
    this.paused = flag;
  }

  public reset(): void {
    this.t = 0;
    this.paused = false;
    this.firedCues.clear();
    this.setPhase("S0");
  }

  public jumpToLabel(label: SceneLabel): DirectorFrameSnapshot {
    this.t = SCENE_LABEL_TIMES_SEC[label];
    this.firedCues.clear();
    this.setPhase(label);
    return this.getSnapshot();
  }

  public seek(targetSec: number): DirectorFrameSnapshot {
    this.t = clamp(targetSec, 0, ORIENTATION_DURATION_SEC);
    this.firedCues.clear();
    const label = this.computeLabelAt(this.t);
    if (this.phase !== "EXITING" && this.phase !== "FALLBACK" && this.phase !== "SKIPPING") {
      this.setPhase(label);
    }
    return this.getSnapshot();
  }

  public beginSkipping(): void {
    this.setPhase("SKIPPING");
  }

  public beginExiting(): void {
    this.setPhase("EXITING");
  }

  public beginFallback(): void {
    this.setPhase("FALLBACK");
  }

  public step(rawDtSec: number): DirectorFrameSnapshot {
    if (!this.paused && this.phase !== "SKIPPING" && this.phase !== "FALLBACK" && this.phase !== "EXITING") {
      const clampedDt = clamp(rawDtSec, 0, 0.1);
      const scale = this.computeTimeScale(this.t);
      const prevT = this.t;
      this.t = clamp(this.t + clampedDt * scale, 0, ORIENTATION_DURATION_SEC);

      const nextLabel = this.computeLabelAt(this.t);
      if (nextLabel !== this.phase) {
        this.setPhase(nextLabel);
      }

      this.dispatchCrossedCues(prevT, this.t);
    }
    return this.getSnapshot();
  }

  private setPhase(next: OrientationPhase): void {
    if (this.phase === next) return;
    this.phase = next;
    this.onPhaseCb?.(next);
  }

  private computeLabelAt(sec: number): SceneLabel {
    if (sec >= SCENE_LABEL_TIMES_SEC.S4) return "S4";
    if (sec >= SCENE_LABEL_TIMES_SEC.S3) return "S3";
    if (sec >= SCENE_LABEL_TIMES_SEC.S2) return "S2";
    if (sec >= SCENE_LABEL_TIMES_SEC.S1) return "S1";
    return "S0";
  }

  private computeTimeScale(sec: number): number {
    // CAM_09 slow-motion dramatic beat around the 24 -> 25 flip (26.8 .. 27.8 s)
    if (sec >= 26.8 && sec <= 27.8) return 0.35;
    return 1.0;
  }

  private dispatchCrossedCues(prevT: number, nextT: number): void {
    const thresholdTimes: [string, number][] = [
      ["slitOpen", 1.4],
      ["envSwap", 2.4],
      ["handSweepStart", 6.6],
      ["cardFail", 16.0],
      ["hologramTaps", 18.4],
      ["hatchOpen", 20.7],
      ["leverPull", 21.1],
      ["lockImpact", 24.2],
      ["cardsToLenses", 25.4],
      ["flipMoment", 27.0],
      ["hatchOpen", 28.2],
      ["ctaShow", 33.0],
    ];
    for (const [id, cueT] of thresholdTimes) {
      if (!this.firedCues.has(id) && prevT < cueT && nextT >= cueT) {
        this.firedCues.add(id);
        this.onCueCb?.(id);
      }
    }
  }

  public getSnapshot(): DirectorFrameSnapshot {
    const t = this.t;
    const label = this.computeLabelAt(t);
    const world = this.computeWorldState(t);

    let activeDialogue: DialogueCue | null = null;
    for (const d of ORIENTATION_DIALOGUE) {
      if (t >= d.startSec && t <= d.endSec) {
        activeDialogue = d;
        break;
      }
    }

    // 1.15-2.85s gentle warm-amber atmospheric veil bridging TVA office video -> Chronometer Hall
    const uDissolve = clamp((t - 1.15) / 1.7, 0, 1);
    const flareAlpha =
      t >= 1.15 && t <= 2.85 ? Math.pow(Math.sin(Math.PI * uDissolve), 2) : 0;

    return {
      t,
      phase: this.phase,
      label,
      world,
      dialogue: activeDialogue,
      timeScale: this.computeTimeScale(t),
      flareAlpha,
      hallSwapped: t >= 2.4,
      ctaVisible: t >= 33.0 || this.phase === "S4" || this.phase === "EXITING",
      skipVisible: t >= 0.4 && t < 34.0 && this.phase !== "S4" && this.phase !== "EXITING",
      phraseP1a: t >= 7.8 && t < 13.8,
      phraseP1b: t >= 10.2 && t < 14.0,
      phraseP2: t >= 23.6 && t < 27.0,
      titleVisible: t >= 28.4,
      phraseP4: t >= 30.6,
    };
  }

  private computeWorldState(t: number): WorldAtmosphereState {
    if (this.phase === "S4") return { ...WORLD_STATE_CANONICAL.S4 };

    const s1Blend = smoothstep(2.8, 12.0, t);
    const s2Blend = smoothstep(14.0, 24.2, t);
    const dawnBlend = smoothstep(27.2, 31.0, t);
    const chromaFlip = smoothstep(26.8, 30.2, t);

    return {
      chroma: lerp(0.45, 1.0, chromaFlip * 0.9 + s2Blend * 0.1),
      warm: lerp(0.35, 1.0, clamp(s1Blend * 0.15 + s2Blend * 0.25 + chromaFlip * 0.6, 0, 1)),
      dawn: dawnBlend,
      goldPower: clamp(s1Blend * 0.25 + s2Blend * 0.45 + smoothstep(24.2, 27.5, t) * 0.3, 0, 1),
      hallLight: lerp(0.5, 1.0, clamp(s1Blend * 0.2 + s2Blend * 0.28 + dawnBlend * 0.52, 0, 1)),
    };
  }
}
