import { currencyDecimals, formatAmount, parseAmount } from '@splitrek/core';
import type { Currency, Id, Minor } from '@splitrek/core';

export type DraftErrors = Record<string, string>;

export const errorKey = {
  person: (rowKey: string) => `person:${rowKey}`,
  amount: (rowKey: string) => `amount:${rowKey}`,
  given: (rowKey: string) => `given:${rowKey}`,
  fee: (rowKey: string) => `fee:${rowKey}`,
  itemPeople: (rowKey: string) => `itemPeople:${rowKey}`,
  weight: (personId: Id) => `weight:${personId}`,
  exact: (personId: Id) => `exact:${personId}`,
  holder: (personId: Id) => `holder:${personId}`,
  rate: (currency: Currency) => `rate:${currency}`,
};

let lastKey = 0;
export const nextKey = () => `row${++lastKey}`;

export const readAmount = (text: string, currency: Currency): Minor | null => parseAmount(text, currency);

export const amountText = (amount: Minor, currency: Currency) => formatAmount(amount, currency).replace(/,/g, '');

export const amountMessage = (currency: Currency, canBeZero: boolean) => {
  const decimals = currencyDecimals(currency);
  const limit = decimals === 0 ? 'without decimals' : `with at most ${decimals} decimals`;
  return `Enter ${canBeZero ? 'an amount' : 'an amount above 0'}, ${limit}`;
};
