"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { CharacterPanel, LoadError, Loading, PageHead, ReadingLine, WhyMissed, XpGain } from "../../components/ui/kit";
import { useXp } from "../../components/xp";
import { mockApi } from "../../lib/mock/api";
import { whyChips } from "../../lib/mock/data";
import { useApi } from "../../lib/mock/use-api";

export default function DailyPage() {
  const { data: q, error } = useApi(mockApi.daily);
  const { award } = useXp();
  const [done, setDone] = useState(false);
  const [sel, setSel] = useState(-1);
  const [round, setRound] = useState(0);

  const reveal = () => { if (!q) return; setDone(true); setSel(-1); award(q.score); };
  const reset = () => { setDone(false); setSel(-1); setRound(r => r + 1); };

  return <>
    <PageHead eyebrow="Daily Q&A" title="Fix what tripped you up.">
      {q && <span className="badge b-info">Plan · {q.index} of {q.total}</span>}
      <Link className="btn sm" href="/session">End session</Link>
    </PageHead>
    {error && <LoadError error={error} />}
    {!q ? !error && <Loading what="your next question" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          <div className="row between"><div className="row"><span className="badge b-info">Mandarin → English</span><span className="badge b-warn">{q.tag}</span></div><span className="small muted">First tried {q.firstTried}</span></div>
          <ReadingLine key={round} chars={q.chars} revealed={done} selected={sel} onPick={setSel} />
          {!done ? <>
            <label className="field">Your English translation<textarea placeholder="Type what the sentence means…" /></label>
            <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><div className="row"><button className="btn sm" type="button" onClick={reset}>New sentence instead</button><button className="btn blue" type="button" onClick={reveal}>Check answer</button></div></div>
          </> : <>
            <div className="row" style={{ flexWrap: "nowrap", gap: 16 }}><span className="score" style={{ width: 64, height: 64, fontSize: 22 }}>{q.score}</span><p><b style={{ color: "#1B1F3B" }}>{q.verdict}</b> {q.feedback}</p></div>
            <div className="cmp">
              <div style={{ background: "#FFE3A1" }}><span className="lbl">You wrote</span><span style={{ fontWeight: 600 }}>{q.answer}</span></div>
              <div style={{ background: "#C9F3E7" }}><span className="lbl">Reference</span><span style={{ fontWeight: 600 }}>{q.reference}</span></div>
            </div>
            <XpGain gain={q.score} why="1 XP per score point. Fix it next time for a bonus." />
            <WhyMissed chips={whyChips.general} />
            <div className="actionbar"><button className="btn" type="button" onClick={reset}>Try again</button><Link className="btn yel" href="/exercises/spot">Next question →</Link></div>
          </>}
        </section>
      </div>
      <aside className="rail">
        <CharacterPanel title="Characters" revealed={done} char={q.chars[sel]} yellow={false} glyphBg="#FFC531" lockBadge lockedText="Answer first — then tap any character to see its meaning and hear it." promptText="Tap a character in the sentence." />
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <div className="row between"><h2 className="h3">Revisit queue</h2><span className="badge b-bad">{q.queueTotal}</span></div>
          <ul className="list">{q.queue.map((x, i) => <li key={x.zh} style={i === 0 ? { background: "#DCE3FF" } : undefined}><span className="grow hz">{x.zh}</span><span className={`badge ${x.score < 50 ? "b-bad" : "b-warn"}`}>{x.score}</span></li>)}</ul>
          <div className="row between small"><span>1–{q.queue.length} of {q.queueTotal}</span><Link className="btn sm" href="/reviews">More</Link></div>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Daily Q&A", `this sentence · ${done ? "your answer, score 60 and feedback" : "answer still hidden"}`, "Started today’s plan · On question 4 of 10", "Past answers · Revisit queue · Library · XP", "Why is it 觉得 and not 感觉?", "Explain the grammar in this sentence | How am I doing today? | What should I practise next?")} />
  </>;
}
