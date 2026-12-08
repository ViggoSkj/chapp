"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, LockedCharacters, PageHead, Seg, XpGain } from "../../../components/ui/kit";
import { useXp } from "../../../components/xp";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

export default function RewritePage() {
  const { data, error } = useApi(mockApi.rewrite);
  const { award } = useXp();
  const [v, setV] = useState(0);
  const [done, setDone] = useState(false);
  const r = data?.[v];

  const check = () => { if (!r) return; setDone(true); award(r.xp); };

  return <>
    <PageHead eyebrow="Exercise 7 · Rewrite a sentence" title="Change just one thing.">{data && <Seg label="Variant" options={data.map((x, i) => [i, x.label] as const)} value={v} onChange={i => { setV(i); setDone(false); }} />}</PageHead>
    {error && <LoadError error={error} />}
    {!r ? !error && <Loading what="the starter" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          {v === 2 && <div className="toast" style={{ background: "#FFF7DB" }}><span className="badge b-warn">From your answer · 18 Nov · scored 40</span><span className="grow">You wrote this when translating “I put the book on the table.”</span></div>}
          <div className="cmp" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}><div style={{ background: "#fff" }}><span className="lbl">Starter</span><span className="hz" lang="zh-Hans" style={{ fontSize: 28 }}>{r.starter}</span></div></div>
          <div className="row" style={{ flexWrap: "nowrap" }}><span className="sticker" style={{ width: 48, height: 48, fontSize: 22, background: "#FFC531", fontFamily: "Rubik" }}>!</span><b style={{ fontSize: 19 }}>{r.instr}</b></div>
          {!done ? <>
            <label className="field">Edit the sentence<input key={v} lang="zh-Hans" defaultValue={r.draft} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 26 }} /></label>
            <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={check}>Check</button></div>
          </> : <>
            <div className="stack" style={{ gap: 6 }}><span className="lbl">What you changed</span><p className="hz" lang="zh-Hans" style={{ fontSize: 28, color: "#1B1F3B" }}>{r.diff[0]}<mark style={{ background: "#C9F3E7", borderRadius: 6, padding: "0 4px", boxShadow: "inset 0 -3px 0 #19C39A" }}>{r.diff[1]}</mark>{r.diff[2]}</p></div>
            <div className="grid g2" style={{ gap: 12 }}><div className="ev big ok"><b>Instruction</b><strong>Met</strong><span>+10</span></div><div className="ev big ok"><b>Mandarin</b><strong>Correct and natural</strong><span>+15</span></div></div>
            <XpGain gain={r.xp} why={r.why} />
            <div className="actionbar"><button className="btn" type="button" onClick={() => setDone(false)}>Try another</button><Link className="btn yel" href="/exercises/predict">Next question →</Link></div>
          </>}
        </section>
      </div>
      <aside className="rail">
        <LockedCharacters locked={!done} />
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Scoring</h2>
          <ul className="list"><li><span className="grow">Instruction met</span><span className="xpchip">10</span></li><li><span className="grow">Correct Mandarin</span><span className="xpchip">15</span></li><li><span className="grow">Repairs your own earlier wording</span><span className="xpchip">+10</span></li></ul>
          <p className="small muted">The starter is given, so the base is lower than a fresh translation. Repairs go to the Revisit track.</p>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Rewrite a sentence", `starter · instruction · ${done ? "your edit and grade" : "your draft"}`, "Started a Rewrite round", "Past answers · Grammar · Library", "Where does 吗 go?", "Where does the question word go? | Why was my old answer wrong? | Give me another to repair")} />
  </>;
}
