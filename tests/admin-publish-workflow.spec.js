import { expect, test } from "@playwright/test";
import { fillProductBasics, openProductDetails, signInAdmin, stubProductPhotoRequests } from "./admin-helpers.js";

// Ordered execution avoids public-product count races, but independent tests
// should still run if a preceding check fails.
test.describe.configure({ mode: "default" });

test("admin publishes and hides an item while the anonymous catalog updates live", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const visitor = await browser.newContext({
    baseURL: "http://127.0.0.1:4173", viewport: { width: 390, height: 844 }, reducedMotion: "reduce"
  });
  try {
    const publicPage = await visitor.newPage();
    await stubProductPhotoRequests(publicPage);
    await publicPage.goto("/#/catalog");
    await expect(publicPage.locator(".product-card")).toHaveCount(12);
    await signInAdmin(page);
    await page.getByRole("button", { name: "Добавить изделие" }).click();
    const names = { RU: "TEST Приёмка", EN: "TEST Acceptance", UZ: "TEST Tekshiruv" };
    await fillProductBasics(page, { name: names.RU, sku: "TEST-ACCEPTANCE-001" });
    await openProductDetails(page);
    for (const language of ["RU", "EN", "UZ"]) {
      await page.getByLabel(`Название — ${language}`).fill(names[language]);
      await page.getByLabel(`Описание — ${language}`).fill(`Description ${language}`);
      await page.getByLabel(`Характеристики — ${language}`).fill(`Specification ${language}`);
    }
    await page.getByLabel("Бренд", { exact: true }).fill("Emulator fixture");
    await page.getByLabel("Категория", { exact: true }).selectOption("Chains");
    await page.getByLabel("Артикул", { exact: true }).fill("EMULATOR-ACCEPTANCE-001");
    await page.getByLabel("Цена", { exact: true }).fill("1250");
    await page.getByLabel("Валюта", { exact: true }).selectOption("USD");
    await page.getByLabel("Драгоценные камни").fill("Diamond, Emerald");
    await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
    const row = page.locator(".admin-product-row").filter({ hasText: names.RU });
    await expect(row).toContainText("Скрыто");
    const savedCount = await page.locator(".admin-product-row").count();
    await expect(publicPage.locator(".product-card")).toHaveCount(12);

    await row.getByRole("button", { name: "Изменить", exact: true }).click();
    await expect(page.getByLabel("Артикул", { exact: true })).toHaveValue("EMULATOR-ACCEPTANCE-001");
    await expect(page.getByLabel("Цена", { exact: true })).toHaveValue("1250");
    await expect(page.getByLabel("Валюта", { exact: true })).toHaveValue("USD");
    await page.getByLabel(/^Наличие/).selectOption("in_stock");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await row.getByRole("button", { name: "Опубликовать", exact: true }).click();
    const card = publicPage.locator(".product-card").filter({ hasText: names.RU });
    await expect(card).toBeVisible();
    await expect(publicPage.locator(".product-card")).toHaveCount(13);
    await expect(card.locator(".product-price")).toContainText(/1\s?250/);
    await card.locator(".favorite-button").click();
    await card.locator(".product-image-button").click();
    await expect(publicPage.getByRole("dialog")).toContainText("Description RU");
    await expect(publicPage.getByRole("dialog")).toContainText("Specification RU");
    await publicPage.keyboard.press("Escape");

    await publicPage.setViewportSize({ width: 1440, height: 900 });
    for (const language of ["EN", "UZ", "RU"]) {
      await publicPage.locator(".language-switcher button").filter({ hasText: language }).click();
      await expect(publicPage.locator(".product-card").filter({ hasText: names[language] })).toBeVisible();
    }
    await row.getByRole("button", { name: "Изменить наличие на Нет в наличии", exact: true }).click();
    await expect(card).toHaveCount(0);
    await expect(row).toContainText("Нет в наличии");
    await expect(page.locator(".admin-product-row")).toHaveCount(savedCount);

    await row.getByRole("button", { name: "Изменить наличие на В наличии", exact: true }).click();
    await expect(card.locator(".favorite-button")).toHaveClass(/is-favorite/);
    await row.getByRole("button", { name: "Скрыть", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByRole("button", { name: "Скрыть изделие", exact: true }).click();
    await expect(card).toHaveCount(0);
    await expect(row).toContainText("Скрыто");
    await expect(page.locator(".admin-product-row")).toHaveCount(savedCount);
  } finally {
    await visitor.close();
  }
});

test("phone cabinet validates a draft, searches, filters and reversibly changes its status", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:4173", viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true, reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await signInAdmin(page);
    const originalCount = await page.locator(".admin-product-row").count();
    await expect(page.getByRole("heading", { name: "Управление товарами", exact: true })).toBeVisible();
    await expect(page.locator(".admin-stat-card")).toHaveCount(4);
    await page.getByRole("button", { name: "Добавить изделие", exact: true }).tap();
    await expect(page.locator(".admin-details")).not.toHaveAttribute("open", "");
    await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).tap();
    await expect(page.locator(".admin-product-form [aria-invalid=true]").first()).toBeFocused();
    await expect(page.locator(".admin-product-row")).toHaveCount(originalCount);
    await expect(page.locator(".admin-error")).toContainText("название");

    await fillProductBasics(page, { name: "TEST Мобильный черновик", sku: "TEST-MOBILE-002", price: "990" });
    await expect(page.locator(".admin-preview")).toContainText("TEST Мобильный черновик");
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.locator(".admin-product-form").screenshot({ path: "generated-artifacts/admin-form-desktop.jpg" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".admin-product-form").screenshot({ path: "generated-artifacts/admin-form-mobile.jpg" });
    await page.getByLabel(/^Ссылка на фотографию/).fill("javascript:alert(1)");
    await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).tap();
    await expect(page.locator(".admin-error")).toContainText("HTTPS");
    await page.getByLabel(/^Ссылка на фотографию/).fill("https://images.example.test/products/mobile-replacement.png");
    await expect(page.locator(".admin-photo-url-status[data-state='loaded']")).toBeVisible();
    await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).tap();
    await expect(page.locator(".admin-notice")).toContainText("черновик");
    await expect(page.locator(".admin-product-row")).toHaveCount(originalCount + 1);

    const search = page.getByRole("textbox", { name: "Поиск по названию или артикулу", exact: true });
    await search.fill("TEST-MOBILE-002");
    const row = page.locator(".admin-product-row");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("Скрыто");
    await expect(row).toContainText("990");
    await page.getByRole("group", { name: "Фильтры изделий" }).getByRole("button", { name: "Черновики", exact: true }).tap();
    await expect(row).toHaveCount(1);
    await page.getByRole("group", { name: "Фильтры изделий" }).getByRole("button", { name: "Нет в наличии", exact: true }).tap();
    await expect(row).toHaveCount(0);
    await page.getByRole("group", { name: "Фильтры изделий" }).getByRole("button", { name: "Все", exact: true }).tap();
    await row.getByRole("button", { name: "Изменить", exact: true }).tap();
    await openProductDetails(page);
    await expect(page.getByLabel("Название — EN", { exact: true })).toHaveValue("TEST Мобильный черновик");
    await expect(page.getByLabel("Название — UZ", { exact: true })).toHaveValue("TEST Мобильный черновик");
    await page.locator(".admin-form-actions").getByRole("button", { name: "Отмена", exact: true }).tap();
    await row.getByRole("button", { name: "Опубликовать", exact: true }).tap();
    await expect(row.locator(".admin-row-statuses")).toContainText("Опубликовано");
    await row.getByRole("button", { name: "Скрыть", exact: true }).tap();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button").first()).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button").last()).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(row.getByRole("button", { name: "Скрыть", exact: true })).toBeFocused();
    await expect(row.locator(".admin-row-statuses")).toContainText("Опубликовано");

    await row.getByRole("button", { name: "Изменить наличие на Нет в наличии", exact: true }).tap();
    await expect(row.locator(".admin-row-statuses")).toContainText("Нет в наличии");
    await row.getByRole("button", { name: "Изменить наличие на В наличии", exact: true }).tap();
    await expect(row.locator(".admin-row-statuses")).toContainText("В наличии");
    await row.getByRole("button", { name: "Скрыть", exact: true }).tap();
    await dialog.getByRole("button", { name: "Скрыть изделие", exact: true }).tap();
    await expect(row.locator(".admin-row-statuses")).toContainText("Скрыто");
    await expect(row).toHaveCount(1);

    const buttonSizes = await row.getByRole("button").evaluateAll(buttons => buttons.map(button => ({
      width: button.getBoundingClientRect().width, height: button.getBoundingClientRect().height
    })));
    for (const size of buttonSizes) {
      expect(size.width).toBeGreaterThanOrEqual(44);
      expect(size.height).toBeGreaterThanOrEqual(44);
    }
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: "generated-artifacts/admin-emulator-mobile.jpg", fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: "generated-artifacts/admin-emulator-desktop.jpg", fullPage: true });
    await page.getByRole("button", { name: "Выйти", exact: true }).click();
    await expect(page.locator(".admin-workspace")).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test("published legacy item requires confirmation before saving as a draft and can be restored", async ({ page }) => {
  await signInAdmin(page);
  const count = await page.locator(".admin-product-row").count();
  const row = page.locator(".admin-product-row").filter({
    has: page.locator(".admin-publication-action.is-published")
  }).filter({ hasText: "Цена не указана" }).first();
  const name = await row.locator(".admin-product-row-copy strong").innerText();
  const record = page.locator(".admin-product-row").filter({ hasText: name });
  await row.getByRole("button", { name: "Изменить", exact: true }).click();
  await expect(page.locator("#product-photo-url"))
    .toHaveValue("https://images.example.test/products/fixture-1.png");
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".admin-product-form")).toBeVisible();
  await expect(record.locator(".admin-row-statuses")).toContainText("Опубликовано");
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Сохранить черновик", exact: true }).click();
  await expect(record.locator(".admin-row-statuses")).toContainText("Скрыто");
  await expect(record).toContainText("Цена не указана");
  await record.getByRole("button", { name: "Опубликовать", exact: true }).click();
  await expect(record.locator(".admin-row-statuses")).toContainText("Опубликовано");
  await expect(page.locator(".admin-product-row")).toHaveCount(count);
});

