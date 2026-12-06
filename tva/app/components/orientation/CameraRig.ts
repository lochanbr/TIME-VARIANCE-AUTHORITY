import * as THREE from "three";
import { CAMERA_SHOT_TABLE } from "./orientation.config";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface CameraSample {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  shotId: string;
}

/**
 * Deterministic multi-shot camera interpolator driven by OrientationDirector time `t`.
 * Covers CAM_01..CAM_10 smoothly with responsive mobile portrait FOV/pullback compensation
 * and subtle handheld breath that fades out into the final S4 hold.
 */
export class CameraRig {
  private readonly posOut = new THREE.Vector3();
  private readonly targetOut = new THREE.Vector3();
  private readonly tmpPosA = new THREE.Vector3();
  private readonly tmpTargetA = new THREE.Vector3();

  public sample(tSec: number, viewportWidth: number, viewportHeight: number): CameraSample {
    const t = clamp(tSec, 0, 34.0);
    const first = CAMERA_SHOT_TABLE[0];
    const last = CAMERA_SHOT_TABLE[CAMERA_SHOT_TABLE.length - 1];

    let activeShot = first;
    for (let i = 0; i < CAMERA_SHOT_TABLE.length; i += 1) {
      const s = CAMERA_SHOT_TABLE[i];
      if (t >= s.startSec && t <= s.endSec) {
        activeShot = s;
        break;
      }
      if (t > s.endSec) {
        activeShot = i + 1 < CAMERA_SHOT_TABLE.length ? CAMERA_SHOT_TABLE[i + 1] : last;
      }
    }

    const span = Math.max(0.001, activeShot.endSec - activeShot.startSec);
    const rawU = clamp((t - activeShot.startSec) / span, 0, 1);
    const u = easeInOutCubic(rawU);

    this.posOut.set(
      lerp(activeShot.posStart[0], activeShot.posEnd[0], u),
      lerp(activeShot.posStart[1], activeShot.posEnd[1], u),
      lerp(activeShot.posStart[2], activeShot.posEnd[2], u),
    );
    this.targetOut.set(
      lerp(activeShot.targetStart[0], activeShot.targetEnd[0], u),
      lerp(activeShot.targetStart[1], activeShot.targetEnd[1], u),
      lerp(activeShot.targetStart[2], activeShot.targetEnd[2], u),
    );
    let fov = lerp(activeShot.fovStart, activeShot.fovEnd, u);

    // Subtle bridge across editorial jumps (CAM_01->CAM_02 and CAM_04->CAM_05)
    if (t >= 2.55 && t <= 3.05) {
      const cam01 = CAMERA_SHOT_TABLE[0];
      const cam02 = CAMERA_SHOT_TABLE[1];
      const blend = easeInOutCubic((t - 2.55) / 0.5);
      this.tmpPosA.set(cam01.posEnd[0], cam01.posEnd[1], cam01.posEnd[2]);
      this.tmpTargetA.set(cam01.targetEnd[0], cam01.targetEnd[1], cam01.targetEnd[2]);
      this.posOut.lerpVectors(this.tmpPosA, new THREE.Vector3(...cam02.posStart), blend);
      this.targetOut.lerpVectors(this.tmpTargetA, new THREE.Vector3(...cam02.targetStart), blend);
      fov = lerp(cam01.fovEnd, cam02.fovStart, blend);
    } else if (t >= 13.2 && t <= 13.7) {
      const cam04 = CAMERA_SHOT_TABLE[3];
      const cam05 = CAMERA_SHOT_TABLE[4];
      const blend = easeInOutCubic((t - 13.2) / 0.5);
      this.tmpPosA.set(...cam04.posEnd);
      this.tmpTargetA.set(...cam04.targetEnd);
      this.posOut.lerpVectors(this.tmpPosA, new THREE.Vector3(...cam05.posStart), blend);
      this.targetOut.lerpVectors(this.tmpTargetA, new THREE.Vector3(...cam05.targetStart), blend);
      fov = lerp(cam04.fovEnd, cam05.fovStart, blend);
    }

    // Gentle handheld camera breath during active walk/presentation, settling to 0 by S4
    const settleFactor = 1.0 - easeInOutCubic(clamp((t - 30.5) / 3.0, 0, 1));
    const sway = Math.sin(t * 1.15) * 0.035 * settleFactor;
    const bob = Math.cos(t * 2.3) * 0.02 * settleFactor;
    this.posOut.x += sway;
    this.posOut.y += bob;

    // Mobile portrait framing compensation
    const aspect = viewportHeight > 0 ? viewportWidth / viewportHeight : 1.6;
    if (aspect < 0.85) {
      fov = Math.min(68, fov + (t >= 26.0 ? 15 : 13));
      this.posOut.z += t >= 26.0 ? 5.2 : 1.6;
    }

    return {
      position: this.posOut,
      target: this.targetOut,
      fov,
      shotId: activeShot.id,
    };
  }
}
