import { reduceEvents } from '@splitrek/core';
import type { Entry, Id, Person, Trip, TripEvent, TripState } from '@splitrek/core';
import { randomUUID } from 'expo-crypto';
import { openDatabaseAsync } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';

type Change =
  | { entity: 'trip'; data: Trip }
  | { entity: 'person'; id: Id; tripId: Id; data: Person | null }
  | { entity: 'entry'; id: Id; tripId: Id; data: Entry | null };

const localAuthor = 'this-device';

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
  `);
  return db;
}

const getDatabase = () => (database ??= openDatabase());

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

async function insertEvents(events: TripEvent[]): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const event of events) {
      await db.runAsync(
        'INSERT OR IGNORE INTO events (id, tripId, seq, body) VALUES (?, ?, ?, ?)',
        event.id,
        event.tripId,
        event.seq ?? null,
        JSON.stringify(event),
      );
    }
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

/** Saves all changes or none. Every change must belong to the same trip. */
export function commit(changes: Change[]): Promise<void> {
  return enqueue(async () => {
    const heads: Record<Id, Id> = {};
    const firstChange = changes[0];
    if (!firstChange) return;
    const trip = firstChange.entity === 'trip' ? firstChange.data.id : firstChange.tripId;
    // Strictly increasing even within one commit or after a clock change, because events are ordered by time.
    let at = (eventsByTrip.get(trip) ?? []).reduce((latest, event) => Math.max(latest, event.at + 1), Date.now());
    const created = changes.map((change): TripEvent => {
      const entityId = change.entity === 'trip' ? change.data.id : change.id;
      const tripId = change.entity === 'trip' ? change.data.id : change.tripId;
      const id = randomUUID();
      const basedOn = heads[entityId] ?? states.get(tripId)?.heads[entityId] ?? null;
      heads[entityId] = id;
      const event = { id, tripId, entityId, basedOn, author: localAuthor, at: at++ };
      if (change.entity === 'trip') return { ...event, entity: 'trip', data: change.data };
      if (change.entity === 'person') return { ...event, entity: 'person', data: change.data };
      return { ...event, entity: 'entry', data: change.data };
    });
    if (created.some((event) => event.tripId !== trip)) throw new Error('changes span several trips');
    await insertEvents(created);
    eventsByTrip.set(trip, [...(eventsByTrip.get(trip) ?? []), ...created]);
    publish(trip);
  });
}

export const saveTrip = (trip: Trip) => commit([{ entity: 'trip', data: trip }]);
export const savePerson = (person: Person) =>
  commit([{ entity: 'person', id: person.id, tripId: person.tripId, data: person }]);
export const removePerson = (person: Person) =>
  commit([{ entity: 'person', id: person.id, tripId: person.tripId, data: null }]);
export const saveEntries = (entries: Entry[]) =>
  commit(entries.map((entry) => ({ entity: 'entry', id: entry.id, tripId: entry.tripId, data: entry })));
export const saveEntry = (entry: Entry) => saveEntries([entry]);
export const removeEntry = (entry: Entry) =>
  commit([{ entity: 'entry', id: entry.id, tripId: entry.tripId, data: null }]);

export const newId = (): Id => randomUUID();

/** Raw history, for backup files and, later, sync. */
export const getEvents = (tripId: Id): TripEvent[] => eventsByTrip.get(tripId) ?? [];

/** Merges events from a backup; ones already present are ignored. */
export function importEvents(events: TripEvent[]): Promise<void> {
  return enqueue(async () => {
    await insertEvents(events);
    await loadTrips();
  });
}

export function deleteTripFromDevice(tripId: Id): Promise<void> {
  return enqueue(async () => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM events WHERE tripId = ?', tripId);
    await loadTrips();
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getStates = () => states;

export function useTrips(): TripState[] {
  return [...useSyncExternalStore(subscribe, getStates).values()].filter((state) => state.trip !== null);
}

export function useTrip(tripId: Id): TripState | undefined {
  return useSyncExternalStore(subscribe, getStates).get(tripId);
}
