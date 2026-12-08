"use client";

import { useId, useSyncExternalStore } from "react";
import { AUDIO_CALIBRATION_KEY, validHighlightDelay } from "../lib/audio-calibration";

let fallback: number | undefined;
function readDelay() {
  if (fallback !== undefined) return fallback;
  try { return validHighlightDelay(Number(localStorage.getItem(AUDIO_CALIBRATION_KEY))); }
  catch { return 0; }
}
function subscribe(notify: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === AUDIO_CALIBRATION_KEY || event.key === null) { fallback = undefined; notify(); } };
  window.addEventListener(AUDIO_CALIBRATION_KEY, notify);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(AUDIO_CALIBRATION_KEY, notify); window.removeEventListener("storage", storage); };
}
function setDelay(value: number) {
  const delay = validHighlightDelay(value);
  try { localStorage.setItem(AUDIO_CALIBRATION_KEY, String(delay)); fallback = undefined; }
  catch { fallback = delay; }
  window.dispatchEvent(new Event(AUDIO_CALIBRATION_KEY));
}
export function useAudioHighlightDelay() {
  return useSyncExternalStore(subscribe, readDelay, () => 0);
}
export function AudioCalibration() {
  const delay = useAudioHighlightDelay();
  const id = useId();
  return <details style={{ marginTop: "1rem" }}>
    <summary>Calibrate highlighting</summary>
    <div style={{ display: "grid", gap: ".75rem", paddingTop: ".75rem", maxWidth: "32rem" }}>
      <p>Play or replay the audio with your headphones, then adjust until the highlight matches what you hear. Changes apply during playback.</p>
      <label htmlFor={id}>Highlight delay (milliseconds)</label>
      <input id={id} type="number" min={-1500} max={1500} step={10} value={delay} onChange={event => setDelay(Number(event.target.value))} />
      <input aria-label="Adjust highlight delay" type="range" min={-1500} max={1500} step={10} value={delay} onChange={event => setDelay(Number(event.target.value))} />
      <p aria-live="polite">{delay < 0 ? `${-delay} ms earlier` : delay > 0 ? `${delay} ms later` : "No timing adjustment"}. If highlighting is late, use a negative value; try −500 for half a second.</p>
      <button type="button" onClick={() => setDelay(0)}>Reset highlight timing</button>
      <p>Saved automatically for this browser on this device. Recalibrate when changing headphones or speakers.</p>
    </div>
  </details>;
}
