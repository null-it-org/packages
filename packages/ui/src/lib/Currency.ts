export enum Currency {
  EUR = 'EUR',
  GBP = 'GBP',
}

/**
 * Return the properly formatted price based on the currency and locale provided.
 * It's important to use this instead of rolling your own since Germany, for example,
 * places the € sign after the currency, and locales differ in whether they use commas
 * as a decimal or a thousand separators.
 */
export function formatPrice(price: number, currency: Currency, locale?: string) {
  return new Intl.NumberFormat(locale ?? 'nl-NL', {
    style: 'currency',
    currency,
  }).format(price);
}
