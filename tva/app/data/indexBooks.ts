export interface IndexBook {
  id: string;
  archiveNumber: string;
  title: string;
  activity: string;
  description: string;
  category: string;
  duration: string;
  accentHex: string;
  spineTint: string;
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
    accentHex: "#E8B45C",
    spineTint: "#3A2818",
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
    accentHex: "#D58A38",
    spineTint: "#302216",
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
    accentHex: "#E8B45C",
    spineTint: "#3E2C1B",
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
    accentHex: "#B7F536",
    spineTint: "#2B2518",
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
    accentHex: "#D58A38",
    spineTint: "#463324",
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
    accentHex: "#E8B45C",
    spineTint: "#322417",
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
    accentHex: "#B7F536",
    spineTint: "#282317",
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
    accentHex: "#E8B45C",
    spineTint: "#302216",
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
    accentHex: "#D58A38",
    spineTint: "#3B2819",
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
    accentHex: "#B7F536",
    spineTint: "#2C2416",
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
    accentHex: "#E8B45C",
    spineTint: "#463324",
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
    accentHex: "#D58A38",
    spineTint: "#362518",
    motif: "memories",
  },
];
