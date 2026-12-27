import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeLedger, deletedEntries, reduceEvents, removedPeople } from '../src/index.ts';
import type { Entry, Person, Trip, TripEvent } from '../src/index.ts';

const trip: Trip = { id: 't', name: 't', currency: 'LKR', settlementCurrency: 'LKR', manualRates: {}, marketRates: {} };
const ana: Person = { id: 'a', tripId: 't', name: 'Ana' };
const bruno: Person = { id: 'b', tripId: 't', name: 'Bruno' };
const dinner = (title: string): Entry => ({
  id: 'x', tripId: 't', date: '2025-07-11', title, createdAt: 0, kind: 'expense',
  payments: [{ personId: 'a', amount: 1000, currency: 'LKR' }], split: { mode: 'equal', people: ['a', 'b'] },
});

type Change = Pick<TripEvent, 'entity' | 'data' | 'entityId'>;
const entryChange = (data: Entry | null, entityId = 'x'): Change => ({ entity: 'entry', entityId, data });
const personChange = (data: Person | null, entityId: string): Change => ({ entity: 'person', entityId, data });

function history(changes: Change[]): TripEvent[] {
  const heads: Record<string, string> = {};
  return changes.map((change, index) => {
    const id = `e${index}`;
    const basedOn = heads[change.entityId] ?? null;
    heads[change.entityId] = id;
    return { ...change, id, basedOn, tripId: 't', author: 'x', at: 1000 + index } as TripEvent;
  });
}

const start = [{ entity: 'trip', entityId: 't', data: trip } as Change, personChange(ana, 'a'), personChange(bruno, 'b')];

test('a deleted entry keeps its last version, and restoring it brings back the same balances', () => {
  const before = [...start, entryChange(dinner('Diner')), entryChange(dinner('Dinner'))];
  const events = history([...before, entryChange(null)]);
  const [deleted, ...others] = deletedEntries([...events].reverse());
  assert.deepEqual(deleted, { entry: dinner('Dinner'), deletedAt: 1005, tripCurrency: 'LKR' });
  assert.deepEqual(others, []);

  const restored = history([...before, entryChange(null), entryChange(deleted!.entry)]);
  assert.deepEqual(deletedEntries(restored), []);
  const { entries, conflicts } = reduceEvents(restored);
  assert.deepEqual(entries, reduceEvents(history(before)).entries);
  assert.deepEqual(conflicts, []);
});

test('deletions are ordered as every phone orders them, latest first', () => {
  const events = history([
    entryChange({ ...dinner('One'), id: '1' }, '1'),
    entryChange({ ...dinner('Two'), id: '2' }, '2'),
    entryChange(null, '1'),
    entryChange(null, '2'),
    entryChange(null, '1'),
  ]);
  const titles = (list: TripEvent[]) => deletedEntries(list).map(({ entry }) => entry.title);
  assert.deepEqual(titles(events), ['Two', 'One']);
  const order = [0, 1, 3, 2, 4];
  const synced = events.map((event, index) => ({ ...event, seq: order.indexOf(index) + 1 }));
  assert.deepEqual(titles(synced), ['One', 'Two']);
});

test('restoring for a removed person counts again only once the person is back', () => {
  const changes = [...start, entryChange(dinner('Dinner')), entryChange(null), personChange(null, 'b')];
  const events = history(changes);
  assert.deepEqual(removedPeople([...events].reverse()), [bruno]);
  const [deleted] = deletedEntries(events);

  const problemsAfter = (more: Change[]) => {
    const { people, entries } = reduceEvents(history([...changes, ...more]));
    return computeLedger(trip, people, entries).problems;
  };
  assert.deepEqual(problemsAfter([entryChange(deleted!.entry)]), [{ entryId: 'x', type: 'unknownPerson' }]);
  const withPerson = [personChange(bruno, 'b'), entryChange(deleted!.entry)];
  assert.deepEqual(problemsAfter(withPerson), []);
  assert.deepEqual(removedPeople(history([...changes, ...withPerson])), []);
});

test('a deleted entry remembers the trip currency its fixed values are in', () => {
  const euroTrip: Change = { entity: 'trip', entityId: 't', data: { ...trip, currency: 'EUR' } };
  const events = history([...start, entryChange(dinner('Dinner')), entryChange(null), euroTrip]);
  assert.equal(deletedEntries(events)[0]?.tripCurrency, 'LKR');
});
