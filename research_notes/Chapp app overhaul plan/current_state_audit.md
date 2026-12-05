# Chapp current-state audit (frontend, Neuron backend, overhaul plans)

Audit date: 2026-12-03. Local, read-only codebase audit; no web research was needed.

Source abbreviations used in links below:
- **FE** = frontend repo `D:/dev/chapp` (GitHub `ViggoSkj/chapp`, branch `main` = `origin/main` at `00aea9c`, plus uncommitted work).
- **BE** = shallow clone of GitHub `ViggoSkj/ChappBackend` at `7284e89` (2026-11-26), in `C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend` (scratch copy; may be cleared on reboot).
- **PLAN** = `C:/Users/viggo/Documents/ChatGPT/Mandarin app` (planning folder; contains `chapp-backend-overhaul/`, reviews, and a `work/` folder with release snapshots).
- **REL** = deployed release snapshot `PLAN/work/le-release-1201` (frontend + backend source of the 2026-12-01 release).

`gh` CLI is not installed on this machine; the backend was accessed with an anonymous `git clone --depth 1`, which succeeded.

**Most important cross-cutting finding:** the GitHub repositories are *behind* production. The deployed web app ("Mando") and backend include features (Concepts/practice focus, Journey/Roadmap, grammar choice + measure words, readiness endpoint, durable work queue, attempt reflections) whose source exists only in ad-hoc release snapshots under `PLAN/work/`, not in either GitHub `main`. Any overhaul must start by reconciling source of truth.

---

## 1. What features exist today?

### Takeaway
Chapp/"Mando" is a single-learner-oriented Mandarin practice app built around AI-generated sentences constrained to the learner's reviewed Anki vocabulary: translation (both directions), listening, a daily mixed plan, a failed-question retry queue, sentence-pattern spaced review, grammar lessons + 9 grammar "games", a study workspace, progress/goals, vocabulary browsing, a contextual AI companion, and admin usage analytics. There is also an Android (.NET MAUI) client. About 30 catalogue entries overlap heavily, which is what the overhaul targets.

### Cited Findings
**Navigation in FE (with uncommitted Roadmap link):** Overview; Practice group = Daily Q&A (`/practice`), Random learning (`/games`), Grammar practice (`/grammar`), Mandarin→English translation (`/sentences`), Listening (`/listening`); Explore = Study workspace (`/study`), Vocabulary, Progress, Learning roadmap (`/roadmap`, uncommitted); Manage = Connections, Usage, Anki reviews (labelled Demo) — [FE workspace.tsx](D:/dev/chapp/frontend/app/components/workspace.tsx)

**Sentence translation & listening**
- Mandarin→English (reading), English→Mandarin (writing), Listening (hear Mandarin, type English); Beginner/Intermediate/Advanced difficulty; all generated from reviewed Anki characters; AI feedback + 0–1 score; "Don't know" records a deterministic zero-score miss without an AI call — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>); [FE README "Real Daily practice"](D:/dev/chapp/frontend/README.md)
- One shared `SentenceExercise` component (492 lines) owns reading, daily and listening workflows with Ready→Generating→Answering→Submitting→Review states; idempotent generation/submission IDs retained across network failures — [FE EXERCISE-FLOWS.md](D:/dev/chapp/frontend/docs/EXERCISE-FLOWS.md)
- Listening: length sliders (3–5 … 36–60 Han chars) and a character-familiarity slider; transcript/pinyin/meaning hidden until reveal; replay at different speeds — [FE README "Live listening practice"](D:/dev/chapp/frontend/README.md); [BE docs/LISTENING-PRACTICE.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/LISTENING-PRACTICE.md)
- Five exercise layouts (Classic, Compact, Focus, Split, Immersive) stored in `localStorage` key `chapp.exercise-layout` — [FE EXERCISE-FLOWS.md](D:/dev/chapp/frontend/docs/EXERCISE-FLOWS.md)

**Review / SRS-like mechanisms (no flashcard SRS inside Chapp; Anki owns card scheduling)**
- Daily Q&A: pick a duration; backend `DurationPracticePlanner` builds a plan mixing directions, listening and due pattern reviews (`GET /daily-plan/session?minutes=`) — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>); [BE Planning/](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Core/Practice/Planning)
- Practice queue of failed questions (`GET /exercises/failed`), shuffle of latest 100 saved questions, "Practice this pattern" after a miss (`POST /attempts/{id}/pattern-practice`), scheduled sentence-pattern review (first due after 2 days, intervals grow with consecutive correct reviews; `POST /attempts/{id}/pattern-review`) — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>); [BE PracticeController.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Practice.Http/Controllers/PracticeController.cs)
- Personalized character weighting: newest 200 submissions, distinct exercises, errors raise weight, successes lower it, always inside reviewed Anki boundary — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md); [FE README "Personalized practice"](D:/dev/chapp/frontend/README.md)
- "Anki reviews" page is demo data only; live flashcard scheduling happens in Anki — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>)

