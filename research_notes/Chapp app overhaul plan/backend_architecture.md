# Backend Architecture for the Chapp ("Neuron") .NET Backend Overhaul

Research date: 2026-12-03. Scope: target architecture and migration approach for a small/solo-team .NET backend serving a Next.js 16 / React 19 frontend (exercises, SRS reviews, server-side XP/progress, analytics, admin reports).

Context for the report writer: the user's auto-memory shows an existing XP plan at `chapp-backend-overhaul/XP-PLAN.md`. I did not read it; the XP sections below are generic and should be reconciled with that plan.

---

## 1. Overall shape: modular monolith vs microservices; vertical slices vs Clean/Onion; module boundaries

### Takeaway
For a solo or small team, the current consensus is one deployable modular monolith with enforced module boundaries (schema per module in one database) and vertical slices inside each module. Microservices are an extraction you make later, only when measured pressure justifies it.

### Cited Findings
- Milan Jovanović's July 2026 guide defines a modular monolith as one deployable app with explicit, enforced module boundaries, usually one database and one transaction boundary, and calls boundary design "the most important design decision." — [Milan Jovanović, Modular Monolith Architecture in .NET (2026-07-10, updated 2026-07-14)](https://milanjovanovic.tech/blog/modular-monolith-architecture-dotnet.md)
- Same guide: each module owns its data, logic and API surface. Modules may share one physical database but should own their schema/tables and expose behavior rather than letting other modules query their tables. "Avoid direct references to another module's entities or DbContext." — [Jovanović, Modular Monolith guide](https://milanjovanovic.tech/blog/modular-monolith-architecture-dotnet.md)
- Cross-module communication: use an application-facing interface (public contract) for synchronous work and integration events for reactions that can happen later. The outbox pattern is linked for the dual-write problem. — [Jovanović, Modular Monolith guide](https://milanjovanovic.tech/blog/modular-monolith-architecture-dotnet.md)
- Enforce boundaries with architecture tests, and test cross-module behavior with system integration tests. — [Jovanović, Modular Monolith guide](https://milanjovanovic.tech/blog/modular-monolith-architecture-dotnet.md)
- Extract a microservice only on measured pressure: independent scaling, a separate team or release cadence, a security/compliance boundary, or different availability requirements. "Extractability alone is not a reason." — [Jovanović, Modular Monolith guide](https://milanjovanovic.tech/blog/modular-monolith-architecture-dotnet.md)
- The modular monolith answers the "macro" question (how to split the system into modules), and vertical slice architecture answers the "micro" question (how to organize code by feature inside a module). (Feb 2026) — [Jovanović, Where Vertical Slices Fit Inside the Modular Monolith](https://www.milanjovanovic.tech/blog/where-vertical-slices-fit-inside-the-modular-monolith-architecture)
- Jovanović publishes a free vertical-slice template targeting .NET 10 (also works on .NET 8/9), and a VSA guide last updated July 2026. — [VSA template](https://milanjovanovic.tech/templates/vertical-slice-architecture); [VSA complete guide](https://www.milanjovanovic.tech/blog/vertical-slice-architecture-dotnet)
- Worked example of a modular monolith with vertical slices in .NET (shipments/stock/carriers modules). — [Anton Martyniuk, Building a Modular Monolith with VSA](https://antondevtips.com/blog/building-a-modular-monolith-with-vertical-slice-architecture-in-dotnet)
- Microsoft's "On .NET Live" covered Clean Architecture vs vertical slices vs modular monoliths, but it is a video and the search gave no written detail. — [Microsoft Learn show](https://learn.microsoft.com/en-us/shows/on-dotnet/on-dotnet-live-clean-architecture-vertical-slices-and-modular-monoliths-oh-my)

### Inferences
- Recommended shape for Chapp: one ASP.NET Core host ("Neuron.Api") referencing module projects, or folders if the team prefers fewer projects. Each module has its own Postgres schema and its own DbContext (or one DbContext per schema), plus a small `*.Contracts` surface. Candidate modules, mapped to the user's list:
  - **Identity**: users, sessions, roles (admin flag), external logins.
  - **Content/Dictionary**: characters, words, sentences, grammar points, audio references, search. Mostly read-heavy and admin-edited, so a good fit for caching.
  - **Practice/Exercises**: exercise definitions and generation, answer submission and grading. This module writes the **answer/review event log**.
  - **Scheduling/SRS**: FSRS card state per user-item, due queues. Updated from answer events.
  - **Progress/XP**: XP ledger, levels, streaks, daily goals. Derived from answer events.
  - **Analytics**: page/usage events, admin reports. Append-only and write-heavy, and must be isolated so it cannot slow core flows.
  - **AI** (if present): LLM-backed hints/explanations behind an interface, rate-limited and with cost tracking.
- Practice → SRS → XP is the hot path. Running it in-process with the same DB transaction (Practice writes the event; SRS and XP projections updated in the same transaction or via an in-process domain event) is the simplest correct design for a small team. Use the outbox only for side effects that leave the transaction (emails, analytics fan-out, AI calls).
- Inside modules, use vertical slices (one folder per use case: endpoint + request/response + handler + validator). Avoid a full Clean/Onion layering (Domain/Application/Infrastructure/Web projects per module). That layering multiplies project count and indirection with little benefit at this size. Keep a rich domain model only where invariants are real (FSRS scheduling, XP rules).
- Enforce boundaries with NetArchTest or ArchUnitNET tests (for example, "Practice must not reference Progress internals"). The package names are my suggestion; the cited guide only says "architecture tests".

### Gaps
- I did not fetch Kamil Grzybek's or Derek Comartin's (CodeOpinion) material directly; the recommendations above rest mainly on Jovanović's 2026 guides plus community examples.
- No source specific to learning apps on where to draw the SRS vs Progress boundary; that boundary is my inference.

---

## 2. Current .NET platform choices (late 2026): .NET 10/11, minimal APIs vs controllers, Aspire, EF Core 10, Native AOT, libraries

### Takeaway
Target **.NET 10 LTS** (supported to Nov 14, 2028). .NET 11 (STS, released Nov 10, 2026) has the same end-of-support date, so either works, but LTS is the conventional pick. Use the built-in OpenAPI generator (Swashbuckle is no longer the default), EF Core 10 with Npgsql, and Aspire 13.x for local orchestration. Avoid MediatR/MassTransit v9 unless you accept their commercial licenses.

### Cited Findings
- **.NET 11 shipped Nov 10, 2026** as an STS release with two years of support. .NET 10 LTS end of support is Nov 14, 2028, the same date as .NET 11. **.NET 8 and .NET 9 reached end of support on Nov 10, 2026.** C# 15 is the default for .NET 11. — [InfoQ, .NET 11 release](https://infoq.com/news/2026/11/dotnet-11-release); [.NET blog announcement](https://devblogs.microsoft.com/dotnet/?p=61205); [.NET Support Policy](https://dotnet.microsoft.com/platform/support-policy)
  - OUTDATED FLAG: if Neuron is on .NET 8 or 9 it is now **unsupported** (no security fixes). Upgrading to .NET 10 is the first migration step regardless of the overhaul.
- Microsoft states that release quality is the same for LTS and STS; only the support length differs. — [.NET Support Policy](https://dotnet.microsoft.com/platform/support-policy)
- **OpenAPI**: ASP.NET Core in .NET 10 generates OpenAPI 3.1 documents by default (JSON Schema 2020-12). `Microsoft.AspNetCore.OpenApi` has replaced Swashbuckle as the default. ASP.NET Core 11 moves to Microsoft.OpenApi 3.x (breaking), whereas .NET 10 uses 2.x. — [ASP.NET Core 10 release notes](https://learn.microsoft.com/sr-latn-rs/aspnet/core/release-notes/aspnetcore-10.0?view=aspnetcore-8.0); [OpenAPI overview](https://learn.microsoft.com/aspnet/core/fundamentals/openapi/overview); [Breaking change: Microsoft.OpenApi 3.x in ASP.NET Core 11](https://learn.microsoft.com/aspnet/core/breaking-changes/11/microsoft-openapi-3x)
  - OUTDATED FLAG: tutorials using Swashbuckle `AddSwaggerGen` are legacy for new .NET 10 projects.
- The .NET blog published "API versioning in .NET 10 applications" (Apr 28, 2026). — [.NET Blog](https://devblogs.microsoft.com/dotnet/api-versioning-in-dotnet-10-applications/)
- **Aspire**: Aspire 13.0 (Nov 2025) dropped the ".NET" prefix (now just "Aspire"), repositioned itself as a polyglot app platform, added the `aspire do` pipeline for build/publish/deploy, and requires the .NET 10 SDK. It had breaking package renames. 13.1 (Dec 2025) added MCP integration and CLI improvements. — [InfoQ, Aspire 13](https://www.infoq.com/news/2025/11/dotnet-aspire-13-release); [Aspire blog, Aspire 13](https://devblogs.microsoft.com/aspire/aspire13/); [InfoQ, Aspire 13.1](https://www.infoq.com/news/2026/01/dotnet-aspire-13-1-release)
- **Aspire 13.5** (Aug 18, 2026): dashboard refresh and log/trace filtering, Interaction Service (file upload, progress dialogs), in-dashboard terminal (`WithTerminal()`, experimental), Kubernetes persistent volumes, `AsExistingIn...` for existing Azure resources, TypeScript AppHosts (`apphost.mts`). The CLI installs via WinGet/Homebrew/npm etc. Docker Compose is referenced as an existing deployment integration. — [Aspire blog, 13.5](https://devblogs.microsoft.com/aspire/?p=501); [GitHub releases](https://github.com/microsoft/aspire/releases)
- **EF Core 10**: named query filters (for example `HasQueryFilter("SoftDelete", ...)`, so you can disable one filter per query instead of all at once); complex types mapped to JSON columns via `ComplexProperty(...).ToJson()`; `ExecuteUpdate` into JSON columns when the JSON is mapped as complex types (not owned entities). Npgsql's EF 10 provider supports JSON complex types. — [Microsoft Learn, What's new in EF Core 10](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew); [Npgsql EF Core 10 release notes](https://www.npgsql.org/efcore/release-notes/10.0.html); [EF Core 10 breaking changes](https://learn.microsoft.com/en-ca/ef/core/what-is-new/ef-core-10.0/breaking-changes)
- **Library licensing changes** (OUTDATED FLAG for older tutorials): MediatR moved to dual licensing (RPL-1.5 / commercial) at v13 (July 2025); earlier versions stay MIT. MassTransit v9 is commercial; v8 stays open source with security patches reported "through at least end of 2026". Reported pricing (about $400/mo) is unverified. — [Jovanović, MediatR and MassTransit going commercial](https://milanjovanovic.tech/blog/mediatr-and-masstransit-going-commercial-what-this-means-for-you); [MediatR GitHub discussion #1105](https://github.com/LuckyPennySoftware/MediatR/discussions/1105); [graniluk, MassTransit commercial model](https://graniluk.github.io/posts/masstransit_getting_paid)
- Wolverine (MIT) is the most commonly suggested replacement, as both an in-process mediator and a messaging framework. One critique notes its smaller track record. Other options: Rebus (MIT), source-generated `Mediator`, FastEndpoints, or hand-written handlers. — [Medium, Wolverine as MassTransit alternative](https://medium.com/@babayevqocheli/wolverine-for-net-microservices-the-best-masstransit-alternative-571f9ef08fa2); [Code Maze, Wolverine](https://code-maze.com/dotnet-wolverine-library/); [Hashnode, MediatR vs Wolverine vs Brighter 2026](https://hashnode.com/posts/mediatr-vs-wolverine-vs-brighter-in-net-which-mediator-should-your-team-use-in-2026/69e23cf7a9b692286ee41328)

### Inferences
- **Minimal APIs vs controllers**: minimal APIs pair naturally with vertical slices (one endpoint per slice file via an `IEndpoint` registration pattern), get first-class treatment in the built-in OpenAPI generator, and are needed for AOT. Controllers remain fully supported, so if Neuron already uses controllers, migrate slice by slice rather than in one rewrite. Recommendation: minimal APIs + route groups per module + endpoint filters for validation.
- **Mediator**: for a solo dev, plain handler classes injected directly into endpoints (no mediator) are the simplest option. If pipeline behaviors are wanted, use Wolverine or a source-generated mediator, not MediatR v13+ (licensing).
- **Native AOT**: low relevance. EF Core has incomplete AOT support (precompiled queries are still experimental as far as I know; unverified this session), and a small always-on container gains little from AOT startup. Consider it only for scale-to-zero hosting where cold start matters.
- **Aspire**: worth using for local dev (one F5 starts Postgres, Redis/Valkey, the API, and optionally the Next.js app as a JS resource, with the OpenTelemetry dashboard). For production, treat Aspire's deploy targets as optional; a plain Dockerfile/container image is just as valid on Hetzner/Fly/Railway.

### Gaps
- Could not confirm current EF Core 10 Native AOT / precompiled query status.
- The Aspire 13.5 post does not mention Azure Container Apps or Next.js specifically. ACA deployment via `azd`/Aspire publishers existed in earlier Aspire versions but was not re-verified for 13.5.
- Did not verify current OpenAPI-to-TypeScript generator behavior with OpenAPI 3.1 documents (see section 4).

---

## 3. Database and Chinese full-text search

### Takeaway
PostgreSQL is the pragmatic default: cheapest managed options, JSONB, EF Core/Npgsql support, and extensions for CJK. For Chinese search in a dictionary-style app, the options rank: plain indexed columns + pg_trgm for English/pinyin; PGroonga for true CJK full-text inside Postgres; zhparser for word-segmented tsvector; Meilisearch (jieba + pinyin normalization) if you want a separate typo-tolerant search engine.

### Cited Findings
- **pg_trgm**: PGroonga's docs state pg_trgm disables non-ASCII support by default and so does not support Chinese/Japanese out of the box. A PostgreSQL mailing-list reply notes that pg_trgm is "fairly useless" for indexing mostly multibyte text, because its indexable unit is 3 bytes. — [PGroonga vs textsearch and pg_trgm](https://pgroonga.github.io/reference/pgroonga-versus-textsearch-and-pg-trgm.html); [pgsql mailing list](https://www.postgresql.org/message-id/2533.1568132505%40sss.pgh.pa.us)
- **PGroonga**: supports all languages and uses variable-size N-gram full-text search by default. In its own (vendor) benchmark it is faster than pg_trgm, and its index is larger. Its docs state "PGroonga index isn't crash safe" (may need REINDEX after a crash). — [PGroonga vs textsearch and pg_trgm](https://pgroonga.github.io/reference/pgroonga-versus-textsearch-and-pg-trgm.html); [PGroonga vs pg_bigm](https://pgroonga.github.io/reference/pgroonga-versus-pg-bigm.html); [PGroonga 3.0.0 announcement](https://www.postgresql.org/about/news/pgroonga-300-multilingual-fast-full-text-search-2621)
- **zhparser**: a Chinese segmentation parser built on SCWS. It plugs into native `to_tsvector`/`to_tsquery`, uses word-frequency dictionaries, and supports custom dictionaries. Documented mainly by Alibaba Cloud (PolarDB/AnalyticDB). — [Alibaba Cloud, zhparser](https://help.aliyun.com/en/polardb/polardb-for-postgresql/enable-zhparser-extension); [AnalyticDB full-text search](https://help.aliyun.com/en/analyticdb/analyticdb-for-postgresql/developer-reference/full-text-search-1)
- **Meilisearch**: its tokenizer Charabia handles Chinese with jieba dictionary segmentation, compatibility decomposition, and pinyin conversion/normalization. A known complaint is that pinyin normalization lets characters match pinyin queries, and users want exact character matches ranked first. Meilisearch recommends localized attributes for CJK and suggests hybrid (embedding) search where keyword tokenization is weak. — [Meilisearch language support](https://www.meilisearch.com/docs/learn/what_is_meilisearch/language); [Charabia README](https://docs.rs/crate/charabia/0.9.5/source/README.md); [Meilisearch product discussion #503](https://github.com/meilisearch/product/discussions/503)

### Inferences
- Chapp's search is mostly dictionary lookup: short queries in hanzi, pinyin (with or without tones) or English over roughly 100k entries (CC-CEDICT scale). Most of it can be served without a full-text engine:
  - hanzi: exact/prefix match on a btree index (`text_pattern_ops`), plus `LIKE '%字%'` for containment on a small table, or PGroonga if containment search gets slow;
  - pinyin: store a normalized, toneless, space-stripped column and index it (btree prefix + pg_trgm, which works fine on ASCII pinyin);
  - English glosses: native `tsvector` (English config) or pg_trgm.
  This keeps everything in one Postgres with no extra service. Add PGroonga only if you need fuzzy CJK containment search across sentences/examples. Check that the chosen managed host supports PGroonga/zhparser; many managed Postgres services do not allow arbitrary extensions, and that is an argument for self-hosted Postgres or Meilisearch.
- SQL Server: viable (and its full-text search has Chinese word breakers), but costlier to host and less common on cheap PaaS. SQLite: fine for local dev/tests and for very small single-node deployments, but weak for concurrent writes (answer log + analytics), and it gives up Postgres features (JSONB, partial indexes, extensions). Recommendation: PostgreSQL (17 or 18) everywhere, Testcontainers for tests.

### Gaps
- No independent three-way benchmark (pg_trgm vs PGroonga vs zhparser) on Chinese text; PGroonga's numbers are vendor-published.
- Found no Typesense CJK documentation in this session.
- Did not verify which managed Postgres providers (Neon, Supabase, Azure Flexible Server, Railway, Fly MPG) allow PGroonga/zhparser.
- Did not verify the latest PostgreSQL major version or release date.

---

## 4. Data modelling: append-only answer log + projections for XP, streaks, FSRS state

### Takeaway
Store every graded answer as an immutable "review event" row (append-only log) and keep **derived, mutable projections** (FSRS card state, XP ledger/totals, streak/day aggregates), updated in the same transaction as the event insert. Full event sourcing (rebuilding aggregates from events at read time, event-store frameworks) is unnecessary overhead for a small team. "Event log + projections" gets most of the benefits: replay, recalculation when XP rules change, analytics.

### Cited Findings
- FSRS libraries model exactly this split: `ReviewCard` returns both the updated card state and a **review log** entry. FSRS.Core is a C# port of py-fsrs (.NET 8, DI support, unit tests). FsrsSharp (v5.1.3) aims for API/data-model compatibility with py-fsrs 5.1.3 (low adoption: about 117 downloads of that version). There is no official C# binding from the open-spaced-repetition org; the official Rust crate fsrs-rs has bindings for C, Python, Node, Dart and PHP. — [FSRS.Core on NuGet](https://www.nuget.org/packages/FSRS.Core); [FsrsSharp on NuGet](https://www.nuget.org/packages/FsrsSharp); [open-spaced-repetition GitHub org](https://github.com/open-spaced-repetition); [fsrs-rs](https://docs.rs/crate/fsrs/5.2.0/source/README.md)
- The FSRS reference implementations (py-fsrs, ts-fsrs) are maintained by the open-spaced-repetition community. ts-fsrs could run in Next.js, but the server should own scheduling. — [ts-fsrs](https://github.com/remnoteio/ts-fsrs); [py-fsrs docs](https://docsearch.algolia.com/mcp/docs/repo/open-spaced-repetition/py-fsrs)
- EF Core 10 JSON complex types can hold per-card FSRS state or per-event payloads (exercise-specific details) in a JSON column with `ExecuteUpdate` support. — [What's new in EF Core 10](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew)
- HybridCache (GA March 2025) gives L1 in-memory + optional L2 distributed cache with stampede protection and tag invalidation. Stampede protection is per-process only. — [.NET Blog, HybridCache GA](https://devblogs.microsoft.com/dotnet/hybrid-cache-is-now-ga/); [ITNext, HybridCache stampede limits](https://itnext.io/how-hybridcache-prevents-cache-stampedes-in-asp-net-core-and-where-it-stops-4cb11f2e1f9a)

### Inferences
- Suggested schema (Postgres):
  - `practice.answer_events` (id uuidv7/bigint, user_id, item_id, exercise_type, mode [graded/ungraded workspace], is_correct, rating (FSRS Again/Hard/Good/Easy), response_ms, payload jsonb [chosen option, typed answer, "why missed" reason chips], client_ts, server_ts, idempotency_key UNIQUE). Insert-only; optionally partition by month as it grows.
  - `srs.card_state` (user_id, item_id, stability, difficulty, due, last_review, reps, lapses, state). Mutable projection updated per event. Index on (user_id, due) for the due queue.
  - `progress.xp_ledger` (event_id FK, user_id, amount, reason, rule_version) plus `progress.user_daily` (user_id, local_date, xp, answers, correct), from which streaks are computed. Optionally `progress.user_totals` (total_xp, level, current_streak, best_streak) as a single-row-per-user cache.
- Compute XP **at write time** (in the answer-submission transaction) by inserting a ledger row and upserting the daily/total rows. Reads are then O(1). Because the raw event log is kept, a rule change can be applied by a backfill job that recomputes the ledger with a new `rule_version`. This beats computing XP from all saved results at read time, which costs O(n) per request, and it beats Postgres materialized views, which refresh as a whole and cannot update incrementally per user without extensions.
- Streaks need the user's timezone (store it on the user). Compute "local_date" at write time.
- Use an idempotency key from the client on answer submission, so retries (flaky mobile networks, double-clicks) do not double-award XP.
- Analytics events: a separate append-only table (or schema) with minimal indexes, written in batches through a channel/background writer so page-view tracking never blocks requests. Admin reports query it directly, or via daily rollup tables populated by a scheduled job.
- Cache: HybridCache L1-only for content/dictionary reads at first. Add Redis/Valkey as L2 only when running more than one instance.

### Gaps
- Did not find authoritative published write-ups of how Duolingo/Anki/others model XP ledgers server-side; the schema above is engineering inference.
- No quality/maintenance assessment of the C# FSRS ports. Porting the roughly 300-line FSRS-6 algorithm from py-fsrs with its test vectors is a credible alternative.

---

## 5. API design between Next.js and .NET: OpenAPI + generated TS clients, BFF, versioning, auth, rate limiting

### Takeaway
Expose a REST API with the built-in .NET 10 OpenAPI 3.1 document and generate a typed TS client in the Next.js repo (openapi-typescript + openapi-fetch, or Orval if you want TanStack Query hooks). Have Next.js act as the BFF: the browser holds only an httpOnly same-site cookie, and server components / route handlers / server actions call .NET server-to-server. Keep auth simple: ASP.NET Core Identity (or a hosted provider) behind that cookie.

### Cited Findings
- .NET 10 serves OpenAPI 3.1 by default at `/openapi/v1.json` via `Microsoft.AspNetCore.OpenApi`. One guide recommends NSwag CLI or Kiota for client generation. — [Microsoft Learn OpenAPI overview](https://learn.microsoft.com/aspnet/core/fundamentals/openapi/overview); [Using OpenAPI documents](https://learn.microsoft.com/aspnet/core/fundamentals/openapi/using-openapi-documents); [dotnet-openapi skill guide](https://skills.sh/novotnyllc/dotnet-artisan/dotnet-openapi)
- API versioning guidance for .NET 10 was published on the .NET blog (Apr 2026). — [.NET Blog, API versioning in .NET 10](https://devblogs.microsoft.com/dotnet/api-versioning-in-dotnet-10-applications/)
- **BFF/token handling**: the IETF browser-based-apps draft recommends the BFF model, where tokens stay server-side and the browser holds a cookie. Duende's BFF framework packages this for ASP.NET Core (OIDC handler + cookie handler). Auth0's guidance agrees: BFF "keeps tokens where they belong: on the server." — [startdebugging.net, JWT vs cookie auth in ASP.NET Core 11 (Jun 2026)](https://startdebugging.net/2026/06/jwt-vs-cookie-authentication-in-aspnetcore-11/); [Duende BFF session handlers](https://docs.duendesoftware.com/bff/fundamentals/session/handlers/); [Auth0, BFF pattern with .NET](https://auth0.com/blog/backend-for-frontend-pattern-with-auth0-and-dotnet/)
- Next.js specifics: cookies are readable in Server Components, Route Handlers and middleware, and can only be *set* in Server Actions or Route Handlers. JWTs in headers are awkward for server-rendered navigation. — [DEV, JWT vs cookies in Next.js](https://dev.to/anurag112/jwt-vs-cookies-in-nextjs-what-should-we-really-use-for-authentication-603); [DEV, Next.js + ASP.NET Core cross-domain cookies](https://dev.to/sinjulmsbh/fullstack-authentication-with-nextjs-and-aspnet-core-over-secure-cross-domain-cookies-4i3g)
- ASP.NET Core Identity uses cookie auth by default; Auth0 discusses the cookies-vs-JWT dilemma for Identity. — [Auth0, Cookies, tokens, JWT: the ASP.NET Core Identity dilemma](https://auth0.com/blog/cookies-tokens-jwt-the-aspnet-core-identity-dilemma/)
- Tim Deschryver shows a YARP-based BFF with cookie auth (relevant if the BFF lives in .NET instead of Next.js). — [Secure your YARP BFF with cookie-based authentication](https://timdeschryver.dev/blog/secure-your-yarp-bff-with-cookie-based-authentication.md)

### Inferences
- Two viable auth topologies for Chapp:
  1. **Same-site cookie, .NET owns identity** (simplest): serve the API on `api.chapp.<domain>` and the frontend on `chapp.<domain>`. ASP.NET Core Identity API endpoints (`MapIdentityApi`) or custom endpoints issue an httpOnly, Secure, SameSite=Lax cookie scoped to the parent domain. Next.js server code forwards the cookie on server-to-server fetches; client-side fetches go via Next route handlers or directly with `credentials: 'include'`. No OIDC server needed. Add antiforgery/CSRF protection for cookie-authenticated POSTs (SameSite=Lax plus a custom header check).
  2. **Next.js owns the session** (Auth.js/Better Auth/Clerk) and calls .NET with a short-lived JWT the .NET API validates (`AddJwtBearer`). Good if you want social logins with minimal .NET work, but it splits identity across two codebases.
  OpenIddict/Keycloak/Duende are overkill for one first-party web client. Hosted IdPs (Auth0, Clerk, Entra External ID) trade cost and lock-in for less code. Entra External ID is attractive only if hosting on Azure anyway.
- Client generation: **openapi-typescript + openapi-fetch** (types only, tiny runtime, works in RSC/server actions) is the lightest fit for a Next.js App Router codebase. **Orval** if you want generated TanStack Query hooks/zod schemas. **Kiota/NSwag** generate heavier clients. Commit the generated `openapi.json` in the backend repo and run the generator in frontend CI, so a contract drift becomes a type error.
- Versioning: for a single first-party client deployed together, prefer additive, non-breaking changes plus a `/v1` route-group prefix. Introduce Asp.Versioning only when a breaking change must coexist (for example, a future mobile app).
- Rate limiting: built-in `Microsoft.AspNetCore.RateLimiting` middleware (since .NET 7) with per-user partitioned policies for auth endpoints (login/register), answer submission, and AI endpoints (cost control). Note that behind a proxy you must configure forwarded headers to partition by client IP.

### Gaps
- Did not fetch Next.js 16 official docs on authentication/BFF (data-access-layer guidance) or verify Better Auth/OpenIddict current status.
- Did not verify openapi-typescript/Orval handling of OpenAPI 3.1 output from .NET 10 (for example nullable/`type: [..., "null"]` and int64-as-string quirks). Test before committing.
- No current pricing gathered for Clerk/Auth0/Entra External ID.

---

## 6. Background jobs, messaging/outbox, caching, file/audio storage

### Takeaway
Start with `BackgroundService` + `System.Threading.Channels` for in-process work, and add one persistent scheduler only when needed. TickerQ (EF Core-based, Postgres-friendly) and Hangfire are both reasonable; Wolverine is the choice if you also want a mediator, a durable outbox and messaging in one MIT package. HybridCache for caching. S3-compatible object storage + CDN for audio.

### Cited Findings
- Hangfire's core targets SQL Server, with community storage packages for others (including Postgres); it is the general-purpose option with a dashboard and retries. Quartz.NET suits advanced calendar/cron rules and supports multiple DB backends. TickerQ uses EF Core persistence and is positioned as reflection-free/modern (comparison page written by its maker). — [TickerQ comparison (vendor)](https://tickerq.arcenox.com/comparison/comparison-other-libraries.html); [Code Maze, Quartz vs Hangfire](https://code-maze.com/chsarp-the-differences-between-quartz-net-and-hangfire/); [Anton Martyniuk, TickerQ](https://antondevtips.com/blog/tickerq-the-modern-dotnet-job-scheduler-that-beats-quartz-and-hangfire); [BoldSign, Hosted Services vs Hangfire vs Quartz](https://boldsign.com/blogs/aspnet-core-background-jobs-hosted-services-hangfire-quartz/)
- TickerQ 10.x has snapshots tested on PostgreSQL, SQL Server and SQLite (per a third-party package). — [Tickwork on NuGet](https://www.nuget.org/packages/Tickwork)
- Wolverine (MIT) covers both the in-process mediator and messaging, with transports for RabbitMQ, Azure Service Bus, SQS and Kafka. — [Code Maze, Wolverine](https://code-maze.com/dotnet-wolverine-library/)
- MassTransit v9 is commercial (see section 2). — [Jovanović](https://milanjovanovic.tech/blog/mediatr-and-masstransit-going-commercial-what-this-means-for-you)
- HybridCache: built on `IDistributedCache` (works with Redis, SQL Server, Garnet), with L1 in-process, stampede protection (in-process only) and tag-based invalidation. It works without an L2. — [.NET Blog HybridCache GA](https://devblogs.microsoft.com/dotnet/hybrid-cache-is-now-ga/); [Microsoft Learn HybridCache](https://learn.microsoft.com/aspnet/core/performance/caching/hybrid); [ITNext](https://itnext.io/how-hybridcache-prevents-cache-stampedes-in-asp-net-core-and-where-it-stops-4cb11f2e1f9a); [Jovanović on HybridCache](https://dev.to/milanjovanovictech/hybridcache-in-aspnet-core-new-caching-library-569j)

### Inferences
- Chapp's likely jobs: nightly analytics rollups, streak-reset/"streak at risk" notifications, XP backfills after rule changes, audio/TTS generation, dictionary imports. All are low-volume. A single persistent scheduler (TickerQ or Hangfire.PostgreSql) in the same process and Postgres covers them, with no broker needed.
- Outbox: only needed when a DB write must reliably trigger an external side effect. A minimal hand-rolled outbox table plus a polling `BackgroundService` is about 100 lines. Wolverine gives a durable outbox out of the box if you adopt it. Avoid RabbitMQ/Kafka entirely while you run a single deployable.
- Valkey is the Linux Foundation's BSD-licensed Redis fork and is protocol-compatible. HybridCache's Redis L2 should work with it, but this was not verified in a source (see Gaps).
- Audio storage: Cloudflare R2 (S3-compatible, no egress fees), Backblaze B2 + CDN, Hetzner Object Storage, or Azure Blob + Front Door/CDN if on Azure. Store only object keys in Postgres and serve via CDN URLs (public, content-addressed/immutable file names for TTS audio; presigned URLs for user uploads). Use the AWS S3 SDK against any S3-compatible provider to avoid lock-in.

### Gaps
- No source confirming Valkey compatibility with HybridCache/StackExchange.Redis; no current R2/B2 pricing collected.
- No independent benchmark of TickerQ vs Hangfire on Postgres.

---

## 7. Testing, CI/CD, hosting and costs, migrations, feature flags

### Takeaway
Test mostly at the HTTP boundary: xUnit v3 + `WebApplicationFactory<Program>` + Testcontainers PostgreSQL (shared per assembly) + Respawn for resets, plus unit tests for FSRS/XP rules and architecture tests for module boundaries. GitHub Actions builds the container image. For hosting, a single small VPS (Hetzner) with Docker Compose is cheapest. Railway or Fly.io give managed convenience for roughly $20-60/month for app + Postgres. Vercel for the Next.js frontend.

### Cited Findings
- Testcontainers provides `Testcontainers.XunitV3` (v4.11.0 on NuGet) with assembly-level shared fixtures. — [Testcontainers for .NET, xUnit docs](https://dotnet.testcontainers.org/test_frameworks/xunit_net/); [Testcontainers.XunitV3 NuGet](https://www.nuget.org/packages/Testcontainers.XunitV3)
- The common pattern is a `WebApplicationFactory<Program>` subclass implementing `IAsyncLifetime` that starts the container and overrides the connection string before host boot, migrates on startup, and resets with Respawn between tests. — [Jovanović, Testcontainers best practices](https://milanjovanovic.tech/blog/testcontainers-best-practices-dotnet-integration-testing.md); [Docker guide: Testcontainers .NET](https://docs.docker.com/guides/testcontainers-dotnet-getting-started/); [Vulthil SharedKernel testing docs](https://vulthil.github.io/Vulthil.SharedKernel/main/articles/testing.html)
- Hosting costs (treat as indicative; several sources are vendor-written):
  - A small app + Postgres priced across hosts: Railway Pro about $20-21/mo and DigitalOcean about $20/mo were cheapest managed; Render, Fly.io and Koyeb came to $35-59/mo; Hetzner's cheapest servers showed as unavailable in that comparison. (Published by Railway, not neutral.) — [Railway blog, Usage-based vs fixed pricing 2026](https://blog.railway.com/p/usage-based-vs-fixed-pricing-2026)
  - Fly.io shared-cpu-1x 1GB machine about $5.70/mo always-on; Fly Managed Postgres is billed separately. — [getdeploying, Fly.io vs Railway](https://getdeploying.com/flyio-vs-railway); [Fly.io, PaaS pricing compared](https://fly.io/learn/paas-pricing-compared/)
  - Azure Container Apps is consumption-priced per vCPU-second/GiB-second with a free monthly grant, so it is not a fixed-price option for an always-on app. — [danubedata, serverless container pricing 2026](https://danubedata.ro/blog/serverless-container-pricing-comparison-2026)
  - Solo-dev comparisons of Railway vs Render vs Fly.io (2026). — [devtoolpicks](https://dev.to/devtoolpicks/railway-vs-render-vs-flyio-for-solo-developers-in-2026-5ddf); [findstack](https://findstack.com/resources/railway-vs-render-vs-fly-io)
  - A May 2026 article references a Railway outage as a motivation for alternatives (reliability signal; details unverified). — [elest.io, Railway alternatives](https://landing.elest.io/best-railway-alternatives)

### Inferences
- **Test pyramid for Chapp**: (1) pure unit tests for FSRS scheduling, XP rules and streak math (deterministic, using `TimeProvider`/`FakeTimeProvider` for time); (2) HTTP integration tests per slice against real Postgres; (3) architecture tests; (4) contract check: CI regenerates `openapi.json` and fails if it differs from the committed file (a "snapshot" contract), and the frontend CI type-checks against it. Pact-style consumer-driven contracts are unnecessary with one consumer.
- **CI/CD (GitHub Actions)**: backend workflow = restore → build → test (Testcontainers works on ubuntu runners with Docker) → publish container (`dotnet publish /t:PublishContainer`, no Dockerfile needed) → push to GHCR → deploy (SSH + `docker compose pull && up -d` on Hetzner, or `flyctl deploy` / Railway GitHub integration). Frontend stays on Vercel with preview deployments.
- **Hosting recommendation**:
  - Cheapest/most control: Hetzner Cloud VPS + Docker Compose (API, Postgres with PGroonga if wanted, Caddy for TLS) + nightly `pg_dump` to object storage. This requires owning backups, patching and monitoring. Coolify/Dokploy can give a PaaS-like UI on it.
  - Least ops: Railway (app + Postgres in one project) or Fly.io (app) + a managed Postgres (Neon/Supabase/Fly MPG). Check extension support for CJK search.
  - Azure Container Apps + Azure Database for PostgreSQL Flexible Server: best Aspire/`azd` integration and Entra External ID adjacency, but typically the most expensive for an always-on small app.
  - Keep the API and DB in the same region as Vercel's functions region to minimize BFF latency.
- **Migrations**: EF Core migrations per module DbContext (separate migration history tables per schema). In CI, generate idempotent SQL scripts or migration bundles (`dotnet ef migrations bundle`) and run them as a separate deploy step before the new app version starts. Don't auto-migrate on startup in production. Follow expand/contract (add columns nullable → backfill → switch reads → drop old) so the old and new code can run concurrently during strangler migration.
- **Feature flags**: `Microsoft.FeatureManagement` (configuration/DB-backed) is sufficient for a solo dev. Expose flags to Next.js via a `/me/features` endpoint. OpenFeature + a hosted provider (Unleash/Flagsmith/PostHog) only if you want percentage rollouts and a UI.

### Gaps
- No current first-party Hetzner, Railway, Fly.io or Azure pricing pages fetched; the figures above come from secondary (sometimes vendor) comparisons and should be re-checked.
- Did not verify current `Microsoft.FeatureManagement` version/features or Respawn's xUnit v3 compatibility in official docs.

---

## 8. Incremental migration (strangler fig) so the existing app keeps working

### Takeaway
Run the new modular-monolith host alongside (or as an evolution of) the existing Neuron API behind a routing layer (YARP, or simply Next.js rewrites/BFF routing), and move endpoints module by module while sharing the same Postgres with expand/contract migrations. If Neuron is already ASP.NET Core, the cheapest "strangler" is usually in-place: restructure the existing solution into modules incrementally rather than standing up a second service.

### Cited Findings
- Microsoft documents incremental migration as an implementation of the Strangler Fig pattern for projects that must stay in production. The new ASP.NET Core app receives all requests and either handles them or proxies them to the old app via YARP. Step one is creating the new project alongside the old one and configuring YARP to forward to it. Technical debt that affects how the two apps share state should be addressed early. — [Microsoft Learn, Incremental migration overview](https://learn.microsoft.com/aspnet/core/migration/inc/overview); [Get started](https://learn.microsoft.com/aspnet/core/migration/inc/start); [Azure Architecture Center, Strangler Fig](https://learn.microsoft.com/azure/architecture/patterns/strangler-fig)
- Initially YARP forwards 100% of traffic to the legacy app, and routes are peeled off over time (third-party practitioner account). — [DEV, Strangler fig for .NET modernization](https://dev.to/blackthorn_vision_co/strangler-fig-pattern-for-net-modernization-how-it-works-in-a-real-production-system-i76)
- Jovanović links the strangler fig as the migration approach when extracting from a modular monolith. — [Modular Monolith guide](https://milanjovanovic.tech/blog/modular-monolith-architecture-dotnet.md)

### Inferences
- Suggested sequence for Chapp:
  0. **Safety net first**: upgrade to .NET 10 if not already (8/9 are EOL as of Nov 10, 2026); add characterization/integration tests (Testcontainers) around current endpoints; commit the current OpenAPI document as the baseline contract; add OpenTelemetry (Aspire service defaults) for before/after comparison.
  1. **Restructure in place**: introduce module folders/projects and Postgres schemas. Move existing tables into schemas with views or synonyms if needed, keeping endpoint routes identical. Add architecture tests.
  2. **Introduce the answer-event log** alongside the current answer storage (dual-write in the same transaction). Backfill events from the existing saved answer results. Build the XP/streak/FSRS projections from it, and verify them against current numbers (shadow-compare) before switching reads.
  3. **Migrate endpoints slice by slice** to minimal-API vertical slices, keeping URLs stable or adding `/v2` routes. The generated TS client in Next.js makes switching call sites a type-checked change. Use feature flags to flip the frontend to new endpoints per feature.
  4. **Auth last** (highest risk): keep existing auth until everything else is stable, then migrate to the chosen cookie/BFF model with a session-bridging period.
  5. Only if a separate service ever emerges (for example AI or analytics ingestion), place YARP or Next.js rewrites in front and route by path.
- Because Next.js is already a BFF-capable layer, path-based routing to old vs new backends can live in Next.js server code (`next.config` rewrites or route handlers) instead of adding YARP, which saves one moving part.

### Gaps
- I have not inspected the actual ChappBackend/Neuron repo (stack version, current schema, auth mechanism), so the migration steps are generic and must be validated against the real codebase and the existing `XP-PLAN.md`.
