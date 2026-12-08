const DAY_MS = 24 * 60 * 60 * 1000;

export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    !isNaN(dt.getTime()) &&
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function toInputDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseISO, days) {
  const safeBase = isValidISODate(baseISO) ? baseISO : toInputDate(new Date());
  const [y, m, d] = safeBase.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + (Number(days) || 0));
  if (isNaN(dt.getTime())) return toInputDate(new Date());
  return dt.toISOString().split('T')[0];
}

export function daysBetween(start, end) {
  const a = new Date(start);
  const b = new Date(end);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return 1;
  const utcA = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const utcB = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.max(Math.round((utcB - utcA) / DAY_MS), 1);
}

export function daysFromToday(dateStr) {
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return 0;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUTC = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  return Math.round((targetUTC - today) / DAY_MS);
}

export function countWeekendDays(start, end) {
  const days = daysBetween(start, end);
  const d = new Date(start);
  if (isNaN(d.getTime())) return 0;
  const first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  let count = 0;
  for (let i = 0; i < days; i += 1) {
    const day = new Date(first + i * DAY_MS).getUTCDay();
    if (day === 0 || day === 6) count += 1;
  }
  return count;
}

export function formatShortDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr || '');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
