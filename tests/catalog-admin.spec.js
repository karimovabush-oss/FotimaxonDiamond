import { expect, test } from "@playwright/test";
import { fillProductBasics, openProductDetails, signInAdmin } from "./admin-helpers.js";

test("brand naming, address and slogan stay localized in RU, EN and UZ", async ({ page }) => {
  const expected = {
    ru: { nav: "О бренде", slogan: "Создано, чтобы сиять.", store: "Адрес магазина" },
    en: { nav: "About the Brand", slogan: "Made to shine.", store: "Store Address" },
    uz: { nav: "Brend haqida", slogan: "Porlash uchun yaratilgan.", store: "Do‘kon manzili" }
  };
  for (const language of ["ru", "en", "uz"]) {
    await page.goto("/#/");
    await page.locator(".language-switcher button").filter({ hasText: language.toUpperCase() }).click();
    await expect(page.locator(".hero-brand-slogan")).toHaveText(expected[language].slogan);
    await expect(page.locator(".desktop-nav-right a[href='#/about']")).toHaveText(expected[language].nav);
    await page.goto("/#/about");
    await expect(page.locator("main h1")).toContainText(expected[language].nav);
    await expect(page.locator(".story-brand-slogan")).toHaveText(expected[language].slogan);
    await page.goto("/#/contacts");
    await expect(page.locator(".contact-card-button .contact-card-label")).toHaveText(expected[language].store);
  }
});

