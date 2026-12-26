// The site's languages, and how a visitor's language is chosen: the one they
// picked in the navbar (kept in a cookie), else the best match for their
// browser's languages, else English.

export const LOCALES = ["en", "nl", "pt-BR"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_INFO: Record<Locale, { name: string; short: string; htmlLang: string; ogLocale: string; dates: string }> = {
  en: { name: "English", short: "EN", htmlLang: "en-NL", ogLocale: "en_US", dates: "en-GB" },
  nl: { name: "Nederlands", short: "NL", htmlLang: "nl-NL", ogLocale: "nl_NL", dates: "nl-NL" },
  "pt-BR": { name: "Português (Brasil)", short: "PT", htmlLang: "pt-BR", ogLocale: "pt_BR", dates: "pt-BR" },
};

const COOKIE = "cakely-locale";

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/** The cookie that remembers a chosen language for a year. It only exists once
 *  the visitor picks a language, so it needs no cookie consent. */
export const localeCookie = (locale: Locale) => `${COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;

/** The language chosen earlier, from a Cookie header; null when none was. */
export function savedLocale(cookieHeader: string | null): Locale | null {
  for (const part of (cookieHeader ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === COOKIE && isLocale(value)) return value;
  }
  return null;
}

/** The first of the browser's languages we have, from an Accept-Language
 *  header. Regional variants count: nl-BE gets Dutch, pt-PT Portuguese. */
function browserLocale(acceptLanguage: string | null): Locale | null {
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { language: tag.split("-")[0], q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((w) => w.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { language } of wanted) {
    const match = LOCALES.find((l) => l.split("-")[0].toLowerCase() === language);
    if (match) return match;
  }
  return null;
}

export function requestLocale(request: Request): Locale {
  return savedLocale(request.headers.get("Cookie")) ?? browserLocale(request.headers.get("Accept-Language")) ?? DEFAULT_LOCALE;
}
