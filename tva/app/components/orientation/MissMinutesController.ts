import type {
  CharacterExpression,
  CharacterFacing,
  CharacterPose,
} from "../../types/character3d";
import { ORIENTATION_DIALOGUE } from "./orientation.config";
import type { OrientationMissMinutesPatch } from "./TemporalOrientation";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

/** Quintic C2-continuous easing (zero velocity & zero acceleration at endpoints). */
function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Tier C 2D Rig choreography controller across S0 -> S4.
 * Matches H0 pre-intro origin cleanly at t=0.0 on both Desktop and Mobile,
 * guides Miss Minutes deeper into the TVA corridor above the subtitle band during S0
 * (zero text collision), and maintains 60fps C2-continuous motion into S1..S4.
 */
export class MissMinutesController {
  public evaluate(tSec: number, isDesktop: boolean): OrientationMissMinutesPatch {
    const t = clamp(tSec, 0, 34.5);

    // 1. Speech state & lip-sync phase from ORIENTATION_DIALOGUE
    let isSpeaking = false;
    let lookAtCamera = false;
    for (const cue of ORIENTATION_DIALOGUE) {
      if (t >= cue.startSec && t <= cue.endSec) {
        isSpeaking = true;
        lookAtCamera = cue.lookAtCamera;
        break;
      }
    }
    const speakPhase = isSpeaking ? t * 18.0 : 0;

    // 2. Continuous screen-space trajectory with zero seams on Desktop & Mobile
    let charXPercent = 50;
    let bottomPx = 24;
    let scale = isDesktop ? 1.0 : 0.84;
    let pose: CharacterPose = "idle";
    let facing: CharacterFacing = "front";
    let expression: CharacterExpression = "cheerful";
    let pointAngleDeg = 0;
    let walkPhase = 0;

    if (t < 0.65) {
      // S0 beat A: smoothly rises into mid-corridor perspective BEFORE D01 subtitle appears at 0.65s
      const u = smootherstep(0.0, 0.65, t);
      charXPercent = lerp(50, isDesktop ? 40 : 38, u);
      bottomPx = lerp(24, isDesktop ? 126 : 128, u);
      scale = lerp(isDesktop ? 1.0 : 0.84, isDesktop ? 0.80 : 0.58, u);
      pose = t < 0.08 ? "idle" : "walk";
      facing = t < 0.14 ? "front" : "left";
      walkPhase = t * 9.5;
    } else if (t < 2.35) {
      // S0 beat B: glides gracefully to left guide lane while staying well above bottom D01 subtitle
      const u = smootherstep(0.65, 2.35, t);
      charXPercent = lerp(isDesktop ? 40 : 38, isDesktop ? 14.5 : 20, u);
      const liftArc = Math.sin(u * Math.PI) * (isDesktop ? 10 : 8);
      bottomPx = lerp(isDesktop ? 126 : 128, isDesktop ? 114 : 122, u) + liftArc;
      scale = lerp(isDesktop ? 0.80 : 0.58, isDesktop ? 0.72 : 0.48, u);
      pose = "walk";
      facing = lookAtCamera ? "front" : "left";
      walkPhase = t * 9.2;
    } else if (t < 3.45) {
      // S0 -> S1 settle: gently lowers on desktop beside subtitle zone; stays clear above subtitle on mobile
      const u = smootherstep(2.35, 3.45, t);
      charXPercent = lerp(isDesktop ? 14.5 : 20, isDesktop ? 14.5 : 20, u);
      bottomPx = lerp(isDesktop ? 114 : 122, isDesktop ? 26 : 118, u);
      scale = isDesktop ? 0.72 : 0.48;
      if (isDesktop ? u < 0.72 : u < 0.45) {
        pose = "walk";
        facing = "left";
        walkPhase = t * 5.2;
      } else {
        pose = "point";
        facing = "front";
        pointAngleDeg = -34;
        walkPhase = t * 2.2;
      }
    } else if (t < 13.8) {
      // S1: Presents the 24-hour cycle; turns encouraging when counting undone pile
      charXPercent = isDesktop ? 14.5 : 20;
      bottomPx = isDesktop ? 26 : 118;
      scale = isDesktop ? 0.72 : 0.48;
      if (t < 11.4) {
        pose = "point";
        facing = lookAtCamera ? "front" : "right";
        pointAngleDeg = -36;
        walkPhase = Math.sin(t * 2.0) * 0.25;
      } else {
        pose = "point";
        facing = lookAtCamera ? "front" : "right";
        pointAngleDeg = -8;
        expression = "encouraging";
      }
    } else if (t < 16.0) {
      // Smooth step toward Console without ever crossing the center subtitle lane
      const u = smootherstep(13.8, 16.0, t);
      charXPercent = lerp(isDesktop ? 14.5 : 20, isDesktop ? 16.5 : 21, u);
      bottomPx = lerp(isDesktop ? 26 : 118, isDesktop ? 24 : 118, u);
      scale = lerp(isDesktop ? 0.72 : 0.48, isDesktop ? 0.74 : 0.50, u);
      pose = "walk";
      facing = "right";
      walkPhase = t * 8.6;
      expression = "encouraging";
    } else if (t < 25.0) {
      // S2: Console intake, lever pull & pointing skyward ("Unless...")
      charXPercent = isDesktop ? 16.5 : 21;
      bottomPx = isDesktop ? 24 : 118;
      scale = isDesktop ? 0.74 : 0.50;
      if (t < 17.8) {
        pose = "point";
        facing = "right";
        pointAngleDeg = -14;
        expression = "encouraging";
      } else if (t < 19.2) {
        pose = "idle";
        facing = "front";
        expression = "encouraging";
      } else {
        pose = "point";
        facing = lookAtCamera ? "front" : "right";
        pointAngleDeg = -64;
        expression = "cheerful";
      }
    } else if (t < 28.5) {
      // S3: Steps gracefully left while watching Temporal Bloom unfold; lifts slightly on mobile for S4 CTA stack
      const u = smootherstep(25.0, 28.2, t);
      charXPercent = lerp(isDesktop ? 16.5 : 21, isDesktop ? 14.0 : 19, u);
      bottomPx = lerp(isDesktop ? 24 : 118, isDesktop ? 22 : 150, u);
      scale = lerp(isDesktop ? 0.74 : 0.50, isDesktop ? 0.72 : 0.46, u);
      pose = t < 26.5 ? "walk" : "point";
      facing = lookAtCamera ? "front" : "right";
      pointAngleDeg = -52;
      walkPhase = t * 6.8;
      expression = t < 27.2 ? "surprised" : "cheerful";
    } else {
      // S4: Proud welcoming presentation of the activated 25th Hour & Infinity Loop
      charXPercent = isDesktop ? 14.0 : 19;
      bottomPx = isDesktop ? 22 : 150;
      scale = isDesktop ? 0.72 : 0.46;
      if (t < 30.2) {
        pose = "point";
        facing = "front";
        pointAngleDeg = -34;
        walkPhase = t * 3.0;
      } else if (t < 32.8) {
        pose = "celebrate";
        facing = "front";
        walkPhase = t * 4.8;
      } else {
        pose = t < 33.6 ? "point" : "wave";
        facing = "front";
        pointAngleDeg = -32;
        walkPhase = t * 4.2;
      }
      expression = "cheerful";
    }

    return {
      charXPercent,
      bottomPx,
      scale,
      pose,
      facing,
      expression,
      pointAngleDeg,
      walkPhase,
      isSpeaking,
      speakPhase,
    };
  }
}
