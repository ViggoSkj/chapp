# Frontend overhaul designs

Design source for the practice-mode redesign. These are **proposals**, not
shipped behaviour: check the app source and tests for what is actually built.

Live board: https://claude.ai/artifact/AEqbsjSsHzTup1o2eCjAJm (private to the
owner; open it in claude.ai).

## Feature and implementation spec

The [Chapp specification](../../../reports/Chapp%20overhaul%20decision%20plan.md) defines the eight exercises, grading, learning library, Review inbox, XP, assistant, and backend contracts. These boards show how those features fit together on screen. They use sample data. The [research report](../../../reports/Chapp%20app%20overhaul%20plan.md) records the source audit and design rationale.

## Implementation (branch `frontend-overhaul`)

Every board is now a route in the app, running on sample data:

- `app/play.css` is a copy of the board's `play.css`. Keep the two in step.
- `app/lib/mock/` holds the board's sample data (`data.ts`, `library.ts`,
  `pages.ts`), the shapes the screens read (`types.ts`) and an async mock client
  (`api.ts`). Pages load data through `useApi(mockApi.x)`. To wire a screen to
  the backend, replace that `mockApi` method with a real request; the screen
  does not change.
- `app/(workbench)/layout.tsx` is the shared shell (sidebar, level card). Each
  page renders its own `<Companion>` with that page's assistant context.
- `app/components/ui/kit.tsx` has the shared pieces: reading line with
  per-sentence font, character panel, XP banner, why-missed box, strength meter.
- XP shown on the level card is local to the browser session (`components/xp.tsx`).
- Sign-in is mocked (any username and password). The Neuron auth routes in
  `app/api/auth` are untouched.

| Board | Route |
| --- | --- |
| Today, Daily Q&A, Session summary | `/`, `/practice`, `/session` |
| Review inbox, Exercises | `/reviews`, `/exercises` |
| Exercises 2, 3, 4, 6, 7, 8 | `/exercises/spot`, `order`, `evidence`, `reply`, `rewrite`, `predict` |
| Translate, Listening, Grammar, Games, Study | `/translate`, `/listening`, `/grammar`, `/games`, `/study` |
| Library (list and grid), entry, Practice this use | `/library`, `/library/[id]`, `/library/[id]/practice` |
| Progress, Roadmap, Connections, Usage, Sign in | `/progress`, `/roadmap`, `/connections`, `/usage`, `/login` |

`/sentences` and `/vocabulary` redirect to `/translate` and `/library`. The old
page components were removed on this branch and remain on `main`.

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
| `library-d.dc.html` | Character library: search, filters, per-skill evidence, Add to library, List/Grid switch |
| `library-grid-d.dc.html` | The library board opened in its compact grid view (imports `library-d`) |
| `companion.dc.html` | Corner assistant, imported by every board with that page's context. Closed it's a pill in the lower-right, open it's a chat panel. |
| `library-entry-d.dc.html` | Character entry (还): one tab per meaning, evidence, Practice this use, history, linked note |

Redesigns of the remaining existing pages:

| File | Board | Replaces |
| --- | --- | --- |
| `home-d.dc.html` | Today: today's plan, daily goal (50 / 150 / 300), quests, Review inbox counts, weekly goals, streak with rest days | `/` (was the progress dashboard) |
| `progress-d.dc.html` | Progress: level, the five tracks, XP per day, practice pace, badges, streak calendar, goals, XP pending | `/progress` |
| `roadmap-d.dc.html` | Then and now: an earlier and a later answer to the same sentence, over full history | `/roadmap` |
| `review-d.dc.html` | Review inbox: missed items, missed details and due reviews in one list, with exact retry / fresh prompt / due review and their bonuses | `/reviews` (demo) and the failed queue, shuffle, revisit and game review |
| `connections-d.dc.html` | Anki sync (eligible, new, lapsed, unresolved, failed-sync state), the one-time starting-credit import, importing Study pins, account, service status | `/connections` |
| `login-d.dc.html` | Sign in, with an error state | `/login` |
| `usage-d.dc.html` | Owner usage report: pages (new routes included), API timings, browser performance, Workbench vs current layout | `/usage` |

New pages the backend overhaul docs need:

