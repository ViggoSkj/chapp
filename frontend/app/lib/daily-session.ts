export type DailySlot = { kind: "reading" | "reverse" | "listening"; pattern_attempt_id?: string | null; review_number?: number | null };
export type DailySession = {
  day: string; plan: DailySlot[]; index: number; minutes: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  lengthLevel: number; characterDifficulty: number;
  exerciseId: string | null; attemptId: string | null; draft: string;
  generationId: string | null;
  preview?: { key: string; id: string } | null;
  submission: { submission_id: string; text: string; dont_know?: boolean; active_milliseconds?: number } | null;
};
export function localPracticeDay(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}
const key = (learner: string) => "chapp.daily-session.v1:" + encodeURIComponent(learner);
export function readDailySession(learner: string): DailySession | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key(learner)) ?? "null");
    if (!saved) return null;
    if (saved.day !== localPracticeDay() || !Array.isArray(saved.plan) || !saved.plan.length || saved.plan.length > 100 ||
      !saved.plan.every((slot: DailySlot) => slot && ["reading", "reverse", "listening"].includes(slot.kind)) ||
      !Number.isInteger(saved.index) || saved.index < 0 || saved.index >= saved.plan.length ||
      !["beginner", "intermediate", "advanced"].includes(saved.difficulty) ||
      ![saved.lengthLevel, saved.characterDifficulty].every(value => Number.isInteger(value) && value >= 0 && value <= 4) ||
      typeof saved.draft !== "string" || saved.draft.length > 8000 ||
      ![saved.exerciseId, saved.attemptId, saved.generationId].every(value => value === null || typeof value === "string")) {
      localStorage.removeItem(key(learner));
      return null;
    }
    return saved;
  } catch { return null; }
}
export function saveDailySession(learner: string, saved: DailySession | null) {
  try {
    if (saved && saved.index < saved.plan.length && saved.day === localPracticeDay()) localStorage.setItem(key(learner), JSON.stringify(saved));
    else localStorage.removeItem(key(learner));
  } catch { /* Practice remains usable when browser storage is unavailable. */ }
}
