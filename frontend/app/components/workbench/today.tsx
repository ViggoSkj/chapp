"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { readDailySession, type DailySession } from "../../lib/daily-session";
import { listeningLengths } from "../../lib/listening";
import type { PracticeProgress } from "../../lib/progress";
import { useAccount } from "../account";
import { Flame, PageHead } from "../ui/kit";
import type { Answer, Question } from "../use-sentence-practice";
import { useLiveXp, type XpTrack } from "./xp";

type Goals = { weekly_days: number; weekly_attempts: number };
type TodayData = { progress: PracticeProgress; goals: Goals | null; revisit: Question[]; recent: Answer[] };

const trackHref: Record<string, [string, string]> = {
  Reading: ["/translate", "Practise reading"], Listening: ["/listening", "Practise listening"],
  Writing: ["/translate", "Practise writing"], Grammar: ["/grammar", "Practise grammar"], Revisit: ["/practice", "Fix a miss"],
};

function useTodayData(owner: string | undefined, revision: number) {
  const [result, setResult] = useState<{ key: string; data?: TodayData; error?: string } | null>(null);
  const key = `${owner}:${revision}`;
  useEffect(() => {
    if (!owner) return;
    let active = true;
    Promise.all([
      api<PracticeProgress>("/progress"),
      api<{ goals: Goals | null }>("/goals").then(r => r.goals).catch(() => null),
      api<Question[]>("/exercises/failed?offset=0&limit=4").catch(() => []),
      api<Answer[]>("/attempts?offset=0&limit=5").catch(() => []),
    ]).then(([progress, goals, revisit, recent]) => {
      if (active) setResult({ key, data: { progress, goals, revisit: Array.isArray(revisit) ? revisit : [], recent: Array.isArray(recent) ? recent : [] } });
    }).catch(error => { if (active) setResult({ key, error: error instanceof Error ? error.message : "Today couldn’t load." }); });
    return () => { active = false; };
  }, [owner, key]);
  return result?.key === key ? result : null;
}

/** Monday-first UTC week for the streak strip, from the saved-practice activity. */
function weekDays(progress: PracticeProgress) {
  const today = new Date(progress.as_of);
  const weekday = (today.getUTCDay() + 6) % 7;
  const monday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - weekday);
  const byDate = new Map(progress.activity.map(day => [day.date, day]));
  return ["M", "T", "W", "T", "F", "S", "S"].map((label, i) => {
    const date = new Date(monday + i * 86400000).toISOString().slice(0, 10);
    const attempts = byDate.get(date)?.attempts ?? 0;
    return { label, date, state: i === weekday ? (attempts > 0 ? "on" : "today") : i > weekday ? "future" : attempts > 0 ? "on" : "off" };
  });
}

function weekTotals(progress: PracticeProgress) {
  const days = weekDays(progress);
  const inWeek = new Set(days.map(d => d.date));
  const current = progress.activity.filter(day => inWeek.has(day.date));
  return { activeDays: current.filter(d => d.attempts > 0).length, answers: current.reduce((s, d) => s + d.attempts, 0) };
}

/** True after the first browser frame, so browser-only reads (clock, localStorage) stay out of the prerender. */
function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { const frame = requestAnimationFrame(() => setHydrated(true)); return () => cancelAnimationFrame(frame); }, []);
  return hydrated;
}

function weakest(tracks: XpTrack[]) {
  return tracks.length ? [...tracks].sort((a, b) => a.xp - b.xp)[0] : null;
}

