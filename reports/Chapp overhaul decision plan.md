# Chapp feature and implementation specification

Chapp helps a learner practice Mandarin from familiar material, see which detail an answer demonstrated, and revisit that detail in a different context. Daily practice, the learning library, Review, and Progress use the same saved questions, answers, and assessments.

## Practice and grading

| Exercise | Learner interaction | Grading contract |
|---|---|---|
| Translate a sentence | Read Mandarin or hear Mandarin and write English, or read English and write Mandarin. A round can focus on a saved use. | Credit Reading, Listening, or Writing according to the prompt. Store sentence correctness and any verdict on the specific use separately. |
| Spot the difference | Identify a changed detail, then express it in a fresh Mandarin sentence. | Score recognition, written meaning, and the changed detail separately. |
| Put events in order | Arrange three events from a passage or voice message. | Score the complete order in the skill used to receive the story. |
| Find the evidence | Answer a passage question and select the Mandarin phrase that supports the answer. | Record both parts. Award supporting-phrase XP when the answer is correct. |
| Choose the correct form | Choose a construction’s meaning, a sentence for a situation, or a classifier. | The server checks the choice and records the grammar target. |
| Write a reply | Respond to a situation using a named pattern, two supplied facts, or a construction the learner chooses. | Score meaning and grammar separately and record any hint or example shown. |
| Rewrite a sentence | Change a fact, form a question, or repair wording from an earlier answer. | Check the instruction and the Mandarin separately. Link a repair to the earlier attempt. |
| Predict and check | Predict the ending of a spoken message, listen to the ending, then choose what happened. | The prediction is a warm-up. Score the final listening answer. |

Daily practice assembles rounds from these exercises. Focus sets guide target selection at each difficulty tier, and due familiar material can supply the surrounding context. Exercise selection and the balance of focused practice and retention checks must be configurable at runtime for each difficulty tier. [Building practice exercises](Building%20practice%20exercises.md) Study supports self-directed character recall, compound meanings, and rereading saved text. Study earns zero XP.

The server issues each question and owns its answer key. Before submission, clients receive the prompt, choices, and audio needed to do the exercise. Reference answers, answer audio, transcripts for listening questions, and feedback become available on reveal. Each step has a durable result. An explicit **I don’t know** earns zero for that step. Leaving or clearing a field keeps the round open. In *Predict and check*, saving the prediction unlocks the ending audio. Reopening resumes there. The final listening submission unlocks the transcript and settles XP. In *Spot the difference*, save recognition before opening writing. Skipping writing with **I don’t know** preserves earned recognition credit. Settle the round once when all scored parts are complete.

## Learning library and focused practice

Search by character, word, or grammar pattern. A use has a stable ID, form, reading, and meaning. Searching 还 exposes *hái* (“still”) and *huán* (“return”) separately. Entries show examples, source, personal groups, and evidence by skill. An encounter, a self-reported difficulty, and an independently graded answer each have their own record.

Anki eligibility follows the configured deck selection and reviewed-card filter `-is:new -is:learn`. A successful refresh updates eligibility. A failed refresh preserves the last successful snapshot. Sibling cards and repeat syncs must converge. The library proposal also supports manual entries and attaching an Anki source to an existing use. Manual-only practice and persistence of source mappings are open scope questions under the existing Anki-only decision.

**Practice this use** takes a selected use and skill. The backend resolves the learner-owned target, validates its reading and meaning in the generated prompt, and saves the criterion and any visible cue on the question. A required *huán* round must reject a sentence where 还 means “still.” A valid synonym in a hidden-cue translation can earn sentence credit while leaving use of 还 unassessed.

The translation endpoint accepts existing payloads and an optional focus. Request identity and frontend prefetching include the use, requirement, and cue. The stored exercise key selects the grading behavior when a question is reopened. Replaying a completed submission or regrading it reconciles each contribution against the latest valid assessment. Written character usage comes from the learner’s actual Mandarin submission.

## Review and progress

### Shared review scheduling

Chapp uses the Free Spaced Repetition Scheduler (FSRS) as a shared backend capability for retention checks. Exercise builders can draw on due items while constructing ordinary focused practice. Any feature that schedules practice can create or reuse a learner-owned review item for a target and skill, submit a review outcome, and ask which items are due. Sentence-pattern practice, grammar lessons, measure-word exercises, and follow-up practice for missed details all use this contract. A new exercise can reuse it without implementing its own interval rules.

