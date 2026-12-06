import * as THREE from "three";
import type { HallScene } from "./HallScene";
import { BLOOM_BLADE_COUNT, EJECT_HOURS } from "./orientation.config";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutBack(x: number): number {
  const t = clamp(x, 0, 1);
  const c1 = 1.1;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export interface ChoreoAudioEvents {
  onHourTick?: (hour: number) => void;
  onCardEject?: () => void;
}

/**
 * Deterministic S0..S4 HallScene choreographer synced to OrientationDirector `t` (0..34 s)
 * plus monotonic `continuousSec` so the Infinity Loop runs seamlessly past t=34 s.
 */
export class HallChoreographer {
  private readonly bladeUnfold = new Float32Array(BLOOM_BLADE_COUNT);
  private readonly bladeVeinEnergy = new Float32Array(BLOOM_BLADE_COUNT);
  private readonly ripplePos = new THREE.Vector3(2.8, 1.2, -9.6);

  private lastHourTick = 1;
  private lastLandedCount = 0;

  public reset(): void {
    this.lastHourTick = 1;
    this.lastLandedCount = 0;
  }

  public update(
    hall: HallScene,
    t: number,
    continuousSec: number,
    audio?: ChoreoAudioEvents,
  ): void {
    // 1. Chronometer Hand + 24 Bays + Split-Flap Core Counter (S1 5.4..13.4s)
    const sweepU = smoothstep(5.4, 13.4, t);
    const hourFloat = 1 + sweepU * 23;
    const hourInt = Math.min(24, Math.floor(hourFloat));

    if (t >= 5.4 && t <= 13.6 && hourInt > this.lastHourTick) {
      this.lastHourTick = hourInt;
      audio?.onHourTick?.(hourInt);
    }

    // Smooth mechanical split-flap shift 24 -> 25 across 26.45..27.45 s with continuous lime ramp
    if (t >= 26.45) {
      const flipU = smoothstep(26.45, 27.45, t);
      const limeBlend = smoothstep(26.55, 27.35, t);
      hall.updateCoreDigits(25, 24, flipU * Math.PI, limeBlend);
    } else if (t >= 5.4 && t < 13.5) {
      const nextHour = Math.min(24, hourInt + 1);
      const frac = hourFloat - hourInt;
      const microFlip = frac > 0.72 ? smoothstep(0.72, 1.0, frac) * Math.PI : 0;
      hall.updateCoreDigits(nextHour, hourInt, microFlip, 0);
    } else {
      const val = t < 5.4 ? 1 : 24;
      hall.updateCoreDigits(val, val, 0, 0);
    }

    hall.updateHandAngle((hourFloat / 24) * Math.PI * 2);

    // 2. Ring Wedge Parting + Gold Bay Ceremony (S2 19.6..26.0s)
    const hatchOpenT = smoothstep(19.6, 21.3, t);
    const descentT = smoothstep(20.8, 24.4, t);
    const openT = smoothstep(21.0, 24.4, t);
    const limeLampLit = t >= 24.4;

    let pinsLocked = 0;
    if (t >= 24.2) pinsLocked = Math.min(4, Math.floor(((t - 24.2) / 0.55) * 4) + 1);
    const goldTicksSweep = smoothstep(24.5, 26.0, t);

    hall.updateRingLayout(openT, limeLampLit, hourInt);
    hall.setGoldBayState(descentT, pinsLocked, goldTicksSweep, hatchOpenT);
    hall.setFloorProgress(hourInt, t >= 27.0);

    // 3. 12 Deferred Cards Pneumatic Ejection (EJECT_HOURS along S1 5.4..13.4s)
    let landedCount = 0;
    let flyingU: number | null = null;
    let stampPulse = 0;

    if (t >= 13.6) {
      landedCount = 12;
    } else if (t >= 5.4) {
      for (let k = 0; k < EJECT_HOURS.length; k += 1) {
        const ejH = EJECT_HOURS[k];
        if (hourFloat >= ejH) {
          const dtH = hourFloat - ejH;
          if (dtH >= 0.75) {
            landedCount = k + 1;
          } else {
            flyingU = clamp(dtH / 0.75, 0, 1);
            stampPulse = Math.exp(-Math.pow((flyingU - 0.5) * 8.0, 2));
          }
        }
      }
    }

    if (t >= 5.4 && t <= 13.8 && landedCount > this.lastLandedCount) {
      this.lastLandedCount = landedCount;
      audio?.onCardEject?.();
    }

    hall.setDeferredCardsState(landedCount, flyingU, stampPulse);
    hall.setUndoneCount(landedCount);

    // 4. Console Hologram State + Lever Pull + Proximity Hand Ripple
    if (t < 15.2) {
      hall.setHologramState("REQUEST");
    } else if (t < 18.2) {
      hall.setHologramState("FULL");
    } else if (t < 20.8) {
      hall.setHologramState("OVERRIDE");
    } else {
      hall.setHologramState("READY25");
    }

    const leverPull = smoothstep(18.7, 19.6, t) * (1 - 0.15 * smoothstep(21.0, 22.0, t));
    hall.setLeverPull(leverPull);

    const rippleT = smoothstep(17.8, 19.2, t) * (1 - smoothstep(19.6, 21.0, t));
    this.ripplePos.set(
      4.4 - 0.6 * (1 - rippleT),
      1.6 + 0.45 * rippleT,
      -10.7 + 0.35 * (1 - rippleT),
    );
    hall.setHandRipplePos(this.ripplePos);

    // 5. Stage 1 Anticipation Vibration & Core Embers (24.4..25.6s+)
    const vibAmp =
      t >= 24.45 && t <= 25.65
        ? Math.sin(((t - 24.45) / 1.2) * Math.PI) * 0.032
        : 0;
    hall.setClockAnticipationVibration(vibAmp, continuousSec);

    const anticipationGlow =
      smoothstep(24.4, 25.4, t) * (0.45 + 0.55 * (1 - smoothstep(28.5, 32.5, t)));

    // 6. Stage 2-3 Mechanical Temporal Bloom (10 articulated blades unfold 25.4..28.2s)
    for (let i = 0; i < BLOOM_BLADE_COUNT; i += 1) {
      // Coordinated symmetrical ripple starting from upper sentinel blades (indices 0 & 9) downward
      const symPair = Math.min(i, BLOOM_BLADE_COUNT - 1 - i);
      const startUnfold = 25.4 + symPair * 0.14;
      const unfoldRaw = clamp((t - startUnfold) / 2.1, 0, 1);
      this.bladeUnfold[i] = t < 25.4 ? 0 : Math.min(1.06, easeOutBack(unfoldRaw));

      const veinStart = 25.9 + symPair * 0.14;
      this.bladeVeinEnergy[i] = smoothstep(veinStart, veinStart + 1.45, t);
    }
    hall.setTemporalBloomState(
      this.bladeUnfold,
      this.bladeVeinEnergy,
      anticipationGlow,
      continuousSec,
    );

    // 7. Expanding Energy Ring on "24 -> 25" flip (27.0..29.6s) + convergence pulse (31.8..33.4s)
    let ringRadius = 0.01;
    let ringOpacity = 0;
    let ringLime = false;
    if (t >= 27.0 && t <= 29.6) {
      const ringU = (t - 27.0) / 2.6;
      ringRadius = 0.8 + Math.pow(ringU, 0.75) * 26.0;
      ringOpacity = Math.sin(clamp(ringU, 0, 1) * Math.PI) * 0.92;
      ringLime = ringU < 0.38;
    } else if (t >= 31.8 && t <= 33.4) {
      const pulseU = (t - 31.8) / 1.6;
      ringRadius = 1.0 + pulseU * 18.0;
      ringOpacity = Math.sin(pulseU * Math.PI) * 0.55;
      ringLime = true;
    }
    hall.setEnergyRing(ringRadius, ringOpacity, ringLime);

    // 8. Stage 4 Temporal Infinity Ribbon + Continuous Orbital Flow (28.2..31.8s -> ongoing)
    const infinityGrow = smoothstep(28.2, 31.8, t);
    const infinityIntensity =
      t >= 28.2
        ? lerp(0.95, 1.25, smoothstep(28.2, 32.8, t)) +
          0.08 * Math.sin(continuousSec * 2.1)
        : 0;
    hall.setTemporalInfinityState(infinityGrow, infinityIntensity, continuousSec);
  }
}
