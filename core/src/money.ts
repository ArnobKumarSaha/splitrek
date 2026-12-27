import type { Currency, Minor, RateString } from './types.ts';

const zeroDecimal = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
]);
const threeDecimal = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

export interface Rate {
  num: bigint;
  den: bigint;
}

export function currencyDecimals(currency: Currency): number {
  if (zeroDecimal.has(currency)) return 0;
  return threeDecimal.has(currency) ? 3 : 2;
}

/** Some phone keyboards only offer a decimal comma, so "6,50" is 6.50 while "1,250" and "1,00,000" are grouped. */
function normalizeSeparators(text: string): string {
  if (/^[1-9]\d{0,2}(,\d{2,3})*,\d{3}(\.\d*)?$/.test(text)) return text.replaceAll(',', '');
  return text.includes('.') ? text : text.replace(',', '.');
}

/** Returns null when the text is not a plain non-negative amount the currency can represent. */
export function parseAmount(text: string, currency: Currency): Minor | null {
  const match = /^(\d*)(?:\.(\d*))?$/.exec(normalizeSeparators(text.replace(/\s/g, '')));
  if (!match) return null;
  const whole = match[1] ?? '';
  const fraction = match[2] ?? '';
  const decimals = currencyDecimals(currency);
  if (whole + fraction === '' || fraction.length > decimals) return null;
  const minor = Number(whole + fraction.padEnd(decimals, '0'));
  return Number.isSafeInteger(minor) ? minor : null;
}

export function formatAmount(amount: Minor, currency: Currency): string {
  const decimals = currencyDecimals(currency);
  const digits = String(Math.abs(amount)).padStart(decimals + 1, '0');
  const whole = digits.slice(0, digits.length - decimals).replace(/\B(?=(\d{3})+$)/g, ',');
  const fraction = digits.slice(digits.length - decimals);
  const sign = amount < 0 ? '-' : '';
  return sign + whole + (Number(fraction) === 0 ? '' : `.${fraction}`);
}

export function parseRate(text: RateString): Rate | null {
  const match = /^(\d{1,50})(?:\.(\d{1,50}))?$/.exec(text.trim());
  if (!match) return null;
  const fraction = match[2] ?? '';
  const num = BigInt(match[1] + fraction);
  return num === 0n ? null : { num, den: 10n ** BigInt(fraction.length) };
}

export function rateToNumber(rate: Rate): number {
  return Number((rate.num * 10n ** 12n) / rate.den) / 1e12;
}

function divideRounded(num: bigint, den: bigint): bigint {
  const half = den / 2n;
  return num < 0n ? -((-num + half) / den) : (num + half) / den;
}

/** Converts foreign money to the trip currency. */
export function toTripCurrency(amount: Minor, from: Currency, trip: Currency, rate: Rate): Minor {
  const num = BigInt(amount) * rate.num * 10n ** BigInt(currencyDecimals(trip));
  return Number(divideRounded(num, rate.den * 10n ** BigInt(currencyDecimals(from))));
}

/** Converts trip-currency money to the foreign currency. */
export function fromTripCurrency(amount: Minor, to: Currency, trip: Currency, rate: Rate): Minor {
  const num = BigInt(amount) * rate.den * 10n ** BigInt(currencyDecimals(to));
  return Number(divideRounded(num, rate.num * 10n ** BigInt(currencyDecimals(trip))));
}

/** Splits total by integer weights; the parts always add up to exactly total. */
export function allocate(total: Minor, weights: number[]): Minor[] {
  const sum = weights.reduce((acc, weight) => acc + BigInt(weight), 0n);
  if (sum <= 0n || weights.some((weight) => weight < 0)) throw new Error('weights must be positive');
  const sign = total < 0 ? -1 : 1;
  const size = BigInt(Math.abs(total));
  const parts = weights.map((weight, index) => {
    const product = size * BigInt(weight);
    return { index, value: Number(product / sum), remainder: product % sum };
  });
  let left = Math.abs(total) - parts.reduce((acc, part) => acc + part.value, 0);
  const byRemainder = [...parts].sort((a, b) =>
    a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1,
  );
  for (const part of byRemainder) {
    if (left === 0) break;
    part.value += 1;
    left -= 1;
  }
  return parts.map((part) => (part.value === 0 ? 0 : sign * part.value));
}
