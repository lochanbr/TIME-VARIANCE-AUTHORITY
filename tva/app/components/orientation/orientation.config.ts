export const ORIENTATION_TOKENS = {
  void: "#050403",
  charcoal: "#0E0C09",
  bronzeDeep: "#3B2812",
  bronze: "#8A5A2B",
  bronzeHi: "#C48A3E",
  amber: "#FFB52E",
  gold: "#F5C45E",
  ember: "#FF7A1A",
  lime: "#B7F536",
  paper: "#F2E6CF",
  homepageBg: "#08090B",
} as const;

export type OrientationPhase =
  | "ARMING"
  | "S0"
  | "S1"
  | "S2"
  | "S3"
  | "S4"
  | "SKIPPING"
  | "FALLBACK"
  | "EXITING";

export type SceneLabel = "S0" | "S1" | "S2" | "S3" | "S4";

export interface WorldAtmosphereState {
  chroma: number;
  warm: number;
  dawn: number;
  goldPower: number;
  hallLight: number;
}

export const WORLD_STATE_START: WorldAtmosphereState = {
  chroma: 0.45,
  warm: 0.35,
  dawn: 0,
  goldPower: 0,
  hallLight: 0.5,
};

export const WORLD_STATE_CANONICAL: Record<SceneLabel, WorldAtmosphereState> = {
  S0: { chroma: 0.45, warm: 0.35, dawn: 0, goldPower: 0, hallLight: 0.5 },
  S1: { chroma: 0.45, warm: 0.4, dawn: 0, goldPower: 0.25, hallLight: 0.65 },
  S2: { chroma: 0.52, warm: 0.5, dawn: 0, goldPower: 0.55, hallLight: 0.78 },
  S3: { chroma: 0.92, warm: 0.92, dawn: 0.85, goldPower: 0.96, hallLight: 0.98 },
  S4: { chroma: 1, warm: 1, dawn: 1, goldPower: 1, hallLight: 1 },
};

export const SCENE_LABEL_TIMES_SEC: Record<SceneLabel, number> = {
  S0: 0,
  S1: 2.8,
  S2: 14.0,
  S3: 25.4,
  S4: 34.0,
};

export const ORIENTATION_DURATION_SEC = 34.0;

/** Hours on which cards 1..12 eject down the pneumatic tube during S1 hand sweep */
export const EJECT_HOURS = [7, 9, 11, 12, 14, 16, 18, 19, 20, 22, 23, 24] as const;

export type BayGlyphKind = "SLEEP" | "MEAL" | "COMMUTE" | "WORK" | "CHORES" | "STUDY";

/** Exact 24-hour glyph cycle specified in Section 8 */
export const BAY_GLYPHS: readonly BayGlyphKind[] = [
  "SLEEP",
  "SLEEP",
  "SLEEP",
  "SLEEP",
  "SLEEP",
  "SLEEP",
  "MEAL",
  "COMMUTE",
  "WORK",
  "WORK",
  "WORK",
  "WORK",
  "MEAL",
  "WORK",
  "WORK",
  "WORK",
  "WORK",
  "COMMUTE",
  "CHORES",
  "CHORES",
  "MEAL",
  "STUDY",
  "STUDY",
  "SLEEP",
] as const;

/** Number of articulated radial blades in the Temporal Bloom mechanism */
export const BLOOM_BLADE_COUNT = 10 as const;

export const HALL_LAYOUT = {
  hallRadius: 34,
  hallHeight: 28,
  archRibCount: 16,
  hatchCenter: [0, 27, -26] as const,
  hatchRadius: 1.6,
  dialCenter: [0, 10.2, -26] as const,
  marks: {
    M0: [0, 0, 4] as const,
    M1: [-1.4, 0, -9.0] as const,
    M2: [2.8, 0, -9.6] as const,
  },
  consolePos: [4.4, 0, -10.8] as const,
  pilePos: [5.4, 0, -11.4] as const,
  tubeStart: [3.5, 1.0, -24] as const,
  tubeEnd: [5.4, 1.4, -11.6] as const,
} as const;

export interface DialogueCue {
  id: string;
  startSec: number;
  endSec: number;
  line1: string;
  line2?: string;
  fullText: string;
  lookAtCamera: boolean;
}

