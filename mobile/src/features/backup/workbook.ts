import type { Entry, Person, Trip } from '@splitrek/core';

import { toSettlementCurrency, tripBalances } from '../balances/settlement.ts';
import type { TripBalances } from '../balances/settlement.ts';
import { nameLookup } from '../balances/wording.ts';
import { entryTable } from './table.ts';
import type { Cell } from './table.ts';
import type { Sheet } from './xlsx.ts';

function balanceRows(balances: TripBalances): Cell[][] {
  const { trip, people, ledger, settlementRate } = balances;
  const { currency, settlementCurrency } = trip;
  const cashCells = (held: number, net: number): Cell[] =>
    balances.cash ? [{ amount: held, currency }, { amount: net + held, currency }] : [];
  const totalHeld = people.reduce((total, person) => total + (ledger.held[person.id] ?? 0), 0);
  const totalNet = people.reduce((total, person) => total + (ledger.net[person.id] ?? 0), 0);
  const settlementCell = (net: number): Cell[] => {
    const amount = toSettlementCurrency(net, balances);
    return amount === undefined ? [] : [{ amount, currency: settlementCurrency }];
  };
  return [
    [
      'Person',
      'Status',
      `Net (${currency})`,
      `Spent (${currency})`,
      ...(balances.cash ? [`Holds group cash (${currency})`, `Net plus cash held (${currency})`] : []),
      ...(settlementRate ? [`Net (${settlementCurrency})`] : []),
    ],
    ...people.map((person): Cell[] => {
      const net = ledger.net[person.id] ?? 0;
      return [
        person.name,
        net > 0 ? 'gets back' : net < 0 ? 'owes' : 'settled',
        { amount: net, currency },
        { amount: ledger.spent[person.id] ?? 0, currency },
        ...cashCells(ledger.held[person.id] ?? 0, net),
        ...settlementCell(net),
      ];
    }),
    ['Total', undefined, { amount: totalNet, currency }, { amount: ledger.totalSpent, currency }, ...cashCells(totalHeld, totalNet)],
  ];
}

function paymentRows({ trip, people, ledger, payments }: TripBalances, entries: Entry[]): Cell[][] {
  const nameOf = nameLookup(people);
  const paid = entries.flatMap((entry): Cell[][] => {
    if (entry.kind !== 'transfer' || !entry.isSettlement) return [];
    const value = ledger.shares[entry.id]?.find((share) => share.personId === entry.from)?.put;
    return [
      [
        'paid',
        entry.date,
        nameOf(entry.from),
        nameOf(entry.to),
        entry,
        entry.currency,
        value === undefined ? undefined : { amount: value, currency: trip.currency },
      ],
    ];
  });
  const suggested = payments.map((payment): Cell[] => [
    'to pay',
    undefined,
    nameOf(payment.from),
    nameOf(payment.to),
    payment,
    payment.currency,
    { amount: payment.tripAmount, currency: trip.currency },
  ]);
  const blocked: Cell[][] =
    ledger.problems.length > 0 ? [['Payments are not suggested until the entries that are not counted are fixed']] : [];
  return [
    ['Status', 'Date', 'From', 'To', 'Amount', 'Currency', `Value (${trip.currency})`],
    ...paid,
    ...suggested,
    ...blocked,
  ];
}

export function tripSheets(trip: Trip, people: Person[], entries: Entry[]): Sheet[] {
  const balances = tripBalances(trip, { people, entries });
  return [
    { name: 'Entries', rows: entryTable(trip, people, entries) },
    { name: 'Balances', rows: balanceRows(balances) },
    { name: 'Payments', rows: paymentRows(balances, entries) },
  ];
}
