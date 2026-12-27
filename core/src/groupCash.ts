import type { Currency, Entry, Id, Minor, Person } from './types.ts';
import { validateEntry } from './validate.ts';

export interface Holding {
  personId: Id;
  currency: Currency;
  amount: Minor;
}

export interface CashMovement extends Holding {
  entryId: Id;
  date: string;
  /** What this person holds after the movement. `amount` is the change. */
  after: Minor;
}

export interface CashShortfall extends Holding {
  /** First day that ended with less than nothing in hand. `amount` is how much was missing that day. */
  date: string;
}

export interface GroupCash {
  /** People whose group cash is not zero; negative means a collection or handover is missing. */
  holdings: Holding[];
  /** Oldest first. */
  movements: CashMovement[];
  shortfalls: CashShortfall[];
}

export function entryCashChanges(entry: Entry): Holding[] {
  switch (entry.kind) {
    case 'expense':
    case 'refund': {
      const sign = entry.kind === 'expense' ? -1 : 1;
      return entry.payments
        .filter((payment) => payment.isGroupCash)
        .map(({ personId, currency, amount }) => ({ personId, currency, amount: sign * amount }));
    }
    case 'transfer': {
      const { currency, amount } = entry;
      return [
        ...(entry.fromGroupCash ? [{ personId: entry.from, currency, amount: -amount }] : []),
        ...(entry.toGroupCash ? [{ personId: entry.to, currency, amount }] : []),
      ];
    }
    case 'exchange': {
      const side = (payments: typeof entry.given, sign: number) =>
        payments
          .filter((payment) => payment.isGroupCash)
          .map(({ personId, currency, amount }) => ({ personId, currency, amount: sign * amount }));
      return [...side(entry.given, -1), ...side(entry.received, 1)];
    }
    case 'pool':
      return entry.holders.map(({ personId, amount }) => ({ personId, currency: entry.currency, amount }));
  }
}

const byTime = (a: Entry, b: Entry) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt);

export function computeGroupCash(people: Person[], entries: Entry[]): GroupCash {
  const ids = new Set(people.map((person) => person.id));
  const totals = new Map<string, Holding>();
  const movements: CashMovement[] = [];
  const shortfalls = new Map<string, CashShortfall>();

  const checkDay = (date: string) => {
    for (const [key, { personId, currency, amount }] of totals) {
      if (amount < 0 && !shortfalls.has(key)) shortfalls.set(key, { personId, currency, amount: -amount, date });
    }
  };

  let day = '';
  for (const entry of [...entries].sort(byTime)) {
    if (validateEntry(entry, ids).length > 0) continue;
    // Checked per day, because people rarely log a day's entries in the order they happened.
    if (day && entry.date !== day) checkDay(day);
    day = entry.date;
    for (const { personId, currency, amount } of entryCashChanges(entry)) {
      const key = `${personId} ${currency}`;
      const after = (totals.get(key)?.amount ?? 0) + amount;
      totals.set(key, { personId, currency, amount: after });
      movements.push({ entryId: entry.id, date: entry.date, personId, currency, amount, after });
    }
  }
  checkDay(day);

  return {
    holdings: [...totals.values()].filter((holding) => holding.amount !== 0),
    movements,
    shortfalls: [...shortfalls.values()],
  };
}
