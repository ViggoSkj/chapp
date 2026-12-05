# Chapp overhaul: decision plan

This turns the research report ([Chapp app overhaul plan.md](Chapp%20app%20overhaul%20plan.md)) into a fixed plan. It has three parts:

1. **Decisions:** every open choice, its options, the trade-offs, a recommendation, and the phase that needs it settled.
2. **Work plan:** numbered work items per phase, each with a deliverable, a done check, dependencies and a size.
3. **Already decided:** the owner's earlier decisions, which this plan keeps as they are.

Sizes are rough focused-work estimates, not calendar time: **S** = up to 1 day, **M** = 2–5 days, **L** = 1–2 weeks.

Each decision has a **Chosen** line. Until it is filled in, the recommended option applies.

---

## Part 1 — Decisions

### Decisions needed before Phase 0 ends

#### D1. How to make GitHub match production

Production runs code that is on neither GitHub `main` (Concepts, Journey/Roadmap, grammar choices, readiness, `practice_work` queue).

| Option | What it means | Pros | Cons |
|---|---|---|---|
| **A. Reconcile branch + reviewed merge** | Put the deployed release sources on `reconcile/rel-1201`, diff it against `main`, merge after review | Drift is visible and reviewed; nothing is lost | 1–3 days of reading diffs |
| B. Overwrite `main` with the release | Commit the release sources straight onto `main` | Fastest | Anything on `main` but not deployed is silently dropped |
| C. Leave as is, tag releases only | Keep releasing from snapshots, add tags | No work now | Drift continues; every later phase builds on the wrong base |

**Recommended: A.** **Chosen:** _____

#### D2. Backend platform (Neuron or standalone ASP.NET Core)

The backend is a .NET 8 module inside the Neuron gateway, and .NET 8 support ended on 10 Nov 2026. Work item P0-6 checks whether Neuron can load .NET 10 modules, and that result narrows this choice.

| Option | What it means | Effort | Pros | Cons |
|---|---|---|---|---|
| A. Stay on Neuron for good | Upgrade the module to .NET 10 inside Neuron | Low | Keeps accounts, admin privilege, Android QR transfer | HTML-scraped login stays; no built-in OpenAPI or health checks; only works if Neuron supports .NET 10 |
| **B. Stay now, migrate route by route later (Phase 4)** | Keep Core and Persistence free of Neuron code; Nginx moves one route at a time to a new ASP.NET Core 10 app; login moves last | Medium, spread out | Low risk; features keep shipping; supported until Nov 2028 | Two hosts run side by side for a while |
| C. Migrate right after Phase 0 | Same as B, but started before the XP work | Medium–high now | Removes the unsupported runtime quickly | Delays XP and the new UI by about 1–2 months |
| D. Rewrite the backend from scratch | New codebase | Very high | Clean slate | Throws away a mature, tested core loop; drift risk all over again |

**Recommended: B if Neuron runs .NET 10, otherwise C.** **Chosen: B.** Stay on Neuron now and migrate route by route in Phase 4. If P0-6 finds Neuron can't run .NET 10, the migration moves up to straight after Phase 0.

#### D3. CI and releases

| Option | What it means | Pros | Cons |
|---|---|---|---|
| **A. GitHub Actions in both repos, release only tagged images** | Build and test on every push; Docker images pushed to GHCR from tags | Every deploy maps to a commit; no tarball scripts | Neuron's HttpRouter dependency has to be vendored or packaged first |
| B. CI for tests only, keep manual releases | Actions run tests; deploy stays scripted | Less setup | Drift can come back through manual releases |

**Recommended: A.** **Chosen:** _____

### Decisions needed before Phase 1

#### D4. What spaced repetition schedules

| Option | What it means | Pros | Cons |
|---|---|---|---|
| **A. FSRS for Chapp's own items; Anki keeps vocabulary** | One `review_items` table with FSRS state for patterns, grammar points, measure words and missed details | Fits the rule that Anki content is never stored; replaces 5 scattered review mechanisms; fixes reviews disappearing | FSRS was benchmarked on flashcards, not sentence patterns |
| B. FSRS for everything, vocabulary included | Chapp schedules words per skill (reading, listening, writing) | One system; works without Anki | Duplicates Anki; breaks the no-Anki-storage rule; much bigger job |
| C. Simple fixed intervals, but stored on the server | Keep the "due after 2 days" style rules, moved into one table | Simplest | Weaker scheduling; tuned by hand forever |

