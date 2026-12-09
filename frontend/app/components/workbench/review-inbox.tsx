"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useAccount } from "../account";
import { PageHead } from "../ui/kit";
import { entryHref, SKILLS, type LibraryUse, type SkillSummary } from "./library";

type DueItem = {
  id: string;
  target_kind: string;
  target_id: string;
  skill: SkillSummary["skill"];
  due_day: string;
  pattern_review_number?: number;
};
type DueUse = { item: DueItem; use: LibraryUse | null };
type Inbox = { rows: DueUse[]; error: "" } | { rows: null; error: string };

async function dueUses(): Promise<DueUse[]> {
  const items = (await api<DueItem[]>("/review-items/due?limit=30&patterns=true"))
    .filter(item => item.target_kind === "use" || item.target_kind === "sentencepattern" && item.pattern_review_number);
  const uses = new Map<string, Promise<LibraryUse | null>>();
  return Promise.all(items.map(async item => {
    if (item.target_kind !== "use") return { item, use: null };
    let task = uses.get(item.target_id);
    if (!task) {
      task = api<LibraryUse>(`/library/uses/${encodeURIComponent(item.target_id)}`).catch(() => null);
      uses.set(item.target_id, task);
    }
    return { item, use: await task };
  }));
}

/** Shows the learner's due focused use reviews and opens an unaided translation check. */
export function ReviewInbox() {
  const { state, learner } = useAccount();
  return <>
    <PageHead eyebrow="Review" title="Due practice" />
    {state === "signed-in" ? <DueReviews key={learner?.chapp_user_id} />
      : <section className="card" style={{ padding: 24 }}>
        {state === "loading" ? <p role="status">Checking your account…</p>
          : state === "unlinked" ? <Link className="btn" href="/connections">Link your learner account</Link>
            : <Link className="btn" href="/login">Sign in to review</Link>}
      </section>}
  </>;
}

function DueReviews() {
  const [result, setResult] = useState<Inbox>({ rows: null, error: "" });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    void dueUses().then(rows => {
      if (active) setResult({ rows, error: "" });
    }, () => {
      if (active) setResult({ rows: null, error: "Your reviews couldn’t load." });
    });
    return () => { active = false; };
  }, [version]);

  return <section className="card" style={{ padding: 24, gap: 14 }} aria-label="Due reviews">
    {result.error ? <div className="row">
      <p role="alert">{result.error}</p>
      <button type="button" className="btn sm" onClick={() => { setResult({ rows: null, error: "" }); setVersion(value => value + 1); }}>Try again</button>
    </div> : !result.rows ? <p role="status">Loading your reviews…</p>
      : !result.rows.length ? <><p>No reviews are due.</p><Link className="btn sm" href="/library">Explore the library</Link></>
        : <ul className="list">
          {result.rows.map(({ item, use }) => {
            const skill = SKILLS.find(([name]) => name === item.skill)?.[1] ?? item.skill;
            const pattern = item.target_kind === "sentencepattern";
            return <li key={item.id}>
              <span className="grow">
                {pattern ? <Link href={`/translate?attempt=${encodeURIComponent(item.target_id)}`}>Sentence pattern</Link>
                  : use ? <Link href={entryHref(use.form, use.id)}>
                  <b className="hz" lang="zh-Hans">{use.form}</b>{use.reading && <> · {use.reading}</>}{use.meaning && <> · {use.meaning}</>}
                </Link> : <b>Library entry unavailable</b>}
                <span className="small muted" style={{ display: "block" }}>{skill} · Due {item.due_day}</span>
              </span>
              {pattern ? <Link className="btn sm blue"
                href={`/translate?pattern=${encodeURIComponent(item.target_id)}&stage=${item.pattern_review_number}&skill=${item.skill}`}>Practise</Link>
                : use?.practisable && <Link className="btn sm blue"
                href={`/translate?focus=${encodeURIComponent(use.id)}&skill=${item.skill}&review=${encodeURIComponent(item.id)}`}>Practise</Link>}
            </li>;
          })}
        </ul>}
  </section>;
}
