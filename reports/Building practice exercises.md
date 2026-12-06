# Building practice exercises

In ordinary practice, build each sentence around something the learner is working on. Use the rest of the sentence to bring back familiar material at the learner’s selected difficulty. For example, a learner working on hearing **还** (*huán*, “return”) can hear it with **雨伞** (*yǔsǎn*, “umbrella”) when that familiar word is due for a listening check. One natural sentence can serve both purposes.

## How to build a round

1. **Pick the focus.** For the selected difficulty and exercise skill, choose from the learner’s focus set. Chapp can suggest targets based on what the learner has demonstrated, and the learner can pin or swap targets manually. Give less secure uses in the set more opportunities across different sentences. Track the particular reading, meaning, and skill. A learner can recognize 还 in print and still need listening practice with *huán*. Changing tiers changes the selection and challenge while preserving that history.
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

## How later rounds change

Repeated independent success in fresh contexts can raise a focus target’s rank and move it into retention practice. The shared Free Spaced Repetition Scheduler (FSRS) tells exercise builders which familiar items are due. A demonstrated recall can extend the interval. A clear miss can bring the item back sooner and raise its priority for focused practice. Reaching a due date makes the item eligible for a check and leaves its demonstrated rank intact. Anki manages the schedules for its own cards.

## Runtime configuration

Exercise construction must be configurable while Chapp is running. For each difficulty tier, settings control the automatic focus-set size, the weight given to less secure focus targets, and the preference for due material when choosing supporting words. Rank-up thresholds and the effect of hints and replays on review ratings must also be adjustable at runtime. The initial values remain open.

Apply a settings change when building the next new round in the same session, without a restart or redeployment. For example, increasing the preference for due words makes a due noun more likely to accompany the next focus verb when several nouns fit equally well. A round already issued keeps its prompt and grading criteria.

[Chapp feature and implementation specification](Chapp%20overhaul%20decision%20plan.md)
