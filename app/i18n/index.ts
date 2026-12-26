import { useRouteLoaderData } from "react-router";
import { formatDeliveryDate } from "~/lib/delivery";
import { formatMoney, type Currency } from "~/lib/money";
import { en, type Messages } from "./en";
import { DEFAULT_LOCALE, type Locale } from "./locales";
import { nl } from "./nl";
import { ptBR } from "./pt-BR";

export type { Messages };

export const messages: Record<Locale, Messages> = { en, nl, "pt-BR": ptBR };

const i18nFor = (locale: Locale) => ({
  locale,
  /** The site's texts in this language. */
  m: messages[locale],
  /** Amount in minor units, written the local way: "€6.50" or "€ 6,50". */
  money: (amount: number, currency?: Currency) => formatMoney(amount, currency, locale),
  /** ISO date written out, e.g. "Saturday 24 October 2026". */
  date: (iso: string) => formatDeliveryDate(iso, locale),
});

const bundles = { en: i18nFor("en"), nl: i18nFor("nl"), "pt-BR": i18nFor("pt-BR") } satisfies Record<Locale, unknown>;

/** The visitor's language (decided by the root loader) and everything in it. */
export function useI18n() {
  // Missing only when the root loader itself failed, for the error page.
  const root = useRouteLoaderData("root") as { locale?: Locale } | undefined;
  return bundles[root?.locale ?? DEFAULT_LOCALE];
}

/** The same for a route's `meta` function, which can't use hooks. */
export function i18nFrom(matches: ({ id: string; loaderData?: unknown } | undefined)[]) {
  const root = matches.find((match) => match?.id === "root")?.loaderData as { locale?: Locale } | undefined;
  return bundles[root?.locale ?? DEFAULT_LOCALE];
}
