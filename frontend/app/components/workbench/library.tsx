"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "../../lib/api";
import type { Strength } from "../../lib/mock/types";
import { useAccount } from "../account";
import { ChipToggle, Meter, PageHead, Seg, cx, strengthClass, useToggleList } from "../ui/kit";

/** One skill summary from GET /library (backend LibrarySkillResponse). */
export type SkillSummary = {
  skill: "reading" | "listening" | "writing"; tested: boolean;
  encounters: number; produced: number; demonstrated: number; missed: number;
  partial: number; assisted: number; inferred: number; reported: number;
  last_practice_day: string | null;
};

/** One library use (backend LibraryUseResponse). */
export type LibraryUse = {
  id: string; form: string; reading: string | null; meaning: string | null;
  kind: "character" | "word" | "pattern"; roles: string[]; groups: string[];
  anki_linked: boolean; anki_eligible: boolean; manual: boolean;
  practisable: boolean; unidentified: boolean; character_history?: boolean; skills: SkillSummary[];
  /** XP accumulated by this use: a round's full XP when it was tested, a share when it was in the sentence; null when unavailable. */
  xp?: number | null; xp_tracks?: { track: string; xp: number }[] | null;
};

export type LibraryResults = {
  uses: LibraryUse[];
  familiarity: ReadonlyMap<string, LibraryUse>;
};

export const SKILLS = [["reading", "Reading", "R"], ["listening", "Listening", "L"], ["writing", "Writing", "W"]] as const;
const GAPS = [["all", "All"], ["familiar", "From practice"], ["untested", "Never tested"], ["weak", "Under 50%"], ["nowrite", "Writing not tested"], ["ear", "Read, not heard"]] as const;
type Gap = (typeof GAPS)[number][0];
const PAGE = 200;
const MAX_PAGES = 25;
const LIST_MAX = 30;
export const hanFont: React.CSSProperties = { fontFamily: "'Noto Sans SC', Rubik, sans-serif" };

export function skill(use: LibraryUse | undefined, name: SkillSummary["skill"]) {
  return use?.skills.find(s => s.skill === name);
}

/**
 * The backend keeps graded-answer counts, not an FSRS recall estimate yet, so
 * the bar is the share of graded answers that were right (partial counts half)
 * and always shows as an estimate (striped). Untested skills are "not measured".
 */
export function strength(s: SkillSummary | undefined): Strength {
  if (!s || !s.tested) {
    if (s?.inferred) {
      return { p: null, estimate: false, sub: `Familiarity from ${s.inferred} graded ${s.inferred === 1 ? "exercise" : "exercises"}` };
    }
    const seen = (s?.encounters ?? 0) + (s?.produced ?? 0);
    return { p: null, estimate: false, sub: seen ? `Seen ${seen}× · never tested` : "Not tested yet" };
  }
  const graded = s.demonstrated + s.missed + s.partial + s.assisted;
  const p = Math.round((s.demonstrated + s.partial / 2) / graded * 100);
  return { p, estimate: true, sub: `${graded} graded ${graded === 1 ? "answer" : "answers"}${s.missed ? ` · ${s.missed} missed` : ""}` };
}

function weakest(use: LibraryUse) {
  if (use.unidentified) return 999;
  const ps = SKILLS.map(([k]) => strength(skill(use, k)).p).filter((p): p is number => p != null);
  return ps.length ? Math.min(...ps) : 50;
}

function gapOk(use: LibraryUse, gap: Gap, familiarity: LibraryResults["familiarity"] | undefined) {
  if (gap === "all") return true;
  if (gap === "familiar") return familiarity?.has(use.form) ?? false;
  if (gap === "ear") {
    const history = familiarity?.get(use.form);
    const read = (strength(skill(use, "reading")).p ?? 0) >= 50 || (skill(history, "reading")?.inferred ?? 0) > 0;
    const heard = skill(use, "listening")?.tested || (skill(history, "listening")?.inferred ?? 0) > 0;
    return read && !heard;
  }
  if (use.unidentified) return false;
  const [r, l, w] = SKILLS.map(([k]) => strength(skill(use, k)));
  if (gap === "untested") return r.p == null && l.p == null && w.p == null;
  if (gap === "weak") return [r, l, w].some(x => x.p != null && x.p < 50);
  return w.p == null;
}

