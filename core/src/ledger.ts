import { allocate, currencyDecimals, parseRate, toTripCurrency } from './money.ts';
import type { Rate } from './money.ts';
import type { Currency, Entry, Exchange, Id, Minor, Payment, Person, RateString, Split, Trip } from './types.ts';
import { validateEntry } from './validate.ts';
import type { EntryProblem } from './validate.ts';

export type RateSource = 'manual' | 'exchange' | 'market';

export interface EntryShare {
  personId: Id;
  put: Minor;
  received: Minor;
}

export type LedgerProblem =
  | { entryId: Id; type: 'missingRate'; currency: Currency }
  | { entryId: Id; type: EntryProblem };

export interface Ledger {
  /** Positive means the person gets money back. Trip currency. */
  net: Record<Id, Minor>;
  /** Value each person consumed, personal spending included. Trip currency. */
  spent: Record<Id, Minor>;
  totalSpent: Minor;
  shares: Record<Id, EntryShare[]>;
  /** Entries listed here are left out of every total, so do not settle until it is empty. */
  problems: LedgerProblem[];
}

const sumPayments = (payments: Payment[]) => payments.reduce((acc, payment) => acc + payment.amount, 0);

function isUsableExchange(entry: Entry, people: ReadonlySet<Id>): entry is Exchange {
  return entry.kind === 'exchange' && validateEntry(entry, people).length === 0;
}

/** Order: manual, then the group's own exchanges (weighted average), then market. */
export function resolveRates(
  trip: Trip,
  people: Person[],
  entries: Entry[],
): Record<Currency, { rate: Rate; source: RateSource }> {
  const result: Record<Currency, { rate: Rate; source: RateSource }> = {};
  const addAll = (rates: Record<Currency, RateString>, source: RateSource) => {
    for (const [currency, text] of Object.entries(rates)) {
      const rate = parseRate(text);
      if (rate) result[currency] = { rate, source };
    }
  };
  addAll(trip.marketRates, 'market');

  const ids = new Set(people.map((person) => person.id));
  const totals: Record<Currency, { trip: Minor; foreign: Minor }> = {};
  for (const entry of entries) {
    if (!isUsableExchange(entry, ids)) continue;
    const sides = [entry.given, entry.received];
    const tripSide = sides.find((side) => side[0]?.currency === trip.currency);
    const foreignSide = sides.find((side) => side[0]?.currency !== trip.currency);
    const foreign = foreignSide?.[0]?.currency;
    if (!tripSide || !foreignSide || !foreign) continue;
    const total = (totals[foreign] ??= { trip: 0, foreign: 0 });
    total.trip += sumPayments(tripSide);
    total.foreign += sumPayments(foreignSide);
  }
  for (const [currency, total] of Object.entries(totals)) {
    result[currency] = { rate: rateFromTotals(total.trip, trip.currency, total.foreign, currency), source: 'exchange' };
  }

  addAll(trip.manualRates, 'manual');
  result[trip.currency] = { rate: { num: 1n, den: 1n }, source: 'manual' };
  return result;
}

function rateFromTotals(tripAmount: Minor, trip: Currency, foreignAmount: Minor, foreign: Currency): Rate {
  return {
    num: BigInt(tripAmount) * 10n ** BigInt(currencyDecimals(foreign)),
    den: BigInt(foreignAmount) * 10n ** BigInt(currencyDecimals(trip)),
  };
}

function splitWeights(split: Split): [Id, number][] {
  switch (split.mode) {
    case 'equal':
      return [...new Set(split.people)].map((id) => [id, 1]);
    case 'weights':
      return Object.entries(split.weights);
    case 'exact':
      return Object.entries(split.amounts);
    case 'items': {
      const amounts = new Map<Id, Minor>();
      for (const item of split.items) {
        const people = [...new Set(item.people)];
        const parts = allocate(item.amount, people.map(() => 1));
        people.forEach((id, index) => amounts.set(id, (amounts.get(id) ?? 0) + (parts[index] ?? 0)));
      }
      return [...amounts];
    }
  }
}

