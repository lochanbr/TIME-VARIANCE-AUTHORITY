export type TimelineAspect = "3:2" | "16:9" | "4:5" | "1:1";

export interface UnwrittenTimelineItem {
  n: number;
  id: string;
  code: string;
  slug: string;
  indexKey: string;
  title: string;
  activity: string;
  note: string;
  tags: [string, string, string];
  variance: string;
  aspect: TimelineAspect;
  w: number;
  h: number;
  side: -1 | 1;
  yBase: number;
  rollDeg: number;
  phase: number;
  dialAngleRad: number;
  tint: string;
  art: string;
  artHd: string;
  artPrompt: string;
}

const COMMON_ART_STYLE =
  "Cinematic still, anamorphic 35mm, shallow depth of field, fine film grain, soft halation on highlights, lifted charcoal blacks, warm archival grade. No text, no logos, no watermarks, no recognisable real people or celebrities (faces turned away, silhouetted or soft), no brands, no copyrighted characters.";

const ASPECT_DIMENSIONS: Record<TimelineAspect, { w: number; h: number }> = {
  "3:2": { w: 5.0, h: 3.33 },
  "16:9": { w: 5.4, h: 3.04 },
  "4:5": { w: 3.8, h: 4.75 },
  "1:1": { w: 4.0, h: 4.0 },
};

const Y_BASE_BY_N = [
  0.9, -1.6, 0.2, -2.2, 1.2, -0.8, 0.6, -1.9, 1.0, -0.4, -1.4, 0.4,
] as const;

const ROLL_DEG_BY_N = [
  -2, 2.5, 1.5, -2.5, -1.5, 2, 2.5, -2, -1, 1.5, -2.5, 2,
] as const;

interface RawTimelineSeed {
  n: number;
  id: string;
  slug: string;
  indexKey: string;
  title: string;
  activity: string;
  note: string;
  tags: [string, string, string];
  variance: string;
  aspect: TimelineAspect;
  tint: string;
  scenePrompt: string;
}

