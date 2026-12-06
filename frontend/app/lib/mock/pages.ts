// Sample data for the new exercises and the overview pages, copied from the board.

export const spot = {
  variant: "Time",
  planLabel: "Daily plan · 5 of 10",
  template: ["我们", "在图书馆见吧。"] as [string, string],
  a: "三点",
  b: "四点半",
  options: [{ k: "A", t: "Who is meeting", right: false }, { k: "B", t: "The time", right: true }, { k: "C", t: "The place", right: false }, { k: "D", t: "Whether they’ll meet", right: false }],
  spotted: "Right: the time. A says 三点 (3:00), B says 四点半 (4:30).",
  writeTask: "place",
  draft: "我们三点在咖啡馆见吧。",
  why: ["Didn’t know the word", "Read it too fast", "Mixed up numbers", "Rushed or guessed"],
};

export const order = {
  story: "小王下班以后先去银行取了钱。然后她给妈妈打了电话。吃完晚饭，她才去超市买水果。",
  voice: "Voice message from 小王 · 18 s",
  events: ["She phoned her mother", "She took money out at the bank", "She bought fruit at the supermarket"],
  right: [1, 0, 2],
  explanation: "先 … 然后 … 才 gives the order: bank, phone call, supermarket. No XP for a partly right order.",
  why: ["Didn’t know 才", "Lost track of the order", "Didn’t catch the sound", "Rushed or guessed"],
};

export const evidence = {
  chunks: ["小林周六本来想去公园，", "可是下雨了。", "她只好在家附近的", "咖啡馆", "看书，", "没想到在那儿", "遇到了", "老同学。"],
  evidence: [2, 3, 5],
  question: "Where did 小林 meet her old classmate?",
  options: [{ k: "A", t: "At the park", right: false }, { k: "B", t: "At a café near her home", right: true }, { k: "C", t: "At school", right: false }, { k: "D", t: "At her home", right: false }],
  answer: "A café near her home",
  hint: "Look at 在家附近的咖啡馆",
};

export const reply = {
  variants: ["Named pattern", "Combine two facts", "Mixed review"],
  names: ["Named pattern", "Combine two facts", "Mixed review · target hidden"],
  situations: [
    "Your friend asks you to dinner tonight. You’re busy, but you still want to go. Reply using 虽然…但是….",
    "Combine: you’re busy today · you can eat together tonight. Write one sentence.",
    "Your friend asks you to dinner tonight. You’re busy, but you still want to go. Pick the construction yourself.",
  ],
  draft: "虽然我很忙，但是我晚上可以跟你吃饭。",
  alt: "虽然我今天很忙，但是晚上可以一起吃饭。",
  base: [[15, 20], [15, 15], [15, 20]] as [number, number][],
};

export const rewrite = [
  { label: "Change a fact", starter: "他昨天去了北京。", instr: "Change one fact: he went to Shanghai, not Beijing.", draft: "他昨天去了上海。", diff: ["他昨天去了", "上海", "。"], xp: 25, why: "10 + 15 Writing" },
  { label: "Make a question", starter: "他昨天去了北京。", instr: "Make it a question about when he went.", draft: "他什么时候去了北京？", diff: ["他", "什么时候", "去了北京？"], xp: 25, why: "10 + 15 Writing" },
  { label: "Repair my mistake", starter: "我放书在桌子上。", instr: "Repair it: use 把 so the word order is right.", draft: "我把书放在桌子上了。", diff: ["我", "把书放", "在桌子上了。"], xp: 35, why: "10 + 15 Writing + 10 Revisit for repairing your own wording" },
];

export const predict = {
  prompt: "The message starts: a friend is at the train station and something went wrong. What do you think happens next?",
  guesses: ["The train is late", "They lost their ticket", "They went to the wrong station"],
  finals: [{ k: "A", t: "The train is late, so they’ll go tomorrow morning", right: true }, { k: "B", t: "The train is late, so they’ll take a taxi", right: false }, { k: "C", t: "They missed the train and will come next week", right: false }, { k: "D", t: "The train left early", right: false }],
  transcript: ["我已经到火车站了，可是火车晚点了。", "我们改成明天早上走吧", "，你不用来接我了。"] as [string, string, string],
  why: ["Didn’t catch the sound", "Too fast", "New word", "Rushed or guessed"],
};

