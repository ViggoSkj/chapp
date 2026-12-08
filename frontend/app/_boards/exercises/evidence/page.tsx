"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, LockedCharacters, OptionButton, PageHead, XpGain } from "../../../components/ui/kit";
import { useXp } from "../../../components/xp";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

export default function EvidencePage() {
  const { data: d, error } = useApi(mockApi.evidence);
  const { award } = useXp();
  const [a, setA] = useState<number | null>(null);
  const [ev, setEv] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const aOk = !!d && a != null && d.options[a].right;
  const evOk = !!d && ev != null && d.evidence.includes(ev);
  const gain = (aOk ? 10 : 0) + (aOk && evOk ? 10 : 0);

  const check = () => { setDone(true); award(gain); };
  const reset = () => { setA(null); setEv(null); setDone(false); };

  return <>
    <PageHead eyebrow="Exercise 4 · Find the evidence · Where" title="Answer it, then prove it." />
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="the passage" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          <span className="lbl">Passage</span>
          <div className="row" lang="zh-Hans" style={{ gap: 2, rowGap: 10 }}>{d.chunks.map((t, i) => <button key={i} type="button" onClick={() => { if (a != null && !done) setEv(i); }} style={{ font: "400 26px 'Noto Sans SC', sans-serif", padding: "4px 6px", borderRadius: 10, border: `2px solid ${ev === i ? "#1B1F3B" : "transparent"}`, background: done && aOk && evOk && ev === i ? "#C9F3E7" : ev === i ? "#FFC531" : "transparent", color: "#1B1F3B", cursor: a != null && !done ? "pointer" : "default" }}>{t}</button>)}</div>
          <b>{d.question}</b>
          <div className="grid g2" style={{ gap: 12 }}>{d.options.map((o, i) => <OptionButton key={o.k} k={o.k} onClick={() => { if (!done) setA(i); }} style={a === i ? { background: done ? (o.right ? "#C9F3E7" : "#FFD2DE") : "#DCE3FF" } : undefined}>{o.t}</OptionButton>)}</div>
          {a != null && ev == null && !done && <div className="toast" style={{ background: "#FFF7DB" }}><b>Now tap the phrase in the passage that proves it.</b></div>}
          {a != null && ev != null && !done && <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={check}>Check</button></div>}
          {done && <>
            <div className="grid g2" style={{ gap: 12 }}>
              <div className={`ev big ${aOk ? "ok" : "bad"}`}><b>Answer</b><strong>{aOk ? d.answer : "Not this one"}</strong><span>{aOk ? "+10" : "0"}</span></div>
              <div className={`ev big ${aOk && evOk ? "ok" : "bad"}`}><b>Evidence</b><strong>{aOk && evOk && ev != null ? d.chunks[ev] : d.hint}</strong><span>{aOk && evOk ? "+10" : "0"}</span></div>
            </div>
            <XpGain gain={gain} why="Reading · evidence only counts when the answer is right" />
            <div className="actionbar"><button className="btn" type="button" onClick={reset}>Try again</button><Link className="btn yel" href="/exercises/reply">Next question →</Link></div>
          </>}
        </section>
      </div>
      <aside className="rail">
        <LockedCharacters locked={!done} />
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Scoring</h2>
          <ul className="list"><li><span className="grow">Right answer</span><span className="xpchip">10</span></li><li><span className="grow">Right supporting phrase</span><span className="xpchip">+10</span></li></ul>
          <p className="small muted">Variants: who did what, where it happened, which words establish it.</p>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Find the evidence", `passage · question · ${done ? "your answer and evidence" : "answer still hidden"}`, "Started a Find the evidence round", "Library · Past answers", "What does 附近 mean?", "What does 附近 mean? | Give me a hint | Which question types do I miss?")} />
  </>;
}
