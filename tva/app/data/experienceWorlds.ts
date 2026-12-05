export type AmbientMotionKind =
  | "curtains-warmth"
  | "horizon-rays"
  | "library-dust"
  | "workshop-sparks"
  | "studio-pigment"
  | "mountain-clouds"
  | "kinetic-grid"
  | "sanctuary-breeze"
  | "cafe-bokeh"
  | "holo-grid"
  | "sound-shimmer"
  | "memory-embers";

export type ClockVariant =
  | "connection-chronometer"
  | "dreamforge-chronometer"
  | "knowledge-orrery"
  | "precision-engine"
  | "chromatic-engine"
  | "explorers-astrolabe"
  | "kinetic-chronometer"
  | "stillness-orbit"
  | "social-constellation"
  | "strategist-chronograph"
  | "resonance-chronometer"
  | "memory-capsule";

export interface ExperienceWorldSpec {
  bookId: string;
  archiveNumber: string;
  worldTitle: string;
  clockName: string;
  clockVariant: ClockVariant;
  sessionBackground: string;
  sessionAlt: string;
  motionKind: AmbientMotionKind;
  primaryHex: string;
  secondaryHex: string;
  glowRgba: string;
  particleRgb: string;
  audioFreqHz: number;
  audioHarmonicRatio: number;
  audioPulseRateHz: number;
}

