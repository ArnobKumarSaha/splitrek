import type { Entry, Id, Ledger, Minor } from '@splitrek/core';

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