export const focus = {
  sets: {
    Reading: [["Translate · read Mandarin", "Reading"], ["Find the evidence", "Reading"], ["Translate · read Mandarin", "Reading"]],
    Listening: [["Translate · hear Mandarin", "Listening"], ["Predict and check", "Listening"], ["Put events in order · listen", "Listening"]],
    Writing: [["Translate · write Mandarin", "Writing"], ["Write a reply", "Writing"], ["Rewrite a sentence", "Writing"]],
    Mix: [["Translate · write Mandarin", "Writing"], ["Translate · hear Mandarin", "Listening"], ["Find the evidence", "Reading"], ["Write a reply", "Writing"], ["Spot the difference", "Reading + Writing"]],
  } as Record<string, [string, string][]>,
  prompt: "I’ll return the book tomorrow.",
  draft: "我明天还书。",
  other: { py: "hái", m: "still, yet", pct: 82 },
};

export const progress = {
  totalXp: "2,290",
  tracks: [
    { name: "Reading", lv: 9, band: "Building", xp: 1020, w: 64, c: "#19C39A", from: "Translate (read Mandarin), reading variants of Put events in order and Find the evidence, and Spot the difference." },
    { name: "Listening", lv: 4, band: "Starting", xp: 310, w: 22, c: "#3557FF", from: "Translate (hear Mandarin), listening variants and Predict and check." },
    { name: "Writing", lv: 7, band: "Building", xp: 560, w: 48, c: "#FF7A1A", from: "Translate (write Mandarin), Write a reply, Rewrite a sentence and the writing half of Spot the difference." },
    { name: "Grammar", lv: 6, band: "Building", xp: 280, w: 71, c: "#FF5C8A", from: "Choose the correct form, the grammar half of Write a reply and Learned / Kept pattern bonuses." },
    { name: "Revisit", lv: 3, band: "Starting", xp: 120, w: 35, c: "#FFC531", from: "fix bonuses from the Review inbox." },
  ],
  daySeed: [3, 5, 2, 7, 4, 6, 1, 8, 5, 3, 6, 2, 7, 9, 4, 5, 3, 6, 8, 2, 5, 7, 4, 6, 3, 9, 5, 4],
  pace: [
    ["Translate · read Mandarin", "64", "64", "41", "48 s", "1,980", false],
    ["Translate · hear Mandarin", "22", "21", "9", "71 s", "760", false],
    ["Translate · write Mandarin", "31", "31", "14", "95 s", "1,240", false],
    ["Choose the correct form", "58", "58", "47", "14 s", "500", false],
    ["Write a reply", "12", "12", "5", "2 m 10 s", "310", false],
    ["Spot the difference", "6", "6", "4", "58 s", "190", true],
  ] as [string, string, string, string, string, string, boolean][],
  badges: [
    { state: "Earned", t: "Fixer I", d: "Fixed 1 Review item after a gap", w: 100, cls: "ok" },
    { state: "8 of 10", t: "Fixer II", d: "Fix 10 items after a gap", w: 80, cls: "inf" },
    { state: "Earned", t: "Pattern keeper", d: "Kept your first pattern", w: 100, cls: "ok" },
    { state: "6 of 10", t: "Sharp ears", d: "Listening ≥ 0.9 at 20+ characters", w: 60, cls: "inf" },
    { state: "14 of 20", t: "Reflective", d: "Add a reason to 20 misses", w: 70, cls: "inf" },
    { state: "12 of 30", t: "Steady", d: "30-day streak", w: 40, cls: "none" },
  ],
  streak: { now: 12, best: 19 },
  goals: { daily: 150, days: 5, answers: 60 },
  pendingXp: 12,
};

