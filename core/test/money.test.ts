import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount, fromTripCurrency, parseAmount, parseRate, toTripCurrency } from '../src/index.ts';

test('amounts respect each currency\'s decimals', () => {
  assert.equal(parseAmount('1,234.5', 'USD'), 123450);
  assert.equal(parseAmount('6,50', 'USD'), 650);
  assert.equal(parseAmount('1,00,000', 'LKR'), 10000000);
  assert.equal(parseAmount('1.234,50', 'USD'), null);
  assert.equal(parseAmount('500', 'JPY'), 500);
  assert.equal(parseAmount('5.5', 'JPY'), null);
  assert.equal(parseAmount('.', 'USD'), null);
  assert.equal(parseAmount('-5', 'USD'), null);
  assert.equal(formatAmount(-123450, 'USD'), '-1,234.50');
  assert.equal(formatAmount(1234567, 'JPY'), '1,234,567');
  assert.equal(formatAmount(5, 'USD'), '0.05');
});

test('conversion handles currencies with different decimals', () => {
  const rate = { num: 2n, den: 1n };
  assert.equal(toTripCurrency(500, 'JPY', 'LKR', rate), 100000);
  assert.equal(fromTripCurrency(100000, 'JPY', 'LKR', rate), 500);
});

test('a rate has the same length limit as in a backup file', () => {
  assert.ok(parseRate(`0.${'1'.repeat(50)}`));
  assert.equal(parseRate(`0.${'1'.repeat(51)}`), null);
});
