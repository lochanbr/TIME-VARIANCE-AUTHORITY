export type CharacterPose =
  | "falling"
  | "impact"
  | "getup"
  | "dustoff"
  | "wave"
  | "board"
  | "walk"
  | "idle"
  | "point"
  | "celebrate";

export type CharacterFacing = "front" | "right" | "left";
export type CharacterExpression = "cheerful" | "surprised" | "encouraging";

export interface MissMinutesProps {
  pose: CharacterPose;
  facing: CharacterFacing;
  expression?: CharacterExpression;
  /** Angle in degrees for pointing arm (0 = right, 180 = left, -35 = up-right, -145 = up-left). */
  pointAngleDeg?: number;
  /** Continuous walk, wave, dustoff, or celebrate cycle phase in radians. */
  walkPhase?: number;
  /** Animates expressive speaking mouth & eyebrows when true. */
  isSpeaking?: boolean;
  /** Phase in radians for mouth articulation while speaking. */
  speakPhase?: number;
  /** Subtle squash & stretch multipliers on landing/getup. */
  squashX?: number;
  squashY?: number;
  /** Renders arms gripping the outer edges of the HTML/CSS whiteboard. */
  showBoard?: boolean;
  /** Whether the TVA office environment is currently illuminated (used for 3D lighting match). */
  officeRevealed?: boolean;
  /** Controls active rendering / pause when hidden. */
  visible?: boolean;
  className?: string;
}

export const MISS_MINUTES_GLB_PATH = "/models/miss-minutes.glb";

export type MissMinutesClipName =
  | "Fall"
  | "Land"
  | "GetUp"
  | "DustOff"
  | "Wave"
  | "Speak"
  | "BoardHold"
  | "Idle"
  | "Walk"
  | "Point"
  | "Celebrate";

/** Maps animation state machine poses to GLB AnimationClip names. */
export const POSE_TO_CLIP_NAME: Record<CharacterPose, MissMinutesClipName> = {
  falling: "Fall",
  impact: "Land",
  getup: "GetUp",
  dustoff: "DustOff",
  wave: "Wave",
  board: "BoardHold",
  walk: "Walk",
  idle: "Idle",
  point: "Point",
  celebrate: "Celebrate",
};

/** Clips that should clamp on their final frame rather than loop. */
export const ONE_SHOT_CLIPS = new Set<MissMinutesClipName>(["Fall", "Land", "GetUp", "Point"]);

/** Required skeletal bone names for secondary rig & look-at control. */
export const REQUIRED_BONES = [
  "Root",
  "Pelvis",
  "ClockBody",
  "Shoulder_L",
  "UpperArm_L",
  "Forearm_L",
  "Hand_L",
  "Shoulder_R",
  "UpperArm_R",
  "Forearm_R",
  "Hand_R",
  "Thigh_L",
  "Shin_L",
  "Foot_L",
  "Toe_L",
  "Thigh_R",
  "Shin_R",
  "Foot_R",
  "Toe_R",
  "Eye_L",
  "Eye_R",
  "Eyelid_L",
  "Eyelid_R",
  "ClockHand_Hour",
  "ClockHand_Minute",
] as const;

/** Expected morph target (blendshape) names for facial animation. */
export const REQUIRED_MORPH_TARGETS = [
  "Blink_L",
  "Blink_R",
  "Smile",
  "Mouth_Open",
  "Mouth_Oh",
  "Brow_Up",
] as const;
