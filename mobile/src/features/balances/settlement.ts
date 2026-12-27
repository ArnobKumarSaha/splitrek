import { computeLedger, fromTripCurrency, resolveRates, suggestSettlements } from '@splitrek/core';
import type { Currency, Id, Ledger, Minor, Person, Rate, RateSource, Trip, TripState } from '@splitrek/core';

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
}

export function toSettlementCurrency(amount: Minor, balances: TripBalances): Minor | undefined {
  const { trip, settlementRate } = balances;
  return settlementRate && fromTripCurrency(amount, trip.settlementCurrency, trip.currency, settlementRate.rate);
}

export function tripBalances(trip: Trip, { people, entries }: Pick<TripState, 'people' | 'entries'>): TripBalances {
  const ledger = computeLedger(trip, people, entries);
  const isSameCurrency = trip.settlementCurrency === trip.currency;
  const settlementRate = isSameCurrency ? undefined : resolveRates(trip, people, entries)[trip.settlementCurrency];
  const balances: TripBalances = {
    trip,
    people,
    ledger,
    settlementRate,
    isMissingSettlementRate: !isSameCurrency && !settlementRate,
    payments: [],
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
