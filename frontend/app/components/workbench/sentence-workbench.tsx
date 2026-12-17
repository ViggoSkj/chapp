"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { listeningLengths } from "../../lib/listening";
import { useAccount } from "../account";
import { SelectedCharacter } from "../learning-support";
import { Pinyin } from "../pinyin";
import { PageHead, PlayIcon, Seg } from "../ui/kit";
import { planLabels, useSentencePractice, type Difficulty, type PatternReview, type SentencePractice, type SentencePracticeRefs } from "../use-sentence-practice";
import { AttemptXp, ReadingLine, WhyMissed, whyChips } from "./practice-parts";
import { useLiveXp } from "./xp";

type Mode = "translate" | "daily";
type PracticeKind = "reading" | "reverse" | "listening";
type WorkbenchProps = { mode: Mode; libraryFocus?: string; initialKind?: PracticeKind; reviewItem?: string; patternReview?: PatternReview };

const DIFFICULTIES = [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]] as const;
const DURATIONS = [[5, "5 min"], [10, "10 min"], [15, "15 min"], [20, "20 min"], [30, "30 min"]] as const;
const SPEEDS = [[0.65, "Extra slow"], [0.8, "Slow"], [1, "Normal"]] as const;

function verdict(correctness: number) {
  return correctness >= 1 ? "You’ve got the meaning." : correctness >= 0.7 ? "Nearly there." : "A little more to discover.";
}

/**
 * Translate and Daily Q&A on the Workbench layout from the design board: the
 * exercise in the main column, the character card and queue/history in the
 * right rail, the corner assistant from the layout. All behaviour comes from
 * useSentencePractice, the same code the older pages run.
 */
export function SentenceWorkbench({ mode, libraryFocus, initialKind, reviewItem, patternReview }: WorkbenchProps) {
  const { refs: { slideHeading: slideHeadingRef, exerciseHeading: exerciseHeadingRef, createPlanButton: planButtonRef }, ...p } =
    useSentencePractice(mode === "daily" ? { practiceQueue: true } : { workbench: true, libraryFocus, initialKind, reviewItem, patternReview });
  const { refresh } = useLiveXp();
  const onXp = useCallback(() => refresh(), [refresh]);

  if (p.state !== "signed-in") return <>
    <PageHead eyebrow={mode === "daily" ? "Daily Q&A" : "Translate"} title={mode === "daily" ? "Fix what tripped you up." : "Translate a sentence."} />
    <section className="card" style={{ padding: 28 }}>
      <h2 className="h2">{p.state === "loading" ? "Checking your account…" : p.state === "unlinked" ? "Link your learner account" : "Sign in to practise"}</h2>
      <p>{p.state === "unlinked" ? "Your Neuron login needs to be linked to a learner account." : "Your sentences, answers and XP stay with your account."}</p>
      {p.state !== "loading" && <Link className="btn yel" style={{ alignSelf: "flex-start" }} href={p.state === "unlinked" ? "/connections" : mode === "translate" ? "/login?next=translate" : "/login"}>{p.state === "unlinked" ? "View account" : "Sign in"}</Link>}
    </section>
  </>;

  return <>
    {mode === "daily" ? <DailyHead p={p} /> : <TranslateHead p={p} />}
    {p.error && <div className="toast" role="alert" style={{ background: "#FFD2DE" }}><b>Something went wrong.</b><span className="grow">{p.error}</span></div>}
    {p.notice && <div className="toast" role="status" style={{ background: "#FFE3A1", boxShadow: "none" }}><span className="grow">{p.notice}</span></div>}
    <div className="work">
      <div className="stack" style={{ gap: 20 }}>
        {mode === "daily" && !p.inPlan && !p.shuffledPractice && !p.question && <StartPlan p={p} planButtonRef={planButtonRef} />}
        {p.planComplete && !p.review ? <PlanDone p={p} />
          : p.question ? (mode === "translate" ? <TranslateCard p={p} headingRef={exerciseHeadingRef} onXp={onXp} /> : <ExerciseCard p={p} headingRef={p.inPlan ? slideHeadingRef : exerciseHeadingRef} onXp={onXp} />)
          : mode === "translate" ? <EmptyTranslate p={p} />
          : p.inPlan ? <section className="card" style={{ padding: 28 }}><p className="status" role="status">{p.busy || "This exercise couldn’t load."}</p>
            {!p.busy && <button className="btn blue" type="button" style={{ alignSelf: "flex-start" }} onClick={() => void p.generate()}>Retry exercise</button>}</section>
          : null}
      </div>
      <aside className="rail">
        <SelectedCharacter />
        {mode === "daily" ? <RevisitQueue p={p} /> : <RecentAttempts p={p} />}
      </aside>
    </div>
  </>;
}

