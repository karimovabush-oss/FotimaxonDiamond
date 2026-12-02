import { expect, test } from "@playwright/test";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, updateDoc } from "firebase/firestore";
import getCustomerMessages from "../src/customer/messages.js";
import { cartTotals, formatMinor } from "../src/customer/shoppingData.js";
import { stubProductPhotoRequests } from "./admin-helpers.js";

test.describe.configure({ mode: "default" });
test.beforeEach(async ({ page }) => {
  await stubProductPhotoRequests(page);
});
let fixtureEnvironment;
const password = () => process.env.PLAYWRIGHT_ADMIN_PASSWORD;
const card = page => page.locator(".catalog-product-card");
async function go(page, route) {
  await page.evaluate(route => { window.location.hash = "#/" + route; }, route);
  await expect(page.locator(`.page-${route}`).first()).toBeVisible();
}
async function login(page, email = process.env.PLAYWRIGHT_USER_EMAIL) {
  await go(page, "account");
  await page.getByRole("tab", { name: "Войти", exact: true }).click();
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password());
  await page.locator(".customer-auth-submit").click();
  await expect(page.locator(".customer-profile")).toBeVisible();
}
async function ready(page) {
  await expect(page.locator(".customer-sync--ready")).toBeVisible({ timeout: 15000 });
}
async function cloud(page) {
  return page.evaluate(async () => {
    const { getFirebaseAuth } = await import("/src/lib/firebaseAuth.js");
    return (await import("/src/customer/firebaseCustomer.js")).loadCustomer(getFirebaseAuth().currentUser.uid);
  });
}
async function changeFixture(id, fields) {
  await fixtureEnvironment.withSecurityRulesDisabled(context =>
    updateDoc(doc(context.firestore(), "products", String(id)), fields));
}
test.beforeAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080") throw new Error("Local emulator required");
  fixtureEnvironment = await initializeTestEnvironment({ projectId: "demo-fotimaxon" });
  await changeFixture(1, { priceAmount: 100.1, priceCurrency: "USD", sku: "TEST-PRICE-1" });
  await changeFixture(2, { priceAmount: 200, priceCurrency: "EUR", sku: "TEST-PRICE-2" });
});
test.afterAll(async () => { await fixtureEnvironment?.cleanup(); });

