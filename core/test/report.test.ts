import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { computeLedger, computeReport } from '../src/index.ts';
import type { Entry, Person, Trip } from '../src/index.ts';

interface Fixture {
  trip: Trip;
  people: Person[];
  entries: Entry[];
}

const fixture: Fixture = JSON.parse(readFileSync(new URL('./fixtures/islandTrip.json', import.meta.url), 'utf8'));
const trip: Trip = { id: 't', name: 't', currency: 'LKR', settlementCurrency: 'LKR', manualRates: {}, marketRates: {} };
const people: Person[] = ['a', 'b', 'c'].map((id) => ({ id, tripId: 't', name: id }));

const spending = (id: string, amount: number, sharedBy: string[], more: Partial<Entry> = {}): Entry =>
  ({
    id, tripId: 't', date: '2025-07-11', title: '', createdAt: 0, kind: 'expense',
    payments: [{ personId: 'a', amount, currency: 'LKR' }], split: { mode: 'equal', people: sharedBy }, ...more,
  }) as Entry;

const sum = (lines: { amount: number }[]) => lines.reduce((acc, line) => acc + line.amount, 0);

function checkedReport(ofTrip: Trip, ofPeople: Person[], entries: Entry[]) {
  const ledger = computeLedger(ofTrip, ofPeople, entries);
  const report = computeReport(ledger, entries);
  assert.equal(sum(report.categories), ledger.totalSpent);
  assert.equal(sum(report.days), ledger.totalSpent);
  assert.equal(sum(report.people), ledger.totalSpent);
  for (const person of report.people) {
    assert.equal(person.amount, ledger.spent[person.personId]);
    assert.equal(sum(person.categories), person.amount);
  }
  for (const { category, amount } of report.categories) {
    const own = report.people.flatMap((person) => person.categories.filter((line) => line.category === category));
    assert.equal(sum(own), amount);
  }
  return report;
}

test('every breakdown of the real trip adds up to the total spent', () => {
  const names = ['Food', ' food ', 'Transport', undefined, 'Stay'];
  const entries = fixture.entries.map((entry, index) => ({ ...entry, category: names[index % names.length] }));
  const report = checkedReport(fixture.trip, fixture.people, entries);
  assert.equal(report.categories.length, 4);
  assert.deepEqual(checkedReport(fixture.trip, fixture.people, fixture.entries).categories.map((line) => line.category), [undefined]);
});

test('categories that differ in case or surrounding spaces are one group, and blank ones have none', () => {
  const report = checkedReport(trip, people, [
    spending('1', 100, ['a', 'b', 'c'], { category: ' Food' }),
    spending('2', 200, ['b'], { category: 'food ' }),
    spending('3', 50, ['a'], { category: '  ' }),
    spending('4', 25, ['a']),
  ]);
  assert.deepEqual(report.categories, [{ category: 'Food', amount: 300 }, { amount: 75 }]);
});

test('refunds subtract, so a group can be negative', () => {
  const report = checkedReport(trip, people, [
    spending('1', 1000, ['a', 'b'], { category: 'Food' }),
    spending('2', 400, ['b'], { category: 'Stay', kind: 'refund', date: '2025-07-10' }),
  ]);
  assert.deepEqual(report.categories, [{ category: 'Food', amount: 1000 }, { category: 'Stay', amount: -400 }]);
  assert.deepEqual(report.days, [{ date: '2025-07-10', amount: -400 }, { date: '2025-07-11', amount: 1000 }]);
  assert.deepEqual(report.people, [
    { personId: 'a', amount: 500, categories: [{ category: 'Food', amount: 500 }] },
    { personId: 'b', amount: 100, categories: [{ category: 'Food', amount: 500 }, { category: 'Stay', amount: -400 }] },
    { personId: 'c', amount: 0, categories: [] },
  ]);
});

test('entries with problems are left out and counted once', () => {
  const payments = [{ personId: 'a', amount: 0, currency: 'USD' }];
  const report = checkedReport(trip, people, [
    spending('ok', 100, ['a']),
    spending('noRate', 100, ['a'], { payments: [{ personId: 'a', amount: 5, currency: 'USD' }] }),
    spending('twoProblems', 100, [], { payments }),
  ]);
  assert.deepEqual(report.leftOut, ['noRate', 'twoProblems']);
  assert.equal(sum(report.categories), 100);
});

test('moving money without spending gives an empty report', () => {
  const report = checkedReport(trip, people, [
    { id: '1', tripId: 't', date: '2025-07-11', title: '', createdAt: 0, kind: 'transfer', from: 'a', to: 'b', amount: 100, currency: 'LKR' },
  ]);
  assert.deepEqual([report.categories, report.days], [[], []]);
});
