import type { Currency, Entry, Trip } from '@splitrek/core';
import { getLocales } from 'expo-localization';

const common: Currency[] = ['USD', 'EUR', 'GBP', 'INR', 'BDT', 'LKR', 'THB', 'JPY'];

export function deviceCurrency(): Currency {
  return getLocales().find((locale) => locale.currencyCode)?.currencyCode ?? 'USD';
}

export const suggestedCurrencies = (): Currency[] => [...new Set([deviceCurrency(), ...common])];

export const isCurrencyCode = (text: string) => /^[A-Z]{3}$/.test(text);

function entryCurrencies(entry: Entry): Currency[] {
  switch (entry.kind) {
    case 'expense':
    case 'refund':
      return entry.payments.map((payment) => payment.currency);
    case 'transfer':
      return [entry.currency];
    case 'exchange':
      return [...entry.given, ...entry.received].map((payment) => payment.currency);
  }
}

export function foreignCurrencies(trip: Trip, entries: Entry[]): Currency[] {
  const used = new Set([trip.settlementCurrency, ...entries.flatMap(entryCurrencies)]);
  used.delete(trip.currency);
  return [...used].sort();
}
