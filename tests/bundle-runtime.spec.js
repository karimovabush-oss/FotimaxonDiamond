import { expect, test } from "@playwright/test";

test("catalog requests Firestore without downloading customer auth or admin routes", async ({ page }) => {
  const scriptRequests = [];
  page.on("request", request => {
    if (request.resourceType() === "script") scriptRequests.push(request.url());
  });

  await page.goto("/#/catalog");
  await expect(page.locator(".catalog-product-grid")).toBeVisible();
  await expect(page.locator(".catalog-product-card").first()).toBeVisible();
  await expect.poll(() => scriptRequests.some(url => url.includes("firebaseCatalogPublic"))).toBe(true);
  await page.waitForTimeout(300);

  expect(scriptRequests.some(url => /firebaseAuth|firebaseCustomer|CustomerPages|AdminRoute/.test(url))).toBe(false);
});
