import type { Entry, Id, Person, Trip } from './types.ts';

interface EventBase {
  id: Id;
  tripId: Id;
  entityId: Id;
  /** The event this edit was made on top of; null when creating. */
  basedOn: Id | null;
  /** The author saw that this entity was in conflict, so the edit settles it. */
  seenConflict?: true;
  author: string;
  /** Epoch milliseconds on the author's device. */
  at: number;
  /** Assigned by the sync server; missing until the event is uploaded. */
  seq?: number;
}

export type TripEvent = EventBase &
  (
    | { entity: 'trip'; data: Trip }
    | { entity: 'person'; data: Person | null }
    | { entity: 'entry'; data: Entry | null }
  );

export interface TripState {
  trip: Trip | null;
  people: Person[];
  entries: Entry[];
  /** Latest event id per entity, to use as the next edit's basedOn. */
  heads: Record<Id, Id>;
  /** Entities where two people edited the same version; the later one won. */
  conflicts: Id[];
}

/** Every device must sort identically, or balances would differ between phones. */
export function compareEvents(a: TripEvent, b: TripEvent): number {
  const bySeq = (a.seq ?? Infinity) === (b.seq ?? Infinity) ? 0 : (a.seq ?? Infinity) - (b.seq ?? Infinity);
  return bySeq || a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function reduceEvents(events: TripEvent[]): TripState {
  let trip: Trip | null = null;
  const people = new Map<Id, Person>();
  const entries = new Map<Id, Entry>();
  const heads: Record<Id, Id> = {};
  const conflicts = new Set<Id>();

  for (const event of [...events].sort(compareEvents)) {
    if ((heads[event.entityId] ?? null) !== event.basedOn) conflicts.add(event.entityId);
    // A second offline edit follows its author's first one without either having seen the other person's change.
    else if (event.seenConflict) conflicts.delete(event.entityId);
    heads[event.entityId] = event.id;

    if (event.entity === 'trip') trip = event.data;
    else if (event.entity === 'person') {
      if (event.data) people.set(event.entityId, event.data);
      else people.delete(event.entityId);
    } else if (event.data) entries.set(event.entityId, event.data);
    else entries.delete(event.entityId);
  }

  return {
    trip,
    people: [...people.values()],
    entries: [...entries.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt)),
    heads,
    conflicts: [...conflicts],
  };
}