function TranslateHead({ p }: { p: SentencePractice }) {
  const kind = p.translateListening ? "listening" : p.reverse ? "reverse" : "reading";
  const dueReview = p.reviewItem || p.patternReview;
  return <PageHead eyebrow={dueReview ? "Review" : p.libraryFocus ? "Focused translation" : "Translate"}
    title={p.question?.situation ? "Write in your own words" : kind === "listening" ? "Listen → English" : planLabels[kind]}>
    {!dueReview && <Seg label="Direction" options={[["reading", "中 → EN"], ["listening", "Listen → EN"], ["reverse", "EN → 中"]] as const} value={kind}
      onChange={value => { if (p.busy) return; p.setTranslateListening(value === "listening"); p.setReverse(value === "reverse"); p.resetGeneration(); }} />}
    {!p.patternReview && <Seg label="Difficulty" options={DIFFICULTIES} value={p.difficulty}
      onChange={(value: Difficulty) => { if (p.busy) return; p.setDifficulty(value); p.resetGeneration(); }} />}
    {!dueReview && <button className="btn sm blue" type="button" disabled={!!p.busy || !p.ready} onClick={() => void p.generate()}>New sentence</button>}
    {dueReview ? <Link className="btn sm" href="/reviews">Back to Review</Link>
      : p.libraryFocus && <Link className="btn sm" href="/translate">Clear focus</Link>}
  </PageHead>;
}

function DailyHead({ p }: { p: SentencePractice }) {
  if (p.inPlan) return <>
    <PageHead eyebrow="Daily Q&A" title="Fix what tripped you up.">
      <span className="badge b-info">Plan · {Math.min(p.slideIndex + 1, p.plan.length)} of {p.plan.length}</span>
      {!p.planComplete && <button className="btn sm" type="button" disabled={!!p.busy} onClick={p.endPlan}>End session</button>}
    </PageHead>
    <div className="bar blue" role="progressbar" aria-label="Daily plan exercises answered" aria-valuemin={0} aria-valuemax={p.plan.length} aria-valuenow={p.planIndex}>
      <i style={{ width: `${Math.round(p.planIndex / p.plan.length * 100)}%` }} />
    </div>
  </>;
  if (p.shuffledPractice) return <PageHead eyebrow="Daily Q&A" title="Shuffled saved questions.">
    <button className="btn sm" type="button" disabled={!!p.busy} onClick={p.clearExercise}>End shuffle</button>
  </PageHead>;
  return <PageHead eyebrow="Daily Q&A" title="Fix what tripped you up.">
    {p.question && <button className="btn sm" type="button" disabled={!!p.busy} onClick={p.clearExercise}>Back to today’s plan</button>}
  </PageHead>;
}

function StartPlan({ p, planButtonRef }: { p: SentencePractice; planButtonRef: SentencePracticeRefs["createPlanButton"] }) {
  return <section className="card blue" style={{ padding: 28, gap: 18 }}>
    <span className="badge" style={{ color: "#1B1F3B", alignSelf: "flex-start" }}>Today’s plan · about {p.minutes} min</span>
    <h2 className="h2" style={{ fontSize: 30 }}>Translation, listening and any pattern reviews that are due, one at a time.</h2>
    <div className="row"><span className="small" style={{ fontWeight: 700 }}>How long?</span>
      <Seg label="Practice duration" options={DURATIONS} value={p.minutes} onChange={value => { if (!p.busy) p.setMinutes(value); }} /></div>
    <div className="actionbar">
      <span className="small" style={{ color: "#DCE3FF" }}>The time is an estimate. Stop whenever you like; answered exercises stay saved.</span>
      <button ref={planButtonRef} className="btn yel" type="button" disabled={!!p.busy || !p.ready} onClick={() => void p.createPlan()}>{p.busy || "Start today’s plan →"}</button>
    </div>
    <div className="row" style={{ gap: 8 }}>
      <button className="btn sm" type="button" disabled={!!p.busy || !p.ready} onClick={() => void p.nextSavedQuestion(true)}>Shuffle saved questions</button>
      <button className="btn sm" type="button" disabled={!!p.busy || !p.ready} onClick={() => void p.generate()}>New sentence instead</button>
    </div>
  </section>;
}