/** The character-level practice count, shown on hover only so the bar stays the one visible measure. */
function practiceDetail(history: LibraryUse | undefined, key: SkillSummary["skill"]) {
  const count = skill(history, key)?.inferred ?? 0;
  return count > 0 ? `Also in ${count} ${count === 1 ? "exercise" : "exercises"} you scored 90%+ on` : undefined;
}

function CompactSkills({ use, history }: { use: LibraryUse; history?: LibraryUse }) {
  return <span className="skb">
    {SKILLS.map(([key, label, short]) => {
      const accuracy = strength(skill(use, key));
      const practice = practiceDetail(history, key);
      const description = [`${label}: ${accuracy.p == null ? "not directly tested" : `${accuracy.p}% right in direct tests`}`, practice].filter(Boolean).join(" · ");

      return <span key={key} role="img" aria-label={description} title={description} className={strengthClass(accuracy)}>
        <span aria-hidden="true">{short}</span>
        <span className="mbar" aria-hidden="true"><i style={{ width: `${accuracy.p ?? 0}%` }} /></span>
      </span>;
    })}
  </span>;
}

function SkillMeters({ use, history }: { use: LibraryUse; history?: LibraryUse }) {
  return <div className="evs">
    {SKILLS.map(([key, label]) => <Meter key={key} label={label} strength={strength(skill(use, key))} detail={practiceDetail(history, key)} />)}
  </div>;
}

const TRACK_NAMES: Record<string, string> = { reading: "Reading", listening: "Listening", writing: "Writing", grammar: "Grammar", revisit: "Revisit" };

/** XP split by track, e.g. "Reading 20 · Revisit 10". */
export const tracksText = (tracks: { track: string; xp: number }[] | null | undefined) => (tracks ?? []).map(t => `${TRACK_NAMES[t.track] ?? t.track} ${t.xp}`).join(" · ");

/** A use's XP split by track, e.g. "Reading 20 · Revisit 10". */
export const xpTracksText = (use: LibraryUse) => tracksText(use.xp_tracks);

/** The XP this meaning earned, or nothing when the backend sent no XP. `tile` uses the smaller grid chip. */
export function XpChip({ use, tile = false, style }: { use: LibraryUse; tile?: boolean; style?: React.CSSProperties }) {
  if (use.xp == null || use.unidentified) return null;
  const tracks = xpTracksText(use);
  const label = `${use.xp} XP from graded rounds with this meaning${tracks ? `: ${tracks}` : ""}`;
  return <span className={cx(tile ? "txp" : "xpchip", use.xp === 0 && "zero")} role="img" aria-label={label} title={label} style={style}>{use.xp} XP</span>;
}

export function source(use: LibraryUse) {
  if (use.anki_linked && use.manual) return "Anki + added by you";
  if (use.anki_linked) return use.anki_eligible ? "Anki" : "Anki (no longer in your reviewed cards)";
  return "Added by you";
}

/** The character page for a form, optionally opened on one use. */
export const entryHref = (form: string, useId?: string) => `/library/${encodeURIComponent(form)}${useId ? `?use=${useId}` : ""}`;

export const splitTags =(text: string) => text.split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
export const failureText = (failure: unknown) =>
  failure instanceof ApiError && failure.status === 409 ? "Another entry already has this form, reading and meaning."
    : failure instanceof ApiError && failure.status === 400 ? "Check the form: it needs Chinese characters."
      : failure instanceof Error ? failure.message : "Something went wrong. Please try again.";

/** Load visible uses and retain form-level familiarity for display alongside them. */
export async function loadLibraryUses(query = ""): Promise<LibraryResults> {
  const uses: LibraryUse[] = [];
  const familiarity = new Map<string, LibraryUse>();
  const search = query ? `&query=${encodeURIComponent(query)}` : "";
  for (let page = 0; page < MAX_PAGES; page++) {
    const batch = await api<LibraryUse[]>(`/library?limit=${PAGE}&offset=${page * PAGE}${search}`);
    for (const use of batch) {
      if (!use.character_history) uses.push(use);
      else if (use.skills.some(summary => summary.inferred > 0)) familiarity.set(use.form, use);
    }
    if (batch.length < PAGE || (query && uses.length >= PAGE)) break;
  }
  return { uses: query ? uses.slice(0, PAGE) : uses, familiarity };
}

