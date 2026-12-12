"use client";

// Small building blocks shared by every overhaul screen. Class names come from
// app/play.css, a copy of the design board's stylesheet.
import { useState } from "react";
import type { Char, Strength } from "../../lib/mock/types";

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

export function Flame({ size = 16 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 0-9z" fill="#FF7A1A" stroke="#1B1F3B" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}

export function PlayIcon({ size = 30, fill = "#1B1F3B", outline = false }: { size?: number; fill?: string; outline?: boolean }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill={fill} {...(outline ? { stroke: "#1B1F3B", strokeWidth: 2, strokeLinejoin: "round" as const } : {})} /></svg>;
}

export function PageHead({ eyebrow, title, children }: { eyebrow: React.ReactNode; title: React.ReactNode; children?: React.ReactNode }) {
  return <div className="head"><div><span className="eyebrow">{eyebrow}</span><h1 className="title" style={{ fontSize: 38 }}>{title}</h1></div>{children && <div className="row">{children}</div>}</div>;
}

export function Loading({ what = "this page" }: { what?: string }) {
  return <section className="card" style={{ padding: 28 }} aria-busy="true"><p className="small muted">Loading {what}…</p></section>;
}

export function LoadError({ error }: { error: Error }) {
  return <div className="toast" role="alert" style={{ background: "#FFD2DE" }}><b>Couldn’t load this.</b><span className="grow">{error.message}</span></div>;
}

export function Seg<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: readonly (T | readonly [T, string])[]; value: T; onChange: (value: T) => void;
}) {
  return <div className="seg" role="group" aria-label={label}>{options.map(o => {
    const [v, t] = Array.isArray(o) ? o as readonly [T, string] : [o as T, String(o)];
    return <button key={String(v)} type="button" className={v === value ? "on" : ""} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>;
  })}</div>;
}

export function ChipToggle({ on, onClick, children, style }: { on: boolean; onClick: () => void; children: React.ReactNode; style?: React.CSSProperties }) {
  return <button type="button" className={cx("chipbtn", on && "on")} aria-pressed={on} onClick={onClick} style={style}>{children}</button>;
}

/** Toggles a value in a list held in state. */
export function useToggleList<T>(initial: T[] = []) {
  const [list, setList] = useState<T[]>(initial);
  const toggle = (v: T) => setList(l => (l.includes(v) ? l.filter(x => x !== v) : [...l, v]));
  return [list, toggle, setList] as const;
}

const FONT_COUNT = 7;
const pickFont = () => `p${Math.floor(Math.random() * FONT_COUNT)}`;

/**
 * Continuous Chinese text. Before reveal the pinyin row is blank; after reveal
 * each character is a button that opens the character card. One random font is
 * picked per sentence when it mounts: give it a new `key` for a new sentence.
 */
export function ReadingLine({ chars, revealed, selected, onPick, label = "show meaning" }: {
  chars: Char[]; revealed: boolean; selected?: number; onPick?: (i: number) => void; label?: string;
}) {
  const [font] = useState(pickFont);
  return <div className={cx("read", font)} lang="zh-Hans">
    {chars.map((c, i) => revealed
      ? <button key={i} type="button" className={cx("word", `f${i % 7}`, i === selected && "sel")} onClick={() => onPick?.(i)} aria-label={`${c.h}, ${label}`}><span>{c.py}</span><b>{c.h}</b></button>
      : <span key={i} className={cx("word blank", `f${i % 7}`)}><span>·</span><b>{c.h}</b></span>)}
  </div>;
}

