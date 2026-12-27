import { parseRate, validateEntry } from '@splitrek/core';
import type {
  BillItem, Currency, Entry, EntryProblem, Holding, Id, Minor, Payment, Person, RateString, Split, Transfer, Trip,
} from '@splitrek/core';

import { heldAmount } from '../cash/cash.ts';
import type { CashView } from '../cash/cash.ts';
import { isValidDate } from './dates.ts';
import { amountMessage, amountText, errorKey, nextKey, readAmount } from './draftFields.ts';
import type { DraftErrors } from './draftFields.ts';
import { newPoolDraft, poolToDraft, readPool, withDefaultHolders } from './poolDraft.ts';
import type { PoolDraft } from './poolDraft.ts';

export { errorKey, readAmount } from './draftFields.ts';
export type { DraftErrors } from './draftFields.ts';

export type EntryKind = Entry['kind'];
export type SplitMode = Split['mode'];

export interface PaymentDraft {
  key: string;
  personId: Id;
  amount: string;
  currency: Currency;
  isGroupCash: boolean;
  /** Until then the source follows from what the person holds. */
  isSourceChosen: boolean;
}

export interface ItemDraft {
  key: string;
  label: string;
  amount: string;
  people: Id[];
}

export interface Draft {
  kind: EntryKind;
  title: string;
  date: string;
  category: string;
  note: string;
  needsInfo: boolean;
  /** A transfer uses only the first row, as its giver. */
  payments: PaymentDraft[];
  to: Id;
  fromGroupCash: boolean;
  toGroupCash: boolean;
  pool: PoolDraft;
  given: PaymentDraft[];
  received: PaymentDraft[];
  splitMode: SplitMode;
  equalPeople: Id[];
  weights: Record<Id, string>;
  exact: Record<Id, string>;
  items: ItemDraft[];
  rates: Record<Currency, string>;
}

export interface EntryIdentity {
  id: Id;
  tripId: Id;
  createdAt: number;
}

export const newPayment = (currency: Currency, personId: Id = ''): PaymentDraft => ({
  key: nextKey(),
  personId,
  amount: '',
  currency,
  isGroupCash: false,
  isSourceChosen: false,
});

export const newItem = (people: Id[] = []): ItemDraft => ({ key: nextKey(), label: '', amount: '', people });

// Comma-decimal phone keypads have no dot key. "1,250" is ambiguous, so it stays invalid.
const withDecimalDot = (text: string) => text.trim().replace(/^(0*),(\d+)$|^(\d+),(\d{1,2})$/, '$1$3.$2$4');

const readRate = (text: string): RateString | null => {
  const rate = withDecimalDot(text);
  return parseRate(rate) ? rate : null;
};

export const readWeight = (text: string): number | null => {
  const weight = Number(text.trim());
  return /^\d+$/.test(text.trim()) && Number.isSafeInteger(weight) ? weight : null;
};

const foreignTo = (currency: Currency, currencies: Currency[]): Currency =>
  currencies.find((candidate) => candidate !== currency) ?? (currency === 'USD' ? 'EUR' : 'USD');

export function newDraft(kind: EntryKind, trip: Trip, people: Person[], currencies: Currency[], date: string): Draft {
  const ids = people.map((person) => person.id);
  const onlyPerson = ids.length === 1 ? ids[0] : undefined;
  const foreign = currencies.find((currency) => currency !== trip.currency) ?? trip.currency;
  return {
    kind,
    title: '',
    date,
    category: '',
    note: '',
    needsInfo: false,
    payments: [newPayment(trip.currency, onlyPerson)],
    to: '',
    fromGroupCash: false,
    toGroupCash: false,
    pool: newPoolDraft(trip.currency, foreignTo(trip.currency, currencies), onlyPerson),
    given: [newPayment(foreign, onlyPerson)],
    received: [newPayment(trip.currency, onlyPerson)],
    splitMode: 'equal',
    equalPeople: ids,
    weights: {},
    exact: {},
    items: [],
    rates: {},
  };
}

const toPaymentDraft = (payment: Payment): PaymentDraft => ({
  key: nextKey(),
  personId: payment.personId,
  amount: amountText(payment.amount, payment.currency),
  currency: payment.currency,
  isGroupCash: payment.isGroupCash ?? false,
  isSourceChosen: true,
});

