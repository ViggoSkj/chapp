# Observability, Analytics and Operational Tooling for Chapp (as of 2026-12-03)

Context: Chapp = Next.js 16 / React 19 frontend + .NET backend (+ Postgres-type DB), solo developer in the EU, already has a home-grown "usage observer / usage library / report component" for site-usage tracking and admin analytics (see `frontend/docs/DEVELOPMENT.md` line 36, which lists "Usage observer, usage library, report component" and the `usage.browser.cjs` test). LLM features are planned.

Research note on method: ~20 tool calls; primary vendor/docs pages fetched for Grafana pricing, Langfuse pricing, Next.js OTel docs, Microsoft .NET OTel docs. Several pricing figures come from search-result summaries of vendor pages or third-party aggregators and are flagged as such. Pricing pages change often; verify before committing.

## 1. OpenTelemetry state in late 2026 (.NET, Next.js, propagation)

### Takeaway
OpenTelemetry is the default, vendor-neutral way to instrument both halves of Chapp: .NET exposes telemetry natively through `ILogger`, `Meter` and `ActivitySource`, and OTel packages just collect/export it; Next.js has built-in OTel spans activated by an `instrumentation.ts` + `@vercel/otel` `registerOTel()`. Use the standalone Aspire Dashboard as a free local OTLP sink during development, and point the same OTLP env vars at a SaaS backend in production.

### Cited Findings
**.NET**
- .NET's OTel implementation is unusual: the framework itself provides the instrumentation APIs — `Microsoft.Extensions.Logging.ILogger<T>` for logs, `System.Diagnostics.Metrics.Meter` for metrics, `System.Diagnostics.ActivitySource`/`Activity` for traces — so OTel's role is collection and export, not API. — [Microsoft Learn: .NET Observability with OpenTelemetry (updated 2026-09-22)](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)
- Main packages: `OpenTelemetry` (core), `OpenTelemetry.Instrumentation.AspNetCore` (ASP.NET Core + Kestrel), `OpenTelemetry.Instrumentation.Http` (HttpClient outbound), `OpenTelemetry.Instrumentation.SqlClient`, `OpenTelemetry.Exporter.OpenTelemetryProtocol` (OTLP), `OpenTelemetry.Exporter.Console`, `OpenTelemetry.Exporter.Prometheus.AspNetCore`. — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)
- Three approaches exist: in-code OTel libraries (most powerful), out-of-process via EventPipe/`dotnet-monitor`, or zero-code via a startup hook ("OpenTelemetry .NET Automatic Instrumentation"). — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)
- Microsoft says "probably the easiest way" to configure OTel for ASP.NET is to reuse the Aspire **ServiceDefaults** project even without Aspire orchestration: `dotnet new aspire-servicedefaults --output ServiceDefaults`, reference it, call `builder.ConfigureOpenTelemetry()`; it includes OTel SDK + ASP.NET + HttpClient + Runtime instrumentation and the OTLP exporter, configurable via standard `OTEL_*` env vars; it can also add `/health` and `/alive` health-check endpoints and HttpClient resilience. — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)
- Standalone Aspire Dashboard for local dev: `docker run --rm -it -d -p 18888:18888 -p 4317:18889 --name aspire-dashboard mcr.microsoft.com/dotnet/aspire-dashboard:latest`; UI at http://localhost:18888; set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317`, `OTEL_EXPORTER_OTLP_PROTOCOL=grpc`; login token printed to container logs (can disable with `DOTNET_DASHBOARD_UNSECURED_ALLOW_ANONYMOUS=true`); telemetry is not persisted across restarts. — [Microsoft Learn: standalone dashboard](https://learn.microsoft.com/dotnet/aspire/fundamentals/dashboard/standalone); [Microsoft Learn: OTLP + Aspire Dashboard example](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-otlp-example)
  - FLAG: a search snippet said the dashboard "currently only supports OTLP/gRPC"; this text may be outdated (newer dashboard versions are believed to also accept OTLP/HTTP, which matters for browser/Node exporters). Not verified in this session.
- Aspire docs have moved to aspire.dev (Microsoft Learn links to aspire.dev/get-started, /fundamentals/telemetry, /dashboard/explore). — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)

