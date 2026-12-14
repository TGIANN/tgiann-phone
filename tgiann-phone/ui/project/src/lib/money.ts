/**
 * Money display from tgiann-core `config.locale` (moneyLocale + moneyCurrency), sent once in loadUiData.
 * Every amount in the phone goes through here, RollingNumber takes the same settings through moneyNumberProps().
 */
let locale = "en-US";
let currency = "USD";
let formatter = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });

/** Applies the server locale; an unknown locale or currency code keeps the previous one. */
export function setMoneyLocale(nextLocale?: string, nextCurrency?: string) {
  const l = nextLocale || locale;
  const c = nextCurrency || currency;
  try {
    formatter = new Intl.NumberFormat(l, { style: "currency", currency: c, maximumFractionDigits: 0 });
    locale = l;
    currency = c;
  } catch {
    // keep the last valid settings
  }
}

/** "$2,500,000" / "2.500.000 €" — whole units in the server's locale and currency; `symbol` swaps the currency sign (custom currencies). */
export function formatMoney(amount: number | null | undefined, symbol?: string): string {
  const value = Math.round(Number(amount) || 0);
  if (!symbol) return formatter.format(value);
  return formatter
    .formatToParts(value)
    .map((part) => (part.type === "currency" ? symbol : part.value))
    .join("");
}

/** Currency symbol alone ("$", "€"), for masked balances. */
export function moneySymbol(): string {
  return formatter.formatToParts(0).find((part) => part.type === "currency")?.value ?? currency;
}

/** Props for RollingNumber so rolling digits match formatMoney. */
export function moneyNumberProps() {
  return { locales: locale, format: { style: "currency" as const, currency, maximumFractionDigits: 0 } };
}
