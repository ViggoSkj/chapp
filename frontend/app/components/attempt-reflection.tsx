"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import styles from "./language-practice.module.css";

export function AttemptReflection({ attemptId }: { attemptId: string }) {
  const [opened, setOpened] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const path = `/attempts/${encodeURIComponent(attemptId)}/reflection`;

  useEffect(() => {
    if (opened && saved === null) editor.current?.focus();
  }, [opened, saved]);

  async function open() {
    setPending(true);
    setError("");
    try {
      const note = await api<{ text?: string | null }>(path);
      setSaved(note.text ?? null);
      setOpened(true);
    } catch {
      setError("Couldn’t load your note. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function save() {
    if (pending || !draft.trim()) return;
    setPending(true);
    setError("");
    try {
      const note = await api<{ text: string }>(path, { text: draft.trim() });
      setSaved(note.text);
    } catch {
      setError("Couldn’t save your note. Try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className={styles["attempt-reflection"]}>
    {saved !== null ? <div role="status"><strong>Your saved note</strong><p>{saved}</p></div>
      : opened ? <form onSubmit={event => { event.preventDefault(); void save(); }}>
        <label className={styles["translation-draft"]}>
          What didn’t you know? (optional)
          <textarea ref={editor} value={draft} onChange={event => setDraft(event.target.value)} disabled={pending}
            maxLength={1000} rows={3} placeholder="A word, a grammar pattern, or something you misheard…" />
        </label>
        <button className="button secondary" type="submit" disabled={pending || !draft.trim()}>
          {pending ? "Saving…" : "Save note"}
        </button>
      </form> : <button className="button secondary" type="button" disabled={pending} onClick={() => void open()}>
        {pending ? "Loading…" : "Add a note about what you missed"}
      </button>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
