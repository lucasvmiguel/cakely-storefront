import type { ReactNode } from "react";
import type { Locale } from "~/i18n/locales";

// Drawn as SVG because Windows shows flag emoji as plain letters. Details are
// simplified: they're only about 20 pixels wide.
const flags = {
  gb: (
    <>
      <path fill="#012169" d="M0 0h24v16H0z" />
      <path stroke="#fff" strokeWidth="3.2" d="m0 0 24 16M24 0 0 16" />
      <path stroke="#c8102e" strokeWidth="1.2" d="m0 0 24 16M24 0 0 16" />
      <path stroke="#fff" strokeWidth="5.2" d="M12 0v16M0 8h24" />
      <path stroke="#c8102e" strokeWidth="3" d="M12 0v16M0 8h24" />
    </>
  ),
  us: (
    <>
      <path fill="#fff" d="M0 0h24v16H0z" />
      <path stroke="#b22234" strokeWidth="2.29" d="M0 1.14h24M0 5.71h24M0 10.29h24M0 14.86h24" />
      <path fill="#3c3b6e" d="M0 0h11v9.14H0z" />
      <path stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0 2.8" d="M1.4 2h9M2.8 4.6h7M1.4 7.2h9" />
    </>
  ),
  nl: (
    <>
      <path fill="#fff" d="M0 0h24v16H0z" />
      <path fill="#ae1c28" d="M0 0h24v5.33H0z" />
      <path fill="#21468b" d="M0 10.67h24V16H0z" />
    </>
  ),
  br: (
    <>
      <path fill="#009b3a" d="M0 0h24v16H0z" />
      <path fill="#fedf00" d="m12 1.8 10 6.2-10 6.2L2 8z" />
      <circle cx="12" cy="8" r="3.6" fill="#002776" />
      <path fill="none" stroke="#fff" strokeWidth=".8" d="M8.6 7.2c2.4-.5 5 .1 6.7 1.9" />
    </>
  ),
  pt: (
    <>
      <path fill="#da291c" d="M0 0h24v16H0z" />
      <path fill="#046a38" d="M0 0h9.6v16H0z" />
      <circle cx="9.6" cy="8" r="3.5" fill="#ffe900" />
      <path fill="#da291c" stroke="#fff" strokeWidth=".7" d="M7.9 6.2h3.4v2.2a1.7 1.7 0 0 1-3.4 0z" />
    </>
  ),
} satisfies Record<string, ReactNode>;

/** The countries each language stands for; the first one's flag is in front. */
const COUNTRIES: Record<Locale, (keyof typeof flags)[]> = {
  en: ["gb", "us"],
  nl: ["nl"],
  "pt-BR": ["br", "pt"],
};

/** A language's flag, or two overlapping ones. Decorative: always show the
 *  language's name next to it. */
export function LocaleFlags({ locale }: { locale: Locale }) {
  const [front, back] = COUNTRIES[locale];
  const flag = "absolute h-3.5 w-5.25 rounded-[3px] ring-1";
  return (
    <span className="relative block h-6 w-8.5 shrink-0" aria-hidden="true">
      {back && (
        <svg viewBox="0 0 24 16" className={`${flag} left-0 top-0 ring-primary/15`}>
          {flags[back]}
        </svg>
      )}
      <svg
        viewBox="0 0 24 16"
        className={`${flag} ${back ? "bottom-0 right-0 ring-background" : "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ring-primary/15"}`}
      >
        {flags[front]}
      </svg>
    </span>
  );
}
