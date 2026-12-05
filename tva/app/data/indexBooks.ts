export interface IndexBook {
  id: string;
  archiveNumber: string;
  title: string;
  activity: string;
  description: string;
  category: string;
  duration: string;
  serviceFeeUsd: number;
  accentHex: string;
  spineTint: string;
  bookArtwork: string;
  sessionBackground: string;
  motif:
    | "family"
    | "dreams"
    | "pages"
    | "becoming"
    | "creative"
    | "outside"
    | "fitness"
    | "quiet"
    | "friends"
    | "future"
    | "melody"
    | "memories";
}

export const TEMPORAL_SERVICE_FEES: Record<string, number> = {
  "book-01": 1800,
  "book-02": 5000,
  "book-03": 1200,
  "book-04": 3500,
  "book-05": 3000,
  "book-06": 2500,
  "book-07": 2200,
  "book-08": 1000,
  "book-09": 1500,
  "book-10": 4000,
  "book-11": 4500,
  "book-12": 4800,
};

export function formatTemporalServiceFee(amountUsd: number): string {
  return `$${Math.round(amountUsd).toLocaleString("en-US")}`;
}

export function getBookServiceFee(bookId: string): number {
  return TEMPORAL_SERVICE_FEES[bookId] ?? 1000;
}

export const INDEX_BOOKS: IndexBook[] = [
  {
    id: "book-01",
    archiveNumber: "001",
    title: "THE PEOPLE WHO MATTER",
    activity: "SPEND TIME WITH FAMILY",
    description:
      "Put everything else aside for a while. Share conversations, create memories, and spend meaningful time with the people who matter most.",
    category: "CONNECTIONS",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-01"],
    accentHex: "#E8B45C",
    spineTint: "#3A2818",
    bookArtwork: "/images/memories/memory-001.jpg",
    sessionBackground: "/images/sessions/session-001.jpg",
    motif: "family",
  },
  {
    id: "book-02",
    archiveNumber: "002",
    title: "THE DREAMS YOU LEFT BEHIND",
    activity: "PURSUE FORGOTTEN DREAMS",
    description:
      "Remember the things you once wanted to achieve? Give one forgotten ambition another chance. Your next chapter can begin with just 60 minutes.",
    category: "PERSONAL GROWTH",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-02"],
    accentHex: "#D58A38",
    spineTint: "#302216",
    bookArtwork: "/images/memories/memory-002.jpg",
    sessionBackground: "/images/sessions/session-002.jpg",
    motif: "dreams",
  },
  {
    id: "book-03",
    archiveNumber: "003",
    title: "THE WORLD BETWEEN PAGES",
    activity: "EXPLORE THE WORLD OF BOOKS",
    description:
      "Escape into a different world, discover new perspectives, and allow your imagination to travel beyond everyday life.",
    category: "KNOWLEDGE",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-03"],
    accentHex: "#E8B45C",
    spineTint: "#3E2C1B",
    bookArtwork: "/images/memories/memory-003.jpg",
    sessionBackground: "/images/sessions/session-003.jpg",
    motif: "pages",
  },
  {
    id: "book-04",
    archiveNumber: "004",
    title: "THE ART OF BECOMING",
    activity: "LEARN A NEW SKILL",
    description:
      "Start learning something you have always wanted to try. One focused hour can be the beginning of a valuable new ability.",
    category: "LEARNING",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-04"],
    accentHex: "#B7F536",
    spineTint: "#2B2518",
    bookArtwork: "/images/memories/memory-004.jpg",
    sessionBackground: "/images/sessions/session-004.jpg",
    motif: "becoming",
  },
  {
    id: "book-05",
    archiveNumber: "005",
    title: "THE CREATIVE TIMELINE",
    activity: "UNLEASH YOUR CREATIVITY",
    description:
      "Draw, write, compose, design, or create something of your own. Give your imagination the time it deserves.",
    category: "CREATIVITY",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-05"],
    accentHex: "#D58A38",
    spineTint: "#463324",
    bookArtwork: "/images/memories/memory-005.jpg",
    sessionBackground: "/images/sessions/session-005.jpg",
    motif: "creative",
  },
  {
    id: "book-06",
    archiveNumber: "006",
    title: "THE WORLD OUTSIDE",
    activity: "EXPLORE SOMETHING NEW",
    description:
      "Step away from your usual routine. Discover a new place, explore your surroundings, and experience something different.",
    category: "EXPLORATION",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-06"],
    accentHex: "#E8B45C",
    spineTint: "#322417",
    bookArtwork: "/images/memories/memory-006.jpg",
    sessionBackground: "/images/sessions/session-006.jpg",
    motif: "outside",
  },
  {
    id: "book-07",
    archiveNumber: "007",
    title: "THE BODY AND THE CLOCK",
    activity: "FOCUS ON YOUR FITNESS",
    description:
      "Move your body, build healthy habits, and invest time in becoming stronger, healthier, and more energetic.",
    category: "WELLNESS",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-07"],
    accentHex: "#B7F536",
    spineTint: "#282317",
    bookArtwork: "/images/memories/memory-007.jpg",
    sessionBackground: "/images/sessions/session-007.jpg",
    motif: "fitness",
  },
  {
    id: "book-08",
    archiveNumber: "008",
    title: "THE QUIET HOUR",
    activity: "RECHARGE YOUR MIND",
    description:
      "Slow down, disconnect from distractions, and give yourself the opportunity to relax, reflect, and regain your energy.",
    category: "MINDFULNESS",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-08"],
    accentHex: "#E8B45C",
    spineTint: "#302216",
    bookArtwork: "/images/memories/memory-008.jpg",
    sessionBackground: "/images/sessions/session-008.jpg",
    motif: "quiet",
  },
  {
    id: "book-09",
    archiveNumber: "009",
    title: "THE PEOPLE BEHIND THE MOMENTS",
    activity: "RECONNECT WITH FRIENDS",
    description:
      "Reach out to someone you have not spoken to in a while. A simple conversation can make an ordinary day memorable.",
    category: "RELATIONSHIPS",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-09"],
    accentHex: "#D58A38",
    spineTint: "#3B2819",
    bookArtwork: "/images/memories/memory-009.jpg",
    sessionBackground: "/images/sessions/session-009.jpg",
    motif: "friends",
  },
  {
    id: "book-10",
    archiveNumber: "010",
    title: "THE FUTURE YOU",
    activity: "WORK ON YOUR PERSONAL GOALS",
    description:
      "Make progress towards something important. Plan your next steps, organize your ambitions, and invest in the person you want to become.",
    category: "SELF DEVELOPMENT",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-10"],
    accentHex: "#B7F536",
    spineTint: "#2C2416",
    bookArtwork: "/images/memories/memory-010.jpg",
    sessionBackground: "/images/sessions/session-010.jpg",
    motif: "future",
  },
  {
    id: "book-11",
    archiveNumber: "011",
    title: "THE UNWRITTEN MELODY",
    activity: "FOLLOW YOUR PASSION",
    description:
      "Make room for the interests that make you feel alive. Rediscover your hobbies and spend time doing something simply because you love it.",
    category: "PASSION",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-11"],
    accentHex: "#E8B45C",
    spineTint: "#463324",
    bookArtwork: "/images/memories/memory-011.jpg",
    sessionBackground: "/images/sessions/session-011.jpg",
    motif: "melody",
  },
  {
    id: "book-12",
    archiveNumber: "012",
    title: "THE MEMORIES YET TO COME",
    activity: "CREATE SOMETHING MEMORABLE",
    description:
      "Use your extra hour to create an experience worth remembering. Try something different, capture a moment, or make a new memory.",
    category: "EXPERIENCES",
    duration: "60 MINUTES",
    serviceFeeUsd: TEMPORAL_SERVICE_FEES["book-12"],
    accentHex: "#D58A38",
    spineTint: "#362518",
    bookArtwork: "/images/memories/memory-012.jpg",
    sessionBackground: "/images/sessions/session-012.jpg",
    motif: "memories",
  },
];