Each feature defines what its exercise tests and supplies the evidence for that target. For example, a listening round can assess whether the learner heard *huán* (“return”), while a grammar lesson can assess the use of a construction. For each assessed item, the scheduler uses the review rating and saved FSRS state to calculate and persist the next due date in `review_items`. The mapping from grades, hints, replays, and optional response timing to a review rating remains open. Anki manages its own card schedules.

The Review inbox reads these due dates and also offers an exact retry or a fresh prompt on a missed detail. Learners can practice an item before it is due. A due item remains available even after more than 100 newer answers. Preserve existing grammar review history when moving it into typed storage.

### Understanding an answer

Every graded exercise records how the learner performed on that attempt. A separate analysis uses the prompt, original answer, and rubric result to identify what the answer demonstrates and suggest why a detail may have been missed. Grading and XP complete independently. When several explanations fit, the cause stays open. The learner can move straight to the next round.

After feedback, including partial credit or **I don’t know**, the learner can type a free-text explanation, choose a reason, tap characters in the revealed Mandarin, or combine those inputs in one reflection. Each tap toggles that occurrence and keeps the others selected. Adjacent taps can mark a whole word or phrase such as **还书**. Separated taps can mark several difficult parts of the same sentence. In listening, selection is available on the revealed transcript.

For example, the learner selects **还书** and writes “I know this when I read it, but I couldn’t pick it out in the audio.” Show the interpretation as a learner-reported listening difficulty with the phrase. Offer a fresh listening prompt. The rubric result, inferred explanation, and learner’s own account keep their sources. Selecting a phrase alone does not establish a graded miss for each character. The learner can change or clear any selection or interpretation. Review combines matching signals into one follow-up per use and skill. The original grade and XP come from the answer.

### Experience points

Every XP award advances general XP and the applicable specific tracks (Reading, Listening, Writing, Grammar, or Revisit). General XP drives the overall level. The proposed amounts credit the same earned points to general XP and allocate them across the relevant tracks. Show both views of the award. Daily quests are limited assignments of the ordinary graded exercises. They use the same prompts, grading, and skill allocation with a higher payout in both general and specific XP. The existing proposal allows three assignments per learner per day. The size of the increase is open. Persist assignment identity across devices, retries, and regrades so one quest yields one enhanced payout. An exercise pays once under the repeat rules. A score below 0.25 or an explicit **I don’t know** earns zero. An unavailable grade is pending. Progress shows the overall level, tracks, daily goal (50, 150, or 300 XP, default 150), streak, and breakdown. A streak day needs a submitted real answer. Each seven consecutive streak days earns one rest day, with at most two held. Fixing a miss after a gap and retaining a grammar pattern can earn bonuses. Quests, badges, and weekly goals use recorded activity.

Answer responses expose `xp { amount, pending, breakdown[] }`. `GET /xp` exposes the rules version, totals, tracks, goals, streak, and pending awards. Regrading updates the original contribution. A rebuild from the same grades, quest assignments, qualifying activity, and rules must reproduce the learner-visible totals. Two implementation choices remain open across the designs: whether to materialize per-answer and daily totals, and whether the learner’s local day or UTC governs daily attribution.

## Interface and corner assistant

The Playground theme and Workbench layout share navigation, an XP level card, a central exercise, and a character and history panel. On narrow screens the columns stack. Mandarin reads as continuous text with one font per sentence. Reveal makes pinyin and tappable character explanations available. Respect reduced-motion settings. The design boards describe each screen and its interaction states. [Frontend overhaul designs](../frontend/docs/overhaul/README.md)

The lower-right assistant follows the learner across pages. Each message includes the current page, visible content, recent actions, and relevant exercise, attempt, or library IDs. Read-only lookups run as the signed-in learner. The server enforces reveal rules across lookups, including history and examples. A tool call can show its activity in the stream. Bound calls, time, and result size. Chat activity earns zero XP. Session retention and support for learner-confirmed actions are open choices.

## Backend, data, and compatibility

