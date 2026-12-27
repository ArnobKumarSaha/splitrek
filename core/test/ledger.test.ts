import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { computeLedger, resolveRates, suggestSettlements, rateToNumber } from '../src/index.ts';
import type { Entry, Person, Trip } from '../src/index.ts';

interface Fixture {
  trip: Trip;
  people: Person[];
  entries: Entry[];
}

const fixture: Fixture = JSON.parse(readFileSync(new URL('./fixtures/islandTrip.json', import.meta.url), 'utf8'));
const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0);

const trip: Trip = { id: 't', name: 't', currency: 'LKR', settlementCurrency: 'LKR', manualRates: {}, marketRates: {} };
const people: Person[] = ['a', 'b', 'c'].map((id) => ({ id, tripId: 't', name: id }));
const base = { tripId: 't', date: '2025-07-11', title: '', createdAt: 0 };

test('real trip matches the spreadsheet settlement', () => {
  const ledger = computeLedger(fixture.trip, fixture.people, fixture.entries);
  assert.deepEqual(ledger.problems, []);
  assert.equal(sum(Object.values(ledger.net)), 0);
  assert.ok(Math.abs(ledger.totalSpent - 34300123) <= 1);
  const expected = { p1: 2110412, p2: 4152662, p3: -4242088, p4: -2193255, p5: 172268 };
  for (const [id, amount] of Object.entries(expected)) {
    assert.ok(Math.abs((ledger.net[id] ?? 0) - amount) <= 100, `${id}: ${ledger.net[id]} vs ${amount}`);
  }
  const rates = resolveRates(fixture.trip, fixture.people, fixture.entries);
  assert.equal(rateToNumber(rates.USD!.rate), 299);
  assert.equal(rateToNumber(rates.GBP!.rate), 398);
});

test('recording the suggested settlements brings everyone to zero', () => {
  const { net } = computeLedger(fixture.trip, fixture.people, fixture.entries);
  const settlements = suggestSettlements(net);
  assert.ok(settlements.length <= fixture.people.length - 1);
  const paid = settlements.map((s, i): Entry => ({
    ...base, id: `s${i}`, kind: 'transfer', from: s.from, to: s.to,
    amount: Math.round(s.amount * 0.405), currency: 'BDT', tripAmount: s.amount, isSettlement: true,
  }));
  const after = computeLedger(fixture.trip, fixture.people, [...fixture.entries, ...paid]);
  assert.ok(Object.values(after.net).every((amount) => amount === 0));
});

test('uneven splits never lose a unit', () => {
  const entry: Entry = {
    ...base, id: 'x', kind: 'expense', payments: [{ personId: 'a', amount: 1000, currency: 'LKR' }],
    split: { mode: 'equal', people: ['a', 'b', 'c'] },
  };
  assert.deepEqual(computeLedger(trip, people, [entry]).net, { a: 666, b: -333, c: -333 });
});

test('a refund reverses the matching expense', () => {
  const shared = {
    ...base, payments: [{ personId: 'a', amount: 1001, currency: 'LKR' }],
    split: { mode: 'weights' as const, weights: { a: 2, b: 1, c: 1 } },
  };
  const ledger = computeLedger(trip, people, [
    { ...shared, id: 'x', kind: 'expense' },
    { ...shared, id: 'y', kind: 'refund' },
  ]);
  assert.deepEqual(ledger.net, { a: 0, b: 0, c: 0 });
  assert.equal(ledger.totalSpent, 0);
});

test('itemized bill charges each item to its people', () => {
  const entry: Entry = {
    ...base, id: 'x', kind: 'expense', payments: [{ personId: 'a', amount: 900, currency: 'LKR' }],
    split: { mode: 'items', items: [
      { label: 'rice', amount: 600, people: ['a', 'b'] },
      { label: 'tea', amount: 300, people: ['c'] },
    ] },
  };
  assert.deepEqual(computeLedger(trip, people, [entry]).net, { a: 600, b: -300, c: -300 });
});

test('changing leftover trip money back creates no gain or loss', () => {
  const entry: Entry = {
    ...base, id: 'x', kind: 'exchange',
    given: [{ personId: 'a', amount: 30000, currency: 'LKR' }],
    received: [{ personId: 'b', amount: 100, currency: 'USD' }],
  };
  assert.deepEqual(computeLedger(trip, people, [entry]).net, { a: 30000, b: -30000, c: 0 });
});

test('entries that cannot be valued are reported, not silently counted', () => {
  const payments = [{ personId: 'a', amount: 500, currency: 'USD' }];
  const ledger = computeLedger(trip, people, [
    { ...base, id: 'noRate', kind: 'expense', payments, split: { mode: 'equal', people: ['a', 'b'] } },
    { ...base, id: 'badSum', kind: 'expense', payments, split: { mode: 'exact', amounts: { a: 1, b: 2 } } },
  ]);
  assert.deepEqual(ledger.problems, [
    { entryId: 'noRate', type: 'missingRate', currency: 'USD' },
    { entryId: 'badSum', type: 'splitTotalMismatch' },
  ]);
  assert.deepEqual(ledger.net, { a: 0, b: 0, c: 0 });
});
