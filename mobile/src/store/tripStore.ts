import { mergeBackup, pendingEvents, reduceEvents } from '@splitrek/core';
import type { Entry, Id, Person, Trip, TripEvent, TripState } from '@splitrek/core';
import { randomUUID } from 'expo-crypto';
import { openDatabaseAsync } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { checkEvents, DamagedError } from '@/features/backup/backup';

/** The version a user was looking at. Sync may have replaced it by the time they save. */
export interface Seen {
  basedOn: Id | null;
  inConflict: boolean;
}

/** Without `seen`, a change is made on top of the newest version. */
type Change = { seen?: Seen } & (
  | { entity: 'trip'; data: Trip }
  | { entity: 'person'; id: Id; tripId: Id; data: Person | null }
  | { entity: 'entry'; id: Id; tripId: Id; data: Entry | null }
);

const authorKey = 'deviceId';

let database: Promise<SQLiteDatabase> | undefined;
let eventsByTrip = new Map<Id, TripEvent[]>();
let states: ReadonlyMap<Id, TripState> = new Map();
let tail: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

async function openDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('splitrek.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY NOT NULL,
      tripId TEXT NOT NULL,
      seq INTEGER,
      body TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS eventsByTrip ON events (tripId);
    CREATE TABLE IF NOT EXISTS rooms (
      tripId TEXT PRIMARY KEY NOT NULL,
      server TEXT NOT NULL,
      secret TEXT NOT NULL,
      cursor INTEGER NOT NULL,
      mark TEXT NOT NULL,
      syncedAt INTEGER
    );
  `);
  return db;
}

export const getDatabase = () => (database ??= openDatabase());

async function deviceAuthor(): Promise<string> {
  const saved = await Storage.getItem(authorKey);
  if (saved) return saved;
  const created = randomUUID();
  await Storage.setItem(authorKey, created);
  return created;
}

/** Other phones refuse a damaged change, and one in a shared trip would stop them from loading anything newer. */
function checkSendable(events: TripEvent[]): void {
  try {
    checkEvents(events);
  } catch (cause) {
    if (cause instanceof DamagedError) throw new Error(`One of the values cannot be saved: ${cause.detail}.`, { cause });
    throw cause;
  }
}

function publish(tripId: Id): void {
  states = new Map(states).set(tripId, reduceEvents(eventsByTrip.get(tripId) ?? []));
  listeners.forEach((listener) => listener());
}

/** Runs writes one at a time, so two quick edits cannot be based on the same version. */
function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const result = tail.then(work);
  tail = result.catch(() => undefined);
  return result;
}

async function writeEvents(db: SQLiteDatabase, events: TripEvent[]): Promise<void> {
  for (const event of events) {
    const { changes } = await db.runAsync(
      `INSERT INTO events (id, tripId, seq, body) VALUES (?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET seq = excluded.seq, body = excluded.body WHERE tripId = excluded.tripId`,
      event.id,
      event.tripId,
      event.seq ?? null,
      JSON.stringify(event),
    );
    if (changes === 0) throw new Error('A change has the same id as one in another trip, so nothing was saved.');
  }
}

/**
 * Replaces the history of one trip with what `change` returns, which keeps unchanged events as the same objects.
 * `alongside` writes in the same transaction, so a room's progress never gets ahead of its events.
 */
export function rewriteEvents(
  tripId: Id,
  change: (events: TripEvent[]) => TripEvent[] | Promise<TripEvent[]>,
  alongside?: (db: SQLiteDatabase) => Promise<void>,
): Promise<void> {
  return enqueue(async () => {
    const before = getEvents(tripId);
    const after = await change(before);
    const unchanged = new Set(before);
    const written = after.filter((event) => !unchanged.has(event));
    const kept = new Set(after.map((event) => event.id));
    const removed = before.filter((event) => !kept.has(event.id));
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      for (const event of removed) await db.runAsync('DELETE FROM events WHERE id = ?', event.id);
      await writeEvents(db, written);
      await alongside?.(db);
    });
    if (written.length + removed.length === 0) return;
    eventsByTrip.set(tripId, after);
    publish(tripId);
  });
}

export async function loadTrips(): Promise<void> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ body: string }>('SELECT body FROM events');
  eventsByTrip = new Map();
  for (const row of rows) {
    const event: TripEvent = JSON.parse(row.body);
    eventsByTrip.set(event.tripId, [...(eventsByTrip.get(event.tripId) ?? []), event]);
  }
  states = new Map([...eventsByTrip].map(([tripId, events]) => [tripId, reduceEvents(events)]));
  listeners.forEach((listener) => listener());
}

/**
 * Saves all changes or none. Every change must belong to the same trip. Pass a function when the changes depend on what
 * is stored, so nothing can be downloaded between reading and saving.
 */
export function commit(planned: Change[] | (() => Change[])): Promise<void> {
  return enqueue(async () => {
    const changes = typeof planned === 'function' ? planned() : planned;
    const heads: Record<Id, Id> = {};
    const author = await deviceAuthor();
    const firstChange = changes[0];
    if (!firstChange) return;
    const trip = firstChange.entity === 'trip' ? firstChange.data.id : firstChange.tripId;
    // Strictly increasing even within one commit or after a clock change, because events are ordered by time.
    let at = (eventsByTrip.get(trip) ?? []).reduce((latest, event) => Math.max(latest, event.at + 1), Date.now());
    const created = changes.map((change): TripEvent => {
      const entityId = change.entity === 'trip' ? change.data.id : change.id;
      const tripId = change.entity === 'trip' ? change.data.id : change.tripId;
      const id = randomUUID();
      const { basedOn: seenHead, inConflict } = change.seen ?? { ...versionOf(tripId, entityId), inConflict: false };
      const basedOn = heads[entityId] ?? seenHead;
      heads[entityId] = id;
      const event = { id, tripId, entityId, basedOn, author, at: at++, ...(inConflict && { seenConflict: inConflict }) };
      if (change.entity === 'trip') return { ...event, entity: 'trip', data: change.data };
      if (change.entity === 'person') return { ...event, entity: 'person', data: change.data };
      return { ...event, entity: 'entry', data: change.data };
    });
    if (created.some((event) => event.tripId !== trip)) throw new Error('changes span several trips');
    checkSendable(created);
    const db = await getDatabase();
    await db.withTransactionAsync(() => writeEvents(db, created));
    eventsByTrip.set(trip, [...(eventsByTrip.get(trip) ?? []), ...created]);
    publish(trip);
  });
}

export const savePerson = (person: Person, seen?: Seen) =>
  commit([{ entity: 'person', id: person.id, tripId: person.tripId, data: person, seen }]);
export const removePerson = (person: Person, seen: Seen) =>
  commit([{ entity: 'person', id: person.id, tripId: person.tripId, data: null, seen }]);
export const saveEntries = (entries: Entry[], seen: Record<Id, Seen> = {}) =>
  commit(entries.map((entry) => ({ entity: 'entry', id: entry.id, tripId: entry.tripId, data: entry, seen: seen[entry.id] })));
export const saveEntry = (entry: Entry) => saveEntries([entry]);
export const removeEntry = (entry: Entry, seen?: Seen) =>
  commit([{ entity: 'entry', id: entry.id, tripId: entry.tripId, data: null, seen }]);

/** Saves the winning version again on top of itself, which ends the conflict on every phone. */
export function confirmLatest({ id: headId, entity, entityId, tripId, data }: TripEvent): Promise<void> {
  return commit(() => {
    if (versionOf(tripId, entityId).basedOn !== headId) throw new Error('This was changed again just now. Check it once more.');
    const seen = { basedOn: headId, inConflict: true };
    if (entity === 'trip') return [{ entity, data, seen }];
    if (entity === 'person') return [{ entity, id: entityId, tripId, data, seen }];
    return [{ entity, id: entityId, tripId, data, seen }];
  });
}

export const newId = (): Id => randomUUID();

/** Raw history, for backup files and sync. */
export const getEvents = (tripId: Id): TripEvent[] => eventsByTrip.get(tripId) ?? [];

/** The version on screen now. Take it when an edit starts, and pass it as `seen` when saving. */
export function versionOf(tripId: Id, entityId: Id): Seen {
  const state = states.get(tripId);
  return { basedOn: state?.heads[entityId] ?? null, inConflict: state?.conflicts.includes(entityId) ?? false };
}

/** Merges the events of a backup; ones already present keep their content. */
export async function importEvents(events: TripEvent[]): Promise<void> {
  const tripId = events[0]?.tripId;
  if (!tripId) return;
  await rewriteEvents(tripId, async (current) => {
    const db = await getDatabase();
    const room = await db.getFirstAsync('SELECT 1 FROM rooms WHERE tripId = ?', tripId);
    return mergeBackup(current, events, room !== null);
  });
}

export function deleteTripFromDevice(tripId: Id): Promise<void> {
  return enqueue(async () => {
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM events WHERE tripId = ?', tripId);
      await db.runAsync('DELETE FROM rooms WHERE tripId = ?', tripId);
    });
    await loadTrips();
  });
}

export function subscribeToTrips(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getStates = () => states;

/** How many changes the shared room has not confirmed yet. */
export const usePendingCount = (tripId: Id): number =>
  useSyncExternalStore(subscribeToTrips, () => pendingEvents(getEvents(tripId)).length);

export function useTrips(): TripState[] {
  return [...useSyncExternalStore(subscribeToTrips, getStates).values()].filter((state) => state.trip !== null);
}

export function useTrip(tripId: Id): TripState | undefined {
  return useSyncExternalStore(subscribeToTrips, getStates).get(tripId);
}

const noEvents: TripEvent[] = [];

export function useEvents(tripId: Id): TripEvent[] {
  return useSyncExternalStore(subscribeToTrips, () => eventsByTrip.get(tripId) ?? noEvents);
}