const RAW_TIMELINES: RawTimelineSeed[] = [
  {
    n: 1,
    id: "T-01",
    slug: "connections",
    indexKey: "book-01",
    title: "CONNECTIONS",
    activity: "Spend time with family.",
    note: "In this branch the phone stays in the drawer and the long table fills up. Nothing dramatic happens. That is the point.",
    tags: ["WARMTH", "PRESENCE", "TABLE"],
    variance: "0.0213%",
    aspect: "3:2",
    tint: "#FFB36B",
    scenePrompt:
      "A long garden dinner table at golden-hour dusk, several generations seen from behind and in profile, string lights overhead, hands passing bread and shared dishes, out-of-focus candle in the foreground, honey-amber backlight.",
  },
  {
    n: 2,
    id: "T-02",
    slug: "forgotten-dreams",
    indexKey: "book-02",
    title: "FORGOTTEN DREAMS",
    activity: "Pursue forgotten dreams.",
    note: "The instrument under the sheet was never the problem. One unhurried hour reopens a branch you filed as closed.",
    tags: ["DUST", "MOONLIGHT", "RETURN"],
    variance: "0.0341%",
    aspect: "4:5",
    tint: "#8FA3FF",
    scenePrompt:
      "A dusty attic, a cello half-uncovered from a sheet, a single shaft of moonlight cutting floating dust through a skylight, a small amber desk lamp, indigo shadows.",
  },
  {
    n: 3,
    id: "T-03",
    slug: "knowledge",
    indexKey: "book-03",
    title: "KNOWLEDGE",
    activity: "Explore the world of books.",
    note: "A single chapter is enough to alter a Tuesday. This branch is quiet, vast and entirely yours.",
    tags: ["QUIET", "VAST", "MARGINALIA"],
    variance: "0.0178%",
    aspect: "16:9",
    tint: "#D9A441",
    scenePrompt:
      "A circular library atrium with spiral staircases and a lone reader on a rolling ladder, brass lamps, volumetric dust in diagonal light shafts.",
  },
  {
    n: 4,
    id: "T-04",
    slug: "learning",
    indexKey: "book-04",
    title: "LEARNING",
    activity: "Learn a new skill.",
    note: "Skill compounds in small, unglamorous hours. This branch begins clumsy and ends capable.",
    tags: ["PRACTICE", "CLUMSY", "COMPOUND"],
    variance: "0.0266%",
    aspect: "1:1",
    tint: "#E6783C",
    scenePrompt:
      "Overhead close view of fingers on a nylon-string guitar fretboard, handwritten chord notebook, metronome blurred behind, warm lamp, copper tones.",
  },
  {
    n: 5,
    id: "T-05",
    slug: "creativity",
    indexKey: "book-05",
    title: "CREATIVITY",
    activity: "Unleash your creativity.",
    note: "Something exists at the end of this hour that did not exist at the start. Quality is optional. Presence is not.",
    tags: ["PIGMENT", "MESS", "MAKING"],
    variance: "0.0452%",
    aspect: "4:5",
    tint: "#E0527E",
    scenePrompt:
      "A paint-spattered studio, a large canvas mid-gesture, a burst of magenta and ochre pigment frozen in the air, a figure seen as a silhouette from behind.",
  },
  {
    n: 6,
    id: "T-06",
    slug: "exploration",
    indexKey: "book-06",
    title: "EXPLORATION",
    activity: "Explore something new.",
    note: "Same city, same hour, new street. Variance is highest where you have never been.",
    tags: ["ELSEWHERE", "RIDGE", "DAWN"],
    variance: "0.0390%",
    aspect: "16:9",
    tint: "#4FB8C9",
    scenePrompt:
      "A lone hiker's headlamp on a mountain ridge at pre-dawn, a small tent, layered glacier-blue valleys fading into haze.",
  },
  {
    n: 7,
    id: "T-07",
    slug: "wellness",
    indexKey: "book-07",
    title: "WELLNESS",
    activity: "Focus on your fitness.",
    note: "The body keeps its own timeline. Sixty minutes here moves it measurably forward.",
    tags: ["BREATH", "PACE", "PULSE"],
    variance: "0.0124%",
    aspect: "3:2",
    tint: "#FF8A4C",
    scenePrompt:
      "A pre-dawn trail run along sea cliffs, breath visible, headlamp beam, a runner in motion blur seen from behind, ember-orange sky strip at the horizon.",
  },
  {
    n: 8,
    id: "T-08",
    slug: "mindfulness",
    indexKey: "book-08",
    title: "MINDFULNESS",
    activity: "Recharge your mind.",
    note: "Nothing is optimised in this branch. The mind is permitted to settle like silt in still water.",
    tags: ["STILL", "SILT", "BREATHE"],
    variance: "0.0097%",
    aspect: "4:5",
    tint: "#9ED3B4",
    scenePrompt:
      "A misty stone garden at dawn with raked gravel, a single seated figure silhouetted, steam rising from a small hot spring, sage and pearl tones.",
  },
  {
    n: 9,
    id: "T-09",
    slug: "relationships",
    indexKey: "book-09",
    title: "RELATIONSHIPS",
    activity: "Reconnect with friends.",
    note: "One message sent, one old thread repaired. The friend you meant to call is still on the other end.",
    tags: ["LAUGHTER", "ROOFTOP", "LATE"],
    variance: "0.0318%",
    aspect: "3:2",
    tint: "#FF9E7A",
    scenePrompt:
      "A rooftop at night, friends in silhouette around a small table, city lights as warm bokeh, a shared laugh caught mid-motion, coral light.",
  },
  {
    n: 10,
    id: "T-10",
    slug: "personal-growth",
    indexKey: "book-10",
    title: "PERSONAL GROWTH",
    activity: "Work on your personal goals.",
    note: "Goals move when they are given hours, not intentions. This branch gives them one.",
    tags: ["ROOT", "STAKE", "SUNRISE"],
    variance: "0.0287%",
    aspect: "1:1",
    tint: "#8FBF6A",
    scenePrompt:
      "Macro of a seedling pushing through cracked concrete, a tiny stake with a string marker, sunrise backlight, creamy bokeh.",
  },
  {
    n: 11,
    id: "T-11",
    slug: "passion",
    indexKey: "book-11",
    title: "PASSION",
    activity: "Follow your passion.",
    note: "The thing you would do for free is flagged as high-variance. Recommended for anyone who has been postponing it.",
    tags: ["SPOTLIGHT", "MOTION", "ALL-IN"],
    variance: "0.0503%",
    aspect: "4:5",
    tint: "#FF4D4D",
    scenePrompt:
      "A dancer in mid-leap in an empty theatre under a single spotlight, motion blur on the fabric, deep crimson wings, dust in the beam.",
  },
  {
    n: 12,
    id: "T-12",
    slug: "experiences",
    indexKey: "book-12",
    title: "EXPERIENCES",
    activity: "Create something memorable.",
    note: "Memories form where the routine breaks. This branch is engineered to be remembered.",
    tags: ["LANTERNS", "WATER", "REMEMBER"],
    variance: "0.0610%",
    aspect: "16:9",
    tint: "#FFC857",
    scenePrompt:
      "Paper lanterns rising over a still lake at blue hour, a small wooden boat, reflections doubling the lights, gold against deep blue.",
  },
];

export const LOOM_TIMELINES: UnwrittenTimelineItem[] = RAW_TIMELINES.map(
  (raw) => {
    const dims = ASPECT_DIMENSIONS[raw.aspect];
    const nn = String(raw.n).padStart(2, "0");
    return {
      n: raw.n,
      id: raw.id,
      code: raw.id,
      slug: raw.slug,
      indexKey: raw.indexKey,
      title: raw.title,
      activity: raw.activity,
      note: raw.note,
      tags: raw.tags,
      variance: raw.variance,
      aspect: raw.aspect,
      w: dims.w,
      h: dims.h,
      side: raw.n % 2 === 1 ? -1 : 1,
      yBase: Y_BASE_BY_N[raw.n - 1],
      rollDeg: ROLL_DEG_BY_N[raw.n - 1],
      phase: (raw.n - 1) / 12,
      dialAngleRad: ((raw.n % 12) / 12) * Math.PI * 2,
      tint: raw.tint,
      art: `/unwritten-timeline/${nn}-${raw.slug}.webp`,
      artHd: `/unwritten-timeline/${nn}-${raw.slug}-hd.webp`,
      artPrompt: `${COMMON_ART_STYLE} ${raw.scenePrompt}`,
    };
  },
);