export function AddForm({ uses, onSaved, onClose, presetForm, title = "Add to library" }: { uses: LibraryUse[]; onSaved: (use: LibraryUse) => void; onClose: () => void; presetForm?: string; title?: string }) {
  const [form, setForm] = useState(presetForm ?? "");
  const [reading, setReading] = useState("");
  const [meaning, setMeaning] = useState("");
  const [groups, setGroups] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<LibraryUse | null>(null);
  const same = form.trim() ? uses.filter(u => u.form === form.trim()) : [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.trim() || busy) return;
    setBusy(true); setError(""); setSaved(null);
    try {
      const use = await api<LibraryUse>("/library/uses", {
        form: form.trim(), reading: reading.trim() || null, meaning: meaning.trim() || null, groups: splitTags(groups),
      });
      onSaved(use); setSaved(use);
      setForm(presetForm ?? ""); setReading(""); setMeaning("");
    } catch (failure) { setError(failureText(failure)); }
    finally { setBusy(false); }
  };

  return <form className="card" style={{ padding: 22, gap: 16, background: "#FFF7DB" }} onSubmit={submit}>
    <div className="row between"><h2 className="h3">{title}</h2><span className="small muted">Only the form is required</span></div>
    <div className="grid g2" style={{ gap: 14 }}>
      <label className="field">Form<input lang="zh-Hans" required placeholder="e.g. 还" value={form} onChange={e => setForm(e.target.value)} style={hanFont} /></label>
      <label className="field">Reading <span className="muted" style={{ fontWeight: 500 }}>(optional)</span><input placeholder="e.g. huán" value={reading} onChange={e => setReading(e.target.value)} /></label>
      <label className="field">Meaning <span className="muted" style={{ fontWeight: 500 }}>(optional)</span><input placeholder="e.g. return something" value={meaning} onChange={e => setMeaning(e.target.value)} /></label>
      <label className="field">Groups <span className="muted" style={{ fontWeight: 500 }}>(optional, comma-separated)</span><input placeholder="e.g. travel, this week" value={groups} onChange={e => setGroups(e.target.value)} /></label>
    </div>
    {same.length > 0 && <div className="stack" style={{ gap: 8 }}>
      <b className="small">Already in your library for {form.trim()}:</b>
      <ul className="list">{same.map(u => <li key={u.id}><span className="hz" lang="zh-Hans" style={{ fontSize: 22, fontWeight: 700 }}>{u.form}</span><span className="py">{u.reading ?? "—"}</span><span className="grow">{u.meaning ?? "meaning not chosen yet"}{u.roles.length ? ` · ${u.roles.join(", ")}` : ""}</span></li>)}</ul>
      <span className="small muted">Adding the same form, reading and meaning returns that entry and merges the groups.</span>
    </div>}
    {error && <p className="small" role="alert" style={{ color: "#B3123A", fontWeight: 600 }}>{error}</p>}
    {saved && <p className="small" role="status"><b lang="zh-Hans">{saved.form}</b> is in your library.</p>}
    <div className="actionbar"><span className="small muted">A later Anki match joins this entry and keeps your tags and history.</span><div className="row">
      <button className="btn sm ghost" type="button" onClick={onClose}>Close</button>
      <button className="btn sm blue" type="submit" disabled={busy || !form.trim()}>{busy ? "Adding…" : "Add"}</button>
    </div></div>
  </form>;
}