**Grammar**
- Grammar lessons: Read for meaning (MCQ), Choose the matching sentence, Choose the measure word (question bank), Write your reply (AI checks meaning and pattern separately, hints/reveal model), Mixed review (pattern hidden), Spaced grammar review (3 independent correct answers over ≥2 days → first review 3 days later) — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>)
- In BE GitHub source the grammar catalogue is 5 hard-coded patterns (`time-place-action`, `contrast-but`, `because-result`, `first-then`, `conditional`) with hand-written scenes inside the HTTP project — [BE GrammarLessonsController.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Practice.Http/Grammar/GrammarLessonsController.cs); [BE GrammarRounds.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Practice.Http/Grammar/GrammarRounds.cs); [BE GeneratedGrammarPractice.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.AI.OpenAI/GeneratedGrammarPractice.cs)
- Measure words and grammar choices exist only in the deployed snapshot (`GrammarChoiceController`, `MeasureWordQuestions.cs`, `/grammar/choices/start|answer|progress`) — [REL GrammarChoiceController.cs](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/backend/ChapBackend.Practice.Http/Grammar/GrammarChoiceController.cs>)
- FE uncommitted work: `grammar/page.tsx` (+214/−44 lines), new `grammar/choice-practice.tsx` and shared `choice-options.tsx`; FE grammar page already calls `/grammar/activity`, which is not in BE GitHub but is in REL — [FE grammar/page.tsx](D:/dev/chapp/frontend/app/grammar/page.tsx); `git diff --stat` in FE

**Random learning games (9)** — Order a mini-story, Who did what?, Find the evidence (reading); Change one fact, Combine two thoughts, Repair a mistake (writing); Follow a voice message, Catch the small word, Predict and check (listening); mixed round; cross-skill pattern review with **browser-local** history (`localStorage` key `chapp.game-review.v1.<learner>`; due after 1 day on miss, 3 on success) — [FE games.tsx](D:/dev/chapp/frontend/app/components/games.tsx); [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>)

**Study workspace** (`/study`, ungraded): Text in focus, Test myself (character flip cards, Knew it / Practice again), Test meanings together (AI feedback on compound-meaning guesses); board stored per learner in browser storage `chapp-study-workspace-v1:<learner>`; never submits attempts — [FE README "Study workspace"](D:/dev/chapp/frontend/README.md); [FE study-workspace.tsx](D:/dev/chapp/frontend/app/components/study-workspace.tsx)

**Progress / goals / roadmap**
- `GET /progress`: submission totals, latest-valid-grade averages, questions needing practice, UTC current/best streak (counts any submission), 7/28-day charts, listening playback counts, median visible time-to-submit per mode, grading time — [FE README "Real Overview and Progress"](D:/dev/chapp/frontend/README.md); [BE TODO.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/TODO.md)
- Weekly study goals (`GET/POST /goals`) and an MCP "Get weekly review" tool — [BE docs/GOALS-AND-MCP.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/GOALS-AND-MCP.md); [BE ChappReviewMcpServer.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Mcp/ChappReviewMcpServer.cs)
- Learning roadmap: FE uncommitted `roadmap.tsx` calls `GET /roadmap`; REL backend has `JourneyController` with `/journey` and `/roadmap`; roadmap revisit lets you compare earlier/later answers ≥1 day apart — [FE roadmap.tsx](D:/dev/chapp/frontend/app/components/roadmap.tsx); [REL JourneyController.cs](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/backend/ChapBackend.Practice.Http/Journey/Controllers/JourneyController.cs>)
- Concepts (saved words/phrases/grammar as practice focus) exist in REL (`app/concepts`, `PracticeFocusController`, `chapp.practice_focus` table) but not in FE GitHub — [REL frontend app/](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/frontend/frontend/app>); [REL sql/2026-11-15-practice-focus.sql](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/backend/docker/server/sql/2026-11-15-practice-focus.sql>)

**Other:** Vocabulary browse/search of reviewed Anki expressions with refresh (`GET /vocabulary`); Connections page (account + read-only Anki status); login/logout; contextual lower-right AI companion with streaming replies and post-reveal character panels; optional pinyin component (`pinyin.tsx`, commit `6114ff8`); admin Usage report page — [FE COMPOSITION.md](D:/dev/chapp/frontend/docs/COMPOSITION.md); FE `git log --oneline -30`

**Android client:** separate .NET 10 MAUI app (v0.6.5 APK) with Today/Read/Write/Listen, grammar practice and random learning, account transfer by Neuron QR code — [PLAN work/android-0.6.5/Chapp.Android/README.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/android-0.6.5/Chapp.Android/README.md>); [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>)

**Feature history (FE `git log`, oldest→newest of last 30):** demo stickers → contextual chat & character exploration → real failed-question queue → "Don't know" → real Overview/Progress → Anki vocabulary → audio-timestamp highlighting → audio-first listening → shared practice settings → audio warm-up → simplified navigation → weekly goals → translation/daily QA/companion/next-exercise feedback → practice pace timing → streaming companion → pattern practice after mistake → Daily Q&A guidance → five layouts → usage analytics (`59f2d1a`) → docs → study workspace (`2e3dbea`) → grammar practice, mixed games, optional pinyin (`6114ff8`).

### Inferences
- The core learning loop (generate sentence from known vocab → free-text answer → AI grade → retry/pattern review) is mature and well-tested; grammar/games/study were added quickly later and are less integrated (browser-side state, hard-coded content, generic JSON evidence storage).
- "Review" is fragmented across at least five mechanisms (failed queue, shuffle, roadmap revisit, sentence-pattern schedule, grammar spaced review, browser-local game review) with different storage and rules — this is exactly what PRACTICE-MODES.md proposes to merge.

