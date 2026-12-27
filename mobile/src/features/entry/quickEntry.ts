import { parseQuickEntry } from '@splitrek/core';
import type { Currency, Person, QuickEntry, QuickEntryIssue, Trip } from '@splitrek/core';

import { localToday } from './dates';
import { newPayment } from './draft';
import type { Draft } from './draft';
import { amountText } from './draftFields';

export const readQuickEntry = (text: string, trip: Trip, people: Person[], currencies: Currency[]): QuickEntry =>
  parseQuickEntry(text, { people, currencies: [trip.currency, ...currencies], today: localToday() });

export function quickDraft(draft: Draft, { title, date, payments, sharers }: QuickEntry): Draft {
  const rows = payments.map(({ personId, amount, currency }) => ({
    ...newPayment(currency, personId ?? ''),
    amount: amountText(amount, currency),
  }));
  return {
    ...draft,
    title,
    date,
    payments: rows.length > 0 ? rows : draft.payments,
    equalPeople: sharers ?? draft.equalPeople,
  };
}

export function issueText(issue: QuickEntryIssue): string {
  switch (issue.type) {
    case 'noAmount':
      return 'No amount found.';
    case 'noPayer':
      return 'It does not say who paid.';
    case 'badAmount':
      return `“${issue.text}” is not a valid amount.`;
    case 'badDate':
      return `“${issue.text}” is not a real date, so today is used.`;
    case 'unknownCurrency':
      return `“${issue.text}” is not a currency of this trip. Check the currency of the amount.`;
    case 'amountWithoutPerson':
      return `“${issue.text}” has no payer next to it.`;
    case 'personWithoutAmount':
      return `“${issue.text}” has no amount next to it.`;
    case 'severalPeople':
      return `“${issue.text}” matches more than one person.`;
    case 'unclearSharers':
      return `Could not read who shares it: “${issue.text}”. Everyone is selected.`;
  }
}
