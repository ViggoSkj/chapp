"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import styles from "./language-practice.module.css";

type FocusKind = "phrase" | "grammar";
type FocusItem = { phrase: string; note: string; active: boolean; kind?: FocusKind };
export type ConceptSelection = { phrases: string[]; concepts: string[] };

const maxSelection = 3;
const itemKey = (item: FocusItem) => `${item.kind ?? "phrase"}:${item.phrase}`;

export function PracticeFocus({ hidden, busy, disabled, onPractice }: {
  hidden: boolean;
  busy: boolean;
  disabled: boolean;
  onPractice: (selection: ConceptSelection) => Promise<boolean>;
}) {
  const [items, setItems] = useState<FocusItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [kind, setKind] = useState<FocusKind>("phrase");
  const [phrase, setPhrase] = useState("");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<FocusItem | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let current = true;
    void api<FocusItem[]>("/practice-focus").then(list => {
      if (current) { setItems(list); setLoaded(true); setError(""); }
    }).catch(() => {
      if (current) setError("Your concepts could not load.");
    });
    return () => { current = false; };
  }, [reload]);

  async function save(item: FocusItem) {
    setSaving(true);
    setError("");
    try {
      const saved = await api<FocusItem>("/practice-focus", item);
      const key = itemKey(saved);
      setItems(previous => [saved, ...previous.filter(existing => itemKey(existing) !== key)]);
      if (!saved.active) setSelected(previous => previous.filter(value => value !== key));
      return true;
    } catch {
      setError("Could not save this item. Check the name and try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function resetEditor() {
    setEditing(null);
    setPhrase("");
    setNote("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = phrase.trim();
    if (kind === "phrase" && !/^\p{Script=Han}{1,16}$/u.test(value)) {
      setError("Enter a Mandarin word or phrase of up to 16 Chinese characters.");
      return;
    }

    if (kind === "grammar" && !/^(?=.*\p{L})[\p{L}\p{N}\p{Mn} ….,，。:：+\-–—/()（）·'’?？]{1,100}$/u.test(value)) {
      setError("Enter a short grammar name or pattern, such as 比 comparisons or 在…的时候.");
      return;
    }

    if (await save({ phrase: value, kind, note: note.trim(), active: editing?.active ?? true })) resetEditor();
  }

  function practice() {
    const targets = items.filter(item => item.active && selected.includes(itemKey(item)));
    void onPractice({
      phrases: targets.filter(item => item.kind !== "grammar").map(item => item.phrase),
      concepts: targets.filter(item => item.kind === "grammar").map(item => item.phrase),
    });
  }

  return <section className={`panel ${styles["focus-panel"]}`} hidden={hidden} aria-labelledby="saved-concepts">
    <h2 id="saved-concepts" tabIndex={-1}>Saved concepts</h2>
    <div className={styles["focus-body"]} aria-busy={busy || saving}>
      <p>Pick up to three items for a practice sentence. Active items can also come up in regular practice.</p>
      {error && <p role="alert">{error}</p>}
      {!loaded && (error
        ? <button className="button secondary" onClick={() => { setError(""); setReload(value => value + 1); }}>Reload saved concepts</button>
        : <p role="status">Loading your concepts…</p>)}
      {loaded && <>
        <form className={styles["focus-form"]} onSubmit={event => void submit(event)}>
          <label>Item type<select value={kind} disabled={!!editing || saving || busy}
            onChange={event => { setKind(event.target.value as FocusKind); setError(""); }}>
            <option value="phrase">Word or phrase</option>
            <option value="grammar">Grammar</option>
          </select></label>
          <label>{kind === "grammar" ? "Grammar concept" : "Word or phrase"}<input value={phrase}
            onChange={event => setPhrase(event.target.value)} placeholder={kind === "grammar" ? "比 comparisons" : "一起"}
            lang={kind === "phrase" ? "zh-Hans" : undefined} maxLength={kind === "grammar" ? 100 : 32} required readOnly={!!editing} /></label>
          <label>Note (optional)<input value={note} onChange={event => setNote(event.target.value)}
            placeholder="A reminder for yourself" maxLength={300} /></label>
          <button className="button secondary" disabled={saving || busy}>{editing ? "Save note" : "Add concept"}</button>
          {editing && <button type="button" className="button secondary" disabled={saving || busy}
            onClick={resetEditor}>Cancel</button>}
        </form>
        {items.length === 0 ? <p>Saved words and grammar will appear here.</p> : <>
          <ul className={styles["focus-list"]}>{items.map(item => {
            const key = itemKey(item);
            const checked = selected.includes(key);
            return <li key={key}>
              <label>
                <input type="checkbox" checked={checked}
                  disabled={!item.active || disabled || saving || (!checked && selected.length >= maxSelection)}
                  onChange={event => setSelected(previous => event.target.checked
                    ? [...previous, key]
                    : previous.filter(value => value !== key))} />
                <strong lang={item.kind === "grammar" ? undefined : "zh-Hans"}>{item.phrase}</strong>
                <small>{item.kind === "grammar" ? "Grammar" : "Word or phrase"}</small>
                {item.note && <span>{item.note}</span>}
              </label>
              <button className="button secondary" disabled={saving || busy} aria-label={`Edit note for ${item.phrase}`}
                onClick={() => { setEditing(item); setKind(item.kind ?? "phrase"); setPhrase(item.phrase); setNote(item.note); }}>Edit note</button>
              <button className="button secondary" disabled={saving || busy} aria-label={`${item.active ? "Pause" : "Resume"} ${item.phrase}`}
                onClick={() => {
                  if (editing && itemKey(editing) === key) resetEditor();
                  void save({ ...item, active: !item.active });
                }}>{item.active ? "Pause" : "Resume"}</button>
            </li>;
          })}</ul>
          <button className="button primary" disabled={disabled || saving || !selected.length}
            onClick={practice}>{busy ? "Preparing exercise…" : `Practice selected${selected.length ? ` (${selected.length})` : ""}`}</button>
        </>}
      </>}
    </div>
  </section>;
}
