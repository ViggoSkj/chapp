"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { CharacterPanel, LoadError, Loading, OptionButton, PageHead, ReadingLine, Seg, WhyMissed, XpGain } from "../../components/ui/kit";
import { useXp } from "../../components/xp";
import { mockApi } from "../../lib/mock/api";
import { whyChips } from "../../lib/mock/data";
import { useApi } from "../../lib/mock/use-api";

const MODES = ["Read for meaning", "Choose the sentence", "Measure words", "Writing"];
const badgeFor: Record<string, string> = { Due: "b-warn", Now: "b-info", Kept: "b-ok", New: "b-new" };

export default function GrammarPage() {
  const { data: g, error } = useApi(mockApi.grammar);
  const { award } = useXp();
  const [mode, setMode] = useState(MODES[0]);
  const [picked, setPicked] = useState(-1);
  const [sel, setSel] = useState(-1);
  const [round, setRound] = useState(0);
  const done = picked >= 0;
  const ok = g ? picked === g.right : false;
  const gain = ok ? 50 : 10;

  const choose = (i: number) => { if (done || !g) return; setPicked(i); setSel(-1); award(i === g.right ? 50 : 10); };
  const reset = () => { setPicked(-1); setSel(-1); setRound(r => r + 1); };

  return <>
    <PageHead eyebrow="Grammar practice" title="Read it, then use it."><Seg label="Practice mode" options={MODES} value={mode} onChange={setMode} /></PageHead>
    {error && <LoadError error={error} />}
    {!g ? !error && <Loading what="a pattern" /> : <div className="work">
      <section className="card" style={{ padding: 26, gap: 18 }}>
        <div className="row" style={{ flexWrap: "nowrap", gap: 16 }}><span className="sticker" style={{ background: "#19C39A" }} lang="zh-Hans">{g.pattern}</span><div className="stack" style={{ gap: 2 }}><h2 className="h2">{g.name}</h2><p className="small">{g.formula}</p></div></div>
        {!done ? <p className="hzxl" lang="zh-Hans" style={{ color: "#1B1F3B" }}>{g.sentence}</p> : <ReadingLine key={round} chars={g.chars} revealed selected={sel} onPick={setSel} />}
        <h3 className="h3" style={{ fontSize: 20 }}>{g.question}</h3>
        <div className="grid g2" style={{ gap: 12 }}>{g.options.map((t, i) => <OptionButton key={t} k={"ABCD"[i]} right={done && i === g.right} onClick={() => choose(i)} style={done && i === picked && !ok ? { background: "#FFD2DE" } : undefined}>{t}</OptionButton>)}</div>
        {done && <>
          <div className="toast" style={ok ? undefined : { background: "#FFE3A1" }}><b>{ok ? "Correct!" : "Not quite."}</b><span className="grow">{g.explanation}</span></div>
          <XpGain gain={gain} why={ok ? "Right first try!" : "XP for trying — this pattern comes back tomorrow."} />
          {!ok && <WhyMissed chips={whyChips.general} />}
          <div className="actionbar"><button className="btn" type="button" onClick={reset}>Another sentence</button><Link className="btn blue" href="/exercises/reply">Try it in writing →</Link></div>
        </>}
      </section>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <div className="row between"><h2 className="h3">Pattern map</h2><button className="btn sm" type="button">Mixed review</button></div>
          <ul className="list">{g.patterns.map(p => <li key={p.h} style={p.state === "Now" ? { background: "#DCE3FF" } : undefined}>
            <span className="sticker" style={{ width: 40, height: 40, fontSize: p.h.length > 1 ? 15 : 20, background: p.bg }} lang="zh-Hans">{p.h}</span>
            <span className="grow">{p.state === "Now" ? <b>{p.name}</b> : p.name}</span><span className={`badge ${badgeFor[p.state]}`}>{p.state}</span>
          </li>)}</ul>
        </section>
        <CharacterPanel revealed={done} char={g.chars[sel]} size={64} lockedText="Answer first, then tap characters." promptText="Tap a character in the sentence." actions={<></>} />
      </aside>
    </div>}
    <Companion {...ctx("Grammar · 把", done ? "your choice and the explanation" : "answer hidden", "Opened 把 · Picked an option", "Grammar history · Past answers · Library", "Can 把 be used with 喜欢?", "When can’t I use 把? | How have I done with 把? | Give me another example")} />
  </>;
}
