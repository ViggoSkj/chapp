// Shapes the overhaul screens read. They follow the backend overhaul contracts
// (XP-PLAN.md, LEARNING-LIBRARY.md, ASSISTANT-CONTEXT.md) closely enough that the
// mock client in ./api.ts can later be swapped for real requests.

export type Char = { h: string; py: string; m: string };

export type Skill = "Reading" | "Listening" | "Writing";
export type Band = "band-hi" | "band-mid" | "band-lo" | "band-nm";

/** Chance (0–100) of getting a meaning right today in one skill. `null` = not measured. */
export type Strength = { p: number | null; estimate: boolean; sub: string };

export type Me = {
  name: string;
  level: number;
  levelXp: number;
  levelSize: number;
  todayXp: number;
  dailyGoal: 50 | 150 | 300;
  streakDays: number;
  reviewCount: number;
};

export type AssistantContext = {
  where: string;
  sees: string[];
  recent: string[];
  looks: string[];
  placeholder: string;
  suggest: string[];
};

export type TranslateRound = {
  id: string;
  direction: "zh-en" | "en-zh";
  prompt: string;
  draft: string;
  difficulty: string;
  chars: Char[];
  score: number;
  feedback: string;
  recent: { text: string; score: number }[];
};

export type DailyQuestion = {
  id: string;
  index: number;
  total: number;
  tag: string;
  firstTried: string;
  chars: Char[];
  answer: string;
  reference: string;
  score: number;
  verdict: string;
  feedback: string;
  queue: { zh: string; score: number }[];
  queueTotal: number;
};

export type ReviewItem = {
  id: string;
  zh: string;
  kind: "Missed" | "Missed detail" | "Due";
  filter: "miss" | "detail" | "due";
  src: string;
  when: string;
  last: string;
  lastNote: string;
  reason: string;
  reasonNote: string;
  tag: string;
  xp: string;
  actions: { t: string; d: string; xp: string }[];
};

export type ExerciseInfo = {
  n: number;
  slug: string;
  href: string;
  title: string;
  description: string;
  variants: string[];
  track: string;
  xp: string;
  skills: string;
  isNew: boolean;
  color: string;
  suggested: boolean;
};

export type LibraryEntry = {
  id: string;
  h: string;
  py: string;
  m: string;
  role: string;
  groups: string[];
  source: string;
  R: Strength;
  L: Strength;
  W: Strength;
  xp: number;
  unresolved?: boolean;
  entryId?: string;
};

export type MeaningDetail = {
  id: string;
  py: string;
  m: string;
  role: string;
  tags: string[];
  xp: number;
  tracks: [string, number][];
  meters: { skill: Skill; p: number | null; estimate: boolean; head: string; trend: (number | null)[]; next: string }[];
  note: string;
  examples: { a: string; b: string; en: string; where: string }[];
  sources: { kind: string; t: string; when: string }[];
  history: { k: "ok" | "bad" | "said" | "inf" | "none"; when: string; t: string; d: string; xp: string; move: string }[];
};

export type CharacterEntry = {
  id: string;
  h: string;
  title: string;
  alsoIn: string;
  meanings: MeaningDetail[];
  note?: { text: string; date: string; linkedTo: string };
};
