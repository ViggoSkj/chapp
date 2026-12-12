"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { useAccount } from "../account";
import { Meter, strengthClass } from "../ui/kit";
import { AddForm, EditForm, SKILLS, XpChip, entryHref, hanFont, loadLibraryUses, skill, strength, tracksText, xpTracksText, type LibraryResults, type LibraryUse, type SkillSummary } from "./library";

const isHan = (c: string) => /\p{Script=Han}/u.test(c);
const dayText = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/** The counts behind one skill bar, in the learner's words. Zero counts are left out. */
function counts(s: SkillSummary | undefined): [string, number][] {
  if (!s) return [];
  const rows: [string, number][] = [
    ["Seen or heard", s.encounters], ["Used in your answers", s.produced], ["Right", s.demonstrated],
    ["Partly right", s.partial], ["Right with help", s.assisted], ["Missed", s.missed],
    ["Exercises that showed familiarity", s.inferred], ["Marked as difficult by you", s.reported],
  ];
  return rows.filter(([, n]) => n > 0);
}

function SkillCard({ use, name, label }: { use: LibraryUse; name: SkillSummary["skill"]; label: string }) {
  const s = skill(use, name);
  const rows = counts(s);
  return <div className="stack" style={{ gap: 10 }}>
    <Meter big label={label} strength={strength(s)} />
    {rows.length > 0
      ? <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 1fr) auto", gap: "4px 12px", padding: "0 4px" }}>
        {rows.map(([t, n]) => <div key={t} style={{ display: "contents" }}><dt>{t}</dt><dd><b>{n}</b></dd></div>)}
      </dl>
      : <span className="small muted" style={{ padding: "0 4px" }}>Nothing recorded for {label.toLowerCase()} yet.</span>}
    {s?.last_practice_day && <span className="small muted" style={{ padding: "0 4px" }}>Last practised {dayText(s.last_practice_day)}</span>}
  </div>;
}

/** One character's accumulated XP, from `/xp/characters`. */
type CharacterXp = { character: string; xp: number; focused: number; tracks: { track: string; xp: number }[] };

/**
 * The XP each character in this entry has collected. A round that tested a meaning gives its characters the round's
 * full XP; every other character in the sentence gets a small share.
 */
function CharacterXpCard({ form }: { form: string }) {
  const [result, setResult] = useState<{ form: string; rows: CharacterXp[] | null } | null>(null);
  useEffect(() => {
    let active = true;
    api<CharacterXp[]>(`/xp/characters?forms=${encodeURIComponent(form)}`).then(
      rows => { if (active) setResult({ form, rows }); },
      () => { if (active) setResult({ form, rows: null }); },
    );
    return () => { active = false; };
  }, [form]);
  const rows = result?.form === form ? result.rows : null;
  if (!rows?.length) return null;
  const many = rows.length > 1;
  return <section className="card" style={{ padding: 20, gap: 12 }} aria-labelledby="character-xp">
    <h2 id="character-xp" className="h3">{many ? "XP per character" : "Character XP"}</h2>
    <ul className="list" style={{ gap: 10 }}>
      {rows.map(row => {
        const tracks = tracksText(row.tracks);
        const shared = row.xp - row.focused;
        return <li key={row.character} className="row" style={{ gap: 12, alignItems: "flex-start", flexWrap: "nowrap" }}>
          {many ? <Link className="chipbtn" lang="zh-Hans" href={entryHref(row.character)} style={hanFont}>{row.character}</Link>
            : <span className="chipbtn" lang="zh-Hans" style={hanFont}>{row.character}</span>}
          <span className="stack grow" style={{ gap: 2 }}>
            <span className={row.xp ? "xpchip" : "xpchip zero"} style={{ alignSelf: "flex-start" }}>{row.xp} XP</span>
            {row.xp > 0 && <span className="small muted">
              {row.focused > 0 && <>{row.focused} from rounds that tested it</>}
              {row.focused > 0 && shared > 0 && " · "}
              {shared > 0 && <>{shared} from exercises it was in</>}
            </span>}
            {tracks && <span className="small muted">{tracks}</span>}
          </span>
        </li>;
      })}
    </ul>
    <p className="small muted">A character gets a round’s full XP when that round tests a meaning it belongs to, and a tenth when it’s only in the sentence. Every exercise that uses it gives at least 1 XP, even a missed one.</p>
  </section>;
}

