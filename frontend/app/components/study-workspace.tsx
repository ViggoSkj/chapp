"use client";

import { Pinyin } from "./pinyin";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api";
import { loadCharacterAudio, loadCharacterDefinition, readCharacterDefinition } from "../lib/character-cache";
import { helpContext, streamLearningReply, type LanguageText, type LearningPage, type LearningReply } from "../lib/learning-api";
import { hanCharacters, isHan, maxBoard, maxScratch, onStudyChange, readStudy, saveStudy, type StudySource, type StudyState } from "../lib/study-board";
import { useAccount } from "./account";
import { Icon } from "./icons";
import { ExploreText, useLearningPage, useLearningSupport } from "./learning-support";
import { useCachedAudio } from "./use-cached-audio";
import styles from "./study-workspace.module.css";

type Answer = { id: string; exercise_id: string; text: string; submitted_at: string; dont_know?: boolean };
type Review = { answer: Answer; question: { id: string; content: { mandarin: string; english: string; pinyin: string } } };
type Saved = { attempt_id: string; exercise_id: string; mandarin: string; english: string; pinyin: string; submitted_at: string };
type Combination = { id: number; combo: string; guess: string; reply: string; error?: string };
type Quiz = { round: number; only: string[] | null; marks: Record<string, "known" | "again"> };

const pagePath = "/study";
const mode = "study-workspace";
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

/** Definitions for uncached characters are AI generations; keep only a few in flight at once. */
let running = 0;
const waiting: (() => void)[] = [];
function limited<T>(work: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const run = () => { running++; work().then(resolve, reject).finally(() => { running--; waiting.shift()?.(); }); };
    if (running < 3) run(); else waiting.push(run);
  });
}

/** Character endpoints authorize membership in visible Chinese content, so each card supplies only its own character. */
function characterBody(character: string) {
  const page: LearningPage = { key: "study", page: pagePath, mode, revealed: true, content: [{ text: character, language: "zh-Hans" }] };
  return { context: helpContext(page, []), character, message: "Explain this character in the visible phrase.", history: [] };
}

function toSaved(review: Review): Saved {
  return { attempt_id: review.answer.id, exercise_id: review.question.id, mandarin: review.question.content.mandarin,
    english: review.question.content.english, pinyin: review.question.content.pinyin, submitted_at: review.answer.submitted_at };
}

export function StudyWorkspace() {
  const { state, learner, refresh } = useAccount();
  const intro = <div className="page-heading"><div><div className="eyebrow">FREE TRAINING · NOTHING IS GRADED</div><h1>Study workspace.</h1>
    <p>Collect characters, check what they mean on their own and together, and revisit sentences you have already practiced.</p></div>
    <Link href="/sentences" className="button secondary">Back to practice<Icon name="arrow" size={16} /></Link></div>;

  if (state === "signed-in" && learner) return <>{intro}<StudyBody key={learner.chapp_user_id} owner={learner.chapp_user_id} /></>;
  return <>{intro}
    {state === "loading" ? <section className="panel detail-panel"><p role="status">Checking your account…</p></section>
      : state === "signed-out" ? <section className="panel detail-panel"><h2>Your study desk is waiting.</h2><p>Sign in to look up characters, compare meanings and load your saved sentences.</p><Link href="/login" className="button primary">Sign in to study</Link></section>
      : state === "unlinked" ? <section className="panel detail-panel"><h2>Link your learner account</h2><p>Ask your administrator to link your login before using the study workspace.</p><Link href="/connections" className="button secondary">Account details</Link></section>
      : <section className="panel detail-panel"><p role="alert">Your account could not be checked.</p><button className="button secondary" onClick={() => void refresh()}>Check account again</button></section>}
  </>;
}

