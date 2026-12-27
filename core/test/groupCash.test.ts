import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeGroupCash, computeLedger, rateToNumber, resolveRates, suggestSettlements } from '../src/index.ts';
import type { Contribution, Entry, Person, Trip } from '../src/index.ts';

const trip: Trip = { id: 't', name: 't', currency: 'BDT', settlementCurrency: 'BDT', manualRates: {}, marketRates: {} };
const ids = ['a', 's', 't', 'k', 'd', 'p6', 'p7', 'p8', 'p9', 'p10'];
const people: Person[] = ids.map((id) => ({ id, tripId: 't', name: id }));
const taka = (thousands: number) => thousands * 100_000;

let count = 0;
const base = (day: number) => {
  count += 1;
  return { id: `e${count}`, tripId: 't', title: '', createdAt: count, date: `2026-01-0${day}` };
};
const brought = (personId: string, thousands: number, given?: Contribution['given']): Contribution => ({
  personId, how: given ? 'exchange' : 'atm', amount: taka(thousands), ...(given && { given }),
});
const collect = (day: number, contributions: Contribution[], holders: Record<string, number>): Entry => ({
  ...base(day), kind: 'pool', currency: 'BDT', contributions,
  holders: Object.entries(holders).map(([personId, amount]) => ({ personId, amount: taka(amount) })),
});
const spend = (day: number, personId: string, thousands: number, split = ids, isGroupCash = true): Entry => ({
  ...base(day), kind: 'expense', payments: [{ personId, amount: taka(thousands), currency: 'BDT', isGroupCash }],
  split: { mode: 'equal', people: split },
});
const handOver = (day: number, from: string, to: string, thousands: number): Entry => ({
  ...base(day), kind: 'transfer', from, to, amount: taka(thousands), currency: 'BDT', fromGroupCash: true, toGroupCash: true,
});

const collected = [
  collect(1, [brought('s', 10)], { s: 10 }),
  collect(1, [
    brought('a', 30, { amount: 5000, currency: 'USD' }),
    brought('t', 35, { amount: 4000, currency: 'GBP' }),
  ], { a: 65 }),
  spend(2, 'a', 20),
  collect(3, [brought('k', 15), brought('d', 10)], { a: 12.5, s: 12.5 }),
];
const handover = handOver(4, 'a', 's', 20);
const spent = [spend(5, 's', 35), spend(5, 'a', 25)];
const tour = [...collected, handover, ...spent];

const heldNow = (entries: Entry[]) =>
  Object.fromEntries(computeGroupCash(people, entries).holdings.map((holding) => [holding.personId, holding.amount]));

test('cash collected at different times matches the worked example', () => {
  assert.deepEqual(heldNow(collected), { s: taka(22.5), a: taka(57.5) });
  assert.deepEqual(heldNow(tour), { s: taka(7.5), a: taka(12.5) });
  const ledger = computeLedger(trip, people, tour);
  assert.deepEqual(ledger.problems, []);
  assert.equal(ledger.totalSpent, taka(80));
  const balance = Object.fromEntries(ids.map((id) => [id, (ledger.net[id] ?? 0) + (ledger.held[id] ?? 0)]));
  assert.deepEqual(balance, {
    a: taka(22), s: taka(2), t: taka(27), k: taka(7), d: taka(2),
    p6: taka(-8), p7: taka(-8), p8: taka(-8), p9: taka(-8), p10: taka(-8),
  });
  const rates = resolveRates(trip, people, tour);
  assert.equal(rateToNumber(rates.USD!.rate), 600);
  assert.equal(rateToNumber(rates.GBP!.rate), 875);
});

test('settling a trip with group cash left brings everyone to zero', () => {
  const paid = suggestSettlements(computeLedger(trip, people, tour).net).map((payment): Entry => ({
    ...base(6), ...payment, kind: 'transfer', currency: 'BDT', isSettlement: true,
  }));
  const { net } = computeLedger(trip, people, [...tour, ...paid]);
  assert.ok(Object.values(net).every((amount) => amount === 0));
});

test('someone handed group cash can spend it on a sub-group or themselves', () => {
  const entries = [...tour, handOver(6, 'a', 'k', 2), spend(6, 'k', 1.5, ['k', 'p6']), spend(6, 'k', 0.5, ['k'])];
  assert.deepEqual(heldNow(entries), { s: taka(7.5), a: taka(10.5) });
  const before = computeLedger(trip, people, tour);
  const after = computeLedger(trip, people, entries);
  const change = (id: string) =>
    (after.net[id] ?? 0) + (after.held[id] ?? 0) - (before.net[id] ?? 0) - (before.held[id] ?? 0);
  assert.equal(change('a'), 0);
  assert.equal(change('k'), taka(-1.25));
  assert.equal(change('p6'), taka(-0.75));
});

test('marking group cash as own money changes the cash left, not who owes whom', () => {
  const asOwn = [...collected, handover, spend(5, 's', 35, ids, false), spend(5, 'a', 25)];
  assert.deepEqual(computeLedger(trip, people, asOwn).net, computeLedger(trip, people, tour).net);
  assert.notDeepEqual(heldNow(asOwn), heldNow(tour));
});

test('a missing handover is reported with its day, but same-day order is not', () => {
  assert.deepEqual(computeGroupCash(people, [...collected, ...spent]).shortfalls, [
    { personId: 's', currency: 'BDT', amount: taka(12.5), date: '2026-01-05' },
  ]);
  assert.deepEqual(computeGroupCash(people, [spend(1, 's', 5), collect(1, [brought('s', 10)], { s: 10 })]).shortfalls, []);
});

test('holders must account for all the cash collected', () => {
  const entry = collect(1, [brought('s', 10)], { s: 9 });
  assert.deepEqual(computeLedger(trip, people, [entry]).problems, [{ entryId: entry.id, type: 'holdersTotalMismatch' }]);
});
