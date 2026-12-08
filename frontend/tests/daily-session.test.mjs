import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localPracticeDay, readDailySession, saveDailySession } from '../app/lib/daily-session.ts';

test('unfinished daily sessions are scoped to learner and expire on completion or a new day', () => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const session = { day: localPracticeDay(), plan: [{kind:'reading'}, {kind:'listening'}], index: 1,
    minutes: 5, difficulty: 'beginner', lengthLevel: 0, characterDifficulty: 0,
    exerciseId: 'q1', attemptId: 'a1', draft: 'My answer', generationId: null, submission: null };
  saveDailySession('alice', session);
  assert.deepEqual(readDailySession('alice'), session);
  assert.equal(readDailySession('bob'), null);
  saveDailySession('alice', {...session, index: 2});
  assert.equal(readDailySession('alice'), null);
  values.set('chapp.daily-session.v1:alice', JSON.stringify({...session, day: '2000-1-1'}));
  assert.equal(readDailySession('alice'), null);
  assert.equal(values.size, 0);
  values.set('chapp.daily-session.v1:alice', '{broken');
  assert.equal(readDailySession('alice'), null);
  globalThis.localStorage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); }, removeItem() { throw Error('blocked'); } };
  assert.equal(readDailySession('alice'), null);
  assert.doesNotThrow(() => saveDailySession('alice', session));
  delete globalThis.localStorage;
});
