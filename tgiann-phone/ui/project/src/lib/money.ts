/**
 * Money display from tgiann-lib `config.locale` (moneyLocale + moneyCurrency + moneyDecimals), sent once in loadUiData.
 * Every amount in the phone goes through here, RollingNumber takes the same settings through moneyNumberProps().
 */
let locale = "en-US";
let currency = "USD";
let format = moneyFormat(currency, 2);
let formatter = new Intl.NumberFormat(locale, format);

/** Whole amounts show no decimals ($12), the others as many as moneyDecimals ($12.50) */
function moneyFormat(code: string, moneyDecimals: number) {
  return {
    style: "currency" as const,
    currency: code,
    minimumFractionDigits: moneyDecimals,
    maximumFractionDigits: moneyDecimals,
    trailingZeroDisplay: "stripIfInteger" as const,
  };
}

/** Applies the server locale; an unknown locale or currency code keeps the previous one. */
export function setMoneyLocale(nextLocale?: string, nextCurrency?: string, moneyDecimals = 2) {
  const l = nextLocale || locale;
  const c = nextCurrency || currency;
  try {
    const next = moneyFormat(c, moneyDecimals);
    formatter = new Intl.NumberFormat(l, next);
    format = next;
    locale = l;
    currency = c;
  } catch {
    // keep the last valid settings
  }
}

/** "$2,500,000" / "2.500.000 €" in the server's locale and currency; `symbol` swaps the currency sign (custom currencies). */
export function formatMoney(amount: number | null | undefined, symbol?: string): string {
  const value = Number(amount) || 0;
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
  return { locales: locale, format };
}