export const ORIENTATION_DIALOGUE: readonly DialogueCue[] = [
  {
    id: "D01",
    startSec: 0.65,
    endSec: 2.35,
    line1: "Follow me, there's something you need to see.",
    fullText: "Follow me, there's something you need to see.",
    lookAtCamera: false,
  },
  {
    id: "D02",
    startSec: 5.7,
    endSec: 7.6,
    line1: "This is a day. Twenty-four hours.",
    fullText: "This is a day. Twenty-four hours.",
    lookAtCamera: true,
  },
  {
    id: "D03",
    startSec: 11.8,
    endSec: 13.6,
    line1: "And somehow... it's never enough.",
    fullText: "And somehow… it's never enough.",
    lookAtCamera: true,
  },
  {
    id: "D04",
    startSec: 16.3,
    endSec: 17.8,
    line1: "Just one more... hm. No room.",
    fullText: "Just one more… hm. No room.",
    lookAtCamera: false,
  },
  {
    id: "D05",
    startSec: 17.8,
    endSec: 18.4,
    line1: "Unless...",
    fullText: "Unless…",
    lookAtCamera: true,
  },
  {
    id: "D06a",
    startSec: 19.4,
    endSec: 20.7,
    line1: "But what if I told you...",
    fullText: "But what if I told you…",
    lookAtCamera: true,
  },
  {
    id: "D06b",
    startSec: 21.2,
    endSec: 23.8,
    line1: "...just sixty more minutes",
    line2: "could change everything?",
    fullText: "…just sixty more minutes could change everything?",
    lookAtCamera: false,
  },
  {
    id: "D07a",
    startSec: 28.5,
    endSec: 29.9,
    line1: "Meet... the 25th Hour.",
    fullText: "Meet… the 25th Hour.",
    lookAtCamera: true,
  },
  {
    id: "D07b",
    startSec: 30.2,
    endSec: 33.1,
    line1: "Well, there you have it!",
    line2: "Your very own 25th Hour!",
    fullText: "Well, there you have it! Your very own 25th Hour!",
    lookAtCamera: false,
  },
  {
    id: "D08",
    startSec: 33.4,
    endSec: 34.6,
    line1: "Shall we?",
    fullText: "Shall we?",
    lookAtCamera: true,
  },
] as const;

export interface CameraKeyframe {
  id: string;
  startSec: number;
  endSec: number;
  posStart: readonly [number, number, number];
  posEnd: readonly [number, number, number];
  targetStart: readonly [number, number, number];
  targetEnd: readonly [number, number, number];
  fovStart: number;
  fovEnd: number;
}

export const CAMERA_SHOT_TABLE: readonly CameraKeyframe[] = [
  {
    id: "CAM_01",
    startSec: 0.3,
    endSec: 2.8,
    posStart: [-0.8, 1.5, 7.5],
    posEnd: [-0.8, 1.5, 4.0],
    targetStart: [0, 1.2, -6],
    targetEnd: [0, 1.8, -10],
    fovStart: 38,
    fovEnd: 38,
  },
  {
    id: "CAM_02",
    startSec: 2.8,
    endSec: 5.4,
    posStart: [-1.2, 1.5, 1.5],
    posEnd: [-1.2, 4.6, -1.5],
    targetStart: [-0.8, 1.3, -8],
    targetEnd: [0, 9.5, -26],
    fovStart: 38,
    fovEnd: 44,
  },
  {
    id: "CAM_03",
    startSec: 5.4,
    endSec: 11.4,
    posStart: [-1.2, 4.6, -1.5],
    posEnd: [-0.6, 4.0, -4.5],
    targetStart: [0, 9.5, -26],
    targetEnd: [0, 9.0, -26],
    fovStart: 44,
    fovEnd: 40,
  },
  {
    id: "CAM_04",
    startSec: 11.4,
    endSec: 13.4,
    posStart: [-0.6, 4.0, -4.5],
    posEnd: [-0.2, 3.2, -5.0],
    targetStart: [0, 9.0, -26],
    targetEnd: [5.4, 1.1, -11.4],
    fovStart: 40,
    fovEnd: 36,
  },
  {
    id: "CAM_05",
    startSec: 13.4,
    endSec: 20.6,
    posStart: [-0.2, 1.9, -5.5],
    posEnd: [0.6, 1.8, -6.8],
    targetStart: [3.4, 1.5, -11],
    targetEnd: [3.6, 1.5, -11],
    fovStart: 34,
    fovEnd: 34,
  },
  {
    id: "CAM_06",
    startSec: 20.6,
    endSec: 24.9,
    posStart: [0.6, 1.8, -6.8],
    posEnd: [1.0, 3.4, -8.5],
    targetStart: [3.6, 1.5, -11],
    targetEnd: [0, 19.1, -26],
    fovStart: 34,
    fovEnd: 30,
  },
  {
    id: "CAM_08",
    startSec: 24.9,
    endSec: 26.4,
    posStart: [1.0, 3.4, -8.5],
    posEnd: [0, 7.2, -3.0],
    targetStart: [0, 19.1, -26],
    targetEnd: [0, 11.6, -26],
    fovStart: 30,
    fovEnd: 46,
  },
  {
    id: "CAM_09",
    startSec: 26.4,
    endSec: 28.0,
    posStart: [0, 7.2, -3.0],
    posEnd: [0, 7.0, -8.0],
    targetStart: [0, 11.6, -26],
    targetEnd: [0, 10.2, -26],
    fovStart: 46,
    fovEnd: 38,
  },
  {
    id: "CAM_10",
    startSec: 28.0,
    endSec: 34.0,
    posStart: [0, 7.0, -8.0],
    posEnd: [-0.6, 5.2, 8.2],
    targetStart: [0, 10.2, -26],
    targetEnd: [0, 11.4, -26],
    fovStart: 38,
    fovEnd: 48,
  },
] as const;
