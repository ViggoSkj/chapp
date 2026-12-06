import type { CharacterEntry, LibraryEntry, Strength } from "./types";

type Raw = [number | null, 0 | 1, string];
const s = ([p, est, sub]: Raw): Strength => ({ p, estimate: !!est, sub });
const N: Raw = [null, 0, "No attempts yet"];

const raw: [string, string, string, string, string, string[], string, Raw, Raw, Raw, number, string?, boolean?][] = [
  ["huan", "还", "huán", "return something", "verb", ["everyday", "this week"], "Anki", [84, 0, "2 answers · steady"], [31, 0, "Missed · comes back soon"], [null, 0, "Used once with help"], 130, "huan"],
  ["hai", "还", "hái", "still, yet", "adverb", ["everyday"], "Added by you", [62, 1, "Estimate · 3 starting credits"], [null, 0, "Heard 5× · never tested"], [71, 1, "1 answer so far"], 35, "huan"],
  ["ding", "订", "dìng", "to book, reserve", "verb", ["travel"], "Anki", [76, 0, "3 answers"], [68, 1, "1 answer so far"], N, 96],
  ["zuo", "坐", "zuò", "to ride, take (a vehicle)", "verb", ["travel"], "Anki", [58, 1, "Estimate · 4 starting credits"], [null, 0, "Heard 2× · never tested"], N, 0],
  ["yinhang", "银行", "yínháng", "bank", "noun", ["money", "travel"], "Anki", [88, 0, "5 answers · steady"], [null, 0, "Heard 2× · never tested"], N, 150],
  ["zhang", "张", "zhāng", "for flat things (tickets, tables)", "classifier", ["travel"], "Anki", [70, 1, "1 answer so far"], N, [22, 1, "Wrote 个 instead"], 24],
  ["yibian", "一边…一边…", "yìbiān… yìbiān…", "doing two things at once", "pattern", ["everyday"], "Grammar", [91, 0, "3 answers · steady"], N, [40, 0, "Needed a hint"], 105],
  ["xing", "行", "xíng / háng", "No meaning chosen yet", "unsorted", [], "Anki", N, N, N, 0, undefined, true],
  ["jie", "借", "jiè", "to borrow, lend", "verb", ["everyday"], "Anki", [80, 0, "2 answers"], [35, 0, "Mixed up with 还"], N, 70],
  ["le", "了", "le", "change or completion", "particle", ["everyday"], "Grammar", [86, 0, "6 answers · steady"], [null, 0, "Heard 9× · never tested"], [38, 0, "Left it out twice"], 160],
  ["ba", "把", "bǎ", "puts the object first", "pattern", ["everyday"], "Grammar", [79, 0, "2 answers"], N, [30, 0, "Wrong word order"], 60],
  ["piao", "票", "piào", "ticket", "noun", ["travel"], "Anki", [90, 0, "3 answers · steady"], [null, 0, "Heard 1× · never tested"], N, 90],
  ["jichang", "机场", "jīchǎng", "airport", "noun", ["travel"], "Anki", [87, 0, "2 answers"], [74, 1, "1 answer so far"], N, 100],
  ["qian", "钱", "qián", "money", "noun", ["money"], "Anki", [66, 1, "Estimate · 6 starting credits"], [82, 0, "2 answers"], [77, 1, "1 answer so far"], 130],
  ["pianyi", "便宜", "piányi", "cheap", "adjective", ["money"], "Anki", [72, 1, "1 answer so far"], N, N, 40],
  ["kuai", "快", "kuài", "fast; soon", "adjective", ["everyday"], "Anki", [55, 1, "Estimate · 2 starting credits"], [null, 0, "Heard 3× · never tested"], N, 0],
  ["yijing", "已经", "yǐjīng", "already", "adverb", ["everyday"], "Anki", [93, 0, "3 answers · steady"], [85, 0, "2 answers"], [81, 0, "2 answers"], 210],
  ["ben", "本", "běn", "for books", "classifier", ["everyday"], "Anki", [74, 1, "1 answer so far"], N, [69, 1, "1 answer so far"], 50],
];

export const libraryEntries: LibraryEntry[] = raw.map(r => ({
  id: r[0], h: r[1], py: r[2], m: r[3], role: r[4], groups: r[5], source: r[6],
  R: s(r[7]), L: s(r[8]), W: s(r[9]), xp: r[10], entryId: r[11], unresolved: r[12],
}));

export const libraryMeta = {
  roles: ["verb", "noun", "adjective", "adverb", "classifier", "particle", "pattern"],
  groups: ["travel", "money", "everyday", "this week"],
  import: { exercises: "[N]", characters: "[N]", finished: "[date]" },
  anki: { synced: "[date, time]", added: "[N]" },
};

