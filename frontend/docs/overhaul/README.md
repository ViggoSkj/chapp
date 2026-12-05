# Frontend overhaul designs

Design source for the practice-mode redesign. These are **proposals**, not
shipped behaviour: check the app source and tests for what is actually built.

Live board: https://claude.ai/artifact/AEqbsjSsHzTup1o2eCjAJm (private to the
owner; open it in claude.ai).

## Overhaul context

The full plans live with the overhaul docs in
[ViggoSkj/ChappBackend](https://github.com/ViggoSkj/ChappBackend):

- **Research report:** *Chapp app overhaul plan*.
- **Decision plan:** *Chapp overhaul decision plan*, with decisions D1–D22 and
  work items P0–P4.
- **XP plan:** `XP-PLAN.md`.

This section is a summary for frontend work. When it disagrees with those
documents, they win.

### Why an overhaul

Chapp is being improved step by step on top of the existing system, not
rewritten. The core loop is mature and well tested: it generates a sentence from
reviewed Anki vocabulary, takes a free-text answer, grades it with AI, then
retries the sentence or schedules a review. The newer layers are weaker.
Grammar, games and study were added quickly, rely on browser state and
hard-coded content, and are not connected to the core loop. The audit found:

- **Code drift.** Production runs code that neither GitHub `main` has
  (Concepts, Journey/Roadmap, grammar choices, readiness, the `practice_work`
  queue). An overhaul branched from `main` would regress production.
- **Answer leaks.** Grammar games send the correct answer to the browser,
  check it there and keep history in `localStorage`. `/exercises/{id}/sound`
  can return answer audio before the question is answered.
- **Scattered reviews.** Five separate review mechanisms; reviews come from
  the newest 100 answers and can disappear before they fall due.
- **Thin frontend tests.** 7 unit tests plus Playwright scripts run by hand;
  games, grammar, study and roadmap have no tests.

### Phases

| Phase | Goal | What it means for the frontend |
| --- | --- | --- |
| 0 — Freeze and reconcile | One source of truth; CI in both repos | Uncommitted work (roadmap, grammar choice practice, choice options, Playground theme) is committed on a branch on top of the reconciled `main` |
| 0b — Known defects | Stop leaks and stalls | Usage tracking adds `/games`, `/grammar`, `/study`, `/roadmap`, `/concepts`; error tracking |
| 1 — Data foundation | The server owns every answer and every review schedule | Types generated from a shared `openapi.json` contract; choice and ordering exercises checked on the server; FSRS `review_items` replace browser-local reviews |
| 2 — XP and the new interface | XP plan steps 1–2 | `GET /xp` and an `xp {amount, pending, breakdown[]}` block on answer responses; why-missed reasons stored; **these boards built as the Playground theme + Workbench layout behind a feature flag** (P2-6) |
| 3 — Consolidated practice | 8-exercise menu and one Review inbox | Spot the difference, Rewrite, Put events in order; one Review inbox replaces the failed queue, shuffle, revisit and game review; dictionary-backed character panel |
| 4 — Platform | Long-term footing | Routes move from Neuron to ASP.NET Core 10 one at a time; sign-in moves last |

Critical path to the new UI: reconcile `main` → CI → migration runner → FSRS
review items → XP computed when an answer is saved → XP API → Workbench UI.

### Decisions so far

- **Backend:** stay on Neuron for now. Migrate route by route to ASP.NET
  Core 10 in Phase 4, or sooner if Neuron can't load .NET 10.
- **Reviews:** FSRS schedules only Chapp's own items (patterns, grammar
  points, measure words, missed details). Anki keeps vocabulary, and Chapp
  stores no Anki content.
- **AI:** every model call goes through one gateway. The provider and model
  are set per task in configuration; OpenAI is the default and Claude is
  added alongside. Don't hard-wire a provider in the UI.
- **Audience:** your own Anki deck only. Payments and vocabulary from outside
  Anki are deferred.
