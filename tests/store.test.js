import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';

function fakeLs() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
}
function fakeDb({ failWrites = false, hang = false } = {}) {
  const docs = new Map();
  const snap = (id, v) => ({ id, exists: v !== undefined, data: () => v, metadata: { fromCache: false } });
  const ref = path => ({
    get: async () => snap(path.split('/').pop(), docs.get(path)),
    set: async v => { if (failWrites) throw { code: 'unavailable' }; docs.set(path, structuredClone(v)); },
    delete: async () => { docs.delete(path); },
  });
  return {
    docs,
    doc: ref,
    collection: base => ({
      doc: id => ref(base + '/' + id),
      get: () => hang ? new Promise(() => {}) : Promise.resolve({
        docs: [...docs].filter(([p]) => p.startsWith(base + '/')).map(([p, v]) => snap(p.slice(base.length + 1), v)),
      }),
    }),
  };
}
const card = (id, last) => ({ id, reps: 1, interval: 1, ease: 2.5, due: '2026-12-18', lapses: 0, last });
const flush = () => new Promise(r => setTimeout(r, 5));

test('db null → source local, empty state', async () => {
  const s = createStore({ getDb: async () => null, ls: fakeLs() });
  const st = await s.load();
  assert.equal(st.source, 'local');
  assert.deepEqual(st.cards, {}); assert.deepEqual(st.answers, []);
  assert.equal(st.meta.streak, 0);
});
test('no localStorage and no db → memory', async () => {
  const s = createStore({ getDb: async () => null, ls: null });
  assert.equal((await s.load()).source, 'memory');
});
test('local data survives a new store instance', async () => {
  const ls = fakeLs();
  const s = createStore({ getDb: async () => null, ls });
  await s.load(); s.putCard(card('w001', '2026-12-17'));
  s.addAnswer({ qid: 'q001', correct: true, date: '2026-12-17', t: 1 });
  const st = await createStore({ getDb: async () => null, ls }).load();
  assert.equal(st.cards.w001.reps, 1); assert.equal(st.answers.length, 1);
});
test('hanging db read falls back to local after timeout and never writes db', async () => {
  const db = fakeDb({ hang: true });
  const s = createStore({ getDb: async () => ({ db, uid: 'u1' }), ls: fakeLs(), timeoutMs: 20 });
  assert.equal((await s.load()).source, 'local');
  s.putCard(card('w001', '2026-12-17')); await flush();
  assert.equal(db.docs.size, 0);
});
test('db write failure still keeps local copy', async () => {
  const ls = fakeLs(); const db = fakeDb({ failWrites: true });
  const s = createStore({ getDb: async () => ({ db, uid: 'u1' }), ls });
  await s.load(); s.putCard(card('w001', '2026-12-17')); await flush();
  assert.ok(ls.getItem('yds1:cards').includes('w001'));
});
test('writes reach db under the private user collection', async () => {
  const db = fakeDb();
  const s = createStore({ getDb: async () => ({ db, uid: 'u1' }), ls: fakeLs() });
  await s.load();
  s.putCard(card('w001', '2026-12-17'));
  s.addAnswer({ qid: 'q001', correct: false, date: '2026-12-17', t: 5 });
  s.putUserWord({ id: 'u-1', en: 'x', tr: 'y', user: true });
  await flush();
  assert.equal(db.docs.get('data/users/u1/c-w001').reps, 1);
  assert.equal(db.docs.get('data/users/u1/ans-2026-12-17').list.length, 1);
  assert.ok(db.docs.has('data/users/u1/uw-u-1'));
  s.deleteUserWord('u-1'); await flush();
  assert.ok(!db.docs.has('data/users/u1/uw-u-1'));
});
test('load merges: newer card wins, answers union, db-only data appears', async () => {
  const ls = fakeLs(); const db = fakeDb();
  ls.setItem('yds1:cards', JSON.stringify({ w001: card('w001', '2026-12-17'), w002: card('w002', '2026-12-10') }));
  ls.setItem('yds1:answers', JSON.stringify([{ qid: 'q001', correct: true, date: '2026-12-17', t: 1 }]));
  db.docs.set('data/users/u1/c-w002', { ...card('w002', '2026-12-15'), reps: 4 });
  db.docs.set('data/users/u1/c-w001', { ...card('w001', '2026-12-01'), reps: 9 });
  db.docs.set('data/users/u1/ans-2026-12-16', { date: '2026-12-16', list: [{ qid: 'q002', correct: false, date: '2026-12-16', t: 0 }] });
  const st = await createStore({ getDb: async () => ({ db, uid: 'u1' }), ls }).load();
  assert.equal(st.source, 'db');
  assert.equal(st.cards.w001.reps, 1);
  assert.equal(st.cards.w002.reps, 4);
  assert.equal(st.answers.length, 2);
});
test('day doc keeps every answer of that day', async () => {
  const db = fakeDb();
  const s = createStore({ getDb: async () => ({ db, uid: 'u1' }), ls: fakeLs() });
  await s.load();
  s.addAnswer({ qid: 'q001', correct: true, date: '2026-12-17', t: 1 });
  s.addAnswer({ qid: 'q002', correct: true, date: '2026-12-17', t: 2 });
  await flush();
  assert.equal(db.docs.get('data/users/u1/ans-2026-12-17').list.length, 2);
});

test('a user word deleted while db was unreachable does not come back', async () => {
  const ls = fakeLs(); const db = fakeDb();
  db.docs.set('data/users/u1/uw-u-1', { id: 'u-1', en: 'x', tr: 'y', user: true });
  const offline = createStore({ getDb: async () => null, ls });
  await offline.load();
  offline.putUserWord({ id: 'u-1', en: 'x', tr: 'y', user: true });
  offline.deleteUserWord('u-1');
  const online = createStore({ getDb: async () => ({ db, uid: 'u1' }), ls });
  const st = await online.load(); await flush();
  assert.deepEqual(st.userWords, []);
  assert.ok(!db.docs.has('data/users/u1/uw-u-1'), 'remote copy removed');
});
