"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAccount } from "./account";

type Moment = {
  kind: "revisit" | "compare";
  exercise_id: string;
  attempt_id: string;
  submitted_at: string;
  earlier_attempt_id: string | null;
  earlier_submitted_at: string | null;
};
type Review = { answer: { text: string; dont_know?: boolean }; question: { content: { mandarin: string } } };

function date(value: string) {
  return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });
}

function Comparison({ earlier, latest }: { earlier: string; latest: string }) {
  const [pair, setPair] = useState<Review[]>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([earlier, latest].map(id => api<Review>("/attempts/" + encodeURIComponent(id))))
      .then(data => { if (active) setPair(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [earlier, latest, revision]);
  if (failed) return <p role="alert">Your answers could not load. <button onClick={() => { setFailed(false); setRevision(revision + 1); }}>Retry</button></p>;
  if (!pair) return <p role="status">Loading your answers…</p>;
  return <div><p lang="zh-Hans">{pair[0].question.content.mandarin}</p><dl>{pair.map((review, i) =>
    <div key={i}><dt>{i === 0 ? "Earlier answer" : "Later answer"}</dt><dd>{review.answer.dont_know ? "Selected “Don’t know”" : review.answer.text}</dd></div>)}</dl></div>;
}

function MomentCard({ moment }: { moment: Moment }) {
  const [expanded, setExpanded] = useState(false);
  const compare = moment.kind === "compare" && moment.earlier_submitted_at;
  return <section className="panel detail-panel">
    <h2>{compare ? "Your answers, then and later" : "Try a familiar exercise again"}</h2>
    <p>{compare ? `You answered the same prompt on ${date(compare)} and ${date(moment.submitted_at)}.` :
      `You worked on this exercise on ${date(moment.submitted_at)}. Try it again before looking at your earlier answer.`}</p>
    {compare && <button className="button secondary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Hide answers" : "Compare answers"}</button>}
    {expanded && moment.earlier_attempt_id && <Comparison earlier={moment.earlier_attempt_id} latest={moment.attempt_id} />}
    <Link className="button primary" href={"/sentences?exercise=" + encodeURIComponent(moment.exercise_id)}>Try the exercise</Link>
    {!compare && <Link className="button secondary" href={"/sentences?attempt=" + encodeURIComponent(moment.attempt_id)}>View saved answer</Link>}
  </section>;
}

function SavedRoadmap() {
  const [moments, setMoments] = useState<Moment[]>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    api<Moment[]>("/roadmap").then(data => { if (active) setMoments(data); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Your roadmap could not load."); });
    return () => { active = false; };
  }, [revision]);
  if (error) return <section className="panel detail-panel"><p role="alert">{error}</p><button className="button secondary" onClick={() => { setError(""); setRevision(revision + 1); }}>Retry</button></section>;
  if (!moments) return <p role="status">Loading your roadmap…</p>;
  if (!moments.length) return <section className="panel detail-panel"><h2>Build your first look-back</h2><p>A saved exercise can appear here after a week. Answer the same exercise at least a day apart to compare your two answers.</p><Link className="button primary" href="/sentences">Open sentence practice</Link></section>;
  return <>{moments.map(moment => <MomentCard key={moment.attempt_id} moment={moment} />)}</>;
}

export function Roadmap() {
  const { state, learner, refresh } = useAccount();
  return <><div className="page-heading"><div><h1>Your learning roadmap</h1><p>Revisit familiar exercises and compare answers from your latest 100 submissions.</p></div></div>
    {state === "signed-in" && learner ? <SavedRoadmap key={learner.chapp_user_id} />
      : state === "loading" ? <p role="status">Checking your account…</p>
      : state === "unavailable" ? <button className="button secondary" onClick={() => void refresh()}>Retry account check</button>
      : state === "unlinked" ? <Link href="/connections">View learner account details</Link>
      : <Link className="button primary" href="/login">Sign in to view your roadmap</Link>}
  </>;
}
