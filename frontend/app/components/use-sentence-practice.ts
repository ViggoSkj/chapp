"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount } from "./account";
import type { ListeningOptions } from "../lib/listening";
import { requestId } from "../lib/api";
import { useLearningPage, useLearningSupport } from "./learning-support";
import { useCachedAudio } from "./use-cached-audio";
import { learningApi } from "../lib/learning-api";
import type { CharacterAudio } from "../lib/character-cache";
import { useExerciseTimer } from "./use-exercise-timer";
import { useExerciseLayout } from "./exercise-layout";
import { trackUsage } from "../lib/usage";
import { localPracticeDay, readDailySession, saveDailySession } from "../lib/daily-session";
import type { ConceptSelection } from "./practice-focus";

// Sentence practice state shared by every translation-style page: daily plan,
// practice queue, saved attempts, generation, submission, grading and audio.
// Old pages (listening, concepts, sentences) and the Workbench pages render it
// differently; the behaviour lives here once.
export type Question = { id: string; mandarin: string; difficulty: string; answer_language?: string; situation?: boolean; listening?: ListeningOptions | null; target_cue?: string | null };
export type Answer = { id: string; exercise_id: string; text: string; submitted_at: string; dont_know?: boolean };
export type Grade = { correctness: number; naturalness?: number; feedback: string; suggested_translation: string; target_grade?: { verdict: "demonstrated" | "missed" | "unassessed"; quote?: string | null } };
export type Run = { id: string; state: string; result?: Grade; error_code?: string };
export type Review = { answer: Answer; question: { id: string; content: { mandarin: string; english: string; pinyin: string }; difficulty: string; answer_language?: string; situation?: boolean; listening?: ListeningOptions | null }; assessments: Run[] };
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type PlanSlot = { kind: "reading" | "reverse" | "listening"; pattern_attempt_id?: string | null; review_number?: number | null };
export type PatternReview = { attemptId: string; stage: number };
type PreparedSound = { owner: string; id: string; work: Promise<CharacterAudio>; controller: AbortController };
export const planLabels = { reading: "Mandarin → English", reverse: "English → Mandarin", listening: "Listening" };
class ApiError extends Error {
  constructor(message: string, readonly definitiveGenerationFailure = false) { super(message); }
}

