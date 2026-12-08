"use client";

import { GrammarChoicePractice } from "./choice-practice";
import { ChoiceOptions } from "../../components/choice-options";
import { GrammarRule, Pinyin } from "../../components/pinyin";

import Link from "next/link";
import { Icon } from "../../components/icons";
import s from "./grammar.module.css";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "../../components/account";
import { ExploreText, useLearningPage, useLearningSupport } from "../../components/learning-support";
import { api } from "../../lib/api";

type Lesson = {
  pattern: string; title: string; rule: string; reading: string; pinyin: string;
  question: string; choices: string[]; correct: number; explanation: string;
  situation: string; hint: string; model: string; pronunciation: string; translation: string;
};
type RecognitionMode = "reading" | "sentence-choice" | "measure-word";
type Mode = "reading" | "writing";
type Grade = { meaning_correct: boolean; pattern_correct: boolean; feedback: string };
type Progress = {
  independent: number; days: number; learned: boolean;
  reading_attempts: number; reading_correct: number; choice_attempts: number; choice_correct: number;
  writing_attempts: number; meaning_correct: number; pattern_correct: number;
  hinted_replies: number; examples_viewed: number; review_due_at?: string; retained_at?: string; practice_focus?: string;
};
type Exercise = { id: string; lesson: Lesson };

export default function GrammarPage() {
  const { state, learner } = useAccount();
  return <><header className="page-heading"><div><h1>Grammar practice</h1>
    <p>Read for meaning, then use the pattern in a fresh sentence.</p></div></header>
    {learner ? <Course key={learner.chapp_user_id} owner={learner.chapp_user_id} /> :
      state === "loading" ? <p>Loading your account…</p> : <Link href="/login">Sign in to practice grammar</Link>}
  </>;
}

const mixedGroups = [
  ["negation-bu-mei", "completed-le", "change-of-state-le", "ongoing-zai", "experience-guo", "result-dong-wan"],
  ["contrast-but", "because-result", "first-then", "conditional"],
];

function reviewDue(record: Progress) {
  return !!record.review_due_at && Date.parse(record.review_due_at) <= Date.now();
}

function hasPractice(record: Progress | null | undefined) {
  return !!record && !!(record.independent || record.reading_attempts || record.choice_attempts ||
    record.writing_attempts || record.hinted_replies || record.examples_viewed);
}

function patternStatus(record: Progress) {
  if (reviewDue(record)) return { color: "amber", label: "Review due" };
  if (record.retained_at) return { color: "green", label: "Retained" };
  if (record.review_due_at || record.learned) return { color: "blue", label: "Ready for spaced review" };
  return hasPractice(record) ? { color: "blue", label: "Practicing" } : { color: "gray", label: "New" };
}

function recommendationRank(record: Progress | null | undefined) {
  if (!record) return 5;
  if (reviewDue(record)) return 0;
  if (record.review_due_at || record.learned) return 4;
  if (record.practice_focus || (((record.reading_correct ?? 0) + (record.choice_correct ?? 0)) > 0 &&
      record.pattern_correct < Math.max(1, record.writing_attempts))) return 1;
  return hasPractice(record) ? 2 : 3;
}

function practiceReason(record: Progress) {
  if (reviewDue(record)) return "Try a fresh writing prompt from memory.";
  if (record.practice_focus) return record.practice_focus + ".";
  if (recommendationRank(record) === 1) return "You recognized this pattern. Try using it in your own sentence.";
  if (record.independent) return "Build on your independent writing streak.";
  return hasPractice(record) ? "Try another prompt to build confidence." : "This is your next new pattern in course order.";
}

