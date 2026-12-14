import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const collections = [
  {
    src: "/images/hero-jewelry-set.png",
    width: 1199,
    height: 1312,
    hash: "e5498dfee8c0a7f802c7749ed8d677ca69a677ab7191d238e315e2c9712d18f2"
  },
  {
    src: "/images/collections/fleur-de-lune.png",
    width: 1199,
    height: 1312,
    hash: "fda8f00f0fc3e48fa5a343e96cddf35757cd53f3ec7118dd6579b11b49cad463"
  },
  {
    src: "/images/collections/infinity-diamond.png",
    width: 1086,
    height: 1448,
    hash: "57ba0459c5b76846a91e639972bbff98b41990bf27f7d507c41f1d5d1e9f499d"
  },
  {
    src: "/images/collections/eternal-glow.png",
    width: 1086,
    height: 1448,
    hash: "a9dce3546e5838f291350d171650af2c903d55c8783ce7ed62b52e86d10d1465"
  }
];

const wildLuxe = {
  src: "/images/collections/wild-luxe.png",
  width: 1086,
  height: 1448,
  hash: "9327064fb242269082ae6a3e282a24bb8855ee1765f295152e7fc65da24b23c5"
};

function verifySource({ src, width, height, hash }) {
  const file = readFileSync(new URL(`../public${src}`, import.meta.url));
  expect(file.readUInt32BE(16)).toBe(width);
  expect(file.readUInt32BE(20)).toBe(height);
  expect(createHash("sha256").update(file).digest("hex")).toBe(hash);
}

