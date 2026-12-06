"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../../../components/companion";
import { LoadError, Loading, Meter, PageHead, Seg, XpGain } from "../../../../components/ui/kit";
import { useXp } from "../../../../components/xp";
import { mockApi } from "../../../../lib/mock/api";
import { useApi } from "../../../../lib/mock/use-api";

const SKILLS = ["Reading", "Listening", "Writing", "Mix"] as const;
type SkillName = (typeof SKILLS)[number];

export function FocusView({ id }: { id: string }) {
  const { data: entry, error } = useApi(() => mockApi.libraryEntry(id), id);
  const { data: focus } = useApi(mockApi.focus);
  const { award } = useXp();
  const [skill, setSkill] = useState<SkillName>("Mix");
  const [cue, setCue] = useState<"show" | "hide">("show");
  const [rounds, setRounds] = useState(5);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  const use = entry?.meanings.find(m => m.id === id) ?? entry?.meanings[0];
  const other = entry?.meanings.find(m => m.id !== use?.id);
  const meter = (skillName: string) => use?.meters.find(m => m.skill === skillName);
  const pct = (p: number | null) => p ?? 0;

  const check = () => { setDone(true); award(60); };

  return <>
    <PageHead eyebrow={<>Library › {entry?.h ?? "…"} › {use ? `${use.py} · ${use.m}` : "…"}</>} title="Practice this use."><Link className="btn sm" href={`/library/${id}`}>Back to {entry?.h ?? "entry"}</Link></PageHead>
    {error && <LoadError error={error} />}
    {!entry || !use || !focus ? !error && <Loading what="this use" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        {!running ? <section className="card" style={{ padding: 26, gap: 18 }}>
          <div className="row" style={{ flexWrap: "nowrap", gap: 16 }}><span className="sticker" style={{ width: 80, height: 80, fontSize: 46, background: "#FFC531" }} lang="zh-Hans">{entry.h}</span><div className="stack" style={{ gap: 2 }}><span className="py" style={{ fontSize: 20 }}>{use.py}</span><b className="h2">{use.m} · {use.role}</b>{other && <span className="small muted">Not {other.py} “{other.m.split(",")[0]}”: every round is checked to really use this meaning.</span>}</div></div>
          <div className="stack" style={{ gap: 8 }}><span className="lbl">Skill</span><Seg label="Skill" options={SKILLS} value={skill} onChange={setSkill} /></div>
          <div className="grid g2" style={{ gap: 16 }}>
            <div className="stack" style={{ gap: 8 }}><span className="lbl">Show {entry.h} in the prompt?</span><Seg label="Cue" options={[["show", `Show it (“Translate using ${entry.h}”)`], ["hide", "Hide it (recall)"]]} value={cue} onChange={setCue} /></div>
            <div className="stack" style={{ gap: 8 }}><span className="lbl">Rounds</span><Seg label="Rounds" options={[3, 5, 8]} value={rounds} onChange={setRounds} /></div>
          </div>
          <div className="stack" style={{ gap: 8 }}><span className="lbl">Your set</span>
            <ul className="list">{focus.sets[skill].map(([t, k], i) => <li key={i}><span className="badge b-info">{i + 1}</span><span className="grow">{t}</span><span className="small muted">{k}</span></li>)}</ul>
          </div>
          <div className="actionbar"><span className="small muted">Graded rounds earn normal XP. Browsing examples stays in Study.</span><button className="btn blue" type="button" onClick={() => { setRunning(true); setDone(false); }}>Start {rounds} rounds →</button></div>
        </section> : <>
          <section className="card" style={{ padding: 28, gap: 18 }}>
            <div className="row between"><div className="row"><span className="badge b-info">English → Mandarin</span><span className="badge b-warn">Focus · {entry.h} {use.py}</span></div><span className="small muted">Round 1 of {rounds}</span></div>
            {cue === "show" && <span className="chip" style={{ alignSelf: "flex-start", background: "#FFF7DB" }}>Translate using <span className="hz" style={{ fontSize: 20 }}>{entry.h}</span></span>}
            <p className="h2" style={{ fontSize: 30 }}>{focus.prompt}</p>
            {!done ? <>
              <label className="field">Your Mandarin<input lang="zh-Hans" defaultValue={focus.draft} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 24 }} /></label>
              <div className="actionbar"><button className="btn ghost" type="button">Don’t know</button><button className="btn blue" type="button" onClick={check}>Check answer</button></div>
            </> : <>
              <div className="grid g2" style={{ gap: 12 }}>
                <div className="ev big ok"><b>Meaning</b><strong>Fully correct · 100</strong><span>{focus.draft}</span></div>
                <div className="ev big ok"><b>Target · {entry.h} {use.py}</b><strong>Shown in your answer</strong><span>You wrote <span className="hz">还书</span> = return a book</span></div>
              </div>
              <XpGain gain={60} why="Writing · 50 × 1.0 + 10 for fully correct" />
              <div className="toast" style={{ background: "#DCE3FF" }}><b>Library updated</b><span className="grow">{entry.h} · {use.py}: Writing result added (with the form shown). 我 明 天 书 got a writing use each.</span></div>
              <div className="actionbar"><button className="btn sm" type="button" onClick={() => setRunning(false)}>Change the set</button><button className="btn yel" type="button">Next: hear a message about returning →</button></div>
            </>}
          </section>
          <section className="card" style={{ padding: 20, gap: 10, background: "#FFF7DB" }}>
            <b>If a round can’t use {entry.h} as “{use.m.split(" ")[0]}”</b>
            <p className="small">A sentence like 我明天还有一本书 (“still have”) is thrown away before you see it. If it fails twice you’ll get “Couldn’t make a round for this meaning. Try another?” instead of a wrong round.</p>
          </section>
        </>}
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <div className="row between"><h2 className="h3">{entry.h} · {use.py} today</h2><span className="xpchip">{use.xp + (done ? 10 : 0)} XP</span></div>
          {(["Reading", "Listening"] as const).map(s => { const m = meter(s); return m && <Meter key={s} label={s} strength={{ p: m.p, estimate: m.estimate, sub: m.head }} />; })}
          {done ? <Meter label="Writing" strength={{ p: 58, estimate: true, sub: "1 answer · with the form shown · estimate" }} />
            : <Meter label="Writing" strength={{ p: meter("Writing")?.p ?? null, estimate: false, sub: meter("Writing")?.p == null ? "No writing answers yet" : `${pct(meter("Writing")!.p)}%` }} />}
          <p className="small muted">Chance you’d get it right today. Striped = estimate, dashed = not measured yet.</p>
        </section>
        {other && <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Other meanings of {entry.h}</h2>
          <ul className="list"><li><span className="hz" style={{ fontSize: 22, fontWeight: 700 }}>{entry.h}</span><span className="py">{other.py}</span><span className="grow">{other.m}</span><span className="badge b-ok">{focus.other.pct}%</span></li></ul>
          <span className="small muted">Practising {use.py} never counts toward {other.py}.</span>
        </section>}
      </aside>
    </div>}
    <Companion {...ctx("Practice this use", `${entry?.h ?? ""} · ${use?.py ?? ""} · set of ${rounds} · answer hidden`, "Opened from the library", "Library · Past answers · XP", "Give me a tip for 还 huán vs hái", "How do I tell huán from hái? | Why is listening only an estimate? | Make the set harder")} />
  </>;
}
