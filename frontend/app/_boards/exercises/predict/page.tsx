"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, LockedCharacters, OptionButton, PageHead, PlayIcon, WhyMissed, XpGain } from "../../../components/ui/kit";
import { useXp } from "../../../components/xp";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

const STEPS = ["Step 1 · hear the start, guess", "Step 2 · hear the end, choose", "Checked"];

export default function PredictPage() {
  const { data: d, error } = useApi(mockApi.predict);
  const { award } = useXp();
  const [step, setStep] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const [final, setFinal] = useState<number | null>(null);
  const ok = !!d && final != null && d.finals[final].right;
  const playLbl = step === 0 ? "Play the start · 6 s" : "Play the ending · 7 s";

  const choose = (i: number) => { if (!d) return; setFinal(i); setStep(2); if (d.finals[i].right) award(12); };
  const reset = () => { setStep(0); setGuess(null); setFinal(null); };

  return <>
    <PageHead eyebrow="Exercise 8 · Predict and check" title="Guess, then listen." />
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="the message" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          <div className="row between"><span className="badge b-info">{STEPS[step]}</span><span className="small muted">The guess is a warm-up. Only the final answer is scored.</span></div>
          <div className="audio"><button className="play" type="button" aria-label={playLbl}><PlayIcon size={36} fill="#fff" outline /></button><div className="wave" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} className={(step === 0 ? i < 7 : i >= 7) ? "p" : undefined} style={{ height: `${25 + ((i * 37) % 60)}%` }} />)}</div><span className="small" style={{ fontWeight: 700 }}>{playLbl}</span></div>
          {step === 0 && <>
            <b>{d.prompt}</b>
            <div className="grid g2" style={{ gap: 12 }}>{d.guesses.map((t, i) => <OptionButton key={t} k={String.fromCharCode(65 + i)} onClick={() => { setGuess(i); setStep(1); }}>{t}</OptionButton>)}</div>
          </>}
          {step === 1 && <>
            <div className="toast" style={{ background: "#F0F1F7" }}><b>Your guess:</b><span className="grow">{guess != null ? d.guesses[guess] : ""}</span><span className="xpchip zero">warm-up · 0</span></div>
            <b>Now hear the ending. What actually happened?</b>
            <div className="grid g2" style={{ gap: 12 }}>{d.finals.map((o, i) => <OptionButton key={o.k} k={o.k} onClick={() => choose(i)}>{o.t}</OptionButton>)}</div>
            <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn sm" type="button">Replay the ending slower</button></div>
          </>}
          {step === 2 && final != null && <>
            <div className={ok ? "strip ok" : "strip bad"}><b className="n">{d.finals[final].k}</b><span className="grow">{d.finals[final].t}</span></div>
            <div className="cmp" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}><div style={{ background: "#fff" }}><span className="lbl">Transcript</span><span className="hz" lang="zh-Hans" style={{ fontSize: 20 }}>{d.transcript[0]}<mark style={{ background: "#FFC531", borderRadius: 6, padding: "0 3px" }}>{d.transcript[1]}</mark>{d.transcript[2]}</span></div></div>
            {ok && <XpGain gain={12} why="Listening · your guess didn’t matter, the ending did" />}
            {!ok && <WhyMissed chips={d.why} placeholder="In your own words, or tap the part you missed" />}
            <div className="actionbar"><button className="btn" type="button" onClick={reset}>Try again</button><Link className="btn yel" href="/session">Next question →</Link></div>
          </>}
        </section>
      </div>
      <aside className="rail">
        <LockedCharacters locked={step < 2} />
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Scoring</h2>
          <ul className="list"><li><span className="grow">Prediction</span><span className="xpchip zero">0</span></li><li><span className="grow">Final listening answer</span><span className="xpchip">12</span></li></ul>
          <p className="small muted">Guessing the start well isn’t rewarded; hearing the end is.</p>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">Listening track</h2><p className="small">Level 4 · Starting. This is your weakest track, so Daily practice adds one of these most days.</p></section>
      </aside>
    </div>}
    <Companion {...ctx("Predict and check", `audio · ${step === 2 ? "your answer and the transcript" : "answer still hidden"}`, "Played the opening", "Past answers · Library", "What does 晚点 mean?", "What does 晚点 mean? | Play it slower | Which sounds do I mishear?")} />
  </>;
}
