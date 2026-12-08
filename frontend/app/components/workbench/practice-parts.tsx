"use client";

// Shared pieces of the Workbench practice screens, drawn from the design board
// (app/play.css) and wired to the live services.
import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";
import { useLearningSupport } from "../learning-support";
import { ChipToggle, cx, useToggleList } from "../ui/kit";
import { useAttemptXp } from "./xp";

// Owner's reading-font pool, easy → hard (play.css .read.p0–.p6). Zhi Mang Xing
// (p7) is on hold until the owner asks for it.
const FONT_COUNT = 7;

/**
 * Continuous Chinese text in one random font per sentence. After reveal each Han
 * character opens the character card in the right rail; before reveal nothing
 * is clickable. `activeIndex` highlights the character being spoken.
 */
export function ReadingLine({ text, revealed, activeIndex = null, size }: { text: string; revealed: boolean; activeIndex?: number | null; size?: number }) {
  const [font] = useState(() => `p${Math.floor(Math.random() * FONT_COUNT)}`);
  const [picked, setPicked] = useState<number | null>(null);
  const support = useLearningSupport();
  const selectedIndex = support.selected ? picked : null;
  return <div className={cx("read", font)} lang="zh-Hans" style={size ? { fontSize: size } : undefined}>
    {Array.from(text).map((character, index) => {
      const han = /\p{Script=Han}/u.test(character);
      const speaking = activeIndex === index ? "true" : undefined;
      return revealed && han
        ? <button key={index} type="button" className={cx("word", index === selectedIndex && "sel")} data-speaking={speaking}
            aria-label={`Explore ${character}`} onClick={() => { setPicked(index); support.select(character); }}><b>{character}</b></button>
        : <span key={index} className={cx("word", !han && "punct")} data-speaking={speaking}><b>{character}</b></span>;
    })}
  </div>;
}

/** XP earned by one saved attempt, from `/xp/attempts/{id}`. */
export function AttemptXp({ attemptId, gradeKey, onLoaded }: { attemptId: string; gradeKey: string; onLoaded?: () => void }) {
  const { award, failed, loading, retry } = useAttemptXp(attemptId, gradeKey);
  const notified = useRef("");
  useEffect(() => {
    if (award && notified.current !== `${attemptId}:${gradeKey}`) { notified.current = `${attemptId}:${gradeKey}`; onLoaded?.(); }
  }, [award, attemptId, gradeKey, onLoaded]);
  if (loading) return <p className="status" role="status">Loading XP…</p>;
  if (failed || !award) return <div className="row"><span className="status">XP is unavailable.</span><button className="btn sm" type="button" onClick={retry}>Retry XP</button></div>;
  if (award.pending) return <div className="xpgain" style={{ background: "#F0F1F7" }}><span className="xp">XP pending</span><span className="grow" style={{ fontWeight: 600 }}>It’s added when the grade lands.</span></div>;
  if (award.amount <= 0) return <div className="xpgain" style={{ background: "#F0F1F7" }}><span className="xp">+0 XP</span><span className="grow" style={{ fontWeight: 600 }}>No XP for this answer. Fix it next time for a bonus.</span></div>;
  return <div className="xpgain">
    <span className="float" aria-hidden="true">+{award.amount}</span><span className="xp">+{award.amount} XP</span>
    {award.breakdown.length > 0 && <ul className="breakdown grow" aria-label="How this XP was earned">
      {award.breakdown.map((line, i) => <li key={i}>{line.reason} · +{line.amount} {line.track}</li>)}
    </ul>}
  </div>;
}

/**
 * The optional "Why didn’t you know it?" box after a miss. Reason chips and the
 * free text are saved together as the attempt's reflection note.
 */
export function WhyMissed({ attemptId, chips }: { attemptId: string; chips: string[] }) {
  const path = `/attempts/${encodeURIComponent(attemptId)}/reflection`;
  const [on, toggle] = useToggleList<string>();
  const [text, setText] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api<{ text?: string | null }>(path).then(note => { if (active) { setSaved(note.text ?? null); setLoaded(true); } })
      .catch(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [path]);
  const note = [on.length ? `Reasons: ${on.join(", ")}.` : "", text.trim()].filter(Boolean).join(" ");
  async function save() {
    if (!note || busy) return;
    setBusy(true); setError("");
    try { const result = await api<{ text: string }>(path, { text: note.slice(0, 1000) }); setSaved(result.text); }
    catch { setError("Couldn’t save your note. Try again."); }
    finally { setBusy(false); }
  }
  if (!loaded) return null;
  if (saved !== null) return <section className="why" role="status"><b>Your note</b><p className="small">{saved}</p></section>;
  return <form className="why" onSubmit={event => { event.preventDefault(); void save(); }}>
    <div className="row between"><b>Why didn’t you know it? <span className="muted" style={{ fontWeight: 500 }}>(optional)</span></b><span className="small muted">Helps decide what comes back next</span></div>
    <div className="row" style={{ gap: 8 }}>{chips.map(t => <ChipToggle key={t} on={on.includes(t)} onClick={() => toggle(t)}>{t}</ChipToggle>)}</div>
    <input className="whyin" value={text} maxLength={800} onChange={event => setText(event.target.value)} disabled={busy}
      placeholder="In your own words… e.g. I mixed up 觉得 and 感觉" aria-label="Why you didn’t know it, in your own words" />
    <div className="row"><button className="btn sm" type="submit" disabled={busy || !note}>{busy ? "Saving…" : "Save note"}</button>{error && <span className="small" role="alert">{error}</span>}</div>
  </form>;
}

export const whyChips = {
  reading: ["New word", "Forgot a character", "Word order / grammar", "Mixed up similar words", "Rushed or guessed"],
  writing: ["Didn’t know the word", "Forgot how to write it", "Word order / grammar", "Wrong measure word", "Rushed or guessed"],
  listening: ["Didn’t catch the sound", "Too fast", "New word", "Mixed up similar sounds", "Rushed or guessed"],
};