| File | Board | Source |
| --- | --- | --- |
| `session-d.dc.html` | End of a Daily practice session: XP by track and per round, quests, level-up, pending grade, and "Look back on a miss" with multi-character selection, free text, and editable links to uses | `XP-PLAN.md`, `LEARNING-LIBRARY.md` (Explaining a miss) |
| `focus-d.dc.html` | Practice this use (还 · huán): skill, show or hide the form, set length, then a focused writing round with separate meaning and target results | `EXERCISE-SETTINGS-AND-GRADED-ATTEMPTS.md` |
| `exercises-d.dc.html` | The 8-exercise menu, filterable by skill, with where the old modes went | backend overhaul `README.md` |
| `spot-d.dc.html` | 2 · Spot the difference: spot it (10), then a fresh sentence (15 + 15) | same, plus `XP-PLAN.md` |
| `order-d.dc.html` | 3 · Put events in order: reading or listening, 12 XP only for the whole order | same |
| `evidence-d.dc.html` | 4 · Find the evidence: answer, then tap the supporting phrase | same |
| `reply-d.dc.html` | 6 · Write a reply: named pattern, combine two facts, mixed review; hint ×0.5 | same |
| `rewrite-d.dc.html` | 7 · Rewrite a sentence: change a fact, make a question, repair my own mistake (Revisit) | same |
| `predict-d.dc.html` | 8 · Predict and check: unscored guess, scored ending, transcript after | same |

Exercises 1 and 5 already have boards (Translate, Grammar). All boards now share
one sidebar: Today, Daily Q&A, Review inbox, Exercises, the existing modes,
Study, Library, Progress, Roadmap, Connections and Usage report.

The two library boards follow `LEARNING-LIBRARY.md` and
`PRACTICE-DATA-AND-CARRYOVER.md` in the backend overhaul docs. Counts shown as
`[N]` are placeholders for real numbers. On these boards the sidebar entry
"Vocabulary" is renamed "Library", because the library replaces the vocabulary
browser.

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
  and a right rail with the character panel and queue or history. The AI
  assistant isn't in the rail. It's always in the lower-right corner of every
  page, given that page's context. Its lookups need backend support, described
  in `ASSISTANT-CONTEXT.md` in the backend overhaul docs. Both side columns stay in place while the
  main column scrolls; each scrolls on its own if it is taller than the window.
  On narrow screens they stack and scroll with the page.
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
  the sound, Too fast), free text, and character selection on the revealed text. Learners can tap several characters, adjacent or separated, add a note, or skip the reflection.
- **Motion.** Pop, rise, float and shake effects on reveal, XP gain and wrong
  answers, with staggered characters. All of it is turned off under
  `prefers-reduced-motion`.

## Needs backend support

The screens use the following backend contracts.

- **XP.** Server-side XP calculation, levels, the daily goal and the
  streak. The XP plan (`XP-PLAN.md`, kept with the overhaul docs in
  [ViggoSkj/ChappBackend](https://github.com/ViggoSkj/ChappBackend)) recommends
  score-based XP with skill tracks and retention bonuses. The calculation and day-attribution choices are recorded in the feature spec.
- **Why-missed reasons.** A field on the answer or review record for the chosen
  chips and free text. Preserve existing attempt reflections and expose the linked difficulty to Review.
- **Games.** Answers checked and XP awarded on the server, not trusted from the
  client.
- **Library strength.** For each meaning and skill, a 0–100% estimate of the
  chance of getting it right today, with a flag for "estimate" (only starting
  credit or one answer) and a short history for the trend bars. FSRS
  retrievability per `review_items` entry fits this. The library boards show it
  as bars instead of "2 of 3" counts.
- **XP per meaning.** XP from the graded rounds whose target was this meaning,
  split by track. The XP plan pays each round once, so this is a sum over
  targeted attempts. Supporting words get none, so nothing is counted twice.
- **Review inbox.** One list built from FSRS `review_items`, saved misses and
  why-missed links, with the time since the miss (the fix bonus needs 20 h) and
  which action each item offers.
- **Quests, badges, rest days, weekly bonus.** Computed from saved history,
  as `GET /xp` in `XP-PLAN.md` describes.
- **Focused rounds.** The `focus` object on `POST /exercises`, a target
  verdict (`demonstrated` / `missed` / `unassessed`) on the grade, and a
  recoverable "couldn't make a round for this meaning" failure.
- **Miss links.** Save selected character occurrences and spans on the attempt. Each can have an editable link to a library use and skill. Restore all selections and the note when the learner reopens the attempt.
- **Import status.** Progress of the one-time starting-credit import and of
  the Anki sync (last snapshot, lapsed, unresolved, failed).
- **Server-checked new exercises.** Spot the difference, Put events in order,
  Find the evidence, Rewrite and Predict and check send the correct answer only
  after submission and return separate part scores.
