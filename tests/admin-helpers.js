import { expect } from "@playwright/test";

export async function signInAdmin(page) {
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

export async function fillProductBasics(page, { name, sku, price = "1250" }) {
  const form = page.locator(".admin-product-form");
  await form.getByLabel(/^Название — RU/).fill(name);
  await form.getByLabel(/^Категория/).selectOption("Chains");
  await form.getByLabel(/^Артикул/).fill(sku);
  await form.getByLabel(/^Цена/).fill(price);
  await form.getByLabel(/^Валюта/).selectOption("USD");
  const photoDetails = form.locator(".admin-photo-input__details");
  if (!(await photoDetails.evaluate(element => element.open))) await photoDetails.locator("summary").click();
  await form.getByLabel(/^Ссылка на фотографию/).fill("/images/dubai-ring.webp");
}
