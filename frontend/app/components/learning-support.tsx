"use client";

import { Pinyin } from "./pinyin";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAccount } from "./account";
import { useCachedAudio } from "./use-cached-audio";
import { AudioCalibration } from "./audio-calibration";
import { helpContext, learningApi, streamLearningReply, type LearningPage, type LearningReply } from "../lib/learning-api";
import { loadCharacterAudio, loadCharacterDefinition, preloadCachedCharacterDefinition, readCharacterDefinition } from "../lib/character-cache";
import { onStudyChange, pinToStudy, readStudy } from "../lib/study-board";
import styles from "./learning-support.module.css";

type Support = { page: LearningPage; actions: string[]; publish: (page: LearningPage) => void;
  action: (label: string) => void; select: (character: string) => void };
const SupportContext = createContext<Support | null>(null);

export function LearningSupportProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, learner } = useAccount();
  const [published, setPublished] = useState<LearningPage | null>(null);
  const [actionState, setActionState] = useState<{ key: string; items: string[] }>({ key: "", items: [] });
  const [chatOpen, setChatOpen] = useState(false);
  const [selected, setSelected] = useState<{ character: string; key: string } | null>(null);
  const publish = useCallback((page: LearningPage) => setPublished(page), []);
  const page = useMemo<LearningPage>(() => published?.page === pathname ? published :
    { key: pathname, page: pathname, mode: pathname.slice(1) || "overview", revealed: false, content: [] }, [published, pathname]);
  const contextKey = page.key + ":" + page.revealed + ":" + (page.attempt_id ?? "");
  const actionKey = page.page + ":" + page.key;
  const actions = useMemo(() => actionState.key === actionKey ? actionState.items : [], [actionState, actionKey]);
  const action = useCallback((label: string) => setActionState(current => ({ key: actionKey,
    items: [...(current.key === actionKey ? current.items : []), label.slice(0, 100)].slice(-12) })), [actionKey]);
  const select = useCallback((character: string) => {
    setSelected({ character, key: contextKey }); action("Selected character " + character);
  }, [action, contextKey]);
  const value = useMemo(() => ({ page, actions, publish, action, select }), [page, actions, publish, action, select]);

  useEffect(() => {
    if (state !== "signed-in" || !learner || !page.revealed || !page.exercise_id || !page.attempt_id) return;
    const controller = new AbortController();
    const characters = Array.from(new Set(page.content
      .filter(item => item.language.startsWith("zh"))
      .flatMap(item => Array.from(item.text).filter(character => /\p{Script=Han}/u.test(character)))));
    const context = helpContext(page, []);
    let index = 0;
    async function warmCharacters(owner: string) {
      while (!controller.signal.aborted && index < characters.length) {
        const character = characters[index++];
        const body = { context, character, history: [] };
        await Promise.allSettled([
          loadCharacterAudio(owner, character, body),
          preloadCachedCharacterDefinition(character, body, controller.signal),
        ]);
      }
    }
    void warmCharacters(learner.chapp_user_id);
    return () => controller.abort();
  }, [state, learner, page]);

  return <SupportContext.Provider value={value}>{children}
    {selected?.key === contextKey && page.revealed && <CharacterDetails key={JSON.stringify([state, learner?.chapp_user_id, contextKey, selected.character])}
      character={selected.character} page={page} actions={actions} close={() => setSelected(null)} action={action} />}
    <LearningChat key={JSON.stringify([state, learner?.chapp_user_id, contextKey])} page={page} actions={actions} open={chatOpen} setOpen={setChatOpen} />
  </SupportContext.Provider>;
}

export function useLearningSupport() {
  const support = useContext(SupportContext);
  if (!support) throw new Error("Learning support is not available.");
  return support;
}

/** Publishes explicit visible data, never hidden references or arbitrary page HTML. */
export function useLearningPage(page: LearningPage) {
  const { publish } = useLearningSupport();
  const serialized = JSON.stringify(page);
  useEffect(() => { publish(JSON.parse(serialized) as LearningPage); }, [publish, serialized]);
}

/** Highlight by original Unicode-scalar position, so repeated characters and supplementary Han stay distinct. */
export function ExploreText({ text, enabled, activeIndex = null }: { text: string; enabled?: boolean; activeIndex?: number | null }) {
  const support = useLearningSupport();
  const active = enabled ?? support.page.revealed;
  return <>{Array.from(text).map((character, index) => {
    const speaking = activeIndex === index;
    return active && /\p{Script=Han}/u.test(character)
      ? <button key={index} type="button" className={`${styles.character}${speaking ? ` ${styles.speaking}` : ""}`}
          data-speaking={speaking ? "true" : undefined} aria-current={speaking ? "true" : undefined}
          aria-label={"Explore " + character} onClick={() => support.select(character)}>{character}</button>
      : <span key={index} className={speaking ? styles.speaking : undefined} data-speaking={speaking ? "true" : undefined}
          aria-current={speaking ? "true" : undefined}>{character}</span>;
  })}</>;
}

