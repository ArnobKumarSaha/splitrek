import { allocate } from '@splitrek/core';
import type { Contribution, Currency, Entry, Expense, Holder, Id, Minor, Person, Pool } from '@splitrek/core';

import { amountMessage, amountText, errorKey, nextKey, readAmount } from './draftFields.ts';
import type { DraftErrors } from './draftFields.ts';

export interface ContributionDraft {
  key: string;
  personId: Id;
  how: Contribution['how'];
  amount: string;
  givenAmount: string;
  givenCurrency: Currency;
  /** What the cash machine charged. Saved as an expense of its own. */
  fee: string;
}

export interface PoolDraft {
  currency: Currency;
  lines: ContributionDraft[];
  holderIds: Id[];
  /** Until then the holders follow from who brought the cash. */
  isHolderChosen: boolean;
  holderAmounts: Record<Id, string>;
  isEvenSplit: boolean;
}

export const newContribution = (
  givenCurrency: Currency,
  how: Contribution['how'] = 'atm',
  personId: Id = '',
): ContributionDraft => ({ key: nextKey(), personId, how, amount: '', givenAmount: '', givenCurrency, fee: '' });

export const newPoolDraft = (currency: Currency, givenCurrency: Currency, personId?: Id): PoolDraft => ({
  currency,
  lines: [newContribution(givenCurrency, 'atm', personId)],
  holderIds: [],
  isHolderChosen: false,
  holderAmounts: {},
  isEvenSplit: true,
});

const sum = (amounts: Minor[]) => amounts.reduce((acc, amount) => acc + amount, 0);

export const poolTotal = ({ lines, currency }: PoolDraft): Minor =>
  sum(lines.map((line) => readAmount(line.amount, currency) ?? 0));

function evenAmounts(total: Minor, personIds: Id[], currency: Currency): Record<Id, string> {
  if (total === 0 || personIds.length === 0) return {};
  const parts = allocate(total, personIds.map(() => 1));
  return Object.fromEntries(personIds.map((id, index) => [id, parts[index] ? amountText(parts[index], currency) : '']));
}

export function latestHolders(entries: Entry[], people: Person[]): Id[] {
  const known = new Set(people.map((person) => person.id));
  const latest = entries.filter((entry): entry is Pool => entry.kind === 'pool').at(-1);
  return [...new Set(latest?.holders.map((holder) => holder.personId))].filter((id) => known.has(id));
}

function defaultHolders(lines: ContributionDraft[], latest: Id[]): Id[] {
  const [first, ...others] = [...new Set(lines.map((line) => line.personId))];
  if (others.length > 0) return latest;
  return first ? [first] : [];
}

export function withDefaultHolders(pool: PoolDraft, latest: Id[]): PoolDraft {
  const holderIds = pool.isHolderChosen ? pool.holderIds : defaultHolders(pool.lines, latest);
  const isEvenSplit = pool.isEvenSplit || holderIds.length < 2;
  const holderAmounts = isEvenSplit ? evenAmounts(poolTotal(pool), holderIds, pool.currency) : pool.holderAmounts;
  return { ...pool, holderIds, isEvenSplit, holderAmounts };
}

export const leftToAssign = (pool: PoolDraft): Minor =>
  poolTotal(pool) - sum(pool.holderIds.map((id) => readAmount(pool.holderAmounts[id] ?? '', pool.currency) ?? 0));

export function poolToDraft(entry: Pool, givenCurrency: Currency): PoolDraft {
  const { currency } = entry;
  const holderIds = [...new Set(entry.holders.map((holder) => holder.personId))];
  const holderAmounts = Object.fromEntries(
    holderIds.map((id) => {
      const own = entry.holders.filter((holder) => holder.personId === id);
      return [id, amountText(sum(own.map((holder) => holder.amount)), currency)];
    }),
  );
  const lines = entry.contributions.map(({ personId, how, amount, given }) => ({
    ...newContribution(given?.currency ?? givenCurrency, how, personId),
    amount: amountText(amount, currency),
    givenAmount: given ? amountText(given.amount, given.currency) : '',
  }));
  const pool: PoolDraft = {
    currency,
    lines: lines.length > 0 ? lines : [newContribution(givenCurrency)],
    holderIds,
    isHolderChosen: true,
    holderAmounts,
    isEvenSplit: false,
  };
  const even = evenAmounts(poolTotal(pool), holderIds, currency);
  return { ...pool, isEvenSplit: holderIds.every((id) => even[id] === holderAmounts[id]) };
}

function readContribution(line: ContributionDraft, currency: Currency, errors: DraftErrors): Contribution {
  const amount = readAmount(line.amount, currency);
  if (!amount) errors[errorKey.amount(line.key)] = amountMessage(currency, false);
  if (!line.personId) errors[errorKey.person(line.key)] = 'Choose who brought the cash';
  const contribution = { personId: line.personId, how: line.how, amount: amount ?? 0 };
  if (line.how !== 'exchange') return contribution;

  const given = readAmount(line.givenAmount, line.givenCurrency);
  if (!given) errors[errorKey.given(line.key)] = amountMessage(line.givenCurrency, false);
  else if (line.givenCurrency === currency) {
    errors[errorKey.given(line.key)] = `Choose a currency other than ${currency}`;
  }
  return { ...contribution, given: { amount: given ?? 0, currency: line.givenCurrency } };
}

function readHolders(pool: PoolDraft, errors: DraftErrors): Holder[] {
  if (pool.holderIds.length === 0) errors.holders = 'Choose who keeps the cash';
  if (poolTotal(pool) === 0) return [];
  return pool.holderIds.flatMap((personId) => {
    const amount = readAmount(pool.holderAmounts[personId] ?? '', pool.currency);
    if (amount) return [{ personId, amount }];
    if (!pool.isEvenSplit) errors[errorKey.holder(personId)] = 'Enter an amount above 0, or take this person out';
    return [];
  });
}

const feeLines = (pool: PoolDraft) => pool.lines.filter((line) => line.how === 'atm' && line.fee.trim() !== '');

export function readPool(pool: PoolDraft, errors: DraftErrors) {
  for (const line of feeLines(pool)) {
    if (!readAmount(line.fee, pool.currency)) errors[errorKey.fee(line.key)] = amountMessage(pool.currency, false);
  }
  return {
    kind: 'pool',
    currency: pool.currency,
    contributions: pool.lines.map((line) => readContribution(line, pool.currency, errors)),
    holders: readHolders(pool, errors),
  } satisfies Partial<Pool>;
}

export function feeExpenses(pool: PoolDraft, entry: Entry, people: Person[], toId: () => Id): Expense[] {
  return feeLines(pool).map((line, index) => ({
    id: toId(),
    tripId: entry.tripId,
    createdAt: entry.createdAt + index + 1,
    kind: 'expense',
    title: 'ATM fee',
    date: entry.date,
    payments: [{ personId: line.personId, amount: readAmount(line.fee, pool.currency) ?? 0, currency: pool.currency }],
    split: { mode: 'equal', people: people.map((person) => person.id) },
  }));
}
