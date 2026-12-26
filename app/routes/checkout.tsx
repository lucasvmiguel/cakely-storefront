import { CalendarDays, Lock, MapPin, Tag, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Calendar } from "~/components/Calendar";
import type { Route } from "./+types/checkout";
import { track } from "~/lib/analytics";
import { i18nFrom, useI18n } from "~/i18n";
import type { CheckoutErrorKey } from "~/i18n/en";
import { useCart } from "~/lib/cart";
import { productImage, stopSkeleton } from "~/lib/images";
import { birthdayOrderNote, clearBirthdayMixes, describeBoxes, useBirthdayMixes } from "~/lib/birthday-mix";
import { BIRTHDAY_SLUG, effectivePrice, type Product } from "~/lib/catalog";
import {
  CheckoutError,
  createCart,
  defaultShippingOption,
  isPickup,
  PICKUP_ADDRESS,
  placeOrder,
  setDiscountCodes,
  setShippingMethod,
  shippingOptions,
  updateCart,
  type Address,
  type HostingerCart,
  type Session,
  type ShippingOption,
} from "~/lib/checkout";
import { clearDraft, readDraft, saveDraft } from "~/lib/checkout-draft";
import { MIN_ORDER_AMOUNT, PAYMENT_METHODS } from "~/lib/config";
import { deliveryDates, formatDeliveryDate, fromIso, isValidDeliveryDate, toIso } from "~/lib/delivery";
import { EUR } from "~/lib/money";
import { useRootData } from "~/lib/root-data";
import { pageMeta, siteUrlFrom } from "~/lib/seo";

export function meta({ matches }: Route.MetaArgs) {
  const { locale, m } = i18nFrom(matches);
  return pageMeta({
    siteUrl: siteUrlFrom(matches),
    locale,
    title: `${m.meta.checkout} | Cakely`,
    description: m.meta.checkoutDescription,
    path: "/checkout",
    noindex: true,
  });
}

type Form = {
  name: string;
  email: string;
  phone: string;
  street: string;
  apartment: string;
  postalCode: string;
};

// We only deliver in Amsterdam, so the city isn't something customers type.
/** Longest second address line we send: a common database limit, so a long
 *  Birthday Special note can't make Hostinger reject the order. */
const ADDRESS_LINE_MAX = 255;

const DELIVERY_CITY = "Amsterdam";

const EMPTY_FORM: Form = {
  name: "",
  email: "",
  phone: "",
  street: "",
  apartment: "",
  postalCode: "",
};

const codesOf = (cart: HostingerCart) =>
  (cart.discounts ?? []).map((d) => d.code).filter((c): c is string => !!c);

const savedCodes = () => {
  const codes = readDraft()?.codes;
  return Array.isArray(codes) ? codes.filter((c): c is string => typeof c === "string" && !!c) : [];
};

const input =
  "h-11 w-full rounded-2xl border border-primary/15 bg-background px-4 text-sm outline-none transition-shadow focus:border-primary focus:ring-2 focus:ring-primary/20";
const label = "mb-1.5 block text-sm font-medium";

