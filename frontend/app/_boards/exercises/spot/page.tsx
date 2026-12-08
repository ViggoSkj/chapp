"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, LockedCharacters, OptionButton, PageHead, WhyMissed, XpGain } from "../../../components/ui/kit";
import { useXp } from "../../../components/xp";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

export default function SpotPage() {
  const { data: d, error } = useApi(mockApi.spot);
  const { award } = useXp();
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<number | null>(null);

  const choose = (i: number) => {
    if (!d) return;
    setPick(i);
    if (d.options[i].right) { setStep(1); award(10); }
  };
  const check = () => { setStep(2); award(30); };
  const reset = () => { setStep(0); setPick(null); };

  return <>
    <PageHead eyebrow={`Exercise 2 · Spot the difference · ${d?.variant ?? ""}`} title="One detail changed. Which?">{d && <span className="badge b-info">{d.planLabel}</span>}</PageHead>
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="the messages" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          <div className="row between"><div className="row"><span className="badge b-info">Step {step === 0 ? 1 : 2} of 2</span><span className="badge b-new">{step === 0 ? "Spot it" : "Say it your way"}</span></div><span className="small muted">Recognition and writing are scored separately</span></div>
          <div className="grid g2" style={{ gap: 14 }}>{[["Message A", d.a], ["Message B", d.b]].map(([label, time]) => <div key={label} className="cmp" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}><div style={{ background: "#fff" }}><span className="lbl">{label}</span><p className="hz" lang="zh-Hans" style={{ fontSize: 28, color: "#1B1F3B" }}>{d.template[0]}{time}{d.template[1]}</p></div></div>)}</div>
          {step === 0 && <>
            <b>What is different in B?</b>
            <div className="grid g2" style={{ gap: 12 }}>{d.options.map((o, i) => <OptionButton key={o.k} k={o.k} onClick={() => choose(i)} style={pick === i ? { background: "#FFD2DE" } : undefined}>{o.t}</OptionButton>)}</div>
            <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><span className="small muted">Wrong picks earn nothing, so guessing doesn’t pay</span></div>
          </>}
          {step === 1 && <>
            <div className="toast"><span className="xpchip">+10</span><b className="grow">{d.spotted}</b></div>
            <b>Now write a fresh Mandarin sentence that changes the <u>{d.writeTask}</u> instead.</b>
            <label className="field">Your Mandarin<input lang="zh-Hans" defaultValue={d.draft} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 24 }} /></label>
            <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={check}>Check sentence</button></div>
          </>}
          {step === 2 && <>
            <div className="grid g3" style={{ gap: 12 }}>
              <div className="ev big ok"><b>Recognition</b><strong>Time · right</strong><span>+10 Reading</span></div>
              <div className="ev big ok"><b>Meaning</b><strong>Natural Mandarin</strong><span>+15 Writing</span></div>
              <div className="ev big ok"><b>Detail</b><strong>Place changed, rest kept</strong><span>+15 Writing</span></div>
            </div>
            <XpGain gain={40} why="10 Reading + 30 Writing · counts toward “Spot it”" />
            <div className="actionbar"><button className="btn" type="button" onClick={reset}>Try another</button><Link className="btn yel" href="/exercises/order">Next question →</Link></div>
          </>}
          {step === 0 && pick != null && <WhyMissed chips={d.why} placeholder="In your own words, or tap the part you missed" />}
        </section>
      </div>
      <aside className="rail">
        <LockedCharacters locked={step < 2} />
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Scored in two parts</h2>
          <ul className="list"><li><span className="grow">Spot the detail</span><span className="xpchip">10</span></li><li><span className="grow">Fresh sentence: meaning</span><span className="xpchip">15</span></li><li><span className="grow">Fresh sentence: detail right</span><span className="xpchip">15</span></li></ul>
          <p className="small muted">Variants: numbers, places, time, negation, sequence. This round: time.</p>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">Why this exercise</h2><p className="small">Your last 6 misses were small details: a time, a place, a 不. This trains reading for exactly those.</p></section>
      </aside>
    </div>}
    <Companion {...ctx("Spot the difference", `two messages · ${step === 2 ? "your sentence and score" : "answer still hidden"}`, "Started round 5 of today’s plan", "Past answers · Library · XP", "How do I say half past?", "How do I say half past? | Give me a hint without the answer | What details do I miss most?")} />
  </>;
}
