"use client";

import Link from "next/link";
import { listeningLengths, listeningFamiliarity, listeningHints } from "../lib/listening";
import { ExploreText } from "./learning-support";
import { AudioCalibration } from "./audio-calibration";
import { ExerciseLayoutPicker } from "./exercise-layout";
import { Icon } from "./icons";
import { TranslationXp } from "./translation-xp";
import { AttemptReflection } from "./attempt-reflection";
import { PracticeFocus } from "./practice-focus";
import { planLabels, useSentencePractice, type Difficulty, type SentencePracticeOptions } from "./use-sentence-practice";
import styles from "./language-practice.module.css";

const cx = (names: string) => names.split(/\s+/).map(name => styles[name] ?? name).join(" ");

export function SentenceExercise(options: SentencePracticeOptions) {
  const { practiceQueue = false, listeningPractice = false, conceptPractice = false, workbench = false } = options;
  const { state, layout, owner, review, question, answer, setAnswer, history, failedQuestions, queueOffset, queueHasMore, queueLoading, queueError, loadFailedQuestions, shuffledPractice, shuffleMessage, busy, error, notice, ready, rate, setRate, playedQuestionId, historySearch, setHistorySearch, sound, minutes, setMinutes, plan, planIndex, inPlan, planComplete, slideIndex, slide, reverse, setReverse, difficulty, setDifficulty, lengthLevel, setLengthLevel, characterDifficulty, setCharacterDifficulty, audioFirst, reverseQuestion, promptText, mandarinText, spokenIndex, completed, canPracticePattern, listen, stop, createPlan, clearExercise, endPlan, generate, generateFocus, submit, retry, openAttempt, revisit, nextSavedQuestion, practicePattern, resetGeneration, refs: { slideHeading, exerciseHeading, createPlanButton } } = useSentencePractice(options);
  if (state !== "signed-in") return <section className="panel detail-panel"><h1>{state === "loading" ? "Checking your account…" : "Sign in to practice"}</h1><p>{state === "unlinked" ? "Your Neuron login needs to be linked to a learner account." : "Your sentences and saved answers stay with your account."}</p><Link className="button primary" href={state === "unlinked" ? "/connections" : workbench ? "/login?next=translate" : "/login"}>{state === "unlinked" ? "View account" : "Sign in"}</Link></section>;

  const visibleHistory = history.filter(item => (item.dont_know ? "Don’t know" : item.text).toLocaleLowerCase().includes(historySearch.toLocaleLowerCase()));

  return <div className={cx("language-practice")} data-exercise-layout={layout}>
    <div className={cx("page-heading")}><div><div className={cx("eyebrow")}>APPLY WHAT YOU KNOW</div><h1>{conceptPractice ? "Concept practice" : listeningPractice ? "A little closer. A little clearer." : practiceQueue ? "Your daily Q&A." : workbench ? "Translation workbench" : "One sentence at a time."}</h1><p>{workbench ? "Translate in either direction, then review your grade and XP." : conceptPractice ? "Practice the words, phrases, and grammar you want to remember." : listeningPractice ? "Listen to Mandarin built from your reviewed characters. Start small, write the meaning, then explore what you heard." : practiceQueue ? "Revisit a question that needs practice, or try a new sentence." : "Translate a Mandarin sentence into English. New sentences give extra emphasis to characters from recent mistakes, using only your reviewed Anki vocabulary."}</p></div><Link href={practiceQueue ? "/sentences" : "/practice"} className={cx("button secondary")}>{practiceQueue ? "Sentence practice" : "All practice"} <Icon name="arrow" size={16} /></Link></div>
    <nav className={cx("practice-page-links")} aria-label="Practice modes"><Link href="/practice" aria-current={practiceQueue ? "page" : undefined}><Icon name="spark" size={17} />Daily practice</Link><Link href="/sentences" aria-current={!practiceQueue && !listeningPractice && !conceptPractice ? "page" : undefined}><Icon name="book" size={17} />Sentence practice</Link><Link href="/listening" aria-current={listeningPractice ? "page" : undefined}><Icon name="sound" size={17} />Listening practice</Link><Link href="/concepts" aria-current={conceptPractice ? "page" : undefined}><Icon name="cards" size={17} />Concepts</Link></nav>
    {workbench && <TranslationXp key={[owner, review?.answer.id, review?.assessments[0]?.id, review?.assessments[0]?.state].join("/")} attemptId={review?.answer.id} />}
    {(!conceptPractice || question) && <ExerciseLayoutPicker layout={layout} />}
    {error && <p className={cx("speech-status")} role="alert">{error}</p>}
    {notice && <p className={cx("speech-status")} role="status">{notice}</p>}
    {conceptPractice && owner && <PracticeFocus key={owner} hidden={!!question} busy={!!busy} disabled={!!busy || !ready} onPractice={generateFocus} />}
    {practiceQueue && !inPlan && !shuffledPractice && <section className={cx("panel exercise-panel queue-panel")}>
      <div className={cx("exercise-toolbar")}><div><h2>Daily Q&amp;A</h2><p>Work through translation, listening and any due pattern reviews at your own pace. The duration is an estimate.</p></div></div>
      <div className={cx("exercise-body daily-plan-controls")}>
        <label>Practice duration: {minutes} minutes<input aria-label="Daily practice duration" type="range" min={5} max={60} step={5} value={minutes} disabled={!!busy} onChange={event => setMinutes(Number(event.target.value))} /></label>
        <button ref={createPlanButton} className={cx("button primary")} disabled={!!busy || !ready} onClick={() => void createPlan()}>Create daily plan</button>
      </div>
    </section>}
    {practiceQueue && !inPlan && !shuffledPractice && <section className={cx("panel exercise-panel queue-panel")} aria-busy={queueLoading} aria-label="Your practice queue">
      <div className={cx("exercise-toolbar")}><div><h2>Your practice queue</h2><p>Revisit sentences where your last graded answer missed some meaning.</p></div><button className={cx("button secondary")} disabled={queueLoading} onClick={() => void loadFailedQuestions(queueOffset)}>Refresh queue</button></div>
      <div className={cx("exercise-body")}>
        <div className={cx("queue-actions")}>
          <button className={cx("button primary")} disabled={!!busy || !ready} onClick={() => void nextSavedQuestion(true)}>Shuffle saved questions</button>
          <button className={cx("button secondary")} disabled={!!busy || queueLoading || !failedQuestions.length || !!queueError} onClick={() => revisit(failedQuestions[0])}>Retry next question</button>
          <button className={cx("button secondary")} disabled={!!busy || !ready} onClick={() => void generate()}><Icon name="spark" size={17} />Generate a new sentence</button>
        </div>
        {!shuffledPractice && shuffleMessage && <p role="status">{shuffleMessage}</p>}
        {queueLoading && <p className={cx("queue-status")} role="status">Loading your saved questions…</p>}
        {queueError ? <div className={cx("queue-status")} role="alert"><p>{queueError}</p><button className={cx("button secondary")} disabled={queueLoading} onClick={() => void loadFailedQuestions(queueOffset)}>Reload practice queue</button></div>
          : !queueLoading && !failedQuestions.length ? <p className={cx("queue-status")}>No questions to revisit on this page. Generate a new sentence whenever you’re ready.</p> : null}
        {!queueError && failedQuestions.length > 0 && <ul className={cx("queue-list")}>{failedQuestions.map(item => <li key={item.id}>
          <div><p lang="zh-Hans">{item.listening ? "Listening sentence · " + listeningLengths[item.listening.length_level] : item.mandarin}</p><small>{item.difficulty}</small></div>
          <button className={cx("button secondary")} disabled={!!busy || queueLoading} onClick={() => revisit(item)} aria-label={item.listening ? "Retry listening sentence" : "Retry sentence " + item.mandarin}>Try again</button>
        </li>)}</ul>}
        <div className={cx("queue-pagination")}>
          <button className={cx("button secondary")} disabled={queueLoading || queueOffset === 0} onClick={() => void loadFailedQuestions(Math.max(0, queueOffset - 20))}>Previous questions</button>
          <span>{queueOffset ? "Page " + (Math.floor(queueOffset / 20) + 1) : "Most recent first"}</span>
          <button className={cx("button secondary")} disabled={queueLoading || !queueHasMore || !!queueError} onClick={() => void loadFailedQuestions(queueOffset + 20)}>More questions</button>
        </div>
      </div>
    </section>}
    {(!conceptPractice || question) && <section className={cx("panel exercise-panel current-exercise")} aria-busy={!!busy} aria-label="Current exercise">
      {inPlan && slide ? <div className={cx("exercise-toolbar")}>
        <div>
          <p className={cx("eyebrow")}>DAILY Q&amp;A</p>
          <h2 ref={slideHeading} tabIndex={-1}>Exercise {slideIndex + 1} of {plan.length}</h2>
          <p>{slide.pattern_attempt_id && "Pattern review · "}{planLabels[slide.kind]}</p>
          <progress className={cx("daily-plan-progress")} aria-label="Daily plan exercises answered" value={planIndex} max={plan.length} />
        </div>
        {!planComplete && <button className={cx("button secondary")} disabled={!!busy} onClick={endPlan}>End plan</button>}
      </div> : shuffledPractice ? <div className={cx("exercise-toolbar")}><h2 ref={exerciseHeading} tabIndex={-1}>Shuffled practice</h2>
        <button className={cx("button secondary")} disabled={!!busy} onClick={clearExercise}>End shuffle</button>
      </div> : <div className={cx("exercise-toolbar")}><div><h2 ref={exerciseHeading} tabIndex={-1}>{conceptPractice ? "Concept exercise" : listeningPractice ? "Your listening studio" : reverse ? "English → Mandarin translation" : "Mandarin → English translation"}</h2><p>{listeningPractice ? "Two small adjustments. A listening challenge that fits you." : "Fresh sentences made from the characters you’ve reviewed."}</p></div>{!listeningPractice && !conceptPractice && <label className={cx("difficulty-select")}>Translation direction<select value={reverse ? "reverse" : "forward"} disabled={!!busy} onChange={event => { setReverse(event.target.value === "reverse"); resetGeneration(); }}><option value="forward">Mandarin → English</option><option value="reverse">English → Mandarin</option></select></label>}{!listeningPractice && !conceptPractice && <label className={cx("difficulty-select")}>Next sentence difficulty<select value={difficulty} disabled={!!busy} onChange={event => { setDifficulty(event.target.value as Difficulty); resetGeneration(); }}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>}</div>}
      {listeningPractice && <div className={cx("listening-settings")} aria-label="Next listening exercise settings">
        <label className={cx("listening-slider")} htmlFor="listening-length"><span>Sentence length<output htmlFor="listening-length">{listeningLengths[lengthLevel]}</output></span>
          <input id="listening-length" aria-label="Sentence length" type="range" min={0} max={4} step={1} value={lengthLevel} aria-valuetext={listeningLengths[lengthLevel]} disabled={!!busy} onChange={event => { setLengthLevel(Number(event.target.value)); resetGeneration(); }} />
          <span className={cx("slider-scale")}><small>A short phrase</small><small>A longer sentence</small></span>
        </label>
        <label className={cx("listening-slider")} htmlFor="listening-difficulty"><span>Character difficulty<output htmlFor="listening-difficulty">{listeningFamiliarity[characterDifficulty]}</output></span>
          <input id="listening-difficulty" aria-label="Character difficulty" type="range" min={0} max={4} step={1} value={characterDifficulty} aria-valuetext={listeningFamiliarity[characterDifficulty]} disabled={!!busy} onChange={event => { setCharacterDifficulty(Number(event.target.value)); resetGeneration(); }} />
          <span className={cx("slider-scale")}><small>Know well</small><small>More challenging</small></span>
        </label>
        <p className={cx("listening-settings-note")}>{listeningHints[characterDifficulty]} Length counts Chinese characters, excluding punctuation. Changes apply to your next exercise.</p>
        <details className={cx("listening-familiarity-note")}><summary>How familiarity works</summary><p>Listening uses the same reviewed vocabulary, AI sentence generator and answer evaluation as reading practice. Easier settings favor familiar characters and simple phrases. Other reviewed characters remain available so the AI can form natural sentences. Length is independent; only the audio is presented before you answer.</p></details>
      </div>}

      <div className={cx("exercise-body")}>
        {question ? <div className={cx("exercise-content")}>
          <div className={cx("exercise-cue")}>
            <div className={cx("exercise-meta")}><span className={cx("eyebrow")}>{question.situation ? "WHAT WOULD YOU SAY?" : audioFirst ? "LISTEN. WHAT DOES IT MEAN?" : "WHAT DOES THIS SENTENCE MEAN?"}</span><span className={cx("exercise-level")}>{question.listening ? listeningLengths[question.listening.length_level] : question.difficulty}</span></div>
            {audioFirst && !review ? <div className={cx("listening-stage")}><span className={cx("listening-orb")} data-playing={sound.playing}><Icon name="sound" size={36} /></span><h3>{sound.playing ? "Listen closely…" : "Let your ears lead."}</h3><p>The Chinese, pinyin and meaning stay hidden until you answer.</p></div>
              : <p className={cx("sentence-prompt")} lang={reverseQuestion ? "en" : "zh-CN"}>{reverseQuestion
                ? promptText
                : <ExploreText text={promptText} enabled={!!review} activeIndex={spokenIndex} />}</p>}
            {(audioFirst || review) && <div className={cx("listen-actions")}><button className={cx("button secondary")} disabled={sound.loading || !!busy} onClick={() => void listen()}><Icon name="sound" size={18} />{sound.loading ? "Loading audio…" : playedQuestionId === question.id ? "Replay audio" : "Listen"}</button>{sound.playing && <button className={cx("button secondary")} onClick={stop}>Stop</button>}</div>}
          </div>
          <div className={cx("exercise-response")}>
            <label className={cx("translation-draft")}>{audioFirst ? "What did you hear? Write the meaning in English" : question?.situation ? "Your reply in Mandarin" : reverseQuestion ? "Your Mandarin translation" : "Your English translation"}<textarea value={answer} disabled={!!busy || !!review} onChange={event => setAnswer(event.target.value)} maxLength={8000} rows={layout === "compact" ? 2 : 4} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !busy && !review && answer.trim()) { event.preventDefault(); void submit(); } }} placeholder={question?.situation ? "Write what you’d say…" : "Write the meaning in your own words…"} /><span className={cx("draft-hint")}>{review ? "Your saved response" : "Your own words are enough. Ctrl / ⌘ + Enter to submit."}</span></label>
            {!review && <div className={cx("listen-actions")}><button className={cx("button primary")} disabled={!!busy || !answer.trim()} onClick={() => void submit()}>Submit for grading</button><button className={cx("button secondary")} disabled={!!busy} onClick={() => void submit(true)}>Don’t know</button></div>}
          </div>
          {review && <section className={cx("review-panel")} aria-label="Answer review">
            <div className={cx("review-heading")}><div><span className={cx("eyebrow")}>ANSWER REVIEW</span><h3>{completed?.result ? completed.result.correctness === 1 ? "You’ve got the meaning." : "A little more to discover." : "Your answer is saved."}</h3></div>{completed?.result && <span className={cx("score-badge")}>{completed.result.naturalness != null
              ? `Message · ${Math.round(completed.result.correctness * 100)}% · Naturalness · ${Math.round(completed.result.naturalness * 100)}%`
              : `Correctness: ${completed.result.correctness.toFixed(2)} / 1`}</span>}</div>
            <div className={cx("review-grid")}><div><h4>{question?.situation ? "One possible reply" : "Reference"}</h4>{reverseQuestion
              ? <p lang="zh-CN"><ExploreText text={mandarinText} enabled activeIndex={spokenIndex} /></p>
              : <p>{review.question.content.english}</p>}<p className={cx("pinyin")} lang="zh-Latn-pinyin">{review.question.content.pinyin}</p></div><div><h4>{completed?.result ? "Your feedback" : "Assessment status"}</h4>{review.answer.dont_know && <p><strong>You chose “Don’t know”.</strong> This counts as 0 and the sentence stays in your practice queue.</p>}{completed?.result ? !review.answer.dont_know && <><p>{completed.result.feedback}</p><p><strong>{question?.situation ? "Suggested reply" : "Suggested translation:"}</strong> {completed.result.suggested_translation}</p></> : <><p>Assessment is {review.assessments[0]?.state ?? "pending"}. This has not been counted as an incorrect answer.</p><button className={cx("button secondary")} disabled={!!busy} onClick={() => void retry()}>Retry assessment</button></>}</div></div>
            <p className={cx("explore-hint")}><Icon name="spark" size={16} />Select any Chinese character above to explore its meaning and sound.</p>
            {canPracticePattern && <AttemptReflection key={review.answer.id} attemptId={review.answer.id} />}
            {!inPlan && canPracticePattern && <div className={cx("listen-actions")}><button className={cx("button secondary")} disabled={!!busy} onClick={() => void practicePattern()}><Icon name="spark" size={16} />Practice this pattern</button></div>}
          </section>}
        </div> : !inPlan && <div className={cx("exercise-empty")}><span className={cx("empty-symbol")}><Icon name={listeningPractice ? "sound" : "book"} size={32} /></span><span className={cx("eyebrow")}>A LITTLE PRACTICE, EVERY DAY</span><h3>{listeningPractice ? "Make room for listening." : practiceQueue ? "Build on what you know." : "Let’s find the meaning."}</h3><p>{practiceQueue ? "Choose a saved question above, or generate a new sentence. Every new answer is saved as a separate attempt." : listeningPractice ? "Start with a short phrase and familiar characters. Generate your first listening exercise when you’re ready." : "Generate a sentence when you’re ready. Your answer and feedback will be saved to your Chapp account."}</p><div className={cx("empty-guide")}><span>01 · {listeningPractice ? "Listen at your pace" : "Read a new sentence"}</span><span>02 · Try the meaning</span><span>03 · Explore the answer</span></div></div>}
        <div className={cx("exercise-bottom")}>
          <span role="status">{busy || (shuffledPractice && shuffleMessage) || (planComplete ? "All planned exercises answered." : review ? "Saved to your account" : inPlan && !question ? "This exercise couldn’t load." : "Meaning matters; imperfect English is welcome.")}</span>
          {inPlan && planComplete &&
            <button className={cx("button primary")} disabled={!!busy} onClick={endPlan}>Finish daily plan</button>}
          {inPlan && !planComplete && (review || !question && !busy) &&
            <button className={cx("button primary")} disabled={!!busy} onClick={() => void generate()}>
              {question ? "Next exercise" : "Retry exercise"} <Icon name="arrow" size={16} />
            </button>}
          {shuffledPractice && <button className={cx("button primary")} disabled={!!busy} onClick={() => void nextSavedQuestion(!!shuffleMessage)}>
            {shuffleMessage ? "Shuffle again" : review ? "Next saved question" : "Skip question"} <Icon name="arrow" size={16} />
          </button>}
          {conceptPractice && <button className={cx("button secondary")} disabled={!!busy} onClick={() => { clearExercise(); window.requestAnimationFrame(() => document.getElementById("saved-concepts")?.focus()); }}>Back to concepts</button>}
          {!conceptPractice && !inPlan && !shuffledPractice && <button className={cx("button primary")} disabled={!!busy || !ready} onClick={() => void generate()}><Icon name="spark" size={17} />{listeningPractice ? question ? "Next listening exercise" : "Start listening practice" : question ? "Generate next sentence" : "Generate sentence"}</button>}
        </div>
      </div>
      {sound.error && <p className={cx("speech-status")} role="alert">{sound.error}</p>}
      <details className={cx("audio-settings")}><summary>Audio settings</summary><div className={cx("audio-controls")}><label>Playback speed<select value={rate} onChange={event => { stop(); setRate(Number(event.target.value)); }}><option value={0.65}>Extra slow</option><option value={0.8}>Slow</option><option value={1}>Normal</option></select></label></div><AudioCalibration /></details>
    </section>}
    {!conceptPractice && !inPlan && <section className={cx("panel exercise-panel history-panel")} aria-label="Saved attempts"><div className={cx("exercise-toolbar")}><div><h2>Saved attempts <span className={cx("history-count")}>{history.length}</span></h2><p>Your most recent submissions, including answers awaiting grading.</p></div>{history.length > 0 && <label className={cx("history-search")}><span className="sr-only">Search saved attempts</span><input type="search" value={historySearch} onChange={event => setHistorySearch(event.target.value)} placeholder="Find an answer…" /></label>}</div><div className={cx("history-body")}>{visibleHistory.length ? <ul className={cx("history-list")}>{visibleHistory.map(item => <li key={item.id}><button disabled={!!busy} onClick={() => void openAttempt(item.id)} aria-current={review?.answer.id === item.id ? "true" : undefined}><span className={cx("attempt-icon")}><Icon name="book" size={18} /></span><span className={cx("attempt-copy")}><strong>{item.dont_know ? "Don’t know" : item.text.slice(0, 90)}</strong><time dateTime={item.submitted_at}>{new Date(item.submitted_at).toLocaleString()}</time></span><span className={cx("attempt-open")}>Review <Icon name="arrow" size={16} /></span></button></li>)}</ul> : <p className={cx("history-empty")}>{history.length ? "No saved answers match your search." : "Your practice starts here. Submit an answer and it will appear in this space."}</p>}</div></section>}
  </div>;
}