### Gaps
- Could not view the running production site; features in REL were identified from source folder/route names, not exercised.
- The 2026-12-02 "attempt reflections" release (`PLAN/work/reflection-release`, staged to `/srv/chapp/releases/attempt-reflections-20261202…`) was not inspected in detail; it may already implement part of the "why-missed" input.

---

## 2. How does the frontend talk to the backend?

### Takeaway
The browser calls the Neuron-hosted REST API directly at same-origin `/chapbackend-api/*` (Nginx routes it to Neuron; an optional Next rewrite exists for dev). Next.js route handlers are used only as a thin auth bridge (`/api/auth/login|logout`) that performs Neuron's nonce/proof login server-side and forwards an HttpOnly `HttpSessionID` cookie. Fetching is plain client-side `fetch` in `"use client"` components with React context providers; no data-fetching library, no generated client, no shared schema.

### Cited Findings
- `api<T>(path, body?)` wrapper: GET when no body, otherwise POST with JSON and `X-Chapp-Request: 1`; `credentials: "same-origin"`, `cache: "no-store"`; maps 401/403 to friendly messages; treats non-JSON responses as "service starting" (503) — [FE lib/api.ts](D:/dev/chapp/frontend/app/lib/api.ts)
- Client-generated UUIDv4 request IDs for idempotent generation/submission — [FE lib/api.ts](D:/dev/chapp/frontend/app/lib/api.ts); [FE EXERCISE-FLOWS.md](D:/dev/chapp/frontend/docs/EXERCISE-FLOWS.md)
- `next.config.ts`: `output: "standalone"`, `cacheComponents`, `partialPrefetching`; optional `CHAP_BACKEND_ORIGIN` rewrite of `/chapbackend-api/:path*` validated as a bare HTTP(S) origin — [FE next.config.ts](D:/dev/chapp/frontend/next.config.ts)
- Login bridge: fetches Neuron `/Login.md` for a nonce and domain by regex-scraping the HTML, computes SHA3-256(`user:domain:password`) then HMAC-SHA256 with the nonce, POSTs to Neuron `/Login`, forwards `HttpSessionID` cookie (adds `SameSite=Lax`); requires exact `Origin` and `X-Chapp-Request` — [FE lib/neuron-auth.mjs](D:/dev/chapp/frontend/app/lib/neuron-auth.mjs); [FE api/auth/login/route.ts](D:/dev/chapp/frontend/app/api/auth/login/route.ts)
- Server env: `CHAP_AUTH_ORIGIN` (internal Neuron), `CHAP_PUBLIC_ORIGIN` (browser origin) — [FE COMPOSITION.md](D:/dev/chapp/frontend/docs/COMPOSITION.md)
- Backend side: Neuron authentication supplies the subject; `ChappUserRegistrationMiddleware` resolves an existing learner binding per request (unknown logins never auto-provisioned; admins provision via `POST /chapbackend-api/admin/users`); writes require `X-Chapp-Request: 1` + exact-origin policy; admin router separately checks `Admin.Chapp` privilege — [BE docs/COMPOSITION.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/COMPOSITION.md); [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Provider tree: `RootLayout` → `AccountProvider` → `LearningSupportProvider` → `Workspace` (nav + `UsageObserver`) → route content; route `page.tsx` files are 5–10-line wrappers around client components — [FE COMPOSITION.md](D:/dev/chapp/frontend/docs/COMPOSITION.md); file sizes from `wc -l`
- Endpoints called by FE (from source grep): `/me`, `/login-completions`, `/status`, `/exercises`, `/exercises/{id}`, `/exercises/{id}/attempts`, `/exercises/{id}/events`, `/exercises/failed`, `/attempts`, `/attempts/{id}`, `/attempts/{id}/pattern-practice|pattern-review`, `/daily-plan/session`, `/goals`, `/progress`, `/vocabulary`, `/grammar/lessons|generate|check|progress|activity`, `/roadmap`, `/admin/usage?days=`, `/usage/events`, plus `/learning-help*` and sound endpoints via helpers — FE `grep` over `frontend/app`
- Full BE GitHub route list (prefix `/chapbackend-api`): GET `/me`, `/status`, `/progress`, `/goals`, `/vocabulary`, `/daily-plan`, `/daily-plan/session`, `/exercises/failed`, `/exercises/{id}`, `/attempts`, `/attempts/{id}`, `/grammar/lessons|progress|rounds`; POST `/login-completions`, `/exercises`, `/exercises/{id}/attempts|events|sound`, `/attempts/{id}/assessment-retries|pattern-practice|pattern-review`, `/goals`, `/events` (usage), `/grammar/generate|check|grade|sound`, `/learning-help`, `/learning-help/stream|character|sound`; admin: `/usage`, `/users` — grep of `[Http*]` attributes in [BE](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend)
- REL adds: GET `/journey`, `/roadmap`, `/grammar/choices/progress`; POST `/grammar/activity`, `/grammar/choices/start`, `/grammar/choices/answer`; a `ReadinessController`; `PracticeFocusController` — grep over [REL backend](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/backend>)
- History requests must send explicit `offset=0&limit=20` "with this router version" — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)

### Inferences
- The FE GitHub `main` calls endpoints (`/grammar/activity`, `/roadmap`) that do not exist in BE GitHub `main`, so the two GitHub repos are not mutually consistent; only the deployed snapshot pair is.
- No typed/shared API contract (OpenAPI or generated TS types) exists; response types are hand-declared inline in components (e.g. `type Lesson = {...}` in `games.tsx`), which makes the planned API changes (XP fields on every answer response) error-prone.
- Auth depends on scraping Neuron's login HTML — fragile to Neuron upgrades.

