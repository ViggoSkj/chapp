"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { UsageObserver } from "./usage-observer";
import { WorkbenchSidebar } from "./workbench/sidebar";
import { Icon } from "./icons";
import { sections } from "../lib/demo";

// Pages still on the old design share the Workbench sidebar, so navigation looks
// the same everywhere while each page waits to move to app/(workbench).
export function Workspace({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDemoPage = ["/reviews"].includes(pathname);
  return <div className="classic-frame"><UsageObserver />
    <Suspense fallback={<aside className="sb" />}><WorkbenchSidebar /></Suspense>
    <div className="content"><main id="main-content">{isDemoPage && <div className="page-demo-banner" role="note"><span className="demo-sticker">DEMO</span><span>Sample content and practice · not your live study data.</span></div>}{children}</main></div>
  </div>;
}

function PageHeading({ title, description, dashboard = false }: { title: string; description: string; dashboard?: boolean }) {
  return <div className="page-heading"><div><div className="eyebrow">{dashboard ? "YOUR MANDARIN JOURNEY" : "YOUR LEARNING SPACE"}</div><h1>{title}{dashboard && <span className="greeting" lang="zh">你好!</span>}</h1><p>{description}</p></div>{dashboard ? <Link href="/practice" className="button primary"><Icon name="spark" size={17} /> Let’s practice <Icon name="arrow" size={17} /></Link> : <Link href="/" className="button secondary">Back to overview <Icon name="arrow" size={16} /></Link>}</div>;
}

function Reviews() {
  return <section className="panel detail-panel"><div className="panel-heading"><div><h2>Your Anki decks</h2><p>Example review queues. Live scheduling will come from Anki.</p></div><Icon name="cards" /></div><div className="deck-list">{[{ title: "Everyday Mandarin", sub: "Useful words for everyday conversations", due: 14, total: 680 }, { title: "HSK vocabulary", sub: "A foundation for your next language milestone", due: 8, total: 450 }, { title: "Words from life", sub: "Expressions collected along the way", due: 2, total: 118 }].map(deck => <div className="deck-row" key={deck.title}><span className="tool-icon sage"><Icon name="cards" /></span><div className="deck-title"><h3>{deck.title}</h3><p>{deck.sub}</p><small>{deck.total} words</small></div><span className="due-count">{deck.due}<small>due today</small></span><Link href="/practice" className="button secondary">Try sample review <Icon name="arrow" size={16} /></Link></div>)}</div></section>;
}

export function DetailPage({ section }: { section: string }) {
  const item = sections.find(item => item.id === section);
  return <><PageHeading title={item?.title ?? "Your learning, connected."} description={item?.description ?? "A home for the tools that power your Mandarin journey."} />{section === "reviews" && <Reviews />}</>;
}