async function api<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/chapbackend-api${path}`, {
    method: body === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store", signal,
    headers: body === undefined ? {} : { "Content-Type": "application/json", "X-Chapp-Request": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 401) throw new Error("Sign in through Neuron, then return to practice.");
    if (response.status === 403) throw new Error("Access unavailable. Your Neuron login must be linked to a manually created Chapp user.");
    const text = await response.text();
    const known = ["anki-not-configured", "openai-not-configured", "unmapped-note-type", "no-eligible-characters", "unknown-generated-character",
      "generation-incomplete-use-new-request", "invalid-character-policy", "invalid-generated-question", "disallowed-generated-character", "dependency-failed",
      "anki-read-failed", "anki-action-failed", "openai-request-failed", "incomplete-provider-response", "provider-refused-or-empty",
      "source-field-schema-changed", "unsupported-expression-format", "invalid-mapped-expression", "source-too-large-narrow-selection-required"];
    const code = known.find(value => text.includes(value));
    if (text.includes("no-eligible-characters")) throw new ApiError("No reviewed characters are available. Refresh your Anki source or review some words first.", true);
    if (text.includes("insufficient-listening-vocabulary")) throw new ApiError("Your reviewed vocabulary is too small for a meaningful phrase. Keep reviewing words in Anki; characters won’t be repeated just to fill the length.", true);
    if (text.includes("focus-no-natural-sentence")) throw new ApiError("A natural sentence could not be verified for this focus. Try a new round or change the difficulty.", true);
    if (text.includes("invalid-listening-content") || text.includes("no-natural-sentence")) throw new ApiError("A natural phrase could not be made with these settings. Adjust the difficulty or sentence length and try again.", true);
    if (text.includes("listening-length-mismatch")) throw new ApiError("The generated sentence did not fit your selected length. Please generate a new one.", true);
    if (text.includes("pattern-review-not-due")) throw new ApiError("This review is no longer due. Create a new daily plan to update your review block.", true);
    if (text.includes("review-item-not-due")) throw new ApiError("This check is no longer due. Open Review for your current items.", true);
    if (text.includes("pattern-practice-repeated-prompt")) throw new ApiError("The follow-up repeated the original exercise. Try again for a fresh one.", true);
    if (text.includes("pattern-practice-requires-mistake")) throw new ApiError("Pattern practice is available after a graded mistake.", true);
    if (text.includes("focus-not-available")) throw new ApiError("Select active items. Saved words and phrases need to use characters you’ve reviewed in Anki.", true);
    if (path === "/exercises" && text.includes("practice-work-outcome-uncertain")) throw new ApiError("The previous generation stopped before confirming a result. You can request a fresh sentence.", true);
    if (text.includes("invalid-listening-options")) throw new ApiError("Choose a supported length and character difficulty, then try again.", true);
    throw new ApiError(code ? `Practice unavailable: ${code}.` : `The request could not complete (${response.status}). Your saved submissions remain available in history.`, !!code);
  }
  if (!response.headers.get("content-type")?.includes("json")) throw new Error("The Chapp backend is not connected to this website yet.");
  return response.json() as Promise<T>;
}

export type SentencePracticeOptions = {
  workbench?: boolean;
  practiceQueue?: boolean;
  listeningPractice?: boolean;
  conceptPractice?: boolean;
  libraryFocus?: string;
  initialKind?: PlanSlot["kind"];
  reviewItem?: string;
  patternReview?: PatternReview;
};

export function useSentencePractice({ practiceQueue = false, listeningPractice = false, conceptPractice = false, workbench = false,
  libraryFocus, initialKind = "reading", reviewItem, patternReview }: SentencePracticeOptions) {
  const { state, learner } = useAccount();
  const layout = useExerciseLayout();
  const pagePath = conceptPractice ? "/concepts" : listeningPractice ? "/listening" : practiceQueue ? "/practice" : workbench ? "/translate" : "/sentences";
  const [lengthLevel, setLengthLevel] = useState(0);
  const [characterDifficulty, setCharacterDifficulty] = useState(0);
  const [minutes, setMinutes] = useState(15);
  const [plan, setPlan] = useState<PlanSlot[]>([]);
  const [planIndex, setPlanIndex] = useState(0);
  const sessionDay = useRef("");
  const sessionOwner = useRef<string | null>(null);
  const restoredPreview = useRef<{ key: string; id: string } | null>(null);
  const prefetched = useRef<{ key: string; id: string; promise: Promise<Question | null> } | null>(null);
  const focusRequest = useRef<{ key: string; id: string } | null>(null);
  const [reverse, setReverse] = useState(initialKind === "reverse");
  const [translateListening, setTranslateListening] = useState(initialKind === "listening");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [history, setHistory] = useState<Answer[]>([]);
  const [failedQuestions, setFailedQuestions] = useState<Question[]>([]);
  const [queueOffset, setQueueOffset] = useState(0);
  const [queueHasMore, setQueueHasMore] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState("");
  const queueRequest = useRef<AbortController | null>(null);
  const oldQueue = useRef<{ owner: string; remaining: string[] } | null>(null);
  const oldRequest = useRef<AbortController | null>(null);
  const [shuffledPractice, setShuffledPractice] = useState(false);
  const [shuffleMessage, setShuffleMessage] = useState("");
  const currentSound = useRef<PreparedSound | null>(null);
  const nextSound = useRef<PreparedSound | null>(null);
  const [busy, setBusy] = useState("Connecting…");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [rate, setRate] = useState(0.8);
  const [playedQuestionId, setPlayedQuestionId] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState("");
  const owner = state === "signed-in" ? learner?.chapp_user_id : undefined;
  const sound = useCachedAudio((owner ?? state) + ":" + (question?.id ?? "sentence"));
  const { action } = useLearningSupport();
  const submission = useRef<{ submission_id: string; text: string; dont_know?: boolean; active_milliseconds?: number } | null>(null);
  const retryId = useRef<string | null>(null);
  const patternRequest = useRef<{ attemptId: string; requestId: string } | null>(null);
  const plannedExercise = useRef<string | null>(null);
  const slideHeading = useRef<HTMLHeadingElement>(null);
  const exerciseHeading = useRef<HTMLHeadingElement>(null);
  const createPlanButton = useRef<HTMLButtonElement>(null);
  const generationId = useRef<string | null>(null);
  const audioFirst = listeningPractice || !!question?.listening;
  const reverseQuestion = question?.answer_language === "zh-Hans" || question?.answer_language === "zh" || question?.answer_language === "zh-CN";
  const promptText = (reverseQuestion ? review?.question.content.english : review?.question.content.mandarin) ?? question?.mandarin ?? "";
  const mandarinText = review?.question.content.mandarin ?? (reverseQuestion ? "" : promptText);
  const spokenIndex = sound.spokenText === mandarinText ? sound.activeCharacterIndex : null;
  const elapsedMilliseconds = useExerciseTimer(state === "signed-in" ? question : null, ready && !review && !busy);
  const completed = review?.assessments.find(run => run.state === "completed" && run.result);
  const canPracticePattern = completed?.result !== undefined &&
    Number.isFinite(completed.result.correctness) && completed.result.correctness >= 0 && completed.result.correctness < 1;

  const preloadSentence = useCallback((id: string, upcoming: boolean) => {
    if (!owner) return;
    const slot = upcoming ? nextSound : currentSound;
    if (slot.current?.owner === owner && slot.current.id === id) return;
    slot.current?.controller.abort();
    if (!upcoming && nextSound.current?.owner === owner && nextSound.current.id === id) {
      currentSound.current = nextSound.current;
      nextSound.current = null;
      return;
    }
    const controller = new AbortController();
    const work = learningApi<CharacterAudio>(`/exercises/${id}/sound`, {}, controller.signal).then(value => {
      if (!value.content_type?.startsWith("audio/") || !value.audio_data) throw new Error("Sentence audio is unavailable.");
      return value;
    });
    slot.current = { owner, id, work, controller };
    void work.catch(() => {
      if (currentSound.current?.work === work) currentSound.current = null;
      if (nextSound.current?.work === work) nextSound.current = null;
    });
  }, [owner]);

  useEffect(() => () => {
    prefetched.current = null;
    currentSound.current?.controller.abort(); currentSound.current = null;
    nextSound.current?.controller.abort(); nextSound.current = null;
    oldRequest.current?.abort(); oldRequest.current = null;
  }, [owner]);

  const listeningRevealed = audioFirst && !!review;
  const soundId = ready && owner === sessionOwner.current && (audioFirst || !reverseQuestion || review) ? question?.id : undefined;
  useEffect(() => {
    if (listeningRevealed && currentSound.current && currentSound.current.id === soundId) {
      currentSound.current.controller.abort();
      currentSound.current = null;
    }
    if (soundId) preloadSentence(soundId, false);
    else { currentSound.current?.controller.abort(); currentSound.current = null; }
  }, [soundId, preloadSentence, listeningRevealed]);

  const loadFailedQuestions = useCallback(async (offset: number) => {
    queueRequest.current?.abort();
    const controller = new AbortController(); queueRequest.current = controller;
    setQueueLoading(true); setQueueError("");
    try {
      const items = await api<Question[]>("/exercises/failed?offset=" + offset + "&limit=21", undefined, controller.signal);
      if (controller.signal.aborted) return;
      if (!Array.isArray(items)) throw new Error("Your practice queue could not load. Please try again.");
      setFailedQuestions(items.slice(0, 20)); setQueueHasMore(items.length > 20 && offset < 10000); setQueueOffset(offset);
    } catch (failure) {
      if (!controller.signal.aborted) setQueueError(failure instanceof Error ? failure.message : "Your practice queue could not load.");
    } finally { if (!controller.signal.aborted) setQueueLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      if (state !== "signed-in") return;
      let initialized = false;
      setReady(false);
      sessionOwner.current = null;
      setPlan([]); setPlanIndex(0); setQuestion(null); setReview(null); setAnswer("");
      oldQueue.current = null; setShuffledPractice(false); setShuffleMessage("");
      plannedExercise.current = null; generationId.current = null; submission.current = null; prefetched.current = null;
      const resume = practiceQueue && learner ? readDailySession(learner.chapp_user_id) : null;
      if (practiceQueue) void loadFailedQuestions(0);
      // Saved questions remain usable independently of source refresh and generation availability.
      void api<{ source_state: string; source_error?: string }>("/login-completions", {}).then(login => {
        if (active && login.source_state !== "ready") setNotice("Anki refresh is unavailable. You can still revisit saved questions; generation may use the last loaded source.");
      }).catch(() => { if (active) setNotice("Anki refresh is unavailable. Saved questions and answers remain available."); });
      try {
        const items = await api<Answer[]>("/attempts?offset=0&limit=20");
        if (!active) return;
        setHistory(items);
        const query = new URLSearchParams(window.location.search);
        const attemptId = resume ? resume.attemptId : query.get("attempt");
        const exerciseId = resume ? resume.exerciseId : query.get("exercise");
        if (resume) {
          sessionDay.current = resume.day;
          setPlan(resume.plan); setPlanIndex(resume.index); setMinutes(resume.minutes);
          setDifficulty(resume.difficulty); setLengthLevel(resume.lengthLevel); setCharacterDifficulty(resume.characterDifficulty);
          setAnswer(resume.draft); generationId.current = resume.generationId; submission.current = resume.submission;
          restoredPreview.current = resume.preview ?? null;
          plannedExercise.current = resume.attemptId ? null : resume.exerciseId;
          setNotice("Resumed your unfinished daily plan.");
        }
        if (attemptId) {
          const saved = await api<Review>("/attempts/" + encodeURIComponent(attemptId));
          if (!active) return;
          setReview(saved); setAnswer(saved.answer.text);
          setQuestion({ id: saved.question.id, mandarin: saved.question.answer_language?.startsWith("zh") ? saved.question.content.english : saved.question.content.mandarin, answer_language: saved.question.answer_language, situation: saved.question.situation, difficulty: saved.question.difficulty, listening: saved.question.listening });
          if (saved.question.listening) { setLengthLevel(saved.question.listening.length_level); setCharacterDifficulty(saved.question.listening.character_difficulty); }
        } else if (exerciseId) {
          const saved = await api<Question>("/exercises/" + encodeURIComponent(exerciseId));
          if (active) {
            setQuestion(saved);
            if (saved.listening) { setLengthLevel(saved.listening.length_level); setCharacterDifficulty(saved.listening.character_difficulty); }
          }
        }
        initialized = true;
      } catch (failure) { if (active) setError(message(failure)); }
      finally { if (active) { sessionOwner.current = initialized ? learner?.chapp_user_id ?? null : null; setReady(true); setBusy(""); } }
    }
    void initialize();
    return () => { active = false; queueRequest.current?.abort(); };
  }, [state, learner, practiceQueue, loadFailedQuestions]);

  useEffect(() => {
    if (!practiceQueue || !ready || state !== "signed-in" || !learner || sessionOwner.current !== learner.chapp_user_id) return;
    saveDailySession(learner.chapp_user_id, plan.length ? {
      day: sessionDay.current, plan, index: planIndex, minutes, difficulty, lengthLevel, characterDifficulty,
      exerciseId: question?.id ?? null, attemptId: review?.answer.id ?? null, draft: answer,
      generationId: generationId.current, submission: submission.current,
      preview: prefetched.current ? { key: prefetched.current.key, id: prefetched.current.id } : restoredPreview.current,
    } : null);
  }, [practiceQueue, ready, state, learner, plan, planIndex, minutes, difficulty, lengthLevel, characterDifficulty, question, review, answer, busy]);

  const planSlot = plan[planIndex];
  const inPlan = practiceQueue && plan.length > 0;
  const planComplete = inPlan && !planSlot;
  const slideIndex = review ? Math.max(0, planIndex - 1) : planIndex;
  const slide = plan[slideIndex];
  const settingsKey = JSON.stringify([state, learner?.chapp_user_id, generationBody(""), planIndex, planSlot]);
  const latestSettings = useRef(settingsKey);
  latestSettings.current = settingsKey;
  function generationBody(id: string, slot = planSlot) {
    const listening = listeningPractice || slot?.kind === "listening" || workbench && translateListening;
    const writing = !listening && (slot ? slot.kind === "reverse" : reverse);
    const activeReview = reviewItem && !review ? reviewItem : undefined;
    return {
      request_id: id,
      difficulty,
      reverse: writing,
      ...(listening ? { listening: { length_level: lengthLevel, character_difficulty: characterDifficulty } } : {}),
      ...(libraryFocus ? { focus: { entry_id: libraryFocus, mode: "required", cue: writing && !activeReview ? "show_form" : "hidden",
        review_item_id: activeReview } } : {}),
    };
  }
  function prepareNext() {
    const key = settingsKey;
    if (prefetched.current?.key === key) return;
    const id = restoredPreview.current?.key === key ? restoredPreview.current.id : requestId();
    restoredPreview.current = null;
    prefetched.current = { key, id, promise: requestQuestion(id, planSlot).then(next => {
      if (latestSettings.current !== key || prefetched.current?.id !== id) return null;
      if (next.listening || listeningPractice) preloadSentence(next.id, true);
      return next;
    }).catch(() => null) };
    if (practiceQueue && learner) {
      const saved = readDailySession(learner.chapp_user_id);
      if (saved) saveDailySession(learner.chapp_user_id, { ...saved, preview: { key, id } });
    }
  }

  function requestQuestion(id: string, slot = planSlot) {
    if (patternReview) {
      return api<Question>(`/attempts/${patternReview.attemptId}/pattern-review`, { request_id: id, number: patternReview.stage });
    }

    return slot?.pattern_attempt_id
      ? api<Question>(`/attempts/${slot.pattern_attempt_id}/pattern-review`, { request_id: id, number: slot.review_number })
      : api<Question>("/exercises", generationBody(id, slot));
  }

  useEffect(() => {
    if (review && practiceQueue && plan.length && planIndex < plan.length) prepareNext();
    // The plan and settings key completely identify the next background request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [review?.answer.id, settingsKey]);

  useEffect(() => {
    if (inPlan && question?.id) slideHeading.current?.focus();
  }, [inPlan, question?.id]);

  function message(failure: unknown) { return failure instanceof Error ? failure.message : "The request failed. Please try again."; }
  function remember(kind: "exercise" | "attempt", id: string) {
    const url = new URL(window.location.href);
    if (url.pathname !== pagePath) return;
    url.search = "";
    url.searchParams.set(kind, id);
    window.history.replaceState(null, "", url);
  }
  useLearningPage({ key: question?.id ?? pagePath, page: pagePath, mode: conceptPractice ? "concept-practice" : audioFirst ? "listening-practice" : practiceQueue ? "daily-practice" : "sentence-practice",
    revealed: !!review, exercise_id: question?.id, attempt_id: review?.answer.id,
    content: question && (!audioFirst || review) ? [
      { text: promptText, language: reverseQuestion ? "en" : "zh-Hans" },
      ...(reverseQuestion && review ? [{ text: mandarinText, language: "zh-Hans" }] : []),
    ] : [] });
  function record(kind: string) {
    action(kind);
    if (!question) return;
    void api("/exercises/" + question.id + "/events", { event_id: requestId(), kind,
      client_time: new Date().toISOString(), voice: "configured-server-voice", language: "zh", playback_rate: rate }).catch(() => {});
  }
  function stop() { sound.stop(); record("audio-stopped"); }
  async function listen() {
    if (!question) return;
    record("audio-requested");
    const path = "/exercises/" + question.id + "/sound";
    const prepared = currentSound.current;
    const load = prepared?.id === question.id && prepared.owner === owner ? () => prepared.work : undefined;
    if (await sound.play(path, {}, rate, () => record("audio-ended"), load)) {
      if (currentSound.current === prepared) currentSound.current = null;
      setPlayedQuestionId(question.id);
      trackUsage("action", "audio-started");
      record("audio-started");
    }
  }
  function showQuestion(next: Question, isPlanned = false) {
    plannedExercise.current = isPlanned ? next.id : null;
    setQuestion(next);
    setReview(null);
    setAnswer("");
    submission.current = null;
    retryId.current = null;
    generationId.current = null;
    remember("exercise", next.id);
    void api(`/exercises/${next.id}/events`, { event_id: requestId(), kind: "question-displayed", client_time: new Date().toISOString() }).catch(() => {});
  }

  async function practicePattern() {
    if (!review || !canPracticePattern || busy) return;
    const attemptId = review.answer.id;
    if (patternRequest.current?.attemptId !== attemptId) {
      patternRequest.current = { attemptId, requestId: requestId() };
    }
    stop();
    setBusy("Preparing pattern practice…");
    setError("");
    try {
      const next = await api<Question>(`/attempts/${attemptId}/pattern-practice`, { request_id: patternRequest.current.requestId });
      action("Started a fresh exercise based on a missed pattern");
      setShuffledPractice(false);
      showQuestion(next);
      patternRequest.current = null;
    } catch (failure) {
      setError(message(failure));
      if (failure instanceof ApiError && failure.definitiveGenerationFailure) patternRequest.current = null;
    } finally { setBusy(""); }
  }

  async function createPlan() {
    setBusy("Planning your session…");
    setError("");
    setNotice("");
    try {
      const items = await api<PlanSlot[]>("/daily-plan/session?minutes=" + minutes);
      if (window.location.pathname !== pagePath) return;
      if (!Array.isArray(items) || !items.length) throw new Error("No exercises were available for this plan. Try creating it again.");
      clearExercise();
      sessionDay.current = localPracticeDay();
      sessionOwner.current = learner?.chapp_user_id ?? null;
      setPlan(items);
      setPlanIndex(0);
      trackUsage("action", "plan-created", items.length);
      await generate(items[0], false);
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(""); }
  }

  function clearExercise() {
    sound.stop();
    nextSound.current?.controller.abort(); nextSound.current = null;
    setQuestion(null);
    setReview(null);
    setAnswer("");
    setPlayedQuestionId(null);
    setShuffledPractice(false);
    setShuffleMessage("");
    plannedExercise.current = null;
    generationId.current = null;
    prefetched.current = null;
    submission.current = null;
    retryId.current = null;
    const url = new URL(window.location.href);
    url.searchParams.delete("exercise");
    url.searchParams.delete("attempt");
    window.history.replaceState(null, "", url);
  }

  function endPlan() {
    trackUsage("action", planComplete ? "plan-completed" : "plan-ended", planIndex);
    setNotice(planComplete
      ? `Daily plan complete. You answered all ${plan.length} exercises.`
      : `Daily plan ended. ${planIndex} of ${plan.length} exercises answered.`);
    setError("");
    clearExercise();
    setPlan([]);
    setPlanIndex(0);
    window.requestAnimationFrame(() => createPlanButton.current?.focus());
  }

  async function generate(slot = planSlot, usePrefetch = true) {
    if (usePrefetch) stop();
    setBusy(slot?.pattern_attempt_id ? "Preparing your pattern review…" :
      slot?.kind === "listening" || listeningPractice || translateListening ? "Preparing listening practice…" : "Generating sentence…");
    setError("");
    generationId.current ??= requestId();
    try {
      const preview = usePrefetch && prefetched.current?.key === settingsKey ? prefetched.current : null;
      if (preview) generationId.current = preview.id;
      const buffered = preview ? await preview.promise : null;
      prefetched.current = null;
      const next = buffered ?? await requestQuestion(generationId.current, slot);
      if (window.location.pathname !== pagePath) return;
      action(slot?.pattern_attempt_id ? "Started a scheduled pattern review" : "Generated a new sentence");
      setShuffledPractice(false);
      showQuestion(next, !!slot);
      trackUsage("action", "exercise-generated");
    } catch (failure) {
      setError(message(failure));
      // Keep the same key when the response is uncertain, so a network retry cannot pay for a duplicate generation.
      if (failure instanceof ApiError && failure.definitiveGenerationFailure) generationId.current = null;
    }
    finally { setBusy(""); }
  }

  async function generateFocus(selection: ConceptSelection) {
    if (busy || inPlan || !ready || !owner) return false;
    const phrases = [...selection.phrases].sort();
    const concepts = [...selection.concepts].sort();
    const key = JSON.stringify([owner, difficulty, phrases, concepts]);
    if (focusRequest.current?.key !== key) focusRequest.current = { key, id: requestId() };
    stop();
    setError("");
    setBusy("Preparing your concept exercise…");
    try {
      const next = await api<Question>("/exercises", {
        request_id: focusRequest.current.id, difficulty,
        focus_phrases: phrases.length ? phrases : undefined,
        focus_concepts: concepts.length ? concepts : undefined,
      });
      if (sessionOwner.current !== owner || window.location.pathname !== pagePath) return false;
      focusRequest.current = null;
      setShuffledPractice(false);
      setReverse(false);
      showQuestion(next);
      trackUsage("action", "exercise-generated");
      window.requestAnimationFrame(() => exerciseHeading.current?.focus());
      return true;
    } catch (failure) {
      if (failure instanceof ApiError && failure.definitiveGenerationFailure) focusRequest.current = null;
      setError(message(failure));
      return false;
    } finally {
      setBusy("");
    }
  }
  async function submit(dontKnow = false) {
    if (!question || (!dontKnow && !answer.trim())) return;
    setBusy(dontKnow ? "Saving “Don’t know”…" : "Saving answer and assessing…"); setError("");
    // Keep the same key while retrying the same choice, so a network retry cannot save a duplicate attempt.
    if (dontKnow ? !submission.current?.dont_know : !submission.current || submission.current.dont_know || submission.current.text !== answer) {
      submission.current = {
        submission_id: requestId(),
        text: dontKnow ? "" : answer,
        dont_know: dontKnow || undefined,
        active_milliseconds: elapsedMilliseconds(),
      };
    }
    try {
      const saved = await api<Review>(`/exercises/${question.id}/attempts`, submission.current);
      trackUsage("action", "answer-submitted");
      // Discard a preview from an earlier answer, even when its settings still match.
      prefetched.current = null;
      action(dontKnow ? "Chose “Don’t know” and revealed the review" : "Submitted an answer and revealed the review"); setReview(saved); remember("attempt", saved.answer.id);
      if (dontKnow) setAnswer("");
      setHistory(items => [saved.answer, ...items.filter(item => item.id !== saved.answer.id)].slice(0, 20));
      if (practiceQueue) {
        void loadFailedQuestions(0);
        if (plannedExercise.current === question.id) {
          plannedExercise.current = null;
          setPlanIndex(index => index + 1);
        }
      }
      if (!conceptPractice && !shuffledPractice && (!practiceQueue || !plan.length)) prepareNext();
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(""); }
  }
  async function retry() {
    if (!review) return;
    setBusy("Retrying assessment…"); setError(""); retryId.current ??= requestId();
    try {
      const saved = await api<Review>("/attempts/" + review.answer.id + "/assessment-retries", { request_id: retryId.current });
      setReview(saved); retryId.current = null;
      trackUsage("action", "assessment-retried");
      // A next question generated before a successful grading retry used older evidence.
      if (saved.assessments.some(run => run.state === "completed" && run.result)) prefetched.current = null;
      if (practiceQueue) void loadFailedQuestions(0);
    }
    catch (failure) { setError(message(failure)); }
    finally { setBusy(""); }
  }
  async function openAttempt(id: string) {
    stop(); setBusy("Opening saved attempt…"); setError("");
    try {
      const saved = await api<Review>(`/attempts/${id}`); setReview(saved); setAnswer(saved.answer.text);
      setShuffledPractice(false);
      setQuestion({ id: saved.question.id, mandarin: saved.question.answer_language?.startsWith("zh") ? saved.question.content.english : saved.question.content.mandarin, answer_language: saved.question.answer_language, situation: saved.question.situation, difficulty: saved.question.difficulty, listening: saved.question.listening });
          if (saved.question.listening) { setLengthLevel(saved.question.listening.length_level); setCharacterDifficulty(saved.question.listening.character_difficulty); }
      action("Opened a saved attempt"); remember("attempt", id); retryId.current = null;
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(""); }
  }

  function revisit(saved: Question) {
    stop();
    setShuffledPractice(false);
    if (saved.listening) { setLengthLevel(saved.listening.length_level); setCharacterDifficulty(saved.listening.character_difficulty); }
    plannedExercise.current = null;
    setQuestion({ ...saved }); setReview(null); setAnswer(""); setError("");
    submission.current = null; retryId.current = null; generationId.current = null;
    remember("exercise", saved.id);
    action("Started another attempt at a saved question");
  }

  async function nextSavedQuestion(reshuffle = false) {
    if (!owner || busy || oldRequest.current) return;
    const controller = new AbortController();
    oldRequest.current = controller;
    setBusy("Loading a saved question…");
    setError("");
    setShuffleMessage("");
    try {
      let queue = oldQueue.current;
      if (reshuffle || queue?.owner !== owner) {
        const attempts = await api<Answer[]>("/attempts?offset=0&limit=100", undefined, controller.signal);
        if (controller.signal.aborted) return;
        const remaining = Array.from(new Set(attempts.map(attempt => attempt.exercise_id)));
        for (let i = remaining.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
        }
        if (remaining.length > 1 && remaining[0] === question?.id) remaining.push(remaining.shift()!);
        queue = { owner, remaining };
        oldQueue.current = queue;
      }
      const id = queue.remaining[0];
      if (!id) {
        setShuffleMessage(shuffledPractice ? "You’ve reached the end of this shuffle." : "Answer a question first to add it to saved practice.");
        return;
      }
      const next = await api<Question>(`/exercises/${encodeURIComponent(id)}`, undefined, controller.signal);
      if (controller.signal.aborted || window.location.pathname !== pagePath) return;
      queue.remaining.shift();
      sound.stop();
      prefetched.current = null;
      nextSound.current?.controller.abort(); nextSound.current = null;
      setPlayedQuestionId(null);
      setShuffledPractice(true);
      action("Started a shuffled saved question");
      showQuestion(next);
      window.requestAnimationFrame(() => exerciseHeading.current?.focus());
    } catch (failure) {
      if (!controller.signal.aborted) setError(message(failure));
    } finally {
      if (oldRequest.current === controller) oldRequest.current = null;
      if (!controller.signal.aborted) setBusy("");
    }
  }
  const resetGeneration = useCallback(() => { generationId.current = null; }, []);
  return { state, learner, layout, pagePath, owner, review, question, answer, setAnswer, history, failedQuestions, queueOffset, queueHasMore, queueLoading, queueError, loadFailedQuestions, shuffledPractice, shuffleMessage, busy, error, notice, ready, rate, setRate, playedQuestionId, historySearch, setHistorySearch, sound, minutes, setMinutes, plan, planIndex, planSlot, inPlan, planComplete, slideIndex, slide, reverse, setReverse, translateListening, setTranslateListening, libraryFocus, reviewItem, patternReview, difficulty, setDifficulty, lengthLevel, setLengthLevel, characterDifficulty, setCharacterDifficulty, audioFirst, reverseQuestion, promptText, mandarinText, spokenIndex, completed, canPracticePattern, listen, stop, record, createPlan, clearExercise, endPlan, generate, generateFocus, submit, retry, openAttempt, revisit, nextSavedQuestion, practicePattern, resetGeneration,
    /** DOM refs the view attaches to focus headings and the plan button. */
    refs: { slideHeading, exerciseHeading, createPlanButton } };
}

export type SentencePractice = Omit<ReturnType<typeof useSentencePractice>, "refs">;
export type SentencePracticeRefs = ReturnType<typeof useSentencePractice>["refs"];