- **Storage and upgrades.** Core owns exercise and library behavior. Persistence owns repositories and versioned migrations. Apply required storage changes before serving requests that depend on them. Preserve question and attempt IDs, saved concepts, reflections, grammar evidence, and due dates. Existing exercise keys must remain resolvable. Persist optional fields in PostgreSQL and the local store.
- **Historical familiarity.** Replay all available graded history in resumable batches per learner. A stored score from 0.90 through 1.00 gives one familiarity credit per distinct Han character, original exercise, and skill. Use the actual reading passage, listening transcript, or submitted Mandarin as appropriate. Direct evidence takes precedence. Retract inferred credit if a regrade removes its basis. Carryover grants zero XP.
- **API and queries.** Describe routes and DTOs in a shared OpenAPI contract. Generate frontend types and check for drift. Query full history in sets. The proposed performance target for Progress and daily planning is under 200 ms with 10,000 saved answers.
- **Generation, grading, and speech.** Route text-model calls through a common gateway with per-task provider and model configuration, versioned prompts, full-response deadlines, and usage metrics. OpenAI and Claude are the specified text providers. ElevenLabs supplies timed speech. Graders return results per answer part. Replaying the same submission ID with the same answer returns its saved result. Reusing the ID with a changed answer returns a conflict. An intentional new answer uses a new attempt. Cache a verdict only for the same issued question, submitted answer, target criterion, cue or assistance, rubric, and grader configuration version. An explicit regrade bypasses that cache. Preserve the learner’s original text. The optional 150-answer evaluation compares false accepts, accuracy, latency, and cost.
- **Language reference.** Proposed reference sources are CC-CEDICT, Unihan, and HSK 3.0 data for definitions, readings, components, and level coverage. Attribute imported data and validate generated Chinese against it. Listening drills can contrast tones and details, with adaptive pinyin for support.
- **Hosting and operations.** Keep Core and Persistence independent of the Neuron host. The selected platform direction supports moving individual HTTP routes behind Nginx to ASP.NET Core while preserving accounts and sessions. Runtime compatibility, identity implementation, and Android feature parity remain engineering choices. A clean checkout must build with its router dependency available. A deployed image should identify its source revision.
- **Observability.** Readiness reflects database availability. Record content-free usage for practice, games, grammar, Study, Roadmap, concepts, and companion streaming. Track provider cost, latency, and XP per active minute. Error reporting and traces must protect learner answers and credentials. Content-hash object storage for audio is a proposed alternative to PostgreSQL blobs.

## Acceptance examples

| Scenario | Expected result |
|---|---|
| Open an unanswered listening round, play its prompt, and ask the assistant for the transcript. | Prompt audio plays. The transcript and reference stay hidden until reveal. |
| Complete a listening review for *huán* and a grammar review for 把. | Both features use the shared scheduler. Each target has its own saved state and next due date, and the Review inbox shows each item when due. |
| Miss *huán* in listening, then request fresh listening practice for that use. | The new question tests “return.” The miss is visible in listening for *huán*. The reading, writing, and *hái* histories keep their own results. |
| Submit the same intermediate writing answer twice, then regrade full credit to 0.8. | One eligible first payout changes from 60 to 40 Writing XP. Character observations remain deduplicated and the banner and Progress agree. |
| Reopen a daily listening quest after saving its prediction, then retry the final submission. | The ending audio is available on resume. The transcript appears after the final answer. The same assignment pays enhanced general and Listening XP once and consumes one daily slot. |
| On the revealed transcript 我明天去还书, tap 明, 还 and 书, add a note, then reopen the attempt. | The reflection restores 明 and the phrase 还书 at their original positions alongside the note. Tapping 明 again clears just that selection. Follow-up practice reflects the edit and the original grade and XP stay the same. |
| Upgrade a populated previous-version database and reopen a saved exercise. | The learner can access the prompt, grade, reflection, and review history. An interrupted import resumes. A 0.899 score gives zero starting credits and 0.90 qualifies. |
| Issue, answer, and reopen each of the eight exercises. | Each mode enforces reveal timing, saves its declared score components, and reproduces the result in history. Existing saved attempts remain readable. |

[Backend exercise and learning-library designs](https://github.com/ViggoSkj/ChappBackend/tree/main/docs/chapp-backend-overhaul) · [Research and source audit](Chapp%20app%20overhaul%20plan.md)
