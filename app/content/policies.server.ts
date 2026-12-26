import type { Locale } from "~/i18n/locales";
import { policies, type Policy } from "./policies";
import { policiesNl } from "./policies.nl";
import { policiesPtBR } from "./policies.pt-BR";

// Server-only, so a visitor downloads a legal page in their language alone.
const translations = { en: {}, nl: policiesNl, "pt-BR": policiesPtBR };

export function getPolicy(slug: "return-policy" | "terms" | "privacy", locale: Locale): Policy {
  return { ...policies[slug], ...(translations[locale] as Record<string, Partial<Policy>>)[slug] };
}