function CharacterDetails({ character, page, actions, close, action }: {
  character: string; page: LearningPage; actions: string[]; close: () => void; action: (value: string) => void;
}) {
  const { state, learner } = useAccount();
  const [definition, setDefinition] = useState<LearningReply | null>(() => readCharacterDefinition(character));
  const [definitionError, setDefinitionError] = useState("");
  const [result, setResult] = useState<LearningReply | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);
  const sound = useCachedAudio(page.key + character);
  const payload = useRef({ context: helpContext(page, actions), character, message: "Explain this character in the visible phrase.", history: [] });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    return () => previous?.focus();
  }, []);
  useEffect(() => {
    if (state !== "signed-in") return;
    const controller = new AbortController();
    learningApi<LearningReply>("/learning-help", payload.current, controller.signal)
      .then(value => { if (!controller.signal.aborted) setResult(value); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Character details are unavailable."); });
    return () => controller.abort();
  }, [state, retry]);
  useEffect(() => {
    if (state !== "signed-in" || !learner) return;
    const controller = new AbortController();
    loadCharacterDefinition(learner.chapp_user_id, character, payload.current)
      .then(value => { if (!controller.signal.aborted) setDefinition(value); })
      .catch(failure => { if (!controller.signal.aborted) setDefinitionError(failure instanceof Error ? failure.message : "Character meaning is unavailable."); });
    return () => controller.abort();
  }, [state, learner, character, retry]);
  useEffect(() => {
    if (state !== "signed-in" || !learner) return;
    // Fetch only: playback remains an explicit user action, independent of either AI reply.
    void loadCharacterAudio(learner.chapp_user_id, character, payload.current).catch(() => {});
  }, [state, learner, character, retry]);

  return <section className={styles.characterCard} role="dialog" aria-label={"About " + character}
    onKeyDown={event => { if (event.key === "Escape") close(); }}>
    <div className={styles.cardHeading}><div><span className={styles.eyebrow}>EXPLORE A CHARACTER</span><h2 lang="zh-Hans"><span className={sound.spokenText === character && sound.activeCharacterIndex === 0 ? styles.speaking : undefined} data-speaking={sound.spokenText === character && sound.activeCharacterIndex === 0 ? "true" : undefined}>{character}</span></h2></div>
      <button ref={closeButton} type="button" className={styles.close} onClick={close} aria-label="Close character details">×</button></div>
    {state !== "signed-in" ? <p><Link href="/login">Sign in</Link> to see meanings and hear this character.</p> : <>
      {(definition?.pronunciation ?? result?.pronunciation) && <Pinyin key={character} className={styles.pinyin} text={(definition?.pronunciation ?? result?.pronunciation)?.text} />}
      <div aria-live="polite"><p>{definition?.reply.text ?? (definitionError || "Loading general meaning and pronunciation…")}</p></div>
      <button type="button" className={styles.secondary} disabled={sound.loading} onClick={async () => {
        if (sound.playing) { sound.stop(); return; }
        if (learner && await sound.play("/learning-help/sound", payload.current, 1, undefined,
          () => loadCharacterAudio(learner.chapp_user_id, character, payload.current))) action("Played character " + character);
      }}>{sound.loading ? "Loading audio…" : sound.playing ? "Stop audio" : "◖ Listen to character"}</button>
      <AudioCalibration />
      {learner && <PinToStudy owner={learner.chapp_user_id} character={character} onStudyPage={page.page === "/study"} action={action} />}
      <h3>In this phrase</h3>
      <div aria-live="polite">{error ? <><p role="alert">{error}</p><button className={styles.secondary} onClick={() => { setError(""); setDefinitionError(""); setRetry(value => value + 1); }}>Try again</button></>
        : <p lang={result?.reply.language ?? "en"}>{result?.reply.text ?? "Loading phrase context…"}</p>}</div>
      {definitionError && !error && <button className={styles.secondary} onClick={() => { setDefinitionError(""); setRetry(value => value + 1); }}>Retry general meaning</button>}
      {result?.pronunciation && definition?.pronunciation && result.pronunciation.text !== definition.pronunciation.text &&
        <p>Reading in this phrase: <Pinyin text={result.pronunciation.text} /></p>}
      {sound.error && <p role="alert">{sound.error}</p>}<small>AI general definition · AI phrase context · audio uses the character’s standalone reading.</small>
    </>}
  </section>;
}

/** Collects a character for later free training on /study; stored only in this browser. */
function PinToStudy({ owner, character, onStudyPage, action }: { owner: string; character: string; onStudyPage: boolean; action: (value: string) => void }) {
  const [pinned, setPinned] = useState(() => readStudy(owner).board.includes(character));
  const [full, setFull] = useState(false);
  useEffect(() => onStudyChange(() => setPinned(readStudy(owner).board.includes(character))), [owner, character]);
  if (pinned) return <p className={styles.pinned}>✓ On your study board{!onStudyPage && <> · <Link href="/study">Open study workspace</Link></>}</p>;
  return <>
    <button type="button" className={styles.secondary} onClick={() => {
      if (pinToStudy(owner, character)) { setPinned(true); action("Pinned character " + character + " to study board"); } else setFull(true);
    }}>＋ Pin to study board</button>
    {full && <p role="alert">Your study board is full. Remove a card in the study workspace first.</p>}
  </>;
}

function LearningChat({ page, actions, open, setOpen }: { page: LearningPage; actions: string[]; open: boolean; setOpen: (value: boolean) => void }) {
  const { state } = useAccount();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState("");
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [messages, busy, partial]);
  async function send() {
    const text = draft.trim(); if (!text || controller.current || state !== "signed-in") return;
    setBusy(true); setError(""); setDraft("");
    const previous = messages.slice(-8);
    setMessages(items => [...items, { role: "user", text }]);
    const request = new AbortController(); controller.current = request;
    try {
      const reply = await streamLearningReply({
        context: helpContext(page, actions), message: text, history: previous,
      }, value => { if (!request.signal.aborted) setPartial(value); }, request.signal);
      if (!request.signal.aborted) setMessages(items => [...items, { role: "assistant", text: reply }]);
    } catch (failure) {
      if (!request.signal.aborted) {
        setMessages(items => items.slice(0, -1));
        setError(failure instanceof Error ? failure.message : "The reply could not load.");
        setDraft(current => current || text);
      }
    } finally {
      if (controller.current === request) controller.current = null;
      if (!request.signal.aborted) { setPartial(""); setBusy(false); }
    }
  }
  if (!["/", "/sentences", "/listening", "/practice", "/concepts", "/grammar", "/reviews", "/vocabulary", "/progress", "/study"].includes(page.page)) return null;
  return <aside className={styles.chatDock} aria-label="Learning companion">
    {open && <section className={styles.chatPanel} id="learning-chat" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
      <header className={styles.chatHeading}><div><strong>Your learning companion</strong><span>{page.revealed ? "Exploring the revealed answer" : "Hints while you practice"}</span></div>
        <button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="Close learning chat">×</button></header>
      <div className={styles.contextLabel}>About this {page.mode.replaceAll("-", " ")}{page.exercise_id ? " · current exercise" : " page"}</div>
      <div ref={list} className={styles.messages} role="log" aria-live="polite" aria-label="Learning conversation">
        <p className={styles.welcome}>Ask about what you’re learning. I can help with grammar, meaning, and pronunciation{page.revealed ? "." : " without giving away the answer."}</p>
        {messages.map((item, index) => <p key={index} className={item.role === "user" ? styles.userMessage : styles.assistantMessage}><span className={styles.srOnly}>{item.role === "user" ? "You: " : "Companion: "}</span>{item.text}</p>)}
        {busy && <p className={styles.assistantMessage} aria-live="off"><span className={styles.srOnly}>Companion: </span>{partial || "Thinking…"}</p>}
      </div>
      {state !== "signed-in" ? <p className={styles.signIn}><Link href="/login">Sign in to chat</Link></p> : <form className={styles.composer} onSubmit={event => { event.preventDefault(); void send(); }}>
        {error && <p role="alert">{error}</p>}
        <label className={styles.srOnly} htmlFor="learning-question">Ask about your practice</label>
        <textarea ref={input} id="learning-question" value={draft} maxLength={2000} rows={2} placeholder="Ask about your practice…" onChange={event => setDraft(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} />
        <button type="submit" disabled={busy || !draft.trim()}>{busy ? "Asking…" : "Send ↑"}</button>
      </form>}
      <small className={styles.aiNote}>AI learning help · check unfamiliar explanations.</small>
    </section>}
    <button type="button" className={styles.launcher} aria-expanded={open} aria-controls="learning-chat" onClick={() => setOpen(!open)}>
      <span aria-hidden="true">✧</span> {open ? "Close companion" : "Ask about your practice"}
    </button>
  </aside>;
}