function StudyBody({ owner }: { owner: string }) {
  const [study, setStudy] = useState<StudyState>(() => readStudy(owner));
  const [combo, setCombo] = useState("");
  const [undo, setUndo] = useState<StudyState | null>(null);
  const [linkError, setLinkError] = useState("");
  useEffect(() => onStudyChange(() => setStudy(readStudy(owner))), [owner]);
  const update = useCallback((change: (current: StudyState) => StudyState) => {
    setStudy(current => { const next = change(current); saveStudy(owner, next); return next; });
  }, [owner]);

  // /study?attempt=… opens a saved sentence straight from a practice review.
  useEffect(() => {
    const attempt = new URL(window.location.href).searchParams.get("attempt");
    if (!attempt) return;
    let active = true;
    api<Review>("/attempts/" + encodeURIComponent(attempt)).then(review => {
      if (!active) return;
      const saved = toSaved(review);
      update(current => ({ ...current, text: saved.mandarin.slice(0, maxScratch), source: sourceOf(saved) }));
      const url = new URL(window.location.href); url.searchParams.delete("attempt"); window.history.replaceState(null, "", url);
    }).catch(() => { if (active) setLinkError("That saved sentence could not be opened. Pick one from your saved sentences instead."); });
    return () => { active = false; };
  }, [update]);

  const board = study.board;
  const content = useMemo(() => {
    const items: LanguageText[] = [];
    if (study.text.trim()) items.push({ text: study.text, language: "zh-Hans" });
    if (study.source && study.text === study.source.mandarin) {
      items.push({ text: study.source.english, language: "en" }, { text: study.source.pinyin, language: "zh-Latn-pinyin" });
    }
    if (board.length) items.push({ text: board.join(""), language: "zh-Hans" });
    if (combo.trim()) items.push({ text: combo, language: "zh-Hans" });
    return items.slice(0, 6);
  }, [study.text, study.source, board, combo]);
  const page: LearningPage = { key: "study:" + owner, page: pagePath, mode, revealed: true, content };
  useLearningPage(page);

  function load(saved: Saved) {
    setUndo(study.text.trim() && study.text !== saved.mandarin ? study : null);
    update(current => ({ ...current, text: saved.mandarin.slice(0, maxScratch), source: sourceOf(saved) }));
  }
  function toggleCombo(character: string) {
    setCombo(current => current.includes(character) ? Array.from(current).filter(item => item !== character).join("") : (current + character).slice(0, 24));
  }

  return <div className={styles.layout}>
    <div className={styles.main}>
      {linkError && <p className={styles.notice} role="alert">{linkError}</p>}
      <Scratchpad study={study} update={update} undo={undo} clearUndo={() => setUndo(null)} />
      <Board owner={owner} board={board} update={update} combo={combo} toggleCombo={toggleCombo} />
      <Combine page={page} combo={combo} setCombo={setCombo} board={board} />
    </div>
    <SavedSentences active={study.source?.attempt_id ?? null} load={load} />
  </div>;
}

function sourceOf(saved: Saved): StudySource {
  return { attempt_id: saved.attempt_id, exercise_id: saved.exercise_id, english: saved.english, pinyin: saved.pinyin, submitted_at: saved.submitted_at, mandarin: saved.mandarin };
}

