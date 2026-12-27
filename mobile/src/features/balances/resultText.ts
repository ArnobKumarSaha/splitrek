import { rateToNumber } from '@splitrek/core';

import type { TripBalances } from './settlement.ts';
import { money, nameLookup } from './wording.ts';

export const paymentsHeading = (payments: number) =>
  payments === 1 ? '1 payment settles everything' : `${payments} payments settle everything`;

export function rateText({ trip, settlementRate }: TripBalances): string | undefined {
  if (!settlementRate) return undefined;
  const rate = Number(rateToNumber(settlementRate.rate).toPrecision(6));
  return `1 ${trip.settlementCurrency} = ${rate} ${trip.currency}`;
}

export function holdersText({ cash, people }: TripBalances): string | undefined {
  const nameOf = nameLookup(people);
  const holders = cash?.holdings.filter((holding) => holding.amount > 0) ?? [];
  if (holders.length === 0) return undefined;
  const list = holders.map(({ personId, amount, currency }) => `${nameOf(personId)} ${money(amount, currency)}`).join(', ');
  return `Holders keep the group cash they still have, and it is already counted here: ${list}.`;
}

/** Plain text for a chat, where friends may not have the app. */
export function resultText(balances: TripBalances): string {
  const { trip, people, payments, ledger } = balances;
  const nameOf = nameLookup(people);
  const lines = payments.map(({ from, to, amount, currency, tripAmount }) => {
    const worth = currency === trip.currency ? '' : ` (worth ${money(tripAmount, trip.currency)})`;
    return `• ${nameOf(from)} pays ${nameOf(to)} ${money(amount, currency)}${worth}`;
  });
  return [
    `${trip.name}: who pays whom`,
    lines.join('\n'),
    [`Total spent: ${money(ledger.totalSpent, trip.currency)}`, rateText(balances), holdersText(balances)].filter(Boolean).join('\n'),
  ].join('\n\n');
}
