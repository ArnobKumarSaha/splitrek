import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseQuickEntry } from '../src/index.ts';
import type { Currency } from '../src/index.ts';

const people = ['Ana', 'Ben', 'Cara Lee', 'Cara Diaz'].map((name, index) => ({ id: `p${index + 1}`, tripId: 't', name }));
const [ana, ben, lee, diaz] = ['p1', 'p2', 'p3', 'p4'] as const;

const parse = (text: string, currencies: [Currency, ...Currency[]] = ['LKR', 'USD', 'JPY', 'KWD']) =>
  parseQuickEntry(text, { people, currencies, today: '2026-03-01' });

const paid = (personId: string, amount: number, currency = 'LKR') => ({ personId, amount, currency });

test('reads clear notes without issues', () => {
  const cases: [string, Partial<ReturnType<typeof parse>>][] = [
    ['Breakfast Ana 650', { title: 'Breakfast', payments: [paid(ana, 65000)], sharers: null, date: '2026-03-01' }],
    ['breakfast ANA 1,250.50', { title: 'breakfast', payments: [paid(ana, 125050)] }],
    ['Tea 650 Ana', { title: 'Tea', payments: [paid(ana, 65000)] }],
    ['Ana paid 650 for dinner', { title: 'dinner', payments: [paid(ana, 65000)] }],
    ['Taxi Ana 500 and Ben 150', { title: 'Taxi', payments: [paid(ana, 50000), paid(ben, 15000)] }],
    ['Lunch Ana 20 USD', { title: 'Lunch', payments: [paid(ana, 2000, 'USD')] }],
    ['Lunch Ana usd 20', { title: 'Lunch', payments: [paid(ana, 2000, 'USD')] }],
    ['Lunch Ana 20usd Ben 500', { payments: [paid(ana, 2000, 'USD'), paid(ben, 50000)] }],
    ['Sushi Ana 1200 JPY', { payments: [paid(ana, 1200, 'JPY')] }],
    ['Fuel Ana 1.250 KWD', { payments: [paid(ana, 1250, 'KWD')] }],
    ['Dinner Ana 900 for Ben, Cara Lee', { title: 'Dinner', payments: [paid(ana, 90000)], sharers: [ben, lee] }],
    ['Dinner Ana 900 for everyone', { sharers: [ana, ben, lee, diaz] }],
    ['Tickets for museum Cara Diaz 900', { title: 'Tickets for museum', payments: [paid(diaz, 90000)], sharers: null }],
    ['Bus Ana 80 yesterday', { title: 'Bus', date: '2026-02-28', payments: [paid(ana, 8000)] }],
    ['Bus 2026-02-14 Ana 80', { title: 'Bus', date: '2026-02-14' }],
  ];
  for (const [text, expected] of cases) {
    const result = parse(text);
    assert.deepEqual(result.issues, [], text);
    assert.deepEqual({ ...result, ...expected }, result, text);
  }
});

test('reports what is unclear and keeps the words in the title', () => {
  const cases: [string, ReturnType<typeof parse>['issues'], Partial<ReturnType<typeof parse>>][] = [
    ['', [{ type: 'noAmount' }], { title: '', payments: [] }],
    ['Breakfast 650', [{ type: 'noPayer' }], { title: 'Breakfast', payments: [{ personId: null, amount: 65000, currency: 'LKR' }] }],
    ['Breakfast Dora 650', [{ type: 'noPayer' }], { title: 'Breakfast Dora' }],
    ['Breakfast Ana', [{ type: 'personWithoutAmount', text: 'Ana' }, { type: 'noAmount' }], { title: 'Breakfast Ana' }],
    ['Tea Cara 650', [{ type: 'severalPeople', text: 'Cara' }, { type: 'noPayer' }], { title: 'Tea Cara' }],
    ['Room 12 Ana 650', [{ type: 'amountWithoutPerson', text: '12' }], { title: 'Room 12', payments: [paid(ana, 65000)] }],
    ['Cake for Ana 650', [{ type: 'noPayer' }, { type: 'personWithoutAmount', text: 'Ana' }], { title: 'Cake for Ana' }],
    ['Dinner Ana 900 for Ben, Dora', [{ type: 'unclearSharers', text: 'Ben, Dora' }], { title: 'Dinner for Ben Dora', sharers: null }],
    ['Lunch Ana 20 CHF', [{ type: 'unknownCurrency', text: 'CHF' }], { title: 'Lunch CHF' }],
    ['Lunch Ana 20.555', [{ type: 'badAmount', text: '20.555' }, { type: 'personWithoutAmount', text: 'Ana' }, { type: 'noAmount' }], {}],
    ['Bus Ana 80 2026-02-31', [{ type: 'badDate', text: '2026-02-31' }], { date: '2026-03-01' }],
  ];
  for (const [text, issues, expected] of cases) {
    const result = parse(text);
    assert.deepEqual(result.issues, issues, text);
    assert.deepEqual({ ...result, ...expected }, result, text);
  }
});
