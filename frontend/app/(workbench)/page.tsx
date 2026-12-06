"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../components/companion";
import { Flame, LoadError, Loading, PageHead, Seg } from "../components/ui/kit";
import { useXp } from "../components/xp";
import { mockApi } from "../lib/mock/api";
import { useApi } from "../lib/mock/use-api";

const GOALS = [[50, "Light 50"], [150, "Regular 150"], [300, "Intense 300"]] as const;

export default function TodayPage() {
  const { data: d, error } = useApi(mockApi.today);
  const { today: todayXp, me } = useXp();
  const [goal, setGoal] = useState<number | null>(null);
  const dailyGoal = goal ?? me?.dailyGoal ?? 150;

  return <>
    <PageHead eyebrow={d?.dateLabel ?? "Today"} title="A small step today."><Link className="btn sm" href="/study">Study instead (no XP)</Link></PageHead>
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="today’s plan" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card blue" style={{ padding: 28, gap: 18 }}>
          <div className="row between"><span className="badge" style={{ color: "#1B1F3B" }}>Today’s plan · {d.plan.rounds} rounds · about {d.plan.minutes} min</span><span className="small" style={{ fontWeight: 700 }}>Built from your misses, due reviews and untested uses</span></div>
          <h2 className="h2" style={{ fontSize: 30 }}>{d.plan.headline}</h2>
          <div className="row" style={{ gap: 8 }}>{d.plan.parts.map(p => <span key={p.t} className="chip" style={{ color: "#1B1F3B", background: p.bg }}>{p.n} × {p.t}</span>)}</div>
          <div className="actionbar"><span className="small" style={{ color: "#DCE3FF" }}>You can stop any time; finished rounds keep their XP.</span><Link className="btn yel" href="/practice">Start today’s plan →</Link></div>
        </section>
        <div className="grid g2" style={{ gap: 20 }}>
          <section className="card" style={{ padding: 22, gap: 14 }}>
            <div className="row between"><h2 className="h3">Daily goal</h2><Seg label="Daily goal" options={GOALS} value={dailyGoal} onChange={setGoal} /></div>
            <div className="row" style={{ alignItems: "flex-end", gap: 8 }}><span className="num">{todayXp}</span><span className="h3 muted" style={{ paddingBottom: 6 }}>/ {dailyGoal} XP</span></div>
            <p className="small">{todayXp >= dailyGoal ? "Goal reached. Anything more is a bonus." : `${dailyGoal - todayXp} XP to go: about ${Math.ceil((dailyGoal - todayXp) / 35)} minutes of mixed practice.`}</p>
            <p className="small muted">XP pending: <b>{d.pendingXp}</b> from one answer that is still being graded. It joins today when the grade lands.</p>
          </section>
          <section className="card" style={{ padding: 22, gap: 12 }}>
            <div className="row between"><h2 className="h3">Today’s quests</h2><span className="badge b-warn">All three: +25</span></div>
            <ul className="list">{d.quests.map(q => <li key={q.t} style={q.done ? { background: "#C9F3E7" } : undefined}>
              <span className="grow"><b>{q.t}</b><br /><span className="small muted">{q.d}</span></span>
              {q.done ? <span className="badge b-ok">Done</span> : <span className="small" style={{ fontWeight: 700 }}>{q.progress}</span>}
              <span className="xpchip">+{q.xp}</span>
            </li>)}</ul>
            <p className="small muted">Quests only come from what you can do today: no “Fix two” when Review is empty.</p>
          </section>
        </div>
        <section className="card" style={{ padding: 22, gap: 14 }}>
          <div className="row between"><h2 className="h3">Waiting in your Review inbox</h2><Link className="btn sm" href="/reviews">Open Review inbox</Link></div>
          <div className="grid g3" style={{ gap: 12 }}>{d.inbox.map(x => <div key={x.b} className={`ev big ${x.cls}`}><b>{x.b}</b><strong>{x.strong}</strong><span>{x.span}</span></div>)}</div>
        </section>
        <section className="card" style={{ padding: 22, gap: 14 }}>
          <div className="row between"><h2 className="h3">This week</h2><Link className="btn sm" href="/progress">Edit weekly goals</Link></div>
          <div className="grid g2" style={{ gap: 20 }}>
            <div className="stack" style={{ gap: 8 }}><span className="lbl">Practice days · {d.week.practiceDays[0]} of {d.week.practiceDays[1]}</span><div className="bar"><i style={{ width: `${Math.round(d.week.practiceDays[0] / d.week.practiceDays[1] * 100)}%` }} /></div><span className="small muted">One more day reaches the goal · +150 XP weekly bonus</span></div>
            <div className="stack" style={{ gap: 8 }}><span className="lbl">Real answers · {d.week.answers[0]} of {d.week.answers[1]}</span><div className="bar blue"><i style={{ width: `${Math.round(d.week.answers[0] / d.week.answers[1] * 100)}%` }} /></div><span className="small muted">“Don’t know” doesn’t count here</span></div>
          </div>
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 14 }}>
          <div className="row between"><h2 className="h3">Streak</h2><span className="chip or" style={{ minHeight: 32, padding: "0 10px" }}><Flame />{me?.streakDays ?? "…"} days</span></div>
          <div className="week" aria-label="This week">{d.week.days.map(([day, state]) => <div key={day}>
            {state === "on" ? <i className="on">✓</i> : state === "rest" ? <i style={{ background: "#DCE3FF" }} title="Rest day used">z</i> : state === "today" ? <i className="today">·</i> : <i />}{day}
          </div>)}</div>
          <p className="small">Today counts once you give <b>one real answer</b>. “Don’t know” on its own doesn’t keep the streak.</p>
          <div className="row between small"><span>Rest days saved</span><b>{d.restDays}</b></div>
          <span className="small muted">Wednesday used one automatically. You earn one every 7 streak days.</span>
          <div className="row between small"><span>Next milestone</span><span className="xpchip">{d.milestone}</span></div>
        </section>
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Since last time</h2>
          <ul className="tl">{d.sinceLast.map((x, i) => <li key={i}><i className={x.k} /><div><span className="when">{x.when}</span><br />{x.html && <><b>{x.html}</b> · </>}{x.d} {x.xp > 0 && <span className="xpchip">+{x.xp}</span>}</div></li>)}</ul>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Weakest track</h2>
          <div className="mt band-mid"><div className="row between"><b>{d.weakest.name}</b><span className="pct">{d.weakest.pct}%</span></div><span className="mbar"><i style={{ width: `${d.weakest.pct}%` }} /></span><span className="msub">{d.weakest.sub}</span></div>
          <Link className="btn sm" href={d.weakest.href} style={{ alignSelf: "flex-start" }}>Practise listening</Link>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Today", "today’s plan · quests · Review inbox counts", "Opened the app", "XP · Reviews · Progress · Library", "What should I do if I only have 5 minutes?", "What should I do if I only have 5 minutes? | Why is listening my weakest? | Which quest is quickest?")} />
  </>;
}
