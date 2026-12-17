// Test mantığı: şık karıştırma, soru seçme, yanlışlar ve istatistik.
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function shuffleQuestion(q, rng = Math.random) {
  const map = shuffle(q.options.map((_, i) => i), rng);
  return { q: { ...q, options: map.map(i => q.options[i]), answer: map.indexOf(q.answer) }, map };
}

const byTime = answers => [...answers].map((a, i) => [a, i]).sort((x, y) => (x[0].t ?? x[1]) - (y[0].t ?? y[1]) || x[1] - y[1]).map(x => x[0]);

export function latestByQuestion(answers) {
  const out = {};
  for (const a of byTime(answers)) out[a.qid] = a;
  return out;
}

export function wrongIds(answers) {
  return Object.values(latestByQuestion(answers)).filter(a => !a.correct).map(a => a.qid);
}

export function pickQuestions(questions, answers, n = 10, type = null, rng = Math.random) {
  const latest = latestByQuestion(answers);
  const types = type == null ? null : [].concat(type);
  const pool = questions.filter(q => !types || types.includes(q.type));
  const fresh = [], wrong = [], right = [];
  for (const q of pool) (!latest[q.id] ? fresh : latest[q.id].correct ? right : wrong).push(q);
  return [...shuffle(fresh, rng), ...shuffle(wrong, rng), ...shuffle(right, rng)].slice(0, n);
}

export function accuracyByType(questions, answers) {
  const typeOf = Object.fromEntries(questions.map(q => [q.id, q.type]));
  const out = {};
  for (const a of answers) {
    const t = typeOf[a.qid];
    if (!t) continue;
    out[t] ??= { right: 0, total: 0 };
    out[t].total++;
    if (a.correct) out[t].right++;
  }
  return out;
}

// Şıkta gösterilecek anlam: parantez içindeki kullanım notları (çoğu İngilizce kelimeyi içerir) atılır.
export function shortMeaning(tr) {
  const noParens = String(tr).replace(/\s*\([^()]*\)/g, '');
  // "1) ... 2) ..." parçalarından "İngilizce = Türkçe" kalıbı içerenler atılır
  const parts = noParens.split(/(?=\d\)\s)/).filter(p => !p.includes('='));
  return parts.join(' ').replace(/\s+([;,.])/g, '$1').replace(/\s+/g, ' ').trim();
}

// Kelime kartı için Türkçe şıklar: doğru anlam + başka kelimelerden farklı anlamlar.
export function cardChoices(word, words, rng = Math.random, n = 4) {
  const right = shortMeaning(word.tr);
  const pool = shuffle(words.filter(w => w.id !== word.id && w.tr), rng);
  const picks = [];
  for (const w of pool) {
    if (picks.length >= n - 1) break;
    const m = shortMeaning(w.tr);
    if (m && m !== right && !picks.includes(m)) picks.push(m);
  }
  const options = shuffle([right, ...picks], rng);
  return { options, answer: options.indexOf(right) };
}