function Course({ owner }: { owner: string }) {
  const [topics, setTopics] = useState<Lesson[]>([]);
  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState<RecognitionMode>("reading");
  const measureWords = mode === "measure-word";
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [blindMode, setBlindMode] = useState<"mixed" | "review" | null>(null);
  const [records, setRecords] = useState<Record<string, Progress | null>>({});
  const [retry, setRetry] = useState(0);
  const progress = records[topic];
  const practiceStart = useRef<HTMLSelectElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);
  const pending = useRef(false);
  const storageKey = "chapp.grammar.focus." + owner;
  useEffect(() => {
    let active = true;
    api<{ lessons: Lesson[] }>("/grammar/lessons").then(result => {
      if (!active) return;
      let saved = "";
      try { saved = localStorage.getItem(storageKey) ?? ""; } catch {}
      setTopics(result.lessons);
      if (!result.lessons.length) setError("No grammar patterns are available yet.");
      setTopic((result.lessons.find(item => item.pattern === saved) ?? result.lessons[0])?.pattern ?? "");
    }).catch(() => { if (active) setError("Could not load grammar topics."); });
    return () => { active = false; };
  }, [storageKey,reload]);
  useEffect(() => {
    let active = true;
    for (const { pattern } of topics) {
      api<Progress>("/grammar/progress?pattern=" + encodeURIComponent(pattern))
        .catch(() => null)
        .then(result => {
          if (active) setRecords(previous => previous[pattern] ? previous : { ...previous, [pattern]: result });
        });
    }
    return () => { active = false; };
  }, [topics, retry]);
  const ordered = [...topics].sort((a, b) => recommendationRank(records[a.pattern]) - recommendationRank(records[b.pattern]));
  const recommendation = ordered.find(item => recommendationRank(records[item.pattern]) < 4);
  const nextTopic = ordered.find(item => item.pattern !== topic);
  const mixedCandidates = mixedGroups.flatMap(group => {
    const practiced = group.filter(pattern => hasPractice(records[pattern]));
    return practiced.length >= 2 ? practiced : [];
  });

  function pickMixed(previous?: string) {
    const group = mixedGroups.find(items => previous && items.includes(previous));
    const options = mixedCandidates.filter(pattern => pattern !== previous && (!group || group.includes(pattern)));
    return options[Math.floor(Math.random() * options.length)] ?? previous ?? topic;
  }

  async function generate(pattern = topic, nextBlindMode: typeof blindMode = null) {
    if (pending.current) return;
    pending.current = true; setLoading(true); setError("");
    try {
      const next = await api<Exercise>("/grammar/generate", { pattern, mode: nextBlindMode ?? mode });
      setBlindMode(nextBlindMode);
      setExercise(next);
    } catch { setError("Couldn’t generate a fresh exercise with your reviewed vocabulary. Try again."); }
    finally { pending.current = false; setLoading(false); }
  }
  function choose(pattern: string) {
    setExercise(null); setBlindMode(null); setTopic(pattern); setError("");
    try { localStorage.setItem(storageKey,pattern); } catch {}
  }
  if (!topic) return <p>{error || "Loading lessons…"} {error && <button onClick={() => { setError(""); setReload(n=>n+1); }}>Retry</button>}</p>;
  return <section className={s.course}>
    {blindMode ? <button type="button" className="button secondary" disabled={loading}
      onClick={() => { setExercise(null); setBlindMode(null); setError(""); }}>Back to grammar practice</button> : <>
    {!measureWords && recommendation && <section className={s.recommendation} aria-labelledby="grammar-next">
      <div><h2 id="grammar-next">Recommended next</h2><strong>{recommendation.title}</strong>
        <p>{practiceReason(records[recommendation.pattern]!)}</p></div>
      <button type="button" className="button primary" disabled={loading}
        onClick={() => { choose(recommendation.pattern); void generate(recommendation.pattern, reviewDue(records[recommendation.pattern]!) ? "review" : null); }}>Start practice</button>
    </section>}
    <div className={s.lessonBar}>{!measureWords && <label className={s.selector}>Current pattern<span className={s.selectWrap}>
      <select ref={practiceStart} disabled={loading} value={topic} onChange={e=>choose(e.target.value)}>{topics.map(item=><option key={item.pattern} value={item.pattern}>{item.title}</option>)}</select>
      <Icon name="chevron" size={16}/></span></label>}
      <label className={s.selector}>Practice mode<span className={s.selectWrap}>
        <select disabled={loading} value={mode} onChange={e => {
          setExercise(null); setError(""); setMode(e.target.value as RecognitionMode);
        }}>
          <option value="reading">Read for meaning</option>
          <option value="sentence-choice">Choose the matching sentence</option>
          <option value="measure-word">Choose the measure word</option>
        </select><Icon name="chevron" size={16}/></span></label></div>
    {!measureWords && progress && <p className={s.feedback} role="status"><strong>{progress.learned ? "Learned · ready for review" : "Learning this pattern"}</strong><br/>
      Consecutive independent writing answers: {progress.independent} / 3 · Practice days in this streak: {progress.days} / 2
    </p>}</>}
    {measureWords ? <GrammarChoicePractice mode="measure-word" title="Choose the measure word"
      instruction="Choose the measure word that completes the Mandarin sentence." /> : <>
    {error && <p role="alert">{error}</p>}
    {loading && <p role="status">Generating a fresh exercise…</p>}
    {exercise ? <Practice key={exercise.id} sentenceChoice={!blindMode && mode === "sentence-choice"} blindMode={blindMode} lesson={exercise.lesson} id={exercise.id}
      checked={result => setRecords(previous => ({ ...previous, [exercise.lesson.pattern]: result }))}
      again={() => void generate(blindMode === "mixed" ? pickMixed(exercise.lesson.pattern) : topic, blindMode)}
      loading={loading} next={!blindMode && progress?.learned && nextTopic ? () => choose(nextTopic.pattern) : undefined}/> :
      <div className={s.card}><h2>{topics.find(t=>t.pattern===topic)?.title}</h2><p><GrammarRule key={topic} text={topics.find(t=>t.pattern===topic)?.rule} /></p>
        <div className={s.actions}><button className="button primary" disabled={loading} onClick={() => void generate()}>Generate an exercise</button></div></div>}
    {!blindMode && <section className={s.overview} aria-labelledby="pattern-overview">
      <h2 id="pattern-overview">Recommended practice order</h2>
      <p>Reviews due come first, followed by patterns that need writing practice and new patterns in course order.</p>
      <button type="button" className="button secondary" disabled={loading || mixedCandidates.length < 2}
        onClick={() => void generate(pickMixed(), "mixed")}>Start mixed review</button>
      {mixedCandidates.length < 2 && <p>Practice two related patterns to unlock mixed review.</p>}
      <ol>{ordered.map(item => {
        const record = records[item.pattern];
        const status = record && patternStatus(record);
        return <li key={item.pattern}><button type="button" disabled={loading}
          aria-current={item.pattern === topic ? "true" : undefined}
          onClick={() => { if (item.pattern !== topic) choose(item.pattern); practiceStart.current?.focus(); }}>
          <strong>{item.title}</strong>
          {status ? <span className={s.badge} data-color={status.color}>{status.label}</span> :
            <span>{record === null ? "Progress unavailable" : "Loading progress…"}</span>}
        </button>
        {record && <details className={s.metrics}>
          <summary>{record.independent}/3 independent writing streak · {record.days}/2 practice days</summary>
          <dl>
            <dt>Read for meaning</dt><dd>{score(record.reading_correct, record.reading_attempts)}</dd>
            <dt>Choose the sentence</dt><dd>{score(record.choice_correct, record.choice_attempts)}</dd>
            <dt>Writing meaning</dt><dd>{score(record.meaning_correct, record.writing_attempts)}</dd>
            <dt>Writing grammar</dt><dd>{score(record.pattern_correct, record.writing_attempts)}</dd>
            <dt>Hinted replies</dt><dd>{record.hinted_replies ?? 0}</dd>
            <dt>Examples opened</dt><dd>{record.examples_viewed ?? 0}</dd>
            {record.review_due_at && <><dt>Review date</dt><dd>{new Date(record.review_due_at).toLocaleDateString()}</dd></>}
            {record.retained_at && <><dt>Last successful review</dt><dd>{new Date(record.retained_at).toLocaleDateString()}</dd></>}
          </dl>
          {record.practice_focus && <p>{record.practice_focus}.</p>}
        </details>}</li>;
      })}</ol>
      {Object.values(records).includes(null) && <button type="button" className="button secondary"
        onClick={() => setRetry(value => value + 1)}>Retry progress</button>}
    </section>}</>}
  </section>;
}

