import { expect, test } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const widths = [320, 375, 390, 430, 1280];
const screenshotDir = resolve("generated-artifacts/header-logo");
const emblemAsset = readFileSync(new URL("../public/brand-emblem-only.png", import.meta.url));

test("brand emblem stays circular, sharp and clear of header controls across locales and widths", async ({ page }) => {
  expect(emblemAsset.readUInt32BE(16)).toBe(780);
  expect(emblemAsset.readUInt32BE(20)).toBe(780);
  mkdirSync(screenshotDir, { recursive: true });

  for (const language of ["ru", "uz", "en"]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.evaluate(value => localStorage.setItem("fotimaxon-language", value), language);
    await page.reload();

    for (const width of widths) {
      await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
      const emblem = page.locator(".site-header .brand-symbol");
      const image = emblem.locator("img");
      await expect(image).toBeVisible();
      await expect(image).toHaveJSProperty("complete", true);

      const geometry = await page.evaluate(() => {
        const box = element => {
          const rect = element.getBoundingClientRect();
          return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
        };
        const symbol = document.querySelector(".site-header .brand-symbol");
        const brand = document.querySelector(".site-header .brand-mark");
        const image = symbol?.querySelector("img");
        const menu = document.querySelector(".site-header .mobile-menu-button");
        const tools = [...document.querySelectorAll(".site-header .customer-tools button")];
        const headerTools = document.querySelector(".site-header .header-tools");
        const desktopNav = [...document.querySelectorAll(".site-header .desktop-nav")];
        const visible = element => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
        };
        return {
          language: document.documentElement.lang,
          brand: box(brand),
          symbol: box(symbol),
          image: {
            ...box(image),
            src: image.currentSrc,
            naturalWidth: image.naturalWidth,
            naturalHeight: image.naturalHeight,
            complete: image.complete,
            objectFit: getComputedStyle(image).objectFit,
            aspectRatio: getComputedStyle(image).aspectRatio,
            borderRadius: getComputedStyle(image).borderRadius
          },
          symbolStyle: {
            aspectRatio: getComputedStyle(symbol).aspectRatio,
            borderRadius: getComputedStyle(symbol).borderRadius,
            overflow: getComputedStyle(symbol).overflow
          },
          mobile: window.innerWidth <= 700,
          wordmarkDisplay: getComputedStyle(document.querySelector(".site-header .brand-wording")).display,
          menu: menu && visible(menu) ? box(menu) : null,
          tools: tools.filter(visible).map(box),
          headerTools: headerTools && visible(headerTools) ? box(headerTools) : null,
          desktopNav: desktopNav.filter(visible).map(box),
          viewportWidth: window.innerWidth
        };
      });

      expect(geometry.language).toBe(language);
      expect(geometry.image.complete).toBe(true);
      expect(geometry.image.naturalWidth).toBeGreaterThan(0);
      expect(geometry.image.naturalWidth).toBe(geometry.image.naturalHeight);
      expect(geometry.image.src).toContain("/brand-emblem-only.webp");
      expect(geometry.image.objectFit).toBe("contain");
      expect(geometry.symbolStyle.aspectRatio).toBe("1 / 1");
      expect(geometry.symbolStyle.borderRadius).toBe("50%");
      expect(geometry.symbolStyle.overflow).toBe("hidden");
      expect(geometry.image.aspectRatio).toBe("1 / 1");
      expect(geometry.image.borderRadius).toBe("50%");
      expect(Math.abs(geometry.symbol.width - geometry.symbol.height)).toBeLessThan(0.1);
      expect(Math.abs(geometry.image.width - geometry.image.height)).toBeLessThan(0.1);

      if (geometry.mobile) {
        expect(geometry.wordmarkDisplay).toBe("none");
        if (geometry.menu) {
          expect(geometry.symbol.left).toBeGreaterThanOrEqual(geometry.menu.right);
        }
        for (const control of geometry.tools) {
          expect(geometry.symbol.right).toBeLessThanOrEqual(control.left);
          expect(control.right).toBeLessThanOrEqual(geometry.viewportWidth);
        }
      } else {
        expect(geometry.wordmarkDisplay).not.toBe("none");
        for (const nav of geometry.desktopNav) {
          const overlaps = geometry.brand.left < nav.right &&
            geometry.brand.right > nav.left &&
            geometry.brand.top < nav.bottom &&
            geometry.brand.bottom > nav.top;
          expect(overlaps).toBe(false);
        }
        if (geometry.headerTools) {
          const overlaps = geometry.brand.left < geometry.headerTools.right &&
            geometry.brand.right > geometry.headerTools.left &&
            geometry.brand.top < geometry.headerTools.bottom &&
            geometry.brand.bottom > geometry.headerTools.top;
          expect(overlaps).toBe(false);
          expect(geometry.headerTools.right).toBeLessThanOrEqual(geometry.viewportWidth);
        }
      }

      if ((language === "ru") || (width === 390 && language !== "ru")) {
        await page.locator(".site-header").screenshot({
          path: resolve(screenshotDir, `${language}-${width}.png`),
          animations: "disabled"
        });
      }
    }
  }
});
