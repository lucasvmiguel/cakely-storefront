// The site in Dutch, English and Brazilian Portuguese: which language a
// visitor gets, switching in the navbar, and what must stay in English.
import type { Page } from "@playwright/test";
import { customer, expect, SAT_7_NOV, seedBasket, test, waitForCheckout } from "./test";

const switcher = (page: Page) => page.getByRole("banner").getByRole("button", { name: /^(Language|Taal|Idioma): / });

async function choose(page: Page, language: string) {
  await switcher(page).click();
  await page.getByRole("banner").getByRole("button", { name: language, exact: true }).click();
}

const localeCookie = async (page: Page) => (await page.context().cookies()).find((c) => c.name === "cakely-locale");

const PAGES = {
  en: { "/": "Seriously good cake.", "/search": "Shop all cakes.", "/faq": "How Can We Help?", "/return-policy": "Return & Refund Policy", "/terms": "Terms of Service", "/privacy": "Privacy Policy", "/products/coconut": "Coconut" },
  nl: { "/": "Serieus lekkere taart.", "/search": "Alle taartjes.", "/faq": "Hoe kunnen we helpen?", "/return-policy": "Retour- en terugbetalingsbeleid", "/terms": "Algemene voorwaarden", "/privacy": "Privacybeleid", "/products/coconut": "Kokos" },
  "pt-BR": { "/": "Bolo bom de verdade.", "/search": "Todos os bolos.", "/faq": "Como podemos ajudar?", "/return-policy": "Política de devolução e reembolso", "/terms": "Termos de serviço", "/privacy": "Política de privacidade", "/products/coconut": "Coco" },
};

for (const [locale, pages] of Object.entries(PAGES)) {
  test(`every page renders in ${locale} without errors`, async ({ page, context, baseURL }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await context.addCookies([{ name: "cakely-locale", value: locale, url: baseURL! }]);
    for (const [path, heading] of Object.entries(pages)) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first(), path).toContainText(heading);
      await expect(page.locator("html"), path).toHaveAttribute("lang", locale === "en" ? "en-NL" : locale === "nl" ? "nl-NL" : "pt-BR");
    }
    expect(errors).toEqual([]);
  });
}

for (const [header, lang] of [
  ["nl-NL,nl;q=0.9,en;q=0.8", "nl-NL"],
  ["nl-BE", "nl-NL"],
  ["pt-PT,pt;q=0.9", "pt-BR"],
  ["de-DE,de;q=0.9,nl;q=0.5,en;q=0.7", "en-NL"],
  ["en;q=0,nl;q=0.1", "nl-NL"],
  ["fr", "en-NL"],
  ["", "en-NL"],
] as const) {
  test(`a first visit with browser languages "${header}" is in ${lang}`, async ({ request }) => {
    const res = await request.get("/", { headers: { "Accept-Language": header } });
    expect(await res.text()).toContain(`<html lang="${lang}"`);
    expect(res.headers().vary).toMatch(/Accept-Language.*Cookie/);
    // Nothing is stored until the visitor chooses.
    expect(res.headers()["set-cookie"]).toBeUndefined();
  });
}

test("a chosen language beats the browser's, and an unknown one is ignored", async ({ request }) => {
  const get = async (cookie: string) => request.get("/faq", { headers: { "Accept-Language": "nl", Cookie: cookie } });
  const chosen = await get("cakely-locale=pt-BR");
  expect(await chosen.text()).toContain('<html lang="pt-BR"');
  // The server renews it for a year (Safari drops script-set cookies after a week).
  expect(chosen.headers()["set-cookie"]).toMatch(/cakely-locale=pt-BR;.*Max-Age=31536000/);
  const odd = await get("cakely-locale=xx");
  expect(await odd.text()).toContain('<html lang="nl-NL"');
  expect(odd.headers()["set-cookie"]).toBeUndefined();
});

test("choosing a language in the navbar changes the page and is remembered", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Seriously good cake.");
  await page.evaluate(() => ((window as unknown as { notReloaded: boolean }).notReloaded = true));

  await choose(page, "Nederlands");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Serieus lekkere taart.");
  await expect(page.locator("html")).toHaveAttribute("lang", "nl-NL");
  await expect(page).toHaveTitle("Cakely | Handgemaakte taartjes in Amsterdam");
  expect(await page.evaluate(() => (window as unknown as { notReloaded?: boolean }).notReloaded)).toBe(true);

  // Kept while browsing, after a reload, and in a new tab.
  await page.goto("/faq");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hoe kunnen we helpen?");
  const later = await context.newPage();
  await later.goto("/products/coconut");
  await expect(later.getByRole("heading", { level: 1 })).toHaveText("Kokos");
  expect((await localeCookie(page))!.expires * 1000).toBeGreaterThan(Date.now() + 360 * 86_400_000);

  await choose(page, "English");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How Can We Help?");
});

