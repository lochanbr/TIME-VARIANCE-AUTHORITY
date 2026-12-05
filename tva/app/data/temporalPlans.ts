export interface TemporalStage {
  stageNumber: string;
  startMinute: number;
  endMinute: number;
  durationLabel: string;
  title: string;
  instruction: string;
}

export interface TemporalMissionPlan {
  bookId: string;
  missionCode: string;
  missionTagline: string;
  stages: TemporalStage[];
}

export const TEMPORAL_SESSION_STORAGE_KEY = "tva_temporal_session_v1";
export const SESSION_DURATION_MS = 60 * 60 * 1000;

export const TEMPORAL_PLANS: Record<string, TemporalMissionPlan> = {
  "book-01": {
    bookId: "book-01",
    missionCode: "MISSION 001 // PERSONAL CONNECTION",
    missionTagline: "Put everything else aside. This hour belongs to the people who matter.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Disconnect from distractions",
        instruction: "Disconnect from distractions and connect with family.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 30,
        durationLabel: "10–30 min",
        title: "Meaningful conversations",
        instruction: "Have meaningful conversations.",
      },
      {
        stageNumber: "03",
        startMinute: 30,
        endMinute: 50,
        durationLabel: "30–50 min",
        title: "Shared enjoyment",
        instruction: "Do something enjoyable together.",
      },
      {
        stageNumber: "04",
        startMinute: 50,
        endMinute: 60,
        durationLabel: "50–60 min",
        title: "Reflect on shared moments",
        instruction: "Reflect on the moments you shared.",
      },
    ],
  },
  "book-02": {
    bookId: "book-02",
    missionCode: "MISSION 002 // AMBITION RECOVERY",
    missionTagline: "Reclaim a forgotten dream and give it real momentum today.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Remember your ambition",
        instruction: "Remember your forgotten ambition.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Identify the obstacle",
        instruction: "Identify what stopped you.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Take the first step",
        instruction: "Take the first practical step.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Plan tomorrow's continuation",
        instruction: "Plan how to continue tomorrow.",
      },
    ],
  },
  "book-03": {
    bookId: "book-03",
    missionCode: "MISSION 003 // KNOWLEDGE IMMERSION",
    missionTagline: "Step beyond everyday noise and open a new world of perspective.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Choose your reading",
        instruction: "Choose a book or reading topic.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 35,
        durationLabel: "10–35 min",
        title: "Deep distraction-free reading",
        instruction: "Read without distractions.",
      },
      {
        stageNumber: "03",
        startMinute: 35,
        endMinute: 50,
        durationLabel: "35–50 min",
        title: "Reflect on discoveries",
        instruction: "Reflect on what you discovered.",
      },
      {
        stageNumber: "04",
        startMinute: 50,
        endMinute: 60,
        durationLabel: "50–60 min",
        title: "Capture favourite ideas",
        instruction: "Note down your favourite ideas.",
      },
    ],
  },
  "book-04": {
    bookId: "book-04",
    missionCode: "MISSION 004 // SKILL ACQUISITION",
    missionTagline: "One focused hour is all it takes to spark a lifelong capability.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Select one skill",
        instruction: "Choose one skill to practise.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Understand the fundamentals",
        instruction: "Understand the basics.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Focused skill practice",
        instruction: "Practise the skill.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Review & next step",
        instruction: "Review your progress and identify the next step.",
      },
    ],
  },
  "book-05": {
    bookId: "book-05",
    missionCode: "MISSION 005 // CREATIVE SYNTHESIS",
    missionTagline: "Give your imagination uninterrupted space to bring something new to life.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Choose a creative direction",
        instruction: "Choose a creative idea.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Prepare your tools",
        instruction: "Gather your materials.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Create something original",
        instruction: "Create something original.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Review and refine",
        instruction: "Review and refine your creation.",
      },
    ],
  },
  "book-06": {
    bookId: "book-06",
    missionCode: "MISSION 006 // FIELD EXPLORATION",
    missionTagline: "Break from routine and experience the unfamiliar with fresh eyes.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Choose your destination",
        instruction: "Decide what you want to explore.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Prepare to depart",
        instruction: "Prepare for your exploration.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Explore the unfamiliar",
        instruction: "Discover something new.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Reflect on the discovery",
        instruction: "Reflect on your experience.",
      },
    ],
  },
  "book-07": {
    bookId: "book-07",
    missionCode: "MISSION 007 // VITALITY PROTOCOL",
    missionTagline: "Invest 60 intentional minutes into strength, energy, and physical clarity.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Prepare & warm up",
        instruction: "Prepare and warm up.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 35,
        durationLabel: "10–35 min",
        title: "Primary physical activity",
        instruction: "Perform a suitable physical activity.",
      },
      {
        stageNumber: "03",
        startMinute: 35,
        endMinute: 50,
        durationLabel: "35–50 min",
        title: "Gentle sustained movement",
        instruction: "Continue with gentle movement.",
      },
      {
        stageNumber: "04",
        startMinute: 50,
        endMinute: 60,
        durationLabel: "50–60 min",
        title: "Cool down & hydrate",
        instruction: "Cool down and hydrate.",
      },
    ],
  },
  "book-08": {
    bookId: "book-08",
    missionCode: "MISSION 008 // MENTAL RESTORATION",
    missionTagline: "Step off the timeline's rush and restore stillness to your mind.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Find peaceful space",
        instruction: "Find a peaceful environment.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 25,
        durationLabel: "10–25 min",
        title: "Unplug from noise",
        instruction: "Disconnect from distractions.",
      },
      {
        stageNumber: "03",
        startMinute: 25,
        endMinute: 45,
        durationLabel: "25–45 min",
        title: "Relax, meditate, or reflect",
        instruction: "Relax, meditate, or reflect.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Quiet journaling",
        instruction: "Journal or enjoy some quiet time.",
      },
    ],
  },
  "book-09": {
    bookId: "book-09",
    missionCode: "MISSION 009 // TIMELINE RECONNECTION",
    missionTagline: "Bridge the distance with someone whose presence makes days brighter.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Recall a meaningful friend",
        instruction: "Think of someone you miss.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Initiate contact",
        instruction: "Reach out to them.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Genuine conversation",
        instruction: "Have a meaningful conversation.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Appreciate the bond",
        instruction: "Reflect on the connection.",
      },
    ],
  },
  "book-10": {
    bookId: "book-10",
    missionCode: "MISSION 010 // FUTURE ARCHITECTURE",
    missionTagline: "Turn distant intentions into deliberate forward progress right now.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Select one priority goal",
        instruction: "Identify one important goal.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Break into clear steps",
        instruction: "Break it into smaller steps.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Execute the first step",
        instruction: "Work on the first step.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Review & map next move",
        instruction: "Review your progress and plan ahead.",
      },
    ],
  },
  "book-11": {
    bookId: "book-11",
    missionCode: "MISSION 011 // PASSION PURSUIT",
    missionTagline: "Dedicate an unhurried hour to the craft that makes you feel alive.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Select your passion",
        instruction: "Decide which passion to pursue.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Set up your space",
        instruction: "Prepare your space and materials.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Uninterrupted immersion",
        instruction: "Spend uninterrupted time on your passion.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Savour the experience",
        instruction: "Reflect on what you enjoyed.",
      },
    ],
  },
  "book-12": {
    bookId: "book-12",
    missionCode: "MISSION 012 // MEMORY CREATION",
    missionTagline: "Craft a deliberate experience worth remembering long after midnight.",
    stages: [
      {
        stageNumber: "01",
        startMinute: 0,
        endMinute: 10,
        durationLabel: "00–10 min",
        title: "Choose an experience",
        instruction: "Choose an experience to create.",
      },
      {
        stageNumber: "02",
        startMinute: 10,
        endMinute: 20,
        durationLabel: "10–20 min",
        title: "Gather what you need",
        instruction: "Prepare what you need.",
      },
      {
        stageNumber: "03",
        startMinute: 20,
        endMinute: 45,
        durationLabel: "20–45 min",
        title: "Create a meaningful moment",
        instruction: "Experience or create something meaningful.",
      },
      {
        stageNumber: "04",
        startMinute: 45,
        endMinute: 60,
        durationLabel: "45–60 min",
        title: "Capture or reflect",
        instruction: "Capture or reflect on the memory.",
      },
    ],
  },
};

export interface PersistedTemporalSession {
  bookId: string;
  phase:
    | "briefing"
    | "ready"
    | "running"
    | "paused"
    | "completed"
    | "ended_early";
  startedAtMs: number | null;
  accumulatedElapsedMs: number;
  completedStages: string[];
  endedAtMs?: number | null;
}