test("map chooser opens, closes, shows the confirmed address and uses four distinct maps", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/contacts");
  await page.locator(".contact-card-button").click();
  const dialog = page.getByRole("dialog", { name: "Выберите карту" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Vosiq Mirzo");
  await expect(dialog).toContainText("Ташкент, Чиланзарский район, проспект Бунёдкор, 15/1");
  const links = dialog.locator(".map-provider-link");
  await expect(links).toHaveCount(4);
  const hrefs = await links.evaluateAll(links => links.map(link => link.href));
  expect(new Set(hrefs.map(href => new URL(href).hostname)).size).toBe(4);
  expect(hrefs[0]).toBe("https://yandex.uz/maps/org/vosiq_mirzo/45782225576/");
  expect(hrefs[1]).toContain("google.com/maps/search/");
  expect(hrefs[2]).toContain("maps.apple.com/");
  expect(hrefs[3]).toContain("2gis.uz/tashkent/search/");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.locator(".contact-card-button").click();
  await page.locator(".map-chooser-close").click();
  await expect(dialog).toHaveCount(0);
});

test("map chooser is localized and fits a phone viewport", async ({ page }) => {
  await page.goto("/#/contacts");
  await page.locator(".language-switcher button").filter({ hasText: "UZ" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".contact-card-button").click();
  await expect(page.getByRole("dialog", { name: "Xaritani tanlang" })).toBeVisible();
  await expect(page.locator(".map-chooser")).toContainText("Toshkent, Chilonzor tumani, Bunyodkor shoh ko‘chasi, 15/1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press("Escape");
});

test("admin password reset keeps account existence private", async ({ page }) => {
  await page.goto("/#/admin");
  await expect(page.getByRole("heading", { name: "Вход администратора" })).toBeVisible();
  const email = page.getByLabel("Email", { exact: true });
  const resetButton = page.getByRole("button", { name: "Забыли пароль?" });
  const expectedMessage = "Если аккаунт с таким адресом существует, инструкция по сбросу отправлена на почту.";

  for (const address of [process.env.PLAYWRIGHT_ADMIN_USERNAME, "missing-admin@example.test"]) {
    await email.fill(address);
    await resetButton.click();
    await expect(page.locator(".admin-login-card .admin-notice")).toHaveText(expectedMessage);
  }
});

test("Firebase admin login, create, edit, stock and publication changes preserve the catalog", async ({ page }) => {
  await signInAdmin(page);
  await expect(page.locator(".admin-product-row")).toHaveCount(13);
  await page.getByRole("button", { name: "Добавить изделие" }).click();
  await fillProductBasics(page, { name: "TEST UI — draft", sku: "TEST-UI-001" });
  await openProductDetails(page);
  for (const language of ["RU", "EN", "UZ"]) {
    await page.getByLabel(`Название — ${language}`).fill("UI test — draft");
    await page.getByLabel(`Характеристики — ${language}`).fill("Test specification");
  }
  await page.getByLabel("Бренд", { exact: true }).fill("Test fixture");
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  await expect(page.locator(".admin-notice")).toHaveText("Изделие сохранено как черновик.");
  const created = page.locator(".admin-product-row").filter({ hasText: "UI test — draft" });
  await expect(created).toContainText("Скрыто");
  await created.getByRole("button", { name: "Изменить", exact: true }).click();
  await page.getByLabel(/^Наличие/).selectOption("out_of_stock");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(created).toContainText("Нет в наличии");
  await created.getByRole("button", { name: "Опубликовать", exact: true }).click();
  await expect(created).toContainText("Опубликовано");
  await page.reload();
  await signInAdmin(page);
  await expect(created).toContainText("Нет в наличии");
  await created.getByRole("button", { name: "Изменить", exact: true }).click();
  await expect(page.locator(".admin-details")).not.toHaveAttribute("open", "");
  await openProductDetails(page);
  await expect(page.getByLabel("Характеристики — UZ")).toHaveValue("Test specification");
  await expect(page.getByLabel("Бренд", { exact: true })).toHaveValue("Test fixture");
  await expect(page.getByLabel("Порядок показа")).toHaveCount(0);
  await page.locator(".admin-form-actions").getByRole("button", { name: "Отмена", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Вход администратора" })).toBeVisible();
});

test("ordinary Firebase user and guessed browser storage cannot unlock admin", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("isAdmin", "true");
    localStorage.setItem("role", "admin");
  });
  await page.goto("/#/admin");
  await page.getByLabel("Email", { exact: true }).fill(process.env.PLAYWRIGHT_USER_EMAIL);
  await page.getByLabel("Пароль").fill(process.env.PLAYWRIGHT_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.locator(".admin-error")).toBeVisible();
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
});

test("unconfigured admin has no login, including after browser storage tampering", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("isAdmin", "true"));
  await page.goto("http://127.0.0.1:4174/#/admin");
  await expect(page.getByRole("heading", { name: "Админ-панель пока не настроена" })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
});

test("Firebase initialization failure closes admin without an uncaught JS error", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/src/lib/firebaseAuth.js*", route => route.fulfill({
    contentType: "application/javascript",
    body: 'export function getFirebaseAuth() { throw new Error("Initialization failed"); }'
  }));
  await page.goto("/#/admin");
  await expect(page.locator(".admin-status-card")).toContainText("Управление каталогом временно недоступно.");
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("production without Firebase fails closed without demo, emulator or API dependencies", async ({ page }) => {
  const apiRequests = [];
  page.on("request", request => { if (request.url().includes("/api/")) apiRequests.push(request.url()); });
  await page.goto("http://127.0.0.1:4175/#/catalog");
  await expect(page.getByRole("alert")).toContainText("Каталог временно недоступен");
  await expect(page.locator(".product-card")).toHaveCount(0);
  await page.goto("http://127.0.0.1:4175/#/admin");
  await expect(page.locator(".admin-status-card")).toContainText("Админ-панель пока не настроена");
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  expect(apiRequests).toEqual([]);
});

test("legacy numeric and new Firestore string favorites both survive reload", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("fotimaxon-favorites")) localStorage.setItem("fotimaxon-favorites", "[1]");
  });
  await page.goto("/#/catalog");
  await expect(page.locator(".favorite-button")).toHaveCount(12);
  await expect(page.locator(".favorite-button").first()).toHaveClass(/is-favorite/);
  await page.locator(".favorite-button").last().click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-favorites"))))
    .toEqual([1, "fixture-string-id"]);
  await page.reload();
  await expect(page.locator(".favorite-button").first()).toHaveClass(/is-favorite/);
  await expect(page.locator(".favorite-button").last()).toHaveClass(/is-favorite/);
});
