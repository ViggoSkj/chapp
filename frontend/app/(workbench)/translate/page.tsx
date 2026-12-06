"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { CharacterPanel, LoadError, Loading, PageHead, ReadingLine, Seg, WhyMissed, XpGain } from "../../components/ui/kit";
import { useXp } from "../../components/xp";
import { mockApi } from "../../lib/mock/api";
import { whyChips } from "../../lib/mock/data";
import { useApi } from "../../lib/mock/use-api";

export default function TranslatePage() {
  const { data: t, error } = useApi(mockApi.translate);
  const { award } = useXp();
  const [direction, setDirection] = useState<"zh-en" | "en-zh">("en-zh");
  const [done, setDone] = useState(false);
  const [sel, setSel] = useState(-1);
  const [round, setRound] = useState(0);

  const reveal = () => { if (!t) return; setDone(true); setSel(-1); award(t.score); };
  const reset = () => { setDone(false); setSel(-1); setRound(r => r + 1); };

  return <>
    <PageHead eyebrow="Translate" title={direction === "en-zh" ? "English → Mandarin" : "Mandarin → English"}>
      <Seg label="Direction" options={[["zh-en", "中 → EN"], ["en-zh", "EN → 中"]]} value={direction} onChange={setDirection} />
      <button className="btn sm blue" type="button" onClick={reset}>New sentence</button>
    </PageHead>
    {error && <LoadError error={error} />}
    {!t ? !error && <Loading what="a sentence" /> : <div className="work">
      <section className="card" style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        <div className="grid g2" style={{ gap: 0 }}>
          <div className="stack" style={{ padding: 26, gap: 14, borderRight: "2px solid #1B1F3B", background: "#DCE3FF" }}>
            <span className="lbl">English</span>
            <p style={{ fontSize: 28, fontWeight: 800, color: "#1B1F3B", lineHeight: 1.25 }}>{t.prompt}</p>
            <span className="badge b-new" style={{ alignSelf: "flex-start" }}>{t.difficulty}</span>
          </div>
          <div className="stack" style={{ padding: 26, gap: 14 }}>
            <label className="field">Your Mandarin<textarea key={round} lang="zh-Hans" defaultValue={t.draft} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 22, minHeight: 110 }} /></label>
            {!done && <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={reveal}>Check</button></div>}
          </div>
        </div>
        {done && <div className="stack" style={{ padding: 26, gap: 16, borderTop: "2px solid #1B1F3B" }}>
          <div className="row between"><span className="lbl">Reference · tap a character</span><span className="badge b-ok">Score {t.score}</span></div>
          <ReadingLine key={round} chars={t.chars} revealed selected={sel} onPick={setSel} />
          <p>Meaning is clear. For moving an object somewhere, use <b style={{ color: "#1B1F3B" }}>把 + object + 放在 + place</b>, and add 了 for a finished action.</p>
          <XpGain gain={t.score} why="1 XP per score point." />
          <WhyMissed chips={whyChips.general} />
          <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" type="button" onClick={reset}>Try again</button><button className="btn yel" type="button" onClick={reset}>Next sentence →</button></div>
        </div>}
      </section>
      <aside className="rail">
        <CharacterPanel revealed={done} char={t.chars[sel]} promptText="Tap a character in the reference." actions={<div className="row"><button className="btn sm" type="button">Hear it</button><button className="btn sm" type="button">Pin to study</button></div>} />
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Recent</h2>
          <ul className="list">{t.recent.map(r => <li key={r.text}><span className="grow small">{r.text}</span><span className={`badge ${r.score >= 80 ? "b-ok" : "b-warn"}`}>{r.score}</span></li>)}</ul>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Translate · EN → 中", done ? "your answer, the reference and feedback" : "your draft · reference hidden", "Chose EN → 中 · Wrote a draft", "Past answers · Library · Grammar patterns", "Can I say 放在桌子上 without 把?", "Is my word order right? | Show me a similar sentence I got right | Which grammar does this need?")} />
  </>;
}
