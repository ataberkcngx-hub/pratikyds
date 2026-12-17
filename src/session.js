// Günlük çalışma listesi ve seri hesabı.
import { addDays } from './srs.js';

const pad = n => String(n).padStart(2, '0');

export function localToday(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function buildQueue(words, cards, today, newLimit = 20, newDoneToday = 0) {
  const due = [], fresh = [];
  for (const w of words) {
    const c = cards[w.id];
    if (!c || c.due == null) fresh.push(w.id);
    else if (c.due <= today) due.push(c);
  }
  due.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  const room = Math.max(0, newLimit - newDoneToday);
  return [...due.map(c => c.id), ...fresh.slice(0, room)];
}

export function updateStreak(meta, today) {
  if (meta.lastStudy === today) return meta;
  const streak = meta.lastStudy && addDays(meta.lastStudy, 1) === today ? meta.streak + 1 : 1;
  return { ...meta, streak, lastStudy: today };
}

// "Ekstra" her basışta bugünkü yeni kelime sayısının üstüne eklenir.
export function newLimitFor(newDoneToday, base = 20, extra = 0) {
  return Math.max(base, newDoneToday) + extra;
}
