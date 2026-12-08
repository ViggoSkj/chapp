"use client";
import { useState } from "react";

export function Pinyin({ text, className, buttonClassName = "button secondary" }: { text?: string; className?: string; buttonClassName?: string }) {
  const [shown, setShown] = useState(false);
  if (!text?.trim()) return null;
  return <span className="pinyin-disclosure">
    <button type="button" className={buttonClassName} aria-expanded={shown}
      onClick={() => setShown(!shown)}>{shown ? "Hide pinyin" : "Show pinyin"}</button>
    {shown && <span className={className} lang="zh-Latn-pinyin"> {text}</span>}
  </span>;
}

// The grammar catalog annotates Han words inline, e.g. 在 (zài).
export function GrammarRule({ text = "" }: { text?: string }) {
  const [shown, setShown] = useState(false);
  const plain = text.replace(/(\p{Script=Han})\s*\([A-Za-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'’ -]+\)/gu, "$1");
  if (plain === text) return <>{text}</>;
  return <>{shown ? text : plain} <button type="button" className="button secondary"
    aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? "Hide pinyin" : "Show pinyin"}</button></>;
}