export function EditForm({ use, onSaved, onCancel, card = false }: { use: LibraryUse; onSaved: (use: LibraryUse) => void; onCancel: () => void; card?: boolean }) {
  const [reading, setReading] = useState(use.reading ?? "");
  const [meaning, setMeaning] = useState(use.meaning ?? "");
  const [groups, setGroups] = useState(use.groups.join(", "));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      onSaved(await api<LibraryUse>(`/library/uses/${use.id}`, {
        reading: reading.trim() || null, meaning: meaning.trim() || null, groups: splitTags(groups),
      }));
    } catch (failure) { setError(failureText(failure)); }
    finally { setBusy(false); }
  };

  return <form className={card ? "card flat" : "unres"} style={card ? { padding: 18, gap: 12, flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end" } : { gridColumn: "2 / -1", alignItems: "flex-end" }} onSubmit={submit} aria-label={`Edit ${use.form}`}>
    <label className="field" style={{ flex: "1 1 120px", fontSize: 13 }}>Reading<input value={reading} placeholder="e.g. huán" onChange={e => setReading(e.target.value)} style={{ minHeight: 40, padding: "8px 12px" }} /></label>
    <label className="field" style={{ flex: "2 1 180px", fontSize: 13 }}>Meaning<input value={meaning} placeholder="e.g. return something" onChange={e => setMeaning(e.target.value)} style={{ minHeight: 40, padding: "8px 12px" }} /></label>
    <label className="field" style={{ flex: "2 1 160px", fontSize: 13 }}>Groups<input value={groups} placeholder="e.g. travel" onChange={e => setGroups(e.target.value)} style={{ minHeight: 40, padding: "8px 12px" }} /></label>
    <div className="row" style={{ gap: 8 }}>
      <button className="btn sm ghost" type="button" onClick={onCancel}>Cancel</button>
      <button className="btn sm blue" type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </div>
    {error && <span className="small" role="alert" style={{ flexBasis: "100%", color: "#B3123A" }}>{error}</span>}
  </form>;
}

function Row({ use, history, editing, onEdit, onSaved, onCancel }: { use: LibraryUse; history?: LibraryUse; editing: boolean; onEdit: () => void; onSaved: (use: LibraryUse) => void; onCancel: () => void }) {
  const long = use.form.length > 2;
  return <div className={editing ? "librow open" : "librow"}>
    <div className={long ? "who long" : "who"}>
      <Link className={use.form.length > 1 ? "sticker wide" : "sticker"} lang="zh-Hans" href={entryHref(use.form, use.id)} tabIndex={-1} aria-hidden="true" style={{ textDecoration: "none", color: "inherit" }}>{use.form}</Link>
      <div className="stack" style={{ gap: 2, minWidth: 0 }}>
        <div className="row" style={{ gap: 8 }}>{use.reading && <span className="py">{use.reading}</span>}{use.roles.map(r => <span key={r} className="badge b-new" style={{ fontSize: 12, padding: "1px 8px" }}>{r}</span>)}</div>
        <b style={{ fontSize: 15 }}>{use.meaning ?? <span className="muted">Meaning not chosen yet</span>}</b>
        <span className="small muted">{source(use)}{use.groups.length ? ` · ${use.groups.join(", ")}` : ""}</span>
      </div>
    </div>
    {editing ? <EditForm use={use} onSaved={onSaved} onCancel={onCancel} />
      : <>
        {(!use.unidentified || history) && <SkillMeters use={use} history={history} />}
        {use.unidentified && !history && <div className="unres"><span className="grow">Anki has this form without a reading or meaning. It stays searchable and gets its own history once you name it.</span><button className="btn sm" type="button" onClick={onEdit}>Pick a meaning</button></div>}
        <div className="act"><XpChip use={use} /><Link className="btn sm" href={entryHref(use.form, use.id)} aria-label={`Open ${use.form}${use.reading ? ` ${use.reading}` : ""}`}>Open</Link><button className="btn sm" type="button" onClick={onEdit} aria-label={`Edit ${use.form}`}>{use.unidentified && history ? "Pick a meaning" : "Edit"}</button></div>
      </>}
  </div>;
}

export function LibraryPage() {
  const { state, refresh: refreshAccount } = useAccount();
  const [library, setLibrary] = useState<LibraryResults | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [searchResult, setSearchResult] = useState<{ query: string; results: LibraryResults } | null>(null);
  const [gap, setGap] = useState<Gap>("all");
  const [roles, toggleRole, setRoles] = useToggleList<string>();
  const [groups, toggleGroup, setGroups] = useToggleList<string>();
  const [view, setView] = useState<"list" | "grid">("grid");
  const [all, setAll] = useState(false);
  const uses = library?.uses;
  const familiarity = library?.familiarity;

  const fetchAll = useCallback(() => loadLibraryUses().then(
    results => { setLibrary(results); setError(""); },
    (failure: unknown) => setError(failure instanceof Error ? failure.message : "Your library couldn’t load."),
  ), []);
  const reload = () => { setLoading(true); setError(""); void fetchAll().finally(() => setLoading(false)); };

  useEffect(() => { if (state === "signed-in") void fetchAll(); }, [state, fetchAll]);

  // Text search runs on the server: it matches forms, components, toneless
  // pinyin and English meanings. Role, group and skill filters run here.
  const query = q.trim();
  useEffect(() => {
    if (!query || state !== "signed-in") return;
    let live = true;
    const timer = setTimeout(() => {
      loadLibraryUses(query).then(
        results => { if (live) setSearchResult({ query, results }); },
        () => { if (live) setSearchResult({ query, results: { uses: [], familiarity: new Map() } }); },
      );
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [query, state]);

  const meta = useMemo(() => {
    const list = uses ?? [];
    return {
      roles: [...new Set(list.flatMap(u => u.roles))].sort(),
      groups: [...new Set(list.flatMap(u => u.groups))].sort(),
      anki: list.filter(u => u.anki_linked).length,
      own: list.filter(u => u.manual).length,
      unidentified: list.filter(u => u.unidentified).length,
      tested: list.filter(u => u.skills.some(s => s.tested)).length,
      forms: new Set(list.map(u => u.form)),
    };
  }, [uses]);

  const saved = (use: LibraryUse) => {
    setLibrary(current => {
      const list = current?.uses ?? [];
      const uses = list.some(u => u.id === use.id) ? list.map(u => u.id === use.id ? use : u) : [use, ...list];
      return { uses, familiarity: current?.familiarity ?? new Map() };
    });
    setEditing(null);
  };

  if (state !== "signed-in") return <>
    <PageHead eyebrow="Character library · Anki + your own additions" title="Everything you’ve met." />
    <section className="card" style={{ padding: 28, gap: 12 }}>
      {state === "loading" ? <p className="status" role="status">Checking your account…</p>
        : state === "unavailable" ? <><p role="alert">Your account couldn’t be checked.</p><button className="btn" style={{ alignSelf: "flex-start" }} type="button" onClick={() => void refreshAccount()}>Try again</button></>
        : state === "unlinked" ? <><h2 className="h2">Link your learner account</h2><p>Your login needs a learner account before your library is available.</p><Link className="btn" style={{ alignSelf: "flex-start" }} href="/connections">Account details</Link></>
          : <><h2 className="h2">Sign in to see your library</h2><p>Your library lists every character, word and pattern from your reviewed Anki cards and the ones you add.</p><Link className="btn yel" style={{ alignSelf: "flex-start" }} href="/login">Sign in</Link></>}
    </section>
  </>;

  const found = searchResult?.query === query ? searchResult.results : null;
  const order = found ? new Map(found.uses.map((use, i) => [use.id, i])) : null;
  const hit = (uses ?? [])
    .filter(u => (!order || order.has(u.id)) && gapOk(u, gap, familiarity) && (!roles.length || roles.some(r => u.roles.includes(r))) && (!groups.length || groups.some(g => u.groups.includes(g))))
    .sort((a, b) => order ? order.get(a.id)! - order.get(b.id)! : weakest(a) - weakest(b));
  const matchingHistory = query ? found?.familiarity : familiarity;
  const practiceOnly = (gap === "familiar" || (query && gap === "all")) && roles.length === 0 && groups.length === 0
    ? [...(matchingHistory?.values() ?? [])].filter(history => !meta.forms.has(history.form))
    : [];
  const countTxt = hit.length === 1 ? "1 use" : `${hit.length} uses`;
  const relax: { t: string; drop: () => void }[] = [
    ...(query ? [{ t: q, drop: () => setQ("") }] : []),
    ...(gap !== "all" ? [{ t: GAPS.find(x => x[0] === gap)![1], drop: () => setGap("all") }] : []),
    ...roles.map(r => ({ t: r, drop: () => setRoles(roles.filter(x => x !== r)) })),
    ...groups.map(g => ({ t: g, drop: () => setGroups(groups.filter(x => x !== g)) })),
  ];

  return <>
    <PageHead eyebrow="Character library · Anki + your own additions" title="Everything you’ve met.">
      <button className="btn sm" type="button" disabled={loading} onClick={reload}>{loading && uses ? "Refreshing…" : "Refresh from Anki"}</button>
      <button className="btn sm yel" type="button" onClick={() => setAdding(a => !a)}>{adding ? "Close" : "Add to library"}</button>
    </PageHead>
    {error && <div className="toast" role="alert" style={{ background: "#FFD2DE" }}><b>Couldn’t load your library.</b><span className="grow">{error}</span><button className="btn sm" type="button" onClick={reload}>Try again</button></div>}
    {!uses ? !error && <section className="card" style={{ padding: 28 }} aria-busy="true"><p className="small muted">Loading your library…</p></section> : <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        {adding && <AddForm uses={uses} onSaved={saved} onClose={() => setAdding(false)} />}
        <section className="card" style={{ padding: 22, gap: 16 }}>
          <label className="field">Search characters, words and patterns<input lang="zh-Hans" placeholder="还 · huan · return · 一边…一边…" value={q} onChange={e => setQ(e.target.value)} style={{ ...hanFont, fontSize: 20 }} /></label>
          <div className="stack" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 8 }}><span className="lbl" style={{ minWidth: 96 }}>Skill history</span><Seg label="Skill history" options={GAPS} value={gap} onChange={setGap} /></div>
            {meta.roles.length > 0 && <div className="row" style={{ gap: 8 }}><span className="lbl" style={{ minWidth: 96 }}>Role</span>{meta.roles.map(r => <ChipToggle key={r} on={roles.includes(r)} onClick={() => toggleRole(r)}>{r}</ChipToggle>)}</div>}
            {meta.groups.length > 0 && <div className="row" style={{ gap: 8 }}><span className="lbl" style={{ minWidth: 96 }}>Groups</span>{meta.groups.map(g => <ChipToggle key={g} on={groups.includes(g)} onClick={() => toggleGroup(g)}>{g}</ChipToggle>)}</div>}
          </div>
        </section>
        <div className="row between"><div className="row" style={{ gap: 14 }}><b>{countTxt}</b><span className="small muted">{order ? "Sorted by: best match" : "Sorted by: weakest skill first"}</span></div><Seg label="View" options={[["grid", "Grid"], ["list", "List"]]} value={view} onChange={setView} /></div>
        {hit.length > 0 && view === "grid" && <>
          <div className="row small library-skill-key"><span><b>R</b> reading · <b>L</b> listening · <b>W</b> writing</span>
            <span className="row band-hi band-est"><span className="mbar" aria-hidden="true"><i style={{ width: "85%" }} /></span>Direct accuracy</span>
            <span className="row band-nm"><span className="mbar" aria-hidden="true" />Not directly tested</span>
            <span className="row"><span className="xpchip" aria-hidden="true" style={{ minHeight: 20, padding: "0 8px", fontSize: 11, borderWidth: 1.5 }}>XP</span>earned by rounds it was in</span>
          </div>
          <div className="libgrid">{hit.map(u => <div key={u.id} className={cx("tile", u.unidentified && "unres")} role="group" aria-label={u.unidentified ? `${u.form}, meaning not chosen yet` : `${u.form} ${u.reading ?? ""}, ${u.meaning ?? ""}`}>
            <span className="tpy">{u.reading ?? " "}</span><Link className={u.form.length > 2 ? "tg long" : "tg"} lang="zh-Hans" href={entryHref(u.form, u.id)} style={{ textDecoration: "none", color: "inherit" }}>{u.form}</Link><span className="tm">{u.meaning ?? " "}</span>
            {(!u.unidentified || familiarity?.has(u.form)) && <CompactSkills use={u} history={familiarity?.get(u.form)} />}
            {u.unidentified && <button className="badge b-warn" type="button" style={{ marginTop: 6, fontSize: 11, padding: "1px 8px", cursor: "pointer" }} onClick={() => { setView("list"); setEditing(u.id); setAll(true); }}>Pick meaning</button>}
            <XpChip use={u} tile />
          </div>)}</div>
        </>}
        {hit.length > 0 && view === "list" && <>
          <div className="libhead" aria-hidden="true"><span>Entry</span><span>Reading</span><span>Listening</span><span>Writing</span><span>XP earned</span></div>
          <div className="stack" style={{ gap: 12 }}>{(all ? hit : hit.slice(0, LIST_MAX)).map(u => <Row key={u.id} use={u} history={familiarity?.get(u.form)} editing={editing === u.id} onEdit={() => setEditing(u.id)} onSaved={saved} onCancel={() => setEditing(null)} />)}</div>
          {!all && hit.length > LIST_MAX && <div className="row center"><button className="btn sm" type="button" onClick={() => setAll(true)}>Show all {hit.length}</button></div>}
        </>}
        {practiceOnly.length > 0 && <section className="card flat" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">Other characters from practice</h2>
          <div className="row" style={{ gap: 8 }}>{practiceOnly.map(history => <Link key={history.id} className="chipbtn hz" lang="zh-Hans" href={entryHref(history.form)}>{history.form}</Link>)}</div>
        </section>}
        {hit.length === 0 && practiceOnly.length === 0 && uses.length > 0 && <section className="card flat" style={{ padding: 22, gap: 12, borderStyle: "dashed" }}>
          <b>No uses match all of these filters.</b>
          <p className="small">Drop one to widen the search:</p>
          <div className="row" style={{ gap: 8 }}>{relax.map(x => <button key={x.t} className="chipbtn" type="button" onClick={x.drop}>Remove “{x.t}”</button>)}</div>
        </section>}
        {uses.length === 0 && practiceOnly.length === 0 && <section className="card flat" style={{ padding: 22, gap: 12, borderStyle: "dashed" }}>
          <b>Your library is empty.</b>
          <p className="small">Reviewed Anki cards appear here after you connect Anki and refresh. You can also add a character, word or pattern yourself.</p>
          <div className="row" style={{ gap: 8 }}><Link className="btn sm" href="/connections">Connections</Link><button className="btn sm yel" type="button" onClick={() => setAdding(true)}>Add to library</button></div>
        </section>}
      </div>
      <aside className="rail">
        <section className="card" style={{ padding: 20, gap: 12 }}>
          <h2 className="h3">How skills are tracked</h2>
          <p className="small">Each bar is how often you got this meaning right when a round tested it directly. Partial answers count half; assisted answers count zero. Bars are striped until Chapp has a recall estimate.</p>
          <p className="small">Hover a bar to see how many exercises with the character you scored at least 90% on.</p>
          <div className="stack" style={{ gap: 8 }}>
            <Meter label="Tested" strength={{ p: 75, estimate: true, sub: "4 graded answers · 1 missed" }} />
            <Meter label="Not tested" strength={{ p: null, estimate: false, sub: "Seen or added, never graded" }} />
          </div>
          <div className="row" style={{ gap: 10, flexWrap: "nowrap", alignItems: "flex-start" }}><span className="xpchip">130 XP</span><span className="small muted">XP from graded exercises with this meaning: the round’s full XP when it was the meaning being tested, and a tenth when it was just in the sentence. Any exercise that uses it, grammar included, gives at least 1 XP.</span></div>
        </section>
        <section className="card" style={{ padding: 20, gap: 12, background: "#DCE3FF" }}>
          <h2 className="h3">Your library</h2>
          <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 1fr) auto", gap: "6px 12px" }}>
            <dt>Entries</dt><dd><b>{uses.length}</b></dd>
            <dt>From Anki</dt><dd><b>{meta.anki}</b></dd>
            <dt>Added by you</dt><dd><b>{meta.own}</b></dd>
            <dt>Characters with practice history</dt><dd><b>{familiarity?.size ?? 0}</b></dd>
            <dt>Directly tested uses</dt><dd><b>{meta.tested}</b></dd>
            {meta.unidentified > 0 && <><dt>Meaning not chosen</dt><dd><b>{meta.unidentified}</b></dd></>}
          </dl>
          <p className="small muted">Anki syncs reviewed cards only, when you sign in and when this page loads.</p>
        </section>
      </aside>
    </div>}
  </>;
}
