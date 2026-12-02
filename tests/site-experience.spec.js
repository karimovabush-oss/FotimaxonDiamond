import { expect, test } from "@playwright/test";
import { stubProductPhotoRequests } from "./admin-helpers.js";

test.beforeEach(async ({ page }) => {
  await stubProductPhotoRequests(page);
});

test("all routes and languages render without runtime errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/");
  for (const language of ["en", "uz", "ru"]) {
    await page.locator(".language-switcher button").filter({ hasText: language.toUpperCase() }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    for (const route of ["catalog", "about", "contacts", ""]) {
      await page.goto("/#/" + route);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator(".site-footer")).toBeAttached();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await expect(page.locator(".hero h1")).toContainText("Искусство совершенства.");
  await expect(page.locator(".hero h1")).toContainText("Вечность в каждом бриллианте.");
  await expect(page.locator(".hero-copy")).toHaveText("Откройте мир исключительных ювелирных украшений, где каждая деталь создана для тех, кто ценит истинную роскошь.");
  expect(errors).toEqual([]);
});

test("brand banner and illustrated catalog advantages stay localized and motion-safe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/");

  const banner = page.locator(".intro-strip p").first();
  await expect(banner).toHaveText("Fotimaxon Diamond — искусство сиять ярче.");
  await expect(page.locator(".intro-caption")).toHaveText("FOTIMAXON DIAMOND · ТАШКЕНТ");

  const translations = [
    { language: "en", text: "Fotimaxon Diamond — the art of shining brighter.", caption: "FOTIMAXON DIAMOND · TASHKENT" },
    { language: "uz", text: "Fotimaxon Diamond — yanada yorqin porlash san’ati.", caption: "FOTIMAXON DIAMOND · TOSHKENT" },
    { language: "ru", text: "Fotimaxon Diamond — искусство сиять ярче.", caption: "FOTIMAXON DIAMOND · ТАШКЕНТ" }
  ];
  for (const { language, text, caption } of translations) {
    await page.locator(".language-switcher button").filter({ hasText: language.toUpperCase() }).click();
    await expect(banner).toHaveText(text);
    await expect(page.locator(".intro-caption")).toHaveText(caption);
  }

  await page.goto("/#/catalog");
  await expect(page.locator(".catalog-assurance > div").nth(0)).toContainText("Золото 750 пробы");
  await expect(page.locator(".catalog-assurance > div").nth(1)).toContainText("Бриллианты в каждом изделии");
  await expect(page.locator(".catalog-assurance > div").nth(2)).toContainText("Драгоценные и полудрагоценные вставки");
  await expect(page.locator(".catalog-assurance .assurance-sticker")).toHaveCount(3);
  await expect(page.locator(".assurance-sticker--gold .sticker-glint")).toHaveCSS("animation-name", "assuranceGlint");
  await expect(page.locator(".assurance-sticker--diamond .sticker-sparkle")).toHaveCSS("animation-name", "assuranceTwinkle");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".catalog-assurance .assurance-sticker").first()).toHaveCSS("opacity", "1");
  await expect(page.locator(".catalog-assurance .assurance-sticker").first()).toHaveCSS("animation-name", "none");
});

test("catalog search, brand filters, sorting, favorites and detail dialog work", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#/catalog");
  const cards = page.locator(".catalog-product-grid .product-card");
  await expect(cards).toHaveCount(12);
  await page.locator(".catalog-search input").fill("Move Uno");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Move Uno");
  await page.locator(".favorite-button").click();
  await expect(page.locator(".favorite-button")).toHaveClass(/is-favorite/);
  await page.locator(".product-image-button").click();
  await expect(page.locator(".product-modal")).toBeVisible();
  await expect(page.locator(".product-modal")).toContainText("Move Uno");
  await expect(page.locator(".product-modal a")).toHaveAttribute("href", "https://t.me/fotimaxon_gold");
  await page.locator(".modal-close").click();
  await expect(page.locator(".modal-backdrop")).toHaveClass(/is-closing/);
  await expect(page.locator(".product-modal")).toHaveCount(0);
  await page.locator(".catalog-search input").fill("");
  await page.locator(".filter-option").filter({ hasText: "Messika" }).locator("input").check();
  await expect(cards).toHaveCount(3);
  await page.locator(".catalog-sort select").selectOption("name");
  await expect(cards.first()).toContainText("Move Classique");
  await page.locator(".sidebar-heading button:not(.mobile-filters-toggle)").click();
  await expect(cards).toHaveCount(12);
  await page.locator(".catalog-search input").fill("no-such-jewel-1796");
  await expect(page.locator(".catalog-empty")).toBeVisible();
  await page.locator(".catalog-empty button").click();
  await expect(cards).toHaveCount(12);
});