**Next.js**
- Next.js recommends OpenTelemetry and is "already instrumented" out of the box; you activate it via `instrumentation.ts` at project root (or `src/`, not inside `app/`) exporting `register()` that calls `registerOTel({ serviceName: 'next-app' })` from `@vercel/otel`. Install: `@vercel/otel @opentelemetry/sdk-logs @opentelemetry/api-logs @opentelemetry/instrumentation`. — [Next.js docs: OpenTelemetry (lastUpdated 2026-11-17)](https://nextjs.org/docs/app/guides/open-telemetry)
- Manual alternative: `NodeSDK` with `OTLPTraceExporter`, imported only when `process.env.NEXT_RUNTIME === 'nodejs'` (NodeSDK is not edge-compatible; `@vercel/otel` is). — [Next.js docs](https://nextjs.org/docs/app/guides/open-telemetry)
- Self-hosting: `@vercel/otel` works both on Vercel and self-hosted; an OTel Collector is optional — custom exporters can send directly. — [Next.js docs](https://nextjs.org/docs/app/guides/open-telemetry)
- Default spans: root `[http.method] [next.route]` (BaseServer.handleRequest), `render route (app) [next.route]`, `fetch [http.method] [http.url]` (AppRender.fetch; disable via `NEXT_OTEL_FETCH_DISABLED=1`), `executing api route (app)`, `generateMetadata`, `resolve page components`, `resolve segment modules`, `start response` (TTFB marker). Custom attributes `next.route`, `next.rsc`, `next.page`, `next.span_type`. More spans with `NEXT_OTEL_VERBOSE=1`. — [Next.js docs](https://nextjs.org/docs/app/guides/open-telemetry)
- Gotcha: spans created inside `register()` or at instrumentation-file load don't join request traces; create custom spans in request-handling code. — [Next.js docs](https://nextjs.org/docs/app/guides/open-telemetry)

### Inferences
- Trace propagation browser → Next.js → .NET → DB: Next.js's fetch span plus `@vercel/otel` should inject W3C `traceparent` on server-side `fetch` to the .NET API; ASP.NET Core instrumentation extracts it by default; EF Core/Npgsql instrumentation adds DB child spans. (W3C Trace Context is the OTel default propagator in both SDKs — standard knowledge, not re-verified this session.) For the DB hop with Postgres, `Npgsql` has its own OTel package (`Npgsql.OpenTelemetry`) and EF Core has `OpenTelemetry.Instrumentation.EntityFrameworkCore` (contrib, historically pre-release) — verify current status.
- Browser → server propagation is the weakest link: browser OTel (`@opentelemetry/sdk-trace-web`) is still heavy/experimental; for a solo dev it's simpler to get browser-side errors + Web Vitals from Sentry or Grafana Frontend Observability (Faro), both of which can propagate `traceparent`/`sentry-trace` headers to the backend.
- Recommended minimal .NET setup: `AddOpenTelemetry().WithTracing(AspNetCore, HttpClient, EF Core/Npgsql, custom ActivitySource "Chapp")` `.WithMetrics(AspNetCore, Runtime, custom Meter "Chapp")` + `builder.Logging.AddOpenTelemetry(...)` + `UseOtlpExporter()`; same `OTEL_EXPORTER_OTLP_ENDPOINT/HEADERS` env vars locally (Aspire dashboard) and in prod (Grafana Cloud/Axiom/Honeycomb).

### Gaps
- Could not verify current (late-2026) maturity of `OpenTelemetry.Instrumentation.EntityFrameworkCore` (stable vs beta) or whether ASP.NET Core 10 emits spans natively without the contrib package.
- Did not verify whether `@vercel/otel` auto-propagates `traceparent` to non-Vercel hosts by default (it has a `propagateContextUrls`-style option per memory; unverified).
- Next.js `instrumentation-client.ts` (client-side instrumentation hook) not covered by the fetched page.

## 2. Backends and pricing for a small app; self-host vs SaaS

### Takeaway
For a solo developer, the generous SaaS free tiers make self-hosting unnecessary: Grafana Cloud Free (50 GB logs + 50 GB traces + 10k metric series + 50k frontend sessions, 14-day retention) is the most complete all-in-one; Axiom (very large free ingest) and Honeycomb (20M events/month) are strong alternatives for logs/traces. Self-hosted SigNoz/ClickStack only makes sense if you already run a VPS and want data in the EU on your own box.

### Cited Findings
- **Grafana Cloud Free**: metrics 10k active series; logs 50 GB/mo; traces 50 GB/mo; profiles 50 GB/mo; all 14-day retention; Frontend Observability 50k sessions + 10k replay sessions/mo; Synthetics 100k API + 10k browser test executions/mo; k6 500 VU-hours; 3 active users; 3 IRM (incident/on-call) users; Application Observability 2,232 host hours. — [Grafana pricing](https://grafana.com/pricing/)
- **Grafana Cloud Pro**: $19/mo platform fee + usage; logs/traces/profiles $0.05/GB processed + $0.40/GB written + $0.10/GB retained; metrics $6.50 per 1k active series (10k included); Frontend Observability $0.75/1k sessions, $2/1k replay sessions; retention 13 months metrics, 30 days logs/traces. Enterprise needs $25k/yr commit. — [Grafana pricing](https://grafana.com/pricing/); [Grafana search result summary](https://grafana.com/products/cloud/pricing/)
- **Grafana "Agent Observability"** (LLM tracing/evals/guards): free tier 30k generations/mo + 25M tokens/mo for evals & guards; Pro from $1.50/1k generations and $2/1M eval tokens. — [Grafana pricing](https://grafana.com/pricing/)
- **Axiom**: Axiom's own materials state the first 1,000 GB/month ingest is always free (plus 100 GB-hours query compute, 100 GB storage), $0.12/GB thereafter; many aggregators still list an older 500 GB / 25 GB storage / 30-day "Personal" plan — conflicting. — [Axiom pricing](https://axiom.co/pricing); [Axiom blog: reimagining pricing (Apr 2025)](https://axiom.co/blog/reimagining-pricing); [Axiom startups](https://axiom.co/solutions/startups); conflicting: [usagepricing.com](https://www.usagepricing.com/blueprint/axiom)
- **Honeycomb Free**: 20M events/month, 60-day retention, 2 triggers; Pro entry price conflicting ($130/mo per Honeycomb's page snippet vs $150 per third parties); legacy Pro plans grandfathered until 2026-12-31. — [Honeycomb pricing](https://www.honeycomb.io/pricing); [last9 Honeycomb pricing](https://last9.io/blog/honeycomb-pricing/); [Pydantic Logfire vs Honeycomb](https://pydantic.dev/logfire/vs-honeycomb)
- **SigNoz Cloud Teams**: $49/mo minimum (down from $199) including $49 usage; logs/traces $0.30/GB (15-day retention), metrics $0.10/M samples; third parties report higher per-GB rates at longer retention ($0.40 at 30d … $1.40 at 1y) — unverified on official page; 30-day trial; self-host is open source. — [SigNoz pricing](https://signoz.io/pricing); [SigNoz blog: Teams at $49](https://signoz.io/blog/cloud-teams-plan-now-at-49usd/); [SigNoz FAQ](https://signoz.io/faqs/log-management-platforms-cost-comparison)
- **Better Stack**: free tier 10 monitors & heartbeats, 3-minute checks, 1 status page; paid from ~$29/mo; Better Stack also has a separate error-tracking product (one comparison cites 100k exceptions/mo free). UptimeRobot free: 50 monitors at 5-min intervals. — [Better Stack uptime pricing](https://betterstack.com/uptime/pricing); [Better Stack vs UptimeRobot](https://betterstack.com/community/comparisons/better-stack-vs-uptimerobot/); [Better Stack vs GlitchTip](https://betterstack.com/community/comparisons/better-stack-vs-glitchtip/)
- Uptrace publishes a cross-vendor pricing comparison page (useful for the report writer to cross-check). — [Uptrace: Observability tools pricing comparison 2026](https://uptrace.dev/comparisons/observability-tools-pricing)

### Inferences
- At Chapp's likely scale (hundreds to low thousands of users), total telemetry will be well under 5 GB/month, so every SaaS free tier above suffices; choose on UX and breadth, not price. Grafana Cloud Free covers logs+traces+metrics+frontend RUM+synthetic uptime+on-call in one account at $0.
- Honeycomb is best-in-class for trace exploration but has no logs-first UX; Axiom is the cheapest at scale for logs; Datadog/New Relic are overkill and bill per host/user.
- Self-hosting (SigNoz, ClickStack/HyperDX, Grafana LGTM stack via `grafana/otel-lgtm` docker image) costs a VPS (~€5–20/mo) plus maintenance time; the main reason to do it would be keeping all data on an EU server you control. Grafana Cloud offers EU regions (not re-verified this session).
- Keep everything behind OTLP so the backend is swappable by changing env vars.

### Gaps
- Did not fetch Datadog, New Relic (100 GB/mo free historically), Azure Monitor/Application Insights (~$2.30/GB historically, 5 GB free), HyperDX/ClickStack cloud, or Uptrace pricing in this session — figures in parentheses are from prior knowledge and unverified for late 2026.
- Grafana Cloud EU region availability on free tier not re-verified.

## 3. Error tracking (Sentry, GlitchTip, alternatives) and session-replay privacy

### Takeaway
Sentry's free Developer plan (5k errors, 50 replays, 1 user) with `@sentry/nextjs` and `Sentry.AspNetCore` is the lowest-friction choice; GlitchTip (Sentry-SDK-compatible, MIT, free self-host or 1k events hosted free) is the budget/EU-self-host alternative. Session replay should be off or heavily masked by default given GDPR.

### Cited Findings
- Sentry Developer (free): 5,000 errors/month, 1 user, 50 session replays/month; Team ~$26/mo (annual), Business ~$80/mo; a new-user promo of 5,000 replays/mo for 3 months is reported. Figures mostly from third-party summaries — verify on Sentry's page. — [Sentry pricing](https://sentry.io/pricing/); [Activepieces Sentry pricing 2026](https://www.activepieces.com/blog/sentry-pricing-2026-developer-team-business-plans); [PricingSaaS: Sentry](https://pricingsaas.com/companies/sentry)
- GlitchTip hosted free: up to 1,000 events/month, unlimited projects/members; paid $15/mo (100k), $50/mo (500k), $250/mo (3M); quota shared across errors, uptime checks, performance transactions; self-hosting free/MIT with no caps. — [GlitchTip pricing](https://www.glitchtip.com/pricing); [Better Stack: Sentry vs GlitchTip](https://betterstack.com/community/comparisons/sentry-vs-glitchtip.md)
- Grafana Cloud Free includes Frontend Observability with 10k replay sessions/month (an alternative to Sentry replay). — [Grafana pricing](https://grafana.com/pricing/)

### Inferences
- Sentry SDKs for Next.js and .NET both support OTel interop and distributed tracing headers; using Sentry for errors + Grafana/Honeycomb for traces is common, but for a solo dev, consider Sentry for errors only (disable performance/tracing in Sentry to stay within free quotas) and OTel for traces.
- Self-hosted Sentry is heavy (many containers, Kafka/ClickHouse; prior knowledge suggests ≥16 GB RAM recommended) — not worth it for a solo dev; GlitchTip self-host is the light option.
- Session replay of a learning app captures typed answers and potentially personal data; enable mask-all-text/inputs, sample low, and gate behind consent. Highlight.io was acquired by LaunchDarkly (2025, prior knowledge) — treat as not a standalone option.

### Gaps
- Sentry's official page content (exact current quotas, EU data residency on free plan) not directly fetched.
- Self-hosted Sentry minimum hardware requirements not verified this session.

## 4. Structured logging in .NET (Serilog vs MEL + OTel), levels, PII redaction

### Takeaway
Use `Microsoft.Extensions.Logging` (`ILogger`) with source-generated `[LoggerMessage]` methods and the OTel logging provider as the default; Serilog remains fine (and has an OTLP sink) if you want its enrichers/sinks, but it's no longer required to get structured logs into an OTel backend.

### Cited Findings
- .NET OTel uses `ILogger<T>` as its logging API, and OTel collects/exports logs alongside traces/metrics via OTLP. — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)
- Aspire ServiceDefaults configures logging export via OTel along with tracing/metrics. — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)

### Inferences
- Levels: Information for request summaries and business events (e.g., "ReviewSessionCompleted"), Warning for handled-but-unexpected (LLM retries, rate limits), Error for failures needing attention; Debug off in prod. Filter noisy categories (`Microsoft.AspNetCore`, `Microsoft.EntityFrameworkCore.Database.Command`) to Warning.
- PII: never log emails, raw user answers, or LLM prompts containing user text at Information level; log user IDs as pseudonymous IDs. `Microsoft.Extensions.Compliance.Redaction` (data classification + redactors, part of dotnet/extensions) exists for this — from prior knowledge, not verified this session.
- Logs correlate with traces automatically when emitted inside an `Activity` (TraceId/SpanId attached).

### Gaps
- No source fetched comparing Serilog vs MEL in 2026, nor on `Microsoft.Extensions.Compliance.Redaction` / `Microsoft.Extensions.Telemetry` maturity. The report writer should treat the redaction package recommendation as unverified.

## 5. Product & learning analytics (PostHog, Plausible, Umami, DIY), metrics, schema, GDPR

### Takeaway
Keep learning-specific metrics (review accuracy, FSRS retention vs target, items learned, streaks) in Chapp's own Postgres — the existing usage tracking is the right foundation — and add PostHog EU Cloud (1M free events/month, Frankfurt hosting) for funnels, retention cohorts, feature flags and experiments, configured cookieless or behind consent. Plausible/Umami are only page-view analytics and add little for a logged-in learning app.

### Cited Findings
- PostHog free tier: first 1M product-analytics events/month, no card, 1 project, 1-year retention; pay-as-you-go $0 base, 6 projects, 7-year retention; ~$0.00005/event from 1–2M; identified events with person profiles cost more (~$0.000198 in first paid tier). EU (Frankfurt) or US hosting chosen at signup. — [PostHog pricing](https://posthog.com/pricing); [PostHog FAQ](https://posthog.com/faq); [PostHog EU](https://posthog.com/eu)
- PostHog cookieless mode: `cookieless_mode: "on_reject"` (cookieless after banner rejection) or `"always"` (no banner); must enable in project settings; trades away detail. Cookieless mode drops `identify()`, session replay, surveys, persistent feature flags, GeoIP enrichment. — [PostHog docs: cookieless tracking](https://posthog.com/docs/privacy/cookieless-tracking); [Probo blog (2026-05-27)](https://probo.com/blog/2026-05-27-posthog-cookie-banner-gdpr-ccpa-compliance)
- PostHog's own GDPR guidance: if using cookies for logged-out users, use a cookie banner; recommends PostHog Cloud EU. — [PostHog GDPR docs](https://posthog.com/docs/privacy/gdpr-compliance.md)
- Legal caveat: cookieless methods do not automatically remove EU consent/GDPR obligations; legality of cookieless tracking post-rejection is debated. — [Leadfeeder](https://www.leadfeeder.com/blog/marketing-analytics/cookieless-website-analytics/); [Captain Compliance](https://captaincompliance.com/education/does-rejecting-cookies-mean-rejecting-analytics-posthogs-cookieless-mode-tests-privacy-law/)
- Plausible: hosted from ~$9/mo for 10k pageviews; free self-hosted Community Edition (Docker + Postgres + ClickHouse). Umami: Cloud free 10k events/mo, Pro $20 for 1M events; self-host free with Postgres/MySQL; both cookieless by default. Figures from third-party comparisons. — [DreamHost guide (Oct 2026)](https://www.dreamhost.com/guides/umami/analytics-bill-vs-umami-server/); [dev.to Plausible vs Umami](https://dev.to/selfhostingsh/plausible-vs-umami-which-analytics-tool-3595)
- Duolingo's growth model is a Markov model breaking DAU into user states; simulations showed a 2% MoM improvement in **CURR** (Current User Retention Rate) had the largest DAU impact; companion metrics NURR (new), RURR (resurrected). — [Duolingo blog: growth model](https://blog.duolingo.com/growth-model-duolingo/); [Lenny's Newsletter: How Duolingo reignited user growth](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)
- Third-party (AppMagic, not company-disclosed) Duolingo retention benchmarks: D1 37.8%, D7 20.8%, D30 12.0%, D90 9.1%, D365 6.8%. — [Udonis blog](https://www.blog.udonis.co/mobile-marketing/mobile-apps/duolingo)

### Inferences
- Metric set for Chapp (computable from own DB + events):
  - Engagement: DAU/WAU/MAU, DAU/MAU stickiness, sessions/day, session length, study minutes/day.
  - Retention: D1/D7/D30 cohort retention; Duolingo-style user states (new, current, at-risk, dormant, resurrected) with CURR/NURR/RURR; streak survival curve (P(streak ≥ n)).
  - Learning: review accuracy by item type/HSK level; items introduced vs items "mature"; FSRS measured retention vs requested retention (calibration — if target 0.9 and observed 0.82, the scheduler parameters are off); review backlog / overdue count; time-per-review.
  - Funnel: signup → first lesson started → first lesson completed → first review session next day (D1 activation); exercise start → completion drop-off per exercise type (grammar choice practice, character workspace, games); why-missed reason chip usage.
- Event schema: one append-only `events` table (`event_id`, `occurred_at` UTC, `user_id` pseudonymous, `anonymous_id`, `session_id`, `event_name` in `object_action` snake_case e.g. `review_answered`, `lesson_completed`, `properties` JSONB, `app_version`, `schema_version`), with a tracking plan doc listing allowed events/properties. Review-level data (card id, rating, elapsed ms, FSRS state before/after) belongs in a domain table, not the analytics stream, because the scheduler needs it anyway.
- DuckDB or Postgres materialized views are enough for these analytics at Chapp's scale; ClickHouse is unnecessary.
- GDPR: first-party analytics on logged-in users can typically rest on legitimate interest for strictly service-improvement metrics, but non-essential cookies/local storage identifiers still require ePrivacy consent; document in privacy policy, sign DPAs with any SaaS (PostHog EU, Sentry, Grafana), honor deletion requests across the event store. (Legal interpretation, not verified with a source — flag for the report.)

### Gaps
- Did not find Duolingo engineering posts specifically on learning-quality metrics (e.g., their "Birdbrain"/half-life regression evaluation) in this session.
- No authoritative EU DPA guidance fetched on whether analytics for logged-in users needs consent.

## 6. LLM observability (Langfuse, Helicone, Phoenix, OpenLLMetry, OTel GenAI semconv)

### Takeaway
Langfuse (open source, OTel-based, EU region, free Hobby 50k units/month) is the best fit to track prompts/versions, token cost, latency and evals; emit spans following OTel GenAI semantic conventions so the same traces can also flow to Grafana/Honeycomb — but note those conventions are still "Development" (not stable) as of late 2026.

### Cited Findings
- Langfuse Cloud: Hobby free 50k units/mo (units = traces, observations, scores), 30-day data access, 2 users; Core $29/mo (100k units, 90 days, unlimited users); Pro $199/mo (3 yrs, SOC2/ISO reports); overage $8/100k units; EU, US and Japan regions on all plans; open source and self-hostable for free; "based on OpenTelemetry" with OTel ingestion on all plans. — [Langfuse pricing](https://langfuse.com/pricing)
- OTel GenAI semantic conventions moved out of the core semconv registry to a separate repo `open-telemetry/semantic-conventions-genai`; the opentelemetry.io pages now just point there. — [opentelemetry.io GenAI page](https://opentelemetry.io/docs/specs/semconv/gen-ai/); [GitHub semantic-conventions-genai](https://github.com/open-telemetry/semantic-conventions-genai)
- Status: `gen_ai.provider.name` (Required) and the GenAI span conventions carry a **Development** badge; no evidence of Stable status as of Dec 2026; a third-party (Dash0) dates the repo move to v1.42.0 on 2026-06-12 (unconfirmed); blogs claiming "stable" conflict with primary sources. — [GenAI spans doc (raw)](https://raw.githubusercontent.com/open-telemetry/semantic-conventions-genai/main/docs/gen-ai/gen-ai-spans.md); [GenAI metrics doc](https://raw.githubusercontent.com/open-telemetry/semantic-conventions-genai/main/docs/gen-ai/gen-ai-metrics.md); [Dash0 explainer](https://www.dash0.com/knowledge/opentelemetry-genai-semantic-conventions-explained); [dev.to: "not stable yet"](https://dev.to/azena-ai/opentelemetrys-genai-semantic-conventions-are-not-stable-yet-heres-what-actually-shipped-in-2026-3mke)
- Grafana Cloud's Agent Observability offers LLM tracing/evals on its free tier (30k generations/mo). — [Grafana pricing](https://grafana.com/pricing/)

### Inferences
- For Chapp's LLM features (e.g., explanations, sentence generation, grading free-text answers): record per call `gen_ai.request.model`, `gen_ai.usage.input_tokens/output_tokens`, latency, prompt template name+version, feature name, user tier, cache hits, and cost (computed from a price table in config). Keep prompt/completion content capture opt-in and redacted, since prompts can contain learners' input.
- In .NET, `Microsoft.Extensions.AI` `UseOpenTelemetry()` emits GenAI-semconv spans (prior knowledge, unverified this session); Langfuse can ingest those via its OTLP endpoint, so no vendor SDK lock-in is needed.
- Use Langfuse prompt management + datasets for offline evals (e.g., a fixed set of Chinese sentences with expected grading) before shipping prompt changes; add an admin cost dashboard (tokens/day, €/active user).

### Gaps
- Helicone, Arize Phoenix and OpenLLMetry (Traceloop) pricing/status not fetched this session. (Prior knowledge: Phoenix is open-source/self-hostable and OTel/OpenInference-based; Helicone is a proxy-based gateway with free tier; OpenLLMetry is Traceloop's OTel instrumentation library.) Unverified for late 2026.
- Exact attribute names for token-usage metrics (`gen_ai.client.token.usage`, `gen_ai.client.operation.duration`) not confirmed from the fetched pages.

## 7. SLOs, alerting, uptime, health checks, dashboards; feature flags & experimentation

### Takeaway
A solo developer needs only: `/health` (readiness incl. DB) and `/alive` endpoints, an external uptime check with a status page, 2–3 SLO-style alerts (availability, p95 latency of the review API, error-rate spike) routed to phone/email, and one dashboard. Grafana Cloud Free covers synthetics, alerting and IRM; PostHog covers feature flags/experiments in the same tool as analytics.

### Cited Findings
- Aspire ServiceDefaults can add `/health` and `/alive` endpoints out of the box. — [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel)
- Grafana Cloud Free: 100k API synthetic checks/mo, 3 IRM users (on-call/incident), plus SLO features listed on pricing. — [Grafana pricing](https://grafana.com/pricing/); [Grafana pricing ?pg=slo](https://grafana.com/pricing/?pg=slo)
- Better Stack free: 10 monitors/heartbeats at 3-min interval + 1 status page; UptimeRobot free: 50 monitors at 5-min. — [Better Stack vs UptimeRobot](https://betterstack.com/community/comparisons/better-stack-vs-uptimerobot/)
- Honeycomb Free includes 2 triggers (alerts). — [last9 Honeycomb pricing](https://last9.io/blog/honeycomb-pricing/)
- PostHog feature flags depend on persistence; cookieless mode disables persistent feature flags, so flags for logged-in users should be evaluated with the user ID (server-side or after login). — [Probo: PostHog feature flags & cookie consent (2026-08-05)](https://www.probo.com/blog/2026-08-05-posthog-feature-flags-cookie-consent)

### Inferences
- Suggested SLOs: 99.5% monthly availability of `/api` (≈3.6 h error budget), p95 < 500 ms for review-submit endpoint, LLM-endpoint p95 < 8 s with graceful degradation; alert on burn rate rather than single spikes.
- Also add a heartbeat monitor for any background jobs (e.g., nightly FSRS optimization, backups).
- Feature flags: PostHog (flags + experiments, free tier includes flag requests — not verified) is the simplest since it shares user identity with analytics; GrowthBook (open source, warehouse-native, can run on Postgres) is the alternative if experiments should be computed from Chapp's own event table; OpenFeature as an abstraction is optional at this scale. Note small user counts make A/B tests underpowered — prefer before/after with guardrail metrics.

### Gaps
- GrowthBook and OpenFeature (.NET/JS SDK status) not researched in this session.
- PostHog feature-flag free quota (historically 1M requests/mo) not verified for late 2026.