function PlanDone({ p }: { p: SentencePractice }) {
  return <section className="card mint" style={{ padding: 28, gap: 16 }}>
    <h2 className="h2" style={{ fontSize: 30 }}>Plan complete.</h2>
    <p>You answered all {p.plan.length} exercises. Your answers and XP are saved.</p>
    <div className="row"><button className="btn yel" type="button" disabled={!!p.busy} onClick={p.endPlan}>Finish daily plan</button><Link className="btn" href="/">Back to Today</Link></div>
  </section>;
}

function EmptyTranslate({ p }: { p: SentencePractice }) {
  return <section className="card" style={{ padding: 28, gap: 16 }}>
    <span className="eyebrow">Ready when you are</span>
    <h2 className="h2">{p.translateListening ? "Listen to Mandarin and write what it means." :
      p.reverse ? "Translate a sentence or reply to a situation in Mandarin." : "Read a Mandarin sentence and say what it means."}</h2>
    <p>Sentences are built from the characters you’ve reviewed in Anki. Your answer, grade and XP are saved to your account.</p>
    <button className="btn blue" type="button" style={{ alignSelf: "flex-start" }} disabled={!!p.busy || !p.ready} onClick={() => void p.generate()}>{p.busy || "Generate a sentence"}</button>
  </section>;
}

function AudioControls({ p }: { p: SentencePractice }) {
  const q = p.question!;
  return <div className="row" style={{ gap: 8 }}>
    <button className="btn sm" type="button" disabled={p.sound.loading || !!p.busy} onClick={() => void p.listen()}>
      <PlayIcon size={16} />{p.sound.loading ? "Loading audio…" : p.playedQuestionId === q.id ? "Replay" : "Listen"}</button>
    {p.sound.playing && <button className="btn sm" type="button" onClick={p.stop}>Stop</button>}
    <Seg label="Playback speed" options={SPEEDS} value={p.rate} onChange={value => { p.stop(); p.setRate(value); }} />
    {p.sound.error && <span className="small" role="alert">{p.sound.error}</span>}
  </div>;
}

function AnswerBox({ p, compact = false }: { p: SentencePractice; compact?: boolean }) {
  const label = p.audioFirst ? "What did you hear? Write the meaning in English" : p.question?.situation ? "Your reply in Mandarin" : p.reverseQuestion ? "Your Mandarin" : "Your English translation";
  return <>
    <label className="field">{label}
      <textarea value={p.answer} disabled={!!p.busy || !!p.review} maxLength={8000} lang={p.reverseQuestion ? "zh-Hans" : "en"}
        style={p.reverseQuestion ? { fontFamily: "'Noto Sans SC', Rubik, sans-serif", fontSize: 22, minHeight: compact ? 110 : 120 } : { minHeight: compact ? 110 : 120 }}
        placeholder={p.reverseQuestion ? "用中文写…" : "Type what the sentence means…"}
        onChange={event => p.setAnswer(event.target.value)}
        onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !p.busy && !p.review && p.answer.trim()) { event.preventDefault(); void p.submit(); } }} />
    </label>
    {!p.review && <div className="actionbar">
      <button className="btn ghost" type="button" disabled={!!p.busy} onClick={() => void p.submit(true)}>Don’t know</button>
      <div className="row"><span className="status" role="status">{p.busy}</span>
        <button className="btn blue" type="button" disabled={!!p.busy || !p.answer.trim()} onClick={() => void p.submit()}>Check answer</button></div>
    </div>}
  </>;
}

