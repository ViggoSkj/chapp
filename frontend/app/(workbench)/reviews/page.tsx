"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead, Seg } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import type { ReviewItem } from "../../lib/mock/types";
import { useApi } from "../../lib/mock/use-api";

type Filter = "all" | ReviewItem["filter"];
const badge = { Missed: "b-bad", "Missed detail": "b-info", Due: "b-ok" } as const;

export default function ReviewInboxPage() {
  const { data: items, error } = useApi(mockApi.reviewInbox);
  const [filter, setFilter] = useState<Filter>("all");
  const [sel, setSel] = useState(0);
  const count = (f: Filter) => items?.filter(i => f === "all" || i.filter === f).length ?? 0;
  const cur = items?.[sel];

  return <>
    <PageHead eyebrow="Review inbox · one place for everything that comes back" title="Fix it while it’s fresh."><button className="btn sm" type="button">Mix them for me</button></PageHead>
    {error && <LoadError error={error} />}
    {!items || !cur ? !error && <Loading what="your Review inbox" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 26, gap: 16, background: "#FFF7DB" }}>
          <div className="row between"><div className="row"><span className={`badge ${badge[cur.kind]}`}>{cur.kind}</span><span className="badge b-new">{cur.src}</span></div><span className="small muted">{cur.when}</span></div>
          <p className="hz" lang="zh-Hans" style={{ fontSize: 32, fontWeight: 500, color: "#1B1F3B" }}>{cur.zh}</p>
          <div className="grid g2" style={{ gap: 12 }}>
            <div className="ev big seen"><b>Last time</b><strong>{cur.last}</strong><span>{cur.lastNote}</span></div>
            <div className="ev big inf"><b>Why it’s here</b><strong>{cur.reason}</strong><span>{cur.reasonNote}</span></div>
          </div>
          <div className="stack" style={{ gap: 10 }}>{cur.actions.map(a => <button key={a.t} className="opt" type="button" style={{ justifyContent: "space-between" }}>
            <span className="stack" style={{ gap: 2 }}><span>{a.t}</span><span className="small muted" style={{ fontWeight: 500 }}>{a.d}</span></span>
            <span className={a.xp === "normal XP" ? "xpchip zero" : "xpchip"}>{a.xp}</span>
          </button>)}</div>
          <p className="small muted">Normal XP for the exercise is added on top. A fresh prompt pays more than an exact retry because it shows you can use it, not just remember the sentence.</p>
        </section>
        <section className="card" style={{ padding: 22, gap: 14 }}>
          <div className="row between"><Seg label="Filter" value={filter} onChange={setFilter} options={[["all", `All ${count("all")}`], ["miss", `Missed ${count("miss")}`], ["detail", `Missed detail ${count("detail")}`], ["due", `Due ${count("due")}`]]} /><span className="small muted">Sorted by what helps most today</span></div>
          <ul className="list">{items.map((it, i) => (filter === "all" || it.filter === filter) && <li key={it.id} style={{ background: i === sel ? "#DCE3FF" : "#fff", cursor: "pointer" }} onClick={() => setSel(i)}>
            <button type="button" className="hz" lang="zh-Hans" onClick={() => setSel(i)} style={{ all: "unset", fontSize: 20, minWidth: 210, flex: 1, cursor: "pointer" }}>{it.zh}</button>
            <span className={`badge ${badge[it.kind]}`}>{it.kind}</span><span className="small muted" style={{ minWidth: 140 }}>{it.tag}</span><span className="xpchip">{it.xp}</span>
          </li>)}</ul>
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Coming up</h2>
          <div className="cols thin" style={{ height: 90 }} role="img" aria-label="Reviews per day">{[90, 45, 30, 60, 20, 35, 15].map((h, i) => <i key={i} className={i === 0 ? "hi" : undefined} style={{ height: `${h}%` }} />)}</div>
          <div className="axis" style={{ gap: 5, fontSize: 11 }}>{["Today", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"].map(d => <span key={d}>{d}</span>)}</div>
          <p className="small muted">Due dates come from FSRS for Chapp’s own items: patterns, measure words and missed details. Words stay in Anki.</p>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">What your reasons asked for</h2>
          <ul className="list">{[["Forgot a character", 3], ["Didn’t catch the sound", 2], ["Word order / grammar", 1]].map(([t, n]) => <li key={t}><span className="grow">{t}</span><b>{n}</b></li>)}</ul>
          <span className="small muted">“Forgot a character” brings back that character; “Didn’t catch the sound” brings slower audio.</span>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">Never lost</h2><p className="small">Missed items stay here until fixed or dismissed, however many answers you give in between.</p></section>
      </aside>
    </div>}
    <Companion {...ctx("Review inbox", `${items?.length ?? 9} items · selected item · reasons`, "Opened the Review inbox", "Reviews · Past answers · Library · XP", "Which of these should I do first?", "Which of these should I do first? | Why does 我把书… only give +5? | Explain 里 vs 离")} />
  </>;
}
