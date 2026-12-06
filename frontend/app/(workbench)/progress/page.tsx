"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead, Seg } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import { useApi } from "../../lib/mock/use-api";

const calendar = Array.from({ length: 28 }, (_, i) => {
  const rest = i === 25, dk = i === 13, none = i === 3 || i === 9 || i === 14;
  return { bg: rest ? "#DCE3FF" : dk ? "#FFE3A1" : none ? "#F0F1F7" : i === 27 ? "#FFC531" : "#FF7A1A", t: rest ? "Rest day" : dk ? "Only Don’t know" : none ? "No practice" : "Answered" };
});
const swatch = (bg: string) => <i style={{ display: "inline-block", width: 12, height: 12, border: "2px solid #1B1F3B", borderRadius: 4, background: bg }} />;

export default function ProgressPage() {
  const { data: d, error } = useApi(mockApi.progress);
  const [ti, setTi] = useState(0);
  const [range, setRange] = useState<7 | 28>(28);
  const cur = d?.tracks[ti];
  const days = d && cur ? d.daySeed.slice(28 - range).map(v => { const xp = Math.round(v * 22 * (cur.xp / 600)); return { h: Math.max(4, Math.min(100, xp / 1.6)), hi: ti === 0 && v >= 7, t: `${xp} XP` }; }) : [];

  return <>
    <PageHead eyebrow="Progress · saved practice, all devices" title="How you’re doing."><button className="btn sm" type="button">How XP is counted</button><button className="btn sm" type="button">View daily counts</button></PageHead>
    {error && <LoadError error={error} />}
    {!d || !cur ? !error && <Loading what="your progress" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 24, gap: 16 }}>
          <div className="row between"><div className="row" style={{ gap: 16 }}><span className="score" style={{ background: "#FFC531" }}>7</span><div className="stack" style={{ gap: 2 }}><b className="h2">Level 7 · {d.totalXp} XP in total</b><span className="small muted">340 / 500 to level 8 · the overall level is the sum of all five tracks</span></div></div><span className="badge b-info">XP rules v1</span></div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 12 }}>{d.tracks.map((t, i) => <button key={t.name} className={i === ti ? "usetab on" : "usetab"} type="button" onClick={() => setTi(i)} aria-pressed={i === ti} style={{ flex: "none" }}>
            <span className="small" style={{ fontWeight: 800 }}>{t.name}</span><span className="h2">Lv {t.lv}</span><span className="small">{t.band} · {t.xp} XP</span><span className="mbar" style={{ width: "100%" }}><i style={{ width: `${t.w}%`, background: t.c }} /></span>
          </button>)}</div>
          <p className="small"><b>{cur.name}</b> comes from {cur.from}</p>
        </section>
        <section className="card" style={{ padding: 24, gap: 14 }}>
          <div className="row between"><h2 className="h3">XP per day · {cur.name}</h2><Seg label="Period" options={[[7, "7 days"], [28, "28 days"]] as const} value={range} onChange={setRange} /></div>
          <div className={range === 28 ? "cols thin" : "cols"} role="img" aria-label="XP per day">{days.map((x, i) => <i key={i} className={x.hi ? "hi" : undefined} style={{ height: `${x.h}%` }} title={x.t} />)}</div>
          <div className="axis"><span>{range === 28 ? "8 Nov" : "29 Nov"}</span><span style={{ textAlign: "right" }}>Today</span></div>
          <p className="small muted">Orange bars hit your daily goal. A late grade adds XP to the day you answered. Days are UTC.</p>
        </section>
        <section className="card" style={{ padding: 24, gap: 14 }}>
          <div className="row between"><h2 className="h3">Practice pace · last 28 days</h2><span className="small muted">Original answers only; retries count once</span></div>
          <div className="tblwrap"><table className="tbl">
            <thead><tr><th>Exercise</th><th className="r">Answers</th><th className="r">Graded</th><th className="r">Fully correct</th><th className="r">Median time</th><th className="r">XP</th></tr></thead>
            <tbody>{d.pace.map(([name, ...cells]) => <tr key={name}><td>{name} {cells[5] && <span className="badge b-new">New</span>}</td>{cells.slice(0, 5).map((c, i) => <td key={i} className="r">{c}</td>)}</tr>)}</tbody>
          </table></div>
        </section>
        <section className="card" style={{ padding: 24, gap: 14 }}>
          <div className="row between"><h2 className="h3">Badges</h2><span className="small muted">For learning, never for raw counts</span></div>
          <div className="grid g3" style={{ gap: 12 }}>{d.badges.map(b => <div key={b.t} className={`ev big ${b.cls}`}><b>{b.state}</b><strong>{b.t}</strong><span>{b.d}</span><span className="mbar" style={{ marginTop: 4 }}><i style={{ width: `${b.w}%`, background: "#19C39A" }} /></span></div>)}</div>
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Streak</h2>
          <div className="row" style={{ gap: 10 }}><span className="num" style={{ fontSize: 44 }}>{d.streak.now}</span><span className="small">days now<br />best <b>{d.streak.best}</b></span></div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5 }} role="img" aria-label="Last 28 days">{calendar.map((c, i) => <i key={i} style={{ display: "block", aspectRatio: 1, border: "2px solid #1B1F3B", borderRadius: 7, background: c.bg }} title={c.t} />)}</div>
          <div className="row small" style={{ gap: 10 }}><span>{swatch("#FF7A1A")} answered</span><span>{swatch("#DCE3FF")} rest day</span><span>{swatch("#FFE3A1")} only “Don’t know”</span></div>
          <p className="small muted">A streak day needs one real answer. Right or wrong both count; a failed grade still counts.</p>
        </section>
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Goals</h2>
          <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 1fr) auto" }}><dt>Daily XP goal</dt><dd><b>{d.goals.daily}</b></dd><dt>Practice days / week</dt><dd><b>{d.goals.days}</b></dd><dt>Answers / week</dt><dd><b>{d.goals.answers}</b></dd></dl>
          <button className="btn sm" type="button" style={{ alignSelf: "flex-start" }}>Change goals</button>
        </section>
        <section className="card" style={{ padding: 20, gap: 10, background: "#FFF7DB" }}><h2 className="h3">XP pending</h2><p className="small"><b>{d.pendingXp} XP</b> from 1 answer still being graded. Pending answers are never shown as wrong.</p></section>
      </aside>
    </div>}
    <Companion {...ctx("Progress", "five tracks · XP per day · pace · badges", "Opened Progress", "XP · Past answers · Reviews", "Where did my XP come from this week?", "Where did my XP come from this week? | Why is my writing slow? | How close am I to Sharp ears?")} />
  </>;
}
