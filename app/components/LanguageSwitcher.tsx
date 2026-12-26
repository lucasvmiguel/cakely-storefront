import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useRevalidator } from "react-router";
import { useI18n } from "~/i18n";
import { LOCALE_INFO, localeCookie, LOCALES, type Locale } from "~/i18n/locales";
import { LocaleFlags } from "./LocaleFlags";

/** Language menu in the navbar. Choosing one saves it in a cookie and reloads
 *  the page's data in that language, without a page load: the scroll position,
 *  the basket and a half-filled checkout all stay as they are. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, m } = useI18n();
  const { revalidate, state } = useRevalidator();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (next: Locale) => {
    setOpen(false);
    button.current?.focus();
    // Saved even when it's the current one: it may only be the browser's
    // language so far, and now it's a choice.
    document.cookie = localeCookie(next);
    if (next !== locale) void revalidate();
  };

  return (
    <div
      ref={root}
      className="relative"
      // Tabbing out of the menu closes it.
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        ref={button}
        type="button"
        aria-label={`${m.nav.language}: ${LOCALE_INFO[locale].name}`}
        aria-expanded={open}
        aria-controls="language-menu"
        aria-busy={state === "loading"}
        onClick={() => setOpen((o) => !o)}
        className={`${className} !w-auto gap-1.5 px-2 text-sm font-semibold`}
      >
        <LocaleFlags locale={locale} />
        {/* The narrowest phones only have room for the flag. */}
        <span className="max-[359px]:hidden">{LOCALE_INFO[locale].short}</span>
      </button>
      <ul
        id="language-menu"
        aria-label={m.nav.language}
        hidden={!open}
        className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-background p-1.5 text-primary shadow-xl shadow-primary/20 ring-1 ring-primary/10"
      >
        {LOCALES.map((l) => (
          <li key={l}>
            <button
              type="button"
              lang={LOCALE_INFO[l].htmlLang}
              aria-current={l === locale || undefined}
              onClick={() => choose(l)}
              className="flex h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors hover:bg-lavender/60 aria-[current]:font-bold"
            >
              <span className="flex items-center gap-3">
                <LocaleFlags locale={l} />
                {LOCALE_INFO[l].name}
              </span>
              {l === locale && <Check className="size-4" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