function Scratchpad({ study, update, undo, clearUndo }: {
  study: StudyState; update: (change: (current: StudyState) => StudyState) => void; undo: StudyState | null; clearUndo: () => void;
}) {
  const { action } = useLearningSupport();
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const characters = hanCharacters(study.text);
  const unpinned = characters.filter(character => !study.board.includes(character));
  const source = study.source && study.text === study.source.mandarin ? study.source : null;
  const room = maxBoard - study.board.length;
  // Reference toggles start hidden again for every newly loaded sentence.
  const [revealKey, setRevealKey] = useState(source?.attempt_id ?? "");
  if ((source?.attempt_id ?? "") !== revealKey) { setRevealKey(source?.attempt_id ?? ""); setShowPinyin(false); setShowEnglish(false); }

  function pin(list: string[]) {
    update(current => ({ ...current, board: [...current.board, ...list.filter(item => !current.board.includes(item))].slice(0, maxBoard) }));
    action(list.length === 1 ? "Pinned character " + list[0] : `Pinned ${list.length} characters`);
  }

  return <section className={`panel ${styles.card}`} aria-labelledby="study-text-title">
    <div className={styles.heading}>
      <div><span className={styles.step}>1</span><h2 id="study-text-title">Text in focus</h2>
        <p>Paste or type Chinese, or load one of your saved sentences.</p></div>
      <div className={styles.toolbar}>
        <a href="#study-saved-title" className={`${styles.ghost} ${styles.jump}`}>Load a saved sentence ↓</a>
        {study.text && <button type="button" className={styles.ghost} onClick={() => update(current => ({ ...current, text: "", source: null }))}>Clear text</button>}
      </div>
    </div>
    {undo && <p className={styles.undo} role="status">Loaded a saved sentence. <button type="button" className={styles.link} onClick={() => { update(() => undo); clearUndo(); }}>Bring back your previous text</button></p>}
    <label className="sr-only" htmlFor="study-text">Chinese text to study</label>
    <textarea id="study-text" className={styles.textarea} lang="zh-Hans" rows={3} maxLength={maxScratch} value={study.text}
      placeholder="例如：我今天想在家里看书。" onChange={event => update(current => ({ ...current, text: event.target.value }))} />
    <div className={styles.meta}><span>{characters.length} unique {characters.length === 1 ? "character" : "characters"}</span><span>{study.text.length}/{maxScratch}</span></div>

    {characters.length > 0 && <>
      <p className={styles.focusText} lang="zh-Hans"><ExploreText text={study.text} enabled /></p>
      {source && <div className={styles.reference}>
        <div className={styles.referenceMeta}><Icon name="book" size={15} />Saved sentence · {dateFormat.format(new Date(source.submitted_at))}</div>
        <p className={styles.hint}>Try reading it first, then check yourself.</p>
        <div className={styles.revealRow}>
          <button type="button" className={styles.toggle} aria-pressed={showPinyin} onClick={() => { setShowPinyin(!showPinyin); if (!showPinyin) action("Revealed pinyin"); }}><Icon name={showPinyin ? "eye-off" : "eye"} size={15} />{showPinyin ? "Hide pinyin" : "Show pinyin"}</button>
          <button type="button" className={styles.toggle} aria-pressed={showEnglish} onClick={() => { setShowEnglish(!showEnglish); if (!showEnglish) action("Revealed English meaning"); }}><Icon name={showEnglish ? "eye-off" : "eye"} size={15} />{showEnglish ? "Hide meaning" : "Show meaning"}</button>
        </div>
        {showPinyin && <p className={styles.pinyin} lang="zh-Latn-pinyin">{source.pinyin}</p>}
        {showEnglish && <p className={styles.english}>{source.english}</p>}
      </div>}
      <div className={styles.chipsHeading}><h3>Characters in this text</h3>
        {unpinned.length > 0 && <button type="button" className={styles.ghost} disabled={room <= 0} onClick={() => pin(unpinned.slice(0, room))}>
          + Pin {Math.min(unpinned.length, room) === unpinned.length ? "all" : Math.min(unpinned.length, room)} to board</button>}</div>
      <ul className={styles.chips} aria-label="Characters in the text">
        {characters.map(character => {
          const pinned = study.board.includes(character);
          return <li key={character}><button type="button" className={styles.chip} aria-pressed={pinned} disabled={!pinned && room <= 0} lang="zh-Hans"
            aria-label={pinned ? `Remove ${character} from board` : `Pin ${character} to board`}
            onClick={() => pinned ? update(current => ({ ...current, board: current.board.filter(item => item !== character) })) : pin([character])}>
            {character}<span aria-hidden="true">{pinned ? "✓" : "+"}</span></button></li>;
        })}
      </ul>
      <p className={styles.hint}>Click a character in the text above for its full explanation, or a tile to pin it.{room <= 0 && " Your board is full — remove a card to pin more."}</p>
    </>}
  </section>;
}

