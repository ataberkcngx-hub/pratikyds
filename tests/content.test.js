import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const questions = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const TYPES = ['kelime', 'gramer-zaman', 'gramer-baglac', 'gramer-edat', 'gramer-diger'];

test('words: at least 500, unique ids and spellings, all fields', () => {
  assert.ok(words.length >= 500, `only ${words.length} words`);
  const ids = new Set(), ens = new Set();
  for (const w of words) {
    assert.match(w.id, /^w\d{3,4}$/, w.id);
    assert.ok(!ids.has(w.id), 'dup id ' + w.id); ids.add(w.id);
    const k = w.en.toLowerCase();
    assert.ok(!ens.has(k), 'dup word ' + w.en); ens.add(k);
    assert.ok(w.tr && w.ex && Array.isArray(w.syn) && w.syn.length >= 1, 'fields ' + w.en);
  }
});
test('questions: at least 150 with type minimums', () => {
  assert.ok(questions.length >= 150, `only ${questions.length}`);
  const kel = questions.filter(q => q.type === 'kelime').length;
  assert.ok(kel >= 60, 'kelime ' + kel);
  assert.ok(questions.length - kel >= 90, 'gramer ' + (questions.length - kel));
});
test('questions: well formed', () => {
  const ids = new Set();
  for (const q of questions) {
    assert.match(q.id, /^q\d{3}$/, q.id);
    assert.ok(!ids.has(q.id), 'dup ' + q.id); ids.add(q.id);
    assert.ok(TYPES.includes(q.type), q.id + ' type');
    assert.equal(q.options.length, 5, q.id);
    assert.equal(new Set(q.options).size, 5, q.id + ' distinct');
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 4, q.id);
    assert.ok(q.stem.includes('----'), q.id + ' stem');
    assert.ok(q.exp && q.exp.length > 10, q.id + ' exp');
  }
});
