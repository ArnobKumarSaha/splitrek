import { compareEvents } from './events.ts';
import type { TripEvent } from './events.ts';
import type { Id } from './types.ts';

/** Events the room does not have yet, in the order to upload them. */
export const pendingEvents = (events: TripEvent[]): TripEvent[] =>
  events.filter((event) => event.seq === undefined).sort(compareEvents);

/** The first events that fit in one request body, and at least one. */
export function fitBody<T extends { id: Id; blob: string }>(events: T[], maxBytes: number): T[] {
  let bytes = '{"events":[]}'.length;
  const end = events.findIndex(({ id, blob }) => (bytes += id.length + blob.length + '{"id":"","blob":""},'.length) > maxBytes);
  return end < 0 ? events : events.slice(0, Math.max(end, 1));
}

/**
 * Takes out a change that was never uploaded and that later changes already replace, so an entry too large for the
 * server can be fixed by editing it. Null when nothing replaces it yet.
 */
export function dropReplaced(events: TripEvent[], id: Id): TripEvent[] | null {
  const dropped = events.find((event) => event.id === id);
  if (!dropped || dropped.seq !== undefined || !events.some((event) => event.basedOn === id)) return null;
  return events.flatMap((event) => {
    if (event === dropped) return [];
    return event.basedOn === id ? { ...event, basedOn: dropped.basedOn } : event;
  });
}

/**
 * Forgets the order given by a room without changing the order itself: where the clocks of two phones disagreed,
 * `at` moves forward just enough to keep it.
 */
export function clearSeqs(events: TripEvent[]): TripEvent[] {
  let previous: TripEvent | undefined;
  return [...events].sort(compareEvents).map((event) => {
    const isLate = previous && (previous.at > event.at || (previous.at === event.at && previous.id > event.id));
    const at = previous && isLate ? previous.at + 1 : event.at;
    const { seq, ...rest } = event;
    previous = seq === undefined && at === event.at ? event : { ...rest, at };
    return previous;
  });
}

/**
 * The room's copy of an event replaces the local one, because every phone in the room sees that copy. Only here does
 * an event get its `seq`: an upload the server lost again would otherwise look safe.
 */
export function mergeDownloaded(events: TripEvent[], downloaded: TripEvent[]): TripEvent[] {
  const incoming = new Map(downloaded.map((event) => [event.id, event]));
  const known = new Set(events.map((event) => event.id));
  return [
    ...events.map((event) => incoming.get(event.id) ?? event),
    ...[...incoming.values()].filter((event) => !known.has(event.id)),
  ];
}

/** A backup may carry the order of a room this phone is not in, so none of its `seq` values are kept. */
export function mergeBackup(events: TripEvent[], backup: TripEvent[], isShared: boolean): TripEvent[] {
  const known = new Set(events.map((event) => event.id));
  const isNew = (event: TripEvent) => !known.has(event.id);
  if (isShared) return [...events, ...clearSeqs(backup).filter(isNew)];
  const seqs = new Map(backup.map(({ id, seq }) => [id, seq]));
  const ordered = events.map((event) => {
    const seq = seqs.get(event.id);
    return seq === undefined ? event : { ...event, seq };
  });
  return clearSeqs([...ordered, ...backup.filter(isNew)]);
}

export interface Conflict {
  /** The later change, which won. */
  head: TripEvent;
  /** The last version that was not a delete, to name what the conflict is about. */
  shown: TripEvent;
}

export function findConflicts(events: TripEvent[], conflictIds: Id[]): Conflict[] {
  const wanted = new Set(conflictIds);
  const found = new Map<Id, Conflict>();
  for (const event of [...events].sort(compareEvents)) {
    if (!wanted.has(event.entityId)) continue;
    found.set(event.entityId, { head: event, shown: event.data ? event : (found.get(event.entityId)?.shown ?? event) });
  }
  return [...found.values()];
}
