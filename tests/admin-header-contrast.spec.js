import { expect, test } from "@playwright/test";

const headings = {
  ru: "Админ-панель пока не настроена",
  en: "Admin access is not configured yet",
  uz: "Admin paneli hali sozlanmagan"
};

async function assertHeaderContrast(page) {
  const measurements = await page.locator(".site-header").evaluate((header) => {
    const channels = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number);
    const luminance = (color) => channels(color).map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    const background = getComputedStyle(header).backgroundColor;
    const backgroundLuminance = luminance(background);
    return {
      background,
      items: [...header.querySelectorAll(".desktop-nav a, .brand-name, .brand-subtitle, .language-switcher button, .mobile-menu-button, .header-appointment")]
        .filter((element) => element.getClientRects().length)
        .map((element) => {
          const style = getComputedStyle(element);
          const ownBackground = style.backgroundColor;
          const opaque = ownBackground.startsWith("rgb(") || /,\s*1\)$/.test(ownBackground);
          const surface = opaque ? luminance(ownBackground) : backgroundLuminance;
          const foreground = luminance(style.color);
          return {
            label: element.textContent.trim() || element.getAttribute("aria-label"),
            ratio: (Math.max(surface, foreground) + 0.05) / (Math.min(surface, foreground) + 0.05)
          };
        })
    };
  });
  expect(measurements.background).toBe("rgb(9, 35, 29)");
  expect(measurements.items.length).toBeGreaterThan(2);
  for (const item of measurements.items) {
    expect(item.ratio, `${item.label}: contrast must be at least 4.5:1`).toBeGreaterThanOrEqual(4.5);
  }
}

for (const width of [1440, 390]) {
  for (const language of ["ru", "en", "uz"]) {
    test(`admin masthead stays readable at ${width}px in ${language}, including after scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.addInitScript((lang) => localStorage.setItem("fotimaxon-language", lang), language);
      // Exercise the closed configuration state; never bypass authentication.
      await page.route("**/api/admin/status", (route) =>
        route.fulfill({ json: { configured: false, authenticated: false } })
      );
      await page.goto("/#/admin");
      await expect(page.getByRole("heading", { name: headings[language] })).toBeVisible();
      await expect(page.locator('input[type="password"]')).toHaveCount(0);
      await expect(page.locator(".admin-workspace")).toHaveCount(0);
      const headerBounds = await page.locator(".site-header").boundingBox();
      const titleBounds = await page.locator(".admin-page-heading").boundingBox();
      expect(titleBounds.y).toBeGreaterThanOrEqual(headerBounds.y + headerBounds.height);
      await assertHeaderContrast(page);
      if (width === 1440) {
        await page.locator(".desktop-nav a").first().hover();
        await assertHeaderContrast(page);
      }
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.locator(".site-header")).toHaveClass(/header-scrolled/);
      await assertHeaderContrast(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
}

test("admin-only header styling does not change public route backgrounds", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of ["", "catalog", "about", "contacts"]) {
    await page.goto("/#/" + route);
    await expect(page.locator(".site-header")).not.toHaveClass(/header-scrolled/);
    await expect(page.locator(".site-header")).toHaveCSS(
      "background-color", route ? "rgb(9, 35, 29)" : "rgba(0, 0, 0, 0)"
    );
  }
});
