"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead, Seg } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import { useApi } from "../../lib/mock/use-api";

export default function RoadmapPage() {
  const { data: d, error } = useApi(mockApi.roadmap);
  const [show, setShow] = useState("Improved");
  const [i, setI] = useState(0);
  const c = d?.items[i];

  return <>
    <PageHead eyebrow="Roadmap · compare an earlier answer with a later one" title="Look how far it’s come."><Seg label="Show" options={["Improved", "Still shaky", "All"]} value={show} onChange={setShow} /></PageHead>
    {error && <LoadError error={error} />}
    {!d || !c ? !error && <Loading what="your roadmap" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 24, gap: 16 }}>
          <div className="row between"><div className="row"><span className="badge b-info">{c.mode}</span><span className="badge b-ok">+{c.s2 - c.s1} points</span></div><span className="small muted">{c.d1} → {c.d2}</span></div>
          <p className="hz" lang="zh-Hans" style={{ fontSize: 30, fontWeight: 500, color: "#1B1F3B" }}>{c.zh}</p>
          <div className="cmp">
            <div style={{ background: "#FFE3A1" }}><span className="lbl">Then · {c.d1} · scored {c.s1}</span><span style={{ fontWeight: 600 }}>{c.a1}</span><span className="small muted">{c.n1}</span></div>
            <div style={{ background: "#C9F3E7" }}><span className="lbl">Now · {c.d2} · scored {c.s2}</span><span style={{ fontWeight: 600 }}>{c.a2}</span><span className="small muted">{c.n2}</span></div>
          </div>
          <div className="toast" style={{ background: "#FFF7DB" }}><b>What changed</b><span className="grow">{c.why}</span><span className="xpchip">Then and now · +10</span></div>
          <div className="actionbar"><Link className="btn sm" href="/library">Open in library</Link><div className="row"><button className="btn sm" type="button">Fresh prompt on this</button><Link className="btn sm blue" href="/practice">Try the exact sentence again</Link></div></div>
        </section>
        <section className="card" style={{ padding: 24, gap: 14 }}>
          <div className="row between"><h2 className="h3">Your path through familiar exercises</h2><span className="small muted">Full history, not just the last 100 answers</span></div>
          <div className="path" aria-label="Path">{d.path.map(([s, cls], k) => <span key={k} style={{ display: "contents" }}><span className={`node ${cls}`} title={cls}>{s ?? "?"}</span>{k < d.path.length - 1 && <span className={cls === "lock" ? "link dash" : "link"} />}</span>)}</div>
          <p className="small muted">Each stop is a sentence you met more than once. Green: it came back stronger. Yellow: you are here.</p>
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <div className="row between"><h2 className="h3">Answered more than once</h2><span className="badge b-info">{d.total}</span></div>
          <ul className="list">{d.items.map((it, k) => <li key={it.zh} style={{ background: k === i ? "#DCE3FF" : "#fff", cursor: "pointer" }} onClick={() => setI(k)}>
            <button type="button" className="grow hz" lang="zh-Hans" onClick={() => setI(k)} style={{ all: "unset", flex: 1, minWidth: 120, cursor: "pointer" }}>{it.zh}</button><span className="small" style={{ fontWeight: 700 }}>{it.s1} → {it.s2}</span>
          </li>)}</ul>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Came back stronger</h2>
          <p className="small">A later answer scored higher than an earlier one, at least 7 days apart.</p>
          <span className="mbar"><i style={{ width: `${Math.round(d.badge.have / d.badge.need * 100)}%`, background: "#19C39A" }} /></span><span className="small"><b>{d.badge.have} of {d.badge.need}</b> toward the badge</span>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Roadmap", "two answers to the same sentence · scores", "Opened a then-and-now comparison", "Past answers · Library · Reviews", "What did I learn between these two?", "What did I learn between these two? | Which sentences am I still shaky on? | Give me a fresh sentence with 觉得")} />
  </>;
}