function UseTab({ use, on, onPick }: { use: LibraryUse; on: boolean; onPick: () => void }) {
  return <button className={on ? "usetab on" : "usetab"} type="button" onClick={onPick} aria-pressed={on}>
    <span className="row between" style={{ gap: 8, width: "100%" }}>
      <span className="row" style={{ gap: 8 }}>
        <span className="py" style={{ fontSize: 18 }}>{use.reading ?? "—"}</span>
        {use.roles.map(r => <span key={r} className="badge b-new" style={{ fontSize: 12, padding: "1px 8px", color: "#1B1F3B" }}>{r}</span>)}
      </span>
      <XpChip use={use} />
    </span>
    <b style={{ fontSize: 18 }}>{use.meaning ?? "Meaning not chosen yet"}</b>
    {!use.unidentified && <span className="tabbars" role="img" aria-label={SKILLS.map(([k, l]) => { const p = strength(skill(use, k)).p; return `${l}: ${p == null ? "not measured" : `${p}%`}`; }).join("; ")}>
      {SKILLS.map(([k, , short]) => { const st = strength(skill(use, k)); return <span key={k} className={strengthClass(st)}><span>{short} {st.p == null ? "—" : `${st.p}%`}</span><span className="mbar"><i style={{ width: `${st.p ?? 0}%` }} /></span></span>; })}
    </span>}
  </button>;
}