const mapValues = <T, R>(record: Record<string, T>, map: (value: T) => R): Record<string, R> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, map(value)]));

function splitToDraft(split: Split, currency: Currency): Partial<Draft> {
  switch (split.mode) {
    case 'equal':
      return { splitMode: 'equal', equalPeople: split.people };
    case 'weights':
      return { splitMode: 'weights', weights: mapValues(split.weights, String) };
    case 'exact':
      return { splitMode: 'exact', exact: mapValues(split.amounts, (amount) => amountText(amount, currency)) };
    case 'items':
      return {
        splitMode: 'items',
        items: split.items.map((item) => ({ ...item, key: nextKey(), amount: amountText(item.amount, currency) })),
      };
  }
}

export function entryToDraft(entry: Entry, trip: Trip, people: Person[]): Draft {
  const draft: Draft = {
    ...newDraft(entry.kind, trip, people, [], entry.date),
    title: entry.title,
    category: entry.category ?? '',
    note: entry.note ?? '',
    needsInfo: entry.needsInfo ?? false,
  };
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return {
        ...draft,
        payments: entry.payments.length > 0 ? entry.payments.map(toPaymentDraft) : draft.payments,
        ...splitToDraft(entry.split, entry.payments[0]?.currency ?? trip.currency),
        rates: { ...entry.rates },
      };
    case 'transfer':
      return {
        ...draft,
        payments: [toPaymentDraft({ personId: entry.from, amount: entry.amount, currency: entry.currency })],
        to: entry.to,
        fromGroupCash: entry.fromGroupCash ?? false,
        toGroupCash: entry.toGroupCash ?? false,
      };
    case 'exchange':
      return { ...draft, given: entry.given.map(toPaymentDraft), received: entry.received.map(toPaymentDraft) };
    case 'pool':
      return { ...draft, pool: poolToDraft(entry, foreignTo(entry.currency, [trip.currency])) };
  }
}

export function withSplitMode(draft: Draft, splitMode: SplitMode): Draft {
  if (splitMode === 'weights' && Object.keys(draft.weights).length === 0) {
    return { ...draft, splitMode, weights: Object.fromEntries(draft.equalPeople.map((id) => [id, '1'])) };
  }
  if (splitMode === 'items' && draft.items.length === 0) return { ...draft, splitMode, items: [newItem()] };
  return { ...draft, splitMode };
}

export const currenciesOf = (payments: { currency: Currency }[]): Currency[] => [
  ...new Set(payments.map((payment) => payment.currency)),
];

export const isBlankItem = (item: ItemDraft) => item.label.trim() === '' && item.amount.trim() === '';

/** Fills in what the user has not decided yet: which money was used, and who keeps collected cash. */
export function withDefaults(draft: Draft, holdings: Holding[], lastHolders: Id[]): Draft {
  const withSource = (row: PaymentDraft): PaymentDraft =>
    row.isSourceChosen ? row : { ...row, isGroupCash: heldAmount(holdings, row.personId, row.currency) > 0 };
  const given = draft.given.map(withSource);
  // Exchanged group cash stays group cash, although nobody holds the new currency yet.
  const isCashGiven = given.some((row) => row.isGroupCash);
  return {
    ...draft,
    payments: draft.payments.map(withSource),
    given,
    received: draft.received.map((row) =>
      row.isSourceChosen || !isCashGiven ? withSource(row) : { ...row, isGroupCash: row.personId !== '' },
    ),
    pool: withDefaultHolders(draft.pool, lastHolders),
  };
}

function draftCashChange(draft: Draft, personId: Id, currency: Currency): Minor {
  const total = (rows: PaymentDraft[], sign: number, isCash = (row: PaymentDraft) => row.isGroupCash) =>
    rows
      .filter((row) => row.personId === personId && row.currency === currency && isCash(row))
      .reduce((acc, row) => acc + sign * (readAmount(row.amount, currency) ?? 0), 0);
  switch (draft.kind) {
    case 'expense':
      return total(draft.payments, -1);
    case 'refund':
      return total(draft.payments, 1);
    case 'exchange':
      return total(draft.given, -1) + total(draft.received, 1);
    case 'transfer': {
      const [payment] = draft.payments;
      if (!payment) return 0;
      const received = draft.toGroupCash ? total([{ ...payment, personId: draft.to }], 1, () => true) : 0;
      return received + total([payment], -1, () => draft.fromGroupCash);
    }
    case 'pool':
      return 0;
  }
}