export const EXPERIENCE_WORLDS: Record<string, ExperienceWorldSpec> = {
  "book-01": {
    bookId: "book-01",
    archiveNumber: "001",
    worldTitle: "THE CONSTELLATION OF CONNECTIONS",
    clockName: "THE CONNECTION CHRONOMETER",
    clockVariant: "connection-chronometer",
    sessionBackground: "/images/sessions/session-001.jpg",
    sessionAlt: "Sunlit family living room and adjacent oak dining space glowing in golden-hour warmth",
    motionKind: "curtains-warmth",
    primaryHex: "#F2B863",
    secondaryHex: "#E88B4D",
    glowRgba: "rgba(242, 184, 99, 0.24)",
    particleRgb: "255, 214, 148",
    audioFreqHz: 146.83, // Warm D3
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.14,
  },
  "book-02": {
    bookId: "book-02",
    archiveNumber: "002",
    worldTitle: "THE GATEWAY TO POSSIBILITIES",
    clockName: "THE DREAMFORGE CHRONOMETER",
    clockVariant: "dreamforge-chronometer",
    sessionBackground: "/images/sessions/session-002.jpg",
    sessionAlt: "Expansive golden valley beyond the gateway with a winding trail and distant monumental arches under sunlit mist",
    motionKind: "horizon-rays",
    primaryHex: "#F6C25E",
    secondaryHex: "#D58A38",
    glowRgba: "rgba(246, 194, 94, 0.28)",
    particleRgb: "255, 224, 152",
    audioFreqHz: 130.81, // Expansive C3
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.11,
  },
  "book-03": {
    bookId: "book-03",
    archiveNumber: "003",
    worldTitle: "THE INFINITE LIBRARY",
    clockName: "THE KNOWLEDGE ORRERY",
    clockVariant: "knowledge-orrery",
    sessionBackground: "/images/sessions/session-003.jpg",
    sessionAlt: "Multi-level architectural library hall with towering mahogany bookshelves, brass lamps, and sunlit dust shafts",
    motionKind: "library-dust",
    primaryHex: "#E8B45C",
    secondaryHex: "#B88446",
    glowRgba: "rgba(232, 180, 92, 0.22)",
    particleRgb: "245, 206, 140",
    audioFreqHz: 164.81, // Peaceful E3
    audioHarmonicRatio: 1.498,
    audioPulseRateHz: 0.08,
  },
  "book-04": {
    bookId: "book-04",
    archiveNumber: "004",
    worldTitle: "THE WORKSHOP OF POSSIBILITY",
    clockName: "THE PRECISION ENGINE",
    clockVariant: "precision-engine",
    sessionBackground: "/images/sessions/session-004.jpg",
    sessionAlt: "Detailed craft and horological experimentation workshop with wooden workbenches, tools, blueprints, and industrial windows",
    motionKind: "workshop-sparks",
    primaryHex: "#E6AC4E",
    secondaryHex: "#B7F536",
    glowRgba: "rgba(230, 172, 78, 0.22)",
    particleRgb: "255, 204, 118",
    audioFreqHz: 110.0, // Grounded A2
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.25,
  },
  "book-05": {
    bookId: "book-05",
    archiveNumber: "005",
    worldTitle: "THE CREATIVE UNIVERSE",
    clockName: "THE CHROMATIC TEMPORAL ENGINE",
    clockVariant: "chromatic-engine",
    sessionBackground: "/images/sessions/session-005.jpg",
    sessionAlt: "Spacious sunlit industrial artist atelier filled with oversized canvases, wooden easels, sculptures, and creative materials",
    motionKind: "studio-pigment",
    primaryHex: "#EFA958",
    secondaryHex: "#7FC4B5",
    glowRgba: "rgba(239, 169, 88, 0.24)",
    particleRgb: "252, 205, 134",
    audioFreqHz: 174.61, // Warm F3
    audioHarmonicRatio: 1.25,
    audioPulseRateHz: 0.16,
  },
  "book-06": {
    bookId: "book-06",
    archiveNumber: "006",
    worldTitle: "THE UNKNOWN HORIZON",
    clockName: "THE EXPLORER'S ASTROLABE",
    clockVariant: "explorers-astrolabe",
    sessionBackground: "/images/sessions/session-006.jpg",
    sessionAlt: "High alpine mountain ridge path weaving past mossy granite toward sunlit snow-dusted peaks and drifting clouds",
    motionKind: "mountain-clouds",
    primaryHex: "#E8BC6B",
    secondaryHex: "#7BAEC2",
    glowRgba: "rgba(232, 188, 107, 0.22)",
    particleRgb: "238, 224, 192",
    audioFreqHz: 123.47, // Horizon B2
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.09,
  },
  "book-07": {
    bookId: "book-07",
    archiveNumber: "007",
    worldTitle: "THE HUMAN POTENTIAL LABORATORY",
    clockName: "THE KINETIC POWER CHRONOMETER",
    clockVariant: "kinetic-chronometer",
    sessionBackground: "/images/sessions/session-007.jpg",
    sessionAlt: "Architectural dark-steel and oak athletic training hall illuminated by dramatic amber window shafts",
    motionKind: "kinetic-grid",
    primaryHex: "#B7F536",
    secondaryHex: "#F0A848",
    glowRgba: "rgba(183, 245, 54, 0.2)",
    particleRgb: "198, 246, 102",
    audioFreqHz: 98.0, // Energetic G2
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.45,
  },
  "book-08": {
    bookId: "book-08",
    archiveNumber: "008",
    worldTitle: "THE SANCTUARY OF STILLNESS",
    clockName: "THE STILLNESS ORBIT",
    clockVariant: "stillness-orbit",
    sessionBackground: "/images/sessions/session-008.jpg",
    sessionAlt: "Minimalist cedar and travertine sanctuary lounge opening onto a calm misty courtyard garden",
    motionKind: "sanctuary-breeze",
    primaryHex: "#D8BD8A",
    secondaryHex: "#87B5A9",
    glowRgba: "rgba(216, 189, 138, 0.18)",
    particleRgb: "212, 232, 224",
    audioFreqHz: 138.59, // Calm C#3
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.06,
  },
  "book-09": {
    bookId: "book-09",
    archiveNumber: "009",
    worldTitle: "THE GATHERING PLACE",
    clockName: "THE SOCIAL CONSTELLATION CLOCK",
    clockVariant: "social-constellation",
    sessionBackground: "/images/sessions/session-009.jpg",
    sessionAlt: "Warm twilight artisan gathering café with pendant amber globes, shared walnut table, and arched windows",
    motionKind: "cafe-bokeh",
    primaryHex: "#F2B05E",
    secondaryHex: "#D47C3B",
    glowRgba: "rgba(242, 176, 94, 0.24)",
    particleRgb: "255, 208, 136",
    audioFreqHz: 196.0, // Inviting G3
    audioHarmonicRatio: 1.25,
    audioPulseRateHz: 0.15,
  },
  "book-10": {
    bookId: "book-10",
    archiveNumber: "010",
    worldTitle: "THE ARCHITECTURE OF TOMORROW",
    clockName: "THE STRATEGIST'S CHRONOGRAPH",
    clockVariant: "strategist-chronograph",
    sessionBackground: "/images/sessions/session-010.jpg",
    sessionAlt: "Warm bronze executive architectural planning studio with scale models, floorplans, and walnut drafting desks",
    motionKind: "holo-grid",
    primaryHex: "#E8B45C",
    secondaryHex: "#B7F536",
    glowRgba: "rgba(232, 180, 92, 0.22)",
    particleRgb: "238, 214, 140",
    audioFreqHz: 146.83, // Focused D3
    audioHarmonicRatio: 1.498,
    audioPulseRateHz: 0.2,
  },
  "book-11": {
    bookId: "book-11",
    archiveNumber: "011",
    worldTitle: "THE PASSION STUDIO",
    clockName: "THE RESONANCE CHRONOMETER",
    clockVariant: "resonance-chronometer",
    sessionBackground: "/images/sessions/session-011.jpg",
    sessionAlt: "Acoustic music sanctuary with walnut diffuser walls, analog console, upright piano, and sunlit guitars",
    motionKind: "sound-shimmer",
    primaryHex: "#F4AE52",
    secondaryHex: "#D4783A",
    glowRgba: "rgba(244, 174, 82, 0.25)",
    particleRgb: "255, 202, 128",
    audioFreqHz: 164.81, // Resonant E3
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.22,
  },
  "book-12": {
    bookId: "book-12",
    archiveNumber: "012",
    worldTitle: "THE GALLERY OF MOMENTS",
    clockName: "THE MEMORY CAPSULE CHRONOMETER",
    clockVariant: "memory-capsule",
    sessionBackground: "/images/sessions/session-012.jpg",
    sessionAlt: "Sunlit limestone coastal colonnade pavilion overlooking golden-hour mirror waters and timeless horizon clouds",
    motionKind: "memory-embers",
    primaryHex: "#F5C26B",
    secondaryHex: "#D58A38",
    glowRgba: "rgba(245, 194, 107, 0.25)",
    particleRgb: "255, 224, 154",
    audioFreqHz: 130.81, // Nostalgic C3
    audioHarmonicRatio: 1.5,
    audioPulseRateHz: 0.1,
  },
};

export function getExperienceWorld(bookId: string): ExperienceWorldSpec {
  return EXPERIENCE_WORLDS[bookId] ?? EXPERIENCE_WORLDS["book-02"];
}
