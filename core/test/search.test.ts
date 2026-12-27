import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { computeLedger, filterEntries, spentOn } from '../src/index.ts';
import type { Entry, EntryFilter, Person, Trip } from '../src/index.ts';

const people: Person[] = [
  { id: 'a', tripId: 't', name: 'Ana' },
  { id: 'b', tripId: 't', name: 'Bruno' },
  { id: 'c', tripId: 't', name: 'Chloé' },
];
const base = { tripId: 't', createdAt: 0 };
const paid = (personId: string) => [{ personId, amount: 1000, currency: 'LKR' }];

const entries: Entry[] = [
  {
    ...base, id: 'lunch', kind: 'expense', date: '2025-07-11', title: 'Lunch', category: 'Food', note: 'near the Beach',
    payments: paid('a'), split: { mode: 'equal', people: ['a', 'b'] },
  },
  {
    ...base, id: 'bus', kind: 'expense', date: '2025-07-12', title: 'Bus', category: 'Transport',
    payments: paid('b'), split: { mode: 'exact', amounts: { c: 1000 } },
  },
  { ...base, id: 'cash', kind: 'transfer', date: '2025-07-12', title: '', from: 'a', to: 'c', amount: 500, currency: 'LKR' },
  {
    ...base, id: 'deposit', kind: 'refund', date: '2025-07-13', title: 'Lunch deposit', category: 'Food',
    payments: paid('b'), split: { mode: 'equal', people: ['b'] },
  },
];
const find = (filter: EntryFilter) => filterEntries(entries, people, filter).map((entry) => entry.id);

test('text looks in the title, note, category and names, and needs every word', () => {
  assert.deepEqual(find({ text: '  ' }), ['lunch', 'bus', 'cash', 'deposit']);
  assert.deepEqual(find({ text: 'LUNCH' }), ['lunch', 'deposit']);
  assert.deepEqual(find({ text: 'beach' }), ['lunch']);
  assert.deepEqual(find({ text: 'transp' }), ['bus']);
  assert.deepEqual(find({ text: 'chloe' }), ['bus', 'cash']);
  assert.deepEqual(find({ text: 'lunch ana' }), ['lunch']);
  assert.deepEqual(find({ text: 'lunch taxi' }), []);
});

test('Bengali vowel signs are part of the word', () => {
  const tea = { ...entries[0]!, title: 'চা' };
  assert.equal(filterEntries([tea], people, { text: 'চা' }).length, 1);
  assert.equal(filterEntries([tea], people, { text: 'চি' }).length, 0);
});

test('filters combine, and several values in one filter widen it', () => {
  assert.deepEqual(find({ people: ['c'] }), ['bus', 'cash']);
  assert.deepEqual(find({ people: ['a', 'c'] }), ['lunch', 'bus', 'cash']);
  assert.deepEqual(find({ categories: ['Food'] }), ['lunch', 'deposit']);
  assert.deepEqual(find({ kinds: ['transfer', 'refund'] }), ['cash', 'deposit']);
  assert.deepEqual(find({ from: '2025-07-12', to: '2025-07-12' }), ['bus', 'cash']);
  assert.deepEqual(find({ from: '2025-07-13' }), ['deposit']);
  assert.deepEqual(find({ text: 'lunch', people: ['a', 'b'], categories: ['Food'], kinds: ['expense'], to: '2025-07-12' }), ['lunch']);
  assert.deepEqual(find({ people: [], categories: [], kinds: [] }), find({}));
});

test('the spending of all entries is the ledger total, and refunds and transfers count as they do there', () => {
  const trip: Trip = { id: 't', name: 't', currency: 'LKR', settlementCurrency: 'LKR', manualRates: {}, marketRates: {} };
  const { shares } = computeLedger(trip, people, entries);
  assert.equal(spentOn(entries, shares), 1000);
  assert.equal(spentOn(filterEntries(entries, people, { categories: ['Food'] }), shares), 0);
  assert.equal(spentOn(filterEntries(entries, people, { kinds: ['transfer'] }), shares), 0);

  const real: { trip: Trip; people: Person[]; entries: Entry[] } = JSON.parse(
    readFileSync(new URL('./fixtures/islandTrip.json', import.meta.url), 'utf8'),
  );
  const ledger = computeLedger(real.trip, real.people, real.entries);
  assert.equal(spentOn(real.entries, ledger.shares), ledger.totalSpent);
});