test("the five named collection sets use the supplied full-resolution photos", async ({ browser }) => {
  [...collections, wildLuxe].forEach(verifySource);

  for (const width of [320, 375, 390, 430, 1440]) {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:4173",
      viewport: { width, height: width === 1440 ? 1000 : 844 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    await page.goto("/");
    await page.locator("#collections").scrollIntoViewIfNeeded();

    const cards = page.locator(".collection-card");
    const images = cards.locator(".collection-image-wrap img");
    await expect(cards).toHaveCount(4);
    await expect(images).toHaveCount(4);
    await expect(cards.nth(0).locator("h3")).toHaveText("ÉCLAT ROYAL");
    await expect(cards.nth(1).locator("h3")).toHaveText("FLEUR DE LUNE");
    await expect(cards.nth(2).locator("h3")).toHaveText("INFINITY DIAMOND");
    await expect(cards.nth(3).locator("h3")).toHaveText("ETERNAL GLOW");

    let firstPhotoBox;
    for (let index = 0; index < collections.length; index += 1) {
      const expected = collections[index];
      const image = images.nth(index);
      await expect(image).toHaveAttribute("src", expected.src);
      await expect(image).toHaveJSProperty("naturalWidth", expected.width);
      await expect(image).toHaveJSProperty("naturalHeight", expected.height);
      await expect(image).toHaveAttribute("loading", "lazy");

      const metrics = await image.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const frame = element.parentElement;
        const frameRect = frame.getBoundingClientRect();
        const frameStyle = getComputedStyle(frame);
        const scale = Math.min(rect.width / element.naturalWidth, rect.height / element.naturalHeight);
        return {
          objectFit: getComputedStyle(element).objectFit,
          frameWidth: frameRect.width,
          frameHeight: frameRect.height,
          imageWidth: rect.width,
          imageHeight: rect.height,
          frameBackground: frameStyle.backgroundColor,
          frameBorder: frameStyle.borderTopWidth,
          frameShadow: frameStyle.boxShadow,
          displayWidth: element.naturalWidth * scale,
          displayHeight: element.naturalHeight * scale,
          naturalWidth: element.naturalWidth,
          naturalHeight: element.naturalHeight,
          dpr: window.devicePixelRatio
        };
      });
      expect(metrics.objectFit).toBe("contain");
      expect(metrics.frameHeight / metrics.frameWidth).toBeCloseTo(6 / 5, 2);
      expect(metrics.imageWidth).toBeCloseTo(metrics.frameWidth, 2);
      expect(metrics.imageHeight).toBeCloseTo(metrics.frameHeight, 2);
      expect(metrics.frameBackground).toBe("rgba(0, 0, 0, 0)");
      expect(metrics.frameBorder).toBe("0px");
      expect(metrics.frameShadow).toBe("none");
      if (firstPhotoBox) {
        expect(Math.abs(metrics.frameWidth - firstPhotoBox.width)).toBeLessThan(0.5);
        expect(Math.abs(metrics.frameHeight - firstPhotoBox.height)).toBeLessThan(0.5);
      } else {
        firstPhotoBox = { width: metrics.frameWidth, height: metrics.frameHeight };
      }
      expect(metrics.naturalWidth).toBeGreaterThanOrEqual(metrics.displayWidth * metrics.dpr);
      expect(metrics.naturalHeight).toBeGreaterThanOrEqual(metrics.displayHeight * metrics.dpr);
    }

    await expect(cards.locator(".collection-material")).toHaveCount(4);
    await expect(cards.locator(".collection-material").first()).toHaveText("Золото 750 пробы и бриллианты");
    await page.locator(".story-visual").scrollIntoViewIfNeeded();
    const fifthImage = page.locator(".story-visual img");
    await expect(fifthImage).toHaveAttribute("src", wildLuxe.src);
    await expect(fifthImage).toHaveJSProperty("naturalWidth", wildLuxe.width);
    await expect(fifthImage).toHaveJSProperty("naturalHeight", wildLuxe.height);
    const storyMetrics = await fifthImage.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const scale = Math.min(rect.width / element.naturalWidth, rect.height / element.naturalHeight);
      return {
        objectFit: getComputedStyle(element).objectFit,
        displayWidth: element.naturalWidth * scale,
        displayHeight: element.naturalHeight * scale,
        naturalWidth: element.naturalWidth,
        naturalHeight: element.naturalHeight,
        dpr: window.devicePixelRatio,
        visualRatio: element.parentElement.getBoundingClientRect().width / element.parentElement.getBoundingClientRect().height
      };
    });
    expect(storyMetrics.objectFit).toBe("contain");
    expect(storyMetrics.naturalWidth).toBeGreaterThanOrEqual(storyMetrics.displayWidth * storyMetrics.dpr);
    expect(storyMetrics.naturalHeight).toBeGreaterThanOrEqual(storyMetrics.displayHeight * storyMetrics.dpr);
    if (width <= 430) expect(storyMetrics.visualRatio).toBeCloseTo(3 / 4, 1);
    await expect(page.locator(".story-product-label")).toContainText("WILD LUXE");
    await expect(page.locator(".story-product-label")).toContainText("Дикая роскошь");
    await expect(page.locator(".story-copy h2")).toContainText("О бренде");
    await expect(page.locator(".story-image-caption")).toContainText("THE BEAUTY IS IN THE DETAILS");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await context.close();
  }

  for (const locale of [
    { code: "en", subtitle: "Royal Radiance", material: "750 gold and diamonds", wild: "Wild Luxury" },
    { code: "uz", subtitle: "Qirollik jilosi", material: "750 probali oltin va brilliantlar", wild: "Yovvoyi hashamat" }
  ]) {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:4173",
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    await page.addInitScript(code => localStorage.setItem("fotimaxon-language", code), locale.code);
    await page.goto("/");
    await page.locator("#collections").scrollIntoViewIfNeeded();
    await expect(page.locator(".collection-subtitle").first()).toHaveText(locale.subtitle);
    await expect(page.locator(".collection-material").first()).toHaveText(locale.material);
    await page.locator(".story-visual").scrollIntoViewIfNeeded();
    await expect(page.locator(".story-product-label")).toContainText(locale.wild);
    await expect(page.locator(".story-copy h2")).toContainText("Fotimaxon Diamond");
    await context.close();
  }
});
