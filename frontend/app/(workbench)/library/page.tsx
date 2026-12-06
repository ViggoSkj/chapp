"use client";

import Link from "next/link";
import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { ChipToggle, LoadError, Loading, Meter, PageHead, Seg, cx, strengthClass, useToggleList } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import type { LibraryEntry } from "../../lib/mock/types";
import { useApi } from "../../lib/mock/use-api";

const GAPS = [["all", "All"], ["weak", "Under 50%"], ["nowrite", "Writing not measured"], ["ear", "Read, not heard"]] as const;
type Gap = (typeof GAPS)[number][0];
const LIST_MAX = 8;

const weakest = (e: LibraryEntry) => {
  if (e.unresolved) return 999;
  const ps = [e.R.p, e.L.p, e.W.p].filter((p): p is number => p != null);
  return ps.length ? Math.min(...ps) : 50;
};
const href = (e: LibraryEntry) => (e.entryId ? `/library/${e.id}` : "#");

export default function LibraryPage() {
  const { data, error } = useApi(mockApi.library);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [gap, setGap] = useState<Gap>("all");
  const [roles, toggleRole, setRoles] = useToggleList<string>();
  const [groups, toggleGroup, setGroups] = useToggleList<string>();
  const [view, setView] = useState<"list" | "grid">("list");
  const [all, setAll] = useState(false);

  const query = q.trim().toLowerCase();
  const gapOk = (e: LibraryEntry) => gap === "all" ? true : e.unresolved ? false
    : gap === "weak" ? [e.R, e.L, e.W].some(x => x.p != null && x.p < 50)
    : gap === "nowrite" ? e.W.p == null
    : e.R.p != null && e.R.p >= 50 && e.L.p == null;
  const hit = (data?.entries ?? [])
    .filter(e => (!query || `${e.h} ${e.py} ${e.m}`.toLowerCase().includes(query)) && gapOk(e) && (!roles.length || roles.includes(e.role)) && (!groups.length || groups.some(g => e.groups.includes(g))))
    .sort((a, b) => weakest(a) - weakest(b));
  const countTxt = hit.length === 1 ? "1 use" : `${hit.length} uses`;
  const relax: { t: string; drop: () => void }[] = [
    ...(query ? [{ t: q, drop: () => setQ("") }] : []),
    ...(gap !== "all" ? [{ t: GAPS.find(x => x[0] === gap)![1], drop: () => setGap("all") }] : []),
    ...roles.map(r => ({ t: r, drop: () => setRoles(roles.filter(x => x !== r)) })),
    ...groups.map(g => ({ t: g, drop: () => setGroups(groups.filter(x => x !== g)) })),
  ];

  return <>
    <PageHead eyebrow="Character library · Anki + your own additions" title="Everything you’ve met."><button className="btn sm" type="button">Refresh from Anki</button><button className="btn sm yel" type="button" onClick={() => setAdding(a => !a)}>{adding ? "Close" : "Add to library"}</button></PageHead>
    {error && <LoadError error={error} />}
    {!data ? !error && <Loading what="your library" /> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        {adding && <section className="card" style={{ padding: 22, gap: 16, background: "#FFF7DB" }}>
          <div className="row between"><h2 className="h3">Add to library</h2><span className="small muted">Only the form is required</span></div>
          <div className="grid g2" style={{ gap: 14 }}>
            <label className="field">Form<input lang="zh-Hans" placeholder="e.g. 还" style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif" }} /></label>
            <label className="field">Reading <span className="muted" style={{ fontWeight: 500 }}>(optional)</span><input placeholder="e.g. huán" /></label>
            <label className="field">Meaning <span className="muted" style={{ fontWeight: 500 }}>(optional)</span><input placeholder="e.g. return something" /></label>
            <label className="field">Groups <span className="muted" style={{ fontWeight: 500 }}>(optional)</span><input placeholder="e.g. travel, this week" /></label>
          </div>
          <label className="field">Example sentence <span className="muted" style={{ fontWeight: 500 }}>(optional)</span><input lang="zh-Hans" placeholder="e.g. 我明天去还书。" style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif" }} /></label>
          <div className="stack" style={{ gap: 8 }}>
            <b className="small">Already in your library for 还 — is it one of these?</b>
            <ul className="list">{data.entries.filter(e => e.h === "还").map(e => <li key={e.id}><span className="hz" style={{ fontSize: 22, fontWeight: 700 }}>{e.h}</span><span className="py">{e.py}</span><span className="grow">{e.m} · {e.role}</span><button className="btn sm" type="button">Same meaning</button></li>)}</ul>
          </div>
          <div className="actionbar"><span className="small muted">A later Anki match joins this entry and keeps your tags and history.</span><div className="row"><button className="btn sm ghost" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="btn sm blue" type="button">Add as a new meaning</button></div></div>
        </section>}
        <section className="card" style={{ padding: 22, gap: 16 }}>
          <label className="field">Search characters, words and patterns<input lang="zh-Hans" placeholder="还 · huán · return · 一边…一边…" value={q} onChange={e => setQ(e.target.value)} style={{ fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 20 }} /></label>
          <div className="stack" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 8 }}><span className="lbl" style={{ minWidth: 96 }}>Skill history</span><Seg label="Skill history" options={GAPS} value={gap} onChange={setGap} /></div>
            <div className="row" style={{ gap: 8 }}><span className="lbl" style={{ minWidth: 96 }}>Role</span>{data.meta.roles.map(r => <ChipToggle key={r} on={roles.includes(r)} onClick={() => toggleRole(r)}>{r}</ChipToggle>)}</div>
            <div className="row" style={{ gap: 8 }}><span className="lbl" style={{ minWidth: 96 }}>Groups</span>{data.meta.groups.map(g => <ChipToggle key={g} on={groups.includes(g)} onClick={() => toggleGroup(g)}>{g}</ChipToggle>)}<button className="chipbtn" type="button" style={{ borderStyle: "dashed" }}>+ New group</button></div>
          </div>
        </section>
        <div className="row between"><div className="row" style={{ gap: 14 }}><b>{countTxt}</b><span className="small muted">Sorted by: weakest skill first</span></div><Seg label="View" options={[["list", "List"], ["grid", "Grid"]]} value={view} onChange={setView} /></div>
        {hit.length > 0 && view === "grid" && <>
          <div className="row small" style={{ gap: "6px 16px", fontWeight: 600 }}><span><b>R</b> reading · <b>L</b> listening · <b>W</b> writing · bar = chance you’d get it right today</span>
            {[["band-hi", 85, "measured"], ["band-mid band-est", 60, "estimate"], ["band-nm", 0, "not measured"]].map(([cls, w, t]) => <span key={t} className={`row ${cls}`} style={{ gap: 6, flexWrap: "nowrap" }}><span className="mbar" style={{ width: 44, height: 8, borderWidth: 1.5 }}><i style={{ width: `${w}%` }} /></span>{t}</span>)}
          </div>
          <div className="libgrid">{hit.map(e => <Link key={e.id} className={cx("tile", e.unresolved && "unres", e.id === "huan" && "open")} href={href(e)} aria-label={e.unresolved ? `${e.h}, meaning not chosen yet` : `${e.h} ${e.py}, ${e.m}. ${e.xp} XP earned.`}>
            <span className="tpy">{e.py}</span><b className={e.h.length > 2 ? "tg long" : "tg"} lang="zh-Hans">{e.h}</b><span className="tm">{e.m}</span>
            {!e.unresolved ? <>
              <span className="skb" aria-hidden="true">{([["R", e.R], ["L", e.L], ["W", e.W]] as const).map(([k, s]) => <span key={k} className={strengthClass(s)}>{k}<span className="mbar"><i style={{ width: `${s.p ?? 0}%` }} /></span></span>)}</span>
              <span className={e.xp ? "txp" : "txp zero"}>{e.xp} XP</span>
            </> : <span className="badge b-warn" style={{ marginTop: 6, fontSize: 11, padding: "1px 8px" }}>Pick meaning</span>}
          </Link>)}</div>
        </>}
        {hit.length > 0 && view === "list" && <>
          <div className="libhead" aria-hidden="true"><span>Entry</span><span>Reading</span><span>Listening</span><span>Writing</span><span>XP earned</span></div>
          <div className="stack" style={{ gap: 12 }}>{(all ? hit : hit.slice(0, LIST_MAX)).map(e => <div key={e.id} className={e.id === "huan" ? "librow open" : "librow"}>
            <div className={e.h.length > 2 ? "who long" : "who"}><span className={e.h.length > 1 ? "sticker wide" : "sticker"} lang="zh-Hans">{e.h}</span><div className="stack" style={{ gap: 2, minWidth: 0 }}><div className="row" style={{ gap: 8 }}><span className="py">{e.py}</span><span className="badge b-new" style={{ fontSize: 12, padding: "1px 8px" }}>{e.role}</span></div><b style={{ fontSize: 15 }}>{e.m}</b><span className="small muted">{e.source}{e.groups.length ? ` · ${e.groups.join(", ")}` : ""}</span></div></div>
            {!e.unresolved ? <div className="evs"><Meter label="Reading" strength={e.R} /><Meter label="Listening" strength={e.L} /><Meter label="Writing" strength={e.W} /></div>
              : <div className="unres"><span className="grow">Anki has two readings. It stays searchable and gets its own history once you pick one.</span><button className="btn sm" type="button">Pick a meaning</button></div>}
            <div className="act"><span className={e.xp ? "xpchip" : "xpchip zero"} aria-label={`${e.xp} XP earned from rounds that tested this meaning`}>{e.unresolved ? "—" : `${e.xp} XP`}</span><Link className="btn sm" href={href(e)} aria-label={`Open ${e.h} ${e.py}`}>Open</Link></div>
          </div>)}</div>
          {!all && hit.length > LIST_MAX && <div className="row center"><button className="btn sm" type="button" onClick={() => setAll(true)}>Show all {hit.length}</button></div>}
        </>}
        {hit.length === 0 && <section className="card flat" style={{ padding: 22, gap: 12, borderStyle: "dashed" }}>
          <b>No uses match all of these filters.</b>
          <p className="small">Drop one to widen the search:</p>
          <div className="row" style={{ gap: 8 }}>{relax.map(x => <button key={x.t} className="chipbtn" type="button" onClick={x.drop}>Remove “{x.t}”</button>)}</div>
        </section>}
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">How strong is it?</h2>
          <p className="small">Each bar is Chapp’s estimate of how likely you’d get this meaning right <b style={{ color: "#1B1F3B" }}>today</b> in that skill. Unaided correct answers on different days push it up. It slowly fades while you don’t practise it.</p>
          <div className="stack" style={{ gap: 8 }}>
            <Meter label="Measured" strength={{ p: 84, estimate: false, sub: "Several graded answers" }} />
            <Meter label="Estimate" strength={{ p: 62, estimate: true, sub: "Starting credit or one answer so far" }} />
            <Meter label="Weak" strength={{ p: 31, estimate: false, sub: "Missed recently · comes back soon" }} />
            <Meter label="Not measured" strength={{ p: null, estimate: false, sub: "Seen or heard, never tested" }} />
          </div>
          <div className="row" style={{ gap: 10, flexWrap: "nowrap", alignItems: "flex-start" }}><span className="xpchip">130 XP</span><span className="small muted">XP from graded rounds that tested this meaning. Each round pays once, so other words in the sentence get none of it.</span></div>
        </section>
        <section className="card" style={{ padding: 20, gap: 12, background: "#DCE3FF" }}>
          <div className="row between"><h2 className="h3">Past exercises imported</h2><span className="badge b-ok">Done</span></div>
          <p className="small" style={{ color: "#1B1F3B" }}>Every exercise you scored 90% or more gave each character in it one credit for that skill. Old successes keep their date.</p>
          <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 1fr) auto", gap: "6px 12px" }}><dt>Exercises used</dt><dd><b>{data.meta.import.exercises}</b></dd><dt>Characters credited</dt><dd><b>{data.meta.import.characters}</b></dd><dt>Finished</dt><dd><b>{data.meta.import.finished}</b></dd></dl>
        </section>
        <section className="row" aria-label="Anki sync" style={{ gap: 10, flexWrap: "nowrap", padding: "10px 14px", border: "2px solid #1B1F3B", borderRadius: 14, background: "#fff", fontSize: 13, lineHeight: 1.35 }}>
          <span className="badge b-new">Anki</span><span style={{ minWidth: 0 }}>Synced <b>{data.meta.anki.synced}</b> · <b>{data.meta.anki.added}</b> new · reviewed cards only</span>
        </section>
      </aside>
    </div>}
    <Companion {...ctx("Library", `your filters · ${countTxt}`, "Searched the library · Switched views", "Library · Past answers · Reviews · XP", "Which verbs have I only heard?", "Which verbs have I only heard? | What’s my weakest skill? | Where did my XP come from this week?")} />
  </>;
}
