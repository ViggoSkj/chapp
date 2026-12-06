"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead, Seg } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import { useApi } from "../../lib/mock/use-api";

const SKILLS = [["all", "All"], ["r", "Reading"], ["l", "Listening"], ["w", "Writing"], ["g", "Grammar"]] as const;
type SkillFilter = (typeof SKILLS)[number][0];

export default function ExercisesPage() {
  const { data, error } = useApi(mockApi.exercises);
  const [f, setF] = useState<SkillFilter>("all");
  const list = data?.filter(e => f === "all" || e.skills.includes(f)) ?? [];

  return <>
    <PageHead eyebrow="Exercises · pick one, or let Daily practice mix them" title="Eight ways to practise."><Link className="btn sm" href="/library">Focus on a library use…</Link></PageHead>
    {error && <LoadError error={error} />}
    {!data ? !error && <Loading what="the exercises" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        <section className="card" style={{ padding: "18px 22px", gap: 10 }}>
          <div className="row between"><Seg label="Skill" options={SKILLS} value={f} onChange={setF} /><span className="small muted">Showing {list.length} of {data.length}</span></div>
        </section>
        <div className="grid g2" style={{ gap: 18 }}>{list.map(e => <section key={e.n} className="card" style={{ padding: 22, gap: 12, background: e.suggested ? "#FFFDF4" : "#fff" }}>
          <div className="row between"><div className="row" style={{ gap: 10 }}><span className="sticker" style={{ width: 48, height: 48, fontSize: 20, fontFamily: "Rubik", background: e.color }}>{e.n}</span><h2 className="h3" style={{ fontSize: 19 }}>{e.title}</h2></div>{e.isNew && <span className="badge b-warn">New</span>}</div>
          <p className="small">{e.description}</p>
          <div className="row" style={{ gap: 6 }}>{e.variants.map(v => <span key={v} className="badge b-new">{v}</span>)}</div>
          <div className="actionbar"><span className="small"><b>{e.track}</b> · {e.xp}</span><Link className={e.suggested ? "btn sm blue" : "btn sm"} href={e.href}>Start</Link></div>
        </section>)}</div>
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12, background: "#FFF7DB" }}>
          <h2 className="h3">Start with these</h2>
          <p className="small">Your recent answers miss small details (time, place, negation) and order of events. These three aim right at that.</p>
          <ul className="list"><li><span className="grow">Spot the difference</span><span className="badge b-bad">6 misses</span></li><li><span className="grow">Rewrite a sentence</span><span className="badge b-warn">4 to repair</span></li><li><span className="grow">Put events in order</span><span className="badge b-info">new</span></li></ul>
        </section>
        <section className="card" style={{ padding: 20, gap: 10 }}>
          <h2 className="h3">Where the old modes went</h2>
          <ul className="tl">
            <li><i className="inf" /><div><b>Sentences, Translate, Listening</b> → 1 · Translate a sentence</div></li>
            <li><i className="inf" /><div><b>Grammar choices</b> → 5 · Choose the correct form</div></li>
            <li><i className="inf" /><div><b>Reading / listening games</b> → 3, 4 and 8, checked on the server</div></li>
            <li><i className="inf" /><div><b>Revisit, shuffle, failed queue</b> → Review inbox</div></li>
            <li><i className="none" /><div><b>Study workspace</b> stays as it is, no XP</div></li>
          </ul>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Exercises", "8 exercises · your gaps", "Opened the exercise menu", "Past answers · Progress · Library", "Which exercise fits 10 minutes?", "Which exercise fits 10 minutes? | Why start with Spot the difference? | Which one trains my listening most?")} />
  </>;
}