class MissingRate extends Error {
  readonly currency: Currency;
  constructor(currency: Currency) {
    super(`no rate for ${currency}`);
    this.currency = currency;
  }
}

type Convert = (amount: Minor, currency: Currency) => Minor;

function entryShares(entry: Entry, trip: Trip, convert: Convert): EntryShare[] {
  const shares = new Map<Id, EntryShare>();
  const add = (personId: Id, side: 'put' | 'received', amount: Minor) => {
    const share = shares.get(personId) ?? { personId, put: 0, received: 0 };
    share[side] += amount;
    shares.set(personId, share);
  };
  const addAllocated = (side: 'put' | 'received', total: Minor, weights: [Id, number][]) => {
    const parts = allocate(total, weights.map(([, weight]) => weight));
    weights.forEach(([id], index) => add(id, side, parts[index] ?? 0));
  };
  const paymentWeights = (payments: Payment[]) =>
    payments.map((payment): [Id, number] => [payment.personId, payment.amount]);

  switch (entry.kind) {
    case 'expense':
    case 'refund': {
      const sign = entry.kind === 'refund' ? -1 : 1;
      let total = 0;
      for (const payment of entry.payments) {
        const value = sign * convert(payment.amount, payment.currency);
        total += value;
        add(payment.personId, 'put', value);
      }
      addAllocated('received', total, splitWeights(entry.split));
      break;
    }
    case 'transfer': {
      const value = entry.tripAmount ?? convert(entry.amount, entry.currency);
      add(entry.from, 'put', value);
      add(entry.to, 'received', value);
      break;
    }
    case 'exchange': {
      // A side already in the trip currency is an exact value; otherwise what was received is.
      const basis = entry.given[0]?.currency === trip.currency ? entry.given : entry.received;
      const total = convert(sumPayments(basis), basis[0]?.currency ?? trip.currency);
      addAllocated('put', total, paymentWeights(entry.given));
      addAllocated('received', total, paymentWeights(entry.received));
      break;
    }
  }
  return [...shares.values()];
}

export function computeLedger(trip: Trip, people: Person[], entries: Entry[]): Ledger {
  const ids = new Set(people.map((person) => person.id));
  const zeros = () => Object.fromEntries(people.map((person) => [person.id, 0]));
  const ledger: Ledger = { net: zeros(), spent: zeros(), totalSpent: 0, shares: {}, problems: [] };
  const tripRates = resolveRates(trip, people, entries);

  for (const entry of entries) {
    const problems = validateEntry(entry, ids);
    if (problems.length > 0) {
      ledger.problems.push(...problems.map((type) => ({ entryId: entry.id, type })));
      continue;
    }
    const ownRates = entry.kind === 'expense' || entry.kind === 'refund' ? entry.rates : undefined;
    const convert: Convert = (amount, currency) => {
      if (currency === trip.currency) return amount;
      const rate = parseRate(ownRates?.[currency] ?? '') ?? tripRates[currency]?.rate;
      if (!rate) throw new MissingRate(currency);
      return toTripCurrency(amount, currency, trip.currency, rate);
    };

    let shares: EntryShare[];
    try {
      shares = entryShares(entry, trip, convert);
    } catch (error) {
      if (!(error instanceof MissingRate)) throw error;
      ledger.problems.push({ entryId: entry.id, type: 'missingRate', currency: error.currency });
      continue;
    }
    ledger.shares[entry.id] = shares;
    const isSpending = entry.kind === 'expense' || entry.kind === 'refund';
    for (const share of shares) {
      ledger.net[share.personId] = (ledger.net[share.personId] ?? 0) + share.put - share.received;
      if (!isSpending) continue;
      ledger.spent[share.personId] = (ledger.spent[share.personId] ?? 0) + share.received;
      ledger.totalSpent += share.received;
    }
  }
  return ledger;
}
