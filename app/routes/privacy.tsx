import type { Route } from "./+types/privacy";
import { PolicyPage, policyMeta } from "~/components/PolicyPage";
import { getPolicy } from "~/content/policies.server";
import { requestLocale } from "~/i18n/locales";

export function loader({ request }: Route.LoaderArgs) {
  return getPolicy("privacy", requestLocale(request));
}

export function meta({ matches, loaderData }: Route.MetaArgs) {
  return loaderData ? policyMeta(loaderData, matches) : [];
}

export default function Privacy({ loaderData }: Route.ComponentProps) {
  return <PolicyPage policy={loaderData} />;
}
