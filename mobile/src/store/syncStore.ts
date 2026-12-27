import {
  clearSeqs,
  dropReplaced,
  fitBody,
  mergeDownloaded,
  parseRoomLink,
  parseServer,
  pendingEvents,
  reduceEvents,
} from '@splitrek/core';
import type { Id, RoomLink, Trip, TripEvent, TripState } from '@splitrek/core';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { checkDownloaded, DamagedError } from '@/features/backup/backup';
import { deriveAccess, newSecret, seal, unseal } from '@/lib/roomCrypto';
import type { RoomAccess } from '@/lib/roomCrypto';
import { createRoom, downloadEvents, SyncError, uploadEvents } from '@/lib/syncApi';
import type { Page, SealedEvent, SyncErrorKind } from '@/lib/syncApi';

import { deleteTripFromDevice, getDatabase, getEvents, rewriteEvents, subscribeToTrips } from './tripStore';

const maxUploadEvents = 200;
const maxBodyBytes = 4 * 1024 * 1024;
const tickMs = 15_000;
const maxBackoffMs = 5 * 60_000;
const editDelayMs = 1_000;

/** Lets one phone into the shared copy of a trip. The secret must never leave this store except inside the join link. */
export interface Room {
  tripId: Id;
  server: string;
  secret: string;
  /** Highest `seq` downloaded so far. */
  cursor: number;
  /** The server's mark for `cursor`. */
  mark: string;
  syncedAt: number | null;
}

export interface SyncProblem {
  kind: SyncErrorKind;
  message: string;
  failures: number;
  retryAt: number;
}

export interface Invitation {
  server: string;
  secret: string;
  trip: Trip;
  state: TripState;
  events: TripEvent[];
  cursor: number;
  mark: string;
}

let rooms: ReadonlyMap<Id, Room> = new Map();
let problems: ReadonlyMap<Id, SyncProblem> = new Map();
let openTrip: Id | undefined;
let editTimer: ReturnType<typeof setTimeout> | undefined;
const runs = new Map<Id, Promise<void>>();
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

function setRoom(room: Room): void {
  rooms = new Map(rooms).set(room.tripId, room);
  notify();
}

function setProblem(tripId: Id, problem: SyncProblem | undefined): void {
  if (!problem && !problems.has(tripId)) return;
  const next = new Map(problems);
  if (problem) next.set(tripId, problem);
  else next.delete(tripId);
  problems = next;
  notify();
}

export async function loadRooms(): Promise<void> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Room>('SELECT tripId, server, secret, cursor, mark, syncedAt FROM rooms');
  rooms = new Map(rows.map((room) => [room.tripId, room]));
  notify();
}

/** False once the trip was removed or moved to another link while a sync was still running. */
function isCurrent({ tripId, server, secret }: Room): boolean {
  const room = rooms.get(tripId);
  return room?.server === server && room.secret === secret;
}

async function updateRoom(room: Room, change: Pick<Room, 'cursor' | 'mark' | 'syncedAt'>, events: (current: TripEvent[]) => TripEvent[]) {
  await rewriteEvents(room.tripId, events, async (db) => {
    const { changes } = await db.runAsync(
      'UPDATE rooms SET cursor = ?, mark = ?, syncedAt = ? WHERE tripId = ? AND server = ? AND secret = ?',
      change.cursor,
      change.mark,
      change.syncedAt,
      room.tripId,
      room.server,
      room.secret,
    );
    if (changes === 0) throw new Error('This trip is no longer shared through this link.');
  });
  if (isCurrent(room)) setRoom({ ...room, ...change });
}

async function insertRoom(db: SQLiteDatabase, room: Room): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO rooms (tripId, server, secret, cursor, mark, syncedAt) VALUES (?, ?, ?, ?, ?, ?)',
    room.tripId,
    room.server,
    room.secret,
    room.cursor,
    room.mark,
    room.syncedAt,
  );
}

const sealEvents = (events: TripEvent[], { key }: RoomAccess): Promise<SealedEvent[]> =>
  Promise.all(events.map(async (event) => ({ id: event.id, blob: await seal(JSON.stringify(event), key) })));

function unsealEvents(events: Page['events'], { key }: RoomAccess): Promise<unknown[]> {
  return Promise.all(
    events.map(async ({ id, seq, blob }) => {
      let event: unknown;
      try {
        event = JSON.parse(await unseal(blob, key));
      } catch (cause) {
        throw new SyncError('unreadable', 'A change in the shared trip is damaged, so newer changes cannot be loaded.', { cause });
      }
      if (typeof event !== 'object' || event === null || !('id' in event) || event.id !== id) {
        throw new SyncError('unreadable', 'A change in the shared trip does not match its label, so newer changes cannot be loaded.');
      }
      return { ...event, seq };
    }),
  );
}

