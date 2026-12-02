import { expect } from "@playwright/test";

const routedPhotoPages = new WeakSet();
const onePixelPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/q4kAAAAASUVORK5CYII=",
  "base64"
);

export async function stubProductPhotoRequests(page) {
  if (routedPhotoPages.has(page)) return;
  routedPhotoPages.add(page);
  await page.route("https://images.example.test/**", async route => {
    if (new URL(route.request().url()).pathname.includes("broken")) {
      await route.abort();
      return;
    }
    await route.fulfill({ status: 200, contentType: "image/png", body: onePixelPng });
  });
}

export async function signInAdmin(page) {
  await stubProductPhotoRequests(page);
  await page.goto("/#/admin");
  await page.getByLabel("Email", { exact: true }).fill(process.env.PLAYWRIGHT_ADMIN_USERNAME);
  await page.getByLabel("Пароль", { exact: true }).fill(process.env.PLAYWRIGHT_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.locator(".admin-workspace")).toBeVisible();
  // Authentication finishes before the separate, server-backed list read.
  await expect(page.locator(".admin-skeleton-list")).toHaveCount(0);
  await expect.poll(() => page.locator(".admin-product-row").count()).toBeGreaterThan(0);
}

export async function openProductDetails(page) {
  const details = page.locator(".admin-details");
  if (!(await details.evaluate(element => element.open))) await details.locator("summary").click();
}

export async function fillProductBasics(page, {
  name, sku, price = "1250", photoUrl = "https://images.example.test/products/test-photo.png"
}) {
  const form = page.locator(".admin-product-form");
  await form.getByLabel(/^Название — RU/).fill(name);
  await form.getByLabel(/^Категория/).selectOption("Chains");
  await form.getByLabel(/^Артикул/).fill(sku);
  await form.getByLabel(/^Цена/).fill(price);
  await form.getByLabel(/^Валюта/).selectOption("USD");
  await form.getByLabel(/^Ссылка на фотографию/).fill(photoUrl);
  if (photoUrl) {
    await expect(form.locator(".admin-photo-url-status[data-state='loaded']")).toBeVisible();
  }
}
