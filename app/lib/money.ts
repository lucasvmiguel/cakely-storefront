import type { Locale } from "~/i18n/locales";

export type Currency = {
  code: string;
  symbol: string;
  decimal_digits: number;
  template: string;
};

export const EUR: Currency = {
  code: "eur",
  symbol: "€",
  decimal_digits: 2,
  template: "€$1",
};

/** Formats an amount in minor units: 650 → "€6.50", or "€ 6,50" in Dutch and
 *  Portuguese. */
export function formatMoney(amount: number, currency: Currency = EUR, locale: Locale = "en") {
  const value = (amount / 10 ** currency.decimal_digits).toFixed(
    currency.decimal_digits,
  );
  if (locale !== "en") return `${currency.symbol}\u00a0${value.replace(".", ",")}`;
  return currency.template
    ? currency.template.replace("$1", value)
    : `${currency.symbol}${value}`;
}

/** Plain decimal string for structured data (e.g. 650 → "6.50"). */
export function toDecimal(amount: number, currency: Currency = EUR) {
  return (amount / 10 ** currency.decimal_digits).toFixed(
    currency.decimal_digits,
  );
}