/** After-reveal block: grade, comparison, XP, why-missed and next steps. */
function Review({ p, onXp, next }: { p: SentencePractice; onXp: () => void; next: React.ReactNode }) {
  const review = p.review!;
  const grade = p.completed?.result;
  const run = review.assessments[0];
  const chips = p.audioFirst ? whyChips.listening : p.reverseQuestion ? whyChips.writing : whyChips.reading;
  const missed = review.answer.dont_know || p.canPracticePattern;
  return <>
    {grade && grade.naturalness != null ? <div className="stack" style={{ gap: 12 }}>
      <div className="row">
        <span className="badge b-info">Message · {Math.round(grade.correctness * 100)}%</span>
        <span className="badge b-new">Naturalness · {Math.round(grade.naturalness * 100)}%</span>
      </div>
      <p>{grade.feedback}</p>
    </div> : grade ? <div className="row" style={{ flexWrap: "nowrap", gap: 16 }}>
      <span className="score" style={{ width: 64, height: 64, fontSize: 22 }} aria-label={`Score ${Math.round(grade.correctness * 100)} of 100`}>{Math.round(grade.correctness * 100)}</span>
      <p><b style={{ color: "#1B1F3B" }}>{review.answer.dont_know ? "You chose “Don’t know”." : verdict(grade.correctness)}</b> {review.answer.dont_know ? "It counts as 0 and the sentence stays in your revisit queue." : grade.feedback}</p>
    </div> : <div className="toast" style={{ background: "#FFE3A1" }}>
      <span className="grow"><b>Your answer is saved.</b> Grading is {run?.state ?? "pending"}; it hasn’t been counted as wrong.</span>
      <button className="btn sm" type="button" disabled={!!p.busy} onClick={() => void p.retry()}>Retry grading</button>
    </div>}
    {grade?.target_grade && <p className="small">
      {grade.target_grade.verdict === "demonstrated" ? "You demonstrated the focused use." :
        grade.target_grade.verdict === "missed" ? "You missed the focused use." : "This answer left the focused use unassessed."}
      {grade.target_grade.quote && <> <q>{grade.target_grade.quote}</q></>}
    </p>}
    <div className="cmp">
      <div style={{ background: "#FFE3A1" }}><span className="lbl">You wrote</span><span style={{ fontWeight: 600 }} lang={p.reverseQuestion ? "zh-Hans" : "en"}>{review.answer.dont_know ? "Don’t know" : review.answer.text}</span></div>
      <div style={{ background: "#C9F3E7" }}><span className="lbl">{p.question?.situation ? "One possible reply" : "Reference"}</span>
        {p.reverseQuestion ? <span style={{ fontWeight: 600 }} lang="zh-Hans" className="hz">{p.mandarinText}</span> : <span style={{ fontWeight: 600 }}>{review.question.content.english}</span>}
        {grade?.suggested_translation && !review.answer.dont_know && (!p.question?.situation || grade.suggested_translation !== p.mandarinText) && <span className="small">{p.question?.situation ? "Another way to say it · " : "Closest to yours: "}{grade.suggested_translation}</span>}
      </div>
    </div>
    <AttemptXp attemptId={review.answer.id} gradeKey={`${run?.id}/${run?.state}`} onLoaded={onXp} />
    {missed && <WhyMissed key={review.answer.id} attemptId={review.answer.id} chips={chips} />}
    <div className="actionbar">
      <div className="row">
        {!p.inPlan && p.canPracticePattern && <button className="btn" type="button" disabled={!!p.busy} onClick={() => void p.practicePattern()}>Practise this pattern</button>}
        <Link className="btn sm" href={`/study?attempt=${encodeURIComponent(review.answer.id)}`}>Open in study workspace</Link>
      </div>
      <div className="row"><span className="status" role="status">{p.busy}</span>{next}</div>
    </div>
  </>;
}

function NextButton({ p }: { p: SentencePractice }) {
  if (p.reviewItem || p.patternReview) return <Link className="btn yel" href="/reviews">Back to Review</Link>;
  if (p.inPlan) return p.planComplete
    ? <button className="btn yel" type="button" disabled={!!p.busy} onClick={p.endPlan}>Finish daily plan</button>
    : <button className="btn yel" type="button" disabled={!!p.busy} onClick={() => void p.generate()}>Next question →</button>;
  if (p.shuffledPractice) return <button className="btn yel" type="button" disabled={!!p.busy} onClick={() => void p.nextSavedQuestion(!!p.shuffleMessage)}>{p.shuffleMessage ? "Shuffle again" : "Next saved question →"}</button>;
  return <button className="btn yel" type="button" disabled={!!p.busy || !p.ready} onClick={() => void p.generate()}>Next sentence →</button>;
}

