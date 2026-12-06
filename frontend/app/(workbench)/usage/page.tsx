"use client";

import { useState } from "react";
import { Companion, ctx } from "../../components/companion";
import { LoadError, Loading, PageHead, Seg } from "../../components/ui/kit";
import { mockApi } from "../../lib/mock/api";
import { useApi } from "../../lib/mock/use-api";

const COLS = { gridTemplateColumns: "minmax(0, 1.6fr) repeat(4, minmax(0, 1fr))" };

export default function UsagePage() {
  const { data: d, error } = useApi(mockApi.usage);
  const [w, setW] = useState(1);
  const f = d?.factors[w] ?? 1;
  const n = (v: number) => Math.round(v * f).toLocaleString("en");

  return <>
    <PageHead eyebrow="Usage report · owner only" title="Where practice flows.">
      {d && <Seg label="Reporting window" options={d.windows.map((t, i) => [i, t] as const)} value={w} onChange={setW} />}
      <button className="btn sm" type="button">Export JSON</button>
    </PageHead>
    {error && <LoadError error={error} />}
    {!d ? !error && <Loading what="the usage report" /> : <>
      <div className="grid g4" style={{ gap: 16 }}>{d.kpis.map(([l, v, s]) => <section key={l} className="card" style={{ padding: 20, gap: 6 }}><span className="lbl">{l}</span><span className="num" style={{ fontSize: 40 }}>{n(v)}</span><span className="small muted">{s}</span></section>)}</div>
      <div className="grid g21" style={{ gap: 20 }}>
        <section className="card" style={{ padding: 22, gap: 12 }}>
          <div className="row between"><h2 className="h3">Pages</h2><span className="small muted">Now tracks every route, including the new ones</span></div>
          <div className="libhead" style={COLS}><span>Page</span><span>Views</span><span>Answers</span><span>Time on page</span><span>Errors</span></div>
          {d.pages.map(([r, v, a, t, e, isNew]) => <div key={r} className="librow" style={{ ...COLS, padding: "8px 16px", boxShadow: "none" }}><span><b>{r}</b> {isNew && <span className="badge b-new">{isNew}</span>}</span><span>{n(v)}</span><span>{n(a)}</span><span>{t}</span><span>{n(e)}</span></div>)}
        </section>
        <div className="stack" style={{ gap: 20 }}>
          <section className="card" style={{ padding: 22, gap: 12 }}>
            <h2 className="h3">API requests</h2>
            <ul className="list">{d.api.map(([r, t, e, b]) => <li key={r}><span className="grow">{r}</span><b>{t}</b><span className={`badge ${b}`}>{e}</span></li>)}</ul>
          </section>
          <section className="card" style={{ padding: 22, gap: 12 }}>
            <h2 className="h3">Browser performance</h2>
            <dl className="dl small" style={{ gridTemplateColumns: "minmax(0, 1fr) auto" }}>{d.perf.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd><b>{v}</b></dd></div>)}</dl>
          </section>
        </div>
      </div>
      <section className="card" style={{ padding: 22, gap: 12 }}>
        <div className="row between"><h2 className="h3">Layouts and plans</h2><span className="small muted">Compare the new Workbench (feature flag) with the current layout</span></div>
        <div className="grid g3" style={{ gap: 12 }}>
          <div className="ev big inf"><b>Workbench + XP (flag on)</b><strong>Plans finished 78%</strong><span>Median session 14 min</span></div>
          <div className="ev big seen"><b>Current layout</b><strong>Plans finished 61%</strong><span>Median session 11 min</span></div>
          <div className="ev big ok"><b>Assistant</b><strong>Opened in 23% of sessions</strong><span>Most asked on Translate</span></div>
        </div>
      </section>
    </>}
    <Companion {...ctx("Usage report", "page and API usage · this window", `Changed the window to ${d?.windows[w] ?? "7 days"}`, "Usage events", "Which page has the most errors?", "Which page has the most errors? | Is the Workbench layout doing better? | What got slower this week?")} />
  </>;
}
