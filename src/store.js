// İlerleme kaydı: önce cihaz (localStorage), mümkünse Claude hesabı (db).
const K = { cards: 'yds1:cards', answers: 'yds1:answers', meta: 'yds1:meta', userWords: 'yds1:userWords', deleted: 'yds1:deletedUserWords' };
const emptyMeta = () => ({ streak: 0, lastStudy: null, newDone: { date: null, count: 0 } });

function readLs(ls, key, fallback) {
  try { const v = ls?.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function writeLs(ls, key, value) {
  try { ls?.setItem(key, JSON.stringify(value)); } catch { /* depolama dolu ya da kapalı */ }
}
function withTimeout(p, ms) {
  let timer;
  const t = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), ms); });
  return Promise.race([p, t]).finally(() => clearTimeout(timer));
}
const answerKey = a => `${a.t}|${a.qid}`;

export function createStore({ getDb, ls, timeoutMs = 10000 }) {
  let state = null;
  let remote = null; // { db, uid } yalnızca okuma başarılıysa
  const chains = new Map();

  function remoteWrite(id, fn) {
    if (!remote) return;
    const ref = remote.db.collection('data/users/' + remote.uid).doc(id);
    const prev = chains.get(id) || Promise.resolve();
    const next = prev.then(() => fn(ref)).catch(() => {});
    chains.set(id, next);
  }

  async function loadRemote() {
    const r = await getDb();
    if (!r || !r.db || !r.uid) return null;
    const snap = await r.db.collection('data/users/' + r.uid).get();
    return { r, docs: snap.docs.filter(d => d.exists).map(d => [d.id, d.data()]) };
  }

  async function load() {
    let ok = true;
    try { if (!ls) ok = false; else ls.getItem('yds1:probe'); } catch { ok = false; }
    const local = {
      cards: readLs(ls, K.cards, {}),
      answers: readLs(ls, K.answers, []),
      meta: readLs(ls, K.meta, emptyMeta()),
      userWords: readLs(ls, K.userWords, []),
      deleted: readLs(ls, K.deleted, []),
    };
    let source = ok ? 'local' : 'memory';
    const pendingDeletes = [];
    try {
      const got = await withTimeout(loadRemote(), timeoutMs);
      if (got) {
        remote = got.r; source = 'db';
        const seen = new Set(local.answers.map(answerKey));
        const uw = new Map(local.userWords.map(w => [w.id, w]));
        for (const [id, v] of got.docs) {
          if (id.startsWith('c-')) {
            const cur = local.cards[v.id];
            if (!cur || (v.last || '') > (cur.last || '')) local.cards[v.id] = { ...v };
          } else if (id.startsWith('ans-')) {
            for (const a of v.list || []) if (!seen.has(answerKey(a))) { seen.add(answerKey(a)); local.answers.push({ ...a }); }
          } else if (id.startsWith('uw-')) {
            if (local.deleted.includes(v.id)) pendingDeletes.push(v.id);
            else if (!uw.has(v.id)) uw.set(v.id, { ...v });
          } else if (id === 'meta') {
            if ((v.lastStudy || '') > (local.meta.lastStudy || '')) local.meta = structuredClone(v);
          }
        }
        local.userWords = [...uw.values()];
        local.answers.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        for (const k of Object.keys(K)) writeLs(ls, K[k], local[k]);
        for (const wid of pendingDeletes) remoteWrite('uw-' + wid, ref => ref.delete());
      }
    } catch { remote = null; }
    state = local;
    return { ...structuredClone(state), source };
  }

  function putCard(card) {
    state.cards[card.id] = card;
    writeLs(ls, K.cards, state.cards);
    remoteWrite('c-' + card.id, ref => ref.set(card));
  }
  function addAnswer(a) {
    state.answers.push(a);
    writeLs(ls, K.answers, state.answers);
    remoteWrite('ans-' + a.date, ref => ref.set({ date: a.date, list: state.answers.filter(x => x.date === a.date) }));
  }
  function putMeta(meta) {
    state.meta = meta;
    writeLs(ls, K.meta, meta);
    remoteWrite('meta', ref => ref.set(meta));
  }
  function putUserWord(w) {
    if (state.deleted.includes(w.id)) { state.deleted = state.deleted.filter(x => x !== w.id); writeLs(ls, K.deleted, state.deleted); }
    state.userWords = [...state.userWords.filter(x => x.id !== w.id), w];
    writeLs(ls, K.userWords, state.userWords);
    remoteWrite('uw-' + w.id, ref => ref.set(w));
  }
  function deleteUserWord(id) {
    state.userWords = state.userWords.filter(x => x.id !== id);
    writeLs(ls, K.userWords, state.userWords);
    state.deleted = [...state.deleted.filter(x => x !== id), id];
    writeLs(ls, K.deleted, state.deleted);
    remoteWrite('uw-' + id, ref => ref.delete());
  }
  return { load, putCard, addAnswer, putMeta, putUserWord, deleteUserWord };
}
