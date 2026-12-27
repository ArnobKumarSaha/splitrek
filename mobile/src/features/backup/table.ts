import { computeLedger, entryCashChanges, formatAmount, splitPeople } from '@splitrek/core';
import type { Currency, Entry, Minor, Payment, Person, Trip } from '@splitrek/core';

import { entryTitle, kindName, nameLookup, problemText } from '../balances/wording.ts';
import { isCashInUse } from '../cash/cash.ts';

export interface AmountCell {
  amount: Minor;
  currency: Currency;
}

export type Cell = string | AmountCell | undefined;

export const decimalText = ({ amount, currency }: AmountCell) => formatAmount(amount, currency).replaceAll(',', '');

function paidPayments(entry: Entry): Payment[] {
  switch (entry.kind) {
    case 'expense':
      return entry.payments;
    case 'refund':
      return entry.payments.map((payment) => ({ ...payment, amount: -payment.amount }));
    case 'transfer':
      return [{ personId: entry.from, amount: entry.amount, currency: entry.currency }];
    case 'exchange':
      return entry.given;
    case 'pool':
      return entry.contributions.map(({ personId, amount }) => ({ personId, amount, currency: entry.currency }));
  }
}

type NameOf = (id: string) => string;

const amountsText = (lines: Payment[], nameOf: NameOf) =>
  lines.map((line) => `${nameOf(line.personId)} ${decimalText(line)} ${line.currency}`).join('; ');

const howNames = { cash: 'cash', atm: 'ATM', exchange: 'exchange' };

function howBrought(entry: Entry, nameOf: NameOf): string {
  if (entry.kind !== 'pool') return '';
  return entry.contributions
    .map(({ personId, how, given }) =>
      [nameOf(personId), howNames[how], given && `of ${decimalText(given)} ${given.currency}`].filter(Boolean).join(' '),
    )
    .join('; ');
}

function receivers(entry: Entry, nameOf: NameOf): string {
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return [...new Set(splitPeople(entry.split))].map(nameOf).join('; ');
    case 'transfer':
      return nameOf(entry.to);
    case 'exchange':
      return amountsText(entry.received, nameOf);
    case 'pool':
      return amountsText(entry.holders.map((holder) => ({ ...holder, currency: entry.currency })), nameOf);
  }
}

export function entryTable(trip: Trip, people: Person[], entries: Entry[]): Cell[][] {
  const ledger = computeLedger(trip, people, entries);
  const nameOf = nameLookup(people);
  const inTrip = (amount: Minor): AmountCell => ({ amount, currency: trip.currency });
  const showsCash = isCashInUse(entries);
  const header = [
    'Date',
    'Kind',
    'Title',
    'Category',
    'Paid by',
    'Amount',
    'Currency',
    'For',
    `Value (${trip.currency})`,
    ...people.map((person) => `${person.name} net (${trip.currency})`),
    ...(showsCash ? ['How cash was brought', 'Group cash change'] : []),
    'Needs info',
    'Note',
    'Not counted because',
  ];

  const rows = entries.map((entry): Cell[] => {
    const paid = paidPayments(entry);
    const shares = ledger.shares[entry.id];
    const problems = ledger.problems.filter((problem) => problem.entryId === entry.id);
    return [
      entry.date,
      kindName(entry),
      entryTitle(entry),
      entry.category,
      paid.map((payment) => nameOf(payment.personId)).join('; '),
      paid.length === 1 ? paid[0] : paid.map(decimalText).join('; '),
      paid.map((payment) => payment.currency).join('; '),
      receivers(entry, nameOf),
      shares && inTrip(shares.reduce((total, share) => total + share.put, 0)),
      ...people.map((person) => {
        if (!shares) return undefined;
        const share = shares.find((candidate) => candidate.personId === person.id);
        return inTrip(share ? share.put - share.received : 0);
      }),
      ...(showsCash ? [howBrought(entry, nameOf), amountsText(entryCashChanges(entry), nameOf)] : []),
      entry.needsInfo ? 'yes' : undefined,
      entry.note,
      problems.map(problemText).join('; '),
    ];
  });
  return [header, ...rows];
}