test("the language menu works with the keyboard", async ({ page }) => {
  await page.goto("/faq");
  const menu = page.locator("#language-menu");
  await switcher(page).focus();
  await page.keyboard.press("Enter");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(switcher(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hoe kunnen we helpen?");
  await expect(switcher(page)).toBeFocused();
});

test("a page prefetched before the switch still opens in the new language", async ({ page }) => {
  await page.goto("/search");
  const prefetched = page.waitForResponse(/products\/coconut\.data/);
  await page.getByRole("link", { name: "Coconut", exact: true }).hover();
  await prefetched;
  await choose(page, "Português (Brasil)");
  await page.getByRole("link", { name: "Coco", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Coco");
  await expect(page.getByRole("button", { name: "Adicionar ao carrinho" }).first()).toBeVisible();
});

test("a missing page can be switched too", async ({ page }) => {
  await page.goto("/nope");
  await choose(page, "Português (Brasil)");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
});

test("a flavour filter survives a language switch, and search knows both names", async ({ page }) => {
  await page.goto("/search?flavour=Coconut");
  await choose(page, "Nederlands");
  await expect(page.getByRole("radio", { name: "Kokos" })).toBeChecked();
  await expect(page.getByRole("link", { name: "Kokos", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Citroen", exact: true })).toHaveCount(0);
  for (const q of ["citroen", "lemon"]) {
    await page.goto(`/search?q=${q}`);
    await expect(page.getByRole("link", { name: "Citroen", exact: true })).toBeVisible();
  }
});

test("@purchase switching mid-checkout keeps the details, and the order reaches the bakery in English", async ({ page, hostinger }) => {
  await seedBasket(page, { var_birthday: 1 });
  await page.evaluate(() =>
    localStorage.setItem("cakely-birthday-mixes", JSON.stringify([{ var_coconut: 4, var_choco: 3, var_lemon: 3 }])),
  );
  await page.goto("/checkout");
  await waitForCheckout(page);
  await page.getByLabel("Full name", { exact: true }).fill(customer.name);
  await page.getByRole("button", { name: SAT_7_NOV }).click();
  await page.getByLabel("Discount code", { exact: true }).fill("nope");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("This code isn't valid.")).toBeVisible();

  await choose(page, "Nederlands");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Afrekenen");
  await expect(page.getByLabel("Volledige naam", { exact: true })).toHaveValue(customer.name);
  await expect(page.getByText("Deze code is niet geldig.")).toBeVisible();
  const summary = page.getByRole("complementary");
  await expect(summary).toContainText("4 Kokos, 3 Chocolade, 3 Citroen");
  await expect(summary).toContainText("Bezorging op zaterdag 7 november 2026");
  await expect(summary).toContainText("Totaal€\u00a053,90");
  await expect(page.getByRole("button", { name: /zaterdag 7 november 2026/i })).toBeVisible();
  // The switch didn't start a second checkout.
  expect(hostinger.carts.size).toBe(1);

  await page.getByLabel("E-mailadres", { exact: true }).fill(customer.email);
  await page.getByLabel("Telefoonnummer", { exact: true }).fill(customer.phone);
  await page.getByLabel("Straat en huisnummer", { exact: true }).fill(customer.street);
  await page.getByLabel("Postcode", { exact: true }).fill(customer.postalCode);
  await page.getByLabel(/Ik ga akkoord met de/).check();
  await page.getByRole("button", { name: /^Bestelling plaatsen/ }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { name: "Bedankt voor je bestelling!" })).toBeVisible();
  await expect(page.getByText("Bezorging op zaterdag 7 november 2026, tussen 9:00 en 20:00")).toBeVisible();

  expect(hostinger.orders[0].shipping_address).toMatchObject({
    address_2: expect.stringMatching(/^Delivery: Saturday,? 7 November 2026 · Birthday box: 4 Coconut, 3 Chocolate, 3 Lemon$/),
  });
});

test.describe("with cookies accepted", () => {
  test.use({ consent: "accepted" });
  test("analytics reports products under their English names", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "cakely-locale", value: "nl", url: baseURL! }]);
    await page.goto("/products/coconut");
    await page.getByRole("button", { name: "In winkelmandje" }).first().click();
    const names = await page.evaluate(() =>
      ((window as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer ?? [])
        .map((e) => Array.from(e))
        .filter((e) => e[1] === "add_to_cart")
        .map((e) => (e[2] as { items: { item_name: string; item_variant: string }[] }).items[0]),
    );
    expect(names).toEqual([expect.objectContaining({ item_name: "Coconut", item_variant: "Coconut" })]);
  });
});

test("the Markdown twins and the Merchant feed stay in English", async ({ request }) => {
  const headers = { Cookie: "cakely-locale=nl", "Accept-Language": "nl" };
  expect(await (await request.get("/home.md", { headers })).text()).toContain("Seriously good cake.");
  expect(await (await request.get("/google-merchant-feed.xml", { headers })).text()).toContain("<g:title>Coconut</g:title>");
});
