"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame } from "./ui/kit";
import { useXp } from "./xp";

type NavItem = { href: string; title: string; match?: string[]; badge?: boolean };

const groups: { label: string; items: NavItem[] }[] = [
  { label: "Practice", items: [
    { href: "/", title: "Today" },
    { href: "/practice", title: "Daily Q&A", match: ["/session"] },
    { href: "/reviews", title: "Review inbox", badge: true },
    { href: "/exercises", title: "Exercises" },
    { href: "/games", title: "Random learning" },
    { href: "/grammar", title: "Grammar" },
    { href: "/translate", title: "Translate" },
    { href: "/listening", title: "Listening" },
  ] },
  { label: "Explore", items: [
    { href: "/study", title: "Study workspace" },
    { href: "/library", title: "Library" },
    { href: "/progress", title: "Progress" },
    { href: "/roadmap", title: "Roadmap" },
  ] },
  { label: "Account", items: [
    { href: "/connections", title: "Connections" },
    { href: "/usage", title: "Usage report" },
  ] },
];

function isActive(item: NavItem, pathname: string) {
  if (item.href === "/") return pathname === "/";
  return [item.href, ...(item.match ?? [])].some(p => pathname === p || pathname.startsWith(`${p}/`));
}

export function Sidebar() {
  const pathname = usePathname();
  const { me, xp, today } = useXp();
  const size = me?.levelSize ?? 500;
  const pct = Math.min(100, Math.round((xp / size) * 100));

  return <aside className="sb">
    <Link className="logo" href="/"><span className="lmark">文</span>mando</Link>
    <nav className="sbnav" aria-label="Main">
      {groups.map(group => <div key={group.label} style={{ display: "contents" }}>
        <span className="sblbl">{group.label}</span>
        {group.items.map(item => {
          const on = isActive(item, pathname);
          return <Link key={item.href} href={item.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
            {item.title}
            {item.badge && me && me.reviewCount > 0 && <span className="badge b-bad" style={{ marginLeft: "auto", color: "#1B1F3B" }}>{me.reviewCount}</span>}
          </Link>;
        })}
      </div>)}
    </nav>
    <section className="xpcard" aria-label="Your level">
      {me ? <>
        <div className="row between"><b style={{ fontSize: 17 }}>Level {me.level}</b><span className="chip or" style={{ minHeight: 32, padding: "0 10px" }}><Flame />{me.streakDays} days</span></div>
        <div className="bar or" role="img" aria-label={`${xp} of ${size} XP`}><i style={{ width: `${pct}%` }} /></div>
        <span className="small"><b>{xp}</b> / {size} XP · level {me.level + 1} in {Math.max(0, size - xp)}</span>
        <span className="small muted">Today: {today} / {me.dailyGoal} XP</span>
      </> : <span className="small muted">Loading your level…</span>}
    </section>
    <span className="badge b-new mockflag" title="Screens use sample data from app/lib/mock until the backend overhaul is connected">Sample data</span>
  </aside>;
}
