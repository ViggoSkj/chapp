"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, LockedCharacters, PageHead, Seg, XpGain } from "../../../components/ui/kit";
import { useXp } from "../../../components/xp";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

export default function ReplyPage() {
  const { data: d, error } = useApi(mockApi.reply);
  const { award } = useXp();
  const [v, setV] = useState(0);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState(false);

  const base = d?.base[v] ?? [0, 0];
  const f = hint ? 0.5 : 1;
  const bonus = v === 2 ? 10 : 0;
  const m = Math.round(base[0] * f), g = Math.round(base[1] * f), total = m + g + bonus;
  const why = `${m} Writing + ${g} Grammar${bonus ? " + 10 for choosing it yourself" : ""}${hint ? " · halved for the hint" : ""}`;

  const check = () => { setDone(true); award(total); };
  const reset = () => { setDone(false); setHint(false); };

  return <>
    <PageHead eyebrow="Exercise 6 · Write a reply" title="Say it your own way.">{d && <Seg label="Variant" options={d.variants.map((t, i) => [i, t] as const)} value={v} onChange={i => { setV(i); reset(); }} />}</PageHead>
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="the situation" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          <div className="row between"><div className="row"><span className="badge b-info">{d.names[v]}</span>{v === 0 && <span className="badge b-warn">Use 虽然…但是…</span>}</div><span className="small muted">Meaning and grammar are checked separately</span></div>
          <div className="cmp" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}><div style={{ background: "#FFF7DB" }}><span className="lbl">Situation</span><span style={{ fontWeight: 600, fontSize: 19 }}>{d.situations[v]}</span></div></div>
          {hint && <div className="toast" style={{ background: "#DCE3FF" }}><b>Hint</b><span className="grow">虽然 + the problem, 但是 + what you’ll still do. XP for this round is halved.</span></div>}
          {!done ? <>
            <label className="field">Your reply in Mandarin<textarea key={v} lang="zh-Hans" defaultValue={d.draft} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 22 }} /></label>
            <div className="actionbar"><div className="row"><button className="btn ghost" type="button">Don’t know</button><button className="btn sm" type="button" onClick={() => setHint(true)}>Hint (×0.5)</button><button className="btn sm" type="button">Show me an example (0 XP)</button></div><button className="btn blue" type="button" onClick={check}>Check reply</button></div>
          </> : <>
            <div className="grid g2" style={{ gap: 12 }}>
              <div className="ev big ok"><b>Meaning · Writing</b><strong>Clear and natural</strong><span>+{m} XP</span></div>
              <div className="ev big ok"><b>Grammar · 虽然…但是…</b><strong>Used correctly</strong><span>+{g} XP</span></div>
            </div>
            <div className="cmp"><div style={{ background: "#FFE3A1" }}><span className="lbl">You wrote</span><span className="hz" style={{ fontSize: 20 }}>{d.draft}</span></div><div style={{ background: "#C9F3E7" }}><span className="lbl">Also natural</span><span className="hz" style={{ fontSize: 20 }}>{d.alt}</span></div></div>
            <XpGain gain={total} why={why} />
            <div className="actionbar"><button className="btn" type="button" onClick={reset}>Write another</button><Link className="btn yel" href="/exercises/rewrite">Next question →</Link></div>
          </>}
        </section>
      </div>
      <aside className="rail">
        <LockedCharacters locked={!done} />
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Scoring</h2>
          <ul className="list">
            {[["Named pattern: meaning", "15"], ["Named pattern: grammar", "20"], ["Combine two facts: grammar", "15"], ["Mixed review: both right", "+10"], ["Hint used", "× 0.5"]].map(([t, x]) => <li key={t}><span className="grow">{t}</span><span className="xpchip">{x}</span></li>)}
            <li><span className="grow">Show me an example</span><span className="xpchip zero">0</span></li>
          </ul>
          <p className="small muted">Meaning goes to Writing, grammar to Grammar.</p>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">虽然…但是…</h2><span className="badge b-ok" style={{ alignSelf: "flex-start" }}>Learned · 2 of 3 answers</span><p className="small">One more independent answer tomorrow and it becomes Learned: <b>+50</b>.</p></section>
      </aside>
    </div>}
    <Companion {...ctx("Write a reply", `situation · ${done ? "your reply and both grades" : "your draft"}`, "Started a Write a reply round", "Grammar · Past answers · Library", "Can I drop 但是?", "Can I drop 但是? | How do I say “tonight”? | Show me my past 虽然 answers")} />
  </>;
}
