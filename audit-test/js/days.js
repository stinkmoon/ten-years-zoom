// Dates, labels and addresses of the two series made day by day. Every picture has an address of its own: its date, and on a day with
// more than one picture also a letter, a for the first. #check-ins-2014-06-30 without a letter opens the first of the three.
import { daily } from './data.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = d => { const [y, m, n] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${n}, ${y}`; };
export const monthName = m => MONTHS[m - 1];
export const isDaily = slug => slug in daily;

// The time, only on days with more than one picture. The date in front of it then carries an asterisk.
export const clock = (s, i) => { const [h, m] = (s.times[i] || '').split(':'); return m ? `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}` : ''; };
export const starred = (s, i) => longDate(s.dates[i]) + (s.times[i] ? '*' : '');
export const dayLabel = (s, i) => [starred(s, i), clock(s, i)].filter(Boolean).join(' ');
export const MANY = '* More than one picture that day.';
const first = (s, i) => s.dates.indexOf(s.dates[i]);
export const spoken = (s, i) => dayLabel(s, i) + (s.times[i] ? `, picture ${i - first(s, i) + 1} of ${s.dates.lastIndexOf(s.dates[i]) - first(s, i) + 1} that day` : '');

export const gridOf = slug => `#${slug}-grid`;                     // the gallery, all of it; the name alone is the day by day view
export const dayAddress = (s, i) => `#${s.slug}-${s.dates[i]}${s.times[i] ? String.fromCharCode(97 + i - first(s, i)) : ''}`;

const stamp = d => Date.UTC(...d.split('-').map((v, k) => k === 1 ? v - 1 : +v));
// The picture on that date (part: a letter, for a day with several), or the closest one if he was not there. here: the picture in hand now; if it is from that day, it stays.
export function findDay(s, d, part = '', here = -1) {
  if (s.dates[here] === d && !part) return here;
  const at = s.dates.indexOf(d); if (at >= 0) return Math.min(s.dates.lastIndexOf(d), at + (part ? part.charCodeAt(0) - 97 : 0));
  const t = stamp(d); if (Number.isNaN(t)) return -1;
  let best = 0; s.dates.forEach((x, i) => { if (Math.abs(stamp(x) - t) < Math.abs(stamp(s.dates[best]) - t)) best = i; });
  return best;
}
