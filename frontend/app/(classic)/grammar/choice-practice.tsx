"use client";

import { useEffect, useRef, useState } from "react";
import { ChoiceOptions } from "../../components/choice-options";
import { ExploreText, useLearningPage, useLearningSupport } from "../../components/learning-support";
import { api } from "../../lib/api";
import s from "./grammar.module.css";

type Question = { id: string; sentence: string; clue: string; options: string[] };
type Result = { selected: number; correct: number; explanation: string };
type Progress = { correct: number; attempts: number };

const endpoint = "/grammar/choices";

export function GrammarChoicePractice({ mode, title, instruction }: {
  mode: string;
  title: string;
  instruction: string;
}) {
  const [question, setQuestion] = useState<Question>();
  const [result, setResult] = useState<Result>();
  const [selected, setSelected] = useState<number | null>(null);
  const [progress, setProgress] = useState<Progress>();
  const [progressError, setProgressError] = useState(false);
  const [progressVersion, setProgressVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const { action } = useLearningSupport();

  useEffect(() => {
    let active = true;
    api<Progress>(endpoint + "/progress?mode=" + encodeURIComponent(mode))
      .then(score => {
        if (active) { setProgress(score); setProgressError(false); }
      })
      .catch(() => {
        if (active) setProgressError(true);
      });
    return () => { active = false; };
  }, [mode, progressVersion]);

  async function start() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const next = await api<Question>(endpoint + "/start", { mode });
      setQuestion(next);
      setResult(undefined);
      setSelected(null);
      action("Opened a new choice question");
    } catch {
      setError("Couldn’t load a question. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function choose(index: number) {
    if (pending.current || !question || result) return;
    pending.current = true;
    setBusy(true);
    setSelected(index);
    setError("");
    try {
      const answer = await api<Result>(endpoint + "/answer", { mode, question_id: question.id, selected: index });
      setResult(answer);
      setProgressVersion(version => version + 1);
      action("Selected " + question.options[answer.selected] + " in " + title);
    } catch {
      setError("Couldn’t save your choice. Select the same answer to retry.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const sentence = question && result ? question.sentence.replace("___", question.options[result.correct]) : question?.sentence;
  const content = question && sentence ? [
    { language: "zh", text: sentence },
    { language: "en", text: question.clue },
    { language: "zh", text: question.options.join(" / ") },
  ] : [];
  if (question && result) {
    content.push({ language: "zh", text: question.options[result.selected] });
    content.push({ language: "en", text: result.explanation });
  }
  useLearningPage({ page: "/grammar", mode: "grammar-" + mode, key: question?.id ?? mode, revealed: !!result, content });

  return <article className={s.card} aria-labelledby="choice-practice-title">
    <h2 id="choice-practice-title">{title}</h2>
    <p>{instruction}</p>
    {progress && <p role="status">{progress.attempts === 0 ? "No recorded answers yet." :
      progress.correct + " / " + progress.attempts + " correct in recent practice"}</p>}
    {progressError && <p>Progress unavailable. <button type="button" className="button secondary"
      onClick={() => setProgressVersion(version => version + 1)}>Retry progress</button></p>}
    {question && <>
      <div className={s.example}>
        <p lang="zh"><ExploreText text={sentence ?? ""} enabled={!!result} /></p>
        <div>{question.clue}</div>
      </div>
      <ChoiceOptions options={question.options} selected={result?.selected ?? selected} correct={result?.correct}
        pending={busy} language="zh" label={title} onChoose={index => void choose(index)} />
      {result && <div className={s.feedback} role="status">
        <strong>{result.selected === result.correct ? "Correct." : "Correct answer · " + question.options[result.correct]}</strong>
        <p>{result.explanation}</p>
      </div>}
    </>}
    {error && <p role="alert">{error}</p>}
    {(!question || result) && <div className={s.actions}>
      <button type="button" className="button primary" disabled={busy}
        onClick={() => void start()}>{question ? "Next sentence" : "Start practice"}</button>
    </div>}
  </article>;
}
