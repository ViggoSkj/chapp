export const AUDIO_CALIBRATION_KEY = "chapp.audio-highlight-delay-ms";
export function validHighlightDelay(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= -1500 && value <= 1500 ? Math.round(value) : 0;
}
/** Delay is wall-clock milliseconds: negative advances the highlight, positive delays it. */
export function calibratedSpeechTime(mediaTime: number, leadIn: number, delayMs: number, playbackRate: number) {
  if (!Number.isFinite(mediaTime) || mediaTime < leadIn) return -1;
  return mediaTime - leadIn - validHighlightDelay(delayMs) / 1000 * playbackRate;
}