test("save failure keeps the entered form and reports a plain-language error", async ({ page }) => {
  await page.route("**/src/lib/firebaseCatalog.js*", async route => {
    if (new URL(route.request().url()).searchParams.has("originalForFailureTest")) return route.continue();
    await route.fulfill({
      contentType: "application/javascript",
      body: `export * from "/src/lib/firebaseCatalog.js?originalForFailureTest=1";
        export async function saveAdminProduct() { throw new Error("TEST_ONLY_SAVE_FAILURE"); }`
    });
  });
  await signInAdmin(page);
  const count = await page.locator(".admin-product-row").count();
  await page.getByRole("button", { name: "Добавить изделие", exact: true }).click();
  await fillProductBasics(page, { name: "TEST Unsaved", sku: "TEST-ERROR-001" });
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  await expect(page.locator(".admin-error")).toContainText("Не удалось сохранить");
  await expect(page.locator(".admin-workspace")).not.toContainText("TEST_ONLY_SAVE_FAILURE");
  await expect(page.locator(".admin-product-form")).toBeVisible();
  await expect(page.getByLabel(/^Название — RU/)).toHaveValue("TEST Unsaved");
  await expect(page.locator(".admin-product-row")).toHaveCount(count);
  await page.locator(".admin-form-actions").getByRole("button", { name: "Отмена", exact: true }).click();
  await expect(page.getByRole("alertdialog", { name: "Отменить изменения?" })).toBeVisible();
  await page.getByRole("button", { name: "Отменить изменения", exact: true }).click();
  await expect(page.locator(".admin-product-form")).toHaveCount(0);
});

