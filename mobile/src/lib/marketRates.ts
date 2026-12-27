import type { Currency, RateString } from '@splitrek/core';

const timeoutMs = 7_000;

type UsdRates = Record<Currency, number>;

export interface MarketRates {
  rates: Record<Currency, RateString>;
  missing: Currency[];
}

class HttpError extends Error {}

async function getJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new HttpError(`${new URL(url).host} answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

const isRate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

async function fromFrankfurter(currencies: Currency[]): Promise<UsdRates> {
  const body = await getJson(`https://api.frankfurter.dev/v2/rates?base=USD&quotes=${currencies.join(',')}`);
  if (!Array.isArray(body)) throw new HttpError('api.frankfurter.dev sent an unexpected answer');
  const result: UsdRates = {};
  for (const row of body as unknown[]) {
    if (isObject(row) && typeof row.quote === 'string' && isRate(row.rate)) result[row.quote] = row.rate;
  }
  return result;
}

async function fromCurrencyApi(currencies: Currency[]): Promise<UsdRates> {
  const body = await getJson(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
  );
  const usd = isObject(body) ? body.usd : undefined;
  if (!isObject(usd)) throw new HttpError('cdn.jsdelivr.net sent an unexpected answer');
  const result: UsdRates = {};
  for (const currency of currencies) {
    const rate = usd[currency.toLowerCase()];
    if (isRate(rate)) result[currency] = rate;
  }
  return result;
}

/** Plain decimal text without an exponent, which parseRate would reject. */
export function toPlainDecimal(value: number, significantDigits: number): string {
  const decimals = significantDigits - 1 - Math.floor(Math.log10(value));
  const text = value.toFixed(Math.min(Math.max(decimals, 0), 100));
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text;
}

function failureMessage(errors: unknown[]): string {
  const answered = errors.find((error) => error instanceof HttpError);
  return answered
    ? `The rate services are not working right now (${answered.message}). Your existing rates are unchanged.`
    : 'Could not reach the rate services. Check your internet connection. Your existing rates are unchanged.';
}

const sources = [fromFrankfurter, fromCurrencyApi];

/** Value of one unit of each foreign currency, in the trip currency. */
export async function fetchMarketRates(tripCurrency: Currency, foreign: Currency[]): Promise<MarketRates> {
  const wanted = [...new Set([tripCurrency, ...foreign])];
  const usd: UsdRates = { USD: 1 };
  const errors: unknown[] = [];
  for (const source of sources) {
    // Frankfurter rejects the whole request over one unknown code, so the second source fills any gap.
    const absent = wanted.filter((currency) => usd[currency] === undefined);
    if (absent.length === 0) break;
    try {
      Object.assign(usd, await source(absent));
    } catch (error) {
      errors.push(error);
    }
  }

  if (errors.length === sources.length) throw new Error(failureMessage(errors), { cause: errors });

  const tripPerUsd = usd[tripCurrency];
  if (!tripPerUsd) return { rates: {}, missing: [tripCurrency] };
  const rates: Record<Currency, RateString> = {};
  const missing: Currency[] = [];
  for (const currency of foreign) {
    const foreignPerUsd = usd[currency];
    if (foreignPerUsd) rates[currency] = toPlainDecimal(tripPerUsd / foreignPerUsd, 10);
    else missing.push(currency);
  }
  return { rates, missing };
}
