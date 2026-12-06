"use client";

import { useState } from "react";
import { mockApi } from "../lib/mock/api";
import type { AssistantContext } from "../lib/mock/types";

type Msg = { me: boolean; t: string; wait?: boolean; used?: string[] };

/**
 * The corner assistant ("Ask Mando"). Every page renders one with what it can
 * see, what the learner just did, and what it may look up. Replies come from
 * the mock API until the assistant endpoint exists.
 */
export function Companion(props: AssistantContext) {
  const { where, sees, recent, looks, placeholder, suggest } = props;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const guarded = sees.some(x => /hidden/i.test(x));

  const ask = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    setDraft("");
    setMsgs(m => [...m, { me: true, t }, { me: false, t: "Looking that up", wait: true, used: looks.slice(0, 2) }]);
    const reply = await mockApi.ask(props, t);
    setMsgs(m => [...m.slice(0, -1), { me: false, t: reply.answer }]);
  };

  return <div className="aiw">
    {open && <section className="aipanel" aria-label="Ask Mando">
      <div className="aihead">
        <span className="aiav" aria-hidden="true">问</span>
        <div className="stack" style={{ gap: 0 }}><b>Ask Mando</b><span style={{ fontSize: 12, fontWeight: 600 }}>Knows what you’re looking at</span></div>
        <button className="x" type="button" onClick={() => setOpen(false)} aria-label="Close the assistant"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="#1B1F3B" strokeWidth="3" strokeLinecap="round" /></svg></button>
      </div>
      <div className="aictx">
        <span className="lbl">Can see</span>
        <div className="aichips"><span>{where}</span>{sees.map(c => <span key={c}>{c}</span>)}</div>
        <span className="lbl">You just</span>
        <div className="aichips">{recent.map(c => <span key={c}>{c}</span>)}</div>
        <span className="lbl">Can look up</span>
        <div className="aichips look">{looks.map(c => <span key={c}>{c}</span>)}</div>
        {guarded && <span className="aiguard">The answer is still hidden. It won’t give it away until you’ve answered.</span>}
      </div>
      <div className="aimsgs" aria-live="polite">
        <div className="msg ai">Ask anything about this page. I can also check your past answers, library, reviews and XP.</div>
        {msgs.map((m, i) => <div key={i} className={m.me ? "msg me" : "msg ai"}>
          {m.t}
          {m.wait && <><span className="dots3" aria-hidden="true"><i /><i /><i /></span><span className="used">{m.used?.map(u => <span key={u}>Checking {u.toLowerCase()}</span>)}</span></>}
        </div>)}
        {msgs.length === 0 && <div className="aisug">{suggest.map(s => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div>}
      </div>
      <div className="aiin">
        <input aria-label="Ask a question" placeholder={placeholder} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") ask(draft); }} />
        <button className="btn sm" type="button" onClick={() => ask(draft)}>Send</button>
      </div>
    </section>}
    {!open && <button className="aipill" type="button" onClick={() => setOpen(true)} aria-label="Ask Mando about this page">
      <span className="aiav" aria-hidden="true">问</span><span>Ask Mando<small>Sees: {where}</small></span>
    </button>}
  </div>;
}

/** Builds the assistant context from the board's `a · b · c` / `a | b` strings. */
export function ctx(where: string, sees: string, recent: string, looks: string, placeholder: string, suggest: string): AssistantContext {
  const split = (v: string, sep: string) => v.split(sep).map(x => x.trim()).filter(Boolean);
  return { where, sees: split(sees, "·"), recent: split(recent, "·"), looks: split(looks, "·"), placeholder, suggest: split(suggest, "|") };
}