### Gaps
- No OpenAPI/schema file found in either repo; exact response shapes were not exhaustively enumerated.

---

## 3. Backend stack and structure

### Takeaway
"Neuron" is a Waher/TAG IoT Gateway host; ChapBackend is a **.NET 8 module library** (not a standalone ASP.NET app) loaded by Neuron, using the `Neuro.Networking.HttpRouter` controller router, a layered Parklet-style architecture (Core / HTTP boundaries / Persistence / integrations), hand-written repositories over **PostgreSQL 17** (no ORM; typed persisted models + explicit mappers; Neuron's file DB still holds auth/runtime settings), explicit SQL scripts instead of migrations, Docker Compose on a single VM behind Nginx, and MSTest tests. No CI pipeline was found.

### Cited Findings
- Projects: `ChapBackend` (composition root, module lifecycle, manifest), `ChapBackend.Core`, `ChapBackend.Practice.Http`, `ChapBackend.Auth.Http`, `ChapBackend.Admin.Http`, `ChapBackend.External.Http`, `ChapBackend.Authorization`, `ChapBackend.Http.Shared`, `ChapBackend.Persistence`, `ChapBackend.Integrations.ElevenLabs`, `ChapBackend.Integrations.Anki`, `ChapBackend.AI.OpenAI`, `ChapBackend.Grammar.Models`, `ChapBackend.Mcp`, `ChapBackend.Tutor` (separate dotnet global tool `chapp-tutor`), `ChapBackend.Tests` — [BE README.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/README.md); file listing
- "This is a .NET 8 Neuron module library, not a standalone ASP.NET server"; builds require a local checkout of `Neuro.Networking.HttpRouter` (default `C:\My Projects\Neuro.Networking.HttpRouter`) — [BE README.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/README.md); [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Conventions: `BusinessResult`/`BusinessResult<T>` for expected outcomes, request-scoped learner resolution in middleware, explicit response Hydrators, one type per file, XML docs, Waher `RuntimeSettings` instead of env vars, no automatic migrations or legacy readers — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Size: ~21.8k lines of C# in BE GitHub (7.1k in tests); REL backend ~27.2k lines C# — `wc -l` over `*.cs`
- `PracticeService.cs` is 743 lines; `PracticeDataSourceV1.cs` 405 lines — `wc -l`
- PostgreSQL tables (schema `chapp`): `users, questions, generations, answers, assessments, evidence, interactions, study_goals, character_definitions, usage_events, sentence_sounds`; REL adds `practice_focus` and `practice_work` (durable work queue) — [BE PostgresSchema.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Persistence/Storage/PostgresSchema.cs); [REL sql/](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/backend/docker/server/sql>)
- Schema changes are explicit SQL scripts applied manually (`docker/server/sql/2026-11-07-*.sql`); `PostgresCutover` is a one-time import, "not a general automatic migration runner" — [BE docs/PERSISTENCE.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/PERSISTENCE.md)
- Data semantics: immutable questions with `ExerciseKey` "code:version" and character-policy snapshot; append-only answers and assessment outcomes; provider outages are never classified as learner mistakes; accepted work survives browser disconnect — [BE docs/PERSISTENCE.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/PERSISTENCE.md); [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Deployment: Docker Compose services `neuron` (image `chapp-neuron`), `anki` (`chapp-anki`, a Python REST shim over an AnkiConnect-style collection process), `frontend` (`chapp-frontend`), plus `postgres:17-alpine` in `compose.postgres.yaml`; Nginx reverse proxy; single VM; Neuron runs as a child of a parent TAG Neuron — [BE docker/server/compose.yaml](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docker/server/compose.yaml); [BE docker/server/compose.postgres.yaml](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docker/server/compose.postgres.yaml); [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Releases are built and deployed by Python scripts and tarballs (`build-release.py`, `deploy-release.py`, 356-line `DEPLOYMENT-RUNBOOK.md`), with rollback images and pg_dump backups — [BE docker/server/](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docker/server); [PLAN backend-review/STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)
- Background work: usage recorder worker (2,048-event queue, batched idempotent inserts, hourly 90-day expiry) — [BE docs/USAGE-ANALYTICS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/USAGE-ANALYTICS.md); production (REL) also has a durable practice work queue ("Queued work resumed, expired claims became uncertain, duplicate inputs reused the result") — [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)
- Tests: MSTest 3.6; 158 backend tests passed against disposable PostgreSQL 17 at the 2026-11-15 release; PostgreSQL tests need `CHAPP_POSTGRES_TEST_CONNECTION` and are otherwise skipped/inconclusive — [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>); [BE docs/DEVELOPMENT.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/DEVELOPMENT.md)
- No `.github/` directory in BE clone (no GitHub Actions CI) — directory listing
- HTTPS was rolled out by 2026-11-15 (Secure HttpOnly cookie verified); legacy HTTP routes kept for older Android builds — [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)

### Inferences
- The stack is tightly coupled to the TAG/Neuron ecosystem (module installer, HttpRouter source checkout, Waher runtime settings, Neuron login). This raises onboarding cost and makes local dev/CI hard (a sibling router checkout is required to build).
- Deployment is artisanal: hundreds of one-off scripts in PLAN (`implement-*.py`, `deploy-*.py`, `verify-*.py`, tarballs, image .tar files) indicate releases are assembled from workspace snapshots rather than from a tagged Git commit, which explains the source drift.

### Gaps
- Did not inspect Neuron host version, Nginx config details, or the REL `practice_work` queue implementation.
- FE has no CI either (no workflow files seen in FE root); not exhaustively verified.

---

## 4. Content and data sources

### Takeaway
There is no bundled dictionary, HSK list, sentence corpus or stroke data. Content comes from (a) the owner's Anki collection (deck "Mandarin: Vocabulary, HSK Fav", reviewed cards only) read live via a read-only REST shim, (b) OpenAI-generated sentences/grammar items/explanations/character definitions, (c) ElevenLabs TTS with character timestamps, and (d) small hard-coded grammar scenes and a measure-word question bank.

### Cited Findings
- Anki selection: "Mandarin: Vocabulary, HSK Fav" mapped to Simplified, always intersected with `-is:new -is:learn` (owner decision 2026-10-31); only expression fields mapped, so no pinyin/definitions from Anki — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md); [FE README "Personalized practice and live Vocabulary"](D:/dev/chapp/frontend/README.md); [BE docker/server/ANKI.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docker/server/ANKI.md)
- Anki content must never be persisted (no expressions, note/card IDs) — only the chosen allowed-character policy and counts — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Sentences generated by OpenAI constrained to eligible characters; listening uses same generator with easier settings; structural checks reject padding/chants — [BE docs/LISTENING-PRACTICE.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/LISTENING-PRACTICE.md); [FE README](D:/dev/chapp/frontend/README.md)
- TTS: ElevenLabs `eleven_v4` via timestamp-capable dialogue endpoint, `language_code=zh`, native Mandarin voice, `eleven_multilingual_v2` refused; audio bytes + content type + per-character timings cached in `sentence_sounds` — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- Character definitions: AI-generated, cached durably (`character_definitions`) and in a 512-entry browser cache; "No bulk paid dictionary warm-up" — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md); [FE lib/character-cache.ts](D:/dev/chapp/frontend/app/lib/character-cache.ts)
- Grammar: 5 patterns with 4 hand-written scenes each in C#; generated grammar items via OpenAI using 80 random known expressions — [BE GrammarRounds.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Practice.Http/Grammar/GrammarRounds.cs); [BE GeneratedGrammarPractice.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.AI.OpenAI/GeneratedGrammarPractice.cs)
- Measure-word bank exists only in REL (`MeasureWordQuestions.cs`) — [REL Grammar/](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/le-release-1201/backend/ChapBackend.Practice.Http/Grammar>)
- FRONTEND-REQUIREMENTS: "The owner has not yet specified the dictionary provider" — [FE FRONTEND-REQUIREMENTS.md](D:/dev/chapp/frontend/FRONTEND-REQUIREMENTS.md)
- Fonts (uncommitted trial): Rubik + Noto Sans SC via `next/font/google`; owner wants one random Chinese font per sentence from a pool (Noto Sans SC 300/400/900, Noto Serif SC 300/900, Ma Shan Zheng, Long Cang) — [FE layout.tsx diff](D:/dev/chapp/frontend/app/layout.tsx); owner memory note `chinese-text-display.md`

### Inferences
- Every definition and pinyin is AI-generated on demand; there is no authoritative dictionary (e.g. CC-CEDICT) to validate against — a correctness and cost risk.
- The app's content universe is bounded by one person's Anki deck; multi-user use would need a different vocabulary source.

### Gaps
- No stroke-order data or handwriting features found in either repo.

---

## 5. Observability

### Takeaway
A purpose-built, content-free usage-analytics pipeline exists (browser events + Web Vitals + server request timings → PostgreSQL `usage_events`, 90-day retention, admin `/usage` report with JSON export). There is no error tracking service (e.g. Sentry), no distributed tracing, and no structured log aggregation; health checks are a liveness `/status` (and REL `ReadinessController`).

### Cited Findings
- Browser records fixed page names, coarse viewport, chosen layout, plan creation/completion, submissions, generated exercises, playback starts, client error counts, and Next `useReportWebVitals` LCP/INP/CLS/FCP/TTFB; random tab session ID in `sessionStorage` — [BE docs/USAGE-ANALYTICS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/USAGE-ANALYTICS.md); [FE lib/usage.ts](D:/dev/chapp/frontend/app/lib/usage.ts)
- `UsageResource` wraps the router to record normalized route, method, status, handler duration (including provider waits) — [BE docs/USAGE-ANALYTICS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/USAGE-ANALYTICS.md)
- FE page allowlist is `/`, `/practice`, `/sentences`, `/listening`, `/vocabulary`, `/progress`, `/connections`, `/reviews`, `/usage` — so `/games`, `/grammar`, `/study`, `/roadmap`, `/concepts` events are silently dropped — [FE lib/usage.ts](D:/dev/chapp/frontend/app/lib/usage.ts)
- Route normalizer omits `stream` (chat traffic counted as `/other`) and layout allowlist lacks `wide` — [PLAN backend-review/BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>)
- Measurements approximate on crash/full queue; recorder reports dropped events and retries since startup — [BE docs/USAGE-ANALYTICS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/USAGE-ANALYTICS.md)
- Provider invocations (generation/assessment) are stored as evidence/invocation rows with outcomes, giving an audit trail of AI calls — [BE docs/PERSISTENCE.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/PERSISTENCE.md)
- `GET /chapbackend-api/status` "does not verify database readiness" — [BE README.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/README.md)
- A Dec 2 `api-tracing-commit` work folder exists (web/backend/android bundles + review) — [PLAN work/api-tracing-commit](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/work/api-tracing-commit>)

### Inferences
- Learning-quality analytics (e.g. retention per exercise type, time-to-mastery) are not computed; the XP plan's "tune XP per active minute" step depends on median-time measurements that already exist but only for sentence modes.

### Gaps
- Contents of the `api-tracing-commit` work were not inspected; it may add request tracing not reflected here.
- No information on alerting/uptime monitoring found.

---

## 6. AI/LLM usage

### Takeaway
AI is central: OpenAI (configured model `gpt-6-luna`, set via runtime setting `ChapBackend.OpenAI.Model`) generates exercises, grades answers, generates/grades grammar items, answers companion questions (streaming), and defines characters; ElevenLabs does TTS. A separate MCP server exposes a read-only weekly review for agents, and a `chapp-tutor` CLI turns it into a weekly tutoring summary.

### Cited Findings
- OpenAI adapters: `OpenAiContextExerciseProvider` (generation), `OpenAiApplicationAssessor` (grading), `OpenAiGrammarWritingGrader`, `GeneratedGrammarPractice`, `OpenAiLearningAssistantProvider`, shared `OpenAiTransport` (257 lines, structured + streaming) — [BE ChapBackend.AI.OpenAI/](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.AI.OpenAI)
- Model `gpt-6-luna` selected in private server config — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md); setting key in [BE PracticeSettingKeys.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend/Configuration/PracticeSettingKeys.cs)
- Learning companion uses authorized page context, recent actions, reveal state; explanations must be labelled as AI — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md); [FE FRONTEND-REQUIREMENTS.md](D:/dev/chapp/frontend/FRONTEND-REQUIREMENTS.md)
- MCP tool "Get weekly review" (no writes, no paid providers) — [BE ChappReviewMcpServer.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Mcp/ChappReviewMcpServer.cs)
- `chapp-tutor` .NET tool: consumes weekly review JSON + optional Anki review rows; local observations under `%LOCALAPPDATA%` — [BE ChapBackend.Tutor/README.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Tutor/README.md)
- Known AI reliability gap: structured OpenAI body reads have no independent deadline after headers (90 s `HttpClient.Timeout` stops applying); can hold one of 64 striped operation locks indefinitely — flagged 2026-11-05 and again 2026-11-14 — [PLAN BACKEND-REVIEW-2026-11-05.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/BACKEND-REVIEW-2026-11-05.md>); [PLAN BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>)
- Owner's saved answers analysis found full credit given to ungrammatical `这电脑在上面桌子` — the sentence grader checks overall meaning but not specific constructions — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>)

