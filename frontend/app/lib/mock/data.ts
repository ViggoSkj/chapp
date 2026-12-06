// Sample data copied from the design board (docs/overhaul/practice-workbench).
// Numbers are placeholders until the backend overhaul serves real values.
import type { Char, DailyQuestion, ExerciseInfo, Me, ReviewItem, TranslateRound } from "./types";

const c = (rows: [string, string, string][]): Char[] => rows.map(([h, py, m]) => ({ h, py, m }));

export const me: Me = {
  name: "Viggo",
  level: 7,
  levelXp: 340,
  levelSize: 500,
  todayXp: 70,
  dailyGoal: 150,
  streakDays: 12,
  reviewCount: 9,
};

export const daily: DailyQuestion = {
  id: "daily-4",
  index: 4,
  total: 10,
  tag: "Revisit · scored 60",
  firstTried: "24 Nov",
  chars: c([["他", "tā", "he, him"], ["们", "men", "plural marker for people"], ["觉", "jué", "to feel, sense"], ["得", "de", "觉得 juéde = to think, feel"], ["在", "zài", "at, in"], ["学", "xué", "to study"], ["校", "xiào", "school (学校 xuéxiào)"], ["听", "tīng", "to listen"], ["音", "yīn", "sound"], ["乐", "yuè", "music (音乐 yīnyuè)"], ["很", "hěn", "very"], ["有", "yǒu", "to have"], ["意", "yì", "meaning, idea"], ["思", "si", "thought (有意思 = interesting)"]]),
  answer: "They feel school music is interesting.",
  reference: "They think listening to music at school is interesting.",
  score: 60,
  verdict: "Close.",
  feedback: "“在学校听音乐” is the activity — listening to music at school — not “school music”.",
  queue: [{ zh: "他们觉得在学校听音乐…", score: 60 }, { zh: "我把书放在桌子上了。", score: 40 }, { zh: "明天我们一起去公园…", score: 55 }],
  queueTotal: 7,
};

export const translate: TranslateRound = {
  id: "tr-12",
  direction: "en-zh",
  prompt: "I put the book on the table.",
  draft: "我放书在桌子上。",
  difficulty: "Medium",
  chars: c([["我", "wǒ", "I, me"], ["把", "bǎ", "puts the object before the verb"], ["书", "shū", "book"], ["放", "fàng", "to put, place"], ["在", "zài", "at, on"], ["桌", "zhuō", "table"], ["子", "zi", "noun suffix (桌子 zhuōzi = table)"], ["上", "shàng", "on, on top of"], ["了", "le", "marks a completed action"]]),
  score: 70,
  feedback: "Meaning is clear. For moving an object somewhere, use 把 + object + 放在 + place, and add 了 for a finished action.",
  recent: [{ text: "She bought two tickets.", score: 100 }, { text: "We’re going to the park.", score: 90 }, { text: "He has never been to Beijing.", score: 55 }],
};

export const listening = {
  id: "ls-7",
  durationLabel: "0:03.2",
  draft: "Tomorrow we go to the park…",
  chars: c([["明", "míng", "bright (明天 míngtiān = tomorrow)"], ["天", "tiān", "day"], ["早", "zǎo", "early (早上 zǎoshang = morning)"], ["上", "shang", "part of 早上, morning"], ["我", "wǒ", "I, me"], ["们", "men", "plural marker (我们 = we)"], ["一", "yì", "one"], ["起", "qǐ", "to rise (一起 yìqǐ = together)"], ["去", "qù", "to go"], ["公", "gōng", "public"], ["园", "yuán", "garden (公园 gōngyuán = park)"], ["跑", "pǎo", "to run"], ["步", "bù", "step (跑步 pǎobù = to jog)"], ["吧", "ba", "makes a suggestion: “let’s…”"]]),
  score: 55,
  meaning: "Let’s go running in the park together tomorrow morning.",
};

export const grammar = {
  id: "gr-ba-3",
  pattern: "把",
  name: "Object before the verb",
  formula: "Subject + 把 + object + verb + result",
  sentence: "他把书放在桌子上了。",
  chars: c([["他", "tā", "he, him"], ["把", "bǎ", "puts the object before the verb"], ["书", "shū", "book"], ["放", "fàng", "to put, place"], ["在", "zài", "at, on"], ["桌", "zhuō", "table"], ["子", "zi", "noun suffix (桌子 zhuōzi = table)"], ["上", "shàng", "on, on top of"], ["了", "le", "marks a completed action"]]),
  question: "Where is the book now?",
  options: ["On the table", "In his bag", "Still at the shop", "He is reading it"],
  right: 0,
  explanation: "把 moves 书 before 放; 在桌子上 tells you where it ended up.",
  patterns: [
    { h: "了", name: "Completed", state: "Due", bg: "#FFE3A1" },
    { h: "把", name: "Object first", state: "Now", bg: "#19C39A" },
    { h: "在", name: "Ongoing", state: "Kept", bg: "#C9F3E7" },
    { h: "因为", name: "Because…so", state: "New", bg: "#F0F1F7" },
  ],
};

