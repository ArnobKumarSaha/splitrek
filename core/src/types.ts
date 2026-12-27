export type Id = string;
export type Currency = string;

/** Integer count of the currency's smallest unit: 6.50 USD is 650, 500 JPY is 500. */
export type Minor = number;

/** Decimal string: trip-currency units per one unit of the foreign currency, e.g. "299" or "0.405". */
export type RateString = string;

export interface Trip {
  id: Id;
  name: string;
  currency: Currency;
  settlementCurrency: Currency;
  manualRates: Record<Currency, RateString>;
  marketRates: Record<Currency, RateString>;
}

export interface Person {
  id: Id;
  tripId: Id;
  name: string;
}

export interface Payment {
  personId: Id;
  amount: Minor;
  currency: Currency;
  /** Paid from, or received into, the group cash this person holds. Never changes who owes whom. */
  isGroupCash?: boolean;
}

export interface BillItem {
  label: string;
  amount: Minor;
  people: Id[];
}

export type Split =
  | { mode: 'equal'; people: Id[] }
  | { mode: 'weights'; weights: Record<Id, number> }
  | { mode: 'exact'; amounts: Record<Id, Minor> }
  | { mode: 'items'; items: BillItem[] };

interface EntryBase {
  id: Id;
  tripId: Id;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  note?: string;
  category?: string;
  needsInfo?: boolean;
  createdAt: number;
}

export interface Expense extends EntryBase {
  kind: 'expense';
  payments: Payment[];
  split: Split;
  /** Overrides the trip rate for this entry only. */
  rates?: Record<Currency, RateString>;
}

export interface Refund extends EntryBase {
  kind: 'refund';
  /** Who received the money back. */
  payments: Payment[];
  split: Split;
  rates?: Record<Currency, RateString>;
}

export interface Transfer extends EntryBase {
  kind: 'transfer';
  from: Id;
  to: Id;
  amount: Minor;
  currency: Currency;
  isSettlement?: boolean;
  fromGroupCash?: boolean;
  toGroupCash?: boolean;
  /** Fixes the trip-currency value, so a debt paid in another currency clears without a rounding leftover. */
  tripAmount?: Minor;
}

export interface Exchange extends EntryBase {
  kind: 'exchange';
  given: Payment[];
  received: Payment[];
}

export interface Contribution {
  personId: Id;
  how: 'cash' | 'atm' | 'exchange';
  /** What reached the group, in the pool's currency. */
  amount: Minor;
  /** What was exchanged to get it. */
  given?: { amount: Minor; currency: Currency };
}

export interface Holder {
  personId: Id;
  amount: Minor;
}

/** Cash brought together for the group, and who keeps it. */
export interface Pool extends EntryBase {
  kind: 'pool';
  currency: Currency;
  contributions: Contribution[];
  holders: Holder[];
}

export type Entry = Expense | Refund | Transfer | Exchange | Pool;