test("catalog categories stay separate and localized without losing products", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/catalog");
  const cards = page.locator(".catalog-product-grid .product-card");
  const categoryChips = page.locator(".catalog-categories .category-chip");
  const filterOptions = page.locator(".filter-group").filter({ hasText: "Тип изделия" }).locator(".filter-option");

  await expect(cards).toHaveCount(12);
  await expect(categoryChips).toContainText(["Все", "Кольца", "Серьги", "Кулон", "Браслеты", "Колье", "Цепочки", "Броши", "Часы", "Другое"]);
  expect(await categoryChips.allTextContents()).not.toContain("Шармы");
  expect(await filterOptions.allTextContents()).not.toContain("Шармы");

  await categoryChips.filter({ hasText: "Кулон" }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Rose des Vents");
  await expect(cards.first()).toContainText("Кулон");

  await categoryChips.filter({ hasText: "Колье" }).click();
  await expect(cards).toHaveCount(2);
  await expect(cards).toContainText(["Move Classique", "Alhambra Éclat"]);

  await categoryChips.filter({ hasText: "Цепочки" }).click();
  await expect(cards).toHaveCount(0);
  await expect(page.locator(".catalog-empty")).toBeVisible();

  await page.locator(".sidebar-heading button:not(.mobile-filters-toggle)").click();
  await expect(cards).toHaveCount(12);
  await expect(cards.filter({ hasText: "Charms Joaillerie" })).toHaveCount(1);

  const translations = [
    { language: "en", labels: ["Pendant", "Necklaces", "Chains"] },
    { language: "uz", labels: ["Kulon", "Marjonlar", "Zanjirlar"] }
  ];
  for (const { language, labels } of translations) {
    await page.locator(".language-switcher button").filter({ hasText: language.toUpperCase() }).click();
    await expect(categoryChips).toContainText(labels);
    expect(await categoryChips.allTextContents()).not.toContain("Charms");
  }

  await page.locator(".language-switcher button").filter({ hasText: "RU" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await categoryChips.filter({ hasText: "Колье" }).click();
  await expect(cards).toHaveCount(2);
  await categoryChips.filter({ hasText: "Цепочки" }).click();
  await expect(cards).toHaveCount(0);
});

test("favorites are saved, restored after reload, and removed", async ({ page }) => {
  await page.goto("/#/catalog");
  const favorite = page.locator(".favorite-button").first();
  await favorite.click();
  await expect(favorite).toHaveClass(/is-favorite/);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-favorites")))).toEqual([1]);

  await page.reload();
  const restoredFavorite = page.locator(".favorite-button").first();
  await expect(restoredFavorite).toHaveClass(/is-favorite/);
  await restoredFavorite.click();
  await expect(restoredFavorite).not.toHaveClass(/is-favorite/);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("fotimaxon-favorites")))).toEqual([]);

  await page.reload();
  await expect(page.locator(".favorite-button").first()).not.toHaveClass(/is-favorite/);
});

test("favorites remain usable when localStorage is unavailable", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Storage access denied", "SecurityError");
      }
    });
  });
  await page.goto("/#/catalog");

  const favorite = page.locator(".favorite-button").first();
  await favorite.click();
  await expect(favorite).toHaveClass(/is-favorite/);
  expect(errors).toEqual([]);
});

test("mobile filters expand and dialogs support Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/catalog");
  await expect(page.locator(".filter-group").first()).not.toBeVisible();
  await page.locator(".mobile-filters-toggle").click();
  await expect(page.locator(".filter-group").first()).toBeVisible();
  await page.locator(".filter-option").filter({ hasText: "Messika" }).locator("input").check();
  await expect(page.locator(".catalog-product-grid .product-card")).toHaveCount(3);
  await page.locator(".product-image-button").first().click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".product-modal")).toHaveCount(0);
  await page.locator(".mobile-menu-button").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".mobile-menu-overlay")).toHaveCount(0);
});

