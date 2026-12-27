import type { Entry, Ledger, Minor } from '@splitrek/core';

import { localToday, shiftDate } from '@/features/entry/dates';

function formatDay(date: string, options: Intl.DateTimeFormatOptions): string {
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return date;
  return day.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC', ...options });
}

const yearOf = (date: string) => date.slice(0, 4);

export function dayLabel(date: string): string {
  const today = localToday();
  if (date === today) return 'Today';
  if (date === shiftDate(today, -1)) return 'Yesterday';
  return formatDay(date, { weekday: 'short', year: yearOf(date) === yearOf(today) ? undefined : 'numeric' });
}

export function dateRange(dates: string[]): string | undefined {
  const sorted = [...dates].sort();
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) return undefined;
  const end = formatDay(last, { year: 'numeric' });
  if (first === last) return end;
  return `${formatDay(first, { year: yearOf(first) === yearOf(last) ? undefined : 'numeric' })} – ${end}`;
}

export interface Day {
  date: string;
  entries: Entry[];
  /** Missing when nothing counted was spent that day, for example only a transfer. */
  spent?: Minor;
}

/** Newest day first; `entries` must be in date order. */
export function groupByDay(entries: Entry[], shares: Ledger['shares']): Day[] {
  const days = new Map<string, Day>();
  for (const entry of [...entries].reverse()) {
    const day = days.get(entry.date) ?? { date: entry.date, entries: [] };
    days.set(entry.date, day);
    day.entries.push(entry);
    const entryShares = shares[entry.id];
    if (!entryShares || (entry.kind !== 'expense' && entry.kind !== 'refund')) continue;
    day.spent = entryShares.reduce((sum, share) => sum + share.received, day.spent ?? 0);
  }
  return [...days.values()];
}
