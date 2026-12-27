import { formatAmount } from '@splitrek/core';
import type { Currency, Entry, Id, LedgerProblem, Minor, Person } from '@splitrek/core';

import { isHandover } from '../cash/cash.ts';

export const money = (amount: Minor, currency: Currency) => `${formatAmount(amount, currency)} ${currency}`;

export const netWord = (net: Minor) => (net > 0 ? 'gets back' : net < 0 ? 'owes' : 'settled');

export const netText = (net: Minor, currency: Currency) =>
  net === 0 ? netWord(net) : `${netWord(net)} ${money(Math.abs(net), currency)}`;

export function effectText(effect: Minor, currency: Currency): string {
  if (effect === 0) return 'no change';
  return `${effect > 0 ? '+' : '−'}${money(Math.abs(effect), currency)}`;
}

export const netColor = (net: Minor) => (net > 0 ? 'positive' : net < 0 ? 'negative' : 'muted');

const kindNames: Record<Entry['kind'], string> = {
  expense: 'Expense',
  refund: 'Refund',
  transfer: 'Transfer',
  exchange: 'Exchange',
  pool: 'Collect cash',
};

export function kindName(entry: Entry): string {
  if (entry.kind === 'transfer' && entry.isSettlement) return 'Settlement';
  return isHandover(entry) ? 'Handover' : kindNames[entry.kind];
}

export const entryTitle = (entry: Entry) => entry.title.trim() || kindName(entry);

export function nameLookup(people: Person[]): (id: Id) => string {
  const names = new Map(people.map((person) => [person.id, person.name]));
  return (id) => names.get(id) ?? 'Removed person';
}

const problemTexts: Record<Exclude<LedgerProblem['type'], 'missingRate'>, string> = {
  invalidAmount: 'An amount is not valid',
  noPayer: 'Nobody is set as payer',
  noParticipants: 'Nobody is set to share it',
  unknownPerson: 'It includes a person who was removed from the trip',
  splitTotalMismatch: 'The split does not add up to the amount paid',
  splitNeedsOneCurrency: 'This split needs all payments in one currency',
  samePerson: 'The giver and the receiver are the same person',
  exchangeSideNeedsOneCurrency: 'Each side of an exchange needs a single currency',
  exchangeNeedsTwoCurrencies: 'An exchange needs two different currencies',
  noHolder: 'Nobody is set to keep the cash',
  holdersTotalMismatch: 'What people keep does not add up to the cash collected',
};

export const problemText = (problem: LedgerProblem) =>
  problem.type === 'missingRate' ? `No exchange rate for ${problem.currency}` : problemTexts[problem.type];

export const errorText = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));