async function pull(room: Room, access: RoomAccess): Promise<void> {
  let { cursor, mark, syncedAt } = rooms.get(room.tripId) ?? room;
  for (let more = true; more; ) {
    const page = await downloadEvents(room.server, access, cursor, mark);
    const values = await unsealEvents(page.events, access);
    more = page.more;
    cursor = page.events.at(-1)?.seq ?? cursor;
    mark = page.mark;
    syncedAt = more ? syncedAt : Date.now();
    await updateRoom(room, { cursor, mark, syncedAt }, (current) =>
      values.length > 0 ? mergeDownloaded(current, checkDownloaded(values, current)) : current,
    );
  }
}

function eventName(event: TripEvent): string {
  if (event.entity === 'entry') return event.data?.title.trim() || 'An entry';
  return event.data?.name ?? 'A change';
}

async function skipTooLarge(room: Room, event: TripEvent): Promise<void> {
  if (!dropReplaced(getEvents(room.tripId), event.id)) {
    throw new SyncError(
      'other',
      `“${eventName(event)}” is too large to upload. Shorten its note, or split it into smaller entries. Later changes wait until then.`,
    );
  }
  await rewriteEvents(room.tripId, (events) => dropReplaced(events, event.id) ?? events);
}

/** Uploads everything without a `seq`, including edits made meanwhile, and returns what was sent. */
async function push(room: Room, access: RoomAccess): Promise<ReadonlySet<Id>> {
  const sent = new Set<Id>();
  let size = maxUploadEvents;
  while (isCurrent(room)) {
    const batch = pendingEvents(getEvents(room.tripId)).filter((event) => !sent.has(event.id)).slice(0, size);
    const [first] = batch;
    if (!first) break;
    const sealed = fitBody(await sealEvents(batch, access), maxBodyBytes);
    try {
      await uploadEvents(room.server, access, sealed);
      for (const { id } of sealed) sent.add(id);
      size = Math.min(size * 2, maxUploadEvents);
    } catch (cause) {
      if (!(cause instanceof SyncError) || (cause.kind !== 'tooLarge' && cause.kind !== 'tooSlow')) throw cause;
      if (sealed.length === 1 && cause.kind === 'tooSlow') throw cause;
      if (sealed.length > 1) size = Math.ceil(sealed.length / 2);
      else await skipTooLarge(room, first);
    }
  }
  return sent;
}

const isUnreadable = (cause: unknown) =>
  cause instanceof DamagedError || (cause instanceof SyncError && cause.kind === 'unreadable');

async function exchange(room: Room, access: RoomAccess): Promise<ReadonlySet<Id>> {
  try {
    // Before uploading, because a server restored from a backup would otherwise place new changes before the lost ones.
    await pull(room, access);
  } catch (cause) {
    if (isUnreadable(cause)) await push(room, access);
    throw cause;
  }
  const sent = await push(room, access);
  if (sent.size > 0) await pull(room, access);
  return sent;
}

async function exchangeOrRebuild(room: Room, access: RoomAccess): Promise<ReadonlySet<Id>> {
  try {
    return await exchange(room, access);
  } catch (cause) {
    if (!(cause instanceof SyncError) || (cause.kind !== 'noRoom' && cause.kind !== 'restored')) throw cause;
    if (cause.kind === 'noRoom') await createRoom(room.server, access);
    await updateRoom(room, { cursor: 0, mark: '', syncedAt: rooms.get(room.tripId)?.syncedAt ?? null }, clearSeqs);
    return exchange(room, access);
  }
}

function toProblem(cause: unknown, failures: number): SyncProblem {
  const kind = cause instanceof SyncError ? cause.kind : cause instanceof DamagedError ? 'unreadable' : 'other';
  const retryAfterMs = cause instanceof SyncError ? cause.retryAfterMs : 0;
  const backoffMs = Math.min(tickMs * 2 ** (failures - 1), maxBackoffMs);
  return { kind, message: syncErrorText(cause), failures, retryAt: Date.now() + Math.max(backoffMs, retryAfterMs) };
}

export function syncErrorText(cause: unknown): string {
  if (cause instanceof DamagedError) {
    return cause.isUnknownKind
      ? 'Someone used a newer version of Splitrek in this trip. Update the app on this phone to see their changes.'
      : `A change in the shared trip is damaged (${cause.detail}), so newer changes cannot be loaded.`;
  }
  return cause instanceof Error ? cause.message : String(cause);
}

async function run(room: Room): Promise<void> {
  const { tripId } = room;
  try {
    const sent = await exchangeOrRebuild(room, await deriveAccess(room.secret));
    if (!isCurrent(room)) return;
    setProblem(tripId, undefined);
    if (pendingEvents(getEvents(tripId)).some((event) => !sent.has(event.id))) syncEditsSoon();
  } catch (cause) {
    if (isCurrent(room)) setProblem(tripId, toProblem(cause, (problems.get(tripId)?.failures ?? 0) + 1));
  }
}

