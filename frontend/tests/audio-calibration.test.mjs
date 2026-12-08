import test from 'node:test';
import assert from 'node:assert/strict';
import { calibratedSpeechTime, validHighlightDelay } from '../app/lib/audio-calibration.ts';

test('calibration keeps the warm-up silent and uses wall-clock delay at every speed', () => {
  assert.equal(calibratedSpeechTime(.59, .6, -500, 1), -1);
  assert.ok(Math.abs(calibratedSpeechTime(.7, .6, -500, 1) - .6) < 1e-9);
  assert.ok(Math.abs(calibratedSpeechTime(.7, .6, -500, .65) - .425) < 1e-9);
  assert.ok(Math.abs(calibratedSpeechTime(1.2, .6, 500, 1) - .1) < 1e-9);
  assert.equal(calibratedSpeechTime(.25, 0, -500, 1), .75);
  assert.equal(calibratedSpeechTime(.25, 0, 0, 1), .25);
});
test('invalid stored delays safely return to zero', () => {
  for (const value of [NaN, Infinity, -1501, 1501, '500', null]) assert.equal(validHighlightDelay(value), 0);
  assert.equal(validHighlightDelay(-500), -500);
});
