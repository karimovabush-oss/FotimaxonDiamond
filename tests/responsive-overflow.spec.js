import { expect, test } from "@playwright/test";

const pages = [
  { name: "главная", route: "/#/", selector: ".page-home" },
  { name: "каталог", route: "/#/catalog", selector: ".page-catalog" },
  { name: "о компании", route: "/#/about", selector: ".page-about" },
  { name: "контакты", route: "/#/contacts", selector: ".page-contacts" }
];

const viewports = [
  { name: "мобильный", width: 375, height: 812 },
  { name: "планшетный", width: 768, height: 1024 },
  { name: "десктопный", width: 1440, height: 900 }
];

for (const pageCase of pages) {
  for (const viewport of viewports) {
    test(`${pageCase.name}: нет обрезанного содержимого на ${viewport.name} (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(pageCase.route, { waitUntil: "domcontentloaded" });
      await expect(page.locator(pageCase.selector)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const overflow = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const textOutsideViewport = [];
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          {
            acceptNode(node) {
              if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
              if (node.parentElement?.closest('[aria-hidden="true"]')) return NodeFilter.FILTER_REJECT;
              return NodeFilter.FILTER_ACCEPT;
            }
          }
        );

        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          const rect = range.getBoundingClientRect();
          const style = getComputedStyle(node.parentElement);
          if (
            rect.width > 0 &&
            style.visibility !== "hidden" &&
            style.display !== "none" &&
            (rect.left < -1 || rect.right > width + 1)
          ) {
            textOutsideViewport.push({
              text: node.textContent.trim().replace(/\s+/g, " ").slice(0, 70),
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              parent: node.parentElement.className?.baseVal ?? node.parentElement.className
            });
          }
        }

        return {
          viewportWidth: width,
          documentWidth: Math.max(
            document.documentElement.scrollWidth,
            document.body.scrollWidth
          ),
          textOutsideViewport
        };
      });

      expect(
        overflow.documentWidth,
        `Горизонтальная прокрутка: ширина страницы ${overflow.documentWidth}px при экране ${overflow.viewportWidth}px`
      ).toBeLessThanOrEqual(overflow.viewportWidth);
      expect(
        overflow.textOutsideViewport,
        `Текст за краем экрана: ${JSON.stringify(overflow.textOutsideViewport)}`
      ).toEqual([]);
    });
  }
}
