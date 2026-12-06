"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../components/companion";
import { LoadError, Loading, Seg, band, cx } from "../../../components/ui/kit";
import { mockApi } from "../../../lib/mock/api";
import { useApi } from "../../../lib/mock/use-api";

const SKILLS = [["read", "Reading"], ["listen", "Listening"], ["write", "Writing"], ["mix", "Mix"]] as const;
type SkillKey = (typeof SKILLS)[number][0];

export function EntryView({ id }: { id: string }) {
  const { data: entry, error } = useApi(() => mockApi.libraryEntry(id), id);
  const [use, setUse] = useState<string | null>(null);
  const [skill, setSkill] = useState<SkillKey>("listen");
  const [len, setLen] = useState(5);
  const [link, setLink] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const cur = entry?.meanings.find(m => m.id === (use ?? id)) ?? entry?.meanings[0];
  const noteLink = link ?? entry?.note?.linkedTo ?? "none";
  const plan: Record<SkillKey, string> = cur ? {
    read: `Read short sentences where you have to understand “${cur.m}” to answer.`,
    listen: `Hear a short message where catching “${cur.m}” is the point, then say what it means in English.`,
    write: `Write fresh Mandarin that needs “${cur.m}”. Meaning and grammar are checked separately.`,
    mix: "Alternate reading, listening and writing rounds, with your weakest skill coming up most.",
  } : { read: "", listen: "", write: "", mix: "" };

  return <>
    {error && <LoadError error={error} />}
    {!entry || !cur ? !error && <Loading what="this entry" /> : <>
      <div className="head">
        <div className="row" style={{ gap: 20, flexWrap: "nowrap" }}>
          <span className="sticker" style={{ width: 104, height: 104, fontSize: 64, background: "#FFC531", borderRadius: 26 }} lang="zh-Hans">{entry.h}</span>
          <div className="stack" style={{ gap: 4 }}><Link className="eyebrow" href="/library" style={{ textDecoration: "none" }}>← Library</Link><h1 className="title" style={{ fontSize: 38 }}>{entry.title}</h1><span className="small muted">Each meaning keeps its own history. Also in <span lang="zh-Hans" className="hz">{entry.alsoIn}</span></span></div>
        </div>
        <div className="row"><button className="btn sm" type="button">Hear it</button><button className="btn sm" type="button">Add another meaning</button></div>
      </div>
      <div className="work">
        <div className="stack" style={{ gap: 20 }}>
          <div className="row" style={{ gap: 14, alignItems: "stretch" }} role="group" aria-label="Choose a meaning">{entry.meanings.map(u => {
            const on = u.id === cur.id;
            return <button key={u.id} className={on ? "usetab on" : "usetab"} type="button" onClick={() => setUse(u.id)} aria-pressed={on}>
              <span className="row between" style={{ gap: 8, width: "100%" }}><span className="row" style={{ gap: 8 }}><span className="py" style={{ fontSize: 18 }}>{u.py}</span><span className="badge b-new" style={{ fontSize: 12, padding: "1px 8px", color: "#1B1F3B" }}>{u.role}</span></span><span className="xpchip">{u.xp} XP</span></span>
              <b style={{ fontSize: 18 }}>{u.m}</b>
              <span className="tabbars" role="img" aria-label={u.meters.map(v => `${v.skill}: ${v.p == null ? "not measured" : `${v.p}%`}`).join("; ")}>{u.meters.map(v => <span key={v.skill} className={cx(band(v.p), v.p != null && v.estimate && "band-est")}><span>{v.skill[0]} {v.p == null ? "—" : `${v.p}%`}</span><span className="mbar"><i style={{ width: `${v.p ?? 0}%` }} /></span></span>)}</span>
            </button>;
          })}</div>
          <section className="card" style={{ padding: 24, gap: 16 }}>
            <div className="row between"><h2 className="h2"><span lang="zh-Hans" className="hz">{entry.h}</span> · {cur.py} · {cur.m}</h2><div className="row" style={{ gap: 8 }}>{cur.tags.map(g => <span key={g} className="badge b-info">{g}</span>)}<button className="chipbtn" type="button" style={{ borderStyle: "dashed", minHeight: 32 }}>+ Group</button></div></div>
            <div className="grid g3" style={{ gap: 14 }}>{cur.meters.map(v => <div key={v.skill} className={cx("mt big", band(v.p), v.p != null && v.estimate && "band-est")}>
              <div className="row between"><b>{v.skill}</b><span className="small" style={{ fontWeight: 700 }}>{v.p == null ? "Not measured" : v.estimate ? "Estimate" : "Measured"}</span></div>
              <span className="pct" role="img" aria-label={`${v.skill}: ${v.p == null ? "not measured" : `${v.p}% chance of getting it right today${v.estimate ? ", estimate" : ""}`}`}>{v.p == null ? "—" : `${v.p}%`}</span>
              <span className="mbar"><i style={{ width: `${v.p ?? 0}%` }} /></span>
              <span className="small" style={{ fontWeight: 700 }}>{v.head}</span>
              <div className="stack" style={{ gap: 2 }}><span className="spark" aria-hidden="true">{v.trend.map((h, i) => <i key={i} className={h == null ? undefined : band(h)} style={{ height: `${h == null ? 6 : Math.max(8, h)}%` }} />)}</span><span className="small muted" style={{ fontSize: 12 }}>Last 4 weeks</span></div>
              <span className="msub">{v.next}</span>
            </div>)}</div>
            <div className="row" style={{ gap: "10px 18px", padding: "14px 16px", border: "2px solid #1B1F3B", borderRadius: 16, background: "#FFF7DB" }}>
              <span className="xpchip" style={{ fontSize: 15, minHeight: 34 }}>{cur.xp} XP</span>
              <span className="small" style={{ fontWeight: 700 }}>earned practising this meaning</span>
              <span className="row small" style={{ gap: "6px 14px", marginLeft: "auto" }}>{cur.tracks.map(([t, xp]) => <span key={t}><span className="muted">{t}</span> <b>{xp}</b></span>)}</span>
            </div>
            <p className="small">{cur.note}</p>
          </section>
          <section className="card blue" style={{ padding: 24, gap: 16 }}>
            <div className="row between"><div className="stack" style={{ gap: 2 }}><span className="eyebrow" style={{ color: "#DCE3FF" }}>Practice this use</span><h2 className="h2">Practise “{cur.m}” on purpose</h2></div><span className="badge" style={{ color: "#1B1F3B" }}>Graded · usual exercise XP</span></div>
            <div className="row" style={{ gap: 12 }}>
              <Seg label="Skill to practise" options={SKILLS} value={skill} onChange={setSkill} />
              <Seg label="Number of rounds" options={[3, 5, 8].map(n => [n, `${n} rounds`] as const)} value={len} onChange={setLen} />
            </div>
            <p style={{ fontSize: 17 }}>{plan[skill]}</p>
            <div className="row between"><span className="small muted">Fresh sentences each round · your familiar words fill in the rest · checked so the round really needs this meaning</span><Link className="btn yel" href={`/library/${cur.id}/practice`}>Start {len} rounds →</Link></div>
          </section>
          <section className="card" style={{ padding: 24, gap: 14 }}>
            <div className="row between"><h2 className="h3">Examples you’ve met</h2><span className="hint">Tap ▶ to hear · no XP for browsing</span></div>
            <div className="stack" style={{ gap: 10 }}>{cur.examples.map(x => <div key={x.a + x.b} className="ex">
              <button className="btn sm" type="button" aria-label="Play this sentence" style={{ minWidth: 44, padding: "0 12px" }}><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z" fill="#1B1F3B" /></svg></button>
              <span className="hz" lang="zh-Hans">{x.a}<mark>{entry.h}</mark>{x.b}</span><span className="grow muted">{x.en}</span><span className="small muted">{x.where}</span>
            </div>)}</div>
          </section>
          <section className="card flat" style={{ padding: 20, gap: 10 }}>
            <h2 className="h3">Where this entry comes from</h2>
            <ul className="list">{cur.sources.map(r => <li key={r.t}><span className="badge b-new">{r.kind}</span><span className="grow">{r.t}</span><span className="small muted">{r.when}</span></li>)}</ul>
          </section>
        </div>
        <aside className="rail">
          <section className="card" style={{ padding: 20, gap: 14 }}>
            <div className="row between"><h2 className="h3">History</h2><span className="small muted">{cur.py} only</span></div>
            <ul className="tl">{cur.history.map(h => <li key={h.when + h.t}><i className={h.k} /><div className="stack" style={{ gap: 2 }}>
              <span className="when">{h.when}</span><b style={{ fontSize: 15 }}>{h.t}</b><span className="small muted">{h.d}</span>
              <span className="row" style={{ gap: 8, marginTop: 4 }}><span className={h.xp.startsWith("+") ? "xpchip" : "xpchip zero"} style={{ minHeight: 24, fontSize: 12 }}>{h.xp}</span><span className="small" style={{ fontWeight: 700 }}>{h.move}</span></span>
            </div></li>)}</ul>
          </section>
          {entry.note && (noteLink === "none" || noteLink === cur.id || editing) && <section className="card" style={{ padding: 20, gap: 12, background: "#FFF7DB" }}>
            <div className="row between"><h2 className="h3">Your note</h2><span className="small muted">{entry.note.date}</span></div>
            <p className="small" style={{ color: "#1B1F3B" }}>“{entry.note.text}”</p>
            {!editing && noteLink !== "none" && <div className="stack" style={{ gap: 8 }}><span className="small"><b>Read as:</b> practise <span lang="zh-Hans" className="hz">{entry.h}</span> · {noteLink === "hai" ? "hái · still" : "huán · return"} · reading</span>
              <div className="row" style={{ gap: 8 }}><button className="btn sm" type="button" onClick={() => setEditing(true)}>Change</button><button className="btn sm ghost" type="button" onClick={() => setLink("none")}>Just keep the note</button></div></div>}
            {editing && <div className="stack" style={{ gap: 8 }}><span className="small"><b>Which one did you mean?</b></span>
              {[["huan", "还 · huán · return"], ["hai", "还 · hái · still"], ["none", "Just keep the note"]].map(([v, t]) => <button key={v} className={noteLink === v ? "chipbtn on" : "chipbtn"} type="button" onClick={() => { setLink(v); setEditing(false); }} style={{ justifyContent: "flex-start" }}>{t}</button>)}</div>}
            {!editing && noteLink === "none" && <div className="row between"><span className="small"><b>Kept as a note.</b> It won’t change what comes back.</span><button className="btn sm" type="button" onClick={() => setEditing(true)}>Link it</button></div>}
            <span className="small muted">A note only changes what comes back next. It never changes a grade or XP.</span>
          </section>}
        </aside>
      </div>
    </>}
    <Companion {...ctx(`Library · ${entry?.h ?? ""} · ${cur?.py ?? ""}`, "both meanings · strength bars · history · your note", `Opened ${entry?.h ?? "an entry"} · Switched meaning`, "Past answers · Reviews · Examples · XP", "How do I hear the difference between hái and huán?", "How do I hear hái vs huán? | Why did my listening drop? | Give me a sentence with huán")} />
  </>;
}
