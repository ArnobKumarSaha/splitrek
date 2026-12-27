import { formatAmount } from '@splitrek/core';
import type { Currency, Entry, Id, LedgerProblem, Minor, Payment, Person } from '@splitrek/core';

export type NameOf = (id: Id) => string;

export const kindLabels: Record<Entry['kind'], string> = {
  expense: 'Expense',
  transfer: 'Transfer',
  exchange: 'Exchange',
  refund: 'Refund',
};

export function nameLookup(people: Person[]): NameOf {
  const names = new Map(people.map((person) => [person.id, person.name]));
  return (id) => names.get(id) ?? 'Unknown person';
}

export const money = (amount: Minor, currency: Currency) => `${formatAmount(amount, currency)} ${currency}`;

export const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`;

export const entryTitle = (entry: Entry) => entry.title.trim() || kindLabels[entry.kind];

function paymentTotals(payments: Payment[]): string[] {
  const totals = new Map<Currency, Minor>();
  for (const { amount, currency } of payments) totals.set(currency, (totals.get(currency) ?? 0) + amount);
  return [...totals].map(([currency, amount]) => money(amount, currency));
}

export function entryAmounts(entry: Entry): string[] {
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return paymentTotals(entry.payments);
    case 'transfer':
      return [money(entry.amount, entry.currency)];
    case 'exchange':
      return [...paymentTotals(entry.given), ...paymentTotals(entry.received).map((text) => `→ ${text}`)];
  }
}

function payerNames(payments: Payment[], nameOf: NameOf): string {
  const names = [...new Set(payments.map((payment) => payment.personId))].map(nameOf);
  return names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} others` : names.join(', ');
}

export function entryPeopleText(entry: Entry, nameOf: NameOf): string {
  switch (entry.kind) {
    case 'expense':
      return `Paid by ${payerNames(entry.payments, nameOf)}`;
    case 'refund':
      return `Refund to ${payerNames(entry.payments, nameOf)}`;
    case 'transfer':
      return `${nameOf(entry.from)} gave ${nameOf(entry.to)}`;
    case 'exchange':
      return `Exchange by ${payerNames(entry.given, nameOf)}`;
  }
}

export function problemText(problem: LedgerProblem): string {
  switch (problem.type) {
    case 'missingRate':
      return `No exchange rate for ${problem.currency}`;
    case 'invalidAmount':
      return 'An amount is missing or not valid';
    case 'noPayer':
      return 'Nobody is marked as paying';
    case 'noParticipants':
      return 'Nobody is marked as sharing it';
    case 'unknownPerson':
      return 'Includes someone who is not in this trip';
    case 'splitTotalMismatch':
      return 'The shares do not add up to the total';
    case 'splitNeedsOneCurrency':
      return 'This split works only when everyone paid in one currency';
    case 'samePerson':
      return 'Giver and receiver are the same person';
    case 'exchangeSideNeedsOneCurrency':
      return 'Each side of an exchange needs a single currency';
    case 'exchangeNeedsTwoCurrencies':
      return 'Both sides of the exchange use the same currency';
  }
}

export function dayLabel(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return date;
  return day.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
