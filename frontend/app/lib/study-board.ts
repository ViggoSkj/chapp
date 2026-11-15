/**
 * Per-learner study workspace state kept in this browser only.
 * It is a convenience for free training: nothing here is graded, synced or sent to the server.
 */
export type StudySource = { attempt_id: string; exercise_id: string; mandarin: string; english: string; pinyin: string; submitted_at: string };
export type StudyState = { text: string; board: string[]; source: StudySource | null };

const prefix = "chapp-study-workspace-v1:";
const changed = "chapp-study-workspace-changed";
export const maxBoard = 24;
export const maxScratch = 400;
const empty: StudyState = { text: "", board: [], source: null };

export const isHan = (value: string) => /\p{Script=Han}/u.test(value);

/** Unique Han characters in reading order, keeping supplementary-plane characters whole. */
export function hanCharacters(text: string): string[] {
  return [...new Set(Array.from(text).filter(isHan))];
}

function valid(value: unknown): value is StudyState {
  const item = value as StudyState | null;
  const source = item?.source;
  return !!item && typeof item.text === "string" && Array.isArray(item.board) &&
    (source == null || ["attempt_id", "exercise_id", "mandarin", "english", "pinyin", "submitted_at"].every(field => typeof source[field as keyof StudySource] === "string")) &&
    item.board.every(character => typeof character === "string" && Array.from(character).length === 1 && isHan(character));
}

export function readStudy(owner: string): StudyState {
  try {
    const raw = localStorage.getItem(prefix + owner);
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (valid(value)) return { text: value.text.slice(0, maxScratch), board: value.board.slice(0, maxBoard), source: value.source ?? null };
  } catch { /* Storage can be unavailable; the workspace still works for this visit. */ }
  return empty;
}

export function saveStudy(owner: string, state: StudyState) {
  try {
    localStorage.setItem(prefix + owner, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(changed, { detail: owner }));
  } catch { /* A full or blocked store must not interrupt practice. */ }
}

/** Adds one character from anywhere in the app; returns false when the board is already full. */
export function pinToStudy(owner: string, character: string): boolean {
  const state = readStudy(owner);
  if (state.board.includes(character)) return true;
  if (state.board.length >= maxBoard) return false;
  saveStudy(owner, { ...state, board: [...state.board, character] });
  return true;
}

export function onStudyChange(listener: () => void) {
  const handler = () => listener();
  window.addEventListener(changed, handler);
  window.addEventListener("storage", handler);
  return () => { window.removeEventListener(changed, handler); window.removeEventListener("storage", handler); };
}