export function CharacterPage({ form, initialUse }: { form: string; initialUse?: string }) {
  const { state, refresh: refreshAccount } = useAccount();
  const [results, setResults] = useState<LibraryResults | null>(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string | undefined>(initialUse);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);

  // Search returns this entry's meanings and the words that contain it.
  const load = useCallback(() => loadLibraryUses(form).then(
    result => { setResults(result); setError(""); },
    (failure: unknown) => setError(failure instanceof Error ? failure.message : "This entry couldn’t load."),
  ), [form]);
  useEffect(() => { if (state === "signed-in" && form) void load(); }, [state, form, load]);

  const hits = results?.uses;
  const familiarity = results?.familiarity.get(form);
  const uses = useMemo(() => (hits ?? []).filter(u => u.form === form), [hits, form]);
  const alsoIn = useMemo(() => [...new Set((hits ?? []).filter(u => u.form !== form && u.form.includes(form)).map(u => u.form))], [hits, form]);
  const parts = useMemo(() => (form.length > 1 ? [...new Set(Array.from(form).filter(isHan))] : []), [form]);
  const cur = uses.find(u => u.id === picked) ?? uses[0];

  const saved = (use: LibraryUse) => {
    setResults(current => {
      const list = current?.uses ?? [];
      const uses = list.some(u => u.id === use.id) ? list.map(u => u.id === use.id ? use : u) : [use, ...list];
      return { uses, familiarity: current?.familiarity ?? new Map() };
    });
    if (use.form === form) setPicked(use.id);
    setEditing(false);
  };

  const back = <Link className="eyebrow" href="/library" style={{ textDecoration: "none" }}>← Library</Link>;
  if (!form) return <section className="card" style={{ padding: 28, gap: 12 }}>{back}<h1 className="h2">No entry chosen</h1></section>;

  const head = <div className="head">
    <div className="row" style={{ gap: 20, flexWrap: "nowrap" }}>
      <span className={form.length > 1 ? "sticker wide" : "sticker"} lang="zh-Hans" style={{ minWidth: 104, height: 104, fontSize: form.length > 2 ? 36 : form.length > 1 ? 48 : 64, background: "#FFC531", borderRadius: 26, padding: form.length > 1 ? "0 18px" : undefined, ...hanFont }}>{form}</span>
      <div className="stack" style={{ gap: 4 }}>
        {back}
        <h1 className="title" style={{ fontSize: 38 }} lang="zh-Hans">{form}{uses.length > 0 && <span className="muted" lang="en" style={{ fontSize: 20, fontWeight: 600, marginLeft: 10 }}>· {uses.length === 1 ? "1 meaning" : `${uses.length} meanings`}</span>}</h1>
        <span className="small muted">Each meaning keeps its own history.
          {parts.length > 0 && <> Made of {parts.map((c, i) => <span key={c}>{i > 0 && " · "}<Link className="hz" lang="zh-Hans" href={entryHref(c)}>{c}</Link></span>)}.</>}
          {alsoIn.length > 0 && <> Also in {alsoIn.slice(0, 8).map((w, i) => <span key={w}>{i > 0 && " · "}<Link className="hz" lang="zh-Hans" href={entryHref(w)}>{w}</Link></span>)}{alsoIn.length > 8 && ` and ${alsoIn.length - 8} more`}.</>}
        </span>
      </div>
    </div>
    {state === "signed-in" && hits && <div className="row"><button className="btn sm yel" type="button" onClick={() => setAdding(a => !a)}>{adding ? "Close" : uses.length ? "Add another meaning" : "Add to library"}</button></div>}
  </div>;

  if (state !== "signed-in") return <>
    {head}
    <section className="card" style={{ padding: 28, gap: 12 }}>
      {state === "loading" ? <p className="status" role="status">Checking your account…</p>
        : state === "unavailable" ? <><p role="alert">Your account couldn’t be checked.</p><button className="btn" style={{ alignSelf: "flex-start" }} type="button" onClick={() => void refreshAccount()}>Try again</button></>
          : state === "unlinked" ? <><h2 className="h2">Link your learner account</h2><p>Your login needs a learner account before your library is available.</p><Link className="btn" style={{ alignSelf: "flex-start" }} href="/connections">Account details</Link></>
            : <><h2 className="h2">Sign in to see this entry</h2><p>Each meaning shows what your answers have shown in reading, listening and writing.</p><Link className="btn yel" style={{ alignSelf: "flex-start" }} href="/login">Sign in</Link></>}
    </section>
  </>;

  return <>
    {head}
    {error && <div className="toast" role="alert" style={{ background: "#FFD2DE" }}><b>Couldn’t load this entry.</b><span className="grow">{error}</span><button className="btn sm" type="button" onClick={() => void load()}>Try again</button></div>}
    {!hits ? !error && <section className="card" style={{ padding: 28 }} aria-busy="true"><p className="small muted">Loading {form}…</p></section> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        {familiarity && <section className="card flat" aria-labelledby="character-practice" style={{ padding: 20, gap: 12 }}>
          <h2 id="character-practice" className="h3">Character practice</h2>
          <p className="small">Exercises with <span lang="zh-Hans">{form}</span> that you scored at least 90% on.</p>
          <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 1fr) auto", gap: "6px 12px" }}>
            {SKILLS.map(([key, label]) => <div key={key} style={{ display: "contents" }}>
              <dt>{label}</dt><dd><b>{skill(familiarity, key)?.inferred ?? 0}</b></dd>
            </div>)}
          </dl>
        </section>}
        {adding && <AddForm uses={hits} presetForm={form} title={uses.length ? `Add another meaning of ${form}` : `Add ${form} to your library`} onSaved={use => { saved(use); setAdding(false); }} onClose={() => setAdding(false)} />}
        {uses.length === 0 && !adding && <section className="card flat" style={{ padding: 22, gap: 12, borderStyle: "dashed" }}>
          <b>{familiarity ? "No saved meaning yet." : <><span lang="zh-Hans" className="hz">{form}</span> isn’t in your library yet.</>}</b>
          <p className="small">It appears here once a reviewed Anki card has it, or when you add it yourself.</p>
          <div className="row" style={{ gap: 8 }}><button className="btn sm yel" type="button" onClick={() => setAdding(true)}>Add to library</button><Link className="btn sm" href="/library">Back to the library</Link></div>
        </section>}
        {uses.length > 0 && cur && <>
          {uses.length > 1 && <div className="row" style={{ gap: 14, alignItems: "stretch" }} role="group" aria-label="Choose a meaning">
            {uses.map(u => <UseTab key={u.id} use={u} on={u.id === cur.id} onPick={() => { setPicked(u.id); setEditing(false); }} />)}
          </div>}
          <section className="card" style={{ padding: 24, gap: 16 }} aria-label={`${form} ${cur.reading ?? ""} ${cur.meaning ?? ""}`}>
            <div className="row between">
              <h2 className="h2"><span lang="zh-Hans" className="hz">{form}</span>{cur.reading && <> · {cur.reading}</>} · {cur.meaning ?? <span className="muted">meaning not chosen yet</span>}</h2>
              <div className="row" style={{ gap: 8 }}>
                {cur.roles.map(r => <span key={r} className="badge b-new">{r}</span>)}
                {cur.groups.map(g => <span key={g} className="badge b-info">{g}</span>)}
                {!editing && <button className="btn sm" type="button" onClick={() => setEditing(true)}>{cur.unidentified ? "Pick a meaning" : "Edit"}</button>}
              </div>
            </div>
            {cur.xp != null && !cur.unidentified && <div className="row" style={{ gap: "8px 14px" }}>
              <XpChip use={cur} style={{ fontSize: 15, minHeight: 34 }} />
              <span className="small muted">{cur.xp ? `From graded rounds with this meaning${xpTracksText(cur) ? `: ${xpTracksText(cur)}` : ""}.` : "No XP yet. Graded rounds with this meaning in the sentence earn it."}</span>
            </div>}
            {editing && <EditForm card use={cur} onSaved={saved} onCancel={() => setEditing(false)} />}
            {cur.unidentified
              ? <p className="small">Anki has <span lang="zh-Hans" className="hz">{form}</span> without a reading or meaning. Name the meaning and it gets its own history.</p>
              : <div className="grid g3" style={{ gap: 14 }}>{SKILLS.map(([k, label]) => <SkillCard key={k} use={cur} name={k} label={label} />)}</div>}
            <p className="small muted">Each bar is the share of graded answers you got right in that skill. A partial answer counts half; one you needed help with doesn’t count as right.</p>
          </section>
          {cur.practisable && !cur.unidentified && cur.kind !== "pattern" && <section className="card flat" style={{ padding: 20, gap: 12 }}>
            <h2 className="h3">Practice this use</h2>
            <div className="row" style={{ gap: 8 }}>
              {SKILLS.map(([name, label]) => <Link key={name} className="btn sm" href={`/translate?focus=${encodeURIComponent(cur.id)}&skill=${name}`}>{label}</Link>)}
            </div>
          </section>}
          <section className="card flat" style={{ padding: 20, gap: 10 }}>
            <h2 className="h3">Where this meaning comes from</h2>
            <ul className="list">
              {cur.anki_linked && <li><span className="badge b-new">Anki</span><span className="grow">{cur.anki_eligible ? "In your reviewed Anki cards" : "No longer in your reviewed Anki cards. Its history here is kept."}</span></li>}
              {cur.manual && <li><span className="badge b-new">You</span><span className="grow">Added by you</span></li>}
              {!cur.practisable && !cur.unidentified && <li><span className="badge b-warn">Not in practice</span><span className="grow">Practice doesn’t pick this meaning right now.</span></li>}
            </ul>
          </section>
        </>}
      </div>
      <aside className="rail">
        {[...form].some(isHan) && <CharacterXpCard form={form} />}
        {(parts.length > 0 || alsoIn.length > 0) && <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Related entries</h2>
          {parts.length > 0 && <div className="stack" style={{ gap: 6 }}><span className="lbl">Characters in it</span>
            <div className="row" style={{ gap: 8 }}>{parts.map(c => <Link key={c} className="chipbtn" lang="zh-Hans" href={entryHref(c)} style={hanFont}>{c}</Link>)}</div></div>}
          {alsoIn.length > 0 && <div className="stack" style={{ gap: 6 }}><span className="lbl">Words with it</span>
            <div className="row" style={{ gap: 8 }}>{alsoIn.map(w => <Link key={w} className="chipbtn" lang="zh-Hans" href={entryHref(w)} style={hanFont}>{w}</Link>)}</div></div>}
        </section>}
      </aside>
    </div>}
  </>;
}
