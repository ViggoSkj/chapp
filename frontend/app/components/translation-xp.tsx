"use client";

import { useEffect, useState } from "react";
import { api } from "../lib/api";

type Summary = { total: number; level: { level: number }; today: { xp: number; goal: number } };
type Award = { amount: number; pending: boolean };

export function TranslationXp({ attemptId }: { attemptId?: string }) {
  const [message, setMessage] = useState("Loading XP…");
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    let active = true;
    const result = attemptId
      ? api<Award>("/xp/attempts/" + encodeURIComponent(attemptId)).then(award =>
          award.pending ? "XP pending assessment" : `This answer earned ${award.amount} XP`)
      : api<Summary>("/xp").then(summary =>
          `Level ${summary.level.level} · ${summary.total} XP · Today ${summary.today.xp} / ${summary.today.goal} XP`);
    result.then(text => {
      if (active) setMessage(text);
    }).catch(() => {
      if (active) { setFailed(true); setMessage("XP is unavailable."); }
    });
    return () => { active = false; };
  }, [attemptId, request]);

  return <div className="panel" aria-label="Translation XP">
    <span role="status">{message}</span>
    {failed && <button className="button secondary" onClick={() => {
      setFailed(false); setMessage("Loading XP…"); setRequest(value => value + 1);
    }}>Retry XP</button>}
  </div>;
}
