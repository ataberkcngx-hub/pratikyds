import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shuffleQuestion, pickQuestions, latestByQuestion, wrongIds, accuracyByType, mulberry32, LETTERS } from '../src/quiz.js';

const q = (id, type = 'kelime') => ({ id, type, stem: 'x ---- y', options: ['a', 'b', 'c', 'd', 'e'], answer: 2, exp: 'açıklama' });

test('shuffled answer still points to the same text', () => {
  for (let s = 1; s < 20; s++) {
    const { q: sq } = shuffleQuestion(q('q001'), mulberry32(s));
    assert.equal(sq.options[sq.answer], 'c');
    assert.deepEqual([...sq.options].sort(), ['a', 'b', 'c', 'd', 'e']);
  }
});
test('pickQuestions filters by type and returns at most n', () => {
  const qs = [q('q001'), q('q002', 'gramer-zaman'), q('q003'), q('q004')];
  const got = pickQuestions(qs, [], 2, 'kelime', mulberry32(1));
  assert.equal(got.length, 2);
  assert.ok(got.every(x => x.type === 'kelime'));
});
test('pickQuestions prefers unanswered over answered-correct', () => {
  const qs = [q('q001'), q('q002'), q('q003')];
  const answers = [{ qid: 'q001', correct: true, date: '2026-12-17' }, { qid: 'q002', correct: true, date: '2026-12-17' }];
  assert.equal(pickQuestions(qs, answers, 1, null, mulberry32(3))[0].id, 'q003');
});
test('wrong then right leaves wrongIds; latest wins', () => {
  const a = [
    { qid: 'q001', correct: false, date: '2026-12-16', t: 1 },
    { qid: 'q001', correct: true, date: '2026-12-17', t: 2 },
    { qid: 'q002', correct: false, date: '2026-12-17', t: 3 },
  ];
  assert.deepEqual(wrongIds(a), ['q002']);
  assert.equal(latestByQuestion(a).q001.correct, true);
});
test('accuracy counts every answer per type', () => {
  const qs = [q('q001'), q('q002', 'gramer-zaman')];
  const a = [{ qid: 'q001', correct: true, t: 1 }, { qid: 'q001', correct: false, t: 2 }, { qid: 'q002', correct: true, t: 3 }];
  assert.deepEqual(accuracyByType(qs, a), { kelime: { right: 1, total: 2 }, 'gramer-zaman': { right: 1, total: 1 } });
});
test('LETTERS are A-E', () => assert.deepEqual(LETTERS, ['A', 'B', 'C', 'D', 'E']));

import { cardChoices } from '../src/quiz.js';
test('cardChoices: 4 distinct Turkish options including the right one', () => {
  const ws = Array.from({ length: 10 }, (_, i) => ({ id: 'w' + i, en: 'e' + i, tr: 'anlam ' + i }));
  ws.push({ id: 'dup', en: 'x', tr: 'anlam 1' }); // aynı anlam iki kez seçilmemeli
  for (let s = 1; s < 30; s++) {
    const c = cardChoices(ws[1], ws, mulberry32(s));
    assert.equal(c.options.length, 4);
    assert.equal(new Set(c.options).size, 4);
    assert.equal(c.options[c.answer], 'anlam 1');
  }
});
test('cardChoices: fewer words than 4 still works', () => {
  const ws = [{ id: 'a', tr: 'bir' }, { id: 'b', tr: 'iki' }];
  const c = cardChoices(ws[0], ws, mulberry32(1));
  assert.equal(c.options.length, 2);
  assert.equal(c.options[c.answer], 'bir');
});

import { shortMeaning } from '../src/quiz.js';
test('shortMeaning drops parenthetical usage notes', () => {
  assert.equal(shortMeaning('Oda (Chamber Of Commerce = Ticaret Odası Vb.)'), 'Oda');
  assert.equal(shortMeaning('1) Tetik (Who Pulled The Trigger?) 2) Tetiklemek, Yol Açmak'), '1) Tetik 2) Tetiklemek, Yol Açmak');
  assert.equal(shortMeaning('Bu Arada, Aklıma Gelmişken (=By The Way); Tesadüfen'), 'Bu Arada, Aklıma Gelmişken; Tesadüfen');
  assert.equal(shortMeaning('Kumaş'), 'Kumaş');
  assert.equal(shortMeaning('1) Çorap 2) Vurmak, Kırmak 3) Put A Sock In It = Susmak'), '1) Çorap 2) Vurmak, Kırmak');
  assert.equal(shortMeaning('1) Saloon Car = Normal Araba 2) Salon 3) Gemi Salonu'), '2) Salon 3) Gemi Salonu');
});

test('pickQuestions accepts a list of types', () => {
  const qs = [{ id: 'a', type: 'okuma' }, { id: 'b', type: 'cloze' }, { id: 'c', type: 'diyalog' }];
  const got = pickQuestions(qs, [], 10, ['okuma', 'cloze']).map(q => q.id).sort();
  assert.deepEqual(got, ['a', 'b']);
});
