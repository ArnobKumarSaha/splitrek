import type { Id } from '@splitrek/core';

import type { RoomAccess } from './roomCrypto';

const timeoutMs = 30_000;
/** A page can be several megabytes, which takes a while on a weak connection. */
const eventsTimeoutMs = 120_000;

export type SyncErrorKind =
  | 'offline'
  | 'tooSlow'
  | 'noRoom'
  /** The server was restored from an older backup. */
  | 'restored'
  | 'tooLarge'
  | 'busy'
  /** What came back could not be decrypted or understood. */
  | 'unreadable'
  | 'other';

export class SyncError extends Error {
  readonly kind: SyncErrorKind;
  readonly retryAfterMs: number;

  constructor(kind: SyncErrorKind, message: string, options: ErrorOptions & { retryAfterMs?: number } = {}) {
    super(message, options);
    this.kind = kind;
    this.retryAfterMs = options.retryAfterMs ?? 0;
  }
}

export interface SealedEvent {
  id: Id;
  blob: string;
}

export interface Page {
  events: (SealedEvent & { seq: number })[];
  /** Stands for all events up to the last one of this page; sent back with the next request. */
  mark: string;
  more: boolean;
}

export const hostOf = (server: string) => server.replace(/^https?:\/\//, '');

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function parseAnswer(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const unexpected = (server: string, detail: string) =>
  new SyncError('other', `${hostOf(server)} gave an unexpected answer (${detail}). Check that it is a Splitrek server.`);

function statusError(server: string, status: number, answer: unknown, retryAfter: string | null): SyncError {
  const host = hostOf(server);
  const retryAfterMs = (Number(retryAfter) || 0) * 1000;
  if (status === 429) return new SyncError('busy', `${host} is getting too many requests. Trying again soon.`, { retryAfterMs });
  if (status === 413) return new SyncError('tooLarge', `${host} refused the upload because it is too large.`);
  if (status === 507) {
    return new SyncError('other', `This trip has reached the limit of ${host}. New changes stay on this phone and are not shared.`);
  }
  if (status >= 500) return new SyncError('other', `${host} has a problem right now (${status}). Trying again later.`, { retryAfterMs });
  // Any website answers 404 for these paths, so only the server's own answer may mean that the room is missing.
  if (!isObject(answer) || typeof answer.error !== 'string') return unexpected(server, String(status));
  switch (status) {
    case 401:
      return new SyncError('other', `${host} does not accept this link. Ask for a new one.`);
    case 404:
      return new SyncError('noRoom', `This trip was not found on ${host}. The link may be wrong, or the trip was deleted there.`);
    case 409:
      return new SyncError('restored', `${host} lost some changes.`);
    default:
      return unexpected(server, `${status}: ${answer.error}`);
  }
}

async function call(server: string, path: string, { token }: RoomAccess, body?: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), path ? eventsTimeoutMs : timeoutMs);
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${server}/v1/rooms${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${token}`, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body,
      signal: controller.signal,
    });
    text = await response.text();
  } catch (cause) {
    if (controller.signal.aborted) {
      throw new SyncError('tooSlow', `The connection to ${hostOf(server)} is too slow. Trying again later.`, { cause });
    }
    throw new SyncError('offline', `Could not reach ${hostOf(server)}. Check your internet connection, or try again later.`, { cause });
  } finally {
    clearTimeout(timer);
  }
  const answer = parseAnswer(text);
  if (!response.ok) throw statusError(server, response.status, answer, response.headers.get('Retry-After'));
  return answer;
}

export async function createRoom(server: string, access: RoomAccess): Promise<void> {
  const answer = await call(server, '', access, JSON.stringify({ room: access.room }));
  if (!isObject(answer)) throw unexpected(server, 'not JSON');
}

export async function uploadEvents(server: string, access: RoomAccess, events: SealedEvent[]): Promise<void> {
  const answer = await call(server, `/${access.room}/events`, access, JSON.stringify({ events }));
  if (!isObject(answer) || !Array.isArray(answer.events)) throw unexpected(server, 'upload not confirmed');
}

/** The events after `cursor`; `mark` came with that cursor and reveals a server restored from a backup. */
export async function downloadEvents(server: string, access: RoomAccess, cursor: number, mark: string): Promise<Page> {
  const query = cursor > 0 ? `?after=${cursor}&mark=${encodeURIComponent(mark)}` : '?after=0';
  const answer = await call(server, `/${access.room}/events${query}`, access);
  if (!isObject(answer) || !Array.isArray(answer.events) || typeof answer.more !== 'boolean' || typeof answer.mark !== 'string') {
    throw unexpected(server, 'not a list of changes');
  }
  let previous = cursor;
  const events = answer.events.map((event: unknown) => {
    if (!isObject(event)) throw unexpected(server, 'a damaged change');
    const { id, seq, blob } = event;
    if (typeof id !== 'string' || typeof blob !== 'string' || !Number.isSafeInteger(seq) || Number(seq) <= previous) {
      throw unexpected(server, 'a damaged change');
    }
    previous = Number(seq);
    return { id, blob, seq: previous };
  });
  if (answer.more && events.length === 0) throw unexpected(server, 'an empty page');
  return { events, mark: answer.mark, more: answer.more };
}
