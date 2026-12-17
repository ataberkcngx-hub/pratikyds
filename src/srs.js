// SM-2 benzeri aralıklı tekrar zamanlayıcısı. Tarihler yerel 'YYYY-MM-DD'.
const pad = n => String(n).padStart(2, '0');

export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export function newCard(id) {
  return { id, reps: 0, interval: 0, ease: 2.5, due: null, lapses: 0, last: null };
}

const round2 = x => Math.round(x * 100) / 100;

export function schedule(card, grade, today) {
  const c = { ...card, last: today };
  if (grade === 'again') {
    c.reps = 0; c.interval = 0; c.lapses += 1;
    c.ease = Math.max(1.3, round2(c.ease - 0.2));
    c.due = today;
    return c;
  }
  if (grade === 'hard') {
    c.interval = Math.max(1, Math.round(c.interval * 1.2));
    c.ease = Math.max(1.3, round2(c.ease - 0.15));
  } else {
    c.interval = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.round(c.interval * c.ease);
  }
  c.reps += 1;
  c.due = addDays(today, c.interval);
  return c;
}