test("employee editing preserves translated data, unknown stock and internal sorting without exposing IDs", async ({ page }) => {
  await page.goto("/#/admin");
  const payload = await page.evaluate(async () => {
    const { formFromProduct, makeProductInput } = await import("/src/admin/productForm.js");
    const product = {
      id: "private-document-id", createdAt: "server-timestamp",
      names: { ru: "Кольцо", en: "Ring", uz: "Uzuk" },
      descriptions: { ru: "Описание", en: "Description", uz: "Tavsif" },
      characteristics: { ru: "750", en: "750", uz: "750" },
      brand: "Existing brand", category: "Rings", sku: null, priceAmount: null,
      priceCurrency: null, imageUrl: "/images/dubai-ring.webp",
      gemstones: ["Diamond"], availability: "unknown", sortOrder: 99, published: false
    };
    return makeProductInput(formFromProduct(product), { existing: product, isNew: false, published: false });
  });
  expect(payload.names).toEqual({ ru: "Кольцо", en: "Ring", uz: "Uzuk" });
  expect(payload.descriptions.en).toBe("Description");
  expect(payload.characteristics.uz).toBe("750");
  expect(payload).toMatchObject({
    brand: "Existing brand", sortOrder: 99, priceAmount: null, priceCurrency: null,
    sku: null, availability: "unknown", published: false, gemstones: ["Diamond"]
  });
  expect(payload).not.toHaveProperty("id");
  expect(payload).not.toHaveProperty("createdAt");
});