/** Never rejects: a failure is kept as the trip's problem, so one trip cannot stop the others. */
export function syncTrip(tripId: Id, isAutomatic = false): Promise<void> {
  const running = runs.get(tripId);
  if (running) return running;
  const room = rooms.get(tripId);
  const problem = problems.get(tripId);
  const mustWait = problem && Date.now() < problem.retryAt && (isAutomatic || problem.kind === 'busy');
  if (!room || mustWait) return Promise.resolve();
  const started = run(room).finally(() => runs.delete(tripId));
  runs.set(tripId, started);
  return started;
}

async function syncAfterMove(tripId: Id): Promise<void> {
  await runs.get(tripId);
  await syncTrip(tripId);
}

const hasPending = (tripId: Id) => getEvents(tripId).some((event) => event.seq === undefined);

function syncEditsSoon(): void {
  clearTimeout(editTimer);
  editTimer = setTimeout(() => {
    for (const tripId of rooms.keys()) if (hasPending(tripId)) void syncTrip(tripId, true);
  }, editDelayMs);
}

/** Runs until the returned function is called. */
export function startSync(): () => void {
  const syncAll = () => {
    for (const tripId of rooms.keys()) void syncTrip(tripId);
  };
  syncAll();
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') syncAll();
  });
  const unsubscribe = subscribeToTrips(syncEditsSoon);
  const ticks = setInterval(() => {
    if (AppState.currentState !== 'active') return;
    for (const tripId of rooms.keys()) if (tripId === openTrip || hasPending(tripId)) void syncTrip(tripId, true);
  }, tickMs);
  return () => {
    appState.remove();
    unsubscribe();
    clearInterval(ticks);
    clearTimeout(editTimer);
  };
}

/** The open trip is kept up to date; the others sync only when they have something to upload. */
export function setOpenTrip(tripId: Id | undefined): void {
  if (tripId === openTrip) return;
  openTrip = tripId;
  if (tripId) void syncTrip(tripId, true);
}

export const defaultServer = parseServer(process.env.EXPO_PUBLIC_SYNC_URL ?? '');

/** Creates a room for the trip, replacing the one it may already have. */
export async function shareTrip(tripId: Id, server: string): Promise<void> {
  const room: Room = { tripId, server, secret: await newSecret(), cursor: 0, mark: '', syncedAt: null };
  await createRoom(server, await deriveAccess(room.secret));
  await rewriteEvents(
    tripId,
    (events) => {
      if (events.length === 0) throw new Error('This trip is no longer on this device.');
      return clearSeqs(events);
    },
    (db) => insertRoom(db, room),
  );
  setRoom(room);
  setProblem(tripId, undefined);
  await syncAfterMove(tripId);
}

export const findRoom = ({ server, secret }: RoomLink) =>
  [...rooms.values()].find((room) => room.server === server && room.secret === secret);

/** Downloads and checks the whole trip without saving anything. */
export async function openInvitation(linkText: string): Promise<Invitation> {
  const link = parseRoomLink(linkText);
  if (!link) throw new Error('This is not a complete Splitrek link. Copy all of it, including the part after #.');
  const access = await deriveAccess(link.secret);
  const values: unknown[] = [];
  let cursor = 0;
  let mark = '';
  for (let more = true; more; ) {
    const page = await downloadEvents(link.server, access, cursor, mark);
    values.push(...(await unsealEvents(page.events, access)));
    more = page.more;
    cursor = page.events.at(-1)?.seq ?? cursor;
    mark = page.mark;
  }
  const events = checkDownloaded(values, []);
  const state = reduceEvents(events);
  if (!state.trip) {
    throw new Error('This trip has not been uploaded yet. Ask the person who shared it to open it with internet, then try again.');
  }
  return { ...link, trip: state.trip, state, events, cursor, mark };
}

/** Adds the trip to this phone, or merges it with the copy already here. */
export async function joinTrip({ server, secret, trip, events, cursor, mark }: Invitation): Promise<void> {
  const room: Room = { tripId: trip.id, server, secret, cursor, mark, syncedAt: Date.now() };
  await rewriteEvents(
    trip.id,
    (current) => {
      const own = clearSeqs(current);
      const currency = reduceEvents(own).trip?.currency;
      if (currency && currency !== trip.currency) {
        throw new Error(
          `The copy of this trip on this phone uses ${currency}, but the shared one uses ${trip.currency}. Remove the copy from this phone, then join again.`,
        );
      }
      return mergeDownloaded(own, checkDownloaded(events, own));
    },
    (db) => insertRoom(db, room),
  );
  setRoom(room);
  setProblem(trip.id, undefined);
  void syncAfterMove(trip.id);
}

export async function removeTrip(tripId: Id): Promise<void> {
  await deleteTripFromDevice(tripId);
  const next = new Map(rooms);
  next.delete(tripId);
  rooms = next;
  setProblem(tripId, undefined);
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useRoom = (tripId: Id): Room | undefined => useSyncExternalStore(subscribe, () => rooms.get(tripId));
export const useSyncProblem = (tripId: Id): SyncProblem | undefined =>
  useSyncExternalStore(subscribe, () => problems.get(tripId));