export const roadmap = {
  items: [
    { zh: "他们觉得在学校听音乐很有意思。", mode: "Mandarin → English", s1: 60, s2: 100, d1: "24 Nov", d2: "3 Dec", a1: "They feel school music is interesting.", a2: "They think listening to music at school is interesting.", n1: "Read 在学校听音乐 as “school music”.", n2: "Activity read correctly.", why: "You now read 在学校听音乐 as one activity: listening to music at school." },
    { zh: "我把书放在桌子上了。", mode: "English → Mandarin", s1: 40, s2: 90, d1: "18 Nov", d2: "2 Dec", a1: "我放书在桌子上。", a2: "我把书放在桌子上了。", n1: "Word order, no 把.", n2: "Used 把 with the right order.", why: "You started using 把 to put the object before the verb." },
    { zh: "明天我们一起去公园散步吧。", mode: "Hear Mandarin → English", s1: 55, s2: 85, d1: "20 Nov", d2: "30 Nov", a1: "Tomorrow we go to the park.", a2: "Let’s go for a walk in the park together tomorrow.", n1: "Missed 散步 and 吧.", n2: "Only “together” slightly late.", why: "You now catch 散步 by ear and hear 吧 as a suggestion." },
    { zh: "我还没吃饭呢。", mode: "Mandarin → English", s1: 30, s2: 100, d1: "10 Nov", d2: "28 Nov", a1: "I return to eat.", a2: "I haven’t eaten yet.", n1: "Read 还 as huán.", n2: "Read 还没 as “not yet”.", why: "还没 now reads as “not yet” (hái), not “return”." },
    { zh: "虽然下雨，但是我们还是去了。", mode: "English → Mandarin", s1: 50, s2: 70, d1: "25 Nov", d2: "4 Dec", a1: "下雨，我们去了。", a2: "虽然下雨，我们还是去了。", n1: "No contrast words.", n2: "Dropped 但是; still natural.", why: "You now add the 虽然 contrast; 但是 is the next step." },
  ],
  total: 23,
  path: [[60, "done"], [40, "done"], [55, "done"], [30, "done"], [50, "now"], [null, "lock"], [null, "lock"], [null, "lock"]] as [number | null, string][],
  badge: { have: 3, need: 5 },
};

export const connections = {
  anki: { deck: "Mandarin · reviewed cards only (-is:new -is:learn)", inPractice: "1,284", lastNew: 12, lastAt: "07:52", lapsed: 3, unresolved: 5 },
  import: { batch: "Batch 9 of 14 · 1,412 graded exercises", pct: 64, done: "Done · 3 Dec", reading: 640, listening: 210, writing: 188, newEntries: 37 },
  pins: ["还", "银", "觉", "感", "离", "里", "散", "步", "把", "被"],
  pinTotal: 18,
  account: { user: "viggo" },
  services: [["Sentence practice", "Working", "b-ok"], ["Grading", "Working", "b-ok"], ["Audio", "Slow today", "b-warn"]] as [string, string, string][],
};

export const usage = {
  windows: ["24 hours", "7 days", "30 days", "90 days"],
  factors: [0.15, 1, 4.2, 12],
  kpis: [["Sessions", 58, "signed-in sessions"], ["Answers", 930, "original answers"], ["XP earned", 9400, "all tracks"], ["Errors", 4, "pages + API"]] as [string, number, string][],
  pages: [["/", 142, 0, "1 m", 0, "New"], ["/practice", 96, 410, "13 m", 1, ""], ["/reviews", 58, 160, "7 m", 0, "New"], ["/exercises", 41, 120, "9 m", 0, "New"], ["/grammar", 37, 150, "6 m", 0, ""], ["/library", 33, 0, "4 m", 0, "New"], ["/games", 22, 90, "5 m", 2, ""], ["/study", 18, 0, "8 m", 0, ""], ["/progress", 16, 0, "1 m", 0, ""], ["/roadmap", 9, 0, "2 m", 0, ""]] as [string, number, number, string, number, string][],
  api: [["POST /exercises", "1.9 s", "0.4% err", "b-ok"], ["POST /exercises/{id}/attempts", "2.6 s", "0.2% err", "b-ok"], ["GET /xp", "120 ms", "0%", "b-ok"], ["GET /library", "210 ms", "0%", "b-ok"], ["Assistant lookups", "640 ms", "2.1% err", "b-warn"]] as [string, string, string, string][],
  perf: [["Largest paint (p75)", "1.4 s"], ["Input delay (p75)", "90 ms"], ["Layout shift", "0.01"]] as [string, string][],
};
