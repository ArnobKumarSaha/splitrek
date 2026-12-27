import { compareEvents } from './events.ts';
import type { TripEvent } from './events.ts';
import type { Currency, Entry, Id, Person } from './types.ts';

export interface DeletedEntry {
  entry: Entry;
  /** Epoch milliseconds on the device that deleted it. */
  deletedAt: number;
  /** Trip currency when the entry was last saved; its own rates and `tripAmount` are in this currency. */
  tripCurrency?: Currency;
}

/** The last version of each entry that is deleted now, latest deletion first. */
export function deletedEntries(events: TripEvent[]): DeletedEntry[] {
  const saved = new Map<Id, { entry: Entry; tripCurrency?: Currency }>();
  const deleted = new Map<Id, DeletedEntry>();
  let tripCurrency: Currency | undefined;
  for (const event of [...events].sort(compareEvents)) {
    if (event.entity === 'trip') tripCurrency = event.data.currency;
    if (event.entity !== 'entry') continue;
    const last = saved.get(event.entityId);
    if (event.data) {
      saved.set(event.entityId, { entry: event.data, tripCurrency });
      deleted.delete(event.entityId);
    } else if (last && !deleted.has(event.entityId)) {
      deleted.set(event.entityId, { ...last, deletedAt: event.at });
    }
  }
  return [...deleted.values()].reverse();
}

/** People who are no longer in the trip, as they were last saved. */
export function removedPeople(events: TripEvent[]): Person[] {
  const saved = new Map<Id, Person>();
  const removed = new Map<Id, Person>();
  for (const event of [...events].sort(compareEvents)) {
    if (event.entity !== 'person') continue;
    const last = saved.get(event.entityId);
    if (event.data) {
      saved.set(event.entityId, event.data);
      removed.delete(event.entityId);
    } else if (last) removed.set(event.entityId, last);
  }
  return [...removed.values()];
}
