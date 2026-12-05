"use client";

import s from "./choice-options.module.css";

export function ChoiceOptions({ options, selected, correct, pending, language, label, onChoose }: {
  options: string[];
  selected: number | null;
  correct?: number;
  pending: boolean;
  language?: string;
  label: string;
  onChoose: (index: number) => void;
}) {
  return <div className={s.options} role="group" aria-label={label}>
    {options.map((option, index) => {
      const verdict = correct === undefined ? undefined :
        index === correct ? "correct" : index === selected ? "missed" : undefined;
      return <button key={option} type="button" lang={language}
        disabled={pending || correct !== undefined || (selected !== null && index !== selected)}
        data-result={verdict} onClick={() => onChoose(index)}>
        <span className={s.marker} aria-hidden="true">{verdict === "correct" ? "✓" : verdict === "missed" ? "×" : ""}</span>
        {option}
      </button>;
    })}
  </div>;
}
