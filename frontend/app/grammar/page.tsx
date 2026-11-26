"use client";

import { GrammarRule, Pinyin } from "../components/pinyin";

import Link from "next/link";
import { Icon } from "../components/icons";
import s from "./grammar.module.css";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "../components/account";
import { ExploreText, useLearningPage, useLearningSupport } from "../components/learning-support";
import { api } from "../lib/api";

type Lesson = {
  pattern: string; title: string; rule: string; reading: string; pinyin: string;
  question: string; choices: string[]; correct: number; explanation: string;
  situation: string; hint: string; model: string; pronunciation: string; translation: string;
};
type RecognitionMode = "reading" | "sentence-choice";
type Mode = "reading" | "writing";
type Grade = { meaning_correct: boolean; pattern_correct: boolean; feedback: string };
type Progress = { independent: number; days: number; learned: boolean };
type Exercise = { id: string; lesson: Lesson };

export default function GrammarPage() {
  const { state, learner } = useAccount();
  return <><header className="page-heading"><div><h1>Grammar practice</h1>
    <p>Read for meaning, then use the pattern in a fresh sentence.</p></div></header>
    {learner ? <Course key={learner.chapp_user_id} owner={learner.chapp_user_id} /> :
      state === "loading" ? <p>Loading your account…</p> : <Link href="/login">Sign in to practice grammar</Link>}
  </>;
}

function Course({ owner }: { owner: string }) {
  const [topics, setTopics] = useState<Lesson[]>([]);
  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState<RecognitionMode>("reading");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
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
      setTopic((result.lessons.find(item => item.pattern === saved) ?? result.lessons[0]).pattern);
    }).catch(() => { if (active) setError("Could not load grammar topics."); });
    return () => { active = false; };
  }, [storageKey,reload]);
  useEffect(() => {
    if (!topic) return;
    let active = true;
    api<Progress>("/grammar/progress?pattern=" + encodeURIComponent(topic)).then(result => {
      if (active) setProgress(result);
    }).catch(() => { if (active) setError("Progress is temporarily unavailable."); });
    return () => { active = false; };
  }, [topic,reload]);
  async function generate() {
    if (pending.current) return;
    pending.current = true; setLoading(true); setError("");
    try {
      const next = await api<Exercise>("/grammar/generate", { pattern: topic, mode });
      setExercise(next);
    } catch { setError("Couldn’t generate a fresh exercise with your reviewed vocabulary. Try again."); }
    finally { pending.current = false; setLoading(false); }
  }
  function choose(pattern: string) {
    setExercise(null); setProgress(null); setTopic(pattern); setError("");
    try { localStorage.setItem(storageKey,pattern); } catch {}
  }
  if (!topic) return <p>{error || "Loading lessons…"} {error && <button onClick={() => { setError(""); setReload(n=>n+1); }}>Retry</button>}</p>;
  return <section className={s.course}>
    <div className={s.lessonBar}><label className={s.selector}>Current pattern<span className={s.selectWrap}>
      <select disabled={loading} value={topic} onChange={e=>choose(e.target.value)}>{topics.map(item=><option key={item.pattern} value={item.pattern}>{item.title}</option>)}</select>
      <Icon name="chevron" size={16}/></span></label>
      <label className={s.selector}>Practice mode<span className={s.selectWrap}>
        <select disabled={loading} value={mode} onChange={e => {
          setExercise(null); setError(""); setMode(e.target.value as RecognitionMode);
        }}>
          <option value="reading">Read for meaning</option>
          <option value="sentence-choice">Choose the matching sentence</option>
        </select><Icon name="chevron" size={16}/></span></label></div>
    {progress && <p className={s.feedback} role="status"><strong>{progress.learned ? "Learned · ready for review" : "Learning this pattern"}</strong><br/>
      Consecutive independent writing answers: {progress.independent} / 3 · Practice days in this streak: {progress.days} / 2
    </p>}
    {error && <p role="alert">{error}</p>}
    {loading && <p role="status">Generating a fresh exercise…</p>}
    {exercise ? <Practice key={exercise.id} sentenceChoice={mode === "sentence-choice"} lesson={exercise.lesson} id={exercise.id} checked={setProgress}
      again={generate} loading={loading} next={progress?.learned ? ()=>choose(topics[(topics.findIndex(t=>t.pattern===topic)+1)%topics.length].pattern) : undefined}/> :
      <div className={s.card}><h2>{topics.find(t=>t.pattern===topic)?.title}</h2><p><GrammarRule key={topic} text={topics.find(t=>t.pattern===topic)?.rule} /></p>
        <div className={s.actions}><button className="button primary" disabled={loading} onClick={generate}>Generate an exercise</button></div></div>}
  </section>;
}

function Practice({ lesson, id, checked, again, next, loading, sentenceChoice }: {
  lesson: Lesson; id: string; checked: (progress: Progress) => void; again: () => void; next?: () => void; loading: boolean; sentenceChoice: boolean;
}) {
  const [stage, setStage] = useState<Mode>("reading");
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
  async function checkWriting() {
    if (pending.current || revealed) return;
    if (!draft.trim()) { setRevealed(true); action("Opened model example"); return; }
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
  if (reading && choice !== null) content.push({ language: "en", text: lesson.choices[choice] + ". " + lesson.explanation });
  if (!reading && hint) content.push({ language: "en", text: lesson.hint });
  if (!reading && revealed) content.push({ language: "zh", text: draft || "—" }, { language: "zh", text: lesson.model }, { language: "en", text: lesson.translation });
  useLearningPage({ page: "/grammar", mode: reading && sentenceChoice ? "grammar-sentence-choice" : "grammar-" + stage, key: id + "-" + stage, revealed, content });

  return <article className={s.card}>
    <div className={s.trail} aria-label="Lesson stage">
      <span data-active={reading} aria-current={reading ? "step" : undefined}><Icon name={reading ? "book" : "check"} size={16} />Reading</span>
      <i aria-hidden="true" /><span data-active={!reading} aria-current={!reading ? "step" : undefined}>Writing</span>
    </div>
    <h2>{reading ? (sentenceChoice ? "Choose the matching sentence" : "Read for meaning") : "Write your reply"}</h2>
    {reading ? <>
      <p className={s.prompt}><GrammarRule text={lesson.rule} /></p>
      {(!sentenceChoice || revealed) && <div className={s.example}><p lang="zh"><ExploreText text={lesson.reading} enabled={revealed} /></p><Pinyin text={lesson.pinyin} /></div>}
      <h3 className={s.question}>{lesson.question}</h3>
      <div className={s.choices}>{lesson.choices.map((answer, index) =>
        <button type="button" lang={sentenceChoice ? "zh" : "en"} key={answer} disabled={revealed} data-result={revealed && index === lesson.correct ? "correct" : choice === index ? "missed" : undefined}
          onClick={() => { setChoice(index); setRevealed(true); action("Answered reading question"); }}>
          <span className={s.radio} aria-hidden="true">{revealed && index === lesson.correct ? "✓" : choice === index ? "×" : ""}</span>{answer}</button>)}</div>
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
        <p>{grade.feedback}</p></div>}
        <div className={s.example}><h3>One way to say it</h3><p lang="zh"><ExploreText text={lesson.model} enabled /></p>
          <Pinyin text={lesson.pronunciation} /><div>{lesson.translation}</div></div>
        <div className={s.actions}><button className="button primary" disabled={loading} onClick={again}>Generate another exercise</button>{next && <button className="button secondary" disabled={loading} onClick={next}>Next pattern <Icon name="arrow" size={17} /></button>}</div>
      </>}
    </>}
  </article>;
}