import { entryCashChanges, formatAmount } from '@splitrek/core';
import type { CashMovement, CashShortfall, Currency, Entry, Holding, Id, Minor } from '@splitrek/core';

const money = (amount: Minor, currency: Currency) => `${formatAmount(amount, currency)} ${currency}`;

export const isCashInUse = (entries: Entry[]) =>
  entries.some((entry) => entry.kind === 'pool' || entryCashChanges(entry).length > 0);

export const isHandover = (entry: Entry) =>
  entry.kind === 'transfer' && Boolean(entry.fromGroupCash && entry.toGroupCash);

export const heldAmount = (holdings: Holding[], personId: Id, currency: Currency): Minor =>
  holdings.find((holding) => holding.personId === personId && holding.currency === currency)?.amount ?? 0;

/** One line per currency, e.g. "holds 5,000 BDT group cash". */
export const holdingLines = (holdings: Holding[], personId: Id): string[] =>
  holdings
    .filter((holding) => holding.personId === personId)
    .map(({ amount, currency }) =>
      amount > 0 ? `holds ${money(amount, currency)} group cash` : `${money(-amount, currency)} group cash not accounted for`,
    );

export interface CashTotals {
  currency: Currency;
  collected: Minor;
  spent: Minor;
  /** Group cash that was exchanged or handed to someone to keep. */
  other: Minor;
  left: Minor;
}

function bucketOf(entry: Entry): 'collected' | 'spent' | 'other' {
  if (entry.kind === 'pool') return 'collected';
  if (entry.kind === 'transfer' && entry.toGroupCash && !entry.fromGroupCash) return 'collected';
  return entry.kind === 'expense' || entry.kind === 'refund' ? 'spent' : 'other';
}

export function cashTotals(entries: Entry[], movements: CashMovement[]): CashTotals[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const totals = new Map<Currency, CashTotals>();
  for (const { entryId, currency, amount } of movements) {
    const entry = byId.get(entryId);
    if (!entry) continue;
    const total = totals.get(currency) ?? { currency, collected: 0, spent: 0, other: 0, left: 0 };
    totals.set(currency, total);
    const bucket = bucketOf(entry);
    total[bucket] += bucket === 'spent' ? -amount : amount;
    total.left += amount;
  }
  return [...totals.values()];
}

export interface CashEvent {
  entry: Entry;
  movements: CashMovement[];
}

/** Newest first. */
export function cashEvents(entries: Entry[], movements: CashMovement[]): CashEvent[] {
  const byEntry = new Map<Id, CashMovement[]>();
  for (const movement of movements) byEntry.set(movement.entryId, [...(byEntry.get(movement.entryId) ?? []), movement]);
  return entries
    .flatMap((entry) => {
      const own = byEntry.get(entry.id);
      return own ? [{ entry, movements: own }] : [];
    })
    .reverse();
}

export const signedMoney = (amount: Minor, currency: Currency) =>
  `${amount < 0 ? '−' : '+'}${money(Math.abs(amount), currency)}`;

export const shortfallText = ({ amount, currency }: CashShortfall, name: string, day: string) =>
  `On ${day}, ${name} had paid out ${money(amount, currency)} more group cash than they held. A collection, or a handover to ${name}, is probably missing.`;

export interface CashView {
  held: Minor;
  after: Minor;
}

export const isShort = ({ held, after }: CashView) => after < 0 && after < held;

export function cashHint(name: string, currency: Currency, view: CashView, isGroupCash: boolean): string {
  const { held, after } = view;
  if (isGroupCash && isShort(view)) {
    return `${name} holds ${money(held, currency)}, so this is ${money(-after, currency)} too much. You can save it, but a collection or handover may be missing.`;
  }
  if (isGroupCash) return `${name} holds ${money(held, currency)}, and ${money(after, currency)} after this.`;
  return held === 0 ? `${name} holds no group cash in ${currency}.` : `${name} also holds ${money(held, currency)} of group cash.`;
}
