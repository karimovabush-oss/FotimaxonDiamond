import { expect, test } from "@playwright/test";
import { fillProductBasics, signInAdmin } from "./admin-helpers.js";

async function openCreateForm(page) {
  await signInAdmin(page);
  await page.getByRole("button", { name: "Добавить изделие", exact: true }).click();
}

async function records(page) {
  return page.evaluate(async () => (await import("/src/lib/firebaseCatalog.js")).loadAdminProducts());
}

test("photo URL is the only photo control and rejects insecure or private Preview hosts", async ({ page }) => {
  const externalRequests = [];
  page.on("request", request => {
    const url = request.url();
    if (/cloudinary|replit\.(dev|app)/i.test(url)) externalRequests.push(url);
  });
  await openCreateForm(page);

  const form = page.locator(".admin-product-form");
  const photoUrl = page.locator("#product-photo-url");
  await expect(photoUrl).toBeVisible();
  await expect(photoUrl).toHaveAttribute("type", "url");
  await expect(photoUrl).toHaveAttribute("placeholder", "https://example.com/photo.jpg");
  await expect(form.locator('input[type="file"]')).toHaveCount(0);
  await expect(form.getByRole("button", { name: /Заменить фото|Убрать фото|Загрузить фото/ })).toHaveCount(0);
  await expect(form.getByText(/Загрузка фотографий пока не подключена/)).toHaveCount(0);

  await photoUrl.fill("http://images.example.test/photo.png");
  await expect(form.locator(".admin-photo-url-status[data-state='invalid']")).toContainText("HTTPS");
  for (const blocked of [
    "https://workspace.replit.dev/photo.png",
    "https://workspace.pike.replit.dev/photo.png",
    "https://workspace.replit.app/photo.png"
  ]) {
    await photoUrl.fill(blocked);
    await expect(form.locator(".admin-photo-url-status[data-state='blocked']")).toContainText(
      "Ссылка должна быть публичной и доступной посетителям сайта."
    );
  }
  expect(externalRequests).toEqual([]);
});

test("a decoded HTTPS photo previews and is saved only after explicit form save", async ({ page }) => {
  await openCreateForm(page);
  const photoUrl = "https://images.example.test/products/test-photo-success.png";
  const sku = "TEST-PHOTO-URL-SUCCESS";
  await fillProductBasics(page, { name: "TEST Фото по ссылке", sku, photoUrl });
  const previewImage = page.locator(".admin-photo-url-preview img");
  await expect(previewImage).toBeVisible();
  await expect(previewImage).toHaveAttribute("src", photoUrl);
  expect(await previewImage.evaluate(image => image.naturalWidth > 0 && image.naturalHeight > 0)).toBe(true);
  expect((await records(page)).some(product => product.sku === sku)).toBe(false);

  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  const saved = (await records(page)).find(product => product.sku === sku);
  expect(saved).toMatchObject({ imageUrl: photoUrl, published: false });
});

test("an image load error is clear and a replacement link can be saved", async ({ page }) => {
  await signInAdmin(page);
  const sku = "TEST-BROKEN-PHOTO-PREFILL";
  const row = page.locator(".admin-product-row").filter({ hasText: sku });
  await row.getByRole("button", { name: "Изменить", exact: true }).click();
  const photoUrl = page.locator("#product-photo-url");
  await expect(photoUrl).toHaveValue("https://images.example.test/products/broken-photo.png");
  await expect(page.locator(".admin-photo-url-status[data-state='error']")).toHaveText(
    "Не удалось открыть фото. Проверьте ссылку"
  );

  const replacement = "https://images.example.test/products/test-photo-replacement.png";
  await photoUrl.fill(replacement);
  await expect(page.locator(".admin-photo-url-status[data-state='loaded']")).toBeVisible();
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  const saved = (await records(page)).find(product => product.sku === sku);
  expect(saved).toMatchObject({ imageUrl: replacement, published: false });

  await row.getByRole("button", { name: "Изменить", exact: true }).click();
  await expect(photoUrl).toHaveValue(replacement);
  await expect(page.locator(".admin-photo-url-status[data-state='loaded']")).toBeVisible();
});

test("a photo-less draft is allowed, but publishing without a photo is blocked", async ({ page }) => {
  await openCreateForm(page);
  const sku = "TEST-DRAFT-NO-PHOTO";
  await fillProductBasics(page, { name: "TEST Черновик без фото", sku, photoUrl: "" });
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();

  const saved = (await records(page)).find(product => product.sku === sku);
  expect(saved).toMatchObject({ imageUrl: "", published: false });
  const row = page.locator(".admin-product-row").filter({ hasText: sku });
  await row.getByRole("button", { name: "Опубликовать", exact: true }).click();
  await expect(page.locator(".admin-error")).toContainText("публичную HTTPS-ссылку");
  expect((await records(page)).find(product => product.sku === sku).published).toBe(false);

  await page.getByRole("button", { name: "Добавить изделие", exact: true }).click();
  const publishSku = "TEST-PUBLISH-NO-PHOTO";
  await fillProductBasics(page, { name: "TEST Публикация без фото", sku: publishSku, photoUrl: "" });
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.locator("#err-image")).toContainText("публичную HTTPS-ссылку");
  expect((await records(page)).some(product => product.sku === publishSku)).toBe(false);
});

test("the URL control stays usable on phone and desktop widths", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCreateForm(page);
  const input = page.locator("#product-photo-url");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(input).toBeVisible();
    expect(await input.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await expect(page.locator(".admin-photo-url-hint")).toBeVisible();
  await expect(page.locator(".admin-product-form input[type=file]")).toHaveCount(0);
});
