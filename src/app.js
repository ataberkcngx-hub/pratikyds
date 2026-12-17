// PratikYDS — arayüz. Görünümler hash ile: #home #cards #quiz #wrong #stats #add
import { newCard, schedule, addDays } from './srs.js';
import { localToday, buildQueue, updateStreak, newLimitFor } from './session.js';
import { shuffleQuestion, pickQuestions, wrongIds, accuracyByType, LETTERS, mulberry32, cardChoices } from './quiz.js';
import { createStore } from './store.js';

const $view = document.getElementById('view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TYPE_NAMES = {
  'kelime-gramer': 'Kelime ve gramer', cloze: 'Cloze test', 'cumle-tamamlama': 'Cümle tamamlama', ceviri: 'Çeviri',
  'yakin-anlam': 'Yakın anlamlı cümle', okuma: 'Okuma', 'paragraf-tamamlama': 'Paragraf tamamlama',
  'anlam-bozan': 'Anlamı bozan cümle', diyalog: 'Diyalog tamamlama', 'soru-bulma': 'Diyalogda soru', durum: 'Durum',
};
// Test ekranındaki filtreler: tipler bölümlere göre gruplandı.
const CHIPS = [
  ['hepsi', 'Hepsi', null],
  ['gramer', 'Kelime-Gramer', ['kelime-gramer', 'cloze']],
  ['cumle', 'Cümle', ['cumle-tamamlama', 'ceviri', 'yakin-anlam']],
  ['okuma', 'Okuma', ['okuma', 'paragraf-tamamlama', 'anlam-bozan']],
  ['diyalog', 'Diyalog', ['diyalog', 'soru-bulma', 'durum']],
];
const NEW_LIMIT = 20;

function safeLs() { try { const ls = window.localStorage; ls.getItem('x'); return ls; } catch { return null; } }

const store = createStore({
  ls: safeLs(),
  getDb: async () => {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return null;
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    const uid = user && (await user.id());
    return db && uid ? { db, uid } : null;
  },
});

let S = null;          // { words, questions, cards, answers, meta, userWords }
let session = null;    // kart oturumu
let quiz = null;       // test oturumu

function note(msg) {
  const n = document.getElementById('note');
  n.textContent = msg; n.classList.add('show');
  clearTimeout(note.t); note.t = setTimeout(() => n.classList.remove('show'), 1800);
}

function allWords() {
  // Kullanıcının eklediği kelimeler yeni kelimeler arasında önce gelir.
  return [...S.userWords, ...S.words];
}

// Eski içerikten kalan kartlar sayılmaz.
function myCards() {
  const ids = new Set(allWords().map(w => w.id));
  return Object.values(S.cards).filter(c => ids.has(c.id));
}

function newDoneToday() {
  const t = localToday();
  return S.meta.newDone?.date === t ? S.meta.newDone.count : 0;
}

function touchMeta(isNew) {
  const t = localToday();
  let m = updateStreak(S.meta, t);
  if (isNew) m = { ...m, newDone: { date: t, count: (m.newDone?.date === t ? m.newDone.count : 0) + 1 } };
  if (m !== S.meta) { S.meta = m; store.putMeta(m); }
}

function todayQueue(extra = 0) {
  return buildQueue(allWords(), S.cards, localToday(), newLimitFor(newDoneToday(), NEW_LIMIT, extra), newDoneToday());
}

// ---------- Ana sayfa ----------
function viewHome() {
  const t = localToday();
  const q = todayQueue();
  const due = q.filter(id => S.cards[id]).length;
  const fresh = q.length - due;
  const learned = myCards().filter(c => c.reps >= 2).length;
  $view.innerHTML = `
    <section class="hero">
      <h1>Bugün ne çalışıyoruz?</h1>
      <div class="counts">
        <div><b id="streak">${S.meta.lastStudy === t || (S.meta.lastStudy && addDays(S.meta.lastStudy, 1) === t) ? S.meta.streak : 0}</b><span>gün seri</span></div>
        <div><b>${fresh}</b><span>yeni kelime</span></div>
        <div><b>${due}</b><span>tekrar</span></div>
      </div>
      ${q.length
        ? `<button class="primary" id="start">Çalışmaya başla</button>`
        : `<p>Bugünlük bitti. Yarın tekrar zamanı gelen kelimeler hazır olacak.</p><button class="primary" id="extra">Ekstra 10 kelime</button>`}
    </section>
    <div class="tiles">
      <a href="#quiz"><b>Test çöz</b><span>YDS formatında 10 soru</span></a>
      <a href="#wrong"><b>Yanlışlarım</b><span>${wrongIds(S.answers).filter(id => S.questions.some(q => q.id === id)).length} soru, ${myCards().filter(c => c.lapses > 0).length} kelime</span></a>
      <a href="#stats"><b>İstatistik</b><span>${learned} kelime öğrenildi</span></a>
      <a href="#add"><b>Kelime ekle</b><span>Kendi kelimelerin</span></a>
    </div>`;
  document.getElementById('start')?.addEventListener('click', () => startCards(todayQueue()));
  document.getElementById('extra')?.addEventListener('click', () => startCards(todayQueue(10)));
}

