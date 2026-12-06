"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead, cx } from "../../components/ui/kit";
import { useXp } from "../../components/xp";
import { mockApi } from "../../lib/mock/api";
import { useApi } from "../../lib/mock/use-api";

export default function StudyPage() {
  const { data: s, error } = useApi(mockApi.study);
  const { award } = useXp();
  const [sel, setSel] = useState(-1);
  const [pinned, setPinned] = useState<string[] | null>(null);
  const board = pinned ?? s?.pinned ?? [];
  const cur = s?.chars[sel];

  const pin = () => { if (cur && !board.includes(cur.h)) { setPinned([...board, cur.h]); award(5); } };

  return <>
    <PageHead eyebrow="Free training · nothing is graded" title="Your study desk."><button className="btn sm" type="button">Load a saved sentence</button></PageHead>
    {error && <LoadError error={error} />}
    {!s ? !error && <Loading what="your study desk" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 22, gap: 12 }}>
          <label className="field">Chinese text to study<textarea lang="zh-Hans" defaultValue={s.text} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 22, minHeight: 90 }} /></label>
          <div className="row between small"><span className="muted">{s.loadedFrom}</span><button className="btn sm ghost" type="button">Clear text</button></div>
        </section>
        <section className="card" style={{ padding: 22, gap: 14 }}>
          <div className="row between"><h2 className="h3">Characters in this text</h2><span className="hint">Tap to look up</span></div>
          <div className="tiles" lang="zh-Hans">{s.chars.map((c, i) => <button key={i} className={cx("word", `f${i % 7}`, i === sel && "sel")} type="button" onClick={() => setSel(i)} aria-label={`${c.h}, look up`}><span>{c.py}</span><b>{c.h}</b></button>)}</div>
          {cur && <div className="charcard"><span className="glyph hz" lang="zh-Hans">{cur.h}</span><div className="stack grow" style={{ gap: 4 }}><span className="py" style={{ fontSize: 20 }}>{cur.py}</span><b style={{ fontSize: 20 }}>{cur.m}</b><span className="small muted">AI learning help</span></div><div className="stack" style={{ gap: 8 }}><button className="btn sm" type="button">Hear it</button><button className="btn sm yel" type="button" onClick={pin}>Pin to board</button></div></div>}
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 14, background: "#FFC531" }}>
          <div className="row between"><h2 className="h3">Character board</h2><span className="badge">{board.length}</span></div>
          <div className="row" style={{ gap: 10 }} lang="zh-Hans">{board.map(h => <button key={h} className="sticker" type="button" onClick={() => setPinned(board.filter(x => x !== h))} aria-label={`Unpin ${h}`} style={{ width: 56, height: 56, fontSize: 30, cursor: "pointer" }}>{h}</button>)}</div>
          <p className="small" style={{ color: "#3A2C00" }}>Tap a pinned card to remove it · +5 XP for each new pin.</p>
          <div className="row"><button className="btn sm ink" type="button">Test myself</button><button className="btn sm" type="button">Test together</button></div>
        </section>
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Saved sentences</h2>
          <ul className="list" lang="zh-Hans">{s.saved.map(x => <li key={x}><span className="grow hz small">{x}</span></li>)}</ul>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Study workspace", `this text · your board (${board.length})`, "Pasted a text · Pinned 周 and 末", "Library · Saved sentences · Past answers", "Why is a film 电影?", "Which of these do I already know? | Why is a film 电影? | Quiz me on my board")} />
  </>;
}
