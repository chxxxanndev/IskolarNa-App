// Scholarship deadlines. The admin sets one closing date per scholarship (yyyy-mm-dd) and everything
// the student sees (open / closing soon / closed, days left, the Apply button) is worked out from it
// here, at the moment a screen is drawn, so a scholarship closes by itself when its date passes.
//
// "Today" is the date in the Philippines (UTC+8) so deadlines flip at midnight Philippine time,
// the same rule the chatbot's server uses. A scholarship stays open through its whole closing day.

export type DeadlineStatus = 'open' | 'closing' | 'urgent' | 'today' | 'closed' | 'none';

export type DeadlineInfo = {
  status: DeadlineStatus;
  /** Whole days until the closing date. 0 = closes today, negative = already closed, null = no date. */
  daysLeft: number | null;
  /** true while students can still apply */
  isOpen: boolean;
  /** Short badge text: "12d left", "Closes today", "Closed" */
  short: string;
  /** Sentence form: "12 days left", "Closes today", "Closed 3 days ago" */
  long: string;
  /** "Dec 31, 2026", or '' when there is no date */
  dateLabel: string;
  /** "Thu, Dec 31, 2026", or '' when there is no date */
  fullDateLabel: string;
};

/** Closing soon = this many days or fewer (still open). */
export const CLOSING_SOON_DAYS = 14;
export const URGENT_DAYS = 7;

const PH_OFFSET_MS = 8 * 3600_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Today in the Philippines as yyyy-mm-dd. */
export const todayPH = (now: number = Date.now()) => new Date(now + PH_OFFSET_MS).toISOString().slice(0, 10);

/** Parses yyyy-mm-dd into numbers, or null when it is not a real calendar date (e.g. 2026-02-31). */
export function parseYmd(value: string | null | undefined): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value ?? '').trim());
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  const real = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return real ? { y, m, d } : null;
}

export const toYmd = (y: number, m: number, d: number) =>
  `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const dayNumber = (p: { y: number; m: number; d: number }) => Math.round(Date.UTC(p.y, p.m - 1, p.d) / 86_400_000);

/** Adds days to a yyyy-mm-dd date. */
export function addDays(ymd: string, days: number): string {
  const p = parseYmd(ymd);
  if (!p) return ymd;
  return new Date(Date.UTC(p.y, p.m - 1, p.d + days)).toISOString().slice(0, 10);
}

/** Adds calendar months, keeping the day when it exists (Jan 31 + 1 month = Feb 28). */
export function addMonths(ymd: string, months: number): string {
  const p = parseYmd(ymd);
  if (!p) return ymd;
  const first = new Date(Date.UTC(p.y, p.m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return toYmd(first.getUTCFullYear(), first.getUTCMonth() + 1, Math.min(p.d, lastDay));
}

export const formatDate = (ymd: string | null | undefined) => {
  const p = parseYmd(ymd);
  return p ? `${MONTHS[p.m - 1]} ${p.d}, ${p.y}` : '';
};

export const formatFullDate = (ymd: string | null | undefined) => {
  const p = parseYmd(ymd);
  if (!p) return '';
  return `${WEEKDAYS[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()]}, ${MONTHS[p.m - 1]} ${p.d}, ${p.y}`;
};

export function deadlineInfo(deadline: string | null | undefined, today: string = todayPH()): DeadlineInfo {
  const end = parseYmd(deadline);
  const now = parseYmd(today);
  if (!end || !now) {
    return { status: 'none', daysLeft: null, isOpen: true, short: 'Open', long: 'No closing date set', dateLabel: '', fullDateLabel: '' };
  }
  const daysLeft = dayNumber(end) - dayNumber(now);
  const dateLabel = formatDate(deadline);
  const fullDateLabel = formatFullDate(deadline);

  if (daysLeft < 0) {
    const ago = -daysLeft;
    return {
      status: 'closed',
      daysLeft,
      isOpen: false,
      short: 'Closed',
      long: ago === 1 ? 'Closed yesterday' : `Closed ${ago} days ago`,
      dateLabel,
      fullDateLabel,
    };
  }
  if (daysLeft === 0) {
    return { status: 'today', daysLeft, isOpen: true, short: 'Closes today', long: 'Closes today', dateLabel, fullDateLabel };
  }
  const status: DeadlineStatus = daysLeft <= URGENT_DAYS ? 'urgent' : daysLeft <= CLOSING_SOON_DAYS ? 'closing' : 'open';
  return {
    status,
    daysLeft,
    isOpen: true,
    short: `${daysLeft}d left`,
    long: daysLeft === 1 ? '1 day left' : `${daysLeft} days left`,
    dateLabel,
    fullDateLabel,
  };
}

/** Open scholarships first (closing soonest first, no-date ones last), then closed ones (most recently closed first). */
export function sortByDeadline<T extends { deadline?: string | null }>(list: T[], today: string = todayPH()): T[] {
  const rank = (s: T) => {
    const info = deadlineInfo(s.deadline, today);
    if (info.status === 'none') return { group: 1, key: 0 };
    if (!info.isOpen) return { group: 2, key: -(info.daysLeft ?? 0) };
    return { group: 0, key: info.daysLeft ?? 0 };
  };
  return [...list].sort((a, b) => {
    const [ra, rb] = [rank(a), rank(b)];
    return ra.group - rb.group || ra.key - rb.key;
  });
}

export const isScholarshipOpen = (s: { deadline?: string | null }, today: string = todayPH()) =>
  deadlineInfo(s.deadline, today).isOpen;