// ---------- Kartlar ----------
function startCards(ids, label = 'Bugünkü kartlar') {
  session = { ids: [...ids], i: 0, label, done: 0 };
  if (location.hash !== '#cards') location.hash = '#cards'; else render();
}

function viewCards() {
  if (!session) session = { ids: todayQueue(), i: 0, label: 'Bugünkü kartlar', done: 0 };
  const byId = Object.fromEntries(allWords().map(w => [w.id, w]));
  session.ids = session.ids.filter(id => byId[id]);
  if (!session.ids.length) {
    $view.innerHTML = `<h1>Bugünlük bitti</h1><p>Bugün çalışılacak kart kalmadı. Yarın tekrar zamanı gelen kelimeler hazır olacak.</p>
      <button class="primary" id="extra">Ekstra 10 kelime</button>`;
    session = null;
    document.getElementById('extra').addEventListener('click', () => startCards(todayQueue(10)));
    return;
  }
  if (session.i >= session.ids.length) {
    $view.innerHTML = `<h1>Tebrikler!</h1><p>${session.done} kart çalıştın.</p>
      <div class="row"><a class="btn" href="#home">Ana sayfa</a><a class="btn" href="#quiz">Test çöz</a></div>`;
    session = null;
    return;
  }
  const w = byId[session.ids[session.i]];
  const total = session.ids.length;
  if (!session.choice) session.choice = cardChoices(w, allWords());
  const { options, answer } = session.choice;
  const p = session.picked; // undefined: cevap yok, -1: Bilmiyorum
  const done = p !== undefined;
  $view.innerHTML = `
    <p class="meta">${esc(session.label)} · <span id="progress">${session.i} / ${total}</span></p>
    <div class="bar"><i style="width:${(session.i / total) * 100}%"></i></div>
    <div class="card">
      <div id="front">${esc(w.en)}</div>
      ${options.map((o, k) => `<button class="opt copt ${!done ? '' : k === answer ? 'right' : k === p ? 'wrong' : ''}" data-k="${k}" ${done ? 'disabled' : ''}><b>${LETTERS[k]})</b><span>${esc(o)}</span></button>`).join('')}
      ${done ? `
        <div id="exp">${p === answer ? '<b>Doğru!</b>' : `<b>Doğrusu:</b> ${esc(options[answer])}`}
        ${w.say ? `<p class="say">Okunuşu: ${esc(w.say)}</p>` : ''}
        ${w.tr !== options[answer] ? `<p class="full">${esc(w.tr)}</p>` : ''}
        ${w.ex ? `<p class="ex">${esc(w.ex)}</p>` : ''}
        ${w.syn?.length ? `<p class="syn"><b>Eş anlamlı:</b> ${esc(w.syn.join(', '))}</p>` : ''}</div>` : ''}
    </div>
    ${done ? `<button class="primary" id="next">Sonraki</button>` : `<button id="dunno" class="g-again wide">Bilmiyorum</button>`}`;
  $view.querySelectorAll('.copt').forEach(b => b.addEventListener('click', () => pickCard(w.id, Number(b.dataset.k))));
  document.getElementById('dunno')?.addEventListener('click', () => pickCard(w.id, -1));
  document.getElementById('next')?.addEventListener('click', () => {
    session.i++; session.choice = null; session.picked = undefined; render();
  });
}

// Şık seçilince kart hemen değerlendirilir: doğru = Bildim, yanlış/Bilmiyorum = Bilmedim.
function pickCard(id, k) {
  if (session.picked !== undefined) return;
  session.picked = k;
  const g = k === session.choice.answer ? 'good' : 'again';
  const t = localToday();
  const prev = S.cards[id];
  const isNew = !prev || prev.due == null;
  const card = schedule(prev || newCard(id), g, t);
  S.cards[id] = card;
  store.putCard(card);
  touchMeta(isNew);
  if (g === 'again') session.ids.push(id); // aynı oturumda tekrar gelsin
  session.done++;
  render();
}

