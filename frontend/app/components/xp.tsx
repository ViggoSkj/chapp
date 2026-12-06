"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { mockApi } from "../lib/mock/api";
import { useApi } from "../lib/mock/use-api";
import type { Me } from "../lib/mock/types";

type XpState = { me: Me | undefined; xp: number; today: number; award: (amount: number) => void };

const XpContext = createContext<XpState | null>(null);

/**
 * Holds the learner's level card. Screens call `award` when an answer is checked
 * so the sidebar moves the way it does on the board. With the real backend this
 * becomes a refetch of `GET /xp` after each graded attempt.
 */
export function XpProvider({ children }: { children: React.ReactNode }) {
  const { data: me } = useApi(mockApi.me);
  const [gained, setGained] = useState(0);
  const award = useCallback((amount: number) => setGained(g => g + amount), []);
  const value = useMemo<XpState>(() => ({
    me,
    xp: (me?.levelXp ?? 0) + gained,
    today: (me?.todayXp ?? 0) + gained,
    award,
  }), [me, gained, award]);
  return <XpContext.Provider value={value}>{children}</XpContext.Provider>;
}

export function useXp(): XpState {
  const value = useContext(XpContext);
  if (!value) throw new Error("useXp must be used inside XpProvider");
  return value;
}