function Field({
  id,
  text,
  optional,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: keyof Form; text: string; optional?: boolean }) {
  const { m } = useI18n();
  return (
    <div className={className}>
      <label htmlFor={id} className={label}>
        {text} {optional && <span className="font-normal text-muted-foreground">{m.checkout.optional}</span>}
      </label>
      <input id={id} name={id} required={!optional} className={input} {...props} />
    </div>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-peach/50 p-5 md:p-7">
      <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Checkout() {
  const { m, money, date } = useI18n();
  const t = m.checkout;
  const root = useRootData();
  const { lines, ready, clear } = useCart();
  const navigate = useNavigate();

  const byVariant = useMemo(
    () => new Map<string, Product>((root?.products ?? []).map((p) => [p.variantId, p])),
    [root?.products],
  );
  const items = lines
    .map((l) => ({ line: l, product: byVariant.get(l.variantId) }))
    .filter((i): i is { line: typeof i.line; product: Product } => !!i.product && i.product.available);
  const currency = items[0]?.product.currency ?? EUR;
  const subtotal = items.reduce((sum, i) => sum + effectivePrice(i.product) * i.line.quantity, 0);
  const [birthdayMixes] = useBirthdayMixes();
  const birthdayQty = items.find((i) => i.product.slug === BIRTHDAY_SLUG)?.line.quantity ?? 0;

  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const available = useMemo(() => deliveryDates().map((d) => fromIso(d.iso)), []);
  const availableIsos = useMemo(() => new Set(available.map(toIso)), [available]);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [paymentId, setPaymentId] = useState(PAYMENT_METHODS[0]?.id ?? "");
  const [agreed, setAgreed] = useState(false);

  // The Hostinger cart behind this checkout, created when the page opens so we
  // can show the real shipping price and validate discount codes.
  const [session, setSession] = useState<Session | null>(null);
  const [hCart, setHCart] = useState<HostingerCart | null>(null);
  const [options, setOptions] = useState<ShippingOption[]>([]);
  const [shippingOptionId, setShippingOptionId] = useState<string | null>(null);
  const [shippingStatus, setShippingStatus] = useState<"idle" | "loading">("idle");
  const [shippingError, setShippingError] = useState<CheckoutErrorKey | null>(null);
  const pickup = isPickup(options.find((o) => o.id === shippingOptionId));
  // Nothing is selected until the customer chooses, unless Hostinger has a default.
  const delivery = !!shippingOptionId && !pickup;
  // Its texts that depend on that choice.
  const dateTexts = t.date[pickup ? "pickup" : delivery ? "delivery" : "either"];
  // Errors are kept as keys, so they follow a language switch.
  const [setupError, setSetupError] = useState<CheckoutErrorKey | null>(null);

  const [code, setCode] = useState("");
  const [codeStatus, setCodeStatus] = useState<"idle" | "loading">("idle");
  const [codeError, setCodeError] = useState<CheckoutErrorKey | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<CheckoutErrorKey | null>(null);
  const placed = useRef(false);
  const started = useRef(false);
  // The basket the Hostinger cart was created from. The basket syncs across
  // tabs, so it can change after that; the order must not go out stale.
  const linesKey = JSON.stringify(items.map((i) => i.line));
  const cartLinesKey = useRef<string | null>(null);

  // Bring back what was filled in before a refresh, then keep it saved.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const draft = readDraft();
    const saved: Partial<Record<keyof Form, unknown>> = draft?.form ?? {};
    setForm((f) => {
      const next = { ...f };
      for (const key of Object.keys(EMPTY_FORM) as (keyof Form)[]) {
        if (typeof saved[key] === "string") next[key] = saved[key];
      }
      return next;
    });
    if (typeof draft?.deliveryDate === "string" && isValidDeliveryDate(draft.deliveryDate)) {
      setDeliveryDate(draft.deliveryDate);
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored || placed.current) return;
    // Until the Hostinger cart is ready, keep the codes and shipping option
    // saved earlier: they're applied again once it is.
    saveDraft({
      form,
      deliveryDate,
      codes: hCart ? codesOf(hCart) : savedCodes(),
      shippingOptionId: shippingOptionId ?? readDraft()?.shippingOptionId ?? null,
    });
  }, [restored, form, deliveryDate, hCart, shippingOptionId]);

  useEffect(() => {
    if (!ready || !root || started.current || !items.length || subtotal < MIN_ORDER_AMOUNT) return;
    started.current = true;
    cartLinesKey.current = linesKey;
    track.beginCheckout(items.map((i) => ({ product: i.product, quantity: i.line.quantity })));
    (async () => {
      try {
        // Hostinger only accepts https return URLs, so the local dev server
        // (plain http) passes the live site's URL instead, as manual-order does.
        const origin = window.location.protocol === "https:" ? window.location.origin : root.siteUrl;
        const { session } = await createCart(root.salesChannelId, items.map((i) => i.line), origin);
        // Shipping options depend on the country; we only deliver in the Netherlands.
        let cart = await updateCart(session, { shipping_address: { country_code: "nl", city: DELIVERY_CITY } });
        const options = await shippingOptions(session);
        if (!options.length) throw new Error("No shipping options are available.");
        const savedId = readDraft()?.shippingOptionId;
        const option = options.find((o) => o.id === savedId) ?? defaultShippingOption(options);
        if (option) cart = await setShippingMethod(session, option.id);
        const codes = savedCodes();
        if (codes.length) {
          try {
            cart = await setDiscountCodes(session, codes);
          } catch {
            setCodeError("codeReapply");
          }
        }
        setSession(session);
        setOptions(options);
        setShippingOptionId(option?.id ?? null);
        setHCart(cart);
      } catch (e) {
        console.error(e);
        setSetupError("setup");
      }
    })();
  });

  if (!ready) return <div className="min-h-[60vh]" />;
  if (!placed.current && (!items.length || subtotal < MIN_ORDER_AMOUNT)) return <Navigate to="/cart" replace />;

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const appliedCodes = hCart ? codesOf(hCart) : [];
  const shipping = hCart?.shipping_total ?? null;
  const discount = hCart?.discount_total ?? 0;
  const total = hCart ? hCart.total : null;

  // Changing the shipping option and the codes both reprice the cart, so only
  // one runs at a time, and no order goes out in between.
  const updating = shippingStatus === "loading" || codeStatus === "loading";

  async function chooseShipping(id: string) {
    if (!session || updating || submitting || id === shippingOptionId) return;
    const previous = shippingOptionId;
    setShippingOptionId(id);
    setShippingStatus("loading");
    setShippingError(null);
    try {
      setHCart(await setShippingMethod(session, id));
    } catch (err) {
      console.error(err);
      setShippingOptionId(previous);
      setShippingError("shipping");
    } finally {
      setShippingStatus("idle");
    }
  }

  async function applyCode(e?: FormEvent) {
    e?.preventDefault();
    const value = code.trim().toUpperCase();
    if (!session || !value || updating || submitting) return;
    setCodeStatus("loading");
    setCodeError(null);
    try {
      setHCart(await setDiscountCodes(session, [...new Set([...appliedCodes, value])]));
      setCode("");
    } catch (err) {
      setCodeError(
        err instanceof CheckoutError && err.status === 404
          ? "codeInvalid"
          : "codeApply",
      );
    } finally {
      setCodeStatus("idle");
    }
  }

  async function removeCode(c: string) {
    if (!session || updating || submitting) return;
    setCodeStatus("loading");
    try {
      setHCart(await setDiscountCodes(session, appliedCodes.filter((x) => x !== c)));
    } catch {
      setCodeError("codeRemove");
    } finally {
      setCodeStatus("idle");
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!session || updating || submitting) return;
    if (!shippingOptionId) {
      setError("chooseMethod");
      return;
    }
    if (linesKey !== cartLinesKey.current) {
      setError("basketChanged");
      return;
    }
    if (!isValidDeliveryDate(deliveryDate)) {
      setError(pickup ? "pickupDate" : "deliveryDate");
      document.getElementById("delivery-date")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const address: Address = {
        // Hostinger joins first and last name into one "name" on the order, so
        // the full name goes in first_name.
        first_name: form.name.trim(),
        last_name: null,
        phone: form.phone.trim(),
        // A pickup order needs no address. Leave out one typed before
        // switching to pickup, so the order doesn't look like a delivery.
        address_1: pickup ? "" : form.street.trim(),
        apartment: pickup ? undefined : form.apartment.trim() || undefined,
        city: DELIVERY_CITY,
        postal_code: pickup ? "" : form.postalCode.trim().toUpperCase(),
        country_code: "nl",
      };
      // Hostinger has no delivery-date or note field; the second address line
      // shows up on the order in the dashboard and in order emails. The
      // flavours chosen for Birthday Special boxes, if any, follow the date,
      // kept short enough for an address line (lib/birthday-mix). The bakery
      // reads this, so it is in English whatever the customer's language.
      const deliveryNote = `${pickup ? "Pickup" : "Delivery"}: ${formatDeliveryDate(deliveryDate)}`;
      const birthdayNote = birthdayOrderNote(
        birthdayMixes,
        birthdayQty,
        root?.products ?? [],
        ADDRESS_LINE_MAX - deliveryNote.length - 3,
      );
      await updateCart(session, {
        email: form.email.trim(),
        shipping_address: { ...address, ...(pickup && PICKUP_ADDRESS), address_2: birthdayNote ? `${deliveryNote} · ${birthdayNote}` : deliveryNote },
        billing_address: address,
      });
      const cart = await setShippingMethod(session, shippingOptionId);
      const order = await placeOrder(session, paymentId);

      placed.current = true;
      clearDraft();
      track.purchase({
        id: order.id,
        items: items.map((i) => ({ product: i.product, quantity: i.line.quantity })),
        // GA4 revenue is `value` alone, so it must include delivery.
        value: cart.total,
        shipping: cart.shipping_total,
        coupon: appliedCodes.join(",") || undefined,
      });
      clear();
      clearBirthdayMixes();
      navigate("/checkout/success", {
        replace: true,
        state: {
          orderId: order.id,
          email: form.email.trim(),
          deliveryIso: deliveryDate,
          pickup,
          total: cart.total,
        },
      });
    } catch (err) {
      console.error(err);
      setError(
        err instanceof CheckoutError && err.code === "customer_information_missing"
          ? "missing"
          : "order",
      );
      setSubmitting(false);
    }
  }

  return (
    <section className="container py-10 md:py-14">
      <Link to="/cart" className="text-sm text-muted-foreground hover:text-foreground hover:underline">
        ← {t.back}
      </Link>
      <h1 className="mt-3 text-4xl font-bold tracking-[-0.03em] md:text-5xl">{t.title}</h1>

      {setupError && (
        <p role="alert" className="mt-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {t.errors[setupError]}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form id="checkout" onSubmit={submit} className="space-y-6">
          <Section step={1} title={t.contact}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="name" text={t.name} autoComplete="name" value={form.name} onChange={set("name")} className="sm:col-span-2" />
              <Field id="email" text={t.email} type="email" autoComplete="email" value={form.email} onChange={set("email")} />
              <Field id="phone" text={t.phone} type="tel" autoComplete="tel" placeholder="+31 6 12345678" value={form.phone} onChange={set("phone")} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t.contactNote}</p>
          </Section>

          <Section step={2} title={t.method}>
            {!options.length ? (
              <p className="text-sm text-muted-foreground">{setupError ? t.methodsUnavailable : t.methodsLoading}</p>
            ) : (
              <fieldset className="space-y-2" disabled={updating || submitting}>
                <legend className="sr-only">{t.method}</legend>
                {options.map((o) => (
                  <label
                    key={o.id}
                    className={`flex cursor-pointer gap-3 rounded-2xl border-2 bg-background p-4 ${shippingOptionId === o.id ? "border-primary" : "border-transparent"}`}
                  >
                    <input
                      type="radio"
                      name="shipping"
                      value={o.id}
                      required
                      checked={shippingOptionId === o.id}
                      onChange={() => chooseShipping(o.id)}
                      className="mt-1 size-4 accent-primary"
                    />
                    <span className="flex-1">
                      <span className="block font-medium">{o.name ? (t.optionNames[o.name.trim().toLowerCase()] ?? o.name) : t.delivery}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {isPickup(o) ? t.pickupNote : t.deliveryNote(DELIVERY_CITY)}
                      </span>
                    </span>
                    {o.amount != null && (
                      <span className="text-sm font-medium">{o.amount === 0 ? t.free : money(o.amount, currency)}</span>
                    )}
                  </label>
                ))}
              </fieldset>
            )}
            {shippingError && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {t.errors[shippingError]}
              </p>
            )}
          </Section>

          {delivery && (
            <Section step={3} title={t.address}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="street" text={t.street} autoComplete="address-line1" value={form.street} onChange={set("street")} className="sm:col-span-2" />
                <Field id="apartment" text={t.apartment} optional autoComplete="address-line2" value={form.apartment} onChange={set("apartment")} className="sm:col-span-2" />
                <Field
                  id="postalCode"
                  text={t.postalCode}
                  autoComplete="postal-code"
                  placeholder="1012 AB"
                  pattern="^\s*\d{4}\s?[A-Za-z]{2}\s*$"
                  title={t.postalCodeHint}
                  value={form.postalCode}
                  onChange={set("postalCode")}
                />
                <div>
                  <span id="city-label" className={label}>
                    {t.city}
                  </span>
                  <p
                    aria-labelledby="city-label"
                    className="flex h-11 items-center gap-2 rounded-2xl bg-background/60 px-4 text-sm text-muted-foreground"
                  >
                    <MapPin className="size-4 shrink-0" /> {DELIVERY_CITY}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{t.onlyAmsterdam}</p>
            </Section>
          )}

          <Section step={delivery ? 4 : 3} title={dateTexts.title}>
            <fieldset id="delivery-date">
              <legend className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays className="size-4" />
                {dateTexts.days}
              </legend>
              <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,320px)_1fr]">
                <Calendar
                  mode="single"
                  weekStartsOn={1}
                  defaultMonth={available[0]}
                  startMonth={available[0]}
                  endMonth={available.at(-1)}
                  selected={deliveryDate ? fromIso(deliveryDate) : undefined}
                  onSelect={(day) => setDeliveryDate(day ? toIso(day) : "")}
                  disabled={(day) => !availableIsos.has(toIso(day))}
                  modifiers={{ available }}
                  modifiersClassNames={{ available: "[&>button]:font-semibold [&>button]:text-foreground [&>button]:bg-peach/60" }}
                  className="w-full rounded-2xl bg-background"
                />
                <div className="rounded-2xl bg-background px-4 py-3 text-sm" aria-live="polite">
                  {deliveryDate ? (
                    <>
                      <span className="block text-muted-foreground">{dateTexts.yours}</span>
                      <span className="mt-0.5 block font-semibold">{date(deliveryDate)}</span>
                      <span className="mt-0.5 block text-muted-foreground">{dateTexts.note}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">{t.pickDate}</span>
                  )}
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {dateTexts.cutoff}
              </p>
            </fieldset>
          </Section>

          <Section step={delivery ? 5 : 4} title={t.payment}>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method.id}
                  className={`flex cursor-pointer gap-3 rounded-2xl border-2 bg-background p-4 ${paymentId === method.id ? "border-primary" : "border-transparent"}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method.id}
                    checked={paymentId === method.id}
                    onChange={() => setPaymentId(method.id)}
                    className="mt-1 size-4 accent-primary"
                  />
                  <span>
                    <span className="block font-medium">{method.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{t.paymentMethods[method.title] ?? method.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </Section>

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              required
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span className="text-muted-foreground">
              {t.agree}{" "}
              <Link to="/terms" target="_blank" className="underline underline-offset-2">
                {m.nav.terms}
              </Link>
              {t.agreeComma}{" "}
              <Link to="/privacy" target="_blank" className="underline underline-offset-2">
                {m.nav.privacy}
              </Link>{" "}
              {t.and}{" "}
              <Link to="/return-policy" target="_blank" className="underline underline-offset-2">
                {m.nav.returnPolicy}
              </Link>
              .
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
              {t.errors[error]}
            </p>
          )}

          {/* On large screens the button sits in the summary column. */}
          <button
            type="submit"
            disabled={!session || updating || submitting}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"
          >
            {submitting ? t.placing : total != null && shippingOptionId ? `${t.place} · ${money(total, currency)}` : t.place}
          </button>
        </form>

        <aside className="theme-accent h-fit space-y-4 rounded-3xl bg-lavender/60 p-6 lg:sticky lg:top-24">
          <h2 className="text-xl font-bold">{m.cart.summary}</h2>
          <ul className="space-y-3">
            {items.map(({ line, product: p }) => (
              <li key={line.variantId} className="flex items-center gap-3">
                <div className="skeleton size-14 shrink-0 overflow-hidden rounded-2xl bg-background">
                  {p.images[0] && <img ref={stopSkeleton} src={productImage(p.images[0], 120)} alt="" width={56} height={56} className="size-full object-cover" />}
                </div>
                <div className="flex-1 text-sm">
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-muted-foreground">{t.quantity(line.quantity)}</p>
                  {p.slug === BIRTHDAY_SLUG &&
                    describeBoxes(birthdayMixes, line.quantity, root?.products ?? [], m.boxes).map((d) => (
                      <p key={d} className="text-xs text-muted-foreground">
                        {d}
                      </p>
                    ))}
                </div>
                <span className="text-sm font-medium">{money(effectivePrice(p) * line.quantity, p.currency)}</span>
              </li>
            ))}
          </ul>

          <form onSubmit={applyCode} className="flex gap-2 border-t border-primary/10 pt-4">
            <label htmlFor="discount" className="sr-only">
              {t.discountCode}
            </label>
            <input
              id="discount"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t.discountCode}
              autoComplete="off"
              className={`${input} h-10 uppercase placeholder:normal-case`}
            />
            <button
              type="submit"
              disabled={!session || !code.trim() || updating || submitting}
              className="h-10 shrink-0 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {codeStatus === "loading" ? "…" : t.apply}
            </button>
          </form>
          {codeError && <p className="-mt-2 text-sm text-red-700">{t.errors[codeError]}</p>}
          {appliedCodes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {appliedCodes.map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-peach px-3 py-1 text-xs font-semibold">
                  <Tag className="size-3" /> {c}
                  <button type="button" onClick={() => removeCode(c)} aria-label={t.removeCode(c)} className="opacity-60 hover:opacity-100">
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <dl className="space-y-2 border-t border-primary/10 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{m.cart.subtotal}</dt>
              <dd>{money(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{pickup ? t.pickup : delivery ? t.delivery : t.method}</dt>
              <dd>{shipping == null ? "…" : !shippingOptionId ? t.notChosen : shipping === 0 ? t.free : money(shipping, currency)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>{t.discount}</dt>
                <dd>−{money(discount, currency)}</dd>
              </div>
            )}
          </dl>
          <div className="flex justify-between border-t border-primary/10 pt-4 text-lg font-semibold">
            <span>{m.cart.total}</span>
            <span>{total == null ? "…" : money(total, currency)}</span>
          </div>
          {deliveryDate && (
            <p className="flex items-center gap-2 rounded-2xl bg-background px-4 py-3 text-sm">
              <CalendarDays className="size-4 shrink-0" /> {dateTexts.on(date(deliveryDate))}
            </p>
          )}

          <button
            type="submit"
            form="checkout"
            disabled={!session || updating || submitting}
            className="hidden h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
          >
            {submitting ? t.placing : t.place}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3" /> {t.secure}
          </p>
        </aside>
      </div>
    </section>
  );
}