// ---------- Test ----------
function startQuiz(type = 'hepsi', ids = null) {
  const pool = ids ? S.questions.filter(q => ids.includes(q.id)) : S.questions;
  const types = CHIPS.find(c => c[0] === type)?.[2] ?? null;
  const qs = pickQuestions(pool, S.answers, 10, types).map(q => shuffleQuestion(q).q);
  quiz = { type, ids, qs, i: 0, picked: null, right: 0 };
}

function viewQuiz() {
  if (!quiz) startQuiz();
  const head = quiz.ids ? `<p class="meta">Yanlışlarını tekrar çözüyorsun</p>` :
    `<div class="chips">${CHIPS.map(([k, n]) => `<button data-type="${k}" class="${quiz.type === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (!quiz.qs.length) {
    $view.innerHTML = head + `<p class="empty">Burada çözülecek soru yok.</p><a class="btn" href="#home">Ana sayfa</a>`;
  } else if (quiz.i >= quiz.qs.length) {
    $view.innerHTML = head + `<h1>${quiz.right} / ${quiz.qs.length}</h1><p>Test bitti.</p>
      <div class="row"><button id="again">Yeni test</button><a class="btn" href="#wrong">Yanlışlarım</a></div>`;
    document.getElementById('again').addEventListener('click', () => { startQuiz(quiz.type, quiz.ids); render(); });
  } else {
    const q = quiz.qs[quiz.i], p = quiz.picked;
    $view.innerHTML = head + `
      <p class="meta">${TYPE_NAMES[q.type] || ''} · Soru ${quiz.i + 1} / ${quiz.qs.length}</p>
      <div class="card">
        ${q.passage ? `<div class="passage">${esc(q.passage)}</div>` : ''}
        <p class="stem">${esc(q.stem)}</p>
        ${q.options.map((o, k) => `<button class="opt ${p == null ? '' : k === q.answer ? 'right' : k === p ? 'wrong' : ''}" data-k="${k}" ${p == null ? '' : 'disabled'}><b>${LETTERS[k]})</b><span>${esc(o)}</span></button>`).join('')}
        ${p == null ? '' : `<div id="exp">${p === q.answer ? '<b>Doğru!</b>' : `<b>Doğru cevap ${LETTERS[q.answer]}.</b>`}${q.exp ? `<p>${esc(q.exp)}</p>` : ''}</div>
          <button class="primary" id="next">${quiz.i + 1 < quiz.qs.length ? 'Sonraki' : 'Bitir'}</button>`}
      </div>`;
    $view.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => answer(Number(b.dataset.k))));
    document.getElementById('next')?.addEventListener('click', () => { quiz.i++; quiz.picked = null; render(); });
  }
  $view.querySelectorAll('[data-type]').forEach(b => b.addEventListener('click', () => { startQuiz(b.dataset.type); render(); }));
}

function answer(k) {
  if (quiz.picked != null) return;
  const q = quiz.qs[quiz.i];
  quiz.picked = k;
  const correct = k === q.answer;
  if (correct) quiz.right++;
  const a = { qid: q.id, correct, date: localToday(), t: Date.now() };
  S.answers.push(a);
  store.addAnswer(a);
  touchMeta(false);
  render();
}

// ---------- Yanlışlar ----------
function viewWrong() {
  const qids = new Set(S.questions.map(q => q.id));
  const wq = wrongIds(S.answers).filter(id => qids.has(id));
  const byId = Object.fromEntries(allWords().map(w => [w.id, w]));
  const ww = Object.values(S.cards).filter(c => c.lapses > 0 && byId[c.id]).sort((a, b) => b.lapses - a.lapses);
  $view.innerHTML = `<h1>Yanlışlarım</h1>
    <h2>Sorular (${wq.length})</h2>
    ${wq.length ? `<button class="primary" id="redo">Tekrar çöz</button>` : `<p class="empty">Yanlış yaptığın soru yok.</p>`}
    <h2>Zorlandığın kelimeler (${ww.length})</h2>
    ${ww.length ? `<button class="primary" id="rewords">Tekrar et</button>
      <ul class="list">${ww.map(c => `<li><span><b>${esc(byId[c.id].en)}</b> <small>${esc(byId[c.id].tr)}</small></span><small>${c.lapses}×</small></li>`).join('')}</ul>`
      : `<p class="empty">"Bilmedim" dediğin kelime yok.</p>`}`;
  document.getElementById('redo')?.addEventListener('click', () => { startQuiz(null, wq); location.hash = '#quiz'; });
  document.getElementById('rewords')?.addEventListener('click', () => startCards(ww.map(c => c.id), 'Zorlandığın kelimeler'));
}

