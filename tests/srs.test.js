import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCard, schedule, addDays } from '../src/srs.js';

test('new card graded good is due tomorrow', () => {
  const c = schedule(newCard('w001'), 'good', '2026-12-17');
  assert.equal(c.due, '2026-12-18');
  assert.equal(c.reps, 1);
  assert.equal(c.last, '2026-12-17');
});
test('second good is +3 days, third good is interval*ease', () => {
  let c = schedule(newCard('w001'), 'good', '2026-12-17');
  c = schedule(c, 'good', '2026-12-18');
  assert.equal(c.due, '2026-12-21');
  c = schedule(c, 'good', '2026-12-21');
  assert.equal(c.interval, Math.round(3 * 2.5));
});
test('again resets reps, due today, lapses+1, ease -0.2', () => {
  let c = schedule(newCard('w001'), 'good', '2026-12-17');
  c = schedule(c, 'again', '2026-12-18');
  assert.equal(c.reps, 0); assert.equal(c.due, '2026-12-18');
  assert.equal(c.lapses, 1); assert.equal(c.ease, 2.3);
});
test('ease is floored at 1.3', () => {
  let c = newCard('w001');
  for (let i = 0; i < 10; i++) c = schedule(c, 'again', '2026-12-17');
  assert.equal(c.ease, 1.3);
});
test('hard: interval*1.2 min 1, ease -0.15', () => {
  let c = schedule(newCard('w001'), 'hard', '2026-12-17');
  assert.equal(c.interval, 1); assert.equal(c.due, '2026-12-18');
  assert.equal(c.ease, 2.35);
  c = { ...c, interval: 10 };
  c = schedule(c, 'hard', '2026-12-18');
  assert.equal(c.interval, 12);
});
test('addDays crosses month and year', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
});
test('schedule does not mutate input', () => {
  const c = newCard('w001'); const copy = { ...c };
  schedule(c, 'good', '2026-12-17');
  assert.deepEqual(c, copy);
});