export const story = {
  id: "gm-story-2",
  title: "Order a mini-story",
  pattern: "就",
  sentences: [["早上我起晚了。", "I got up late this morning."], ["所以我没吃早饭就出门了。", "So I left without eating breakfast."], ["到了公司，同事给了我一个包子。", "At work, a colleague gave me a steamed bun."], ["我觉得今天运气不错。", "I think I’m lucky today."]] as [string, string][],
  shown: [2, 0, 3, 1],
  linking: c([["所", "suǒ", "所以 suǒyǐ = so, therefore"], ["以", "yǐ", "part of 所以"], ["我", "wǒ", "I, me"], ["没", "méi", "did not"], ["吃", "chī", "to eat"], ["早", "zǎo", "early, morning"], ["饭", "fàn", "meal (早饭 zǎofàn = breakfast)"], ["就", "jiù", "then, right away"], ["出", "chū", "to go out"], ["门", "mén", "door (出门 chūmén = leave home)"], ["了", "le", "marks a completed action"]]),
  games: {
    Reading: ["Order a mini-story", "Who did what?", "Find the evidence"],
    Writing: ["Change one fact", "Combine two thoughts", "Repair a mistake"],
    Listening: ["Follow a voice message", "Catch the small word", "Predict and check"],
  },
};

export const study = {
  text: "我们周末一起去看电影吧。",
  loadedFrom: "Loaded from your practice on 28 Nov",
  chars: c([["我", "wǒ", "I, me"], ["们", "men", "plural marker (我们 = we)"], ["周", "zhōu", "week"], ["末", "mò", "end (周末 zhōumò = weekend)"], ["一", "yì", "one"], ["起", "qǐ", "to rise (一起 yìqǐ = together)"], ["去", "qù", "to go"], ["看", "kàn", "to look, watch"], ["电", "diàn", "electric"], ["影", "yǐng", "shadow (电影 diànyǐng = film)"], ["吧", "ba", "makes a suggestion: “let’s…”"]]),
  pinned: ["周", "末"],
  saved: ["他们觉得在学校听音乐很有意思。", "我把书放在桌子上了。", "明天早上我们一起去公园跑步吧。"],
};

export const reviewItems: ReviewItem[] = [
  { id: "r1", zh: "他们觉得在学校听音乐很有意思。", kind: "Missed", filter: "miss", src: "Translate · read", when: "Missed 24 Nov · 11 days ago", last: "Scored 60", lastNote: "“They feel school music is interesting.”", reason: "Mixed up similar words", reasonNote: "Your note: read 在学校听音乐 as “school music”", tag: "Mixed up similar words", xp: "+25 fix", actions: [{ t: "Exact retry", d: "Same sentence, answer again", xp: "+25 fix" }, { t: "Fresh prompt on 在…听音乐", d: "A new sentence that needs the same reading", xp: "+30 fix" }] },
  { id: "r2", zh: "我把书放在桌子上了。", kind: "Missed", filter: "miss", src: "Translate · write", when: "Missed yesterday 18:10 · 16 h ago", last: "Scored 40", lastNote: "我放书在桌子上。", reason: "Word order / grammar", reasonNote: "Linked to the 把 pattern", tag: "Fix bonus in 4 h", xp: "+5 now", actions: [{ t: "Exact retry now", d: "You saw the answer recently, so only +5", xp: "+5" }, { t: "Wait 4 h for the full fix bonus", d: "Retry after 20 h for +25", xp: "+25 later" }] },
  { id: "r3", zh: "还 · huán · return", kind: "Missed detail", filter: "detail", src: "From your note", when: "Noted 3 Dec", last: "Reading · 35%", lastNote: "“I understood everything except 还”", reason: "Self-reported reading difficulty", reasonNote: "Linked by you to 还 · huán", tag: "Forgot a character", xp: "+30 fix", actions: [{ t: "Fresh sentence that needs “return”", d: "Reading, Translate Mandarin → English", xp: "+30 fix" }, { t: "Practice this use", d: "Short set: reading, listening or writing", xp: "normal XP" }] },
  { id: "r4", zh: "里 lǐ · 离 lí", kind: "Missed detail", filter: "detail", src: "Listening confusion", when: "Heard as 里 twice", last: "Listening · 28%", lastNote: "离学校很近 heard as “inside school”", reason: "Didn’t catch the sound", reasonNote: "Slower audio, one contrast at a time", tag: "Didn’t catch the sound", xp: "+30 fix", actions: [{ t: "Slow listening contrast", d: "Hear one, pick 里 or 离, then a sentence", xp: "+30 fix" }, { t: "Exact retry", d: "Same audio again", xp: "+25 fix" }] },
  { id: "r5", zh: "一边…一边…", kind: "Due", filter: "due", src: "Grammar pattern · Learned", when: "Due today", last: "Kept once", lastNote: "2nd spaced review", reason: "Spaced review", reasonNote: "Answer right to keep it", tag: "Keep a pattern", xp: "+75 kept", actions: [{ t: "Write a reply using 一边…一边…", d: "Meaning and grammar scored separately", xp: "+75 kept" }, { t: "Choose the correct form", d: "Quicker, recognition only", xp: "+15" }] },
  { id: "r6", zh: "条 · measure word", kind: "Due", filter: "due", src: "Measure words", when: "Due today", last: "Right 3 times", lastNote: "一条路 · 一条鱼", reason: "Spaced review", reasonNote: "Interval grows each time", tag: "Due today", xp: "+15", actions: [{ t: "Fill the blank", d: "Pick the classifier in context", xp: "+15" }] },
  { id: "r7", zh: "我还没吃饭呢。", kind: "Due", filter: "due", src: "Translate · listen", when: "Due today", last: "Scored 100", lastNote: "Fixed on 28 Nov", reason: "Check it stuck", reasonNote: "Fixed items return once more", tag: "Due today", xp: "+15", actions: [{ t: "Hear it and translate", d: "Mandarin audio → English", xp: "+15" }] },
];

