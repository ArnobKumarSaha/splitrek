import type { Ledger } from './ledger.ts';
import type { Entry, Id, Minor, Person } from './types.ts';
import { entryPeople } from './validate.ts';

/** Empty or missing fields match everything. Within one field any value may match; all fields must match. */
export interface EntryFilter {
  /** Every word must appear in the title, note, category or a name. */
  text?: string;
  people?: Id[];
  categories?: string[];
  kinds?: Entry['kind'][];
  /** YYYY-MM-DD, both days included. */
  from?: string;
  to?: string;
}

// Only Latin accents are dropped: in scripts such as Bengali, the marks are vowels.
const searchable = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function filterEntries(entries: Entry[], people: Person[], filter: EntryFilter): Entry[] {
  const names = new Map(people.map((person) => [person.id, person.name]));
  const words = searchable(filter.text ?? '').split(/\s+/).filter(Boolean);
  const allows = <T>(wanted: T[] | undefined, values: T[]) =>
    !wanted?.length || values.some((value) => wanted.includes(value));

  return entries.filter((entry) => {
    const involved = entryPeople(entry);
    if (!allows(filter.people, involved)) return false;
    if (!allows(filter.categories, entry.category ? [entry.category] : [])) return false;
    if (!allows(filter.kinds, [entry.kind])) return false;
    if ((filter.from && entry.date < filter.from) || (filter.to && entry.date > filter.to)) return false;
    const text = searchable(
      [entry.title, entry.note, entry.category, ...involved.map((id) => names.get(id))].filter(Boolean).join('\n'),
    );
    return words.every((word) => text.includes(word));
  });
}

/** What these entries add to `ledger.totalSpent`. Uncounted entries have no shares and add nothing. */
export function spentOn(entries: Entry[], shares: Ledger['shares']): Minor {
  return entries
    .filter((entry) => entry.kind === 'expense' || entry.kind === 'refund')
    .flatMap((entry) => shares[entry.id] ?? [])
    .reduce((sum, share) => sum + share.received, 0);
}