/** Daily Q&A exercise, stacked as on the board. */
function ExerciseCard({ p, headingRef, onXp }: { p: SentencePractice; headingRef: SentencePracticeRefs["exerciseHeading"]; onXp: () => void }) {
  const q = p.question!;
  const slot = p.inPlan ? p.slide : undefined;
  const kind = p.audioFirst ? "Listening" : p.reverseQuestion ? "English → Mandarin" : "Mandarin → English";
  return <section className="card" style={{ padding: 28, gap: 18 }} aria-busy={!!p.busy} aria-label="Current exercise">
    <div className="row between">
      <div className="row">
        <h2 className="h3" ref={headingRef} tabIndex={-1}>{p.inPlan ? `Question ${p.slideIndex + 1}` : p.shuffledPractice ? "Saved question" : "Question"}</h2>
        <span className="badge b-info">{q.situation ? "Write in your own words" : slot ? planLabels[slot.kind] : kind}</span>
        {slot?.pattern_attempt_id && <span className="badge b-warn">Pattern review</span>}
      </div>
      <span className="small muted">{q.listening ? listeningLengths[q.listening.length_level] : q.difficulty}</span>
    </div>
    {p.audioFirst && !p.review ? <div className="listen-stage">
      <p><b style={{ color: "#1B1F3B" }}>{p.sound.playing ? "Listen closely…" : "Listen, then write what it means."}</b> The Chinese, pinyin and meaning stay hidden until you answer.</p>
      <AudioControls p={p} />
    </div> : p.reverseQuestion && !p.review ? <p className="prompt-en">{p.promptText}</p>
      : <>
        {p.reverseQuestion && <p className="prompt-en" style={{ fontSize: 20 }}>{p.promptText}</p>}
        <ReadingLine key={q.id} text={p.mandarinText} revealed={!!p.review} activeIndex={p.spokenIndex} />
        {p.review && <div className="row"><Pinyin text={p.review.question.content.pinyin} className="py" buttonClassName="btn sm" /><AudioControls p={p} /></div>}
      </>}
    <AnswerBox p={p} />
    {p.review && <Review p={p} onXp={onXp} next={<NextButton p={p} />} />}
  </section>;
}

/** Translate exercise: the board's split card, prompt left and answer right. */
function TranslateCard({ p, headingRef, onXp }: { p: SentencePractice; headingRef: SentencePracticeRefs["exerciseHeading"]; onXp: () => void }) {
  const q = p.question!;
  return <section className="card" style={{ padding: 0, gap: 0, overflow: "hidden" }} aria-busy={!!p.busy} aria-label="Current exercise">
    <div className="split">
      <div className="stack" style={{ padding: 26, gap: 14, background: "#DCE3FF" }}>
        <h2 className="lbl" ref={headingRef} tabIndex={-1}>{q.situation ? "The situation" : p.reverseQuestion ? "English" : "Mandarin"}</h2>
        {p.audioFirst && !p.review ? <AudioControls p={p} />
          : p.reverseQuestion ? <p className="prompt-en">{p.promptText}</p>
          : <ReadingLine key={q.id} text={p.promptText} revealed={!!p.review} activeIndex={p.spokenIndex} />}
        {q.situation && !p.review && <p className="small">Write what you’d actually say. You’ll get feedback on your message and how natural it sounds.</p>}
        {q.target_cue && <p className="small">Translate using <b lang="zh-Hans">{q.target_cue}</b>.</p>}
        <span className="badge b-new" style={{ alignSelf: "flex-start" }}>{q.difficulty}</span>
      </div>
      <div className="stack" style={{ padding: 26, gap: 14 }}><AnswerBox p={p} compact /></div>
    </div>
    {p.review && <div className="stack" style={{ padding: 26, gap: 16, borderTop: "2px solid #1B1F3B" }}>
      {p.reverseQuestion && <><span className="lbl">{q.situation ? "One possible reply" : "Reference"} · tap a character</span>
        <ReadingLine key={`${q.id}:ref`} text={p.mandarinText} revealed activeIndex={p.spokenIndex} /></>}
      <div className="row"><Pinyin text={p.review.question.content.pinyin} className="py" buttonClassName="btn sm" /><AudioControls p={p} /></div>
      <Review p={p} onXp={onXp} next={<NextButton p={p} />} />
    </div>}
  </section>;
}