export function draftCashView(draft: Draft, holdings: Holding[], personId: Id, currency: Currency): CashView {
  const held = heldAmount(holdings, personId, currency);
  return { held, after: held + draftCashChange(draft, personId, currency) };
}

function readPayments(rows: PaymentDraft[], whoMessage: string, errors: DraftErrors): Payment[] {
  return rows.map(({ key, personId, amount: text, currency, isGroupCash }) => {
    const amount = readAmount(text, currency);
    if (!amount) errors[errorKey.amount(key)] = amountMessage(currency, false);
    if (!personId) errors[errorKey.person(key)] = whoMessage;
    return { personId, amount: amount ?? 0, currency, ...(isGroupCash && { isGroupCash }) };
  });
}

function readRecord(
  texts: Record<Id, string>,
  read: (text: string) => number | null,
  toKey: (personId: Id) => string,
  message: string,
  errors: DraftErrors,
): Record<Id, number> {
  const values: Record<Id, number> = {};
  for (const [personId, text] of Object.entries(texts)) {
    if (text.trim() === '') continue;
    const value = read(text);
    if (value === null) errors[toKey(personId)] = message;
    else values[personId] = value;
  }
  return values;
}

function readItems(items: ItemDraft[], currency: Currency, errors: DraftErrors): BillItem[] {
  return items.filter((item) => !isBlankItem(item)).map((item) => {
    const amount = readAmount(item.amount, currency);
    if (amount === null) errors[errorKey.amount(item.key)] = amountMessage(currency, true);
    if (item.people.length === 0) errors[errorKey.itemPeople(item.key)] = 'Choose who this item was for';
    return { label: item.label.trim(), amount: amount ?? 0, people: item.people };
  });
}

export function readSplit(draft: Draft, errors: DraftErrors): Split {
  const currency = draft.payments[0]?.currency ?? '';
  switch (draft.splitMode) {
    case 'equal':
      return { mode: 'equal', people: draft.equalPeople };
    case 'weights':
      return {
        mode: 'weights',
        weights: readRecord(draft.weights, readWeight, errorKey.weight, 'Use a whole number, such as 2', errors),
      };
    case 'exact':
      return {
        mode: 'exact',
        amounts: readRecord(
          draft.exact, (text) => readAmount(text, currency), errorKey.exact, amountMessage(currency, true), errors,
        ),
      };
    case 'items':
      return { mode: 'items', items: readItems(draft.items, currency, errors) };
  }
}

export function readRates(draft: Draft, trip: Trip, errors: DraftErrors): Record<Currency, RateString> {
  const rates: Record<Currency, RateString> = {};
  for (const currency of currenciesOf(draft.payments)) {
    const text = draft.rates[currency]?.trim() ?? '';
    if (currency === trip.currency || text === '') continue;
    const rate = readRate(text);
    if (rate) rates[currency] = rate;
    else errors[errorKey.rate(currency)] = 'Enter a rate above 0, such as 299 or 0.405';
  }
  return rates;
}

/** The fixed trip value only describes the amount it was recorded with. */
export function keptTripAmount(draft: Draft, original: Entry | undefined): Minor | undefined {
  const payment = draft.payments[0];
  if (draft.kind !== 'transfer' || original?.kind !== 'transfer' || payment?.currency !== original.currency) return undefined;
  return readAmount(payment.amount, payment.currency) === original.amount ? original.tripAmount : undefined;
}

function readTransfer(draft: Draft, original: Entry | undefined, errors: DraftErrors) {
  const [payment] = readPayments(draft.payments.slice(0, 1), 'Choose who gave the money', errors);
  if (!draft.to) errors.to = 'Choose who received the money';
  const tripAmount = keptTripAmount(draft, original);
  const isSettlement = original?.kind === 'transfer' ? original.isSettlement : undefined;
  return {
    kind: 'transfer',
    from: payment?.personId ?? '',
    to: draft.to,
    amount: payment?.amount ?? 0,
    currency: payment?.currency ?? '',
    ...(isSettlement !== undefined && { isSettlement }),
    ...(tripAmount !== undefined && { tripAmount }),
    ...(draft.fromGroupCash && { fromGroupCash: true }),
    ...(draft.toGroupCash && { toGroupCash: true }),
  } satisfies Partial<Transfer>;
}