**Recommended: A.** **Chosen: A.** FSRS schedules Chapp's own items, and Anki keeps vocabulary.

#### D5. FSRS implementation (only if D4 is A or B)

| Option | Pros | Cons |
|---|---|---|
| **A. Port the small py-fsrs core to C#, with its test vectors** | Full control; checked against the reference library's tests | About 2–3 days of work |
| B. FsrsSharp NuGet package | Quickest | Few users; maintenance unknown |
| C. ts-fsrs in Next.js | Official library | Moves scheduling to the frontend; goes against "server owns answer truth" |

**Recommended: A.** **Chosen:** _____

#### D6. How XP is stored

| Option | What it means | Pros | Cons |
|---|---|---|---|
| A. Compute on every read | The pure `rules_version` function runs over the full history each time | Simplest; matches the XP plan's first wording | Progress already takes 586 ms and the daily plan 992 ms at 10k answers; this would get worse |
| **B. Compute when the answer is saved** | The same function writes per-answer XP rows and a daily total in the same database transaction; a rules change triggers a recompute job | Fast reads; XP is still defined by one function | One more table and a backfill job |

**Recommended: B.** The XP plan already allows this "if reads get slow", and they already are. **Chosen:** _____

#### D7. Grammar games

| Option | What it means | Pros | Cons |
|---|---|---|---|
| **A. Server checks the answers for the games that become menu exercises; retire the rest** | Games feed into "Choose the correct form" and "Put events in order"; the correct answer is only sent after submission | Ends the answer leak; history kept on the server; can earn XP | The duplicate games go |
| B. Keep all games in the browser, give them no XP | Leave as they are | No work | Answer leak stays; history stays in `localStorage` |
| C. Move all 9 games to server checking | Keep every game | Nothing is removed | Maintains overlap the 8-exercise menu meant to remove |

**Recommended: A.** **Chosen:** _____

#### D8. Database migrations

| Option | Pros | Cons |
|---|---|---|
| A. Small home-made runner for the existing dated SQL scripts | No new dependency | Code you have to write and maintain |
| **B. An existing SQL-script runner library (e.g. DbUp)** | Mature; uses plain SQL files as they are | New dependency (its licence and maintenance were not checked in the research) |
| C. Switch to EF Core migrations | Standard tooling | Means bringing in EF Core, which the repo deliberately avoids |

**Recommended: B, or A if you want no new dependency.** Whichever runner is chosen, every overhaul release must preserve existing data. When storage changes, transfer affected records during deployment, apply pending migrations at startup before serving requests, or use both as needed. **Chosen:** _____

#### D9. API contract between frontend and backend

| Option | Pros | Cons |
|---|---|---|
| **A. `openapi.json` kept in the backend repo; frontend types generated with openapi-typescript and openapi-fetch; CI fails on drift** | Works under Neuron now; the ASP.NET Core host can generate the file later | The file is maintained by hand until then |
| B. Generate TypeScript types from the C# DTOs | No separate spec | Ties the frontend to one generator; doesn't describe routes |
| C. No contract, as now | No work | The XP fields on every answer response are the riskiest API change in the plan |

**Recommended: A.** **Chosen:** _____

### Decisions needed before Phase 2

#### D10. AI model provider

OpenAI (`gpt-6-luna`) does all the text work today; ElevenLabs does speech.

| Option | What it means | Pros | Cons |
|---|---|---|---|
| A. Stay on OpenAI | Only add the time limit and cost logging | No migration | No comparison data; current cost unknown |
| B. Switch to Claude | Rewrite the 5 adapters' prompts and schemas | Official .NET SDK with built-in tracing; low prices (Haiku 5.5 $0.10/$0.50 per MTok) | Grading has to be validated again; switching on a guess |
| **C. Provider-neutral gateway + 150-item test set; pick per task by measured results** | Both providers sit behind one interface; the eval compares false-accept rate, construction accuracy, latency and cost | Decided on your own data; can mix models (cheap one for grading, stronger one for explanations) | Building the eval takes 2–4 days |