### Inferences
- Every practice item costs at least one generation and one grading call; there is no pre-generated/curated item pool, so latency and cost scale linearly with use (the "next-question prefetch" mitigates latency only).
- Grading prompts are spread across several adapters with different scoring shapes (0–1 score vs meaning/pattern booleans); the XP plan's need for "separate result signals per answer" will require harmonizing them.

### Gaps
- Prompt texts and token/cost accounting were not reviewed; no cost metrics were found in usage analytics.

---

## 7. Existing overhaul plans: decisions and open questions

### Takeaway
Two planning docs exist: an 8-exercise consolidated menu (from PRACTICE-MODES.md, 2026-12-03) and a detailed XP plan (design phase, owner decisions 2026-12-03, nothing implemented). Alongside, the owner has chosen a "Playground" visual direction and "Workbench (B)" practice layout with XP, plus a "why didn't you know it?" input. Backend work required for XP is substantial (server-checked choice games, per-part signals, fix linkage, reasons, daily goal, streak rule change).

### Cited Findings
**Proposed 8-exercise menu** — 1 Translate a sentence (3 directions, optional concept focus); 2 Spot the difference (numbers/places/time/negation/sequence; recognition + writing scored separately); 3 Put events in order (read/listen); 4 Find the evidence; 5 Choose the correct form (meaning, sentence choice, measure word); 6 Write a reply (named pattern, combine facts, mixed review); 7 Rewrite a sentence (change a fact, make a question, repair own mistake); 8 Predict and check. Daily practice builds sessions from these; one Review inbox (exact retry, fresh prompt on missed detail, due review); Study workspace stays self-directed. Start with Spot the difference, Rewrite, Put events in order; spoken conversation is a later possibility — [PLAN chapp-backend-overhaul/README.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/chapp-backend-overhaul/README.md>)

