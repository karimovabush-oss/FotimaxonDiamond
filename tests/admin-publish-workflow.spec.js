import { expect, test } from "@playwright/test";

test("admin publishes and hides an item while the anonymous catalog updates live", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const visitor = await browser.newContext({
    baseURL: "http://127.0.0.1:4173", viewport: { width: 390, height: 844 }, reducedMotion: "reduce"
  });
  try {
    const publicPage = await visitor.newPage();
    await publicPage.goto("/#/catalog");
    await expect(publicPage.locator(".product-card")).toHaveCount(12);
    await page.goto("/#/admin");
    await page.getByLabel("Email", { exact: true }).fill(process.env.PLAYWRIGHT_ADMIN_USERNAME);
    await page.getByLabel("Пароль").fill(process.env.PLAYWRIGHT_ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Войти", exact: true }).click();
    await expect(page.locator(".admin-workspace")).toBeVisible();
    await page.getByRole("button", { name: "Добавить изделие" }).click();
    const names = { RU: "Приёмка Firebase", EN: "Firebase acceptance", UZ: "Firebase tekshiruvi" };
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
    await page.getByLabel("URL фотографии").fill("/images/dubai-ring.webp");
    await page.getByLabel("Камни через запятую").fill("Diamond, Emerald");
    await page.getByLabel("Порядок показа").fill("100");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    const row = page.locator(".admin-product-row").filter({ hasText: names.RU });
    await expect(row).toContainText("Скрыто");
    const savedCount = await page.locator(".admin-product-row").count();
    await expect(publicPage.locator(".product-card")).toHaveCount(12);

    await row.getByRole("button", { name: "Редактировать" }).click();
    await expect(page.getByLabel("Артикул", { exact: true })).toHaveValue("EMULATOR-ACCEPTANCE-001");
    await expect(page.getByLabel("Цена", { exact: true })).toHaveValue("1250");
    await expect(page.getByLabel("Валюта", { exact: true })).toHaveValue("USD");
    await page.getByLabel("Наличие", { exact: true }).selectOption("in_stock");
    await page.getByLabel(/Публикация/).check();
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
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
    await row.getByRole("button", { name: "Редактировать" }).click();
    await page.getByLabel("Наличие", { exact: true }).selectOption("out_of_stock");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(card).toHaveCount(0);
    await expect(row).toContainText("Нет в наличии");
    await expect(page.locator(".admin-product-row")).toHaveCount(savedCount);

    await row.getByRole("button", { name: "Редактировать" }).click();
    await page.getByLabel("Наличие", { exact: true }).selectOption("in_stock");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(card.locator(".favorite-button")).toHaveClass(/is-favorite/);
    await row.getByRole("button", { name: "Редактировать" }).click();
    await page.getByLabel(/Публикация/).uncheck();
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(card).toHaveCount(0);
    await expect(row).toContainText("Скрыто");
    await expect(page.locator(".admin-product-row")).toHaveCount(savedCount);
  } finally {
    await visitor.close();
  }
});