/** Rail card that unlocks character meanings after the answer is checked. */
export function CharacterPanel({ title = "Character", revealed, char, lockedText = "Unlocks after you check your answer.", promptText = "Tap a character.", glyphBg, size = 72, yellow = true, actions, lockBadge = false }: {
  title?: string; revealed: boolean; char?: Char; lockedText?: string; promptText?: string; glyphBg?: string; size?: number; yellow?: boolean; actions?: React.ReactNode; lockBadge?: boolean;
}) {
  return <section className="card" style={{ padding: 20, gap: 12, background: yellow ? "#FFF7DB" : undefined }}>
    <div className="row between"><h2 className="h3">{title}</h2>{lockBadge && !revealed && <span className="badge b-new">Locked until you answer</span>}</div>
    {!revealed && <p className="small">{lockedText}</p>}
    {revealed && !char && <p className="small">{promptText}</p>}
    {revealed && char && <>
      <div className="row" style={{ flexWrap: "nowrap" }}><span className="sticker" style={{ width: size, height: size, fontSize: Math.round(size * 0.58), background: glyphBg }} lang="zh-Hans">{char.h}</span><div className="stack" style={{ gap: 2 }}><span className="py" style={{ fontSize: 18 }}>{char.py}</span><b>{char.m}</b></div></div>
      {actions ?? <button className="btn sm" type="button" style={{ alignSelf: "flex-start" }}>Hear it</button>}
    </>}
  </section>;
}

/** Simple rail card for exercises whose characters unlock after checking. */
export function LockedCharacters({ locked }: { locked: boolean }) {
  return <section className="card" style={{ padding: 20, gap: 12 }}>
    <div className="row between"><h2 className="h3">Characters</h2>{locked && <span className="badge b-new">Locked until you answer</span>}</div>
    <p className="small">Answer first, then tap any character to see its pinyin and meaning and hear it.</p>
  </section>;
}

export function XpGain({ gain, why }: { gain: number; why: React.ReactNode }) {
  return <div className="xpgain"><span className="float" aria-hidden="true">+{gain}</span><span className="xp">+{gain} XP</span><span className="grow" style={{ fontWeight: 600 }}>{why}</span></div>;
}

/** The optional "why didn't you know it?" box shown after a miss. */
export function WhyMissed({ chips, placeholder = "In your own words… e.g. I mixed up 觉得 and 感觉" }: { chips: string[]; placeholder?: string }) {
  const [on, toggle] = useToggleList<number>();
  return <section className="why">
    <div className="row between"><b>Why didn’t you know it? <span className="muted" style={{ fontWeight: 500 }}>(optional)</span></b><span className="small muted">Helps decide what comes back next</span></div>
    <div className="row" style={{ gap: 8 }}>{chips.map((t, i) => <ChipToggle key={t} on={on.includes(i)} onClick={() => toggle(i)}>{t}</ChipToggle>)}</div>
    <input className="whyin" placeholder={placeholder} aria-label="Why you didn’t know it, in your own words" />
  </section>;
}

export const band = (p: number | null) => (p == null ? "band-nm" : p >= 80 ? "band-hi" : p >= 50 ? "band-mid" : "band-lo");
export const strengthClass = (s: { p: number | null; estimate: boolean }) => cx(band(s.p), s.p != null && s.estimate && "band-est");

/** Strength meter: chance of getting it right today, striped when it's an estimate. `detail` shows on hover only. */
export function Meter({ label, strength, big = false, extraClass, detail }: { label: string; strength: Strength; big?: boolean; extraClass?: string; detail?: string }) {
  const { p, sub } = strength;
  return <div className={cx("mt", big && "big", strengthClass(strength), extraClass)} role="img" title={detail} aria-label={`${label}: ${p == null ? "not measured" : `${p}%${strength.estimate ? " (estimate)" : ""}`}. ${sub}${detail ? `. ${detail}` : ""}`}>
    <div className="row between"><b>{label}</b><span className="pct">{p == null ? "—" : `${p}%`}</span></div>
    <span className="mbar"><i style={{ width: `${p ?? 0}%` }} /></span>
    <span className="msub">{sub}</span>
  </div>;
}

export function OptionButton({ k, children, onClick, style, right = false, disabled }: { k: string; children: React.ReactNode; onClick?: () => void; style?: React.CSSProperties; right?: boolean; disabled?: boolean }) {
  return <button className={cx("opt", right && "right")} type="button" onClick={onClick} style={style} disabled={disabled}><b>{k}</b>{children}</button>;
}

export const pickedStyle = (bg: string): React.CSSProperties => ({ background: bg });