**Consolidation rationale** — merge Practice queue + Shuffle + Roadmap revisit into "Retry saved questions"; Concept practice into the reading generator; mini-story + voice message into one ordering game; Daily Q&A + mixed round into one session start (Sentences/Games/Both); all due work into one Review inbox. Evidence base: 116 saved attempts Nov 23–Dec 2; gaps found: hearing one exact detail (七 vs 4), construction-level feedback, question formation (`你什么叫？`) — [PLAN PRACTICE-MODES.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/PRACTICE-MODES.md>)

**XP plan — owner decisions** — score XP + 5 skill tracks (Reading, Listening, Writing, Grammar, Revisit) with big bonuses for proven memory; "Don't know" alone does not keep a streak; no frontend-only XP preview (ships when backend computes it); Study workspace earns no XP; daily goal default 150 XP (50/150/300); cosmetic unlocks deferred — [PLAN XP-PLAN.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/chapp-backend-overhaul/XP-PLAN.md>)

**XP mechanics** — XP from grades only (score <0.25 → 0); per-exercise tables (e.g. Translate read 40×score +10 if fully correct; Put events in order 12 or 0; Write a reply meaning 15 + grammar 20, hint ×0.5); difficulty multiplier 0.75/1/1.25; fix bonuses +25 (exact retry ≥20 h), +30 (fresh prompt on missed detail), +15 due review, pattern Learned +50, Kept +75; level curve 50×(L+3) per level; track levels at 40%; 3 daily quests (+25 all done); weekly +150 per target; streak milestones 7/30/100 days; rest days (1 per 7 days, max 2); learning badges, none for raw counts — [PLAN XP-PLAN.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/chapp-backend-overhaul/XP-PLAN.md>)

