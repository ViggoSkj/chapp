"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAccount } from "../account";
import { api } from "../../lib/api";

/** `GET /xp` (backend XpSummaryResponse, snake_case). */
export type XpLevel = { level: number; level_xp: number; level_needed: number };
export type XpTrack = { track: string; xp: number; level: XpLevel; band: string };
export type XpSummary = {
  rules_version: string; total: number; level: XpLevel;
  today: { date: string; xp: number; goal: number };
  tracks: XpTrack[]; pending_attempts: number;
  streak: { current: number; best: number; rest_days: number; answered_today: boolean };
};
/** `GET /xp/attempts/{id}`. */
export type XpAward = { amount: number; pending: boolean; breakdown: { reason: string; amount: number; track: string }[] };

type XpState = { summary: XpSummary | null; error: boolean; refresh: () => void };
const XpContext = createContext<XpState | null>(null);

/** Level card data for the signed-in learner. Pages call `refresh` after a graded answer. */
export function LiveXpProvider({ children }: { children: React.ReactNode }) {
  const { state, learner } = useAccount();
  const owner = state === "signed-in" ? learner?.chapp_user_id : undefined;
  const [result, setResult] = useState<{ owner: string; summary: XpSummary | null; error: boolean } | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    api<XpSummary>("/xp").then(summary => { if (active) setResult({ owner, summary, error: false }); })
      .catch(() => { if (active) setResult(current => ({ owner, summary: current?.owner === owner ? current.summary : null, error: true })); });
    return () => { active = false; };
  }, [owner, revision]);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  const value = useMemo<XpState>(() => {
    const mine = result && result.owner === owner ? result : null;
    return { summary: mine?.summary ?? null, error: mine?.error ?? false, refresh };
  }, [result, owner, refresh]);
  return <XpContext.Provider value={value}>{children}</XpContext.Provider>;
}

export function useLiveXp(): XpState {
  const value = useContext(XpContext);
  if (!value) throw new Error("useLiveXp must be used inside LiveXpProvider");
  return value;
}

/** Loads the XP award for one saved attempt; `null` while loading or unavailable. */
export function useAttemptXp(attemptId: string | undefined, gradeKey: string) {
  const [award, setAward] = useState<{ key: string; award: XpAward | null; failed: boolean } | null>(null);
  const [retry, setRetry] = useState(0);
  const key = `${attemptId}:${gradeKey}:${retry}`;
  useEffect(() => {
    if (!attemptId) return;
    let active = true;
    api<XpAward>("/xp/attempts/" + encodeURIComponent(attemptId))
      .then(value => { if (active) setAward({ key, award: value, failed: false }); })
      .catch(() => { if (active) setAward({ key, award: null, failed: true }); });
    return () => { active = false; };
  }, [attemptId, key]);
  const current = award?.key === key ? award : null;
  return { award: current?.award ?? null, failed: current?.failed ?? false, loading: !!attemptId && !current, retry: () => setRetry(v => v + 1) };
}
