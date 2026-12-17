import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const questions = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const TYPES = ['kelime-gramer', 'cloze', 'cumle-tamamlama', 'soru-bulma', 'ceviri', 'okuma', 'yakin-anlam',
  'paragraf-tamamlama', 'durum', 'diyalog', 'anlam-bozan'];

test('words: Zafer Hoca list, at least 1100, unique ids and spellings', () => {
  assert.ok(words.length >= 1100, `only ${words.length} words`);
  const ids = new Set(), ens = new Set();
  for (const w of words) {
    assert.match(w.id, /^(w\d{3}|z\d{4})$/, w.id);
    assert.ok(!ids.has(w.id), 'dup id ' + w.id); ids.add(w.id);
    const k = w.en.toLowerCase();
    assert.ok(!ens.has(k), 'dup word ' + w.en); ens.add(k);
    assert.ok(w.en && w.tr && w.say, 'fields ' + w.en);
    assert.equal(w.src, 'zh');
  }
});
test('words: existing ids are kept for words that were already in the app', () => {
  const byEn = Object.fromEntries(words.map(w => [w.en.toLowerCase(), w]));
  assert.equal(byEn.abolish.id, 'w002');
  assert.equal(byEn.acquire.id, 'w014');
  assert.ok(byEn.abolish.ex, 'example kept');
});
import { shortMeaning } from '../src/quiz.js';
test('words: the meaning shown as a card option has no usage notes', () => {
  for (const w of words) {
    const s = shortMeaning(w.tr).toLowerCase();
    assert.ok(s.length > 1, w.en);
    assert.ok(!/[()=]/.test(s.replace(/\d\)/g, '')), w.en + ': ' + s); // notlar ve "İngilizce = Türkçe" kalıpları yok
  }
});
test('questions: the 80 questions of the Zafer Hoca practice exam', () => {
  assert.equal(questions.length, 80);
  const ids = new Set();
  for (const q of questions) {
    assert.match(q.id, /^zh1-\d{2}$/, q.id);
    assert.ok(!ids.has(q.id)); ids.add(q.id);
    assert.ok(TYPES.includes(q.type), q.id + ' type ' + q.type);
    assert.equal(q.options.length, 5, q.id);
    assert.equal(new Set(q.options).size, 5, q.id + ' distinct');
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 4, q.id);
    assert.ok(q.stem.length > 5, q.id + ' stem');
  }
});
test('questions: reading and cloze questions carry their passage', () => {
  for (const q of questions) if (q.type === 'okuma' || q.type === 'cloze') assert.ok(q.passage && q.passage.length > 200, q.id);
  assert.equal(questions.filter(q => q.type === 'okuma').length, 18);
});
test('questions: answer key matches the PDF', () => {
  const key = 'CBABBAAEBDACADCBBCECADBBABEDDCAECABDCABAEBDBEADCEEBACCEBEACDDABDCBDBACEAEBCACDCB';
  assert.equal(questions.map(q => 'ABCDE'[q.answer]).join(''), key);
});