export function TodayPage() {
  const { state, learner, refresh: refreshAccount } = useAccount();
  const owner = state === "signed-in" ? learner?.chapp_user_id : undefined;
  const [revision, setRevision] = useState(0);
  const loaded = useTodayData(owner, revision);
  const hydrated = useHydrated();
  // The saved plan lives in localStorage; the date is the learner's local day.
  const resume = useMemo(() => (hydrated && owner ? readDailySession(owner) : null), [hydrated, owner]);
  const dateLabel = hydrated ? new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date()) : "Today";

  if (state !== "signed-in") return <>
    <PageHead eyebrow={dateLabel} title="A small step today." />
    <section className="card" style={{ padding: 28 }}>
      {state === "loading" ? <p className="status" role="status">Checking your account…</p>
        : state === "unlinked" ? <><h2 className="h2">Link your learner account</h2><p>Your login needs a learner account before your plan and XP are available.</p><Link className="btn" style={{ alignSelf: "flex-start" }} href="/connections">Account details</Link></>
        : state === "unavailable" ? <><p role="alert">Your account couldn’t be checked.</p><button className="btn" style={{ alignSelf: "flex-start" }} type="button" onClick={() => void refreshAccount()}>Try again</button></>
        : <><h2 className="h2">Your journey starts here.</h2><p>Sign in to see today’s plan, your XP and what’s waiting to revisit.</p><Link className="btn yel" style={{ alignSelf: "flex-start" }} href="/login">Sign in</Link></>}
    </section>
  </>;

  const data = loaded?.data;
  return <>
    <PageHead eyebrow={dateLabel} title="A small step today."><Link className="btn sm" href="/study">Study instead (no XP)</Link></PageHead>
    {loaded?.error && <div className="toast" role="alert" style={{ background: "#FFD2DE" }}><b>Couldn’t load today.</b><span className="grow">{loaded.error}</span><button className="btn sm" type="button" onClick={() => setRevision(v => v + 1)}>Try again</button></div>}
    {!loaded ? <section className="card" style={{ padding: 28 }} aria-busy="true"><p className="small muted">Loading today’s plan…</p></section> : data && <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <PlanCard data={data} resume={resume} />
        <div className="grid g2" style={{ gap: 20 }}>
          <DailyGoal />
          <Tracks />
        </div>
        <section className="card" style={{ padding: 22, gap: 14 }}>
          <div className="row between"><h2 className="h3">Waiting to revisit</h2><Link className="btn sm" href="/practice">Open Daily Q&amp;A</Link></div>
          {data.revisit.length ? <ul className="list">{data.revisit.map(q => <li key={q.id}>
            <span className="grow hz" lang="zh-Hans">{q.listening ? `Listening · ${listeningLengths[q.listening.length_level]}` : q.mandarin}</span>
            <Link className="btn sm" href={`/practice?exercise=${encodeURIComponent(q.id)}`}>Try again</Link>
          </li>)}</ul> : <p className="small">Nothing to revisit. Missed questions land here.</p>}
          {data.progress.questions_needing_practice > data.revisit.length && <p className="small muted">{data.progress.questions_needing_practice} questions in total are waiting.</p>}
        </section>
        <ThisWeek data={data} />
      </div>
      <aside className="rail">
        <Streak progress={data.progress} />
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Since last time</h2>
          {data.recent.length ? <ul className="tl">{data.recent.map(a => <li key={a.id}><i className={a.dont_know ? "none" : "inf"} /><div>
            <span className="when">{new Date(a.submitted_at).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span><br />
            <span className="small">{a.dont_know ? "Said “Don’t know”" : a.text.slice(0, 60)}</span>
          </div></li>)}</ul> : <p className="small">Your answers will show up here.</p>}
        </section>
        <WeakestTrack />
      </aside>
    </div>}
  </>;
}

function PlanCard({ data, resume }: { data: TodayData; resume: DailySession | null }) {
  const revisit = data.progress.questions_needing_practice;
  return <section className="card blue" style={{ padding: 28, gap: 18 }}>
    <div className="row between"><span className="badge" style={{ color: "#1B1F3B" }}>Today’s plan{resume ? ` · ${resume.index} of ${resume.plan.length} done` : ""}</span>
      <span className="small" style={{ fontWeight: 700 }}>Built from your misses, due pattern reviews and new sentences</span></div>
    <h2 className="h2" style={{ fontSize: 30 }}>{resume ? "Pick up where you left off." : revisit > 0 ? "Fix what tripped you up, then try something new." : "Try something new with the words you’ve reviewed."}</h2>
    <div className="row" style={{ gap: 8 }}>
      {revisit > 0 && <span className="chip" style={{ color: "#1B1F3B", background: "#FFD2DE" }}>{revisit} to revisit</span>}
      <span className="chip" style={{ color: "#1B1F3B", background: "#DCE3FF" }}>Translation</span>
      <span className="chip" style={{ color: "#1B1F3B", background: "#C9F3E7" }}>Listening</span>
      <span className="chip" style={{ color: "#1B1F3B", background: "#FFE3A1" }}>Pattern reviews</span>
    </div>
    <div className="actionbar"><span className="small" style={{ color: "#DCE3FF" }}>You can stop any time; answered questions keep their XP.</span>
      <Link className="btn yel" href="/practice">{resume ? "Continue today’s plan →" : "Start today’s plan →"}</Link></div>
  </section>;
}

function DailyGoal() {
  const { summary } = useLiveXp();
  if (!summary) return <section className="card" style={{ padding: 22 }}><h2 className="h3">Daily goal</h2><p className="small muted">Loading XP…</p></section>;
  const { xp, goal } = summary.today;
  return <section className="card" style={{ padding: 22, gap: 14 }}>
    <h2 className="h3">Daily goal</h2>
    <div className="row" style={{ alignItems: "flex-end", gap: 8 }}><span className="num">{xp}</span><span className="h3 muted" style={{ paddingBottom: 6 }}>/ {goal} XP</span></div>
    <div className="bar or" role="img" aria-label={`${xp} of ${goal} XP today`}><i style={{ width: `${Math.min(100, Math.round(xp / Math.max(1, goal) * 100))}%` }} /></div>
    <p className="small">{xp >= goal ? "Goal reached. Anything more is a bonus." : `${goal - xp} XP to go today.`}</p>
    {summary.pending_attempts > 0 && <p className="small muted">XP pending from <b>{summary.pending_attempts}</b> {summary.pending_attempts === 1 ? "answer" : "answers"} still being graded. It joins today when the grade lands.</p>}
  </section>;
}

