export type Period = 'day' | 'week' | 'month';
export function periodStart(period: Period) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (period === 'week') d.setDate(d.getDate() - 6);
  if (period === 'month') d.setDate(d.getDate() - 29);
  return d.getTime();
}
export function formatDuration(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60),
    r = m % 60;
  return r ? `${h} ч ${r} мин` : `${h} ч`;
}
export function periodTitle(p: Period) {
  return p === 'day' ? 'Сегодня' : p === 'week' ? '7 дней' : '30 дней';
}

// Skip the unfinished day and compare two equally long blocks.
export function completedWindows<T>(days: T[]) {
  const size = Math.floor((days.length - 1) / 2);
  if (size < 1) return null;
  return {
    previous: days.slice(-2 * size - 1, -size - 1),
    current: days.slice(-size - 1, -1),
    size,
  };
}
