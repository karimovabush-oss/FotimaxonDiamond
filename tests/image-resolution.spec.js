import { expect, test } from "@playwright/test";
import { stubProductPhotoRequests } from "./admin-helpers.js";

test.beforeEach(async ({ page }) => {
  await stubProductPhotoRequests(page);
});

test("catalog photos stay at native dimensions in cards and product details", async ({ page }) => {
  await page.goto("/#/catalog");
  const cards = page.locator(".catalog-product-grid .catalog-product-card");
  await expect(cards).toHaveCount(12);

  for (const width of [320, 375, 390, 430, 1280]) {
    await page.setViewportSize({ width, height: width >= 1000 ? 900 : 844 });
    const image = cards.first().locator(".resolution-aware-image");
    await expect(image).toBeVisible();
    const metrics = await image.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const parent = element.parentElement.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        naturalWidth: element.naturalWidth,
        naturalHeight: element.naturalHeight,
        width: rect.width,
        height: rect.height,
        parentWidth: parent.width,
        parentHeight: parent.height,
        loading: element.loading,
        fetchPriority: element.fetchPriority,
        objectFit: style.objectFit,
        filter: style.filter,
        transform: style.transform
      };
    });
    expect(metrics.naturalWidth).toBeGreaterThan(0);
    expect(metrics.naturalHeight).toBeGreaterThan(0);
    expect(metrics.width).toBeLessThanOrEqual(metrics.naturalWidth + 0.5);
    expect(metrics.height).toBeLessThanOrEqual(metrics.naturalHeight + 0.5);
    expect(metrics.width).toBeLessThanOrEqual(metrics.parentWidth);
    expect(metrics.height).toBeLessThanOrEqual(metrics.parentHeight);
    expect(metrics.loading).toBe("eager");
    expect(metrics.fetchPriority).toBe("high");
    expect(metrics.objectFit).toBe("contain");
    expect(metrics.filter).toBe("none");
    expect(metrics.width).toBeLessThanOrEqual(metrics.naturalWidth + 0.5);
    expect(metrics.height).toBeLessThanOrEqual(metrics.naturalHeight + 0.5);

    await cards.first().hover();
    const hoveredDimensions = await image.evaluate(element => ({
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      naturalWidth: element.naturalWidth,
      naturalHeight: element.naturalHeight
    }));
    expect(hoveredDimensions.width).toBeLessThanOrEqual(hoveredDimensions.naturalWidth + 0.5);
    expect(hoveredDimensions.height).toBeLessThanOrEqual(hoveredDimensions.naturalHeight + 0.5);

    await cards.first().locator(".product-image-button").click();
    const detailImage = page.locator(".modal-image .resolution-aware-image");
    await expect(detailImage).toBeVisible();
    const detail = await detailImage.evaluate(element => ({
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      naturalWidth: element.naturalWidth,
      naturalHeight: element.naturalHeight,
      fit: getComputedStyle(element).objectFit
    }));
    expect(detail.width).toBeLessThanOrEqual(detail.naturalWidth + 0.5);
    expect(detail.height).toBeLessThanOrEqual(detail.naturalHeight + 0.5);
    expect(detail.fit).toBe("contain");
    await page.locator(".modal-close").click();
    await expect(page.locator(".product-modal")).toHaveCount(0);
  }
});

test("failed product images use a neutral placeholder instead of brand artwork", async ({ page }) => {
  await page.route("**/fixture-1.png", route => route.abort());
  await page.goto("/#/catalog");
  const firstCard = page.locator(".catalog-product-grid .catalog-product-card").first();
  await expect(firstCard.locator(".resolution-image-placeholder")).toBeVisible();
  await expect(firstCard.locator(".resolution-image-placeholder"))
    .toContainText("Фотография временно недоступна");
  await expect(firstCard.locator(".resolution-aware-image")).toHaveCount(0);
  await expect(firstCard.locator(".resolution-image-placeholder img")).toHaveCount(0);
});

test("local collection photos remain contained and are never enlarged", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 390, height: 844 });
  const collectionImages = page.locator(".collection-image-wrap .resolution-aware-image");
  for (const index of [0, 1, 2]) {
    const image = collectionImages.nth(index);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
    const dimensions = await image.evaluate(element => ({
      naturalWidth: element.naturalWidth,
      naturalHeight: element.naturalHeight,
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      fit: getComputedStyle(element).objectFit
    }));
    expect(dimensions.width).toBeLessThanOrEqual(dimensions.naturalWidth + 0.5);
    expect(dimensions.height).toBeLessThanOrEqual(dimensions.naturalHeight + 0.5);
    expect(dimensions.fit).toBe("contain");
  }
});