**XP backend design** — compute XP as a pure function of stored results under a `rules_version` (no stored XP ledger unless reads get slow); required additions: (1) server-checked saved answers for every choice/order exercise, sending the correct answer only after submission; (2) separate result signals per answer part; (3) link each answer to what it fixes; (4) `reason_codes[]` + `reason_text`; (5) "I guessed" flag; (6) daily XP goal setting; (7) streak rule change in Progress. API: `GET /xp` (rules_version, total, level, today, tracks, pending_xp, quests, streak, badges) and an `xp {amount, pending, breakdown[]}` block in every answer response. FE: new `frontend/app/lib/xp.ts`. Rollout: Design → Core XP (Translate, Choose form, Write reply) → New exercises → Engagement → Tune after two weeks — [PLAN XP-PLAN.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/chapp-backend-overhaul/XP-PLAN.md>)

**Frontend redesign decisions (owner memory notes, 2026-12-03)** — "Playground" visual direction (light lavender, ink outlines, offset shadows, Rubik + Noto Sans SC) as an uncommitted trial `theme-playground.css` (242 lines) imported in `layout.tsx`; "Workbench (B)" practice layout (sidebar + right rail with character panel, queue/history, companion) plus XP level card from the "Game (C)" option; continuous Chinese text with one random font per sentence; optional why-missed chips + free text after a miss or "Don't know" — owner memory files `playground-redesign.md`, `chinese-text-display.md`, `why-missed-input.md`; [FE theme-playground.css](D:/dev/chapp/frontend/app/theme-playground.css); [FE layout.tsx](D:/dev/chapp/frontend/app/layout.tsx)

**Standing owner requirements** — every mode has before/after reveal states; clickable character meanings after reveal; lower-right contextual question window that never leaks hidden answers — [FE FRONTEND-REQUIREMENTS.md](D:/dev/chapp/frontend/FRONTEND-REQUIREMENTS.md)

### Inferences
- The XP plan's "compute from stored results" approach fits the existing append-only answers/assessments model, but performance is a concern because Progress already scans lifetime history (see §8).
- XP rollout step 2 is feasible on current data (translation and grammar are already server-graded); steps 3–4 depend on moving games server-side.

### Gaps / open questions (explicitly or implicitly unresolved in the plans)
- How the 8 exercises map onto backend `IExercise` code/versions and the existing `questions`/`answers` tables vs. the generic `evidence` rows used by grammar.
- Whether the Review inbox persists schedule state (the 2026-11-14 review notes no supported schema for it) — [PLAN BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>)
- Dictionary provider, mobile layout of the question window — "remain open" — [FE FRONTEND-REQUIREMENTS.md](D:/dev/chapp/frontend/FRONTEND-REQUIREMENTS.md)
- Whether the Android client will be updated to the 8-exercise menu and XP; no plan text found.
- XP numbers are "a starting point to tune after real use" — [PLAN XP-PLAN.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/chapp-backend-overhaul/XP-PLAN.md>)
- Storage for why-missed reasons needs a backend field; owner wants confirmation before adding (memory note). Possibly partially addressed by the 2026-12-02 attempt-reflections release (not verified).
- Spoken conversation is conditional/later.

---

## 8. Pain points, tech debt and risks

### Takeaway
The biggest risks are (1) source-of-truth drift between GitHub and production, (2) answers leaked to the browser in grammar games and the reverse-translation audio endpoint, (3) unbounded OpenAI body reads, (4) lifetime-history scans with N+1 queries, (5) fragmented review/state (some only in browser localStorage), (6) Neuron/TAG coupling and manual, script-driven releases without CI, and (7) inconsistent code quality in newer grammar/games code.

### Cited Findings
**Source drift**
- FE GitHub lacks `/concepts`, `daily-session.ts`, `audio-calibration.ts` present in REL; BE GitHub lacks `JourneyController`, `PracticeFocusController`, `GrammarChoiceController`, `ReadinessController`, `practice_focus`/`practice_work` SQL — REL listing vs FE/BE listings
- Releases built "from matching workspace snapshots" identified by SHA-256 archives rather than commits — [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)
- BE docs warn "Do not infer deployed revisions from either checkout" — [BE docs/README.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/README.md)
- PLAN contains ~200 one-off scripts (`implement-*.py`, `finish-*.py`, `repair-*.py`, `record-*-rollout.py`) and multi-hundred-MB image tarballs — [PLAN folder listing](<C:/Users/viggo/Documents/ChatGPT/Mandarin app>)