**Recommended: C.** Keep ElevenLabs in every option, because its character timestamps drive the audio highlighting.

**Chosen: the provider is pluggable and the owner picks it.** Every model call goes through the D11 gateway. Provider and model are set per task in configuration: exercise generation, grading, explanations, companion chat and definitions. Switching is then a config change, not a code change. OpenAI ships configured as today, with a Claude implementation added next to it. The P3-5 test set becomes an optional comparison tool, not a gate.

#### D11. AI gateway interface

| Option | Pros | Cons |
|---|---|---|
| **A. `Microsoft.Extensions.AI` `IChatClient`** | Provider-neutral; both OpenAI and the Anthropic SDK plug into it; adds tracing | Learning a new abstraction |
| B. Keep the hand-written `OpenAiTransport`, add a time limit and logging | Least change | Locks in OpenAI; a second provider means a second transport |
| C. Semantic Kernel | Many features | Heavier than Chapp needs |

**Recommended: A.** **Chosen:** _____

#### D12. Error tracking

| Option | Cost | Pros | Cons |
|---|---|---|---|
| **A. Sentry (Developer plan)** | Free: 5k errors/month, 1 user | Best Next.js and .NET SDKs | US/EU SaaS; replays must mask typed answers |
| B. GlitchTip, self-hosted | Free (MIT) | Data stays on your server | One more service on a VM that is short on disk |
| C. Logs only | Free | Nothing new to run | Errors go unnoticed |

**Recommended: A.** **Chosen:** _____

#### D13. Uptime monitoring

| Option | Free tier |
|---|---|
| **A. UptimeRobot** | 50 monitors |
| B. Better Stack | 10 monitors + status page |
| C. Grafana Cloud synthetic checks | Included in the free tier (fits if D15 is B) |

**Recommended: A, or C if you choose Grafana in D15.** **Chosen:** _____

### Decisions needed before Phase 3

#### D14. Dictionary and pinyin source

Today every definition and pinyin reading is generated by AI and cached.

| Option | Pros | Cons |
|---|---|---|
| **A. CC-CEDICT + Unihan + ivankra/hsk30 HSK 3.0 list** | Free; 125k entries; can check AI output; enables "% of HSK n known" | CC BY-SA: credit the source and share changed entries (have a lawyer check before going commercial) |
| B. Keep AI-generated definitions | No work | Costs money per lookup; nothing to check correctness against |
| C. Licensed commercial dictionary | Higher-quality definitions | Cost and licence negotiation; not researched |

**Recommended: A.** **Chosen:** _____

#### D15. Tracing and metrics

| Option | Cost | When |
|---|---|---|
| A. None for now; extend the usage pipeline only | Free | — |
| **B. OpenTelemetry → Grafana Cloud free tier; Aspire Dashboard locally** | Free: 50 GB logs, 50 GB traces, 14 days | Phase 4, or earlier if latency problems show up |
| C. OpenTelemetry → local Aspire Dashboard only | Free | Development only |

Under Neuron, request spans have to start in the `UsageResource` wrapper; standard ASP.NET Core instrumentation only applies after the D2 migration. **Recommended: B in Phase 4, C from now on for local development.** **Chosen:** _____

#### D16. Product and learning analytics

| Option | Pros | Cons |
|---|---|---|
| **A. Extend Chapp's own Postgres usage pipeline** | Already built, content-free, sits next to the learning data | Funnels and cohorts have to be built by hand |
| B. Add PostHog EU Cloud | Funnels, cohorts and feature flags ready-made; 1M events/month free | Another vendor and GDPR consent questions; adds little at the current user count |

**Recommended: A.** **Chosen:** _____

### Decisions for Phase 4 and later

#### D17. Sign-in (only if D2 is B, C or D)

| Option | Pros | Cons |
|---|---|---|
| **A. ASP.NET Core Identity with cookies, Next.js as the go-between** | Simplest; no external vendor; httpOnly same-site cookie | Password reset and email have to be built |
| B. External provider (Clerk, Auth0, Entra External ID) | Passkeys and social login ready-made | Monthly cost at scale; vendor lock-in |
| C. Keep Neuron accounts and bridge sessions | No account migration | Keeps the HTML-scraped login |