function Tracks() {
  const { summary } = useLiveXp();
  return <section className="card" style={{ padding: 22, gap: 12 }}>
    <div className="row between"><h2 className="h3">Your tracks</h2>{summary && <span className="badge b-warn">{summary.total.toLocaleString("en")} XP total</span>}</div>
    {!summary ? <p className="small muted">Loading…</p> : <ul className="list">{summary.tracks.map(t => {
      const pct = t.level.level_needed > 0 ? Math.min(100, Math.round(t.level.level_xp / t.level.level_needed * 100)) : 100;
      return <li key={t.track} style={{ flexWrap: "nowrap" }}>
        <span className="grow" style={{ minWidth: 0 }}><b>{t.track}</b> <span className="small muted">· level {t.level.level} · {t.band}</span>
          <span className="bar" style={{ display: "block", height: 12, marginTop: 6 }}><i style={{ width: `${pct}%` }} /></span></span>
        <span className="xpchip">{t.xp}</span>
      </li>;
    })}</ul>}
  </section>;
}

function ThisWeek({ data }: { data: TodayData }) {
  const { activeDays, answers } = weekTotals(data.progress);
  const goals = data.goals;
  return <section className="card" style={{ padding: 22, gap: 14 }}>
    <div className="row between"><h2 className="h3">This week</h2><Link className="btn sm" href="/progress">{goals ? "Edit weekly goals" : "Set weekly goals"}</Link></div>
    {goals ? <div className="grid g2" style={{ gap: 20 }}>
      <div className="stack" style={{ gap: 8 }}><span className="lbl">Practice days · {activeDays} of {goals.weekly_days}</span>
        <div className="bar"><i style={{ width: `${Math.min(100, Math.round(activeDays / goals.weekly_days * 100))}%` }} /></div>
        <span className="small muted">{activeDays >= goals.weekly_days ? "Weekly target reached ✓" : `${goals.weekly_days - activeDays} more ${goals.weekly_days - activeDays === 1 ? "day" : "days"} to reach it`}</span></div>
      <div className="stack" style={{ gap: 8 }}><span className="lbl">Answers · {answers} of {goals.weekly_attempts}</span>
        <div className="bar blue"><i style={{ width: `${Math.min(100, Math.round(answers / goals.weekly_attempts * 100))}%` }} /></div>
        <span className="small muted">Monday–Sunday, UTC</span></div>
    </div> : <p className="small">{answers} answers across {activeDays} practice {activeDays === 1 ? "day" : "days"} so far. Set weekly goals on Progress to track a target.</p>}
  </section>;
}

function Streak({ progress }: { progress: PracticeProgress }) {
  const { summary } = useLiveXp();
  const streak = summary?.streak;
  return <section className="card" style={{ padding: 20, gap: 14 }}>
    <div className="row between"><h2 className="h3">Streak</h2><span className="chip or" style={{ minHeight: 32, padding: "0 10px" }}><Flame />{streak?.current ?? progress.current_streak_days} days</span></div>
    <div className="week" aria-label="This week">{weekDays(progress).map(d => <div key={d.date}>
      {d.state === "on" ? <i className="on">✓</i> : d.state === "today" ? <i className="today">·</i> : <i />}{d.label}
    </div>)}</div>
    <p className="small">{streak?.answered_today ? "Today already counts." : <>Today counts once you give <b>one real answer</b>. “Don’t know” on its own doesn’t keep the streak.</>}</p>
    {streak && <>
      <div className="row between small"><span>Rest days saved</span><b>{streak.rest_days}</b></div>
      <div className="row between small"><span>Best streak</span><b>{streak.best} days</b></div>
    </>}
  </section>;
}

function WeakestTrack() {
  const { summary } = useLiveXp();
  const track = summary ? weakest(summary.tracks) : null;
  if (!track) return null;
  const [href, label] = trackHref[track.track] ?? ["/practice", "Practise"];
  const pct = track.level.level_needed > 0 ? Math.min(100, Math.round(track.level.level_xp / track.level.level_needed * 100)) : 100;
  return <section className="card" style={{ padding: 20, gap: 10 }}>
    <h2 className="h3">Weakest track</h2>
    <div className="mt band-mid"><div className="row between"><b>{track.track}</b><span className="pct">Lv {track.level.level}</span></div>
      <span className="mbar"><i style={{ width: `${pct}%` }} /></span><span className="msub">{track.xp} XP · {track.band}</span></div>
    <Link className="btn sm" href={href} style={{ alignSelf: "flex-start" }}>{label}</Link>
  </section>;
}
