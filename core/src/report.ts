import type { Ledger } from './ledger.ts';
import type { Entry, Id, Minor } from './types.ts';

export interface CategoryTotal {
  /** Missing for spending without a category. */
  category?: string;
  amount: Minor;
}

export interface DayTotal {
  /** YYYY-MM-DD */
  date: string;
  amount: Minor;
}

export interface PersonTotal {
  personId: Id;
  amount: Minor;
  /** Largest first. */
  categories: CategoryTotal[];
}

/** Trip currency. An amount is negative when more came back in refunds than was spent. */
export interface Report {
  /** Largest first. */
  categories: CategoryTotal[];
  /** Oldest first, only days with spending. */
  days: DayTotal[];
  people: PersonTotal[];
  leftOut: Id[];
}

type Totals = Map<string, Minor>;

const add = (totals: Totals, key: string, amount: Minor) => totals.set(key, (totals.get(key) ?? 0) + amount);

export function computeReport(ledger: Ledger, entries: Entry[]): Report {
  const names = new Map<string, string>();
  const categories: Totals = new Map();
  const days: Totals = new Map();
  const people = new Map<Id, Totals>(Object.keys(ledger.spent).map((id) => [id, new Map()]));

  for (const entry of entries) {
    const shares = ledger.shares[entry.id];
    if (!shares || (entry.kind !== 'expense' && entry.kind !== 'refund')) continue;
    const name = entry.category?.trim() ?? '';
    const key = name.toLowerCase();
    if (!names.has(key)) names.set(key, name);
    for (const { personId, received } of shares) {
      add(categories, key, received);
      add(days, entry.date, received);
      const own = people.get(personId);
      if (own && received !== 0) add(own, key, received);
    }
  }

  const toCategories = (totals: Totals): CategoryTotal[] =>
    [...totals]
      .map(([key, amount]) => (key ? { category: names.get(key), amount } : { amount }))
      .sort((a, b) => b.amount - a.amount);

  return {
    categories: toCategories(categories),
    days: [...days].map(([date, amount]) => ({ date, amount })).sort((a, b) => (a.date < b.date ? -1 : 1)),
    people: [...people].map(([personId, totals]) => ({
      personId,
      amount: [...totals.values()].reduce((acc, amount) => acc + amount, 0),
      categories: toCategories(totals),
    })),
    leftOut: [...new Set(ledger.problems.map((problem) => problem.entryId))],
  };
}