**Recommended: A, with a period where both old and new sessions are accepted.** **Chosen:** _____

#### D18. Audio storage

| Option | Pros | Cons |
|---|---|---|
| A. Keep TTS audio in Postgres (`sentence_sounds`) | No change | Fills the disk (471 MiB free after one release) and bloats backups |
| **B. S3-compatible object storage, keyed by content hash** | Frees disk and backup space; can sit behind a CDN | One more service |
| C. Files on a local disk volume | Simple | Same disk problem |

**Recommended: B. Do it earlier, in Phase 0b, if disk space is still tight.** **Chosen:** _____

#### D19. Hosting

| Option | Cost | Pros | Cons |
|---|---|---|---|
| **A. Keep the single VM with Docker Compose** | Current cost | Works; cheapest | You run the server yourself |
| B. Managed platform (Railway, Fly.io) | About $20–60/month | Less server work | Solves no current problem |
| C. Azure Container Apps | Highest for an always-on app | Azure tooling | Cost |

**Recommended: A.** **Chosen:** _____

#### D20. Android client (MAUI 0.6.5)

| Option | Pros | Cons |
|---|---|---|
| **A. Freeze it until Phase 4** | Focus stays on the web app | Android falls behind on features |
| B. Keep it in step with every API change | Feature parity | Doubles the client work |
| C. Replace it with an installable web app (PWA) | One codebase | Loses native features; QR transfer has to be rebuilt |

**Recommended: A, then decide B or C in Phase 4.** **Chosen:** _____

#### D21. Who the app is for (vocabulary boundary)

| Option | What it means |
|---|---|
| **A. Your own Anki deck only** | As now: only reviewed Anki cards enter practice |
| B. Anki, plus an HSK 3.0 list as the default for learners without Anki | Opens Chapp to other learners; needs D14 option A |
| C. Chapp keeps its own vocabulary with full FSRS | Turns into a standalone app; needs D4 option B |

**Recommended: A for now. Revisit before any public launch.** **Chosen: A.** Vocabulary comes only from your own Anki deck. D22 (payments) and a non-Anki vocabulary source stay deferred.

#### D22. Payments (only if Chapp earns money)

| Option | Notes |
|---|---|
| **A. Not now** | — |
| B. Paddle | Handles EU VAT for you; 5% + 50¢ |
| C. Stripe Managed Payments | Handles EU VAT for you; about 3.5% + Stripe's normal fees (third-party figure) |
| ~~Lemon Squeezy~~ | Closed to new sellers on 16 Nov 2026; stops processing 31 Mar 2027 |

**Recommended: A.** **Chosen:** _____

---

## Part 2 — Work plan

Each item: **ID · work · deliverable / done check · depends on · size.**

### Phase 0 — Freeze and reconcile (goal: one source of truth)

| ID | Work | Done when | Depends on | Size |
|---|---|---|---|---|
| P0-1 | Create `reconcile/rel-1201` in both repos from the deployed release sources | Branches pushed; diffs against `main` open as PRs | D1 | S |
| P0-2 | Review and merge the reconcile PRs; tag the deployed revision `v-rel-1201` | `main` = what runs in production | P0-1 | M |
| P0-3 | Commit the uncommitted frontend work (roadmap, grammar choice practice, choice options, Playground theme) on a feature branch on top of P0-2 | Branch builds | P0-2 | S |
| P0-4 | Inspect the 2026-12-02 "attempt reflections" release and add it to `main` | Known whether why-missed reasons are already stored | P0-2 | S |
| P0-5 | Vendor or package Neuron's HttpRouter so the backend builds without a sibling checkout | `dotnet build` works in a clean clone | — | S–M |
| P0-6 | Check whether Neuron can load a .NET 10 module (build a test module and load it) | Yes/no answer, which settles D2 | P0-5 | S |
| P0-7 | GitHub Actions: frontend build, unit tests and mocked Playwright; backend build and MSTest on a Postgres 17 container | Green CI on `main` in both repos | P0-2, P0-5, D3 | M |
| P0-8 | Release pipeline: tagged commit → image on GHCR → deploy | The deployed image maps to a commit; tarball scripts retired | P0-7 | M |

