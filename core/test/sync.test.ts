import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clearSeqs, computeLedger, dropReplaced, findConflicts, fitBody, mergeBackup, mergeDownloaded, pendingEvents, reduceEvents,
} from '../src/index.ts';
import type { Entry, Id, TripEvent } from '../src/index.ts';

const trip = { id: 't', name: 'Trip', currency: 'LKR', settlementCurrency: 'LKR', manualRates: {}, marketRates: {} };

class Room {
  events: TripEvent[] = [];

  upload(events: TripEvent[]) {
    for (const event of events) {
      if (this.events.some((known) => known.id === event.id)) continue;
      this.events.push({ ...event, seq: this.events.length + 1 });
    }
  }

  download(after: number, last: Id | undefined) {
    return after > 0 && this.events[after - 1]?.id !== last ? 'restored' : this.events.slice(after);
  }
}

class Phone {
  name: string;
  clock: number;
  events: TripEvent[] = [];
  cursor = 0;

  constructor(name: string, clock: number) {
    this.name = name;
    this.clock = clock;
  }

  get state() {
    return reduceEvents(this.events);
  }

  get ledger() {
    const { trip: current, people, entries } = this.state;
    assert.ok(current);
    return computeLedger(current, people, entries);
  }

  change(entityId: Id, change: Pick<TripEvent, 'entity' | 'data'>, basedOn = this.state.heads[entityId] ?? null) {
    const at = this.events.reduce((latest, event) => Math.max(latest, event.at + 1), this.clock);
    const id = `${this.name}${this.events.length}`;
    this.events.push({ id, tripId: 't', entityId, basedOn, author: this.name, at, ...change } as TripEvent);
  }

  spend(id: Id, amount: number, payer = 'a') {
    const entry: Entry = {
      id, tripId: 't', kind: 'expense', date: '2025-07-11', title: id, createdAt: 0,
      payments: [{ personId: payer, amount, currency: 'LKR' }], split: { mode: 'equal', people: ['a', 'b', 'c'] },
    };
    this.change(id, { entity: 'entry', data: entry });
  }

  push(room: Room, size = 200) {
    const pending = pendingEvents(this.events);
    for (let start = 0; start < pending.length; start += size) room.upload(pending.slice(start, start + size));
  }

  pull(room: Room) {
    const page = room.download(this.cursor, this.events.find((event) => event.seq === this.cursor)?.id);
    if (page === 'restored') {
      this.events = clearSeqs(this.events);
      this.cursor = 0;
      this.pull(room);
      return;
    }
    this.events = mergeDownloaded(this.events, page);
    this.cursor += page.length;
  }

  sync(room: Room) {
    this.pull(room);
    this.push(room);
    this.pull(room);
  }
}

function startTrip(): Phone {
  const phone = new Phone('A', 1000);
  phone.change('t', { entity: 'trip', data: trip });
  for (const id of ['a', 'b', 'c']) phone.change(id, { entity: 'person', data: { id, tripId: 't', name: id } });
  return phone;
}

function sharedTrip() {
  const room = new Room();
  const first = startTrip();
  first.spend('lunch', 900);
  first.sync(room);
  const second = new Phone('B', 10);
  second.sync(room);
  return { room, first, second };
}

test('phones agree after offline edits, a conflict, and a delete against an edit', () => {
  const { room, first, second } = sharedTrip();
  first.spend('taxi', 100);
  first.sync(room);
  second.sync(room);

  first.spend('lunch', 1000);
  first.spend('dinner', 301);
  first.change('taxi', { entity: 'entry', data: null });
  second.spend('lunch', 700, 'b');
  second.spend('taxi', 250, 'c');
  second.sync(room);
  first.sync(room);
  second.sync(room);

  assert.deepEqual(first.state, second.state);
  assert.deepEqual(first.ledger, second.ledger);
  assert.equal(first.ledger.totalSpent, 1301);
  assert.deepEqual([...first.state.conflicts].sort(), ['lunch', 'taxi']);
  const taxi = findConflicts(first.events, first.state.conflicts).find(({ head }) => head.entityId === 'taxi');
  assert.equal(taxi?.head.data, null);
  assert.equal(taxi?.shown.id, second.events.find((event) => event.author === 'B' && event.entityId === 'taxi')?.id);
});

test('an upload counts only once it is downloaded, so a crash or a later edit loses nothing', () => {
  const { room, first, second } = sharedTrip();
  first.spend('bus', 60);
  first.spend('bus', 90);
  const batch = pendingEvents(first.events);
  room.upload(batch);
  second.spend('tea', 30);
  second.sync(room);

  first.spend('bus', 120);
  assert.equal(pendingEvents(first.events).length, 3);
  first.pull(room);
  assert.equal(pendingEvents(first.events).length, 1);

  first.sync(room);
  second.sync(room);
  assert.deepEqual(first.state, second.state);
  assert.equal(first.ledger.totalSpent, 900 + 120 + 30);
  assert.equal(new Set(room.events.map((event) => event.id)).size, room.events.length);
});

test('uploading in small batches keeps the order', () => {
  const room = new Room();
  const phone = startTrip();
  for (const amount of [10, 20, 30, 40]) phone.spend('bus', amount);
  const before = phone.state;
  phone.push(room, 3);
  phone.pull(room);
  assert.deepEqual(phone.state, before);
});

