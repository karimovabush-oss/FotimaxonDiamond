import { expect, test } from "@playwright/test";

test("catalog Firestore listener is reused when switching to favorites, cart and account", async ({ page }) => {
  let addTargetCount = 0;
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.hostname === "firestore.googleapis.com" ||
      (url.hostname === "127.0.0.1" && url.port === "8080")) {
      const payload = `${url.search}\n${request.postData() || ""}`;
      let decoded = payload;
      try { decoded = decodeURIComponent(payload); } catch {}
      if (decoded.includes("addTarget")) addTargetCount += 1;
    }
  });

  await page.goto("/#/catalog");
  await expect(page.locator(".catalog-product-card").first()).toBeVisible();
  await expect(page.locator(".catalog-results")).toHaveAttribute("data-catalog-state", "ready");
  await page.waitForTimeout(500);
  const initialAddTargetCount = addTargetCount;
  expect(initialAddTargetCount).toBe(1);

  for (const route of ["favorites", "cart", "account"]) {
    await page.evaluate(next => { window.location.hash = `#/${next}`; }, route);
    await expect(page.locator(`main.page-${route}`)).toBeVisible();
    await page.waitForTimeout(120);
  }

  expect(addTargetCount).toBe(initialAddTargetCount);
});
