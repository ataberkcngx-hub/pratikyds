import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localToday, buildQueue, updateStreak } from '../src/session.js';
import { newCard, schedule } from '../src/srs.js';

const words = ['w001', 'w002', 'w003', 'w004', 'w005'].map(id => ({ id, en: id, tr: id }));
const T = '2026-12-17';

test('due cards come before new words, oldest due first', () => {
  const cards = {
    w003: { ...newCard('w003'), reps: 1, due: '2026-12-16' },
    w005: { ...newCard('w005'), reps: 1, due: '2026-12-10' },
  };
  assert.deepEqual(buildQueue(words, cards, T, 2), ['w005', 'w003', 'w001', 'w002']);
});
test('new limit respects words already introduced today', () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: 'w' + String(i).padStart(3, '0') }));
  assert.equal(buildQueue(many, {}, T, 20, 15).length, 5);
});
test('card graded good today is not in today queue', () => {
  const cards = { w001: schedule(newCard('w001'), 'good', T) };
  assert.ok(!buildQueue(words, cards, T, 20).includes('w001'));
});
test('again card graded today stays in queue', () => {
  const cards = { w001: schedule(newCard('w001'), 'again', T) };
  assert.equal(buildQueue(words, cards, T, 0)[0], 'w001');
});
test('orphan card ids are ignored', () => {
  const cards = { w999: { ...newCard('w999'), reps: 1, due: '2026-12-01' } };
  assert.ok(!buildQueue(words, cards, T, 0).includes('w999'));
});
test('empty when nothing due and limit reached', () => {
  assert.deepEqual(buildQueue(words, {}, T, 20, 20), []);
});
test('localToday uses local date late at night', () => {
  assert.equal(localToday(new Date(2026, 11, 17, 23, 59)), '2026-12-17');
  assert.equal(localToday(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
});
test('streak: same day unchanged, yesterday +1, gap resets, first study 1', () => {
  const m = { streak: 3, lastStudy: T, newDone: { date: T, count: 0 } };
  assert.equal(updateStreak(m, T).streak, 3);
  assert.equal(updateStreak({ ...m, lastStudy: '2026-12-16' }, T).streak, 4);
  assert.equal(updateStreak({ ...m, lastStudy: '2026-12-10' }, T).streak, 1);
  const first = updateStreak({ streak: 0, lastStudy: null, newDone: { date: null, count: 0 } }, T);
  assert.equal(first.streak, 1); assert.equal(first.lastStudy, T);
});

import { newLimitFor } from '../src/session.js';
test('extra words work again after an extra session', () => {
  assert.equal(newLimitFor(0, 20, 0), 20);
  assert.equal(newLimitFor(20, 20, 10), 30);
  assert.equal(newLimitFor(30, 20, 10), 40);
});
