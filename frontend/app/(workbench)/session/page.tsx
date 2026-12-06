"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { ChipToggle, LoadError, Loading, PageHead, useToggleList } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import { whyChips } from "../../lib/mock/data";
import { useApi } from "../../lib/mock/use-api";

export default function SessionPage() {
  const { data: d, error } = useApi(mockApi.session);
  const [sel, setSel] = useState(-1);
  const [asking, setAsking] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [why, toggleWhy] = useToggleList<number>();

  const pick = (i: number) => {
    if (!d) return;
    const ch = d.miss.chars[i];
    if (ch.h === "。") return;
    setSel(i);
    setAsking(ch.h === "还");
    setLink(ch.h === "还" ? null : `${ch.h} · ${ch.py} · ${ch.m} · reading`);
  };
  const choose = (value: string | null) => { setLink(value); setAsking(false); if (!value) setSel(-1); };

  return <>
    <PageHead eyebrow="Daily Q&A · session finished · 10 of 10" title="Nice work. Here’s what counted.">
      <Link className="btn sm" href="/practice">Keep going</Link><Link className="btn sm yel" href="/">Done for today</Link>
    </PageHead>
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="your session" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <div className="burst"><span className="xp">+{d.totalXp} XP</span><div className="stack grow" style={{ gap: 2 }}><b style={{ fontSize: 18 }}>{d.headline}</b><span style={{ fontWeight: 600 }}>{d.sub}</span></div><span className="sticker" style={{ background: "#FFC531" }}>{d.newLevel}</span></div>
        <section className="card" style={{ padding: 22, gap: 14 }}>
          <h2 className="h3">By track</h2>
          <div className="grid" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 10 }}>
            {d.tracks.map(t => <div key={t.name} className={`mt ${t.band}`}><div className="row between"><b>{t.name}</b><span className="pct">+{t.xp}</span></div><span className="mbar"><i style={{ width: `${t.w}%` }} /></span><span className="msub">{t.sub}</span></div>)}
          </div>
          <p className="small muted">Rounds: +359. Quests on top: Fix two +40, Keep a pattern +40, Look back on one miss +15, all three +25 = +120. One answer pays once, even if it touched ten familiar words.</p>
        </section>
        <section className="card" style={{ padding: 22, gap: 12 }}>
          <div className="row between"><h2 className="h3">Rounds</h2><span className="small muted">Tap a row for the full feedback</span></div>
          <ul className="list">{d.rounds.map((r, i) => {
            const zero = r.xp === "0" || r.xp === "pending";
            return <li key={i}><span className="score" style={{ width: 44, height: 44, fontSize: 15, background: r.bg }}>{r.s}</span><span className="stack grow" style={{ gap: 0 }}><b>{r.ex}</b><span className="small muted">{r.why}</span></span><span className={zero ? "xpchip zero" : "xpchip"}>{zero ? r.xp : `${r.xp} XP`}</span></li>;
          })}</ul>
        </section>
        <section className="card" style={{ padding: 24, gap: 16 }}>
          <div className="row between"><h2 className="h3">Look back on a miss <span className="muted" style={{ fontWeight: 500 }}>(optional)</span></h2><span className="badge b-bad">Round {d.miss.round} · I don’t know</span></div>
          <p className="small">Type what happened, or tap the part you didn’t know. Tapping works even if you can’t type the character.</p>
          <div className="read p3" lang="zh-Hans">{d.miss.chars.map((c, i) => <button key={i} className={i === sel ? "word sel" : "word"} type="button" onClick={() => pick(i)} aria-label={`${c.h}, link to note`}><span>{c.py}</span><b>{c.h}</b></button>)}</div>
          <p className="small muted">{d.miss.english}</p>
          <input className="whyin" key={sel === 4 || link ? "noted" : "empty"} defaultValue={sel === 4 || link ? "I understood everything except 还" : ""} aria-label="What happened, in your own words" placeholder="e.g. I understood everything except 还" />
          {asking && !link && <div className="stack" style={{ gap: 8 }}><b className="small">Which 还 do you mean?</b><div className="row" style={{ gap: 8 }}>
            <button className="chipbtn" type="button" onClick={() => choose("还 · huán · return · reading")}><span className="hz">还</span> huán · return (in this sentence)</button>
            <button className="chipbtn" type="button" onClick={() => choose("还 · hái · still · reading")}><span className="hz">还</span> hái · still, yet</button>
            <button className="chipbtn" type="button" onClick={() => choose(null)}>Just keep my note</button>
          </div></div>}
          {link && <>
            <div className="toast"><span className="badge b-info">Understood as</span><b className="grow">Practice {link}</b><button className="btn sm" type="button" onClick={() => { setLink(null); setAsking(true); }}>Change</button><button className="btn sm ghost" type="button" onClick={() => choose(null)}>Clear link, keep note</button></div>
            <span className="small muted">This moves 还 up in Review: you’ll get a fresh sentence where “return” matters. Your grade and XP for round {d.miss.round} don’t change.</span>
          </>}
          <div className="row" style={{ gap: 8 }}>{whyChips.general.map((t, i) => <ChipToggle key={t} on={why.includes(i)} onClick={() => toggleWhy(i)}>{t}</ChipToggle>)}</div>
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12, background: "#FFF7DB" }}>
          <div className="row between"><h2 className="h3">Level {d.newLevel}</h2><span className="badge b-ok">New</span></div>
          <span className="small"><b>319</b> / 550 XP to level 9</span>
          <span className="small muted">Was level 7 · 340 / 500 when you started</span>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Quests</h2>
          <ul className="list">
            {[["Fix two", 40], ["Keep a pattern", 40], ["Look back on one miss", 15]].map(([t, xp]) => <li key={t} style={{ background: "#C9F3E7" }}><span className="grow">{t}</span><span className="xpchip">+{xp}</span></li>)}
            <li><span className="grow"><b>All three</b></span><span className="xpchip">+25</span></li>
          </ul>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">Streak day kept</h2><p className="small">13 days. You gave real answers today; round 7’s “I don’t know” wasn’t needed for it.</p></section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">Waiting for a grade</h2><p className="small">Round 9 is still being graded. <b>XP pending</b> · it will be added to today.</p></section>
      </aside>
    </div>}
    <Companion {...ctx("Session summary", "10 rounds · XP breakdown · round 7 note", "Finished today’s plan", "Past answers · Library · Reviews · XP", "Why did round 5 only get +25?", "Why did round 5 only get +25? | What should tomorrow focus on? | Explain 还 huán vs hái")} />
  </>;
}
