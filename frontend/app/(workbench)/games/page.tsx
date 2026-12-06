"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { CharacterPanel, LoadError, Loading, PageHead, ReadingLine, WhyMissed, XpGain } from "../../components/ui/kit";
import { useXp } from "../../components/xp";
import { mockApi } from "../../lib/mock/api";
import { whyChips } from "../../lib/mock/data";
import { useApi } from "../../lib/mock/use-api";

const GROUP_BG: Record<string, string> = { Reading: "#DCE3FF", Writing: "#FFE3A1", Listening: "#C9F3E7" };

export default function GamesPage() {
  const { data: g, error } = useApi(mockApi.games);
  const { award } = useXp();
  const [ord, setOrd] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [sel, setSel] = useState(-1);
  const [round, setRound] = useState(0);
  const ok = ord.join() === "0,1,2,3";
  const gain = ok ? 80 : 20;

  const reveal = () => { if (ord.length !== 4) return; setDone(true); setSel(-1); award(ok ? 80 : 20); };
  const reset = () => { setDone(false); setSel(-1); setOrd([]); setRound(r => r + 1); };

  return <>
    <PageHead eyebrow="Random learning" title="Nine small games, one pattern."><button className="btn sm blue" type="button">Mixed round</button><button className="btn sm" type="button">Cross-skill review</button></PageHead>
    {error && <LoadError error={error} />}
    {!g ? !error && <Loading what="the games" /> : <>
      <div className="grid g3" style={{ gap: 16 }}>{Object.entries(g.games).map(([skill, names]) => <section key={skill} className="card" style={{ padding: 16, gap: 8, background: GROUP_BG[skill] }}>
        <span className="lbl">{skill}</span>
        {names.map(n => <button key={n} className={n === g.title ? "btn sm ink" : "btn sm"} type="button">{n}</button>)}
      </section>)}</div>
      <div className="work">
        <section className="card" style={{ padding: 26, gap: 16 }}>
          <div className="row between"><h2 className="h2">{g.title}</h2><span className="badge b-new">Pattern: {g.pattern}</span></div>
          {!done ? <>
            <p className="small">Tap the sentences in the order they happened.</p>
            <div className="stack" style={{ gap: 10 }} lang="zh-Hans">{g.shown.map(i => {
              const pos = ord.indexOf(i);
              return <button key={i} className="strip" type="button" onClick={() => { if (pos < 0) setOrd(o => [...o, i]); }} style={pos >= 0 ? { background: "#DCE3FF" } : undefined}><b className="n">{pos >= 0 ? pos + 1 : "·"}</b><span className="hz" style={{ fontSize: 21 }}>{g.sentences[i][0]}</span></button>;
            })}</div>
            <div className="actionbar"><button className="btn sm" type="button" onClick={() => setOrd([])}>Reset order</button><button className="btn blue" type="button" onClick={reveal}>{ord.length < 4 ? `Check (${ord.length}/4)` : "Check order"}</button></div>
          </> : <>
            <div className="stack" style={{ gap: 10 }} lang="zh-Hans">{ord.map((i, k) => <div key={i} className={i === k ? "strip ok" : "strip bad"}><b className="n">{k + 1}</b><div className="stack" style={{ gap: 2 }}><span className="hz" style={{ fontSize: 20 }}>{g.sentences[i][0]}</span><span className="small muted">{g.sentences[i][1]}</span></div></div>)}</div>
            <span className="lbl">Linking sentence · tap a character</span>
            <ReadingLine key={round} chars={g.linking} revealed selected={sel} onPick={setSel} />
            <XpGain gain={gain} why={ok ? "Perfect order!" : "XP for trying — 就 comes back tomorrow."} />
            {!ok && <WhyMissed chips={whyChips.general} />}
            <div className="actionbar"><button className="btn" type="button" onClick={reset}>Play again</button><button className="btn yel" type="button" onClick={reset}>Next round →</button></div>
          </>}
        </section>
        <aside className="rail">
          <section className="card" style={{ padding: 20, gap: 12 }}>
            <h2 className="h3">Coming back</h2>
            <ul className="list">
              <li><span className="grow small"><b className="hz">就</b> · reading</span><span className="badge b-info">Now</span></li>
              <li><span className="grow small"><b className="hz">把</b> · writing</span><span className="badge b-warn">Tomorrow</span></li>
              <li><span className="grow small"><b className="hz">过</b> · listening</span><span className="badge b-ok">In 3 days</span></li>
            </ul>
            <p className="small">Missed patterns come back the next day in the same skill; right ones return in 3 days in a different skill.</p>
          </section>
          <CharacterPanel revealed={done} char={g.linking[sel]} size={64} lockedText="Unlocks after you check." promptText="Tap a character in the story." actions={<></>} />
        </aside>
      </div>
    </>}
    <Companion {...ctx("Order a mini-story", done ? "your order, the right order and translations" : "your current order · answer hidden", "Moved a card · Tried an order", "Past answers · Library · XP", "What does 就 add here?", "Which words show the order? | What does 就 add here? | How much XP have I got today?")} />
  </>;
}