function Board({ owner, board, update, combo, toggleCombo }: {
  owner: string; board: string[]; update: (change: (current: StudyState) => StudyState) => void; combo: string; toggleCombo: (character: string) => void;
}) {
  const { action } = useLearningSupport();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const shown = quiz?.only ? board.filter(character => quiz.only!.includes(character)) : board;
  const known = quiz ? shown.filter(character => quiz.marks[character] === "known").length : 0;
  const again = quiz ? shown.filter(character => quiz.marks[character] === "again") : [];
  const finished = quiz && shown.length > 0 && known + again.length === shown.length;

  function startQuiz(only: string[] | null) {
    setQuiz(current => ({ round: (current?.round ?? 0) + 1, only, marks: {} }));
    action(only ? `Retried ${only.length} missed characters` : "Started a self-test on the board");
  }
  function shuffle() {
    update(current => {
      const items = [...current.board];
      for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      return { ...current, board: items };
    });
  }

  return <section className={`panel ${styles.card}`} aria-labelledby="study-board-title">
    <div className={styles.heading}>
      <div><span className={styles.step}>2</span><h2 id="study-board-title">Character board <span className={styles.count}>{board.length}/{maxBoard}</span></h2>
        <p>{quiz ? "Recall each meaning, then flip the card and be honest with yourself." : "Your pinned characters with their general meaning and sound."}</p></div>
      {board.length > 0 && <div className={styles.toolbar}>
        {quiz ? <button type="button" className="button secondary" onClick={() => setQuiz(null)}>End self-test</button>
          : <button type="button" className="button primary" onClick={() => startQuiz(null)}><Icon name="cards" size={16} />Test myself</button>}
        <button type="button" className="button secondary" disabled={board.length < 2} onClick={shuffle}>Shuffle</button>
        {!quiz && <button type="button" className={styles.ghost} onClick={() => update(current => ({ ...current, board: [] }))}>Clear board</button>}
      </div>}
    </div>
    {quiz && <div className={styles.score} role="status">
      <span><strong>{known}</strong> knew it</span><span><strong>{again.length}</strong> not yet</span><span><strong>{shown.length - known - again.length}</strong> to go</span>
      {finished && (again.length ? <button type="button" className="button secondary" onClick={() => startQuiz(again)}>Retry the {again.length} I missed</button>
        : <span className={styles.success}><Icon name="check" size={16} />All {shown.length} recalled</span>)}
      {finished && <button type="button" className={styles.ghost} onClick={() => startQuiz(null)}>Start over</button>}
    </div>}
    {board.length === 0 ? <div className={styles.empty}><span lang="zh-Hans" aria-hidden="true">字</span><p>No characters yet. Pin some from your text, or use <strong>Pin to study board</strong> on any character panel in practice.</p></div>
      : <ul className={styles.grid} aria-label="Pinned characters">
        {shown.map(character => <BoardCard key={character + ":" + (quiz?.round ?? 0)} owner={owner} character={character} hidden={!!quiz}
          mark={quiz?.marks[character]} onMark={value => { setQuiz(current => current && ({ ...current, marks: { ...current.marks, [character]: value } })); action(`Marked ${character} as ${value === "known" ? "known" : "not yet"}`); }}
          combined={!quiz && combo.includes(character)} onCombine={() => toggleCombo(character)}
          onRemove={() => update(current => ({ ...current, board: current.board.filter(item => item !== character) }))} />)}
      </ul>}
  </section>;
}

function BoardCard({ owner, character, hidden, mark, onMark, combined, onCombine, onRemove }: {
  owner: string; character: string; hidden: boolean; mark?: "known" | "again"; onMark: (value: "known" | "again") => void;
  combined: boolean; onCombine: () => void; onRemove: () => void;
}) {
  const support = useLearningSupport();
  const [definition, setDefinition] = useState<LearningReply | null>(() => readCharacterDefinition(character));
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const body = useRef(characterBody(character));
  const sound = useCachedAudio("study-card:" + character);
  useEffect(() => {
    if (definition) return;
    let active = true;
    limited(() => loadCharacterDefinition(owner, character, body.current))
      .then(value => { if (active) setDefinition(value); })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : "Meaning is unavailable."); });
    return () => { active = false; };
  }, [owner, character, retry, definition]);
  const concealed = hidden && !flipped;
  const meaning = definition?.reply.text ?? "";

  return <li className={`${styles.tile}${combined ? ` ${styles.combined}` : ""}${mark ? ` ${styles[mark]}` : ""}`}>
    <div className={styles.tileTop}>
      <button type="button" className={styles.glyph} lang="zh-Hans" aria-label={`Open full explanation of ${character}`} onClick={() => support.select(character)}>{character}</button>
      <button type="button" className={styles.remove} aria-label={`Remove ${character} from board`} onClick={onRemove}>×</button>
    </div>
    {concealed ? <button type="button" className={styles.flip} onClick={() => setFlipped(true)}><Icon name="eye" size={15} />Reveal meaning</button>
      : <div className={styles.tileBody} aria-live="polite">
        {definition ? <><Pinyin key={character} className={styles.tilePinyin} text={definition.pronunciation?.text} /><p className={styles.tileMeaning} title={meaning}>{meaning}</p></>
          : error ? <><p className={styles.tileError} role="alert">{error}</p><button type="button" className={styles.link} onClick={() => { setError(""); setRetry(value => value + 1); }}>Try again</button></>
          : <p className={styles.loading} role="status"><span className={styles.shimmer} />Looking up…</p>}
      </div>}
    {hidden && flipped && !mark && <div className={styles.markRow}>
      <button type="button" className={styles.known} onClick={() => onMark("known")}><Icon name="check" size={14} />Knew it</button>
      <button type="button" className={styles.again} onClick={() => onMark("again")}>Not yet</button>
    </div>}
    {hidden && mark && <p className={styles.markLabel}>{mark === "known" ? "✓ Knew it" : "↻ Practice again"}</p>}
    {!hidden && <div className={styles.tileActions}>
      <button type="button" className={styles.iconButton} disabled={sound.loading} aria-label={sound.playing ? `Stop ${character}` : `Listen to ${character}`}
        onClick={async () => { if (sound.playing) { sound.stop(); return; } if (await sound.play("/learning-help/sound", body.current, 1, undefined, () => loadCharacterAudio(owner, character, body.current))) support.action("Played character " + character); }}>
        <Icon name="sound" size={16} />{sound.loading ? "…" : sound.playing ? "Stop" : "Listen"}</button>
      <button type="button" className={styles.iconButton} aria-pressed={combined} onClick={onCombine}>{combined ? "✓ Combining" : "+ Combine"}</button>
    </div>}
    {sound.error && <p className={styles.tileError} role="alert">{sound.error}</p>}
  </li>;
}

