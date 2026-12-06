"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import { useApi } from "../../lib/mock/use-api";

export default function ConnectionsPage() {
  const { data: d, error } = useApi(mockApi.connections);
  const [sync, setSync] = useState<"ok" | "run" | "fail">("ok");
  const [imported, setImported] = useState(false);
  const [pinned, setPinned] = useState(false);

  return <>
    <PageHead eyebrow="Connections · where your words come from" title="Your connections." />
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="your connections" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 24, gap: 16 }}>
          <div className="row between"><div className="row"><span className="sticker" style={{ background: "#19C39A", fontFamily: "Rubik" }}>A</span><div className="stack" style={{ gap: 2 }}><h2 className="h2">Anki vocabulary</h2><span className="small muted">Deck: {d.anki.deck}</span></div></div>
            <span className={`badge ${sync === "ok" ? "b-ok" : sync === "run" ? "b-info" : "b-bad"}`}>{sync === "ok" ? `Synced · ${d.anki.lastAt}` : sync === "run" ? "Syncing…" : "Last sync failed"}</span></div>
          <div className="grid g4" style={{ gap: 12 }}>
            <div className="ev big ok"><b>In practice</b><strong>{d.anki.inPractice}</strong><span>reviewed expressions</span></div>
            <div className="ev big inf"><b>Last sync</b><strong>+{d.anki.lastNew} new</strong><span>today {d.anki.lastAt}</span></div>
            <div className="ev big seen"><b>Lapsed</b><strong>{d.anki.lapsed}</strong><span>history kept, paused</span></div>
            <div className="ev big none"><b>Unresolved</b><strong>{d.anki.unresolved}</strong><span>meaning not picked yet</span></div>
          </div>
          {sync === "fail" && <div className="toast" style={{ background: "#FFD2DE" }}><b>Anki didn’t answer.</b><span className="grow">Your library still uses this morning’s snapshot; nothing was removed.</span><button className="btn sm" type="button" onClick={() => setSync("run")}>Try again</button></div>}
          {sync === "run" && <div className="stack" style={{ gap: 6 }}><span className="lbl">Reading your deck…</span><div className="prog"><i style={{ width: "45%" }} /></div></div>}
          <div className="actionbar"><span className="small muted">New eligible cards join your library. A card that lapses keeps its history. Sibling cards join one entry.</span><div className="row"><button className="btn sm ghost" type="button" onClick={() => setSync("fail")}>Show failed sync</button><button className="btn sm blue" type="button" onClick={() => setSync(s => (s === "run" ? "ok" : "run"))}>Refresh from Anki</button></div></div>
        </section>
        <section className="card" style={{ padding: 24, gap: 16 }}>
          <div className="row between"><h2 className="h2">Starting credit from your past answers</h2><span className={`badge ${imported ? "b-ok" : "b-info"}`}>{imported ? d.import.done : "Running"}</span></div>
          <p>When the library opened, Chapp went through your graded answers once. Every exercise scored <b>90% or more</b> gives each character in it <b>one familiarity credit</b> for that skill. It earns no XP and doesn’t touch your streak.</p>
          {!imported ? <>
            <div className="stack" style={{ gap: 6 }}><div className="row between small"><b>{d.import.batch}</b><span>{d.import.pct}%</span></div><div className="prog"><i style={{ width: `${d.import.pct}%` }} /></div><span className="small muted">Safe to close: it resumes on your next sign-in and never counts an exercise twice.</span></div>
            <div className="actionbar"><span /><button className="btn sm" type="button" onClick={() => setImported(true)}>Show finished state</button></div>
          </> : <>
            <div className="grid g3" style={{ gap: 12 }}>
              <div className="ev big inf"><b>Reading</b><strong>{d.import.reading} characters</strong><span>from 512 high-scoring exercises</span></div>
              <div className="ev big inf"><b>Listening</b><strong>{d.import.listening} characters</strong><span>from transcripts of 148 exercises</span></div>
              <div className="ev big inf"><b>Writing</b><strong>{d.import.writing} characters</strong><span>only what you typed yourself</span></div>
            </div>
            <p className="small muted">Starting credit shows as a striped “estimate” bar in the library until a real answer tests it. {d.import.newEntries} characters were new and got their own entries.</p>
          </>}
        </section>
        <section className="card" style={{ padding: 24, gap: 14 }}>
          <div className="row between"><h2 className="h3">Pinned in this browser’s Study workspace</h2><span className="badge b-new">This device only</span></div>
          <p className="small">{d.pinTotal} characters you pinned before the library existed. Import them so they follow you to every device.</p>
          <div className="tiles">{d.pins.map(p => <span key={p} className="sticker" style={{ width: 48, height: 48, fontSize: 24 }} lang="zh-Hans">{p}</span>)}<span className="sticker" style={{ width: 48, height: 48, fontSize: 14, fontFamily: "Rubik" }}>+{d.pinTotal - d.pins.length}</span></div>
          <div className="actionbar"><span className="small muted">Pins come in as Study-only entries. Game history here only gives review reminders, not graded results.</span><button className="btn sm yel" type="button" onClick={() => setPinned(p => !p)}>{pinned ? `Imported ${d.pinTotal} · undo` : `Import ${d.pinTotal} pins`}</button></div>
        </section>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Your account</h2>
          <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 110px) minmax(0, 1fr)" }}><dt>Signed in as</dt><dd><b>{d.account.user}</b> · Neuron login</dd><dt>Learner</dt><dd>Linked · saved work follows this login</dd><dt>Devices</dt><dd>History and XP are the same on every device</dd></dl>
          <Link className="btn sm" href="/login" style={{ alignSelf: "flex-start" }}>Sign out</Link>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Learning service</h2>
          <ul className="list">{d.services.map(([t, s, b]) => <li key={t}><span className="grow">{t}</span><span className={`badge ${b}`}>{s}</span></li>)}</ul>
          <p className="small muted">If grading is down, answers wait as “XP pending”. Nothing is marked wrong.</p>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Connections", "Anki sync status · import progress", "Refreshed from Anki", "Library · Anki snapshot", "Why are 5 entries unresolved?", "Why are 5 entries unresolved? | What did the last sync add? | What counts as starting credit?")} />
  </>;
}