test('moving to a new room keeps the state when the clocks disagreed', () => {
  const { room, first, second } = sharedTrip();
  first.clock = 5000;
  first.spend('lunch', 1000);
  second.spend('lunch', 700);
  first.sync(room);
  second.sync(room);
  first.sync(room);
  assert.ok(first.events.some((event, index) => (first.events[index + 1]?.at ?? Infinity) < event.at));

  const before = first.state;
  const cleared = clearSeqs(first.events);
  assert.deepEqual(reduceEvents(cleared), before);
  assert.equal(pendingEvents(cleared).length, cleared.length);

  const newRoom = new Room();
  first.events = cleared;
  first.cursor = 0;
  first.sync(newRoom);
  assert.deepEqual(first.state, before);
});

test('clearing leaves events that never had a room untouched', () => {
  const { events } = startTrip();
  assert.ok(clearSeqs(events).every((event, index) => event === events[index]));
});

test('a phone with an old backup joins, keeps its own edits and uploads them', () => {
  const { room, first } = sharedTrip();
  const third = new Phone('C', 20);
  third.events = mergeBackup([], first.events, false);
  third.spend('museum', 60, 'c');
  first.spend('lunch', 1200);
  first.sync(room);

  third.events = mergeDownloaded(clearSeqs(third.events), room.events);
  third.cursor = room.events.length;
  assert.deepEqual(pendingEvents(third.events).map((event) => event.entityId), ['museum']);
  third.sync(room);
  first.sync(room);
  assert.deepEqual(third.state, first.state);
  assert.equal(first.ledger.totalSpent, 1260);
});

test('a backup taken from a shared trip updates an older copy', () => {
  const { room, first } = sharedTrip();
  const old = mergeBackup([], first.events, false);
  first.spend('lunch', 1200);
  first.sync(room);
  const updated = mergeBackup(old, first.events, false);
  assert.deepEqual(reduceEvents(updated).entries, first.state.entries);
  assert.equal(pendingEvents(updated).length, updated.length);
});

test('a backup added to a shared trip is uploaded, not trusted for its order', () => {
  const { room, first, second } = sharedTrip();
  const other = new Phone('D', 30);
  other.events = mergeBackup([], second.events, false);
  other.spend('hotel', 600);
  const backup = other.events.map((event, index) => ({ ...event, seq: index + 50 }));

  first.events = mergeBackup(first.events, backup, true);
  assert.deepEqual(pendingEvents(first.events).map((event) => event.entityId), ['hotel']);
  first.sync(room);
  second.sync(room);
  assert.deepEqual(first.state, second.state);
  assert.equal(second.ledger.totalSpent, 1500);
});

test('phones recover what a server restored from an old backup has lost', () => {
  const { room, first, second } = sharedTrip();
  const backup = [...room.events];
  first.spend('lunch', 1000);
  first.spend('lunch', 1100);
  first.sync(room);
  second.sync(room);
  room.events = backup;
  const newcomer = new Phone('E', 5);
  newcomer.sync(room);
  newcomer.spend('tea', 40);
  newcomer.sync(room);

  first.spend('lunch', 1200);
  first.spend('hotel', 300);
  for (const phone of [first, second, newcomer]) phone.sync(room);
  assert.deepEqual(first.state, second.state);
  assert.deepEqual(first.state, newcomer.state);
  assert.deepEqual(first.state.conflicts, []);
  assert.equal(first.ledger.totalSpent, 1200 + 300 + 40);
  assert.equal(pendingEvents(first.events).length, 0);
});

test('an upload lost before it was downloaded again goes up once more', () => {
  const { room, first, second } = sharedTrip();
  const backup = [...room.events];
  first.spend('bus', 60);
  first.push(room);
  room.events = backup;
  first.sync(room);
  second.sync(room);
  assert.equal(second.ledger.totalSpent, 960);
});

test('a room that vanished is rebuilt with the same state', () => {
  const { room, first, second } = sharedTrip();
  first.spend('lunch', 1000);
  first.sync(room);
  second.sync(room);
  const before = second.state;
  room.events = [];
  second.sync(room);
  first.sync(room);
  assert.deepEqual(second.state, before);
  assert.deepEqual(first.state, before);
});

test('uploads are split by bytes, but always make progress', () => {
  const events = [10, 10, 500].map((size, index) => ({ id: String(index), blob: 'x'.repeat(size) }));
  assert.equal(fitBody(events, 10_000).length, 3);
  const two = JSON.stringify({ events: events.slice(0, 2) }).length;
  assert.equal(fitBody(events, two + 1).length, 2);
  assert.equal(fitBody(events, two - 1).length, 1);
  assert.equal(fitBody(events.slice(2), 100).length, 1);
});

test('an entry too large to upload can be fixed by editing it', () => {
  const { room, first, second } = sharedTrip();
  first.spend('lunch', 5000);
  const tooLarge = pendingEvents(first.events)[0]?.id ?? '';
  assert.equal(dropReplaced(first.events, tooLarge), null);
  first.spend('lunch', 800);
  const before = first.state;
  first.events = dropReplaced(first.events, tooLarge) ?? [];
  assert.deepEqual(first.state, before);
  first.sync(room);
  second.sync(room);
  assert.deepEqual(second.state, first.state);
  assert.deepEqual(second.state.conflicts, []);
});
