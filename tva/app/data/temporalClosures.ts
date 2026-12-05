export interface TemporalClosureSpec {
  bookId: string;
  closingHeadline: string;
  closingSupport: string;
  atmosphereLabel: string;
  glowColor: string;
  rayTint: string;
}

export const CENTRAL_CLOSURE_QUOTE =
  "THE HOUR MAY END. WHAT YOU DO WITH IT CAN LAST FOREVER.";

export const OUTCOME_MESSAGES = {
  completed: {
    systemBanner: "TVA // TIMELINE SUCCESSFULLY RECORDED",
    headline: "60 MINUTES INVESTED. A NEW POSSIBILITY UNLOCKED.",
    supporting:
      "You made space for something meaningful. Let this moment become the beginning of something greater.",
    statusLabel: "TEMPORAL SESSION COMPLETED",
  },
  endedEarly: {
    systemBanner: "TVA // PARTIAL TIMELINE RECORDED",
    headline: "EVERY MINUTE COUNTS. YOUR JOURNEY CONTINUES.",
    supporting:
      "Your time was still meaningful. You can always return to what matters and continue your journey.",
    statusLabel: "TEMPORAL SESSION CONCLUDED",
  },
} as const;

export const TEMPORAL_CLOSURES: Record<string, TemporalClosureSpec> = {
  "book-01": {
    bookId: "book-01",
    closingHeadline: "THE MOMENT ENDS. THE MEMORIES REMAIN.",
    closingSupport:
      "Time spent with the people who matter is never time wasted. Carry this moment with you.",
    atmosphereLabel: "RESIDENCE OF SHARED WARMTH",
    glowColor: "rgba(242, 184, 99, 0.34)",
    rayTint: "rgba(255, 212, 140, 0.2)",
  },
  "book-02": {
    bookId: "book-02",
    closingHeadline: "THE HOUR HAS ENDED. THE DREAM HASN'T.",
    closingSupport:
      "Your ambitions are still waiting. Every small step brings you closer to the future you imagine.",
    atmosphereLabel: "THE GOLDEN HORIZON BEYOND",
    glowColor: "rgba(246, 194, 94, 0.38)",
    rayTint: "rgba(255, 224, 148, 0.24)",
  },
  "book-03": {
    bookId: "book-03",
    closingHeadline: "THE BOOK CLOSES. THE KNOWLEDGE REMAINS.",
    closingSupport:
      "Every page opens another possibility. Let your curiosity take you further.",
    atmosphereLabel: "HALL OF ILLUMINATED VOLUMES",
    glowColor: "rgba(232, 180, 92, 0.34)",
    rayTint: "rgba(244, 198, 122, 0.2)",
  },
  "book-04": {
    bookId: "book-04",
    closingHeadline: "YOUR SESSION ENDS. YOUR GROWTH DOESN'T.",
    closingSupport:
      "Every skill begins with curiosity and grows through consistent effort.",
    atmosphereLabel: "ATELIER OF MASTERY & CRAFT",
    glowColor: "rgba(230, 172, 78, 0.34)",
    rayTint: "rgba(183, 245, 54, 0.14)",
  },
  "book-05": {
    bookId: "book-05",
    closingHeadline: "THE CREATION MAY PAUSE. THE IMAGINATION NEVER DOES.",
    closingSupport: "Keep exploring the ideas that make your world unique.",
    atmosphereLabel: "SUNLIT CREATIVE ATELIER",
    glowColor: "rgba(239, 169, 88, 0.36)",
    rayTint: "rgba(252, 205, 134, 0.22)",
  },
  "book-06": {
    bookId: "book-06",
    closingHeadline: "THE JOURNEY PAUSES. THE WORLD REMAINS.",
    closingSupport:
      "There are still places to discover and experiences waiting beyond the horizon.",
    atmosphereLabel: "OPEN ALPINE HORIZON",
    glowColor: "rgba(232, 188, 107, 0.34)",
    rayTint: "rgba(186, 218, 232, 0.18)",
  },
  "book-07": {
    bookId: "book-07",
    closingHeadline: "THE WORKOUT ENDS. THE STRENGTH REMAINS.",
    closingSupport: "Every effort contributes to a stronger version of yourself.",
    atmosphereLabel: "KINETIC TRAINING SANCTUM",
    glowColor: "rgba(183, 245, 54, 0.26)",
    rayTint: "rgba(240, 168, 72, 0.18)",
  },
  "book-08": {
    bookId: "book-08",
    closingHeadline: "THE QUIET HOUR ENDS. THE PEACE CAN REMAIN.",
    closingSupport:
      "Give yourself permission to pause. A refreshed mind creates new possibilities.",
    atmosphereLabel: "SUNLIT STILLNESS SANCTUARY",
    glowColor: "rgba(216, 189, 138, 0.32)",
    rayTint: "rgba(155, 202, 188, 0.18)",
  },
  "book-09": {
    bookId: "book-09",
    closingHeadline: "THE CONVERSATION ENDS. THE CONNECTION REMAINS.",
    closingSupport:
      "Meaningful relationships are built through the moments we choose to share.",
    atmosphereLabel: "TWILIGHT SOCIAL GATHERING",
    glowColor: "rgba(242, 176, 94, 0.36)",
    rayTint: "rgba(255, 202, 128, 0.2)",
  },
  "book-10": {
    bookId: "book-10",
    closingHeadline: "THE PLAN IS WRITTEN. THE JOURNEY CONTINUES.",
    closingSupport:
      "Your future is shaped by the decisions and actions you take today.",
    atmosphereLabel: "HORIZON STRATEGY STUDIO",
    glowColor: "rgba(232, 180, 92, 0.35)",
    rayTint: "rgba(183, 245, 54, 0.15)",
  },
  "book-11": {
    bookId: "book-11",
    closingHeadline: "THE MUSIC FADES. THE PASSION REMAINS.",
    closingSupport: "Never lose the things that make you feel alive.",
    atmosphereLabel: "RESONANT SOUND STUDIO",
    glowColor: "rgba(244, 174, 82, 0.36)",
    rayTint: "rgba(255, 198, 118, 0.22)",
  },
  "book-12": {
    bookId: "book-12",
    closingHeadline: "THE EXPERIENCE ENDS. THE STORY REMAINS.",
    closingSupport:
      "Some moments become memories that stay with us forever.",
    atmosphereLabel: "GOLDEN COASTAL COLONNADE",
    glowColor: "rgba(245, 194, 107, 0.38)",
    rayTint: "rgba(255, 224, 154, 0.24)",
  },
};

export function getTemporalClosureSpec(bookId: string): TemporalClosureSpec {
  return TEMPORAL_CLOSURES[bookId] ?? TEMPORAL_CLOSURES["book-02"];
}
