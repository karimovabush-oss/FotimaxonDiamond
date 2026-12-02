import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const footerLogo = readFileSync(new URL("../public/brand-full.png", import.meta.url));
const screenshotDir = resolve("generated-artifacts/image-quality");

test("footer renders the original high-resolution logo sharply on desktop and mobile at 1x and 2x", async ({ browser }) => {
  expect(footerLogo.readUInt32BE(16)).toBe(1254);
  expect(footerLogo.readUInt32BE(20)).toBe(1254);
  expect(createHash("sha256").update(footerLogo).digest("hex"))
    .toBe("589cb0f1e58eb5d6bcbd47baa36c4355d13b9026778e0684a79db7d5a3ab9846");
  mkdirSync(screenshotDir, { recursive: true });

  for (const width of [1440, 390]) {
    for (const dpr of [1, 2]) {
      const context = await browser.newContext({
        baseURL: "http://127.0.0.1:4173",
        viewport: { width, height: width === 1440 ? 900 : 844 },
        deviceScaleFactor: dpr,
        reducedMotion: "reduce"
      });
      const page = await context.newPage();
      await page.goto("/");
      const image = page.locator(".footer-brand-logo");
      await image.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      await expect(image).toHaveJSProperty("naturalWidth", 1254);

      const metrics = await image.evaluate(element => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return {
          src: new URL(element.currentSrc).pathname,
          naturalWidth: element.naturalWidth,
          naturalHeight: element.naturalHeight,
          renderedWidth: rect.width,
          renderedHeight: rect.height,
          objectFit: style.objectFit,
          filter: style.filter,
          opacity: style.opacity,
          loading: element.loading,
          dpr: window.devicePixelRatio
        };
      });

      expect(metrics.src).toBe("/brand-full.png");
      expect(metrics.naturalWidth).toBe(metrics.naturalHeight);
      expect(metrics.naturalWidth).toBeGreaterThanOrEqual(metrics.renderedWidth * metrics.dpr);
      expect(metrics.objectFit).toBe("contain");
      expect(metrics.filter).toBe("none");
      expect(metrics.opacity).toBe("1");
      expect(metrics.loading).toBe("lazy");
      expect(metrics.dpr).toBe(dpr);

      await page.locator(".site-footer").screenshot({
        path: resolve(screenshotDir, `footer-${width}-${dpr}x.png`),
        animations: "disabled"
      });
      await context.close();
    }
  }
});