export const characterEntries: CharacterEntry[] = [
  {
    id: "huan",
    h: "还",
    title: "还 has two uses.",
    alsoIn: "还书 · 还钱 · 还是",
    note: { text: "I understood everything except 还.", date: "30 Nov · reading", linkedTo: "huan" },
    meanings: [
      {
        id: "huan", py: "huán", m: "return something", role: "verb", tags: ["everyday", "this week"], xp: 130,
        tracks: [["Reading", 100], ["Listening", 0], ["Writing", 0], ["Revisit", 30]],
        meters: [
          { skill: "Reading", p: 84, estimate: false, head: "2 unaided answers on different days", trend: [null, null, null, 35, 30, 70, 84, 82], next: "Stays above 70% for about 6 more days" },
          { skill: "Listening", p: 31, estimate: false, head: "Tested once: wrote “borrow”", trend: [null, null, null, null, 55, 55, 31, 30], next: "Comes back in your next session" },
          { skill: "Writing", p: null, estimate: false, head: "Used once, right after an example", trend: [null, null, null, null, null, null, null, null], next: "One writing round will measure it" },
        ],
        note: "Hearing 还 in a sentence about something else doesn’t move these bars. Only answers that needed “return” do.",
        examples: [{ a: "我明天去", b: "书。", en: "I’m returning the books tomorrow.", where: "Translate · 2 Dec" }, { a: "你什么时候", b: "我伞？", en: "When will you give my umbrella back?", where: "Translate · 1 Dec" }, { a: "她下午去", b: "书。", en: "She’s returning books this afternoon.", where: "Listening · 3 Dec" }],
        sources: [{ kind: "Anki", t: "Reviewed card from your deck (one note, two card directions)", when: "since 14 Oct" }, { kind: "You", t: "Added to group “this week”", when: "2 Dec" }],
        history: [
          { k: "bad", when: "Tue 3 Dec · Listening", t: "Missed: wrote “borrow books”", d: "Translate · audio → English", xp: "0 XP", move: "Listening 55% → 31%" },
          { k: "ok", when: "Mon 2 Dec · Reading", t: "Understood, no hint", d: "Translate · Mandarin → English", xp: "+50 XP", move: "Reading 70% → 84%" },
          { k: "ok", when: "Sun 1 Dec · Reading", t: "Understood a fresh sentence after your note", d: "50 for the answer + 30 fix bonus", xp: "+80 XP", move: "Reading 35% → 70%" },
          { k: "said", when: "Sat 30 Nov · Reading", t: "You said you missed it", d: "“I understood everything except 还.”", xp: "No XP", move: "Reading 60% → 35%" },
          { k: "none", when: "Thu 28 Nov · Writing", t: "Used it after seeing an example", d: "Helped answers don’t count as your own", xp: "No XP", move: "Writing not measured" },
        ],
      },
      {
        id: "hai", py: "hái", m: "still, yet", role: "adverb", tags: ["everyday"], xp: 35,
        tracks: [["Reading", 0], ["Listening", 0], ["Writing", 15], ["Grammar", 20]],
        meters: [
          { skill: "Reading", p: 62, estimate: true, head: "From 3 starting credits, no tested answer yet", trend: [55, 58, 60, 62, 62, 61, 62, 62], next: "A tested answer will firm this up" },
          { skill: "Listening", p: null, estimate: false, head: "Heard 5×, never tested", trend: [null, null, null, null, null, null, null, null], next: "A listening round will measure it" },
          { skill: "Writing", p: 71, estimate: true, head: "1 correct answer in your own reply", trend: [null, null, null, null, null, null, 72, 71], next: "One more on another day makes it solid" },
        ],
        note: "Starting credit is only an estimate. It helps choose familiar words for other sentences, but it isn’t a tested answer.",
        examples: [{ a: "他", b: "在看书。", en: "He’s still reading.", where: "Daily Q&A · 29 Nov" }, { a: "现在", b: "很早。", en: "It’s still early.", where: "Your reply · 1 Dec" }],
        sources: [{ kind: "You", t: "Added by hand with reading hái and role adverb", when: "4 Dec" }, { kind: "Past", t: "Matched to 3 high-scoring exercises from before the library existed", when: "import" }],
        history: [
          { k: "ok", when: "Sun 1 Dec · Writing", t: "Used it correctly in a reply", d: "Meaning 15 + grammar 20 · word order graded separately", xp: "+35 XP", move: "Writing → 71% (first answer)" },
          { k: "inf", when: "Fri 29 Nov · Reading", t: "Starting credit", d: "Past exercise scored 95%", xp: "No XP", move: "Reading estimate → 62%" },
          { k: "inf", when: "Earlier · Reading", t: "2 more starting credits", d: "From past exercises", xp: "No XP", move: "" },
        ],
      },
    ],
  },
];