export const exercises: ExerciseInfo[] = [
  { n: 1, slug: "translate", href: "/translate", title: "Translate a sentence", description: "Give the full meaning in your own words. Choose a saved concept as the focus if you like.", variants: ["Read → English", "Hear → English", "English → Mandarin"], track: "Reading · Listening · Writing", xp: "up to 60 XP", skills: "rlw", isNew: false, color: "#DCE3FF", suggested: false },
  { n: 2, slug: "spot", href: "/exercises/spot", title: "Spot the difference", description: "Find the one detail that changes the meaning, then say it in a fresh Mandarin sentence.", variants: ["Numbers", "Places", "Time", "Negation", "Sequence"], track: "Reading + Writing", xp: "10 + 30 XP", skills: "rw", isNew: true, color: "#FFC531", suggested: true },
  { n: 3, slug: "order", href: "/exercises/order", title: "Put events in order", description: "Read a mini-story or hear a voice message and put three events in order.", variants: ["Reading", "Listening"], track: "Reading or Listening", xp: "12 XP", skills: "rl", isNew: true, color: "#19C39A", suggested: true },
  { n: 4, slug: "evidence", href: "/exercises/evidence", title: "Find the evidence", description: "Answer a question about a passage, then pick the Mandarin phrase that proves it.", variants: ["Who", "Where", "Which words"], track: "Reading", xp: "10 + 10 XP", skills: "r", isNew: true, color: "#FF5C8A", suggested: false },
  { n: 5, slug: "grammar", href: "/grammar", title: "Choose the correct form", description: "Pick the meaning of a construction, the sentence that fits a situation, or the measure word.", variants: ["Meaning", "Sentence choice", "Measure words"], track: "Grammar", xp: "8–10 XP", skills: "g", isNew: false, color: "#FFE3A1", suggested: false },
  { n: 6, slug: "reply", href: "/exercises/reply", title: "Write a reply", description: "Write your own Mandarin reply to a situation. Meaning and grammar are checked separately.", variants: ["Named pattern", "Combine two facts", "Mixed review"], track: "Writing + Grammar", xp: "up to 45 XP", skills: "wg", isNew: true, color: "#FF7A1A", suggested: false },
  { n: 7, slug: "rewrite", href: "/exercises/rewrite", title: "Rewrite a sentence", description: "Edit a Mandarin starter to meet one instruction.", variants: ["Change a fact", "Make it a question", "Repair my mistake"], track: "Writing (repair: Revisit)", xp: "25–35 XP", skills: "w", isNew: true, color: "#C9F3E7", suggested: true },
  { n: 8, slug: "predict", href: "/exercises/predict", title: "Predict and check", description: "Hear the start of a message, guess what happens, then hear the end and choose.", variants: ["Warm-up guess", "Scored ending"], track: "Listening", xp: "12 XP", skills: "l", isNew: true, color: "#FFE0E9", suggested: false },
];

