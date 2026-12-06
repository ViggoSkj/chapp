"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, LockedCharacters, PageHead, PlayIcon, Seg, WhyMissed, XpGain } from "../../../components/ui/kit";
import { useXp } from "../../../components/xp";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

const WAVE = [30, 60, 45, 80, 35, 70, 50, 25, 65, 40, 75, 30];

export default function OrderPage() {
  const { data: d, error } = useApi(mockApi.order);
  const { award } = useXp();
  const [variant, setVariant] = useState<"Reading" | "Listening">("Reading");
  const [ord, setOrd] = useState([0, 1, 2]);
  const [done, setDone] = useState(false);
  const ok = done && !!d && ord.join() === d.right.join();

  const move = (i: number, delta: number) => {
    const j = i + delta;
    if (j < 0 || j > 2 || done) return;
    setOrd(o => { const n = [...o]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  };
  const check = () => { if (!d) return; setDone(true); if (ord.join() === d.right.join()) award(12); };
  const reset = () => { setDone(false); setOrd([0, 1, 2]); };

  return <>
    <PageHead eyebrow="Exercise 3 · Put events in order" title="What happened first?"><Seg label="Variant" options={["Reading", "Listening"] as const} value={variant} onChange={v => { setVariant(v); reset(); }} /></PageHead>
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="the story" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 28, gap: 18 }}>
          {variant === "Reading" ? <>
            <span className="lbl">Mini-story</span>
            <p className="hz" lang="zh-Hans" style={{ fontSize: 26, lineHeight: 1.8, color: "#1B1F3B", fontFamily: "'Noto Serif SC', serif" }}>{d.story}</p>
          </> : <>
            <span className="lbl">{d.voice}</span>
            <div className="audio"><button className="play" type="button" aria-label="Play the message"><PlayIcon size={36} fill="#fff" outline /></button><div className="wave" aria-hidden="true">{WAVE.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div><button className="btn sm" type="button">Slower</button></div>
            <span className="small muted">The transcript appears after you check.</span>
          </>}
          <b>Put the three events in order. Use the arrows or drag.</b>
          <div className="stack" style={{ gap: 10 }}>{ord.map((e, i) => <div key={e} className={done ? (ok || d.right[i] === e ? "strip ok" : "strip bad") : "strip"}>
            <b className="n">{i + 1}</b><span className="grow">{d.events[e]}</span>
            <button className="btn sm" type="button" onClick={() => move(i, -1)} aria-label="Move up">↑</button><button className="btn sm" type="button" onClick={() => move(i, 1)} aria-label="Move down">↓</button>
          </div>)}</div>
          {!done && <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={check}>Check order</button></div>}
          {ok && <XpGain gain={12} why={`${variant} · the whole order is right`} />}
          {done && !ok && <div className="toast" style={{ background: "#FFD2DE" }}><b>Not quite.</b><span className="grow">{d.explanation}</span></div>}
          {done && <div className="actionbar"><button className="btn" type="button" onClick={reset}>Try again</button><Link className="btn yel" href="/exercises/evidence">Next question →</Link></div>}
          {done && !ok && <WhyMissed chips={d.why} placeholder="In your own words, or tap the part you missed" />}
        </section>
      </div>
      <aside className="rail">
        <LockedCharacters locked={!done} />
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Scoring</h2>
          <ul className="list"><li><span className="grow">Whole order right</span><span className="xpchip">12</span></li><li><span className="grow">Anything else</span><span className="xpchip zero">0</span></li></ul>
          <p className="small muted">A random guess on three cards averages about 2 XP, so knowing pays far more.</p>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}><h2 className="h3">Words that mark order</h2><p className="small"><span className="hz">先</span> first · <span className="hz">然后</span> then · <span className="hz">以后</span> after · <span className="hz">才</span> only then</p><span className="small muted">Shown after you check.</span></section>
      </aside>
    </div>}
    <Companion {...ctx("Put events in order", `the story · three event cards · ${done ? "your order and the answer" : "answer still hidden"}`, `Switched to the ${variant.toLowerCase()} variant`, "Past answers · Library", "What does 才 do here?", "What does 才 do here? | Read it slower for me | Which order words do I miss?")} />
  </>;
}
