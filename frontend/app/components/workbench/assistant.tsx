"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "../account";
import { helpContext, LEARNING_HELP_PAGES, streamLearningReply, type LearningPage } from "../../lib/learning-api";

const where: Record<string, string> = {
  overview: "Today", "daily-practice": "Daily Q&A", "sentence-practice": "Translate",
  "listening-practice": "Listening", "concept-practice": "Concepts",
};

function suggestions(page: LearningPage): string[] {
  if (!page.exercise_id) return ["What should I do if I only have 5 minutes?", "How does the daily plan work?"];
  if (!page.revealed) return ["Give me a hint without the answer", "Which grammar might this need?"];
  return ["Explain the grammar in this sentence", "Why was my answer marked down?", "Give me a similar sentence to try"];
}

/**
 * The corner assistant from the design board ("Ask Mando"), wired to the real
 * learning-help stream. It sends the page snapshot each page publishes through
 * useLearningPage, so before an answer is revealed it never receives the reference.
 */
export function WorkbenchAssistant({ page, actions, open, setOpen }: { page: LearningPage; actions: string[]; open: boolean; setOpen: (value: boolean) => void }) {
  const { state } = useAccount();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState("");
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [messages, busy, partial]);

  async function send(value = draft) {
    const text = value.trim(); if (!text || controller.current || state !== "signed-in") return;
    setBusy(true); setError(""); setDraft("");
    const previous = messages.slice(-8);
    setMessages(items => [...items, { role: "user", text }]);
    const request = new AbortController(); controller.current = request;
    try {
      const reply = await streamLearningReply({ context: helpContext(page, actions), message: text, history: previous },
        delta => { if (!request.signal.aborted) setPartial(delta); }, request.signal);
      if (!request.signal.aborted) setMessages(items => [...items, { role: "assistant", text: reply }]);
    } catch (failure) {
      if (!request.signal.aborted) {
        setMessages(items => items.slice(0, -1));
        setError(failure instanceof Error ? failure.message : "The reply could not load.");
        setDraft(current => current || text);
      }
    } finally {
      if (controller.current === request) controller.current = null;
      if (!request.signal.aborted) { setPartial(""); setBusy(false); }
    }
  }

  if (!LEARNING_HELP_PAGES.includes(page.page)) return null;
  const label = where[page.mode] ?? page.mode.replaceAll("-", " ");
  const sees = page.exercise_id ? [page.revealed ? "your answer, the reference and feedback" : "this exercise · answer still hidden"] : ["this page"];
  const hidden = !!page.exercise_id && !page.revealed;

  return <div className="aiw">
    {open && <section className="aipanel" aria-label="Ask Mando" id="ask-mando" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
      <div className="aihead">
        <span className="aiav" aria-hidden="true">问</span>
        <div className="stack" style={{ gap: 0 }}><b>Ask Mando</b><span style={{ fontSize: 12, fontWeight: 600 }}>Knows what you’re looking at</span></div>
        <button className="x" type="button" onClick={() => setOpen(false)} aria-label="Close the assistant"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="#1B1F3B" strokeWidth="3" strokeLinecap="round" /></svg></button>
      </div>
      <div className="aictx">
        <span className="lbl">Can see</span>
        <div className="aichips"><span>{label}</span>{sees.map(c => <span key={c}>{c}</span>)}</div>
        {actions.length > 0 && <><span className="lbl">You just</span>
          <div className="aichips">{actions.slice(-3).map((c, i) => <span key={i}>{c}</span>)}</div></>}
        {hidden && <span className="aiguard">The answer is still hidden. It won’t give it away until you’ve answered.</span>}
      </div>
      <div ref={list} className="aimsgs" role="log" aria-live="polite" aria-label="Conversation">
        <div className="msg ai">Ask anything about this page: grammar, meaning or pronunciation.</div>
        {messages.map((m, i) => <div key={i} className={m.role === "user" ? "msg me" : "msg ai"}>{m.text}</div>)}
        {busy && <div className="msg ai">{partial || <>Thinking<span className="dots3" aria-hidden="true"><i /><i /><i /></span></>}</div>}
        {messages.length === 0 && !busy && state === "signed-in" && <div className="aisug">{suggestions(page).map(s => <button key={s} type="button" onClick={() => void send(s)}>{s}</button>)}</div>}
        {error && <div className="msg ai" role="alert" style={{ background: "#FFD2DE" }}>{error}</div>}
      </div>
      {state !== "signed-in" ? <div className="aiin"><Link className="btn sm" href="/login">Sign in to ask</Link></div>
        : <form className="aiin" onSubmit={event => { event.preventDefault(); void send(); }}>
          <input ref={input} aria-label="Ask a question" maxLength={2000} placeholder="Ask about your practice…" value={draft}
            onChange={event => setDraft(event.target.value)} />
          <button className="btn sm" type="submit" disabled={busy || !draft.trim()}>{busy ? "…" : "Send"}</button>
        </form>}
    </section>}
    {!open && <button className="aipill" type="button" aria-expanded={false} aria-controls="ask-mando" onClick={() => setOpen(true)}>
      <span className="aiav" aria-hidden="true">问</span><span>Ask Mando<small>Sees: {label}</small></span>
    </button>}
  </div>;
}