export const today = {
  dateLabel: "Friday 5 December · your day runs on UTC",
  plan: { rounds: 10, minutes: 15, headline: "Fix 3 misses, keep a pattern, then try something new.", parts: [{ n: 3, t: "Review retry", bg: "#FFD2DE" }, { n: 1, t: "Keep a pattern", bg: "#C9F3E7" }, { n: 3, t: "Translate", bg: "#DCE3FF" }, { n: 2, t: "Spot the difference", bg: "#FFE3A1" }, { n: 1, t: "Put events in order", bg: "#FFE0E9" }] },
  pendingXp: 12,
  quests: [
    { t: "Fix two", d: "Fix 2 Review items, 20 h after the miss", progress: "1 / 2", xp: 40, done: false },
    { t: "Keep a pattern", d: "一边…一边… is due today", progress: "0 / 1", xp: 40, done: false },
    { t: "Look back on one miss", d: "Done · you added a reason at 08:14", progress: "", xp: 15, done: true },
  ],
  inbox: [
    { cls: "bad", b: "Missed · ready", strong: "4 to retry", span: "Missed 20+ h ago · fix bonus +25 each" },
    { cls: "inf", b: "Missed detail", strong: "2 fresh prompts", span: "还 · huán and 里 vs 离 · bonus +30" },
    { cls: "ok", b: "Due review", strong: "3 due today", span: "2 patterns · 1 measure word · +15 each" },
  ],
  week: { days: [["Mon", "on"], ["Tue", "on"], ["Wed", "rest"], ["Thu", "on"], ["Fri", "today"], ["Sat", ""], ["Sun", ""]] as [string, string][], practiceDays: [4, 5], answers: [38, 60] },
  restDays: "1 of 2",
  milestone: "30 days · +300",
  sinceLast: [
    { k: "ok", when: "Yesterday", html: "Kept 把 sentences", d: "spaced review correct", xp: 75 },
    { k: "inf", when: "Yesterday", html: "", d: "12 new expressions from Anki joined your library", xp: 0 },
    { k: "said", when: "Wed", html: "", d: "Fixed 我把书放在桌子上了 · forgot a character", xp: 25 },
  ],
  weakest: { name: "Listening", pct: 41, sub: "Track level 4 · Starting · 120 XP this week", href: "/listening" },
};

export const session = {
  totalXp: 479,
  headline: "Level 8 reached · daily goal done (549 / 150)",
  sub: "2 fixes after a gap, 1 pattern kept, all three quests finished.",
  newLevel: 8,
  tracks: [
    { name: "Reading", xp: 146, w: 100, band: "band-hi", sub: "4 rounds" },
    { name: "Listening", xp: 30, w: 21, band: "band-mid", sub: "1 round" },
    { name: "Writing", xp: 30, w: 21, band: "band-mid", sub: "2 rounds" },
    { name: "Grammar", xp: 103, w: 71, band: "band-hi", sub: "incl. +75 kept" },
    { name: "Revisit", xp: 50, w: 34, band: "band-mid", sub: "2 fixes × 25" },
  ],
  rounds: [
    { s: "100", ex: "Review · exact retry", why: "Read 50 + fixed after 11 days 25", xp: "+75", bg: "#19C39A" },
    { s: "100", ex: "Keep a pattern · 一边…一边…", why: "Write a reply 35 + kept 75", xp: "+110", bg: "#19C39A" },
    { s: "90", ex: "Translate · read Mandarin", why: "40 × 0.9", xp: "+36", bg: "#19C39A" },
    { s: "100", ex: "Review · exact retry", why: "Read 50 + fixed after 2 days 25", xp: "+75", bg: "#19C39A" },
    { s: "55", ex: "Spot the difference", why: "Spotted the time 10 · meaning 15 · detail missed", xp: "+25", bg: "#FFC531" },
    { s: "0", ex: "Put events in order", why: "Order wrong · nothing for guessing", xp: "0", bg: "#FF5C8A" },
    { s: "0", ex: "Translate · read Mandarin", why: "I don’t know · never penalised", xp: "0", bg: "#FF5C8A" },
    { s: "60", ex: "Translate · hear Mandarin", why: "50 × 0.6", xp: "+30", bg: "#FFC531" },
    { s: "…", ex: "Translate · write Mandarin", why: "Still grading", xp: "pending", bg: "#F0F1F7" },
    { s: "100", ex: "Choose the correct form", why: "Measure word 条", xp: "+8", bg: "#19C39A" },
  ],
  miss: {
    round: 7,
    chars: c([["我", "wǒ", "I"], ["明", "míng", "bright"], ["天", "tiān", "day (明天 tomorrow)"], ["去", "qù", "to go"], ["还", "huán", "return"], ["书", "shū", "book"], ["。", "", ""]]),
    english: "I’ll return the book tomorrow.",
  },
};

export const whyChips = {
  general: ["New word", "Forgot a character", "Word order / grammar", "Mixed up similar words", "Rushed or guessed"],
  listening: ["Didn’t catch the sound", "New word", "Too fast", "Knew the words, missed the meaning", "Guessed"],
};
