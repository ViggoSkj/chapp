# Building practice exercises

In ordinary practice, build each sentence around something the learner is working on. Use the rest of the sentence to bring back familiar material at the learner’s selected difficulty. For example, a learner working on hearing **还** (*huán*, “return”) can hear it with **雨伞** (*yǔsǎn*, “umbrella”) when that familiar word is due for a listening check. One natural sentence can serve both purposes.

## Filling focus slots

Keep a queue for each learner, skill and difficulty tier. Sources submit the same kind of candidate, identifying the library use, the skill and tier to practice, and why it was suggested. Anki imports, Chapp practice history and words the learner adds can all feed it. Keep source references on the library entry and use one queue entry when sources suggest the same use for the same skill and tier.

When the learner queues a use for a tier, admit it when the next slot opens. The request leaves the current set in place. Once admitted, the use follows the ordinary rank-up rules. For automatically filled slots, alternate between recently learned uses with little Chapp practice and older uses the learner has struggled with in that skill. Draw from the available group when only one has candidates.

Easier tiers keep more uses in focus at once. The learner already knows these words and needs opportunities to use a wider range. Harder tiers concentrate on fewer uses. The exact capacities are tuning choices.

## How to build a round

1. **Pick the focus.** For the selected difficulty and exercise skill, choose from the learner’s focus set. Fill openings from the queue described above. Give less secure uses in the set more opportunities across different sentences. Track the particular reading, meaning, and skill. A learner can recognize 还 in print and still need listening practice with *huán*. Changing tiers changes the selection and challenge while preserving that history.
2. **Choose familiar supporting material.** Among eligible words and constructions that fit the intended meaning and skill, give preference to ones due for a retention check. Use other familiar material wherever it makes the Mandarin more natural. If none of the due items fits, leave them due for another round. This lets learners revisit familiar material during their chosen exercise without first clearing a review queue.
3. **Write the sentence and the task together.** Set sentence length, syntax, and, for listening, delivery to suit the chosen difficulty. Make the focus matter to the answer. For *huán*, choose a situation involving returning something and ask what the speaker will do. If the task also gives the learner a reason to identify the object, the answer can provide evidence about the familiar noun. In a writing exercise, a noun supplied in the prompt is a cue when judging independent recall.
4. **Check the generated round.** Verify that the focus occurs with the intended reading and meaning, that the task tests the intended skill, and that the supporting words fit naturally at this tier. Save what the question asks the learner to demonstrate and which cues it provides so the grader can interpret the answer.

## What one answer can show

Play **我明天要还雨伞。** (“I’m going to return the umbrella tomorrow.”) The focus is hearing *huán*. The familiar item due for a listening check is *yǔsǎn*.

| Task and learner answer | What Chapp records |
|---|---|
| Translate the audio. “I’m going to buy the umbrella tomorrow.” | The learner missed the action, so *huán* stays in listening focus. “Umbrella” shows recognition of *yǔsǎn*, so its next listening check can move further out. |
| Translate the audio. “I’m going to return the umbrella tomorrow.” | The answer provides evidence for the focus and for retention of the familiar noun. Each result updates its own history. |
| Answer “What will the speaker do with the umbrella?” with “Return it.” | This works as a focused check on *huán*. The question supplied “umbrella,” so *yǔsǎn* has an encounter recorded and stays due. |

The exercise keeps its ordinary sentence or task grade. Update an individual target only when the answer supplies evidence about it. A correct gist or a partial answer can leave several words unassessed.

## Listening replays and rank-up

A learner can replay the audio as often as needed. When the answer demonstrates the target meaning from audio alone, count one unaided success toward listening rank-up for that round, regardless of the number of plays. If the learner saw the transcript or used a hint that supplied the target meaning before answering, record the result for that target as assisted. Feedback revealed after submission preserves the original assessment.

Use the ordinary review interval for the assessed result regardless of play count. Offer **Practice again soon** when the learner wants an earlier check. Save the total number of audio plays before submission, including the first play. Show that count in listening history so the learner can see when they understand fresh sentences with fewer listens. Track first-listen understanding as a separate milestone when an unaided answer demonstrates the target after one play. Rank-up still requires success in a fresh sentence in a separate sitting on a later day.

## How later rounds change

Start each tier with a threshold of three unaided successes in fresh contexts for the same meaning and skill. A simple retry can repeat the prompt or make a small change, such as swapping “tomorrow” for “today.” Record a successful retry as weaker evidence of learning because the answer is fresh in memory. Reserve full credit and the later-day confirmation for a genuinely fresh context. A successful exact retry or slight variation is recorded as practice and contributes zero toward the three independent successes. Give each genuinely new situation its own context ID. Link repeated prompts and superficial variations, such as a date substitution, to their original context. Count at most one qualifying success per context, use and skill. The later-day confirmation must occur in another session on a later 4 a.m. practice day. The learner must demonstrate it again in a separate sitting on a later day, even if they reach the configured success count in the first sitting. The shared Free Spaced Repetition Scheduler (FSRS) tells exercise builders which familiar items are due. A demonstrated recall can extend the interval. After a clear miss on a use in retention, keep it in retention and schedule an earlier check in a fresh sentence. If that check shows another clear miss on the same meaning and skill, return the use to automatic focus for that skill. Reaching a due date makes the item eligible for a check and leaves its demonstrated rank intact. Anki manages the schedules for its own cards.

## Listening controls

The generator must accept independent settings for sentence length, linguistic difficulty (vocabulary and syntax), and speech speed. A short, challenging sentence and a long, simple sentence should both be possible. Use one listening setup. Offer short, standard and long lengths, the existing linguistic difficulty tiers, and a separate speed control. Presets fill the three controls and each value stays editable. Persist the requested settings and the settings actually used on the issued question.

## Runtime configuration

Exercise construction must be configurable while Chapp is running. For each difficulty tier, settings control the automatic focus-set size, the weight given to less secure focus targets, and the preference for due material when choosing supporting words. Each tier’s rank-up threshold is adjustable at runtime. The default is three. Hints that reveal the target count as assistance. Audio play count is tracked separately from the review rating.

Apply a settings change when building the next new round in the same session, without a restart or redeployment. For example, increasing the preference for due words makes a due noun more likely to accompany the next focus verb when several nouns fit equally well. A round already issued keeps its prompt and grading criteria.

[Chapp feature and implementation specification](Chapp%20overhaul%20decision%20plan.md)