function score(correct: number, attempts: number) {
  return attempts ? correct + "/" + attempts : "No recorded attempts";
}

function Practice({ lesson, id, checked, again, next, loading, sentenceChoice, blindMode }: {
  lesson: Lesson; id: string; checked: (progress: Progress) => void; again: () => void; next?: () => void; loading: boolean; sentenceChoice: boolean; blindMode: "mixed" | "review" | null;
}) {
  const [stage, setStage] = useState<Mode>(blindMode ? "writing" : "reading");
  const [choice, setChoice] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [checking, setChecking] = useState(false);
  const [gradeError, setGradeError] = useState("");
  const pending = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const { action } = useLearningSupport();
  async function recordActivity(kind: "recognition" | "example", index?: number) {
    if (pending.current || revealed) return;
    pending.current = true;
    setChecking(true);
    setGradeError("");
    if (index !== undefined) setChoice(index);
    try {
      const result = await api<Progress>("/grammar/activity", { exercise_id: id, kind, choice: index });
      if (!mounted.current) return;
      checked(result);
      setRevealed(true);
      action(kind === "recognition" ? "Answered reading question" : "Opened model example");
    } catch {
      if (mounted.current) setGradeError("Couldn’t save your activity. Try again.");
    } finally {
      pending.current = false;
      if (mounted.current) setChecking(false);
    }
  }

  async function checkWriting() {
    if (pending.current || revealed) return;
    if (!draft.trim()) { await recordActivity("example"); return; }
    pending.current = true;
    setChecking(true);
    setGradeError("");
    try {
      const response = await api<{grade: Grade; progress: Progress}>("/grammar/check", { exercise_id: id, hinted: hint, answer: draft.trim() });
      const result = response.grade;
      if (!mounted.current) return;
      if (typeof result?.meaning_correct !== "boolean" || typeof result.pattern_correct !== "boolean" || !result.feedback?.trim())
        throw new Error("Incomplete grade");
      setGrade(result);
      checked(response.progress);
      setRevealed(true);
      action("Received AI writing feedback");
    } catch {
      if (mounted.current) setGradeError("Your reply couldn’t be graded. Try again. Your answer is still here.");
    } finally {
      pending.current = false;
      if (mounted.current) setChecking(false);
    }
  }
  const reading = stage === "reading";
  const content = reading
    ? [...(sentenceChoice ? [] : [{ language: "zh", text: lesson.reading }]), { language: "en", text: lesson.question },
        { language: sentenceChoice ? "zh" : "en", text: lesson.choices.join(" / ") }]
    : [{ language: "en", text: lesson.situation }];
  if (reading && revealed && choice !== null) content.push({ language: "en", text: lesson.choices[choice] + ". " + lesson.explanation });
  if (!reading && hint) content.push({ language: "en", text: lesson.hint });
  if (!reading && revealed) content.push({ language: "zh", text: draft || "—" }, { language: "zh", text: lesson.model }, { language: "en", text: lesson.translation });
  useLearningPage({ page: "/grammar", mode: reading && sentenceChoice ? "grammar-sentence-choice" : "grammar-" + stage, key: id + "-" + stage, revealed, content });

  return <article className={s.card}>
    {!blindMode && <div className={s.trail} aria-label="Lesson stage">
      <span data-active={reading} aria-current={reading ? "step" : undefined}><Icon name={reading ? "book" : "check"} size={16} />Reading</span>
      <i aria-hidden="true" /><span data-active={!reading} aria-current={!reading ? "step" : undefined}>Writing</span>
    </div>}
    <h2>{blindMode === "mixed" ? "Mixed review" : blindMode === "review" ? "Spaced review" : reading ? (sentenceChoice ? "Choose the matching sentence" : "Read for meaning") : "Write your reply"}</h2>
    {reading ? <>
      <p className={s.prompt}><GrammarRule text={lesson.rule} /></p>
      {(!sentenceChoice || revealed) && <div className={s.example}><p lang="zh"><ExploreText text={lesson.reading} enabled={revealed} /></p><Pinyin text={lesson.pinyin} /></div>}
      <h3 className={s.question}>{lesson.question}</h3>
      <ChoiceOptions options={lesson.choices} selected={choice} correct={revealed ? lesson.correct : undefined}
        language={sentenceChoice ? "zh" : "en"} pending={checking} label={lesson.question}
        onChoose={index => void recordActivity("recognition", index)} />
      {gradeError && <p role="alert" className={s.feedback}>{gradeError}</p>}
      {revealed && <><div className={s.feedback} aria-live="polite"><strong>{choice === lesson.correct ? "Correct." : "Answer: " + lesson.choices[lesson.correct] + "."}</strong> {lesson.explanation}</div>
        <div className={s.actions}>{sentenceChoice && <button className="button secondary" disabled={loading} onClick={again}>Another sentence choice</button>}<button className="button primary" disabled={loading} onClick={() => { setStage("writing"); setRevealed(false); }}>Try it in writing <Icon name="arrow" size={17} /></button></div></>}
    </> : <>
      <p className={s.prompt}>{lesson.situation}</p>
      <label className={s.editor}>Your Mandarin reply<textarea lang="zh" value={draft} maxLength={2000} readOnly={revealed || checking}
        onChange={event => setDraft(event.target.value)} rows={3} /></label>
      {hint && <p className={s.feedback}><GrammarRule text={lesson.hint} /></p>}
      {!revealed && <div className={s.actions}><button className="button secondary" disabled={hint || checking} onClick={() => { setHint(true); action("Opened grammar hint"); }}>Show hint</button>
        <button className="button primary" disabled={checking} onClick={checkWriting}>
          {checking ? "Checking your reply…" : draft.trim() ? "Check my reply" : "Show me an example"} <Icon name="arrow" size={17} /></button></div>}
      {gradeError && <p role="alert" className={s.feedback}>{gradeError}</p>}
      {revealed && <>{grade && <div className={s.feedback} role="status"><div className={s.verdict}><strong>{grade.meaning_correct && grade.pattern_correct ? "Correct" : "Needs practice"}</strong><span>AI feedback</span></div>
        <div className={s.gradeSignals}>{[
          { name: "Meaning", correct: grade.meaning_correct },
          { name: "Grammar", correct: grade.pattern_correct },
        ].map(signal => <span key={signal.name} className={s.badge} data-color={signal.correct ? "green" : "amber"}>
          {signal.name} · {signal.correct ? "Correct" : "Needs practice"}
        </span>)}</div>
        <p>{grade.feedback}</p></div>}
        <div className={s.example}><h3>{blindMode ? lesson.title : "One way to say it"}</h3><p lang="zh"><ExploreText text={lesson.model} enabled /></p>
          <Pinyin text={lesson.pronunciation} /><div>{lesson.translation}</div></div>
        <div className={s.actions}><button className="button primary" disabled={loading} onClick={again}>Generate another exercise</button>{next && <button className="button secondary" disabled={loading} onClick={next}>Next pattern <Icon name="arrow" size={17} /></button>}</div>
      </>}
    </>}
  </article>;
}
