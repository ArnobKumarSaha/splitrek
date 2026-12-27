import { computeLedger, entryPeople } from '@splitrek/core';
import type { DeletedEntry, Entry, Id, Person, Trip } from '@splitrek/core';

import { problemText } from '@/features/trip/entryText';
import { nameError } from '@/features/trip/names';
import { commit, versionOf } from '@/store/tripStore';

export const listNames = (people: Person[]) => {
  const names = people.map((person) => person.name);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');
};

interface Current {
  trip: Trip;
  people: Person[];
  entries: Entry[];
  removed: Person[];
}

export interface RestorePlan {
  /** Why it cannot be restored now. */
  blocked?: string;
  /** Removed people who must come back with the entry. */
  returning: Person[];
  /** What would still keep the entry out of the totals. */
  problems: string[];
}

export function planRestore({ entry, tripCurrency }: DeletedEntry, { trip, people, entries, removed }: Current): RestorePlan {
  const ids = new Set(people.map((person) => person.id));
  const missing = [...new Set(entryPeople(entry))].filter((id) => !ids.has(id));
  const returning = removed.filter((person) => missing.includes(person.id));
  const blocked = (reason: string): RestorePlan => ({ blocked: reason, returning, problems: [] });

  const hasFixedValue =
    (entry.kind === 'transfer' && entry.tripAmount !== undefined) ||
    ((entry.kind === 'expense' || entry.kind === 'refund') && Object.keys(entry.rates ?? {}).length > 0);
  if (hasFixedValue && tripCurrency && tripCurrency !== trip.currency) {
    return blocked(
      `Its value was fixed in ${tripCurrency}, but the trip now uses ${trip.currency}, so the balances would be wrong. Add it again as a new entry.`,
    );
  }
  if (returning.length < missing.length) {
    return blocked('It includes someone this phone has no record of. Add it again as a new entry.');
  }
  const names = people.map((person) => person.name);
  const taken = returning.filter((person) => nameError(person.name, names));
  if (taken.length > 0) {
    return blocked(
      `It includes ${listNames(taken)}, who was removed from the trip, and someone else now has the same name. Rename the person in the trip first, then restore.`,
    );
  }
  const { problems } = computeLedger(trip, [...people, ...returning], [...entries, entry]);
  return { returning, problems: problems.filter((problem) => problem.entryId === entry.id).map(problemText) };
}

export function restoreEntry(entry: Entry, returning: Person[]): Promise<void> {
  const seen = (id: Id) => ({ ...versionOf(entry.tripId, id), inConflict: false });
  return commit([
    ...returning.map((person) => ({
      entity: 'person' as const,
      id: person.id,
      tripId: person.tripId,
      data: person,
      seen: seen(person.id),
    })),
    { entity: 'entry', id: entry.id, tripId: entry.tripId, data: entry, seen: seen(entry.id) },
  ]);
}
