import {
  computeGroupCash, computeLedger, fromTripCurrency, resolveRates, suggestSettlements, toTripCurrency,
} from '@splitrek/core';
import type { Currency, GroupCash, Id, Ledger, Minor, Person, Rate, RateSource, Trip, TripState } from '@splitrek/core';

import { isCashInUse } from '../cash/cash.ts';

export interface PlannedPayment {
  from: Id;
  to: Id;
  tripAmount: Minor;
  amount: Minor;
  currency: Currency;
}

export interface TripBalances {
  trip: Trip;
  people: Person[];
  ledger: Ledger;
  settlementRate: { rate: Rate; source: RateSource } | undefined;
  isMissingSettlementRate: boolean;
  payments: PlannedPayment[];
  /** Missing when the trip never used group cash. */
  cash: GroupCash | undefined;
  /** Trip-currency value, or 0 without a rate, which is how the ledger counts held cash. */
  valueInTrip: (amount: Minor, currency: Currency) => Minor;
}

export function toSettlementCurrency(amount: Minor, balances: TripBalances): Minor | undefined {
  const { trip, settlementRate } = balances;
  return settlementRate && fromTripCurrency(amount, trip.settlementCurrency, trip.currency, settlementRate.rate);
}

export function tripBalances(trip: Trip, { people, entries }: Pick<TripState, 'people' | 'entries'>): TripBalances {
  const ledger = computeLedger(trip, people, entries);
  const isSameCurrency = trip.settlementCurrency === trip.currency;
  const rates = resolveRates(trip, people, entries);
  const settlementRate = isSameCurrency ? undefined : rates[trip.settlementCurrency];
  const balances: TripBalances = {
    trip,
    people,
    ledger,
    settlementRate,
    isMissingSettlementRate: !isSameCurrency && !settlementRate,
    payments: [],
    cash: isCashInUse(entries) ? computeGroupCash(people, entries) : undefined,
    valueInTrip: (amount, currency) => {
      const rate = rates[currency]?.rate;
      return rate ? toTripCurrency(amount, currency, trip.currency, rate) : 0;
    },
  };
  if (ledger.problems.length > 0) return balances;

  const payments = suggestSettlements(ledger.net).map(({ from, to, amount: tripAmount }): PlannedPayment => {
    const converted = toSettlementCurrency(tripAmount, balances);
    // A tiny debt can round to zero abroad, and a zero transfer is not a valid entry.
    return converted
      ? { from, to, tripAmount, amount: converted, currency: trip.settlementCurrency }
      : { from, to, tripAmount, amount: tripAmount, currency: trip.currency };
  });
  return { ...balances, payments };
}