// ---------- İstatistik ----------
function viewStats() {
  const acc = accuracyByType(S.questions, S.answers);
  const learned = myCards().filter(c => c.reps >= 2).length;
  const seen = myCards().length;
  $view.innerHTML = `<h1>İstatistik</h1>
    <div class="big">
      <div><b>${learned}</b>öğrenilen kelime</div>
      <div><b>${seen}</b>görülen kelime</div>
      <div><b id="total-answers">${S.answers.length}</b>cevaplanan soru</div>
    </div>
    <h2>Soru tipine göre başarı</h2>
    ${Object.keys(TYPE_NAMES).map(t => {
      const a = acc[t]; const pct = a ? Math.round((a.right / a.total) * 100) : 0;
      return `<div class="stat"><span>${TYPE_NAMES[t]}</span><div class="bar"><i style="width:${pct}%"></i></div><span>${a ? `%${pct}` : '—'}</span></div>`;
    }).join('')}
    <p class="meta">Seri: ${S.meta.streak} gün · Toplam ${S.words.length + S.userWords.length} kelime, ${S.questions.length} soru</p>`;
}

// ---------- Kelime ekle ----------
function viewAdd() {
  $view.innerHTML = `<h1>Kelime ekle</h1>
    <form id="addf" class="card">
      <label for="f-en">Kelime (İngilizce)</label><input id="f-en" required autocomplete="off">
      <label for="f-tr">Türkçe anlamı</label><input id="f-tr" required autocomplete="off">
      <label for="f-ex">Örnek cümle (isteğe bağlı)</label><input id="f-ex" autocomplete="off">
      <label for="f-syn">Eş anlamlılar (virgülle, isteğe bağlı)</label><input id="f-syn" autocomplete="off">
      <p></p><button class="primary" type="submit">Kaydet</button>
    </form>
    <h2>Eklediklerim (${S.userWords.length})</h2>
    ${S.userWords.length ? `<ul class="list">${S.userWords.map(w => `<li><span><b>${esc(w.en)}</b> <small>${esc(w.tr)}</small></span><button data-del="${esc(w.id)}">Sil</button></li>`).join('')}</ul>` : `<p class="empty">Henüz kelime eklemedin.</p>`}`;
  document.getElementById('addf').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    if (!v('f-en') || !v('f-tr')) return;
    const w = { id: 'u-' + Date.now(), en: v('f-en'), tr: v('f-tr'), user: true };
    if (v('f-ex')) w.ex = v('f-ex');
    const syn = v('f-syn').split(',').map(s => s.trim()).filter(Boolean);
    if (syn.length) w.syn = syn;
    S.userWords = [...S.userWords, w];
    store.putUserWord(w);
    session = null;
    note('Kaydedildi: ' + w.en);
    render();
  });
  $view.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    S.userWords = S.userWords.filter(w => w.id !== b.dataset.del);
    store.deleteUserWord(b.dataset.del);
    render();
  }));
}

// ---------- Yönlendirme ----------
const VIEWS = { home: viewHome, cards: viewCards, quiz: viewQuiz, wrong: viewWrong, stats: viewStats, add: viewAdd };
function render() {
  if (!S) return; // içerik daha yüklenmedi; boot bitince çizilir
  const name = location.hash.slice(1);
  const v = VIEWS[name] ? name : 'home';
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + v));
  VIEWS[v]();
}
let lastView = null;
addEventListener('hashchange', () => {
  const v = location.hash.slice(1);
  if (v === 'cards' && lastView !== 'cards' && session && session.i >= session.ids.length) session = null;
  lastView = v;
  render();
  scrollTo(0, 0);
});

async function boot() {
  const [words, questions, st] = await Promise.all([
    fetch('data/words.json').then(r => r.json()),
    fetch('data/questions.json').then(r => r.json()),
    store.load(),
  ]);
  // Kelimeler alfabetik yazıldı; yeni kelimeler her cihazda aynı karışık sırayla gelsin.
  const rng = mulberry32(2026);
  for (let i = words.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [words[i], words[j]] = [words[j], words[i]]; }
  S = { words, questions, cards: st.cards, answers: st.answers, meta: st.meta, userWords: st.userWords };
  lastView = location.hash.slice(1);
  render();
  if (st.source === 'memory') note('Bu tarayıcı ilerlemeyi kaydetmiyor');
}
// Uygulama kendi adresinde açıldığında (Claude dışında): çevrimdışı çalışma ve kalıcı kayıt.
if ('serviceWorker' in navigator && window.top === window && !window.claude) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}

boot().catch(err => {
  $view.innerHTML = `<p>Uygulama açılamadı. Sayfayı yenilemeyi dene.</p>`;
  console.error(err);
});
