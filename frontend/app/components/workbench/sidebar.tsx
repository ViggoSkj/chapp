"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAccount } from "../account";
import { Flame } from "../ui/kit";
import { useLiveXp } from "./xp";

type NavItem = { href: string; title: string };

// Only routes that exist and use live data. Board-only pages (Review inbox,
// Exercises, Session summary) join this list when their backend lands.
const groups: { label: string; items: NavItem[] }[] = [
  { label: "Practice", items: [
    { href: "/", title: "Today" },
    { href: "/practice", title: "Daily Q&A" },
    { href: "/translate", title: "Translate" },
    { href: "/grammar", title: "Grammar" },
    { href: "/listening", title: "Listening" },
    { href: "/concepts", title: "Concepts" },
    { href: "/games", title: "Random learning" },
  ] },
  { label: "Explore", items: [
    { href: "/library", title: "Library" },
    { href: "/study", title: "Study workspace" },
    { href: "/vocabulary", title: "Vocabulary" },
    { href: "/progress", title: "Progress" },
    { href: "/roadmap", title: "Roadmap" },
  ] },
  { label: "Account", items: [
    { href: "/connections", title: "Connections" },
    { href: "/usage", title: "Usage report" },
  ] },
];

function isActive(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function LevelCard() {
  const { state } = useAccount();
  const { summary, error, refresh } = useLiveXp();
  if (state !== "signed-in") return null;
  if (!summary) return <section className="xpcard" aria-label="Your level">
    {error ? <><span className="small">Your level couldn’t load.</span><button className="btn sm" type="button" onClick={refresh}>Try again</button></>
      : <span className="small muted">Loading your level…</span>}
  </section>;
  const { level, today, streak } = summary;
  const pct = level.level_needed > 0 ? Math.min(100, Math.round(level.level_xp / level.level_needed * 100)) : 100;
  return <section className="xpcard" aria-label="Your level">
    <div className="row between"><b style={{ fontSize: 17 }}>Level {level.level}</b><span className="chip or" style={{ minHeight: 32, padding: "0 10px" }}><Flame />{streak.current} {streak.current === 1 ? "day" : "days"}</span></div>
    <div className="bar or" role="img" aria-label={`${level.level_xp} of ${level.level_needed} XP toward level ${level.level + 1}`}><i style={{ width: `${pct}%` }} /></div>
    <span className="small"><b>{level.level_xp}</b> / {level.level_needed} XP · level {level.level + 1} in {Math.max(0, level.level_needed - level.level_xp)}</span>
    <span className="small muted">Today: {today.xp} / {today.goal} XP</span>
  </section>;
}

function AccountLine() {
  const { state, signOut } = useAccount();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (state === "loading") return <span className="small muted">Checking your account…</span>;
  if (state !== "signed-in" && state !== "unlinked") return <Link className="btn sm yel" href="/login">Sign in</Link>;
  return <div className="row between" style={{ gap: 8 }}>
    <Link className="small" href="/connections" style={{ fontWeight: 600 }}>{state === "signed-in" ? "Signed in" : "Account needs linking"}</Link>
    <button className="btn sm" type="button" disabled={busy} onClick={async () => {
      setBusy(true); setError("");
      try { await signOut(); router.push("/login"); }
      catch (failure) { setError(failure instanceof Error ? failure.message : "Could not sign out."); }
      finally { setBusy(false); }
    }}>{busy ? "Signing out…" : "Sign out"}</button>
    {error && <span className="small" role="alert">{error}</span>}
  </div>;
}

export function WorkbenchSidebar() {
  const pathname = usePathname();
  return <aside className="sb">
    <Link className="logo" href="/"><span className="lmark" lang="zh-Hans">文</span>mando</Link>
    <nav className="sbnav" aria-label="Main">
      {groups.map(group => <div key={group.label} style={{ display: "contents" }}>
        <span className="sblbl">{group.label}</span>
        {group.items.map(item => {
          const on = isActive(item.href, pathname);
          return <Link key={item.href} href={item.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>{item.title}</Link>;
        })}
      </div>)}
    </nav>
    <LevelCard />
    <AccountLine />
  </aside>;
}
