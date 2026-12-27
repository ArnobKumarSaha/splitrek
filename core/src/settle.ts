import type { Id, Minor } from './types.ts';

export interface Settlement {
  from: Id;
  to: Id;
  amount: Minor;
}

/** Pairs the largest debtor with the largest creditor, which needs at most (people - 1) transfers. */
export function suggestSettlements(net: Record<Id, Minor>): Settlement[] {
  const byAmount = (a: { left: Minor }, b: { left: Minor }) => b.left - a.left;
  const open = Object.entries(net).map(([id, amount]) => ({ id, amount }));
  const creditors = open.filter((p) => p.amount > 0).map((p) => ({ id: p.id, left: p.amount }));
  const debtors = open.filter((p) => p.amount < 0).map((p) => ({ id: p.id, left: -p.amount }));
  const result: Settlement[] = [];
  for (;;) {
    const debtor = debtors.sort(byAmount)[0];
    const creditor = creditors.sort(byAmount)[0];
    if (!debtor?.left || !creditor?.left) return result;
    const amount = Math.min(debtor.left, creditor.left);
    result.push({ from: debtor.id, to: creditor.id, amount });
    debtor.left -= amount;
    creditor.left -= amount;
  }
}
