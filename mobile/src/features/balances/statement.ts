import type { Entry, Id, Ledger, Minor, Trip } from '@splitrek/core';

import { money } from './wording.ts';

export interface StatementLine {
  entry: Entry;
  put: Minor;
  received: Minor;
  balance: Minor;
}

export function personStatement(personId: Id, entries: Entry[], ledger: Ledger): StatementLine[] {
  const lines: StatementLine[] = [];
  let balance = 0;
  for (const entry of entries) {
    const share = ledger.shares[entry.id]?.find((candidate) => candidate.personId === personId);
    if (!share) continue;
    balance += share.put - share.received;
    lines.push({ entry, put: share.put, received: share.received, balance });
  }
  return lines;
}

type NameOf = (id: Id) => string;

/** What the person did in this entry, e.g. "Paid 90 USD · share 30 USD". */
export function lineDetail({ entry, put, received }: StatementLine, { currency }: Trip, nameOf: NameOf): string {
  const joined = (parts: string[]) => {
    const text = parts.join(' · ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  };
  const part = (label: string, amount: Minor) => (amount === 0 ? [] : [`${label} ${money(Math.abs(amount), currency)}`]);
  switch (entry.kind) {
    case 'expense':
      return joined([...part('paid', put), ...part('share', received)]);
    case 'refund':
      return joined([...part('got a refund of', put), ...part('share', received)]);
    case 'transfer':
      return put === 0 ? `Got from ${nameOf(entry.from)}` : `Gave to ${nameOf(entry.to)}`;
    case 'exchange':
      return joined([...part('gave', put), ...part('got', received)]);
  }
}
