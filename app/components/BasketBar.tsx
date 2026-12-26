// Floating basket bar, shown on every page once something is in the basket
// (except the basket and checkout themselves). It replaces the old "Added to
// basket" toast: the total updates the moment a cake is added, and screen
// readers hear the new total. It can be closed; it then stays hidden (for the
// tab, across pages) until the basket changes again.
import { ShoppingBag, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useRouteLoaderData } from "react-router";
import { useI18n } from "~/i18n";
import { useCart } from "~/lib/cart";
import { effectivePrice, type Product } from "~/lib/catalog";
import { MIN_ORDER_AMOUNT } from "~/lib/config";

const HIDDEN_ON = ["/cart", "/checkout"];
const DISMISSED_KEY = "cakely-basket-bar-closed";
const DISMISSED_EVENT = "cakely-basket-bar-closed";

function readDismissed() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

/** Basket summary from the live catalog. Sold-out cakes don't count towards
 *  the total, just as at checkout, which leaves them out; cakes no longer in
 *  the catalog aren't counted at all and are treated like sold-out ones. */
export function useBasketSummary() {
  const { lines, ready } = useCart();
  const root = useRouteLoaderData("root") as { products?: Product[] } | undefined;
  const products = root?.products ?? [];
  let total = 0;
  let count = 0;
  let hasSoldOut = false;
  for (const l of lines) {
    const p = products.find((x) => x.variantId === l.variantId);
    if (!p) {
      // An empty catalog means it didn't load (an error page), not that every cake is gone.
      if (products.length) hasSoldOut = true;
      continue;
    }
    count += l.quantity;
    if (p.available) total += effectivePrice(p) * l.quantity;
    else hasSoldOut = true;
  }
  return { ready, count, total, hasSoldOut, missing: Math.max(0, MIN_ORDER_AMOUNT - total), currency: products[0]?.currency };
}

/** Whether the bar is showing on this page, and how to close it. Shared, so
 *  the product page can bring back its own sticky button when it isn't. */
export function useBasketBar() {
  const summary = useBasketSummary();
  const { pathname } = useLocation();
  // The basket as it was when the bar was closed; a different basket shows it again.
  const signature = `${summary.count}:${summary.total}`;
  const [dismissed, setDismissed] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setDismissed(readDismissed());
    sync();
    window.addEventListener(DISMISSED_EVENT, sync);
    return () => window.removeEventListener(DISMISSED_EVENT, sync);
  }, []);
  const close = useCallback(() => {
    try {
      sessionStorage.setItem(DISMISSED_KEY, signature);
    } catch {
      // Storage unavailable: the event below still hides it for this page view.
    }
    setDismissed(signature);
    window.dispatchEvent(new Event(DISMISSED_EVENT));
  }, [signature]);
  // Not needed where the basket is already the page.
  const show = (summary.count > 0 || summary.hasSoldOut) && dismissed !== signature && !HIDDEN_ON.some((p) => pathname.startsWith(p));
  return { ...summary, show, close };
}

export function BasketBar() {
  const { m, money } = useI18n();
  const { ready, count, total, hasSoldOut, missing, currency, show, close } = useBasketBar();
  const progress = Math.min(1, total / MIN_ORDER_AMOUNT);
  const cakes = m.basketBar.cakes(count);
  const summary = `${cakes} · ${money(total, currency)}`;
  // Checkout only when it would go through; otherwise the basket explains why.
  const toCheckout = missing === 0 && !hasSoldOut;

  // Announce changes, not the basket that was already there on page load.
  const [announcement, setAnnouncement] = useState("");
  const lastCount = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (lastCount.current != null && lastCount.current !== count) {
      setAnnouncement(count > 0 ? m.basketBar.updated(summary) : m.basketBar.empty);
    }
    lastCount.current = count;
  }, [ready, count, summary, m]);

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <div
        aria-hidden={!show}
        inert={!show}
        className={`fixed inset-x-0 bottom-6 z-30 flex justify-center pl-4 pr-24 transition-all max-[359px]:pr-20 duration-500 md:px-4 ${
          show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"
        }`}
      >
        <div className="flex w-full max-w-xl items-center gap-2 rounded-full bg-primary py-2 pl-4 pr-1.5 max-[359px]:gap-1 max-[359px]:pr-1 text-primary-foreground shadow-2xl shadow-primary/30 sm:gap-3 sm:pl-5">
          <ShoppingBag className="hidden size-5 shrink-0 sm:block" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            {/* On phones there's no room for both, so the total goes first and the count below it. */}
            <p className="truncate text-sm font-semibold">
              <span className="hidden sm:inline">{cakes} · </span>
              {money(total, currency)}
            </p>
            {hasSoldOut ? (
              <p className="text-xs text-white/80">{m.basketBar.unavailable}</p>
            ) : missing > 0 ? (
              <div className="mt-1 flex items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                  <span
                    className="block h-full origin-left rounded-full bg-peach transition-transform duration-500"
                    style={{ transform: `scaleX(${progress})` }}
                  />
                </span>
                <span className="shrink-0 text-xs text-white/80">
                  {m.basketBar.toGo(money(missing, currency))}
                  <span className="hidden sm:inline"> {m.basketBar.forMinimum(money(MIN_ORDER_AMOUNT, currency))}</span>
                </span>
              </div>
            ) : (
              <p className="text-xs text-white/80">
                <span className="sm:hidden">{cakes}</span>
                <span className="hidden sm:inline">{m.basketBar.ready}</span>
              </p>
            )}
          </div>
          <Link
            to={toCheckout ? "/checkout" : "/cart"}
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-peach px-4 text-sm font-bold max-[359px]:px-3 text-primary transition-transform hover:scale-[1.03] sm:px-5"
          >
            {toCheckout ? m.basketBar.checkout : m.basketBar.basket}
          </Link>
          <button
            type="button"
            onClick={close}
            aria-label={m.basketBar.hide}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
