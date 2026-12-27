import type { Currency, Entry, Id, Minor, Transfer, Trip } from '@splitrek/core';

import type { TripBalances } from './settlement.ts';
import { money } from './wording.ts';

export interface StatementLine {
  entry: Entry;
  put: Minor;
  received: Minor;
  /** How the entry moved the balance. Group cash someone only holds does not count. */
  effect: Minor;
  /** Trip-currency value of the group cash in hand after the entry. */
  held: Minor;
  balance: Minor;
  usesCash: boolean;
}

export function personStatement(
  personId: Id,
  entries: Entry[],
  { ledger, cash, valueInTrip }: Pick<TripBalances, 'ledger' | 'cash' | 'valueInTrip'>,
): StatementLine[] {
  const lines: StatementLine[] = [];
  const holding = new Map<Currency, Minor>();
  let net = 0;
  let previous = 0;
  for (const entry of entries) {
    const share = ledger.shares[entry.id]?.find((candidate) => candidate.personId === personId);
    const movements = cash?.movements.filter((move) => move.entryId === entry.id && move.personId === personId) ?? [];
    if (!share && movements.length === 0) continue;
    const { put, received } = share ?? { put: 0, received: 0 };
    net += put - received;
    for (const { currency, after } of movements) holding.set(currency, after);
    const held = [...holding].reduce((total, [currency, amount]) => total + valueInTrip(amount, currency), 0);
    const balance = net + held;
    lines.push({ entry, put, received, effect: balance - previous, held, balance, usesCash: movements.length > 0 });
    previous = balance;
  }
  return lines;
}

type NameOf = (id: Id) => string;

function transferDetail(entry: Transfer, isGiver: boolean, nameOf: NameOf): string {
  const other = nameOf(isGiver ? entry.to : entry.from);
  const amount = money(entry.amount, entry.currency);
  if (entry.fromGroupCash && entry.toGroupCash) {
    return isGiver ? `Handed ${amount} group cash to ${other}` : `Got ${amount} group cash from ${other} to hold`;
  }
  if (entry.fromGroupCash) return isGiver ? `Paid ${amount} to ${other} from group cash` : `Got from ${other}, out of group cash`;
  if (entry.toGroupCash) return isGiver ? `Gave to ${other} for the group cash` : `Got ${amount} from ${other} for the group cash`;
  return isGiver ? `Gave to ${other}` : `Got from ${other}`;
}

/** What the person did in this entry, e.g. "Paid 90 USD · share 30 USD". */
export function lineDetail({ entry, put, received, usesCash }: StatementLine, { currency }: Trip, nameOf: NameOf): string {
  const joined = (parts: string[]) => {
    const text = parts.join(' · ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  };
  const part = (label: string, amount: Minor) => (amount === 0 ? [] : [`${label} ${money(Math.abs(amount), currency)}`]);
  switch (entry.kind) {
    case 'expense':
      return joined([...part(usesCash ? 'paid from group cash' : 'paid', put), ...part('share', received)]);
    case 'refund':
      return joined([...part(usesCash ? 'took into group cash' : 'got a refund of', put), ...part('share', received)]);
    case 'transfer':
      return transferDetail(entry, put !== 0, nameOf);
    case 'exchange':
      return joined([...part('gave', put), ...part('got', received), ...(usesCash ? ['group cash'] : [])]);
    case 'pool':
      return joined([...part('brought', put), ...part('keeps', received)]);
  }
}