- **Already settled:**
  - XP comes only from grades, split over five tracks: Reading, Listening,
    Writing, Grammar, Revisit.
  - "Don't know" on its own doesn't keep a streak; rest days are allowed.
  - Daily goal of 50 / 150 / 300 XP (default 150).
  - The Study workspace earns no XP. There are no leaderboards, no badges for
    raw counts, and **no XP preview computed only in the frontend**.

The rest of D1–D22 are still open. Until each is chosen, its recommended
option applies; the decision plan lists them.

## What is here

`practice-workbench/` is a copy of the design canvas files:

| File | Board |
| --- | --- |
| `canvas.json` | Canvas index: pages, board positions, titles |
| `play.css` | Shared Playground styles and animations for every board |
| `Main.dc.html` | Daily practice (the canvas requires the first board to be named `Main`) |
| `translate-d.dc.html` | Translate |
| `listen-d.dc.html` | Listening |
| `grammar-d.dc.html` | Grammar |
| `games-d.dc.html` | Games |
| `study-d.dc.html` | Study workspace |

The `.dc.html` files only render inside the claude.ai design canvas. They load
`./support.js`, which the canvas runtime provides and which is not in this
folder. Opened directly in a browser they show raw template markup. Read them
as annotated markup and logic: `{{ … }}` holes, `<sc-if>` and `<sc-for>`
blocks, and a `renderVals()` script holding each board's sample state.

### Keeping git and the board in step

Nothing syncs automatically. After changing the board, copy the changed files
here. After editing files here, republish them to the artifact. Older options
(A Focus, B Workbench, C Game, for each mode) were removed from the board and
are only in the artifact's version history.

## Decisions

- **Look: Playground.** Ink `#1B1F3B` on lavender `#EEF1FF`, accents blue
  `#3557FF`, orange `#FF7A1A`, mint `#19C39A`, yellow `#FFC531`, pink `#FF5C8A`.
  Rubik for UI and Noto Sans SC for Chinese. 2px ink borders with offset shadows.
  A trial skin is in `app/theme-playground.css`.
- **Layout: Workbench + XP ("D").** Every mode has the same three columns: a
  sidebar with navigation and an XP level card; a main card for the exercise;
  and a right rail with the character panel, queue or history, and a companion
  context box with an "Ask" input.
- **XP surface.** The level card shows level, progress to the next level, today
  against the daily goal, and the streak. Every answer shows a "+N XP" banner
  with the reason. The numbers on the boards are placeholders.
- **Before and after reveal.** Pinyin and meanings stay hidden until the answer
  is revealed. Afterwards each character can be tapped to open a character card
  with pinyin, meaning and audio.
- **Chinese text reads as continuous text.** Normal reading spacing, no gaps
  between characters, with pinyin positioned above each character after reveal.
- **One random font per sentence.** Each new piece of text picks a single
  font for the whole sentence, never one font per character. The pool runs from
  easy to hard: Noto Sans SC 400/300/900, Noto Serif SC 300/900, Ma Shan Zheng,
  Long Cang. Zhi Mang Xing (cursive) is on hold as too hard.
- **Optional "why didn't you know it?"** Only after a miss or "Don't know":
  mode-specific reason chips (e.g. New word, Forgot a character, Word order /
  grammar, Mixed up similar words, Rushed or guessed; for listening, Didn't catch
  the sound, Too fast) plus a free-text box. It is never required.
- **Motion.** Pop, rise, float and shake effects on reveal, XP gain and wrong
  answers, with staggered characters. All of it is turned off under
  `prefers-reduced-motion`.

## Needs backend support

None of these are on `main` yet. Agree each contract in the backend repository before
building UI that depends on it.

- **XP.** Server-side XP calculation and storage, levels, the daily goal and the
  streak. The XP plan (`XP-PLAN.md`, kept with the overhaul docs in
  [ViggoSkj/ChappBackend](https://github.com/ViggoSkj/ChappBackend)) recommends
  score-based XP with skill tracks and retention bonuses. Its owner decisions are
  still open.
- **Why-missed reasons.** A field on the answer or review record for the chosen
  chips and free text, so scheduling can use them (P2-3). The 2026-12-02
  "attempt reflections" release may already store some of this; P0-4 checks.
- **Games.** Answers checked and XP awarded on the server, not trusted from the
  client.
