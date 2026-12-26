import { Menu, Search, ShoppingCart, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useMatches } from "react-router";
import { useI18n } from "~/i18n";
import { site } from "~/content/site";
import { useCart } from "~/lib/cart";
import { LanguageSwitcher } from "./LanguageSwitcher";

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-md transition-colors hover:bg-current/10";

/** The header is purple with a peach logo on every page, and floats as a
 *  purple pill once scrolled. A page with a purple hero can opt in with
 *  `handle = { heroTone: "dark" }`: the header then turns transparent and the
 *  page slides up beneath it (so the hero, glow and all, runs behind it).
 *  Heroes on such pages add `pt-16` to clear the header. */
export type HeroTone = "dark";

function useHeroTone() {
  const matches = useMatches();
  for (let i = matches.length - 1; i >= 0; i--) {
    const tone = (matches[i].handle as { heroTone?: HeroTone } | undefined)?.heroTone;
    if (tone) return tone;
  }
  return undefined;
}

function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > threshold);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [threshold]);
  return scrolled;
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { m } = useI18n();
  const { count } = useCart();
  const location = useLocation();
  const tone = useHeroTone();
  const scrolled = useScrolled();
  // Every page floats the header as a pill once scrolled.
  const floating = scrolled;

  // Close the drawer whenever we navigate.
  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 text-peach transition-colors duration-300 ${
          tone ? "-mb-16 bg-transparent" : floating ? "bg-transparent" : "bg-primary"
        }`}
      >
        <div
          className={`relative flex items-center justify-between px-2 transition-all duration-300 sm:px-6 ${
            floating
              ? "mx-2 mt-2 h-14 rounded-full bg-primary/95 shadow-lg shadow-primary/20 ring-1 ring-white/10 sm:mx-4"
              : "h-16"
          }`}
        >
          <button type="button" className={iconButton} aria-label={m.nav.openMenu} aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </button>

          <Link
            to="/"
            aria-label={m.nav.logo}
            className="absolute left-14 top-1/2 flex h-14 -translate-y-1/2 items-center overflow-hidden sm:left-1/2 sm:-translate-x-1/2"
          >
            <img
              src={site.logo}
              alt="Cakely"
              width={144}
              height={144}
              className="logo-on-dark h-36 w-auto max-w-none max-[359px]:h-28 sm:h-44"
            />
          </Link>

          <div className="flex items-center gap-1">
            <LanguageSwitcher className={iconButton} />
            <Link to="/search" className={iconButton} aria-label={m.nav.search}>
              <Search className="size-5" />
            </Link>
            <Link to="/cart" className={`${iconButton} relative`} aria-label={m.nav.basket(count)}>
              <ShoppingCart className="size-5" />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-peach px-1 text-[10px] font-semibold leading-4.5 text-primary">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Menu drawer */}
      <div
        className={`fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <nav
        aria-label={m.nav.mainMenu}
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 left-0 z-[70] flex w-72 flex-col bg-primary text-peach shadow-lg transition-transform duration-300 sm:w-80 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button type="button" className={`${iconButton} absolute right-3 top-3 size-8 opacity-70 hover:opacity-100`} aria-label={m.nav.closeMenu} onClick={() => setOpen(false)}>
          <X className="size-4" />
        </button>
        <div className="flex h-28 items-center justify-center overflow-hidden">
          <img src={site.logo} alt="Cakely" width={176} height={176} className="logo-on-dark h-44 w-auto max-w-none" />
        </div>
        <ul className="border-b border-white/10 px-4 py-2">
          <li>
            <NavLink to="/" className="block rounded-md px-2 py-2 text-sm font-medium hover:bg-white/10">
              {m.nav.home}
            </NavLink>
          </li>
          <li>
            <NavLink to="/search" className="block rounded-md px-2 py-2 text-sm font-medium hover:bg-white/10">
              {m.nav.shop}
            </NavLink>
          </li>
        </ul>
        <ul className="border-b border-white/10 px-4 py-2">
          <li>
            <NavLink to="/return-policy" className="block rounded-md px-2 py-2 text-sm font-semibold hover:bg-white/10">
              {m.nav.returnPolicy}
            </NavLink>
          </li>
          <li>
            <NavLink to="/faq" className="block rounded-md px-2 py-2 text-sm font-semibold hover:bg-white/10">
              {m.nav.faq}
            </NavLink>
          </li>
        </ul>
      </nav>
    </>
  );
}