test("guest favorites have a dedicated page, old-key persistence and quick removal", async ({ page }) => {
  await page.goto("/#/catalog");
  await expect(card(page)).toHaveCount(12);
  await card(page).first().locator(".favorite-button").click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-favorites")))).toEqual([1]);
  await page.locator(".customer-tools button").first().click();
  await expect(page).toHaveURL(/#\/favorites$/);
  await expect(card(page)).toHaveCount(1);
  await page.reload();
  await expect(card(page)).toHaveCount(1);
  await card(page).first().getByRole("button", { name: getCustomerMessages("ru").removeFavorite, exact: true }).click();
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Пока ничего не сохранено" })).toBeVisible();
  await expect(page.locator(".customer-toast")).toContainText("удалено из избранного");
});

test("guest cart adds from card and details, merges qty and shows line and currency totals", async ({ page }) => {
  await page.goto("/#/catalog");
  await card(page).first().getByRole("button", { name: "В корзину", exact: true }).click();
  await card(page).first().locator(".product-image-button").click();
  await page.locator(".product-modal").getByRole("button", { name: "В корзину", exact: true }).click();
  await page.locator(".modal-close").click();
  await expect(page.locator(".product-modal")).toHaveCount(0);
  await card(page).nth(1).getByRole("button", { name: "В корзину", exact: true }).click();
  await go(page, "cart");
  const rows = page.locator(".customer-cart-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first().locator("output")).toHaveText("2");
  await expect(rows.first()).toContainText("TEST-PRICE-1");
  await expect(rows.first().locator(".customer-cart-line-total")).toContainText("200");
  await expect(page.locator(".customer-total-line")).toHaveCount(2);
  await rows.first().getByRole("button", { name: "Увеличить количество" }).click();
  await expect(rows.first().locator("output")).toHaveText("3");
  await rows.first().getByRole("button", { name: "Уменьшить количество" }).click();
  await rows.first().getByRole("button", { name: "Уменьшить количество" }).click();
  await expect(rows.first().getByRole("button", { name: "Уменьшить количество" })).toBeDisabled();
  await page.reload();
  await expect(rows).toHaveCount(2);
  await page.getByRole("button", { name: "Уточнить заказ", exact: true }).click();
  const inquiry = page.locator("#customer-inquiry-text");
  await expect(inquiry).toHaveValue(/TEST-PRICE-1/);
  await expect(inquiry).toHaveValue(/Количество: 1/);
  await expect(page.getByRole("link", { name: "Открыть Telegram" })).toHaveAttribute("href", "https://t.me/fotimaxon_gold");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
  await page.getByRole("button", { name: "Скопировать текст", exact: true }).click();
  await expect(page.locator(".customer-copy-feedback")).toContainText("вручную");
  await rows.first().getByRole("button", { name: "Увеличить количество" }).click();
  await expect(inquiry).toHaveValue(/Количество: 2/);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Очистить корзину", exact: true }).click();
  await expect(page.getByRole("heading", { name: "В корзине пока пусто" })).toBeVisible();
});

test("unavailable items remain visible and block an inquiry, including after review opened", async ({ page }) => {
  await page.goto("/#/catalog");
  await card(page).first().getByRole("button", { name: "В корзину", exact: true }).click();
  await go(page, "cart");
  await page.getByRole("button", { name: "Уточнить заказ", exact: true }).click();
  try {
    await changeFixture(1, { availability: "out_of_stock" });
    await expect(page.locator(".customer-cart-row")).toHaveClass(/is-unverified/);
    await expect(page.getByRole("button", { name: "Уточнить заказ", exact: true })).toBeDisabled();
    await expect(page.locator(".customer-review a[aria-disabled='true']")).not.toHaveAttribute("href");
    await expect(page.locator(".customer-cart-row")).toContainText("TEST-PRICE-1");
    await page.locator(".customer-cart-remove").click();
    await expect(page.locator(".customer-cart-row")).toHaveCount(0);
  } finally { await changeFixture(1, { availability: "in_stock" }); }
});

test("customer login merges without duplicate quantities and logout isolates the next account", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/#/account");
  await login(page);
  await ready(page);
  await go(page, "catalog");
  await expect(card(page)).toHaveCount(12);
  await card(page).first().getByRole("button", { name: "В корзину", exact: true }).click();
  await card(page).first().getByRole("button", { name: "В корзину", exact: true }).click();
  await card(page).nth(1).locator(".favorite-button").click();
  await go(page, "account"); await ready(page);
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await go(page, "catalog");
  await card(page).first().getByRole("button", { name: "В корзину", exact: true }).click();
  await card(page).nth(2).getByRole("button", { name: "В корзину", exact: true }).click();
  await card(page).first().locator(".favorite-button").click();
  await card(page).nth(1).locator(".favorite-button").click();
  await login(page); await ready(page);
  const data = await cloud(page);
  expect(data.favorites.map(String).sort()).toEqual(["1", "2"]);
  expect(data.cart.find(item => item.productId === "1").quantity).toBe(3);
  expect(data.cart.find(item => item.productId === "3").quantity).toBe(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-cart")))).toEqual([]);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await ready(page);
  expect((await cloud(page)).cart.find(item => item.productId === "1").quantity).toBe(3);
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await go(page, "cart");
  await expect(page.locator(".customer-cart-row")).toHaveCount(0);
  await go(page, "account");
  await page.getByRole("tab", { name: "Создать аккаунт", exact: true }).click();
  const email = `buyer-${Date.now()}@example.test`;
  await page.getByLabel("Имя (необязательно)", { exact: false }).fill("TEST Покупатель");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password());
  await page.locator(".customer-auth-submit").click();
  await expect(page.locator(".customer-profile")).toContainText(email);
  await ready(page);
  expect(await cloud(page)).toEqual({ favorites: [], cart: [] });
  await go(page, "admin");
  await expect(page.getByText("Этот раздел доступен только сотрудникам магазина.", { exact: true })).toBeVisible();
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
  await go(page, "account");
  await expect(page.locator(".customer-profile")).toContainText(email);
});

test("permission denial preserves guest data and a lost acknowledgement cannot double-merge", async ({ page }) => {
  test.setTimeout(60000);
  await page.route("**/src/customer/firebaseCustomer.js*", async route => {
    if (route.request().url().includes("customerOriginal")) return route.continue();
    await route.fulfill({ contentType: "text/javascript", body: `
      import * as real from "/src/customer/firebaseCustomer.js?customerOriginal";
      export * from "/src/customer/firebaseCustomer.js?customerOriginal";
      export async function loadCustomer(uid) {
        if (!window.__allowCustomerRead) throw Object.assign(new Error("TEST denied"), {code:"permission-denied"});
        return real.loadCustomer(uid);
      }
      export async function commitCustomerOperation(uid, op) {
        await real.commitCustomerOperation(uid, op);
        if (window.__dropAcknowledgement) {
          window.__dropAcknowledgement = false;
          throw new Error("TEST lost acknowledgement");
        }
      }` });
  });
  await page.goto("/#/catalog");
  await card(page).nth(3).getByRole("button", { name: "В корзину", exact: true }).click();
  await card(page).nth(3).locator(".favorite-button").click();
  await login(page);
  await expect(page.locator(".customer-sync--error")).toBeVisible();
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-cart"))))[0].quantity).toBe(1);
  await page.evaluate(() => { window.__allowCustomerRead = true; window.__dropAcknowledgement = true; });
  await page.locator(".customer-sync button").click();
  await expect(page.locator(".customer-sync--error")).toBeVisible();
  await page.locator(".customer-sync button").click();
  await ready(page);
  const data = await cloud(page);
  expect(data.cart.find(item => item.productId === "4").quantity).toBe(1);
  expect(data.favorites.filter(id => String(id) === "4")).toHaveLength(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-cart")))).toEqual([]);
});

test("password recovery is privacy-safe and validation uses friendly messages", async ({ page }) => {
  await page.goto("/#/account");
  await page.getByRole("button", { name: "Забыли пароль?", exact: false }).click();
  await page.getByLabel("Электронная почта", { exact: true }).fill("unknown-customer@example.test");
  await page.locator(".customer-auth-submit").click();
  await expect(page.locator(".customer-form-message")).toContainText("Если для этого адреса существует аккаунт");
});

for (const language of ["ru", "en", "uz"]) {
  test(`customer routes, header controls and forms remain usable in ${language} at phone/tablet/desktop sizes`, async ({ page }) => {
    const t = getCustomerMessages(language);
    await page.goto("/#/catalog");
    await page.locator(".language-switcher").getByRole("button", { name: language.toUpperCase(), exact: true }).click();
    await card(page).first().getByRole("button", { name: t.addCart, exact: true }).click();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator(".customer-tools")).toBeVisible();
      const tools = await page.locator(".customer-tools button").all();
      for (const control of tools) {
        const box = await control.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      for (const route of ["favorites", "cart", "account"]) {
        await go(page, route);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      }
    }
    await expect(page.locator(".customer-heading h1")).toHaveText(t.accountTitle);
    await page.locator(".customer-auth-submit").click();
    await expect(page.getByRole("alert")).toContainText(t.emailInvalid);
    if (language === "ru") {
      await page.setViewportSize({ width: 390, height: 900 });
      await page.screenshot({ path: "generated-artifacts/customer-account-mobile.jpg" });
      await go(page, "cart");
      await page.screenshot({ path: "generated-artifacts/customer-cart-mobile.jpg" });
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.screenshot({ path: "generated-artifacts/customer-cart-desktop.jpg" });
    }
  });
}

test("guest shopping still works without Firebase config and cached availability is unverified", async ({ page }) => {
  await page.addInitScript(() => {
    const snapshot = { names: { ru: "TEST Изделие", en: "TEST Piece", uz: "TEST Buyum" },
      sku: "TEST-OFFLINE", priceAmount: 100, priceCurrency: "USD", imageUrl: "/images/dubai-ring.webp" };
    localStorage.setItem("fotimaxon-favorites", "[1]");
    localStorage.setItem("fotimaxon-cart", JSON.stringify([{ productId: "1", quantity: 2, snapshot }]));
    localStorage.setItem("fotimaxon-public-catalog-cache", JSON.stringify([
      { ...snapshot, id: 1, category: "Rings", brand: "TEST", gemstones: [], published: true, availability: "in_stock" }
    ]));
  });
  await page.goto("http://127.0.0.1:4174/#/cart");
  await expect(page.locator(".customer-cart-row")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Уточнить заказ", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Увеличить количество", exact: true }).click();
  await expect(page.locator(".customer-cart-row output")).toHaveText("3");
  await go(page, "catalog");
  await expect(card(page)).toHaveCount(1);
  await expect(card(page).getByRole("button", { name: "В корзину", exact: true })).toBeDisabled();
  await go(page, "favorites");
  await expect(card(page)).toHaveCount(1);
});

test("money uses exact minor-unit arithmetic and never mixes currencies", () => {
  const { totals, hasUnknown } = cartTotals([
    { quantity: 3, product: { priceAmount: 0.1, priceCurrency: "USD" } },
    { quantity: 1, product: { priceAmount: 0.2, priceCurrency: "USD" } },
    { quantity: 2, product: { priceAmount: 200, priceCurrency: "UZS" } },
    { quantity: 1, product: { priceAmount: null, priceCurrency: null } }
  ]);
  expect(totals).toEqual([{ currency: "USD", cents: "50" }, { currency: "UZS", cents: "40000" }]);
  expect(hasUnknown).toBe(true);
  expect(formatMinor("50", "USD", "en")).toBe("$0.50");
});
