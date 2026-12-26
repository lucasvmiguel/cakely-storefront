import { Lock, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/cart";
import { i18nFrom, useI18n } from "~/i18n";
import { useRootData } from "~/lib/root-data";
import { describeBoxes, useBirthdayMixes } from "~/lib/birthday-mix";
import { BIRTHDAY_SLUG, effectivePrice, type Product } from "~/lib/catalog";
import { track } from "~/lib/analytics";
import { useCart } from "~/lib/cart";
import { productImage, stopSkeleton } from "~/lib/images";
import { MIN_ORDER_AMOUNT } from "~/lib/config";
import { EUR } from "~/lib/money";
import { pageMeta, siteUrlFrom } from "~/lib/seo";

export function meta({ matches }: Route.MetaArgs) {
  const { locale, m } = i18nFrom(matches);
  return pageMeta({
    siteUrl: siteUrlFrom(matches),
    locale,
    title: `${m.meta.cart} | Cakely`,
    description: m.meta.cartDescription,
    path: "/cart",
    noindex: true,
  });
}

export default function Cart() {
  const { m, money } = useI18n();
  const t = m.cart;
  const root = useRootData();
  const { lines, ready, setQuantity, remove } = useCart();
  const [birthdayMixes, saveBirthdayMixes] = useBirthdayMixes();

  // Fewer Birthday Specials means the last boxes' flavour mixes go too, so a
  // box added later doesn't inherit them (lib/birthday-mix).
  const changeQuantity = (p: Product, quantity: number) => {
    if (p.slug === BIRTHDAY_SLUG && quantity < birthdayMixes.length) saveBirthdayMixes(birthdayMixes.slice(0, Math.max(0, quantity)));
    setQuantity(p.variantId, quantity);
  };
  const removeLine = (p: Product) => {
    if (p.slug === BIRTHDAY_SLUG) saveBirthdayMixes([]);
    remove(p.variantId);
  };

  const byVariant = new Map<string, Product>((root?.products ?? []).map((p) => [p.variantId, p]));
  const items = lines
    .map((l) => ({ line: l, product: byVariant.get(l.variantId) }))
    .filter((i): i is { line: typeof i.line; product: Product } => !!i.product);
  const currency = items[0]?.product.currency ?? EUR;
  const subtotal = items.reduce((sum, i) => sum + effectivePrice(i.product) * i.line.quantity, 0);
  const belowMinimum = subtotal < MIN_ORDER_AMOUNT;
  const unavailable = items.some((i) => !i.product.available);

  const viewTracked = useRef(false);
  useEffect(() => {
    if (!ready || viewTracked.current) return;
    viewTracked.current = true;
    track.viewCart(items.map((i) => ({ product: i.product, quantity: i.line.quantity })));
  });



  if (!ready) return <div className="min-h-[60vh]" />;

  if (!items.length) {
    return (
      <section className="container flex min-h-[60vh] flex-col items-center justify-center gap-4 py-16 text-center">
        <div className="flex size-20 items-center justify-center rounded-full bg-peach">
          <ShoppingCart className="size-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{t.emptyTitle}</h1>
        <p className="text-muted-foreground">{t.emptyBody}</p>
        <Link to="/search" className="inline-flex h-12 items-center rounded-full bg-primary px-7 font-semibold text-primary-foreground transition-transform hover:scale-[1.03]">
          {t.continue}
        </Link>
      </section>
    );
  }

  return (
    <section className="container py-10 md:py-16">
      <h1 className="text-4xl font-bold tracking-[-0.03em] md:text-5xl">{t.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.subtitle}</p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="h-fit space-y-3">
          {items.map(({ line, product: p }) => (
            <li key={line.variantId} className="flex gap-4 rounded-3xl bg-peach/60 p-3 sm:p-4">
              <Link to={`/products/${p.slug}`} className="skeleton size-24 shrink-0 overflow-hidden rounded-2xl bg-background max-[359px]:size-20">
                {p.images[0] && (
                  <img
                    ref={stopSkeleton}
                    src={productImage(p.images[0], 200)}
                    alt={p.title}
                    width={96}
                    height={96}
                    className={`size-full object-cover ${p.slug === BIRTHDAY_SLUG ? "" : "photo-blend"}`}
                  />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/products/${p.slug}`} className="font-bold hover:underline">
                    {p.title}
                  </Link>
                  <span className="font-semibold">{money(effectivePrice(p) * line.quantity, p.currency)}</span>
                </div>
                <p className="text-sm text-muted-foreground">{t.each(money(effectivePrice(p), p.currency))}</p>
                {p.slug === BIRTHDAY_SLUG &&
                  describeBoxes(birthdayMixes, line.quantity, root?.products ?? [], m.boxes).map((d) => (
                    <p key={d} className="text-xs text-primary/80">
                      🎉 {d}
                    </p>
                  ))}
                <p className={`text-xs ${p.available ? "text-green-700" : "text-red-700"}`}>
                  {p.available ? t.inStock : t.soldOut}
                </p>
                <div className="mt-auto flex items-center gap-2 pt-2">
                  <div className="flex items-center rounded-full bg-background p-1">
                    <button
                      type="button"
                      aria-label={t.decrease(p.title)}
                      onClick={() => changeQuantity(p, line.quantity - 1)}
                      className="flex size-8 items-center justify-center rounded-full hover:bg-lavender"
                    >
                      {line.quantity === 1 ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}
                    </button>
                    <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={t.increase(p.title)}
                      onClick={() => changeQuantity(p, line.quantity + 1)}
                      className="flex size-8 items-center justify-center rounded-full hover:bg-lavender"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(p)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary/70 transition-colors hover:bg-background hover:text-primary"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    {/* Only the icon on phones: longer translations don't fit next to the quantity. */}
                    <span className="max-sm:sr-only">{t.remove}</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="theme-accent h-fit rounded-3xl bg-lavender/60 p-6 lg:sticky lg:top-24">
          <h2 className="text-xl font-bold">{t.summary}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t.subtotal}</dt>
              <dd className="font-medium">{money(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{t.shipping}</dt>
              <dd className="text-right text-muted-foreground">{t.atCheckout}</dd>
            </div>
          </dl>
          <hr className="my-4 border-primary/10" />
          <div className="flex justify-between font-semibold">
            <span>{t.total}</span>
            <span>{money(subtotal, currency)}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{t.coupons}</p>

          {belowMinimum && (
            <div className="mt-4 rounded-2xl bg-peach px-4 py-3 text-sm">
              {t.minimum(money(MIN_ORDER_AMOUNT, currency))} {t.addBefore}{" "}
              <strong>{money(MIN_ORDER_AMOUNT - subtotal, currency)}</strong> {t.addAfter}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (subtotal / MIN_ORDER_AMOUNT) * 100)}%` }} />
              </div>
            </div>
          )}

          {belowMinimum || unavailable ? (
            <button
              type="button"
              disabled
              className="mt-4 inline-flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-primary px-4 font-semibold text-primary-foreground opacity-50"
            >
              {t.proceed}
            </button>
          ) : (
            <Link
              to="/checkout"
              className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-4 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t.proceed}
            </Link>
          )}
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3" /> {t.secure}
          </p>
          <Link to="/search" className="mt-4 block text-center text-sm underline-offset-2 hover:underline">
            {t.continue}
          </Link>
        </aside>
      </div>
    </section>
  );
}