test("mobile navigation and language controls preserve contacts", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#/");
  await expect(page.locator(".site-header .language-switcher")).toBeHidden();
  await page.locator(".mobile-menu-button").click();
  await expect(page.locator(".mobile-menu-overlay")).toBeVisible();
  await page.locator(".mobile-language-switcher button").filter({ hasText: "EN" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.locator(".mobile-menu-panel nav a[href='#/contacts']").click();
  await expect(page.locator(".mobile-menu-overlay")).toHaveCount(0);
  await expect(page.locator(".contacts-page")).toBeVisible();
  await expect(page.locator("a[href='tel:+998977007997']")).toBeVisible();
  await expect(page.locator("a[href='https://wa.me/998977007997']")).toBeVisible();
  await expect(page.locator("a[href='https://t.me/fotimaxondiamond']")).toBeVisible();
  await expect(page.locator("a[href='https://www.instagram.com/_fotimaxon_zuxraxon_/']")).toBeVisible();
});

test("luxury motion supports desktop, touch and reduced-motion users", async ({ page, browser }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/");
  await expect(page.locator(".hero-image")).toHaveCSS("animation-name", "heroImageIn");

  await page.goto("/#/catalog");
  const card = page.locator(".catalog-product-card").first();
  const viewAction = card.locator(".product-view");
  await expect(viewAction).toHaveCSS("opacity", "0");
  await card.hover();
  await expect(viewAction).toHaveCSS("opacity", "1");
  await expect(card.locator(".product-image-button img")).not.toHaveCSS("transform", "none");
  await card.locator(".product-image-button").click();
  await expect(page.locator(".product-modal")).toHaveCSS("animation-name", "modalPanelIn");
  await page.keyboard.press("Escape");
  await expect(page.locator(".modal-backdrop")).toHaveClass(/is-closing/);
  await expect(page.locator(".product-modal")).toHaveCount(0);

  const touchContext = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 }
  });
  const touchPage = await touchContext.newPage();
  await touchPage.goto("http://127.0.0.1:4173/#/catalog");
  expect(await touchPage.evaluate(() => matchMedia("(hover: none)").matches)).toBe(true);
  await expect(touchPage.locator(".catalog-product-card .product-view").first()).toHaveCSS("opacity", "1");
  await touchContext.close();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/catalog");
  await expect(page.locator(".standalone-page")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".catalog-product-card").first()).toHaveCSS("opacity", "1");
  await page.goto("/#/");
  await expect(page.locator(".hero-image")).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
});

test("hero preserves image proportions and reduced-motion visibility", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/");
    const hero = page.locator(".hero-image");
    await expect(hero).toBeVisible();
    await expect(hero).toHaveCSS("object-fit", "contain");
    await expect(hero).toHaveCSS("filter", "none");
    await expect(hero).toHaveCSS("opacity", "1");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator(".hero h1")).toBeVisible();
    const imageBounds = await hero.boundingBox();
    const titleBounds = await page.locator(".hero h1").boundingBox();
    const overlaps = imageBounds.x < titleBounds.x + titleBounds.width &&
      imageBounds.x + imageBounds.width > titleBounds.x &&
      imageBounds.y < titleBounds.y + titleBounds.height &&
      imageBounds.y + imageBounds.height > titleBounds.y;
    expect(overlaps, `Hero title must not overlap jewelry at ${width}px`).toBe(false);
  }
});

test("hero visual stays layout-stable during the staged reveal", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/");
  await expect(page.locator(".hero-visual")).toBeVisible();
  await expect.poll(() => page.locator(".hero-visual").evaluate((node) =>
    getComputedStyle(node, "::after").animationName
  )).toBe("heroFrameSweep");

  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.__heroLayoutShift = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__heroLayoutShift += entry.value;
      }
    });
    observer.observe({ type: "layout-shift", buffered: false });
  });
  await page.waitForTimeout(2200);
  const layoutShift = await page.evaluate(() => window.__heroLayoutShift);
  expect(layoutShift).toBeLessThan(0.01);
});
