"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { CharacterPanel, LoadError, Loading, PageHead, PlayIcon, ReadingLine, Seg, WhyMissed, XpGain } from "../../components/ui/kit";
import { useXp } from "../../components/xp";
import { mockApi } from "../../lib/mock/api";
import { whyChips } from "../../lib/mock/data";
import { useApi } from "../../lib/mock/use-api";

export default function ListeningPage() {
  const { data: l, error } = useApi(mockApi.listening);
  const { award } = useXp();
  const [answerAs, setAnswerAs] = useState("meaning");
  const [speed, setSpeed] = useState("1×");
  const [done, setDone] = useState(false);
  const [sel, setSel] = useState(-1);
  const [round, setRound] = useState(0);

  const reveal = () => { if (!l) return; setDone(true); setSel(-1); award(l.score); };
  const reset = () => { setDone(false); setSel(-1); setRound(r => r + 1); };

  return <>
    <PageHead eyebrow="Listening" title="Ears first, eyes later."><Seg label="Answer as" options={[["meaning", "Meaning"], ["dictation", "Dictation (汉字)"]]} value={answerAs} onChange={setAnswerAs} /></PageHead>
    {error && <LoadError error={error} />}
    {!l ? !error && <Loading what="a clip" /> : <div className="work">
      <section className="card" style={{ padding: 26, gap: 18 }}>
        <div className="row" style={{ flexWrap: "nowrap", gap: 18 }}>
          <button className="play" type="button" aria-label="Play sentence" style={{ width: 76, height: 76 }}><PlayIcon /></button>
          <div className="stack grow" style={{ gap: 8 }}>
            <div className="bar or" role="img" aria-label="1.4 of 3.2 seconds"><i style={{ width: "44%" }} /></div>
            <div className="row between small"><span>0:01.4</span><span>Played 2× · cached audio</span><span>{l.durationLabel}</span></div>
          </div>
        </div>
        {!done ? <>
          <div className="slot" style={{ justifyContent: "center" }}><span className="hint">Transcript, pinyin and meaning stay hidden until you answer.</span></div>
          <label className="field">{answerAs === "meaning" ? "What does it mean?" : "Write what you hear (汉字)"}<textarea key={round} placeholder={answerAs === "meaning" ? "Type the meaning in English…" : "听写…"} defaultValue={answerAs === "meaning" ? l.draft : ""} /></label>
          <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={reveal}>Check</button></div>
        </> : <>
          <ReadingLine key={round} chars={l.chars} revealed selected={sel} onPick={setSel} />
          <p className="hint">Characters light up in time with the audio when you replay.</p>
          <div className="cmp">
            <div style={{ background: "#FFE3A1" }}><span className="lbl">You · {l.score}</span><span style={{ fontWeight: 600 }}>{l.draft}</span></div>
            <div style={{ background: "#C9F3E7" }}><span className="lbl">Meaning</span><span style={{ fontWeight: 600 }}>{l.meaning}</span></div>
          </div>
          <XpGain gain={l.score} why="1 XP per score point." />
          <WhyMissed chips={whyChips.listening} placeholder="In your own words… e.g. I didn’t hear 跑步" />
          <div className="actionbar"><button className="btn" type="button" onClick={reset}>Listen again</button><button className="btn yel" type="button" onClick={reset}>Next clip →</button></div>
        </>}
      </section>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 14 }}>
          <h2 className="h3">Sound</h2>
          <Seg label="Speed" options={["0.6×", "0.8×", "1×"]} value={speed} onChange={setSpeed} />
          <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" defaultChecked /> Replay automatically after checking</label>
          <label className="row small" style={{ fontWeight: 600 }}><input type="checkbox" defaultChecked /> Show pinyin after reveal</label>
        </section>
        <CharacterPanel revealed={done} char={l.chars[sel]} lockedText="Unlocks after you answer." promptText="Tap a character in the transcript." />
      </aside>
    </div>}
    <Companion {...ctx("Listening", done ? "transcript, your answer and score" : "audio played 2× · transcript hidden", "Played the audio twice · Slowed it down", "Past answers · Listening history · Library", "Why does it end with 吧?", "Which sounds do I usually miss? | What should I listen for? | How is my listening going?")} />
  </>;
}