function RevisitQueue({ p }: { p: SentencePractice }) {
  return <section className="card queue" style={{ padding: 20, gap: 12 }} aria-busy={p.queueLoading} aria-label="Revisit queue">
    <div className="row between"><h2 className="h3">Revisit queue</h2>{p.failedQuestions.length > 0 && <span className="badge b-bad">{p.failedQuestions.length}{p.queueHasMore ? "+" : ""}</span>}</div>
    {p.queueError ? <><p className="small" role="alert">{p.queueError}</p><button className="btn sm" type="button" disabled={p.queueLoading} onClick={() => void p.loadFailedQuestions(p.queueOffset)}>Reload</button></>
      : p.queueLoading && !p.failedQuestions.length ? <p className="small muted" role="status">Loading your saved questions…</p>
      : !p.failedQuestions.length ? <p className="small">Nothing to revisit. Questions you miss land here.</p>
      : <ul className="list">{p.failedQuestions.slice(0, 8).map(item => <li key={item.id} style={p.question?.id === item.id ? { background: "#DCE3FF" } : undefined}>
        <span className="grow hz" lang="zh-Hans">{item.listening ? `Listening · ${listeningLengths[item.listening.length_level]}` : item.mandarin}</span>
        <button className="btn sm" type="button" disabled={!!p.busy || p.inPlan} onClick={() => p.revisit(item)} aria-label={item.listening ? "Try the listening sentence again" : `Try ${item.mandarin} again`}>Try again</button>
      </li>)}</ul>}
    <div className="row between small">
      <button className="btn sm" type="button" disabled={p.queueLoading || p.queueOffset === 0} onClick={() => void p.loadFailedQuestions(Math.max(0, p.queueOffset - 20))}>Newer</button>
      <span>{p.queueOffset ? `Page ${Math.floor(p.queueOffset / 20) + 1}` : "Most recent first"}</span>
      <button className="btn sm" type="button" disabled={p.queueLoading || !p.queueHasMore} onClick={() => void p.loadFailedQuestions(p.queueOffset + 20)}>Older</button>
    </div>
  </section>;
}

function RecentAttempts({ p }: { p: SentencePractice }) {
  const [query, setQuery] = useState("");
  const items = p.history.filter(item => (item.dont_know ? "Don’t know" : item.text).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <section className="card" style={{ padding: 20, gap: 12 }} aria-label="Saved attempts">
    <div className="row between"><h2 className="h3">Recent</h2><span className="badge b-new">{p.history.length}</span></div>
    {p.history.length > 4 && <input className="whyin" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an answer…" aria-label="Search saved attempts" />}
    {items.length ? <ul className="list">{items.slice(0, 8).map(item => <li key={item.id} style={p.review?.answer.id === item.id ? { background: "#DCE3FF" } : undefined}>
      <button type="button" className="grow small" disabled={!!p.busy} onClick={() => void p.openAttempt(item.id)}
        style={{ all: "unset", cursor: "pointer", flex: 1, minWidth: 0, fontWeight: 600 }} aria-current={p.review?.answer.id === item.id ? "true" : undefined}>
        {item.dont_know ? "Don’t know" : item.text.slice(0, 70)}
        <span className="muted" style={{ display: "block", fontWeight: 400, fontSize: 12 }}>{new Date(item.submitted_at).toLocaleString()}</span>
      </button>
    </li>)}</ul> : <p className="small">{p.history.length ? "No saved answers match." : "Your answers will appear here."}</p>}
  </section>;
}

/** Remounts the practice state when the signed-in learner changes. */
export function SentenceWorkbenchPage(props: WorkbenchProps) {
  const { learner } = useAccount();
  const key = [learner?.chapp_user_id, props.libraryFocus, props.initialKind, props.reviewItem, props.patternReview?.attemptId, props.patternReview?.stage].join(":");
  return <SentenceWorkbench key={key} {...props} />;
}