function Combine({ page, combo, setCombo, board }: { page: LearningPage; combo: string; setCombo: (value: string) => void; board: string[] }) {
  const support = useLearningSupport();
  const [guess, setGuess] = useState("");
  const [includePinyin, setIncludePinyin] = useState(false);
  const [results, setResults] = useState<Combination[]>([]);
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState("");
  const controller = useRef<AbortController | null>(null);
  const next = useRef(1);
  useEffect(() => () => controller.current?.abort(), []);
  const parts = Array.from(combo).filter(isHan);
  const ready = parts.length >= 2 && !busy;

  async function check() {
    if (!ready) return;
    const text = parts.join(""), attempt = guess.trim(), id = next.current++;
    const message = attempt
      ? `I am training on my own. The characters ${parts.join(" + ")} combine into "${text}". My guess for what "${text}" means: "${attempt}". First say clearly whether my guess is right, partly right or wrong. Then explain briefly what each character contributes, whether "${text}" is a real word or natural phrase, and give one short example in Chinese and English. ${includePinyin ? "Include pinyin." : "Omit pinyin throughout."}`
      : `I am training on my own. Explain what "${text}" means when ${parts.join(" + ")} are combined. Say whether it is a real word or natural phrase, briefly explain what each character contributes, and give one short example in Chinese and English. ${includePinyin ? "Include pinyin." : "Omit pinyin throughout."}`;
    const request = new AbortController(); controller.current = request;
    setBusy(true); setPartial("");
    support.action(attempt ? `Tested the meaning of ${text}` : `Asked what ${text} means together`);
    try {
      const context = helpContext({ ...page, content: [...page.content.filter(item => item.text !== text), { text, language: "zh-Hans" }].slice(-6) }, support.actions);
      const reply = await streamLearningReply({ context, message, history: [] }, value => { if (!request.signal.aborted) setPartial(value); }, request.signal);
      if (!request.signal.aborted) { setResults(items => [{ id, combo: text, guess: attempt, reply }, ...items].slice(0, 6)); setGuess(""); }
    } catch (failure) {
      if (!request.signal.aborted) setResults(items => [{ id, combo: text, guess: attempt, reply: "", error: failure instanceof Error ? failure.message : "The explanation could not load." }, ...items].slice(0, 6));
    } finally {
      if (controller.current === request) controller.current = null;
      if (!request.signal.aborted) { setBusy(false); setPartial(""); }
    }
  }

  return <section className={`panel ${styles.card}`} aria-labelledby="study-combine-title">
    <div className={styles.heading}><div><span className={styles.step}>3</span><h2 id="study-combine-title">Test meanings together</h2>
      <p>Pick cards with <strong>+ Combine</strong> or type characters, guess what they mean together, then check.</p></div></div>
    <form className={styles.combineForm} onSubmit={event => { event.preventDefault(); void check(); }}>
      <label className={styles.field}><span>Characters</span>
        <input lang="zh-Hans" className={styles.comboInput} value={combo} maxLength={24} placeholder={board.length >= 2 ? board.slice(0, 2).join("") : "电脑"} onChange={event => setCombo(event.target.value)} /></label>
      <span className={styles.equals} aria-hidden="true">=</span>
      <label className={styles.field}><span>Your guess <small>(optional)</small></span>
        <input value={guess} maxLength={200} placeholder="e.g. computer" onChange={event => setGuess(event.target.value)} /></label>
      <label><input type="checkbox" checked={includePinyin} onChange={e => setIncludePinyin(e.target.checked)} /> Include pinyin in the explanation</label>
      <button type="submit" className="button primary" disabled={!ready}>{busy ? "Checking…" : guess.trim() ? "Check my guess" : "Explain together"}</button>
    </form>
    {parts.length === 1 && <p className={styles.hint}>Add at least one more character to combine.</p>}
    <div className={styles.results} aria-live="polite">
      {busy && <article className={styles.result}><h3 lang="zh-Hans">{parts.join("")}</h3><p className={styles.reply}>{partial || "Thinking…"}</p></article>}
      {results.map(item => <article key={item.id} className={styles.result}>
        <h3 lang="zh-Hans"><ExploreText text={item.combo} enabled /></h3>
        {item.guess && <p className={styles.guess}>Your guess: “{item.guess}”</p>}
        {item.error ? <p className={styles.tileError} role="alert">{item.error}</p> : <p className={styles.reply}>{item.reply}</p>}
      </article>)}
    </div>
    {(results.length > 0 || busy) && <small className={styles.aiNote}>AI learning help · nothing here is saved or graded.</small>}
  </section>;
}

