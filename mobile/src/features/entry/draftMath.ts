import { computeLedger, currencyDecimals, entryPeople, formatAmount, rateToNumber } from '@splitrek/core';
import type { Currency, Entry, Expense, Id, Minor, Payment, Person, Rate, Trip } from '@splitrek/core';

import { currenciesOf, keptTripAmount, readAmount, readRates, readSplit } from './draft.ts';
import type { Draft, EntryIdentity, PaymentDraft } from './draft.ts';
import type { ContributionDraft } from './poolDraft.ts';

export const money = (amount: Minor, currency: Currency) => `${formatAmount(amount, currency)} ${currency}`;

const sum = (amounts: Minor[]) => amounts.reduce((acc, amount) => acc + amount, 0);

export function totalsByCurrency(rows: PaymentDraft[]): { currency: Currency; amount: Minor }[] {
  return currenciesOf(rows).map((currency) => ({
    currency,
    amount: sum(rows.filter((row) => row.currency === currency).map((row) => readAmount(row.amount, currency) ?? 0)),
  }));
}

export interface SplitBalance {
  currency: Currency;
  left: Minor;
}

export function splitBalance(draft: Draft): SplitBalance | null {
  const [total, ...others] = totalsByCurrency(draft.payments);
  if (!total || others.length > 0) return null;
  const split = readSplit(draft, {});
  if (split.mode !== 'exact' && split.mode !== 'items') return null;
  const assigned = split.mode === 'exact' ? Object.values(split.amounts) : split.items.map((item) => item.amount);
  return { currency: total.currency, left: total.amount - sum(assigned) };
}

export interface SharePreview {
  currency: Currency;
  amounts: Record<Id, Minor>;
}

/** Null while the entry is too incomplete to divide, or when a mixed-currency entry lacks a rate. */
export function previewShares(
  draft: Draft,
  trip: Trip,
  people: Person[],
  others: Entry[],
  identity: EntryIdentity,
): SharePreview | null {
  const payerId = people[0]?.id;
  if (!payerId) return null;
  const readSplitNow = readSplit(draft, {});
  const split =
    readSplitNow.mode === 'items'
      ? { ...readSplitNow, items: readSplitNow.items.filter((item) => item.people.length > 0) }
      : readSplitNow;
  const totals = totalsByCurrency(draft.payments);
  const currency = totals.length === 1 && totals[0] ? totals[0].currency : trip.currency;

  let payments: Payment[] = totals.map((total) => ({ ...total, personId: payerId }));
  if (split.mode === 'items' || split.mode === 'exact') {
    if (totals.length > 1) return null;
    const parts = split.mode === 'exact' ? Object.values(split.amounts) : split.items.map((item) => item.amount);
    payments = [{ personId: payerId, amount: sum(parts), currency }];
  }
  const entry: Expense = {
    ...identity,
    kind: 'expense',
    title: '',
    date: draft.date,
    payments: payments.filter((payment) => payment.amount > 0),
    split,
    rates: readRates(draft, trip, {}),
  };
  const ledger = computeLedger({ ...trip, currency }, people, totals.length === 1 ? [entry] : [...others, entry]);
  const shares = ledger.shares[entry.id];
  if (!shares) return null;
  const consumers = new Set(entryPeople({ ...entry, payments: [] }));
  return {
    currency,
    amounts: Object.fromEntries(
      shares.filter((share) => consumers.has(share.personId)).map((share) => [share.personId, share.received]),
    ),
  };
}

const formatRateNumber = (value: number) => String(Number(value.toPrecision(6)));

export const describeRate = (rate: Rate, foreign: Currency, trip: Currency) =>
  `1 ${foreign} = ${formatRateNumber(rateToNumber(rate))} ${trip}`;

export function exchangeRateText(draft: Draft): string | null {
  const [given, ...otherGiven] = totalsByCurrency(draft.given);
  const [received, ...otherReceived] = totalsByCurrency(draft.received);
  if (!given || !received || otherGiven.length > 0 || otherReceived.length > 0) return null;
  return pairRateText(given, received);
}

export const contributionRateText = (line: ContributionDraft, currency: Currency): string | null =>
  pairRateText(
    { amount: readAmount(line.givenAmount, line.givenCurrency) ?? 0, currency: line.givenCurrency },
    { amount: readAmount(line.amount, currency) ?? 0, currency },
  );

interface Money {
  amount: Minor;
  currency: Currency;
}

function pairRateText(given: Money, received: Money): string | null {
  if (!given.amount || !received.amount || given.currency === received.currency) return null;
  const units = ({ amount, currency }: Money) => amount / 10 ** currencyDecimals(currency);
  const [base, quote] = units(given) <= units(received) ? [given, received] : [received, given];
  return `1 ${base.currency} = ${formatRateNumber(units(quote) / units(base))} ${quote.currency}`;
}

export function missingRates(
  draft: Draft,
  trip: Trip,
  known: Record<Currency, unknown>,
  original?: Entry,
): Currency[] {
  const isMissing = (currency: Currency) => !known[currency];
  switch (draft.kind) {
    case 'expense':
    case 'refund': {
      const own = readRates(draft, trip, {});
      return currenciesOf(draft.payments).filter((currency) => isMissing(currency) && !own[currency]);
    }
    case 'transfer':
      return keptTripAmount(draft, original) === undefined
        ? currenciesOf(draft.payments.slice(0, 1)).filter(isMissing)
        : [];
    case 'exchange':
      return currenciesOf(draft.given).includes(trip.currency) ? [] : currenciesOf(draft.received).filter(isMissing);
    case 'pool': {
      const { currency, lines } = draft.pool;
      const setsRate = lines.some((line) => line.how === 'exchange' && line.givenCurrency === trip.currency);
      return isMissing(currency) && !setsRate ? [currency] : [];
    }
  }
}

function entryCurrencies(entry: Entry): Currency[] {
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return currenciesOf(entry.payments);
    case 'transfer':
      return [entry.currency];
    case 'exchange':
      return currenciesOf([...entry.given, ...entry.received]);
    case 'pool':
      return [entry.currency, ...entry.contributions.flatMap((line) => (line.given ? [line.given.currency] : []))];
  }
}

export function suggestCurrencies(trip: Trip, entries: Entry[]): Currency[] {
  const counts = new Map<Currency, number>();
  for (const currency of entries.flatMap(entryCurrencies)) counts.set(currency, (counts.get(currency) ?? 0) + 1);
  const used = [...counts].sort(([, a], [, b]) => b - a).map(([currency]) => currency);
  return [...new Set([trip.currency, ...used, trip.settlementCurrency, ...Object.keys(trip.manualRates)])];
}