### Phase 0b — Close known defects (goal: stop leaks and stalls)

| ID | Work | Done when | Depends on | Size |
|---|---|---|---|---|
| P0b-1 | Add a deadline covering the full OpenAI response, so a stalled reply can't hold a lock | A test with a stalled stream times out and frees the lock | P0-2 | S |
| P0b-2 | Make `/exercises/{id}/sound` refuse to return answer audio until the question is answered | The Nov 5 and Nov 14 review item is closed with a test | P0-2 | S |
| P0b-3 | Make the "Don't know" grade durable, so an interruption doesn't trigger a paid AI call | Test passes | P0-2 | S |
| P0b-4 | Fix the usage tracking: add `/games`, `/grammar`, `/study`, `/roadmap`, `/concepts` to the page list; file companion streaming under its own route | Admin `/usage` shows these pages | P0-2 | S |
| P0b-5 | Make `/status` check the database (the release already has a `ReadinessController`) + set up the uptime monitor | Monitor alerts when the database is down | D13 | S |
| P0b-6 | Error tracking in the frontend and backend | A test error shows up in the dashboard | D12 | S |
| P0b-7 | Upgrade the `System.Security.Cryptography.Pkcs` dependency in the repo, not just on the host | The dependency scan is clean | P0-7 | S |
| P0b-8 | Free disk space (prune images and logs; plan the move in D18) | At least 5 GB free (suggested target) | — | S |

### Phase 1 — Data foundation (goal: the server owns every answer and every schedule)

| ID | Work | Done when | Depends on | Size |
|---|---|---|---|---|
| P1-1 | Migration runner for the dated SQL scripts, with a version table and support for the upgrade path specified in D8 | CI builds a fresh database and upgrades a populated database from the previous release. Learners can still access their saved work and practice history after the upgrade | D8 | S–M |
| P1-2 | API contract (`openapi.json`) + generated TypeScript types; CI fails on drift | Frontend components use the generated types | D9, P0-7 | M |
| P1-3 | Server checking for the choice and ordering exercises; the correct answer is sent only after submission | No answer appears in any response before submission (tested) | D7 | M–L |
| P1-4 | Typed grammar tables; grammar content moved out of the HTTP project into content data | No grammar data in `EvidenceRepository` JSON | P1-1 | M |
| P1-5 | `review_items` table with FSRS state; ratings come from the grade and response time; replaces the newest-100 rule, the browser-local reviews and the scattered pattern schedules | One store for everything that is due; nothing disappears before it is due (tested) | D4, D5, P1-1 | L |
| P1-6 | Rewrite the Progress and daily-plan queries to work on whole sets at once instead of one query per row | Under 200 ms at 10k answers (suggested target) | P1-1 | M |
| P1-7 | Store each learner's timezone; streaks and daily goals use the learner's day instead of UTC | Test across midnight in different timezones | P1-1 | S |
| P1-8 | Architecture tests that keep the module boundaries (Practice, Review, Progress/XP, Content, AI, Analytics, Identity) | CI fails on a boundary breach | P0-7 | S |

### Phase 2 — XP and the new interface (goal: XP plan steps 1–2)

