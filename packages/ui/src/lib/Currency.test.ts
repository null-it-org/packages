import { describe, expect, it } from 'vitest';
import { Currency, formatPrice } from './Currency';

// \xa0 is a non-breaking space
describe.each([
  { amount: 1234.56, currency: Currency.EUR, locale: 'nl-NL', expected: '€\xa01.234,56' },
  { amount: 1234.56, currency: Currency.EUR, locale: undefined, expected: '€\xa01.234,56' },
  { amount: 1234.56, currency: Currency.EUR, locale: 'de-DE', expected: '1.234,56\xa0€' },
  { amount: 1234.56, currency: Currency.GBP, locale: 'en-GB', expected: '£1,234.56' },
  { amount: 0, currency: Currency.EUR, locale: 'nl-NL', expected: '€\xa00,00' },
  { amount: -1234.56, currency: Currency.EUR, locale: 'nl-NL', expected: '€\xa0-1.234,56' },
  { amount: -1234.56, currency: Currency.GBP, locale: 'en-GB', expected: '-£1,234.56' },
  { amount: 0.125, currency: Currency.GBP, locale: 'en-GB', expected: '£0.13' },
  { amount: 5, currency: Currency.GBP, locale: 'en-GB', expected: '£5.00' },
])('formatPrice', ({ amount, currency, locale, expected }) => {
  it(`formats ${amount} as ${locale} ${currency}`, () => {
    expect(formatPrice(amount, currency, locale)).toBe(expected);
  });
});