**Security / correctness**
- Grammar games send `correct: number` to the browser before the learner answers and check in the browser; results stay in `localStorage` — [FE games.tsx](D:/dev/chapp/frontend/app/components/games.tsx); [PLAN XP-PLAN.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/chapp-backend-overhaul/XP-PLAN.md>)
- `/exercises/{id}/sound` returns Mandarin audio + timings for unanswered English→Mandarin questions (reference leak); flagged 2026-11-05 (High) and still open 2026-11-14 (P2) — [PLAN BACKEND-REVIEW-2026-11-05.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/BACKEND-REVIEW-2026-11-05.md>); [PLAN BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>)
- Spaced reviews derived from newest 100 submissions can silently disappear before due — [PLAN BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>)
- Interrupted "Don't know" can lose deterministic grade and trigger a paid assessor call — same source
- HTTP and MCP goals used different stores (fixed/reconciled by 2026-11-15 per stability release; still listed open in BE GitHub `TODO.md`) — [BE TODO.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/TODO.md); [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)
- Dependency CVEs in `System.Security.Cryptography.Pkcs` 8.0.1 flagged; production host had a patched assembly — [PLAN BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>); [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)

**Performance / scaling**
- Progress loads lifetime answers and queries outcomes per answer; history hydration does 4 extra queries per row → up to 802 sequential reads for the 200-submission character policy — [PLAN BACKEND-REVIEW-2026-11-14.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/BACKEND-REVIEW-2026-11-14.md>)
- Benchmark: 10,000 submissions → Progress 586 ms, Daily plan 992 ms (single-user synthetic) — [PLAN STABILITY-RELEASE-2026-11-15.md](<C:/Users/viggo/Documents/ChatGPT/Mandarin app/backend-review/STABILITY-RELEASE-2026-11-15.md>)
- Production host had 471 MiB free disk after a release — same source
- Single VM running Neuron, Anki, frontend, Postgres, Nginx — [BE compose.yaml](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docker/server/compose.yaml)

**Maintainability**
- Grammar code violates the repo's own conventions: content catalogue and scenes hard-coded in an HTTP project; compressed one-line statements; history stored as generic JSON payloads in `EvidenceRepository` (`JsonSerializer.Deserialize<GrammarLesson>(row.PayloadJson)`) despite AGENTS.md "Never use a generic JSON record envelope"; primary-constructor controller style differs from others — [BE GrammarLessonsController.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Practice.Http/Grammar/GrammarLessonsController.cs); [BE GeneratedGrammarPractice.cs](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.AI.OpenAI/GeneratedGrammarPractice.cs); [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)
- FE `globals.css` is 2,056 lines plus per-component CSS modules plus a 242-line trial theme; FE app is ~6.9k lines total — `wc -l` over FE `app/`
- FE `games.tsx` and grammar pages use dense minified-style TSX and import CSS from another route (`../grammar/grammar.module.css`) — [FE games.tsx](D:/dev/chapp/frontend/app/components/games.tsx)
- State split across server and browser: game review history, study board, grammar pattern choice, layout, character cache in `localStorage` — FE grep for `localStorage`
- Usage analytics page allowlist not updated for new routes — [FE lib/usage.ts](D:/dev/chapp/frontend/app/lib/usage.ts)
- Docs explicitly dated "inspected on 2026-11-07" in both repos and partly stale (FE COMPOSITION route table omits games/grammar/study/roadmap) — [FE COMPOSITION.md](D:/dev/chapp/frontend/docs/COMPOSITION.md)
- `AGENT-LEARNING-LOG.md` is 969 lines of operational incidents — [BE docs/AGENT-LEARNING-LOG.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/docs/AGENT-LEARNING-LOG.md)
- Builds need Node 24 (system Node 18 cannot build FE) and a sibling HttpRouter checkout for BE — [BE AGENTS.md](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/AGENTS.md)

**Testing**
- FE: 7 Node unit tests (`*.test.mjs`; 29 tests passed at 2026-11-15) + 12 Playwright browser scripts (`*.browser.cjs`) run manually against port 3010 with mocked backend; no test runner config, no CI; no tests for games, grammar, study, or roadmap — [FE tests/](D:/dev/chapp/frontend/tests); [FE DEVELOPMENT.md](D:/dev/chapp/frontend/docs/DEVELOPMENT.md)
- BE: ~30 MSTest test classes (158 tests), with `GeneratedGrammarTests` the only grammar coverage — [BE ChapBackend.Tests/](C:/Users/viggo/AppData/Local/Temp/claude/s/204768449225/scratchpad/ChappBackend/ChapBackend.Tests)

### Inferences
- Before any overhaul, a "freeze and reconcile" step (commit the REL sources to GitHub, tag the deployed revision, add CI that builds/tests both repos) would remove the largest risk.
- Moving games/grammar to server-checked, server-persisted answers (an XP prerequisite) also closes the answer-leak and browser-local-history problems in one change.
- Replacing per-row history hydration with set-based queries (or persisted schedule/XP projections) is a prerequisite for computing XP from history on every answer response.
- The Neuron coupling is a strategic question for the overhaul: it provides auth/accounts/XMPP/Android account transfer, but costs build complexity and HTML-scraped login.

### Gaps
- Did not run any builds or tests during this audit.
- Did not diff REL vs GitHub file-by-file; the size difference (~27.2k vs ~21.8k lines of C#; 1,785 files in REL incl. frontend) indicates substantial unpushed code, but exact contents were not catalogued.
- Did not inspect the Android source beyond its README.