| ID | Work | Done when | Depends on | Size |
|---|---|---|---|---|
| P2-1 | XP function with `rules_version`, run when an answer is saved; per-answer XP rows + daily totals + recompute job | Recompute gives the same totals as the live writes | D6, P1-5, P1-6 | M–L |
| P2-2 | `GET /xp` + an `xp {amount, pending, breakdown[]}` block on answer responses (Translate, Choose the form, Write a reply) | In the contract; frontend shows it | P2-1, P1-2 | M |
| P2-3 | Store why-missed reasons as codes plus free text | Reasons visible in the admin view | P0-4 | S–M |
| P2-4 | New streak rule ("Don't know" alone doesn't count), rest days, daily goal setting (50/150/300, default 150) | Rules tested | P1-7, P2-1 | M |
| P2-5 | AI gateway: one `IChatClient`-based interface for all model calls; provider and model chosen per task in configuration; OpenAI and Claude implementations both registered; versioned prompts; tokens, latency and cost stored on every call + an admin cost view | Switching a task's provider is a config change; a test runs one task on each provider | D11, P0b-1 | M–L |
| P2-6 | Playground theme + Workbench (B) layout with the XP level card | Shipped behind a feature flag, then on for everyone | P2-2 | L |
| P2-7 | Two weeks of data collection for tuning XP (needs P0b-4) | XP per active minute measured per exercise | P2-1, P0b-4 | — |

### Phase 3 — Consolidated practice (goal: 8-exercise menu + one Review inbox)

| ID | Work | Done when | Depends on | Size |
|---|---|---|---|---|
| P3-1 | Spot the difference, Rewrite, Put events in order | Live, server-graded, earning XP | P1-3, P2-1 | L |
| P3-2 | Single Review inbox on top of `review_items` | Failed queue, shuffle, revisit and game review retired | P1-5 | M |
| P3-3 | One grading rubric for every adapter, with a separate score per answer part; cache verdicts by exercise + normalised answer | All adapters return the same structure | P2-5 | M |
| P3-4 | Two-step why-missed: compute the difference in code, then the model explains only those edits, using the why-missed chips as labels | Labels stored and fed into review items | P3-3, P2-3 | M |
| P3-5 | (Optional) 150-item Mandarin test set from your saved answers, runnable against any configured provider | One command reports false-accept rate, accuracy, latency and cost per provider, to help you choose | P2-5 | M |
| P3-6 | Import CC-CEDICT, Unihan and HSK 3.0; check AI-generated Chinese against them; add "% of HSK n known"; add an attributions page | Character panel uses the dictionary; generated Chinese is checked | D14 | M–L |
| P3-7 | Tune XP from the P2-7 data; check for farming of easy repeats | `rules_version` 2 released and recomputed | P2-7 | S–M |
| P3-8 | Retire the old exercise catalogue entries | Only the 8 exercises remain in the menu | P3-1, P3-2 | S |

### Phase 4 — Platform and depth (goal: long-term footing)

| ID | Work | Done when | Depends on | Size |
|---|---|---|---|---|
| P4-1 | Move routes to ASP.NET Core 10 one by one (Nginx switches each route; login last) | Supported runtime until Nov 2028; no HTML-scraped login | D2, D17 | L+ |
| P4-2 | Move audio to object storage | `sentence_sounds` holds keys, not audio bytes | D18 | M |
| P4-3 | OpenTelemetry tracing from browser → Next.js → backend → database | One trace covers a full answer submission | D15 | M |
| P4-4 | Tone and detail listening drill (e.g. 七 vs 4), adaptive pinyin, character-component panel | Shipped | P3-6 | L |
| P4-5 | Android decision and follow-up | D20 settled | D20 | — |
| Later | Speaking practice, AI conversation tutor, vocabulary source for learners without Anki | Separate decisions, after D21 | — | — |

---

## Part 3 — Already decided (kept as is)

From `XP-PLAN.md` and earlier design work, nothing reopened:

- XP comes only from grades (scores under 0.25 earn nothing), split over five tracks: Reading, Listening, Writing, Grammar, Revisit.
- Big bonuses for fixing a miss after a gap and for keeping a grammar pattern.
- "Don't know" alone doesn't keep the streak; rest days: one per seven days, at most two.
- Daily goal choices 50/150/300, default 150. P3-7 checks it for farming of easy repeats.
- The Study workspace earns no XP; no XP preview computed only in the frontend; no leaderboards; no badges for raw counts.
- Playground look and Workbench (B) layout; one random Chinese font per sentence; why-missed chips.
- 8-exercise menu, starting with Spot the difference, Rewrite and Put events in order.

## Critical path

P0-1 → P0-2 → P0-5 → P0-6 (settles D2) → P0-7 → P1-1 → P1-5 → P2-1 → P2-2 → P2-6 → P3-1

Phase 0b can run alongside Phase 0 once P0-2 is merged. P3-5 (the AI test set) and P3-6 (dictionary import) can start any time after P2-5 and don't block the menu work.
