// Tarih, hedef, streak ve net hesapları. Arayüzden bağımsız saf fonksiyonlar.

export const MIN_GOAL_HOURS = 2;

const pad = (n) => String(n).padStart(2, '0');

export function dateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const todayStr = () => dateStr(new Date());

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

// Haftanın pazartesisi
export function weekStart(s) {
  const d = parseDate(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dateStr(d);
}

export function monthsBetween(a, b) {
  const A = parseDate(a), B = parseDate(b);
  let m = (B.getFullYear() - A.getFullYear()) * 12 + (B.getMonth() - A.getMonth());
  if (B.getDate() < A.getDate()) m--;
  return Math.max(0, m);
}

export function shortDate(s) {
  const d = parseDate(s);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const dayName = (s) => DAY_NAMES[parseDate(s).getDay()];

export function fmtMinutes(min) {
  min = Math.round(min || 0);
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m} dk`;
  return m ? `${h} sa ${m} dk` : `${h} sa`;
}

/* ---------- Günlük hedef ----------
   goalHistory: [{ from: 'YYYY-MM-DD', start: saat, step: aylık artış, max: saat }]
   Ayar değişince yeni kayıt eklenir; böylece geçmiş günler eski hedefle değerlendirilir
   ve hedefi değiştirmek eski streak'i bozmaz. */
export function goalEntryFor(profile, date) {
  const hist = [...(profile.goalHistory || [])].sort((a, b) => a.from.localeCompare(b.from));
  if (!hist.length) return { from: date, start: MIN_GOAL_HOURS, step: 0, max: MIN_GOAL_HOURS };
  let entry = hist[0];
  for (const h of hist) if (h.from <= date) entry = h;
  return entry;
}

export function goalHoursFor(profile, date) {
  const e = goalEntryFor(profile, date);
  const start = Math.max(MIN_GOAL_HOURS, +e.start || MIN_GOAL_HOURS);
  const max = Math.max(start, +e.max || start);
  const step = Math.max(0, +e.step || 0);
  const months = e.from <= date ? monthsBetween(e.from, date) : 0;
  return Math.min(max, start + step * months);
}

/* ---------- Streak ---------- */
export function minutesByDay(logs, uid) {
  const m = {};
  for (const l of logs) if (l.uid === uid) m[l.date] = (m[l.date] || 0) + (+l.minutes || 0);
  return m;
}

// 'met' | 'frozen' | 'missed' | 'before' (hesap açılmadan önceki günler)
export function dayStatus(profile, mins, date) {
  if (profile.createdAt && date < profile.createdAt) return 'before';
  if ((mins[date] || 0) >= goalHoursFor(profile, date) * 60) return 'met';
  if ((profile.freezes || []).includes(date)) return 'frozen';
  return 'missed';
}

export function jointStatus(a, b) {
  if (a === 'before' || b === 'before') return 'before';
  if (a === 'missed' || b === 'missed') return 'missed';
  if (a === 'met' && b === 'met') return 'met';
  return 'frozen';
}

// Bugün henüz bitmediği için, bugün tutulmadıysa seri dünden itibaren sayılır.
// Dondurulan gün seriyi bozmaz ama seriye de eklenmez.
export function streak(statusFn, today) {
  let d = today;
  if (statusFn(d) !== 'met' && statusFn(d) !== 'frozen') d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 4000; i++) {
    const s = statusFn(d);
    if (s === 'met') n++;
    else if (s !== 'frozen') break;
    d = addDays(d, -1);
  }
  return n;
}

// Haftada 1 dondurma hakkı; sadece bugün ya da dün, ve hedef tutulmamışsa.
export function canFreeze(profile, mins, date, today) {
  if (date !== today && date !== addDays(today, -1)) return false;
  if (dayStatus(profile, mins, date) !== 'missed') return false;
  const ws = weekStart(date);
  return !(profile.freezes || []).some((f) => weekStart(f) === ws);
}

export function freezeUsedThisWeek(profile, today) {
  const ws = weekStart(today);
  return (profile.freezes || []).some((f) => weekStart(f) === ws);
}

/* ---------- Net ---------- */
export const net = (d, y) => (+d || 0) - (+y || 0) / 4;
export const fmtNet = (n) => (Math.round(n * 100) / 100).toLocaleString('tr-TR');

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAY_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const longDate = (s) => { const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAY_FULL[d.getDay()]}`; };
export const dayMonth = (s) => { const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const dayNum = (s) => parseDate(s).getDate();

export function fmtClock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
}
