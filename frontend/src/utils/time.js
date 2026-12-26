const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "just now", "5m", "3h", "2d", then a date such as "4 Dec". */
export function timeAgo(date) {
  const then = new Date(date);
  const seconds = (Date.now() - then) / 1000;
  if (seconds < MINUTE) return 'just now';
  if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)}m`;
  if (seconds < DAY) return `${Math.floor(seconds / HOUR)}h`;
  if (seconds < 7 * DAY) return `${Math.floor(seconds / DAY)}d`;
  const sameYear = then.getFullYear() === new Date().getFullYear();
  return then.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(!sameYear && { year: 'numeric' }),
  });
}

export const fullDate = (date) =>
  new Date(date).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
