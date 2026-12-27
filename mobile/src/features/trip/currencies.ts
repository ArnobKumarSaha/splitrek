import type { Currency, Entry, Trip } from '@splitrek/core';
import { getLocales } from 'expo-localization';

const names: Record<Currency, string> = {
  USD: 'US dollar',
  EUR: 'Euro',
  GBP: 'British pound',
  INR: 'Indian rupee',
  BDT: 'Bangladeshi taka',
  LKR: 'Sri Lankan rupee',
  THB: 'Thai baht',
  JPY: 'Japanese yen',
};

export const currencyName = (currency: Currency): string | undefined => names[currency];

export function deviceCurrency(): Currency {
  return getLocales().find((locale) => locale.currencyCode)?.currencyCode ?? 'USD';
}

export const suggestedCurrencies = (): Currency[] => [...new Set([deviceCurrency(), ...Object.keys(names)])];

export const isCurrencyCode = (text: string) => /^[A-Z]{3}$/.test(text);

export const currencyCodeError = (code: string) =>
  isCurrencyCode(code) ? undefined : 'Enter 3 letters, for example USD';

function entryCurrencies(entry: Entry): Currency[] {
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return entry.payments.map((payment) => payment.currency);
    case 'transfer':
      return [entry.currency];
    case 'exchange':
      return [...entry.given, ...entry.received].map((payment) => payment.currency);
    case 'pool':
      return [entry.currency, ...entry.contributions.flatMap((line) => (line.given ? [line.given.currency] : []))];
  }
}

export function foreignCurrencies(trip: Trip, entries: Entry[]): Currency[] {
  const used = new Set([trip.settlementCurrency, ...entries.flatMap(entryCurrencies)]);
  used.delete(trip.currency);
  return [...used].sort();
}