function readBody(draft: Draft, trip: Trip, original: Entry | undefined, errors: DraftErrors) {
  switch (draft.kind) {
    case 'expense':
    case 'refund': {
      const who = draft.kind === 'expense' ? 'Choose who paid' : 'Choose who got the money back';
      const rates = readRates(draft, trip, errors);
      return {
        kind: draft.kind,
        payments: readPayments(draft.payments, who, errors),
        split: readSplit(draft, errors),
        ...(Object.keys(rates).length > 0 && { rates }),
      };
    }
    case 'transfer':
      return readTransfer(draft, original, errors);
    case 'exchange':
      return {
        kind: draft.kind,
        given: readPayments(draft.given, 'Choose who gave this money', errors),
        received: readPayments(draft.received, 'Choose who received this money', errors),
      };
    case 'pool':
      return readPool(draft.pool, errors);
  }
}

export function errorSummary(errors: DraftErrors): string {
  const messages = Object.values(errors);
  if (messages.length < 2) return messages[0] ?? '';
  return `${messages.length} things to fix above. First: ${messages[0]}`;
}

const isMixed = (payments: { currency: Currency }[]) => currenciesOf(payments).length > 1;

function problemError(problem: EntryProblem, draft: Draft): [string, string] {
  switch (problem) {
    case 'noPayer':
      return ['form', 'Add at least one person on each side'];
    case 'noParticipants':
      return ['split', 'Choose at least one person to share this'];
    case 'splitTotalMismatch':
      return ['split', 'The parts must add up to the total'];
    case 'splitNeedsOneCurrency':
      return ['split', 'Use one currency for every payer, or split equally or by shares'];
    case 'samePerson':
      return ['to', 'Choose someone other than the giver'];
    case 'exchangeSideNeedsOneCurrency':
      return [isMixed(draft.given) ? 'given' : 'received', 'Everyone on this side must use the same currency'];
    case 'exchangeNeedsTwoCurrencies':
      return ['received', 'The two sides must be in different currencies'];
    case 'noHolder':
      return ['holders', 'Choose who keeps the cash'];
    case 'holdersTotalMismatch':
      return ['holders', 'What people keep must add up to the total'];
    case 'unknownPerson':
      return ['form', 'Someone on this entry was removed from the trip. Choose other people'];
    case 'invalidAmount':
      return ['form', 'One of the amounts is not valid'];
  }
}

export const isHandoverDraft = (draft: Draft) => draft.kind === 'transfer' && draft.fromGroupCash && draft.toGroupCash;

const defaultTitles: Partial<Record<EntryKind, string>> = {
  transfer: 'Transfer',
  exchange: 'Exchange',
  pool: 'Collect cash',
};

export function draftToEntry(
  draft: Draft,
  trip: Trip,
  people: Person[],
  identity: EntryIdentity,
  original?: Entry,
): { entry: Entry | null; errors: DraftErrors } {
  const bodyErrors: DraftErrors = {};
  const title = draft.title.trim() || (isHandoverDraft(draft) ? 'Cash handover' : (defaultTitles[draft.kind] ?? ''));
  const category = draft.category.trim();
  const note = draft.note.trim();
  const entry: Entry = {
    id: identity.id,
    tripId: identity.tripId,
    createdAt: identity.createdAt,
    title,
    date: draft.date.trim(),
    ...(category && { category }),
    ...(note && { note }),
    ...(draft.needsInfo && { needsInfo: true }),
    ...readBody(draft, trip, original, bodyErrors),
  };
  if (Object.keys(bodyErrors).length === 0) {
    for (const problem of validateEntry(entry, new Set(people.map((person) => person.id)))) {
      const [key, message] = problemError(problem, draft);
      bodyErrors[key] ??= message;
    }
  }
  const errors: DraftErrors = {
    ...bodyErrors,
    ...(!title && { title: 'Say what it was for' }),
    ...(!isValidDate(entry.date) && { date: 'Choose a date' }),
  };
  return { entry: Object.keys(errors).length === 0 ? entry : null, errors };
}
