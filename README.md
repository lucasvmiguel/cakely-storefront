# Cakely storefront

The trycakely.com storefront, with **Hostinger Ecommerce** as the backend.

- **Frontend:** React Router (SSR) + Vite + React + Tailwind, served by a small Express server (`server.js`).
- **Catalog:** fetched live from the Hostinger Storefront API for the custom sales channel `scha_01M57MQ3C0DCZN4WGXTYEFQ1BS`. It is cached in memory for 60s, so product, price and stock edits in the Hostinger dashboard show up without a redeploy.
- **Basket:** kept in the browser (`localStorage`). It stores only variant ids and quantities.
- **Checkout:** runs on the site itself at `/checkout` (`app/routes/checkout.tsx`, `app/lib/checkout.ts`). The customer never leaves trycakely.com. Orders are created in Hostinger and appear in the dashboard as usual. See [Checkout](#checkout) below.
- **€20 minimum order:** enforced in the basket.

No API keys or secrets are needed. The Storefront API is public.

## Managing the shop

Do everything in the Hostinger Ecommerce dashboard: products, prices, photos, stock, shipping, payment methods and orders.

A few things live in this repo instead:

| What | Where |
| --- | --- |
| Product URL slugs (`/products/coconut`), flavour, jar weight for the €/kg line | `app/lib/catalog.ts` (`SKU_EXTRAS`, keyed by SKU) |
| All page texts, including the home page copy (headline, tickers, birthday section, how it works) | `app/i18n/en.ts`, `nl.ts` and `pt-BR.ts` |
| Dutch and Portuguese product names, descriptions and allergens | `app/i18n/products.server.ts` |
| Contact details, socials | `app/content/site.ts` |
| FAQ, in all three languages | `app/content/faq.ts` |
| Return policy, terms, privacy (Markdown) | `app/content/policies.ts` (English), `policies.nl.ts`, `policies.pt-BR.ts` |
| Marketing images | `public/images/` |

**Adding a new product:**
1. Create it in Hostinger and add it to the **Cakely** custom sales channel.
2. Give it a SKU.
3. Optionally add the SKU to `SKU_EXTRAS` to get a nice URL slug, a flavour filter and the €/kg line. Without an entry, the product still appears, using Hostinger's slug.

4. Add its Dutch and Portuguese texts to `app/i18n/products.server.ts`. Until then they show in English. See [Languages](#languages).

**Birthday Special:** the home page's "Plan the party" section appears automatically once a product with SKU `1007` is in stock in the channel.

## Languages

The site is in English, Dutch and Brazilian Portuguese. Visitors switch with the globe button in the navbar.

- **Which language a visitor gets:** the one they chose before, else the best match for their browser's languages, else English (`app/i18n/locales.ts`).
- **Remembering the choice:** it's kept for a year in the `cakely-locale` cookie, renewed on every visit. The cookie is only set when someone picks a language.
- **URLs are the same in every language.** Search engines therefore mostly see the English pages.
- **Changing a text:** change it in all three language files. `npm run typecheck` fails if a text is missing from one of them, but it can't tell that a translation is out of date.
- **Product texts** come from Hostinger in English. Translations in `app/i18n/products.server.ts` are looked up by the exact English text, so after an edit in Hostinger that text shows in English until its translation is updated.
- **Always English:** the delivery date and birthday box notes on orders, product names in analytics, the Markdown twins, `/llms.txt`, the Merchant feed and `/manual-order`. Hostinger's order emails use the language set in Hostinger.

## Home page

`app/routes/home.tsx` puts together the sections in `app/components/home/`: the hero (with rolling jar cards), tilted tickers, the flavour carousel, the birthday box builder and "How it works". Only in-stock cakes are shown; sold-out ones stay on `/search`. Motion is CSS-only and switches off for visitors who ask for reduced motion.

**Birthday box flavours.** In the birthday section, customers pick the ten cakes that go in a Birthday Special (or tap "Surprise me"). Hostinger orders have no notes field, so the choice is kept next to the basket (`app/lib/birthday-mix.ts`), shown in the basket and checkout, and added to the order's second address line after the delivery date, for example "Delivery: Saturday 7 November 2026 · Birthday box: 4 Coconut, 3 Chocolate, 3 Lemon". It shows in the dashboard and order emails. A Birthday Special added from its product page says "mixed by us".

**Look.** The home page has its own purple hero and sections. Every other page uses the palette of the home page's birthday section: a lavender page, white cards, purple text and buttons, and deep purple panels. This is set once in `app/app.css` (`[data-theme="lavender"]`, applied by `app/root.tsx`). The navbar is purple everywhere, and the footer is a lighter violet.

**Basket bar.** Once something is in the basket, a bar at the bottom of every page (except the basket and checkout) shows the total, progress to the €20 minimum and a link to the basket or checkout.

## SEO and LLM support

- Every page is server-rendered with a title, description, canonical URL, Open Graph and Twitter tags.
- JSON-LD structured data:
  - `Bakery` and `WebSite` on the home page.
  - `Product` with an `Offer`, unit price, shipping and return policy on each product page.
  - `FAQPage` on the FAQ.
  - `BreadcrumbList` on inner pages.
- `/sitemap.xml` is built live from the catalog. `/robots.txt` keeps the same rules as before.
- **Markdown twins:** add `.md` to any page URL. Available pages are `/home.md`, `/products/<slug>.md`, `/faq.md`, `/collections.md`, `/return-policy.md`, `/terms.md` and `/privacy.md`. Each HTML page links to its twin with `<link rel="alternate" type="text/markdown">` and in the footer bar.
- `/llms.txt` is an index of the site for LLMs.

## Checkout

The checkout page runs these steps against the Hostinger Storefront API, all from the customer's browser:

1. **Create a Hostinger cart** from the basket when the page opens. This gives the real delivery price and lets discount codes be checked.
2. **Discount codes.** The documented API has no endpoint for them, so the page calls the one Hostinger's own hosted checkout uses (`POST /store/carts/{cart_token}`). It isn't a public API and could change. If it breaks, the field shows an error and checkout still works without the code.
3. **Place order.** The page saves the email and address, sets shipping, opens a payment session with the chosen method, and completes the cart. That creates the order in Hostinger, which sends its usual order emails.

**Delivery or pickup.** Checkout lists every shipping option set up in Hostinger for the Netherlands, with its name and price. An option with "pick up" (or "pickup") in its name counts as pickup: checkout then doesn't ask for an address, the order gets "Pickup (no delivery)" as its street and "-" as its postal code (Hostinger refuses orders without them), and it says "Pickup:" instead of "Delivery:" before the date. Keep those words if you rename it. The option marked "Selected by default" in Hostinger is selected at first; if none is, the customer has to choose. That setting comes from an endpoint outside the public API, so if it breaks, nothing is preselected and checkout still works. The rough pickup area shown to customers is `pickupArea` in `app/content/site.ts`.

**Delivery date.** Customers pick a Saturday or Sunday. Orders placed Monday–Wednesday can get that same weekend; later orders get the next one (`app/lib/delivery.ts`). Hostinger has no delivery-date field, so the date is saved on the order's shipping address as the second line, for example "Delivery: Saturday, 24 October 2026". It shows in the dashboard and in order emails.

**Payment methods** are listed in `PAYMENT_METHODS` in `app/lib/config.ts`, using the Hostinger store payment provider id. Only manual methods such as Tikkie work on-site. Card payments through Stripe or PayPal would need their payment form built into the page first, so connecting one in Hostinger won't make it appear here.

**€20 minimum.** `/checkout` sends the customer back to the basket when the basket is below the minimum.

**Manual orders** (`app/routes/manual-order.tsx`). For orders that come in by phone or message, or were taken on another platform: run `npm run dev` and open `http://localhost:3000/manual-order`. Pick products and quantities, enter the customer and address, any delivery date (past dates too, with an optional time or note), and an optional discount code. The order goes through the same Hostinger steps as the checkout, without the €20 minimum or the weekend-only dates.
- Only the name and city are required; phone, street and postal code can be left empty.
- The email is optional. Left empty, the order uses `guest@trycakely.com`, so Hostinger's order emails don't reach a customer.
- Hostinger only applies discounts as codes. For a one-off discount, create a code (fixed amount or percentage) in Hostinger's Store Manager under Discounts first.
- Hostinger dates the order on the day it's entered, whatever the delivery date. Sold-out products have to be made available in Hostinger before they can be ordered.
- The page only exists on the dev server. `app/routes.ts` leaves it out of production builds.
- Hostinger sends its usual order emails to the email you enter. Use your own address if the customer shouldn't get them.
- Prices come from the Hostinger catalog. To charge a different amount, use a discount code.

## Analytics

Hostinger's Traffic tab doesn't count visits to custom storefronts. Hostinger's docs say: "Sales channels such as TikTok Shop, Meta, and custom channels don't share traffic data with the Traffic tab." Orders still appear in Hostinger's Sales tab. Visitor tracking comes from two separate tools:

- **Google Analytics 4** and **Meta Pixel**. They load only after the visitor clicks **Accept** on the cookie banner. Before that, and after **Decline**, no tracking script loads (`app/lib/analytics.ts`). GA uses [Google Consent Mode v2](https://developers.google.com/tag-platform/security/guides/consent) in its basic form: once loaded, it tells Google that consent was granted for `ad_storage`, `analytics_storage`, `ad_user_data` and `ad_personalization`. Google Ads needs this for conversions and remarketing from EEA visitors. Advanced mode (loading GA before Accept with consent denied) was left out on purpose because of the Dutch/EU cookie rules.
- **Funnel events**, sent to both tools:

  | Step | GA4 event | Meta event |
  | --- | --- | --- |
  | Page view | `page_view` | `PageView` |
  | Product cards shown (home, shop, related) | `view_item_list` | — |
  | Product card clicked | `select_item` | — |
  | Product page | `view_item` | `ViewContent` |
  | Add to basket | `add_to_cart` | `AddToCart` |
  | Basket page | `view_cart` | — |
  | Search | `search` | `Search` |
  | Checkout page opened | `begin_checkout` | `InitiateCheckout` |
  | Order placed | `purchase` | `Purchase` |

  The `purchase` event uses the Hostinger cart id as its transaction id. List events and `add_to_cart` from a product card carry the list name (`Home`, `Shop all` or `Related products`) in `item_list_name`.

### Where to look in Google Analytics

Open each report at [analytics.google.com](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/intelligenthome) (property **Cakely**). Tracking started on **18 Oct 2026**. Data before that date comes from the previous site and isn't comparable, so pick a date range that starts on or after 18 Oct.

| Report | What it answers | Watch |
| --- | --- | --- |
| [**Purchase funnel**](https://analytics.google.com/analytics/web/#/analysis/a389321899p530529858): Explore, then open "Purchase funnel" | Where shoppers drop off: product view → basket → checkout → order, by device | The step with the biggest abandonment rate |
| [Drive sales → Overview](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/dashboard?params=_u..nav%3Dmaui&ruid=business-objectives-drive-online-sales-overview,business-objectives,drive-online-sales&collectionId=business-objectives&r=business-objectives-drive-online-sales-overview) | How sales are trending | Revenue, purchases, average order value |
| [Drive sales → Ecommerce purchases](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/explorer?params=_u..nav%3Dmaui&ruid=ecomm-product,business-objectives,drive-online-sales&collectionId=business-objectives&r=ecomm-product) | Which cakes sell and which only get looked at | Items viewed vs added to basket vs purchased, per cake |
| [Traffic acquisition](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/explorer?params=_u..nav%3Dmaui&ruid=lifecycle-traffic-acquisition-v2,business-objectives,generate-leads&collectionId=business-objectives&r=lifecycle-traffic-acquisition-v2) | Which channels (Instagram, Google, direct) bring visitors and sales | Sessions, key events and revenue per channel |
| [Landing page](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/explorer?params=_u..nav%3Dmaui&ruid=landing-page,business-objectives,generate-leads&collectionId=business-objectives&r=landing-page) | Which pages people arrive on | Pages with many sessions but few key events |
| [Pages and screens](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/explorer?params=_u..nav%3Dmaui&r=all-pages-and-screens&ruid=all-pages-and-screens,life-cycle,engagement&collectionId=life-cycle) | What people look at | Views and engagement time per page |
| [Events](https://analytics.google.com/analytics/web/#/a389321899p530529858/reports/explorer?params=_u..nav%3Dmaui&r=top-events&collectionId=life-cycle) | Is tracking working? | Every funnel event above appears, and `purchase` roughly matches Hostinger's order count |
| [Realtime](https://analytics.google.com/analytics/web/#/a389321899p530529858/realtime/overview) | Who's on the site right now | — |
| [DebugView](https://analytics.google.com/analytics/web/#/a389321899p530529858/admin/debugview/overview) | Did my test order get tracked? | See "Testing tracking" below |

The built-in **Purchase journey** report (Drive sales) is a closed funnel. Anyone who adds a cake to the basket straight from a product card, without opening the product page first, falls out of it, so it under-reports purchases. Use the Purchase funnel exploration instead: it's an open funnel, so shoppers can join at any step.

**Weekly check:**
- Sessions, from Traffic acquisition.
- Conversion rate: purchases ÷ sessions.
- Revenue.
- The biggest drop-off in the Purchase funnel.
- Whether GA's purchase count matches the orders in Hostinger's Sales tab.

GA will always count a bit lower than Hostinger, because visitors who decline cookies or use an ad blocker aren't tracked.

### Testing tracking

Test orders shouldn't count as sales, so they're sent in debug mode. A **Developer traffic** data filter (GA Admin → Data filters) keeps debug events out of all reports, and they show up live in **DebugView** instead.

Debug mode is always on for a dev server (`npm run dev`). On the live site, open any page with `?ga_debug=1`, for example `https://trycakely.com/?ga_debug=1`. It stays on for that browser tab, and `?ga_debug=0` turns it off.

**Your own visits** are kept out of the reports by IP, configured in GA rather than in this code: Admin → Data streams → Cakely → Configure tag settings → Show more → **Define internal traffic** (rule "Home"). GA tags those visits `traffic_type=internal`, and the **Internal Traffic** data filter drops them. When your home IP changes, search "what is my IP" on Google and update the address in that rule. No deploy is needed.

To test an order:

1. Open the site with `?ga_debug=1`.
2. Accept the cookie banner, then turn off any ad blocker.
3. Open DebugView in GA. Browse, add to basket, check out and place the order. Each event, ending with `purchase`, appears within a few seconds.
4. Cancel the test order in Hostinger.

To track from a dev server at all, set `GA_MEASUREMENT_ID` (and `META_PIXEL_ID`). Without them the trackers stay off outside production, so local testing doesn't end up in the live data.

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run test:e2e   # end-to-end tests (first time: npx playwright install chromium)
```

**Dependencies have a 7-day cooldown.** To guard against supply-chain attacks, `.npmrc` sets `min-release-age=7`, so `npm install`/`npm update` (npm 11.10 or later) never picks a version published in the last 7 days. CI enforces it: `scripts/check-package-age.mjs` fails the build if any package in `package-lock.json` is younger than that, and `npm audit` fails it on high or critical advisories. To fix an urgent vulnerability whose patch is newer than 7 days, review the release and pass `--days 0` in the workflow for that one PR.

## Testing

`npm run test:e2e` runs Playwright tests in a real browser against a production build. They never touch the real store: the Hostinger API is replaced by fakes in `e2e/` (`fake-catalog-server.js` for the server's catalog, `fake-hostinger.ts` for the checkout), using the test catalog in `e2e/fixtures/catalog.json`. The date is fixed to a Monday, so delivery dates are predictable.

- **`purchase.spec.ts`**: the whole purchase flow, from a product page to an order, and checks the order Hostinger would receive (items, address, delivery date, payment method, total). Also covers sale prices, discount codes, the €20 minimum, sold-out jars, missing details, the Thursday cutoff, refreshing mid-checkout, a basket changed in another tab, and a failed order. Tests tagged `@purchase` also run on a phone-sized screen.
- **`analytics.spec.ts`**: what goes to Google Analytics, with and without cookie consent.
- **`home.spec.ts`**: the birthday box builder (picking, the ten-cake limit, Surprise me, several boxes, flavours reaching the order) and the flavour carousel.
- **`i18n.spec.ts`**: every page in all three languages, how the language is picked and remembered, and switching mid-checkout.
- **`site.spec.ts`**: pages load, plus the sitemap, Merchant feed, Markdown twins and security fixes.

They run in GitHub Actions on every pull request and push. If they fail, no Docker image is published, and the HTML report is attached to the run. To watch them in a browser locally, run `npx playwright test --ui`.

**Checkout details survive a refresh.** What a customer fills in at checkout (details, delivery date, discount codes) is kept in the tab's `sessionStorage` (`app/lib/checkout-draft.ts`). It's deleted when the order is placed, and ignored and deleted after 2 hours. The terms checkbox isn't kept.

## Docker (VPS deployment)

Every push to `main` triggers GitHub Actions (`.github/workflows/docker.yml`). The workflow typechecks the app, builds it, and publishes the image to the GitHub Container Registry (GHCR):

- `ghcr.io/lucasvmiguel/cakely-storefront:latest`: the newest build of `main`.
- `ghcr.io/lucasvmiguel/cakely-storefront:sha-<commit>`: one tag per commit, for pinning or rolling back.
- `ghcr.io/lucasvmiguel/cakely-storefront:1.2.3`: published when you push a `v1.2.3` git tag.

The image package is private. Set it up on the VPS once:

1. On GitHub, create a classic personal access token with only the `read:packages` scope.
2. On the VPS, log in to the registry with that token as the password:

   ```bash
   docker login ghcr.io -u lucasvmiguel
   ```

3. Copy `docker-compose.yml` to the VPS.

To deploy or update:

```bash
docker compose pull && docker compose up -d
```

To run it without Compose:

```bash
docker run -d --name cakely -p 3000:3000 --restart unless-stopped \
  -e SITE_URL=https://trycakely.com ghcr.io/lucasvmiguel/cakely-storefront:latest
```

Put your reverse proxy (Nginx, Caddy, Traefik) in front for HTTPS and forward traffic to port 3000. To build the image locally instead, run `docker build -t cakely-storefront .`.

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_URL` | `https://trycakely.com` | Public origin. Used for canonical URLs, the sitemap and `.md` links |
| `SALES_CHANNEL_ID` | `scha_01M57MQ3C0DCZN4WGXTYEFQ1BS` | Hostinger custom sales channel |
| `CATALOG_CACHE_SECONDS` | `60` | How long to cache the catalog in memory |
| `GA_MEASUREMENT_ID` | `G-9ZHP15MWQM` (production only) | Google Analytics 4. Set to an empty string to turn it off |
| `META_PIXEL_ID` | `1161492405801977` (production only) | Meta Pixel. Set to an empty string to turn it off |
| `PORT` | `3000` | HTTP port |

If the site ever moves to a different domain, also update the sales channel URL in Hostinger.