function SavedSentences({ active, load }: { active: string | null; load: (saved: Saved) => void }) {
  const [items, setItems] = useState<Saved[]>([]);
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [more, setMore] = useState(false);
  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    (async () => {
      const answers = await api<Answer[]>(`/attempts?offset=${offset}&limit=20`);
      const reviews = await Promise.all(answers.map(answer => api<Review>("/attempts/" + encodeURIComponent(answer.id)).catch(() => null)));
      if (!current) return;
      setItems(list => {
        const seen = new Set(list.map(item => item.exercise_id));
        const added = reviews.filter((review): review is Review => !!review?.question.content.mandarin).map(toSaved)
          .filter(item => !seen.has(item.exercise_id) && (seen.add(item.exercise_id), true));
        return offset === 0 ? added : [...list, ...added];
      });
      setMore(answers.length === 20); setStatus("ready");
    })().catch(() => { if (current) setStatus("error"); });
    return () => { current = false; };
  }, [offset, retry]);

  const query = search.trim().toLocaleLowerCase();
  const visible = query ? items.filter(item => item.mandarin.includes(search.trim()) || item.english.toLocaleLowerCase().includes(query) || item.pinyin.toLocaleLowerCase().includes(query)) : items;

  return <aside className={`panel ${styles.card} ${styles.saved}`} aria-labelledby="study-saved-title">
    <div className={styles.heading}><div><h2 id="study-saved-title">Saved sentences</h2><p>Sentences from your practice history.</p></div></div>
    {items.length > 0 && <label className={`search-input ${styles.savedSearch}`}><Icon name="search" size={16} /><input type="search" aria-label="Search saved sentences" placeholder="Chinese, pinyin or English…" value={search} onChange={event => setSearch(event.target.value)} /></label>}
    {status === "loading" && items.length === 0 ? <ul className={styles.savedList} aria-label="Loading saved sentences">{[0, 1, 2].map(index => <li key={index} className={styles.skeleton} />)}</ul>
      : status === "error" && items.length === 0 ? <div className={styles.empty}><p role="alert">Saved sentences could not load.</p><button type="button" className="button secondary" onClick={() => { setStatus("loading"); setRetry(value => value + 1); }}>Try again</button></div>
      : items.length === 0 ? <div className={styles.empty}><p>No saved sentences yet. Answer a few in practice and they’ll show up here.</p><Link href="/sentences" className="button secondary">Go to practice</Link></div>
      : <>
        {visible.length === 0 ? <p className={styles.hint}>No saved sentences match “{search}”.</p>
          : <ul className={styles.savedList}>{visible.map(item => <li key={item.exercise_id}>
            <button type="button" className={styles.savedItem} aria-current={active === item.attempt_id ? "true" : undefined} onClick={() => load(item)}>
              <span className={styles.savedChinese} lang="zh-Hans">{item.mandarin}</span>
              <span className={styles.savedEnglish}>{item.english}</span>
              <span className={styles.savedMeta}>{dateFormat.format(new Date(item.submitted_at))}<span>{active === item.attempt_id ? "In focus" : "Study this →"}</span></span>
            </button></li>)}</ul>}
        {status === "error" ? <><p className={styles.tileError} role="alert">Older sentences could not load.</p>
          <button type="button" className={`button secondary ${styles.more}`} onClick={() => { setStatus("loading"); setRetry(value => value + 1); }}>Try again</button></>
        : more && <button type="button" className={`button secondary ${styles.more}`} disabled={status === "loading"} onClick={() => { setStatus("loading"); setOffset(value => value + 20); }}>{status === "loading" ? "Loading…" : "Load older sentences"}</button>}
      </>}
  </aside>;
}
