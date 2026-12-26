import { CalendarDays, CircleCheckBig, Mail } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import type { Route } from "./+types/checkout-success";
import { i18nFrom, useI18n } from "~/i18n";
import { site } from "~/content/site";
import { showSurveyOptIn } from "~/lib/customer-reviews";
import { pageMeta, siteUrlFrom } from "~/lib/seo";

export function meta({ matches }: Route.MetaArgs) {
  const { locale, m } = i18nFrom(matches);
  return pageMeta({
    siteUrl: siteUrlFrom(matches),
    locale,
    title: `${m.meta.success} | Cakely`,
    description: m.meta.successDescription,
    path: "/checkout/success",
    noindex: true,
  });
}

type OrderState = {
  orderId?: string;
  email?: string;
  /** Delivery date as YYYY-MM-DD. */
  deliveryIso?: string;
  pickup?: boolean;
  total?: number;
} | null;

export default function CheckoutSuccess() {
  const { m, money, date } = useI18n();
  const t = m.success;
  // Passed by the checkout page; empty if this page is opened directly.
  const order = useLocation().state as OrderState;

  useEffect(() => {
    if (order?.orderId && order.email && order.deliveryIso) {
      showSurveyOptIn({ orderId: order.orderId, email: order.email, deliveryDate: order.deliveryIso });
    }
  }, [order?.orderId, order?.email, order?.deliveryIso]);

  return (
    <section className="container flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 py-16 text-center">
      <CircleCheckBig className="size-14 text-green-600" />
      <h1 className="text-3xl font-bold">{t.title}</h1>
      <p className="text-muted-foreground">
        {t.body}
      </p>

      {order?.email && (
        <ul className="w-full space-y-2 rounded-xl border p-5 text-left text-sm">
          <li className="flex items-center gap-3">
            <Mail className="size-4 shrink-0 text-muted-foreground" />
            <span>
              {t.confirmation} <strong>{order.email}</strong>
            </span>
          </li>
          {order.deliveryIso && (
            <li className="flex items-center gap-3">
              <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
              <span>
                {order.pickup ? t.pickupOn : t.deliveryOn} <strong>{date(order.deliveryIso)}</strong>
                {order.pickup ? t.pickupAfter : t.deliveryAfter}
              </span>
            </li>
          )}
          {order.total != null && (
            <li className="flex items-center justify-between border-t pt-2 font-semibold">
              <span>{m.cart.total}</span>
              <span>{money(order.total)}</span>
            </li>
          )}
        </ul>
      )}

      <p className="text-sm text-muted-foreground">
        {t.questions}{" "}
        <a href={`mailto:${site.email}`} className="underline underline-offset-2">
          {site.email}
        </a>{" "}
        {t.orMessage}{" "}
        <a href={site.socials.whatsapp} className="underline underline-offset-2" target="_blank" rel="noreferrer">
          WhatsApp
        </a>
        .
      </p>
      <Link to="/" className="mt-2 inline-flex h-10 items-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
        {t.home}
      </Link>
    </section>
  );
}
