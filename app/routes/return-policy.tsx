import type { Route } from "./+types/return-policy";
import { PolicyPage, policyMeta } from "~/components/PolicyPage";
import { getPolicy } from "~/content/policies.server";
import { requestLocale } from "~/i18n/locales";

export function loader({ request }: Route.LoaderArgs) {
  return getPolicy("return-policy", requestLocale(request));
}

export function meta({ matches, loaderData }: Route.MetaArgs) {
  return loaderData ? policyMeta(loaderData, matches) : [];
}

export default function ReturnPolicy({ loaderData }: Route.ComponentProps) {
  return <PolicyPage policy={loaderData} />;
}
